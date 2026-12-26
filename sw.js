/* Service worker — تحميل أوفلاين للصفحات الأساسية */
const CACHE = 'bh-b7a91f26a1';
const CORE = ['/', '/courses/html.html', '/library.html', '/works.html', '/about.html',
  '/skills.html', '/daily.html', '/mistakes.html', '/offline.html', '/challenges.html',
  '/assets/style.css', '/assets/app.js', '/assets/auth.js', '/assets/config.js',
  '/assets/course-lessons.js', '/assets/lesson-index.js',
  '/icons/icon-192.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) =>
    Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))
  ).then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  e.respondWith(
    fetch(req).then((res) => {
      if (res && res.status === 200) {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(req, copy));
      }
      return res;
    }).catch(() => caches.match(req)
      .then((hit) => hit || caches.match(req, { ignoreSearch: true }))
      .then((hit) => hit || caches.match('/')))
  );
});
