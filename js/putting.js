'use strict';
// Putting: a top-down view of the green, turned so the hole is straight up. The grid shows the slope:
// chevrons point downhill, turn orange where it's steep, and the dots flow faster where it's steeper.
// Hold Enter to set the pace (the line shows how far it would roll on flat ground), release to putt.
// The cup is as big as it looks: if the ball's center rolls over it slowly enough, it drops. A bit too
// fast and it lips out (spins round the rim and out); much too fast and it hops over.
// You can putt from anywhere on the course (pick the putter), and pick a club to chip instead.

const PUTT = { GRAV: 7.6, FR: 0.6, MAX_YDS: 45, FULL_MS: 3300, CUP_YD: 0.09, BALL_YD: 0.05, CUP_SPEED: 1.85, LIP_MS: 1100, SIM: 1.7, CELL: 2 };
const PUTT_FRICTION = { green: 1, fringe: 1.1, fairway: 2.2, tee: 2.2, rough: 3.5, bunker: 30 };
// how much of the stroke reaches the ball from each lie: [sitting up, sitting down]. The longer grass
// grabs the putter; after that, the ball loses pace in whatever it rolls through (PUTT_FRICTION).
const PUTT_LIE = { green: [1, 1], fringe: [0.9, 0.9], fairway: [0.95, 0.92], tee: [0.95, 0.95], rough: [0.75, 0.5], bunker: [0.35, 0.2] };
function puttLieK(p = pt.pos) { const lie = lieAt(game.def, p.x, p.y), [a, b] = PUTT_LIE[lie] || [0.7, 0.5]; return lerp(a, b, lieSevAt(lie, p)); }
// how far a putt would roll on flat ground along its line, slowing more in fringe and rough as it crosses them
function puttReach(p0, dir, v0) {
  const sx = Math.sin(dir), sy = Math.cos(dir), ds = 0.1, d = game.def;
  let v2 = v0 * v0, s = 0;
  while (v2 > 0 && s < 80) { const lie = lieAt(d, p0.x + sx * s, p0.y + sy * s); v2 -= 2 * PUTT.FR * (PUTT_FRICTION[lie] || 6) * weather.green * ds; s += ds; }
  return s;
}
const puttV0 = (p, k = puttLieK()) => Math.sqrt(2 * PUTT.FR * PUTT.MAX_YDS * p * k);
const pt = { state: 'aim', aim: 0, holdStart: 0, pos: { x: 0, y: 0 }, start: { x: 0, y: 0 }, v: { x: 0, y: 0 }, trail: [], heading: 0, k: 20, cx: 0, cy: 0,
  turn: 0, turnT: 0, cupR: 0.09, inCup: false, lip: null };
const ptT = { heading: 0, k: 20, cx: 0, cy: 0 };     // framing the view is easing to

function enterPutt() {
  game.view = 'putt'; game.awaitNext = false; fpBig = false;
  hideWord(); insightClear(); swCancel(); sw.shot = null;
  setClub(PUTTER, true);
  Object.assign(pt, { state: 'aim', aim: 0, trail: [], turn: 0, lipOut: 0, pos: Object.assign({}, game.ball) });
  framePutt(true);
  syncControls();
  game.lockUntil = performance.now() + LOCK_MS;
}
function framePutt(snap) {
  const p = game.def.pin, d = Math.hypot(p.x - pt.pos.x, p.y - pt.pos.y);
  Object.assign(ptT, { heading: Math.atan2(p.x - pt.pos.x, p.y - pt.pos.y), cx: (pt.pos.x + p.x) / 2, cy: (pt.pos.y + p.y) / 2, k: clamp(330 / (d + 6), 4, 40) });
  if (snap) Object.assign(pt, ptT);
}
function td(x, y) {
  const dx = x - pt.cx, dy = y - pt.cy, s = Math.sin(pt.heading), c = Math.cos(pt.heading);
  return { x: W / 2 + (dx * c - dy * s) * pt.k, y: H / 2 + 20 - (dx * s + dy * c) * pt.k };
}
function tdInv(sx, sy) {
  const lat = (sx - W / 2) / pt.k, out = -(sy - H / 2 - 20) / pt.k, s = Math.sin(pt.heading), c = Math.cos(pt.heading);
  return { x: pt.cx + lat * c + out * s, y: pt.cy - lat * s + out * c };
}
// the cup and ball at true scale for the zoom (a 4.25 in cup, a touch generous), never smaller than a dot
const cupPx = () => Math.max(2.5, PUTT.CUP_YD * pt.k), ballPx = () => Math.max(2, PUTT.BALL_YD * pt.k);
// the stroke builds slowly then faster the longer you hold (fine control on short putts); hold past the
// top and it falls away quickly, and at nothing the stroke is called off (like the full swing)
const PUTT_DRAIN_MS = 700;
function puttPower(now) {
  const t = now - pt.holdStart;
  if (t <= PUTT.FULL_MS) return Math.pow(t / PUTT.FULL_MS, 1.8);
  return Math.max(0, 1 - (t - PUTT.FULL_MS) / PUTT_DRAIN_MS);
}
const puttDraining = now => now - pt.holdStart > PUTT.FULL_MS;

function puttKeyDown(e, now) {
  const k = e.key.toLowerCase(), turn = k === 'arrowleft' || k === 'a' ? -1 : k === 'arrowright' || k === 'd' ? 1 : 0;
  const ready = pt.state === 'aim' && !game.waiting && !game.awaitNext && now >= (game.lockUntil || 0);
  if (k.startsWith('arrow')) e.preventDefault();
  if (ready && turn && !e.repeat) { pt.turn = turn; pt.turnT = now; pt.aim += turn * 0.25 * Math.PI / 180; }
  if (ready && !e.repeat && (k === 'arrowup' || k === 'w')) setClub(game.club - 1);
  if (ready && !e.repeat && (k === 'arrowdown' || k === 's')) setClub(game.club + 1);
  if (e.key !== 'Enter') return;
  e.preventDefault();
  if (e.repeat || !ready) return;
  pt.state = 'back'; pt.holdStart = now; pt.turn = 0; hideWord();
}
function puttKeyUp(e, now) {
  const k = e.key.toLowerCase();
  if ((k === 'arrowleft' || k === 'a') && pt.turn < 0) pt.turn = 0;
  if ((k === 'arrowright' || k === 'd') && pt.turn > 0) pt.turn = 0;
  if (e.key !== 'Enter' || pt.state !== 'back') return;
  // off the green the longer grass grabs the putter: you get only part of the stroke (see PUTT_LIE)
  const p = Math.max(0.02, puttPower(now)), dir = pt.heading + pt.aim, v0 = puttV0(p);
  if (game.practice) return practicePutt(now, dir, v0);
  puttStrike(dir, v0, p);
}
function puttStrike(dir, v0, p) {
  pt.v = { x: Math.sin(dir) * v0, y: Math.cos(dir) * v0 };
  pt.start = Object.assign({}, pt.pos); pt.trail = [Object.assign({}, pt.pos)];
  pt.state = 'roll'; pt.power = p; pt.cupR = PUTT.CUP_YD; pt.inCup = pt.lipped = pt.grazed = pt.hop = false;
  game.strokes++;
  Sound.putt();
}
// roll a putt out without moving the real ball: where it ends up and whether it drops
function puttTry(dir, v0, keepTrail) {
  const save = { pos: Object.assign({}, pt.pos), v: pt.v, inCup: pt.inCup, lipped: pt.lipped, grazed: pt.grazed, cupR: pt.cupR, state: pt.state, lipOff: pt.lipOff };
  Object.assign(pt, { v: { x: Math.sin(dir) * v0, y: Math.cos(dir) * v0 }, cupR: PUTT.CUP_YD, inCup: false, lipped: false, grazed: false, ghosting: true });
  const trail = keepTrail ? [Object.assign({}, pt.pos)] : null;
  let r = null, i = 0;
  for (; i < 240 * 40 && !r; i++) { r = puttStep(1 / 240); if (trail && i % 8 === 0) trail.push(Object.assign({}, pt.pos)); }
  const end = r === 'holed' ? Object.assign({}, game.def.pin) : Object.assign({}, pt.pos);
  if (trail) trail.push(end);
  Object.assign(pt, save, { ghosting: false });
  return { r, end, trail, i };
}
// a practice stroke: roll a ghost ball out to see the pace and break; the real ball stays put
function practicePutt(now, dir, v0) {
  const { r, trail, i } = puttTry(dir, v0, true);
  pt.state = 'aim';
  pt.ghost = { trail, t0: now, ms: i / 240 / PUTT.SIM * 1000, holed: r === 'holed' };
  Sound.putt();
  toast(r === 'holed' ? 'PRACTICE · THAT ONE DROPS' : r === 'lip' ? 'PRACTICE · LIPS OUT' : 'PRACTICE STROKE');
}
function puttClick(x, y) {
  if (pt.state !== 'aim' || game.waiting || game.awaitNext) return;
  const w = tdInv(x, y);
  pt.aim = angDiff(pt.heading, Math.atan2(w.x - pt.pos.x, w.y - pt.pos.y));
}
function puttNext(now) {
  Object.assign(pt, { state: 'aim', aim: 0, trail: [], ghost: null });
  hideWord(); framePutt(false);
  game.lockUntil = performance.now() + LOCK_MS;
}

// one physics step: slope pulls the ball downhill, friction slows it, the cup catches it if it's slow enough
function puttStep(h) {
  const d = game.def, P = pt.pos, V = pt.v, lie = lieAt(d, P.x, P.y);
  const g = lie === 'green' ? greenGrad(d, P.x, P.y) : { x: 0, y: 0 };
  const fr = PUTT.FR * (PUTT_FRICTION[lie] || 6) * weather.green;
  const gx = -PUTT.GRAV * g.x, gy = -PUTT.GRAV * g.y, sp = Math.hypot(V.x, V.y);
  if (sp < 0.04 && Math.hypot(gx, gy) < fr * 1.05) { V.x = V.y = 0; return 'stop'; }
  V.x += (gx - (sp > 1e-6 ? fr * V.x / sp : 0)) * h;
  V.y += (gy - (sp > 1e-6 ? fr * V.y / sp : 0)) * h;
  P.x += V.x * h; P.y += V.y * h;
  const inside = Math.hypot(P.x - d.pin.x, P.y - d.pin.y) < pt.cupR, v = Math.hypot(V.x, V.y);
  if (inside && v <= PUTT.CUP_SPEED * 0.6 && !pt.lipped) return 'holed';     // trickled in
  if (inside && !pt.inCup) {
    pt.inCup = true;
    // how centred it is: 0 = dead centre, 1 = just catching the edge. Centred putts drop even when firm.
    const rx = P.x - d.pin.x, ry = P.y - d.pin.y, off = clamp(Math.abs(rx * V.y - ry * V.x) / Math.max(1e-6, v) / pt.cupR, 0, 1);
    const drop = PUTT.CUP_SPEED * (1.35 - 0.85 * off);   // dead centre drops up to ~2 ft past pace
    if (v <= drop) return 'holed';
    // over the hole but too firm to drop: it lips out, catching the rim and spinning round it. Only a putt
    // struck far too hard skips straight over (a little hop, knocked off line and slowed by the far edge)
    pt.lipOff = off;
    if (v <= drop + 1.6) return 'lip';
    const a = (Math.random() - 0.5) * 0.5 + (rx * V.y - ry * V.x > 0 ? -0.15 : 0.15), c = Math.cos(a), s = Math.sin(a);
    const vx = V.x * c - V.y * s, vy = V.x * s + V.y * c; V.x = vx * 0.7; V.y = vy * 0.7;
    if (!pt.ghosting) { Sound.rattle(); pt.lipOut = performance.now(); pt.hop = true; showWord('HOPS THE HOLE', '#ffb05a', 'pop', { size: 44, y: 120 }); }
  }
  // the edge: a slow ball whose side hangs over the cup topples in; a quicker one is pulled a little toward
  // it and slowed as it dips over the lip
  const dc = Math.hypot(P.x - d.pin.x, P.y - d.pin.y);
  if (!inside && dc < pt.cupR + PUTT.BALL_YD * 0.7) {
    if (v < PUTT.CUP_SPEED * 0.22 && !pt.lipped) return 'holed';
    if (!pt.grazed) { pt.grazed = true; const pull = 0.12 * (1 - (dc - pt.cupR) / (PUTT.BALL_YD * 0.7)), nx = (d.pin.x - P.x) / dc, ny = (d.pin.y - P.y) / dc;
      V.x = (V.x + nx * v * pull) * 0.9; V.y = (V.y + ny * v * pull) * 0.9; }
  } else if (dc > pt.cupR + PUTT.BALL_YD) pt.grazed = false;
  if (!inside) pt.inCup = pt.lipped = false;
  if (lie === 'water' || lie === 'ob') return lie;
  return null;
}
// lip-out: the ball dips over the edge, rides round the rim (further the more centred and slower it was) and
// is flung back out along the rim, much slower and off in a new direction, the way a real lip-out spits it out
function startLip(now) {
  const d = game.def, rx = pt.pos.x - d.pin.x, ry = pt.pos.y - d.pin.y, sp = Math.hypot(pt.v.x, pt.v.y), off = pt.lipOff ?? 0.8;
  const sweep = clamp(0.9 + 2.4 * (1 - off) + (Math.random() - 0.5) * 0.6 - 0.25 * Math.max(0, sp - PUTT.CUP_SPEED), 0.6, 3.6);
  pt.lip = { t0: now, a0: Math.atan2(rx, ry), dir: rx * pt.v.y - ry * pt.v.x > 0 ? -1 : 1, sp, sweep, off, ms: PUTT.LIP_MS * (0.55 + 0.45 * sweep / 3.6), k0: pt.k, cx0: pt.cx, cy0: pt.cy };
  pt.state = 'lip';
  Sound.rattle();
}
const lipEase = k => k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2;
function updateLip(now) {
  const L = pt.lip, d = game.def, k = Math.min(1, (now - L.t0) / L.ms), th = L.a0 + L.dir * L.sweep * lipEase(k);
  const R = pt.cupR * (0.95 - 0.3 * Math.sin(Math.PI * k));       // drops in toward the hole, then climbs out
  pt.pos = { x: d.pin.x + Math.sin(th) * R, y: d.pin.y + Math.cos(th) * R };
  pt.trail.push(Object.assign({}, pt.pos));
  const z = Math.sin(Math.PI * Math.min(1, k * 1.15)) ** 0.6;     // the camera pushes in on the cup, then back out
  pt.k = L.k0 * (1 + 1.6 * z); pt.cx = lerp(L.cx0, d.pin.x, z); pt.cy = lerp(L.cy0, d.pin.y, z);
  if (k < 1) return;
  Object.assign(pt, { k: L.k0, cx: L.cx0, cy: L.cy0 });
  // out along the rim's tangent, a little outward; the rim has taken most of the pace
  const tx = Math.cos(th) * L.dir, ty = -Math.sin(th) * L.dir, ox = Math.sin(th), oy = Math.cos(th), v = clamp(L.sp * (0.3 + 0.25 * L.off), 0.35, 2.2);
  pt.v = { x: (tx * 0.88 + ox * 0.48) * v, y: (ty * 0.88 + oy * 0.48) * v };
  pt.pos = { x: d.pin.x + ox * (pt.cupR + 0.01), y: d.pin.y + oy * (pt.cupR + 0.01) };
  pt.state = 'roll'; pt.inCup = true; pt.lipped = true; pt.lipOut = now;
  shake = 5;
  const b = td(pt.pos.x, pt.pos.y);
  burst(b.x, b.y, { n: 10, colors: ['#fff6e0', '#d9f0c8'], speed: 2.5, life: 0.5, shape: 'dirt', gravity: 0.05, size: 3 });
  showWord('LIP OUT', '#ffb05a', 'pop', { size: 64, y: 120 });
}
function puttUpdate(now, dt) {
  if (pt.state === 'lip') return updateLip(now);
  if (pt.state === 'back' && puttPower(now) <= 0) { pt.state = 'aim'; toast('HELD TOO LONG'); }
  if (pt.state !== 'roll') {
    const e = Math.min(1, dt * 3);
    pt.heading += angDiff(pt.heading, ptT.heading) * e; pt.cx += (ptT.cx - pt.cx) * e; pt.cy += (ptT.cy - pt.cy) * e; pt.k += (ptT.k - pt.k) * e;
    if (pt.turn && pt.state === 'aim') {          // hold to turn: slow at first for fine aim, then quick
      const held = Math.min(1, (now - pt.turnT) / 700);
      pt.aim += pt.turn * (5 + 85 * held * held) * Math.PI / 180 * dt;
    }
    return;
  }
  const steps = Math.ceil(dt * PUTT.SIM * 240);
  let r = null;
  for (let i = 0; i < steps && !r; i++) { r = puttStep(1 / 240); if (i % 8 === 0) pt.trail.push(Object.assign({}, pt.pos)); }
  if (r === 'lip') return startLip(now);
  if (r) onPuttRest(now, r);
}
function onPuttRest(now, r) {
  pt.state = 'done';
  const d = game.def;
  if (game.challenge && game.challenge.putt) { if (r === 'holed') pt.pos = Object.assign({}, d.pin); else if (r === 'water' || r === 'ob') pt.pos = Object.assign({}, pt.start); game.ball = Object.assign({}, pt.pos); if (game.challenge.putt(r)) return; }
  if (isMe() && game.mode === 'round' && !tut.on) {
    const pin = d.pin, end = r === 'holed' ? pin : pt.pos, pen = r === 'water' || r === 'ob' ? 1 : 0;
    logShot({ putt: true, from: Object.assign({}, pt.start), lie: lieAt(d, pt.start.x, pt.start.y), yd: Math.hypot(pt.start.x - pin.x, pt.start.y - pin.y), to: Object.assign({}, end),
      toLie: r === 'holed' ? 'green' : lieAt(d, end.x, end.y), toYd: Math.hypot(end.x - pin.x, end.y - pin.y), holed: r === 'holed', pen });
  }
  if (r === 'holed') { if (isMe()) notePutt(pt.start, lieAt(d, pt.start.x, pt.start.y), d.pin); pt.pos = Object.assign({}, d.pin); game.ball = Object.assign({}, d.pin); Sound.cup(); return holeOut(now); }
  if (r === 'water' || r === 'ob') { game.strokes++; pt.pos = Object.assign({}, pt.start); toast('+1 STROKE'); }
  game.ball = Object.assign({}, pt.pos);
  game.awaitNext = true;
}

/* the flagstick from above: a low-res pixel sprite (a striped stick and a cloth flag rippling in the wind),
   scaled up crisp, with its shadow laid across the green */
const pinSprites = [];
function pinSprite(f) {
  if (pinSprites[f]) return pinSprites[f];
  const c = document.createElement('canvas'); c.width = 22; c.height = 34;
  const g = c.getContext('2d'), P = (x, y, col) => { g.fillStyle = col; g.fillRect(x, y, 1, 1); };
  for (let y = 4; y < 33; y++) { const x = 2 + Math.round((33 - y) * 0.16); P(x, y, Math.floor(y / 3) % 2 ? '#f4f1e8' : '#e8c44a'); P(x + 1, y, '#8a8470'); }
  const top = 4;
  for (let i = 0; i < 14; i++) {                         // the cloth: each column waves with a little lag
    const wav = Math.round(Math.sin(f * Math.PI / 2 + i * 0.55) * 1.2 * (i / 13)), x = 4 + Math.round((29) * 0.16) + i - 2;
    for (let j = 0; j < 8; j++) {
      const y = top + j + wav + Math.round(i * 0.08);
      const lit = Math.sin(f * Math.PI / 2 + i * 0.55 + 0.8) > 0.3;
      P(x, y, j === 7 ? '#8e2a1c' : j === 0 ? '#f06a4e' : lit ? '#e0533a' : '#c4432e');
    }
  }
  P(4 + Math.round(29 * 0.16), 3, '#f4f1e8');
  return (pinSprites[f] = c);
}
function drawPinFlag(cp, now) {
  const f = Math.floor(now / 160) % 4, spr = pinSprite(f), k = 2;
  ctx.save(); ctx.globalAlpha = 0.22; ctx.strokeStyle = '#0b1a08'; ctx.lineWidth = 2;
  line(cp, { x: cp.x + 34, y: cp.y + 12 });
  ctx.fillStyle = '#0b1a08'; ctx.beginPath(); ctx.moveTo(cp.x + 34, cp.y + 12); ctx.lineTo(cp.x + 54, cp.y + 22); ctx.lineTo(cp.x + 50, cp.y + 30); ctx.lineTo(cp.x + 30, cp.y + 20); ctx.fill();
  ctx.restore();
  const was = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = false;
  ctx.drawImage(spr, cp.x - 3 * k, cp.y - 33 * k, spr.width * k, spr.height * k);
  ctx.imageSmoothingEnabled = was;
}
function drawPutt(now) {
  const d = game.def, tdPts = pts => pts.map(p => td(p.x, p.y));
  fillView('#4c5a36');
  const tf = turfFor(d);
  drawTurf(tf.all, td); drawTurf(tf.green, td);
  const gp = tdPts(ellPts(d.green, 72));
  (d.trees || []).forEach(t => { const c = td(t.x, t.y), r = t.r * pt.k; const al = t.kind === 'aspen', dk = al ? (t.v === 3 ? '#b0821e' : '#4f7832') : '#1d3626', lt = al ? (t.v === 3 ? '#e8c04c' : '#86ad4c') : '#3c6340'; ell(c.x + r * 0.5, c.y + r * 0.4, r, r, '#1a240f45'); ell(c.x, c.y, r, r, dk); ell(c.x - r * 0.25, c.y - r * 0.25, r * 0.6, r * 0.6, lt); });

  // slope grid, clipped to the green
  ctx.save(); path(gp); ctx.clip();
  const cell = PUTT.CELL * pt.k, o = td(pt.cx, pt.cy);
  const x0 = ((o.x % cell) + cell) % cell, y0 = ((o.y % cell) + cell) % cell;
  const s = Math.sin(pt.heading), c = Math.cos(pt.heading);
  // the dots sit on a grid fixed to the screen, so they'd swim while the camera turns and zooms between
  // putts: hide them until the view settles, then fade them back in
  const moving = Math.abs(angDiff(pt.heading, ptT.heading)) > 0.002 || Math.abs(pt.k - ptT.k) > 0.01 * ptT.k || Math.hypot(pt.cx - ptT.cx, pt.cy - ptT.cy) > 0.03 || pt.state === 'lip';
  if (moving) pt.dotsT = now;
  const dotA = clamp((now - (pt.dotsT || 0) - 40) / 320, 0, 1);
  ctx.lineCap = 'round';
  if (dotA > 0) for (let sx = x0 + cell / 2; sx < W; sx += cell) for (let sy = y0 + cell / 2; sy < H; sy += cell) {
    const w = tdInv(sx, sy);
    if (!inEll(d.green, w.x, w.y, 0.6)) continue;
    const g = greenGrad(d, w.x, w.y), m = Math.hypot(g.x, g.y);
    if (m < 0.003) continue;
    let dx = -(g.x * c - g.y * s), dy = g.x * s + g.y * c;           // downhill, in screen space
    const n = Math.hypot(dx, dy); dx /= n; dy /= n;
    const col = mix('#fffbe0', '#ff6a00', (m - 0.008) / 0.035);
    const ph = ((now / 1000) * (0.3 + m * 20) + ((sx * 0.37 + sy * 0.71) % 1)) % 1, q = (ph - 0.5) * cell * 0.9;
    ctx.globalAlpha = Math.sin(ph * Math.PI) * 0.9 * dotA;
    ell(sx + dx * q, sy + dy * q, Math.max(2, cell * 0.06), Math.max(2, cell * 0.06), col);
  }
  ctx.globalAlpha = 1; ctx.lineCap = 'butt'; ctx.restore();

  // cup and flag
  const cp = td(d.pin.x, d.pin.y), cr = cupPx();
  ell(cp.x, cp.y, cr + 1, cr + 1, '#ffffff60'); ell(cp.x, cp.y, cr, cr, '#1a120c');
  drawPinFlag(cp, now);

  // rolled path
  if (pt.trail.length > 1) {
    ctx.strokeStyle = '#fff6e080'; ctx.lineWidth = 2; ctx.beginPath();
    pt.trail.concat([pt.pos]).forEach((p, i) => { const q = td(p.x, p.y); i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y); }); ctx.stroke();
  }
  // a practice stroke's ghost ball rolling out its line
  if (pt.ghost && now - pt.ghost.t0 < pt.ghost.ms + 1500) {
    const G = pt.ghost, n = Math.max(2, Math.ceil(G.trail.length * Math.min(1, (now - G.t0) / G.ms)));
    ctx.setLineDash([4, 5]); ctx.strokeStyle = '#ffffffa0'; ctx.lineWidth = 2; ctx.beginPath();
    G.trail.slice(0, n).forEach((p, i) => { const q = td(p.x, p.y); i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y); }); ctx.stroke(); ctx.setLineDash([]);
    const e = G.trail[n - 1], q = td(e.x, e.y);
    if (!(G.holed && n >= G.trail.length)) ell(q.x, q.y, ballPx(), ballPx(), '#ffffff80');
  }
  const b = td(pt.pos.x, pt.pos.y), dir = pt.heading + pt.aim;
  const sdx = Math.sin(pt.aim), sdy = -Math.cos(pt.aim);                 // aim direction on screen
  if (pt.state === 'aim' || pt.state === 'back') {
    const yds = pt.state === 'back' ? puttReach(pt.pos, dir, puttV0(puttPower(now))) : 3, e = td(pt.pos.x + Math.sin(dir) * yds, pt.pos.y + Math.cos(dir) * yds);
    ctx.setLineDash([3, 6]); ctx.strokeStyle = '#ffffffd0'; ctx.lineWidth = 2; line(b, e); ctx.setLineDash([]);
    // putter head drawn back behind the ball
    const back = 10 + (pt.state === 'back' ? puttPower(now) * 40 : 0), hx = b.x - sdx * back, hy = b.y - sdy * back;
    ctx.strokeStyle = '#dfe5e8'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    line({ x: hx - sdy * 10, y: hy + sdx * 10 }, { x: hx + sdy * 10, y: hy - sdx * 10 }); ctx.lineCap = 'butt';
  }
  if (!(pt.state === 'done' && game.ball.x === d.pin.x && game.ball.y === d.pin.y)) {
    let r = ballPx(), shade = 0;
    if (pt.state === 'lip') { const k = Math.min(1, (now - pt.lip.t0) / pt.lip.ms); r *= pt.k / pt.lip.k0 * (1 - 0.3 * Math.sin(Math.PI * k)); shade = Math.sin(Math.PI * k) * 0.55; }
    else if (pt.lipOut && now - pt.lipOut < 300) r *= 1 + 0.4 * Math.sin(Math.PI * (now - pt.lipOut) / 300);
    if (pt.state !== 'lip') ell(b.x + 1.5, b.y + 2, r, r * 0.7, '#00000055');
    ell(b.x, b.y, r, r, mix('#ffffff', '#5a5148', shade));
  }

  drawWeather(now); drawWarmth();
  drawHud(true); drawLiePanel(true); drawPracticeBanner(now);
  const B = HUD.B, cx = (VIEW.x0 + VIEW.x1) / 2;
  if (pt.state === 'aim' && !game.waiting && !game.awaitNext) hint(touchMode ? 'TAP AND HOLD ANYWHERE FOR PACE · ◀ ▶ TO AIM' : `${keyLbl('left')}${keyLbl('right')} OR CLICK TO AIM · HOLD ${keyLbl('swing')} FOR PACE · ${keyLbl('clubUp')} TO CHIP`, HUD.T + 52 / BOARD.s, cx);
  if (game.awaitNext) { ctx.globalAlpha = 0.6 + 0.4 * Math.sin(now / 300); pill(`${swingLbl()} · NEXT PUTT`, cx, B - 40, 'center', 15, '#1f3a2add'); ctx.globalAlpha = 1; }
  if (pt.state === 'back') {
    const p = puttPower(now);
    cardBox(cx - 166, B - 52, 332, 30, 15); if (p > 0.01) rrect(cx - 158, B - 44, 316 * p, 14, 7, puttDraining(now) ? '#d4472f' : '#2f6a3a');
    ctx.font = `900 15px ${FONT}`; ctx.textAlign = 'left'; ctx.lineWidth = 3; ctx.lineJoin = 'round'; ctx.strokeStyle = '#1f3a2a99'; const ft = `${Math.round(puttReach(pt.pos, pt.heading + pt.aim, puttV0(p)) * 3)} FT`;
    ctx.strokeText(ft, cx + 176, B - 31); ctx.lineJoin = 'miter'; ctx.fillStyle = '#f4ecd9'; ctx.fillText(ft, cx + 176, B - 31);
  }
  ctx.font = `800 11px ${FONT}`; ctx.textAlign = 'left'; ctx.fillStyle = '#f4ecd9b0'; ctx.fillText('DOTS ROLL DOWNHILL', HUD.L, B - 6);
}
