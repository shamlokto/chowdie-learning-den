/* Chowdie's Learning Den Service Worker.
   - Pages, scripts, JSON: network first, the stored copy when there is no network.
   - Pictures: the stored copy at once, then a quiet refresh (at most hourly), so a repainted picture shows on the next view.
   - Sound and video: always the network; a complete answer is kept, and is played only when the network fails.
   - The site's own address opens the stored index.html when there is no network.
   Never touches other origins (Google Apps Script sync, fonts). Any error in here ends in a plain fetch. */
const CACHE = 'chowdie-den-v1';
const CORE = ['./index.html', './bank.html', './stickers.html', './stars.js', './buddy.js', './island-time.js', './island-ui.js', './treats.js', './treats-ui.js', './music.js', './manifest.json'];
const HOME = new URL('./', self.location).pathname;
const INDEX = new URL('./index.html', self.location).href;
const REFRESH_MS = 60 * 60 * 1000;
const STAMP = 'x-den-checked'; // on stored pictures: when the network was last asked
const asked = new Map();       // the same, for this run of the worker, so two views at once ask only once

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
  const p = url.pathname;
  const how = /\.(?:webp|png|jpe?g|svg)$/i.test(p) ? picture : /\.(?:mp3|mp4)$/i.test(p) ? media : /\.woff2$/i.test(p) ? font : page;
  e.respondWith(how(e, req, url).catch(() => fetch(req)));
});

const stored = key => caches.match(key, { ignoreVary: true });
const store = (key, res) => caches.open(CACHE).then(c => c.put(key, res));
/* keep the worker awake for background work; its errors never reach the page */
function later(e, work) { const w = work.catch(() => {}); try { e.waitUntil(w); } catch (x) {} }
/* a fresh answer with these bytes, keeping only the headers that matter from the one it came from */
function remake(body, from, extra, status = 200) {
  const h = new Headers(extra);
  for (const k of ['Content-Type', 'ETag', 'Last-Modified']) { const v = from.headers.get(k); if (v) h.set(k, v); }
  return new Response(body, { status, headers: h });
}

async function page(e, req, url) {
  const home = url.pathname === HOME;
  let res;
  try { res = await fetch(req); } catch (x) {
    return (home && await stored(INDEX)) || await stored(req) || Response.error();
  }
  if (res.ok) { const copy = res.clone(); later(e, store(home ? INDEX : req, copy)); }
  return res;
}

async function font(e, req) {
  const hit = await stored(req);
  if (hit) return hit;
  const res = await fetch(req);
  if (res.ok) { const copy = res.clone(); later(e, store(req, copy)); }
  return res;
}

async function picture(e, req) {
  const hit = await stored(req.url);
  if (hit) {
    const last = Math.max(+hit.headers.get(STAMP) || 0, asked.get(req.url) || 0);
    if (Math.abs(Date.now() - last) > REFRESH_MS) { asked.set(req.url, Date.now()); later(e, refresh(req.url)); }
    return hit;
  }
  const res = await fetch(req);
  if (res.status === 200) { const copy = res.clone(); later(e, keepPicture(req.url, copy)); }
  return res;
}
async function keepPicture(url, res) {
  await store(url, remake(await res.blob(), res, { [STAMP]: String(Date.now()) }));
}
async function refresh(url) {
  let res;
  try { res = await fetch(url, { cache: 'no-cache' }); } catch (x) { asked.delete(url); throw x; } // no network: ask again next view
  if (res.status === 200) await keepPicture(url, res);
}

async function media(e, req) {
  let res;
  try { res = await fetch(req); } catch (x) {
    const hit = await stored(req.url);
    return hit ? slice(hit, req.headers.get('Range')) : Response.error();
  }
  try {
    const size = wholeSize(res);
    if (size !== null) { const copy = res.clone(); later(e, keepMedia(req.url, copy, size)); }
  } catch (x) {}
  return res;
}
/* the file's size when this answer carries all of it (0 = all of it, size not stated); null when it is only a part */
function wholeSize(res) {
  if (res.status === 200) return 0;
  const m = res.status === 206 && /^bytes 0-(\d+)\/(\d+)$/.exec(res.headers.get('Content-Range') || '');
  return m && +m[1] === +m[2] - 1 ? +m[2] : null;
}
async function keepMedia(url, res, size) {
  const old = await stored(url), tag = res.headers.get('ETag');
  if (old && tag && old.headers.get('ETag') === tag) { if (res.body) await res.body.cancel(); return; } // already have this one
  const body = await res.blob();
  if (body.size && (!size || body.size === size)) await store(url, remake(body, res, { 'Content-Length': String(body.size), 'Accept-Ranges': 'bytes' }));
}
/* answer from a stored clip: the bytes a Range asks for as a 206, otherwise all of it as a 200 */
async function slice(hit, range) {
  const m = /^bytes=(\d*)-(\d*)$/i.exec((range || '').trim());
  if (!m || (!m[1] && !m[2])) return hit;
  const body = await hit.blob(), size = body.size;
  const from = m[1] ? +m[1] : Math.max(0, size - +m[2]);
  const to = m[1] && m[2] ? Math.min(+m[2], size - 1) : size - 1;
  if (m[1] && m[2] && +m[2] < +m[1]) return remake(body, hit, { 'Content-Length': String(size), 'Accept-Ranges': 'bytes' });
  if (from >= size) return new Response(null, { status: 416, headers: { 'Content-Range': 'bytes */' + size } });
  return remake(body.slice(from, to + 1), hit, { 'Content-Range': `bytes ${from}-${to}/${size}`, 'Content-Length': String(to - from + 1), 'Accept-Ranges': 'bytes' }, 206);
}
