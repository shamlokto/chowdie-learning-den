/* more-to-do M3: the quest board in the village square. Three small quests a day, picked from the date, each paying coins once.
   Pure: the date string comes in from outside (today()), so the tests can turn the calendar. Stored as save.board. */
import { cloneSave } from './state.js';
import { questOpen } from './quest.js';

export const QUEST_PAY = { p1: 50, p3: 60 };   // cents; Willis's 50¢ is under $1
/* ev: the event that counts. need(save): only offered when the child can do it today. */
export const QUESTS = [
  { id: 'right5', ev: 'right', n: 5, text: 'Answer 5 questions right' },
  { id: 'right-ice', ev: 'right:ice', n: 3, text: 'Answer 3 Chinese questions right' },
  { id: 'right-fire', ev: 'right:fire', n: 3, text: 'Answer 3 English questions right' },
  { id: 'right-earth', ev: 'right:earth', n: 3, text: 'Answer 3 Science questions right' },
  { id: 'place10', ev: 'place', n: 10, text: 'Place 10 blocks' },
  { id: 'sell5', ev: 'sell', n: 5, text: 'Sell 5 blocks at the stall', need: s => s.unlocks.bridge.length > 0 },
  { id: 'land3', ev: 'land', n: 3, text: 'Make 3 land blocks', need: s => (s.counts.land || 0) >= 3 },
  { id: 'reboot1', ev: 'reboot', n: 1, text: 'Reboot a runaway robot', need: s => questOpen(s) },
  { id: 'critter2', ev: 'critter', n: 2, text: 'Get 2 gifts from the critters', need: s => questOpen(s) },
  /* island life: the farm, the pier, the villagers' errands and the pets (all across the bridge) */
  { id: 'harvest3', ev: 'harvest', n: 3, text: 'Pick 3 crops on the farm', need: s => s.unlocks.bridge.length >= 6 },
  { id: 'fish2', ev: 'fish', n: 2, text: 'Catch 2 fish at the pier', need: s => s.unlocks.bridge.length >= 6 },
  { id: 'errand1', ev: 'errand', n: 1, text: 'Do a favour for a villager', need: s => s.unlocks.bridge.length >= 6 },
  { id: 'feed2', ev: 'feed', n: 2, text: 'Feed the critters 2 times', need: s => s.unlocks.bridge.length >= 6 && !!s.farm && Object.keys(s.farm.grown).length > 0 },
];
export const QUEST_IDS = QUESTS.map(q => q.id);
const byId = id => QUESTS.find(q => q.id === id);

/* the local date as YYYY-MM-DD */
export const today = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

const hash = str => { let h = 2166136261; for (const c of str) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return h; };
/* three different quests for the day, the same all day for this child's level */
export function pickFor(save, date) {
  const ok = QUESTS.filter(q => !q.need || q.need(save));
  let h = hash(date + ':' + (save.level || 'p1'));
  const pool = ok.slice(), out = [];
  while (out.length < 3 && pool.length) { h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0; out.push(pool.splice(h % pool.length, 1)[0].id); }
  return out;
}
const fresh = (save, date) => { const picks = pickFor(save, date); return { date, picks, progress: picks.map(() => 0), paid: picks.map(() => false) }; };
const valid = b => b && b.picks.length > 0 && b.picks.every(id => byId(id)) && b.progress.length === b.picks.length && b.paid.length === b.picks.length;

/* the board for today: yesterday's (or a damaged one) is swapped for a fresh pick; otherwise unchanged (same object) */
export function boardToday(save, date) {
  if (save.board && save.board.date === date && valid(save.board)) return save;
  const next = cloneSave(save); next.board = fresh(save, date); return next;
}

/* something happened: count it on today's quests. Returns { save, done: [quest ids just finished], paid: cents }. */
export function noteEvent(save, date, ev, n = 1) {
  let s = boardToday(save, date);
  const b = s.board, hits = b.picks.map((id, i) => (!b.paid[i] && (byId(id).ev === ev || (byId(id).ev === 'right' && ev.startsWith('right:'))) ? i : -1)).filter(i => i >= 0);
  if (!hits.length || !(n > 0)) return { save: s, done: [], paid: 0 };
  if (s === save) s = cloneSave(save);
  const nb = s.board, done = [];
  let paid = 0;
  for (const i of hits) {
    const q = byId(nb.picks[i]);
    nb.progress[i] = Math.min(q.n, nb.progress[i] + n);
    if (nb.progress[i] >= q.n) { nb.paid[i] = true; done.push(q.id); paid += QUEST_PAY[save.level === 'p3' ? 'p3' : 'p1']; }
  }
  s.coins += paid;
  return { save: s, done, paid };
}

/* the board's lines for the talk panel: a tick, a count, or the coins it pays */
export function boardLines(save, date, money) {
  const b = boardToday(save, date).board;
  return b.picks.map((id, i) => { const q = byId(id); return b.paid[i] ? `✓ ${q.text}. Done!` : `• ${q.text} (${b.progress[i]} of ${q.n}) · ${money}`; });
}
export const questText = id => (byId(id) || {}).text || '';
