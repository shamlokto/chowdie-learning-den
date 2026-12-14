// Den Island: the loop. Wires the world, the crew, the controls, the HUD, build mode, places and the save together.
import * as THREE from '../vendor/three.module.min.js';
import { makeTextures, makeDecorAtlas, blockIcon, canvas, px, toTexture, paintPictogram, paintItem, BLOCK_TEX, BLOCK_NAMES } from './blocks.js';
import { World, N, H, SEA, WATER_Y, CHUNK, B, BLOCK_ID, generate, makeBlockMaterials, buildChunk, buildDecor, floorAt as worldFloorAt, chunkVisible, applyMine, applyLand, clearLand } from './world.js';
import { CULL_FAR, FOG } from './layout.js';
import { makeChowdie, makeWala, makeFlamecharge, makeRobot, makeCustomer, CUSTOMER_LOOKS, animateCritter, makeMommy, makeFlame, makeVillager, makeDash, makeBaddie, makeBaddieDaddy, makeRoboDaddy } from './characters.js';
import { createBoss } from './boss.js';
// remake D: robots by region and chapter, the Big Bot lairs, the finale at Beacon Top
import { createLairs } from './lairs.js';
import { regionShown, finaleStage, spellOf, robotRegion } from './lair-rules.js';
import { noteSaga, chapterOf } from './saga.js';
import { applyCastOn } from './fight.js';
import { portraitFor } from './portraits.js';
import { createVillage, lineFor } from './village.js';
import { momentLine, startLines, snackDueOn, markSnack, markSeen, heroLine } from './story.js';
import { moneyText } from './economy.js';
import { makeTrade, makeShop } from './market.js';
import { VILLAGERS, BOULDER, CHEST, BOARD, CRITTERS } from './layout.js';
import { inMine, inRoom, pickTier, breakBoulder, LINES, say as mineSay, beat, mineCells, isDug } from './mine.js';
import { createDigging } from './digging.js';
import { createDeepMine, deepLoad } from './deepmine.js';
import { POTIONS, drink, tick as potionTick, mods as potionMods, FIZZ_LINE, GLOW_LINE } from './potions.js';
import { MINE_ROOMS } from './layout.js';
import { setCritterNap, setBossPhase } from './state.js';
import { PLOT, PLOTS, ORIGIN, plotOpen, allPlotCells, loadSave, writeSave, setLevel, setHero, award, starLabel, plotCells, markPassed, dropPotion } from './state.js';
import { makeControls } from './controls.js';
import { makeHud } from './hud.js';
import { makeBuild, filledVoxels } from './build.js';
import { makeGhosts } from './ghost.js';
import { siteDone, finishHouse, finishRepair, filledOf, allNeeds, CHEST_CENTS, checklist, chowdieLine, WHERE, BLUEPRINTS, siteCells } from './sites.js';
import { createRobotPath } from './places/robot-path.js';
import { createHawker } from './places/hawker.js';
import { createRiver } from './places/river.js';
import { createVoice } from './voice.js';
import { createRobots } from './robots.js';
import { robotStage, markSeen as markKindSeen, markSaid, saidOnce, lineText, LINES as QUEST_LINES } from './quest.js';
import { freshBounces, bounce, knockedOut, refill, BOUNCES, CONTACT, bestSword, applyBonk, toolOf, TOOL_NAMES } from './fight.js';
import { VILLAGE, DASH_SPOT } from './layout.js';
import { findPath } from './pathfind.js';
import { markFixed, startQuest, bumpDue, markBumped, SPEAKERS, bossDone } from './quest.js';
import { bossStep, BOSS_PHASES } from './fight.js';
import { ARENA } from './boss.js';   // remake D: the finale arena is Beacon Top
import { bumpOpen } from './sites.js';
import { BADDIE_SPOT, DADDY_SPOT, TOFFEE_BUMP } from './layout.js';
import { createSpellPanel } from './spellpanel.js';
import { elementFor } from './spells/spells.js';
import { applyCast, chowdieHelp, HELP_COOLDOWN, spellFor, standOff } from './fight.js';
import { noteEvent, boardToday, boardLines, questText, today, QUEST_PAY } from './questboard.js';
import { critterGift, napLeft, wanderTarget, CRITTER_REACH } from './critters.js';
import { createMinimap } from './minimap.js';
import { createRumble, addRumble } from './places/rumble.js';   // big fights: the Robot Rumble
import { LEARN, learnPlace, newRound, scoreAnswer, roundBonus, ROUND_N, claimFreeStaff } from './learn.js';
import { createLife, applyLife } from './life.js';   // island life: farm, fishing, pets, errands, sticker book
import { createHowto } from './howto.js';   // the how-to help: the "?" book, first-time cards, pointers
// remake b: the saga (chapters, scenes, the storybook)
import { objective as sagaObjective, markScene, startScenes, pickStaff as sagaPickStaff, ownsStaff, chapterList, storySoFar, chapterInfo } from './saga.js';   // (noteSaga: imported above)
import { SCENES as SAGA_SCENES, STORY_ORDER, sagaLineText } from './saga-lines.js';
import { createStorybook } from './storybook.js';
import { gemSvg } from './art.js';
import { GATE as SAGA_GATE } from './layout.js';
import { helpText } from './howto-rules.js';
import { inHill, LIFT_FOOT } from './deep.js';
import { createPortal } from './portal.js';   // the Den Portal: a door to the Den's lessons, gentle suggestions, the egg
import { createRegionRun } from './regionsrun.js';   // remake A: the Beacon, lair rings, the region the hero is in
import { createBeaconBeam } from './beaconbeam.js';   // beta: the Beacon's light beam and edge marker
import { hatched } from './pets.js';
// remake C: game feel (the title, the objective banner and chapter cards, region music and sounds, loot pickups)
import { createTitle } from './title.js';
import { createObjective } from './objective.js';
import { createTunes } from './tunes.js';
import { sfx, setOn as setSfxOn } from './sfx.js';
import { createLoot } from './loot.js';
import { titleNeeds, comboStep } from './feel-rules.js';
import { POTION_IDS } from './state.js';

const params = new URLSearchParams(location.search);
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const touchy = matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0;
if (touchy) document.body.classList.add('touch');
const quality = params.get('q'); // 'high' | 'low' | null (auto)
let lowEnd = quality === 'low' || (!quality && (navigator.hardwareConcurrency || 4) <= 2);

// ---------- who is playing, and their save ----------
const storage = {
  getItem(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
  setItem(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* blocked: play on without saving */ } },
};
const denUser = storage.getItem('denUser');
let save = loadSave(storage, denUser);
// final: loadSave refunded any old land that needed it; from here on land the child builds is never refunded (kept with the next save)
if (save && save.saga && save.saga.landFixed !== true) save = { ...save, saga: { ...save.saga, landFixed: true } };
const STAR_PATH = 'games/den-island/index.html';

// ---------- renderer ----------
const cv = document.getElementById('world');
const renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' });
let dpr = Math.min(window.devicePixelRatio || 1, 2);
if (lowEnd) dpr = Math.min(dpr, 1.5);
renderer.setPixelRatio(dpr);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = !lowEnd;
renderer.shadowMap.type = THREE.PCFShadowMap;

const scene = new THREE.Scene();
const HORIZON = [0.80, 0.93, 1.0];
scene.fog = new THREE.Fog(new THREE.Color().setRGB(...HORIZON, THREE.SRGBColorSpace), FOG.near, FOG.far);   // ends before CULL_FAR: no chunk pops
const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 600);

// ---------- sky ----------
const sunDir = new THREE.Vector3(0.55, 0.62, 0.42).normalize();
const sky = new THREE.Mesh(new THREE.SphereGeometry(400, 16, 8), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false,
  uniforms: { top: { value: new THREE.Vector3(0.30, 0.62, 0.98) }, horizon: { value: new THREE.Vector3(...HORIZON) }, sea: { value: new THREE.Vector3(0.45, 0.78, 0.9) }, sun: { value: sunDir } },
  vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: `uniform vec3 top, horizon, sea, sun; varying vec3 vD;
    void main(){ float h = vD.y; vec3 c = h > 0.0 ? mix(horizon, top, pow(min(1.0, h * 1.6), 0.7)) : mix(horizon, sea, min(1.0, -h * 6.0));
      float s = max(dot(normalize(vD), sun), 0.0); c += vec3(1.0, 0.85, 0.55) * (pow(s, 24.0) * 0.35 + pow(s, 900.0) * 1.2);
      gl_FragColor = vec4(c, 1.0); }`,
}));
sky.renderOrder = -1;
scene.add(sky);

// blocky clouds
const clouds = new THREE.Group();
{
  const cm = new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0xc8dcff, emissiveIntensity: 0.55, fog: false });
  const r = (a, b) => a + Math.random() * (b - a);
  for (let i = 0; i < 14; i++) {
    const g = new THREE.Group();
    const parts = 2 + (Math.random() * 3 | 0);
    for (let k = 0; k < parts; k++) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(r(5, 11), r(1.2, 2.2), r(4, 8)), cm);
      m.position.set(r(-5, 5), r(0, 1), r(-3, 3)); g.add(m);
    }
    const a = (i / 14) * Math.PI * 2 + r(0, 0.4), d = r(40, 110);
    g.position.set(N / 2 + Math.cos(a) * d, r(30, 42), N / 2 + Math.sin(a) * d);
    clouds.add(g);
  }
  scene.add(clouds);
}

// ---------- lights ----------
const hemi = new THREE.HemisphereLight(0xd6efff, 0x8a7a55, 1.55);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff0d2, 2.5);
sun.position.copy(sunDir).multiplyScalar(60).add(new THREE.Vector3(24, 0, 24));
sun.target.position.set(24, 0, 24);   // the sun and its shadow box follow the camera target (see frame)
sun.castShadow = true;
const sm = touchy || lowEnd ? 1024 : 2048;
sun.shadow.mapSize.set(sm, sm);
Object.assign(sun.shadow.camera, { left: -36, right: 36, top: 36, bottom: -36, near: 10, far: 140 });
sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.04;
scene.add(sun, sun.target);

// ---------- world ----------
const { canvases, textures } = makeTextures();
const world = new World();
const info = generate(world);
addRumble(world);   // big fights: the Robot Rumble ring, in blocks
applyLife(world, info);   // island life: the farm's beds and the pier
applyLand(world, save);   // more-to-do M2: the child's land blocks, before anything is built on them
for (const [x, y, z, type] of allPlotCells(save)) world.set(x, y, z, BLOCK_ID[type]);  // every plot's saved blocks (stored plot-relative) and the blocks on land
const SITES = ['house', 'bridge', 'repair:mango', 'repair:toffee'];   // the ghost builds open in this wave so far
if (save.robotQuest && save.robotQuest.bumped) SITES.push('repair:toffee2');   // wave 3: the Toffee bump, once it has happened
for (const r of SITES.filter(x => x.startsWith('repair:'))) {   // the village houses are generated whole: open the holes not yet filled
  const done = new Set(filledOf(save, r));
  for (const c of siteCells(save, r)) if (!done.has(c.i)) world.set(c.x, c.y, c.z, 0);
}
for (const [x, y, z, type] of filledVoxels(save, SITES)) world.set(x, y, z, BLOCK_ID[type]);   // filled ghost cells
applyMine(world, save);   // wave 2: the boulder once broken, and the dug mine cells
save = deepLoad(world, save);   // the Deep Mine: refilled for today, dug cells open
const mats = makeBlockMaterials(textures);
const chunks = [];
const chunkGroup = new THREE.Group(); scene.add(chunkGroup);
const CN = N / CHUNK;
for (let cz = 0; cz < CN; cz++) for (let cx = 0; cx < CN; cx++) { const g = buildChunk(world, cx, cz, mats); chunks[cz * CN + cx] = g; chunkGroup.add(g); }
/* decor is built per chunk too, so it culls with its chunk */
const decorAtlas = makeDecorAtlas();
const decorChunks = [];
{
  const by = Array.from({ length: CN * CN }, () => []);
  for (const d of info.decor) by[Math.floor(d[2] / CHUNK) * CN + Math.floor(d[0] / CHUNK)].push(d);
  by.forEach((list, i) => { if (!list.length) return; const m = buildDecor(list, decorAtlas); decorChunks[i] = m; scene.add(m); });
}
/* each frame: hide every chunk (and its decor) whose nearest point is beyond CULL_FAR from the camera */
let visibleChunks = 0;
function cullChunks() {
  visibleChunks = 0;
  for (let i = 0; i < chunks.length; i++) {
    const v = chunkVisible(i % CN, Math.floor(i / CN), camera.position.x, camera.position.z, CULL_FAR);
    chunks[i].visible = v; if (decorChunks[i]) decorChunks[i].visible = v;
    if (v) visibleChunks++;
  }
  const homeV = Math.hypot(camera.position.x - HOME_ANCHOR.x, camera.position.z - HOME_ANCHOR.z) <= CULL_FAR + HOME_ANCHOR.r;
  for (const o of homeProps) o.visible = homeV && !o.userData.hiddenByPlace;
  for (const f of farProps) f.o.visible = Math.hypot(camera.position.x - f.x, camera.position.z - f.z) <= CULL_FAR + f.r;
  for (const o of learnSigns) o.visible = Math.hypot(camera.position.x - o.position.x, camera.position.z - o.position.z) <= CULL_FAR;
}
const HOME_ANCHOR = { x: 24, z: 30, r: 18 };   // the home props (stall extras, fence, signs, the question) all sit within r of here
const homeProps = [];
function rebuildAround(x, z) {
  const set = new Set();
  for (const dx of [-1, 0, 1]) for (const dz of [-1, 0, 1]) {
    const cx = Math.floor((x + dx) / CHUNK), cz = Math.floor((z + dz) / CHUNK);
    if (cx >= 0 && cz >= 0 && cx < CN && cz < CN) set.add(cz * CN + cx);
  }
  for (const i of set) {
    const old = chunks[i]; chunkGroup.remove(old); old.children.forEach(m => m.geometry.dispose());
    const g = buildChunk(world, i % CN, Math.floor(i / CN), mats); chunks[i] = g; chunkGroup.add(g);
  }
  if (minimap) minimap.touch(x, z);   // the map repaints that bit of land
}
var minimap = null;
var howto = null;   // the how-to help (howto.js), made once the HUD and the places are up   // the corner map (minimap.js), made once the HUD is up

// water: animated pixel texture on a big plane + a faint second layer for shimmer
const waterTex = textures.water.clone(); waterTex.wrapS = waterTex.wrapT = THREE.RepeatWrapping; waterTex.repeat.set(200, 200); waterTex.needsUpdate = true;
const water = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshPhongMaterial({ map: waterTex, color: 0xe6fbff, transparent: true, opacity: 0.7, shininess: 90, specular: 0x88ccee, depthWrite: false }));
water.rotation.x = -Math.PI / 2; water.position.set(N / 2, WATER_Y, N / 2); water.receiveShadow = true; water.renderOrder = 2;
scene.add(water);
const shimmerTex = textures.water.clone(); shimmerTex.wrapS = shimmerTex.wrapT = THREE.RepeatWrapping; shimmerTex.repeat.set(130, 130); shimmerTex.needsUpdate = true;
const shimmer = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshBasicMaterial({ map: shimmerTex, transparent: true, opacity: 0.1, blending: THREE.AdditiveBlending, depthWrite: false }));
shimmer.rotation.x = -Math.PI / 2; shimmer.position.set(N / 2, WATER_Y + 0.02, N / 2); shimmer.renderOrder = 3;
scene.add(shimmer);
const seabedTex = textures.sand.clone(); seabedTex.wrapS = seabedTex.wrapT = THREE.RepeatWrapping; seabedTex.repeat.set(400, 400); seabedTex.needsUpdate = true;
const seabed = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshLambertMaterial({ map: seabedTex, color: 0x2c7fa6 }));
seabed.rotation.x = -Math.PI / 2; seabed.position.set(N / 2, 0.96, N / 2); scene.add(seabed);
const propsFrom = scene.children.length;   // everything added from here to the characters is a home prop

const addMesh = (parent, geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; parent.add(o); return o; };

// ---------- props: hawker stall extras ----------
function signTexture() {
  const [c, ctx] = canvas(32, 16);
  px(ctx, 0, 0, '#8e5a2c', 32, 16); px(ctx, 1, 1, '#fff4dc', 30, 14);
  px(ctx, 1, 1, '#e6494f', 30, 2);
  // bowl
  px(ctx, 9, 9, '#ff8a3d', 14, 2); px(ctx, 10, 11, '#ff8a3d', 12, 1); px(ctx, 11, 12, '#e86e25', 10, 1); px(ctx, 13, 13, '#c85a1c', 6, 1);
  px(ctx, 10, 8, '#ffe28a', 12, 1); px(ctx, 11, 7, '#ffd24f', 2, 1); px(ctx, 14, 7, '#ffd24f', 2, 1); px(ctx, 17, 7, '#ffd24f', 3, 1);
  px(ctx, 12, 8, '#7bc04f', 2, 1); px(ctx, 18, 8, '#ff6b5e', 2, 1);
  // chopsticks
  for (let i = 0; i < 7; i++) { px(ctx, 18 + i, 7 - i, '#8a4f22'); px(ctx, 20 + i, 7 - i, '#a8642c'); }
  // steam
  for (const x of [12, 15]) { px(ctx, x, 5, '#c4ccd6'); px(ctx, x + 1, 4, '#c4ccd6'); px(ctx, x, 3, '#c4ccd6'); }
  // little stars either side
  px(ctx, 4, 7, '#ffcf3a', 2, 2); px(ctx, 26, 9, '#ffcf3a', 2, 2);
  return toTexture(c, { mips: false });
}
const stallTableMeshes = [];
const woodM = new THREE.MeshLambertMaterial({ map: textures.planks });
const metalM = new THREE.MeshLambertMaterial({ color: 0x9aa4b0 });
{
  const s = info.stall;
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 1.8), new THREE.MeshLambertMaterial({ map: signTexture(), emissive: 0xffffff, emissiveIntensity: 0.12 }));
  sign.position.set(s.x1 + 0.62, 11.0, (s.z0 + s.z1 + 1) / 2); sign.rotation.y = Math.PI / 2; sign.castShadow = true;
  scene.add(sign);
  const red = new THREE.MeshLambertMaterial({ color: 0xe6494f });
  const add = (geo, m, x, y, z) => addMesh(scene, geo, m, x, y, z);
  const stool = (x, z) => { add(new THREE.BoxGeometry(0.14, 0.5, 0.14), metalM, x, 6.25, z); add(new THREE.BoxGeometry(0.5, 0.14, 0.5), red, x, 6.55, z); };
  for (const z of [23.9, 25.5, 27.1]) stool(s.x1 + 0.9, z);
  // table with stools (the Hawker Stall hides it while it is in play, to clear the tray's way)
  const before = scene.children.length;
  add(new THREE.BoxGeometry(0.16, 0.8, 0.16), metalM, 16.5, 6.4, 25.5);
  add(new THREE.BoxGeometry(1.4, 0.12, 1.4), woodM, 16.5, 6.84, 25.5);
  for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) stool(16.5 + dx * 1.1, 25.5 + dz * 1.1);
  stallTableMeshes.push(...scene.children.slice(before));
  // pot + steam and red lanterns
  add(new THREE.BoxGeometry(0.6, 0.45, 0.6), new THREE.MeshLambertMaterial({ color: 0x5a6270 }), s.x0 + 0.5, 7.22, 25.5);
  const lanternM = new THREE.MeshLambertMaterial({ color: 0xe8343a, emissive: 0xff3020, emissiveIntensity: 0.45 });
  const gold = new THREE.MeshLambertMaterial({ color: 0xffcf3a });
  for (const z of [s.z0 - 0.3, s.z1 + 1.3]) {
    add(new THREE.BoxGeometry(0.05, 0.4, 0.05), metalM, s.x1 + 1.6, 8.8, z);
    add(new THREE.BoxGeometry(0.46, 0.5, 0.46), lanternM, s.x1 + 1.6, 8.35, z);
    add(new THREE.BoxGeometry(0.3, 0.08, 0.3), gold, s.x1 + 1.6, 8.64, z);
    add(new THREE.BoxGeometry(0.3, 0.08, 0.3), gold, s.x1 + 1.6, 8.06, z);
  }
}
const steam = [];
{
  const sm = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.6, depthWrite: false });
  for (let i = 0; i < 4; i++) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 0.16), sm); scene.add(p); steam.push({ p, t: i / 4 }); }
}

// ---------- props: the plot fence, the plot's house sign, the level signpost ----------
const fenceCells = new Set();
/* a fence ring one block outside a plot box, with a two-block gate on one side ('s', 'n', 'e'); two InstancedMeshes */
function fenceRing(P, side, open = () => false) {
  const x0 = P.x0 - 1, x1 = P.x0 + P.w, z0 = P.z0 - 1, z1 = P.z0 + P.d;
  const mx = P.x0 + Math.floor(P.w / 2), mz = P.z0 + Math.floor(P.d / 2);
  const gate = new Set(side === 's' ? [`${mx - 1},${z1}`, `${mx},${z1}`] : side === 'n' ? [`${mx - 1},${z0}`, `${mx},${z0}`] : [`${x1},${mz - 1}`, `${x1},${mz}`]);
  const ring = [];
  for (let x = x0; x <= x1; x++) ring.push([x, z0], [x, z1]);
  for (let z = z0 + 1; z < z1; z++) ring.push([x0, z], [x1, z]);
  const posts = ring.filter(([x, z]) => !gate.has(`${x},${z}`) && !open(x, z));
  const mine = new Set(posts.map(([x, z]) => `${x},${z}`));
  mine.forEach(k => fenceCells.add(k));
  const y = P.y0;
  const has = (x, z) => mine.has(`${x},${z}`);
  const rails = [];  // [centre x, centre z, along z?]
  for (const [x, z] of posts) {
    if (has(x + 1, z)) rails.push([x + 1, z + 0.5, false]);
    if (has(x, z + 1)) rails.push([x + 0.5, z + 1, true]);
  }
  /* only the faces anyone sees (fewer triangles in the village view): a post has no bottom; a rail has no ends or bottom */
  const keepFaces = (g, faces) => { const old = Array.from(g.index.array); g.setIndex(faces.flatMap(f => old.slice(f * 6, f * 6 + 6))); g.clearGroups(); return g; };
  const postI = new THREE.InstancedMesh(keepFaces(new THREE.BoxGeometry(0.2, 1.0, 0.2), [0, 1, 2, 4, 5]), woodM, posts.length);
  const railI = new THREE.InstancedMesh(keepFaces(new THREE.BoxGeometry(1.0, 0.12, 0.08), [2, 4, 5]), woodM, rails.length * 2);
  const m4 = new THREE.Matrix4(), one = new THREE.Vector3(1, 1, 1), up = new THREE.Vector3(0, 1, 0);
  const flat = new THREE.Quaternion(), turned = new THREE.Quaternion().setFromAxisAngle(up, Math.PI / 2);
  posts.forEach(([x, z], i) => postI.setMatrixAt(i, m4.compose(new THREE.Vector3(x + 0.5, y + 0.5, z + 0.5), flat, one)));
  rails.forEach(([cx, cz, alongZ], i) => {
    for (const [k, hy] of [[0, 0.35], [1, 0.75]]) railI.setMatrixAt(i * 2 + k, m4.compose(new THREE.Vector3(cx, y + hy, cz), alongZ ? turned : flat, one));
  });
  for (const im of [postI, railI]) { im.castShadow = true; im.receiveShadow = true; im.instanceMatrix.needsUpdate = true; scene.add(im); }
  return [postI, railI];
}
fenceRing(PLOT, 's', (x, z) => (x === PLOT.x0 - 1 && z <= PLOT.z0 + 3) || (z === PLOT.z0 - 1 && x <= PLOT.x0 + 1));   // final: no fence through the Hawker Stall's money tray (the plot grew under it)
function houseTexture() {  // a little house pictogram (no words)
  const [c, ctx] = canvas(16, 16);
  px(ctx, 0, 0, '#8e5a2c', 16, 16); px(ctx, 1, 1, '#fff4dc', 14, 14);
  for (let i = 0; i < 6; i++) px(ctx, 7 - i, 2 + i, '#d0613f', 2 + i * 2, 1);   // roof
  px(ctx, 3, 8, '#f6d9a4', 10, 6);                                                // walls
  px(ctx, 7, 10, '#8e5a2c', 2, 4);                                                // door
  px(ctx, 4, 9, '#9fdcef', 2, 2); px(ctx, 10, 9, '#9fdcef', 2, 2);                // windows
  px(ctx, 11, 3, '#7d2f1f', 1, 3);                                                // chimney
  px(ctx, 1, 14, '#78c850', 14, 1);
  return toTexture(c, { mips: false });
}
{
  const s = info.plotSign, y = PLOT.y0;
  addMesh(scene, new THREE.BoxGeometry(0.14, 1.2, 0.14), woodM, s.x, y + 0.6, s.z);
  const face = new THREE.MeshLambertMaterial({ map: houseTexture(), emissive: 0xffffff, emissiveIntensity: 0.1 });
  addMesh(scene, new THREE.BoxGeometry(1.0, 1.0, 0.1), [woodM, woodM, woodM, woodM, face, woodM], s.x, y + 1.5, s.z + 0.05);
}
const signpost = new THREE.Group();
let signGem = null;
{
  const s = info.signpost, y = world.top(Math.floor(s.x), Math.floor(s.z));
  signpost.position.set(s.x, y, s.z);
  addMesh(signpost, new THREE.BoxGeometry(0.18, 2.3, 0.18), woodM, 0, 1.15, 0);
  // two arrow boards (one each way), in the two level colours: a choice of paths, no words
  const arrow = (col, dir, h) => {
    const m = new THREE.MeshLambertMaterial({ color: col });
    const g = new THREE.Group(); g.position.set(0.55 * dir, h, 0); signpost.add(g);
    addMesh(g, new THREE.BoxGeometry(0.9, 0.36, 0.08), m, 0, 0, 0);
    const tip = addMesh(g, new THREE.BoxGeometry(0.26, 0.26, 0.08), m, 0.45 * dir, 0, 0); tip.rotation.z = Math.PI / 4;
  };
  arrow(0x22b8b0, 1, 1.95); arrow(0xff6b5e, -1, 1.45);
  signGem = addMesh(signpost, new THREE.BoxGeometry(0.3, 0.3, 0.3), new THREE.MeshLambertMaterial({ color: 0xffcf3a, emissive: 0xffb020, emissiveIntensity: 0.3 }), 0, 2.45, 0);
  signpost.rotation.y = 0.35;
  scene.add(signpost);
}

homeProps.push(...scene.children.slice(propsFrom));

/* ---------- more-to-do M2: the free-build plots' fences and signs (hidden beyond CULL_FAR from each plot's middle) ---------- */
const farProps = [];   // { o, x, z, r }
function plotSignTexture(name, sub) {
  const [c, g] = canvas(256, 128);
  g.imageSmoothingEnabled = true;
  g.fillStyle = '#8e5a2c'; g.fillRect(0, 0, 256, 128); g.fillStyle = '#fff4dc'; g.fillRect(8, 8, 240, 112);
  g.fillStyle = '#22b8b0'; g.fillRect(8, 8, 240, 16);
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#3b2414';
  g.font = '900 40px "Trebuchet MS", system-ui, sans-serif'; g.fillText(name, 128, 60);
  g.font = '800 24px "Trebuchet MS", system-ui, sans-serif'; g.fillStyle = '#6b4423'; g.fillText(sub, 128, 98);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
const PLOT_SIGNS = {
  meadow: { x: 25.0, z: 74.4, rot: Math.PI, sub: () => 'Build anything!' },
  garden: { x: 19.6, z: 77.6, rot: Math.PI / 2, sub: () => 'Build anything!' },
  beach: { x: 63.4, z: 33.6, rot: Math.PI / 2, sub: () => (save.unlocks.beach ? 'Build anything!' : 'Deed at the shop') },
};
const plotSignFaces = {};
for (const [id, P] of Object.entries(PLOTS)) {
  const cx = P.x0 + P.w / 2, cz = P.z0 + P.d / 2, r = Math.max(P.w, P.d) / 2 + 4;
  const gardenWay = (x, z) => id === 'meadow' && x === P.x0 - 1 && z >= SAGA_GATE.cells[0][2] - 1 && z <= SAGA_GATE.cells[2][2] + 1;   // final: the meadow fence leaves Pebble's garden gate open
  if (id !== 'garden') for (const o of fenceRing(P, id === 'meadow' ? 'n' : 'e', gardenWay)) farProps.push({ o, x: cx, z: cz, r });
  const sg = PLOT_SIGNS[id], y = floorAt(sg.x, sg.z, 9) ?? 6;
  const face = new THREE.MeshLambertMaterial({ map: plotSignTexture(P.name, sg.sub()), emissive: 0xffffff, emissiveIntensity: 0.15 });
  plotSignFaces[id] = { face, sub: sg.sub() };
  const post = addMesh(scene, new THREE.BoxGeometry(0.16, 1.9, 0.16), woodM, sg.x, y + 0.95, sg.z);
  const board = addMesh(scene, new THREE.BoxGeometry(2.2, 1.1, 0.1), [woodM, woodM, woodM, woodM, face, woodM], sg.x, y + 2.1, sg.z);
  board.rotation.y = sg.rot;
  farProps.push({ o: post, x: sg.x, z: sg.z, r: 1 }, { o: board, x: sg.x, z: sg.z, r: 1 });
}
function syncPlotSigns() {
  for (const [id, f] of Object.entries(plotSignFaces)) {
    const sub = PLOT_SIGNS[id].sub();
    if (sub !== f.sub) { f.sub = sub; f.face.map.dispose(); f.face.map = plotSignTexture(PLOTS[id].name, sub); f.face.needsUpdate = true; }
  }
}

// ---------- characters ----------
/* The child plays the hero (Willis: Wala, Megan: Flamecharge, anyone else picks once); Chowdie is the gaming buddy who follows.
   Until a guest or parent has chosen, Wala stands in. */
const heroOf = s => (s.hero === 'flamecharge' ? 'flamecharge' : 'wala');
let heroName = heroOf(save);
let heroRig = heroName === 'flamecharge' ? makeFlamecharge() : makeWala(); scene.add(heroRig.root);
function setHeroRig(name) {
  if (name === heroName) return;
  scene.remove(heroRig.root);
  heroRig = name === 'flamecharge' ? makeFlamecharge() : makeWala(); scene.add(heroRig.root);
  heroName = name;
}
const chowdie = makeChowdie(); scene.add(chowdie.root);
// remake final: the hero holds a staff once one is owned; its tip glows softly in the staff's colour (3 small meshes)
const STAFF_GLOW = { ice: 0x8fe3ff, fire: 0xffa040, earth: 0x9be36a };
let heroStaff = null;
function updateHeroStaff(t) {
  const st = save.inventory.tools.find(x => /^staff-(ice|fire|earth)$/.test(x)), el = st ? st.slice(6) : null;
  if (heroStaff && (heroStaff.el !== el || heroStaff.rig !== heroRig)) {
    heroStaff.g.removeFromParent(); heroStaff.g.traverse(m => { if (m.isMesh) { m.geometry.dispose(); m.material.dispose(); } }); heroStaff = null;
  }
  if (!heroStaff && el && heroRig.arms && heroRig.arms[1]) {
    const g = new THREE.Group(); g.name = 'heroStaff'; g.position.set(0, -0.36, 0.14);
    const stick = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.8, 0.06), new THREE.MeshLambertMaterial({ color: 0x8e5a2c })); g.add(stick);
    const tip = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.14), new THREE.MeshBasicMaterial({ color: STAFF_GLOW[el], toneMapped: false })); tip.position.y = 0.46; g.add(tip);
    const halo = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.3, 0.3), new THREE.MeshBasicMaterial({ color: STAFF_GLOW[el], transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
    halo.position.y = 0.46; g.add(halo);
    heroRig.arms[1].add(g); heroStaff = { g, halo, el, rig: heroRig };
  }
  if (heroStaff && !reduceMotion) { const k = 1 + 0.18 * Math.sin(t * 3); heroStaff.halo.scale.setScalar(k); heroStaff.halo.material.opacity = 0.22 + 0.12 * Math.sin(t * 3); }
}
const robot = makeRobot(); scene.add(robot.root);
function blob(size) {
  const [c, ctx] = canvas(64, 64);
  const g = ctx.createRadialGradient(32, 32, 4, 32, 32, 30); g.addColorStop(0, 'rgba(30,20,10,0.42)'); g.addColorStop(1, 'rgba(30,20,10,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; m.renderOrder = 1; scene.add(m); return m;
}
const heroBlob = blob(1.2), chowBlob = blob(1.1), robotBlob = blob(1.0);

const SPEED = 4.3;
const player = { x: info.start.x, z: info.start.z, y: 6, vy: 0, face: Math.PI, speed01: 0 };
player.y = floorAt(player.x, player.z, 30) ?? 6;
const compS = { x: player.x + 1.3, z: player.z + 0.4, y: player.y, face: Math.PI, speed01: 0 };
const crumbs = [];

function solid(x, y, z) { return world.get(x, y, z) !== 0; }
function fenced(bx, bz) { return fenceCells.has(`${bx},${bz}`); }
function floorAt(x, z, feet) { return worldFloorAt(world, x, z, feet, fenced); }
function groundTop(x, z) { return world.top(Math.floor(x), Math.floor(z)); }

// ---------- HUD, controls, build ----------
const iconCache = {};
const iconFor = type => iconCache[type] || (iconCache[type] = blockIcon(canvases[BLOCK_TEX[type]]).toDataURL());
const itemIcon = id => (/^(pick|potion|sword|staff|gear)-/.test(id) ? iconCache[id] || (iconCache[id] = paintItem(id).toDataURL()) : null);
const PICK_IDS = ['', 'twig', 'pebble', 'shiny', 'goldpick', 'starpick'];
const showPick = () => { const t = pickTier(save); hud.setPick(t, t ? itemIcon('pick-' + PICK_IDS[t]) : null); };
const hud = makeHud({
  iconFor,
  names: BLOCK_NAMES, reduceMotion,
});
/* wave 3: pre-made clips only (audio/den-island.js); silent when a clip is missing */
const voice = createVoice({ dir: window.DEN_AUDIO_DIR, clips: window.DEN_AUDIO, enabled: hud.voiceOn, helpText });
hud.on('voice', on => voice.setEnabled(on));
const sayLine = id => voice.sayLine(id, save.hero);
const state = {
  get save() { return save; },
  commit(next, opts = {}) {
    if (!next) return save;
    save = next;
    writeSave(storage, denUser, save);
    hud.setCounts(save.counts, opts.pop || null);
    hud.setCoins(save.coins, save.level);
    showPick();
    syncSites(); syncPlotSigns();
    if (typeof digging !== 'undefined' && digging) digging.applySave(save);
    if (toolsReady) syncTools();
    return save;
  },
};
const ghosts = makeGhosts({ THREE, scene, mats, texOf: t => BLOCK_TEX[t], sites: SITES });
const siteCellsOf = siteId => siteCells(save, siteId);
function syncSites() {
  ghosts.sync(save);
  hud.setChecklist(checklist(save).map(r => ({ ...r, where: WHERE[r.type] })));
}
syncSites();
const parts = [];
{
  const g = new THREE.BoxGeometry(0.14, 0.14, 0.14);
  const cols = [0xffcf3a, 0xff6b5e, 0x22b8b0, 0x7fd3ff, 0xffffff];
  for (let i = 0; i < 40; i++) { const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: cols[i % cols.length] })); m.visible = false; scene.add(m); parts.push({ m, v: new THREE.Vector3(), life: 0 }); }
}
function burst(pos, n = 24) {
  let k = 0;
  for (const p of parts) {
    if (p.life > 0) continue;
    p.m.position.copy(pos); p.v.set((Math.random() - 0.5) * 6, 3 + Math.random() * 4, (Math.random() - 0.5) * 6); p.life = 0.9 + Math.random() * 0.4; p.m.visible = true;
    if (++k >= n) break;
  }
}
const covers = (o, x, y, z) => x >= Math.floor(o.x - 0.3) && x <= Math.floor(o.x + 0.3) && z >= Math.floor(o.z - 0.3) && z <= Math.floor(o.z + 0.3)
  && y >= Math.floor(o.y + 0.01) && y <= Math.floor(o.y + 0.01) + 1;
const build = makeBuild({
  THREE, scene, world, mats, hud, reduceMotion, burst, rebuildAround,
  blockId: t => BLOCK_ID[t], texOf: t => BLOCK_TEX[t],
  getSave: () => save, commit: s => state.commit(s),
  occupied: (x, y, z) => covers(player, x, y, z) || covers(compS, x, y, z) || (x === Math.floor(CHEST.x) && y === 8 && z === Math.floor(CHEST.z))
    || VILLAGERS.some(v => x === Math.floor(v.x) && z === Math.floor(v.z) && y <= 8),   // the lookout chest sits in the garden plot; M3: no block on a villager's spot (Pebble stands on the meadow's west edge)
  onLand(x, z, on) { if (on) applyLand(world, save); else clearLand(world, x, z); rebuildAround(x, z); if (on) quest('land'); },
  onPlaced: () => quest('place'),
  names: BLOCK_NAMES, sites: SITES, hero: () => player,
  onFill(siteId, i, next) {
    if (siteId === 'house' && siteDone(next, 'house')) {
      const id = next.house.current;
      const r = finishHouse(next);
      state.commit(r.save);
      if (r.firstTime) { burst(new THREE.Vector3(ORIGIN.x + 3, ORIGIN.y + 5, ORIGIN.z + 2), 40); hud.toast(`Hooray! You finished the ${BLUEPRINTS[id].name}!`, 5); if (id === 'cottage') moment('cottageDone'); }
    }
    if (siteId === 'bridge' && siteDone(next, 'bridge')) {
      const c = siteCellsOf('bridge')[i];
      burst(new THREE.Vector3(c.x + 0.5, c.y + 1.2, c.z + 0.5), 40);
      hud.toast('The bridge is fixed! The village is across.', 5);
      moment('bridgeDone');
    } else if (siteId === 'bridge') moment('plankPlaced');
    if (siteId.startsWith('repair:') && siteDone(next, siteId)) {
      const r = finishRepair(next, siteId);
      if (r.firstTime) {
        state.commit(r.save);
        village.hop(siteId.slice(7));
        hud.toast(`Thank you! Here is ${moneyText(100, save.level === 'p3' ? 'p3' : 'p1')}.`, 5);
        moment('repairDone');
      }
    }
  },
});
let toldBuild = false;
function setBuild(on, take = false) {
  const was = build.on;
  const now = build.setMode(on, take);
  if (now && !was) {
    controls.clearWalk(); if (howto) howto.did('build');
    if (!toldBuild) { toldBuild = true; hud.toast(hud.selected ? 'Tap your plot to build.' : 'Pick a block, then tap your plot.', 3); }
    if (!siteDone(save, 'house')) moment('ghostLook');
  }
  return now;
}
hud.on('build', on => setBuild(on));
hud.on('take', t => setBuild(true, t));
hud.on('select', type => { if (type) setBuild(true, false); });
hud.on('openLevel', () => { if (!active) hud.openLevel(save.level); });
hud.on('level', lvl => {
  panels.forEach(p => p.close());   // a level switch mid-payment charges nothing
  spell.close();                    // and mid-spell casts nothing
  const changed = lvl !== save.level;
  state.commit(setLevel(save, lvl));
  if (changed) { hud.toast(lvl === 'p1' ? 'Primary 1 maths!' : 'Primary 3 maths!', 2.5); newQuestion(); }
  if (save.hero === null) hud.openHero();   // a guest or parent picks a hero once, after the level
});
function chooseHero(h) {
  state.commit(setHero(save, h));
  setHeroRig(heroOf(save));
  return save.hero;
}
hud.on('hero', h => chooseHero(h));

const controls = makeControls({
  THREE, cv, camera, scene, touchy, reduceMotion, groundTop, waterY: WATER_Y,
  onTap: (x, y) => tapAt(x, y),
  route: (x, z) => findPath({ floor: floorAt, from: { x: player.x, z: player.z, y: player.y }, to: { x, z }, up: mod.stepUp - 1, size: N }),   // tap-walks go round walls
  onKey: k => {
    if (hud.heroOpen) return;
    if (hud.levelOpen) { if (k === 'escape' && save.level) hud.closeLevel(); return; }
    if ((k === '?' || k === 'h') && howto) { if (howto.open) howto.closeBook(); else howto.openBook(); return; }
    if (k >= '1' && k <= '5') hud.selectSlot(+k - 1);
    else if (k === 'b') setBuild(!build.on);
    else if (k === 'escape') { if (hud.hintVisible) hud.hideHint(); else setBuild(false); }
  },
});
controls.snap(player);

const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
function tapAt(cx, cy) {
  if (hud.levelOpen || hud.heroOpen) return;
  const r = cv.getBoundingClientRect();
  ndc.set(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  const near = ray.intersectObjects(chunkGroup.children, true)[0];
  const sign = ray.intersectObject(signpost, true)[0];
  /* Chowdie, tapped: where to get the next missing block (free, as often as the child likes) */
  if (village.tap(ray)) return;
  if (!build.on && portal.tap(ray, near ? near.distance : Infinity)) return;   // the Den Portal
  if (!build.on) { const ct = critterAt(ray); if (ct && (!near || ct.d < near.distance + 0.5)) { tapCritter(ct.c); return; } }
  if (active && active.tap && active.tap(ray)) return;   // big fights: a place's own robots
  if (!build.on && life.tap(ray, near ? near.distance : Infinity)) return;   // island life: a soil bed, the bobber, Sprout
  if (boss.tap(ray)) { tapBoss(); return; }
  const rt = robots.tap(ray);   // a gift walks there; a robot: Task 6 and 7 act on it
  if (rt && (!build.on || rt.startsWith('gift:'))) { if (!rt.startsWith('gift:')) tapRobot(rt); return; }
  const buddy = ray.intersectObject(chowdie.root, true)[0];
  if (buddy && (!near || buddy.distance < near.distance)) { hud.toast(chowdieLine(save), 5); return; }
  /* a ghost cell (house plan, bridge) in build mode: fill it, never through a wall */
  if (build.on && !build.take) {
    const g = ghosts.hit(ray, hud.selected, near ? near.distance : Infinity);
    if (g) {
      const want = siteCellsOf(g.siteId)[g.i].type, held = hud.selected;
      if (!build.fill(g.siteId, g.i) && held && held !== want) moment('wrongGhostBlock');
      return;
    }
  }
  /* a place may list pickables: a tap on one walks to it, and the place does the rest when the child stops there */
  if (active && Array.isArray(active.pickables) && active.pickables.length) {
    const pk = ray.intersectObjects(active.pickables, false)[0];
    if (pk && (!near || pk.distance < near.distance + 3)) { if (active.onPick) active.onPick(pk.object); controls.walkTo(pk.object.position.x, pk.object.position.z); return; }
  }
  if (sign && (!near || sign.distance < near.distance)) { if (!active) hud.openLevel(save.level); return; }
  if (!near && build.on && !build.take && hud.selected === 'land') {   // more-to-do M2: a land block on open water (no sea floor under it)
    const t = ray.ray.origin.y > WATER_Y && ray.ray.direction.y < 0 ? (WATER_Y - ray.ray.origin.y) / ray.ray.direction.y : -1;
    if (t > 0) { const p = ray.ray.at(t, new THREE.Vector3()); build.tryPlace(Math.floor(p.x), 5, Math.floor(p.z), 'land'); }
    return;
  }
  if (!near) return;
  const n = near.face.normal;
  const bx = Math.floor(near.point.x - n.x * 0.01), by = Math.floor(near.point.y - n.y * 0.01), bz = Math.floor(near.point.z - n.z * 0.01);
  if (build.on) { build.tap({ x: bx, y: by, z: bz, n: [Math.round(n.x), Math.round(n.y), Math.round(n.z)] }); return; }
  if (deep.tap({ x: bx, y: by, z: bz, n: [Math.round(n.x), Math.round(n.y), Math.round(n.z)] })) return;   // the Deep Mine: dig, the lift, the forge, the bench
  if (digging.tap({ x: bx, y: by, z: bz })) return;   // a mine block: dig it if it is in reach, else walk up to it
  if (n.y > 0.5) controls.walkTo(bx + 0.5, bz + 0.5, by + 1);
}

// ---------- the sample question: walk into the right answer to earn a star block ----------
// P1: the test's sums within 20 (P1SumsQ takes over in the next step). P3: a times-table fact (6 to 9).
const SUMS = [[6, 7], [8, 5], [9, 4], [7, 7], [5, 8]];
const TIMES = [[6, 7], [7, 8], [8, 6], [9, 4], [7, 9]];
let qIndex = 0;
const quiz = { group: new THREE.Group(), star: null, label: null, answers: [], state: 'live', t: 0, a: 0, b: 0, op: '+', ans: 0, lock: 0 };
scene.add(quiz.group); homeProps.push(quiz.group);
function roundRect(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
function labelTexture(text) {
  const [c, ctx] = canvas(512, 200);
  ctx.imageSmoothingEnabled = true;
  ctx.fillStyle = 'rgba(80,40,10,0.35)'; roundRect(ctx, 22, 30, 470, 150, 34); ctx.fill();
  ctx.fillStyle = '#fff6e6'; ctx.strokeStyle = '#8e5a2c'; ctx.lineWidth = 12; roundRect(ctx, 16, 16, 470, 150, 34); ctx.fill(); ctx.stroke();
  ctx.font = '900 104px "Trebuchet MS", "Avenir Next", system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#3b2414'; ctx.fillText(text, 251, 96);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
const ANSWER_COLORS = [['#ff8fa3', '#d9506c'], ['#7fd3ff', '#2f8fcf'], ['#9be38a', '#47a33a']];
function numberTexture(n, k) {
  const [c, ctx] = canvas(64, 64);
  const [light, dark] = ANSWER_COLORS[k];
  ctx.fillStyle = dark; ctx.fillRect(0, 0, 64, 64); ctx.fillStyle = light; ctx.fillRect(4, 4, 56, 56);
  ctx.fillStyle = 'rgba(255,255,255,0.45)'; ctx.fillRect(4, 4, 56, 4); ctx.fillRect(4, 4, 4, 56);
  ctx.imageSmoothingEnabled = true;
  ctx.font = '900 38px "Trebuchet MS", system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.lineWidth = 7; ctx.strokeStyle = '#3b2414'; ctx.strokeText(String(n), 32, 34); ctx.fillStyle = '#fff'; ctx.fillText(String(n), 32, 34);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
function glowTexture() {
  const [c, ctx] = canvas(64, 64);
  const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 32); g.addColorStop(0, 'rgba(255,240,170,0.95)'); g.addColorStop(0.4, 'rgba(255,200,60,0.45)'); g.addColorStop(1, 'rgba(255,200,60,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c);
}
const glowTex = glowTexture();
/* three different whole numbers, one of them the answer (the other two are near misses) */
function choicesFor(ans, near) {
  const pool = [...new Set(near)].filter(v => v > 0 && v !== ans);
  const picks = [];
  while (picks.length < 2 && pool.length) picks.push(pool.splice((Math.random() * pool.length) | 0, 1)[0]);
  return [ans, ...picks].sort((p, q) => p - q);
}
function disposeQuiz() {
  quiz.group.traverse(o => {
    if (o.geometry) o.geometry.dispose();
    for (const m of [].concat(o.material || [])) { if (m.map && m.map !== glowTex) m.map.dispose(); m.dispose(); }
  });
  quiz.group.clear();
}
function setupQuestion() {
  const p3 = save.level === 'p3';
  const [a, b] = (p3 ? TIMES : SUMS)[qIndex % 5];
  const op = p3 ? '×' : '+', ans = p3 ? a * b : a + b;
  Object.assign(quiz, { a, b, op, ans, state: 'live', t: 0, lock: 0 });
  disposeQuiz(); quiz.answers = [];
  const gy = groundTop(info.quiz.x, info.quiz.z - 2);
  const star = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), mats.star.clone());
  star.material.vertexColors = false; star.material.emissiveIntensity = 0.55; star.castShadow = true;
  star.position.set(info.quiz.x + 0.5, gy + 2.4, info.quiz.z - 1.5);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
  glow.scale.setScalar(3.2); star.add(glow);
  quiz.group.add(star); quiz.star = star;
  const label = new THREE.Sprite(new THREE.SpriteMaterial({ map: labelTexture(`${a} ${op} ${b} = ?`), transparent: true }));
  label.scale.set(3.4, 1.33, 1); label.position.set(star.position.x, gy + 4.25, star.position.z);
  quiz.group.add(label); quiz.label = label;
  const near = p3 ? [ans - b, ans + b, ans - a, ans + a, ans + 1, ans - 1] : [ans - 2, ans - 1, ans + 1, ans + 2];
  choicesFor(ans, near).forEach((n, k) => {
    const side = new THREE.MeshLambertMaterial({ map: numberTexture(n, k), emissive: 0xffffff, emissiveIntensity: 0.08 });
    const plain = new THREE.MeshLambertMaterial({ map: numberTexture('', k), emissive: 0xffffff, emissiveIntensity: 0.08 });
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.9, 0.9), [side, side, plain, plain, side, side]);
    const x = info.quiz.x + 0.5 + (k - 1) * 2.6, z = info.quiz.z + 0.5;
    const y = groundTop(x, z) + 0.45;
    m.position.set(x, y, z); m.castShadow = true;
    m.userData = { n, base: new THREE.Vector3(x, y, z), shake: 0, k };
    quiz.group.add(m); quiz.answers.push(m);
  });
}
function newQuestion() { hud.hideHint(); setupQuestion(); }
setupQuestion();

/* the picture hint for the sample question, through DenGame.drawHint */
function quizHint() {
  const { a, b } = quiz;
  if (quiz.op === '×') return { picture: { type: 'array', rows: a, cols: b }, say: `${a} rows of ${b}. Count on in ${b}s.` };
  const fill = 10 - a, rest = b - fill;
  if (fill <= 0 || rest <= 0) return { picture: { type: 'steps', steps: [`${a} + ${b} = ?`, `Count on ${b} from ${a}.`] }, say: 'Count on!' };
  return { picture: { type: 'steps', steps: [`${a} + ${b} = ?`, `${a} + ${fill} = 10`, `10 + ${rest} = ?`] }, say: `${b} is ${fill} and ${rest}. Make 10 first!` };
}

const tmp = new THREE.Vector3();
function updateQuiz(dt, time) {
  quiz.t += dt;
  const bobA = reduceMotion ? 0.03 : 0.15;
  if (quiz.state === 'live') {
    quiz.star.rotation.y += dt * (reduceMotion ? 0.3 : 1.1);
    quiz.star.position.y = groundTop(info.quiz.x, info.quiz.z - 2) + 2.4 + Math.sin(time * 2) * bobA;
    quiz.lock = Math.max(0, quiz.lock - dt);
    for (const m of quiz.answers) {
      const u = m.userData;
      u.shake = Math.max(0, u.shake - dt);
      const sh = u.shake > 0 ? Math.sin(u.shake * 50) * 0.14 * (u.shake / 0.6) : 0;
      m.position.set(u.base.x + sh, u.base.y + Math.sin(time * 2.2 + u.k) * bobA * 0.4 + 0.05, u.base.z);
      m.rotation.y = Math.sin(time * 1.4 + u.k) * 0.15 * (reduceMotion ? 0.2 : 1);
      if (quiz.lock > 0 || quiz.state !== 'live') continue;
      const d = Math.hypot(player.x - u.base.x, player.z - u.base.z);
      if (d < 0.85 && Math.abs(player.y - (u.base.y - 0.45)) < 1.2) answer(m);
    }
  } else if (quiz.state === 'won') {
    const t = Math.min(1, quiz.t / 0.6);
    quiz.star.position.lerp(tmp.set(player.x, player.y + 1.4, player.z), Math.min(1, dt * 8));
    quiz.star.scale.setScalar(1 - t * 0.85);
    quiz.star.rotation.y += dt * 12;
    quiz.label.material.opacity = 1 - t;
    for (const m of quiz.answers) m.scale.setScalar(Math.max(0.01, 1 - t));
    if (quiz.t > 0.6 && quiz.star.visible) quiz.star.visible = false;
    if (quiz.t > 3.2) { qIndex++; setupQuestion(); quiz.state = 'grow'; quiz.t = 0; }
  } else if (quiz.state === 'grow') {
    const t = Math.min(1, quiz.t / 0.5);
    for (const m of [quiz.star, ...quiz.answers]) m.scale.setScalar(Math.max(0.01, t));
    quiz.label.scale.set(3.4 * t + 0.01, 1.33 * t + 0.01, 1);
    if (t >= 1) quiz.state = 'live';
  }
}
function answer(m) {
  const u = m.userData;
  if (u.n === quiz.ans) {
    quiz.state = 'won'; quiz.t = 0;   // state changes first, so this answer can only ever count once
    burst(quiz.star.position.clone(), 30);
    hud.hideHint();
    state.commit(award(save, 'star', 1), { pop: 'star' });
    hud.toast(`Yes! ${quiz.a} ${quiz.op} ${quiz.b} = ${quiz.ans}. A star block!`, 3);
  } else {
    u.shake = 0.6; quiz.lock = 0.9;
    const dx = player.x - u.base.x, dz = player.z - u.base.z, d = Math.hypot(dx, dz) || 1;
    controls.clearWalk();
    for (let k = 0; k < 6; k++) tryMove(player, dx / d * 0.2, dz / d * 0.2);
    const h = quizHint();
    hud.showHint(h.picture, { say: `Not ${u.n}. Try again! ${h.say}` });
  }
}

// ---------- places (Robot Path and others plug in here in later steps) ----------
/* A place is { id, anchor: {x, z}, radius, enter(), leave(), update(dt, time), onWalkInto?(mesh), touchables? }.
   main.js calls enter() when the player comes within radius of anchor and leave() once they are radius + 1 away;
   only one place is active at a time, and build mode is off while one is.
   touchables: an optional array of meshes, read again every frame (so a place may swap it). onWalkInto(mesh) fires once
   when the player walks into one (within 0.85 across, feet within 1.2 of the mesh's base) and again only after the
   player has left that mesh and come back. */
const places = [];
let active = null, touching = null;
const TOUCH_R = 0.85;
function touchedMesh(place) {
  if (!place.onWalkInto || !Array.isArray(place.touchables)) return null;
  for (const m of place.touchables) {
    if (!m || !m.position) continue;
    const half = (m.geometry && m.geometry.parameters && m.geometry.parameters.height ? m.geometry.parameters.height * m.scale.y : 1) / 2;
    if (Math.hypot(player.x - m.position.x, player.z - m.position.z) < (place.touchR || TOUCH_R) && Math.abs(player.y - (m.position.y - half)) < 1.2) return m;
  }
  return null;
}
function updatePlaces(dt, time) {
  if (active) {
    const d = Math.hypot(player.x - active.anchor.x, player.z - active.anchor.z);
    if (d > active.radius + 1) { const p = active; active = null; touching = null; p.leave(); build.block(false); return; }  // +1: no flicker at the edge
    active.update(dt, time);
    if (!active) return;
    const m = touchedMesh(active);
    if (m && m !== touching) { touching = m; active.onWalkInto(m); }   // edge-triggered: once per walk-in
    else if (!m) touching = null;
    return;
  }
  for (const p of places) {
    if (Math.hypot(player.x - p.anchor.x, player.z - p.anchor.z) < p.radius) {
      active = p; touching = null; build.block(true); hud.closeLevel(); controls.clearWalk(); p.enter(); break;
    }
  }
}

// (the corner help text is now the help book and the first-time cards: howto.js)

// ---------- resize ----------
function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h; camera.fov = w < h ? 62 : 50; camera.updateProjectionMatrix();
}
addEventListener('resize', resize); resize();

// ---------- update ----------
function updatePlayer(dt) {
  const { mx: mx0, mz: mz0, mag } = controls.intent(player);
  if (mag > 0.05) {
    const l = Math.hypot(mx0, mz0), mx = mx0 / l, mz = mz0 / l;
    const step = SPEED * mod.speed * mag * dt;
    const ox = player.x, oz = player.z;
    tryMove(player, mx * step, 0, mod.stepUp - 1); tryMove(player, 0, mz * step, mod.stepUp - 1);
    const moved = Math.hypot(player.x - ox, player.z - oz);
    controls.progress(dt, moved, step);
    player.face += angleDiff(Math.atan2(mx, mz), player.face) * Math.min(1, dt * 12);
    player.speed01 = THREE.MathUtils.lerp(player.speed01, moved > 0.001 ? mag : 0, Math.min(1, dt * 10));
  } else player.speed01 = THREE.MathUtils.lerp(player.speed01, 0, Math.min(1, dt * 10));
  settle(player, dt, mod.stepUp - 1);
}
/* up: extra blocks a step may climb (Bouncy Tea: 1) */
function tryMove(o, dx, dz, up = 0) {
  const nx = o.x + dx, nz = o.z + dz;
  const px_ = nx + Math.sign(dx) * 0.3, pz_ = nz + Math.sign(dz) * 0.3;
  if (floorAt(px_, pz_, o.y + up) === null || floorAt(nx, nz, o.y + up) === null) return false;
  o.x = nx; o.z = nz; return true;
}
function settle(o, dt, up = 0) {
  const f = floorAt(o.x, o.z, o.y + up) ?? o.y;
  if (f > o.y) { o.y = Math.min(f, o.y + dt * 9); o.vy = 0; }
  else { o.vy -= 30 * dt; o.y += o.vy * dt; if (o.y <= f) { o.y = f; o.vy = 0; } }
}
const angleDiff = (a, b) => { let d = a - b; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return d; };

function updateCompanion(dt) {
  const last = crumbs[crumbs.length - 1];
  if (!last || Math.hypot(last.x - player.x, last.z - player.z) > 0.35) crumbs.push({ x: player.x, z: player.z, y: player.y });
  if (crumbs.length > 80) crumbs.shift();
  const far = Math.hypot(compS.x - player.x, compS.z - player.z);
  let moving = 0;
  if (far > 1.8 && crumbs.length) {
    while (crumbs.length > 1 && Math.hypot(crumbs[0].x - compS.x, crumbs[0].z - compS.z) < 0.25) crumbs.shift();
    const c = crumbs[0];
    const dx = c.x - compS.x, dz = c.z - compS.z, d = Math.hypot(dx, dz) || 1;
    const sp = Math.min(SPEED * mod.speed * (far > 4 ? 1.4 : 1.05), d / dt);
    compS.x += dx / d * sp * dt; compS.z += dz / d * sp * dt;
    compS.face += angleDiff(Math.atan2(dx, dz), compS.face) * Math.min(1, dt * 10);
    moving = Math.min(1, sp / SPEED);
    if (far > 12) { compS.x = c.x; compS.z = c.z; }
  } else {
    compS.face += angleDiff(player.face, compS.face) * Math.min(1, dt * 3);
  }
  compS.speed01 = THREE.MathUtils.lerp(compS.speed01, moving, Math.min(1, dt * 8));
  const f = floorAt(compS.x, compS.z, compS.y + 0.5);
  const target = f ?? (crumbs[0] ? crumbs[0].y : compS.y);
  compS.y += (target - compS.y) * Math.min(1, dt * 10);
}

let robotHeld = false;   // the Robot Path takes the track over while it is active, so two robots never share it
function updateRobot(dt, time) {
  if (robotHeld) { robotBlob.position.set(robot.root.position.x, groundTop(robot.root.position.x, robot.root.position.z) + 0.02, robot.root.position.z); return; }
  const L = info.loop; const segs = [];
  let total = 0;
  for (let i = 0; i < 4; i++) { const a = L[i], b = L[(i + 1) % 4]; const len = Math.hypot(b[0] - a[0], b[1] - a[1]); segs.push([a, b, len]); total += len; }
  robot.s = (robot.s + dt * 1.6) % total;
  let s = robot.s;
  for (const [a, b, len] of segs) {
    if (s <= len) {
      const t = s / len, x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t;
      robot.root.position.set(x, 6 + Math.abs(Math.sin(time * 12)) * 0.03 * (reduceMotion ? 0 : 1), z);
      const want = Math.atan2(b[0] - a[0], b[1] - a[1]);
      robot.root.rotation.y += angleDiff(want, robot.root.rotation.y) * Math.min(1, dt * 8);
      break;
    }
    s -= len;
  }
  robot.head.rotation.y = Math.sin(time * 1.7) * 0.4;
  robot.bulb.emissiveIntensity = 0.4 + 0.6 * (Math.sin(time * 6) > 0 ? 1 : 0);
  robotBlob.position.set(robot.root.position.x, 6.02, robot.root.position.z);
}

// ---------- adaptive quality ----------
const fpsEl = document.getElementById('fps');
if (params.has('fps')) fpsEl.parentElement.hidden = false;
let frames = 0, fpsT = 0, fps = 60, slowFor = 0, step = 0;
function adapt(dt) {
  frames++; fpsT += dt;
  if (fpsT >= 1) {
    fps = frames / fpsT; frames = 0; fpsT = 0;
    fpsEl.textContent = `${Math.round(fps)} fps`;
    if (quality) return;
    slowFor = fps < 45 ? slowFor + 1 : 0;
    if (slowFor >= 2 && step < 3) {
      slowFor = 0; step++;
      if (step === 1 && renderer.shadowMap.enabled) { renderer.shadowMap.enabled = false; scene.traverse(o => { if (o.material) [].concat(o.material).forEach(m => m.needsUpdate = true); }); }
      else { dpr = Math.max(1, dpr - 0.5); renderer.setPixelRatio(dpr); resize(); }
    }
  }
}

// ---------- ctx: what places get ----------
const ctx = {
  THREE, scene, camera,
  world: { voxels: world, info, mats, textures, canvases, B, rebuildAround, floorAt, groundTop, top: (x, z) => world.top(x, z) },
  player,
  get hero() { return { name: heroName, rig: heroRig }; },
  companion: { name: 'chowdie', state: compS, rig: chowdie },
  hud, state,
  get level() { return save.level || 'p1'; },
  rng: Math.random,
  toast: (msg, secs) => hud.toast(msg, secs),
  showHint: (picture, opts = {}) => hud.showHint(picture, opts),
  bankBonus: (key, note) => (window.DenGame ? window.DenGame.bankStars(STAR_PATH, key, note) : null),
  bankStars: (place, stage) => (window.DenGame ? window.DenGame.bankStars(STAR_PATH, `${place}-stage-${stage}`, starLabel(place, stage)) : null),
  registerPlace(place) { if (place && !places.includes(place)) places.push(place); return place; },
  burst,
  clearWalk: () => controls.clearWalk(),
  makeRobot,
  ambientRobot: { rig: robot, hold(on) { robotHeld = !!on; } },
  makeCustomer, customerLooks: CUSTOMER_LOOKS, animateCritter,
  /* a place frames its own view on enter and gives the player's camera back on leave: stageCam.set({yaw, pitch, dist, focus:{x,z}}) */
  stageCam: {
    saved: null,
    set(c) { const cam = controls.cam; if (!this.saved) this.saved = { yaw: cam.yaw, pitch: cam.pitch, dist: cam.dist }; Object.assign(cam, { yaw: c.yaw, pitch: c.pitch, dist: c.dist, focus: c.focus || null }); },
    focus(f) { controls.cam.focus = f; },
    restore() { const cam = controls.cam; if (this.saved) Object.assign(cam, this.saved); cam.focus = null; this.saved = null; },
  },
  voice, sayLine,
  stallTable: { setVisible(v) { stallTableMeshes.forEach(m => { m.visible = v; m.userData.hiddenByPlace = !v; }); } },
};
/* the village: villagers talk when the child stands near; only a tap on a button acts. Buttons whose panel is not built yet are left off. */
const TALK_WHO = { Baddie: 'baddie', 'Baddie Daddy': 'daddy', 'Immortal Dash': 'owl', Mommy: 'mommy' };
var arriving = false;
const WIRED = new Set(['sell', 'shop', 'give', 'potions', 'staffs', 'learn', 'free-ice', 'free-fire', 'free-earth']);
const trade = makeTrade({
  hud: { toast: (m, s) => hud.toast(m, s), burst: () => burst(new THREE.Vector3(player.x, player.y + 1.6, player.z), 16) },
  getSave: () => save, commit: s => { const sold = s.coins > save.coins, n = blockTotal(save) - blockTotal(s); state.commit(s); if (sold) { moment('firstSale'); if (n > 0) quest('sell', n); } }, level: () => save.level, iconFor, needsOf: allNeeds,
});
/* after a pick is bought: Mommy's line for the first, then Chowdie's (story section 3), through the speech queue */
const PICK_LINES = { 'pick-twig': [LINES.pickTwig, LINES.pickFirst], 'pick-pebble': [LINES.pickPebble], 'pick-shiny': [LINES.pickShiny] };
const shop = makeShop({
  hud: { toast: (m, s) => hud.toast(m, s), burst: () => burst(new THREE.Vector3(player.x, player.y + 1.6, player.z), 24) },
  getSave: () => save, commit: s => state.commit(s), level: () => save.level, itemIcon,
  onBought: id => { hud.hideHint(); (PICK_LINES[id] || []).forEach(l => say(mineSay(l))); },   // a right payment clears the last wrong one's hint
  showHint: h => { if (!hud.showHint(h.picture, { say: h.lines.join(' '), artDir: '../hawker-stall/art' })) hud.toast(h.lines.join(' '), 5); },
});
const fizzShop = makeShop({
  stall: 'fizz',
  hud: { toast: (m, s) => hud.toast(m, s), burst: () => burst(new THREE.Vector3(player.x, player.y + 1.6, player.z), 24) },
  getSave: () => save, commit: s => state.commit(s), level: () => save.level, itemIcon,
  showHint: h => { if (!hud.showHint(h.picture, { say: h.lines.join(' '), artDir: '../hawker-stall/art' })) hud.toast(h.lines.join(' '), 5); },
  onBought: () => { hud.hideHint(); const b = beat(save, 'potion'); if (b.first) { state.commit(b.save); say(mineSay(FIZZ_LINE)); } },
});
/* wave 3: Immortal Dash's staffs. After a first staff of an element, his staff line, once per element. */
const dashShop = makeShop({
  stall: 'dash',
  hud: { toast: (m, s) => hud.toast(m, s), burst: () => burst(new THREE.Vector3(player.x, player.y + 1.6, player.z), 24) },
  getSave: () => save, commit: s => state.commit(s), level: () => save.level, itemIcon,
  showHint: h => { if (!hud.showHint(h.picture, { say: h.lines.join(' '), artDir: '../hawker-stall/art' })) hud.toast(h.lines.join(' '), 5); },
  onBought: id => { hud.hideHint(); const el = (toolOf(id) || {}).element, key = 'staff.dash:' + el; if (el && !saidOnce(save, key)) { state.commit(markSaid(save, key)); sayQuest('staff.dash'); } },
});
const panels = [trade, shop, fizzShop, dashShop];
const village = createVillage({
  THREE, scene, spots: [...VILLAGERS, { id: 'dash', name: 'Immortal Dash', role: 'staffs', x: DASH_SPOT.x, z: DASH_SPOT.z },
    { id: 'baddie', name: 'Baddie', role: 'quest', x: BADDIE_SPOT.x, z: BADDIE_SPOT.z }, { id: 'daddy', name: 'Baddie Daddy', role: 'quest', x: DADDY_SPOT.x, z: DADDY_SPOT.z },
    ...LEARN.map(l => ({ id: l.host, name: l.name, role: 'learn', x: l.hx, z: l.hz }))], animateCritter, reduceMotion, camera, player,
  makeRig: id => (id === 'mommy' ? makeMommy() : id === 'flame' ? makeFlame() : id === 'dash' ? makeDash() : id === 'baddie' ? makeBaddie() : id === 'daddy' ? makeBaddieDaddy() : makeVillager(id)),
  floorAt: (x, z, feet) => floorAt(x, z, feet),
  getSave: () => save, level: () => save.level,
  hud: { ...hud, showTalk: l => hud.showTalk({ ...l, portrait: portraitFor(TALK_WHO[l.name]), actions: l.actions.filter(a => WIRED.has(a.id)) }), hideTalk: () => hud.hideTalk(), toast: (m, s) => hud.toast(m, s) },
  onAction(id, action) { if (villageActions[action]) villageActions[action](id); },
  panelOpen: () => panels.some(p => p.snapshot().open),
  world, rebuildAround, walkTo: (x, z, o) => controls.walkTo(x, z, undefined, o), commit: s => state.commit(s),
  signTexture: toTexture(paintPictogram('pickaxe'), { mips: false }),
  onChest: () => { burst(new THREE.Vector3(player.x, player.y + 1.4, player.z), 40); hud.toast(`You found ${moneyText(CHEST_CENTS, save.level === 'p3' ? 'p3' : 'p1')} in the chest!`, 5); moment('chestOpened'); },
  onGate: () => moment('gateOpened'),
  extraPresent: id => arriving && (id === 'baddie' || id === 'daddy'),
  onTalk: id => { const l = lineFor(id, save, save.level); if (l.voice) { if (l.voice === 'toffee.bump' && !saidOnce(save, 'toffee.bump')) state.commit(markSaid(save, 'toffee.bump')); sayLine(l.voice); } },
  onTalkEnd: id => { if (id === 'digby') { const b = beat(save, 'enter'); if (b.first) state.commit(b.save); } },   // after the welcome: his next line is the workshop
  say: m => say(m),
  onBoulder: () => {   // a pick in reach: the boulder breaks and the mine opens
    const next = breakBoulder(save);
    if (!next) return;
    state.commit(next);
    const cols = applyMine(world, save), seen = new Set();
    for (const [x, z] of cols) { const k = `${Math.floor(x / CHUNK)},${Math.floor(z / CHUNK)}`; if (!seen.has(k)) { seen.add(k); rebuildAround(x, z); } }
    burst(new THREE.Vector3(BOULDER.cells[0][0] + 0.5, 7.5, BOULDER.cells[0][2] + 1), 40);
    say(mineSay(LINES.boulder));
  },
  onClose: () => panels.forEach(p => p.close()),
});
const villageActions = {
  sell: () => trade.open(),
  potions: () => fizzShop.open(),
  staffs: () => dashShop.open(),
  shop: () => { shop.open(); const it = shop.snapshot().items; if (it.length && it.every(i => i.disabled)) moment('buyTooFew'); },
  learn: id => startRound(id),
  'free-ice': () => freeStaff('ice'), 'free-fire': () => freeStaff('fire'), 'free-earth': () => freeStaff('earth'),
};
/* ---------- more-to-do M1: the learning places (a round of ROUND_N questions in the spell panel) ---------- */
let round = null;
function startRound(hostId) {
  const p = LEARN.find(l => l.host === hostId);
  if (!p || spell.snapshot().open || ctx.paused) return false;
  round = newRound(p.id); hud.hideTalk();
  return askNext();
}
function askNext() {
  if (!round || round.done || spell.snapshot().open) return false;
  const p = learnPlace(round.id);
  const ok = spell.open({ element: p.element, title: `${p.name} · ${round.asked + 1} of ${ROUND_N}`, runLabel: 'Stop', spellLines: false, onDone: learnDone });
  if (!ok) round = null;
  return ok;
}
function learnDone(res) {
  if (!round) return;
  questRight(res);
  const r = scoreAnswer(round, save, res);
  round = r.round;
  if (r.paid) { state.commit(r.save, { pop: r.paid }); burst(new THREE.Vector3(player.x, player.y + 1.6, player.z), 12); hud.toast(`Right! +1 ${BLOCK_NAMES[r.paid].toLowerCase()}.`, 1.6); }
  else if (!res.cancelled) hud.toast('Good try! No block for that one.', 1.6);
  if (round.done) {
    const b = roundBonus(round, save);
    if (b.bonus) { state.commit(b.save, { pop: b.bonus }); burst(new THREE.Vector3(player.x, player.y + 1.6, player.z), 30); hud.toast(`Super round! A bonus ${BLOCK_NAMES[b.bonus].toLowerCase()} and ${b.land} land blocks!`, 4); }
    else if (!round.stopped) hud.toast(`Round done! ${round.right} of ${ROUND_N} right first time.`, 4);   // a live value: shown, never voiced
    round = null;
    return;
  }
  setTimeout(askNext, 900);
}
/* Immortal Dash's free first staff */
function freeStaff(el) {
  const next = claimFreeStaff(save, el);
  if (!next) return false;
  state.commit(next); hud.selectTool('staff-' + el);
  burst(new THREE.Vector3(player.x, player.y + 1.6, player.z), 24);
  const key = 'staff.dash:' + el;
  if (!saidOnce(save, key)) { state.commit(markSaid(save, key)); sayQuest('staff.dash'); }
  return true;
}
/* each place's sign: a board with its name and subject on a post (two meshes; hidden beyond CULL_FAR) */
const learnSigns = [];
function learnSignTexture(name, subject, col) {
  const [c, g] = canvas(256, 128);
  g.imageSmoothingEnabled = true;
  g.fillStyle = '#8e5a2c'; g.fillRect(0, 0, 256, 128); g.fillStyle = '#fff4dc'; g.fillRect(8, 8, 240, 112);
  g.fillStyle = col; g.fillRect(8, 8, 240, 16);
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#3b2414';
  g.font = '900 40px "Trebuchet MS", system-ui, sans-serif'; g.fillText(name, 128, 60);
  g.font = '800 26px "Trebuchet MS", system-ui, sans-serif'; g.fillStyle = '#6b4423'; g.fillText(subject, 128, 98);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
for (const l of LEARN) {
  const y = floorAt(l.sx, l.sz, 9) ?? 6, col = { story: '#e6494f', pond: '#ffb020', bugs: '#47a33a' }[l.id];
  const post = addMesh(scene, new THREE.BoxGeometry(0.16, 1.9, 0.16), woodM, l.sx, y + 0.95, l.sz);
  const face = new THREE.MeshLambertMaterial({ map: learnSignTexture(l.name, l.subject, col), emissive: 0xffffff, emissiveIntensity: 0.15 });
  const board = addMesh(scene, new THREE.BoxGeometry(2.2, 1.1, 0.1), [woodM, woodM, woodM, woodM, face, woodM], l.sx, y + 2.1, l.sz);
  board.rotation.y = l.id === 'bugs' ? Math.PI / 2 : -Math.PI / 2;   // facing the square
  learnSigns.push(post, board);
}
/* ---------- more-to-do M3: the quest board (three small quests a day, paid in coins) ---------- */
let boardDate = null;   // test only: __den.boardDay
const day = () => boardDate || today();
const blockTotal = s => Object.values(s.counts).reduce((a, n) => a + n, 0);
function quest(ev, n = 1) {
  const r = noteEvent(save, day(), ev, n);
  if (r.save === save) return;
  state.commit(r.save);
  if (r.done.length) {
    burst(new THREE.Vector3(player.x, player.y + 1.6, player.z), 30);
    hud.toast(`Quest done! ${r.done.map(questText).join(', ')}. +${moneyText(r.paid, save.level === 'p3' ? 'p3' : 'p1')}`, 4);   // shown, never voiced
  }
}
const questRight = res => { if (res && !res.cancelled && (res.firstRight || res.retryRight) && res.element) quest('right:' + res.element); };
function boardTexture() {
  const [c, g] = canvas(256, 192);
  g.imageSmoothingEnabled = true;
  g.fillStyle = '#8e5a2c'; g.fillRect(0, 0, 256, 192); g.fillStyle = '#f3e2bd'; g.fillRect(10, 10, 236, 172);
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#3b2414';
  g.font = '900 30px "Trebuchet MS", system-ui, sans-serif'; g.fillText('Quest Board', 128, 44, 220);
  const notes = ['#ffd166', '#8fd3ff', '#b5e48c'];
  notes.forEach((col, i) => { g.fillStyle = col; g.fillRect(28 + i * 72, 82, 56, 74); g.fillStyle = '#e6494f'; g.beginPath(); g.arc(56 + i * 72, 88, 6, 0, 7); g.fill();
    g.fillStyle = '#6b4423'; for (let k = 0; k < 3; k++) g.fillRect(36 + i * 72, 106 + k * 14, 40, 5); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
{
  const y = floorAt(BOARD.x, BOARD.z, 9) ?? 6, face = new THREE.MeshLambertMaterial({ map: boardTexture(), emissive: 0xffffff, emissiveIntensity: 0.15 });
  const fx = Math.sin(BOARD.rot), fz = Math.cos(BOARD.rot);   // the way the face looks
  for (const k of [-0.9, 0.9]) farProps.push({ o: addMesh(scene, new THREE.BoxGeometry(0.16, 2.4, 0.16), woodM, BOARD.x + fz * k, y + 1.2, BOARD.z - fx * k), x: BOARD.x, z: BOARD.z, r: 1 });
  const b = addMesh(scene, new THREE.BoxGeometry(2.2, 1.65, 0.12), [woodM, woodM, woodM, woodM, face, woodM], BOARD.x, y + 1.75, BOARD.z);
  b.rotation.y = BOARD.rot;
  farProps.push({ o: b, x: BOARD.x, z: BOARD.z, r: 1 });
}
const BOARD_R = 2.4;
let boardShown = null;
function updateBoard() {
  const near = Math.hypot(player.x - (BOARD.x + Math.sin(BOARD.rot) * 0.8), player.z - (BOARD.z + Math.cos(BOARD.rot) * 0.8)) <= BOARD_R && !village.talking && !panels.some(p => p.snapshot().open);
  if (!near) { if (boardShown !== null) { boardShown = null; hud.hideTalk(); } return; }
  const today = boardToday(save, day()); if (today !== save) state.commit(today);   // the day's picks are kept from the first look
  const say = boardLines(save, day(), moneyText(QUEST_PAY[save.level === 'p3' ? 'p3' : 'p1'], save.level === 'p3' ? 'p3' : 'p1')).join('\n');
  if (say !== boardShown || !hud.talkOpen) { boardShown = say; hud.showTalk({ name: 'Quest Board', say: 'Three quests today:\n' + say, actions: [] }); }
}

/* ---------- more-to-do M3: friendly critters out in the new land (tap one in reach: it finds you a block, then naps) ---------- */
const CRITTER_FAR = 30;
const critters = CRITTERS.map(c => {
  const rig = makeVillager(c.look); rig.root.scale.setScalar(0.6); scene.add(rig.root);
  const y = floorAt(c.x, c.z, 12) ?? 6;
  const napAge = save.critterNaps[c.id] ? (Date.now() - save.critterNaps[c.id]) / 1000 : -1;   // a saved nap carries on (the game clock starts at 0)
  return { ...c, rig, home: { x: c.x, z: c.z }, x: c.x, z: c.z, y, tx: c.x, tz: c.z, rest: 1 + Math.random() * 3, face: 0, speed01: 0, last: napAge >= 0 ? -napAge : null, hop: 0 };
});
function updateCritters(dt) {
  for (const c of critters) {
    const vis = Math.hypot(c.x - camera.position.x, c.z - camera.position.z) <= CRITTER_FAR;
    c.rig.root.visible = vis && hatched(save, c.id);   // the Den Portal's egg pet shows once hatched
    if (!vis) continue;
    if (life.follow(c, dt)) { c.rig.root.position.set(c.x, c.y, c.z); c.rig.root.rotation.y = c.face; animateCritter(c.rig, dt, c.speed01, reduceMotion, time); continue; }   // island life: a pet walks with the hero
    const dx = c.tx - c.x, dz = c.tz - c.z, d = Math.hypot(dx, dz);
    if (d < 0.15 || ctx.paused) {
      c.speed01 = 0; c.rest -= dt;
      if (c.rest <= 0) { const t = wanderTarget(c.home); if ((floorAt(t.x, t.z, c.y + 1) ?? -9) === c.y) { c.tx = t.x; c.tz = t.z; } c.rest = 2 + Math.random() * 4; }
    } else {
      const step = Math.min(d, 0.9 * dt), nx = c.x + dx / d * step, nz = c.z + dz / d * step;
      if ((floorAt(nx, nz, c.y + 1) ?? -9) === c.y) { c.x = nx; c.z = nz; c.speed01 = 0.5; c.face = Math.atan2(dx, dz); } else { c.tx = c.x; c.tz = c.z; }
    }
    c.hop = Math.max(0, c.hop - dt);
    c.rig.root.position.set(c.x, c.y + (c.hop > 0 ? Math.sin((1 - c.hop / 0.6) * Math.PI) * 0.5 : 0), c.z);
    c.rig.root.rotation.y = c.face;
    animateCritter(c.rig, dt, c.speed01, reduceMotion, time);
  }
}
function critterAt(ray) {
  let best = null;
  for (const c of critters) {
    if (!c.rig.root.visible) continue;
    const h = ray.intersectObject(c.rig.root, true)[0];
    if (h && (!best || h.distance < best.d)) best = { c, d: h.distance };
  }
  return best;
}
function tapCritter(c) {
  if (Math.hypot(player.x - c.x, player.z - c.z) > CRITTER_REACH) { controls.walkTo(c.x + 1, c.z); return 'walk'; }
  c.face = Math.atan2(player.x - c.x, player.z - c.z); c.tx = c.x; c.tz = c.z; c.rest = 3;
  { const fed = life.critterTap(c); if (fed) return fed; }   // island life: its favourite crop, if the child has one
  const g = critterGift(c.last, time);
  if (!g) { hud.toast(`${c.name} is napping. Come back a bit later!`, 3); return 'nap'; }
  c.last = time; c.hop = 0.6;
  state.commit(setCritterNap(award(save, g, 1), c.id, Date.now()), { pop: g });
  burst(new THREE.Vector3(c.x, c.y + 1, c.z), 16);
  hud.toast(`${c.name} found you a ${BLOCK_NAMES[g].toLowerCase()} block!`, 3);
  quest('critter');
  return g;
}
hud.on('talkAction', id => village.act(id));
var digging = createDigging({
  THREE, world, player, rebuildAround, burst,
  getSave: () => save, commit: (s, o) => state.commit(s, o),
  toast: (m, s) => hud.toast(m, s), speak: t => say(t),
  walkTo: (x, z) => controls.walkTo(x, z),
  busy: () => build.on || !!active,
});
hud.setCoins(save.coins, save.level);
// remake C: loot pickups, made here so the robots and the lairs (remake D) find ctx.loot when they are built.
// ctx.loot.burst({ x, y?, z, kind? }) on a reboot rolls, grants and shows the pickups; with big: true (a Big Bot, whose
// reward the lair grants) or with items, it only shows them.
const loot = createLoot({ project: (x, y, z) => { const v = new THREE.Vector3(x, y, z).project(camera); return { x: (v.x + 1) / 2 * innerWidth, y: (1 - v.y) / 2 * innerHeight }; },
  iconFor, getSave: () => save, commit: (s, o) => state.commit(s, o), sfx: n => sfx(n), reduceMotion, potionIds: POTION_IDS });
ctx.loot = {
  burst(at, items) {
    const p = { x: at.x, z: at.z, y: Number.isFinite(at.y) ? at.y + 1 : (floorAt(at.x, at.z, 30) ?? 6) + 1 };
    if (items) return loot.burst(p, items);
    if (at.big) return loot.burst(p, [{ type: 'chest', n: 1 }, { type: 'coin', n: 1 }, { type: 'coin', n: 1 }, { type: 'gem', n: 1 }]);
    return loot.give(p, 'robot');
  },
  give: (at, kind, items) => loot.give(at, kind, items), snapshot: () => loot.snapshot(),
};
ctx.registerPlace(createRobotPath(ctx));
ctx.registerPlace(createHawker(ctx));
ctx.registerPlace(createRiver(ctx));

// ---------- wave 3: the runaway robots (only once the quest has started) ----------
ctx.paused = false;
let bounces = freshBounces(), haywireNear = false, knocking = false;
const giftMats = {};
const robots = createRobots({
  THREE, scene, camera, player, reduceMotion, rng: Math.random,
  floorAt: (x, z, feet) => floorAt(x, z, feet),
  getSave: () => save,
  active: () => !active && chapterOf(save) >= 1,   // remake D: robots by region, each once its chapter opens
  regionShown: region => regionShown(save, region),
  loot: r => (ctx.loot && ctx.loot.burst ? (ctx.loot.burst({ x: r.x, y: r.y, z: r.z, kind: r.kind }), true) : false),   // remake D: Stream C's pickups when there
  giftMaterial: type => giftMats[type] || (giftMats[type] = new THREE.MeshLambertMaterial({ map: textures[BLOCK_TEX[type]] })),
  walkTo: (x, z) => controls.walkTo(x, z),
  onGift(type, pos) { state.commit(award(save, type, 1), { pop: type }); burst(pos.clone(), 12); },
  onNear(r) {
    if (r.haywire) { if (!save.bestiary.seen.includes(r.kind)) state.commit(markKindSeen(save, r.kind)); sayOnceQ('haywire.first'); }
    else sayOnceQ(['friendly.robot', 'friendly.chowdie']);
  },
  onHaywireNear(on) { haywireNear = on; },
  onContact(r) { if (!knocking && !ctx.paused) bump(r); },
});
ctx.robots = robots;
function bump(r) {
  hud.boing();   // simple spells: a bump only pushes; bounces are lost only on a wrong answer
  burst(new THREE.Vector3(player.x, player.y + 1.4, player.z), 10);
  // pushed CONTACT.push away from the robot, a little at a time so a wall stops it
  const dx = player.x - r.x, dz = player.z - r.z, d = Math.hypot(dx, dz) || 1, n = 10;
  for (let i = 0; i < n; i++) { tryMove(player, dx / d * CONTACT.push / n, 0); tryMove(player, 0, dz / d * CONTACT.push / n); }
  controls.clearWalk(); pendingCast = null;
}
/* three bumps: a white fade, back to the village with Chowdie, bounces refilled, that zone's robots reset. The save is not written. */
function knockBack(zoneId) {
  spell.close(); helpRun = null; boss.resetPhase();
  knocking = true; ctx.paused = true; hud.fade(true);
  setTimeout(() => {
    player.x = VILLAGE.x + 0.5; player.z = VILLAGE.z + 0.5; player.y = floorAt(player.x, player.z, 30) ?? player.y; player.vy = 0;
    compS.x = player.x - 1.2; compS.z = player.z; compS.y = player.y; crumbs.length = 0;
    controls.clearWalk(); controls.snap(player);
    bounces = freshBounces(); hud.setBounces(null);
    robots.resetZone(zoneId);
    hud.fade(false); ctx.paused = false; knocking = false;
    sayQuest('knockback');
  }, reduceMotion ? 150 : 600);
}
let robotK = 1;   // test only: __den.robotSpeed
/* the tool belt: the best sword owned, then each staff owned */
function syncTools() {
  const own = save.inventory.tools, sw = bestSword(own);
  const list = sw ? [sw.id] : [];   // simple spells: no staffs on the belt (a tap on a robot casts the spell it needs)
  hud.setTools(list.map(id => ({ id, name: TOOL_NAMES[id], icon: itemIcon(id) })));
}
var toolsReady = true; syncTools();
hud.on('tool', id => { if (id) setBuild(false); });
const BONK_REACH = 2.2;
/* a robot rebooted (a sword or a spell): it spins and turns green, drops its gifts, and the save remembers it */
function rebooted(r) {
  if (!robots.reboot(r.id)) return;
  const before = save;
  state.commit(markFixed(save, r.id, r.kind)); quest('reboot');
  if (remakeD) remakeD.rebooted(before, r);   // remake D: the chapter's count and its lair
  feelReboot();   // remake C: "2 in a row!"
  sayQuest('spell.reboot'); sayQuest('spell.fixed');
  if (bumpDue(save)) bumpToffee();
}
/* the first reboot: a runaway robot has bumped Toffee's house; two wall blocks fall out (fixed like wave 1's repairs) */
function bumpToffee() {
  state.commit(markBumped(save));
  for (const [x, y, z] of TOFFEE_BUMP) world.set(x, y, z, 0);
  rebuildAround(TOFFEE_BUMP[0][0], TOFFEE_BUMP[0][2]);
  if (!SITES.includes('repair:toffee2')) SITES.push('repair:toffee2');
  ghosts.setSites(SITES, save);
}
/* ---------- the arrival (Task 8): near the village while the quest waits, Baddie scoots in and Baddie Daddy walks in ---------- */
const ARRIVE_R = 12, ARRIVE_S = 4;
let arriveT = -1;
const sceneSteps = ids => ids.map(id => ({ lineId: id, name: SPEAKERS[QUEST_LINES[id].who], text: lineText(id, save.hero), portrait: portraitFor(QUEST_LINES[id].who) }));
function playScene(ids, done) {
  ctx.paused = true; controls.clearWalk(); hud.hideTalk();
  hud.showScene(sceneSteps(ids), { onStep: st => sayLine(st.lineId), onDone: () => { voice.stop(); ctx.paused = false; done(); } });
}
/* ---------- the Robo-Daddy boss (Task 9) ---------- */
const boss = createBoss({
  THREE, scene, player, camera, reduceMotion, animateCritter, makeRoboDaddy,
  floorAt: (x, z, feet) => floorAt(x, z, feet),
  stage: () => finaleStage(save), paused: () => !!ctx.paused,   // remake D: the finale waits for the four gems
  onIntro() {
    if (ctx.paused || hud.scene.open) return false;
    village.walkIn('baddie', village.snapshot().villagers.find(v => v.id === 'baddie'), { x: ARENA.x - ARENA.r - 1.5, z: ARENA.z - 1 }, 0.6);
    village.walkIn('daddy', village.snapshot().villagers.find(v => v.id === 'daddy'), { x: ARENA.x - ARENA.r - 1.5, z: ARENA.z + 1 }, 0.6);
    playScene(['boss.1', 'boss.2', 'boss.3', 'boss.4', 'boss.5', 'boss.6'], () => {});
    return true;
  },
});
if (save.robotQuest.bossPhase && !save.robotQuest.bossDone) { boss.setState({ phase: save.robotQuest.bossPhase, bars: 0 }); boss.resetPhase(); }   // a reload mid-fight: the phase reached
function tapBoss() {
  const st = finaleStage(save);   // remake D
  if (st === 'done') { hud.toast('Beep! I am the Beacon polisher now.', 3); return 'helper'; }
  if (st !== 'boss' || !boss.intro) return 'none';
  const el = BOSS_PHASES[boss.state.phase], p = boss.pos;
  if (!p) return 'none';
  if (Math.hypot(player.x - p.x, player.z - p.z) > CAST_R) { const g = standOff(player, p, CAST_R - 3); controls.walkTo(g.x, g.z); pendingCast = { kind: 'boss' }; return 'far'; }
  pendingCast = null;
  return spell.open({ element: el, title: rumble.title(el), onDone: res => bossCast(el, res) }) ? 'open' : 'none';
}
function bossCast(el, res) {
  questRight(res); rumble.record(el, res);
  if (!res || res.cancelled || finaleStage(save) !== 'boss') return;   // remake D
  const r = bossStep(boss.state, el, res.outcome), p = boss.pos || player;
  if (r.bounced) { hud.toast("That spell bounced off. Look at his hat band's colour.", 4); return; }
  boss.setState(r.state);
  if (res.outcome === 'zap') { boss.hit(); sayQuest('boss.hit'); burst(new THREE.Vector3(p.x, p.y + 2, p.z), 18); }
  if (r.bounce > 0) {
    bounces = bounce(bounces, time, r.bounce); hud.setBounces(bounces.left, BOUNCES); hud.boing();
    if (knockedOut(bounces)) { knockBack(null); return; }
  }
  if (r.done) {
    playScene(['boss.end.1', 'boss.end.2', 'boss.end.3', 'boss.end.4'], () => {
      const first = !save.robotQuest.bossDone;
      const fin = noteSaga(bossDone(save), 'finale');   // remake D: the finale done (the Beacon lights)
      state.commit(fin.save); if (remakeD) remakeD.scenes(fin.play);
      if (first) ctx.bankBonus('robo-daddy', 'Den Island · Robo-Daddy rebooted');
      burst(new THREE.Vector3(p.x, p.y + 2, p.z), 40);
    });
  } else if (r.phaseDone) { state.commit(setBossPhase(save, r.state.phase)); hud.toast(`Phase done! Now ${BOSS_PHASES[r.state.phase]}.`, 3); }
}
function updateArrival(dt) {
  boss.update(dt);
  if (robotStage(save) !== 'waiting' || hud.scene.open || hud.levelOpen || hud.heroOpen || !save.level || !save.hero) return;
  if (!arriving) {
    if (active || Math.hypot(player.x - VILLAGE.x, player.z - VILLAGE.z) > ARRIVE_R) return;
    arriving = true; arriveT = performance.now() + ARRIVE_S * 1000;   // wall clock: a slow device still gets the scene in 4 s
    village.walkIn('baddie', { x: BADDIE_SPOT.x + 16, z: BADDIE_SPOT.z - 4 }, BADDIE_SPOT, ARRIVE_S);
    village.walkIn('daddy', { x: DADDY_SPOT.x + 9, z: DADDY_SPOT.z - 2 }, DADDY_SPOT, ARRIVE_S);
    return;
  }
  if (performance.now() < arriveT) return;
  village.walkIn('baddie', BADDIE_SPOT, BADDIE_SPOT, 0.01); village.walkIn('daddy', DADDY_SPOT, DADDY_SPOT, 0.01);   // there now, however slow the frames were
  playScene(['start.baddie', 'start.daddy', 'start.chowdie'], () => { state.commit(startQuest(save)); arriving = false; });
}
function bonk(id) {
  const r = robots.get(id); if (!r || !r.haywire) return 'none';
  if (Math.hypot(player.x - r.x, player.z - r.z) > BONK_REACH) { const g = standOff(player, r, 1.8); controls.walkTo(g.x, g.z); return 'far'; }
  const out = applyBonk(r, bestSword(save.inventory.tools));
  if (out.bounced) { hud.boing(); burst(new THREE.Vector3(r.x, r.y + 1, r.z), 8); if (!saidOnce(save, 'sword.bounce')) state.commit(markSaid(save, 'sword.bounce')); sayQuest('sword.bounce'); return 'bounced'; }
  robots.set(id, { bonks: out.robot.bonks, wob: r.wob + 1.5 });
  if (out.rebooted) { rebooted(r); return 'rebooted'; }
  hud.toast(`Bonk! ${bestSword(save.inventory.tools).bonks - out.robot.bonks} more.`, 2); burst(new THREE.Vector3(r.x, r.y + 1, r.z), 6);
  return 'hit';
}
/* ---------- spells (Task 7): a staff and a robot in sight within CAST_R; the world pauses for one question ---------- */
const CAST_R = 8;
let spellTurn = 0, pendingCast = null;   // simple spells: a Wobblebot's subjects take turns; a tap from far walks up, then casts
function updatePendingCast() {
  if (!pendingCast || ctx.paused || spell.snapshot().open) return;
  if (pendingCast.kind === 'boss') {
    const p = boss.pos; if (!p) { pendingCast = null; return; }
    if (Math.hypot(player.x - p.x, player.z - p.z) <= CAST_R) { controls.clearWalk(); pendingCast = null; tapBoss(); }
    else if (!controls.walking) pendingCast = null;
    return;
  }
  const r = robots.get(pendingCast.id);
  if (!r || !r.haywire) { pendingCast = null; return; }
  if (Math.hypot(player.x - r.x, player.z - r.z) <= CAST_R && inSight(r)) { controls.clearWalk(); cast(pendingCast.id); }
  else if (!controls.walking) pendingCast = null;   // the child walked off: forget it
}
const spell = createSpellPanel({
  voice, level: () => save.level, rng: Math.random, hero: () => save.hero, sfx: n => sfx(n),
  setPaused: on => { ctx.paused = on; if (on) { controls.clearWalk(); document.getElementById('helpBtn').hidden = true; } },
  firstTime: () => { if (saidOnce(save, 'spell.first')) return false; state.commit(markSaid(save, 'spell.first')); return true; },
});
addEventListener('pagehide', () => spell.close());
/* ---------- the Deep Mine: dig anywhere, the forge and the making bench ---------- */
const deep = createDeepMine({
  THREE, scene, world, player, controls, hud, camera, rebuildAround, burst, spell, quest, questRight, iconFor, itemIcon,
  say: t => say(t), getSave: () => save, commit: (s, o) => state.commit(s, o), level: () => save.level,
  busy: () => build.on || !!active || spell.snapshot().open || !!ctx.paused,
  place(x, z, y) { player.x = x; player.z = z; player.y = y ?? floorAt(x, z, 30) ?? player.y; player.vy = 0; controls.clearWalk(); compS.x = x + 0.8; compS.z = z + 0.4; compS.y = player.y; crumbs.length = 0; controls.snap(player); },
});
/* big fights: the Robot Rumble (a place), and spell stars for every fight */
const rumble = ctx.registerPlace(createRumble(ctx, { spell, reduceMotion, walkTo: (x, z) => controls.walkTo(x, z), selectTool: id => hud.selectTool(id),
  questRight: res => questRight(res), noteReboot: () => quest('reboot'), bankBonus: (k, n) => ctx.bankBonus(k, n) }));
// remake D: robots by region and chapter, the Big Bot lairs, the finale at Beacon Top ----------
var remakeD = (() => {
  function scenes(ids, done, fallback) {   // Stream B's storybook when it is there; else the fallback words as toasts
    const sb = ctx.storybook;
    if (sb && typeof sb.play === 'function' && ids && ids.length) { sb.play(ids, done); return; }
    if (fallback) fallback.forEach((t, i) => setTimeout(() => hud.toast(t, 4), i * 4200));
    if (done) done();
  }
  const lairs = createLairs(ctx, { spell, reduceMotion, walkTo: (x, z) => controls.walkTo(x, z), selectTool: id => hud.selectTool(id),
    questRight: res => questRight(res), noteReboot: () => quest('reboot'), bankBonus: (k, n) => ctx.bankBonus(k, n),
    place(x, z) { player.x = x; player.z = z; player.y = floorAt(x, z, 30) ?? player.y; player.vy = 0; controls.clearWalk(); compS.x = x + 0.8; compS.z = z + 0.4; compS.y = player.y; crumbs.length = 0; controls.snap(player); },
    fade: on => hud.fade(on), scene: scenes,
    loot: ctx.loot && ctx.loot.burst ? (x, z, big) => ctx.loot.burst({ x, z, big }) : null });
  return {
    lairs, scenes: ids => scenes(ids || []),
    tick() { lairs.tick(); },
    /* a field reboot: the saga counts it for the robot's region; the count may open that region's lair */
    rebooted(before, r) {
      const region = robotRegion(r.id); if (!region) return;
      const n = noteSaga(save, 'reboot', r.id); state.commit(n.save);
      if (n.play && n.play.length) scenes(n.play);
      if (n.toast) hud.toast(n.toast, 4);
      lairs.noteOpen(before, save, region);
    },
  };
})();
/* ---------- island life: the farm, the pier, pets, errands, Flame buying crops and fish, the sticker book (life.js) ---------- */
const life = createLife({
  THREE, scene, camera, player, hud, getSave: () => save, commit: s => state.commit(s), floorAt: (x, z, feet) => floorAt(x, z, feet),
  walkTo: (x, z) => controls.walkTo(x, z), burst, spell, paused: () => !!ctx.paused, level: () => save.level, quest: (ev, n) => quest(ev, n), questRight: res => questRight(res),
  critters, makeVillager, animateCritter, reduceMotion, moneyText, day: () => day(), talking: () => village.talking, hop: id => village.hop(id),
});
WIRED.add('errand'); WIRED.add('goods');
villageActions.errand = id => life.errand(id); villageActions.goods = () => life.openGoods();
panels.push(life.panelState);
const losRay = new THREE.Raycaster();
function inSight(r) {
  const from = new THREE.Vector3(player.x, player.y + 1.2, player.z), to = new THREE.Vector3(r.x, r.y + 0.6, r.z);
  const d = from.distanceTo(to); losRay.set(from, to.clone().sub(from).normalize()); losRay.far = d;
  const hit = losRay.intersectObjects(chunkGroup.children.filter(g => g.visible), true)[0];
  return !hit || hit.distance >= d - 0.75;
}
function cast(id) {
  const r = robots.get(id), el = r && spellOf(r.weak, spellTurn);   // remake D: each robot's own weakness list
  if (!r || !r.haywire || !el) return 'none';
  if (Math.hypot(player.x - r.x, player.z - r.z) > CAST_R || !inSight(r)) { const g = standOff(player, r, CAST_R - 3); controls.walkTo(g.x, g.z); pendingCast = { kind: 'robot', id }; return 'far'; }
  pendingCast = null; spellTurn++;
  const ok = spell.open({ element: el, title: rumble.title(el), onDone: res => castDone(id, el, res) });
  return ok ? 'open' : 'none';
}
function castDone(id, el, res) {
  questRight(res); rumble.record(el, res);
  if (!res || res.cancelled) return;
  const r = robots.get(id); if (!r || !r.haywire) return;
  const out = applyCastOn(r, el, res.outcome);   // remake D
  if (out.bounced) { hud.toast("That spell bounced off. Look at the robot's badge colour.", 4); return; }
  robots.set(id, { bars: out.robot.bars, stunned: out.robot.stunned || 0 });
  burst(new THREE.Vector3(r.x, r.y + 1, r.z), res.outcome === 'zap' ? 16 : 8);
  feelCast(r, el, res.outcome);   // remake C: the beam
  if (out.rebooted) rebooted(r);
  else if (res.outcome === 'zap') hud.toast(out.robot.bars === 1 ? 'Zap! One more spell to reboot it.' : `Zap! ${out.robot.bars} more spells.`, 3);
  if (out.bounce > 0) {
    bounces = bounce(bounces, time, out.bounce); hud.setBounces(bounces.left, BOUNCES); hud.boing();
    if (knockedOut(bounces)) knockBack(r.zone);
  }
}
/* "Chowdie, help!": Chowdie runs to the nearest haywire robot within 8 and bonks it (a stun; one bonk on a Wobblebot) */
const helpBtn = document.getElementById('helpBtn');
let helpAt = -Infinity, helpRun = null;
helpBtn.addEventListener('click', () => help());
function nearestHaywire(R = 8) { let best = null, bd = R; for (const r of robots.list()) if (r.haywire && r.spin === 0) { const d = Math.hypot(r.x - player.x, r.z - player.z); if (d <= bd) { bd = d; best = r; } } return best; }
function help() {
  if (ctx.paused || time - helpAt < HELP_COOLDOWN) return false;
  const r = nearestHaywire(); if (!r) return false;
  helpAt = time; helpRun = { id: r.id, t: 0 }; sayQuest('chowdie.help');
  return true;
}
function updateHelp(dt) {
  if (helpRun) {
    const r = robots.get(helpRun.id); helpRun.t += dt;
    if (!r || !r.haywire) helpRun = null;
    else {
      const dx = r.x - compS.x, dz = r.z - compS.z, d = Math.hypot(dx, dz);
      if (d > 0.9 && helpRun.t < 3) { const sp = Math.min(d, 9 * dt); compS.x += dx / d * sp; compS.z += dz / d * sp; compS.face = Math.atan2(dx, dz); compS.speed01 = 1; }
      else {
        const h = chowdieHelp(r); robots.set(r.id, { stunned: h.stunned, bonks: h.bonks || 0, goal: null });
        burst(new THREE.Vector3(r.x, r.y + 1.2, r.z), 20);
        const sw = bestSword(save.inventory.tools), need = sw ? sw.bonks : 3;
        if (r.kind === 'wobblebot' && (h.bonks || 0) >= need) rebooted(r);
        helpRun = null;
      }
    }
  }
  const near = haywireNear && !ctx.paused, left = HELP_COOLDOWN - (time - helpAt);
  helpBtn.hidden = !near; helpBtn.disabled = left > 0;
  helpBtn.style.setProperty('--p', String(left > 0 ? 1 - left / HELP_COOLDOWN : 1));
}
function tapRobot(id) {
  const r = robots.get(id); if (!r) return null;
  if (build.on) return null;
  if (r.haywire && howto) howto.did('robot');
  const t = toolOf(hud.tool);
  if (t && t.type === 'sword') return bonk(id);
  if (r.haywire) return cast(id);
  const g = standOff(player, r, 1.6); controls.walkTo(g.x, g.z); return 'walk';   // a friendly robot: walk up, never into it
}
function updateRobots(dt, t) {
  robots.update(dt * robotK, t);
  bounces = refill(bounces, t, haywireNear);
  updateHelp(dt);
  if (haywireNear || bounces.left < BOUNCES) hud.setBounces(bounces.left, BOUNCES);
  else if (hud.bouncesShown) hud.setBounces(null);
}

// ---------- story: Chowdie's lines, through the toast, one after another (never a live value voiced: the game has no voice) ----------
const speech = [];
const say = (text, secs = 4.5, id = null) => { if (text) speech.push({ text, secs, id }); };
/* a wave 3 quest line: its text through the toast queue, and its clip (if there is one) when it shows */
const sayQuest = (id, secs = 4.5) => say(lineText(id, save.hero), secs, id);
function sayOnceQ(ids) { const first = [].concat(ids)[0]; if (saidOnce(save, first)) return false; state.commit(markSaid(save, first)); [].concat(ids).forEach(i => sayQuest(i)); return true; }
function moment(key, arg) { const r = momentLine(save, key, arg); if (r) { state.commit(r.save); say(r.line.text); } }
let storyStarted = false;
function updateStory() {
  if (hud.levelOpen || hud.heroOpen || !save.level || !save.hero || title.open) return;
  if (!storyStarted) {
    storyStarted = true;
    const r = startLines(save);
    if (r.save !== save) state.commit(r.save);
    // first play: two opening lines only, the hero's name and the first quest (five toasts in a row was too many)
    r.lines.filter((l, i) => r.kind !== 'opening' || i === 1 || i === r.lines.length - 1).forEach(l => say(l.text));
    if (r.kind === 'welcome') say(chowdieLine(save), 5);
  }
  if (snackDueOn(time * 1000, save.story, day())) { state.commit(markSnack(save, day())); say(heroLine('snack', save.hero).text); }
  if (!save.story.seen.includes('bridgeArrival') && !siteDone(save, 'bridge') && Math.hypot(player.x - 24.5, player.z - 42) < 4) moment('bridgeArrival');
  if (!save.story.seen.includes('nearBoulder') && Math.hypot(player.x - BOULDER.sign.x, player.z - BOULDER.sign.z) < 4) {
    // wave 1's line said pickaxes were coming soon; now Mommy sells them, so say that (or nothing once a pick is owned)
    state.commit(markSeen(save, 'nearBoulder'));
    if (pickTier(save) < 1 && !save.unlocks.boulder) say(mineSay(LINES.boulderNoPick));
  }
  if (speech.length && !hud.toastVisible && !hud.toastBlocked) { const n = speech.shift(); hud.toast(n.text, n.secs, { story: true }); if (n.id) sayLine(n.id); }   // remake C: story lines win the toast queue
}
document.querySelector('.back').addEventListener('click', e => {   // the save is written on every change; say so on the way out
  const href = e.currentTarget.href; e.preventDefault();
  writeSave(storage, denUser, save);
  hud.toast(heroLine('saved', save.hero).text, 2);
  setTimeout(() => { location.href = href; }, 900);
});

// ---------- potions (wave 2): one at a time, switched off inside a place; the dark deep room ----------
let effect = null, mod = potionMods(null, false);
function drinkPotion(id) {
  const e = drink(save, effect, id);
  if (!e) return false;
  effect = e; burst(new THREE.Vector3(player.x, player.y + 1.4, player.z), 16);
  return true;
}
hud.on('drink', id => drinkPotion(id));
const heroGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xfff0b0, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.85 }));
heroGlow.scale.setScalar(3.4); heroGlow.visible = false; scene.add(heroGlow);
/* moon gems within 8 sparkle (one Points); each sits on its room-facing side, so a gem still behind its lump stays hidden */
const MOONS = mineCells().filter(c => c.kind === 'moon').map(c => {
  const r = MINE_ROOMS[c.room - 1], dx = c.x < r.x0 ? 0.56 : c.x > r.x1 ? -0.56 : 0, dz = c.z < r.z0 ? 0.56 : c.z > r.z1 ? -0.56 : 0;
  return { i: c.i, x: c.x + 0.5 + dx, y: c.y + (dx || dz ? 0.5 : 1.1), z: c.z + 0.5 + dz };
});
const sparkGeo = new THREE.BufferGeometry(); sparkGeo.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(MOONS.length * 3), 3));
const sparkles = new THREE.Points(sparkGeo, new THREE.PointsMaterial({ color: 0xe6dcff, size: 0.32, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false }));
sparkles.visible = false; sparkles.frustumCulled = false; scene.add(sparkles);
let sparkT = 0;
const LIGHT0 = { hemi: hemi.intensity, sun: sun.intensity };
let lightF = 1, darkV = 0;
function updatePotions(dt, time) {
  mod = potionMods(effect, !!active);
  const r = potionTick(effect, dt);
  effect = r.effect;
  if (r.ended) { state.commit(dropPotion(save, r.ended)); mod = potionMods(null, false); }
  hud.setPotions(save.inventory.potions.map(id => ({ id, name: POTIONS[id].name, url: itemIcon('potion-' + id) })), effect ? { id: effect.id, frac: effect.left / POTIONS[effect.id].secs } : null);
  heroGlow.visible = mod.glow; if (mod.glow) heroGlow.position.set(player.x, player.y + 1.0, player.z);
  if (mod.stepUp > 1 && !reduceMotion) heroRig.root.position.y += Math.abs(Math.sin(time * 7)) * 0.16;   // Bouncy Tea: a little hop
  // the deep room is dark; the Glow Drink lights it. Darkness lowers light intensities (no lights added or removed).
  const deep = inRoom(3, player.x, player.z);
  const tf = deep ? (mod.glow ? 0.85 : 0.35) : 1, td = deep ? (mod.glow ? 0.2 : 1) : 0, k = 1 - Math.exp(-dt * 6);
  lightF += (tf - lightF) * k; darkV += (td - darkV) * k;
  hemi.intensity = LIGHT0.hemi * lightF; sun.intensity = LIGHT0.sun * lightF; hud.setDark(darkV);
  if (deep && mod.glow) { const b = beat(save, 'glow'); if (b.first) { state.commit(b.save); say(mineSay(GLOW_LINE)); } }
  sparkT -= dt;
  if (sparkT <= 0 && inMine(player.x, player.z)) {
    sparkT = 0.25;
    const pos = sparkGeo.attributes.position.array; let n = 0;
    for (const m of MOONS) if (!isDug(save, m.i) && Math.hypot(m.x - player.x, m.z - player.z) <= 8) { pos[n * 3] = m.x; pos[n * 3 + 1] = m.y; pos[n * 3 + 2] = m.z; n++; }
    sparkGeo.setDrawRange(0, n); sparkGeo.attributes.position.needsUpdate = true; sparkles.visible = n > 0;
  } else if (!inMine(player.x, player.z)) sparkles.visible = false;
  if (sparkles.visible) sparkles.material.opacity = 0.55 + 0.4 * Math.abs(Math.sin(time * (reduceMotion ? 1 : 3.5)));
}

// ---------- the minimap: a corner map, a big map and a guide to a place ----------
minimap = createMinimap({ THREE, scene, world, sea: SEA, player, start: info.start, getSave: () => save, toast: (m, s) => hud.toast(m, s), burst, reduceMotion,
  hidden: () => !!active || hud.levelOpen || hud.heroOpen });

// ---------- the how-to help: the "?" book, the first-time cards and their pointers (howto.js) ----------
howto = createHowto({ THREE, scene, touch: touchy, voice, getSave: () => save, commit: s => state.commit(s), iconFor, itemIcon, reduceMotion,
  busy: () => !!ctx.paused || hud.levelOpen || hud.heroOpen || hud.scene.open || spell.snapshot().open,   // (a talk panel or a shop also holds the cards back: howto.js)
  view() {
    let rb = null;
    for (const r of robots.list()) if (r.haywire && r.spin === 0) { const d = Math.hypot(r.x - player.x, r.z - player.z); if (!rb || d < rb.d) rb = { d, x: r.x, y: r.y, z: r.z }; }
    const up = document.getElementById('deepUp');
    return { x: player.x, z: player.z, robot: rb, underground: !!up && !up.hidden, building: build.on,
      high: inHill(Math.floor(player.x), Math.floor(player.z)) && player.y > 15,
      lift: { d: Math.hypot(LIFT_FOOT.x - player.x, LIFT_FOOT.z - player.z), x: LIFT_FOOT.x, y: 4.6, z: LIFT_FOOT.z - 1 } };
  },
  onOpen() { ctx.paused = true; controls.clearWalk(); }, onClose() { ctx.paused = false; } });

// ---------- the Den Portal: a door to the Den's lessons, suggestions only at a pause, the traveller's gift (portal.js) ----------
const portal = createPortal({ THREE, scene, camera, player, floorAt: (x, z, feet) => floorAt(x, z, feet), getSave: () => save, commit: (s, o) => state.commit(s, o),
  toast: (m, s) => hud.toast(m, s), voiceOn: () => voice.enabled, level: () => save.level || 'p1', iconFor, moneyText: (c, l) => moneyText(c, l === 'p3' ? 'p3' : 'p1'),
  saveNow: () => writeSave(storage, denUser, save), pause(on) { ctx.paused = !!on; if (on) controls.clearWalk(); }, walkTo: (x, z) => controls.walkTo(x, z), walking: () => controls.walking,
  T: window.DenIslandTime, storage, user: denUser, reduceMotion, go: url => { location.href = url; },
  /* a pause is free when nothing is open: no question, round, scene, talk, shop, help, building, or a place mid-game (the Rumble between rounds is free) */
  busy: () => !!ctx.paused || spell.snapshot().open || !!round || hud.scene.open || hud.levelOpen || hud.heroOpen || build.on || !!village.talking || !!arriving
    || panels.some(p => p.snapshot().open) || howto.open || (active && !(active.id === 'rumble' && rumble.snapshot().mode !== 'fight')),
  view: () => ({ rumbleMode: active && active.id === 'rumble' ? rumble.snapshot().mode : 'idle', round: !!round, bossDone: !!save.robotQuest.bossDone }),
});
portal.watchSpell(spell);

// ---------- remake C: game feel. The title (the world loads behind it), the objective banner, chapter cards, the region
// arrival (name, fog tint, music), the quest arrow, sounds, loot pickups, the spell beam and the combo. ----------
const titleOff = !!window.__denTitleOff || params.get('title') === '0';
const title = createTitle({ needs: titleNeeds(save), hero: save.hero, level: save.level, off: titleOff, sfx,
  onPlay({ hero, level }) {
    if (level) { state.commit(setLevel(save, level)); newQuestion(); }
    if (hero) chooseHero(hero);
    tunes.start();
    ctx.paused = false;
  } });
if (title.open) { ctx.paused = true; controls.clearWalk(); title.setArt('art/title.webp'); if (!reduceMotion) title.setVideo('art/title.mp4'); }   // Pod B's art
const tunes = createTunes({ voiceBusy: () => !!voice.busy });
tunes.setOn(hud.voiceOn); setSfxOn(hud.voiceOn);
hud.on('voice', on => { tunes.setOn(on); setSfxOn(on); });
const feelHidden = () => title.open || hud.scene.open || hud.levelOpen || hud.heroOpen || !!active || spell.snapshot().open || !!round || howto.open
  || !!(ctx.saga && ctx.saga.open) || !!document.querySelector('.storybook:not([hidden]), #storybook:not([hidden])');
const objective = createObjective({ THREE, scene, player, getSave: () => save, reduceMotion, sfx, tunes,
  objective: () => (ctx.saga && typeof ctx.saga.objective === 'function' ? ctx.saga.objective() : null),   // B's saga.js, when there
  robots: () => robots.list(), guideTo: (t, quiet) => minimap.guideTo(t, quiet), guiding: () => !!minimap.guide,
  hidden: feelHidden, busy: () => !!ctx.paused || !!document.querySelector('#howCard:not([hidden])'),
  fog: scene.fog, horizon: HORIZON, sky: sky.material.uniforms.horizon.value, sayLine: id => sayLine(id),
  autoCards: () => !ctx.saga,   // B's chapter scenes carry their own cards; ours shows only without saga.js
  cardHook: ch => (ctx.saga && typeof ctx.saga.card === 'function' ? (ctx.saga.card(ch >= 5 ? 'fin' : ch), true) : false) });
{ const hb = document.querySelector('#howBook .hb-card');   // the help book: a way back to the old island
  if (hb) { const a = document.createElement('a'); a.className = 'hb-old'; a.href = '../den-island-classic/index.html'; a.textContent = 'Old island'; hb.appendChild(a); } }
ctx.sfx = sfx; ctx.tunes = tunes; ctx.feel = { card: ch => objective.card(ch), get titleOpen() { return title.open; } };
/* the spell beam: a right answer fires a beam from the hero to the robot, then a burst; a wrong one fizzles (spellpanel) */
const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 1, 6, 1, true).rotateX(Math.PI / 2).translate(0, 0, 0.5),
  new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
beam.visible = false; beam.frustumCulled = false; beam.renderOrder = 5; scene.add(beam);
const BEAM_COL = { ice: 0x7fd3ff, fire: 0xff8a30, earth: 0xc99a5e };
let beamT = 0, combo = null;
function feelCast(r, el, outcome) {
  if (!r || !(outcome === 'zap' || outcome === 'stun')) return;
  const from = new THREE.Vector3(player.x, player.y + 1.2, player.z), to = new THREE.Vector3(r.x, r.y + 0.8, r.z);
  beam.position.copy(from); beam.lookAt(to); beam.scale.set(outcome === 'zap' ? 1.6 : 1, outcome === 'zap' ? 1.6 : 1, from.distanceTo(to));
  beam.material.color.setHex(BEAM_COL[el] || 0xffffff); beam.material.opacity = 0.9; beam.visible = true; beamT = reduceMotion ? 0.15 : 0.45;
  sfx('zap');
}
function feelReboot() {
  const c = comboStep(combo, time); combo = c.state;
  if (c.say) hud.toast(c.say, 2);   // "2 in a row!": shown, never voiced
}
function updateFeel(dt) {
  objective.update(dt);
  if (beamT > 0) { beamT -= dt; beam.material.opacity = Math.max(0, beamT / 0.45) * 0.9; if (beamT <= 0) beam.visible = false; }
  quiz.group.visible = Math.hypot(player.x - info.quiz.x, player.z - info.quiz.z) < 10;   // the sample question shows only near its spot
  tunes.setBoss(!!ctx.bossFight || (!!active && active.id === 'rumble' && rumble.snapshot().mode === 'fight') || (boss.snapshot().phase > 0 && !save.robotQuest.bossDone));
}
// remake A: the map at run time: the Friend Beacon, the lair rings, the land refund toast, the hero's region (regionsrun.js)
const regionRun = createRegionRun({ THREE, scene, world, B, getSave: () => save, rebuildAround, toast: (m, s) => hud.toast(m, s), reduceMotion, player });
const beaconBeam = createBeaconBeam({ THREE, scene, camera, getSave: () => save, hero: player, reduceMotion,   // beta: the Beacon's beam and edge marker
  busy: () => !!ctx.paused || !!(ctx.saga && ctx.saga.open) || document.body.classList.contains('den-title') || hud.levelOpen || hud.heroOpen || spell.snapshot().open
    || !!(document.getElementById('deepUp') && !document.getElementById('deepUp').hidden) });
// remake A end
// remake b: the saga. The storybook (intro, chapter scenes, cards), what moves the story on, and the help book's story pages.
// Other streams call ctx.saga.note(ev, arg) ('bridge', 'reboot', 'lairOpen', 'bossBeaten', 'finale'): it commits, plays, toasts.
const sagaOff = !!window.__denSagaOff;   // the browser check keeps the story away from the sections that are not about it
const sagaToasts = [];
function sagaToast(id) {
  if (!id) return;
  if (id !== 'dash.have') { const k = 'saga:' + id; if (saidOnce(save, k)) return; state.commit(markSaid(save, k)); }   // small lines: once each
  sagaToasts.push(id);
}
const storybook = createStorybook({
  voice, hero: () => save.hero, getSave: () => save, reduceMotion, sfx: n => { if (ctx.sfx) ctx.sfx(n); },
  seen(id) {
    state.commit(markScene(save, id));
    if (id === 'ch1.open' && !save.robotQuest.started) state.commit(startQuest(save));   // the saga replaces Baddie's old arrival
  },
  pickStaff(el) {
    const r = sagaPickStaff(save, el);
    state.commit(r.save); sagaToast(r.toast);
    if (r.gave) burst(new THREE.Vector3(player.x, player.y + 1.6, player.z), 24);
  },
  ownsStaff: el => ownsStaff(save, el),
  onOpen() { ctx.paused = true; controls.clearWalk(); hud.hideTalk(); voice.stop(); },
  onClose() { ctx.paused = false; },
});
/* what a step of the story changes in the world: Pebble's gate opens, the boulder breaks */
function sagaWorld(before) {
  if (!before.unlocks.gate && save.unlocks.gate) { for (const [x, y, z] of SAGA_GATE.cells) world.set(x, y, z, 0); rebuildAround(SAGA_GATE.cells[0][0], SAGA_GATE.cells[1][2]); }
  if (!before.unlocks.boulder && save.unlocks.boulder) { for (const [x, z] of applyMine(world, save)) rebuildAround(x, z); }
}
ctx.saga = {
  note(ev, arg) {
    const before = save, r = noteSaga(save, ev, arg);
    if (r.save !== save) state.commit(r.save);
    sagaToast(r.toastId);
    if (r.play.length) storybook.play(r.play);
    return r;
  },
  play: (ids, onDone) => storybook.play(ids, { onDone }),
  card: (n, onDone) => storybook.card(n, onDone),
  get open() { return storybook.open; },
  objective: () => sagaObjective(save),
  chapter: () => chapterInfo(save),
};
/* Stream D's lairs and finale commit noteSaga themselves and play through ctx.storybook.play(ids, done) */
ctx.storybook = { play: (ids, done) => (sagaOff ? (done && done(), false) : storybook.play(ids, { onDone: done })),   // the browser check's other sections: no scenes
  card: (n, done) => storybook.card(n, done), get open() { return storybook.open; } };
/* whoever moved the story on, the world follows: the gate, the boulder, the Beacon's rings */
let sagaSeen = save;
function sagaFollow() {
  if (save === sagaSeen) return;
  const before = sagaSeen; sagaSeen = save;
  if (!before.saga || !save.saga) return;
  sagaWorld(before);
  if (before.saga.gems.length !== save.saga.gems.length && ctx.beacon && ctx.beacon.refresh) ctx.beacon.refresh(save);   // Stream A's Beacon rings
}
howto.setStory({
  list: () => storySoFar(save, STORY_ORDER).map(id => ({ id, title: SAGA_SCENES[id].title })),
  replay: id => storybook.play([id], { replay: true }),
  chapters: () => chapterList(save).map(c => ({ ...c, title: c.title, gemSvg: c.gem ? gemSvg(c.gem, !c.won) : '🗼' })),
});
let sagaStarted = false, sagaBridgeT = 0;
const sagaBusy = () => storybook.open || !!ctx.paused || hud.scene.open || hud.levelOpen || hud.heroOpen || spell.snapshot().open || !!round || howto.open
  || document.body.classList.contains('den-title') || !save.level || !save.hero;
setInterval(() => {
  sagaFollow();
  if (!ready || sagaBusy()) return;
  if (sagaToasts.length) { const id = sagaToasts.shift(); say(sagaLineText(id, save.hero), 4.5, id); }
  if (sagaOff) return;
  if (!sagaStarted) { sagaStarted = true; const ids = startScenes(save); if (ids.length) { storybook.play(ids); return; } }
  const g = save.saga;
  if (g.ch === 0 && siteDone(save, 'bridge')) {   // the bridge is fixed: chapter 1 opens in the village (or soon after anyway)
    sagaBridgeT += 0.3;
    if (Math.hypot(player.x - VILLAGE.x, player.z - VILLAGE.z) < 18 || sagaBridgeT > 25) ctx.saga.note('bridge');
    return;
  }
  if (g.ch === 4 && g.gems.length === 4 && save.robotQuest.bossDone) { ctx.saga.note('finale'); return; }   // Robo-Daddy rebooted
  if (g.ch >= 1 && g.ch < 5 && player.z > 92 && !saidOnce(save, 'saga:beacon.far')) sagaToast('beacon.far');
}, 300);

// ---------- loop ----------
const MINE_PITCH = 1.25;
const clock = new THREE.Clock();
let time = 0, ready = false;
function frame() {
  const dt = Math.min(clock.getDelta(), 0.05);
  time += dt;
  if (!ctx.paused) {
    updatePlayer(dt);
    if (!helpRun) updateCompanion(dt);
    updateRobots(dt, time); updatePendingCast();
  }
  updateRobot(dt, time);
  updateQuiz(dt, time);
  updatePlaces(dt, time);
  build.update(dt);
  village.update(dt, time);
  updateBoard(); updateCritters(dt); life.update(dt);
  rumble.tick();
  if (remakeD) remakeD.tick();   // remake D
  updateStory();
  updateFeel(dt);   // remake C
  minimap.update(dt);
  howto.update(dt);
  portal.update(dt);
  if (typeof updateArrival === 'function') updateArrival(dt);
  regionRun.update(dt);   // remake A
  heroRig.root.position.set(player.x, player.y, player.z); heroRig.root.rotation.y = player.face;
  updatePotions(dt, time);
  deep.update(dt);
  chowdie.root.position.set(compS.x, compS.y, compS.z); chowdie.root.rotation.y = compS.face;
  animateCritter(heroRig, dt, player.speed01, reduceMotion, time);
  updateHeroStaff(time);
  animateCritter(chowdie, dt, compS.speed01, reduceMotion, time);
  heroBlob.position.set(player.x, (floorAt(player.x, player.z, player.y + 0.2) ?? player.y) + 0.02, player.z);
  chowBlob.position.set(compS.x, (floorAt(compS.x, compS.z, compS.y + 0.2) ?? compS.y) + 0.02, compS.z);

  const wspeed = reduceMotion ? 0.3 : 1;
  waterTex.offset.set((time * 0.012 * wspeed) % 1, (time * 0.02 * wspeed) % 1);
  shimmerTex.offset.set((-time * 0.017 * wspeed) % 1, (time * 0.006 * wspeed) % 1);
  water.position.y = WATER_Y + Math.sin(time * 0.9) * 0.03 * wspeed;
  clouds.children.forEach((c, i) => { c.position.x += dt * (0.5 + (i % 3) * 0.2) * wspeed; if (c.position.x > 160) c.position.x -= 270; });
  for (const s of steam) {
    s.t = (s.t + dt * 0.5) % 1;
    s.p.position.set(info.stall.x0 + 0.5 + Math.sin(s.t * 6 + s.t) * 0.12, 7.5 + s.t * 1.4, 25.5);
    s.p.scale.setScalar(0.6 + s.t); s.p.material.opacity = 0.6 * (1 - s.t);
  }
  for (const p of parts) {
    if (p.life <= 0) continue;
    p.life -= dt; p.v.y -= 14 * dt; p.m.position.addScaledVector(p.v, dt); p.m.rotation.x += dt * 8;
    if (p.life <= 0) p.m.visible = false;
  }
  signGem.rotation.y += dt * (reduceMotion ? 0.3 : 1.2);
  controls.tick(dt);
  hud.tick(dt);

  if (inMine(player.x, player.z)) {   // the quarry's walls are tall: look down into the room so the hero always shows
    const cam = controls.cam, k = 1 - Math.exp(-dt * 4);
    if (cam.pitch < MINE_PITCH) cam.pitch += (MINE_PITCH - cam.pitch) * k;
    if (cam.dist > 11) cam.dist += (11 - cam.dist) * k;
  }
  controls.updateCamera(dt, player, Math.sin(heroRig.phase) * 0.05 * player.speed01);
  sky.position.copy(camera.position);
  const ct = controls.cam.target;
  sun.target.position.set(ct.x, 0, ct.z); sun.position.copy(sunDir).multiplyScalar(60).add(sun.target.position);
  cullChunks();
  beaconBeam.update(dt);   // beta: after the camera moves
  renderer.render(scene, camera);
  adapt(dt);
  ready = true;
  requestAnimationFrame(frame);
}
hud.setCounts(save.counts);
showPick();
hud.setBuild(false);
document.getElementById('loading').classList.add('gone');
if (title.open) { /* remake C: the title asks a guest for the level and the hero */ }
else if (!save.level) hud.openLevel(null);  // a guest or a parent picks P1 or P3 first
else if (save.hero === null) hud.openHero();   // then a hero, once
requestAnimationFrame(frame);

export { ctx };

// test hooks (for the Playwright check)
window.__den = {
  get ready() { return ready; },
  get deep() { return deep.api; },
  get player() { return { x: player.x, y: player.y, z: player.z }; },
  get quiz() { return { a: quiz.a, b: quiz.b, op: quiz.op, ans: quiz.ans, state: quiz.state, answers: quiz.answers.map(m => ({ n: m.userData.n, x: m.userData.base.x, z: m.userData.base.z })) }; },
  get slots() { return [...document.querySelectorAll('#hotbar .slot')].map(b => ({ item: b.dataset.type || null, count: b.dataset.type ? save.counts[b.dataset.type] : 0 })); },
  get fps() { return fps; },
  get renderInfo() { return { calls: renderer.info.render.calls, triangles: renderer.info.render.triangles }; },
  get visibleChunks() { return visibleChunks; },
  /* where a world point lands on screen, and whether a visible chunk hides it (hit closer than its distance - 0.75) */
  seen(x, y, z) {
    const p = new THREE.Vector3(x, y, z), v = p.clone().project(camera);
    const sx = (v.x + 1) / 2 * innerWidth, sy = (1 - v.y) / 2 * innerHeight;
    const onScreen = v.z < 1 && sx >= 0 && sy >= 0 && sx <= innerWidth && sy <= innerHeight;
    const dist = camera.position.distanceTo(p);
    const rc = new THREE.Raycaster(camera.position.clone(), p.clone().sub(camera.position).normalize(), 0, dist);
    const hit = rc.intersectObjects(chunkGroup.children.filter(g => g.visible), true)[0];
    return { x: sx, y: sy, onScreen, occluded: !!hit && hit.distance < dist - 0.75 };
  },
  walkTo(x, z) { controls.walkTo(x, z); },
  project(x, y, z) { const v = new THREE.Vector3(x, y, z).project(camera); return { x: (v.x + 1) / 2 * innerWidth, y: (1 - v.y) / 2 * innerHeight }; },
  blockAt(x, y, z) { return world.get(x, y, z); },
  top(x, z) { return world.top(x, z); },
  floorAt(x, z, feet) { return floorAt(x, z, feet); },
  get walkPath() { return controls.walkPath; },
  get hintVisible() { return hud.hintVisible; },
  get shadows() { return renderer.shadowMap.enabled; },
  get dpr() { return renderer.getPixelRatio(); },
  setCam(y, p, d) { controls.cam.yaw = y; if (p) controls.cam.pitch = p; if (d) controls.cam.dist = d; },
  // added for the real game
  get save() { return JSON.parse(JSON.stringify(save)); },
  get level() { return save.level; },
  get activePlace() { return active ? active.id : null; },
  registerPlace(place) { return ctx.registerPlace(place); },
  // the active place's state and a way to act on it (the Robot Path: answer a gate, speed up the robot). Test use only.
  get place() { return active && active.snapshot ? active.snapshot() : null; },
  placeAct(name, arg) { return active && active.act ? active.act(name, arg) : null; },
  get ambientRobotHeld() { return robotHeld; },
  get ambientRobotVisible() { return robot.root.visible; },
  teleport(x, z) { player.x = x; player.z = z; player.y = floorAt(x, z, 30) ?? player.y; controls.clearWalk(); },
  get companion() { return 'chowdie'; },
  get hero() { return save.hero; },
  chooseHero(h) { return chooseHero(h); },
  get companionPos() { return { x: compS.x, y: compS.y, z: compS.z }; },
  setLevel(l) { spell.close(); state.commit(setLevel(save, l)); newQuestion(); return save.level; },
  buildMode(on) { return setBuild(!!on); },
  placeAt(x, y, z, type) { return build.tryPlace(x, y, z, type); },
  removeAt(x, y, z) { return build.tryRemove(x, y, z); },
  ghosts(siteId) { const open = new Set(ghosts.cellsOf(siteId).map(c => c.i)); return siteCellsOf(siteId).map(c => ({ ...c, filled: !open.has(c.i) })); },
  /* the same path as a real tap on ghost cell i (with `type` picked from the bar first, as a child would) */
  ghostTap(siteId, i, type) { if (type) { hud.select(type); setBuild(true); } return build.fill(siteId, i); },
  get clashCount() { return ghosts.clashCount; },
  get checklistOpen() { return hud.checklistOpen; },
  get coins() { return save.coins; },
  get talk() { const id = village.talking; if (!id) return null; const l = lineFor(id, save, save.level); return { id, say: l.say, actions: l.actions.filter(a => WIRED.has(a.id)) }; },
  talkAct(id) { return village.act(id); },
  get villagers() { return village.snapshot().villagers.map(({ id, x, y, z }) => ({ id, x, y, z })); },
  get village() { return village.snapshot(); },
  villageAct(name, arg) { return village.act(name, arg); },
  get chestOpen() { return village.chestOpen; },
  get story() { return JSON.parse(JSON.stringify(save.story)); },
  get speech() { return speech.map(s => s.text); },
  get gateOpen() { return village.gateOpen; },
  get trade() { return trade.snapshot(); },
  tradeAct(name, arg) { return trade.act(name, arg); },
  get shop() { return shop.snapshot(); },
  shopAct(name, arg) { return shop.act(name, arg); },
  get pickTier() { return pickTier(save); },
  get effect() { return effect ? { ...effect } : null; },
  drink(id) { return drinkPotion(id); },
  /* test only: run the potion clock forward s seconds */
  effectSkip(s) { if (effect) { const r = potionTick(effect, s); effect = r.effect; if (r.ended) state.commit(dropPotion(save, r.ended)); } return effect; },
  get light() { return { hemi: hemi.intensity / LIGHT0.hemi, sun: sun.intensity / LIGHT0.sun, dark: darkV, sparkles: sparkles.visible }; },
  get mods() { return { ...mod }; },
  get fizz() { return fizzShop.snapshot(); },
  fizzAct(name, arg) { return fizzShop.act(name, arg); },
  get mine() { return { open: !!save.unlocks.boulder, tier: pickTier(save), rock: save.mine.rock.slice(), ore: save.mine.ore.slice(), seen: save.mine.seen.slice() }; },
  get mineCells() { return mineCells().map(c => ({ ...c, dug: isDug(save, c.i) })); },
  /* the same path as a real tap on mine cell i (reach included) */
  digTap(i) { const c = mineCells()[i]; return c ? digging.tap({ x: c.x, y: c.y, z: c.z }) : false; },
  /* test only: pass a place stage through the same commit the places use (grow-back) */
  passStage(place, stage) { state.commit(markPassed(save, place, stage).save); return save.mine.ore.length; },
  get boulderOpen() { return !!save.unlocks.boulder; },
  get workshop() { return village.workshop; },
  boulderTap() { return village.boulderTap(); },
  get voiceLog() { return voice.log; },
  get voiceOn() { return voice.enabled; },
  sayLine(id) { return sayLine(id); },
  get robots() { return robots.list(); },
  get bounces() { return { left: bounces.left, shown: hud.bouncesShown }; },
  get gifts() { return robots.gifts; },
  get robotsShown() { return robots.shown; },
  get paused() { return !!ctx.paused; },
  pause(on) { ctx.paused = !!on; return ctx.paused; },
  /* test only: set robot fields (speed up, move one next to the hero), run the gift clock, drop a gift */
  get tools() { return { owned: save.inventory.tools.slice(), belt: [...document.querySelectorAll('#belt button')].map(b => b.dataset.tool), selected: hud.tool }; },
  selectTool(id) { return hud.selectTool(id); },
  bonk(id) { return tapRobot(id); },
  cast(id) { return tapRobot(id); },
  get spell() { return spell.snapshot(); },
  get rumble() { return rumble.snapshot(); },
  rumbleAct(name, arg) { return rumble.act(name, arg); },
  spellAct(name, arg) { return spell.act(name, arg); },
  help() { return help(); },
  get scene() { return hud.scene; },
  sceneNext() { return hud.sceneNext(); },
  get quest() { return robotStage(save); },
  get boss() { const b = boss.snapshot(); return { ...b, sceneOpen: hud.scene.open, done: !!save.robotQuest.bossDone, pos: boss.pos }; },
  tapBoss() { return tapBoss(); },
  get helpBtn() { const b = document.getElementById('helpBtn'); return { shown: !b.hidden, disabled: b.disabled }; },
  get dash() { return dashShop.snapshot(); },
  dashAct(name, arg) { return dashShop.act(name, arg); },
  robotSpeed(k) { robotK = k; return robotK; },
  robotSet(id, fields) { return robots.set(id, fields); },
  giftClock(s) { robots.giftClock(s); },
  dropGift(type, x, z) { robots.drop(type, x, z); return robots.gifts.length; },
  rebootRobot(id) { return robots.reboot(id); },
  get round() { return round ? { ...round } : null; },
  learn(hostId) { return startRound(hostId); },
  freeStaff(el) { return freeStaff(el); },
  boardDay(d) { boardDate = d || null; return day(); },
  get board() { return save.board ? JSON.parse(JSON.stringify(save.board)) : null; },
  get boardShown() { return boardShown; },
  noteQuest(ev, n) { quest(ev, n); return save.board; },
  critters() { return critters.map(c => ({ id: c.id, name: c.name, x: c.x, z: c.z, visible: c.rig.root.visible })); },
  critterTap(id) { const c = critters.find(k => k.id === id); return c ? tapCritter(c) : null; },
  critterNap(id) { const c = critters.find(k => k.id === id); return c ? napLeft(c.last, time) : null; },
  get minimap() { return minimap.snapshot(); },
  get howto() { return howto.snapshot(); },
  howtoAct(name, arg) { return howto.act(name, arg); },
  minimapAct(name, arg) { return minimap.act(name, arg); },
  get life() { return life.snapshot(); },
  get portal() { return portal.snapshot(); },
  portalAct(name, arg) { return portal.act(name, arg); },
  lifeAct(name, arg) { return life.act(name, arg); },
  // remake C: game feel
  get title() { return title.snapshot(); },
  titleAct(name, arg) { if (name === 'play') return title.play(); if (name === 'choose') return title.choose(arg.name, arg.value); return null; },
  get objective() { return objective.snapshot(); },
  objectiveAct(name, arg) { return objective.act(name, arg); },
  get tunes() { return tunes.snapshot(); },
  get toastQueue() { return hud.toastQueue; },
  toastPush(text, secs, story) { hud.toast(text, secs, { story: !!story }); return hud.toastQueue; },
  get loot() { return loot.snapshot(); },
  lootGive(x, z, kind) { return loot.give({ x, y: (floorAt(x, z, 30) ?? 6) + 1, z }, kind); },
  setSaga(saga) { state.commit({ ...JSON.parse(JSON.stringify(save)), saga }); return save.saga; },
  get regions() { return regionRun.snapshot(); },   // remake A
  get beacon() { return regionRun.beacon.snapshot(); },   // remake A
  beaconRefresh() { regionRun.refresh(); return regionRun.snapshot(); },   // remake A
  mapReach(x, z) { return regionRun.reach({ x, z }); },   // remake A
  get beaconBeam() { return beaconBeam.snapshot(); },   // beta
  beaconOnScreen() { const b = regionRun.beacon.snapshot(), v = new THREE.Vector3(b.x, b.top - 3, b.z).project(camera); return v.z < 1 && Math.abs(v.x) <= 1 && Math.abs(v.y) <= 1; },   // remake A
  tapChowdie() { const v = new THREE.Vector3(compS.x, compS.y + 0.7, compS.z).project(camera); tapAt((v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight); },
  // remake b: the saga (test use)
  get saga() { return { ...JSON.parse(JSON.stringify(save.saga)), objective: sagaObjective(save), scene: storybook.snapshot() }; },
  sagaNote(ev, arg) { const r = ctx.saga.note(ev, arg); return { play: r.play, toast: r.toast, ch: save.saga.ch }; },
  sagaAct(name, arg) { return name === 'next' ? storybook.next() : name === 'skip' ? storybook.skip() : name === 'choose' ? storybook.choose(arg) : null; },
  sagaPlay(id, replay = true) { return storybook.play([].concat(id), { replay }); },
  get gateOpenNow() { return save.unlocks.gate === true && world.get(SAGA_GATE.cells[0][0], SAGA_GATE.cells[0][1], SAGA_GATE.cells[0][2]) === 0; },
  // remake D: robots by chapter, lairs and the finale (test hooks)
  get lairs() { return remakeD.lairs.snapshot(); },
  get lairPillar() { return remakeD.lairs.pillar; },
  lairAct(region, name, arg) { const p = remakeD.lairs.get(region); return p ? p.act(name, arg) : null; },
  sagaSet(fields) { state.commit({ ...save, saga: { ...save.saga, ...fields } }); return save.saga; },
  get finale() { return finaleStage(save); },
};

// island time (js/timegate.js, js/timelimit.js): an open question, round, talk or scene makes the clock wait to end the play
window.__denTime = {
  busy: () => (spell.snapshot().open || !!round || !!ctx.paused || hud.scene.open ? 'question' : active ? 'place' : ''),
  save: () => writeSave(storage, denUser, save),
  hold(on) { ctx.paused = !!on; if (on) { controls.clearWalk(); voice.stop(); } },
  toast: (text, secs) => hud.toast(text, secs),
  get voiceOn() { return voice.enabled; },
};
