'use strict';
const CACHE='uni-life-v9-assets3d';
const ASSETS=['./','index.html','three.min.js','manifest.webmanifest','icon.svg','icon-192.png','icon-512.png','three.min.js','../shared3d/pack.js'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;const u=new URL(e.request.url);
 if(u.origin!==self.location.origin||u.pathname.endsWith('.apk'))return;
 e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(cached=>{
  const net=fetch(e.request).then(r=>{if(r&&r.ok){const c=r.clone();caches.open(CACHE).then(x=>x.put(e.request,c))}return r}).catch(()=>cached);
  return cached||net}))});
