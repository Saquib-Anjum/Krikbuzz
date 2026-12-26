import { useEffect, useState } from 'react'
export function useDebounce(value, delay) {
  const [settled, set] = useState(value)
  useEffect(() => {
    const timer = setTimeout(() => set(value), delay)
    return () => clearTimeout(timer)
  }, [value, delay])
  return settled
}
