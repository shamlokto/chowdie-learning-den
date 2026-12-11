import test from 'node:test';
import assert from 'node:assert/strict';
import { refundLand, reshaped, REFUND_TOAST, takeRefund } from '../js/landfix.js';
import { loadSave } from '../js/state.js';
import { BACKUP_SUFFIX } from '../js/backup.js';

const mem = (o = {}) => { const m = new Map(Object.entries(o)); return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k), m }; };
/* an old (pre-remake) save with land in the strait by the highland (reshaped) and by the home island (kept) */
const old = {
  version: 2, level: 'p1', hero: 'wala', coins: 250,
  counts: { brick: 1, glass: 0, roof: 0, plank: 0, stone: 0, lantern: 0, flower: 0, star: 0, land: 2 },
  plot: [], places: { robot: { passed: [] }, hawker: { passed: [] }, river: { passed: [] } }, inventory: { tools: ['twig'], potions: [] },
  house: { current: 'cottage', owned: ['cottage'], filled: { cottage: [] }, done: [] }, village: { repairs: { mango: [], toffee: [] }, thanked: [] },
  unlocks: { bridge: [0, 1, 2, 3, 4, 5], gate: false, chest: false },
  land: [[50, 20], [51, 20], [3, 40]], landBuilt: [[50, 6, 20, 'brick'], [50, 7, 20, 'glass'], [3, 6, 40, 'roof']],
};

test('reshaped: the highland, the hill, lairs and paths are; the home strait and the village are not', () => {
  assert.equal(reshaped(50, 20), true); assert.equal(reshaped(98, 54), true); assert.equal(reshaped(30, 108), true); assert.equal(reshaped(36, 90), true);
  assert.equal(reshaped(3, 40), false); assert.equal(reshaped(26, 62), false);
});

test('refundLand gives back every land column and block in reshaped ground, once', () => {
  const r = refundLand(old);
  assert.equal(r.toast, REFUND_TOAST);
  assert.deepEqual(r.save.land, [[3, 40]]);
  assert.deepEqual(r.save.landBuilt, [[3, 6, 40, 'roof']]);
  assert.equal(r.save.counts.land, 4); assert.equal(r.save.counts.brick, 2); assert.equal(r.save.counts.glass, 1);
  assert.equal(r.save.saga.landFixed, true);
  assert.deepEqual(takeRefund(), { land: 2, blocks: { brick: 1, glass: 1 } }); assert.equal(takeRefund(), null);
  const again = refundLand(r.save);
  assert.equal(again.toast, null); assert.equal(again.save, r.save);
  assert.equal(old.land.length, 3, 'the input is not changed');
});

test('loadSave: an old save without saga is backed up byte for byte before the refund changes it', () => {
  const raw = JSON.stringify(old), st = mem({ 'denIsland:willis': raw, 'denIsland:willis:keep': raw });
  const s = loadSave(st, 'willis');
  assert.equal(st.getItem('denIsland:willis' + BACKUP_SUFFIX), raw, 'the backup holds the untouched original');
  assert.equal(st.getItem('denIsland:willis:keep' + BACKUP_SUFFIX), raw);
  assert.equal(s.coins, 250); assert.deepEqual(s.inventory.tools, ['twig']);
  assert.equal(s.counts.land, 4); assert.equal(s.counts.brick, 2);
  assert.ok(!s.land.some(c => c[0] === 50));
  assert.equal(st.getItem('denIsland:willis'), raw, 'loading writes nothing to the save itself');
});

test('loadSave: a save with nothing to refund keeps its land, and any backup is the untouched original', () => {
  const o = { ...old, land: [[3, 40]], landBuilt: [] }, raw = JSON.stringify(o), st = mem({ 'denIsland:megan': raw });
  const s = loadSave(st, 'megan');
  assert.deepEqual(s.land, [[3, 40]]); assert.equal(s.counts.land, 2);
  const b = st.getItem('denIsland:megan' + BACKUP_SUFFIX); assert.ok(b === null || b === raw);
});
