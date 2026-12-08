/* Wala's Bridge Builder (Willis, P1): the game screens. Maths is in questions.js (pure, tested), words are the
   story team's content.js, and the shared pad, hints, saving and stars are in ../shared/den-games-ui.js.
   5 rivers of 6 gaps; no timer and no losing. A wrong plank falls in with a splash, Wala wobbles, a picture hint
   shows, and Willis tries again. Building 5 points' worth (1 first try, ½ after the hint) crosses the river.
   Crossing a river for the first time banks a 3-star Den bonus: key bonus:games/bridge-builder/index.html:river-<n>. */
(() => {
  'use strict';
  const Q = window.BridgeQ, G = window.DenGame, core = window.DenGameCore;
  const CONTENT = window.BRIDGE_CONTENT || { lines: {}, hints: {} };
  const W = (CONTENT.lines && CONTENT.lines.wala) || {}, C = (CONTENT.lines && CONTENT.lines.chowdie) || {}, H = CONTENT.hints || {};
  const $ = id => document.getElementById(id), esc = G.esc, el = G.el;
  const PATH = 'games/bridge-builder/index.html';
  const saved = G.store('Bridge'), T = G.timers();
  const rng = core.rngFrom((Date.now() ^ (Math.random() * 2 ** 31)) >>> 0);
  const one = (list, fallback) => Array.isArray(list) && list.length ? list[Math.floor(rng() * list.length)] : (list || fallback || '');
  const test = /[?&]test\b/.test(location.search);
  /* Wala is the Den's crew picture, posed in code: 'walk' bobs, 'wobble' rocks on a wrong plank, 'cheer' hops with a sparkle */
  const wala = (pose) => { const s = el('span', 'walapose pose-' + pose); s.appendChild(G.pic('../../img/crew/wala.webp', '🐨', 'Wala')); return s; };
  let plankArt = false; { const im = new Image(); im.onload = () => { plankArt = true; }; im.src = 'art/plank.webp'; }
  const put = (id, node) => { $(id).innerHTML = ''; $(id).appendChild(node); };

  /* ---- title ---- */
  function showTitle() {
    T.clear(); game = null; input = null;
    ['play', 'end'].forEach(id => $(id).hidden = true); $('title').hidden = false;
    put('introWala', wala('cheer'));
    $('welcome').textContent = W.welcome || 'Can you help me build the bridge?';
    const st = saved.get(), passed = st.passed || [];
    $('plankCount').textContent = st.built || 0;
    const ol = $('rivers'); ol.innerHTML = '';
    Q.RIVERS.forEach((r, k) => {
      const li = document.createElement('li'), b = document.createElement('button'); b.type = 'button';
      const open = k === 0 || passed.includes(r.river - 1), done = passed.includes(r.river);
      b.innerHTML = `<b>River ${r.river}${done ? ' ✓' : ''}</b>${esc(r.title)}${open ? '' : '<br><small>🔒 Cross the river before</small>'}`;
      b.disabled = !open; if (done) b.classList.add('done'); b.onclick = () => start(r.river);
      li.appendChild(b); ol.appendChild(li);
    });
  }

  /* ---- a river: 6 gaps ---- */
  let game = null, input = null;
  function start(river) {
    T.clear();
    game = { river, qs: Q.round(river, rng), k: 0, outcomes: [], tries: 0, busy: false };
    $('title').hidden = true; $('end').hidden = true; $('play').hidden = false;
    $('riverName').textContent = `River ${river} · ${Q.RIVERS[river - 1].title}`;
    $('chowdie').innerHTML = G.chowdie(false);
    const bg = new Image(); $('river').style.backgroundImage = ''; $('river').classList.remove('has-art');
    bg.onload = () => { $('river').style.backgroundImage = `url(${bg.src})`; $('river').classList.add('has-art'); };
    bg.src = `art/river-${river}.webp`;
    next();
  }
  const current = () => game && game.k < game.qs.length ? game.qs[game.k] : null;
  const say = t => { $('say').innerHTML = t; };
  function progress() { $('progress').textContent = game.qs.map((_, k) => k < game.outcomes.length ? { first: '★', second: '☆', missed: '✗' }[game.outcomes[k]] : k === game.k ? '●' : '○').join(' '); }

  /* planks laid in the gap, to scale: lengths in units, the gap is `whole` units wide */
  function lay(lengths, whole, labels = true) {
    const laid = $('laid'); laid.className = 'laid'; laid.innerHTML = '';
    if (!labels) { const total = lengths.reduce((a, b) => a + b, 0); laid.style.width = Math.min(100, 100 * total / whole) + '%'; } else laid.style.width = '';
    for (const n of lengths) {
      const b = el('div', 'bplank', labels && n >= 1 && whole <= 25 ? String(n) : '');
      if (labels) { b.style.width = (100 * n / whole) + '%'; if (plankArt) b.classList.add('art'); }
      else b.classList.add(n === 10 ? 'ten' : 'one');  // tens and ones: ten-planks marked in units, one-planks kept big enough to see
      laid.appendChild(b);
    }
  }
  function under(icon, n) {
    const u = $('under'); u.innerHTML = '';
    if (icon) for (let k = 0; k < n; k++) { const d = el('div', 'u', icon); d.style.width = (100 / n) + '%'; u.appendChild(d); }
  }
  /* what is already on the river before Willis answers */
  function scene(q) {
    const p = q.params; under(null);
    $('river').classList.remove('cross', 'wobble');
    if (q.kind === 'add_three') { $('gapLen').textContent = '?'; lay(p.planks, q.answer); }
    else if (q.kind === 'equal_planks') { $('gapLen').textContent = '?'; lay(Array(p.planks).fill(p.each), q.answer); }
    else if (q.kind === 'measure_units') { $('gapLen').textContent = '?'; lay([], 1); under(p.icon, p.length); }
    else if (q.kind === 'measure_cm') {  // the ruler starts a little before the gap (as a real one would), the gap spans s to s+n
      $('gapLen').textContent = '?'; lay([], 1);
      const s0 = p.ruler_start_cm, s1 = p.ruler_end_cm, r0 = Math.max(0, s0 - 1), r1 = s1 + 1, n = s1 - s0, w = 100 * (r1 - r0) / n;
      const r = el('div', 'rulerwrap', G.rulerSvg(r0, r1)); r.style.width = w + '%'; r.style.marginLeft = (-100 * (s0 - r0) / n) + '%'; $('under').appendChild(r);
    }
    else if (q.kind === 'tens_ones_read') { $('gapLen').textContent = '?'; lay([...Array(p.tens).fill(10), ...Array(p.ones).fill(1)], q.answer, false); }
    else { $('gapLen').textContent = `${p.gap} units`; lay([], 1); }
  }

  function next() {
    if (game.k >= game.qs.length) return finish();
    const q = current(); game.tries = 0; game.busy = false; $('hint').hidden = true;
    put('wala', wala('walk')); put('walaFace', wala('walk'));
    scene(q);
    $('ask').textContent = q.prompt;
    say(q.input === 'tray' ? `Tap ${q.need === 2 ? 'two' : 'three'} planks, then tap Build.` : q.input === 'tens' ? 'Add ten-planks and one-planks, then tap Build.' : 'Type the number, then tap Build.');
    G.reader.say(q.prompt);
    input = q.input === 'tray' ? trayInput(q) : q.input === 'tens' ? tensInput() : G.pad($('work'), { kind: 'number', maxDigits: q.maxDigits, onChange: ready });
    ready(); progress();
  }
  function ready() { const v = input && input.value(); $('buildBtn').disabled = game.busy || v == null; }

  /* the tray: tap planks to pick them (tap again to put one back); Build needs exactly the right number */
  function trayInput(q) {
    const host = $('work'); host.innerHTML = '';
    const tray = el('div', 'tray'), picked = [];
    q.params.tray.forEach((n, i) => {
      const b = el('button', '', `<span class="plank" style="--n:${n}"></span><b>${n}</b>`); b.type = 'button';
      b.setAttribute('aria-label', `plank ${n} units`); b.setAttribute('aria-pressed', 'false');
      b.onclick = () => { const at = picked.indexOf(i);
        if (at >= 0) picked.splice(at, 1); else if (picked.length < q.need) picked.push(i);
        tray.querySelectorAll('button').forEach((x, j) => x.setAttribute('aria-pressed', String(picked.includes(j)))); ready(); };
      tray.appendChild(b);
    });
    host.appendChild(tray);
    return { value: () => picked.length === q.need ? picked.slice() : null,
      clear() { picked.length = 0; tray.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', 'false')); } };
  }
  /* tens and ones: a pile of planks (not drawn to scale, so the gap doesn't give the answer away) */
  function tensInput() {
    const host = $('work'); host.innerHTML = '';
    const pile = el('div', 'pile'), keys = el('div', 'tenkeys'), laid = [];
    const paint = () => { pile.innerHTML = laid.map(n => `<span class="plank ${n === 10 ? 'ten' : 'one'}"></span>`).join(''); pile.setAttribute('aria-label', `${laid.filter(n => n === 10).length} ten-planks and ${laid.filter(n => n === 1).length} one-planks`); ready(); };
    const key = (html, label, fn) => { const b = el('button', '', html); b.type = 'button'; b.setAttribute('aria-label', label); b.onclick = fn; keys.appendChild(b); };
    key('+ <span class="plank ten"></span>', 'Add a ten-plank', () => { if (laid.length < 40) laid.push(10); paint(); });
    key('+ <span class="plank one"></span>', 'Add a one-plank', () => { if (laid.length < 40) laid.push(1); paint(); });
    key('⌫', 'Take one away', () => { laid.pop(); paint(); });
    host.append(pile, keys); paint();
    return { value: () => laid.length ? { tens: laid.filter(n => n === 10).length, ones: laid.filter(n => n === 1).length } : null,
      clear() { laid.length = 0; paint(); } };
  }

  $('buildBtn').onclick = () => {
    const q = current(); if (!q || !input || game.busy) return;
    const r = input.value(); if (r == null) return;
    game.tries++;
    const right = Q.check(q, r);
    if (q.input === 'tray') lay(r.map(i => q.params.tray[i]), q.params.gap);
    if (q.input === 'tens') lay([...Array(r.tens).fill(10), ...Array(r.ones).fill(1)], q.params.gap, false);
    if (right) {
      game.busy = true; $('buildBtn').disabled = true; $('hint').hidden = true;
      if (q.input === 'number') $('gapLen').textContent = `${q.answer} ${q.kind === 'measure_units' ? q.params.unit : q.kind === 'measure_cm' ? 'cm' : 'units'}`;
      const st = saved.get(); st.built = (st.built || 0) + 1; saved.set(st); $('plankCount').textContent = st.built;
      const p = one(W.praise, 'Yay! The plank fits!'); say(`<b>${esc(p)}</b> ${esc(one(C.cheer))}`); G.reader.say(p);
      put('walaFace', wala('cheer')); $('river').classList.add('cross');
      game.outcomes.push(game.tries === 1 ? 'first' : 'second'); game.k++;
      T.later(next, test ? 300 : 2200);
    } else {
      splash();
      if (game.tries === 1) {
        const h = Q.hint(q, r), line = (H[h.key] && H[h.key].wala) || 'Look at the picture and try once more.';
        G.drawHint($('hint'), h.picture, { artDir: 'art' });
        say(`${esc(one(W.wobble))} <b>${esc(line)}</b>`); G.reader.say(line);
        input.clear(); ready();
      } else {
        game.busy = true; $('buildBtn').disabled = true;
        say(`Good try! Here's how: <b>${esc(Q.answerText(q))}</b>.`); G.reader.say(Q.answerText(q));
        T.later(() => { if (q.input === 'tray') lay(q.answer, q.params.gap); else if (q.input === 'tens') lay([...Array(q.answer.tens).fill(10), ...Array(q.answer.ones).fill(1)], q.params.gap, false);
          else $('gapLen').textContent = String(q.answer); }, test ? 0 : 1000);
        game.outcomes.push('missed'); game.k++;
        T.later(next, test ? 300 : 3600);
      }
    }
  };
  function splash() {
    const laid = $('laid'), river = $('river');
    if (laid.children.length && current().input !== 'number') laid.classList.add('fall');
    river.classList.remove('wobble'); void river.offsetWidth; river.classList.add('wobble');
    put('wala', wala('wobble')); put('walaFace', wala('wobble'));
    T.later(() => { if (game && !game.busy) { put('wala', wala('walk')); put('walaFace', wala('walk')); } }, test ? 200 : 1400);  // back on her feet
    const s = el('div', 'splash'); s.appendChild(G.pic('art/splash.webp', '💦')); $('river').appendChild(s); T.later(() => s.remove(), 1100);
  }

  /* ---- end of the river ---- */
  function finish() {
    T.clear();
    const res = core.score(game.outcomes), passed = res.points >= Q.PASS, st = saved.get();
    st.passed = st.passed || [];
    const first = passed && !st.passed.includes(game.river);
    if (first) st.passed.push(game.river);
    st.best = st.best || {}; st.best[game.river] = Math.max(st.best[game.river] || 0, res.points); saved.set(st);
    $('play').hidden = true; $('end').hidden = false; put('endWala', wala(passed ? 'cheer' : 'walk'));
    $('endSay').textContent = passed ? one(W.river_clear, 'We crossed the river!') : one(W.river_retry, 'Try again with me!').replace(/\{points\}|\{right\}/g, res.points);
    $('score').innerHTML = `${res.points} points from ${res.of} gaps${passed ? ' 🎉' : ` · ${Q.PASS} points cross the river`}`;
    G.reader.say($('endSay').textContent);
    if (first) G.bankStars(PATH, 'river-' + game.river, `Wala's Bridge Builder · river ${game.river} (${Q.RIVERS[game.river - 1].title})`);
  }

  $('againBtn').onclick = () => start(game ? game.river : 1);
  $('menuBtn').onclick = showTitle;
  $('quitBtn').onclick = showTitle;
  $('readBtn').setAttribute('aria-pressed', String(G.reader.on));
  $('readBtn').onclick = () => { $('readBtn').setAttribute('aria-pressed', String(G.reader.toggle())); const q = current(); if (q) G.reader.say(q.prompt); };
  if (test) window.BridgeTest = { pending: () => T.pending, current };
  showTitle();
})();
