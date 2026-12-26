import { z } from 'zod'

const phone = z.string().regex(/^\+[1-9]\d{6,14}$/)
const config = z.object({
  TWILIO_ACCOUNT_SID: z.string().regex(/^AC[\da-f]{32}$/i),
  TWILIO_AUTH_TOKEN: z.string().trim().min(1),
  TWILIO_CONTENT_SID: z.string().regex(/^HX[\da-f]{32}$/i),
  WHATSAPP_FROM: phone,
  WHATSAPP_TO: phone,
  WHATSAPP_DAILY_LIMIT: z.coerce.number().int().positive().default(5),
})

export function createWhatsApp(env, store, request = fetch) {
  if (env.WHATSAPP_ENABLED !== '1') return async () => {}
  const result = config.safeParse(env)
  if (!result.success)
    throw new Error(
      'Check WhatsApp settings for ' + result.error.issues.map((i) => i.path[0]).join(', ')
    )
  const settings = result.data
  const sid = settings.TWILIO_ACCOUNT_SID
  const credentials = Buffer.from(sid + ':' + settings.TWILIO_AUTH_TOKEN).toString('base64')
  store.run('CREATE TABLE IF NOT EXISTS whatsapp_usage(day TEXT PRIMARY KEY, attempts INTEGER NOT NULL)')
  return async (ball) => {
    if (!ball.wicket) return
    // Reserve before sending so concurrent workers and restarts share the same cap.
    const reservation = store.run(
      `INSERT INTO whatsapp_usage VALUES(date('now'), 1)
       ON CONFLICT(day) DO UPDATE SET attempts=attempts+1 WHERE attempts < ?`,
      settings.WHATSAPP_DAILY_LIMIT
    )
    if (!reservation.changes) return
    const response = await request(
      'https://api.twilio.com/2010-04-01/Accounts/' + sid + '/Messages.json',
      {
        method: 'POST',
        headers: { Authorization: 'Basic ' + credentials },
        redirect: 'error',
        signal: AbortSignal.timeout(5000),
        body: new URLSearchParams({
          From: 'whatsapp:' + settings.WHATSAPP_FROM,
          To: 'whatsapp:' + settings.WHATSAPP_TO,
          ContentSid: settings.TWILIO_CONTENT_SID,
          ContentVariables: JSON.stringify({
            1: ball.team,
            2: ball.score.runs + '/' + ball.score.wickets,
          }),
        }),
      }
    )
    await response.body?.cancel()
    if (!response.ok) throw new Error('WhatsApp submission failed')
  }
}
