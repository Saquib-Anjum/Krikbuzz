export function RankingRow({ r, user }) {
  return (
    <tr key={r.userId} className={r.userId === user?.id ? 'me' : ''}>
      <td>#{r.rank}</td>
      <th>{r.name}</th>
      <td>{r.correct}</td>
      <td>{r.played}</td>
      <td>
        <b>{r.points}</b>
      </td>
    </tr>
  )
}
