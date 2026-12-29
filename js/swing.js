'use strict';
// The full swing: hold Enter for the backswing (hold time = power), release, then tap Enter
// DOWN_CLICKS times on the beat. Tempos come from Settings (default 100 / 300 bpm, the 3:1 tour ratio).
//
// How the shot comes out, by real downswing taps:
//   0 taps    TOP: barely gets airborne and skids along the ground
//   1-2 taps  CHUNK or THINNED/BLADE, at random
//   3 taps    a full HOOK or SLICE (rushing those taps hooks, dragging slices; dead on = coin flip)
//   4 taps    direction = overswing pendulum + average timing error, which can cancel each other:
//             dead straight, straight, draw / fade, hook / slice by how far off line it starts
// The ball flies nearly straight, then bends late and hard; wind (wind.js) adds carry and drift.
// Rushing (early) is left and red; dragging (late) is right and blue.

const DOWN_CLICKS = 4;
const TEMPO_SPRAY_DEG = 45;     // shot angle when the taps average a full beat off (linear)
const OVER_SPRAY_DEG = 20;      // shot angle with the overswing pendulum at its widest
const OVER_POWER = 0.15;        // extra power at full overswing (100% -> 115%)
const OVER_RAMP_MS = 750;       // overswing power and pendulum size grow over this long
const DRAIN_MS = 800;            // held past 115%: power drains to 0 over this long, then the swing resets
const PENDULUM_MAX = Math.PI / 3;
const MAX_SHOT_DEG = 70;
const MISS_DEG = 46;            // the 3-tap hook/slice (0.17: a real snap hook, gone left)
let ON_BEAT_MS = 20;               // widened by the Accuracy skill (applyGear): bigger on-time circles
const OVER_NOTICE_MS = 30;
// Shaping: dragging the beat arc moves the downswing beats (and the metronome's clicks) earlier or later
// by up to half a beat. Hit the moved beats on time and the ball curves on purpose: earlier for a draw or
// hook, later for a fade or slice, up to about 22° with a driver. The timing is judged from the moved beats.
const SHAPE_SHARE = 0.5, SHAPE_STEP = 0.1;
const shapeOffFor = (shape, down) => shape * down * SHAPE_SHARE;
// how a curve reads: up to 15° each way is a draw or fade, past that a hook or slice
const STRAIGHT_DEG = 1.5, NICE_DEG = 4, SHAPE_DEG = 15;
// the Shaping skill: the most curve you can dial in (10° to start, up to 22.5° at level 5) and how much of a
// timing miss a shaped swing shrugs off
const shapeCap = () => 10 + 2.5 * skillLv('shaping');
const shapeEase = () => 1 - 0.08 * skillLv('shaping');
const curveName = deg => { const a = Math.abs(deg); return a < NICE_DEG ? 'Straight' : a <= SHAPE_DEG ? (deg < 0 ? 'Draw' : 'Fade') : (deg < 0 ? 'Hook' : 'Slice'); };
// the curve a shape setting dials in with this club and shot type, in degrees (draw negative)
const shapeDegFor = (v, ci, st) => v * SHAPE_SHARE * TEMPO_SPRAY_DEG * (CLUBS[ci].curve || 0) * st.curve * st.spray;
const shapeName = (v, ci = game.club, st = SHOTS[game.shotIdx]) => { if (Math.abs(v) < 0.01) return 'Straight'; const d = shapeDegFor(v, ci, st); return `${Math.abs(d) < NICE_DEG ? (d < 0 ? 'Draw' : 'Fade') : curveName(d)} ${Math.round(Math.abs(d))}°`; };
const WEDGE_FROM = 9;           // club index where the wedges start

// carry in yards at 100% power; roll as a share of carry; apex height in yards; curve scales spray
const CLUBS = [
  { n: 'Driver', carry: 280, roll: .09, apex: 34, curve: 1.0 },
  { n: '3 Wood', carry: 245, roll: .08, apex: 33, curve: .95 },
  { n: '5 Wood', carry: 225, roll: .07, apex: 33, curve: .9 },
  { n: '4 Hybrid', carry: 210, roll: .06, apex: 32, curve: .85 },
  { n: '5 Iron', carry: 195, roll: .06, apex: 31, curve: .85 },
  { n: '6 Iron', carry: 182, roll: .05, apex: 31, curve: .8 },
  { n: '7 Iron', carry: 170, roll: .05, apex: 31, curve: .75 },
  { n: '8 Iron', carry: 158, roll: .04, apex: 30, curve: .7 },
  { n: '9 Iron', carry: 145, roll: .04, apex: 30, curve: .65 },
  { n: 'Pitching Wedge', carry: 132, roll: .03, apex: 29, curve: .6 },
  { n: 'Gap Wedge', carry: 115, roll: .02, apex: 28, curve: .55 },
  { n: 'Sand Wedge', carry: 95, roll: .02, apex: 26, curve: .5 },
  { n: 'Lob Wedge', carry: 75, roll: .01, apex: 24, curve: .45 },
  { n: 'Putter', carry: 0, putter: true },
];
const PUTTER = CLUBS.length - 1;

// what the shot was and its trail color: good shots go green, left is red, right is blue
const LOOKS = {
  PERFECT: { text: 'Straight', c: '#3ddc6e', pure: true },
  NICE: { text: 'Straight', c: '#7fdc5a', pure: true },
  DRAW: { text: 'Draw', c: '#ff7a5c', pure: true },
  FADE: { text: 'Fade', c: '#6fb2ff', pure: true },
  HOOK: { text: 'Hook', c: '#ff2d1f' },
  SLICE: { text: 'Slice', c: '#1f6dff' },
  TOP: { text: 'Topped', c: '#b14dff' },
  CHUNK: { text: 'Chunked', c: '#b5783f' },
  THIN: { text: 'Thinned', c: '#ffa21f' },
  BLADE: { text: 'Bladed', c: '#ffa21f' },
  SHANK: { text: 'Shank', c: '#d24a2a' },
};
// Shot types. beats = backswing beats and downswing taps. The rest scale the club's normal shot.
// A chip is a short two-beat stroke that runs; a flop floats up and stops; a punch stays low.
const SHOTS = [
  { k: 'full', n: 'Full', beats: 4, carry: 1, apex: 1, roll: 1, curve: 1, spray: 1, about: 'the stock swing' },
  { k: 'punch', n: 'Punch', beats: 4, carry: 0.74, apex: 0.3, roll: 4.2, curve: 0.5, spray: 1, about: 'a low line drive that runs out' },
  { k: 'pitch', n: 'Pitch', beats: 3, carry: 0.55, apex: 0.95, roll: 0.6, curve: 0.6, spray: 1, about: '3 beats: a soft partial swing' },
  { k: 'chip', n: 'Chip', beats: 2, carry: 0.32, apex: 0.25, roll: 0, curve: 0.35, spray: 0.8, about: '2 beats: pop it up, let it run' },
  { k: 'flop', n: 'Flop', beats: 4, carry: 0.42, apex: 1.9, roll: 0.1, curve: 0.45, spray: 1.35, about: 'wedges only: high and soft', wedge: true },
];
// a chip comes off at the club's loft: a long iron barely leaves the ground, a lob wedge pops up
const chipLoft = ci => { const f = ci / (PUTTER - 1); return (0.1 + 1.85 * f * f) / (1 + 0.6 * f); };   // 0.17: long irons come off lower
// a shot type you can play with this club: wedges-only shots need a wedge, and the punch, pitch and flop
// are unlocked as you go (profile.js)
const shotOk = (si, ci) => (!SHOTS[si].wedge || (ci >= WEDGE_FROM && ci < PUTTER)) && (SHOTS[si].k === 'full' || SHOTS[si].k === 'chip' || hasUnlock(SHOTS[si].k));
const TAPCOL_STD = { early: '#ff5a43', late: '#4c95ff', on: '#4fd36a' };
// colorblind-friendly: no red against green. Rushed is amber, dragged is blue, on the beat is white,
// and the markers also change shape (triangle, square, dot) so color is never the only signal.
const TAPCOL_CB = { early: '#ffb000', late: '#4fa8ff', on: '#ffffff' };
const TAPCOL = Object.assign({}, TAPCOL_STD);
function applyPalette() { Object.assign(TAPCOL, settings.colorblind ? TAPCOL_CB : TAPCOL_STD); document.body.classList.toggle('cb', settings.colorblind); }
applyPalette();
const sparkCols = () => settings.colorblind ? ['#ffffff', '#fff3b0', '#ffe9a8'] : ['#9dffc0', '#4fd36a', '#e6ffef'];
/* 0.26: even tempo. The average of your taps sets the direction, so an early one and a late one used to cancel and
   cost nothing. Now how far they wander around that average costs distance and height: nothing while they stay
   within the on-beat window, then 0.6% for every millisecond past it, up to a fifth of the shot. */
const EVEN_COST = 0.006, EVEN_MAX = 0.2;
const unevenOf = offs => { const m = avg(offs); return Math.sqrt(avg(offs.map(v => (v - m) ** 2))); };
const unevenLoss = u => clamp((u - ON_BEAT_MS) * EVEN_COST, 0, EVEN_MAX);
const kind = off => off < -ON_BEAT_MS ? 'early' : off > ON_BEAT_MS ? 'late' : 'on';

let metroOn = settings.metronome;      // set in Settings
const tempoNow = (n = DOWN_CLICKS) => { const back = 60000 / settings.backBpm; return { back, down: 60000 / settings.downBpm, full: n * back }; };

// state: aim | back | down | flight | rest
const sw = { shape: 0, shapeOff: 0, state: 'aim', holdStart: 0, release: 0, taps: [], at: { power: 0, swing: 0, overswung: false }, T: tempoNow(), shot: null, aim: 0, N: DOWN_CLICKS };

const overMs = now => Math.max(0, now - sw.holdStart - sw.T.full);
const overAmp = now => Math.min(1, overMs(now) / OVER_RAMP_MS);
const draining = now => overMs(now) > OVER_RAMP_MS;
function swPower(now) {
  const held = Math.max(0, now - sw.holdStart), o = held - sw.T.full;
  if (o <= 0) return held / sw.T.full;
  if (o <= OVER_RAMP_MS) return 1 + OVER_POWER * o / OVER_RAMP_MS;
  return Math.max(0, (1 + OVER_POWER) * (1 - (o - OVER_RAMP_MS) / DRAIN_MS));
}
// pendulum -1 (hook side) .. 1 (slice side): the moment you pass the top the shaft whips loosely side
// to side (which way first is a coin flip each swing), like a very whippy shaft, with a quicker flutter on top, and gets faster the longer you hold
function pendulum(now) {
  const o = overMs(now);
  if (!o) return 0;
  const t = o / 1000;
  return (sw.overSign || 1) * clamp(Math.sin(2 * Math.PI * (1.6 * t + 0.7 * t * t)) * (0.4 + 0.6 * overAmp(now)) + 0.1 * Math.sin(2 * Math.PI * 5.3 * t), -1, 1);
}

function swStart(now, beats = DOWN_CLICKS) {
  sw.N = beats; sw.T = tempoNow(beats); sw.shapeOff = shapeOffFor(sw.shape, sw.T.down);   // the shape is locked in from the takeaway
  Object.assign(sw, { state: 'back', holdStart: now, taps: [], shot: null, perfectAt: 0, ghost: null, hold: false, autoTap: false, overSign: Math.random() < 0.5 ? -1 : 1 });
  hideWord(); Sound.setDuck(true);
  if (!tut.on && !$('coach').hidden && $('coachOk')) { $('coach').hidden = true; $('coachSkip').hidden = false; }     // a challenge's or lesson's note goes once you swing
  if (metroOn) Sound.beep();
  Sound.queueClicks(now, sw.T.back, sw.N);
}
function swRelease(now) {
  sw.state = 'down'; sw.release = now;
  // 0.22: letting go a hair past the top is a full swing, not a few secret extra yards: only a real overswing
  // (past the point it's called one) adds distance, so a clean full swing goes where the tracer said
  const over = overMs(now) > OVER_NOTICE_MS;
  sw.at = { power: over ? swPower(now) : Math.min(1, swPower(now)), swing: pendulum(now), overswung: over, shapeOff: sw.shapeOff };
  Sound.whoosh();
  Sound.queueClicks(now + sw.shapeOff, sw.T.down, sw.N);       // the metronome follows the moved beats
}
// returns true once all the downswing taps are in
function swTap(now, missed) {
  const k = sw.taps.length + 1, d = sw.T.down;
  sw.taps.push({ off: missed ? d : clamp(now - (sw.release + sw.shapeOff + k * d), -d, d), missed, at: now });
  if (!missed && !sw.autoTap) buzz(kind(sw.taps[k - 1].off) === 'on' ? 14 : 8, 0.25);
  return sw.taps.length === sw.N;
}
// the tutorial can freeze the downswing right after you let go (the playhead waits at the start) to explain
// it, then start it again after a short pause, one click per beat
function swHold() { sw.hold = true; Sound.clearClicks(); }
function swResume(now) {
  const d = sw.T.down; sw.hold = false; sw.release = now + Math.max(700, 3 * d);
  Sound.queueClicks(sw.release + sw.shapeOff, d, sw.N);           // one click per beat, nothing extra
}
function swCancel() { Object.assign(sw, { state: 'aim', taps: [], hold: false, shapeOff: 0 }); Sound.clearClicks(); Sound.setDuck(false); }

function makeShot(ci, at, taps, lie, start, dir, st = SHOTS[0]) {
  const c = Object.assign({}, CLUBS[ci], { carry: clubCarry(ci) }), f = ci / (PUTTER - 1), wedge = ci >= WEDGE_FROM, N = taps.length;
  const real = taps.filter(t => !t.missed), n = real.length, lieMul = lie.lo + Math.random() * (lie.hi - lie.lo), p = at.power * lieMul;
  // 0.24: an overswing pushes the shot about one degree off line for every 1% past full; which way it goes
  // depends on where the wobble at the top was when you let go
  const overDeg = at.overswung ? (Math.sign(at.swing) || 1) * Math.max(0, at.power - 1) * 100 * (0.9 + 0.2 * Math.abs(at.swing)) : 0;
  const rnd = (k) => (Math.random() - 0.5) * k;
  let s, look, tempoDeg = 0, meanOff = 0, shapeDeg = 0, uneven = 0, loss = 0;
  if (n === 0) {
    look = LOOKS.TOP;
    s = { carry: (5 + 10 * Math.random()) * (0.5 + 0.5 * p), apex: 0.7, roll: 2.4, bounce: 0.6, rollMs: 1500, deg: overDeg * 0.3 + rnd(8) };
  } else if (n < N - 1 || (N <= 2 && n < N)) {
    if (Math.random() < 0.5) {
      look = LOOKS.CHUNK;      // fat: hits the ground first, pops up weakly and stops dead
      s = { carry: c.carry * p * (0.28 + 0.14 * f), apex: c.apex * 0.55, roll: 0.03, bounce: 0.04, rollMs: 500, deg: overDeg + rnd(10) };
    } else {
      look = wedge ? LOOKS.BLADE : LOOKS.THIN;   // off the leading edge: a low screamer that runs
      s = { carry: c.carry * p * (0.55 + 0.25 * f), apex: 4 + 3 * f, roll: 0.45 - 0.15 * f, bounce: 0.6, rollMs: 1500, deg: (overDeg + rnd(10)) * 0.6 };
    }
  } else if (n === N - 1) {
    // 0.23: three of four beats is a shank: off the hosel, low and hard right, and nowhere near as far
    look = LOOKS.SHANK;
    s = { carry: c.carry * p * (0.38 + 0.12 * Math.random()), apex: c.apex * 0.35, roll: 0.5, bounce: 0.3, rollMs: 1100, deg: (MISS_DEG * 0.8 + rnd(10)) * (0.7 + 0.3 * c.curve), snap: true };
  } else {
    meanOff = avg(taps.map(t => t.off)); uneven = unevenOf(taps.map(t => t.off)); loss = unevenLoss(uneven);
    tempoDeg = clamp(meanOff / sw.T.down, -1, 1) * TEMPO_SPRAY_DEG * c.curve;
    shapeDeg = clamp((at.shapeOff || 0) / sw.T.down, -1, 1) * TEMPO_SPRAY_DEG * c.curve;     // the shape you dialed in
    if (Math.abs(shapeDeg) > 1) tempoDeg *= shapeEase();          // the Shaping skill: a shaped swing forgives more timing
    const deg = overDeg + tempoDeg + shapeDeg, ad = Math.abs(deg), err = Math.abs(overDeg + tempoDeg);
    // a shot you shaped on purpose is judged by how close it came to the shape you asked for, not by how
    // straight it went: a 20° draw you meant is a good draw. Only a big miss on top of it is a hook or slice
    if (Math.abs(shapeDeg) > 1 && err < NICE_DEG * 1.5 && Math.sign(deg) === Math.sign(shapeDeg)) look = deg < 0 ? LOOKS.DRAW : LOOKS.FADE;
    else look = ad < STRAIGHT_DEG ? LOOKS.PERFECT : ad < NICE_DEG ? LOOKS.NICE : ad <= SHAPE_DEG ? (deg < 0 ? LOOKS.DRAW : LOOKS.FADE) : (deg < 0 ? LOOKS.HOOK : LOOKS.SLICE);
    s = { carry: c.carry * p * (1 - loss), apex: c.apex * (0.6 + 0.4 * Math.min(1, p)) * (1 - loss), roll: c.roll, bounce: 0.12, rollMs: 900, deg };
  }
  // the shot type reshapes it
  s.carry *= st.carry; s.apex *= st.apex; s.deg *= st.curve * st.spray;
  if (st.k === 'chip') { s.apex *= chipLoft(ci); s.roll = n === N ? 1.15 - 1.0 * f : s.roll * 0.6; s.bounce = 0.05; }     // 0.22: less run: a long iron ~0.85× its carry, a 7 iron ~0.6×, a lob wedge ~0.15×
  else s.roll *= st.roll;
  if (st.k === 'flop') s.bounce = 0.03;
  if (st.k === 'punch') { s.line = true; s.bounce = 0.22; s.rollMs = Math.max(s.rollMs, 1900); }     // skips on landing and keeps running
  s.deg = clamp(s.deg * lie.spray, -MAX_SHOT_DEG, MAX_SHOT_DEG);
  s.apex *= lie.apex || 1;                    // a heavy lie or a long club out of sand comes out low
  if ((lie.apex || 1) < 0.15) { s.roll = Math.max(s.roll, 1.4); s.bounce = 0.02; s.rollMs = 1600; }   // more of a putt than a shot
  // where the ball sits in your stance (a skill): forward launches it higher and it lands softer; back
  // flies lower and runs out (and gives up a few yards of carry)
  const bp = typeof game === 'object' ? game.ballPos || 0 : 0;
  if (bp && n === N && st.k !== 'chip') { s.apex *= bp > 0 ? 1.2 : 0.75; s.roll *= bp > 0 ? 0.7 : 1.35; s.carry *= bp > 0 ? 1 : 0.97; if (bp < 0) s.bounce *= 1.4; }
  // 0.19: the slope: uphill launches higher and comes up short, downhill flies lower and runs; with the ball
  // above your feet it goes left, below your feet it goes right
  const sl = typeof game === 'object' && game.def && !game.def.isRange && typeof slopeAt === 'function' && st.k !== 'chip' ? slopeAt(game.def, start, dir) : null;
  if (sl && n > 0) {
    const up = clamp(sl.up, -0.12, 0.12), sd = clamp(sl.side, -0.12, 0.12);
    s.apex *= 1 + up * 3; s.carry *= 1 - up * 0.9; s.roll *= 1 - up * 2.5; s.deg -= sd * 55 * c.curve;
  }
  // the day's weather: firm ground runs, soft ground stops (and a wet ball flies a touch shorter)
  const wx = typeof weather === 'object' ? weather : null;
  if (wx) { const wr = st.k === 'chip' ? Math.sqrt(wx.roll) : wx.roll; s.carry *= wx.carry; s.roll *= wr; s.bounce *= wx.bounce; s.rollMs *= Math.sqrt(wr); }     // (a chip is mostly roll already: firm ground matters less)
  Object.assign(s, { look, label: look.text, color: look.c, pure: !!look.pure && loss < 0.05, uneven, loss, club: c.n, ci, n, N, style: st, overDeg, tempoDeg, shapeDeg, meanOff, lieMul, ballPos: bp,
    power: at.power, drift: 0, start: { x: start.x, y: start.y }, dir, a: s.deg * Math.PI / 180, T: 1100 + s.carry * 5.5 + s.apex * 12 });
  // short, low shots are quick in the air, and a ball that runs out slows evenly from the speed it landed
  // with (so the run never looks faster than the flight): roll time = 4 × flight time × roll share
  if (st.k === 'chip') s.T = 420 + s.carry * 11 + s.apex * 18;
  if (st.k === 'chip' || st.k === 'punch') { s.rollMs = clamp((st.k === 'chip' ? 5.5 : 4) * s.T * s.roll, 600, 5200); }
  return s;
}

/* ---------- flight ----------
   u = share of carry covered. Golf balls climb steadily, peak past halfway (~60%) and drop more
   steeply; they also slow down, so u runs ahead of time early on. */
const uAt = tau => tau <= 0 ? 0 : tau * (1.5 - 0.5 * tau);      // 0.28: a tap can land a hair after the frame's clock was read: the ball just hasn't left yet
const tauAt = u => 1.5 - Math.sqrt(Math.max(0, 2.25 - 2 * u));
function airAt(s, u) {
  const side = s.carry * Math.sin(s.a), fwd = s.carry * Math.cos(s.a), v = s.line ? u : Math.pow(u, 1.357);   // a punch flies flat: no late climb
  const lat = side * (0.12 * u + 0.4 * u * u + 0.48 * u * u * u) +   // bends steadily from the start, more as it slows
     (s.drift || 0) * u * u, out = fwd * u, sn = Math.sin(s.dir), cs = Math.cos(s.dir);
  return { x: s.start.x + lat * cs + out * sn, y: s.start.y - lat * sn + out * cs, h: s.apex * 4 * v * (1 - v) };
}
// the way it runs out: on along the way it was bending
const rollDir = s => s.dir + clamp(Math.atan2(2.36 * s.carry * Math.sin(s.a) + 2 * (s.drift || 0), s.carry * Math.cos(s.a)), -1.2, 1.2);
function rollAt(s, k) {
  // slowing to a stop: evenly for a full shot; a chip or pitch checks up a touch on landing, then rolls out
  // more and more slowly, the way it does on a real green
  const e = 1 - (1 - k) ** (s.style && (s.style.k === 'chip' || s.style.k === 'pitch') ? 3 : 2);
  const d = rollDir(s), kx = s.kick ? s.kick.x * e : 0, ky = s.kick ? s.kick.y * e : 0;   // (a kick: knocked sideways off a cart)
  const h = s.landH * (1 - k) ** 3 + (s.hard ? Math.min(s.apex * 0.5, 12) * Math.exp(-4.2 * k) * Math.abs(Math.sin(Math.PI * 5 * Math.sqrt(k)))
    : s.apex * s.bounce * Math.exp(-3.5 * k) * Math.abs(Math.sin(Math.PI * 3 * k)));
  const b = s.brk, kk = k * k;                     // the green's slope bends it as it runs out
  return { x: s.land.x + Math.sin(d) * s.rollYds * e + (b ? b.x * kk : 0) + kx, y: s.land.y + Math.cos(d) * s.rollYds * e + (b ? b.y * kk : 0) + ky, h };
}
// how much of its run a ball keeps after landing on each surface (the first bounce)...
const ROLL_MUL = { tee: 1, fairway: 1, rough: 0.6, fringe: 0.8, green: 0.7, bunker: 0, water: 0, ob: 0 };
// ...and how freely it runs across each one after that (0.17): the rough grabs it almost at once, a green
// is quick (quicker still for a chip or pitch with no spin on it), the fairway in between
const RUN_MUL = { tee: 1, fairway: 1, rough: 0.16, fringe: 0.7, green: 1.2, bunker: 1, water: 1, ob: 1 };

// Work out the whole shot up front: trees, where it lands, how far it rolls, whether it drops.
function simulate(s, world) {
  s.uMax = 1; s.tree = false;
  // every half yard of flight, against the real shapes of the trees anywhere near its path
  const e0 = airAt(s, 0), e1 = airAt(s, 1), pad = 25;
  const near = world.trees.filter(t => t.x > Math.min(e0.x, e1.x) - pad && t.x < Math.max(e0.x, e1.x) + pad && t.y > Math.min(e0.y, e1.y) - pad && t.y < Math.max(e0.y, e1.y) + pad);
  // 0.20: stuck under a tree, a chip always gets you out: kept low, it runs out under the branches, so from
  // under (or right beside) a tree a chip only has to miss the trunks
  // 0.21: and for any shot, the tree you're standing under (or right beside) only has its trunk to hit: the
  // ball is already inside its canopy, so the branches you swing through can't change from aim to swing
  const mine = world.trees.filter(t => Math.hypot(e0.x - t.x, e0.y - t.y) < t.r * 1.8 + 1);
  const under = s.style && s.style.k === 'chip' && mine.length > 0;
  const trunk = (t, p) => Math.hypot(p.x - t.x, p.y - t.y) < 0.35 && p.h < t.h;
  const hits = under ? trunk : (t, p) => mine.includes(t) ? trunk(t, p) : treeHits(t, p);
  if (near.length) {
    const n = clamp(Math.ceil(s.carry * 2), 120, 800);
    for (let i = 1; i <= n; i++) {
      const p = airAt(s, i / n);
      if (near.some(t => hits(t, p))) { s.uMax = i / n; s.tree = true; break; }
    }
  }
  if (world.net) {                            // the range's back net catches anything that gets there
    const n = 300;
    for (let i = 1; i <= n && i / n < s.uMax; i++) { const p = airAt(s, i / n); if (world.net(p.x, p.y)) { s.uMax = (i - 1) / n; s.tree = true; s.net = true; break; } }
  }
  const L = airAt(s, s.uMax);
  s.land = { x: L.x, y: L.y }; s.landH = s.tree ? L.h : 0;
  s.airT = s.T * tauAt(s.uMax);
  s.landLie = world.lie(L.x, L.y);
  s.rollYds = s.carry * s.roll * (s.tree ? 0.1 : ROLL_MUL[s.landLie] ?? 1);
  s.brk = null; s.kick = null; s.pathHit = false; s.cartHit = false; s.hard = false;
  const playable = !s.tree && s.landLie !== 'water' && s.landLie !== 'ob';
  // 0.17: off a golf cart it kicks away sideways and dies; off the cart path it leaps and runs a long way
  if (playable && world.cartAt && world.cartAt(L.x, L.y, s.airT)) {
    const a = Math.random() * 6.283, k = 4 + Math.random() * 7;
    s.cartHit = true; s.kick = { x: Math.sin(a) * k, y: Math.cos(a) * k }; s.rollYds = 0.5; s.bounce = 0.35;
  } else if (playable && world.path && world.path(L.x, L.y)) {
    // 0.21: concrete: it rebounds high (about half the height it came down from), skips on in a run of
    // shrinking hops, gets a kick off the crown of the path, and runs a long way
    s.pathHit = true; s.hard = true; s.rollYds = Math.max(s.rollYds * 2.6, s.carry * 0.25 + 8);
    s.rollMs = Math.max(s.rollMs, 2400); const hsh = Math.abs(Math.sin(L.x * 12.9898 + L.y * 78.233) * 43758.5453) % 1, ka = hsh - 0.5, kk = 2 + 4 * ((hsh * 7.31) % 1);
    s.kick = { x: Math.cos(s.dir) * Math.sign(ka) * kk, y: -Math.sin(s.dir) * Math.sign(ka) * kk };   // (from where it lands, so the aim line agrees)
  }
  // then it runs out over whatever it crosses, slowing much faster through rough than over a green
  if (playable && !s.cartHit && s.rollYds > 0.5) {
    const d = rollDir(s), soft = s.style && (s.style.k === 'chip' || s.style.k === 'pitch' || s.style.k === 'punch');
    let budget = s.rollYds, w = 0;
    for (let i = 0; i < 800 && budget > 0; i++) {
      const x = L.x + Math.sin(d) * w, y = L.y + Math.cos(d) * w, l = world.lie(x, y);
      const m = l === 'green' ? (soft ? 1.15 : RUN_MUL.green) : world.path && world.path(x, y) ? 1.8 : RUN_MUL[l] ?? 1;
      w += 0.5; budget -= 0.5 / m;
    }
    s.rollYds = w;
  }
  // running out over a green, the slope pulls it downhill like a putt: the pull of the slopes it crosses,
  // over the time it spends rolling (in the putting physics' own units)
  if (world.grad && s.rollYds > 0.5) {
    let gx = 0, gy = 0, n = 0;
    for (let i = 0; i <= 8; i++) { const p = rollAt(s, i / 8); if (world.lie(p.x, p.y) === 'green') { const g = world.grad(p.x, p.y); gx += g.x; gy += g.y; n++; } }
    // (a ball slowing to a stop spends longest where it breaks most, so the full pull, not half)
    if (n) { const t = s.rollMs / 1000 * PUTT.SIM, f = n / 9 * PUTT.GRAV * t * t; s.brk = { x: -gx / n * f, y: -gy / n * f }; }
  }
  s.endK = 1; s.holed = false;
  // holing from off the green is rare, like the real thing: it has to land right in the cup, or be trickling
  // slowly (late in the roll) when it crosses it
  if (world.pin && s.canHole !== false && Math.hypot(L.x - world.pin.x, L.y - world.pin.y) < 0.09) { s.holed = true; s.endK = 0; }
  else if (s.landLie === 'water' || s.landLie === 'ob') s.endK = 0;
  else for (let i = 1; i <= 80; i++) {
    const k = i / 80, p = rollAt(s, k), l = world.lie(p.x, p.y);
    if (world.pin && k > 0.7 && s.canHole !== false && Math.hypot(p.x - world.pin.x, p.y - world.pin.y) < 0.16) { s.holed = true; s.endK = k; break; }
    if (world.net && world.net(p.x, p.y)) { s.endK = (i - 1) / 80; break; }
    if (l === 'water' || l === 'ob' || (l === 'bunker' && s.landLie !== 'bunker')) { s.endK = k; break; }
  }
  let r = rollAt(s, s.endK);
  // not allowed to drop: if it would stop on the hole, it curls just past the edge instead
  if (s.canHole === false && world.pin && s.endK > 0) {
    const dx = r.x - world.pin.x, dy = r.y - world.pin.y, dd = Math.hypot(dx, dy), want = 0.75;
    if (dd < want) {
      const ux = dd > 1e-3 ? dx / dd : 1, uy = dd > 1e-3 ? dy / dd : 0, k2 = s.endK * s.endK;
      s.brk = s.brk || { x: 0, y: 0 }; s.brk.x += ux * (want - dd) / k2; s.brk.y += uy * (want - dd) / k2;
      r = rollAt(s, s.endK);
    }
  }
  s.rest = { x: r.x, y: r.y };
  s.restLie = s.holed ? 'cup' : world.lie(r.x, r.y);
  // 0.17: a snap hook or a big slice off a full swing that leaves its own hole is out of bounds (the stakes
  // between holes), not a free shot from the next fairway
  const big = s.snap || ((s.look === LOOKS.HOOK || s.look === LOOKS.SLICE) && Math.abs(s.deg) >= 24);
  if (big && !s.holed && world.own && s.restLie !== 'water' && !world.own(r.x, r.y)) { s.restLie = 'ob'; s.stakes = true; }
}
function ballNow(s, now) {
  const t = now - s.t0;
  if (t < s.airT) return airAt(s, uAt(t / s.T));
  return rollAt(s, Math.min(s.endK, (t - s.airT) / s.rollMs));
}
const shotDone = (s, now) => now - s.t0 >= s.airT + s.endK * s.rollMs;
