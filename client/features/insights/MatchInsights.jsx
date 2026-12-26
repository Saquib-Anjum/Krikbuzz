import { RunRateChart } from './RunRateChart.jsx'
import { current, predictionWindow } from '../../../shared/cricket.js'
import { TrendingUp } from 'lucide-react'
import { Partnership } from '../scorecard/Partnership.jsx'
import { MomentumChart } from './MomentumChart.jsx'
import { OverForecast } from './OverForecast.jsx'
import { InningsSummary } from '../ai/InningsSummary.jsx'
import { forecast } from './forecast.js'

export function Insights({ match }) {
  const i = current(match.state)
  const recent = match.balls.filter((b) => b.innings === i.number).slice(-12)
  const recentRuns = recent.reduce((n, b) => n + b.runs, 0)
  const wickets = recent.filter((b) => b.wicket).length
  const max = Math.max(12, ...i.overs)
  const pick = predictionWindow(match.state)
  const probabilities = forecast(match.balls.filter((b) => b.innings === i.number))
  return (
    <div className="pad insights">
      <h2 className="row">
        <TrendingUp /> {i.team} momentum
      </h2>
      <p>
        Last {recent.length} deliveries{' '}
        <b>
          {recentRuns} runs · {wickets} wickets
        </b>
      </p>
      <MomentumChart i={i} max={max} />
      <RunRateChart innings={i} />
      <div className="dataGrid">
        <Partnership i={i} />
        <span>
          Boundaries<b>{i.batters.reduce((n, p) => n + p.fours + p.sixes, 0)}</b>
        </span>
        <span>
          Dot balls<b>{match.balls.filter((b) => b.innings === i.number && b.outcome === '0').length}</b>
        </span>
      </div>
      {pick && pick.innings === i.number && pick.round === match.state.round && (
        <OverForecast pick={pick} probabilities={probabilities} />
      )}
      <InningsSummary match={match} />
    </div>
  )
}
