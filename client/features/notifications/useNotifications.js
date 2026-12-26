import { useState } from 'react'
import { read } from '../../services/storage.js'
import { toggleAlerts } from './notification.api.js'

export function useNotifications(match, user, say) {
  const [alerts, ring] = useState(!!read('alerts'))
  async function toggle() {
    try {
      say(await toggleAlerts(match, alerts, user))
      ring(!!read('alerts'))
    } catch (e) {
      say(e.message)
    }
  }
  return { alerts, toggle }
}
