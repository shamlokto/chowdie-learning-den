// Den Island look-and-feel test (throwaway spike).
import * as THREE from '../vendor/three.module.min.js';
import { makeTextures, makeDecorAtlas, blockIcon, canvas, px, toTexture } from './textures.js';
import { World, N, H, SEA, WATER_Y, CHUNK, B, generate, makeBlockMaterials, buildChunk, buildDecor } from './world.js';
import { makeChowdie, makeWala, makeRobot, animateCritter } from './characters.js';

const params = new URLSearchParams(location.search);
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const touchy = matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0;
if (touchy) document.body.classList.add('touch');
const quality = params.get('q'); // 'high' | 'low' | null (auto)
let lowEnd = quality === 'low' || (!quality && (navigator.hardwareConcurrency || 4) <= 2);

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
scene.fog = new THREE.Fog(new THREE.Color().setRGB(...HORIZON, THREE.SRGBColorSpace), 70, 210);
const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 600);

// ---------- sky ----------
const sunDir = new THREE.Vector3(0.55, 0.62, 0.42).normalize();
const sky = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), new THREE.ShaderMaterial({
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
    g.position.set(24 + Math.cos(a) * d, r(30, 42), 24 + Math.sin(a) * d);
    clouds.add(g);
  }
  scene.add(clouds);
}

// ---------- lights ----------
const hemi = new THREE.HemisphereLight(0xd6efff, 0x8a7a55, 1.55);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff0d2, 2.5);
sun.position.copy(sunDir).multiplyScalar(60).add(new THREE.Vector3(24, 0, 24));
sun.target.position.set(24, 0, 24);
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
const mats = makeBlockMaterials(textures);
const chunks = [];
const chunkGroup = new THREE.Group(); scene.add(chunkGroup);
const CN = N / CHUNK;
for (let cz = 0; cz < CN; cz++) for (let cx = 0; cx < CN; cx++) { const g = buildChunk(world, cx, cz, mats); chunks[cz * CN + cx] = g; chunkGroup.add(g); }
const decor = buildDecor(info.decor, makeDecorAtlas()); scene.add(decor);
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
}

// water: animated pixel texture on a big plane + a faint second layer for shimmer
const waterTex = textures.water.clone(); waterTex.wrapS = waterTex.wrapT = THREE.RepeatWrapping; waterTex.repeat.set(200, 200); waterTex.needsUpdate = true;
const water = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshPhongMaterial({ map: waterTex, color: 0xe6fbff, transparent: true, opacity: 0.7, shininess: 90, specular: 0x88ccee, depthWrite: false }));
water.rotation.x = -Math.PI / 2; water.position.set(24, WATER_Y, 24); water.receiveShadow = true; water.renderOrder = 2;
scene.add(water);
const shimmerTex = textures.water.clone(); shimmerTex.wrapS = shimmerTex.wrapT = THREE.RepeatWrapping; shimmerTex.repeat.set(130, 130); shimmerTex.needsUpdate = true;
const shimmer = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshBasicMaterial({ map: shimmerTex, transparent: true, opacity: 0.1, blending: THREE.AdditiveBlending, depthWrite: false }));
shimmer.rotation.x = -Math.PI / 2; shimmer.position.set(24, WATER_Y + 0.02, 24); shimmer.renderOrder = 3;
scene.add(shimmer);
const seabedTex = textures.sand.clone(); seabedTex.wrapS = seabedTex.wrapT = THREE.RepeatWrapping; seabedTex.repeat.set(400, 400); seabedTex.needsUpdate = true;
const seabed = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshLambertMaterial({ map: seabedTex, color: 0x2c7fa6 }));
seabed.rotation.x = -Math.PI / 2; seabed.position.set(24, 0.96, 24); scene.add(seabed);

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
{
  const s = info.stall;
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 1.8), new THREE.MeshLambertMaterial({ map: signTexture(), emissive: 0xffffff, emissiveIntensity: 0.12 }));
  sign.position.set(s.x1 + 0.62, 11.0, (s.z0 + s.z1 + 1) / 2); sign.rotation.y = Math.PI / 2; sign.rotation.x = 0; sign.castShadow = true;
  scene.add(sign);
  const wood = new THREE.MeshLambertMaterial({ map: textures.planks });
  const red = new THREE.MeshLambertMaterial({ color: 0xe6494f });
  const metal = new THREE.MeshLambertMaterial({ color: 0x9aa4b0 });
  const add = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; scene.add(o); return o; };
  const stool = (x, z) => { add(new THREE.BoxGeometry(0.14, 0.5, 0.14), metal, x, 6.25, z); add(new THREE.BoxGeometry(0.5, 0.14, 0.5), red, x, 6.55, z); };
  for (const z of [23.9, 25.5, 27.1]) stool(s.x1 + 0.9, z);
  // table with stools
  add(new THREE.BoxGeometry(0.16, 0.8, 0.16), metal, 16.5, 6.4, 25.5);
  add(new THREE.BoxGeometry(1.4, 0.12, 1.4), wood, 16.5, 6.84, 25.5);
  for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) stool(16.5 + dx * 1.1, 25.5 + dz * 1.1);
  // pot + steam and red lanterns
  add(new THREE.BoxGeometry(0.6, 0.45, 0.6), new THREE.MeshLambertMaterial({ color: 0x5a6270 }), s.x0 + 0.5, 7.22, 25.5);
  const lanternM = new THREE.MeshLambertMaterial({ color: 0xe8343a, emissive: 0xff3020, emissiveIntensity: 0.45 });
  const gold = new THREE.MeshLambertMaterial({ color: 0xffcf3a });
  for (const z of [s.z0 - 0.3, s.z1 + 1.3]) {
    add(new THREE.BoxGeometry(0.05, 0.4, 0.05), metal, s.x1 + 1.6, 8.8, z);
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

// ---------- characters ----------
const chowdie = makeChowdie(); scene.add(chowdie.root);
const wala = makeWala(); scene.add(wala.root);
const robot = makeRobot(); scene.add(robot.root);
function blob(size) {
  const [c, ctx] = canvas(64, 64);
  const g = ctx.createRadialGradient(32, 32, 4, 32, 32, 30); g.addColorStop(0, 'rgba(30,20,10,0.42)'); g.addColorStop(1, 'rgba(30,20,10,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; m.renderOrder = 1; scene.add(m); return m;
}
const chowBlob = blob(1.2), walaBlob = blob(1.1), robotBlob = blob(1.0);

const SPEED = 4.3;
const player = { x: info.start.x, z: info.start.z, y: 6, vy: 0, face: 0, speed01: 0 };
player.y = floorAt(player.x, player.z, 30) ?? 6;
const walaS = { x: player.x + 1.3, z: player.z - 0.4, y: player.y, face: 0, speed01: 0 };
const crumbs = [];

function solid(x, y, z) { return world.get(x, y, z) !== 0; }
function floorAt(x, z, feet) {
  const bx = Math.floor(x), bz = Math.floor(z);
  if (bx < 0 || bz < 0 || bx >= N || bz >= N) return null;
  let top = null;
  for (let y = Math.min(H - 1, Math.floor(feet + 0.05)); y >= 0; y--) if (solid(bx, y, bz)) { top = y + 1; break; }
  if (top === null || top <= SEA) return null;
  if (solid(bx, top, bz) || solid(bx, top + 1, bz)) return null;
  return top;
}
function groundTop(x, z) { return world.top(Math.floor(x), Math.floor(z)); }

// ---------- quiz: one tiny taste of the reward loop ----------
const QUESTIONS = [[6, 7], [8, 5], [9, 4], [7, 7], [5, 8]];
let qIndex = 0;
const quiz = { group: new THREE.Group(), star: null, label: null, answers: [], state: 'live', t: 0, a: 0, b: 0, ans: 0, lock: 0 };
scene.add(quiz.group);
function labelTexture(text) {
  const [c, ctx] = canvas(512, 200);
  ctx.imageSmoothingEnabled = true;
  ctx.fillStyle = 'rgba(80,40,10,0.35)'; roundRect(ctx, 22, 30, 470, 150, 34); ctx.fill();
  ctx.fillStyle = '#fff6e6'; ctx.strokeStyle = '#8e5a2c'; ctx.lineWidth = 12; roundRect(ctx, 16, 16, 470, 150, 34); ctx.fill(); ctx.stroke();
  ctx.font = '900 104px "Trebuchet MS", "Avenir Next", system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#3b2414'; ctx.fillText(text, 251, 96);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
function roundRect(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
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
function shuffledChoices(ans) {
  const pool = [ans - 2, ans - 1, ans + 1, ans + 2].filter(v => v > 0);
  const picks = [];
  while (picks.length < 2) { const v = pool.splice((Math.random() * pool.length) | 0, 1)[0]; picks.push(v); }
  return [ans, ...picks].sort((p, q) => p - q);
}
function setupQuestion() {
  const [a, b] = QUESTIONS[qIndex % QUESTIONS.length];
  Object.assign(quiz, { a, b, ans: a + b, state: 'live', t: 0 });
  quiz.group.clear(); quiz.answers = [];
  const gy = groundTop(info.quiz.x, info.quiz.z - 2);
  const star = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), mats.star.clone());
  star.material.vertexColors = false; star.material.emissiveIntensity = 0.55; star.castShadow = true;
  star.position.set(info.quiz.x + 0.5, gy + 2.4, info.quiz.z - 1.5);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
  glow.scale.setScalar(3.2); star.add(glow);
  quiz.group.add(star); quiz.star = star;
  const label = new THREE.Sprite(new THREE.SpriteMaterial({ map: labelTexture(`${a} + ${b} = ?`), transparent: true }));
  label.scale.set(3.4, 1.33, 1); label.position.set(star.position.x, gy + 4.25, star.position.z);
  quiz.group.add(label); quiz.label = label;
  const choices = shuffledChoices(a + b);
  choices.forEach((n, k) => {
    const side = new THREE.MeshLambertMaterial({ map: numberTexture(n, k), emissive: 0xffffff, emissiveIntensity: 0.08 });
    const plain = new THREE.MeshLambertMaterial({ map: numberTexture('', k), emissive: 0xffffff, emissiveIntensity: 0.08 });
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.9, 0.9), [side, side, plain, plain, side, side]);
    const x = info.quiz.x + 0.5 + (k - 1) * 2.6, z = info.quiz.z + 0.5;
    const y = groundTop(x, z) + 0.45;
    m.position.set(x, y, z); m.castShadow = true;
    m.userData = { n, base: new THREE.Vector3(x, y, z), shake: 0, k };
    quiz.group.add(m); quiz.answers.push(m);
  });
  quiz.group.scale.setScalar(1);
}
setupQuestion();

// ---------- hotbar ----------
const ITEMS = { star: { name: 'Star block', block: B.STAR, tex: 'star' } };
const slots = Array.from({ length: 5 }, () => ({ item: null, count: 0 }));
let selected = -1;
const hotbar = document.getElementById('hotbar');
const iconCache = {};
function renderHotbar(popIndex = -1) {
  hotbar.innerHTML = '';
  slots.forEach((s, i) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'slot' + (i === selected ? ' sel' : '') + (i === popIndex ? ' pop' : '');
    b.setAttribute('aria-label', s.item ? `${ITEMS[s.item].name}, ${s.count}` : 'Empty slot');
    b.setAttribute('aria-pressed', String(i === selected));
    b.dataset.slot = i;
    if (s.item) {
      const img = document.createElement('img');
      img.src = iconCache[s.item] || (iconCache[s.item] = blockIcon(canvases[ITEMS[s.item].tex]).toDataURL());
      img.alt = ''; b.appendChild(img);
      const n = document.createElement('span'); n.className = 'n'; n.textContent = s.count; b.appendChild(n);
    }
    b.addEventListener('click', () => { selected = selected === i ? -1 : i; renderHotbar(); });
    hotbar.appendChild(b);
  });
}
renderHotbar();
function addItem(item) {
  let i = slots.findIndex(s => s.item === item);
  if (i < 0) i = slots.findIndex(s => !s.item);
  if (i < 0) return;
  slots[i].item = item; slots[i].count++;
  selected = i;
  renderHotbar(i);
}

// ---------- toast + hint ----------
const toastEl = document.getElementById('toast');
let toastTimer = 0;
function toast(msg, secs = 3) { toastEl.textContent = msg; toastEl.hidden = false; toastEl.style.animation = 'none'; void toastEl.offsetWidth; toastEl.style.animation = ''; toastTimer = secs; }
const hintEl = document.getElementById('hint');
let hintTimer = 0;
function showHint(a, b) {
  document.getElementById('hintSum').innerHTML = `<span class="a">${a}</span> + <span class="b">${b}</span> = ?`;
  const frames = document.getElementById('frames'); frames.innerHTML = '';
  const fill = 10 - a, rest = b - fill;
  const frame = (na, nb) => { const f = document.createElement('div'); f.className = 'frame'; for (let i = 0; i < 10; i++) { const c = document.createElement('i'); if (i < na) c.className = 'a'; else if (i < na + nb) c.className = 'b'; f.appendChild(c); } frames.appendChild(f); };
  if (a + b <= 10) { frame(a, b); document.getElementById('hintSay').textContent = 'Count all the dots!'; }
  else { frame(a, fill); frame(0, rest); document.getElementById('hintSay').textContent = `${a} and ${fill} make 10. Then ${rest} more.`; }
  hintEl.hidden = false; hintTimer = 9;
}
document.getElementById('hintOk').addEventListener('click', () => { hintEl.hidden = true; });

// ---------- particles ----------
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

// ---------- input ----------
const keys = new Set();
addEventListener('keydown', e => {
  const k = e.key.toLowerCase();
  if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) { keys.add(k); e.preventDefault(); walkTarget = null; }
  if (k >= '1' && k <= '5') { const i = +k - 1; selected = selected === i ? -1 : i; renderHotbar(); }
});
addEventListener('keyup', e => keys.delete(e.key.toLowerCase()));
addEventListener('blur', () => keys.clear());

const cam = { yaw: 0, pitch: 0.6, dist: touchy ? 14 : 13, target: new THREE.Vector3(player.x, player.y + 1.3, player.z) };
const stick = { el: document.getElementById('stick'), id: null, x: 0, y: 0 };
const knob = stick.el.querySelector('.knob');
stick.el.addEventListener('pointerdown', e => {
  e.preventDefault(); stick.id = e.pointerId; stick.el.setPointerCapture(e.pointerId); moveStick(e); walkTarget = null;
});
stick.el.addEventListener('pointermove', e => { if (e.pointerId === stick.id) moveStick(e); });
const endStick = e => { if (e.pointerId !== stick.id) return; stick.id = null; stick.x = stick.y = 0; knob.style.transform = ''; };
stick.el.addEventListener('pointerup', endStick); stick.el.addEventListener('pointercancel', endStick);
function moveStick(e) {
  const r = stick.el.getBoundingClientRect();
  let dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
  const max = r.width * 0.36, d = Math.hypot(dx, dy);
  if (d > max) { dx *= max / d; dy *= max / d; }
  stick.x = dx / max; stick.y = dy / max;
  knob.style.transform = `translate(${dx}px, ${dy}px)`;
}
addEventListener('touchstart', () => document.body.classList.add('touch'), { passive: true, once: true });

const pointers = new Map();
let pinch = null;
cv.addEventListener('pointerdown', e => {
  cv.setPointerCapture(e.pointerId);
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, t: performance.now(), moved: 0 });
  if (pointers.size === 2) { const [a, b] = [...pointers.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 }; }
});
cv.addEventListener('pointermove', e => {
  const p = pointers.get(e.pointerId); if (!p) return;
  const dx = e.clientX - p.x, dy = e.clientY - p.y;
  p.x = e.clientX; p.y = e.clientY; p.moved = Math.max(p.moved, Math.hypot(p.x - p.sx, p.y - p.sy));
  if (pointers.size >= 2 && pinch) {
    const [a, b] = [...pointers.values()];
    const d = Math.hypot(a.x - b.x, a.y - b.y), mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
    cam.dist = THREE.MathUtils.clamp(cam.dist * pinch.d / Math.max(20, d), 5, 20);
    cam.yaw -= (mx - pinch.mx) * 0.008; cam.pitch = THREE.MathUtils.clamp(cam.pitch + (my - pinch.my) * 0.005, 0.12, 1.25);
    pinch = { d, mx, my };
  } else if (p.moved > 8) {
    cam.yaw -= dx * 0.007; cam.pitch = THREE.MathUtils.clamp(cam.pitch + dy * 0.005, 0.12, 1.25);
  }
});
const endPointer = e => {
  const p = pointers.get(e.pointerId); if (!p) return;
  pointers.delete(e.pointerId);
  if (pointers.size < 2) pinch = null;
  if (e.type === 'pointerup' && p.moved < 8 && performance.now() - p.t < 600 && pointers.size === 0) tapAt(e.clientX, e.clientY);
};
cv.addEventListener('pointerup', endPointer); cv.addEventListener('pointercancel', endPointer);
cv.addEventListener('wheel', e => { e.preventDefault(); cam.dist = THREE.MathUtils.clamp(cam.dist * (1 + Math.sign(e.deltaY) * 0.08), 5, 20); }, { passive: false });
cv.addEventListener('contextmenu', e => e.preventDefault());

let walkTarget = null, stuck = 0;
const marker = new THREE.Mesh(new THREE.RingGeometry(0.28, 0.42, 4, 1), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, depthWrite: false }));
marker.rotation.x = -Math.PI / 2; marker.visible = false; marker.renderOrder = 4; scene.add(marker);
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
function tapAt(cx, cy) {
  const r = cv.getBoundingClientRect();
  ndc.set(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  const hits = ray.intersectObjects(chunkGroup.children, true);
  if (!hits.length) return;
  const h = hits[0], n = h.face.normal;
  const bx = Math.floor(h.point.x - n.x * 0.01), by = Math.floor(h.point.y - n.y * 0.01), bz = Math.floor(h.point.z - n.z * 0.01);
  const slot = slots[selected];
  if (slot && slot.item && slot.count > 0 && n.y > 0.5) {
    const under = world.get(bx, by, bz);
    const free = !solid(bx, by + 1, bz) && !solid(bx, by + 2, bz);
    const onPlayer = Math.floor(player.x) === bx && Math.floor(player.z) === bz;
    const onWala = Math.floor(walaS.x) === bx && Math.floor(walaS.z) === bz;
    if ((under === B.GRASS || under === B.STAR) && free && !onPlayer && !onWala) { placeBlock(bx, by + 1, bz, slot); return; }
    if (under !== B.GRASS) toast('Tap a grassy spot to place it.', 2);
  }
  if (n.y > 0.5) { walkTarget = { x: bx + 0.5, z: bz + 0.5 }; marker.position.set(bx + 0.5, by + 1.03, bz + 0.5); marker.visible = true; stuck = 0; }
}
const popping = [];
function placeBlock(x, y, z, slot) {
  const item = ITEMS[slot.item];
  slot.count--;
  if (!slot.count) { slot.item = null; selected = -1; }
  renderHotbar();
  const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), mats[item.tex].clone()); m.material.vertexColors = false;
  m.position.set(x + 0.5, y + 0.5, z + 0.5); m.scale.setScalar(0.1); scene.add(m);
  popping.push({ m, t: 0, x, y, z, block: item.block });
  burst(new THREE.Vector3(x + 0.5, y + 0.8, z + 0.5), 14);
}

// ---------- help text ----------
document.getElementById('help').textContent = touchy
  ? 'Stick to walk. Tap the ground to walk there. Drag or pinch to look.'
  : 'WASD or arrows to walk. Click the ground to walk there. Drag to look, scroll to zoom. 1-5 picks a block.';

// ---------- resize ----------
function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h; camera.fov = w < h ? 62 : 50; camera.updateProjectionMatrix();
}
addEventListener('resize', resize); resize();

// ---------- update ----------
const tmp = new THREE.Vector3();
function updatePlayer(dt) {
  let ix = 0, iy = 0;
  if (keys.has('a') || keys.has('arrowleft')) ix -= 1;
  if (keys.has('d') || keys.has('arrowright')) ix += 1;
  if (keys.has('w') || keys.has('arrowup')) iy += 1;
  if (keys.has('s') || keys.has('arrowdown')) iy -= 1;
  if (stick.id !== null) { ix = stick.x; iy = -stick.y; }
  const fx = -Math.sin(cam.yaw), fz = -Math.cos(cam.yaw), rx = Math.cos(cam.yaw), rz = -Math.sin(cam.yaw);
  let mx = fx * iy + rx * ix, mz = fz * iy + rz * ix;
  let mag = Math.min(1, Math.hypot(mx, mz));
  if (mag > 0.05) { walkTarget = null; marker.visible = false; }
  else if (walkTarget) {
    const dx = walkTarget.x - player.x, dz = walkTarget.z - player.z, d = Math.hypot(dx, dz);
    if (d < 0.12) { walkTarget = null; marker.visible = false; mag = 0; }
    else { mx = dx / d; mz = dz / d; mag = Math.min(1, d * 2.5); }
  }
  if (mag > 0.05) {
    const l = Math.hypot(mx, mz); mx /= l; mz /= l;
    const step = SPEED * mag * dt;
    const ox = player.x, oz = player.z;
    tryMove(player, mx * step, 0); tryMove(player, 0, mz * step);
    const moved = Math.hypot(player.x - ox, player.z - oz);
    if (walkTarget && moved < step * 0.2) { stuck += dt; if (stuck > 0.35) { walkTarget = null; marker.visible = false; } } else stuck = 0;
    const want = Math.atan2(mx, mz);
    player.face += angleDiff(want, player.face) * Math.min(1, dt * 12);
    player.speed01 = THREE.MathUtils.lerp(player.speed01, moved > 0.001 ? mag : 0, Math.min(1, dt * 10));
  } else player.speed01 = THREE.MathUtils.lerp(player.speed01, 0, Math.min(1, dt * 10));
  settle(player, dt);
}
function tryMove(o, dx, dz) {
  const nx = o.x + dx, nz = o.z + dz;
  const px_ = nx + Math.sign(dx) * 0.3, pz_ = nz + Math.sign(dz) * 0.3;
  if (floorAt(px_, pz_, o.y) === null || floorAt(nx, nz, o.y) === null) return false;
  o.x = nx; o.z = nz; return true;
}
function settle(o, dt) {
  const f = floorAt(o.x, o.z, o.y) ?? o.y;
  if (f > o.y) { o.y = Math.min(f, o.y + dt * 9); o.vy = 0; }
  else { o.vy -= 30 * dt; o.y += o.vy * dt; if (o.y <= f) { o.y = f; o.vy = 0; } }
}
const angleDiff = (a, b) => { let d = a - b; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return d; };

function updateWala(dt) {
  const last = crumbs[crumbs.length - 1];
  if (!last || Math.hypot(last.x - player.x, last.z - player.z) > 0.35) crumbs.push({ x: player.x, z: player.z, y: player.y });
  if (crumbs.length > 80) crumbs.shift();
  const far = Math.hypot(walaS.x - player.x, walaS.z - player.z);
  let moving = 0;
  if (far > 1.8 && crumbs.length) {
    while (crumbs.length > 1 && Math.hypot(crumbs[0].x - walaS.x, crumbs[0].z - walaS.z) < 0.25) crumbs.shift();
    const c = crumbs[0];
    const dx = c.x - walaS.x, dz = c.z - walaS.z, d = Math.hypot(dx, dz) || 1;
    const sp = Math.min(SPEED * (far > 4 ? 1.4 : 1.05), d / dt);
    walaS.x += dx / d * sp * dt; walaS.z += dz / d * sp * dt;
    walaS.face += angleDiff(Math.atan2(dx, dz), walaS.face) * Math.min(1, dt * 10);
    moving = Math.min(1, sp / SPEED);
    if (far > 12) { walaS.x = c.x; walaS.z = c.z; }
  } else {
    walaS.face += angleDiff(player.face, walaS.face) * Math.min(1, dt * 3);
  }
  walaS.speed01 = THREE.MathUtils.lerp(walaS.speed01, moving, Math.min(1, dt * 8));
  const f = floorAt(walaS.x, walaS.z, walaS.y + 0.5);
  const target = f ?? (crumbs[0] ? crumbs[0].y : walaS.y);
  walaS.y += (target - walaS.y) * Math.min(1, dt * 10);
}

function updateRobot(dt, time) {
  const L = info.loop; const segs = [];
  let total = 0;
  for (let i = 0; i < 4; i++) { const a = L[i], b = L[(i + 1) % 4]; const len = Math.hypot(b[0] - a[0], b[1] - a[1]); segs.push([a, b, len]); total += len; }
  robot.s = (robot.s + dt * 1.6) % total;
  let s = robot.s;
  for (const [a, b, len] of segs) {
    if (s <= len) {
      const t = s / len, x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t;
      robot.root.position.set(x, 6 + Math.abs(Math.sin(time * 12)) * 0.03, z);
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
      if (quiz.lock > 0) continue;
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
    if (quiz.t > 0.6 && quiz.star.visible) { quiz.star.visible = false; addItem('star'); toast('Star block! Tap some grass to place it.', 4); }
    if (quiz.t > 3.2) { qIndex++; setupQuestion(); quiz.state = 'grow'; quiz.t = 0; }
  } else if (quiz.state === 'grow') {
    const t = Math.min(1, quiz.t / 0.5);
    for (const m of [quiz.star, quiz.label, ...quiz.answers]) m.scale.setScalar(Math.max(0.01, t) * (m === quiz.label ? 1 : 1));
    quiz.label.scale.set(3.4 * t + 0.01, 1.33 * t + 0.01, 1);
    if (t >= 1) quiz.state = 'live';
  }
}
function answer(m) {
  const u = m.userData;
  if (u.n === quiz.ans) {
    quiz.state = 'won'; quiz.t = 0;
    burst(quiz.star.position.clone(), 30);
    toast(`Yes! ${quiz.a} + ${quiz.b} = ${quiz.ans}`, 2.2);
    hintEl.hidden = true;
  } else {
    u.shake = 0.6; quiz.lock = 0.9;
    const dx = player.x - u.base.x, dz = player.z - u.base.z, d = Math.hypot(dx, dz) || 1;
    walkTarget = null; marker.visible = false;
    for (let k = 0; k < 6; k++) tryMove(player, dx / d * 0.2, dz / d * 0.2);
    toast(`Not ${u.n}. Try making 10 first!`, 3);
    showHint(quiz.a, quiz.b);
  }
}

function updateCamera(dt, time) {
  const k = 1 - Math.exp(-dt * 7);
  cam.target.x += (player.x - cam.target.x) * k;
  cam.target.z += (player.z - cam.target.z) * k;
  cam.target.y += (player.y + 1.3 - cam.target.y) * (1 - Math.exp(-dt * 5));
  const sway = reduceMotion ? 0 : Math.sin(chowdie.phase) * 0.05 * player.speed01;
  const cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch);
  camera.position.set(cam.target.x + Math.sin(cam.yaw) * cp * cam.dist, cam.target.y + sp * cam.dist + sway, cam.target.z + Math.cos(cam.yaw) * cp * cam.dist);
  const g = Math.max(world.top(Math.floor(camera.position.x), Math.floor(camera.position.z)), WATER_Y) + 0.7;
  if (camera.position.y < g) camera.position.y = g;
  camera.lookAt(cam.target);
  sky.position.copy(camera.position);
}

// ---------- adaptive quality ----------
const fpsEl = document.getElementById('fps');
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

// ---------- loop ----------
const clock = new THREE.Clock();
let time = 0;
function frame() {
  const dt = Math.min(clock.getDelta(), 0.05);
  time += dt;
  updatePlayer(dt);
  updateWala(dt);
  updateRobot(dt, time);
  updateQuiz(dt, time);
  chowdie.root.position.set(player.x, player.y, player.z); chowdie.root.rotation.y = player.face;
  wala.root.position.set(walaS.x, walaS.y, walaS.z); wala.root.rotation.y = walaS.face;
  animateCritter(chowdie, dt, player.speed01, reduceMotion, time);
  animateCritter(wala, dt, walaS.speed01, reduceMotion, time);
  chowBlob.position.set(player.x, (floorAt(player.x, player.z, player.y + 0.2) ?? player.y) + 0.02, player.z);
  walaBlob.position.set(walaS.x, (floorAt(walaS.x, walaS.z, walaS.y + 0.2) ?? walaS.y) + 0.02, walaS.z);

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
  for (let i = popping.length - 1; i >= 0; i--) {
    const p = popping[i]; p.t += dt;
    const t = Math.min(1, p.t / 0.28);
    p.m.scale.setScalar(t < 1 ? 0.1 + 1.05 * Math.sin(t * Math.PI / 2) : 1);
    if (t >= 1) { world.set(p.x, p.y, p.z, p.block); rebuildAround(p.x, p.z); scene.remove(p.m); popping.splice(i, 1); }
  }
  marker.rotation.z += dt * 2;
  if (toastTimer > 0) { toastTimer -= dt; if (toastTimer <= 0) toastEl.hidden = true; }
  if (hintTimer > 0 && !hintEl.hidden) { hintTimer -= dt; if (hintTimer <= 0) hintEl.hidden = true; }

  updateCamera(dt, time);
  renderer.render(scene, camera);
  adapt(dt);
  requestAnimationFrame(frame);
}
document.getElementById('loading').classList.add('gone');
requestAnimationFrame(frame);

// test hooks (read-only views, for the Playwright check)
window.__den = {
  get player() { return { x: player.x, y: player.y, z: player.z }; },
  get quiz() { return { a: quiz.a, b: quiz.b, ans: quiz.ans, state: quiz.state, answers: quiz.answers.map(m => ({ n: m.userData.n, x: m.userData.base.x, z: m.userData.base.z })) }; },
  get slots() { return slots.map(s => ({ item: s.item, count: s.count })); },
  get fps() { return fps; },
  walkTo(x, z) { walkTarget = { x, z }; },
  project(x, y, z) { const v = new THREE.Vector3(x, y, z).project(camera); return { x: (v.x + 1) / 2 * innerWidth, y: (1 - v.y) / 2 * innerHeight }; },
  blockAt(x, y, z) { return world.get(x, y, z); },
  top(x, z) { return world.top(x, z); },
  get hintVisible() { return !hintEl.hidden; },
  get shadows() { return renderer.shadowMap.enabled; },
  get dpr() { return renderer.getPixelRatio(); },
  setCam(y, p, d) { cam.yaw = y; if (p) cam.pitch = p; if (d) cam.dist = d; },
};
