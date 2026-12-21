/* Island time: Den Island opens for a fixed daily allowance (30 minutes unless a parent changes it) once a child has
   finished a Den lesson today: learning first, then play. More lessons add nothing (lessons are not a price paid for
   screen time). A parent can set the lessons needed first (0 = always open), add a one-off 10 minutes, unlock or lock
   the day, or switch the limit off. Pure rules plus a thin storage wrapper; shared by the hub
   (island-ui.js), every deck (stars.js notes a finished lesson) and the island (js/timegate.js, js/timelimit.js).
   It is browser storage on one device: clearing the browser or changing the clock gets round it. If the clock goes
   back a day, the stored day is kept (minutes already used are not handed back).
   Rule for "a lesson": a Den slide deck (the decks in docs/curriculum/levels.json; stars.js only runs its deck hook
   on those) whose questions were all answered right in one go (stars.js "den:finish"). Pages under games/,
   Den Island included, never earn. */
(function (root) {
  'use strict';
  const KEY = 'denIslandTime';
  /* Den Island beta: the island is open with no lesson-first rule and no time limit. Set to false to bring the parent
     lock back. While it is true, status() reports every child free (left = Infinity); the settings, the PIN and what is
     stored stay exactly as they are, so switching it off restores the gate as it was. */
  const BETA_OPEN = true;
  /* test only: the e2e sets localStorage denIslandBetaOff = '1' to check the parent lock while the beta is open. It can
     only switch the beta OFF (bring the lock back), never open the island. */
  const BETA_OFF_KEY = 'denIslandBetaOff';
  const testLock = (() => { try { return typeof window !== 'undefined' && window.localStorage.getItem(BETA_OFF_KEY) === '1'; } catch (e) { return false; } })();
  const DEFAULTS = { daily: 30, first: 1, off: false, pin: null };
  const KIDS = { willis: 'Willis', megan: 'Megan', guest: 'Guest' };
  const kidOf = u => (u === 'willis' || u === 'megan' ? u : 'guest');
  const pad = n => String(n).padStart(2, '0');
  const dayOf = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());   // device's local date
  const isLesson = p => typeof p === 'string' && /\.html$/.test(p) && !/(^|\/)games\//.test(p);
  const num = (v, d, lo, hi) => (Number.isFinite(+v) && v !== null && v !== '' ? Math.min(hi, Math.max(lo, Math.round(+v))) : d);

  function normalize(raw) {
    const r = raw && typeof raw === 'object' ? raw : {};
    const s = r.s && typeof r.s === 'object' ? r.s : {};
    const st = {
      // settings saved by the old "minutes per lesson" panel: its daily most (cap) becomes the daily allowance
      s: { daily: num(s.daily !== undefined ? s.daily : s.cap, DEFAULTS.daily, 0, 600), first: num(s.first, DEFAULTS.first, 0, 10),
        off: !!s.off, pin: typeof s.pin === 'string' ? s.pin : null },
      day: typeof r.day === 'string' ? r.day : null, kids: {},
    };
    const kids = r.kids && typeof r.kids === 'object' ? r.kids : {};
    for (const k of Object.keys(KIDS)) {
      const c = kids[k] && typeof kids[k] === 'object' ? kids[k] : {};
      st.kids[k] = { lessons: Array.isArray(c.lessons) ? c.lessons.filter(isLesson) : [], used: Math.max(0, +c.used || 0),
        extra: num(c.extra, 0, 0, 1440), open: !!c.open, shut: !!c.shut };
    }
    return st;
  }
  /* a new day wipes the children's day (settings stay); a day earlier than the stored one keeps what is stored */
  function roll(st, today) {
    if (!st.day || today > st.day) { const n = normalize({ s: st.s }); n.day = today; return n; }
    return st;
  }
  const kid = (st, u) => st.kids[kidOf(u)];

  function noteLesson(st, u, path) {
    if (!isLesson(path)) return { st, added: false };
    const c = kid(st, u);
    if (c.lessons.includes(path)) return { st, added: false };
    c.lessons.push(path);
    return { st, added: true };
  }
  /* what a child has today: left is in seconds (Infinity when there is no limit). ready: the lessons-first rule is met,
     so the daily allowance is open; a parent's extra minutes count either way. */
  /* the beta switch as it stands now (api.BETA_OPEN, so a unit test can flip it) */
  const betaOpen = () => !!api.BETA_OPEN && !testLock;
  function status(st, u) {
    const beta = betaOpen();
    const c = kid(st, u), lessons = c.lessons.length, first = st.s.first, daily = st.s.daily;
    const ready = lessons >= first, need = Math.max(0, first - lessons), allowance = ((ready ? daily : 0) + c.extra) * 60;
    const free = beta || st.s.off || c.open;
    const left = free ? Infinity : c.shut ? 0 : Math.max(0, allowance - c.used);
    return { kid: kidOf(u), lessons, ready, need, daily, first, extra: c.extra, allowance, used: c.used, left, off: st.s.off, open: c.open, shut: c.shut, beta,
      spent: allowance > 0 && c.used >= allowance };
  }
  /* time used: keeps the larger of what is stored and what this page counted (two tabs, or a clock that went back) */
  function setUsed(st, u, used) { const c = kid(st, u); c.used = Math.max(c.used, Math.max(0, +used || 0)); return st; }

  // parent controls (each acts on one child, today only, except rules and off)
  function addMinutes(st, u, m) { const c = kid(st, u); c.extra = Math.min(1440, c.extra + Math.max(0, Math.round(m))); c.shut = false; return st; }
  function unlockToday(st, u) { const c = kid(st, u); c.open = true; c.shut = false; return st; }
  function lockNow(st, u) { const c = kid(st, u); c.open = false; c.shut = true; return st; }
  /* daily: island minutes a day; first: Den lessons to finish before the island opens (0 = always open) */
  function setRules(st, daily, first) { st.s.daily = num(daily, st.s.daily, 0, 600); st.s.first = num(first, st.s.first, 0, 10); return st; }
  function setOff(st, off) { st.s.off = !!off; return st; }

  /* PIN: only a salted hash is kept (a 4-digit PIN is a speed bump for children, not a lock for adults) */
  function hashPin(pin) {
    let h = 2166136261 >>> 0, s = 'chowdie-den|' + String(pin);
    for (let r = 0; r < 500; r++) { for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } s = h.toString(36) + '|' + pin; }
    return 'f1:' + h.toString(36);
  }
  const validPin = pin => /^\d{4,8}$/.test(String(pin));
  function setPin(st, pin) { if (!validPin(pin)) return false; st.s.pin = hashPin(pin); return true; }
  const checkPin = (st, pin) => !!st.s.pin && st.s.pin === hashPin(pin);

  /* the gentle notices: which one (300 or 60 seconds left) was crossed going from prev to next seconds left */
  function notice(prev, next) {
    for (const at of [60, 300]) if (prev > at && next <= at) return at;
    return null;
  }
  /* seconds a tick may count: never negative (clock went back), at most `max` (a sleeping device woke up) */
  const tickSecs = (ms, speed = 1, max = 5) => Math.max(0, Math.min(max, ms / 1000)) * speed;
  const clockText = secs => { const s = Math.max(0, Math.ceil(secs)); return Math.floor(s / 60) + ':' + pad(s % 60); };
  const minutesText = m => m + (m === 1 ? ' minute' : ' minutes');

  // ---- storage (a Storage-like object: getItem / setItem) ----
  function load(storage, now = new Date()) {
    let raw = null;
    try { raw = JSON.parse(storage.getItem(KEY)); } catch (e) { raw = null; }
    return roll(normalize(raw), dayOf(now));
  }
  function pushCloud(st) {
    try {
      const D = typeof window !== 'undefined' && window.DenStars;
      if (D && D.call) D.call({ op: 'put_state', key: 'islandTime', updatedAt: Date.now(), data: st }).catch(() => {});
    } catch (e) {}
  }
  async function syncCloud(storage, now = new Date()) {
    try {
      const D = typeof window !== 'undefined' && window.DenStars;
      if (!D || !D.call) return null;
      const r = await D.call({ op: 'get_state', key: 'islandTime' });
      if (!r || !r.ok || !r.blob || !r.blob.data) return null;
      const loc = load(storage, now), rem = roll(normalize(r.blob.data), dayOf(now));
      if (rem.day === loc.day) {
        for (const k of Object.keys(KIDS)) {
          const lc = loc.kids[k], rc = rem.kids[k];
          const merged = Array.from(new Set([...(lc.lessons || []), ...(rc.lessons || [])]));
          lc.lessons = merged;
          lc.used = Math.max(lc.used || 0, rc.used || 0);
          lc.extra = Math.max(lc.extra || 0, rc.extra || 0);
          if (rc.open) lc.open = true;
          if (rc.shut) lc.shut = true;
        }
        try { storage.setItem(KEY, JSON.stringify(loc)); } catch (e) {}
        return loc;
      }
      return loc;
    } catch (e) { return null; }
  }
  function save(storage, st) { try { storage.setItem(KEY, JSON.stringify(st)); pushCloud(st); return true; } catch (e) { return false; } }
  function update(storage, fn, now = new Date()) { const st = load(storage, now); const out = fn(st); save(storage, st); return out === undefined ? st : out; }

  const api = { BETA_OPEN, BETA_OFF_KEY, betaOpen, KEY, DEFAULTS, KIDS, kidOf, dayOf, isLesson, normalize, roll, noteLesson, status, setUsed, addMinutes, unlockToday, lockNow,
    setRules, setOff, hashPin, validPin, setPin, checkPin, notice, tickSecs, clockText, minutesText, load, save, update, syncCloud };
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.DenIslandTime = api;
})(typeof window !== 'undefined' ? window : typeof globalThis !== 'undefined' ? globalThis : null);
