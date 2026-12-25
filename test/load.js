// Usage: npm run load -- http://127.0.0.1:3000 50 5
import WebSocket from 'ws'
import { once } from 'node:events'
import assert from 'node:assert/strict'

const [base = 'http://127.0.0.1:3000', num = '50', length = '5'] = process.argv.slice(2)
const roots = base.split(',').map((s) => s.replace(/\/$/, ''))
const count = Number(num),
  n = Number(length)
const path = '/api/matches/demo'
const seen = new Map()
const clients = new Set()
const timeout = setTimeout(() => {
  console.error('Feed stalled or a client missed a delivery')
  process.exit(1)
}, 60000)
async function connect(root, seq, onBall) {
  const ws = new WebSocket(root.replace(/^http/, 'ws') + '/ws?matchId=demo&since=' + seq)
  clients.add(ws)
  ws.on('message', (data) => {
    const b = JSON.parse(data)
    if (b.type !== 'ball') return
    assert.equal(b.seq, ++seq, 'Sequence gap or duplicate')
    onBall(b)
  })
  await once(ws, 'open')
  return ws
}
const snapshot = async () => (await (await fetch(roots[0] + path)).json()).state.seq
const initial = await snapshot()
let after = Infinity
await Promise.all(
  Array.from({ length: count }, (_, j) =>
    connect(roots[j % roots.length], initial, (b) => {
      if (b.seq <= after) return
      if (!seen.has(b.seq)) seen.set(b.seq, [])
      seen.get(b.seq).push(Date.now() - b.timestamp)
    })
  )
)
after = await snapshot()
const until = async (pred) => {
  while (!pred()) await new Promise((resolve) => setTimeout(resolve, 15))
}
await until(() => seen.get(after + n)?.length === count)
const timings = []
for (let k = 1; k <= n; k++) {
  const row = seen.get(after + k)
  assert.equal(row?.length, count)
  timings.push(...row)
}
timings.sort((a, b) => a - b)
const summary = {
  clients: count,
  deliveries: n,
  received: timings.length,
  minMs: timings[0],
  p95Ms: timings[Math.floor(timings.length * 0.95)],
  maxMs: timings.at(-1),
}
console.log(summary)
assert(timings.at(-1) < 1000, 'Exceeded latency goal. Check machine clock sync on remote runs.')
const ids = []
const replay = await connect(roots.at(-1), after, (b) => ids.push(b.seq))
await until(() => ids.length >= n + 1)
const http = await (await fetch(roots[0] + path + '/balls?since=' + after)).json()
assert.deepEqual(
  http.balls.slice(0, n).map((b) => b.seq),
  ids.slice(0, n)
)
console.log('Replay agrees with HTTP and continued in sequence into live play.', ids.slice(0, n + 1))
for (const ws of clients) ws.close()
clearTimeout(timeout)
