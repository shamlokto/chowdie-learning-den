/* Den Island Deep Mine: block textures, painted 16 x 16 in code (our own look). blocks.js merges these into its painters.
   deepPainters({ px, speckle, P }) -> { name(ctx, r) }; P is blocks.js's own painters (for a base rock). Pixels left
   unpainted stay see-through (the table, chair, lamp, fence and flower pot use that; deepvox.js TEX_OPTS). */
export function deepPainters({ px, speckle, P }) {
  const rim = (ctx, light, dark) => { px(ctx, 0, 0, light, 16, 1); px(ctx, 0, 0, light, 1, 16); px(ctx, 0, 15, dark, 16, 1); px(ctx, 15, 0, dark, 1, 16); };
  /* clusters of flecks on a base rock */
  const ore = (base, cols, n = 4) => (ctx, r) => {
    P[base](ctx, r);
    for (let k = 0; k < n; k++) {
      const x = (r() * 11 + 2) | 0, y = (r() * 11 + 2) | 0;
      px(ctx, x, y, cols[0], 3, 2); px(ctx, x + 1, y - 1, cols[1], 2, 1); px(ctx, x, y + 2, cols[2], 2, 1); px(ctx, x - 1, y + 1, cols[0]); px(ctx, x + 1, y, cols[1]);
    }
  };
  /* a heap of round lumps */
  const pile = (base, hi, lo, bg) => (ctx, r) => {
    speckle(ctx, r, bg, [[0.12, lo]]);
    for (let k = 0; k < 9; k++) {
      const x = (k % 3) * 5 + ((r() * 2) | 0), y = Math.floor(k / 3) * 5 + ((r() * 2) | 0);
      px(ctx, x + 1, y, base, 3, 4); px(ctx, x, y + 1, base, 5, 2); px(ctx, x + 1, y + 1, hi, 1, 1); px(ctx, x + 1, y + 4, lo, 3, 1);
    }
  };
  /* stacked bars, a bright top edge on each */
  const bars = (base, hi, lo) => (ctx, r) => {
    px(ctx, 0, 0, lo, 16, 16);
    for (let row = 0; row < 3; row++) for (let c = 0; c < 2; c++) {
      const x = c * 8 + (row % 2 ? 2 : 0) - (row % 2 ? 4 : 0), y = row * 5 + 1;
      px(ctx, Math.max(0, x), y, base, 8 - (x < 0 ? -x : 0) - 1, 4); px(ctx, Math.max(0, x), y, hi, 7, 1); px(ctx, Math.max(0, x) + 1, y + 1, hi, 1, 1);
    }
    for (let i = 0; i < 3; i++) px(ctx, (r() * 14) | 0, (r() * 14) | 0, hi);
  };
  const gem = (base, hi, lo, glint) => (ctx, r) => {
    speckle(ctx, r, base, [[0.14, lo], [0.12, hi]]);
    for (let i = 0; i < 8; i++) { px(ctx, 7 - i, i + 4, lo); px(ctx, 8 + i, i + 4, lo); px(ctx, 7 - i, 4 - (i >> 1), hi); px(ctx, 8 + i, 4 - (i >> 1), hi); }
    rim(ctx, hi, lo); px(ctx, 6, 5, glint, 2, 2); px(ctx, 10, 9, glint);
  };
  const T = {
    glowRock(ctx, r) {   // teal-grey with tiny blue sparkles
      speckle(ctx, r, '#3f5a63', [[0.18, '#344b53'], [0.12, '#4d6b75'], [0.04, '#5d7f8a']]);
      for (let k = 0; k < 6; k++) { const x = (r() * 15) | 0, y = (r() * 15) | 0; px(ctx, x, y, '#9fe6ff'); }
    },
    coreRock(ctx, r) {   // deep red-brown with warm seams
      speckle(ctx, r, '#5a3a3a', [[0.18, '#4a2f30'], [0.12, '#6b4646'], [0.04, '#7c5252']]);
      for (let k = 0; k < 3; k++) { let x = (r() * 12 + 2) | 0, y = (r() * 6) | 0; for (let i = 0; i < 7; i++) { px(ctx, x, y, '#c86a3a'); y++; x += r() < 0.5 ? 1 : -1; x = Math.max(0, Math.min(15, x)); } }
    },
    copperOre: ore('mineRock', ['#d9783a', '#f3a56a', '#a8522a']),
    silverOre: ore('toughRock', ['#d6dde6', '#ffffff', '#9aa6b4']),
    goldOre: ore('deepRock', ['#f2c230', '#fff08a', '#c98f12'], 4),
    crystalOre(ctx, r) {   // glow rock with pale blue star crystals poking out
      T.glowRock(ctx, r);
      for (let k = 0; k < 3; k++) { const x = (r() * 10 + 3) | 0, y = (r() * 10 + 3) | 0; px(ctx, x, y - 2, '#e8fbff', 1, 5); px(ctx, x - 2, y, '#e8fbff', 5, 1); px(ctx, x, y, '#7fd8ff'); }
    },
    opalOre(ctx, r) {   // core rock with rainbow drops
      T.coreRock(ctx, r);
      const cols = ['#ff9ad8', '#9ad8ff', '#b8ffb0', '#fff59a'];
      for (let k = 0; k < 4; k++) { const x = (r() * 11 + 2) | 0, y = (r() * 11 + 2) | 0; px(ctx, x, y, cols[k], 2, 2); px(ctx, x, y, '#ffffff'); }
    },
    fossilRock(ctx, r) {   // a curled shell pressed into pale rock
      speckle(ctx, r, '#b9ab94', [[0.16, '#a89a82'], [0.12, '#c8bba6']]);
      const pts = [[8, 8], [9, 8], [9, 9], [8, 10], [7, 10], [6, 9], [6, 8], [6, 7], [7, 6], [9, 5], [10, 6], [11, 7], [11, 9], [11, 11], [9, 12], [7, 12], [5, 11], [4, 9], [4, 7], [5, 5], [7, 4], [10, 3], [12, 4]];
      for (const [x, y] of pts) { px(ctx, x, y, '#6f6252'); px(ctx, x + 1, y, '#e4dccd'); }
    },
    chestRock(ctx, r) {   // a little wooden chest with a gold clasp, set in rock
      P.mineRock(ctx, r);
      px(ctx, 2, 4, '#8e5a2c', 12, 10); px(ctx, 3, 5, '#c98a4b', 10, 3); px(ctx, 3, 9, '#b9773c', 10, 4);
      px(ctx, 2, 8, '#5a381c', 12, 1); px(ctx, 7, 7, '#ffd84a', 2, 3); px(ctx, 7, 8, '#a8650e', 2, 1); px(ctx, 3, 5, '#e2a868', 10, 1);
    },
    tabletRock(ctx, r) {   // a smooth slab with carved lines
      speckle(ctx, r, '#9aa0a8', [[0.12, '#8a9098'], [0.1, '#aab0b8']]);
      px(ctx, 2, 1, '#c9ced6', 12, 14); px(ctx, 2, 1, '#e4e8ee', 12, 1); px(ctx, 13, 1, '#7d838c', 1, 14);
      for (const y of [4, 7, 10, 13]) for (let x = 4; x < 12; x++) if (r() < 0.75) px(ctx, x, y, '#5b6170');
    },
    liftShaft(ctx, r) {   // plank wall with an iron rail
      P.planks(ctx, r);
      px(ctx, 6, 0, '#4b505c', 4, 16); px(ctx, 7, 0, '#9aa2b2', 1, 16);
      for (let y = 1; y < 16; y += 5) px(ctx, 5, y, '#2f3240', 6, 1);
    },
    forgeFront(ctx, r) {   // brick with a glowing mouth
      P.brick(ctx, r);
      px(ctx, 3, 6, '#2a1a12', 10, 8); px(ctx, 4, 8, '#ff7a20', 8, 6); px(ctx, 5, 9, '#ffc34a', 6, 4); px(ctx, 7, 10, '#fff2a0', 2, 2);
      px(ctx, 3, 5, '#5a3a2a', 10, 1);
    },
    forgeTop(ctx, r) { P.brick(ctx, r); px(ctx, 4, 4, '#2a1a12', 8, 8); px(ctx, 5, 5, '#ff7a20', 6, 6); px(ctx, 7, 7, '#ffd45a', 2, 2); },
    benchTop(ctx, r) {   // a plank top with a hammer and a saw on it
      P.planks(ctx, r);
      for (let i = 0; i < 7; i++) px(ctx, 3 + i, 11 - i, '#7a4a22', 2, 1);
      px(ctx, 8, 2, '#8f98ab', 5, 3); px(ctx, 8, 2, '#d6dde6', 5, 1);
      px(ctx, 2, 13, '#c9ced6', 9, 2); for (let x = 2; x < 11; x += 2) px(ctx, x, 15, '#8f98ab'); px(ctx, 11, 13, '#8e5a2c', 3, 2);
    },
    benchSide(ctx, r) { P.planks(ctx, r); px(ctx, 0, 0, '#6b4423', 16, 2); px(ctx, 1, 2, '#5a381c', 2, 14); px(ctx, 13, 2, '#5a381c', 2, 14); px(ctx, 3, 8, '#8f98ab', 3, 3); },
    copperPile: pile('#d9783a', '#ffc08a', '#8e4a22', '#6b4423'),
    silverPile: pile('#c9d2de', '#ffffff', '#7d8898', '#4b505c'),
    goldPile: pile('#f2c230', '#fff6b0', '#b07a10', '#6b4a1a'),
    crystalBlock: gem('#9fe0ff', '#e8fbff', '#3fa8e0', '#ffffff'),
    opalBlock(ctx, r) {
      const cols = ['#ffb0e0', '#b0e0ff', '#c8ffc0', '#fff3a8'];
      for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) px(ctx, x, y, cols[(((x + y * 2) >> 2) + ((r() * 1.3) | 0)) % 4]);
      rim(ctx, '#ffffff', '#c890c8'); px(ctx, 5, 5, '#ffffff', 2, 2);
    },
    fossilBlock(ctx, r) { T.fossilRock(ctx, r); rim(ctx, '#e4dccd', '#8a7c66'); },
    copperBar: bars('#d9783a', '#ffc08a', '#7a3e1c'),
    silverBar: bars('#c9d2de', '#ffffff', '#5b6170'),
    goldBar: bars('#f2c230', '#fff6b0', '#8e6410'),
    doorSide(ctx, r) {   // a plank door in a frame with a round knob
      P.planks(ctx, r);
      px(ctx, 0, 0, '#5a381c', 16, 1); px(ctx, 0, 0, '#5a381c', 1, 16); px(ctx, 15, 0, '#5a381c', 1, 16);
      px(ctx, 2, 2, '#b07a40', 12, 5); px(ctx, 2, 9, '#b07a40', 12, 6); px(ctx, 2, 2, '#d8a368', 12, 1); px(ctx, 2, 9, '#d8a368', 12, 1);
      px(ctx, 11, 7, '#ffd84a', 2, 2); px(ctx, 12, 7, '#a8650e');
    },
    porthole(ctx, r) {   // a round window in a stone wall
      P.cutStone(ctx, r);
      const rows = ['....XXXX....', '..XXXXXXXX..', '.XXXXXXXXXX.', '.XXXXXXXXXX.', 'XXXXXXXXXXXX', 'XXXXXXXXXXXX', 'XXXXXXXXXXXX', 'XXXXXXXXXXXX', '.XXXXXXXXXX.', '.XXXXXXXXXX.', '..XXXXXXXX..', '....XXXX....'];
      rows.forEach((row, y) => [...row].forEach((ch, x) => { if (ch === 'X') px(ctx, 2 + x, 2 + y, '#d9a21e'); }));
      rows.forEach((row, y) => [...row].forEach((ch, x) => { if (ch === 'X' && x > 0 && x < 11 && y > 0 && y < 11 && row[x - 1] === 'X' && row[x + 1] === 'X' && rows[y - 1][x] === 'X' && rows[y + 1][x] === 'X') px(ctx, 2 + x, 2 + y, '#9fdcf0'); }));
      px(ctx, 5, 5, '#e8fbff', 2, 1); px(ctx, 5, 6, '#e8fbff', 1, 1);
    },
    bedTop(ctx, r) {   // a patchwork quilt with a white pillow at the head
      const cols = ['#ff8fa8', '#ffd84a', '#7fd0ff', '#9be268'];
      for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) px(ctx, x, y, cols[((x >> 2) + (y >> 2)) % 4]);
      px(ctx, 1, 1, '#ffffff', 14, 4); px(ctx, 1, 4, '#d8dde6', 14, 1);
      for (let y = 6; y < 16; y += 4) px(ctx, 0, y, '#ffffff', 16, 1);
    },
    bedSide(ctx, r) {   // the quilt hangs over a wooden frame
      P.planks(ctx, r);
      const cols = ['#ff8fa8', '#ffd84a', '#7fd0ff', '#9be268'];
      for (let y = 0; y < 9; y++) for (let x = 0; x < 16; x++) px(ctx, x, y, cols[((x >> 2) + (y >> 2)) % 4]);
      px(ctx, 0, 0, '#ffffff', 4, 4); px(ctx, 0, 9, '#5a381c', 16, 1); px(ctx, 0, 13, '#5a381c', 2, 3); px(ctx, 14, 13, '#5a381c', 2, 3);
    },
    tableTop(ctx, r) { P.planks(ctx, r); rim(ctx, '#d8a368', '#6b4423'); },
    tableSide(ctx, r) {   // a thick top and two legs; the rest is open
      px(ctx, 0, 0, '#c98a4b', 16, 3); px(ctx, 0, 0, '#e2a868', 16, 1); px(ctx, 0, 3, '#8e5a2c', 16, 1);
      px(ctx, 1, 4, '#8e5a2c', 2, 12); px(ctx, 13, 4, '#8e5a2c', 2, 12); px(ctx, 1, 4, '#b07a40', 1, 12); px(ctx, 13, 4, '#b07a40', 1, 12);
    },
    chairTop(ctx, r) { px(ctx, 1, 1, '#c98a4b', 14, 14); px(ctx, 1, 1, '#8e5a2c', 14, 3); px(ctx, 3, 6, '#ff8fa8', 10, 8); },
    chairSide(ctx, r) {   // a back rest, a seat and legs
      px(ctx, 1, 0, '#8e5a2c', 2, 16); px(ctx, 1, 0, '#b07a40', 1, 16); px(ctx, 3, 2, '#c98a4b', 2, 2); px(ctx, 3, 5, '#c98a4b', 2, 2);
      px(ctx, 1, 8, '#c98a4b', 14, 2); px(ctx, 1, 8, '#e2a868', 14, 1); px(ctx, 3, 7, '#ff8fa8', 11, 1);
      px(ctx, 13, 10, '#8e5a2c', 2, 6);
    },
    lampTop(ctx, r) { px(ctx, 4, 4, '#ffd45a', 8, 8); px(ctx, 6, 6, '#fff6c8', 4, 4); },
    lampSide(ctx, r) {   // a glowing shade on a thin post with a round foot
      px(ctx, 3, 1, '#ffb040', 10, 7); px(ctx, 4, 2, '#ffd45a', 8, 5); px(ctx, 6, 3, '#fff6c8', 4, 3); px(ctx, 2, 7, '#e8641a', 12, 1);
      px(ctx, 7, 8, '#5a381c', 2, 6); px(ctx, 4, 14, '#5a381c', 8, 2); px(ctx, 4, 14, '#8e5a2c', 8, 1);
    },
    fenceTop(ctx, r) { px(ctx, 6, 6, '#c98a4b', 4, 4); px(ctx, 6, 6, '#e2a868', 4, 1); },
    fenceSide(ctx, r) {   // a post and two rails
      px(ctx, 6, 0, '#b07a40', 4, 16); px(ctx, 6, 0, '#e2a868', 1, 16); px(ctx, 9, 0, '#8e5a2c', 1, 16);
      for (const y of [3, 10]) { px(ctx, 0, y, '#c98a4b', 16, 2); px(ctx, 0, y, '#e2a868', 16, 1); }
    },
    bookshelf(ctx, r) {   // two shelves of coloured books
      P.planks(ctx, r);
      const cols = ['#e6494f', '#3f7fe0', '#47a33a', '#ffcf3a', '#8e5ad8', '#ff8a3d'];
      for (const y0 of [1, 9]) {
        px(ctx, 1, y0, '#3b2414', 14, 6);
        let x = 1; while (x < 15) { const w = 1 + ((r() * 2) | 0), h = 4 + ((r() * 2.2) | 0); px(ctx, x, y0 + 6 - h, cols[(r() * cols.length) | 0], Math.min(w, 15 - x), h); x += w + (r() < 0.2 ? 1 : 0); }
        px(ctx, 0, y0 + 6, '#6b4423', 16, 1);
      }
    },
    potTop(ctx, r) { px(ctx, 3, 3, '#c86a3a', 10, 10); px(ctx, 4, 4, '#5a3a20', 8, 8); px(ctx, 6, 6, '#47a33a', 4, 4); px(ctx, 7, 5, '#ff5468', 2, 2); },
    potSide(ctx, r) {   // a clay pot with a little flowering plant
      px(ctx, 4, 9, '#c86a3a', 8, 7); px(ctx, 3, 9, '#e08a50', 10, 2); px(ctx, 5, 12, '#a8522a', 6, 1);
      px(ctx, 7, 3, '#3f8f30', 2, 6); px(ctx, 5, 5, '#5cb444', 2, 2); px(ctx, 9, 4, '#5cb444', 2, 2);
      px(ctx, 6, 0, '#ff5468', 4, 3); px(ctx, 7, 1, '#ffe35a', 2, 1);
    },
    toyTop(ctx, r) { px(ctx, 0, 0, '#3f7fe0', 16, 16); rim(ctx, '#78aaf5', '#2a58a8'); px(ctx, 6, 6, '#ffd84a', 4, 4); px(ctx, 7, 5, '#ffd84a', 2, 6); px(ctx, 5, 7, '#ffd84a', 6, 2); },
    toySide(ctx, r) {   // a blue box with a gold band and a teddy peeking out
      px(ctx, 0, 0, '#3f7fe0', 16, 16); px(ctx, 0, 0, '#2a58a8', 16, 3); px(ctx, 0, 7, '#ffd84a', 16, 2); rim(ctx, '#78aaf5', '#2a58a8');
      px(ctx, 6, 10, '#c98a4b', 4, 4); px(ctx, 5, 10, '#c98a4b', 1, 1); px(ctx, 10, 10, '#c98a4b', 1, 1); px(ctx, 7, 12, '#3b2414', 1, 1); px(ctx, 9, 12, '#3b2414', 1, 1);
    },
    clockFace(ctx, r) {   // a round face with two hands
      P.planks(ctx, r);
      const rows = ['...XXXX...', '.XXXXXXXX.', '.XXXXXXXX.', 'XXXXXXXXXX', 'XXXXXXXXXX', 'XXXXXXXXXX', 'XXXXXXXXXX', '.XXXXXXXX.', '.XXXXXXXX.', '...XXXX...'];
      rows.forEach((row, y) => [...row].forEach((ch, x) => { if (ch === 'X') px(ctx, 3 + x, 3 + y, '#fff6e6'); }));
      px(ctx, 3, 7, '#d9a21e', 1, 2); px(ctx, 12, 7, '#d9a21e', 1, 2); px(ctx, 7, 3, '#d9a21e', 2, 1); px(ctx, 7, 12, '#d9a21e', 2, 1);
      px(ctx, 8, 5, '#3b2414', 1, 4); px(ctx, 8, 8, '#3b2414', 3, 1); px(ctx, 8, 8, '#e6494f');
    },
    cushionTop(ctx, r) { px(ctx, 0, 0, '#8e5ad8', 16, 16); px(ctx, 2, 2, '#b08af0', 12, 12); px(ctx, 7, 7, '#ffd84a', 2, 2); rim(ctx, '#c8a8ff', '#6a3ab0'); },
    cushionSide(ctx, r) { px(ctx, 0, 0, '#8e5ad8', 16, 16); px(ctx, 0, 0, '#b08af0', 16, 3); px(ctx, 0, 13, '#6a3ab0', 16, 3); for (let x = 1; x < 16; x += 3) px(ctx, x, 8, '#ffd84a'); },
  };
  return T;
}
