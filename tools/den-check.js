#!/usr/bin/env node
// den-check: verifies decks listed in docs/curriculum/levels.json.
// Manifest fields per deck: path, level, subject, title, status ("live"|"planned"),
//   kind:"page"     optional; not a slide deck, so only exists + hub-card + loads without page errors are checked.
//   card:"<path>"    optional; this deck has no hub card of its own: it is opened from that page (a series map), which has the card.
//   parent:"<path>" optional; a chapter of a serial that is opened from its series page: the hub card of that page counts.
//   quiz:"runtime"  optional; quiz options are built at runtime, so zero parsed quiz literals is not a failure
//                   (any literals that do parse are still checked).
// Usage: node tools/den-check.js [--planned] [--self-test] [--hub] [deck paths...]
//   --hub  checks the hub's level sections and Primary 2 archive (5 checks), then exits.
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


// ---- voice coverage: every line a deck says aloud must have a pre-made clip ----
async function checkVoice(browser, deck, file) {
  const html = fs.readFileSync(file, 'utf8');
  if (!/<script src="\.\.\/audio\/[^"]+\.js">/.test(html)) return [];  // this deck has no pre-made voices
  const { playSlide } = require('./den-play.js');
  const url = 'file://' + file;
  const ctx = await browser.newContext(), p = await ctx.newPage();
  await p.route(/^https:\/\/(script\.google\.com|cdn\.jsdelivr\.net)\//, (r) => r.abort());
  await p.route((u) => u.protocol === 'file:', (r) => (r.request().isNavigationRequest() && r.request().frame() === p.mainFrame() && r.request().url().split('#')[0] !== url) ? r.abort() : r.continue());
  await p.addInitScript(() => {
    window.__caps = []; window.__denCap = { push: (l) => window.__caps.push(l) };
    window.SpeechSynthesisUtterance = function (t) { this.text = t; };
    const ss = window.speechSynthesis;
    for (const [k, v] of [['getVoices', () => []], ['speak', () => {}], ['cancel', () => {}]]) Object.defineProperty(ss, k, { value: v });
    HTMLMediaElement.prototype.play = function () { return Promise.resolve(); };
  });
  await p.clock.install();
  const tick = async (ms) => { for (let i = 0; i < 30; i++) { try { await p.clock.runFor(ms); return; } catch (e) {} } };
  await p.goto(url);
  await tick(500);
  await p.evaluate(() => { const b = document.getElementById('read'); if (b && b.getAttribute('aria-pressed') !== 'true') b.click(); });
  const n = await p.evaluate(() => document.querySelectorAll('#dots button').length);
  const caps = async () => p.evaluate(() => window.__caps.length);
  for (let k = 0; k < n; k++) await playSlide(p, k, tick, caps);
  const res = await p.evaluate(() => {
    const clips = window.DEN_AUDIO, seen = new Set(), miss = [];
    for (const l of window.__caps) {
      for (const part of denParts(l.s.replace(/\s+/g, ' ').trim())) {
        const key = denKey(l.who, part);
        if (seen.has(key)) continue; seen.add(key);
        if (!clips || !clips.has(key)) miss.push(part);
      }
    }
    return { total: seen.size, miss };
  });
  await ctx.close();
  return res.miss.map((m) => `no voice clip for "${m.slice(0, 90)}"`);
}

// opts.skip: list of check names to skip (self-test uses it for hub-card)
async function checkDeck(browser, deck, hub, opts = {}) {
  const skip = opts.skip || [];
  const failures = [];
  const fail = (check, detail) => failures.push(`FAIL ${deck.path} ${check} ${detail}`);
  const file = path.join(ROOT, deck.path);
  if (!fs.existsSync(file)) { fail('exists', 'file not found'); return failures; }
  if (!skip.includes('hub-card') && !hub.has(deck.card || deck.path) && !(deck.parent && hub.has(deck.parent))) fail('hub-card', `no <a class="deck-card"> in index.html${deck.card ? ' for ' + deck.card : ''}`);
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
  if (!page && !skip.includes('voice')) {
    try { for (const f of await checkVoice(browser, deck, file)) fail('voice', f); }
    catch (e) { fail('voice', e.message.split('\n')[0]); }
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


// ---- --hub: levels per child and the Primary 2 archive (index.html) ----
const http = require('http');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml', '.css': 'text/css' };
function serve() { // stickers.html fetch()es index.html, which file:// pages may not do
  return new Promise((res) => {
    const s = http.createServer((q, r) => {
      const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0].split('#')[0]));
      if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
      r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); r.end(fs.readFileSync(f));
    }).listen(0, '127.0.0.1', () => res(s));
  });
}
const USER_LEVEL = { willis: 'p1', megan: 'p3' };
const RANK = { p1: 0, p3: 1, all: 2, p2: 3 };

async function hubPage(browser, base, user, hash = '', width = 1280) {
  const ctx = await browser.newContext({ viewport: { width, height: 900 }, reducedMotion: 'reduce' });
  await ctx.route(/^https:\/\/script\.google\.com\//, (r) => r.abort());
  if (user) await ctx.addInitScript((u) => { try { if (!localStorage.getItem('denUser')) localStorage.setItem('denUser', u); } catch (e) {} }, user);
  const page = await ctx.newPage();
  await page.goto(base + '/index.html' + hash, { waitUntil: 'load' });
  await page.waitForTimeout(300);
  return { ctx, page };
}

// Visual order of a panel's level blocks: each visible section (outside the archive) plus the archive itself, top to bottom
const PANEL_ORDER = () => [...document.querySelectorAll('.subject-panel')].map((p) => ({
  panel: p.dataset.panel, hidden: p.hidden,
  items: [...p.querySelectorAll(':scope > .curriculum-section, :scope > details.level-archive')]
    .filter((e) => getComputedStyle(e).display !== 'none')
    .map((e) => ({ level: e.matches('details') ? 'p2' : e.dataset.level, id: e.id || 'archive', top: e.getBoundingClientRect().top })).sort((a, b) => a.top - b.top),
}));

async function hubCheck() {
  const fails = [];
  const fail = (c, d) => fails.push(`FAIL hub ${c} ${d}`);
  const manifest = readManifest();
  const live = manifest.filter((d) => d.status === 'live');
  const server = await serve();
  const base = 'http://127.0.0.1:' + server.address().port;
  const browser = await chromium.launch();
  try {
    // 1. order of sections per user
    for (const user of ['willis', 'megan', 'daddy', null]) {
      const { ctx, page } = await hubPage(browser, base, user, '#search');
      const panels = await page.evaluate(PANEL_ORDER);
      const lvl = USER_LEVEL[user];
      let checked = 0;
      for (const p of panels) {
        if (p.hidden || !p.items.length) continue;
        const seq = p.items.map((i) => i.level);
        const bad = (m) => fail('order', `${user || 'no user'} in ${p.panel}: ${m} [${seq.join(',')}]`);
        if (seq.includes('p2') && seq[seq.length - 1] !== 'p2') bad('archive is not last');
        if (lvl) {
          if (seq.includes(lvl) && seq[0] !== lvl) bad(`first section is not ${lvl}`);
          if (seq.includes(lvl)) checked++;
          const rest = seq.filter((l) => l !== lvl).map((l) => RANK[l]);
          if (rest.some((v, i) => i && v < rest[i - 1])) bad('rest is not p1, p3, all, archive');
        } else {
          const r = seq.map((l) => RANK[l]);
          if (r.some((v, i) => i && v < r[i - 1])) bad('not in order p1, p3, all, archive');
          checked++;
        }
      }
      if (!checked) fail('order', `${user || 'no user'}: no panel had sections to check`);
      if (lvl && (await page.evaluate(() => document.body.dataset.userLevel)) !== lvl) fail('order', `${user}: body[data-user-level] is not ${lvl}`);
      await ctx.close();
    }
    // 2. archive closed by default, holds every p2 card
    {
      const { ctx, page } = await hubPage(browser, base, 'daddy', '#maths');
      const r = await page.evaluate(() => ({
        details: [...document.querySelectorAll('details.level-archive')].map((d) => ({ open: d.open, hasAttr: d.hasAttribute('open'), panel: d.closest('.subject-panel') && d.closest('.subject-panel').dataset.panel, last: d.parentElement.lastElementChild === d })),
        inside: [...document.querySelectorAll('details.level-archive a.deck-card')].map((a) => a.getAttribute('href').split('#')[0]),
        outside: [...document.querySelectorAll('a.deck-card')].filter((a) => !a.closest('details.level-archive')).map((a) => a.getAttribute('href').split('#')[0]),
        sections: [...document.querySelectorAll('section.curriculum-section')].filter((s) => !['p1', 'p2', 'p3', 'all'].includes(s.dataset.level)).map((s) => s.id),
      }));
      if (!r.details.length) fail('archive', 'no details.level-archive');
      for (const d of r.details) {
        if (d.open || d.hasAttr) fail('archive', `${d.panel} archive is open by default`);
        if (!d.last) fail('archive', `${d.panel} archive is not last in its panel`);
      }
      for (const s of r.sections) fail('archive', `section #${s} has no valid data-level`);
      for (const d of live.filter((x) => x.level === 'p2')) {
        if (!r.inside.includes(d.path)) fail('archive', `${d.path} is a p2 deck but has no card inside the archive`);
        if (r.outside.includes(d.path)) fail('archive', `${d.path} p2 card also sits outside the archive`);
      }
      for (const href of r.inside) { const m = manifest.find((x) => x.path === href); if (m && m.level !== 'p2') fail('archive', `${href} is level ${m.level} but sits in the archive`); }
      await ctx.close();
    }
    // 3. a stored p2 star event shows in bank.html and stickers.html
    {
      const deck = 'maths/p2-deck01.html';
      const title = manifest.find((d) => d.path === deck).title;
      const { ctx, page } = await hubPage(browser, base, 'willis', '');
      const ev = { id: 'hubtest1', ts: Date.now(), type: 'attempt', key: deck + '#q1', ok: true, stars: 1, guess: 1, synced: true, deck, note: title + ' · Star check' };
      const bonus = { id: 'hubtest2', ts: Date.now(), type: 'bonus', kind: 'deck', key: 'bonus:' + deck + ':deck', deck, stars: 3, guess: 3, synced: true, note: title + ' · whole deck' };
      await page.evaluate(([e, b]) => localStorage.setItem('denStars:willis', JSON.stringify({ log: [e, b] })), [ev, bonus]);
      await page.goto(base + '/bank.html', { waitUntil: 'load' });
      await page.waitForTimeout(1500);
      const hist = await page.locator('#hist').innerText();
      if (!hist.includes(title)) fail('stars', `bank.html does not show the stored star event for ${deck}`);
      await page.goto(base + '/stickers.html', { waitUntil: 'load' });
      await page.waitForTimeout(1500);
      const got = await page.evaluate((t) => [...document.querySelectorAll('li.stk')].filter((l) => l.textContent.replace(/Not yet:/, '').trim() === t).map((l) => !l.classList.contains('locked')), title);
      if (!got.length) fail('stars', `stickers.html does not list a sticker for ${deck}`);
      else if (!got.includes(true)) fail('stars', `stickers.html lists the ${deck} sticker but it is not earned`);
      await ctx.close();
    }
    // 4. search finds a card inside the archive, opens it, and the card navigates
    {
      const { ctx, page } = await hubPage(browser, base, 'daddy', '#search');
      await page.fill('#deckSearchInput', 'fractions');
      await page.waitForTimeout(200);
      const card = page.locator('details.level-archive a.deck-card:visible').filter({ hasText: /fractions/i }).first();
      if (!(await card.count())) fail('search', 'no visible archive card for "fractions"');
      else {
        const open = await card.evaluate((a) => a.closest('details').open);
        if (!open) fail('search', 'archive stayed closed although a hit is inside it');
        const href = await card.getAttribute('href');
        await Promise.all([page.waitForNavigation({ waitUntil: 'load' }), card.click()]);
        if (!page.url().endsWith(href.split('#')[0])) fail('search', `clicking the hit went to ${page.url()}, expected ${href}`);
      }
      await ctx.close();
      // clearing the search closes the archive again
      const c2 = await hubPage(browser, base, 'daddy', '#search');
      await c2.page.fill('#deckSearchInput', 'fractions');
      await c2.page.fill('#deckSearchInput', '');
      if (await c2.page.evaluate(() => [...document.querySelectorAll('details.level-archive')].some((d) => d.open))) fail('search', 'archive stayed open after clearing the search');
      await c2.ctx.close();
    }
    // 5. index.html#maths opens Maths with the archive closed
    {
      const { ctx, page } = await hubPage(browser, base, 'daddy', '#maths');
      const r = await page.evaluate(() => {
        const p = document.querySelector('[data-panel="maths"]'), d = p && p.querySelector('details.level-archive');
        return { shown: !!p && !p.hidden && getComputedStyle(p).display !== 'none', subject: document.body.classList.contains('subject-view'), others: [...document.querySelectorAll('.subject-panel')].filter((x) => x !== p && !x.hidden).length, archive: !!d, open: d && d.open, vis: d && d.getBoundingClientRect().height > 0 };
      });
      if (!r.shown || !r.subject) fail('hash', '#maths did not open the Maths panel');
      if (r.others) fail('hash', '#maths also shows other panels');
      if (!r.archive) fail('hash', 'Maths panel has no archive');
      else { if (r.open) fail('hash', 'Maths archive is open after #maths'); if (!r.vis) fail('hash', 'Maths archive summary is not visible'); }
      await ctx.close();
    }
  } finally {
    await browser.close();
    server.close();
  }
  fails.forEach((l) => console.log(l));
  console.log(`hub: 5 checks, ${fails.length} failures`);
  return fails.length;
}

(async () => {
  const args = process.argv.slice(2);
  if (args.includes('--hub')) process.exit((await hubCheck()) ? 1 : 0);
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
