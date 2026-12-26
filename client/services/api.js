import { read } from './storage.js'

export async function api(path, body, method = body ? 'POST' : 'GET') {
  const token = read('session', sessionStorage)?.token
  const r = await fetch(path, {
    method,
    headers: {
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: 'Bearer ' + token } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(12000),
  })
  const data = await r.json()
  if (!r.ok) {
    if (r.status === 401 && token) window.dispatchEvent(new Event('expired'))
    throw Error(data.error || 'Please try again.')
  }
  return data
}
