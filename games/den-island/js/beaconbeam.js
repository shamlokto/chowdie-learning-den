/* Den Island beta: the Friend Beacon's light beam and its edge marker (rules in beaconlook.js).
   The beam: one soft quad above the tower, turned to face the camera, additive, unlit, no fog, no shadows: 1 draw call
   and 2 triangles, only while it is in view. The marker: a small DOM badge (no draw calls) at the edge of the view that
   points at the Beacon while it is off screen. Both follow the story: dim before the gems come back, gold with all four.
   ctx: { THREE, scene, camera, getSave, hero: {x, z}, busy(), reduceMotion } */
import { BEAM, MARK, beamLook, edgeSpot, markShown } from './beaconlook.js';
import { BEACON } from './regions.js';

const CSS = `
.beacon-mark { position: fixed; left: 0; top: 0; width: ${MARK}px; height: ${MARK}px; margin: -${MARK / 2}px 0 0 -${MARK / 2}px; z-index: 2; pointer-events: none; }
.beacon-mark[hidden] { display: none; }
.beacon-mark .bmk-dot { position: absolute; inset: 0; border-radius: 50%; background: radial-gradient(circle at 50% 35%, #ffe9a0, #f2b630); border: 3px solid #fff8e6;
  box-shadow: 0 2px 0 rgba(90, 60, 20, .45), 0 0 var(--bmkGlow, 10px) var(--bmk, #ffd45a); display: grid; place-items: center; }
.beacon-mark svg { width: 30px; height: 30px; }
.beacon-mark .bmk-arrow { position: absolute; left: 50%; top: 50%; width: 0; height: 0; margin: -10px 0 0 0;
  border-top: 10px solid transparent; border-bottom: 10px solid transparent; border-left: 14px solid #e08a1e;
  transform-origin: 0 10px; filter: drop-shadow(0 1px 0 rgba(90, 60, 20, .5)); }
@media (prefers-reduced-motion: no-preference) { .beacon-mark .bmk-dot { animation: bmk-pulse 1.8s ease-in-out infinite; } }
@keyframes bmk-pulse { 50% { transform: scale(1.08); } }
`;
/* a tiny tower with a lit top */
const TOWER = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9.2 21h5.6l-1-10.5h-3.6z" fill="#fffdf4" stroke="#7e5a2c" stroke-width="1"/>'
  + '<rect x="8" y="8.5" width="8" height="2.2" rx=".5" fill="#7e5a2c"/><rect x="9.6" y="4.6" width="4.8" height="3.9" fill="#fff3b0" stroke="#7e5a2c" stroke-width="1"/>'
  + '<path d="M8.6 4.8L12 2.2l3.4 2.6z" fill="#7e5a2c"/><rect x="7.5" y="20.5" width="9" height="1.8" rx=".6" fill="#7e5a2c"/></svg>';

function beamTexture(THREE) {
  const c = document.createElement('canvas'); c.width = 32; c.height = 128;
  const g = c.getContext('2d'), img = g.createImageData(32, 128);
  for (let y = 0; y < 128; y++) for (let x = 0; x < 32; x++) {
    const u = Math.abs(x + 0.5 - 16) / 16, v = y / 127;              // v: 0 at the top, 1 at the foot
    const across = Math.pow(Math.max(0, 1 - u), 1.6), up = Math.pow(v, 1.4) * Math.min(1, (1 - v) * 12 + 0.35);
    const i = (y * 32 + x) * 4; img.data[i] = img.data[i + 1] = img.data[i + 2] = 255; img.data[i + 3] = Math.round(255 * across * up);
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c); if ('colorSpace' in t) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function createBeaconBeam({ THREE, scene, camera, getSave, hero, busy = () => false, reduceMotion = false }) {
  const geo = new THREE.PlaneGeometry(BEAM.width, 1); geo.translate(0, 0.5, 0);   // unit tall, foot at 0: scale.y = height
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.5, 0), 0.51);   // tight once scaled by the height (the radius grows by the largest scale)
  const mat = new THREE.MeshBasicMaterial({ map: beamTexture(THREE), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, side: THREE.DoubleSide, toneMapped: false });
  const beam = new THREE.Mesh(geo, mat);
  beam.position.set(BEAM.x, BEAM.base, BEAM.z); beam.castShadow = false; beam.receiveShadow = false;
  beam.renderOrder = 3; beam.userData.beaconBeam = true; beam.name = 'beaconBeam';
  scene.add(beam);

  const style = document.createElement('style'); style.textContent = CSS; document.head.appendChild(style);
  const el = document.createElement('div'); el.className = 'beacon-mark'; el.id = 'beaconMark'; el.hidden = true;
  el.innerHTML = `<div class="bmk-arrow"></div><div class="bmk-dot">${TOWER}</div>`;
  document.body.appendChild(el);
  const arrow = el.firstChild;

  const v = new THREE.Vector3(), lamp = new THREE.Vector3(BEACON.x, BEACON.lamp.y + 1, BEACON.z), mid = new THREE.Vector3();
  const frustum = new THREE.Frustum(), pv = new THREE.Matrix4(), col = new THREE.Color();
  let look = null, key = null, t = 0, shown = false, spot = null, lastCss = '', lastArrow = '', avoid = [], avoidT = 0;
  /* the HUD boxes the marker keeps clear of (read twice a second while it shows: no layout work every frame) */
  const HUD = '#miniMap, #objective, #toast, #dock, .dock, #stick, #regionName, .back, #coins, button';
  function readHud() {
    avoid = [];
    for (const e of document.querySelectorAll(HUD)) {
      if (e.closest('.beacon-mark') || e.closest('[hidden]')) continue;
      const r = e.getBoundingClientRect();
      if (r.width > 0 && r.height > 0 && r.width * r.height < window.innerWidth * window.innerHeight * 0.3) avoid.push({ x: r.x, y: r.y, width: r.width, height: r.height });
    }
  }
  function restyle(save) {
    look = beamLook(save);
    beam.scale.y = look.height; beam.updateMatrixWorld();
    col.set(look.color); el.style.setProperty('--bmk', look.color); el.style.setProperty('--bmkGlow', `${Math.round(6 + 14 * look.gems / 4)}px`);
  }
  const inFront = p => { v.copy(p).applyMatrix4(camera.matrixWorldInverse); return v.z < 0; };
  const onScreenPt = (p, m) => { if (!inFront(p)) return false; v.copy(p).project(camera); return Math.abs(v.x) <= m && Math.abs(v.y) <= m; };
  /* is some of the beam's axis inside the camera's view (foot to top, in eighths)? */
  function inFrustum() {
    camera.updateMatrixWorld(); pv.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); frustum.setFromProjectionMatrix(pv);
    for (let i = 0; i <= 8; i++) if (frustum.containsPoint(v.set(BEAM.x, BEAM.base + beam.scale.y * i / 8, BEAM.z))) return true;
    return false;
  }

  return {
    beam, el,
    /* each frame, after the camera moves */
    update(dt) {
      const s = getSave(), k = s && s.saga ? `${(s.saga.gems || []).join()}|${s.saga.ch}` : '';
      if (k !== key) { key = k; restyle(s); }
      t += dt;
      camera.updateMatrixWorld();
      beam.rotation.y = Math.atan2(camera.position.x - BEAM.x, camera.position.z - BEAM.z);
      const pulse = reduceMotion ? 1 : 0.9 + 0.1 * Math.sin(t * 1.6);
      mat.color.copy(col).multiplyScalar(look.strength * pulse);
      /* on screen: the lamp well inside the view, or the foot of the beam (where it is brightest) inside it */
      let onScreen = onScreenPt(lamp, 0.8);
      /* or the tower itself: the marker must never sit on top of a Beacon the child can already see */
      for (const y of [BEACON.y0 + 4, BEACON.y0 + 9]) if (!onScreen) onScreen = onScreenPt(mid.set(BEACON.x, y, BEACON.z), 0.92);
      for (let i = 0; i <= 2 && !onScreen; i++) onScreen = onScreenPt(mid.set(BEAM.x, BEAM.base + look.height * i / 6, BEAM.z), 0.9);
      const dist = Math.hypot(hero.x - BEACON.x, hero.z - BEACON.z);
      shown = markShown({ onScreen, dist, busy: !!busy() });
      if (el.hidden === shown) el.hidden = !shown;
      if (!shown) { spot = null; avoidT = 0; return; }
      if ((avoidT -= dt) <= 0) { avoidT = 0.5; readHud(); }
      v.copy(lamp).applyMatrix4(camera.matrixWorldInverse);
      spot = edgeSpot(v.x, v.y, window.innerWidth, window.innerHeight, avoid);
      const css = `translate(${spot.x}px, ${spot.y}px)`, rot = `rotate(${spot.angle}deg) translateX(${MARK / 2 - 1}px)`;
      if (css !== lastCss) { el.style.transform = css; lastCss = css; }
      if (rot !== lastArrow) { arrow.style.transform = rot; lastArrow = rot; }
    },
    snapshot() {
      return { inScene: beam.parent === scene, inFrustum: inFrustum(), look: { ...look }, height: beam.scale.y, strength: look.strength,
        additive: mat.blending === THREE.AdditiveBlending, fog: mat.fog, mark: shown ? { ...spot } : null };
    },
  };
}
