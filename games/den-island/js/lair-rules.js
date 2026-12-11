/* Den Island remake (Stream D): robots by chapter, the Big Bot lairs and the finale (pure: no DOM, no three.js).
   A region's robots appear when its chapter opens and stay (as friends once rebooted) for free play. Its lair opens once
   the chapter's reboots are done (any of the region's robots, so the child chooses); a Big Bot bout there wins the gem.
   With all four gems the finale waits at Beacon Top. Robots are rebooted, never destroyed. */
import { ROBOT_ZONES, ROBOT_SPAWNS } from './layout.js';
import { KINDS } from './fight.js';
import { canFight, ELEMENTS } from './rumble.js';
import { LAIRS } from './regions.js';
import { chapterOf } from './saga.js';

export const REGION_CHAPTER = { meadows: 1, gear: 2, frost: 3, ink: 4, beacon: 5 };
export const NEED = { meadows: 3, gear: 4, frost: 4, ink: 5 };
export const STORY_REGIONS = ['meadows', 'gear', 'frost', 'ink'];
export const BOSS_OF = { meadows: 'chonkking', gear: 'magnet', frost: 'snowglobe', ink: 'inkblot', beacon: 'robodaddy' };
export const GEM_OF = { meadows: 'leaf', gear: 'gear', frost: 'snow', ink: 'ink' };
/* the two helper robots that come first in each lair bout (the region's own kinds) */
export const LAIR_HELPERS = { meadows: ['wobblebot', 'bitbot'], gear: ['clunkbot', 'peekabot'], frost: ['sparkbot', 'bitbot'], ink: ['frostbot', 'foambot'] };
/* the gentle ramp: bars per chapter (a Bitbot always 1, a Chonkbot one more) */
export const CHAPTER_BARS = { 1: 1, 2: 2, 3: 2, 4: 2 };

export const lairList = () => (Array.isArray(LAIRS) ? LAIRS : Object.values(LAIRS));
export const lairOf = region => lairList().find(l => (l.region || l.id) === region) || null;
export const zoneRegion = zoneId => { const z = ROBOT_ZONES.find(q => q.id === zoneId); return z ? z.region : null; };
/* the region of a robot id (`meadows-11`), or null for an old wave 3 id (`frost-1` was the east zone's Frostbot) */
export const robotRegion = id => { const s = ROBOT_SPAWNS.find(r => r.id === id); return s ? zoneRegion(s.zone) : null; };

const sagaOf = save => (save && save.saga) || { ch: chapterOf(save), gems: [], beaten: [], reboots: {} };
export const chapter = save => chapterOf(save);
/* a region's robots show once its chapter has opened (chapter 1 opens when the bridge is fixed) */
export const regionShown = (save, region) => REGION_CHAPTER[region] != null && chapter(save) >= REGION_CHAPTER[region];
export const rebootsIn = (save, region) => (sagaOf(save).reboots || {})[region] || 0;
export const bossBeaten = (save, region) => (sagaOf(save).beaten || []).includes(BOSS_OF[region]);
/* the lair is open: the chapter's reboots are done, or the chapter is over (a re-fight) */
export function lairOpen(save, region) {
  const ch = REGION_CHAPTER[region];
  if (!ch || ch > 4) return false;
  if (bossBeaten(save, region) || chapter(save) > ch) return true;
  return chapter(save) === ch && rebootsIn(save, region) >= NEED[region];
}
/* did this reboot just open the lair? (the count went from need - 1 to need in the current chapter) */
export const justOpened = (before, after, region) => !lairOpen(before, region) && lairOpen(after, region);
/* a robot in a region whose chapter is not the current one: "Let's finish our chapter first!" (only for later regions) */
export const regionAhead = (save, region) => REGION_CHAPTER[region] > chapter(save);
const gems = save => (sagaOf(save).gems || []).length;
export const finaleDone = save => chapter(save) >= 5 || !!(save && save.robotQuest && save.robotQuest.bossDone);
export const finaleReady = save => !finaleDone(save) && (gems(save) >= 4 || bossBeaten(save, 'ink'));
/* boss.js stage: 'boss' while the finale waits, 'done' after, else 'none' */
export const finaleStage = save => (finaleDone(save) ? 'done' : finaleReady(save) ? 'boss' : 'none');

/* a field robot from its spawn: bars by chapter, a weakness list it can always be rebooted with (simple spells: every
   child has all three spells), and its scale */
export function fieldRobot(spawn, owned = ELEMENTS) {
  const region = zoneRegion(spawn.zone), ch = REGION_CHAPTER[region] || 1, k = KINDS[spawn.kind];
  if (!k || !k.haywire) return { bars: 0, weak: [], scale: 1, fightable: true };
  const bars = spawn.kind === 'bitbot' ? 1 : (CHAPTER_BARS[ch] || 2) + (spawn.kind === 'chonkbot' ? 1 : 0);
  const weak = spawn.any ? owned.slice() : (k.weak || []).filter(e => e !== 'sword' && owned.includes(e));
  const scale = spawn.kind === 'chonkbot' ? 1.3 : spawn.kind === 'bitbot' ? 0.7 : 1;
  return { bars, weak: weak.length ? weak : owned.slice(), scale, fightable: canFight(spawn.kind, owned) };
}
/* the spell a tap casts on a robot with this weakness list (a list of more than one takes turns) */
export const spellOf = (weak, turn = 0) => (weak && weak.length ? weak[((turn % weak.length) + weak.length) % weak.length] : null);
/* the lair gate: where a lost bout bumps the hero back to (just outside the yard, toward the village) */
export function gatePoint(lair, out = 6, toward = { x: 26, z: 62 }) {
  const dx = toward.x - lair.x, dz = toward.z - lair.z, d = Math.hypot(dx, dz) || 1, k = (lair.r + out) / d;
  return { x: lair.x + dx * k, z: lair.z + dz * k };
}
/* the Big Bot reward, the first time (coins in cents: P1 whole dollars, P3 $x.yz) and after (a re-fight) */
export function lairReward(level, first) {
  const p3 = level === 'p3';
  return first ? { cents: p3 ? 250 : 200, blocks: [{ type: 'star', n: 3 }] } : { cents: p3 ? 75 : 50, blocks: [] };
}
