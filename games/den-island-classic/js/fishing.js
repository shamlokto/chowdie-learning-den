/* Island life: fishing (pure: no DOM, no three.js). A pier on the south coast. Cast, wait for the bobber to dip, tap to
   reel in. Forgiving: a bite waits BITE_WINDOW seconds, and a missed bite only means the fish nibbles again later. Now and
   then a big fish bites: it asks a Chinese or English question (the ice or fire bank) for a bigger prize, and a wrong answer
   still lands a small fish. Nothing is ever lost. Every function returns a new save and never mutates its input. */
import { countsOf } from './farm.js';

/* rarity: common, uncommon, rare, big (big ones come only through the question). Our own fish, our own names. */
export const FISH = [
  { id: 'pebblepuff', name: 'Pebble Puff', rarity: 'common', color: '#9aa4b0', color2: '#d8dee6' },
  { id: 'wigglefin', name: 'Wiggle Fin', rarity: 'common', color: '#5fb3e8', color2: '#bfe6ff' },
  { id: 'sockfish', name: 'Sock Fish', rarity: 'common', color: '#e86a6a', color2: '#ffffff' },
  { id: 'blueblinky', name: 'Blue Blinky', rarity: 'common', color: '#2f6fd0', color2: '#9fd0ff' },
  { id: 'spoonsnout', name: 'Spoon Snout', rarity: 'uncommon', color: '#c0c8d0', color2: '#7f8a96' },
  { id: 'jellywobbler', name: 'Jelly Wobbler', rarity: 'uncommon', color: '#f29ad0', color2: '#ffd6ef' },
  { id: 'hiccupfish', name: 'Hiccup Fish', rarity: 'uncommon', color: '#8fd36a', color2: '#e2ffc8' },
  { id: 'toasttail', name: 'Toast Tail', rarity: 'uncommon', color: '#d9a05a', color2: '#7a4a22' },
  { id: 'moustache', name: 'Moustache Minnow', rarity: 'rare', color: '#6a4bd0', color2: '#2b1a10' },
  { id: 'rainbownoodle', name: 'Rainbow Noodle', rarity: 'rare', color: '#ff8a3d', color2: '#22b8b0' },
  { id: 'grandpawhiskers', name: 'Grandpa Whiskers', rarity: 'rare', color: '#8a8f7a', color2: '#f2f2e8' },
  { id: 'puddleprince', name: 'Puddle Prince', rarity: 'rare', color: '#ffcf3a', color2: '#e8412e' },
  { id: 'moonflapper', name: 'Moon Flapper', rarity: 'big', color: '#b9a2e6', color2: '#fff6b0' },
  { id: 'cloudwhale', name: 'Cloud Whale', rarity: 'big', color: '#e8f4ff', color2: '#7fb8e8' },
  { id: 'teacupfish', name: 'Golden Teacup Fish', rarity: 'big', color: '#f2c230', color2: '#fff3c4' },
];
export const FISH_IDS = FISH.map(f => f.id);
export const fishOf = id => FISH.find(f => f.id === id) || null;
export const PRICE = { common: { p1: 10, p3: 15 }, uncommon: { p1: 20, p3: 35 }, rare: { p1: 50, p3: 75 }, big: { p1: 100, p3: 150 } };
export const fishPrice = (id, level) => { const f = fishOf(id); return f ? PRICE[f.rarity][level === 'p3' ? 'p3' : 'p1'] : 0; };
/* how often each rarity bites (they add up to 1) */
export const WEIGHTS = [['common', 0.45], ['uncommon', 0.3], ['rare', 0.13], ['big', 0.12]];
export const BITE_WINDOW = 5;     // seconds the bobber stays dipped
export const biteDelay = (rng = Math.random) => 2 + rng() * 4;   // seconds from cast (or a missed bite) to the next bite

export const PIER = { x0: 60, x1: 61, z0: 121, z1: 127, y: 4 };   // plank deck at y 4 (feet 5, level with the beach)
export const CAST_SPOT = { x: 61.0, z: 126.2 };                    // where the hero stands to fish (the pier's end)
export const BOBBER = { x: 63.8, z: 126.6 };                       // out on the water, beside the pier's end (where the camera sees it)
export const FISH_R = 2.2;                                         // how near the spot counts as "on the pier's end"

const pickIn = (list, rng) => list[Math.min(list.length - 1, Math.floor(rng() * list.length))];
/* the fish on the hook: a rarity by WEIGHTS, then one fish of it */
export function rollFish(rng = Math.random) {
  let r = rng(), tier = 'common';
  for (const [t, w] of WEIGHTS) { if (r < w) { tier = t; break; } r -= w; }
  return pickIn(FISH.filter(f => f.rarity === tier), rng).id;
}
export const smallFish = (rng = Math.random) => pickIn(FISH.filter(f => f.rarity === 'common'), rng).id;
export const isBig = id => (fishOf(id) || {}).rarity === 'big';
/* the big fish's question alternates between the Chinese (ice) and English (fire) banks */
export const bigElement = save => ((save.fish && Object.values(save.fish.caught).reduce((a, n) => a + n, 0)) % 2 ? 'fire' : 'ice');

export const FISH_DEFAULT = () => ({ bag: {}, caught: {} });
export const cloneFish = f => ({ bag: { ...f.bag }, caught: { ...f.caught } });
const withFish = (save, fn) => { const fish = cloneFish(save.fish || FISH_DEFAULT()); fn(fish); return { ...save, fish }; };

/* a fish into the bag; first: never caught before (a new sticker) */
export function landFish(save, id) {
  if (!fishOf(id)) return null;
  const first = !(save.fish && save.fish.caught[id] > 0);
  return { save: withFish(save, f => { f.bag[id] = (f.bag[id] || 0) + 1; f.caught[id] = (f.caught[id] || 0) + 1; }), id, first };
}
/* the big fish's answer: right (first or second try) lands it; anything else lands a small fish instead */
export function bigOutcome(bigId, res, rng = Math.random) {
  return res && !res.cancelled && (res.firstRight || res.retryRight) ? { id: bigId, big: true } : { id: smallFish(rng), big: false };
}
export function takeFish(save, id, n = 1) {
  if (!(save.fish && save.fish.bag[id] >= n) || !(n > 0)) return null;
  return withFish(save, f => { f.bag[id] -= n; if (!f.bag[id]) delete f.bag[id]; });
}
export const fishTotal = save => (save.fish ? Object.values(save.fish.bag).reduce((a, n) => a + n, 0) : 0);
/* n fish of any kind, the cheapest first (an errand asks for "a fish") */
export function takeAnyFish(save, n) {
  if (fishTotal(save) < n || !(n > 0)) return null;
  let s = save, left = n;
  for (const f of FISH.slice().sort((a, b) => PRICE[a.rarity].p1 - PRICE[b.rarity].p1)) {
    while (left > 0 && s.fish.bag[f.id] > 0) { s = takeFish(s, f.id, 1); left--; }
  }
  return s;
}
export const salvageFish = f => (f && typeof f === 'object' ? { bag: countsOf(f.bag, FISH_IDS), caught: countsOf(f.caught, FISH_IDS) } : FISH_DEFAULT());
