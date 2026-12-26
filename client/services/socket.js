export function openSocket(since) {
  const url = new URL('/ws', location.href)
  url.protocol = location.protocol === 'https:' ? 'wss:' : 'ws:'
  url.searchParams.set('matchId', 'demo')
  url.searchParams.set('since', since)
  return new WebSocket(url)
}
