'use strict';
/* Skill Challenges: short mini-games on the range and the practice green. Each one practises one kind of
   shot; clear it the first time for a skill point (the only way to earn them outside the career), and the
   ones that teach a shot unlock it for good: shot shaping, the punch, the pitch, the flop, distance control and ball position. While you're
   in a challenge you can use the shot it teaches. Cleared challenges can be replayed for a few coins. */

const CHALLENGES = [
  { id: 'tempo', name: 'Tempo Trial', where: 'range', drill: 'perfect', need: 2, about: 'Hit two Tempo Times: every beat right on.' },
  { id: 'shape', name: 'Shape School', where: 'range', drill: 'fade', need: 3, unlock: 'shape', about: 'Drag the beat arc right (or press X) and hit three fades in a row. More curve unlocks with the Shaping skill.' },
  { id: 'draw', name: 'Draw It Back', where: 'range', drill: 'draw', need: 3, needs: 'shape', about: 'Drag the arc left (or press Z) and hit three draws in a row.' },
  { id: 'punch', name: 'Stay Low', where: 'range', drill: 'punch', need: 3, unlock: 'punch', about: 'Pick Punch: three low line drives that run out 20 yards or more.' },
  { id: 'pitch', name: 'Wedge Darts', where: 'range', drill: 'pitchT', need: 3, unlock: 'pitch', about: 'Pick Pitch, the 3-beat part swing: land three within 12 yards of a flag.' },
  { id: 'flop', name: 'Up and Over', where: 'range', drill: 'flopT', need: 3, unlock: 'flop', needs: 'pitch', about: 'Wedge in hand, pick Flop: three high, soft shots landing within 8 yards of a flag.' },
  { id: 'dist', name: 'Dial It In', where: 'range', drill: 'distT', need: 3, unlock: 'dist', about: 'Drag the end of the aim line onto a flag (Shift + ↑↓ fine-tunes it), then let go of the backswing at the gold marker on the power bar: land three within 6 yards of a flag.' },
  { id: 'ballpos', name: 'High and Low', where: 'range', drill: 'ballT', need: 3, unlock: 'ballpos', about: 'Press B (or tap Ball) to move the ball forward in your stance for a higher shot, or back for a lower one: hit three good shots with the ball out of the middle.' },
  { id: 'fwdriver', name: 'Driver off the Deck', where: 'range', drill: 'perfect', need: 3, unlock: 'fwdriver', about: 'Hit driver clean off a tight fairway lie. Clear it and driver is yours from the fairway, not just the tee.' },
  { id: 'chip', name: 'Chip and Stop', where: 'green', kind: 'chip', need: 3, tries: 8, about: 'From around the practice green, chip three to within 6 feet (8 balls).' },
  { id: 'putt', name: 'Putting Ladder', where: 'green', kind: 'putt', need: 3, tries: 6, about: 'Hole three putts from 10 to 20 feet (6 balls).' },
];
const CH_BY_ID = Object.fromEntries(CHALLENGES.map(c => [c.id, c]));
const CH_REPLAY = 0;
DRILLS.perfect = { goal: n => `${n} Tempo Times`, ok: s => s.n === s.N && sw.taps.every(t => !t.missed && kind(t.off) === 'on'), streak: false };
DRILLS.pitchT = { goal: n => `${n} pitches within 12 yds of a flag`, ok: s => s.style.k === 'pitch' && !s.tree && game.def.targets.some(t => Math.hypot(s.land.x - t.x, s.land.y - t.y) < 12), streak: false };
DRILLS.distT = { goal: n => `${n} balls within 6 yds of a flag`, ok: s => !s.tree && game.def.targets.some(t => Math.hypot(s.land.x - t.x, s.land.y - t.y) < 6), streak: false };
DRILLS.ballT = { goal: n => `${n} good shots, ball forward or back`, ok: s => s.n === s.N && !!s.ballPos && s.pure && !s.tree, streak: false };
DRILLS.flopT = { goal: n => `${n} flops within 8 yds of a flag`, ok: s => s.style.k === 'flop' && !s.tree && game.def.targets.some(t => Math.hypot(s.land.x - t.x, s.land.y - t.y) < 8), streak: false };

// 0.20: the challenges are being rebuilt, each one its own mini-game: they're all locked until then
const CHALLENGES_SOON = true;
const chOpen = c => !CHALLENGES_SOON && (!c.needs || profile.unlocks[c.needs]);
function goPractice() {
  setScreen('practice'); hideAll(); $('practice').hidden = false; $('coinBadge').hidden = false;
  const done = CHALLENGES.filter(c => profile.challenges[c.id]).length;
  $('practiceSub').textContent = `${CHALLENGES_SOON ? '' : `${done} of ${CHALLENGES.length} challenges cleared · `}${profile.sp} skill point${profile.sp === 1 ? '' : 's'} to spend`;
  $('challengeList').innerHTML = CHALLENGES.map(c => {
    const open = chOpen(c), clear = profile.challenges[c.id];
    const prize = clear ? `Cleared ✓ · replay any time` : c.unlock ? `Unlocks ${UNLOCKS[c.unlock].replace(/^The /, 'the ')}` : '+150 XP';
    const lv = c.unlock && UNLOCK_LEVEL[c.unlock];
    const why = CHALLENGES_SOON && lv ? `${UNLOCKS[c.unlock]} ${profile.unlocks[c.unlock] ? 'is yours' : `unlocks at level ${lv}`} · mini-game coming soon` : CHALLENGES_SOON ? `Coming soon: ${c.unlock ? `will unlock ${UNLOCKS[c.unlock].replace(/^The /, 'the ').toLowerCase()}` : 'its own mini-game'}` : `Clear the challenge that unlocks ${UNLOCKS[c.needs].toLowerCase()} first`;
    return `<button class="chal${clear ? ' done' : ''}${open ? '' : ' locked'}${CHALLENGES_SOON ? ' soon' : ''}" data-ch="${c.id}" ${open ? '' : 'disabled'}>` +
      `<b>${open ? '' : LOCK}${esc(c.name)}</b><small>${esc(open ? c.about : why)}</small>` +
      `<span class="prize">${c.where === 'green' ? 'Practice green · ' : 'Range · '}${prize}</span></button>`;
  }).join('');
  $('challengeList').querySelectorAll('[data-ch]').forEach(b => b.onclick = () => { Sound.ui(); goFull(); challengeStart(b.dataset.ch); });
  renderSkills();
  $('challengeList').hidden = CHALLENGES_SOON;
  const first = $('challengeList').querySelector('.chal:not(.done):not([disabled])'); if (first) first.focus();
}

/* 0.17: the practice green, free: chip, chip, putt, around and around, as long as you like (no score,
   no coins). Other players are out there working on their own short games. */
const FREE_GREEN = { id: 'free', kind: 'free', name: 'Practice Green', tries: Infinity, need: Infinity, about: 'Chip and putt as long as you like. Switch between Chip and Putt at the bottom of the screen, and use Place ball to pick your own spot: every ball after comes from there until you go back to random spots. Press Esc for the menu when you\'re done.' };
CH_BY_ID.free = FREE_GREEN;
function practiceGreen() { challengeStart('free'); }
function challengeStart(id) {
  const c = CH_BY_ID[id];
  lastGame = ['challenge', id];
  setScreen('game'); overlay = null; hideAll(); $('controls').hidden = false; clearWord();
  metroOn = settings.metronome; applyGear(); refreshCoins();
  if (document.activeElement) document.activeElement.blur();
  game.career = null; game.drill = null; game.hotd = null; game.h2h = null; game.windSeed = null; $('coach').hidden = true;
  if (c.where === 'range') {
    startRange();
    game.allow = c.unlock ? { [c.unlock]: true } : null;
    game.drill = { kind: c.drill, need: c.need, got: 0, done: false };
    game.challenge = { c };
    if (c.drill === 'pitchT') setShot(2, true); else if (c.drill === 'punch') setShot(1, true);
    else if (c.drill === 'flopT') { setClub(11, true); setShot(4, true); }
    else if (c.drill === 'distT') setClub(8, true);
    coachSay(c.name, c.about);
  } else {
    game.allow = null;
    startRound('practice', [{ name: playerName(), look: playerLook(), me: true }]);
    game.challenge = { c, got: 0, n: 0, next: chGreenNext, shot: chGreenShot, putt: chGreenPutt, mode: 'chip', spot: null, placing: false };
    chGreenPlace();
    coachSay(c.name, c.about);
  }
  syncControls();
}
// a new ball somewhere round the practice green: off the green to chip, on it to putt
function chGreenPlace() {
  const C = game.challenge, d = game.def, pin = d.pin, free = C.c.kind === 'free', chip = free ? C.mode === 'chip' : C.c.kind === 'chip';
  if (free && C.spot && pgSpotOk(C.spot, chip)) game.ball = Object.assign({}, C.spot);
  else for (let t = 0; t < 200; t++) {
    const a = Math.PI + (Math.random() - 0.5) * (chip ? 2.2 : 5.5), r = chip ? 15 + Math.random() * 9 : (10 + Math.random() * 10) / 3;
    const p = { x: pin.x + Math.sin(a) * r, y: pin.y + Math.cos(a) * r }, l = lieAt(d, p.x, p.y);
    if (chip ? (l === 'fairway' || l === 'fringe' || (l === 'rough' && t > 60)) : l === 'green') { game.ball = p; break; }
  }
  game.strokes = 0; activeP().teed = true; sw.shot = null;
  if (chip) { setupShot(true); setShot(3, true); } else enterPutt();
  if (free) syncPg();
  else setSub(`${C.c.name.toUpperCase()} · BALL ${C.n + 1} OF ${C.c.tries} · ${C.got} OF ${C.c.need}`);
}
function chGreenScore(good, text) {
  const C = game.challenge; C.n++;
  if (good) { C.got++; Sound.sparkle(); }
  if (C.c.kind === 'free') shotNote(text); else toast(`${text} · ${C.got} OF ${C.c.need}`);
  game.awaitNext = true;
  if (C.got >= C.c.need) later(performance.now(), 1400, () => challengeDone(true));
  else if (C.n >= C.c.tries) later(performance.now(), 1400, () => challengeDone(false));
}
function chGreenShot(s) {           // a chip came to rest (true: handled here)
  if (game.challenge.c.kind !== 'chip' && game.challenge.c.kind !== 'free') return false;
  const ft = Math.round(Math.hypot(s.rest.x - game.def.pin.x, s.rest.y - game.def.pin.y) * 3);
  if (s.holed) { insightClear(); Sound.cup(); chGreenScore(true, 'CHIPPED IN!'); return true; }
  insightRest(s, `${ft} feet from the hole`);
  chGreenScore(ft <= 6, ft <= 6 ? `${ft} FT · GOOD` : `${ft} FT`);
  return true;
}
function chGreenPutt(r) {           // a putt finished
  const C = game.challenge;
  if (C.c.kind === 'chip') { chGreenScore(false, 'BALL ON THE GREEN'); return true; }     // (a chip that's then putted doesn't count)
  if (r === 'holed') { Sound.cup(); chGreenScore(true, 'IN THE HOLE'); } else chGreenScore(false, 'MISSED');
  return true;
}
/* 0.18: on the free practice green you choose: chip or putt, and from a random spot or one you place */
function pgSpotOk(p, chip) {
  const d = game.def, l = lieAt(d, p.x, p.y), r = Math.hypot(p.x - d.pin.x, p.y - d.pin.y);
  return chip ? l !== 'green' && l !== 'water' && l !== 'ob' && r < 42 : l === 'green' && r > 0.6;
}
const pgOn = () => screen === 'game' && game.challenge && game.challenge.c && game.challenge.c.kind === 'free';
function pgMode(m) {
  const C = game.challenge; if (!pgOn() || (C.mode === m && !C.placing)) return;
  Sound.ui(); C.mode = m; C.placing = false;
  if (C.spot && !pgSpotOk(C.spot, m === 'chip')) C.spot = null;      // a putting spot is no good for chipping, and the other way round
  game.awaitNext = false; insightClear(); chGreenPlace();
}
function pgPlace() {
  const C = game.challenge; if (!pgOn()) return;
  Sound.ui();
  if (C.spot && !C.placing) { C.spot = null; game.awaitNext = false; insightClear(); chGreenPlace(); return; }    // back to random
  C.placing = !C.placing;
  if (C.placing && C.mode === 'putt' && game.view === 'putt') { const g = game.def.green; Object.assign(ptT, { cx: g.x, cy: g.y, k: 9 }); }
  if (!C.placing && game.view === 'putt') framePutt();
  syncPg();
}
// a click while placing: the ball goes there, if it's a fair spot for this kind of shot
function pgClick(x, y) {
  const C = game.challenge; if (!pgOn() || !C.placing) return false;
  const p = game.view === 'putt' ? tdInv(x, y) : isoInv(x, y);
  if (!pgSpotOk(p, C.mode === 'chip')) { shotNote(C.mode === 'chip' ? 'Pick a spot off the green, within 40 yards' : 'Pick a spot on the green'); return true; }
  Sound.tock(0.3); C.spot = p; C.placing = false; game.awaitNext = false; insightClear(); chGreenPlace();
  return true;
}
function syncPg() {
  const on = pgOn(), C = on && game.challenge; $('pgBar').hidden = !on; $('pgBar').classList.toggle('top', game.view === 'putt');
  if (!on) return;
  $('pgChip').classList.toggle('on', C.mode === 'chip'); $('pgPutt').classList.toggle('on', C.mode === 'putt');
  $('pgPlace').classList.toggle('on', C.placing);
  $('pgPlace').textContent = C.placing ? 'Cancel' : C.spot ? 'Random spots' : 'Place ball';
  $('pgTip').textContent = C.placing ? (C.mode === 'chip' ? 'Click anywhere off the green' : 'Click a spot on the green') : C.spot ? 'From your spot' : 'Random spots';
}
function chGreenNext() { const C = game.challenge; if (C.got >= C.c.need || C.n >= C.c.tries) return; game.awaitNext = false; insightClear(); chGreenPlace(); }

// passed (or ran out of balls): the reward, and what next
function challengeDone(ok) {
  const C = game.challenge; if (!C || C.over) return;
  C.over = true;
  const c = C.c, first = ok && !profile.challenges[c.id];
  if (ok) {
    profile.challenges[c.id] = true; writeSave();
    if (first) { if (c.unlock) unlockShot(c.unlock); addXP(150); }
    else reward(c.name, 'Cleared again', CH_REPLAY);
  }
  hideWord(); game.awaitNext = false;
  $('cardTitle').textContent = `${c.name} · ${ok ? 'Cleared' : 'Not this time'}`;
  $('cardTable').innerHTML = ''; $('cardHead').innerHTML = ''; $('card').querySelector('.paper').hidden = true; $('leaderboard').hidden = true; $('card').classList.add('career');
  $('cardNote').textContent = ok ? (first ? `${c.unlock ? `${UNLOCKS[c.unlock]} is yours. ` : ''}+1 skill point.` : 'Nice work.') : `${C.got} of ${c.need}. Have another go.`;
  cardActs = { next: () => challengeStart(c.id), alt: () => goPractice() };
  $('cardAlt').textContent = 'Skills';
  $('cardNext').textContent = ok ? 'Play it again' : 'Try again';
  $('cardAlt').hidden = false;
  cardOpen();
}
