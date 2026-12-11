/* Den Island spells: the question banks and the picker (pure: no DOM). ice = Chinese, fire = English, earth = Science
   (for P1, life science or music). The banks are static data written from the Den's own decks (each item's src). */
import p1ice from './p1-ice.js';
import p1fire from './p1-fire.js';
import p1earth from './p1-earth.js';
import p3ice from './p3-ice.js';
import p3fire from './p3-fire.js';
import p3science from './p3-science.js';

export const ELEMENTS = ['ice', 'fire', 'earth'];
const BANKS = { p1: { ice: p1ice, fire: p1fire, earth: p1earth }, p3: { ice: p3ice, fire: p3fire, earth: p3science } };
export function bankFor(level, element) {
  const l = BANKS[level === 'p3' ? 'p3' : 'p1'];
  if (!l) throw new Error('not yet');
  if (!ELEMENTS.includes(element)) throw new Error('no element ' + element);
  return l[element];
}
/* the staff's element, or null for anything that is not a staff */
export const elementFor = tool => { const id = typeof tool === 'string' ? tool : tool && tool.id; const m = /^staff-(ice|fire|earth)$/.exec(id || ''); return m ? m[1] : null; };

/* recent: ids asked, oldest first. missed: ids answered wrong this session (oldest first).
   Never one of the last min(10, n - 1) asked, except that a missed item comes back once 5 others have been asked since. */
export function pickItem(bank, recent = [], rng = Math.random, missed = []) {
  const n = bank.length, block = new Set(recent.slice(-Math.min(10, n - 1)));
  const sinceAsked = id => { const k = recent.lastIndexOf(id); return k < 0 ? Infinity : recent.length - 1 - k; };
  let pool = bank.filter(it => missed.includes(it.id) && sinceAsked(it.id) >= 5);
  if (!pool.length) pool = bank.filter(it => !block.has(it.id));
  if (!pool.length) pool = bank.slice();
  const it = pool[Math.floor(rng() * pool.length) % pool.length];
  const options = it.options.slice();
  for (let k = options.length - 1; k > 0; k--) { const j = Math.floor(rng() * (k + 1)) % (k + 1); [options[k], options[j]] = [options[j], options[k]]; }
  return { ...it, options };
}
export const checkItem = (item, choice) => !!item && choice === item.answer;
export const hintText = item => (item && item.hint) || '';

/* every part the questions may voice, all read by Chowdie ('otter'): the prompt (a find item voices its say), the hint,
   and the options of a listening item */
export function bankVoice() {
  const out = [];
  for (const l of Object.values(BANKS)) {
    if (!l) continue;
    for (const bank of Object.values(l)) for (const it of bank) {
      const p = it.kind === 'find' ? it.say : (it.say ?? it.prompt);
      if (p) out.push({ who: 'otter', s: p });
      out.push({ who: 'otter', s: it.hint });
      if (it.sayOptions === true) for (const o of it.options) out.push({ who: 'otter', s: o });
    }
  }
  return out;
}
