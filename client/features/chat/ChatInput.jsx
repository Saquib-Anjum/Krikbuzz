import { SendHorizontal } from 'lucide-react'

export function ChatInput({ submit, set, text, busy }) {
  return (
    <form className="composer row" onSubmit={submit}>
      <input
        aria-label="Fan chat message"
        maxLength="280"
        placeholder="Join the conversation…"
        onChange={(e) => set(e.target.value)}
        value={text}
      />
      <button className="send" aria-label="Send message" disabled={busy}>
        <SendHorizontal size={17} />
      </button>
    </form>
  )
}
