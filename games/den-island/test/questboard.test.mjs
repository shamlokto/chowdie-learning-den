import test from 'node:test';
import assert from 'node:assert/strict';
import { QUESTS, QUEST_IDS, QUEST_PAY, pickFor, boardToday, noteEvent, boardLines, today } from '../js/questboard.js';
import { critterGift, napLeft, wanderTarget, CRITTER_WAIT, CRITTER_GIFTS, CRITTER_ROAM } from '../js/critters.js';
import { emptySave, loadSave, cloneSave, BLOCK_TYPES } from '../js/state.js';
const salvage = o => loadSave({ getItem: () => JSON.stringify(o) }, 'willis');
import { BRIDGE, CRITTERS, BOARD, N } from '../js/layout.js';
import { regionAt } from '../js/regions.js';

const open = lv => { const s = emptySave(lv); s.unlocks.bridge = BRIDGE.cells.map((_, i) => i); return s; };

test('three different quests a day, the same all day, new the next day', () => {
  const s = open('p1');
  const a = pickFor(s, '2026-12-10'), b = pickFor(s, '2026-12-10');
  assert.equal(a.length, 3); assert.equal(new Set(a).size, 3); assert.deepEqual(a, b);
  const days = new Set(); for (let d = 10; d < 30; d++) days.add(pickFor(s, `2026-12-${d}`).join());
  assert.ok(days.size > 5, 'the picks change from day to day');
  const fresh = emptySave('p1');   // no bridge yet: nothing the child cannot do today
  for (let d = 1; d < 29; d++) for (const id of pickFor(fresh, `2027-02-${String(d).padStart(2, '0')}`)) assert.ok(['right5', 'right-ice', 'right-fire', 'right-earth', 'place10'].includes(id), id);
  assert.match(today(new Date(2026, 11, 3)), /^2026-12-03$/);
});

test('a quest counts up, pays once, and the board resets by date', () => {
  let s = open('p1');
  s = boardToday(s, '2026-12-10');
  const pick = s.board.picks[0], q = QUESTS.find(k => k.id === pick);
  const ev = q.ev === 'right' ? 'right:ice' : q.ev;
  let coins = s.coins, r;
  for (let i = 0; i < q.n - 1; i++) { r = noteEvent(s, '2026-12-10', ev); s = r.save; assert.equal(r.paid, 0); }
  r = noteEvent(s, '2026-12-10', ev); s = r.save;
  assert.ok(r.done.includes(pick)); assert.ok(r.paid >= QUEST_PAY.p1); assert.equal(s.coins, coins + r.paid);
  coins = s.coins;
  r = noteEvent(s, '2026-12-10', ev); assert.equal(r.save.coins, coins, 'paid only once');
  assert.match(boardLines(s, '2026-12-10', '50¢')[0], /Done!/);
  const next = boardToday(s, '2026-12-11');
  assert.equal(next.board.date, '2026-12-11'); assert.ok(next.board.paid.every(p => !p)); assert.equal(next.coins, s.coins, 'coins stay');
  assert.equal(noteEvent(s, '2026-12-10', 'nothing').save.coins, s.coins);
  assert.equal(QUEST_PAY.p1 % 100 !== 0 && QUEST_PAY.p1 < 100, true, "Willis's pay is cents under $1");
});

test('any right answer counts for "answer 5 right"; the board lines never say a live value aloud (they are text only)', () => {
  let s = open('p3');
  s.board = { date: '2026-12-10', picks: ['right5', 'right-ice', 'place10'], progress: [0, 0, 0], paid: [false, false, false] };
  s = noteEvent(s, '2026-12-10', 'right:ice').save;
  s = noteEvent(s, '2026-12-10', 'right:fire').save;
  assert.deepEqual(s.board.progress, [2, 1, 0]);
  const lines = boardLines(s, '2026-12-10', '$0.60');
  assert.equal(lines.length, 3); assert.match(lines[0], /2 of 5/);
});

test('the board survives a save round trip; a damaged one is dropped, nothing else lost', () => {
  let s = boardToday(open('p1'), '2026-12-10'); s.coins = 345; s.counts.brick = 7;
  const back = salvage(JSON.parse(JSON.stringify(s)));
  assert.deepEqual(back.board, s.board); assert.equal(back.coins, 345); assert.equal(back.counts.brick, 7);
  for (const bad of [{ date: 'x' }, { date: '2026-12-10', picks: [1], progress: [0], paid: [false] }, 7, null]) {
    const t = salvage({ ...JSON.parse(JSON.stringify(s)), board: bad });
    assert.equal(t.board, null); assert.equal(t.coins, 345); assert.equal(t.counts.brick, 7);
  }
  const old = JSON.parse(JSON.stringify(open('p1'))); delete old.board;   // an M2 save
  assert.equal(salvage(old).board, null);
  const odd = cloneSave(s); odd.board.picks = ['gone', 'x', 'y'];   // an id from a later version: picked again for today
  assert.ok(boardToday(odd, '2026-12-10').board.picks.every(id => QUEST_IDS.includes(id)));
});

test('critters: a gift, then a nap, then another gift; they live on the new land', () => {
  const r = () => 0.99;
  assert.ok(CRITTER_GIFTS.every(t => BLOCK_TYPES.includes(t)));
  assert.equal(critterGift(null, 5, r), CRITTER_GIFTS[CRITTER_GIFTS.length - 1]);
  assert.equal(critterGift(5, 5 + CRITTER_WAIT - 1, r), null);
  assert.ok(critterGift(5, 5 + CRITTER_WAIT, r));
  assert.equal(napLeft(null, 3), 0); assert.equal(napLeft(10, 11), CRITTER_WAIT - 1);
  const t = wanderTarget({ x: 50, z: 50 }, () => 0.5); assert.ok(Math.hypot(t.x - 50, t.z - 50) <= CRITTER_ROAM);
  assert.equal(N, 128);
  for (const c of CRITTERS) assert.ok(!['cove', 'village'].includes(regionAt(c.x, c.z)), `${c.id} is out in the new land`);   // remake A: one per region
  assert.ok(Math.hypot(BOARD.x - 26, BOARD.z - 62) < 8, 'the board is on the square');
});
