import { formatScore } from '../../utils/formatScore.js'
import { Sparkles } from 'lucide-react'
import { Outcome } from '../match/Outcome.jsx'
import { OverSummary } from './OverSummary.jsx'

export function BallCard({ b, j, filter }) {
  return (
    <li key={b.seq}>
      {b.overEnd && filter === 'All deliveries' && <OverSummary b={b} />}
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
        <span className="mini">{formatScore(b.score)}</span>
      </div>
    </li>
  )
}
