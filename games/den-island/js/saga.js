/* Den Island remake, "The Friend Beacon": the chapters and what moves the story on (pure: no DOM, no three.js).
   Every function takes a save and returns a new one; the scenes themselves are in saga-lines.js, the pages in storybook.js.
   noteSaga(save, ev, arg) -> { save, play: [scene ids], toast: line id | null }. Events: 'bridge', 'reboot' (robot id
   '<region>-<n>', or { id, region }), 'lairOpen' (region, lair or boss id: the bout is starting), 'bossBeaten' (boss id),
   'finale' (Robo-Daddy rebooted at Beacon Top). */
import { cloneSave, addTool, addCoins } from './state.js';
import { SAGA_DEFAULT, GEMS, SAGA_REGIONS, copySaga } from './sagasave.js';
import { BRIDGE } from './layout.js';
import { SCENES, CARDS, sagaLineText } from './saga-lines.js';

export { SAGA_DEFAULT, GEMS };
/* the chapters, by save.saga.ch (5 is the finale; the finale chapter is played while ch is 4 and all four gems are home) */
export const CHAPTERS = Object.freeze([
  { n: 0, id: 'prologue', region: 'cove', name: 'Den Cove', title: 'Prologue: The Broken Bridge', need: 0, boss: null, gem: null, staff: null, open: 'intro', bossScene: null, end: 'ch1.open' },
  { n: 1, id: 'ch1', region: 'meadows', name: 'Blossom Meadows', title: 'Chapter 1: Blossom Meadows', need: 3, boss: 'chonkking', bossName: 'Chonk King', lair: 'Picnic Hill', gem: 'leaf', staff: null, open: 'ch1.open', bossScene: 'ch1.boss', end: 'ch1.end' },
  { n: 2, id: 'ch2', region: 'gear', name: 'Gearwork Canyon', title: 'Chapter 2: Gearwork Canyon', need: 4, boss: 'magnet', bossName: 'Professor Magnet', lair: 'Workshop Yard', gem: 'gear', staff: 'earth', open: 'ch2.open', bossScene: 'ch2.boss', end: 'ch2.end' },
  { n: 3, id: 'ch3', region: 'frost', name: 'Frostpeak Falls', title: 'Chapter 3: Frostpeak Falls', need: 4, boss: 'snowglobe', bossName: 'Snowglobe', lair: 'Frost Pool', gem: 'snow', staff: 'ice', open: 'ch3.open', bossScene: 'ch3.boss', end: 'ch3.end' },
  { n: 4, id: 'ch4', region: 'ink', name: 'Inkwater Cove', title: 'Chapter 4: Inkwater Cove', need: 5, boss: 'inkblot', bossName: 'Captain Inkblot', lair: 'Shipwreck Beach', gem: 'ink', staff: 'fire', open: 'ch4.open', bossScene: 'ch4.boss', end: 'ch4.end' },
  { n: 5, id: 'finale', region: 'beacon', name: 'Beacon Hill', title: 'Finale: Light the Beacon', need: 0, boss: 'robodaddy', bossName: 'Robo-Daddy', lair: 'Beacon Top', gem: null, staff: null, open: null, bossScene: null, end: 'fin' },
].map(c => Object.freeze(c)));
export const GEM_NAMES = { leaf: 'Leaf Gem', gear: 'Gear Gem', snow: 'Snow Gem', ink: 'Ink Gem' };
export const GEM_COLORS = { leaf: '#5BC25B', gear: '#F08A2C', snow: '#59B8F0', ink: '#9B6BE0' };
export const DASH_POUCH = 500;   // cents: a staff the child already has becomes $5 of coins

const sagaOf = save => (save && save.saga) || SAGA_DEFAULT;
const withSaga = (save, f) => { const s = cloneSave(save); s.saga = copySaga(sagaOf(save)); f(s.saga, s); return s; };
export const sagaDone = save => sagaOf(save).ch >= 5;
/* the chapter the child is on now: CHAPTERS[0..4], or the finale once the four gems are home (and after) */
/* the chapter number (save.saga.ch) as Stream D's code reads it */
export const chapterOf = save => sagaOf(save).ch;
export function chapterInfo(save) {
  const g = sagaOf(save);
  if (g.ch >= 5 || (g.ch === 4 && g.gems.includes('ink'))) return { ...CHAPTERS[5], done: g.ch >= 5 };
  return { ...CHAPTERS[Math.max(0, Math.min(4, g.ch))], done: false };
}
export const chapterByRegion = region => CHAPTERS.find(c => c.region === region) || null;
export const sceneSeen = (save, id) => sagaOf(save).seen.includes(id);
export function markScene(save, id) {
  if (!SCENES[id] || sceneSeen(save, id)) return save;
  return withSaga(save, g => { g.seen.push(id); });
}
export const rebootsIn = (save, region) => sagaOf(save).reboots[region] || 0;
/* the chapter of this region is on now, and its reboots are done: the lair is open */
export function lairReady(save, region) {
  const c = chapterByRegion(region), g = sagaOf(save);
  if (!c || c.n < 1 || c.n > 4) return false;
  if (g.ch > c.n || g.beaten.includes(c.boss)) return true;   // done chapters: re-fight only
  return g.ch === c.n && rebootsIn(save, region) >= c.need;
}
/* a region whose chapter has started (its robots are about; earlier ones stay for free play) */
export function regionOpen(save, region) {
  const c = chapterByRegion(region), g = sagaOf(save);
  if (!c) return region === 'cove' || region === 'village';
  if (c.n === 5) return g.ch >= 4 && g.gems.includes('ink');
  return g.ch >= c.n;
}
const regionOfId = id => {
  const m = /^([a-z]+)\d*-/.exec(String(id || ''));
  if (!m) return null;
  const p = m[1];
  if (SAGA_REGIONS.includes(p)) return p;
  return { m: 'meadows', g: 'gear', f: 'frost', i: 'ink' }[p] || null;
};
const regionOfArg = a => {
  if (a && typeof a === 'object') return SAGA_REGIONS.includes(a.region) ? a.region : regionOfId(a.id);
  const s = String(a || '');
  if (SAGA_REGIONS.includes(s) || s === 'beacon') return s;
  const byBoss = CHAPTERS.find(c => c.boss === s); if (byBoss) return byBoss.region;
  return regionOfId(s);
};

/* a staff from Immortal Dash: the staff, or a pouch of coins when the child has it already */
export function giveStaff(save, el) {
  const id = 'staff-' + el;
  const s = addTool(save, id);
  if (s) return { save: s, toast: null, gave: id };
  return { save: addCoins(save, DASH_POUCH), toast: 'dash.have', gave: null };
}
/* chapter 1's staff pick: the one chosen (any of the three) */
export const pickStaff = (save, el) => (['ice', 'fire', 'earth'].includes(el) ? giveStaff(save, el) : { save, toast: null, gave: null });
export const ownsStaff = (save, el) => !!(save && save.inventory && save.inventory.tools.includes('staff-' + el));

const bridged = s => !!(s && s.unlocks && Array.isArray(s.unlocks.bridge) && BRIDGE.cells.every((_, i) => s.unlocks.bridge.includes(i)));
/* the next chapter starts: its open scene, the staff, and the world changes it brings */
function openChapter(s, n) {
  const c = CHAPTERS[n];
  s.saga.ch = n;
  let toast = null;
  if (c.staff) { const r = giveStaff(s, c.staff); Object.assign(s, r.save); toast = r.toast; }
  if (n >= 2) s.unlocks.boulder = true;   // the boulder breaks once chapter 2 starts
  if (n === 1) s.robotQuest.started = true;   // the saga replaces Baddie's old arrival (robotStage reads 'robots')
  return toast;
}

export function noteSaga(save, ev, arg) {
  const r = noteSagaIds(save, ev, arg);
  return { ...r, toastId: r.toast, toast: r.toast ? sagaLineText(r.toast, save && save.hero) : null };
}
/* the same, with toast as a line id (saga-lines.js) */
export function noteSagaIds(save, ev, arg) {
  const g = sagaOf(save), ch = chapterInfo(save), none = { save, play: [], toast: null };
  if (ev === 'bridge') {
    if (g.ch !== 0 || !bridged(save)) return none;
    const s = withSaga(save, () => {});
    openChapter(s, 1);
    return { save: s, play: ['ch1.open'], toast: null };
  }
  if (ev === 'reboot') {
    const r = regionOfArg(arg);
    if (!r || r === 'beacon') return none;
    const rc = chapterByRegion(r);
    if (rc.n > g.ch) return { save, play: [], toast: 'region.wrong' };   // a robot of a chapter not open yet
    if (rc.n !== g.ch || ch.n !== rc.n || lairReady(save, r)) return none;   // free play, or the lair is open already
    const s = withSaga(save, gg => { gg.reboots[r] = rebootsIn(save, r) + 1; });
    return { save: s, play: [], toast: null };   // the lair opening is its own event ('lairOpen', from the robots' code)
  }
  if (ev === 'lairOpen') {
    const r = regionOfArg(arg), c = chapterByRegion(r);
    if (!c || c.n < 1 || c.n > 4) return none;
    if (!lairReady(save, r)) return { save, play: [], toast: 'lair.locked' };
    return { save, play: [], toast: g.ch === c.n && !g.beaten.includes(c.boss) ? 'lair.open' : null };   // the boss scene plays when the bout reaches the Big Bot
  }
  if (ev === 'bossBeaten') {
    const c = CHAPTERS.find(x => x.boss === arg && x.n >= 1 && x.n <= 4);
    if (!c || g.beaten.includes(c.boss)) return none;
    if (g.ch !== c.n) {   // beaten out of turn (a re-fight path, a test): it counts, the story does not jump
      return { save: withSaga(save, gg => { gg.beaten.push(c.boss); }), play: [], toast: null };
    }
    let toast = null;
    const s = withSaga(save, gg => { gg.beaten.push(c.boss); if (!gg.gems.includes(c.gem)) gg.gems = GEMS.filter(k => k === c.gem || gg.gems.includes(k)); gg.reboots[c.region] = Math.max(rebootsIn(save, c.region), c.need); });
    if (c.n === 1) s.unlocks.gate = true;   // Pebble's gate opens free at chapter 1's end
    if (c.n < 4) { toast = openChapter(s, c.n + 1); return { save: s, play: [c.end, CHAPTERS[c.n + 1].open], toast }; }
    return { save: s, play: [c.end], toast: null };   // chapter 4: its end scene, then the finale card
  }
  if (ev === 'finale') {
    if (g.ch >= 5 || !GEMS.every(k => g.gems.includes(k))) return none;
    const s = withSaga(save, gg => { gg.ch = 5; if (!gg.beaten.includes('robodaddy')) gg.beaten.push('robodaddy'); });
    s.robotQuest.bossDone = true;
    return { save: s, play: ['fin'], toast: null };
  }
  return none;
}

/* what the banner says and where the guide points (the count is shown, never voiced) */
export function objective(save) {
  const g = sagaOf(save), c = chapterInfo(save);
  if (c.n === 0) return { n: 0, region: 'cove', step: 'bridge', count: 0, need: 0, target: null, lair: null, text: 'Prologue · Den Cove — Fix the bridge' };
  if (c.n === 5) return c.done
    ? { n: 5, region: 'beacon', step: 'free', count: 0, need: 0, target: null, lair: null, text: 'Free play · The Beacon shines!' }
    : { n: 5, region: 'beacon', step: 'beacon', count: 0, need: 0, target: 'beacon', lair: 'beacon', text: 'Finale · Beacon Hill — Climb to the Beacon' };
  const head = `Chapter ${c.n} · ${c.name} — `;
  if (lairReady(save, c.region)) return { n: c.n, region: c.region, step: 'lair', count: c.need, need: c.need, target: c.region, lair: c.region, text: head + 'Find ' + c.bossName };
  const k = Math.min(rebootsIn(save, c.region), c.need);
  return { n: c.n, region: c.region, step: 'reboot', count: k, need: c.need, target: c.region, lair: null, text: `${head}Reboot robots ${k}/${c.need}` };
}

/* the scenes the game owes the child when it starts: the intro once, the "new story" card for an old save, and the open
   scene of the chapter they are on if it never finished playing */
export function startScenes(save) {
  const g = sagaOf(save), out = [];
  if (!g.seen.includes('intro')) out.push('intro');
  if (g.old && !g.seen.includes('newstory')) out.push('newstory');
  if (g.ch >= 1 && g.ch <= 4) { const o = CHAPTERS[g.ch].open; if (!g.seen.includes(o)) out.push(o); }
  return out;
}
/* "Story so far": the scenes seen, in story order */
export const storySoFar = (save, order) => order.filter(id => sceneSeen(save, id));
/* "Chapters": each chapter with its gem and whether it is won */
export function chapterList(save) {
  const g = sagaOf(save), cur = chapterInfo(save).n;
  return CHAPTERS.slice(1).map(c => ({ n: c.n, name: c.name, title: c.title, gem: c.gem, won: c.gem ? g.gems.includes(c.gem) : g.ch >= 5,
    now: c.n === cur && g.ch < 5, open: c.n === 5 ? regionOpen(save, 'beacon') : g.ch >= c.n }));
}
export { CARDS };
