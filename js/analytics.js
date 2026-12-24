'use strict';
/* Shot analytics: every shot of a round is logged, and each one is scored in strokes gained against a
   scratch golfer: how many strokes a scratch player would need from where the ball started, minus how many
   from where it finished, minus the stroke itself. A drive that leaves 120 yards from the fairway instead of
   the usual 150 gains a little; a three-putt loses a lot. The Hole of the Day shows the breakdown. */

// strokes a scratch golfer needs to hole out: off the green by yards, on it by feet
const SG_FAIRWAY = [[0, 1.9], [5, 2.05], [10, 2.18], [20, 2.4], [30, 2.52], [40, 2.6], [60, 2.7], [80, 2.75], [100, 2.8], [120, 2.85], [140, 2.91], [160, 2.98], [180, 3.05],
  [200, 3.12], [220, 3.17], [240, 3.25], [260, 3.45], [300, 3.71], [350, 3.88], [400, 3.99], [450, 4.17], [500, 4.41], [550, 4.65], [650, 5.1]];
const SG_GREEN = [[0, 1], [2, 1.01], [3, 1.04], [4, 1.13], [5, 1.23], [6, 1.34], [8, 1.5], [10, 1.61], [15, 1.78], [20, 1.87], [30, 1.98], [40, 2.06], [50, 2.14], [60, 2.21], [90, 2.4], [150, 2.7]];
function sgLookup(T, x) {
  if (x <= T[0][0]) return T[0][1];
  for (let i = 1; i < T.length; i++) if (x <= T[i][0]) { const [a, va] = T[i - 1], [b, vb] = T[i]; return va + (vb - va) * (x - a) / (b - a); }
  return T[T.length - 1][1] + (x - T[T.length - 1][0]) * 0.005;
}
function expStrokes(pos, lie, pin) {
  const yd = Math.hypot(pos.x - pin.x, pos.y - pin.y);
  if (lie === 'green') return sgLookup(SG_GREEN, yd * 3);
  if (lie === 'fringe' && yd < 8) return sgLookup(SG_GREEN, yd * 3) + 0.05;
  const base = sgLookup(SG_FAIRWAY, yd);
  if (lie === 'rough') return base + (yd < 60 ? 0.15 : yd < 200 ? 0.22 : 0.27) + (lieSevAt('rough', pos) >= 0.72 ? 0.25 : 0);
  if (lie === 'bunker') return base + lerp(0.13, 0.45, clamp((yd - 20) / 130, 0, 1));
  return base;
}
// the log for this hole: one entry per stroke (penalties are counted on the shot that caused them)
function logShot(e) { if (!game.shotLog) game.shotLog = []; game.shotLog.push(e); }
function shotCat(e, par) {
  if (e.putt) return 'putt';
  if (e.tee && par > 3) return 'tee';
  return e.yd > 40 ? 'app' : 'arg';
}
const SG_CATS = [['tee', 'Off the tee'], ['app', 'Approach'], ['arg', 'Around the green'], ['putt', 'Putting']];
// strokes gained for each shot, by category, the total, the best shot, and how the swings went
function holeAnalytics(log, hole) {
  const pin = hole.pin, shots = log.map(e => {
    const s0 = expStrokes(e.from, e.lie, pin), s1 = e.holed ? 0 : e.pen ? s0 : expStrokes(e.to, e.toLie, pin);
    return Object.assign({}, e, { sg: s0 - s1 - 1 - (e.pen || 0), cat: shotCat(e, hole.par) });
  });
  const by = Object.fromEntries(SG_CATS.map(([k]) => [k, 0]));
  shots.forEach(x => { by[x.cat] += x.sg; });
  const swings = shots.filter(x => !x.putt), onBeat = swings.filter(x => x.perfect).length;
  const best = shots.reduce((b, x) => (!b || x.sg > b.sg ? x : b), null);
  return { shots, by, total: shots.reduce((a, x) => a + x.sg, 0), best, swings: swings.length, onBeat, longest: Math.max(0, ...swings.filter(x => x.cat === 'tee').map(x => Math.hypot(x.to.x - x.from.x, x.to.y - x.from.y))) };
}
const fmtSG = v => `${v >= 0 ? '+' : '−'}${Math.abs(v).toFixed(2)}`;
// a shot in a few words: "7 Iron from 162 yds to 9 ft"
function shotWords(x) {
  const to = x.holed ? 'in the hole' : x.pen ? (x.pen && x.toLie === 'water' ? 'into the water' : 'out of bounds') : x.toLie === 'green' ? `to ${Math.max(1, Math.round(x.toYd * 3))} ft` : `to the ${x.toLie}, ${Math.round(x.toYd)} yds out`;
  return x.putt ? `${Math.max(1, Math.round(x.yd * 3))} ft putt ${x.holed ? 'holed' : `to ${Math.max(1, Math.round(x.toYd * 3))} ft`}` : `${x.club} from ${Math.round(x.yd)} yds ${to}`;
}
function analyticsHTML(A) {
  if (!A || !A.shots.length) return '';
  const cls = v => v > 0.05 ? 'up' : v < -0.05 ? 'down' : '';
  let h = `<div class="sgrow">${SG_CATS.map(([k, n]) => `<div><small>${n}</small><b class="${cls(A.by[k])}">${fmtSG(A.by[k])}</b></div>`).join('')}<div class="tot"><small>Strokes gained</small><b class="${cls(A.total)}">${fmtSG(A.total)}</b></div></div>`;
  h += `<ol class="shotlist">${A.shots.map(x => `<li class="${x === A.best && x.sg > 0 ? 'best' : ''}"><span>${esc(shotWords(x))}${x.perfect ? ' · <i>on the beat</i>' : ''}</span><b class="${cls(x.sg)}">${fmtSG(x.sg)}</b></li>`).join('')}</ol>`;
  const notes = [];
  if (A.best && A.best.sg > 0.15) notes.push(`Shot of your round: ${shotWords(A.best)} (${fmtSG(A.best.sg)})`);
  if (A.swings) notes.push(`${A.onBeat} of ${A.swings} swing${A.swings > 1 ? 's' : ''} right on the beat`);
  if (A.longest) notes.push(`Longest drive ${Math.round(A.longest)} yds`);
  return h + (notes.length ? `<p class="note sgnotes">${notes.map(esc).join(' · ')}</p>` : '');
}
// a compact, storable summary of a try (what goes to the leaderboard with the score)
const analyticsSummary = A => A && { sg: +A.total.toFixed(2), by: Object.fromEntries(Object.entries(A.by).map(([k, v]) => [k, +v.toFixed(2)])), best: A.best ? { text: shotWords(A.best), sg: +A.best.sg.toFixed(2) } : null, onBeat: A.onBeat, swings: A.swings };
