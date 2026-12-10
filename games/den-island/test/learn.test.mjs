import test from 'node:test';
import assert from 'node:assert/strict';
import { emptySave } from '../js/state.js';
import { BRIDGE } from '../js/layout.js';
import * as L from '../js/learn.js';
import { robotStage } from '../js/quest.js';
import { bankFor } from '../js/spells/spells.js';

const bridged = () => { const s = emptySave('p1', 'wala'); s.unlocks.bridge = BRIDGE.cells.map((_, i) => i); return s; };

test('three places, each with a bank for both levels and a block it pays', () => {
  assert.deepEqual(L.LEARN.map(l => [l.id, l.element, l.pays]), [['story', 'fire', 'roof'], ['pond', 'ice', 'lantern'], ['bugs', 'earth', 'glass']]);
  for (const l of L.LEARN) for (const lv of ['p1', 'p3']) assert.ok(bankFor(lv, l.element).length >= 10);
});
test('a round: right first time pays one block, a retry pays nothing, 5 questions end it', () => {
  let r = L.newRound('story'), s = emptySave('p1', 'wala');
  const outs = [{ firstRight: true }, { firstRight: false, retryRight: true }, { firstRight: true }, { firstRight: true }, { firstRight: true }];
  for (const o of outs) { const x = L.scoreAnswer(r, s, o); r = x.round; s = x.save; }
  assert.equal(r.done, true); assert.equal(r.right, 4); assert.equal(s.counts.roof, 4);
  const b = L.roundBonus(r, s, () => 0.6);
  assert.equal(b.bonus, 'yellow'); assert.equal(b.save.counts.yellow, 1);
  assert.equal(L.scoreAnswer(r, s, { firstRight: true }).save.counts.roof, 4, 'a done round pays nothing more');
});
test('3 right is no bonus; a stop ends the round with no bonus', () => {
  let r = L.newRound('pond'), s = emptySave('p3', 'flamecharge');
  for (const f of [true, true, true, false, false]) { const x = L.scoreAnswer(r, s, { firstRight: f }); r = x.round; s = x.save; }
  assert.equal(s.counts.lantern, 3); assert.equal(L.roundBonus(r, s).bonus, null);
  let q = L.newRound('bugs');
  for (const f of [true, true, true, true]) q = L.scoreAnswer(q, s, { firstRight: f }).round;
  q = L.scoreAnswer(q, s, { cancelled: true }).round;
  assert.equal(q.done, true); assert.equal(L.roundBonus(q, s).bonus, null);
});
test('the robot quest opens at the bridge (not the mine); the first staff is free, once', () => {
  assert.equal(robotStage(emptySave('p1', 'wala')), 'locked');
  const s = bridged();
  assert.equal(robotStage(s), 'waiting');
  const a = L.claimFreeStaff(s, 'earth');
  assert.deepEqual(a.inventory.tools, ['staff-earth']);
  assert.equal(L.claimFreeStaff(a, 'ice'), null);
  assert.equal(L.claimFreeStaff(emptySave('p1'), 'ice'), null, 'not before the bridge');
  assert.equal(L.claimFreeStaff(s, 'wind'), null);
});
test('host lines never name Minecraft things', async () => {
  const { BANNED } = await import('../js/quest.js');
  for (const l of L.LEARN) { assert.ok(L.hostLine(l.id).length > 10); assert.ok(!BANNED.test(L.hostLine(l.id))); }
});
test('village lines: Dash offers the free pick while no staff is owned; each host offers Play', async () => {
  const { lineFor } = await import('../js/village.js');
  const s = bridged(); s.robotQuest.started = true;
  assert.deepEqual(lineFor('dash', s, 'p1').actions.map(a => a.id), ['free-ice', 'free-fire', 'free-earth']);
  assert.deepEqual(lineFor('dash', L.claimFreeStaff(s, 'fire'), 'p1').actions.map(a => a.id), ['staffs']);
  for (const l of L.LEARN) { const t = lineFor(l.host, s, 'p1'); assert.equal(t.name, L.HOST_NAMES[l.host]); assert.deepEqual(t.actions.map(a => a.id), ['learn']); }
});
