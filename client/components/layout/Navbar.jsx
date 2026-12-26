import { Button } from '../ui/Button.jsx'
import { CircleUserRound } from 'lucide-react'
import { BottomNavigation } from './BottomNavigation.jsx'
import { NotificationBell } from '../../features/notifications/NotificationBell.jsx'

export function Navbar({ modal, view, navigate, match, alerts, toggle, user, open, login }) {
  return (
    <header>
      <div className="container row between">
        <a className="brand row" href="/" aria-label="Krikbuzz Live home">
          <img src="/mark.svg" alt="" />
          Krikbuzz<span>Live</span>
        </a>
        <BottomNavigation modal={modal} view={view} navigate={navigate} />
        <div className="row account">
          <NotificationBell match={match} alerts={alerts} toggle={toggle} />
          <Button className="primary" onClick={() => (user ? open('Account') : login())}>
            <CircleUserRound size={18} />
            <span>{user ? user.name.split(' ')[0] : 'Log in'}</span>
          </Button>
        </div>
      </div>
    </header>
  )
}
