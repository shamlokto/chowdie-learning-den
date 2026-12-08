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
function box(w, h, d, mats) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mats);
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
  if (c.blink.mesh.material[4] !== want) c.blink.mesh.material[4] = want;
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
