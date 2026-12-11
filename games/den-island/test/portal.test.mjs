import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as P from '../js/portal-rules.js';
import { emptySave, loadSave } from '../js/state.js';
import { BANNED } from '../js/quest.js';
import { CRITTERS } from '../js/layout.js';
import { PET_IDS } from '../js/pets.js';

const D = (path, level, subject, title, extra = {}) => ({ path, level, subject, title, status: 'live', ...extra });
const DECKS = [
  D('maths/p1-deck01.html', 'p1', 'maths', '01 Numbers to 10'), D('maths/p1-deck02.html', 'p1', 'maths', '02 Number Bonds'),
  D('english/p1-eng01.html', 'p1', 'english', '01 Phonics'), D('english/p1-eng02.html', 'p1', 'english', '02 Rhymes'),
  D('chinese/p1cn01.html', 'p1', 'chinese', '01 我的家'), D('chinese/boss-p1cn.html', 'p1', 'chinese', 'Baddie\'s Chinese Boss'),
  D('maths/p3-deck01.html', 'p3', 'maths', '01 Numbers to 10 000'), D('science/p3sci01.html', 'p3', 'science', '01 Living things'),
  D('maths/p1-deck03.html', 'p1', 'maths', '03 Draft', { status: 'draft' }), D('games/robot-rush/index.html', 'p1', 'games', 'Robot Rush', { kind: 'page' }),
  D('bible/b01.html', 'all', 'bible', '01 Creation'),
];
const ORDER = ['english/p1-eng01.html', 'english/p1-eng02.html', 'maths/p1-deck01.html', 'maths/p1-deck02.html', 'chinese/p1cn01.html', 'chinese/boss-p1cn.html'];
const list1 = P.lessonList(DECKS, ORDER, 'p1');

test('lessons: live decks of the child\'s level and our four subjects, in hub order', () => {
  assert.deepEqual(list1.map(l => l.path), ORDER);
  assert.equal(list1[0].title, 'Phonics', 'the deck number is dropped from the name');
  assert.equal(list1.find(l => l.path === 'chinese/boss-p1cn.html').boss, true);
  assert.deepEqual(P.lessonList(DECKS, ORDER, 'p3').map(l => l.path), ['maths/p3-deck01.html', 'science/p3sci01.html']);
  assert.deepEqual(P.hubOrder('<a class="deck-card" href="maths/a.html">x</a><a class="deck-card" href="maths/a.html#b">y</a><a class="deck-card new" href="english/b.html">'), ['maths/a.html', 'english/b.html']);
});

test('what is finished: DenStars deck bonuses, today\'s island-time lessons and the island\'s own list', () => {
  const book = { log: [{ type: 'bonus', key: 'bonus:maths/p1-deck01.html:deck' }, { type: 'attempt', key: 'maths/p1-deck02.html#x' }], srv: { bonuses: ['bonus:english/p1-eng01.html:boss'] } };
  const s = P.finishedSet({ book, today: ['chinese/p1cn01.html'], done: ['english/p1-eng02.html', 'games/x/index.html'] });
  assert.deepEqual([...s].sort(), ['chinese/p1cn01.html', 'english/p1-eng01.html', 'english/p1-eng02.html', 'maths/p1-deck01.html']);
  assert.equal(P.finishedSet({}).size, 0, 'a guest with nothing yet');
});

test('the suggested lesson: the next one not finished, in the subject the child is least far along in', () => {
  assert.equal(P.pickLesson(list1, new Set()).lesson.path, 'english/p1-eng01.html', 'nothing done: the first in hub order');
  const r = P.pickLesson(list1, new Set(['english/p1-eng01.html']));
  assert.equal(r.lesson.path, 'maths/p1-deck01.html', 'English is one ahead: Maths next');
  assert.equal(r.kind, 'new');
  assert.equal(P.pickLesson(list1, new Set(['english/p1-eng01.html', 'maths/p1-deck01.html'])).lesson.path, 'chinese/p1cn01.html');
});

test('spell help prefers the weak subject; all done gives a boss, then a favourite to play again', () => {
  assert.equal(P.pickLesson(list1, new Set(), { prefer: 'chinese' }).lesson.path, 'chinese/p1cn01.html');
  assert.equal(P.pickLesson(list1, new Set(), { prefer: 'science' }).lesson.path, 'english/p1-eng01.html', 'no Science for P1: the usual pick');
  const plain = new Set(ORDER.filter(p => !p.includes('boss')));
  const boss = P.pickLesson(list1, plain);
  assert.equal(boss.kind, 'boss'); assert.equal(boss.lesson.path, 'chinese/boss-p1cn.html');
  const all = new Set(ORDER);
  const a = P.pickLesson(list1, all, { day: 3 }), b = P.pickLesson(list1, all, { day: 4 });
  assert.equal(a.kind, 'again'); assert.ok(!a.lesson.boss); assert.notEqual(a.lesson.path, b.lesson.path, 'a different favourite each day');
  assert.equal(P.pickLesson([], new Set()), null);
});

test('three wrong first tries in one subject make it the weak one (Run away and right answers do not count)', () => {
  let w = P.WRONG_DEFAULT();
  w = P.noteSpell(w, 'fire', { firstRight: false });
  w = P.noteSpell(w, 'fire', { firstRight: true });
  w = P.noteSpell(w, 'fire', { cancelled: true });
  w = P.noteSpell(w, 'ice', { firstRight: false });
  w = P.noteSpell(w, 'fire', { firstRight: false });
  assert.equal(P.weakElement(w), null);
  w = P.noteSpell(w, 'fire', { firstRight: false });
  assert.equal(P.weakElement(w), 'fire');
  assert.equal(P.EL_SUBJECT.fire, 'english'); assert.equal(P.EL_SUBJECT.ice, 'chinese'); assert.equal(P.EL_SUBJECT.earth, 'science');
});

test('a suggestion may show only at a pause, after 5 minutes, once a visit, never after Not now, never while busy', () => {
  const ok = { visitSecs: 301, shown: false, quiet: false, busy: false, trigger: 'rumble', lesson: true };
  assert.equal(P.maySuggest(ok), true);
  for (const t of P.PAUSES) assert.equal(P.maySuggest({ ...ok, trigger: t }), true, t);
  assert.equal(P.maySuggest({ ...ok, visitSecs: 299 }), false, 'never in the first 5 minutes');
  assert.equal(P.maySuggest({ ...ok, shown: true }), false, 'at most once a visit');
  assert.equal(P.maySuggest({ ...ok, quiet: true }), false, 'Not now is final for the visit');
  assert.equal(P.maySuggest({ ...ok, busy: true }), false, 'never mid-fight, mid-question, in a shop or a scene');
  assert.equal(P.maySuggest({ ...ok, trigger: 'fight' }), false);
  assert.equal(P.maySuggest({ ...ok, lesson: null }), false);
});

test('lines: short, fixed, nothing banned, and no promise of a reward (no coins, minutes, gifts or eggs)', () => {
  const lines = P.allLines();
  assert.ok(lines.length > 15);
  for (const l of lines) {
    assert.ok(l.length <= 80, l); assert.ok(!BANNED.test(l), l);
    if (l === P.LINES.back || l === P.LINES.egg || l === P.LINES.hatch || Object.values(P.LINES.star).includes(l)) continue;   // said after, as a surprise
    assert.ok(!/coin|minute|gift|reward|egg|prize|star\b|\$|¢|must|have to|hurry/i.test(l), l);
  }
  const pk = { lesson: list1[2], kind: 'new' };
  assert.match(P.suggestLine(pk, { spell: 'fire' }), /Fire spell even stronger/);
  assert.ok(P.LINES.maths.includes(P.suggestLine(pk, { n: 0 })));
  assert.notEqual(P.suggestLine(pk, { n: 0 }), P.suggestLine(pk, { n: 1 }), 'lines vary');
  assert.equal(P.backText('Phonics'), 'You did “Phonics”! Welcome back! I found this for you on the way back.');
});

test('the traveller\'s gift: once per new lesson, never for just going and coming back', () => {
  let s = emptySave('p1', 'wala');
  const day = '2026-12-11';
  let r = P.welcomeBack(s, []);
  assert.equal(r.gift, null, 'no lesson: no gift');
  r = P.welcomeBack(s, [day + '|maths/p1-deck01.html'], () => 'maths');
  assert.ok(r.gift); assert.equal(r.gift.coins, 50); assert.equal(r.gift.block, 'sunstone');
  assert.equal(r.save.coins, s.coins + 50); assert.equal(r.save.counts.sunstone, s.counts.sunstone + 1);
  assert.deepEqual(r.save.portal.done, ['maths/p1-deck01.html']);
  s = r.save;
  assert.equal(P.welcomeBack(s, [day + '|maths/p1-deck01.html']).gift, null, 'the same lesson again: no second gift');
  r = P.welcomeBack(s, [day + '|maths/p1-deck01.html', day + '|maths/p1-deck02.html', day + '|english/p1-eng01.html']);
  assert.deepEqual(r.gift.paths, ['maths/p1-deck02.html', 'english/p1-eng01.html'], 'one gift for the new ones');
  assert.equal(r.gift.block, 'moongem', 'the rare block turns');
  assert.equal(P.welcomeBack(r.save, ['2026-12-12|maths/p1-deck01.html']).gift.paths[0], 'maths/p1-deck01.html', 'a new day counts a replay again');
});

test('spell help: the lesson of the boosted subject gives that element a spell star on return', () => {
  let s = P.setBoost(emptySave('p3', 'flamecharge'), 'fire');
  assert.equal(s.portal.boost, 'fire');
  const subj = p => (p.startsWith('english/') ? 'english' : 'maths');
  let r = P.welcomeBack(s, ['2026-12-11|maths/p3-deck01.html'], subj);
  assert.equal(r.gift.star, null); assert.equal(r.save.portal.boost, 'fire', 'another subject: the boost waits');
  r = P.welcomeBack(r.save, ['2026-12-11|english/p3-eng01.html'], subj);
  assert.equal(r.gift.star, 'fire'); assert.equal(r.save.battle.stars.fire, 1); assert.equal(r.save.portal.boost, null);
});

test('the mystery egg: found once after a little play, hatches on the next return from a lesson into Twinkle', () => {
  let s = emptySave('p1', 'wala');
  assert.equal(P.eggDue(s.portal, 60, false), false, 'not straight away');
  assert.equal(P.eggDue(s.portal, P.EGG_SECS, true), false, 'not while busy');
  assert.equal(P.eggDue(s.portal, P.EGG_SECS, false), true);
  s = P.findEgg(s);
  assert.equal(s.portal.egg, 'found'); assert.equal(P.eggDue(s.portal, 999, false), false, 'only once');
  assert.equal(P.welcomeBack(s, []).gift, null, 'no lesson: still an egg');
  const r = P.welcomeBack(s, ['2026-12-11|maths/p1-deck01.html']);
  assert.equal(r.gift.hatch, true); assert.equal(r.save.portal.egg, 'hatched');
  assert.ok(r.save.pets.owned.includes('twinkle')); assert.equal(r.save.pets.walking, 'twinkle');
  assert.equal(P.welcomeBack(r.save, ['2026-12-11|maths/p1-deck02.html']).gift.hatch, false, 'hatches once');
  assert.ok(PET_IDS.includes('twinkle') && CRITTERS.find(c => c.id === 'twinkle').egg, 'Twinkle joins the pets');
});

test('the save: old saves get an empty portal field; a damaged one is salvaged; a reload keeps it', () => {
  const store = new Map(), storage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) };
  store.set('denIsland:willis', JSON.stringify({ version: 2, level: 'p1', hero: 'wala', coins: 7, plot: [], counts: {}, places: {} }));
  const s = loadSave(storage, 'willis');
  assert.deepEqual(s.portal, P.PORTAL_DEFAULT()); assert.equal(s.coins, 7);
  assert.deepEqual(P.salvagePortal({ seen: ['2026-12-11|maths/a.html', 'bad', 3], done: ['maths/a.html', 'games/x/index.html'], egg: 'dragon', boost: 'wind', gifts: -1 }),
    { seen: ['2026-12-11|maths/a.html'], done: ['maths/a.html'], egg: 'none', boost: null, gifts: 0 });
});
