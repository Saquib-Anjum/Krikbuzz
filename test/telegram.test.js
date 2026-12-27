import test from 'node:test'
import assert from 'node:assert/strict'
import { openStore } from '../server/store.js'
import { createTelegram } from '../server/telegram.js'

test('Telegram requires explicit configuration and shares the UTC attempt limit across restarts', async (t) => {
  const store = openStore(':memory:')
  t.after(() => store.db.close())
  const env = {
    TELEGRAM_ENABLED: '1',
    TELEGRAM_BOT_TOKEN: '123:test_token',
    TELEGRAM_CHAT_ID: '-100123',
    TELEGRAM_DAILY_LIMIT: '1',
  }
  const calls = []
  const request = async (url, options) => {
    calls.push({ url, ...options })
    return { ok: false }
  }
  const ball = { wicket: true, team: 'IND', score: { runs: 80, wickets: 2 } }
  await createTelegram({}, store, request)(ball)
  assert.throws(() => createTelegram({ TELEGRAM_ENABLED: '1' }, store, request), /Check Telegram/)
  const send = createTelegram(env, store, request)
  await send({ wicket: false })
  assert.equal(calls.length, 0)
  await assert.rejects(send(ball), /submission failed/)
  await createTelegram(env, store, request)(ball)
  assert.equal(calls.length, 1)
  assert.equal(calls[0].url, 'https://api.telegram.org/bot123:test_token/sendMessage')
  assert.equal(calls[0].method, 'POST')
  assert.equal(calls[0].body.get('chat_id'), env.TELEGRAM_CHAT_ID)
  assert.equal(calls[0].body.get('text'), 'Krikbuzz simulated match — Wicket! IND 80/2')

  const deliver = createTelegram({ ...env, TELEGRAM_DAILY_LIMIT: '2' }, store, async () =>
    Response.json({ ok: true })
  )
  await deliver(ball)
})
