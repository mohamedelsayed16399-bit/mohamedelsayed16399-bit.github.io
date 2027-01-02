'use strict';
/* عدّاد القلوب — Service Worker للعمل دون إنترنت */
const CACHE = 'heart-counter-v41-amber-city';
const ASSETS = [
  './',
  'index.html',
  'manifest.webmanifest',
  'icon.svg',
  'icon-192.png',
  'icon-512.png',
  'three.min.js',
  'heart3d.js',
  '../shared3d/pack.js',
  'meshy-people/grandma.glb',
  'meshy-people/farmer.glb',
  'meshy-people/woman.glb',
  'meshy-people/keeper.glb',
  'meshy-people/student-boy.glb',
  'meshy-people/student-girl.glb',
  'meshy-people/teacher-man.glb',
  'meshy-people/teacher-woman.glb',
  'people/crowd_spectator_man_blue_tshirt.glb',
  'people/crowd_spectator_woman_pink_tshirt.glb',
  'people/crowd_spectator_woman_green_polo.glb',
  'people/crowd_spectator_woman_purple_jacket.glb',
  'people/crowd_spectator_man_gray_jacket.glb',
  'people/crowd_spectator_man_navy_suit_tie.glb',
  'people/crowd_spectator_man_red_shirt_cap.glb',
  'people/crowd_spectator_man_white_polo.glb',
  'people/crowd_spectator_man_white_tshirt_beard.glb',
  'people/crowd_spectator_old_woman_headscarf.glb',
  'people/crowd_spectator_old_man_straw_hat.glb',
  'people/crowd_worker_man_light_blue_shirt.glb',
  'people/farmer_bento.glb',
  'people/mentor_zelia.glb',
  'people/CREDITS.txt'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE)
      .then(cache => Promise.allSettled(ASSETS.map(a=>cache.add(a))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;
  /* لا نخزّن ملف APK في الكاش */
  if (url.pathname.endsWith('.apk')) return;
  event.respondWith(
    caches.match(event.request, { ignoreSearch: true }).then(cached => {
      const network = fetch(event.request).then(response => {
        if (response && response.ok) {
          const copy = response.clone();
          caches.open(CACHE).then(cache => cache.put(event.request, copy));
        }
        return response;
      }).catch(() => cached);
      return cached || network.catch(()=>event.request.mode==='navigate'?caches.match('index.html',{ignoreSearch:true}):undefined);
    })
  );
});
