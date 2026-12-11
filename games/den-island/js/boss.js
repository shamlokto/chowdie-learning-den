/* Den Island wave 3: the Robo-Daddy boss, now at Beacon Top (remake). A tin copy of Baddie Daddy who insists he is the real one.
   Funny, not scary: he waddles near the middle of the arena, never chases and never bumps. Three phases (fire, ice, earth),
   each needing two zaps from the right staff (fight.js bossStep). The fight state lives in memory only: a knock-back or a
   reload starts the current phase again, and only the end (bossDone) is saved. */
import { LAIRS } from './regions.js';
/* remake (Stream D): the finale moved to Beacon Top, the end of the journey. ARENA is the beacon lair (regions.js). */
const lairs = Array.isArray(LAIRS) ? LAIRS : Object.values(LAIRS);
const BL = lairs.find(l => (l.region || l.id) === 'beacon') || { x: 97.5, z: 51.5, r: 6 };
export const ARENA = { x: BL.x, z: BL.z, r: BL.r || 6 };
/* after the finale Robo-Daddy is the Beacon polisher: he potters about at the tower's foot */
export const POLISH_SPOT = { x: ARENA.x - 3, z: ARENA.z + 2 };   // the yard south of the tower (its footprint is north)
import { BOSS_PHASES, BOSS_BARS, ELEMENT_COLOR, FRIENDLY_COLOR } from './fight.js';

export const BUILD_R = 30;
export const WADDLE_R = 3;

/* ctx: { THREE, scene, player, camera, floorAt, makeRoboDaddy, animateCritter, reduceMotion, stage(), onIntro() } */
export function createBoss(ctx) {
  const { scene, player, floorAt, reduceMotion } = ctx;
  let rig = null, intro = false, fight = { phase: 0, bars: BOSS_BARS }, spin = 0, goal = null, wait = 1, face = 0, t = 0;
  const pos = { x: ARENA.x, z: ARENA.z, y: 6 };
  const home = () => (ctx.stage() === 'done' ? { x: POLISH_SPOT.x, z: POLISH_SPOT.z } : { x: ARENA.x, z: ARENA.z });
  function build() {
    rig = ctx.makeRoboDaddy(); scene.add(rig.root);
    const h = home(); pos.x = h.x; pos.z = h.z; pos.y = floorAt(pos.x, pos.z, 9) ?? 6;
  }
  function drop() { if (rig) { scene.remove(rig.root); rig = null; } }
  function update(dt) {
    t += dt;
    const st = ctx.stage(), want = (st === 'boss' || st === 'done') && Math.hypot(player.x - ARENA.x, player.z - ARENA.z) <= BUILD_R;
    if (want && !rig) build(); else if (!want && rig) drop();
    if (!rig) return;
    if (st === 'boss' && !intro && Math.hypot(player.x - ARENA.x, player.z - ARENA.z) <= ARENA.r + 1 && ctx.onIntro && ctx.onIntro()) intro = true;
    /* a little waddle: wander within WADDLE_R of home, never toward the hero on purpose */
    const h = home(); let moving = 0;
    if (!ctx.paused()) {
      if (!goal) { wait -= dt; if (wait <= 0) { const a = Math.random() * Math.PI * 2, r = Math.random() * (st === 'done' ? 1 : WADDLE_R); goal = { x: h.x + Math.cos(a) * r, z: h.z + Math.sin(a) * r }; } }
      if (goal) {
        const dx = goal.x - pos.x, dz = goal.z - pos.z, d = Math.hypot(dx, dz);
        if (d < 0.1) { goal = null; wait = 1 + Math.random() * 2; }
        else { const s = Math.min(d, 0.9 * dt); pos.x += dx / d * s; pos.z += dz / d * s; face = Math.atan2(dx, dz); moving = 0.6; }
      }
      if (Math.hypot(pos.x - h.x, pos.z - h.z) > WADDLE_R + 0.5) { pos.x = h.x; pos.z = h.z; }   // (done: he goes to the tower to polish)
    }
    pos.y += ((floorAt(pos.x, pos.z, pos.y + 1.1) ?? pos.y) - pos.y) * Math.min(1, dt * 10);
    rig.root.position.set(pos.x, pos.y, pos.z); rig.root.rotation.y = face + (reduceMotion ? 0 : Math.sin(t * 6) * 0.06 * moving);
    if (spin > 0) spin = Math.max(0, spin - dt);
    rig.robo.hat.rotation.y = spin > 0 ? (1 - spin) * Math.PI * 6 : 0;
    rig.robo.cane.rotation.y += dt * (reduceMotion ? 0.5 : 3);
    rig.robo.setColor(st === 'done' ? FRIENDLY_COLOR : ELEMENT_COLOR[BOSS_PHASES[fight.phase]]);
    ctx.animateCritter(rig, dt, moving, reduceMotion, t);
  }
  return {
    update,
    tap(raycaster) { return !!rig && !!raycaster.intersectObject(rig.root, true)[0]; },
    close: drop,
    get state() { return { ...fight }; },
    setState(s) { fight = { phase: s.phase, bars: s.bars }; },
    hit() { spin = 1; },
    resetPhase() { fight = { phase: fight.phase, bars: BOSS_BARS }; },   // a knock-back: the same phase, from its start
    get pos() { return rig ? { x: pos.x, y: pos.y, z: pos.z } : null; },
    get intro() { return intro; },
    get built() { return !!rig; },
    snapshot() { return { phase: fight.phase, element: BOSS_PHASES[fight.phase], bars: fight.bars, built: !!rig, intro }; },
  };
}
