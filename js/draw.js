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
  const { w: vw, h: vh } = measurePage();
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
  if (!fitCanvas.probe) { const p = fitCanvas.probe = document.createElement('div'); p.style.cssText = 'position:fixed;visibility:hidden;pointer-events:none;padding-left:var(--sl);padding-right:var(--sr)'; document.body.appendChild(p); }
  const pc = getComputedStyle(fitCanvas.probe);
  Object.assign(BOARD, { x: bx, y: by, s, gutter: Math.max(G, bx), sal: parseFloat(pc.paddingLeft) || 0, sar: parseFloat(pc.paddingRight) || 0 });
  Object.assign(VIEW, { x0: -bx / s, y0: -by / s, x1: (vw - bx) / s, y1: (vh - by) / s });
  RS = s * pe; cv.pe = pe;
  cv.width = Math.round(vw * pe); cv.height = Math.round(vh * pe);
  cv.style.width = vw + 'px'; cv.style.height = vh + 'px';
  const st = document.getElementById('stage').style;
  const wide = vh <= 540 && vw > vh;                                      // 0.28: on a phone the menus get the whole screen, not just the board
  st.left = (wide ? 0 : bx) + 'px'; st.top = by + 'px'; st.width = (wide ? vw : W * s) + 'px'; st.height = H * s + 'px';
  document.documentElement.style.setProperty('--gw', Math.max(G, bx) + 'px');
  document.documentElement.style.setProperty('--bs', s);
}
// draw in board units from here on: the board's corner at its place on the page
// 0.28: canvas words are never smaller than this many screen pixels, whatever the board is scaled to
const minPx = (size, px = 10) => Math.max(size, px / BOARD.s);
const smallScreen = () => touchMode && BOARD.s < 0.8;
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
  if (cv.pe > 1) { perfCap = Math.max(1, cv.pe - 0.5); fitKey = ''; }       // 0.28: refitted at the start of the next frame (doing it here wiped the frame just drawn: a black flash)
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
  size = minPx(size, 10.5);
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
/* 0.17: people, carts and the ball share one scale. True to life they'd be specks at this zoom, so all of
   them are drawn FIG_K times life size, the same for each, so a cart stands as tall as a golfer and a ball
   is a small dot at their feet. */
const FIG_K = 2.2;
const figPx = () => Math.max(9, 1.9 * cam.HX * cam.S * FIG_K);          // a golfer's height on screen
const ballR = () => clamp(0.75 * cam.S, 1.6, 3.2);                       // the ball's radius on screen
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
  ctx.font = `800 ${size}px ${FONT}`;
  ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  if ('letterSpacing' in ctx) ctx.letterSpacing = `${(size * 0.06).toFixed(1)}px`;
  const grad = ctx.createLinearGradient(0, -size * 0.5, 0, size * 0.5);
  grad.addColorStop(0, mix(color, '#ffffff', 0.6)); grad.addColorStop(0.55, color); grad.addColorStop(1, mix(color, '#000000', 0.3));
  const glyph = (ch, gx, gy) => {
    ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillText(ch, gx + size * 0.02, gy + size * 0.05);
    ctx.strokeStyle = o.outline || '#1a2a1e'; ctx.lineWidth = Math.max(2, size * 0.1); ctx.strokeText(ch, gx, gy);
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
  // 0.18: every big word is smaller and quieter: discreet, but still a little reward
  const size = Math.round((o.size ?? (fx === 'slam' ? 130 : fx === 'sparkle' || fx === 'score' ? 100 : 86)) * 0.5);
  fb.w = { text, color, fx, t0: now, y: o.y ?? 150, size, out: 0 };
  fb.sub = null;
  const y = fb.w.y;
  if (fx === 'sparkle') { burst(W / 2, y, { n: 24, colors: SPARKS, speed: 4, life: 1.2, shape: 'star', gravity: 0.03, size: 4 }); Sound.sparkle(); }
  if (fx === 'slam') { shake = 6; fb.flash = { c: color, t0: now }; Sound.slam(); }
  if (fx === 'drop') setTimeout(() => burst(W / 2, y + size * 0.4, { n: 30, colors: ['#6b4a2b', '#8a5a2b', '#4a3220', '#5b7a2a'], speed: 6, life: 1.1, shape: 'dirt', gravity: 0.25, size: 6, up: 3 }), 250);
  if (o.confetti) burst(W / 2, y, { n: 50, colors: CONFETTI, speed: 6, life: 2, shape: 'confetti', gravity: 0.12, size: 6, up: 3 });
}
/* 0.17: the hole's title is a clean card in the scorecard's style (cream, green rule, gold lettering)
   that slides down at the top centre, holds, and fades: no cartoon bubble */
// 0.22: the hole's card sits in the middle of the screen as the hole begins, with what the hole is like, and
// stays until you press Enter (or tap); `info` carries the hole's name, its par, yards, tees and a line on it
function holeCard(title, sub, note, info) { fb.hc = { title, sub, note, info, t0: performance.now(), wait: !!info }; }
const holeCardWaiting = () => !!(fb.hc && fb.hc.wait && !fb.hc.out);
function holeCardClose(now) { const c = fb.hc; if (!holeCardWaiting() || now - c.t0 < 250) return false; c.out = now; Sound.ui && Sound.ui(); return true; }
// 0.18: the discreet shot note ("Nice shot", "Stuck it · 6 ft"): small gold caps on a dark pill, top centre
function shotNote(text) { fb.note = { text, t0: performance.now() }; }
// 0.22: just faint letters, no box: a whisper of "nice shot" that drifts up and fades
function drawShotNote(now) {
  const n = fb.note; if (!n) return;
  const t = (now - n.t0) / 1000; if (t > 2.4) { fb.note = null; return; }
  const a = Math.min(1, t / 0.3, (2.4 - t) / 0.6) * 0.42, up = 8 * easeOut(Math.min(1, t / 2.4));
  ctx.save(); ctx.globalAlpha = a; ctx.font = `600 11px ${FONT}`; if ('letterSpacing' in ctx) ctx.letterSpacing = '3px';
  ctx.shadowColor = '#0006'; ctx.shadowBlur = 4;
  ctx.fillStyle = '#f6efdc'; ctx.textAlign = 'center'; ctx.fillText(n.text.toUpperCase(), (VIEW.x0 + VIEW.x1) / 2, 92 - up);
  ctx.restore();
}
function holeNote(t) { if (fb.hc) fb.hc.note = t; }
/* 0.23: the hole's introduction is a page torn from Grandpa's old golf journal: worn, stained paper, the hole
   sketched in pencil and ink from the tee up to the green, and his notes on how to play it in his own hand.
   The page is painted once per hole into its own canvas; only the prompt under it is drawn live. */
const HAND = '"Bradley Hand","Segoe Print","Ink Free","Noteworthy","Chalkboard SE","Comic Sans MS",cursive';
const JP_W = 620, JP_H = 360;
// what Grandpa wrote about each kind of hole: two lines on how it plays, and a tip
const HOLE_NOTES = {
  wide: ['Plenty of room off the tee.', 'Swing easy and let it go.', 'Tip: a good start settles the nerves.'],
  frontPond: ['All carry over the pond.', "Take one more club than you think.", "Tip: short is wet. Long is dry."],
  doubleDogleg: ['Bends one way, then the other.', 'Two good positional shots, then a wedge.', "Tip: don't try to cut both corners."],
  greenPond: ['Water guards the green.', 'Lay up to a full-swing number.', 'Tip: aim at the fat side, away from the pond.'],
  lake: ['A lake runs down one side.', 'Favour the far side of the fairway.', 'Tip: commit. Steering it is how it gets wet.'],
  dogleg: ['Doglegs round the trees.', 'Drive it to the corner, not through it.', 'Tip: a little draw (or fade) shortens it.'],
  creek: ['A brook crosses the fairway.', "Know your carry before you pull the club.", 'Tip: lay back if in doubt.'],
  bunkerRing: ['Sand all round the green.', 'Middle of the green is a good score here.', 'Tip: chip it out, no heroics.'],
  crossBunkers: ['Two bunkers pinch the landing area.', 'Thread the gap or stay short of them.', 'Tip: a 3 wood is no crime.'],
  openPar3: ['Big open green, one bunker in front.', 'Carry the bunker and it feeds on.', 'Tip: pick a spot and swing smooth.'],
  chute: ['A tight chute of trees.', 'Straight beats long here.', 'Tip: a punch keeps it under the branches.'],
  waste: ['Sandy waste down the side.', "It's playable, but it costs you.", 'Tip: aim away from it and trust it.'],
  treeIsland: ['A stand of trees in the fairway.', 'Pick a side early and stick with it.', 'Tip: the left side opens up the green.'],
  peninsula: ['The green sticks out into the water.', 'Only the green is safe.', 'Tip: middle of the green, every time.'],
  lakeCorner: ['Cut as much of the lake as you dare.', 'The bold line leaves a short iron.', 'Tip: know your carry number cold.'],
  split: ['Two ways up: pick a side.', 'Left is shorter, right is safer.', "Tip: decide on the tee, not mid-swing."],
  bigHill: ['A big hill in the middle of the fairway.', 'Carry it, or go round the low side.', 'Tip: from the slope, aim off the high side.'],
  drivable: ['A short par 4.', 'Driver can get home, if it is straight.', 'Tip: a wedge from 80 is no bad thing.'],
  cape: ['Bite off the corner, or play it safe.', 'The more you cut, the shorter it plays.', 'Tip: pick a tree on the far side.'],
  diagonalCreek: ['A creek cuts across on the diagonal.', 'The further right, the longer the carry.', 'Tip: pick your line and commit.'],
};
// how the green sits, as he'd say it: which way it tilts and which way putts will break
function greenNote(d) {
  const s = d.slope; if (!s) return '';
  const vx = d.pin.x - d.tee.x, vy = d.pin.y - d.tee.y, L = Math.hypot(vx, vy) || 1, ux = vx / L, uy = vy / L;
  const along = s.sx * ux + s.sy * uy, cross = s.sx * uy - s.sy * ux, a = Math.abs(along), c = Math.abs(cross);
  if (a < 0.004 && c < 0.004) return 'Green: rolls and hollows, no big tilt.';
  const tilt = a >= c ? (along > 0 ? 'back to front: stay below the hole' : 'front to back: careful going long') : (cross > 0 ? 'high on the right: putts break left' : 'high on the left: putts break right');
  return `Green slopes ${tilt}.`;
}
// a quick pencil sketch of the hole, tee at the bottom and green at the top, painted into g (w by h)
function sketchHole(g, d, w, h, R) {
  const vx = d.pin.x - d.tee.x, vy = d.pin.y - d.tee.y, L = Math.hypot(vx, vy) || 1, ux = vx / L, uy = vy / L;
  const toL = (x, y) => { const dx = x - d.tee.x, dy = y - d.tee.y; return { a: dx * ux + dy * uy, c: dx * uy - dy * ux }; };   // along the hole, and across it
  const span = L + 40, k = Math.min((h - 30) / span, (w - 30) / 150), X = c => w / 2 + c * k, Y = a => h - 18 - (a + 10) * k;
  const P = (x, y) => { const q = toL(x, y); return { x: X(q.c), y: Y(q.a) }; };
  const near = (e, pad = 40) => { const q = toL(e.x, e.y); return q.a > -30 && q.a < L + 40 && Math.abs(q.c) < 75 + pad; };
  const blob = (e, fill, ink, wob = 0.06) => {
    const r = e.rot || 0, cr = Math.cos(r), sr = Math.sin(r), pts = [];
    for (let i = 0; i < 28; i++) { const t = i / 28 * 6.283, rr = (typeof wobAt === 'function' ? wobAt(e, t) : 1) * (1 + (R() - 0.5) * wob), lx = Math.cos(t) * e.rx * rr, ly = Math.sin(t) * e.ry * rr; pts.push(P(e.x + lx * cr - ly * sr, e.y + lx * sr + ly * cr)); }
    g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y)); g.closePath();
    if (fill) { g.fillStyle = fill; g.fill(); }
    if (ink) { g.strokeStyle = ink; g.lineWidth = 1; g.stroke(); }
  };
  g.save(); g.lineJoin = 'round'; g.lineCap = 'round';
  // the fairway: a pale green wash, then a pencil outline drawn over it
  const fair = (d.ownFair || d.fair || []).filter(e => near(e));
  // (every piece stroked thick in pencil, then every piece filled over it: only the outside edge stays drawn)
  g.globalAlpha = 0.55; g.lineWidth = 2.2; fair.forEach(e => { blob(e, null, null, 0.01); g.strokeStyle = '#4a4a3a'; g.stroke(); }); g.globalAlpha = 1;
  fair.forEach(e => blob(e, '#bccb9c', null, 0.01));
  // water: 0.24: one body of water however many pieces it's built from: every piece outlined thick in ink,
  // then every piece washed over in one flat blue, so only the outside shore stays drawn; a few ripples on the
  // biggest pieces (none twice in the same spot)
  const wat = (d.water || []).filter(e => near(e, 0)), wR = treeRng(wat.length + 7);
  g.lineWidth = 2; wat.forEach(e => { const s = R; R = wR; blob(e, null, null, 0.01); R = s; g.strokeStyle = '#3e5a6a'; g.stroke(); });
  wat.forEach(e => { const s = R; R = wR; blob(e, '#a3bcc4', null, 0.01); R = s; });
  const rippled = []; wat.slice().sort((a, b) => b.rx * b.ry - a.rx * a.ry).forEach(e => { if (e.rx * e.ry < 60 || rippled.some(o => inEll(o, e.x, e.y, 4))) return; rippled.push(e);
    const c = P(e.x, e.y); g.globalAlpha = 0.5; g.strokeStyle = '#3e5a6a'; g.lineWidth = 0.8; for (let i = -1; i <= 1; i++) { g.beginPath(); g.moveTo(c.x - 8, c.y + i * 5); g.quadraticCurveTo(c.x, c.y + i * 5 - 2, c.x + 8, c.y + i * 5); g.stroke(); } g.globalAlpha = 1; });
  // the green, stippled
  blob(d.green, '#a9c98f', '#2e3a26', 0.03);
  // bunkers: sand stipple inside an ink outline
  (d.bunkers || []).filter(e => near(e, 0)).forEach(e => { blob(e, '#e6d6a8', '#6a5a3a', 0.05); const c = P(e.x, e.y); g.fillStyle = '#8a7a52'; for (let i = 0; i < 6; i++) g.fillRect(c.x + (R() - 0.5) * e.rx * k * 1.2, c.y + (R() - 0.5) * e.ry * k * 1.2, 0.9, 0.9); });
  // trees: little scribbled crowns in ink
  (d.trees || []).filter(t => near(t, 20)).forEach((t, i) => { if (i % 2) return; const p = P(t.x, t.y), r = Math.max(2.2, t.r * k * 0.9);
    g.strokeStyle = '#2e3a26aa'; g.lineWidth = 0.9; g.beginPath(); for (let j = 0; j <= 10; j++) { const a = j / 10 * 6.283, rr = r * (0.8 + 0.35 * R()); j ? g.lineTo(p.x + Math.cos(a) * rr, p.y + Math.sin(a) * rr) : g.moveTo(p.x + rr, p.y); } g.stroke(); });
  // the hills: hatch marks
  (d.hills || []).filter(hl => hl.a > 2 && near(hl, -30)).forEach(hl => { const p = P(hl.x, hl.y), r = hl.r * k * 0.6; g.strokeStyle = '#5a4a32aa'; g.lineWidth = 0.8;
    for (let j = 0; j < 9; j++) { const a = j / 9 * 6.283; g.beginPath(); g.moveTo(p.x + Math.cos(a) * r * 0.55, p.y + Math.sin(a) * r * 0.55); g.lineTo(p.x + Math.cos(a) * r, p.y + Math.sin(a) * r); g.stroke(); } });
  // the tee, the flag, and his line of play in dashes
  const t = P(d.tee.x, d.tee.y), f = P(d.pin.x, d.pin.y);
  g.strokeStyle = '#2e3a26'; g.lineWidth = 1.2; g.strokeRect(t.x - 5, t.y - 3, 10, 6);
  g.beginPath(); g.moveTo(f.x, f.y); g.lineTo(f.x, f.y - 16); g.stroke(); g.fillStyle = '#a8402e'; g.beginPath(); g.moveTo(f.x, f.y - 16); g.lineTo(f.x + 9, f.y - 13); g.lineTo(f.x, f.y - 10); g.fill();
  const via = (d.ribbons || []).flat().filter(p => p[1] > 60 && p[1] < L - 60);
  const mid = d.par > 3 && via.length ? via[Math.floor(via.length * (d.par === 5 ? 0.4 : 0.55))] : null;
  g.setLineDash([3, 4]); g.strokeStyle = '#7a2e22aa'; g.lineWidth = 1.1; g.beginPath(); g.moveTo(t.x, t.y - 4);
  if (mid) { const m = P(mid[0], mid[1]); g.quadraticCurveTo((t.x + m.x) / 2 + 4, (t.y + m.y) / 2, m.x, m.y); g.quadraticCurveTo((m.x + f.x) / 2 - 3, (m.y + f.y) / 2, f.x, f.y + 2); g.stroke(); g.setLineDash([]); g.beginPath(); g.arc(m.x, m.y, 3, 0, 7); g.stroke(); }
  else { g.lineTo(f.x, f.y + 2); g.stroke(); }
  g.setLineDash([]); g.restore();
}
function journalPage(d, info, hn) {
  if (d._journal) return d._journal;
  const cv = document.createElement('canvas'), S = 2; cv.width = JP_W * S; cv.height = JP_H * S;
  const g = cv.getContext('2d'); g.scale(S, S);
  let seed = 0; for (const ch of (d.name || 'hole') + hn) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0;
  const R = typeof rng === 'function' ? rng(seed + 7) : Math.random;
  // the paper: an open spread, ragged at the edges, yellowed toward the corners
  const edge = [];
  for (let i = 0; i <= 40; i++) edge.push({ x: 8 + i / 40 * (JP_W - 16), y: 8 + (R() - 0.5) * 3 });
  for (let i = 1; i <= 24; i++) edge.push({ x: JP_W - 8 + (R() - 0.5) * 3, y: 8 + i / 24 * (JP_H - 16) });
  for (let i = 39; i >= 0; i--) edge.push({ x: 8 + i / 40 * (JP_W - 16), y: JP_H - 8 + (R() - 0.5) * 3 });
  for (let i = 23; i >= 1; i--) edge.push({ x: 8 + (R() - 0.5) * 3, y: 8 + i / 24 * (JP_H - 16) });
  g.save(); g.shadowColor = '#0008'; g.shadowBlur = 18; g.shadowOffsetY = 6;
  g.beginPath(); edge.forEach((p, i) => i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y)); g.closePath(); g.fillStyle = '#e8dbb6'; g.fill(); g.restore();
  g.save(); g.beginPath(); edge.forEach((p, i) => i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y)); g.closePath(); g.clip();
  const age = g.createRadialGradient(JP_W / 2, JP_H / 2, 60, JP_W / 2, JP_H / 2, JP_W * 0.62);
  age.addColorStop(0, 'rgba(255,248,226,0.55)'); age.addColorStop(0.7, 'rgba(196,164,104,0.08)'); age.addColorStop(1, 'rgba(120,84,40,0.55)');
  g.fillStyle = age; g.fillRect(0, 0, JP_W, JP_H);
  for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(${R() < 0.5 ? '120,90,50' : '90,70,40'},${0.04 + R() * 0.08})`; const r = 0.4 + R() * 1.6; g.beginPath(); g.arc(R() * JP_W, R() * JP_H, r, 0, 7); g.fill(); }    // foxing
  // a coffee ring, and a water stain
  const cx = JP_W * (0.15 + 0.7 * R()), cy = JP_H * (0.2 + 0.6 * R()), cr = 26 + R() * 14;
  g.strokeStyle = 'rgba(122,78,36,0.16)'; g.lineWidth = 4; g.beginPath(); g.arc(cx, cy, cr, 0.3, 5.6); g.stroke(); g.lineWidth = 1.2; g.beginPath(); g.arc(cx + 2, cy + 1, cr - 3, 0, 6.28); g.stroke();
  const st = g.createRadialGradient(JP_W * R(), JP_H * R(), 4, JP_W * 0.5, JP_H * 0.6, 120); st.addColorStop(0, 'rgba(150,110,60,0.12)'); st.addColorStop(1, 'rgba(150,110,60,0)'); g.fillStyle = st; g.fillRect(0, 0, JP_W, JP_H);
  // the spine down the middle
  const sp = g.createLinearGradient(JP_W / 2 - 22, 0, JP_W / 2 + 22, 0);
  sp.addColorStop(0, 'rgba(80,56,28,0)'); sp.addColorStop(0.5, 'rgba(80,56,28,0.28)'); sp.addColorStop(1, 'rgba(80,56,28,0)');
  g.fillStyle = sp; g.fillRect(JP_W / 2 - 22, 0, 44, JP_H);
  // the right page is ruled
  g.strokeStyle = 'rgba(70,96,130,0.18)'; g.lineWidth = 0.8;
  for (let y = 72; y < JP_H - 20; y += 22) { g.beginPath(); g.moveTo(JP_W / 2 + 22, y); g.lineTo(JP_W - 22, y + (R() - 0.5)); g.stroke(); }
  g.strokeStyle = 'rgba(170,60,50,0.2)'; g.beginPath(); g.moveTo(JP_W / 2 + 44, 16); g.lineTo(JP_W / 2 + 44, JP_H - 16); g.stroke();
  // the left page: his sketch of the hole
  g.save(); g.translate(24, 26); sketchHole(g, d, JP_W / 2 - 46, JP_H - 50, R); g.restore();
  g.restore();
  // the writing
  const ink = '#2b2a35', x0 = JP_W / 2 + 52;
  g.fillStyle = ink; g.textAlign = 'left';
  g.font = `600 13px ${HAND}`; g.globalAlpha = 0.7; g.fillText(info.course || 'Willow Brook', x0, 40); g.globalAlpha = 1;
  g.font = `700 25px ${HAND}`; g.fillText(`No. ${hn}: ${info.name || ''}`, x0, 66, JP_W - x0 - 24);
  g.font = `600 15px ${HAND}`;
  const facts = `Par ${info.par}  ·  ${info.yards} yds${info.tees ? `  ·  ${info.tees.toLowerCase()} tees` : ''}`;
  g.fillText(facts, x0, 92);
  const notes = (HOLE_NOTES[d.theme] || [holeBlurb(d) + '.', 'Find the fairway, then the green.', 'Tip: tempo first, then distance.']).slice();
  const lines = [notes[0], notes[1], greenNote(d)].filter(Boolean);
  g.font = `500 14.5px ${HAND}`;
  lines.forEach((t, i) => { g.fillText(t, x0, 116 + i * 22, JP_W - x0 - 24); });
  g.fillStyle = '#7a2e22'; g.font = `600 14.5px ${HAND}`; g.fillText(notes[2], x0, 116 + lines.length * 22 + 6, JP_W - x0 - 24);
  g.fillStyle = ink; g.font = `600 15px ${HAND}`; g.textAlign = 'right'; g.globalAlpha = 0.8; g.fillText('— Gramps', JP_W - 30, JP_H - 46); g.globalAlpha = 1;
  // a little underline under the title, in pen
  g.strokeStyle = ink; g.lineWidth = 1.2; g.beginPath(); g.moveTo(x0, 72); g.quadraticCurveTo(x0 + 90, 70 + R() * 3, x0 + 190, 73); g.stroke();
  d._journal = cv;
  return cv;
}
function drawHoleIntro(c, now) {
  const I = c.info, t = (now - c.t0) / 1000, out = c.out ? (now - c.out) / 160 : 0;
  if (out >= 1) { fb.hc = null; return; }
  const d = game.def, hn = holeNum(game.holeIdx), pg = journalPage(d, I, hn);
  const a = Math.min(1, t / 0.25) * (1 - out), k = easeOut(clamp(t / 0.4, 0, 1));
  const u = Math.min(HUD.ui * 1.05, (VIEW.x1 - VIEW.x0 - 40) / JP_W), cx = (VIEW.x0 + VIEW.x1) / 2, cy = (VIEW.y0 + VIEW.y1) / 2 - 14;
  ctx.save();
  ctx.globalAlpha = a * 0.45; ctx.fillStyle = '#0b130c'; ctx.fillRect(VIEW.x0, VIEW.y0, VIEW.x1 - VIEW.x0, VIEW.y1 - VIEW.y0);       // dim the course
  ctx.globalAlpha = a; ctx.translate(cx, cy + (1 - k) * 16); ctx.rotate(-0.012 * (1 - out)); ctx.scale(u, u);
  ctx.drawImage(pg, -JP_W / 2, -JP_H / 2, JP_W, JP_H);
  if (c.note) { ctx.font = `600 13px ${HAND}`; ctx.fillStyle = '#7a2e22'; ctx.textAlign = 'left'; ctx.fillText(c.note, 52 + 0, JP_H / 2 - 22, JP_W / 2 - 80); }
  ctx.globalAlpha = a * (0.6 + 0.35 * Math.sin(now / 320));
  ctx.textAlign = 'center'; ctx.font = `800 9px ${FONT}`; ctx.fillStyle = '#f4ecd9'; if ('letterSpacing' in ctx) ctx.letterSpacing = '2.5px';
  ctx.fillText(touchMode ? 'TAP TO TEE OFF' : 'PRESS ENTER TO TEE OFF', 0, JP_H / 2 + 20);
  if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
  ctx.restore();
}
function drawHoleCard(now) {
  const c = fb.hc; if (!c) return;
  // 0.23: a level-up is the only thing on screen while it's up: the hole's page waits behind it
  if (c.info && !c.out && !$('levelUp').hidden) { c.t0 = now; return; }
  if (c.info) return drawHoleIntro(c, now);
  const t = (now - c.t0) / 1000, life = 2.8;
  if (t > life) { fb.hc = null; return; }
  const a = Math.min(1, t / 0.25, (life - t) / 0.45), dy = -14 * (1 - easeOut(clamp(t / 0.4, 0, 1)));
  ctx.font = `700 10px ${FONT}`;
  const w = Math.max(250, c.note ? ctx.measureText(c.note).width + 40 : 0), h = c.note ? 84 : 72, x = W / 2 - w / 2, y = 54 + dy;
  ctx.save(); ctx.globalAlpha = Math.max(0, a);
  cardBox(x, y, w, h, 10);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#1f3a2a'; ctx.font = `800 26px ${FONT}`;
  ctx.fillText(c.title.toUpperCase().split('').join('\u2009'), W / 2, y + 34);
  ctx.strokeStyle = '#b89458'; ctx.lineWidth = 1; line({ x: W / 2 - 60, y: y + 44 }, { x: W / 2 + 60, y: y + 44 });
  ctx.fillStyle = '#8a6a2e'; ctx.font = `800 11px ${FONT}`; ctx.fillText(c.sub, W / 2, y + 60);
  if (c.note) { ctx.fillStyle = '#1f3a2aaa'; ctx.font = `700 10px ${FONT}`; ctx.fillText(c.note, W / 2, y + 74); }
  ctx.restore();
}
function setSub(text) {
  if (!fb.w) { if (fb.hc) fb.hc.note = text; else toast(text, { small: true }); return; }     // (no big word up: say it quietly)
  fb.sub = text; fb.subT = performance.now();
}
function hideWord() { if (fb.w && !fb.w.out) fb.w.out = performance.now(); fb.sub = null; }
function clearWord() { fb.w = null; fb.sub = null; fb.toast = null; fb.hc = null; fb.hole = null; }
// a small, faint toast for minor notes (o.small), or the big bubble one
function toast(text, o = {}) { fb.toast = text; fb.toastT = performance.now(); fb.toastSmall = !!o.small; }

function drawWord(now) {
  drawHoleCard(now); drawShotNote(now); drawHoleSummary(now);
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
    const wo = { scale: Math.max(0.01, sc), rot: rot * 0.3, wave: false, t };
    // the glow is a soft pass behind the word; the word itself is drawn on top without it, so the
    // color never bleeds into the outline and the letters stay easy to read
    if (glow) { ctx.save(); ctx.shadowColor = w.color; ctx.shadowBlur = 24 + 8 * Math.sin(t * 5); bubble(w.text, x, y, size, w.color, Object.assign({ alpha: a * 0.5 }, wo)); ctx.restore(); }
    bubble(w.text, x, y, size, w.color, Object.assign({ alpha: a, outline: '#1a0e06' }, wo));
    if (fb.sub) {
      const st = (now - fb.subT) / 1000;
      bubble(fb.sub, W / 2, w.y + size * 0.85, 14, '#ffffff', { scale: Math.max(0.01, elastic(clamp(st / 0.6, 0, 1))), alpha: a });
    }
  }
  if (fb.toast) {
    const t = (now - fb.toastT) / 1000;
    if (t > 2) fb.toast = null;
    else if (fb.toastSmall) {
      ctx.save(); ctx.globalAlpha = 0.75 * clamp(Math.min(t / 0.2, (2 - t) / 0.4), 0, 1);
      ctx.font = `700 12px ${FONT}`; ctx.textAlign = 'center'; const tw = ctx.measureText(fb.toast).width + 22;
      rrect(W / 2 - tw / 2, H / 2 + 50, tw, 24, 12, '#10200fbb'); ctx.fillStyle = '#f4ecd9'; ctx.fillText(fb.toast, W / 2, H / 2 + 66);
      ctx.restore();
    } else bubble(fb.toast, W / 2, H / 2 + 70, 18, '#ffffff', { scale: elastic(clamp(t / 0.5, 0, 1)), alpha: clamp((2 - t) / 0.3, 0, 1) });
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

/* 0.19: the end-of-hole card: the score, then a checklist that ticks in line by line with the XP each
   is worth, then the experience bar filling (and a new level, if that did it) */
function holeSummary(title, color, sub, chk, ms, wait) { fb.hole = { title, color, sub, chk, t0: performance.now(), ms: wait ? Infinity : ms, ready: ms, wait, ticked: 0 }; }
// 0.20: the summary waits for you: Continue (Enter, or a click) closes it and moves the round on
const summaryWaiting = () => !!(fb.hole && fb.hole.wait && fb.hole.ms === Infinity);
function summaryContinue(now) {
  const S = fb.hole; if (!summaryWaiting() || now - S.t0 < Math.min(S.ready, 1200)) return false;
  S.ms = now - S.t0 + 260; game.nextAt = now + 260; Sound.ui(); return true;
}
function drawHoleSummary(now) {
  const S = fb.hole; if (!S) return;
  const t = now - S.t0; if (t > S.ms) { fb.hole = null; return; }
  const a = Math.min(1, t / 220, (S.ms - t) / (S.ms === Infinity ? 1 : 250)), items = S.chk.items, row = 24, w = 300, h = 92 + items.length * row + 54 + (S.wait ? 34 : 0);
  const cx = (VIEW.x0 + VIEW.x1) / 2, cy = (VIEW.y0 + VIEW.y1) / 2 - 10, u = HUD.ui, x0 = -w / 2, y0 = -h / 2;
  ctx.save(); ctx.translate(cx, cy + (1 - easeOut(Math.min(1, t / 300))) * 14); ctx.scale(u, u); ctx.globalAlpha = a;
  cardBox(x0, y0, w, h, 14);
  ctx.textAlign = 'center'; ctx.fillStyle = CARD_INK; ctx.font = `500 30px ${SERIF}`; ctx.fillText(S.title, 0, y0 + 44);
  ctx.font = `800 9px ${FONT}`; ctx.fillStyle = CARD_GOLD; if ('letterSpacing' in ctx) ctx.letterSpacing = '1.5px'; ctx.fillText(S.sub.toUpperCase(), 0, y0 + 62); if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
  ctx.strokeStyle = '#2c4a3333'; ctx.lineWidth = 1; line({ x: x0 + 18, y: y0 + 76 }, { x: -x0 - 18, y: y0 + 76 });
  items.forEach((it, i) => {
    const at = 450 + i * 320, k = clamp((t - at) / 220, 0, 1); if (k <= 0) return;
    if (i >= S.ticked) { S.ticked = i + 1; Sound.tock(it.ok ? 0.32 : 0.12); }
    const y = y0 + 96 + i * row;
    ctx.globalAlpha = a;
    ctx.strokeStyle = '#2c4a3326'; ctx.lineWidth = 0.8; line({ x: x0 + 18, y: y + 8 }, { x: -x0 - 18, y: y + 8 });     // the card's ruled line
    ctx.strokeStyle = '#2c4a3366'; ctx.lineWidth = 1; ctx.strokeRect(x0 + 22, y - 12, 16, 16);                         // the little box
    ctx.globalAlpha = a * Math.min(1, k * 1.5);
    ctx.save(); ctx.translate(x0 + 30, y - 4);
    ctx.strokeStyle = it.ok ? '#24302a' : '#24302a77'; ctx.lineWidth = 1.7; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath();
    if (it.ok) {                                   // a pencil tick, drawn in one stroke as it appears
      const e = easeOut(k), p1 = { x: -1.5, y: 3.5 }, p0 = { x: -5, y: -0.5 }, p2 = { x: 6.5, y: -7.5 };
      ctx.moveTo(p0.x, p0.y);
      if (e < 0.35) ctx.lineTo(lerp(p0.x, p1.x, e / 0.35), lerp(p0.y, p1.y, e / 0.35));
      else { ctx.lineTo(p1.x, p1.y); const f = (e - 0.35) / 0.65; ctx.quadraticCurveTo(lerp(p1.x, 1.5, f), lerp(p1.y, -1.5, f), lerp(p1.x, p2.x, f), lerp(p1.y, p2.y, f)); }
    } else { ctx.moveTo(-3.5, 0.5); ctx.lineTo(lerp(-3.5, 3.5, k), 0); }       // a short pencil dash
    ctx.stroke(); ctx.lineCap = 'butt'; ctx.lineJoin = 'miter'; ctx.restore();
    ctx.globalAlpha = a * k;
    ctx.textAlign = 'left'; ctx.font = `700 13px ${FONT}`; ctx.fillStyle = it.ok ? CARD_INK : '#1f3a2a80'; ctx.fillText(it.t, x0 + 48, y);
    ctx.textAlign = 'right'; ctx.font = `800 11px ${FONT}`; ctx.fillStyle = it.ok ? '#9a6a12' : '#1f3a2a55'; ctx.fillText(it.ok && it.xp ? `+${it.xp} XP` : '–', -x0 - 20, y);
  });
  // the XP bar
  const bt = 450 + items.length * 320 + 150, k = clamp((t - bt) / 700, 0, 1), by = y0 + h - 34;
  ctx.globalAlpha = a * clamp((t - bt + 200) / 200, 0, 1);
  const L0 = S.chk.lv0, L1 = S.chk.lv1, up = L1.L > L0.L, e = easeOut(k);
  const frac = up ? (e < 0.5 ? lerp(L0.into / L0.need, 1, e * 2) : lerp(0, L1.into / L1.need, (e - 0.5) * 2)) : lerp(L0.into / L0.need, L1.into / L1.need, e);
  const lvNow = up && e >= 0.5 ? L1.L : L0.L;
  const byy = S.wait ? by - 34 : by;
  ctx.textAlign = 'left'; ctx.font = `800 10px ${FONT}`; ctx.fillStyle = CARD_INK; ctx.fillText(`LEVEL ${lvNow}`, x0 + 20, byy - 6);
  ctx.textAlign = 'right'; ctx.fillStyle = '#9a6a12'; ctx.fillText(`+${S.chk.xp} XP`, -x0 - 20, byy - 6);
  rrect(x0 + 20, byy, w - 40, 8, 4, '#2c4a3322'); rrect(x0 + 20, byy, Math.max(8, (w - 40) * frac), 8, 4, '#c9a25a');
  if (up && e >= 0.5) {
    if (!S.lvSound) { S.lvSound = true; Sound.sparkle(); }
    ctx.textAlign = 'center'; ctx.font = `800 10px ${FONT}`; ctx.fillStyle = '#2f6a3a'; ctx.fillText(`LEVEL ${L1.L} · +1 SKILL POINT`, 0, byy + 22);
  }
  if (S.wait && t > Math.min(S.ready, 1200)) {        // Continue
    ctx.globalAlpha = a * clamp((t - Math.min(S.ready, 1200)) / 250, 0, 1);
    const bw = 150, bh = 26, bx = -bw / 2, bty = y0 + h - 40, pulse = 0.5 + 0.5 * Math.sin(now / 300);
    rrect(bx, bty, bw, bh, 13, '#2f6a3a'); ctx.strokeStyle = `rgba(201,162,90,${0.4 + 0.5 * pulse})`; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.roundRect(bx, bty, bw, bh, 13); ctx.stroke();
    ctx.textAlign = 'center'; ctx.font = `800 11px ${FONT}`; ctx.fillStyle = '#f4ecd9';
    ctx.fillText(touchMode ? 'CONTINUE ›' : `CONTINUE · ${keyLbl('swing')}`, 0, bty + 17);
  }
  ctx.restore(); ctx.globalAlpha = 1;
}
