import { socketEvents } from '../../constants/socketEvents.js'
import { useEffect, useState } from 'react'
import { deliver } from '../../../shared/cricket.js'
import { read, save } from '../../services/storage.js'
import { getMatch } from './match.api.js'
import { openSocket } from '../../services/socket.js'

function upsert(rows, item, key = 'id') {
  return [...rows.filter((x) => x[key] !== item[key]), item].sort((a, b) => a[key] - b[key]).slice(-60)
}
export function useLive() {
  const [match, set] = useState(() => read('score-v1'))
  const [status, statusTo] = useState('Connecting')
  const [caught, setCaught] = useState(0)
  const [retry, again] = useState(0)
  useEffect(() => {
    let closed = false,
      socket,
      timer,
      attempt = 0,
      stale
    let model = read('score-v1'),
      opened = false,
      missed = 0,
      first = true
    function commit(next) {
      model = next
      set(model)
      const { state, balls, summaries, ai } = model
      save('score-v1', { state, balls, summaries, ai, chat: [], leaderboard: [] })
    }
    function reconnect() {
      if (closed) return
      clearTimeout(stale)
      clearTimeout(timer)
      statusTo(navigator.onLine ? 'Reconnecting' : 'Offline')
      timer = setTimeout(connect, Math.min(8000, 500 * 2 ** attempt++))
    }
    function watch() {
      clearTimeout(stale)
      stale = setTimeout(() => socket?.close(), 9500)
    }
    function processEvent(e) {
      if (closed || e.target !== socket) return
      const event = JSON.parse(e.data)
      if (event.type === socketEvents.ball) {
        if (event.seq <= model.state.seq) return
        if (event.seq !== model.state.seq + 1) {
          socket.close()
          return
        }
        const state = structuredClone(model.state)
        deliver(state, event.outcome, event.timestamp)
        if (state.round !== event.round || state.innings.at(-1).runs !== event.score.runs) {
          model = null
          socket.close()
          return
        }
        const balls = model.state.round === event.round ? [...model.balls, event] : [event]
        commit({ ...model, state, balls })
        if (Date.now() - event.timestamp > 3500) {
          missed++
          setCaught(missed)
        } else if (missed) {
          missed = 0
          setTimeout(() => setCaught(0), 6500)
        }
        if (event.wicket && Date.now() - event.timestamp < 3500 && read('alerts') === 'local')
          navigator.serviceWorker?.ready.then((r) =>
            r.showNotification(
              'Wicket! ' + event.team + ' ' + event.score.runs + '/' + event.score.wickets,
              { body: event.commentary, icon: '/icon-192.png', tag: 'wicket-' + event.seq }
            )
          )
        watch()
      }
      if (event.type === socketEvents.commentary)
        commit({
          ...model,
          ai: 'online',
          balls: model.balls.map((b) =>
            b.seq === event.seq ? { ...b, commentary: event.commentary, source: 'model' } : b
          ),
        })
      if (event.type === socketEvents.summary)
        commit({ ...model, summaries: [event.summary, ...model.summaries].slice(0, 2) })
      if (event.type === socketEvents.chat) commit({ ...model, chat: upsert(model.chat, event.message) })
      if (event.type === socketEvents.leaderboard) commit({ ...model, leaderboard: event.leaderboard })
    }
    async function connect() {
      if (closed) return
      try {
        if (!model || first) {
          first = false
          const fresh = await getMatch()
          if (closed) return
          commit(fresh)
        }
        const own = (socket = openSocket(model.state.seq))
        own.onmessage = processEvent
        own.onopen = async () => {
          if (closed || socket !== own) return
          attempt = 0
          statusTo('Live')
          watch()
          if (opened) setCaught(0)
          opened = true
          // Refresh ephemeral data after opening. Replay alone advances the score.
          try {
            const extra = await getMatch()
            if (closed || socket !== own || !model) return
            const chat = extra.chat.reduce((rows, item) => upsert(rows, item), model.chat)
            const updates = new Map(
              extra.balls.filter((b) => b.source === 'model').map((b) => [b.seq, b])
            )
            const balls = model.balls.map((b) => updates.get(b.seq) || b)
            commit({
              ...model,
              balls,
              chat,
              leaderboard: extra.leaderboard,
              summaries: extra.summaries,
              pushKey: extra.pushKey,
              ai: extra.ai,
            })
          } catch {
            /* next reconnect refreshes auxiliary data */
          }
        }
        own.onclose = () => {
          if (socket === own) reconnect()
        }
        own.onerror = () => {
          if (socket === own) own.close()
        }
      } catch {
        reconnect()
      }
    }
    function online() {
      clearTimeout(timer)
      if (!socket || socket.readyState >= 2) connect()
    }
    function offline() {
      statusTo('Offline')
      socket?.close()
    }
    addEventListener('online', online)
    addEventListener('offline', offline)
    connect()
    return () => {
      closed = true
      clearTimeout(timer)
      clearTimeout(stale)
      socket?.close()
      removeEventListener('online', online)
      removeEventListener('offline', offline)
    }
  }, [retry])
  return { match, status, caught, retry: () => again((x) => x + 1) }
}
