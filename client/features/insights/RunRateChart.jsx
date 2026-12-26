export function RunRateChart({ innings }) {
  let runs = 0
  const rates = innings.overs.map((total, index) => {
    runs += total
    return (runs * 6) / Math.max(1, Math.min(innings.legal, (index + 1) * 6))
  })
  if (rates.length < 2) return null
  const max = Math.max(1, ...rates)
  const points = rates
    .map((rate, index) => [(index * 300) / (rates.length - 1), 54 - (rate * 50) / max].join(','))
    .join(' ')
  return (
    <figure className="runRate">
      <figcaption>Run rate · {rates.at(-1).toFixed(2)} runs per over</figcaption>
      <svg
        viewBox="0 0 300 60"
        role="img"
        aria-label={'Cumulative run rates by over: ' + rates.map((n) => n.toFixed(2)).join(', ')}
      >
        <polyline
          points={points}
          stroke="currentColor"
          strokeWidth="2"
          fill="none"
          strokeLinejoin="round"
        />
      </svg>
    </figure>
  )
}
