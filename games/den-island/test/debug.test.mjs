// Den Island debug round: the snack line once a day, critter naps in the save, and the save guards.
import test from 'node:test';
import assert from 'node:assert/strict';
import { emptySave, loadSave, writeSave, setCritterNap, award, KEEP_SUFFIX } from '../js/state.js';
import { snackDueOn, markSnack, markSeen, SNACK_MS } from '../js/story.js';

const store = obj => ({ getItem: k => (k in obj ? obj[k] : null), setItem: (k, v) => { obj[k] = v; } });

test('the snack line is due once per day, and the day survives other story marks and a reload', () => {
  const s0 = emptySave('p1', 'wala');
  assert.equal(snackDueOn(SNACK_MS - 1, s0.story, '2026-12-10'), false);
  assert.equal(snackDueOn(SNACK_MS, s0.story, '2026-12-10'), true);
  const s1 = markSeen(markSnack(s0, '2026-12-10'), 'bridgeDone');
  assert.equal(snackDueOn(SNACK_MS * 3, s1.story, '2026-12-10'), false);
  assert.equal(snackDueOn(SNACK_MS, s1.story, '2026-12-11'), true);
  const db = {}; writeSave(store(db), 'willis', s1);
  assert.equal(loadSave(store(db), 'willis').story.snackDay, '2026-12-10');
});

test('a critter nap is saved; junk naps are dropped', () => {
  const s = setCritterNap(emptySave('p1', 'wala'), 'bun', 1700000000000);
  assert.equal(award(s, 'stone', 1).critterNaps.bun, 1700000000000);
  const db = {}; writeSave(store(db), 'willis', { ...s, critterNaps: { bun: 1700000000000, 'Bad id': 5, pip: 'x' } });
  assert.deepEqual(loadSave(store(db), 'willis').critterNaps, { bun: 1700000000000 });
});

test('an old build writing a version 1 save over a version 2 one: the kept copy comes back, with any more blocks', () => {
  const db = {};
  const v2 = { ...emptySave('p1', 'wala'), coins: 250 }; v2.counts.brick = 4; v2.plot = [[0, 0, 0, 'brick']];
  writeSave(store(db), 'willis', v2);
  assert.ok(db['denIsland:willis' + KEEP_SUFFIX]);
  db['denIsland:willis'] = JSON.stringify({ version: 1, level: 'p1', counts: { brick: 1, star: 2 }, plot: [], places: { robot: { passed: [] }, hawker: { passed: [] }, river: { passed: [] } } });
  const got = loadSave(store(db), 'willis');
  assert.equal(got.coins, 250); assert.equal(got.plot.length, 1);
  assert.equal(got.counts.brick, 4); assert.equal(got.counts.star, 2);
});

test('a real version 1 save (no kept copy) still migrates; a newer save is never written over', () => {
  const db = { 'denIsland:megan': JSON.stringify({ version: 1, level: 'p3', counts: { brick: 3 }, plot: [[20, 6, 29, 'brick']], places: { robot: { passed: [] }, hawker: { passed: [] }, river: { passed: [] } } }) };
  const got = loadSave(store(db), 'megan');
  assert.equal(got.version, 2); assert.equal(got.counts.brick, 3); assert.deepEqual(got.plot, [[0, 0, 0, 'brick']]);
  const newer = JSON.stringify({ version: 3, level: 'p3', counts: {}, plot: [], places: {} });
  const db2 = { 'denIsland:megan': newer };
  writeSave(store(db2), 'megan', emptySave('p3', 'flamecharge'));
  assert.equal(db2['denIsland:megan'], newer);
});

test('the boss phase reached is saved (0..2), junk is dropped', async () => {
  const { setBossPhase } = await import('../js/state.js');
  const db = {}; writeSave(store(db), 'willis', setBossPhase(emptySave('p1', 'wala'), 2));
  assert.equal(loadSave(store(db), 'willis').robotQuest.bossPhase, 2);
  const bad = emptySave('p1', 'wala'); bad.robotQuest.bossPhase = 7; writeSave(store(db), 'willis', bad);
  assert.equal(loadSave(store(db), 'willis').robotQuest.bossPhase, undefined);
});
