import test from 'node:test';
import assert from 'node:assert/strict';
import * as S from '../js/state.js';
import * as L from '../js/land.js';
import { BRIDGE } from '../js/layout.js';

/* a fake world: natural ground where x < 10 (top 6), water elsewhere (top 2), plus the save's made land (top 6) */
const topOf = save => (x, z) => (x < 10 || save.land.some(c => c[0] === x && c[1] === z) ? 6 : 2);
const withLand = (n = 10) => S.award(S.emptySave('p1', 'wala'), 'land', n);

test('land goes on water next to land, by the home island until the bridge is fixed', () => {
  let s = withLand();
  assert.equal(L.landWhyNot(s, 11, 30, topOf(s)), 'alone');
  assert.equal(L.landWhyNot(s, 9, 30, topOf(s)), 'notwater');
  assert.equal(L.landWhyNot(s, 10, 30, topOf(s)), null);
  s = L.placeLand(s, 10, 30, topOf(s)); assert.deepEqual(s.land, [[10, 30]]); assert.equal(s.counts.land, 9);
  assert.equal(L.landWhyNot(s, 11, 30, topOf(s)), null, 'next to made land is fine');
  assert.equal(L.landWhyNot(s, 10, 30, topOf(s)), 'taken');
  assert.equal(L.landWhyNot(S.emptySave('p1'), 10, 31, topOf(s)), 'empty');
  assert.equal(L.landWhyNot(s, 30, 15, () => 2), 'river');
  assert.equal(L.landWhyNot(s, 46, 30, x => (x < 47 ? 2 : 6)), 'bridge');
  const b = { ...s, unlocks: { ...s.unlocks, bridge: BRIDGE.cells.map((_, i) => i) } };
  assert.equal(L.landWhyNot(b, 46, 30, (x) => (x === 47 ? 6 : 2)), null);
  assert.equal(L.landWhyNot(b, 0, 30, topOf(s)), 'edge');
});
test('taking land back: not under blocks, never strands other made land', () => {
  let s = withLand();
  for (const x of [10, 11, 12]) s = L.placeLand(s, x, 30, topOf(s));
  assert.equal(L.landTakeWhyNot(s, 11, 30, topOf(s)), 'strand');
  assert.equal(L.landTakeWhyNot(s, 12, 30, topOf(s)), null);
  s = L.takeLand(s, 12, 30, topOf(s)); assert.equal(s.counts.land, 8); assert.deepEqual(s.land, [[10, 30], [11, 30]]);
  const t = S.placeIn(S.award(s, 'brick', 1), 'land', 11, 6, 30, 'brick');
  assert.ok(t); assert.equal(L.landTakeWhyNot(t, 11, 30, topOf(t)), 'holds');
  assert.equal(S.placeIn(t, 'land', 11, 6 + S.LAND_H, 30, 'brick'), null, 'about 8 high');
});
test('plots: open rules, plot-relative cells, salvage keeps good cells and nothing is lost', () => {
  let s = S.award(S.emptySave('p1', 'wala'), 'brick', 3);
  const M = S.PLOTS.meadow, B = S.PLOTS.beach;
  assert.equal(S.placeIn(s, 'meadow', M.x0, 6, M.z0, 'brick'), null, 'closed before the bridge');
  s.unlocks.bridge = [0, 1, 2, 3, 4, 5];
  s = S.placeIn(s, 'meadow', M.x0 + 2, 7, M.z0 + 1, 'brick'); assert.deepEqual(s.plots.meadow, [[2, 1, 1, 'brick']]);
  assert.equal(S.placeIn(s, 'beach', B.x0, 6, B.z0, 'brick'), null, 'needs the deed');
  s.unlocks.beach = true; s = S.placeIn(s, 'beach', B.x0, 6, B.z0, 'brick');
  assert.equal(S.plotAt(s, M.x0, M.z0), 'meadow'); assert.equal(S.plotAt(s, 18, 26), 'home'); assert.equal(S.plotAt(s, 0, 0), null);
  const st = { m: {}, getItem(k) { return this.m[k] ?? null; }, setItem(k, v) { this.m[k] = v; } };
  const j = JSON.parse(JSON.stringify(s)); j.plots.garden = [[99, 0, 0, 'brick'], 'x']; j.land = [[1, 2], [1, 2], 'y']; j.landBuilt = [[1, 6, 2, 'brick'], [5, 6, 5, 'brick']];
  st.setItem('denIsland:willis', JSON.stringify(j));
  const r = S.loadSave(st, 'willis');
  assert.deepEqual(r.plots.meadow, s.plots.meadow); assert.deepEqual(r.plots.beach, s.plots.beach); assert.deepEqual(r.plots.garden, []);
  assert.deepEqual(r.land, [[1, 2]]); assert.deepEqual(r.landBuilt, [[1, 6, 2, 'brick']]);
  assert.deepEqual(S.removeIn(s, 'meadow', M.x0 + 2, 7, M.z0 + 1).plots.meadow, []);
  const old = JSON.parse(JSON.stringify(S.emptySave('p1', 'wala'))); delete old.plots; delete old.land; delete old.landBuilt; old.plot = [[0, 0, 0, 'brick'], [7, 5, 7, 'glass']];
  st.setItem('denIsland:willis', JSON.stringify(old));
  assert.deepEqual(S.loadSave(st, 'willis').plot, old.plot, 'an old 8 x 8 save keeps every block, in place');
  assert.deepEqual(S.plotCells(S.loadSave(st, 'willis')), [[20, 6, 29, 'brick'], [27, 11, 36, 'glass']]);
});
