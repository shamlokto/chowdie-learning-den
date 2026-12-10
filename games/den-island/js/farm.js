/* Island life: the farm (pure: no DOM, no three.js). Six soil beds south of the meadow. A child plants a seed (free), waters
   it once, and the crop grows on the wall clock through four stages, so it keeps growing while the page is closed. Times are
   stored as epoch milliseconds (save.farm.beds[i].water). Nothing wilts and nothing is ever lost: a ready crop waits forever.
   Every function returns a new save and never mutates its input. */

export const BEDS_N = 6;
export const YIELD = 2;   // a harvest gives two of the crop
/* mins: minutes from watering to ready. price: cents each at Flame's stall (P1: 5¢ steps under $1; P3: any cents). */
export const CROPS = [
  { id: 'carrot', name: 'Carrot', plural: 'carrots', mins: 2, price: { p1: 5, p3: 8 } },
  { id: 'strawberry', name: 'Strawberry', plural: 'strawberries', mins: 3, price: { p1: 10, p3: 12 } },
  { id: 'tomato', name: 'Tomato', plural: 'tomatoes', mins: 4, price: { p1: 10, p3: 15 } },
  { id: 'sunflower', name: 'Sunflower', plural: 'sunflowers', mins: 5, price: { p1: 20, p3: 25 } },
  { id: 'corn', name: 'Corn', plural: 'corn cobs', single: 'corn cob', mins: 6, price: { p1: 20, p3: 30 } },
  { id: 'potato', name: 'Potato', plural: 'potatoes', mins: 8, price: { p1: 20, p3: 35 } },
  { id: 'pumpkin', name: 'Pumpkin', plural: 'pumpkins', mins: 10, price: { p1: 50, p3: 65 } },
  { id: 'watermelon', name: 'Watermelon', plural: 'watermelons', mins: 12, price: { p1: 50, p3: 80 } },
];
export const CROP_IDS = CROPS.map(c => c.id);
export const cropOf = id => CROPS.find(c => c.id === id) || null;
export const cropWords = (id, n) => { const c = cropOf(id); if (!c) return `${n} ${id}`; return `${n} ${n === 1 ? (c.single || c.name.toLowerCase()) : c.plural}`; };

/* the farm's place on the map: six 2 x 2 beds (dirt at y 5) on flattened grass, two rows of three, a path between */
export const FARM = { x0: 61, x1: 72, z0: 97, z1: 109, cx: 67, cz: 103 };
export const BEDS = Array.from({ length: BEDS_N }, (_, i) => ({ i, x0: 63 + (i % 3) * 3, z0: 99 + Math.floor(i / 3) * 4 }));
export const bedCentre = i => ({ x: BEDS[i].x0 + 1, z: BEDS[i].z0 + 1 });
export const SPROUT = { x: 62.0, z: 105.5 };   // the farmer, on the farm's west side

export const FARM_DEFAULT = () => ({ beds: Array(BEDS_N).fill(null), bag: {}, grown: {} });
const cloneBed = b => (b ? { ...b } : null);
export const cloneFarm = f => ({ beds: f.beds.map(cloneBed), bag: { ...f.bag }, grown: { ...f.grown } });
const withFarm = (save, fn) => { const farm = cloneFarm(save.farm || FARM_DEFAULT()); fn(farm); return { ...save, farm }; };

/* ---------- growing ---------- */
const MIN = 60000;
export const totalMs = bed => (cropOf(bed.crop) ? cropOf(bed.crop).mins * MIN : MIN);
/* how far along (0..1): 0 until watered; a clock that goes backwards counts as no time passed */
export function growth(bed, now) {
  if (!bed || bed.water == null) return 0;
  return Math.min(1, (Math.max(0, now - bed.water) + (bed.boost || 0)) / totalMs(bed));
}
/* 'empty', 'thirsty' (planted, not watered), 'growing' or 'ready' */
export function bedState(bed, now) {
  if (!bed) return 'empty';
  if (bed.water == null) return 'thirsty';
  return growth(bed, now) >= 1 ? 'ready' : 'growing';
}
/* the look: 0 seed, 1 sprout, 2 leafy, 3 ready */
export function stageOf(bed, now) {
  const g = growth(bed, now);
  return g >= 1 ? 3 : g >= 2 / 3 ? 2 : g >= 1 / 3 ? 1 : 0;
}
/* whole minutes left, at least 1, or 0 when ready (shown, never voiced) */
export const minsLeft = (bed, now) => { const g = growth(bed, now); return g >= 1 ? 0 : Math.max(1, Math.ceil((1 - g) * totalMs(bed) / MIN)); };
export const leftText = (bed, now) => { const m = minsLeft(bed, now); return m <= 1 ? 'less than a minute' : `about ${m} minutes`; };

const okBed = i => Number.isInteger(i) && i >= 0 && i < BEDS_N;
export function plant(save, i, cropId, now) {
  if (!okBed(i) || !cropOf(cropId) || (save.farm && save.farm.beds[i])) return null;
  return withFarm(save, f => { f.beds[i] = { crop: cropId, at: now, water: null, boost: 0, doc: false }; });
}
export function water(save, i, now) {
  const b = okBed(i) && save.farm ? save.farm.beds[i] : null;
  if (!b || b.water != null) return null;
  return withFarm(save, f => { f.beds[i].water = now; });
}
export const thirstyBeds = save => (save.farm ? save.farm.beds.map((b, i) => (b && b.water == null ? i : -1)).filter(i => i >= 0) : []);
export function waterAll(save, now) {
  const list = thirstyBeds(save);
  if (!list.length) return null;
  return withFarm(save, f => { for (const i of list) f.beds[i].water = now; });
}
/* pick a ready crop: YIELD of it into the bag, the bed is empty again. first: the first ever of this crop (a new sticker) */
export function harvest(save, i, now) {
  const b = okBed(i) && save.farm ? save.farm.beds[i] : null;
  if (!b || bedState(b, now) !== 'ready') return null;
  const first = !(save.farm.grown[b.crop] > 0);
  const next = withFarm(save, f => { f.beds[i] = null; f.bag[b.crop] = (f.bag[b.crop] || 0) + YIELD; f.grown[b.crop] = (f.grown[b.crop] || 0) + YIELD; });
  return { save: next, crop: b.crop, n: YIELD, first };
}
/* the plant doctor: one Science question per planting. Right first time: ready now. Right on the second try: half the
   time left goes. Wrong or a stop: nothing changes, and the doctor can be asked again. */
export const doctorDue = (save, i, now) => { const b = okBed(i) && save.farm ? save.farm.beds[i] : null; return !!b && bedState(b, now) === 'growing' && !b.doc; };
export function doctor(save, i, now, res) {
  if (!doctorDue(save, i, now) || !res || res.cancelled || !(res.firstRight || res.retryRight)) return { save, sped: null };
  const b = save.farm.beds[i], left = (1 - growth(b, now)) * totalMs(b);
  const add = res.firstRight ? Math.ceil(left) : Math.ceil(left / 2);
  return { save: withFarm(save, f => { f.beds[i].boost = (b.boost || 0) + add; f.beds[i].doc = true; }), sped: res.firstRight ? 'ready' : 'half' };
}

/* ---------- the bag ---------- */
export function takeCrop(save, id, n = 1) {
  if (!(save.farm && save.farm.bag[id] >= n) || !(n > 0)) return null;
  return withFarm(save, f => { f.bag[id] -= n; if (!f.bag[id]) delete f.bag[id]; });
}
export const cropCount = (save, id) => (save.farm && save.farm.bag[id]) || 0;

/* ---------- salvage ---------- */
const isInt = n => Number.isInteger(n);
const isObj = o => o !== null && typeof o === 'object' && !Array.isArray(o);
export const countsOf = (o, ids) => { const out = {}; if (isObj(o)) for (const id of ids) if (isInt(o[id]) && o[id] > 0) out[id] = o[id]; return out; };
export function salvageFarm(f) {
  const out = FARM_DEFAULT();
  if (!isObj(f)) return out;
  if (Array.isArray(f.beds)) for (let i = 0; i < BEDS_N; i++) {
    const b = f.beds[i];
    if (!isObj(b) || !cropOf(b.crop) || !(typeof b.at === 'number' && isFinite(b.at))) continue;
    out.beds[i] = { crop: b.crop, at: b.at, water: typeof b.water === 'number' && isFinite(b.water) ? b.water : null,
      boost: typeof b.boost === 'number' && b.boost > 0 && isFinite(b.boost) ? b.boost : 0, doc: b.doc === true };
  }
  out.bag = countsOf(f.bag, CROP_IDS); out.grown = countsOf(f.grown, CROP_IDS);
  return out;
}
