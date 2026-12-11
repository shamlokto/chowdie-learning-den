// Den Island ghost cells: the see-through blocks of a guided build (the house plan, the broken bridge, the repairs).
// Each unfilled cell is drawn as a 0.96 box with its own block's texture at 45% opacity (no words); old plot blocks that sit on
// a house cell get a red outline. hit() finds the ghost cell a tap points at, never one hidden behind a wall or a hill.
import { siteCells, filledOf, clashes } from './sites.js';

export function makeGhosts({ THREE, scene, mats, texOf, sites = ['house', 'bridge'] }) {
  const group = new THREE.Group(); group.renderOrder = 4; scene.add(group);
  const box = new THREE.BoxGeometry(0.96, 0.96, 0.96);
  const ghostMats = {};
  const matFor = type => ghostMats[type] || (ghostMats[type] = (() => {
    const m = mats[texOf(type)].clone();
    Object.assign(m, { transparent: true, opacity: 0.45, depthWrite: false, vertexColors: false });
    m.emissive = new THREE.Color(0xffffff); m.emissiveIntensity = 0.18;
    return m;
  })());
  const clashMat = new THREE.LineBasicMaterial({ color: 0xff3b30, depthTest: false, transparent: true });
  const clashGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(1.04, 1.04, 1.04));
  let picks = [];          // instanced meshes, each with userData.cells = [{siteId, i, x, y, z, type}] by instance id
  let open = {};           // siteId -> unfilled cells
  let activeSites = sites.slice();
  const m4 = new THREE.Matrix4();

  function clear() {
    for (const o of [...group.children]) { group.remove(o); if (o.isInstancedMesh) o.dispose(); }
    picks = [];
  }

  function sync(save) {
    clear();
    open = {};
    const byType = {};
    for (const siteId of activeSites) {
      const done = new Set(filledOf(save, siteId));
      open[siteId] = siteCells(save, siteId).filter(c => !done.has(c.i));
      for (const c of open[siteId]) (byType[c.type] || (byType[c.type] = [])).push({ siteId, ...c });
    }
    for (const [type, cells] of Object.entries(byType)) {
      const im = new THREE.InstancedMesh(box, matFor(type), cells.length);
      cells.forEach((c, k) => im.setMatrixAt(k, m4.makeTranslation(c.x + 0.5, c.y + 0.5, c.z + 0.5)));
      im.instanceMatrix.needsUpdate = true; im.computeBoundingSphere();
      im.userData.cells = cells; im.renderOrder = 4;
      group.add(im); picks.push(im);
    }
    for (const [x, y, z] of clashes(save)) {
      const e = new THREE.LineSegments(clashGeo, clashMat); e.position.set(x + 0.5, y + 0.5, z + 0.5); e.renderOrder = 6;
      e.userData.clash = true; group.add(e);
    }
  }

  /* the ghost cell under a ray: the nearest one of preferType if any, else the nearest; anything behind the nearest
     solid hit (occluder = distance of the first chunk hit, or Infinity) is ignored */
  function hit(raycaster, preferType = null, occluder = Infinity) {
    const hits = raycaster.intersectObjects(picks, false)
      .filter(h => h.instanceId != null && h.distance <= occluder + 0.02)
      .map(h => ({ ...h.object.userData.cells[h.instanceId], distance: h.distance }));
    if (!hits.length) return null;
    const best = (preferType && hits.find(h => h.type === preferType)) || hits[0];
    return { siteId: best.siteId, i: best.i, type: best.type };
  }

  return {
    group, sync, hit,
    cellsOf: siteId => (open[siteId] || []).slice(),
    get clashCount() { return group.children.filter(o => o.userData.clash).length; },
    setSites(list, save) { activeSites = list.slice(); sync(save); },
  };
}
