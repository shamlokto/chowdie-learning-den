/* The old island (classic copy): only seedClassic is used here. Same file as the new island's backup.js on 11 Dec.
   Before the new island changes a save for the first time (a stored save with no `saga` field), it copies every island
   save key it is about to touch to `<key>.backup-2026-12-11`, raw strings, byte for byte. A backup key is never
   overwritten. The parent panel (island-ui.js, behind the PIN) can copy a backup back; the next load migrates again.
   The classic copy (games/den-island-classic) seeds its own save from the backup on its first ever load.
   Pure over a storage object with getItem/setItem/removeItem; island-ui.js loads this file with import(). */
export const BACKUP_SUFFIX = '.backup-2026-12-11';
export const KEEP = ':keep';
export const CLASSIC_PREFIX = 'denIslandClassic:';
const KNOWN = ['willis', 'megan', 'daddy', 'mommy'];
export const userOf = denUser => (KNOWN.includes(denUser) ? denUser : 'guest');
export const islandKey = denUser => 'denIsland:' + userOf(denUser);
export const classicKey = denUser => CLASSIC_PREFIX + userOf(denUser);

const get = (storage, k) => { try { return storage.getItem(k); } catch (e) { return null; } };
const set = (storage, k, v) => { try { storage.setItem(k, v); return true; } catch (e) { return false; } };

/* true when a raw save string already belongs to the new island (it has a top-level `saga` field) */
export function hasSaga(raw) {
  if (typeof raw !== 'string') return false;
  try { const o = JSON.parse(raw); return !!o && typeof o === 'object' && !Array.isArray(o) && 'saga' in o; } catch (e) { return false; }
}

/* Copy `key` and `key:keep` to their backup keys, once. Only keys that hold something are copied; an existing backup
   key is never overwritten. Returns the backup keys written now. */
export function backupKeys(storage, key) {
  const wrote = [];
  for (const k of [key, key + KEEP]) {
    const raw = get(storage, k);
    if (raw == null || get(storage, k + BACKUP_SUFFIX) != null) continue;
    if (set(storage, k + BACKUP_SUFFIX, raw)) wrote.push(k + BACKUP_SUFFIX);
  }
  return wrote;
}

/* The rule the save wrapper calls: if the stored save is an old one (no saga) and the new island is about to change it,
   back it up first. `changing` says the save the new island holds is a migrated one. */
export function backupBeforeMigrate(storage, denUser, changing = true) {
  const key = islandKey(denUser), raw = get(storage, key);
  if (!changing || raw == null || hasSaga(raw)) return [];
  return backupKeys(storage, key);
}

export const hasBackup = (storage, denUser) => get(storage, islandKey(denUser) + BACKUP_SUFFIX) != null;

/* The parent button: copy the backup back over the save (and its keep copy). A missing keep backup removes the keep copy,
   so a newer kept copy can never stand in for the old save. Backups stay as they are. Returns true when restored. */
export function restoreBackup(storage, denUser) {
  const key = islandKey(denUser), raw = get(storage, key + BACKUP_SUFFIX);
  if (raw == null) return false;
  if (!set(storage, key, raw)) return false;
  const keep = get(storage, key + KEEP + BACKUP_SUFFIX);
  if (keep != null) set(storage, key + KEEP, keep);
  else { try { storage.removeItem(key + KEEP); } catch (e) { /* play on */ } }
  return true;
}

/* The classic copy's first ever load: with no `denIslandClassic:<user>`, seed it from the backup, else from the island
   save if that is still an old one (no saga). The `:keep` copy comes from the same place. Never writes an island key.
   Returns where the seed came from ('backup', 'island') or null. */
export function seedClassic(storage, denUser) {
  const ck = classicKey(denUser), key = islandKey(denUser);
  if (get(storage, ck) != null) return null;
  let from = null, raw = get(storage, key + BACKUP_SUFFIX), keep = null;
  if (raw != null) { from = 'backup'; keep = get(storage, key + KEEP + BACKUP_SUFFIX); }
  else {
    raw = get(storage, key);
    if (raw == null || hasSaga(raw)) return null;
    from = 'island'; keep = get(storage, key + KEEP);
  }
  if (!set(storage, ck, raw)) return null;
  if (keep != null) set(storage, ck + KEEP, keep);
  return from;
}
