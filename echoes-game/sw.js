// Service Worker — أصداء الموتى: أوفلاين فعلي + تحديث فوري عند وجود نت (2026-12-29)
const CACHE='echoes-game-v6-props';
const CORE=["./","./index.html","./sw.js","./manifest.json","./manifest.webmanifest","./icon.svg","./icon-192.png","./icon-512.png","./assets/glb-char.js","./assets/chars/zombie2.glb.gz","./props/desk.glb","./props/crate.glb","./props/barrel.glb","./props/bookcase.glb","./props/chair.glb","./props/CREDITS.txt","./CREDITS.md"];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>Promise.allSettled(CORE.map(u=>c.add(u)))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('echoes-game-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET')return;
 const url=new URL(e.request.url);
 if(url.origin!==self.location.origin)return;
 if(e.request.mode==='navigate'){
  // network-first: fresh version when online, cached game when offline
  e.respondWith(fetch(e.request).then(res=>{
    if(res&&res.ok){const c=res.clone();caches.open(CACHE).then(k=>k.put('./index.html',c))}
    return res;
  }).catch(()=>caches.match('./index.html').then(hit=>hit||new Response('offline',{status:504}))));
  return;
 }
 e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(hit=>{
   const net=fetch(e.request).then(res=>{if(res&&res.ok){const c=res.clone();caches.open(CACHE).then(k=>k.put(e.request,c))}return res}).catch(()=>null);
   if(hit){net.catch(()=>{});return hit}
   return net.then(res=>res||new Response('',{status:504,statusText:'offline'}));
 }));
});
