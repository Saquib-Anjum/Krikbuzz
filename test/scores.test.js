import { test } from 'node:test'
import assert from 'node:assert/strict'
import { openStore } from '../server/store.js'
import { createScores } from '../server/scores.js'
import { createAI } from '../server/intelligence.js'

test('replicas share live scores, deduplicate digests and preserve stale data', async (t) => {
  const db = openStore(':memory:')
  t.after(() => db.db.close())
  const env = {
    CRICKET_API_KEY: 'private',
    GROQ_API_KEY: 'mock',
    LIVE_TELEGRAM_ENABLED: '1',
    TELEGRAM_BOT_TOKEN: '123:abc',
    TELEGRAM_CHAT_ID: '123',
  }
  let hits = 0,
    fail = false
  const sent = []
  const game = {
    id: 'a',
    name: 'A v B',
    matchStarted: true,
    matchEnded: false,
    status: 'Playing',
    score: [{ inning: 'A', r: 80, w: 2, o: 10 }],
  }
  async function request(url, opts) {
    if (url.includes('telegram.org')) {
      sent.push(opts.body.get('text'))
      return Response.json({ ok: true })
    }
    if (url.includes('groq.com'))
      return Response.json({ choices: [{ message: { content: '{"headline":"A set the pace"}' } }] })
    hits++
    return Response.json(
      fail
        ? { status: 'failure' }
        : { status: 'success', data: [game, { ...game, id: 'b', matchEnded: true }] }
    )
  }
  const create = () => createScores(env, db, createAI(env, request), request)
  const a = create(),
    b = create()
  await Promise.all([a.poll(), b.poll()])
  assert.equal(hits, 1)
  assert.equal(sent.length, 1)
  assert.match(sent[0], /A set the pace/)
  assert.match(sent[0], /80\/2/)
  assert.equal(b.read().matches.length, 2)
  async function tick() {
    db.run('UPDATE cricket_feed SET due=0')
    await b.poll()
  }
  await tick()
  assert.equal(sent.length, 1)
  fail = true
  await tick()
  assert.equal(a.read().status, 'stale')
  assert.equal(a.read().matches.length, 2)
  fail = false
  game.matchEnded = true
  await tick()
  assert.equal(sent.length, 2)
  assert.equal(a.read().status, 'ready')
  assert.equal(createScores({}, db).read().status, 'unconfigured')
})
