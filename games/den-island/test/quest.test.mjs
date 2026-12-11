import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { emptySave } from '../js/state.js';
import * as Q from '../js/quest.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const story = fs.readFileSync(path.join(root, 'docs/superpowers/specs/2026-12-08-den-island-story.md'), 'utf8');
const CAST = ['otter', 'baddie', 'daddy', 'owl', 'mommy', 'toffee', 'robot', 'robodaddy'];
/* a real wave 2 save: breakBoulder sets unlocks.boulder */
const w2 = () => { const s = emptySave('p1', 'wala'); s.unlocks.boulder = true; s.inventory.tools = ['twig']; return s; };

test('mineOpen reads wave 2\'s boulder flag', () => {
  assert.equal(Q.mineOpen(emptySave('p1', 'wala')), false);
  assert.equal(Q.mineOpen(w2()), true);
});
test('robotStage steps through all five stages', () => {
  assert.equal(Q.robotStage(emptySave('p1', 'wala')), 'locked');
  let s = w2();
  assert.equal(Q.robotStage(s), 'waiting');
  s = Q.startQuest(s);
  assert.equal(Q.robotStage(s), 'robots');
  s = Q.markFixed(s, 'frost-1', 'frostbot'); s = Q.markFixed(s, 'spark-1', 'sparkbot'); s = Q.markFixed(s, 'clunk-1', 'clunkbot');
  assert.equal(Q.robotStage(s), 'robots');
  s = Q.markFixed(s, 'wobble-1', 'wobblebot');
  assert.equal(Q.robotStage(s), 'boss');
  s = Q.bossDone(s);
  assert.equal(Q.robotStage(s), 'done');
});
test('markFixed and markSeen are idempotent and never mutate', () => {
  const s = Q.startQuest(w2());
  const a = Q.markFixed(s, 'frost-1', 'frostbot'), b = Q.markFixed(a, 'frost-1', 'frostbot');
  assert.deepEqual(a, b); assert.deepEqual(s.robots.rebooted, []);
  assert.deepEqual(b.robots.rebooted, ['frost-1']); assert.deepEqual(b.bestiary.fixed, ['frostbot']);
  const c = Q.markSeen(Q.markSeen(s, 'clunkbot'), 'clunkbot'); assert.deepEqual(c.bestiary.seen, ['clunkbot']);
  const d = Q.markSaid(Q.markSaid(s, 'knockback'), 'knockback'); assert.deepEqual(d.robotQuest.said, ['knockback']);
  assert.equal(Q.saidOnce(d, 'knockback'), true); assert.equal(Q.saidOnce(s, 'knockback'), false);
});
test('the arrival is not complete until startQuest runs', () => {
  const s = w2(); assert.equal(s.robotQuest.started, false); assert.equal(Q.robotStage(Q.markSaid(s, 'start.baddie')), 'waiting');
});
test('every line is word for word from the story, with a known cast voice', () => {
  for (const [id, l] of Object.entries(Q.LINES)) {
    assert.ok(CAST.includes(l.who), id);
    for (const t of l.text ? [l.text] : [l.w, l.m]) assert.ok(story.includes(`"${t}"`), id + ': ' + t);
    for (const t of l.text ? [l.text] : [l.w, l.m]) assert.ok(!Q.BANNED.test(t), id);
  }
  assert.equal(Q.lineText('boss.end.2', 'wala'), 'Ho ho ho! Thank you, Wala! No more robots for me… maybe just one.');
  assert.equal(Q.lineText('boss.5', 'flamecharge'), 'Boss fight, Flamecharge! Reboot the copycat!');
  assert.equal(Q.lineText('boss.5', 'wala'), "The real one doesn't beep, Wala! Let's reboot the copycat!");
});

test('wave 3: the arrival is not complete until startQuest runs; the first reboot makes the bump due once', async () => {
  const { robotStage: st, startQuest: go, bumpDue, markBumped, markFixed: fix } = await import('../js/quest.js');
  const { emptySave: e } = await import('../js/state.js');
  const s = e('p1'); s.unlocks.boulder = true;
  assert.equal(st(s), 'waiting'); const q = go(s); assert.equal(st(q), 'robots'); assert.equal(st(s), 'waiting');
  assert.equal(bumpDue(q), false); const r = fix(q, 'frost-1', 'frostbot'); assert.equal(bumpDue(r), true); assert.equal(bumpDue(markBumped(r)), false);
});
