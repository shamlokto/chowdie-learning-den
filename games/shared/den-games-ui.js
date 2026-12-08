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

  /* screen timers: every delayed step goes through later(); clear() cancels them all, so leaving a screen (or starting
     again) can never let an old step run on the new screen. Each game calls clear() whenever it changes screen. */
  function timers() {
    const live = new Set();
    return {
      later(fn, ms) { const id = setTimeout(() => { live.delete(id); fn(); }, ms); live.add(id); return id; },
      clear() { live.forEach(clearTimeout); live.clear(); },
      get pending() { return live.size; },
    };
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
    const labels = opts.labels || ['On each plate', 'Left over'];
    const boxes = kind === 'divide' ? [{ label: labels[0], v: '' }, { label: labels[1], v: '' }] : [{ label: kind === 'money' ? 'Amount' : 'Answer', v: '' }];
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
  const MONEY_ART = { 5: 'coin-5c', 10: 'coin-10c', 20: 'coin-20c', 50: 'coin-50c', 100: 'coin-1', 200: 'note-2', 500: 'note-5', 1000: 'note-10', 5000: 'note-50' };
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
    } else if (p.type === 'array') {  // rows of bolts, skip-counting at the end of each row
      const a = add('array');
      for (let r = 1; r <= p.rows; r++) a.appendChild(el('div', 'row', '<i></i>'.repeat(p.cols) + `<small>${r === 1 ? p.cols : '+' + p.cols}</small>`));
    } else if (p.type === 'rings') {  // the dividend as dots, ringed into equal groups (count the rings)
      const g = add('rings');
      for (let k = 0; k < p.total / p.size; k++) g.appendChild(el('div', 'ring', '<i></i>'.repeat(p.size)));
      add('caption', `${p.total} ÷ ${p.size}`);
    } else if (p.type === 'family') {  // fact-family triangle; the hidden number glows
      const q = '<b class="glow">?</b>';
      add('family', `<div class="top">${p.hide === 'top' ? q : p.top}</div><div class="corners"><span>${p.left}</span><span>${p.hide === 'top' ? p.right : q}</span></div>`
        + `<div class="eq">${p.left} × ${p.hide === 'top' ? p.right : '?'} = ${p.hide === 'top' ? '?' : p.top}</div>`);
    } else if (p.type === 'steps') {
      add('steps', p.steps.map((s, k) => `<div class="${k ? 'glow' : ''}">${esc(s)}</div>`).join(''));
    } else if (p.type === 'tenframe') {  // the whole as counters in a ten-frame, in two colours for one pair that works
      const f = add('tenframe');
      for (let k = 0; k < 10; k++) f.appendChild(el('i', k < p.a ? 'a' : k < p.whole ? 'b' : ''));
      add('caption', `${p.whole} = ? + ?`);
    } else if (p.type === 'jumpline') {  // number line 0–max: a jump to 10, then the rest
      const W = 320, x = v => 10 + v * (W - 20) / p.max, end = p.jumps[0] + p.jumps[1];
      const ticks = Array.from({ length: p.max + 1 }, (_, v) => `<line x1="${x(v)}" y1="58" x2="${x(v)}" y2="${v % 5 ? 64 : 68}" />`).join('');
      const arc = (a, b, c) => `<path d="M${x(a)} 56 Q${(x(a) + x(b)) / 2} ${c} ${x(b)} 56" class="jump"/>`;
      add('jumpline', `<svg viewBox="0 0 ${W} 90" role="img" aria-label="number line">${arc(0, p.jumps[0], 6)}${arc(p.jumps[0], end, 22)}`
        + `<line x1="${x(0)}" y1="61" x2="${x(p.max)}" y2="61"/>${ticks}`
        + [0, 10, end].map(v => `<text x="${x(v)}" y="84">${v}</text>`).join('') + `</svg>`);
    } else if (p.type === 'make10') {  // join two planks first (to 10 if they make 10), then add the last one
      const plank = n => `<span class="plank" style="--n:${n}">${n}</span>`;
      add('make10', `<div class="joined">${plank(p.first[0])}${plank(p.first[1])}</div><em>+</em>${plank(p.last)}`);
      add('caption', `${p.first[0]} + ${p.first[1]} = ? &nbsp; ? + ${p.last} = ${p.gap != null ? p.gap : '?'}`);
    } else if (p.type === 'runsum') {  // equal planks end to end, running total under each (the last is for the child)
      add('runsum', Array.from({ length: p.count }, (_, k) => `<div><span class="plank" style="--n:${p.each}">${p.each}</span><small>${k < p.count - 1 ? p.each * (k + 1) : '?'}</small></div>`).join(''));
    } else if (p.type === 'units') {  // the units laid end to end, the first few numbered from the start of the gap
      add('units', Array.from({ length: p.length }, (_, k) => `<div><b>${p.icon}</b><small>${k < p.numbered ? k + 1 : ''}</small></div>`).join(''));
    } else if (p.type === 'tensones') {  // ten-planks counted 10, 20, 30…, then the one-planks
      const tens = Array.from({ length: p.tens }, (_, k) => `<div><span class="plank ten"></span><small>${(k + 1) * 10}</small></div>`).join('');
      const ones = Array.from({ length: p.ones }, () => `<span class="plank one"></span>`).join('');
      add('tensones', `<div class="tens">${tens}</div>${p.ones ? `<div class="ones">${ones}<small>+${p.ones}</small></div>` : ''}`);
    } else if (p.type === 'ruler') {  // the ruler under the gap: the start mark highlighted, the first few centimetres numbered 1, 2, 3 from it
      add('rulerhint', rulerSvg(Math.max(0, p.start - 1), p.end + 1, { from: p.start, to: p.end, count: p.numbered, start: true }));
    } else host.hidden = true;
  }

  /* a cm ruler from r0 to r1 (numbers drawn by code; the viewBox is exactly the ruler, so its marks line up with the
     element's edges at any width, and the end numbers simply overflow); mark.from–mark.to is shaded, and mark.count spaces are numbered */
  function rulerSvg(r0, r1, mark = {}) {
    const W = 340, u = W / (r1 - r0), x = v => (v - r0) * u;
    let out = `<svg class="ruler" viewBox="0 0 ${W} 46" role="img" aria-label="ruler from ${r0} to ${r1} centimetres"><rect x="0" y="0" width="${W}" height="44" rx="4" class="body"/>`;
    if (mark.from != null) out += `<rect x="${x(mark.from)}" y="0" width="${x(mark.to) - x(mark.from)}" height="44" class="span"/>`;
    for (let v = r0; v <= r1; v++) out += `<line x1="${x(v)}" y1="0" x2="${x(v)}" y2="14"/>` + (v < r1 ? `<line x1="${x(v + .5)}" y1="0" x2="${x(v + .5)}" y2="8"/>` : '')
      + `<text x="${x(v)}" y="27">${v}</text>`;
    if (mark.start) out += `<line x1="${x(mark.from)}" y1="-4" x2="${x(mark.from)}" y2="16" class="start"/>`;  // where the gap starts
    for (let k = 0; k < (mark.count || 0); k++) out += `<text x="${x(mark.from + k + .5)}" y="41" class="n">${k + 1}</text>`;
    return out + '</svg>';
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

  /* Baddie Vampire (from the Den's boss decks) */
  Object.assign(C, { sky: '#5BB8E8' });
  function baddie(x,y,s=1,o={}){
    const g='#5DAE4E',g2='#4A9440',belly='#D7E9A6',ink=C.ink,b=o.busted;
    const eyes=b?`<path d="M-20 -116 l10 10 M-10 -116 l-10 10 M8 -118 l10 10 M18 -118 l-10 10" stroke="${ink}" stroke-width="3" stroke-linecap="round"/>`
      :`<ellipse cx="-15" cy="-111" rx="7" ry="8" fill="#FFE066" stroke="${ink}" stroke-width="2"/><ellipse cx="13" cy="-113" rx="7" ry="8" fill="#FFE066" stroke="${ink}" stroke-width="2"/>
        <ellipse cx="-14" cy="-110" rx="1.8" ry="5" fill="${ink}"/><ellipse cx="14" cy="-112" rx="1.8" ry="5" fill="${ink}"/>
        <path d="M-25 -124 l16 6 M23 -126 l-16 6" stroke="${ink}" stroke-width="3.5" stroke-linecap="round"/>`;
    const mouth=b?`<path d="M-2 -76 q10 -6 18 0 q10 6 18 0 q8 -5 14 0" stroke="${ink}" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M50 -110 q6 10 0 14 q-6 -4 0 -14z" fill="${C.sky}" stroke="${ink}" stroke-width="1.5"/>`
      :`<path d="M-6 -78 q30 14 58 -2" stroke="${ink}" stroke-width="3" fill="none" stroke-linecap="round"/>
        <path d="M8 -73 l4 11 l4 -10z M28 -72 l4 11 l4 -11z" fill="#fff" stroke="${ink}" stroke-width="2" stroke-linejoin="round"/>
        <path d="M18 -71 l2 4 l2 -4 M40 -74 l2 4 l2 -4" stroke="${ink}" stroke-width="1.5" fill="#fff"/>`;
    return `<g transform="translate(${x} ${y}) scale(${s})"><g class="${o.still?'':(b?'a-wig':'a-bob')}">
    <path d="M-30 -74 q-26 30 -32 74 h124 q-6 -44 -32 -74z" fill="#2B2B3A" stroke="${ink}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M-22 -66 q-18 30 -24 62 h92 q-6 -32 -24 -62z" fill="#B3243A"/>
    <path d="M-26 -10 q-30 0 -40 -18 q20 6 38 -4z" fill="${g}" stroke="${ink}" stroke-width="3" stroke-linejoin="round"/>
    <ellipse cx="0" cy="-36" rx="28" ry="34" fill="${g}" stroke="${ink}" stroke-width="3"/>
    <ellipse cx="0" cy="-32" rx="17" ry="25" fill="${belly}"/>
    <path d="M-15 -44 h30 M-17 -32 h34 M-15 -20 h30" stroke="${g2}" stroke-width="2"/>
    <ellipse cx="-15" cy="-2" rx="13" ry="7" fill="${g}" stroke="${ink}" stroke-width="3"/><ellipse cx="15" cy="-2" rx="13" ry="7" fill="${g}" stroke="${ink}" stroke-width="3"/>
    <ellipse cx="-27" cy="-44" rx="8" ry="13" fill="${g}" stroke="${ink}" stroke-width="3" transform="rotate(20 -27 -44)"/>
    ${o.point?`<path d="M26 -54 q22 -10 36 -26" stroke="${ink}" stroke-width="3" fill="none" stroke-linecap="round"/><ellipse cx="62" cy="-82" rx="8" ry="7" fill="${g}" stroke="${ink}" stroke-width="3"/>`:`<ellipse cx="27" cy="-44" rx="8" ry="13" fill="${g}" stroke="${ink}" stroke-width="3" transform="rotate(-20 27 -44)"/>`}
    <path d="M-40 -66 l-16 -36 l22 16 l6 -22 l12 30z M40 -66 l16 -36 l-22 16 l-6 -22 l-12 30z" fill="#2B2B3A" stroke="${ink}" stroke-width="2.5" stroke-linejoin="round"/>
    <ellipse cx="0" cy="-92" rx="32" ry="26" fill="${g}" stroke="${ink}" stroke-width="3"/>
    <path d="M10 -100 q46 -4 50 12 q2 14 -48 16z" fill="${g}" stroke="${ink}" stroke-width="3" stroke-linejoin="round"/>
    <circle cx="54" cy="-94" r="2.2" fill="${ink}"/><circle cx="46" cy="-95" r="2.2" fill="${ink}"/>
    <circle cx="-15" cy="-112" r="11" fill="${g}" stroke="${ink}" stroke-width="3"/><circle cx="13" cy="-114" r="11" fill="${g}" stroke="${ink}" stroke-width="3"/>
    ${eyes}${mouth}
    <circle cx="-22" cy="-88" r="2" fill="${g2}"/><circle cx="-14" cy="-82" r="2" fill="${g2}"/><circle cx="-26" cy="-80" r="2" fill="${g2}"/>
    </g></g>`;
  }
  const baddieSvg = (busted) => `<svg viewBox="-80 -150 160 160" role="img" aria-label="Baddie">${baddie(0, 0, 1, { still: true, busted })}</svg>`;

  window.DenGame = { store, bankStars, timers, reader, pic, pad, drawHint, rulerSvg, chowdie, baddie: baddieSvg, esc, el, user };
})();
