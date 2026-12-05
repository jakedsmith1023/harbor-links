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
const noDriver = () => (game.lie === 'rough' && game.lieSev > 0.45) || game.lie === 'bunker';
const AIM_STEP = Math.PI / 180, AIM_MAX = Math.PI / 3;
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
function startRound(courseKey = 'meadow', players, range) {
  const c = COURSES[courseKey] || COURSES.harbor, [h0, hn] = range || [0, c.holes.length];
  players = (players || [{ name: playerName(), look: playerLook(), me: true }]).map(p => Object.assign({}, p, { scores: [] }));
  // holes is a copy: a halved match adds sudden-death holes to the end of it
  Object.assign(game, { mode: 'round', course: c, holes: c.holes.slice(h0, h0 + hn), holeBase: h0, regHoles: hn, roundTempo: 0, players, turn: 0, scores: players[0].scores, teeOrder: null });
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
  showWord(sd ? 'SUDDEN DEATH' : `HOLE ${holeNum(i)}`, sd ? '#ffd07a' : '#ffffff', 'pop', { size: sd ? 60 : 76 });
  setSub(`PAR ${d.par} · ${d.yards} YDS${game.players.length > 1 ? ` · ${activeP().name.toUpperCase()} HAS THE HONOR` : ''}`);
  if (game.holes[i + 1]) setTimeout(() => { if (game.def === d) turfFor(game.holes[i + 1]); }, 1500);     // ready the next hole
}
// a player steps up to their ball (on the tee, or wherever they lie)
function startTurn(k) {
  loadTurn(k);
  Object.assign(game, { view: 'full', waiting: false, awaitNext: false, cpuAt: 0 });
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
  showWord(P.name.toUpperCase(), '#e4c487', 'pop', { size: 52 });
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
  if (game.mode === 'round' && club === undefined && game.lie !== 'green' && distToPin() < 40) { setShot(3, true); setClub(bagNear(clamp(Math.round(7 + distToPin() / 12), 7, 12)), true); }
  else if (club === undefined) setShot(0, true);
  syncControls();
  aimCamera(snap);
  game.lockUntil = performance.now() + LOCK_MS;      // a beat to settle before the next swing can start
}
const distToPin = () => game.def.pin ? Math.hypot(game.def.pin.x - game.ball.x, game.def.pin.y - game.ball.y) : 0;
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
  if (i === 0 && noDriver() && game.view !== 'putt') { if (!force) toast(game.lie === 'bunker' ? 'NO DRIVER FROM THE SAND' : 'TOO HEAVY A LIE FOR DRIVER'); i = bagStep(0, 1); }
  game.club = i;
  $('clubName').textContent = CLUBS[i].n;
  $('clubCarry').textContent = CLUBS[i].putter ? '' : clubCarry(i) + ' yds';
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
  if (!hasUnlock('shape')) { if (!quiet) toast('SHAPING UNLOCKS IN SKILL CHALLENGES'); v = 0; }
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
  if (!hasUnlock('ballpos')) { if (loud) toast('BALL POSITION UNLOCKS IN SKILLS'); v = 0; }
  game.ballPos = clamp(v, -1, 1);
  const b = $('ballName'); if (b) b.textContent = BALL_POS[game.ballPos + 1];
  const btn = $('ballBtn'); if (btn) btn.hidden = !hasUnlock('ballpos');
  if (loud) { toast(game.ballPos > 0 ? 'BALL FORWARD · HIGHER, LANDS SOFT' : game.ballPos < 0 ? 'BALL BACK · LOWER, RUNS OUT' : 'BALL IN THE MIDDLE'); aimCamera(false); }
}
const cycleBallPos = () => setBallPos(game.ballPos >= 1 ? -1 : (game.ballPos || 0) + 1, true);

/* ---------- input ---------- */
function gameKeyDown(e, now) {
  const k = e.key.toLowerCase();
  if (cpuTurn()) {                                                    // their shot: watch, Skip, or press Enter twice to jump to where it ends up
    if (k.startsWith('arrow') || e.key === 'Enter') e.preventDefault();
    if (e.key === 'Enter' && !e.repeat) { if (now - (game.lastEnter || 0) < DOUBLE_MS) { game.lastEnter = 0; skipShot(now); } else game.lastEnter = now; }
    return;
  }
  // between shots: a short pause after the ball stops before Enter moves on, so a press meant for the
  // last shot can't skip ahead (or start the next swing by accident)
  if (k === 'm' && !e.repeat && canMulligan()) { useMulligan(); return; }
  if (e.key === 'Enter' && game.awaitNext) { e.preventDefault(); if (!e.repeat && game.awaitSeen && now - game.awaitSeen > AWAIT_MS) nextShot(now); return; }
  if (k === 'i' && !e.repeat && ins.card) { ins.open = !ins.open; return; }
  if (k === 'p' && !e.repeat) { if (canPick() || sw.state === 'practice') setPractice(!game.practice); return; }
  if (game.view === 'putt') return puttKeyDown(e, now);
  if (k === 'v' && !e.repeat) { fpBig = !fpBig; return; }
  if (k === 'q' && !e.repeat) { setShot(game.shotIdx + 1); return; }
  if (k === 'b' && !e.repeat) { cycleBallPos(); return; }
  if ((k === 'z' || k === 'x') && !e.repeat) { if (canSetUp() && !hasUnlock('shape')) { toast('SHAPING UNLOCKS IN SKILL CHALLENGES'); return; } if (canSetUp()) { sw.shapeSteps = (sw.shapeSteps || 0) + (k === 'z' ? -1 : 1); snapShape(); aimCamera(false); } return; }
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
  if (pt.state === 'back') pt.state = 'aim';
  pt.turn = 0;
}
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
    if (game.view === 'putt' && pt.state === 'aim') cpuPutt(now);
    else if (game.view !== 'putt' && canSetUp()) cpuSwing(now);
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
function nextShot(now) {
  if (game.challenge && game.challenge.next) return game.challenge.next(now);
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
function worldFns() { const d = game.def; return { lie: (x, y) => lieAt(d, x, y), trees: (d.trees || []).concat(d.forest || []), pin: d.pin, net: d.net, grad: d.pin && d.slope ? (x, y) => greenGrad(d, x, y) : null }; }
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
  Sound.strike(s.pure);
}
function onRest(now) {
  const s = sw.shot;
  sw.state = 'rest';
  if (s.restLie === 'water') { const p = iso(s.rest.x, s.rest.y); burst(p.x, p.y, { n: 30, colors: ['#d8ecf5', '#ffffff', '#8fb8cc'], speed: 4, life: 0.9, shape: 'dirt', gravity: 0.2, size: 5, up: 4 }); Sound.splash(); }
  if (game.mode === 'range') {
    game.history.push(s.rest); if (game.history.length > 15) game.history.shift();
    if (s.restLie === 'water') stunFish(s.rest, now);
    drillShot(s, now);
    insightRest(s, s.net ? 'Caught by the net at the back of the range' : s.restLie === 'water' ? 'Splashed into the lake (sorry, fish)' : null);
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
    note = s.restLie === 'water' ? 'In the water: +1 stroke, play it again' : 'Out of bounds: +1 stroke, play it again';
  } else {
    game.ball = Object.assign({}, s.rest);
    const sev = lieSevAt(s.restLie, s.rest), m = lieMod(s.restLie, game.club, sev), tag = lieTag(s.restLie, sev).toLowerCase();
    note = s.restLie === 'green' ? 'On the green' : `Now in the ${s.restLie}${tag ? `, ${tag}` : ''}${m.lo < 1 ? ` (${liePct(m)} distance with this club)` : ''}`;
  }
  insightRest(s, note);
  game.awaitNext = true;
}
/* ---------- mulligans: bought in the Pro Shop, they take a shot back (not in Hole of the Day or Head to Head) ---------- */
const mulliganOk = () => game.mode === 'round' && !game.hotd && !game.h2h && !tut.on;
const canMulligan = () => mulliganOk() && game.awaitNext && game.view === 'full' && sw.shot && !sw.shot.holed && game.preShot && isMe() && profile.mulligans > 0;
function useMulligan() {
  const p = game.preShot; if (!p) return;
  profile.mulligans--; writeSave(); if (game.shotLog) game.shotLog.pop();
  game.awaitNext = false; insightClear(); game.preShot = null;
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
  if (me) bumpStat('holes');
  game.statNote = '';
  const coins = me ? noteHole(game.strokes, diff) : 0;
  const [text, color] = scoreLook(game.strokes, diff);
  later(now, 700, t => {
    const great = diff < 0 || game.strokes === 1;
    showWord(text, color, 'score', { y: H / 2 - 40, size: text.length > 8 ? 84 : 110, confetti: great && me });
    setSub(`${many ? P.name.toUpperCase() + ' · ' : ''}${game.strokes} STROKE${game.strokes > 1 ? 'S' : ''}${me ? ` · +${coins} COINS` : ''}${me && game.statNote ? ` · ${game.statNote}` : ''}`);
    if (great) (me ? Sound.fanfare() : Sound.sparkle()); else if (diff === 0) Sound.sparkle(); else Sound.aw();
    later(t, 2600, now2 => {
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
function gameUpdate(now, dt) {
  const e = Math.min(1, dt * 3.5);
  cam.bx += (camT.bx - cam.bx) * e; cam.by += (camT.by - cam.by) * e;
  cam.heading += angDiff(cam.heading, camT.heading) * e; cam.S += (camT.S - cam.S) * e;
  if (game.skip && game.waiting) game.nextAt = Math.min(game.nextAt, now);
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
  if (game.mode === 'range') { updateNpcs(now); updateFish(now, dt); }
  updateSeeds(dt);
}

/* ---------- drawing: the isometric view ---------- */
const isoPts = pts => pts.map(p => iso(p.x, p.y));
const FP_INSET = { x: 16, y: 412, w: 280, h: 172 };
/* Where everything sits, in board units, measured from the edges of the screen (not the board), so the
   panels stay in the corners on any shape of screen: the menu buttons (HTML) top left with the power meter
   card under them (the club and shot-type dock, HTML, in its foot) and the golfer's view under that; the
   hole card top right with the shot card under it; the lie, wind and weather panel bottom right. */
const HUD = { L: 16, T: 12, R: W - 16, B: H - 12, cardL: W, cardB: 0, key: '', gx: 0, gy: 0, bs: 1, ui: 1 };
const METER = { x0: -92, x1: 92, y0: -272, y1: 12 };     // the meter card around the bar and arc, in its own units
function layoutHud() {
  const k = 1 / BOARD.s;
  HUD.L = VIEW.x0 + (14 + (BOARD.sal || 0)) * k; HUD.R = VIEW.x1 - (14 + (BOARD.sar || 0)) * k;
  HUD.T = VIEW.y0 + 10 * k; HUD.B = VIEW.y1 - 10 * k;
  HUD.ui = Math.max(1, 0.92 / BOARD.s);                     // on small screens the cards keep a readable size
  // the club and shot dock (HTML) sits at the bottom; its real height is read now and then
  const t = performance.now();
  if (!HUD.dockAt || t - HUD.dockAt > 500) { const e = $('dock'); HUD.dockAt = t; if (e && e.offsetHeight) HUD.dockPx = e.offsetHeight; }
  // the club and shot controls sit inside the meter's own card, under the bar: one card for the whole swing.
  // The card fills the left column, between the menu buttons and the golfer's view, scaled to fit exactly
  const pad = 10 / BOARD.s, gap = 10 / BOARD.s, dockH = (HUD.dockPx || 90) / BOARD.s + pad;
  FP_INSET.x = HUD.L; FP_INSET.y = HUD.B - FP_INSET.h;
  const cardTop = HUD.T + 42 / BOARD.s, cardFoot = FP_INSET.y - gap;
  HUD.bs = clamp((cardFoot - dockH - cardTop) / (METER.y1 - METER.y0), 0.5, 1.15);
  HUD.gx = FP_INSET.x + FP_INSET.w / 2; HUD.gy = cardFoot - dockH - METER.y1 * HUD.bs;
  HUD.cardBot = (cardFoot - HUD.gy) / HUD.bs;                  // the card's foot, in meter units
  HUD.mx = Math.max(METER.x1, FP_INSET.w / 2 / HUD.bs);         // its half width: as wide as the golfer's view
  // the lie, wind and weather panel: bottom right, a size up from the old one
  const lu = HUD.ui * LP2_K;
  HUD.lp = { x: HUD.R - LP2_W * lu, y: HUD.B - LP2_H * lu, w: LP2_W * lu, h: LP2_H * lu, u: lu };
  const aw = Math.round(FP_INSET.w * BOARD.s);
  const ax = Math.round(BOARD.x + HUD.gx * BOARD.s);
  const aimX = Math.round(BOARD.x + ((FP_INSET.x + FP_INSET.w + HUD.lp.x) / 2) * BOARD.s), dockB = Math.round((VIEW.y1 - cardFoot) * BOARD.s);
  const key = ax + '|' + aimX + '|' + aw + '|' + dockB;
  if (key !== HUD.key) { HUD.key = key; const r = document.documentElement.style; r.setProperty('--axX', ax + 'px'); r.setProperty('--aimX', aimX + 'px'); r.setProperty('--axW', aw + 'px'); r.setProperty('--dockB', dockB + 'px'); }
}
const toMeter = (x, y) => ({ x: (x - HUD.gx) / HUD.bs, y: (y - HUD.gy) / HUD.bs });
const fromMeter = p => ({ x: HUD.gx + p.x * HUD.bs, y: HUD.gy + p.y * HUD.bs });
// the HUD's own corners: clicks there don't aim
function inHud(x, y) {
  const m = toMeter(x, y), lp = liePanelBox(game.view === 'putt');
  return (x > HUD.cardL && y < HUD.cardB) || (Math.abs(m.x) < (HUD.mx || METER.x1) && m.y > METER.y0 && m.y < (HUD.cardBot || METER.y1)) || (x > lp.x && x < lp.x + lp.w && y > lp.y);
}
// is (x, y) on the beat arc? Drag it left for a draw, right for a fade
function onArc(x, y) {
  const m = toMeter(x, y), r = Math.hypot(m.x, m.y - BAR.full), a = Math.atan2(m.x, BAR.full - m.y);
  return game.view === 'full' && hasUnlock('shape') && r > BEAT_R - 22 && r < BEAT_R + 26 && Math.abs(a) < ARC_A + 0.2;
}
function shapeDragTo(x) {
  const d = HUD.shapeDrag; if (!d) return;
  setShape(d.v + (x - d.x) / (BEAT_R * 0.9 * HUD.bs), true);
}
const aiming = () => sw.state === 'aim' || sw.state === 'back' || sw.state === 'down';
function drawGame(now) {
  layoutHud();
  if (game.view === 'putt') return drawPutt(now);
  const busyAim = aiming() && !game.awaitNext;
  if (fpBig && busyAim) {
    drawFirstPerson({ x: VIEW.x0, y: VIEW.y0, w: viewW(), h: viewH(), big: true }, now);
    drawWarmth();
    pill(touchMode ? "GOLFER'S VIEW · TAP TO GO BACK" : `GOLFER'S VIEW · ${keyLbl('view')} TO GO BACK`, W / 2, 14, 'center', 13);
  } else {
    drawBackdrop(now, game.def.isRange);
    drawGround(now);
    if (game.def.isRange) drawFish(now);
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
  drawMeter(now); drawHud(); drawLiePanel(false); drawPracticeBanner(now);
  drawInsight(now); drawLiePreview(now); tutDraw(now);
  const hx = (VIEW.x0 + VIEW.x1) / 2, hy = HUD.T + 52 / BOARD.s;
  if (!$('coach').hidden) { /* the coach's note is up: no hint under it */ }
  else if (sw.state === 'practice' && canSetUp()) hint(touchMode ? 'TAP TO RESET FOR THE NEXT SWING' : `PRACTICE SWING DONE · ${keyLbl('swing')} TO RESET`, hy, hx);
  else if (canSetUp()) hint(touchMode ? 'TAP AND HOLD ANYWHERE TO SWING · ◀ ▶ TO AIM' : (distOn() ? `DRAG THE LANDING SPOT (OR SHIFT ${keyLbl('clubUp')}${keyLbl('clubDown')}) FOR DISTANCE · ${keyLbl('clubUp')}${keyLbl('clubDown')} CLUB · HOLD ${keyLbl('swing')}` : `${keyLbl('left')}${keyLbl('right')} / CLICK AIM · ${keyLbl('clubUp')}${keyLbl('clubDown')} CLUB · ${keyLbl('shot')} SHOT · HOLD ${keyLbl('swing')}`), hy, hx);
}
function drawGround(now) {
  const d = game.def, t = turfFor(d);
  if (d.isRange) {
    drawIsland(d);
    drawTurf(t.all, iso);
    ctx.font = `800 12px ${FONT}`; ctx.textAlign = 'right';
    const isl = isoPts(islandPts(d.island));
    ctx.save(); path(isl); ctx.clip();
    for (let y = 50; y <= 350; y += 50) {
      const a = iso(-d.island.rx, y), c = iso(d.island.rx, y);
      ctx.strokeStyle = '#ffffff30'; ctx.lineWidth = 1; ctx.setLineDash([4, 8]); line(a, c); ctx.setLineDash([]);
      const lp = iso(-60, y); ctx.fillStyle = '#ffffffb0'; ctx.fillText(y, lp.x - 4, lp.y + 4);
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
// the net along the back of the range: poles and a fine dark mesh, tall enough to stop any ball
function drawRangeNet(d) {
  const e = d.island, pts = islandPts(Object.assign({}, e, { rx: e.rx - 5, ry: e.ry - 5 }), 160).filter(p => p.y > e.y + 0.45 * e.ry);
  pts.sort((a, b) => a.x - b.x);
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
  const mc = movingCart(d, now); if (mc) { const b = iso(mc.x, mc.y); if (onView(b)) items.push({ b, draw: () => drawCart(mc) }); }
  if (d.house) { const b = iso(d.house.x, d.house.y); if (onView(b) || (b.y > HORIZON && b.y < VIEW.y1 + 200)) items.push({ b, draw: () => drawClubhouse(d.house) }); }
  if (d.pin) items.push({ b: iso(d.pin.x, d.pin.y), draw: () => drawFlag(d.pin.x, d.pin.y, '#e2683a', now) });
  (d.groups || []).slice(1).forEach(g => { const b = iso(g.pin.x, g.pin.y); if (b.y > HORIZON + 6 && b.x > VIEW.x0 - 40 && b.x < VIEW.x1 + 40) items.push({ b, draw: () => drawFlag(g.pin.x, g.pin.y, '#e9dfc8', now) }); });   // the other holes' flags
  drawGolferOnCourse(items);
  if (d.isRange) d.targets.forEach(t => items.push({ b: iso(t.x, t.y), draw: () => drawFlag(t.x, t.y, t.c, now) }));
  items.sort((a, b) => a.b.y - b.b.y).forEach(it => it.draw(it.b));
  if (d.isRange) drawNpcs(now);
}
// a cart out on the hole: drives the hole's path from the tee to the green and back, stopping now and then
function movingCart(d, now) {
  const L = d.ownPath; if (!L || L.length < 2 || game.mode !== 'round') return null;
  const seg = L.slice(1).map((q, k) => Math.hypot(q.x - L[k].x, q.y - L[k].y)), tot = seg.reduce((a, b) => a + b, 0);
  const SPD = 5, cyc = 2 * tot / SPD + 30, t = (now / 1000 + (d.par || 4) * 37) % cyc;
  let u = t < tot / SPD ? t * SPD : t < tot / SPD + 15 ? tot : t < 2 * tot / SPD + 15 ? tot - (t - tot / SPD - 15) * SPD : 0;
  const back = t >= tot / SPD + 15 && t < 2 * tot / SPD + 15;
  for (let k = 0; k < seg.length; k++) {
    if (u <= seg[k] || k === seg.length - 1) { const f = clamp(u / seg[k], 0, 1), a = L[k], b = L[k + 1], h = Math.atan2(b.x - a.x, b.y - a.y);
      return { x: lerp(a.x, b.x, f), y: lerp(a.y, b.y, f), a: back ? h + Math.PI : h, col: 1 }; }
    u -= seg[k];
  }
  return null;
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
  // the ground track of the flight, bending the way it's shaped; red on from the branch it would clip
  const track = (u0, u1, col) => {
    ctx.strokeStyle = col; ctx.beginPath();
    for (let i = 0; i <= 40; i++) { const g = airAt(s, lerp(u0, u1, i / 40)), p = iso(g.x, g.y); i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y); }
    ctx.stroke();
  };
  ctx.setLineDash([2, 7]); ctx.lineWidth = 2;
  track(0, s.uMax, '#fff6e0cc');
  if (s.tree && !s.net) {
    track(s.uMax, 1, '#ff5a43cc'); ctx.setLineDash([]);
    const p = iso(land.x, land.y); ctx.strokeStyle = '#ff5a43'; ctx.lineWidth = 2.5;
    line({ x: p.x - 4, y: p.y - 4 }, { x: p.x + 4, y: p.y + 4 }); line({ x: p.x - 4, y: p.y + 4 }, { x: p.x + 4, y: p.y - 4 });
    return;
  }
  const runs = Math.hypot(rest.x - land.x, rest.y - land.y) > 1.5;
  if (runs) {                                      // the roll-out: finer dots along the ground to where it stops
    ctx.setLineDash([1, 4]); ctx.strokeStyle = '#fff6e099'; ctx.beginPath();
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
    if (s.restLie === 'water' && now - s.t0 >= s.airT) return;      // it's in the drink
    if (s.holed && shotDone(s, now)) return;                        // it's in the cup
    b = ballNow(s, now);
  }
  const g = iso(b.x, b.y), p = iso(b.x, b.y, b.h), teed = b.h === 0 && game.lie === 'tee' && !(s && sw.state === 'rest');
  ell(g.x, g.y, 4, 2.2, '#00000066');
  if (teed) { ctx.fillStyle = '#e8d6a4'; ctx.fillRect(p.x - 0.9, p.y - 1, 1.8, 3); p.y -= 2; }    // sitting up on a tee peg
  ell(p.x, p.y, 4.5, 4.5, '#ffffff');
}
// the other players' balls, waiting where they lie, each with a little name tag
function drawOtherBalls() {
  if (game.mode !== 'round' || !game.players || game.players.length < 2) return;
  ctx.font = `700 10px ${FONT_UI}`; ctx.textAlign = 'center';
  game.players.forEach((P, k) => {
    if (k === game.turn || P.done || !P.teed) return;
    const q = iso(P.ball.x, P.ball.y);
    ell(q.x, q.y + 1, 4, 2.2, '#00000055'); ell(q.x, q.y - 3, 4, 4, '#f1ead8'); ell(q.x - 1, q.y - 4, 1.4, 1.4, '#ffffff');
    const t = P.name.split(' ')[0].toUpperCase(), w = ctx.measureText(t).width + 10;
    rrect(q.x - w / 2, q.y - 22, w, 14, 7, '#1f3a2acc'); ctx.fillStyle = '#f4ecd9'; ctx.fillText(t, q.x, q.y - 12);
  });
}

/* power bar: white and dimpled like a ball. Straight up to 100%; past that the top swings out as a
   pendulum while overswinging. */
// the bar in the meter's own units: its bottom centre at 0,0 (drawMeter places and scales the meter)
const BAR = { x: -9, w: 18, len: 205, top: -205, bot: 0 };
BAR.full = BAR.bot - 0.85 * BAR.len;     // a short overswing tip above the full mark
// the beat arc hugs the top of the bar: centred on the full mark, nearly a half circle
const BEAT_R = 68, ARC_A = 1.32;
const arcSpan = n => n + 1;              // beats 1..n sit inside it with room to slide half a beat either way
// the meter: bar and beat arc on one scorecard card, placed and scaled by layoutHud
function drawMeter(now) {
  ctx.save(); ctx.translate(HUD.gx, HUD.gy); ctx.scale(HUD.bs, HUD.bs);
  ctx.globalAlpha = sw.state === 'aim' && !game.awaitNext ? 0.92 : 1;
  const foot = Math.max(METER.y1, HUD.cardBot || METER.y1);
  const mx = HUD.mx || METER.x1;
  cardBox(-mx, METER.y0, 2 * mx, foot - METER.y0, 14);
  ctx.globalAlpha = 1;
  if (foot > METER.y1 + 4) { ctx.strokeStyle = '#b8945899'; ctx.lineWidth = 1; line({ x: -mx + 12, y: METER.y1 - 1 }, { x: mx - 12, y: METER.y1 - 1 }); }   // the club and shot sit under this rule
  drawPowerBar(now); drawBeatBar(now);
  ctx.restore();
}
const INK = '#1f3a2a', EDGE = '#2c4a33', TRACK = '#e6dbc0';
function drawPowerBar(now) {
  const cx = BAR.x + BAR.w / 2, fullH = BAR.bot - BAR.full, R = BAR.full - BAR.top - 4, live = sw.state === 'back';
  const idle = sw.state === 'aim';
  const p = live ? swPower(now) : idle ? 0 : sw.at.power;
  const sw2 = live ? pendulum(now) : idle ? 0 : sw.at.swing;
  const o = clamp((p - 1) / OVER_POWER, 0, 1), drain = live && draining(now);
  const N = idle ? SHOTS[game.shotIdx].beats : sw.N;
  // the overswing tip: a loose, whippy shaft that bends more toward its end (drawn first, under the bar)
  const flex = [];
  for (let i = 0, x = 0, y = 0; i <= 14; i++) {
    const f = i / 14, th = sw2 * PENDULUM_MAX * 1.25 * Math.pow(f, 1.5);
    flex.push({ x: cx + x, y: BAR.full + y });
    x += Math.sin(th) * R / 14; y -= Math.cos(th) * R / 14;
  }
  const shaft = (n, w, col) => { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); flex.slice(0, n + 1).forEach((q, i) => i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y)); ctx.stroke(); };
  ctx.lineCap = 'round'; shaft(14, BAR.w + 3, EDGE); shaft(14, BAR.w, TRACK);
  if (o) shaft(Math.max(1, Math.round(o * 14)), BAR.w - 6, mix('#b89458', sw2 < 0 ? TAPCOL.early : TAPCOL.late, Math.abs(sw2) * 1.4));
  ctx.lineCap = 'butt';
  // the bar: a cream track with a green rule round it, filling green as you swing back
  rrect(BAR.x - 1.5, BAR.full - 1.5, BAR.w + 3, fullH + 3, [0, 0, 10, 10], EDGE);
  rrect(BAR.x, BAR.full, BAR.w, fullH, [0, 0, 9, 9], TRACK);
  const pf = Math.min(1, p);
  if (pf > 0) {
    const fg = ctx.createLinearGradient(0, BAR.bot, 0, BAR.full);
    fg.addColorStop(0, drain ? '#b8402a' : '#2f6a3a'); fg.addColorStop(1, drain ? '#d86a4c' : '#6a9c52');
    rrect(BAR.x + 3, BAR.bot - pf * fullH + 1, BAR.w - 6, Math.max(0, pf * fullH - 4), [2, 2, 6, 6], fg);
  }
  ctx.strokeStyle = '#2c4a3366'; ctx.lineWidth = 1;
  for (let i = 1; i < N; i++) { const y = BAR.bot - i / N * fullH; line({ x: BAR.x, y }, { x: BAR.x + 6, y }); }
  ctx.strokeStyle = EDGE; ctx.lineWidth = 2.5; line({ x: BAR.x - 6, y: BAR.full }, { x: BAR.x + BAR.w + 6, y: BAR.full });
  if (game.tgt != null && game.view === 'full') {                     // distance control: let go here
    const ty = BAR.bot - game.tgt * fullH;
    ctx.strokeStyle = '#c9971f'; ctx.lineWidth = 3; line({ x: BAR.x - 8, y: ty }, { x: BAR.x + BAR.w + 8, y: ty });
    ctx.fillStyle = '#c9971f'; ctx.beginPath(); ctx.moveTo(BAR.x - 8, ty - 5); ctx.lineTo(BAR.x - 1, ty); ctx.lineTo(BAR.x - 8, ty + 5); ctx.fill();
    ctx.font = `800 8.5px ${FONT}`; ctx.textAlign = 'right'; ctx.fillText(`${Math.round(game.tgt * 100)}%`, BAR.x - 11, ty + 3);
  }
  ctx.textAlign = 'left'; ctx.font = `900 14px ${FONT}`; ctx.fillStyle = drain ? '#b8402a' : INK;
  ctx.fillText(drain ? 'LET GO!' : Math.round(p * 100) + '%', BAR.x + BAR.w + 10, BAR.bot - 4);
  ctx.font = `800 8.5px ${FONT}`; ctx.fillStyle = CARD_GOLD; ctx.textAlign = 'right'; ctx.fillText('POWER', BAR.x - 10, BAR.bot - 4);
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
  const cx = 0, cy = BAR.full, R = BEAT_R, A = ARC_A, span = arcSpan(n);
  const so = (sw.state === 'down' || show ? sw.shapeOff : shapeOffFor(sw.shape, d)) / d;     // where the shape moved the beats
  // time (in beats) to angle: even, plus a lens at each beat that opens its on-beat window to ~7 units across
  const win = ON_BEAT_MS / d, hT = 7 / R, lens = Math.max(0, (hT * span - 2 * A * win) / (2 * A * Math.tanh(1) - 2 * hT * n));
  const F = p => { let f = p; for (let k = 1; k <= n; k++) f += lens * Math.tanh((p - k - so) / win); return f; };
  const F0 = F(0), F1 = F(span);
  const ang = p => -A + 2 * A * (F(clamp(p, 0, span)) - F0) / (F1 - F0);   // 0 = straight up
  const at = (a, r = R) => ({ x: cx + Math.sin(a) * r, y: cy - Math.cos(a) * r });
  const arc = (a0, a1, r = R) => { ctx.beginPath(); ctx.arc(cx, cy, r, -Math.PI / 2 + a0, -Math.PI / 2 + a1); ctx.stroke(); };
  const scr = p => fromMeter(p);
  const shapeV = show ? so / SHAPE_SHARE : sw.shape, shapeCol = shapeV < 0 ? TAPCOL.early : TAPCOL.late, shapeK = Math.min(1, Math.abs(shapeV));
  ctx.lineCap = 'round';
  ctx.strokeStyle = EDGE; ctx.lineWidth = 17; arc(-A, A);
  ctx.strokeStyle = TRACK; ctx.lineWidth = 13.5; arc(-A, A);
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
  const canShape = canSetUp() && !fpBig;
  ctx.font = `800 8px ${FONT}`; ctx.textAlign = 'center';
  const lft = at(-A, R), rgt = at(A, R);
  if (hasUnlock('shape')) {
    ctx.fillStyle = shapeV < -0.01 ? mix(TAPCOL.early, INK, 0.3) : CARD_GOLD; ctx.fillText('◂ DRAW', lft.x + 4, lft.y + 22);
    ctx.fillStyle = shapeV > 0.01 ? mix(TAPCOL.late, INK, 0.3) : CARD_GOLD; ctx.fillText('FADE ▸', rgt.x - 4, rgt.y + 22);
  }
  const sl = at(0, R + 16);                // the shape, written just above the arc
  if (!show || sw.state === 'down') {
    ctx.font = `900 10px ${FONT}`; ctx.fillStyle = Math.abs(sw.shape) > 0.01 ? mix(shapeCol, INK, 0.35) : '#1f3a2a99';
    ctx.fillText(Math.abs(sw.shape) > 0.01 ? shapeName(sw.shape).toUpperCase() : !hasUnlock('shape') ? 'STRAIGHT · SHAPING LOCKED' : canShape ? 'DRAG TO SHAPE' : 'STRAIGHT', sl.x, sl.y);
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
  const ph = live ? (now - sw.release) / d : sw.state === 'back' ? 0 : null;
  if (ph !== null) {
    ctx.lineCap = 'round'; ctx.strokeStyle = '#b8945866'; ctx.lineWidth = 9; if (ph > 0) arc(-A, ang(ph));
    ctx.strokeStyle = '#9a3b1c'; ctx.lineWidth = 2.5; line(at(ang(ph), R - 9), at(ang(ph), R + 9)); ctx.lineCap = 'butt';
  }
  // your taps: a colored marker where the playhead was, with how many ms early (−) or late (+) inside the arc
  if (show) sw.taps.forEach((t, i) => {
    const k = i + 1;
    if (t.missed) { const p = at(ang(k + so), R - 16); ctx.font = `900 12px ${FONT}`; ctx.fillStyle = '#9a3b1c'; ctx.textAlign = 'center'; ctx.fillText('×', p.x, p.y + 4); return; }
    const a = ang(k + so + clamp(t.off / d, -1, 1)), kd = kind(t.off), col = TAPCOL[kd], ink = mix(col, '#10200f', 0.35);
    ctx.strokeStyle = ink; ctx.lineWidth = 2.5; ctx.lineCap = 'round'; line(at(a, R - 7), at(a, R + 7)); ctx.lineCap = 'butt';
    const tip = at(a, R - 9), o = at(a, R - 17), sx = Math.cos(a) * 4, sy = Math.sin(a) * 4;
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
    for (let j = 0; j <= 16; j++) { const q = scr(at(-A + 2 * A * j / 16, R)); burst(q.x, q.y, { n: 2, colors: sparkCols().concat('#ffe9a8'), speed: 1.6, life: 0.9, shape: 'star', gravity: 0.02, size: 5, up: 0.6 }); }
  }
  if (show && sw.perfectAt && now - sw.perfectAt < 1800) {
    const k = (now - sw.perfectAt) / 1800, pop = elastic(Math.min(1, k * 3)), p = at(0, R + 16);
    ctx.globalAlpha = k < 0.75 ? 1 : (1 - k) / 0.25;
    ctx.save(); ctx.translate(p.x, p.y); ctx.scale(pop, pop);
    ctx.font = `900 14px ${FONT}`; ctx.textAlign = 'center'; ctx.fillStyle = '#2f6a3a'; ctx.fillText('TEMPO TIME', 0, 0);
    ctx.restore();
    ctx.strokeStyle = `rgba(47,106,58,${0.5 * (1 - k)})`; ctx.lineWidth = 3 + 6 * (1 - k); ctx.lineCap = 'round'; arc(-A, A); ctx.lineCap = 'butt';
  }
  ctx.globalAlpha = 1;
}
function hint(text, y = H - 30, x = W / 2) {
  ctx.font = `800 11px ${FONT}`; ctx.textAlign = 'center';
  // never run under the hole card at the top right: drop below it if the text would reach it
  const tw = ctx.measureText(text).width;
  if (y < HUD.cardB + 6 && x + tw / 2 > HUD.cardL - 10) y = HUD.cardB + 18;
  ctx.lineWidth = 3; ctx.lineJoin = 'round'; ctx.strokeStyle = '#1f3a2a99'; ctx.strokeText(text, x, y); ctx.lineJoin = 'miter';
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
  const w = cells.reduce((a, c) => a + c.w, 0) + pad * 2 - 12, h = ch + 8, X0 = X - w * u;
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
  HUD.cardL = X0; HUD.cardB = Y + h * u;
}
function drawHud(putting) {
  const d = game.def, cells = [];
  if (game.mode === 'range' && game.drill) { const D = game.drill; cells.push({ label: game.challenge ? 'CHALLENGE' : 'LESSON', value: (game.challenge ? game.challenge.c.name : game.career ? game.career.ev.name : 'Practice').toUpperCase(), fill: '#2c4a33', size: 14 }, { label: 'GOAL', value: DRILLS[D.kind].goal(D.need).toUpperCase(), size: 11 }, { label: 'DONE', value: `${D.got} / ${D.need}`, color: D.got ? '#2f6a3a' : CARD_INK }); }
  else if (game.mode === 'range') cells.push({ label: 'PRACTICE', value: 'DRIVING RANGE', fill: '#2c4a33' });
  else {
    cells.push({ label: game.holeIdx >= game.regHoles ? 'EXTRA HOLE' : 'HOLE', value: String(holeNum(game.holeIdx)), fill: '#2c4a33' });
    cells.push({ label: 'STROKE', value: String(game.strokes + (gameBusy() || game.awaitNext ? 0 : 1)) });
    cells.push({ label: 'PAR', value: String(d.par) });
    if (game.players && game.players.length > 1) {
      const P = activeP();
      cells.push({ label: 'UP NOW', value: P.name.split(' ')[0].toUpperCase(), size: 14, color: P.cpu ? '#8a3a22' : '#2f6a3a' });
      if (game.career && isMatchEv(game.career.ev)) { const t = matchTally(), m = t.me - t.them; cells.push({ label: 'MATCH', value: m === 0 ? 'A/S' : m > 0 ? `${m} UP` : `${-m} DN`, size: 14 }); }
    }
    if (game.career && game.career.ev.type === 'team') cells.push({ label: 'SEED', value: `#${profile.career.seed || '–'}`, size: 14 });
    if (game.career && !isMatchEv(game.career.ev) && game.scores.length) cells.push({ label: 'PLACE', value: ordinal(myPlaceNow()), size: 14 });
  }
  scoreCard(cells, HUD.R, HUD.T);
}
/* ---------- the lie panel, bottom middle: how the ball sits, how far it will go from there, the wind and
   the distance to the pin, all in one place ---------- */
const LP_W = 290, LP_H = 66;
const LP2_W = 236, LP2_H = 84, LP2_K = 1.12;      // the full-swing lie panel, bottom right (its own units, drawn at LP2_K × the HUD scale)
function liePanelBox(putting) {
  if (!putting && HUD.lp) return HUD.lp;
  const u = HUD.ui, w = LP_W * u, h = LP_H * u, right = HUD.R - 214 / BOARD.s;
  return { x: right - w, y: HUD.B - h, w, h, u };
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
function drawTeePeg(x, y, w, h, bx, by, r, gy) {
  for (let i = 0; i < 6; i++) if (i % 2) { ctx.fillStyle = '#ffffff12'; ctx.fillRect(x + i * w / 6, y, w / 6, h); }
  const far = ctx.createLinearGradient(0, y, 0, gy - r); far.addColorStop(0, '#dfe7d6aa'); far.addColorStop(1, '#dfe7d600');
  ctx.fillStyle = far; ctx.fillRect(x, y, w, gy - r - y);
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
function lieWords(lie, sev, putting) {
  const name = isNative(lie, sev) ? 'NATIVE GRASS' : LIE_NAME[lie] || 'LIE', tag = lieTag(lie, sev);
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
function drawLiePanel2() {
  const d = game.def, P = liePanelBox(false), u = P.u, W2 = LP2_W;
  const lie = game.lie, sev = game.lieSev, m = lieMod(lie, game.club, sev);
  ctx.save(); ctx.translate(P.x, P.y); ctx.scale(u, u);
  cardBox(0, 0, W2, LP2_H, 10);
  drawLieArt(8, 8, 56, 36, lie, sev);
  const [l1, l2] = lieWords(lie, sev, false), room = W2 - 72 - 8;
  ctx.textAlign = 'left';
  ctx.font = `800 8px ${FONT}`; ctx.fillStyle = CARD_GOLD; ctx.fillText('LIE', 72, 17);
  ctx.font = `900 14px ${FONT}`; ctx.fillStyle = CARD_INK; ctx.fillText(l1, 72, 32, room);
  let parts = l2.split(' · '); ctx.font = `800 8.5px ${FONT}`;
  const fits = () => ctx.measureText(parts.join(' · ')).width <= room;
  if (!fits()) parts = parts.filter(t => t !== 'LOW');
  if (!fits()) parts = parts.filter(t => t.includes('DISTANCE'));
  ctx.fillStyle = m && m.lo < 0.97 ? '#9a3b1c' : '#1f3a2acc'; ctx.fillText(parts.join(' · '), 72, 44, room);
  ctx.strokeStyle = '#2c4a3340'; ctx.lineWidth = 1; line({ x: 8, y: 51 }, { x: W2 - 8, y: 51 });
  const cw = (W2 - 16) / 3, c0 = 8, c1 = 8 + cw, c2 = 8 + 2 * cw;
  line({ x: c1 - 4, y: 55 }, { x: c1 - 4, y: LP2_H - 6 }); line({ x: c2 - 4, y: 55 }, { x: c2 - 4, y: LP2_H - 6 });
  ctx.font = `800 7.5px ${FONT}`; ctx.fillStyle = CARD_GOLD;
  ctx.fillText(d.pin ? 'TO THE PIN' : 'TARGET', c0, 63); ctx.fillText('WIND', c1, 63); ctx.fillText(weather.name, c2, 63);
  ctx.font = `900 13px ${FONT}`; ctx.fillStyle = CARD_INK;
  ctx.fillText(d.pin ? `${Math.round(distToPin())} yds` : '–', c0, 78, cw - 8);
  const g = windGuess();
  if (g.mph) windArrow(c1 + 5, 74, 5.5, g.a, '#2f6a3a');
  ctx.font = `800 11px ${FONT}`; ctx.fillText(g.mph ? `${g.mph} mph` : 'calm', c1 + (g.mph ? 13 : 0), 78, cw - 14);
  wxIcon(c2 + 6, 74, weather.k);
  ctx.font = `800 9px ${FONT}`; ctx.fillStyle = weather.k === 'rain' ? '#2f5f8a' : weather.k === 'sunny' ? '#9a6a12' : CARD_INK;
  ctx.fillText(weather.ground, c2 + 16, 78, cw - 18);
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
