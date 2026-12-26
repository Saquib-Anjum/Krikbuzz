export function BattingTable({ i }) {
  return (
    <table>
      <thead>
        <tr>
          {['Batting', 'R', 'B', '4s', '6s', 'SR'].map((x) => (
            <th key={x}>{x}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {i.batters
          .filter((b, n) => b.balls || (!i.done && [i.striker, i.nonStriker].includes(n)))
          .map((p) => (
            <tr key={p.name}>
              <th>
                {p.name}
                {!p.out && '*'}
                <small>{p.out ? 'out' : 'not out'}</small>
              </th>
              <td>
                <b>{p.runs}</b>
              </td>
              <td>{p.balls}</td>
              <td>{p.fours}</td>
              <td>{p.sixes}</td>
              <td>{p.balls ? ((100 * p.runs) / p.balls).toFixed(1) : '—'}</td>
            </tr>
          ))}
      </tbody>
    </table>
  )
}
