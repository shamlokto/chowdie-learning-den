import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { denKey, denParts, voiceLines } from '../js/voice.js';
import { LINES } from '../js/quest.js';

const T = createRequire(import.meta.url)('../../../tools/den-voices.js');
test('the page and the tool make the same keys and parts', () => {
  for (const [who, s] of [['otter', 'Spell time! Answer the question to cast it.'], ['otter', 'Listen: 马. Which tone is it?'], ['daddy', 'Ho ho ho!'], ['otter', 'Which word means 鱼 fish 2 个?']]) {
    assert.equal(denKey(who, s), T.denKey(who, s)); assert.deepEqual(denParts(s), T.denParts(s));
  }
  assert.deepEqual(denParts('Listen: 马. Which tone is it?'), ['Listen:', '马', '. Which tone is it?']);
});
test('voiceLines covers every line for both heroes and nothing with a placeholder', () => {
  const all = voiceLines(), ss = new Set(all.map(l => l.s));
  for (const id of Object.keys(LINES)) assert.ok(all.some(l => l.who === LINES[id].who), id);
  assert.ok(ss.has('Ho ho ho! Thank you, Wala! No more robots for me… maybe just one.'));
  assert.ok(ss.has('Ho ho ho! Thank you, Flamecharge! No more robots for me… maybe just one.'));
  for (const l of all) assert.ok(!l.s.includes('{'), l.s);
});
test('voice.js has no free-text export', async () => {
  const keys = Object.keys(await import('../js/voice.js'));
  assert.ok(!keys.some(k => /^(say|speak)$/i.test(k)), keys.join());
});
