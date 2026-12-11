import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { emptySave, loadSave, cloneSave } from '../js/state.js';
import { BRIDGE } from '../js/layout.js';
import { noteSagaIds as noteSaga, noteSaga as noteSagaText, chapterInfo as chapterOf, chapterOf as chapterNum, objective, sceneSeen, markScene, startScenes, lairReady, regionOpen, chapterList, storySoFar, CHAPTERS, DASH_POUCH, pickStaff } from '../js/saga.js';
import { deriveSaga, salvageSaga } from '../js/sagasave.js';
import { SAGA_LINES, SCENES, STORY_ORDER, sagaLineText, sagaSpeaker, sceneLines, CARDS, cardText } from '../js/saga-lines.js';
import { ART, ART_FILES, artUrl, artPath } from '../js/art.js';
import { voiceLines, denParts, denKey } from '../js/voice.js';
import { BANNED } from '../js/quest.js';
import { PAGES, pagesFor, allHelpLines } from '../js/howto-rules.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const spec = fs.readFileSync(path.join(here, '../../../docs/superpowers/specs/2026-12-11-den-island-remake.md'), 'utf8');
const bridged = s => { const t = cloneSave(s); t.unlocks.bridge = BRIDGE.cells.map((_, i) => i); return t; };
const fresh = () => emptySave('p1', 'wala');
const mem = o => ({ getItem: k => (k in o ? o[k] : null), setItem: (k, v) => { o[k] = String(v); }, removeItem: k => { delete o[k]; } });

test('every saga line is word for word in the spec', () => {
  for (const [id, l] of Object.entries(SAGA_LINES)) {
    if (id.startsWith('card.')) continue;   // the card lines are worded from the spec's example
    const t = (l.text !== undefined ? l.text : l.w.replace('Wala', '{hero}'));
    assert.ok(spec.includes(`\`${id}\``), `${id} is named in the spec`);
    assert.ok(spec.includes(t), `${id}: "${t}" is in the spec`);
  }
  assert.equal(sagaLineText('intro.9', 'flamecharge').startsWith('Flamecharge,'), true);
  assert.equal(sagaLineText('intro.9', 'wala').startsWith('Wala,'), true);
  assert.equal(sagaSpeaker('ch2.b1'), 'Professor Magnet');
  assert.equal(sagaSpeaker('intro.9'), 'Immortal Dash');
  assert.equal(sagaLineText('card.2', 'wala'), 'Chapter two! Gearwork Canyon!');
});
test('lines are short, plain, and nothing banned; no line has a live value', () => {
  for (const id of Object.keys(SAGA_LINES)) for (const h of ['wala', 'flamecharge']) {
    const t = sagaLineText(id, h);
    assert.ok(t.length > 0 && t.length <= 110, id);
    assert.ok(!BANNED.test(t), id);
    assert.ok(!/\{|\d/.test(t), id + ' has no number or slot');
  }
});
test('scenes use known lines; the intro has 5 pages; every page has art and lines', () => {
  assert.equal(SCENES.intro.pages.length, 5);
  for (const [id, sc] of Object.entries(SCENES)) {
    for (const l of sceneLines(id)) assert.ok(SAGA_LINES[l], `${id}: ${l}`);
    for (const p of sc.pages) { assert.ok(ART[p.art], `${id}: art ${p.art}`); assert.ok(p.lines.length >= 1); if (p.clip) assert.ok(ART[p.clip]); }
    if (sc.after) assert.ok(CARDS[sc.after.slice(5)], id);
  }
  assert.equal(SCENES.fin.pages.length, 3);
  for (const id of STORY_ORDER) assert.ok(SCENES[id]);
  assert.equal(cardText(2), 'Chapter 2 · Gearwork Canyon · Reboot 4 robots');
  assert.equal(cardText(1), 'Chapter 1 · Blossom Meadows · Reboot 3 robots');
});
test('every saga line is in the voice list, both heroes', () => {
  const keys = new Set(voiceLines().map(l => denKey(l.who, l.s)));
  for (const id of Object.keys(SAGA_LINES)) for (const h of ['wala', 'flamecharge'])
    for (const p of denParts(sagaLineText(id, h))) assert.ok(keys.has(denKey(SAGA_LINES[id].who, p)), id);
});

test('a new save starts at the prologue and owes the intro', () => {
  const s = fresh();
  assert.equal(s.saga.ch, 0);
  assert.equal(chapterOf(s).id, 'prologue');
  assert.deepEqual(startScenes(s), ['intro']);
  assert.match(objective(s).text, /Fix the bridge/);
  const t = markScene(s, 'intro');
  assert.ok(sceneSeen(t, 'intro') && !sceneSeen(s, 'intro'));
  assert.deepEqual(startScenes(t), []);
  assert.equal(markScene(t, 'intro'), t);
});
test('old saves: derived saga (bridge -> chapter 1, boss done -> all done), saved fields kept', () => {
  const old = fresh(); delete old.saga;
  assert.equal(deriveSaga(old).ch, 0);
  assert.equal(deriveSaga(old).old, false);
  const b = bridged(old); delete b.saga;
  assert.equal(deriveSaga(b).ch, 1);
  assert.equal(deriveSaga(b).old, true);
  const d = cloneSave(b); delete d.saga; d.robotQuest.bossDone = true;
  const g = deriveSaga(d);
  assert.equal(g.ch, 5); assert.deepEqual(g.gems, ['leaf', 'gear', 'snow', 'ink']);
  // through loadSave (the salvage path), with coins and tools kept
  const raw = { ...b, coins: 1234, inventory: { tools: ['staff-ice'], potions: [] } };
  const st = { 'denIsland:willis': JSON.stringify(raw) };
  const s = loadSave(mem(st), 'willis');
  assert.equal(s.saga.ch, 1); assert.equal(s.coins, 1234); assert.deepEqual(s.inventory.tools, ['staff-ice']);
  assert.deepEqual(startScenes(s), ['intro', 'newstory', 'ch1.open']);
  // a save with a saga keeps it
  const s2 = loadSave(mem({ 'denIsland:willis': JSON.stringify({ ...raw, saga: { ch: 3, seen: ['intro', 'bad id!'], gems: ['leaf', 'gear', 'nope'], beaten: ['chonkking'], reboots: { frost: 2, x: 4 } } }) }), 'willis');
  assert.equal(s2.saga.ch, 3); assert.deepEqual(s2.saga.seen, ['intro']); assert.deepEqual(s2.saga.gems, ['leaf', 'gear']); assert.deepEqual(s2.saga.reboots, { frost: 2 });
  assert.deepEqual(salvageSaga('junk').ch, 0);
});

test('noteSaga runs all chapters to the finale', () => {
  let s = fresh();
  assert.deepEqual(noteSaga(s, 'bridge').play, []);   // not fixed yet
  s = bridged(s);
  let r = noteSaga(s, 'bridge'); s = r.save;
  assert.deepEqual(r.play, ['ch1.open']); assert.equal(s.saga.ch, 1);
  assert.equal(noteSaga(s, 'bridge').save, s);   // once
  assert.ok(regionOpen(s, 'meadows') && !regionOpen(s, 'gear'));
  // a robot of a later region: the "finish our chapter" line, no count
  r = noteSaga(s, 'reboot', 'gear-1'); assert.equal(r.toast, 'region.wrong'); assert.equal(r.save, s);
  // the lair is locked until 3 reboots
  assert.equal(noteSaga(s, 'lairOpen', 'meadows').toast, 'lair.locked');
  for (let i = 1; i <= 3; i++) { r = noteSaga(s, 'reboot', 'meadows-' + i); s = r.save; assert.match(objective(s).text, i < 3 ? new RegExp(`Reboot robots ${i}/3`) : /Find Chonk King/); }
  assert.ok(lairReady(s, 'meadows'));
  assert.equal(noteSaga(s, 'reboot', 'meadows-4').save, s);   // no more counting once open
  assert.equal(r.toast, null, 'the lair opening is its own event');
  r = noteSaga(s, 'lairOpen', 'meadows'); assert.deepEqual(r.play, []); assert.equal(r.toast, 'lair.open');
  assert.equal(noteSagaText(s, 'lairOpen', 'meadows').toast, 'The way to the Big Bot is open!');   // Stream D toasts the text
  assert.equal(noteSagaText(s, 'reboot', 'meadows-11').save, s); assert.equal(chapterNum(s), 1);
  assert.equal(noteSaga(s, 'bossBeaten', 'magnet').save.saga.ch, 1);   // out of turn: no jump
  r = noteSaga(s, 'bossBeaten', 'chonkking'); s = r.save;
  assert.deepEqual(r.play, ['ch1.end', 'ch2.open']);
  assert.equal(s.saga.ch, 2); assert.deepEqual(s.saga.gems, ['leaf']);
  assert.equal(s.unlocks.gate, true, "Pebble's gate opens free"); assert.equal(s.unlocks.boulder, true, 'the boulder breaks at chapter 2');
  assert.ok(s.inventory.tools.includes('staff-earth'), 'the Earth Staff');
  assert.match(objective(s).text, /^Chapter 2 · Gearwork Canyon — Reboot robots 0\/4$/);
  for (let i = 1; i <= 4; i++) s = noteSaga(s, 'reboot', { id: 'g2-' + i, region: 'gear' }).save;
  s = noteSaga(s, 'bossBeaten', 'magnet').save; assert.equal(s.saga.ch, 3); assert.ok(s.inventory.tools.includes('staff-ice'));
  for (let i = 1; i <= 4; i++) s = noteSaga(s, 'reboot', 'frost-' + i).save;
  r = noteSaga(s, 'bossBeaten', 'snowglobe'); s = r.save; assert.deepEqual(r.play, ['ch3.end', 'ch4.open']);
  assert.equal(noteSaga(s, 'finale').save, s, 'no finale before the four gems');
  for (let i = 1; i <= 5; i++) s = noteSaga(s, 'reboot', 'ink-' + i).save;
  r = noteSaga(s, 'bossBeaten', 'inkblot'); s = r.save; assert.deepEqual(r.play, ['ch4.end']);
  assert.equal(chapterOf(s).id, 'finale'); assert.match(objective(s).text, /Climb to the Beacon/);
  assert.ok(regionOpen(s, 'beacon'));
  r = noteSaga(s, 'finale'); s = r.save; assert.deepEqual(r.play, ['fin']);
  assert.equal(s.saga.ch, 5); assert.equal(s.robotQuest.bossDone, true); assert.ok(chapterOf(s).done);
  assert.equal(objective(s).step, 'free');
  assert.ok(chapterList(s).every(c => c.won));
  assert.equal(noteSaga(s, 'bossBeaten', 'chonkking').save, s, 're-fights change nothing');
});
test('a staff the child owns becomes coins (dash.have); chapter 1 pick', () => {
  let s = bridged(fresh()); s.inventory.tools = ['staff-earth'];
  s = noteSaga(s, 'bridge').save;
  for (let i = 1; i <= 3; i++) s = noteSaga(s, 'reboot', 'meadows-' + i).save;
  const c0 = s.coins, r = noteSaga(s, 'bossBeaten', 'chonkking');
  assert.equal(r.toast, 'dash.have'); assert.equal(r.save.coins, c0 + DASH_POUCH);
  const p = pickStaff(fresh(), 'fire'); assert.ok(p.save.inventory.tools.includes('staff-fire'));
  assert.equal(pickStaff(p.save, 'fire').toast, 'dash.have');
});
test('story so far and chapters list', () => {
  let s = markScene(markScene(fresh(), 'ch1.open'), 'intro');
  assert.deepEqual(storySoFar(s, STORY_ORDER), ['intro', 'ch1.open']);
  assert.equal(chapterList(s).length, 5); assert.ok(chapterList(s).every(c => !c.won));
  assert.equal(CHAPTERS.length, 6);
});

test('art: every slot from ART-PODB.md, files listed only when they exist (and every file there is listed)', () => {
  const list = fs.readFileSync(path.join(here, '../ART-PODB.md'), 'utf8');
  for (const [id, p] of Object.entries(ART)) assert.ok(list.includes('games/den-island/' + p), `${id}: ${p}`);
  assert.equal(Object.keys(ART).length, 23);
  for (const id of Object.keys(ART)) {
    const on = fs.existsSync(path.join(here, '..', ART[id]));
    assert.equal(ART_FILES.has(id), on, `${id}: ${on ? 'the file is there: add it to ART_FILES in js/art.js' : 'listed in ART_FILES but missing'}`);
    assert.equal(artUrl(id), on ? artPath(id) : null);
  }
  assert.equal(artUrl('nope'), null);
});
test('help book: Story so far and Chapters pages', () => {
  assert.ok(PAGES.find(p => p.id === 'story') && PAGES.find(p => p.id === 'chapters'));
  const ps = pagesFor(fresh(), true);
  assert.ok(ps.find(p => p.id === 'chapters').open);
  for (const l of allHelpLines()) assert.ok(!BANNED.test(l));
});
