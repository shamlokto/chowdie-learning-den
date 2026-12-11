/* Den Island's two market panels: the trader (Flame buys blocks) and the village shop (Mommy sells blocks and plans).
   Self-contained: each panel builds its own DOM (#tradePanel, #shopPanel; styles in market.css) and takes callbacks, so the
   village can open it from a talk action. The panel logic lives in DOM-free state objects (makeTradeState, makeShopState) that
   the node tests drive; makeTrade and makeShop add the DOM on top of them.

   Both panels follow the same contract:
     open()  show the panel, starting clean          close()  hide it and throw away anything half done
     act(name, arg)  press a control by name (the e2e and the DOM buttons use the same path)     snapshot()  the state as plain data
   Money only moves when a sale or a right payment commits. Closing, cancelling, walking away or reloading mid-payment charges nothing. */
import {
  SELLABLE, moneyText, blockWords, spareOf, sellLine, sellSteps, sell, shopItems, itemLabel, priceOf, itemState, payQuestion, payCheck, payHint, buy, comingSoon,
} from './economy.js';
import { padNew, padPress, padEnter, padText, drawPiece } from './places/hawker.js';

const lvOf = level => (typeof level === 'function' ? level() : level);
const call = (o, name, ...a) => { try { if (o && typeof o[name] === 'function') o[name](...a); } catch (e) { /* a toast must never break a sale */ } };
const COUNT_STEP = 0.25;                       // seconds per step of the P1 running count
const KEEP = 'Keep these for your house.';
const MAX_PIECES = 12;
const PIECES = [5, 10, 20, 50, 100, 200, 500, 1000];
const sum = a => a.reduce((x, y) => x + y, 0);

/* ======================= the trader ======================= */
export function makeTradeState({ getSave, commit, level, hud, needsOf, onChange }) {
  if (typeof needsOf !== 'function') throw new Error('makeTrade needs a needsOf(save) function (pass allNeeds from sites.js)');
  const changed = kind => { if (onChange) onChange(kind); };
  const needs = save => needsOf(save);
  let isOpen = false, ns = {}, speed = 1, count = null, result = '';

  const fresh = () => {
    const save = getSave(), nd = needs(save);
    ns = {}; for (const t of SELLABLE) if (save.counts[t] > 0) ns[t] = spareOf(save, t, nd);
    count = null; result = '';
  };
  function finish(cents) { result = `You get ${moneyText(cents, lvOf(level))}.`; count = null; }
  function rows() {
    const save = getSave(), nd = needs(save), l = lvOf(level), out = [];
    for (const t of SELLABLE) {
      const have = save.counts[t];
      if (!(have > 0)) continue;
      const spare = spareOf(save, t, nd), n = Math.max(0, Math.min(have, ns[t] === undefined ? spare : ns[t]));
      out.push({ type: t, have, spare, n, line: n > 0 ? sellLine(l, t, n) : '', keep: spare === 0 ? KEEP : '',
        warn: n > spare ? 'Your house still needs some of these.' : '' });
    }
    return out;
  }
  return {
    open() { isOpen = true; fresh(); changed(); },
    close() { isOpen = false; count = null; result = ''; ns = {}; changed(); },
    /* advance the P1 count by dt seconds */
    tick(dt) {
      if (!count) return;
      count.t += dt;
      const per = COUNT_STEP / speed;
      while (count && count.shown < count.steps.length && count.t >= per) { count.t -= per; count.shown++; }
      if (count && count.shown >= count.steps.length) finish(count.cents);
      changed('tick');
    },
    act(name, arg) {
      if (name === 'open') return this.open();
      if (name === 'close') return this.close();
      if (name === 'speed') { speed = Number(arg) > 0 ? Number(arg) : 1; return; }
      if (!isOpen) return;
      if (name === 'plus' || name === 'minus') {
        const r = rows().find(x => x.type === arg);
        if (r) { ns[arg] = Math.max(0, Math.min(r.have, r.n + (name === 'plus' ? 1 : -1))); result = ''; count = null; changed(); }
        return;
      }
      if (name === 'sell') {
        const r = rows().find(x => x.type === arg);
        if (!r) return;
        const out = sell(getSave(), lvOf(level), arg, r.n);
        if (!out) return;
        commit(out.save);                                              // paid at once; the count below is only the show
        call(hud, 'burst');
        const steps = sellSteps(lvOf(level), arg, r.n);
        const after = getSave(); ns[arg] = Math.min(after.counts[arg], spareOf(after, arg, needs(after)));
        if (steps.length && speed !== Infinity) count = { steps, shown: 0, t: 0, cents: out.cents }; else finish(out.cents);
        if (count) result = '';
        changed();
      }
    },
    snapshot() {
      return { open: isOpen, rows: isOpen ? rows() : [], result, speed,
        count: count ? { steps: count.steps.slice(), shown: count.shown, text: count.shown ? count.steps[count.shown - 1] : '' } : null };
    },
  };
}

/* ======================= the shop ======================= */
export const HAVE = 'You have this.';
/* stall: 'mommy' (blocks, plans, picks) or 'fizz' (potions). onBought(item) runs after a purchase commits. */
export function makeShopState({ getSave, commit, level, hud, showHint, onChange, stall = 'mommy', onBought }) {
  const changed = () => { if (onChange) onChange(); };
  let isOpen = false, view = 'list', itemId = null, q = null, pile = [], pad = null, hint = null, note = '', last = '', openLevel = null;

  const reset = () => { view = 'list'; itemId = null; q = null; pile = []; pad = null; hint = null; note = ''; };
  const typed = () => (pad && pad.boxes[0] !== '' ? padText(pad, q) : '');
  const close = () => { isOpen = false; reset(); last = ''; changed(); };
  function wrong(r) {
    hint = payHint(q, r); note = '';
    if (showHint) call({ showHint }, 'showHint', hint, q, r);
  }
  function items() {
    const save = getSave(), l = lvOf(level);
    return shopItems(save, stall, l).map(it => {
      const price = priceOf(l, it), state = itemState(save, l, it), ok = state === 'ok';
      return { id: it.id, label: itemLabel(it), price: moneyText(price, l), cents: price, disabled: !ok, state,
        need: state === 'poor' ? `You need ${moneyText(price, l)}. You have ${moneyText(save.coins, l)}. Flame buys spare blocks.` : state === 'have' ? HAVE : '' };
    });
  }
  return {
    open() { reset(); last = ''; isOpen = true; openLevel = lvOf(level); changed(); },
    close,
    act(name, arg) {
      if (name === 'open') return this.open();
      if (name === 'close') return close();
      if (name === 'speed') return;
      if (!isOpen) return;
      if (lvOf(level) !== openLevel) return close();                 // a level switch closes the shop: nothing was charged
      if (name === 'buy') {
        if (view !== 'list') return;
        const it = items().find(i => i.id === arg);
        if (!it || it.disabled) return;
        itemId = arg; q = payQuestion(lvOf(level), arg); pile = []; pad = q.kind === 'change' ? padNew(q) : null; hint = null; note = ''; view = 'pay';
      } else if (name === 'piece' && view === 'pay' && q.kind === 'pay') {
        if (arg === 'back') pile = pile.slice(0, -1);
        else if (PIECES.includes(arg) && pile.length < MAX_PIECES) pile = [...pile, arg];
        hint = null; note = '';
      } else if (name === 'key' && view === 'pay' && q.kind === 'change') {
        pad = padPress(pad, q, String(arg)); hint = null; note = '';
      } else if (name === 'cancel') {
        reset();
      } else if (name === 'pay' && view === 'pay') {
        const r = q.kind === 'pay' ? pile.slice() : padEnter(pad, q).response;
        if (r === null) note = 'Type the change first.';
        else if (!payCheck(q, r)) wrong(r);
        else {
          const out = buy(getSave(), lvOf(level), itemId), label = (items().find(i => i.id === itemId) || {}).label;
          if (out) {
            const bought = itemId;
            commit(out); last = `You bought ${label}!`; call(hud, 'burst'); call(hud, 'toast', last);
            if (onBought) try { onBought(bought); } catch (e) { /* a story line must never break a sale */ }
          } else call(hud, 'toast', 'You cannot buy that now.');
          reset();
        }
      }
      changed();
    },
    snapshot() {
      const l = lvOf(level), save = getSave();
      return { open: isOpen, view, itemId, q, pile: pile.slice(), typed: typed(), counter: moneyText(sum(pile), 'p1'), hint, note, last,
        coins: moneyText(save.coins, l), items: isOpen ? items() : [], soon: stall === 'mommy' ? comingSoon(save) : [], stall };
    },
  };
}

/* ======================= DOM ======================= */
const SVGNS = 'http://www.w3.org/2000/svg';
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
const btn = (cls, text, act, arg) => {
  const b = el('button', 'mk-btn ' + cls, text); b.type = 'button'; b.dataset.act = act; if (arg !== undefined) b.dataset.arg = String(arg); return b;
};
function icon(iconFor, type) {
  const box = el('span', 'mk-icon'); const v = iconFor ? iconFor(type) : null;
  if (typeof v === 'string') { const i = new Image(); i.src = v; i.alt = ''; box.appendChild(i); }
  else if (v && v.nodeType) box.appendChild(v.cloneNode ? v.cloneNode(true) : v);
  else box.textContent = type[0].toUpperCase();
  return box;
}
function pictogram(kind) {                     // small flat pictures for the coming-soon sign: no words in the art
  const s = document.createElementNS(SVGNS, 'svg'); s.setAttribute('viewBox', '0 0 40 40'); s.setAttribute('class', 'mk-soon-pic'); s.setAttribute('aria-hidden', 'true');
  const P = {
    pickaxe: '<path d="M6 14 Q20 2 34 14" fill="none" stroke="#8fa0ae" stroke-width="5" stroke-linecap="round"/><path d="M20 8 L20 36" stroke="#8e5a2c" stroke-width="5" stroke-linecap="round"/>',
    sword: '<path d="M30 6 L12 24" stroke="#cfd8e0" stroke-width="6" stroke-linecap="round"/><path d="M9 21 L15 27 M11 29 L6 34" stroke="#8e5a2c" stroke-width="5" stroke-linecap="round"/>',
    staff: '<path d="M12 34 L26 14" stroke="#8e5a2c" stroke-width="5" stroke-linecap="round"/><circle cx="28" cy="11" r="6" fill="#b9a2e6" stroke="#6f55b0" stroke-width="2"/>',
    potion: '<path d="M16 6 H24 V14 L31 30 Q32 35 27 35 H13 Q8 35 9 30 L16 14 Z" fill="#86d097" stroke="#3f8f55" stroke-width="2.5" stroke-linejoin="round"/>',
  };
  s.innerHTML = P[kind] || ''; return s;
}
const houseSvg = () => { const s = document.createElementNS(SVGNS, 'svg'); s.setAttribute('viewBox', '0 0 40 40'); s.setAttribute('aria-hidden', 'true');
  s.innerHTML = '<path d="M4 20 L20 6 L36 20 Z" fill="#e87b7b" stroke="#b24848" stroke-width="2.5" stroke-linejoin="round"/><rect x="9" y="20" width="22" height="15" fill="#fff0c9" stroke="#c98b4c" stroke-width="2.5"/><rect x="17" y="26" width="6" height="9" fill="#8e5a2c"/>'; return s; };
const pieceCanvas = (d, w = 72, h = 48, s = 30) => {
  const c = el('canvas', 'mk-piece'); c.width = w * 2; c.height = h * 2; c.style.width = w + 'px'; c.style.height = h + 'px';
  const g = c.getContext('2d'); if (g) { g.scale(2, 2); drawPiece(g, d, w / 2, h / 2, s); }
  return c;
};

function panel(id, root, onAct) {
  const p = el('div', 'mk-panel'); p.id = id; p.hidden = true; p.setAttribute('role', 'dialog');
  p.addEventListener('click', ev => { const b = ev.target.closest('button[data-act]'); if (b && !b.disabled) onAct(b.dataset.act, b.dataset.arg !== undefined && /^\d+$/.test(b.dataset.arg) ? Number(b.dataset.arg) : b.dataset.arg); });
  (root || document.body).appendChild(p);
  return p;
}
const reducedMotion = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const head = (title, closeAct = 'close') => { const h = el('div', 'mk-head'); h.appendChild(el('h2', 'mk-title', title)); h.appendChild(btn('mk-x', '×', closeAct)); h.lastChild.setAttribute('aria-label', 'Close'); return h; };

/* makeTrade({ hud, getSave, commit, level, iconFor, needsOf?, root? }) -> { open, close, act, snapshot, el }
   hud: optional { toast(text), burst() }. getSave() -> the current Save. commit(save) stores a new one (state.commit).
   level: 'p1' | 'p3', or a function returning it. iconFor(type) -> an image URL or a DOM node for the block's picture. */
export function makeTrade({ hud, getSave, commit, level, iconFor, needsOf, root }) {
  if (typeof needsOf !== 'function') throw new Error('makeTrade needs a needsOf(save) function (pass allNeeds from sites.js)');
  let timer = null, st = null;
  const p = panel('tradePanel', root, (a, arg) => st.act(a, arg));
  const render = kind => {
    const s = st.snapshot(), l = lvOf(level);
    if (kind === 'tick' && s.open) {          // the count only changes the result line: keep every button as the same DOM node
      const r = p.querySelector('.mk-result'); if (r) r.textContent = s.result || (s.count ? s.count.text : '');
      if (!s.count && timer) { clearInterval(timer); timer = null; }
      return;
    }
    p.hidden = !s.open;
    if (!s.open) { if (timer) { clearInterval(timer); timer = null; } return; }
    p.replaceChildren(head('Flame buys blocks'));
    if (!s.rows.length) p.appendChild(el('p', 'mk-say', 'You have no blocks to sell yet.'));
    for (const r of s.rows) {
      const row = el('div', 'mk-row'); row.dataset.type = r.type;
      row.appendChild(icon(iconFor, r.type));
      const mid = el('div', 'mk-mid');
      mid.appendChild(el('div', 'mk-have', `You have ${r.have} (${r.spare} spare)`));
      const step = el('div', 'mk-step');
      step.appendChild(btn('mk-sq', '−', 'minus', r.type)); step.appendChild(el('span', 'mk-n', String(r.n))); step.appendChild(btn('mk-sq', '+', 'plus', r.type));
      mid.appendChild(step);
      const note = r.n > 0 ? r.line : r.keep;
      if (note) mid.appendChild(el('div', 'mk-line', note));
      if (r.warn && r.n > 0) mid.appendChild(el('div', 'mk-warn', r.warn));
      row.appendChild(mid);
      const sellBtn = btn('mk-go', 'Sell', 'sell', r.type); sellBtn.disabled = r.n < 1; row.appendChild(sellBtn);
      p.appendChild(row);
    }
    const out = el('div', 'mk-result'); out.setAttribute('aria-live', 'polite');
    out.textContent = s.result || (s.count ? s.count.text : '');
    p.appendChild(out);
    p.appendChild(btn('mk-done', 'Done', 'close'));
    if (s.count && !timer) timer = setInterval(() => st.tick(0.05), 50);
    if (!s.count && timer) { clearInterval(timer); timer = null; }
  };
  st = makeTradeState({ getSave, commit, level, hud, needsOf, onChange: render });
  if (reducedMotion()) st.act('speed', Infinity);
  return { open: () => st.open(), close: () => st.close(), act: (n, a) => st.act(n, a), snapshot: () => st.snapshot(), tick: dt => st.tick(dt), el: p };
}

/* makeShop({ hud, getSave, commit, level, showHint, root? }) -> { open, close, act, snapshot, el }
   showHint({ lines, picture }): the game's hint dialog. Without it the hint is drawn inside the panel.
   act: 'open', 'buy' (item id), 'piece' (5..1000 or 'back'), 'key' ('0'..'9' or 'back'), 'pay', 'cancel', 'close', 'speed' (ignored). */
export function makeShop({ hud, getSave, commit, level, showHint, root, stall = 'mommy', itemIcon, onBought }) {
  let st = null;
  const who = stall === 'fizz' ? 'Fizz' : stall === 'dash' ? 'Immortal Dash' : 'Mommy';
  const title = stall === 'fizz' ? "Fizz's potions" : stall === 'dash' ? 'Magic staffs' : "Mommy's shop";
  const p = panel(stall === 'mommy' ? 'shopPanel' : stall + 'Panel', root, (a, arg) => st.act(a, arg));
  const render = () => {
    const s = st.snapshot(), l = lvOf(level);
    p.hidden = !s.open;
    if (!s.open) return;
    p.dataset.view = s.view;
    p.replaceChildren(head(s.view === 'pay' ? `Pay ${who}` : title, s.view === 'pay' ? 'cancel' : 'close'));
    if (s.view === 'list') {
      p.appendChild(el('div', 'mk-purse', `You have ${s.coins}`));
      for (const it of [...s.items.filter(i => i.state !== 'have'), ...s.items.filter(i => i.state === 'have')]) {   // owned things go last
        const row = el('div', 'mk-row mk-item' + (it.disabled ? ' off' : '') + (it.state === 'have' ? ' have' : '')); row.dataset.id = it.id;
        const pic = el('span', 'mk-icon'); const t = it.id === 'plan-tall' ? houseSvg() : null, url = !t && itemIcon ? itemIcon(it.id) : null;
        if (t) pic.appendChild(t);
        else if (url) { const i = new Image(); i.src = url; i.alt = ''; pic.appendChild(i); }
        else pic.textContent = it.label.replace(/^\d+ /, '')[0].toUpperCase();
        row.appendChild(pic);
        const mid = el('div', 'mk-mid'); mid.appendChild(el('div', 'mk-have', it.label)); mid.appendChild(el('div', 'mk-price', it.price));
        if (it.need) mid.appendChild(el('div', it.state === 'have' ? 'mk-line' : 'mk-warn', it.need));
        row.appendChild(mid);
        if (it.state !== 'have') { const b = btn('mk-go', 'Buy', 'buy', it.id); b.disabled = it.disabled; row.appendChild(b); }
        p.appendChild(row);
      }
      if (s.soon.length) {
        const sign = el('div', 'mk-soon'); const pics = el('div', 'mk-soon-pics');
        for (const k of s.soon) pics.appendChild(pictogram(k));
        sign.appendChild(pics); sign.appendChild(el('div', 'mk-soon-t', 'Coming soon')); p.appendChild(sign);
      }
      p.appendChild(btn('mk-done', 'Done', 'close'));
      if (s.last) p.insertBefore(el('div', 'mk-result', s.last), p.children[1]);
    } else {
      p.appendChild(el('p', 'mk-say', s.q.prompt));
      if (s.q.kind === 'pay') {
        p.appendChild(el('div', 'mk-counter', `On the counter: ${s.counter}`));
        const pileBox = el('div', 'mk-pile'); for (const d of s.pile) pileBox.appendChild(pieceCanvas(d, 44, 30, 18)); p.appendChild(pileBox);
        const grid = el('div', 'mk-pieces');
        for (const d of [5, 10, 20, 50, 100, 200, 500, 1000]) { const b = btn('mk-piecebtn', '', 'piece', d); b.setAttribute('aria-label', moneyText(d, 'p1')); b.appendChild(pieceCanvas(d)); grid.appendChild(b); }
        p.appendChild(grid);
      } else {
        p.appendChild(el('div', 'mk-typed', s.typed || '$0.00'));
        const pad = el('div', 'mk-pad');
        for (const k of ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'back', '0']) pad.appendChild(btn('mk-key', k === 'back' ? '⌫' : k, 'key', k));
        pad.lastChild.previousSibling.setAttribute('aria-label', 'Take back');
        p.appendChild(pad);
      }
      if (s.note) p.appendChild(el('div', 'mk-warn', s.note));
      if (s.hint && !showHint) p.appendChild(el('div', 'mk-hint', s.hint.lines.join(' ')));
      const bar = el('div', 'mk-bar');
      if (s.q.kind === 'pay') bar.appendChild(btn('mk-ghost', 'Take back', 'piece', 'back'));
      bar.appendChild(btn('mk-go', 'Pay', 'pay')); bar.appendChild(btn('mk-ghost', 'Cancel', 'cancel'));
      p.appendChild(bar);
    }
  };
  st = makeShopState({ getSave, commit, level, hud, showHint, onChange: render, stall, onBought });
  return { open: () => st.open(), close: () => st.close(), act: (n, a) => st.act(n, a), snapshot: () => st.snapshot(), el: p };
}
