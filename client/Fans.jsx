import React, { useEffect, useRef, useState } from 'react'
import {
  ArrowUp,
  CheckCircle2,
  Clock3,
  LockKeyhole,
  MessagesSquare,
  Mic,
  SendHorizontal,
  Sparkles,
  Target,
  Trophy,
  X,
} from 'lucide-react'
import { predictionWindow, buckets, current } from '../shared/cricket.js'
import { api, room, save } from './live.js'

export function Modal({ title, close, children }) {
  const ref = useRef(null)
  useEffect(() => {
    const el = ref.current
    el.showModal()
    return () => el.close()
  }, [])
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={close}
      onClick={(e) => e.target === ref.current && close()}
    >
      <div className="modalContent">
        <div className="row between">
          <h2>{title}</h2>
          <button className="icon" aria-label="Close dialog" onClick={close}>
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  )
}
export function Login({ onSession, close }) {
  const [signup, setSignup] = useState(false)
  const [error, fail] = useState('')
  const [busy, wait] = useState(false)
  async function submit(e) {
    e.preventDefault()
    const values = Object.fromEntries(new FormData(e.currentTarget))
    try {
      wait(true)
      fail('')
      const session = await api('/api/auth/' + (signup ? 'signup' : 'login'), values)
      save('session', session, sessionStorage)
      onSession(session)
    } catch (err) {
      fail(err.message)
    } finally {
      wait(false)
    }
  }
  return (
    <Modal close={close} title={signup ? 'Join Krikbuzz' : 'Log in to Krikbuzz'}>
      <p>Make predictions, earn points and join the fan chat.</p>
      <form onSubmit={submit} className="auth">
        {signup && (
          <label>
            Name
            <input required maxLength="36" name="name" placeholder="Your name" autoComplete="name" />
          </label>
        )}
        <label>
          Email
          <input required type="email" name="email" placeholder="you@example.com" autoComplete="email" />
        </label>
        <label>
          Password
          <input
            required
            minLength="8"
            maxLength="128"
            name="password"
            placeholder="At least 8 characters"
            type="password"
            autoComplete={signup ? 'new-password' : 'current-password'}
          />
        </label>
        {error && (
          <span role="alert" className="error">
            {error}
          </span>
        )}
        <button className="primary" disabled={busy}>
          {busy ? 'Please wait…' : signup ? 'Create account' : 'Log in'}
        </button>
      </form>
      <button
        className="textBtn"
        onClick={() => {
          setSignup(!signup)
          fail('')
        }}
      >
        {signup ? 'Already a member? Log in' : 'New here? Create account'}
      </button>
    </Modal>
  )
}
export function Ask({ match }) {
  const [question, set] = useState(''),
    [result, answer] = useState(null),
    [busy, wait] = useState(false)
  const [error, fail] = useState(''),
    [listening, listen] = useState(false)
  const speech = useRef()
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition
  useEffect(
    () => () => {
      speech.current?.abort()
    },
    []
  )
  async function send(q) {
    if (!q.trim() || busy) return
    try {
      fail('')
      wait(true)
      const data = await api(room + '/ask', { question: q })
      answer({ ...data, q })
      set('')
    } catch (e) {
      fail(e.message)
    } finally {
      wait(false)
    }
  }
  function voice() {
    if (listening) {
      speech.current?.stop()
      return
    }
    const mic = (speech.current = new Recognition())
    mic.lang = 'en-IN'
    mic.onresult = (e) => {
      const q = e.results[0][0].transcript
      set(q)
      send(q)
    }
    mic.onerror = () => fail('Couldn’t hear that. Check microphone access or type a question.')
    mic.onend = () => listen(false)
    try {
      mic.start()
      listen(true)
    } catch {
      fail('Microphone unavailable.')
    }
  }
  return (
    <section className="card ask pad" id="ask">
      <div className="row between">
        <h2 className="row">
          <Sparkles size={21} fill="currentColor" /> Ask the match
        </h2>
        <span className="tag" title="Answers use recorded match data">
          {match.ai === 'local' ? 'Local' : match.ai === 'degraded' ? 'Fallback' : 'AI'}
        </span>
      </div>
      {!result && <p>Get answers from the live scorecard.</p>}
      <div className="row prompts">
        {['Top scorer?', 'Last over?', 'What did I miss?'].map((q) => (
          <button key={q} disabled={busy} onClick={() => send(q)}>
            {q}
          </button>
        ))}
      </div>
      <div aria-live="polite">
        {busy ? (
          <p>Checking the scorecard…</p>
        ) : (
          result && (
            <div className="result">
              <b>{result.q}</b>
              <p>{result.answer}</p>
              <div className="row between">
                <small>
                  {result.source === 'model'
                    ? 'AI + scorecard'
                    : result.source === 'refusal'
                      ? 'Unavailable'
                      : 'Scorecard'}{' '}
                  · Delivery #{result.seq}
                </small>
              </div>
            </div>
          )
        )}
      </div>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <form
        className="composer row"
        onSubmit={(e) => {
          e.preventDefault()
          send(question)
        }}
      >
        <input
          maxLength="300"
          aria-label="Ask the match"
          placeholder={listening ? 'Listening…' : 'Ask a question…'}
          value={question}
          onChange={(e) => set(e.target.value)}
        />
        {Recognition && (
          <button
            type="button"
            onClick={voice}
            className={'icon ' + (listening ? 'listening' : '')}
            aria-label="Ask by voice"
          >
            <Mic size={18} />
          </button>
        )}
        <button className="send" aria-label="Send question" disabled={busy}>
          <ArrowUp size={19} />
        </button>
      </form>
    </section>
  )
}
const key = (p) => p && [p.round, p.innings, p.over].join('-')
export function Predictions({ match, user, login, rank }) {
  const [data, update] = useState({ predictions: [], points: 0 })
  const [error, fail] = useState(''),
    [busy, wait] = useState(false)
  const w = predictionWindow(match.state),
    last = match.balls.at(-1)
  const windowId = key(w)
  useEffect(() => {
    if (!user) return
    let stale = false
    api(room + '/predictions')
      .then((d) => {
        if (!stale) update(d)
      })
      .catch((e) => fail(e.message))
    return () => {
      stale = true
    }
  }, [user, windowId, last?.overEnd])
  const pick = data.predictions.find((p) => key(p) === windowId)
  const previous = data.predictions.find((p) => p.points !== null || p.void)
  async function choose(bucket) {
    if (!user) return login()
    try {
      wait(true)
      fail('')
      const { prediction } = await api(room + '/predictions', { ...w, bucket })
      update((prev) => ({ ...prev, predictions: [prediction, ...prev.predictions] }))
    } catch (e) {
      fail(e.message)
    } finally {
      wait(false)
    }
  }
  return (
    <section className="card pad predict">
      <div className="row between">
        <h2 className="row">
          <Target size={21} /> Predict the over
        </h2>
        <button className="reward" onClick={rank} aria-label="View leaderboard">
          <Trophy size={14} /> {data.points} pts
        </button>
      </div>
      {w ? (
        <>
          <p>
            How many runs in <b>over {w.over}</b>
            {w.innings !== current(match.state).number ? ' of innings ' + w.innings : ''}?
          </p>
          <div className="row picks">
            {buckets.map((value) => (
              <button
                key={value}
                disabled={busy || !!pick}
                onClick={() => choose(value)}
                className={pick?.bucket === value ? 'picked' : ''}
              >
                {pick?.bucket === value && <CheckCircle2 size={15} />}
                {value.replace('-', '–')}
              </button>
            ))}
          </div>
          <small className="row">
            {pick ? (
              <>
                <LockKeyhole size={13} /> Pick locked · Results after the over
              </>
            ) : (
              <>
                <Clock3 size={14} /> Tap to lock before the first ball
              </>
            )}
          </small>
        </>
      ) : (
        <p>The final over is in progress. Picks reopen next match.</p>
      )}
      {previous && (
        <div className="lastPick">
          Over {previous.over} ·{' '}
          {previous.void ? 'Voided' : `${previous.actual} runs · +${previous.points} pts`}
        </div>
      )}
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
    </section>
  )
}

export function Chat({ match, user, login }) {
  const [text, set] = useState(''),
    [error, fail] = useState(''),
    [busy, wait] = useState(false)
  const ref = useRef(null)
  const tail = match.chat.at(-1)?.id
  useEffect(() => {
    const el = ref.current
    if (el) el.scrollTop = el.scrollHeight
  }, [tail])
  async function submit(e) {
    e.preventDefault()
    if (!user) return login()
    if (!text.trim() || busy) return
    try {
      wait(true)
      fail('')
      await api(room + '/chat', { text })
      set('')
    } catch (e) {
      fail(e.message)
    } finally {
      wait(false)
    }
  }
  return (
    <section className="chat">
      <div className="chatList" ref={ref} role="log" aria-live="polite">
        {!match.chat.length && (
          <div className="empty">
            <MessagesSquare />
            <b>Start the conversation</b>
            <p>Who’s your pick for player of the match?</p>
          </div>
        )}
        {match.chat.map((m) => (
          <div key={m.id} className="chatRow">
            <span className="avatar">{m.name[0]?.toUpperCase()}</span>
            <div>
              <b>{m.name}</b>{' '}
              <small>
                {new Date(m.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </small>
              <p>{m.text}</p>
            </div>
          </div>
        ))}
      </div>
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      <form className="composer row" onSubmit={submit}>
        <input
          aria-label="Fan chat message"
          maxLength="280"
          placeholder="Join the conversation…"
          onChange={(e) => set(e.target.value)}
          value={text}
        />
        <button className="send" aria-label="Send message" disabled={busy}>
          <SendHorizontal size={17} />
        </button>
      </form>
      <small>
        {match.ai === 'local' ? 'Local filter' : 'AI moderation'} · 5 messages per 10 seconds
      </small>
    </section>
  )
}
export function Ranks({ match, user }) {
  return (
    <>
      <p>
        Earn 10 points for an exact pick, 3 for an adjacent bucket. Scores carry over between simulated
        matches.
      </p>
      {!match.leaderboard.length ? (
        <div className="empty">
          <Trophy />
          <b>First place is open</b>
          <p>Make a pick and finish an over to join the board.</p>
        </div>
      ) : (
        <table>
          <thead>
            <tr>
              {['Rank', 'Fan', 'Exact', 'Picks', 'Pts'].map((n) => (
                <th key={n}>{n}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {match.leaderboard.map((r) => (
              <tr key={r.userId} className={r.userId === user?.id ? 'me' : ''}>
                <td>#{r.rank}</td>
                <th>{r.name}</th>
                <td>{r.correct}</td>
                <td>{r.played}</td>
                <td>
                  <b>{r.points}</b>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  )
}
