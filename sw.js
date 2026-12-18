const CACHE = 'enough-v1-1796601189828';
const SCOPE = '/enough/';
const ASSETS = [
  '/enough/',
  '/enough/index.html',
  '/enough/manifest.webmanifest',
  '/enough/assets/index-BUy5E52u.js',
  '/enough/assets/index-De-PNJtw.css',
  '/enough/icons/icon-192.png',
  '/enough/icons/icon-512.png',
  '/enough/icons/icon-maskable-512.png'
];

function isEnoughUrl(url) {
  return url.origin === self.location.origin && (url.pathname === '/enough' || url.pathname.startsWith(SCOPE));
}

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then(async (cache) => {
    await Promise.all(ASSETS.map(async (url) => {
      try { await cache.add(url); } catch (error) { /* skip a missing extra */ }
    }));
    await self.skipWaiting();
  }));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key.startsWith('enough-') && key !== CACHE)
          .map((key) => caches.delete(key))
      )
    ).then(() => self.clients.claim())
  );
});

async function cached(request) {
  const cache = await caches.open(CACHE);
  return (await cache.match(request)) || (await cache.match(request.url)) || (await cache.match(new URL(request.url).pathname));
}

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (!isEnoughUrl(url)) return;
  if (request.mode === 'navigate') {
    event.respondWith((async () => {
      try {
        const response = await fetch(request);
        if (response.ok && (url.pathname === SCOPE || url.pathname === SCOPE + 'index.html' || url.pathname === '/enough')) {
          const cache = await caches.open(CACHE);
          await cache.put('/enough/index.html', response.clone());
        }
        return response;
      } catch (error) {
        return (await cached(new Request('/enough/index.html'))) || new Response('Offline', { status: 503, headers: { 'Content-Type': 'text/plain' } });
      }
    })());
    return;
  }
  event.respondWith((async () => {
    const hit = await cached(request);
    if (hit) return hit;
    const response = await fetch(request);
    if (response.ok) {
      const cache = await caches.open(CACHE);
      await cache.put(request, response.clone());
    }
    return response;
  })());
});
