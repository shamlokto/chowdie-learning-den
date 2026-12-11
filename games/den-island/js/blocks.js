// Den Island blocks: every block texture is painted here, 16x16, in code (no borrowed textures).
import * as THREE from '../vendor/three.module.min.js';
import { deepPainters } from './deeptex.js';
import { DEEP_BLOCK_TEX, DEEP_BLOCK_NAMES } from './deepvox.js';
import { remakePainters } from './remaketex.js';   // remake A: the region blocks

export function rng(seed) {
  let s = (seed * 2654435761) >>> 0 || 1;
  return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
}

export function canvas(w = 16, h = 16) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  return [c, ctx];
}

export function px(ctx, x, y, col, w = 1, h = 1) { ctx.fillStyle = col; ctx.fillRect(x, y, w, h); }

// pick a colour by weighted bands: [[p, col], ...] with a fallback base
function band(r, base, list) {
  const v = r();
  let acc = 0;
  for (const [p, c] of list) { acc += p; if (v < acc) return c; }
  return base;
}

function speckle(ctx, r, base, list, x0 = 0, y0 = 0, w = 16, h = 16) {
  for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) px(ctx, x, y, band(r, base, list));
}

const PAINTERS = {
  grassTop(ctx, r) {
    speckle(ctx, r, '#78c850', [[0.13, '#62b240'], [0.13, '#8cd65c'], [0.05, '#a3e36d'], [0.03, '#55a43a']]);
    // a few soft blades in clumps
    for (let i = 0; i < 6; i++) { const x = (r() * 16) | 0, y = (r() * 15) | 0; px(ctx, x, y, '#9be268'); px(ctx, x, y + 1, '#6fbf47'); }
    if (r() < 0.9) px(ctx, (r() * 14 + 1) | 0, (r() * 14 + 1) | 0, '#fff2a8');
  },
  dirt(ctx, r) {
    speckle(ctx, r, '#a3703f', [[0.16, '#8a5c31'], [0.14, '#b9844f'], [0.04, '#cfa278'], [0.03, '#76502c']]);
  },
  grassSide(ctx, r) {
    PAINTERS.dirt(ctx, r);
    for (let x = 0; x < 16; x++) {
      const d = 3 + (r() < 0.55 ? 1 : 0) + (r() < 0.25 ? 1 : 0);
      for (let y = 0; y < d; y++) px(ctx, x, y, y === d - 1 ? '#5aa53a' : band(r, '#78c850', [[0.2, '#8cd65c'], [0.12, '#66b544']]));
    }
  },
  sand(ctx, r) {
    speckle(ctx, r, '#f4dd98', [[0.16, '#fbe9b8'], [0.14, '#e8cb80'], [0.04, '#dcbb6e']]);
    if (r() < 0.6) { const x = (r() * 13 + 1) | 0, y = (r() * 13 + 1) | 0; px(ctx, x, y, '#f8b8a6'); px(ctx, x + 1, y, '#fbd3c6'); }
  },
  stone(ctx, r) {
    speckle(ctx, r, '#a6a9b2', [[0.16, '#959aa4'], [0.14, '#b8bcc5'], [0.03, '#c9ccd4']]);
    // a couple of cracks / pebble outlines
    for (let k = 0; k < 3; k++) {
      let x = (r() * 16) | 0, y = (r() * 16) | 0;
      for (let i = 0; i < 4; i++) { px(ctx, x, y, '#80848e'); x += r() < 0.5 ? 1 : 0; y += 1; if (x > 15 || y > 15) break; }
    }
  },
  logSide(ctx, r) {
    for (let x = 0; x < 16; x++) {
      const base = ['#8c5b33', '#7b4e2b', '#9a693e', '#85562f'][x % 4];
      for (let y = 0; y < 16; y++) px(ctx, x, y, r() < 0.15 ? '#6c4426' : base);
    }
    for (let i = 0; i < 2; i++) { const x = (r() * 14) | 0, y = (r() * 14) | 0; px(ctx, x, y, '#5e3a20', 2, 2); }
  },
  logTop(ctx) {
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      const d = Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5));
      px(ctx, x, y, d > 6.5 ? '#7b4e2b' : (Math.floor(d) % 2 ? '#c38c55' : '#d6a26a'));
    }
  },
  palmSide(ctx, r) {
    speckle(ctx, r, '#c9a26a', [[0.15, '#b88f58'], [0.1, '#d8b47c']]);
    for (let y = 3; y < 16; y += 5) for (let x = 0; x < 16; x++) { px(ctx, x, y, '#9c7744'); if (r() < 0.5) px(ctx, x, y + 1, '#a9844f'); }
  },
  leaves(ctx, r) {
    speckle(ctx, r, '#4caa3e', [[0.2, '#3c8f33'], [0.16, '#62c24d'], [0.06, '#86d866'], [0.05, '#2f7a2b']]);
    for (let i = 0; i < 4; i++) { const x = (r() * 14) | 0, y = (r() * 14) | 0; px(ctx, x, y, '#8fdf6c', 2, 1); px(ctx, x, y + 1, '#5fb848', 2, 1); }
  },
  frond(ctx, r) {
    speckle(ctx, r, '#7ccf47', [[0.2, '#5fb23a'], [0.15, '#9be05f'], [0.05, '#4b9a32']]);
    for (let i = 0; i < 16; i++) px(ctx, i, i, '#5aa634');
    for (let i = 0; i < 16; i += 3) px(ctx, 15 - i, i, '#a8e86a');
  },
  planks(ctx, r) {
    for (let row = 0; row < 4; row++) {
      const tones = ['#d89a5c', '#cc8d50', '#e0a668', '#d29456'];
      const base = tones[(row + (r() * 4 | 0)) % 4];
      for (let y = row * 4; y < row * 4 + 4; y++) for (let x = 0; x < 16; x++) {
        px(ctx, x, y, y % 4 === 3 ? '#9c6534' : (r() < 0.12 ? '#c4844a' : base));
      }
      const seam = (row % 2 ? 4 : 11);
      for (let y = row * 4; y < row * 4 + 3; y++) px(ctx, seam, y, '#a96f3b');
      px(ctx, seam - 2, row * 4 + 1, '#7d4f27');
    }
  },
  track(ctx) {
    px(ctx, 0, 0, '#35405a', 16, 16);
    px(ctx, 1, 1, '#5b6f95', 14, 14);
    px(ctx, 1, 1, '#7489b2', 14, 1); px(ctx, 1, 1, '#7489b2', 1, 14);
    px(ctx, 2, 14, '#4a5a7c', 13, 1); px(ctx, 14, 2, '#4a5a7c', 1, 13);
    // circuit traces + a glowing node
    px(ctx, 4, 7, '#46e0d2', 8, 2); px(ctx, 7, 4, '#46e0d2', 2, 8);
    px(ctx, 6, 6, '#a9fff6', 4, 4); px(ctx, 7, 7, '#ffffff', 2, 2);
  },
  awning(ctx, r) {
    for (let x = 0; x < 16; x++) {
      const red = Math.floor(x / 4) % 2 === 0;
      for (let y = 0; y < 16; y++) px(ctx, x, y, red ? (r() < 0.1 ? '#d63f45' : '#e6494f') : (r() < 0.1 ? '#f4e6cf' : '#fff4df'));
    }
    for (let x = 0; x < 16; x++) px(ctx, x, 15, '#b8333a');
  },
  tile(ctx) {
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      const q = ((x >> 3) + (y >> 3)) % 2;
      px(ctx, x, y, q ? '#e38a5f' : '#f6ecd8');
    }
    for (let i = 0; i < 16; i++) { px(ctx, i, 0, '#c9b9a0'); px(ctx, 0, i, '#c9b9a0'); px(ctx, i, 8, '#d8c9b0'); px(ctx, 8, i, '#d8c9b0'); }
    px(ctx, 11, 3, '#f0a07a', 2, 2); px(ctx, 3, 11, '#f0a07a', 2, 2);
  },
  pad(ctx) {
    px(ctx, 0, 0, '#1b8f86', 16, 16); px(ctx, 1, 1, '#2fd3c4', 14, 14); px(ctx, 2, 2, '#53e6d8', 12, 1);
    const bolt = ['......XX', '.....XX.', '....XX..', '...XXXXX', '.....XX.', '....XX..', '...XX...', '...X....'];
    bolt.forEach((row, y) => [...row].forEach((ch, x) => { if (ch === 'X') px(ctx, x + 4, y + 4, '#ffe15a'); }));
  },
  star(ctx) {
    px(ctx, 0, 0, '#e09a12', 16, 16); px(ctx, 1, 1, '#ffc93c', 14, 14); px(ctx, 1, 1, '#ffe48a', 14, 1); px(ctx, 1, 1, '#ffe48a', 1, 14);
    const s = ['.......X.......', '......XXX......', '..XXXXXXXXXXX..', '...XXXXXXXXX...', '....XXXXXXX....', '...XXXX.XXXX...', '..XX.......XX..'];
    s.forEach((row, y) => [...row].forEach((ch, x) => { if (ch === 'X') px(ctx, x + 1, y + 4, '#fffbe6'); }));
  },
  // ---- the building blocks children earn (BLOCK_TYPES in state.js) ----
  brick(ctx, r) {
    px(ctx, 0, 0, '#e9dcc4', 16, 16);  // mortar
    for (let row = 0; row < 4; row++) {
      const off = row % 2 ? 4 : 0;
      for (let k = -1; k < 3; k++) {
        const x0 = off + k * 8, y0 = row * 4;
        const tone = ['#c8553d', '#b94a35', '#d4664a', '#c05040'][(row * 3 + k + 4 + ((r() * 4) | 0)) % 4];
        for (let y = y0; y < y0 + 3; y++) for (let x = x0; x < x0 + 7; x++) if (x >= 0 && x < 16) px(ctx, x, y, r() < 0.12 ? '#a8402e' : tone);
        if (x0 + 1 >= 0 && x0 + 1 < 16) px(ctx, x0 + 1, y0, '#e07a5c', Math.min(5, 15 - x0), 1);
      }
    }
  },
  glass(ctx) {
    px(ctx, 0, 0, '#f2f0e6', 16, 16);                          // white frame
    px(ctx, 1, 1, '#9fdcef', 14, 14);
    px(ctx, 1, 1, '#c4ecf7', 14, 6);
    px(ctx, 7, 1, '#f2f0e6', 2, 14); px(ctx, 1, 7, '#f2f0e6', 14, 2);   // window cross
    for (let i = 0; i < 4; i++) { px(ctx, 2 + i, 5 - i, '#ffffff'); px(ctx, 10 + i, 13 - i, '#e6f8fc'); }
    px(ctx, 0, 15, '#d6d1c0', 16, 1);
  },
  roof(ctx, r) {
    for (let row = 0; row < 4; row++) {
      const off = row % 2 ? 2 : 0;
      for (let y = row * 4; y < row * 4 + 4; y++) for (let x = 0; x < 16; x++) {
        const edge = y === row * 4 + 3, seam = (x + off) % 4 === 0;
        px(ctx, x, y, edge ? '#7d2f1f' : seam ? '#a84330' : (r() < 0.12 ? '#c4553c' : '#d0613f'));
      }
      for (let x = 0; x < 16; x++) if ((x + off) % 4 === 1) px(ctx, x, row * 4, '#e48a66');
    }
  },
  lantern(ctx) {
    px(ctx, 0, 0, '#5a2a1a', 16, 16);
    px(ctx, 1, 2, '#e8343a', 14, 12);
    px(ctx, 2, 3, '#ff5a4a', 12, 10);
    px(ctx, 5, 5, '#ffd36a', 6, 6); px(ctx, 6, 6, '#fff3c0', 4, 4);   // glowing middle
    for (let x = 2; x < 14; x += 3) px(ctx, x, 3, '#c42a30', 1, 10);   // ribs
    px(ctx, 0, 0, '#ffcf3a', 16, 2); px(ctx, 0, 14, '#ffcf3a', 16, 2); // gold caps
    px(ctx, 7, 14, '#e09a12', 2, 2);
  },
  flower(ctx, r) {
    speckle(ctx, r, '#4caa3e', [[0.2, '#3c8f33'], [0.16, '#62c24d'], [0.05, '#2f7a2b']]);
    const bloom = (x, y, petal, mid) => { px(ctx, x - 1, y, petal, 3, 1); px(ctx, x, y - 1, petal, 1, 3); px(ctx, x, y, mid); };
    const spots = [[3, 3, '#ff5468'], [11, 2, '#fff8ec'], [7, 7, '#ff8fc0'], [2, 11, '#fff8ec'], [12, 10, '#ff5468'], [7, 13, '#ffcf3a']];
    for (const [x, y, c] of spots) bloom(x, y, c, '#ffd23a');
  },
  cutStone(ctx, r) {
    speckle(ctx, r, '#b9bcc4', [[0.14, '#a9adb6'], [0.12, '#c8cbd2']]);
    for (let x = 0; x < 16; x++) { px(ctx, x, 7, '#8d929c'); px(ctx, x, 15, '#8d929c'); }
    for (let y = 0; y < 7; y++) px(ctx, 7, y, '#8d929c');
    for (let y = 8; y < 15; y++) { px(ctx, 3, y, '#8d929c'); px(ctx, 12, y, '#8d929c'); }
    for (let x = 0; x < 16; x++) { px(ctx, x, 0, '#d4d7dd'); px(ctx, x, 8, '#d4d7dd'); }
  },
  water(ctx, r) {
    speckle(ctx, r, '#45c9da', [[0.12, '#3dbfd3'], [0.08, '#50d0de']]);
    for (let i = 0; i < 2; i++) {
      const x = (r() * 10) | 0, y = 3 + i * 7 + ((r() * 3) | 0);
      px(ctx, x, y, '#9eeef2', 4, 1); px(ctx, x + 4, y - 1, '#c8f8f8', 2, 1);
    }
  },
  // ---- village textures (wave 1): the hard rock, the garden gate and the hedge ----
  hardRock(ctx, r) {   // dark slate with pale ridges and a few copper glints: clearly harder than stone
    speckle(ctx, r, '#5b5f73', [[0.16, '#4b4f62'], [0.12, '#6c7189'], [0.04, '#7d839c']]);
    for (let k = 0; k < 3; k++) {
      let x = (r() * 12 + 2) | 0, y = (r() * 4) | 0;
      for (let i = 0; i < 9; i++) { px(ctx, x, y, '#2f3242'); px(ctx, x + 1, y, '#8a90a8'); y += 1; x += r() < 0.5 ? 1 : (r() < 0.5 ? -1 : 0); x = Math.max(0, Math.min(14, x)); if (y > 15) break; }
    }
    for (let i = 0; i < 4; i++) px(ctx, (r() * 15) | 0, (r() * 15) | 0, '#c98a4b');
  },
  gate(ctx, r) {   // upright wooden slats, two iron bands and a rope-tied crosspiece
    for (let x = 0; x < 16; x++) for (let y = 0; y < 16; y++) {
      const slat = x % 4 === 3;
      px(ctx, x, y, slat ? '#5a381c' : band(r, '#b98146', [[0.14, '#a06c38'], [0.1, '#cd9657']]));
    }
    for (const y0 of [2, 11]) { px(ctx, 0, y0, '#3f4350', 16, 2); px(ctx, 0, y0, '#6c7283', 16, 1); for (let x = 1; x < 16; x += 4) px(ctx, x, y0, '#c9ced9'); }
    for (let i = 0; i < 12; i++) { px(ctx, 2 + i, 3 + (i * 8 / 12 | 0), '#8a5a2c'); }
  },
  // ---- wave 2: the two treasure blocks (faceted gems, our own look) ----
  sunstone(ctx, r) {   // warm gold facets
    speckle(ctx, r, '#f2b632', [[0.14, '#e09a1c'], [0.12, '#ffd25a'], [0.04, '#fff0a8']]);
    for (let i = 0; i < 16; i++) { px(ctx, i, i, '#c97a12'); px(ctx, 15 - i, i, '#ffe68a'); }
    px(ctx, 0, 0, '#fff6c8', 16, 1); px(ctx, 0, 0, '#fff6c8', 1, 16); px(ctx, 0, 15, '#a8650e', 16, 1); px(ctx, 15, 0, '#a8650e', 1, 16);
    px(ctx, 6, 6, '#fffbe6', 2, 2);
  },
  moongem(ctx, r) {   // pale blue-violet facets
    speckle(ctx, r, '#a9b4f2', [[0.14, '#8f96e0'], [0.12, '#c6cdfb'], [0.04, '#ead9ff']]);
    for (let i = 0; i < 8; i++) { px(ctx, 7 - i, i + 4, '#6f74c9', 1, 1); px(ctx, 8 + i, i + 4, '#6f74c9', 1, 1); px(ctx, 7 - i, 4 - (i >> 1), '#e4e8ff'); }
    px(ctx, 0, 0, '#eef0ff', 16, 1); px(ctx, 0, 15, '#5b5fb0', 16, 1);
    px(ctx, 9, 5, '#ffffff', 2, 2); px(ctx, 4, 10, '#f3e6ff');
  },
  // ---- wave 2: the mine (our own lumpy rock; flecks in soft clusters, never a square grid of dots) ----
  mineRock(ctx, r) {   // grey-brown lumps with dark seams
    speckle(ctx, r, '#8d8174', [[0.16, '#7a6f63'], [0.14, '#a09384'], [0.04, '#b5a898']]);
    for (let k = 0; k < 4; k++) { const cx = (r() * 12 + 2) | 0, cy = (r() * 12 + 2) | 0; px(ctx, cx - 2, cy, '#5f564c', 5, 1); px(ctx, cx - 1, cy - 1, '#b9ad9e', 3, 1); }
  },
  toughRock(ctx, r) {   // blue-grey with round pebbles
    speckle(ctx, r, '#6f7f93', [[0.16, '#61707f'], [0.12, '#8193a8'], [0.04, '#95a6ba']]);
    for (let k = 0; k < 6; k++) { const x = (r() * 13 + 1) | 0, y = (r() * 13 + 1) | 0; px(ctx, x, y, '#a9b6c6', 2, 2); px(ctx, x + 1, y + 1, '#4c5868'); }
  },
  deepRock(ctx, r) {   // dark purple-grey with fine sparkles
    speckle(ctx, r, '#4a4258', [[0.18, '#3d3649'], [0.12, '#585068'], [0.03, '#6a6080']]);
    for (let k = 0; k < 5; k++) px(ctx, (r() * 15) | 0, (r() * 15) | 0, '#d9ccff');
  },
  sunOre(ctx, r) {   // mine rock with gold flecks in a few clusters
    PAINTERS.mineRock(ctx, r);
    for (let k = 0; k < 3; k++) { const x = (r() * 11 + 2) | 0, y = (r() * 11 + 2) | 0; px(ctx, x, y, '#f2b632', 2, 1); px(ctx, x + 1, y + 1, '#ffd96a', 2, 1); px(ctx, x - 1, y + 2, '#c98a1c'); }
  },
  moonOre(ctx, r) {   // mine rock with pale violet flecks in a few clusters
    PAINTERS.mineRock(ctx, r);
    for (let k = 0; k < 3; k++) { const x = (r() * 11 + 2) | 0, y = (r() * 11 + 2) | 0; px(ctx, x, y, '#b9b0f5', 1, 2); px(ctx, x + 1, y, '#e6e0ff', 2, 1); px(ctx, x + 2, y + 2, '#8a82d8'); }
  },
  mineFloor(ctx, r) {   // packed earth with small stones
    speckle(ctx, r, '#8a6a4a', [[0.16, '#7a5c3f'], [0.12, '#9a7a58'], [0.05, '#6c5038']]);
    for (let k = 0; k < 4; k++) px(ctx, (r() * 15) | 0, (r() * 15) | 0, '#a8a29a');
  },
  hedge(ctx, r) {   // dense leaves with a few pink buds
    speckle(ctx, r, '#2f8a3a', [[0.2, '#237030'], [0.16, '#3fa349'], [0.06, '#1d5e28'], [0.04, '#58bd5a']]);
    for (let i = 0; i < 9; i++) { const x = (r() * 15) | 0, y = (r() * 15) | 0; px(ctx, x, y, '#1a5223'); px(ctx, x + 1, y + 1, '#6fd069'); }
    for (let i = 0; i < 3; i++) { const x = (r() * 13 + 1) | 0, y = (r() * 13 + 1) | 0; px(ctx, x, y, '#ff8fb8'); px(ctx, x + 1, y, '#ffd0e0'); }
  },
};

/* more-to-do M1: the colour blocks (smooth painted wood with a soft bevel and a little heart knot: our own look) */
const paintBlock = (base, light, dark) => (ctx, r) => {
  speckle(ctx, r, base, [[0.12, light], [0.08, dark]]);
  px(ctx, 0, 0, light, 16, 1); px(ctx, 0, 0, light, 1, 16); px(ctx, 0, 15, dark, 16, 1); px(ctx, 15, 0, dark, 1, 16);
  px(ctx, 6, 6, light, 4, 1); px(ctx, 5, 7, light, 6, 2); px(ctx, 6, 9, light, 4, 1); px(ctx, 7, 10, light, 2, 1);
};
Object.assign(PAINTERS, {
  paintRed: paintBlock('#e8483f', '#ff7a6c', '#b52d27'),
  paintBlue: paintBlock('#3f7fe0', '#78aaf5', '#2a58a8'),
  paintYellow: paintBlock('#f5cf2e', '#fff08a', '#c9a011'),
  paintWhite: paintBlock('#f3f1ea', '#ffffff', '#cfcabd'),
  /* M2: the land block: a grass top and a dirt side */
  landTop(ctx, r) { PAINTERS.grassTop(ctx, r); px(ctx, 0, 0, '#9be268', 16, 1); },
});

Object.assign(PAINTERS, deepPainters({ px, speckle, P: PAINTERS }));   // the Deep Mine's rock, ores, bars and furniture
Object.assign(PAINTERS, remakePainters({ px, speckle, P: PAINTERS }));   // remake A: snow, blossom, ink, canyon rock, glow, banners

export const TEX_NAMES = Object.keys(PAINTERS);

/* state.js BLOCK_TYPES -> the texture each building block uses (all faces) */
export const BLOCK_TEX = { brick: 'brick', glass: 'glass', roof: 'roof', plank: 'planks', stone: 'cutStone', lantern: 'lantern', flower: 'flower', star: 'star', sunstone: 'sunstone', moongem: 'moongem', red: 'paintRed', blue: 'paintBlue', yellow: 'paintYellow', white: 'paintWhite', land: 'landTop' };
/* friendly names for screen readers (the hotbar itself is pictures only) */
export const BLOCK_NAMES = { brick: 'Brick', glass: 'Window', roof: 'Roof tile', plank: 'Plank', stone: 'Stone', lantern: 'Lantern', flower: 'Flower bush', star: 'Star block', sunstone: 'Sun-stone', moongem: 'Moon gem', red: 'Red block', blue: 'Blue block', yellow: 'Yellow block', white: 'White block', land: 'Land block' };

Object.assign(BLOCK_TEX, DEEP_BLOCK_TEX); Object.assign(BLOCK_NAMES, DEEP_BLOCK_NAMES);

export function paintTexture(name, seed = 1) {
  const [c, ctx] = canvas();
  PAINTERS[name](ctx, rng(seed + name.length * 97));
  return c;
}

/* Pictogram signs (no words): a wooden frame round a cream board with a picture. Used for the hard-rock sign and the
   coming-soon shop signs. Kept out of PAINTERS so they are not built as block textures. */
const PICTOS = {
  pickaxe(ctx) {
    for (let i = 0; i < 9; i++) { px(ctx, 4 + i, 12 - i, '#8e5a2c', 2, 1); px(ctx, 4 + i, 11 - i, '#b9844f'); }   // the handle, rising to the right
    const head = ['..XXXXXXXXX.', '.XX.......XX', 'XX.........X', 'X...........'];
    head.forEach((row, y) => [...row].forEach((ch, x) => { if (ch === 'X') px(ctx, 2 + x, 2 + y, y === 0 ? '#e8ecf4' : '#8f98ab'); }));
    px(ctx, 7, 3, '#8f98ab', 3, 1);
  },
  sword(ctx) {
    for (let i = 0; i < 9; i++) { px(ctx, 10 - i + 1, 2 + i, '#8f98ab', 2, 1); px(ctx, 10 - i + 1, 2 + i, '#e8ecf4'); }   // blade, top right to bottom left
    px(ctx, 3, 9, '#d9a21e', 5, 1); px(ctx, 5, 8, '#d9a21e', 1, 3); px(ctx, 3, 9, '#f2c94a'); // guard
    px(ctx, 2, 11, '#8e5a2c', 2, 2); px(ctx, 1, 13, '#d9a21e', 2, 1);                       // grip and pommel
  },
  staff(ctx) {
    for (let y = 6; y < 14; y++) px(ctx, 7 + (y > 10 ? 1 : 0), y, '#8e5a2c', 2, 1);
    px(ctx, 6, 3, '#7e63c9', 4, 4); px(ctx, 7, 2, '#7e63c9', 2, 6); px(ctx, 7, 3, '#e3d6ff', 2, 2);   // the star-gem
    px(ctx, 4, 3, '#ffe15a'); px(ctx, 11, 5, '#ffe15a'); px(ctx, 11, 2, '#fffbe6'); px(ctx, 4, 6, '#fffbe6');   // sparkles
  },
  potion(ctx) {
    px(ctx, 6, 2, '#8e5a2c', 4, 2); px(ctx, 7, 4, '#dff4fa', 2, 2);                // cork and neck
    px(ctx, 5, 6, '#dff4fa', 6, 1); px(ctx, 4, 7, '#dff4fa', 8, 6); px(ctx, 5, 13, '#dff4fa', 6, 1);
    px(ctx, 5, 8, '#47d17b', 6, 5); px(ctx, 6, 13, '#47d17b', 4, 1); px(ctx, 5, 8, '#8af0b0', 6, 1);   // green drink
    px(ctx, 6, 10, '#d9ffe8'); px(ctx, 9, 11, '#d9ffe8'); px(ctx, 7, 7, '#c8f5dc');                     // bubbles
  },
};
export const PICTO_NAMES = Object.keys(PICTOS);
export function paintPictogram(name) {
  const [c, ctx] = canvas(16, 16);
  px(ctx, 0, 0, '#8e5a2c', 16, 16); px(ctx, 1, 1, '#fff4dc', 14, 14);
  PICTOS[name](ctx);
  return c;
}

/* item icons (wave 2): the three picks, each head its own material; no words. Kept out of PICTOS and PAINTERS. */
const PICK_HEADS = { twig: ['#b9844f', '#8e5a2c'], pebble: ['#b8bcc5', '#80848e'], shiny: ['#d8f4ff', '#6fb6d9'], goldpick: ['#fff08a', '#e0a81a'], starpick: ['#ffffff', '#b98af0'] };
const POTION_COLS = { zoom: ['#ff8a3d', '#ffc08a'], bouncy: ['#f06aa8', '#ffb0d4'], glow: ['#ffd93a', '#fff2a0'] };
export function paintItem(id) {
  const [c, ctx] = canvas(16, 16);
  const pick = /^pick-(\w+)$/.exec(id);
  if (pick && PICK_HEADS[pick[1]]) {
    const [hi, lo] = PICK_HEADS[pick[1]];
    for (let i = 0; i < 10; i++) px(ctx, 3 + i, 13 - i, '#7a4a22', 2, 1);                        // the handle
    const head = ['...XXXXXXX..', '.XXX.....XXX', 'XX.........X'];
    head.forEach((row, y) => [...row].forEach((ch, x) => { if (ch === 'X') px(ctx, 2 + x, 2 + y, y === 0 ? hi : lo); }));
    px(ctx, 8, 3, lo, 2, 2);
    if (pick[1] === 'shiny' || pick[1] === 'starpick') { px(ctx, 13, 1, '#ffffff'); px(ctx, 1, 6, '#ffffff'); }
  }
  const pot = /^potion-(\w+)$/.exec(id);
  if (pot && POTION_COLS[pot[1]]) {   // a round bottle with a cork; the drink's own colour and mark
    const [col, hi] = POTION_COLS[pot[1]];
    px(ctx, 6, 1, '#8e5a2c', 4, 2); px(ctx, 7, 3, '#dff4fa', 2, 2);
    px(ctx, 4, 5, '#dff4fa', 8, 1); px(ctx, 3, 6, '#dff4fa', 10, 8); px(ctx, 4, 14, '#dff4fa', 8, 1);
    px(ctx, 4, 8, col, 8, 6); px(ctx, 5, 14, col, 6, 1); px(ctx, 4, 8, hi, 8, 1);
    if (pot[1] === 'zoom') { px(ctx, 6, 10, '#ffffff', 4, 1); px(ctx, 8, 9, '#ffffff', 2, 1); px(ctx, 8, 11, '#ffffff', 2, 1); }   // an arrow
    if (pot[1] === 'bouncy') { px(ctx, 6, 11, '#ffffff', 1, 2); px(ctx, 7, 10, '#ffffff', 2, 1); px(ctx, 9, 11, '#ffffff', 1, 2); }  // a hop
    if (pot[1] === 'glow') { px(ctx, 7, 9, '#ffffff', 2, 4); px(ctx, 6, 10, '#ffffff', 4, 2); }                                  // a twinkle
  }
  /* wave 3: swords (a diagonal blade, a cross guard, a grip) and staffs (a stick with a coloured orb) */
  const SWORDS = { foam: ['#7fd0ff', '#4aa8e0'], bamboo: ['#8fd16a', '#5e9e3e'], star: ['#ffd84a', '#e0a81a'] };
  const sw = /^sword-(\w+)$/.exec(id);
  if (sw && SWORDS[sw[1]]) {
    const [hi, lo] = SWORDS[sw[1]];
    for (let i = 0; i < 9; i++) { px(ctx, 5 + i, 10 - i, hi, 2, 1); px(ctx, 5 + i, 11 - i, lo); }   // the blade
    if (sw[1] === 'bamboo') for (const i of [2, 5]) px(ctx, 5 + i, 10 - i, '#3f7a2a', 2, 1);       // bamboo joints
    if (sw[1] === 'star') { px(ctx, 12, 1, '#ffffff'); px(ctx, 11, 2, '#ffffff', 3, 1); px(ctx, 12, 3, '#ffffff'); }
    px(ctx, 2, 9, '#8e5a2c', 1, 1); px(ctx, 3, 10, '#8e5a2c'); px(ctx, 4, 11, '#c9a24a', 1, 1);      // guard
    px(ctx, 3, 8, '#c9a24a'); px(ctx, 5, 12, '#c9a24a'); px(ctx, 2, 12, '#7a4a22', 2, 2); px(ctx, 1, 14, '#7a4a22', 2, 1);   // grip
  }
  const ORBS = { ice: ['#9fe0ff', '#3fa8e0'], fire: ['#ffb060', '#e8641a'], earth: ['#c99a5e', '#8a5a26'] };
  const st = /^staff-(\w+)$/.exec(id);
  if (st && ORBS[st[1]]) {
    const [hi, lo] = ORBS[st[1]];
    for (let i = 0; i < 10; i++) px(ctx, 2 + i, 14 - i, '#7a4a22', 2, 1);                          // the stick
    px(ctx, 10, 1, lo, 5, 5); px(ctx, 11, 0, lo, 3, 7); px(ctx, 9, 2, lo, 7, 3); px(ctx, 11, 2, hi, 2, 2); px(ctx, 11, 1, '#ffffff');   // the orb
  }
  /* big fights: pillow armour (a puffy pink vest) and the pot-lid shield (a round lid with a knob) */
  if (id === 'gear-pillow') {
    px(ctx, 4, 2, '#f06aa8', 8, 2); px(ctx, 2, 4, '#f06aa8', 12, 9); px(ctx, 3, 13, '#f06aa8', 10, 1);
    px(ctx, 7, 4, '#fff3c4', 2, 9); px(ctx, 3, 6, '#ffb0d4', 3, 2); px(ctx, 10, 9, '#ffb0d4', 3, 2); px(ctx, 6, 2, '#fff3c4', 4, 1);
  }
  if (id === 'gear-shield') {
    px(ctx, 5, 1, '#80848e', 6, 1); px(ctx, 3, 2, '#80848e', 10, 2); px(ctx, 2, 4, '#80848e', 12, 8); px(ctx, 3, 12, '#80848e', 10, 2); px(ctx, 5, 14, '#80848e', 6, 1);
    px(ctx, 4, 3, '#d8dde3', 8, 1); px(ctx, 3, 4, '#d8dde3', 10, 7); px(ctx, 4, 11, '#d8dde3', 8, 1); px(ctx, 7, 6, '#8e5a2c', 2, 3); px(ctx, 5, 4, '#ffffff', 2, 1);
  }
  return c;
}

export function toTexture(c, { mips = true } = {}) {
  const t = new THREE.CanvasTexture(c);
  t.magFilter = THREE.NearestFilter;
  t.minFilter = mips ? THREE.NearestMipmapLinearFilter : THREE.NearestFilter;
  t.generateMipmaps = mips;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function makeTextures() {
  const canvases = {}, textures = {};
  TEX_NAMES.forEach((n, i) => { canvases[n] = paintTexture(n, 11 + i * 31); textures[n] = toTexture(canvases[n]); });
  return { canvases, textures };
}

// Cross-quad decorations atlas: 4 sprites of 16x16 in a 64x16 strip.
export function makeDecorAtlas() {
  const [c, ctx] = canvas(64, 16);
  const r = rng(77);
  // 0: grass tuft
  for (let i = 0; i < 7; i++) {
    const x = 1 + i * 2 + (r() * 2 | 0), h = 5 + (r() * 8 | 0);
    for (let y = 0; y < h; y++) px(ctx, x + (y > h - 3 && i % 2 ? 1 : 0), 15 - y, y < 2 ? '#4c9a35' : (y > h - 3 ? '#a9e874' : '#78c850'));
  }
  // 1: hibiscus (red)
  const stem = (ox) => { for (let y = 9; y < 16; y++) px(ctx, ox + 7, y, '#4f9a37'); px(ctx, ox + 4, 11, '#5fae3c', 3, 2); px(ctx, ox + 9, 12, '#5fae3c', 3, 2); };
  stem(16);
  const flower = (ox, petal, dark, mid) => {
    const rows = ['...XXX...', '.XXXXXXX.', 'XXXXXXXXX', 'XXXXoXXXX', 'XXXoooXXX', 'XXXXoXXXX', 'XXXXXXXXX', '.XXXXXXX.', '...XXX...'];
    rows.forEach((row, y) => [...row].forEach((ch, x) => {
      if (ch === '.') return;
      const edge = y === 0 || y === 8 || x === 0 || x === 8 || row[x - 1] === '.' || row[x + 1] === '.';
      px(ctx, ox + 3 + x, 1 + y, ch === 'o' ? mid : edge ? dark : petal);
    }));
    px(ctx, ox + 7, 0, '#ffe35a'); px(ctx, ox + 8, 1, '#ffe35a');
  };
  flower(16, '#ff5468', '#d8324c', '#8e1730');
  // 2: frangipani-ish (white/yellow)
  stem(32);
  flower(32, '#fff8ec', '#f0d6b0', '#ffc63a');
  // 3: little fern
  for (let y = 4; y < 16; y++) px(ctx, 48 + 7, y, '#3f8f30');
  for (let y = 5; y < 15; y += 2) { const w = Math.min(6, (y - 2) >> 1); px(ctx, 48 + 7 - w, y, '#5cb444', w, 1); px(ctx, 48 + 8, y, '#6fc450', w, 1); }
  const t = toTexture(c, { mips: false });
  return t;
}

// Isometric block icon for the hotbar, drawn from a 16x16 texture canvas.
export function blockIcon(texCanvas, size = 96) {
  const [c, ctx] = canvas(size, size);
  const s = size / 48;
  const face = (a, b, cc, d, e, f, shade) => {
    ctx.setTransform(a * s, b * s, cc * s, d * s, e * s, f * s);
    ctx.drawImage(texCanvas, 0, 0);
    if (shade) { ctx.fillStyle = shade; ctx.fillRect(0, 0, 16, 16); }
  };
  face(20 / 16, -10 / 16, 20 / 16, 10 / 16, 4, 14, null);              // top
  face(20 / 16, 10 / 16, 0, 20 / 16, 4, 14, 'rgba(60,30,0,0.18)');     // left
  face(20 / 16, -10 / 16, 0, 20 / 16, 24, 24, 'rgba(40,10,0,0.34)');   // right
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  return c;
}
