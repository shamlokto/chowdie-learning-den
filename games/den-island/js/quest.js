/* Den Island wave 3: Baddie's quest (pure: no DOM, no three.js). The quest stage, the wave 2 adapter, and the wave 3 lines,
   word for word from docs/superpowers/specs/2026-12-08-den-island-story.md section 4. Every function returns a new save. */
import { cloneSave, KIND_IDS } from './state.js';
import { BRIDGE } from './layout.js';

/* the only place that reads wave 2's field: breakBoulder sets unlocks.boulder when the mine opens */
export const mineOpen = save => !!(save && save.unlocks && save.unlocks.boulder === true);
/* more-to-do M1: the quest no longer waits for the mine. It opens once the bridge is fixed (or, for an old save, the mine) */
export const bridgeFixed = save => !!(save && save.unlocks && Array.isArray(save.unlocks.bridge) && BRIDGE.cells.every((_, i) => save.unlocks.bridge.includes(i)));
export const questOpen = save => bridgeFixed(save) || mineOpen(save);

export const HAYWIRE_KINDS = ['frostbot', 'sparkbot', 'clunkbot', 'wobblebot'];
export function robotStage(save) {
  if (!questOpen(save)) return 'locked';
  const q = save.robotQuest || {};
  if (!q.started) return 'waiting';
  if (q.bossDone) return 'done';
  const fixed = (save.bestiary && save.bestiary.fixed) || [];
  return HAYWIRE_KINDS.every(k => fixed.includes(k)) ? 'boss' : 'robots';
}
export const startQuest = save => { const s = cloneSave(save); s.robotQuest.started = true; return s; };
export const bossDone = save => { const s = cloneSave(save); s.robotQuest.bossDone = true; return s; };
export function markSeen(save, kind) {
  const s = cloneSave(save);
  if (KIND_IDS.includes(kind) && !s.bestiary.seen.includes(kind)) s.bestiary.seen = KIND_IDS.filter(k => k === kind || s.bestiary.seen.includes(k));
  return s;
}
export function markFixed(save, robotId, kind) {
  const s = cloneSave(save);
  if (/^[a-z]+-\d+$/.test(robotId) && !s.robots.rebooted.includes(robotId)) s.robots.rebooted.push(robotId);
  if (KIND_IDS.includes(kind) && !s.bestiary.fixed.includes(kind)) s.bestiary.fixed = KIND_IDS.filter(k => k === kind || s.bestiary.fixed.includes(k));
  if (KIND_IDS.includes(kind) && !s.bestiary.seen.includes(kind)) s.bestiary.seen = KIND_IDS.filter(k => k === kind || s.bestiary.seen.includes(k));
  return s;
}
/* wave 3: the first reboot bumps Toffee's house (once) */
export const bumpDue = save => !!save.robotQuest && !save.robotQuest.bumped && save.robots.rebooted.length >= 1;
export function markBumped(save) { const s = cloneSave(save); s.robotQuest.bumped = true; return s; }
export function markSaid(save, lineId) {
  const s = cloneSave(save);
  if (typeof lineId === 'string' && !s.robotQuest.said.includes(lineId)) s.robotQuest.said.push(lineId);
  return s;
}
export const saidOnce = (save, id) => !!(save.robotQuest && save.robotQuest.said.includes(id));

/* No Minecraft words anywhere the child reads or hears (reused by every copy test). */
export const BANNED = /minecraft|creeper|zombie|skeleton|enderman|nether|redstone|diamond sword|mob\b/i;

/* who is the den-voices cast name: otter (Chowdie), baddie, daddy, owl (Immortal Dash), mommy, toffee, robot, robodaddy */
const L = (who, text) => Object.freeze({ who, text });
export const LINES = Object.freeze({
  'start.baddie': L('baddie', "Help! Our robots ran away and they won't listen to us!"),
  'start.daddy': L('daddy', 'Ho ho ho… I mean, oh dear. We built a few too many robots.'),
  'start.chowdie': L('otter', 'New quest: fix the runaway robots!'),
  'friendly.robot': L('robot', 'Beep! Free block for you!'),
  'friendly.chowdie': L('otter', "This one's friendly! It's giving us blocks!"),
  'staff.dash': L('owl', 'A staff for a clever wizard. Answer well, and the spell will be strong.'),
  'haywire.first': L('otter', "That robot has gone haywire! Let's reboot it."),
  'sword.bounce': L('otter', 'Boing! It bounced off. Maybe try a spell?'),
  'spell.first': L('otter', 'Spell time! Answer the question to cast it.'),
  'spell.reboot': L('otter', "Zap! Reboot complete! It's friendly again!"),
  'spell.fixed': L('robot', 'Beep boop… thank you! Have a block!'),
  'spell.wrong': L('otter', "Fizzle! Let's look at the hint and try again."),
  'chowdie.help': L('otter', "I'm coming! Chowdie bonk on the reset button!"),
  'knockback': L('otter', 'Oops, back to the village. Everything is still saved!'),
  'toffee.bump': L('toffee', 'A robot bumped my house! Can you fix it again?'),
  'boss.1': L('robodaddy', 'Ho-ho-BEEP! I am the REAL Baddie Daddy now!'),
  'boss.2': L('daddy', "No, I'M the real one! Look at my shiny gold cane!"),
  'boss.3': L('robodaddy', 'Mine is shinier! BEEP!'),
  'boss.4': L('baddie', 'Two daddies? This is the silliest day ever!'),
  'boss.5': Object.freeze({ who: 'otter', w: "The real one doesn't beep, Wala! Let's reboot the copycat!", m: 'Boss fight, Flamecharge! Reboot the copycat!' }),
  'boss.6': L('mommy', 'I can always tell, dear. That one beeps when it fibs!'),
  'boss.hit': L('robodaddy', 'My tin hat is spinning! BEEP BOOP!'),
  'boss.end.1': L('robodaddy', 'Beep… I would rather be a helper. May I carry your blocks?'),
  'boss.end.2': L('daddy', 'Ho ho ho! Thank you, {hero}! No more robots for me… maybe just one.'),
  'boss.end.3': L('baddie', 'Can we have cookies now?'),
  'boss.end.4': L('otter', 'We fixed the boss! Island saved! Best game ever!'),
});
export const HERO_NAMES = { wala: 'Wala', flamecharge: 'Flamecharge' };
export const SPEAKERS = { otter: 'Chowdie', baddie: 'Baddie', daddy: 'Baddie Daddy', owl: 'Immortal Dash', mommy: 'Mommy', toffee: 'Toffee', robot: 'Robot', robodaddy: 'Robo-Daddy' };
export function lineText(id, hero) {
  const l = LINES[id];
  if (!l) return '';
  const h = hero === 'flamecharge' ? 'flamecharge' : 'wala';
  const t = l.text !== undefined ? l.text : (h === 'flamecharge' ? l.m : l.w);
  return t.replace(/\{hero\}/g, HERO_NAMES[h]);
}
