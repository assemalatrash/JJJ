/* JJJ Service Worker — Kill-Switch (v2.2)
 * The old v2.1 worker served index.html / router.js cache-first, so users kept seeing
 * the outdated "JJJ v2.1 Hazır" shell. This version wipes every cache, unregisters
 * itself and reloads open tabs so that the page is always fetched from the network. */
self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    try {
      const keys = await caches.keys();
      await Promise.all(keys.map((k) => caches.delete(k)));
    } catch (_) {}
    try {
      await self.registration.unregister();
    } catch (_) {}
    try {
      const clients = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      clients.forEach((c) => { try { c.navigate(c.url); } catch (_) {} });
    } catch (_) {}
  })());
});

// No fetch handler: every request goes straight to the network.
