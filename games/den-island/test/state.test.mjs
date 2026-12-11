import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import * as S from '../js/state.js';
const require = createRequire(import.meta.url);
const core = require('../../shared/den-games-core.js');
const RobotQ = require('../../robot-rush/questions.js');
const HawkerQ = require('../../hawker-stall/questions.js');
const fns = { score: core.score, robotResult: RobotQ.result, hawkerPass: HawkerQ.PASS };
const mem = (init = {}) => { const m = { ...init }; return { getItem: k => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v); }, m }; };
const P = { x0: S.ORIGIN.x, y0: S.ORIGIN.y, z0: S.ORIGIN.z, h: S.PLOT.h };   // M2: saves are relative to ORIGIN, the old plot corner
const BX = S.PLOT;

test('keys and default levels', () => {
  assert.equal(S.childKey('willis'), 'denIsland:willis');
  assert.equal(S.childKey(null), 'denIsland:guest');
  assert.equal(S.childKey('stranger'), 'denIsland:guest');
  assert.equal(S.defaultLevel('willis'), 'p1');
  assert.equal(S.defaultLevel('megan'), 'p3');
  assert.equal(S.defaultLevel('daddy'), null);
  assert.equal(S.BLOCK_TYPES.length, 36);   // more-to-do M1: red, blue, yellow, white; M2: land; the Deep Mine: 21 more
  assert.equal(S.PLOT.w, 12); assert.equal(S.PLOT.d, 12); assert.equal(S.PLOT.h, 10);   // M2: the home plot grew from 8 x 8 x 6
});

test('loadSave falls back to an empty save', () => {
  const key = S.childKey('willis');
  for (const raw of [undefined, '{bad json', JSON.stringify({ version: 0 }), JSON.stringify({ version: 1, plot: 'x' })]) {
    const st = mem(raw === undefined ? {} : { [key]: raw });
    assert.deepEqual(S.loadSave(st, 'willis'), S.emptySave('p1', 'wala'));
  }
  assert.deepEqual(S.loadSave({ getItem() { throw new Error('blocked'); } }, 'megan'), S.emptySave('p3', 'flamecharge'));
  assert.deepEqual(S.loadSave(mem(), 'daddy'), S.emptySave(null));
});

const savedWith = (mut, user = 'willis') => {
  let s = S.award(S.emptySave('p1', S.defaultHero(user)), 'brick', 4);
  s = S.place(s, P.x0, P.y0, P.z0, 'brick');
  s = S.place(s, P.x0 + 1, P.y0, P.z0, 'brick');
  s = S.markPassed(s, 'hawker', 2).save;
  const j = JSON.parse(JSON.stringify(s)); mut(j);
  return { s, loaded: S.loadSave(mem({ [S.childKey(user)]: JSON.stringify(j) }), user) };
};

test('loadSave salvages per field', () => {
  // v2 plot cells are plot-relative: (-1, 0, 0) is outside, (0, 0, 0) repeats the first placed block
  let r = savedWith(j => j.plot.push([-3, 0, 0, 'brick'], [10, 0, 0, 'brick'], [0, 0, 1, 'nope'], 'junk', [0, 0, 0, 'glass']));
  assert.deepEqual(r.loaded, r.s, 'bad and duplicate blocks dropped, good kept');
  r = savedWith(j => { j.counts.brick = -3; j.counts.glass = 1.5; delete j.counts.star; j.counts.roof = 'x'; });
  assert.deepEqual(r.loaded.plot, r.s.plot);
  assert.deepEqual(r.loaded.counts, S.emptySave('p1', 'wala').counts);
  r = savedWith(j => { j.level = 'p9'; });
  assert.equal(r.loaded.level, 'p1'); assert.deepEqual(r.loaded.plot, r.s.plot);
  r = savedWith(j => { j.level = 'p9'; }, 'daddy');
  assert.equal(r.loaded.level, null);
  r = savedWith(j => { j.places.hawker.passed.push('2', null, 0, -1, 1.5, 2); j.places.river = 5; });
  assert.deepEqual(r.loaded.places.hawker.passed, [2]);
  assert.deepEqual(r.loaded.places.river, { passed: [] });
  assert.deepEqual(r.loaded.plot, r.s.plot);
  r = savedWith(j => { j.counts.brick = 'many'; j.version = 1; });
  assert.equal(r.loaded.counts.brick, 0);
});

test('unrecoverable shapes give an empty save', () => {
  const key = S.childKey('willis');
  for (const v of [null, 5, [], { version: 1, plot: [], places: {} }, { version: 1, plot: [], counts: {} }, { version: 1, plot: [], counts: [], places: {} }, { version: 1, counts: {}, places: {} }]) {
    assert.deepEqual(S.loadSave(mem({ [key]: JSON.stringify(v) }), 'willis'), S.emptySave('p1', 'wala'));
  }
});

test('round trip and write errors', () => {
  const st = mem();
  let s = S.award(S.emptySave('p1', 'wala'), 'brick', 3);
  s = S.place(s, P.x0, P.y0, P.z0, 'brick');
  S.writeSave(st, 'willis', s);
  assert.deepEqual(S.loadSave(st, 'willis'), s);
  assert.doesNotThrow(() => S.writeSave({ setItem() { throw new Error('full'); } }, 'willis', s));
});

test('canPlace bounds', () => {
  const s = S.award(S.emptySave('p1'), 'brick', 2);
  assert.equal(S.canPlace(s, P.x0, P.y0, P.z0), true);
  assert.equal(S.canPlace(s, BX.x0, P.y0, BX.z0), true); assert.equal(S.canPlace(s, BX.x0 - 1, P.y0, P.z0), false);
  assert.equal(S.canPlace(s, BX.x0 + BX.w, P.y0, P.z0), false);
  assert.equal(S.canPlace(s, P.x0, P.y0, BX.z0 + BX.d), false);
  assert.equal(S.canPlace(s, P.x0, P.y0 - 1, P.z0), false);
  assert.equal(S.canPlace(s, P.x0, P.y0 + P.h, P.z0), false);
  assert.equal(S.canPlace(s, P.x0, P.y0 + P.h - 1, P.z0), true);
  const t = S.place(s, P.x0, P.y0, P.z0, 'brick');
  assert.equal(S.canPlace(t, P.x0, P.y0, P.z0), false);
});

test('place and removeAt', () => {
  const s = S.award(S.emptySave('p1'), 'glass', 2);
  const frozen = JSON.stringify(s);
  const t = S.place(s, P.x0 + 1, P.y0, P.z0 + 1, 'glass');
  assert.equal(JSON.stringify(s), frozen);
  assert.equal(t.counts.glass, 1);
  assert.deepEqual(S.removeAt(t, P.x0 + 1, P.y0, P.z0 + 1), s);
  assert.equal(S.removeAt(t, 5, 5, 5), null);
  assert.equal(S.removeAt(t, P.x0 + 2, P.y0, P.z0), null);
  assert.equal(S.place(S.emptySave('p1'), P.x0, P.y0, P.z0, 'brick'), null);
  assert.equal(S.place(t, BX.x0 - 1, P.y0, P.z0, 'glass'), null);
});

test('setLevel keeps progress', () => {
  let s = S.award(S.emptySave('p1'), 'star', 4);
  s = S.place(s, P.x0, P.y0, P.z0, 'star');
  s = S.markPassed(s, 'hawker', 1).save;
  const t = S.setLevel(s, 'p3');
  assert.equal(t.level, 'p3');
  assert.deepEqual(t.counts, s.counts); assert.deepEqual(t.plot, s.plot); assert.deepEqual(t.places, s.places);
});

test('markPassed and rewardFor', () => {
  const s = S.emptySave('p1');
  const a = S.markPassed(s, 'robot', 2);
  assert.equal(a.firstTime, true);
  assert.equal(S.markPassed(a.save, 'robot', 2).firstTime, false);
  assert.deepEqual(s.places.robot.passed, []);
  for (const p of ['robot', 'hawker', 'river']) for (let n = 1; n <= 4; n++) {
    const r = S.rewardFor(p, n);
    assert.ok(S.BLOCK_TYPES.includes(r.type)); assert.equal(r.n, 5);
  }
});

test('stageResult uses the old pass marks', () => {
  const o = (first, second, missed) => [...Array(first).fill('first'), ...Array(second).fill('second'), ...Array(missed).fill('missed')];
  assert.deepEqual(S.stageResult('river', o(5, 0, 1), fns), { points: 5, passed: true });
  assert.equal(S.stageResult('river', o(4, 1, 1), fns).passed, false);
  assert.equal(S.stageResult('river', o(4, 2, 0), fns).passed, true);
  assert.equal(S.stageResult('hawker', o(HawkerQ.PASS, 0, 8 - HawkerQ.PASS), fns).passed, true);
  assert.equal(S.stageResult('hawker', o(HawkerQ.PASS - 1, 0, 9 - HawkerQ.PASS), fns).passed, false);
  const waves = [o(6, 0, 0), o(6, 0, 0), o(8, 0, 0)];
  assert.equal(S.stageResult('robot', { waves, boss: 'first' }, fns).passed, true);
  assert.equal(S.stageResult('robot', { waves, boss: 'missed' }, fns).passed, false);
  assert.equal(S.stageResult('robot', { waves: [o(6, 0, 0), o(6, 0, 0), o(5, 0, 3)], boss: 'first' }, fns).passed, false);
});

test('markPassed rejects bad stages; setLevel rejects bad levels', () => {
  const s = S.emptySave('p1');
  for (const bad of ['2', undefined, 0, -1, 1.5, null]) {
    const r = S.markPassed(s, 'robot', bad);
    assert.equal(r.firstTime, false); assert.deepEqual(r.save, s);
  }
  assert.deepEqual(S.setLevel(s, 'p2'), s);
  assert.equal(S.stageResult('moon', [], fns).passed, false);
});

test('shownStage: P3 stages are stored as the shown stage + 4, for every place; the stored number alone decides', () => {
  for (const place of S.PLACES) {
    for (let n = 1; n <= 5; n++) {
      if (place === 'river') continue;
      assert.equal(S.shownStage(4 + n, place), n, `${place} p3 stage ${n}`);
      assert.equal(S.shownStage(n <= 4 ? n : 4, place), n <= 4 ? n : 4);   // P1 stages 1-4 show as themselves
    }
    if (place !== 'river') assert.equal(S.starLabel(place, 7), `Den Island · ${place} stage 3`);   // even if the level was switched mid-stage
    assert.equal(S.starLabel(place, 2), `Den Island · ${place} stage 2`);
  }
});

test('P3_BASE: every place has a base at least its P1 stage count, and robot/hawker keep 4 (saves and star keys depend on it)', () => {
  const P1_STAGES = { robot: 4, hawker: 2, river: 5 };
  for (const p of S.PLACES) assert.ok(S.P3_BASE[p] >= P1_STAGES[p], p);
  assert.equal(S.P3_BASE.robot, 4); assert.equal(S.P3_BASE.hawker, 4);
});

test('shownStage: the river has five P1 stages, so its P3 stages are stored 6-8', () => {
  for (let n = 1; n <= 5; n++) assert.equal(S.shownStage(n, 'river'), n);
  for (let n = 1; n <= 3; n++) assert.equal(S.shownStage(5 + n, 'river'), n);
  assert.equal(S.starLabel('river', 6), 'Den Island · river stage 1');
  assert.equal(S.starLabel('river', 5), 'Den Island · river stage 5');
});
const store = init => mem(init);

// ---------- save version 2 ----------
const V1 = { version: 1, level: 'p3', counts: { brick: 3, glass: 0, roof: 0, plank: 2, stone: 7, lantern: 0, flower: 0, star: 1 },
  plot: [[21, 6, 30, 'brick'], [99, 6, 30, 'brick']], places: { robot: { passed: [1, 5] }, hawker: { passed: [8] }, river: { passed: [6] } } };

test('v1 migrates to v2 with nothing lost', () => {
  const s = S.loadSave(store({ 'denIsland:megan': JSON.stringify(V1) }), 'megan');
  assert.equal(S.SAVE_VERSION, 2);
  assert.equal(s.version, 2); assert.equal(s.level, 'p3'); assert.equal(s.hero, 'flamecharge'); assert.equal(s.coins, 0);
  assert.deepEqual(s.counts, { ...Object.fromEntries(S.BLOCK_TYPES.map(t => [t, 0])), ...V1.counts }); assert.deepEqual(s.places, V1.places);          // P3 stages stay as stored (P3_BASE)
  assert.deepEqual(s.plot, [[1, 0, 1, 'brick']]); assert.deepEqual(S.plotCells(s), [[21, 6, 30, 'brick']]);
  assert.deepEqual(s.inventory, { tools: [], potions: [] });
  assert.deepEqual(s.house, { current: 'cottage', owned: ['cottage'], filled: { cottage: [] }, done: [] });
  assert.deepEqual(s.village, { repairs: { mango: [], toffee: [], toffee2: [] }, thanked: [] });
  assert.deepEqual(s.unlocks, { bridge: [], gate: false, chest: false, boulder: false, beach: false });
});
test('migrate converts a v1 save directly, and refuses a non-v1 shape', () => {
  const m = S.migrate(V1);
  assert.equal(m.version, 2); assert.deepEqual(m.plot, [[1, 0, 1, 'brick']]);
  // a direct migrate is a whole v2 save: every v2 field, with the v2 defaults (hero is left to loadSave, which knows the child)
  const want = { ...S.emptySave('p3'), counts: V1.counts, places: V1.places, plot: [[1, 0, 1, 'brick']] };
  assert.deepEqual(m, want);
  assert.doesNotThrow(() => S.addCoins(m, 5));
  assert.equal(S.migrate({ version: 2 }), null); assert.equal(S.migrate(null), null);
});
test('a parent or guest migrates with hero null', () => {
  assert.equal(S.loadSave(store({ 'denIsland:daddy': JSON.stringify({ ...V1, level: 'p1' }) }), 'daddy').hero, null);
  assert.equal(S.loadSave(store({ 'denIsland:guest': JSON.stringify(V1) }), null).hero, null);
});
test('defaultHero', () => {
  assert.deepEqual(S.HEROES, ['wala', 'flamecharge']);
  assert.equal(S.defaultHero('willis'), 'wala'); assert.equal(S.defaultHero('megan'), 'flamecharge');
  for (const u of ['daddy', 'mommy', null, 'x']) assert.equal(S.defaultHero(u), null);
});
test('v2 salvage per field', () => {
  const bad = { ...S.emptySave('p1', 'wala'), coins: -5, hero: 'dragon', unlocks: { bridge: [2, 2, -1, 'x'], gate: 'yes', chest: 1 },
    house: { current: 'tall', owned: ['cottage'], filled: { cottage: [3, 3, 'a'] }, done: [] } };
  const s = S.loadSave(store({ 'denIsland:willis': JSON.stringify(bad) }), 'willis');
  assert.equal(s.coins, 0); assert.equal(s.hero, 'wala'); assert.deepEqual(s.unlocks, { bridge: [2], gate: false, chest: false, boulder: false, beach: false });
  assert.equal(s.house.current, 'cottage');                    // current must be owned
  assert.deepEqual(s.house.filled.cottage, [3]);
});
test('v2 salvage keeps good fields and drops junk in the new ones', () => {
  const good = { ...S.emptySave('p3', 'flamecharge'), coins: 235, inventory: { tools: ['x', 'x', 3], potions: 'no' },
    house: { current: 'tall', owned: ['cottage', 'tall', 'castle'], filled: { cottage: [0, 1, 1.5], tall: [4], castle: [1] }, done: ['cottage', 'moon'] },
    village: { repairs: { mango: [0, 2, -3], toffee: 'x', sheep: [1] }, thanked: ['mango', 'mango', 'nobody'] },
    unlocks: { bridge: [0, 1, 5], gate: true, chest: true } };
  const s = S.loadSave(store({ 'denIsland:megan': JSON.stringify(good) }), 'megan');
  assert.equal(s.coins, 235); assert.equal(s.hero, 'flamecharge');
  assert.deepEqual(s.inventory, { tools: [], potions: [] });   // wave 2: known ids only
  assert.deepEqual(s.house, { current: 'tall', owned: ['cottage', 'tall'], filled: { cottage: [0, 1], tall: [4] }, done: ['cottage'] });
  assert.deepEqual(s.village, { repairs: { mango: [0, 2], toffee: [], toffee2: [] }, thanked: ['mango'] });
  assert.deepEqual(s.unlocks, { bridge: [0, 1, 5], gate: true, chest: true, boulder: false, beach: false });
  const noField = { ...S.emptySave('p1', 'wala') }; delete noField.house; delete noField.village; delete noField.unlocks; delete noField.inventory; delete noField.coins;
  const t = S.loadSave(store({ 'denIsland:willis': JSON.stringify(noField) }), 'willis');
  assert.deepEqual(t, S.emptySave('p1', 'wala'));
});
test('round trip v2', () => {
  const st = mem();
  const s = S.setHero(S.addCoins(S.place(S.award(S.emptySave('p1'), 'brick', 1), 21, 6, 30, 'brick'), 40), 'wala');
  S.writeSave(st, 'willis', s);
  assert.deepEqual(S.loadSave(st, 'willis'), s);
  assert.deepEqual(s.plot, [[1, 0, 1, 'brick']]);
});
test('setHero once', () => {
  const a = S.setHero(S.emptySave('p1'), 'flamecharge'); assert.equal(a.hero, 'flamecharge');
  assert.equal(S.setHero(a, 'wala').hero, 'flamecharge'); assert.equal(S.setHero(S.emptySave('p1'), 'x').hero, null);
  assert.equal(S.setLevel(a, 'p3').hero, 'flamecharge');      // hero and level are independent
});
test('coins and spend', () => {
  const s = S.addCoins(S.emptySave('p1'), 150); assert.equal(s.coins, 150);
  assert.equal(S.spendCoins(s, 151), null); assert.equal(S.spendCoins(s, 150).coins, 0);
  assert.equal(S.addCoins(s, 1.5).coins, 150); assert.equal(S.addCoins(s, -3).coins, 150);
  assert.equal(S.spend(S.award(s, 'stone', 3), 'stone', 4), null); assert.equal(S.spend(S.award(s, 'stone', 3), 'stone', 3).counts.stone, 0);
  assert.equal(S.spendCoins(s, -1), null); assert.equal(S.spendCoins(s, 0.5), null); assert.equal(S.spend(s, 'moon', 0), null);
});
test('clone deep-copies every v2 field', () => {
  const s = S.emptySave('p1', 'wala');
  const t = S.addCoins(s, 5);
  t.house.filled.cottage.push(1); t.village.repairs.mango.push(1); t.unlocks.bridge.push(1); t.inventory.tools.push('x'); t.house.owned.push('tall');
  assert.deepEqual(s, S.emptySave('p1', 'wala'));
});
test('a version 3 save or a non-object gives a fresh save', () => {
  for (const v of [{ ...S.emptySave('p1'), version: 3 }, [], 'x']) {
    assert.deepEqual(S.loadSave(store({ 'denIsland:willis': JSON.stringify(v) }), 'willis'), S.emptySave('p1', 'wala'));
  }
});
test('plotCells gives world coordinates', () => {
  let s = S.award(S.emptySave('p1'), 'glass', 2);
  s = S.place(s, P.x0 + 3, P.y0 + 1, P.z0 + 2, 'glass');
  assert.deepEqual(s.plot, [[3, 1, 2, 'glass']]);
  assert.deepEqual(S.plotCells(s), [[P.x0 + 3, P.y0 + 1, P.z0 + 2, 'glass']]);
});

/* ---------- wave 2: the mine fields, sun-stone and moon gem ---------- */
const REWARDS_W1 = [["robot",1,"brick"],["robot",2,"glass"],["robot",3,"roof"],["robot",4,"plank"],["robot",5,"stone"],["robot",6,"lantern"],["robot",7,"flower"],["robot",8,"star"],["hawker",1,"plank"],["hawker",2,"stone"],["hawker",3,"lantern"],["hawker",4,"flower"],["hawker",5,"star"],["hawker",6,"brick"],["hawker",7,"glass"],["hawker",8,"roof"],["river",1,"flower"],["river",2,"star"],["river",3,"brick"],["river",4,"glass"],["river",5,"roof"],["river",6,"plank"],["river",7,"stone"],["river",8,"lantern"],["nowhere",1,"brick"],["nowhere",2,"glass"],["nowhere",3,"roof"],["nowhere",4,"plank"],["nowhere",5,"stone"],["nowhere",6,"lantern"],["nowhere",7,"flower"],["nowhere",8,"star"]];
test('rewardFor is unchanged by the new block types', () => {
  for (const [p, s, type] of REWARDS_W1) assert.equal(S.rewardFor(p, s).type, type);
  assert.deepEqual(S.REWARD_TYPES, S.BLOCK_TYPES.slice(0, 8));
});
test('a wave 1 save gets the mine and boulder defaults with nothing lost', () => {
  const w1 = S.emptySave('p1', 'wala'); delete w1.mine; delete w1.unlocks.boulder; delete w1.counts.sunstone; w1.coins = 340; w1.counts.stone = 9;
  const s = S.loadSave(store({ 'denIsland:willis': JSON.stringify(w1) }), 'willis');
  assert.deepEqual(s.mine, { rock: [], ore: [], seen: [] }); assert.equal(s.unlocks.boulder, false);
  assert.equal(s.coins, 340); assert.equal(s.counts.stone, 9); assert.equal(s.counts.sunstone, 0);
});
test('salvage keeps known tools and potions and clean dig indexes', () => {
  const bad = { ...S.emptySave('p3', 'flamecharge'), inventory: { tools: ['diamond', 'twig', 'twig', 3], potions: ['glow', 'zoom', 'x'] },
    mine: { rock: [4, 4, -1, 'a', 2], ore: [7, 1.5, 3], seen: ['enter', 5, 'enter'] }, unlocks: { bridge: [], gate: true, chest: false, boulder: 'yes' } };
  const s = S.loadSave(store({ 'denIsland:megan': JSON.stringify(bad) }), 'megan');
  assert.deepEqual(s.inventory, { tools: ['twig'], potions: ['zoom', 'glow'] });
  assert.deepEqual(s.mine, { rock: [4, 2], ore: [7, 3], seen: ['enter'] }); assert.equal(s.unlocks.boulder, false); assert.equal(s.unlocks.gate, true);
});
test('tools and potions: one of each', () => {
  const a = S.addTool(S.emptySave('p1'), 'twig'); assert.deepEqual(a.inventory.tools, ['twig']);
  assert.equal(S.addTool(a, 'twig'), null); assert.equal(S.addTool(a, 'axe'), null);
  const p = S.addPotion(a, 'glow'); assert.equal(S.addPotion(p, 'glow'), null); assert.equal(S.addPotion(a, 'fizzy'), null);
  assert.deepEqual(S.dropPotion(p, 'glow').inventory.potions, []);
});
test('passing a stage grows back the two oldest dug treasures, first time or again', () => {
  const s = { ...S.emptySave('p1'), mine: { rock: [0], ore: [5, 9, 2], seen: [] } };
  const a = S.markPassed(s, 'robot', 1).save; assert.deepEqual(a.mine.ore, [2]); assert.deepEqual(a.mine.rock, [0]);
  assert.deepEqual(S.markPassed(a, 'robot', 1).save.mine.ore, []);
  assert.deepEqual(S.markPassed(s, 'nowhere', 1).save.mine.ore, [5, 9, 2]);
  assert.deepEqual(s.mine.ore, [5, 9, 2], 'input untouched');
});
test('round trip with mine, tools and potions', () => {
  let s = S.addPotion(S.addTool(S.award(S.emptySave('p1', 'wala'), 'moongem', 2), 'twig'), 'zoom');
  s = { ...s, mine: { rock: [1, 3], ore: [2], seen: ['enter'] }, unlocks: { ...s.unlocks, boulder: true } };
  const st = mem(); S.writeSave(st, 'willis', s);
  assert.deepEqual(S.loadSave(st, 'willis'), s);
});

/* ---------- wave 3 ---------- */
test('a wave 2 save without wave 3 fields loads with the defaults and nothing else changed', () => {
  const base = { ...S.emptySave('p1', 'wala'), coins: 340, plot: [[0, 0, 0, 'brick']] };
  base.house.filled.cottage = [0, 1]; base.unlocks.boulder = true;
  const old = JSON.parse(JSON.stringify(base)); delete old.robots; delete old.bestiary; delete old.robotQuest; delete old.village.repairs.toffee2;
  const s = S.loadSave(mem({ 'denIsland:willis': JSON.stringify(old) }), 'willis');
  assert.deepEqual(s, base);
  assert.deepEqual(s.robots, { rebooted: [] });
  assert.deepEqual(s.bestiary, { seen: [], fixed: [] });
  assert.deepEqual(s.robotQuest, { started: false, bumped: false, bossDone: false, said: [] });
});
test('wave 3 salvage per field', () => {
  const bad = { ...S.emptySave('p3', 'flamecharge'), robots: { rebooted: ['frost-1', 'frost-1', 'x', 7, 'boss'] },
    bestiary: { seen: ['frostbot', 'creeper'], fixed: 'all' }, robotQuest: { started: 'yes', bumped: true, bossDone: 1, said: ['a', 'a', 3] } };
  const s = S.loadSave(mem({ 'denIsland:megan': JSON.stringify(bad) }), 'megan');
  assert.deepEqual(s.robots.rebooted, ['frost-1']); assert.deepEqual(s.bestiary, { seen: ['frostbot'], fixed: [] });
  assert.deepEqual(s.robotQuest, { started: false, bumped: true, bossDone: false, said: ['a'] });
});
test('swords and staffs survive salvage; picks still do', () => {
  const s0 = S.emptySave('p1', 'wala'); s0.inventory.tools = ['staff-fire', 'twig', 'sword-star', 'laser'];
  const s = S.loadSave(mem({ 'denIsland:willis': JSON.stringify(s0) }), 'willis');
  assert.deepEqual(s.inventory.tools, ['twig', 'sword-star', 'staff-fire']);
});
