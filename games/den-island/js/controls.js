// Den Island controls: thumb-stick, keys, tap-to-walk and the orbit camera (from the look-and-feel test).
// iPad: stick, tap the ground to walk, drag or pinch to look. Laptop: WASD or arrows, click to walk, drag or scroll.
export function makeControls({ THREE, cv, camera, scene, touchy, reduceMotion, groundTop, waterY, onTap, onKey, route = null }) {
  const keys = new Set();
  let walkTarget = null, stuck = 0, waypoints = [], walkNear = 0;   // route(x, z) -> [{ x, z }] goes round walls (pathfind.js); walkNear: stop this close
  const marker = new THREE.Mesh(new THREE.RingGeometry(0.28, 0.42, 4, 1), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, depthWrite: false }));
  marker.rotation.x = -Math.PI / 2; marker.visible = false; marker.renderOrder = 4; scene.add(marker);
  const clearWalk = () => { walkTarget = null; waypoints = []; walkNear = 0; marker.visible = false; stuck = 0; };

  const typing = e => e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA');
  addEventListener('keydown', e => {
    if (typing(e)) return;
    const k = e.key.toLowerCase();
    if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) {
      if (e.target && e.target.closest && e.target.closest('[role="dialog"]')) return;
      keys.add(k); e.preventDefault(); clearWalk();
    } else onKey(k, e);
  });
  addEventListener('keyup', e => keys.delete(e.key.toLowerCase()));
  addEventListener('blur', () => keys.clear());

  const cam = { yaw: 0, pitch: 0.6, dist: touchy ? 14 : 13, target: new THREE.Vector3() };

  // ---- thumb-stick ----
  const stick = { el: document.getElementById('stick'), id: null, x: 0, y: 0 };
  const knob = stick.el.querySelector('.knob');
  function moveStick(e) {
    const r = stick.el.getBoundingClientRect();
    let dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
    const max = r.width * 0.36, d = Math.hypot(dx, dy);
    if (d > max) { dx *= max / d; dy *= max / d; }
    stick.x = dx / max; stick.y = dy / max;
    knob.style.transform = `translate(${dx}px, ${dy}px)`;
  }
  stick.el.addEventListener('pointerdown', e => {
    e.preventDefault(); stick.id = e.pointerId;
    try { stick.el.setPointerCapture(e.pointerId); } catch (err) { /* pointer already gone */ }
    moveStick(e); clearWalk();
  });
  stick.el.addEventListener('pointermove', e => { if (e.pointerId === stick.id) moveStick(e); });
  const endStick = e => { if (e.pointerId !== stick.id) return; stick.id = null; stick.x = stick.y = 0; knob.style.transform = ''; };
  stick.el.addEventListener('pointerup', endStick); stick.el.addEventListener('pointercancel', endStick);
  addEventListener('touchstart', () => document.body.classList.add('touch'), { passive: true, once: true });

  // ---- drag / pinch to look, tap to walk (or build) ----
  const pointers = new Map();
  let pinch = null;
  let multi = false;  // this gesture has had two fingers down: it can never end as a tap (no stray block placed after a pinch)
  cv.addEventListener('pointerdown', e => {
    try { cv.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, t: performance.now(), moved: 0 });
    if (pointers.size >= 2) multi = true;
    if (pointers.size === 2) { const [a, b] = [...pointers.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 }; }
  });
  cv.addEventListener('pointermove', e => {
    const p = pointers.get(e.pointerId); if (!p) return;
    const dx = e.clientX - p.x, dy = e.clientY - p.y;
    p.x = e.clientX; p.y = e.clientY; p.moved = Math.max(p.moved, Math.hypot(p.x - p.sx, p.y - p.sy));
    if (pointers.size >= 2 && pinch) {
      const [a, b] = [...pointers.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y), mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
      cam.dist = THREE.MathUtils.clamp(cam.dist * pinch.d / Math.max(20, d), 5, 20);
      cam.yaw -= (mx - pinch.mx) * 0.008; cam.pitch = THREE.MathUtils.clamp(cam.pitch + (my - pinch.my) * 0.005, 0.12, 1.25);
      pinch = { d, mx, my };
    } else if (p.moved > 8) {
      cam.yaw -= dx * 0.007; cam.pitch = THREE.MathUtils.clamp(cam.pitch + dy * 0.005, 0.12, 1.25);
    }
  });
  const endPointer = e => {
    const p = pointers.get(e.pointerId); if (!p) return;
    pointers.delete(e.pointerId);
    if (pointers.size < 2) pinch = null;
    const wasMulti = multi;
    if (pointers.size === 0) multi = false;
    if (e.type === 'pointerup' && !wasMulti && p.moved < 8 && performance.now() - p.t < 600 && pointers.size === 0) onTap(e.clientX, e.clientY);
  };
  cv.addEventListener('pointerup', endPointer); cv.addEventListener('pointercancel', endPointer);
  cv.addEventListener('wheel', e => { e.preventDefault(); cam.dist = THREE.MathUtils.clamp(cam.dist * (1 + Math.sign(e.deltaY) * 0.08), 5, 20); }, { passive: false });
  cv.addEventListener('contextmenu', e => e.preventDefault());

  /* the wanted move this frame, in world space: { mx, mz, mag } (mag 0 = stand still) */
  function intent(player) {
    let ix = 0, iy = 0;
    if (keys.has('a') || keys.has('arrowleft')) ix -= 1;
    if (keys.has('d') || keys.has('arrowright')) ix += 1;
    if (keys.has('w') || keys.has('arrowup')) iy += 1;
    if (keys.has('s') || keys.has('arrowdown')) iy -= 1;
    if (stick.id !== null) { ix = stick.x; iy = -stick.y; }
    const fx = -Math.sin(cam.yaw), fz = -Math.cos(cam.yaw), rx = Math.cos(cam.yaw), rz = -Math.sin(cam.yaw);
    let mx = fx * iy + rx * ix, mz = fz * iy + rz * ix;
    let mag = Math.min(1, Math.hypot(mx, mz));
    if (mag > 0.05) clearWalk();
    else if (walkTarget) {
      let wp = waypoints[0] || walkTarget, d = Math.hypot(wp.x - player.x, wp.z - player.z);
      while (waypoints.length > 1 && d < 0.35) { waypoints.shift(); wp = waypoints[0]; d = Math.hypot(wp.x - player.x, wp.z - player.z); }   // a corner reached: on to the next
      const last = waypoints.length <= 1, left = Math.hypot(walkTarget.x - player.x, walkTarget.z - player.z);
      if ((last && d < 0.12) || (walkNear && left < walkNear)) { clearWalk(); mag = 0; }
      else { const dx = wp.x - player.x, dz = wp.z - player.z; mx = dx / d; mz = dz / d; mag = last ? Math.min(1, d * 2.5) : 1; }
    } else mag = 0;
    return { mx, mz, mag };
  }
  /* called after a move: a tap-walk that makes no progress gives up */
  function progress(dt, moved, step) {
    if (!walkTarget) return;
    if (moved < step * 0.2) { stuck += dt; if (stuck > 0.35) clearWalk(); } else stuck = 0;
  }

  function updateCamera(dt, player, sway) {
    const k = 1 - Math.exp(-dt * 7);
    const fx = cam.focus ? cam.focus.x : player.x, fz = cam.focus ? cam.focus.z : player.z;   // a place may frame its own spot
    cam.target.x += (fx - cam.target.x) * k;
    cam.target.z += (fz - cam.target.z) * k;
    cam.target.y += (player.y + 1.3 - cam.target.y) * (1 - Math.exp(-dt * 5));
    const cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch);
    camera.position.set(cam.target.x + Math.sin(cam.yaw) * cp * cam.dist, cam.target.y + sp * cam.dist + (reduceMotion ? 0 : sway), cam.target.z + Math.cos(cam.yaw) * cp * cam.dist);
    const g = Math.max(groundTop(camera.position.x, camera.position.z), waterY) + 0.7;
    if (camera.position.y < g) camera.position.y = g;
    camera.lookAt(cam.target);
  }

  return {
    cam, marker, intent, progress, updateCamera, clearWalk,
    snap(player) { cam.target.set(player.x, player.y + 1.3, player.z); },
    /* opts.near: stop once this close to (x, z) (walking up to someone, never into them) */
    walkTo(x, z, y, opts = {}) {
      walkTarget = { x, z }; stuck = 0; walkNear = opts.near || 0;
      waypoints = (route && route(x, z)) || [{ x, z }];
      if (y != null) { marker.position.set(x, y + 0.03, z); marker.visible = true; }
    },
    get walkPath() { return waypoints.map(p => ({ x: p.x, z: p.z })); },
    get walking() { return !!walkTarget; },
    tick(dt) { marker.rotation.z += dt * 2; },
  };
}
