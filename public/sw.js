// BUILD_FILES and BUILD_REVISION are written into the served worker at build time.
const scope = new URL(self.registration.scope);
const prefix = 'key-comunicater:shell:' + encodeURIComponent(scope.pathname) + ':';
const cacheName = prefix + BUILD_REVISION;
const shell = new URL('index.html', scope).href;
const urls = BUILD_FILES.map(file => new URL(file, scope).href);
const owned = new Set(urls);

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName);
    // A failed install must keep the previous complete offline shell active.
    await cache.addAll(urls.map(url => new Request(url, {cache: 'reload'})));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith(prefix) && key !== cacheName) await caches.delete(key);
    }
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== scope.origin) return;
  if (url.pathname === scope.pathname || url.pathname === new URL(shell).pathname) {
    event.respondWith((async () => {
      try { return await fetch(req, {cache: 'no-store'}); }
      catch (error) {
        const saved = await (await caches.open(cacheName)).match(shell);
        if (!saved) throw error;
        return saved;
      }
    })());
  } else if (owned.has(url.href)) {
    event.respondWith((async () => (await (await caches.open(cacheName)).match(req)) || fetch(req))());
  }
});
