/* Den Island game state: pure (no DOM, no three.js). Saves, level, block counts, the building plot, stage results.
   Every function returns new objects and never mutates its input. */
import { STORY_DEFAULT, salvageStory } from './story.js';

export const SAVE_VERSION = 2;
/* Version 2 (Den Island 2) adds hero, coins (integer cents), inventory, house, village and unlocks, and stores plot cells
   relative to (PLOT.x0, PLOT.y0, PLOT.z0) so the plot can move. A version 1 save is migrated with nothing lost. */
export const HEROES = ['wala', 'flamecharge'];
const HOUSES = ['cottage', 'tall'];
const REPAIR_IDS = ['mango', 'toffee', 'toffee2'];
/* The plot sits on flat grass west of the start: x 20..27, z 29..36, ground block at y 5, so building starts at y0 = 6. */
export const PLOT = { x0: 20, z0: 29, y0: 6, w: 8, d: 8, h: 6 };
export const BLOCK_TYPES = ['brick', 'glass', 'roof', 'plank', 'stone', 'lantern', 'flower', 'star', 'sunstone', 'moongem', 'red', 'blue', 'yellow', 'white'];   // append only (more-to-do M1: the colour blocks)
/* the places pay out only these (frozen: rewardFor must never change for a place and stage) */
export const REWARD_TYPES = Object.freeze(BLOCK_TYPES.slice(0, 8));
export const TOOL_IDS = ['twig', 'pebble', 'shiny', 'sword-foam', 'sword-bamboo', 'sword-star', 'staff-ice', 'staff-fire', 'staff-earth'];   // append only (wave 3: swords, staffs)
/* wave 3: the robot kinds (bestiary) */
export const KIND_IDS = ['tidybot', 'beepbeep', 'frostbot', 'sparkbot', 'clunkbot', 'wobblebot'];
export const POTION_IDS = ['zoom', 'bouncy', 'glow'];
export const PER_CORRECT = 1;
export const PLACES = ['robot', 'hawker', 'river'];
/* Stages are stored per place as whole numbers. P1 stages are 1, 2, 3 ...; a P3 stage is stored as the stage the child sees
   + P3_BASE[place], so the two levels never share a tick. The base must be at least that place's number of P1 stages.
   robot and hawker use 4 (frozen: existing saves and star keys depend on it); the river has five P1 stages, so it uses 5
   (its P3 stages are stored 6-8). Every place reads its base from P3_BASE. */
const KNOWN = ['willis', 'megan', 'daddy', 'mommy'];
const LEVELS = ['p1', 'p3'];
const REWARD_N = 5;

export const childKey = denUser => 'denIsland:' + (KNOWN.includes(denUser) ? denUser : 'guest');
export const defaultLevel = denUser => (denUser === 'willis' ? 'p1' : denUser === 'megan' ? 'p3' : null);
export const defaultHero = denUser => (denUser === 'willis' ? 'wala' : denUser === 'megan' ? 'flamecharge' : null);

export function emptySave(level, hero = null) {
  const counts = {};
  for (const t of BLOCK_TYPES) counts[t] = 0;
  const places = {};
  for (const p of PLACES) places[p] = { passed: [] };
  return {
    version: SAVE_VERSION, level: level === undefined ? null : level, hero: HEROES.includes(hero) ? hero : null, coins: 0,
    counts, plot: [], places,
    inventory: { tools: [], potions: [] },
    house: { current: 'cottage', owned: ['cottage'], filled: { cottage: [] }, done: [] },
    village: { repairs: { mango: [], toffee: [], toffee2: [] }, thanked: [] },
    unlocks: { bridge: [], gate: false, chest: false, boulder: false },
    mine: { rock: [], ore: [], seen: [] },
    story: { opened: STORY_DEFAULT.opened, seen: STORY_DEFAULT.seen.slice() },
    robots: { rebooted: [] },
    bestiary: { seen: [], fixed: [] },
    robotQuest: { started: false, bumped: false, bossDone: false, said: [] },
  };
}

const isInt = n => Number.isInteger(n);
const isObj = o => o !== null && typeof o === 'object' && !Array.isArray(o);
const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const ints = a => [...new Set(Array.isArray(a) ? a.filter(n => isInt(n) && n >= 0) : [])];
const clone = s => ({
  version: s.version, level: s.level, hero: s.hero, coins: s.coins, counts: { ...s.counts }, plot: s.plot.map(b => b.slice()),
  places: Object.fromEntries(PLACES.map(p => [p, { passed: s.places[p].passed.slice() }])),
  inventory: { tools: s.inventory.tools.slice(), potions: s.inventory.potions.slice() },
  house: { current: s.house.current, owned: s.house.owned.slice(), done: s.house.done.slice(),
    filled: Object.fromEntries(Object.entries(s.house.filled).map(([k, v]) => [k, v.slice()])) },
  village: { repairs: Object.fromEntries(REPAIR_IDS.map(r => [r, (s.village.repairs[r] || []).slice()])), thanked: s.village.thanked.slice() },
  unlocks: { bridge: s.unlocks.bridge.slice(), gate: s.unlocks.gate, chest: s.unlocks.chest, boulder: s.unlocks.boulder === true },
  mine: s.mine ? { rock: s.mine.rock.slice(), ore: s.mine.ore.slice(), seen: s.mine.seen.slice() } : { rock: [], ore: [], seen: [] },
  story: salvageStory(s.story),
  robots: { rebooted: s.robots ? s.robots.rebooted.slice() : [] },
  bestiary: s.bestiary ? { seen: s.bestiary.seen.slice(), fixed: s.bestiary.fixed.slice() } : { seen: [], fixed: [] },
  robotQuest: s.robotQuest ? { ...s.robotQuest, said: s.robotQuest.said.slice() } : { started: false, bumped: false, bossDone: false, said: [] },
});
export const cloneSave = s => clone(s);

/* v1 -> v2: plot cells inside PLOT move to plot-relative coordinates (cells outside are dropped, as salvage always did);
   level, counts and places are copied exactly as stored (P3 stages keep their P3_BASE numbers); the new fields start empty. */
export function migrate(v1) {
  if (!isObj(v1) || v1.version !== 1 || !Array.isArray(v1.plot)) return null;
  const plot = v1.plot.filter(b => Array.isArray(b) && b.length === 4 && inPlot(b[0], b[1], b[2]))
    .map(b => [b[0] - PLOT.x0, b[1] - PLOT.y0, b[2] - PLOT.z0, b[3]]);
  const out = emptySave(v1.level);
  return { ...out, counts: v1.counts, places: v1.places, plot };
}

/* Salvage per field. Only an unrecoverable shape gives a whole empty save; otherwise keep whatever is valid. */
function salvage(s, denUser) {
  if (!isObj(s) || s.version !== SAVE_VERSION || !Array.isArray(s.plot) || !isObj(s.counts) || !isObj(s.places)) return null;
  // a missing or unknown hero falls back to the child's default (so Willis and Megan always have theirs; others pick once)
  const out = emptySave(LEVELS.includes(s.level) || s.level === null ? s.level : defaultLevel(denUser),
    HEROES.includes(s.hero) ? s.hero : defaultHero(denUser));
  if (isInt(s.coins) && s.coins > 0) out.coins = s.coins;
  for (const t of BLOCK_TYPES) if (has(s.counts, t) && isInt(s.counts[t]) && s.counts[t] > 0) out.counts[t] = s.counts[t];
  const seen = new Set();
  for (const b of s.plot) {
    if (!Array.isArray(b) || b.length !== 4 || !BLOCK_TYPES.includes(b[3]) || !inPlotRel(b[0], b[1], b[2])) continue;
    const k = b[0] + ',' + b[1] + ',' + b[2];
    if (seen.has(k)) continue;
    seen.add(k);
    out.plot.push([b[0], b[1], b[2], b[3]]);
  }
  for (const p of PLACES) {
    const pl = has(s.places, p) ? s.places[p] : null;
    if (isObj(pl) && Array.isArray(pl.passed)) {
      out.places[p].passed = [...new Set(pl.passed.filter(n => isInt(n) && n >= 1))];
    }
  }
  if (isObj(s.inventory)) for (const k of ['tools', 'potions']) {
    if (Array.isArray(s.inventory[k])) out.inventory[k] = (k === 'tools' ? TOOL_IDS : POTION_IDS).filter(id => s.inventory[k].includes(id));
  }
  if (isObj(s.house)) {
    const h = s.house, owned = Array.isArray(h.owned) ? HOUSES.filter(id => id === 'cottage' || h.owned.includes(id)) : ['cottage'];
    out.house.owned = owned;
    out.house.current = owned.includes(h.current) ? h.current : 'cottage';
    out.house.filled = Object.fromEntries(owned.map(id => [id, ints(isObj(h.filled) ? h.filled[id] : null)]));
    out.house.done = Array.isArray(h.done) ? HOUSES.filter(id => h.done.includes(id)) : [];
  }
  if (isObj(s.village)) {
    const v = s.village;
    for (const r of REPAIR_IDS) out.village.repairs[r] = ints(isObj(v.repairs) ? v.repairs[r] : null);
    out.village.thanked = Array.isArray(v.thanked) ? REPAIR_IDS.filter(r => v.thanked.includes(r)) : [];
  }
  if (isObj(s.unlocks)) {
    out.unlocks.bridge = ints(s.unlocks.bridge);
    out.unlocks.gate = s.unlocks.gate === true;
    out.unlocks.chest = s.unlocks.chest === true;
    out.unlocks.boulder = s.unlocks.boulder === true;
  }
  if (isObj(s.mine)) {
    out.mine.rock = ints(s.mine.rock);
    out.mine.ore = ints(s.mine.ore);
    out.mine.seen = Array.isArray(s.mine.seen) ? [...new Set(s.mine.seen.filter(v => typeof v === 'string'))] : [];
  }
  out.story = salvageStory(s.story);
  const strs = a => [...new Set(Array.isArray(a) ? a.filter(v => typeof v === 'string') : [])];
  if (isObj(s.robots)) out.robots.rebooted = strs(s.robots.rebooted).filter(v => /^[a-z]+-\d+$/.test(v));
  if (isObj(s.bestiary)) for (const k of ['seen', 'fixed']) out.bestiary[k] = KIND_IDS.filter(id => Array.isArray(s.bestiary[k]) && s.bestiary[k].includes(id));
  if (isObj(s.robotQuest)) {
    for (const k of ['started', 'bumped', 'bossDone']) out.robotQuest[k] = s.robotQuest[k] === true;
    out.robotQuest.said = strs(s.robotQuest.said);
  }
  return out;
}

export function loadSave(storage, denUser) {
  const fresh = () => emptySave(defaultLevel(denUser), defaultHero(denUser));
  try {
    const raw = storage.getItem(childKey(denUser));
    if (raw == null) return fresh();
    const parsed = JSON.parse(raw);
    return salvage(isObj(parsed) && parsed.version === 1 ? migrate(parsed) : parsed, denUser) || fresh();
  } catch (e) { return fresh(); }
}
export function writeSave(storage, denUser, save) {
  try { storage.setItem(childKey(denUser), JSON.stringify(save)); } catch (e) { /* storage full or blocked: play on */ }
}

/* the hero is chosen once: only while it is still null, and only one of HEROES */
export function setHero(save, hero) {
  const s = clone(save);
  if (s.hero === null && HEROES.includes(hero)) s.hero = hero;
  return s;
}
const posInt = n => isInt(n) && n > 0;
export function addCoins(save, cents) {
  const s = clone(save);
  if (posInt(cents)) s.coins += cents;
  return s;
}
export function spendCoins(save, cents) {
  if (!posInt(cents) || save.coins < cents) return null;
  const s = clone(save); s.coins -= cents; return s;
}
/* n must be a whole number of at least 1: spending 0 is refused (null) like any other bad amount */
export function spend(save, type, n) {
  if (!BLOCK_TYPES.includes(type) || !posInt(n) || !(save.counts[type] >= n)) return null;
  const s = clone(save); s.counts[type] -= n; return s;
}
/* plot cells in world coordinates */
export const plotCells = save => save.plot.map(([dx, dy, dz, t]) => [dx + PLOT.x0, dy + PLOT.y0, dz + PLOT.z0, t]);

export function setLevel(save, level) {
  return LEVELS.includes(level) || level === null ? { ...clone(save), level } : clone(save);
}
export function award(save, type, n) {
  const s = clone(save);
  if (BLOCK_TYPES.includes(type) && isInt(n) && n > 0) s.counts[type] += n;
  return s;
}

function inPlot(x, y, z) {
  return isInt(x) && isInt(y) && isInt(z) && x >= PLOT.x0 && x < PLOT.x0 + PLOT.w && z >= PLOT.z0 && z < PLOT.z0 + PLOT.d &&
    y >= PLOT.y0 && y < PLOT.y0 + PLOT.h;
}
const inPlotRel = (dx, dy, dz) => inPlot(dx + PLOT.x0, dy + PLOT.y0, dz + PLOT.z0);
/* world coordinates in, plot-relative lookup */
const indexAt = (save, x, y, z) => save.plot.findIndex(b => b[0] === x - PLOT.x0 && b[1] === y - PLOT.y0 && b[2] === z - PLOT.z0);
/* The caller checks counts[type] > 0. */
export const canPlace = (save, x, y, z) => inPlot(x, y, z) && indexAt(save, x, y, z) < 0;
export function place(save, x, y, z, type) {
  if (!BLOCK_TYPES.includes(type) || save.counts[type] <= 0 || !canPlace(save, x, y, z)) return null;
  const s = clone(save);
  s.counts[type] -= 1;
  s.plot.push([x - PLOT.x0, y - PLOT.y0, z - PLOT.z0, type]);
  return s;
}
export function removeAt(save, x, y, z) {
  const i = inPlot(x, y, z) ? indexAt(save, x, y, z) : -1;
  if (i < 0) return null;
  const s = clone(save);
  const [b] = s.plot.splice(i, 1);
  s.counts[b[3]] += 1;
  return s;
}

/* fns = { score, robotResult, hawkerPass }, injected so this module needs no globals.
   river: 5 of 6 (Bridge Builder); hawker: HawkerQ.PASS; robot: RobotQ.result({waves, boss}). */
export function stageResult(placeId, outcomes, fns) {
  if (!PLACES.includes(placeId)) return { points: 0, passed: false };
  if (placeId === 'robot') {
    const r = fns.robotResult(outcomes);
    return { points: r.points, passed: !!r.passed };
  }
  const points = fns.score(outcomes).points;
  const mark = placeId === 'river' ? 5 : fns.hawkerPass;
  return { points, passed: points >= mark };
}

/* The stage number a child sees. A stored number above the place's base is P3 (shown = stored - base); otherwise it is P1. The stored number alone says which. */
export const P3_BASE = { robot: 4, hawker: 4, river: 5 };
export const shownStage = (stage, placeId) => { const base = P3_BASE[placeId] || 4; return stage > base ? stage - base : stage; };
export const starLabel = (placeId, stage) => `Den Island · ${placeId} stage ${shownStage(stage, placeId)}`;

export function markPassed(save, placeId, stage) {
  if (!PLACES.includes(placeId) || !isInt(stage) || stage < 1) return { save: clone(save), firstTime: false };
  const s = clone(save);
  const firstTime = !s.places[placeId].passed.includes(stage);
  if (firstTime) s.places[placeId].passed.push(stage);
  return { save: regrowOre(s), firstTime };   // every pass (first time or again) grows back up to 2 dug treasures
}

/* ---------- wave 2: tools, potions and the mine's grow-back ---------- */
export function addTool(save, id) {
  if (!TOOL_IDS.includes(id) || save.inventory.tools.includes(id)) return null;
  const s = clone(save); s.inventory.tools = TOOL_IDS.filter(t => t === id || s.inventory.tools.includes(t)); return s;
}
/* a child carries at most one of each potion */
export function addPotion(save, id) {
  if (!POTION_IDS.includes(id) || save.inventory.potions.includes(id)) return null;
  const s = clone(save); s.inventory.potions = POTION_IDS.filter(t => t === id || s.inventory.potions.includes(t)); return s;
}
export function dropPotion(save, id) {
  const s = clone(save); s.inventory.potions = s.inventory.potions.filter(t => t !== id); return s;
}
/* the oldest n dug treasures grow back */
export function regrowOre(save, n = 2) {
  const s = clone(save); s.mine.ore = s.mine.ore.slice(Math.max(0, n)); return s;
}
/* a fixed type per place and stage, cycling through REWARD_TYPES (never the mine's blocks) */
export function rewardFor(placeId, stage) {
  const pi = Math.max(0, PLACES.indexOf(placeId));
  const si = isInt(stage) && stage > 0 ? stage - 1 : 0;
  return { type: REWARD_TYPES[(pi * 3 + si) % REWARD_TYPES.length], n: REWARD_N };
}
