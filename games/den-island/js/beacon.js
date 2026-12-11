/* Den Island remake (Stream A): the Friend Beacon on Beacon Hill, seen from anywhere on the island.
   Not voxels: one merged mesh of stone (the tower, plus a hazy far shape of the hill under it) and one of glow (the four
   gem rings and the lamp), both with fog off and outside chunk culling: 2 draw calls, a few hundred triangles, built once.
   The far hill sits a hair inside the real terraces, so near by the voxels hide it; past the cull distance it stays, so
   the hill and its tower stand out over the mist. A ring glows in its gem's colour once save.saga.gems holds that gem;
   with all four the lamp shines gold. refresh(save) recolours (cheap: one colour buffer). */
import { BEACON, litRings } from './regions.js';
import { HILL_TOP } from './regionworld.js';

const hex = h => [parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255];
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const HAZE = [0.80, 0.93, 1.0];   // main.js HORIZON
/* face shading for unlit vertex colours: top, sides (x), sides (z), bottom */
const SHADE = { top: 1, x: 0.8, z: 0.68, bottom: 0.5 };

/* box geometry pushed into a {pos, col, idx} bucket; col: { top, side } as [r, g, b] */
function box(b, x0, y0, z0, x1, y1, z1, col) {
  const faces = [
    { n: 'top', v: [[x0, y1, z0], [x0, y1, z1], [x1, y1, z1], [x1, y1, z0]] },
    { n: 'bottom', v: [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]] },
    { n: 'x', v: [[x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]] },
    { n: 'x', v: [[x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [x0, y0, z0]] },
    { n: 'z', v: [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]] },
    { n: 'z', v: [[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]] },
  ];
  for (const f of faces) {
    const base = b.pos.length / 3, c = (f.n === 'top' ? col.top : col.side).map(v => v * (col.flat ? 1 : SHADE[f.n]));
    for (const p of f.v) { b.pos.push(...p); b.col.push(...c); }
    b.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
}

/* the parts, in world units (pure: tests read it) */
export function beaconParts() {
  const B = BEACON, stone = { top: hex('#D9D4C8'), side: hex('#C9C2B4') }, dark = { top: hex('#8E8778'), side: hex('#7E7768') };
  const x0 = B.x0, x1 = B.x1 + 1, z0 = B.z0, z1 = B.z1 + 1, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  const hill = [];   // the far hill: top plateau and three terraces (a hair inside the voxels), hazy grass and stone
  const T = HILL_TOP, grass = mix(hex('#7CC350'), HAZE, 0.5), rock = mix(hex('#B9BCC4'), HAZE, 0.5);
  [[0, 13], [2, 11], [4, 9], [6, 7]].forEach(([e, y]) => hill.push({ b: [T.x0 - e + 0.06, 3.9, T.z0 - e + 0.06, T.x1 + 1 + e - 0.06, y - 0.08, T.z1 + 1 + e - 0.06], col: { top: grass, side: rock } }));
  const tower = [
    { b: [x0, B.y0 - 0.05, z0, x1, B.y0 + 1.5, z1], col: dark },                                  // the plinth
    { b: [x0 + 0.5, B.y0 + 1.5, z0 + 0.5, x1 - 0.5, B.y0 + 2.2, z1 - 0.5], col: stone },           // a step
    { b: [cx - 1.5, B.y0 + 2.2, cz - 1.5, cx + 1.5, B.lamp.y - 0.6, cz + 1.5], col: stone },       // the shaft
    { b: [cx - 2, B.lamp.y - 0.6, cz - 2, cx + 2, B.lamp.y - 0.1, cz + 2], col: dark },            // the lamp's ledge
    { b: [cx - 2.1, B.lamp.y + 2.6, cz - 2.1, cx + 2.1, B.lamp.y + 3.1, cz + 2.1], col: dark },    // the roof
    { b: [cx - 1.2, B.lamp.y + 3.1, cz - 1.2, cx + 1.2, B.lamp.y + 3.9, cz + 1.2], col: stone },   // the roof's crown
    { b: [cx - 0.35, B.lamp.y + 3.9, cz - 0.35, cx + 0.35, B.lamp.y + 4.9, cz + 0.35], col: { top: hex('#FFD45A'), side: hex('#E0A020') } },   // the finial
  ];
  for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) tower.push({ b: [cx + dx * 1.75 - 0.25, B.lamp.y - 0.1, cz + dz * 1.75 - 0.25, cx + dx * 1.75 + 0.25, B.lamp.y + 2.6, cz + dz * 1.75 + 0.25], col: dark });   // lamp posts
  const rings = B.rings.map(r => ({ gem: r.gem, color: r.color, b: [cx - 1.9, r.y - 0.45, cz - 1.9, cx + 1.9, r.y + 0.45, cz + 1.9] }));
  const lamp = { b: [cx - 1.4, B.lamp.y - 0.1, cz - 1.4, cx + 1.4, B.lamp.y + 2.6, cz + 1.4] };
  return { hill, tower, rings, lamp };
}

const OFF = hex('#5B6478'), LAMP_OFF = hex('#6E7486'), LAMP_ON = hex('#FFE38A');
/* the colours for the ring and lamp boxes: [r, g, b] each, rings then the lamp */
export function glowColours(save) {
  const lit = litRings(save), all = lit.every(Boolean);
  const rings = BEACON.rings.map((r, i) => (lit[i] ? hex(r.color) : OFF));
  const lamp = all ? LAMP_ON : mix(LAMP_OFF, LAMP_ON, lit.filter(Boolean).length * 0.12);
  return { rings, lamp, lit, all };
}

/* ctx: { THREE, scene, getSave, reduceMotion } */
export function createBeacon({ THREE, scene, getSave, reduceMotion = false }) {
  const parts = beaconParts();
  const stoneB = { pos: [], col: [], idx: [] }, glowB = { pos: [], col: [], idx: [] };
  for (const p of [...parts.hill, ...parts.tower]) box(stoneB, ...p.b, p.col);
  const slots = [];   // per glow box: its first colour float and its float count
  for (const p of [...parts.rings, parts.lamp]) { const at = glowB.col.length; box(glowB, ...p.b, { top: [1, 1, 1], side: [1, 1, 1], flat: true }); slots.push([at, glowB.col.length - at]); }
  const geo = b => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(b.pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(b.col, 3));
    g.setIndex(b.idx); g.computeBoundingSphere(); return g;
  };
  const stone = new THREE.Mesh(geo(stoneB), new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }));
  const glowMat = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false });
  const glow = new THREE.Mesh(geo(glowB), glowMat);
  for (const m of [stone, glow]) { m.frustumCulled = true; m.matrixAutoUpdate = false; m.updateMatrix(); m.userData.beacon = true; scene.add(m); }
  stone.renderOrder = 1; glow.renderOrder = 1;   // after the chunks: the hidden far hill costs no fill where voxels stand
  let state = null, t = 0;
  function refresh(save = getSave()) {
    const c = glowColours(save), arr = glow.geometry.attributes.color.array;
    [...c.rings, c.lamp].forEach((rgb, i) => { const [at, n] = slots[i]; for (let k = 0; k < n; k += 3) { arr[at + k] = rgb[0]; arr[at + k + 1] = rgb[1]; arr[at + k + 2] = rgb[2]; } });
    glow.geometry.attributes.color.needsUpdate = true;
    state = { lit: c.lit, all: c.all };
    return state;
  }
  refresh();
  let lastKey = '';
  return {
    stone, glow,
    refresh,
    /* each frame: relight when the gems change; a gentle pulse while any ring is lit (none with reduce-motion) */
    update(dt) {
      const s = getSave(), key = s && s.saga && Array.isArray(s.saga.gems) ? s.saga.gems.join() : '';
      if (key !== lastKey) { lastKey = key; refresh(s); }
      t += dt;
      const k = reduceMotion || !state.lit.some(Boolean) ? 1 : 0.88 + 0.12 * Math.sin(t * 2.2);
      glowMat.color.setRGB(k, k, k);
    },
    snapshot() { return { lit: state.lit.slice(), all: state.all, calls: 2, triangles: (stone.geometry.index.count + glow.geometry.index.count) / 3, x: BEACON.x, z: BEACON.z, top: BEACON.lamp.y + 4.9 }; },
  };
}
