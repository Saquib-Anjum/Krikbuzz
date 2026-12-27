import { useState, useEffect } from 'react'
import { AuthProvider, useSession } from '../providers/AuthProvider.jsx'
import { Login } from '../features/auth/Login.jsx'
import { UserMenu } from '../features/auth/UserMenu.jsx'
import { Modal } from '../components/ui/Modal.jsx'
import { Toast } from '../components/ui/Toast.jsx'
import { LiveRoom } from './LiveRoom.jsx'
import { Radio } from 'lucide-react'
import '../styles/scores.css'

export function ScoreSwitch({ live = false }) {
  return (
    <nav className="scoreSwitch" aria-label="Score source">
      <a href="/match" aria-current={!live ? 'page' : undefined}>
        Simulation
      </a>
      <a href="/live" aria-current={live ? 'page' : undefined}>
        <Radio size={16} /> Live scores
      </a>
    </nav>
  )
}

export function LiveScores() {
  const [toast, say] = useState('')
  useEffect(() => {
    const id = setTimeout(() => say(''), 4500)
    return () => clearTimeout(id)
  }, [toast])
  return (
    <AuthProvider say={say}>
      <LivePage say={say} />
      {toast && <Toast toast={toast} />}
    </AuthProvider>
  )
}
function LivePage({ say }) {
  const { user, setUser, logout } = useSession()
  const [modal, open] = useState('')
  const [selected, select] = useState(new URLSearchParams(location.search).get('match'))
  const [feed, setFeed] = useState({ status: 'loading', matches: [] })
  useEffect(() => {
    const controller = new AbortController()
    let timer
    async function update() {
      try {
        const res = await fetch('/api/live-scores', { signal: controller.signal, cache: 'no-store' })
        if (!res.ok) throw Error()
        setFeed(await res.json())
      } catch {
        if (!controller.signal.aborted) setFeed((f) => ({ ...f, status: 'stale' }))
      } finally {
        if (!controller.signal.aborted) timer = setTimeout(update, 30000)
      }
    }
    update()
    return () => {
      controller.abort()
      clearTimeout(timer)
    }
  }, [])
  const messages = {
    loading: 'Checking for scores…',
    unconfigured:
      'Live scores are waiting for a CricketData API key. You can still play the simulation.',
    stale: 'Couldn’t refresh scores. Any scores below are from the last successful update.',
  }
  const game = feed.matches.find((m) => m.id === selected) || feed.matches[0]
  function choose(id) {
    select(id)
    history.replaceState(null, '', '/live?match=' + encodeURIComponent(id))
  }
  function login() {
    open('Log in')
  }
  return (
    <>
      <header>
        <div className="container row between">
          <a className="brand row" href="/">
            <img src="/mark.svg" alt="" />
            Krikbuzz<span>Live</span>
          </a>
          <button className="primary" onClick={() => (user ? open('Account') : login())}>
            {user ? user.name.split(' ')[0] : 'Log in'}
          </button>
        </div>
      </header>
      <main className="container realScores">
        <div className="liveTools">
          <ScoreSwitch live />
          {game && (
            <select
              aria-label="Select cricket match"
              value={game.id}
              onChange={(e) => choose(e.target.value)}
            >
              {feed.matches.map((m) => (
                <option value={m.id} key={m.id}>
                  {m.matchEnded ? 'Final' : 'Live'} · {m.name}
                </option>
              ))}
            </select>
          )}
        </div>
        {messages[feed.status] && (
          <p className="warning" role="status">
            {messages[feed.status]}
          </p>
        )}
        {!game && !messages[feed.status] && <p>No matches on this feed.</p>}
        {game && <LiveRoom key={game.id} {...{ game, feed, user, login, say }} />}
        <h2 id="fixtures">All matches · {feed.matches.length}</h2>
        <div className="scoreGrid">
          {feed.matches.map((m) => (
            <button
              className="card"
              key={m.id}
              aria-pressed={game.id === m.id}
              onClick={() => {
                choose(m.id)
                window.scrollTo(0, 0)
              }}
            >
              <strong>
                {m.matchEnded ? 'Final' : feed.status === 'stale' ? 'Last known score' : 'In progress'}
              </strong>
              <h2>{m.name}</h2>
              {m.score.map((s, i) => (
                <div className="row between" key={i}>
                  <span>{s.inning}</span>
                  <b>
                    {s.r}/{s.w} <small>({s.o} ov)</small>
                  </b>
                </div>
              ))}
              <p>{m.status}</p>
            </button>
          ))}
        </div>
      </main>
      {modal === 'Log in' && (
        <Login
          onSession={(s) => {
            setUser(s.user)
            open('')
          }}
          close={() => open('')}
        />
      )}
      {modal === 'Account' && user && (
        <Modal title="Account" close={() => open('')}>
          <UserMenu
            live
            user={user}
            say={say}
            logout={() => {
              logout()
              open('')
            }}
          />
        </Modal>
      )}
    </>
  )
}
