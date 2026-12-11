/* Den Island wave 3: the runaway robots. Pure rules first (stepRobot, contactHit, GIFTS), then the browser fleet
   (createRobots): six InstancedMeshes for every robot, AI only near the camera, distance culling, gifts.
   Robots are rebooted, never destroyed: a rebooted robot spins, its lights turn green and it gives blocks. */
import { KINDS, HAYWIRE_MOVE, CONTACT, BARS, ELEMENT_COLOR, FRIENDLY_COLOR, badgeColor } from './fight.js';
import { ROBOT_ZONES, ROBOT_SPAWNS, CULL_FAR } from './layout.js';
import { dwellStep } from './places/hawker.js';

export const ACTIVE_R = 40;
export const GIFTS = { every: 90, near: 10, perSession: 12, onReboot: 2 };
export const FRIENDLY_MOVE = 0.9;
export const zoneOf = id => ROBOT_ZONES.find(z => z.id === id) || null;

/* One AI step. r: { x, z, face, haywire, stunned, goal, wait }. Never leaves zone.r + leash; stands still while stunned;
   a friendly robot never approaches. canStand(x, z) (optional) refuses a step onto a wall, a tree or water. */
export function stepRobot(r, dt, hero, zone, rng = Math.random, canStand = null) {
  const o = { ...r };
  if (o.stunned > 0) { o.stunned = Math.max(0, o.stunned - dt); o.moving = 0; return o; }
  const leash = zone.r + HAYWIRE_MOVE.leash;
  const inLeash = (x, z) => Math.hypot(x - zone.x, z - zone.z) <= leash;
  let tx = null, tz = null, speed = 0;
  const dh = Math.hypot(hero.x - o.x, hero.z - o.z);
  if (o.haywire && dh < HAYWIRE_MOVE.sense && dh > 0.8 && inLeash(hero.x, hero.z)) { tx = hero.x; tz = hero.z; speed = HAYWIRE_MOVE.approach; o.goal = null; }
  else {
    if (!o.goal) {
      o.wait = (o.wait || 0) - dt;
      if (o.wait <= 0) { const a = rng() * Math.PI * 2, d = Math.sqrt(rng()) * zone.r; o.goal = { x: zone.x + Math.cos(a) * d, z: zone.z + Math.sin(a) * d }; }
    }
    if (o.goal) { tx = o.goal.x; tz = o.goal.z; speed = o.haywire ? HAYWIRE_MOVE.wander : FRIENDLY_MOVE; }
  }
  o.moving = 0;
  if (tx === null) return o;
  const dx = tx - o.x, dz = tz - o.z, d = Math.hypot(dx, dz);
  if (d < 0.1) { o.goal = null; o.wait = 1 + rng() * 3; return o; }
  const step = Math.min(d, speed * dt), nx = o.x + dx / d * step, nz = o.z + dz / d * step;
  if (!inLeash(nx, nz) || (canStand && !canStand(nx, nz))) { o.goal = null; o.wait = 0.5 + rng(); return o; }
  o.x = nx; o.z = nz; o.face = Math.atan2(dx, dz); o.moving = step / Math.max(dt, 1e-6);
  return o;
}
/* a haywire robot that is not stunned bumps the hero within CONTACT.r, at most once per CONTACT.cooldown */
export const contactHit = (r, hero, now) => !!r.haywire && !(r.stunned > 0) && !(r.spin > 0) && Math.hypot(hero.x - r.x, hero.z - r.z) < CONTACT.r &&
  now - (r.lastHit ?? -Infinity) >= CONTACT.cooldown;

/* ---------- the look: parts per kind, in robot-local units (feet at y 0, facing +z) ---------- */
const BODY = { tidybot: 0xcfe8f5, beepbeep: 0xffd36b, frostbot: 0xbfe3ff, sparkbot: 0xffc27a, clunkbot: 0xb98b5e, wobblebot: 0xc9a6ff };
const HAYWIRE_LIGHT = 0xffa030;
/* mesh: 0 body, 1 head, 2 eye, 3 pupil, 4 wheel, 5 deco. role 'light' parts turn green on reboot. */
export function partsOf(kind) {
  const c = BODY[kind], P = [];
  const add = (mesh, pos, scale, color, role) => P.push({ mesh, pos, scale, color, role });
  const tall = kind === 'beepbeep', low = kind === 'tidybot';
  const bodyY = low ? 0.42 : tall ? 0.72 : 0.55, bodyS = low ? [1.0, 0.42, 0.72] : tall ? [0.56, 0.8, 0.5] : [0.8, 0.56, 0.6];
  const headY = bodyY + bodyS[1] / 2 + 0.24;
  add(0, [0, bodyY, 0], bodyS, c);
  add(1, [0, headY, 0], low ? [0.62, 0.4, 0.52] : [0.6, 0.46, 0.52], c);
  for (const s of [-1, 1]) { add(2, [s * 0.14, headY + 0.02, 0.265], [1, 1, 1], 0xffffff); add(3, [s * 0.14, headY + 0.02, 0.29], [1, 1, 1], 0x2b2b3a); }
  if (tall) add(4, [0, 0.2, 0], [1.3, 1.3, 1.3], 0x3b3f4a);
  else for (const s of [-1, 1]) add(4, [s * (bodyS[0] / 2 + 0.04), 0.2, 0], [1, 1, 1], 0x3b3f4a);
  add(5, [0, headY + 0.36, 0], [0.12, 0.12, 0.12], HAYWIRE_LIGHT, 'light');                 // the antenna light
  add(5, [0, headY + 0.26, 0], [0.04, 0.16, 0.04], 0x8a8f99);                                // its stalk
  add(5, [0, bodyY + 0.02, bodyS[2] / 2 + 0.02], [0.22, 0.22, 0.04], kind === 'wobblebot' ? ELEMENT_COLOR.sword : badgeColor(kind), 'badge');
  if (kind === 'tidybot') add(5, [0, 0.12, bodyS[2] / 2 + 0.06], [0.9, 0.1, 0.12], 0xe6c86e);                       // bristles
  if (kind === 'frostbot') for (const s of [-1, 1]) add(5, [s * 0.44, bodyY + 0.22, 0], [0.24, 0.2, 0.24], 0xeefaff);   // ice chunks
  if (kind === 'sparkbot') for (const s of [-1, 1]) add(5, [s * 0.2, headY + 0.3, 0], [0.07, 0.2, 0.07], 0xfff15a, 'light');   // spark tips
  if (kind === 'clunkbot') { add(5, [0.41, bodyY - 0.05, 0.08], [0.02, 0.2, 0.22], 0x8a4b22); for (const s of [-1, 1]) add(5, [s * 0.22, 0.08, 0.08], [0.32, 0.16, 0.5], 0x6d5a48); }   // rust and big feet
  if (kind === 'wobblebot') add(5, [0, bodyY + 0.2, bodyS[2] / 2 + 0.05], [0.3, 0.3, 0.08], 0xff6fa8);   // the big reset button
  return P;
}

/* ---------- browser: the fleet ---------- */
export function createRobots(ctx) {
  const { THREE, scene, camera, player, floorAt, reduceMotion } = ctx;
  const rng = ctx.rng || Math.random;
  const rebooted = new Set((ctx.getSave().robots || { rebooted: [] }).rebooted);
  const R = ROBOT_SPAWNS.map((s, i) => {
    const z = zoneOf(s.zone), n = ROBOT_SPAWNS.filter(t => t.zone === s.zone).indexOf(s), a = n * 2.1 + i * 0.3;
    const x = z.x + Math.cos(a) * z.r * 0.6, zz = z.z + Math.sin(a) * z.r * 0.6;
    return { id: s.id, kind: s.kind, zone: s.zone, home: { x, z: zz }, x, z: zz, y: floorAt(x, zz, 9) ?? 6, face: a,
      haywire: KINDS[s.kind].haywire && !rebooted.has(s.id), bars: BARS, bonks: 0, stunned: 0, spin: 0, wob: 0, goal: null, wait: rng() * 2,
      lastHit: -Infinity, parts: partsOf(s.kind), seen: false };
  });
  /* the six meshes */
  const geos = [new THREE.BoxGeometry(1, 1, 1), new THREE.BoxGeometry(1, 1, 1),
    new THREE.CylinderGeometry(0.1, 0.1, 0.04, 8).rotateX(Math.PI / 2), new THREE.CylinderGeometry(0.05, 0.05, 0.04, 6).rotateX(Math.PI / 2),
    new THREE.CylinderGeometry(0.18, 0.18, 0.12, 8).rotateZ(Math.PI / 2), new THREE.BoxGeometry(1, 1, 1)];
  const counts = [0, 0, 0, 0, 0, 0];
  for (const r of R) for (const p of r.parts) { p.slot = counts[p.mesh]++; }
  const meshes = geos.map((g, k) => {
    const m = new THREE.InstancedMesh(g, new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: k === 5 ? 0x222222 : 0x000000 }), Math.max(1, counts[k]));
    m.castShadow = false; m.receiveShadow = false; m.frustumCulled = false; m.name = 'robots' + k;
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    scene.add(m); return m;
  });
  const col = new THREE.Color();
  const paint = r => {
    for (const p of r.parts) {
      const c = p.role === 'light' ? (r.haywire ? (p.color === HAYWIRE_LIGHT ? HAYWIRE_LIGHT : p.color) : FRIENDLY_COLOR) : p.color;
      meshes[p.mesh].setColorAt(p.slot, col.setHex(c));
    }
    for (const m of meshes) if (m.instanceColor) m.instanceColor.needsUpdate = true;
  };
  R.forEach(paint);
  const M = new THREE.Matrix4(), L = new THREE.Matrix4(), S = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), ONE = new THREE.Vector3(1, 1, 1), ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
  function place(r, hidden) {
    if (hidden) { for (const p of r.parts) meshes[p.mesh].setMatrixAt(p.slot, ZERO); return; }
    const tilt = r.haywire && !reduceMotion ? Math.sin(r.wob * 7) * 0.08 : 0;
    const spinA = r.spin > 0 ? (1.2 - r.spin) * Math.PI * 4 : 0;
    E.set(0, r.face + spinA, tilt); Q.setFromEuler(E);
    const hop = r.spin > 0 ? Math.sin((1.2 - r.spin) / 1.2 * Math.PI) * 0.4 : r.stunned > 0 ? 0 : (r.haywire && !reduceMotion ? Math.abs(Math.sin(r.wob * 9)) * 0.04 : 0);
    M.compose(V.set(r.x, r.y + hop, r.z), Q, ONE);
    for (const p of r.parts) {
      L.makeTranslation(p.pos[0], p.pos[1], p.pos[2]); S.makeScale(p.scale[0], p.scale[1], p.scale[2]);
      meshes[p.mesh].setMatrixAt(p.slot, L.premultiply(M).multiply(S));
    }
  }
  let shown = false;
  const setShown = on => { shown = on; for (const m of meshes) m.visible = on; };
  setShown(false);

  /* gifts: small spinning blocks; a tap walks to one, stopping on it picks it up (the hawker's dwell rule) */
  const gifts = [], giftSt = { key: null, t: 0 };
  let giftN = 0, giftT = 0, given = 0, lastP = { x: player.x, z: player.z };
  const giftGeo = new THREE.BoxGeometry(0.42, 0.42, 0.42);
  function drop(type, x, z) {
    const mat = ctx.giftMaterial ? ctx.giftMaterial(type) : new THREE.MeshLambertMaterial({ color: 0xffcf3a });
    const m = new THREE.Mesh(giftGeo, mat); m.castShadow = false;
    const a = rng() * Math.PI * 2, gx = x + Math.cos(a) * 0.9, gz = z + Math.sin(a) * 0.9;
    m.position.set(gx, (floorAt(gx, gz, 9) ?? 6) + 0.4, gz); scene.add(m);
    gifts.push({ key: 'g' + (giftN++), type, mesh: m, x: gx, z: gz });
  }
  function take(g) {
    scene.remove(g.mesh); gifts.splice(gifts.indexOf(g), 1);
    if (ctx.onGift) ctx.onGift(g.type, g.mesh.position);
  }

  let time = 0;
  function update(dt, t) {
    time = t;
    const on = !!ctx.active();
    if (on !== shown) setShown(on);
    if (!on) return;
    const cx = camera.position.x, cz = camera.position.z, hero = { x: player.x, z: player.z };
    let haywireNear = false, friendlyNear = null;
    let anyNear = false;
    for (const r of R) {
      const dc = Math.hypot(r.x - cx, r.z - cz);
      if (dc > CULL_FAR) { place(r, true); continue; }
      anyNear = true;
      if (dc <= ACTIVE_R || r.spin > 0) {
        const zone = zoneOf(r.zone);
        if (r.spin > 0) { r.spin = Math.max(0, r.spin - dt); if (r.spin === 0) paint(r); }
        else {
          const before = r.stunned;
          Object.assign(r, stepRobot(r, dt, hero, zone, rng, (x, z) => { const f = floorAt(x, z, r.y + 0.6); return f != null && Math.abs(f - r.y) <= 1.01; }));
          if (before > 0 && r.stunned === 0 && ctx.onUnstun) ctx.onUnstun(r);
        }
        r.y += ((floorAt(r.x, r.z, r.y + 1.1) ?? r.y) - r.y) * Math.min(1, dt * 10);
        r.wob += dt * (r.moving > 0 ? 1 : 0.4);
      }
      place(r, false);
      const dh = Math.hypot(r.x - hero.x, r.z - hero.z);
      if (r.haywire && dh < 8) { haywireNear = true; if (ctx.onNear) ctx.onNear(r); }
      if (!r.haywire && dh < 8 && ctx.onNear) ctx.onNear(r);
      if (!r.haywire && dh < GIFTS.near) friendlyNear = r;
      if (contactHit(r, hero, t)) { r.lastHit = t; if (ctx.onContact) ctx.onContact(r); }
    }
    for (const m of meshes) { m.instanceMatrix.needsUpdate = true; m.visible = anyNear; }   // none in view range: no draw calls at all
    /* a friendly robot near the hero drops a block every GIFTS.every seconds, up to GIFTS.perSession */
    if (friendlyNear && given < GIFTS.perSession) {
      giftT += dt;
      if (giftT >= GIFTS.every) { giftT = 0; given++; drop(given % 3 === 0 ? 'land' : KINDS[friendlyNear.kind].gift, friendlyNear.x, friendlyNear.z); }   // more-to-do M2: every third gift is a land block
    }
    for (const g of gifts) { g.mesh.rotation.y += dt * (reduceMotion ? 0.5 : 2); g.mesh.position.y = (floorAt(g.x, g.z, 9) ?? 6) + 0.4 + (reduceMotion ? 0 : Math.sin(t * 3 + g.x) * 0.08); }
    const v = dt > 0 ? Math.hypot(player.x - lastP.x, player.z - lastP.z) / dt : 0; lastP = { x: player.x, z: player.z };
    const d = dwellStep(giftSt, dt, player.x, player.z, v, gifts.map(g => ({ key: g.key, x: g.x, z: g.z })));
    if (d.fire) { const g = gifts.find(k => k.key === d.fire); if (g) take(g); }
    if (ctx.onHaywireNear) ctx.onHaywireNear(haywireNear);
  }
  const instanceRobot = hit => { if (!hit || hit.instanceId == null) return null; const k = meshes.indexOf(hit.object); return R.find(r => r.parts.some(p => p.mesh === k && p.slot === hit.instanceId)) || null; };
  function tap(raycaster) {
    if (!shown) return null;
    const gh = raycaster.intersectObjects(gifts.map(g => g.mesh), false)[0];
    const rh = raycaster.intersectObjects(meshes, false)[0];
    if (gh && (!rh || gh.distance < rh.distance)) { const g = gifts.find(k => k.mesh === gh.object); if (g && ctx.walkTo) ctx.walkTo(g.x, g.z); return 'gift:' + g.key; }
    const r = instanceRobot(rh);
    return r && Math.hypot(r.x - camera.position.x, r.z - camera.position.z) <= CULL_FAR ? r.id : null;
  }
  const get = id => R.find(r => r.id === id) || null;
  function reboot(id, gifts = GIFTS.onReboot) {
    const r = get(id); if (!r || !r.haywire) return false;
    r.haywire = false; r.spin = reduceMotion ? 0.01 : 1.2; r.stunned = 0; r.goal = null; r.bars = 0;
    for (let k = 0; k < gifts; k++) drop(KINDS[r.kind].gift, r.x, r.z);
    return true;
  }
  /* a knock-back: every robot not rebooted in that zone goes home with full bars */
  function resetZone(zoneId) {
    for (const r of R) if (r.zone === zoneId && r.haywire) Object.assign(r, { bars: BARS, bonks: 0, stunned: 0, goal: null, x: r.home.x, z: r.home.z, lastHit: -Infinity });
  }
  function close() { for (const g of gifts.slice()) { scene.remove(g.mesh); } gifts.length = 0; }
  return {
    update, tap, get, reboot, resetZone, close, drop,
    list: () => R.map(r => ({ id: r.id, kind: r.kind, zone: r.zone, x: r.x, y: r.y, z: r.z, haywire: r.haywire, bars: r.bars, bonks: r.bonks, stunned: r.stunned, spin: r.spin })),
    get gifts() { return gifts.map(g => ({ key: g.key, type: g.type, x: g.x, z: g.z })); },
    get shown() { return shown; }, meshes,
    set(id, fields) { const r = get(id); if (r) Object.assign(r, fields); return !!r; },
    giftClock(s) { giftT += s; },
  };
}
