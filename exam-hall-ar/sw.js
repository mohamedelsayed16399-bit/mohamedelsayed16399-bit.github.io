const C="exam-hall-v10";const A=["./","index.html","manifest.webmanifest","icon-192.png","icon-512.png","lib/three.module.js","lib/GLTFLoader.js","lib/BufferGeometryUtils.js","people/teacher-woman.glb","people/student-boy.glb","people/student-girl.glb","people/teacher-man.glb","people/woman.glb","CREDITS.md"];
self.addEventListener("install",e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(A)).then(()=>self.skipWaiting()))});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==C).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener("fetch",e=>{e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request)))});
