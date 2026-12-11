/* Den Island more-to-do M1: the learning places (pure: no DOM, no three.js). A visit is a round of ROUND_N questions from
   the child's level bank for the place's element (the spell banks: fire = English, ice = Chinese, earth = Science), shown
   in the spell panel. Right first time pays one of the place's block; a retry pays nothing. BONUS_AT or more right first
   time pays one colour block at the end. Every function returns a new save and never mutates its input. */
import { LEARN } from './layout.js';
import { award, addTool } from './state.js';
import { questOpen } from './quest.js';

export { LEARN };
export const ROUND_N = 5;
export const BONUS_AT = 4;
export const BONUS_TYPES = ['red', 'blue', 'yellow', 'white'];
export const BONUS_LAND = 2;   // more-to-do M2: a super round also pays land blocks
export const learnPlace = id => LEARN.find(l => l.id === id) || null;

export const newRound = id => (learnPlace(id) ? { id, asked: 0, right: 0, done: false } : null);
/* res is the spell panel's result: { firstRight, retryRight } or { cancelled } (a stop ends the round with no bonus) */
export function scoreAnswer(round, save, res) {
  const p = round && learnPlace(round.id);
  if (!p || round.done) return { round, save, paid: null };
  if (!res || res.cancelled) return { round: { ...round, done: true, stopped: true }, save, paid: null };
  const r = { ...round, asked: round.asked + 1, right: round.right + (res.firstRight ? 1 : 0) };
  r.done = r.asked >= ROUND_N;
  return { round: r, save: res.firstRight ? award(save, p.pays, 1) : save, paid: res.firstRight ? p.pays : null };
}
/* the round's bonus: a colour block when it ended with BONUS_AT or more right first time (never after a stop) */
export function roundBonus(round, save, rng = Math.random) {
  if (!round || !round.done || round.stopped || round.right < BONUS_AT) return { save, bonus: null };
  const type = BONUS_TYPES[Math.floor(rng() * BONUS_TYPES.length) % BONUS_TYPES.length];
  return { save: award(award(save, type, 1), 'land', BONUS_LAND), bonus: type, land: BONUS_LAND };
}

/* what the host says (text only: these lines have no clips, and never carry a live value) */
const HOST_SAY = {
  story: 'Welcome to the Story Tent! Answer English questions and win roof tiles.',
  pond: 'Welcome to Lantern Pond! Answer Chinese questions and win lanterns.',
  bugs: 'Welcome to the Bug Garden! Answer science questions and win windows.',
};
export const hostLine = id => HOST_SAY[id] || '';
export const HOST_NAMES = { kiki: 'Kiki', lily: 'Lily', mossy: 'Mossy' };

/* ---------- Immortal Dash's free first staff ---------- */
export const STAFFS = ['staff-ice', 'staff-fire', 'staff-earth'];
export const freeStaffDue = save => questOpen(save) && !save.inventory.tools.some(t => STAFFS.includes(t));
export function claimFreeStaff(save, element) {
  const id = 'staff-' + element;
  if (!STAFFS.includes(id) || !freeStaffDue(save)) return null;
  return addTool(save, id);
}
