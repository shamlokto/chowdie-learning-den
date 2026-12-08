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
const P = S.PLOT;

test('keys and default levels', () => {
  assert.equal(S.childKey('willis'), 'denIsland:willis');
  assert.equal(S.childKey(null), 'denIsland:guest');
  assert.equal(S.childKey('stranger'), 'denIsland:guest');
  assert.equal(S.defaultLevel('willis'), 'p1');
  assert.equal(S.defaultLevel('megan'), 'p3');
  assert.equal(S.defaultLevel('daddy'), null);
  assert.equal(S.BLOCK_TYPES.length, 8);
  assert.equal(S.PLOT.w, 8); assert.equal(S.PLOT.d, 8); assert.equal(S.PLOT.h, 6);
});

test('loadSave falls back to an empty save', () => {
  const key = S.childKey('willis');
  for (const raw of [undefined, '{bad json', JSON.stringify({ version: 0 }), JSON.stringify({ version: 1, plot: 'x' })]) {
    const st = mem(raw === undefined ? {} : { [key]: raw });
    assert.deepEqual(S.loadSave(st, 'willis'), S.emptySave('p1'));
  }
  assert.deepEqual(S.loadSave({ getItem() { throw new Error('blocked'); } }, 'megan'), S.emptySave('p3'));
  assert.deepEqual(S.loadSave(mem(), 'daddy'), S.emptySave(null));
});

const savedWith = (mut, user = 'willis') => {
  let s = S.award(S.emptySave('p1'), 'brick', 4);
  s = S.place(s, P.x0, P.y0, P.z0, 'brick');
  s = S.place(s, P.x0 + 1, P.y0, P.z0, 'brick');
  s = S.markPassed(s, 'hawker', 2).save;
  const j = JSON.parse(JSON.stringify(s)); mut(j);
  return { s, loaded: S.loadSave(mem({ [S.childKey(user)]: JSON.stringify(j) }), user) };
};

test('loadSave salvages per field', () => {
  let r = savedWith(j => j.plot.push([0, 0, 0, 'brick'], [P.x0, P.y0, P.z0 + 1, 'nope'], 'junk', [P.x0, P.y0, P.z0, 'glass']));
  assert.deepEqual(r.loaded, r.s, 'bad and duplicate blocks dropped, good kept');
  r = savedWith(j => { j.counts.brick = -3; j.counts.glass = 1.5; delete j.counts.star; j.counts.roof = 'x'; });
  assert.deepEqual(r.loaded.plot, r.s.plot);
  assert.deepEqual(r.loaded.counts, S.emptySave('p1').counts);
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
    assert.deepEqual(S.loadSave(mem({ [key]: JSON.stringify(v) }), 'willis'), S.emptySave('p1'));
  }
});

test('round trip and write errors', () => {
  const st = mem();
  let s = S.award(S.emptySave('p1'), 'brick', 3);
  s = S.place(s, P.x0, P.y0, P.z0, 'brick');
  S.writeSave(st, 'willis', s);
  assert.deepEqual(S.loadSave(st, 'willis'), s);
  assert.doesNotThrow(() => S.writeSave({ setItem() { throw new Error('full'); } }, 'willis', s));
});

test('canPlace bounds', () => {
  const s = S.award(S.emptySave('p1'), 'brick', 2);
  assert.equal(S.canPlace(s, P.x0, P.y0, P.z0), true);
  assert.equal(S.canPlace(s, P.x0 - 1, P.y0, P.z0), false);
  assert.equal(S.canPlace(s, P.x0 + 8, P.y0, P.z0), false);
  assert.equal(S.canPlace(s, P.x0, P.y0, P.z0 + 8), false);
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
  assert.equal(S.place(t, P.x0 - 1, P.y0, P.z0, 'glass'), null);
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
