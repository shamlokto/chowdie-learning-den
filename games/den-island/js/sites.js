/* Den Island ghost-build rules: pure (no DOM, no three.js). A "site" is a set of cells that children fill with blocks:
   the house (save.house.current), the bridge, and the two repairs. Every function returns new objects and never mutates its input.
   Site ids: 'house', 'bridge', 'repair:mango', 'repair:toffee'. A cell is {i, x, y, z, type} in world coordinates. */
import { ORIGIN as PLOT, BLOCK_TYPES, spend, addCoins, award } from './state.js';   // the house plan sits at the home plot's ORIGIN
import { BRIDGE, REPAIRS, GATE } from './layout.js';

export const REPAIR_CENTS = 100;
export const CHEST_CENTS = 200;
const ORDER = ['stone', 'brick', 'plank', 'glass', 'roof'];

/* ---------- blueprints (plot-relative) ---------- */
function build(id, name, x0, x1, z0, z1, door, layers) {
  const ring = [];
  for (let dz = z0; dz <= z1; dz++) for (let dx = x0; dx <= x1; dx++) if (dx === x0 || dx === x1 || dz === z0 || dz === z1) ring.push([dx, dz]);
  const cells = [];
  layers.forEach((L, dy) => {
    const spots = L.fill === 'cap' ? [...Array((x1 - x0 + 1) * (z1 - z0 + 1)).keys()].map(n => [x0 + (n % (x1 - x0 + 1)), z0 + Math.floor(n / (x1 - x0 + 1))]) : ring;
    for (const [dx, dz] of spots) {
      if (dy <= 1 && dx === door[0] && dz === door[1]) continue;
      const w = (L.glass || []).some(g => g[0] === dx && g[1] === dz);
      const t = L.rows ? L.rows[dz] : L.type;
      if (t === undefined) continue;
      cells.push([dx, dy, dz, w ? 'glass' : t]);
    }
  });
  return { id, name, cells };
}
export const BLUEPRINTS = {
  cottage: (() => {
    const bp = build('cottage', 'Cottage', 0, 4, 0, 2, [2, 2], [
      { type: 'stone' }, { type: 'brick', glass: [[0, 1], [4, 1]] }, { type: 'plank', glass: [[1, 2], [3, 2]] }]);
    // dy3: rows dz 0 and 2 roof, row dz 1 plank; dy4: row dz 1 roof (over the inside, so these are full rows, not rings)
    for (let dx = 0; dx <= 4; dx++) { bp.cells.push([dx, 3, 0, 'roof'], [dx, 3, 1, 'plank'], [dx, 3, 2, 'roof'], [dx, 4, 1, 'roof']); }
    return bp;
  })(),
  tall: build('tall', 'Tall House', 3, 7, 4, 7, [5, 7], [
    { type: 'stone' }, { type: 'brick', glass: [[3, 5], [7, 5]] }, { type: 'brick', glass: [[3, 5], [7, 5]] },
    { type: 'plank', glass: [[3, 5], [7, 5]] }, { type: 'roof', fill: 'cap' }]),
};

/* ---------- sites ---------- */
const isInt = n => Number.isInteger(n);
const CLONE = s => structuredClone(s);
const houseId = save => (BLUEPRINTS[save.house.current] ? save.house.current : 'cottage');
const repairId = site => (typeof site === 'string' && site.startsWith('repair:') && Object.prototype.hasOwnProperty.call(REPAIRS, site.slice(7)) ? site.slice(7) : null);
const SITES = ['house', 'bridge', 'repair:mango', 'repair:toffee'];

export function siteCells(save, siteId) {
  if (siteId === 'house') return BLUEPRINTS[houseId(save)].cells.map(([dx, dy, dz, type], i) => ({ i, x: dx + PLOT.x, y: dy + PLOT.y, z: dz + PLOT.z, type }));
  if (siteId === 'bridge') return BRIDGE.cells.map(([x, y, z], i) => ({ i, x, y, z, type: BRIDGE.type }));
  const r = repairId(siteId);
  return r ? REPAIRS[r].map(([x, y, z, type], i) => ({ i, x, y, z, type })) : [];
}
/* the stored list for a site, or null for an unknown site */
function listOf(save, siteId) {
  if (siteId === 'house') return save.house.filled[houseId(save)] || [];
  if (siteId === 'bridge') return save.unlocks.bridge;
  const r = repairId(siteId);
  return r ? save.village.repairs[r] : null;
}
/* unique whole indexes inside the site; anything past its length (or junk) is ignored */
export function filledOf(save, siteId) {
  const n = siteCells(save, siteId).length, l = listOf(save, siteId);
  return l ? [...new Set(l.filter(i => isInt(i) && i >= 0 && i < n))] : [];
}
export function siteNeeds(save, siteId) {
  const f = new Set(filledOf(save, siteId)), out = {};
  for (const c of siteCells(save, siteId)) if (!f.has(c.i)) out[c.type] = (out[c.type] || 0) + 1;
  return out;
}
export function siteDone(save, siteId) {
  const n = siteCells(save, siteId).length;
  return n > 0 && filledOf(save, siteId).length === n;
}
/* wave 3: the Toffee bump repair is open once a robot has bumped the house and until it is filled */
export const bumpOpen = save => !!(save.robotQuest && save.robotQuest.bumped) && !siteDone(save, 'repair:toffee2');
export function allNeeds(save) {
  const out = {}, add = n => { for (const [t, v] of Object.entries(n)) out[t] = (out[t] || 0) + v; };
  if (!save.house.done.includes(houseId(save))) add(siteNeeds(save, 'house'));
  for (const s of SITES.slice(1)) add(siteNeeds(save, s));
  if (bumpOpen(save)) add(siteNeeds(save, 'repair:toffee2'));   // wave 3: only after the bump, until it is fixed
  if (!save.unlocks.gate) add({ stone: GATE.stone });
  return out;
}

/* ---------- clashes and refusals ---------- */
const plotBlockAt = (save, x, y, z) => save.plot.find(b => b[0] === x - PLOT.x && b[1] === y - PLOT.y && b[2] === z - PLOT.z);
export function clashes(save) {
  const f = new Set(filledOf(save, 'house')), out = [];
  for (const c of siteCells(save, 'house')) {
    if (f.has(c.i)) continue;
    const b = plotBlockAt(save, c.x, c.y, c.z);
    if (b) out.push([c.x, c.y, c.z, b[3]]);
  }
  return out;
}
/* Support rule: a cell can be filled only when it is on the site's bottom row, or the site cell directly below it is filled, or (no site
   cell below: lintels, the middle plank row, the roof cap) a horizontally adjacent site cell in the same row is filled. A cell with no
   site cell below and no horizontal neighbour at all (it hangs on the wall or edge of its site) counts as supported. */
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
function supported(save, siteId, c) {
  const cells = siteCells(save, siteId), f = new Set(filledOf(save, siteId));
  const at = new Map(cells.map(k => [k.x + ',' + k.y + ',' + k.z, k]));
  if (c.y === Math.min(...cells.map(k => k.y))) return true;
  const below = at.get(c.x + ',' + (c.y - 1) + ',' + c.z);
  if (below) return f.has(below.i);
  const side = DIRS.map(([a, b]) => at.get((c.x + a) + ',' + c.y + ',' + (c.z + b))).filter(Boolean);
  return side.length === 0 || side.some(k => f.has(k.i));
}
export const SUPPORT_LINE = 'That block needs something under it first.';

/* null when the fill is allowed, else why not: 'wrong' (bad index, site or type, or not the cell's type), 'filled', 'clash', 'support', 'empty' */
export function whyNot(save, siteId, i, type) {
  const cells = siteCells(save, siteId);
  if (!isInt(i) || i < 0 || i >= cells.length || !BLOCK_TYPES.includes(type)) return 'wrong';
  const c = cells[i];
  if (filledOf(save, siteId).includes(i)) return 'filled';
  if (siteId === 'house' && plotBlockAt(save, c.x, c.y, c.z)) return 'clash';
  if (!supported(save, siteId, c)) return 'support';
  if (c.type !== type) return 'wrong';
  if (!(save.counts[type] >= 1)) return 'empty';
  return null;
}
function setFilled(s, siteId, list) {
  if (siteId === 'house' && !s.house.filled[houseId(s)]) s.house.filled[houseId(s)] = [];
  const l = listOf(s, siteId);
  l.length = 0; l.push(...list);
}
export function fillCell(save, siteId, i, type) {
  if (whyNot(save, siteId, i, type) !== null) return null;
  const s = spend(save, type, 1);
  if (!s) return null;
  setFilled(s, siteId, [...filledOf(s, siteId), i]);
  return s;
}

/* Undo: null when allowed, else 'wrong' (bad index or site), 'notfilled', 'done' (a finished site is never undone), 'holds' (a filled cell sits on it). */
export function whyNotUndo(save, siteId, i) {
  const cells = siteCells(save, siteId);
  if (!isInt(i) || i < 0 || i >= cells.length) return 'wrong';
  const f = filledOf(save, siteId);
  if (!f.includes(i)) return 'notfilled';
  const r = repairId(siteId);
  if (siteDone(save, siteId) || (siteId === 'house' && save.house.done.includes(houseId(save))) || (r && save.village.thanked.includes(r))) return 'done';
  const c = cells[i];
  if (cells.some(k => k.x === c.x && k.y === c.y + 1 && k.z === c.z && f.includes(k.i))) return 'holds';
  return null;
}
/* removes a filled cell and gives its block back (counts +1); never touches coins or completion flags */
export function unfillCell(save, siteId, i) {
  if (whyNotUndo(save, siteId, i) !== null) return null;
  const type = siteCells(save, siteId)[i].type;
  const s = award(save, type, 1);
  setFilled(s, siteId, filledOf(s, siteId).filter(n => n !== i));
  return s;
}

/* ---------- finishing ---------- */
export function finishHouse(save) {
  const s = CLONE(save), id = houseId(s);
  if (!siteDone(s, 'house') || s.house.done.includes(id)) return { save: s, firstTime: false };
  s.house.done.push(id);
  return { save: s, firstTime: true };
}
/* id is 'mango' or 'repair:mango' */
export function finishRepair(save, id) {
  const r = repairId(String(id).startsWith('repair:') ? id : 'repair:' + id);
  const s = CLONE(save);
  if (!r || !siteDone(s, 'repair:' + r) || s.village.thanked.includes(r)) return { save: s, firstTime: false };
  const t = addCoins(s, REPAIR_CENTS);
  t.village.thanked.push(r);
  return { save: t, firstTime: true };
}
export function openGate(save) {
  if (save.unlocks.gate || !(save.counts.stone >= GATE.stone)) return null;
  const s = spend(save, 'stone', GATE.stone);
  s.unlocks.gate = true;
  return s;
}
export function openChest(save) {
  const s = CLONE(save);
  if (s.unlocks.chest) return { save: s, firstTime: false };
  const t = addCoins(s, CHEST_CENTS);
  t.unlocks.chest = true;
  return { save: t, firstTime: true };
}

/* ---------- what the child reads ---------- */
export const WHERE = {
  stone: 'Stone comes from the Robot Path.',
  plank: 'Planks come from the Hawker Stall.',
  brick: 'Bricks come from the River.',
  star: 'Star blocks come from the question by your plot.',
  glass: 'Win windows at the Bug Garden, or buy them at the shop.',
  roof: 'Win roof tiles at the Story Tent, or buy them at the shop.',
  lantern: 'Win lanterns at Lantern Pond, or buy them at the shop.',
  flower: 'Flower bushes are sold at the village shop.',
  sunstone: 'Sun-stones are dug in the mine.',
  moongem: 'Moon gems are dug in the mine.',
  red: 'Colour blocks are a bonus for a super round at the Story Tent, Lantern Pond or Bug Garden.',
  blue: 'Colour blocks are a bonus for a super round at the Story Tent, Lantern Pond or Bug Garden.',
  yellow: 'Colour blocks are a bonus for a super round at the Story Tent, Lantern Pond or Bug Garden.',
  white: 'Colour blocks are a bonus for a super round at the Story Tent, Lantern Pond or Bug Garden.',
  land: 'Land blocks come from a super round, friendly robots, or a pack at the village shop.',
};
const PLURAL = { stone: 'stone', brick: 'bricks', plank: 'planks', glass: 'windows', roof: 'roof tiles' };
const SINGULAR = { stone: 'stone', brick: 'brick', plank: 'plank', glass: 'window', roof: 'roof tile' };
const noun = (type, n) => (n === 1 ? SINGULAR[type] : PLURAL[type]);

/* rows for the open house: what it still needs, and what the child holds */
export function checklist(save) {
  const n = siteNeeds(save, 'house');
  return ORDER.filter(t => n[t] > 0).map(t => ({ type: t, need: n[t], have: save.counts[t] }));
}
export function chowdieLine(save) {
  if (!siteDone(save, 'bridge')) {
    const n = siteNeeds(save, 'bridge').plank || 0;
    return `Let's fix the bridge to the village. It needs ${n} more ${noun('plank', n)}. ${WHERE.plank}`;
  }
  if (siteDone(save, 'house') || save.house.done.includes(houseId(save))) return 'Your house is finished! A bigger house plan is at the village shop.';
  const row = checklist(save).find(r => r.have < r.need);
  if (row) { const m = row.need - row.have; return `Your house needs ${m} more ${noun(row.type, m)}. ${WHERE[row.type]}`; }
  return 'You have all the blocks! Tap the ghost blocks to build your house.';
}
