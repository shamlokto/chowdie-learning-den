// remake S: the old island's saves are backed up byte for byte, never overwritten, restored by the parent button,
// and the classic copy seeds its own save from them.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as B from '../js/backup.js';
import * as S from '../js/state.js';
import * as C from '../../den-island-classic/js/state.js';

const mem = (init = {}) => {
  const m = { ...init };
  return { getItem: k => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v); }, removeItem: k => { delete m[k]; }, m };
};
const SFX = '.backup-2026-12-11';
// an old save as stored by the island today: odd spacing on purpose, so "byte for byte" is really checked
const { saga: _noSaga, ...base } = S.emptySave('p1', 'wala');   // an old save: no saga field (remake D: emptySave now has one)
const OLD = JSON.stringify({ ...base, coins: 1234, counts: { ...base.counts, brick: 7, glass: 3 }, stickers: { looked: ['a'] } }).replace('"version":2,', '"version":2, ');
const OLDKEEP = OLD.replace('"coins":1234', '"coins":1200');

test('backup.js keys', () => {
  assert.equal(B.islandKey('willis'), 'denIsland:willis');
  assert.equal(B.islandKey('stranger'), 'denIsland:guest');
  assert.equal(B.classicKey('megan'), 'denIslandClassic:megan');
  assert.equal(B.classicKey(null), 'denIslandClassic:guest');
  assert.equal(C.childKey('megan'), 'denIslandClassic:megan');   // the classic copy has its own save key
  assert.equal(S.childKey('megan'), 'denIsland:megan');
});

test('hasSaga reads only a top-level saga field', () => {
  assert.equal(B.hasSaga(OLD), false);
  assert.equal(B.hasSaga('{"version":2,"saga":{"ch":0}}'), true);
  assert.equal(B.hasSaga('{"version":2,"story":{"saga":1}}'), false);
  assert.equal(B.hasSaga('not json'), false);
  assert.equal(B.hasSaga(null), false);
});

test('an old save and its keep copy are backed up byte for byte before the first migration', () => {
  for (const user of ['willis', 'megan', 'daddy', 'mommy', 'guest']) {
    const key = B.islandKey(user);
    const st = mem({ [key]: OLD, [key + ':keep']: OLDKEEP });
    const wrote = B.backupBeforeMigrate(st, user);
    assert.deepEqual(wrote, [key + SFX, key + ':keep' + SFX]);
    assert.equal(st.m[key + SFX], OLD);
    assert.equal(st.m[key + ':keep' + SFX], OLDKEEP);
    assert.equal(st.m[key], OLD);   // the save itself is untouched by the backup
  }
});

test('a backup is never overwritten', () => {
  const st = mem({ 'denIsland:willis': OLD, ['denIsland:willis' + SFX]: 'FIRST', 'denIsland:willis:keep': OLDKEEP });
  assert.deepEqual(B.backupBeforeMigrate(st, 'willis'), ['denIsland:willis:keep' + SFX]);
  assert.equal(st.m['denIsland:willis' + SFX], 'FIRST');
  st.m['denIsland:willis'] = OLD.replace('"coins":1234', '"coins":9');
  assert.deepEqual(B.backupBeforeMigrate(st, 'willis'), []);
  assert.equal(st.m['denIsland:willis' + SFX], 'FIRST');
  assert.equal(st.m['denIsland:willis:keep' + SFX], OLDKEEP);
});

test('no backup for a missing save, a save that already has saga, or when nothing is changing', () => {
  const none = mem();
  assert.deepEqual(B.backupBeforeMigrate(none, 'megan'), []);
  assert.deepEqual(Object.keys(none.m), []);
  const migrated = mem({ 'denIsland:megan': '{"version":2,"saga":{"ch":1}}' });
  assert.deepEqual(B.backupBeforeMigrate(migrated, 'megan'), []);
  const still = mem({ 'denIsland:megan': OLD });
  assert.deepEqual(B.backupBeforeMigrate(still, 'megan', false), []);
  const onlyMain = mem({ 'denIsland:megan': OLD });   // no keep copy: only the save is backed up
  assert.deepEqual(B.backupBeforeMigrate(onlyMain, 'megan'), ['denIsland:megan' + SFX]);
  assert.equal(onlyMain.m['denIsland:megan:keep' + SFX], undefined);
});

test('blocked storage never throws', () => {
  const bad = { getItem() { throw new Error('x'); }, setItem() { throw new Error('x'); }, removeItem() { throw new Error('x'); } };
  assert.deepEqual(B.backupBeforeMigrate(bad, 'willis'), []);
  assert.equal(B.restoreBackup(bad, 'willis'), false);
  assert.equal(B.seedClassic(bad, 'willis'), null);
  assert.equal(B.hasBackup(bad, 'willis'), false);
});

test('writeSave backs up the old stored save before it writes the first save with saga', () => {
  const st = mem({ 'denIsland:willis': OLD, 'denIsland:willis:keep': OLDKEEP });
  const { saga: _noSaga, ...plain } = S.loadSave(st, 'willis');   // remake D: the loaded save now carries saga, so the load itself backs up
  assert.equal(st.m['denIsland:willis' + SFX], OLD);
  delete st.m['denIsland:willis' + SFX]; delete st.m['denIsland:willis:keep' + SFX];
  S.writeSave(st, 'willis', plain);   // a save without saga: nothing backed up
  assert.equal(st.m['denIsland:willis' + SFX], undefined);
  st.m['denIsland:willis'] = OLD; st.m['denIsland:willis:keep'] = OLDKEEP;
  S.writeSave(st, 'willis', { ...plain, saga: { ch: 0 } });
  assert.equal(st.m['denIsland:willis' + SFX], OLD);
  assert.equal(st.m['denIsland:willis:keep' + SFX], OLDKEEP);
  assert.ok(B.hasSaga(st.m['denIsland:willis']));
  S.writeSave(st, 'willis', { ...plain, coins: 1, saga: { ch: 1 } });   // later writes leave the backup alone
  assert.equal(st.m['denIsland:willis' + SFX], OLD);
});

test('loadSave on an old save keeps coins, blocks and stickers and touches no backup until saga exists', () => {
  const st = mem({ 'denIsland:megan': OLD });
  const s = S.loadSave(st, 'megan');
  assert.equal(s.coins, 1234); assert.equal(s.counts.brick, 7); assert.deepEqual(s.stickers.looked, ['a']);
  if (!('saga' in s)) assert.equal(st.m['denIsland:megan' + SFX], undefined);
  else assert.equal(st.m['denIsland:megan' + SFX], OLD);   // once the saga field is in the save, the load backs up first
});

test('restore puts the backup back over the save and its keep copy, and keeps the backup', () => {
  const st = mem({ 'denIsland:megan': '{"version":2,"saga":{"ch":3}}', 'denIsland:megan:keep': '{"version":2,"saga":{"ch":3}}',
    ['denIsland:megan' + SFX]: OLD, ['denIsland:megan:keep' + SFX]: OLDKEEP });
  assert.equal(B.hasBackup(st, 'megan'), true);
  assert.equal(B.restoreBackup(st, 'megan'), true);
  assert.equal(st.m['denIsland:megan'], OLD);
  assert.equal(st.m['denIsland:megan:keep'], OLDKEEP);
  assert.equal(st.m['denIsland:megan' + SFX], OLD);
  // the next load migrates again from it (and the backup stays the same)
  S.writeSave(st, 'megan', { ...S.loadSave(st, 'megan'), saga: { ch: 0 } });
  assert.equal(st.m['denIsland:megan' + SFX], OLD);
});

test('restore without a keep backup removes the newer keep copy; no backup restores nothing', () => {
  const st = mem({ 'denIsland:willis': '{"saga":{}}', 'denIsland:willis:keep': '{"saga":{}}', ['denIsland:willis' + SFX]: OLD });
  assert.equal(B.restoreBackup(st, 'willis'), true);
  assert.equal(st.m['denIsland:willis'], OLD);
  assert.equal(st.m['denIsland:willis:keep'], undefined);
  const none = mem({ 'denIsland:willis': '{"saga":{}}' });
  assert.equal(B.hasBackup(none, 'willis'), false);
  assert.equal(B.restoreBackup(none, 'willis'), false);
  assert.equal(none.m['denIsland:willis'], '{"saga":{}}');
});

test('the classic copy seeds from the backup first, then from an old island save, never from a new one', () => {
  const a = mem({ ['denIsland:willis' + SFX]: OLD, ['denIsland:willis:keep' + SFX]: OLDKEEP, 'denIsland:willis': '{"saga":{}}' });
  assert.equal(B.seedClassic(a, 'willis'), 'backup');
  assert.equal(a.m['denIslandClassic:willis'], OLD);
  assert.equal(a.m['denIslandClassic:willis:keep'], OLDKEEP);
  const b = mem({ 'denIsland:megan': OLD, 'denIsland:megan:keep': OLDKEEP });
  assert.equal(B.seedClassic(b, 'megan'), 'island');
  assert.equal(b.m['denIslandClassic:megan'], OLD);
  assert.equal(b.m['denIslandClassic:megan:keep'], OLDKEEP);
  const c = mem({ 'denIsland:megan': '{"version":2,"saga":{}}' });
  assert.equal(B.seedClassic(c, 'megan'), null);
  assert.equal(c.m['denIslandClassic:megan'], undefined);
  assert.equal(B.seedClassic(mem(), 'guest'), null);
});

test('the classic copy seeds only on its first ever load, then uses only its own key', () => {
  const st = mem({ ['denIsland:willis' + SFX]: OLD, 'denIsland:willis': '{"saga":{}}' });
  const first = C.loadSave(st, 'willis');
  assert.equal(first.coins, 1234); assert.equal(first.counts.brick, 7);   // opens where the child left the old island
  C.writeSave(st, 'willis', { ...first, coins: 50 });
  st.m['denIsland:willis' + SFX] = OLD.replace('"coins":1234', '"coins":777');
  assert.equal(C.loadSave(st, 'willis').coins, 50);   // its own save from now on
  assert.equal(st.m['denIsland:willis'], '{"saga":{}}');   // never writes an island key
  assert.equal(st.m['denIsland:willis' + SFX], OLD.replace('"coins":1234', '"coins":777'));
  assert.equal(st.m['denIsland:willis:keep'], undefined);
});
