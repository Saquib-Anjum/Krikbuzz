import React, { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  Bell,
  BellRing,
  CircleUserRound,
  LogOut,
  MessageCircle,
  MessagesSquare,
  Radio,
  RefreshCw,
  Sparkles,
  Target,
  Trophy,
  WifiOff,
} from 'lucide-react'
import { api, room, useLive, read, save, toggleAlerts } from './live.js'
import { Login, Ask, Predictions, Chat, Ranks, Modal } from './Fans.jsx'
import { Hero, MatchTabs } from './Cricket.jsx'
import './style.css'

function App() {
  const { match, status, caught, retry } = useLive()
  const [user, setUser] = useState(() => read('session', sessionStorage)?.user)
  const [modal, open] = useState(''),
    [view, select] = useState('Match centre')
  const [alerts, ring] = useState(!!read('alerts')),
    [toast, say] = useState('')
  const [returnTo, after] = useState('')
  useEffect(() => {
    function expired() {
      save('session', null, sessionStorage)
      setUser(null)
      say('Session expired. Please log in again.')
    }
    addEventListener('expired', expired)
    if (user)
      api('/api/auth/me')
        .then(({ user }) => setUser(user))
        .catch(() => {})
    return () => removeEventListener('expired', expired)
  }, [])
  useEffect(() => {
    if (!toast) return
    const id = setTimeout(() => say(''), 4800)
    return () => clearTimeout(id)
  }, [toast])
  function login() {
    after(modal)
    open('Log in')
  }
  function navigate(label) {
    if (['Fan chat', 'Leaderboard'].includes(label)) open(label)
    else {
      select(label)
      window.scrollTo({ top: 0, behavior: 'instant' })
    }
  }
  async function toggle() {
    try {
      say(await toggleAlerts(match, alerts, user))
      ring(!!read('alerts'))
    } catch (e) {
      say(e.message)
    }
  }
  async function logout() {
    try {
      await api('/api/auth/logout', {})
    } catch {
      /* local logout still works */
    }
    save('session', null, sessionStorage)
    setUser(null)
    open('')
  }
  const nav = [
    ['Match centre', Radio],
    ['Ask', Sparkles],
    ['Predict', Target],
    ['Leaderboard', Trophy],
    ['Fan chat', MessageCircle],
  ]
  const page = { match, user, login, rank: () => open('Leaderboard') }
  return (
    <>
      <header>
        <div className="container row between">
          <a className="brand row" href="/" aria-label="Krikbuzz Live home">
            <img src="/mark.svg" alt="" />
            Krikbuzz<span>Live</span>
          </a>
          <nav aria-label="Main navigation" className="row">
            {nav.map(([name, Icon], j) => (
              <button
                key={name}
                className={'nav' + j}
                aria-current={(modal || view) === name ? 'page' : undefined}
                onClick={() => navigate(name)}
              >
                <Icon size={18} />
                <span>{name}</span>
                <em>{['Match', 'Ask', 'Predict', 'Ranks', 'Chat'][j]}</em>
              </button>
            ))}
          </nav>
          <div className="row account">
            <button
              className="icon bell"
              disabled={!match}
              aria-label="Wicket alerts"
              aria-pressed={alerts}
              title="Toggle wicket alerts"
              onClick={toggle}
            >
              {alerts ? <BellRing /> : <Bell />}
            </button>
            <button className="primary" onClick={() => (user ? open('Account') : login())}>
              <CircleUserRound size={18} />
              <span>{user ? user.name.split(' ')[0] : 'Log in'}</span>
            </button>
          </div>
        </div>
      </header>
      <main className={'container view' + nav.findIndex(([name]) => name === view)}>
        {!match ? (
          <section className="card empty" role="status">
            <Radio />
            <h2>{status === 'Connecting' ? 'Connecting to the match…' : 'Waiting for a connection'}</h2>
            <button className="textBtn" onClick={retry}>
              <RefreshCw size={15} /> Retry now
            </button>
          </section>
        ) : (
          <>
            {status !== 'Live' && (
              <div role="status" className="warning row">
                <WifiOff size={16} /> {status} · Last saved score <button onClick={retry}>Retry</button>
              </div>
            )}
            <Hero match={match} status={status} />
            <div className="columns">
              <MatchTabs match={match} />
              <aside>
                <Ask match={match} />
                <Predictions key={user?.id || 'guest'} {...page} />
                <section className="card pad chatCard">
                  <h2 className="row">
                    <MessagesSquare size={21} /> Fan chat
                  </h2>
                  <Chat {...page} />
                </section>
              </aside>
            </div>
          </>
        )}
      </main>
      {modal === 'Log in' ? (
        <Login
          onSession={(s) => {
            setUser(s.user)
            open(returnTo)
          }}
          close={() => open(returnTo)}
        />
      ) : (
        modal && (
          <Modal title={modal} close={() => open('')}>
            {modal === 'Account' && user && (
              <>
                <p>
                  {user.name} · {user.role}
                </p>
                <p>{user.email}</p>
                {user.role === 'admin' && (
                  <button
                    className="primary"
                    onClick={() => api(room + '/simulate', {}).catch((e) => say(e.message))}
                  >
                    Simulate a ball
                  </button>
                )}
                <button className="textBtn" onClick={logout}>
                  <LogOut size={16} /> Log out
                </button>
              </>
            )}
            {match && modal === 'Leaderboard' && <Ranks {...page} />}
            {match && modal === 'Fan chat' && <Chat {...page} />}
          </Modal>
        )
      )}
      {(toast || caught > 0) && (
        <div className="toast" role="status">
          {toast || `Caught up on ${caught} missed deliveries`}
        </div>
      )}
    </>
  )
}
createRoot(document.getElementById('root')).render(<App />)
if ('serviceWorker' in navigator)
  navigator.serviceWorker.register('/sw.js').catch(() => console.warn('Offline shell unavailable'))
