// Den Island minimap: a small island map in the corner (north up), a big map to tap places on, and the guide (a dotted
// trail on the maps and one yellow arrow by the hero in the world). Rules live in minimap-rules.js.
// Cost: the land is painted once to a 128 x 128 canvas and repainted per column only when the land changes; each frame
// moves one SVG arrow when the hero has moved, and the guide adds one three.js mesh (one draw call) while it is on.
import { N } from './layout.js';
import { MARKS, marksFor, arrowDeg, colourOf, sides, SIDE, startGuide, guideStep, spread, bigMarks as bigMarksOf, smallMarks, SMALL_MAP, REGION_LABELS } from './minimap-rules.js';

const NS = 'http://www.w3.org/2000/svg';
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const svgEl = (tag, attrs = {}) => { const e = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v); return e; };
const ARROW = 'M0,-6 L4.6,4.6 L0,2.2 L-4.6,4.6 Z';   // the hero arrow, pointing up, about 12 units tall

export function createMinimap({ THREE, scene, world, sea, player, start, getSave, toast, burst, reduceMotion = false, hidden = () => false }) {
  /* ---------- the land picture ---------- */
  const src = document.createElement('canvas'); src.width = src.height = N;
  const g2 = src.getContext('2d');
  const tops = new Uint8Array(N * N);
  let paints = 0, sideMap = null, sidesDirty = true;
  const topOf = (x, z) => world.top(x, z);
  function paintCol(x, z) {
    if (x < 0 || z < 0 || x >= N || z >= N) return;
    const t = tops[z * N + x], id = t ? world.get(x, t - 1, z) : 0;
    const c = colourOf(id, t, sea, x > 0 ? tops[z * N + x - 1] : t, z > 0 ? tops[(z - 1) * N + x] : t);
    g2.fillStyle = `rgb(${c[0]},${c[1]},${c[2]})`; g2.fillRect(x, z, 1, 1);
  }
  function paintAll() {
    for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) tops[z * N + x] = topOf(x, z);
    const img = g2.createImageData(N, N);
    for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) {
      const t = tops[z * N + x], id = t ? world.get(x, t - 1, z) : 0;
      const c = colourOf(id, t, sea, x > 0 ? tops[z * N + x - 1] : t, z > 0 ? tops[(z - 1) * N + x] : t), o = (z * N + x) * 4;
      img.data[o] = c[0]; img.data[o + 1] = c[1]; img.data[o + 2] = c[2]; img.data[o + 3] = 255;
    }
    g2.putImageData(img, 0, 0); paints++; sidesDirty = true;
  }
  const dirty = new Set();
  /* main.js calls this from rebuildAround: a column changed (a land block, a bridge plank, a dug rock) */
  function touch(x, z) { dirty.add(Math.floor(z) * N + Math.floor(x)); }
  function flush() {
    if (!dirty.size) return;
    const cols = new Set();
    for (const i of dirty) { const x = i % N, z = (i - x) / N; for (let dz = -1; dz <= 2; dz++) for (let dx = -1; dx <= 2; dx++) cols.add((z + dz) * N + x + dx); }
    dirty.clear();
    for (const i of cols) { const x = ((i % N) + N) % N, z = Math.floor(i / N); if (z < 0 || z >= N) continue; const t = topOf(x, z); if ((t > sea) !== (tops[i] > sea)) sidesDirty = true; tops[i] = t; }
    for (const i of cols) { const x = ((i % N) + N) % N, z = Math.floor(i / N); paintCol(x, z); }
    paints++;
    if (big.open) bigCtx.drawImage(src, 0, 0);
  }
  function sideAt(x, z) {
    if (sidesDirty || !sideMap) { sideMap = sides(tops, N, sea, start); sidesDirty = false; }
    const bx = Math.floor(x), bz = Math.floor(z);
    return bx < 0 || bz < 0 || bx >= N || bz >= N ? SIDE.WATER : sideMap[bz * N + bx];
  }

  /* ---------- the small map (a button: tap it for the big map) ---------- */
  const mini = el('button', 'minimap'); mini.type = 'button'; mini.id = 'miniMap'; mini.setAttribute('aria-label', 'Map');
  src.className = 'mm-land'; mini.appendChild(src);
  const miniMarks = el('div', 'mm-marks'); mini.appendChild(miniMarks);
  const miniSvg = svgEl('svg', { class: 'mm-over', viewBox: `0 0 ${N} ${N}`, 'aria-hidden': 'true' });
  const miniTrail = svgEl('polyline', { class: 'mm-trail', fill: 'none', 'stroke-width': 2.4, 'stroke-dasharray': '4 3' });
  const miniHero = svgEl('g', { class: 'mm-hero' }); miniHero.appendChild(svgEl('path', { d: ARROW }));
  miniSvg.append(miniTrail, miniHero); mini.appendChild(miniSvg);
  document.body.appendChild(mini);

  /* ---------- the big map ---------- */
  const big = { open: false };
  const bigEl = el('div', 'bigmap'); bigEl.id = 'bigMap'; bigEl.hidden = true;
  bigEl.setAttribute('role', 'dialog'); bigEl.setAttribute('aria-modal', 'true'); bigEl.setAttribute('aria-label', 'Island map');
  const card = el('div', 'bm-card'); bigEl.appendChild(card);
  const bar = el('div', 'bm-bar'); card.appendChild(bar);
  const homeBtn = el('button', 'bm-btn bm-home', '<b aria-hidden="true">🏠</b><span>Go home</span>'); homeBtn.type = 'button';
  const stopBtn = el('button', 'bm-btn bm-stop', '<b aria-hidden="true">✋</b><span>Stop</span>'); stopBtn.type = 'button'; stopBtn.hidden = true;
  const note = el('p', 'bm-note'); note.setAttribute('role', 'status');
  const closeBtn = el('button', 'bm-btn bm-close', '<b aria-hidden="true">✕</b>'); closeBtn.type = 'button'; closeBtn.setAttribute('aria-label', 'Close the map');
  bar.append(homeBtn, stopBtn, note, closeBtn);
  const bigMap = el('div', 'bm-map'); card.appendChild(bigMap);
  const bigCv = document.createElement('canvas'); bigCv.width = bigCv.height = N; bigCv.className = 'mm-land'; bigMap.appendChild(bigCv);
  const bigCtx = bigCv.getContext('2d');
  const bigSvg = svgEl('svg', { class: 'mm-over', viewBox: `0 0 ${N} ${N}`, 'aria-hidden': 'true' });
  const bigLeads = svgEl('g', { class: 'bm-leads' });
  const bigTrail = svgEl('polyline', { class: 'mm-trail', fill: 'none' });
  const bigHero = svgEl('g', { class: 'mm-hero' }); bigHero.append(svgEl('circle', { class: 'mm-halo', r: 7.5 }), svgEl('path', { d: ARROW }));
  const bigNames = svgEl('g', { class: 'bm-regions' });   // remake A: region names in region colours
  for (const l of REGION_LABELS) { const t = svgEl('text', { x: l.x, y: l.z, fill: l.color, 'text-anchor': 'middle', 'dominant-baseline': 'middle' }); t.textContent = l.name; t.dataset.id = l.id; bigNames.appendChild(t); }
  bigSvg.append(bigNames, bigLeads); bigMap.appendChild(bigSvg);
  const bigMarks = el('div', 'bm-marks'); bigMap.appendChild(bigMarks);
  const bigTop = svgEl('svg', { class: 'mm-over', viewBox: `0 0 ${N} ${N}`, 'aria-hidden': 'true' });   // the trail and the hero sit over the labels
  bigTop.append(bigTrail, bigHero); bigMap.appendChild(bigTop);
  document.body.appendChild(bigEl);

  /* ---------- the guide pointer in the world: one flat yellow arrow by the hero's feet ---------- */
  const shape = new THREE.Shape();
  [[0, 1.1], [0.7, 0.3], [0.26, 0.3], [0.26, -0.7], [-0.26, -0.7], [-0.26, 0.3], [-0.7, 0.3]].forEach(([x, y], i) => (i ? shape.lineTo(x, y) : shape.moveTo(x, y)));
  const pgeo = new THREE.ShapeGeometry(shape); pgeo.rotateX(Math.PI / 2);   // shape +y -> world +z
  const pointer = new THREE.Mesh(pgeo, new THREE.MeshBasicMaterial({ color: 0xffd23a, transparent: true, opacity: 0.92, side: THREE.DoubleSide, depthTest: false, depthWrite: false, fog: false }));
  pointer.renderOrder = 6; pointer.visible = false; pointer.frustumCulled = false; scene.add(pointer);

  /* ---------- state ---------- */
  let guide = null, step = null, marks = [], marksKey = '', markT = 0, shown = null, time = 0;
  let last = { x: NaN, z: NaN, f: NaN, sx: NaN, sz: NaN };

  function renderMiniMarks() {
    miniMarks.innerHTML = '';
    for (const m of marks) {
      const isTarget = guide && guide.id === m.id;
      if (!(m.mini && m.open) && !isTarget && m.id !== 'home') continue;
      const s = el('span', 'mm-mark' + (isTarget ? ' target' : ''), m.icon); s.dataset.id = m.id;
      s.style.left = (m.x / N * 100) + '%'; s.style.top = (m.z / N * 100) + '%';
      miniMarks.appendChild(s);
    }
  }
  /* the region names' boxes on the map (px), so place labels keep off them */
  function nameBoxes(k) {
    return [...bigNames.children].map(t => { let b = null; try { b = t.getBBox(); } catch (e) { b = null; }
      if (!b || !b.width) return null;
      return { x0: b.x / k - 2, y0: b.y / k - 1, x1: (b.x + b.width) / k + 2, y1: (b.y + b.height) / k + 1 }; }).filter(Boolean);
  }
  let small = false;
  function renderBigMarks() {
    bigMarks.innerHTML = ''; bigLeads.innerHTML = '';
    const size = bigMap.clientWidth || 300, k = N / size;
    small = size < SMALL_MAP;   // a phone: region names big, a few icons with no words, the goal and the hero
    bigMap.classList.toggle('small', small);
    for (const t of bigNames.children) {   // a region name that runs past the map's edge slides back in
      const l = REGION_LABELS.find(r => r.id === t.dataset.id); t.setAttribute('x', l.x);
      let b = null; try { b = t.getBBox(); } catch (e) { b = null; }
      if (b && b.width) t.setAttribute('x', (l.x + Math.max(0, 1 - b.x) - Math.max(0, b.x + b.width - (N - 1))).toFixed(2));
    }
    const w = small ? 34 : Math.max(54, Math.min(74, size * 0.12)), h = small ? 34 : Math.max(46, Math.min(58, size * 0.105));   // remake A: a little smaller
    const shownMarks = small ? smallMarks(marks, guide && guide.id) : bigMarksOf(marks, guide && guide.id);
    const pos = spread(shownMarks.map(m => ({ x: m.x / k, y: m.z / k, keep: m.id === 'home' || m.id.startsWith('lair-') || !!(guide && guide.id === m.id) })), w, h, size, small ? 3 : 4, small ? { avoid: nameBoxes(k), maxMove: w * 1.6 } : {});
    shownMarks.forEach((m, i) => {
      const p = pos[i], isTarget = guide && guide.id === m.id;
      if (!p) return;   // no room near its spot on a small map
      bigLeads.appendChild(svgEl('line', { x1: m.x, y1: m.z, x2: p.x * k, y2: p.y * k }));
      bigLeads.appendChild(svgEl('circle', { cx: m.x, cy: m.z, r: 0.9 }));
      const b = el('button', 'bm-mark' + (m.open ? '' : ' locked') + (isTarget ? ' target' : '') + (m.id.startsWith('lair-') ? ' star' : ''),
        `<b aria-hidden="true">${m.icon}</b>${m.open ? '' : '<i aria-hidden="true">🔒</i>'}<span>${m.name}</span>`);
      b.type = 'button'; b.dataset.id = m.id; if (small) b.title = m.name;
      b.setAttribute('aria-label', m.open ? `Go to ${m.name}` : `${m.name}: not open yet`);
      Object.assign(b.style, { left: p.x + 'px', top: p.y + 'px', width: w + 'px', height: h + 'px' });
      b.addEventListener('click', e => { e.stopPropagation(); tapMark(m.id); });
      bigMarks.appendChild(b);
    });
    // stroke sizes in map units, so they look the same on any screen
    bigTrail.setAttribute('stroke-width', (3.5 * k).toFixed(2)); bigTrail.setAttribute('stroke-dasharray', `${(7 * k).toFixed(2)} ${(5 * k).toFixed(2)}`);
    bigLeads.setAttribute('stroke-width', (1.5 * k).toFixed(2));
  }
  function refreshMarks(force = false) {
    marks = marksFor(getSave());
    const key = marks.map(m => m.id + (m.open ? 1 : 0)).join(',') + '|' + (guide ? guide.id : '');
    if (!force && key === marksKey) return;
    marksKey = key; renderMiniMarks(); if (big.open) renderBigMarks();
  }

  function placeHero(force = false) {
    const f = player.face;
    if (!force && Math.abs(player.x - last.x) < 0.25 && Math.abs(player.z - last.z) < 0.25 && Math.abs(f - last.f) < 0.06) return false;
    last.x = player.x; last.z = player.z; last.f = f;
    const tr = `translate(${player.x.toFixed(2)} ${player.z.toFixed(2)}) rotate(${arrowDeg(f).toFixed(1)})`;
    miniHero.setAttribute('transform', tr + ' scale(1.25)');
    if (big.open) bigHero.setAttribute('transform', tr + ` scale(${(20 * N / (12 * (bigMap.clientWidth || 300))).toFixed(2)})`);
    return true;
  }
  function placeTrail() {
    const pts = !guide || !step ? '' : [[player.x, player.z], ...(step.stop.x !== guide.x || step.stop.z !== guide.z ? [[step.stop.x, step.stop.z]] : []), [guide.x, guide.z]]
      .map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' ');
    miniTrail.setAttribute('points', pts); bigTrail.setAttribute('points', pts);
  }

  function openBig() {
    if (big.open) return;
    big.open = true; bigEl.hidden = false; note.textContent = '';
    bigCtx.drawImage(src, 0, 0);
    stopBtn.hidden = !guide;
    refreshMarks(true); renderBigMarks(); placeHero(true); placeTrail();
    closeBtn.focus({ preventScroll: true });
  }
  function closeBig() { if (!big.open) return; big.open = false; bigEl.hidden = true; }
  function setGuide(id) {
    const gd = startGuide(getSave(), id);
    if (!gd) return false;
    if (Math.hypot(gd.x - player.x, gd.z - player.z) <= 3) { closeBig(); toast(`${gd.icon} You are here!`, 2.5); return 'here'; }
    guide = gd; step = guideStep(guide, player, sideAt);
    closeBig(); refreshMarks(true); placeTrail();
    toast(`${gd.icon} Follow the yellow arrow!`, 3);
    return true;
  }
  /* remake C: the guide to any spot (the objective banner, the quest arrow): { id, name, icon, x, z }; quiet: no toast */
  function guideTo(t, quiet = false) {
    if (!t || !Number.isFinite(t.x) || !Number.isFinite(t.z)) return false;
    const gd = { id: t.id || 'objective', name: t.name || 'There', icon: t.icon || '⭐', x: t.x, z: t.z };
    if (Math.hypot(gd.x - player.x, gd.z - player.z) <= 3) return 'here';
    guide = gd; step = guideStep(guide, player, sideAt);
    closeBig(); refreshMarks(true); placeTrail();
    if (!quiet) toast(`${gd.icon} Follow the yellow arrow!`, 3);
    return true;
  }
  function stopGuide() { guide = null; step = null; pointer.visible = false; refreshMarks(true); placeTrail(); stopBtn.hidden = true; }
  function tapMark(id) {
    const m = marks.find(k => k.id === id);
    if (!m) return false;
    if (!m.open) { note.textContent = `🔒 ${m.name}: not open yet`; return 'locked'; }
    return setGuide(id);
  }

  mini.addEventListener('click', () => openBig());
  closeBtn.addEventListener('click', () => closeBig());
  homeBtn.addEventListener('click', () => setGuide('home'));
  stopBtn.addEventListener('click', () => { stopGuide(); closeBig(); });
  bigEl.addEventListener('click', e => { if (e.target === bigEl) closeBig(); });
  addEventListener('keydown', e => {
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
    const k = e.key.toLowerCase();
    if (big.open && (k === 'escape' || k === 'm')) { e.stopPropagation(); closeBig(); }
    else if (k === 'm' && !hidden() && !document.querySelector('[role="dialog"]:not([hidden]):not(#bigMap):not(.talk)')) openBig();
  });
  addEventListener('resize', () => { if (big.open) { renderBigMarks(); placeHero(true); } });

  paintAll(); refreshMarks(true); placeHero(true);

  function update(dt) {
    time += dt;
    flush();
    const hide = !!hidden();
    if (hide !== shown) { shown = hide; mini.classList.toggle('off', hide); }
    markT -= dt; if (markT <= 0) { markT = 1; refreshMarks(); }
    const moved = placeHero();
    if (guide) {
      step = guideStep(guide, player, sideAt);
      if (step.arrived) {
        const g = guide; stopGuide();
        toast(`${g.icon} ${g.name}!`, 3);
        if (burst) burst(new THREE.Vector3(player.x, player.y + 1.4, player.z), 18);
        return;
      }
      if (moved || step.stop.x !== last.sx || step.stop.z !== last.sz) { last.sx = step.stop.x; last.sz = step.stop.z; placeTrail(); }
      const h = step.heading, r = 1.7 + (reduceMotion ? 0 : Math.sin(time * 4) * 0.18);
      pointer.position.set(player.x + Math.sin(h) * r, player.y + 0.2, player.z + Math.cos(h) * r);
      pointer.rotation.y = h; pointer.visible = !big.open;
    }
  }

  return {
    update, touch, openBig, closeBig, setGuide, stopGuide, guideTo,
    get guide() { return guide ? { ...guide } : null; },
    snapshot() {
      const r = mini.getBoundingClientRect();
      return {
        shown: !mini.classList.contains('off') && r.width > 0, big: big.open, paints, guide: guide ? { ...guide } : null,
        stop: step ? { ...step.stop } : null, pointer: pointer.visible,
        hero: miniHero.getAttribute('transform'),
        mini: [...miniMarks.children].map(s => s.dataset.id),
        marks: marks.map(m => ({ id: m.id, open: m.open })),
        bigMarks: [...bigMarks.children].map(b => b.dataset.id), regions: REGION_LABELS.map(l => l.name), small,
        trail: miniTrail.getAttribute('points') || '',
        side: sideAt(player.x, player.z),
      };
    },
    act(name, arg) {
      if (name === 'open') { openBig(); return big.open; }
      if (name === 'close') { closeBig(); return !big.open; }
      if (name === 'mark') return tapMark(arg);
      if (name === 'home') return setGuide('home');
      if (name === 'stop') { stopGuide(); return true; }
      if (name === 'repaint') { paintAll(); return paints; }
      return null;
    },
    marks: MARKS,
  };
}
