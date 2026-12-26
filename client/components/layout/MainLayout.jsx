import { useEffect, useState } from 'react'
import { App } from '../../App.jsx'
import { AuthProvider } from '../../providers/AuthProvider.jsx'
import { MatchProvider } from '../../providers/MatchProvider.jsx'

export function MainLayout() {
  const [toast, say] = useState('')
  useEffect(() => {
    if (!toast) return
    const id = setTimeout(() => say(''), 4800)
    return () => clearTimeout(id)
  }, [toast])
  return (
    <AuthProvider say={say}>
      <MatchProvider>
        <App toast={toast} say={say} />
      </MatchProvider>
    </AuthProvider>
  )
}
