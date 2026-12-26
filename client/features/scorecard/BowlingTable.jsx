import { overs, rate } from '../../../shared/cricket.js'

export function BowlingTable({ i }) {
  return (
    <table>
      <thead>
        <tr>
          {['Bowling', 'O', 'R', 'W', 'Econ'].map((x) => (
            <th key={x}>{x}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {i.bowlers
          .filter((p) => p.balls || p.runs)
          .map((p) => (
            <tr key={p.name}>
              <th>{p.name}</th>
              <td>{overs(p.balls)}</td>
              <td>{p.runs}</td>
              <td>
                <b>{p.wickets}</b>
              </td>
              <td>{rate(p.runs, p.balls).toFixed(2)}</td>
            </tr>
          ))}
      </tbody>
    </table>
  )
}
