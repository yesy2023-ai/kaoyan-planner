/* 简易 Service Worker：缓存应用外壳，使应用可安装为 PWA 并支持离线打开 */
const CACHE_NAME = 'kaoyan-planner-v1'
const SHELL = ['./', './index.html', './manifest.webmanifest', './icon.svg']

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE_NAME).then((c) => c.addAll(SHELL)))
  self.skipWaiting()
})

self.addEventListener('activate', (e) => {
  // 清理旧版本缓存
  e.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  )
  self.clients.claim()
})

// 网络优先，失败回退缓存（保证开发/更新时拿到最新资源）
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return
  e.respondWith(
    fetch(e.request)
      .then((res) => {
        const copy = res.clone()
        caches.open(CACHE_NAME).then((c) => c.put(e.request, copy)).catch(() => {})
        return res
      })
      .catch(() => caches.match(e.request).then((r) => r || caches.match('./')))
  )
})

// 允许页面通过 postMessage 触发通知（应用打开时的提醒走页面内 Notification）
self.addEventListener('message', (e) => {
  if (e.data && e.data.type === 'SHOW_NOTIFICATION') {
    self.registration.showNotification(e.data.title || '考研学习助手', {
      body: e.data.body || '该看看今天的计划了！',
      icon: './icon.svg',
      badge: './icon.svg',
      tag: e.data.tag || 'daily-reminder',
    })
  }
})

// 点击通知时聚焦/打开应用
self.addEventListener('notificationclick', (e) => {
  e.notification.close()
  e.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
      for (const client of list) {
        if ('focus' in client) return client.focus()
      }
      return self.clients.openWindow('./')
    })
  )
})
