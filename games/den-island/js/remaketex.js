/* Den Island remake (Stream A): the new region blocks' textures, painted in code like blocks.js (16x16, our own look).
   blocks.js merges these into PAINTERS. h: { px, speckle, P } (P: the other painters, to build on). */
export const REMAKE_TEX_OPTS = {
  glow: { glow: 0xffc640, k: 0.75 },
  waterfall: { glow: 0x7fd8ff, k: 0.35 },
  banGold: { glow: 0xffb020, k: 0.3 },
};

export function remakePainters({ px, speckle, P }) {
  const banner = (base, light, dark) => (ctx, r) => {   // a cloth banner: soft folds, a stitched hem and a little diamond
    speckle(ctx, r, base, [[0.1, light], [0.06, dark]]);
    for (let x = 0; x < 16; x += 4) px(ctx, x, 0, dark, 1, 16);
    px(ctx, 0, 0, light, 16, 2); px(ctx, 0, 14, dark, 16, 2);
    for (let x = 1; x < 16; x += 3) px(ctx, x, 1, '#fff6e0');
    px(ctx, 7, 5, '#fff6e0', 2, 1); px(ctx, 6, 6, '#fff6e0', 4, 2); px(ctx, 7, 8, '#fff6e0', 2, 1);
  };
  return {
    snow(ctx, r) {   // soft white with blue shadows and a few sparkles
      speckle(ctx, r, '#f4f8ff', [[0.16, '#e4eefa'], [0.1, '#ffffff'], [0.05, '#cfdff2']]);
      for (let i = 0; i < 4; i++) px(ctx, (r() * 15) | 0, (r() * 15) | 0, '#b9d4f0');
      for (let i = 0; i < 3; i++) px(ctx, (r() * 15) | 0, (r() * 15) | 0, '#ffffff', 2, 1);
    },
    snowSide(ctx, r) {   // grey rock under a lumpy cap of snow
      P.stone(ctx, r);
      for (let x = 0; x < 16; x++) {
        const d = 3 + (r() < 0.5 ? 1 : 0) + (r() < 0.25 ? 2 : 0);
        for (let y = 0; y < d; y++) px(ctx, x, y, y === d - 1 ? '#c9dbee' : (r() < 0.15 ? '#e4eefa' : '#f6faff'));
      }
    },
    blossom(ctx, r) {   // pink blossom leaves with white flowers
      speckle(ctx, r, '#f6a6c1', [[0.2, '#ea8db0'], [0.16, '#ffc4d8'], [0.06, '#d9729a'], [0.05, '#ffe2ec']]);
      for (let i = 0; i < 5; i++) { const x = (r() * 13 + 1) | 0, y = (r() * 13 + 1) | 0; px(ctx, x - 1, y, '#fff4f8', 3, 1); px(ctx, x, y - 1, '#fff4f8', 1, 3); px(ctx, x, y, '#ffd34d'); }
    },
    ink(ctx, r) {   // a purple ink puddle on sand, glossy
      P.sand(ctx, r);
      const blob = ['....XXXXX.......', '..XXXXXXXXXX....', '.XXXXXXXXXXXXX..', 'XXXXXXXXXXXXXXX.', 'XXXXXXXXXXXXXXXX', 'XXXXXXXXXXXXXXXX',
        '.XXXXXXXXXXXXXXX', '.XXXXXXXXXXXXXX.', '..XXXXXXXXXXXXX.', '...XXXXXXXXXXX..', '..XXXXXXXXXXX...', '.XXXXXXXXXXX....', '..XXXXXXXXX.....', '....XXXXX.......'];
      blob.forEach((row, y) => [...row].forEach((ch, x) => { if (ch === 'X') px(ctx, x, y + 1, r() < 0.12 ? '#7a58c0' : '#8d68d4'); }));
      px(ctx, 4, 4, '#c9b4f5', 3, 1); px(ctx, 3, 5, '#c9b4f5', 1, 2); px(ctx, 10, 9, '#b39ae8', 2, 1);
    },
    orangeRock(ctx, r) {   // warm canyon rock in soft layers
      for (let y = 0; y < 16; y++) {
        const base = ['#e9964a', '#df8a40', '#f0a65e', '#d47c38'][(y >> 2) % 4];
        for (let x = 0; x < 16; x++) px(ctx, x, y, r() < 0.14 ? '#c46e30' : r() < 0.08 ? '#f7bd80' : base);
      }
      for (let k = 0; k < 2; k++) { const y = (r() * 14 + 1) | 0; px(ctx, 0, y, '#b8642a', 16, 1); }
    },
    glow(ctx, r) {   // a warm glowing stone with a bright heart
      speckle(ctx, r, '#ffd45a', [[0.14, '#ffc23a'], [0.12, '#ffe48a']]);
      px(ctx, 0, 0, '#e0a020', 16, 1); px(ctx, 0, 15, '#e0a020', 16, 1); px(ctx, 0, 0, '#e0a020', 1, 16); px(ctx, 15, 0, '#e0a020', 1, 16);
      px(ctx, 5, 5, '#fff3c0', 6, 6); px(ctx, 6, 6, '#ffffff', 4, 4);
    },
    waterfall(ctx, r) {   // falling water: bright streaks
      for (let x = 0; x < 16; x++) {
        const base = ['#5cc8ec', '#7fd8f4', '#4ab8e0', '#94e2f8'][(x + ((r() * 2) | 0)) % 4];
        for (let y = 0; y < 16; y++) px(ctx, x, y, r() < 0.12 ? '#e8fbff' : base);
      }
      for (let k = 0; k < 4; k++) { const x = (r() * 15) | 0, y = (r() * 10) | 0; px(ctx, x, y, '#ffffff', 1, 5); }
    },
    cog(ctx, r) {   // dark iron with a bolt and rivets
      speckle(ctx, r, '#5d5f6b', [[0.14, '#4c4e59'], [0.12, '#6e7180']]);
      px(ctx, 0, 0, '#878a99', 16, 1); px(ctx, 0, 0, '#878a99', 1, 16); px(ctx, 0, 15, '#383a44', 16, 1); px(ctx, 15, 0, '#383a44', 1, 16);
      px(ctx, 5, 5, '#e9964a', 6, 6); px(ctx, 6, 6, '#3a3c46', 4, 4); px(ctx, 7, 7, '#f0a65e', 2, 2);
      for (const [x, y] of [[2, 2], [13, 2], [2, 13], [13, 13]]) px(ctx, x, y, '#b8bccb');
    },
    banPink: banner('#f6a6c1', '#ffc4d8', '#d9729a'),
    banOrange: banner('#e9964a', '#f7bd80', '#c46e30'),
    banBlue: banner('#8fd3f4', '#c4ecfb', '#5aa9d4'),
    banPurple: banner('#9b7bd8', '#c2a9f0', '#7458b8'),
    banGold: banner('#ffd45a', '#ffe9a0', '#d9a21e'),
  };
}
