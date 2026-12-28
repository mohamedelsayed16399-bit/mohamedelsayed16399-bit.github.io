/* ملعب SW — إصلاح 2026-12-27: بلا تخزين زائد.
   لا config.js (Firebase غير مستخدم في الصفحة) ولا games*.js/app.js القديمة
   ولا daily-muslim-app.svg (404، اندمج في مسبحة النور). */
const CACHE = "playhub-ar-v50-ruler5";
const PREFIX = "playhub-ar-";
const CORE = ["./", "index.html", "manifest.json", "manifest.webmanifest",
  "icon.svg", "icon-192.png", "icon-512.png", "install.js",
  "playhub-fixes.css", "playhub-fixes.js", "offline.html"];
const ICONS = ["assets/icons/anim-studio.svg",assets/icons/element-guardian-ar.svg",assets/icons/time-city-ar.svg","assets/icons/robot-invasion-ar.svg", "assets/icons/high-school-life-ar.svg", "assets/icons/virus-spread-ar.svg", "assets/icons/state-ruler-ar.svg", "assets/icons/heart-counter-game.svg", "assets/icons/egypt-games.svg", "assets/icons/echoes-game.svg", "assets/icons/hikayat-series.svg", "assets/icons/arabic-explainer-studio.svg", "assets/icons/arena-online-v2.svg", "assets/icons/shop-toolkit-ar.svg", "assets/icons/aadati-pro.svg", "assets/icons/arabic-snake-game.svg", "assets/icons/masareefy.svg", "assets/icons/harb-el-cards.svg", "assets/icons/hafez-cards.svg", "assets/icons/ikhtar-moghamartak-ar.svg", "assets/icons/iqaa-game.svg", "assets/icons/marsama-ar.svg", "assets/icons/kalemat-alyoum-ar.svg", "assets/icons/tahaddi-almalumat.svg", "assets/icons/typing-race-ar.svg", "assets/icons/js-playground-ar.svg", "assets/icons/living-city-3d.svg", "assets/icons/castle-guard-3d.svg", "assets/icons/tasbeeh-app-ar.svg", "assets/icons/skeleton-battle-3d.svg", "assets/icons/galaxy-runner-3d.svg", "assets/icons/econ-world-sim.svg", "assets/icons/sotouh-game.svg", "assets/icons/foul-man-ar.svg", "assets/icons/balcony-war-ar.svg", "assets/icons/crazy-cairo-3d.svg", "assets/icons/king-of-the-river-3d.svg", "assets/icons/alamna-virtual-world.svg", "assets/icons/arena-online.svg", "assets/icons/video-studio-ar.svg", "assets/icons/game-maker-ar.svg", "assets/icons/game-engine-3d-ar.svg", "assets/icons/phone-organizer.svg", "assets/icons/taarafni.svg", "assets/icons/ai-image-bot.svg", "assets/icons/ghost-yourself-game.svg", "assets/icons/speech-to-text.svg", "assets/icons/shahada.svg", "assets/icons/masrofy-app.svg", "assets/icons/pharaoh-world-3d.svg", "assets/icons/bill-split-ar.svg", "assets/icons/Survey.svg", "assets/icons/whatsapp-chat-viewer.svg", "assets/icons/cinema-studio-3d.svg", "assets/icons/nile-civilization-ar.svg", "assets/icons/rule-flip-ar.svg", "assets/icons/face-studio-ar.svg", "assets/icons/sand-sword-rpg.svg", "assets/icons/Love-game.svg", "assets/icons/echo-loop-ar.svg", "assets/icons/typing-test-ar.svg", "assets/icons/pharaoh-curse-3d.svg", "assets/icons/mind-arena-ar.svg", "assets/icons/neon-storm-3d.svg", "assets/icons/meme-studio-ar.svg", "assets/icons/gam3eya.svg", "assets/icons/desert-deck-ar.svg", "assets/icons/time-loop-ar.svg", "assets/icons/space-guard-3d.svg", "assets/icons/zombie-siege-3d.svg", "assets/icons/countdown-ar.svg", "assets/icons/tank-war-3d.svg", "assets/icons/speed-reader-ar.svg", "assets/icons/seefy-cv.svg", "assets/icons/orbit-hopper-ar.svg", "assets/icons/weather-app-ar.svg", "assets/icons/habits-tracker-app.svg", "assets/icons/focus-timer-app.svg", "assets/icons/kartak-cards.svg", "assets/icons/knight-arena-3d.svg", "assets/icons/karti-card.svg", "assets/icons/pirate-battle-3d.svg", "assets/icons/highway-chase-3d.svg", "assets/icons/shadow-dungeon-ar.svg", "assets/icons/watsdirect-ar.svg", "assets/icons/laser-mirrors-ar.svg", "assets/icons/dawwarha-wheel.svg", "assets/icons/js-flashcards-ar.svg", "assets/icons/fatoorty-ar.svg", "assets/icons/notes-app-ar.svg", "assets/icons/planet-merge-ar.svg", "assets/icons/aqsatha-ar.svg", "assets/icons/tahnea-cards.svg", "assets/icons/pdfy-ar.svg", "assets/icons/zakhrafha-ar.svg", "assets/icons/qassemha-ar.svg", "assets/icons/dagt-ar.svg", "assets/icons/feteer-factory-ar.svg", "assets/icons/cairo-tower-ar.svg", "assets/icons/desert-snake-ar.svg", "assets/icons/mohafzat-quiz-ar.svg", "assets/icons/night-word-ar.svg", "assets/icons/omrak-ar.svg", "assets/icons/rat-hunt-ar.svg", "assets/icons/pharaoh-memory-ar.svg", "assets/icons/Mo.svg", "assets/icons/arabic-text-fixer.svg", "assets/icons/ektebha-sah.svg", "assets/icons/masr-el-naharda.svg"];
self.addEventListener("install", (e) => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(async (c) => {
    await c.addAll(CORE);
    await Promise.all(ICONS.map((u) => c.add(u).catch(() => {})));
  }));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k.startsWith(PREFIX) && k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  const url = new URL(e.request.url);
  if (url.origin !== self.location.origin) return;      // لا تخزين لطرف ثالث
  if (url.pathname.endsWith(".apk")) return;              // لا تخزين لملفات APK
  e.respondWith(
    fetch(e.request).then((res) => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); }
      return res;
    }).catch(() => caches.match(e.request).then((hit) =>
      hit || (e.request.mode === "navigate" ? caches.match("offline.html") : Response.error())))
  );
});
