/* The island clock: counts island time while the game is open and visible, gives gentle notices at 5 minutes and
   1 minute, and at zero waits for an open question to finish, saves, and shows "Time's up". Rules: island-time.js.
   A test can speed the clock up with localStorage denIslandTimeSpeed (seconds counted per real second). */
const LINES = { 300: '5 minutes of island time left.', 60: '1 minute of island time left. Time to finish up!' };
const PLACE_WAIT = 120;   // a place round (no panel open) gets up to two more minutes to finish

export function createTimeLimit({ T, UI, storage, kid, hooks, now = () => new Date(), perf = () => performance.now() }) {
  const speed = Math.max(1, +storage.getItem('denIslandTimeSpeed') || 1);
  UI.style();
  const clock = document.createElement('div');
  clock.className = 'it-clock'; clock.id = 'itClock'; clock.setAttribute('role', 'timer'); clock.setAttribute('aria-label', 'Island time left');
  document.body.appendChild(clock);
  const read = () => T.status(T.load(storage, now()), kid);
  const beta = () => !!(T.betaOpen && T.betaOpen());   // Den Island beta (island-time.js BETA_OPEN): the clock never ends a visit
  let last = perf(), prevLeft = read().left, phase = 'play', waited = 0, endScreen = null;
  const said = [], notices = [];

  function show(s) {
    clock.hidden = s.left === Infinity;
    if (s.left === Infinity) return;
    clock.textContent = '🏝️ ' + T.clockText(s.left);
    const c = document.getElementById('coins');   // sits in the coins row, just right of the coins pill
    if (c) { const r = c.getBoundingClientRect(); clock.style.left = Math.round(r.right + 8) + 'px'; clock.style.top = Math.round(r.top) + 'px'; }
    clock.classList.toggle('low', s.left <= 60);
  }
  function speak(text) {
    if (!hooks.voiceOn) return;
    said.push(text);
    try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text); u.rate = 0.95; u.lang = 'en-GB'; speechSynthesis.speak(u); } catch (e) { /* no device voice */ }
  }
  function end() {
    if (beta()) { phase = 'play'; return; }
    phase = 'over';
    hooks.save();
    hooks.hold(true);
    endScreen = UI.screen({ mode: 'timesup', kid, onGo: () => { endScreen = null; phase = 'play'; waited = 0; prevLeft = null; last = perf(); hooks.hold(false); tick(); } });
  }
  function tick() {
    const t = perf(), ms = t - last; last = t;
    if (phase === 'over') return;
    if (document.visibilityState !== 'visible') return;   // only while the game is open and seen
    if (beta()) { show(read()); prevLeft = Infinity; phase = 'play'; waited = 0; return; }
    const dt = T.tickSecs(ms, speed, 5);
    let s = read();
    if (s.left > 0 && s.left !== Infinity && dt > 0) {
      T.update(storage, st => { T.setUsed(st, kid, st.kids[T.kidOf(kid)].used + Math.min(dt, s.left)); }, now());
      s = read();
    }
    show(s);
    if (prevLeft !== null) {
      const n = T.notice(prevLeft, s.left);
      if (n) { notices.push(n); hooks.toast(LINES[n], 5); speak(LINES[n]); }
    }
    prevLeft = s.left;
    if (s.left > 0) { phase = 'play'; waited = 0; return; }
    const busy = hooks.busy();
    if (busy === 'question') { phase = 'waiting'; return; }
    if (busy === 'place' && waited < PLACE_WAIT) { phase = 'waiting'; waited += dt; return; }
    end();
  }
  const timer = setInterval(tick, 1000);
  document.addEventListener('visibilitychange', () => { last = perf(); });
  show(read());

  return {
    snapshot: () => { const s = read(); return { beta: beta(), left: s.left, used: s.used, phase, notices: notices.slice(), said: said.slice(), clock: clock.hidden ? null : clock.textContent, screen: !!endScreen }; },
    tick,
    stop() { clearInterval(timer); clock.remove(); },
  };
}
