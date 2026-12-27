import { LogOut } from 'lucide-react'
import { simulateBall } from '../match/match.api.js'

export function UserMenu({ user, logout, say, live }) {
  return (
    <>
      <p>
        {user.name} · {user.role}
      </p>
      <p>{user.email}</p>
      {!live && user.role === 'admin' && (
        <button className="primary" onClick={() => simulateBall().catch((e) => say(e.message))}>
          Simulate a ball
        </button>
      )}
      <button className="textBtn" onClick={logout}>
        <LogOut size={16} /> Log out
      </button>
    </>
  )
}
