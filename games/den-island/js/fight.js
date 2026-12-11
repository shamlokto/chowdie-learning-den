/* Den Island wave 3: the fight rules (pure: no DOM, no three.js). Robots are rebooted, never destroyed: a "bar" is how far
   a haywire robot is from its reboot, and a "bounce" is the hero being bumped (three and the hero goes back to the village).
   Every function returns new objects. */
import { KIND_IDS } from './state.js';

export const ELEMENT_COLOR = { ice: 0x6cc8ff, fire: 0xff8a30, earth: 0xa8743a, sword: 0xd8dde3 };
export const FRIENDLY_COLOR = 0x5fd35f;
export const KINDS = {
  tidybot: { haywire: false, gift: 'stone' },
  beepbeep: { haywire: false, gift: 'plank' },
  frostbot: { haywire: true, weak: ['fire'], gift: 'brick' },
  sparkbot: { haywire: true, weak: ['ice'], gift: 'stone' },
  clunkbot: { haywire: true, weak: ['earth'], gift: 'plank' },
  wobblebot: { haywire: true, weak: ['sword', 'ice', 'fire', 'earth'], gift: 'brick' },
  robodaddy: { haywire: true, boss: true },
  /* big fights: the Robot Rumble's own kinds (rumble.js gives each its weak element from the staffs the child owns) */
  foambot: { haywire: true, weak: ['fire'], gift: 'stone', rumble: true },
  splitbot: { haywire: true, weak: ['ice'], gift: 'brick', rumble: true },
  bitbot: { haywire: true, weak: ['ice'], gift: 'stone', rumble: true },
  peekabot: { haywire: true, weak: ['earth'], gift: 'plank', rumble: true },
  mixbot: { haywire: true, weak: ['fire', 'ice'], gift: 'brick', rumble: true },
  chonkbot: { haywire: true, weak: ['earth'], gift: 'stone', rumble: true },
};
export const KIND_NAMES = { tidybot: 'Tidybot', beepbeep: 'Beep-Beep', frostbot: 'Frostbot', sparkbot: 'Sparkbot', clunkbot: 'Clunkbot', wobblebot: 'Wobblebot', robodaddy: 'Robo-Daddy',
  foambot: 'Foambot', splitbot: 'Splitbot', bitbot: 'Bitbot', peekabot: 'Peekabot', mixbot: 'Mixbot', chonkbot: 'Chonkbot' };
if (!KIND_IDS.every(k => KINDS[k])) throw new Error('fight.js: a kind is missing');
export const badgeColor = kind => (KINDS[kind] && KINDS[kind].weak ? ELEMENT_COLOR[KINDS[kind].weak[0]] : FRIENDLY_COLOR);

export const TOOLS = [
  { id: 'sword-foam', type: 'sword', bonks: 3 },
  { id: 'sword-bamboo', type: 'sword', bonks: 2 },
  { id: 'sword-star', type: 'sword', bonks: 1 },
  { id: 'staff-ice', type: 'staff', element: 'ice' },
  { id: 'staff-fire', type: 'staff', element: 'fire' },
  { id: 'staff-earth', type: 'staff', element: 'earth' },
  { id: 'gear-pillow', type: 'gear' },   // big fights: one more bounce each Robot Rumble round
  { id: 'gear-shield', type: 'gear' },   // big fights: catches one bump each round
];
export const TOOL_NAMES = { 'sword-foam': 'Foam Sword', 'sword-bamboo': 'Bamboo Sword', 'sword-star': 'Star Sword', 'staff-ice': 'Ice Staff', 'staff-fire': 'Fire Staff', 'staff-earth': 'Earth Staff',
  'gear-pillow': 'Pillow Armour', 'gear-shield': 'Pot-Lid Shield' };
export const toolOf = id => TOOLS.find(t => t.id === id) || null;
/* the owned sword with the fewest bonks; tools is a list of ids (or tools) */
export function bestSword(tools) {
  const own = (tools || []).map(t => (typeof t === 'string' ? toolOf(t) : t)).filter(t => t && t.type === 'sword');
  return own.length ? own.reduce((a, b) => (b.bonks < a.bonks ? b : a)) : null;
}

/* Tuned so guessing loses: with BARS 2 and BOUNCES 3 a guesser reboots a robot 27% of the time with 3 options and 15%
   with 4; a child right 85% of the time wins 97% with 3 or 4 options. See fight.test.mjs. */
export const BARS = 2;
export const BOUNCES = 3;
export const BOSS_PHASES = ['fire', 'ice', 'earth'];
export const BOSS_BARS = 2;
export const STUN_S = 4;
export const HELP_COOLDOWN = 20;
export const REFILL_S = 8;
export const OPTIONS = { p1: 3, p3: 4 };
export const CONTACT = { r: 1.1, push: 2.5, cooldown: 1.5 };
export const HAYWIRE_MOVE = { wander: 1.2, approach: 1.6, sense: 6, leash: 7 };

/* right first time: zap. Wrong, then right: stun. Both wrong: miss. */
export const castOutcome = (firstRight, retryRight) => (firstRight ? 'zap' : retryRight ? 'stun' : 'miss');
const weakTo = (kind, el) => !!(KINDS[kind] && KINDS[kind].weak && KINDS[kind].weak.includes(el));

export function applyCast(robot, element, outcome) {
  const r = { ...robot };
  if (!weakTo(r.kind, element)) return { robot: r, bounce: 0, rebooted: false, bounced: true };
  let bounce = 0;
  if (outcome === 'zap') r.bars = Math.max(0, r.bars - 1);
  else if (outcome === 'stun') { r.stunned = STUN_S; bounce = 1; }
  else { r.bars = Math.min(BARS, r.bars + 1); bounce = 2; }
  return { robot: r, bounce, rebooted: r.bars <= 0, bounced: false };
}
export function applyBonk(robot, sword) {
  const r = { ...robot };
  if (!sword || !weakTo(r.kind, 'sword')) return { robot: r, bounced: true, rebooted: false };
  r.bonks = (r.bonks || 0) + 1;
  return { robot: r, bounced: false, rebooted: r.bonks >= sword.bonks };
}
/* Chowdie's bonk: a stun, and one bonk on a Wobblebot's reset button. It never reboots a spell robot on its own. */
export function chowdieHelp(robot) {
  const r = { ...robot, stunned: STUN_S };
  if (r.kind === 'wobblebot') r.bonks = (r.bonks || 0) + 1;
  return r;
}

/* the hero's bounces: { left, lastHit } */
export const freshBounces = () => ({ left: BOUNCES, lastHit: -Infinity });
export const bounce = (state, now, n = 1) => ({ left: Math.max(0, state.left - n), lastHit: now });
export const knockedOut = state => state.left === 0;
/* one bounce back every REFILL_S, once REFILL_S has passed since the last hit and no haywire robot is within 8 */
export function refill(state, now, haywireNear) {
  if (haywireNear || state.left >= BOUNCES || now - state.lastHit < REFILL_S) return state;
  return { left: state.left + 1, lastHit: now - 0.0001 };   // the next one waits another REFILL_S
}

/* The boss: three phases, one element each. Another element bounces at no cost. */
export function bossStep(state, element, outcome) {
  const s = { ...state };
  if (element !== BOSS_PHASES[s.phase]) return { state: s, bounce: 0, phaseDone: false, done: false, bounced: true };
  const r = applyCast({ kind: 'wobblebot', bars: s.bars }, element, outcome);   // the same bar rules as a robot
  s.bars = Math.min(BOSS_BARS, r.robot.bars);
  if (s.bars > 0) return { state: s, bounce: r.bounce, phaseDone: false, done: false, bounced: false };
  if (s.phase >= BOSS_PHASES.length - 1) return { state: { phase: s.phase, bars: 0 }, bounce: r.bounce, phaseDone: true, done: true, bounced: false };
  return { state: { phase: s.phase + 1, bars: BOSS_BARS }, bounce: r.bounce, phaseDone: true, done: false, bounced: false };
}

/* the exact chance of rebooting a robot (bars to 0) before the bounces run out. A guesser: pRight = 1 / options for the
   first answer, 1 / (options - 1) for the retry (one option greyed out). A child: pRight both times. */
export function winChance({ bars = BARS, bounces = BOUNCES, options = 3, pRight, guess = false }) {
  const g = guess || Math.abs(pRight - 1 / options) < 1e-9;
  const p1 = pRight, p2 = g ? 1 / (options - 1) : pRight;
  const zap = p1, stun = (1 - p1) * p2, miss = (1 - p1) * (1 - p2);
  const memo = new Map();
  /* stun is a self-loop on bars: solve it by recursion on bounces, which always fall */
  const W = (b, left) => {
    if (b <= 0) return 1;
    if (left <= 0) return 0;
    const k = b + ',' + left;
    if (memo.has(k)) return memo.get(k);
    const v = zap * W(b - 1, left) + stun * W(b, left - 1) + miss * W(Math.min(bars, b + 1), left - 2);
    memo.set(k, v); return v;
  };
  return W(bars, bounces);
}

/* Simple spells (owner: "the staff is too complicated"): no staff to pick. A tap on a haywire robot casts the spell it
   needs. A Wobblebot takes any spell, so it takes turns through the three subjects. */
export function spellFor(kind, turn = 0) {
  const w = KINDS[kind] && KINDS[kind].weak ? KINDS[kind].weak.filter(e => e !== 'sword') : [];
  return w.length ? w[((turn % w.length) + w.length) % w.length] : null;
}
/* where to stop when walking up to cast: `d` away from the target, on the hero's side (never into the robot) */
export function standOff(from, to, d) {
  const dx = from.x - to.x, dz = from.z - to.z, len = Math.hypot(dx, dz);
  if (len <= d) return { x: from.x, z: from.z };
  return { x: to.x + dx / len * d, z: to.z + dz / len * d };
}

/* remake (Stream D): a cast on a field robot that carries its own weakness list and bar count (robots by chapter: a
   chapter 1 robot takes any spell and needs one zap; a Chonkbot needs one more). The same rules as applyCast. */
export function applyCastOn(robot, element, outcome) {
  const r = { ...robot }, weak = Array.isArray(r.weak) && r.weak.length ? r.weak : (KINDS[r.kind] && KINDS[r.kind].weak) || [];
  if (!weak.includes(element)) return { robot: r, bounce: 0, rebooted: false, bounced: true };
  const max = r.max || BARS;
  let bounce = 0;
  if (outcome === 'zap') r.bars = Math.max(0, r.bars - 1);
  else if (outcome === 'stun') { r.stunned = STUN_S; bounce = 1; }
  else { r.bars = Math.min(max, r.bars + 1); bounce = 2; }
  return { robot: r, bounce, rebooted: r.bars <= 0, bounced: false };
}
