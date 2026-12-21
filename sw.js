/* Chowdie's Learning Den Service Worker: network-first for HTML/JSON, cache-first for visited decks/images/audio.
   Never caches Google Apps Script sync endpoints. */
const CACHE = 'chowdie-den-v1';
const CORE = ['./index.html', './bank.html', './stickers.html', './stars.js', './buddy.js', './island-time.js', './island-ui.js', './treats.js', './treats-ui.js', './music.js', './manifest.json'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE).catch(() => {})).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // skip external CDNs & Google Apps Script
  const isMedia = /\.(?:webp|png|jpg|mp3|mp4|woff2)$/i.test(url.pathname);
  if (isMedia) {
    e.respondWith(
      caches.match(req).then(hit => hit || fetch(req).then(res => {
        if (res && res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
        return res;
      }))
    );
    return;
  }
  e.respondWith(
    fetch(req).then(res => {
      if (res && res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
      return res;
    }).catch(() => caches.match(req))
  );
});
