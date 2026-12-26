import { Skeleton } from './Skeleton.jsx'
import { Radio, RefreshCw } from 'lucide-react'

export function EmptyState({ status, retry }) {
  return (
    <section className="card empty" role="status">
      {status === 'Connecting' ? <Skeleton /> : <Radio />}
      <h2>{status === 'Connecting' ? 'Connecting to the match…' : 'Waiting for a connection'}</h2>
      <button className="textBtn" onClick={retry}>
        <RefreshCw size={15} /> Retry now
      </button>
    </section>
  )
}
