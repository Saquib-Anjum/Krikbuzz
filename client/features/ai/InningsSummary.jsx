import { Sparkles } from 'lucide-react'

export function InningsSummary({ match }) {
  return (
    <>
      <h2 className="row">
        <Sparkles /> Innings highlights
      </h2>
      {match.summaries.length === 0 && <p>Three highlights will appear at the end of the innings.</p>}
      {match.summaries.map((h) => (
        <section key={h.round + '-' + h.innings}>
          <small>
            Match {h.round} · Innings {h.innings} ·{' '}
            {h.source === 'model' ? 'AI selection' : 'Local recap'}
          </small>
          <h3>{h.title}</h3>
          <ul>
            {h.highlights.map((l) => (
              <li key={l}>{l}</li>
            ))}
          </ul>
          {h.result && <b>{h.result}</b>}
        </section>
      ))}
    </>
  )
}
