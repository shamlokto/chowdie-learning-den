/* The saga's save field (remake: "The Friend Beacon"): defaults, copy, salvage and the derive for an old save.
   Imports nothing from state.js (state.js imports this).
   saga = { ch: 0..5 (0 prologue, 1..4 chapters, 5 = finale done), seen: [scene ids], gems: [gem ids], beaten: [boss ids],
            reboots: { <region>: n }, landFixed: bool, old: bool (made from a save from before the saga) } */
import { BRIDGE } from './layout.js';

export const GEMS = ['leaf', 'gear', 'snow', 'ink'];
export const BOSS_IDS = ['chonkking', 'magnet', 'snowglobe', 'inkblot', 'robodaddy'];
export const SAGA_REGIONS = ['meadows', 'gear', 'frost', 'ink'];
export const SAGA_DEFAULT = Object.freeze({ ch: 0, seen: Object.freeze([]), gems: Object.freeze([]), beaten: Object.freeze([]), reboots: Object.freeze({}), landFixed: false, old: false });
const SCENE_ID = /^[a-z0-9]+(\.[a-z0-9]+)?$/;

export const sagaEmpty = () => ({ saga: { ch: 0, seen: [], gems: [], beaten: [], reboots: {}, landFixed: false, old: false } });
export const copySaga = g => ({ ch: g.ch, seen: g.seen.slice(), gems: g.gems.slice(), beaten: g.beaten.slice(), reboots: { ...g.reboots }, landFixed: !!g.landFixed, old: !!g.old });
export const sagaClone = s => ({ saga: s.saga ? copySaga(s.saga) : sagaEmpty().saga });

const bridged = s => !!(s && s.unlocks && Array.isArray(s.unlocks.bridge) && BRIDGE.cells.every((_, i) => s.unlocks.bridge.includes(i)));
/* an old save (no saga field): bridge not fixed -> the prologue; fixed -> chapter 1; Robo-Daddy rebooted -> all done */
export function deriveSaga(s) {
  const g = sagaEmpty().saga;
  if (!s || typeof s !== 'object') return g;
  if (s.robotQuest && s.robotQuest.bossDone === true) {
    g.ch = 5; g.gems = GEMS.slice(); g.beaten = BOSS_IDS.slice();
    for (const r of SAGA_REGIONS) g.reboots[r] = 5;
  } else if (bridged(s)) g.ch = 1;
  g.old = g.ch >= 1;   // a save with the bridge fixed sees the intro, then "The island has a new story!"
  return g;
}
const uniq = (a, ok) => [...new Set((Array.isArray(a) ? a : []).filter(ok))];
export function salvageSaga(x) {
  const g = sagaEmpty().saga;
  if (!x || typeof x !== 'object' || Array.isArray(x)) return g;
  if (Number.isInteger(x.ch) && x.ch >= 0 && x.ch <= 5) g.ch = x.ch;
  g.seen = uniq(x.seen, v => typeof v === 'string' && SCENE_ID.test(v)).slice(0, 64);
  g.gems = GEMS.filter(k => Array.isArray(x.gems) && x.gems.includes(k));
  g.beaten = BOSS_IDS.filter(k => Array.isArray(x.beaten) && x.beaten.includes(k));
  if (x.reboots && typeof x.reboots === 'object') for (const r of SAGA_REGIONS) if (Number.isInteger(x.reboots[r]) && x.reboots[r] > 0) g.reboots[r] = Math.min(x.reboots[r], 99);
  g.landFixed = x.landFixed === true;
  g.old = x.old === true;
  return g;
}
/* for state.js salvage: a save from before the saga gets a derived one */
export const sagaSalvage = s => ({ saga: s && s.saga !== undefined ? salvageSaga(s.saga) : deriveSaga(s) });
