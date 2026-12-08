/* Den games: shared screen parts for every game (window.DenGame). Pure maths stays in den-games-core.js.
   - store(game): progress and coins per child on this device (localStorage den<Game>:<child>)
   - bankStars(path, key, note): a one-time Den star bonus through stars.js (3 stars, kind 'deck'), once per key
   - reader: read-aloud with the device's own voice; pic(): a picture file, or a placeholder until it exists
   - pad(el, opts): the answer pads: 'number' (whole numbers), 'money' (cash-register entry in cents, shown $x.yz),
     'divide' (two boxes: each, left over). Random tapping on them is what the games' tests simulate.
   - drawHint(el, picture, ctx): the picture hints (numbers only, drawn in code; no words inside pictures)
   - chowdie(wave): the Den's own SVG Chowdie */
(function () {
  'use strict';
  const core = window.DenGameCore;
  const ls = { get(k) { try { return localStorage.getItem(k) } catch (e) { return null } }, set(k, v) { try { localStorage.setItem(k, v) } catch (e) {} } };
  const user = () => ls.get('denUser') || 'guest';
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };

  function store(game) {
    const key = 'den' + game + ':' + user();
    return { get() { try { return JSON.parse(ls.get(key)) || {} } catch (e) { return {} } }, set(v) { ls.set(key, JSON.stringify(v)) } };
  }

  function bankStars(path, key, note) {
    const D = window.DenStars, u = ls.get('denUser');
    if (!D || !D.USERS || !D.USERS[u]) return null;
    const r = D.record(u, { type: 'bonus', kind: 'deck', key: `bonus:${path}:${key}`, deck: path, note });
    if (r && r.stars) D.toast(`🎉 Stage finished! +${r.stars} stars for ${D.USERS[u]}`);
    return r;
  }

  const reader = {
    on: ls.get('denGamesRead') === '1',
    toggle() { this.on = !this.on; ls.set('denGamesRead', this.on ? '1' : '0'); return this.on; },
    say(text) { if (!this.on) return; try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(String(text).replace(/<[^>]+>/g, '')); u.rate = .92; u.lang = 'en-GB'; speechSynthesis.speak(u) } catch (e) {} },
  };

  /* a picture file when it exists, otherwise the placeholder (emoji or a small drawing) */
  function pic(src, fallback, alt) {
    const span = el('span', 'ph'); if (typeof fallback === 'string') span.textContent = fallback; else span.appendChild(fallback);
    span.setAttribute('aria-hidden', 'true');
    const img = new Image(); img.alt = alt || ''; img.src = src; img.onload = () => span.replaceWith(img);
    return span;
  }

  /* ---- answer pads ---- */
  function pad(host, opts) {
    host.innerHTML = '';
    const kind = opts.kind, max = opts.maxDigits || 4, change = opts.onChange || (() => {});
    const boxes = kind === 'divide' ? [{ label: 'On each plate', v: '' }, { label: 'Left over', v: '' }] : [{ label: kind === 'money' ? 'Amount' : 'Answer', v: '' }];
    let active = 0;
    const row = el('div', 'screens');
    const scr = boxes.map((b, k) => { const s = el('button', 'screen'); s.type = 'button'; s.setAttribute('aria-label', b.label);
      if (boxes.length > 1) { s.onclick = () => { active = k; paint(); }; s.innerHTML = `<small>${esc(b.label)}</small><b></b>`; } else s.innerHTML = '<b></b>';
      row.appendChild(s); return s; });
    const show = v => kind === 'money' ? core.dollars(Number(v || 0)) : (v || '?');
    function paint() { boxes.forEach((b, k) => { scr[k].querySelector('b').textContent = kind === 'money' && !b.v ? '$0.00' : show(b.v); scr[k].classList.toggle('on', boxes.length > 1 && k === active); }); change(value()); }
    const keys = el('div', 'pad');
    [...'123456789', '⌫', '0', ...(kind === 'divide' ? ['→'] : [''])].forEach(k => {
      const b = el('button'); b.type = 'button'; b.textContent = k;
      if (!k) { b.disabled = true; b.className = 'blank'; b.setAttribute('aria-hidden', 'true'); }
      b.setAttribute('aria-label', k === '⌫' ? 'Delete' : k === '→' ? 'Next box' : k);
      b.onclick = () => { const bx = boxes[active];
        if (k === '⌫') bx.v = bx.v.slice(0, -1);
        else if (k === '→') active = (active + 1) % boxes.length;
        else if (bx.v.length < max) bx.v = (bx.v + k).replace(/^0+(?=\d)/, '');
        if (kind === 'divide' && k !== '⌫' && k !== '→' && active === 0 && bx.v.length >= max) active = 1;
        paint(); };
      keys.appendChild(b);
    });
    host.append(row, keys); paint();
    function value() {
      if (kind === 'divide') return boxes.every(b => b.v !== '') ? { each: Number(boxes[0].v), left: Number(boxes[1].v) } : null;
      return boxes[0].v === '' ? null : Number(boxes[0].v);
    }
    return { value, clear() { boxes.forEach(b => b.v = ''); active = 0; paint(); } };
  }

  /* ---- picture hints (numbers only) ---- */
  const MONEY_ART = { 5: null, 10: 'coin-10c', 20: 'coin-20c', 50: 'coin-50c', 100: 'coin-1', 200: 'note-2', 500: 'note-5', 1000: 'note-10', 5000: null };
  function moneyPiece(c, artDir) {
    const isNote = c >= 200, label = c >= 100 ? `$${c / 100}` : `${c}¢`;
    const drawn = el('span', isNote ? 'note' : 'coin', esc(label));
    return MONEY_ART[c] ? pic(`${artDir}/${MONEY_ART[c]}.webp`, drawn, label) : drawn;
  }
  function drawHint(host, p, ctx = {}) {
    host.innerHTML = ''; host.hidden = false;
    const artDir = ctx.artDir || 'art';
    const add = (cls, html) => { const e = el('div', cls, html); host.appendChild(e); return e; };
    if (p.type === 'groups') {
      const g = add('groups');
      for (let k = 1; k <= p.groups; k++) g.appendChild(el('div', 'group', '<i></i>'.repeat(p.each) + `<small>${k === 1 ? p.each : '+' + p.each}</small>`));
    } else if (p.type === 'column') {
      const w = Math.max(String(p.a).length, String(p.b).length), pad = n => String(n).padStart(w, ' ').split('');
      const cell = d => `<span>${d === ' ' ? '' : d}</span>`;
      add('column', `<div class="head">${['H', 'T', 'O'].slice(3 - w).map(cell).join('')}</div><div>${pad(p.a).map(cell).join('')}</div>`
        + `<div><em>${p.op}</em>${pad(p.b).map(cell).join('')}</div><div class="line">${Array(w).fill('<span>?</span>').join('')}</div>`);
    } else if (p.type === 'money') {
      const m = add('money');
      Object.keys(p.pieces).map(Number).sort((a, b) => b - a).forEach(c => { for (let k = 0; k < p.pieces[c]; k++) m.appendChild(moneyPiece(c, artDir)); });
    } else if (p.type === 'prices') {
      add('prices', p.prices.map((c, k) => `<div><em>${k ? '+' : ''}</em><span>${core.dollars(c)}</span></div>`).join('') + '<div class="line"><em>=</em><span>?</span></div>');
    } else if (p.type === 'countup') {
      add('countup', `<span class="from">${core.dollars(p.from)}</span><span class="track"><i></i></span><span class="to">${core.dollars(p.to)}</span>`);
    } else if (p.type === 'split') {
      const parts = String(p.a).split('').map((d, k, a) => Number(d) * 10 ** (a.length - 1 - k)).filter(Boolean);
      add('split', `<div>${p.a} × ${p.b}</div><div>= ${parts.map(x => `${x} × ${p.b}`).join(' + ')}</div>`);
    } else if (p.type === 'share') {
      const g = add('groups');
      for (let k = 0; k < p.plates; k++) g.appendChild(el('div', 'group', '<b>?</b>'));
      if (p.left != null) g.appendChild(el('div', 'group pile', `<b>${p.left}</b>`));
      add('caption', `${p.sticks} ÷ ${p.plates}`);
    } else if (p.type === 'steps') {
      add('steps', p.steps.map((s, k) => `<div class="${k ? 'glow' : ''}">${esc(s)}</div>`).join(''));
    } else host.hidden = true;
  }

  /* the Den's Chowdie (from the shared SVG crew in buddy.js) */
  const C = { ink: '#1F3A4A' };
  function otter(x,y,s=1,o={}){ // origin = feet centre; about 110 tall at s=1
    const wave=o.wave?`<path d="M30 -58 q16 -14 12 -32" stroke="${C.ink}" stroke-width="3" fill="#9A6A45" stroke-linecap="round"/><ellipse cx="42" cy="-92" rx="8" ry="9" fill="#9A6A45" stroke="${C.ink}" stroke-width="3"/>`:`<ellipse cx="26" cy="-48" rx="8" ry="12" fill="#9A6A45" stroke="${C.ink}" stroke-width="3" transform="rotate(-25 26 -48)"/>`;
    return `<g transform="translate(${x} ${y}) scale(${s})"><g>
    <path d="M-30 -10 q-40 6 -44 -24 q14 14 40 4z" fill="#82552F" stroke="${C.ink}" stroke-width="3" stroke-linejoin="round"/>
    <ellipse cx="0" cy="-36" rx="34" ry="38" fill="#9A6A45" stroke="${C.ink}" stroke-width="3"/>
    <ellipse cx="0" cy="-30" rx="21" ry="27" fill="#F2DDBE"/>
    <ellipse cx="-16" cy="-2" rx="12" ry="7" fill="#82552F" stroke="${C.ink}" stroke-width="3"/><ellipse cx="16" cy="-2" rx="12" ry="7" fill="#82552F" stroke="${C.ink}" stroke-width="3"/>
    <ellipse cx="-26" cy="-48" rx="8" ry="12" fill="#9A6A45" stroke="${C.ink}" stroke-width="3" transform="rotate(25 -26 -48)"/>${wave}
    <circle cx="-27" cy="-100" r="9" fill="#9A6A45" stroke="${C.ink}" stroke-width="3"/><circle cx="27" cy="-100" r="9" fill="#9A6A45" stroke="${C.ink}" stroke-width="3"/>
    <circle cx="0" cy="-86" r="32" fill="#9A6A45" stroke="${C.ink}" stroke-width="3"/>
    <ellipse cx="0" cy="-74" rx="22" ry="15" fill="#F2DDBE"/>
    <circle cx="-13" cy="-92" r="5.5" fill="${C.ink}"/><circle cx="13" cy="-92" r="5.5" fill="${C.ink}"/>
    <circle cx="-11" cy="-94" r="2" fill="#fff"/><circle cx="15" cy="-94" r="2" fill="#fff"/>
    <ellipse cx="-22" cy="-78" rx="6" ry="3.5" fill="#F4A3A8"/><ellipse cx="22" cy="-78" rx="6" ry="3.5" fill="#F4A3A8"/>
    <path d="M-6 -81 q6 -5 12 0 q-6 7 -12 0z" fill="${C.ink}"/>
    <path d="M-6 -71 q6 6 12 0" stroke="${C.ink}" stroke-width="2.5" fill="none" stroke-linecap="round"/>
    <path d="M-12 -78 l-18 -3 M-12 -75 l-18 2 M12 -78 l18 -3 M12 -75 l18 2" stroke="${C.ink}" stroke-width="1.5" stroke-linecap="round"/>
    </g></g>`;
  }
  const chowdie = wave => `<svg viewBox="-60 -140 120 145" role="img" aria-label="Chowdie">${otter(0, 0, 1, { wave })}</svg>`;

  window.DenGame = { store, bankStars, reader, pic, pad, drawHint, chowdie, esc, el, user };
})();
