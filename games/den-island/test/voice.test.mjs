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

test('every voiced line has a clip (audio/den-island.js lists them, and each file exists)', async () => {
  const fs = await import('node:fs'), path = await import('node:path'), { fileURLToPath } = await import('node:url');
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
  const src = fs.readFileSync(path.join(root, 'audio/den-island.js'), 'utf8');
  const clips = new Set(JSON.parse(src.match(/new Set\((\[.*\])\)/)[1]));
  const { voiceLines: vl, denKey: dk } = await import('../js/voice.js');
  // remake b: the saga's new lines show as text until HQ runs the voice tool (tools/den-voices.js --lines), so they may wait
  const { SAGA_LINES, sagaLineText } = await import('../js/saga-lines.js'), { denParts: dp } = await import('../js/voice.js');
  const saga = new Set(Object.keys(SAGA_LINES).flatMap(id => ['wala', 'flamecharge'].flatMap(h => dp(sagaLineText(id, h)).map(p => dk(SAGA_LINES[id].who, p)))));
  const missing = vl().filter(l => !clips.has(dk(l.who, l.s)) && !saga.has(dk(l.who, l.s)));
  assert.deepEqual(missing, []);
  for (const k of clips) assert.ok(fs.existsSync(path.join(root, 'audio/den-island', k + '.mp3')), k);
});
