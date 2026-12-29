'use strict';
// Putting: a top-down view of the green, turned so the hole is straight up. The grid shows the slope:
// slim arrows drift downhill, longer and warmer where it's steeper.
// 0.26: two beats, back and through. Hold Enter to take it back (how long sets the pace; the line shows how far it
// would roll on flat ground), let go, and tap once on the next beat as the putter meets the ball. Early pushes it
// left, late right, and either costs a little pace. (Settings can turn the second beat off.)
// The cup is as big as it looks: if the ball's center rolls over it slowly enough, it drops. A bit too
// fast and it lips out (spins round the rim and out); much too fast and it hops over.
// You can putt from anywhere on the course (pick the putter), and pick a club to chip instead.

const PUTT = { GRAV: 8.6, FR: 0.6, MAX_YDS: 45, FULL_MS: 3300, CUP_YD: 0.09, BALL_YD: 0.05, CUP_SPEED: 1.85, LIP_MS: 1100, SIM: 1.7, CELL: 2 };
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
// 0.19: what the meter and the aim line show: the roll on the green from a clean lie. From the fringe or the
// rough the ball comes out slower and runs out sooner than that, and judging how much is up to you
const puttShown = p => puttV0(p, 1) ** 2 / (2 * PUTT.FR * weather.green);
const pt = { state: 'aim', aim: 0, holdStart: 0, pos: { x: 0, y: 0 }, start: { x: 0, y: 0 }, v: { x: 0, y: 0 }, trail: [], heading: 0, k: 20, cx: 0, cy: 0,
  turn: 0, turnT: 0, cupR: 0.09, inCup: false, lip: null };
const ptT = { heading: 0, k: 20, cx: 0, cy: 0 };     // framing the view is easing to

// the beat of the stroke: from letting go to the ball, twice as long as a downswing beat
const puttBeat = () => 2 * 60000 / settings.downBpm;
function puttRelease(now, dir, p) {
  pt.state = 'thru'; pt.relT = now; pt.pend = { dir, p }; pt.tap = null;
  Sound.queueClicks(now, puttBeat(), 1);
}
// the tap (or no tap at all): what the timing does to the line and the pace
function puttThru(now, missed) {
  const beat = puttBeat(), { dir, p } = pt.pend, off = missed ? beat : now - (pt.relT + beat);
  const ex = Math.max(0, Math.abs(off) - ON_BEAT_MS), deg = missed ? (Math.random() - 0.5) * 3 : Math.sign(off) * Math.min(3, ex * 0.02), pace = missed ? 0.82 : 1 - Math.min(0.14, ex * 0.0009);
  pt.tap = { off, missed: !!missed, deg, pace, on: !missed && ex === 0, at: now };
  Sound.clearClicks();
  if (pt.tap.on) { const b = td(pt.pos.x, pt.pos.y); burst(b.x, b.y, { n: 7, colors: sparkCols(), speed: 1.1, life: 0.5, shape: 'star', gravity: -0.01, size: 4 }); }
  const d2 = dir + deg * Math.PI / 180, v0 = puttV0(p * pace);
  if (game.practice) return practicePutt(now, d2, v0);
  puttStrike(d2, v0, p, dir);
}
/* 0.26: why it missed, in plain words: short, too firm, or by how much on which side, and what did it (the tap, the
   break, or the aim) */
function puttWhy() {
  const pin = game.def.pin, S = pt.start, D = Math.hypot(pin.x - S.x, pin.y - S.y);
  if (D < 0.05) return null;
  const ux = (pin.x - S.x) / D, uy = (pin.y - S.y) / D, al = p => (p.x - S.x) * ux + (p.y - S.y) * uy, la = p => (p.x - S.x) * uy - (p.y - S.y) * ux;
  const len = y => { const f = Math.abs(y) * 3; return f < 1 ? `${Math.max(1, Math.round(f * 12))} in` : `${Math.round(f)} ft`; };
  const end = al(pt.pos), base = Math.atan2(ux, uy), T = pt.tap, g = { up: 0, n: 0 };
  for (let i = 1; i < 6; i++) { const x = S.x + ux * D * i / 6, y = S.y + uy * D * i / 6; if (lieAt(game.def, x, y) === 'green') { const q = greenGrad(game.def, x, y); g.up += q.x * ux + q.y * uy; g.n++; } }
  const up = g.n ? g.up / g.n : 0, late = T ? (T.missed ? 'No tap on the beat' : `Tapped ${Math.abs(Math.round(T.off))} ms ${T.off < 0 ? 'early' : 'late'}`) : '';
  if (pt.didLip) return { main: 'Lipped out', sub: 'On line, a touch too firm for that edge' };
  const hit = pt.trail.find(p => al(p) >= D);
  if (!hit) {
    const off = la(pt.pos), side = Math.abs(off) > 0.35 ? ` and ${len(off)} ${off < 0 ? 'left' : 'right'}` : '';
    return { main: `${len(D - end)} short${side}`, sub: T && T.pace < 0.96 ? `${late}: it lost ${Math.round((1 - T.pace) * 100)}% of its pace` : up > 0.01 ? 'Uphill: it needed more than the distance' : 'Hold the stroke back a little longer' };
  }
  const L = la(hit), past = end - D, far = past > 1 ? ` · ${len(past)} past` : '';
  if (pt.hop || Math.abs(L) < PUTT.CUP_YD) return { main: `Too firm${far}`, sub: up < -0.01 ? 'Downhill: it needed less than the distance' : 'It crossed the hole going too fast to drop' };
  const aimLat = D * Math.tan(angDiff(base, pt.aimDir ?? pt.dir)), tapLat = D * Math.tan(angDiff(base, pt.dir)) - aimLat, brk = L - aimLat - tapLat, side = L < 0 ? 'left' : 'right';
  const why = Math.abs(tapLat) > PUTT.CUP_YD * 0.8 && Math.sign(tapLat) === Math.sign(L) && Math.abs(tapLat) > Math.abs(L) * 0.5 ? `${late}: that pushed it ${side}`
    : Math.abs(brk) < 0.07 ? `It ran straight: the aim was ${side}` : Math.sign(brk) === Math.sign(L) ? 'It broke more than you played' : "It didn't break as much as you played";
  return { main: `Missed ${len(L)} ${side}${far}`, sub: why };
}

function enterPutt() {
  game.view = 'putt'; game.awaitNext = false; fpBig = false;
  hideWord(); insightClear(); swCancel(); sw.shot = null;
  setClub(PUTTER, true);
  Object.assign(pt, { state: 'aim', aim: 0, trail: [], turn: 0, lipOut: 0, why: null, tap: null, pos: Object.assign({}, game.ball) });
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
  if (pt.state === 'thru') { if (!e.repeat && now - pt.relT > 80) puttThru(now); return; }
  if (e.repeat || !ready) return;
  pt.state = 'back'; pt.holdStart = now; pt.turn = 0; pt.tap = null; hideWord();
  if (settings.puttBeat) Sound.queueClicks(now, puttBeat(), Math.ceil(PUTT.FULL_MS / puttBeat()));      // the beat to feel while it goes back
}
function puttKeyUp(e, now) {
  const k = e.key.toLowerCase();
  if ((k === 'arrowleft' || k === 'a') && pt.turn < 0) pt.turn = 0;
  if ((k === 'arrowright' || k === 'd') && pt.turn > 0) pt.turn = 0;
  if (e.key !== 'Enter' || pt.state !== 'back') return;
  if (now - pt.holdStart < 90) { pt.state = 'aim'; Sound.clearClicks(); return; }        // just a tap: no stroke
  // off the green the longer grass grabs the putter: you get only part of the stroke (see PUTT_LIE)
  const p = Math.max(0.02, puttPower(now)), dir = pt.heading + pt.aim, v0 = puttV0(p);
  if (settings.puttBeat) return puttRelease(now, dir, p);
  if (game.practice) return practicePutt(now, dir, v0);
  puttStrike(dir, v0, p);
}
function puttStrike(dir, v0, p, aimDir = dir) {
  Object.assign(pt, { dir, aimDir, why: null, didLip: false });
  pt.v = { x: Math.sin(dir) * v0, y: Math.cos(dir) * v0 };
  pt.start = Object.assign({}, pt.pos); pt.trail = [Object.assign({}, pt.pos)];
  pt.state = 'roll'; pt.power = p; pt.cupR = PUTT.CUP_YD; pt.inCup = pt.lipped = pt.grazed = pt.hop = false;
  game.strokes++;
  Sound.putt(); if (isMe()) buzz(15, 0.3);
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
  Object.assign(pt, { state: 'aim', aim: 0, trail: [], ghost: null, why: null, tap: null });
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
  if (inside && v <= PUTT.CUP_SPEED * 0.7 && !pt.lipped) return 'holed';     // trickled in
  if (inside && !pt.inCup) {
    pt.inCup = true;
    // how centred it is: 0 = dead centre, 1 = just catching the edge. Centred putts drop even when firm.
    const rx = P.x - d.pin.x, ry = P.y - d.pin.y, off = clamp(Math.abs(rx * V.y - ry * V.x) / Math.max(1e-6, v) / pt.cupR, 0, 1);
    const drop = PUTT.CUP_SPEED * (1.45 - 0.7 * off);    // 0.20: fewer lip-outs: dead centre drops well past pace, the edge still forgives some
    if (v <= drop) return 'holed';
    // over the hole but too firm to drop: it lips out, catching the rim and spinning round it. Only a putt
    // struck far too hard skips straight over (a little hop, knocked off line and slowed by the far edge)
    pt.lipOff = off;
    if (v <= drop + 1.6) return 'lip';
    const a = (Math.random() - 0.5) * 0.5 + (rx * V.y - ry * V.x > 0 ? -0.15 : 0.15), c = Math.cos(a), s = Math.sin(a);
    const vx = V.x * c - V.y * s, vy = V.x * s + V.y * c; V.x = vx * 0.7; V.y = vy * 0.7;
    if (!pt.ghosting) { Sound.rattle(); pt.lipOut = performance.now(); pt.hop = true; shotNote('Hopped the hole'); }
  }
  // the edge: a slow ball whose side hangs over the cup topples in; a quicker one is pulled a little toward
  // it and slowed as it dips over the lip
  const dc = Math.hypot(P.x - d.pin.x, P.y - d.pin.y);
  if (!inside && dc < pt.cupR + PUTT.BALL_YD * 0.7) {
    if (v < PUTT.CUP_SPEED * 0.3 && !pt.lipped) return 'holed';
    if (!pt.grazed) {
      // 0.19: it rides the edge for a moment and comes off it on a new line, bent round the hole and away
      pt.grazed = true;
      const o = clamp(1 - (dc - pt.cupR) / (PUTT.BALL_YD * 0.7), 0, 1), nx = (P.x - d.pin.x) / dc, ny = (P.y - d.pin.y) / dc;
      const sg = Math.sign(V.x * ny - V.y * nx) || 1, slow = clamp(1.5 - v / PUTT.CUP_SPEED * 0.45, 0.6, 1.4);
      const ang = -sg * (0.12 + 0.34 * o) * slow, c = Math.cos(ang), s = Math.sin(ang);
      const vx = V.x * c - V.y * s, vy = V.x * s + V.y * c; V.x = vx * (0.92 - 0.12 * o); V.y = vy * (0.92 - 0.12 * o);
      if (!pt.ghosting && o > 0.25) { Sound.tock(0.2); pt.burned = true; }
    }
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
  pt.state = 'roll'; pt.inCup = true; pt.lipped = true; pt.didLip = true; pt.lipOut = now;
  shake = 5;
  const b = td(pt.pos.x, pt.pos.y);
  burst(b.x, b.y, { n: 10, colors: ['#fff6e0', '#d9f0c8'], speed: 2.5, life: 0.5, shape: 'dirt', gravity: 0.05, size: 3 });
  shotNote('Lip out');
}
function puttUpdate(now, dt) {
  if (pt.state === 'lip') return updateLip(now);
  if (pt.state === 'cpu') { if (now - pt.cpu.t0 >= CPU_PUTT_MS) cpuPuttGo(); return; }
  if (pt.state === 'thru' && now > pt.relT + puttBeat() * 1.7) return puttThru(now, true);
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
  if (r === 'stop' && !cpuTurn()) pt.why = puttWhy();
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

/* the flagstick from above, leaning toward you: a striped stick and a cloth flag that ripples and streams the way the
   wind blows on screen, with its shadow laid across the green (0.27: drawn smooth) */
function drawPinFlag(cp, now) {
  const pin = game.def.pin, w = windAt(pin.x, pin.y), a = td(pin.x, pin.y), b = td(pin.x + w.x * 0.05, pin.y + w.y * 0.05);
  const dir = b.x - a.x < -0.01 ? -1 : 1, ext = clamp(w.mph / 12, 0.22, 1), t = now / (260 - 110 * ext), LEN = 40, HT = 19;
  const flag = (tx, ty, sk, fill) => {              // the cloth, hung from (tx, ty): it droops when the wind drops
    const P = (u, v) => [tx + dir * LEN * u * (0.45 + 0.55 * ext) + sk * v * HT, ty + v * HT + Math.sin(u * 5 - t) * 2.6 * u * (0.4 + ext * 0.6) + (1 - ext) * 15 * u * u];
    ctx.beginPath(); for (let i = 0; i <= 10; i++) { const q = P(i / 10, 0); i ? ctx.lineTo(...q) : ctx.moveTo(...q); } for (let i = 10; i >= 0; i--) ctx.lineTo(...P(i / 10, 1 - 0.12 * i / 10)); ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); };
  const tx = cp.x + dir * 9, ty = cp.y - 66;
  ctx.save(); ctx.lineCap = 'round';
  ctx.globalAlpha = 0.2; ctx.strokeStyle = '#0b1a08'; ctx.lineWidth = 2.4; line(cp, { x: cp.x + 38, y: cp.y + 13 });
  ctx.save(); ctx.translate(cp.x + 38, cp.y + 13); ctx.transform(0.7, 0.3, 0.5, 0.5, 0, 0); flag(0, -HT, 0, '#0b1a08'); ctx.restore(); ctx.globalAlpha = 1;
  for (let i = 0; i < 6; i++) { ctx.lineCap = i ? 'butt' : 'round'; ctx.strokeStyle = i % 2 ? '#e3b93c' : '#fbf8ee'; ctx.lineWidth = 3.2; line({ x: lerp(cp.x, tx, i / 6), y: lerp(cp.y, ty, i / 6) }, { x: lerp(cp.x, tx, (i + 1) / 6), y: lerp(cp.y, ty, (i + 1) / 6) }); }
  ctx.strokeStyle = 'rgba(40,36,20,0.35)'; ctx.lineWidth = 0.9; line({ x: cp.x - 1.2, y: cp.y }, { x: tx - 1.2, y: ty });
  const g = ctx.createLinearGradient(tx, 0, tx + dir * LEN, 0), sh = u => 0.5 + 0.5 * Math.sin(u * 5 - t + 1.2);
  for (let i = 0; i <= 6; i++) g.addColorStop(i / 6, mix('#c9402c', '#f27a58', sh(i / 6)));
  flag(tx, ty, -dir * 0.13, g); ell(tx, ty - 1, 2.4, 2.4, '#fbf8ee');
  ctx.restore();
}
// 0.21: water seen up close from above: deep and dark toward the middle, a shallow, paler ring at the bank, the
// evening sky reflected across it, and a moving sheen of ripples driven by the wind; the texture alone is too
// soft at this zoom
function drawPuttWater(d, now) {
  const c0 = tdInv(VIEW.x0, VIEW.y0), c1 = tdInv(VIEW.x1, VIEW.y0), c2 = tdInv(VIEW.x0, VIEW.y1), c3 = tdInv(VIEW.x1, VIEW.y1);
  const xs = [c0.x, c1.x, c2.x, c3.x], ys = [c0.y, c1.y, c2.y, c3.y], bx0 = Math.min(...xs), bx1 = Math.max(...xs), by0 = Math.min(...ys), by1 = Math.max(...ys);
  const ws = (d.water || []).filter(e => { const r = Math.max(e.rx, e.ry) + 2; return e.x + r > bx0 && e.x - r < bx1 && e.y + r > by0 && e.y - r < by1; });
  if (!ws.length) return;
  const o = td(0, 0), a = td(1, 0), b = td(0, 1);
  const wp = g => { ctx.beginPath(); ws.forEach(e => { if (Math.min(e.rx, e.ry) + g > 0.3) ellPath(ctx, e, g); }); };
  ctx.save();
  ctx.transform(a.x - o.x, a.y - o.y, b.x - o.x, b.y - o.y, o.x, o.y);
  ctx.fillStyle = '#4c6232'; wp(1.1); ctx.fill(); ctx.fillStyle = '#c3b48a'; wp(0.4); ctx.fill();                            // the wet bank
     // (its edge: the water covers the seams inside)
  wp(0); ctx.clip();
  ctx.fillStyle = '#7fb0a8'; wp(0); ctx.fill();                              // shallows
  ctx.fillStyle = '#1d4d68';                                                 // deepening smoothly toward the middle
  for (let g = -0.25; g > -14; g -= 0.45) { ctx.globalAlpha = 0.1; wp(g); ctx.fill(); }
  ctx.globalAlpha = 1;
  ctx.restore();
  // the rest in screen space, clipped to the water
  ctx.save();
  const sc = Math.hypot(a.x - o.x, a.y - o.y);
  { const M = ctx.getTransform(); ctx.transform(a.x - o.x, a.y - o.y, b.x - o.x, b.y - o.y, o.x, o.y); wp(0); ctx.setTransform(M); ctx.clip(); }
  const sky = ctx.createLinearGradient(VIEW.x0, VIEW.y0, VIEW.x1 * 0.6, VIEW.y1);
  sky.addColorStop(0, 'rgba(240,210,184,0.34)'); sky.addColorStop(0.4, 'rgba(160,176,204,0.16)'); sky.addColorStop(1, 'rgba(60,90,120,0.04)');
  ctx.fillStyle = sky; ctx.fillRect(VIEW.x0, VIEW.y0, VIEW.x1 - VIEW.x0, VIEW.y1 - VIEW.y0);
  // ripples: short bright and dark strokes in rows, drifting downwind, that come and go
  const w = typeof windAt === 'function' ? windAt(d.pin.x, d.pin.y) : { x: 0.6, y: 0.4, mph: 6 }, t = now / 1000;
  const sp = clamp((w.mph || 4) / 10, 0.25, 1.6), step = Math.max(6, sc * 1.6);
  ctx.lineCap = 'round';
  for (let y = VIEW.y0 - (t * 6 * sp) % step; y < VIEW.y1; y += step) {
    const row = Math.floor((y + t * 6 * sp) / step);
    for (let x = VIEW.x0 - 40 + ((row * 37) % 40) + (t * 14 * sp) % 40; x < VIEW.x1 + 40; x += 40) {
      const k = Math.floor(x / 40) * 13 + row * 7, ph = (t * (0.5 + 0.4 * hash1(k)) + hash1(k * 3)) % 1, al = Math.sin(ph * Math.PI) * (hash1(k * 11) < 0.55 ? 1 : 0);
      if (!al) continue;
      const len = step * (0.8 + 2.2 * hash1(k * 5)), xx = x + (hash1(k * 7) - 0.5) * 30, yy = y + (hash1(k * 9) - 0.5) * step * 0.8;
      ctx.strokeStyle = `rgba(255,232,204,${(0.13 * al).toFixed(3)})`; ctx.lineWidth = Math.max(0.8, step * 0.09);
      ctx.beginPath(); ctx.moveTo(xx, yy); ctx.quadraticCurveTo(xx + len / 2, yy - step * 0.16, xx + len, yy); ctx.stroke();
    }
  }
  ctx.lineCap = 'butt';
  ctx.restore();
  ctx.restore();
}
// a putter seen from above: a milled blade with its sight line, and the shaft running off toward the golfer's hands
function drawPutterHead(x, y, rot, z, g = ctx) {
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(z, z);
  g.fillStyle = 'rgba(12,26,10,0.28)'; g.beginPath(); g.roundRect(-14, -1, 31, 13, 4); g.fill();
  g.strokeStyle = 'rgba(12,26,10,0.2)'; g.lineWidth = 3; g.lineCap = 'round'; g.beginPath(); g.moveTo(-9, 9); g.lineTo(-52, 28); g.stroke();
  const m = g.createLinearGradient(0, -4, 0, 9); m.addColorStop(0, '#f6f8f9'); m.addColorStop(0.35, '#c2c9cf'); m.addColorStop(1, '#79838c');
  g.fillStyle = m; g.beginPath(); g.roundRect(-15, -4, 30, 12, [1.5, 1.5, 4, 4]); g.fill();
  g.fillStyle = '#59636c'; g.beginPath(); g.roundRect(-8.5, 0, 17, 6, 1.5); g.fill();
  g.fillStyle = '#ffffff'; g.fillRect(-15, -4, 30, 1.4); g.fillStyle = '#d8432f'; g.fillRect(-0.7, -3, 1.4, 10);
  g.strokeStyle = '#8b959d'; g.lineWidth = 2.6; g.beginPath(); g.moveTo(-11, 3); g.lineTo(-54, 21); g.stroke(); g.strokeStyle = '#eef2f4'; g.lineWidth = 0.9; g.beginPath(); g.moveTo(-11, 2.4); g.lineTo(-54, 20.4); g.stroke();
  g.restore();
}
/* 0.27: the stroke, seen from the side, along the bottom: the putter goes back from the ball as you hold (the farther,
   the firmer), then swings through. The second beat is simply the putter reaching the ball: tap as it lands in the
   green, red if you're early, blue if you're late. Where your tap fell stays marked for a moment. */
function drawStrokeTrack(now, B) {
  const live = pt.state === 'back' || pt.state === 'thru', T = pt.tap, shown = !live && T && pt.pend && now - T.at < 1500 && (pt.state === 'roll' || pt.state === 'lip' || pt.state === 'done' || pt.state === 'aim');
  if (!live && !shown) return false;
  // centred in the room left of the lie panel
  const room = liePanelBox(true).x - HUD.L - 10, u = Math.min(HUD.ui * 1.05, room / 392), cx = HUD.L + room / 2, beat = puttBeat(), p = pt.state === 'back' ? puttPower(now) : pt.pend.p, two = settings.puttBeat, bx = 78, y0 = -30, reach = 74 + p * 150, drain = pt.state === 'back' && puttDraining(now);
  const at = k => bx - reach * Math.cos(clamp(k, 0, 1.75) * Math.PI / 2), k = pt.state === 'back' ? 0 : pt.state === 'thru' ? (now - pt.relT) / beat : 1 + T.off / beat;
  ctx.save(); ctx.translate(cx, B); ctx.scale(u, u); if (shown) ctx.globalAlpha = clamp((1500 - (now - T.at)) / 350, 0, 1);
  cardBox(-196, -76, 392, 74, 14);
  // the turf the stroke runs over, tinted by when a tap there would come
  ctx.save(); ctx.beginPath(); ctx.roundRect(-184, y0 - 6, 368, 18, 9); ctx.clip();
  ctx.fillStyle = '#7fae55'; ctx.fillRect(-184, y0 - 6, 368, 18);
  const hw = Math.max(9, reach * Math.sin(ON_BEAT_MS / beat * Math.PI / 2) + 3);
  if (two) {
    const e = ctx.createLinearGradient(bx - 96, 0, bx - hw, 0); e.addColorStop(0, TAPCOL.early + '00'); e.addColorStop(1, TAPCOL.early + 'cc'); ctx.fillStyle = e; ctx.fillRect(bx - 96, y0 - 6, 96 - hw, 18);
    const l = ctx.createLinearGradient(bx + hw, 0, bx + 96, 0); l.addColorStop(0, TAPCOL.late + 'cc'); l.addColorStop(1, TAPCOL.late + '00'); ctx.fillStyle = l; ctx.fillRect(bx + hw, y0 - 6, 96 - hw, 18);
    ctx.fillStyle = TAPCOL.on; ctx.fillRect(bx - hw, y0 - 6, hw * 2, 18);
  }
  ctx.restore();
  // how far back it went, dotted under the arc of the stroke
  ctx.strokeStyle = drain ? '#d4472f' : '#1f3a2a66'; ctx.lineWidth = 1.6; ctx.setLineDash([2, 4]); ctx.beginPath(); ctx.moveTo(bx, y0 - 1); ctx.quadraticCurveTo(bx - reach / 2, y0 + 1, bx - reach, y0 - 7); ctx.stroke(); ctx.setLineDash([]);
  const x = at(k), lift = 7 * ((bx - x) / 224) ** 2 * (x < bx ? 1 : 0.6), hot = pt.state === 'thru' && Math.abs(x - bx) <= hw;
  // the ball, waiting (or gone, once it's struck)
  if (!shown) { ell(bx + 7, y0 + 3, 7, 2, '#1f3a2a44'); shadedBall(bx + 7, y0 - 3, 6.5); }
  // the putter from the side: the shaft leans with the swing, the face leads
  ctx.save(); ctx.translate(x, y0 + 2 - lift); ctx.rotate((x - bx) / 224 * 0.5);
  ctx.strokeStyle = '#7d8790'; ctx.lineWidth = 3; ctx.lineCap = 'round'; line({ x: -4, y: -7 }, { x: -4, y: -23 }); ctx.strokeStyle = '#f2f5f6'; ctx.lineWidth = 1; line({ x: -4.6, y: -7 }, { x: -4.6, y: -23 });
  const m = ctx.createLinearGradient(0, -8, 0, 2); m.addColorStop(0, '#f6f8f9'); m.addColorStop(1, '#6f7982'); ctx.fillStyle = m; ctx.beginPath(); ctx.roundRect(-15, -8, 15, 10, [3, 1, 1, 3]); ctx.fill(); ctx.strokeStyle = '#4b545c'; ctx.lineWidth = 0.8; ctx.stroke();
  ctx.restore(); ctx.lineCap = 'butt';
  if (shown) { const c = T.missed ? TAPCOL.late : T.on ? TAPCOL.on : T.off < 0 ? TAPCOL.early : TAPCOL.late; ctx.strokeStyle = '#1f3a2a'; ctx.lineWidth = 5; line({ x, y: y0 - 9 }, { x, y: y0 + 15 }); ctx.strokeStyle = c; ctx.lineWidth = 2.6; line({ x, y: y0 - 9 }, { x, y: y0 + 15 }); }
  // the words: the pace on the left, what to do over the ball
  ctx.textAlign = 'left'; ctx.fillStyle = drain ? '#c23a26' : CARD_INK; ctx.font = `800 15px ${FONT}`; ctx.fillText(`${Math.round(puttShown(p) * 3)} FT`, -182, -55);
  ctx.textAlign = 'center'; ctx.font = `800 ${hot ? 14 : 12}px ${FONT}`;
  const say = shown ? (T.missed ? 'NO TAP' : T.on ? 'ON THE BEAT' : T.off < 0 ? 'EARLY' : 'LATE') : hot ? 'NOW!' : pt.state === 'thru' ? 'TAP AT THE BALL' : two ? 'LET GO, THEN TAP HERE' : 'LET GO TO PUTT';
  ctx.fillStyle = hot || (shown && T.on) ? '#1e7a3a' : pt.state === 'thru' ? CARD_INK : CARD_GOLD; ctx.fillText(say, bx + 6, -57);
  ctx.restore(); return true;
}
function drawPutt(now) {
  const d = game.def, tdPts = pts => pts.map(p => td(p.x, p.y));
  fillView('#4c5a36');
  const tf = turfFor(d);
  drawTurf(tf.all, td); drawTurf(tf.green, td);
  drawPuttWater(d, now);
  const gp = tdPts(ellPts(d.green, 72));
  // 0.20: real trees from above (the hole's own and the woods round it), not flat circles
  { const pad = 30 * pt.k;
    (d.trees || []).concat(d.forest || []).forEach(t => { const c = td(t.x, t.y), r = t.r * pt.k;
      if (c.x < VIEW.x0 - pad || c.x > VIEW.x1 + pad || c.y < VIEW.y0 - pad || c.y > VIEW.y1 + pad) return;
      drawTopTree(t, c, r); }); }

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
    if (!inEll(d.green, w.x, w.y, 6)) continue;            // 0.23: the clip keeps them on the green; the old test missed its lobes
    const g = greenGrad(d, w.x, w.y), m = Math.hypot(g.x, g.y);
    if (m < 0.0015) { ctx.globalAlpha = 0.35 * dotA; ell(sx, sy, Math.max(1.5, cell * 0.04), Math.max(1.5, cell * 0.04), '#fffbe0'); continue; }   // flat: a still dot
    let dx = -(g.x * c - g.y * s), dy = g.x * s + g.y * c;           // downhill, in screen space
    const n = Math.hypot(dx, dy); dx /= n; dy /= n;
    // 0.27: a slim arrow drifting downhill: quiet on a gentle slope, longer, warmer and a little stronger as it steepens
    const k = clamp((m - 0.006) / 0.03, 0, 1), col = k < 0.5 ? mix('#fffdf0', '#ffd27a', k * 2) : mix('#ffd27a', '#ff8a3a', k * 2 - 1);
    const ph = ((now / 1000) * (0.25 + m * 16) + ((sx * 0.37 + sy * 0.71) % 1)) % 1, q = (ph - 0.5) * cell * 0.6, z = clamp(cell / 52, 0.82, 1.15), L = (7 + 9 * k) * z, hd = 3.6 * z;
    const hx = sx + dx * (q + L / 2), hy = sy + dy * (q + L / 2), tx = hx - dx * L, ty = hy - dy * L, al = Math.min(1, Math.sin(ph * Math.PI) * 1.6) * dotA * (0.64 + 0.26 * k);
    const mark = () => { ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(hx, hy); ctx.moveTo(hx - dx * hd - dy * hd * 0.75, hy - dy * hd + dx * hd * 0.75); ctx.lineTo(hx, hy); ctx.lineTo(hx - dx * hd + dy * hd * 0.75, hy - dy * hd - dx * hd * 0.75); ctx.stroke(); };
    ctx.lineJoin = 'round'; ctx.globalAlpha = al * 0.45; ctx.strokeStyle = '#1c3a1c'; ctx.lineWidth = 3 * z; mark();
    ctx.globalAlpha = al; ctx.strokeStyle = col; ctx.lineWidth = 1.5 * z; mark();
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
  if (pt.state === 'aim' || pt.state === 'back' || pt.state === 'thru' || pt.state === 'cpu') {
    // how far back the putter is: with your hold, then through to the ball on the beat (theirs goes back and through on its own)
    const thruK = pt.state === 'thru' ? clamp((now - pt.relT) / puttBeat(), 0, 1.3) : 0, ck = pt.state === 'cpu' ? clamp((now - pt.cpu.t0) / CPU_PUTT_MS, 0, 1) : 0;
    const pw = pt.state === 'back' ? puttPower(now) : pt.state === 'thru' ? pt.pend.p : 0;
    const yds = pw ? puttShown(pw) : 3, e = td(pt.pos.x + Math.sin(dir) * yds, pt.pos.y + Math.cos(dir) * yds);
    ctx.setLineDash([3, 6]); ctx.strokeStyle = '#ffffffd0'; ctx.lineWidth = 2; line(b, e); ctx.setLineDash([]);
    // 0.27: the putter swings like a pendulum: back with your hold, and through so that it meets the ball exactly on the beat
    const z = clamp(pt.k / 22, 0.8, 1.35), rest = ballPx() + 5 * z, far = pw * 46 * z + (pt.state === 'aim' ? 0 : 12 * z);
    const back = pt.state === 'cpu' ? rest + 34 * Math.sqrt(pt.cpu.p) * (ck < 0.66 ? Math.sin(ck / 0.66 * Math.PI / 2) : Math.cos((ck - 0.66) / 0.34 * Math.PI / 2)) : rest + far * (pt.state === 'thru' ? Math.cos(Math.min(1.3, thruK) * Math.PI / 2) : 1);
    if (pt.state === 'thru') {             // the ball lights up as the putter comes to it: tap when they meet
      const near = clamp(1 - Math.abs(1 - thruK) * 3.2, 0, 1), rr = ballPx() + 7 * z;
      ctx.strokeStyle = '#16301a66'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(b.x, b.y, rr, 0, 7); ctx.stroke();
      ctx.strokeStyle = near > 0.55 ? TAPCOL.on : '#fff8e6'; ctx.lineWidth = 2 + 2 * near; ctx.beginPath(); ctx.arc(b.x, b.y, rr, 0, 7); ctx.stroke();
    }
    drawPutterHead(b.x - sdx * back, b.y - sdy * back, pt.aim, z);
  }
  if (!(pt.state === 'done' && game.ball.x === d.pin.x && game.ball.y === d.pin.y)) {
    let r = ballPx(), shade = 0;
    if (pt.state === 'lip') { const k = Math.min(1, (now - pt.lip.t0) / pt.lip.ms); r *= pt.k / pt.lip.k0 * (1 - 0.3 * Math.sin(Math.PI * k)); shade = Math.sin(Math.PI * k) * 0.55; }
    else if (pt.lipOut && now - pt.lipOut < 300) r *= 1 + 0.4 * Math.sin(Math.PI * (now - pt.lipOut) / 300);
    if (pt.state !== 'lip') ell(b.x + 1.5, b.y + 2, r, r * 0.7, '#00000055');
    if (shade) ell(b.x, b.y, r, r, mix('#ffffff', '#5a5148', shade)); else shadedBall(b.x, b.y, r);
  }

  drawWeather(now); drawWarmth();
  drawHud(true); drawLiePanel(true); drawPracticeBanner(now);
  const B = HUD.B, cx = (VIEW.x0 + VIEW.x1) / 2;
  if (pt.state === 'aim' && !game.waiting && !game.awaitNext && cpuTurn()) hint(`${activeP().name.split(' ')[0].toUpperCase()} IS PUTTING`);
  else if (pt.state === 'aim' && !game.waiting && !game.awaitNext) hint(touchMode ? (settings.puttBeat ? 'HOLD FOR PACE, LET GO, TAP ON THE BEAT · ◀ ▶ TO AIM' : 'TAP AND HOLD ANYWHERE FOR PACE · ◀ ▶ TO AIM') : `${keyLbl('left')}${keyLbl('right')} OR CLICK TO AIM · HOLD ${keyLbl('swing')} FOR PACE${settings.puttBeat ? ', LET GO, TAP ON THE BEAT' : ''} · ${keyLbl('clubUp')} TO CHIP`, HUD.T + 52 / BOARD.s, cx);
  if (game.awaitNext) { ctx.globalAlpha = 0.6 + 0.4 * Math.sin(now / 300); pill(`${swingLbl()} · NEXT PUTT`, cx, B - 40, 'center', 15, '#1f3a2add'); ctx.globalAlpha = 1; }
  // 0.26: how the tap was, while it rolls; and, once it stops, why it missed
  if (pt.tap && now - pt.tap.at < 1500 && pt.state !== 'done') { const T = pt.tap, k = T.missed ? 'late' : T.on ? 'on' : T.off < 0 ? 'early' : 'late';
    ctx.globalAlpha = clamp((1500 - (now - T.at)) / 400, 0, 1); pill(T.missed ? 'NO TAP' : T.on ? 'ON THE BEAT' : `${ms(T.off)} MS ${T.off < 0 ? 'EARLY' : 'LATE'}`, b.x + 26, b.y - 14, 'left', 12, '#1f3a2add', TAPCOL[k]); ctx.globalAlpha = 1; }
  if (pt.why && game.awaitNext) {
    const u = HUD.ui; ctx.save(); ctx.translate(cx, B - 52 * u); ctx.scale(u, u); ctx.textAlign = 'center';
    ctx.font = `600 18px ${SERIF}`; const w1 = ctx.measureText(pt.why.main).width; ctx.font = `600 11.5px ${FONT}`; const w2 = ctx.measureText(pt.why.sub).width, w = Math.max(w1, w2) + 44;
    cardBox(-w / 2, -58, w, 54, 11);
    ctx.font = `600 18px ${SERIF}`; ctx.fillStyle = CARD_INK; ctx.fillText(pt.why.main, 0, -34); ctx.font = `600 11.5px ${FONT}`; ctx.fillStyle = CARD_GOLD; ctx.fillText(pt.why.sub, 0, -16); ctx.restore();
  }
  const track = drawStrokeTrack(now, B);
  if (track) return;
  ctx.font = `800 ${minPx(11, 10.5)}px ${FONT}`; ctx.textAlign = 'left'; ctx.fillStyle = '#f4ecd9b0'; ctx.fillText('ARROWS POINT DOWNHILL · ORANGE IS STEEP', HUD.L, B - 6);
}
