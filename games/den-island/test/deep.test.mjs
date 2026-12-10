import { test } from 'node:test';
import assert from 'node:assert/strict';
import { emptySave, addTool, award, loadSave, BLOCK_TYPES, TOOL_IDS } from '../js/state.js';
import {
  DEEP, LAYERS, cellKind, refresh, digAt, isDugAt, dugCells, whyNot, encodeDug, decodeDug, puzzlePay, startSmelt, collect, forgeLeft,
  smeltable, RECIPES, FURNITURE, recipeState, make, seeOnce, layerAt, PUZZLE_KINDS, FINDS,
} from '../js/deep.js';
import { salvageDeep } from '../js/deepsave.js';
import { SELLABLE, SELL_PRICE, sell } from '../js/economy.js';
import { pickTier } from '../js/mine.js';
import { DEEP_BLOCK_ID, DEEP_BLOCK_TEX, DEEP_BLOCK_NAMES } from '../js/deepvox.js';

const DAY = '2026-12-10';
const withPicks = (n, s = emptySave('p1')) => ['twig', 'pebble', 'shiny', 'goldpick', 'starpick'].slice(0, n).reduce((a, t) => addTool(a, t), s);
const fresh = (n = 1) => refresh(withPicks(n), DAY);

test('five layers cover the hill top to bottom, deeper needs a better pick', () => {
  assert.equal(LAYERS.length, 5);
  for (let y = DEEP.yMin; y <= DEEP.yTop; y++) assert.ok(layerAt(y));
  assert.deepEqual(LAYERS.map(l => l.tier), [1, 2, 3, 4, 5]);
  assert.equal(pickTier(withPicks(5)), 5);
});

test('the mine is the same all day and different the next day; rarer finds sit deeper', () => {
  const count = (day, y0, y1) => { const c = {}; for (let y = y0; y <= y1; y++) for (let z = DEEP.z0; z <= DEEP.z1; z++) for (let x = DEEP.x0; x <= DEEP.x1; x++) { const k = cellKind(day, x, y, z); c[k] = (c[k] || 0) + 1; } return c; };
  assert.deepEqual(count(DAY, 5, 19), count(DAY, 5, 19));
  let diff = 0; for (let x = DEEP.x0; x <= DEEP.x1; x++) if (cellKind(DAY, x, 12, 20) !== cellKind('2026-12-11', x, 12, 20)) diff++;
  assert.ok(diff > 0);
  const top = count(DAY, 17, 19), core = count(DAY, 5, 7);
  assert.ok(top.copper > 0 && !top.gold && !top.crystal && !top.opal);
  assert.ok(core.opal > 0 && core.crystal > 0 && !core.copper);
  const all = count(DAY, 5, 19);
  for (const k of ['copper', 'silver', 'gold', 'crystal', 'opal', 'fossil', 'tablet']) assert.ok(all[k] > 0, k);
  assert.equal(cellKind(DAY, DEEP.x0 - 1, 10, 20), null);
  assert.equal(cellKind(DAY, 110, 10, 30), 'shaft');
});

test('a dig at feet level opens a doorway two high; a floor dig opens one block; the bitset round-trips', () => {
  let s = fresh(1);
  const r = digAt(s, 104, 19, 20, 19);   // a hero in a hole at feet 19 digs the wall next to them
  assert.ok(r.save); assert.equal(r.cells.length, 1);   // the block above is above the hill top: nothing more
  const r2 = digAt(r.save, 104, 18, 20, 20 - 1);   // standing at the top layer, the floor under a block
  assert.ok(r2.save); assert.equal(r2.cells.length, 1);
  s = r2.save;
  const r3 = digAt(s, 105, 18, 20, 18);
  assert.deepEqual(r3.cells, [[105, 18, 20], [105, 19, 20]]);
  s = r3.save;
  assert.ok(isDugAt(s, 105, 19, 20) && isDugAt(s, 104, 18, 20) && !isDugAt(s, 106, 18, 20));
  assert.equal(dugCells(s).length, 4);
  assert.deepEqual([...decodeDug(encodeDug(decodeDug(s.deep.dug)))], [...decodeDug(s.deep.dug)]);
  assert.equal(digAt(s, 105, 18, 20, 18).why, 'dug');
  assert.equal(digAt(s, 110, 18, 30, 18).why, 'shaft');
  assert.equal(digAt(s, 99, 18, 20, 18).why, 'outside');
  assert.equal(digAt(s, 104, 15, 20, 15).why, 'tooHard');
  assert.equal(digAt(refresh(emptySave('p1'), DAY), 104, 19, 20, 19).why, 'noPick');
});

test('digging pays: finds give their block, plain rock a stone one time in three, a puzzle comes back to ask', () => {
  let s = fresh(5); const got = {}; let puzzles = 0, rock = 0;
  for (let y = DEEP.yTop; y >= DEEP.yMin; y--) for (let z = DEEP.z0; z <= DEEP.z1; z++) for (let x = DEEP.x0; x <= DEEP.x1; x++) {
    const k = cellKind(DAY, x, y, z); if (k === 'shaft') continue;
    const r = digAt(s, x, y, z, -1); assert.ok(r.save, `${x},${y},${z}`); s = r.save;
    for (const [t, n] of Object.entries(r.gives)) got[t] = (got[t] || 0) + n;
    if (r.puzzle) { puzzles++; assert.ok(PUZZLE_KINDS.includes(r.puzzle.kind)); assert.ok(['earth', 'ice', 'fire'].includes(r.puzzle.element)); }
    if (k === 'rock') rock++;
  }
  for (const k of ['copper', 'silver', 'gold', 'crystal', 'opal', 'fossil', 'sunstone', 'moongem']) assert.ok(got[k] > 0, k);
  assert.ok(puzzles > 0);
  assert.ok(got.stone > rock * 0.2 && got.stone < rock * 0.5);
  for (const t of Object.keys(got)) assert.equal(s.counts[t], got[t]);
  // the next day the mine is full again, and nothing owned is lost
  const n = refresh(s, '2026-12-11');
  assert.equal(n.deep.dug, ''); assert.equal(n.deep.day, '2026-12-11'); assert.deepEqual(n.counts, s.counts);
  assert.equal(refresh(n, '2026-12-11'), n);
});

test('puzzles pay well when right first time; a stop still keeps the fossil already found', () => {
  const s = emptySave('p1');
  const a = puzzlePay(s, 'chest', 'p1', { firstRight: true });
  assert.equal(a.save.coins, 300); assert.equal(a.save.counts.crystal, 1);
  assert.equal(puzzlePay(s, 'chest', 'p3', { firstRight: false, retryRight: true }).save.coins, 110);
  assert.equal(puzzlePay(s, 'fossil', 'p1', { cancelled: true }).save.coins, 0);
  assert.equal(puzzlePay(s, 'tablet', 'p1', { firstRight: true }).cents, 200);
  // Willis's money: whole dollars or cents under $1
  for (const k of PUZZLE_KINDS) for (const how of [{ firstRight: true }, { retryRight: true }, {}]) {
    const c = puzzlePay(s, k, 'p1', how).cents; assert.ok(c < 100 || c % 100 === 0, `${k} ${c}`);
  }
});

test('the forge: three ore make a bar after a short wait; a reload or an odd clock never keeps the bars', () => {
  let s = award(emptySave('p1'), 'copper', 7);
  assert.equal(smeltable(s, 'copper'), 2); assert.equal(smeltable(s, 'stone'), 0);
  s = startSmelt(s, 'copper', 1000);
  assert.equal(s.counts.copper, 1); assert.deepEqual(s.deep.forge, { bar: 'copperbar', n: 2, done: 7000 });
  assert.equal(startSmelt(award(s, 'copper', 3), 'copper', 1000), null);   // one smelt at a time
  assert.equal(forgeLeft(s, 4000), 3); assert.equal(collect(s, 4000), null);
  const c = collect(s, 7000); assert.equal(c.save.counts.copperbar, 2); assert.equal(c.save.deep.forge, null);
  assert.ok(collect(s, -100000));   // the clock went back: the bars come out
  const re = loadSave({ getItem: () => JSON.stringify(s) }, 'willis');
  assert.deepEqual(re.deep.forge, s.deep.forge);
});

test('the bench: picks in order, furniture from bars and blocks', () => {
  assert.ok(FURNITURE.length >= 10);
  for (const t of FURNITURE) { assert.ok(BLOCK_TYPES.includes(t), t); assert.ok(DEEP_BLOCK_ID[t] && DEEP_BLOCK_TEX[t] && DEEP_BLOCK_NAMES[t], t); }
  for (const t of Object.values(FINDS)) assert.ok(BLOCK_TYPES.includes(t));
  assert.ok(TOOL_IDS.includes('goldpick') && TOOL_IDS.includes('starpick'));
  let s = withPicks(2);
  for (const [t, n] of [['copperbar', 2], ['goldbar', 2], ['plank', 3], ['copper', 2]]) s = award(s, t, n);
  assert.equal(recipeState(s, 'goldpick'), 'locked');   // the Shiny Pick comes first
  s = addTool(s, 'shiny');
  assert.equal(recipeState(s, 'goldpick'), 'ok');
  s = make(s, 'goldpick'); assert.equal(pickTier(s), 4); assert.equal(s.counts.goldbar, 0);
  assert.equal(recipeState(s, 'goldpick'), 'have'); assert.equal(make(s, 'goldpick'), null);
  assert.equal(recipeState(s, 'starpick'), 'short');
  const t = make(s, 'table'); assert.equal(t.counts.table, 2); assert.equal(t.counts.plank, 1); assert.equal(t.counts.copper, 0);
  assert.equal(make(t, 'table'), null);
  for (const r of RECIPES) assert.ok(Object.keys(r.needs).every(k => BLOCK_TYPES.includes(k)), r.id);
});

test('bars and finds sell at the stall for good coins', () => {
  for (const t of ['copper', 'silver', 'gold', 'crystal', 'opal', 'fossil', 'copperbar', 'silverbar', 'goldbar']) {
    assert.ok(SELLABLE.includes(t)); assert.ok(SELL_PRICE.p1[t] < 100 || SELL_PRICE.p1[t] % 100 === 0, t);
  }
  assert.ok(SELL_PRICE.p1.copperbar > 3 * SELL_PRICE.p1.copper && SELL_PRICE.p3.goldbar > 3 * SELL_PRICE.p3.gold);
  const r = sell(award(emptySave('p3'), 'goldbar', 2), 'p3', 'goldbar', 2);
  assert.equal(r.cents, 420);
});

test('the deep save field: defaults for old saves, salvage drops junk, lines once', () => {
  const old = loadSave({ getItem: () => JSON.stringify({ ...emptySave('p1'), deep: undefined }) }, 'willis');
  assert.deepEqual(old.deep, { day: null, dug: '', forge: null, seen: [] });
  assert.deepEqual(salvageDeep({ day: 'x', dug: 5, forge: { bar: 'cake', n: 1, done: 1 }, seen: [1, 'a', 'a'] }), { day: null, dug: '', forge: null, seen: ['a'] });
  const a = seeOnce(emptySave('p1'), 'tip'); assert.ok(a.first); assert.equal(seeOnce(a.save, 'tip').first, false);
  assert.equal(whyNot(fresh(1), 104, 19, 20), null);
});
