/* Island life in the world: the farm, the fishing pier, pets that walk with the hero, villagers' errands, Flame buying crops
   and fish, and the sticker book. The rules live in farm.js, fishing.js, pets.js, errands.js, goods.js and stickers.js; this
   file draws and wires them. Everything is built only while the hero is near (BUILD_R), so the village keeps its frame rate.
   Talk: standing at a bed, by Sprout or on the pier's end shows the talk panel with buttons (ids 'life:...'). */
import { B, H } from './world.js';
import { FARM, BEDS, BEDS_N, SPROUT, CROPS, cropOf, cropWords, bedCentre, bedState, stageOf, leftText, plant, water, waterAll, harvest, doctor, doctorDue, thirstyBeds } from './farm.js';
import { PIER, CAST_SPOT, BOBBER, FISH_R, BITE_WINDOW, biteDelay, rollFish, isBig, landFish, bigOutcome, bigElement, fishOf, FISH } from './fishing.js';
import { feed, canFeed, owns, walkWith, petName, favLine, favOf, FEED_N } from './pets.js';
import { errandTalk, deliver, NAMES as ASKER_NAMES } from './errands.js';
import { goodsHeld, goodsLine, goodName, haveOf, sellGoods } from './goods.js';
import { stickerPages, markLooked, freshCount } from './stickers.js';
import { setTalkExtra } from './village.js';
import { blockWords } from './economy.js';
import { makeLifePanel, makeBookButton } from './lifepanel.js';
import { addMark } from './minimap-rules.js';

/* on the map: the farm and the pier (across the bridge) */
const across = s => !!s && !!s.unlocks && s.unlocks.bridge.length >= 6;
addMark({ id: 'farm', name: 'Farm', icon: '🥕', x: FARM.cx, z: FARM.cz, open: across });
addMark({ id: 'pier', name: 'Fishing pier', icon: '🎣', x: CAST_SPOT.x, z: PIER.z0 + 1, open: across });

export const BUILD_R = 34;
const BED_R = 1.9, SPROUT_R = 2.3;

/* before the chunks are built: flatten the farm, dig the beds, lay the pier (and drop grass decor that would float or sit on a bed) */
export function applyLife(world, info) {
  for (let z = FARM.z0; z <= FARM.z1; z++) for (let x = FARM.x0; x <= FARM.x1; x++) {
    for (let y = 6; y < H; y++) world.set(x, y, z, 0);
    world.set(x, 5, z, B.GRASS); world.set(x, 4, z, B.DIRT);
  }
  for (const b of BEDS) for (let dz = 0; dz < 2; dz++) for (let dx = 0; dx < 2; dx++) world.set(b.x0 + dx, 5, b.z0 + dz, B.DIRT);
  for (let z = PIER.z0; z <= PIER.z1; z++) for (let x = PIER.x0; x <= PIER.x1; x++) {
    for (let y = PIER.y + 1; y < H; y++) world.set(x, y, z, 0);
    world.set(x, PIER.y, z, B.PLANKS);
    if ((z - PIER.z0) % 3 === 0 || z === PIER.z1) for (let y = 1; y < PIER.y; y++) if (!world.get(x, y, z)) world.set(x, y, z, B.LOG);
  }
  if (info && Array.isArray(info.decor)) info.decor = info.decor.filter(d => !(d[0] >= FARM.x0 && d[0] <= FARM.x1 && d[2] >= FARM.z0 && d[2] <= FARM.z1)
    && !(d[0] >= PIER.x0 - 1 && d[0] <= PIER.x1 + 1 && d[2] >= PIER.z0 - 1));
}

/* crop looks: parts [w, h, d, x, y, z, colour] on the ground (y 6) */
const LEAF = '#4caf3a', LEAF2 = '#3a8f2e', STEM = '#5a9a3a', SOIL = '#5a3a22';
const READY = {
  carrot: [[0.16, 0.55, 0.16, -0.14, 0.28, 0, LEAF], [0.16, 0.45, 0.16, 0.14, 0.22, 0.1, LEAF2], [0.4, 0.22, 0.4, 0, 0.08, 0, '#f08a24']],
  strawberry: [[0.9, 0.3, 0.9, 0, 0.15, 0, LEAF], [0.24, 0.24, 0.24, 0.3, 0.32, 0.25, '#e8343a'], [0.24, 0.24, 0.24, -0.25, 0.32, -0.2, '#e8343a']],
  tomato: [[0.14, 1.0, 0.14, 0, 0.5, 0, STEM], [0.6, 0.3, 0.6, 0, 0.8, 0, LEAF], [0.3, 0.3, 0.3, 0.26, 0.5, 0.15, '#e5452f'], [0.28, 0.28, 0.28, -0.22, 0.68, -0.1, '#e5452f']],
  sunflower: [[0.14, 1.5, 0.14, 0, 0.75, 0, STEM], [0.5, 0.12, 0.2, 0.22, 0.7, 0, LEAF], [0.75, 0.75, 0.14, 0, 1.6, 0, '#ffcf3a'], [0.34, 0.34, 0.2, 0, 1.6, 0.02, '#7a4a22']],
  corn: [[0.22, 1.4, 0.22, 0, 0.7, 0, LEAF2], [0.6, 0.1, 0.2, -0.22, 0.6, 0, LEAF], [0.24, 0.55, 0.24, 0.2, 0.9, 0, '#f2d34a']],
  potato: [[0.85, 0.5, 0.85, 0, 0.25, 0, LEAF], [0.34, 0.24, 0.34, 0.42, 0.12, 0.32, '#c99a5e']],
  pumpkin: [[0.45, 0.08, 0.45, -0.45, 0.04, 0.35, LEAF], [0.85, 0.58, 0.85, 0, 0.29, 0, '#ff8a1f'], [0.12, 0.22, 0.12, 0, 0.68, 0, STEM]],
  watermelon: [[0.45, 0.08, 0.45, 0.45, 0.04, -0.35, LEAF], [1.0, 0.62, 0.7, 0, 0.31, 0, '#3fa34a'], [1.02, 0.64, 0.14, 0, 0.31, 0, '#2a7a32']],
};
const fruitCol = id => READY[id][READY[id].length - 1][6];
function stageParts(crop, stage) {
  const mound = [0.8, 0.1, 0.8, 0, 0.05, 0, SOIL];
  if (stage === 0) return [mound];
  if (stage === 1) return [mound, [0.1, 0.32, 0.1, 0, 0.2, 0, LEAF], [0.32, 0.07, 0.12, 0, 0.34, 0, LEAF]];
  if (stage === 2) return [mound, [0.14, 0.65, 0.14, 0, 0.33, 0, LEAF2], [0.55, 0.22, 0.55, 0, 0.55, 0, LEAF], [0.2, 0.2, 0.2, 0.22, 0.32, 0.1, fruitCol(crop)]];
  return READY[crop];
}
const PET_OFFSET = 0.9;   // radians round from straight behind (Chowdie trails straight behind)

/* ctx: { THREE, scene, camera, player, hud, getSave, commit, floorAt, walkTo, burst, spell, paused, level, quest, questRight,
   critters, makeVillager, animateCritter, reduceMotion, moneyText, day, talking, hop } */
export function createLife(ctx) {
  const { THREE, scene, player, hud, reduceMotion } = ctx;
  const save = () => ctx.getSave();
  const lv = () => (ctx.level() === 'p3' ? 'p3' : 'p1');
  const money = c => ctx.moneyText(c, lv());
  let skew = 0;   // test only: the farm clock runs this many ms ahead
  const now = () => Date.now() + skew;
  const commit = s => { if (s) ctx.commit(s); return s; };
  const toast = (m, s = 3) => hud.toast(m, s);
  const pop = (x, y, z, n = 14) => ctx.burst(new THREE.Vector3(x, y, z), n);
  const near = (p, r) => Math.hypot(player.x - p.x, player.z - p.z) <= r;

  /* ---------- shared bits ---------- */
  const unit = new THREE.BoxGeometry(1, 1, 1);
  const matCache = {};
  const mat = col => matCache[col] || (matCache[col] = new THREE.MeshLambertMaterial({ color: col }));
  const box = (parent, w, h, d, x, y, z, col) => { const m = new THREE.Mesh(unit, mat(col)); m.scale.set(w, h, d); m.position.set(x, y, z); m.castShadow = true; parent.add(m); return m; };
  const hitMat = new THREE.MeshBasicMaterial({ visible: false });
  function signTex(title, sub, col) {
    const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d');
    g.fillStyle = '#8e5a2c'; g.fillRect(0, 0, 256, 128); g.fillStyle = '#fff4dc'; g.fillRect(8, 8, 240, 112); g.fillStyle = col; g.fillRect(8, 8, 240, 16);
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#3b2414';
    g.font = '900 40px "Trebuchet MS", system-ui, sans-serif'; g.fillText(title, 128, 60, 230);
    g.font = '800 24px "Trebuchet MS", system-ui, sans-serif'; g.fillStyle = '#6b4423'; g.fillText(sub, 128, 98, 230);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  }
  function addSign(parent, x, z, rot, title, sub, col) {
    const y = ctx.floorAt(x, z, 9) ?? 6, wood = mat('#8e5a2c');
    box(parent, 0.16, 1.9, 0.16, x, y + 0.95, z, '#8e5a2c');
    const face = new THREE.MeshLambertMaterial({ map: signTex(title, sub, col), emissive: 0xffffff, emissiveIntensity: 0.15 });
    const b = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.1, 0.1), [wood, wood, wood, wood, face, wood]); b.position.set(x, y + 2.1, z); b.rotation.y = rot; parent.add(b);
  }
  function nameTag(text) {
    const c = document.createElement('canvas'); c.width = 256; c.height = 64; const g = c.getContext('2d');
    g.fillStyle = 'rgba(255,246,230,0.92)'; g.strokeStyle = '#8e5a2c'; g.lineWidth = 6;
    g.beginPath(); g.roundRect ? g.roundRect(6, 6, 244, 52, 20) : g.rect(6, 6, 244, 52); g.fill(); g.stroke();
    g.fillStyle = '#3b2414'; g.font = '900 34px "Trebuchet MS", system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 128, 33, 236);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false })); s.scale.set(1.6, 0.4, 1); s.renderOrder = 4; return s;
  }

  /* ---------- the farm (built near) ---------- */
  const farm = new THREE.Group(); farm.name = 'farm';
  const beds = BEDS.map(b => {
    const holder = new THREE.Group(); holder.position.set(b.x0 + 1, 6, b.z0 + 1); farm.add(holder);
    const hit = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.2, 2.1), hitMat); hit.position.set(b.x0 + 1, 6.5, b.z0 + 1); hit.userData.bed = b.i; farm.add(hit);
    return { ...b, holder, hit, key: '', marker: null };
  });
  addSign(farm, FARM.x0 + 0.6, FARM.z0 + 1.2, Math.PI / 2, 'Farm', 'Plant, water, wait!', '#47a33a');
  const sprout = ctx.makeVillager({ id: 'sprout', animal: 'goat', fur: '#f3e0b5', furD: '#dcc294', patch: '#6aa955', horn: '#d8b878', hoof: '#4a3322', nose: '#f0a59a' });
  sprout.root.position.set(SPROUT.x, 6, SPROUT.z); sprout.root.rotation.y = Math.PI / 2; farm.add(sprout.root);
  const can = new THREE.Group(); box(can, 0.4, 0.35, 0.3, 0, 0, 0, '#3fa8e0'); box(can, 0.4, 0.06, 0.06, 0.32, 0.08, 0, '#3fa8e0'); can.visible = false; farm.add(can);
  let canT = 0, farmBuilt = false;
  function drawBed(bd, s, t) {
    const b = s.farm.beds[bd.i], st = bedState(b, t), stage = b ? stageOf(b, t) : -1;
    const key = b ? `${b.crop}:${stage}:${st}` : '';
    if (key === bd.key) return;
    bd.key = key; bd.holder.clear(); bd.marker = null;
    if (!b) return;
    for (const [w, h, d, x, y, z, col] of stageParts(b.crop, stage)) box(bd.holder, w * (stage === 3 ? 1.25 : 1), h * (stage === 3 ? 1.25 : 1), d * (stage === 3 ? 1.25 : 1), x, y * (stage === 3 ? 1.25 : 1), z, col);
    if (st === 'thirsty') bd.marker = box(bd.holder, 0.22, 0.3, 0.22, 0, 1.3, 0, '#3fa8e0');
    if (st === 'ready') bd.marker = box(bd.holder, 0.26, 0.26, 0.26, 0, 2.3, 0, '#ffcf3a');
  }

  /* ---------- the pier (the deck is voxels; the rod, line and bobber are built near) ---------- */
  const pier = new THREE.Group(); pier.name = 'pier';
  addSign(pier, PIER.x0 - 1.2, PIER.z0 - 0.6, Math.PI / 2, 'Fishing Pier', 'Cast, wait, tap!', '#3fa8e0');
  const bobber = new THREE.Group(); box(bobber, 0.32, 0.2, 0.32, 0, 0.1, 0, '#e6494f'); box(bobber, 0.32, 0.16, 0.32, 0, -0.08, 0, '#ffffff');
  const bobHit = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.4, 1.4), hitMat); bobber.add(bobHit);
  bobber.position.set(BOBBER.x, 4.62, BOBBER.z); bobber.visible = false; pier.add(bobber);
  const rod = new THREE.Mesh(unit, mat('#8e5a2c')); rod.scale.set(0.06, 0.06, 2.2); rod.rotation.order = 'YXZ'; rod.visible = false; pier.add(rod);
  const lineGeo = new THREE.BufferGeometry(); lineGeo.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(6), 3));
  const line = new THREE.Line(lineGeo, new THREE.LineBasicMaterial({ color: 0xf6f6f6 })); line.frustumCulled = false; line.visible = false; pier.add(line);
  let pierBuilt = false;
  const fishing = { state: 'idle', t: 0, hooked: null };
  const PIER_MID = { x: (PIER.x0 + PIER.x1 + 1) / 2, z: (PIER.z0 + PIER.z1) / 2 };

  /* ---------- pets ---------- */
  const tags = {};
  let walkingWas = save().pets ? save().pets.walking : null;
  function follow(c, dt) {
    const s = save();
    if (!s.pets || s.pets.walking !== c.id) return false;
    const a = player.face + Math.PI + PET_OFFSET, tx = player.x + Math.sin(a) * 1.7, tz = player.z + Math.cos(a) * 1.7;
    const dx = tx - c.x, dz = tz - c.z, d = Math.hypot(dx, dz);
    if (d > 12) { c.x = tx; c.z = tz; }
    else if (d > 0.4 && !ctx.paused()) { const sp = Math.min(d, (d > 3 ? 7 : 4.5) * dt); c.x += dx / d * sp; c.z += dz / d * sp; c.face = Math.atan2(dx, dz); c.speed01 = Math.min(1, d / 2); }
    else c.speed01 = Math.max(0, (c.speed01 || 0) - dt * 4);
    const f = ctx.floorAt(c.x, c.z, player.y + 1.6);
    c.y += ((f ?? player.y) - c.y) * Math.min(1, dt * 10);
    c.tx = c.x; c.tz = c.z;
    return true;
  }
  function syncPets() {
    const w = save().pets ? save().pets.walking : null;
    if (w !== walkingWas) {
      const old = ctx.critters.find(c => c.id === walkingWas);
      if (old) { old.x = old.tx = old.home.x; old.z = old.tz = old.home.z; old.y = ctx.floorAt(old.x, old.z, 12) ?? 6; }
      walkingWas = w;
    }
    for (const c of ctx.critters) {
      const on = c.id === w;
      if (on && Math.hypot(c.x - player.x, c.z - player.z) > 20) { c.x = c.tx = player.x - Math.sin(player.face) * 1.7; c.z = c.tz = player.z - Math.cos(player.face) * 1.7; c.y = player.y; }   // a walking pet is never left behind (a reload, a knock-back)
      if (on && !tags[c.id]) { tags[c.id] = nameTag(c.name); scene.add(tags[c.id]); }
      if (tags[c.id]) { tags[c.id].visible = on && c.rig.root.visible; if (on) tags[c.id].position.set(c.x, c.y + 1.45, c.z); }
    }
  }
  /* a tap on a critter in reach: its favourite crop, if the child has one (else the critter's gift goes on as before) */
  function critterTap(c) {
    const s = save();
    if (!canFeed(s, c.id)) return null;
    const r = feed(s, c.id);
    if (!r) return null;
    commit(r.save); c.hop = 0.6; pop(c.x, c.y + 1, c.z, 12); ctx.quest('feed');
    const crop = cropOf(favOf(c.id)), food = crop.single || crop.name.toLowerCase();
    if (r.adopted) toast(`${c.name} is your pet now! ${c.name} will walk with you.`, 5);
    else if (r.treat) toast(`${c.name} loves the ${food}!`, 3);
    else toast(`${c.name} loves the ${food}! Feed ${c.name} ${FEED_N - r.fed} more to make friends.`, 4);
    return r.adopted ? 'adopted' : 'fed';
  }

  /* ---------- the panel (seeds, Flame's goods, the sticker book) ---------- */
  let panel = null;   // { kind: 'seeds' | 'goods' | 'book', bed, page, result }
  const ui = makeLifePanel({ onAct: (a, arg) => act(a, arg) });
  const book = makeBookButton({ onTap: () => openBook() });
  function view() {
    if (!panel) return null;
    const s = save();
    if (panel.kind === 'seeds') return { title: 'Pick a seed', say: 'Seeds are free. Water them, then they grow.', result: panel.result,
      rows: CROPS.map(c => ({ id: c.id, pic: { shape: 'crop', color: fruitCol(c.id), color2: LEAF }, name: c.name, line: `${c.mins} min to grow`,
        note: `Sells for ${money(c.price[lv()])} each`, buttons: [{ label: 'Plant', act: 'sow', arg: c.id }] })) };
    if (panel.kind === 'goods') {
      const held = goodsHeld(s);
      return { title: 'Flame buys crops and fish', say: held.length ? '' : 'You have no crops or fish to sell yet.', result: panel.result,
        rows: held.map(id => { const n = haveOf(s, id), f = fishOf(id);
          return { id, pic: f ? { shape: 'fish', color: f.color, color2: f.color2 } : { shape: 'crop', color: fruitCol(id), color2: LEAF }, name: `${goodName(id)}: you have ${n}`,
            line: goodsLine(lv(), id, n), buttons: [{ label: 'Sell 1', act: 'sell1', arg: id, ghost: true }, { label: 'Sell all', act: 'sellall', arg: id }] }; }) };
    }
    const pages = stickerPages(s), pg = pages.find(p => p.id === panel.page) || pages[0];
    return { title: 'Sticker book', tabs: pages.map(p => ({ id: p.id, label: `${p.title} ${p.found}/${p.total}`, on: p.id === pg.id })),
      say: pg.id === 'pets' ? 'Feed a critter its favourite crop three times.' : `You found ${pg.found} of ${pg.total}.`, result: panel.result,
      rows: pg.items.map(it => ({ id: it.id, pic: it.pic, off: !it.found, fresh: it.fresh, name: it.found || pg.id !== 'fish' ? it.name : '???', note: it.note,
        buttons: it.pet && it.found ? [s.pets.walking === it.pet ? { label: 'Rest', act: 'rest', arg: it.pet, ghost: true } : { label: 'Walk', act: 'walk', arg: it.pet }] : [] })) };
  }
  const render = () => ui.render(view());
  function openPanel(p) { if (ctx.paused()) return false; panel = p; hud.hideTalk(); shown = null; render(); return true; }
  function closePanel() { if (!panel) return; panel = null; render(); }
  function openBook(page) {
    const pages = stickerPages(save());
    const pg = page || (pages.find(p => p.items.some(i => i.fresh)) || pages[0]).id;
    if (!openPanel({ kind: 'book', page: pg, result: '' })) return false;
    commit(markLooked(save(), pg)); render(); return true;
  }
  const openGoods = () => openPanel({ kind: 'goods', result: '' });

  /* ---------- farm actions ---------- */
  function newSticker(name) { toast(`New sticker: ${name}!`, 3); }
  function bedHere() { let best = null, bd = BED_R; for (const b of BEDS) { const c = bedCentre(b.i), d = Math.hypot(player.x - c.x, player.z - c.z); if (d <= bd) { bd = d; best = b.i; } } return best; }
  function doPlant(i, cropId) {
    const s = plant(save(), i, cropId, now());
    if (!s) return false;
    commit(s); const c = bedCentre(i); pop(c.x, 6.4, c.z, 8);
    toast(`You planted ${cropOf(cropId).name.toLowerCase()} seeds. Now water them!`, 3);
    return true;
  }
  function doWater(i) {
    const s = i === 'all' ? waterAll(save(), now()) : water(save(), i, now());
    if (!s) return false;
    commit(s); canT = 1;
    const c = i === 'all' ? { x: player.x, z: player.z } : bedCentre(i); can.position.set(c.x - 0.6, 7.3, c.z); can.visible = true;
    toast('Splash! Now it can grow.', 2.5);
    return true;
  }
  function doHarvest(i) {
    const r = harvest(save(), i, now());
    if (!r) return false;
    commit(r.save); const c = bedCentre(i); pop(c.x, 6.8, c.z, 20);
    toast(`You picked ${cropWords(r.crop, r.n)}!`, 3);
    if (r.first) setTimeout(() => newSticker(cropOf(r.crop).name), 1600);
    ctx.quest('harvest');
    return true;
  }
  function doDoctor(i) {
    if (!doctorDue(save(), i, now()) || !ctx.spell) return false;
    return ctx.spell.open({ element: 'earth', title: 'Plant doctor', runLabel: 'Stop', spellLines: false, onDone: res => {
      ctx.questRight(res);
      const r = doctor(save(), i, now(), res);
      if (r.sped) { commit(r.save); const c = bedCentre(i); pop(c.x, 7, c.z, 16); toast(r.sped === 'ready' ? 'The plant doctor helped! It is ready to pick.' : 'Good! It grows faster now.', 3.5); }
      else if (!res.cancelled) toast('Good try! The plant is fine. Ask again later.', 3);
    } });
  }
  function bedTap(i) {
    const c = bedCentre(i);
    if (!near(c, BED_R + 0.4)) { ctx.walkTo(c.x, c.z + 1.4); return 'walk'; }
    const st = bedState(save().farm.beds[i], now());
    if (st === 'empty') return openPanel({ kind: 'seeds', bed: i, result: '' }) ? 'seeds' : 'none';
    if (st === 'thirsty') return doWater(i) ? 'water' : 'none';
    if (st === 'ready') return doHarvest(i) ? 'harvest' : 'none';
    toast(`Growing! Ready in ${leftText(save().farm.beds[i], now())}.`, 3);
    return 'growing';
  }

  /* ---------- fishing ---------- */
  function cast() {
    if (!near(CAST_SPOT, FISH_R) || ctx.paused()) return false;
    if (fishing.state !== 'idle') return false;
    fishing.state = 'wait'; fishing.t = biteDelay(); fishing.hooked = null;
    player.face = Math.atan2(BOBBER.x - player.x, BOBBER.z - player.z);   // look at the water
    toast('Wait for the bobber to dip.', 2.5);
    return true;
  }
  function land(id, big) {
    const r = landFish(save(), id);
    if (!r) return;
    commit(r.save); pop(BOBBER.x, 5.4, BOBBER.z - 2, big ? 30 : 16); ctx.quest('fish');
    toast(big ? `Hooray! A ${fishOf(id).name}! What a big fish!` : `You caught a ${fishOf(id).name}!`, 3.5);
    if (r.first) setTimeout(() => newSticker(fishOf(id).name), 1800);
  }
  function reel() {
    if (fishing.state === 'wait') { toast('Not yet! Wait for the bobber to dip.', 2.5); return 'early'; }
    if (fishing.state !== 'bite') return 'none';
    const id = fishing.hooked; fishing.state = 'idle'; fishing.hooked = null;
    if (isBig(id) && ctx.spell) {
      const el = bigElement(save());
      const ok = ctx.spell.open({ element: el, title: 'A big fish! Answer to reel it in.', runLabel: 'Let it go', spellLines: false, onDone: res => {
        ctx.questRight(res);
        const o = bigOutcome(id, res);
        if (o.big) land(o.id, true);
        else { const r = landFish(save(), o.id); if (r) { commit(r.save); ctx.quest('fish'); toast(`The big fish swam off, but you caught a ${fishOf(o.id).name}!`, 4); if (r.first) setTimeout(() => newSticker(fishOf(o.id).name), 2000); } }
      } });
      if (ok) return 'big';
    }
    land(isBig(id) ? FISH[0].id : id, false);
    return 'caught';
  }
  function updateFishing(dt) {
    if (fishing.state !== 'idle' && !near(CAST_SPOT, FISH_R + 1.5)) { fishing.state = 'idle'; fishing.hooked = null; }
    if (ctx.paused()) return;
    if (fishing.state === 'wait') { fishing.t -= dt; if (fishing.t <= 0) { fishing.state = 'bite'; fishing.t = BITE_WINDOW; fishing.hooked = rollFish(); toast('A bite! Tap Reel in!', 2.5); } }
    else if (fishing.state === 'bite') { fishing.t -= dt; if (fishing.t <= 0) { fishing.state = 'wait'; fishing.t = biteDelay(); toast('It swam off. Wait for the next one!', 2.5); } }
  }

  /* ---------- talk (the panel at the bottom) ---------- */
  let shown = null, spotKey = null;
  function talkModel() {
    const s = save(), t = now();
    if (near(CAST_SPOT, FISH_R)) {
      const st = fishing.state;
      return { key: 'pier', name: 'Fishing Pier', say: st === 'idle' ? 'Cast your line, then wait for the bobber to dip.' : st === 'wait' ? 'Wait for the bobber to dip…' : 'A bite! Reel it in!',
        actions: st === 'idle' ? [{ id: 'life:cast', label: 'Cast', enabled: true }] : [{ id: 'life:reel', label: 'Reel in!', enabled: st === 'bite' }] };
    }
    if (near(SPROUT, SPROUT_R)) {
      const dry = thirstyBeds(s).length, tip = ['bun', 'pip', 'dot', 'shelly'].find(id => !owns(s, id));
      return { key: 'sprout', name: 'Sprout', say: `Plant seeds in the soil and water them. They grow while you play!${tip ? ' ' + favLine(tip) : ''}`,
        actions: dry ? [{ id: 'life:waterall', label: 'Water all', enabled: true }] : [] };
    }
    const i = bedHere();
    if (i === null) return null;
    const b = s.farm.beds[i], st = bedState(b, t), crop = b ? cropOf(b.crop).name : '';
    if (st === 'empty') return { key: 'bed' + i, name: 'Soil bed', say: 'Plant a seed here!', actions: [{ id: 'life:plant', label: 'Plant', enabled: true }] };
    if (st === 'thirsty') return { key: 'bed' + i, name: crop, say: 'The seeds are thirsty. Water them!', actions: [{ id: 'life:water', label: 'Water', enabled: true }] };
    if (st === 'ready') return { key: 'bed' + i, name: crop, say: 'Ready to pick!', actions: [{ id: 'life:harvest', label: 'Pick', enabled: true }] };
    return { key: 'bed' + i, name: crop, say: `Growing! Ready in ${leftText(b, t)}.${b.doc ? '' : ' The plant doctor can help it grow.'}`,
      actions: b.doc ? [] : [{ id: 'life:doctor', label: 'Plant doctor', enabled: true }] };
  }
  function updateTalk() {
    const busy = ctx.talking() || panel || ctx.paused() || hud.levelOpen || hud.heroOpen;
    const m = busy ? null : talkModel();
    if (!m) { if (shown !== null && !busy) hud.hideTalk(); if (shown !== null) shown = null; spotKey = null; return; }
    const k = JSON.stringify(m);
    if (k !== shown || !hud.talkOpen) { shown = k; spotKey = m.key; hud.showTalk({ name: m.name, say: m.say, actions: m.actions }); }
  }
  function talkAct(id) {
    const a = String(id).replace(/^life:/, ''), i = bedHere();
    if (a === 'cast') return cast();
    if (a === 'reel') return reel();
    if (a === 'waterall') return doWater('all');
    if (i === null) return false;
    if (a === 'plant') return openPanel({ kind: 'seeds', bed: i, result: '' });
    if (a === 'water') return doWater(i);
    if (a === 'harvest') return doHarvest(i);
    if (a === 'doctor') return doDoctor(i);
    return false;
  }
  hud.on('talkAction', id => { if (typeof id === 'string' && id.startsWith('life:')) { talkAct(id); shown = null; } });

  /* ---------- villagers: errands, and Flame buys crops and fish ---------- */
  setTalkExtra((id, l, s) => {
    if (id === 'flame') return { ...l, say: l.say + ' And crops and fish!', actions: [...l.actions, { id: 'goods', label: 'Crops and fish', enabled: true }] };
    const t = errandTalk(s, ctx.day(), id);
    if (!t) return l;
    return { ...l, say: l.say ? `${l.say}\n${t.say}` : t.say, actions: t.action ? [...l.actions, t.action] : l.actions };
  });
  function errand(who) {
    const r = deliver(save(), ctx.day(), who);
    if (!r) return false;
    commit(r.save); pop(player.x, player.y + 1.6, player.z, 24); if (ctx.hop) ctx.hop(who);
    toast(`Thank you! Here is ${money(r.paid)} and ${blockWords(r.block, r.n)}.`, 4);   // shown, never voiced
    ctx.quest('errand');
    return true;
  }

  /* ---------- every frame ---------- */
  let tick = 0, t0 = 0;
  function update(dt) {
    t0 += dt;
    const nearFarm = Math.hypot(player.x - FARM.cx, player.z - FARM.cz) <= BUILD_R, nearPier = Math.hypot(player.x - PIER_MID.x, player.z - PIER_MID.z) <= BUILD_R;
    if (nearFarm !== farmBuilt) { farmBuilt = nearFarm; if (nearFarm) scene.add(farm); else { scene.remove(farm); for (const b of beds) b.key = '~'; } }
    if (nearPier !== pierBuilt) { pierBuilt = nearPier; if (nearPier) scene.add(pier); else scene.remove(pier); }
    const s = save();
    if (farmBuilt) {
      const t = now();
      for (const b of beds) {
        drawBed(b, s, t);
        if (b.marker) b.marker.position.y = (bedState(s.farm.beds[b.i], t) === 'ready' ? 2.3 : 1.3) + (reduceMotion ? 0 : Math.sin(t0 * 3 + b.i) * 0.08);
        if (b.marker && !reduceMotion) b.marker.rotation.y += dt * 2;
      }
      sprout.root.rotation.y += ((Math.atan2(player.x - SPROUT.x, player.z - SPROUT.z) - sprout.root.rotation.y + Math.PI * 3) % (Math.PI * 2) - Math.PI) * Math.min(1, dt * 3) * (near(SPROUT, 6) ? 1 : 0);
      ctx.animateCritter(sprout, dt, 0, reduceMotion, t0);
      if (canT > 0) { canT -= dt; can.rotation.z = reduceMotion ? -0.5 : -0.3 - Math.sin(t0 * 10) * 0.2; if (canT <= 0) can.visible = false; }
    }
    updateFishing(dt);
    if (pierBuilt) {
      const on = fishing.state !== 'idle';
      bobber.visible = rod.visible = line.visible = on;
      if (on) {
        const dip = fishing.state === 'bite' ? (reduceMotion ? -0.25 : -0.2 - Math.abs(Math.sin(t0 * 9)) * 0.25) : Math.sin(t0 * 2) * 0.04;
        bobber.position.y = 4.66 + dip;
        const hx = player.x + 0.3, hz = player.z + 0.6, a = Math.atan2(BOBBER.x - hx, BOBBER.z - hz);
        rod.position.set(hx + Math.sin(a) * 1.0, player.y + 1.5, hz + Math.cos(a) * 1.0); rod.rotation.set(-0.5, a, 0);
        rod.updateMatrixWorld();
        const tip = new THREE.Vector3(0, 0, 0.5).applyMatrix4(rod.matrixWorld), arr = lineGeo.attributes.position.array;
        arr[0] = tip.x; arr[1] = tip.y; arr[2] = tip.z; arr[3] = bobber.position.x; arr[4] = bobber.position.y + 0.15; arr[5] = bobber.position.z;
        lineGeo.attributes.position.needsUpdate = true;
      }
    }
    syncPets();
    updateTalk();
    if ((tick -= dt) <= 0) {
      tick = 0.5;
      const show = s.unlocks.bridge.length >= 6 || freshCount(s) > 0 || Object.keys(s.farm.grown).length > 0;
      book.el.hidden = !show; book.setFresh(freshCount(s));
    }
  }

  /* a tap in the world: a bed, the bobber or Sprout. Returns true when it was ours. */
  function tap(ray, nearDist = Infinity) {
    if (ctx.paused() || panel) return false;
    if (pierBuilt && bobber.visible) { const h = ray.intersectObject(bobHit, false)[0]; if (h) { if (near(CAST_SPOT, FISH_R)) reel(); return true; } }
    if (!farmBuilt) return false;
    const hb = ray.intersectObjects(beds.map(b => b.hit), false)[0];
    if (hb && hb.distance < nearDist + 1.5) { bedTap(hb.object.userData.bed); return true; }
    const hs = ray.intersectObject(sprout.root, true)[0];
    if (hs && hs.distance < nearDist + 0.5) { if (!near(SPROUT, SPROUT_R)) ctx.walkTo(SPROUT.x + 1.2, SPROUT.z); return true; }
    return false;
  }

  /* one name for every control: talk buttons, panel buttons, and test-only hooks */
  function act(name, arg) {
    const s = save();
    switch (name) {
      case 'close': closePanel(); return true;
      case 'tab': if (!panel || panel.kind !== 'book') return false; panel.page = arg; panel.result = ''; commit(markLooked(save(), arg)); render(); return true;
      case 'sow': { if (!panel || panel.kind !== 'seeds') return false; const ok = doPlant(panel.bed, arg); closePanel(); return ok; }
      case 'sell1': case 'sellall': {
        if (!panel || panel.kind !== 'goods') return false;
        const n = name === 'sell1' ? 1 : haveOf(s, arg), r = sellGoods(s, lv(), arg, n);
        if (!r) return false;
        commit(r.save); panel.result = `You get ${money(r.cents)}.`; render(); return true;
      }
      case 'walk': case 'rest': {
        const next = walkWith(s, name === 'walk' ? arg : null);
        if (!next) return false;
        commit(next); if (panel) { panel.result = name === 'walk' ? `${petName(arg)} walks with you.` : `${petName(arg)} has a rest at home.`; render(); }
        return true;
      }
      case 'book': return openBook(arg);
      case 'goods': return openGoods();
      case 'bed': return bedTap(arg);
      /* test only */
      case 'clock': skew += Number(arg) || 0; return skew;
      case 'bite': if (fishing.state === 'idle') return false; fishing.state = 'bite'; fishing.t = BITE_WINDOW; fishing.hooked = arg || rollFish(); return fishing.hooked;
      case 'give': { const [id, n] = arg; let next = cropOf(id) ? { ...s, farm: { ...s.farm, bag: { ...s.farm.bag, [id]: (s.farm.bag[id] || 0) + n } } } : null;
        if (fishOf(id)) { next = s; for (let k = 0; k < n; k++) next = landFish(next, id).save; }
        return !!commit(next); }
      default: return talkAct(name);
    }
  }
  function snapshot() {
    const s = save(), t = now();
    return {
      beds: s.farm.beds.map(b => (b ? { crop: b.crop, state: bedState(b, t), stage: stageOf(b, t) } : { crop: null, state: 'empty', stage: -1 })),
      bag: { ...s.farm.bag }, fish: { ...s.fish.bag }, fishing: { state: fishing.state, hooked: fishing.hooked }, pets: JSON.parse(JSON.stringify(s.pets)),
      errands: s.errands ? JSON.parse(JSON.stringify(s.errands)) : null, panel: panel ? { kind: panel.kind, ...view() } : null, talk: spotKey,
      built: { farm: farmBuilt, pier: pierBuilt }, book: !book.el.hidden,
    };
  }
  return { update, tap, act, follow, critterTap, errand, openGoods, openBook, snapshot,
    panelState: { snapshot: () => ({ open: !!panel }), close: () => closePanel() } };
}
