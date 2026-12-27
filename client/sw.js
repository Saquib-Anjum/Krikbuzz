self.addEventListener('install', (e) =>
  e.waitUntil(
    caches
      .open(CACHE)
      .then((c) => c.addAll(FILES))
      .then(() => self.skipWaiting())
  )
)
self.addEventListener('activate', (e) =>
  e.waitUntil(
    (async () => {
      for (const key of await caches.keys())
        if (key.startsWith('krik-') && key !== CACHE) await caches.delete(key)
      await self.clients.claim()
    })()
  )
)
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url)
  if (
    e.request.mode === 'navigate' &&
    u.origin === self.location.origin &&
    /^\/match\/?$/.test(u.pathname)
  ) {
    e.respondWith(caches.match('/').then((hit) => hit || fetch(e.request)))
    return
  }
  if (e.request.method !== 'GET' || u.origin !== self.location.origin || !FILES.includes(u.pathname))
    return
  e.respondWith(caches.match(u.pathname).then((hit) => hit || fetch(e.request)))
})
self.addEventListener('push', (e) => {
  const data = e.data.json()
  e.waitUntil(
    self.registration.showNotification(data.title, {
      body: data.body,
      icon: '/icon-192.png',
      tag: 'wicket-' + data.seq,
    })
  )
})
self.addEventListener('notificationclick', (e) => {
  e.notification.close()
  e.waitUntil(
    self.clients.openWindow(
      e.notification.data?.liveId
        ? '/live?match=' + encodeURIComponent(e.notification.data.liveId)
        : '/match'
    )
  )
})
