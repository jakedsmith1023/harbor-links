'use strict';
/* 0.26: controllers, vibration and playing offline.
   A controller plays the whole game: hold A to swing back, let go, tap A on the beats. The d-pad (or left stick) aims
   and changes clubs, B cancels or goes back, X is the shot type, Y the golfer's view, the bumpers shape the shot. In the
   menus the d-pad moves between buttons and A presses them. It's read every few milliseconds, not once a frame, so a
   tap is timed as closely as a key. */
const PAD = { on: false, was: [], rep: {}, timer: 0 };
const PAD_LBL = { swing: 'A', left: '◀', right: '▶', clubUp: '▲', clubDown: '▼', shot: 'X', drawShape: 'LB', fadeShape: 'RB', view: 'Y', cancel: 'B', pause: 'START', details: 'SELECT', practice: 'LT', ball: 'RS' };
const padPlaying = () => screen === 'game' && !overlay && $('levelUp').hidden;
const padNow = () => { try { return [...navigator.getGamepads()].find(g => g && g.connected) || null; } catch (e) { return null; } };

/* a short buzz on a phone (Android; iPhones don't allow it from a web page) or in the controller */
function buzz(ms, hard = 0.5) {
  if (!settings.vibrate) return;
  const g = PAD.on && padNow(), a = g && g.vibrationActuator;
  if (a && a.playEffect) { a.playEffect('dual-rumble', { duration: Math.max(30, ms), strongMagnitude: hard, weakMagnitude: Math.min(1, hard + 0.2) }).catch(() => {}); return; }
  if (touchMode && navigator.vibrate) try { navigator.vibrate(ms); } catch (e) { /* not allowed */ }
}

// buttons and the left stick as one list of on/off switches: 12 to 15 are up, down, left, right
function padRead(g) {
  const b = g.buttons.map(x => x.pressed), [x = 0, y = 0] = g.axes;
  b[12] = b[12] || y < -0.6; b[13] = b[13] || y > 0.6; b[14] = b[14] || x < -0.5; b[15] = b[15] || x > 0.5;
  return b;
}
const PAD_KEYS = { 0: 'Enter', 2: 'q', 3: 'v', 4: 'z', 5: 'x', 6: 'p', 7: 'm', 8: 'i', 9: 'Escape', 11: 'b', 12: 'ArrowUp', 13: 'ArrowDown', 14: 'ArrowLeft', 15: 'ArrowRight' };
function padDown(i, repeat) {
  if (!repeat) { setTouch(false); lastInput = performance.now(); if (!PAD.used) { PAD.used = true; document.body.classList.add('pad'); syncControls(); } }
  if (screen === 'splash') return repeat || onKeyDown(fakeKey(), true);
  if (padPlaying()) {
    if (i === 1) { if (!repeat) onKeyDown(fakeKey('c'), true); return; }
    if (i === 3 && dropWaiting()) { if (!repeat) replayShot(performance.now()); return; }
    if (PAD_KEYS[i]) onKeyDown(fakeKey(PAD_KEYS[i], !!repeat), true);
    return;
  }
  if (!$('levelUp').hidden) { if (!repeat && (i === 0 || i === 1)) onKeyDown(fakeKey(), true); return; }
  if (i >= 12 && i <= 15) return padMove(i);
  if (repeat) return;
  if (i === 1 || i === 9) return onKeyDown(fakeKey('Escape'), true);
  if (i === 0) { const e = document.activeElement; if (e && e !== document.body && padRoot().contains(e)) { if (e.tagName !== 'SELECT' && e.type !== 'range') e.click(); } else padMove(13); }
}
function padUp(i) { if (PAD_KEYS[i]) onKeyUp(fakeKey(PAD_KEYS[i]), true); }
const padRoot = () => overlay ? $(overlay) : document.querySelector('#stage > .screen:not([hidden])') || document.body;
// move to the nearest button that way; on a slider or a list, left and right change it
function padMove(i) {
  const e = document.activeElement, dx = i === 14 ? -1 : i === 15 ? 1 : 0, dy = i === 12 ? -1 : i === 13 ? 1 : 0, root = padRoot();
  if (dx && e && e.type === 'range') { dx > 0 ? e.stepUp() : e.stepDown(); e.dispatchEvent(new Event('input')); return; }
  if (dx && e && e.tagName === 'SELECT') { e.selectedIndex = clamp(e.selectedIndex + dx, 0, e.options.length - 1); e.dispatchEvent(new Event('change')); return; }
  const L = [...root.querySelectorAll('button,input,select,summary')].filter(b => !b.disabled && b.offsetWidth && !b.classList.contains('xclose')); if (!L.length) return;
  const mid = r => ({ x: r.left + r.width / 2, y: r.top + r.height / 2 }), at = L.includes(e) ? mid(e.getBoundingClientRect()) : null;
  let best = at ? null : L[0], bd = 1e9;
  if (at) for (const b of L) { if (b === e) continue; const m = mid(b.getBoundingClientRect()), along = (m.x - at.x) * dx + (m.y - at.y) * dy, off = Math.abs((m.x - at.x) * dy) + Math.abs((m.y - at.y) * dx); if (along < 4) continue; const d = along + off * 2; if (d < bd) { bd = d; best = b; } }
  if (best) { best.focus(); best.scrollIntoView({ block: 'nearest' }); Sound.ui(); }
}
function padPoll() {
  const g = padNow(), now = performance.now(); if (!g) return;
  const b = padRead(g);
  for (let i = 0; i < Math.max(16, b.length); i++) {
    const p = !!b[i], w = !!PAD.was[i];
    if (p && !w) { PAD.rep[i] = now + 340; PAD.was[i] = true; padDown(i); }
    else if (!p && w) { PAD.was[i] = false; padUp(i); }
    else if (p && i >= 12 && now > PAD.rep[i]) { PAD.rep[i] = now + 75; padDown(i, true); }
  }
}
function padCheck() {
  const on = !!padNow(); if (on === PAD.on) return;
  PAD.on = on; clearInterval(PAD.timer); PAD.was = [];
  if (on) { PAD.timer = setInterval(padPoll, 4); toast('CONTROLLER CONNECTED', { small: true }); }
  else { PAD.used = false; document.body.classList.remove('pad'); if (screen === 'game') gameInterrupt(); syncControls(); }
}
addEventListener('gamepadconnected', padCheck); addEventListener('gamepaddisconnected', padCheck);
addEventListener('keydown', () => { if (PAD.used) { PAD.used = false; document.body.classList.remove('pad'); syncControls(); } }, { capture: true });

/* offline: only on the live site (a page opened from a folder can't, and doesn't need to) */
if ('serviceWorker' in navigator && location.protocol === 'https:') addEventListener('load', () => navigator.serviceWorker.register(`sw.js?v=${VERSION}`).catch(() => {}));
