import { Outcome } from './Outcome.jsx'

export function RecentBalls({ match }) {
  return (
    <div className="latest">
      <div className="eyebrow">Last 6 deliveries</div>
      <div className="row">
        {match.balls.slice(-6).map((b) => (
          <Outcome key={b.seq} value={b.outcome} />
        ))}
        {match.balls.length === 0 ? 'Awaiting the first ball' : null}
      </div>
    </div>
  )
}
