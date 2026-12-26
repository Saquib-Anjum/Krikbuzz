import { formatScore } from '../../utils/formatScore.js'
export function OverSummary({ b }) {
  return (
    <div className="endover row between">
      <span>
        {b.inningsEnd ? 'Innings complete' : `End of over ${b.over}`} · {b.overRuns} runs
      </span>
      <b>
        {b.team} {formatScore(b.score)}
      </b>
    </div>
  )
}
