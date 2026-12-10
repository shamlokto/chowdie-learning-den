import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { register } from 'node:module';
import { emptySave, award, place, removeAt, migrate, ORIGIN as PLOT, PLOT as BOX, plotCells } from '../js/state.js';

/* layout.js belongs to Task 3. While it is missing, resolve './layout.js' to the test stub (same names, brief values). */
const realLayout = new URL('../js/layout.js', import.meta.url);
if (!existsSync(realLayout)) {
  const stub = new URL('./sites-layout-stub.mjs', import.meta.url).href;
  register('data:text/javascript,' + encodeURIComponent(
    `export async function resolve(s, c, n) { if (/\\/layout\\.js$/.test(s)) return { url: ${JSON.stringify(stub)}, shortCircuit: true }; return n(s, c); }`));
}
const X = await import('../js/sites.js');
const { BLUEPRINTS, siteCells, filledOf, siteNeeds, siteDone, allNeeds, whyNot, fillCell, clashes, finishHouse, checklist, WHERE, chowdieLine,
  finishRepair, REPAIR_CENTS, openGate, openChest, CHEST_CENTS, unfillCell, whyNotUndo, SUPPORT_LINE } = X;
const { BRIDGE, REPAIRS, GATE } = await import(existsSync(realLayout) ? realLayout.href : new URL('./sites-layout-stub.mjs', import.meta.url).href);

const countBy = bp => bp.cells.reduce((m, c) => (m[c[3]] = (m[c[3]] || 0) + 1, m), {});
const key = c => c[0] + ',' + c[1] + ',' + c[2];
const fillAll = (s, site) => {
  for (const c of siteCells(s, site)) if (!filledOf(s, site).includes(c.i)) s = fillCell(award(s, c.type, 1), site, c.i, c.type);
  return s;
};

test('cottage: 54 cells, the agreed counts, no duplicates, inside the plot, nothing floating', () => {
  const bp = BLUEPRINTS.cottage;
  assert.equal(bp.name, 'Cottage');
  assert.equal(bp.cells.length, 54);
  assert.deepEqual(countBy(bp), { stone: 11, brick: 9, plank: 15, glass: 4, roof: 15 });
  checkShape(bp);
  // the door: nothing at (2, 0..1, 2)
  for (const dy of [0, 1]) assert.ok(!bp.cells.some(c => c[0] === 2 && c[1] === dy && c[2] === 2));
});
function checkShape(bp) {
  const set = new Set(bp.cells.map(key));
  assert.equal(set.size, bp.cells.length);
  for (const [dx, dy, dz] of bp.cells) {
    assert.ok(dx + PLOT.x >= BOX.x0 && dx + PLOT.x < BOX.x0 + BOX.w && dy >= 0 && dy < BOX.h && dz + PLOT.z >= BOX.z0 && dz + PLOT.z < BOX.z0 + BOX.d);
  }
  // Weaker than the brief's "dy === 0 or the cell below is in the blueprint": that rule is broken by the brief's own blueprints
  // (door lintel, middle plank row, roof cap). Real check: each cell is on the ground, has a cell below, or is joined through
  // same-level blueprint cells to one that does.
  const ok = new Set(bp.cells.filter(([dx, dy, dz]) => dy === 0 || set.has(key([dx, dy - 1, dz]))).map(key));
  for (let grew = true; grew;) {
    grew = false;
    for (const [dx, dy, dz] of bp.cells) {
      if (ok.has(key([dx, dy, dz]))) continue;
      if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => ok.has(key([dx + a, dy, dz + b])))) { ok.add(key([dx, dy, dz])); grew = true; }
    }
  }
  assert.equal(ok.size, bp.cells.length, 'some cells float with no route to the ground');
}
test('tall: 74 cells, the agreed counts, and it does not overlap the cottage', () => {
  const bp = BLUEPRINTS.tall;
  assert.equal(bp.name, 'Tall House');
  assert.equal(bp.cells.length, 74);
  assert.deepEqual(countBy(bp), { stone: 13, brick: 23, plank: 12, glass: 6, roof: 20 });
  checkShape(bp);
  const cot = new Set(BLUEPRINTS.cottage.cells.map(key));
  assert.ok(!bp.cells.some(c => cot.has(key(c))));
  for (const [dx, , dz] of bp.cells) assert.ok(dx >= 3 && dx <= 7 && dz >= 4 && dz <= 7);
  for (const dy of [0, 1]) assert.ok(!bp.cells.some(c => c[0] === 5 && c[1] === dy && c[2] === 7));
});

test('siteCells: world coordinates, index i, types; bridge and repair sites come from layout', () => {
  const s = emptySave('p1');
  const h = siteCells(s, 'house');
  assert.equal(h.length, 54);
  assert.deepEqual(h[0], { i: 0, x: PLOT.x, y: PLOT.y, z: PLOT.z, type: 'stone' });
  assert.ok(h.every((c, n) => c.i === n));
  assert.deepEqual(siteCells(s, 'bridge').map(c => [c.x, c.y, c.z]), BRIDGE.cells);
  assert.ok(siteCells(s, 'bridge').every(c => c.type === 'plank'));
  assert.deepEqual(siteCells(s, 'repair:mango').map(c => [c.x, c.y, c.z, c.type]), REPAIRS.mango);
  assert.deepEqual(siteCells(s, 'nope'), []);
  const t = { ...s, house: { ...s.house, owned: ['cottage', 'tall'], current: 'tall', filled: { cottage: [], tall: [] } } };
  assert.equal(siteCells(t, 'house').length, 74);
});

test('fillCell: wrong type, no blocks, done cell, and an old plot block are all refused', () => {
  const s = award(emptySave('p1'), 'stone', 1);
  assert.equal(whyNot(s, 'house', 0, 'brick'), 'wrong');
  assert.equal(fillCell(s, 'house', 0, 'brick'), null);
  assert.equal(whyNot(emptySave('p1'), 'house', 0, 'stone'), 'empty');
  assert.equal(fillCell(emptySave('p1'), 'house', 0, 'stone'), null);
  assert.equal(whyNot(s, 'house', 0, 'stone'), null);
  const f = fillCell(s, 'house', 0, 'stone');
  assert.equal(f.counts.stone, 0);
  assert.deepEqual(filledOf(f, 'house'), [0]);
  assert.equal(s.counts.stone, 1); assert.deepEqual(filledOf(s, 'house'), []); // input untouched
  assert.equal(whyNot(award(f, 'stone', 1), 'house', 0, 'stone'), 'filled');
  assert.equal(fillCell(award(f, 'stone', 1), 'house', 0, 'stone'), null);
  // a v1 plot block at cell 0's world spot -> clash, and clashes(save) lists it
  const v1 = { version: 1, level: 'p1', counts: emptySave('p1').counts, places: emptySave('p1').places, plot: [[PLOT.x, PLOT.y, PLOT.z, 'brick']] };
  const old = migrate(v1);
  const withStone = award(old, 'stone', 1);
  assert.equal(whyNot(withStone, 'house', 0, 'stone'), 'clash');
  assert.equal(fillCell(withStone, 'house', 0, 'stone'), null);
  assert.deepEqual(clashes(withStone), [[PLOT.x, PLOT.y, PLOT.z, 'brick']]);
  assert.deepEqual(clashes(emptySave('p1')), []);
  // a block on a free cell inside the house is not a clash; neither is one on a filled cell's spot of another type of site
  const free = place(award(emptySave('p1'), 'brick', 1), PLOT.x + 2, PLOT.y, PLOT.z + 1, 'brick'); // the cottage's inside
  assert.deepEqual(clashes(free), []);
  // taking the old block back refunds it and clears the clash
  const back = removeAt(withStone, PLOT.x, PLOT.y, PLOT.z);
  assert.equal(back.counts.brick, 1); assert.deepEqual(clashes(back), []); assert.equal(whyNot(back, 'house', 0, 'stone'), null);
});

test('whyNot: bad indexes and unknown sites are refused, never thrown', () => {
  const s = award(emptySave('p1'), 'stone', 5);
  for (const i of [-1, 54, 999, 1.5, NaN, '0', null, undefined]) {
    assert.equal(whyNot(s, 'house', i, 'stone'), 'wrong');
    assert.equal(fillCell(s, 'house', i, 'stone'), null);
  }
  assert.equal(whyNot(s, 'nope', 0, 'stone'), 'wrong');
  assert.equal(whyNot(s, 'house', 0, 'dragon'), 'wrong');
  assert.equal(whyNot(s, 'house', 0, undefined), 'wrong');
});

test('needs fall as cells fill; done after the last; finishHouse is first time once', () => {
  let s = emptySave('p1');
  const total = n => Object.values(n).reduce((a, b) => a + b, 0);
  assert.equal(total(siteNeeds(s, 'house')), 54);
  assert.equal(siteDone(s, 'house'), false);
  const cells = siteCells(s, 'house');
  cells.forEach((c, n) => {
    s = award(s, c.type, 1);
    s = fillCell(s, 'house', c.i, c.type);
    assert.equal(total(siteNeeds(s, 'house')), 53 - n);
    assert.equal(siteDone(s, 'house'), n === 53);
  });
  assert.deepEqual(siteNeeds(s, 'house'), {});
  assert.deepEqual(Object.values(s.counts).filter(Boolean), []);
  const a = finishHouse(s);
  assert.equal(a.firstTime, true); assert.deepEqual(a.save.house.done, ['cottage']);
  const b = finishHouse(a.save);
  assert.equal(b.firstTime, false); assert.deepEqual(b.save.house.done, ['cottage']);
  // not finished yet: nothing happens
  const c = finishHouse(emptySave('p1'));
  assert.equal(c.firstTime, false); assert.deepEqual(c.save.house.done, []);
});

test('allNeeds counts the bridge, the repairs and the gate stone until each is done', () => {
  assert.deepEqual(allNeeds(emptySave('p1')), { stone: 11 + 6 + 10, plank: 15 + 6 + 2, brick: 9, glass: 4, roof: 15 });
  let s = fillAll(emptySave('p1'), 'bridge');
  assert.equal(siteDone(s, 'bridge'), true);
  assert.equal(allNeeds(s).plank, 15 + 2);
  s = fillAll(s, 'repair:mango');
  assert.deepEqual(allNeeds(s), { stone: 11 + 3 + 10, plank: 15 + 1, brick: 9, glass: 4, roof: 15 });
  s = { ...s, unlocks: { ...s.unlocks, gate: true } };
  assert.equal(allNeeds(s).stone, 11 + 3);
  s = fillAll(s, 'house');
  s = finishHouse(s).save;
  assert.deepEqual(allNeeds(s), { stone: 3, plank: 1 });
});

test('checklist: stone, brick, plank, glass, roof order; need falls as cells fill', () => {
  let s = emptySave('p1');
  assert.deepEqual(checklist(s), [{ type: 'stone', need: 11, have: 0 }, { type: 'brick', need: 9, have: 0 }, { type: 'plank', need: 15, have: 0 },
    { type: 'glass', need: 4, have: 0 }, { type: 'roof', need: 15, have: 0 }]);
  s = award(s, 'stone', 3);
  s = fillCell(s, 'house', 0, 'stone');
  assert.deepEqual(checklist(s)[0], { type: 'stone', need: 10, have: 2 });
  s = fillAll(s, 'house');
  assert.deepEqual(checklist(s), []);
});

test('Chowdie names the bridge first, then the first missing house block, never an "="', () => {
  const lines = [];
  let s = emptySave('p1');
  lines.push(chowdieLine(s));
  assert.match(chowdieLine(s), /bridge.*6 more planks.*Hawker Stall/);
  s = fillAll(s, 'bridge');
  s = award(s, 'stone', 11);
  lines.push(chowdieLine(s));
  assert.equal(chowdieLine(s), `Your house needs 9 more bricks. ${WHERE.brick}`);
  assert.match(chowdieLine(s), /River/);
  // with 10 stone held the first missing row is stone
  assert.match(chowdieLine(award(fillAll(emptySave('p1'), 'bridge'), 'stone', 10)), /needs 1 more stone\. Stone comes from the Robot Path/);
  s = fillAll(award(award(award(award(s, 'brick', 9), 'plank', 15), 'glass', 4), 'roof', 15), 'house');
  lines.push(chowdieLine(s));
  assert.equal(chowdieLine(s), 'Your house is finished! A bigger house plan is at the village shop.');
  s = finishHouse(s).save;
  assert.equal(chowdieLine(s), 'Your house is finished! A bigger house plan is at the village shop.');
  // one bridge plank left reads in the singular
  let b = award(emptySave('p1'), 'plank', 5);
  for (let i = 0; i < 5; i++) b = fillCell(b, 'bridge', i, 'plank');
  assert.match(chowdieLine(b), /needs 1 more plank\. /);
  assert.match(chowdieLine(fillCell(award(emptySave('p1'), 'plank', 1), 'bridge', 0, 'plank')), /needs 5 more planks/);
  for (const l of lines) assert.ok(!l.includes('='));
});

test('WHERE copy is verbatim', () => {
  assert.deepEqual(WHERE, {
    stone: 'Stone comes from the Robot Path.', plank: 'Planks come from the Hawker Stall.', brick: 'Bricks come from the River.',
    star: 'Star blocks come from the question by your plot.', glass: 'Win windows at the Bug Garden, or buy them at the shop.',
    roof: 'Win roof tiles at the Story Tent, or buy them at the shop.', lantern: 'Win lanterns at Lantern Pond, or buy them at the shop.', flower: 'Flower bushes are sold at the village shop.',
    sunstone: 'Sun-stones are dug in the mine.', moongem: 'Moon gems are dug in the mine.',
    ...Object.fromEntries(['red', 'blue', 'yellow', 'white'].map(t => [t, 'Colour blocks are a bonus for a super round at the Story Tent, Lantern Pond or Bug Garden.'])),
    land: 'Land blocks come from a super round, friendly robots, or a pack at the village shop.' });
});

test('filled indexes past a site (or junk) are ignored', () => {
  const s = emptySave('p1'); s.house.filled.cottage = [999, 54, 0, -1, 0, 1.5];
  assert.deepEqual(filledOf(s, 'house'), [0]);
  assert.deepEqual(siteNeeds(s, 'house'), { ...siteNeeds(emptySave('p1'), 'house'), stone: 10 });
  assert.equal(siteDone(s, 'house'), false);
  const t = emptySave('p1'); t.house.filled.cottage = Array.from({ length: 54 }, (_, i) => i + 1000);
  assert.deepEqual(siteNeeds(t, 'house'), siteNeeds(emptySave('p1'), 'house'));
  assert.equal(siteDone(t, 'house'), false);
  const u = emptySave('p1'); u.unlocks.bridge = [0, 6, 7, 99]; u.village.repairs.mango = [50];
  assert.deepEqual(filledOf(u, 'bridge'), [0]);
  assert.deepEqual(filledOf(u, 'repair:mango'), []);
  assert.deepEqual(filledOf(emptySave('p1'), 'zzz'), []);
});

test('the bridge and a repair fill through the same rules', () => {
  let s = award(emptySave('p1'), 'plank', 6);
  assert.equal(whyNot(s, 'bridge', 0, 'stone'), 'wrong');
  for (let i = 0; i < 6; i++) s = fillCell(s, 'bridge', i, 'plank');
  assert.equal(s.counts.plank, 0); assert.equal(siteDone(s, 'bridge'), true);
  assert.deepEqual(s.unlocks.bridge, [0, 1, 2, 3, 4, 5]);
  assert.equal(whyNot(award(s, 'plank', 1), 'bridge', 0, 'plank'), 'filled');
  const r = fillAll(emptySave('p1'), 'repair:toffee');
  assert.equal(siteDone(r, 'repair:toffee'), true); assert.equal(siteDone(r, 'repair:mango'), false);
  assert.equal(r.village.repairs.toffee.length, REPAIRS.toffee.length);
  assert.equal(clashes(r).length, 0);
});

test('finishRepair pays once and thanks once', () => {
  assert.equal(REPAIR_CENTS, 100);
  const sc = siteCells(emptySave('p1'), 'repair:mango').find(c => c.type === 'stone');
  const half = fillCell(award(emptySave('p1'), 'stone', 1), 'repair:mango', sc.i, 'stone');
  assert.equal(finishRepair(half, 'repair:mango').firstTime, false);
  assert.equal(finishRepair(half, 'mango').save.coins, 0);
  const done = fillAll(emptySave('p1'), 'repair:mango');
  const a = finishRepair(done, 'mango');
  assert.equal(a.firstTime, true); assert.equal(a.save.coins, 100); assert.deepEqual(a.save.village.thanked, ['mango']);
  const b = finishRepair(a.save, 'mango');
  assert.equal(b.firstTime, false); assert.equal(b.save.coins, 100);
  assert.equal(finishRepair(done, 'nobody').firstTime, false);
});

test('openGate needs 10 stone, spends it, and opens once', () => {
  assert.equal(GATE.stone, 10);
  assert.equal(openGate(award(emptySave('p1'), 'stone', 9)), null);
  const g = openGate(award(emptySave('p1'), 'stone', 10));
  assert.equal(g.counts.stone, 0); assert.equal(g.unlocks.gate, true);
  assert.equal(openGate(award(g, 'stone', 10)), null);
  assert.equal(openGate(award(emptySave('p1'), 'stone', 12)).counts.stone, 2);
});

test('the chest pays $2 once', () => {
  assert.equal(CHEST_CENTS, 200);
  const a = openChest(emptySave('p1'));
  assert.equal(a.firstTime, true); assert.equal(a.save.coins, 200); assert.equal(a.save.unlocks.chest, true);
  const b = openChest(a.save);
  assert.equal(b.firstTime, false); assert.equal(b.save.coins, 200);
});

test('sites.js never mutates its input', () => {
  const s = award(place(award(emptySave('p1'), 'brick', 1), PLOT.x, PLOT.y, PLOT.z, 'brick'), 'stone', 12);
  const snap = JSON.stringify(s);
  fillCell(s, 'house', 1, 'stone'); finishHouse(s); openGate(s); openChest(s); finishRepair(s, 'mango');
  clashes(s); allNeeds(s); checklist(s); chowdieLine(s); whyNot(s, 'house', 0, 'stone');
  assert.equal(JSON.stringify(s), snap);
  assert.deepEqual(plotCells(s), [[PLOT.x, PLOT.y, PLOT.z, 'brick']]);
});

const tallSave = () => { const s = emptySave('p1'); s.house.owned = ['cottage', 'tall']; s.house.current = 'tall'; s.house.filled.tall = []; return s; };
const stock = s => { for (const t of ['stone', 'brick', 'plank', 'glass', 'roof']) s = award(s, t, 80); return s; };

test('support: the reviewer shut-in order is refused, and floating cells too', () => {
  let s = stock(emptySave('p1'));
  const idx = (x, y, z) => siteCells(s, 'house').find(c => c.x === PLOT.x + x && c.y === PLOT.y + y && c.z === PLOT.z + z).i;
  assert.equal(SUPPORT_LINE, 'That block needs something under it first.');
  assert.equal(whyNot(s, 'house', idx(2, 4, 1), 'roof'), 'support');       // the roof ridge, nothing under or beside it
  assert.equal(whyNot(s, 'house', idx(1, 3, 1), 'plank'), 'support');      // the middle plank row, no neighbour yet
  assert.equal(whyNot(s, 'house', idx(0, 3, 0), 'roof'), 'support');       // wall below is open
  assert.equal(whyNot(s, 'house', idx(2, 2, 2), 'plank'), 'support');      // the door lintel
  assert.equal(whyNot(s, 'house', idx(0, 1, 0), 'brick'), 'support');
  assert.equal(whyNot(s, 'house', idx(0, 0, 0), 'stone'), null);
  assert.equal(fillCell(s, 'house', idx(2, 4, 1), 'roof'), null);
  // support is checked before the type: a wrong block on an unsupported cell says support
  assert.equal(whyNot(s, 'house', idx(0, 1, 0), 'stone'), 'support');
  // after the wall is filled below, the cell is allowed
  s = fillCell(s, 'house', idx(0, 0, 0), 'stone');
  assert.equal(whyNot(s, 'house', idx(0, 1, 0), 'brick'), null);
});

test('some fill order completes every cell of both houses, and of every site', () => {
  for (const [name, mk, site] of [['cottage', emptySave, 'house'], ['tall', tallSave, 'house'], ['bridge', emptySave, 'bridge'],
    ['mango', emptySave, 'repair:mango'], ['toffee', emptySave, 'repair:toffee']]) {
    let s = stock(mk('p1'));
    for (let guard = 0; !siteDone(s, site); guard++) {
      assert.ok(guard < 200, name + ' never finishes');
      // a simple adversary: always take the LAST allowed cell, so upper cells go as early as the rule permits
      const ok = siteCells(s, site).filter(c => whyNot(s, site, c.i, c.type) === null);
      assert.ok(ok.length > 0, name + ' is stuck');
      const c = ok[ok.length - 1];
      s = fillCell(s, site, c.i, c.type);
    }
  }
});

test('no order of the rule can strand a cell: random orders always finish', () => {
  let seed = 7; const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32;
  for (const mk of [emptySave, tallSave]) for (let run = 0; run < 25; run++) {
    let s = stock(mk('p1'));
    while (!siteDone(s, 'house')) {
      const ok = siteCells(s, 'house').filter(c => whyNot(s, 'house', c.i, c.type) === null);
      assert.ok(ok.length > 0);
      const c = ok[Math.floor(rnd() * ok.length)];
      s = fillCell(s, 'house', c.i, c.type);
    }
  }
});

test('undo refunds exactly one block and cannot be farmed', () => {
  const s0 = award(emptySave('p1'), 'stone', 2);
  const f = fillCell(s0, 'house', 0, 'stone');
  assert.equal(f.counts.stone, 1);
  const u = unfillCell(f, 'house', 0);
  assert.equal(u.counts.stone, 2); assert.deepEqual(filledOf(u, 'house'), []); assert.equal(u.coins, 0);
  assert.equal(unfillCell(u, 'house', 0), null);                 // nothing there to take back
  assert.equal(whyNotUndo(u, 'house', 0), 'notfilled');
  // fill, undo, fill, undo: always net zero
  let s = s0;
  for (let n = 0; n < 5; n++) { s = unfillCell(fillCell(s, 'house', 0, 'stone'), 'house', 0); assert.deepEqual(s.counts, s0.counts); }
  assert.equal(JSON.stringify(f.counts), JSON.stringify({ ...s0.counts, stone: 1 })); // input untouched
  for (const i of [-1, 54, 1.5, NaN, null]) assert.equal(unfillCell(f, 'house', i), null);
  assert.equal(unfillCell(f, 'nope', 0), null);
  // a cell with a filled cell on top of it stays until that one is taken back
  let t = stock(emptySave('p1'));
  t = fillCell(t, 'house', 0, 'stone');
  const above = siteCells(t, 'house').find(c => c.x === PLOT.x && c.y === PLOT.y + 1 && c.z === PLOT.z);
  t = fillCell(t, 'house', above.i, 'brick');
  assert.equal(unfillCell(t, 'house', 0), null); assert.equal(whyNotUndo(t, 'house', 0), 'holds');
  assert.equal(unfillCell(unfillCell(t, 'house', above.i), 'house', 0).counts.stone, 80);
});

test('undo is refused after a site is done and never reverts a reward', () => {
  let s = stock(emptySave('p1'));
  s = fillAll(s, 'house');
  assert.equal(whyNotUndo(s, 'house', 0), 'done');
  assert.equal(unfillCell(s, 'house', 0), null);
  s = finishHouse(s).save;
  assert.equal(unfillCell(s, 'house', 5), null);
  let r = fillAll(emptySave('p1'), 'repair:mango');
  r = finishRepair(r, 'mango').save;
  assert.equal(unfillCell(r, 'repair:mango', 0), null);
  assert.equal(r.coins, 100);
  let b = fillAll(emptySave('p1'), 'bridge');
  assert.equal(unfillCell(b, 'bridge', 5), null);
  // before it is done, a bridge cell can be undone
  b = award(emptySave('p1'), 'plank', 2); b = fillCell(b, 'bridge', 0, 'plank');
  assert.equal(unfillCell(b, 'bridge', 0).counts.plank, 2);
});

test('wave 3: the Toffee bump counts in allNeeds only after the bump and until it is fixed; it pays $1 once', async () => {
  const { allNeeds: needs, fillCell: fill, finishRepair: finish, siteCells: cells } = await import('../js/sites.js');
  const base = emptySave('p1');
  const before = needs(base);
  const b = structuredClone(base); b.robotQuest.bumped = true;
  const after = needs(b);
  assert.equal((after.stone || 0) - (before.stone || 0), 1); assert.equal((after.plank || 0) - (before.plank || 0), 1);
  let s = award(award(b, 'stone', 1), 'plank', 1);
  for (const c of cells(s, 'repair:toffee2')) s = fill(s, 'repair:toffee2', c.i, c.type);
  assert.deepEqual(needs(s), before);
  const r = finish(s, 'toffee2'); assert.equal(r.firstTime, true); assert.equal(r.save.coins, 100);
  assert.equal(finish(r.save, 'toffee2').firstTime, false);
});
