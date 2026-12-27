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
  const legacy = env.TELEGRAM_ENABLED === '1'
  const interactive = env.TELEGRAM_COMMANDS_ENABLED === '1'
  if (!legacy && !interactive) return async () => {}
  const result = config.safeParse(legacy ? env : { ...env, TELEGRAM_CHAT_ID: '1' })
  if (!result.success)
    throw new Error(
      'Check Telegram settings for ' + result.error.issues.map((i) => i.path[0]).join(', ')
    )
  const settings = result.data
  store.run('CREATE TABLE IF NOT EXISTS telegram_usage(day TEXT PRIMARY KEY, attempts INTEGER NOT NULL)')
  return async (ball, state) => {
    const recipients = new Set()
    const events = []
    if (ball.wicket) events.push('wickets')
    if (ball.runs === 6) events.push('sixes')
    if (ball.runs === 4) events.push('fours')
    const runs = state?.innings.at(-1).batters.find((p) => p.name === ball.batter)?.runs
    const milestone = [50, 100].find((n) => runs >= n && runs - ball.runs < n)
    if (milestone) events.push('milestones')
    if (!events.length && !ball.digest) return
    if (legacy && (ball.digest || ball.wicket)) recipients.add(settings.TELEGRAM_CHAT_ID)
    if (interactive) {
      for (const row of store.all('SELECT * FROM telegram_preferences')) {
        const id = String(row.chat)
        if (!row.active) recipients.delete(id)
        else if (!ball.digest) {
          recipients.delete(id)
          if (events.some((e) => JSON.parse(row.flags).includes(e))) recipients.add(id)
        }
      }
    }
    if (!recipients.size) return
    // Reserve before sending so concurrent workers and restarts share the same cap.
    const reservation = store.run(
      `INSERT INTO telegram_usage VALUES(date('now'), 1)
       ON CONFLICT(day) DO UPDATE SET attempts=attempts+1 WHERE attempts < ?`,
      settings.TELEGRAM_DAILY_LIMIT
    )
    if (!reservation.changes) return
    const text = ball.digest
      ? await ball.digest()
      : `Krikbuzz simulated match — ${ball.wicket ? 'Wicket!' : ball.batter + ' · ' + ball.runs + ' runs'}${milestone ? ' · Reached ' + milestone : ''} ${ball.team} ${ball.score.runs}/${ball.score.wickets}`
    await Promise.all(
      [...recipients].map(async (chat_id) => {
        const response = await request(
          `https://api.telegram.org/bot${settings.TELEGRAM_BOT_TOKEN}/sendMessage`,
          {
            method: 'POST',
            redirect: 'error',
            signal: AbortSignal.timeout(5000),
            body: new URLSearchParams({
              chat_id,
              text,
            }),
          }
        )
        if (!response.ok || !(await response.json()).ok) throw new Error('Telegram submission failed')
      })
    )
  }
}
