import { useState, useEffect, useRef } from 'react'
import { Bell, MessagesSquare, Send, Trophy, Target } from 'lucide-react'
import { Stadium } from '../features/match/Stadium.jsx'
import { BallFlight } from '../features/match/BallFlight.jsx'
import { Chat } from '../features/chat/FanChat.jsx'
import { Ask } from '../features/ai/AskMatch.jsx'
import { api } from '../services/api.js'

const score = (s) => s.r + '/' + s.w + ' (' + s.o + ' ov)'
const summary = (m) => m.score.map((s) => s.inning + ' ' + score(s)).join(' · ')
function rate(s) {
  const balls = Math.floor(s.o) * 6 + Math.round((s.o % 1) * 10)
  return balls ? ((s.r * 6) / balls).toFixed(2) : '—'
}
function Board({ game, feed }) {
  const banner = useRef(null)
  const [title, ...competition] = game.name.split(', ')
  const [alerts, toggle] = useState(false)
  const text = summary(game) + ' · ' + game.status
  const last = useRef(text)
  useEffect(() => {
    if (alerts && last.current !== text && Notification.permission === 'granted') {
      const options = { body: text, tag: game.id, data: { liveId: game.id } }
      if (navigator.serviceWorker?.controller)
        navigator.serviceWorker.ready
          .then((r) => r.showNotification(title, options))
          .catch(() => toggle(false))
      else
        try {
          new Notification(title, options)
        } catch {
          toggle(false)
        }
    }
    last.current = text
  }, [text, alerts])
  const share =
    'https://t.me/share/url?' +
    new URLSearchParams({
      url: location.origin + '/live?match=' + encodeURIComponent(game.id),
      text: title + ' · ' + text,
    })
  return (
    <section className="score card">
      <div className="banner" ref={banner}>
        <Stadium />
        <div className="shade" />
        <BallFlight banner={banner} />
        <div className="heroContent">
          <div className="row meta">
            <span className={'status ' + (game.matchEnded || feed.status !== 'ready' ? 'down' : '')}>
              <i />
              {game.matchEnded ? 'Final' : feed.status === 'ready' ? 'Live' : 'Saved'}
            </span>
            <strong>{competition.join(' · ') || 'CricketData'}</strong>
          </div>
          <h1>{title}</h1>
          {game.score.map((s, i) => (
            <div key={i} className="liveLine">
              <span>{s.inning.replace(/ Inning 1$/, '')}</span>
              <b>
                {s.r}/{s.w}
              </b>
              <span>{s.o} ov</span>
            </div>
          ))}
          <div className="liveNote">{game.status}</div>
        </div>
      </div>
      <div className="liveBar">
        <span>CricketData · {new Date(feed.updated).toLocaleString()} · 15 min updates</span>
        {'Notification' in window && !game.matchEnded && (
          <button
            aria-pressed={alerts}
            onClick={async () => {
              if (alerts) return toggle(false)
              if ((await Notification.requestPermission()) === 'granted') toggle(true)
              else window.alert('Allow browser notifications to receive score alerts.')
            }}
          >
            <Bell size={16} />
            {alerts ? 'Alerts on · page open' : 'Score alerts'}
          </button>
        )}
        <a href={share} target="_blank" rel="noopener noreferrer">
          <Send size={16} />
          Share on Telegram
        </a>
      </div>
    </section>
  )
}
export function LiveRoom({ game, feed, user, login, say }) {
  const path = '/api/live-scores/' + encodeURIComponent(game.id)
  const [room, setRoom] = useState({ history: [], ranks: [], chat: [], ai: 'local' })
  const [error, fail] = useState('')
  const [tab, select] = useState('Updates')
  const [version, refresh] = useState(0)
  const [pick, setPick] = useState({})
  const [busy, wait] = useState(false)
  useEffect(() => {
    let active = true,
      timer
    async function load() {
      try {
        const data = await api(path)
        if (active) {
          setRoom(data)
          fail('')
        }
      } catch (e) {
        if (active) fail(e.message)
      }
      if (active) timer = setTimeout(load, 5000)
    }
    load()
    return () => {
      active = false
      clearTimeout(timer)
    }
  }, [version, feed.updated, path])
  useEffect(() => {
    let active = true
    setPick({})
    if (user)
      api(path + '/pick')
        .then((p) => {
          if (active) setPick(p)
        })
        .catch((e) => say(e.message))
    return () => {
      active = false
    }
  }, [user?.id, feed.updated, path, version])
  async function predict(value) {
    if (!user) return login()
    wait(true)
    try {
      setPick(await api(path + '/pick', { pick: value, updated: feed.updated }))
    } catch (e) {
      say(e.message)
    } finally {
      wait(false)
    }
  }
  const match = { ...room, path, refresh: () => refresh((v) => v + 1) }
  const history = room.history.length ? room.history : [{ ...game, at: feed.updated }]
  return (
    <>
      <Board game={game} feed={feed} />
      <nav className="liveNav">
        {[
          ['Updates', 'updates'],
          ['Ask AI', 'ask'],
          ['Predict', 'livePicks'],
          ['Fan chat', 'liveChat'],
          ['Leaderboard', 'liveRanks'],
          ['All matches', 'fixtures'],
        ].map(([name, id]) => (
          <a key={id} href={'#' + id}>
            {name}
          </a>
        ))}
      </nav>
      {error && <p role="alert">{error}</p>}
      <div className="columns">
        <div className="liveStack">
          <section className="card mainPanel" id="updates">
            <div className="row tabs">
              {['Updates', 'Scorecard', 'Insights'].map((t) => (
                <button key={t} aria-pressed={tab === t} onClick={() => select(t)}>
                  {t}
                </button>
              ))}
            </div>
            <div className="pad">
              {tab === 'Updates' ? (
                history.map((item) => (
                  <div className="liveEntry" key={item.at}>
                    <small>{new Date(item.at).toLocaleString()}</small>
                    <h3>{item.status}</h3>
                    <p>{summary(item)}</p>
                    {item.delta > 0 && <b>+{item.delta} runs since the previous update</b>}
                  </div>
                ))
              ) : !game.score.length ? (
                <p>Waiting for the first innings total.</p>
              ) : (
                game.score.map((s, i) => (
                  <div className="liveEntry" key={i}>
                    <h3>{s.inning}</h3>
                    {tab === 'Scorecard' ? (
                      <div className="row between">
                        <b>{score(s)}</b>
                        <span>Run rate {rate(s)}</span>
                      </div>
                    ) : (
                      <>
                        <p>
                          {s.w} wickets down · {rate(s)} runs per over
                        </p>
                        <progress
                          aria-label={s.inning + ' runs'}
                          value={s.r}
                          max={Math.max(1, ...game.score.map((line) => line.r))}
                        />
                        <b>{s.r} runs</b>
                      </>
                    )}
                  </div>
                ))
              )}
            </div>
          </section>
          <section id="livePicks" className="card pad">
            <h2 className="row">
              <Target size={20} />
              Predict the next update
            </h2>
            <p>
              Will the combined score rise by 20 runs or more at the next score change? A correct pick
              earns 10 points.
            </p>
            {pick.result != null && (
              <p>
                {pick.result === -1
                  ? 'Last pick void'
                  : pick.result === pick.pick
                    ? 'Correct! +10 points'
                    : 'Last pick missed'}
              </p>
            )}
            {game.matchEnded ? (
              <p>Match finished</p>
            ) : pick.result === null ? (
              <b>Locked · {pick.pick ? '20+' : 'Under 20'} runs</b>
            ) : (
              <div className="row">
                {[false, true].map((value) => (
                  <button
                    className="primary"
                    key={String(value)}
                    disabled={busy || !game.score.length || feed.status !== 'ready'}
                    onClick={() => predict(value)}
                  >
                    {value ? '20+ runs' : 'Under 20'}
                  </button>
                ))}
              </div>
            )}
          </section>
          <section id="liveRanks" className="card pad">
            <h2 className="row">
              <Trophy size={20} />
              Match leaderboard
            </h2>
            {!room.ranks.length && <p>Rankings appear when the first picks settle.</p>}
            {room.ranks.map((r, i) => (
              <div className="row between liveEntry" key={r.id}>
                <span>
                  {i + 1}. {r.name} · {r.played} picks
                </span>
                <b>{r.points} pts</b>
              </div>
            ))}
          </section>
        </div>
        <aside>
          <Ask match={match} />
          <section id="liveChat" className="card pad chatCard">
            <h2 className="row">
              <MessagesSquare size={20} />
              Fan chat
            </h2>
            <Chat match={match} user={user} login={login} />
          </section>
          {room.telegram && (
            <section className="card pad">
              <h2 className="row">
                <Send size={19} />
                Telegram updates
              </h2>
              <p>
                Automatic score digests are enabled for the configured chat. Use Share on Telegram to
                send this match to friends.
              </p>
            </section>
          )}
        </aside>
      </div>
    </>
  )
}
