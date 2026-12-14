/* Den Island tap-to-walk routing (pure). A tap far away used to walk in a straight line and give up at the first wall;
   now the walk goes round it. floor(x, z, feet) is the game's floorAt (null = nobody can stand there; a step up of at
   most one block above `feet`). The grid is one cell per block, 8-way, never cutting a corner.
   findPath({ floor, from: { x, z, y }, to: { x, z }, up, size, maxNodes }) -> [{ x, z }, ...] waypoints ending at `to`
   (a straight line when nothing is in the way), or null when no cell nearer the target can be reached. */
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];

/* can a walker go straight from a (feet a.y) to b? Samples every 0.2 along the line, with the body's 0.3 half-width */
export function clearLine(floor, a, b, up = 0) {
  const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz), n = Math.max(1, Math.ceil(d / 0.2));
  let feet = a.y;
  for (let i = 1; i <= n; i++) {
    const x = a.x + dx * i / n, z = a.z + dz * i / n;
    let f = floor(x, z, feet + up);
    if (f === null) return false;
    for (const [ox, oz] of [[0.3, 0], [-0.3, 0], [0, 0.3], [0, -0.3]]) if (floor(x + ox, z + oz, feet + up) === null) return false;
    feet = f;
  }
  return true;
}

export function findPath({ floor, from, to, up = 0, size = 128, maxNodes = 9000 }) {
  const y0 = from.y != null ? from.y : floor(from.x, from.z, 99);
  if (y0 == null) return null;
  const start = { x: from.x, z: from.z, y: y0 };
  if (clearLine(floor, start, to, up)) return [{ x: to.x, z: to.z }];
  const sx = Math.floor(from.x), sz = Math.floor(from.z), tx = Math.floor(to.x), tz = Math.floor(to.z);
  const idx = (x, z) => z * size + x;
  const h = (x, z) => { const ax = Math.abs(x - tx), az = Math.abs(z - tz); return Math.max(ax, az) + 0.414 * Math.min(ax, az); };
  const g = new Float32Array(size * size).fill(Infinity), feet = new Float32Array(size * size), prev = new Int32Array(size * size).fill(-1);
  const open = [];   // a small binary heap of [f, index]
  const push = (f, i) => { open.push([f, i]); let k = open.length - 1; while (k > 0) { const p = (k - 1) >> 1; if (open[p][0] <= open[k][0]) break; [open[p], open[k]] = [open[k], open[p]]; k = p; } };
  const pop = () => { const top = open[0], last = open.pop(); if (open.length) { open[0] = last; let k = 0; for (;;) { const l = 2 * k + 1, r = l + 1; let m = k; if (l < open.length && open[l][0] < open[m][0]) m = l; if (r < open.length && open[r][0] < open[m][0]) m = r; if (m === k) break; [open[m], open[k]] = [open[k], open[m]]; k = m; } } return top; };
  const s = idx(sx, sz); g[s] = 0; feet[s] = y0; push(h(sx, sz), s);
  let best = s, bestH = h(sx, sz), seen = 0;
  const can = (x, z, fy) => x >= 0 && z >= 0 && x < size && z < size ? floor(x + 0.5, z + 0.5, fy + up) : null;
  while (open.length && seen < maxNodes) {
    const [, i] = pop(); seen++;
    const x = i % size, z = (i / size) | 0;
    if (x === tx && z === tz) { best = i; bestH = 0; break; }
    const hi = h(x, z); if (hi < bestH) { bestH = hi; best = i; }
    for (const [dx, dz] of DIRS) {
      const nx = x + dx, nz = z + dz;
      const nf = can(nx, nz, feet[i]); if (nf === null) continue;
      if (dx && dz && (can(x + dx, z, feet[i]) === null || can(x, z + dz, feet[i]) === null)) continue;   // no corner cutting
      const j = idx(nx, nz), ng = g[i] + (dx && dz ? 1.414 : 1);
      if (ng >= g[j]) continue;
      g[j] = ng; feet[j] = nf; prev[j] = i; push(ng + h(nx, nz), j);
    }
  }
  if (best === s) return null;
  const cells = [];
  for (let i = best; i !== -1; i = prev[i]) cells.push({ x: (i % size) + 0.5, z: ((i / size) | 0) + 0.5, y: feet[i] });
  cells.reverse();
  if (best === idx(tx, tz)) cells[cells.length - 1] = { x: to.x, z: to.z, y: cells[cells.length - 1].y };   // the exact tapped spot
  /* string-pulling: from each kept point, go on along the cells while the line stays clear (linear, cheap on a tap) */
  const out = []; let at = start, k = 0;
  while (k < cells.length) {
    let j = k;
    while (j + 1 < cells.length && clearLine(floor, at, cells[j + 1], up)) j++;
    out.push({ x: cells[j].x, z: cells[j].z }); at = cells[j]; k = j + 1;
  }
  return out;
}
