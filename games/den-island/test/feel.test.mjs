// Den Island remake, game feel rules (feel-rules.js): the banner, chapter cards, the toast queue, loot, combo, music, fog.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CH_INFO, cardFor, objectiveFallback, normalizeObjective, bannerFor, makeToastQueue, TOAST_MIN, lootFor, lootTotals, comboStep, COMBO_GAP,
  MOTIFS, motifFor, fogFor, hexRgb, shouldAutoGuide, IDLE_GUIDE, titleNeeds, chapterIn } from '../js/feel-rules.js';
import { emptySave } from '../js/state.js';

const fresh = () => emptySave();
const withSaga = saga => ({ ...fresh(), saga: { ch: 0, seen: [], gems: [], beaten: [], reboots: {}, ...saga } });

test('chapter cards: every chapter has a name, a goal, a colour and an icon; the lines are fixed', () => {
  for (const ch of [0, 1, 2, 3, 4, 5]) {
    const c = cardFor(ch);
    assert.ok(c.name && c.goal && /^#/.test(c.color) && c.icon, `chapter ${ch}`);
  }
  assert.equal(cardFor(2).line, 'Chapter two! Gearwork Canyon!');
  assert.equal(cardFor(2).lineId, 'card.2');
  assert.equal(cardFor(5).line, "The Beacon! Let's climb!");
  assert.equal(cardFor(5).lineId, 'card.fin');
  assert.equal(cardFor(1).goal, 'Reboot 3 robots');
  assert.equal(cardFor(9), null);
});

test('the objective before saga.js: a new save fixes the bridge first', () => {
  const o = objectiveFallback(fresh());
  assert.equal(o.ch, 0); assert.equal(o.step, 'bridge'); assert.ok(o.target && o.target.kind === 'bridge');
  assert.deepEqual(bannerFor(o).main, 'Fix the bridge to the village');
  assert.equal(chapterIn(fresh()), 0);
});

test('the objective from save.saga: reboot count, then the Big Bot, then the gem, then the finale', () => {
  let o = objectiveFallback(withSaga({ ch: 2, reboots: { gear: 2 } }));
  assert.equal(o.step, 'reboot'); assert.equal(o.count, 2); assert.equal(o.need, 4);
  assert.deepEqual(bannerFor(o), { top: 'Chapter 2 · Gearwork Canyon', main: 'Reboot robots 2/4', color: '#E9964A' });
  o = objectiveFallback(withSaga({ ch: 2, reboots: { gear: 9 } }));
  assert.equal(o.step, 'boss'); assert.equal(o.count, 4); assert.equal(bannerFor(o).main, 'Find Professor Magnet'); assert.equal(o.target.kind, 'lair');
  o = objectiveFallback(withSaga({ ch: 2, reboots: { gear: 4 }, beaten: ['magnet'] }));
  assert.equal(o.step, 'gem'); assert.equal(bannerFor(o).main, 'Bring the gem to the Beacon');
  o = objectiveFallback(withSaga({ ch: 4, beaten: ['inkblot'], gems: ['leaf', 'gear', 'snow', 'ink'] }));
  assert.equal(o.step, 'finale'); assert.equal(bannerFor(o).top, 'Finale · Beacon Hill'); assert.equal(bannerFor(o).main, 'Climb Beacon Hill');
  o = objectiveFallback(withSaga({ ch: 5 }));
  assert.equal(o.step, 'free'); assert.equal(bannerFor(o), null);
});

test("saga.js's objective in any shape folds onto ours", () => {
  const s = withSaga({ ch: 1, reboots: { meadows: 1 } });
  assert.equal(normalizeObjective(null, s).count, 1);
  assert.equal(normalizeObjective('Reboot robots 1/3', s).text, 'Reboot robots 1/3');
  const o = normalizeObjective({ ch: 1, step: 'reboot', have: 2, of: 3, target: { x: 10, z: 20 } }, s);
  assert.equal(o.count, 2); assert.equal(o.need, 3); assert.equal(o.target.x, 10); assert.equal(o.target.kind, 'robot');
  assert.equal(bannerFor(o).main, 'Reboot robots 2/3');
});

test('the toast queue: one at a time, story lines first and never lost, nothing while blocked', () => {
  const q = makeToastQueue();
  q.push('a', 3); assert.equal(q.tick(0).show.text, 'a');
  q.push('b', 3);
  assert.equal(q.tick(0.3).show.text, 'b', 'the answer to a tap shows at once');
  q.push('story', 4, { story: true });
  assert.equal(q.tick(0.1), null, 'a story line waits for the answer showing');
  assert.equal(q.tick(3).show.text, 'story', 'then shows');
  q.push('c', 3); q.push('d', 3);
  assert.equal(q.waiting.filter(i => !i.story).length, 1, 'only the newest plain toast waits');
  assert.equal(q.tick(0.2).show.text, 'd', 'the quick answer shows at once');
  assert.equal(q.waiting[0].text, 'story', 'and the story line comes back after it');
  q.push('s2', 3, { story: true });
  assert.deepEqual(q.waiting.map(i => i.text), ['story', 's2']);
  assert.equal(q.tick(0.1), null, 'the story line waits for the answer to finish');
  assert.equal(q.tick(3).show.text, 'story', 'then comes back');
  assert.equal(q.tick(0.1), null, 'and the next story line waits for it');
  assert.deepEqual(q.tick(0, true), { hide: true }, 'blocked: hidden');
  assert.equal(q.tick(10, true), null, 'and the clock waits');
  assert.equal(q.tick(0).show.text, 'story', 'unblocked: the same toast comes back');
  q.push('s2', 4, { story: true }); assert.equal(q.waiting.filter(i => i.text === 's2').length, 1, 'the same line is not queued twice');
});

test('loot: a reboot pops 3 to 5 pickups with one block; a Big Bot drops a chest and the gem', () => {
  for (let i = 0; i < 50; i++) {
    const l = lootFor('robot');
    assert.ok(l.length >= 3 && l.length <= 5);
    assert.equal(l.filter(x => x.type === 'block').length, 1);
  }
  const seq = [0, 0.99, 0.5]; let k = 0;
  const l = lootFor('robot', () => seq[k++ % seq.length]);
  assert.equal(l.length, 3);
  const t = lootTotals(l);
  assert.equal(t.cents % 5, 0); assert.equal(Object.values(t.blocks).reduce((a, b) => a + b, 0), 1);
  const b = lootFor('boss');
  assert.ok(b.some(x => x.type === 'chest') && b.some(x => x.type === 'gem'));
});

test('combo: two reboots close together say "2 in a row!"', () => {
  let c = comboStep(null, 10); assert.equal(c.say, null);
  c = comboStep(c.state, 20); assert.equal(c.say, '2 in a row!');
  c = comboStep(c.state, 30); assert.equal(c.say, '3 in a row!');
  c = comboStep(c.state, 30 + COMBO_GAP + 1); assert.equal(c.say, null);
});

test('music: a motif per region and a boss motif; fog tints toward the region colour', () => {
  for (const r of ['meadows', 'gear', 'frost', 'ink', 'beacon']) assert.ok(MOTIFS[motifFor(r)] && motifFor(r) === r);
  assert.equal(motifFor('frost', true), 'boss');
  assert.equal(motifFor('nowhere'), 'cove');
  const base = [0.8, 0.93, 1];
  assert.deepEqual(fogFor('village', base), base);
  const f = fogFor('ink', base, 1); assert.deepEqual(f.map(v => +v.toFixed(3)), hexRgb('#9B7BD8').map(v => +v.toFixed(3)));
});

test('the quest arrow waits 20 s, and only with a target and no guide on', () => {
  const t = { x: 1, z: 1 };
  assert.equal(shouldAutoGuide({ idle: IDLE_GUIDE - 1, guiding: false, busy: false, target: t }), false);
  assert.equal(shouldAutoGuide({ idle: IDLE_GUIDE, guiding: false, busy: false, target: t }), true);
  assert.equal(shouldAutoGuide({ idle: 99, guiding: true, busy: false, target: t }), false);
  assert.equal(shouldAutoGuide({ idle: 99, guiding: false, busy: false, target: null }), false);
});

test('the title asks a guest for a hero and a level, and nobody else', () => {
  assert.deepEqual(titleNeeds(fresh()), { hero: true, level: true });
  assert.deepEqual(titleNeeds({ ...fresh(), level: 'p1', hero: 'wala' }), { hero: false, level: false });
  assert.ok(CH_INFO[4].need === 5);
});

test("saga.js's own objective shape (n, text with a dash, lair) reads right", () => {
  const s = withSaga({ ch: 2, reboots: { gear: 4 } });
  const o = normalizeObjective({ n: 2, region: 'gear', text: 'Chapter 2 · Gearwork Canyon — Find Professor Magnet', step: 'lair', count: 4, need: 4, lair: 'gear' }, s);
  assert.equal(o.step, 'boss'); assert.equal(o.target.kind, 'lair');
  assert.deepEqual([bannerFor(o).top, bannerFor(o).main], ['Chapter 2 · Gearwork Canyon', 'Find Professor Magnet']);
  assert.equal(bannerFor(normalizeObjective({ n: 5, step: 'free', text: '' }, withSaga({ ch: 5 }))), null);
});
