/* Chowdie's Hawker Stall (Megan, P2 and P3 modes): the game screens. Maths is in questions.js (pure, tested), words are the
   story team's content.js, and the shared pads, hints, saving and stars are in ../shared/den-games-ui.js.
   Finishing a stage for the first time banks a 3-star Den bonus: key bonus:games/hawker-stall/index.html:<p2|p3>-stage-<n>. */
(() => {
  'use strict';
  const Q = window.HawkerQ, G = window.DenGame, core = window.DenGameCore;
  const CONTENT = window.HAWKER_CONTENT || { dishes: [], customers: [], lines: {} }, L = CONTENT.lines || {};
  const $ = id => document.getElementById(id), esc = G.esc;
  const PATH = 'games/hawker-stall/index.html';
  const saved = G.store('Hawker'), T = G.timers();
  const test = /[?&]test\b/.test(location.search);
  const rng = core.rngFrom((Date.now() ^ (Math.random() * 2 ** 31)) >>> 0);
  const one = list => Array.isArray(list) ? list[Math.floor(rng() * list.length)] : (list || '');

  /* Chowdie's line for each hint key (content.js lines.hints, the story team's) */
  const hintLine = key => (L.hints && L.hints[key]) || 'Look at the picture and try once more.';
  const FACES = ['🐨', '🔥', '🐘', '🦅', '👧🏻', '👦🏽'];  // shown only until the customer's picture loads
  const passedIn = (st, mode) => (st.passed && !Array.isArray(st.passed) && st.passed[mode]) || [];

  /* ---- title ---- */
  function showTitle() {
    T.clear(); game = null; pad = null;
    ['play', 'end'].forEach(id => $(id).hidden = true); $('title').hidden = false;
    $('introChowdie').innerHTML = G.chowdie(true);
    $('welcome').textContent = L.welcome || 'Welcome to our hawker stall!';
    const st = saved.get();
    $('coinCount').textContent = st.coins || 0;
    const host = $('stages'); host.innerHTML = '';
    const isMegan = (() => { try { return localStorage.getItem('denUser') === 'megan'; } catch (e) { return false; } })();
    const modes = isMegan ? [...Q.MODES].reverse() : Q.MODES;
    modes.forEach(m => {
      const passed = passedIn(st, m.id), modeOpen = true;
      host.appendChild(G.el('h2', 'modehead', `${m.level} stall`));
      const ol = G.el('ol', 'stages'); ol.setAttribute('aria-label', `${m.level} stages`);
      m.stages.forEach((s, k) => {
        const li = document.createElement('li'), b = document.createElement('button'); b.type = 'button';
        const open = modeOpen && (k === 0 || passed.includes(s.stage - 1)), done = passed.includes(s.stage);
        b.innerHTML = `<b>${m.level} · stage ${s.stage}${done ? ' ✓' : ''}</b>${esc(s.title)}${open || !modeOpen ? '' : '<br><small>🔒 Finish the stage before</small>'}`;
        b.disabled = !open; if (done) b.classList.add('done'); b.onclick = () => start(m.id, s.stage);
        li.appendChild(b); ol.appendChild(li);
      });
      host.appendChild(ol);
    });
  }

  /* ---- a stage: 8 customers ---- */
  let game = null, pad = null;
  function start(mode, stage) {
    T.clear();
    game = { mode, stage, qs: Q.round(mode, stage, rng), k: 0, outcomes: [], tries: 0, coins: 0, who: null };
    $('title').hidden = true; $('end').hidden = true; $('play').hidden = false;
    $('stageName').textContent = `${Q.mode(mode).level} stage ${stage} · ${Q.mode(mode).stages[stage - 1].title}`;
    $('chowdie').innerHTML = G.chowdie(false);
    next();
  }
  function progress() { $('progress').textContent = game.qs.map((_, k) => k < game.outcomes.length ? { first: '★', second: '☆', missed: '✗' }[game.outcomes[k]] : k === game.k ? '●' : '○').join(' '); }
  function next() {
    if (game.k >= game.qs.length) return finish();
    const q = game.qs[game.k]; game.tries = 0; $('hint').hidden = true;
    let c; do { c = Math.floor(rng() * Math.max(1, CONTENT.customers.length)); } while (CONTENT.customers.length > 1 && c === game.who);
    game.who = c; const cust = CONTENT.customers[c] || { name: 'A customer', greeting: '' };
    $('face').innerHTML = ''; $('face').appendChild(cust.art ? G.pic(`art/${cust.art}.webp`, FACES[c % FACES.length], cust.name) : document.createTextNode(FACES[c % FACES.length]));
    $('order').innerHTML = `<span class="who">${esc(cust.name)}</span>${cust.greeting ? esc(cust.greeting) + ' ' : ''}<b>${esc(q.prompt)}</b>`;
    showDishes(q);
    say(q.input === 'divide' ? `Type the number ${q.params.boxes ? 'in each box' : 'on each plate'}, then the left over.` : q.input === 'money' ? 'Type the amount: the dot is put in for you.'
      : q.unit === '¢' ? 'Type the number of cents.' : q.unit === '$' ? 'Type the number of dollars.' : 'Type your answer.');
    G.reader.say(`${cust.name} says: ${q.prompt}`);
    pad = G.pad($('work'), { kind: q.input, maxDigits: q.maxDigits, labels: q.params.boxes ? ['In each box', 'Left over'] : null, onChange: v => { $('serveBtn').disabled = v == null; } });
    progress();
  }
  const say = t => { $('say').innerHTML = t; };
  /* the dishes in this order, as the art team's pictures (art/dish-<id without underscores>.webp), emoji until they land */
  const DISH_EMOJI = { chwee_kueh: '🍮', satay: '🍢', roti_prata: '🫓', kopi: '☕', curry_puff: '🥟', ice_kachang: '🍧', chicken_rice: '🍚', char_kway_teow: '🍜' };
  function showDishes(q) {
    const p = q.params, ids = [...new Set(p.items || (p.dish ? [p.dish] : []))], box = $('dishes'); box.innerHTML = '';
    for (const id of ids) box.appendChild(G.pic(`art/dish-${id.replace(/_/g, '')}.webp`, DISH_EMOJI[id] || '🍽️', id.replace(/_/g, ' ')));
    box.hidden = !ids.length;
  }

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
      T.later(() => { $('chowdie').innerHTML = G.chowdie(false); next(); }, test ? 300 : 1600);
    } else if (game.tries === 1) {
      const h = Q.hint(q, r);
      G.drawHint($('hint'), h.picture, { artDir: 'art' });
      say(`${esc(one(L.sad))} <b>${esc(hintLine(h.key))}</b>`); G.reader.say(hintLine(h.key));
      pad.clear();
    } else {
      game.outcomes.push('missed'); $('serveBtn').disabled = true; pad = null;
      say(`${esc(cust.unhappy || '')} ${esc(one(L.secondTryWrong))} The answer was <b>${esc(Q.answerText(q))}</b>.`);
      G.reader.say('The answer was ' + Q.answerText(q));
      game.k++; T.later(next, test ? 300 : 3200);
    }
  };

  /* ---- end of the stage ---- */
  function finish() {
    T.clear();
    const res = core.score(game.outcomes), passed = res.points >= Q.PASS, st = saved.get(), id = `${game.mode}-${game.stage}`;
    st.coins = (st.coins || 0) + game.coins;
    if (!st.passed || Array.isArray(st.passed)) st.passed = {};  // (an early test build kept one list)
    const list = st.passed[game.mode] = st.passed[game.mode] || [];
    const first = passed && !list.includes(game.stage);
    if (first) list.push(game.stage);
    st.best = st.best || {}; st.best[id] = Math.max(st.best[id] || 0, res.points); saved.set(st);
    $('coinCount').textContent = st.coins;
    $('play').hidden = true; $('end').hidden = false; $('endChowdie').innerHTML = G.chowdie(passed);
    const line = passed ? one(L.stageClear) : one(L.stageRetry).replace(/\{points\}|\{right\}/g, res.points);
    $('endSay').textContent = line || (passed ? 'Stage cleared!' : 'Try again: get 6 points to open the next stage.');
    $('score').innerHTML = `${res.points} points from ${res.of} customers · +${game.coins} coins${passed ? ' 🎉' : ''}`;
    G.reader.say($('endSay').textContent);
    const m = Q.mode(game.mode);
    if (first) G.bankStars(PATH, `${game.mode}-stage-${game.stage}`, `Chowdie's Hawker Stall · ${m.level} stage ${game.stage} (${m.stages[game.stage - 1].title})`);
  }

  $('againBtn').onclick = () => start(game.mode, game.stage);
  $('menuBtn').onclick = showTitle;
  $('quitBtn').onclick = showTitle;
  $('readBtn').setAttribute('aria-pressed', String(G.reader.on));
  $('readBtn').onclick = () => { $('readBtn').setAttribute('aria-pressed', String(G.reader.toggle())); if (game && game.k < game.qs.length) G.reader.say(game.qs[game.k].prompt); };
  if (test) window.HawkerTest = { current: () => game && game.qs[game.k], pending: () => T.pending };  // browser tests only
  showTitle();
})();
