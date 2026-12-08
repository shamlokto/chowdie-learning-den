#!/usr/bin/env node
// den-check: verifies decks listed in docs/curriculum/levels.json.
// Manifest fields per deck: path, level, subject, title, status ("live"|"planned"),
//   kind:"page"     optional; not a slide deck, so only exists + hub-card + loads without page errors are checked.
//   quiz:"runtime"  optional; quiz options are built at runtime, so zero parsed quiz literals is not a failure
//                   (any literals that do parse are still checked).
// Usage: node tools/den-check.js [--planned] [--self-test] [deck paths...]
const fs = require('fs');
const path = require('path');
const { chromium } = require(fs.existsSync('/opt/node-tools/node_modules/playwright') ? '/opt/node-tools/node_modules/playwright' : 'playwright');

const ROOT = path.resolve(__dirname, '..');
const WIDTHS = [1280, 375];
const IGNORED_ERR = /char data|character data/i;

function readManifest() {
  return JSON.parse(fs.readFileSync(path.join(ROOT, 'docs/curriculum/levels.json'), 'utf8')).decks;
}

function hubCards() {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const set = new Set();
  const re = /<a class="deck-card" href="([^"]+)"/g;
  let m;
  while ((m = re.exec(html))) set.add(m[1].split('#')[0]);
  return set;
}

const Q = `'(?:[^'\\\\]|\\\\.)*'|"(?:[^"\\\\]|\\\\.)*"`;
const QUIZ_RE = new RegExp(`options:\\s*\\[((?:\\s*(?:${Q})\\s*,?)*)\\]\\s*,\\s*answer:\\s*(${Q})`, 'g');
const unq = (s) => s.slice(1, -1).replace(/\\(.)/g, (_, c) => (c === 'n' ? '\n' : c));

function checkQuiz(html, runtime) {
  const out = [];
  let parsed = 0;
  let m;
  QUIZ_RE.lastIndex = 0;
  while ((m = QUIZ_RE.exec(html))) {
    const opts = (m[1].match(new RegExp(Q, 'g')) || []).map(unq);
    const ans = unq(m[2]);
    parsed++;
    if (!opts.includes(ans)) out.push(`answer '${ans}' not in options [${opts.join('|')}]`);
    const dup = opts.filter((o, i) => opts.indexOf(o) !== i);
    if (dup.length) out.push(`duplicate options '${[...new Set(dup)].join("','")}' in [${opts.join('|')}]`);
  }
  if (parsed === 0 && !runtime && html.includes('options:[')) out.push('contains options:[ but no quiz literal could be parsed');
  out.parsed = parsed;
  return out;
}

function checkStarsLast(html) {
  const tags = html.match(/<script\b[^>]*>/gi) || [];
  if (!tags.length) return 'no script tags';
  const last = tags[tags.length - 1];
  if (!/src="(\.\.\/)?stars\.js"/.test(last)) return `last script is ${last}`;
  return null;
}

async function checkSlides(browser, file, width) {
  const fails = [];
  const ctx = await browser.newContext({ viewport: { width, height: 800 }, reducedMotion: 'reduce' });
  const page = await ctx.newPage();
  await page.route(/^https:\/\/(script\.google\.com|cdn\.jsdelivr\.net)\//, (r) => r.abort());
  page.on('pageerror', (e) => { if (!IGNORED_ERR.test(e.message)) fails.push(`page error: ${e.message.split('\n')[0]}`); });
  page.on('requestfailed', (r) => {
    const u = r.url();
    if (u.startsWith('file:') && !/\.mp4(\?|$)/i.test(u)) fails.push(`failed request ${path.relative(ROOT, decodeURIComponent(u.replace('file://', '')))}`);
  });
  await page.goto('file://' + file, { waitUntil: 'load' });
  await page.waitForTimeout(300);
  const n = await page.locator('#dots button').count();
  if (!n) fails.push('no slide buttons in #dots');
  const measure = () => page.evaluate(() => {
    const st = document.getElementById('stage');
    if (!st) return ['no #stage'];
    const sr = st.getBoundingClientRect();
    const bad = [];
    st.querySelectorAll('text').forEach((t) => {
      const r = t.getBoundingClientRect();
      if (r.width <= 0) return;
      if (r.left < sr.left - 2 || r.right > sr.right + 2 || r.bottom > sr.bottom + 2) {
        bad.push(`"${(t.textContent || '').trim().slice(0, 30)}" l=${r.left.toFixed(0)} r=${r.right.toFixed(0)} b=${r.bottom.toFixed(0)} vs stage ${sr.left.toFixed(0)}..${sr.right.toFixed(0)}x${sr.bottom.toFixed(0)}`);
      }
    });
    return bad;
  });
  for (let k = 0; k < n; k++) {
    await page.evaluate((i) => document.querySelectorAll('#dots button')[i].click(), k);
    await page.waitForTimeout(300);
    for (const b of await measure()) fails.push(`slide ${k + 1} text outside stage: ${b}`);
  }
  await ctx.close();
  return fails.map((f) => `@${width} ${f}`);
}

// opts.skip: list of check names to skip (self-test uses it for hub-card)
async function checkDeck(browser, deck, hub, opts = {}) {
  const skip = opts.skip || [];
  const failures = [];
  const fail = (check, detail) => failures.push(`FAIL ${deck.path} ${check} ${detail}`);
  const file = path.join(ROOT, deck.path);
  if (!fs.existsSync(file)) { fail('exists', 'file not found'); return failures; }
  if (!skip.includes('hub-card') && !hub.has(deck.path)) fail('hub-card', 'no <a class="deck-card"> in index.html');
  const html = fs.readFileSync(file, 'utf8');
  const page = deck.kind === 'page';
  if (!page) {
    const qz = checkQuiz(html, deck.quiz === 'runtime');
    if (opts.verbose) console.log(`INFO ${deck.path} quiz literals parsed: ${qz.parsed}`);
    for (const d of qz) fail('quiz', d);
    const sl = checkStarsLast(html);
    if (sl) fail('stars-last', sl);
  }
  if (page) {
    const ctx = await browser.newContext({ reducedMotion: 'reduce' });
    const p = await ctx.newPage();
    p.on('pageerror', (e) => { if (!IGNORED_ERR.test(e.message)) fail('slides', `page error: ${e.message.split('\n')[0]}`); });
    await p.route(/^https:\/\/(script\.google\.com|cdn\.jsdelivr\.net)\//, (r) => r.abort());
    await p.goto('file://' + file);
    await p.waitForTimeout(300);
    await ctx.close();
  } else {
    for (const w of WIDTHS) {
      try {
        for (const f of await checkSlides(browser, file, w)) fail('slides', f);
      } catch (e) { fail('slides', `@${w} ${e.message.split('\n')[0]}`); }
    }
  }
  return failures;
}

async function run(decks, { planned = false, skip = [], verbose = false } = {}) {
  const hub = hubCards();
  const browser = await chromium.launch();
  const all = [];
  let count = 0;
  for (const d of decks) {
    if (d.status === 'planned' && !planned && !decks.explicit) continue;
    count++;
    const f = await checkDeck(browser, d, hub, { skip, verbose });
    f.forEach((l) => console.log(l));
    all.push(...f);
  }
  await browser.close();
  console.log(`${count} decks, ${all.length} failures`);
  return all.length;
}

async function selfTest() {
  const src = fs.readFileSync(path.join(ROOT, 'maths/p2-deck01.html'), 'utf8');
  const m = /answer:\s*'([^']*)'/.exec(src);
  if (!m) throw new Error('self-test: no quiz answer found in maths/p2-deck01.html');
  const good = '_selftest-good.html', bad = '_selftest-bad.html';
  const lines = [];
  const orig = console.log;
  let ok = true;
  try {
    fs.writeFileSync(path.join(ROOT, 'maths', good), src);
    fs.writeFileSync(path.join(ROOT, 'maths', bad), src.replace(m[0], "answer:'__not_an_option__'"));
    const run1 = async (name) => {
      lines.length = 0;
      console.log = (s) => lines.push(String(s));
      const n = await run([{ path: 'maths/' + name, status: 'live' }], { skip: ['hub-card'] });
      console.log = orig;
      return { n, out: lines.slice() };
    };
    const g = await run1(good);
    const b = await run1(bad);
    const assert = (c, msg) => { if (!c) { ok = false; orig('SELF-TEST FAIL: ' + msg); } };
    assert(g.n === 0, 'unchanged deck should pass, got: ' + g.out.join(' / '));
    assert(b.n > 0 && b.out.some((l) => /^FAIL .* quiz /.test(l)), 'broken deck should print FAIL quiz, got: ' + b.out.join(' / '));
    orig(ok ? 'self-test passed' : 'self-test failed');
  } finally {
    console.log = orig;
    fs.rmSync(path.join(ROOT, 'maths', good), { force: true });
    fs.rmSync(path.join(ROOT, 'maths', bad), { force: true });
  }
  return ok ? 0 : 1;
}

(async () => {
  const args = process.argv.slice(2);
  if (args.includes('--self-test')) process.exit(await selfTest());
  const planned = args.includes('--planned');
  const paths = args.filter((a) => !a.startsWith('--'));
  let decks = readManifest();
  if (paths.length) {
    decks = paths.map((p) => decks.find((d) => d.path === p) || { path: p, status: 'live' });
    decks.explicit = true;
  } else if (!planned) {
    decks = decks.filter((d) => d.status === 'live');
  }
  process.exit((await run(decks, { planned, verbose: args.includes('--verbose') })) ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
