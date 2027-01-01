/* JJJ Platform v2.3 — Service Worker Kill-Switch
   Clears all legacy v2.1 caches, unregisters itself, and reloads open tabs. */
self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.map((k) => caches.delete(k))))
      .then(() => self.registration.unregister())
      .then(() => self.clients.matchAll({ type: "window" }))
      .then((clients) => {
        clients.forEach((client) => {
          try { client.navigate(client.url); } catch (_) {}
        });
      })
  );
});
