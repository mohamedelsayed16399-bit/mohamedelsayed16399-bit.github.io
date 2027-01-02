'use strict';
const CACHE='uni-life-v36-assets';
const ASSETS=['./','index.html','three.min.js','manifest.webmanifest','icon.svg','icon-192.png','icon-512.png','../shared3d/pack.js','chars/student-boy.glb','chars/student-girl.glb','chars/teacher-man.glb','chars/teacher-woman.glb','chars/thumbs/student-boy.jpg','chars/thumbs/student-girl.jpg','chars/thumbs/teacher-man.jpg','chars/thumbs/teacher-woman.jpg','chars/lib-crowd_spectator_woman_pink_tshirt.glb','chars/lib-crowd_spectator_man_blue_tshirt.glb','chars/lib-crowd_spectator_woman_purple_jacket.glb','chars/lib-crowd_spectator_man_gray_jacket.glb','chars/lib-crowd_spectator_woman_green_polo.glb','chars/lib-crowd_spectator_man_green_jacket_jeans.glb','chars/lib-co_driver_lucia.glb','chars/lib-crowd_spectator_man_red_shirt_cap.glb','chars/lib-crowd_spectator_old_woman_headscarf.glb','chars/lib-crowd_worker_man_light_blue_shirt.glb','chars/lib-mentor_zelia.glb','chars/CREDITS.txt','assets/building-a.glb','assets/building-c.glb','assets/building-e.glb','assets/building-g.glb','assets/bench.glb','assets/lamp-post.glb','assets/fountain.glb','assets/flower-redA.glb','assets/flower-yellowA.glb','assets/flower-purpleA.glb'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>Promise.allSettled(ASSETS.map(a=>c.add(a)))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;const u=new URL(e.request.url);
 if(u.origin!==self.location.origin||u.pathname.endsWith('.apk'))return;
 e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(cached=>{
  const net=fetch(e.request).then(r=>{if(r&&r.ok){const c=r.clone();caches.open(CACHE).then(x=>x.put(e.request,c))}return r}).catch(()=>cached);
  return cached||net}))});
