import { useEffect, useRef, useState } from 'react'
import { sendMessage } from './chat.api.js'

export function useChat(match, user, login) {
  const [text, set] = useState(''),
    [error, fail] = useState(''),
    [busy, wait] = useState(false)
  const ref = useRef(null)
  const tail = match.chat.at(-1)?.id
  useEffect(() => {
    const el = ref.current
    if (el) el.scrollTop = el.scrollHeight
  }, [tail])
  async function submit(e) {
    e.preventDefault()
    if (!user) return login()
    if (!text.trim() || busy) return
    try {
      wait(true)
      fail('')
      await sendMessage(text, match.path)
      match.refresh?.()
      set('')
    } catch (e) {
      fail(e.message)
    } finally {
      wait(false)
    }
  }
  return { ref, text, set, submit, error, busy }
}
