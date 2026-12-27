import { createBot } from './bot.js'
import { installLiveRoom } from './live-room.js'
import { createScores } from './scores.js'
import { createTelegram } from './telegram.js'
import express from 'express'
import helmet from 'helmet'
import { rateLimit } from 'express-rate-limit'
import { createServer } from 'node:http'
import { z } from 'zod'
import { openStore } from './store.js'
import { installAuth } from './auth.js'
import { createAI } from './intelligence.js'
import { cursor, hub } from './hub.js'
import { installPush } from './push.js'
import { buckets, current, predictionWindow, overs, rate } from '../shared/cricket.js'

const predictSchema = z.object({
  innings: z.number().int().min(1).max(2),
  over: z.number().int().min(1).max(20),
  bucket: z.enum(buckets),
  round: z.number().int().positive().optional(),
})
const postText = z.object({ text: z.string().trim().min(1).max(280) })
const ask = z.object({ question: z.string().trim().min(1).max(300) })
const fail = (res, status, error) => res.status(status).json({ error })

export async function createApp({ env = process.env, auto = true, request = fetch, seed = true } = {}) {
  const app = express(),
    server = createServer(app)
  const store = openStore(env.DB_PATH || 'data/live.sqlite')
  const ai = createAI(env, request)
  const interval = z.coerce
    .number()
    .int()
    .min(500)
    .max(2700)
    .parse(env.BALL_MS || 2450)
  let closed = false
  if (env.TRUST_PROXY === '1') app.set('trust proxy', 1)
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          'connect-src': ["'self'", 'ws:', 'wss:'],
          'upgrade-insecure-requests': null,
        },
      },
      strictTransportSecurity: env.NODE_ENV === 'production' ? undefined : false,
    })
  )
  app.use('/api', express.json({ limit: '8kb' }), (req, res, next) => {
    res.set('Cache-Control', 'no-store')
    next()
  })
  app.get('/api/health', (req, res) => res.json({ status: 'ok' }))
  const auth = await installAuth(app, store, env)
  const push = installPush(app, auth, store, env)
  const bot = createBot(env, store, ai, request)
  const telegram = createTelegram(env, store, request)
  const scores = createScores(env, store, ai, request)
  app.get('/api/live-scores', (req, res) => res.json(scores.read()))
  installLiveRoom(app, store, scores, ai, auth, env)
  if (auto) scores.start()
  const live = hub(server, store, env)
  const { emit } = live
  const { get, run, all } = store

  // Warm up a keyless demo once. With an LLM configured, start at the first delivery.
  if (seed && !ai.enabled && !store.state().seq) {
    const sequence = '1021040011Wd412001016001W12104401110101W21011401'.match(/Wd|./g)
    const now = Date.now()
    for (const [index, outcome] of sequence.entries()) {
      const at = now - (sequence.length - index) * interval
      store.tick(interval, false, outcome, at)
    }
  }
  async function enrich(b) {
    // The constrained prompt depends only on this tuple. Reuse approved calls to stay within quotas.
    const event = JSON.stringify([env.LLM_MODEL || 'default', b.batter, b.bowler, b.outcome, b.runs])
    const cached =
      env.LLM_CACHE === '0' ? null : get('SELECT line FROM commentary_cache WHERE event=?', event)
    const commentary = cached?.line || (await ai.commentary(b))
    if (closed || !commentary) return
    if (!cached && env.LLM_CACHE !== '0')
      run('INSERT OR IGNORE INTO commentary_cache VALUES(?,?)', event, commentary)
    run(
      'UPDATE balls SET body=? WHERE match=? AND seq=?',
      JSON.stringify({ ...b, commentary, source: 'model' }),
      b.matchId,
      b.seq
    )
    emit({ type: 'commentary', seq: b.seq, commentary, source: 'model' })
  }
  async function recap(s, b) {
    const rows = all(
      'SELECT body FROM balls WHERE match=? AND round=? AND innings=? ORDER BY seq',
      s.id,
      s.round,
      b.innings
    )
    const summary = await ai.summarize(
      s,
      rows.map((row) => JSON.parse(row.body))
    )
    if (closed) return
    run(
      'INSERT OR REPLACE INTO summaries VALUES(?,?,?,?)',
      s.id,
      s.round,
      b.innings,
      JSON.stringify(summary)
    )
    emit({ type: 'summary', summary })
  }
  function advance(force = false, outcome) {
    const next = store.tick(interval, force, outcome)
    if (!next) return
    const { ball: b, state: s } = next
    emit(b)
    if (b.overEnd) emit({ type: 'leaderboard', leaderboard: store.standings() })
    setImmediate(() => {
      if (closed) return
      if (ai.enabled) enrich(b).catch(() => console.warn('Commentary enrichment failed'))
      if (b.inningsEnd) recap(s, b).catch(() => console.warn('Recap failed'))
      if (b.wicket) push.notify(b).catch(() => console.warn('Wicket notification failed'))
      telegram(b, s).catch(() => console.warn('Telegram wicket notification failed'))
    })
    return b
  }
  // Every instance may compete. BEGIN IMMEDIATE and due time admit only one writer.
  let timer
  if (auto) {
    bot?.start()
    advance()
    timer = setInterval(() => {
      try {
        if (get("SELECT due FROM matches WHERE id='demo'").due <= Date.now()) advance()
      } catch {
        console.error('Simulation tick failed. Retrying.')
      }
    }, 100)
  }
  app.get('/api/matches', (req, res) => {
    const s = store.state(),
      i = current(s)
    res.json({
      matches: [
        {
          id: s.id,
          teams: ['IND', 'AUS'],
          status: 'live',
          round: s.round,
          seq: s.seq,
          innings: i.number,
          over: i.overs.length,
          overs: overs(i.legal),
          runs: i.runs,
          wickets: i.wickets,
          runRate: rate(i.runs, i.legal),
          prediction: predictionWindow(s),
        },
      ],
    })
  })
  const room = express.Router({ mergeParams: true })
  app.use(
    '/api/matches/:id',
    (req, res, next) => (req.params.id === 'demo' ? next() : fail(res, 404, 'Match not found.')),
    room
  )
  room.get('/', (req, res) => res.json({ ...store.snapshot(), ai: ai.status(), pushKey: push.key }))
  room.get('/balls', (req, res) => {
    let seq
    try {
      seq = cursor(req.query.since)
    } catch {
      return fail(res, 400, 'Invalid since cursor.')
    }
    // Fix the high-water mark and stream bounded pages. A growing match cannot hold this open forever.
    const max = store.state().seq
    res.type('json')
    res.write('{"balls":[')
    let first = true
    function page() {
      if (res.destroyed) return
      const rows = store.since(seq, 200).filter((b) => b.seq <= max)
      if (!rows.length) {
        res.end(']}')
        return
      }
      const chunk = (first ? '' : ',') + rows.map((b) => JSON.stringify(b)).join(',')
      first = false
      seq = rows.at(-1).seq
      if (res.write(chunk)) setImmediate(page)
      else res.once('drain', page)
    }
    page()
  })
  room.get('/leaderboard', (req, res) => res.json({ leaderboard: store.standings() }))
  room.get('/predictions', auth, (req, res) => {
    const predictions = all(
      `SELECT round,innings,over,bucket,points,actual,void FROM predictions
      WHERE match='demo' AND user=? ORDER BY round DESC,innings DESC,over DESC LIMIT 40`,
      req.user.id
    )
    res.json({
      predictions,
      points: get("SELECT points FROM totals WHERE match='demo' AND user=?", req.user.id)?.points ?? 0,
    })
  })
  room.post('/predictions', auth, (req, res) => {
    const prediction = store.predict(req.user.id, predictSchema.parse(req.body))
    if (!prediction)
      return fail(res, 409, 'Over locked, already picked or outside the next prediction window.')
    res.status(201).json({ prediction })
  })
  room.get('/chat', (req, res) => res.json({ chat: store.snapshot().chat }))
  room.post('/chat', auth, postChat)
  app.post('/api/live-scores/:id/chat', auth, postChat)
  async function postChat(req, res) {
    const channel = req.game ? 'live:' + req.game.id : 'demo'
    const { text } = postText.parse(req.body)
    if (!store.allowMessage(req.user.id))
      return fail(res, 429, 'Five messages per 10 seconds. Give it a moment.')
    const moderation = await ai.moderate(text)
    if (moderation === 'blocked') return fail(res, 422, 'Please keep the chat respectful.')
    if (moderation === 'unavailable')
      return fail(res, 503, 'Moderation is temporarily unavailable. Please retry.')
    const timestamp = Date.now()
    const id = run(
      'INSERT INTO chat(match,user,text,timestamp,moderation) VALUES(?,?,?,?,?)',
      channel,
      req.user.id,
      text,
      timestamp,
      moderation
    ).lastInsertRowid
    const message = { id, userId: req.user.id, name: req.user.name, text, timestamp }
    if (!req.game) emit({ type: 'chat', message })
    res.status(201).json({ message })
  }
  room.post(
    '/ask',
    rateLimit({
      windowMs: 60000,
      limit: 30,
      legacyHeaders: false,
      message: { error: 'Try another question in a minute.' },
    }),
    async (req, res) => {
      const { question } = ask.parse(req.body)
      const { state, balls } = store.snapshot()
      res.json(await ai.ask(question, state, balls))
    }
  )
  room.post('/simulate', auth, (req, res) => {
    if (req.user.role !== 'admin') return fail(res, 403, 'Admin access required.')
    res.json({ ball: advance(true) })
  })
  app.use('/api', (req, res) => fail(res, 404, 'Endpoint not found.'))
  app.get(['/match', '/live'], (req, res) =>
    res.set('Cache-Control', 'no-cache').sendFile('index.html', { root: 'dist' })
  )
  app.use(
    express.static('dist', {
      index: 'index.html',
      setHeaders(res, path) {
        if (path.endsWith('sw.js') || path.endsWith('.html')) res.set('Cache-Control', 'no-cache')
      },
    })
  )
  app.use((err, req, res, next) => {
    if (res.headersSent) return next(err)
    if (err instanceof z.ZodError)
      return fail(
        res,
        400,
        `Invalid ${err.issues[0].path.join('.') || 'request'}. Check the format and length.`
      )
    if (err.status >= 400 && err.status < 500) return fail(res, err.status, 'Invalid request body.')
    console.error('Request failed', err.code || err.name)
    fail(res, 500, 'Something went wrong. Please try again.')
  })
  return {
    server,
    store,
    advance,
    async close() {
      closed = true
      bot?.stop()
      scores.stop()
      clearInterval(timer)
      live.close()
      await new Promise((resolve) => server.close(resolve))
      store.db.close()
    },
  }
}
