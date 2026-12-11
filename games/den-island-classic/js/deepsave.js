/* Den Island Deep Mine: the save field `deep` (no imports, so state.js can use it without a cycle).
   day: the date the mine was filled for ('YYYY-MM-DD'); dug: a base64 bitset of the dug cells (deep.js says which bit is
   which cell); forge: a smelt in progress { bar, n, done } (done: ms since 1970) or null; seen: one-time lines said.
   Nothing the child owns lives here except a smelt in progress, and a smelt always pays out (deep.js collect). */
export const deepDefault = () => ({ day: null, dug: '', forge: null, seen: [] });
export const cloneDeep = d => (d ? { day: d.day, dug: d.dug, forge: d.forge ? { ...d.forge } : null, seen: d.seen.slice() } : deepDefault());

const BARS = ['copperbar', 'silverbar', 'goldbar'];
export function salvageDeep(d) {
  const out = deepDefault();
  if (!d || typeof d !== 'object' || Array.isArray(d)) return out;
  if (typeof d.day === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d.day)) {
    out.day = d.day;
    if (typeof d.dug === 'string' && /^[A-Za-z0-9+/=]*$/.test(d.dug) && d.dug.length < 4000) out.dug = d.dug;
  }
  const f = d.forge;
  if (f && typeof f === 'object' && BARS.includes(f.bar) && Number.isInteger(f.n) && f.n > 0 && f.n <= 20 && Number.isFinite(f.done)) out.forge = { bar: f.bar, n: f.n, done: f.done };
  if (Array.isArray(d.seen)) out.seen = [...new Set(d.seen.filter(v => typeof v === 'string'))];
  return out;
}
