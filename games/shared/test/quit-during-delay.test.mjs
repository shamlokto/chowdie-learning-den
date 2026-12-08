// Quitting during a delay, in all three games (a real browser).   Run:  node --test games/shared/test/quit-during-delay.test.mjs
// After a right answer or a missed question each game waits a moment, then moves on. If the child taps Stop/Close in that
// moment, or starts again, the old step must never run: no error, no end screen over the title, no wiped answer.
// Needs Playwright (skipped when it isn't installed). Serves the repo itself; nothing is sent to the Star Bank.
import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { chromium = null; }
const ROOT = path.resolve(new URL('../../..', import.meta.url).pathname);
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.json': 'application/json', '.png': 'image/png' };

const GAMES = [
  { dir: 'hawker-stall', user: 'megan', hook: 'HawkerTest', open: '#stages ol li:nth-child(1) button', quit: '#quitBtn', act: '#serveBtn', wait: 2000 },
  { dir: 'robot-rush', user: 'megan', hook: 'RobotTest', open: '#stages li:nth-child(1) button', quit: '#quitBtn', act: '#zapBtn', wait: 2000 },
  { dir: 'bridge-builder', user: 'willis', hook: 'BridgeTest', open: '#rivers li:nth-child(1) button', quit: '#quitBtn', act: '#buildBtn', wait: 2000 },
];

test('quitting or restarting during a delay never lets an old step run', { skip: !chromium && 'Playwright is not installed' }, async () => {
  const server = http.createServer((req, res) => {
    const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
  });
  await new Promise(r => server.listen(0, r));
  const base = `http://localhost:${server.address().port}/games`;
  const browser = await chromium.launch();
  try {
    for (const g of GAMES) {
      const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
      await ctx.route('https://script.google.com/**', r => r.abort());
      await ctx.addInitScript(u => localStorage.setItem('denUser', u), g.user);
      const page = await ctx.newPage(), errors = [];
      page.on('pageerror', e => errors.push(e.message));
      await page.goto(`${base}/${g.dir}/index.html?test`);
      const answer = async (right) => {  // answer the current question through the real buttons
        const q = await page.evaluate(h => JSON.parse(JSON.stringify(window[h].current())), g.hook);
        if (q.input === 'tray') {
          const t = q.params.tray, used = []; const ix = right ? q.answer.map(v => { const i = t.findIndex((x, k) => x === v && !used.includes(k)); used.push(i); return i; })
            : (() => { for (let i = 0; i < t.length; i++) for (let j = i + 1; j < t.length; j++) for (let k = j + 1; k < t.length; k++) { const s = q.need === 2 ? [i, j] : [i, j, k]; if (s.reduce((a, x) => a + t[x], 0) !== q.params.gap) return s; } })();
          for (const i of ix) await page.click(`#work .tray button:nth-child(${i + 1})`);
        } else {
          const v = right ? q.answer : (typeof q.answer === 'number' ? q.answer + 1 : null);
          if (q.input === 'divide') { const a = right ? q.answer : { each: q.answer.each + 1, left: 0 }; for (const ch of String(a.each)) await page.click(`#work .pad button[aria-label="${ch}"]`); if (String(a.each).length < q.maxDigits) await page.click('#work .pad button[aria-label="Next box"]'); for (const ch of String(a.left)) await page.click(`#work .pad button[aria-label="${ch}"]`); }
          else for (const ch of String(v)) await page.click(`#work .pad button[aria-label="${ch}"]`);
        }
        await page.click(g.act);
      };
      const screens = () => page.evaluate(() => ['title', 'play', 'end'].filter(id => !document.getElementById(id).hidden));

      // 1. right answer, then quit straight away
      await page.click(g.open); await answer(true);
      assert.ok(await page.evaluate(h => window[h].pending(), g.hook) > 0, `${g.dir}: a delayed step is waiting`);
      await page.click(g.quit); await page.waitForTimeout(g.wait);
      assert.deepEqual(await screens(), ['title'], `${g.dir}: only the title shows after quitting`);
      assert.equal(await page.evaluate(h => window[h].pending(), g.hook), 0, `${g.dir}: no step left waiting`);

      // 2. two wrong answers (a miss), then quit straight away
      await page.click(g.open); await answer(false); await answer(false);
      await page.click(g.quit); await page.waitForTimeout(g.wait);
      assert.deepEqual(await screens(), ['title'], `${g.dir}: only the title after quitting on a miss`);

      // 3. right answer, quit, start again and type a digit: the old step must not wipe it or move on
      await page.click(g.open); await answer(true); await page.click(g.quit); await page.click(g.open);
      const before = await page.evaluate(h => JSON.stringify(window[h].current()), g.hook);
      const first = await page.$('#work .pad button[aria-label="1"]') ? '#work .pad button[aria-label="1"]' : '#work button:not(:disabled)';
      await page.click(first); const typed = await page.evaluate(() => document.getElementById('work').innerHTML);
      await page.waitForTimeout(g.wait);
      assert.equal(await page.evaluate(h => JSON.stringify(window[h].current()), g.hook), before, `${g.dir}: still on the same question`);
      assert.equal(await page.evaluate(() => document.getElementById('work').innerHTML), typed, `${g.dir}: the typed answer is kept`);
      assert.deepEqual(await screens(), ['play']);

      assert.deepEqual(errors, [], `${g.dir}: no page errors`);
      await ctx.close();
    }
  } finally { await browser.close(); server.close(); }
});
