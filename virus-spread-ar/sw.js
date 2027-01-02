const CACHE='virus-spread-ar-v37-sfx';
const ASSETS=["virus-map3d.js","earth-real.jpg","three.min.js","../shared3d/pack.js",'./','index.html','manifest.webmanifest','icon.svg','icon-192.png','icon-512.png','fonts/virus-arabic-Regular.woff2','fonts/virus-arabic-Bold.woff2','fonts/virus-arabic-ExtraBold.woff2','fonts/virus-emoji.woff2','fonts/virus-symbols.woff2'];
self.addEventListener('install',e=>{
  e.waitUntil(caches.open(CACHE).then(c=>Promise.allSettled(ASSETS.map(a=>c.add(a)))).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',e=>{
  e.waitUntil(caches.keys()
    .then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k))))
    .then(()=>self.clients.claim()));
});
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  const url=new URL(e.request.url);
  const isPage=e.request.mode==='navigate'||url.pathname.endsWith('/')||url.pathname.endsWith('index.html');
  if(isPage){
    e.respondWith(fetch(e.request).then(res=>{
      const cp=res.clone();caches.open(CACHE).then(c=>c.put('index.html',cp));return res;
    }).catch(()=>caches.match('index.html')));
    return;
  }
  e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request).then(res=>{
    const cp=res.clone();caches.open(CACHE).then(c=>c.put(e.request,cp));return res;
  }).catch(()=>caches.match('index.html'))));
});
