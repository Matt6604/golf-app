const C='golf-v4',T='tiles-v1';
const F=['./','index.html','css/style.css','js/core.js','js/calc.js','js/views.js','js/gps.js','js/extra.js','js/app.js','manifest.webmanifest','icon-192.png'];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>Promise.all(F.map(u=>c.add(u).catch(()=>{})))))});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C&&x!==T).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  const u=new URL(e.request.url);
  if(u.hostname==='server.arcgisonline.com'){
    e.respondWith(caches.open(T).then(c=>c.match(e.request.url).then(m=>m||fetch(e.request.url,{mode:'cors'}).catch(()=>fetch(e.request)).then(r=>{if(r&&(r.ok||r.type==='opaque'))c.put(e.request.url,r.clone());return r}))));
    return}
  // App-Dateien und Leaflet: erst Netz (damit Updates sofort kommen), sonst Cache (offline)
  if(u.origin===location.origin||u.hostname==='cdnjs.cloudflare.com'){
    e.respondWith(fetch(e.request).then(r=>{if(r&&r.ok){const k=r.clone();caches.open(C).then(c=>c.put(e.request,k))}return r}).catch(()=>caches.match(e.request,{ignoreSearch:true})))}
});
