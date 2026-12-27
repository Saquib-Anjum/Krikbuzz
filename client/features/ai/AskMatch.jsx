import { motion } from 'motion/react'
import { ArrowUp, Sparkles } from 'lucide-react'
import { useAskMatch } from './useAskMatch.js'
import { SuggestedQuestions } from './SuggestedQuestions.jsx'
import { AIResponse } from './AIResponse.jsx'
import { VoiceInput } from './VoiceInput.jsx'

export function Ask({ match }) {
  const { question, set, result, busy, error, listening, Recognition, send, voice } = useAskMatch(
    match.path
  )
  return (
    <motion.section
      initial={{ y: 18 }}
      whileInView={{ y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.45, ease: 'easeOut' }}
      className="card ask pad"
      id="ask"
    >
      <div className="row between">
        <h2 className="row">
          <Sparkles size={21} fill="currentColor" /> Ask the match
        </h2>
        <span className="tag" title="Answers use recorded match data">
          {match.ai === 'local' ? 'Local' : match.ai === 'degraded' ? 'Fallback' : 'AI'}
        </span>
      </div>
      {!result && <p>Get answers from the live scorecard.</p>}
      <SuggestedQuestions live={!!match.path} busy={busy} send={send} />
      <AIResponse busy={busy} result={result} />
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <form
        className="composer row"
        onSubmit={(e) => {
          e.preventDefault()
          send(question)
        }}
      >
        <input
          maxLength="300"
          aria-label="Ask the match"
          placeholder={listening ? 'Listening…' : 'Ask a question…'}
          value={question}
          onChange={(e) => set(e.target.value)}
        />
        {Recognition && <VoiceInput voice={voice} listening={listening} />}
        <button className="send" aria-label="Send question" disabled={busy}>
          <ArrowUp size={19} />
        </button>
      </form>
    </motion.section>
  )
}
