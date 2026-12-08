/* Test-only stand-in for js/layout.js (Task 3 creates the real one). Values are the brief's first values; GATE.cells and
   REPAIRS positions are placeholders because the brief leaves them to the builder. sites.test.mjs uses this ONLY while
   js/layout.js is missing from the tree. */
export const BRIDGE = { cells: [[24, 5, 44], [25, 5, 44], [24, 5, 45], [25, 5, 45], [24, 5, 46], [25, 5, 46]], type: 'plank' };
export const GATE = { cells: [[11, 7, 76], [12, 7, 76], [13, 7, 76], [11, 8, 76], [12, 8, 76], [13, 8, 76]], stone: 10 };
export const CHEST = { x: 12.5, z: 80.5 };
export const REPAIRS = {
  mango: [[30, 7, 60, 'stone'], [31, 7, 60, 'stone'], [32, 7, 60, 'stone'], [31, 8, 60, 'plank']],
  toffee: [[40, 7, 64, 'stone'], [41, 7, 64, 'stone'], [42, 7, 64, 'stone'], [41, 8, 64, 'plank']],
};
