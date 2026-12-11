/* Island life's panels: one panel (#lifePanel, styled like the market panels in market.css) that shows a view, and the sticker
   book button. A view is plain data: { title, say?, tabs?: [{ id, label, on }], rows: [{ pic?, name, line?, note?, fresh?,
   buttons: [{ label, act, arg?, disabled? }] }], result?, done? }. Buttons call onAct(act, arg). */
const SVGNS = 'http://www.w3.org/2000/svg';
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };

/* small flat pictures (no words): a fish, a crop, a pet, a robot, a fossil; a grey shape for one not found yet */
export function picSvg(pic, found = true) {
  const s = document.createElementNS(SVGNS, 'svg'); s.setAttribute('viewBox', '0 0 40 40'); s.setAttribute('aria-hidden', 'true');
  const c = found ? pic.color : '#c9bfae', d = found ? pic.color2 : '#a89c88';
  const P = {
    fish: `<path d="M6 20q10-12 22-2l7-6v16l-7-6q-12 10-22-2z" fill="${c}" stroke="#3b2414" stroke-width="2" stroke-linejoin="round"/><path d="M16 14q3 6 0 12" fill="none" stroke="${d}" stroke-width="3"/><circle cx="11" cy="18" r="2" fill="#2b1a10"/>`,
    crop: `<path d="M20 22c-6-8-2-16 0-18 2 2 6 10 0 18z" fill="${d}"/><circle cx="20" cy="27" r="9" fill="${c}" stroke="#3b2414" stroke-width="2"/>`,
    pet: `<circle cx="20" cy="22" r="12" fill="${c}" stroke="#3b2414" stroke-width="2"/><circle cx="11" cy="11" r="4" fill="${d}"/><circle cx="29" cy="11" r="4" fill="${d}"/><circle cx="16" cy="20" r="2" fill="#2b1a10"/><circle cx="24" cy="20" r="2" fill="#2b1a10"/><path d="M17 26q3 2 6 0" fill="none" stroke="#2b1a10" stroke-width="1.8" stroke-linecap="round"/>`,
    robot: `<rect x="9" y="12" width="22" height="20" rx="4" fill="${c}" stroke="#3b2414" stroke-width="2"/><rect x="14" y="18" width="4" height="4" fill="${d}"/><rect x="22" y="18" width="4" height="4" fill="${d}"/><path d="M20 12V6" stroke="#3b2414" stroke-width="2"/><circle cx="20" cy="5" r="2.5" fill="${d}"/>`,
    fossil: `<path d="M20 6a14 14 0 1 1-1 0" fill="${c}" stroke="#3b2414" stroke-width="2"/><path d="M20 20m-8 0a8 8 0 1 0 8-8a5 5 0 1 0 5 5" fill="none" stroke="${d}" stroke-width="2.5"/>`,
  };
  s.innerHTML = P[pic.shape] || P.crop;
  if (!found) s.style.opacity = '0.55';
  return s;
}

const CSS = `
.life-book-btn { right: calc(max(12px, env(safe-area-inset-right)) + 62px); top: calc(max(12px, env(safe-area-inset-top)) + 64px); }
@media (max-width: 600px) { .life-book-btn { right: max(12px, env(safe-area-inset-right)); top: calc(max(12px, env(safe-area-inset-top)) + 128px); } }   /* phones: the objective banner has the second row */
.life-book-btn .life-dot { position: absolute; top: -6px; right: -6px; min-width: 20px; height: 20px; padding: 0 4px; border-radius: 999px; background: #e6494f; color: #fff; font: 900 13px/20px system-ui, sans-serif; text-align: center; }
.life-book-btn .life-dot[hidden] { display: none; }
#lifePanel .life-tabs { display: flex; flex-wrap: wrap; gap: 6px; margin: 2px 0 6px; }
#lifePanel .life-tab { min-height: 44px; padding: 0 12px; border-radius: 12px; font-size: 16px; background: #fffdf6; }
#lifePanel .life-tab.on { background: var(--sun, #ffcf3a); }
#lifePanel .life-btns { display: flex; gap: 6px; flex: none; }
#lifePanel .life-new { display: inline-block; margin-left: 6px; padding: 0 6px; border-radius: 8px; background: #e6494f; color: #fff; font-size: 12px; vertical-align: middle; }
#lifePanel .mk-row.off .mk-have { opacity: .6; }
@media (max-width: 600px) { #lifePanel { top: calc(max(12px, env(safe-area-inset-top)) + 106px); max-height: calc(100dvh - max(12px, env(safe-area-inset-top)) - 106px - max(10px, env(safe-area-inset-bottom)) - 84px - 120px - 12px); } }
`;
let styled = false;
function style() { if (styled) return; styled = true; const s = document.createElement('style'); s.textContent = CSS; document.head.appendChild(s); }

export function makeLifePanel({ root, onAct }) {
  style();
  const p = el('div', 'mk-panel'); p.id = 'lifePanel'; p.hidden = true; p.setAttribute('role', 'dialog'); p.setAttribute('aria-labelledby', 'lifePanelTitle');
  p.addEventListener('click', ev => { const b = ev.target.closest('button[data-act]'); if (b && !b.disabled) onAct(b.dataset.act, b.dataset.arg); });
  (root || document.body).appendChild(p);
  const btn = (cls, text, act, arg) => { const b = el('button', 'mk-btn ' + cls, text); b.type = 'button'; b.dataset.act = act; if (arg !== undefined && arg !== null) b.dataset.arg = String(arg); return b; };
  function render(v) {
    p.hidden = !v;
    if (!v) { p.replaceChildren(); return; }
    const h = el('div', 'mk-head'); const t = el('h2', 'mk-title', v.title); t.id = 'lifePanelTitle'; h.appendChild(t);
    const x = btn('mk-x', '×', 'close'); x.setAttribute('aria-label', 'Close'); h.appendChild(x);
    p.replaceChildren(h);
    if (v.tabs) { const tb = el('div', 'life-tabs'); for (const tab of v.tabs) { const b = btn('life-tab' + (tab.on ? ' on' : ''), tab.label, 'tab', tab.id); b.setAttribute('aria-pressed', String(!!tab.on)); tb.appendChild(b); } p.appendChild(tb); }
    if (v.say) p.appendChild(el('p', 'mk-say', v.say));
    for (const r of v.rows || []) {
      const row = el('div', 'mk-row' + (r.off ? ' off' : '')); if (r.id) row.dataset.id = r.id;
      if (r.pic) { const ic = el('span', 'mk-icon'); ic.appendChild(picSvg(r.pic, !r.off)); row.appendChild(ic); }
      const mid = el('div', 'mk-mid'); const nm = el('div', 'mk-have', r.name); if (r.fresh) nm.appendChild(el('span', 'life-new', 'New!')); mid.appendChild(nm);
      if (r.line) mid.appendChild(el('div', 'mk-price', r.line));
      if (r.note) mid.appendChild(el('div', 'mk-line', r.note));
      row.appendChild(mid);
      if (r.buttons && r.buttons.length) { const bs = el('div', 'life-btns'); for (const b of r.buttons) { const e = btn(b.ghost ? 'mk-ghost' : 'mk-go', b.label, b.act, b.arg); e.disabled = !!b.disabled; bs.appendChild(e); } row.appendChild(bs); }
      p.appendChild(row);
    }
    const out = el('div', 'mk-result', v.result || ''); out.setAttribute('aria-live', 'polite'); p.appendChild(out);
    p.appendChild(btn('mk-done', 'Done', 'close'));
  }
  return { render, el: p };
}

/* the sticker book button, under the speaker button (top right) */
export function makeBookButton({ onTap }) {
  style();
  const b = el('button', 'sign-btn life-book-btn lab'); b.type = 'button'; b.id = 'bookBtn'; b.setAttribute('aria-label', 'Sticker book');
  b.innerHTML = '<svg viewBox="0 0 32 32" aria-hidden="true"><rect x="5" y="4" width="22" height="25" rx="3" fill="#22b8b0" stroke="#147a74" stroke-width="2"/><rect x="9" y="4" width="3" height="25" fill="#147a74"/><circle cx="19" cy="13" r="4.5" fill="#ffcf3a" stroke="#8e5a2c" stroke-width="1.5"/><path d="M14 23h10" stroke="#fff6e6" stroke-width="2.5" stroke-linecap="round"/></svg><span class="lbl">Book</span><span class="life-dot" hidden></span>';
  b.addEventListener('click', () => onTap());
  document.body.appendChild(b);
  const dot = b.querySelector('.life-dot');
  return { el: b, setFresh(n) { dot.hidden = !(n > 0); dot.textContent = String(n); } };
}
