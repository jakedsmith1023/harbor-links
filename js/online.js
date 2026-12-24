'use strict';
/* Online play: the Hole of the Day leaderboard and rated Head to Head matches.
   With a Supabase project set in online-config.js everything goes through the database's own functions
   (supabase/schema.sql), which keep the scores and work out the ratings. Without one (or when the network
   is down) the same screens play offline against a field of computer golfers, and your rating is kept on
   this device.

   Head to Head is played one after the other, like a correspondence match: you play three holes against
   the recorded round of someone near your rating. If nobody is waiting, your round waits for them, and the
   result (and your new rating) shows up when they've played it. */

const Online = (() => {
  const cfg = typeof ONLINE_CONFIG === 'object' ? ONLINE_CONFIG : {};
  const live = !!(cfg.url && cfg.key);
  async function rpc(fn, args) {
    const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 8000);
    try {
      const r = await fetch(`${cfg.url.replace(/\/$/, '')}/rest/v1/rpc/${fn}`, {
        method: 'POST', signal: ctl.signal,
        headers: { apikey: cfg.key, Authorization: `Bearer ${cfg.key}`, 'Content-Type': 'application/json' },
        body: JSON.stringify(args),
      });
      if (!r.ok) throw new Error(`${fn}: ${r.status} ${await r.text()}`);
      return await r.json();
    } finally { clearTimeout(t); }
  }
  // try the database; if it can't be reached, fall back to playing offline for this call
  async function tryLive(fn, args, offline) {
    if (!live) return offline();
    try { return Object.assign({ online: true }, await rpc(fn, args)); }
    catch (e) { console.warn('Playing offline:', e.message); return offline(); }
  }
  const me = () => ({ p_player: profile.uid, p_name: playerName() });
  return { live, tryLive, me, rpc };
})();

/* ---------- Hole of the Day ---------- */
// the day runs on UTC, so everyone in the world plays the same hole on the same day
const hotdDay = () => new Date().toISOString().slice(0, 10);
const daySeed = day => day.split('-').reduce((a, v) => a * 37 + +v, 7) >>> 0;
// today's hole: any hole of Willow Brook or Harbor Links (open to everyone for the day)
function hotdHole(day = hotdDay()) {
  const pool = [...COURSES.meadow.holes.map((h, i) => ['meadow', i]), ...COURSES.harbor.holes.map((h, i) => ['harbor', i])];
  const R = rng(daySeed(day)); R(); R();
  const [courseKey, idx] = pool[Math.floor(R() * pool.length)];
  const seed = daySeed(day), c = COURSES[courseKey];
  return { day, courseKey, idx, hole: c.holes[idx], course: c, seed, wind: windForSeed(seed, c.wind), weather: pickWeather(rng(seed * 7 + 3)) };
}
const HOTD_TRIES = 3, hotdRetryCost = n => n === 1 ? 3 : 5;      // the 2nd try costs $3, the 3rd $5 (0.17)
// coins by where you finish: the higher your percentile, the more you take home
const HOTD_PAY = [[0.01, 0, 'Top 1%'], [0.05, 0, 'Top 5%'], [0.1, 0, 'Top 10%'], [0.25, 0, 'Top 25%'], [0.5, 0, 'Top half'], [1, 0, 'Finished']];   // 0.17: bragging rights only
const hotdPay = top => HOTD_PAY.find(([p]) => top <= p + 1e-9) || HOTD_PAY[HOTD_PAY.length - 1];
function hotdState() {
  const d = hotdDay();
  if (!profile.hotd || profile.hotd.day !== d) profile.hotd = { day: d, tries: 0, best: null, paid: 0, stats: null };
  return profile.hotd;
}
// the offline field: 240 golfers, the same for everyone on this day
function hotdField(H) {
  const R = rng(H.seed * 3 + 1), g = () => { let u = 0, v = 0; while (!u) u = R(); while (!v) v = R(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
  return [...Array(240)].map((_, i) => ({ name: `${CPU_FIRST[Math.floor(R() * CPU_FIRST.length)]} ${CPU_LAST[Math.floor(R() * CPU_LAST.length)][0]}.`,
    strokes: clamp(H.hole.par + Math.round(g() * 0.85 + 0.45), Math.max(1, H.hole.par - 2), H.hole.par + 4) }));
}
// what the field did today, in a line or two (offline: made up from the computer field)
function hotdFieldHighlights(H, field) {
  const par = H.hole.par, n = d => field.filter(r => r.strokes - par === d).length, aces = field.filter(r => r.strokes === 1);
  const out = [], counts = [[aces.length, 'ace'], [n(-2) - (par === 3 ? aces.length : 0), 'eagle'], [n(-1), 'birdie']].filter(([k]) => k > 0).map(([k, w]) => `${k} ${w}${k > 1 ? 's' : ''}`);
  if (counts.length) out.push(counts.join(' · '));
  const R = rng(H.seed * 5 + 9), star = field.slice().sort((a, b) => a.strokes - b.strokes)[0];
  if (star && star.strokes <= par - 1) {
    const yds = star.strokes === 1 ? H.hole.yards : Math.round(par === 5 ? 180 + R() * 60 : par === 4 ? 90 + R() * 70 : 8 + R() * 25);
    out.push(`Shot of the day: ${star.name} ${star.strokes === 1 ? `aced it from ${yds} yds` : star.strokes <= par - 2 ? `holed out from ${yds} yds for eagle` : `rolled in a ${Math.round(yds)} ft birdie putt`}`);
  }
  return out;
}
function hotdOffline(H, best) {
  const field = hotdField(H), dist = {};
  field.forEach(r => { dist[r.strokes] = (dist[r.strokes] || 0) + 1; });
  if (best != null) dist[best] = (dist[best] || 0) + 1;
  return { online: false, total: field.length + (best != null ? 1 : 0), dist, mine: best, highlights: hotdFieldHighlights(H, field) };
}
// where a score sits in the day's field: how many did better, how many tied, the share you beat, and the
// "top x%" the coins are paid on (ties share the middle of their places)
function hotdPlace(b) {
  if (!b || b.mine == null) return null;
  const dist = b.dist || {}, total = Math.max(1, b.total);
  const better = Object.entries(dist).reduce((a, [k, v]) => a + (+k < b.mine ? v : 0), 0), ties = Math.max(1, dist[b.mine] || 1);
  return { better, ties, rank: better + 1, total, beat: total > 1 ? (total - better - ties + (ties - 1) / 2) / (total - 1) : 1, top: (better + (ties + 1) / 2) / total };
}
// the leaderboard (and, with a score, post it first, with the try's analytics)
function hotdBoard(strokes, stats) {
  const H = hotdHole(), st = hotdState();
  const args = Object.assign({ p_day: H.day }, Online.me());
  if (strokes != null) return Online.tryLive('hotd_submit', Object.assign(args, { p_strokes: strokes, p_stats: stats || null }), () => hotdOffline(H, st.best));
  return Online.tryLive('hotd_board', args, () => hotdOffline(H, st.best));
}

/* ---------- Head to Head ---------- */
const H2H_HOLES = 3, H2H_WIN = 0, H2H_DRAW = 0;     // 0.17: rating only, no money
// three holes in a row on Willow Brook, picked by the match's seed
const h2hRange = seed => [seed % (COURSES.meadow.holes.length - H2H_HOLES + 1), H2H_HOLES];
// rating changes, chess style: beat a stronger player and you gain more
function eloDelta(mine, theirs, score, games) {
  const exp = 1 / (1 + Math.pow(10, (theirs - mine) / 400)), K = games < 10 ? 40 : 24;
  return Math.round(K * (score - exp));
}
// offline: a computer golfer near your rating, whose scores for the three holes are already decided
// 0.19: who's an even match. Level is how much you've played and built up your golfer; rating is how you've done
// head to head. A level apart counts like 60 rating points, so a level 3 isn't sent out against a level 12
const H2H_LEVEL_PTS = 60;
const h2hGap = (a, b) => Math.abs((a.level || 1) - (b.level || 1)) * H2H_LEVEL_PTS + Math.abs((a.rating || 1200) - (b.rating || 1200));
const h2hPick = (me, open) => open.slice().sort((x, y) => h2hGap(me, x) - h2hGap(me, y))[0] || null;
function h2hCpu() {
  const seed = (Math.random() * 1e9) >>> 0, rating = Math.round(profile.rating + gauss() * 90), level = Math.max(1, playerLevel() + Math.round(gauss() * 1.2));
  const holes = COURSES.meadow.holes.slice(...(([a, n]) => [a, a + n])(h2hRange(seed)));
  const m = clamp((1350 - rating) / 330, -0.5, 1.8);
  const name = `${CPU_FIRST[Math.random() * CPU_FIRST.length | 0]} ${CPU_LAST[Math.random() * CPU_LAST.length | 0]}`;
  return { id: 'cpu', online: false, seed, opp: { name, rating, level }, oppScores: holes.map(h => clamp(h.par + Math.round(gauss() * 0.8 + m), h.par - 2, h.par + 4)) };
}
// find someone to play: an open round near your rating, or (online, nobody waiting) a new round of your own
async function h2hFind() {
  const r = await Online.tryLive('h2h_find', Object.assign({ p_rating: profile.rating, p_level: playerLevel() }, Online.me()), () => h2hCpu());
  if (!r.online) return r;
  if (r.id) return { id: r.id, online: true, seed: r.seed, opp: { name: r.name, rating: r.rating, level: r.level }, oppScores: r.scores };
  return { id: null, online: true, seed: (Math.random() * 1e9) >>> 0, opp: null, oppScores: null };     // you go first
}
// the match is over: settle it (or, going first, post your round for someone to answer)
async function h2hSettle(m, scores) {
  const P = profile.h2h, tot = a => a.reduce((x, y) => x + y, 0);
  if (m.online && !m.id) {
    try { const r = await Online.rpc('h2h_post', Object.assign({ p_seed: m.seed, p_scores: scores, p_level: playerLevel() }, Online.me())); P.open.push(r.id ?? r); writeSave(); return { waiting: true }; }
    catch (e) { console.warn(e.message); return { waiting: true, failed: true }; }
  }
  const mine = tot(scores), theirs = tot(m.oppScores), result = mine < theirs ? 1 : mine > theirs ? 0 : 0.5;
  let delta;
  if (m.online) {
    try { const r = await Online.rpc('h2h_finish', Object.assign({ p_id: m.id, p_scores: scores }, Online.me())); delta = r.my_delta; profile.rating = r.my_rating; }
    catch (e) { console.warn(e.message); delta = eloDelta(profile.rating, m.opp.rating, result, P.games); profile.rating += delta; }
  } else { delta = eloDelta(profile.rating, m.opp.rating, result, P.games); profile.rating += delta; }
  // offline, the match history is kept on this device (online, the server keeps it)
  if (!m.online) { P.recent = [{ opp: m.opp.name, mine: scores, theirs: m.oppScores, finished: true, score: result, delta }, ...(P.recent || [])].slice(0, 10); }
  P.games++; if (result === 1) P.wins++; else if (result === 0) P.losses++; else P.draws++;
  if (result === 1) addCoins(H2H_WIN); else if (result === 0.5) addCoins(H2H_DRAW);
  writeSave();
  return { result, delta, mine, theirs };
}
// your record from the server: rating, and how the rounds you posted turned out
async function h2hSync() {
  if (!Online.live) return null;
  try {
    const r = await Online.rpc('h2h_me', { p_player: profile.uid });
    if (r && Number.isFinite(r.rating)) {
      const P = profile.h2h;
      // results of rounds you posted that someone has now answered: coins for wins and draws
      (r.recent || []).forEach(x => { if (P.open.includes(x.id) && x.finished) { P.open = P.open.filter(i => i !== x.id); if (x.score === 1) addCoins(H2H_WIN); else if (x.score === 0.5) addCoins(H2H_DRAW); } });
      Object.assign(P, { games: r.games, wins: r.wins, losses: r.losses, draws: r.draws }); profile.rating = r.rating; writeSave();
    }
    return r;
  } catch (e) { console.warn(e.message); return null; }
}
