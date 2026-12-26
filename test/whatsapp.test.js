import test from 'node:test'
import assert from 'node:assert/strict'
import { openStore } from '../server/store.js'
import { createWhatsApp } from '../server/whatsapp.js'

test('WhatsApp requires explicit configuration and shares the UTC attempt limit across restarts', async (t) => {
  const store = openStore(':memory:')
  t.after(() => store.db.close())
  const env = {
    WHATSAPP_ENABLED: '1',
    TWILIO_ACCOUNT_SID: 'AC' + 'a'.repeat(32),
    TWILIO_AUTH_TOKEN: 'test',
    TWILIO_CONTENT_SID: 'HX' + 'b'.repeat(32),
    WHATSAPP_FROM: '+12025550101',
    WHATSAPP_TO: '+12025550102',
    WHATSAPP_DAILY_LIMIT: '1',
  }
  const calls = []
  const request = async (url, options) => {
    calls.push(options.body)
    return { ok: false }
  }
  const ball = { wicket: true, team: 'IND', score: { runs: 80, wickets: 2 } }
  await createWhatsApp({}, store, request)(ball)
  assert.throws(() => createWhatsApp({ WHATSAPP_ENABLED: '1' }, store, request), /Check WhatsApp/)
  const send = createWhatsApp(env, store, request)
  await send({ wicket: false })
  assert.equal(calls.length, 0)
  await assert.rejects(send(ball), /submission failed/)
  await createWhatsApp(env, store, request)(ball)
  assert.equal(calls.length, 1)
  assert.equal(calls[0].get('To'), 'whatsapp:' + env.WHATSAPP_TO)
  assert.deepEqual(JSON.parse(calls[0].get('ContentVariables')), { 1: 'IND', 2: '80/2' })
})
