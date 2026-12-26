import { createContext, useContext } from 'react'
import { useAuth } from '../features/auth/useAuth.js'

const Context = createContext(null)
export const useSession = () => useContext(Context)
export function AuthProvider({ children, say }) {
  const value = useAuth(say)
  return <Context.Provider value={value}>{children}</Context.Provider>
}
