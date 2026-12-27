import { useEffect, useRef, useState } from 'react'
import { askQuestion } from './ai.api.js'

export function useAskMatch(path) {
  const [question, set] = useState(''),
    [result, answer] = useState(null),
    [busy, wait] = useState(false)
  const [error, fail] = useState(''),
    [listening, listen] = useState(false)
  const speech = useRef()
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition
  useEffect(
    () => () => {
      speech.current?.abort()
    },
    []
  )
  async function send(q) {
    if (!q.trim() || busy) return
    try {
      fail('')
      wait(true)
      const data = await askQuestion(q, path)
      answer({ ...data, q })
      set('')
    } catch (e) {
      fail(e.message)
    } finally {
      wait(false)
    }
  }
  function voice() {
    if (listening) {
      speech.current?.stop()
      return
    }
    const mic = (speech.current = new Recognition())
    mic.lang = 'en-IN'
    mic.onresult = (e) => {
      const q = e.results[0][0].transcript
      set(q)
      send(q)
    }
    mic.onerror = () => fail('Couldn’t hear that. Check microphone access or type a question.')
    mic.onend = () => listen(false)
    try {
      mic.start()
      listen(true)
    } catch {
      fail('Microphone unavailable.')
    }
  }
  return { question, set, result, busy, error, listening, Recognition, send, voice }
}
