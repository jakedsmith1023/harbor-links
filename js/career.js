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
// 0.23: Grandpa: he was going to be a pro until the war took his knee and his swing. He coaches you now, hands you
// his old clubs, his journal of every course he played, and your first outfit
const GRANDPA = { name: 'Grandpa Walt', look: { name: 'Grandpa Walt', body: 'm', skin: 1, hair: 'short', hairCol: 7, eyes: 3, hat: 'flat', hatCol: 8, shirt: 'vest', shirtCol: 4, pants: 'trousers', pantsCol: 1, shoes: 'saddle', shoesCol: 2 } };
const WHO = { coach: COACH, dakota: BUDDY, grandpa: GRANDPA };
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
    teach: 'Swing back, let go at the line, tap the four beats. Three shots with at least three beats on time.' }),
  EV('2027-08-14', 'bet1', 'Bet with Dakota', { type: 'bet', yr: 1, course: 'meadow', holes: [0, 3], opp: BUDDY.name, oppSkill: 0.15, stake: 5, purse: 0 }),
  EV('2027-08-18', 'jvtry', 'JV Tryouts', { type: 'tryout', yr: 1, course: 'meadow', holes: [0, 9], field: 10, spots: 6, squad: 'jv', skill: LEVEL.tryout, clubs: [1], must: true }),
  // 0.17: before the season, a friendly: three holes head to head against Lakeside's best freshman
  EV('2027-08-21', 'scrim', 'Scrimmage vs Lakeside', { type: 'match', yr: 1, course: 'meadow', holes: [6, 3], opp: 'Theo Varga', school: 'lak', oppSkill: 0.3, purse: 0 }),
  EV('2027-08-25', 'jv1', 'JV Match vs Lakeside', { type: 'team', yr: 1, squad: 'jv', school: 'lak', course: 'meadow', holes: [0, 4] }),
  EV('2027-09-01', 'jv2', 'JV Match vs Cedar Hills', { type: 'team', yr: 1, squad: 'jv', school: 'ced', course: 'pinecrest', holes: [0, 4], clubs: [10] }),
  EV('2027-09-08', 'jv3', 'JV Match vs North Ridge', { type: 'team', yr: 1, squad: 'jv', school: 'nrg', course: 'meadow', holes: [2, 4] }),
  EV('2027-09-15', 'jv4', "JV Match vs St. Brendan's", { type: 'team', yr: 1, squad: 'jv', school: 'stb', course: 'saltmarsh', holes: [0, 4], pull: true }),
  EV('2027-09-29', 'conf1', 'Conference Championship', { type: 'field', yr: 1, course: 'meadow', holes: [0, 9], field: 12, cut: 3, purse: 60, clubs: [3], sp: 1 }),

  EV('2028-03-11', 'punch', 'Keep It Low', { type: 'lesson', yr: 2, drill: 'punch', need: 3, unlock: 'punch',
    teach: 'Pick Punch: it flies low and runs. Three punches that run 20 yards or more.' }),
  EV('2028-06-10', 'bet2', 'Skins with Dakota', { type: 'bet', fmt: 'skins', yr: 2, course: 'meadow', holes: [9, 3], opp: BUDDY.name, oppSkill: 0.3, stake: 10, purse: 0 }),
  EV('2028-06-24', 'classic', 'Summer Junior Classic', { type: 'field', yr: 2, course: 'meadow', holes: [9, 9], field: 16, cut: 3, skill: LEVEL.junior, purse: 150, clubs: [2], sp: 1 }),
  EV('2028-07-15', 'wedge', 'Wedge Game', { type: 'lesson', yr: 2, drill: 'target', need: 3, unlock: 'pitch', clubs: [12],
    teach: 'Pick Pitch, a 3-beat part swing. Land three within 12 yards of a flag.' }),
  EV('2028-08-14', 'vq2', 'Varsity Qualifier', { type: 'tryout', yr: 2, course: 'meadow', holes: [0, 6], field: 9, spots: 5, squad: 'varsity',  }),
  EV('2028-08-24', 's2m1', 'Match vs Harbor Prep', { type: 'team', yr: 2, school: 'hbp', course: 'harbor', holes: [0, 4] }),
  EV('2028-09-07', 's2m2', 'Match vs Pine Valley', { type: 'team', yr: 2, school: 'pvy', course: 'pinecrest', holes: [4, 4] }),
  EV('2028-09-21', 's2m3', 'Match vs Eastfield', { type: 'team', yr: 2, school: 'efd', course: 'meadow', holes: [11, 4] }),
  EV('2028-10-05', 'conf2', 'Conference Championship', { type: 'field', yr: 2, course: 'harbor', holes: [0, 9], field: 12, cut: 3, purse: 80, sp: 1 }),
  EV('2028-10-12', 'sect2', 'Sectionals', { type: 'field', yr: 2, course: 'saltmarsh', holes: [0, 9], field: 16, cut: 4, skill: LEVEL.sect, purse: 120, needs: 'varsity', qual: true, sp: 1 }),
  EV('2028-10-19', 'state2', 'State Championship', { type: 'field', yr: 2, course: 'harbor', holes: [0, 18], field: 20, cut: 1, skill: LEVEL.state, purse: 300, needs: 'state', sp: 2 }),

  EV('2029-06-16', 'bet3', 'Summer Bet with Dakota', { type: 'bet', yr: 3, course: 'meadow', holes: [6, 3], opp: BUDDY.name, oppSkill: 0.2, stake: 20, purse: 0 }),
  // 0.17: pro-ams: a real purse, but it costs money to enter
  EV('2029-07-20', 'proam1', 'Willow Brook Junior Pro-Am', { type: 'field', yr: 3, course: 'meadow', holes: [0, 9], field: 16, cut: 3, skill: LEVEL.junior, purse: 600, fee: 40, sp: 1 }),
  EV('2029-08-13', 'vq3', 'Varsity Qualifier', { type: 'tryout', yr: 3, course: 'meadow', holes: [12, 6], field: 9, spots: 5, squad: 'varsity',  }),
  EV('2029-08-23', 's3m1', 'Match vs Lakeside', { type: 'team', yr: 3, school: 'lak', course: 'harbor', holes: [9, 4] }),
  EV('2029-09-06', 's3m2', 'Match vs North Ridge', { type: 'team', yr: 3, school: 'nrg', course: 'pinecrest', holes: [2, 4] }),
  EV('2029-09-20', 's3m3', 'Match vs Granite Falls', { type: 'team', yr: 3, school: 'grf', course: 'meadow', holes: [14, 4] }),
  EV('2029-10-04', 'conf3', 'Conference Championship', { type: 'field', yr: 3, course: 'meadow', holes: [9, 9], field: 12, cut: 3, purse: 100, sp: 1 }),
  EV('2029-10-11', 'sect3', 'Sectionals', { type: 'field', yr: 3, course: 'harbor', holes: [9, 9], field: 16, cut: 4, skill: LEVEL.sect, purse: 150, needs: 'varsity', qual: true, sp: 1 }),
  EV('2029-10-18', 'state3', 'State Championship', { type: 'field', yr: 3, course: 'harbor', holes: [0, 18], field: 20, cut: 1, skill: LEVEL.state, purse: 400, needs: 'state', sp: 2 }),

  EV('2030-07-18', 'proam2', 'Willow Brook Summer Invitational', { type: 'field', yr: 4, course: 'meadow', holes: [0, 18], field: 20, cut: 3, skill: LEVEL.sect, purse: 1200, fee: 75, sp: 1 }),
  EV('2030-08-12', 'vq4', 'Varsity Qualifier', { type: 'tryout', yr: 4, course: 'meadow', holes: [6, 6], field: 9, spots: 5, squad: 'varsity',  }),
  EV('2030-08-22', 's4m1', "Match vs St. Brendan's", { type: 'team', yr: 4, school: 'stb', course: 'saltmarsh', holes: [4, 4] }),
  EV('2030-09-05', 's4m2', 'Match vs Cedar Hills', { type: 'team', yr: 4, school: 'ced', course: 'meadow', holes: [2, 4] }),
  EV('2030-09-19', 's4m3', 'Senior Night vs Harbor Prep', { type: 'team', yr: 4, school: 'hbp', course: 'meadow', holes: [14, 4] }),
  EV('2030-09-26', 'bet4', 'One Last Bet with Dakota', { type: 'bet', yr: 4, course: 'meadow', holes: [6, 3], opp: BUDDY.name, oppSkill: 0.15, stake: 40, purse: 0 }),
  EV('2030-10-03', 'conf4', 'Conference Championship', { type: 'field', yr: 4, course: 'meadow', holes: [0, 9], field: 12, cut: 3, purse: 120, sp: 1 }),
  EV('2030-10-10', 'sect4', 'Sectionals', { type: 'field', yr: 4, course: 'pinecrest', holes: [0, 9], field: 16, cut: 4, skill: LEVEL.sect, purse: 180, needs: 'varsity', qual: true, sp: 1 }),
  EV('2030-10-17', 'state4', 'State Championship', { type: 'field', yr: 4, course: 'harbor', holes: [0, 18], field: 20, cut: 1, skill: LEVEL.state, purse: 500, needs: 'state', sp: 2, last: true }),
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
const evOpen = e => (!e.fee || profile.coins >= e.fee || CP().results[e.idx] != null) && (!e.needs || (e.needs === 'varsity' ? squadOf() === 'varsity' : !!(CP().qual || {})[e.yr]));
const randName = used => { let n; do n = `${CPU_FIRST[Math.random() * CPU_FIRST.length | 0]} ${CPU_LAST[Math.random() * CPU_LAST.length | 0]}`; while (used.has(n)); used.add(n); return n; };
const fieldScores = (holes, m) => holes.map(h => clamp(h.par + Math.round(gauss() * 0.75 + m), h.par - 2, h.par + 4));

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
  // 0.26: away from Willow Brook the courses are harder, and everyone's scores show it
  const holes = eventHoles(ev), hard = { harbor: 0.15, pinecrest: 0.15, saltmarsh: 0.2 }[ev.course] || 0, used = new Set([playerName()]), field = [];
  const holeScores = (h, m) => fieldScores(h, m + hard);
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
  if (ev.fee) { profile.coins = Math.max(0, profile.coins - ev.fee); writeSave(); refreshCoins(); toast(`Entry fee paid: ${money(ev.fee)}`, { small: true }); }
  game.career = { idx: i, ev, field: isMatchEv(ev) ? [] : makeField(ev), wager: 0, betClub: ev.type === 'bet' ? betClub() : null };
}
// 0.23: Dakota bets a club out of his bag, one you don't have yet: win the match and it's yours
const BET_CLUBS = [9, 10, 12, 3, 2, 1];
const betClub = () => { const c = BET_CLUBS.find(ci => !myBag(ci)); return c == null ? null : c; };
/* ---------- bets: you choose what to put on it ----------
   Win and you take your wager; lose and you pay it. Either way you move on. */
const WAGERS = [5, 10, 20, 40, 80, 150];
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
// 0.19: real match-play talk. Holes left in regulation, whether it's dormie (up as many as are left), whether it's
// already decided (up more than are left), and the result the way it's written on a card: "3 & 2", "1 up", "2 up"
// skins: each hole is worth a skin; win it outright to take it (and any carried over), halve it and it carries
function skinsTally() {
  const [a, b] = game.players; let me = 0, them = 0, carry = 0, played = 0;
  for (let i = 0; i < a.scores.length; i++) { if (b.scores[i] == null) continue; played++; carry++;
    if (a.scores[i] < b.scores[i]) { me += carry; carry = 0; } else if (a.scores[i] > b.scores[i]) { them += carry; carry = 0; } }
  return { me, them, carry, played };
}
const isSkins = () => !!(game.career && game.career.ev.fmt === 'skins');
const matchLeft = t => Math.max(0, game.regHoles - t.played);
const matchDecided = t => !isSkins() && t.played < game.regHoles && Math.abs(t.me - t.them) > matchLeft(t);
const matchDormie = t => !isSkins() && t.played < game.regHoles && t.me !== t.them && Math.abs(t.me - t.them) === matchLeft(t);
const matchScore = t => { const m = Math.abs(t.me - t.them), l = matchLeft(t); return l > 0 ? `${m} & ${l}` : t.played > game.regHoles ? `1 up in ${t.played}` : `${m} up`; };
const matchStatus = t => {
  if (isSkins()) { const s = skinsTally(); return `Skins: you ${s.me}, ${game.players[1].name} ${s.them}${s.carry ? ` · ${s.carry} carrying over` : ''}`; }
  const m = Math.abs(t.me - t.them), opp = game.players[1].name, l = matchLeft(t);
  if (m === 0) return l ? `All square, ${l} to play` : 'All square';
  if (matchDecided(t) || (!l && m)) return t.me > t.them ? `You win the match, ${matchScore(t)}` : `${opp} wins the match, ${matchScore(t)}`;
  const who = t.me > t.them ? `You're ${m} up` : `${opp} is ${m} up`;
  return matchDormie(t) ? `${who}: dormie` : `${who} with ${l} to play`;
};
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
  const c = game.career, ev = c.ev, P = CP(), match = isMatchEv(ev), t = match ? (ev.fmt === 'skins' ? skinsTally() : matchTally()) : null, first = P.stage === c.idx;
  const place = match ? (t.me > t.them ? 1 : 2) : myPlace();
  const won = match ? t.me > t.them : place <= (ev.cut || 0);
  let ok = true, note = '', post = [], prize = 0, sp = 0;
  const halved = match && t.me === t.them, nm = playerName().split(' ')[0];
  if (ev.type === 'bet') {
    // 0.23: the stake is one of Dakota's clubs (one you don't have): win and it goes in your bag
    const sk = ev.fmt === 'skins' ? skinsTally() : null, win = sk ? sk.me > sk.them : won, half = sk ? sk.me === sk.them : halved, cl = c.betClub;
    const res = sk ? `Skins: you ${sk.me}, Dakota ${sk.them}` : win ? `You win the match ${matchScore(t)}` : half ? 'Match halved' : `Dakota wins the match ${matchScore(t)}`;
    note = `${res} · ${cl == null ? 'just for pride' : win ? `Dakota's ${CLUBS[cl].n} is yours` : half ? 'the bet pushes' : `Dakota keeps his ${CLUBS[cl].n}`}`;
    if (win && cl != null) unlockClub(cl);
    post = storyLines(ev.id, win ? 'win' : half ? 'halve' : 'lose', { club: cl == null ? 'nothing' : CLUBS[cl].n });
    if (win) award('match_win');
  } else if (ev.type === 'match') {          // a friendly: no money, just pride (and the coach is watching)
    note = won ? `You win the scrimmage, ${matchScore(t)}` : halved ? `Halved with ${ev.opp}` : `${ev.opp} wins the scrimmage, ${matchScore(t)}`;
    post = storyLines(ev.id, won ? 'win' : halved ? 'halve' : 'lose');
  } else if (ev.type === 'tryout') {
    ok = place <= ev.spots || !ev.must;
    const made = place <= ev.spots;
    prize = 0;                          // no money for making a team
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
    prize = r.medal ? 15 + 5 * (ev.yr - 1) : 0;     // the boosters' medalist prize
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
    prize = Math.round(ev.purse * (place === 1 ? 1 : place === 2 ? 0.55 : place === 3 ? 0.35 : place <= ev.cut ? 0.2 : place <= ev.cut + 3 ? 0.08 : 0));   // paid by place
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
  if (prize > 0) reward(`${ordinal(place)} · ${ev.name}`, note, prize);
  if (sp) addXP(sp * 120);
  careerSkip();
  return { place, ok, won, prize, match, t, note, bet: ev.type === 'bet', halved };
}
// events you can't play (sectionals when you're on JV, State when you didn't qualify) are passed over
function careerSkip() {
  const P = CP();
  while (P.stage < EVENTS.length && !evOpen(EVENTS[P.stage])) {
    const e = EVENTS[P.stage];
    P.results[P.stage] = 0;
    (P.post = P.post || { lines: [] }).lines.push(['coach', e.fee && !e.needs ? `The ${e.name} costs ${money(e.fee)} to enter, and you're short. Maybe next summer.` : e.needs === 'varsity' ? `Sectionals is varsity only, so your season's done. Next year, we get you on that team.` : `State goes on without you this year. Remember how this feels, and use it.`]);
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
  tempo: { pre: [['grandpa', "Nine days to tryouts, {name}. Let's get to work."],
      ['grandpa', "Before you swing hard, swing in time. Back, let go, four beats. Show me three with the rhythm right."]],
    ok: [['grandpa', "There it is. That's the swing I had at your age. Rhythm first; everything else comes after."]] },
  scrim: { pre: [['coach', "A friendly before the season: three holes, you against Lakeside's best freshman, Theo Varga. Nothing on it but pride."], ['dakota', "Beat him. I've heard he talks a LOT."]],
    win: [['coach', 'Nice. Lakeside will remember your name.'], ['dakota', 'Did you see his face?']], lose: [['coach', "He got you today. That's what scrimmages are for: now you know what our league looks like."]],
    halve: [['coach', 'All square. Good fight, both of you.']] },
  proam: { pre: [['coach', "A pro-am. Real money, and it costs real money to get in. Play your game."]], win: [['coach', 'You WON a pro-am. Unreal.']], ok: [['coach', 'In the money. That pays for a few range buckets.']], fail: [['coach', "Out of the money this time. It's an expensive lesson; learn it."]] },
  bet1: { pre: [['dakota', "Three holes before tryouts. Your grandpa's clubs are cool, but you've got no {club}. Beat me and mine's yours."]],
    win: [['dakota', "Fine. FINE. Take the {club}. My dad's going to kill me."]],
    lose: [['dakota', "Milkshakes are on you, and the {club} stays in MY bag. Rematch whenever."]],
    halve: [['dakota', "All square? Lame. The {club} stays with me. For now."]] },
  jvtry: { pre: [['grandpa', "Big day. Read my page before every hole and swing in time. That's all."],
      ['coach', "I'm Coach Alvarez. Ten players, six spots, nine holes of stroke play. Where you finish is your seed."],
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
  punch: { pre: [['grandpa', "Spring wind. When I was a kid we called this one the knockdown. Low, like a line drive, and it runs."]],
    ok: [['grandpa', "That's the one. In a gale, that shot is worth a dozen pretty ones."]] },
  bet2: { pre: [['dakota', 'Rematch, skins this time: every hole is a skin, ties carry over. Most skins takes my {club}.']],
    win: [['dakota', "I hate that back nine. Take the {club}. Rematch next summer."]], lose: [['dakota', "Willow Brook champion, right here. The {club} stays put."]], halve: [['dakota', 'Another tie?! Nobody gets the {club}. Next summer.']] },
  classic: { pre: [['coach', 'Summer is where varsity spots are won. The Junior Classic at Willow Brook: sixteen players from all over the area.']],
    post: [['coach', 'The pro here said to give you this 5 wood off the demo rack. Says you\'ll need it on these par 5s.']] },
  wedge: { pre: [['grandpa', "Scoring lives inside 150 yards. My old lob wedge is in the trunk. Land three pitches near a flag and it's yours."]] },
  vq: { pre: [['coach', "Varsity qualifier. Nine players, five spots, and the top five play in order. Everyone else plays JV."]],
    ok: [['coach', "{place} in qualifying: you're our #{seed} on varsity."]], fail: [['coach', "{place}. JV for you this season, at #{seed}. Make me regret it."], ['dakota', "JV gang. It's honestly more fun anyway."]] },
  sect: { pre: [['coach', 'Sectionals. Top four individuals go to State. Every shot is one you might need.']],
    win: [['coach', 'You WON sectionals. State, here we come.']], ok: [['coach', "Top four. You're going to State, {name}!"]], fail: [['coach', "{place}. Not enough this time. We'll be back next year."]] },
  state: { pre: [['coach', 'State Championship. Eighteen holes, the best twenty players in the state. Breathe. Swing in time.']],
    win: [['coach', 'STATE CHAMPION. I have been coaching nineteen years, {name}. That is the best round I have seen.']],
    ok: [['coach', '{place} at State. You belong here.']], fail: [['coach', '{place} at State. You belong here. Now you know what it takes.']] },
  bet3: { pre: [['dakota', 'Summer bet, year three: my {club} on the line. I\'ve been practicing. Like, actually practicing.']], win: [['dakota', 'Okay. You might actually be good.']], lose: [['dakota', 'PRACTICE WORKS. Who knew?']], halve: [['dakota', 'Tied. Again. This is getting weird.']] },
  bet4: { pre: [['dakota', "Last bet before graduation. Willow Brook, where it started. Winner picks where we eat, and my {club} too."]],
    win: [['dakota', "Fine. You pick. Four years and you still can't let me have one."]], lose: [['dakota', 'Finally! A big one! I pick tacos.']], halve: [['dakota', 'All square, four years running. Tacos on both of us.']] },
  s4m3: { pre: [['coach', 'Senior Night. Your family is here, Dakota made a sign, and Harbor Prep is in town. Enjoy every shot.']] },
  state4: { post: [['coach', "That's four years, {name}. College coaches have been asking about you."], ['grandpa', "I never got to finish it, kid. You're going to. I'm proud of you."], ['dakota', "Whatever happens next... loser buys milkshakes."]] },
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
  const bc = typeof betClub === 'function' ? betClub() : null, club = v.club || (bc == null ? 'wedge' : CLUBS[bc].n);
  return L.map(([w, t]) => [w, t.replace(/\{name\}/g, nm).replace(/\{club\}/g, club).replace(/\{place\}/g, v.place ? ordinal(v.place) : '').replace(/\{seed\}/g, v.seed ?? CP().seed ?? '')]);
}
// what's said before the next event (team matches get the coach's pairing talk if they have nothing else)
function preLines(i) {
  const e = EVENTS[i], L = preTalk(i);
  // 0.26: a road trip: the coach says where, and what to expect there
  const away = { harbor: "We're on the road: Harbor Links, down in Camden. More water than home, and tighter fairways.", pinecrest: "We're on the road: Pinecrest Ridge, up in Rangeley. Trees on both sides, so straight beats long.",
    saltmarsh: "We're on the road: Saltmarsh Dunes, in Wells. Wide open and windy, with deep little bunkers. Keep it low when it blows." }[e.course];
  return away ? L.concat([['coach', away]]) : L;
}
function preTalk(i) {
  const e = EVENTS[i], S = STORY[e.id] || STORY[e.id.replace(/\d+$/, '')] || {};
  if (S.pre) return fillLines(S.pre, { seed: CP().seed });
  if (e.type === 'team') { const [school] = RIVALS[e.school]; return fillLines([['coach', `${school} today. You're our #{seed}, so you're paired with their #{seed}. Four holes, low four count.`]]); }
  return [];
}

/* ---------- lessons: range sessions with a goal ----------
   The coach explains one idea, then you hit balls until you've done it: what counts for each drill. */
const DRILLS = {
  tempo: { goal: n => `${n} shots with 3+ beats on`, ok: s => s.n === s.N && sw.taps.filter(t => !t.missed && kind(t.off) === 'on').length >= Math.min(3, s.N), streak: false },
  // 0.17: a shaped shot counts if it curved the way you asked, by up to your shaping limit (plus a few degrees of
  // slack): a 16° fade you dialed in is a fade. why() says what happened when one doesn't count
  fade: { goal: n => `${n} fades in a row`, ok: s => shapeOk(s, 1), why: s => shapeWhy(s, 1), streak: true },
  draw: { goal: n => `${n} draws in a row`, ok: s => shapeOk(s, -1), why: s => shapeWhy(s, -1), streak: true },
  punch: { goal: n => `${n} punches that run 20+ yds`, ok: s => s.style.k === 'punch' && !s.tree && s.rollYds * s.endK >= 20, streak: false },
  target: { goal: n => `${n} balls within 12 yds of a flag`, ok: s => !s.tree && game.def.targets.some(t => Math.hypot(s.land.x - t.x, s.land.y - t.y) < 12), streak: false },
};
const shapeLimit = () => Math.max(SHAPE_DEG, shapeCap()) + 6;
const shapeOk = (s, sg) => s.n === s.N && sg * s.deg > 1.2 && sg * s.deg <= shapeLimit() && s.look !== LOOKS.HOOK && s.look !== LOOKS.SLICE;
function shapeWhy(s, sg) {
  const want = sg > 0 ? 'fade' : 'draw', d = Math.round(Math.abs(s.deg));
  if (s.n < s.N) return `Missed a beat: a ${s.look.text.toLowerCase()}, not a ${want}`;
  if (Math.abs(s.shapeDeg || 0) < 1) return `Straight swing: drag the arc ${sg > 0 ? 'right' : 'left'} first to set up a ${want}`;
  if (sg * s.deg <= 1.2) return `It went ${s.deg < 0 ? 'left' : 'straight'}: your taps were ${sg > 0 ? 'early' : 'late'}, which cancelled the ${want}`;
  if (sg * s.deg > shapeLimit()) return `${d}° is too much curve (${Math.round(shapeLimit())}° max): taps ${sg > 0 ? 'late' : 'early'} on top of the shape`;
  return `Curved ${d}° but graded a ${s.look.text.toLowerCase()}`;
}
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
  const Dk = DRILLS[D.kind];
  if (good) { D.got++; toast(Dk.why ? `${Math.round(Math.abs(s.deg))}° ${D.kind.toUpperCase()} · COUNTS · ${D.got} OF ${D.need}` : `${D.got} OF ${D.need}`); Sound.sparkle(); }
  else if (Dk.why) { const had = D.got; if (Dk.streak) D.got = 0; toast(`${Dk.why(s)}${had && Dk.streak ? ' · start again' : ''}`, { small: true }); }
  else if (Dk.streak && D.got) { D.got = 0; toast('START AGAIN · IN A ROW'); }
  if (D.got >= D.need) { D.done = true; later(now, 1600, () => game.challenge ? challengeDone(true) : lessonDone()); }
}
function lessonDone() {
  const c = game.career, ev = c.ev, P = CP(), first = P.stage === c.idx;
  P.results[c.idx] = 1;
  if (first) { P.stage = Math.min(EVENTS.length, c.idx + 1); (ev.clubs || []).forEach(unlockClub); }
  P.post = { i: c.idx, lines: storyLines(ev.id, 'ok') };
  writeSave();
  // (0.17: lessons pay nothing)
  if (ev.unlock) unlockShot(ev.unlock);
  hideWord(); game.awaitNext = false;
  $('cardTitle').textContent = `${ev.name} · Lesson complete`;
  $('cardTable').innerHTML = ''; $('cardHead').innerHTML = ''; $('card').querySelector('.paper').hidden = true; $('leaderboard').hidden = true; $('card').classList.add('career');
  $('cardNote').textContent = `${DRILLS[ev.drill].goal(ev.need)}: done.`;
  cardActs = { next: () => goCareer(), alt: null };
  $('cardNext').textContent = 'Continue';
  $('cardAlt').hidden = true;
  cardOpen();
}
