'use strict';
// Career: four years of high school golf at Willow Brook High. Coach Alvarez runs the team; Dakota Reyes,
// your best friend, is always up for a bet. Freshman year starts with two lessons, a bet with Dakota and
// JV tryouts (ten players, six spots: where you finish is your seed). Four JV matches move your seed up
// or down; the best freshman can be pulled up to varsity for the conference championship. Every year after
// starts with the varsity qualifier, then dual matches, conference, sectionals and, if you qualify, State.
// Between events the career screen is home base: the story so far, what's next, and the shop, your
// golfer, skills and stats a tap away. (College comes later.)

const SCHOOL = { name: 'Willow Brook High', abbr: 'WBH' };
const RIVALS = { lak: ['Lakeside', 'LAK'], ced: ['Cedar Hills', 'CED'], nrg: ['North Ridge', 'NRG'], stb: ["St. Brendan's", 'STB'],
  hbp: ['Harbor Prep', 'HBP'], pvy: ['Pine Valley', 'PVY'], efd: ['Eastfield', 'EFD'], grf: ['Granite Falls', 'GRF'] };
const COACH = { name: 'Coach Alvarez', look: { name: 'Coach Alvarez', body: 'f', skin: 4, hair: 'bun', hairCol: 0, eyes: 0, hat: 'visor', hatCol: 4, shirt: 'zip', shirtCol: 4, pants: 'trousers', pantsCol: 2, shoes: 'classic', shoesCol: 2 } };
const BUDDY = { name: 'Dakota Reyes', look: { name: 'Dakota Reyes', body: 'm', skin: 2, hair: 'curly', hairCol: 2, eyes: 2, hat: 'cap', hatCol: 3, shirt: 'tee', shirtCol: 5, pants: 'shorts', pantsCol: 8, shoes: 'sneakers', shoesCol: 0 } };
const WHO = { coach: COACH, dakota: BUDDY };
// how strong a field is: strokes over par per hole, best player to worst
const LEVEL = { tryout: [0.5, 2.0], jv: [0.55, 1.8], v1: [0.35, 1.45], v2: [0.25, 1.25], v3: [0.15, 1.05], v4: [0.05, 0.95], junior: [0.2, 1.3],
  sect: [0, 0.95], state: [-0.25, 0.7] };
const TEAM_SIZE = { jv: 6, varsity: 5 }, TEAM_COUNT = 4;          // the low four scores count for the team

/* The calendar. type:
    lesson  a range session with a goal (drill: what counts, need: how many); teach is the coach's note
    bet     a three-hole match against Dakota for coins: you move on win or lose
    tryout  stroke play for team spots (spots: how many make it; your finish is your seed). JV tryouts must be
            passed (try again until you do); the varsity qualifier sends you to JV if you miss
    team    a dual match: your team and theirs, stroke play, low four count; it moves your seed
    field   a tournament (cut: top finishers medal, or qualify for State)
   needs: 'varsity' (only the varsity plays it) or 'state' (you qualified at sectionals); otherwise it's skipped
   clubs: added to your bag the first time you finish it */
const EV = (date, id, name, o) => Object.assign({ date, id, name }, o);
const yearOf = { 1: 'Freshman year', 2: 'Sophomore year', 3: 'Junior year', 4: 'Senior year' };
const EVENTS = [
  EV('2027-08-09', 'tempo', 'Find Your Tempo', { type: 'lesson', yr: 1, drill: 'tempo', need: 3, purse: 15,
    teach: 'Golf is rhythm. Swing back, let go, then tap the four beats as the playhead reaches each number. Hit three shots with at least three beats right on.' }),
  EV('2027-08-12', 'shape', 'Shape It', { type: 'lesson', yr: 1, drill: 'fade', need: 3, purse: 20, unlock: 'shape',
    teach: 'Drag the beat arc to the right (or press X) and the beats come later: tap on them and the ball curves gently right. Three fades in a row. You start with up to 10° of curve; skill points in Shaping unlock bigger draws and fades and make shaped swings more forgiving.' }),
  EV('2027-08-14', 'bet1', 'Bet with Dakota', { type: 'bet', yr: 1, course: 'meadow', holes: [0, 3], opp: BUDDY.name, oppSkill: 0.4, stake: 10, purse: 20, clubs: [9] }),
  EV('2027-08-18', 'jvtry', 'JV Tryouts', { type: 'tryout', yr: 1, course: 'meadow', holes: [0, 6], field: 10, spots: 6, squad: 'jv', skill: LEVEL.tryout, purse: 30, clubs: [1], must: true }),
  EV('2027-08-25', 'jv1', 'JV Match vs Lakeside', { type: 'team', yr: 1, squad: 'jv', school: 'lak', course: 'meadow', holes: [0, 4], purse: 15 }),
  EV('2027-09-01', 'jv2', 'JV Match vs Cedar Hills', { type: 'team', yr: 1, squad: 'jv', school: 'ced', course: 'meadow', holes: [4, 4], purse: 15, clubs: [10] }),
  EV('2027-09-08', 'jv3', 'JV Match vs North Ridge', { type: 'team', yr: 1, squad: 'jv', school: 'nrg', course: 'meadow', holes: [2, 4], purse: 15 }),
  EV('2027-09-15', 'jv4', "JV Match vs St. Brendan's", { type: 'team', yr: 1, squad: 'jv', school: 'stb', course: 'meadow', holes: [5, 4], purse: 20, pull: true }),
  EV('2027-09-29', 'conf1', 'Conference Championship', { type: 'field', yr: 1, course: 'meadow', holes: [0, 9], field: 12, cut: 3, purse: 50, clubs: [3], sp: 1 }),

  EV('2028-03-11', 'punch', 'Keep It Low', { type: 'lesson', yr: 2, drill: 'punch', need: 3, purse: 25, unlock: 'punch',
    teach: 'Spring wind: pick Punch as the shot type. It flies low like a line drive and runs out. Hit three punches that run 20 yards or more to unlock it.' }),
  EV('2028-06-10', 'bet2', 'Rematch with Dakota', { type: 'bet', yr: 2, course: 'harbor', holes: [0, 3], opp: BUDDY.name, oppSkill: 0.3, stake: 50, purse: 30 }),
  EV('2028-06-24', 'classic', 'Summer Junior Classic', { type: 'field', yr: 2, course: 'harbor', holes: [9, 9], field: 16, cut: 3, skill: LEVEL.junior, purse: 60, clubs: [2], sp: 1 }),
  EV('2028-07-15', 'wedge', 'Wedge Game', { type: 'lesson', yr: 2, drill: 'target', need: 3, purse: 30, unlock: 'pitch', clubs: [12],
    teach: 'Scoring lives inside 150. Pick Pitch, a 3-beat part swing, and land three balls within 12 yards of a target flag to unlock it.' }),
  EV('2028-08-14', 'vq2', 'Varsity Qualifier', { type: 'tryout', yr: 2, course: 'harbor', holes: [0, 6], field: 9, spots: 5, squad: 'varsity', purse: 40 }),
  EV('2028-08-24', 's2m1', 'Match vs Harbor Prep', { type: 'team', yr: 2, school: 'hbp', course: 'harbor', holes: [3, 4], purse: 20 }),
  EV('2028-09-07', 's2m2', 'Match vs Pine Valley', { type: 'team', yr: 2, school: 'pvy', course: 'harbor', holes: [7, 4], purse: 20 }),
  EV('2028-09-21', 's2m3', 'Match vs Eastfield', { type: 'team', yr: 2, school: 'efd', course: 'harbor', holes: [11, 4], purse: 20 }),
  EV('2028-10-05', 'conf2', 'Conference Championship', { type: 'field', yr: 2, course: 'harbor', holes: [0, 9], field: 12, cut: 3, purse: 60, sp: 1 }),
  EV('2028-10-12', 'sect2', 'Sectionals', { type: 'field', yr: 2, course: 'harbor', holes: [9, 9], field: 16, cut: 4, skill: LEVEL.sect, purse: 80, needs: 'varsity', qual: true, sp: 1 }),
  EV('2028-10-19', 'state2', 'State Championship', { type: 'field', yr: 2, course: 'harbor', holes: [0, 18], field: 20, cut: 1, skill: LEVEL.state, purse: 150, needs: 'state', sp: 2 }),

  EV('2029-06-16', 'bet3', 'Summer Bet with Dakota', { type: 'bet', yr: 3, course: 'harbor', holes: [6, 3], opp: BUDDY.name, oppSkill: 0.2, stake: 100, purse: 40 }),
  EV('2029-08-13', 'vq3', 'Varsity Qualifier', { type: 'tryout', yr: 3, course: 'harbor', holes: [12, 6], field: 9, spots: 5, squad: 'varsity', purse: 50 }),
  EV('2029-08-23', 's3m1', 'Match vs Lakeside', { type: 'team', yr: 3, school: 'lak', course: 'harbor', holes: [0, 4], purse: 25 }),
  EV('2029-09-06', 's3m2', 'Match vs North Ridge', { type: 'team', yr: 3, school: 'nrg', course: 'harbor', holes: [4, 4], purse: 25 }),
  EV('2029-09-20', 's3m3', 'Match vs Granite Falls', { type: 'team', yr: 3, school: 'grf', course: 'harbor', holes: [14, 4], purse: 25 }),
  EV('2029-10-04', 'conf3', 'Conference Championship', { type: 'field', yr: 3, course: 'harbor', holes: [9, 9], field: 12, cut: 3, purse: 70, sp: 1 }),
  EV('2029-10-11', 'sect3', 'Sectionals', { type: 'field', yr: 3, course: 'harbor', holes: [0, 9], field: 16, cut: 4, skill: LEVEL.sect, purse: 90, needs: 'varsity', qual: true, sp: 1 }),
  EV('2029-10-18', 'state3', 'State Championship', { type: 'field', yr: 3, course: 'harbor', holes: [0, 18], field: 20, cut: 1, skill: LEVEL.state, purse: 175, needs: 'state', sp: 2 }),

  EV('2030-08-12', 'vq4', 'Varsity Qualifier', { type: 'tryout', yr: 4, course: 'harbor', holes: [6, 6], field: 9, spots: 5, squad: 'varsity', purse: 60 }),
  EV('2030-08-22', 's4m1', "Match vs St. Brendan's", { type: 'team', yr: 4, school: 'stb', course: 'harbor', holes: [8, 4], purse: 30 }),
  EV('2030-09-05', 's4m2', 'Match vs Cedar Hills', { type: 'team', yr: 4, school: 'ced', course: 'harbor', holes: [2, 4], purse: 30 }),
  EV('2030-09-19', 's4m3', 'Senior Night vs Harbor Prep', { type: 'team', yr: 4, school: 'hbp', course: 'harbor', holes: [14, 4], purse: 35 }),
  EV('2030-09-26', 'bet4', 'One Last Bet with Dakota', { type: 'bet', yr: 4, course: 'meadow', holes: [6, 3], opp: BUDDY.name, oppSkill: 0.15, stake: 250, purse: 50 }),
  EV('2030-10-03', 'conf4', 'Conference Championship', { type: 'field', yr: 4, course: 'harbor', holes: [0, 9], field: 12, cut: 3, purse: 80, sp: 1 }),
  EV('2030-10-10', 'sect4', 'Sectionals', { type: 'field', yr: 4, course: 'harbor', holes: [9, 9], field: 16, cut: 4, skill: LEVEL.sect, purse: 100, needs: 'varsity', qual: true, sp: 1 }),
  EV('2030-10-17', 'state4', 'State Championship', { type: 'field', yr: 4, course: 'harbor', holes: [0, 18], field: 20, cut: 1, skill: LEVEL.state, purse: 200, needs: 'state', sp: 2, last: true }),
];
EVENTS.forEach((e, i) => { e.when = new Date(e.date + 'T12:00:00'); e.idx = i; e.chapter = e.date < '2028-01' ? yearOf[1] : e.date < '2028-08' ? 'Summer before sophomore year' : e.date < '2029-08' && e.yr === 3 ? 'Summer before junior year' : yearOf[e.yr]; });
const isMatchEv = ev => ev.type === 'match' || ev.type === 'bet';
const eventHoles = ev => { const all = COURSES[ev.course].holes, [a, n] = ev.holes || [0, all.length]; return all.slice(a, a + n); };
const holesLbl = ev => { const [a, n] = ev.holes; return n === 18 ? '18 holes' : `holes ${a + 1}–${a + n}`; };
const CPU_FIRST = ['Alex', 'Jordan', 'Sam', 'Riley', 'Casey', 'Taylor', 'Morgan', 'Jamie', 'Drew', 'Quinn', 'Avery', 'Parker', 'Reese', 'Cameron', 'Hayden',
  'Logan', 'Rowan', 'Skyler', 'Emerson', 'Finley', 'Harper', 'Kendall', 'Blake', 'Sasha', 'Jesse', 'Marley', 'Remy', 'Shea', 'Toby', 'Nico', 'Kai'];
const CPU_LAST = ['Park', 'Okafor', 'Lindqvist', 'Murphy', 'Tanaka', 'Novak', 'Haddad', 'Brennan', 'Silva', 'Kowalski', 'Achebe', 'Moreau', 'Chen',
  'Duffy', 'Varga', 'Iyer', 'Holm', 'Castillo', 'Abara', 'Whitlock', 'Sato', 'Ferreira', 'Quinlan', 'Bauer', 'Nakamura', 'Ortega', 'Lund', 'Mensah', 'Rhee'];
const ordinal = n => n + (n % 100 >= 11 && n % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');
const gauss = () => { let u = 0, v = 0; while (!u) u = Math.random(); while (!v) v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
const CP = () => profile.career;
const squadOf = () => CP().squad || 'jv';
// what an event is today: its real name, field strength and size (some depend on which team you're on)
function resolveEv(i) {
  const e = Object.assign({}, EVENTS[i]), P = CP(), sq = e.squad || squadOf(), vk = 'v' + e.yr;
  if (e.type === 'team') {
    e.squad = sq; e.teamSize = TEAM_SIZE[sq]; e.field = 2 * e.teamSize; e.cut = 0; e.skill = sq === 'varsity' ? LEVEL[vk] : LEVEL.jv;
    if (e.yr > 1) e.name = `${sq === 'varsity' ? 'Varsity' : 'JV'} ${e.name}`;
  }
  if (e.type === 'tryout') { e.cut = e.spots; e.skill = e.skill || LEVEL[vk]; }
  if (e.type === 'field' && !e.skill) { e.skill = squadOf() === 'varsity' ? LEVEL[vk] : LEVEL.jv; if (squadOf() === 'jv' && e.id.startsWith('conf')) e.name = 'JV Conference Championship'; }
  return e;
}
// can you play it? (only the varsity plays sectionals, and State takes a top finish there)
const evOpen = e => !e.needs || (e.needs === 'varsity' ? squadOf() === 'varsity' : !!(CP().qual || {})[e.yr]);
const randName = used => { let n; do n = `${CPU_FIRST[Math.random() * CPU_FIRST.length | 0]} ${CPU_LAST[Math.random() * CPU_LAST.length | 0]}`; while (used.has(n)); used.add(n); return n; };
const holeScores = (holes, m) => holes.map(h => clamp(h.par + Math.round(gauss() * 0.75 + m), h.par - 2, h.par + 4));

// your teammates: the JV roster comes from tryouts; the varsity's older players are made up the first time
// you need them, and keep their names. Everyone gets a little better each year.
function roster(sq) {
  const P = CP(); P.roster = P.roster || {};
  if (!P.roster[sq] || P.roster[sq].length < TEAM_SIZE[sq] + 2) {
    const used = new Set([playerName(), BUDDY.name, ...Object.values(P.roster).flat().map(r => r.name)]), list = (P.roster[sq] || []).slice();
    while (list.length < TEAM_SIZE[sq] + 2) list.push({ name: randName(used), sk: sq === 'varsity' ? lerp(0.25, 1.1, list.length / 7) : lerp(0.6, 1.6, list.length / 7) });
    P.roster[sq] = list; writeSave();
  }
  return P.roster[sq].map(r => ({ name: r.name, sk: r.sk - 0.1 * (CP().yrNow || 0) }));
}
// the field for an event: names, each player's hole scores decided up front and shown as you go
function makeField(ev) {
  const holes = eventHoles(ev), used = new Set([playerName()]), field = [];
  if (ev.type === 'team') {
    const mine = roster(ev.squad).sort((a, b) => a.sk - b.sk).slice(0, ev.teamSize - 1);
    mine.forEach(r => field.push({ name: `${r.name} (${SCHOOL.abbr})`, team: 'us', scores: holeScores(holes, r.sk + gauss() * 0.15) }));
    const [, ab] = RIVALS[ev.school];
    for (let k = 0; k < ev.teamSize; k++) {
      const m = lerp(ev.skill[0], ev.skill[1], (k + Math.random()) / ev.teamSize);
      field.push({ name: `${randName(used)} (${ab})`, team: 'them', seed: k + 1, scores: holeScores(holes, m) });
    }
    return field;
  }
  if (ev.type === 'tryout' && ev.squad === 'varsity') {
    const v = roster('varsity').slice(0, 6), j = roster('jv').sort((a, b) => a.sk - b.sk).slice(0, ev.field - 1 - v.length);
    v.concat(j).forEach(r => field.push({ name: r.name, scores: holeScores(holes, r.sk + gauss() * 0.15), sk: r.sk }));
    return field;
  }
  if (ev.id === 'jvtry') used.add(BUDDY.name);
  for (let i = 0; i < ev.field - 1; i++) {
    const m = lerp(ev.skill[0], ev.skill[1], (i + Math.random()) / (ev.field - 1));
    field.push({ name: ev.id === 'jvtry' && i === 3 ? BUDDY.name : randName(used), scores: holeScores(holes, m), sk: m });
  }
  return field;
}
function careerBegin(i) {
  const ev = resolveEv(i);
  CP().yrNow = ev.yr - 1;
  game.career = { idx: i, ev, field: isMatchEv(ev) ? [] : makeField(ev), wager: ev.type === 'bet' ? betWager(i) : 0 };
}
/* ---------- bets: you choose what to put on it ----------
   Win and you take your wager plus the purse; lose and you lose the wager. Either way you move on. */
const WAGERS = [10, 25, 50, 100, 250, 500, 1000];
const careerWager = {};                          // the amount picked on the career screen, by event
const wagerChoices = () => WAGERS.filter(w => w <= profile.coins);
function betWager(i) {
  const ch = wagerChoices(), want = careerWager[i] ?? EVENTS[i].stake;
  return ch.length ? (ch.includes(want) ? want : ch.filter(w => w <= want).pop() || ch[0]) : 0;
}
const playEvent = i => goCareer(i);
// who plays an event: you, and for a match your opponent
function careerPlayers(ev) {
  const me = { name: playerName(), look: playerLook(), me: true };
  if (!isMatchEv(ev)) return [me];
  return [me, { name: ev.opp, cpu: { skill: ev.oppSkill }, look: ev.opp === BUDDY.name ? BUDDY.look : randomLook(ev.opp.length * 97 + ev.purse, ev.opp) }];
}
// match play: holes won by each side so far
function matchTally() {
  const [a, b] = game.players, n = a.scores.length;
  let me = 0, them = 0;
  for (let i = 0; i < n; i++) { if (b.scores[i] == null) continue; if (a.scores[i] < b.scores[i]) me++; else if (a.scores[i] > b.scores[i]) them++; }
  return { me, them, played: Math.min(n, b.scores.filter(v => v != null).length) };
}
const matchStatus = t => t.me === t.them ? 'All square' : t.me > t.them ? `You lead ${t.me - t.them} up` : `${game.players[1].name} leads ${t.them - t.me} up`;
function matchHTML() {
  const [a, b] = game.players, t = matchTally();
  let h = `<div class="h">Hole</div><div class="h">${esc(a.name)}</div><div class="h">${esc(b.name)}</div><div class="h">Result</div>`;
  game.holes.forEach((hole, i) => {
    if (a.scores[i] == null || b.scores[i] == null) return;
    const r = a.scores[i] < b.scores[i] ? 'Won' : a.scores[i] > b.scores[i] ? 'Lost' : 'Halved';
    h += `<div>${i + 1}</div><div class="me">${a.scores[i]}</div><div>${b.scores[i]}</div><div>${r}</div>`;
  });
  return h + `<div class="h" style="grid-column:1/-1">${matchStatus(t)}</div>`;
}
// the standings after the holes played so far: you and the field, best first
function standings() {
  const c = game.career, holes = game.holes, n = game.scores.length;
  const par = holes.slice(0, n).reduce((a, h) => a + h.par, 0);
  const me = { name: c.ev.type === 'team' ? `${playerName()} (${SCHOOL.abbr})` : playerName(), me: true, team: 'us', total: game.scores.reduce((a, b) => a + b, 0), thru: n };
  const rows = c.field.map(p => ({ name: p.name, team: p.team, total: p.scores.slice(0, n).reduce((a, b) => a + b, 0), thru: n }));
  rows.push(me);
  rows.forEach(r => { r.toPar = r.total - par; });
  // ties go your way only if you're strictly better: the field wins ties
  rows.sort((a, b) => a.toPar - b.toPar || (a.me ? 1 : b.me ? -1 : 0));
  rows.forEach(r => { r.pos = 1 + rows.filter(o => o.toPar < r.toPar).length; });
  return rows;
}
const myTotal = () => game.scores.reduce((a, b) => a + b, 0);
const sumScores = p => p.scores.reduce((a, b) => a + b, 0);
// where you stand after the holes finished so far (during the round)
const myPlaceNow = () => { const r = standings().find(x => x.me); return r ? r.pos : 1; };
const myPlace = () => 1 + game.career.field.filter(p => sumScores(p) < myTotal()).length;
// a dual match: the low four on each side, and where you finished among your own team
function teamResult() {
  const c = game.career, tot = myTotal();
  const us = c.field.filter(p => p.team === 'us').map(sumScores).concat([tot]).sort((a, b) => a - b);
  const them = c.field.filter(p => p.team === 'them').map(sumScores).sort((a, b) => a - b);
  const low = a => a.slice(0, TEAM_COUNT).reduce((x, y) => x + y, 0), U = low(us), T = low(them);
  const rank = 1 + c.field.filter(p => p.team === 'us' && sumScores(p) < tot).length;
  return { U, T, win: U < T, tie: U === T, rank, medal: myPlace() === 1 };
}
// the round is over: what it means for your career, and what the coach and Dakota say about it
function careerFinish() {
  const c = game.career, ev = c.ev, P = CP(), match = isMatchEv(ev), t = match ? matchTally() : null, first = P.stage === c.idx;
  const place = match ? (t.me > t.them ? 1 : 2) : myPlace();
  const won = match ? t.me > t.them : place <= (ev.cut || 0);
  let ok = true, note = '', post = [], prize = 0, sp = 0;
  const halved = match && t.me === t.them, nm = playerName().split(' ')[0];
  if (ev.type === 'bet') {
    const stake = won ? c.wager : halved ? 0 : -Math.min(c.wager, profile.coins);
    profile.coins += stake; refreshCoins();
    prize = won ? ev.purse : 0;
    note = won ? `You win the bet, ${t.me}–${t.them} in holes${stake ? ` · +${stake} coins` : ''}` : halved ? 'Bet halved: nobody pays' : `Dakota wins the bet, ${t.them}–${t.me}${stake ? ` · you lose ${-stake} coins` : ''}`;
    post = storyLines(ev.id, won ? 'win' : halved ? 'halve' : 'lose');
    if (won) award('match_win');
  } else if (ev.type === 'tryout') {
    ok = place <= ev.spots || !ev.must;
    const made = place <= ev.spots;
    prize = Math.round(ev.purse * (made ? 1 : 0.3));
    if (first && made) {
      P.squad = ev.squad; P.seed = place; P.season = [];
      if (ev.id === 'jvtry') {          // the JV roster: the others who made it
        P.roster = P.roster || {};
        P.roster.jv = c.field.slice().sort((a, b) => sumScores(a) - sumScores(b)).filter(p => p.name !== BUDDY.name).slice(0, 7).map(p => ({ name: p.name, sk: p.sk }));
      }
      if (ev.squad === 'varsity') award('varsity');
      sp = 1;
    } else if (first && !made && !ev.must) { P.squad = 'jv'; P.seed = clamp(place - ev.spots, 1, TEAM_SIZE.jv); P.season = []; }
    if (ev.id === 'jvtry' && made) award('career_1');
    note = made ? `${ordinal(place)} of ${ev.field} · you're the #${place} seed` : ev.must ? `${ordinal(place)} of ${ev.field} · top ${ev.spots} make the team: try again` : `${ordinal(place)} of ${ev.field} · JV this season, #${P.seed} seed`;
    post = storyLines(ev.id, made ? 'ok' : 'fail', { place, seed: made ? place : P.seed });
  } else if (ev.type === 'team') {
    const r = teamResult(), before = P.seed || ev.teamSize;
    let seed = before;
    if (r.rank < before) seed = Math.max(1, before - (r.rank === 1 && before > 2 ? 2 : 1));
    else if (r.rank > before) seed = Math.min(ev.teamSize, before + 1);
    if (first) { P.seed = seed; (P.season = P.season || []).push(r.rank); }
    prize = Math.round(ev.purse * (r.win ? 1 : 0.6)) + (r.medal ? 10 : 0);
    if (first && r.medal) sp = 1;
    if (r.medal) award('career_win');
    const [school] = RIVALS[ev.school];
    note = `${SCHOOL.name} ${r.U} · ${school} ${r.T}: ${r.win ? 'team win' : r.tie ? 'a tie' : 'team loss'} · you were ${ordinal(r.rank)} on the team${first && seed !== before ? ` · now the #${seed} seed` : ''}`;
    post = [['coach', r.medal ? `Medalist! Lowest score of anyone out there today, ${nm}.` : r.win ? `Team win, ${r.U} to ${r.T}.` : r.tie ? `A tie with ${school}, ${r.U} each. Every shot counted.` : `${school} gets us today, ${r.T} to ${r.U}.`],
      ['coach', seed < before ? `You were ${ordinal(r.rank)} on our team, so you're moving up: #${seed} seed next time.` : seed > before ? `You were ${ordinal(r.rank)} on our team. Dropping you to #${seed} for now. Earn it back.` : `${ordinal(r.rank)} on our team: you stay the #${seed} seed.`]];
    if (first && STORY[ev.id] && STORY[ev.id].post) post.push(...fillLines(STORY[ev.id].post));
    // the best freshman gets the call: pulled up to varsity for the conference championship
    if (ev.pull && first) {
      const S = P.season || [], avgRank = S.reduce((a, b) => a + b, 0) / Math.max(1, S.length);
      if (P.seed === 1 && avgRank <= 2) { P.squad = 'varsity'; P.pulled = true; P.seed = 5; award('varsity'); post.push(...storyLines('pull', 'ok')); }
      else post.push(...storyLines('pull', 'fail'));
    }
  } else {
    const qual = ev.qual && place <= ev.cut;
    if (ev.qual && first) { P.qual = P.qual || {}; P.qual[ev.yr] = qual; }
    prize = Math.round(ev.purse * (place === 1 ? 1 : place <= ev.cut ? 0.6 : place <= ev.cut + 3 ? 0.25 : 0.1));
    if (first) sp = (ev.sp || 0) * (ev.qual ? (qual ? 1 : 0) : 1);
    if (place === 1) award('career_win');
    if (place === 1 && ev.id.startsWith('state')) award('state_champ');
    note = `${ordinal(place)} of ${ev.field} · ${place === 1 ? 'Champion!' : ev.qual ? (qual ? 'Through to State!' : `Top ${ev.cut} go to State`) : place <= ev.cut ? 'A medal' : 'Season stats in the clubhouse'}`;
    post = storyLines(ev.id, place === 1 ? 'win' : (ev.qual ? qual : place <= ev.cut) ? 'ok' : 'fail', { place });
  }
  if (first && ok) {
    P.stage = Math.min(EVENTS.length, c.idx + 1);
    (ev.clubs || []).forEach(unlockClub);
    if (ev.last) award('grad');
  }
  const prev = P.results[c.idx];
  if (prev == null || place < prev) P.results[c.idx] = place;
  P.post = { i: c.idx, lines: post };
  writeSave();
  if (prize > 0) reward(ev.type === 'bet' ? `Won the bet with Dakota` : `${ordinal(place)} · ${ev.name}`, note, prize);
  if (sp) addSP(sp, `For the ${ev.name}`);
  careerSkip();
  return { place, ok, won, prize, match, t, note, bet: ev.type === 'bet', halved };
}
// events you can't play (sectionals when you're on JV, State when you didn't qualify) are passed over
function careerSkip() {
  const P = CP();
  while (P.stage < EVENTS.length && !evOpen(EVENTS[P.stage])) {
    const e = EVENTS[P.stage];
    P.results[P.stage] = 0;
    (P.post = P.post || { lines: [] }).lines.push(['coach', e.needs === 'varsity' ? `Sectionals is varsity only, so your season's done. Next year, we get you on that team.` : `State goes on without you this year. Remember how this feels, and use it.`]);
    P.stage++;
  }
  writeSave();
}
// under a dual match's leaderboard: the two team totals so far (low four)
function teamLineHTML() {
  const r = teamResult(), [school] = RIVALS[game.career.ev.school];
  return `<div class="h teamline" style="grid-column:1/-1">${SCHOOL.name} ${r.U} · ${school} ${r.T} (low ${TEAM_COUNT})</div>`;
}
function leaderboardHTML(rows, cut, final) {
  const tp = d => d === 0 ? 'E' : d > 0 ? `+${d}` : `${d}`;
  let h = '<div class="h">Pos</div><div class="h">Player</div><div class="h">To par</div><div class="h">Thru</div>';
  rows.forEach((r, i) => {
    const line = i === cut - 1 && i < rows.length - 1 ? ' cut' : '', me = r.me ? ' me' : '', tm = r.team === 'us' && !r.me ? ' mate' : '';
    const tie = rows.filter(o => o.pos === r.pos).length > 1 ? 'T' : '';
    h += `<div class="${me}${line}${tm}">${tie}${r.pos}</div><div class="${me}${line}${tm}">${esc(r.name)}</div><div class="${me}${line}${tm}">${tp(r.toPar)}</div><div class="${me}${line}${tm}">${final ? 'F' : r.thru}</div>`;
  });
  return h;
}

/* ---------- the story: what the coach and Dakota say before and after each event ----------
   Each line is [who, text]; {name} is your first name, {place} and {seed} come from the result. */
const STORY = {
  tempo: { pre: [['coach', "You must be {name}. I'm Coach Alvarez, I run the golf team at Willow Brook High. Tryouts are in nine days: ten kids, six JV spots."],
      ['coach', "Before you swing hard, swing in time. Back, let go, then hit the four beats. Show me three swings with the rhythm right."]],
    ok: [['coach', 'That is a swing I can work with. Rhythm first. Everything else comes after.']] },
  shape: { pre: [['dakota', "Yo, {name}! Coach has you out here too? I've been trying to curve one around the big oak on 3 all summer."],
      ['coach', 'Straight is good. On purpose is better. Today: a fade. Drag the beat arc right, hit the later beats, and the ball bends gently right.'],
      ['coach', "Start small: 10° of curve is all you get for now. Put skill points into Shaping and you can dial in bigger draws and fades, and they'll forgive a little more timing."]],
    ok: [['dakota', 'Okay, that was kind of sick. Bet you can\'t do it on the course, though.']] },
  bet1: { pre: [['dakota', 'Three holes at Willow Brook before tryouts. Loser buys milkshakes. And whatever coins you\'re brave enough to put down.']],
    win: [['dakota', "Fine. FINE. Here: my dad's old pitching wedge. He said whoever beats me first gets it."]],
    lose: [['dakota', "Milkshakes are on you! Here, take my dad's old pitching wedge anyway. You'll need it Monday."]],
    halve: [['dakota', "All square? Lame. Here, take my dad's old pitching wedge. Tiebreaker's at tryouts."]] },
  jvtry: { pre: [['coach', "Ten players, six spots. Six holes of stroke play. Where you finish is your seed: finish 4th and you're our #4 going into the first match."],
      ['dakota', 'No pressure. Just, like, the rest of high school.']],
    ok: [['coach', "You're in. {place} today, so you're our #{seed} seed going into Lakeside. Grab a 3 wood out of the team bag: you've earned the long stick."], ['dakota', 'WE MADE IT. Well, you did. I\'m first alternate. Same thing.']],
    fail: [['coach', "{place}. Not this time, but I'm holding a second tryout Thursday for anyone within a few shots. Go hit balls and come back."], ['dakota', 'Hey. Thursday. You\'ve got this.']] },
  jv1: { pre: [['coach', "First match. You're our #{seed}, so you play with Lakeside's #{seed}. Four holes, and the low four scores on each team count."]] },
  jv2: { pre: [['dakota', 'Cedar Hills has a kid who hits it 320. Allegedly.'], ['coach', "Doesn't matter how far theirs go. Your #{seed} against their #{seed}. Play your game."]],
    post: [['coach', 'Equipment day: take a gap wedge. No more choked-down pitching wedges from 115.']] },
  jv3: { pre: [['coach', 'North Ridge plays fast greens at home and these feel slow to them. You know these greens. Trust your pace.']] },
  jv4: { pre: [['coach', "Last JV match. Between us: varsity is short a player for the conference championship. Be our #1 and keep finishing near the top, and we'll talk."]] },
  pull: { ok: [['coach', "#1 seed, and you've been at the top of our team all season. Pack a bag, {name}: you're playing the Conference Championship with varsity."], ['dakota', 'VARSITY? As a FRESHMAN? I\'m telling everyone.']],
    fail: [['coach', "Good season. You'll play the JV Conference Championship. Keep working: varsity spots open up every August."]] },
  conf: { pre: [['coach', 'Nine holes, twelve players. Top three get medals. Show me what a season of reps looks like.']],
    win: [['coach', 'Conference champion. Put that one on the wall.']], ok: [['coach', 'A medal at conference. That is a real result, {name}.']], fail: [['coach', '{place}. Season\'s over; we build from here.']] },
  conf1: { post: [['coach', 'Over the winter we work on a low ball for windy days. And here, a hybrid: easier than a long iron when you need height from a long way out.']] },
  punch: { pre: [['coach', "Spring. The wind's up and so is the season. Pick Punch: low, like a line drive, and it runs."]] },
  bet2: { pre: [['dakota', 'My cousin got us on at Harbor Links. Rematch. Same deal, bigger course, way more water.']],
    win: [['dakota', "I hate Harbor Links. I hate you. Rematch next summer."]], lose: [['dakota', "Harbor Links champion, right here. Pay up."]], halve: [['dakota', 'Another tie?! We are too evenly matched. Next summer.']] },
  classic: { pre: [['coach', 'Summer is where varsity spots are won. The Junior Classic at Harbor Links: sixteen players from all over the area.']],
    post: [['coach', 'The pro here said to give you this 5 wood off the demo rack. Says you\'ll need it on these par 5s.']] },
  wedge: { pre: [['coach', 'Scoring lives inside 150 yards. Land three pitches near a flag and the lob wedge is yours.']] },
  vq: { pre: [['coach', "Varsity qualifier. Nine players, five spots, and the top five play in order. Everyone else plays JV."]],
    ok: [['coach', "{place} in qualifying: you're our #{seed} on varsity."]], fail: [['coach', "{place}. JV for you this season, at #{seed}. Make me regret it."], ['dakota', "JV gang. It's honestly more fun anyway."]] },
  sect: { pre: [['coach', 'Sectionals. Top four individuals go to State. Every shot is one you might need.']],
    win: [['coach', 'You WON sectionals. State, here we come.']], ok: [['coach', "Top four. You're going to State, {name}!"]], fail: [['coach', "{place}. Not enough this time. We'll be back next year."]] },
  state: { pre: [['coach', 'State Championship. Eighteen holes, the best twenty players in the state. Breathe. Swing in time.']],
    win: [['coach', 'STATE CHAMPION. I have been coaching nineteen years, {name}. That is the best round I have seen.']],
    ok: [['coach', '{place} at State. You belong here.']], fail: [['coach', '{place} at State. You belong here. Now you know what it takes.']] },
  bet3: { pre: [['dakota', 'Summer bet, year three. I\'ve been practicing. Like, actually practicing.']], win: [['dakota', 'Okay. You might actually be good.']], lose: [['dakota', 'PRACTICE WORKS. Who knew?']], halve: [['dakota', 'Tied. Again. This is getting weird.']] },
  bet4: { pre: [['dakota', "Last bet before graduation. Willow Brook, where it started. Winner picks where we eat after Senior Night."]],
    win: [['dakota', "Fine. You pick. Four years and you still can't let me have one."]], lose: [['dakota', 'Finally! A big one! I pick tacos.']], halve: [['dakota', 'All square, four years running. Tacos on both of us.']] },
  s4m3: { pre: [['coach', 'Senior Night. Your family is here, Dakota made a sign, and Harbor Prep is in town. Enjoy every shot.']] },
  state4: { post: [['coach', "That's four years, {name}. Freshman who couldn't hit the beat, to this. College coaches have been asking about you."], ['dakota', "Whatever happens next... loser buys milkshakes."]] },
};
// the right lines for an event: its own, else its kind's (all the State Championships share 'state')
function storyLines(id, k, v = {}) {
  const S = STORY[id] || STORY[id.replace(/\d+$/, '')] || {}, base = id.replace(/\d+$/, '');
  let L = S[k] || (k === 'win' ? S.ok : null) || (STORY[base] && STORY[base][k]) || [];
  if (S.post && !(k === 'fail' && base === 'jvtry')) L = L.concat(S.post);
  return fillLines(L, v);
}
function fillLines(L, v = {}) {
  const nm = playerName().split(' ')[0];
  return L.map(([w, t]) => [w, t.replace(/\{name\}/g, nm).replace(/\{place\}/g, v.place ? ordinal(v.place) : '').replace(/\{seed\}/g, v.seed ?? CP().seed ?? '')]);
}
// what's said before the next event (team matches get the coach's pairing talk if they have nothing else)
function preLines(i) {
  const e = EVENTS[i], S = STORY[e.id] || STORY[e.id.replace(/\d+$/, '')] || {};
  if (S.pre) return fillLines(S.pre, { seed: CP().seed });
  if (e.type === 'team') { const [school] = RIVALS[e.school]; return fillLines([['coach', `${school} today. You're our #{seed}, so you're paired with their #{seed}. Four holes, low four count.`]]); }
  return [];
}

/* ---------- lessons: range sessions with a goal ----------
   The coach explains one idea, then you hit balls until you've done it: what counts for each drill. */
const DRILLS = {
  tempo: { goal: n => `${n} shots with 3+ beats on`, ok: s => s.n === s.N && sw.taps.filter(t => !t.missed && kind(t.off) === 'on').length >= Math.min(3, s.N), streak: false },
  fade: { goal: n => `${n} fades in a row`, ok: s => s.n === s.N && s.deg > 1.2 && s.deg <= SHAPE_DEG, streak: true },
  draw: { goal: n => `${n} draws in a row`, ok: s => s.n === s.N && s.deg < -1.2 && s.deg >= -SHAPE_DEG, streak: true },
  punch: { goal: n => `${n} punches that run 20+ yds`, ok: s => s.style.k === 'punch' && !s.tree && s.rollYds * s.endK >= 20, streak: false },
  target: { goal: n => `${n} balls within 12 yds of a flag`, ok: s => !s.tree && game.def.targets.some(t => Math.hypot(s.land.x - t.x, s.land.y - t.y) < 12), streak: false },
};
function lessonBegin(i) {
  const ev = EVENTS[i];
  game.career = { idx: i, ev, field: [] };
  game.drill = { kind: ev.drill, need: ev.need, got: 0, done: false };
  game.allow = ev.unlock ? { [ev.unlock]: true } : null;        // try out what the lesson unlocks
  coachSay(ev.name, ev.teach);
}
// the coach's note on the range: one idea, and a button to get going
function coachSay(title, text) {
  $('coachBody').innerHTML = `<h3>${esc(title)}</h3><p>${esc(text)}</p><div class="buttons"><button id="coachOk" class="b-gold">Let's go</button></div>`;
  $('coachSkip').hidden = true; $('coach').hidden = false;
  $('coachOk').onclick = () => { $('coach').hidden = true; $('coachSkip').hidden = false; Sound.ui(); };
}
// a shot came to rest on the range: does it count toward the lesson?
function drillShot(s, now) {
  const D = game.drill; if (!D || D.done) return;
  const good = DRILLS[D.kind].ok(s);
  if (good) { D.got++; toast(`${D.got} OF ${D.need}`); Sound.sparkle(); }
  else if (DRILLS[D.kind].streak && D.got) { D.got = 0; toast('START AGAIN · IN A ROW'); }
  if (D.got >= D.need) { D.done = true; later(now, 1600, () => game.challenge ? challengeDone(true) : lessonDone()); }
}
function lessonDone() {
  const c = game.career, ev = c.ev, P = CP(), first = P.stage === c.idx;
  P.results[c.idx] = 1;
  if (first) { P.stage = Math.min(EVENTS.length, c.idx + 1); (ev.clubs || []).forEach(unlockClub); }
  P.post = { i: c.idx, lines: storyLines(ev.id, 'ok') };
  writeSave();
  reward(`Lesson: ${ev.name}`, 'Done', ev.purse);
  if (ev.unlock) unlockShot(ev.unlock);
  hideWord(); game.awaitNext = false;
  $('cardTitle').textContent = `${ev.name} · Lesson complete`;
  $('cardTable').innerHTML = ''; $('leaderboard').hidden = true; $('card').classList.add('career');
  $('cardNote').textContent = `${DRILLS[ev.drill].goal(ev.need)}: done.`;
  cardActs = { next: () => goCareer(), alt: null };
  $('cardNext').textContent = 'Continue';
  $('cardAlt').hidden = true;
  cardOpen();
}
