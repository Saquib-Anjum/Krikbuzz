import { Mic } from 'lucide-react'

export function VoiceInput({ voice, listening }) {
  return (
    <button
      type="button"
      onClick={voice}
      className={'icon ' + (listening ? 'listening' : '')}
      aria-label="Ask by voice"
    >
      <Mic size={18} />
    </button>
  )
}
