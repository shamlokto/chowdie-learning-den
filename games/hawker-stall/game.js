/* Chowdie's Hawker Stall: the game screens. Maths lives in questions.js (pure, tested); words in content.js.
   Progress and coins are kept per child on this device (localStorage denHawker:<user>). Finishing a stage for the
   first time banks Den stars through stars.js (a one-time bonus per stage, key bonus:games/hawker-stall/index.html:<mode>-<stage>). */
(() => {
  'use strict';
  const Q = window.HawkerQ, CONTENT = window.HAWKER_CONTENT || { dishes: [], customers: [], lines: {} }, L = CONTENT.lines || {};
  const $ = id => document.getElementById(id);
  const PATH = 'games/hawker-stall/index.html';
  const ls = { get(k) { try { return localStorage.getItem(k) } catch (e) { return null } }, set(k, v) { try { localStorage.setItem(k, v) } catch (e) {} } };
  const user = () => ls.get('denUser') || 'guest';
  const store = () => { try { return JSON.parse(ls.get('denHawker:' + user())) || {} } catch (e) { return {} } };
  const save = s => ls.set('denHawker:' + user(), JSON.stringify(s));
  const rng = Q.rngFrom((Date.now() ^ (Math.random() * 2 ** 31)) >>> 0);
  const pickLine = list => Array.isArray(list) && list.length ? list[Math.floor(rng() * list.length)] : (list || '');
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /* ---- placeholder art: a picture file when the art team has made it, otherwise an emoji ---- */
  const EMOJI = { satay: '🍢', currypuff: '🥟', kaya: '🍞', chicken: '🍗', prata: '🫓', laksa: '🍜', 'ice-kachang': '🍧', chendol: '🍨' };
  const FACES = { 1: '👩🏻', 2: '👨🏽', 3: '🧕🏽', 4: '👦🏻', 5: '👴🏻', 6: '👩🏻‍🦱' };
  function pic(file, fallback, alt) {
    const span = document.createElement('span'); span.textContent = fallback; span.setAttribute('aria-hidden', 'true');
    const img = new Image(); img.alt = alt || ''; img.src = 'art/' + file + '.webp'; img.onload = () => span.replaceWith(img);
    return span;
  }
  const dishPic = id => pic('dish-' + id, EMOJI[id] || '🍽️', dishName(id));
  const dish = id => CONTENT.dishes.find(d => d.id === id) || { id, name: id, unit: id, plural: id + 's' };
  const dishName = id => dish(id).name;

  /* ---- Chowdie, drawn like the Den's own SVG crew ---- */
  const C = { ink: '#1F3A4A' };
  /* Chowdie (copied from the Den's shared SVG crew in buddy.js) */
  function otter(x,y,s=1,o={}){ // origin = feet centre; about 110 tall at s=1
    const wave=o.wave?`<path d="M30 -58 q16 -14 12 -32" stroke="${C.ink}" stroke-width="3" fill="#9A6A45" stroke-linecap="round"/><ellipse cx="42" cy="-92" rx="8" ry="9" fill="#9A6A45" stroke="${C.ink}" stroke-width="3"/>`:`<ellipse cx="26" cy="-48" rx="8" ry="12" fill="#9A6A45" stroke="${C.ink}" stroke-width="3" transform="rotate(-25 26 -48)"/>`;
    return `<g transform="translate(${x} ${y}) scale(${s})"><g class="${o.still?'':'a-bob'}">
    <path d="M-30 -10 q-40 6 -44 -24 q14 14 40 4z" fill="#82552F" stroke="${C.ink}" stroke-width="3" stroke-linejoin="round"/>
    <ellipse cx="0" cy="-36" rx="34" ry="38" fill="#9A6A45" stroke="${C.ink}" stroke-width="3"/>
    <ellipse cx="0" cy="-30" rx="21" ry="27" fill="#F2DDBE"/>
    <ellipse cx="-16" cy="-2" rx="12" ry="7" fill="#82552F" stroke="${C.ink}" stroke-width="3"/><ellipse cx="16" cy="-2" rx="12" ry="7" fill="#82552F" stroke="${C.ink}" stroke-width="3"/>
    <ellipse cx="-26" cy="-48" rx="8" ry="12" fill="#9A6A45" stroke="${C.ink}" stroke-width="3" transform="rotate(25 -26 -48)"/>${wave}
    <circle cx="-27" cy="-100" r="9" fill="#9A6A45" stroke="${C.ink}" stroke-width="3"/><circle cx="27" cy="-100" r="9" fill="#9A6A45" stroke="${C.ink}" stroke-width="3"/>
    <circle cx="0" cy="-86" r="32" fill="#9A6A45" stroke="${C.ink}" stroke-width="3"/>
    <ellipse cx="0" cy="-74" rx="22" ry="15" fill="#F2DDBE"/>
    <circle cx="-13" cy="-92" r="5.5" fill="${C.ink}"/><circle cx="13" cy="-92" r="5.5" fill="${C.ink}"/>
    <circle cx="-11" cy="-94" r="2" fill="#fff"/><circle cx="15" cy="-94" r="2" fill="#fff"/>
    <ellipse cx="-22" cy="-78" rx="6" ry="3.5" fill="#F4A3A8"/><ellipse cx="22" cy="-78" rx="6" ry="3.5" fill="#F4A3A8"/>
    <path d="M-6 -81 q6 -5 12 0 q-6 7 -12 0z" fill="${C.ink}"/>
    <path d="M-6 -71 q6 6 12 0" stroke="${C.ink}" stroke-width="2.5" fill="none" stroke-linecap="round"/>
    <path d="M-12 -78 l-18 -3 M-12 -75 l-18 2 M12 -78 l18 -3 M12 -75 l18 2" stroke="${C.ink}" stroke-width="1.5" stroke-linecap="round"/>
    </g></g>`;
  }
  const chowdie = (wave) => `<svg viewBox="-60 -140 120 145" role="img" aria-label="Chowdie">${otter(0, 0, 1, { still: true, wave })}</svg>`;

  /* ---- read aloud with the device's own voice (optional, for early readers) ---- */
  let reading = ls.get('denHawkerRead') === '1';
  function speak(text) { if (!reading) return; try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(String(text).replace(/<[^>]+>/g, '')); u.rate = .92; u.lang = 'en-GB'; speechSynthesis.speak(u) } catch (e) {} }

  /* ---- title screen ---- */
  let mode = user() === 'megan' ? 'p3' : 'p1';
  if (user() === 'willis') mode = 'p1';
  function showTitle() {
    ['play', 'end'].forEach(id => $(id).hidden = true); $('title').hidden = false;
    $('introChowdie').innerHTML = chowdie(true);
    $('welcome').textContent = L.welcome || 'Welcome to our hawker stall!';
    document.querySelectorAll('.mode').forEach(b => { b.setAttribute('aria-checked', String(b.dataset.mode === mode)); b.onclick = () => { mode = b.dataset.mode; showTitle(); }; });
    const st = store(), passed = (st.passed && st.passed[mode]) || [];
    $('coinCount').textContent = st.coins || 0;
    const ol = $('stages'); ol.innerHTML = '';
    Q.STAGES[mode].forEach((s, k) => {
      const li = document.createElement('li'), b = document.createElement('button'); b.type = 'button';
      const open = s.ready && (k === 0 || passed.includes(s.stage - 1)), done = passed.includes(s.stage);
      b.innerHTML = `<b>Stage ${s.stage}${done ? ' ✓' : ''}</b>${esc(s.title)}${!s.ready ? '<br><small>Coming soon</small>' : !open ? '<br><small>🔒 Finish the stage before</small>' : ''}`;
      b.disabled = !open; if (done) b.classList.add('done');
      b.onclick = () => startStage(s.stage); li.appendChild(b); ol.appendChild(li);
    });
  }

  /* ---- a stage: 8 customers ---- */
  let game = null;
  function startStage(stage) {
    game = { stage, qs: Q.round(mode, stage, rng), k: 0, outcomes: [], tries: 0, coins: 0 };
    $('title').hidden = true; $('end').hidden = true; $('play').hidden = false;
    $('stageName').textContent = `Stage ${stage} · ${Q.STAGES[mode][stage - 1].title}`;
    $('chowdie').innerHTML = chowdie(false);
    nextCustomer();
  }
  function progress() { $('progress').textContent = game.qs.map((_, k) => k < game.outcomes.length ? ({ first: '★', second: '☆', missed: '✗' })[game.outcomes[k]] : k === game.k ? '●' : '○').join(' '); }
  let response = null;
  function nextCustomer() {
    if (game.k >= game.qs.length) return endStage();
    const q = game.qs[game.k]; game.tries = 0; $('hint').hidden = true; $('hint').innerHTML = '';
    const face = $('face'); face.innerHTML = ''; face.appendChild(pic('cust-' + q.customer, FACES[q.customer] || '🙂', 'customer'));
    const w = Q.words(q, CONTENT), cust = (CONTENT.customers.find(c => c.id === q.customer) || {}).name || 'A customer';
    const big = q.kind === 'count' ? `<div class="big">${q.n} × </div>` : q.kind === 'times' ? `<div class="big">${q.plates} × 🍽️</div>` : '';
    $('order').innerHTML = `${big}<b>${esc(cust)}:</b> ${esc(w.order)}`;
    if (q.kind === 'count') $('order').querySelector('.big').appendChild(dishPic(q.dish));
    say(w.ask); speak(cust + ' says: ' + w.order + ' ' + w.ask);
    progress(); buildWork(q);
  }
  function say(t) { $('say').innerHTML = t; }

  /* tray (count out the ordered dish) or keypad (type the number) */
  function buildWork(q) {
    const work = $('work'); work.innerHTML = ''; const serve = $('serveBtn');
    if (q.input === 'tray') {
      response = { [q.dish]: 0, [q.other]: 0 };
      const rows = rng() < .5 ? [q.dish, q.other] : [q.other, q.dish];
      const plate = document.createElement('div'); plate.className = 'plate'; plate.setAttribute('aria-label', 'Plate');
      rows.forEach(id => {
        const lab = document.createElement('p'); lab.className = 'label'; lab.textContent = dishName(id); work.appendChild(lab);
        const row = document.createElement('div'); row.className = 'tray-row';
        for (let n = 0; n < q.trayEach; n++) {
          const b = document.createElement('button'); b.type = 'button'; b.className = 'item'; b.setAttribute('aria-label', 'Add one ' + dish(id).unit);
          b.appendChild(dishPic(id));
          b.onclick = () => { b.classList.add('gone'); b.disabled = true; response[id]++; const p = document.createElement('button'); p.type = 'button'; p.className = 'item pop';
            p.setAttribute('aria-label', 'Take off one ' + dish(id).unit); p.appendChild(dishPic(id));
            p.onclick = () => { p.remove(); b.classList.remove('gone'); b.disabled = false; response[id]--; serve.disabled = response[q.dish] + response[q.other] === 0; };
            plate.appendChild(p); serve.disabled = false; };
          row.appendChild(b);
        }
        work.appendChild(row);
      });
      const lab = document.createElement('p'); lab.className = 'label'; lab.textContent = 'The plate'; work.appendChild(lab); work.appendChild(plate);
      serve.disabled = true;
    } else {
      response = '';
      const screen = document.createElement('div'); screen.className = 'screen'; screen.setAttribute('aria-live', 'polite'); screen.textContent = '?';
      const pad = document.createElement('div'); pad.className = 'pad';
      const upd = () => { screen.textContent = response || '?'; serve.disabled = !response; };
      [...'123456789', '⌫', '0'].forEach(k => { const b = document.createElement('button'); b.type = 'button'; b.textContent = k; b.setAttribute('aria-label', k === '⌫' ? 'Delete' : k);
        b.onclick = () => { if (k === '⌫') response = response.slice(0, -1); else if (response.length < q.maxDigits) response = (response + k).replace(/^0+(?=\d)/, ''); upd(); }; pad.appendChild(b); });
      work.append(screen, pad); upd();
    }
  }

  $('serveBtn').onclick = () => {
    if (!game || game.k >= game.qs.length) return;
    const q = game.qs[game.k], r = q.input === 'tray' ? { ...response } : Number(response);
    if (q.input === 'keypad' && !response) return;
    game.tries++;
    if (Q.check(q, r)) {
      const outcome = game.tries === 1 ? 'first' : 'second'; game.outcomes.push(outcome); game.coins += outcome === 'first' ? 3 : 1;
      say(`<b>${esc(pickLine(L.happy) || 'Thank you!')}</b> +${outcome === 'first' ? 3 : 1} coins`); speak(pickLine(L.happy));
      $('chowdie').innerHTML = chowdie(true); $('serveBtn').disabled = true; game.k++; setTimeout(() => { $('chowdie').innerHTML = chowdie(false); nextCustomer(); }, 1500);
    } else if (game.tries === 1) {
      const h = Q.hint(q, r); showHint(q, h); say(`${esc(h.say)} ${esc(L.second || 'Try once more.')}`); speak(h.say);
    } else {
      game.outcomes.push('missed'); $('serveBtn').disabled = true;
      const right = q.kind === 'count' ? `${q.n} ${q.n === 1 ? dish(q.dish).unit : dish(q.dish).plural}` : `${q.answer} satay sticks (${q.plates} × ${q.each} = ${q.answer})`;
      say(`${esc(pickLine(L.sad) || 'Oh dear.')} The order was <b>${esc(right)}</b>.`); speak('The order was ' + right);
      game.k++; setTimeout(nextCustomer, 2600);
    }
  };

  /* the picture hint: a counting frame, or the plates drawn as groups */
  function showHint(q, h) {
    const box = $('hint'); box.hidden = false; box.innerHTML = '';
    if (h.type === 'frame') {
      const f = document.createElement('div'); f.className = 'frame';
      for (let k = 0; k < 10; k++) { const s = document.createElement('span'); if (k < h.n) s.appendChild(dishPic(q.dish)); f.appendChild(s); }
      const p = document.createElement('p'); p.className = 'small'; p.style.textAlign = 'center'; p.textContent = `The customer wants this many: count the filled boxes.`;
      box.append(f, p);
    } else if (h.type === 'groups') {
      const g = document.createElement('div'); g.className = 'groups run';
      for (let k = 1; k <= h.groups; k++) { const plate = document.createElement('div'); plate.className = 'group';
        plate.innerHTML = '<i></i>'.repeat(h.each) + `<small>${k === 1 ? h.each : '+' + h.each}</small>`; g.appendChild(plate); }
      const p = document.createElement('p'); p.className = 'small'; p.style.textAlign = 'center'; p.textContent = `${h.groups} plates with ${h.each} sticks on each. Count on in ${h.each}s.`;
      box.append(g, p);
    }
  }

  /* ---- end of the stage ---- */
  function endStage() {
    const res = Q.result(game.outcomes), st = store();
    st.coins = (st.coins || 0) + game.coins; st.passed = st.passed || { p1: [], p3: [] }; st.passed[mode] = st.passed[mode] || [];
    const first = res.passed && !st.passed[mode].includes(game.stage);
    if (res.passed && first) st.passed[mode].push(game.stage);
    st.best = st.best || {}; const key = mode + '-' + game.stage; st.best[key] = Math.max(st.best[key] || 0, res.points); save(st);
    $('coinCount').textContent = st.coins;
    $('play').hidden = true; $('end').hidden = false; $('endChowdie').innerHTML = chowdie(res.passed);
    $('endSay').textContent = res.passed ? (L.passed || 'Stall closed! Well done.') : (L.notYet || 'Good try! Get 6 points to open the next stage.');
    $('score').innerHTML = `${res.points} points from ${res.of} customers · +${game.coins} coins` + (res.passed ? ' 🎉' : '');
    speak($('endSay').textContent);
    if (first) bankStars(game.stage);
  }
  function bankStars(stage) {
    const D = window.DenStars, u = ls.get('denUser');
    if (!D || !D.USERS || !D.USERS[u]) return;
    const title = Q.STAGES[mode][stage - 1].title;
    const r = D.record(u, { type: 'bonus', kind: 'deck', key: `bonus:${PATH}:${mode}-${stage}`, deck: PATH, note: `Chowdie's Hawker Stall · ${mode === 'p1' ? 'P1' : 'P3'} stage ${stage} (${title})` });
    if (r && r.stars) D.toast(`🎉 Stage finished! +${r.stars} stars for ${D.USERS[u]}`);
  }

  $('againBtn').onclick = () => startStage(game.stage);
  $('menuBtn').onclick = showTitle;
  $('quitBtn').onclick = showTitle;
  $('readBtn').setAttribute('aria-pressed', String(reading));
  $('readBtn').onclick = () => { reading = !reading; ls.set('denHawkerRead', reading ? '1' : '0'); $('readBtn').setAttribute('aria-pressed', String(reading)); if (reading && game && game.k < game.qs.length) { const q = game.qs[game.k], w = Q.words(q, CONTENT); speak(w.order + ' ' + w.ask); } };
  showTitle();
})();
