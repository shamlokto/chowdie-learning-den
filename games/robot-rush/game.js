/* Baddie's Robot Rush (Megan, P2–P3): the game screens. Maths is in questions.js (pure, tested), words are the
   story team's content.js, and the shared pad, hints, saving and stars are in ../shared/den-games-ui.js.
   A stage is 3 waves of robots (6, 6, 8) and a boss robot. Wave 1 waits; in waves 2 and 3 each robot marches to the
   Den (about 25 s, then 20 s), and a wrong answer halves its speed. A robot is missed after two wrong answers or when
   it reaches the Den; the game never ends early. The boss robot waits and asks a two-step word problem.
   Finishing a stage for the first time banks a 3-star Den bonus: key bonus:games/robot-rush/index.html:stage-<n>. */
(() => {
  'use strict';
  const Q = window.RobotQ, G = window.DenGame, core = window.DenGameCore;
  const CONTENT = window.ROBOT_CONTENT || { lines: {}, hints: {} };
  const B = (CONTENT.lines && CONTENT.lines.baddie) || {}, C = (CONTENT.lines && CONTENT.lines.chowdie) || {}, H = CONTENT.hints || {};
  const $ = id => document.getElementById(id), esc = G.esc;
  const PATH = 'games/robot-rush/index.html';
  const saved = G.store('Robot'), T = G.timers();
  const rng = core.rngFrom((Date.now() ^ (Math.random() * 2 ** 31)) >>> 0);
  const one = (list, fallback) => Array.isArray(list) && list.length ? list[Math.floor(rng() * list.length)] : (list || fallback || '');
  const test = /[?&]test\b/.test(location.search);
  const MARCH = [0, 25, 20];            // seconds for a robot to reach the Den, per wave (0 = waits)
  const START = 100, END = 22;          // robot's place along the lane, 0–100 (the Den is on the left)

  /* ---- the art team's pictures (art/ART.md). Each one is used only once it has loaded; until then the game draws
     its own robots and lane, so a missing file never breaks a stage. The sum sits on the robot's chest panel:
     PANEL gives that panel's box in each picture, as % of the picture (left, top, width, height). */
  const PANEL = { 'robot-1': [38, 46, 30, 20], 'robot-2': [33, 42, 33, 14], 'robot-3': [31, 55, 34, 21],
    'robot-4': [35, 33, 33, 16], 'robot-boss': [30, 38, 37, 24] };
  const art = {};
  const load = (name, done) => { const img = new Image(); img.onload = () => { art[name] = img.src; if (done) done(); }; img.src = `art/${name}.webp`; };
  [...Object.keys(PANEL), 'robot-sleep', 'shield'].forEach(n => load(n));
  load('path', () => $('lane').classList.add('art'));
  load('title', () => { $('banner').style.backgroundImage = `url("${art.title}")`; $('banner').hidden = false; });
  function dress(bot, name) {   // put picture `name` on the robot, or keep the drawn robot if it hasn't loaded
    const box = PANEL[name], pic = $('robotPic');
    if (!art[name] || !box) { pic.removeAttribute('src'); return; }
    bot.classList.add('art'); pic.src = art[name];
    ['--px', '--py', '--pw', '--ph'].forEach((v, i) => bot.style.setProperty(v, box[i] + '%'));
  }
  function asleep(bot) {         // a stopped robot powers down inside a soft bubble
    if (!bot.classList.contains('art')) return;
    if (art['robot-sleep']) $('robotPic').src = art['robot-sleep'];
    if (art.shield) $('shield').src = art.shield;
  }

  /* ---- title ---- */
  function showTitle() {
    stopMarch(); T.clear(); game = null; pad = null;
    ['play', 'end'].forEach(id => $(id).hidden = true); $('title').hidden = false;
    $('introBaddie').innerHTML = G.baddie(false);
    $('intro').textContent = `${one(B.intro, 'My robots are coming!')} ${C.welcome || ''}`.trim();
    const st = saved.get(), passed = st.passed || [];
    $('boltCount').textContent = st.stopped || 0;
    const ol = $('stages'); ol.innerHTML = '';
    Q.STAGES.forEach((s, k) => {
      const li = document.createElement('li'), b = document.createElement('button'); b.type = 'button';
      const open = k === 0 || passed.includes(s.stage - 1), done = passed.includes(s.stage);
      b.innerHTML = `<b>Stage ${s.stage} · ${s.level}${done ? ' ✓' : ''}</b>${esc(s.title)}${open ? '' : '<br><small>🔒 Finish the stage before</small>'}`;
      b.disabled = !open; if (done) b.classList.add('done'); b.onclick = () => start(s.stage);
      li.appendChild(b); ol.appendChild(li);
    });
  }

  /* ---- a stage ---- */
  let game = null, pad = null, raf = 0;
  function start(stage) {
    stopMarch(); T.clear();
    const r = Q.round(stage, rng);
    game = { stage, waves: r.waves, boss: r.boss, w: 0, k: 0, outcomes: [[], [], []], bossOutcome: null, tries: 0, busy: false };
    $('title').hidden = true; $('end').hidden = true; $('play').hidden = false;
    $('stageName').textContent = `Stage ${stage} · ${Q.STAGES[stage - 1].title}`;
    $('chowdie').innerHTML = G.chowdie(false); $('baddie').innerHTML = G.baddie(false);
    baddieSay(one(B.intro)); next();
  }
  const current = () => !game ? null : game.w < 3 ? game.waves[game.w][game.k] : game.bossOutcome ? null : game.boss;
  const say = t => { $('say').innerHTML = t; };
  const baddieSay = t => { $('baddieSay').textContent = t || ''; };

  function progress() {
    const mark = o => ({ first: '★', second: '☆', missed: '✗' }[o]);
    const parts = game.waves.map((w, wi) => w.map((_, k) => wi < game.w || (wi === game.w && k < game.k) ? mark(game.outcomes[wi][k])
      : wi === game.w && k === game.k ? '●' : '○').join(''));
    parts.push(game.bossOutcome ? mark(game.bossOutcome) : game.w === 3 ? '◉' : '◎');
    $('progress').textContent = parts.join(' · ');
    $('progress').setAttribute('aria-label', `Wave ${Math.min(game.w + 1, 3)} of 3${game.w === 3 ? ', boss robot' : ''}`);
  }

  function next() {
    stopMarch();
    if (game.w < 3 && game.k >= game.waves[game.w].length) { game.w++; game.k = 0; }
    if (game.w === 3 && game.bossOutcome) return finish();
    const q = current(), boss = game.w === 3;
    game.tries = 0; game.busy = false; game.speed = 0; $('hint').hidden = true;
    const bot = $('robot'); bot.className = 'robot' + (boss ? ' boss' : ''); bot.style.setProperty('--p', START);
    $('shield').removeAttribute('src'); dress(bot, boss ? 'robot-boss' : `robot-${(game.w * 2 + game.k) % 4 + 1}`);
    $('panel').textContent = boss ? '2 steps' : q.prompt;
    $('wave').textContent = boss ? 'Boss robot!' : `Wave ${game.w + 1} · robot ${game.k + 1} of ${game.waves[game.w].length}`;
    $('word').hidden = !boss; if (boss) $('word').textContent = q.prompt;
    if (boss) baddieSay(one(B.boss_appears));
    else if (game.k === 0 && game.w > 0) baddieSay(game.w === 1 ? 'Wave 2! Now my robots march!' : 'Wave 3! Faster, my robots!');
    say(boss ? 'Read it slowly: two steps. Type the final answer.' : game.w === 0 ? 'Type the answer and tap Zap. This wave waits for you.' : 'Type the answer and tap Zap before the robot reaches the Den.');
    G.reader.say(boss ? q.prompt : q.prompt.replace('×', 'times').replace('÷', 'divided by').replace('?', 'what'));
    pad = G.pad($('work'), { kind: 'number', maxDigits: q.maxDigits, onChange: v => { $('zapBtn').disabled = v == null || game.busy; } });
    progress();
    if (!boss && MARCH[game.w]) march(MARCH[game.w]);
  }

  /* the marching robot: position comes from the time spent, so a slow device doesn't change the rules */
  function march(seconds) {
    game.pos = START; game.speed = (START - END) / seconds;   // % per second
    let last = performance.now();
    const step = now => {
      const dt = Math.min(0.25, (now - last) / 1000); last = now;
      game.pos -= game.speed * dt; $('robot').style.setProperty('--p', game.pos);
      if (game.pos <= END) return reached();
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
  }
  function stopMarch() { if (raf) cancelAnimationFrame(raf); raf = 0; }
  function reached() {
    stopMarch(); if (!game || game.busy) return;
    const q = current(); game.busy = true; $('zapBtn').disabled = true;
    baddieSay(one(gotAway())); say(`That robot reached the Den! It was <b>${esc(q.prompt.replace('?', q.answer))}</b>. On to the next one.`);
    G.reader.say('The answer was ' + q.answer);
    record('missed'); T.later(next, test ? 300 : 2800);
  }

  const gotAway = () => (B.wrong || []).filter(t => !/slow|try again/i.test(t));  // Baddie's lines when a robot gets past
  function record(how) {
    if (game.w < 3) { game.outcomes[game.w].push(how); game.k++; } else game.bossOutcome = how;
  }

  $('zapBtn').onclick = () => {
    const q = game && current(); if (!q || !pad || game.busy) return;
    const r = pad.value(); if (r == null) return;
    game.tries++;
    if (Q.check(q, r)) {
      stopMarch(); game.busy = true; $('zapBtn').disabled = true;
      $('robot').classList.add('zapped'); asleep($('robot')); $('hint').hidden = true;
      const st = saved.get(); st.stopped = (st.stopped || 0) + 1; saved.set(st); $('boltCount').textContent = st.stopped;
      const p = one(C.praise, 'Zap! Robot stopped!'); say(`<b>${esc(p)}</b>`); G.reader.say(p); baddieSay(one(B.robot_stopped));
      $('chowdie').innerHTML = G.chowdie(true); $('baddie').innerHTML = G.baddie(true);
      record(game.tries === 1 ? 'first' : 'second');
      T.later(() => { $('chowdie').innerHTML = G.chowdie(false); $('baddie').innerHTML = G.baddie(false); next(); }, test ? 300 : 1400);
    } else if (game.tries === 1) {
      const h = Q.hint(q, r), lines = H[h.key] || {};
      G.drawHint($('hint'), h.picture, { artDir: 'art' });
      const enc = (C.encourage || []).filter(t => game.speed || !/slow/i.test(t));  // only mention slowing when the robot marches
      if (game.speed) { game.speed /= 2; $('robot').classList.add('slow'); }
      say(`${esc(one(enc))} <b>${esc(lines.chowdie || 'Look at the picture and try once more.')}</b>`);
      baddieSay(lines.baddie || one(B.wrong)); G.reader.say(lines.chowdie || '');
      pad.clear();
    } else {
      stopMarch(); game.busy = true; $('zapBtn').disabled = true;
      const shown = q.boss ? q.answer : q.prompt.replace('?', q.answer);
      say(`Good try! The answer was <b>${esc(shown)}</b>.${q.boss ? '' : ' That robot slips past.'}`); baddieSay(one(gotAway()));
      G.reader.say('The answer was ' + q.answer);
      record('missed'); T.later(next, test ? 300 : 3200);
    }
  };

  /* ---- end of the stage ---- */
  function finish() {
    stopMarch(); T.clear();
    const res = Q.result({ waves: game.outcomes, boss: game.bossOutcome }), st = saved.get();
    st.passed = st.passed || [];
    const first = res.passed && !st.passed.includes(game.stage);
    if (first) st.passed.push(game.stage);
    st.best = st.best || {}; st.best[game.stage] = Math.max(st.best[game.stage] || 0, res.points); saved.set(st);
    $('play').hidden = true; $('end').hidden = false; $('endBaddie').innerHTML = G.baddie(res.passed);
    $('endSay').textContent = res.passed ? one(B.stage_clear, 'You beat my robots!') : one(B.stage_retry, 'Try again!');
    const why = res.passed ? ' 🎉' : res.points < Q.PASS ? ` · ${Q.PASS} points in wave 3 open the next stage` : ' · stop the boss robot to open the next stage';
    $('score').innerHTML = `Wave 3: ${res.points} points from ${res.of} robots · boss robot ${res.bossStopped ? 'stopped ✓' : 'got away'} · ${res.allStopped} robots stopped${why}`;
    G.reader.say($('endSay').textContent);
    if (first) G.bankStars(PATH, 'stage-' + game.stage, `Baddie's Robot Rush · stage ${game.stage} (${Q.STAGES[game.stage - 1].title})`);
  }

  $('againBtn').onclick = () => start(game ? game.stage : 1);
  $('menuBtn').onclick = showTitle;
  $('quitBtn').onclick = showTitle;
  $('readBtn').setAttribute('aria-pressed', String(G.reader.on));
  $('readBtn').onclick = () => { $('readBtn').setAttribute('aria-pressed', String(G.reader.toggle())); const q = current(); if (q) G.reader.say(q.prompt); };
  if (test) window.RobotTest = { pending: () => T.pending, current, state: () => game && { w: game.w, k: game.k, pos: game.pos, speed: game.speed, outcomes: game.outcomes, boss: game.bossOutcome } };
  showTitle();
})();
