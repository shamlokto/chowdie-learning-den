import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ELEMENTS, bankFor, pickItem, checkItem, hintText, bankVoice, elementFor } from '../js/spells/spells.js';
import { OPTIONS } from '../js/fight.js';
import { BANNED } from '../js/quest.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const BANKS = () => ELEMENTS.flatMap(e => ['p1', 'p3'].flatMap(l => { try { return [[l, e, bankFor(l, e)]]; } catch { return []; } }));
const ITEMS = () => BANKS().flatMap(([l, e, b]) => b.map(it => [l, e, it]));
const CJK = /[⺀-鿿　-〿＀-￯]/;
/* the answer as a whole token (letters on either side do not count): 'a' is not inside 'cat' */
const leaks = (text, ans) => {
  if (!text) return false;
  const t = text.toLowerCase(), a = ans.trim().toLowerCase();
  if (CJK.test(a)) return t.includes(a);
  const esc = a.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(^|[^\\p{L}\\p{N}])${esc}($|[^\\p{L}\\p{N}])`, 'u').test(t);
};
const ALLOWED = new Set('Mei Zack Arjun Hana Chowdie Wala Flamecharge Mommy Mum Grandma Singapore Monday Tuesday Wednesday Thursday Friday Saturday Sunday December I English Chinese Listen AABB ABB A B Botanic Gardens Dad'.split(' '));
const MIN = 90;   // every bank holds at least this many questions, so a child sees few repeats

test('shape: at least MIN items, unique ids, options per level, the answer exactly once, all options different', () => {
  const ids = new Set();
  for (const [l, e, bank] of BANKS()) {
    assert.ok(bank.length >= MIN, `${l} ${e}: ${bank.length}`);
    for (const it of bank) {
      assert.ok(!ids.has(it.id), it.id); ids.add(it.id);
      assert.equal(it.options.length, OPTIONS[l], it.id);
      assert.equal(it.options.filter(o => o === it.answer).length, 1, it.id);
      assert.equal(new Set(it.options.map(o => o.trim())).size, it.options.length, it.id);
      assert.ok(['choose', 'find'].includes(it.kind), it.id);
      assert.ok(it.hint && it.prompt, it.id);
    }
  }
});
test('no leaks: the hint never contains the answer; the prompt and say only on a find item', () => {
  for (const [, , it] of ITEMS()) {
    assert.ok(!leaks(it.hint, it.answer), it.id + ' hint');
    if (it.kind !== 'find') { assert.ok(!leaks(it.prompt, it.answer), it.id + ' prompt'); assert.ok(!leaks(it.say, it.answer), it.id + ' say'); }
    else { assert.ok(!leaks(it.prompt, it.answer), it.id + ' find prompt shows no answer'); assert.ok(leaks(it.say, it.answer), it.id + ' find says its word'); }
    assert.ok(!/\b(first|second|third|last) (one|option|button)\b/i.test(it.hint), it.id);
  }
});
test('copy rules: one "=" a line at most, no ≈, no BANNED word, names only from the allowed list', () => {
  for (const [, , it] of ITEMS()) {
    for (const t of [it.prompt, it.say, it.hint, ...it.options].filter(Boolean)) {
      assert.ok((t.match(/=/g) || []).length <= 1, it.id); assert.ok(!t.includes('≈'), it.id); assert.ok(!BANNED.test(t), it.id);
      for (const s of t.split(/(?<=[.!?。？！])\s+/)) {
        const words = s.replace(/[⺀-鿿　-〿＀-￯]+/g, ' ').split(/\s+/).filter(Boolean);
        words.slice(1).forEach(w => { const c = w.replace(/^[^\p{L}]+|[^\p{L}]+$/gu, '').replace(/['’]s$/, ''); if (/^\p{Lu}/u.test(c) && !(it.options.includes(c) || it.options.some(o => o.startsWith(c)))) assert.ok(ALLOWED.has(c), `${it.id}: ${c}`); });
      }
    }
  }
});
test('P1 items are short and read aloud: prompt ≤ 60 characters; every earth item has a pic', () => {
  for (const [l, e, it] of ITEMS()) if (l === 'p1') { assert.ok(it.prompt.length <= 60, it.id); if (e === 'earth') assert.ok(it.pic, it.id); }
});
test('every src is a deck that exists, or "fresh" (written to the syllabus, not from a deck)', () => {
  for (const [, , it] of ITEMS()) {
    assert.ok(it.src, it.id);
    if (it.src !== 'fresh') assert.ok(fs.existsSync(path.join(root, it.src)), it.id + ' ' + it.src);
  }
});
test('reading items never voice their options', () => {
  for (const [, , it] of ITEMS()) if (['sight', 'words', 'naming', 'sentences', 'radicals', 'measure', 'patterns', 'tense', 'now', 'agreement', 'answers', 'pinyin', 'numbers',
    'meanings', 'pairs', 'marks', 'doubles', 'spelling', 'pictures', 'pronouns', 'prepositions', 'joining', 'compare', 'plurals', 'vocabulary', 'punctuation', 'reading'].includes(it.topic) || it.kind === 'find') assert.ok(!it.sayOptions, it.id);
});
test('pickItem never repeats the recent ones and keeps the answer through the shuffle', () => {
  let seed = 7; const rng = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (const [, , bank] of BANKS()) {
    const recent = [];
    for (let k = 0; k < 500; k++) {
      const it = pickItem(bank, recent, rng);
      assert.ok(!recent.slice(-10).includes(it.id), it.id);
      const orig = bank.find(b => b.id === it.id);
      assert.equal(it.answer, orig.answer); assert.deepEqual([...it.options].sort(), [...orig.options].sort());
      assert.equal(checkItem(it, it.answer), true); assert.equal(checkItem(it, it.options.find(o => o !== it.answer)), false);
      assert.equal(hintText(it), orig.hint);
      recent.push(it.id);
    }
  }
});
test('a missed item comes back once 5 others have been asked', () => {
  const bank = bankFor('p1', 'ice'), rng = () => 0.5;
  const recent = bank.slice(0, 6).map(b => b.id);
  assert.equal(pickItem(bank, recent, rng, [bank[0].id]).id, bank[0].id);
  assert.notEqual(pickItem(bank, recent.slice(0, 3), rng, [bank[0].id]).id, bank[0].id);
});
test('bankVoice holds no answer-revealing option on a reading item', () => {
  const said = new Set(bankVoice().map(v => v.s));
  for (const [, , it] of ITEMS()) if (!it.sayOptions) for (const o of it.options) if (o !== (it.kind === 'find' ? it.say : (it.say ?? it.prompt)) && o !== it.hint) {
    const other = ITEMS().some(([, , x]) => x !== it && x.sayOptions && x.options.includes(o));
    if (!other) assert.ok(!said.has(o), it.id + ' ' + o);
  }
  assert.ok(bankVoice().every(v => v.who === 'otter'));
});
test('elementFor maps the three staffs and returns null for swords', () => {
  assert.equal(elementFor('staff-ice'), 'ice'); assert.equal(elementFor({ id: 'staff-fire' }), 'fire'); assert.equal(elementFor('staff-earth'), 'earth');
  assert.equal(elementFor('sword-foam'), null); assert.equal(elementFor(null), null);
});

test('bank guard: no repeated question in a bank, no blank parts, the hint is not the prompt, ids follow the bank', () => {
  for (const [l, e, bank] of BANKS()) {
    const seen = new Map(), name = { ice: 'ice', fire: 'fire', earth: l === 'p3' ? 'science' : 'earth' }[e];
    for (const it of bank) {
      assert.ok(it.id.startsWith(`${l}-${name}-`), it.id);
      const key = [it.prompt, it.say || '', it.pic || '', it.answer].map(t => t.replace(/\s+/g, ' ').trim().toLowerCase()).join('|');
      assert.ok(!seen.has(key), `${it.id} repeats ${seen.get(key)}`); seen.set(key, it.id);
      for (const o of it.options) assert.ok(typeof o === 'string' && o.trim() === o && o.length > 0, `${it.id} option "${o}"`);
      assert.notEqual(it.hint.trim(), it.prompt.trim(), it.id);
      assert.ok(!it.options.some(o => it.hint.trim() === o), it.id + ' hint is an option');
      assert.ok(typeof it.topic === 'string' && it.topic, it.id);
    }
  }
});
