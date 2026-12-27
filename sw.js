/* Kalyan Enterprises - Service Worker (sw.js) */
'use strict';

const CACHE_NAME = 'ke-ver115b-v1';
const CORE_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './icons/icon-192.png',
  './icons/apple-touch-icon.png'
];

/* Install: cache app shell safely (missing optional icon won't fail install) */
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      Promise.all(
        CORE_ASSETS.map((url) =>
          cache.add(url).catch((err) => {
            console.warn('[SW] Skip precache:', url, err && err.message);
          })
        )
      )
    ).then(() => self.skipWaiting())
  );
});

/* Activate: clean old caches & take control immediately */
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k !== CACHE_NAME)
            .map((k) => caches.delete(k))
        )
      )
      .then(() => self.clients.claim())
  );
});

/* Allow page to trigger immediate activation if needed */
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

function isApiRequest(url) {
  const h = url.hostname;
  return (
    h.endsWith('supabase.co') ||
    h === 'script.google.com' ||
    h === 'script.googleusercontent.com' ||
    h === 'nominatim.openstreetmap.org' ||
    h === 'api.postalpincode.in'
  );
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  let url;
  try {
    url = new URL(req.url);
  } catch (e) {
    return;
  }

  if (url.protocol !== 'http:' && url.protocol !== 'https:') return;

  /* Never cache live DB / Google Sheet / Location / PIN APIs */
  if (isApiRequest(url)) return;

  /* 1) App navigation / index.html: Network-first so updates apply immediately, fallback to cache offline */
  const isNav =
    req.mode === 'navigate' ||
    (url.origin === self.location.origin &&
      (url.pathname.endsWith('/') || url.pathname.endsWith('/index.html')));

  if (isNav) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put('./index.html', copy));
          }
          return res;
        })
        .catch(async () => {
          return (
            (await caches.match(req, { ignoreSearch: true })) ||
            (await caches.match('./index.html')) ||
            (await caches.match('./'))
          );
        })
    );
    return;
  }

  /* 2) Same-origin files (manifest, icons, etc.) & external product images: Cache-first + background refresh */
  if (url.origin === self.location.origin || req.destination === 'image') {
    event.respondWith(
      caches.match(req).then((cached) => {
        const netFetch = fetch(req)
          .then((res) => {
            if (res && (res.ok || res.type === 'opaque')) {
              const copy = res.clone();
              caches.open(CACHE_NAME).then((c) => c.put(req, copy));
            }
            return res;
          })
          .catch(() => cached);

        return cached || netFetch;
      })
    );
  }
});