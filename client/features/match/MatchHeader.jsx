import { useRef } from 'react'
import { BallFlight } from './BallFlight.jsx'
import { motion } from 'motion/react'
import { OVERS, bowlerIndex, current, overs, target } from '../../../shared/cricket.js'
import { MapPin } from 'lucide-react'
import { LiveScore } from './LiveScore.jsx'
import { RecentBalls } from './RecentBalls.jsx'
import { Stadium } from './Stadium.jsx'

export function Hero({ match, status }) {
  const banner = useRef(null)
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
      <div className="banner" ref={banner}>
        <Stadium />
        <div className="shade" />
        <BallFlight banner={banner} />
        <motion.div
          className="heroContent"
          initial={{ x: -16 }}
          animate={{ x: 0 }}
          transition={{ duration: 0.48 }}
        >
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
          <LiveScore s={s} i={i} note={note} />
        </motion.div>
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
        <RecentBalls match={match} />
      </div>
    </section>
  )
}
