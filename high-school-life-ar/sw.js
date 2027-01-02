const CACHE="high-school-life-ar-v37-assets";
const ASSETS=["./","index.html","three.min.js","chars/student-boy.glb","chars/student-girl.glb","chars/crowd/co_driver_fiona.glb","chars/crowd/co_driver_ines.glb","chars/crowd/co_driver_lucia.glb","chars/crowd/co_driver_caetano.glb","chars/crowd/co_driver_cody.glb","chars/crowd/crowd_spectator_man_red_tshirt_shorts.glb","chars/crowd/crowd_spectator_man_red_shirt_cap.glb","chars/crowd/crowd_spectator_woman_pink_tshirt.glb","chars/crowd/crowd_spectator_man_blue_tshirt.glb","chars/crowd/crowd_spectator_woman_purple_jacket.glb","chars/crowd/crowd_spectator_man_green_jacket_jeans.glb","chars/CREDITS.txt","manifest.webmanifest","icon.svg","icon-192.png","icon-512.png","../shared3d/pack.js","assets/building-a.glb","assets/building-c.glb","assets/building-e.glb","assets/building-g.glb","assets/bench.glb","assets/lamp-post.glb","assets/fountain.glb","assets/flower-redA.glb","assets/flower-yellowA.glb","assets/flower-purpleA.glb"];
self.addEventListener("install",e=>{e.waitUntil(caches.open(CACHE).then(c=>Promise.allSettled(ASSETS.map(a=>c.add(a)))).then(()=>self.skipWaiting()))});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener("fetch",e=>{
 if(e.request.method!=="GET")return;
 e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(hit=>hit||fetch(e.request).then(res=>{
  const copy=res.clone();
  if(res.ok&&new URL(e.request.url).origin===location.origin)caches.open(CACHE).then(c=>c.put(e.request,copy));
  return res;
 }).catch(()=>e.request.mode==="navigate"?caches.match("index.html"):caches.match(e.request,{ignoreSearch:true}))));
});
