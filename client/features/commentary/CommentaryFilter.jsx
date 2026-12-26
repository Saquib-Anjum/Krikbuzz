import { ChevronDown } from 'lucide-react'

export function CommentaryFilter({ filter, setFilter }) {
  return (
    <div className="select">
      <select aria-label="Filter commentary" value={filter} onChange={(e) => setFilter(e.target.value)}>
        <option>All deliveries</option>
        <option>Boundaries</option>
        <option>Wickets</option>
      </select>
      <ChevronDown size={14} />
    </div>
  )
}
