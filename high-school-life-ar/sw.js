const CACHE="high-school-life-ar-v35-zenith";
const ASSETS=["./","index.html","three.min.js","chars/student-boy.glb","chars/student-girl.glb","chars/CREDITS.txt","manifest.webmanifest","icon.svg","icon-192.png","icon-512.png","../shared3d/pack.js"];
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
