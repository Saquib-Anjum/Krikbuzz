import { ScoreSwitch } from './LiveScores.jsx'
import { useOnlineStatus } from '../hooks/useOnlineStatus.js'
import { nav } from '../constants/routes.js'
import { WifiOff } from 'lucide-react'
import { Hero } from '../features/match/MatchHeader.jsx'
import { MatchTabs } from '../features/match/MatchTabs.jsx'
import { Sidebar } from '../components/layout/Sidebar.jsx'
import { EmptyState } from '../components/ui/EmptyState.jsx'

export function MatchCenter({ view, match, status, retry, page, user }) {
  const online = useOnlineStatus()
  return (
    <main className={'container view' + nav.findIndex(([name]) => name === view)}>
      <ScoreSwitch />
      {!match ? (
        <EmptyState status={status} retry={retry} />
      ) : (
        <>
          {(!online || status !== 'Live') && (
            <div role="status" className="warning row">
              <WifiOff size={16} /> {online ? status : 'Offline'} · Last saved score{' '}
              <button onClick={retry}>Retry</button>
            </div>
          )}
          <Hero match={match} status={status} />
          <div className="columns">
            <MatchTabs match={match} />
            <Sidebar match={match} user={user} page={page} />
          </div>
        </>
      )}
    </main>
  )
}
