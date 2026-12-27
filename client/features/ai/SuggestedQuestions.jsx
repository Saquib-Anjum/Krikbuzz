export function SuggestedQuestions({ busy, send, live }) {
  return (
    <div className="row prompts">
      {(live
        ? ['Score?', 'Run rate?', 'Summary?']
        : ['Top scorer?', 'Last over?', 'What did I miss?']
      ).map((q) => (
        <button key={q} disabled={busy} onClick={() => send(q)}>
          {q}
        </button>
      ))}
    </div>
  )
}
