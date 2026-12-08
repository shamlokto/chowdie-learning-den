// Den Island build mode: placing and taking back blocks on the child's plot only. The rules live in state.js
// (canPlace / place / removeAt); this module turns them into taps, pop-in animations and a gentle shake on refusal.
import { PLOT, canPlace, place, removeAt, plotCells } from './state.js';

export function makeBuild({ THREE, scene, world, mats, blockId, texOf, hud, getSave, commit, occupied, rebuildAround, burst, reduceMotion }) {
  let on = false, take = false, blocked = false;
  const popping = [];

  // the plot glows while building: an outline of the build volume and a soft floor tint
  const frame = new THREE.Group(); frame.visible = false; scene.add(frame);
  {
    const box = new THREE.BoxGeometry(PLOT.w, PLOT.h, PLOT.d);
    const edges = new THREE.LineSegments(new THREE.EdgesGeometry(box), new THREE.LineBasicMaterial({ color: 0xfff2a8, transparent: true, opacity: 0.55, depthWrite: false }));
    edges.position.set(PLOT.x0 + PLOT.w / 2, PLOT.y0 + PLOT.h / 2, PLOT.z0 + PLOT.d / 2);
    frame.add(edges);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(PLOT.w, PLOT.d), new THREE.MeshBasicMaterial({ color: 0xffe27a, transparent: true, opacity: 0.18, depthWrite: false }));
    floor.rotation.x = -Math.PI / 2; floor.position.set(PLOT.x0 + PLOT.w / 2, PLOT.y0 + 0.02, PLOT.z0 + PLOT.d / 2); floor.renderOrder = 1;
    frame.add(floor);
  }
  // a red box flashes where a block was refused
  const nope = new THREE.Mesh(new THREE.BoxGeometry(1.02, 1.02, 1.02), new THREE.MeshBasicMaterial({ color: 0xff5040, transparent: true, opacity: 0.45, depthWrite: false }));
  nope.visible = false; nope.renderOrder = 5; scene.add(nope);
  let nopeT = 0;

  function refuse(msg, cell) {
    hud.shake();
    if (msg) hud.toast(msg, 2);
    if (cell) { nope.position.set(cell[0] + 0.5, cell[1] + 0.5, cell[2] + 0.5); nope.visible = true; nopeT = 0.45; }
    return false;
  }

  function setMode(want, wantTake = false) {
    on = !!want && !blocked;
    take = on && !!wantTake;
    frame.visible = on;
    hud.setBuild(on, take);
    return on;
  }

  function tryPlace(x, y, z, type) {
    if (!on) return false;
    const save = getSave();
    if (!type || !(save.counts[type] > 0)) return refuse('Earn blocks by answering questions.', null);
    const cell = [x, y, z];
    const inside = x >= PLOT.x0 && x < PLOT.x0 + PLOT.w && z >= PLOT.z0 && z < PLOT.z0 + PLOT.d;
    if (!inside) return refuse('Build inside the fence.', cell);
    if (y >= PLOT.y0 + PLOT.h) return refuse('That is as high as it goes.', cell);
    if (!canPlace(save, x, y, z) || world.get(x, y, z) !== 0 || popping.some(p => p.x === x && p.y === y && p.z === z)) return refuse(null, cell);
    if (occupied(x, y, z)) return refuse('Someone is standing there!', cell);
    const next = place(save, x, y, z, type);
    if (!next) return refuse(null, cell);
    commit(next);
    const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), mats[texOf(type)].clone());
    m.material.vertexColors = false;
    m.position.set(x + 0.5, y + 0.5, z + 0.5); m.scale.setScalar(reduceMotion ? 1 : 0.1); scene.add(m);
    popping.push({ m, t: 0, x, y, z, id: blockId(type) });
    burst(new THREE.Vector3(x + 0.5, y + 0.8, z + 0.5), 14);
    return true;
  }

  function tryRemove(x, y, z) {
    if (!on) return false;
    const next = removeAt(getSave(), x, y, z);
    if (!next) return refuse(null, [x, y, z]);
    const i = popping.findIndex(p => p.x === x && p.y === y && p.z === z);
    if (i >= 0) { scene.remove(popping[i].m); popping.splice(i, 1); }
    commit(next);
    world.set(x, y, z, 0); rebuildAround(x, z);
    burst(new THREE.Vector3(x + 0.5, y + 0.5, z + 0.5), 10);
    return true;
  }

  /* a tap on the world while building: hit = the block tapped and the face normal */
  function tap(hit) {
    if (take) return tryRemove(hit.x, hit.y, hit.z);
    const type = hud.selected;
    if (!type) return refuse('Pick a block from the bar first.', null);
    return tryPlace(hit.x + hit.n[0], hit.y + hit.n[1], hit.z + hit.n[2], type);
  }

  /* put a saved plot into the world (on load) */
  function applySave(save) {
    for (const [x, y, z, type] of plotCells(save)) world.set(x, y, z, blockId(type));
  }

  function update(dt) {
    for (let i = popping.length - 1; i >= 0; i--) {
      const p = popping[i]; p.t += dt;
      const t = Math.min(1, p.t / 0.28);
      if (!reduceMotion) p.m.scale.setScalar(t < 1 ? 0.1 + 1.05 * Math.sin(t * Math.PI / 2) : 1);
      if (t >= 1) { world.set(p.x, p.y, p.z, p.id); rebuildAround(p.x, p.z); scene.remove(p.m); popping.splice(i, 1); }
    }
    if (nopeT > 0) { nopeT -= dt; if (nopeT <= 0) nope.visible = false; }
  }

  return {
    get on() { return on; }, get take() { return take; },
    setMode, tap, tryPlace, tryRemove, applySave, update,
    /* while a place's activity runs, the plot cannot be edited */
    block(b) { blocked = b; if (b) setMode(false); hud.setBuildEnabled(!b); },
  };
}
