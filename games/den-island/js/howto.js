/* Den Island how-to help (browser half): the "?" button's help book, the first-time "how to" cards and the gentle pointers
   (a pulse on a button, or one bouncing arrow over a thing in the world). The rules are in howto-rules.js.
   DOM overlays only, plus at most one pointer mesh, made the first time it is needed. */
import { pagesFor, cardFor, dueCards, nextCard, markCard, seenCard, helpKey } from './howto-rules.js';

const $ = id => document.getElementById(id);
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const SPEAKER = '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M5 12h6l7-6v20l-7-6H5z" fill="#ffcf3a" stroke="#8e5a2c" stroke-width="2" stroke-linejoin="round"/><path d="M22 11q4 5 0 10M25 8q7 8 0 16" fill="none" stroke="#22b8b0" stroke-width="2.6" stroke-linecap="round"/></svg>';
const STICK = '<svg viewBox="0 0 32 32"><circle cx="16" cy="16" r="14" fill="#cfe9f7" stroke="#fff" stroke-width="2.5"/><circle cx="19" cy="12" r="7" fill="#ffd56a" stroke="#fff" stroke-width="2"/></svg>';
const ARROW_L = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M10.5 2 4 8l6.5 6z"/></svg>', ARROW_R = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5.5 2 12 8l-6.5 6z"/></svg>';
const DOTS = { fire: '#ff8a3d', ice: '#8fd8ff', earth: '#9a6a3a', bounce: '#ff6fa8' };
const BUSY = '#storybook:not([hidden]), #chapterCard:not([hidden]), #objCard:not([hidden]), #talk:not([hidden]), .spell:not([hidden]), .mk-panel:not([hidden]), #scene:not([hidden]), .level:not([hidden]), #bigMap:not([hidden]), #hint:not([hidden]), .question-bar:not([hidden])';

export function createHowto(ctx) {
  const { THREE, scene, touch, voice, getSave, commit, iconFor, itemIcon, reduceMotion, view, busy, onOpen, onClose } = ctx;
  const save = () => getSave();
  const off = !!window.__denHowtoOff;   // the browser check turns the cards off for the sections that are not about them

  /* ---------- icons: an emoji, or a copy of a real button's picture, a block, a tool, a crew picture, coloured dots ---------- */
  function icon(tok) {
    const t = String(tok || ''), i = t.indexOf(':'), kind = i > 0 ? t.slice(0, i) : '', arg = i > 0 ? t.slice(i + 1) : t;
    const box = el('span', 'hw-ico'); box.setAttribute('aria-hidden', 'true');
    const img = src => { const m = new Image(); m.alt = ''; m.src = src; box.appendChild(m); };
    if (kind === 'btn') {
      box.classList.add('btn');
      if (arg === 'stick') { box.classList.remove('btn'); box.innerHTML = STICK; return box; }
      if (arg === 'miniMap') { box.classList.add('emoji'); box.classList.remove('btn'); box.textContent = '🗺️'; return box; }
      if (arg === 'deepUp') box.classList.add('up');
      const svg = $(arg) && $(arg).querySelector('svg');
      if (svg) { const c = svg.cloneNode(true); c.removeAttribute('class'); c.querySelectorAll('.mute').forEach(n => n.remove()); box.appendChild(c); }
      else { box.classList.remove('btn'); box.classList.add('emoji'); box.textContent = arg === 'deepUp' ? '⬆️' : '🔘'; }
      return box;
    }
    if (kind === 'block') { box.classList.add('block'); try { img(iconFor(arg)); } catch (e) { box.textContent = '🧱'; } return box; }
    if (kind === 'item') { box.classList.add('item'); const u = itemIcon(arg); if (u) img(u); else box.textContent = '⛏️'; return box; }
    if (kind === 'img') { box.classList.add('crew'); img(`../../img/crew/${arg === 'hero' ? (save().hero === 'flamecharge' ? 'flamecharge' : 'wala') : arg === 'otter' ? 'chowdie' : arg}.webp`); return box; }
    if (kind === 'dots') { box.classList.add('hw-dots'); for (const c of arg.split(',')) { const d = el('i'); d.style.background = DOTS[c] || c; box.appendChild(d); } if (arg === 'bounce') box.appendChild(el('i')).style.background = DOTS.bounce; return box; }
    box.classList.add('emoji'); box.textContent = t; return box;
  }

  /* ---------- the help book ---------- */
  const btn = $('howBtn');
  const book = el('div', 'howbook'); book.id = 'howBook'; book.hidden = true;
  book.setAttribute('role', 'dialog'); book.setAttribute('aria-modal', 'true'); book.setAttribute('aria-labelledby', 'howTitle');
  const card = el('div', 'hb-card'); book.appendChild(card);
  const top = el('div', 'hb-top'), title = el('h2', 'hb-title'); title.id = 'howTitle';
  const sayBtn = el('button', 'hw-say', SPEAKER); sayBtn.type = 'button'; sayBtn.setAttribute('aria-label', 'Read it to me');
  const closeBtn = el('button', 'hb-x', '&times;'); closeBtn.type = 'button'; closeBtn.setAttribute('aria-label', 'Close');
  top.append(title, sayBtn, closeBtn);
  const body = el('div', 'hb-body');
  const foot = el('div', 'hb-foot');
  const prevBtn = el('button', 'hb-nav hb-prev', ARROW_L); prevBtn.type = 'button'; prevBtn.setAttribute('aria-label', 'Back a page');
  const allBtn = el('button', 'hb-nav hb-all', '<span aria-hidden="true">📚</span><span>All</span>'); allBtn.type = 'button'; allBtn.setAttribute('aria-label', 'All pages');
  const count = el('span', 'hb-count');
  const nextBtn = el('button', 'hb-nav hb-next', ARROW_R); nextBtn.type = 'button'; nextBtn.setAttribute('aria-label', 'Next page');
  foot.append(prevBtn, allBtn, count, nextBtn);
  card.append(top, body, foot);
  document.body.appendChild(book);

  let pages = [], at = null, lastFocus = null;   // at: a page id, or null for the list of all pages
  const openPages = () => pages.filter(p => p.open);
  function paint() {
    pages = pagesFor(save(), touch);
    body.replaceChildren(); body.scrollTop = 0;
    const p = at && pages.find(x => x.id === at);
    if (!p) {
      title.textContent = 'How to play'; sayBtn.hidden = true; foot.hidden = true;
      const grid = el('div', 'hb-grid');
      for (const q of pages) {
        const t = el('button', 'hb-tile' + (q.open ? '' : ' locked')); t.type = 'button'; t.dataset.page = q.id;
        t.setAttribute('aria-label', q.open ? q.title : `${q.title}: coming later`);
        t.append(icon(q.pic[0]), el('b', '', '')); t.querySelector('b').textContent = q.title;
        if (!q.open) t.appendChild(el('span', 'hb-lock', '🔒'));
        if (q.kind) t.classList.add('story-tile');   // remake b: the story pages come first in the grid
        t.addEventListener('click', () => show(q.id));
        grid.appendChild(t);
      }
      body.appendChild(grid);
      return;
    }
    title.textContent = p.title; sayBtn.hidden = !p.open; foot.hidden = false;
    const wrap = el('div', 'hb-page' + (p.open ? '' : ' locked')); wrap.dataset.page = p.id;
    const pic = el('div', 'hb-pic'); p.pic.forEach(tok => pic.appendChild(icon(tok))); wrap.appendChild(pic);
    if (p.open) {
      const ul = el('ol', 'hb-steps');
      for (const s of p.steps) { const li = el('li'); const tx = el('span'); tx.textContent = s.text; li.append(icon(s.icon), tx); ul.appendChild(li); }
      wrap.appendChild(ul);
      if (p.kind && story) wrap.appendChild(storyBody(p.kind));   // remake b: the scenes to replay, the gems won
    } else {
      const lk = el('p', 'hb-locked', '<span aria-hidden="true">🔒</span>'); lk.append('Coming later! ', p.lockedSay); wrap.appendChild(lk);
    }
    body.appendChild(wrap);
    const list = openPages(), i = list.findIndex(x => x.id === p.id), k = pages.indexOf(p);
    prevBtn.disabled = !openFrom(k, -1); nextBtn.disabled = !openFrom(k, 1);
    count.textContent = i >= 0 ? `${i + 1} / ${list.length}` : '';
  }
  function show(id) { voice.stop(); at = id; paint(); }
  /* ---------- remake b: "Story so far" (replay a scene) and "Chapters" (gems won); hooks from the saga block in main.js ---------- */
  let story = null;
  function storyBody(kind) {
    if (kind === 'story') {
      const box = el('div', 'hb-story'), list = story.list();
      if (!list.length) box.appendChild(el('p', '', 'Your story starts soon!'));
      for (const sc of list) {
        const b = el('button'); b.type = 'button'; b.dataset.scene = sc.id; b.textContent = sc.title;
        b.addEventListener('click', () => { closeBook(); story.replay(sc.id); });
        box.appendChild(b);
      }
      return box;
    }
    const ol = el('ol', 'hb-chapters');
    for (const c of story.chapters()) {
      const li = el('li', (c.now ? 'now' : '') + (c.open ? '' : ' locked'));
      const g = el('span', 'g', c.gemSvg || ''); const tx = el('span'); tx.textContent = c.title;
      li.append(g, tx);
      if (c.won) li.appendChild(el('em', '', 'Done!')); else if (c.now) li.appendChild(el('em', '', 'Now'));
      ol.appendChild(li);
    }
    return ol;
  }
  /* the next open page that way (from a locked page too); locked pages are only in the list of all pages */
  const openFrom = (i0, d) => { for (let i = i0 + d; i >= 0 && i < pages.length; i += d) if (pages[i].open) return pages[i]; return null; };
  function flip(d) {
    const n = openFrom(pages.findIndex(x => x.id === at), d < 0 ? -1 : 1);
    if (at && n) show(n.id);
    return at;
  }
  function openBook(id = null) {
    if (!book.hidden) { show(id); return true; }
    if (busy()) return false;
    hideCard(true);
    lastFocus = document.activeElement;
    at = id; book.hidden = false; paint();
    if (onOpen) onOpen();
    did('book');
    if (!seenCard(save(), 'book')) commit(markCard(save(), 'book'));
    closeBtn.focus();
    return true;
  }
  function closeBook() {
    if (book.hidden) return false;
    voice.stop(); book.hidden = true;
    if (onClose) onClose();
    if (lastFocus && lastFocus.focus) lastFocus.focus();
    return true;
  }
  btn.addEventListener('click', () => (book.hidden ? openBook() : closeBook()));
  closeBtn.addEventListener('click', closeBook);
  book.addEventListener('click', e => { if (e.target === book) closeBook(); });
  prevBtn.addEventListener('click', () => flip(-1));
  nextBtn.addEventListener('click', () => flip(1));
  allBtn.addEventListener('click', () => show(null));
  sayBtn.addEventListener('click', () => { if (at) voice.sayHelp(helpKey('page', at, touch)); });
  addEventListener('keydown', e => {
    if (book.hidden) return;
    if (e.key === 'Escape') { e.stopPropagation(); closeBook(); }
    else if (e.key === 'ArrowRight' && at) flip(1);
    else if (e.key === 'ArrowLeft' && at) flip(-1);
  }, true);

  /* ---------- labels on buttons the other parts of the game make ---------- */
  const mini = $('miniMap');
  if (mini && !mini.querySelector('.lbl')) { const l = el('span', 'lbl'); l.textContent = 'Map'; l.setAttribute('aria-hidden', 'true'); mini.appendChild(l); }

  /* ---------- first-time cards ---------- */
  const cardEl = el('div', 'howcard'); cardEl.id = 'howCard'; cardEl.hidden = true;
  cardEl.setAttribute('role', 'dialog'); cardEl.setAttribute('aria-live', 'polite'); cardEl.setAttribute('aria-labelledby', 'howCardSay');
  const cPic = el('div', 'hc-pic'), cSay = el('p', 'hc-lines'); cSay.id = 'howCardSay';
  const cActs = el('div', 'hc-acts');
  const cSpeak = el('button', 'hw-say', SPEAKER); cSpeak.type = 'button'; cSpeak.setAttribute('aria-label', 'Read it to me');
  const cOk = el('button', 'hc-ok', 'OK'); cOk.type = 'button';
  cActs.append(cSpeak, cOk); cardEl.append(cPic, cSay, cActs);
  document.body.appendChild(cardEl);
  let current = null, shownLog = [], shownAt = null;
  function showCard(id) {
    const c = cardFor(id, touch); if (!c) return;
    current = c; shownLog.push(id); shownAt = lastView ? { x: lastView.x, z: lastView.z } : null;
    cPic.replaceChildren(icon(c.icon)); cPic.firstChild.style.fontSize = '60px';
    cSay.replaceChildren(...c.lines.map(l => { const s = el('span'); s.textContent = l; return s; }));
    cardEl.hidden = false;
    commit(markCard(save(), id));   // once per save: remembered as soon as it shows
    if (c.pointer && c.done !== 'ok') pointers.set(c.pointer, c.done);
  }
  function hideCard(dismiss) {
    if (!current) return;
    cardEl.hidden = true; voice.stop();
    if (dismiss) { if (current.pointer && current.done === 'ok') pointers.delete(current.pointer); current = null; }
  }
  cOk.addEventListener('click', () => hideCard(true));
  cSpeak.addEventListener('click', () => { if (current) voice.sayHelp(helpKey('card', current.id, touch)); });

  /* ---------- pointers: a pulse on a button, or one arrow over a thing in the world, until the child has done it ---------- */
  const pointers = new Map();   // pointer -> the event that ends it
  let pulsed = [];
  function did(ev) { for (const [p, d] of [...pointers]) if (d === ev) pointers.delete(p); if (current && current.done === ev) hideCard(true); }   // done it: the card goes too
  let arrow = null;
  function arrowMesh() {
    if (arrow) return arrow;
    const m = new THREE.MeshBasicMaterial({ color: 0xffcf3a, depthTest: false, transparent: true });
    arrow = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.8, 4), m);
    arrow.rotation.x = Math.PI; arrow.renderOrder = 999; arrow.visible = false; scene.add(arrow);
    return arrow;
  }

  /* ---------- the loop ---------- */
  let t = 0, tick = 0, wasDown = false, lastView = null;
  function isBusy() { return !book.hidden || busy() || !!document.querySelector(BUSY); }
  function update(dt) {
    t += dt; tick -= dt;
    if (tick <= 0) {
      tick = 0.25;
      const now = view(); lastView = now;
      if (wasDown !== now.underground) document.body.classList.toggle('underground', now.underground);   // the corner map steps aside for the Up button
      if (wasDown && !now.underground) did('up');
      wasDown = now.underground;
      if (now.high) did('lift');
      const b = isBusy();
      if (current && current.id === 'start' && shownAt && Math.hypot(now.x - shownAt.x, now.z - shownAt.z) > 6) hideCard(true);   // walked off: they have got it
      if (current) {
        if (b && !cardEl.hidden) cardEl.hidden = true;
        else if (!b && cardEl.hidden) cardEl.hidden = false;
      } else if (!off && t > 1.2) {
        const id = nextCard(dueCards({ save: save(), x: now.x, z: now.z, robot: now.robot ? now.robot.d : null, underground: now.underground, building: now.building }), b);
        if (id) showCard(id);
      }
      /* the button pulses */
      const want = [...pointers.keys()].filter(p => p[0] === '#').map(p => $(p.slice(1))).filter(Boolean);
      if (current && current.pointer && current.pointer[0] === '#' && !cardEl.hidden) { const e = $(current.pointer.slice(1)); if (e && !want.includes(e)) want.push(e); }
      for (const e of pulsed) if (!want.includes(e)) e.classList.remove('howto-pulse');
      for (const e of want) e.classList.add('howto-pulse');
      pulsed = want;
    }
    /* the world arrow (every frame while it shows: it bobs and follows a moving robot) */
    const w = lastView, target = w && (pointers.has('robot') && w.robot && w.robot.d < 20 ? w.robot : pointers.has('lift') && w.lift && w.lift.d < 24 ? w.lift : null);
    if (target || arrow) {
      const a = arrowMesh();
      a.visible = !!target && !isBusyCached();
      if (a.visible) { a.position.set(target.x, target.y + 3.1 + (reduceMotion ? 0 : Math.abs(Math.sin(t * 3)) * 0.45), target.z); a.rotation.y += reduceMotion ? 0 : dt * 2; }
    }
  }
  let busyCache = false, busyT = 0;
  function isBusyCached() { if (t - busyT > 0.25) { busyT = t; busyCache = isBusy(); } return busyCache; }

  return {
    update, did, openBook, closeBook, flip,
    setStory(hooks) { story = hooks; },   // remake b: { list() -> [{ id, title }], replay(id), chapters() -> [{ title, won, now, open, gemSvg }] }
    get open() { return !book.hidden; },
    snapshot() {
      return { book: !book.hidden, page: book.hidden ? null : at, pages: pages.map(p => ({ id: p.id, open: p.open })), card: current && !cardEl.hidden ? current.id : null,
        cardWaiting: current ? current.id : null, shown: shownLog.slice(), seen: save().howto.seen.slice(), pointers: [...pointers.keys()], arrow: !!(arrow && arrow.visible),
        pulsing: pulsed.map(e => e.id), off };
    },
    act(name, arg) {
      if (name === 'open') return openBook(arg || null);
      if (name === 'close') return closeBook();
      if (name === 'flip') return flip(arg);
      if (name === 'ok') { hideCard(true); return true; }
      if (name === 'did') { did(arg); return [...pointers.keys()]; }
      return null;
    },
  };
}
