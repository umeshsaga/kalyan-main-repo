/* VER41 PWA Service Worker - Kalyan Order */
var CACHE='kalyan-pwa-v41';
var SHELL=['./Kalyan_VER41_PWA.html','./manifest.webmanifest','./icon-192.png','./icon-512.png'];
self.addEventListener('install',function(e){ e.waitUntil(caches.open(CACHE).then(function(c){ return c.addAll(SHELL); }).then(function(){ return self.skipWaiting(); })); });
self.addEventListener('activate',function(e){ e.waitUntil(caches.keys().then(function(keys){ return Promise.all(keys.filter(function(k){ return k!==CACHE; }).map(function(k){ return caches.delete(k); })); }).then(function(){ return self.clients.claim(); })); });
self.addEventListener('fetch',function(e){
  if(e.request.method!=='GET') return;
  var url=new URL(e.request.url);
  if(url.origin!==location.origin) return; /* Supabase / WhatsApp / Sheet ko cache nahi karna */
  e.respondWith(fetch(e.request).then(function(res){ var copy=res.clone(); caches.open(CACHE).then(function(c){ c.put(e.request, copy); }); return res; }).catch(function(){ return caches.match(e.request); }));
});
