// Service Worker — ألعاب الحارة: أوفلاين فعلي + تحديث فوري عند وجود نت (2026-12-29)
const CACHE='egypt-games-20261229-v5-actors3d';
const CORE=["./","./index.html","./sw.js","./manifest.json","./manifest.webmanifest","./icon.svg","./icon-192.png","./icon-512.png","./three.min.js","./scene3d.js",
"./car/","./car/index.html","./roof/","./roof/index.html","./fight/","./fight/index.html","./nile/","./nile/index.html","./tomb/","./tomb/index.html","./football/","./football/index.html",
"./shots/car.jpg","./shots/roof.jpg","./shots/fight.jpg","./shots/nile.jpg","./shots/tomb.jpg","./shots/football.jpg","./shots/sotouh.jpg","./shots/foul.jpg","./shots/balcony.jpg","./shots/taxi.jpg","./chars/Casual.glb","./chars/Rogue.glb","./chars/Rogue_Hooded.glb","./chars/CREDITS.txt","../shared3d/pack.js"];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>Promise.allSettled(CORE.map(u=>c.add(u)))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('egypt-games-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET')return;
 const url=new URL(e.request.url);
 if(url.origin!==self.location.origin)return;
 if(e.request.mode==='navigate'){
  e.respondWith(fetch(e.request).then(res=>{
    if(res&&res.ok){const c=res.clone();caches.open(CACHE).then(k=>k.put(e.request,c))}
    return res;
  }).catch(()=>caches.match(e.request,{ignoreSearch:true}).then(hit=>hit||caches.match('./index.html'))));
  return;
 }
 e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(hit=>{
   const net=fetch(e.request).then(res=>{if(res&&res.ok){const c=res.clone();caches.open(CACHE).then(k=>k.put(e.request,c))}return res}).catch(()=>null);
   if(hit){net.catch(()=>{});return hit}
   return net.then(res=>res||new Response('',{status:504,statusText:'offline'}));
 }));
});
