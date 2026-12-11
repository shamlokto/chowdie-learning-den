/* Island life: errands (pure: no DOM, no three.js). Each day three villagers ask for a favour: some crops from the farm, or a
   fish from the pier. Picked from the date (like the quest board), the same all day. Doing one pays coins and two blocks.
   Stored as save.errands { date, list: [{ who, kind: 'crop' | 'fish', item, n, done }], done: total ever }.
   Every function returns a new save and never mutates its input. */
import { CROPS, cropOf, cropWords, takeCrop, cropCount } from './farm.js';
import { takeAnyFish, fishTotal } from './fishing.js';

export const ERRAND_PAY = { p1: 50, p3: 75 };   // cents (Willis's 50¢ is under $1)
export const ERRAND_BLOCKS = ['brick', 'plank', 'glass', 'roof', 'lantern', 'flower'];
export const ERRAND_N = 2;                        // blocks paid
/* who asks, and why (a line of talk; never voiced) */
export const ASKERS = {
  mango: 'I am baking a pie!', toffee: 'My tummy is rumbling!', fizz: 'I need it for a new potion!', pebble: 'It is for my garden party.',
  kiki: 'It is for a story picnic.', lily: 'It is for the pond party.', mossy: 'My bugs want to see it.',
};
export const ASKER_IDS = Object.keys(ASKERS);
export const NAMES = { mango: 'Mango', toffee: 'Toffee', fizz: 'Fizz', pebble: 'Pebble', kiki: 'Kiki', lily: 'Lily', mossy: 'Mossy' };
export const open = save => !!save.unlocks && save.unlocks.bridge.length >= 6;   // the villagers are across the bridge

const hash = str => { let h = 2166136261; for (const c of str) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return h; };
/* three errands for the day, the same all day for this child's level */
export function pickErrands(level, date) {
  let h = hash('errand:' + date + ':' + (level || 'p1'));
  const next = () => { h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0; return h; };
  const pool = ASKER_IDS.slice(), out = [];
  while (out.length < 3) {
    const who = pool.splice(next() % pool.length, 1)[0];
    if (next() % 10 < 3) out.push({ who, kind: 'fish', item: 'fish', n: 1 + (next() % 2), done: false });
    else {
      const crop = CROPS[next() % 6].id;   // the six quicker crops
      out.push({ who, kind: 'crop', item: crop, n: (level === 'p3' ? 2 : 1) + (next() % 2), done: false });
    }
  }
  return out;
}
const valid = e => e && typeof e.date === 'string' && Array.isArray(e.list) && e.list.length === 3
  && e.list.every(x => ASKERS[x.who] && (x.kind === 'fish' || (x.kind === 'crop' && cropOf(x.item))) && Number.isInteger(x.n) && x.n > 0);
const cloneE = e => ({ date: e.date, list: e.list.map(x => ({ ...x })), done: e.done || 0 });
/* today's errands: a new day (or a damaged list) picks fresh ones; otherwise the same save */
export function errandsToday(save, date) {
  if (save.errands && save.errands.date === date && valid(save.errands)) return save;
  return { ...save, errands: { date, list: pickErrands(save.level, date), done: (save.errands && save.errands.done) || 0 } };
}
export const wantWords = x => (x.kind === 'fish' ? (x.n === 1 ? 'a fish' : `${x.n} fish`) : cropWords(x.item, x.n));
export const haveFor = (save, x) => (x.kind === 'fish' ? fishTotal(save) : cropCount(save, x.item));
/* the errand a villager has today (or null) */
export function errandFor(save, date, who) {
  if (!open(save)) return null;
  const e = errandsToday(save, date).errands;
  return e.list.find(x => x.who === who) || null;
}
/* what the villager says, and the button */
export function errandTalk(save, date, who) {
  const x = errandFor(save, date, who);
  if (!x) return null;
  if (x.done) return { say: 'Thank you for your help today!', action: null };
  const have = haveFor(save, x);
  return { say: `${ASKERS[who]} Please bring me ${wantWords(x)}.`, action: { id: 'errand', label: `Give ${wantWords(x)}`, enabled: have >= x.n } };
}
/* hand the things over: { save, paid (cents), block, n } or null */
export function deliver(save, date, who) {
  let s = errandsToday(save, date);
  const i = open(s) ? s.errands.list.findIndex(x => x.who === who) : -1;
  if (i < 0) return null;
  const x = s.errands.list[i];
  if (x.done || haveFor(s, x) < x.n) return null;
  s = x.kind === 'fish' ? takeAnyFish(s, x.n) : takeCrop(s, x.item, x.n);
  if (!s) return null;
  const paid = ERRAND_PAY[save.level === 'p3' ? 'p3' : 'p1'], block = ERRAND_BLOCKS[hash(date + who) % ERRAND_BLOCKS.length];
  const errands = cloneE(s.errands); errands.list[i].done = true; errands.done += 1;
  s = { ...s, errands, coins: s.coins + paid, counts: { ...s.counts, [block]: (s.counts[block] || 0) + ERRAND_N } };
  return { save: s, paid, block, n: ERRAND_N };
}
export const ERRANDS_DEFAULT = () => ({ date: null, list: [], done: 0 });
export function salvageErrands(e) {
  if (!e || typeof e !== 'object') return ERRANDS_DEFAULT();
  const done = Number.isInteger(e.done) && e.done > 0 ? e.done : 0;
  if (!valid(e) || !/^\d{4}-\d{2}-\d{2}$/.test(e.date)) return { ...ERRANDS_DEFAULT(), done };
  return { date: e.date, list: e.list.map(x => ({ who: x.who, kind: x.kind, item: x.kind === 'fish' ? 'fish' : x.item, n: x.n, done: x.done === true })), done };
}
