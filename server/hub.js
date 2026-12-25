import { WebSocketServer, WebSocket } from 'ws'
import { randomUUID } from 'node:crypto'
import { createClient } from 'redis'

export function cursor(value) {
  if (value === null || value === undefined) return 0
  if (typeof value !== 'string' || !/^\d+$/.test(value) || !Number.isSafeInteger(Number(value)))
    throw new RangeError('Invalid since cursor')
  return Number(value)
}

export function hub(server, store, env) {
  const wss = new WebSocketServer({ noServer: true, maxPayload: 1024, perMessageDeflate: false })
  const node = randomUUID(),
    channel = env.REDIS_CHANNEL || 'krikbuzz:demo:v1'
  let pub,
    sub,
    closed = false
  function send(ws, data) {
    if (ws.readyState === WebSocket.OPEN) ws.send(data)
  }
  // Each client has one cursor. No live event can overtake an unfinished replay.
  function drain(ws) {
    if (closed || ws.readyState !== WebSocket.OPEN || ws.pumping) return
    if (ws.bufferedAmount > 512 * 1024) {
      ws.pumping = true
      setTimeout(() => {
        ws.pumping = false
        drain(ws)
      }, 30).unref()
      return
    }
    const batch = store.since(ws.seq, 100)
    for (const b of batch) {
      send(ws, JSON.stringify(b))
      ws.seq = b.seq
    }
    if (batch.length === 100) {
      ws.pumping = true
      setImmediate(() => {
        ws.pumping = false
        drain(ws)
      })
    }
  }
  function broadcast(event) {
    const body = JSON.stringify(event)
    for (const ws of wss.clients) {
      if (event.type === 'ball') {
        if (ws.seq >= event.seq || ws.pumping) continue
        if (ws.seq + 1 !== event.seq || ws.bufferedAmount > 512 * 1024) {
          drain(ws)
          continue
        }
        send(ws, body)
        ws.seq = event.seq
      } else if (!ws.pumping && ws.bufferedAmount < 512 * 1024) send(ws, body)
    }
  }
  if (env.REDIS_URL) {
    pub = createClient({ url: env.REDIS_URL, disableOfflineQueue: true })
    sub = pub.duplicate()
    for (const c of [pub, sub])
      c.on('error', () => console.warn('Redis disconnected. Using durable ball catch-up.'))
    Promise.all([pub.connect(), sub.connect()])
      .then(() =>
        sub.subscribe(channel, (msg) => {
          const payload = JSON.parse(msg)
          if (payload.node !== node) broadcast(payload.event)
        })
      )
      .catch(() => console.warn('Redis unavailable'))
  }
  server.on('upgrade', (req, socket, head) => {
    try {
      const u = new URL(req.url, 'http://localhost')
      if (u.pathname !== '/ws' || u.searchParams.get('matchId') !== 'demo') return socket.destroy()
      const seq = cursor(u.searchParams.get('since'))
      if (seq > store.state().seq) return socket.destroy()
      wss.handleUpgrade(req, socket, head, (ws) => {
        ws.seq = seq
        ws.alive = true
        ws.on('pong', () => {
          ws.alive = true
        })
        ws.on('error', () => ws.terminate())
        drain(ws)
      })
    } catch {
      socket.destroy()
    }
  })
  const ping = setInterval(() => {
    for (const ws of wss.clients) {
      if (!ws.alive) {
        ws.terminate()
        continue
      }
      ws.alive = false
      ws.ping()
    }
  }, 20000)
  // Repair gaps after a lost pub/sub message, even when no newer ball has arrived.
  const check = setInterval(() => {
    if (!wss.clients.size) return
    const seq = store.get("SELECT max(seq) AS seq FROM balls WHERE match='demo'").seq
    for (const ws of wss.clients) if (ws.seq < seq) drain(ws)
  }, 300)
  return {
    emit(event) {
      broadcast(event)
      if (pub?.isReady) pub.publish(channel, JSON.stringify({ node, event })).catch(() => {})
    },
    close() {
      closed = true
      clearInterval(check)
      clearInterval(ping)
      for (const ws of wss.clients) ws.terminate()
      wss.close()
      for (const c of [pub, sub]) if (c?.isOpen) c.destroy()
    },
  }
}
