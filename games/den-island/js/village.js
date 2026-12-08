/* The village: who you can talk to and what they say (pure), and the villagers in the scene (createVillage).
   Walking past never acts: the talk panel only shows words and buttons; only a tap on a button does anything. */
import { siteDone } from './sites.js';
import { GATE } from './layout.js';

export const TALK_R = 2.5;
const NAMES = { mommy: 'Mommy', flame: 'Flame', pebble: 'Pebble', mango: 'Mango', toffee: 'Toffee' };

/* the nearest villager within TALK_R of (px, pz), or null */
export function talkTarget(px, pz, spots) {
  let best = null, bd = TALK_R;
  for (const s of spots) {
    const d = Math.hypot(s.x - px, s.z - pz);
    if (d <= bd) { bd = d; best = s.id; }
  }
  return best;
}

export function lineFor(id, save, level) {
  const name = NAMES[id] || id;
  if (id === 'mommy') return { name, say: 'Hello! Come and see my shop.', actions: [{ id: 'shop', label: 'Shop', enabled: true }] };
  if (id === 'flame') return { name, say: 'I buy blocks from the places.', actions: [{ id: 'sell', label: 'Sell', enabled: true }] };
  if (id === 'pebble') {
    if (save.unlocks.gate) return { name, say: 'The garden is open. Go and look!', actions: [] };
    const have = save.counts.stone || 0, need = GATE.stone;
    return { name, say: `Bring me ${need} stone and I will open the garden gate. You have ${have}.`, actions: [{ id: 'give', label: `Give ${need} stone`, enabled: have >= need }] };
  }
  if (id === 'mango' || id === 'toffee') {
    const fixed = save.village.thanked.includes(id) || siteDone(save, 'repair:' + id);
    return { name, say: fixed ? 'Thank you for fixing my house!' : 'My house has holes! Can you fill them?', actions: [] };
  }
  return { name, say: '', actions: [] };
}

/* ---------- the scene part (browser) ---------- */
const HIDE_FAR = 30;
const WANDER_R = 3;

export function createVillage(ctx) {
  const { THREE, scene, spots, makeRig, animateCritter, floorAt, getSave, level, hud, player, camera, reduceMotion, onAction } = ctx;
  const vs = spots.map(s => {
    const rig = makeRig(s.id);
    scene.add(rig.root);
    const y = floorAt(s.x, s.z, 7.5) ?? 6;   // from just above the square, so no one spawns on a stall roof
    return { id: s.id, home: { x: s.x, z: s.z }, x: s.x, z: s.z, y, face: 0, speed01: 0, rig, hop: 0, goal: null, wait: 1 + Math.random() * 2 };
  });
  let talking = null, shown = '';

  function wander(v, dt) {
    if (v.id !== 'toffee' || talking === v.id) { v.speed01 = 0; return; }
    if (!v.goal) {
      v.wait -= dt;
      if (v.wait <= 0) { const a = Math.random() * Math.PI * 2, r = Math.random() * WANDER_R; v.goal = { x: v.home.x + Math.cos(a) * r, z: v.home.z + Math.sin(a) * r }; }
      v.speed01 = Math.max(0, v.speed01 - dt * 4);
      return;
    }
    const dx = v.goal.x - v.x, dz = v.goal.z - v.z, d = Math.hypot(dx, dz);
    if (d < 0.1) { v.goal = null; v.wait = 2 + Math.random() * 3; return; }
    const step = Math.min(d, 1.1 * dt), nx = v.x + dx / d * step, nz = v.z + dz / d * step;
    const f = floorAt(nx, nz, v.y + 0.6);
    if (f == null || Math.abs(f - v.y) > 0.6) { v.goal = null; v.wait = 1; return; }   // never walks off an edge or up a wall
    v.x = nx; v.z = nz; v.y = f; v.face = Math.atan2(dx, dz); v.speed01 = 0.5;
  }

  function update(dt, time) {
    const save = getSave();
    for (const v of vs) {
      wander(v, dt);
      if (v.id === talking) v.face += ((Math.atan2(player.x - v.x, player.z - v.z) - v.face + Math.PI * 3) % (Math.PI * 2) - Math.PI) * Math.min(1, dt * 6);
      v.hop = Math.max(0, v.hop - dt);
      const hy = v.hop > 0 ? Math.sin((1 - v.hop / 0.6) * Math.PI) * 0.6 : 0;
      v.rig.root.position.set(v.x, v.y + hy, v.z);
      v.rig.root.rotation.y = v.face;
      v.rig.root.visible = Math.hypot(v.x - camera.position.x, v.z - camera.position.z) <= HIDE_FAR;
      if (v.rig.root.visible) animateCritter(v.rig, dt, v.speed01, reduceMotion, time);
    }
    const id = talkTarget(player.x, player.z, vs);
    if (id !== talking) { if (talking) close(); talking = id; shown = ''; }
    if (talking && !(ctx.panelOpen && ctx.panelOpen())) {   // a market panel open over the talk: the talk waits
      const l = lineFor(talking, save, level());
      const key = JSON.stringify(l);
      if (key !== shown) { shown = key; hud.showTalk(l); }
    } else if (shown !== null) { shown = null; hud.hideTalk(); }
  }

  function tap(raycaster) {
    const roots = vs.filter(v => v.rig.root.visible).map(v => v.rig.root);
    const hit = raycaster.intersectObjects(roots, true)[0];
    if (!hit) return false;
    const v = vs.find(v => { let o = hit.object; while (o) { if (o === v.rig.root) return true; o = o.parent; } return false; });
    if (!v) return false;
    if (v.id !== talking) hud.toast(`${lineFor(v.id, getSave(), level()).name}: walk closer to talk.`, 2.5);
    return true;
  }

  function act(name, arg) {
    if (!talking) return false;
    const l = lineFor(talking, getSave(), level());
    const a = l.actions.find(x => x.id === name);
    if (!a || !a.enabled) return false;
    onAction(talking, name, arg);
    shown = null; hud.hideTalk();
    return true;
  }

  function close() { hud.hideTalk(); if (ctx.onClose) ctx.onClose(); }

  const hop = id => { const v = vs.find(v => v.id === id); if (v) v.hop = 0.6; };
  const snapshot = () => ({ talk: talking, villagers: vs.map(v => ({ id: v.id, x: v.x, y: v.y, z: v.z, visible: v.rig.root.visible })) });
  return { update, tap, act, close, hop, snapshot, get talking() { return talking; } };
}
