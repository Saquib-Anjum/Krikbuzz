import { useState } from 'react'
import { Modal } from './components/ui/Modal.jsx'
import { Login } from './features/auth/Login.jsx'
import { Chat } from './features/chat/FanChat.jsx'
import { Ranks } from './features/leaderboard/Leaderboard.jsx'
import { Navbar } from './components/layout/Navbar.jsx'
import { Toast } from './components/ui/Toast.jsx'
import { UserMenu } from './features/auth/UserMenu.jsx'
import { MatchCenter } from './pages/MatchCenter.jsx'
import { useNotifications } from './features/notifications/useNotifications.js'
import { useSession } from './providers/AuthProvider.jsx'
import { useMatch } from './providers/MatchProvider.jsx'

export function App({ toast, say }) {
  const { match, status, caught, retry } = useMatch()
  const [modal, open] = useState(''),
    [view, select] = useState('Match centre')
  const [returnTo, after] = useState('')
  const { user, setUser, logout } = useSession()
  const { alerts, toggle } = useNotifications(match, user, say)
  function login() {
    after(modal)
    open('Log in')
  }
  function navigate(label) {
    if (['Fan chat', 'Leaderboard'].includes(label)) open(label)
    else {
      select(label)
      window.scrollTo({ top: 0, behavior: 'instant' })
    }
  }
  const page = { match, user, login, rank: () => open('Leaderboard') }
  return (
    <>
      <Navbar {...{ modal, view, navigate, match, alerts, toggle, user, open, login }} />
      <MatchCenter {...{ view, match, status, retry, page, user }} />
      {modal === 'Log in' ? (
        <Login
          onSession={(s) => {
            setUser(s.user)
            open(returnTo)
          }}
          close={() => open(returnTo)}
        />
      ) : (
        modal && (
          <Modal title={modal} close={() => open('')}>
            {modal === 'Account' && user && (
              <UserMenu
                user={user}
                logout={() => {
                  logout()
                  open('')
                }}
                say={say}
              />
            )}
            {match && modal === 'Leaderboard' && <Ranks {...page} />}
            {match && modal === 'Fan chat' && <Chat {...page} />}
          </Modal>
        )
      )}
      {(toast || caught > 0) && <Toast toast={toast} caught={caught} />}
    </>
  )
}
