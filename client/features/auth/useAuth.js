import { useEffect, useState } from 'react'
import { read, save } from '../../services/storage.js'
import { endSession, getUser } from './auth.api.js'

export function useAuth(say) {
  const [user, setUser] = useState(() => read('session', sessionStorage)?.user)
  useEffect(() => {
    function expired() {
      save('session', null, sessionStorage)
      setUser(null)
      say('Session expired. Please log in again.')
    }
    addEventListener('expired', expired)
    if (user)
      getUser()
        .then(({ user }) => setUser(user))
        .catch(() => {})
    return () => removeEventListener('expired', expired)
  }, [])
  async function logout() {
    try {
      await endSession()
    } catch {
      /* local logout still works */
    }
    save('session', null, sessionStorage)
    setUser(null)
  }
  return { user, setUser, logout }
}
