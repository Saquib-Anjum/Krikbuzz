export function AIResponse({ busy, result }) {
  return (
    <div aria-live="polite">
      {busy ? (
        <p>Checking the scorecard…</p>
      ) : (
        result && (
          <div className="result">
            <b>{result.q}</b>
            <p>{result.answer}</p>
            <div className="row between">
              <small>
                {result.source === 'model'
                  ? 'AI + scorecard'
                  : result.source === 'refusal'
                    ? 'Unavailable'
                    : 'Scorecard'}{' '}
                ·{' '}
                {result.updated ? new Date(result.updated).toLocaleString() : 'Delivery #' + result.seq}
              </small>
            </div>
          </div>
        )
      )}
    </div>
  )
}
