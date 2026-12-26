import { formatTime } from '../../utils/formatTime.js'

export function ChatMessage({ m }) {
  return (
    <div key={m.id} className="chatRow">
      <span className="avatar">{m.name[0]?.toUpperCase()}</span>
      <div>
        <b>{m.name}</b> <small>{formatTime(m.timestamp)} </small>
        <p>{m.text}</p>
      </div>
    </div>
  )
}
