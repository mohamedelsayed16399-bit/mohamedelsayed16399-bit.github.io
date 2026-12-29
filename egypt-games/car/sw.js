/* playhub-sw:v2 repo=egypt-games hash=46b4c4dc — precache أصول موجودة فقط.
   لا يمس localStorage/IndexedDB (بيانات المستخدم). ينظّف كاشات هذا المشروع فقط
   (Cache Storage مشترك على نطاق github.io كله). */
const CACHE = 'playhub-egypt-games-round20261229-cc0';
const PREFIX = 'playhub-egypt-games-';
const PRECACHE = ["./", "index.html", "manifest.webmanifest", "manifest.json"];
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then(async (c) => {
    for (const u of PRECACHE) { try { await c.add(u); } catch (err) {} }
  }).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(
    keys.filter((k) => k.startsWith(PREFIX) && k !== CACHE).map((k) => caches.delete(k))
  )).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // طرف ثالث: مرور مباشر
  if (url.pathname.endsWith('.apk')) return;
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then((r) => {
      const copy = r.clone();
      caches.open(CACHE).then((c) => c.put('index.html', copy));
      return r;
    }).catch(() => caches.match('index.html').then((r) => r || caches.match('./'))));
    return;
  }
  e.respondWith(caches.match(req, { ignoreSearch: true }).then((hit) => {
    const net = fetch(req).then((r) => {
      if (r && r.status === 200) {
        const copy = r.clone();
        caches.open(CACHE).then((c) => c.put(req, copy));
      }
      return r;
    }).catch(() => hit);
    return hit || net;
  }));
});
