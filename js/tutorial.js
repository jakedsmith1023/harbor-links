'use strict';
/* The first-launch lesson, on the first tee at Willow Brook. A coach card walks through the game one idea
   at a time:
     1. a demo swing the game plays itself (a practice swing: the ball stays put), pausing after the
        backswing to explain the beats
     2. what the tap colours mean (rushed = red = left, dragged = blue = right)
     3. two practice swings (the first one pauses at the top again, then counts you in)
     4. the real tee shot, then the shot card, the lie and wind panel, the golfer's view
     5. over to the practice green: a chip, then putting until it drops
   Steps that need you to swing wait for the swing; steps with a button wait for the button (or Enter).
   The highlighted part of the screen gets a pulsing gold outline. */

const tut = { on: false, phase: '', step: '', wait: false, n: 0, lastState: '', text: '', pauseNext: false, miss: false, want: 1, note: '', demoAt: 0 };
const TUT_PRACTICE = 2;
const tutDemo = () => tut.on && tut.phase === 'demo';      // the game's own swing: no stats or awards

function tutStart() {
  if (tut.on) tutEnd(false);
  tut.on = true;                                           // (set first: the lesson's first tee has no hole card)
  tut.starting = true;                                     // (and goGame mustn't take it for a lesson being left)
  try { goGame('round', 'meadow', [{ name: playerName(), look: playerLook(), me: true }]); } finally { tut.starting = false; }
  weather = WEATHER.fair;                                  // a plain day to learn on
  Object.assign(tut, { on: true, phase: 'intro', step: 'intro', wait: true, n: 0, lastState: '', text: '', pauseNext: false, miss: false, want: 1, note: '', demoAt: 0 });
  setPractice(true);                                       // the demo is a practice swing: the ball stays on the tee
  wind.mph = 9; wind.base = 9; wind.dir = game.heading + Math.PI / 2 + 0.35;    // 0.17: a steady crosswind, so the demo shows what wind does
  document.body.classList.add('tut');                      // money and skills stay out of sight until they matter
  $('coach').hidden = false;
  tutRender();
}
function tutEnd(done = true) {
  if (tut.on && (sw.state === 'back' || sw.state === 'down')) swCancel();
  if (tut.on && game.practice) setPractice(false);         // 0.25.1: left mid-demo, the next round isn't stuck on practice swings
  tut.on = false; tut.wait = false; $('coach').hidden = true; tutFocusHtml(null); document.body.classList.remove('tut');
  if (done && !save.tutorialDone) { save.tutorialDone = true; writeSave(); }
}
const swingWord = () => (touchMode ? 'the screen' : keyLbl('swing')).replace('ENTER', 'Enter');
const tapColors = () => settings.colorblind
  ? '<b class="c-on">white ●</b> on the beat, <b class="c-early">amber ▲</b> rushed, <b class="c-late">blue ■</b> dragged'
  : '<b class="c-on">green</b> on the beat, <b class="c-early">red</b> rushed, <b class="c-late">blue</b> dragged';
const RED = () => settings.colorblind ? '<b class="c-early">amber</b>' : '<b class="c-early">red</b>';
const BLUE = '<b class="c-late">blue</b>';

// what the coach says at each step: title, body, an optional button (and a second one), and what to point at.
// 0.23: every line says less: one idea per card, no more than two short sentences
function tutCopy() {
  const k = touchMode ? '<b>the screen</b>' : `<kbd>${swingWord()}</kbd>`, kk = touchMode ? 'tap' : `press <kbd>${swingWord()}</kbd>`;
  const n = SHOTS[game.shotIdx].beats, nums = [...Array(n)].map((_, i) => i + 1).join(' · ');
  const key = a => touchMode ? '' : ` (<kbd>${keyLbl(a)}</kbd>)`, Tap = touchMode ? 'Tap' : 'Press', hold = touchMode ? 'Press and hold the screen' : `Hold <kbd>${swingWord()}</kbd>`;
  switch (tut.step) {
    case 'intro': return { hero: true, title: '<small>Welcome to</small>Tempo Tees', body: `<span class="tag">Golf is rhythm, not strength.</span>
      <span class="steps"><span><b>1</b>Hold to swing back</span><span><b>2</b>Let go at the line</span><span><b>3</b>Tap the beats</span></span>
      Watch one first.`, btn: 'Show me' };
    case 'demoRetry': return { title: 'Let’s watch that again', body: 'The swing got interrupted. Here it is from the top.', btn: 'Show me' };
    case 'demoBack': return { title: 'The backswing', body: 'Hold to swing back. The bar fills; the line near the top is full power.', focus: 'meter' };
    case 'demoTop': return { title: 'The downswing', body: 'Let go, and a <b>red marker</b> sweeps down the arc with the clicks. Tap as it crosses each numbered circle.', btn: 'Play it', alt: 'See it again', focus: 'arc' };
    case 'demoTaps': return { title: 'Tap, tap, tap, tap', body: 'Each tap inside its circle turns green.', focus: 'arc' };
    case 'demoFly': return { title: 'All four on the beat', body: 'Now watch where it lands.', focus: 'arc' };
    case 'demoWind': { const g = sw.ghost, dx = g ? Math.round(Math.abs(g.drift || 0)) : 0;
      return { title: 'Why it missed the line', body: `Perfect swing, but the <b>wind</b> pushed it ${dx ? `${dx} yds ${g.drift < 0 ? 'left' : 'right'}` : 'off line'}. Check the panel bottom left before every shot, and aim into a crosswind.`, btn: 'Next', alt: 'See it again', focus: 'lie', side: 'm' }; }
    case 'colors': return { title: 'Early or late', body: `Tap early (${RED()}) and it curves <b>left</b>. Tap late (${BLUE}) and it curves <b>right</b>. Miss a beat and it’s a shank.`, btn: 'Next', focus: 'arc' };
    case 'overInfo': return { title: 'Let go at the line', body: 'Hold past it and the tip starts to whip: a few more yards, but the ball sprays.', btn: 'Your turn', focus: 'meter' };
    case 'practiceOn': return { title: 'Practice swings', body: `Practice is <b>on</b>: you swing, the ball stays put. Switch it with <b>practice swing</b> above the club box${key('practice')}.`, btn: 'Got it', focus: 'practiceBtn' };
    case 'hold': return tut.phase === 'practice'
      ? (tut.n >= TUT_PRACTICE
        ? { title: 'Ready for a real one?', body: `Turn <b>practice swing</b> off${key('practice')}, then hit it.`, focus: 'practiceBtn' }
        : { title: `Practice swing ${tut.n + 1}`, body: `${hold} to swing back.`, focus: 'meter' })
      : { title: 'For real', body: `${hold}, let go at the line, tap the beats.`, focus: 'meter' };
    case 'top': return { title: 'Let go at the line', body: 'Let go when the bar reaches the line.', focus: 'meter' };
    case 'over': return { title: 'Past the line!', body: '<b>Let go now.</b>', focus: 'meter' };
    case 'pause': return { title: 'Ready?', body: `The marker waits for you, then ${kk} on each circle: ${nums}.`, btn: 'Ready', focus: 'arc' };
    case 'taps': return { title: 'Tap the beats', body: `${Tap} ${k} as the marker crosses ${nums}.`, focus: 'arc' };
    case 'pResult': return { title: `Practice swing ${tut.n}`, body: `The faint line shows where it would have gone. ${Tap} ${k} to reset.`, focus: 'arc' };
    case 'fly': return { title: 'There it goes', body: 'Watch where it finishes.' };
    case 'feedback': return { title: 'The shot card', body: `How far it went, how far off line, and every tap. <b>More info</b>${key('details')} says why.`, btn: 'Next', focus: 'insight', side: 'r' };
    case 'shotTypes': return { title: 'Club and shot', body: `The <b>club</b> sets the distance. The <b>shot</b>${key('shot')} sets the swing: <b>Full</b> is 4 beats, <b>Chip</b> is 2. More unlock as you play.`, btn: 'Next', focus: 'shot' };
    case 'view': return { title: "The golfer's view", body: `Bottom right: the view down the line. The path turns <b>red</b> if a tree is in the way. ${touchMode ? 'Tap it' : `Click it or press <kbd>${keyLbl('view')}</kbd>`} to look.`, btn: 'Next', focus: 'inset', side: 'r' };
    case 'shapeIntro': return { title: 'Shape it', body: `Drag the beat arc <b>right</b>${touchMode ? '' : ` (<kbd>${keyLbl('fadeShape')}</kbd>)`} and the ball curves right: a <b>fade</b>. Drag it <b>left</b>${touchMode ? '' : ` (<kbd>${keyLbl('drawShape')}</kbd>)`}: a <b>draw</b>. Hit one of each.`, btn: "Let's go", focus: 'arc' };
    case 'fadeGo': return { title: 'Hit a fade', body: `${tut.note ? `<b>${tut.note}</b> ` : ''}Drag the arc <b>right</b>, then swing. Practice is on: the ball stays put.`, focus: 'arc' };
    case 'drawGo': return { title: 'Now a draw', body: `${tut.note ? `<b>${tut.note}</b> ` : ''}Drag the arc <b>left</b>, then swing.`, focus: 'arc' };
    case 'shapeDone': return { title: 'Both ways', body: 'Fades bend right, draws bend left: use them to get round trees and at tucked pins.', btn: 'Next' };
    case 'toGreen': return { title: 'The short game', body: "Let's jump up to the green: a chip, then a putt.", btn: 'Take me there' };
    case 'chipGo': return { title: 'A chip', body: `${tut.miss ? '<b>Pick Chip first.</b> ' : ''}<b>Chip</b> is 2 beats: it lands and rolls like a putt. For a short one, let go early.`, focus: 'shot' };
    case 'chipFly': return { title: 'Up and running', body: 'It lands, then rolls out.' };
    case 'chipRest': return { title: 'Nice chip', body: 'Now putt it in.', btn: 'Putt' };
    case 'puttGo': return { title: 'Putting', body: !settings.puttBeat ? `Aim, hold for pace, let go. The arrows point downhill.` : touchMode
      ? `Two beats. Aim with ◀ ▶, then hold for pace, let go, and tap once as the putter meets the ball. The arrows point downhill.`
      : `Two beats. Aim with ${keyLbl('left')} ${keyLbl('right')} or a click. Hold ${keyLbl('swing')} for pace, let go, and tap it once as the putter meets the ball. The arrows point downhill.` };
    case 'puttAgain': return { title: 'Close', body: `Again from there${touchMode ? ' (tap to line up)' : ` (${keyLbl('swing')} to line up)`}. ${pt.why ? `<b>${pt.why.main}.</b> ${pt.why.sub}.` : 'Pace is everything.'}` };
    case 'puttIn': return { title: 'In the hole!', body: 'Tempo off the tee, touch on the green.', btn: 'Next' };
    case 'done': return { title: "You're ready", body: 'Play a round, practise, or start your career: Grandpa is waiting.', btn: 'Finish' };
  }
  return null;
}
function tutRender() {
  const c = tutCopy();
  if (!c) return;
  const html = `<h3>${c.title}</h3><p>${c.body}</p>${c.btn ? `<div class="coachbtns"><button id="tutGo" class="b-gold">${c.btn}</button>${c.alt ? `<button id="tutAlt" class="b-plain">${c.alt}</button>` : ''}</div>` : ''}`;
  tut.focus = c.focus || null;
  tutFocusHtml(tut.focus);
  $('coach').classList.toggle('at-r', c.side === 'r');
  $('coach').classList.toggle('at-m', c.side === 'm');
  $('coach').classList.toggle('at-l', c.side === 'l');
  $('coach').classList.toggle('hero', !!c.hero); document.body.classList.toggle('herocard', !!c.hero);
  if (html === tut.text) return;
  tut.text = html;
  $('coachBody').innerHTML = html;
  if (c.hero) { burst(W / 2, H * 0.3, { n: 46, colors: CONFETTI, speed: 6, life: 2.2, shape: 'confetti', gravity: 0.1, size: 6, up: 3 }); Sound.sparkle(); }
  if (c.btn) $('tutGo').onclick = tutButton;
  if (c.alt) $('tutAlt').onclick = () => { Sound.ui(); tutAgain(); };
}
// the HTML controls get a CSS outline; the canvas parts are outlined in tutDraw
function tutFocusHtml(f) {
  $('shotWrap').classList.toggle('tutfocus', f === 'shot');
  $('dock').classList.toggle('tutfocus', f === 'club');
  $('practiceBtn').classList.toggle('tutfocus', f === 'practiceBtn');
  document.body.classList.toggle('tutdim', !!f);
  document.body.dataset.tutf = f || '';
}
const tutGo = (step, wait = false) => { tut.step = step; tut.wait = wait; tut.miss = false; };
// the demo swing, from the top: the game swings by itself (a practice swing, so the ball stays put)
function tutDemo0(now) {
  swCancel(); sw.ghost = null; tut.phase = 'demo'; setShot(0, true); setShape(0, true); sw.aim = 0;
  if (!game.practice) setPractice(true);
  swStart(now, SHOTS[0].beats); tut.demoAt = now; tutGo('demoBack');
}
// 0.23: See it again: the backswing card replays the backswing, the wind card replays the whole demo
function tutAgain() { tutDemo0(performance.now()); tutRender(); }
function tutButton() {
  const now = performance.now();
  Sound.ui();
  switch (tut.step) {
    case 'intro': case 'demoRetry': tutDemo0(now); break;      // the demo: the game swings by itself
    case 'demoTop': sw.autoTap = true; swResume(now); tutGo('demoTaps'); break;
    case 'demoWind': tutGo('colors', true); break;
    case 'colors': tutGo('overInfo', true); break;
    case 'overInfo':
      swCancel(); sw.ghost = null;
      tut.phase = 'practice'; tut.n = 0; tut.pauseNext = true; if (!game.practice) setPractice(true); tutGo('practiceOn', true); break;
    case 'practiceOn': tutGo('hold'); break;
    case 'pause': swResume(now); tutGo('taps'); break;
    case 'feedback': ins.open = false; if (game.awaitNext) { game.awaitSeen = 1; nextShot(now); } tutGo('shotTypes', true); break;
    case 'shotTypes': tutGo('view', true); break;
    case 'lieWind': tutGo('view', true); break;
    case 'view': fpBig = false; tutGo('shapeIntro', true); break;
    case 'shapeIntro':                                 // 0.23: Shape It moved here from the career: one fade, one draw
      unlockShot('shape'); tut.phase = 'shape'; tut.want = 1; tut.note = ''; sw.shape = 0; setShape(0, true);
      if (!game.practice) setPractice(true); tutGo('fadeGo'); break;
    case 'shapeDone': setShape(0, true); setPractice(false); tutGo('toGreen', true); break;
    case 'toGreen': tutToGreen(); break;
    case 'chipRest': tutPutt(); break;
    case 'puttIn': tutGo('done', true); break;
    case 'done': tutEnd(); afterIntro(); return;
  }
  tutRender();
}
// the practice green: a ball on the apron to chip, then putt out. The lesson takes over what happens after
// each shot (no score, no card)
function tutToGreen() {
  game.awaitNext = false; insightClear(); sw.shot = null; sw.state = 'aim';
  game.challenge = { tut: true,
    shot: s => { if (s.holed) { insightClear(); Sound.cup(); game.ball = Object.assign({}, game.def.pin); game.awaitNext = true; tutGo('puttIn', true); return true; }
      game.ball = Object.assign({}, s.rest); insightRest(s, `${Math.round(Math.hypot(s.rest.x - game.def.pin.x, s.rest.y - game.def.pin.y) * 3)} feet from the hole`); game.awaitNext = true; return true; },
    putt: r => { if (r === 'holed') { Sound.cup(); tutGo('puttIn', true); return true; } game.awaitNext = true; tutGo('puttAgain'); return true; },
    next: now => { if (tut.phase === 'putt' && game.view === 'putt') { game.awaitNext = false; puttNext(now); tutGo('puttGo'); } else if (tut.phase === 'chip' && tut.step !== 'chipRest') { game.awaitNext = false; setupShot(true); } },
  };
  // 0.17: the drive leads straight into the short game: the ball goes to just short of this hole's green,
  // on the short grass in line with the tee
  const d = game.def, pin = d.pin, ux = d.tee.x - pin.x, uy = d.tee.y - pin.y, ul = Math.hypot(ux, uy) || 1;
  let spot = { x: pin.x + ux / ul * 20, y: pin.y + uy / ul * 20 };
  for (let r = 14; r <= 34; r++) { const p = { x: pin.x + ux / ul * r, y: pin.y + uy / ul * r }, l = lieAt(d, p.x, p.y); if (l === 'fairway' || l === 'fringe') { spot = p; if (r >= 17) break; } }
  game.ball = spot; wind.mph = 2;
  game.strokes = 0; activeP().teed = true; setPractice(false);
  setupShot(true); setShot(3, true);
  tut.phase = 'chip'; tutGo('chipGo');
}
function tutPutt() {
  const d = game.def;
  if (lieAt(d, game.ball.x, game.ball.y) !== 'green') game.ball = { x: d.pin.x + 2, y: d.pin.y - 4 };
  game.awaitNext = false; insightClear();
  tut.phase = 'putt'; enterPutt(); tutGo('puttGo');
}
// a shot (or practice swing) took off / came to rest: what that means for each part of the lesson
function tutFlight(s) {
  const ph = tut.phase;
  if (ph === 'real') tutGo('fly');
  else if (ph === 'chip') { if (s.style.k === 'chip') tutGo('chipFly'); else { tutGo('chipGo'); tut.miss = true; } }
}
function tutRest() {
  const st = tut.step;
  if (st === 'fly') { tutGo('feedback', true); ins.open = true; }
  else if (st === 'chipFly') tutGo('chipRest', true);
}
// the step to show while waiting for the next swing in each part
const READY = { practice: 'hold', real: 'hold', chip: 'chipGo', shape: 'fadeGo' };
// a shaped practice swing: did it bend the way it was asked? (a slice counts as a fade, a hook as a draw)
function tutShape(s) {
  const sg = tut.want, want = sg > 0 ? 'fade' : 'draw', d = Math.abs(s.deg || 0).toFixed(1);
  if (s.n === s.N && sg * s.deg > 1.2) {
    Sound.sparkle();
    if (sg > 0) { tut.want = -1; tut.note = `A fade, ${d}° right.`; setShape(0, true); tutGo('drawGo'); }
    else { tut.note = ''; tutGo('shapeDone', true); }
    return;
  }
  tut.note = s.n < s.N ? 'Missed a beat.' : Math.abs(s.shapeDeg || 0) < 0.5 ? `Straight: drag the arc ${sg > 0 ? 'right' : 'left'} first.` : `It went ${s.deg < 0 ? 'left' : 'right'}: your taps undid the ${want}.`;
  tutGo(sg > 0 ? 'fadeGo' : 'drawGo');
}
// follow the swing each frame and move the lesson along
function tutUpdate(now) {
  if (!tut.on || screen !== 'game') return;
  const st = sw.state, prev = tut.lastState;
  tut.lastState = st;
  if (tut.phase === 'demo') {
    // 0.23: anything that stops the demo mid-swing (the window losing focus, a click on the ball) used to leave
    // the lesson waiting for a swing that never came: start it again instead
    if (st === 'aim' && (tut.step === 'demoBack' || tut.step === 'demoTaps' || (tut.step === 'demoTop' && prev !== 'aim')) && now - tut.demoAt > 300) { tut.phase = 'intro'; tutGo('demoRetry', true); return tutRender(); }
    if (tut.step === 'demoBack' && st === 'back' && now - sw.holdStart >= sw.T.full) { swRelease(sw.holdStart + sw.T.full); swHold(); tutGo('demoTop', true); }
    if (st === 'practice' && prev !== 'practice') tutGo('demoFly');                 // the demo's ghost ball flies
    if (st === 'practice' && tut.step === 'demoFly' && now > sw.practiceEnd - 600) tutGo('demoWind', true);
    return tutRender();
  }
  if (tut.phase === 'putt') return tutRender();          // the practice green's hooks move it along
  if (!READY[tut.phase] && tut.phase !== 'real') return tutRender();
  if (tut.wait && tut.step !== 'pause') return tutRender();      // waiting on the coach's button
  const miss = tut.miss;
  if (st === 'back') tut.step = overMs(now) > OVER_NOTICE_MS ? 'over' : 'top';
  else if (st === 'down') {
    if (prev === 'back' && tut.pauseNext) { tut.pauseNext = false; swHold(); }
    if (sw.hold) tutGo('pause', true); else if (tut.step === 'pause' || tut.step === 'top' || tut.step === 'over') tutGo('taps');
  }
  else if (st === 'practice') { if (prev !== 'practice') { if (tut.phase === 'shape') tutShape(sw.ghost); else { tut.n++; tutGo('pResult'); } } }
  else if (st === 'flight') { if (prev !== 'flight') tutFlight(sw.shot); }
  else if (game.awaitNext) tutRest();
  else if (st === 'aim') {
    if (tut.phase === 'practice' && !game.practice) tut.phase = 'real';             // they turned practice off
    const r = tut.phase === 'shape' ? (tut.want > 0 ? 'fadeGo' : 'drawGo') : READY[tut.phase] || 'hold';
    if (tut.step !== r) { tutGo(r); tut.miss = miss; }
  }
  tutRender();
}
// the spotlight: everything but the part the coach is talking about dims, and that part gets a bright,
// pulsing gold ring (HTML controls are found on the page and outlined the same way)
function tutFocusRect() {
  const f = tut.focus;
  if (f === 'meter') { const a = fromMeter({ x: METER.x0, y: METER.y0 }), b = fromMeter({ x: METER.x1, y: METER.y1 }); return { x: a.x, y: a.y, w: b.x - a.x, h: b.y - a.y }; }
  if (f === 'arc') { const a = fromMeter({ x: ARC.x - BEAT_R - 22, y: ARC.y - BEAT_R - 24 }), b = fromMeter({ x: ARC.x + BEAT_R + 22, y: ARC.y + BEAT_R + 22 }); return { x: a.x, y: a.y, w: b.x - a.x, h: b.y - a.y }; }
  if (f === 'insight') return ins.box;
  if (f === 'lie') return liePanelBox(false);
  if (f === 'inset') return fpBig ? null : FP_INSET;
  const el = f === 'practiceBtn' ? $('practiceBtn') : f === 'shot' ? $('shotWrap') : f === 'club' ? $('dock') : null;
  if (!el || !el.offsetWidth) return null;
  const r = pageRect(el), k = 1 / BOARD.s;
  return { x: (r.left - BOARD.x) * k, y: (r.top - BOARD.y) * k, w: r.width * k, h: r.height * k };
}
function tutDraw(now) {
  if (!tut.on || !tut.focus) return;
  const r = tutFocusRect();
  if (!r) return;
  const p = 7, a = 0.5 + 0.5 * Math.sin(now / 200), x = r.x - p, y = r.y - p, w = r.w + 2 * p, h = r.h + 2 * p;
  const path = () => { ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x, y, w, h, 14); else ctx.rect(x, y, w, h); };
  ctx.save(); boardTransform(); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.setLineDash([]);
  ctx.beginPath(); ctx.rect(VIEW.x0, VIEW.y0, viewW(), viewH()); if (ctx.roundRect) ctx.roundRect(x, y, w, h, 14); else ctx.rect(x, y, w, h);
  ctx.fillStyle = 'rgba(8,16,12,0.5)'; ctx.fill('evenodd');
  path(); ctx.shadowColor = `rgba(255,210,110,${0.6 + 0.4 * a})`; ctx.shadowBlur = 18 + 14 * a;
  ctx.strokeStyle = `rgba(255,214,120,${0.75 + 0.25 * a})`; ctx.lineWidth = 4 + 2 * a; ctx.stroke();
  ctx.shadowBlur = 0; ctx.strokeStyle = 'rgba(31,58,42,0.8)'; ctx.lineWidth = 1.5; path(); ctx.stroke();
  // a bobbing arrow that points at it from whichever side has room
  const cx = x + w / 2, below = y < (VIEW.y0 + VIEW.y1) / 2, bob = 6 * Math.sin(now / 160);
  const ay = below ? y + h + 16 + bob : y - 16 - bob, dir = below ? -1 : 1;
  ctx.beginPath(); ctx.moveTo(cx, ay + dir * 10); ctx.lineTo(cx - 11, ay - dir * 6); ctx.lineTo(cx + 11, ay - dir * 6); ctx.closePath();
  ctx.fillStyle = '#ffd67a'; ctx.strokeStyle = '#1f3a2a'; ctx.lineWidth = 2; ctx.fill(); ctx.stroke();
  ctx.restore();
}
// while the coach waits on its button, the swing key presses it; during the demo the game has the swing
function tutKey(e) {
  if (!tut.on || screen !== 'game' || overlay) return false;
  if (e.key === 'Escape') return false;
  if (tut.wait && e.key === 'Enter') { e.preventDefault(); if (!e.repeat) tutButton(); return true; }
  if (tut.phase === 'demo' || tut.phase === 'intro') { if (e.key === 'Enter') e.preventDefault(); return true; }
  return false;
}
$('coachSkip').onclick = () => { Sound.ui(); if (!tut.on) { $('coach').hidden = true; return; } tutEnd(); afterIntro(); };
