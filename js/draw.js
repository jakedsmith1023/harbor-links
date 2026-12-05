'use strict';
// Canvas helpers: shapes, the isometric camera, bubbly text, particles and the big feedback words.

// Safari before 16 has no roundRect: draw it from arcs (radius as one number or [tl, tr, br, bl])
if (!CanvasRenderingContext2D.prototype.roundRect) CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r = 0) {
  const [a, b, c, d] = Array.isArray(r) ? (r.length === 4 ? r : [r[0], r[0], r[0], r[0]]) : [r, r, r, r];
  this.moveTo(x + a, y); this.arcTo(x + w, y, x + w, y + h, b); this.arcTo(x + w, y + h, x, y + h, c);
  this.arcTo(x, y + h, x, y, d); this.arcTo(x, y, x + w, y, a); this.closePath();
};
const cv = document.getElementById('c'), ctx = cv.getContext('2d');
const W = 900, H = 600;
/* The game is laid out on a 900×600 board (the HUD, the swing meters and every layout number use it),
   but the canvas covers the whole window, edge to edge: the board sits in the middle and the world
   (sky, course, woods, lake) keeps going out to every edge. The game's controls and panels float over
   the corners of the view (see layoutHud).
   VIEW is the visible part of the world in board units (it runs past 0..W and 0..H), BOARD is where the
   board sits on the page in CSS pixels, and RS is canvas pixels per board unit (sharp on Retina and
   phones; capped by the graphics setting, and lowered on Auto when frames come too slowly). */
const VIEW = { x0: 0, y0: 0, x1: W, y1: H };
const BOARD = { x: 0, y: 0, s: 1, gutter: 0 };
let RS = 1, perfCap = 2, perfLow = false, fitKey = '';
const viewW = () => VIEW.x1 - VIEW.x0, viewH = () => VIEW.y1 - VIEW.y0;
function fillView(c) { ctx.fillStyle = c; ctx.fillRect(VIEW.x0, VIEW.y0, viewW(), viewH()); }
function fitCanvas() {
  const vw = document.documentElement.clientWidth || innerWidth, vh = document.documentElement.clientHeight || innerHeight;
  if (!vw || !vh) return;
  const G = 0;                                                             // the controls float over the course's corners
  const s = Math.min(vh / H, (vw - 2 * G) / W);
  const bx = (vw - W * s) / 2, by = (vh - H * s) / 2;
  const dpr = window.devicePixelRatio || 1;
  let pe = Math.min(dpr, settings.gfx === 'low' ? 1 : settings.gfx === 'high' ? 3 : perfCap);
  pe = Math.max(0.75, Math.min(pe, Math.sqrt(5e6 / (vw * vh))));         // keep the canvas a sane size on big screens
  const key = [vw, vh, s, pe, G].join('|');
  if (key === fitKey) return;
  fitKey = key;
  // the notch and rounded corners on phones held sideways: the HUD keeps clear of them
  if (!fitCanvas.probe) { const p = fitCanvas.probe = document.createElement('div'); p.style.cssText = 'position:fixed;visibility:hidden;pointer-events:none;padding-left:env(safe-area-inset-left);padding-right:env(safe-area-inset-right)'; document.body.appendChild(p); }
  const pc = getComputedStyle(fitCanvas.probe);
  Object.assign(BOARD, { x: bx, y: by, s, gutter: Math.max(G, bx), sal: parseFloat(pc.paddingLeft) || 0, sar: parseFloat(pc.paddingRight) || 0 });
  Object.assign(VIEW, { x0: -bx / s, y0: -by / s, x1: (vw - bx) / s, y1: (vh - by) / s });
  RS = s * pe; cv.pe = pe;
  cv.width = Math.round(vw * pe); cv.height = Math.round(vh * pe);
  cv.style.width = vw + 'px'; cv.style.height = vh + 'px';
  const st = document.getElementById('stage').style;
  st.left = bx + 'px'; st.top = by + 'px'; st.width = W * s + 'px'; st.height = H * s + 'px';
  document.documentElement.style.setProperty('--gw', Math.max(G, bx) + 'px');
  document.documentElement.style.setProperty('--bs', s);
}
// draw in board units from here on: the board's corner at its place on the page
const boardTransform = () => ctx.setTransform(RS, 0, 0, RS, BOARD.x * cv.pe, BOARD.y * cv.pe);
const fpQ = big => settings.gfx === 'low' || perfLow ? 0.6 : Math.min(RS, big ? 1.5 : 2);
// on Auto, watch how long each frame takes to draw; if it is struggling, step the sharpness down
const perf = { n: 0, ms: 0 };
function watchPerf(ms) {
  if (settings.gfx !== 'auto' || document.hidden || ms > 250) return;
  perf.ms += ms;
  if (++perf.n < 120) return;
  const avgMs = perf.ms / perf.n; perf.n = perf.ms = 0;
  if (avgMs < 13) return;
  if (cv.pe > 1) { perfCap = Math.max(1, cv.pe - 0.5); fitKey = ''; fitCanvas(); }
  else perfLow = true;
}
// one typeface for the whole game, on the canvas and in the menus: a warm book serif, like a clubhouse scorecard
// one soft, rounded face for the whole game: SF Pro Rounded on Apple devices, a rounded fallback elsewhere
const SERIF = 'ui-rounded,"SF Pro Rounded","Nunito","Hiragino Maru Gothic ProN","Varela Round","Arial Rounded MT Bold",system-ui,sans-serif', FONT_UI = SERIF, FONT = SERIF;
const $ = id => document.getElementById(id);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
// a Tempo Time shot sets everyone dancing for a few beats: hop (0..1), sway (-1..1), and which way they face
let danceAt = 0;
const DANCE_MS = 3200, DANCE_BEAT = 460;
function dance(now, seed = 0) {
  const t = now - danceAt;
  if (!danceAt || t < 0 || t > DANCE_MS) return null;
  const fade = Math.min(1, (DANCE_MS - t) / 400, t / 120), ph = t / DANCE_BEAT * Math.PI + seed;
  return { hop: Math.abs(Math.sin(ph)) * fade, sway: Math.sin(ph / 2) * fade, flip: Math.floor(t / DANCE_BEAT + seed) % 2 === 1, ph };
}
const avg = a => a.reduce((s, v) => s + v, 0) / a.length;
const angDiff = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
const hexRgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
const mix = (a, b, t) => {
  const A = hexRgb(a), B = hexRgb(b); t = clamp(t, 0, 1);
  return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join('');
};
const easeOut = t => 1 - (1 - t) ** 3;
const elastic = t => t <= 0 ? 0 : t >= 1 ? 1 : 2 ** (-10 * t) * Math.sin((t * 10 - 0.75) * (2 * Math.PI / 3)) + 1;
function bounceOut(t) {
  const n = 7.5625, d = 2.75;
  if (t < 1 / d) return n * t * t;
  if (t < 2 / d) return n * (t -= 1.5 / d) * t + 0.75;
  if (t < 2.5 / d) return n * (t -= 2.25 / d) * t + 0.9375;
  return n * (t -= 2.625 / d) * t + 0.984375;
}

function ell(x, y, rx, ry, c) { ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), 0, 0, 7); ctx.fill(); }
function rrect(x, y, w, h, r, c) { ctx.fillStyle = c; ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill(); }
function path(pts) { ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)); ctx.closePath(); }
function fillPts(pts, c) { ctx.fillStyle = c; path(pts); ctx.fill(); }
function line(a, b) { ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
// rounded label; returns its width so pills can be laid out in a row
function pill(text, x, y, align = 'left', size = 15, bg = '#0e120ebb', fg = '#f3ead8') {
  ctx.font = `700 ${size - 1}px ${FONT_UI}`;
  const w = ctx.measureText(text).width + size * 1.4, h = size * 2;
  const x0 = align === 'left' ? x : align === 'right' ? x - w : x - w / 2;
  rrect(x0, y, w, h, h / 2, bg);
  ctx.fillStyle = fg; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(text, x0 + w / 2, y + h / 2 + 1);
  ctx.textBaseline = 'alphabetic';
  return w;
}

/* ---------- isometric camera ----------
   The camera sits behind the ball (bx, by) looking along `heading` (0 = +y, world yards).
   Forward runs up-right on screen, right of target runs down-right, height runs up. */
const cam = { ox: 345, oy: 470, S: 1.7, HX: 1.4, bx: 0, by: 0, heading: 0 };
function iso(x, y, h = 0) {
  const dx = x - cam.bx, dy = y - cam.by, s = Math.sin(cam.heading), c = Math.cos(cam.heading);
  const lat = dx * c - dy * s, out = dx * s + dy * c;
  return { x: cam.ox + (out + lat) * 0.866 * cam.S, y: cam.oy + (lat - out) * 0.5 * cam.S - h * cam.HX * cam.S };
}

function isoInv(X, Y) {
  const sum = (X - cam.ox) / (0.866 * cam.S), dif = (Y - cam.oy) / (0.5 * cam.S);
  const lat = (sum + dif) / 2, out = (sum - dif) / 2, s = Math.sin(cam.heading), c = Math.cos(cam.heading);
  return { x: cam.bx + lat * c + out * s, y: cam.by - lat * s + out * c };
}

/* ---------- bubbly text ---------- */
function bubble(text, x, y, size, color, o = {}) {
  ctx.save();
  ctx.translate(x, y);
  if (o.rot) ctx.rotate(o.rot);
  if (o.scale !== undefined) ctx.scale(o.scale, o.scale);
  ctx.globalAlpha = o.alpha ?? 1;
  ctx.font = `900 ${size}px ${FONT}`;
  ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  const grad = ctx.createLinearGradient(0, -size * 0.5, 0, size * 0.5);
  grad.addColorStop(0, mix(color, '#ffffff', 0.6)); grad.addColorStop(0.55, color); grad.addColorStop(1, mix(color, '#000000', 0.3));
  const glyph = (ch, gx, gy) => {
    ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillText(ch, gx + size * 0.03, gy + size * 0.09);
    ctx.strokeStyle = o.outline || '#2a160a'; ctx.lineWidth = size * 0.2; ctx.strokeText(ch, gx, gy);
    ctx.fillStyle = grad; ctx.fillText(ch, gx, gy);
  };
  if (o.wave) {                    // letters bob one after another
    ctx.textAlign = 'left';
    let cx = -ctx.measureText(text).width / 2;
    [...text].forEach((ch, i) => { glyph(ch, cx, Math.sin((o.t || 0) * 5 - i * 0.55) * size * 0.06); cx += ctx.measureText(ch).width; });
  } else { ctx.textAlign = 'center'; glyph(text, 0, 0); }
  ctx.restore();
}

/* ---------- particles ---------- */
const parts = [];
function burst(x, y, o) {
  for (let i = 0; i < o.n; i++) {
    const a = Math.random() * Math.PI * 2, s = o.speed * (0.3 + Math.random() * 0.9);
    parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - (o.up || 0), life: o.life * (0.6 + Math.random() * 0.6), max: o.life,
      c: o.colors[i % o.colors.length], shape: o.shape, size: o.size * (0.6 + Math.random() * 0.8), g: o.gravity, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.3 });
  }
}
function star(x, y, r, rot) {
  ctx.beginPath();
  for (let i = 0; i < 8; i++) { const a = rot + i * Math.PI / 4, rr = i % 2 ? r * 0.35 : r; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
  ctx.closePath(); ctx.fill();
}
function drawParts(dt) {
  const k = dt * 60;
  for (let i = parts.length - 1; i >= 0; i--) {
    const p = parts[i];
    p.life -= dt;
    if (p.life <= 0) { parts.splice(i, 1); continue; }
    p.vy += p.g * k; p.vx *= 0.985; p.x += p.vx * k; p.y += p.vy * k; p.rot += p.vr * k;
    ctx.globalAlpha = clamp(p.life / p.max * 1.5, 0, 1); ctx.fillStyle = p.c;
    if (p.shape === 'star') star(p.x, p.y, p.size, p.rot);
    else if (p.shape === 'confetti') { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2); ctx.restore(); }
    else { ctx.beginPath(); ctx.arc(p.x, p.y, p.size / 2, 0, 7); ctx.fill(); }
  }
  ctx.globalAlpha = 1;
}

/* ---------- feedback: one big word, a short line under it, toasts, shake and flash ---------- */
const fb = { w: null, sub: null, subT: 0, toast: null, toastT: 0, flash: null };
let shake = 0;
const SPARKS = ['#fff6a8', '#ffd34d', '#ffffff', '#7dffb0'];
const CONFETTI = ['#ffd34d', '#35e07a', '#ff5d8f', '#4db8ff', '#ffffff', '#b14dff'];

// fx: pop | sparkle | slam | drop | zip | tiltL | tiltR | score
function showWord(text, color, fx, o = {}) {
  const now = performance.now();
  const size = o.size ?? (fx === 'slam' ? 130 : fx === 'sparkle' || fx === 'score' ? 100 : 86);
  fb.w = { text, color, fx, t0: now, y: o.y ?? 150, size, out: 0 };
  fb.sub = null;
  const y = fb.w.y;
  if (fx === 'sparkle') { burst(W / 2, y, { n: 60, colors: SPARKS, speed: 7, life: 1.5, shape: 'star', gravity: 0.03, size: 7 }); Sound.sparkle(); }
  if (fx === 'slam') { shake = 26; fb.flash = { c: color, t0: now }; Sound.slam(); }
  if (fx === 'drop') setTimeout(() => burst(W / 2, y + size * 0.4, { n: 30, colors: ['#6b4a2b', '#8a5a2b', '#4a3220', '#5b7a2a'], speed: 6, life: 1.1, shape: 'dirt', gravity: 0.25, size: 6, up: 3 }), 250);
  if (o.confetti) burst(W / 2, y, { n: 120, colors: CONFETTI, speed: 10, life: 2.4, shape: 'confetti', gravity: 0.12, size: 10, up: 4 });
}
function setSub(text) { fb.sub = text; fb.subT = performance.now(); }
function hideWord() { if (fb.w && !fb.w.out) fb.w.out = performance.now(); fb.sub = null; }
function clearWord() { fb.w = null; fb.sub = null; fb.toast = null; }
function toast(text) { fb.toast = text; fb.toastT = performance.now(); }

function drawWord(now) {
  const w = fb.w;
  if (w) {
    const t = (now - w.t0) / 1000;
    let a = 1;
    if (w.out) { a = 1 - (now - w.out) / 200; if (a <= 0) { fb.w = null; return; } }
    let x = W / 2, y = w.y, sc = 1, rot = 0, size = w.size;
    const el = elastic(clamp(t / 0.7, 0, 1));
    switch (w.fx) {
      case 'slam':                   // crashes in from huge, wobbles, then settles a little smaller
        sc = t < 0.2 ? 3.4 - 2.4 * easeOut(t / 0.2) : 1 + 0.1 * Math.sin((t - 0.2) * 32) * Math.exp(-(t - 0.2) * 5);
        sc *= lerp(1, 0.78, clamp((t - 1.3) / 0.4, 0, 1));
        y = lerp(H / 2 - 20, w.y, clamp((t - 1.3) / 0.4, 0, 1));
        break;
      case 'drop': y = w.y - 260 * (1 - bounceOut(clamp(t / 0.75, 0, 1))); break;
      case 'zip': x = W / 2 + 800 * (1 - easeOut(clamp(t / 0.3, 0, 1))); rot = -0.06; break;
      case 'tiltL': x = W / 2 - 160 * (1 - el); rot = -0.1 * el; sc = 0.4 + 0.6 * el; break;
      case 'tiltR': x = W / 2 + 160 * (1 - el); rot = 0.1 * el; sc = 0.4 + 0.6 * el; break;
      default: sc = el;
    }
    const glow = w.fx === 'sparkle' || w.fx === 'score';
    if (w.fx === 'sparkle' && t < 2.2 && Math.random() < 0.4)
      burst(x + (Math.random() - 0.5) * size * 4, y + (Math.random() - 0.5) * size, { n: 1, colors: SPARKS, speed: 0.4, life: 0.9, shape: 'star', gravity: 0, size: 6 });
    const wo = { scale: Math.max(0.01, sc), rot, wave: w.fx !== 'slam' && w.fx !== 'zip', t };
    // the glow is a soft pass behind the word; the word itself is drawn on top without it, so the
    // color never bleeds into the outline and the letters stay easy to read
    if (glow) { ctx.save(); ctx.shadowColor = w.color; ctx.shadowBlur = 24 + 8 * Math.sin(t * 5); bubble(w.text, x, y, size, w.color, Object.assign({ alpha: a * 0.5 }, wo)); ctx.restore(); }
    bubble(w.text, x, y, size, w.color, Object.assign({ alpha: a, outline: '#1a0e06' }, wo));
    if (fb.sub) {
      const st = (now - fb.subT) / 1000;
      bubble(fb.sub, W / 2, w.y + size * 0.72, 28, '#ffffff', { scale: Math.max(0.01, elastic(clamp(st / 0.6, 0, 1))), alpha: a });
    }
  }
  if (fb.toast) {
    const t = (now - fb.toastT) / 1000;
    if (t > 2) fb.toast = null;
    else bubble(fb.toast, W / 2, H / 2 + 70, 30, '#ffffff', { scale: elastic(clamp(t / 0.5, 0, 1)), alpha: clamp((2 - t) / 0.3, 0, 1) });
  }
}
function drawFlash(now) {
  const f = fb.flash;
  if (!f) return;
  const t = (now - f.t0) / 1000;
  if (t > 0.6) { fb.flash = null; return; }
  const g = ctx.createRadialGradient(W / 2, H / 2, H * 0.2, W / 2, H / 2, H * 0.9);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, f.c);
  ctx.globalAlpha = 0.55 * (1 - t / 0.6); fillView(g);
  ctx.globalAlpha = 1;
}
