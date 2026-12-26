import { useEffect, useState } from 'react'
import { predictionWindow } from '../../../shared/cricket.js'
import { predictions } from './prediction.api.js'

const key = (p) => p && [p.round, p.innings, p.over].join('-')
export function usePrediction(match, user, login) {
  const [data, update] = useState({ predictions: [], points: 0 })
  const [error, fail] = useState(''),
    [busy, wait] = useState(false)
  const w = predictionWindow(match.state),
    last = match.balls.at(-1)
  const windowId = key(w)
  useEffect(() => {
    if (!user) return
    let stale = false
    predictions()
      .then((d) => {
        if (!stale) update(d)
      })
      .catch((e) => fail(e.message))
    return () => {
      stale = true
    }
  }, [user, windowId, last?.overEnd])
  const pick = data.predictions.find((p) => key(p) === windowId)
  const previous = data.predictions.find((p) => p.points !== null || p.void)
  async function choose(bucket) {
    if (!user) return login()
    try {
      wait(true)
      fail('')
      const { prediction } = await predictions({ ...w, bucket })
      update((prev) => ({ ...prev, predictions: [prediction, ...prev.predictions] }))
    } catch (e) {
      fail(e.message)
    } finally {
      wait(false)
    }
  }
  return { data, w, pick, previous, busy, choose, error }
}
