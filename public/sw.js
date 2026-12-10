// Service worker: makes Kothay Dekhbo installable and quick to reopen.
// App files are cached; data and API calls always try the network first.
const VERSION = 'kd-v4';
const SHELL = [
  '/',
  '/styles.css',
  '/js/app.js',
  '/js/i18n.js',
  '/js/rank.js',
  '/js/platforms.js',
  '/js/catalog.js',
  '/js/sections.js',
  '/js/directory.js',
  '/js/store.js',
  '/js/theme-init.js',
  '/fonts/anek-latin.woff2',
  '/fonts/anek-bengali.woff2',
  '/fonts/tiro-latin.woff2',
  '/fonts/tiro-bengali.woff2',
  '/favicon.svg',
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(VERSION).then((cache) => cache.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== location.origin) return;

  // Data and API: network first, fall back to the last copy when offline.
  if (url.pathname.startsWith('/api/') || url.pathname.startsWith('/data/')) {
    event.respondWith(
      fetch(event.request)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(VERSION).then((cache) => cache.put(event.request, copy));
          }
          return res;
        })
        .catch(() => caches.match(event.request)),
    );
    return;
  }

  // Page routes all serve the app shell.
  if (event.request.mode === 'navigate') {
    event.respondWith(fetch(event.request).catch(() => caches.match('/')));
    return;
  }

  // Static files: cache first, then refresh in the background.
  event.respondWith(
    caches.match(event.request).then((cached) => {
      const fresh = fetch(event.request)
        .then((res) => {
          if (res.ok) caches.open(VERSION).then((cache) => cache.put(event.request, res.clone()));
          return res;
        })
        .catch(() => cached);
      return cached || fresh;
    }),
  );
});
