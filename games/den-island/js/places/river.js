// Den Island place 3: the River. The bridge over the river has a gap. A board on the bank shows the gap (a ruler to read, planks to
// add, a length to change). The child walks Chowdie onto planks in a pile (stop on one to pick it up, stop on it again to put it
// back, or tap it), then onto the bell at the bridge head. A right answer lays the bridge, and walking across it ends the gap:
// the next gap is on the far bank. No timer.
// The question sets are BridgeQ rivers 1-5 (games/bridge-builder/questions.js, P1) and P3LengthQ (js/gen/p3-length.js, P3); the P1
// pictures and words here are our own (BridgeQ's hint pictures show the answer). Pure helpers are exported for the node tests;
// createRiver(ctx) needs the browser.
import { award, markPassed, rewardFor, stageResult } from '../state.js';
import { answerOnce } from './robot-path.js';
import { padNew, padPress, padEnter, padText, dwellStep, DWELL, TOUCH_R } from './hawker.js';

const globalOf = name => (typeof globalThis !== 'undefined' ? globalThis[name] : undefined);

/* ---------- geometry: the bridge in the world (world.js: bridge {x: 33, z: 15}; the gap is the two cells z 15 and 16, x 32 to 34) ---------- */
export const GAP = { x: 33.5, z: 16, cellX: [32, 34], cellZ: [15, 16], y: 5 };
/* How far each row of things is from the middle of the gap, on the child's own bank. side -1 is the north bank, +1 the south. */
export const ROWS = { bell: 1.4, board: 3.0, plank: [4.45, 5.5] };
export const PLANK = { w: 1.35, d: 0.95, h: 0.3, dx: 1.55 };
export const CUBE = { s: 0.82, dx: 1.1 };
export const BOARD = { w: 5.8, d: 1.45 };
const FLOOR = 6;
/* the stage camera: from the south, looking north, so text reads left to right whichever bank the pile is on */
export const riverCamera = (w, h, side = -1) => ({ yaw: 0, pitch: w >= h ? 1.2 : 1.24, dist: w >= h ? 13.2 : 14.6, focus: riverFocus(side, w >= h) });
export const riverFocus = (side, wide = true) => ({ x: GAP.x, z: GAP.z + side * (wide ? 1.7 : 1.9) });
export const playerSide = z => (z < GAP.z ? -1 : 1);
/* walking across ends the gap: the player is on the far bank, in line with the bridge */
export const crossed = (side, x, z) => Math.abs(x - GAP.x) < 2 && (side < 0 ? z >= GAP.z + 2.1 : z <= GAP.z - 2.1);

/* ---------- pure: the P1 questions (BridgeQ) ---------- */
const p1Key = q => q.prompt + JSON.stringify(q.params);
/* A river's six gaps. Length at P1 is in cm only (docs/curriculum/sources.md), so the paper clips, blocks and pencils gaps of river 4
   are swapped for ruler gaps, and "units" is read as cm everywhere. */
export function p1Round(river, rng) {
  const B = globalOf('BridgeQ');
  let last = null;
  return B.round(river, rng).map(q => {
    let x = q, guard = 0;
    while ((x.kind === 'measure_units' || p1Key(x) === last) && guard++ < 60) x = B.make(x.kind === 'measure_units' ? 'measure_cm' : x.kind, river, rng);
    last = p1Key(x);
    return { ...x, prompt: x.prompt.replace(/\bunits\b/g, 'cm'), stage: river, p1: true };
  });
}

/* ---------- pure: the child's answer and what to do with it ---------- */
const sum = list => list.reduce((a, b) => a + b, 0);
const worker = q => (q.p1 ? globalOf('BridgeQ') : globalOf('P3LengthQ'));
export const isTray = q => q.input === 'tray';
export function responseOk(q, r) { return worker(q).check(q, r); }
/* the value of each plank the child picked (positions in the pile) */
export const pickedValues = (q, r) => (Array.isArray(r) ? r.filter(i => Number.isInteger(i) && q.params.tray && i >= 0 && i < q.params.tray.length).map(i => q.params.tray[i]) : []);
export const trayLabel = (q, i) => (q.p1 ? String(q.params.tray[i]) : globalOf('P3LengthQ').label(q.params.tray[i], q.form));
export const listText = list => (list.length < 2 ? list.join('') : `${list.slice(0, -1).join(', ')} and ${list[list.length - 1]}`);

/* the response as the words "Not ...": planks by length, a typed number, ten-planks and one-planks */
export function responseText(q, r) {
  if (isTray(q)) return listText(r.map(i => trayLabel(q, i)));
  if (q.input === 'tens') return `${r.tens} ten-plank${r.tens === 1 ? '' : 's'} and ${r.ones} one-plank${r.ones === 1 ? '' : 's'}`;
  return String(r);
}
export function answerText(q) {
  if (q.p1) return globalOf('BridgeQ').answerText(q);
  return globalOf('P3LengthQ').answerText(q);
}
/* the right and a wrong response (test hooks and the node tests) */
export function rightResponse(q) {
  if (isTray(q)) return q.p1 ? globalOf('BridgeQ').working(q.params.tray, q.need, q.params.gap)[0] : globalOf('P3LengthQ').working(q)[0];
  return q.input === 'tens' ? { tens: q.answer.tens, ones: q.answer.ones } : q.answer;
}
export function wrongResponse(q) {
  if (isTray(q)) {
    const n = q.params.tray.length, all = [];
    const walk = (from, acc) => { if (acc.length === q.need) { all.push(acc.slice()); return; } for (let i = from; i < n; i++) { acc.push(i); walk(i + 1, acc); acc.pop(); } };
    walk(0, []);
    return all.find(s => !responseOk(q, s));
  }
  if (q.input === 'tens') return { tens: 0, ones: 1 };
  return q.answer + 1;
}
/* the blocks a child would stop on to give a response, ending with the bell */
export function keysFor(q, r) {
  if (isTray(q)) return [...r.map(i => 'p' + i), 'bell'];
  if (q.input === 'tens') return [...Array(r.tens).fill('t'), ...Array(r.ones).fill('o'), 'bell'];
  return [...String(r).split(''), 'bell'];
}

/* ---------- pure: P1 hints (BridgeQ's own pictures show the answer, so these are ours) ----------
   Rules: never the right planks or a total that is the answer; at most one "=" a line; a "?" result where a sum is shown;
   the only thing said about the child's planks is whether they are longer or shorter than the gap (true by construction). */
export function p1Hint(q, r) {
  const B = globalOf('BridgeQ'), p = q.params;
  const steps = lines => ({ type: 'steps', steps: lines });
  const vs = total => (total > p.gap ? 'longer' : 'shorter');
  switch (q.kind) {
    case 'bond': {
      const picks = pickedValues(q, r);
      const lead = picks.length === q.need ? `Those two planks are ${vs(sum(picks))} than the gap.` : 'Pick two planks that fill the gap.';
      return { key: q.hint, picture: p.gap <= 10 ? { type: 'tenframe', whole: p.gap, a: 0, b: p.gap } : { type: 'jumpline', max: 20, jumps: [p.gap, 0] },
        lines: [lead, 'Look at the gap. Which two planks together make it?'] };
    }
    case 'fill_three': {
      const picks = pickedValues(q, r);
      const lead = picks.length === q.need ? `Those three planks are ${vs(sum(picks))} than the gap.` : 'Pick three planks that fill the gap.';
      return { key: q.hint, picture: { type: 'jumpline', max: 20, jumps: [p.gap, 0] }, lines: [lead, 'Add two planks first. Then add the third one.'] };
    }
    case 'add_three': {
      const pl = p.planks, ix = [[0, 1], [0, 2], [1, 2]];
      const ten = ix.find(([i, j]) => pl[i] + pl[j] === 10);
      const join = ten || ix.slice().sort((x, y) => (pl[y[0]] + pl[y[1]]) - (pl[x[0]] + pl[x[1]]))[0];
      const rest = [0, 1, 2].find(k => !join.includes(k));
      return { key: q.hint, picture: steps([`${pl[join[0]]} + ${pl[join[1]]} = ?`, `? + ${pl[rest]} = ?`]),
        lines: ['Add two planks first. Then add the last one to your answer.'] };
    }
    case 'equal_planks': return { key: q.hint, picture: { type: 'runsum', each: p.each, count: p.planks },
      lines: ['The planks are all the same length. Count on by the same number each time.'] };
    case 'measure_cm': {
      const n = p.ruler_end_cm - p.ruler_start_cm;
      return { key: q.hint, picture: { type: 'ruler', start: p.ruler_start_cm, end: p.ruler_end_cm, numbered: Math.min(3, n - 1) },
        lines: ['Find where the gap starts. Then count the cm, one at a time, to where it ends.'] };
    }
    case 'tens_ones_read': return { key: q.hint, picture: { type: 'tensones', tens: p.tens, ones: p.ones },
      lines: ['Count the long planks in tens. Then count on the little planks.'] };
    default: {   // tens_ones_fill: the child's own planks, counted
      const t = r && Number.isInteger(r.tens) ? r.tens : 0, o = r && Number.isInteger(r.ones) ? r.ones : 0;
      return { key: q.hint, picture: { type: 'tensones', tens: t, ones: o },
        lines: [`Your planks are ${vs(10 * t + o)} than the gap.`, 'Count your ten-planks in tens. Then count on the one-planks.'] };
    }
  }
}
/* both levels: {key, picture, lines} for a wrong response */
export const hintFor = (q, r) => (q.p1 ? p1Hint(q, r) : globalOf('P3LengthQ').hint(q, r));

/* ---------- pure: the layout of the planks, number blocks and the bell on the child's bank ---------- */
const PAD_ROWS = [['1', '2', '3', '4', '5', '6'], ['7', '8', '9', '0', 'back']];
const spread = (n, step) => Array.from({ length: n }, (_, i) => (i - (n - 1) / 2) * step);
const zAt = (side, d) => GAP.z + side * d;
/* [{key, kind: 'plank' | 'cube' | 'bell', x, z}] for a question, on bank side -1 (north) or +1 (south) */
export function layoutFor(q, side) {
  const out = [], plank = (key, u, row) => out.push({ key, kind: 'plank', x: +(GAP.x + u).toFixed(3), z: +zAt(side, ROWS.plank[row]).toFixed(3) });
  const cube = (key, u, row) => out.push({ key, kind: 'cube', x: +(GAP.x + u).toFixed(3), z: +zAt(side, ROWS.plank[row]).toFixed(3) });
  if (isTray(q)) {
    const n = q.params.tray.length, first = Math.ceil(n / 2);
    spread(first, PLANK.dx).forEach((u, i) => plank('p' + i, u, 0));
    spread(n - first, PLANK.dx).forEach((u, i) => plank('p' + (first + i), u, 1));
  } else if (q.input === 'tens') {
    plank('t', -1.7, 0); plank('o', 0, 0); cube('back', 1.7, 0);
  } else {
    PAD_ROWS.forEach((row, r) => spread(row.length, CUBE.dx).forEach((u, i) => cube(row[i], u, r)));
  }
  out.push({ key: 'bell', kind: 'bell', x: GAP.x, z: +zAt(side, ROWS.bell).toFixed(3) });
  return out;
}
/* the points that count as "on" a slot: a plank is wider than a block, so it has three */
export function candidatesFor(slots) {
  const out = [];
  for (const s of slots) {
    if (s.kind === 'plank') for (const dx of [-0.45, 0, 0.45]) out.push({ key: s.key, x: s.x + dx, z: s.z });
    else out.push({ key: s.key, x: s.x, z: s.z });
  }
  return out;
}
/* every plank is the same wood: nothing about its colour or size says which one is right. [light, dark] */
export const PLANK_FACE = ['#ecc78e', '#9a6a35'];
export const plankFace = () => PLANK_FACE;
/* the words on a plank, one or two lines: "2 m" over "35 cm", or "235 cm", or a P1 number */
export function plankLines(q, key) {
  if (key === 't') return ['10'];
  if (key === 'o') return ['1'];
  const i = +key.slice(1), text = trayLabel(q, i), m = /^(\d+ m) (\d+ cm)$/.exec(text);
  return m ? [m[1], m[2]] : [text];
}

/* ---------- the place ---------- */
const BOARD_PX = { w: 1024, h: Math.round(1024 * BOARD.d / BOARD.w) };
const FONT = '"Trebuchet MS", "Avenir Next", system-ui, sans-serif';
const FACE = { digit: ['#fff0c9', '#c98b4c'], bell: ['#ffe28a', '#c9972a'], back: ['#ffb4a2', '#c4594a'] };
const HELP = {
  tray: 'Stop on a plank to pick it up. Stop on it again to put it back. Then stop on the bell at the bridge.',
  number: 'Stop on the number blocks, then on the bell at the bridge.',
  tens: 'Stop on a ten-plank or a one-plank to add it. Then stop on the bell at the bridge.',
};
const roundRect = (g, x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };

export function createRiver(ctx) {
  const { THREE } = ctx;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const place = { id: 'river', anchor: { x: GAP.x, z: GAP.z }, center: { x: GAP.x, z: GAP.z }, radius: 7.5, touchables: [], pickables: [] };
  const voxels = ctx.world.voxels, B = ctx.world.B;

  // ---------- scene ----------
  const group = new THREE.Group(); group.visible = false; ctx.scene.add(group);
  const pileGroup = new THREE.Group(); group.add(pileGroup);
  const glow = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.68, 32), new THREE.MeshBasicMaterial({ color: 0xffe066, transparent: true, opacity: 0.8, depthWrite: false, side: THREE.DoubleSide }));
  glow.rotation.x = -Math.PI / 2; glow.visible = false; glow.renderOrder = 5; group.add(glow);
  const target = new THREE.Mesh(new THREE.RingGeometry(0.7, 0.95, 4), new THREE.MeshBasicMaterial({ color: 0xffe066, transparent: true, opacity: 0.9, depthWrite: false, side: THREE.DoubleSide }));
  target.rotation.x = -Math.PI / 2; target.visible = false; target.renderOrder = 5; group.add(target);
  const woodSide = new THREE.MeshLambertMaterial({ color: 0xc99556 });
  const tex = c => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  const canvasOf = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
  function disposeObj(root) {
    root.traverse(o => {
      if (o.geometry) o.geometry.dispose();
      for (const m of [].concat(o.material || [])) { if (m.map) m.map.dispose(); if (m !== woodSide) m.dispose(); }
    });
  }
  const fit = (g, text, size, maxW) => { let s = size; for (; s > 18; s -= 4) { g.font = `900 ${s}px ${FONT}`; if (g.measureText(text).width <= maxW) break; } return s; };
  const outlined = (g, text, x, y, size, maxW, fill = '#fff', edge = '#3b2414') => {
    const s = fit(g, text, size, maxW); g.font = `900 ${s}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineWidth = Math.max(5, s / 8); g.strokeStyle = edge; g.lineJoin = 'round'; g.strokeText(text, x, y); g.fillStyle = fill; g.fillText(text, x, y);
  };

  /* a plank's top: the same wood for every plank, with the length written on it */
  function plankMaterial(lines) {
    const [c, g] = canvasOf(256, 180), [light, dark] = PLANK_FACE;
    g.fillStyle = dark; g.fillRect(0, 0, 256, 180); g.fillStyle = light; g.fillRect(8, 8, 240, 164);
    g.strokeStyle = 'rgba(154,106,53,0.35)'; g.lineWidth = 3;
    for (const y of [38, 90, 142]) { g.beginPath(); g.moveTo(14, y); g.bezierCurveTo(80, y - 7, 170, y + 7, 242, y); g.stroke(); }
    g.fillStyle = 'rgba(255,255,255,0.4)'; g.fillRect(8, 8, 240, 5);
    if (lines.length === 1) outlined(g, lines[0], 128, 92, lines[0].length > 4 ? 64 : 104, 214);
    else { outlined(g, lines[0], 128, 56, 62, 200); outlined(g, lines[1], 128, 128, 62, 200); }
    return new THREE.MeshLambertMaterial({ map: tex(c), emissive: 0x000000, emissiveIntensity: 1 });
  }
  /* a number block, the take-back arrow or the bell */
  function cubeMaterial(key) {
    const [c, g] = canvasOf(64, 64), [light, dark] = key === 'bell' ? FACE.bell : key === 'back' ? FACE.back : FACE.digit;
    g.fillStyle = dark; g.fillRect(0, 0, 64, 64); g.fillStyle = light; g.fillRect(4, 4, 56, 56);
    g.fillStyle = 'rgba(255,255,255,0.45)'; g.fillRect(4, 4, 56, 4); g.fillRect(4, 4, 4, 56);
    if (key === 'bell') {
      g.fillStyle = '#8e5a2c'; g.beginPath(); g.moveTo(32, 10); g.bezierCurveTo(14, 12, 18, 38, 12, 46); g.lineTo(52, 46); g.bezierCurveTo(46, 38, 50, 12, 32, 10); g.fill();
      g.beginPath(); g.arc(32, 50, 5, 0, 7); g.fill();
    } else if (key === 'back') {
      g.strokeStyle = '#7a2e22'; g.lineWidth = 8; g.lineCap = 'round'; g.lineJoin = 'round';
      g.beginPath(); g.moveTo(46, 40); g.bezierCurveTo(46, 20, 22, 20, 18, 30); g.stroke();
      g.beginPath(); g.moveTo(16, 16); g.lineTo(18, 32); g.lineTo(32, 30); g.stroke();
    } else outlined(g, key, 32, 34, 40, 50);
    return new THREE.MeshLambertMaterial({ map: tex(c), emissive: 0xffffff, emissiveIntensity: 0.08 });
  }

  // ---------- the board: what the gap is, drawn on the bank ----------
  const { w: BW, h: BH } = BOARD_PX;
  const woodRect = (g, x, y, w, h, lines, size) => {
    g.fillStyle = PLANK_FACE[1]; roundRect(g, x, y, w, h, 12); g.fill(); g.fillStyle = PLANK_FACE[0]; roundRect(g, x + 5, y + 5, w - 10, h - 10, 9); g.fill();
    lines.forEach((l, i) => outlined(g, l, x + w / 2, y + h / 2 + (i - (lines.length - 1) / 2) * size * 0.95, size, w - 20));
  };
  const bracket = (g, x0, x1, y, text, size = 70) => {
    g.strokeStyle = '#8e3b1f'; g.lineWidth = 8; g.lineCap = 'round';
    g.beginPath(); g.moveTo(x0, y - 16); g.lineTo(x0, y); g.lineTo(x1, y); g.lineTo(x1, y - 16); g.stroke();
    if (text) outlined(g, text, (x0 + x1) / 2, y + 40, size, x1 - x0, '#ffd24f', '#6b2d12');
  };
  const gapBar = (g, text) => {
    outlined(g, text, BW / 2, BH * 0.38, 118, BW - 160, '#fff', '#3b2414');
    const y = BH * 0.76; g.strokeStyle = '#8e3b1f'; g.fillStyle = '#8e3b1f'; g.lineWidth = 12; g.lineCap = 'round';
    g.beginPath(); g.moveTo(110, y); g.lineTo(BW - 110, y); g.stroke();
    for (const s of [-1, 1]) { const x = s < 0 ? 80 : BW - 80; g.beginPath(); g.moveTo(x, y); g.lineTo(x - s * -36, y - 26); g.lineTo(x - s * -36, y + 26); g.closePath(); g.fill(); }
  };
  const plankRow = (g, labels, size) => {
    const n = labels.length, w = Math.min(250, (BW - 160) / n - 14), x0 = (BW - n * (w + 14) + 14) / 2;
    labels.forEach((l, i) => woodRect(g, x0 + i * (w + 14), 40, w, 100, [].concat(l), size));
    bracket(g, x0, x0 + n * (w + 14) - 14, 168, '?', 64);
  };
  function p1Ruler(g, start, end) {
    const r0 = Math.max(0, start - 1), r1 = end + 1, x0 = 70, x1 = BW - 70, u = (x1 - x0) / (r1 - r0), x = v => x0 + (v - r0) * u;
    g.fillStyle = '#7a4e22'; roundRect(g, x0 - 14, 112, x1 - x0 + 28, 108, 10); g.fill(); g.fillStyle = '#ffe9a8'; roundRect(g, x0 - 9, 117, x1 - x0 + 18, 98, 7); g.fill();
    g.fillStyle = 'rgba(255,107,94,0.38)'; g.fillRect(x(start), 117, x(end) - x(start), 98);
    g.strokeStyle = '#4a3320'; g.lineWidth = 4;
    for (let v = r0; v <= r1; v++) { g.beginPath(); g.moveTo(x(v), 117); g.lineTo(x(v), 117 + 34); g.stroke(); outlined(g, String(v), x(v), 186, 40, u - 2, '#3b2414', '#ffe9a8'); }
    g.strokeStyle = '#d9422f'; g.lineWidth = 8; g.beginPath(); g.moveTo(x(start), 70); g.lineTo(x(start), 215); g.stroke();
    g.beginPath(); g.moveTo(x(end), 90); g.lineTo(x(end), 215); g.stroke();
    bracket(g, x(start), x(end), 78, '', 0); outlined(g, '?', (x(start) + x(end)) / 2, 40, 60, 200, '#ffd24f', '#6b2d12');
  }
  function tensOnes(g, t, o) {
    const barW = 46, step = 54, onesW = 38, onesStep = 46, gap = o && t ? 70 : 0;
    const total = t * step + gap + o * onesStep, x0 = (BW - total) / 2 + 6;
    for (let i = 0; i < t; i++) {
      const x = x0 + i * step; g.fillStyle = PLANK_FACE[1]; roundRect(g, x, 28, barW, 200, 8); g.fill(); g.fillStyle = PLANK_FACE[0]; roundRect(g, x + 4, 32, barW - 8, 192, 6); g.fill();
      g.strokeStyle = PLANK_FACE[1]; g.lineWidth = 3; for (let k = 1; k < 10; k++) { g.beginPath(); g.moveTo(x + 4, 32 + k * 19.2); g.lineTo(x + barW - 4, 32 + k * 19.2); g.stroke(); }
    }
    for (let i = 0; i < o; i++) { const x = x0 + t * step + gap + i * onesStep; g.fillStyle = PLANK_FACE[1]; roundRect(g, x, 190, onesW, 38, 7); g.fill(); g.fillStyle = PLANK_FACE[0]; roundRect(g, x + 4, 194, onesW - 8, 30, 5); g.fill(); }
  }
  function p3Ruler(g, metres, cm) {
    for (let i = 0; i < metres; i++) { const x = 64 + i * 160; g.fillStyle = '#2f8fcf'; roundRect(g, x, 22, 150, 70, 10); g.fill(); g.fillStyle = '#7fd3ff'; roundRect(g, x + 5, 27, 140, 60, 7); g.fill(); outlined(g, '1 m', x + 75, 58, 46, 130); }
    const x0 = 70, x1 = BW - 94, u = (x1 - x0) / 100, x = v => x0 + v * u;
    g.fillStyle = '#7a4e22'; roundRect(g, x0 - 14, 138, x1 - x0 + 28, 88, 10); g.fill(); g.fillStyle = '#ffe9a8'; roundRect(g, x0 - 9, 143, x1 - x0 + 18, 78, 7); g.fill();
    g.strokeStyle = '#4a3320';
    for (let v = 0; v <= 100; v += 5) { g.lineWidth = v % 10 ? 3 : 5; g.beginPath(); g.moveTo(x(v), 143); g.lineTo(x(v), 143 + (v % 10 ? 22 : 36)); g.stroke(); }
    for (let v = 0; v <= 100; v += 10) outlined(g, String(v), x(v), 198, 38, 56, '#3b2414', '#ffe9a8');
    g.fillStyle = '#d9422f'; g.strokeStyle = '#d9422f'; g.lineWidth = 8; g.beginPath(); g.moveTo(x(cm), 112); g.lineTo(x(cm), 221); g.stroke();
    g.beginPath(); g.moveTo(x(cm) - 22, 100); g.lineTo(x(cm) + 22, 100); g.lineTo(x(cm), 134); g.closePath(); g.fill();
  }
  function drawBoard(q) {
    const [c, g] = canvasOf(BW, BH);
    g.fillStyle = 'rgba(80,40,10,0.28)'; roundRect(g, 14, 18, BW - 28, BH - 26, 30); g.fill();
    g.fillStyle = '#fff6e6'; g.strokeStyle = '#8e5a2c'; g.lineWidth = 10; roundRect(g, 8, 8, BW - 28, BH - 26, 30); g.fill(); g.stroke();
    const p = q.params, P3 = globalOf('P3LengthQ');
    switch (q.kind) {
      case 'bond': case 'fill_three': case 'tens_ones_fill': gapBar(g, `${p.gap} cm`); break;
      case 'add_three': plankRow(g, p.planks.map(String), 80); break;
      case 'equal_planks': plankRow(g, Array(p.planks).fill(String(p.each)), 80); break;
      case 'measure_cm': p1Ruler(g, p.ruler_start_cm, p.ruler_end_cm); break;
      case 'tens_ones_read': tensOnes(g, p.tens, p.ones); break;
      case 'read': p3Ruler(g, p.metres, p.cm); break;
      case 'to_cm': case 'to_m':
        outlined(g, '1 m = 100 cm', BW / 2, 78, 92, BW - 120, '#fff', '#3b2414');
        outlined(g, q.kind === 'to_cm' ? `${P3.label(p.gap)} = ? cm` : `${p.gap} cm = ? m ? cm`, BW / 2, 176, 86, BW - 120, '#ffd24f', '#6b2d12'); break;
      case 'join': plankRow(g, p.laid.map(v => P3.label(v).split(/(?<= m) /)), 54); break;
      case 'rest': {
        const x0 = 80, x1 = BW - 80, laid = p.laid[0], f = Math.min(0.7, Math.max(0.3, laid / p.total)), xm = x0 + (x1 - x0) * f;
        woodRect(g, x0, 96, xm - x0, 96, [P3.label(laid)], 50);
        g.setLineDash([16, 12]); g.strokeStyle = '#8e3b1f'; g.lineWidth = 7; roundRect(g, xm + 8, 100, x1 - xm - 8, 88, 12); g.stroke(); g.setLineDash([]);
        outlined(g, '?', (xm + x1) / 2, 146, 80, 120, '#ffd24f', '#6b2d12');
        outlined(g, P3.label(p.total), BW / 2, 52, 64, BW - 200, '#fff', '#3b2414'); break;
      }
      default: gapBar(g, P3.label(p.gap)); break;   // fill
    }
    return c;
  }

  // ---------- the pile ----------
  let slots3 = [], boardMesh = null;
  function clearPile() {
    for (const s of slots3) { pileGroup.remove(s.mesh); disposeObj(s.mesh); }
    slots3 = []; place.pickables = [];
    if (boardMesh) { group.remove(boardMesh); disposeObj(boardMesh); boardMesh = null; }
  }
  function buildPile(q) {
    clearPile();
    for (const s of layoutFor(q, side)) {
      let m;
      if (s.kind === 'plank') {
        const top = plankMaterial(plankLines(q, s.key));
        m = new THREE.Mesh(new THREE.BoxGeometry(PLANK.w, PLANK.h, PLANK.d), [woodSide, woodSide, top, woodSide, woodSide, woodSide]);
        m.userData.top = top;
      } else {
        const mat = cubeMaterial(s.key === 'bell' ? 'bell' : s.key), plain = cubeMaterial('x');
        m = new THREE.Mesh(new THREE.BoxGeometry(CUBE.s, CUBE.s, CUBE.s), [mat, mat, mat, plain, mat, mat]);
      }
      const h = s.kind === 'plank' ? PLANK.h : CUBE.s, y = ctx.world.groundTop(s.x, s.z) + h / 2;
      m.position.set(s.x, y, s.z); m.castShadow = true; m.scale.setScalar(0.01); m.userData.key = s.key;
      pileGroup.add(m); place.pickables.push(m);
      slots3.push({ ...s, mesh: m, base: m.position.clone(), armed: false, pop: 0, sel: false, lift: 0 });
    }
    const bm = new THREE.Mesh(new THREE.PlaneGeometry(BOARD.w, BOARD.d), new THREE.MeshBasicMaterial({ map: tex(drawBoard(q)), transparent: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
    bm.rotation.x = -Math.PI / 2; bm.position.set(GAP.x, ctx.world.groundTop(GAP.x, zAt(side, ROWS.board)) + 0.04, zAt(side, ROWS.board)); bm.renderOrder = 1;
    group.add(bm); boardMesh = bm;
  }
  const slotOf = key => slots3.find(s => s.key === key);

  // ---------- the bar at the top: the question, what the child has chosen, and a line of help ----------
  const bar = document.createElement('p');
  bar.className = 'question-bar river-bar'; bar.hidden = true; bar.setAttribute('role', 'status');
  const barQ = document.createElement('span'), barMine = document.createElement('span'), barHelp = document.createElement('span');
  barQ.className = 'bar-q'; barMine.className = 'bar-paid'; barHelp.className = 'bar-help';
  bar.append(barQ, barMine, barHelp); document.body.appendChild(bar);

  // ---------- the stage ----------
  let on = false, t = 0, speed = 1, wide = true;
  let Q = null, mode = 'p1', stage = 1, storeStage = 1, items = [], qi = 0, outcomes = [], phase = 'idle', phaseT = 0, side = -1;
  let attempts = 0, lock = 0, picks = [], order = [], tens = 0, ones = 0, pad = null, unsub = null, core = null, bridgeUp = false, lastP = null;
  const dwell = { key: null, t: 0 };
  const astate = { answered: new Set(), hintShowing: false, lock: 0 };
  let flashT = 0, flashText = '';

  const levelStages = () => (ctx.level === 'p3' ? { mode: 'p3', n: 3, base: 5 } : { mode: 'p1', n: 5, base: 0 });
  /* P1 rivers are stored as stages 1-5 and P3 as the stage shown + 5 (6-8), so the two levels never share a tick (state.js) */
  function pickStage() {
    const L = levelStages(), passed = ctx.state.save.places.river.passed;
    let n = 1; while (n < L.n && passed.includes(L.base + n)) n++;
    return { L, n };
  }
  function startStage() {
    const { L, n } = pickStage();
    mode = L.mode; stage = n; storeStage = L.base + n; core = globalOf('DenGameCore');
    if (mode === 'p1') { Q = globalOf('BridgeQ'); items = p1Round(n, ctx.rng); }
    else { Q = globalOf('P3LengthQ'); items = Q.round(n, ctx.rng); }
    outcomes = items.map(() => 'missed');
    qi = -1; flashT = 0;
    nextQuestion();
  }

  /* the bar */
  function paintHelp() { const text = flashT > 0 ? flashText : ''; barHelp.textContent = text; barHelp.hidden = !text; }
  function flash(text, secs = 2.4) { flashText = text; flashT = secs; paintHelp(); }
  const mineText = q => {
    if (isTray(q)) return `Your planks: ${picks.length ? listText(picks.map(i => trayLabel(q, i))) : 'none yet'}`;
    if (q.input === 'tens') return `Your bridge: ${tens} ten-plank${tens === 1 ? '' : 's'} and ${ones} one-plank${ones === 1 ? '' : 's'}`;
    return `Your answer: ${padText(pad, q)}`;
  };
  function paint() {
    const q = items[qi];
    if (!q || phase === 'idle' || phase === 'done') { bar.hidden = true; return; }
    barQ.textContent = q.prompt;
    const text = phase === 'ask' || phase === 'revealed' ? mineText(q) : '';
    barMine.textContent = text; barMine.hidden = !text;
    paintHelp(); bar.hidden = false;
  }

  function nextQuestion() {
    qi++;
    if (qi >= items.length) { finishStage(); return; }
    side = playerSide(ctx.player.z);
    const q = items[qi];
    pad = padNew(q); picks = []; order = []; tens = 0; ones = 0;
    buildPile(q);
    if (ctx.stageCam.focus) ctx.stageCam.focus(riverFocus(side, wide));
    if (qi === 0) flash(HELP[isTray(q) ? 'tray' : q.input], 8);
    phase = 'ask'; phaseT = 0; attempts = 0; lock = 0; astate.lock = 0; astate.answered.clear(); dwell.key = null; dwell.t = 0;
    paint();
  }
  function clearInput(q) {
    picks = []; order = []; tens = 0; ones = 0; pad = padNew(q);
    for (const s of slots3) s.sel = false;
  }

  function showHint(q, r) {
    const h = hintFor(q, r);
    ctx.showHint(h.picture, { say: `${q.prompt} Not ${responseText(q, r)}. ${h.lines.join(' ')}`.trim(), artDir: '../bridge-builder/art' });
  }
  function showReveal(q, r) {   // a second miss: the bridge is shown. It does not count.
    const h = hintFor(q, r);
    if (isTray(q)) for (const i of rightResponse(q)) { const s = slotOf('p' + i); if (s) s.sel = true; }
    ctx.showHint(h.picture, { say: `${q.prompt} Not quite. The answer is ${answerText(q)}. Look, then walk across the bridge.`, artDir: '../bridge-builder/art' });
  }

  /* the response goes in here, from the bell (or the test hook). The one place an answer can score. */
  function submit(r) {
    if (!on || phase !== 'ask') return false;
    astate.hintShowing = ctx.hud.hintVisible; astate.lock = lock;
    if (!answerOnce({ id: `${qi}:${attempts}` }, astate)) return false;
    const q = items[qi];
    if (responseOk(q, r)) {
      phase = 'won'; phaseT = 0;             // the phase changes first, so this gap can only ever score once
      ctx.hud.hideHint();
      outcomes[qi] = attempts === 0 ? 'first' : 'second';
      ctx.state.commit(award(ctx.state.save, 'brick', 1), { pop: 'brick' });
      ctx.burst(new THREE.Vector3(GAP.x, FLOOR + 1.5, GAP.z), 22);
      flash(attempts === 0 ? 'Yes! A brick. Walk across the bridge.' : 'You got it! A brick. Walk across the bridge.', 6);
      paint();
      return true;
    }
    attempts++; lock = 0.9; astate.lock = 0.9;
    if (attempts === 1) showHint(q, r);
    else { phase = 'revealed'; phaseT = 0; showReveal(q, r); }
    if (attempts === 1) clearInput(q);
    paint();
    return true;
  }

  /* a block was stopped on (or the test hook said so) */
  function press(key) {
    if (!on || phase !== 'ask') return false;
    if (ctx.hud.hintVisible || lock > 0) return false;
    const q = items[qi], s = slotOf(key);
    if (!s) return false;
    s.pop = 0.25; s.armed = false; dwell.t = 0;
    if (key === 'bell') {
      if (isTray(q)) { if (picks.length !== q.need) { flash(`Pick ${q.need === 1 ? 'a plank' : q.need + ' planks'} first.`); return false; } return submit(picks.slice()); }
      if (q.input === 'tens') { if (!tens && !ones) { flash('Add some planks first.'); return false; } return submit({ tens, ones }); }
      const e = padEnter(pad, q);
      if (e.response === null) { flash('Stop on the number blocks first.'); return false; }
      return submit(e.response);
    }
    if (isTray(q)) {
      const i = +key.slice(1);
      if (picks.includes(i)) { picks = picks.filter(x => x !== i); s.sel = false; }
      else if (picks.length >= q.need) {
        if (q.need === 1) { for (const o of slots3) o.sel = false; picks = [i]; s.sel = true; }
        else { flash(`That is ${q.need} planks. Stop on one to put it back, or on the bell.`); return false; }
      } else { picks.push(i); s.sel = true; }
      paint(); return true;
    }
    if (q.input === 'tens') {
      if (key === 'back') { const last = order.pop(); if (last === 't') tens--; else if (last === 'o') ones--; paint(); return !!last; }
      if (tens + ones >= 20) { flash('That is plenty! Stop on the bell, or take one back.'); return false; }
      if (key === 't' && tens < 10) { tens++; order.push('t'); } else if (key === 'o') { ones++; order.push('o'); } else return false;
      paint(); return true;
    }
    pad = padPress(pad, q, key); paint(); return true;
  }

  // ---------- the bridge ----------
  function setBridge(v) {
    for (let x = GAP.cellX[0]; x <= GAP.cellX[1]; x++) for (let z = GAP.cellZ[0]; z <= GAP.cellZ[1]; z++) voxels.set(x, GAP.y, z, v ? B.PLANKS : B.AIR);
    ctx.world.rebuildAround(Math.floor(GAP.x), Math.floor(GAP.z));
    bridgeUp = !!v;
    if (!v) {   // never leave the child over the water
      const p = ctx.player;
      if (Math.abs(p.x - GAP.x) < 2.3 && Math.abs(p.z - GAP.z) < 1.3) { p.z = p.z < GAP.z ? GAP.z - 2.4 : GAP.z + 2.4; ctx.clearWalk(); }
    }
  }
  function layBridge() {
    clearPile();
    setBridge(true);
    ctx.burst(new THREE.Vector3(GAP.x, FLOOR + 1, GAP.z), 30);
    target.position.set(GAP.x, FLOOR + 0.06, GAP.z - side * 3.1); target.visible = true;
    flash('The bridge is ready! Walk across it.', 600);
    phase = 'built'; phaseT = 0; paint();
  }
  function endGap() {
    setBridge(false); target.visible = false; flashT = 0;
    nextQuestion();
  }

  function finishStage() {
    phase = 'done'; phaseT = 0; clearPile(); bar.hidden = true; target.visible = false;
    const sr = stageResult('river', outcomes, { score: core.score });
    const of = items.length;
    if (sr.passed) {
      const { save, firstTime } = markPassed(ctx.state.save, 'river', storeStage);
      let next = save;
      if (firstTime) { const r = rewardFor('river', storeStage); next = award(next, r.type, r.n); }
      ctx.state.commit(next, firstTime ? { pop: rewardFor('river', storeStage).type } : {});
      if (firstTime) { ctx.bankStars('river', storeStage); ctx.toast(`River ${stage} crossed! ${sr.points} out of ${of}. Bonus blocks!`, 5); }
      else ctx.toast(`River ${stage} again: ${sr.points} out of ${of}. Well done!`, 4);
      ctx.burst(new THREE.Vector3(ctx.player.x, ctx.player.y + 1.5, ctx.player.z), 40);
    } else {
      ctx.toast(`${sr.points} out of ${of} this time. You need ${Q.PASS} to cross. Have another go!`, 5);
    }
    place.lastResult = { ...sr, stage, storeStage, passed: sr.passed };
  }

  // ---------- place lifecycle ----------
  const riverHintClosed = () => { if (on && phase === 'revealed') { phase = 'won'; phaseT = 0; flash('Here is the bridge. Walk across it.', 6); paint(); } };
  place.enter = function () {
    lastP = null; dwell.key = null; dwell.t = 0;
    wide = innerWidth >= innerHeight;
    if (ctx.stageCam) ctx.stageCam.set(riverCamera(innerWidth, innerHeight, playerSide(ctx.player.z)));
    on = true; t = 0; speed = 1;
    group.visible = true;
    unsub = ctx.hud.on('hintClosed', riverHintClosed);
    startStage();
  };
  place.leave = function () {
    on = false; phase = 'idle';
    if (unsub) { unsub(); unsub = null; }
    ctx.hud.hideHint();
    clearPile();
    if (bridgeUp) setBridge(false);
    target.visible = false; glow.visible = false;
    pad = null; picks = []; order = []; tens = 0; ones = 0; attempts = 0; lock = 0; astate.answered.clear(); items = []; qi = 0; outcomes = []; flashT = 0;
    dwell.key = null; dwell.t = 0; lastP = null;
    bar.hidden = true; group.visible = false;
    if (ctx.stageCam) ctx.stageCam.restore();
  };

  const ease = x => 1 - Math.pow(1 - x, 3);
  place.update = function (dt, time) {
    const rawDt = dt; dt *= speed; t += dt; phaseT += dt;
    const px = ctx.player.x, pz = ctx.player.z;
    const vNow = lastP && rawDt > 0 ? Math.hypot(px - lastP.x, pz - lastP.z) / rawDt : 99;
    lastP = { x: px, z: pz };
    lock = Math.max(0, lock - dt); astate.lock = lock;
    if (flashT > 0) { flashT -= dt; if (flashT <= 0) paintHelp(); }
    astate.hintShowing = ctx.hud.hintVisible;
    if ((innerWidth >= innerHeight) !== wide) { wide = !wide; if (ctx.stageCam) ctx.stageCam.set(riverCamera(innerWidth, innerHeight, side)); }
    target.material.opacity = 0.5 + 0.4 * Math.sin(t * 5); target.rotation.z += dt;

    if (phase === 'ask' || phase === 'revealed') {
      const grow = Math.min(1, phaseT / 0.5), cands = [];
      for (const s of slots3) {
        s.pop = Math.max(0, s.pop - dt);
        s.lift += ((s.sel ? 0.28 : 0) - s.lift) * Math.min(1, dt * 14);
        const k = Math.max(0.01, ease(grow)) * (1 + Math.sin(s.pop / 0.25 * Math.PI) * 0.15);
        s.mesh.scale.setScalar(k);
        s.mesh.position.y = s.base.y + s.lift + (reduce || s.kind === 'plank' ? 0 : Math.sin(t * 2 + s.x * 3 + s.z) * 0.03);
        if (s.mesh.userData.top) { s.mesh.userData.top.emissive.setHex(s.sel ? 0xffc83d : 0x000000); s.mesh.userData.top.emissiveIntensity = s.sel ? 0.45 : 1; }
        if (!s.armed && Math.hypot(px - s.x, pz - s.z) > 1.2) s.armed = true;   // after a drop, the child must step away first
      }
      const live = phase === 'ask' && grow >= 1 && !ctx.hud.hintVisible && lock <= 0;
      if (live) for (const c of candidatesFor(slots3.filter(s => s.armed))) cands.push(c);
      const r = dwellStep(dwell, rawDt, px, pz, vNow, live ? cands : []);
      const gs = r.under !== null && slotOf(r.under);
      if (gs) {
        glow.visible = true; glow.position.set(gs.x, gs.base.y - (gs.kind === 'plank' ? PLANK.h / 2 : CUBE.s / 2) + 0.05, gs.z);
        glow.scale.set(gs.kind === 'plank' ? 1.75 : 1, 1, 1 + 0); glow.scale.x *= 1 + r.t / DWELL.time * 0.2; glow.material.opacity = 0.45 + r.t / DWELL.time * 0.5;
      } else glow.visible = false;
      if (r.fire) press(r.fire);
    } else if (phase === 'won') {
      glow.visible = false; dwell.key = null; dwell.t = 0;
      const k = Math.min(1, phaseT / 0.8);
      for (const s of slots3) {
        const flies = s.sel && s.kind === 'plank';
        if (flies) { s.mesh.position.lerp(new THREE.Vector3(GAP.x, FLOOR + 1.6, GAP.z), Math.min(1, dt * 7)); s.mesh.scale.setScalar(Math.max(0.01, 1 - k * 0.7)); }
        else s.mesh.scale.setScalar(Math.max(0.01, 1 - Math.min(1, phaseT / 0.35)));
      }
      if (phaseT >= 0.8) layBridge();
    } else if (phase === 'built') {
      glow.visible = false;
      if (crossed(side, px, pz)) endGap();
    } else if (phase === 'done') {
      glow.visible = false;
      if (phaseT > 2.5) startStage();
    }
  };

  /* the child tapped a block: it is wanted even if its last pick was a moment ago, so it fires again once they stop on it */
  place.onPick = mesh => { const s = slots3.find(x => x.mesh === mesh); if (s) s.armed = true; };

  // ---------- test hooks (read through window.__den; they do not change normal play) ----------
  const corners = () => (boardMesh ? [[-1, -1], [1, -1], [1, 1], [-1, 1], [0, 0]].map(([a, b]) => ({ x: GAP.x + a * BOARD.w / 2 * 0.96, z: zAt(side, ROWS.board) + b * BOARD.d / 2 * 0.9 })) : []);
  place.snapshot = () => {
    const q = items[qi];
    return {
      phase, mode, stage, storeStage, qIndex: qi, total: items.length, attempts, lock, hintShowing: ctx.hud.hintVisible, side,
      prompt: q ? q.prompt : null, kind: q ? q.kind : null, input: q ? q.input : null, need: q && q.need || null, bridge: bridgeUp,
      answer: q ? (isTray(q) ? q.answer : q.input === 'tens' ? q.answer : q.answer) : null,
      tray: q && isTray(q) ? q.params.tray.map((v, i) => ({ i, label: trayLabel(q, i), right: responseOk(q, [i]) })) : null,
      picks: picks.slice(), tens, ones, typed: pad && q && q.input === 'number' ? padText(pad, q) : null,
      keys: slots3.map(s => ({ key: s.key, kind: s.kind, x: s.x, z: s.z, armed: s.armed, sel: s.sel, y: s.base.y })),
      board: corners(), outcomes: outcomes.slice(), last: place.lastResult || null, speed,
      barText: bar.hidden ? null : [barQ.textContent, barMine.textContent].filter(Boolean).join(' '),
      barBox: bar.hidden ? null : null,
    };
  };
  place.act = (name, arg) => {
    if (name === 'speed') { speed = arg || 1; return speed; }
    if (name === 'answer') {   // arg: 'right' | 'wrong'. Works through the same press() a stop on a block uses.
      const q = items[qi]; if (!q || phase !== 'ask' || ctx.hud.hintVisible || lock > 0) return false;
      clearInput(q); paint();
      const r = arg === 'right' ? rightResponse(q) : wrongResponse(q);
      let ok = true; for (const k of keysFor(q, r)) ok = press(k) && ok;
      return ok;
    }
    if (name === 'press') return press(arg);
    if (name === 'closeHint') { ctx.hud.hideHint(); return true; }
    return null;
  };
  return place;
}
