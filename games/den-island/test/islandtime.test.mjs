import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const T = createRequire(import.meta.url)('../../../island-time.js');

const mem = (init = {}) => { const m = { ...init }; return { getItem: k => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v); }, m }; };
const D = (s, h = 10) => new Date(s + 'T' + String(h).padStart(2, '0') + ':00:00');
const fresh = day => T.roll(T.normalize(null), day);

test('nothing finished today: the island is locked', () => {
  const s = T.status(fresh('2026-12-11'), 'willis');
  assert.equal(s.left, 0); assert.equal(s.lessons, 0); assert.equal(s.allowance, 0);
});

test('each different lesson earns 10 minutes; the same lesson again earns nothing', () => {
  const st = fresh('2026-12-11');
  assert.equal(T.noteLesson(st, 'willis', 'maths/p1-deck01.html').added, true);
  assert.equal(T.status(st, 'willis').left, 600);
  assert.equal(T.noteLesson(st, 'willis', 'maths/p1-deck01.html').added, false);
  assert.equal(T.status(st, 'willis').left, 600);
  assert.equal(T.status(st, 'megan').left, 0, 'Megan earns her own time');
});

test('three lessons cap at 30 minutes, a fourth adds nothing', () => {
  const st = fresh('2026-12-11');
  for (const p of ['maths/a.html', 'english/b.html', 'chinese/c.html', 'science/d.html']) T.noteLesson(st, 'megan', p);
  const s = T.status(st, 'megan');
  assert.equal(s.lessons, 4); assert.equal(s.earned, 30); assert.equal(s.left, 1800); assert.equal(s.capped, true);
});

test('games, Den Island included, never earn', () => {
  const st = fresh('2026-12-11');
  assert.equal(T.noteLesson(st, 'willis', 'games/den-island/index.html').added, false);
  assert.equal(T.noteLesson(st, 'willis', 'games/robot-rush/index.html').added, false);
  assert.equal(T.isLesson('stories/p1-01.html'), true);
});

test('guests and unknown users share the guest day', () => {
  const st = fresh('2026-12-11');
  T.noteLesson(st, null, 'maths/a.html');
  assert.equal(T.status(st, 'guest').left, 600);
  assert.equal(T.status(st, 'mommy').left, 600);
});

test('minutes do not carry over; settings do', () => {
  const store = mem();
  T.update(store, st => { T.noteLesson(st, 'willis', 'maths/a.html'); T.setRules(st, 15, 45); }, D('2026-12-11'));
  assert.equal(T.status(T.load(store, D('2026-12-11', 23)), 'willis').left, 900);
  const next = T.load(store, D('2026-12-12', 7));
  assert.equal(T.status(next, 'willis').left, 0);
  assert.equal(next.s.perLesson, 15); assert.equal(next.s.cap, 45);
});

test('a clock set back a day keeps the stored day and the larger used figure', () => {
  const store = mem();
  T.update(store, st => { T.noteLesson(st, 'willis', 'maths/a.html'); T.setUsed(st, 'willis', 400); }, D('2026-12-11'));
  const back = T.load(store, D('2026-12-10'));
  assert.equal(back.day, '2026-12-11');
  T.setUsed(back, 'willis', 100);
  assert.equal(T.status(back, 'willis').left, 200);
});

test('time used counts down to zero, never below', () => {
  const st = fresh('2026-12-11'); T.noteLesson(st, 'willis', 'maths/a.html');
  T.setUsed(st, 'willis', 9999);
  assert.equal(T.status(st, 'willis').left, 0);
});

test('parent controls: add 10, unlock, lock now, rules, off', () => {
  const st = fresh('2026-12-11');
  T.addMinutes(st, 'willis', 10); assert.equal(T.status(st, 'willis').left, 600);
  T.lockNow(st, 'willis'); assert.equal(T.status(st, 'willis').left, 0);
  T.addMinutes(st, 'willis', 10); assert.equal(T.status(st, 'willis').left, 1200, 'adding time lifts a lock');
  T.unlockToday(st, 'willis'); assert.equal(T.status(st, 'willis').left, Infinity);
  T.lockNow(st, 'willis'); assert.equal(T.status(st, 'willis').left, 0);
  T.setRules(st, 5, 20); T.noteLesson(st, 'megan', 'a/1.html'); assert.equal(T.status(st, 'megan').left, 300);
  T.setOff(st, true); assert.equal(T.status(st, 'megan').left, Infinity); assert.equal(T.status(st, 'willis').left, Infinity);
  T.setRules(st, 'x', -5); assert.equal(st.s.perLesson, 5); assert.equal(st.s.cap, 0);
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
  assert.equal(st.day, '2026-12-11'); assert.equal(st.s.cap, 30);
  assert.equal(T.dayOf(D('2026-01-05')), '2026-01-05');
});
