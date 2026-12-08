// Den Island end-to-end check (Playwright, Chromium). Run: node games/den-island/test/e2e.mjs
// Serves the repo with python3 -m http.server, blocks the star sync, and saves screenshots to test/shots/.
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import net from 'node:net';
import fs from 'node:fs';

// The node unit suite globs games/den-island/test/*.mjs; the browser check runs only when called directly.
const SKIP = !!process.env.NODE_TEST_CONTEXT && !process.env.DEN_E2E;
if (SKIP) {
  const { test } = await import('node:test');
  test('den island e2e (browser)', { skip: 'run with DEN_E2E=1, or: node games/den-island/test/e2e.mjs' }, () => {});
} else {
const require = createRequire(import.meta.url);
const { chromium, devices } = require('playwright');
const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../../..');
const shots = path.join(here, 'shots');
fs.mkdirSync(shots, { recursive: true });

const freePort = () => new Promise(res => { const s = net.createServer(); s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => res(p)); }); });
const port = await freePort();
const server = spawn('python3', ['-m', 'http.server', String(port), '--bind', '127.0.0.1', '--directory', root], { stdio: 'ignore' });
const URL_ = `http://127.0.0.1:${port}/games/den-island/index.html`;
for (let i = 0; i < 50; i++) {
  const ok = await new Promise(res => { const c = net.connect(port, '127.0.0.1', () => { c.end(); res(true); }); c.on('error', () => res(false)); });
  if (ok) break;
  await new Promise(r => setTimeout(r, 100));
}

let failed = 0, passed = 0;
function check(name, ok, extra = '') {
  if (ok) { passed++; console.log(`  ok   ${name}`); } else { failed++; console.log(`  FAIL ${name}${extra ? ' :: ' + extra : ''}`); }
}

const browser = await chromium.launch();
const PLOT = { x0: 20, z0: 29, y0: 6, w: 8, d: 8, h: 6 };
const fullSave = (extra = {}) => JSON.stringify({
  version: 1, level: 'p1',
  counts: { brick: 3, glass: 2, roof: 2, plank: 2, stone: 2, lantern: 1, flower: 1, star: 1 },
  plot: [], places: { robot: { passed: [] }, hawker: { passed: [] }, river: { passed: [] } }, ...extra,
});

/* a page with localStorage set before any script runs; collects console errors */
async function open(name, { device = { viewport: { width: 1280, height: 800 } }, storage = {}, url = URL_ } = {}) {
  const context = await browser.newContext({ ...device });
  await context.route('https://script.google.com/**', r => r.abort());
  await context.addInitScript(s => {
    if (sessionStorage.getItem('__seeded')) return;  // seed once, so a reload keeps what the game saved
    sessionStorage.setItem('__seeded', '1');
    localStorage.clear();
    for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v);
  }, storage);
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push('pageerror: ' + e.message));
  page.on('console', m => {
    if (m.type() !== 'error') return;
    if ((m.location()?.url || '').includes('script.google.com')) return;
    errors.push('console: ' + m.text());
  });
  await page.goto(url);
  await page.waitForFunction(() => window.__den && window.__den.ready, null, { timeout: 30000 });
  console.log(`\n${name}`);
  return { context, page, errors };
}
const den = (page, fn, arg) => page.evaluate(fn, arg);
const wait = ms => new Promise(r => setTimeout(r, ms));
const overlap = (a, b) => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

try {
  // ---------- 1. desktop, Willis ----------
  {
    const { context, page, errors } = await open('Desktop 1280x800, Willis', { storage: { denUser: 'willis' } });
    check('level is p1', await den(page, () => __den.level) === 'p1');
    check('Wala is the companion', await den(page, () => __den.companion) === 'wala');
    check('no level dialog for Willis', await page.locator('#levelDialog').isHidden());
    // earn a star block from the sample question by walking into the right answer
    const q = await den(page, () => __den.quiz);
    const ri = q.answers.findIndex(a => a.n === q.ans), right = q.answers[ri];
    const wrong = q.answers[ri === 0 ? 1 : ri - 1];
    await den(page, a => __den.walkTo(a.x, a.z), wrong);
    await page.waitForFunction(() => __den.hintVisible, null, { timeout: 60000 }).catch(() => {});
    check('a wrong answer shows the picture hint', await den(page, () => __den.hintVisible) && await page.locator('#hintPic .steps').count() === 1);
    check('a wrong answer earns nothing', await den(page, () => __den.save.counts.star) === 0);
    await page.screenshot({ path: path.join(shots, 'desktop-hint.png') });
    // step back out of the row first, so the walk to the right answer crosses no other answer
    await den(page, a => __den.walkTo(a.x, a.z + 2), right);
    await page.waitForFunction(a => Math.hypot(__den.player.x - a.x, __den.player.z - a.z - 2) < 0.3, right, { timeout: 60000 }).catch(() => {});
    await den(page, a => __den.walkTo(a.x, a.z), right);
    await page.waitForFunction(() => __den.save.counts.star === 1, null, { timeout: 60000 }).catch(() => {});
    console.log(`  (headless fps ${Math.round(await den(page, () => __den.fps))})`);
    check('the sample question awards 1 star block', await den(page, () => __den.save.counts.star) === 1);
    await page.screenshot({ path: path.join(shots, 'desktop.png') });
    check('build mode turns on', await den(page, () => __den.buildMode(true)) === true);
    await page.screenshot({ path: path.join(shots, 'desktop-build.png') });
    const placed = await den(page, p => __den.placeAt(p.x0 + 1, p.y0, p.z0 + 1, 'star'), PLOT);
    check('placeAt inside the plot puts a block there', placed === true && (await den(page, () => __den.save.plot.length)) === 1);
    await page.waitForFunction(p => __den.blockAt(p.x0 + 1, p.y0, p.z0 + 1) !== 0, PLOT, { timeout: 10000 }).catch(() => {});
    check('the block shows in the world', await den(page, p => __den.blockAt(p.x0 + 1, p.y0, p.z0 + 1), PLOT) !== 0);
    await page.reload();
    await page.waitForFunction(() => window.__den && window.__den.ready, null, { timeout: 30000 });
    check('a reload keeps it (save.plot.length === 1)', await den(page, () => __den.save.plot.length) === 1);
    check('the reloaded block is in the world', await den(page, p => __den.blockAt(p.x0 + 1, p.y0, p.z0 + 1), PLOT) !== 0);
    check('removeAt takes it back into the count', await den(page, p => { __den.buildMode(true); return __den.removeAt(p.x0 + 1, p.y0, p.z0 + 1); }, PLOT) === true
      && (await den(page, () => __den.save.counts.star)) === 1 && (await den(page, () => __den.save.plot.length)) === 0);
    // a place's onWalkInto fires once per walk-in (edge-triggered), and again only after leaving and coming back
    await den(page, () => {
      window.__walkCalls = 0; window.__placeLog = [];
      const mesh = { position: { x: 26.5, y: 6.5, z: 41.5 }, scale: { y: 1 }, geometry: { parameters: { height: 1 } } };
      __den.registerPlace({ id: 'dummy', anchor: { x: 26, z: 41 }, radius: 3, touchables: [mesh],
        enter() { __placeLog.push('enter'); }, leave() { __placeLog.push('leave'); }, update() {},
        onWalkInto(m) { if (m === mesh) window.__walkCalls++; } });
      __den.teleport(26.5, 41.5);
    });
    await wait(1500);
    check('a place becomes active near its anchor', await den(page, () => __den.activePlace) === 'dummy');
    check('onWalkInto fires once while standing on a touchable', await den(page, () => window.__walkCalls) === 1, String(await den(page, () => window.__walkCalls)));
    check('build mode is off while a place is active', await den(page, () => __den.buildMode(true)) === false);
    await den(page, () => __den.teleport(24.5, 41.5));
    await wait(800);
    await den(page, () => __den.teleport(26.5, 41.5));
    await wait(800);
    check('onWalkInto fires again after leaving and coming back', await den(page, () => window.__walkCalls) === 2, String(await den(page, () => window.__walkCalls)));
    await den(page, () => __den.teleport(20.5, 40.5));
    await wait(800);
    check('the place is left far from its anchor', await den(page, () => __den.activePlace) === null && JSON.stringify(await den(page, () => window.__placeLog)) === '["enter","leave"]');
    check('no console errors', errors.length === 0, errors.join(' | '));
    await context.close();
  }

  // ---------- 2. refusals and the paged hotbar ----------
  {
    const { context, page, errors } = await open('Refusals and paging (8 block types owned)', { storage: { denUser: 'willis', 'denIsland:willis': fullSave() } });
    await den(page, () => __den.buildMode(true));
    const out = await den(page, p => __den.placeAt(p.x0 - 1, p.y0, p.z0 + 2, 'brick'), PLOT);
    check('placing outside the plot is refused', out === false);
    check('a shake class shows', await page.locator('#hotbar.shake').count() === 1);
    await wait(700);
    check('placing above the plot height is refused', await den(page, p => __den.placeAt(p.x0 + 2, p.y0 + p.h, p.z0 + 2, 'brick'), PLOT) === false);
    check('removing an island block is refused', await den(page, p => __den.removeAt(p.x0 + 2, p.y0 - 1, p.z0 + 2), PLOT) === false);
    check('nothing was spent', await den(page, () => __den.save.counts.brick) === 3);
    check('build mode is off when asked', await den(page, () => __den.buildMode(false)) === false);
    check('placing with build mode off is refused', await den(page, p => __den.placeAt(p.x0 + 2, p.y0, p.z0 + 2, 'brick'), PLOT) === false);
    check('hotbar shows 5 slots', await page.locator('#hotbar .slot').count() === 5);
    check('page arrows show with more than 5 types', await page.locator('#pageNext').isVisible());
    await page.locator('#pageNext').click();
    const second = await page.locator('#hotbar .slot[data-type]').evaluateAll(els => els.map(e => e.dataset.type));
    check('the next page shows the other 3 types', JSON.stringify(second) === JSON.stringify(['lantern', 'flower', 'star']), JSON.stringify(second));
    check('each slot shows its count', (await page.locator('#hotbar .slot[data-type="lantern"] .n').textContent()) === '1');
    check('no console errors', errors.length === 0, errors.join(' | '));
    await context.close();
  }

  // ---------- 3. iPad, Megan ----------
  {
    const { context, page, errors } = await open('iPad (gen 7), Megan', { device: devices['iPad (gen 7)'], storage: { denUser: 'megan' } });
    check('level is p3', await den(page, () => __den.level) === 'p3');
    check('Flamecharge is the companion', await den(page, () => __den.companion) === 'flamecharge');
    check('the thumb-stick shows', await page.locator('#stick').isVisible());
    const before = await den(page, () => __den.player);
    const box = await page.locator('#stick').boundingBox();
    const cx = box.x + box.width / 2, cy = box.y + box.height / 2;
    const cdp = await context.newCDPSession(page);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: cx, y: cy }] });
    for (let k = 1; k <= 6; k++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: cx + k * 4, y: cy - k * 8 }] }); await wait(30); }
    await wait(1200);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    const after = await den(page, () => __den.player);
    const moved = Math.hypot(after.x - before.x, after.z - before.z);
    check('the thumb-stick moves the player', moved > 1, `moved ${moved.toFixed(2)}`);
    await wait(1500);
    const comp = await den(page, () => __den.companionPos);
    const gap = Math.hypot(comp.x - after.x, comp.z - after.z);
    check('Flamecharge follows', gap < 3.5, `gap ${gap.toFixed(2)}`);
    await page.screenshot({ path: path.join(shots, 'ipad.png') });
    check('no console errors', errors.length === 0, errors.join(' | '));
    await context.close();
  }

  // ---------- 4. guest ----------
  {
    const { context, page, errors } = await open('Guest (no denUser)', { storage: {} });
    check('the signpost dialog asks P1 or P3', await page.locator('#levelDialog').isVisible()
      && await page.locator('#levelDialog [data-level="p1"]').isVisible() && await page.locator('#levelDialog [data-level="p3"]').isVisible());
    await page.screenshot({ path: path.join(shots, 'guest-signpost.png') });
    await page.locator('#levelDialog [data-level="p3"]').click();
    check('choosing sets the level', await den(page, () => __den.level) === 'p3');
    check('the dialog closes', await page.locator('#levelDialog').isHidden());
    const saved = await den(page, () => JSON.parse(localStorage.getItem('denIsland:guest') || 'null'));
    check('denIsland:guest is written', saved && saved.level === 'p3');
    await page.locator('#signBtn').click();
    await page.locator('#levelDialog [data-level="p1"]').click();
    check('switching level keeps progress', await den(page, () => __den.level) === 'p1' && JSON.parse(await den(page, () => localStorage.getItem('denIsland:guest'))).level === 'p1');
    check('no console errors', errors.length === 0, errors.join(' | '));
    await context.close();
  }
  for (const who of ['daddy', 'mommy']) {
    const { context, page, errors } = await open(`Parent (${who})`, { storage: { denUser: who } });
    check('gets a level choice', await page.locator('#levelDialog').isVisible());
    check('no console errors', errors.length === 0, errors.join(' | '));
    await context.close();
  }

  // ---------- 5. corrupted save ----------
  {
    const { context, page, errors } = await open('Corrupted save', { storage: { denUser: 'willis', 'denIsland:willis': '{bad' } });
    check('loads with an empty plot', await den(page, () => __den.save.plot.length) === 0);
    check('level falls back to p1', await den(page, () => __den.level) === 'p1');
    check('no console errors', errors.length === 0, errors.join(' | '));
    await context.close();
  }

  // ---------- 6. phone 390x844 ----------
  {
    const phone = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true };
    const { context, page, errors } = await open('Phone 390x844, portrait', { device: phone, storage: { denUser: 'willis', 'denIsland:willis': fullSave() } });
    const ids = ['#hotbar', '#stick', '#signBtn', '#buildBtn'];
    const boxes = {};
    for (const id of ids) boxes[id] = await page.locator(id).boundingBox();
    check('all controls are on screen', ids.every(id => boxes[id] && boxes[id].x >= 0 && boxes[id].y >= 0 && boxes[id].x + boxes[id].width <= 390 && boxes[id].y + boxes[id].height <= 844), JSON.stringify(boxes));
    let clash = [];
    for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) if (overlap(boxes[ids[i]], boxes[ids[j]])) clash.push(ids[i] + '/' + ids[j]);
    check('hotbar, thumb-stick, signpost and build buttons do not overlap', clash.length === 0, clash.join(', '));
    check('each is at least 44 px high', ids.every(id => boxes[id].height >= 44), JSON.stringify(Object.fromEntries(ids.map(id => [id, boxes[id].height]))));
    const targets = await page.locator('button:visible, a:visible').evaluateAll(els => els.map(e => { const r = e.getBoundingClientRect(); return { id: e.id || e.className, w: r.width, h: r.height }; }));
    const small = targets.filter(t => t.w < 44 || t.h < 44);
    check('every tap target is at least 44 px', small.length === 0, JSON.stringify(small));
    await page.screenshot({ path: path.join(shots, 'phone.png') });
    await den(page, () => __den.buildMode(true));
    await page.locator('#hotbar .slot[data-type="brick"]').click();
    await page.screenshot({ path: path.join(shots, 'phone-build.png') });
    // a quick pinch over the plot in build mode must not end as a tap (no block placed, nothing spent)
    const c = await den(page, p => __den.project(p.x0 + 4, p.y0, p.z0 + 4), PLOT);
    // Pointer events are sent in one synchronous burst: headless Chromium handles CDP touches about a second apart, which
    // would hide the bug behind the 600 ms tap limit. Finger 1 moves and lifts first, then finger 2 lifts unmoved, quickly.
    const gesture = steps => page.evaluate(([steps, c]) => {
      const cv = document.getElementById('world');
      for (const [type, id, dx] of steps) cv.dispatchEvent(new PointerEvent(type, { pointerId: id, pointerType: 'touch', isPrimary: id === 1, clientX: c.x + dx, clientY: c.y, bubbles: true }));
    }, [steps, c]);
    await gesture([['pointerdown', 1, -30], ['pointerdown', 2, 30], ['pointermove', 1, -55], ['pointerup', 1, -55], ['pointerup', 2, 30]]);
    await wait(600);
    check('a quick pinch in build mode places nothing', await den(page, () => __den.save.plot.length) === 0 && await den(page, () => __den.save.counts.brick) === 3);
    // control: a plain tap at the same spot does build
    await gesture([['pointerdown', 3, 30], ['pointerup', 3, 30]]);
    await wait(600);
    check('a plain tap there does place a block', await den(page, () => __den.save.plot.length) === 1, JSON.stringify(await den(page, () => __den.save.plot)));
    check('no console errors', errors.length === 0, errors.join(' | '));
    await context.close();
  }

  const LOW = URL_ + '?q=low';   // the Robot Path runs are long: the lighter renderer keeps headless Chromium moving
  // ---------- 7. Robot Path: Willis plays a whole stage ----------
  const inPlace = (page, ph) => page.waitForFunction(p => window.__den.place && window.__den.place.phase === p, ph, { timeout: 60000 });
  const askingQ = (page, qi) => page.waitForFunction(q => window.__den.place && window.__den.place.phase === 'ask' && window.__den.place.qIndex === q, qi, { timeout: 60000 });
  const starLog = (page, who) => page.evaluate(w => ((JSON.parse(localStorage.getItem('denStars:' + w)) || {}).log || []).map(e => e.key), who);
  {
    const { context, page, errors } = await open('Robot Path, Willis (desktop)', { storage: { denUser: 'willis' }, url: LOW });
    await den(page, () => __den.teleport(36.5, 36.5));
    await page.waitForFunction(() => __den.activePlace === 'robot', null, { timeout: 15000 });
    check('the Robot Path becomes the active place', await den(page, () => __den.activePlace) === 'robot');
    check('the ambient robot is taken over (one robot on the track)', await den(page, () => __den.ambientRobotHeld) === true);
    check('build mode is blocked on the Robot Path', await den(page, () => __den.buildMode(true)) === false);
    await askingQ(page, 0);
    let ph = await den(page, () => __den.place);
    check('three gates, one right', ph.gates.length === 3 && ph.gates.filter(g => g.right).length === 1);
    check('P1 stage 1 asks a sum within 10', /^\d+ [+−] \d+ = \?$|^\d+ \+ \? = \d+$/.test(ph.prompt) && ph.stage === 1, ph.prompt);
    check('a boss comes last (21 questions)', ph.total === 21);
    await den(page, () => __den.setCam(0.3, 0.7, 9));
    await wait(400);
    await page.screenshot({ path: path.join(shots, 'robot-path-desktop.png') });
    // a wrong gate, walked into for real: the hint shows and nothing is earned
    const wrong = ph.gates.find(g => !g.right);
    await den(page, g => __den.walkTo(g.x, g.z), wrong);
    await page.waitForFunction(() => __den.hintVisible, null, { timeout: 30000 });
    ph = await den(page, () => __den.place);
    check('a wrong gate shows the picture hint', ph.hintShowing && ph.attempts === 1);
    check('a wrong gate earns no stone', await den(page, () => __den.save.counts.stone) === 0);
    await page.screenshot({ path: path.join(shots, 'robot-path-hint.png') });
    // tapping again while the hint shows must not score or skip it
    const again = await den(page, () => [__den.placeAct('answer', 'wrong'), __den.placeAct('answer', 'right'), __den.placeAct('answer', 'right')]);
    ph = await den(page, () => __den.place);
    check('answers while the hint shows are refused', JSON.stringify(again) === '[false,false,false]' && ph.attempts === 1 && ph.qIndex === 0 && await den(page, () => __den.save.counts.stone) === 0);
    await page.locator('#hintOk').click();
    check('the hint closes', !(await den(page, () => __den.hintVisible)));
    // the right gate, walked into for real, counts a half
    const right = ph.gates.find(g => g.right);
    await den(page, g => __den.walkTo(g.x, g.z), right);
    await askingQ(page, 1);
    ph = await den(page, () => __den.place);
    check('the right answer after the hint counts as second try', ph.outcomes.waves[0][0] === 'second');
    check('the right answer awards a stone block', await den(page, () => __den.save.counts.stone) === 1);
    // a double answer in one frame scores once
    const dbl = await den(page, () => [__den.placeAct('answer', 'right'), __den.placeAct('answer', 'right')]);
    await askingQ(page, 2);
    check('two answers at once score only once', JSON.stringify(dbl) === '[true,false]' && await den(page, () => __den.save.counts.stone) === 2, JSON.stringify(dbl));
    // the rest of the stage with the robot sped up
    await den(page, () => __den.placeAct('speed', 8));
    for (let q = 2; q < 21; q++) {
      await askingQ(page, q);
      if (q === 20) check('the last question is the boss, on a bigger robot', (await den(page, () => __den.place)).robot.boss === true && (await den(page, () => __den.place)).boss === true);
      if (q === 20) { await den(page, () => __den.placeAct('speed', 1)); await page.screenshot({ path: path.join(shots, 'robot-path-boss.png') }); }
      await den(page, () => __den.placeAct('answer', 'right'));
    }
    await inPlace(page, 'done');
    const sv = await den(page, () => __den.save);
    check('stage 1 is saved as passed', sv.places.robot.passed.includes(1), JSON.stringify(sv.places.robot));
    check('a stone block for every right answer (21)', sv.counts.stone === 21, String(sv.counts.stone));
    check('the stage reward is 5 blocks', sv.counts.brick === 5, JSON.stringify(sv.counts));
    check('the star bonus key is in DenStars storage', (await starLog(page, 'willis')).includes('bonus:games/den-island/index.html:robot-stage-1'));
    check('...and was banked once', (await starLog(page, 'willis')).filter(k => k === 'bonus:games/den-island/index.html:robot-stage-1').length === 1);
    // the next round is stage 2, and passing stage 1 again is not rewarded twice
    await page.waitForFunction(() => __den.place && __den.place.stage === 2, null, { timeout: 15000 });
    check('after a pass the next stage starts', (await den(page, () => __den.place)).stage === 2);
    await den(page, () => __den.teleport(24.5, 40.5));
    await wait(800);
    check('leaving gives the ambient robot back', await den(page, () => __den.ambientRobotHeld) === false && await den(page, () => __den.activePlace) === null);
    check('no console errors', errors.length === 0, errors.join(' | '));
    await context.close();
  }

  // ---------- 8. Robot Path: failing a stage, and a second wrong answer ----------
  {
    const { context, page, errors } = await open('Robot Path, a missed boss', { storage: { denUser: 'willis' }, url: LOW });
    await den(page, () => __den.teleport(36.5, 36.5));
    await page.waitForFunction(() => __den.activePlace === 'robot', null, { timeout: 15000 });
    await den(page, () => __den.placeAct('speed', 8));
    await askingQ(page, 0);
    // two wrong answers in a row: the right gate lights up, the robot does not count, and the walk on goes through
    await den(page, () => __den.placeAct('answer', 'wrong'));
    await page.locator('#hintOk').click();
    await wait(1000);
    await den(page, () => __den.placeAct('answer', 'wrong'));
    {
      const ph = await den(page, () => __den.place);
      check('a second wrong answer is a miss that still lets the robot go on', ph.attempts === 2 && ph.phase === 'ask');
    }
    await page.locator('#hintOk').click();
    await den(page, () => __den.placeAct('answer', 'right'));
    await askingQ(page, 1);
    check('the missed robot earned no stone', await den(page, () => __den.save.counts.stone) === 0 && (await den(page, () => __den.place)).outcomes.waves[0][0] === 'missed');
    for (let q = 1; q < 21; q++) {
      await askingQ(page, q);
      if (q === 20) { await den(page, () => __den.placeAct('answer', 'wrong')); await page.locator('#hintOk').click(); await wait(1000); await den(page, () => __den.placeAct('answer', 'wrong')); await page.locator('#hintOk').click(); await den(page, () => __den.placeAct('answer', 'right')); }
      else await den(page, () => __den.placeAct('answer', 'right'));
    }
    await inPlace(page, 'done');
    const r = (await den(page, () => __den.place)).last;
    check('a stopped-boss miss means the stage is not passed', r && r.passed === false && (await den(page, () => __den.save.places.robot.passed)).length === 0, JSON.stringify(r));
    check('no star bonus is banked', (await starLog(page, 'willis')).length === 0);
    await page.waitForFunction(() => __den.place && __den.place.phase !== 'done' && __den.place.stage === 1 && __den.place.qIndex <= 0, null, { timeout: 15000 });
    check('the same stage starts again', (await den(page, () => __den.place)).stage === 1);
    check('no console errors', errors.length === 0, errors.join(' | '));
    await context.close();
  }

  // ---------- 9. Robot Path: Megan, times tables ----------
  {
    const { context, page, errors } = await open('Robot Path, Megan (iPad)', { device: devices['iPad (gen 7)'], storage: { denUser: 'megan' }, url: LOW });
    await den(page, () => __den.teleport(36.5, 36.5));
    await page.waitForFunction(() => __den.activePlace === 'robot', null, { timeout: 15000 });
    await askingQ(page, 0);
    const ph = await den(page, () => __den.place);
    check('Megan starts at her stage 1 (RobotQ stage 3)', ph.stage === 1 && ph.storeStage === 5);
    check('the first question is a times-table fact', /×|÷/.test(ph.prompt), ph.prompt);
    check('Flamecharge is still her companion', await den(page, () => __den.companion) === 'flamecharge');
    await den(page, () => __den.setCam(0.3, 0.7, 9));
    await wait(400);
    await page.screenshot({ path: path.join(shots, 'robot-path-ipad.png') });
    check('no console errors', errors.length === 0, errors.join(' | '));
    await context.close();
  }
  // a guest and a parent can play it too; a parent's stars bank through DenStars
  {
    const { context, page, errors } = await open('Robot Path, daddy (parent)', { storage: { denUser: 'daddy', 'denIsland:daddy': fullSave({ level: 'p1' }) }, url: LOW });
    await den(page, () => __den.teleport(36.5, 36.5));
    await page.waitForFunction(() => __den.activePlace === 'robot', null, { timeout: 15000 });
    await den(page, () => __den.placeAct('speed', 8));
    for (let q = 0; q < 21; q++) { await askingQ(page, q); await den(page, () => __den.placeAct('answer', 'right')); }
    await inPlace(page, 'done');
    check('a parent can pass a stage', (await den(page, () => __den.save.places.robot.passed)).includes(1));
    check('and the parent banks the stars (beta user)', (await starLog(page, 'daddy')).includes('bonus:games/den-island/index.html:robot-stage-1'));
    check('no console errors', errors.length === 0, errors.join(' | '));
    await context.close();
  }
  {
    const { context, page, errors } = await open('Robot Path, guest (no stars account)', { storage: { 'denIsland:guest': fullSave({ level: 'p1' }) }, url: LOW });
    await den(page, () => __den.teleport(36.5, 36.5));
    await page.waitForFunction(() => __den.activePlace === 'robot', null, { timeout: 15000 });
    await den(page, () => __den.placeAct('speed', 8));
    for (let q = 0; q < 21; q++) { await askingQ(page, q); await den(page, () => __den.placeAct('answer', 'right')); }
    await inPlace(page, 'done');
    check('a guest passes the stage and no star is banked', (await den(page, () => __den.save.places.robot.passed)).includes(1) && !(await page.evaluate(() => Object.keys(localStorage).some(k => k.startsWith('denStars:')))));
    check('no console errors', errors.length === 0, errors.join(' | '));
    await context.close();
  }

  // ---------- 10. Robot Path on a phone ----------
  {
    const phone = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true };
    const { context, page, errors } = await open('Robot Path, phone 390x844', { device: phone, storage: { denUser: 'willis' }, url: LOW });
    await den(page, () => __den.teleport(36.5, 36.5));
    await page.waitForFunction(() => __den.activePlace === 'robot', null, { timeout: 15000 });
    await askingQ(page, 0);
    await den(page, () => __den.setCam(0.3, 0.8, 11));
    await wait(500);
    await page.screenshot({ path: path.join(shots, 'robot-path-phone.png') });
    await den(page, () => __den.placeAct('answer', 'wrong'));
    await page.waitForFunction(() => __den.hintVisible, null, { timeout: 10000 });
    await wait(300);
    const ids = ['#hint', '#hotbar', '#stick', '#signBtn'];
    const boxes = {};
    for (const id of ids) boxes[id] = await page.locator(id).boundingBox();
    let clash = [];
    for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) if (boxes[ids[i]] && boxes[ids[j]] && overlap(boxes[ids[i]], boxes[ids[j]])) clash.push(ids[i] + '/' + ids[j]);
    check('the hint does not cover the hotbar or the thumb-stick', clash.length === 0, clash.join(', ') + ' ' + JSON.stringify(boxes));
    const okBox = await page.locator('#hintOk').boundingBox();
    check('the hint OK button is at least 44 px', okBox && okBox.width >= 44 && okBox.height >= 44);
    await page.screenshot({ path: path.join(shots, 'robot-path-phone-hint.png') });
    check('no console errors', errors.length === 0, errors.join(' | '));
    await context.close();
  }
} catch (e) {
  failed++;
  console.log('  FAIL (exception) ' + (e && e.stack || e));
} finally {
  await browser.close();
  server.kill();
}
console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
}  // !SKIP
