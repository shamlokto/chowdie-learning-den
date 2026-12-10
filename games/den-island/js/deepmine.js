/* Den Island Deep Mine (browser): the hill you can dig anywhere, the cutaway that keeps the hero in sight, the lift and
   the "Up" button (nobody is ever stuck), puzzles that ask a question, Digby's forge and the making bench.
   The rules are deep.js's; this module turns taps into commits, voxel changes and panels. */
import {
  DEEP, LIFT_TOP, LIFT_FOOT, LIFT_CELLS, FORGE_CELLS, BENCH_CELLS, SIGN, inHill, inDeep, inShaft, digAt, refresh, puzzlePay, PUZZLES,
  startSmelt, collect, forgeLeft, smeltable, SMELT, SMELT_N, RECIPES, recipeState, make, seeOnce, DEEP_LINES, FIND_LINES, tierFor, pickForTier,
} from './deep.js';
import { applyDeep } from './deepworld.js';
import { CUT } from './world.js';
import { moneyText, blockWords } from './economy.js';
import { BLOCK_NAMES } from './blocks.js';
import { inMine, pickTier, PICKS } from './mine.js';
import { today } from './questboard.js';

/* at load, before the chunks are built: a new day refills the hill; the hill is written for the save's day */
export function deepLoad(world, save, day = today()) {
  const s = refresh(save, day);
  applyDeep(world, s);
  return s;
}

const CSS = `
.deep-up { position: fixed; right: max(12px, env(safe-area-inset-right)); top: calc(max(12px, env(safe-area-inset-top)) + 200px); z-index: 2;
  width: 64px; height: 64px; padding: 0; border-radius: 16px; cursor: pointer; touch-action: manipulation; display: grid; place-items: center;
  background: #ffcf3a; border: 3px solid #8e5a2c; box-shadow: 0 4px 0 #8e5a2c; color: #3b2414; font: 900 14px "Trebuchet MS", system-ui, sans-serif; }
.deep-up[hidden] { display: none; }
.deep-up svg { width: 30px; height: 30px; display: block; margin: 0 auto -2px; }
.dp-say { margin: 2px 0 6px; font-size: 16px; line-height: 1.3; }
.dp-need { font-size: 14px; line-height: 1.3; color: #5b3d22; }
.dp-need b { color: #2f7a2a; }
.dp-need b.short { color: #b8361a; }
.dp-bar { height: 16px; margin: 6px 0; border-radius: 8px; background: #e9dcc0; overflow: hidden; border: 2px solid #8e5a2c; }
.dp-bar > i { display: block; height: 100%; background: linear-gradient(90deg, #ff8a30, #ffd45a); }
@media (prefers-reduced-motion: reduce) { .dp-bar > i { transition: none; } }
`;

export function createDeepMine(ctx) {
  const { THREE, scene, world, player, controls, hud, say, getSave, commit, burst, rebuildAround, spell, level, place, quest, questRight, iconFor, itemIcon, busy, camera } = ctx;
  let dayOverride = null, cutWant = 99, cutT = 0, forgeT = 0, digs = 0, open = null;
  const day = () => dayOverride || today();
  const lv = () => (level() === 'p3' ? 'p3' : 'p1');
  const toast = (m, s = 3) => hud.toast(m, s);
  const style = document.createElement('style'); style.textContent = CSS; document.head.appendChild(style);

  /* ---------- the hill's two chunks ---------- */
  const rebuildHill = () => { rebuildAround(104, 24); rebuildAround(117, 24); };
  function refill() {
    const s0 = getSave(), s = refresh(s0, day());
    if (s === s0) return false;
    commit(s); applyDeep(world, s); rebuildHill();
    if (s0.deep && s0.deep.day) say(DEEP_LINES.refill);
    return true;
  }

  /* ---------- cells the child can tap ---------- */
  const isLift = (x, y, z) => (inShaft(x, z) && y >= DEEP.yMin && y <= DEEP.yTop)
    || LIFT_CELLS.posts.some(([px, pz]) => px === x && pz === z && y >= 6 && y <= LIFT_CELLS.postTop)
    || (y === LIFT_CELLS.postTop && z === LIFT_CELLS.posts[0][1] && x >= LIFT_CELLS.posts[0][0] && x <= LIFT_CELLS.posts[1][0])
    || (y === 5 && LIFT_CELLS.car.some(([cx, cz]) => cx === x && cz === z));
  const isAt = list => (x, y, z) => list.some(c => c[0] === x && c[1] === y && c[2] === z);
  const isForge = isAt(FORGE_CELLS), isBench = isAt(BENCH_CELLS);
  const onTop = () => inHill(Math.floor(player.x), Math.floor(player.z)) && player.y >= DEEP.yTop + 0.5;
  const underground = () => CUT.y < 99;

  function ride(up) {
    refill();
    const p = up ? LIFT_TOP : LIFT_FOOT;
    place(p.x, p.z, p.y);
    burst(new THREE.Vector3(p.x, p.y + 1, p.z), 16);
    toast(up ? 'Up to the top of the hill!' : 'Down to the foot of the hill.', 2.5);
    closePanel();
    return up ? 'up' : 'down';
  }
  function tapLift() {
    if (underground() || onTop()) return ride(!onTop());
    if (Math.hypot(player.x - LIFT_FOOT.x, player.z - LIFT_FOOT.z) > 8) { controls.walkTo(LIFT_FOOT.x, LIFT_FOOT.z + 1); return 'walk'; }
    return ride(true);
  }
  function nearOrWalk(cells, fn) {
    const [x, , z] = cells[0];
    if (Math.hypot(player.x - x - 0.5, player.z - z - 0.5) > 6) { controls.walkTo(x + 0.5, z + 2); return 'walk'; }
    return fn();
  }

  /* ---------- digging ---------- */
  function tap(hit) {
    if (!hit || busy()) return false;
    const { x, y, z } = hit, n = hit.n || [0, 1, 0];
    if (isLift(x, y, z)) { tapLift(); return true; }
    if (isForge(x, y, z)) { nearOrWalk(FORGE_CELLS, () => openPanel('forge')); return true; }
    if (isBench(x, y, z)) { nearOrWalk(BENCH_CELLS, () => openPanel('bench')); return true; }
    if (!inHill(x, z)) return false;
    if (y < DEEP.yMin) { toast(DEEP_LINES.bottom, 2.5); return true; }
    if (!inDeep(x, y, z)) return false;
    const fy = Math.floor(player.y + 0.01), d = Math.hypot(x + 0.5 - player.x, z + 0.5 - player.z), top = n[1] > 0;
    const reach = (y === fy && d <= 2.6) || (y === fy - 1 && d <= (top ? 1.6 : 2.6));
    if (!reach) {
      if (top) controls.walkTo(x + 0.5, z + 0.5, y + 1);
      else controls.walkTo(x + n[0] + 0.5, z + n[2] + 0.5);
      return true;
    }
    return dig(x, y, z, fy);
  }
  function dig(x, y, z, fy) {
    const r = digAt(getSave(), x, y, z, fy);
    if (r.why) {
      if (r.why === 'tooHard') { const p = pickForTier(tierFor(y)); toast(p ? `This rock needs the ${p.name}. ${p.tier >= 4 ? 'Make it at the bench.' : "Buy it at Mommy's shop."}` : DEEP_LINES.tooHard, 4); }   // picks 1-3 are sold, 4-5 made
      else if (r.why === 'noPick') toast(DEEP_LINES.noPick, 4);
      else if (r.why === 'shaft') toast(DEEP_LINES.shaft, 3);
      return true;
    }
    const types = Object.keys(r.gives);
    let next = r.save;
    const firsts = [];
    for (const t of types) if (FIND_LINES[t]) { const b = seeOnce(next, 'find:' + t); next = b.save; if (b.first) firsts.push(t); }
    commit(next, { pop: types.find(t => t !== 'stone') || types[0] || null });
    for (const [cx, cy, cz] of r.cells) world.set(cx, cy, cz, 0);
    rebuildAround(x, z);
    burst(new THREE.Vector3(x + 0.5, y + 0.6, z + 0.5), types.some(t => t !== 'stone') ? 20 : 8);
    for (const t of firsts) say(`Chowdie: ${FIND_LINES[t]}`);
    if (types.length && !firsts.length && types.some(t => t !== 'stone')) toast(`+ ${types.map(t => blockWords(t, r.gives[t])).join(', ')}`, 1.6);
    digs++;
    if (quest) quest('dig');
    if (r.puzzle) setTimeout(() => askPuzzle(r.puzzle), 350);
    return true;
  }

  /* ---------- puzzles: a fossil, a chest or a tablet asks one question ---------- */
  const LINES = {
    fossil: { first: c => `Well done! Digby gives you ${c} for the fossil.`, retry: c => `Good! Digby gives you ${c} for the fossil.`, miss: () => 'You keep the fossil. Try the next one!' },
    chest: { first: c => `The chest opens! ${c} and a star crystal!`, retry: c => `The chest opens! ${c}.`, miss: c => `A few coins roll out: ${c}.` },
    tablet: { first: c => `The tablet glows! ${c}.`, retry: c => `The tablet glows a little: ${c}.`, miss: () => 'Good try! The tablet turns back to stone.' },
  };
  let lastPuzzle = null;
  function askPuzzle(p) {
    lastPuzzle = p;
    const done = res => {
      if (questRight) questRight({ ...res, element: p.element });
      const out = puzzlePay(getSave(), p.kind, lv(), res);
      commit(out.save, out.gem ? { pop: out.gem } : {});
      if (out.cents > 0) burst(new THREE.Vector3(player.x, player.y + 1.6, player.z), out.how === 'first' ? 30 : 12);
      toast(LINES[p.kind][out.how](moneyText(out.cents, lv())), 4);
      lastPuzzle = { ...p, paid: out.how };
    };
    const ok = spell && spell.open({ element: p.element, title: PUZZLES[p.kind].title, runLabel: 'Skip', spellLines: false, onDone: done });
    if (!ok) done({ firstRight: false, retryRight: true });
  }

  /* ---------- the Up button: always takes the hero back to the top ---------- */
  const upBtn = document.createElement('button');
  upBtn.type = 'button'; upBtn.id = 'deepUp'; upBtn.className = 'deep-up'; upBtn.hidden = true; upBtn.setAttribute('aria-label', 'Lift to the top');
  upBtn.innerHTML = '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16 4 5 16h7v11h8V16h7z" fill="#fff6e6" stroke="#8e5a2c" stroke-width="2.5" stroke-linejoin="round"/></svg>Up';
  upBtn.addEventListener('click', () => ride(true));
  document.body.appendChild(upBtn);

  /* ---------- the sign at the foot of the hill (two meshes, hidden when far) ---------- */
  const sign = new THREE.Group();
  {
    const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d');
    g.fillStyle = '#8e5a2c'; g.fillRect(0, 0, 256, 128); g.fillStyle = '#fff4dc'; g.fillRect(8, 8, 240, 112); g.fillStyle = '#5a6a7a'; g.fillRect(8, 8, 240, 16);
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#3b2414';
    g.font = '900 42px "Trebuchet MS", system-ui, sans-serif'; g.fillText('Deep Mine', 128, 62);
    g.font = '800 24px "Trebuchet MS", system-ui, sans-serif'; g.fillStyle = '#6b4423'; g.fillText('Dig, find, make!', 128, 100);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const wood = new THREE.MeshLambertMaterial({ color: 0x8e5a2c }), face = new THREE.MeshLambertMaterial({ map: t, emissive: 0xffffff, emissiveIntensity: 0.15 });
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.9, 0.16), wood); post.position.set(0, 0.95, 0);
    const board = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.1, 0.1), [wood, wood, wood, wood, face, wood]); board.position.set(0, 2.1, 0);
    sign.add(post, board); sign.position.set(SIGN.x, 6, SIGN.z); sign.visible = false; scene.add(sign);
  }

  /* ---------- panels: Digby's forge and the making bench ---------- */
  const panel = document.createElement('div');
  panel.className = 'mk-panel'; panel.id = 'deepPanel'; panel.hidden = true; panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-labelledby', 'deepTitle');
  document.body.appendChild(panel);
  panel.addEventListener('click', ev => { const b = ev.target.closest('button[data-act]'); if (b && !b.disabled) act(b.dataset.act, b.dataset.arg); });
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
  const btn = (cls, text, a, arg) => { const b = el('button', 'mk-btn ' + cls, text); b.type = 'button'; b.dataset.act = a; if (arg !== undefined) b.dataset.arg = arg; return b; };
  const icon = src => { const i = el('div', 'mk-icon'); if (src) { const im = el('img'); im.src = src; im.alt = ''; i.appendChild(im); } return i; };
  const name = t => (BLOCK_NAMES[t] || t);
  let note = '', shownLeft = -1;
  const PLURAL = { porthole: 'round windows', bookshelf: 'bookshelves', flowerpot: 'flower pots', toybox: 'toy boxes' };
  const made = (t, n, cap = false) => { const w = n === 1 ? name(t).toLowerCase() : (PLURAL[t] || name(t).toLowerCase() + 's'); const out = n === 1 ? (cap ? '1 ' : 'a ') + w : `${n} ${w}`; return cap ? out.replace(/ (\w)/, (m, c) => ' ' + c.toUpperCase()) : out; };

  function forgeRows() {
    const s = getSave();
    return Object.keys(SMELT).map(ore => ({ ore, bar: SMELT[ore], have: s.counts[ore] || 0, n: smeltable(s, ore) }));
  }
  function benchRows() {
    const s = getSave();
    return RECIPES.map(r => {
      const st = recipeState(s, r.id);
      const label = r.tool ? PICKS.find(p => p.id === r.tool).name : made(r.makes, r.n, true);
      return { id: r.id, label, state: st, needs: Object.entries(r.needs).map(([t, n]) => ({ t, n, have: s.counts[t] || 0 })), tool: r.tool || null, makes: r.makes || null };
    });
  }
  function render() {
    panel.hidden = !open;
    if (!open) { panel.replaceChildren(); return; }
    const s = getSave(), kids = [];
    const head = el('div', 'mk-head'); const h = el('h2', 'mk-title', open === 'forge' ? "Digby's Forge" : 'Making Bench'); h.id = 'deepTitle';
    const x = btn('mk-x', '×', 'close'); x.setAttribute('aria-label', 'Close');
    head.append(h, x); kids.push(head);
    if (open === 'forge') {
      kids.push(el('p', 'dp-say', `${SMELT_N} ore make 1 bar. Bars sell for more!`));
      const f = s.deep && s.deep.forge;
      if (f) {
        const left = forgeLeft(s, Date.now()), total = f.n * 3;
        kids.push(el('p', 'dp-need', `Melting ${blockWords(f.bar, f.n)}...`));
        const bar = el('div', 'dp-bar'); const i = el('i'); i.style.width = `${Math.round(100 * (1 - left / Math.max(1, total)))}%`; bar.appendChild(i); kids.push(bar);
      }
      for (const r of forgeRows()) {
        const row = el('div', 'mk-row'); row.append(icon(iconFor(r.ore)));
        const mid = el('div', 'mk-mid'); mid.append(el('div', 'mk-have', `${name(r.ore)}: ${r.have}`), el('div', 'dp-need', r.n ? `Makes ${blockWords(r.bar, r.n)}` : `Dig ${SMELT_N} to make a bar`));
        row.append(mid, btn('mk-go', 'Melt', 'melt', r.ore)); row.lastChild.disabled = !r.n || !!f;
        kids.push(row);
      }
    } else {
      kids.push(el('p', 'dp-say', 'Make picks and things for your house.'));
      for (const r of benchRows()) {
        const row = el('div', 'mk-row mk-item' + (r.state === 'ok' ? '' : ' off'));
        row.append(icon(r.tool ? itemIcon('pick-' + r.tool) : iconFor(r.makes)));
        const mid = el('div', 'mk-mid'); mid.append(el('div', 'mk-have', r.label));
        const need = el('div', 'dp-need');
        if (r.state === 'have') need.textContent = 'You have this.';
        else if (r.state === 'locked') need.textContent = 'Get the pick before it first.';
        else r.needs.forEach((q, k) => { const b = el('b', q.have < q.n ? 'short' : '', blockWords(q.t, q.n)); if (k) need.append(', '); need.append(b); });
        mid.append(need);
        const go = btn('mk-go', 'Make', 'make', r.id); go.disabled = r.state !== 'ok';
        row.append(mid, go); kids.push(row);
      }
    }
    if (note) kids.push(el('p', 'mk-result', note));
    panel.replaceChildren(...kids);
  }
  function openPanel(which) { if (spell && spell.snapshot().open) return 'busy'; open = which; note = ''; hud.hideTalk && hud.hideTalk(); render(); return which; }
  function closePanel() { if (!open) return; open = null; note = ''; render(); }
  function act(name_, arg) {
    if (name_ === 'close') return closePanel();
    if (!open) return null;
    const s = getSave();
    if (name_ === 'melt' && open === 'forge') {
      const n = startSmelt(s, arg, Date.now()); if (!n) return null;
      commit(n); note = 'The forge is hot!'; burst(new THREE.Vector3(103.5, 8, 34.5), 12); render(); return 'melting';
    }
    if (name_ === 'make' && open === 'bench') {
      const n = make(s, arg); if (!n) return null;
      const r = RECIPES.find(q => q.id === arg);
      commit(n, r.makes ? { pop: r.makes } : {});
      note = r.tool ? `A ${PICKS.find(p => p.id === r.tool).name}! Now you can dig deeper.` : `You made ${made(r.makes, r.n)}! Put ${r.n > 1 ? 'them' : 'it'} in your house.`;
      burst(new THREE.Vector3(player.x, player.y + 1.6, player.z), 24); render(); return 'made';
    }
    return null;
  }

  /* ---------- each frame ---------- */
  let signT = 0;
  function update(dt) {
    const fx = Math.floor(player.x), fz = Math.floor(player.z), fy = Math.floor(player.y + 0.01);
    cutWant = inHill(fx, fz) && fy <= DEEP.yTop ? fy + 1 : 99;
    cutT -= dt;
    if (cutWant !== CUT.y && cutT <= 0) {
      Object.assign(CUT, { x0: DEEP.x0, x1: DEEP.x1, z0: DEEP.z0, z1: DEEP.z1, y: cutWant });
      rebuildHill(); cutT = 0.15;
    }
    if (underground()) {   // look down into the dig so the hero always shows
      const cam = controls.cam, k = 1 - Math.exp(-dt * 4);
      if (cam.pitch < 1.0) cam.pitch += (1.0 - cam.pitch) * k;
      if (cam.dist > 12) cam.dist += (12 - cam.dist) * k;
    }
    upBtn.hidden = !underground();
    forgeT -= dt;
    if (forgeT <= 0) {
      forgeT = 0.5;
      const s = getSave();
      if (s.deep && s.deep.forge) {
        const c = collect(s, Date.now());
        if (c) { commit(c.save, { pop: c.bar }); toast(`Ding! Your ${blockWords(c.bar, c.n).replace(/^\d+ /, '')} ${c.n > 1 ? 'are' : 'is'} ready.`, 3); if (open === 'forge') render(); }
        else if (open === 'forge') { const l = forgeLeft(s, Date.now()); if (l !== shownLeft) { shownLeft = l; render(); } }
      }
      if (inMine(player.x, player.z) && pickTier(s) >= 1) { const b = seeOnce(s, 'tip'); if (b.first) { commit(b.save); say(DEEP_LINES.tip); } }
      if (Math.hypot(player.x - LIFT_FOOT.x, player.z - LIFT_FOOT.z) < 7) { const b = seeOnce(getSave(), 'welcome'); if (b.first) { commit(b.save); say(DEEP_LINES.welcome); } }
      if (open && Math.hypot(player.x - (open === 'forge' ? 104 : 118), player.z - 34.5) > 8) closePanel();
    }
    signT -= dt;
    if (signT <= 0) { signT = 0.5; sign.visible = Math.hypot(camera.position.x - SIGN.x, camera.position.z - SIGN.z) <= 52; }
  }

  const api = {
    get snap() {
      const s = getSave();
      return { day: s.deep.day, dug: s.deep.dug.length, forge: s.deep.forge ? { ...s.deep.forge } : null, cut: CUT.y, up: !upBtn.hidden, digs, panel: open, note, puzzle: lastPuzzle ? { ...lastPuzzle } : null,
        forgeRows: open === 'forge' ? forgeRows() : [], benchRows: open === 'bench' ? benchRows().map(r => ({ id: r.id, state: r.state })) : [] };
    },
    tap: (x, y, z, n) => tap({ x, y, z, n: n || [0, 1, 0] }),
    dig: (x, y, z) => dig(x, y, z, Math.floor(player.y + 0.01)),
    ride, up: () => upBtn.click(), refill,
    open: w => openPanel(w), act,
    setDay(d) { dayOverride = d || null; return day(); },
    puzzle: p => askPuzzle(p),
  };
  return { tap, update, refill, api, closePanel, get panelOpen() { return !!open; } };
}
