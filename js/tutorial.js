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

const tut = { on: false, phase: '', step: '', wait: false, n: 0, lastState: '', text: '', pauseNext: false, miss: false };
const TUT_PRACTICE = 2;
const tutDemo = () => tut.on && tut.phase === 'demo';      // the game's own swing: no stats or awards

function tutStart() {
  if (tut.on) tutEnd(false);
  goGame('round', 'meadow', [{ name: playerName(), look: playerLook(), me: true }]);
  weather = WEATHER.fair;                                  // a plain day to learn on
  Object.assign(tut, { on: true, phase: 'intro', step: 'intro', wait: true, n: 0, lastState: '', text: '', pauseNext: false, miss: false });
  setPractice(true);                                       // the demo is a practice swing: the ball stays on the tee
  $('coach').hidden = false;
  tutRender();
}
function tutEnd(done = true) {
  if (tut.on && (sw.state === 'back' || sw.state === 'down')) swCancel();
  tut.on = false; tut.wait = false; $('coach').hidden = true; tutFocusHtml(null);
  if (done && !save.tutorialDone) { save.tutorialDone = true; writeSave(); }
}
const swingWord = () => (touchMode ? 'the screen' : keyLbl('swing')).replace('ENTER', 'Enter');
const tapColors = () => settings.colorblind
  ? '<b class="c-on">white ●</b> on the beat, <b class="c-early">amber ▲</b> rushed, <b class="c-late">blue ■</b> dragged'
  : '<b class="c-on">green</b> on the beat, <b class="c-early">red</b> rushed, <b class="c-late">blue</b> dragged';
const RED = () => settings.colorblind ? '<b class="c-early">amber</b>' : '<b class="c-early">red</b>';
const BLUE = '<b class="c-late">blue</b>';

// what the coach says at each step: title, body, an optional button, and what to point at
function tutCopy() {
  const k = touchMode ? '<b>anywhere on the screen</b>' : `<kbd>${swingWord()}</kbd>`, kk = touchMode ? 'tap' : `<kbd>${swingWord()}</kbd>`;
  const n = SHOTS[game.shotIdx].beats, nums = [...Array(n)].map((_, i) => i + 1).join(' · ');
  const key = a => touchMode ? '' : ` (or <kbd>${keyLbl(a)}</kbd>)`;
  switch (tut.step) {
    case 'intro': return { title: 'Welcome to Tempo Tees', body: `Golf here is rhythm, not strength. Every swing is a slow, steady <b>backswing</b>, then a quick <b>downswing</b> tapped in time with the beat. Watch one first.`, btn: 'Show me' };
    case 'demoBack': return { title: 'The backswing', body: 'The golfer holds to swing back. The <b>power bar</b> fills one click at a time; the line near the top is full power.', focus: 'meter' };
    case 'demoTop': return { title: 'Let go at the top', body: `Now the <b>downswing</b>. A playhead will sweep along the arc in time with the clicks. Each numbered <b class="c-on">green circle</b> is a beat, exactly as wide as "on time". Tap as the playhead passes through each circle.`, btn: 'Play it', focus: 'arc' };
    case 'demoTaps': return { title: 'Tap, tap, tap, tap', body: 'Every tap inside its circle turns green…', focus: 'arc' };
    case 'demoFly': return { title: 'Dead straight', body: 'All four on the beat, so the ball flies straight at the target.', focus: 'arc' };
    case 'colors': return { title: 'Early, late, and where it goes', body: `Miss a circle and the tap changes colour. ${RED()} is <b>rushed</b> (tapped early): the ball curves <b>left</b>, a draw, or a hook if you're well off. ${BLUE} is <b>dragged</b> (late): it curves <b>right</b>, a fade, or a slice. The further off the beat, the more it bends.`, btn: 'Your turn', focus: 'arc' };
    case 'practiceOn': return { title: 'Practice swings', body: `The <b>Practice</b> button up top${key('practice')} turns practice swings on and off. While it's on you make the whole swing but the ball stays put, so you can get the feel first. <b>It's on now</b> for your first ${TUT_PRACTICE} swings.`, btn: 'Got it', focus: 'practiceBtn' };
    case 'practiceOff': return { title: 'Now turn practice off', body: `${touchMode ? 'Tap' : `Press <kbd>${keyLbl('practice')}</kbd> or click`} <b>Practice</b> up top to turn practice swings <b>off</b>. Then your next swing hits the ball for real. You can turn it back on before any shot.`, focus: 'practiceBtn' };
    case 'hold': return tut.phase === 'practice'
      ? { title: `Practice swing ${tut.n + 1} of ${TUT_PRACTICE}`, body: `Practice is <b>on</b>, so the ball stays put. Press and <b>hold</b> ${k} to swing back.`, focus: 'meter' }
      : { title: 'Now for real', body: `Practice is <b>off</b>: this one flies. Hold ${k}, let go at the top, and tap the beats.`, focus: 'meter' };
    case 'top': return { title: 'Let go at the top', body: 'Keep holding… and <b>let go</b> when the bar reaches the line. Hold too long and the club starts to wobble.', focus: 'meter' };
    case 'over': return { title: 'Past the top!', body: '<b>Let go now</b>: a little overswing adds distance but can send the ball off line.', focus: 'meter' };
    case 'pause': return { title: 'Ready for the beats?', body: `The playhead waits for you this time. When you're ready it sets off after a short pause: ${kk} on each beat as the playhead crosses its circle: ${nums}.`, btn: 'Ready', focus: 'arc' };
    case 'taps': return { title: 'Tap the beats', body: `${touchMode ? 'Tap' : 'Press'} ${k} as the playhead crosses each circle: ${nums}.`, focus: 'arc' };
    case 'pResult': return { title: `Practice swing ${tut.n} of ${TUT_PRACTICE}`, body: `The faint line shows where it would have gone, and the arc shows each tap: ${tapColors()}. ${touchMode ? 'Tap' : 'Press'} ${k} to reset.`, focus: 'arc' };
    case 'fly': return { title: 'There it goes', body: 'Watch where it finishes…' };
    case 'feedback': return { title: 'The shot card', body: `Top right, under the scorecard: what the ball did and how far off line, then each tap: <b>perfect</b>, or how many ms early or late. <b>More info</b>${key('details')} explains why: power, timing, wind and lie.`, btn: 'Next', focus: 'insight', side: 'm' };
    case 'lieWind': return { title: 'Lie, wind and weather', body: 'Bottom right: check it before every shot. The <b>lie</b>: how the ball sits and how much distance it keeps (tee and fairway 100%, rough and sand less). The yards <b>to the pin</b>. The <b>wind</b>: the arrow shows where it blows; behind you it carries farther, into you it falls short, across it pushes the ball sideways. And the <b>weather</b>: sun bakes the ground firm so the ball runs out; rain softens it, so the ball stops quickly and putts roll slower.', btn: 'Next', focus: 'lie', side: 'm' };
    case 'view': return { title: "The golfer's view", body: `Bottom left: what your golfer sees down the line. It's the best way to check whether a shot's flight will clip a <b>tree</b> or catch anything else on the way: the dotted line is the ball's path, and it turns <b>red</b> where something's in the way. Click it${key('view')} to go full screen, and again to come back.`, btn: 'Next', focus: 'inset', side: 'm' };
    case 'toGreen': return { title: 'Now the short game', body: 'Most strokes are played round the green. Over to the practice green for a chip and a putt.', btn: 'Take me there' };
    case 'chipGo': return { title: 'A chip', body: `${tut.miss ? '<b>Use Chip for this one.</b> ' : ''}Just off the green the shot type is set to <b>Chip</b>${key('shot')}: two beats, a short pop that lands on the green and rolls out like a putt. Aim at the flag and hit it; for a short chip, let go well before the top.`, focus: 'shot' };
    case 'chipFly': return { title: 'Up and running', body: 'It lands softly, then rolls, slowing down as it goes.' };
    case 'chipRest': return { title: 'Nice chip', body: 'Land it on the edge of the green and let it run to the hole. Now putt it in.', btn: 'Putt' };
    case 'puttGo': return { title: 'Putting', body: touchMode
      ? 'Aim with ◀ ▶ or tap where to roll it, then press and hold anywhere: the longer you hold, the harder the putt. Let go to stroke it. The dots show which way the green slopes.'
      : `Aim with ${keyLbl('left')} ${keyLbl('right')} or a click, then hold ${keyLbl('swing')} for pace: the longer you hold, the harder the putt. Let go to stroke it. The dots show which way the green slopes.` };
    case 'puttAgain': return { title: 'Close', body: `Putt again from there${touchMode ? ' (tap to line up)' : ` (${keyLbl('swing')} to line up)`}. Putting is mostly pace: die it at the hole.` };
    case 'puttIn': return { title: 'In the hole!', body: "That's the whole game: tempo off the tee, touch round the green.", btn: 'Next' };
    case 'done': return { title: "You're ready", body: 'Coins and skill points sit at the top of the screen. Coins come from good scores, the Hole of the Day and Head to Head, and go on gear, looks and mulligans in the Pro Shop. Skill points are rarer: earn them in the career and in <b>Skills</b>, where challenges also unlock shot shaping and the punch, pitch and flop.', btn: 'Finish' };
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
  if (html === tut.text) return;
  tut.text = html;
  $('coachBody').innerHTML = html;
  if (c.btn) $('tutGo').onclick = tutButton;
  if (c.alt) $('tutAlt').onclick = () => { Sound.ui(); tutEnd(); };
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
function tutButton() {
  const now = performance.now();
  Sound.ui();
  switch (tut.step) {
    case 'intro':                                      // the demo: the game swings by itself
      tut.phase = 'demo'; setShot(0, true); setShape(0, true); sw.aim = 0;
      swStart(now, SHOTS[0].beats); tutGo('demoBack'); break;
    case 'demoTop': sw.autoTap = true; swResume(now); tutGo('demoTaps'); break;
    case 'colors':
      swCancel(); sw.ghost = null;
      tut.phase = 'practice'; tut.n = 0; tut.pauseNext = true; if (!game.practice) setPractice(true); tutGo('practiceOn', true); break;
    case 'practiceOn': tutGo('hold'); break;
    case 'pause': swResume(now); tutGo('taps'); break;
    case 'feedback': if (game.awaitNext) nextShot(now); tutGo('lieWind', true); break;
    case 'lieWind': tutGo('view', true); break;
    case 'view': fpBig = false; tutGo('toGreen', true); break;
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
  game.awaitNext = false; insightClear();
  startRound('practice', [{ name: playerName(), look: playerLook(), me: true }]);
  game.challenge = { tut: true,
    shot: s => { if (s.holed) { insightClear(); Sound.cup(); game.ball = Object.assign({}, game.def.pin); game.awaitNext = true; tutGo('puttIn', true); return true; }
      game.ball = Object.assign({}, s.rest); insightRest(s, `${Math.round(Math.hypot(s.rest.x - game.def.pin.x, s.rest.y - game.def.pin.y) * 3)} feet from the hole`); game.awaitNext = true; return true; },
    putt: r => { if (r === 'holed') { tutGo('puttIn', true); return true; } game.awaitNext = true; tutGo('puttAgain'); return true; },
    next: now => { if (tut.phase === 'putt' && game.view === 'putt') { game.awaitNext = false; puttNext(now); tutGo('puttGo'); } else if (tut.phase === 'chip' && tut.step !== 'chipRest') { game.awaitNext = false; setupShot(true); } },
  };
  game.ball = { x: game.def.pin.x - 2, y: game.def.pin.y - 19 };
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
  if (st === 'fly') tutGo('feedback', true);
  else if (st === 'chipFly') tutGo('chipRest', true);
}
// the step to show while waiting for the next swing in each part
const READY = { practice: 'hold', real: 'hold', chip: 'chipGo' };
// follow the swing each frame and move the lesson along
function tutUpdate(now) {
  if (!tut.on || screen !== 'game') return;
  const st = sw.state, prev = tut.lastState;
  tut.lastState = st;
  if (tut.phase === 'demo') {
    if (tut.step === 'demoBack' && st === 'back' && now - sw.holdStart >= sw.T.full) { swRelease(sw.holdStart + sw.T.full); swHold(); tutGo('demoTop', true); }
    if (st === 'practice' && prev !== 'practice') tutGo('demoFly');                 // the demo's ghost ball flies
    if (st === 'practice' && tut.step === 'demoFly' && now > sw.practiceEnd - 600) tutGo('colors', true);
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
  else if (st === 'practice') { if (prev !== 'practice') tut.n++; tutGo('pResult'); }
  else if (st === 'flight') { if (prev !== 'flight') tutFlight(sw.shot); }
  else if (game.awaitNext) tutRest();
  else if (st === 'aim') {
    if (tut.phase === 'practice' && !game.practice) tut.phase = 'real';             // they turned practice off
    else if (tut.phase === 'practice' && tut.n >= TUT_PRACTICE) { if (tut.step !== 'practiceOff') tutGo('practiceOff'); return tutRender(); }
    const r = READY[tut.phase] || 'hold';
    if (tut.step !== r) { tutGo(r); tut.miss = miss; }
  }
  tutRender();
}
// the spotlight: everything but the part the coach is talking about dims, and that part gets a bright,
// pulsing gold ring (HTML controls are found on the page and outlined the same way)
function tutFocusRect() {
  const f = tut.focus;
  if (f === 'meter') { const a = fromMeter({ x: -(HUD.mx || METER.x1), y: METER.y0 }), b = fromMeter({ x: HUD.mx || METER.x1, y: HUD.cardBot || METER.y1 }); return { x: a.x, y: a.y, w: b.x - a.x, h: b.y - a.y }; }
  if (f === 'arc') { const a = fromMeter({ x: -BEAT_R - 24, y: BAR.full - BEAT_R - 28 }), b = fromMeter({ x: BEAT_R + 24, y: BAR.full + 16 }); return { x: a.x, y: a.y, w: b.x - a.x, h: b.y - a.y }; }
  if (f === 'insight') return ins.box;
  if (f === 'lie') return liePanelBox(false);
  if (f === 'inset') return fpBig ? null : FP_INSET;
  const el = f === 'practiceBtn' ? $('practiceBtn') : f === 'shot' ? $('shotWrap') : f === 'club' ? $('dock') : null;
  if (!el || !el.offsetWidth) return null;
  const r = el.getBoundingClientRect(), k = 1 / BOARD.s;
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
