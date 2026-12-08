// Den Island place 2: the Hawker Stall. Block customers queue at the stall and order a dish (a picture, no words).
// The child walks Chowdie into blocks on a tray: for P1 the coin and note blocks (a running total shows on the counter), for P3
// the number blocks. A bell block says "that is my answer". No timer: the customer waits for as long as it takes.
// The question sets are P1MoneyQ (js/gen/p1-money.js) and HawkerQ P3 mode (games/hawker-stall/questions.js); both give
// round() / check() / hint() and PASS. Pure helpers (the number pad, the sample responses, SAY) are exported for the node
// tests; createHawker(ctx) needs the browser.
import { award, markPassed, rewardFor, stageResult, P3_BASE } from '../state.js';
import { answerOnce } from './robot-path.js';

const globalOf = name => (typeof globalThis !== 'undefined' ? globalThis[name] : undefined);

/* ---------- pure: the number pad (P3 answers) ---------- */
const dollarsOf = c => `$${Math.floor(c / 100)}.${String(c % 100).padStart(2, '0')}`;
export const padNew = q => ({ boxes: q.input === 'divide' ? ['', ''] : [''], active: 0 });
/* key: '0'..'9' or 'back' (takes the last digit back). Returns a new pad. */
export function padPress(pad, q, key) {
  const max = q.maxDigits || 4, boxes = pad.boxes.slice();
  let active = pad.active;
  if (key === 'back') {
    if (boxes[active] === '' && active > 0) active--;
    else boxes[active] = boxes[active].slice(0, -1);
  } else if (/^[0-9]$/.test(key)) {
    let b = boxes[active] === '0' ? '' : boxes[active];
    if (b.length >= max) return pad;
    boxes[active] = b + key;
  }
  return { boxes, active };
}
/* the bell. Returns {pad, response}: response is null until the answer is complete (a divide sum needs both boxes). */
export function padEnter(pad, q) {
  const b = pad.boxes;
  if (q.input === 'divide') {
    if (pad.active === 0) return { pad: b[0] === '' ? pad : { boxes: b, active: 1 }, response: null };
    if (b[1] === '') return { pad, response: null };
    return { pad, response: { each: Number(b[0]), left: Number(b[1]) } };
  }
  return { pad, response: b[0] === '' ? null : Number(b[0]) };   // money is typed in cents, as in the old Hawker Stall
}
export function padText(pad, q) {
  const b = pad.boxes;
  if (q.input === 'money') return dollarsOf(Number(b[0] || 0));
  if (q.input === 'divide') return `${b[0] || '?'} ${q.params.boxes ? 'in each box' : 'on each plate'}, ${b[1] || '?'} left over`;
  return b[0] || '?';
}
/* the response as the numbers a child would show: used in "Not ..." */
export function responseText(q, r) {
  if (q.input === 'divide') return `${r.each} ${q.params.boxes ? 'in each box' : 'on each plate'}, ${r.left} left over`;
  if (q.input === 'money') return dollarsOf(r);
  return String(r);
}

/* ---------- pure: sample responses (test hooks and the node tests) ---------- */
export function rightResponse(q) {
  if (q.kind === 'pay') return globalOf('P1MoneyQ').solve(q.price);
  return q.answer;
}
export function wrongResponse(q) {
  if (q.kind === 'name') return q.choices.find(c => c !== q.answer);
  if (q.kind === 'pay') return [5];                                   // every price is 60¢ or more
  if (q.input === 'divide') return { each: q.answer.each + 1, left: q.answer.left };
  if (q.input === 'money') return q.answer + 5;
  return q.answer + 1;
}
/* the blocks a child would walk into to give a response, ending with the bell */
export function keysFor(q, r) {
  if (q.kind === 'name') return ['name' + r];
  if (q.kind === 'pay') return [...r.map(c => 'c' + c), 'bell'];
  if (q.input === 'divide') return [...String(r.each).split(''), 'bell', ...String(r.left).split(''), 'bell'];
  return [...String(r).split(''), 'bell'];
}

/* Chowdie's lines for HawkerQ P3 hints, one per key HawkerQ.hint can return. Groups use more/fewer, numbers greater/smaller.
   The typing example ($2.05) is no price or change the stall can ask for (they are all multiples of 20¢), so it can never be the answer. */
export const SAY = {
  times_wrong: 'Count plate by plate. Add the same number each time.',
  divide_wrong: 'Deal them out one round at a time. Every plate gets the same.',
  remainder_too_big: 'The left over must be fewer than the plates. Can every plate get one more?',
  two_step_one_step: 'That is step 1. Now use it for step 2!',
  multiply_wrong: 'Ones first, then tens, then hundreds. Regroup when you make ten.',
  bill_wrong: 'Add the dollars, then the cents. 100 cents make 1 dollar. Type the cents: $2.05 is 2, 0, 5.',
  change_wrong: 'Count up from the bill to the note. That is the change. Type the cents: $2.05 is 2, 0, 5.',
  add_wrong: 'Line up the hundreds, tens and ones. Add the ones first.',
  subtract_wrong: 'Line up the columns. Start with the ones.',
};

/* ---------- constants ---------- */
const FLOOR = 6;                       // the stall's tiled floor: top at y 6
const COUNTER = { x: 12.5, y: 7.0, z0: 24.3 };   // the counter planks at x 12, top at y 7
/* The tray: twelve slots on two arcs round the entry point (where the child arrives from the east), so a straight walk from
   the entry point to any slot touches only that slot (tested). Slots 0-5 are the outer arc, 6-11 the inner arc, each from north to south. */
export const TRAY_ENTRY = { x: 18.6, z: 25.0 };
export const TOUCH_R = 0.55;           // how close counts as "on" a block
/* A block drops its piece only when the child has STOPPED on it: inside TOUCH_R, nearly still, for DWELL.time seconds.
   Passing over a block at walking speed never drops anything, from any side. (A tap on a block walks there and stops on it.) */
export const DWELL = { speed: 0.6, time: 0.3 };
/* One step of the rule. st: {key, t}. cands: [{key, x, z}] (the blocks that may fire). v: the player's speed in units per second.
   Returns {under: key|null, fire: key|null, t}; the caller keeps st. */
export function dwellStep(st, dt, px, pz, v, cands) {
  let under = null, best = TOUCH_R;
  for (const c of cands) { const d = Math.hypot(px - c.x, pz - c.z); if (d < best) { best = d; under = c.key; } }
  if (under !== st.key) { st.key = under; st.t = 0; }
  if (under === null) return { under: null, fire: null, t: 0 };
  if (v < DWELL.speed) st.t += dt; else st.t = 0;
  if (st.t >= DWELL.time) { st.t = 0; return { under, fire: under, t: 0 }; }
  return { under, fire: null, t: st.t };
}
export const TRAY_SLOTS = (() => {
  const out = [], rad = d => d * Math.PI / 180, put = (r, deg) => out.push({ x: +(TRAY_ENTRY.x - r * Math.cos(rad(deg))).toFixed(3), z: +(TRAY_ENTRY.z + r * Math.sin(rad(deg))).toFixed(3) });
  for (let i = 0; i < 6; i++) put(3.4, (i - 2.5) * 28);
  for (let i = 0; i < 6; i++) put(2.6, (i - 2.5) * 28 + 14);
  return out;
})();
/* which slot each block takes, for a question */
export function trayKeys(q) {
  if (q.kind === 'name') return q.choices.map((c, i) => ({ key: 'name' + c, slot: 1 + i }));
  if (q.kind === 'pay') return [[5, 0], [10, 1], [20, 2], [50, 3], [100, 4], [200, 5], [500, 7], [1000, 8]].map(([c, slot]) => ({ key: 'c' + c, slot }))
    .concat([{ key: 'back', slot: 6 }, { key: 'bell', slot: 11 }]);
  return ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'].map((d, i) => ({ key: d, slot: i })).concat([{ key: 'back', slot: 10 }, { key: 'bell', slot: 11 }]);
}
/* the stall camera: looks down on the tray, with the tray (not the child) in the middle of the view. Wide screens look from the east so
   the two arcs spread sideways; tall screens (phones held upright) look from the south so they spread up and down. */
export const TRAY_MID = { x: +(TRAY_SLOTS.reduce((n, s) => n + s.x, 0) / 12).toFixed(2), z: +(TRAY_SLOTS.reduce((n, s) => n + s.z, 0) / 12).toFixed(2) };
export const stallCamera = (w, h) => (w >= h ? { yaw: Math.PI / 2, pitch: 1.2, dist: 10.4, focus: { x: TRAY_MID.x - 0.7, z: TRAY_MID.z } } : { yaw: 0, pitch: 1.12, dist: 12, focus: TRAY_MID });
const SLOTS = [{ x: 14.5, z: 25.5 }, { x: 14.5, z: 23.3 }, { x: 14.5, z: 27.7 }];   // the active customer, then two waiting
const MAX_PIECES = 20;
const money = c => (c < 100 ? `${c}¢` : `$${c / 100}`);
const PIECE_R = { 5: 0.12, 10: 0.14, 20: 0.16, 50: 0.19, 100: 0.19 };
const PIECE_COL = { 5: 0xcfd8e0, 10: 0xcfd8e0, 20: 0xcfd8e0, 50: 0xcfd8e0, 100: 0xf0c14b, 200: 0xa78bda, 500: 0x6fbf7f, 1000: 0xe87b7b };
const FACE = {   // [light, dark] for a block's face
  coin: ['#d9e1e8', '#8fa0ae'], gold: ['#f6d56a', '#b8892a'], 200: ['#b9a2e6', '#6f55b0'], 500: ['#86d097', '#3f8f55'], 1000: ['#f09a9a', '#b24848'],
  digit: ['#fff0c9', '#c98b4c'], bell: ['#ffe28a', '#c9972a'], back: ['#ffb4a2', '#c4594a'], name: ['#bfe3f7', '#4a8fb8'],
};
export const faceFor = key => {
  if (/^name\d+$/.test(key)) return FACE.name;   // every name block looks the same: the child reads the value, not the colour
  if (/^c\d+$/.test(key) || /^name\d+$/.test(key)) {
    const d = Number(key.replace(/\D/g, ''));
    return d >= 200 ? FACE[d] : d === 100 ? FACE.gold : /^name/.test(key) ? FACE.name : FACE.coin;
  }
  return key === 'bell' ? FACE.bell : key === 'back' ? FACE.back : FACE.digit;
};

export function createHawker(ctx) {
  const { THREE } = ctx;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const place = {
    id: 'hawker', anchor: { x: 15.5, z: 25.5 }, center: { x: 15.5, z: 25.5 }, radius: 5.5, touchables: [], pickables: [],
  };

  // ---------- scene ----------
  const group = new THREE.Group(); group.visible = false; ctx.scene.add(group);
  const trayGroup = new THREE.Group(); group.add(trayGroup);
  const dwell = { key: null, t: 0 };
  let lastP = null;
  const glow = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.68, 32), new THREE.MeshBasicMaterial({ color: 0xffe066, transparent: true, opacity: 0.8, depthWrite: false, side: THREE.DoubleSide }));
  glow.rotation.x = -Math.PI / 2; glow.visible = false; glow.renderOrder = 5; group.add(glow);
  const pileGroup = new THREE.Group(); group.add(pileGroup);
  const custGroup = new THREE.Group(); group.add(custGroup);
  const wood = new THREE.MeshLambertMaterial({ color: 0xb9854a });

  const roundRect = (g, x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
  const tex = c => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  const FONT = '"Trebuchet MS", "Avenir Next", system-ui, sans-serif';

  /* a coin or a note drawn big; value shows as the number printed on it, as on a real one. size is the radius of a coin */
  function drawPiece(g, d, cx, cy, s) {
    if (d >= 200) {
      const [light, dark] = FACE[d], w = s * 1.7, h = s * 0.9;
      g.fillStyle = dark; roundRect(g, cx - w / 2, cy - h / 2, w, h, s * 0.1); g.fill();
      g.fillStyle = light; roundRect(g, cx - w / 2 + s * 0.06, cy - h / 2 + s * 0.06, w - s * 0.12, h - s * 0.12, s * 0.07); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.35)'; g.beginPath(); g.arc(cx + w * 0.27, cy, h * 0.28, 0, 7); g.fill();
      g.font = `900 ${s * 0.5}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.strokeStyle = dark; g.lineWidth = s * 0.08;
      g.strokeText(money(d), cx - w * 0.15, cy + s * 0.02); g.fillText(money(d), cx - w * 0.15, cy + s * 0.02);
      return;
    }
    const [light, dark] = d === 100 ? FACE.gold : FACE.coin, r = s * (0.5 + (PIECE_R[d] - 0.12) * 3.2);
    g.fillStyle = '#1f3a4a'; g.beginPath(); g.arc(cx, cy, r + s * 0.05, 0, 7); g.fill();
    g.fillStyle = light; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill();
    g.strokeStyle = dark; g.lineWidth = s * 0.07; g.beginPath(); g.arc(cx, cy, r * 0.8, 0, 7); g.stroke();
    g.font = `900 ${r * (money(d).length > 2 ? 0.72 : 0.9)}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#1f2a33';
    g.fillText(money(d), cx, cy + r * 0.04);
  }

  /* the dishes as pictograms: simple shapes, no words */
  function drawDish(g, id, cx, cy, s) {
    const k = s / 100, X = x => cx + x * k, Y = y => cy + y * k;
    const oval = (x, y, rx, ry, col) => { g.fillStyle = col; g.beginPath(); g.ellipse(X(x), Y(y), rx * k, ry * k, 0, 0, 7); g.fill(); };
    const rect = (x, y, w, h, col, r = 3) => { g.fillStyle = col; roundRect(g, X(x), Y(y), w * k, h * k, r * k); g.fill(); };
    const line = (x1, y1, x2, y2, col, w) => { g.strokeStyle = col; g.lineWidth = w * k; g.lineCap = 'round'; g.beginPath(); g.moveTo(X(x1), Y(y1)); g.lineTo(X(x2), Y(y2)); g.stroke(); };
    const plate = () => { oval(0, 26, 46, 14, '#e9dfcf'); oval(0, 22, 40, 11, '#ffffff'); };
    switch (id) {
      case 'chwee_kueh':
        for (const x of [-22, 22]) { oval(x, 18, 24, 11, '#c9a46a'); oval(x, 12, 22, 12, '#fff6e0'); oval(x, 8, 14, 6, '#9a5a2a'); oval(x - 5, 6, 3, 2, '#e06a3a'); oval(x + 5, 9, 3, 2, '#7bc04f'); }
        break;
      case 'satay':
        line(-44, 30, 44, -26, '#8a5a2c', 5);
        for (let i = 0; i < 4; i++) { const t = i / 3, x = -26 + t * 56, y = 20 - t * 40; oval(x, y, 11, 9, i % 2 ? '#a5602a' : '#8a4a1e'); }
        oval(22, 34, 22, 9, '#e9dfcf'); oval(22, 31, 18, 6, '#b5651f');
        break;
      case 'roti_prata':
        oval(-8, 8, 40, 32, '#d49a4a'); oval(-8, 8, 32, 25, '#e8b86a');
        for (const a of [0, 1, 2, 3, 4]) line(-8, 8, -8 + Math.cos(a * 1.26) * 28, 8 + Math.sin(a * 1.26) * 21, '#c27f35', 2.5);
        oval(36, 30, 18, 9, '#e9dfcf'); oval(36, 28, 14, 6, '#d9731f');
        break;
      case 'kopi':
        oval(0, 34, 40, 10, '#e9dfcf'); rect(-24, -8, 48, 40, '#fff', 6); rect(-20, -4, 40, 12, '#5a3320', 4);
        g.strokeStyle = '#fff'; g.lineWidth = 6 * k; g.beginPath(); g.arc(X(28), Y(12), 12 * k, -1.2, 1.2); g.stroke();
        for (const x of [-10, 4]) { g.strokeStyle = '#b9c6d0'; g.lineWidth = 3 * k; g.beginPath(); g.moveTo(X(x), Y(-14)); g.bezierCurveTo(X(x - 8), Y(-24), X(x + 8), Y(-32), X(x), Y(-42)); g.stroke(); }
        break;
      case 'curry_puff':
        g.fillStyle = '#d9a04a'; g.beginPath(); g.arc(X(0), Y(24), 42 * k, Math.PI, 0); g.closePath(); g.fill();
        g.fillStyle = '#ecb86a'; g.beginPath(); g.arc(X(0), Y(22), 33 * k, Math.PI, 0); g.closePath(); g.fill();
        for (let i = 0; i < 9; i++) oval(-40 + i * 10, 26, 5, 5, '#c0863a');
        break;
      case 'ice_kachang':
        rect(-36, 14, 72, 22, '#4a8fb8', 8); oval(0, 12, 38, 12, '#e8f4fb');
        g.fillStyle = '#ffffff'; g.beginPath(); g.arc(X(0), Y(12), 34 * k, Math.PI, 0); g.closePath(); g.fill();
        g.fillStyle = '#ef6a7a'; g.beginPath(); g.arc(X(-12), Y(0), 14 * k, Math.PI, 0); g.closePath(); g.fill();
        g.fillStyle = '#5fbf6a'; g.beginPath(); g.arc(X(14), Y(2), 13 * k, Math.PI, 0); g.closePath(); g.fill();
        oval(0, -14, 10, 7, '#7a3f1f'); oval(-4, -2, 4, 3, '#ffcf3a');
        break;
      case 'chicken_rice':
        plate(); g.fillStyle = '#fffdf6'; g.beginPath(); g.arc(X(-12), Y(18), 26 * k, Math.PI, 0); g.closePath(); g.fill();
        for (const [x, y] of [[20, 8], [28, 16], [14, 18]]) oval(x, y, 11, 6, '#d9a066');
        for (const x of [-34, -26]) oval(x, 22, 6, 4, '#5fb56a');
        break;
      case 'char_kway_teow':
        plate(); oval(0, 14, 34, 14, '#7a4a22');
        for (let i = 0; i < 5; i++) { g.strokeStyle = '#a5672c'; g.lineWidth = 4 * k; g.beginPath(); g.arc(X(-24 + i * 12), Y(12), 8 * k, 0.4, 2.8); g.stroke(); }
        oval(-8, 4, 9, 6, '#f08a4a'); oval(12, 8, 5, 3, '#5fbf6a'); oval(-22, 12, 4, 3, '#5fbf6a');
        break;
      default: oval(0, 20, 40, 20, '#e9dfcf');
    }
  }

  /* the order bubble over the customer: the coin for stage 1, a dish and its price tag for stage 2, the dishes for P3 */
  function bubbleSprite(q) {
    const c = document.createElement('canvas'); c.width = 320; c.height = 300; const g = c.getContext('2d');
    g.fillStyle = 'rgba(80,40,10,0.30)'; roundRect(g, 18, 22, 290, 226, 36); g.fill();
    g.fillStyle = '#fff6e6'; g.strokeStyle = '#8e5a2c'; g.lineWidth = 10; roundRect(g, 10, 12, 290, 226, 36); g.fill(); g.stroke();
    g.fillStyle = '#fff6e6'; g.beginPath(); g.moveTo(130, 232); g.lineTo(158, 286); g.lineTo(186, 232); g.closePath(); g.fill();
    g.strokeStyle = '#8e5a2c'; g.beginPath(); g.moveTo(130, 236); g.lineTo(158, 286); g.lineTo(186, 236); g.stroke();
    if (q.kind === 'name') drawPiece(g, q.answer, 155, 120, q.answer >= 200 ? 100 : 92);
    else if (q.kind === 'pay') {
      drawDish(g, q.dish, 155, 100, 130);
      g.fillStyle = '#ffcf3a'; g.strokeStyle = '#8e5a2c'; g.lineWidth = 6; roundRect(g, 95, 178, 120, 50, 14); g.fill(); g.stroke();
      g.font = `900 40px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#3b2414'; g.fillText(globalOf('P1MoneyQ').say(q.price), 155, 205);
    } else {
      const items = (q.params.items || [q.params.dish]).filter(Boolean).slice(0, 3), s = items.length === 1 ? 140 : 84;
      items.forEach((id, i) => drawDish(g, id, 155 + (i - (items.length - 1) / 2) * 90, 120, s));
    }
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex(c), transparent: true, depthTest: false }));
    sp.scale.set(2.3, 2.3 * 300 / 320, 1); sp.renderOrder = 5;
    return sp;
  }
  /* a block on the tray: a number, a coin, a note, the bell or the take-back arrow */
  function blockMaterial(key, label) {
    const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
    const [light, dark] = faceFor(key);
    g.fillStyle = dark; g.fillRect(0, 0, 64, 64); g.fillStyle = light; g.fillRect(4, 4, 56, 56);
    g.fillStyle = 'rgba(255,255,255,0.45)'; g.fillRect(4, 4, 56, 4); g.fillRect(4, 4, 4, 56);
    if (key === 'bell') {
      g.fillStyle = '#8e5a2c'; g.beginPath(); g.moveTo(32, 10); g.bezierCurveTo(14, 12, 18, 38, 12, 46); g.lineTo(52, 46); g.bezierCurveTo(46, 38, 50, 12, 32, 10); g.fill();
      g.beginPath(); g.arc(32, 50, 5, 0, 7); g.fill();
    } else if (key === 'back') {
      g.strokeStyle = '#7a2e22'; g.lineWidth = 8; g.lineCap = 'round'; g.lineJoin = 'round';
      g.beginPath(); g.moveTo(46, 40); g.bezierCurveTo(46, 20, 22, 20, 18, 30); g.stroke();
      g.beginPath(); g.moveTo(16, 16); g.lineTo(18, 32); g.lineTo(32, 30); g.stroke();
    } else {
      g.font = `900 ${label.length > 2 ? 28 : 38}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.lineWidth = 7; g.strokeStyle = '#3b2414'; g.strokeText(label, 32, 34); g.fillStyle = '#fff'; g.fillText(label, 32, 34);
    }
    return new THREE.MeshLambertMaterial({ map: tex(c), emissive: 0xffffff, emissiveIntensity: 0.08 });
  }
  const labelOf = key => (/^(c|name)\d+$/.test(key) ? money(Number(key.replace(/\D/g, ''))) : /^[0-9]$/.test(key) ? key : '');
  function disposeObj(root) {
    root.traverse(o => {
      if (o.geometry) o.geometry.dispose();
      for (const m of [].concat(o.material || [])) { if (m.map) m.map.dispose(); m.dispose(); }
    });
  }
  function clearTray() {
    for (const b of blocks) { trayGroup.remove(b.mesh); disposeObj(b.mesh); }
    blocks = []; place.pickables = [];
  }
  const layoutFor = q => trayKeys(q).map(({ key, slot }) => ({ key, ...TRAY_SLOTS[slot] }));
  function buildTray(q) {
    clearTray();
    for (const it of layoutFor(q)) {
      const mat = blockMaterial(it.key, labelOf(it.key)), plain = blockMaterial('x', '');
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.82, 0.82), [mat, mat, mat, plain, mat, mat]);
      m.position.set(it.x, FLOOR + 0.41, it.z); m.castShadow = true; m.scale.setScalar(0.01);
      const b = { key: it.key, mesh: m, x: it.x, z: it.z, armed: false, pop: 0, base: m.position.clone() };
      m.userData.key = it.key; trayGroup.add(m); blocks.push(b); place.pickables.push(m);
    }
  }

  // ---------- the pile of money on the counter ----------
  let pile = [];   // [{d, mesh, t, from, to}]
  function slotPos(i, d) {
    const layer = Math.floor(i / 12), j = i % 12;
    return new THREE.Vector3(COUNTER.x - 0.2 + (j % 2) * 0.42, COUNTER.y + 0.03 + layer * 0.05 + (d >= 200 ? 0.01 : 0), COUNTER.z0 + 0.1 + Math.floor(j / 2) * 0.48);
  }
  function pieceMesh(d) {
    const m = d >= 200
      ? new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.025, 0.26), new THREE.MeshLambertMaterial({ color: PIECE_COL[d] }))
      : new THREE.Mesh(new THREE.CylinderGeometry(PIECE_R[d], PIECE_R[d], 0.04, 20), new THREE.MeshLambertMaterial({ color: PIECE_COL[d] }));
    m.castShadow = true; return m;
  }
  function addPiece(d, from) {
    const i = pile.length, to = slotPos(i, d), m = pieceMesh(d);
    m.position.copy(from || to); pileGroup.add(m);
    pile.push({ d, mesh: m, t: from && !reduce ? 0 : 1, from: (from || to).clone(), to });
  }
  function clearPile() { for (const p of pile) { pileGroup.remove(p.mesh); disposeObj(p.mesh); } pile = []; }
  const setPile = list => { clearPile(); list.forEach(d => addPiece(d, null)); };
  const pileList = () => pile.map(p => p.d);
  const pileTotal = () => pile.reduce((n, p) => n + p.d, 0);

  // ---------- the customers ----------
  let queue = [], lookIx = 0, leavers = [];
  const looks = ctx.customerLooks;
  function newCustomer(slot, fromX) {
    const rig = ctx.makeCustomer(looks[lookIx++ % looks.length]), size = rig.root.scale.x;
    rig.root.position.set(fromX == null ? SLOTS[slot].x : fromX, FLOOR, SLOTS[slot].z);
    rig.root.rotation.y = -Math.PI / 2;
    if (fromX != null) rig.root.scale.setScalar(0.01 * size);
    custGroup.add(rig.root);
    return { rig, slot, size, grow: fromX == null ? 1 : 0, hop: 0, leaving: 0 };
  }
  function clearCustomers() {
    for (const c of [...queue, ...leavers]) { custGroup.remove(c.rig.root); disposeObj(c.rig.root); }
    queue = []; leavers = [];
    if (bubble) { custGroup.remove(bubble); disposeObj(bubble); bubble = null; }
  }
  let bubble = null;
  function setBubble(q) {
    if (bubble) { custGroup.remove(bubble); disposeObj(bubble); }
    bubble = bubbleSprite(q); bubble.position.set(SLOTS[0].x, FLOOR + 3.2, SLOTS[0].z); bubble.scale.multiplyScalar(0.01); custGroup.add(bubble);
  }

  // ---------- the bar at the top: the order, and what is on the counter ----------
  const bar = document.createElement('p');
  bar.className = 'question-bar hawker-bar'; bar.hidden = true; bar.setAttribute('role', 'status');
  const barQ = document.createElement('span'), barPaid = document.createElement('span'), barHelp = document.createElement('span');
  barQ.className = 'bar-q'; barPaid.className = 'bar-paid'; barHelp.className = 'bar-help';
  bar.append(barQ, barPaid, barHelp); document.body.appendChild(bar);

  // ---------- the stage ----------
  let on = false, t = 0, speed = 1;
  let Q = null, mode = 'p1', stage = 1, storeStage = 1, items = [], qi = 0, outcomes = [], phase = 'idle', phaseT = 0;
  let blocks = [], attempts = 0, lock = 0, pad = null, unsub = null, core = null;
  const astate = { answered: new Set(), hintShowing: false, lock: 0 };

  const levelStages = () => (ctx.level === 'p3' ? { mode: 'p3', n: 5, base: P3_BASE.hawker } : { mode: 'p1', n: 2, base: 0 });
  function pickStage() {
    const L = levelStages(), passed = ctx.state.save.places.hawker.passed;
    let n = 1; while (n < L.n && passed.includes(L.base + n)) n++;
    return { L, n };
  }
  const INTRO = {
    name: 'Walk into the name of the coin or note.',
    pay: 'Walk into coins and notes to put them on the counter. Then walk into the bell.',
    p3: 'Walk into the number blocks, then into the bell.',
  };
  function startStage() {
    const { L, n } = pickStage();
    mode = L.mode; stage = n; storeStage = L.base + n; core = globalOf('DenGameCore');
    let title = '';
    if (mode === 'p1') { Q = globalOf('P1MoneyQ'); items = Q.round(n, ctx.rng); title = Q.STAGES[n - 1].title; }
    else { Q = globalOf('HawkerQ'); items = Q.round('p3', n, ctx.rng); title = Q.mode('p3').stages[n - 1].title; }
    outcomes = items.map(() => 'missed');
    qi = -1; flashT = 0; lookIx = Math.floor(ctx.rng() * looks.length);
    clearCustomers();
    queue = [newCustomer(0), newCustomer(1), newCustomer(2)];
    nextQuestion();
  }

  /* the bar: the order, what is on the counter (or typed), and a line of help (the first customer's how-to, or a flash of news) */
  let flashT = 0, flashText = '';
  function paintHelp() {
    const text = flashT > 0 ? flashText : '';
    barHelp.textContent = text; barHelp.hidden = !text;
  }
  const helpFor = q => (!q ? '' : q.kind === 'name' ? INTRO.name : q.kind === 'pay' ? INTRO.pay : INTRO.p3);
  function flash(text, secs = 2.2) { flashText = text; flashT = secs; paintHelp(); }
  function paint() {
    const q = items[qi];
    if (!q) { bar.hidden = true; return; }
    barQ.textContent = q.prompt;
    let text = '';
    if (q.kind === 'pay') text = pile.length ? `On the counter: ${Q.say(pileTotal())}` : 'On the counter: nothing yet';
    else if (q.kind !== 'name') text = `Your answer: ${padText(pad, q)}`;
    barPaid.textContent = text; barPaid.hidden = !text;
    paintHelp();
    bar.hidden = false;
  }
  function nextQuestion() {
    qi++;
    if (qi >= items.length) { finishStage(); return; }
    if (qi > 0) {   // the served customer leaves; the next steps up and a new one joins the queue
      const gone = queue.shift(); gone.leaving = 0; leavers.push(gone);
      queue.forEach((c, i) => { c.slot = i; });
      queue.push(newCustomer(2, 19));
    }
    const q = items[qi];
    pad = padNew(q); clearPile(); buildTray(q); setBubble(q);
    if (qi === 0) flash(helpFor(q), 7);   // how to play, for the first customer only
    paint();
    phase = 'ask'; phaseT = 0; attempts = 0; lock = 0; astate.lock = 0; astate.answered.clear();
  }

  function recordOutcome(i, v) { outcomes[i] = v; }
  function showHint(q, r) {
    let say, picture, opts = {};
    if (mode === 'p1') {
      const h = Q.hint(q, r);
      picture = h.picture; opts = { artDir: '../hawker-stall/art' };
      say = (q.kind === 'name' ? `Not ${Q.say(r)}. ` : '') + h.lines.join(' ');
    } else {
      const h = Q.hint(q, r);
      picture = h.picture;
      say = `${q.prompt} Not ${responseText(q, r)}. Try again! ${SAY[h.key] || ''}`.trim();
    }
    ctx.showHint(picture, { say, ...opts });
  }
  function showReveal(q, r) {   // a second miss: the customer's way out is to be shown. It does not count.
    if (mode === 'p1') {
      if (q.kind === 'name') ctx.showHint({ type: 'money', pieces: { [q.answer]: 1 } }, { say: `Not quite. This is ${Q.say(q.answer)}. Look, then go on.`, artDir: '../hawker-stall/art' });
      else {
        const way = Q.solve(q.price); setPile(way); paint();
        ctx.showHint({ type: 'money', pieces: way.reduce((o, c) => { o[c] = (o[c] || 0) + 1; return o; }, {}) }, { say: `Not quite. Here is one way to pay ${Q.say(q.price)}. Look, then go on.`, artDir: '../hawker-stall/art' });
      }
    } else {
      const h = Q.hint(q, r);
      ctx.showHint(h.picture, { say: `${q.prompt} Not quite. The answer is ${Q.answerText(q)}. Remember it for next time, then go on.` });
    }
  }

  /* the response goes in here, from the bell or a name block (or the test hook). The one place an answer can score. */
  function submit(r) {
    if (!on || phase !== 'ask') return false;
    astate.hintShowing = ctx.hud.hintVisible; astate.lock = lock;
    if (!answerOnce({ id: `${qi}:${attempts}` }, astate)) return false;
    const q = items[qi];
    if (Q.check(q, r)) {
      phase = 'won'; phaseT = 0;             // the phase changes first, so this customer can only ever score once
      ctx.hud.hideHint();
      recordOutcome(qi, attempts === 0 ? 'first' : 'second');
      ctx.state.commit(award(ctx.state.save, 'plank', 1), { pop: 'plank' });
      ctx.burst(new THREE.Vector3(COUNTER.x + 1.5, FLOOR + 2, COUNTER.z0 + 1.2), 22);
      flash(attempts === 0 ? 'Yes! A plank block.' : 'You got it! A plank block.');
      const c = queue[0]; if (c) c.hop = 0.01;
      return true;
    }
    attempts++; lock = 0.9; astate.lock = 0.9;
    if (attempts === 1) showHint(q, r);
    else { phase = 'revealed'; phaseT = 0; showReveal(q, r); }
    if (mode === 'p3') { pad = padNew(q); paint(); }
    return true;
  }

  /* a block was walked into (or the test hook said so) */
  function press(key) {
    if (!on || phase !== 'ask') return false;
    if (ctx.hud.hintVisible || lock > 0) return false;
    const q = items[qi];
    const b = blocks.find(x => x.key === key);
    if (b) { b.pop = 0.25; b.armed = false; dwell.t = 0; }
    if (/^name\d+$/.test(key)) return submit(Number(key.slice(4)));
    if (/^c\d+$/.test(key)) {
      if (pile.length >= MAX_PIECES) { flash('That is plenty! Walk into the bell, or take one back.'); return false; }
      addPiece(Number(key.slice(1)), b ? b.mesh.position.clone() : null); paint(); return true;
    }
    if (key === 'back') {
      if (q.kind === 'pay') { const p = pile.pop(); if (p) { pileGroup.remove(p.mesh); disposeObj(p.mesh); } }
      else pad = padPress(pad, q, 'back');
      paint(); return true;
    }
    if (key === 'bell') {
      if (q.kind === 'pay') {
        if (!pile.length) { flash('Put some money on the counter first.'); return false; }
        return submit(pileList());
      }
      const e = padEnter(pad, q);
      if (e.response === null) {
        if (pad.active === 0 && e.pad !== pad) { pad = e.pad; paint(); flash('Now the left over. Walk into the number blocks.'); }
        else flash('Walk into the number blocks first.');
        return false;
      }
      pad = e.pad; return submit(e.response);
    }
    if (/^[0-9]$/.test(key)) { pad = padPress(pad, q, key); paint(); return true; }
    return false;
  }

  function finishStage() {
    phase = 'done'; phaseT = 0; clearTray(); clearPile(); bar.hidden = true;
    if (bubble) { custGroup.remove(bubble); disposeObj(bubble); bubble = null; }
    const sr = stageResult('hawker', outcomes, { score: core.score, hawkerPass: Q.PASS });
    const of = items.length;
    if (sr.passed) {
      const { save, firstTime } = markPassed(ctx.state.save, 'hawker', storeStage);
      let next = save;
      if (firstTime) { const r = rewardFor('hawker', storeStage); next = award(next, r.type, r.n); }
      ctx.state.commit(next, firstTime ? { pop: rewardFor('hawker', storeStage).type } : {});
      if (firstTime) { ctx.bankStars('hawker', storeStage); ctx.toast(`Stage ${stage} done! ${sr.points} out of ${of}. Everyone is served. Bonus blocks!`, 5); }
      else ctx.toast(`Stage ${stage} again: ${sr.points} out of ${of}. Well done!`, 4);
      ctx.burst(new THREE.Vector3(ctx.player.x, ctx.player.y + 1.5, ctx.player.z), 40);
    } else {
      ctx.toast(`${sr.points} out of ${of} this time. You need ${Q.PASS} to pass. Have another go!`, 5);
    }
    place.lastResult = { ...sr, stage, storeStage, passed: sr.passed };
  }

  // ---------- place lifecycle ----------
  const hawkerHintClosed = () => {
    if (on && phase === 'revealed') { phase = 'won'; phaseT = 0; const c = queue[0]; if (c) c.hop = 0.01; }
  };
  place.enter = function () {
    lastP = null; dwell.key = null; dwell.t = 0;
    if (ctx.stageCam) ctx.stageCam.set(stallCamera(innerWidth, innerHeight));
    on = true; t = 0; speed = 1;
    group.visible = true;
    if (ctx.stallTable) ctx.stallTable.setVisible(false);
    unsub = ctx.hud.on('hintClosed', hawkerHintClosed);
    startStage();
  };
  place.leave = function () {
    on = false; phase = 'idle';
    if (unsub) { unsub(); unsub = null; }
    ctx.hud.hideHint();
    clearTray(); clearPile(); clearCustomers();
    pad = null; attempts = 0; lock = 0; astate.answered.clear(); items = []; qi = 0; outcomes = [];
    bar.hidden = true; group.visible = false;
    if (ctx.stallTable) ctx.stallTable.setVisible(true);
    if (ctx.stageCam) ctx.stageCam.restore();
  };

  const ease = x => 1 - Math.pow(1 - x, 3);
  place.update = function (dt, time) {
    const rawDt = dt; dt *= speed; t += dt; phaseT += dt;
    // the child's speed this frame (units per second), from where they were last frame
    const px = ctx.player.x, pz = ctx.player.z;
    const vNow = lastP && rawDt > 0 ? Math.hypot(px - lastP.x, pz - lastP.z) / rawDt : 99;
    lastP = { x: px, z: pz };
    lock = Math.max(0, lock - dt); astate.lock = lock;
    if (flashT > 0) { flashT -= dt; if (flashT <= 0) paintHelp(); }
    astate.hintShowing = ctx.hud.hintVisible;
    // customers: slide to their slot, face the stall, hop when served; leavers shrink away
    for (const c of queue) {
      const s = SLOTS[c.slot], p = c.rig.root.position, k = Math.min(1, dt * 4);
      p.x += (s.x - p.x) * k; p.z += (s.z - p.z) * k;
      c.grow = Math.min(1, c.grow + dt * 2.5); c.rig.root.scale.setScalar(c.size * Math.max(0.01, ease(c.grow)));
      if (c.hop > 0) { c.hop += dt; p.y = FLOOR + Math.abs(Math.sin(c.hop * 9)) * 0.35 * (reduce ? 0.3 : 1); if (c.hop > 0.7) { c.hop = 0; p.y = FLOOR; } }
      ctx.animateCritter(c.rig, dt, Math.hypot(s.x - p.x, s.z - p.z) > 0.15 ? 0.6 : 0, reduce, t);
    }
    for (let i = leavers.length - 1; i >= 0; i--) {
      const c = leavers[i]; c.leaving += dt; c.rig.root.position.x += dt * 1.4;
      c.rig.root.scale.setScalar(c.size * Math.max(0.01, 1 - c.leaving / 0.7));
      ctx.animateCritter(c.rig, dt, 0.6, reduce, t);
      if (c.leaving > 0.7) { custGroup.remove(c.rig.root); disposeObj(c.rig.root); leavers.splice(i, 1); }
    }
    if (bubble) {
      const f = Math.max(0.01, ease(Math.min(1, phaseT / 0.4)));
      const tall = innerWidth < innerHeight, bw = tall ? 1.4 : 2.0;   // upright phones: smaller, and pushed over the stall so it never covers a block
      bubble.scale.set(bw * f, bw * 300 / 320 * f, 1); bubble.position.x = SLOTS[0].x - (tall ? 0.4 : 0);
      bubble.position.y = FLOOR + 2.3 + (reduce ? 0 : Math.sin(t * 2) * 0.05);
    }
    // flying coins
    for (const p of pile) {
      if (p.t < 1) { p.t = Math.min(1, p.t + dt / 0.4); const e = ease(p.t); p.mesh.position.lerpVectors(p.from, p.to, e); p.mesh.position.y += Math.sin(e * Math.PI) * 0.7; }
    }
    // the tray blocks: grow in, bob; one fires when the child stops on it (never when just passing over)
    if (phase === 'ask') {
      const grow = Math.min(1, phaseT / 0.5), cands = [];
      for (const b of blocks) {
        b.pop = Math.max(0, b.pop - dt);
        const s = Math.max(0.01, ease(grow)) * (1 + Math.sin(b.pop / 0.25 * Math.PI) * 0.18);
        b.mesh.scale.setScalar(s);
        b.mesh.position.y = b.base.y + (reduce ? 0 : Math.sin(t * 2 + b.x * 3 + b.z) * 0.03);
        if (!b.armed && Math.hypot(px - b.x, pz - b.z) > 1.2) b.armed = true;   // after a drop, the child must step away first
        if (b.armed && grow >= 1) cands.push(b);
      }
      const blocked = ctx.hud.hintVisible || lock > 0;
      const r = dwellStep(dwell, rawDt, px, pz, vNow, blocked ? [] : cands);
      const gb = r.under !== null && blocks.find(b => b.key === r.under);
      if (gb) {
        glow.visible = true; glow.position.set(gb.x, FLOOR + 0.04, gb.z);
        glow.scale.setScalar(1 + r.t / DWELL.time * 0.25); glow.material.opacity = 0.45 + r.t / DWELL.time * 0.5;
      } else glow.visible = false;
      if (r.fire) press(r.fire);
    } else if (phase === 'won' || phase === 'revealed') {
      glow.visible = false; dwell.key = null; dwell.t = 0;
      if (phase === 'won' && phaseT > 0.9) nextQuestion();
    } else if (phase === 'done') {
      if (phaseT > 2.5) startStage();
    }
  };

  /* the child tapped a block: it is wanted even if its last drop was a moment ago, so it fires again once they stop on it */
  place.onPick = mesh => { const b = blocks.find(x => x.mesh === mesh); if (b) b.armed = true; };

  // ---------- test hooks (read through window.__den; they do not change normal play) ----------
  place.snapshot = () => ({
    phase, mode, stage, storeStage, qIndex: qi, total: items.length, attempts, lock, hintShowing: ctx.hud.hintVisible,
    prompt: items[qi] ? items[qi].prompt : null, kind: items[qi] ? items[qi].kind || items[qi].input : null, input: items[qi] ? items[qi].input : null,
    answer: items[qi] ? (items[qi].kind === 'pay' ? items[qi].price : items[qi].answer) : null,
    pile: pileList(), paid: pileTotal(), typed: pad && items[qi] && items[qi].input !== 'pieces' ? padText(pad, items[qi]) : null,
    keys: blocks.map(b => ({ key: b.key, x: b.x, z: b.z, armed: b.armed })),
    outcomes: outcomes.slice(), last: place.lastResult || null, speed, customers: queue.length,
    barText: bar.hidden ? null : [barQ.textContent, barPaid.textContent].filter(Boolean).join(' '),
  });
  place.act = (name, arg) => {
    if (name === 'speed') { speed = arg || 1; return speed; }
    if (name === 'answer') {   // arg: 'right' | 'wrong'. Works through the same press() a walk-in uses.
      const q = items[qi]; if (!q || phase !== 'ask' || ctx.hud.hintVisible || lock > 0) return false;
      const r = arg === 'right' ? rightResponse(q) : wrongResponse(q);
      if (q.kind === 'pay') { setPile([]); paint(); }
      let ok = true; for (const k of keysFor(q, r)) ok = press(k) && ok;
      return ok;
    }
    if (name === 'press') return press(arg);
    if (name === 'closeHint') { ctx.hud.hideHint(); return true; }
    return null;
  };
  return place;
}
