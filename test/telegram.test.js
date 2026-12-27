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

import { createBot, answerCommand } from '../server/bot.js'
import { createAI } from '../server/intelligence.js'
import { readFileSync } from 'node:fs'

test('Telegram menu routes all documented commands and persists toggles across polls', async (t) => {
  const store = openStore(':memory:')
  t.after(() => store.db.close())
  const env = { TELEGRAM_COMMANDS_ENABLED: '1', TELEGRAM_BOT_TOKEN: '123:test' }
  const ai = createAI({})
  const replies = []
  const messages = [
    '/start',
    '/score@KrikBot',
    '/score@OtherBot',
    '/sixes',
    '/ask Who is the top scorer?',
  ]
  const request = async (url, opts) => {
    const body = JSON.parse(opts.body)
    let result
    if (url.endsWith('/getMe')) result = { username: 'KrikBot' }
    else if (url.endsWith('/getUpdates'))
      result = messages.map((text, n) => ({
        update_id: n + 10,
        message: { chat: { id: 44 }, text, date: Date.now() / 1000 },
      }))
    else replies.push(body)
    return Response.json({ ok: true, result })
  }
  const bot = createBot(env, store, ai, request)
  assert.equal(createBot({ ...env, TELEGRAM_POLLER: '0' }, store, ai, request), undefined)
  for (const outcome of '411001') store.tick(2450, true, outcome)
  await bot.poll()
  await bot.poll()
  assert.equal(replies.length, 4)
  assert.match(replies[1].text, /IND 7\/0/)
  assert.match(replies[3].text, /Aarav/)
  const commands = [
    ...readFileSync(new URL('../docs/TELEGRAM.md', import.meta.url), 'utf8').matchAll(/^(\w+) - /gm),
  ].map((x) => x[1])
  assert.equal(commands.length, 28)
  assert.deepEqual(
    replies[0].reply_markup.keyboard.flat(),
    commands.map((x) => '/' + x)
  )
  const sent = []
  const notify = createTelegram(env, store, async (url, { body }) => {
    sent.push(body.get('chat_id'))
    return Response.json({ ok: true })
  })
  for (const outcome of ['4', '6']) {
    const { ball, state } = store.tick(2450, true, outcome)
    await notify(ball, state)
  }
  assert.deepEqual(sent, ['44'])
  await answerCommand(store, ai, 44, 'unsubscribe')
  const { ball, state } = store.tick(2450, true, '6')
  await notify(ball, state)
  assert.equal(sent.length, 1)
  for (const cmd of commands) {
    const reply = await answerCommand(store, ai, 45, cmd, 'Who is the top scorer?')
    assert.ok(reply && !reply.includes('undefined') && !reply.startsWith('Use /start'), cmd)
  }
  bot.stop()
})
