/* The village: who you can talk to and what they say (pure), and the villagers in the scene (createVillage).
   Walking past never acts: the talk panel only shows words and buttons; only a tap on a button does anything. */
import { siteDone, openGate, openChest, CHEST_CENTS } from './sites.js';
import { GATE, CHEST, BOULDER, WORKSHOP, CULL_FAR } from './layout.js';
import { dwellStep } from './places/hawker.js';
import { pickTier, LINES, say as sayLine, beat } from './mine.js';
import { robotStage, LINES as QLINES, lineText } from './quest.js';
import { ROBOT_SPAWNS } from './layout.js';
import { KINDS } from './fight.js';
import { LEARN, hostLine, HOST_NAMES, freeStaffDue } from './learn.js';

/* wave 1's line, before picks were sold; the tap now uses LINES.boulderNoPick */
export const ROCK_LINE = sayLine(LINES.boulderNoPick);

/* A tap on the boulder: with no pick, Chowdie's line ('say'); with a pick and within BOULDER_REACH, it breaks ('break');
   with a pick but further away, walk there ('walk'). Once it is broken there is nothing to tap (null). */
export const BOULDER_REACH = 3.5;
export function boulderAction(save, dist) {
  if (save.unlocks.boulder) return null;
  if (pickTier(save) < 1) return 'say';
  return dist <= BOULDER_REACH ? 'break' : 'walk';
}

export const TALK_R = 2.5;
const NAMES = { mommy: 'Mommy', flame: 'Flame', pebble: 'Pebble', mango: 'Mango', toffee: 'Toffee', digby: 'Digby', fizz: 'Fizz', dash: 'Immortal Dash', baddie: 'Baddie', daddy: 'Baddie Daddy', ...HOST_NAMES };
/* wave 3: who is in the village yet. Immortal Dash comes once the robot quest has started. */
export const QUEST_ON = ['robots', 'boss', 'done'];
export const present = (id, save) => (['dash', 'baddie', 'daddy'].includes(id) ? QUEST_ON.includes(robotStage(save)) : true);
/* how many haywire robots are not rebooted yet */
export const haywireLeft = save => ROBOT_SPAWNS.filter(r => KINDS[r.kind].haywire && !save.robots.rebooted.includes(r.id)).length;

/* the nearest villager within TALK_R of (px, pz), or null */
export function talkTarget(px, pz, spots) {
  let best = null, bd = TALK_R;
  for (const s of spots) {
    const d = Math.hypot(s.x - px, s.z - pz);
    if (d <= bd) { bd = d; best = s.id; }
  }
  return best;
}

/* the first time the hero comes within BEEP_R of Baddie Daddy's workshop, Chowdie hears beeping (a line only) */
export const BEEP_R = 6;
export function beepingStep(save, x, z) {
  if (Math.hypot(x - WORKSHOP.x, z - WORKSHOP.z) > BEEP_R) return { save, first: false };
  return beat(save, 'beeping');
}

/* island life: another feature may add to what a villager says and the buttons (an errand, Flame buying crops and fish) */
let talkExtra = null;
export const setTalkExtra = fn => { talkExtra = typeof fn === 'function' ? fn : null; };
export function lineFor(id, save, level) {
  const l = baseLineFor(id, save, level);
  return talkExtra ? talkExtra(id, l, save, level) || l : l;
}
function baseLineFor(id, save, level) {
  const name = NAMES[id] || id;
  if (id === 'mommy') return { name, say: 'Hello! Come and see my shop.', actions: [{ id: 'shop', label: 'Shop', enabled: true }] };
  if (id === 'flame') return { name, say: 'I buy blocks from the places.', actions: [{ id: 'sell', label: 'Sell', enabled: true }] };
  if (id === 'pebble') {
    if (save.unlocks.gate) return { name, say: 'The garden is open. Go and look!', actions: [] };
    const have = save.counts.stone || 0, need = GATE.stone;
    return { name, say: `Bring me ${need} stone and I will open the garden gate. You have ${have}.`, actions: [{ id: 'give', label: `Give ${need} stone`, enabled: have >= need }] };
  }
  if (id === 'toffee' && save.robotQuest && save.robotQuest.bumped && !siteDone(save, 'repair:toffee2'))
    return { name, say: QLINES['toffee.bump'].text, actions: [], voice: 'toffee.bump' };
  if (id === 'mango' || id === 'toffee') {
    const fixed = save.village.thanked.includes(id) || siteDone(save, 'repair:' + id);
    return { name, say: fixed ? 'Thank you for fixing my house!' : 'My house has holes! Can you fill them?', actions: [] };
  }
  if (id === 'fizz') return { name, say: 'Bubble, bubble! Want a potion?', actions: [{ id: 'potions', label: 'Potions', enabled: true }] };
  if (id === 'baddie' || id === 'daddy') {
    const st = robotStage(save);
    if (st === 'done') { const v = id === 'baddie' ? 'boss.end.3' : 'boss.end.2'; return { name, say: lineText(v, save.hero), actions: [], voice: v }; }   // the story's lines: voiced
    if (id === 'daddy') return { name, say: 'Ho ho ho! Look for the badge colour on each robot.', actions: [] };
    if (st === 'boss') return { name, say: 'Robo-Daddy is at the workshop!', actions: [] };
    const n = haywireLeft(save);
    return { name, say: `${n} ${n === 1 ? 'robot is' : 'robots are'} still haywire. Can you help?`, actions: [] };   // a live count: shown, not voiced
  }
  if (id === 'dash' && freeStaffDue(save)) return { name, say: 'Your first staff is free! Which one?', actions: [
    { id: 'free-ice', label: 'Ice: Chinese', enabled: true }, { id: 'free-fire', label: 'Fire: English', enabled: true }, { id: 'free-earth', label: 'Earth: Science', enabled: true }] };
  if (id === 'dash') return { name, say: 'Spells need a staff and a clever answer.', actions: [{ id: 'staffs', label: 'Staffs', enabled: true }] };
  { const l = LEARN.find(p => p.host === id); if (l) return { name, say: hostLine(l.id), actions: [{ id: 'learn', label: 'Play', enabled: true }] }; }
  if (id === 'digby') return { name, say: (save.mine.seen.includes('enter') ? LINES.workshop : LINES.enter).say, actions: [] };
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
  const { world, rebuildAround, walkTo, signTexture, commit, onChest } = ctx;

  /* the garden gate: its voxels go when Pebble opens it (and on load once it is open) */
  function clearGate() {
    for (const [x, y, z] of GATE.cells) world.set(x, y, z, 0);
    rebuildAround(GATE.cells[0][0], GATE.cells[1][2]);
  }
  if (getSave().unlocks.gate) clearGate();

  /* the lookout chest: a wooden box with a lid on a hinge; it opens by standing on it (the hawker's dwell rule) */
  const chest = new THREE.Group();
  {
    const wood = new THREE.MeshLambertMaterial({ color: 0x9a6233 }), band = new THREE.MeshLambertMaterial({ color: 0xf2c230 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.5, 0.56), wood); body.position.y = 0.25; chest.add(body);
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.08, 0.58), band); strap.position.y = 0.38; chest.add(strap);
    const lid = new THREE.Group(); lid.position.set(0, 0.5, -0.28); chest.add(lid);
    const top = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.18, 0.6), wood); top.position.set(0, 0.09, 0.28); lid.add(top);
    const lock = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.16, 0.04), band); lock.position.set(0, 0.02, 0.6); lid.add(lock);
    const gold = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.06, 0.36), band); gold.position.y = 0.48; gold.visible = false; chest.add(gold);
    chest.userData = { lid, gold };
    chest.position.set(CHEST.x, floorAt(CHEST.x, CHEST.z, 30) ?? 8, CHEST.z);
    scene.add(chest);
  }
  const showChest = open => { chest.userData.lid.rotation.x = open ? -1.9 : 0; chest.userData.gold.visible = open; };
  showChest(getSave().unlocks.chest);
  const chestSt = { key: null, t: 0 };
  let lastP = { x: player.x, z: player.z };

  /* the hard rock: a pickaxe sign (a picture, no words) and an unseen box over the boulder that takes taps */
  const rock = new THREE.Group(); scene.add(rock);
  {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.3, 0.14), new THREE.MeshLambertMaterial({ color: 0x8e5a2c }));
    const sy = floorAt(BOULDER.sign.x, BOULDER.sign.z, 30) ?? 6;
    post.position.set(BOULDER.sign.x, sy + 0.65, BOULDER.sign.z); rock.add(post);
    const board = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.9, 0.08), new THREE.MeshLambertMaterial({ map: signTexture }));
    board.position.set(BOULDER.sign.x, sy + 1.5, BOULDER.sign.z); board.rotation.y = -Math.PI / 2 + 0.5; rock.add(board);
    const xs = BOULDER.cells.map(c => c[0]), ys = BOULDER.cells.map(c => c[1]), zs = BOULDER.cells.map(c => c[2]);
    const box = new THREE.Mesh(new THREE.BoxGeometry(Math.max(...xs) - Math.min(...xs) + 1.1, Math.max(...ys) - Math.min(...ys) + 1.1, Math.max(...zs) - Math.min(...zs) + 1.1), new THREE.MeshBasicMaterial({ visible: false }));
    box.position.set((Math.max(...xs) + Math.min(...xs)) / 2 + 0.5, (Math.max(...ys) + Math.min(...ys)) / 2 + 0.5, (Math.max(...zs) + Math.min(...zs)) / 2 + 0.5); rock.add(box);
    rock.userData.box = box;
  }

  function wander(v, dt) {
    if (v.enter) {   // walking (or scooting) in to a spot
      const e = v.enter, dx = e.to.x - v.x, dz = e.to.z - v.z, d = Math.hypot(dx, dz);
      if (d < 0.05) { v.x = e.to.x; v.z = e.to.z; v.home = { ...e.to }; v.enter = null; v.speed01 = 0; v.face = 0; return; }
      const step = Math.min(d, e.speed * dt); v.x += dx / d * step; v.z += dz / d * step; v.face = Math.atan2(dx, dz); v.speed01 = 1;
      v.y = floorAt(v.x, v.z, v.y + 1.1) ?? v.y; return;
    }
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

  /* the workshop chimney: a little pot that wobbles every 6-10 s (a clank, no sound), and 8 grey puffs rising from it */
  const ch = WORKSHOP.chimney, cx = ch.x + 0.5, cy = ch.y + 1, cz = ch.z + 0.5;
  const pot = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.35, 0.7), new THREE.MeshLambertMaterial({ color: 0x6f6a66 }));
  pot.position.set(cx, cy + 0.17, cz); scene.add(pot);
  const PUFFS = 8, puffAt = new Float32Array(PUFFS * 3), puffT = Array.from({ length: PUFFS }, (_, i) => i / PUFFS);
  const smokeGeo = new THREE.BufferGeometry(); smokeGeo.setAttribute('position', new THREE.BufferAttribute(puffAt, 3));
  const smoke = new THREE.Points(smokeGeo, new THREE.PointsMaterial({ color: 0x9a9a9a, size: 0.9, transparent: true, opacity: 0.55, depthWrite: false }));
  smoke.frustumCulled = false; smoke.name = 'workshopSmoke'; scene.add(smoke);
  let clank = 6 + Math.random() * 4, wob = 0, beepSeen = false;
  function updateWorkshop(dt, save) {
    const far = Math.hypot(cx - camera.position.x, cz - camera.position.z) > CULL_FAR;
    smoke.visible = pot.visible = !far;
    if (!far) {
      const rate = reduceMotion ? 0.08 : 0.25;
      for (let i = 0; i < PUFFS; i++) {
        puffT[i] = (puffT[i] + dt * rate) % 1; const t = puffT[i];
        puffAt[i * 3] = cx + Math.sin(i * 2.4 + t * 3) * 0.3 * t + t * 0.8; puffAt[i * 3 + 1] = cy + 0.4 + t * 3; puffAt[i * 3 + 2] = cz + Math.cos(i * 1.7) * 0.3 * t;
      }
      smokeGeo.attributes.position.needsUpdate = true;
      clank -= dt; if (clank <= 0) { clank = 6 + Math.random() * 4; wob = 0.5; }
      wob = Math.max(0, wob - dt);
      const a = wob > 0 && !reduceMotion ? Math.sin(wob * 40) * 0.12 * (wob / 0.5) : 0;
      pot.rotation.z = a; pot.position.y = cy + 0.17 + (wob > 0 ? 0.05 * (wob / 0.5) : 0);
    }
    if (!beepSeen) {
      if (save.mine.seen.includes('beeping')) beepSeen = true;
      else { const b = beepingStep(save, player.x, player.z); if (b.first) { beepSeen = true; ctx.commit(b.save); if (ctx.say) ctx.say(sayLine(LINES.beeping)); } }
    }
  }

  function update(dt, time) {
    const save = getSave();
    updateWorkshop(dt, save);
    for (const v of vs) {
      v.here = present(v.id, save) || !!v.enter || (ctx.extraPresent && ctx.extraPresent(v.id));
      if (!v.here) { v.rig.root.visible = false; continue; }
      wander(v, dt);
      if (v.id === talking) v.face += ((Math.atan2(player.x - v.x, player.z - v.z) - v.face + Math.PI * 3) % (Math.PI * 2) - Math.PI) * Math.min(1, dt * 6);
      v.hop = Math.max(0, v.hop - dt);
      const hy = v.hop > 0 ? Math.sin((1 - v.hop / 0.6) * Math.PI) * 0.6 : 0;
      v.rig.root.position.set(v.x, v.y + hy, v.z);
      v.rig.root.rotation.y = v.face;
      v.rig.root.visible = Math.hypot(v.x - camera.position.x, v.z - camera.position.z) <= HIDE_FAR;
      if (v.rig.root.visible) animateCritter(v.rig, dt, v.speed01, reduceMotion, time);
    }
    const v = dt > 0 ? Math.hypot(player.x - lastP.x, player.z - lastP.z) / dt : 0; lastP = { x: player.x, z: player.z };
    if (!save.unlocks.chest && dwellStep(chestSt, dt, player.x, player.z, v, [{ key: 'chest', x: CHEST.x, z: CHEST.z }]).fire) {
      const r = openChest(save);
      if (r.firstTime) { commit(r.save); showChest(true); if (onChest) onChest(r.save); }
    }
    const id = talkTarget(player.x, player.z, vs.filter(v => v.here !== false));
    if (id !== talking) { if (talking) { close(); if (ctx.onTalkEnd) ctx.onTalkEnd(talking); } talking = id; shown = ''; }
    if (talking && !(ctx.panelOpen && ctx.panelOpen())) {   // a market panel open over the talk: the talk waits
      const l = lineFor(talking, save, level());
      const key = JSON.stringify(l);
      if (key !== shown) { shown = key; hud.showTalk(l); if (ctx.onTalk) ctx.onTalk(talking); }
    } else if (shown !== null) { shown = null; hud.hideTalk(); }
  }

  /* the boulder's middle, on the canyon side (where the hero stands to swing) */
  const bx = Math.min(...BOULDER.cells.map(c => c[0])) - 0.5, bz = BOULDER.cells.reduce((a, c) => a + c[2], 0) / BOULDER.cells.length + 0.5;
  function boulderTap() {
    const save = getSave(), a = boulderAction(save, Math.hypot(player.x - bx, player.z - bz));
    if (a === 'say') hud.toast(ROCK_LINE, 5);
    else if (a === 'walk') walkTo(bx - 1, bz);
    else if (a === 'break' && ctx.onBoulder) ctx.onBoulder();
    return a;
  }
  function tap(raycaster) {
    if (!getSave().unlocks.boulder && raycaster.intersectObject(rock.userData.box, false)[0]) { boulderTap(); return true; }
    if (raycaster.intersectObject(chest, true)[0]) { if (!getSave().unlocks.chest) walkTo(CHEST.x, CHEST.z); return true; }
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
    if (name === 'give') {   // Pebble opens the garden gate for 10 stone
      const next = openGate(getSave());
      if (!next) return false;
      commit(next); clearGate(); hop('pebble');
      if (ctx.onGate) ctx.onGate();
      hud.toast('The gate is open! Go and look in the garden.', 4);
      shown = '';
      return true;
    }
    onAction(talking, name, arg);
    shown = null; hud.hideTalk();
    return true;
  }

  function close() { hud.hideTalk(); if (ctx.onClose) ctx.onClose(); }

  /* walk a villager in from `from` to `to` over secs */
  function walkIn(id, from, to, secs) { const v = vs.find(k => k.id === id); if (!v) return false; v.x = from.x; v.z = from.z; v.y = floorAt(from.x, from.z, 9) ?? v.y; v.enter = { to, speed: Math.hypot(to.x - from.x, to.z - from.z) / secs }; return true; }
  const hop = id => { const v = vs.find(v => v.id === id); if (v) v.hop = 0.6; };
  const snapshot = () => ({ talk: talking, villagers: vs.map(v => ({ id: v.id, x: v.x, y: v.y, z: v.z, visible: v.rig.root.visible })) });
  return { update, tap, act, close, hop, walkIn, snapshot, boulderTap, get workshop() { return { smoke: smoke.visible, clank, wob, puffs: PUFFS }; }, get talking() { return talking; }, get chestOpen() { return !!getSave().unlocks.chest; }, get gateOpen() { return !!getSave().unlocks.gate; } };
}
