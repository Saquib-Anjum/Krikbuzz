import { setVapidDetails, sendNotification } from 'web-push'
import { z } from 'zod'

export function installPush(app, auth, store, env) {
  const enabled = !!(env.VAPID_PUBLIC_KEY && env.VAPID_PRIVATE_KEY && env.VAPID_SUBJECT)
  if (enabled) setVapidDetails(env.VAPID_SUBJECT, env.VAPID_PUBLIC_KEY, env.VAPID_PRIVATE_KEY)
  const endpoint = z
    .string()
    .url()
    .max(2048)
    .refine((raw) => {
      if (!URL.canParse(raw)) return false
      const u = new URL(raw)
      return (
        u.protocol === 'https:' &&
        !u.port &&
        !u.username &&
        !u.password &&
        /^(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|web\.push\.apple\.com|[a-z0-9-]+\.notify\.windows\.com)$/.test(
          u.hostname
        )
      )
    })
  const subscription = z.object({
    endpoint,
    keys: z.object({
      auth: z.string().regex(/^[\w-]{22}$/),
      p256dh: z.string().regex(/^[\w-]{87}$/),
    }),
  })
  app.post('/api/push', auth, (req, res) => {
    if (!enabled) return res.status(503).json({ error: 'Background push is disabled.' })
    const sub = subscription.parse(req.body)
    store.run(
      'INSERT OR REPLACE INTO subscriptions VALUES(?,?,?)',
      sub.endpoint,
      req.user.id,
      JSON.stringify(sub)
    )
    res.json({ ok: true })
  })
  app.delete('/api/push', auth, (req, res) => {
    store.run(
      'DELETE FROM subscriptions WHERE endpoint=? AND user=?',
      endpoint.parse(req.body.endpoint),
      req.user.id
    )
    res.json({ ok: true })
  })
  return {
    key: enabled ? env.VAPID_PUBLIC_KEY : null,
    async notify(ball) {
      if (!enabled || !ball.wicket) return
      const payload = JSON.stringify({
        title: `Wicket! ${ball.team} ${ball.score.runs}/${ball.score.wickets}`,
        body: ball.commentary,
        seq: ball.seq,
      })
      const rows = store.all('SELECT * FROM subscriptions')
      for (let n = 0; n < rows.length; n += 10)
        await Promise.all(
          rows.slice(n, n + 10).map(async (row) => {
            try {
              await sendNotification(JSON.parse(row.body), payload, { TTL: 60, timeout: 5000 })
            } catch (e) {
              if ([404, 410].includes(e.statusCode))
                store.run('DELETE FROM subscriptions WHERE endpoint=?', row.endpoint)
            }
          })
        )
    },
  }
}
