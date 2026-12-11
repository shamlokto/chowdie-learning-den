import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PAGES, pagesFor, CARDS, CARD_IDS, CARD_ORDER, cardFor, dueCards, nextCard, markCard, seenCard, helpText, helpKey, allHelpLines, NEAR, ROBOT_NEAR } from '../js/howto-rules.js';
import { emptySave, loadSave, cloneSave } from '../js/state.js';
import { createVoice } from '../js/voice.js';
import { BANNED } from '../js/quest.js';
import { HAYWIRE_KINDS } from '../js/quest.js';

const fresh = () => emptySave('p1', 'wala');
const bridged = () => { const s = fresh(); s.unlocks.bridge = [0, 1, 2, 3, 4, 5]; return s; };
const questOn = () => { const s = bridged(); s.robotQuest.started = true; return s; };
const openIds = (s, touch = true) => pagesFor(s, touch).filter(p => p.open).map(p => p.id);
const HOME = { x: 24, z: 32 };   // inside the home plot

test('a fresh save: only walking, blocks, building, the plans and the map are open; the rest wait for the bridge', () => {
  assert.deepEqual(openIds(fresh()), ['walk', 'blocks', 'build', 'plans', 'map', 'story', 'chapters']);
  const locked = pagesFor(fresh(), true).filter(p => !p.open);
  assert.ok(locked.length >= 10);
  for (const p of locked) { assert.equal(p.steps.length, 0, p.id); assert.equal(p.lockedSay, 'Fix the bridge first.', p.id); }
});

test('the bridge opens the island pages; spells open once Baddie has started the robot quest', () => {
  const b = openIds(bridged());
  for (const id of ['coins', 'rumble', 'pick', 'deep', 'forge', 'learn', 'farm', 'fish', 'pets', 'board', 'potions']) assert.ok(b.includes(id), id);
  assert.ok(!b.includes('spells'));
  assert.equal(pagesFor(bridged(), true).find(p => p.id === 'spells').lockedSay, 'Meet Baddie in the village first.');
  assert.ok(openIds(questOn()).includes('spells'));
  const done = questOn(); done.robotQuest.bossDone = true; done.bestiary.fixed = HAYWIRE_KINDS.slice();
  assert.ok(openIds(done).includes('spells'), 'still open after the boss');
  const rich = fresh(); rich.coins = 50;
  assert.ok(openIds(rich).includes('coins'), 'coins before the bridge (a coin earned at home) opens the coins page');
});

test('pages keep the book order, have 2 to 4 short steps, and every step names a real control for the device', () => {
  assert.deepEqual(PAGES.map(p => p.id), ['walk', 'blocks', 'build', 'plans', 'coins', 'spells', 'rumble', 'pick', 'deep', 'forge', 'learn', 'farm', 'fish', 'pets', 'board', 'portal', 'map', 'potions', 'story', 'chapters']);
  const all = questOn();
  for (const touch of [true, false]) {
    for (const p of pagesFor(all, touch)) {
      assert.ok(p.open, p.id);
      assert.ok(p.steps.length >= 2 && p.steps.length <= 4, p.id);
      assert.ok(p.title.length <= 26 && p.pic.length >= 1 && p.pic.length <= 3, p.id);
      for (const s of p.steps) {
        assert.ok(s.icon && s.text && s.text.length <= 62, `${p.id}: ${s.text}`);
        if (touch) assert.ok(!/\bclick|\bpress|W A S D|scroll/i.test(s.text), `touch words: ${s.text}`);
        else assert.ok(!/\btap\b|\bpinch|the stick\b/i.test(s.text), `mouse words: ${s.text}`);
      }
    }
  }
  const walkT = pagesFor(all, true)[0].steps.map(s => s.text).join(' '), walkM = pagesFor(all, false)[0].steps.map(s => s.text).join(' ');
  assert.match(walkT, /stick/); assert.match(walkM, /W A S D/);
  const spells = pagesFor(all, true).find(p => p.id === 'spells').steps.map(s => s.text).join(' ');
  assert.match(spells, /Tap a runaway robot/); assert.match(spells, /Orange is English\. Light blue is Chinese\. Brown is Science\./); assert.match(spells, /wrong answer costs a bounce/);
});

test('every help line is short, plain and fixed: nothing banned, no placeholders, no numbers a child made', () => {
  const lines = allHelpLines();
  assert.equal(lines.length, PAGES.length * 2 + CARD_IDS.length * 2);
  for (const l of lines) {
    assert.ok(l.length > 10 && l.length <= 240, l);
    assert.ok(!BANNED.test(l), l);
    assert.ok(!/[{}$¢]/.test(l), l);
  }
  for (const id of CARD_IDS) for (const touch of [true, false]) {
    const c = cardFor(id, touch);
    assert.ok(c.lines.length >= 1 && c.lines.length <= 2 && c.lines.every(x => x.length <= 46), id);
    assert.ok(PAGES.some(p => p.id === c.page), id);
  }
  assert.equal(helpText('page:nope:t'), ''); assert.equal(helpText('hello'), ''); assert.equal(helpText(null), '');
  assert.match(helpText(helpKey('card', 'robot', true)), /^Tap the robot to cast a spell!/);
  assert.match(helpText(helpKey('card', 'robot', false)), /^Click the robot/);
  assert.equal(CARD_ORDER.length, CARD_IDS.length);
  assert.deepEqual([...CARD_ORDER].sort(), [...CARD_IDS].sort());
});

test('first-time cards: the first start comes first, then each card once, and never while something is open', () => {
  let s = fresh();
  assert.deepEqual(dueCards({ save: s, ...HOME }), ['start']);
  assert.equal(nextCard(dueCards({ save: s, ...HOME }), true), null, 'held back while busy');
  assert.equal(nextCard(dueCards({ save: s, ...HOME }), false), 'start');
  s = markCard(s, 'start');
  assert.ok(seenCard(s, 'start'));
  assert.deepEqual(dueCards({ save: s, ...HOME }), []);
  assert.equal(markCard(s, 'start'), s, 'marking twice changes nothing');
  assert.equal(markCard(s, 'nope'), s, 'an unknown card is not stored');
  s.counts.brick = 1;
  assert.deepEqual(dueCards({ save: s, ...HOME }), ['plot'], 'a block, at the plot');
  assert.deepEqual(dueCards({ save: s, ...HOME, building: true }), [], 'not while building already');
  assert.deepEqual(dueCards({ save: s, x: 60, z: 90 }), [], 'not away from the plot');
  assert.deepEqual(dueCards({ save: { ...s, level: null }, ...HOME }), [], 'not before the level is picked');
});

test('the cards that come when the hero is near something', () => {
  let s = questOn(); for (const id of ['start', 'plot']) s = markCard(s, id);
  const near = (c, extra = {}) => dueCards({ save: s, x: c.x, z: c.z, ...extra });
  assert.deepEqual(near({ x: 60, z: 70 }, { robot: ROBOT_NEAR - 1 }), ['robot']);
  assert.deepEqual(near({ x: 60, z: 70 }, { robot: ROBOT_NEAR + 5 }), []);
  assert.deepEqual(dueCards({ save: markCard(bridged(), 'start'), x: 60, z: 70, robot: 3 }), [], 'no robot card before the quest has started');
  assert.deepEqual(near(NEAR.deep), ['deep']);
  assert.deepEqual(near({ x: 111, z: 24 }, { underground: true }), ['down']);
  assert.deepEqual(near(NEAR.arena), ['arena']);
  assert.deepEqual(near({ x: NEAR.farm.x0 + 3, z: NEAR.farm.z0 + 3 }), ['farm']);
  assert.deepEqual(near(NEAR.pier), ['pier']);
  assert.deepEqual(near(NEAR.board), ['board']);
  assert.deepEqual(near(NEAR.learn[0]), ['learn']);
  const rich = cloneSave(s); rich.coins = 5; rich.inventory.tools.push('twig');
  assert.deepEqual(dueCards({ save: rich, x: 60, z: 70, robot: 3 }), ['robot', 'coins', 'pick'], 'more than one: in order, shown one at a time');
  assert.equal(nextCard(['robot', 'coins'], false), 'robot');
});

test('the save: an old save gets an empty list, junk is dropped, and a reload keeps what was seen', () => {
  const store = new Map(), storage = { getItem: k => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, v) };
  const old = fresh(); delete old.howto;
  store.set('denIsland:willis', JSON.stringify(old));
  assert.deepEqual(loadSave(storage, 'willis').howto, { seen: [] });
  const junk = fresh(); junk.howto = { seen: ['start', 7, 'start', 'BAD id', 'robot', null] };
  store.set('denIsland:willis', JSON.stringify(junk));
  assert.deepEqual(loadSave(storage, 'willis').howto.seen, ['start', 'robot']);
  store.set('denIsland:willis', JSON.stringify({ ...fresh(), howto: 'x' }));
  assert.deepEqual(loadSave(storage, 'willis').howto, { seen: [] });
  const before = fresh(); delete before.howto; before.coins = 120; before.inventory.tools = ['twig']; before.plot = [[1, 0, 1, 'brick']]; before.bestiary.fixed = ['frostbot'];
  store.set('denIsland:willis', JSON.stringify(before));
  assert.deepEqual(loadSave(storage, 'willis').howto.seen, ['plot', 'coins', 'pick', 'robot'], 'a save from before the help: old news counts as seen, the start card still comes');
  const s = markCard(markCard(fresh(), 'start'), 'book');
  assert.deepEqual(cloneSave(s).howto.seen, ['start', 'book']);
  assert.notEqual(cloneSave(s).howto.seen, s.howto.seen);
});

test('the speaker reads a help line by key only, and only while voices are on', () => {
  const said = [];
  globalThis.SpeechSynthesisUtterance = function (t) { this.text = t; };
  globalThis.speechSynthesis = { speak: u => said.push(u.text), cancel() {} };
  try {
    const v = createVoice({ helpText });
    assert.equal(v.sayHelp('page:walk:t'), true);
    assert.match(said[0], /^Walk and look\. Push the stick to walk\./);
    assert.equal(v.sayHelp('not a key'), false);
    v.setEnabled(false);
    assert.equal(v.sayHelp('page:walk:t'), false);
    assert.equal(said.length, 1);
    assert.equal(createVoice({}).sayHelp('page:walk:t'), false, 'no help lines given: silent');
  } finally { delete globalThis.SpeechSynthesisUtterance; delete globalThis.speechSynthesis; }
});

test('cards point only at things the game has: a button id, the nearest robot or the lift', () => {
  for (const id of CARD_IDS) {
    const c = CARDS[id];
    assert.ok(c.pointer === null || /^#[A-Za-z]+$/.test(c.pointer) || ['robot', 'lift'].includes(c.pointer), id);
    assert.ok(['ok', 'book', 'build', 'robot', 'lift', 'up'].includes(c.done), id);
  }
});
