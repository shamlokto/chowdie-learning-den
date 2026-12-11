// Den Island: the crew rebuilt as block characters (Chowdie the otter, Wala the koala, Flamecharge the fire bird) + a little track robot.
import * as THREE from '../vendor/three.module.min.js';
import { canvas, px, rng, toTexture } from './blocks.js';

function mat(c, opts = {}) {
  const m = new THREE.MeshLambertMaterial({ map: toTexture(c, { mips: false }), ...opts });
  return m;
}
function fur(base, dark, light, seed, draw) {
  const [c, ctx] = canvas();
  const r = rng(seed);
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const v = r(); px(ctx, x, y, v < 0.1 ? dark : v < 0.22 ? light : base); }
  if (draw) draw(ctx, r);
  return c;
}
/* one draw call per run of faces that share a material, not one per face: faces are drawn in the order
   +x, -x, +y, -y, -z, +z, and the front (+z, slot 4, where blink swaps the face) always stays its own group */
function packFaces(g, mats) {
  const idx = g.index.array, old = Array.from(idx);
  g.clearGroups();
  let at = 0;
  for (const f of [0, 1, 2, 3, 5, 4]) {
    idx.set(old.slice(f * 6, f * 6 + 6), at);
    const last = g.groups[g.groups.length - 1];
    if (last && f !== 4 && last.materialIndex !== 4 && mats[last.materialIndex] === mats[f]) last.count += 6;
    else g.addGroup(at, 6, f);
    at += 6;
  }
}
function box(w, h, d, mats) {
  const geo = new THREE.BoxGeometry(w, h, d);
  if (Array.isArray(mats)) packFaces(geo, mats);
  const m = new THREE.Mesh(geo, mats);
  m.castShadow = true; m.receiveShadow = false;
  return m;
}
// BoxGeometry material order: +x, -x, +y, -y, +z (front), -z (back)
const faces = (side, top, bottom, front, back) => [side, side, top, bottom, front, back ?? side];

function eye(ctx, x, y, closed) {
  if (closed) { px(ctx, x, y + 2, '#24140c', 2, 1); return; }
  px(ctx, x, y, '#1c120c', 2, 3); px(ctx, x, y, '#ffffff'); px(ctx, x + 1, y + 2, '#4a3a33');
}

export function makeChowdie() {
  const C = { fur: '#8d5a32', dark: '#754624', light: '#a46c3f', cream: '#f2ddb8', creamD: '#e5c894', pink: '#f39ca2' };
  const furC = fur(C.fur, C.dark, C.light, 3);
  const furM = mat(furC);
  const creamM = mat(fur(C.cream, C.creamD, '#f8e8cb', 4));
  const headFront = closed => fur(C.fur, C.dark, C.light, 5, (ctx, r) => {
    for (let y = 8; y < 16; y++) for (let x = 2; x < 14; x++) if (!((y === 8 || y === 15) && (x < 4 || x > 11))) px(ctx, x, y, r() < 0.2 ? C.creamD : C.cream);
    px(ctx, 5, 7, C.cream, 6, 1);
    eye(ctx, 4, 5, closed); eye(ctx, 10, 5, closed);
    px(ctx, 2, 9, C.pink, 2, 2); px(ctx, 12, 9, C.pink, 2, 2);
  });
  const open = mat(headFront(false)), shut = mat(headFront(true));
  const muzzleFront = mat(fur(C.cream, C.creamD, '#f8e8cb', 6, ctx => {
    px(ctx, 6, 2, '#3a2216', 4, 3); px(ctx, 7, 2, '#7a5444');
    px(ctx, 5, 9, '#4a2a1a'); px(ctx, 6, 10, '#4a2a1a', 4, 1); px(ctx, 10, 9, '#4a2a1a');
    px(ctx, 0, 6, '#6b4a36', 3, 1); px(ctx, 13, 6, '#6b4a36', 3, 1); px(ctx, 0, 9, '#6b4a36', 2, 1); px(ctx, 14, 9, '#6b4a36', 2, 1);
  }));
  const bellyM = mat(fur(C.fur, C.dark, C.light, 7, (ctx, r) => {
    for (let y = 1; y < 16; y++) for (let x = 3; x < 13; x++) {
      if ((y < 3 || y > 14) && (x < 5 || x > 10)) continue;
      px(ctx, x, y, r() < 0.18 ? C.creamD : C.cream);
    }
  }));
  const pawM = mat(fur(C.fur, C.dark, C.light, 8, ctx => { px(ctx, 0, 12, C.dark, 16, 4); px(ctx, 3, 13, '#5e3820', 10, 2); }));
  const earFront = mat(fur(C.fur, C.dark, C.light, 9, ctx => px(ctx, 4, 5, '#5b3a22', 8, 8)));

  const root = new THREE.Group();
  const body = new THREE.Group(); root.add(body);
  const legs = [], arms = [];
  for (const sx of [-1, 1]) {
    const pivot = new THREE.Group(); pivot.position.set(0.15 * sx, 0.3, 0);
    const leg = box(0.24, 0.3, 0.28, pawM); leg.position.y = -0.15; pivot.add(leg); body.add(pivot); legs.push(pivot);
  }
  const torso = box(0.6, 0.56, 0.44, faces(furM, furM, furM, bellyM)); torso.position.y = 0.58; body.add(torso);
  for (const sx of [-1, 1]) {
    const pivot = new THREE.Group(); pivot.position.set(0.38 * sx, 0.8, 0.02);
    const arm = box(0.16, 0.42, 0.2, pawM); arm.position.y = -0.18; pivot.add(arm); body.add(pivot); arms.push(pivot);
  }
  const head = new THREE.Group(); head.position.y = 0.86; body.add(head);
  const headFaces = faces(furM, furM, furM, open);
  const skull = box(0.8, 0.64, 0.64, headFaces); skull.position.y = 0.3; head.add(skull);
  const muzzle = box(0.32, 0.2, 0.12, faces(creamM, creamM, creamM, muzzleFront)); muzzle.position.set(0, 0.17, 0.37); head.add(muzzle);
  for (const sx of [-1, 1]) { const ear = box(0.18, 0.16, 0.1, faces(furM, furM, furM, earFront)); ear.position.set(0.3 * sx, 0.68, -0.02); head.add(ear); }
  const tail = new THREE.Group(); tail.position.set(0, 0.42, -0.2); body.add(tail);
  const t1 = box(0.22, 0.18, 0.5, furM); t1.position.z = -0.24; tail.add(t1);
  const t2 = box(0.16, 0.13, 0.36, furM); t2.position.set(0, 0.06, -0.62); t2.rotation.x = -0.3; tail.add(t2);
  tail.rotation.x = 0.35;

  root.scale.setScalar(1.12);
  return { root, body, legs, arms, head, tail, blink: { mesh: skull, open, shut }, phase: 0, idleT: 0 };
}

export function makeWala() {
  const C = { grey: '#a3adbd', dark: '#959fb0', light: '#b3bccb', belly: '#e6e8ec', pink: '#f4a6b0', nose: '#3c424d' };
  const furM = mat(fur(C.grey, C.dark, C.light, 13));
  const headFront = closed => fur(C.grey, C.dark, C.light, 14, ctx => {
    eye(ctx, 3, 4, closed); eye(ctx, 11, 4, closed);
    px(ctx, 1, 9, C.pink, 3, 2); px(ctx, 12, 9, C.pink, 3, 2);
    px(ctx, 6, 13, '#3a3036'); px(ctx, 7, 14, '#3a3036', 2, 1); px(ctx, 9, 13, '#3a3036');
  });
  const open = mat(headFront(false)), shut = mat(headFront(true));
  const noseM = mat(fur(C.nose, '#2f343d', '#4e5561', 15, ctx => px(ctx, 4, 3, '#6b7380', 3, 2)));
  const earFront = mat(fur(C.grey, C.dark, '#d7dbe1', 16, (ctx, r) => {
    for (let y = 3; y < 14; y++) for (let x = 3; x < 13; x++) px(ctx, x, y, r() < 0.2 ? '#ec92a0' : C.pink);
    for (let i = 0; i < 6; i++) px(ctx, (r() * 16) | 0, (r() * 3) | 0, '#e8ebef');
  }));
  const bellyM = mat(fur(C.grey, C.dark, C.light, 17, (ctx, r) => {
    for (let y = 2; y < 16; y++) for (let x = 3; x < 13; x++) { if (y < 4 && (x < 5 || x > 10)) continue; px(ctx, x, y, r() < 0.18 ? '#d3d6dc' : C.belly); }
  }));
  const pawM = mat(fur(C.grey, C.dark, C.light, 18, ctx => px(ctx, 0, 12, C.dark, 16, 4)));
  const bowM = new THREE.MeshLambertMaterial({ color: 0xd8282c });
  const leafM = new THREE.MeshLambertMaterial({ color: 0x4fae4a });

  const root = new THREE.Group();
  const body = new THREE.Group(); root.add(body);
  const legs = [], arms = [];
  for (const sx of [-1, 1]) {
    const pivot = new THREE.Group(); pivot.position.set(0.15 * sx, 0.28, 0);
    const leg = box(0.24, 0.28, 0.26, pawM); leg.position.y = -0.14; pivot.add(leg); body.add(pivot); legs.push(pivot);
  }
  const torso = box(0.6, 0.54, 0.44, faces(furM, furM, furM, bellyM)); torso.position.y = 0.55; body.add(torso);
  for (const sx of [-1, 1]) {
    const pivot = new THREE.Group(); pivot.position.set(0.38 * sx, 0.76, 0.02);
    const arm = box(0.16, 0.4, 0.2, pawM); arm.position.y = -0.17; pivot.add(arm); body.add(pivot); arms.push(pivot);
    if (sx < 0) { const leaf = box(0.06, 0.4, 0.16, leafM); leaf.position.set(0, -0.3, 0.14); leaf.rotation.x = 0.5; pivot.add(leaf); }
  }
  const head = new THREE.Group(); head.position.y = 0.82; body.add(head);
  const skull = box(0.76, 0.6, 0.6, faces(furM, furM, furM, open)); skull.position.y = 0.3; head.add(skull);
  const nose = box(0.2, 0.24, 0.1, faces(noseM, noseM, noseM, noseM)); nose.position.set(0, 0.28, 0.34); head.add(nose);
  for (const sx of [-1, 1]) {
    const ear = box(0.32, 0.32, 0.12, faces(furM, furM, furM, earFront)); ear.position.set(0.44 * sx, 0.56, -0.02); head.add(ear);
  }
  const bow = new THREE.Group(); bow.position.set(0.3, 0.78, 0.02); head.add(bow);
  const k = box(0.08, 0.08, 0.08, bowM); bow.add(k);
  for (const sx of [-1, 1]) { const w = box(0.14, 0.14, 0.06, bowM); w.position.x = 0.1 * sx; w.rotation.z = 0.35 * sx; bow.add(w); }
  root.scale.setScalar(1.0);

  return { root, body, legs, arms, head, tail: null, blink: { mesh: skull, open, shut }, phase: 0, idleT: 1.3 };
}

/* Flamecharge (img/crew/flamecharge.webp): an orange fire bird with a cream belly with yellow zigzags,
   a red-orange flame crest, a yellow beak and feet, and a flame tail. */
export function makeFlamecharge() {
  const C = { orange: '#f07a2a', dark: '#d9611c', light: '#ff9a45', cream: '#fbe7b8', creamD: '#f2d391', zig: '#f2c230', red: '#e0402a', yellow: '#f5b829', pink: '#f49a8c' };
  const furM = mat(fur(C.orange, C.dark, C.light, 21));
  const headFront = closed => fur(C.orange, C.dark, C.light, 22, ctx => {
    px(ctx, 3, 3, '#6b2a14', 4, 1); px(ctx, 9, 3, '#6b2a14', 4, 1);   // brows
    eye(ctx, 4, 4, closed); eye(ctx, 10, 4, closed);
    px(ctx, 1, 9, C.pink, 3, 2); px(ctx, 12, 9, C.pink, 3, 2);
  });
  const open = mat(headFront(false)), shut = mat(headFront(true));
  const beakM = mat(fur(C.yellow, '#d99a1a', '#ffd15a', 23, ctx => px(ctx, 0, 12, '#c9801a', 16, 4)));
  const bellyM = mat(fur(C.orange, C.dark, C.light, 24, (ctx, r) => {
    for (let y = 2; y < 16; y++) for (let x = 3; x < 13; x++) { if (y < 4 && (x < 5 || x > 10)) continue; px(ctx, x, y, r() < 0.15 ? C.creamD : C.cream); }
    for (const y0 of [6, 11]) for (let x = 4; x < 12; x++) px(ctx, x, y0 + (x % 2), C.zig);   // the zigzags
  }));
  const wingM = mat(fur(C.orange, C.red, C.light, 25, ctx => { for (let y = 10; y < 16; y++) for (let x = 0; x < 16; x += 3) px(ctx, x, y, C.red, 2, 1); }));
  const footM = mat(fur(C.yellow, '#d99a1a', '#ffd15a', 26));
  const flameM = mat(fur(C.red, '#c42a1c', '#ff6a3a', 27, ctx => { px(ctx, 5, 0, C.yellow, 6, 5); px(ctx, 7, 0, '#ffe58a', 2, 3); }));
  const flameY = new THREE.MeshLambertMaterial({ color: 0xffc230, emissive: 0xff8a10, emissiveIntensity: 0.25 });

  const root = new THREE.Group();
  const body = new THREE.Group(); root.add(body);
  const legs = [], arms = [];
  for (const sx of [-1, 1]) {
    const pivot = new THREE.Group(); pivot.position.set(0.14 * sx, 0.28, 0);
    const leg = box(0.1, 0.28, 0.1, footM); leg.position.y = -0.14; pivot.add(leg);
    const toes = box(0.2, 0.06, 0.24, footM); toes.position.set(0, -0.26, 0.05); pivot.add(toes);
    body.add(pivot); legs.push(pivot);
  }
  const torso = box(0.62, 0.56, 0.46, faces(furM, furM, furM, bellyM)); torso.position.y = 0.56; body.add(torso);
  for (const sx of [-1, 1]) {
    const pivot = new THREE.Group(); pivot.position.set(0.38 * sx, 0.8, 0);
    const wing = box(0.12, 0.46, 0.34, wingM); wing.position.y = -0.2; pivot.add(wing); body.add(pivot); arms.push(pivot);
  }
  const head = new THREE.Group(); head.position.y = 0.84; body.add(head);
  const skull = box(0.72, 0.6, 0.6, faces(furM, furM, furM, open)); skull.position.y = 0.3; head.add(skull);
  const beak = box(0.2, 0.18, 0.2, beakM); beak.position.set(0, 0.2, 0.38); head.add(beak);
  const tip = box(0.12, 0.1, 0.1, beakM); tip.position.set(0, 0.12, 0.5); head.add(tip);
  // flame crest: a fan of red spikes with yellow cores
  [[-0.2, 0.18, 0.3], [0, 0.3, 0], [0.2, 0.18, -0.3], [-0.08, 0.22, 0.15], [0.1, 0.24, -0.15]].forEach(([x, h, tilt], k) => {
    const sp = box(0.14, h, 0.14, k < 3 ? flameM : flameY); sp.position.set(x, 0.6 + h / 2, -0.08 - (k < 3 ? 0 : 0.04)); sp.rotation.z = -tilt; head.add(sp);
  });
  const tail = new THREE.Group(); tail.position.set(0, 0.45, -0.22); body.add(tail);
  [[-0.14, 0.45], [0, 0.6], [0.14, 0.45]].forEach(([x, len], k) => {
    const f = box(0.1, 0.1, len, k === 1 ? flameY : flameM); f.position.set(x, 0.05, -len / 2); f.rotation.y = x * 1.4; tail.add(f);
  });
  tail.rotation.x = -0.45;
  root.scale.setScalar(1.0);
  return { root, body, legs, arms, head, tail, blink: { mesh: skull, open, shut }, phase: 0, idleT: 2.1 };
}

/* ---------------------------------------------------------------------------------------------------------------
   Village folk (wave 1): Mommy (elephant), Flame (eagle), and the villagers Pebble (tortoise), Mango (parrot) and
   Toffee (goat). Same rig shape as the crew, so animateCritter moves them. Built for cheapness: each animal paints ONE
   64x64 atlas (plus a blink twin), every box maps its faces into that atlas, and the static parts are merged into one
   geometry. Cost per villager: 6 meshes = 6 draw calls (2 legs, torso, 2 arms, head), 2 materials, none cast a shadow.
   Our own blocky designs; Mommy and Flame take their colours from img/crew/mommy.webp and flame.webp. No text anywhere.
   --------------------------------------------------------------------------------------------------------------- */
const ATLAS = 64;
const cellOf = i => [(i % 4) * 16, ((i / 4) | 0) * 16];
function cellFill(ctx, i, base, dark, light, seed) {
  const [ox, oy] = cellOf(i), r = rng(seed);
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const v = r(); px(ctx, ox + x, oy + y, v < 0.1 ? dark : v < 0.22 ? light : base); }
}
const cp = (ctx, i, x, y, col, w = 1, h = 1) => { const [ox, oy] = cellOf(i); px(ctx, ox + x, oy + y, col, w, h); };

// a box whose faces sit in atlas cells: cells is one cell or [+x, -x, +y, -y, +z (front), -z (back)]
function partGeo(s, cells, p = [0, 0, 0], rot = [0, 0, 0]) {
  const g = new THREE.BoxGeometry(s[0], s[1], s[2]);
  const uv = g.attributes.uv, cs = Array.isArray(cells) ? cells : [cells, cells, cells, cells, cells, cells];
  for (let f = 0; f < 6; f++) {
    const [ox, oy] = cellOf(cs[f]);
    for (let k = 0; k < 4; k++) {
      const i = f * 4 + k, u = uv.getX(i), v = uv.getY(i);
      uv.setXY(i, (ox + 0.02 + u * 15.96) / ATLAS, 1 - (oy + 0.02 + (1 - v) * 15.96) / ATLAS);
    }
  }
  g.rotateX(rot[0]); g.rotateY(rot[1]); g.rotateZ(rot[2]);
  g.translate(p[0], p[1], p[2]);
  return g;
}
function mergeGeos(list) {
  const pos = [], nor = [], uvs = [], idx = [];
  let base = 0;
  for (const g of list) {
    pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); uvs.push(...g.attributes.uv.array);
    for (const i of g.index.array) idx.push(i + base);
    base += g.attributes.position.count; g.dispose();
  }
  const m = new THREE.BufferGeometry();
  m.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  m.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  m.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  m.setIndex(idx);
  return m;
}
const flatMesh = (geo, m) => { const o = new THREE.Mesh(geo, m); o.castShadow = false; o.receiveShadow = false; return o; };
// part = { s: size, c: cells, p: position, r: rotation }; mirror = flip x (and the z/y turn) for the left-hand twin
function gather(parts, sx = 1) {
  return mergeGeos(parts.map(q => partGeo(q.s, q.c, [q.p[0] * sx, q.p[1], q.p[2]], q.r ? [q.r[0], q.r[1] * sx, q.r[2] * sx] : undefined)));
}

/* spec: { paint(ctx, closed), legs: {pivot:[x,y,z], parts}, arms: {...}, torso: parts, head: {pivot:[x,y,z], parts}, scale, idleT }
   legs and arms are given for the +x side and mirrored. */
function buildCritter(spec) {
  const atlas = closed => { const [c, ctx] = canvas(ATLAS, ATLAS); spec.paint(ctx, closed); return c; };
  const open = new THREE.MeshLambertMaterial({ map: toTexture(atlas(false), { mips: false }) });
  const shut = new THREE.MeshLambertMaterial({ map: toTexture(atlas(true), { mips: false }) });
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const limb = (def, list) => {
    for (const sx of [-1, 1]) {
      const pivot = new THREE.Group(); pivot.position.set(def.pivot[0] * sx, def.pivot[1], def.pivot[2]);
      pivot.add(flatMesh(gather(def.parts, sx), open)); body.add(pivot); list.push(pivot);
    }
  };
  const legs = [], arms = [];
  limb(spec.legs, legs);
  body.add(flatMesh(gather(spec.torso), open));
  limb(spec.arms, arms);
  const head = new THREE.Group(); head.position.set(...spec.head.pivot); body.add(head);
  const skull = flatMesh(gather(spec.head.parts), open); head.add(skull);
  root.scale.setScalar(spec.scale || 1.1);
  return { root, body, legs, arms, head, tail: null, blink: { mesh: skull, open, shut }, phase: 0, idleT: spec.idleT || 0 };
}

const EYE = (ctx, i, x, y, closed, lash) => {
  if (closed) { cp(ctx, i, x, y + 2, '#24140c', 3, 1); return; }
  cp(ctx, i, x, y, '#1c120c', 3, 4); cp(ctx, i, x, y, '#ffffff'); cp(ctx, i, x + 1, y + 2, '#4a3a33');
  if (lash) { cp(ctx, i, x - 1, y - 1, '#1c120c'); cp(ctx, i, x + 3, y - 1, '#1c120c'); }
};

/* Mommy (img/crew/mommy.webp): a lavender elephant with big pink-lined ears, a trunk, a red bow, a cream belly and a lace collar. */
export function makeMommy() {
  const L = '#a590d8', D = '#8f7acb', H = '#bba9e6', PINK = '#f29aa8', CREAM = '#f3d9b4';
  return buildCritter({
    scale: 1.1, idleT: 0.7,
    paint(ctx, closed) {
      cellFill(ctx, 0, L, D, H, 41);
      cellFill(ctx, 1, L, D, H, 42);
      for (let y = 2; y < 16; y++) for (let x = 3; x < 13; x++) if (!((y < 4 || y > 13) && (x < 5 || x > 10))) cp(ctx, 1, x, y, (x + y) % 7 === 0 ? '#ecc9a0' : CREAM);
      cellFill(ctx, 2, L, D, H, 43);                                            // face
      EYE(ctx, 2, 3, 4, closed, true); EYE(ctx, 2, 10, 4, closed, true);
      cp(ctx, 2, 1, 9, PINK, 3, 2); cp(ctx, 2, 12, 9, PINK, 3, 2);
      cellFill(ctx, 3, PINK, '#e98597', '#f7b3bd', 44); for (let i = 0; i < 16; i++) { cp(ctx, 3, i, 0, L); cp(ctx, 3, i, 15, L); cp(ctx, 3, 0, i, L); cp(ctx, 3, 15, i, L); }   // ear, pink inside
      cellFill(ctx, 4, L, D, H, 45); for (let y = 2; y < 16; y += 4) cp(ctx, 4, 2, y, D, 12, 1);   // trunk ridges
      cellFill(ctx, 5, '#d8282c', '#b01e22', '#f04a4a', 46); cp(ctx, 5, 5, 5, '#ffd23a', 6, 6); cp(ctx, 5, 7, 7, '#d8282c', 2, 2);   // bow with a gold clasp
      cellFill(ctx, 6, L, D, H, 47); for (const x of [2, 7, 12]) cp(ctx, 6, x, 12, CREAM, 2, 3);   // toenails
      cellFill(ctx, 7, '#fbf3e4', '#efe3cf', '#ffffff', 48); for (let x = 1; x < 16; x += 4) cp(ctx, 7, x, 8, '#8f7acb', 2, 2);   // lace collar
      cellFill(ctx, 8, D, '#7d68b8', L, 49);
      cellFill(ctx, 9, D, '#6f5aa8', L, 50);
    },
    legs: { pivot: [0.2, 0.28, 0], parts: [{ s: [0.3, 0.28, 0.32], c: [0, 0, 0, 0, 6, 0], p: [0, -0.14, 0] }] },
    arms: { pivot: [0.42, 0.85, 0.02], parts: [{ s: [0.16, 0.4, 0.22], c: 0, p: [0, -0.17, 0] }] },
    torso: [
      { s: [0.72, 0.62, 0.56], c: [0, 0, 0, 0, 1, 8], p: [0, 0.6, 0] },
      { s: [0.62, 0.1, 0.5], c: 7, p: [0, 0.94, 0] },
      { s: [0.06, 0.06, 0.16], c: 0, p: [0, 0.42, -0.34] }, { s: [0.12, 0.12, 0.1], c: 9, p: [0, 0.38, -0.44] },
    ],
    head: {
      pivot: [0, 0.96, 0], parts: [
        { s: [0.8, 0.66, 0.64], c: [0, 0, 0, 0, 2, 0], p: [0, 0.33, 0] },
        { s: [0.5, 0.52, 0.08], c: [8, 8, 8, 8, 3, 8], p: [0.6, 0.42, -0.06], r: [0, -0.28, 0] },
        { s: [0.5, 0.52, 0.08], c: [8, 8, 8, 8, 3, 8], p: [-0.6, 0.42, -0.06], r: [0, 0.28, 0] },
        { s: [0.2, 0.3, 0.18], c: 4, p: [0, 0.16, 0.4] }, { s: [0.2, 0.22, 0.2], c: 4, p: [0, -0.06, 0.43] }, { s: [0.2, 0.12, 0.18], c: 4, p: [0, -0.2, 0.52] },
        { s: [0.12, 0.12, 0.12], c: 5, p: [0.26, 0.7, 0.1] },
        { s: [0.16, 0.14, 0.08], c: 5, p: [0.38, 0.74, 0.1], r: [0, 0, 0.4] }, { s: [0.16, 0.14, 0.08], c: 5, p: [0.14, 0.66, 0.1], r: [0, 0, -0.4] },
      ],
    },
  });
}

/* Flame (img/crew/flame.webp): a brown eagle with a white head, a hooked yellow beak, stern brows, pilot goggles on top,
   a red scarf, a tan belly with two wavy marks and yellow talons. */
export function makeFlame() {
  const B = '#7c4a2a', BD = '#653b20', BL = '#92603a', WHITE = '#f6f1e6', TAN = '#bb8a5e', YEL = '#f1b82a', RED = '#d6322c';
  return buildCritter({
    scale: 1.12, idleT: 2.1,
    paint(ctx, closed) {
      cellFill(ctx, 0, B, BD, BL, 51);
      cellFill(ctx, 1, B, BD, BL, 52);
      for (let y = 2; y < 16; y++) for (let x = 3; x < 13; x++) if (!(y < 4 && (x < 5 || x > 10))) cp(ctx, 1, x, y, (x * y) % 11 === 0 ? '#aa7a52' : TAN);
      for (const y0 of [5, 10]) for (let x = 4; x < 12; x++) cp(ctx, 1, x, y0 + ((x >> 1) % 2), '#6a3e22');                // the wavy marks
      cellFill(ctx, 2, WHITE, '#e6dfd0', '#ffffff', 53);                                                                  // face
      cp(ctx, 2, 2, 2, '#5a3319', 5, 1); cp(ctx, 2, 3, 3, '#5a3319', 3, 1); cp(ctx, 2, 9, 2, '#5a3319', 5, 1); cp(ctx, 2, 10, 3, '#5a3319', 3, 1);   // stern brows
      if (closed) { cp(ctx, 2, 3, 6, '#3a2216', 3, 1); cp(ctx, 2, 10, 6, '#3a2216', 3, 1); }
      else for (const x of [3, 10]) { cp(ctx, 2, x, 5, '#6a3e22', 3, 4); cp(ctx, 2, x + 1, 6, '#1c120c', 2, 2); cp(ctx, 2, x, 5, '#ffffff'); }
      cellFill(ctx, 3, WHITE, '#e6dfd0', '#ffffff', 54);
      cellFill(ctx, 4, YEL, '#d99a1a', '#ffd15a', 55); cp(ctx, 4, 0, 12, '#c9801a', 16, 4);
      cellFill(ctx, 5, B, BD, BL, 56); for (let y = 9; y < 16; y++) for (let x = 0; x < 16; x += 4) cp(ctx, 5, x, y, '#5a3319', 1, 1 + (y % 2)); cp(ctx, 5, 0, 15, BD, 16, 1);
      cellFill(ctx, 6, YEL, '#d99a1a', '#ffd15a', 57);
      cellFill(ctx, 7, RED, '#b8231f', '#ee5a50', 58);
      cellFill(ctx, 8, '#7fc8e8', '#5fa8d0', '#d8f2fc', 59); cp(ctx, 8, 0, 0, '#5a3a22', 16, 2); cp(ctx, 8, 0, 14, '#5a3a22', 16, 2); cp(ctx, 8, 0, 0, '#5a3a22', 2, 16); cp(ctx, 8, 14, 0, '#5a3a22', 2, 16); cp(ctx, 8, 3, 3, '#ffffff', 4, 2);   // glass lens
      cellFill(ctx, 9, '#6a4a30', '#523620', '#80603f', 60);
      cellFill(ctx, 10, BD, '#4f2d17', B, 61);
    },
    legs: { pivot: [0.14, 0.28, 0], parts: [{ s: [0.1, 0.28, 0.1], c: 6, p: [0, -0.14, 0] }, { s: [0.22, 0.06, 0.26], c: 6, p: [0, -0.26, 0.06] }] },
    arms: { pivot: [0.4, 0.84, 0], parts: [{ s: [0.12, 0.5, 0.36], c: 5, p: [0.02, -0.22, 0], r: [0, 0, -0.08] }] },
    torso: [
      { s: [0.66, 0.62, 0.5], c: [0, 0, 0, 0, 1, 10], p: [0, 0.58, 0] },
      { s: [0.58, 0.14, 0.52], c: 7, p: [0, 0.94, 0] },
      { s: [0.14, 0.34, 0.06], c: 7, p: [0.16, 0.76, 0.28], r: [0, 0, 0.12] },
      { s: [0.32, 0.1, 0.4], c: 10, p: [0, 0.34, -0.38], r: [-0.35, 0, 0] },
    ],
    head: {
      pivot: [0, 0.96, 0], parts: [
        { s: [0.7, 0.6, 0.6], c: [3, 3, 3, 3, 2, 3], p: [0, 0.3, 0] },
        { s: [0.22, 0.2, 0.26], c: 4, p: [0, 0.2, 0.42] }, { s: [0.14, 0.14, 0.1], c: 4, p: [0, 0.08, 0.54] },
        { s: [0.76, 0.07, 0.66], c: 9, p: [0, 0.56, 0] },
        { s: [0.24, 0.22, 0.1], c: 8, p: [0.17, 0.66, 0.1] }, { s: [0.24, 0.22, 0.1], c: 8, p: [-0.17, 0.66, 0.1] },
      ],
    },
  });
}

/* the three villagers: a look is data, makeVillager(look) builds the animal it names */
export const VILLAGER_LOOKS = {
  pebble: { id: 'pebble', animal: 'tortoise', skin: '#6aa955', skinD: '#558f43', shell: '#8b6a3c', shellD: '#6e5230', rim: '#c9a566', belly: '#e6d3a0' },
  mango: { id: 'mango', animal: 'parrot', body: '#3fb04c', bodyD: '#2f9440', head: '#e8412e', beak: '#f6e7b4', wing: '#2e9aa8', wingTip: '#f2c230', tail: '#2d6fd0' },
  toffee: { id: 'toffee', animal: 'goat', fur: '#efd9b0', furD: '#dcc294', patch: '#a9743f', horn: '#d8b878', hoof: '#4a3322', nose: '#f0a59a' },
  fizz: { id: 'fizz', animal: 'frog', skin: '#5cbf4a', skinD: '#43a036', belly: '#d8f0a0', apron: '#f6efe0', apronD: '#d8cdb4', eye: '#fff8d0', cheek: '#f29aa0' },
  /* more-to-do M1: the learning places' hosts */
  kiki: { id: 'kiki', animal: 'parrot', body: '#f2c230', bodyD: '#d9a81c', head: '#2d6fd0', beak: '#f6e7b4', wing: '#e8412e', wingTip: '#3fb04c', tail: '#8a3fd0' },
  lily: { id: 'lily', animal: 'frog', skin: '#4fb8a0', skinD: '#3a9a84', belly: '#d8f4e0', apron: '#ffd8e6', apronD: '#efb8cc', eye: '#fff8d0', cheek: '#f29aa0' },
  mossy: { id: 'mossy', animal: 'tortoise', skin: '#8cbf5a', skinD: '#73a346', shell: '#5d8a3a', shellD: '#4a702e', rim: '#c9d27a', belly: '#eadfa8' },
  /* the Den Portal: Twinkle, the pet that hatches from Chowdie's mystery egg (our own: a round moon-puff with a star antenna) */
  twinkle: { id: 'twinkle', animal: 'moonpuff', fluff: '#b9a8ff', fluffD: '#9d8af0', fluffL: '#d6ccff', belly: '#f4efff', star: '#ffd84a', cheek: '#ff9ec4', wing: '#e8f6ff' },
  digby: { id: 'digby', animal: 'mole', fur: '#5a3d2b', furD: '#47301f', snout: '#f2a0a8', paw: '#f0c0b0', helmet: '#f2c230', helmetD: '#c99a14', lamp: '#fff6b0' },
};

/* Fizz: a round green frog with big eyes on top and a little cream apron with a bottle on its pocket */
function frog(k) {
  return buildCritter({
    scale: 1.0, idleT: 1.3,
    paint(ctx, closed) {
      cellFill(ctx, 0, k.skin, k.skinD, '#78d062', 111);
      cellFill(ctx, 1, k.apron, k.apronD, '#ffffff', 112); cp(ctx, 1, 0, 0, k.skin, 2, 16); cp(ctx, 1, 14, 0, k.skin, 2, 16);   // the apron front
      cp(ctx, 1, 6, 9, '#7ad0e8', 4, 5); cp(ctx, 1, 7, 7, '#7ad0e8', 2, 2); cp(ctx, 1, 7, 10, '#c8f4ff');                   // a bottle on the pocket
      cellFill(ctx, 2, k.skin, k.skinD, '#78d062', 113);                                // face: a wide smile, pink cheeks
      cp(ctx, 2, 3, 10, '#2c5a20', 10, 1); cp(ctx, 2, 2, 9, '#2c5a20'); cp(ctx, 2, 13, 9, '#2c5a20');
      cp(ctx, 2, 1, 7, k.cheek, 2, 2); cp(ctx, 2, 13, 7, k.cheek, 2, 2);
      cellFill(ctx, 3, k.eye, '#e8e0b0', '#ffffff', 114);                               // eye bumps
      if (closed) cp(ctx, 3, 2, 8, '#1c120c', 12, 2); else { cp(ctx, 3, 5, 5, '#1c120c', 6, 6); cp(ctx, 3, 6, 6, '#ffffff', 2, 2); }
      cellFill(ctx, 4, k.belly, '#c0e088', '#e8f8c0', 115);
    },
    legs: { pivot: [0.18, 0.2, 0.04], parts: [{ s: [0.22, 0.2, 0.3], c: 0, p: [0, -0.1, 0.04] }] },
    arms: { pivot: [0.34, 0.56, 0.06], parts: [{ s: [0.12, 0.26, 0.14], c: 0, p: [0, -0.12, 0] }] },
    torso: [{ s: [0.62, 0.5, 0.52], c: [0, 0, 0, 4, 1, 0], p: [0, 0.44, 0] }],
    head: {
      pivot: [0, 0.68, 0.02], parts: [
        { s: [0.66, 0.34, 0.54], c: [0, 0, 0, 0, 2, 0], p: [0, 0.16, 0] },
        { s: [0.2, 0.18, 0.18], c: [0, 0, 3, 0, 3, 0], p: [0.18, 0.4, 0.08] }, { s: [0.2, 0.18, 0.18], c: [0, 0, 3, 0, 3, 0], p: [-0.18, 0.4, 0.08] },
      ],
    },
  });
}

/* Digby: a dark brown mole with big digging paws, a pink snout and a yellow helmet with a little lamp (a bright atlas
   cell, no light object) */
function mole(k) {
  return buildCritter({
    scale: 1.0, idleT: 2.1,
    paint(ctx, closed) {
      cellFill(ctx, 0, k.fur, k.furD, '#6e4c36', 101);
      cellFill(ctx, 1, k.fur, k.furD, '#6e4c36', 102); for (let y = 3; y < 16; y++) for (let x = 3; x < 13; x++) cp(ctx, 1, x, y, (x + y) % 6 === 0 ? '#7a5a44' : '#86644c');   // lighter belly
      cellFill(ctx, 2, k.fur, k.furD, '#6e4c36', 103);                                // face: tiny eyes, a pink snout
      if (closed) { cp(ctx, 2, 4, 6, '#140c08', 2, 1); cp(ctx, 2, 10, 6, '#140c08', 2, 1); }
      else for (const x of [4, 10]) { cp(ctx, 2, x, 5, '#140c08', 2, 2); cp(ctx, 2, x, 5, '#ffffff'); }
      cp(ctx, 2, 6, 9, k.snout, 4, 3); cp(ctx, 2, 7, 9, '#c8707a', 2, 1);
      cellFill(ctx, 3, k.helmet, k.helmetD, '#ffd95a', 104); cp(ctx, 3, 0, 13, k.helmetD, 16, 3);   // helmet
      cellFill(ctx, 4, k.lamp, '#ffe680', '#ffffff', 105);                             // the lamp
      cellFill(ctx, 5, k.paw, '#d8a090', '#ffd8c8', 106); for (const x of [1, 5, 9, 13]) cp(ctx, 5, x, 12, '#fff4e8', 2, 4);   // big claws
      cellFill(ctx, 6, k.snout, '#d88088', '#ffc0c8', 107);
    },
    legs: { pivot: [0.16, 0.22, 0], parts: [{ s: [0.2, 0.22, 0.22], c: 0, p: [0, -0.11, 0] }] },
    arms: { pivot: [0.34, 0.6, 0.1], parts: [{ s: [0.16, 0.26, 0.18], c: 0, p: [0, -0.1, 0] }, { s: [0.26, 0.08, 0.3], c: 5, p: [0.02, -0.26, 0.06] }] },
    torso: [{ s: [0.62, 0.6, 0.56], c: [0, 0, 0, 0, 1, 0], p: [0, 0.5, 0] }],
    head: {
      pivot: [0, 0.8, 0.04], parts: [
        { s: [0.5, 0.42, 0.46], c: [0, 0, 0, 0, 2, 0], p: [0, 0.2, 0] },
        { s: [0.16, 0.12, 0.16], c: 6, p: [0, 0.12, 0.3] },
        { s: [0.56, 0.18, 0.52], c: 3, p: [0, 0.48, -0.02] },
        { s: [0.16, 0.14, 0.08], c: 4, p: [0, 0.5, 0.27] },
      ],
    },
  });
}

function tortoise(k) {
  return buildCritter({
    scale: 1.3, idleT: 3.3,
    paint(ctx, closed) {
      cellFill(ctx, 0, k.skin, k.skinD, '#80c06a', 71);
      cellFill(ctx, 1, k.skin, k.skinD, '#80c06a', 72);                             // face: sleepy, kind
      if (closed) { cp(ctx, 1, 3, 6, '#24140c', 3, 1); cp(ctx, 1, 10, 6, '#24140c', 3, 1); }
      else for (const x of [3, 10]) { cp(ctx, 1, x, 5, '#1c120c', 3, 3); cp(ctx, 1, x, 5, '#ffffff'); cp(ctx, 1, x, 4, k.skinD, 3, 1); }   // droopy lids
      cp(ctx, 1, 5, 11, '#3d6a2c', 6, 1); cp(ctx, 1, 4, 10, '#3d6a2c'); cp(ctx, 1, 11, 10, '#3d6a2c');                                       // gentle smile
      cellFill(ctx, 2, k.shell, k.shellD, '#a2814a', 73);                          // shell top: hexagon plates
      for (let i = 0; i < 16; i++) { cp(ctx, 2, i, 0, k.shellD); cp(ctx, 2, i, 7, k.shellD); cp(ctx, 2, i, 15, k.shellD); cp(ctx, 2, 0, i, k.shellD); cp(ctx, 2, 7, i < 8 ? i : 0, k.shellD); cp(ctx, 2, 15, i, k.shellD); cp(ctx, 2, 3 + (i < 8 ? i : 0), i >= 8 ? i : 0, i >= 8 ? k.shellD : k.shell); }
      cellFill(ctx, 3, k.shell, k.shellD, '#a2814a', 74); for (let x = 0; x < 16; x += 5) cp(ctx, 3, x, 0, k.shellD, 1, 16); cp(ctx, 3, 0, 15, k.shellD, 16, 1);
      cellFill(ctx, 4, k.belly, '#d8c48a', '#f2e4b8', 75);
      cellFill(ctx, 5, k.skin, k.skinD, '#80c06a', 76); for (const x of [2, 7, 12]) cp(ctx, 5, x, 12, '#f2e4b8', 2, 3);   // claws
      cellFill(ctx, 6, k.skin, k.skinD, '#80c06a', 77);
      cellFill(ctx, 7, k.rim, '#b08e4e', '#dcbb7e', 78);
      cellFill(ctx, 9, '#9a9ea8', '#80848e', '#b8bcc5', 79);                          // a pebble, because he loves stone
    },
    legs: { pivot: [0.3, 0.22, -0.26], parts: [{ s: [0.22, 0.22, 0.22], c: [0, 0, 0, 0, 5, 0], p: [0, -0.11, 0] }] },
    arms: { pivot: [0.3, 0.22, 0.26], parts: [{ s: [0.22, 0.22, 0.22], c: [0, 0, 0, 0, 5, 0], p: [0, -0.11, 0] }] },
    torso: [
      { s: [0.84, 0.16, 0.8], c: [7, 7, 7, 4, 7, 7], p: [0, 0.3, 0] },
      { s: [0.78, 0.2, 0.74], c: [3, 3, 2, 3, 3, 3], p: [0, 0.48, 0] },
      { s: [0.56, 0.16, 0.52], c: [3, 3, 2, 3, 3, 3], p: [0, 0.66, 0] },
      { s: [0.28, 0.1, 0.26], c: 2, p: [0, 0.78, 0] },
      { s: [0.12, 0.1, 0.12], c: 9, p: [0.18, 0.86, 0.12] },
      { s: [0.1, 0.1, 0.16], c: 0, p: [0, 0.26, -0.46] },
    ],
    head: { pivot: [0, 0.3, 0.44], parts: [{ s: [0.2, 0.18, 0.2], c: 0, p: [0, 0.07, -0.1] }, { s: [0.36, 0.32, 0.36], c: [0, 0, 6, 0, 1, 0], p: [0, 0.14, 0.1] }] },
  });
}

function parrot(k) {
  return buildCritter({
    scale: 1.1, idleT: 4.4,
    paint(ctx, closed) {
      cellFill(ctx, 0, k.body, k.bodyD, '#5ccb62', 81);
      cellFill(ctx, 1, k.body, k.bodyD, '#5ccb62', 82); for (let y = 2; y < 16; y++) for (let x = 3; x < 13; x++) if (!(y < 4 && (x < 5 || x > 10))) cp(ctx, 1, x, y, (x + y) % 5 === 0 ? '#c8e66a' : '#e2f08a');   // yellow-green belly
      cellFill(ctx, 2, k.head, '#c9301f', '#f46a4a', 83);                            // face: red, white eye patches
      for (const x of [2, 9]) { cp(ctx, 2, x, 3, '#fff6e0', 5, 6); cp(ctx, 2, x, 3, k.head); cp(ctx, 2, x + 4, 3, k.head); cp(ctx, 2, x, 8, k.head); cp(ctx, 2, x + 4, 8, k.head); }
      if (closed) { cp(ctx, 2, 4, 6, '#24140c', 3, 1); cp(ctx, 2, 11, 6, '#24140c', 3, 1); }
      else for (const x of [4, 11]) { cp(ctx, 2, x, 4, '#1c120c', 2, 4); cp(ctx, 2, x, 4, '#ffffff'); }
      cellFill(ctx, 3, k.head, '#c9301f', '#f46a4a', 84);
      cellFill(ctx, 4, k.beak, '#e0cc90', '#fff6d0', 85); cp(ctx, 4, 0, 12, '#c8a860', 16, 4);
      cellFill(ctx, 5, k.wing, '#1f7f8c', '#4cb8c4', 86); cp(ctx, 5, 0, 0, k.body, 16, 5); cp(ctx, 5, 0, 12, k.wingTip, 16, 4); cp(ctx, 5, 0, 15, '#d8a010', 16, 1);   // green shoulder, blue wing, yellow tip
      cellFill(ctx, 6, '#e8923a', '#c97424', '#f6b060', 87);
      cellFill(ctx, 7, k.tail, '#1f55a8', '#4a8be8', 88); cp(ctx, 7, 0, 0, '#d8282c', 16, 3); cp(ctx, 7, 0, 3, k.body, 16, 2);
      cellFill(ctx, 8, '#f2c230', '#d8a010', '#ffd95a', 89);
    },
    legs: { pivot: [0.1, 0.28, 0], parts: [{ s: [0.07, 0.28, 0.07], c: 6, p: [0, -0.14, 0] }, { s: [0.18, 0.05, 0.22], c: 6, p: [0, -0.26, 0.06] }] },
    arms: { pivot: [0.34, 0.84, 0], parts: [{ s: [0.1, 0.5, 0.3], c: 5, p: [0.02, -0.22, 0], r: [0, 0, -0.06] }] },
    torso: [
      { s: [0.54, 0.6, 0.46], c: [0, 0, 0, 0, 1, 0], p: [0, 0.58, 0] },
      { s: [0.22, 0.1, 0.54], c: 7, p: [0, 0.42, -0.44], r: [0.55, 0, 0] }, { s: [0.12, 0.08, 0.4], c: 7, p: [0.12, 0.32, -0.56], r: [0.55, 0.12, 0] }, { s: [0.12, 0.08, 0.4], c: 7, p: [-0.12, 0.32, -0.56], r: [0.55, -0.12, 0] },
    ],
    head: {
      pivot: [0, 0.88, 0], parts: [
        { s: [0.62, 0.58, 0.56], c: [3, 3, 3, 3, 2, 3], p: [0, 0.29, 0] },
        { s: [0.2, 0.22, 0.22], c: 4, p: [0, 0.2, 0.38] }, { s: [0.14, 0.12, 0.12], c: 4, p: [0, 0.06, 0.45] },
        { s: [0.1, 0.2, 0.1], c: 8, p: [-0.1, 0.68, -0.04] }, { s: [0.1, 0.26, 0.1], c: 8, p: [0, 0.7, -0.04] }, { s: [0.1, 0.2, 0.1], c: 8, p: [0.1, 0.68, -0.04] },
      ],
    },
  });
}

function goat(k) {
  return buildCritter({
    scale: 1.1, idleT: 5.5,
    paint(ctx, closed) {
      cellFill(ctx, 0, k.fur, k.furD, '#f8e8c8', 91);
      cellFill(ctx, 1, k.fur, k.furD, '#f8e8c8', 92); for (let y = 2; y < 16; y++) for (let x = 3; x < 13; x++) if (!(y < 4 && (x < 5 || x > 10))) cp(ctx, 1, x, y, (x * 3 + y) % 7 === 0 ? '#f0dfb8' : '#f8eed4');
      cellFill(ctx, 2, k.fur, k.furD, '#f8e8c8', 93);                                  // face
      cp(ctx, 2, 0, 0, k.patch, 5, 4);                                                    // brown patch over one eye
      if (closed) { cp(ctx, 2, 3, 6, '#24140c', 3, 1); cp(ctx, 2, 10, 6, '#24140c', 3, 1); }
      else for (const x of [3, 10]) { cp(ctx, 2, x, 5, '#f4e2a0', 3, 3); cp(ctx, 2, x + 1, 5, '#1c120c', 1, 3); }                          // slit-pupil eyes
      cp(ctx, 2, 1, 9, '#f2a59a', 3, 2); cp(ctx, 2, 12, 9, '#f2a59a', 3, 2);
      cellFill(ctx, 3, k.patch, '#8a5c31', '#c18a52', 94);
      cellFill(ctx, 4, k.horn, '#b8985a', '#ecd49a', 95); for (let y = 2; y < 16; y += 4) cp(ctx, 4, 0, y, '#a08040', 16, 1);   // ringed horn
      cellFill(ctx, 5, k.hoof, '#33231a', '#5e4630', 96);
      cellFill(ctx, 6, k.patch, '#8a5c31', '#c18a52', 97);
      cellFill(ctx, 7, '#f8eed4', '#ece0bc', '#ffffff', 98);
      cellFill(ctx, 8, '#f6e8c8', '#e8d6a8', '#fff6e0', 99); cp(ctx, 8, 4, 2, '#7a4a3a', 2, 2); cp(ctx, 8, 10, 2, '#7a4a3a', 2, 2); cp(ctx, 8, 5, 10, '#a0584a', 6, 1); cp(ctx, 8, 3, 8, k.nose, 10, 1);   // muzzle
    },
    legs: { pivot: [0.14, 0.3, 0], parts: [{ s: [0.18, 0.2, 0.2], c: 0, p: [0, -0.1, 0] }, { s: [0.2, 0.1, 0.22], c: 5, p: [0, -0.25, 0] }] },
    arms: { pivot: [0.38, 0.8, 0.02], parts: [{ s: [0.14, 0.32, 0.18], c: 0, p: [0, -0.14, 0] }, { s: [0.16, 0.08, 0.2], c: 5, p: [0, -0.34, 0] }] },
    torso: [
      { s: [0.62, 0.56, 0.46], c: [3, 3, 3, 0, 1, 0], p: [0, 0.58, 0] },
      { s: [0.1, 0.14, 0.08], c: 0, p: [0, 0.78, -0.27], r: [-0.4, 0, 0] },
    ],
    head: {
      pivot: [0, 0.86, 0], parts: [
        { s: [0.62, 0.56, 0.56], c: [0, 0, 3, 0, 2, 0], p: [0, 0.28, 0] },
        { s: [0.3, 0.22, 0.14], c: [0, 0, 0, 0, 8, 0], p: [0, 0.14, 0.34] },
        { s: [0.1, 0.18, 0.08], c: 7, p: [0, -0.02, 0.34] },
        { s: [0.08, 0.3, 0.08], c: 4, p: [0.17, 0.7, -0.06], r: [-0.2, 0, -0.22] }, { s: [0.08, 0.3, 0.08], c: 4, p: [-0.17, 0.7, -0.06], r: [-0.2, 0, 0.22] },
        { s: [0.24, 0.1, 0.2], c: 6, p: [0.42, 0.4, 0], r: [0, 0, -0.5] }, { s: [0.24, 0.1, 0.2], c: 6, p: [-0.42, 0.4, 0], r: [0, 0, 0.5] },
      ],
    },
  });
}

/* Twinkle: a round lavender moon-puff with a big face, pink cheeks, little cloud wings and a star on an antenna */
function moonpuff(k) {
  return buildCritter({
    scale: 0.95, idleT: 2.7,
    paint(ctx, closed) {
      cellFill(ctx, 0, k.fluff, k.fluffD, k.fluffL, 121);
      cellFill(ctx, 1, k.fluff, k.fluffD, k.fluffL, 122); for (let y = 3; y < 15; y++) for (let x = 3; x < 13; x++) if (!((y < 5 || y > 12) && (x < 5 || x > 10))) cp(ctx, 1, x, y, (x + y * 2) % 9 === 0 ? '#e6defc' : k.belly);
      cellFill(ctx, 2, k.fluff, k.fluffD, k.fluffL, 123);                              // face
      if (closed) { cp(ctx, 2, 3, 7, '#2a1840', 3, 1); cp(ctx, 2, 10, 7, '#2a1840', 3, 1); }
      else for (const x of [3, 10]) { cp(ctx, 2, x, 5, '#2a1840', 3, 4); cp(ctx, 2, x, 5, '#ffffff'); cp(ctx, 2, x + 1, 7, '#6a58b0'); }
      cp(ctx, 2, 1, 10, k.cheek, 3, 2); cp(ctx, 2, 12, 10, k.cheek, 3, 2);
      cp(ctx, 2, 6, 11, '#2a1840', 4, 1); cp(ctx, 2, 7, 12, '#ff7aa8', 2, 1);              // a little smile
      cellFill(ctx, 3, k.wing, '#cfe6f8', '#ffffff', 124);
      cellFill(ctx, 4, k.star, '#e8b820', '#fff3a0', 125); cp(ctx, 4, 6, 6, '#fffbe0', 4, 4);
      cellFill(ctx, 5, '#8a78dc', '#7462c8', '#a898f0', 126);
    },
    legs: { pivot: [0.15, 0.2, 0], parts: [{ s: [0.2, 0.2, 0.24], c: 5, p: [0, -0.1, 0.02] }] },
    arms: { pivot: [0.4, 0.62, -0.04], parts: [{ s: [0.08, 0.26, 0.34], c: 3, p: [0.04, -0.04, -0.04], r: [0.2, 0, -0.5] }] },
    torso: [{ s: [0.66, 0.5, 0.56], c: [0, 0, 0, 0, 1, 0], p: [0, 0.44, 0] }],
    head: {
      pivot: [0, 0.68, 0], parts: [
        { s: [0.74, 0.62, 0.64], c: [0, 0, 0, 0, 2, 0], p: [0, 0.3, 0] },
        { s: [0.04, 0.28, 0.04], c: 5, p: [0, 0.74, -0.04] },
        { s: [0.2, 0.2, 0.08], c: 4, p: [0, 0.94, -0.04] }, { s: [0.08, 0.32, 0.08], c: 4, p: [0, 0.94, -0.04] }, { s: [0.32, 0.08, 0.08], c: 4, p: [0, 0.94, -0.04] },
      ],
    },
  });
}

export function makeVillager(look) {
  const k = typeof look === 'string' ? VILLAGER_LOOKS[look] : look;
  if (!k) throw new Error('unknown villager look');
  if (k.animal === 'tortoise') return tortoise(k);
  if (k.animal === 'parrot') return parrot(k);
  if (k.animal === 'goat') return goat(k);
  if (k.animal === 'mole') return mole(k);
  if (k.animal === 'frog') return frog(k);
  if (k.animal === 'moonpuff') return moonpuff(k);
  throw new Error('unknown villager animal: ' + k.animal);
}

// arms/legs swing with speed, idle bob when still; blink every few seconds
export function animateCritter(c, dt, speed01, reduceMotion, time) {
  c.phase += dt * (5 + 6 * speed01) * (speed01 > 0.05 ? 1 : 0);
  const sw = Math.sin(c.phase) * 0.75 * speed01;
  c.legs[0].rotation.x = sw; c.legs[1].rotation.x = -sw;
  c.arms[0].rotation.x = -sw * 0.85; c.arms[1].rotation.x = sw * 0.85;
  const idle = 1 - Math.min(1, speed01 * 3);
  const bobAmp = reduceMotion ? 0.3 : 1;
  c.body.position.y = Math.abs(Math.sin(c.phase)) * 0.06 * speed01 * bobAmp + Math.sin(time * 2.4 + c.idleT) * 0.022 * idle * bobAmp;
  c.head.rotation.z = Math.sin(time * 1.3 + c.idleT) * 0.06 * idle * bobAmp;
  c.arms[0].rotation.z = -0.08 - Math.sin(time * 2.4) * 0.04 * idle * bobAmp; c.arms[1].rotation.z = 0.08 + Math.sin(time * 2.4) * 0.04 * idle * bobAmp;
  if (c.tail) c.tail.rotation.y = Math.sin(time * (2 + 6 * speed01)) * (0.25 + 0.2 * speed01) * bobAmp;
  const blinkT = (time + c.idleT * 2) % 3.6;
  const want = blinkT < 0.13 ? c.blink.shut : c.blink.open;
  const bm = c.blink.mesh;
  if (Array.isArray(bm.material)) { if (bm.material[4] !== want) bm.material[4] = want; }   // the crew: face on material slot 4
  else if (bm.material !== want) bm.material = want;                                          // villagers: one atlas material per head
}

export function makeRobot() {
  const [sc, sctx] = canvas();
  px(sctx, 0, 0, '#8796a8', 16, 16); px(sctx, 1, 1, '#dfe7ef', 14, 14);
  px(sctx, 3, 4, '#223047', 10, 8); px(sctx, 4, 6, '#4df0e0', 2, 3); px(sctx, 10, 6, '#4df0e0', 2, 3); px(sctx, 6, 10, '#4df0e0', 4, 1);
  const [bc, bctx] = canvas();
  px(bctx, 0, 0, '#2c8fd6', 16, 16); px(bctx, 1, 1, '#45a9ee', 14, 14); px(bctx, 5, 5, '#ffcf3a', 6, 6); px(bctx, 6, 6, '#fff1a0', 2, 2);
  const shell = new THREE.MeshLambertMaterial({ color: 0xdfe7ef });
  const blue = mat(bc), face = mat(sc);
  const dark = new THREE.MeshLambertMaterial({ color: 0x2a3140 });
  const bulb = new THREE.MeshLambertMaterial({ color: 0xff5a5a, emissive: 0xff3030, emissiveIntensity: 0.8 });
  const root = new THREE.Group();
  const body = box(0.5, 0.36, 0.42, faces(shell, shell, shell, blue)); body.position.y = 0.32; root.add(body);
  const head = new THREE.Group(); head.position.y = 0.5; root.add(head);
  const h = box(0.42, 0.32, 0.36, faces(shell, shell, shell, face)); h.position.y = 0.16; head.add(h);
  const ant = box(0.04, 0.2, 0.04, dark); ant.position.y = 0.42; head.add(ant);
  const b = box(0.1, 0.1, 0.1, bulb); b.position.y = 0.55; head.add(b);
  const wheels = [];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const w = box(0.1, 0.2, 0.2, dark); w.position.set(0.28 * sx, 0.12, 0.13 * sz); root.add(w); wheels.push(w); }
  root.scale.setScalar(1.5);
  return { root, head, wheels, bulb, s: 0 };
}

/* Hawker Stall customers: original block people, one design per look (skin, shirt, hair, a hat or a bun). Same rig as the
   crew (legs, arms, head, body, blink), so animateCritter moves them. No real person is drawn. */
export const CUSTOMER_LOOKS = [
  { skin: '#f0c49a', shirt: '#e6494f', trim: '#fff1c9', hair: '#2b1b14', hat: 'cap', hatCol: '#2f8fcf', pants: '#4a5a78' },
  { skin: '#c98e5a', shirt: '#2fa58f', trim: '#ffe28a', hair: '#1c120c', hat: 'bun', hatCol: '#1c120c', pants: '#6b4a36' },
  { skin: '#8a5a38', shirt: '#f2a63a', trim: '#ffffff', hair: '#150d09', hat: 'none', hatCol: '#150d09', pants: '#3f3a56' },
  { skin: '#f4d2b0', shirt: '#7e63c9', trim: '#f6e7ff', hair: '#7a3b1e', hat: 'braid', hatCol: '#7a3b1e', pants: '#2f4a3a' },
  { skin: '#d9a173', shirt: '#4aa3df', trim: '#fffbe0', hair: '#3a2a20', hat: 'visor', hatCol: '#ffcf3a', pants: '#5a4630' },
  { skin: '#a56b42', shirt: '#7cc24f', trim: '#2c5a1e', hair: '#e8e0d0', hat: 'none', hatCol: '#e8e0d0', pants: '#4a4f5c' },
];
export function makeCustomer(look = CUSTOMER_LOOKS[0]) {
  const L = look;
  const skinC = (() => { const [c, g] = canvas(); const r = rng(11); for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) px(g, x, y, r() < 0.12 ? '#00000012' : L.skin); return c; })();
  const flat = col => { const [c, g] = canvas(); px(g, 0, 0, col, 16, 16); return c; };
  const faceC = closed => { const [c, g] = canvas(); px(g, 0, 0, L.skin, 16, 16);
    px(g, 0, 0, L.hair, 16, 3);                                       // fringe
    if (closed) { px(g, 3, 8, '#24140c', 3, 1); px(g, 10, 8, '#24140c', 3, 1); } else { px(g, 3, 6, '#1c120c', 3, 4); px(g, 10, 6, '#1c120c', 3, 4); px(g, 3, 6, '#ffffff'); px(g, 10, 6, '#ffffff'); }
    px(g, 5, 12, '#9a3c32', 6, 1); px(g, 4, 11, '#9a3c32'); px(g, 11, 11, '#9a3c32');            // a smile
    px(g, 1, 9, '#f08a7a', 2, 2); px(g, 13, 9, '#f08a7a', 2, 2); return c; };
  const shirtC = (() => { const [c, g] = canvas(); px(g, 0, 0, L.shirt, 16, 16); px(g, 0, 7, L.trim, 16, 2); px(g, 6, 0, L.trim, 4, 3); return c; })();
  const skin = mat(skinC), shirt = mat(shirtC), pants = mat(flat(L.pants)), hairM = mat(flat(L.hair)), hatM = mat(flat(L.hatCol));
  const open = mat(faceC(false)), shut = mat(faceC(true));
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const legs = [], arms = [];
  for (const sx of [-1, 1]) {
    const pivot = new THREE.Group(); pivot.position.set(0.14 * sx, 0.32, 0);
    const leg = box(0.22, 0.32, 0.24, pants); leg.position.y = -0.16; pivot.add(leg); body.add(pivot); legs.push(pivot);
  }
  const torso = box(0.56, 0.54, 0.34, faces(shirt, shirt, shirt, shirt)); torso.position.y = 0.6; body.add(torso);
  for (const sx of [-1, 1]) {
    const pivot = new THREE.Group(); pivot.position.set(0.36 * sx, 0.82, 0);
    const arm = box(0.15, 0.4, 0.17, skin); arm.position.y = -0.18; pivot.add(arm);
    const sleeve = box(0.17, 0.16, 0.19, shirt); sleeve.position.y = -0.02; pivot.add(sleeve); body.add(pivot); arms.push(pivot);
  }
  const head = new THREE.Group(); head.position.y = 0.88; body.add(head);
  const skull = box(0.6, 0.58, 0.56, [skin, skin, hairM, skin, open, hairM]); skull.position.y = 0.29; head.add(skull);
  if (L.hat === 'cap') { const cap = box(0.64, 0.14, 0.6, hatM); cap.position.y = 0.62; head.add(cap); const brim = box(0.5, 0.05, 0.22, hatM); brim.position.set(0, 0.56, 0.36); head.add(brim); }
  if (L.hat === 'bun') { const bun = box(0.26, 0.26, 0.26, hairM); bun.position.set(0, 0.7, -0.08); head.add(bun); }
  if (L.hat === 'braid') { for (let k = 0; k < 3; k++) { const b = box(0.14, 0.14, 0.14, hairM); b.position.set(0.3, 0.34 - k * 0.14, -0.2); head.add(b); } }
  if (L.hat === 'visor') { const v = box(0.62, 0.07, 0.34, hatM); v.position.set(0, 0.6, 0.3); head.add(v); }
  root.scale.setScalar(1.12);
  return { root, body, legs, arms, head, tail: null, blink: { mesh: skull, open, shut }, phase: 0, idleT: Math.random() * 6 };
}

/* Immortal Dash (stories/dash-adv.html owl()): a round brown owl with a cream belly and face, big yellow eyes behind round
   glasses, ear tufts, an orange beak and orange feet. Wave 3: he sells the spell staffs. */
export function makeDash() {
  const BR = '#9C6B3F', DK = '#80542E', CR = '#F1DDB8', YL = '#FFC83D', BK = '#E8A23C', RIM = '#5B3A1E';
  return buildCritter({
    scale: 1.1, idleT: 3.1,
    paint(ctx, closed) {
      cellFill(ctx, 0, BR, DK, '#ad7c4f', 131);
      cellFill(ctx, 1, BR, DK, '#ad7c4f', 132);                                          // belly: cream with little chevrons
      for (let y = 2; y < 16; y++) for (let x = 3; x < 13; x++) cp(ctx, 1, x, y, CR);
      for (const [x, y] of [[4, 4], [9, 4], [6, 8], [11, 8], [4, 12], [9, 12]]) { cp(ctx, 1, x, y, DK); cp(ctx, 1, x + 1, y + 1, DK); cp(ctx, 1, x + 2, y, DK); }
      cellFill(ctx, 2, BR, DK, '#ad7c4f', 133);                                          // face: a cream mask, yellow eyes, round glasses
      cp(ctx, 2, 1, 2, CR, 14, 12);
      for (const x of [2, 9]) {
        cp(ctx, 2, x, 3, RIM, 5, 1); cp(ctx, 2, x, 9, RIM, 5, 1); cp(ctx, 2, x, 3, RIM, 1, 7); cp(ctx, 2, x + 4, 3, RIM, 1, 7);
        if (closed) cp(ctx, 2, x + 1, 6, '#24140c', 3, 1);
        else { cp(ctx, 2, x + 1, 4, YL, 3, 5); cp(ctx, 2, x + 2, 5, '#1c120c', 2, 3); cp(ctx, 2, x + 2, 5, '#ffffff'); }
      }
      cp(ctx, 2, 7, 5, RIM, 2, 1);                                                       // the bridge of the glasses
      cellFill(ctx, 3, DK, '#6b4424', BR, 134);
      cellFill(ctx, 4, BK, '#c98a2a', '#ffd07a', 135);
    },
    legs: { pivot: [0.14, 0.22, 0], parts: [{ s: [0.08, 0.22, 0.08], c: 4, p: [0, -0.11, 0] }, { s: [0.2, 0.05, 0.24], c: 4, p: [0, -0.2, 0.06] }] },
    arms: { pivot: [0.4, 0.86, 0], parts: [{ s: [0.12, 0.52, 0.34], c: 3, p: [0.02, -0.24, -0.02], r: [0, 0, -0.08] }] },
    torso: [{ s: [0.72, 0.68, 0.58], c: [0, 0, 0, 0, 1, 0], p: [0, 0.56, 0] }],
    head: {
      pivot: [0, 0.9, 0], parts: [
        { s: [0.78, 0.6, 0.6], c: [0, 0, 0, 0, 2, 0], p: [0, 0.3, 0] },
        { s: [0.14, 0.14, 0.12], c: 4, p: [0, 0.2, 0.34] },                                  // beak
        { s: [0.14, 0.24, 0.1], c: 3, p: [-0.3, 0.68, 0], r: [0, 0, 0.35] }, { s: [0.14, 0.24, 0.1], c: 3, p: [0.3, 0.68, 0], r: [0, 0, -0.35] },   // ear tufts
      ],
    },
  });
}

/* Baddie (img/crew/baddie.webp): a round green crocodile with yellow eyes, cross brows, a pale striped belly, little white
   teeth and a black cape lined red. Wave 3: he scoots about on a scooter. A silly inventor's son, never an enemy. */
export function makeBaddie() {
  const G = '#5DAE4E', GD = '#4a9440', GL = '#74c062', BELLY = '#d6ebb0', CAPE = '#2B2B3A', RED = '#B3243A';
  const rig = buildCritter({
    scale: 1.05, idleT: 1.7,
    paint(ctx, closed) {
      cellFill(ctx, 0, G, GD, GL, 141);
      cellFill(ctx, 1, G, GD, GL, 142); cp(ctx, 1, 4, 2, BELLY, 8, 14); for (const y of [5, 9, 13]) cp(ctx, 1, 4, y, '#b9d494', 8, 1);   // the belly and its stripes
      cellFill(ctx, 2, G, GD, GL, 143);                                                     // face: yellow eyes, cross brows
      for (const x of [2, 10]) { cp(ctx, 2, x, 5, '#1c120c', 4, 5); cp(ctx, 2, x + 1, 6, '#FFC83D', 2, 3); if (!closed) cp(ctx, 2, x + 1, 6, '#1c120c', 1, 3); else cp(ctx, 2, x, 7, '#1c120c', 4, 1); }
      cp(ctx, 2, 1, 2, '#3b2414', 5, 1); cp(ctx, 2, 6, 3, '#3b2414', 1, 1); cp(ctx, 2, 10, 2, '#3b2414', 5, 1); cp(ctx, 2, 9, 3, '#3b2414', 1, 1);
      cellFill(ctx, 3, G, GD, GL, 144); cp(ctx, 3, 4, 3, GD, 2, 2); cp(ctx, 3, 10, 3, GD, 2, 2);   // snout top, nostrils
      cellFill(ctx, 4, CAPE, '#22222e', '#3a3a4c', 145);
      cellFill(ctx, 5, RED, '#951c30', '#c63a4e', 146);
      cellFill(ctx, 6, '#e0473b', '#c23a30', '#f06a5a', 147); cp(ctx, 6, 0, 0, '#cfd8e0', 16, 3);   // the scooter: red, a silver top
      cellFill(ctx, 7, G, GD, GL, 148); for (let x = 1; x < 16; x += 4) { cp(ctx, 7, x, 9, '#ffffff', 2, 2); cp(ctx, 7, x + 1, 11, '#ffffff'); }   // a grin with teeth
      cellFill(ctx, 8, '#2b2b3a', '#1c1c26', '#44445a', 149);
    },
    legs: { pivot: [0.16, 0.34, 0], parts: [{ s: [0.22, 0.24, 0.3], c: 0, p: [0, -0.18, 0.04] }] },
    arms: { pivot: [0.34, 0.74, 0.04], parts: [{ s: [0.16, 0.32, 0.2], c: 0, p: [0.02, -0.14, 0.04] }] },
    torso: [
      { s: [0.6, 0.58, 0.48], c: [0, 0, 0, 0, 1, 0], p: [0, 0.6, 0] },
      { s: [0.86, 0.86, 0.06], c: [4, 4, 4, 4, 5, 4], p: [0, 0.6, -0.3] },                    // the cape, red inside
      { s: [0.16, 0.34, 0.06], c: [4, 4, 4, 4, 5, 4], p: [-0.36, 1.08, -0.2], r: [0, 0.3, 0.25] }, { s: [0.16, 0.34, 0.06], c: [4, 4, 4, 4, 5, 4], p: [0.36, 1.08, -0.2], r: [0, -0.3, -0.25] },   // the collar
      { s: [0.2, 0.16, 0.5], c: 0, p: [0.22, 0.3, -0.44], r: [0.2, 0.4, 0] },                  // the tail
      { s: [0.46, 0.06, 1.1], c: 6, p: [0, 0.07, 0.06] },                                      // the scooter deck
      { s: [0.07, 0.86, 0.07], c: 6, p: [0, 0.5, 0.56], r: [-0.15, 0, 0] }, { s: [0.56, 0.07, 0.07], c: 6, p: [0, 0.92, 0.62] },
      { s: [0.08, 0.2, 0.2], c: 8, p: [0, 0.1, 0.56] }, { s: [0.08, 0.2, 0.2], c: 8, p: [0, 0.1, -0.44] },
    ],
    head: {
      pivot: [0, 0.9, 0], parts: [
        { s: [0.62, 0.46, 0.5], c: [0, 0, 0, 0, 2, 0], p: [0, 0.24, 0] },
        { s: [0.44, 0.2, 0.46], c: [0, 0, 3, 0, 7, 0], p: [0.04, 0.1, 0.44] },
        { s: [0.18, 0.12, 0.16], c: 0, p: [-0.16, 0.5, 0.1] }, { s: [0.18, 0.12, 0.16], c: 0, p: [0.16, 0.5, 0.1] },   // eye bumps
      ],
    },
  });
  return rig;
}

/* Baddie Daddy (maths/boss-maths.html daddy()): a bigger green crocodile in a purple cape with gold trim, a black top hat with
   a purple band, a gold monocle, white brows, and a brown cane with a gold knob. A silly inventor, never an enemy. */
export function makeBaddieDaddy(look = {}) {
  const tin = !!look.tin;
  const G = tin ? '#A9B2BC' : '#4E8A47', GD = tin ? '#7d8691' : '#3E7238', GL = tin ? '#c3cad2' : '#5f9e57', CAPE = tin ? '#6f7882' : '#4B2A6B', CAPE2 = tin ? '#8a939d' : '#7A3B8F', GOLD = tin ? '#c9d0d8' : '#E3B23C', BELLY = tin ? '#d6dbe0' : '#D2E5A4';
  return buildCritter({
    scale: 1.2, idleT: 2.6,
    paint(ctx, closed) {
      cellFill(ctx, 0, G, GD, GL, 151);
      cellFill(ctx, 1, G, GD, GL, 152); cp(ctx, 1, 4, 2, BELLY, 8, 14); for (const y of [5, 9, 13]) cp(ctx, 1, 4, y, GD, 8, 1);
      cp(ctx, 1, 5, 0, '#ffffff', 6, 2); cp(ctx, 1, 7, 1, '#B3243A', 2, 2);                 // the collar and its red bow
      cellFill(ctx, 2, G, GD, GL, 153);                                                     // face
      if (tin) {   // round, friendly robot eyes and rivets; no monocle
        for (const x of [2, 10]) { cp(ctx, 2, x, 4, '#ffffff', 4, 5); cp(ctx, 2, x - 1, 5, '#ffffff', 6, 3); if (!closed) cp(ctx, 2, x + 1, 5, '#2b2b3a', 2, 3); else cp(ctx, 2, x, 6, '#2b2b3a', 4, 1); }
        for (const x of [1, 14]) cp(ctx, 2, x, 13, GD, 1, 1);
      } else {
      for (const x of [2, 10]) { cp(ctx, 2, x, 5, '#1c120c', 4, 5); cp(ctx, 2, x + 1, 6, '#FFE066', 2, 3); if (!closed) cp(ctx, 2, x + 1, 6, '#1c120c', 1, 3); else cp(ctx, 2, x, 7, '#1c120c', 4, 1); }
      cp(ctx, 2, 9, 4, GOLD, 6, 1); cp(ctx, 2, 9, 10, GOLD, 6, 1); cp(ctx, 2, 9, 4, GOLD, 1, 7); cp(ctx, 2, 14, 4, GOLD, 1, 7); cp(ctx, 2, 14, 11, GOLD, 1, 4);   // the monocle and its chain
      }
      cp(ctx, 2, 1, 2, '#E9EEF1', 5, 2); cp(ctx, 2, 10, 2, '#E9EEF1', 5, 2);               // white brows
      cellFill(ctx, 3, '#1E1E28', '#15151d', '#2a2a36', 154); cp(ctx, 3, 0, 10, CAPE, 16, 3);   // hat crown and its purple band
      cellFill(ctx, 4, CAPE, '#3c2156', '#5a3480', 155); cp(ctx, 4, 0, 14, GOLD, 16, 2);    // cape, gold trim
      cellFill(ctx, 5, CAPE2, '#6a3280', '#8a4a9f', 156);
      cellFill(ctx, 6, '#5B3A1E', '#4a2f17', '#6b4626', 157);
      cellFill(ctx, 7, GOLD, '#c99a24', '#f0c85a', 158);
      cellFill(ctx, 8, G, GD, GL, 159); for (let x = 1; x < 16; x += 4) cp(ctx, 8, x, 10, '#F4F6F8', 3, 2);   // a toothy smile
      cellFill(ctx, 9, '#1E1E28', '#15151d', '#2a2a36', 160);
    },
    legs: { pivot: [0.18, 0.32, 0], parts: [{ s: [0.26, 0.22, 0.32], c: 0, p: [0, -0.2, 0.04] }] },
    arms: { pivot: [0.38, 0.8, 0.04], parts: [{ s: [0.18, 0.36, 0.22], c: 0, p: [0.02, -0.16, 0.04] }] },
    torso: [
      { s: [0.66, 0.66, 0.52], c: [0, 0, 0, 0, 1, 0], p: [0, 0.62, 0] },
      { s: [1.0, 1.0, 0.06], c: [4, 4, 4, 4, 5, 4], p: [0, 0.54, -0.32] },
      { s: [0.18, 0.4, 0.06], c: [4, 4, 4, 4, 5, 4], p: [-0.42, 1.16, -0.22], r: [0, 0.3, 0.3] }, { s: [0.18, 0.4, 0.06], c: [4, 4, 4, 4, 5, 4], p: [0.42, 1.16, -0.22], r: [0, -0.3, -0.3] },
      { s: [0.22, 0.18, 0.5], c: 0, p: [-0.24, 0.28, -0.46], r: [0.2, -0.4, 0] },
    ].concat(tin ? [] : [{ s: [0.06, 0.9, 0.06], c: 6, p: [0.56, 0.45, 0.2] }, { s: [0.13, 0.13, 0.13], c: 7, p: [0.56, 0.94, 0.2] }]),   // the cane (Robo-Daddy's spins: a mesh of its own)
    head: {
      pivot: [0, 0.98, 0], parts: [
        { s: [0.66, 0.5, 0.54], c: [0, 0, 0, 0, 2, 0], p: [0, 0.26, 0] },
        { s: [0.48, 0.22, 0.5], c: [0, 0, 0, 0, 8, 0], p: [0.04, 0.1, 0.48] },
      ].concat(tin ? [] : [
        { s: [0.66, 0.06, 0.58], c: 9, p: [0, 0.54, 0] },                                       // the brim
        { s: [0.42, 0.42, 0.38], c: [3, 3, 9, 9, 3, 3], p: [0, 0.78, 0] },                     // the crown
      ]),
    },
  });
}

/* Robo-Daddy: Baddie Daddy's shape in tin grey with round friendly eyes; his tin top hat (with a bulb) spins on a hit, his
   cane spins, and the hat band glows the current phase's colour (green once rebooted). 6 + 5 meshes. */
export function makeRoboDaddy() {
  const rig = makeBaddieDaddy({ tin: true });
  const tinM = new THREE.MeshLambertMaterial({ color: 0x9aa3ad }), darkM = new THREE.MeshLambertMaterial({ color: 0x6b737c });
  const bandM = new THREE.MeshLambertMaterial({ color: 0xff8a30, emissive: 0xff8a30, emissiveIntensity: 0.6 });
  const bulbM = new THREE.MeshLambertMaterial({ color: 0xfff3a0, emissive: 0xffe066, emissiveIntensity: 0.7 });
  const hat = new THREE.Group(); hat.position.set(0, 0.54, 0); rig.head.add(hat);
  const brim = flatMesh(new THREE.BoxGeometry(0.66, 0.06, 0.58), darkM); hat.add(brim);
  const crown = flatMesh(new THREE.BoxGeometry(0.42, 0.42, 0.38), tinM); crown.position.y = 0.24; hat.add(crown);
  const band = flatMesh(new THREE.BoxGeometry(0.44, 0.1, 0.4), bandM); band.position.y = 0.1; hat.add(band);
  const bulb = flatMesh(new THREE.SphereGeometry(0.09, 8, 6), bulbM); bulb.position.y = 0.52; hat.add(bulb);
  const cane = new THREE.Group(); cane.position.set(0.56, 0.45, 0.2); rig.body.add(cane);
  const stick = flatMesh(new THREE.BoxGeometry(0.06, 0.9, 0.06), darkM); cane.add(stick);
  const knob = flatMesh(new THREE.BoxGeometry(0.13, 0.13, 0.13), bulbM); knob.position.y = 0.49; cane.add(knob);
  rig.robo = { hat, cane, band: bandM, bulb: bulbM, setColor(hex) { bandM.color.setHex(hex); bandM.emissive.setHex(hex); } };
  return rig;
}
