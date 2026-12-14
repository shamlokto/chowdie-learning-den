/* Den Island minimap rules: pure (no DOM, no three.js). The mark registry, world-to-map maths, the map colours, the
   home-side flood and the guide ("go here") logic. North (world -z) is always up; map x = world x, map y = world z.

   Other streams add a place with one line:
     addMark({ id: 'forge', name: 'Forge', icon: '🔥', x: 110, z: 26, open: save => !!save.unlocks.boulder });
   id: unique; name: a short name for the big map (a child reads it); icon: one emoji; x, z: the spot a guide walks to
   (standing ground); open(save): true when this child may be guided there (a locked one is hidden on the big map);
   mini: true to show it on the small corner map too (keep that list short). */
import { N, BRIDGE, VILLAGE, STALLS, BOARD, LEARN, ARENA, CANYON, ROBOT_ZONES } from './layout.js';
import { PLOT, PLOTS, plotOpen } from './state.js';
import { LIFT_FOOT, FORGE_CELLS, BENCH_CELLS } from './deep.js';
import { RUMBLE } from './rumble.js';
import { REGION_NAME, REGION_COLOR, LAIRS, CHAPTER_REGION, lairOpen as defaultLairOpen, regionAt } from './regions.js';

export const ARRIVE = 3;   // within this many blocks of a mark the guide is done
const bridgeFixed = save => !!(save && save.unlocks && Array.isArray(save.unlocks.bridge) && save.unlocks.bridge.length >= BRIDGE.cells.length);
const always = () => true;
const mid = (a, b) => (a + b + 1) / 2;   // the middle of cells a..b

export const MARKS = [];
/* adds (or replaces, by id) a mark; returns it, or null when it is not a usable mark */
export function addMark(m) {
  if (!m || typeof m.id !== 'string' || !m.id || !Number.isFinite(m.x) || !Number.isFinite(m.z)) return null;
  const i = MARKS.findIndex(k => k.id === m.id);   // a mark added again keeps what the new one leaves out (say, mini)
  const mark = { mini: false, open: always, icon: '📍', ...(i >= 0 ? MARKS[i] : {}), ...m, name: String(m.name || m.id) };
  if (typeof mark.open !== 'function') mark.open = always;
  if (i >= 0) MARKS[i] = mark; else MARKS.push(mark);
  return mark;
}
export const removeMark = id => { const i = MARKS.findIndex(k => k.id === id); if (i >= 0) MARKS.splice(i, 1); return i >= 0; };

/* ---------- the places (more marks: other streams call addMark) ---------- */
addMark({ id: 'home', name: 'Home', icon: '🏠', x: PLOT.x0 + PLOT.w / 2, z: PLOT.z0 + PLOT.d / 2, mini: true });
addMark({ id: 'bridge', name: 'Bridge', icon: '🌉', x: BRIDGE.cells[0][0] + 1, z: mid(BRIDGE.cells[0][2], BRIDGE.cells[BRIDGE.cells.length - 1][2]), mini: true });
addMark({ id: 'village', name: 'Village', icon: '⛲', x: VILLAGE.x, z: VILLAGE.z, mini: true, open: bridgeFixed });
addMark({ id: 'shop', name: "Mommy's shop", icon: '🛒', x: mid(STALLS.shop.x0, STALLS.shop.x1), z: mid(STALLS.shop.z0, STALLS.shop.z1), open: bridgeFixed });
addMark({ id: 'board', name: 'Quest board', icon: '📋', x: BOARD.x - 1.5, z: BOARD.z, open: bridgeFixed });
addMark({ id: 'mine', name: 'Mine', icon: '⛏️', x: CANYON.x0 + 1, z: mid(CANYON.z0, CANYON.z1), mini: true, open: bridgeFixed });
const LEARN_ICON = { story: '📖', pond: '🏮', bugs: '🐞' };
for (const p of LEARN) addMark({ id: p.id, name: p.name, icon: LEARN_ICON[p.id] || '📚', x: p.hx, z: p.hz, open: bridgeFixed });
addMark({ id: 'arena', name: 'Arena', icon: '🏟️', x: ARENA.x, z: ARENA.z, open: bridgeFixed });
const PLOT_ICON = { meadow: '🌼', garden: '🌷', beach: '🏖️' };
for (const [id, p] of Object.entries(PLOTS)) addMark({ id: 'plot-' + id, name: p.name, icon: PLOT_ICON[id] || '🧱', x: p.x0 + p.w / 2, z: p.z0 + p.d / 2, open: s => plotOpen(s, id) });
/* the Deep Mine (north-east): the lift at the hill's foot, Digby's forge and the making bench beside it */
addMark({ id: 'deep', name: 'Deep Mine', icon: '⛰️', x: LIFT_FOOT.x, z: LIFT_FOOT.z + 2, mini: true, open: bridgeFixed });
addMark({ id: 'forge', name: 'Forge', icon: '🔥', x: FORGE_CELLS[0][0] + 1, z: FORGE_CELLS[0][2] + 2.5, open: bridgeFixed });
addMark({ id: 'bench', name: 'Bench', icon: '🔨', x: BENCH_CELLS[0][0] + 1, z: BENCH_CELLS[0][2] + 2.5, open: bridgeFixed });
/* the Robot Rumble arena (south-east) */
addMark({ id: 'rumble', name: 'Robot Rumble', icon: '🥊', x: RUMBLE.x, z: RUMBLE.z, mini: true, open: bridgeFixed });
for (const z of ROBOT_ZONES) addMark({ id: 'robots-' + z.id, name: 'Robots', icon: '🤖', x: z.x, z: z.z, open: bridgeFixed });

/* remake A: the current chapter's lair, with a star. Only the objective shows (the others stay hidden). */
const LAIR_SHORT = { meadows: 'Picnic Hill', gear: 'Workshop Yard', frost: 'Frost Pool', ink: 'Shipwreck', beacon: 'Beacon Top' };
export function objectiveRegion(save) {
  const ch = save && save.saga ? save.saga.ch | 0 : 0;
  if (ch >= 5 || !bridgeFixed(save)) return null;
  if (defaultLairOpen(save, 'beacon')) return 'beacon';
  return ch >= 1 && ch <= 4 ? CHAPTER_REGION[ch] : null;
}
for (const r of Object.keys(LAIR_SHORT)) if (LAIRS[r]) addMark({ id: 'lair-' + r, name: LAIR_SHORT[r], icon: '⭐', x: LAIRS[r].x, z: LAIRS[r].z, mini: true, open: s => objectiveRegion(s) === r });

/* the big map: region names in region colours (map spots in open ground) */
const LABEL_AT = { cove: [22, 4], village: [22, 42.5], meadows: [24, 124], gear: [67, 79], frost: [100, 5], ink: [105, 124], beacon: [101, 65] };
export const REGION_LABELS = Object.entries(LABEL_AT).map(([id, [x, z]]) => ({ id, name: REGION_NAME[id], color: REGION_COLOR[id], x, z }));
/* the marks the big map shows: locked ones are hidden, not grey (home and the guide's target always show), and the
   robot spots fold to one per region */
export function bigMarks(marks, target = null) {
  const robots = new Set();
  return marks.filter(m => {
    if (m.id === target || m.id === 'home') return true;
    if (!m.open) return false;
    if (m.id.startsWith('robots-')) { const r = regionAt(m.x, m.z); if (robots.has(r)) return false; robots.add(r); }
    return true;
  });
}

/* every mark with open worked out for this save (a mark whose open() throws counts as locked) */
export function marksFor(save) {
  return MARKS.map(m => { let open = false; try { open = !!m.open(save); } catch (e) { open = false; } return { id: m.id, name: m.name, icon: m.icon, x: m.x, z: m.z, mini: !!m.mini, open }; });
}
export const markById = id => MARKS.find(m => m.id === id) || null;

/* ---------- maths ---------- */
export const toMap = (x, z, size) => ({ x: x / N * size, y: z / N * size });
export const fromMap = (px, py, size) => ({ x: px / size * N, z: py / size * N });
/* the hero's face (main.js: face = atan2(dx, dz), 0 = facing +z = south) as a clockwise turn in degrees of an arrow
   drawn pointing up (north) */
export function arrowDeg(face) { const d = (180 - face * 180 / Math.PI) % 360; return d < 0 ? d + 360 : d; }
/* the world turn (like face) that looks from one spot to another */
export const headingTo = (from, to) => Math.atan2(to.x - from.x, to.z - from.z);

/* ---------- colours: the top block of a column, seen from above ---------- */
const PAL = {
  1: [108, 192, 74], 2: [150, 104, 64], 3: [240, 220, 154], 4: [150, 150, 150], 5: [132, 92, 52], 6: [62, 150, 58], 7: [201, 139, 76],
  8: [150, 110, 70], 9: [76, 170, 70], 10: [170, 160, 150], 11: [230, 90, 80], 12: [255, 210, 70], 13: [232, 214, 180], 14: [235, 200, 120],
  15: [181, 82, 59], 16: [190, 230, 245], 17: [208, 97, 63], 18: [255, 220, 120], 19: [240, 120, 170], 20: [170, 170, 165],
  21: [96, 90, 96], 22: [190, 150, 90], 23: [46, 120, 52], 24: [255, 190, 60], 25: [170, 150, 240],
  26: [120, 110, 100], 27: [100, 92, 88], 28: [80, 74, 84], 29: [220, 170, 70], 30: [180, 170, 230], 31: [150, 130, 105],
  32: [220, 60, 60], 33: [60, 110, 220], 34: [250, 210, 60], 35: [245, 245, 245], 36: [118, 196, 84], 37: [150, 104, 64],
  /* remake A: snow, blossom, ink, canyon rock, glow, the falls, cogs, banners */
  38: [240, 246, 255], 39: [246, 166, 193], 40: [141, 104, 212], 41: [233, 150, 74], 42: [255, 212, 90], 43: [110, 200, 240], 44: [93, 95, 107],
  60: [108, 192, 74], 61: [150, 140, 130],
  45: [246, 166, 193], 46: [233, 150, 74], 47: [143, 211, 244], 48: [155, 123, 216], 49: [255, 212, 90],
};
export const WATER = [70, 170, 220], DEEP = [40, 120, 190];
/* [r, g, b] for a column: top is world.top (the height above its top block), id the top block, west/north the
   neighbours' tops (a little light from the north-west shows the hills) */
export function colourOf(id, top, sea, west = top, north = top) {
  if (top <= sea || !id) { const k = Math.max(0, Math.min(1, (sea - top) / 3)); return WATER.map((c, i) => Math.round(c + (DEEP[i] - c) * k)); }
  const base = PAL[id] || [140, 140, 140];
  const lift = (top - sea - 2) * 0.03 + ((top - west) + (top - north)) * 0.06;
  const f = Math.max(0.6, Math.min(1.35, 1 + lift));
  return base.map(c => Math.max(0, Math.min(255, Math.round(c * f))));
}

/* ---------- the home side: which columns join the home island without the bridge ---------- */
export const SIDE = { WATER: 0, HOME: 1, BRIDGE: 2, MAIN: 3 };
/* tops: Uint8Array-like of N*N column tops (index z * n + x); land is top > sea. Flood 4-way from start over land,
   never through a bridge cell. Returns a Uint8Array of SIDE values. */
export function sides(tops, n, sea, start, bridgeCells = BRIDGE.cells) {
  const out = new Uint8Array(n * n), bridge = new Set(bridgeCells.map(c => c[2] * n + c[0]));
  for (let i = 0; i < n * n; i++) out[i] = bridge.has(i) ? SIDE.BRIDGE : tops[i] > sea ? SIDE.MAIN : SIDE.WATER;
  const s = Math.floor(start.z) * n + Math.floor(start.x);
  if (out[s] !== SIDE.MAIN) return out;
  const stack = [s]; out[s] = SIDE.HOME;
  while (stack.length) {
    const i = stack.pop(), x = i % n, z = (i - x) / n;
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, nz = z + dz; if (nx < 0 || nz < 0 || nx >= n || nz >= n) continue;
      const j = nz * n + nx; if (out[j] === SIDE.MAIN) { out[j] = SIDE.HOME; stack.push(j); }
    }
  }
  return out;
}

/* ---------- the guide ---------- */
/* the bridge ends a guide walks to first when the hero and the place are on different sides of the strait */
const bx = BRIDGE.cells[0][0] + 1, bz0 = Math.min(...BRIDGE.cells.map(c => c[2])), bz1 = Math.max(...BRIDGE.cells.map(c => c[2]));
export const BRIDGE_N = { x: bx, z: bz0 - 1.5 }, BRIDGE_S = { x: bx, z: bz1 + 2.5 };
/* a guide to a mark id for this save: { id, name, icon, x, z }, or null when the mark is unknown or not open */
export function startGuide(save, id) {
  const m = marksFor(save).find(k => k.id === id);
  return m && m.open ? { id: m.id, name: m.name, icon: m.icon, x: m.x, z: m.z } : null;
}
/* where to walk next: the place itself, or the bridge end first. sideAt(x, z) gives a SIDE. */
export function nextStop(hero, target, sideAt) {
  const hs = sideAt(hero.x, hero.z), ts = sideAt(target.x, target.z);
  if (hs === SIDE.HOME && ts === SIDE.MAIN) return BRIDGE_N;
  if (hs === SIDE.MAIN && ts === SIDE.HOME) return BRIDGE_S;
  return { x: target.x, z: target.z };
}
/* one look at the guide: { arrived, stop, heading, dist } (dist to the place itself) */
export function guideStep(guide, hero, sideAt = () => SIDE.MAIN) {
  if (!guide) return null;
  const dist = Math.hypot(guide.x - hero.x, guide.z - hero.z);
  if (dist <= ARRIVE) return { arrived: true, stop: { x: guide.x, z: guide.z }, heading: headingTo(hero, guide), dist };
  const stop = nextStop(hero, guide, sideAt);
  return { arrived: false, stop, heading: headingTo(hero, stop), dist };
}

/* ---------- the big map: spread labels so none sits on another ----------
   items: [{ x, y }] (px, the true spots); w, h: a label's box; size: the map's side. Returns [{ x, y }] label centres,
   each as near its spot as it can be, inside the map.
   opts.avoid: [{ x0, y0, x1, y1 }] boxes no label may cover (the region names); opts.maxMove: a label that finds no
   free room within this many px of its spot is dropped (null in the list) instead of sitting on another one; an item
   with keep: true is never dropped (the goal, home). */
export function spread(items, w, h, size, step = 4, opts = {}) {
  const avoid = opts.avoid || [], maxMove = Number.isFinite(opts.maxMove) ? opts.maxMove : Infinity;
  const lo = [w / 2, h / 2], hi = [size - w / 2, size - h / 2];
  const offs = [];   // candidate offsets, nearest first
  const R = Math.ceil(size / step);
  for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) offs.push([i * step, j * step, i * i + j * j]);
  offs.sort((a, b) => a[2] - b[2]);
  const placed = [], out = new Array(items.length);
  const free = (x, y) => placed.every(p => Math.abs(p.x - x) >= w || Math.abs(p.y - y) >= h)
    && avoid.every(b => x + w / 2 <= b.x0 || x - w / 2 >= b.x1 || y + h / 2 <= b.y0 || y - h / 2 >= b.y1);
  for (let k = 0; k < items.length; k++) {   // in list order: the first marks (home, the bridge, the village) keep their spots
    const it = items[k];
    const cx = Math.max(lo[0], Math.min(hi[0], it.x)), cy = Math.max(lo[1], Math.min(hi[1], it.y));
    let best = null;
    for (const [dx, dy] of offs) {
      const x = cx + dx, y = cy + dy;
      if (x < lo[0] || y < lo[1] || x > hi[0] || y > hi[1]) continue;
      if (!it.keep && Math.hypot(x - it.x, y - it.y) > maxMove) continue;
      if (free(x, y)) { best = { x, y }; break; }
    }
    if (!best && maxMove < Infinity && !it.keep) { out[k] = null; continue; }   // no room near its spot: left off (a phone's small map)
    best = best || { x: cx, y: cy };   // no room at all: sit on the spot
    placed.push(best); out[k] = best;
  }
  return out;
}

/* ---------- the big map on a phone (a small map): fewer places ----------
   Below this side (px) the big map is "small": region names, the hero, the goal and a few icons without words. */
export const SMALL_MAP = 520;
/* the marks a small map shows, most wanted first: the guide's target, the current goal's star, home, then the places
   that also sit on the corner map (mini). Everything else is left to the corner map and the big map on a bigger screen. */
export function smallMarks(marks, target = null) {
  const rank = m => m.id === target ? 0 : m.id.startsWith('lair-') ? 1 : m.id === 'home' ? 2 : 3;
  return bigMarks(marks, target).filter(m => rank(m) < 3 || m.mini).sort((a, b) => rank(a) - rank(b));
}
