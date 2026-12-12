/* Schedy service worker - offline app shell + last-known schedule.
   The schedule itself lives in localStorage, so caching the page and the
   Supabase/Tesseract scripts is enough to boot and view it offline. */
const CACHE = 'schedy-shell-v40';
const SHELL = [
  './',
  './index.html',
  './schedy.html',
  './supabase-config.js',
  './schedy-logo.png',
  './Schedy.png',
  './Schedy.ico'
];
const CDN = [
  'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js',
  'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/dist/umd/supabase.min.js'
];

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await Promise.all(SHELL.map(url => cache.add(new Request(url, { cache: 'reload' })).catch(() => {})));
    await Promise.all(CDN.map(url => cache.add(new Request(url, { mode: 'cors' })).catch(() => {})));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key !== CACHE).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

async function networkFirst(request, fallbackUrl) {
  const cache = await caches.open(CACHE);
  try {
    const response = await fetch(request);
    if (response && response.ok) {
      cache.put(request, response.clone());
      // Keep the canonical app shell fresh for offline navigations even when the
      // page was opened through "/" or a query-string URL.
      if (request.mode === 'navigate') {
        cache.put(fallbackUrl || './index.html', response.clone());
      }
    }
    return response;
  } catch (error) {
    const cached = await cache.match(request);
    if (cached) return cached;
    if (fallbackUrl) {
      const fallback = await cache.match(fallbackUrl);
      if (fallback) return fallback;
    }
    throw error;
  }
}

async function cacheFirst(request) {
  const cache = await caches.open(CACHE);
  const cached = await cache.match(request);
  if (cached) {
    // Refresh in the background when online.
    fetch(request).then(response => {
      if (response && response.ok) cache.put(request, response.clone());
    }).catch(() => {});
    return cached;
  }
  const response = await fetch(request);
  if (response && (response.ok || response.type === 'opaque')) cache.put(request, response.clone());
  return response;
}

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);

  // Never cache account data or config API responses.
  if (url.origin === location.origin && url.pathname.startsWith('/api/')) return;

  if (request.mode === 'navigate') {
    event.respondWith(networkFirst(request, './index.html'));
    return;
  }

  if (url.origin === location.origin) {
    event.respondWith(networkFirst(request));
    return;
  }

  if (CDN.includes(request.url)) {
    event.respondWith(cacheFirst(request));
  }
});




































