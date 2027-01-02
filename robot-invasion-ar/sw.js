const CACHE='robot-invasion-ar-v36-cairoprops';
const ASSETS=['./','index.html','manifest.webmanifest','icon.svg','icon-192.png','icon-512.png','three.min.js','scene3d.js','../shared3d/pack.js','chars/anim-man.glb','chars/anim-woman.glb','chars/anim-boy.glb','chars/anim-girl.glb','chars/hero-woman.glb','chars/hero-farmer.glb','chars/hero-keeper.glb','chars/Robot.glb','chars/lib-crowd_mechanic_man_navy_overalls.glb','chars/lib-crowd_mechanic_woman_orange_overalls.glb','chars/lib-crowd_marshal_man_red_vest.glb','chars/lib-crowd_worker_man_light_blue_shirt.glb','chars/lib-crowd_spectator_woman_pink_tshirt.glb','chars/lib-crowd_spectator_man_blue_tshirt.glb','chars/lib-crowd_spectator_old_woman_headscarf.glb','chars/lib-crowd_spectator_old_man_straw_hat.glb','chars/lib-farmer_bento.glb','chars/lib-crowd_spectator_woman_purple_jacket.glb','chars/lib-crowd_spectator_man_gray_jacket.glb','chars/lib-mentor_zelia.glb','chars/CREDITS.txt','props/ahwa.glb','props/bench.glb','props/sign.glb','props/ficus.glb','props/mosque.glb','props/balustrade.glb','props/cone.glb','props/barrier.glb','props/dumpster.glb','props/crate.glb','props/barrel.glb','props/trashcan.glb','props/parasol.glb','props/CREDITS.txt'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>Promise.allSettled(ASSETS.map(a=>c.add(a)))).then(()=>self.skipWaiting()));});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET')return;
 const url=new URL(e.request.url);
 const fresh=e.request.mode==='navigate'||url.pathname.endsWith('/index.html')||url.pathname.endsWith('/sw.js');
 if(fresh){e.respondWith(fetch(e.request).then(res=>{const cp=res.clone();caches.open(CACHE).then(c=>c.put(e.request,cp));return res;}).catch(()=>caches.match(e.request).then(r=>r||caches.match('index.html'))));return;}
 e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request).then(res=>{const cp=res.clone();caches.open(CACHE).then(c=>c.put(e.request,cp));return res;}).catch(()=>caches.match('index.html'))));
});
