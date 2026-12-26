import { useState, useEffect } from 'react'
import { getLeaderboard } from './leaderboard.api.js'
import { Trophy } from 'lucide-react'
import { RankingRow } from './RankingRow.jsx'

export function Ranks({ match, user }) {
  const [snapshot, setSnapshot] = useState(null)
  useEffect(() => {
    let active = true
    getLeaderboard()
      .then(({ leaderboard }) => {
        if (active) setSnapshot({ base: match.leaderboard, leaderboard })
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [])
  const rows = snapshot?.base === match.leaderboard ? snapshot.leaderboard : match.leaderboard
  return (
    <>
      <p>
        Earn 10 points for an exact pick, 3 for an adjacent bucket. Scores carry over between simulated
        matches.
      </p>
      {!rows.length ? (
        <div className="empty">
          <Trophy />
          <b>First place is open</b>
          <p>Make a pick and finish an over to join the board.</p>
        </div>
      ) : (
        <table>
          <thead>
            <tr>
              {['Rank', 'Fan', 'Exact', 'Picks', 'Pts'].map((n) => (
                <th key={n}>{n}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <RankingRow key={r.userId} r={r} user={user} />
            ))}
          </tbody>
        </table>
      )}
    </>
  )
}
