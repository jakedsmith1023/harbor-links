'use strict';
// Range and round: whose turn it is, where the ball is, and drawing the isometric full-swing view.

const LIE_NAME = { tee: 'TEE', fairway: 'FAIRWAY', rough: 'ROUGH', bunker: 'BUNKER', fringe: 'FRINGE', green: 'GREEN', water: 'WATER', ob: 'OUT OF BOUNDS' };
// How each kind of club comes out of each lie. lo..hi is the share of its normal distance (random within),
// apex scales the height, spray how far off line it can go. Rough and sand lies also vary: [sitting up, buried],
// blended by how the ball sits (lie quality 0..1). A driver out of sand barely gets off the ground; long
// clubs out of the rough come out low and short, and a buried lie is a struggle with anything but a wedge.
const CLUB_CLASS = ['driver', 'wood', 'wood', 'hybrid', 'long', 'long', 'mid', 'mid', 'mid', 'wedge', 'wedge', 'wedge', 'wedge'];
const LP = (lo, hi, apex, spray) => ({ lo, hi, apex, spray });
const LIE_PLAY = {
  tee: {},
  green: {},
  fairway: { driver: [LP(0.85, 0.95, 0.7, 1.25)] },
  fringe: { driver: [LP(0.8, 0.9, 0.65, 1.3)], wood: [LP(0.92, 0.98, 0.9, 1.1)], other: [LP(0.95, 1, 1, 1)] },
  rough: {                               // (a driver can't be hit at all from a heavy lie: see noDriver)
    driver: [LP(0.66, 0.78, 0.5, 1.5), LP(0.4, 0.5, 0.3, 2)],
    wood: [LP(0.84, 0.93, 0.72, 1.22), LP(0.62, 0.74, 0.5, 1.45)],
    hybrid: [LP(0.89, 0.96, 0.85, 1.12), LP(0.72, 0.83, 0.65, 1.3)],
    long: [LP(0.87, 0.95, 0.82, 1.15), LP(0.68, 0.8, 0.62, 1.35)],
    mid: [LP(0.91, 0.97, 0.9, 1.1), LP(0.76, 0.86, 0.75, 1.22)],
    wedge: [LP(0.92, 0.98, 0.95, 1.06), LP(0.8, 0.9, 0.9, 1.15)] },
  bunker: {
    driver: [LP(0.06, 0.14, 0.05, 1.5), LP(0.03, 0.08, 0.03, 1.8)],
    wood: [LP(0.3, 0.45, 0.25, 1.6), LP(0.1, 0.2, 0.1, 2)],
    hybrid: [LP(0.5, 0.65, 0.5, 1.4), LP(0.25, 0.4, 0.3, 1.7)],
    long: [LP(0.45, 0.6, 0.55, 1.4), LP(0.2, 0.35, 0.35, 1.8)],
    mid: [LP(0.6, 0.75, 0.75, 1.25), LP(0.35, 0.5, 0.55, 1.5)],
    wedge: [LP(0.65, 0.8, 1, 1.15), LP(0.45, 0.6, 1.1, 1.3)] },
};
// how the ball sits where it stopped: the same spot always sits the same way
// out in the long native grass past the cut rough, it always sits down
function lieSevAt(lie, p) {
  if (lie !== 'rough' && lie !== 'bunker') return 0;
  const h = Math.abs(Math.sin(p.x * 12.9898 + p.y * 78.233) * 43758.5453) % 1;
  return lie === 'rough' && game.def && !inCutRough(game.def, p.x, p.y) ? 0.72 + 0.28 * h : h;
}
function lieMod(lie, ci, sev = game.lieSev || 0) {
  const t = LIE_PLAY[lie] || LIE_PLAY.fairway, pair = t[CLUB_CLASS[ci]] || t.other;
  if (!pair) return gearLie(LP(1, 1, 1, 1), ci, lie);
  const [a, b] = pair, z = b ? sev : 0, B = b || a;
  return gearLie(LP(lerp(a.lo, B.lo, z), lerp(a.hi, B.hi, z), lerp(a.apex, B.apex, z), lerp(a.spray, B.spray, z)), ci, lie);   // then the Pro Shop club in that slot
}
const lieTag = (lie, sev) => lie === 'rough' ? (sev < 0.33 ? 'SITTING UP' : sev > 0.7 ? 'SITTING DOWN' : '') : lie === 'bunker' ? (sev < 0.33 ? 'CLEAN LIE' : sev > 0.7 ? 'PLUGGED' : '') : '';
const liePct = m => Math.round(m.lo * 100) === Math.round(m.hi * 100) ? `${Math.round(m.lo * 100)}%` : `${Math.round(m.lo * 100)}–${Math.round(m.hi * 100)}%`;
// a driver needs the ball sitting up: not from a heavy rough lie, never from sand
// 0.20: driver off the tee only, until you've unlocked hitting it off the fairway (never from the rough or sand)
const noDriver = () => game.lie !== 'tee' && (!hasUnlock('fwdriver') || game.lie === 'bunker' || game.lie === 'rough');
const AIM_STEP = Math.PI / 180, AIM_MAX = Math.PI / 3;
const quick = () => settings.pace === 'quick';      // 0.26: the pace of play (Settings)
const AWAIT_MS = 800, LOCK_MS = 1100;     // pauses that keep a stray press from costing a shot
const TAP_MS = 180;                       // a press shorter than this is a tap, not a swing: nothing happens
const DOUBLE_MS = 450;                    // two presses this close on their turn skip a computer player's whole shot

const game = { practice: false, mode: 'range', def: RANGE, holeIdx: 0, scores: [], strokes: 0, ball: { x: 0, y: 0 }, heading: 0, club: 0, lie: 'tee', lieSev: 0,
  view: 'full', waiting: false, nextAt: 0, then: null, history: [], awaitNext: false, shotIdx: 0 };
const camT = { bx: 0, by: 0, heading: 0, S: 1.7 };     // where the camera is easing to

function later(now, ms, f) { game.waiting = true; game.nextAt = now + ms; game.then = f; }

function startRange() {
  Object.assign(game, { mode: 'range', def: RANGE, view: 'full', history: [], strokes: 0, waiting: false, awaitNext: false, lie: 'tee', lieSev: 0, heading: 0 });
  newWind(true); weather = WEATHER.fair; resetNpcs(performance.now()); insightClear(); fpBig = false;
  game.ball = Object.assign({}, RANGE.tee);
  sw.aim = 0; sw.shot = null; swCancel();
  setClub(0, true); setShot(0, true); setShape(0, true); setBallPos(0); aimCamera(true);     // a new session starts from a full, straight driver
  Sound.play('range');
}
// a round on a course; in career mode game.career holds the event and its field
// players: who's in the round, in playing order. The first is you (your profile's coins, awards and
// records); others are friends on the same device or computer opponents ({cpu: {skill}}). Each player
// plays the whole hole, then the next tees off.
// range: [first hole, how many] for a shorter round (career events play part of a course)
// the tee set for a quick round: the one that suits how far you hit your driver
function autoTee() { const d = clubCarry(0); return d < 240 ? 0 : d < 256 ? 1 : d < 270 ? 2 : 3; }
/* 0.26: the tees go by how you play, not only how old you are: finish six holes or more at par or better (or win the
   event) and you move back a set. The career plays whichever is further back, your year's tees or these. */
const myTee = () => clamp(Math.max((profile.career && profile.career.yrNow) || 0, profile.tee || 0), 0, 3);
function teeEarned(holes, toParV, won) {
  if (holes < 6 || (toParV > 0 && !won) || game.teeSet >= 3 || game.teeSet < myTee()) return null;
  profile.tee = game.teeSet + 1; writeSave();
  return TEE_SETS[profile.tee].n;
}
function startRound(courseKey = 'meadow', players, range) {
  const c = readyCourse(COURSES[courseKey] || COURSES.harbor), [h0, hn] = range || [0, c.holes.length];
  players = (players || [{ name: playerName(), look: playerLook(), me: true }]).map(p => Object.assign({}, p, { scores: [] }));
  // holes is a copy: a halved match adds sudden-death holes to the end of it
  const ts = game.teeSet = game.teeSetNext != null ? game.teeSetNext : autoTee(); game.teeSetNext = null;
  game.roundSeed = Math.random() * 35 | 0;             // which holes the marshal and the cart girl turn up on
  Object.assign(game, { mode: 'round', course: c, holes: c.holes.slice(h0, h0 + hn).map(h => teeView(h, ts)), holeBase: h0, regHoles: hn, roundTempo: 0, players, turn: 0, scores: players[0].scores, teeOrder: null });
  newWind(false, true);                 // the day's wind for the whole round
  wind.base *= c.wind;
  if (c.wind === 0) weather = WEATHER.fair; else newWeather();       // and the day's weather
  Sound.play('course');
  startHole(0);
}
function startHole(i) {
  const d = game.holes[i], prev = game.def;
  Object.assign(game, { holeIdx: i, def: d, shotLog: [] });
  newWind(false);
  if (game.course.wind === 0) wind.mph = 0;          // the practice green is still (startRound already scales the rest)
  if (game.windSeed != null) { seededWind(game.windSeed + i * 101, game.course.wind); if (i === 0) newWeather(rng(game.windSeed * 7 + 3)); }   // Hole of the Day, Head to Head: the same wind for everyone
  // the honor: lowest score on the last hole tees off first; a tie keeps the order it had
  const order = game.teeOrder || game.players.map((p, k) => k);
  game.teeOrder = i === 0 ? game.players.map((p, k) => k) : order.slice().sort((a, b) => (game.players[a].scores[i - 1] ?? 99) - (game.players[b].scores[i - 1] ?? 99));
  game.players.forEach(p => Object.assign(p, { ball: Object.assign({}, d.tee), strokes: 0, done: false, teed: false, hist: [] }));
  game.turn = game.teeOrder[0];
  startTurn(game.turn);
  const sd = i >= game.regHoles;
  hideWord();
  if (game.course.key === 'practice') holeCard('Practice Green', 'CHIP  ·  PITCH  ·  PUTT', '');
  else if (typeof tut !== 'undefined' && tut.on) fb.hc = null;                  // 0.23: the lesson's tee has no card
  else { const ts = d.tees ? TEE_SETS[game.teeSet] : null;
    holeCard(sd ? 'Sudden Death' : `Hole ${holeNum(i)}`, '', game.players.length > 1 ? `${activeP().name} has the honor` : '',
      { course: game.course.name, name: d.name, blurb: holeBlurb(d), par: d.par, yards: d.yards, tees: ts ? ts.n : '', teeCol: ts ? ts.c : null }); }
  if (game.holes[i + 1]) setTimeout(() => { if (game.def === d) turfFor(game.holes[i + 1]); }, 1500);     // ready the next hole
}
// a player steps up to their ball (on the tee, or wherever they lie)
function startTurn(k) {
  loadTurn(k);
  Object.assign(game, { view: 'full', waiting: false, awaitNext: false, cpuAt: 0, drop: null, cpuSw: null });
  insightClear(); fpBig = false; Object.assign(pt, { state: 'aim', trail: [], ghost: null });
  sw.shot = null; swCancel();
  const l = lieAt(game.def, game.ball.x, game.ball.y);
  if (game.mode === 'round' && (l === 'green' || l === 'fringe') && activeP().teed) enterPutt(); else setupShot(true);
  syncControls();
}
/* Everyone plays the same hole, the way golf is played: the honor tees off first, then whoever is
   farthest from the hole plays next. Each player's ball and strokes wait on their player while others play. */
function stashTurn() { if (!game.players) return; Object.assign(activeP(), { ball: Object.assign({}, game.ball), strokes: game.strokes, hist: game.history }); }
function loadTurn(k) { game.turn = k; const P = activeP(); game.ball = Object.assign({}, P.ball || game.def.tee); game.strokes = P.strokes || 0; game.history = P.hist || []; }
const awayYds = p => Math.hypot(p.ball.x - game.def.pin.x, p.ball.y - game.def.pin.y);
function whoNext() {
  const live = game.teeOrder.filter(k => !game.players[k].done);
  if (!live.length) return -1;
  const tee = live.find(k => !game.players[k].teed);
  if (tee != null) return tee;
  return live.reduce((a, b) => awayYds(game.players[b]) > awayYds(game.players[a]) + 0.01 ? b : a);
}
// hand the hole to the next player: say whose shot it is
function switchTo(k, now) {
  startTurn(k);
  const P = activeP(), far = game.view === 'putt' ? `${Math.max(1, Math.round(awayYds(P) * 3))} FT` : `${Math.round(awayYds(P))} YDS`;
  shotNote(`${P.name.split(' ')[0]} to play`);
  setSub(P.cpu ? `${far} · WATCH, OR SKIP THEIR SHOT` : `${P.teed ? 'AWAY' : 'ON THE TEE'} · ${far}${game.players.some(p => p.me) && !P.me ? ' · PASS THE DEVICE' : ''}`);
  game.lockUntil = now + 900;
}
// the hole's number on the course (a career event can start partway round)
const holeNum = i => ((game.holeBase || 0) + i) % (game.course ? game.course.holes.length : 18) + 1;
const activeP = () => (game.players && game.players[game.turn]) || { me: true, name: 'You' };
const isMe = () => game.mode !== 'round' || !!activeP().me;      // your profile's awards and coins
const cpuTurn = () => game.mode === 'round' && !!activeP().cpu;
function setupShot(snap, club) {
  const d = game.def;
  game.lie = lieAt(d, game.ball.x, game.ball.y);
  game.lieSev = lieSevAt(game.lie, game.ball);
  if (d.pin) game.heading = Math.atan2(d.pin.x - game.ball.x, d.pin.y - game.ball.y);
  sw.aim = 0; sw.shot = null; swCancel();
  setShape(0, true); setBallPos(0);                    // every shot starts straight, ball in the middle of the stance
  game.view = 'full';
  // a close look at how it sits, only when the lie matters: rough and sand (the panel always shows it anyway)
  if (game.mode === 'round' && activeP().teed && (game.lie === 'rough' || game.lie === 'bunker')) game.lieShow = { t0: performance.now(), lie: game.lie, sev: game.lieSev };
  if (club !== undefined) setClub(club, true); else if (game.mode === 'round') setClub(autoClub(), true);
  // near the green, set up for a chip with a short iron or wedge
  if (game.mode === 'round' && club === undefined && game.lie !== 'green' && distToPin() < 40) { setShot(3, true); setClub(chipClub(), true); }
  else if (club === undefined) setShot(0, true);
  syncControls();
  aimCamera(snap);
  game.lockUntil = performance.now() + LOCK_MS;      // a beat to settle before the next swing can start
}
const distToPin = () => game.def.pin ? Math.hypot(game.def.pin.x - game.ball.x, game.def.pin.y - game.ball.y) : 0;
// 0.23: the chip club: try a full (100%) chip with each club from here, on this ground, and take the one that
// finishes nearest the hole (coming up a little short beats running off the back of the green)
function chipClub() {
  const d = distToPin(), si = SHOTS.findIndex(x => x.k === 'chip'), dir = game.heading;
  let best = null;
  for (let ci = 4; ci < PUTTER; ci++) {
    if (!inBag(ci)) continue;
    const m = lieMod(game.lie, ci), mid = (m.lo + m.hi) / 2;
    const s = makeShot(ci, { power: 1, swing: 0, shapeOff: 0 }, [...Array(SHOTS[si].beats)].map(() => ({ off: 0 })), Object.assign({}, m, { lo: mid, hi: mid }), game.ball, dir, SHOTS[si]);
    s.deg = 0; simulate(s, worldFns());
    const r = s.rest || s.land, tot = Math.hypot(r.x - game.ball.x, r.y - game.ball.y), err = tot > d ? (tot - d) * 1.8 : d - tot;
    if (!best || err < best.err) best = { ci, err };
  }
  return best ? best.ci : bagNear(9);
}
// the shortest club that still gets there
function setShot(i, force) {
  if (!force && !canSetUp()) return;
  const n = SHOTS.length;
  for (let k = 0; k < n; k++) { const j = ((i + k) % n + n) % n; if (shotOk(j, game.club)) { i = j; break; } }
  game.shotIdx = i; snapShape();
  $('shotName').textContent = SHOTS[i].n;
  [...$('shotMenu').children].forEach((b, j) => { b.classList.toggle('on', j === i); b.disabled = !shotOk(j, game.club); });
  aimCamera(false);
}
function autoClub() {
  const d = distToPin();
  if (game.lie === 'bunker' && d < 110) return bagNear(11);
  let best = 0;
  CLUBS.forEach((c, i) => { const m = lieMod(game.lie, i); if (!c.putter && inBag(i) && !(i === 0 && noDriver()) && clubCarry(i) * (m.lo + m.hi) / 2 >= d * 0.97) best = i; });
  return inBag(best) ? best : bagNear(best);
}
// zoom so the shot you're about to hit fills the view
function aimCamera(snap) {
  const reach = CLUBS[game.club].carry * SHOTS[game.shotIdx].carry * 1.12, span = game.def.pin ? Math.min(distToPin() + 25, reach) : reach;
  Object.assign(camT, { bx: game.ball.x, by: game.ball.y, heading: game.heading, S: clamp(560 / (span + 70), 1.45, 4.2) });
  if (snap) Object.assign(cam, camT);
}
const canSetUp = () => game.view === 'full' && !game.waiting && !game.awaitNext && (sw.state === 'aim' || sw.state === 'practice');
const canPick = () => canSetUp() || (game.view === 'putt' && pt.state === 'aim' && !game.waiting && !game.awaitNext);
// the putter is in the bag on the course: pick it anywhere to putt, pick a club on the green to chip
function setClub(i, force, keepTgt) {
  if (!force && !canPick()) return;
  if (!keepTgt) game.tgt = null;                   // a new club starts at its full distance
  const n = game.mode === 'range' ? PUTTER : CLUBS.length, dir = i < game.club ? -1 : 1;
  i = (i + n) % n;
  for (let k = 0; k < n && !inBag(i); k++) i = ((i + dir) % n + n) % n;      // skip the clubs not in your bag yet
  if (i === 0 && noDriver() && game.view !== 'putt') { if (!force) toast(game.lie === 'bunker' ? 'No driver from the sand' : game.lie === 'rough' ? 'No driver from the rough' : 'Driver off the fairway is a skill to unlock', { small: true }); i = bagStep(0, 1); }
  game.club = i;
  $('clubName').textContent = CLUBS[i].n;
  $('clubCarry').textContent = CLUBS[i].putter ? '' : stockYds(i) + ' yds';
  [...$('clubMenu').children].forEach((b, j) => { b.classList.toggle('on', j === i); b.disabled = j === 0 && noDriver(); b.hidden = !inBag(j) || (j === PUTTER && game.mode === 'range'); });
  if (!shotOk(game.shotIdx, i)) setShot(0, true);
  snapShape();
  if ($('shotMenu').children.length) [...$('shotMenu').children].forEach((b, j) => { b.disabled = !shotOk(j, i); });
  if (force) { if (!CLUBS[i].putter && !keepTgt) aimCamera(false); return; }
  if (CLUBS[i].putter && game.view === 'full') enterPutt();
  else if (!CLUBS[i].putter && game.view === 'putt') setupShot(true, i);
  else aimCamera(false);
}

// the next club in your bag from ci, going longer (-1) or shorter (1); ci itself if there's none
function bagStep(ci, dir) { for (let j = ci + dir; j >= 0 && j < PUTTER; j += dir) if (inBag(j)) return j; return ci; }
// the club in your bag closest to ci (a shorter one first)
function bagNear(ci) { if (inBag(ci)) return ci; for (let k = 1; k < PUTTER; k++) { if (ci + k < PUTTER && inBag(ci + k)) return ci + k; if (ci - k >= 0 && inBag(ci - k)) return ci - k; } return ci; }

// the shot shape: -1 full draw .. 1 full fade, snapped so the curve it dials in is a whole number of
// 5° steps with this club and shot type (sw.shapeSteps remembers how many, so a club change keeps it)
const SHAPE_DEG_STEP = 5;
const shapeK = () => game.club === PUTTER ? 0 : Math.abs(shapeDegFor(1, game.club, SHOTS[game.shotIdx]));
function setShape(v, quiet) {
  if (!canSetUp() && !quiet) return;
  if (!hasUnlock('shape')) { if (!quiet) toast('SHAPING UNLOCKS IN THE LESSON, OR AT LEVEL 2'); v = 0; }
  const K = shapeK();
  sw.shapeSteps = K ? Math.round(v * K / SHAPE_DEG_STEP) : 0;
  snapShape();
  if (!quiet) aimCamera(false);
}
// fit the remembered number of 5° steps to the club in hand (fewer fit on a short club), and set the beats
function snapShape() {
  const K = hasUnlock('shape') ? shapeK() : 0, max = Math.floor(Math.min(K, shapeCap()) / SHAPE_DEG_STEP + 1e-6);     // the Shaping skill sets how far
  sw.shapeSteps = clamp(sw.shapeSteps || 0, -max, max);
  sw.shape = K ? clamp(sw.shapeSteps * SHAPE_DEG_STEP / K, -1, 1) : 0;
}

// where the ball sits in your stance (unlocked in Skills): -1 back (lower), 0 middle, 1 forward (higher)
const BALL_POS = ['Back', 'Middle', 'Forward'];
function setBallPos(v, loud) {
  if (loud && !canSetUp()) return;
  if (!hasUnlock('ballpos')) { if (loud) toast('BALL POSITION UNLOCKS AT LEVEL 4'); v = 0; }
  game.ballPos = clamp(v, -1, 1);
  const b = $('ballName'); if (b) b.textContent = BALL_POS[game.ballPos + 1];
  const btn = $('ballBtn'); if (btn) btn.hidden = !hasUnlock('ballpos');
  if (loud) { toast(game.ballPos > 0 ? 'BALL FORWARD · HIGHER, LANDS SOFT' : game.ballPos < 0 ? 'BALL BACK · LOWER, RUNS OUT' : 'BALL IN THE MIDDLE'); aimCamera(false); }
}
const cycleBallPos = () => setBallPos(game.ballPos >= 1 ? -1 : (game.ballPos || 0) + 1, true);

/* ---------- input ---------- */
function gameKeyDown(e, now) {
  const k = e.key.toLowerCase();
  if (holeCardWaiting()) { if (k.startsWith('arrow') || e.key === 'Enter' || e.key === ' ') e.preventDefault(); if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) holeCardClose(now); return; }
  if (summaryWaiting()) { if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) { e.preventDefault(); summaryContinue(now); } return; }
  if (cpuTurn()) {                                                    // their shot: watch, Skip, or press Enter twice to jump to where it ends up
    if (k.startsWith('arrow') || e.key === 'Enter') e.preventDefault();
    if (e.key === 'Enter' && !e.repeat) { if (now - (game.lastEnter || 0) < DOUBLE_MS) { game.lastEnter = 0; skipShot(now); } else game.lastEnter = now; }
    return;
  }
  // between shots: a short pause after the ball stops before Enter moves on, so a press meant for the
  // last shot can't skip ahead (or start the next swing by accident)
  if (k === 'm' && !e.repeat && canMulligan()) { useMulligan(); return; }
  if (k === 'r' && !e.repeat && dropWaiting()) { replayShot(now); return; }
  if (k === 'c' && !e.repeat && (sw.state === 'back' || pt.state === 'back')) { if (sw.state === 'back') swCancel(); else { pt.state = 'aim'; Sound.clearClicks(); } game.lockUntil = now + 250; Sound.ui(); return; }
  if (e.key === 'Enter' && game.awaitNext) { e.preventDefault(); if (!e.repeat && game.awaitSeen && now - game.awaitSeen > (quick() ? 250 : AWAIT_MS)) nextShot(now); return; }
  if (k === 'i' && !e.repeat && ins.card) { ins.open = !ins.open; return; }
  if (k === 'p' && !e.repeat) { if (canPick() || sw.state === 'practice') setPractice(!game.practice); return; }
  if (game.view === 'putt') return puttKeyDown(e, now);
  if (k === 'v' && !e.repeat) { fpBig = !fpBig; return; }
  if (k === 'q' && !e.repeat) { setShot(game.shotIdx + 1); return; }
  if (k === 'b' && !e.repeat) { cycleBallPos(); return; }
  if ((k === 'z' || k === 'x') && !e.repeat) { if (canSetUp() && !hasUnlock('shape')) { toast('SHAPING UNLOCKS IN THE LESSON, OR AT LEVEL 2'); return; } if (canSetUp()) { sw.shapeSteps = (sw.shapeSteps || 0) + (k === 'z' ? -1 : 1); snapShape(); aimCamera(false); } return; }
  if (canSetUp()) {
    if (k === 'arrowleft' || k === 'a') sw.aim = clamp(sw.aim - AIM_STEP, -AIM_MAX, AIM_MAX);
    if (k === 'arrowright' || k === 'd') sw.aim = clamp(sw.aim + AIM_STEP, -AIM_MAX, AIM_MAX);
    if (e.shiftKey && distOn() && (k === 'arrowup' || k === 'arrowdown')) distNudge(k === 'arrowup' ? 2 : -2);      // Shift: the distance, 2 yards at a time
    else {
      if (!e.repeat && (k === 'arrowup' || k === 'w')) setClub(game.club - 1);
      if (!e.repeat && (k === 'arrowdown' || k === 's')) setClub(game.club + 1);
    }
  }
  if (k.startsWith('arrow')) e.preventDefault();
  if (e.key !== 'Enter') return;
  e.preventDefault();
  if (e.repeat) return;
  // after a practice swing, Enter resets you over the ball; the next Enter starts a swing
  if (sw.state === 'practice' && !game.waiting && !game.awaitNext) { sw.state = 'aim'; sw.ghost = null; sw.taps = []; game.lockUntil = now + 250; toast('READY'); return; }
  if (canSetUp() && now >= (game.lockUntil || 0)) { closeMenu(); swStart(now, SHOTS[game.shotIdx].beats); }
  else if (sw.state === 'down' && !sw.hold && now > sw.release - 120 && swTap(now, false)) strike(now);
}
function gameKeyUp(e, now) {
  if (game.view === 'putt') return puttKeyUp(e, now);
  if (e.key === 'Enter' && sw.state === 'back') {
    if (now - sw.holdStart < TAP_MS) { swCancel(); game.lockUntil = now + 200; return; }    // just a tap: no swing
    swRelease(now);
  }
}
function gameInterrupt() {               // window lost focus, or the menu opened mid-swing
  if (sw.state === 'back' || sw.state === 'down') swCancel();
  if (pt.state === 'back' || pt.state === 'thru') { pt.state = 'aim'; Sound.clearClicks(); }
  pt.turn = 0;
}
const ballMoving = () => sw.state === 'flight' || pt.state === 'roll' || pt.state === 'lip';
const gameBusy = () => game.waiting || sw.state === 'flight' || pt.state === 'roll' || pt.state === 'lip';
// click (or tap) the course to aim there
const inInset = (x, y) => x >= FP_INSET.x && x < FP_INSET.x + FP_INSET.w && y > FP_INSET.y;
function gameClick(x, y) {
  if (game.view === 'putt') return puttClick(x, y);
  if (insightClick(x, y)) return;
  if (canSetUp() && !fpBig && onArc(x, y)) { HUD.shapeDrag = { x, v: sw.shape }; return; }    // grab the arc to shape it
  if (onDistHandle(x, y)) { HUD.distDrag = true; return; }                                      // grab the landing spot to set the distance
  // tap the golfer's view to make it full screen, and tap again to come back
  if (fpBig) { if (canSetUp()) fpBig = false; return; }
  if (canSetUp() && inInset(x, y)) { fpBig = true; return; }
  gameAim(x, y);
}
// drag on the course (or tap it) to aim there
function gameAim(x, y) {
  if (HUD.shapeDrag) return shapeDragTo(x);
  if (HUD.distDrag) return distDragTo(x, y);
  if (game.view === 'putt') return puttClick(x, y);
  if (!canSetUp() || fpBig || inHud(x, y) || inInset(x, y)) return;
  const w = isoInv(x, y);
  sw.aim = clamp(angDiff(game.heading, Math.atan2(w.x - game.ball.x, w.y - game.ball.y)), -AIM_MAX, AIM_MAX);
}
// the Skip button: finish the ball's flight or roll at once and go straight to the next shot (which then
// waits LOCK_MS before a swing can start)
function skipShot(now) {
  if (cpuTurn() && !game.waiting) {                                  // their shot, taken now and fast-forwarded
    if (game.awaitNext) return nextShot(now);
    if (game.view === 'putt') { if (pt.state === 'aim') cpuPutt(now); if (pt.state === 'cpu') cpuPuttGo(); }
    else if (canSetUp()) { if (!game.cpuSw) cpuSwing(now); cpuSwingGo(now); }
  }
  if (game.view === 'putt') {
    if (pt.state === 'roll') {
      let r = null;
      for (let i = 0; i < 240 * 90 && !r; i++) { r = puttStep(1 / 240); if (i % 8 === 0) pt.trail.push(Object.assign({}, pt.pos)); }
      if (r === 'lip') { startLip(now); pt.lip.t0 = now - PUTT.LIP_MS; } else onPuttRest(now, r || 'stop');
    } else if (pt.state === 'lip') pt.lip.t0 = now - PUTT.LIP_MS;
  } else if (sw.state === 'flight' && sw.shot) sw.shot.t0 -= 1e6;
  game.skip = true;
}
const canSkip = () => !overlay && (sw.state === 'flight' || game.awaitNext || game.waiting || pt.state === 'roll' || pt.state === 'lip' || (cpuTurn() && game.view !== 'done'));
// 0.26: in the water you choose: drop beside it, or hit it again from the same spot. One penalty stroke either way
const dropWaiting = () => !!(game.drop && game.awaitNext && isMe());
function replayShot(now) { game.drop = null; Sound.ui(); nextShot(now); }
/* where you may drop: the last dry ground the ball crossed before it went in, then straight back from the hole until
   there's a fair spot (not water, sand or a tree trunk). Only worth offering if it's nearer than where you hit from. */
function dropSpot(s) {
  const d = game.def, pin = d.pin; if (!pin) return null;
  const P = []; for (let i = 0; i <= 160; i++) P.push(airAt(s, s.uMax * i / 160));
  for (let i = 1; i <= 30; i++) P.push({ x: lerp(s.land.x, s.rest.x, i / 30), y: lerp(s.land.y, s.rest.y, i / 30) });
  let i = P.length - 1; const wet = p => { const l = lieAt(d, p.x, p.y); return l === 'water' || l === 'ob'; };
  while (i > 0 && wet(P[i])) i--;
  const q = P[i], L = Math.hypot(q.x - pin.x, q.y - pin.y) || 1, ux = (q.x - pin.x) / L, uy = (q.y - pin.y) / L, trees = (d.trees || []).concat(d.forest || []);
  for (let k = 2; k <= 60; k += 1.5) {
    const p = { x: q.x + ux * k, y: q.y + uy * k }, l = lieAt(d, p.x, p.y);
    if (l === 'bunker' || wet(p) || [[1.5, 0], [-1.5, 0], [0, 1.5], [0, -1.5]].some(([a, b]) => wet({ x: p.x + a, y: p.y + b })) || trees.some(t => Math.hypot(t.x - p.x, t.y - p.y) < 1.6)) continue;
    return Math.hypot(s.start.x - pin.x, s.start.y - pin.y) - Math.hypot(p.x - pin.x, p.y - pin.y) >= 15 ? p : null;
  }
  return null;
}
function nextShot(now) {
  if (game.challenge && game.challenge.next) return game.challenge.next(now);
  if (game.drop) { game.ball = Object.assign({}, game.drop); game.drop = null; toast('Dropped by the water', { small: true }); }
  game.awaitNext = false; insightClear();
  if (game.mode === 'round' && game.players.length > 1) {
    stashTurn();
    const k = whoNext();
    if (k >= 0 && k !== game.turn) return switchTo(k, now);
  }
  if (game.view === 'putt') return puttNext(now);
  if (game.mode === 'range') { sw.shot = null; sw.state = 'aim'; return; }     // the range keeps your club, shot and shape ball after ball
  const l = lieAt(game.def, game.ball.x, game.ball.y);
  if (l === 'green' || l === 'fringe') enterPutt(); else setupShot(false);
}

/* ---------- shots ---------- */
function worldFns() { const d = game.def, t0 = performance.now(); return { lie: (x, y) => lieAt(d, x, y), trees: (d.trees || []).concat(d.forest || []), pin: d.pin, net: d.net, grad: d.pin && d.slope ? (x, y) => greenGrad(d, x, y) : null,
  path: d.paths ? (x, y) => onPath(d, x, y) : null, own: game.mode === 'round' && d.bounds && d.par > 2 ? (x, y) => x > d.bounds.x0 && x < d.bounds.x1 && y > d.bounds.y0 && y < d.bounds.y1 : null, cartAt: d.carts || d.ownPath ? (x, y, t) => cartsAt(d, t0 + t).some(c => Math.hypot(c.x - x, c.y - y) < 1.25 * FIG_K) : null }; }
/* 0.17: other golfers on the practice green, away from you: two chipping from the sides, two putting.
   Each hits a ball toward the hole every few seconds, then walks it back (well, the ball just reappears). */
const GREEN_NPCS = [
  { x: 31, y: 21, to: { x: 9, y: 28 }, chip: true, seed: 3, ph: 0 }, { x: -27, y: 18, to: { x: -4, y: 30 }, chip: true, seed: 8, ph: 2.6 },
  { x: -10, y: 37, to: { x: 1, y: 31 }, seed: 12, ph: 1.3 }, { x: 14, y: 38, to: { x: 4, y: 31 }, seed: 17, ph: 4.1 },
];
function greenNpcs(items, now) {
  const t = now / 1000;
  GREEN_NPCS.forEach(n => {
    n.look = n.look || randomLook(n.seed, 'Golfer');
    const cyc = n.chip ? 7 : 6, k = ((t + n.ph) % cyc) / cyc, hit = 0.3, fly = n.chip ? 0.32 : 0.4;
    const aim = Math.atan2(n.to.x - n.x, n.to.y - n.y);
    const foot = stanceFor(n.x, n.y, aim);
    items.push({ b: iso(foot.x, foot.y), draw: b => {
      const back = clamp((k - hit + 0.1) / 0.1, 0, 1), thr = clamp((k - hit) / 0.05, 0, 1), sz = n.chip ? 0.5 : 0.16; figureAt(foot.x, foot.y, aim, n.look, k < hit ? sz * Math.sin(back * Math.PI) : -sz * thr * clamp((0.8 - k) / 0.1, 0, 1));
    } });
    const u = clamp((k - hit) / fly, 0, 1), e = n.chip ? u : 1 - (1 - u) ** 2;
    const x = lerp(n.x, n.to.x, e), y = lerp(n.y, n.to.y, e), h = n.chip ? 2.2 * 4 * Math.min(1, u * 1.6) * (1 - Math.min(1, u * 1.6)) : 0;
    if (k > 0.92) return;                       // picked up
    items.push({ b: iso(x, y), draw: () => { const g = iso(x, y), p = iso(x, y, h), r = ballR(); ell(g.x, g.y, r * 0.9, r * 0.5, '#00000055'); ell(p.x, p.y, r, r, '#f6f2e6'); } });
  });
}
// on the cart path? (within its width of any of its runs)
function onPath(d, x, y) {
  for (const L of d.paths || []) for (let k = 1; k < L.length; k++) {
    const a = L[k - 1], b = L[k], vx = b.x - a.x, vy = b.y - a.y, ll = vx * vx + vy * vy || 1, u = clamp(((x - a.x) * vx + (y - a.y) * vy) / ll, 0, 1);
    if (Math.hypot(a.x + vx * u - x, a.y + vy * u - y) < 1.3) return true;
  }
  return false;
}
// every cart on the hole at a moment: the parked ones, the marshal and the cart girl
function cartsAt(d, now) { return (d.carts || []).concat(movingCarts(d, now)); }
// the downswing is done: hit the ball, or with practice swings on, just show what it would have done
function strike(now) { if (game.practice) practiceDone(now); else launch(now); }
function practiceDone(now) {
  Sound.clearClicks(); Sound.setDuck(false);
  const s = makeShot(game.club, sw.at, sw.taps, lieMod(game.lie, game.club), game.ball, game.heading + sw.aim, SHOTS[game.shotIdx]);
  applyWind(s); simulate(s, worldFns());
  Object.assign(s, { t0: now, ghost: true });
  sw.ghost = s; sw.state = 'practice'; sw.practiceEnd = now + s.airT + s.endK * s.rollMs + 1200;
  toast(`PRACTICE · ${s.look.text}${s.n === s.N ? ' · ' + sideTxt(s.deg) : ''}`);
}
function launch(now) {
  Sound.clearClicks(); Sound.setDuck(false);
  const s = makeShot(game.club, sw.at, sw.taps, lieMod(game.lie, game.club), game.ball, game.heading + sw.aim, SHOTS[game.shotIdx]);
  s.lieFrom = game.lie; s.lieTag = lieTag(game.lie, game.lieSev);
  // holing out from off the green takes a Tempo Time swing, or a line you chose yourself: aimed dead at the
  // flag with any beat off, it can finish close but won't drop
  const d = game.def, tempoTime = sw.taps.length === sw.N && sw.taps.every(t => !t.missed && kind(t.off) === 'on');
  const atPin = d.pin && Math.abs(angDiff(s.dir, Math.atan2(d.pin.x - game.ball.x, d.pin.y - game.ball.y))) < 0.6 * Math.PI / 180;
  s.canHole = tempoTime || !atPin;
  applyWind(s);
  simulate(s, worldFns());
  s.t0 = now; sw.shot = s; sw.state = 'flight'; fpBig = false;
  if (game.mode === 'round') { game.preShot = isMe() ? { ball: Object.assign({}, game.ball), strokes: game.strokes, teed: activeP().teed, lie: game.lie } : null; game.strokes++; activeP().teed = true; }
  if (isMe() && !tutDemo()) bumpStat('swings');
  insightStart(s, sw.at, sw.taps, sw.T);
  Sound.strike(s.pure); if (isMe()) buzz(s.pure ? 45 : 25, s.pure ? 0.7 : 0.4);
  // 0.17: flushed it: every beat in, at least all but one right on, and none more than 35 ms off
  const tp = sw.taps, flushed = tp.length === sw.N && sw.N > 1 && tp.every(t => !t.missed && Math.abs(t.off) <= 35) && tp.filter(t => kind(t.off) === 'on').length >= sw.N - 1;
  if (flushed && !game.practice && !tutDemo()) shotNote('Nice shot');      // 0.18: a quiet note, not a sound
}
// the moment it comes down: a clatter off a cart (and the driver yells), a clack off the path
function onLand(s) {
  if (s.cartHit) { Sound.clank(); Sound.say('Hey! Watch it!', { pitch: 1.05, rate: 1.15, delay: 250 }); }
  else if (s.pathHit) Sound.clack();
}
function onRest(now) {
  const s = sw.shot;
  sw.state = 'rest'; game.drop = null;
  if (s.restLie === 'water') { const p = iso(s.rest.x, s.rest.y); burst(p.x, p.y, { n: 30, colors: ['#d8ecf5', '#ffffff', '#8fb8cc'], speed: 4, life: 0.9, shape: 'dirt', gravity: 0.2, size: 5, up: 4 }); Sound.splash(); }
  if (game.mode === 'range') {
    game.history.push(s.rest); if (game.history.length > 15) game.history.shift();
    drillShot(s, now);
    insightRest(s, s.net ? 'Caught by the net' : null);
    game.awaitNext = true;
    return;
  }
  if (game.challenge && game.challenge.shot && game.challenge.shot(s)) return;          // a practice-green challenge
  if (isMe() && game.mode === 'round' && !tut.on) {              // the shot log, for strokes gained
    const pin = game.def.pin, pen = s.restLie === 'water' || s.restLie === 'ob' ? 1 : 0;
    logShot({ from: Object.assign({}, s.start), lie: s.lieFrom || game.lie, yd: Math.hypot(s.start.x - pin.x, s.start.y - pin.y), to: Object.assign({}, s.rest), toLie: s.restLie,
      toYd: Math.hypot(s.rest.x - pin.x, s.rest.y - pin.y), holed: !!s.holed, pen, club: s.club, tee: (s.lieFrom || game.lie) === 'tee', carry: s.carry,
      perfect: s.n === s.N && sw.taps.length === s.N && sw.taps.every(t => !t.missed && kind(t.off) === 'on') });
  }
  if (isMe()) noteShot(s, game.ball, game.club, s.lieFrom, s.holed, game.def.pin, game.mode === 'round' && game.strokes === 1 ? game.def.par : 0);      // records and awards
  if (s.holed) { insightClear(); Sound.cup(); game.ball = Object.assign({}, game.def.pin); return holeOut(now); }
  let note;
  if (s.restLie === 'water' || s.restLie === 'ob') {
    game.strokes++;                      // penalty stroke; play again from where it was hit
    if (s.restLie === 'water' && game.mode === 'round' && !tut.on) game.drop = dropSpot(s);
    note = s.restLie === 'water' ? (game.drop ? `In the water: +1 stroke. Drop ${Math.round(Math.hypot(game.drop.x - game.def.pin.x, game.drop.y - game.def.pin.y))} yds out, or hit it again` : 'In the water: +1 stroke, play it again') : (s.stakes ? 'Past the white stakes onto another hole: out of bounds, +1 stroke' : 'Out of bounds: +1 stroke, play it again');
  } else {
    game.ball = Object.assign({}, s.rest);
    const sev = lieSevAt(s.restLie, s.rest), m = lieMod(s.restLie, game.club, sev), tag = lieTag(s.restLie, sev).toLowerCase();
    note = s.restLie === 'green' ? 'On the green' : `Now in the ${s.restLie}${tag ? `, ${tag}` : ''}${m.lo < 1 ? ` (${liePct(m)} distance with this club)` : ''}`;
  }
  insightRest(s, note);
  game.awaitNext = true;
}
/* 0.17: a pop-up for a great shot (not just for holing out): stuck close, a bomb down the middle, a deft
   chip, a big recovery, a sand shot to tap-in range */
function greatShot(s) {
  const pin = game.def.pin; if (!pin) return;
  const from = Math.hypot(s.start.x - pin.x, s.start.y - pin.y), ft = Math.hypot(s.rest.x - pin.x, s.rest.y - pin.y) * 3;
  const k = s.style && s.style.k, short = k === 'chip' || k === 'pitch' || k === 'flop', lieFrom = s.lieFrom || '';
  const drive = Math.hypot(s.rest.x - s.start.x, s.rest.y - s.start.y);
  let w = null;
  const f = Math.max(1, Math.round(ft));
  if (lieFrom === 'bunker' && ft < 8) w = `Great bunker shot · ${f} ft`;
  else if (short && ft < 6) w = `Great touch · ${f} ft`;
  else if (from > 90 && ft < 10) w = `Stuck it · ${f} ft`;
  else if ((lieFrom === 'rough' && game.lieSev > 0.45 || s.lieTag && /TREE|DEEP/i.test(s.lieTag)) && s.restLie === 'green') w = 'Great recovery';
  else if (lieFrom === 'tee' && s.ci === 0 && s.restLie === 'fairway' && drive >= clubCarry(0)) w = `Great drive · ${Math.round(drive)} yds`;
  if (!w) return;
  shotNote(w); Sound.tock(0.25);
}
/* ---------- mulligans: bought in the Pro Shop, they take a shot back (not in Hole of the Day or Head to Head) ---------- */
const mulliganOk = () => game.mode === 'round' && !game.hotd && !game.h2h && !tut.on;
const canMulligan = () => mulliganOk() && game.awaitNext && game.view === 'full' && sw.shot && !sw.shot.holed && game.preShot && isMe() && profile.mulligans > 0;
function useMulligan() {
  const p = game.preShot; if (!p) return;
  profile.mulligans--; writeSave(); if (game.shotLog) game.shotLog.pop();
  game.awaitNext = false; insightClear(); game.preShot = null; game.drop = null;
  game.ball = Object.assign({}, p.ball); game.strokes = p.strokes; activeP().teed = p.teed;
  setupShot(true);
  toast(`MULLIGAN · ${profile.mulligans} LEFT`); Sound.ui();
}
function scoreLook(strokes, diff) {
  if (strokes === 1) return ['HOLE IN ONE!', '#ffd34d'];
  return ({ '-3': ['ALBATROSS!', '#ffd34d'], '-2': ['EAGLE!', '#ffd34d'], '-1': ['BIRDIE!', '#35e07a'], 0: ['PAR', '#ffffff'],
    1: ['BOGEY', '#ffb14d'], 2: ['DOUBLE BOGEY', '#ff6b5b'], 3: ['TRIPLE BOGEY', '#c25bff'] })[diff] || [`+${diff}`, '#c25bff'];
}
function holeOut(now) {
  const d = game.def, diff = game.strokes - d.par;
  const P = activeP(), me = isMe(), many = game.players.length > 1;
  P.scores[game.holeIdx] = game.strokes;
  if (me) { bumpStat('holes'); buzz(60, 0.6); }
  game.statNote = '';
  const coins = me ? noteHole(game.strokes, diff) : 0;
  const [text, color] = scoreLook(game.strokes, diff);
  // 0.19: your hole ends with a checklist card (what you did, the XP each earned, the level bar); anyone
  // else's with a quiet note
  const chk = me && game.mode === 'round' && !tut.on ? game.holeChecks : null;
  if (chk) { const lv0 = levelOf(profile.xp); addXP(chk.xp); chk.lv0 = lv0; chk.lv1 = levelOf(profile.xp); }
  const hold = chk ? 2600 + chk.items.length * 320 + 900 : 2000;
  later(now, chk ? 500 : 700, t => {
    const great = diff < 0 || game.strokes === 1;
    if (chk) holeSummary(holeScoreName(game.strokes, diff), color, `Hole ${holeNum(game.holeIdx)} · Par ${d.par} · ${game.strokes} stroke${game.strokes > 1 ? 's' : ''}`, chk, hold, true);
    else shotNote(`${many ? P.name.split(' ')[0] + ' · ' : ''}${holeScoreName(game.strokes, diff)}`);
    if (great) (me ? Sound.fanfare() : Sound.sparkle()); else if (diff === 0) Sound.sparkle(); else if (me) Sound.aw();
    later(t, chk ? 1e12 : hold, now2 => {         // 0.20: with your summary up, this waits for Continue
      P.done = true; stashTurn();
      // match play: once the hole is lost, the other player picks up
      if (game.career && isMatchEv(game.career.ev)) game.players.forEach(o => {
        if (o.done || o === P) return;
        if (o.strokes >= game.strokes) { o.done = true; o.scores[game.holeIdx] = o.strokes + 1; toast(`${o.me ? 'YOU PICK' : o.name.toUpperCase() + ' PICKS'} UP · HOLE TO ${P.me ? 'YOU' : P.name.toUpperCase()}`); }
      });
      const k = whoNext();
      if (k >= 0) switchTo(k, now2); else openCard();
    });
  });
}

/* ---------- update ---------- */
// 0.22: a line on how each hole plays, for its card
const HOLE_BLURBS = { wide: 'Wide open off the tee: let it fly', frontPond: 'All carry over the pond to the green', doubleDogleg: 'An S-bend through the trees',
  greenPond: 'Water guards the green', lake: 'A lake runs down one side', dogleg: 'A dogleg round the trees', creek: 'A brook crosses the fairway',
  bunkerRing: 'A green ringed with sand', crossBunkers: 'Thread it between two fairway bunkers', openPar3: 'A big, open approach: mind the front bunker',
  chute: 'A tight chute of trees', waste: 'Sandy waste down the side', treeIsland: 'A stand of trees in the fairway', peninsula: 'A green out into the water',
  lakeCorner: 'Cut as much of the lake as you dare', bigHill: 'A big hill in the middle: carry it or play round', drivable: 'A short par 4: go for it?', diagonalCreek: 'A creek cuts across on the diagonal', split: 'Two ways up: pick a side', cape: 'Bite off the corner, or play it safe' };
function holeBlurb(d) { return d.blurb || HOLE_BLURBS[d.theme] || (d.par === 3 ? 'One shot to the green' : d.par === 5 ? 'Three good ones to get home' : 'Find the fairway, then the green'); }
function gameUpdate(now, dt) {
  if (quick() && fb.hc && holeCardWaiting() && now - fb.hc.t0 > 1700) holeCardClose(now);       // 0.26: quick play: the pages turn themselves
  if (quick() && summaryWaiting() && now - fb.hole.t0 > Math.min(fb.hole.ready, 2700)) summaryContinue(now);
  if (holeCardWaiting()) game.cpuAt = Math.max(game.cpuAt || 0, now + 900);        // no one plays while the hole's card is up
  const e = Math.min(1, dt * 3.5);
  cam.bx += (camT.bx - cam.bx) * e; cam.by += (camT.by - cam.by) * e;
  cam.heading += angDiff(cam.heading, camT.heading) * e; cam.S += (camT.S - cam.S) * e;
  if (game.skip && game.waiting) game.nextAt = Math.min(game.nextAt, now);
  if (game.waiting && game.nextAt > now + 1e11 && !summaryWaiting()) game.nextAt = now;      // the summary went away some other way: don't hang
  if (game.waiting && now >= game.nextAt) { game.waiting = false; const f = game.then; game.then = null; if (f) f(now); }
  game.awaitSeen = game.awaitNext ? game.awaitSeen || now : 0;
  if (game.skip && game.awaitNext && !game.waiting) { game.skip = false; nextShot(now); }
  if (game.skip && !game.waiting && (canSetUp() || (game.view === 'putt' && pt.state === 'aim'))) game.skip = false;
  if (cpuTurn()) cpuThink(now);
  if (game.view === 'putt') return puttUpdate(now, dt);
  if (sw.state === 'back' && now > sw.holdStart + sw.T.full && swPower(now) <= 0) { swCancel(); toast('SWING RESET'); }   // (a frame's clock can run a hair behind the key press)
  if (sw.state === 'down' && sw.hold) sw.release = now;          // held by the tutorial: the playhead waits at the start
  // the tutorial's demo swing taps every beat dead on by itself
  while (sw.state === 'down' && sw.autoTap && !sw.hold) { const b = sw.release + sw.shapeOff + (sw.taps.length + 1) * sw.T.down; if (now < b) break; if (swTap(b, false)) strike(now); }
  while (sw.state === 'down' && now > sw.release + (sw.taps.length + 2) * sw.T.down) if (swTap(now, true)) strike(now);
  if (sw.state === 'flight' && shotDone(sw.shot, now)) onRest(now);
  if (game.mode === 'range') { updateNpcs(now); }
  updateSeeds(dt);
}

/* ---------- drawing: the isometric view ---------- */
const isoPts = pts => pts.map(p => iso(p.x, p.y));
const FP_INSET = { x: 16, y: 412, w: 280, h: 172 };
/* 0.19: where everything sits, in board units measured from the screen's edges: the hole card top left, the
   menu, practice and money top right (HTML), the swing meter on its own down the left side, the lie panel
   bottom left with the club and shot controls (HTML) sat on top of it, and the golfer's view bottom right. */
const HUD = { L: 16, T: 12, R: W - 16, B: H - 12, cardL: 0, cardR: 0, cardB: 0, key: '', gx: 0, gy: 0, bs: 1, ui: 1 };
const METER = { x0: -100, x1: 100, y0: -206, y1: -22 };     // the swing arc, its overswing tip and its words, in its own units
function layoutHud() {
  const k = 1 / BOARD.s;
  HUD.L = VIEW.x0 + (14 + (BOARD.sal || 0)) * k; HUD.R = VIEW.x1 - (14 + (BOARD.sar || 0)) * k;
  HUD.T = VIEW.y0 + 10 * k; HUD.B = VIEW.y1 - 10 * k;
  HUD.ui = Math.max(1, 0.92 / BOARD.s);
  const t = performance.now();
  if (!HUD.dockAt || t - HUD.dockAt > 500) { const e = $('dock'); HUD.dockAt = t; if (e && e.offsetHeight) HUD.dockPx = e.offsetHeight; }
  const gap = 8 / BOARD.s;
  // bottom right: the golfer's view; bottom left: the lie panel, with the club and shot dock on top of it
  FP_INSET.x = HUD.R - FP_INSET.w; FP_INSET.y = HUD.B - FP_INSET.h;
  const lu = HUD.ui * LP2_K;
  HUD.lp = { x: HUD.L, y: HUD.B - LP2_H * lu, w: LP2_W * lu, h: LP2_H * lu, u: lu };
  const dockTop = HUD.lp.y - (HUD.dockPx || 50) / BOARD.s;
  // the meter: down the left side, between the hole card and the dock, as big as fits
  const top = (HUD.cardB || HUD.T + 50) + gap * 2, foot = dockTop - gap * 2;
  HUD.bs = clamp((foot - top) / (METER.y1 - METER.y0), 0.5, 1.15);
  let mid = (top + foot) / 2;
  // 0.28: on a phone the club controls and the lie step aside while you swing, and the dial grows into their room
  if (smallScreen()) {
    const on = (sw.state === 'back' || sw.state === 'down' || (sw.state === 'flight' && t < (HUD.bigTill || 0))) && !cpuTurn(); if (sw.state === 'back' || sw.state === 'down') HUD.bigTill = t + 1100;
    const dt = Math.min(60, t - (HUD.growT || t)); HUD.growT = t; HUD.grow = clamp((HUD.grow || 0) + (on ? dt : -dt) / 170, 0, 1);
    const e = HUD.grow * HUD.grow * (3 - 2 * HUD.grow), big = Math.min(1.1 / BOARD.s, (HUD.B - top) / (METER.y1 - METER.y0)); HUD.bs = lerp(HUD.bs, big, e); mid = lerp(mid, (top + HUD.B) / 2, e);
  } else HUD.grow = 0;
  HUD.gx = HUD.L - METER.x0 * HUD.bs + 4 / BOARD.s;
  HUD.gy = mid - (METER.y0 + METER.y1) / 2 * HUD.bs;
  HUD.cardBot = METER.y1;
  const px = v => Math.round(v * BOARD.s), ax = Math.round(BOARD.x + (HUD.gx + (METER.x0 + METER.x1) / 2 * HUD.bs) * BOARD.s), aw = px((METER.x1 - METER.x0) * HUD.bs);
  const dockX = Math.round(BOARD.x + HUD.lp.x * BOARD.s), dockW = px(HUD.lp.w), dockB = Math.round((VIEW.y1 - HUD.lp.y) * BOARD.s);
  const aimX = Math.round(BOARD.x + ((HUD.lp.x + HUD.lp.w + FP_INSET.x) / 2) * BOARD.s);
  const pdB = Math.round((VIEW.y1 - (HUD.B - LP_H * HUD.ui) + gap) * BOARD.s);
  const key = [ax, aw, dockX, dockW, dockB, aimX, pdB].join('|');
  if (key !== HUD.key) { HUD.key = key; const r = document.documentElement.style;
    r.setProperty('--axX', ax + 'px'); r.setProperty('--axW', aw + 'px'); r.setProperty('--aimX', aimX + 'px');
    r.setProperty('--dockX', dockX + 'px'); r.setProperty('--dockW', dockW + 'px'); r.setProperty('--dockB', dockB + 'px'); r.setProperty('--puttDockB', pdB + 'px'); }
}
const toMeter = (x, y) => ({ x: (x - HUD.gx) / HUD.bs, y: (y - HUD.gy) / HUD.bs });
const fromMeter = p => ({ x: HUD.gx + p.x * HUD.bs, y: HUD.gy + p.y * HUD.bs });
// the HUD's own corners: clicks there don't aim
function inHud(x, y) {
  const m = toMeter(x, y), lp = liePanelBox(game.view === 'putt');
  return (x > HUD.cardL && y < HUD.cardB) || (m.x > METER.x0 && m.x < METER.x1 && m.y > METER.y0 && m.y < METER.y1 + 10) || (x > lp.x && x < lp.x + lp.w && y > lp.y - (HUD.dockPx || 50) / BOARD.s - 10);
}
// is (x, y) on the beat arc? Drag it left for a draw, right for a fade
function onArc(x, y) {
  const m = toMeter(x, y), r = Math.hypot(m.x - ARC.x, m.y - ARC.y);
  return game.view === 'full' && hasUnlock('shape') && r > BEAT_R - 24 && r < BEAT_R + 26;
}
function shapeDragTo(x) {
  const d = HUD.shapeDrag; if (!d) return;
  setShape(d.v + (x - d.x) / (BEAT_R * 0.9 * HUD.bs), true);
}
const aiming = () => sw.state === 'aim' || sw.state === 'back' || sw.state === 'down';
// a lesson asking for a fade or a draw (the first-launch lesson's Shape It, or a range drill)
const shapeLessonKind = () => typeof tut !== 'undefined' && tut.on && tut.phase === 'shape' ? ((tut.step === 'fadeGo' || tut.step === 'drawGo') ? (tut.want > 0 ? 'fade' : 'draw') : null)
  : game.drill && !game.drill.done && (game.drill.kind === 'fade' || game.drill.kind === 'draw') ? game.drill.kind : null;
function drawGame(now) {
  layoutHud();
  if (game.view === 'putt') return drawPutt(now);
  const busyAim = aiming() && !game.awaitNext;
  if (fpBig && busyAim) {
    drawFirstPerson({ x: VIEW.x0, y: VIEW.y0, w: viewW(), h: viewH(), big: true }, now);
    drawWarmth();
    pill(touchMode ? "GOLFER'S VIEW · TAP TO GO BACK" : `GOLFER'S VIEW · ${keyLbl('view')} TO GO BACK`, W / 2, 14, 'center', 13);
  } else {
    drawBackdrop(now, false);
    drawGround(now);
    drawTrees(now);
    drawFog(now);
    drawWeather(now);
    drawAim(); drawDistHandle(now);
    if (game.mode === 'range') drawNpcTrails(now);
    drawTrail(now);
    drawGhost(now);
    drawOtherBalls(); drawBall(now);
    drawSeeds();
    drawWarmth();
    drawFirstPerson(Object.assign({}, FP_INSET), now);
  }
  drawMeter(now); drawHud(); if (!HUD.grow) drawLiePanel(false); else if (HUD.grow < 1) { ctx.save(); ctx.globalAlpha = 1 - HUD.grow; drawLiePanel(false); ctx.restore(); } drawPracticeBanner(now);
  drawInsight(now); drawLiePreview(now); tutDraw(now);
  const hx = (VIEW.x0 + VIEW.x1) / 2, hy = Math.max(HUD.T + 52 / BOARD.s, fpBig && busyAim ? 62 : 0);      // (under the golfer's view label)
  if (!$('coach').hidden) { /* the coach's note is up: no hint under it */ }
  else if (cpuTurn()) { if (canSetUp()) hint(`${activeP().name.split(' ')[0].toUpperCase()} IS UP`, hy, hx); }      // 0.26: their turn: nothing for you to press
  else if (sw.state === 'practice' && canSetUp()) hint(touchMode ? 'TAP TO RESET FOR THE NEXT SWING' : `PRACTICE SWING DONE · ${keyLbl('swing')} TO RESET`, hy, hx);
  else if (canSetUp()) hint(touchMode ? 'TAP AND HOLD ANYWHERE TO SWING · ◀ ▶ TO AIM' : (distOn() ? `DRAG THE LANDING SPOT (OR SHIFT ${keyLbl('clubUp')}${keyLbl('clubDown')}) FOR DISTANCE · ${keyLbl('clubUp')}${keyLbl('clubDown')} CLUB · HOLD ${keyLbl('swing')}` : `${keyLbl('left')}${keyLbl('right')} / CLICK AIM · ${keyLbl('clubUp')}${keyLbl('clubDown')} CLUB · ${keyLbl('shot')} SHOT · HOLD ${keyLbl('swing')}`), hy, hx);
}
function drawGround(now) {
  const d = game.def, t = turfFor(d);
  if (d.isRange) {
    ctx.save(); ctx.beginPath(); ctx.rect(VIEW.x0, HORIZON + 2, viewW(), VIEW.y1 - HORIZON); ctx.clip();
    drawNative(iso, ctx, d.pal);                                 // the valley's long grass, out to the hills
    drawTurf(t.all, iso);
    ctx.restore();
    const isl = isoPts(islandPts(d.island));
    ctx.save(); path(isl); ctx.clip();
    for (let y = 50; y <= 350; y += 50) {                        // a faint line across the field every fifty
      const a = iso(-d.island.rx, y), c = iso(d.island.rx, y);
      ctx.strokeStyle = '#ffffff22'; ctx.lineWidth = 1; ctx.setLineDash([3, 9]); line(a, c); ctx.setLineDash([]);
    }
    ctx.restore();
    drawRangeNet(d);
    game.history.forEach((p, i) => { if (lieAt(d, p.x, p.y) === 'water') return; const q = iso(p.x, p.y); ell(q.x, q.y, 3, 2, `rgba(255,255,255,${0.2 + 0.5 * (i + 1) / game.history.length})`); });
  } else {
    ctx.save(); ctx.beginPath(); ctx.rect(VIEW.x0, HORIZON + 2, viewW(), VIEW.y1 - HORIZON); ctx.clip();
    drawNative(iso, ctx, d.pal);                                 // endless native grass to the horizon
    if (d.world) drawTurf(courseTurf(d.world), (x, y) => { const q = xfInv(d.place, { x, y }); return iso(q.x, q.y); });   // the rest of the course
    drawTurf(t.all, iso);
    if (cam.S > 2.6 && t.green) drawTurf(t.green, iso);         // zoomed in near the green: the sharp copy
    drawWaterFx(d, now);
    ctx.restore();
    // the far ground fades into haze, and a far line of hazy woods meets the mountains
    const hz = ctx.createLinearGradient(0, HORIZON, 0, HORIZON + 80);
    hz.addColorStop(0, '#9ea9aacc'); hz.addColorStop(0.25, '#9ea9aa44'); hz.addColorStop(1, '#9ea9aa00');
    ctx.fillStyle = hz; ctx.fillRect(VIEW.x0, HORIZON, viewW(), 80);
    for (let x = Math.floor(VIEW.x0) - 10, i = 0; x < VIEW.x1 + 20; x += 5 + (i * 7) % 5, i++) {
      const h = 7 + 9 * Math.abs(Math.sin(x * 0.11) * Math.sin(x * 0.037 + 1)) + (i % 3) * 2;
      ctx.fillStyle = i % 4 ? '#5d6b66' : '#6b7872'; ctx.beginPath(); ctx.moveTo(x - 4, HORIZON + 4); ctx.lineTo(x, HORIZON + 4 - h); ctx.lineTo(x + 4, HORIZON + 4); ctx.fill();
    }
    ctx.fillStyle = '#5d6b66'; ctx.fillRect(0, HORIZON + 2, W, 3);
  }
}
// 0.22: the ponds move: the evening sky's sheen across them and short ripples drifting downwind, coming and going
function drawWaterFx(d, now) {
  const ws = (d.water || []).filter(e => !e.creek && Math.min(e.rx, e.ry) > 3);
  if (!ws.length) return;
  const seen = ws.filter(e => { const p = iso(e.x, e.y); return p && p.x > VIEW.x0 - 200 && p.x < VIEW.x1 + 200 && p.y > HORIZON - 40 && p.y < VIEW.y1 + 150; });
  if (!seen.length) return;
  ctx.save(); ctx.beginPath();
  seen.forEach(e => { const P = isoPts(ellPts(e, 40)); if (P.some(q => !q)) return; ctx.moveTo(P[0].x, P[0].y); P.forEach(q => ctx.lineTo(q.x, q.y)); ctx.closePath(); });
  ctx.clip();
  const g = ctx.createLinearGradient(0, HORIZON, 0, VIEW.y1);
  g.addColorStop(0, 'rgba(248,214,184,0.3)'); g.addColorStop(0.5, 'rgba(180,200,216,0.08)'); g.addColorStop(1, 'rgba(70,100,130,0.04)');
  ctx.fillStyle = g; ctx.fillRect(VIEW.x0, HORIZON, viewW(), VIEW.y1 - HORIZON);
  // 0.23: the low sun lays a soft streak of light across each pond
  seen.forEach(e => {
    const c = iso(e.x, e.y), sx = c.x + (640 - c.x) * 0.15, gl = ctx.createLinearGradient(sx - 30 * cam.S, 0, sx + 30 * cam.S, 0);
    gl.addColorStop(0, 'rgba(255,226,180,0)'); gl.addColorStop(0.5, 'rgba(255,226,180,0.16)'); gl.addColorStop(1, 'rgba(255,226,180,0)');
    ctx.fillStyle = gl; ctx.fillRect(sx - 30 * cam.S, HORIZON, 60 * cam.S, VIEW.y1 - HORIZON); });
  const t = now / 1000, w = windAt(d.pin.x, d.pin.y), sp = clamp((w.mph || 3) / 9, 0.3, 1.5), ux = w.mph > 0.2 ? w.x / w.mph : 1, uy = w.mph > 0.2 ? w.y / w.mph : 0;
  ctx.lineCap = 'round';
  seen.forEach((e, ei) => {
    const n = Math.min(26, Math.round(e.rx * e.ry / 30));
    for (let k = 0; k < n; k++) {
      const h = ei * 131 + k * 7, ph = (t * (0.35 + 0.3 * hash1(h)) + hash1(h * 3)) % 1, al = Math.sin(ph * Math.PI);
      const a = hash1(h * 5) * 6.283, rr = Math.sqrt(hash1(h * 9)) * 0.95, drift = ph * 3 * sp;
      const x = e.x + Math.cos(a) * e.rx * rr + ux * drift, y = e.y + Math.sin(a) * e.ry * rr + uy * drift, L = 1 + 1.6 * hash1(h * 11);
      const q = iso(x, y), hw = L * cam.S * 1.5;          // 0.27: flat glints lying on the water, bright in the middle and gone at the ends
      ctx.fillStyle = `rgba(255,244,224,${(0.26 * al).toFixed(3)})`; ctx.beginPath(); ctx.moveTo(q.x - hw, q.y); ctx.quadraticCurveTo(q.x, q.y - 0.5 - hw * 0.06, q.x + hw, q.y); ctx.quadraticCurveTo(q.x, q.y + 0.5 + hw * 0.06, q.x - hw, q.y); ctx.fill();
    }
  });
  ctx.lineCap = 'butt'; ctx.restore();
}
// the nets round the range, down both sides and across the back: poles and a fine dark mesh, tall enough to stop any ball
function drawRangeNet(d) {
  const e = d.island, all = islandPts(Object.assign({}, e, { rx: e.rx - 5, ry: e.ry - 5 }), 240);
  // the run of the edge past the tee line, in order round the back (islandPts goes round from the right side)
  const i0 = all.findIndex((p, i) => p.y > 20 && all[(i + all.length - 1) % all.length].y <= 20), pts = [];
  for (let k = 0; k < all.length; k++) { const p = all[(i0 + k) % all.length]; if (p.y <= 20) break; pts.push(p); }
  // the yardage boards down the left: white boards on two posts, every fifty
  for (let y = 50; y <= 350; y += 50) { const sx = -e.rx + 14, a = iso(sx, y), b = iso(sx, y, 4.2), s = Math.max(0.5, cam.S / 2.2);
    if (!a || a.y < HORIZON) continue;
    ctx.strokeStyle = '#3a3226'; ctx.lineWidth = Math.max(1, s * 1.2); line({ x: a.x - 6 * s, y: a.y }, { x: a.x - 6 * s, y: b.y }); line({ x: a.x + 6 * s, y: a.y }, { x: a.x + 6 * s, y: b.y });
    ctx.fillStyle = '#f6f1e4'; ctx.strokeStyle = '#2c4a33'; ctx.lineWidth = Math.max(1, s);
    ctx.beginPath(); ctx.roundRect(b.x - 11 * s, b.y - 7 * s, 22 * s, 11 * s, 2 * s); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#2c4a33'; ctx.font = `800 ${Math.round(8.5 * s)}px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText(y, b.x, b.y + 1.5 * s); }
  const NH = 16;
  ctx.fillStyle = '#1c242a33'; ctx.beginPath();
  pts.forEach((p, i) => { const q = iso(p.x, p.y, NH); i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y); });
  for (let i = pts.length - 1; i >= 0; i--) { const q = iso(pts[i].x, pts[i].y); ctx.lineTo(q.x, q.y); }
  ctx.fill();
  ctx.strokeStyle = '#2a333a55'; ctx.lineWidth = 0.6;
  for (let h = 2; h <= NH; h += 2) { ctx.beginPath(); pts.forEach((p, i) => { const q = iso(p.x, p.y, h); i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y); }); ctx.stroke(); }
  pts.forEach((p, i) => { if (i % 3) return; const a = iso(p.x, p.y), b = iso(p.x, p.y, NH); ctx.strokeStyle = '#2a333a44'; line(a, b); });
  ctx.strokeStyle = '#3a3226'; ctx.lineWidth = 2;
  pts.forEach((p, i) => { if (i % 12 && i !== pts.length - 1) return; line(iso(p.x, p.y), iso(p.x, p.y, NH + 1)); });
}
// pines, windsocks, flags and (on the range) the other golfers, back to front
// the rest of the course's trees, out of reach of this hole: drawn (smaller, no shadows) so the woods run
// on to the horizon, but never in the way of a shot
function farTrees(d) {
  if (d._far || !d.world || !d._near) return d._far || [];
  const W = d.world, { box, nb, NEAR } = d._near, gap = (x, y) => Math.max(box.x0 - x, x - box.x1, box.y0 - y, y - box.y1, 0);
  const far = W.forest.filter(t => gap(t.x, t.y) >= NEAR + 60).concat(W.trees.filter(t => t.hole !== d._near.i && !nb[t.hole]), W.outer);
  return (d._far = far.map(t => Object.assign({}, t, xfInv(d.place, t))));
}
function drawTrees(now) {
  const d = game.def, items = [];
  for (const t of farTrees(d)) {
    const b = iso(t.x, t.y);
    if (b.x < VIEW.x0 - 40 || b.x > VIEW.x1 + 40 || b.y < HORIZON + 3 || b.y > VIEW.y1 + 200) continue;
    items.push({ b, draw: b => { ctx.globalAlpha = clamp((b.y - HORIZON) / 45, 0.4, 1); drawPine(b, iso(t.x, t.y, t.h), t.r * cam.S, t); ctx.globalAlpha = 1; } });     // hazier toward the horizon
  }
  (d.trees || []).concat(d.forest || []).forEach(t => { const b = iso(t.x, t.y); if (b.x < VIEW.x0 - 80 || b.x > VIEW.x1 + 80 || b.y < HORIZON + 6 || b.y > VIEW.y1 + 200) return; items.push({ b, draw: b => {
    const r = t.r * cam.S;
    ell(b.x + r * 0.9, b.y + r * 0.25, r * 1.5, r * 0.5, '#1a240f45'); ell(b.x + r * 0.5, b.y + r * 0.1, r * 0.8, r * 0.3, '#1a240f30');
    drawPine(b, iso(t.x, t.y, t.h), r, t);
  } }); });
  sockSpots(d).forEach(p => items.push({ b: iso(p.x, p.y), draw: () => drawSock(p, now) }));
  const onView = b => b.x > VIEW.x0 - 60 && b.x < VIEW.x1 + 60 && b.y > HORIZON + 4 && b.y < VIEW.y1 + 80;
  (d.carts || []).forEach(t => { const b = iso(t.x, t.y); if (onView(b)) items.push({ b, draw: () => drawCart(t) }); });
  (d.rocks || []).forEach(t => { const b = iso(t.x, t.y); if (onView(b)) items.push({ b, draw: () => drawRock(b, t) }); });
  (d.reeds || []).forEach(t => { const b = iso(t.x, t.y); if (onView(b)) items.push({ b, draw: () => drawReeds(b, t, now) }); });
  movingCarts(d, now).forEach(mc => { const b = iso(mc.x, mc.y); if (onView(b)) items.push({ b, draw: () => drawCart(mc) }); });
  if (d.house) { const b = iso(d.house.x, d.house.y); if (onView(b) || (b.y > HORIZON && b.y < VIEW.y1 + 200)) items.push({ b, draw: () => drawClubhouse(d.house) }); }
  if (d.pin) items.push({ b: iso(d.pin.x, d.pin.y), draw: () => drawFlag(d.pin.x, d.pin.y, '#e2683a', now) });
  // 0.18: each tee's two markers, little painted domes
  (d.groups || [d]).forEach(gr => (gr.tees || []).forEach(t => { if (t.set == null) return;
    const a = holeDir(gr), fx = Math.sin(a), fy = Math.cos(a), rx = Math.cos(a), ry = -Math.sin(a);
    [-3, 3].forEach(u => { const x = t.x + rx * u + fx * 0.8, y = t.y + ry * u + fy * 0.8, b = iso(x, y); if (!onView(b)) return;
      items.push({ b, draw: () => { const r = Math.max(1.1, 0.3 * cam.S), col = TEE_SETS[t.set].c;
        ell(b.x + r * 0.4, b.y + r * 0.2, r * 1.2, r * 0.5, '#10180a44'); ell(b.x, b.y - r * 0.4, r, r * 0.8, col); ell(b.x - r * 0.3, b.y - r * 0.7, r * 0.35, r * 0.25, mix(col, '#ffffff', 0.6)); } }); });
  }));
  (d.groups || []).slice(1).forEach(g => { const b = iso(g.pin.x, g.pin.y); if (b.y > HORIZON + 6 && b.x > VIEW.x0 - 40 && b.x < VIEW.x1 + 40) items.push({ b, draw: () => drawFlag(g.pin.x, g.pin.y, '#e9dfc8', now) }); });   // the other holes' flags
  drawGolferOnCourse(items);
  if (game.course && game.course.key === 'practice') greenNpcs(items, now);
  if (d.isRange) d.targets.forEach(t => items.push({ b: iso(t.x, t.y), draw: () => drawFlag(t.x, t.y, t.c, now) }));
  items.sort((a, b) => a.b.y - b.b.y).forEach(it => it.draw(it.b));
  if (d.isRange) drawNpcs(now);
}
/* 0.17: like a real course, nobody else drives around while you play, except the marshal, who patrols up
   and down the path checking on pace, and the cart girl with the drinks cooler, who works every other hole.
   Each drives the hole's own path out and back, stopping a while at each end. */
function movingCarts(d, now) {
  const L = d.ownPath; if (!L || L.length < 2 || game.mode !== 'round' || (game.course && game.course.key === 'practice')) return [];
  const seg = L.slice(1).map((q, k) => Math.hypot(q.x - L[k].x, q.y - L[k].y)), tot = seg.reduce((a, b) => a + b, 0);
  const drive = (spd, wait, ph, role, col) => {
    const cyc = 2 * tot / spd + 2 * wait, t = (now / 1000 + ph) % cyc, run = tot / spd;
    let u = t < run ? t * spd : t < run + wait ? tot : t < 2 * run + wait ? tot - (t - run - wait) * spd : 0;
    const back = t >= run + wait && t < 2 * run + wait;
    for (let k = 0; k < seg.length; k++) {
      if (u <= seg[k] || k === seg.length - 1) { const f = clamp(u / seg[k], 0, 1), a = L[k], b = L[k + 1], h = Math.atan2(b.x - a.x, b.y - a.y), side = back ? -1.6 : 1.6;
        return { x: lerp(a.x, b.x, f) + Math.cos(h) * side, y: lerp(a.y, b.y, f) - Math.sin(h) * side, a: back ? h + Math.PI : h, col, role }; }
      u -= seg[k];
    }
  };
  // 0.23: a rare sight: the marshal turns up on about one hole in five, the cart girl one in seven, and they
  // spend most of their time parked out of the way at the far end of the path
  const hn = game.holeIdx || 0, seed = hn * 7 + (game.course ? game.course.key.length * 3 : 0) + (game.roundSeed || 0), out = [];
  if (seed % 5 === 2) out.push(drive(4.5, 150, hn * 53 + 11, 'marshal', 2));
  if (seed % 7 === 4) out.push(drive(3.5, 180, hn * 29 + 140, 'bev', 3));
  return out.filter(Boolean);
}
/* The pre-shot line: where a well-struck shot with this club and shot type would land, and then how far it
   would run out (chips and pitches roll a long way). It ignores the wind, which you read yourself. */
let planCache = { key: '', s: null };
function planShot() {
  const dir = game.heading + sw.aim, o = game.ball, st = SHOTS[game.shotIdx];
  const key = [game.club, game.shotIdx, dir.toFixed(4), o.x.toFixed(2), o.y.toFixed(2), game.lie, game.def.name, sw.shape, weather.k, game.tgt, game.ballPos].join('|');
  if (planCache.key === key) return planCache.s;
  const m = lieMod(game.lie, game.club), mid = (m.lo + m.hi) / 2;
  const s = makeShot(game.club, { power: game.tgt ?? 1, swing: 0, shapeOff: shapeOffFor(sw.shape, tempoNow().down) }, [...Array(st.beats)].map(() => ({ off: 0 })), Object.assign({}, m, { lo: mid, hi: mid }), o, dir, st);
  simulate(s, worldFns());
  planCache = { key, s };
  return s;
}
/* ---------- distance control (a skill): drag the end of the aim line to set how far to hit it ----------
   The distance is a share of the club's full shot (game.tgt), shown as a gold marker on the power bar: let
   go of the backswing there. It's only an aid; the swing is still yours. Drag past what the club reaches and
   it hands you the next longer club; drag short of the next club down's full shot and you get that one. */
const distOn = () => hasUnlock('dist') && game.view === 'full';
function fullLand(ci) {
  const keep = [game.club, game.tgt]; game.club = ci; game.tgt = null;
  const s = planShot(), d = Math.hypot(s.land.x - game.ball.x, s.land.y - game.ball.y);
  game.club = keep[0]; game.tgt = keep[1]; return d;
}
function onDistHandle(x, y) {
  if (!distOn() || !canSetUp() || fpBig) return false;
  const s = planShot(), p = iso(s.land.x, s.land.y);
  return Math.hypot(x - p.x, y - p.y) < 16;
}
function distSetYds(yds) {
  const last = PUTTER - 1;
  for (let k = 0; k < 14; k++) {
    const full = fullLand(game.club);
    const up = bagStep(game.club, -1), down = bagStep(game.club, 1);
    if (yds > full + 0.5 && up !== game.club) { const c0 = game.club; setClub(up, true, true); if (game.club === c0) break; continue; }
    if (down !== game.club && down <= last && yds <= fullLand(down)) { setClub(down, true, true); continue; }
    break;
  }
  const full = fullLand(game.club);
  game.tgt = clamp(yds / Math.max(1, full), 0.12, 1);
  if (game.tgt > 0.995) game.tgt = null;
}
function distDragTo(x, y) {
  if (!canSetUp()) return;
  const w = isoInv(x, y);
  sw.aim = clamp(angDiff(game.heading, Math.atan2(w.x - game.ball.x, w.y - game.ball.y)), -AIM_MAX, AIM_MAX);
  distSetYds(Math.hypot(w.x - game.ball.x, w.y - game.ball.y));
}
function distNudge(dy) {
  const s = planShot();
  distSetYds(Math.max(3, Math.hypot(s.land.x - game.ball.x, s.land.y - game.ball.y) + dy));
}
// the handle on the landing spot (with the skill), and how far and how hard while you've set a distance
function drawDistHandle(now) {
  if (!distOn() || !canSetUp() || fpBig) return;
  const s = planShot(), p = iso(s.land.x, s.land.y), on = HUD.distDrag;
  ctx.save(); ctx.globalAlpha = on ? 1 : 0.75 + 0.25 * Math.sin(now / 300);
  ctx.strokeStyle = '#ffd67a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(p.x, p.y, on ? 11 : 9, 0, 7); ctx.stroke();
  ctx.globalAlpha = 1; ctx.restore();
  if (game.tgt != null || on) {
    const yd = Math.round(Math.hypot(s.land.x - game.ball.x, s.land.y - game.ball.y));
    const right = p.x > (VIEW.x0 + VIEW.x1) / 2;          // the label reads toward the middle of the screen
    pill(`${yd} YDS · ${Math.round((game.tgt ?? 1) * 100)}% ${CLUBS[game.club].n.toUpperCase()}`, right ? p.x - 16 : p.x + 16, p.y - 4, right ? 'right' : 'left', 11, '#1f3a2add');
  }
}
function drawAim() {
  if (!canSetUp() && sw.state !== 'back' && sw.state !== 'down') return;
  const s = planShot(), land = s.land, rest = s.rest;
  // 0.20: the tracer is a ruler and nothing else: a dash every 5% of the shot's carry, longer every 10%, longest
  // at 25, 50 and 75%. Past anything it would run into (a branch), the rest of the ruler is red
  const blocked = s.tree && !s.net, U = blocked ? 1 : s.uMax, STEPS = 240, pts = [];
  for (let i = 0; i <= STEPS; i++) pts.push(airAt(s, U * i / STEPS));
  let L = 0; for (let i = 1; i <= STEPS; i++) L += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
  if (L > 1) { let dist = 0, j = 1;
    for (let i = 1; i <= STEPS && j < 20; i++) {
      const a0 = pts[i - 1], a1 = pts[i], seg = Math.hypot(a1.x - a0.x, a1.y - a0.y);
      while (j < 20 && seg > 0 && dist + seg >= L * j / 20) {
        const f = (L * j / 20 - dist) / seg, x = lerp(a0.x, a1.x, f), y = lerp(a0.y, a1.y, f), ux = (a1.x - a0.x) / seg, uy = (a1.y - a0.y) / seg;
        // 0.21: bolder, and sized to the shot (a chip's ruler is a small one): half-widths in yards scale with the carry
        // 0.23: sized on the screen, not in yards: zoomed in for a chip, a yard is a lot of pixels
        const q = j % 5 === 0, ten = j % 2 === 0, red = blocked && U * (i - 1 + f) / STEPS > s.uMax, small = clamp(L / 60, 0.45, 1);
        const c0 = iso(x, y), c1 = iso(x + 1, y), ppy = Math.max(0.5, Math.hypot(c1.x - c0.x, c1.y - c0.y));
        const half = Math.min((q ? 3.6 : ten ? 2.3 : 1.4) * clamp(L / 70, 0.18, 1), (q ? 10 : ten ? 6.5 : 4) * small / ppy);
        const a = iso(x - uy * half, y + ux * half), b = iso(x + uy * half, y - ux * half), lw = (q ? 3 : ten ? 2.2 : 1.6) * small;
        ctx.lineCap = 'round';
        ctx.strokeStyle = '#10200f66'; ctx.lineWidth = lw + 1.6; line(a, b);         // a dark edge so it reads on any ground
        ctx.strokeStyle = red ? '#ff5a43' : q ? '#fff8e6' : ten ? '#fff6e0ee' : '#fff6e0cc'; ctx.lineWidth = lw; line(a, b);
        ctx.lineCap = 'butt';
        j++;
      }
      dist += seg;
    } }
  if (blocked) return;
  ctx.setLineDash([2, 7]);
  const runs = Math.hypot(rest.x - land.x, rest.y - land.y) > 1.5;
  if (runs) {                                      // the roll-out: a faint fine line along the ground to where it stops
    ctx.setLineDash([3, 3]); ctx.lineWidth = 1.2; ctx.strokeStyle = '#fff6e077'; ctx.beginPath();
    for (let i = 0; i <= 20; i++) { const r = rollAt(s, s.endK * i / 20), p = iso(r.x, r.y); i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y); }
    ctx.stroke();
  }
  ctx.setLineDash([]);
  ctx.strokeStyle = '#fff6e0cc'; ctx.lineWidth = 2; path(isoPts(ellPts({ x: land.x, y: land.y, rx: runs ? 4 : 6, ry: runs ? 4 : 6 }))); ctx.stroke();
  if (runs) { ctx.strokeStyle = '#fff6e0'; path(isoPts(ellPts({ x: rest.x, y: rest.y, rx: 5, ry: 5 }))); ctx.stroke(); }
  fillPts(isoPts(ellPts({ x: rest.x, y: rest.y, rx: 1.5, ry: 1.5 })), '#fff6e0');
}
// flight arc: white off the club, holding white while it flies straight, then turning hard to its color
// a practice swing's shot: a faint dashed line where it would have gone, and a ghost of the ball
function drawGhost(now) {
  const s = sw.state === 'practice' ? sw.ghost : null;
  if (!s) return;
  const t = now - s.t0, uNow = t < s.airT ? uAt(t / s.T) : s.uMax, pts = [];
  for (let i = 0; i <= 60; i++) { const p = airAt(s, uNow * i / 60); pts.push(iso(p.x, p.y, p.h)); }
  if (t >= s.airT) { const k = Math.min(s.endK, (t - s.airT) / s.rollMs); for (let i = 0; i <= 20; i++) { const p = rollAt(s, k * i / 20); pts.push(iso(p.x, p.y, p.h)); } }
  ctx.setLineDash([6, 6]); ctx.lineCap = 'round'; ctx.strokeStyle = '#ffffffa0'; ctx.lineWidth = 2.5;
  ctx.beginPath(); pts.forEach((q, i) => i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y)); ctx.stroke();
  ctx.setLineDash([]); ctx.lineCap = 'butt';
  const b = pts[pts.length - 1]; ell(b.x, b.y, 4, 4, '#ffffff80');
}
function drawTrail(now) {
  const s = sw.shot;
  if (!s) return;
  const t = now - s.t0, uNow = t < s.airT ? uAt(t / s.T) : s.uMax, N = 80, pts = [];
  for (let i = 0; i <= N; i++) pts.push(airAt(s, uNow * i / N));
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#00000040'; ctx.lineWidth = 3; ctx.beginPath();
  pts.forEach((p, i) => { const q = iso(p.x, p.y); i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y); }); ctx.stroke();
  ctx.save(); ctx.shadowColor = s.color; ctx.shadowBlur = 20;
  for (let i = 1; i <= N; i++) {
    const u = uNow * i / N, k = clamp((u - 0.2) / 0.55, 0, 1);
    ctx.strokeStyle = mix('#ffffff', s.color, k * k * (3 - 2 * k)); ctx.lineWidth = 4 + 3 * k;
    line(iso(pts[i - 1].x, pts[i - 1].y, pts[i - 1].h), iso(pts[i].x, pts[i].y, pts[i].h));
  }
  if (t >= s.airT) {
    const k = Math.min(s.endK, (t - s.airT) / s.rollMs);
    ctx.strokeStyle = s.color; ctx.lineWidth = 3; ctx.beginPath();
    for (let i = 0; i <= 30; i++) { const r = rollAt(s, k * i / 30), q = iso(r.x, r.y, r.h); i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y); }
    ctx.stroke();
  }
  ctx.restore(); ctx.lineCap = 'butt';
}
function drawBall(now) {
  const s = sw.shot;
  let b = { x: game.ball.x, y: game.ball.y, h: 0 };
  if (s && (sw.state === 'flight' || sw.state === 'rest')) {
    if (!s.landed && now - s.t0 >= s.airT) { s.landed = true; onLand(s); }
    if (s.restLie === 'water' && now - s.t0 >= s.airT) return;      // it's in the drink
    if (s.holed && shotDone(s, now)) return;                        // it's in the cup
    b = ballNow(s, now);
  }
  const g = iso(b.x, b.y), p = iso(b.x, b.y, b.h), teed = b.h === 0 && game.lie === 'tee' && !(s && sw.state === 'rest');
  const r = ballR();
  ell(g.x, g.y, r * 0.9, r * 0.5, '#00000066');
  if (teed) { ctx.fillStyle = '#e8d6a4'; ctx.fillRect(p.x - 0.5, p.y - 0.5, 1, r * 0.8); p.y -= r * 0.6; }    // sitting up on a tee peg
  shadedBall(p.x, p.y, r);
}
// 0.27: a round white ball: lit from the upper right, a soft grey underneath
function shadedBall(x, y, r, g = ctx) { const q = g.createRadialGradient(x + r * 0.3, y - r * 0.35, r * 0.1, x, y, r); q.addColorStop(0, '#ffffff'); q.addColorStop(0.6, '#fbfaf5'); q.addColorStop(1, '#c4c6c0'); g.fillStyle = q; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
// the other players' balls, waiting where they lie, each with a little name tag
function drawOtherBalls() {
  if (game.mode !== 'round' || !game.players || game.players.length < 2) return;
  ctx.font = `700 10px ${FONT_UI}`; ctx.textAlign = 'center';
  game.players.forEach((P, k) => {
    if (k === game.turn || P.done || !P.teed) return;
    const q = iso(P.ball.x, P.ball.y);
    const r = ballR(); ell(q.x, q.y + 0.5, r * 0.9, r * 0.5, '#00000055'); ell(q.x, q.y - r * 0.6, r, r, '#f1ead8');
    const t = P.name.split(' ')[0].toUpperCase(), w = ctx.measureText(t).width + 10;
    rrect(q.x - w / 2, q.y - 22, w, 14, 7, '#1f3a2acc'); ctx.fillStyle = '#f4ecd9'; ctx.fillText(t, q.x, q.y - 12);
  });
}

/* 0.18: the whole swing on one curved track, drawn like the path of the clubhead seen face on. Holding,
   the club climbs from the ball (the bottom) up and around to the top; hold past the top and the tip whips
   about (the overswing). Let go and it comes back down the same path: tap each numbered beat as the
   playhead reaches it, the last one right at impact, then on through into the follow-through. */
// angles: 0 = the bottom (the ball), negative = back and up (the viewer's left), positive = the follow-through
const BEAT_R = 70, PH_TOP = Math.PI, OVER_ARC = 0.55;      // 0.20: 100% is straight up, 0 the very bottom
const ARC = { x: 0, y: -118 };
const phFin = n => PH_TOP / Math.max(2, n);      // so the last beat lands right at the bottom
const arcSpan = n => n + 1;              // beats 1..n sit inside it with room to slide half a beat either way
// the meter: bar and beat arc on one scorecard card, placed and scaled by layoutHud
function drawMeter(now) {
  ctx.save(); ctx.translate(HUD.gx, HUD.gy); ctx.scale(HUD.bs, HUD.bs);
  // 0.19: no card: a soft dark halo behind the arc and a cream disc inside it, so it reads over any ground
  const halo = ctx.createRadialGradient(ARC.x, ARC.y, BEAT_R * 0.6, ARC.x, ARC.y, BEAT_R + 46);
  halo.addColorStop(0, '#0b140d88'); halo.addColorStop(0.62, '#0b140d4d'); halo.addColorStop(1, '#0b140d00');
  ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(ARC.x, ARC.y, BEAT_R + 46, 0, 7); ctx.fill();
  drawMeterBall(ARC.x, ARC.y, BEAT_R - 13);
  drawPowerBar(now); drawBeatBar(now);     // the overswing tip and words under, the track with its backswing fill and beats over
  ctx.restore();
}
const INK = '#1f3a2a', EDGE = '#2c4a33', TRACK = '#e6dbc0';
// 0.20: the middle of the meter is a golf ball: lit from the top left, with rows of soft dimples
let meterBallCv = null;
function drawMeterBall(cx, cy, r) {
  const s = 3;
  if (!meterBallCv || meterBallCv.r !== r) {
    const c = document.createElement('canvas'); c.width = c.height = Math.ceil(r * 2 * s + 4); c.r = r;
    const g = c.getContext('2d'), m = c.width / 2, R = r * s;
    const body = g.createRadialGradient(m - R * 0.35, m - R * 0.4, R * 0.1, m, m, R);
    body.addColorStop(0, '#ffffff'); body.addColorStop(0.7, '#f1efe9'); body.addColorStop(1, '#d4d1c8');
    g.fillStyle = body; g.beginPath(); g.arc(m, m, R, 0, 7); g.fill();
    g.save(); g.beginPath(); g.arc(m, m, R, 0, 7); g.clip();
    const step = R * 0.13;
    for (let row = -9; row <= 9; row++) for (let col = -9; col <= 9; col++) {
      const x = col * step + (row % 2 ? step / 2 : 0), y = row * step * 0.87, d = Math.hypot(x, y) / R;
      if (d > 0.98) continue;
      const k = Math.sqrt(1 - d * d), dr = step * 0.36 * (0.45 + 0.55 * k), sh = clamp((x + y) / R * 0.5 + 0.5, 0, 1);
      g.fillStyle = `rgba(90,88,78,${0.05 + 0.1 * sh})`; g.beginPath(); g.ellipse(m + x, m + y, dr, dr * (0.55 + 0.45 * k), Math.atan2(y, x), 0, 7); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.35)'; g.beginPath(); g.arc(m + x - dr * 0.25, m + y - dr * 0.25, dr * 0.4, 0, 7); g.fill();
    }
    g.restore();
    g.strokeStyle = '#b9b5aa'; g.lineWidth = 1.5; g.beginPath(); g.arc(m, m, R - 0.75, 0, 7); g.stroke();
    meterBallCv = c;
  }
  ctx.drawImage(meterBallCv, cx - meterBallCv.width / s / 2, cy - meterBallCv.height / s / 2, meterBallCv.width / s, meterBallCv.height / s);
}
const arcAt = (a, r = BEAT_R) => ({ x: ARC.x + Math.sin(a) * r, y: ARC.y + Math.cos(a) * r });
const arcStroke = (a0, a1, r = BEAT_R) => { ctx.beginPath(); ctx.arc(ARC.x, ARC.y, r, Math.PI / 2 - a1, Math.PI / 2 - a0); ctx.stroke(); };
// the overswing tip past the top, and the words in the middle of the circle (drawn under the track)
function drawPowerBar(now) {
  const live = sw.state === 'back', idle = sw.state === 'aim';
  const p = live ? swPower(now) : idle ? 0 : sw.at.power;
  const sw2 = live ? pendulum(now) : idle ? 0 : sw.at.swing;
  const o = clamp((p - 1) / OVER_POWER, 0, 1), drain = live && draining(now);
  // a loose, whippy end to the track: it carries on over the top and swings in and out while you overswing
  const flex = [];
  for (let i = 0; i <= 16; i++) { const f = i / 16; flex.push(arcAt(-PH_TOP - OVER_ARC * f, BEAT_R + sw2 * PENDULUM_MAX * 30 * Math.pow(f, 1.5))); }
  const shaft = (n, w, col) => { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); flex.slice(0, n + 1).forEach((q, i) => i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y)); ctx.stroke(); };
  ctx.lineCap = 'round'; shaft(16, 14, EDGE); shaft(16, 10.5, TRACK);
  if (o) shaft(Math.max(1, Math.round(o * 16)), 7, mix('#b89458', sw2 < 0 ? TAPCOL.early : TAPCOL.late, Math.abs(sw2) * 1.4));
  ctx.lineCap = 'butt';
  // the ball, sat on a tee at the bottom of the path, where the swing meets it
  // the middle: how much power, or what to do
  ctx.textAlign = 'center'; ctx.font = `900 20px ${FONT}`; ctx.fillStyle = drain ? '#b8402a' : INK;
  if (live || !idle) ctx.fillText(drain ? 'LET GO!' : Math.round(p * 100) + '%', ARC.x, ARC.y + 4);
  else if (cpuTurn()) { ctx.font = `800 9px ${FONT}`; ctx.fillStyle = CARD_GOLD; ctx.fillText(activeP().name.split(' ')[0].toUpperCase(), ARC.x, ARC.y - 6); }
  else if (smallScreen()) { ctx.font = `800 ${Math.min(24, 11.5 / BOARD.s / HUD.bs)}px ${FONT}`; ctx.fillStyle = CARD_GOLD; ctx.fillText('HOLD', ARC.x, ARC.y - 8); }
  else { ctx.font = `800 8.5px ${FONT}`; ctx.fillStyle = CARD_GOLD; ctx.fillText(touchMode ? 'HOLD' : `HOLD ${keyLbl('swing')}`, ARC.x, ARC.y - 14); ctx.fillText('TO SWING', ARC.x, ARC.y - 3); }
  if (live) { ctx.font = `800 8px ${FONT}`; ctx.fillStyle = '#9a3b1caa'; ctx.fillText(touchMode ? '✕ CANCEL' : `${keyLbl('cancel')} TO CANCEL`, ARC.x, ARC.y + 40); }
}
// the backswing on the track: it fills from the ball up and round as you hold, with the clubhead at its end
function drawPowerFill(now) {
  const live = sw.state === 'back', idle = sw.state === 'aim', p = live ? swPower(now) : idle ? 0 : sw.at.power, drain = live && draining(now);
  const N = idle ? SHOTS[game.shotIdx].beats : sw.N, top = -PH_TOP;
  // 0.19: a ruler round the outside of the backswing: a small tick every 5%, a longer one every 10%, and the
  // longest, numbered, at 25, 50 and 75%
  // 0.22: drawn just like the pre-shot tracer's ruler: cream dashes with a dark edge and round ends
  ctx.lineCap = 'round';
  for (let i = 1; i < 20; i++) {
    const a = -PH_TOP * i / 20, q = i % 5 === 0, ten = i % 2 === 0, len = q ? 11 : ten ? 7 : 4, lw = q ? 2.6 : ten ? 1.9 : 1.4;
    const p0 = arcAt(a, BEAT_R + 9), p1 = arcAt(a, BEAT_R + 9 + len);
    ctx.strokeStyle = '#10200f66'; ctx.lineWidth = lw + 1.6; line(p0, p1);
    ctx.strokeStyle = q ? '#fff8e6' : ten ? '#fff6e0ee' : '#fff6e0cc'; ctx.lineWidth = lw; line(p0, p1);
    if (q) { const lp = arcAt(a, BEAT_R + 30); ctx.font = `700 6.5px ${FONT}`; ctx.textAlign = 'center'; ctx.fillStyle = '#f4ecd999'; ctx.fillText(`${i * 5}%`, lp.x, lp.y + 2.5); }
  }
  ctx.lineCap = 'butt';
  ctx.strokeStyle = EDGE; ctx.lineWidth = 2.5; line(arcAt(top, BEAT_R - 11), arcAt(top, BEAT_R + 11));
  if (game.tgt != null && game.view === 'full') {                     // distance control: let go here
    const a = -PH_TOP * game.tgt, q0 = arcAt(a, BEAT_R - 12), q1 = arcAt(a, BEAT_R + 12), lp = arcAt(a, BEAT_R - 22);
    ctx.strokeStyle = '#c9971f'; ctx.lineWidth = 3; line(q0, q1);
    ctx.font = `800 8.5px ${FONT}`; ctx.fillStyle = '#9a6a12'; ctx.textAlign = 'center'; ctx.fillText(`${Math.round(game.tgt * 100)}%`, lp.x, lp.y + 3);
  }
  const pf = Math.min(1, p);
  if (pf <= 0) return;
  ctx.globalAlpha = live ? 1 : 0.35; ctx.lineCap = 'round';
  ctx.strokeStyle = drain ? '#c8563a' : '#3f7d45'; ctx.lineWidth = 8.5; arcStroke(-PH_TOP * pf, 0);
  if (live) { const h = arcAt(-PH_TOP * pf); ell(h.x, h.y, 6.5, 6.5, '#1f3a2a'); ell(h.x - 1.5, h.y - 1.5, 2.5, 2.5, '#cfd6cf'); }   // the clubhead
  ctx.globalAlpha = 1; ctx.lineCap = 'butt';
}
/* the downswing timeline: an arc hugging the top of the power bar, with a playhead that sweeps along it
   exactly on tempo. Each beat is a numbered green circle on the arc whose width is exactly the on-beat
   window: tap while the playhead is inside a circle and the tap is green. (The arc is drawn a little
   magnified round each beat so the circles are big enough to read; the playhead crosses one in the same
   ~40 ms either way.) Gridlines every
   quarter beat. Drag the arc left or right to shape the shot: the beats (and the metronome) slide earlier
   for a draw (red) or later for a fade (blue), and how far says how much it curves. */
function drawBeatBar(now) {
  const show = sw.state !== 'aim' || game.awaitNext || (sw.taps.length > 0 && sw.ghost), n = show ? sw.N : SHOTS[game.shotIdx].beats, d = sw.T.down;
  const pw = sw.state === 'back' ? Math.min(1, swPower(now)) : sw.state === 'aim' ? 1 : Math.min(1, (sw.at && sw.at.power) || 1);
  const cx = ARC.x, cy = ARC.y, R = BEAT_R, A0 = -PH_TOP * clamp(pw, 0.5, 1), TOT = -A0, span = n + 0.5;
  const so = (sw.state === 'down' || show ? sw.shapeOff : shapeOffFor(sw.shape, d)) / d;     // where the shape moved the beats
  // time (in beats) to angle: even, plus a lens at each beat that opens its on-beat window to ~7 units across
  const win = ON_BEAT_MS / d, hT = 7 / R, den = TOT * Math.tanh(1) - 2 * hT * n, lens = den > 0.05 ? Math.max(0, (hT * n - TOT * win) / den) : 0;
  const F = p => { let f = p; for (let k = 1; k <= n; k++) f += lens * Math.tanh((p - k - so) / win); return f; };
  const F0 = F(0), Fn = F(n);
  const ang = p => A0 + TOT * (F(clamp(p, 0, span)) - F0) / (Fn - F0);   // from where you let go down to the last beat, at the very bottom
  const A1 = ang(n + Math.max(0, so) + win * 1.1);                                          // the track ends just past the last beat's circle
  const at = arcAt, arc = arcStroke;
  const scr = p => fromMeter(p);
  const shapeV = show ? so / SHAPE_SHARE : sw.shape, shapeCol = shapeV < 0 ? TAPCOL.early : TAPCOL.late, shapeK = Math.min(1, Math.abs(shapeV));
  ctx.lineCap = 'round';
  ctx.strokeStyle = EDGE; ctx.lineWidth = 17; arc(-PH_TOP, A1);
  ctx.strokeStyle = TRACK; ctx.lineWidth = 13.5; arc(-PH_TOP, A1);
  ctx.lineCap = 'butt'; drawPowerFill(now); ctx.lineCap = 'round';
  // shaped: the track between where the beats were and where they are now takes the shape's colour
  if (shapeK > 0.01) {
    ctx.strokeStyle = mix(TRACK, shapeCol, 0.25 + 0.45 * shapeK); ctx.lineWidth = 13.5;
    for (let k = 1; k <= n; k++) { const a0 = ang(k), a1 = ang(k + so); arc(Math.min(a0, a1), Math.max(a0, a1)); }
  }
  ctx.lineCap = 'butt';
  // gridlines: a fine one every quarter beat, a firmer one on each beat
  for (let q = Math.ceil((0 - so) * 4); q <= Math.floor((span - so) * 4); q++) {
    const p = q / 4 + so, whole = q % 4 === 0, a = ang(p);
    ctx.strokeStyle = whole ? '#2c4a3388' : '#2c4a3333'; ctx.lineWidth = whole ? 1.2 : 0.8;
    line(at(a, R - (whole ? 6.5 : 4)), at(a, R + (whole ? 6.5 : 4)));
  }
  // labels and what the shape is set to
  const canShape = canSetUp() && !fpBig && !cpuTurn();
  ctx.font = `800 8px ${FONT}`; ctx.textAlign = 'center';
  // 0.23: no slider: you shape a shot by dragging the gridlines themselves; the middle says what it's set to
  const sl = { x: cx, y: cy + 22 };        // the shape, under the middle
  const dk = shapeLessonKind(), lessonArrow = dk && sw.state === 'aim' && !game.awaitNext && Math.abs(sw.shape) < 0.05;
  if ((!show || sw.state === 'down') && !lessonArrow) {
    ctx.font = `900 10px ${FONT}`; ctx.fillStyle = Math.abs(sw.shape) > 0.01 ? mix(shapeCol, INK, 0.35) : '#1f3a2a99';
    ctx.fillText(Math.abs(sw.shape) > 0.01 ? shapeName(sw.shape).toUpperCase() : !hasUnlock('shape') ? 'STRAIGHT' : canShape ? '◂ DRAG TO SHAPE ▸' : 'STRAIGHT', sl.x, sl.y);
  }
  // each beat: a numbered circle on the arc, exactly as wide as its on-beat window
  const live = sw.state === 'down';
  for (let k = 1; k <= n; k++) {
    const b = k + so, a = ang(b), p = at(a), zr = R * (ang(b + win) - ang(b - win)) / 2;
    const beatAt = sw.release + sw.shapeOff + k * d, flash = live && metroOn && now >= beatAt && now < beatAt + 110;
    ell(p.x, p.y, zr, zr, flash ? '#e4c487' : '#cfeccf');
    ctx.strokeStyle = '#2f6a3a'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(p.x, p.y, zr, 0, Math.PI * 2); ctx.stroke();
    ctx.textAlign = 'center'; ctx.font = `900 ${clamp(zr * 1.3, 7, 11).toFixed(1)}px ${FONT}`; ctx.fillStyle = '#1f3a2a';
    ctx.fillText(k, p.x, p.y + zr * 0.42);
  }
  // the playhead, sweeping on tempo from the moment you let go
  const ph = live ? (now - sw.release) / d : null;
  if (ph !== null) {
    ctx.lineCap = 'round'; ctx.strokeStyle = '#b8945866'; ctx.lineWidth = 9; if (ph > 0) arc(A0, ang(ph));
    ctx.strokeStyle = '#9a3b1c'; ctx.lineWidth = 2.5; line(at(ang(ph), R - 9), at(ang(ph), R + 9)); ctx.lineCap = 'butt';
  }
  // your taps: a colored marker where the playhead was, with how many ms early (−) or late (+) inside the arc
  if (show) sw.taps.forEach((t, i) => {
    const k = i + 1;
    if (t.missed) { const p = at(ang(k + so), R - 16); ctx.font = `900 12px ${FONT}`; ctx.fillStyle = '#9a3b1c'; ctx.textAlign = 'center'; ctx.fillText('×', p.x, p.y + 4); return; }
    const a = ang(k + so + clamp(t.off / d, -1, 1)), kd = kind(t.off), col = TAPCOL[kd], ink = mix(col, '#10200f', 0.35);
    ctx.strokeStyle = ink; ctx.lineWidth = 2.5; ctx.lineCap = 'round'; line(at(a, R - 7), at(a, R + 7)); ctx.lineCap = 'butt';
    const tip = at(a, R - 9), o = at(a, R - 17), sx = Math.cos(a) * 4, sy = -Math.sin(a) * 4;
    ctx.fillStyle = ink;
    if (settings.colorblind && kd === 'on') { const m = at(a, R - 13); ell(m.x, m.y, 4, 4, ink); }
    else if (settings.colorblind && kd === 'late') { const m = at(a, R - 13); ctx.save(); ctx.translate(m.x, m.y); ctx.rotate(a); ctx.fillRect(-3.5, -3.5, 7, 7); ctx.restore(); }
    else { ctx.beginPath(); ctx.moveTo(tip.x, tip.y); ctx.lineTo(o.x - sx, o.y - sy); ctx.lineTo(o.x + sx, o.y + sy); ctx.fill(); }
    const lp = at(a, R - 25), txt = kd === 'on' ? (Math.round(t.off) === 0 ? '0' : ms(t.off)) : ms(t.off);
    ctx.font = `800 8.5px ${FONT}`; ctx.textAlign = 'center'; ctx.fillStyle = ink; ctx.fillText(txt, lp.x, lp.y + 3);
    if (kd === 'on' && !t.sparkled) {            // a quiet green sparkle for a beat hit right on
      t.sparkled = true; const q = scr(at(a, R));
      burst(q.x, q.y, { n: 7, colors: sparkCols(), speed: 1.1, life: 0.55, shape: 'star', gravity: -0.01, size: 4 });
    }
  });
  // every beat right on: a small celebration
  if (show && sw.taps.length === n && n > 1 && !sw.perfectAt && sw.taps.every(t => !t.missed && kind(t.off) === 'on')) {
    sw.perfectAt = now; danceAt = now; Sound.sparkle(); Sound.groove();
    if (!game.practice && isMe() && !tutDemo()) { bumpStat('perfect'); if (game.mode === 'round') game.roundTempo = (game.roundTempo || 0) + 1; noteTempo(game.roundTempo || 0); }
    for (let j = 0; j <= 16; j++) { const q = scr(at(A0 + TOT * j / 16, R)); burst(q.x, q.y, { n: 2, colors: sparkCols().concat('#ffe9a8'), speed: 1.6, life: 0.9, shape: 'star', gravity: 0.02, size: 5, up: 0.6 }); }
  }
  // 0.17: in the Shape It lesson, an arrow sliding along the arc shows the drag (right for a fade, left for a draw)
  // 0.23: inside the arc, clear of the ruler and the gridlines; the words sit in the middle where the shape name goes
  if (lessonArrow) {
    const sg = dk === 'fade' ? 1 : -1, k = (now % 1600) / 1600, a0 = -0.15 * sg, a1 = a0 + sg * 0.75 * k, rr = R - 26;
    ctx.globalAlpha = Math.sin(Math.PI * Math.min(1, k * 1.2));
    ctx.strokeStyle = '#c9971f'; ctx.lineWidth = 4; ctx.lineCap = 'round'; arc(Math.min(a0, a1), Math.max(a0, a1), rr);
    const tip = at(a1, rr), back = at(a1 - sg * 0.12, rr + 6), back2 = at(a1 - sg * 0.12, rr - 6);
    ctx.fillStyle = '#c9971f'; ctx.beginPath(); ctx.moveTo(tip.x, tip.y); ctx.lineTo(back.x, back.y); ctx.lineTo(back2.x, back2.y); ctx.fill();
    const h = at(a1, R); ell(h.x, h.y, 6, 6, '#c9971f88'); ctx.lineCap = 'butt';
    ctx.globalAlpha = 1; ctx.font = `900 10px ${FONT}`; ctx.fillStyle = '#9a6a12'; ctx.textAlign = 'center';
    ctx.fillText(sg > 0 ? 'DRAG RIGHT ▸' : '◂ DRAG LEFT', sl.x, sl.y);
  }
  if (show && sw.perfectAt && now - sw.perfectAt < 1800) {
    const k = (now - sw.perfectAt) / 1800, pop = elastic(Math.min(1, k * 3)), p = { x: cx, y: cy + 21 };        // 0.25.1: under the power figure, clear of the beats' numbers
    ctx.globalAlpha = k < 0.75 ? 1 : (1 - k) / 0.25;
    ctx.save(); ctx.translate(p.x, p.y); ctx.scale(pop, pop);
    ctx.font = `900 11px ${FONT}`; ctx.textAlign = 'center'; ctx.fillStyle = '#2f6a3a'; ctx.fillText('TEMPO TIME', 0, 0);
    ctx.restore();
    ctx.strokeStyle = `rgba(47,106,58,${0.5 * (1 - k)})`; ctx.lineWidth = 3 + 6 * (1 - k); ctx.lineCap = 'round'; arc(A0, A1); ctx.lineCap = 'butt';
  }
  ctx.globalAlpha = 1;
}
// 0.20: the cancel spot during the backswing (the bottom of the ball, where it says so)
function onCancel(x, y) {
  if (sw.state !== 'back' || game.view === 'putt') return false;
  const m = toMeter(x, y); return Math.hypot(m.x - ARC.x, m.y - (ARC.y + 38)) < 24;
}
function hint(text, y = H - 30, x = W / 2) {
  let fs = minPx(11, 11.5); ctx.font = `800 ${fs}px ${FONT}`; ctx.textAlign = 'center';
  const over = ctx.measureText(text).width / (viewW() * 0.6); if (over > 1) { fs /= over; ctx.font = `800 ${fs}px ${FONT}`; }
  // never run under the hole card at the top right: drop below it if the text would reach it
  const tw = ctx.measureText(text).width;
  if (y < HUD.cardB + 6 && x + tw / 2 > HUD.cardL - 10) y = HUD.cardB + fs * 1.6;
  ctx.lineWidth = fs * 0.27; ctx.lineJoin = 'round'; ctx.strokeStyle = '#1f3a2a99'; ctx.strokeText(text, x, y); ctx.lineJoin = 'miter';
  ctx.fillStyle = '#f4ecd9e0'; ctx.fillText(text, x, y);
}
// practice swings on: say so plainly, with a green edge around the course
function drawPracticeBanner(now) {
  if (!game.practice) return;
  const a = 0.75 + 0.25 * Math.sin(now / 400);
  ctx.save(); ctx.strokeStyle = `rgba(120,220,140,${0.55 * a})`; ctx.lineWidth = 6; ctx.strokeRect(VIEW.x0 + 3, VIEW.y0 + 3, VIEW.x1 - VIEW.x0 - 6, VIEW.y1 - VIEW.y0 - 6); ctx.restore();
  ctx.globalAlpha = a;
  pill('PRACTICE SWING · THE BALL STAYS PUT', (VIEW.x0 + VIEW.x1) / 2, HUD.T + 30, 'center', 13, '#2f6a3add', '#eaffde');
  ctx.globalAlpha = 1;
}
/* the scorecard: cream card stock, green ink and a gold rule, like the card in your back pocket.
   One row of boxes (hole, par, stroke, distance, wind, who's up), the lie written along the bottom. */
function cardBox(x, y, w, h, r = 10) {
  ctx.save(); ctx.shadowColor = '#0006'; ctx.shadowBlur = 12; ctx.shadowOffsetY = 3; rrect(x, y, w, h, r, '#f4ecd9'); ctx.restore();
  ctx.lineWidth = 1.5; ctx.strokeStyle = '#2c4a33'; ctx.beginPath(); ctx.roundRect(x + 0.75, y + 0.75, w - 1.5, h - 1.5, r); ctx.stroke();
  ctx.lineWidth = 1; ctx.strokeStyle = '#b89458'; ctx.beginPath(); ctx.roundRect(x + 4, y + 4, w - 8, h - 8, Math.max(2, r - 4)); ctx.stroke();
}
const CARD_INK = '#1f3a2a', CARD_GOLD = '#8a6a2e';
// the hole card, top right: one row of boxes (hole, stroke, par, and in a match who's up and the score)
function scoreCard(cells, X, Y) {
  const pad = 12, ch = 46, u = HUD.ui;
  cells.forEach(c => { ctx.font = `800 ${c.size || 17}px ${FONT}`; const vw = ctx.measureText(c.value).width; ctx.font = `800 8.5px ${FONT}`; c.w = Math.max(44, vw, ctx.measureText(c.label).width) + 18; });
  const w = cells.reduce((a, c) => a + c.w, 0) + pad * 2 - 12, h = ch + 8, X0 = X === 'R' ? HUD.R - w * u : X;     // 0.23: 'R' hangs it off the right edge
  ctx.save(); ctx.translate(X0, Y); ctx.scale(u, u);
  cardBox(0, 0, w, h);
  let cx = pad - 6;
  cells.forEach((c, i) => {
    if (c.fill) rrect(cx + 2, 8, c.w - 4, ch - 8, 5, c.fill);
    ctx.textAlign = 'center';
    ctx.font = `800 8.5px ${FONT}`; ctx.fillStyle = c.fill ? '#f4ecd9b0' : CARD_GOLD; ctx.fillText(c.label, cx + c.w / 2, 21);
    ctx.font = `800 ${c.size || 17}px ${FONT}`; ctx.fillStyle = c.fill ? '#f4ecd9' : c.color || CARD_INK; ctx.fillText(c.value, cx + c.w / 2, 41);
    if (i < cells.length - 1 && !c.fill && !cells[i + 1].fill) { ctx.strokeStyle = '#2c4a3340'; ctx.lineWidth = 1; line({ x: cx + c.w, y: 12 }, { x: cx + c.w, y: ch - 2 }); }
    cx += c.w;
  });
  ctx.restore();
  HUD.cardL = X0; HUD.cardR = X0 + w * u; HUD.cardB = Y + h * u;
}
function drawHud(putting) {
  const d = game.def, cells = [];
  if (game.mode === 'range' && game.drill) { const D = game.drill; cells.push({ label: game.challenge ? 'CHALLENGE' : 'LESSON', value: (game.challenge ? game.challenge.c.name : game.career ? game.career.ev.name : 'Practice').toUpperCase(), fill: '#2c4a33', size: 14 }, { label: 'GOAL', value: DRILLS[D.kind].goal(D.need).toUpperCase(), size: 11 }, { label: 'DONE', value: `${D.got} / ${D.need}`, color: D.got ? '#2f6a3a' : CARD_INK }); }
  else if (game.mode === 'range') cells.push({ label: 'PRACTICE', value: 'DRIVING RANGE', fill: '#2c4a33' });
  else {
    cells.push({ label: game.holeIdx >= game.regHoles ? 'EXTRA HOLE' : 'HOLE', value: String(holeNum(game.holeIdx)), fill: '#2c4a33' });
    cells.push({ label: 'STROKE', value: String(game.strokes + (gameBusy() || game.awaitNext || (game.players && activeP().scores[game.holeIdx] != null) ? 0 : 1)) });
    cells.push({ label: 'PAR', value: String(d.par) });
    if (game.players && game.players.length > 1) {
      const P = activeP();
      cells.push({ label: 'UP NOW', value: P.name.split(' ')[0].toUpperCase(), size: 14, color: P.cpu ? '#8a3a22' : '#2f6a3a' });
      if (isSkins()) { const s = skinsTally(); cells.push({ label: s.carry ? `SKINS · ${s.carry} CARRY` : 'SKINS', value: `${s.me}–${s.them}`, size: 14 }); }
      else if (game.career && isMatchEv(game.career.ev)) { const t = matchTally(), m = t.me - t.them; cells.push({ label: matchDormie(t) ? 'DORMIE' : 'MATCH', value: m === 0 ? 'A/S' : m > 0 ? `${m} UP` : `${-m} DN`, size: 14 }); }
    }
  }
  scoreCard(cells, 'R', HUD.T);
}
/* ---------- the lie panel, bottom middle: how the ball sits, how far it will go from there, the wind and
   the distance to the pin, all in one place ---------- */
const LP_W = 290, LP_H = 66;
const LP2_W = 214, LP2_H = 80, LP2_K = 1.12;      // 0.21: narrower, one card with the club box on top      // the full-swing lie panel, bottom right (its own units, drawn at LP2_K × the HUD scale)
function liePanelBox(putting) {
  if (!putting && HUD.lp) return HUD.lp;
  const u = HUD.ui, w = LP_W * u, h = LP_H * u;      // 0.20: putting, it sits bottom right
  return { x: HUD.R - w, y: HUD.B - h, w, h, u };
}
const isNative = (lie, sev) => lie === 'rough' && sev >= 0.72;
const LIE_ART = { tee: ['#82b158', '#6c9a47'], fairway: ['#82b158', '#6c9a47'], fringe: ['#78a84f', '#62903f'], green: ['#8fc062', '#7aac53'],
  rough: ['#5f8a3c', '#4a7030'], native: ['#b3a46c', '#8f8452'], bunker: ['#e8dab2', '#cbb98b'] };
// a close-up of the ball where it lies: up on a tee, neat on short grass, down in the rough, in the sand
function drawLieArt(x, y, w, h, lie, sev) {
  const key = isNative(lie, sev) ? 'native' : LIE_ART[lie] ? lie : 'rough', [c0, c1] = LIE_ART[key];
  ctx.save(); ctx.beginPath(); ctx.roundRect(x, y, w, h, 7); ctx.clip();
  const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, c1); g.addColorStop(1, c0);
  ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
  const R = rng(lie.length * 97 + Math.round(sev * 10)), gy = y + h * 0.72, r = h * 0.2, bx = x + w / 2;
  if (lie === 'tee') drawTeeScene(x, y, w, h, gy, r);
  const blades = (n, len, col, y0 = gy) => { ctx.strokeStyle = col; ctx.lineWidth = Math.max(1, w / 60); ctx.lineCap = 'round';
    for (let i = 0; i < n; i++) { const px = x + R() * w, l = len * (0.6 + 0.6 * R()), lean = (R() - 0.5) * l * 0.6, py = y0 + R() * (y + h - y0); ctx.beginPath(); ctx.moveTo(px, py); ctx.quadraticCurveTo(px + lean * 0.3, py - l * 0.6, px + lean, py - l); ctx.stroke(); } ctx.lineCap = 'butt'; };
  let by = gy - r;
  if (lie === 'tee') by = gy - r - h * 0.2;
  if (lie === 'bunker') by = gy - r + r * (0.35 + 1.1 * sev);
  if (lie === 'rough') by = gy - r + r * 0.9 * sev;
  if (lie === 'tee') drawTeePeg(x, y, w, h, bx, by, r, gy);
  if (lie === 'bunker') { ell(bx, gy + r * 0.3, r * (1.6 + sev), r * 0.5, '#c8b386'); for (let i = 0; i < 40; i++) ell(x + R() * w, y + R() * h, 0.8, 0.8, '#b8a57a'); }
  else if (lie === 'green' || lie === 'fringe' || lie === 'fairway') blades(lie === 'green' ? 20 : 40, h * (lie === 'fringe' ? 0.12 : 0.07), c1, gy - h * 0.1);
  // the ball, with a soft shadow (on the turf below when it's up on a tee)
  if (lie !== 'tee') ell(bx + r * 0.3, by + r * 0.95, r * 1.05, r * 0.3, '#00000040');
  const bg = ctx.createRadialGradient(bx - r * 0.35, by - r * 0.35, r * 0.1, bx, by, r); bg.addColorStop(0, '#ffffff'); bg.addColorStop(1, '#d9d6cc');
  ctx.fillStyle = bg; ctx.beginPath(); ctx.arc(bx, by, r, 0, 7); ctx.fill();
  for (let i = 0; i < 40; i++) {                    // dimples: faint, and only in the shaded side
    const a = i * 2.39996, q = Math.sqrt((i + 0.5) / 40) * r * 0.88, dx = Math.cos(a) * q, dy = Math.sin(a) * q;
    const sh = clamp((dx + dy) / r + 0.35, 0, 1);
    if (sh > 0.05) ell(bx + dx, by + dy, r * 0.055, r * 0.055, `rgba(60,60,50,${0.1 * sh})`);
  }
  if (lie === 'tee') {                              // tee-box grass, cut short and thick, in front of the peg
    blades(70, h * 0.07, '#4f7f30', gy - r * 0.05);
    blades(50, h * 0.06, '#8dbf5f', gy + r * 0.1);
  }
  if (lie === 'bunker') { ctx.fillStyle = c0; ctx.fillRect(x, gy + r * 0.05 - r * 0.2 + (1 - sev) * r * 0.5, w, h); for (let i = 0; i < 30; i++) ell(x + R() * w, gy + R() * (h * 0.3), 0.8, 0.8, '#b8a57a'); }
  if (lie === 'rough') blades(Math.round(55 + 60 * sev), h * (0.35 + 0.35 * sev), isNative(lie, sev) ? '#cbbd82' : '#3f6a2c', gy - r * 1.2);
  if (lie === 'rough') blades(30, h * 0.3, isNative(lie, sev) ? '#a89a62' : '#6b9a46', gy - r * 0.6);
  ctx.restore();
  ctx.strokeStyle = '#2c4a33'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.roundRect(x, y, w, h, 7); ctx.stroke();
}
// the tee box up close: mown stripes, a hazy far edge, and a wooden peg pushed into the turf with the ball in its cup
// 0.19: looking down the hole from the tee, low to the ground: sky, a far line of Maine pines, the fairway
// running away from you, then the tee box itself, mown in stripes, coming up to the peg
function drawTeeScene(x, y, w, h, gy, r) {
  const R = rng(7 + (game.holeIdx || 0) * 13), hz = y + h * 0.36, wet = weather.k === 'rain', dull = weather.k === 'cloudy' || wet;
  const sky = ctx.createLinearGradient(0, y, 0, hz);
  sky.addColorStop(0, wet ? '#8a96a0' : dull ? '#a9b6c2' : '#7fb2de'); sky.addColorStop(1, wet ? '#b9c1c6' : dull ? '#d3d9dc' : '#d6e8f2');
  ctx.fillStyle = sky; ctx.fillRect(x, y, w, hz - y + 1);
  if (!wet) for (let i = 0; i < 3; i++) { const cx = x + R() * w, cy = y + h * (0.06 + R() * 0.12), s = w * (0.06 + R() * 0.06);
    ell(cx, cy, s, s * 0.32, '#ffffff8c'); ell(cx + s * 0.5, cy - s * 0.12, s * 0.6, s * 0.3, '#ffffff80'); }
  // two rows of pines: a hazy far one, and a darker nearer one, their tops ragged
  [[hz - h * 0.02, h * 0.13, dull ? '#71857a' : '#6f8f83', 26], [hz + h * 0.015, h * 0.1, '#2f4d33', 34]].forEach(([base, ht, col, n]) => {
    ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(x, base + h * 0.04);
    for (let i = 0; i <= n; i++) { const px = x + (i / n) * w, t = ht * (0.55 + R() * 0.6); ctx.lineTo(px - w / n * 0.5, base - t * 0.35); ctx.lineTo(px, base - t); }
    ctx.lineTo(x + w, base + h * 0.04); ctx.closePath(); ctx.fill();
  });
  // the fairway going away (narrowing to the horizon), with rough either side, then the tee box up close
  const ground = ctx.createLinearGradient(0, hz, 0, y + h); ground.addColorStop(0, '#5d8442'); ground.addColorStop(1, '#4f7a35');
  ctx.fillStyle = ground; ctx.fillRect(x, hz + h * 0.03, w, h);
  const fw = ctx.createLinearGradient(0, hz, 0, gy); fw.addColorStop(0, '#8db463'); fw.addColorStop(1, '#79a553');
  ctx.fillStyle = fw; ctx.beginPath(); ctx.moveTo(x + w * 0.44, hz + h * 0.03); ctx.lineTo(x + w * 0.56, hz + h * 0.03);
  ctx.lineTo(x + w * 0.95, gy - r * 1.3); ctx.lineTo(x + w * 0.05, gy - r * 1.3); ctx.closePath(); ctx.fill();
  const tb = gy - r * 1.3, tee = ctx.createLinearGradient(0, tb, 0, y + h); tee.addColorStop(0, '#7fae55'); tee.addColorStop(1, '#5f9139');
  ctx.fillStyle = tee; ctx.fillRect(x, tb, w, y + h - tb);
  for (let i = 0; i < 7; i++) if (i % 2) { ctx.fillStyle = '#ffffff14'; ctx.beginPath();          // mower stripes, in perspective
    ctx.moveTo(x + w * (0.3 + i * 0.06), tb); ctx.lineTo(x + w * (0.3 + (i + 1) * 0.06), tb);
    ctx.lineTo(x + w * (-0.4 + (i + 1) * 0.26), y + h); ctx.lineTo(x + w * (-0.4 + i * 0.26), y + h); ctx.closePath(); ctx.fill(); }
  const haze = ctx.createLinearGradient(0, hz - h * 0.12, 0, hz + h * 0.08); haze.addColorStop(0, '#ffffff00'); haze.addColorStop(0.6, '#ffffff22'); haze.addColorStop(1, '#ffffff00');
  ctx.fillStyle = haze; ctx.fillRect(x, hz - h * 0.12, w, h * 0.2);
}
function drawTeePeg(x, y, w, h, bx, by, r, gy) {
  ell(bx + r * 0.7, gy + r * 0.1, r * 1.1, r * 0.22, '#00000026');             // ball and peg shadow on the turf
  ctx.fillStyle = '#00000018'; ctx.fillRect(x, gy - r * 0.05, w, h);            // the turf the peg is pushed into
  const top = by + r * 0.9, neck = top + r * 0.42, wood = ctx.createLinearGradient(bx - r * 0.5, 0, bx + r * 0.5, 0);
  wood.addColorStop(0, '#d8bf86'); wood.addColorStop(0.4, '#f6e9c4'); wood.addColorStop(1, '#b99a5c');
  ctx.fillStyle = wood; ctx.beginPath();
  ctx.moveTo(bx - r * 0.55, top); ctx.lineTo(bx + r * 0.55, top);                // the cup, flaring out under the ball
  ctx.quadraticCurveTo(bx + r * 0.2, top + r * 0.12, bx + r * 0.15, neck);
  ctx.lineTo(bx + r * 0.1, gy + r * 0.3); ctx.lineTo(bx - r * 0.1, gy + r * 0.3);   // the shaft, tapering into the ground
  ctx.lineTo(bx - r * 0.15, neck); ctx.quadraticCurveTo(bx - r * 0.2, top + r * 0.12, bx - r * 0.5, top);
  ctx.fill();
  ctx.strokeStyle = '#8a6a3a66'; ctx.lineWidth = 0.8; ctx.stroke();
  ell(bx, top, r * 0.55, r * 0.1, '#c9ad72');                                    // the rim of the cup
}
function slopeWords() {
  if (game.lie === 'tee' || game.lie === 'green' || !game.def || game.def.isRange) return '';
  const sl = slopeAt(game.def, game.ball, game.heading + sw.aim), w = [];
  if (sl.up > 0.035) w.push('UPHILL'); else if (sl.up < -0.035) w.push('DOWNHILL');
  if (sl.side > 0.035) w.push('ABOVE FEET'); else if (sl.side < -0.035) w.push('BELOW FEET');
  return w.join(', ');
}
function lieWords(lie, sev, putting) {
  const sw0 = putting ? '' : slopeWords(), name = (isNative(lie, sev) ? 'NATIVE GRASS' : LIE_NAME[lie] || 'LIE') + (sw0 ? ` · ${sw0}` : ''), tag = lieTag(lie, sev);
  if (putting) return [name, lie === 'green' ? 'PUTT' : `${Math.round(puttLieK() * 100)}% OF THE STROKE`];
  const m = lieMod(lie, game.club, sev);
  return [name, `${tag ? tag + ' · ' : ''}${liePct(m)} DISTANCE${m.apex < 0.8 ? ' · LOW' : ''}`];
}
// a little picture of the day's weather
function wxIcon(x, y, k) {
  ctx.save(); ctx.translate(x, y); ctx.lineWidth = 1.4;
  if (k === 'sunny' || k === 'fair') {
    ctx.fillStyle = '#e8b53a'; ctx.beginPath(); ctx.arc(0, 0, 4, 0, 7); ctx.fill(); ctx.strokeStyle = '#e8b53a';
    if (k === 'sunny') for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; line({ x: Math.cos(a) * 6, y: Math.sin(a) * 6 }, { x: Math.cos(a) * 8, y: Math.sin(a) * 8 }); }
  }
  if (k !== 'sunny') {
    const c = k === 'rain' ? '#7d8a96' : '#a7afb4', dx = k === 'fair' ? 4 : 0;
    ctx.fillStyle = c; [[-3 + dx, 1, 3.5], [1 + dx, -1, 4.5], [5 + dx, 1.5, 3]].forEach(([a, b, r]) => { ctx.beginPath(); ctx.arc(a, b, r, 0, 7); ctx.fill(); });
    if (k === 'rain') { ctx.strokeStyle = '#4f86b8'; for (const a of [-3, 1, 5]) line({ x: a, y: 6 }, { x: a - 1.5, y: 10 }); }
  }
  ctx.restore();
}
// the full-swing lie panel, under the meter: the lie on top; to the pin, the wind and the weather below
// 0.21: one card, bottom left: the club and shot (HTML) along its top, then the lie with its picture, then a
// strip of three readings (to the pin, the wind, the weather), each centred in its own cell
function drawLiePanel2() {
  const d = game.def, P = liePanelBox(false), u = P.u, W2 = LP2_W;
  const lie = game.lie, sev = game.lieSev, m = lieMod(lie, game.club, sev);
  const top = (HUD.dockPx || 46) / BOARD.s / u;         // the club box, in the card's units
  ctx.save(); ctx.translate(P.x, P.y); ctx.scale(u, u);
  cardBox(0, -top, W2, LP2_H + top, 12);
  ctx.strokeStyle = '#2c4a3330'; ctx.lineWidth = 1; line({ x: 10, y: 0.5 }, { x: W2 - 10, y: 0.5 });
  drawLieArt(10, 7, 46, 34, lie, sev);
  const [l1, l2] = lieWords(lie, sev, false), room = W2 - 66 - 10;
  ctx.textAlign = 'left';
  ctx.font = `900 13.5px ${FONT}`; ctx.fillStyle = CARD_INK; ctx.fillText(l1, 66, 22, room);
  let parts = l2.split(' · '); ctx.font = `700 8px ${FONT}`;
  const fits = () => ctx.measureText(parts.join(' · ')).width <= room;
  if (!fits()) parts = parts.filter(t => t !== 'LOW');
  if (!fits()) parts = parts.filter(t => t.includes('DISTANCE'));
  ctx.fillStyle = m && m.lo < 0.97 ? '#9a3b1c' : '#1f3a2aaa'; ctx.fillText(parts.join(' · '), 66, 35, room);
  // the readings strip, on a faint tint
  const sy = 47, sh = LP2_H - sy - 6, cw = (W2 - 16) / 3;
  rrect(8, sy, W2 - 16, sh, 6, '#2c4a3312');
  ctx.strokeStyle = '#2c4a3326'; line({ x: 8 + cw, y: sy + 5 }, { x: 8 + cw, y: sy + sh - 5 }); line({ x: 8 + 2 * cw, y: sy + 5 }, { x: 8 + 2 * cw, y: sy + sh - 5 });
  const mid = k => 8 + cw * (k + 0.5), g = windGuess();
  ctx.textAlign = 'center'; ctx.font = `800 6.2px ${FONT}`; ctx.fillStyle = CARD_GOLD;
  ctx.fillText(d.pin ? 'TO THE PIN' : 'TARGET', mid(0), sy + 9); ctx.fillText('WIND', mid(1), sy + 9); ctx.fillText(weather.name, mid(2), sy + 9);
  const vy = sy + sh - 6;
  ctx.font = `900 11px ${FONT}`; ctx.fillStyle = CARD_INK; ctx.fillText(d.pin ? `${Math.round(distToPin())} yds` : '–', mid(0), vy);
  const wt = g.mph ? `${g.mph} mph` : 'calm'; ctx.font = `800 10px ${FONT}`; const ww = ctx.measureText(wt).width + (g.mph ? 13 : 0);
  if (g.mph) windArrow(mid(1) - ww / 2 + 4, vy - 3.5, 4.5, g.a, '#2f6a3a');
  ctx.textAlign = 'left'; ctx.fillText(wt, mid(1) - ww / 2 + (g.mph ? 13 : 0), vy);
  ctx.font = `800 8px ${FONT}`; const gt = weather.ground, gw = ctx.measureText(gt).width + 13;
  ctx.save(); ctx.translate(mid(2) - gw / 2 + 4, vy - 3); ctx.scale(0.62, 0.62); wxIcon(0, 0, weather.k); ctx.restore();
  ctx.fillStyle = weather.k === 'rain' ? '#2f5f8a' : weather.k === 'sunny' ? '#9a6a12' : CARD_INK; ctx.fillText(gt, mid(2) - gw / 2 + 13, vy);
  ctx.restore();
}
function drawLiePanel(putting) {
  if (!putting) return drawLiePanel2();
  const d = game.def, P = liePanelBox(putting), u = P.u;
  const lie = putting ? lieAt(d, pt.pos.x, pt.pos.y) : game.lie, sev = putting ? lieSevAt(lie, pt.pos) : game.lieSev;
  ctx.save(); ctx.translate(P.x, P.y); ctx.scale(u, u);
  cardBox(0, 0, LP_W, LP_H, 10);
  drawLieArt(9, 9, 64, LP_H - 18, lie, sev);
  const [l1, l2] = lieWords(lie, sev, putting), m = putting ? null : lieMod(lie, game.club, sev);
  ctx.textAlign = 'left';
  ctx.font = `800 8.5px ${FONT}`; ctx.fillStyle = CARD_GOLD; ctx.fillText('LIE', 82, 21);
  // the right column (to the pin, and the wind) starts at rx: the lie words must stop short of it
  const rx = 202, room = rx - 14 - 82;
  ctx.font = `900 14px ${FONT}`; ctx.fillStyle = CARD_INK; ctx.fillText(l1, 82, 38, room);
  // the second line keeps the distance: if it's too long it drops "LOW", then the "sitting down" tag, then shrinks a little
  let parts = l2.split(' · '); ctx.font = `800 9.5px ${FONT}`;
  const fits = () => ctx.measureText(parts.join(' · ')).width <= room;
  if (!fits()) parts = parts.filter(t => t !== 'LOW');
  if (!fits()) parts = parts.filter(t => t.includes('DISTANCE'));
  ctx.fillStyle = m && m.lo < 0.97 ? '#9a3b1c' : '#1f3a2acc'; ctx.fillText(parts.join(' · '), 82, 53, room);
  ctx.strokeStyle = '#2c4a3340'; ctx.lineWidth = 1; line({ x: rx - 8, y: 12 }, { x: rx - 8, y: LP_H - 12 });
  ctx.font = `800 8.5px ${FONT}`; ctx.fillStyle = CARD_GOLD;
  if (d.pin) {
    ctx.fillText(putting ? 'TO THE HOLE' : 'TO THE PIN', rx, 21);
    const far = putting ? `${Math.max(1, Math.round(Math.hypot(d.pin.x - pt.pos.x, d.pin.y - pt.pos.y) * 3))} ft` : `${Math.round(distToPin())} yds`;
    ctx.font = `900 14px ${FONT}`; ctx.fillStyle = CARD_INK; ctx.fillText(far, rx, 37);
  }
  if (!putting) {
    const g = windGuess(), wy = d.pin ? 54 : 40;
    if (!d.pin) { ctx.fillText('WIND', rx, 21); }
    if (g.mph) windArrow(rx + 8, wy - 4, 7, g.a, '#2f6a3a');
    ctx.font = `800 11px ${FONT}`; ctx.fillStyle = CARD_INK; ctx.fillText(g.mph ? `${g.mph} mph` : 'calm', rx + (g.mph ? 20 : 0), wy);
  }
  ctx.restore();
}
// between shots: a close look at the ball where it came to rest, then it settles into the lie panel
const LIE_SHOW_MS = 1700;
function drawLiePreview(now) {
  const L = game.lieShow;
  if (!L || game.view !== 'full' || fpBig) return;
  const t = now - L.t0;
  if (t > LIE_SHOW_MS) { game.lieShow = null; return; }
  const P = liePanelBox(false), k = t / LIE_SHOW_MS, fly = clamp((k - 0.72) / 0.28, 0, 1), e = easeOut(fly);
  const W0 = 240, H0 = 170, cx = (VIEW.x0 + VIEW.x1) / 2, cy = (VIEW.y0 + VIEW.y1) / 2 - 20;
  const tx = P.x + 36 * P.u, ty = P.y + 26 * P.u, sc = lerp(HUD.ui, 56 * P.u / W0, e);
  const x = lerp(cx, tx, e), y = lerp(cy, ty, e);
  ctx.globalAlpha = clamp(t / 180, 0, 1) * (1 - 0.6 * fly);
  ctx.save(); ctx.translate(x, y); ctx.scale(sc, sc);
  cardBox(-W0 / 2 - 10, -H0 / 2 - 10, W0 + 20, H0 + 46, 12);
  drawLieArt(-W0 / 2, -H0 / 2, W0, H0, L.lie, L.sev);
  const [l1, l2] = lieWords(L.lie, L.sev, false);
  ctx.textAlign = 'center'; ctx.font = `900 15px ${FONT}`; ctx.fillStyle = CARD_INK; ctx.fillText(l1, 0, H0 / 2 + 20);
  ctx.font = `800 10px ${FONT}`; ctx.fillStyle = CARD_GOLD; ctx.fillText(l2, 0, H0 / 2 + 33);
  ctx.restore(); ctx.globalAlpha = 1;
}
