import { test } from 'node:test';
import assert from 'node:assert/strict';
import { emptySave, loadSave, cloneSave } from '../js/state.js';
import { CROPS, plant, water, waterAll, harvest, bedState, stageOf, doctor, doctorDue, minsLeft, BEDS, BEDS_N, FARM } from '../js/farm.js';
import { FISH, rollFish, landFish, bigOutcome, takeAnyFish, fishTotal, isBig, bigElement } from '../js/fishing.js';
import { feed, walkWith, FEED_N, FAVS } from '../js/pets.js';
import { errandsToday, errandTalk, deliver, pickErrands } from '../js/errands.js';
import { sellGoods, goodsLine, goodsHeld } from '../js/goods.js';
import { stickerPages, addStickerPage, markLooked, freshCount } from '../js/stickers.js';
import { BANNED } from '../js/quest.js';

const MIN = 60000, T0 = Date.UTC(2026, 11, 10, 2);
const open = () => { const s = emptySave('p1', 'wala'); s.unlocks.bridge = [0, 1, 2, 3, 4, 5]; return s; };
const store = obj => ({ getItem: () => JSON.stringify(obj), setItem() {} });

test('at least six crops and twelve fish of our own, names clean', () => {
  assert.ok(CROPS.length >= 6);
  assert.ok(FISH.filter(f => f.rarity !== 'big').length >= 12 || FISH.length >= 12);
  for (const x of [...CROPS, ...FISH]) assert.ok(!BANNED.test(x.name), x.name);
  assert.equal(new Set(FISH.map(f => f.rarity)).size, 4);
});
test('beds sit inside the farm and do not overlap', () => {
  const cells = new Set();
  for (const b of BEDS) for (let dz = 0; dz < 2; dz++) for (let dx = 0; dx < 2; dx++) {
    const x = b.x0 + dx, z = b.z0 + dz;
    assert.ok(x > FARM.x0 && x < FARM.x1 && z > FARM.z0 && z < FARM.z1);
    assert.ok(!cells.has(x + ',' + z)); cells.add(x + ',' + z);
  }
  assert.equal(BEDS.length, BEDS_N);
});
test('a crop grows on the clock only once watered, then waits forever', () => {
  let s = plant(open(), 0, 'carrot', T0);
  assert.equal(bedState(s.farm.beds[0], T0 + 60 * MIN), 'thirsty');
  assert.equal(plant(s, 0, 'corn', T0), null, 'a full bed takes no seed');
  s = water(s, 0, T0);
  assert.equal(water(s, 0, T0), null);
  assert.equal(stageOf(s.farm.beds[0], T0), 0);
  assert.equal(stageOf(s.farm.beds[0], T0 + 0.7 * MIN), 1);
  assert.equal(stageOf(s.farm.beds[0], T0 + 1.4 * MIN), 2);
  assert.equal(minsLeft(s.farm.beds[0], T0 + 0.5 * MIN), 2);
  assert.equal(harvest(s, 0, T0 + MIN), null, 'not ready yet');
  assert.equal(bedState(s.farm.beds[0], T0 - 99 * MIN), 'growing', 'a clock going backwards is no time');
  const h = harvest(s, 0, T0 + 999 * MIN);
  assert.equal(h.crop, 'carrot'); assert.equal(h.first, true);
  assert.equal(h.save.farm.bag.carrot, 2); assert.equal(h.save.farm.beds[0], null);
  assert.equal(s.farm.beds[0].crop, 'carrot', 'input not changed');
});
test('the save keeps the farm across a reload, and an old save gets empty fields', () => {
  let s = water(plant(open(), 2, 'pumpkin', T0), 2, T0);
  const back = loadSave(store(s), 'willis');
  assert.deepEqual(back.farm.beds[2], s.farm.beds[2]);
  const old = emptySave('p1', 'wala'); for (const k of ['farm', 'fish', 'pets', 'errands', 'stickers']) delete old[k];
  const l = loadSave(store(old), 'willis');
  assert.equal(l.farm.beds.length, BEDS_N); assert.deepEqual(l.fish, { bag: {}, caught: {} }); assert.equal(l.pets.walking, null);
  const junk = loadSave(store({ ...emptySave('p1'), farm: { beds: [{ crop: 'rock', at: 1 }], bag: { carrot: -2, corn: 3 } }, pets: { owned: ['pip', 'nope'], walking: 'nope' } }), 'willis');
  assert.equal(junk.farm.beds[0], null); assert.deepEqual(junk.farm.bag, { corn: 3 }); assert.deepEqual(junk.pets.owned, ['pip']); assert.equal(junk.pets.walking, null);
  assert.deepEqual(cloneSave(s).farm, s.farm);
});
test('water all, and the plant doctor speeds one bed', () => {
  let s = plant(plant(open(), 0, 'corn', T0), 1, 'tomato', T0);
  s = waterAll(s, T0);
  assert.equal(waterAll(s, T0), null);
  assert.ok(doctorDue(s, 0, T0 + MIN));
  assert.equal(doctor(s, 0, T0 + MIN, { firstRight: false, retryRight: false }).sped, null);
  const r = doctor(s, 0, T0 + MIN, { firstRight: true });
  assert.equal(r.sped, 'ready'); assert.equal(bedState(r.save.farm.beds[0], T0 + MIN), 'ready');
  assert.ok(!doctorDue(r.save, 0, T0 + MIN));
  const h = doctor(s, 1, T0, { firstRight: false, retryRight: true });
  assert.equal(h.sped, 'half'); assert.equal(minsLeft(h.save.farm.beds[1], T0), 2);
});
test('fishing: rarities, a big fish needs a right answer, nothing lost', () => {
  const seen = new Set(); let k = 0;
  const rng = () => ((k = (k * 9301 + 49297) % 233280) / 233280);
  for (let i = 0; i < 2000; i++) seen.add(rollFish(rng));
  assert.ok(seen.size >= 12);
  assert.ok(isBig(bigOutcome('cloudwhale', { firstRight: true }).id));
  assert.ok(!isBig(bigOutcome('cloudwhale', { cancelled: true }).id));
  assert.ok(!isBig(bigOutcome('cloudwhale', { firstRight: false, retryRight: false }).id));
  let s = landFish(open(), 'sockfish').save; s = landFish(s, 'moustache').save;
  assert.equal(landFish(s, 'sockfish').first, false);
  assert.equal(fishTotal(s), 2);
  const t = takeAnyFish(s, 1); assert.equal(t.fish.bag.sockfish, undefined); assert.equal(t.fish.bag.moustache, 1);
  assert.ok(['ice', 'fire'].includes(bigElement(s)));
});
test('pets: three favourite crops make a pet that walks; swap and rest', () => {
  let s = open(); s.farm.bag = { carrot: 5 };
  assert.equal(feed(s, 'pip'), null, 'Pip wants sunflowers');
  for (let i = 1; i <= FEED_N; i++) { const r = feed(s, 'bun'); s = r.save; assert.equal(r.adopted, i === FEED_N); }
  assert.deepEqual(s.pets.owned, ['bun']); assert.equal(s.pets.walking, 'bun'); assert.equal(s.farm.bag.carrot, 2);
  assert.equal(feed(s, 'bun').treat, true);
  assert.equal(walkWith(s, 'pip'), null); assert.equal(walkWith(s, null).pets.walking, null);
  assert.equal(Object.keys(FAVS).length, 5);   // four critters and Twinkle (the Den Portal's egg)
});
test('errands: three a day, the same all day; giving pays coins and blocks once', () => {
  assert.deepEqual(pickErrands('p1', '2026-12-10'), pickErrands('p1', '2026-12-10'));
  const locked = emptySave('p1', 'wala');
  assert.equal(errandTalk(locked, '2026-12-10', 'mango'), null, 'not before the bridge');
  let s = errandsToday(open(), '2026-12-10');
  assert.equal(s.errands.list.length, 3);
  const x = s.errands.list[0];
  assert.equal(errandTalk(s, '2026-12-10', x.who).action.enabled, false);
  if (x.kind === 'fish') for (let i = 0; i < x.n; i++) s = landFish(s, 'wigglefin').save; else s.farm.bag[x.item] = x.n;
  assert.ok(errandTalk(s, '2026-12-10', x.who).action.enabled);
  const c0 = s.coins, b0 = Object.values(s.counts).reduce((a, n) => a + n, 0);
  const d = deliver(s, '2026-12-10', x.who);
  assert.equal(d.save.coins, c0 + 50); assert.equal(Object.values(d.save.counts).reduce((a, n) => a + n, 0), b0 + 2);
  assert.equal(deliver(d.save, '2026-12-10', x.who), null, 'only once');
  assert.equal(errandsToday(d.save, '2026-12-11').errands.list.every(e => !e.done), true);
  assert.equal(loadSave(store(d.save), 'willis').errands.list[0].done, true);
});
test('selling crops and fish: P1 and P3 words and coins', () => {
  let s = open(); s.farm.bag = { carrot: 3 }; s = landFish(s, 'moustache').save;
  assert.deepEqual(goodsHeld(s), ['carrot', 'moustache']);
  assert.equal(goodsLine('p1', 'carrot', 3), '3 carrots, 5¢ each');
  assert.equal(goodsLine('p3', 'carrot', 3), '3 carrots × 8¢ = $0.24');
  const r = sellGoods(s, 'p1', 'carrot', 3); assert.equal(r.cents, 15); assert.equal(r.save.farm.bag.carrot, undefined);
  assert.equal(sellGoods(s, 'p1', 'carrot', 4), null);
  assert.equal(sellGoods(s, 'p3', 'moustache', 1).cents, 75);
});
test('sticker book: pages from the save, new marks, and a page another feature adds', () => {
  let s = landFish(open(), 'sockfish').save;
  const p = stickerPages(s);
  assert.deepEqual(p.map(x => x.id), ['fish', 'crops', 'pets', 'robots']);
  assert.equal(p[0].found, 1); assert.equal(freshCount(s), 1);
  s = markLooked(s, 'fish'); assert.equal(freshCount(s), 0);
  s.deep = { fossils: ['snail-shell'] };
  assert.ok(stickerPages(s).some(x => x.id === 'fossils'));
  addStickerPage({ id: 'test-page', title: 'Test', when: () => false, items: () => [] });
  assert.ok(!stickerPages(s).some(x => x.id === 'test-page'));
});
