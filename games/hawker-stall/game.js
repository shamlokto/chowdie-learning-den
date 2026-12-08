/* Chowdie's Hawker Stall (Megan, P2–P3): the game screens. Maths is in questions.js (pure, tested), words are the
   story team's content.js, and the shared pads, hints, saving and stars are in ../shared/den-games-ui.js.
   Finishing a stage for the first time banks a 3-star Den bonus: key bonus:games/hawker-stall/index.html:stage-<n>. */
(() => {
  'use strict';
  const Q = window.HawkerQ, G = window.DenGame, core = window.DenGameCore;
  const CONTENT = window.HAWKER_CONTENT || { dishes: [], customers: [], lines: {} }, L = CONTENT.lines || {};
  const $ = id => document.getElementById(id), esc = G.esc;
  const PATH = 'games/hawker-stall/index.html';
  const saved = G.store('Hawker');
  const rng = core.rngFrom((Date.now() ^ (Math.random() * 2 ** 31)) >>> 0);
  const one = list => Array.isArray(list) ? list[Math.floor(rng() * list.length)] : (list || '');

  /* Chowdie's line for each hint (content.js lines.hint; the rest from the story team's content.json until content.js carries them) */
  const HINT_LINE = {
    multiply: "Ones first, then tens, then hundreds. Don't forget to carry!",
    remainder_too_big: 'The leftover must be smaller than the number of plates. Can every plate get one more?',
    two_step_one_step: "That's step 1 done! Now use that answer for step 2.",
  };
  const hintLine = key => (L.hints && L.hints[key]) || (L.hint && L.hint[key]) || HINT_LINE[key] || 'Look at the picture and try once more.';
  const FACES = ['🧔🏻', '👩🏻', '🧕🏽', '👦🏻', '👧🏾', '👴🏾'];  // placeholders until the customers' pictures are agreed

  /* ---- title ---- */
  function showTitle() {
    ['play', 'end'].forEach(id => $(id).hidden = true); $('title').hidden = false;
    $('introChowdie').innerHTML = G.chowdie(true);
    $('welcome').textContent = L.welcome || 'Welcome to our hawker stall!';
    const st = saved.get(), passed = st.passed || [];
    $('coinCount').textContent = st.coins || 0;
    const ol = $('stages'); ol.innerHTML = '';
    Q.STAGES.forEach((s, k) => {
      const li = document.createElement('li'), b = document.createElement('button'); b.type = 'button';
      const open = k === 0 || passed.includes(s.stage - 1), done = passed.includes(s.stage);
      b.innerHTML = `<b>Stage ${s.stage} · ${s.level}${done ? ' ✓' : ''}</b>${esc(s.title)}${open ? '' : '<br><small>🔒 Finish the stage before</small>'}`;
      b.disabled = !open; if (done) b.classList.add('done'); b.onclick = () => start(s.stage);
      li.appendChild(b); ol.appendChild(li);
    });
  }

  /* ---- a stage: 8 customers ---- */
  let game = null, pad = null;
  function start(stage) {
    game = { stage, qs: Q.round(stage, rng), k: 0, outcomes: [], tries: 0, coins: 0, who: null };
    $('title').hidden = true; $('end').hidden = true; $('play').hidden = false;
    $('stageName').textContent = `Stage ${stage} · ${Q.STAGES[stage - 1].title}`;
    $('chowdie').innerHTML = G.chowdie(false);
    next();
  }
  function progress() { $('progress').textContent = game.qs.map((_, k) => k < game.outcomes.length ? { first: '★', second: '☆', missed: '✗' }[game.outcomes[k]] : k === game.k ? '●' : '○').join(' '); }
  function next() {
    if (game.k >= game.qs.length) return finish();
    const q = game.qs[game.k]; game.tries = 0; $('hint').hidden = true;
    let c; do { c = Math.floor(rng() * Math.max(1, CONTENT.customers.length)); } while (CONTENT.customers.length > 1 && c === game.who);
    game.who = c; const cust = CONTENT.customers[c] || { name: 'A customer', greeting: '' };
    $('face').textContent = FACES[c % FACES.length];
    $('order').innerHTML = `<span class="who">${esc(cust.name)}</span>${cust.greeting ? esc(cust.greeting) + ' ' : ''}<b>${esc(q.prompt)}</b>`;
    say(q.input === 'divide' ? 'Type the number on each plate, then tap the second box for the left over.' : q.input === 'money' ? 'Type the amount: the dot is put in for you.' : 'Type your answer.');
    G.reader.say(`${cust.name} says: ${q.prompt}`);
    pad = G.pad($('work'), { kind: q.input, maxDigits: q.maxDigits, onChange: v => { $('serveBtn').disabled = v == null; } });
    progress();
  }
  const say = t => { $('say').innerHTML = t; };

  $('serveBtn').onclick = () => {
    if (!game || game.k >= game.qs.length || !pad) return;
    const q = game.qs[game.k], r = pad.value(); if (r == null) return;
    game.tries++;
    const cust = CONTENT.customers[game.who] || {};
    if (Q.check(q, r)) {
      const how = game.tries === 1 ? 'first' : 'second', got = how === 'first' ? 3 : 1;
      game.outcomes.push(how); game.coins += got;
      say(`<b>${esc(cust.thanks || one(L.happy))}</b> ${esc(one(L.happy))} +${got} coins`); G.reader.say(one(L.happy));
      $('chowdie').innerHTML = G.chowdie(true); $('serveBtn').disabled = true; $('hint').hidden = true; pad = null; game.k++;
      setTimeout(() => { $('chowdie').innerHTML = G.chowdie(false); next(); }, 1600);
    } else if (game.tries === 1) {
      const h = Q.hint(q, r);
      G.drawHint($('hint'), h.picture, { artDir: 'art' });
      say(`${esc(one(L.sad))} <b>${esc(hintLine(h.key))}</b>`); G.reader.say(hintLine(h.key));
      pad.clear();
    } else {
      game.outcomes.push('missed'); $('serveBtn').disabled = true; pad = null;
      say(`${esc(cust.unhappy || '')} ${esc(one(L.secondTryWrong))} The answer was <b>${esc(Q.answerText(q))}</b>.`);
      G.reader.say('The answer was ' + Q.answerText(q));
      game.k++; setTimeout(next, 3200);
    }
  };

  /* ---- end of the stage ---- */
  function finish() {
    const res = core.score(game.outcomes), passed = res.points >= Q.PASS, st = saved.get();
    st.coins = (st.coins || 0) + game.coins; st.passed = st.passed || [];
    const first = passed && !st.passed.includes(game.stage);
    if (first) st.passed.push(game.stage);
    st.best = st.best || {}; st.best[game.stage] = Math.max(st.best[game.stage] || 0, res.points); saved.set(st);
    $('coinCount').textContent = st.coins;
    $('play').hidden = true; $('end').hidden = false; $('endChowdie').innerHTML = G.chowdie(passed);
    const line = passed ? one(L.stageClear) : one(L.stageRetry).replace(/\{right\}/g, res.points);
    $('endSay').textContent = line || (passed ? 'Stage cleared!' : 'Try again: get 6 points to open the next stage.');
    $('score').innerHTML = `${res.points} points from ${res.of} customers · +${game.coins} coins${passed ? ' 🎉' : ''}`;
    G.reader.say($('endSay').textContent);
    if (first) G.bankStars(PATH, 'stage-' + game.stage, `Chowdie's Hawker Stall · stage ${game.stage} (${Q.STAGES[game.stage - 1].title})`);
  }

  $('againBtn').onclick = () => start(game.stage);
  $('menuBtn').onclick = showTitle;
  $('quitBtn').onclick = showTitle;
  $('readBtn').setAttribute('aria-pressed', String(G.reader.on));
  $('readBtn').onclick = () => { $('readBtn').setAttribute('aria-pressed', String(G.reader.toggle())); if (game && game.k < game.qs.length) G.reader.say(game.qs[game.k].prompt); };
  if (/[?&]test\b/.test(location.search)) window.HawkerTest = { current: () => game && game.qs[game.k] };  // browser tests only
  showTitle();
})();
