/* The Den Portal's save field (portal-rules.js has the rules). Defaults, copy and salvage for state.js; imports nothing. */
export const EL_IDS = ['ice', 'fire', 'earth'];
/* seen: 'day|path' lessons already greeted on a return; done: every lesson path known finished; egg: none|found|hatched;
   boost: the spell element a spell-help suggestion was for (its lesson brings a spell star); gifts: how many gifts so far */
export const PORTAL_DEFAULT = () => ({ seen: [], done: [], egg: 'none', boost: null, gifts: 0 });
export const isLessonPath = p => typeof p === 'string' && p.length < 120 && /^[a-z0-9_-]+\/[A-Za-z0-9_.-]+\.html$/.test(p) && !p.startsWith('games/');
export function salvagePortal(p) {
  const out = PORTAL_DEFAULT();
  if (!p || typeof p !== 'object' || Array.isArray(p)) return out;
  if (Array.isArray(p.seen)) out.seen = [...new Set(p.seen.filter(k => typeof k === 'string' && /^\d{4}-\d{2}-\d{2}\|/.test(k) && isLessonPath(k.slice(11))))].slice(-200);
  if (Array.isArray(p.done)) out.done = [...new Set(p.done.filter(isLessonPath))].slice(0, 500);
  if (['none', 'found', 'hatched'].includes(p.egg)) out.egg = p.egg;
  if (EL_IDS.includes(p.boost)) out.boost = p.boost;
  if (Number.isInteger(p.gifts) && p.gifts > 0) out.gifts = p.gifts;
  return out;
}
export const clonePortal = p => (p ? { seen: p.seen.slice(), done: p.done.slice(), egg: p.egg, boost: p.boost, gifts: p.gifts } : PORTAL_DEFAULT());

export const portalEmpty = () => ({ portal: PORTAL_DEFAULT() });
export const portalClone = s => ({ portal: clonePortal(s.portal) });
export const portalSalvage = s => ({ portal: salvagePortal(s && s.portal) });
