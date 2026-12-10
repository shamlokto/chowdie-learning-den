/* The how-to help's save field: which first-time cards a child has seen (and 'book' once the help book was opened).
   Defaults, copy and salvage for state.js. Imports nothing from state.js. */
export const HOWTO_ID = /^[a-z]{2,16}$/;
export const howtoEmpty = () => ({ howto: { seen: [] } });
const ids = a => [...new Set((Array.isArray(a) ? a : []).filter(v => typeof v === 'string' && HOWTO_ID.test(v)))].slice(0, 64);
export const howtoClone = s => ({ howto: { seen: s.howto && Array.isArray(s.howto.seen) ? s.howto.seen.slice() : [] } });
export const howtoSalvage = s => ({ howto: { seen: ids(s && s.howto && s.howto.seen) } });
