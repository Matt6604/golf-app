const C='golf-v2',T='tiles-v1',F=['./','index.html','manifest.webmanifest'];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>c.addAll(F)))});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C&&x!==T).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  const u=new URL(e.request.url);
  if(u.hostname==='server.arcgisonline.com'){
    e.respondWith(caches.open(T).then(c=>c.match(e.request.url).then(m=>m||fetch(e.request.url,{mode:'cors'}).catch(()=>fetch(e.request)).then(r=>{if(r&&(r.ok||r.type==='opaque'))c.put(e.request.url,r.clone());return r}))));
    return}
  e.respondWith(fetch(e.request).catch(()=>caches.match(e.request)))});
