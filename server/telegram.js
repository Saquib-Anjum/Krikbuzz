import { z } from 'zod'

const config = z.object({
  TELEGRAM_BOT_TOKEN: z
    .string()
    .trim()
    .regex(/^\d+:[\w-]+$/),
  TELEGRAM_CHAT_ID: z
    .string()
    .trim()
    .regex(/^-?[1-9]\d*$/),
  TELEGRAM_DAILY_LIMIT: z.coerce.number().int().positive().default(5),
})

export function createTelegram(env, store, request = fetch) {
  if (env.TELEGRAM_ENABLED !== '1') return async () => {}
  const result = config.safeParse(env)
  if (!result.success)
    throw new Error(
      'Check Telegram settings for ' + result.error.issues.map((i) => i.path[0]).join(', ')
    )
  const settings = result.data
  store.run('CREATE TABLE IF NOT EXISTS telegram_usage(day TEXT PRIMARY KEY, attempts INTEGER NOT NULL)')
  return async (ball) => {
    if (!ball.wicket && !ball.digest) return
    // Reserve before sending so concurrent workers and restarts share the same cap.
    const reservation = store.run(
      `INSERT INTO telegram_usage VALUES(date('now'), 1)
       ON CONFLICT(day) DO UPDATE SET attempts=attempts+1 WHERE attempts < ?`,
      settings.TELEGRAM_DAILY_LIMIT
    )
    if (!reservation.changes) return
    const text = ball.digest
      ? await ball.digest()
      : `Krikbuzz simulated match — Wicket! ${ball.team} ${ball.score.runs}/${ball.score.wickets}`
    const response = await request(
      `https://api.telegram.org/bot${settings.TELEGRAM_BOT_TOKEN}/sendMessage`,
      {
        method: 'POST',
        redirect: 'error',
        signal: AbortSignal.timeout(5000),
        body: new URLSearchParams({
          chat_id: settings.TELEGRAM_CHAT_ID,
          text,
        }),
      }
    )
    if (!response.ok || !(await response.json()).ok) throw new Error('Telegram submission failed')
  }
}
