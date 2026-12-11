/* The how-to help's save field: which first-time cards a child has seen (and 'book' once the help book was opened).
   Defaults, copy and salvage for state.js. Imports nothing from state.js. */
export const HOWTO_ID = /^[a-z]{2,16}$/;
export const howtoEmpty = () => ({ howto: { seen: [] } });
const ids = a => [...new Set((Array.isArray(a) ? a : []).filter(v => typeof v === 'string' && HOWTO_ID.test(v)))].slice(0, 64);
export const howtoClone = s => ({ howto: { seen: s.howto && Array.isArray(s.howto.seen) ? s.howto.seen.slice() : [] } });
/* a save from before the help existed: the cards for things the child has already done count as seen, so the first
   load after the update brings the start card (where help is) and not a row of cards about old news */
const PICK = /^(twig|pebble|shiny|goldpick|starpick)$/;
function knownAlready(s) {
  const out = [], tools = s.inventory && Array.isArray(s.inventory.tools) ? s.inventory.tools : [];
  if (Array.isArray(s.plot) && s.plot.length) out.push('plot');
  if (Number.isInteger(s.coins) && s.coins > 0) out.push('coins');
  if (tools.some(t => PICK.test(t))) out.push('pick');
  if (s.bestiary && Array.isArray(s.bestiary.fixed) && s.bestiary.fixed.length) out.push('robot');
  return out;
}
export const howtoSalvage = s => ({ howto: { seen: s && s.howto === undefined ? knownAlready(s) : ids(s && s.howto && s.howto.seen) } });
