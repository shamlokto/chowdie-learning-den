/* Island time, the screens: the door on the hub, the island's lock and "time's up" screens, and the parent panel.
   Rules live in island-time.js (load it first). Used by index.html and games/den-island (js/timegate.js). */
(function () {
  'use strict';
  const T = window.DenIslandTime;
  if (!T) return;
  const store = (() => { try { return window.localStorage; } catch (e) { return { getItem: () => null, setItem: () => {} }; } })();
  const who = () => { try { return store.getItem('denUser'); } catch (e) { return null; } };
  const now = () => new Date();
  const load = () => T.load(store, now());
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  /* "learning first, then play": the line that says how many lessons are still needed today */
  const needLine = s => s.need === 1 ? (s.lessons ? 'Do one more Den lesson first, then the island opens.' : 'Do a Den lesson first, then the island opens.')
    : `Do ${s.need}${s.lessons ? ' more' : ''} Den lessons first, then the island opens.`;
  /* treats.js and treats-ui.js (Family treats) are fetched when a parent opens them, from beside this file */
  const BASE = ((document.currentScript && document.currentScript.src) || '').replace(/island-ui\.js(\?.*)?$/, '');
  const need = (name, test) => new Promise(res => {
    if (test()) return res(true);
    const sc = document.createElement('script'); sc.src = BASE + name; sc.onload = () => res(test()); sc.onerror = () => res(false); document.head.appendChild(sc);
  });
  const loadTreats = () => need('treats.js', () => !!window.DenTreats).then(ok => ok && need('treats-ui.js', () => !!window.DenTreatsUI));
  const CHOWDIE = '<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="10" cy="11" r="5" fill="#8a5a36"/><circle cx="30" cy="11" r="5" fill="#8a5a36"/><circle cx="20" cy="22" r="14" fill="#a46c43"/><ellipse cx="20" cy="27" rx="9" ry="7" fill="#f1d9b5"/><circle cx="14" cy="19" r="2.6" fill="#2b1a10"/><circle cx="26" cy="19" r="2.6" fill="#2b1a10"/><ellipse cx="20" cy="24" rx="3" ry="2.2" fill="#2b1a10"/><path d="M17 29q3 2.5 6 0" fill="none" stroke="#2b1a10" stroke-width="1.6" stroke-linecap="round"/></svg>';

  let styled = false;
  function style() {
    if (styled) return; styled = true;
    const st = document.createElement('style');
    st.textContent = `
.it-screen{position:fixed;inset:0;z-index:3000;display:grid;place-items:center;padding:16px;background:linear-gradient(#9fdcff,#c9f0d4);font-family:'Nunito',system-ui,sans-serif;color:#1F3A4A;overflow:auto}
.it-card{width:min(92vw,460px);background:#FFF7D6;border:4px solid #1F3A4A;border-radius:24px;box-shadow:0 7px 0 #1F3A4A;padding:22px 20px 18px;text-align:center}
.it-card svg{width:96px;height:96px;display:block;margin:0 auto 6px}
.it-card h1{font-size:clamp(22px,6vw,30px);margin:0 0 8px;line-height:1.15;font-weight:900}
.it-card p{font-size:clamp(16px,4.4vw,19px);margin:0 0 14px;line-height:1.35;font-weight:700}
.it-btn{display:block;width:100%;box-sizing:border-box;min-height:52px;margin:10px 0 0;padding:12px 16px;border:3px solid #1F3A4A;border-radius:16px;background:#ffcf3a;color:#1F3A4A;font:900 19px/1.2 'Nunito',system-ui,sans-serif;text-decoration:none;box-shadow:0 4px 0 #1F3A4A;cursor:pointer}
.it-btn.go{background:#7ee08a}.it-btn.soft{background:#fff;font-size:16px;min-height:44px}
.it-btn[hidden]{display:none}
.it-parent{display:inline-block;margin-top:14px;min-height:44px;padding:10px 12px;background:none;border:0;color:#4b6475;font:700 14px 'Nunito',system-ui,sans-serif;text-decoration:underline;cursor:pointer}
.it-door{display:block;margin-top:8px;padding:6px 10px;border-radius:12px;background:#e6f8e9;border:2px solid #2f8a46;color:#1d5c2e;font-weight:900;font-size:15px;text-align:center}
.it-beta{display:inline-block;margin-left:.35rem;padding:.05rem .4rem;border-radius:999px;background:#2f6fb0;color:#fff;font-size:.62rem;font-weight:800;letter-spacing:.06em;vertical-align:middle}
.it-door.shut{background:#fff1d6;border-color:#c98b2c;color:#7a4a0c}
.it-hublink{display:block;margin:6px auto 16px;min-height:44px;padding:8px 12px;background:none;border:0;color:#6b7c88;font:700 13px 'Nunito',system-ui,sans-serif;text-decoration:underline;cursor:pointer}
.it-panel{position:fixed;inset:0;z-index:3100;display:grid;place-items:center;padding:12px;background:rgba(20,40,55,.55);font-family:'Nunito',system-ui,sans-serif;color:#1F3A4A;overflow:auto}
.it-pbox{width:min(94vw,440px);background:#fff;border:3px solid #1F3A4A;border-radius:18px;padding:16px;box-shadow:0 6px 0 #1F3A4A}
.it-pbox h2{margin:0 0 6px;font-size:22px}.it-pbox p{margin:6px 0;font-size:15px;line-height:1.35}
.it-pbox .it-note{font-size:13px;color:#5a6b77}
.it-pbox input[type=password],.it-pbox input[type=number]{font:800 20px 'Nunito',system-ui,sans-serif;width:100%;box-sizing:border-box;min-height:44px;padding:6px 10px;border:2px solid #1F3A4A;border-radius:10px;margin:4px 0}
.it-pbox input[type=number]{width:90px}
.it-row{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:8px 0}
.it-row label{font-weight:800;font-size:15px}
.it-kids{display:flex;gap:6px}.it-kids button{flex:1;min-height:44px;border:2px solid #1F3A4A;border-radius:12px;background:#fff;font:800 16px 'Nunito',system-ui,sans-serif;cursor:pointer}
.it-kids button[aria-pressed=true]{background:#ffcf3a}
.it-pbox .it-btn{font-size:17px;min-height:46px;margin-top:8px}
.it-err{color:#b3261e;font-weight:800;min-height:1.2em}
.it-clock{position:fixed;z-index:2;left:50%;top:calc(max(12px,env(safe-area-inset-top)) + 58px);min-height:36px;box-sizing:border-box;display:inline-flex;align-items:center;gap:4px;padding:4px 12px;border-radius:999px;background:#fff3c4;border:3px solid #6b4423;color:#3b2412;font:900 18px/1.2 'Nunito',system-ui,sans-serif;pointer-events:none;box-shadow:0 3px 0 #6b4423;font-variant-numeric:tabular-nums}
.it-clock[hidden]{display:none}.it-clock.low{background:#ffd9c9}
@media (prefers-reduced-motion:reduce){.it-btn{transition:none}}`;
    document.head.appendChild(st);
  }

  // ---------- parent panel ----------
  function parentPanel({ kid = who(), onChange = () => {}, view = 'time' } = {}) {
    style();
    let k = T.kidOf(kid), unlocked = false;
    const wrap = document.createElement('div');
    wrap.className = 'it-panel'; wrap.setAttribute('role', 'dialog'); wrap.setAttribute('aria-modal', 'true'); wrap.setAttribute('aria-label', 'For parents: island time and family treats');
    const box = document.createElement('div'); box.className = 'it-pbox'; wrap.appendChild(box);
    const close = () => { wrap.remove(); onChange(); };
    wrap.addEventListener('click', e => { if (e.target === wrap) close(); });
    const note = '<p class="it-note">This works on this device and this browser only. Clearing the browser or changing the clock gets round it.</p>';
    function pinView() {
      const st = load(), first = !st.s.pin;
      box.innerHTML = `<h2>Parents</h2><p>${first ? 'Choose a PIN (4 to 8 digits). You will need it to open this panel.' : 'Enter your PIN.'}</p>
<input type="password" inputmode="numeric" autocomplete="off" class="it-pin" aria-label="PIN" maxlength="8">
${first ? '<input type="password" inputmode="numeric" autocomplete="off" class="it-pin2" aria-label="PIN again" placeholder="Again" maxlength="8">' : ''}
<p class="it-err" role="alert"></p><button type="button" class="it-btn go it-ok">${first ? 'Set PIN' : 'Open'}</button><button type="button" class="it-btn soft it-x">Close</button>${note}`;
      const err = box.querySelector('.it-err');
      box.querySelector('.it-x').onclick = close;
      const ok = () => {
        const a = box.querySelector('.it-pin').value.trim();
        if (first) {
          const b = box.querySelector('.it-pin2').value.trim();
          if (!T.validPin(a)) { err.textContent = 'Use 4 to 8 digits.'; return; }
          if (a !== b) { err.textContent = 'The two PINs are different.'; return; }
          T.update(store, s => { T.setPin(s, a); }, now());
        } else if (!T.checkPin(load(), a)) { err.textContent = 'That PIN is not right.'; return; }
        unlocked = true; view === 'treats' ? treatsView() : mainView();
      };
      box.querySelector('.it-ok').onclick = ok;
      box.querySelectorAll('input').forEach(i => i.addEventListener('keydown', e => { if (e.key === 'Enter') ok(); }));
      setTimeout(() => { const i = box.querySelector('.it-pin'); if (i) i.focus(); }, 30);
    }
    function mainView() {
      if (!unlocked) return pinView();
      const st = load(), s = T.status(st, k);
      const line = s.beta ? 'Beta: the island is open for everyone. The time limit returns when the beta ends.'
        : s.off ? 'The time limit is off on this device.'
        : s.open ? `${T.KIDS[k]} can play as long as they like today.`
        : s.shut ? `The island is locked for ${T.KIDS[k]} today.`
        : !s.ready && !(s.left > 0) ? `${T.KIDS[k]}: ${s.lessons ? s.lessons + ' lesson' + (s.lessons === 1 ? '' : 's') : 'no lesson yet'} today. The island opens after ${s.first} lesson${s.first === 1 ? '' : 's'}.`
        : `${T.KIDS[k]}: ${s.lessons} lesson${s.lessons === 1 ? '' : 's'} today, ${T.minutesText(Math.ceil(s.left / 60))} left.`;
      box.innerHTML = `<h2>Parents: island time</h2>
<div class="it-kids" role="group" aria-label="Which child">${Object.keys(T.KIDS).map(x => `<button type="button" data-kid="${x}" aria-pressed="${x === k}">${T.KIDS[x]}</button>`).join('')}</div>
<p class="it-status" role="status"><b>${esc(line)}</b></p>
<button type="button" class="it-btn go" data-act="add">Add 10 minutes</button>
<button type="button" class="it-btn" data-act="open">Unlock for the rest of today</button>
<button type="button" class="it-btn" data-act="shut">Lock now</button>
<div class="it-row"><label>Daily island time (minutes) <input type="number" min="0" max="600" class="it-daily" value="${st.s.daily}"></label>
<label>Lessons first <input type="number" min="0" max="10" class="it-first" value="${st.s.first}"></label></div>
<p class="it-note">The island opens for the daily time once a child has finished this many Den lessons today (0: always open). More lessons do not add time.</p>
<button type="button" class="it-btn soft" data-act="rules">Save these numbers</button>
<div class="it-row"><label><input type="checkbox" class="it-off" ${st.s.off ? 'checked' : ''}> Switch the time limit off (on this device)</label></div>
<button type="button" class="it-btn go it-treats">🎁 Family treats and tickets</button>
<button type="button" class="it-btn soft it-restore">Restore old island save (${esc(T.KIDS[k])})</button>
<p class="it-note it-restore-say" role="status"></p>
<button type="button" class="it-btn soft" data-act="pin">Change PIN</button>
<button type="button" class="it-btn soft it-x">Done</button>${note}`;
      box.querySelectorAll('[data-kid]').forEach(b => { b.onclick = () => { k = b.dataset.kid; mainView(); }; });
      const act = { add: s2 => T.addMinutes(s2, k, 10), open: s2 => T.unlockToday(s2, k), shut: s2 => T.lockNow(s2, k),
        rules: s2 => T.setRules(s2, box.querySelector('.it-daily').value, box.querySelector('.it-first').value) };
      box.querySelectorAll('[data-act]').forEach(b => {
        b.onclick = () => {
          if (b.dataset.act === 'pin') { T.update(store, s2 => { s2.s.pin = null; }, now()); unlocked = false; return pinView(); }
          T.update(store, s2 => { act[b.dataset.act](s2); }, now()); mainView(); onChange();
        };
      });
      box.querySelector('.it-off').onchange = e => { T.update(store, s2 => { T.setOff(s2, e.target.checked); }, now()); mainView(); onChange(); };
      box.querySelector('.it-x').onclick = close;
      box.querySelector('.it-treats').onclick = treatsView;
      /* remake S: put the child's old island save (backed up on 11 Dec, before the new island) back, after a confirm */
      const rb = box.querySelector('.it-restore'), rsay = box.querySelector('.it-restore-say');
      let sure = false;
      rb.onclick = () => import(BASE + 'games/den-island/js/backup.js').then(B => {
        if (!B.hasBackup(store, k)) { rsay.textContent = `There is no old island save for ${T.KIDS[k]} on this device.`; return; }
        if (!sure) { sure = true; rb.textContent = `Yes, put back ${T.KIDS[k]}'s old island save`; rb.classList.add('go'); rsay.textContent = 'Progress made on the new island since then will be replaced. Tap again to confirm.'; return; }
        if (B.restoreBackup(store, k)) { rsay.textContent = 'Done. The old island save is back.'; setTimeout(() => location.reload(), 600); }
        else rsay.textContent = 'Could not restore it. Please try again.';
      }).catch(() => { rsay.textContent = 'Could not load the restore tool. Check the connection.'; });
    }
    /* Family treats (treats-ui.js): the treat list and the children's tickets, behind the same PIN */
    function treatsView() {
      if (!unlocked) return pinView();
      box.innerHTML = '<h2>Parents: family treats</h2><p>Loading…</p>';
      loadTreats().then(ok => {
        if (!wrap.isConnected) return;
        if (!ok) { box.innerHTML = '<h2>Parents: family treats</h2><p class="it-err">Could not load the treats. Check the connection.</p><button type="button" class="it-btn soft it-x">Back</button>'; box.querySelector('.it-x').onclick = mainView; return; }
        window.DenTreatsUI.parentView(box, { onBack: mainView, onDone: close, onChange });
      });
    }
    document.body.appendChild(wrap);
    pinView();
    return { close, get el() { return wrap; } };
  }

  // ---------- the island's lock and "time's up" screens ----------
  /* mode 'locked' (opened with no time) or 'timesup'. onGo(): called when there is time again and the child taps play */
  function screen({ mode = 'locked', kid = who(), denHref = '../../index.html', onGo = null } = {}) {
    style();
    const el = document.createElement('div');
    el.className = 'it-screen'; el.id = 'itScreen'; el.dataset.mode = mode;
    el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-labelledby', 'itTitle');
    el.innerHTML = `<div class="it-card">${CHOWDIE}<h1 id="itTitle"></h1><p id="itSay"></p>
<button type="button" class="it-btn go it-go" hidden></button>
<a class="it-btn it-den" href="${esc(denHref)}">Back to the Den</a>
<button type="button" class="it-parent">Parents</button></div>`;
    const title = el.querySelector('#itTitle'), say = el.querySelector('#itSay'), go = el.querySelector('.it-go');
    function render() {
      const st = load(), s = T.status(st, kid);
      if (s.left > 0) {   // after time's up, more time can only come from a grown-up (more lessons add nothing)
        title.textContent = mode === 'timesup' ? 'A grown-up added more time!' : 'The island is open!';
        say.textContent = s.left === Infinity ? 'Have fun on Den Island.' : `You have ${T.minutesText(Math.ceil(s.left / 60))} of island time.`;
        go.textContent = mode === 'timesup' ? 'Keep playing' : 'Play on the island'; go.hidden = !onGo;
        return;
      }
      go.hidden = true;
      if (mode === 'timesup') { title.textContent = "Time's up for today!"; say.textContent = 'Your island is saved. See you tomorrow!'; return; }
      title.textContent = 'The island is resting';
      say.textContent = s.shut ? 'A grown-up has closed the island for today. See you tomorrow!'
        : !s.ready ? needLine(s)
        : "You have used today's island time. Your island is saved. See you tomorrow!";
    }
    go.onclick = () => { if (T.status(load(), kid).left > 0 && onGo) { stop(); el.remove(); onGo(); } };
    el.querySelector('.it-parent').onclick = () => parentPanel({ kid, onChange: render });
    const timer = setInterval(render, 2000);
    const onStore = e => { if (!e.key || e.key === T.KEY) render(); };
    addEventListener('storage', onStore);
    const stop = () => { clearInterval(timer); removeEventListener('storage', onStore); };
    render();
    document.body.appendChild(el);
    return { el, render, close() { stop(); el.remove(); } };
  }

  // ---------- the door on the hub ----------
  function door() {
    const cards = [...document.querySelectorAll('a.deck-card[href$="games/den-island/index.html"]')];
    if (!cards.length) return;
    style();
    const render = () => {
      const s = T.status(load(), who());
      const text = s.beta ? '🏝️ Island open · Beta' : s.left === Infinity ? '🏝️ Island open today' : s.left > 0 ? `🏝️ Island open: ${T.minutesText(Math.ceil(s.left / 60))} today`
        : s.shut ? '🔒 The island is closed today' : !s.ready ? '🔒 ' + needLine(s).replace(/\.$/, '') : '🏝️ Island time is done for today. See you tomorrow!';
      for (const c of cards) {
        let d = c.querySelector('.it-door');
        if (!d) { d = document.createElement('span'); d.className = 'it-door'; c.appendChild(d); }
        if (d.textContent !== text) d.textContent = text;
        d.classList.toggle('shut', !(s.left > 0));
        /* Den Island beta (island-time.js BETA_OPEN): a tiny "Beta" tag by the card's name */
        const title = c.querySelector('.deck-title'); let tag = c.querySelector('.it-beta');
        if (s.beta && title && !tag) { tag = document.createElement('span'); tag.className = 'it-beta'; tag.textContent = 'Beta'; title.appendChild(tag); }
        if (!s.beta && tag) tag.remove();
      }
    };
    const panel = cards[0].closest('.subject-panel'), spot = (panel && panel.querySelector('.panel-header-banner')) || cards[0].closest('.deck-grid') || cards[0];
    if (!document.querySelector('.it-hublink')) {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'it-hublink'; b.textContent = 'Parents: island time and treats';
      b.onclick = () => parentPanel({ kid: who(), onChange: render });
      spot.insertAdjacentElement('afterend', b);
    }
    render();
    setInterval(render, 3000);
    addEventListener('focus', render); addEventListener('pageshow', render);
    document.addEventListener('visibilitychange', render); addEventListener('storage', render);
    document.addEventListener('click', () => setTimeout(render, 50));
  }

  window.DenIslandUI = { parentPanel, screen, door, style, CHOWDIE, needLine, loadTreats };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', door); else door();
})();
