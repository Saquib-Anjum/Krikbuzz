import { save } from '../../services/storage.js'
import { api } from '../../services/api.js'

export async function toggleAlerts(match, enabled, user) {
  if (!('Notification' in window) || !navigator.serviceWorker || !window.isSecureContext)
    throw Error('Alerts require HTTPS and notification support on this device.')
  const reg = await navigator.serviceWorker.ready
  if (enabled) {
    const sub = await reg.pushManager?.getSubscription()
    if (sub) {
      if (user) await api('/api/push', { endpoint: sub.endpoint }, 'DELETE')
      await sub.unsubscribe()
    }
    save('alerts', null)
    return 'Wicket alerts off'
  }
  if ((await Notification.requestPermission()) !== 'granted')
    throw Error('Enable notifications in browser settings first.')
  if (match.pushKey && user && reg.pushManager) {
    const key = Uint8Array.from(atob(match.pushKey.replaceAll('-', '+').replaceAll('_', '/')), (c) =>
      c.charCodeAt(0)
    )
    const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key })
    await api('/api/push', sub.toJSON())
    save('alerts', 'push')
    return 'Background wicket alerts on'
  }
  save('alerts', 'local')
  return 'Wicket alerts on while this page is open'
}
