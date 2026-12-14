import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const T = createRequire(import.meta.url)('../../../island-time.js');

const mem = (init = {}) => { const m = { ...init }; return { getItem: k => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v); }, m }; };
const D = (s, h = 10) => new Date(s + 'T' + String(h).padStart(2, '0') + ':00:00');
const fresh = day => T.roll(T.normalize(null), day);

/* Den Island beta: the code-level switch. Most tests here check the parent lock, so they run with it off; the beta
   tests switch it on for themselves. */
const SHIPPED = T.BETA_OPEN;
T.BETA_OPEN = false;
const withBeta = (on, fn) => { const was = T.BETA_OPEN; T.BETA_OPEN = on; try { fn(); } finally { T.BETA_OPEN = was; } };

test('the island ships open for the beta', () => { assert.equal(SHIPPED, true); });

test('beta open: every child is free, and nothing stored changes', () => withBeta(true, () => {
  const st = fresh('2026-12-11');
  T.setPin(st, '2468'); T.setRules(st, 20, 2); T.lockNow(st, 'megan'); T.setUsed(st, 'willis', 9999);
  const before = JSON.stringify(st);
  for (const u of ['willis', 'megan', null, 'mommy']) {
    const s = T.status(st, u);
    assert.equal(s.left, Infinity, u + ' is free'); assert.equal(s.beta, true);
  }
  assert.equal(T.betaOpen(), true);
  assert.equal(JSON.stringify(st), before, 'settings, PIN and the day stay as they are');
  assert.equal(st.s.daily, 20); assert.equal(st.s.first, 2); assert.equal(T.checkPin(st, '2468'), true);
}));

test('beta switched off: the gate is back exactly as before', () => {
  withBeta(false, () => {
    const st = fresh('2026-12-11');
    assert.equal(T.betaOpen(), false);
    let s = T.status(st, 'willis');
    assert.equal(s.left, 0); assert.equal(s.beta, false); assert.equal(s.need, 1);
    T.noteLesson(st, 'willis', 'maths/a.html');
    assert.equal(T.status(st, 'willis').left, 1800);
    T.lockNow(st, 'willis'); assert.equal(T.status(st, 'willis').left, 0);
  });
  withBeta(true, () => assert.equal(T.status(fresh('2026-12-11'), 'willis').left, Infinity, 'and on again'));
});

test('nothing finished today: the island is locked', () => {
  const s = T.status(fresh('2026-12-11'), 'willis');
  assert.equal(s.left, 0); assert.equal(s.lessons, 0); assert.equal(s.allowance, 0); assert.equal(s.ready, false); assert.equal(s.need, 1);
});

test('one lesson opens the whole daily allowance; the same lesson again changes nothing', () => {
  const st = fresh('2026-12-11');
  assert.equal(T.noteLesson(st, 'willis', 'maths/p1-deck01.html').added, true);
  const s = T.status(st, 'willis');
  assert.equal(s.ready, true); assert.equal(s.left, 1800); assert.equal(s.allowance, 1800);
  assert.equal(T.noteLesson(st, 'willis', 'maths/p1-deck01.html').added, false);
  assert.equal(T.status(st, 'willis').left, 1800);
  assert.equal(T.status(st, 'megan').left, 0, 'Megan needs her own lesson');
});

test('more lessons add nothing', () => {
  const st = fresh('2026-12-11');
  for (const p of ['maths/a.html', 'english/b.html', 'chinese/c.html', 'science/d.html']) T.noteLesson(st, 'megan', p);
  const s = T.status(st, 'megan');
  assert.equal(s.lessons, 4); assert.equal(s.left, 1800); assert.equal(s.allowance, 1800);
});

test('lessons first: 2 lessons needed, or 0 for always open', () => {
  const st = fresh('2026-12-11');
  T.setRules(st, 20, 2);
  T.noteLesson(st, 'willis', 'maths/a.html');
  assert.equal(T.status(st, 'willis').left, 0); assert.equal(T.status(st, 'willis').need, 1);
  T.noteLesson(st, 'willis', 'maths/b.html');
  assert.equal(T.status(st, 'willis').left, 1200);
  T.setRules(st, 20, 0);
  assert.equal(T.status(st, 'megan').left, 1200, 'no lesson needed');
  assert.equal(T.status(st, 'megan').ready, true);
});

test('old saved settings load sensibly: the old daily most becomes the allowance', () => {
  const old = T.normalize({ s: { perLesson: 15, cap: 45, off: false, pin: 'f1:abc' }, day: '2026-12-11', kids: { willis: { lessons: ['maths/a.html'], used: 60 } } });
  assert.equal(old.s.daily, 45); assert.equal(old.s.first, 1); assert.equal(old.s.pin, 'f1:abc');
  assert.ok(!('perLesson' in old.s) && !('cap' in old.s));
  assert.equal(T.status(old, 'willis').left, 45 * 60 - 60);
  assert.equal(T.normalize({ s: { perLesson: 10, cap: 30 } }).s.daily, 30);
  assert.equal(T.normalize({ s: { cap: 0 } }).s.daily, 0, 'an old cap of 0 keeps the island shut');
  assert.equal(T.normalize({ s: { daily: 50, cap: 30 } }).s.daily, 50, 'the new setting wins');
  assert.equal(T.normalize({ s: { off: true } }).s.daily, 30);
});

test('games, Den Island included, never count as lessons', () => {
  const st = fresh('2026-12-11');
  assert.equal(T.noteLesson(st, 'willis', 'games/den-island/index.html').added, false);
  assert.equal(T.noteLesson(st, 'willis', 'games/robot-rush/index.html').added, false);
  assert.equal(T.isLesson('stories/p1-01.html'), true);
});

test('guests and unknown users share the guest day', () => {
  const st = fresh('2026-12-11');
  T.noteLesson(st, null, 'maths/a.html');
  assert.equal(T.status(st, 'guest').left, 1800);
  assert.equal(T.status(st, 'mommy').left, 1800);
});

test('minutes do not carry over; settings do', () => {
  const store = mem();
  T.update(store, st => { T.noteLesson(st, 'willis', 'maths/a.html'); T.setRules(st, 45, 1); }, D('2026-12-11'));
  assert.equal(T.status(T.load(store, D('2026-12-11', 23)), 'willis').left, 2700);
  const next = T.load(store, D('2026-12-12', 7));
  assert.equal(T.status(next, 'willis').left, 0);
  assert.equal(next.s.daily, 45); assert.equal(next.s.first, 1);
});

test('a clock set back a day keeps the stored day and the larger used figure', () => {
  const store = mem();
  T.update(store, st => { T.noteLesson(st, 'willis', 'maths/a.html'); T.setUsed(st, 'willis', 400); }, D('2026-12-11'));
  const back = T.load(store, D('2026-12-10'));
  assert.equal(back.day, '2026-12-11');
  T.setUsed(back, 'willis', 100);
  assert.equal(T.status(back, 'willis').left, 1400);
});

test('time used counts down to zero, never below', () => {
  const st = fresh('2026-12-11'); T.noteLesson(st, 'willis', 'maths/a.html');
  T.setUsed(st, 'willis', 9999);
  assert.equal(T.status(st, 'willis').left, 0); assert.equal(T.status(st, 'willis').spent, true);
  T.noteLesson(st, 'willis', 'maths/b.html');
  assert.equal(T.status(st, 'willis').left, 0, 'another lesson does not reopen a used-up day');
});

test('parent controls: add 10, unlock, lock now, rules, off', () => {
  const st = fresh('2026-12-11');
  T.addMinutes(st, 'willis', 10); assert.equal(T.status(st, 'willis').left, 600, 'a parent\'s 10 minutes count before any lesson');
  T.lockNow(st, 'willis'); assert.equal(T.status(st, 'willis').left, 0);
  T.addMinutes(st, 'willis', 10); assert.equal(T.status(st, 'willis').left, 1200, 'adding time lifts a lock');
  T.noteLesson(st, 'willis', 'a/1.html'); assert.equal(T.status(st, 'willis').left, 3000, 'the allowance plus the extra');
  T.unlockToday(st, 'willis'); assert.equal(T.status(st, 'willis').left, Infinity);
  T.lockNow(st, 'willis'); assert.equal(T.status(st, 'willis').left, 0);
  T.setRules(st, 5, 1); T.noteLesson(st, 'megan', 'a/1.html'); assert.equal(T.status(st, 'megan').left, 300);
  T.setOff(st, true); assert.equal(T.status(st, 'megan').left, Infinity); assert.equal(T.status(st, 'willis').left, Infinity);
  T.setRules(st, 'x', -5); assert.equal(st.s.daily, 5); assert.equal(st.s.first, 0);
  T.setRules(st, 9999, 99); assert.equal(st.s.daily, 600); assert.equal(st.s.first, 10);
});

test('the PIN is kept only as a hash', () => {
  const st = fresh('2026-12-11');
  assert.equal(T.setPin(st, '12'), false);
  assert.equal(T.setPin(st, '2468'), true);
  assert.ok(!JSON.stringify(st).includes('2468'));
  assert.equal(T.checkPin(st, '2468'), true); assert.equal(T.checkPin(st, '2469'), false);
});

test('notices at 5 minutes and 1 minute, once each', () => {
  assert.equal(T.notice(301, 300), 300); assert.equal(T.notice(300, 299), null);
  assert.equal(T.notice(61, 59), 60); assert.equal(T.notice(400, 50), 60);
  assert.equal(T.notice(Infinity, Infinity), null);
});

test('a tick never counts backwards or a long sleep', () => {
  assert.equal(T.tickSecs(-5000), 0); assert.equal(T.tickSecs(1000), 1); assert.equal(T.tickSecs(60000), 5); assert.equal(T.tickSecs(1000, 60), 60);
  assert.equal(T.clockText(600), '10:00'); assert.equal(T.clockText(59.2), '1:00'); assert.equal(T.clockText(-3), '0:00');
});

test('a broken store loads as a fresh day', () => {
  const st = T.load(mem({ denIslandTime: '{bad' }), D('2026-12-11'));
  assert.equal(st.day, '2026-12-11'); assert.equal(st.s.daily, 30); assert.equal(st.s.first, 1);
  assert.equal(T.dayOf(D('2026-01-05')), '2026-01-05');
});
