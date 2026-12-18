/* DOOM: Xique-Xique — Service Worker */
const CACHE = 'dxx-v1';
const CORE = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icon-192.png',
  './icon-512.png',
  './apple-touch-icon.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(CORE)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  event.respondWith(
    caches.match(req).then((cached) => {
      const fetchPromise = fetch(req).then((res) => {
        // cache successful same-origin and CDN responses
        try {
          const url = new URL(req.url);
          const ok = res && res.status === 200 && (url.origin === self.location.origin ||
            url.hostname.includes('cdn.tailwindcss.com') ||
            url.hostname.includes('fonts.googleapis.com') ||
            url.hostname.includes('fonts.gstatic.com'));
          if (ok) {
            const copy = res.clone();
            caches.open(CACHE).then((cache) => cache.put(req, copy));
          }
        } catch (e) {}
        return res;
      }).catch(() => cached);
      // network first for HTML, cache fallback; cache first for others if present
      if (req.mode === 'navigate' || (req.headers.get('accept') || '').includes('text/html')) {
        return fetchPromise.then((r) => r || cached || caches.match('./index.html'));
      }
      return cached || fetchPromise;
    })
  );
});
