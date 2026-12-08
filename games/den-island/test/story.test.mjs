import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  LINES, MOMENTS, STORY_DEFAULT, heroLine, openingLines, welcomeBack,
  snackDue, firstTime, markSeen, salvageStory, SNACK_MS,
} from '../js/story.js';

// Fixture is a snapshot of docs/superpowers/specs/2026-12-08-den-island-story.md
// from origin/main. Refresh it whenever the story doc changes.
const doc = readFileSync(new URL('./fixtures/den-island-story.md', import.meta.url), 'utf8');

test('every LINES text appears verbatim in the story doc', () => {
  for (const l of LINES) {
    const needle = l.text.replace('{n}', 'N');
    assert.ok(doc.includes(`"${needle}"`), `not in doc: ${l.id} ${needle}`);
  }
});

test('lines have id, who, tag, text; live-count lines are voice:false', () => {
  for (const l of LINES) {
    assert.ok(l.id && l.who && ['W', 'M', 'both'].includes(l.tag) && l.text, l.id);
  }
  const live = LINES.filter(l => l.text.includes('{n}'));
  assert.ok(live.length >= 1);
  for (const l of live) assert.equal(l.voice, false);
  for (const l of LINES.filter(l => !l.text.includes('{n}'))) assert.notEqual(l.voice, false);
});

test('W and M variants are picked by hero', () => {
  assert.equal(heroLine('open3', 'wala').text, 'Let\'s earn blocks at the Robot Path, the Hawker Stall and the River!');
  assert.equal(heroLine('open3', 'flamecharge').text, 'We earn blocks by solving the maths places, then we build and explore!');
  assert.match(heroLine('cottageDone', 'wala').text, /Wala/);
  assert.match(heroLine('cottageDone', 'flamecharge').text, /Achievement unlocked/);
  assert.equal(heroLine('open3', 'wala').who, 'chowdie');
});

test('{hero} is filled in', () => {
  assert.equal(heroLine('open2', 'wala').text, "Look, Wala is on the island, and I'm right behind you.");
  assert.equal(heroLine('open2', 'flamecharge').text, "Look, Flamecharge is on the island, and I'm right behind you.");
  for (const l of LINES) for (const h of ['wala', 'flamecharge']) {
    const t = heroLine(l.id, h, 3).text;
    assert.ok(!t.includes('{'), l.id);
  }
});

test('live count argument', () => {
  const r = heroLine('pebbleNear', 'wala', 4);
  assert.equal(r.text, 'Bring me 10 stone and I will open the garden gate. You have 4.');
  assert.equal(r.voice, false);
  assert.equal(heroLine('open1', 'wala').voice, true);
});

test('unknown or missing hero falls back to Wala', () => {
  assert.equal(heroLine('open2', undefined).text, "Look, Wala is on the island, and I'm right behind you.");
  assert.equal(heroLine('open3', 'bogus').text, heroLine('open3', 'wala').text);
});

test('round trip: markSeen -> salvage -> firstTime is false', () => {
  for (const key of [...Object.keys(MOMENTS), 'snack']) {
    const saved = markSeen({}, key);
    const back = { story: salvageStory(saved.story) };
    assert.equal(firstTime(back, key), false, key);
  }
});

test('unknown id returns null', () => {
  assert.equal(heroLine('nope', 'wala'), null);
});

test('openingLines gives 4 lines in order', () => {
  const o = openingLines('flamecharge');
  assert.equal(o.length, 4);
  assert.match(o[0].text, /waiting all week/);
  assert.match(o[1].text, /Flamecharge/);
  assert.match(o[2].text, /maths places/);
  assert.match(o[3].text, /fix the bridge/);
});

test('opening lines come out exactly once per save', () => {
  let story = { ...STORY_DEFAULT };
  assert.equal(firstTime({ story }, 'opened'), true);
  story = markSeen({ story }, 'opened').story;
  assert.equal(firstTime({ story }, 'opened'), false);
  assert.equal(STORY_DEFAULT.opened, false, 'default not mutated');
});

test('opening gate via STORY_DEFAULT.opened flag helper', () => {
  const s0 = { story: { ...STORY_DEFAULT, seen: [] } };
  assert.equal(firstTime(s0, 'opened'), true);
  const s1 = markSeen(s0, 'opened');
  assert.equal(s1.story.opened, true);
  assert.equal(firstTime(s1, 'opened'), false);
  assert.equal(s0.story.opened, false, 'immutable');
});

test('firstTime/markSeen for other keys; idempotent; tolerates missing story', () => {
  assert.equal(firstTime({}, 'nearMommy'), true);
  let s = markSeen({}, 'nearMommy');
  s = markSeen(s, 'nearMommy');
  assert.deepEqual(s.story.seen, ['nearMommy']);
  assert.equal(firstTime(s, 'nearMommy'), false);
  assert.equal(firstTime(s, 'nearFlame'), true);
});

test('welcomeBack picks one of 3 by rand', () => {
  const got = new Set([0, 0.4, 0.7, 0.999].map(r => welcomeBack(() => r).text));
  assert.equal(got.size, 3);
  assert.ok(welcomeBack().text);
  assert.equal(welcomeBack(() => 0).text, 'Game loaded! Your save is safe.');
});

test('snack fires once at 20 minutes', () => {
  assert.equal(SNACK_MS, 20 * 60 * 1000);
  assert.equal(snackDue(SNACK_MS - 1, false), false);
  assert.equal(snackDue(SNACK_MS, false), true);
  assert.equal(snackDue(SNACK_MS + 5000, true), false);
  assert.equal(snackDue(SNACK_MS, ['snack']), false);
});

test('salvage drops unknown ids and bad shapes', () => {
  const s = salvageStory({ opened: 1, seen: ['nearMommy', 'bogus', 'mommyNear', 7, 'nearMommy', 'snack'] });
  assert.deepEqual(s, { opened: true, seen: ['nearMommy', 'snack'] });
  assert.deepEqual(salvageStory(null), STORY_DEFAULT);
  assert.deepEqual(salvageStory({ seen: 'x' }), STORY_DEFAULT);
  salvageStory(null).seen.push('x');
  assert.deepEqual(STORY_DEFAULT.seen, []);
});

test('MOMENTS cover required moments and reference real ids', () => {
  const need = ['bridgeArrival', 'plankPlaced', 'bridgeDone', 'nearMommy', 'nearFlame', 'firstSale',
    'buyTooFew', 'nearPebble', 'gateOpened', 'chestOpened', 'nearMangoToffee', 'repairDone',
    'ghostLook', 'wrongGhostBlock', 'cottageDone', 'nearBoulder', 'robotGlimpse'];
  const ids = new Set(LINES.map(l => l.id));
  for (const m of need) {
    assert.ok(MOMENTS[m], m);
    assert.ok(Array.isArray(MOMENTS[m]) && MOMENTS[m].length);
    for (const id of MOMENTS[m]) assert.ok(ids.has(id), `${m} -> ${id}`);
  }
});

test('no money values in lines', () => {
  for (const l of LINES) assert.ok(!/[$¢]|\bcents?\b|\bdollars?\b/i.test(l.text), l.id);
});
