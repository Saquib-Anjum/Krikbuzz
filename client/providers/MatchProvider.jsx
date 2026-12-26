import { createContext, useContext } from 'react'
import { useLive } from '../features/match/useLiveMatch.js'

const Context = createContext(null)
export const useMatch = () => useContext(Context)
export function MatchProvider({ children }) {
  const value = useLive()
  return <Context.Provider value={value}>{children}</Context.Provider>
}
