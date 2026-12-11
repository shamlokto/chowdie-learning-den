// Den Island story lines: pure module, no DOM, no three.js.
// Lines are word for word from docs/superpowers/specs/2026-12-08-den-island-story.md
// (sections 1 and 2, plus the optional wave 1 foreshadowing line).
// Rule: never voice a live value the child creates (voice:false lines).

export const STORY_DEFAULT = { opened: false, seen: [] };
export const SNACK_MS = 20 * 60 * 1000;

const L = (id, who, tag, text, extra) => ({ id, who, tag, text, voice: true, ...extra });

export const LINES = [
  // Section 1: opening and closing
  L('open1', 'chowdie', 'both', "Ooh, it's loading! I've been waiting all week to play this with you!"),
  L('open2', 'chowdie', 'both', "Look, {hero} is on the island, and I'm right behind you."),
  L('open3', 'chowdie', 'W', "Let's earn blocks at the Robot Path, the Hawker Stall and the River!"),
  L('open3', 'chowdie', 'M', 'We earn blocks by solving the maths places, then we build and explore!'),
  L('open4', 'chowdie', 'both', 'First quest: fix the bridge to the village. Tap me if you get stuck!'),
  L('welcome1', 'chowdie', 'both', 'Game loaded! Your save is safe.'),
  L('welcome2', 'chowdie', 'both', "Yay, you're back! Shall we carry on?"),
  L('welcome3', 'chowdie', 'both', 'Controller ready! Where were we?'),
  L('saved', 'chowdie', 'both', 'Game saved! See you next time.'),
  L('snack', 'chowdie', 'both', 'Okay, one more level, then a snack!'),
  // Section 2: wave 1
  L('bridgeArrival', 'chowdie', 'both', 'Oh no, the bridge is broken! We need planks.'),
  L('plankPlaced', 'chowdie', 'both', 'Click! One more plank in.'),
  L('bridgeDone', 'chowdie', 'both', "New area unlocked: the village! Let's go!"),
  L('mommyNear', 'mommy', 'both', 'Hello! Come and see my shop.'),
  L('flameNear', 'flame', 'both', 'I buy blocks from the places.'),
  L('firstSale', 'flame', 'both', 'Thank you! Here are your coins.'),
  L('buyTooFew', 'mommy', 'both', 'Not enough coins yet, dear. Sell some blocks to Flame!'),
  // Live count: takes an argument, never voiced.
  L('pebbleNear', 'pebble', 'both', 'Bring me 10 stone and I will open the garden gate. You have {n}.', { voice: false }),
  L('gateOpened', 'pebble', 'both', 'The garden is open. Go and look!'),
  L('chestOpened', 'chowdie', 'both', 'A treasure chest! We found coins!'),
  L('mangoToffeeNear', 'mango-toffee', 'both', 'My house has holes! Can you fill them?'),
  L('repairDone', 'mango-toffee', 'both', 'Thank you for fixing my house!'),
  L('ghostLook', 'chowdie', 'both', "See the see-through blocks? That's our house plan!"),
  L('wrongGhostBlock', 'chowdie', 'both', "Hmm, that block doesn't go there. Try another one."),
  L('cottageDone', 'chowdie', 'W', "We built a house, Wala! Let's do a happy dance!"),
  L('cottageDone', 'chowdie', 'M', 'House complete, Flamecharge! Achievement unlocked: Home Sweet Home!'),
  L('boulderNear', 'chowdie', 'both', 'That rock is too hard. We need a pickaxe, coming soon!'),
  // Optional wave 1 foreshadowing
  L('robotGlimpse', 'chowdie', 'both', 'Was that a robot? Weird!'),
];

// Moment name -> line ids (in order). The integrator wires these.
export const MOMENTS = {
  bridgeArrival: ['bridgeArrival'],
  plankPlaced: ['plankPlaced'],
  bridgeDone: ['bridgeDone'],
  nearMommy: ['mommyNear'],
  nearFlame: ['flameNear'],
  firstSale: ['firstSale'],
  buyTooFew: ['buyTooFew'],
  nearPebble: ['pebbleNear'],
  gateOpened: ['gateOpened'],
  chestOpened: ['chestOpened'],
  nearMangoToffee: ['mangoToffeeNear'],
  repairDone: ['repairDone'],
  ghostLook: ['ghostLook'],
  wrongGhostBlock: ['wrongGhostBlock'],
  cottageDone: ['cottageDone'],
  nearBoulder: ['boulderNear'],
  robotGlimpse: ['robotGlimpse'],
};

const HERO_NAME = { wala: 'Wala', flamecharge: 'Flamecharge' };
const HERO_TAG = { wala: 'W', flamecharge: 'M' };
// Seen keys: MOMENTS keys plus 'snack'.
const KNOWN_KEYS = new Set([...Object.keys(MOMENTS), 'snack']);

// Pick the variant for this hero, fill {hero} (and {n} from arg).
// Returns { id, who, text, voice } or null for an unknown id.
export function heroLine(id, hero, arg) {
  const tag = HERO_TAG[hero] || 'W';
  const l = LINES.find(x => x.id === id && x.tag === tag) || LINES.find(x => x.id === id && x.tag === 'both');
  if (!l) return null;
  let text = l.text.replaceAll('{hero}', HERO_NAME[hero] || 'Wala');
  if (text.includes('{n}')) text = text.replaceAll('{n}', String(arg ?? 0));
  return { id: l.id, who: l.who, text, voice: l.voice };
}

export function openingLines(hero) {
  return ['open1', 'open2', 'open3', 'open4'].map(id => heroLine(id, hero));
}

const WELCOME = ['welcome1', 'welcome2', 'welcome3'];
export function welcomeBack(rand = Math.random, hero = 'wala') {
  const i = Math.min(WELCOME.length - 1, Math.floor(rand() * WELCOME.length));
  return heroLine(WELCOME[i], hero);
}

// True once play time reaches 20 minutes and the snack line hasn't been shown.
// `shown` is a boolean, or a seen array containing 'snack'.
export function snackDue(playMs, shown) {
  const already = Array.isArray(shown) ? shown.includes('snack') : !!shown;
  return !already && playMs >= SNACK_MS;
}
// The snack line once per day: due at 20 minutes of play unless story.snackDay is already `day` (YYYY-MM-DD).
export function snackDueOn(playMs, story, day) {
  return playMs >= SNACK_MS && !(story && story.snackDay === day);
}
export function markSnack(save, day) {
  const s = (save && save.story) || STORY_DEFAULT;
  return { ...save, story: { ...s, seen: (s.seen || []).slice(), snackDay: day } };
}

// save.story = { opened, seen: [moment keys, 'snack'] }
export function firstTime(save, key) {
  const s = save && save.story;
  if (key === 'opened') return !(s && s.opened);
  return !(s && Array.isArray(s.seen) && s.seen.includes(key));
}

// Returns a new save with `key` marked seen (does not mutate).
export function markSeen(save, key) {
  const s = (save && save.story) || STORY_DEFAULT;
  const seen = Array.isArray(s.seen) ? s.seen.slice() : [];
  if (key !== 'opened' && !seen.includes(key)) seen.push(key);
  return { ...save, story: { opened: key === 'opened' ? true : !!s.opened, seen, ...(s.snackDay ? { snackDay: s.snackDay } : {}) } };
}

// Keep only known seen keys (MOMENTS keys and 'snack'), de-duplicated.
export function salvageStory(x) {
  const out = { opened: false, seen: [] };
  if (!x || typeof x !== 'object') return out;
  out.opened = !!x.opened;
  if (typeof x.snackDay === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(x.snackDay)) out.snackDay = x.snackDay;
  if (Array.isArray(x.seen)) {
    for (const id of x.seen) {
      if (typeof id === 'string' && KNOWN_KEYS.has(id) && !out.seen.includes(id)) out.seen.push(id);
    }
  }
  return out;
}

/* ---------- wiring helpers (the game calls these) ---------- */
// The first line of a moment, once per save: { line, save } with the key marked seen, or null.
export function momentLine(save, key, arg) {
  if (!MOMENTS[key] || !firstTime(save, key)) return null;
  const line = heroLine(MOMENTS[key][0], save.hero, arg);
  return line ? { line, save: markSeen(save, key) } : null;
}

// What Chowdie says when the game starts: the 4-line opening once per save, then a welcome back.
export function startLines(save, rand = Math.random) {
  if (firstTime(save, 'opened')) return { kind: 'opening', lines: openingLines(save.hero), save: markSeen(save, 'opened') };
  return { kind: 'welcome', lines: [welcomeBack(rand, save.hero)], save };
}
