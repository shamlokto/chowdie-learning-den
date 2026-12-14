/* Den Island big fights: the Robot Rumble rules (pure: no DOM, no three.js). Rounds of haywire robots, a boss every fifth
   round, rewards, spell stars and levels, the streak and the Mega Spell, the hero's bounces in the arena (pillow armour and
   the shield). Robots are rebooted, never destroyed. Every function returns new objects. */
import { STUN_S, BOUNCES, BARS, ELEMENT_COLOR } from './fight.js';
import { cloneSave, addCoins, award, KIND_IDS } from './state.js';

export const ELEMENTS = ['ice', 'fire', 'earth'];
export const EL_NAME = { ice: 'Ice', fire: 'Fire', earth: 'Earth' };
/* the arena: a sand ring in the south-east (map region x 90..110, z 82..100). r: the ring robots stay in; radius: the place. */
export const RUMBLE = { x: 100.5, z: 90.5, r: 6.5, ring: 8, radius: 11, castR: 9, megaR: 9, cx: 100, cz: 90 };

/* the "Robot Rumble opened" toast: never on top of the story. It waits until the bridge is fixed (open), nothing is on
   screen (no scene, chapter card, storybook, toast or pause: busy), and then the hero either walks near the Rumble
   (dist from its gate, TOLD_NEAR) or has had TOLD_CALM_S calm seconds (calm resets whenever something is busy). */
export const TOLD_CALM_S = 20, TOLD_NEAR = 34, TOLD_GATE = { x: 112, z: 86 };
export function rumbleToldDue({ told, open, busy, calm, dist }) {
  return !told && !!open && !busy && (dist <= TOLD_NEAR || calm >= TOLD_CALM_S);
}
/* one step of the calm clock: dt seconds pass; it only counts once the bridge is open and nothing is busy */
export const toldCalm = (calm, dt, { open, busy }) => (open && !busy ? calm + Math.max(0, Math.min(1, dt)) : 0);

/* ---------- spell stars and levels ---------- */
export const LEVEL_STARS = [0, 10, 25, 50, 90];
export const LEVEL_TITLES = ['Sparkler', 'Apprentice', 'Spellcaster', 'Wizard', 'Grand Wizard'];
export const spellLevel = stars => LEVEL_STARS.filter(s => (stars || 0) >= s).length;
export const levelTitle = (el, lvl) => `${EL_NAME[el] || ''} ${LEVEL_TITLES[Math.max(1, Math.min(5, lvl)) - 1]}`.trim();
export const starsToNext = stars => { const n = LEVEL_STARS.find(s => s > (stars || 0)); return n === undefined ? null : n - (stars || 0); };
/* what a level does: bars a zap takes, a stun on the target, a stun round it, a splash bar on one robot near it; size: the bolt */
export function power(lvl) {
  const l = Math.max(1, Math.min(5, lvl || 1));
  return { level: l, bars: l >= 5 ? 2 : 1, stunTarget: l >= 2, stunR: l >= 3 ? 3 : 0, splash: l >= 4 ? 1 : 0, size: 0.14 + 0.06 * l };
}
/* one right-first-time answer in a fight gives a star of that element. Returns { save, level, up } (up: a new level reached). */
export function addStar(save, el) {
  if (!ELEMENTS.includes(el)) return { save, level: 0, up: false };
  const s = cloneSave(save), before = spellLevel(s.battle.stars[el]);
  s.battle.stars[el] += 1;
  const level = spellLevel(s.battle.stars[el]);
  return { save: s, level, up: level > before };
}

/* ---------- the streak: MEGA_AT right first time in a row charges the Mega Spell (it waits until it is used) ---------- */
export const MEGA_AT = 3;
export const freshStreak = () => ({ n: 0, mega: false });
export function streakStep(st, outcome) {
  if (outcome === 'zap') { const n = Math.min(MEGA_AT, st.n + 1); return { n, mega: st.mega || n >= MEGA_AT, charged: !st.mega && n >= MEGA_AT }; }
  return { n: st.mega ? MEGA_AT : 0, mega: st.mega, charged: false };
}
export const useMega = () => freshStreak();

/* ---------- the hero's bounces in the arena: fresh every round ---------- */
export const PILLOW_BONUS = 1;
export function freshGuard(tools = []) {
  const max = BOUNCES + (tools.includes('gear-pillow') ? PILLOW_BONUS : 0);
  return { left: max, max, shield: tools.includes('gear-shield') };
}
/* n bounces: the shield (if it is still up this round) catches the first one */
export function takeBounce(g, n) {
  if (!(n > 0)) return { guard: { ...g }, caught: false };
  let caught = false;
  if (g.shield) { n -= 1; caught = true; }
  return { guard: { ...g, shield: g.shield && !caught, left: Math.max(0, g.left - n) }, caught };
}

/* ---------- robots: kinds, bosses, round plans ---------- */
export const RUMBLE_KINDS = ['foambot', 'splitbot', 'bitbot', 'peekabot', 'mixbot', 'chonkbot'];
const FIXED_WEAK = { frostbot: 'fire', sparkbot: 'ice', clunkbot: 'earth' };
const HOME_WEAK = { foambot: 'fire', splitbot: 'ice', bitbot: 'ice', peekabot: 'earth', chonkbot: 'earth' };
export const BOT_BARS = { chonkbot: 4, bitbot: 1 };
export const BOT_SCALE = { chonkbot: 1.45, bitbot: 0.62 };
export const BOSSES = {
  snowglobe: { name: 'Snowglobe', element: 'ice', bars: 6, trick: 'snowmen', subject: 'Chinese',
    hi: 'Brrr-BEEP! My snow is too cosy to melt!', tip: 'Ice spells. He makes little snow bots!', bye: 'Beep… that was fun. Thank you!' },
  inkblot: { name: 'Captain Inkblot', element: 'fire', bars: 6, trick: 'umbrella', subject: 'English',
    hi: 'Ahoy-BEEP! My ink umbrella stops wobbly spells!', tip: 'Fire spells. Only spells right the first time get through.', bye: 'Thank you! My ink is all tidy now.' },
  magnet: { name: 'Professor Magnet', element: 'earth', bars: 6, trick: 'magnet', subject: 'Science',
    hi: 'BEEP! Everything sticks to me. Even you!', tip: 'Earth spells. Keep walking away from his magnet!', bye: 'Thank you! I will only pick up paper clips now.' },
  robodaddy2: { name: 'Robo-Daddy', element: null, bars: 3, trick: 'phases',
    hi: 'Ho-ho-BEEP! I am back, and I am still the REAL one!', tip: 'Look at his hat band. He calls a helper each time.', bye: 'Beep… fine, fine. I will carry blocks again. Thank you!' },
  chonkking: { name: 'Chonk King', element: null, bars: 5, trick: null,
    hi: 'BEEP. I am big. I am round. I am haywire.', tip: 'Lots of bars. Keep casting!', bye: 'Whirr… I feel much better. Thank you!' },
};
export const BOSS_ORDER = ['snowglobe', 'inkblot', 'magnet', 'robodaddy2'];
export const isBossRound = n => n > 0 && n % 5 === 0;
/* round 5, 10, 15: the three subject bosses; 20: the Robo-Daddy rematch; then they come round again with one more bar each
   time, the Chonk King between. A subject boss needs its own staff: without it the Chonk King comes instead. */
export function bossFor(n, owned) {
  const k = n / 5, cyc = ['chonkking', ...BOSS_ORDER];
  const id = k <= 4 ? BOSS_ORDER[k - 1] : cyc[(k - 5) % cyc.length];
  const extra = k <= 4 ? 0 : 1 + Math.floor((k - 5) / cyc.length);
  const el = BOSSES[id].element;
  if (el && !owned.includes(el)) return { id: 'chonkking', wanted: id, extra };
  return { id, wanted: null, extra };
}
export const robotCount = n => (n <= 2 ? 1 : n <= 4 ? 2 : n <= 9 ? 3 : n <= 14 ? 4 : 5);
/* a kind joins the rounds at this round (the first round it can come, it does) */
export const KIND_FROM = { frostbot: 1, sparkbot: 1, clunkbot: 1, wobblebot: 1, foambot: 2, peekabot: 3, splitbot: 4, mixbot: 6, chonkbot: 7 };
const pick = (list, rng) => list[Math.floor(rng() * list.length) % list.length];
export function canFight(kind, owned) {
  if (!owned.length) return false;
  if (FIXED_WEAK[kind]) return owned.includes(FIXED_WEAK[kind]);
  if (kind === 'mixbot') return owned.length >= 2;
  return true;
}
/* one robot's spec: its weakness from the staffs the child owns */
export function makeBot(kind, owned, rng = Math.random) {
  const own = ELEMENTS.filter(e => owned.includes(e));
  const b = { kind, bars: BOT_BARS[kind] || BARS, scale: BOT_SCALE[kind] || 1, weak: [], seq: null, boss: null, trick: null };
  if (FIXED_WEAK[kind]) b.weak = [FIXED_WEAK[kind]];
  else if (kind === 'wobblebot') b.weak = own.slice();
  else if (kind === 'mixbot') { const a = pick(own, rng), c = pick(own.filter(e => e !== a), rng); b.seq = [a, c]; b.weak = [a]; }
  else b.weak = [own.includes(HOME_WEAK[kind]) ? HOME_WEAK[kind] : pick(own, rng)];
  b.max = b.bars;
  return b;
}
export function makeBoss(id, owned, extra = 0, rng = Math.random) {
  const B = BOSSES[id], own = ELEMENTS.filter(e => owned.includes(e));
  const b = { kind: id === 'chonkking' ? 'chonkbot' : id, boss: id, trick: B.trick, bars: B.bars + extra, scale: id === 'robodaddy2' ? 1.3 : 2.1, seq: null };
  if (id === 'robodaddy2') { b.phases = ['fire', 'ice', 'earth'].filter(e => own.includes(e)); b.phase = 0; b.weak = [b.phases[0]]; }
  else b.weak = [B.element || pick(own, rng)];
  b.max = b.bars;
  return b;
}
/* a round: { n, boss (id or null), wanted, bots: [spec] } */
export function roundPlan(n, owned, rng = Math.random) {
  const own = ELEMENTS.filter(e => owned.includes(e));
  if (!own.length) return { n, boss: null, wanted: null, bots: [] };
  const pool = Object.keys(KIND_FROM).filter(k => KIND_FROM[k] <= n && canFight(k, own));
  if (isBossRound(n)) {
    const f = bossFor(n, own), helpers = Math.min(2, Math.floor((n - 5) / 10));
    const bots = [makeBoss(f.id, own, f.extra, rng)];
    for (let i = 0; i < helpers; i++) bots.push(makeBot(pick(pool.filter(k => k !== 'chonkbot'), rng), own, rng));
    return { n, boss: f.id, wanted: f.wanted, bots };
  }
  const kinds = [];
  const fresh = pool.find(k => KIND_FROM[k] === n);
  if (fresh) kinds.push(fresh);
  while (kinds.length < robotCount(n)) {
    const k = pick(pool, rng);
    if (k === 'chonkbot' && kinds.includes('chonkbot')) continue;
    kinds.push(k);
  }
  return { n, boss: null, wanted: null, bots: kinds.map(k => makeBot(k, own, rng)) };
}
/* what a robot is weak to right now: a Mixbot wants its two spells in order, Robo-Daddy one element per phase */
export function weakNow(b) {
  if (b.seq) return [b.seq[Math.max(0, Math.min(b.seq.length - 1, b.max - b.bars))]];
  if (b.phases) return [b.phases[b.phase]];
  return b.weak;
}
export const badgeHex = b => { const w = weakNow(b); return w.length === 1 ? ELEMENT_COLOR[w[0]] : 0xffd84a; };

/* One cast at a robot. Right first time (zap): bars off by the level's power (a Mixbot and a phase take one at a time);
   wrong then right (stun): one bounce and a stun (Captain Inkblot's umbrella stops the stun); both wrong (miss): two bounces
   and a bar winds back. Another element bounces off at no cost. phaseDone: Robo-Daddy moved to his next phase. */
export function castOnBot(bot, el, outcome, pw = power(1)) {
  const b = { ...bot };
  if (!weakNow(b).includes(el)) return { bot: b, bounce: 0, hit: 0, rebooted: false, bounced: true, phaseDone: false };
  let bounce = 0, hit = 0, phaseDone = false;
  if (outcome === 'zap') {
    hit = Math.min(b.bars, b.seq ? 1 : pw.bars); b.bars -= hit;
    if (pw.stunTarget) b.stunned = STUN_S;
  } else if (outcome === 'stun') { bounce = 1; if (b.trick !== 'umbrella') b.stunned = STUN_S; }
  else { b.bars = Math.min(b.max, b.bars + 1); bounce = 2; }
  if (b.phases && b.bars <= 0 && b.phase < b.phases.length - 1) { b.phase += 1; b.bars = b.max; phaseDone = true; }
  return { bot: b, bounce, hit, rebooted: b.bars <= 0, bounced: false, phaseDone };
}
/* the Mega Spell: one bar off, whatever the robot is weak to (Robo-Daddy: off his current phase) */
export function megaHit(bot) {
  const b = { ...bot, bars: Math.max(0, bot.bars - 1), stunned: STUN_S };
  let phaseDone = false;
  if (b.phases && b.bars <= 0 && b.phase < b.phases.length - 1) { b.phase += 1; b.bars = b.max; phaseDone = true; }
  return { bot: b, rebooted: b.bars <= 0, phaseDone };
}
/* Snowglobe's trick: a snow bot pops out each time he drops to an even number of bars (not at 0) */
export const snowmanDue = (before, after) => after > 0 && after < before && after % 2 === 0;

/* ---------- rewards ---------- */
export const RARE = ['sunstone', 'moongem', 'star'];
export const trophyOf = n => (isBossRound(n) ? 'round-' + n : null);
/* coins in cents: P1 whole dollars or under $1; P3 any $x.yz */
export function roundReward(n, level, trophies = []) {
  const p3 = level === 'p3', boss = isBossRound(n), k = n / 5;
  const cents = boss ? (p3 ? 125 : 100) * Math.min(5, k) : (p3 ? Math.min(195, 15 + 10 * n) : Math.min(90, 10 + 10 * Math.ceil(n / 2)));
  const trophy = trophyOf(n), first = !!trophy && !trophies.includes(trophy);
  const blocks = boss ? [{ type: RARE[(k - 1) % RARE.length], n: first ? 3 : 1 }] : [];
  return { cents, blocks, trophy: first ? trophy : null };
}
/* a cleared round into the save: coins, blocks, the trophy, the best round. Returns { save, reward, newBest } */
export function winRound(save, n) {
  const reward = roundReward(n, save.level, save.battle.trophies);
  let s = addCoins(save, reward.cents);
  for (const b of reward.blocks) s = award(s, b.type, b.n);
  s = cloneSave(s);
  if (reward.trophy && !s.battle.trophies.includes(reward.trophy)) s.battle.trophies.push(reward.trophy);
  const newBest = n > s.battle.best;
  if (newBest) s.battle.best = n;
  return { save: s, reward, newBest };
}
/* a run starts at round 1, or just after the last boss round cleared */
export const startRound = best => Math.floor(Math.max(0, best || 0) / 5) * 5 + 1;
/* the bestiary (new kinds only: the four quest kinds stay the quest's, so the arena never moves Baddie's quest on) */
export function noteKind(save, kind, fixed) {
  if (!RUMBLE_KINDS.includes(kind) || !KIND_IDS.includes(kind)) return save;
  const s = cloneSave(save);
  for (const k of fixed ? ['seen', 'fixed'] : ['seen']) if (!s.bestiary[k].includes(kind)) s.bestiary[k] = KIND_IDS.filter(x => x === kind || s.bestiary[k].includes(x));
  return s;
}
export const MEET = {
  foambot: 'A Foambot! It throws foam balls. Just foam!',
  peekabot: 'A Peekabot! Cast when it peeks out of its box.',
  splitbot: 'A Splitbot! Reboot it and it splits into two Bitbots.',
  mixbot: 'A Mixbot! It needs two different spells. Watch its badge.',
  chonkbot: 'A Chonkbot! Big, slow, and lots of bars.',
};
export const THANKS = ['Beep! Thank you!', 'Boop! I feel much better.', 'Thanks! No more haywire!', 'Whirr… thank you!'];

/* ---------- tuning: a whole run, simulated (the tests use it so that guessing loses and a child who is mostly right wins) ----------
   One cast at a time at the robot with the fewest bars; a guesser gets 1/options first time and 1/(options - 1) on the retry. */
export function simulateRun({ rounds = 5, pRight, options = 3, guess = false, tools = [], rng = Math.random, from = 1 }) {
  const own = ['ice', 'fire', 'earth'];
  const p1 = guess ? 1 / options : pRight, p2 = guess ? 1 / (options - 1) : pRight;
  let cleared = 0, streak = freshStreak();
  for (let n = from; n < from + rounds; n++) {
    let bots = roundPlan(n, own, rng).bots.map(b => ({ ...b })), g = freshGuard(tools), guard = 0;
    while (bots.length && g.left > 0 && guard++ < 500) {
      if (streak.mega) { bots = bots.map(b => megaHit(b).bot).filter(b => b.bars > 0); streak = useMega(); continue; }
      bots.sort((a, b) => a.bars - b.bars);
      const b = bots[0], first = rng() < p1, retry = !first && rng() < p2;
      const outcome = first ? 'zap' : retry ? 'stun' : 'miss';
      streak = streakStep(streak, outcome);
      const r = castOnBot(b, weakNow(b)[0], outcome);
      g = takeBounce(g, r.bounce).guard;
      if (r.rebooted) { bots.shift(); if (b.kind === 'splitbot' && !b.boss) bots.push(makeBot('bitbot', own, rng), makeBot('bitbot', own, rng)); }
      else bots[0] = r.bot;
      if ((b.trick === 'snowmen' && snowmanDue(b.bars, r.bot.bars)) || r.phaseDone) bots.push(makeBot('bitbot', own, rng));
    }
    if (bots.length) return cleared;
    cleared++;
  }
  return cleared;
}
