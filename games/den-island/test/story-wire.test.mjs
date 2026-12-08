import test from 'node:test';
import assert from 'node:assert/strict';
import { emptySave, loadSave, migrate } from '../js/state.js';
import { STORY_DEFAULT, momentLine, startLines } from '../js/story.js';

const store = obj => ({ getItem: k => (k in obj ? obj[k] : null), setItem: (k, v) => { obj[k] = v; } });

test('the save carries story: a fresh save starts unopened; junk is salvaged per field', () => {
  assert.deepEqual(emptySave('p1', 'wala').story, STORY_DEFAULT);
  const s = emptySave('p1', 'wala'); s.story = { opened: true, seen: ['bridgeDone', 'nope', 'bridgeDone', 'snack'] };
  assert.deepEqual(loadSave(store({ 'denIsland:willis': JSON.stringify(s) }), 'willis').story, { opened: true, seen: ['bridgeDone', 'snack'] });
  const bad = emptySave('p1', 'wala'); bad.story = 'x';
  const got = loadSave(store({ 'denIsland:willis': JSON.stringify(bad) }), 'willis');
  assert.deepEqual(got.story, { opened: false, seen: [] }); assert.equal(got.level, 'p1');
  assert.deepEqual(migrate({ version: 1, level: 'p1', counts: {}, places: {}, plot: [] }).story, { opened: false, seen: [] });
});

test('startLines: the opening once per save (4 lines, {hero} filled), then a welcome back', () => {
  const a = startLines(emptySave('p3', 'flamecharge'), () => 0);
  assert.equal(a.kind, 'opening'); assert.equal(a.lines.length, 4);
  assert.ok(a.lines[1].text.includes('Flamecharge')); assert.ok(!a.lines.some(l => /\{hero\}/.test(l.text)));
  assert.equal(a.save.story.opened, true);
  const b = startLines(a.save, () => 0);
  assert.equal(b.kind, 'welcome'); assert.equal(b.lines.length, 1); assert.equal(b.lines[0].text, 'Game loaded! Your save is safe.');
  assert.equal(b.save, a.save);
});

test('momentLine: once per save, with the hero variant; unknown moments say nothing', () => {
  const s = emptySave('p1', 'wala');
  const r = momentLine(s, 'cottageDone');
  assert.equal(r.line.text, "We built a house, Wala! Let's do a happy dance!");
  assert.deepEqual(r.save.story.seen, ['cottageDone']);
  assert.equal(momentLine(r.save, 'cottageDone'), null);
  assert.equal(momentLine(s, 'nope'), null);
  assert.equal(momentLine({ ...s, hero: 'flamecharge' }, 'cottageDone').line.text, 'House complete, Flamecharge! Achievement unlocked: Home Sweet Home!');
});
