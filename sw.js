// مسودة service worker محلية — دورة تطوير ثانية في حلقة 2026-11-30_0359 (مشتقة من قائمة ملفات المصدر الحقيقي، لم تُختبر بالتشغيل)
// المشروع: mohamedelsayed16399-bit.github.io | الكاش: mohamedelsayed16399-bit-github-io-v4 | CORE من لقطة المصدر الحقيقي (sources/mohamedelsayed16399-bit.github.io/) فقط
const CACHE = 'mohamedelsayed16399-bit.github.io-v6';
const PREFIX = 'mohamedelsayed16399-bit.github.io-';
const LEGACY = ['mohamedelsayed16399-bit-github-io-v5'];
function isOwnCache(k) { return (k.startsWith(PREFIX) || LEGACY.indexOf(k) !== -1) && k !== CACHE; }
const CORE = ['./', './index.html', './README.md', './app.js', './data.js', './shots1.js', './shots2.js', './styles.css', './manifest.json', './icon.svg', './install.js'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(CORE))); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter(isOwnCache).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => { e.respondWith(caches.match(e.request).then((r) => r || fetch(e.request).catch(() => caches.match('./index.html')))); });
// offline fallback: عند فشل الشبكة يُقدَّم index.html من الكاش إن وُجد (offline)
