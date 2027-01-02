const CACHE='element-guardian-ar-v34-natureprops';
const ASSETS=['./','index.html','manifest.webmanifest','icon.svg','icon-192.png','icon-512.png','three.min.js','scene3d.js','../shared3d/pack.js','chars/Mage.glb','chars/Barbarian.glb','chars/Knight.glb','chars/Rogue.glb','chars/Rogue_Hooded.glb','chars/CREDITS.txt','chars/teacher-man.glb','chars/teacher-woman.glb','chars/student-boy.glb','chars/student-girl.glb','chars/Skeleton_Warrior.glb','chars/citizen-farmer.glb','chars/citizen-casual.glb','chars/citizen-hoodie.glb','chars/citizen-worker.glb','chars/citizen-woman.glb','chars/citizen-adventurer.glb','props/cactus-tall.glb','props/cactus-short.glb','props/column.glb','props/staff.glb','props/icestaff.glb','props/torch.glb','props/chest.glb','props/potion.glb','props/rock.glb','props/flower.glb','props/mushroom.glb','props/grass.glb','props/bush.glb','props/CREDITS.txt'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>Promise.allSettled(ASSETS.map(a=>c.add(a)))).then(()=>self.skipWaiting()));});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET')return;
 const url=new URL(e.request.url);
 const fresh=e.request.mode==='navigate'||url.pathname.endsWith('/index.html')||url.pathname.endsWith('/sw.js');
 if(fresh){e.respondWith(fetch(e.request).then(res=>{const cp=res.clone();caches.open(CACHE).then(c=>c.put(e.request,cp));return res;}).catch(()=>caches.match(e.request).then(r=>r||caches.match('index.html'))));return;}
 e.respondWith(caches.match(e.request).then(cached=>{
  const network=fetch(e.request).then(res=>{const cp=res.clone();caches.open(CACHE).then(c=>c.put(e.request,cp));return res;}).catch(()=>cached||caches.match('index.html'));
  return cached||network;
 }));
});
