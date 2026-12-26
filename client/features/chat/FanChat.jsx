import { MessagesSquare } from 'lucide-react'
import { useChat } from './useChat.js'
import { ChatMessage } from './ChatMessage.jsx'
import { ChatInput } from './ChatInput.jsx'

export function Chat({ match, user, login }) {
  const { ref, text, set, submit, error, busy } = useChat(match, user, login)
  return (
    <section className="chat">
      <div className="chatList" ref={ref} role="log" aria-live="polite">
        {!match.chat.length && (
          <div className="empty">
            <MessagesSquare />
            <b>Start the conversation</b>
            <p>Who’s your pick for player of the match?</p>
          </div>
        )}
        {match.chat.map((m) => (
          <ChatMessage key={m.id} m={m} />
        ))}
      </div>
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      <ChatInput submit={submit} set={set} text={text} busy={busy} />
      <small>
        {match.ai === 'local' ? 'Local filter' : 'AI moderation'} · 5 messages per 10 seconds
      </small>
    </section>
  )
}
