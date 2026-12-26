export function PredictionHistory({ previous }) {
  return (
    <div className="lastPick">
      Over {previous.over} ·{' '}
      {previous.void ? 'Voided' : `${previous.actual} runs · +${previous.points} pts`}
    </div>
  )
}
