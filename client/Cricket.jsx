import React, { useState } from 'react'
import {
  ArrowDown,
  BarChart3,
  ChevronDown,
  ClipboardList,
  MapPin,
  Radio,
  Sparkles,
  TrendingUp,
  Zap,
} from 'lucide-react'
import india from 'flag-icons/flags/4x3/in.svg'
import australia from 'flag-icons/flags/4x3/au.svg'
import { forecast } from './forecast.js'
import {
  buckets,
  predictionWindow,
  current,
  teams,
  overs,
  rate,
  bowlerIndex,
  target,
  OVERS,
} from '../shared/cricket.js'
import { Stadium } from './Stadium.jsx'

const label = {
  Wd: 'Wide',
  Nb: 'No ball',
  W: 'Wicket',
  0: 'Dot ball',
  1: 'Single',
  2: 'Two runs',
  3: 'Three runs',
  4: 'FOUR',
  6: 'SIX',
}
export function Outcome({ value }) {
  return (
    <span className={'outcome o' + value} title={label[value]} aria-label={label[value]}>
      {value}
    </span>
  )
}
export function Hero({ match, status }) {
  const s = match.state,
    i = current(s)
  const pair = [i.batters[i.striker], i.batters[i.nonStriker]]
  const bowler = i.bowlers[bowlerIndex(i)]
  const note =
    s.result ||
    (i.done
      ? `Australia need ${i.runs + 1} to win`
      : i.number === 2
        ? `Australia need ${target(s) - i.runs} from ${OVERS * 6 - i.legal} balls`
        : 'India chose to bat')
  return (
    <section className="score card" aria-label="Live scoreboard">
      <div className="banner">
        <Stadium />
        <div className="shade" />
        <div className="heroContent">
          <div className="row meta">
            <span className={'status ' + (status === 'Live' ? '' : 'down')}>
              <i />
              {status}
            </span>
            <strong>T20 International</strong>
            <span className="venue">
              <MapPin size={14} /> Wankhede Stadium, Mumbai
            </span>
            <span className="sim">Simulation</span>
          </div>
          <h1 className="sr">India vs Australia</h1>
          <div className="sides" aria-live="polite" aria-atomic="true">
            {teams.map((team, j) => {
              const line = s.innings[j]
              return (
                <div className={'row side ' + (line === i ? 'active' : '')} key={team.code}>
                  <img src={j ? australia : india} alt="" />
                  <span className="country">{team.name}</span>
                  {line ? (
                    <>
                      <b>
                        {line.runs}/{line.wickets}
                      </b>
                      <span className="over">
                        ({overs(line.legal)}
                        <span className="wide"> ov</span>)
                      </span>
                    </>
                  ) : (
                    <span className="yet">Yet to bat</span>
                  )}
                </div>
              )
            })}
          </div>
          <div className="row situation">
            <span>
              CRR <b>{rate(i.runs, i.legal).toFixed(2)}</b>
            </span>
            {i.number === 2 && !i.done && (
              <span>
                RRR <b>{rate(target(s) - i.runs, 120 - i.legal).toFixed(2)}</b>
              </span>
            )}
            <strong>{note}</strong>
          </div>
        </div>
      </div>
      <div className="strip">
        <div className="players">
          <div className="eyebrow">At the crease</div>
          <div className="row pair">
            {i.done
              ? 'Innings complete'
              : pair.map((p, j) => (
                  <span key={p.name}>
                    {p.name.split(' ').at(-1)}{' '}
                    <b>
                      {p.runs}
                      {j === 0 ? '*' : ''}
                    </b>{' '}
                    <small>({p.balls})</small>
                  </span>
                ))}
          </div>
        </div>
        <div className="bowling">
          <div className="eyebrow">Bowling</div>
          <div>
            {i.done ? (
              '—'
            ) : (
              <>
                {bowler.name}{' '}
                <b>
                  {bowler.wickets}-{bowler.runs}
                </b>{' '}
                <small>({overs(bowler.balls)})</small>
              </>
            )}
          </div>
        </div>
        <div className="latest">
          <div className="eyebrow">Last 6 deliveries</div>
          <div className="row">
            {match.balls.slice(-6).map((b) => (
              <Outcome key={b.seq} value={b.outcome} />
            ))}
            {match.balls.length === 0 ? 'Awaiting the first ball' : null}
          </div>
        </div>
      </div>
    </section>
  )
}
function Feed({ match }) {
  const [filter, setFilter] = useState('All deliveries')
  const [count, more] = useState(18)
  const balls = match.balls
    .filter((b) => filter === 'All deliveries' || (filter === 'Wickets' ? b.wicket : b.runs >= 4))
    .reverse()
  return (
    <div>
      <div className="row between subheader">
        <h2>Ball by ball</h2>
        <div className="select">
          <select
            aria-label="Filter commentary"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          >
            <option>All deliveries</option>
            <option>Boundaries</option>
            <option>Wickets</option>
          </select>
          <ChevronDown size={14} />
        </div>
      </div>
      {!balls.length && (
        <p className="empty">
          No {filter === 'All deliveries' ? 'deliveries' : filter.toLowerCase()} yet.
        </p>
      )}
      <ol className="feed">
        {balls.slice(0, count).map((b, j) => (
          <li key={b.seq}>
            {b.overEnd && filter === 'All deliveries' && (
              <div className="endover row between">
                <span>
                  {b.inningsEnd ? 'Innings complete' : `End of over ${b.over}`} · {b.overRuns} runs
                </span>
                <b>
                  {b.team} {b.score.runs}/{b.score.wickets}
                </b>
              </div>
            )}
            <div className={'delivery ' + (j === 0 ? 'new' : '')}>
              <span className="ballno">{b.label}</span>
              <Outcome value={b.outcome} />
              <div className="copy">
                <div className="row">
                  <strong>
                    {b.bowler.split(' ').at(-1)} to {b.batter.split(' ').at(-1)}
                  </strong>
                  {b.source === 'model' && (
                    <span className="tag">
                      <Sparkles size={11} /> AI
                    </span>
                  )}
                </div>
                <p>{b.commentary}</p>
              </div>
              <span className="mini">
                {b.score.runs}/{b.score.wickets}
              </span>
            </div>
          </li>
        ))}
      </ol>
      {balls.length > count && (
        <button className="textBtn older" onClick={() => more((n) => n + 30)}>
          <ArrowDown size={15} /> Earlier deliveries
        </button>
      )}
    </div>
  )
}
function Scorecard({ match }) {
  return (
    <div className="pad">
      {match.state.innings
        .slice()
        .reverse()
        .map((i) => (
          <section key={i.number} className="innings">
            <div className="row between">
              <h2>{teams[i.number - 1].name}</h2>
              <b>
                {i.runs}/{i.wickets} ({overs(i.legal)})
              </b>
            </div>
            <table>
              <thead>
                <tr>
                  {['Batting', 'R', 'B', '4s', '6s', 'SR'].map((x) => (
                    <th key={x}>{x}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {i.batters
                  .filter((b, n) => b.balls || (!i.done && [i.striker, i.nonStriker].includes(n)))
                  .map((p) => (
                    <tr key={p.name}>
                      <th>
                        {p.name}
                        {!p.out && '*'}
                        <small>{p.out ? 'out' : 'not out'}</small>
                      </th>
                      <td>
                        <b>{p.runs}</b>
                      </td>
                      <td>{p.balls}</td>
                      <td>{p.fours}</td>
                      <td>{p.sixes}</td>
                      <td>{p.balls ? ((100 * p.runs) / p.balls).toFixed(1) : '—'}</td>
                    </tr>
                  ))}
              </tbody>
            </table>
            <p>
              Extras <b>{i.extras}</b> · Run rate <b>{rate(i.runs, i.legal).toFixed(2)}</b>
            </p>
            <table>
              <thead>
                <tr>
                  {['Bowling', 'O', 'R', 'W', 'Econ'].map((x) => (
                    <th key={x}>{x}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {i.bowlers
                  .filter((p) => p.balls || p.runs)
                  .map((p) => (
                    <tr key={p.name}>
                      <th>{p.name}</th>
                      <td>{overs(p.balls)}</td>
                      <td>{p.runs}</td>
                      <td>
                        <b>{p.wickets}</b>
                      </td>
                      <td>{rate(p.runs, p.balls).toFixed(2)}</td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </section>
        ))}
    </div>
  )
}

function Insights({ match }) {
  const i = current(match.state)
  const recent = match.balls.filter((b) => b.innings === i.number).slice(-12)
  const recentRuns = recent.reduce((n, b) => n + b.runs, 0)
  const wickets = recent.filter((b) => b.wicket).length
  const max = Math.max(12, ...i.overs)
  const pick = predictionWindow(match.state)
  const probabilities = forecast(match.balls.filter((b) => b.innings === i.number))
  return (
    <div className="pad insights">
      <h2 className="row">
        <TrendingUp /> {i.team} momentum
      </h2>
      <p>
        Last {recent.length} deliveries{' '}
        <b>
          {recentRuns} runs · {wickets} wickets
        </b>
      </p>
      <div className="bars" aria-label="Runs per over">
        {Array.from({ length: 20 }, (_, j) => (
          <div key={j} title={`Over ${j + 1}`}>
            <div
              className={'bar ' + (j === i.overs.length - 1 ? 'accent' : '')}
              style={{ height: ((i.overs[j] ?? 0) * 80) / max + '%' }}
            >
              <span>{i.overs[j]}</span>
            </div>
            <small>{j + 1}</small>
          </div>
        ))}
      </div>
      <small>Runs per over · Latest over in blue</small>
      <div className="dataGrid">
        <span>
          Partnership
          <b>
            {i.partnership.runs} ({i.partnership.balls})
          </b>
        </span>
        <span>
          Boundaries<b>{i.batters.reduce((n, p) => n + p.fours + p.sixes, 0)}</b>
        </span>
        <span>
          Dot balls<b>{match.balls.filter((b) => b.innings === i.number && b.outcome === '0').length}</b>
        </span>
      </div>
      {pick && pick.innings === i.number && pick.round === match.state.round && (
        <div className="forecast">
          <h2 className="row">
            <Zap /> Over {pick.over} forecast
          </h2>
          <p>Estimated runs for six legal balls, including extras.</p>
          <div className="dataGrid">
            {buckets.map((bucket, j) => (
              <span key={bucket}>
                {bucket} runs<b>{probabilities[j]}%</b>
              </span>
            ))}
          </div>
          <small>
            Based on up to 36 recent deliveries and the simulator’s starting odds. Assumes a full over,
            even if the chase ends early.
          </small>
        </div>
      )}
      <h2 className="row">
        <Sparkles /> Innings highlights
      </h2>
      {match.summaries.length === 0 && <p>Three highlights will appear at the end of the innings.</p>}
      {match.summaries.map((h) => (
        <section key={h.round + '-' + h.innings}>
          <small>
            Match {h.round} · Innings {h.innings} ·{' '}
            {h.source === 'model' ? 'AI selection' : 'Local recap'}
          </small>
          <h3>{h.title}</h3>
          <ul>
            {h.highlights.map((l) => (
              <li key={l}>{l}</li>
            ))}
          </ul>
          {h.result && <b>{h.result}</b>}
        </section>
      ))}
    </div>
  )
}

export function MatchTabs({ match }) {
  const [index, select] = useState(0)
  const Panel = [Feed, Scorecard, Insights][index]
  return (
    <section className="card mainPanel">
      <div className="row tabs" aria-label="Match sections">
        {['Commentary', 'Scorecard', 'Insights'].map((x, j) => {
          const Icon = [Radio, ClipboardList, BarChart3][j]
          return (
            <button key={x} aria-pressed={j === index} onClick={() => select(j)}>
              <Icon size={18} />
              {x}
            </button>
          )
        })}
      </div>
      <Panel match={match} />
    </section>
  )
}
