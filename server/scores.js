import { recordScores } from './live-room.js'
import { z } from 'zod'
import { createTelegram } from './telegram.js'

const match = z.object({
  id: z.string().min(1),
  name: z.string().max(200),
  status: z.string().max(300),
  matchStarted: z.boolean(),
  matchEnded: z.boolean(),
  score: z
    .array(z.object({ inning: z.string().max(120), r: z.number(), w: z.number(), o: z.number() }))
    .nullish()
    .transform((s) => s ?? []),
})

export function createScores(env, store, ai, request = fetch) {
  const key = env.CRICKET_API_KEY?.trim()
  if (!key) return { read: () => ({ status: 'unconfigured', matches: [] }), start() {}, stop() {} }
  const interval = z.coerce.number().int().min(30).default(900).parse(env.CRICKET_POLL_SECONDS) * 1000
  const send = createTelegram({ ...env, TELEGRAM_ENABLED: env.LIVE_TELEGRAM_ENABLED }, store, request)
  const { get, run } = store
  // Both replicas share a single polling lease and last successful snapshot.
  run(
    'CREATE TABLE IF NOT EXISTS cricket_feed(id INTEGER PRIMARY KEY,due INTEGER,updated INTEGER,failed INTEGER,body TEXT)'
  )
  run("INSERT OR IGNORE INTO cricket_feed VALUES(1,0,0,0,'[]')")
  // Seed history when upgrading a feed that already has a cached score.
  store.tx(() => {
    const seed = read()
    if (seed.updated) recordScores(store, seed.matches, seed.updated)
  })
  function read() {
    const row = get('SELECT * FROM cricket_feed WHERE id=1')
    const stale = row.failed || (row.updated && Date.now() - row.updated > interval + 30000)
    return {
      status: stale ? 'stale' : row.updated ? 'ready' : 'loading',
      updated: row.updated,
      matches: JSON.parse(row.body),
    }
  }
  let timer,
    stopped = false
  async function poll() {
    const now = Date.now()
    if (
      stopped ||
      !run('UPDATE cricket_feed SET due=? WHERE id=1 AND due<=?', now + interval, now).changes
    )
      return
    const previous = new Map(read().matches.map((m) => [m.id, m]))
    let matches
    try {
      const response = await request(
        'https://api.cricapi.com/v1/currentMatches?offset=0&apikey=' + encodeURIComponent(key),
        { signal: AbortSignal.timeout(10000), redirect: 'error' }
      )
      if (!response.ok) throw Error()
      const body = await response.json()
      if (body.status !== 'success' || !Array.isArray(body.data)) throw Error()
      matches = body.data
        .filter((m) => m.matchStarted)
        .map((m) => match.parse(m))
        .sort((a, b) => Number(a.matchEnded) - Number(b.matchEnded))
    } catch {
      if (!stopped) run('UPDATE cricket_feed SET failed=1 WHERE id=1')
      console.warn('CricketData refresh failed. Check API key and quota.')
      return
    }
    if (stopped) return
    store.tx(() => {
      const updated = Math.max(Date.now(), read().updated + 1)
      recordScores(store, matches, updated)
      run(
        'UPDATE cricket_feed SET updated=?,failed=0,body=? WHERE id=1',
        updated,
        JSON.stringify(matches)
      )
    })
    const changes = matches.filter((m) => {
      const old = previous.get(m.id)
      if (m.matchEnded) return old && !old.matchEnded
      return m.score.length && JSON.stringify(m.score) !== JSON.stringify(old?.score)
    })
    if (!changes.length) return
    await send({
      digest: async () => {
        const lines = changes.map((m) =>
          [m.name, ...m.score.map((s) => `${s.inning} · ${s.r}/${s.w} (${s.o} ov)`), m.status].join('\n')
        )
        const caption = await ai.liveCaption(lines.slice(0, 3))
        let text = '🏏 Krikbuzz · CricketData · ' + new Date().toISOString().slice(11, 16) + ' UTC'
        if (caption) text += '\nAI · ' + caption
        for (const line of lines) {
          if (text.length + line.length > 4000) break
          text += '\n\n' + line
        }
        return text
      },
    }).catch(() => console.warn('Telegram live score submission failed'))
  }
  function refresh() {
    poll().catch(() => console.warn('Live score refresh failed'))
  }
  return {
    read,
    poll,
    start() {
      refresh()
      timer = setInterval(refresh, 10000)
    },
    stop() {
      stopped = true
      clearInterval(timer)
    },
  }
}
