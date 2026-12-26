import test from 'node:test'
import assert from 'node:assert/strict'
import { openStore } from '../server/store.js'
import { current, deliver, start, points, predictionWindow, rate, overs } from '../shared/cricket.js'

test('extras, free hit, strike rotation, run rate and wicket bookkeeping', () => {
  const s = start(),
    i = current(s)
  for (const outcome of ['1', 'Wd', 'Nb', 'W', '4', '2', 'W', '1']) deliver(s, outcome)
  assert.deepEqual([i.legal, i.extras, i.runs, i.wickets], [6, 2, 10, 1])
  assert.equal(i.striker, 2)
  assert.equal(i.batters[1].runs, 6)
  assert.equal(overs(6), '1.0')
  assert.equal(rate(10, 6), 10)
  assert.deepEqual(i.overs, [10])
})
test('chase, ties, loop and sequence continuity', () => {
  const s = start()
  for (let k = 0; k < 10; k++) deliver(s, 'W')
  assert.deepEqual(predictionWindow(s), { round: 1, innings: 2, over: 1 })
  const last = deliver(s, 'Wd')
  assert.equal(last.result, 'Australia won by 10 wickets')
  assert.equal(last.overEnd, true)
  assert.equal(deliver(s, '0').seq, 12)
  assert.equal(s.round, 2)
  for (let k = 0; k < 20; k++) deliver(s, 'W')
  assert.equal(s.result, 'Match tied')
})
test('innings caps and persisted totals across 5000 simulated deliveries', () => {
  const s = start()
  for (let j = 1; j <= 5000; j++) {
    const b = deliver(s),
      i = current(s)
    assert.equal(b.seq, j)
    assert.ok(i.legal <= 120 && i.wickets <= 10)
    assert.equal(
      i.batters.reduce((n, p) => n + p.runs, i.extras),
      i.runs
    )
    assert.equal(
      i.bowlers.reduce((n, p) => n + p.balls, 0),
      i.legal
    )
    assert.equal(
      i.overs.reduce((a, b) => a + b, 0),
      i.runs
    )
  }
})
test('bucket edges and adjacent awards', () => {
  assert.deepEqual(
    ['0-5', '6-10', '11+'].map((b) => [0, 5, 6, 10, 11].map((n) => points(b, n))),
    [
      [10, 10, 3, 3, 0],
      [3, 3, 10, 10, 3],
      [0, 0, 3, 3, 10],
    ]
  )
})
test('an illegal first delivery locks the over and settlement is once only', () => {
  const db = openStore(':memory:')
  db.run("INSERT INTO users VALUES(1,'a','A','test','fan')")
  const pick = { innings: 1, over: 1, bucket: '6-10' }
  assert.ok(db.predict(1, pick))
  assert.equal(db.predict(1, pick), null)
  db.tick(1000, true, 'Wd')
  assert.equal(db.predict(1, pick), null)
  for (let n = 0; n < 7; n++) db.tick(1000, true, '1')
  assert.equal(db.standings()[0].points, 10)
  assert.equal(db.standings()[0].played, 1)
  db.db.close()
})
test('unused prediction voided on all out and rate limit slides', () => {
  const db = openStore(':memory:')
  db.run("INSERT INTO users VALUES(1,'a','A','test','fan')")
  for (let n = 0; n < 9; n++) db.tick(1000, true, 'W')
  assert.ok(db.predict(1, { innings: 1, over: 3, bucket: '0-5' }))
  db.tick(1000, true, 'W')
  assert.equal(db.get('SELECT void FROM predictions').void, 1)
  for (let n = 0; n < 5; n++) assert.ok(db.allowMessage(1, n))
  assert.equal(db.allowMessage(1, 9999), false)
  assert.ok(db.allowMessage(1, 10000))
  db.db.close()
})

import { forecast } from '../client/features/insights/forecast.js'
test('full over estimates are normalized and react to observed boundaries', () => {
  const base = forecast([])
  const runs = forecast(Array(36).fill({ legal: true, runs: 6 }))
  const dots = forecast(Array(36).fill({ legal: true, runs: 0 }))
  const extras = forecast(Array(36).fill({ legal: false, runs: 1 }))
  for (const buckets of [base, runs, dots, extras]) {
    assert.equal(
      buckets.reduce((a, b) => a + b),
      100
    )
    assert(buckets.every((n) => n >= 0 && n <= 100))
  }
  assert(runs[2] > base[2])
  assert(dots[0] > base[0])
  assert(extras[2] > base[2])
})
