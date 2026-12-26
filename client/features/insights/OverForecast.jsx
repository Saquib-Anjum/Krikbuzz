import { buckets } from '../../../shared/cricket.js'
import { Zap } from 'lucide-react'

export function OverForecast({ pick, probabilities }) {
  return (
    <div className="forecast">
      <h2 className="row">
        <Zap /> Over {pick.over} forecast
      </h2>
      <p>Estimated runs for six legal balls, including extras.</p>
      <div className="dataGrid">
        {buckets.map((bucket, j) => (
          <span key={bucket}>
            {bucket} runs<b>{probabilities[j]}%</b>
          </span>
        ))}
      </div>
      <small>
        Based on up to 36 recent deliveries and the simulator’s starting odds. Assumes a full over, even
        if the chase ends early.
      </small>
    </div>
  )
}
