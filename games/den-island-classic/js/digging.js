/* Den Island's digging (browser): a single tap on a mine block in reach digs it. No dig mode, no repeated hits.
   The rules are mine.js's (digDecision, dig); this module turns a tap into a commit, a voxel change and a little burst,
   and puts grown-back treasure back into the world when a place pass shortens save.mine.ore. */
import { cellAt, mineCells, digDecision, dig, beat, LINES, say, isDug } from './mine.js';
import { applyMine } from './world.js';

export function createDigging(ctx) {
  const { THREE, world, getSave, commit, player, toast, speak, burst, rebuildAround, walkTo, busy } = ctx;
  let lastOre = getSave().mine.ore.slice(), digs = 0;

  const rebuildCols = cols => {
    const seen = new Set();
    for (const [x, z] of cols) { const k = `${x},${z}`; if (!seen.has(k)) { seen.add(k); rebuildAround(x, z); } }
  };
  /* the open floor cell next to a block, on the hero's side: where to walk to reach it */
  function approach(c) {
    const opts = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dz]) => ({ x: c.x + dx, z: c.z + dz }))
      .filter(p => world.get(p.x, c.y, p.z) === 0 && world.get(p.x, c.y + 1, p.z) === 0);
    opts.sort((a, b) => Math.hypot(a.x + 0.5 - player.x, a.z + 0.5 - player.z) - Math.hypot(b.x + 0.5 - player.x, b.z + 0.5 - player.z));
    return opts[0] ? { x: opts[0].x + 0.5, z: opts[0].z + 0.5 } : null;
  }

  /* hit: the voxel the tap landed on ({x, y, z}). Returns true when the tap was a mine tap and is handled here. */
  function tap(hit) {
    const c = hit && cellAt(hit.x, hit.y, hit.z);
    if (!c || busy()) return false;
    const save = getSave();
    if (isDug(save, c.i)) return false;
    const d = digDecision(save, { x: player.x, y: player.y, z: player.z }, c);
    if (d === 'walk') { const a = approach(c); if (!a) return false; walkTo(a.x, a.z); return true; }
    if (d === 'say:tooHard') { toast(say(LINES.tooHard), 4); return true; }
    if (d === 'say:noPick') { toast(say(LINES.boulderNoPick), 4); return true; }
    const r = dig(save, c.i);
    if (!r) return false;
    let next = r.save, line = null;
    if (r.gives === 'sunstone') { const b = beat(next, 'sun'); next = b.save; if (b.first) line = LINES.sun; }
    if (r.gives === 'moongem') { const b = beat(next, 'moon'); next = b.save; if (b.first) line = next.hero === 'flamecharge' ? LINES.moonM : LINES.moonW; }
    lastOre = next.mine.ore.slice();
    commit(next, { pop: r.gives });
    world.set(c.x, c.y, c.z, 0); rebuildAround(c.x, c.z);
    burst(new THREE.Vector3(c.x + 0.5, c.y + 0.6, c.z + 0.5), 12);
    if (line) speak(say(line));
    digs++;
    return true;
  }

  /* after any commit: grown-back treasure (save.mine.ore got shorter) goes back into the world, with Digby's line */
  function applySave(save) {
    const ore = save.mine.ore;
    if (ore.length < lastOre.length) {
      rebuildCols(applyMine(world, save));
      speak(say(LINES.regrow));
    }
    lastOre = ore.slice();
  }

  const snapshot = () => ({ digs });
  return { tap, applySave, snapshot, cells: mineCells };
}
