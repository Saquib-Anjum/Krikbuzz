import { useState } from 'react'
import { ArrowDown } from 'lucide-react'
import { CommentaryFilter } from './CommentaryFilter.jsx'
import { BallCard } from './BallCard.jsx'

export function Feed({ match }) {
  const [filter, setFilter] = useState('All deliveries')
  const [count, more] = useState(18)
  const balls = match.balls
    .filter((b) => filter === 'All deliveries' || (filter === 'Wickets' ? b.wicket : b.runs >= 4))
    .reverse()
  return (
    <div>
      <div className="row between subheader">
        <h2>Ball by ball</h2>
        <CommentaryFilter filter={filter} setFilter={setFilter} />
      </div>
      {!balls.length && (
        <p className="empty">
          No {filter === 'All deliveries' ? 'deliveries' : filter.toLowerCase()} yet.
        </p>
      )}
      <ol className="feed">
        {balls.slice(0, count).map((b, j) => (
          <BallCard key={b.seq} b={b} j={j} filter={filter} />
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
