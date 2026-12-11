/* Den Island remake (Stream A): the map at run time. The Friend Beacon (beacon.js), the lair rings (cut stone, glowing
   once a lair opens), the one-time land refund toast, and which region the hero is in (for the fog tint, music and the
   region name, which Stream C's arrival code reads with region()). No per-frame allocation; rings change only when a
   lair's open state changes. ctx: { THREE, scene, world, B, getSave, rebuildAround, toast, reduceMotion, player, lairOpen? } */
import { LAIRS, LAIR_IDS, regionAt, lairOpen as defaultLairOpen } from './regions.js';
import { lairRingCells } from './regionworld.js';
import { createBeacon } from './beacon.js';
import { lairOpen as storyLairOpen } from './lair-rules.js';   // Stream D's rule: one truth for when a lair is open
import { reachable } from './world.js';
import { takeRefund, REFUND_TOAST } from './landfix.js';

export function createRegionRun(ctx) {
  const { world, B, getSave, player } = ctx;
  const beacon = createBeacon({ THREE: ctx.THREE, scene: ctx.scene, getSave, reduceMotion: ctx.reduceMotion });
  const open = {};
  const isOpen = id => { try { const s = getSave(); return !!(ctx.lairOpen ? ctx.lairOpen(s, id) : id === 'beacon' ? defaultLairOpen(s, id) : storyLairOpen(s, id)); } catch (e) { return false; } };
  function setRing(id, on) {
    const l = LAIRS[id]; if (!l) return;
    const v = on ? B.GLOW : B.CUTSTONE, cells = lairRingCells(l);
    let changed = false;
    for (const [x, y, z] of cells) { const cur = world.get(x, y, z); if ((cur === B.GLOW || cur === B.CUTSTONE) && cur !== v) { world.set(x, y, z, v); changed = true; } }
    if (changed) for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) ctx.rebuildAround(l.x + dx * l.r, l.z + dz * l.r);
    open[id] = on;
  }
  for (const id of LAIR_IDS) setRing(id, isOpen(id));
  const refund = takeRefund();
  if (refund && ctx.toast) setTimeout(() => ctx.toast(REFUND_TOAST, 5), 2500);
  let tick = 0, here = regionAt(player.x, player.z);
  return {
    beacon,
    update(dt) {
      beacon.update(dt);
      here = regionAt(player.x, player.z);
      if ((tick += dt) < 0.5) return;   // twice a second: has a lair opened?
      tick = 0;
      for (const id of LAIR_IDS) { const o = isOpen(id); if (o !== open[id]) setRing(id, o); }
    },
    region: () => here,
    /* can the hero walk from where they stand to (x, z)? (a test hook; a 4-way flood, so not every frame) */
    reach: to => reachable(world, { x: player.x, z: player.z }, to),
    refresh() { beacon.refresh(getSave()); for (const id of LAIR_IDS) setRing(id, isOpen(id)); },
    snapshot() { return { region: here, lairs: { ...open }, beacon: beacon.snapshot(), refund }; },
  };
}
