// Den Island build mode: placing and taking back blocks on the child's plot only. The rules live in state.js
// (canPlace / place / removeAt); this module turns them into taps, pop-in animations and a gentle shake on refusal.
import { PLOT, PLOTS, plotAt, plotOpen, boxOf, placeIn, removeIn, canPlaceIn, allPlotCells } from './state.js';
import { landWhyNot, placeLand, landTakeWhyNot, takeLand, LAND_LINES, SEA_TOP, LAND_Y } from './land.js';
import { siteCells, filledOf, whyNot, fillCell, WHERE, SUPPORT_LINE, whyNotUndo, unfillCell } from './sites.js';

/* how the build lines name more than one block */
export const PLURAL = { brick: 'bricks', glass: 'windows', roof: 'roof tiles', plank: 'planks', stone: 'stone blocks', lantern: 'lanterns', flower: 'flower bushes', star: 'star blocks', sunstone: 'sun-stones', moongem: 'moon gems', red: 'red blocks', blue: 'blue blocks', yellow: 'yellow blocks', white: 'white blocks', land: 'land blocks' };
export const REACH = 6;   // bridge and repair cells must be this close to the hero to fill

/* every filled ghost cell, as voxels to put in the world: each owned house (not only the current one), then the other sites */
export function filledVoxels(save, sites) {
  const out = [];
  for (const siteId of sites) {
    const views = siteId === 'house' ? save.house.owned.map(id => ({ ...save, house: { ...save.house, current: id } })) : [save];
    for (const v of views) {
      const done = new Set(filledOf(v, siteId));
      for (const c of siteCells(v, siteId)) if (done.has(c.i)) out.push([c.x, c.y, c.z, c.type]);
    }
  }
  return out;
}

/* more-to-do M2: why a closed plot refuses a block */
export const LOCKED = {
  meadow: 'Fix the bridge first.',
  garden: 'Pebble opens the garden gate first.',
  beach: "Buy the beach plot deed at Mommy's shop first.",
};
/* the plot whose box (grown by `m`) holds the hero, or null */
export function plotNear(save, x, z, m = 3) {
  const all = [['home', PLOT], ...Object.entries(PLOTS)];
  for (const [id, P] of all) if (x >= P.x0 - m && x < P.x0 + P.w + m && z >= P.z0 - m && z < P.z0 + P.d + m) return id;
  return null;
}

export function makeBuild({ THREE, scene, world, mats, blockId, texOf, hud, getSave, commit, occupied, rebuildAround, burst, reduceMotion,
  names = {}, hero = () => null, onFill = () => {}, sites = ['house', 'bridge'], onLand = () => {}, onPlaced = () => {} }) {
  let on = false, take = false, blocked = false;
  const popping = [];

  // the plot glows while building: an outline of the build volume and a soft floor tint
  const frame = new THREE.Group(); frame.visible = false; scene.add(frame);
  {
    const box = new THREE.BoxGeometry(1, 1, 1);
    const edges = new THREE.LineSegments(new THREE.EdgesGeometry(box), new THREE.LineBasicMaterial({ color: 0xfff2a8, transparent: true, opacity: 0.55, depthWrite: false }));
    frame.add(edges);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0xffe27a, transparent: true, opacity: 0.18, depthWrite: false }));
    floor.rotation.x = -Math.PI / 2; floor.renderOrder = 1;
    frame.add(floor);
    frame.userData = { edges, floor };
  }
  /* the glowing frame sits on the plot the hero is in or next to (more-to-do M2: there are four plots) */
  let frameId = null;
  function placeFrame() {
    const h = hero(), id = (h && plotNear(getSave(), h.x, h.z)) || 'home';
    if (id === frameId) return;
    frameId = id;
    const P = id === 'home' ? PLOT : PLOTS[id], { edges, floor } = frame.userData;
    edges.scale.set(P.w, P.h, P.d); edges.position.set(P.x0 + P.w / 2, P.y0 + P.h / 2, P.z0 + P.d / 2);
    floor.scale.set(P.w, P.d, 1); floor.position.set(P.x0 + P.w / 2, P.y0 + 0.02, P.z0 + P.d / 2);
  }
  let frameT = 0;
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
    if (on) placeFrame();
    frame.visible = on;
    hud.setBuild(on, take);
    return on;
  }

  /* fill ghost cell i of a site with the selected block, or refuse with a gentle line; nothing is spent on a refusal */
  function fill(siteId, i) {
    const save = getSave();
    const cell = siteCells(save, siteId).find(c => c.i === i);
    if (!cell) return false;
    const at = [cell.x, cell.y, cell.z];
    const type = hud.selected;
    if (!type) return refuse('Pick a block from the bar first.', at);
    const h = hero();
    if (siteId !== 'house' && h && Math.hypot(h.x - (cell.x + 0.5), h.z - (cell.z + 0.5)) > REACH) return refuse('Walk closer first.', at);
    const why = whyNot(save, siteId, i, type);
    if (why === 'wrong') return refuse(`This spot needs a ${names[cell.type] || cell.type}.`, at);
    if (why === 'empty') return refuse(`You have no ${PLURAL[type] || type} yet. ${WHERE[type] || ''}`.trim(), at);
    if (why === 'clash') return refuse('Take your old block back first.', at);
    if (why === 'support') return refuse(SUPPORT_LINE, at);
    if (why === 'filled') return refuse(null, at);
    if (occupied(cell.x, cell.y, cell.z)) return refuse('Someone is standing there!', at);
    const next = fillCell(save, siteId, i, type);
    if (!next) return refuse(null, at);
    commit(next);
    popIn(cell.x, cell.y, cell.z, type);
    onFill(siteId, i, next); onPlaced(type);
    return true;
  }
  function popIn(x, y, z, type) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), mats[texOf(type)].clone());
    m.material.vertexColors = false;
    m.position.set(x + 0.5, y + 0.5, z + 0.5); m.scale.setScalar(reduceMotion ? 1 : 0.1); scene.add(m);
    popping.push({ m, t: 0, x, y, z, id: blockId(type) });
    burst(new THREE.Vector3(x + 0.5, y + 0.8, z + 0.5), 14);
  }
  /* take a filled ghost cell's block back (a tap on it while holding nothing, or in take mode) */
  function unfill(siteId, i) {
    const save = getSave();
    const cell = siteCells(save, siteId).find(c => c.i === i);
    if (!cell) return false;
    const at = [cell.x, cell.y, cell.z];
    const why = whyNotUndo(save, siteId, i);
    if (why === 'holds') return refuse('Take the block on top back first.', at);
    if (why === 'done') return refuse('That is finished, so it stays.', at);
    if (why) return refuse(null, at);
    const next = unfillCell(save, siteId, i);
    if (!next) return refuse(null, at);
    const k = popping.findIndex(p => p.x === cell.x && p.y === cell.y && p.z === cell.z);
    if (k >= 0) { scene.remove(popping[k].m); popping.splice(k, 1); }
    commit(next);
    world.set(cell.x, cell.y, cell.z, 0); rebuildAround(cell.x, cell.z);
    burst(new THREE.Vector3(cell.x + 0.5, cell.y + 0.5, cell.z + 0.5), 10);
    return true;
  }
  /* the filled ghost cell at a world spot, if any */
  function filledSiteAt(save, x, y, z) {
    for (const siteId of sites) {
      const done = new Set(filledOf(save, siteId));
      const c = siteCells(save, siteId).find(c => c.x === x && c.y === y && c.z === z && done.has(c.i));
      if (c) return { siteId, i: c.i };
    }
    return null;
  }

  /* the house ghost cell at a world spot, if it is still open */
  function houseCellAt(save, x, y, z) {
    const done = new Set(filledOf(save, 'house'));
    return siteCells(save, 'house').find(c => c.x === x && c.y === y && c.z === z && !done.has(c.i)) || null;
  }

  function tryPlace(x, y, z, type) {
    if (!on) return false;
    const save = getSave();
    const ghost = houseCellAt(save, x, y, z);
    if (ghost) return fill('house', ghost.i);   // a house plan cell takes only its own block
    if (!type || !(save.counts[type] > 0)) return refuse(type === 'land' ? LAND_LINES.empty : 'Earn blocks by answering questions.', null);
    if (type === 'land' && world.top(x, z) <= SEA_TOP) return tryLand(x, z);
    const cell = [x, y, z];
    const id = plotAt(save, x, z);
    if (!id) return refuse(type === 'land' ? LAND_LINES.notwater : 'Build inside a fence, or on land you made.', cell);
    if (!plotOpen(save, id)) return refuse(LOCKED[id], cell);
    const box = boxOf(id, x, z);
    if (y >= box.y0 + box.h) return refuse('That is as high as it goes.', cell);
    if (!canPlaceIn(save, id, x, y, z) || world.get(x, y, z) !== 0 || popping.some(p => p.x === x && p.y === y && p.z === z)) return refuse(null, cell);
    if (occupied(x, y, z)) return refuse('Someone is standing there!', cell);
    const next = placeIn(save, id, x, y, z, type);
    if (!next) return refuse(null, cell);
    commit(next);
    popIn(x, y, z, type); onPlaced(type);
    return true;
  }
  /* more-to-do M2: a land block on a water column */
  const topAt = (x, z) => world.top(x, z);
  function tryLand(x, z) {
    const save = getSave(), why = landWhyNot(save, x, z, topAt);
    if (why) return refuse(LAND_LINES[why] || null, [x, LAND_Y, z]);
    const next = placeLand(save, x, z, topAt);
    if (!next) return refuse(null, [x, LAND_Y, z]);
    commit(next); onLand(x, z, true);
    burst(new THREE.Vector3(x + 0.5, LAND_Y + 1.2, z + 0.5), 14);
    return true;
  }

  function tryRemove(x, y, z) {
    if (!on) return false;
    const save = getSave();
    if (y === LAND_Y && world.get(x, y, z) === blockId('land') && save.land.some(c => c[0] === x && c[1] === z)) {   // a made land block
      const why = landTakeWhyNot(save, x, z, topAt);
      if (why) return refuse(LAND_LINES[why] || null, [x, y, z]);
      if (occupied(x, y + 1, z)) return refuse('Someone is standing there!', [x, y, z]);
      const next = takeLand(save, x, z, topAt);
      if (!next) return refuse(null, [x, y, z]);
      commit(next); onLand(x, z, false);
      burst(new THREE.Vector3(x + 0.5, y + 0.5, z + 0.5), 10);
      return true;
    }
    const id = plotAt(save, x, z);
    const next = id ? removeIn(save, id, x, y, z) : null;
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
    const site = (take || !hud.selected) ? filledSiteAt(getSave(), hit.x, hit.y, hit.z) : null;
    if (site) return unfill(site.siteId, site.i);   // holding nothing (or taking): a filled ghost cell gives its block back
    if (take) return tryRemove(hit.x, hit.y, hit.z);
    const type = hud.selected;
    if (!type) return refuse('Pick a block from the bar first.', null);
    return tryPlace(hit.x + hit.n[0], hit.y + hit.n[1], hit.z + hit.n[2], type);
  }

  /* put a saved plot and every filled ghost cell into the world (on load) */
  function applySave(save) {
    for (const [x, y, z, type] of allPlotCells(save)) world.set(x, y, z, blockId(type));
    for (const [x, y, z, type] of filledVoxels(save, sites)) world.set(x, y, z, blockId(type));
  }

  function update(dt) {
    for (let i = popping.length - 1; i >= 0; i--) {
      const p = popping[i]; p.t += dt;
      const t = Math.min(1, p.t / 0.28);
      if (!reduceMotion) p.m.scale.setScalar(t < 1 ? 0.1 + 1.05 * Math.sin(t * Math.PI / 2) : 1);
      if (t >= 1) { world.set(p.x, p.y, p.z, p.id); rebuildAround(p.x, p.z); scene.remove(p.m); popping.splice(i, 1); }
    }
    if (nopeT > 0) { nopeT -= dt; if (nopeT <= 0) nope.visible = false; }
    if (on && (frameT -= dt) <= 0) { frameT = 0.5; placeFrame(); }
  }

  return {
    get on() { return on; }, get take() { return take; },
    setMode, tap, tryPlace, tryRemove, applySave, update, fill, unfill,
    /* while a place's activity runs, the plot cannot be edited */
    block(b) { blocked = b; if (b) setMode(false); hud.setBuildEnabled(!b); },
  };
}
