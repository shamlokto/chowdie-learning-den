/* Den Island Deep Mine: pure rules (no DOM, no three.js). A rocky hill in the north-east that can be dug anywhere, five
   layers down. What sits in each cell comes from the date (cellKind), so the mine refills every day; the save keeps only
   the day and a bitset of the dug cells (save.deep, deepsave.js). The forge turns ore into bars; the making bench turns
   bars, finds and blocks into better picks and furniture. Every function returns a new save and never mutates its input. */
import { award, addCoins, addTool, spend, cloneSave } from './state.js';
import { pickTier, PICKS } from './mine.js';
import { deepDefault } from './deepsave.js';

/* the hill: columns x0..x1, z0..z1; rock from yMin up to yTop (its top face is the plateau, feet yTop + 1). Below yMin is
   bedrock nobody digs. The lift shaft (a 2 x 2 column on the south edge) is never dug, so the lift's top landing always
   stands. The lift's car waits at the hill's south foot. */
export const DEEP = { x0: 100, x1: 123, z0: 16, z1: 31, yMin: 5, yTop: 19 };
export const W = DEEP.x1 - DEEP.x0 + 1, D = DEEP.z1 - DEEP.z0 + 1, L = DEEP.yTop - DEEP.yMin + 1;
export const SHAFT = { x0: 110, x1: 111, z0: 30, z1: 31 };
export const LIFT_TOP = { x: 111, z: 30.6, y: DEEP.yTop + 1 };
export const LIFT_FOOT = { x: 111, z: 33.4, y: 6 };
/* the lift's frame and car, the forge and the making bench at the foot of the hill (world cells) */
export const LIFT_CELLS = { posts: [[109, 32], [112, 32]], postTop: 21, car: [[110, 32], [111, 32], [110, 33], [111, 33]] };
export const FORGE_CELLS = [[103, 6, 34], [104, 6, 34], [103, 7, 34], [104, 7, 34], [103, 8, 34], [103, 9, 34]];
export const BENCH_CELLS = [[117, 6, 34], [118, 6, 34]];
export const APRON = { x0: 98, x1: 125, z0: 32, z1: 39 };   // flat grass round the foot (no trees, no tufts)
export const SIGN = { x: 113.6, z: 36.2 };

export const inHill = (x, z) => x >= DEEP.x0 && x <= DEEP.x1 && z >= DEEP.z0 && z <= DEEP.z1;
export const inShaft = (x, z) => x >= SHAFT.x0 && x <= SHAFT.x1 && z >= SHAFT.z0 && z <= SHAFT.z1;
export const inDeep = (x, y, z) => inHill(x, z) && y >= DEEP.yMin && y <= DEEP.yTop;

/* five layers, top down: the pick tier each needs */
export const LAYERS = [
  { id: 'top', y0: 17, y1: 19, tier: 1 },
  { id: 'tough', y0: 14, y1: 16, tier: 2 },
  { id: 'deep', y0: 11, y1: 13, tier: 3 },
  { id: 'glow', y0: 8, y1: 10, tier: 4 },
  { id: 'core', y0: 5, y1: 7, tier: 5 },
];
export const layerAt = y => LAYERS.find(l => y >= l.y0 && y <= l.y1) || null;

/* finds: the block a dig gives. Puzzles ask a question (fossil and chest: Science; tablet: Chinese or English). */
export const FINDS = { copper: 'copper', silver: 'silver', gold: 'gold', crystal: 'crystal', opal: 'opal', sunstone: 'sunstone', moongem: 'moongem' };
export const PUZZLE_KINDS = ['fossil', 'chest', 'tablet'];
const TABLE = {
  top: [['copper', 0.07], ['sunstone', 0.02]],
  tough: [['copper', 0.05], ['silver', 0.05], ['sunstone', 0.015], ['tablet', 0.006]],
  deep: [['silver', 0.04], ['gold', 0.045], ['moongem', 0.02], ['fossil', 0.01], ['tablet', 0.006]],
  glow: [['gold', 0.04], ['crystal', 0.035], ['fossil', 0.015], ['tablet', 0.006], ['chest', 0.004]],
  core: [['crystal', 0.04], ['opal', 0.035], ['fossil', 0.015], ['tablet', 0.006], ['chest', 0.008]],
};
export const ROCK_STONE = 1 / 3;   // plain rock gives a stone block one dig in three

function hash(x, y, z, s) {
  let h = (x * 374761393 + y * 1103515245 + z * 668265263 + s * 1442695041) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
export const daySeed = day => { let h = 7; for (const ch of String(day || '')) h = (Math.imul(h, 31) + ch.charCodeAt(0)) | 0; return h; };

/* what is in cell (x, y, z) on `day`: 'shaft', 'rock', a FINDS id, a puzzle kind, or null (not a mine cell) */
export function cellKind(day, x, y, z) {
  if (!inDeep(x, y, z)) return null;
  if (inShaft(x, z)) return 'shaft';
  const s = daySeed(day), r = hash(x, y, z, s), l = layerAt(y);
  let acc = 0;
  for (const [k, p] of TABLE[l.id]) { acc += p; if (r < acc) return k; }
  return 'rock';
}
/* the tablet's language (ice = Chinese, fire = English) */
export const tabletElement = (day, x, y, z) => (hash(x, y, z, daySeed(day) + 5) < 0.5 ? 'ice' : 'fire');

/* ---------- the dug bitset ---------- */
const NBYTES = Math.ceil((W * D * L) / 8);
export const bitOf = (x, y, z) => ((y - DEEP.yMin) * D + (z - DEEP.z0)) * W + (x - DEEP.x0);
export function decodeDug(str) {
  const out = new Uint8Array(NBYTES);
  if (!str) return out;
  try { const bin = atob(str); for (let i = 0; i < Math.min(bin.length, NBYTES); i++) out[i] = bin.charCodeAt(i); } catch (e) { /* a damaged bitset: a full mine */ }
  return out;
}
export function encodeDug(bytes) {
  let last = bytes.length - 1; while (last >= 0 && bytes[last] === 0) last--;
  if (last < 0) return '';
  let s = ''; for (let i = 0; i <= last; i++) s += String.fromCharCode(bytes[i]);
  return btoa(s);
}
const deepOf = save => save.deep || deepDefault();
export function isDugAt(save, x, y, z) {
  if (!inDeep(x, y, z)) return false;
  const b = bitOf(x, y, z), bytes = decodeDug(deepOf(save).dug);
  return (bytes[b >> 3] & (1 << (b & 7))) !== 0;
}
/* every dug cell as [x, y, z] */
export function dugCells(save) {
  const bytes = decodeDug(deepOf(save).dug), out = [];
  for (let b = 0; b < W * D * L; b++) if (bytes[b >> 3] & (1 << (b & 7))) out.push([DEEP.x0 + (b % W), DEEP.yMin + Math.floor(b / (W * D)), DEEP.z0 + (Math.floor(b / W) % D)]);
  return out;
}

/* a new day refills the mine: the dug cells go, a smelt in progress and the lines said stay */
export function refresh(save, day) {
  const d = deepOf(save);
  if (d.day === day) return save;
  const s = cloneSave(save); s.deep = { ...deepDefault(), forge: d.forge ? { ...d.forge } : null, seen: d.seen.slice(), day };
  return s;
}

/* why a cell cannot be dug now: null (it can), 'outside', 'shaft', 'dug', 'noPick', 'tooHard' */
export function whyNot(save, x, y, z) {
  if (!inDeep(x, y, z)) return 'outside';
  if (inShaft(x, z)) return 'shaft';
  if (isDugAt(save, x, y, z)) return 'dug';
  const t = pickTier(save);
  if (t < 1) return 'noPick';
  if (t < layerAt(y).tier) return 'tooHard';
  return null;
}
export const tierFor = y => (layerAt(y) || { tier: 0 }).tier;
export const pickForTier = t => PICKS.find(p => p.tier === t) || null;

/* One tap. A block at the hero's feet level (feetY) digs a doorway: it and the block above it, so the hero can walk in;
   any other block digs alone. Returns { save, cells, gives: {type: n}, puzzle } or { why }. puzzle: { kind, x, y, z,
   element } for the first puzzle dug (the caller asks its question; see puzzlePay). */
export function digAt(save, x, y, z, feetY) {
  const why = whyNot(save, x, y, z);
  if (why) return { why };
  const day = deepOf(save).day, cells = [[x, y, z]];
  if (y === feetY && y + 1 <= DEEP.yTop && !isDugAt(save, x, y + 1, z)) cells.push([x, y + 1, z]);
  const s = cloneSave(save); s.deep = { ...deepOf(save), seen: deepOf(save).seen.slice() };
  const bytes = decodeDug(s.deep.dug), gives = {};
  let puzzle = null, out = s;
  for (const [cx, cy, cz] of cells) {
    const b = bitOf(cx, cy, cz); bytes[b >> 3] |= 1 << (b & 7);
    const k = cellKind(day, cx, cy, cz);
    let type = null;
    if (FINDS[k]) type = FINDS[k];
    else if (PUZZLE_KINDS.includes(k)) {
      if (!puzzle) puzzle = { kind: k, x: cx, y: cy, z: cz, element: k === 'tablet' ? tabletElement(day, cx, cy, cz) : 'earth' };
      if (k === 'fossil') type = 'fossil';   // a fossil is always the child's; the question pays a bonus
      else if (puzzle.x !== cx || puzzle.y !== cy) type = 'stone';   // a second puzzle in one tap (very rare): a stone
    } else if (hash(cx, cy, cz, daySeed(day) + 9) < ROCK_STONE) type = 'stone';
    if (type) { gives[type] = (gives[type] || 0) + 1; out = award(out, type, 1); }
  }
  out.deep = { ...s.deep, dug: encodeDug(bytes) };
  return { save: out, cells, gives, puzzle };
}

/* ---------- puzzles: what a question pays (res is the spell panel's result) ---------- */
export const PUZZLES = {
  fossil: { title: 'A fossil!', first: { p1: 100, p3: 125 }, retry: { p1: 50, p3: 60 }, miss: { p1: 0, p3: 0 } },
  chest: { title: 'A treasure chest!', first: { p1: 300, p3: 320 }, retry: { p1: 100, p3: 110 }, miss: { p1: 20, p3: 25 }, gem: 'crystal' },
  tablet: { title: 'A stone tablet!', first: { p1: 200, p3: 210 }, retry: { p1: 50, p3: 60 }, miss: { p1: 0, p3: 0 } },
};
export function puzzlePay(save, kind, level, res) {
  const p = PUZZLES[kind], lv = level === 'p3' ? 'p3' : 'p1';
  if (!p) return { save, cents: 0, gem: null };
  const how = res && !res.cancelled && res.firstRight ? 'first' : res && !res.cancelled && res.retryRight ? 'retry' : 'miss';
  const cents = p[how][lv];
  let s = cents > 0 ? addCoins(save, cents) : save;
  const gem = how === 'first' && p.gem ? p.gem : null;
  if (gem) s = award(s, gem, 1);
  return { save: s, cents, gem, how };
}

/* ---------- the forge: SMELT_N ore makes a bar, SECS_PER_BAR each, up to MAX_BATCH bars at a time ---------- */
export const SMELT = { copper: 'copperbar', silver: 'silverbar', gold: 'goldbar' };
export const SMELT_N = 3, SECS_PER_BAR = 3, MAX_BATCH = 5;
export const smeltable = (save, ore) => (SMELT[ore] ? Math.min(MAX_BATCH, Math.floor((save.counts[ore] || 0) / SMELT_N)) : 0);
export function startSmelt(save, ore, now) {
  const d = deepOf(save), n = smeltable(save, ore);
  if (d.forge || n < 1) return null;
  const s = spend(save, ore, n * SMELT_N);
  if (!s) return null;
  s.deep = { ...d, seen: d.seen.slice(), forge: { bar: SMELT[ore], n, done: now + n * SECS_PER_BAR * 1000 } };
  return s;
}
export const forgeLeft = (save, now) => { const f = deepOf(save).forge; return f ? Math.max(0, Math.ceil((f.done - now) / 1000)) : 0; };
/* the bars come out once the wait is over (or at once if the clock looks wrong: nothing is ever stuck in the forge) */
export function collect(save, now) {
  const d = deepOf(save), f = d.forge;
  if (!f || (now < f.done && f.done - now <= f.n * SECS_PER_BAR * 1000)) return null;
  const s = award(save, f.bar, f.n); s.deep = { ...d, seen: d.seen.slice(), forge: null };
  return { save: s, bar: f.bar, n: f.n };
}

/* ---------- the making bench ---------- */
/* tool: a pick (needs the pick before it); makes: a block type, n of them */
export const RECIPES = [
  { id: 'goldpick', tool: 'goldpick', needs: { copperbar: 2, goldbar: 2 } },
  { id: 'starpick', tool: 'starpick', needs: { silverbar: 2, crystal: 3 } },
  { id: 'door', makes: 'door', n: 2, needs: { plank: 2, copperbar: 1 } },
  { id: 'porthole', makes: 'porthole', n: 2, needs: { stone: 2, copperbar: 1 } },
  { id: 'bed', makes: 'bed', n: 1, needs: { plank: 2, silver: 2 } },
  { id: 'table', makes: 'table', n: 2, needs: { plank: 2, copper: 2 } },
  { id: 'chair', makes: 'chair', n: 2, needs: { plank: 1, copper: 2 } },
  { id: 'lamp', makes: 'lamp', n: 2, needs: { copperbar: 1, sunstone: 1 } },
  { id: 'fence', makes: 'fence', n: 4, needs: { stone: 2, copper: 1 } },
  { id: 'bookshelf', makes: 'bookshelf', n: 2, needs: { plank: 2, silver: 1 } },
  { id: 'flowerpot', makes: 'flowerpot', n: 2, needs: { stone: 2, copper: 1 } },
  { id: 'toybox', makes: 'toybox', n: 1, needs: { plank: 2, gold: 1 } },
  { id: 'clock', makes: 'clock', n: 1, needs: { stone: 2, gold: 2 } },
  { id: 'cushion', makes: 'cushion', n: 2, needs: { stone: 1, silver: 1 } },
];
export const FURNITURE = RECIPES.filter(r => r.makes).map(r => r.makes);
export const PICK_RECIPES = { goldpick: 'shiny', starpick: 'goldpick' };   // the pick each needs first
const recipeOf = id => RECIPES.find(r => r.id === id) || null;
/* 'ok', 'have' (a pick already owned), 'locked' (a pick whose earlier pick is missing) or 'short' (not enough) */
export function recipeState(save, id) {
  const r = recipeOf(id);
  if (!r) return 'locked';
  if (r.tool) {
    if (save.inventory.tools.includes(r.tool)) return 'have';
    if (!save.inventory.tools.includes(PICK_RECIPES[r.tool])) return 'locked';
  }
  return Object.entries(r.needs).every(([t, n]) => (save.counts[t] || 0) >= n) ? 'ok' : 'short';
}
export function make(save, id) {
  const r = recipeOf(id);
  if (!r || recipeState(save, id) !== 'ok') return null;
  let s = save;
  for (const [t, n] of Object.entries(r.needs)) { s = spend(s, t, n); if (!s) return null; }
  return r.tool ? addTool(s, r.tool) : award(s, r.makes, r.n);
}

/* ---------- one-time lines ---------- */
export function seeOnce(save, id) {
  const d = deepOf(save);
  if (d.seen.includes(id)) return { save, first: false };
  const s = cloneSave(save); s.deep = { ...d, seen: d.seen.concat(id) };
  return { save: s, first: true };
}
export const DEEP_LINES = {
  tip: 'Digby: I opened a Deep Mine in the north-east. Follow the east path to the big hill!',
  welcome: 'Digby: Welcome to the Deep Mine! Tap the lift to ride to the top, then dig down.',
  tooHard: 'This rock needs a better pick. Make one at the bench.',
  noPick: 'You need a pick. Mommy sells them.',
  shaft: 'That is the lift. Tap the button to ride up.',
  bottom: 'This is the very bottom of the mine.',
  refill: 'Digby: The mine is full of new rock today!',
};
export const FIND_LINES = {
  copper: 'Copper pebbles! Melt three at the forge to make a bar.',
  silver: 'Silver! Shiny and cool.',
  gold: 'Gold nuggets! Those are worth a lot.',
  crystal: 'A star crystal! Look how it sparkles.',
  opal: 'A sky opal! The rarest find in the mine.',
  fossil: 'A fossil! This was alive long, long ago.',
};
