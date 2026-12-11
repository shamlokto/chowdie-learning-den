/* The Den Portal: pure rules (no DOM, no three.js). A glowing door in the village square that suggests one Den lesson,
   gentle suggestions at natural pauses, the traveller's gift and the mystery egg.

   No coercion, written into the rules:
   - nothing here blocks, locks, slows or takes away anything; "Not now" is as big as "Let's go!" and is final for the visit;
   - at most one suggestion a visit, never in the first MIN_SECS, only at a pause, never while anything is open;
   - no reward is ever promised: no line mentions the gift, the egg, coins or minutes. The gift and the hatch are surprises
     after a lesson, and the return line talks about the lesson. The one "getting better" line: a lesson makes a spell stronger.
   Every Chowdie line here is fixed text (it may be voiced); a lesson's name is only shown, never voiced. */
import { award, addCoins, cloneSave } from './state.js';
import { addStar } from './rumble.js';
import { PORTAL_DEFAULT, salvagePortal, clonePortal, isLessonPath, EL_IDS } from './portalsave.js';
export { PORTAL_DEFAULT, salvagePortal, clonePortal };

export const SUBJECTS = ['maths', 'english', 'chinese', 'science'];
export const SUBJECT_NAME = { maths: 'Maths', english: 'English', chinese: 'Chinese', science: 'Science' };
export const SUBJECT_PIC = { maths: '🔢', english: '📖', chinese: '中', science: '🔬' };
export const EL_SUBJECT = { ice: 'chinese', fire: 'english', earth: 'science' };   // the spell banks (spells/)
export const SUBJECT_EL = { chinese: 'ice', english: 'fire', science: 'earth' };
export const EL_NAME = { ice: 'Ice', fire: 'Fire', earth: 'Earth' };
export const MIN_SECS = 300;     // never a suggestion in the first 5 minutes of a visit
export const EGG_SECS = 180;     // Chowdie finds the egg after a little play (one time only)
export const WEAK_N = 3;         // three wrong first tries in one subject in one visit: spell help
export const IDLE_SECS = 15;     // standing still near the village this long is a pause
export const PAUSES = ['boss', 'rumble', 'learn', 'idle'];
export const GIFT_COINS = 50;    // 50¢ (Willis) or $0.50 (Megan)
export const GIFT_BLOCKS = ['sunstone', 'moongem', 'star'];
export const EGG_PET = 'twinkle';
export const MINUTES = { p1: 10, p3: 15 };   // "about how long": a rough guess per level (the decks do not say)

/* ---------- the lessons ---------- */
/* the deck links on the hub, in hub order, each once */
export function hubOrder(html) {
  const out = [], re = /<a class="deck-card[^"]*"[^>]*href="([^"#?]+)/g;
  let m;
  while ((m = re.exec(String(html || '')))) if (!out.includes(m[1])) out.push(m[1]);
  return out;
}
export const cleanTitle = t => String(t || '').replace(/^\s*\d+[a-z]?\s+/i, '').trim();
export const isBoss = path => /(^|\/)boss/i.test(path);
/* one child's lessons: live decks of their level and our four subjects, in hub order (decks not on the hub go last) */
export function lessonList(decks, order, level) {
  const lv = level === 'p3' ? 'p3' : 'p1';
  const list = (Array.isArray(decks) ? decks : []).filter(d => d && d.status === 'live' && d.level === lv && SUBJECTS.includes(d.subject) && d.kind !== 'page' && isLessonPath(d.path));
  const at = p => { const i = (order || []).indexOf(p); return i < 0 ? 1e6 : i; };
  return list.map((d, i) => ({ d, i, o: at(d.path) })).sort((a, b) => a.o - b.o || a.i - b.i)
    .map(({ d }) => ({ path: d.path, title: cleanTitle(d.title) || d.path, subject: d.subject, level: lv, boss: isBoss(d.path) }));
}
/* what is finished: a deck's whole-deck or boss bonus in the child's DenStars book, today's island-time lessons, and
   every lesson this island has seen before (guests have no DenStars book, so the island keeps its own list) */
export function finishedSet({ book = null, today = [], done = [] } = {}) {
  const out = new Set();
  const add = p => { if (isLessonPath(p)) out.add(p); };
  const fromKey = k => { const m = /^bonus:(.+):(deck|boss|story)$/.exec(k || ''); if (m) add(m[1]); };
  if (book && typeof book === 'object') {
    if (Array.isArray(book.log)) for (const e of book.log) if (e && e.type === 'bonus') fromKey(e.key);
    if (book.srv && Array.isArray(book.srv.bonuses)) book.srv.bonuses.forEach(fromKey);
  }
  (today || []).forEach(add); (done || []).forEach(add);
  return out;
}
/* the suggested lesson: { lesson, kind: 'new' | 'boss' | 'again' } or null.
   prefer: a subject (spell help): its next lesson, else its boss, else one of its lessons to play again.
   Otherwise: the subject the child is least far along in (its next lesson comes earliest), ties in hub order. Every lesson
   done: a boss not yet beaten, else a favourite to replay (a different one each day). */
export function pickLesson(list, done, { prefer = null, day = 0 } = {}) {
  const has = p => done.has(p);
  const subjectsInOrder = [...new Set(list.map(l => l.subject))];
  const within = (ls) => {
    const plain = ls.filter(l => !l.boss), bosses = ls.filter(l => l.boss);
    const next = plain.find(l => !has(l.path)); if (next) return { lesson: next, kind: 'new' };
    const boss = bosses.find(l => !has(l.path)); if (boss) return { lesson: boss, kind: 'boss' };
    const again = plain.filter(l => has(l.path)); if (again.length) return { lesson: again[Math.abs(day) % again.length], kind: 'again' };
    return null;
  };
  if (prefer) { const r = within(list.filter(l => l.subject === prefer)); if (r) return r; }
  let best = null;
  for (const s of subjectsInOrder) {
    const plain = list.filter(l => l.subject === s && !l.boss), k = plain.findIndex(l => !has(l.path));
    if (k >= 0 && (!best || k < best.k)) best = { k, lesson: plain[k] };
  }
  if (best) return { lesson: best.lesson, kind: 'new' };
  return within(list);
}

/* ---------- spell help ---------- */
export const WRONG_DEFAULT = () => ({ ice: 0, fire: 0, earth: 0 });
/* a spell panel result: a wrong first try (not a "Run away") counts for its element */
export function noteSpell(wrong, el, res) {
  if (!Object.prototype.hasOwnProperty.call(EL_SUBJECT, el) || !res || res.cancelled || res.firstRight !== false) return wrong;
  return { ...wrong, [el]: (wrong[el] || 0) + 1 };
}
export function weakElement(wrong) {
  let best = null;
  for (const el of Object.keys(EL_SUBJECT)) if ((wrong[el] || 0) >= WEAK_N && (!best || wrong[el] > wrong[best])) best = el;
  return best;
}

/* ---------- when a suggestion may show ---------- */
/* v: { visitSecs, shown, quiet, busy, trigger, lesson } */
export function maySuggest(v) {
  return !!v && !v.busy && !v.shown && !v.quiet && v.visitSecs >= MIN_SECS && PAUSES.includes(v.trigger) && !!v.lesson;
}
export const eggDue = (portal, visitSecs, busy) => !busy && !!portal && portal.egg === 'none' && visitSecs >= EGG_SECS;

/* ---------- Chowdie's lines (fixed text, short, no promise of any reward) ---------- */
export const LINES = {
  maths: ['Baddie hid a riddle in the Den\'s Maths corner!', 'I counted my snacks and got two answers. Can you help me in the Den?', 'There is a number puzzle in the Den. Shall we peek?'],
  english: ['There is a story in the Den. I want to know how it ends!', 'I found new words in the Den. Shall we read them together?', 'The Den has a story with a funny twist!'],
  chinese: ['Lily says the Den has new Chinese words. Shall we look?', 'There are Chinese characters to explore in the Den!', 'I heard a Chinese song in the Den. Want to see?'],
  science: ['The Den has a science lesson about how things work. I\'m curious!', 'What do plants need to grow? The Den knows!', 'There is a science puzzle in the Den. Shall we find out?'],
  any: ['The portal is humming. A Den lesson is waiting on the other side!', 'I wonder what is in this Den lesson. Want to peek?'],
  again: ['Remember this one? It was fun. Shall we play it again?'],
  boss: ['Baddie has a big challenge in the Den. Are you ready?'],
  spell: { ice: 'I bet this lesson makes our Ice spell even stronger!', fire: 'I bet this lesson makes our Fire spell even stronger!', earth: 'I bet this lesson makes our Earth spell even stronger!' },
  portal: 'This door goes to the Den. Here is a lesson for you.',
  back: 'Welcome back! I found this for you on the way back.',
  egg: 'Look! I found a mystery egg. I will keep it warm.',
  hatch: 'The mystery egg hatched! Say hello to Twinkle!',
  star: { ice: 'Your Ice spell got stronger!', fire: 'Your Fire spell got stronger!', earth: 'Your Earth spell got stronger!' },
  notNow: 'Okay! Let\'s play.',
};
/* the line for a suggestion: spell help names the spell; else a line about what the lesson holds (n turns the list) */
export function suggestLine(pick, { spell = null, n = 0 } = {}) {
  if (spell && LINES.spell[spell]) return LINES.spell[spell];
  if (!pick) return LINES.any[0];
  if (pick.kind === 'again') return LINES.again[0];
  if (pick.kind === 'boss') return LINES.boss[0];
  const ls = (LINES[pick.lesson.subject] || []).concat(LINES.any);
  return ls[Math.abs(n) % ls.length];
}
export const allLines = () => [...Object.values(LINES).flatMap(v => (typeof v === 'string' ? [v] : Array.isArray(v) ? v : Object.values(v)))];

/* ---------- coming back from the Den ---------- */
/* todayKeys: today's finished lessons as 'day|path' (island-time.js). subjectOf(path): a lesson's subject.
   Returns { save, gift: null | { paths, coins, block, star, hatch } }: one gift a return, only for lessons not greeted before. */
export function welcomeBack(save, todayKeys, subjectOf = () => null) {
  const p = clonePortal(save.portal);
  const fresh = (todayKeys || []).filter(k => typeof k === 'string' && k.length > 11 && isLessonPath(k.slice(11)) && !p.seen.includes(k));
  if (!fresh.length) return { save, gift: null };
  const paths = [...new Set(fresh.map(k => k.slice(11)))];
  const block = GIFT_BLOCKS[p.gifts % GIFT_BLOCKS.length];
  let s = award(addCoins(cloneSave(save), GIFT_COINS), block, 1);
  const hatch = p.egg === 'found';
  let star = null;
  if (p.boost && paths.some(x => subjectOf(x) === EL_SUBJECT[p.boost])) { star = p.boost; s = addStar(s, star).save; p.boost = null; }
  p.seen = [...p.seen, ...fresh].slice(-200);
  p.done = [...new Set([...p.done, ...paths])].slice(0, 500);
  p.gifts += 1;
  if (hatch) {
    p.egg = 'hatched';
    const pets = s.pets ? { fed: { ...s.pets.fed }, owned: s.pets.owned.slice(), walking: s.pets.walking } : { fed: {}, owned: [], walking: null };
    if (!pets.owned.includes(EGG_PET)) pets.owned.push(EGG_PET);
    pets.walking = EGG_PET;
    s = { ...s, pets };
  }
  return { save: { ...s, portal: p }, gift: { paths, coins: GIFT_COINS, block, star, hatch } };
}
/* the return line shows the lesson's name (never voiced): "You did <name>!" plus Chowdie's fixed line */
export const backText = title => (title ? `You did “${title}”! ` : '') + LINES.back;
export const findEgg = save => ({ ...save, portal: { ...clonePortal(save.portal), egg: save.portal && save.portal.egg !== 'none' ? save.portal.egg : 'found' } });
export const setBoost = (save, el) => ({ ...save, portal: { ...clonePortal(save.portal), boost: Object.prototype.hasOwnProperty.call(EL_SUBJECT, el) ? el : null } });
