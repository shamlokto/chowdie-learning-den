/* Family treats: Willis and Megan swap DenStars for time with the family (a trip to the park, baking with Mommy...).
   A parent edits the list (name, icon, star price) behind the island-time PIN. A child picks a treat they can afford on
   the Star Bank page and gets a treat ticket to show a parent; the ticket stays pending until a parent marks it done
   or cancels it (a cancel gives the stars back). Pure rules plus a thin storage wrapper (localStorage 'denTreats').
   The stars themselves move in stars.js (DenStars.spendTreat / refundTreat), as entries in the star log that sync to
   the family Sheet like any other, so the bank total is right on every device. The list and tickets live on this
   device. Guests (and Daddy and Mommy, who collect stars as testers) cannot buy treats. */
(function (root) {
  'use strict';
  const KEY = 'denTreats';
  const KIDS = { willis: 'Willis', megan: 'Megan' };
  const ICONS = ['🌳', '🧁', '🍝', '📖', '🎲', '🎨', '🧺', '🚗', '🍦', '🎬', '🚲', '⚽', '🧩', '🎤', '🏊', '⭐'];
  /* prices: a finished lesson gives about 10 to 20 stars (one per first-try question, plus a 3-star deck bonus), so a
     child who learns most days earns roughly 50 to 100 a week: a small treat every few days, a big one most weeks */
  const DEFAULT_LIST = [
    { id: 'story', name: 'An extra bedtime story', icon: '📖', price: 15 },
    { id: 'dinner', name: "Choose tonight's dinner", icon: '🍝', price: 25 },
    { id: 'park', name: 'A trip to the park', icon: '🌳', price: 30 },
    { id: 'boardgame', name: 'A board game with Daddy', icon: '🎲', price: 30 },
    { id: 'baking', name: 'Baking with Mommy', icon: '🧁', price: 40 },
    { id: 'craft', name: 'A craft afternoon', icon: '🎨', price: 40 },
    { id: 'picnic', name: 'A picnic', icon: '🧺', price: 50 },
    { id: 'outing', name: 'Choose the weekend outing', icon: '🚗', price: 80 },
  ];
  const MAX_TREATS = 16, MAX_PRICE = 500, KEEP_CLOSED = 40;
  const canBuy = u => Object.prototype.hasOwnProperty.call(KIDS, u);
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const int = v => (v === null || v === '' || !Number.isFinite(+v) ? NaN : Math.round(+v));

  /* a treat as a parent typed it: a name (1 to 40 letters), an icon from the set, a whole price of 1 to 500 stars */
  function cleanTreat(t) {
    if (!t || typeof t !== 'object') return null;
    const name = String(t.name || '').replace(/\s+/g, ' ').trim().slice(0, 40), price = int(t.price);
    if (!name || !(price >= 1 && price <= MAX_PRICE)) return null;
    return { id: typeof t.id === 'string' && /^[\w-]{1,24}$/.test(t.id) ? t.id : uid(), name, icon: ICONS.includes(t.icon) ? t.icon : '⭐', price };
  }
  function cleanTicket(k) {
    if (!k || typeof k !== 'object' || typeof k.id !== 'string' || !canBuy(k.kid)) return null;
    const t = cleanTreat(k); if (!t) return null;
    return { id: k.id, kid: k.kid, treat: typeof k.treat === 'string' ? k.treat : '', name: t.name, icon: t.icon, price: t.price,
      ts: +k.ts || 0, status: ['pending', 'done', 'cancelled'].includes(k.status) ? k.status : 'pending', closed: +k.closed || 0 };
  }
  function normalize(raw) {
    const r = raw && typeof raw === 'object' ? raw : {};
    const list = Array.isArray(r.list) ? r.list.map(cleanTreat).filter(Boolean).slice(0, MAX_TREATS) : DEFAULT_LIST.map(t => ({ ...t }));
    const seen = new Set();
    for (const t of list) { while (seen.has(t.id)) t.id = uid(); seen.add(t.id); }
    const tickets = Array.isArray(r.tickets) ? r.tickets.map(cleanTicket).filter(Boolean) : [];
    return { list, tickets };
  }
  /* the parent's edited list (bad rows are dropped); returns how many treats were kept */
  function setList(st, list) { st.list = normalize({ list }).list; return st.list.length; }
  const resetList = st => { st.list = DEFAULT_LIST.map(t => ({ ...t })); return st; };

  /* can child u buy treat t with this many stars? why: 'guest' | 'gone' | 'short' */
  function check(st, u, treatId, balance) {
    if (!canBuy(u)) return { ok: false, why: 'guest' };
    const t = st.list.find(x => x.id === treatId);
    if (!t) return { ok: false, why: 'gone' };
    const bal = Math.max(0, Math.floor(+balance || 0));
    if (bal < t.price) return { ok: false, why: 'short', need: t.price - bal, treat: t };
    return { ok: true, treat: t };
  }
  /* a new pending ticket (not yet stored: the caller spends the stars first, then calls addTicket) */
  function ticketFor(st, u, treatId, balance, now = Date.now()) {
    const c = check(st, u, treatId, balance);
    if (!c.ok) return c;
    const t = c.treat;
    return { ok: true, ticket: { id: 't' + uid(), kid: u, treat: t.id, name: t.name, icon: t.icon, price: t.price, ts: now, status: 'pending', closed: 0 } };
  }
  function addTicket(st, ticket) {
    st.tickets.push(ticket);
    // keep every pending ticket; keep only the most recent closed ones
    const closed = st.tickets.filter(k => k.status !== 'pending');
    if (closed.length > KEEP_CLOSED) { const drop = new Set(closed.slice(0, closed.length - KEEP_CLOSED).map(k => k.id)); st.tickets = st.tickets.filter(k => !drop.has(k.id)); }
    return ticket;
  }
  const pending = (st, u) => st.tickets.filter(k => k.status === 'pending' && (!u || k.kid === u));
  /* a parent closes a pending ticket: 'done' (the treat happened) or 'cancelled' (the caller refunds the stars). Only a
     pending ticket can close, so a ticket is never refunded twice. */
  function close(st, id, status, now = Date.now()) {
    const k = st.tickets.find(x => x.id === id);
    if (!k || k.status !== 'pending' || !['done', 'cancelled'].includes(status)) return null;
    k.status = status; k.closed = now;
    return k;
  }
  const markDone = (st, id, now) => close(st, id, 'done', now);
  const cancel = (st, id, now) => close(st, id, 'cancelled', now);
  /* the stars still left after spending (never below zero) */
  const after = (balance, price) => Math.max(0, Math.floor(+balance || 0) - price);
  const dateText = ts => new Date(ts).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

  // ---- storage (a Storage-like object) ----
  function load(storage) { let raw = null; try { raw = JSON.parse(storage.getItem(KEY)); } catch (e) { raw = null; } return normalize(raw); }
  function pushCloud(st) {
    try {
      const D = typeof window !== 'undefined' && window.DenStars;
      if (D && D.call) D.call({ op: 'put_state', key: 'treats', updatedAt: Date.now(), data: st }).catch(() => {});
    } catch (e) {}
  }
  async function syncCloud(storage) {
    try {
      const D = typeof window !== 'undefined' && window.DenStars;
      if (!D || !D.call) return null;
      const r = await D.call({ op: 'get_state', key: 'treats' });
      if (!r || !r.ok || !r.blob || !r.blob.data) return null;
      const loc = load(storage), rem = normalize(r.blob.data);
      const byId = new Map();
      loc.tickets.forEach(k => byId.set(k.id, k));
      rem.tickets.forEach(k => {
        const cur = byId.get(k.id);
        if (!cur || (cur.status === 'pending' && k.status !== 'pending')) byId.set(k.id, k);
      });
      const merged = { list: rem.list.length ? rem.list : loc.list, tickets: [...byId.values()] };
      try { storage.setItem(KEY, JSON.stringify(merged)); } catch (e) {}
      return merged;
    } catch (e) { return null; }
  }
  function save(storage, st) { try { storage.setItem(KEY, JSON.stringify(st)); pushCloud(st); return true; } catch (e) { return false; } }
  function update(storage, fn) { const st = load(storage); const out = fn(st); save(storage, st); return out === undefined ? st : out; }

  const api = { KEY, KIDS, ICONS, DEFAULT_LIST, MAX_TREATS, MAX_PRICE, canBuy, cleanTreat, normalize, setList, resetList, check, ticketFor,
    addTicket, pending, markDone, cancel, after, dateText, load, save, update, syncCloud };
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.DenTreats = api;
})(typeof window !== 'undefined' ? window : typeof globalThis !== 'undefined' ? globalThis : null);
