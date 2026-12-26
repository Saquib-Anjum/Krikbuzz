export function SuggestedQuestions({ busy, send }) {
  return (
    <div className="row prompts">
      {['Top scorer?', 'Last over?', 'What did I miss?'].map((q) => (
        <button key={q} disabled={busy} onClick={() => send(q)}>
          {q}
        </button>
      ))}
    </div>
  )
}
