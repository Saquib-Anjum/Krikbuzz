import { formatScore } from '../../utils/formatScore.js'
import india from 'flag-icons/flags/4x3/in.svg'
import australia from 'flag-icons/flags/4x3/au.svg'
import { overs, rate, target, teams } from '../../../shared/cricket.js'

export function LiveScore({ s, i, note }) {
  return (
    <>
      <div className="sides" aria-live="polite" aria-atomic="true">
        {teams.map((team, j) => {
          const line = s.innings[j]
          return (
            <div className={'row side ' + (line === i ? 'active' : '')} key={team.code}>
              <img src={j ? australia : india} alt="" />
              <span className="country">{team.name}</span>
              {line ? (
                <>
                  <b>{formatScore(line)}</b>
                  <span className="over">
                    ({overs(line.legal)}
                    <span className="wide"> ov</span>)
                  </span>
                </>
              ) : (
                <span className="yet">Yet to bat</span>
              )}
            </div>
          )
        })}
      </div>
      <div className="row situation">
        <span>
          CRR <b>{rate(i.runs, i.legal).toFixed(2)}</b>
        </span>
        {i.number === 2 && !i.done && (
          <span>
            RRR <b>{rate(target(s) - i.runs, 120 - i.legal).toFixed(2)}</b>
          </span>
        )}
        <strong>{note}</strong>
      </div>
    </>
  )
}
