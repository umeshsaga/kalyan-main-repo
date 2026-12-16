/* KE_x5f_VER85 service worker */
const CACHE='ke-ver85-v1';
const SHELL=['./','./Kalyan_Final.html','./manifest.json'];
self.addEventListener('install',e=>{
  e.waitUntil(caches.open(CACHE).then(async c=>{for(const u of SHELL){try{const r=await fetch(u);if(r.ok)await c.put(u,r.clone());}catch(e){}}}).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',e=>{
  e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==CACHE).map(x=>caches.delete(x)))).then(()=>self.clients.claim()));
});
self.addEventListener('fetch',e=>{
  const r=e.request, u=new URL(r.url);
  /* Supabase / Google / koi bhi dusri site: hamesha network, cache nahi (data fresh rahe) */
  if(r.method!=='GET' || u.origin!==self.location.origin) return;
  /* Page: pehle network, offline ho to cache */
  if(r.mode==='navigate'){
    e.respondWith(fetch(r).then(res=>{const c=res.clone();caches.open(CACHE).then(x=>x.put('./Kalyan_Final.html',c));return res;}).catch(()=>caches.match('./Kalyan_Final.html')));
    return;
  }
  e.respondWith(caches.match(r).then(h=>h||fetch(r).then(res=>{const c=res.clone();caches.open(CACHE).then(x=>x.put(r,c));return res;})));
});
