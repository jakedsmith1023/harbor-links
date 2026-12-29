'use strict';
// Screens (home, settings, game, and the menus in screens.js), overlays (pause, scorecard), input
// routing and the main loop.

let screen = 'home', overlay = null;
const menuButtons = [...document.querySelectorAll('#home [data-go]')];
const PANELS = ['meet', 'pgBar', 'tempoLab', 'splash', 'home', 'settings', 'pause', 'card', 'verTag', 'iosTip', 'creator', 'shop', 'awards', 'career', 'coursePick', 'coinBadge', 'hotd', 'h2h', 'practice', 'clubhouse', 'statsScreen'];
function hideAll() { pausedOver = null; pauseSoon = false; document.body.classList.remove('paused'); PANELS.forEach(id => { $(id).hidden = true; }); closeMenu(); if (!tut.on) $('coach').hidden = true; }
// the board is laid out differently in the game (side columns for the controls), so refit on every change
function setScreen(s) {
  if (screen === 'game' && s !== 'game' && s !== 'splash') {         // leaving a round for a menu: put the game away
    $('controls').hidden = true; gameInterrupt(); clearWord(); Sound.setDuck(false); Sound.play('home');
  }
  screen = s; fitCanvas(); if (s !== 'game') document.body.classList.remove('swinging', 'herocard');
  if (touchMode && s !== 'game') requestAnimationFrame(() => { const p = $(s) && $(s).querySelector('.panel'); if (p) p.scrollTop = 0; else { const q = document.querySelector('#stage > .screen:not([hidden]) > .panel'); if (q) q.scrollTop = 0; } });      // 0.28: a page opens at its top
}
function goHome() {
  setScreen('home'); overlay = null; hideAll(); game.career = null;
  $('home').hidden = false; $('verTag').hidden = false; $('coinBadge').hidden = false; $('controls').hidden = true;
  gameInterrupt(); clearWord(); Sound.setDuck(false); Sound.play('home'); refreshCoins();
  const best = profile.records.round_meadow;
  $('best').textContent = best != null ? `Best round at Willow Brook: ${best} (${toPar(best - coursePar(COURSES.meadow))})` : '';
  $('iosTip').hidden = !(isIOS && !standalone && !save.iosTipDone);
  if (document.activeElement && menuButtons.includes(document.activeElement)) document.activeElement.blur();     // 0.23: nothing highlighted until you use the arrows
}
// the lesson is over: straight to the clubhouse menu
function afterIntro() { goHome(); }

/* ---------- the title screen: the course loads, then any key (or a tap) starts, which also lets the sound play ---------- */
let splashReady = false;
function bootSplash() {
  setScreen('splash'); hideAll(); $('splash').hidden = false; $('controls').hidden = true;
  $('splashGo').textContent = touchMode ? 'Tap to start' : 'Press any key to start';
  const t0 = performance.now(), dur = 500;
  splashBeats(t0);
  // 0.28: get the first hole ready a piece at a time behind the title, with a breath between so taps still land
  const steps = [() => readyCourse(COURSES.meadow), () => turfFor(COURSES.meadow.holes[0]), () => courseTurf(COURSES.meadow.world)];
  const step = () => { const f = steps.shift(); if (!f) return; try { f(); } catch (e) { console.error(e); } setTimeout(step, 30); };
  setTimeout(step, 60);
  const tick = () => {
    const k = Math.min(1, (performance.now() - t0) / dur);
    if (k < 1) return requestAnimationFrame(tick);
    splashReady = true; $('splashGo').hidden = false;
  };
  requestAnimationFrame(tick);
}
// 0.20: the four golf balls light up in turn, a ping on each (once the browser lets the page make sound)
function splashBeats(t0) {
  const balls = [...$('splashBeats').children], STEP = 230, BAR = STEP * 7;
  let last = -1;
  const tick = () => {
    if (screen !== 'splash') { balls.forEach(b => b.classList.remove('on')); return; }
    const t = performance.now() - t0, i = Math.floor((t % BAR) / STEP), n = Math.floor(t / STEP);
    if (n !== last) { last = n; balls.forEach((b, k) => b.classList.toggle('on', k === i));
      if (i < 4 && Sound.canPing()) Sound.ping(i); }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
function splashStart() {
  if (!splashReady) return;
  splashReady = false; Sound.init();
  [0, 1, 2, 3].forEach(i => setTimeout(() => Sound.ping(i), 30 + i * 110));       // a quick run up the four on the way in
  if (!save.tutorialDone) { goFull(); tutStart(); } else goHome();
}
$('splash').addEventListener('pointerdown', e => { e.preventDefault(); splashStart(); });
// iPhone Safari can't go full screen from a web page; added to the Home Screen it opens with no browser bars
const isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const standalone = navigator.standalone || matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches;
$('iosTipX').onclick = () => { save.iosTipDone = true; writeSave(); $('iosTip').hidden = true; };
function goSettings() { setScreen('settings'); hideAll(); $('settings').hidden = false; fillSettings(); $('settings').scrollTop = 0; $('backBpm').focus(); }
// mode: 'range', 'round' (arg: the course; players: friends on this device) or 'career' (arg: the event)
function goGame(mode, arg, players, range, extra) {
  lastGame = [mode, arg, players, range];
  setScreen('game'); overlay = null; hideAll(); $('controls').hidden = false; clearWord();
  metroOn = settings.metronome; applyGear(); refreshCoins();
  if (document.activeElement) document.activeElement.blur();
  if (tut.on && !tut.starting && mode !== 'range') tutEnd(false);      // (not when it's the lesson itself teeing off)
  Object.assign(game, { career: null, drill: null, challenge: null, allow: null, hotd: null, h2h: null, windSeed: null }); $('coach').hidden = true;
  if (mode === 'range') startRange();
  else if (mode === 'career' && EVENTS[arg].type === 'lesson') { startRange(); lessonBegin(arg); }
  else if (mode === 'career') {
    careerBegin(arg); const ev = game.career.ev;
    game.teeSetNext = myTee();       // freshmen play the reds; back a set each year, or sooner if your scores earn it
    startRound(ev.course, careerPlayers(ev), ev.holes);
    const w = game.career.wager, bc = game.career.betClub;
    const prize = ev.type !== 'bet' ? '' : bc == null ? ' · JUST FOR PRIDE' : ` · WIN HIS ${CLUBS[bc].n.toUpperCase()}`;      // 0.25.1: what's really on the line
    holeNote(ev.fmt === 'skins' ? `${ev.name.toUpperCase()} · ${ev.holes[1]} SKINS${w ? ` AT $${Math.floor(w / ev.holes[1])} EACH` : prize} · TIES CARRY OVER` : ev.type === 'bet' ? `${ev.name.toUpperCase()} · MATCH PLAY${w ? ` · $${w} ON ${ev.holes[1]} HOLES` : prize}` : isMatchEv(ev) ? `${ev.name.toUpperCase()} · MATCH PLAY VS ${ev.opp.toUpperCase()}`
      : ev.type === 'team' ? `VS ${RIVALS[ev.school][0].toUpperCase()} · #${profile.career.seed || ev.teamSize} SEED · LOW ${TEAM_COUNT} COUNT` : ev.type === 'tryout' ? `${ev.name.toUpperCase()} · TOP ${ev.spots} OF ${ev.field}` : `${ev.name.toUpperCase()} · ${ev.qual ? `TOP ${ev.cut} GO TO STATE` : `TOP ${ev.cut} MEDAL`}`);
  }
  else { if (extra) Object.assign(game, extra); else game.teeSetNext = qrTee ?? Math.max(autoTee(), profile.tee || 0); startRound(arg, players, range); }      // 0.26: quick rounds: the tees you picked
  syncControls();
}
let lastGame = null;
const toPar = d => d === 0 ? 'E' : d > 0 ? `+${d}` : `${d}`;

menuButtons.forEach(b => b.onclick = () => homeGo(b.dataset.go));
// the career, the Hole of the Day and Head to Head need a player (a name and a golfer): make one first
const NEEDS_PLAYER = ['career', 'hotd', 'h2h'];
// 0.19: still under construction. The buttons stay on the home screen, locked; take a name out of this list to open one
const LOCKED = ['hotd', 'h2h', 'green', 'online'];      // (0.26: and none of them has a button on the home screen until it's ready)
function homeGo(g, quiet) {
  Sound.init(); if (!quiet) Sound.ui();
  if (LOCKED.includes(g)) return toast('Coming soon: still under construction', { small: true });
  backTo = 'home';
  if (g === 'career' && !profile.metCoach && !profile.career.stage) return goMeet();          // 0.18: the career starts with the coach saying hello
  if (NEEDS_PLAYER.includes(g) && !profile.created) return goCreator(true, g);
  if (g === 'career') goCareer(); else if (g === 'round') goCoursePick(); else if (g === 'hotd') goHotd(); else if (g === 'h2h') goH2h();
  else if (g === 'skills' || g === 'practice') goPractice(); else if (g === 'clubhouse') goClubhouse(); else if (g === 'settings') goSettings();
  else if (g === 'range') { goFull(); goGame('range'); }
  else if (g === 'green') { goFull(); practiceGreen(); }
}
// the clubhouse: the shop, your golfer, your awards and the settings (their Back comes back here)
let backTo = 'home';
function goClubhouse() {
  setScreen('clubhouse'); hideAll(); $('clubhouse').hidden = false; $('coinBadge').hidden = false; backTo = 'home';
  $('clubhouse').querySelector('[data-club]').focus();
}
document.querySelectorAll('#clubhouse [data-club]').forEach(b => b.onclick = () => {
  Sound.ui(); const g = b.dataset.club; backTo = 'clubhouse';
  if (g === 'shop') goShop(); else if (g === 'creator') goCreator(!profile.created); else if (g === 'awards') goAwards(); else if (g === 'stats') goStats(); else if (g === 'skills') goPractice(); else goSettings();
});
// Back, the × in the corner and Escape all leave a screen without changing anything
function goBack() { Sound.ui(); if (screen === 'creator') draftLook = null; if (screen === 'career' && !$('calView').hidden) return showHub('hub'); if (backTo === 'clubhouse' && screen !== 'clubhouse') goClubhouse(); else if (backTo === 'career' && screen !== 'career') goCareer(); else goHome(); }
document.querySelectorAll('.screen .back').forEach(b => b.onclick = goBack);
document.querySelectorAll('#stage > .screen:not(#home):not(#splash) > .panel').forEach(p => {
  if (p.closest('#card') || p.closest('#pause')) return;
  const x = document.createElement('button'); x.className = 'xclose'; x.setAttribute('aria-label', 'Close'); x.textContent = '×';
  x.onclick = goBack; p.prepend(x);
});
// on phones and tablets, playing goes full screen and sideways where the browser allows it (not iPhone Safari)
function goFull() {
  if (!touchMode || document.fullscreenElement) return;
  const el = document.documentElement;
  if (el.requestFullscreen) el.requestFullscreen({ navigationUI: 'hide' }).then(() => window.screen.orientation?.lock?.('landscape').catch(() => {})).catch(() => {});
}
addEventListener('fullscreenchange', () => { fitKey = ''; fitCanvas(); });

/* ---------- settings ---------- */
const S_FMT = { backBpm: v => `${v} bpm`, downBpm: v => `${v} bpm`, music: v => `${Math.round(v * 100)}%`, sfx: v => `${Math.round(v * 100)}%` };
function fillSettings() {
  for (const k in S_FMT) $(k).value = settings[k];
  $('metroDefault').checked = settings.metronome;
  $('colorblind').checked = settings.colorblind;
  $('gfx').value = settings.gfx; $('pace').value = settings.pace; $('puttBeat').checked = settings.puttBeat; $('vibrate').checked = settings.vibrate;
  renderKeys();
  renderSettings();
}
function renderSettings() {
  for (const k in S_FMT) $(k + 'Out').textContent = S_FMT[k](settings[k]);
  const r = settings.downBpm / settings.backBpm;
  const st = save.stats;
  const n = (v, one, many = one + 's') => `${v} ${v === 1 ? one : many}`;
  $('stats').textContent = `${n(st.rounds, 'round')} · ${n(st.holes, 'hole')} · ${n(st.swings, 'swing')} · ${n(st.perfect, 'Tempo Time')}`;
  $('ver').textContent = `Tempo Tees ${STAGE} · version ${VERSION}`;
  $('ratio').textContent = `Full backswing ${(DOWN_CLICKS * 60 / settings.backBpm).toFixed(1)} s · a downswing tap every ${Math.round(60000 / settings.downBpm)} ms · ${r.toFixed(1)} : 1 (tour swings are about 3 : 1)`;
}
for (const k in S_FMT) $(k).oninput = () => { settings[k] = +$(k).value; saveSettings(); Sound.volumes(); renderSettings(); };
$('metroDefault').onchange = () => { settings.metronome = metroOn = $('metroDefault').checked; saveSettings(); };
$('colorblind').onchange = () => { settings.colorblind = $('colorblind').checked; saveSettings(); applyPalette(); };
$('gfx').onchange = () => { settings.gfx = $('gfx').value; perfCap = 2; perfLow = false; saveSettings(); fitKey = ''; fitCanvas(); };
$('pace').onchange = () => { settings.pace = $('pace').value; saveSettings(); };
$('puttBeat').onchange = () => { settings.puttBeat = $('puttBeat').checked; saveSettings(); };
$('vibrate').onchange = () => { settings.vibrate = $('vibrate').checked; saveSettings(); buzz(40); };
$('quickBack').onclick = () => { settings.backBpm = 140; saveSettings(); Sound.ui(); fillSettings(); };      // 0.26: a full backswing in under two seconds
$('resetSettings').onclick = () => { Object.assign(settings, defaultSettings()); saveSettings(); Sound.volumes(); applyPalette(); fillSettings(); };
$('replayTut').onclick = () => { Sound.ui(); tutStart(); };
/* 0.17: the Tempo Lab: the driving range with two big dials, backswing and downswing. Turn them and your
   next swing uses the new tempo, so you can feel it right there. */
const LAB = { back: ['backBpm', 60, 160], down: ['downBpm', 150, 480] };
function renderLab() {
  for (const k in LAB) {
    const [key, lo, hi] = LAB[k], v = settings[key];
    $(k === 'back' ? 'labBack' : 'labDown').textContent = v;
    $(k === 'back' ? 'labBackDial' : 'labDownDial').style.setProperty('--p', ((v - lo) / (hi - lo)).toFixed(3));
  }
  const r = settings.downBpm / settings.backBpm;
  $('labNote').textContent = `A full backswing takes ${(DOWN_CLICKS * 60 / settings.backBpm).toFixed(1)} s; a tap every ${Math.round(60000 / settings.downBpm)} ms on the way down · ${r.toFixed(1)} : 1 (tour swings are about 3 : 1). Swing away to try it.`;
}
function openTempoLab() { Sound.ui(); goFull(); goGame('range'); game.lab = true; $('tempoLab').hidden = false; renderLab(); }
document.querySelectorAll('[data-lab]').forEach(b => b.onclick = e => {
  const [key, lo, hi] = LAB[b.dataset.lab]; settings[key] = clamp(settings[key] + +b.dataset.d, lo, hi);
  saveSettings(); Sound.ui(); renderLab(); e.currentTarget.blur();
});
$('labReset').onclick = e => { settings.backBpm = DEFAULTS.backBpm; settings.downBpm = DEFAULTS.downBpm; saveSettings(); renderLab(); e.currentTarget.blur(); };
$('labDone').onclick = () => { Sound.ui(); game.lab = false; $('tempoLab').hidden = true; goSettings(); };
$('tempoLabBtn').onclick = openTempoLab;
$('pgChip').onclick = e => { pgMode('chip'); e.currentTarget.blur(); };
$('pgPutt').onclick = e => { pgMode('putt'); e.currentTarget.blur(); };
$('pgPlace').onclick = e => { pgPlace(); e.currentTarget.blur(); };

/* ---------- key remapping ---------- */
let capturing = null;                      // the action waiting for its new key
function renderKeys() {
  $('keyList').innerHTML = KEY_ACTIONS.map(([a, name]) =>
    `<div class="keyrow"><span>${name}</span><button data-act="${a}" class="keybtn${capturing === a ? ' wait' : ''}">${capturing === a ? 'Press a key…' : keyName(settings.keys[a])}</button></div>`).join('');
  $('keyList').querySelectorAll('.keybtn').forEach(b => b.onclick = () => { capturing = capturing === b.dataset.act ? null : b.dataset.act; renderKeys(); if (capturing) $('keyList').querySelector('.wait').focus(); });
}
// the next key press goes to the action being set; if another action had that key, they swap
function captureKey(e) {
  e.preventDefault();
  const a = capturing; capturing = null;
  if (!(e.key === 'Escape' && a !== 'pause') && !['Shift', 'Control', 'Alt', 'Meta', 'CapsLock'].includes(e.key)) {
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key, other = Object.keys(settings.keys).find(x => x !== a && sameKey(settings.keys[x], k));
    if (other) settings.keys[other] = settings.keys[a];
    settings.keys[a] = k; saveSettings(); Sound.ui();
  }
  renderKeys(); syncControls();
}
$('resetKeys').onclick = () => { settings.keys = Object.assign({}, DEFAULT_KEYS); capturing = null; saveSettings(); renderKeys(); syncControls(); };
const sameKey = (a, b) => a.toLowerCase() === b.toLowerCase();
// the game reads the default keys; a rebound key stands in for its action's default
function mapKey(e) {
  for (const [a, , def] of KEY_ACTIONS) {
    const k = settings.keys[a];
    if (k !== def && sameKey(e.key, k)) return { key: def, repeat: e.repeat, preventDefault: () => e.preventDefault() };
  }
  // a default key that now belongs to another action does nothing on its own
  for (const [a, , def] of KEY_ACTIONS) if (settings.keys[a] !== def && sameKey(e.key, def) && def !== 'Enter' && def !== 'Escape') return null;
  return e;
}
$('settingsBack').onclick = goBack;

/* ---------- pause and scorecard ---------- */
// show the end-of-round (or event, or challenge) card; with skill points to spend it offers the Skills screen
function cardOpen() {
  if (overlay === 'pause') pausedOver = 'card'; else overlay = 'card';       // (the menu is up: the card waits under it)
  $('card').hidden = false;
  requestAnimationFrame(fitCard);
  // 0.20: skill points are spent between rounds, never in the middle of one
  const mid = game.mode === 'round' && game.holes && game.holeIdx < game.holes.length - 1;
  const b = $('cardSkills'); b.hidden = !(profile.sp > 0 && !tut.on && !mid);
  b.textContent = `Spend ${profile.sp} skill point${profile.sp === 1 ? '' : 's'}`;
  if (overlay === 'card') $('cardNext').focus();
}
$('cardSkills').onclick = () => { Sound.ui(); overlay = null; $('card').hidden = true; backTo = game.career ? 'career' : 'home'; goPractice(); setTimeout(() => $('skillList').scrollIntoView({ block: 'start' }), 30); };
// 0.27: the menu opens on top of everything, the scorecard and any pop-up included, and puts you back where you were
// (asked for while a ball is moving, it opens the moment the ball stops)
let pausedOver = null, pauseSoon = false;
function pauseGame() {
  if (overlay === 'pause') return;
  if (!overlay && ballMoving()) { pauseSoon = true; return; }
  pauseSoon = false; closeMenu();
  pausedOver = overlay; if (!overlay) gameInterrupt();
  document.body.classList.add('paused'); overlay = 'pause'; $('pause').hidden = false; $('resume').focus();
  $('restart').hidden = !!(game.hotd || game.h2h);           // no do-overs in the daily and rated games (0.17: the career has its restart back)
  $('restart').textContent = game.challenge ? 'Restart challenge' : game.mode === 'range' ? 'Restart practice' : game.career && game.career.ev.type === 'lesson' ? 'Restart lesson' : game.career && isMatchEv(game.career.ev) ? 'Restart match' : game.players && game.players.length > 1 ? 'Restart match' : 'Restart round';
}
function resumeGame() { overlay = pausedOver; pausedOver = null; document.body.classList.remove('paused'); $('pause').hidden = true; document.activeElement.blur(); if (overlay === 'card') $('cardNext').focus(); }
$('resume').onclick = resumeGame;
// start this round (or match, or range session) over from the first tee
$('restart').onclick = () => {
  if (!lastGame) return; hideAll(); const [m, a, pl, rg] = lastGame;
  if (m === 'challenge') return challengeStart(a);
  goGame(m, a, pl && pl.map(p => ({ name: p.name, look: p.look, me: p.me, cpu: p.cpu })), rg);
};
$('quit').onclick = () => { if (tut.on) tutEnd(); goHome(); };
$('menuBtn').onclick = e => { e.currentTarget.blur(); pauseGame(); };

let cardActs = {};
// 0.23: the long card shrinks to fit the screen, the way you'd hold it further away, rather than scrolling
function fitCard() {
  const p = $('card').querySelector('.paper'); if (!p || p.hidden) return;
  p.style.zoom = 1;
  const pan = $('card').querySelector('.panel'), w = pan.clientWidth - 36, rest = pan.scrollHeight - p.offsetHeight, h = pan.scrollHeight > pan.clientHeight + 1 ? pan.clientHeight - rest - 6 : 1e4;
  p.style.zoom = Math.max(0.45, Math.min(1, w / p.offsetWidth, h / p.offsetHeight)).toFixed(3);
  pan.scrollTop = 0;
}
addEventListener('resize', () => { if (!$('card').hidden) fitCard(); });
const many0 = () => game.players.length > 1;
function openCard() {
  hideWord();
  const car = game.career, holes = game.holes, n = game.scores.length;
  // 0.19: a match is over as soon as it's decided (up 2 with 1 to play): no need to play out the rest
  if (car && isMatchEv(car.ev) && matchDecided(matchTally())) holes.length = game.holeIdx + 1;
  const last = game.holeIdx === holes.length - 1;
  const match = !!car && isMatchEv(car.ev);
  // 0.26: quick play keeps walking: between holes, just where you stand (a match still shows its card)
  if (quick() && !last && !match && !many0()) {
    const tp0 = game.scores.reduce((a, b) => a + b, 0) - holes.slice(0, n).reduce((a, h) => a + h.par, 0);
    const line0 = `${toPar(tp0)} THROUGH ${n}${car ? ` · ${ordinal(myPlaceNow()).toUpperCase()} OF ${car.field.length + 1}` : ''}`;
    startHole(game.holeIdx + 1); holeNote(line0); return;
  }
  const cls = d => d <= -2 ? 'eagle' : d === -1 ? 'birdie' : d === 0 ? 'par' : d === 1 ? 'bogey' : 'double';
  const many = game.players.length > 1, sum = a => a.reduce((x, y) => x + (y || 0), 0);
  const total = game.scores.reduce((a, b) => a + b, 0), parPlayed = holes.slice(0, n).reduce((a, h) => a + h.par, 0), tp = total - parPlayed;
  // 0.24: a plain club card, as simple as it gets: the hole, your tees' yardage, par, then each player's scores,
  // handwritten in ink as if just pencilled in, the newest one writing itself on. Out, In and the total.
  // Each club prints its own card (its colours and crest); the grander the club, the finer the stock
  const paper = $('card').querySelector('.paper');
  // 0.26: an event over a few holes gets a card of just those holes, in bigger type; a match adds how it stands
  const short = !!car && game.regHoles < 9;
  paper.hidden = false; paper.className = `paper sc-${game.course.key}${short ? ' short' : ''}`;
  const all = short ? holes : game.course.holes, NH = all.length, ts = game.teeSet || 0, tee = TEE_SETS[ts] || TEE_SETS[0];
  const ydsAt = h => ts >= TEE_SETS.length - 1 || !h.tees ? h.yards : Math.round(Math.hypot(h.pin.x - h.tees[ts].x, h.pin.y - h.tees[ts].y));
  const byCourse = {}; for (let i = 0; i < (short ? n : Math.min(n, game.regHoles)); i++) byCourse[short ? i : (game.holeBase + i) % NH] = i;
  const nowJ = !n ? -1 : short ? n - 1 : (game.holeBase + Math.min(n, game.regHoles) - 1) % NH;
  const front = [...Array(Math.min(9, NH)).keys()], back = NH > 9 ? [...Array(NH - 9).keys()].map(k => k + 9) : [];
  const sumJ = (js, f) => js.reduce((x, j) => x + (f(j) || 0), 0), both = front.concat(back);
  // a little wobble per number, so no two look stamped
  const tilt = (j, r) => `style="--r:${((Math.sin(j * 12.9898 + r * 78.233) * 43758.5453) % 1 * 5).toFixed(1)}deg"`;
  const row = (cls, label, cell, sub) => `<tr class="${cls}"><th>${label}</th>${front.map(j => `<td${j === nowJ ? ' class="now"' : ''}>${cell(j)}</td>`).join('')}` +
    (back.length ? `<td class="sub">${sub(front)}</td>${back.map(j => `<td${j === nowJ ? ' class="now"' : ''}>${cell(j)}</td>`).join('')}<td class="sub">${sub(back)}</td>` : '') +
    `<td class="tot">${sub(both)}</td></tr>`;
  let tb = row('hd', 'Hole', j => short ? holeNum(j) : j + 1, js => js === front && back.length ? 'Out' : js === back ? 'In' : 'Tot');
  tb += row('yd', `<i class="tee" style="background:${tee.c}"></i>${tee.n}`, j => ydsAt(all[j]), js => sumJ(js, j => ydsAt(all[j])).toLocaleString());
  tb += row('pr', 'Par', j => all[j].par, js => sumJ(js, j => all[j].par));
  const ink = (v, j, r, fresh) => `<span class="ink${fresh ? ' fresh' : ''}" ${tilt(j, r)}>${v}</span>`;
  const playerRow = (name, v, r) => row('pl', ink(esc(name), 0, r), j => { const x = v(j); return x == null ? '' : ink(`<span class="sc ${cls(x - all[j].par)}">${x}</span>`, j, r, j === nowJ); },
    js => js.some(j => v(j) != null) ? ink(sumJ(js, v), js.length, r) : '');
  game.players.forEach((p, r) => { tb += playerRow(many ? p.name : playerName(), j => byCourse[j] == null ? null : p.scores[byCourse[j]], r + 1); });
  if (match) {                  // how the match stood after each hole, from your side
    const A = game.players[0].scores, B = game.players[1].scores, sk = isSkins(); let up = 0, st = [];
    for (let i = 0; i < n; i++) { const d = Math.sign((B[i] ?? 0) - (A[i] ?? 0)); up += d; st.push(B[i] == null ? '' : sk ? (d > 0 ? 'Won' : d < 0 ? 'Lost' : 'Carry') : up === 0 ? 'AS' : up > 0 ? `${up} up` : `${-up} dn`); }
    tb += row('pl mt', ink('Match', 0, 7), j => st[j] ? ink(st[j], j, 7, j === nowJ) : '', () => '');
  }
  const oppRow = (name, arr) => playerRow(name, j => byCourse[j] == null ? null : arr[byCourse[j]], 9);
  const par = all.reduce((x, h) => x + h.par, 0), yds = all.reduce((x, h) => x + ydsAt(h), 0);
  const crest = { meadow: '❦', harbor: '⚓', pinecrest: '▲', saltmarsh: '✦' }[game.course.key] || '❦';
  $('cardHead').innerHTML = `<div class="sc-crest">${crest}</div><div class="ch-course"><b>${esc(game.course.name)}</b><small>${esc(game.course.club || '')}</small></div>` +
    `<div class="ch-facts"><span><small>Tees</small>${tee.n}</span><span><small>Yards</small>${yds.toLocaleString()}</span><span><small>Par</small>${par}</span></div>`;
  $('cardTable').innerHTML = tb;
  requestAnimationFrame(fitCard);
  $('card').querySelector('.cardsign').innerHTML = `<span>Date ${ink(new Date().toLocaleDateString('en-US', short ? { month: 'short', day: 'numeric' } : { month: 'short', day: 'numeric', year: 'numeric' }), 3, 5)}</span><span>Scorer ${ink(esc(playerName()), 4, 6)}</span>`;
  $('cardTitle').textContent = match ? car.ev.name : car ? `${car.ev.name} · ${last ? 'Final' : `After ${n}`}` : last ? `${game.course.name} · Round complete` : `${game.course.name} · Hole ${n}`;
  $('leaderboard').hidden = !car || match; $('card').classList.toggle('career', !!car); $('card').classList.toggle('match', match);
  let note = car && isMatchEv(car.ev) ? matchStatus(matchTally()) : game.h2h && game.h2h.oppScores ? h2hStatus() : `${toPar(tp)} through ${n}`;
  cardActs = { next: () => startHole(game.holeIdx + 1), alt: null };
  let nextLbl = `Tee off on hole ${holeNum(game.holeIdx + 1)}`, altLbl = '';
  // a halved match goes to sudden death: extra holes, from the first tee again, until one is won
  if (last && car && isMatchEv(car.ev) && !isSkins()) { const t = matchTally(); if (t.me === t.them) {
    const ot = holes.length - game.regHoles;
    holes.push(teeView(game.course.holes[(game.holeBase + game.regHoles + ot) % game.course.holes.length], game.teeSet));     // a new hole each time
    note = `All square after ${n}: sudden death`;
    cardActs = { next: () => startHole(game.holeIdx + 1), alt: null };
    $('cardNote').textContent = note; $('cardNext').textContent = `Sudden death: hole ${holeNum(n)}`; $('cardAlt').hidden = true;
    cardOpen();
    return;
  } }
  if (last) {
    bumpStat('rounds');
    const reg = game.regHoles, regTotal = sum(game.scores.slice(0, reg)), regTp = regTotal - holes.slice(0, reg).reduce((a, h) => a + h.par, 0);
    const key = game.course.key, whole = reg === game.course.holes.length && !game.holeBase, newRec = whole && noteRound(key, regTotal, regTp, game.scores.slice(0, reg), holes.slice(0, reg).map(h => h.par));     // records only for a full round
    if (key === 'harbor' && whole) { const best = loadBest(); if (!best || regTotal < best.strokes) saveBest({ strokes: regTotal, toPar: regTp, date: new Date().toLocaleDateString('en-CA') }); }
    if (game.hotd) {
      $('cardTitle').textContent = `Hole of the Day · ${holes[0].name}, ${game.course.name}`;
      note = `${total} (${toPar(tp)}) · posting…`;
      nextLbl = 'Hole of the Day'; cardActs.next = goHotd; altLbl = 'Clubhouse'; cardActs.alt = goHome;
      hotdFinish(total);
    } else if (game.h2h) {
      const m = game.h2h, mine = game.scores.slice();
      $('cardTitle').textContent = m.opp ? `Head to Head · vs ${m.opp.name}` : 'Head to Head · your round is posted';
      if (m.oppScores) $('cardTable').insertAdjacentHTML('beforeend', oppRow(m.opp.name, m.oppScores));
      note = m.opp ? 'Settling the match…' : 'Posting your round…';
      nextLbl = 'Head to Head'; cardActs.next = goH2h; altLbl = 'Clubhouse'; cardActs.alt = goHome;
      h2hSettle(m, mine).then(r => {
        if (!$('card').hidden) $('cardNote').textContent = r.waiting
          ? (r.failed ? "Couldn't reach the server: your round wasn't posted." : 'Posted. When someone near your rating plays it, the result and your new rating show up on the Head to Head screen.')
          : `${r.result === 1 ? 'You win' : r.result === 0 ? `${m.opp.name} wins` : 'A draw'}, ${r.mine} to ${r.theirs} · rating ${profile.rating} (${r.delta >= 0 ? '+' : ''}${r.delta})`;
        refreshCoins();
      });
    } else if (car) {
      const r = careerFinish();
      note = r.note;
      if (r.ok) { nextLbl = 'Continue'; cardActs.next = () => goCareer(); }
      else { nextLbl = 'Try again'; cardActs.next = () => goGame('career', car.idx); }
      altLbl = r.ok ? '' : 'Career'; cardActs.alt = () => goCareer();
      const up = !r.match && teeEarned(reg, regTp, r.place === 1); if (up) note += ` · you've earned the ${up} tees`;
    } else {
      const rec = profile.records['round_' + key];
      note = `${toPar(tp)} · ${newRec ? 'new course record!' : `course record ${rec}`}`;
      if (many) {                                   // friends: who won
        const tots = game.players.map(p => sum(p.scores)), lo = Math.min(...tots), win = game.players.filter((p, k) => tots[k] === lo);
        note = win.length > 1 ? `Tied at ${lo}: ${win.map(p => p.name).join(' and ')}` : `${win[0].name} wins with ${lo} (${toPar(lo - parPlayed)})`;
      }
      const pay = game.course.hidden ? 0 : game.scores.slice(0, reg).reduce((a, v, i) => a + holePay(v, holes[i].par), 0), up = teeEarned(reg, regTp);
      if (pay) { addCoins(pay); note += ` · ${money(pay)} earned`; }
      if (up) note += ` · you've earned the ${up} tees`;
      const again = game.players;
      nextLbl = 'Back to the clubhouse'; cardActs.next = goHome;
      altLbl = 'Play again'; cardActs.alt = () => goGame('round', key, again.map(p => ({ name: p.name, look: p.look, me: p.me, cpu: p.cpu })));
    }
  }
  if (car) $('leaderboard').innerHTML = match ? '' : leaderboardHTML(standings(), car.ev.cut, last) + (car.ev.type === 'team' ? teamLineHTML() : '');
  if (game.hotd && last) $('leaderboard').hidden = false;
  $('card').classList.toggle('hotd', !!(game.hotd && last));
  $('cardNote').textContent = note;
  $('cardNext').textContent = nextLbl;
  $('cardAlt').textContent = altLbl; $('cardAlt').hidden = !altLbl;
  cardOpen();
}
const closeCard = () => { overlay = null; $('card').hidden = true; document.activeElement.blur(); };
$('cardNext').onclick = () => { closeCard(); cardActs.next(); };
$('cardAlt').onclick = () => { closeCard(); if (cardActs.alt) cardActs.alt(); };

/* ---------- the control columns ---------- */
const clubMenu = $('clubMenu');
CLUBS.forEach((c, i) => {
  const b = document.createElement('button');
  b.innerHTML = `<span>${c.n}</span><small data-ci="${i}">${c.putter ? 'putt' : stockYds(i) + ' yds'}</small>`;
  b.onclick = () => { setClub(i); closeMenu(); };
  clubMenu.appendChild(b);
});
const shotMenu = $('shotMenu');
SHOTS.forEach((st, i) => {
  const b = document.createElement('button');
  b.innerHTML = `<span>${st.n}</span><small>${st.about}</small>`;
  b.onclick = () => { setShot(i); closeMenu(); };
  shotMenu.appendChild(b);
});
$('ballBtn').onclick = e => { e.currentTarget.blur(); cycleBallPos(); };
$('shotBtn').onclick = e => { if (!canSetUp()) return; const open = shotMenu.hidden; closeMenu(); shotMenu.hidden = !open; e.currentTarget.setAttribute('aria-expanded', open); e.currentTarget.blur(); };
function closeMenu() { clubMenu.hidden = true; shotMenu.hidden = true; $('clubBtn').setAttribute('aria-expanded', false); $('shotBtn').setAttribute('aria-expanded', false); }
$('clubBtn').onclick = e => { if (!canPick()) return; clubMenu.querySelectorAll('small[data-ci]').forEach(el => { const i = +el.dataset.ci; if (!CLUBS[i].putter) el.textContent = stockYds(i) + ' yds'; }); shotMenu.hidden = true; clubMenu.hidden = !clubMenu.hidden; e.currentTarget.setAttribute('aria-expanded', !clubMenu.hidden); e.currentTarget.blur(); };
addEventListener('pointerdown', e => { if (!e.target.closest('.clubs') && e.target !== cv) closeMenu(); });
// step one club longer or shorter (the same as the up and down keys)
$('clubUp').onclick = e => { e.currentTarget.blur(); setClub(game.club - 1); Sound.ui(); };
$('clubDown').onclick = e => { e.currentTarget.blur(); setClub(game.club + 1); Sound.ui(); };
function setPractice(on) {
  game.practice = on; const b = $('practiceBtn'); b.setAttribute('aria-pressed', on); b.blur();
  toast(on ? 'PRACTICE SWINGS ON' : 'PRACTICE SWINGS OFF'); Sound.ui();
}
$('practiceBtn').onclick = () => setPractice(!game.practice);
$('dropNear').onclick = e => { e.currentTarget.blur(); if (dropWaiting()) { Sound.ui(); nextShot(performance.now()); } };
$('dropReplay').onclick = e => { e.currentTarget.blur(); if (dropWaiting()) replayShot(performance.now()); };
$('mullBtn').onclick = e => { e.currentTarget.blur(); if (canMulligan()) useMulligan(); };
// skip the ball's flight or roll and go straight to the next shot (which then waits a moment, see LOCK_MS)
$('skipBtn').onclick = e => { e.currentTarget.blur(); if (canSkip()) { skipShot(performance.now()); Sound.ui(); } };
function syncControls() {
  requestAnimationFrame(placeCoinMini);
  [...clubMenu.children].forEach((b, j) => { b.hidden = !myBag(j) || (j === PUTTER && game.mode === 'range'); });      // your bag (no putter on the range)
  $('shotWrap').hidden = game.view === 'putt';
  syncPg();
  $('controls').classList.toggle('putt', game.view === 'putt');
  document.querySelectorAll('[data-key]').forEach(el => { el.textContent = keyLbl(el.dataset.key); });
}
// keep a finger's moves and lift on the element it pressed, even if it slides off
function capture(el, e) { try { el.setPointerCapture(e.pointerId); } catch (err) { /* pointer already gone */ } }
const boardXY = e => { const [x, y] = pagePoint(e.clientX, e.clientY); return [(x - BOARD.x) / BOARD.s, (y - BOARD.y) / BOARD.s]; };
const fakeKey = (key = 'Enter', repeat = false) => ({ key, repeat, preventDefault() {} });

/* ---------- the course: click to aim with a mouse; on phones and tablets, tap and hold anywhere to swing ---------- */
let dragging = false, lastInput = 0, idleFrom = 0;
const swingPtrs = new Set();
cv.addEventListener('pointerdown', e => {
  lastInput = performance.now();
  if (screen !== 'game' || overlay) return;
  if (pgClick(...boardXY(e))) return;
  if (summaryWaiting()) { summaryContinue(performance.now()); return; }   // 0.20: a click anywhere continues from the hole summary
  if (holeCardWaiting()) { holeCardClose(performance.now()); return; }  // 0.22: and closes the hole's card
  if (touchMode && dropWaiting()) return;                                // 0.26: in the water: choose with the buttons, not a stray tap
  if (onCancel(...boardXY(e))) { onKeyDown(fakeKey('c'), true); return; }       // 0.20: tap the ball to cancel a backswing                                   // placing a ball on the practice green
  if (!touchMode || e.pointerType === 'mouse') { dragging = true; capture(cv, e); gameClick(...boardXY(e)); return; }
  e.preventDefault(); wake();
  if (!clubMenu.hidden || !shotMenu.hidden) { closeMenu(); return; }      // the tap just closes the list
  const [x, y] = boardXY(e);
  if (game.view !== 'putt') {
    if (insightClick(x, y)) return;                                      // the shot details card
    if (canSetUp() && !fpBig && inInset(x, y)) { fpBig = true; Sound.ui(); return; }    // the golfer's view
    if (canSetUp() && !fpBig && onArc(x, y)) { HUD.shapeDrag = { x, v: sw.shape }; dragging = true; capture(cv, e); return; }   // drag the arc to shape it
    if (onDistHandle(x, y)) { HUD.distDrag = true; dragging = true; capture(cv, e); return; }                              // drag the landing spot
  }
  capture(cv, e); swingPtrs.add(e.pointerId);
  onKeyDown(fakeKey(), true);
});
cv.addEventListener('pointermove', e => {
  if (dragging && screen === 'game' && !overlay) gameAim(...boardXY(e));
  else if (e.pointerType === 'mouse') { const q = boardXY(e), c = screen === 'game' && !overlay && canSetUp() && !fpBig ? (onArc(...q) ? 'ew-resize' : onDistHandle(...q) ? 'grab' : '') : ''; if (cv.style.cursor !== c) cv.style.cursor = c; }
});
['pointerup', 'pointercancel'].forEach(t => cv.addEventListener(t, e => {
  dragging = false; HUD.shapeDrag = null; HUD.distDrag = false;
  if (swingPtrs.delete(e.pointerId)) onKeyUp(fakeKey(), true);
}));
cv.addEventListener('contextmenu', e => e.preventDefault());
// the aim buttons (touch): a tap turns a little, holding keeps turning
function holdKey(btn, key) {
  let t0 = null, rep = null, on = false;
  btn.addEventListener('pointerdown', e => {
    e.preventDefault(); capture(btn, e); on = true; lastInput = performance.now();
    onKeyDown(fakeKey(key), true);
    t0 = setTimeout(() => { rep = setInterval(() => onKeyDown(fakeKey(key, true), true), 70); }, 300);
  });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(t => btn.addEventListener(t, () => {
    if (!on) return; on = false; clearTimeout(t0); clearInterval(rep);
    onKeyUp(fakeKey(key), true);
  }));
  btn.addEventListener('contextmenu', e => e.preventDefault());
}
// 0.28: with the game turned for an upright phone, a slider has to be told which way your finger is going
document.querySelectorAll('input[type=range]').forEach(el => {
  let on = false;
  const set = e => { const [x] = pagePoint(e.clientX, e.clientY), r = pageRect(el), lo = +el.min, st = +el.step || 1, k = clamp((x - r.left - 8) / (r.width - 16), 0, 1);
    const v = String(+(lo + Math.round(k * (el.max - lo) / st) * st).toFixed(4)); if (el.value !== v) { el.value = v; el.dispatchEvent(new Event('input')); } };
  el.addEventListener('pointerdown', e => { if (!PAGE.turned) return; e.preventDefault(); on = true; capture(el, e); set(e); });
  el.addEventListener('pointermove', e => { if (on) set(e); });
  ['pointerup', 'pointercancel'].forEach(t => el.addEventListener(t, () => { on = false; }));
  ['touchstart', 'touchmove'].forEach(t => el.addEventListener(t, e => { if (PAGE.turned) e.preventDefault(); }, { passive: false }));
});
holdKey($('aimL'), 'ArrowLeft'); holdKey($('aimR'), 'ArrowRight');
function setTouch(on) {
  if (touchMode === on) return;
  touchMode = on; document.body.classList.toggle('touch', on);
  $('soundHint').textContent = on ? 'Tap anywhere for sound' : 'Press any key for sound';
}
setTouch(matchMedia('(pointer: coarse)').matches);
addEventListener('pointerdown', e => { if (e.pointerType === 'touch') setTouch(true); else if (e.pointerType === 'mouse') setTouch(false); }, { capture: true });

/* ---------- input ---------- */
let soundStarted = false;
function wake() { Sound.init(); if (!soundStarted) { soundStarted = true; $('soundHint').hidden = true; } }
addEventListener('keydown', e => { if (e.target.tagName === 'INPUT' && e.target.type === 'text') return; setTouch(false); lastInput = performance.now(); onKeyDown(e, false); });
addEventListener('keyup', e => onKeyUp(e, false));
function onKeyDown(e, fake) {
  wake();
  if (capturing) return captureKey(e);
  if (!fake) { e = mapKey(e); if (!e) return; }
  if (!$('levelUp').hidden && overlay !== 'pause' && (e.key === 'Enter' || e.key === 'Escape' || e.key === ' ')) { e.preventDefault(); if (!e.repeat) { $('levelUp').hidden = true; toastUntil = 0; } return; }   // 0.23: Enter closes a level-up
  if (tutKey(e)) return;
  if (screen === 'splash') { if (!e.repeat) splashStart(); return; }
  if (screen === 'home') {
    const i = menuButtons.indexOf(document.activeElement);
    const step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
    if (step) { e.preventDefault(); menuButtons[(i + step + menuButtons.length) % menuButtons.length].focus(); Sound.ui(); }
    return;                              // Enter presses the focused button
  }
  if (screen !== 'game') { if (e.key === 'Escape') goBack(); return; }
  if (overlay) { if (e.key === 'Escape' && !e.repeat) { if (overlay === 'pause') resumeGame(); else pauseGame(); } return; }
  if (e.key === 'Escape') { closeMenu(); pauseGame(); return; }
  gameKeyDown(e, performance.now());
}
function onKeyUp(e, fake) {
  if (!fake) { e = mapKey(e); if (!e) return; }
  if (tut.on && (tut.phase === 'demo' || tut.phase === 'intro')) return;     // the demo's swing is the game's, not yours
  if (screen === 'game' && !overlay) gameKeyUp(e, performance.now());
}
addEventListener('pointerdown', wake, { capture: true });
addEventListener('touchend', wake, { capture: true });
addEventListener('blur', () => { if (screen === 'game') gameInterrupt(); });

/* ---------- phones: a quiet nudge when nothing has happened for a while ---------- */
function drawIdleHint(now) {
  const putt = game.view === 'putt';
  const ready = !overlay && !tut.on && !cpuTurn() && (putt ? pt.state === 'aim' && !game.waiting && !game.awaitNext : canSetUp() && sw.state === 'aim');
  if (!touchMode || !ready) { idleFrom = now; return; }
  const t = now - Math.max(idleFrom, lastInput) - 4500;
  if (t < 0) return;
  const a = Math.min(1, t / 800), cx = W / 2 + (putt || fpBig ? 0 : 70), cy = H * 0.56;
  for (let i = 0; i < 3; i++) {
    const k = (now / 1800 + i / 3) % 1;
    ctx.strokeStyle = `rgba(255,255,255,${0.32 * a * (1 - k)})`; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(cx, cy, 12 + k * 52, 0, Math.PI * 2); ctx.stroke();
  }
  ell(cx, cy, 5, 5, `rgba(255,255,255,${0.45 * a})`);       // (0.26: just the pulse: the words are already at the top)
}

/* ---------- loop ---------- */
let last = performance.now(), frame = 0;
// the coins and SP badge sits top centre, unless the menu buttons reach that far: then just right of them
function placeCoinMini() {
  /* 0.19: it sits in the top bar now, with the menu */
}
addEventListener('resize', () => { fitCanvas(); placeCoinMini(); });
addEventListener('orientationchange', () => [60, 300, 700].forEach(t => setTimeout(fitCanvas, t)));      // iPhone Safari settles its bars a moment later
function loop(now) {
  try { frameStep(now); } catch (err) { console.error(err); ctx.setTransform(1, 0, 0, 1, 0, 0); }
  requestAnimationFrame(loop);
}
// one frame; an error here is logged and the next frame carries on, so the game never freezes
function frameStep(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  const t0 = performance.now();
  if (frame++ % 30 === 0 || !fitKey) { fitCanvas(); Sound.rain(screen === 'game' && typeof weather !== 'undefined' && weather.k === 'rain' && !game.def.isRange); }        // also catches moving to a screen with a different density
  boardTransform();
  ctx.save();
  if (shake > 0.5) { ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake); shake *= 0.88; } else shake = 0;
  if (screen === 'game') { if (pauseSoon && !overlay && !ballMoving()) pauseGame(); if (!overlay) gameUpdate(now, dt); drawGame(now); drawIdleHint(now); }
  else drawHome(now);
  drawFlash(now); drawParts(dt); drawWord(now);
  ctx.restore();
  if (screen === 'game') {
    tutUpdate(now);
    const hc = holeCardWaiting() || !!(fb.hc && fb.hc.info && !fb.hc.out);      // 0.23: the hole's page is up: the controls step back
    if (document.body.classList.contains('hcard') !== hc) document.body.classList.toggle('hcard', hc);
    const oc = overlay === 'card' || pausedOver === 'card';                 // 0.25.1: under the scorecard, the clubs and aim buttons go away
    if (document.body.classList.contains('oncard') !== oc) document.body.classList.toggle('oncard', oc);
    const sk = $('skipBtn'), can = canSkip() && !tut.on && !(smallScreen() && game.awaitNext && game.view !== 'putt' && ins.box) && !(smallScreen() && game.view === 'putt' && pt.tap && now - pt.tap.at < 1500) && !summaryWaiting() && !holeCardWaiting() && !dropWaiting(), lbl = cpuTurn() && !game.waiting ? 'Skip their shot ›' : game.awaitNext ? (game.view === 'putt' ? 'Next putt ›' : 'Next shot ›') : 'Skip ›';
    if (sk.hidden === can) sk.hidden = !can;
    const swg = touchMode && (sw.state === 'back' || sw.state === 'down' || (game.view === 'putt' && (pt.state === 'back' || pt.state === 'thru'))) && !cpuTurn();
    if (document.body.classList.contains('swinging') !== swg) document.body.classList.toggle('swinging', swg);
    const ab = $('aimBox'), aimOk = (canSetUp() && !fpBig) || (game.view === 'putt' && pt.state === 'aim' && !game.waiting && !game.awaitNext && !cpuTurn() && !(pt.tap && pt.pend && now - pt.tap.at < 1500));      // 0.28: and on the green
    if (ab.classList.contains('off') === aimOk) ab.classList.toggle('off', !aimOk);
    if (can && sk.textContent !== lbl) sk.textContent = lbl;
    const db = $('dropBar'), dOk = dropWaiting() && !overlay; if (db.hidden === dOk) db.hidden = !dOk;
    const mb = $('mullBtn'), mOk = canMulligan();
    if (mb.hidden === mOk) mb.hidden = !mOk;
    if (mOk && $('mullN').textContent !== String(profile.mulligans)) $('mullN').textContent = profile.mulligans;
  }
  pumpAwards(now);
  watchPerf(performance.now() - t0);
}
fitCanvas();
syncControls();
levelUnlocks();                 // 0.25.1: a save already past an unlock's level gets it now
bootSplash();
requestAnimationFrame(loop);
