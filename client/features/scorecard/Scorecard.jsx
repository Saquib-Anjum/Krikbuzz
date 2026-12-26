import { formatScore } from '../../utils/formatScore.js'
import { overs, rate, teams } from '../../../shared/cricket.js'
import { BattingTable } from './BattingTable.jsx'
import { BowlingTable } from './BowlingTable.jsx'

export function Scorecard({ match }) {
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
                {formatScore(i)} ({overs(i.legal)})
              </b>
            </div>
            <BattingTable i={i} />
            <p>
              Extras <b>{i.extras}</b> · Run rate <b>{rate(i.runs, i.legal).toFixed(2)}</b>
            </p>
            <BowlingTable i={i} />
          </section>
        ))}
    </div>
  )
}
