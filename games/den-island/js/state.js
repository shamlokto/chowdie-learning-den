/* Den Island game state: pure (no DOM, no three.js). Saves, level, block counts, the building plot, stage results.
   Every function returns new objects and never mutates its input. */
import { STORY_DEFAULT, salvageStory } from './story.js';
import { deepDefault, cloneDeep, salvageDeep } from './deepsave.js';
import { battleDefault, salvageBattle, cloneBattle } from './battle-save.js';
import { lifeEmpty, lifeClone, lifeSalvage } from './lifesave.js';   // island life: farm, fish, pets, errands, stickers
import { howtoEmpty, howtoClone, howtoSalvage } from './howtosave.js';
import { sagaEmpty, sagaClone, sagaSalvage } from './sagasave.js';   // remake b: the saga (chapters, gems, scenes seen)
import { portalEmpty, portalClone, portalSalvage } from './portalsave.js';   // the Den Portal: gifts seen, the egg   // the how-to help: first-time cards seen
import { backupBeforeMigrate } from './backup.js';   // remake S: the old island's saves are kept safe
import { backupKeys } from './backup.js';   // remake A
import { refundLand, reshaped } from './landfix.js';   // remake A: the one-time land refund

export const SAVE_VERSION = 2;
/* Version 2 (Den Island 2) adds hero, coins (integer cents), inventory, house, village and unlocks, and stores plot cells
   relative to (PLOT.x0, PLOT.y0, PLOT.z0) so the plot can move. A version 1 save is migrated with nothing lost. */
export const HEROES = ['wala', 'flamecharge'];
const HOUSES = ['cottage', 'tall'];
const REPAIR_IDS = ['mango', 'toffee', 'toffee2'];
/* The home plot sits on flat grass north of the start, ground block at y 5, so building starts at y0 = 6. Wave 1 made it
   x 20..27, z 29..36 (8 x 8 x 6); more-to-do M2 grows it to x 18..29, z 26..37 (12 x 12 x 10). Saved cells stay
   relative to ORIGIN (the old corner, x 20 z 29), so every block a child placed stays where it was, and the house plan
   (sites.js) keeps its corner. */
export const ORIGIN = Object.freeze({ x: 20, y: 6, z: 29 });
export const PLOT = { x0: 18, z0: 26, y0: 6, w: 12, d: 12, h: 10 };
/* more-to-do M2: the free-build plots. Cells are stored relative to each plot's (x0, y0, z0). open: what unlocks it. */
export const PLOTS = {
  meadow: { x0: 20, z0: 76, y0: 6, w: 15, d: 16, h: 10, name: 'Meadow plot' },   // M3: 16 deep now the south coast moved
  garden: { x0: 7, z0: 75, y0: 6, w: 11, d: 11, h: 8, name: 'Garden plot' },
  beach: { x0: 50, z0: 30, y0: 6, w: 12, d: 12, h: 8, name: 'Beach plot' },
};
export const PLOT_IDS = Object.keys(PLOTS);
/* the land blocks (more-to-do M2): at most LAND_CAP made columns; a land column may hold blocks up to LAND_H high */
export const LAND_CAP = 400;
export const LAND_H = 8;
export const BLOCK_TYPES = ['brick', 'glass', 'roof', 'plank', 'stone', 'lantern', 'flower', 'star', 'sunstone', 'moongem', 'red', 'blue', 'yellow', 'white', 'land',
  /* the Deep Mine: finds, bars, and the making bench's furniture */
  'copper', 'silver', 'gold', 'crystal', 'opal', 'fossil', 'copperbar', 'silverbar', 'goldbar',
  'door', 'porthole', 'bed', 'table', 'chair', 'lamp', 'fence', 'bookshelf', 'flowerpot', 'toybox', 'clock', 'cushion'];   // append only (more-to-do M1: the colour blocks; M2: land)
/* the places pay out only these (frozen: rewardFor must never change for a place and stage) */
export const REWARD_TYPES = Object.freeze(BLOCK_TYPES.slice(0, 8));
export const TOOL_IDS = ['twig', 'pebble', 'shiny', 'sword-foam', 'sword-bamboo', 'sword-star', 'staff-ice', 'staff-fire', 'staff-earth', 'goldpick', 'starpick', 'gear-pillow', 'gear-shield'];   // append only (wave 3: swords, staffs; the Deep Mine's bench picks; big fights: gear)
/* wave 3: the robot kinds (bestiary) */
export const KIND_IDS = ['tidybot', 'beepbeep', 'frostbot', 'sparkbot', 'clunkbot', 'wobblebot', 'foambot', 'splitbot', 'bitbot', 'peekabot', 'mixbot', 'chonkbot'];   // append only (big fights: the Rumble's kinds)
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
    unlocks: { bridge: [], gate: false, chest: false, boulder: false, beach: false },
    plots: { meadow: [], garden: [], beach: [] }, land: [], landBuilt: [],
    mine: { rock: [], ore: [], seen: [] },
    story: { opened: STORY_DEFAULT.opened, seen: STORY_DEFAULT.seen.slice() },
    robots: { rebooted: [] },
    bestiary: { seen: [], fixed: [] },
    robotQuest: { started: false, bumped: false, bossDone: false, said: [] },
    deep: deepDefault(),   // the Deep Mine (deepsave.js)
    battle: battleDefault(),   // big fights: the Robot Rumble and spell stars (battle-save.js)
    board: null,   // more-to-do M3: today's quest board { date, picks, progress, paid } (questboard.js)
    critterNaps: {},   // debug round: critter id -> when it last gave a gift (ms since 1970), so a nap survives a reload
    ...lifeEmpty(),   // island life (lifesave.js)
    ...howtoEmpty(),   // the how-to help (howtosave.js)
    ...sagaEmpty(),   // remake b: the saga (sagasave.js)
    ...portalEmpty(),   // the Den Portal (portalsave.js)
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
  unlocks: { bridge: s.unlocks.bridge.slice(), gate: s.unlocks.gate, chest: s.unlocks.chest, boulder: s.unlocks.boulder === true, beach: s.unlocks.beach === true },
  plots: Object.fromEntries(PLOT_IDS.map(id => [id, ((s.plots && s.plots[id]) || []).map(b => b.slice())])),
  land: (s.land || []).map(c => c.slice()), landBuilt: (s.landBuilt || []).map(b => b.slice()),
  mine: s.mine ? { rock: s.mine.rock.slice(), ore: s.mine.ore.slice(), seen: s.mine.seen.slice() } : { rock: [], ore: [], seen: [] },
  story: salvageStory(s.story),
  robots: { rebooted: s.robots ? s.robots.rebooted.slice() : [] },
  bestiary: s.bestiary ? { seen: s.bestiary.seen.slice(), fixed: s.bestiary.fixed.slice() } : { seen: [], fixed: [] },
  robotQuest: s.robotQuest ? { ...s.robotQuest, said: s.robotQuest.said.slice() } : { started: false, bumped: false, bossDone: false, said: [] },
  deep: cloneDeep(s.deep),
  battle: cloneBattle(s.battle),
  board: s.board ? { date: s.board.date, picks: s.board.picks.slice(), progress: s.board.progress.slice(), paid: s.board.paid.slice() } : null,
  critterNaps: { ...(s.critterNaps || {}) },
  ...lifeClone(s),
  ...howtoClone(s),
  ...sagaClone(s),   // remake b
  ...portalClone(s),
});
export const cloneSave = s => clone(s);

/* v1 -> v2: plot cells inside PLOT move to plot-relative coordinates (cells outside are dropped, as salvage always did);
   level, counts and places are copied exactly as stored (P3 stages keep their P3_BASE numbers); the new fields start empty. */
export function migrate(v1) {
  if (!isObj(v1) || v1.version !== 1 || !Array.isArray(v1.plot)) return null;
  const plot = v1.plot.filter(b => Array.isArray(b) && b.length === 4 && inPlot(b[0], b[1], b[2]))
    .map(b => [b[0] - ORIGIN.x, b[1] - ORIGIN.y, b[2] - ORIGIN.z, b[3]]);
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
    out.unlocks.beach = s.unlocks.beach === true;
  }
  /* more-to-do M2: the free-build plots, the land and what stands on it, each salvaged on its own */
  if (isObj(s.plots)) for (const id of PLOT_IDS) {
    const P = PLOTS[id], seenP = new Set();
    for (const b of Array.isArray(s.plots[id]) ? s.plots[id] : []) {
      if (!Array.isArray(b) || b.length !== 4 || !BLOCK_TYPES.includes(b[3]) || !inBox(P, b[0] + P.x0, b[1] + P.y0, b[2] + P.z0)) continue;
      const k = b.slice(0, 3).join(); if (seenP.has(k)) continue; seenP.add(k);
      out.plots[id].push(b.slice());
    }
  }
  if (Array.isArray(s.land)) {
    const seenL = new Set();
    for (const c of s.land) {
      if (out.land.length >= LAND_CAP) break;
      if (!Array.isArray(c) || c.length !== 2 || !c.every(n => isInt(n) && n >= 0 && n < 512)) continue;
      const k = c.join(); if (seenL.has(k)) continue; seenL.add(k); out.land.push(c.slice());
    }
  }
  if (Array.isArray(s.landBuilt)) {
    const cols = new Set(out.land.map(c => c.join())), seenB = new Set();
    for (const b of s.landBuilt) {
      if (!Array.isArray(b) || b.length !== 4 || !BLOCK_TYPES.includes(b[3]) || !b.slice(0, 3).every(isInt)) continue;
      if (!cols.has(b[0] + ',' + b[2]) || b[1] < PLOT.y0 || b[1] >= PLOT.y0 + LAND_H) continue;
      const k = b.slice(0, 3).join(); if (seenB.has(k)) continue; seenB.add(k); out.landBuilt.push(b.slice());
    }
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
    if (isInt(s.robotQuest.bossPhase) && s.robotQuest.bossPhase > 0 && s.robotQuest.bossPhase < 3) out.robotQuest.bossPhase = s.robotQuest.bossPhase;
  }
  out.deep = salvageDeep(s.deep);
  out.battle = salvageBattle(s.battle);
  const bd = s.board;   // a damaged board is dropped: questboard.js picks today's again (nothing the child owns lives here)
  if (isObj(bd) && typeof bd.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(bd.date) && Array.isArray(bd.picks) && bd.picks.length <= 3
    && bd.picks.every(v => typeof v === 'string') && Array.isArray(bd.progress) && bd.progress.length === bd.picks.length && bd.progress.every(n => isInt(n) && n >= 0)
    && Array.isArray(bd.paid) && bd.paid.length === bd.picks.length && bd.paid.every(v => typeof v === 'boolean'))
    out.board = { date: bd.date, picks: bd.picks.slice(), progress: bd.progress.slice(), paid: bd.paid.slice() };
  if (isObj(s.critterNaps)) for (const [id, ms] of Object.entries(s.critterNaps)) if (/^[a-z]+$/.test(id) && isInt(ms) && ms > 0) out.critterNaps[id] = ms;
  Object.assign(out, lifeSalvage(s));   // island life: each field on its own
  Object.assign(out, howtoSalvage(s));   // the how-to help
  Object.assign(out, sagaSalvage(s));   // remake b: the saga (an old save gets a derived one)
  Object.assign(out, portalSalvage(s));   // the Den Portal
  return out;
}

/* Guards (debug round): an older build left open in a tab must not wreck a newer save, and this build must not wreck a
   save from a newer one. Every write also keeps a copy under KEEP_SUFFIX; a write over a newer version is skipped. On load,
   a version 1 save where the kept copy is version 2 means an old build wrote over it: the kept copy comes back, and any
   block count the old build added is kept too (nothing the child earned is lost). */
export const KEEP_SUFFIX = ':keep';
const versionOf = raw => { const m = typeof raw === 'string' && /"version"\s*:\s*(\d+)/.exec(raw); return m ? +m[1] : 0; };
function readSave(storage, denUser) {
  const fresh = () => emptySave(defaultLevel(denUser), defaultHero(denUser));
  try {
    const raw = storage.getItem(childKey(denUser));
    if (raw == null) return fresh();
    const parsed = JSON.parse(raw);
    if (isObj(parsed) && parsed.version === 1) {
      let kept = null;
      try { kept = salvage(JSON.parse(storage.getItem(childKey(denUser) + KEEP_SUFFIX)), denUser); } catch (e) { kept = null; }
      if (kept) {
        if (isObj(parsed.counts)) for (const t of BLOCK_TYPES) if (isInt(parsed.counts[t]) && parsed.counts[t] > kept.counts[t]) kept.counts[t] = parsed.counts[t];
        return kept;
      }
    }
    return salvage(isObj(parsed) && parsed.version === 1 ? migrate(parsed) : parsed, denUser) || fresh();
  } catch (e) { return fresh(); }
}
/* remake S: the load/write wrapper. An old save (no `saga` stored) is backed up byte for byte (backup.js) before the new
   island changes it: at load once the loaded save carries `saga`, and again (a no-op once written) before a write. */
/* remake A: does the refund move anything? (only then is the save changed, so only then is a backup needed) */
const refundWouldChange = s => !(s.saga && s.saga.landFixed === true) && Array.isArray(s.land) && s.land.some(c => Array.isArray(c) && reshaped(c[0], c[1]));
const backupKeysBeforeRefund = (storage, denUser) => backupKeys(storage, childKey(denUser));   // never overwrites; the raw stored bytes
export function loadSave(storage, denUser) {
  let s = readSave(storage, denUser);
  if (s && 'saga' in s) backupBeforeMigrate(storage, denUser);
  // remake A: the land refund goes here, after the backup (refundLand(s) from landfix.js)
  if (s && refundWouldChange(s)) { backupKeysBeforeRefund(storage, denUser); s = refundLand(s).save; }   // remake A: back up first, always
  return s;
}
export function writeSave(storage, denUser, save) {
  try {
    const key = childKey(denUser);
    if (save && typeof save === 'object' && 'saga' in save) backupBeforeMigrate(storage, denUser);   // remake S
    if (versionOf(storage.getItem(key)) > SAVE_VERSION) return;   // a newer build's save: leave it alone
    const raw = JSON.stringify(save);
    storage.setItem(key, raw);
    storage.setItem(key + KEEP_SUFFIX, raw);
  } catch (e) { /* storage full or blocked: play on */ }
}

/* debug round: a critter's nap, kept across a reload */
export function setCritterNap(save, id, ms) {
  const s = clone(save); if (/^[a-z]+$/.test(id) && isInt(ms) && ms > 0) s.critterNaps[id] = ms; return s;
}

/* debug round: the Robo-Daddy phase reached (0..2), so a reload mid-fight starts that phase again, not the first */
export function setBossPhase(save, phase) {
  const s = clone(save); if (isInt(phase) && phase >= 0 && phase < 3) s.robotQuest.bossPhase = phase; return s;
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
export const plotCells = save => save.plot.map(([dx, dy, dz, t]) => [dx + ORIGIN.x, dy + ORIGIN.y, dz + ORIGIN.z, t]);

export function setLevel(save, level) {
  return LEVELS.includes(level) || level === null ? { ...clone(save), level } : clone(save);
}
export function award(save, type, n) {
  const s = clone(save);
  if (BLOCK_TYPES.includes(type) && isInt(n) && n > 0) s.counts[type] += n;
  return s;
}

function inBox(P, x, y, z) {
  return isInt(x) && isInt(y) && isInt(z) && x >= P.x0 && x < P.x0 + P.w && z >= P.z0 && z < P.z0 + P.d && y >= P.y0 && y < P.y0 + P.h;
}
const inPlot = (x, y, z) => inBox(PLOT, x, y, z);
const inPlotRel = (dx, dy, dz) => inPlot(dx + ORIGIN.x, dy + ORIGIN.y, dz + ORIGIN.z);
/* world coordinates in, plot-relative lookup */
const indexAt = (save, x, y, z) => save.plot.findIndex(b => b[0] === x - ORIGIN.x && b[1] === y - ORIGIN.y && b[2] === z - ORIGIN.z);
/* The caller checks counts[type] > 0. */
export const canPlace = (save, x, y, z) => inPlot(x, y, z) && indexAt(save, x, y, z) < 0;
export function place(save, x, y, z, type) {
  if (!BLOCK_TYPES.includes(type) || save.counts[type] <= 0 || !canPlace(save, x, y, z)) return null;
  const s = clone(save);
  s.counts[type] -= 1;
  s.plot.push([x - ORIGIN.x, y - ORIGIN.y, z - ORIGIN.z, type]);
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

/* ---------- more-to-do M2: the free-build plots and the land blocks ---------- */
/* is a plot open? meadow: the bridge is fixed; garden: Pebble's gate; beach: the land deed. home is always open. */
export function plotOpen(save, id) {
  if (id === 'home' || id === 'land') return true;
  if (id === 'meadow') return save.unlocks.bridge.length >= 6;
  if (id === 'garden') return save.unlocks.gate === true;
  if (id === 'beach') return save.unlocks.beach === true;
  return false;
}
/* the plot whose box holds column (x, z): 'home', a PLOTS id, 'land' (a made land column), or null */
export function plotAt(save, x, z) {
  if (x >= PLOT.x0 && x < PLOT.x0 + PLOT.w && z >= PLOT.z0 && z < PLOT.z0 + PLOT.d) return 'home';
  for (const id of PLOT_IDS) { const P = PLOTS[id]; if (x >= P.x0 && x < P.x0 + P.w && z >= P.z0 && z < P.z0 + P.d) return id; }
  if (save.land.some(c => c[0] === x && c[1] === z)) return 'land';
  return null;
}
/* the box a plot id builds in (land: one column, LAND_H high) */
export function boxOf(id, x, z) {
  if (id === 'home') return PLOT;
  if (id === 'land') return { x0: x, z0: z, y0: PLOT.y0, w: 1, d: 1, h: LAND_H };
  return PLOTS[id] || null;
}
const listIn = (save, id) => (id === 'home' ? save.plot : id === 'land' ? save.landBuilt : save.plots[id]);
const relOf = (id, x, y, z) => (id === 'home' ? [x - ORIGIN.x, y - ORIGIN.y, z - ORIGIN.z] : id === 'land' ? [x, y, z] : [x - PLOTS[id].x0, y - PLOTS[id].y0, z - PLOTS[id].z0]);
const findIn = (save, id, x, y, z) => { const r = relOf(id, x, y, z); return listIn(save, id).findIndex(b => b[0] === r[0] && b[1] === r[1] && b[2] === r[2]); };
/* every placed block in world coordinates: the home plot, the free-build plots and the blocks on land */
export function allPlotCells(save) {
  const out = plotCells(save);
  for (const id of PLOT_IDS) { const P = PLOTS[id]; for (const [dx, dy, dz, t] of save.plots[id]) out.push([dx + P.x0, dy + P.y0, dz + P.z0, t]); }
  for (const b of save.landBuilt) out.push(b.slice());
  return out;
}
export function canPlaceIn(save, id, x, y, z) {
  const box = boxOf(id, x, z);
  return !!box && plotOpen(save, id) && plotAt(save, x, z) === id && inBox(box, x, y, z) && findIn(save, id, x, y, z) < 0;
}
export function placeIn(save, id, x, y, z, type) {
  if (id === 'home') return place(save, x, y, z, type);
  if (!BLOCK_TYPES.includes(type) || !(save.counts[type] > 0) || !canPlaceIn(save, id, x, y, z)) return null;
  const s = clone(save); s.counts[type] -= 1; listIn(s, id).push([...relOf(id, x, y, z), type]); return s;
}
export function removeIn(save, id, x, y, z) {
  if (id === 'home') return removeAt(save, x, y, z);
  if (!listIn(save, id) || plotAt(save, x, z) !== id) return null;
  const i = findIn(save, id, x, y, z);
  if (i < 0) return null;
  const s = clone(save); const [b] = listIn(s, id).splice(i, 1); s.counts[b[3]] += 1; return s;
}
