/* KE_x5f_VER94 service worker – index.html + icons cached */
const CACHE = 'ke-ver94-v1';
const SHELL = [
  './',
  './index.html',
  './manifest.json',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/apple-touch-icon.png'
];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE).then(async c => {
      for (const u of SHELL) {
        try {
          const r = await fetch(u);
          if (r.ok) await c.put(u, r.clone());
        } catch (err) {}
      }
    }).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const r = e.request;
  const u = new URL(r.url);

  /* External APIs: always network */
  if (r.method !== 'GET' || u.origin !== self.location.origin) return;

  /* Navigation: network first, offline → cached shell */
  if (r.mode === 'navigate') {
    e.respondWith(
      fetch(r)
        .then(res => {
          const c = res.clone();
          caches.open(CACHE).then(x => x.put('./index.html', c));
          return res;
        })
        .catch(() => caches.match('./index.html'))
    );
    return;
  }

  /* Same-origin assets: cache first */
  e.respondWith(
    caches.match(r).then(hit =>
      hit ||
      fetch(r).then(res => {
        const c = res.clone();
        caches.open(CACHE).then(x => x.put(r, c));
        return res;
      }).catch(() => hit)
    )
  );
});
