/* Den Island game state: pure (no DOM, no three.js). Saves, level, block counts, the building plot, stage results.
   Every function returns new objects and never mutates its input. */
export const SAVE_VERSION = 1;
/* The plot sits on flat grass west of the start: x 20..27, z 29..36, ground block at y 5, so building starts at y0 = 6. */
export const PLOT = { x0: 20, z0: 29, y0: 6, w: 8, d: 8, h: 6 };
export const BLOCK_TYPES = ['brick', 'glass', 'roof', 'plank', 'stone', 'lantern', 'flower', 'star'];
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

export function emptySave(level) {
  const counts = {};
  for (const t of BLOCK_TYPES) counts[t] = 0;
  const places = {};
  for (const p of PLACES) places[p] = { passed: [] };
  return { version: SAVE_VERSION, level: level === undefined ? null : level, counts, plot: [], places };
}

const isInt = n => Number.isInteger(n);
const isObj = o => o !== null && typeof o === 'object' && !Array.isArray(o);
const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const clone = s => ({
  version: s.version, level: s.level, counts: { ...s.counts }, plot: s.plot.map(b => b.slice()),
  places: Object.fromEntries(PLACES.map(p => [p, { passed: s.places[p].passed.slice() }])),
});

/* Salvage per field. Only an unrecoverable shape gives a whole empty save; otherwise keep whatever is valid. */
function salvage(s, denUser) {
  if (!isObj(s) || s.version !== SAVE_VERSION || !Array.isArray(s.plot) || !isObj(s.counts) || !isObj(s.places)) return null;
  const out = emptySave(LEVELS.includes(s.level) || s.level === null ? s.level : defaultLevel(denUser));
  for (const t of BLOCK_TYPES) if (has(s.counts, t) && isInt(s.counts[t]) && s.counts[t] > 0) out.counts[t] = s.counts[t];
  const seen = new Set();
  for (const b of s.plot) {
    if (!Array.isArray(b) || b.length !== 4 || !BLOCK_TYPES.includes(b[3]) || !inPlot(b[0], b[1], b[2])) continue;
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
  return out;
}

export function loadSave(storage, denUser) {
  const fresh = () => emptySave(defaultLevel(denUser));
  try {
    const raw = storage.getItem(childKey(denUser));
    if (raw == null) return fresh();
    return salvage(JSON.parse(raw), denUser) || fresh();
  } catch (e) { return fresh(); }
}
export function writeSave(storage, denUser, save) {
  try { storage.setItem(childKey(denUser), JSON.stringify(save)); } catch (e) { /* storage full or blocked: play on */ }
}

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
const indexAt = (save, x, y, z) => save.plot.findIndex(b => b[0] === x && b[1] === y && b[2] === z);
/* The caller checks counts[type] > 0. */
export const canPlace = (save, x, y, z) => inPlot(x, y, z) && indexAt(save, x, y, z) < 0;
export function place(save, x, y, z, type) {
  if (!BLOCK_TYPES.includes(type) || save.counts[type] <= 0 || !canPlace(save, x, y, z)) return null;
  const s = clone(save);
  s.counts[type] -= 1;
  s.plot.push([x, y, z, type]);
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
  return { save: s, firstTime };
}
/* a fixed type per place and stage, cycling through BLOCK_TYPES */
export function rewardFor(placeId, stage) {
  const pi = Math.max(0, PLACES.indexOf(placeId));
  const si = isInt(stage) && stage > 0 ? stage - 1 : 0;
  return { type: BLOCK_TYPES[(pi * 3 + si) % BLOCK_TYPES.length], n: REWARD_N };
}
