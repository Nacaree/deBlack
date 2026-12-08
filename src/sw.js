const CACHE = 'deblack-street208-v18';
const OFFLINE_FILES = [
  '/', '/menu/', '/spin/', '/styles.css', '/app.js', '/spin.js',
  '/favicon.svg', '/icon-192.png',
  '/fonts/barlow-condensed-800.woff2', '/fonts/dm-sans.woff2',
  '/img/street-208-map.webp',
  '/img/g5.webp', '/img/g6.webp', '/img/g7.webp', '/img/strata-1.webp',
  '/img/item-americano.webp', '/img/item-icelatte.webp', '/img/item-mocha.webp',
  '/img/menu-1.webp', '/img/menu-2.webp'
];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(OFFLINE_FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith('deblack-') && key !== CACHE).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== self.location.origin) return;

  if (event.request.mode === 'navigate') {
    const page = /^\/menu\/?$/.test(url.pathname) || url.pathname === '/menu/index.html' ? '/menu/'
      : /^\/spin(\/(index\.html)?)?$/.test(url.pathname) ? '/spin/' : url.pathname;
    event.respondWith(fetch(event.request).catch(async () => {
      const cache = await caches.open(CACHE);
      const cachedPage = await cache.match(page);
      return cachedPage || new Response('This page is unavailable offline.', {
        status: 503,
        headers: { 'Content-Type': 'text/plain; charset=utf-8' }
      });
    }));
  } else if (OFFLINE_FILES.includes(url.pathname)) {
    // Fresh copy when online, so edits show up at once; saved copy when offline.
    event.respondWith(caches.open(CACHE).then(async cache => {
      try {
        const response = await fetch(event.request);
        if (response.ok) cache.put(event.request, response.clone());
        return response;
      } catch {
        return await cache.match(event.request) || Response.error();
      }
    }));
  }
});
