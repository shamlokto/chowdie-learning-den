/* Den Island how-to help: pure rules (no DOM, no three.js). The help book's pages, the first-time "how to" cards, which
   of them are open for a save, when a card is due, and the fixed lines the speaker button reads aloud.

   A step's text is one string, or [touch, mouse] when the words differ by device ("Tap" on a tablet, "Click" on a laptop).
   An icon is a token the browser half (howto.js) draws: an emoji, 'btn:<element id>' (a copy of that button's picture),
   'block:<type>' (a block's icon), 'item:<id>' (a tool's picture), 'img:<crew>' (a crew picture) or 'dots:<colours>'.
   Every line here is fixed: nothing a child makes (a count, an answer, coins) is ever in a help line. */
import { robotStage, questOpen } from './quest.js';
import { VILLAGE, BOARD, LEARN } from './layout.js';
import { PLOT } from './state.js';
import { LIFT_FOOT } from './deep.js';
import { RUMBLE } from './rumble.js';
import { FARM } from './farm.js';
import { PIER } from './fishing.js';

const bridged = s => !!s && !!s.unlocks && Array.isArray(s.unlocks.bridge) && s.unlocks.bridge.length >= 6;
const spellsOn = s => { try { return ['robots', 'boss', 'done'].includes(robotStage(s)); } catch (e) { return false; } };
const always = () => true;
const AFTER_BRIDGE = 'Fix the bridge first.';

/* ---------- the help book: one page per activity, in the order a child meets them ---------- */
export const PAGES = [
  { id: 'walk', title: 'Walk and look', pic: ['img:hero', 'img:otter'], open: always, steps: [
    ['btn:stick', ['Push the stick to walk.', 'Walk with W A S D or the arrow keys.']],
    ['👆', ['Tap the ground to walk there.', 'Click the ground to walk there.']],
    ['👀', ['Drag to look. Pinch to zoom.', 'Drag to look. Scroll to zoom.']],
  ] },
  { id: 'blocks', title: 'Win blocks', pic: ['🔢', 'block:star', 'block:brick'], open: always, steps: [
    ['🔢', 'Walk into the right answer.'],
    ['block:star', 'A right answer wins a block.'],
    ['🎪', 'More games: the stall, the Robot Path and the river.'],
  ] },
  { id: 'build', title: 'Build on your plot', pic: ['btn:buildBtn', 'block:brick', 'block:glass'], open: always, steps: [
    ['btn:buildBtn', ['Tap the hammer.', 'Click the hammer, or press B.']],
    ['block:brick', ['Pick a block at the bottom.', 'Pick a block at the bottom, or press 1 to 5.']],
    ['👆', ['Tap your plot to put it there.', 'Click your plot to put it there.']],
    ['btn:takeBtn', ['Oops? Tap this to take a block back.', 'Oops? Click this to take a block back.']],
  ] },
  { id: 'plans', title: 'The bridge and the house', pic: ['🌉', 'btn:checkBtn'], open: always, steps: [
    ['👻', 'See-through blocks show what to build.'],
    ['block:plank', ['Pick the same block. Tap the see-through one.', 'Pick the same block. Click the see-through one.']],
    ['btn:checkBtn', 'The house button shows what you still need.'],
    ['🌉', 'Fix the bridge to reach the village.'],
  ] },
  { id: 'coins', title: 'Coins and shops', pic: ['🪙', 'img:mommy'], open: s => bridged(s) || (!!s && s.coins > 0), lockedSay: AFTER_BRIDGE, steps: [
    ['🔥', 'Sell spare blocks to Flame for coins.'],
    ['img:mommy', "Spend coins at Mommy's shop."],
    ['🪙', 'Your coins show at the top.'],
  ] },
  { id: 'spells', title: 'Spells and robots', pic: ['🤖', '✨'], open: spellsOn, lockedSay: 'Meet Baddie in the village first.', steps: [
    ['🤖', ['Tap a runaway robot.', 'Click a runaway robot.']],
    ['❓', 'Answer the question to cast a spell.'],
    ['dots:fire,ice,earth', 'Orange is English. Light blue is Chinese. Brown is Science.'],
    ['dots:bounce', 'Bumps only push. A wrong answer costs a bounce.'],
  ] },
  { id: 'rumble', title: 'Robot Rumble', pic: ['🥊', '🤖', '🏆'], open: s => { try { return questOpen(s); } catch (e) { return false; } }, lockedSay: AFTER_BRIDGE, steps: [
    ['🥊', 'Go to the ring in the south-east.'],
    ['▶️', ['Tap Start.', 'Click Start.']],
    ['🤖', ['Tap each robot and answer.', 'Click each robot and answer.']],
    ['🏆', 'Win rounds for coins and prizes.'],
  ] },
  { id: 'pick', title: 'Get a pick', pic: ['item:pick-twig', '🪨'], open: bridged, lockedSay: AFTER_BRIDGE, steps: [
    ['img:mommy', "Buy a pick at Mommy's shop."],
    ['🪨', ['Tap the big rock by the old mine.', 'Click the big rock by the old mine.']],
    ['item:pick-twig', ['Tap a rock next to you to dig.', 'Click a rock next to you to dig.']],
  ] },
  { id: 'deep', title: 'The Deep Mine', pic: ['⛰️', 'item:pick-shiny'], open: bridged, lockedSay: AFTER_BRIDGE, steps: [
    ['🚡', ['Tap the lift to go up the hill.', 'Click the lift to go up the hill.']],
    ['item:pick-twig', ['Tap a block next to you to dig.', 'Click a block next to you to dig.']],
    ['item:pick-shiny', 'Deeper rock needs a better pick.'],
    ['btn:deepUp', ['Tap the yellow Up button to go back up.', 'Click the yellow Up button to go back up.']],
  ] },
  { id: 'forge', title: 'Forge and bench', pic: ['🔥', '🔨'], open: bridged, lockedSay: AFTER_BRIDGE, steps: [
    ['🔥', 'Bring 3 ore to the forge. It makes a bar.'],
    ['🔨', 'Make picks and furniture at the bench.'],
    ['🪙', 'Sell finds and bars to Flame.'],
  ] },
  { id: 'learn', title: 'Learning places', pic: ['📖', '🏮', '🐞'], open: bridged, lockedSay: AFTER_BRIDGE, steps: [
    ['📖', 'Story Tent: English.'],
    ['🏮', 'Lantern Pond: Chinese.'],
    ['🐞', 'Bug Garden: Science.'],
    ['💬', ['Talk to the helper. Tap Play.', 'Talk to the helper. Click Play.']],
  ] },
  { id: 'farm', title: 'The farm', pic: ['🌱', '🥕'], open: bridged, lockedSay: AFTER_BRIDGE, steps: [
    ['🌱', ['Tap a soil bed. Plant a seed.', 'Click a soil bed. Plant a seed.']],
    ['💧', 'Water it, then wait.'],
    ['🥕', 'Pick it when it is ready.'],
    ['🔥', 'Sell crops to Flame.'],
  ] },
  { id: 'fish', title: 'Fishing', pic: ['🎣', '🐟'], open: bridged, lockedSay: AFTER_BRIDGE, steps: [
    ['🎣', ['Walk to the end of the pier. Tap Cast.', 'Walk to the end of the pier. Click Cast.']],
    ['🐟', ['When the float dips, tap Reel in.', 'When the float dips, click Reel in.']],
    ['🔥', 'Sell fish to Flame.'],
  ] },
  { id: 'pets', title: 'Pets and favours', pic: ['🐰', '🎁'], open: bridged, lockedSay: AFTER_BRIDGE, steps: [
    ['🥕', ['Carry its favourite crop. Tap the animal.', 'Carry its favourite crop. Click the animal.']],
    ['🐰', 'Feed it 3 times to make a pet.'],
    ['🎁', ['A friend asks for crops or fish? Tap Give.', 'A friend asks for crops or fish? Click Give.']],
    ['btn:bookBtn', 'The sticker book shows your pets and fish.'],
  ] },
  { id: 'board', title: 'Quest board', pic: ['📋', '✅'], open: bridged, lockedSay: AFTER_BRIDGE, steps: [
    ['📋', 'Find the board in the village.'],
    ['✅', 'Do the jobs on it.'],
    ['🪙', 'Each job pays coins. New jobs every day.'],
  ] },
  { id: 'portal', title: 'The Den Portal', pic: ['🚪', '📚'], open: bridged, lockedSay: AFTER_BRIDGE, steps: [
    ['🚪', 'Find the glowing door in the village.'],
    ['👆', ['Tap it to see a Den lesson.', 'Click it to see a Den lesson.']],
    ['📚', 'Let\'s go opens the lesson. Not now keeps playing.'],
  ] },
  { id: 'map', title: 'Map and guide', pic: ['btn:miniMap', '📍'], open: always, steps: [
    ['btn:miniMap', ['Tap the map to make it big.', 'Click the map to make it big, or press M.']],
    ['📍', ['Tap a place. A yellow trail shows the way.', 'Click a place. A yellow trail shows the way.']],
    ['🏠', 'Go home shows the way home.'],
  ] },
  { id: 'potions', title: 'Potions', pic: ['item:potion-zoom', 'item:potion-bouncy', 'item:potion-glow'], open: bridged, lockedSay: AFTER_BRIDGE, steps: [
    ['🫧', 'Buy potions from Fizz.'],
    ['item:potion-zoom', ['Tap a potion on the left to drink it.', 'Click a potion on the left to drink it.']],
    ['item:potion-bouncy', 'Zoom is fast. Bouncy climbs. Glow lights the dark.'],
  ] },
  // remake b: the story pages (howto.js adds the list of scenes and the gems under the steps)
  { id: 'story', title: 'Story so far', kind: 'story', pic: ['📖', 'img:otter'], open: always, steps: [
    ['📖', ['Tap a story to see it again.', 'Click a story to see it again.']],
    ['⏭️', 'Skip any time.'],
  ] },
  { id: 'chapters', title: 'Chapters', kind: 'chapters', pic: ['💎', '🗼'], open: always, steps: [
    ['💎', 'Each chapter has a Spark Gem.'],
    ['🗼', 'Four gems light the Beacon.'],
  ] },
];
export const pageById = id => PAGES.find(p => p.id === id) || null;

const pick = (t, touch) => (Array.isArray(t) ? t[touch ? 0 : 1] : t);
const isOpen = (p, save) => { try { return !!p.open(save); } catch (e) { return false; } };
/* every page for this save and device: { id, title, pic, open, lockedSay, steps: [{ icon, text }] } (a locked page has no steps) */
export function pagesFor(save, touch) {
  return PAGES.map(p => {
    const open = isOpen(p, save);
    return { id: p.id, title: p.title, kind: p.kind || null, pic: p.pic.slice(), open, lockedSay: open ? '' : !bridged(save) && p.lockedSay ? AFTER_BRIDGE : (p.lockedSay || ''),
      steps: open ? p.steps.map(([icon, t]) => ({ icon, text: pick(t, touch) })) : [] };
  });
}

/* ---------- first-time cards ---------- */
/* pointer: what the game points at while the card's job is not done ('robot' = a bouncing arrow over the nearest runaway
   robot, 'lift' = over the Deep Mine lift, '#id' = a pulse on that button). done: the event that ends the pointer. */
export const CARDS = {
  start: { icon: 'btn:stick', page: 'walk', pointer: '#howBtn', done: 'book',
    lines: [['Push the stick to walk. Drag to look.', 'Walk with W A S D. Drag to look.'], ['Tap ? for help any time.', 'Click ? for help any time.']] },
  plot: { icon: 'btn:buildBtn', page: 'build', pointer: '#buildBtn', done: 'build',
    lines: [['You have a block! Tap the hammer.', 'You have a block! Click the hammer.'], ['Then tap your plot to build.', 'Then click your plot to build.']] },
  coins: { icon: '🪙', page: 'coins', pointer: '#coins', done: 'ok',
    lines: ['You got coins!', "Spend them at Mommy's shop."] },
  robot: { icon: '🤖', page: 'spells', pointer: 'robot', done: 'robot',
    lines: [['Tap the robot to cast a spell!', 'Click the robot to cast a spell!'], 'Then answer the question.'] },
  pick: { icon: 'item:pick-twig', page: 'pick', pointer: null, done: 'ok',
    lines: ['You have a pick!', ['Tap a rock next to you to dig.', 'Click a rock next to you to dig.']] },
  deep: { icon: '⛰️', page: 'deep', pointer: 'lift', done: 'lift',
    lines: ['The Deep Mine!', ['Tap the lift to go up the hill.', 'Click the lift to go up the hill.']] },
  down: { icon: 'btn:deepUp', page: 'deep', pointer: '#deepUp', done: 'up',
    lines: ['Dig down, layer by layer.', ['Tap Up to ride back to the top.', 'Click Up to ride back to the top.']] },
  arena: { icon: '🥊', page: 'rumble', pointer: null, done: 'ok',
    lines: ['The Robot Rumble!', ['Step in the ring and tap Start.', 'Step in the ring and click Start.']] },
  farm: { icon: '🌱', page: 'farm', pointer: null, done: 'ok',
    lines: ['The farm!', ['Tap a soil bed to plant a seed.', 'Click a soil bed to plant a seed.']] },
  pier: { icon: '🎣', page: 'fish', pointer: null, done: 'ok',
    lines: ['The fishing pier!', ['Walk to the end and tap Cast.', 'Walk to the end and click Cast.']] },
  board: { icon: '📋', page: 'board', pointer: null, done: 'ok',
    lines: ['The quest board!', 'Do its jobs for coins.'] },
  learn: { icon: '📖', page: 'learn', pointer: null, done: 'ok',
    lines: ['A learning place!', ['Talk to the helper. Tap Play.', 'Talk to the helper. Click Play.']] },
};
export const CARD_IDS = Object.keys(CARDS);
/* the order cards are offered in when more than one is due at once */
export const CARD_ORDER = ['start', 'plot', 'robot', 'coins', 'pick', 'deep', 'down', 'arena', 'farm', 'pier', 'learn', 'board'];
export const cardFor = (id, touch) => { const c = CARDS[id]; return c ? { id, icon: c.icon, page: c.page, pointer: c.pointer, done: c.done, lines: c.lines.map(l => pick(l, touch)) } : null; };

export const seenCard = (save, id) => !!(save && save.howto && save.howto.seen.includes(id));
/* the save with id marked seen (a new object; the same save when it was already seen or the id is not a card or 'book') */
export function markCard(save, id) {
  if (!save || !save.howto || (!CARDS[id] && id !== 'book') || save.howto.seen.includes(id)) return save;
  return { ...save, howto: { seen: [...save.howto.seen, id] } };
}

/* where things are, for the cards that come when the hero is near */
export const NEAR = {
  plot: { x0: PLOT.x0 - 3, x1: PLOT.x0 + PLOT.w + 3, z0: PLOT.z0 - 3, z1: PLOT.z0 + PLOT.d + 3 },
  deep: { x: LIFT_FOOT.x, z: LIFT_FOOT.z + 2, r: 8 },
  arena: { x: RUMBLE.x, z: RUMBLE.z, r: RUMBLE.radius + 5 },
  farm: { x0: FARM.x0 - 2, x1: FARM.x1 + 2, z0: FARM.z0 - 2, z1: FARM.z1 + 2 },
  pier: { x: (PIER.x0 + PIER.x1 + 1) / 2, z: PIER.z0, r: 5 },
  board: { x: BOARD.x, z: BOARD.z, r: 4 },
  learn: LEARN.map(l => ({ x: l.hx, z: l.hz, r: 4 })),
  village: { x: VILLAGE.x, z: VILLAGE.z },
};
export const ROBOT_NEAR = 12;
const inBox = (b, x, z) => x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1;
const within = (c, x, z) => Math.hypot(x - c.x, z - c.z) <= c.r;
/* the cards due now, in CARD_ORDER, leaving out the seen ones. view: { save, x, z, robot (distance to the nearest runaway
   robot, or null), underground, building } */
export function dueCards(view) {
  const { save, x, z } = view || {};
  if (!save || !save.howto || !save.level || !save.hero) return [];
  const blocks = Object.values(save.counts || {}).reduce((a, n) => a + (n > 0 ? n : 0), 0);
  const due = {
    start: true,
    plot: blocks > 0 && !view.building && inBox(NEAR.plot, x, z),
    coins: save.coins > 0,
    robot: view.robot != null && view.robot <= ROBOT_NEAR && spellsOn(save),
    pick: !!(save.inventory && save.inventory.tools.some(t => /^(twig|pebble|shiny|goldpick|starpick)$/.test(t))) || (save.unlocks && save.unlocks.boulder === true),
    deep: within(NEAR.deep, x, z),
    down: !!view.underground,
    arena: within(NEAR.arena, x, z),
    farm: inBox(NEAR.farm, x, z),
    pier: within(NEAR.pier, x, z),
    board: within(NEAR.board, x, z),
    learn: NEAR.learn.some(c => within(c, x, z)),
  };
  return CARD_ORDER.filter(id => due[id] && !seenCard(save, id));
}
/* the card to show now: the first due one, or null while something else is open (a question, a talk, a shop, a scene) */
export const nextCard = (due, busy) => (busy || !due || !due.length ? null : due[0]);

/* ---------- the speaker: every fixed line, by key ---------- */
/* keys: 'page:<id>:t' / 'page:<id>:m' (touch / mouse), 'card:<id>:t' / 'card:<id>:m' */
export function helpText(key) {
  const m = /^(page|card):([a-z]+):([tm])$/.exec(String(key || ''));
  if (!m) return '';
  const touch = m[3] === 't';
  if (m[1] === 'card') { const c = cardFor(m[2], touch); return c ? c.lines.join(' ') : ''; }
  const p = pageById(m[2]);
  return p ? [p.title + '.', ...p.steps.map(([, t]) => pick(t, touch))].join(' ') : '';
}
export const helpKey = (kind, id, touch) => `${kind}:${id}:${touch ? 't' : 'm'}`;
/* every help line, both devices (for the tests: short, plain, nothing banned) */
export function allHelpLines() {
  const out = [];
  for (const p of PAGES) for (const t of [true, false]) out.push(helpText(helpKey('page', p.id, t)));
  for (const id of CARD_IDS) for (const t of [true, false]) out.push(helpText(helpKey('card', id, t)));
  return out;
}
