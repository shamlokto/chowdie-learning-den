/* Island life: pets (pure: no DOM, no three.js). Feed a critter its favourite crop FEED_N times and it becomes a pet. One pet
   walks with the hero at a time; the child swaps at will (or lets them all rest). Feeding a pet again is a treat.
   Every function returns a new save and never mutates its input. */
import { CRITTERS } from './layout.js';
import { takeCrop, cropOf } from './farm.js';

export const FEED_N = 3;
export const FAVS = { bun: 'carrot', pip: 'sunflower', dot: 'strawberry', shelly: 'tomato', twinkle: 'strawberry' };
export const EGG_PETS = CRITTERS.filter(c => c.egg).map(c => c.id);   // the Den Portal's mystery egg: a pet only by hatching
export const hatched = (save, id) => !EGG_PETS.includes(id) || owns(save, id);
export const PET_IDS = CRITTERS.map(c => c.id);
export const petName = id => (CRITTERS.find(c => c.id === id) || {}).name || id;
export const favOf = id => FAVS[id] || 'carrot';

export const PETS_DEFAULT = () => ({ fed: {}, owned: [], walking: null });
export const clonePets = p => ({ fed: { ...p.fed }, owned: p.owned.slice(), walking: p.walking });
const withPets = (save, fn) => { const pets = clonePets(save.pets || PETS_DEFAULT()); fn(pets); return { ...save, pets }; };
export const owns = (save, id) => !!save.pets && save.pets.owned.includes(id);
export const fedCount = (save, id) => (save.pets && save.pets.fed[id]) || 0;
export const canFeed = (save, id) => PET_IDS.includes(id) && !!save.farm && save.farm.bag[favOf(id)] > 0;

/* one favourite crop from the bag. adopted: this feed made it a pet (it starts walking with the hero). treat: already a pet. */
export function feed(save, id) {
  if (!canFeed(save, id)) return null;
  const s = takeCrop(save, favOf(id), 1);
  if (!s) return null;
  if (owns(save, id)) return { save: s, adopted: false, treat: true, fed: fedCount(save, id) };
  const n = fedCount(save, id) + 1, adopted = n >= FEED_N;
  return { save: withPets(s, p => { p.fed[id] = n; if (adopted) { p.owned.push(id); p.walking = id; } }), adopted, treat: false, fed: n };
}
/* walk with one pet (id), or none (null) */
export function walkWith(save, id) {
  if (id !== null && !owns(save, id)) return null;
  return withPets(save, p => { p.walking = id; });
}
export const favLine = id => `${petName(id)} loves ${cropOf(favOf(id)).plural}.`;

export function salvagePets(p) {
  const out = PETS_DEFAULT();
  if (!p || typeof p !== 'object') return out;
  if (p.fed && typeof p.fed === 'object') for (const id of PET_IDS) if (Number.isInteger(p.fed[id]) && p.fed[id] > 0) out.fed[id] = Math.min(p.fed[id], FEED_N);
  out.owned = Array.isArray(p.owned) ? PET_IDS.filter(id => p.owned.includes(id)) : [];
  out.walking = out.owned.includes(p.walking) ? p.walking : null;
  return out;
}
