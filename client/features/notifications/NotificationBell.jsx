import { Bell, BellRing } from 'lucide-react'

export function NotificationBell({ match, alerts, toggle }) {
  return (
    <button
      className="icon bell"
      disabled={!match}
      aria-label="Wicket alerts"
      aria-pressed={alerts}
      title="Toggle wicket alerts"
      onClick={toggle}
    >
      {alerts ? <BellRing /> : <Bell />}
    </button>
  )
}
