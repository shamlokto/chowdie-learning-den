/* The island's door: with island time left (or no limit) the game starts; otherwise Chowdie's lock screen shows how to
   earn time, and the game starts from there once there is time (a lesson in another tab, or a parent's PIN). */
const T = window.DenIslandTime, UI = window.DenIslandUI;
const storage = (() => { try { return window.localStorage; } catch (e) { return null; } })();
const kid = (() => { try { return storage.getItem('denUser'); } catch (e) { return null; } })();

async function start() {
  await import('./main.js');
  if (!T || !UI || !storage) return;
  const { createTimeLimit } = await import('./timelimit.js');
  window.__denTimeLimit = createTimeLimit({ T, UI, storage, kid, hooks: window.__denTime });
}

const left = T && UI && storage ? T.status(T.load(storage, new Date()), kid).left : Infinity;   // rules missing: the game opens
if (left > 0) start();
else {
  document.getElementById('loading')?.classList.add('gone');
  window.__denLocked = UI.screen({ mode: 'locked', kid, onGo: () => { window.__denLocked = null; document.getElementById('loading')?.classList.remove('gone'); start(); } });
}
