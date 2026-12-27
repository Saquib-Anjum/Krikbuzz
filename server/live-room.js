import { z } from 'zod'
import { rateLimit } from 'express-rate-limit'

const runs = (m) => m.score.reduce((sum, s) => sum + s.r, 0)
export function recordScores(store, matches, updated) {
  for (const m of matches) {
    const last = store.get('SELECT * FROM live_updates WHERE match=? ORDER BY at DESC LIMIT 1', m.id)
    const body = JSON.stringify({ score: m.score, status: m.status, ended: m.matchEnded })
    if (last?.body === body) continue
    const previous = last && JSON.parse(last.body)
    const changed = !previous || JSON.stringify(previous.score) !== JSON.stringify(m.score)
    const delta = previous ? runs(m) - runs(previous) : null
    if (changed || m.matchEnded) {
      store.run(
        'UPDATE live_picks SET result=? WHERE match=? AND result IS NULL',
        !changed || delta < 0 ? -1 : Number(delta >= 20),
        m.id
      )
    }
    store.run('INSERT INTO live_updates VALUES(?,?,?,?)', m.id, updated, body, delta)
  }
}
function facts(m) {
  const score = m.score.map((s) => s.inning + ' ' + s.r + '/' + s.w + ' (' + s.o + ' ov)').join(' · ')
  const rates = m.score.map((s) => {
    const balls = Math.floor(s.o) * 6 + Math.round((s.o % 1) * 10)
    return (
      s.inning +
      ': ' +
      (balls ? ((s.r * 6) / balls).toFixed(2) + ' runs per over' : 'No legal balls yet')
    )
  })
  return {
    score: score || m.status,
    status: m.status,
    rate: rates.join(' · ') || m.status,
    wickets: m.score.map((s) => s.inning + ': ' + s.w + ' wickets').join(' · ') || m.status,
    summary: [m.name, score, m.status].filter(Boolean).join(' · '),
    unavailable: 'The current feed only includes innings totals, overs and match status.',
  }
}
export function installLiveRoom(app, store, scores, ai, auth, env) {
  const { db, get, all, run } = store
  const base = '/api/live-scores/:id'
  app.use(base, (req, res, next) => {
    const feed = scores.read()
    const m = feed.matches.find((m) => m.id === req.params.id)
    if (!m) return res.status(404).json({ error: 'Match no longer on this feed.' })
    req.game = m
    req.snapshot = feed
    next()
  })
  app.get(base, (req, res) => {
    const id = req.game.id
    const history = all('SELECT * FROM live_updates WHERE match=? ORDER BY at DESC LIMIT 30', id).map(
      ({ body, at, delta }) => ({ ...JSON.parse(body), at, delta })
    )
    const chat = all(
      'SELECT c.id,u.id AS userId,u.name,c.text,c.timestamp FROM chat c JOIN users u ON u.id=c.user WHERE c.match=? ORDER BY c.id DESC LIMIT 60',
      'live:' + id
    ).reverse()
    const ranks = all(
      `SELECT u.name,u.id,10*sum(p.pick=p.result) points,count(*) played FROM live_picks p JOIN users u ON u.id=p.user WHERE p.match=? AND p.result>=0 GROUP BY u.id ORDER BY points DESC,played,u.id LIMIT 20`,
      id
    )
    res.json({ history, chat, ranks, ai: ai.status(), telegram: env.LIVE_TELEGRAM_ENABLED === '1' })
  })
  app.get(base + '/pick', auth, (req, res) =>
    res.json(
      get(
        'SELECT pick,result FROM live_picks WHERE match=? AND user=? ORDER BY at DESC LIMIT 1',
        req.game.id,
        req.user.id
      ) || {}
    )
  )
  app.post(base + '/pick', auth, (req, res) => {
    const { pick, updated } = z.object({ pick: z.boolean(), updated: z.number().int() }).parse(req.body)
    const ok = store.tx(() => {
      const feed = scores.read()
      const m = feed.matches.find((m) => m.id === req.game.id)
      if (feed.updated !== updated || feed.status !== 'ready' || !m?.score.length || m.matchEnded)
        return false
      if (get('SELECT 1 FROM live_picks WHERE match=? AND user=? AND result IS NULL', m.id, req.user.id))
        return false
      return run(
        'INSERT OR IGNORE INTO live_picks VALUES(?,?,?,?,NULL)',
        m.id,
        req.user.id,
        updated,
        Number(pick)
      ).changes
    })
    if (!ok)
      return res.status(409).json({ error: 'Already picked or score changed. Refresh the match.' })
    res.status(201).json({ pick: Number(pick), result: null })
  })
  app.post(
    base + '/ask',
    rateLimit({
      windowMs: 60000,
      limit: 20,
      legacyHeaders: false,
      message: { error: 'Try again in a minute.' },
    }),
    async (req, res) => {
      const question = z.string().trim().min(1).max(300).parse(req.body.question)
      const data = facts(req.game)
      const { id, source } = await ai.liveAnswer(question, data)
      res.json({
        answer: data[id],
        source: id === 'unavailable' ? 'refusal' : source,
        updated: req.snapshot.updated,
      })
    }
  )
}
