export function MomentumChart({ i, max }) {
  return (
    <>
      <div className="bars" aria-label="Runs per over">
        {Array.from({ length: 20 }, (_, j) => (
          <div key={j} title={`Over ${j + 1}`}>
            <div
              className={'bar ' + (j === i.overs.length - 1 ? 'accent' : '')}
              style={{ height: ((i.overs[j] ?? 0) * 80) / max + '%' }}
            >
              <span>{i.overs[j]}</span>
            </div>
            <small>{j + 1}</small>
          </div>
        ))}
      </div>
      <small>Runs per over · Latest over in blue</small>
    </>
  )
}
