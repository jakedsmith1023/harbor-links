'use strict';
// The courses. Harbor Links is the home course (holes.js); the others are bought in the Pro Shop.
// Holes use the same format as holes.js and are built the same way (fairway ribbons, wobbly greens,
// seeded groves and woods), each course with its own seeds so no two holes grow alike.

const PINECREST = [
  { name: 'Cedar Chute', par: 4,
    tee: { x: 0, y: 0 }, pin: { x: -10, y: 338 },
    bounds: { x0: -58, x1: 48, y0: -25, y1: 375 },
    ribbons: [[[0, 145, 12], [-2, 195, 13], [-5, 228, 12]], [[-7, 262, 12], [-9, 300, 10], [-10, 318, 8]]],
    green: { x: -10, y: 340, rx: 14, ry: 11, rot: 0.1 },
    bunkers: [{ x: 12, y: 333, rx: 5, ry: 8, rot: 0.2 }, { x: -29, y: 349, rx: 6, ry: 4, rot: -0.4 }, { x: 15, y: 205, rx: 7, ry: 4, rot: 0.3 }],
    water: [],
    creeks: [[[-70, 242, 4], [-35, 248, 4], [0, 243, 4], [30, 250, 4], [60, 245, 4]]],
    groves: [{ x: -40, y: 120, rx: 8, ry: 90, n: 13 }, { x: 34, y: 125, rx: 8, ry: 90, n: 13 }, { x: -38, y: 300, rx: 8, ry: 45, n: 8 },
      { x: 30, y: 295, rx: 8, ry: 40, n: 7 }, { x: -10, y: 368, rx: 30, ry: 4, n: 5 }],
    slope: { sx: -0.014, sy: 0.012, bumps: [{ x: -4, y: 344, a: 0.2, s: 4 }] } },
  { name: 'Creekside', par: 3,
    tee: { x: 0, y: 0 }, pin: { x: 6, y: 174 },
    bounds: { x0: -62, x1: 66, y0: -25, y1: 210 },
    ribbons: [[[3, 158, 7], [5, 163, 9]]],
    green: { x: 6, y: 176, rx: 15, ry: 11, rot: -0.2 },
    bunkers: [{ x: -14, y: 183, rx: 5, ry: 7, rot: 0.3 }, { x: 25, y: 170, rx: 4, ry: 7, rot: -0.2 }, { x: 8, y: 194, rx: 9, ry: 3, rot: 0.1 }],
    water: [],
    creeks: [[[-75, 140, 5], [-38, 146, 5], [0, 141, 5], [36, 147, 5], [75, 142, 5]]],
    groves: [{ x: -40, y: 75, rx: 12, ry: 55, n: 9 }, { x: 45, y: 85, rx: 12, ry: 55, n: 9 }, { x: 6, y: 203, rx: 40, ry: 4, n: 6 }, { x: -42, y: 180, rx: 10, ry: 18, n: 4 }],
    slope: { sx: 0.016, sy: -0.02, bumps: [{ x: 0, y: 170, a: -0.18, s: 4 }] } },
  { name: 'The Summit', par: 5,
    tee: { x: 0, y: 0 }, pin: { x: 40, y: 478 },
    bounds: { x0: -62, x1: 112, y0: -25, y1: 515 },
    ribbons: [[[0, 140, 13], [0, 200, 15], [6, 250, 14], [16, 295, 12]], [[30, 345, 12], [35, 400, 13], [39, 445, 11]]],
    green: { x: 40, y: 480, rx: 16, ry: 12, rot: 0.3 },
    bunkers: [{ x: -16, y: 245, rx: 7, ry: 4, rot: 0.4 }, { x: 61, y: 470, rx: 5, ry: 9 }, { x: 22, y: 493, rx: 9, ry: 3.5, rot: 0.3 }, { x: 58, y: 395, rx: 6, ry: 4 }],
    water: [],
    creeks: [[[-70, 318, 4], [-25, 324, 4], [20, 318, 4], [65, 326, 4], [115, 320, 4]]],
    groves: [{ x: -38, y: 150, rx: 10, ry: 100, n: 14 }, { x: 36, y: 160, rx: 10, ry: 75, n: 12 }, { x: -10, y: 420, rx: 12, ry: 70, n: 9 },
      { x: 82, y: 380, rx: 12, ry: 70, n: 9 }, { x: 40, y: 507, rx: 35, ry: 4, n: 6 }],
    slope: { sx: 0.01, sy: 0.018, bumps: [{ x: 46, y: 476, a: -0.22, s: 5 }] } },
];

// links golf: wide, windswept, almost no trees; deep little pot bunkers, and marsh to carry
const SALTMARSH = [
  { name: 'Marsh Carry', par: 4,
    tee: { x: 0, y: 0 }, pin: { x: -20, y: 378 },
    bounds: { x0: -92, x1: 100, y0: -25, y1: 420 },
    ribbons: [[[5, 150, 16], [0, 220, 18], [-8, 290, 17], [-16, 342, 13]]],
    green: { x: -20, y: 380, rx: 17, ry: 12, rot: -0.2 },
    bunkers: [{ x: 21, y: 230, rx: 3.5, ry: 3.5 }, { x: -27, y: 250, rx: 3.5, ry: 3 }, { x: 13, y: 300, rx: 3, ry: 3 }, { x: -3, y: 362, rx: 3.5, ry: 3 },
      { x: -40, y: 372, rx: 4, ry: 3.5 }, { x: -6, y: 399, rx: 3, ry: 3 }],
    water: [{ x: -10, y: 80, rx: 42, ry: 22, rot: 0.1 }, { x: 62, y: 262, rx: 18, ry: 70, rot: 0.1 }],
    creeks: [],
    groves: [{ x: -76, y: 150, rx: 10, ry: 40, n: 3 }, { x: 80, y: 400, rx: 12, ry: 12, n: 3 }],
    slope: { sx: 0.018, sy: -0.012, bumps: [{ x: -26, y: 384, a: 0.22, s: 5 }] } },
  { name: 'Dune Top', par: 3,
    tee: { x: 0, y: 0 }, pin: { x: -6, y: 150 },
    bounds: { x0: -72, x1: 62, y0: -25, y1: 190 },
    ribbons: [[[-3, 122, 7], [-5, 130, 8]]],
    green: { x: -6, y: 152, rx: 14, ry: 10, rot: 0.1 },
    bunkers: [{ x: -25, y: 147, rx: 3.5, ry: 3.5 }, { x: 12, y: 143, rx: 3.5, ry: 3 }, { x: -11, y: 134, rx: 4, ry: 3 }, { x: 6, y: 167, rx: 3.5, ry: 3 }, { x: -22, y: 163, rx: 3, ry: 3 }],
    water: [{ x: -4, y: 70, rx: 32, ry: 20, rot: -0.1 }],
    creeks: [],
    groves: [],
    slope: { sx: -0.02, sy: 0.015, bumps: [{ x: -2, y: 148, a: 0.2, s: 3.5 }] } },
  { name: 'Long Links', par: 5,
    tee: { x: 0, y: 0 }, pin: { x: 30, y: 518 },
    bounds: { x0: -92, x1: 112, y0: -25, y1: 560 },
    ribbons: [[[0, 130, 17], [4, 200, 19], [10, 270, 18], [12, 288, 15]], [[16, 330, 16], [22, 400, 17], [28, 470, 13], [29, 494, 10]]],
    green: { x: 30, y: 520, rx: 17, ry: 12, rot: 0.15 },
    bunkers: [{ x: -13, y: 210, rx: 3.5, ry: 3.5 }, { x: 25, y: 230, rx: 3.5, ry: 3 }, { x: 6, y: 380, rx: 3.5, ry: 3.5 }, { x: 45, y: 410, rx: 3, ry: 3 },
      { x: 13, y: 506, rx: 4, ry: 3 }, { x: 48, y: 528, rx: 3.5, ry: 3.5 }, { x: 31, y: 497, rx: 3, ry: 3 }],
    water: [{ x: 4, y: 308, rx: 60, ry: 11, rot: 0.04 }, { x: -52, y: 440, rx: 20, ry: 60 }],
    creeks: [],
    groves: [{ x: 86, y: 200, rx: 10, ry: 40, n: 3 }],
    slope: { sx: -0.012, sy: -0.016, bumps: [{ x: 36, y: 516, a: -0.2, s: 5 }] } },
];
/* ---------- Harbor Links, holes 4 to 18 ----------
   Laid out from a seed each, in the same format as the hand-drawn holes, and each built around its own idea
   (a lake down one side, a stand of trees in the fairway, a drivable par 4...) so no two play alike. Every
   green, pond and bunker gets an irregular outline; the same seed always grows the same hole. */
const HARBOR_MORE = [
  ['Lobster Pot', 4, 'lake'], ['Cape Corner', 4, 'cape'], ['Puffin Rock', 3, 'frontPond'], ['Schooner Reach', 5, 'creek'],
  ['Blueberry Barrens', 4, 'waste'], ['Granite Ledge', 4, 'crossBunkers'],
  ['Fog Bell', 4, 'treeIsland'], ['Tidepool', 3, 'peninsula'], ['Birch Bend', 4, 'doubleDogleg'], ['Moose Crossing', 5, 'lakeCorner'],
  ['Cobblestone', 4, 'drivable'], ['Loon Cove', 4, 'diagonalCreek'], ['Breakwater', 3, 'bunkerRing'], ['Osprey Nest', 4, 'split'], ['Homeward', 5, 'greenPond'],
];
function genHole(name, par, seed, theme, easy) {
  const R = rng(seed * 7717 + 31), rr = (a, b) => a + R() * (b - a), side = () => (R() < 0.5 ? -1 : 1), ri = (a, b) => Math.round(rr(a, b));
  // 0.18: longer, like a real course (the forward tees play about 88% of these)
  const L = easy ? Math.round(theme === 'wide' ? 398 : par === 3 ? rr(145, 180) : par === 4 ? rr(365, 415) : rr(495, 545)) : Math.round(theme === 'drivable' ? rr(295, 320) : theme === 'chute' ? rr(430, 460) : par === 3 ? (theme === 'bunkerRing' ? rr(200, 225) : theme === 'peninsula' ? rr(135, 160) : rr(160, 195))
    : par === 4 ? rr(370, 440) : theme === 'lakeCorner' ? rr(530, 575) : rr(500, 550));
  const sd = side();
  // the centre line: a dogleg, an S, or near straight
  const wideH = theme === 'wide';                       // the lesson's first hole: a fairway you can't miss
  let bend = wideH ? rr(-6, 6) : theme === 'dogleg' ? sd * rr(60, 78) : easy ? (par === 3 ? rr(-6, 6) : rr(-30, 30)) : par === 3 ? rr(-10, 10) : theme === 'chute' || theme === 'lake' ? rr(-8, 8) : sd * rr(theme === 'lakeCorner' ? 90 : 25, theme === 'lakeCorner' ? 130 : par === 4 ? 80 : 110);
  const bendAt = rr(0.42, 0.62), wig = theme === 'doubleDogleg' ? sd * 38 : rr(-8, 8);
  const cx = t => { const k = clamp((t - bendAt) / (1 - bendAt), 0, 1); return bend * k * k * (3 - 2 * k) + wig * Math.sin(t * Math.PI * (theme === 'doubleDogleg' ? 2 : 1)); };
  if (theme === 'doubleDogleg') bend = -sd * rr(20, 40);
  const at = y => cx(y / L), pin = { x: Math.round(cx(1)), y: L };
  const dir = Math.atan2(cx(1) - cx(0.9), 0.1 * L);
  const big = theme === 'drivable' || theme === 'bunkerRing';
  const green = { x: pin.x, y: L + 2, rx: ri(big || easy ? 17 : 13, big || easy ? 21 : 17), ry: ri(easy ? 13 : 9, easy ? 16 : 13), rot: +(dir + rr(-0.5, 0.5)).toFixed(2) };
  const ribbons = [], creeks = [], water = [], bunkers = [], groves = [];
  const width = wideH ? 46 : easy ? rr(33, 40) : theme === 'chute' ? rr(13, 15) : theme === 'split' ? rr(11, 13) : rr(18, 26);     // 0.18: wider fairways
  const pond = (x, y, rx, ry, rot = rr(-0.3, 0.3)) => water.push({ x: Math.round(x), y: Math.round(y), rx: Math.round(rx), ry: Math.round(ry), rot: +rot.toFixed(2) });
  const sand = (x, y, rx, ry, rot = rr(-0.6, 0.6)) => bunkers.push({ x: Math.round(x), y: Math.round(y), rx: Math.round(rx), ry: Math.round(ry), rot: +rot.toFixed(2) });
  if (par === 3) {
    if (theme === 'openPar3') ribbons.push([[Math.round(at(L - 105)), L - 105, 20], [Math.round(at(L - 75)), L - 75, 26], [Math.round(at(L - 45)), L - 45, 28], [Math.round(at(L - 24)), L - 24, 22]]);     // 0.22: a big fairway up to the green
    else if (theme !== 'greenPond' && theme !== 'frontPond') ribbons.push([[Math.round(at(L - 40)), L - 40, 9], [Math.round(at(L - 28)), L - 28, 11]]); }     // (none where water guards the green)
  else {
    const start = Math.round(theme === 'drivable' ? 70 : rr(110, 150)), end = L - 26;
    const gap = theme === 'creek' ? Math.round(rr(0.52, 0.62) * L) : -1;
    let cur = [];
    for (let y = start; y <= end; y += 36) {
      if (gap > 0 && y > gap - 22 && y < gap + 26) { if (cur.length) ribbons.push(cur); cur = []; continue; }
      const near = clamp((end - y) / 80, 0, 1), pinch = theme === 'chute' || wideH ? 1 : 0.8 + 0.35 * Math.sin(y / 70 + seed);
      const w = Math.round(lerp(width * 0.7, width * pinch, near));      // 0.18: the fairway runs on up to the green
      if (theme === 'split' && y > 140 && y < L - 90) { ribbons.push([[Math.round(at(y) - 17), y, w * 0.75], [Math.round(at(y + 36) - 17), y + 36, w * 0.75]]); cur.push([Math.round(at(y) + 17), y, w * 0.75]); continue; }
      cur.push([Math.round(at(y)), y, w]);
    }
    cur.push([Math.round(at(end)), end, Math.round(Math.max(11, width * 0.6))]);
    ribbons.push(cur);
    if (gap > 0) { const xs = ribbons.flat().map(p => p[0]), lo = Math.min(0, ...xs) - 58, hi = Math.max(0, ...xs) + 58, pts = [];
      for (let x = lo; x <= hi + 1; x += (hi - lo) / 8) pts.push([Math.round(x), Math.round(gap + 5 * Math.sin(x / 40 + seed)), 4]);
      creeks.push(pts); }
  }
  // each hole's own idea
  const fx = y => at(y);
  switch (theme) {
    // 0.22: a real lake, not a sausage: a broad body with a bay toward the fairway, a lobe out into the woods
    // and a narrowing tail, all overlapping into one irregular shore
    case 'lake': { const y0 = L * 0.3, y1 = L * 0.85, ym = (y0 + y1) / 2, len = y1 - y0, cx = fx(ym) - sd * (width + 40);
      pond(cx, ym, rr(26, 30), len * 0.34, rr(-0.12, 0.12)); pond(cx - sd * 18, ym - len * 0.18, 24, len * 0.22, sd * 0.35);
      pond(cx + sd * 8, ym + len * 0.12, 16, len * 0.16, -sd * 0.3); pond(cx - sd * 6, ym + len * 0.36, 14, len * 0.14, sd * 0.45); pond(cx - sd * 4, ym - len * 0.42, 11, len * 0.1, -sd * 0.2); break; }
    case 'chute': groves.push({ x: Math.round(fx(L * 0.5) - 28), y: Math.round(L * 0.5), rx: 8, ry: L * 0.38, n: 16 }, { x: Math.round(fx(L * 0.5) + 28), y: Math.round(L * 0.5), rx: 8, ry: L * 0.38, n: 16 }); break;
    case 'frontPond': { const x = fx(L * 0.6), y = L * 0.62, rx = rr(30, 36);       // 0.19: a pond fed from the woods on one side, not a puddle in the middle
      pond(x, y, rx, rr(14, 17), rr(-0.15, 0.15)); pond(x + sd * (rx * 0.8), y + 7, rx * 0.65, rr(13, 16), sd * 0.3); pond(x + sd * (rx * 1.5), y + 15, 18, 10, sd * 0.5); pond(x + sd * (rx * 2.05), y + 24, 14, 7, sd * 0.7); break; }
    case 'waste': for (let y = 150; y < L - 60; y += 46) sand(fx(y) + sd * (width + rr(10, 16)), y, rr(10, 15), rr(18, 26), rr(-0.3, 0.3)); break;
    case 'openPar3': sand(pin.x + sd * 7, L - 15, rr(8, 9), rr(3.2, 3.8), rr(-0.15, 0.15)); break;     // a bunker short of the green, off to one side of the front
    case 'crossBunkers': { const y = ri(235, 260); for (const k of [-1, 1]) { const rx = rr(10.5, 11.5); sand(fx(y) + k * (rx + 2), y + k * 2.5, rx, rr(5, 5.6), k * 0.14); } break; }     // 0.21: bigger, the gap between kept     // 0.19: two big ones, a gap between
    case 'dogleg': { const y = L * bendAt + 15; groves.push({ x: Math.round(fx(y) + Math.sign(bend) * (width + 16)), y: Math.round(y), rx: 12, ry: 22, n: 8 }); break; }
    case 'treeIsland': groves.push({ x: Math.round(fx(L * 0.58)), y: Math.round(L * 0.58), rx: 5, ry: 9, n: 4 }); break;
    case 'peninsula': pond(pin.x - sd * 14, L - 8, rr(26, 32), rr(16, 20), rr(-0.3, 0.3)); pond(fx(L * 0.45), L * 0.45, rr(22, 28), rr(10, 14)); break;
    case 'lakeCorner': pond(fx(L * 0.42) + Math.sign(bend) * (width + 45), L * 0.5, rr(26, 34), rr(55, 75), rr(-0.2, 0.2)); break;
    case 'drivable': for (let k = 0; k < 4; k++) { const a = -1.4 + k * 0.9 + rr(-0.2, 0.2); sand(green.x + Math.sin(a) * 26, green.y - Math.cos(a) * 20 - 6, rr(4, 7), rr(3, 5), a); } break;
    case 'diagonalCreek': { const pts = [], y0 = L - 70; for (let k = 0; k <= 8; k++) { const t = k / 8, x = lerp(-90, 90, t) + fx(y0); pts.push([Math.round(x), Math.round(y0 - 50 + 100 * t * (sd > 0 ? 1 : -1) * 0.5 + 25), 4]); } creeks.push(pts); break; }
    case 'bunkerRing': for (let k = 0; k < 6; k++) { const a = k * 1.05 + rr(-0.2, 0.2); if (Math.cos(a) < -0.7) continue; sand(green.x + Math.sin(a) * (green.rx + 7), green.y + Math.cos(a) * (green.ry + 6), rr(3.5, 6), rr(3, 4), a); } break;
    case 'split': sand(fx(L * 0.5), L * 0.5, 6, 30, 0); break;
    case 'greenPond': { const x = pin.x - sd * 24; pond(x, L - 18, rr(18, 22), rr(14, 17)); pond(x - sd * 20, L - 34, 17, 13, -sd * 0.4); pond(x - sd * 36, L - 52, 14, 9, -sd * 0.7); break; }     // reaching back into the trees
    case 'doubleDogleg': groves.push({ x: Math.round(fx(L * 0.3) + sd * (width + 16)), y: Math.round(L * 0.3), rx: 10, ry: 22, n: 7 }); break;
  }
  // sand in the landing zone and round the green (lighter where the hole's idea is already sand)
  if (par > 3 && theme !== 'crossBunkers' && theme !== 'waste' && theme !== 'drivable' && !wideH && (!easy || R() < 0.5)) { const y = ri(215, 255); sand(fx(y) - sd * (width + rr(5, 9)), y, rr(7, 10), rr(3.5, 5)); }
  if (theme !== 'bunkerRing' && theme !== 'drivable') {
    const nG = easy ? 1 : 1 + Math.floor(R() * 3), a0 = rr(0, 6.28);
    for (let i = 0; i < nG; i++) {
      const a = a0 + i * (6.28 / nG) + rr(-0.4, 0.4), d = Math.max(green.rx, green.ry) + rr(5, 8);
      if (Math.sin(a) < -0.6) continue;                // keep the front of the green open
      if (water.some(e => Math.hypot(e.x - (green.x + Math.cos(a) * d), e.y - (green.y + Math.sin(a) * d)) < Math.max(e.rx, e.ry) + 8)) continue;
      sand(green.x + Math.cos(a) * d, green.y + Math.sin(a) * d, rr(3.5, 8), rr(3, 5), a);
    }
  }
  // the edges: groves down both sides, and a line of trees behind the green
  const xs = [0, pin.x, ...ribbons.flat().map(p => p[0]), ...water.map(e => e.x + Math.sign(e.x) * e.rx)], lo = Math.min(...xs), hi = Math.max(...xs);
  // 0.17: tighter corridors (holes sit closer together, the way a real course is routed): a hard hook or
  // slice runs out of this hole's ground fast
  const bounds = { x0: lo - ri(40, 50) - (wideH ? 34 : easy ? 8 : 0), x1: hi + ri(40, 50) + (wideH ? 34 : easy ? 8 : 0), y0: -25, y1: L + 40 };
  // 0.18: a creek never just stops in mid-air: it runs from a pond on one side of the hole to a pond on the other
  // 0.19: it flows in out of the woods on one side (from well past the boundary), winds across the hole and
  // empties into a proper pond on the other
  creeks.forEach(pts => { if (pts.length < 2) return;
    const a = pts[0], b = pts[pts.length - 1], xa = bounds.x0 + 14;
    while (pts.length > 2 && pts[0][0] < xa) pts.shift();
    pts.unshift([xa + 6, a[1] + 2, 4]);
    for (let x = b[0] + 14, k = 0; x < bounds.x1 + 300; x += 13, k++) pts.push([Math.round(x), Math.round(b[1] + 4 * Math.sin(k * 0.9 + seed) + 7 * Math.sin(k * 0.23 + seed * 2) + k * 1.1), k > 4 ? 3.5 : 4]);     // 0.20: on out through the woods, off the edge of the view
    // 0.21: a bigger pond, grown outward into the woods (its edge toward the fairway stays where it was)
    pond(xa - 18, a[1] + 6, 36, 24, 0.35); pond(xa - 46, a[1] + 22, 26, 16, 0.6); pond(xa - 24, a[1] - 14, 22, 12, -0.2); });
  if (theme !== 'chute') for (let y = 70; y < L - 20; y += rr(90, 140)) for (const s2 of [-1, 1]) if (R() < 0.75) {
    const cyy = Math.min(y + rr(0, 40), L - 30), gx = fx(cyy) + s2 * (wideH ? rr(70, 80) : easy ? rr(44, 52) : rr(34, 42));
    if (water.some(e => Math.abs(e.x - gx) < e.rx + 10 && Math.abs(e.y - cyy) < e.ry + 10)) continue;
    if (creeks.some(c => c.some(p => Math.abs(p[0] - gx) < 16 && Math.abs(p[1] - cyy) < 40))) continue;
    groves.push({ x: Math.round(gx), y: Math.round(cyy), rx: ri(8, 14), ry: ri(25, 60), n: ri(4, 10) });
  }
  for (let i = bunkers.length - 1; i >= 0; i--) { const b = bunkers[i]; if (water.some(e => Math.hypot(b.x - e.x, b.y - e.y) < Math.max(e.rx, e.ry) + Math.max(b.rx, b.ry) + 4)) bunkers.splice(i, 1); }     // 0.19: never sand in the water
  groves.push({ x: pin.x, y: L + 30, rx: ri(25, 40), ry: 5, n: ri(4, 8) });
  if (easy) return { name, par, tee: { x: 0, y: 0 }, pin, bounds, ribbons, green, bunkers, water, creeks, groves, theme,
    slope: { sx: +rr(-0.008, 0.008).toFixed(3), sy: +rr(-0.008, 0.008).toFixed(3), bumps: [{ x: Math.round(pin.x + rr(-6, 6)), y: Math.round(L + rr(-5, 5)), a: +(side() * rr(0.04, 0.08)).toFixed(2), s: 5 }] } };
  const slope = { sx: +rr(-0.022, 0.022).toFixed(3), sy: +rr(-0.022, 0.022).toFixed(3), bumps: [{ x: Math.round(pin.x + rr(-6, 6)), y: Math.round(L + rr(-5, 5)), a: +(side() * rr(0.15, 0.28)).toFixed(2), s: +rr(3.5, 5).toFixed(1) }] };
  return { name, par, tee: { x: 0, y: 0 }, pin, bounds, ribbons, green, bunkers, water, creeks, groves, slope, theme };
}
/* Hole 5, Cape Corner, is drawn by hand: a wide fairway straight out to a 240-yard landing area, then a hard
   left turn round a wood to a green ringed by water. The safe play is out to the corner and a mid iron in;
   a big driver can try to carry the trees and the front pond and cut the corner. */
const CAPE_CORNER = { name: 'Cape Corner', par: 4, theme: 'cape',
  tee: { x: 0, y: 0 }, pin: { x: -150, y: 292 },
  bounds: { x0: -218, x1: 78, y0: -25, y1: 348 },
  ribbons: [[[0, 105, 20], [2, 150, 27], [4, 200, 30], [2, 238, 29], [-14, 262, 25]],
    [[-14, 262, 25], [-45, 272, 21], [-80, 279, 17], [-108, 284, 12], [-124, 287, 9]]],
  green: { x: -151, y: 293, rx: 15, ry: 12, rot: 0.35 },
  bunkers: [{ x: 38, y: 228, rx: 9, ry: 5, rot: 0.3 }, { x: 22, y: 292, rx: 13, ry: 5, rot: -0.15 },
    { x: -30, y: 222, rx: 7, ry: 4, rot: -0.5 }, { x: 30, y: 168, rx: 6, ry: 4, rot: 0.2 }],
  // 0.21: one big pond wrapped round the back of the green, a C of overlapping lobes, not three puddles
  water: [{ x: -190, y: 293, rx: 20, ry: 46, rot: 0.05 }, { x: -202, y: 300, rx: 16, ry: 32, rot: -0.1 },
    { x: -162, y: 258, rx: 34, ry: 12, rot: 0.08 }, { x: -164, y: 328, rx: 34, ry: 12, rot: -0.08 },
    { x: -133, y: 252, rx: 16, ry: 8, rot: 0.3 }, { x: -136, y: 334, rx: 14, ry: 7, rot: -0.3 }],
  cart: [{ x: 9, y: 3 }, { x: 34, y: 70 }, { x: 44, y: 150 }, { x: 48, y: 230 }, { x: 56, y: 285 }, { x: 44, y: 310 }, { x: -10, y: 311 },
    { x: -55, y: 309 }, { x: -88, y: 303 }, { x: -122, y: 300 }],
  creeks: [],
  groves: [{ x: -70, y: 165, rx: 42, ry: 62, n: 24 }, { x: -125, y: 215, rx: 24, ry: 22, n: 8 }, { x: 52, y: 140, rx: 10, ry: 75, n: 9 },
    { x: 18, y: 325, rx: 42, ry: 9, n: 9 }, { x: -96, y: 312, rx: 16, ry: 8, n: 4 }, { x: -40, y: 60, rx: 14, ry: 35, n: 5 }],
  slope: { sx: 0.012, sy: -0.01, bumps: [{ x: -146, y: 295, a: 0.2, s: 4 }] } };
HARBOR_MORE.forEach(([name, par, theme], k) => { const i = 3 + k, h = theme === 'cape' ? CAPE_CORNER : genHole(name, par, i, theme); h.fair = []; buildHole(h, i); HOLES.push(h); });

/* ---------- Willow Brook, the home course ----------
   Eighteen friendly holes to learn on (0.22: the back nine added): wide fairways, big flat greens, one bunker by each green at most
   and only a little water. Harbor Links is the step up, bought in the Pro Shop. */
// 0.17: every hole its own idea, so no two look alike (Picnic Grove used to look just like the 1st)
const MEADOW_HOLES = [['First Tee', 4, 'wide'], ['Duck Pond', 3, 'frontPond'], ['Willow Walk', 5, 'doubleDogleg'], ['Front Porch', 3, 'openPar3'], ['Meadow Run', 4, 'lake'],
  ['Picnic Grove', 4, 'dogleg'], ['Long Meadow', 5, 'creek'], ['Sunny Slope', 3, 'bunkerRing'], ['Last Call', 4, 'crossBunkers'],
  // 0.22: the back nine: out west from the clubhouse and home again, a little longer and a little bolder
  ['Hogback', 4, 'bigHill'], ['Old Orchard', 4, 'treeIsland'], ['Heron Pool', 3, 'peninsula'], ['Mill Pond', 5, 'lakeCorner'], ['Fork in the Road', 4, 'split'],
  ['Fern Hollow', 3, 'chute'], ['Haymaker', 4, 'waste'], ['Stone Wall', 4, 'dogleg'], ['Willow Home', 5, 'greenPond']];
// 0.23: greens with real character: a tilt of their own and two or three rolls and hollows each, never flat
function greenContour(h, seed) {
  const R = rng(seed * 977 + 31), g = h.green, rr = (a, b) => a + (b - a) * R(), ang = R() * 6.283, mag = rr(0.008, 0.017), bumps = [];
  for (let k = 0, n = 2 + (R() * 2 | 0); k < n; k++) {
    const a = R() * 6.283, d = rr(0.25, 0.8);
    bumps.push({ x: +(g.x + Math.cos(a) * g.rx * d).toFixed(1), y: +(g.y + Math.sin(a) * g.ry * d).toFixed(1), a: +((R() < 0.5 ? -1 : 1) * rr(0.08, 0.2)).toFixed(2), s: +rr(3, 6).toFixed(1) });
  }
  return { sx: +(Math.cos(ang) * mag).toFixed(4), sy: +(Math.sin(ang) * mag).toFixed(4), bumps };
}
// 0.25: the course walk-through notes (from the overview page), hole by hole, in each hole's own yards
const xy = a => a.map(([x, y]) => ({ x, y }));
const MEADOW_EDITS = {
  // 1: the greenside bunker longer, lying along the right edge of the green where the fairway runs in
  0: h => { h.bunkers = [{ x: 30, y: 396, rx: 6, ry: 15, rot: -0.12 }]; },
  // 3: the path hugs the right of the fairway, cuts across the middle of it at the second bend, then
  // runs up the left and round behind the green
  2: h => { h.cart = xy([[14, 4], [16, 60], [6, 128], [2, 170], [14, 206], [30, 242], [52, 278], [72, 306], [52, 330], [26, 352], [0, 378], [-8, 420], [-6, 470], [0, 515], [-4, 548], [14, 574], [40, 586]]); },
  // 4: the back bunker moves round to the left of the green, clear of the path behind it
  3: h => { h.bunkers = [h.bunkers[0], { x: -27, y: 184, rx: 5, ry: 9, rot: 0.3 }]; },
  // 5: a bigger lake down the right, grown out away from the fairway
  4: h => { h.water.forEach(e => { if (e.creek) return; e.x += e.rx * 0.32; e.rx = Math.round(e.rx * 1.35); e.ry = Math.round(e.ry * 1.18); }); },
  // 6: a big green with real movement: tilted hard, with a ridge and a hollow in it
  5: h => { h.green = { x: -70, y: 410, rx: 33, ry: 22, rot: -0.15 }; h.pin = { x: -62, y: 412 };
    h.slope = { sx: 0.024, sy: -0.017, bumps: [{ x: -82, y: 404, a: 0.32, s: 7 }, { x: -58, y: 418, a: -0.28, s: 6 }, { x: -66, y: 400, a: 0.2, s: 5 }] }; },
  // 7: the path goes straight down the right and straight over the creek on a bridge, no detour round it
  6: h => { h.cart = xy([[16, 3], [22, 40], [30, 90], [34, 130], [30, 180], [24, 230], [22, 270], [22, 320], [26, 360], [30, 410], [30, 450], [26, 490], [22, 525], [18, 560], [6, 582]]); },
  // 12: no water at all: a plain par 3 over open grass to the green
  11: h => { h.water = []; h.creeks = []; h.theme = 'openPar3'; h.ribbons = [[[3, 80, 16], [4, 112, 20], [4, 142, 20]]]; },
  // 13: the pond a little bigger
  12: h => { h.water.forEach(e => { if (e.creek) return; e.x -= 3; e.rx = Math.round(e.rx * 1.2); e.ry = Math.round(e.ry * 1.12); }); },
  // 14: one fairway, no fork: a dogleg right that turns toward the 15th, with a proper bunker at the corner
  13: (h, seed) => { h.theme = 'dogleg';
    h.ribbons = [[[1, 120, 24], [4, 160, 28], [10, 200, 31], [20, 238, 32], [33, 272, 29], [48, 302, 24], [58, 320, 20]]];
    h.green = { x: 66, y: 344, rx: 21, ry: 15, rot: 0.5 }; h.pin = { x: 66, y: 344 };
    h.bunkers = [{ x: 56, y: 236, rx: 10, ry: 5, rot: 1.0 }, { x: 42, y: 356, rx: 5, ry: 9, rot: 0.45 }];
    h.bounds = { x0: -75, x1: 132, y0: -25, y1: 386 }; h.slope = greenContour(h, seed); },
  // 16: the bottom one of the four waste bunkers goes
  15: h => { h.bunkers = h.bunkers.filter(b => !(b.y < 170 && b.x > 30)); },
};
const MEADOW = MEADOW_HOLES.map(([name, par, theme], i) => {
  // 0.24: a hole drawn in the hole editor replaces the generated one; every hole keeps its plan (_spec), the
  // starting point the editor works from
  const des = holeDesign('meadow', i);
  if (des) { const h = JSON.parse(JSON.stringify(des)); h.fair = []; h.creeks = h.creeks || []; h.groves = h.groves || []; h.bunkers = h.bunkers || []; h.water = h.water || [];
    h._spec = JSON.parse(JSON.stringify(des)); h._designed = true; buildHole(h, 40 + i); return h; }
  const big = theme === 'bigHill', h = genHole(name, par, 140 + i * 3, big ? 'diagonalCreek' : theme, true); h.fair = [];
  if (big) {           // 0.23: hole 10: no water at all, and a big grassy hill in the middle of the fairway
    h.theme = 'bigHill'; h.water = []; h.creeks = [];
    const mid = h.ribbons.flat().reduce((b, p) => Math.abs(p[1] - h.pin.y * 0.52) < Math.abs(b[1] - h.pin.y * 0.52) ? p : b);
    h.hills = makeHills(h, 40 + i).filter(k => Math.hypot(k.x - mid[0], k.y - mid[1]) > 80).concat([{ x: mid[0], y: mid[1], r: 46, a: 9 }, { x: mid[0] + 18, y: mid[1] + 26, r: 30, a: 3 }]);
  }
  h.slope = greenContour(h, 140 + i * 3);
  if (MEADOW_EDITS[i]) MEADOW_EDITS[i](h, 140 + i * 3);
  if (!h.hills) h.hills = makeHills(h, 40 + i);
  h._spec = JSON.parse(JSON.stringify(h)); delete h._spec.fair;
  buildHole(h, 40 + i); return h; });
/* The practice green from the lesson: one big, gentle green with a short apron to chip from. */
const PRACTICE_GREEN = { name: 'Practice Green', par: 2, tee: { x: 0, y: 0 }, pin: { x: 3, y: 30 },
  bounds: { x0: -45, x1: 45, y0: -25, y1: 60 }, ribbons: [[[0, 2, 9], [1, 12, 11]]],
  green: { x: 2, y: 30, rx: 20, ry: 13, rot: 0.12, wob: [[2, 0.05, 0.4], [3, 0.045, 1.9], [5, 0.012, 0.7]] }, bunkers: [{ x: -24, y: 36, rx: 5, ry: 4, rot: 0.4 }], water: [], creeks: [],
  groves: [{ x: 2, y: 56, rx: 30, ry: 4, n: 5 }, { x: -38, y: 20, rx: 5, ry: 20, n: 3 }, { x: 40, y: 22, rx: 5, ry: 20, n: 3 }],
  slope: { sx: 0.006, sy: -0.006, bumps: [{ x: 5, y: 32, a: 0.05, s: 5 }] } };
PRACTICE_GREEN.fair = []; buildHole(PRACTICE_GREEN, 77);

/* 0.26: Pinecrest and Saltmarsh grow from three holes to nine each, so an away match has a real course to visit.
   Pinecrest stays tight and wooded, with the creek; Saltmarsh stays open, with hardly a tree. */
const PINECREST_MORE = [['Black Spruce', 4, 'dogleg'], ['Cold Spring', 3, 'frontPond'], ['Switchback', 4, 'doubleDogleg'], ['Timberline', 5, 'creek'], ["Owl's Perch", 4, 'treeIsland'], ['Last Light', 4, 'diagonalCreek']];
const SALTMARSH_MORE = [['Heron Flats', 4, 'waste'], ['Tern Island', 3, 'peninsula'], ['Causeway', 5, 'lakeCorner'], ['Short and Salty', 4, 'drivable'], ['Spindrift', 4, 'lake'], ['The Lighthouse', 4, 'crossBunkers']];
PINECREST_MORE.forEach(([name, par, theme], k) => PINECREST.push(genHole(name, par, 230 + k * 7, theme)));
SALTMARSH_MORE.forEach(([name, par, theme], k) => { const h = genHole(name, par, 330 + k * 7, theme); h.groves = h.groves.filter((g, i) => i % 3 === 0).map(g => Object.assign(g, { n: Math.min(3, g.n) })); SALTMARSH.push(h); });
PINECREST.forEach((h, i) => { h.fair = []; buildHole(h, 10 + i); });
SALTMARSH.forEach((h, i) => { h.fair = []; buildHole(h, 60 + i); });

// Each course's looks: its own grasses, sand and water, and how thick the woods grow around it
const PALETTES = {
  harbor: { forest: 1, aspen: 0.25 },
  meadow: { fair: '#86b453', fair2: '#97c262', green: '#93c766', green2: '#9ecf70', rough: '#6a9444', forest: 0.75, aspen: 0.45 },
  practice: { forest: 0.8, aspen: 0.4 },
  pinecrest: { native: '#7e7c52', rough: '#52703a', cut: '#648544', fair: '#7aa24d', fair2: '#8db45c', fringe: '#7fab55', green: '#8fbd62', green2: '#99c46a',
    sand: '#ddd0ac', sandLip: '#a8916a', water: '#47707e', waterMid: '#55869a', bank: '#566637', tee: '#86ad58',
    ntufts: ['#a49a6c', '#8f8a5e', '#5f6b3d', '#6e7448'], rtufts: ['#47622f', '#6f8c4a', '#506b34', '#7d8f52'], forest: 1.35, aspen: 0.12 },
  saltmarsh: { native: '#b7a777', rough: '#71874a', cut: '#83984f', fair: '#95aa5c', fair2: '#a7ba6c', fringe: '#93b05e', green: '#9dc068', green2: '#a7c873',
    sand: '#ecdcb3', sandLip: '#c4a877', water: '#557d8a', waterMid: '#6390a0', bank: '#7a7a4c', tee: '#9db462',
    ntufts: ['#d6c592', '#c4b27c', '#9a915d', '#a9a16c'], rtufts: ['#62783f', '#8a9c58', '#6c8044', '#9aa463'], forest: 0.3, aspen: 0.05 },
};

/* ---------- one course, one piece of land ----------
   Every course is routed like a real one: its holes laid out side by side on one map, each hole in its own
   frame (tee at 0,0, playing up the page) placed by [x, y, turn]. From any hole you see the others, and you
   can play from another hole's fairway: it's only out of bounds past the last hole, in the woods. */
const CLUB_GAP = 48;
const LAYOUTS = {
  harbor: loopLayout(HOLES),
  meadow: loopLayout(MEADOW),
  practice: [[0, 0, 0]],
  pinecrest: loopLayout(PINECREST),
  saltmarsh: loopLayout(SALTMARSH),
};
/* Routed like a real course: a clubhouse in the middle and each nine a loop that leaves it and comes home.
   The front nine heads east along a low lane (holes 1-5) and comes back west along the lane above (6-9),
   finishing beside the clubhouse; the back nine does the same to the west (10-14 out, 15-18 home). So the
   1st and 10th tees sit at the clubhouse, the 9th and 18th greens finish there, and every hole borders the
   ones that run beside it. CLUB_GAP keeps the clubhouse lawn clear between the two nines. */
function loopLayout(H) {
  const out = new Array(H.length);
  // playing east (turn -90°) a hole's local (x, y) lands at (Px + y, Py - x); playing west (turn 90°) at (Px - y, Py + x)
  const laneH = hs => Math.max(...hs.map(h => h.bounds.x1 - h.bounds.x0));
  const nine = (idx, side) => {
    const outIdx = idx.slice(0, Math.min(idx.length, 5)), retIdx = idx.slice(outIdx.length);
    const east = side > 0, low = laneH(outIdx.map(i => H[i])) + 6;
    let at = side * CLUB_GAP;                      // the near end of the lane: the clubhouse
    outIdx.forEach(i => {
      const b = H[i].bounds;
      if (east) { const Px = at - b.y0; out[i] = [Px, b.x1, -Math.PI / 2]; at = Px + b.y1; }
      else { const Px = at + b.y0; out[i] = [Px, -b.x0, Math.PI / 2]; at = Px - b.y1; }
    });
    // home along the lane above, laid out back from the last green, which finishes beside the clubhouse
    // 0.25: the way home is usually shorter than the way out, which left the first hole home starting far
    // back from the last green out; the spare length now goes in short walks between the holes home, so the
    // first tee home sits right by the turn and the last green still finishes at the clubhouse
    const outLen = Math.abs(at - side * CLUB_GAP), retLen = retIdx.reduce((s, i) => s + H[i].bounds.y1 - H[i].bounds.y0, 0);
    const walk = retIdx.length > 1 ? Math.max(0, outLen - retLen) / (retIdx.length - 1) : 0;
    let end = side * CLUB_GAP;
    retIdx.slice().reverse().forEach((i, k) => {
      const b = H[i].bounds; if (k) end += (east ? 1 : -1) * walk;
      if (east) { const Px = end + b.y1; out[i] = [Px, low - b.x0, Math.PI / 2]; end = Px - b.y0; }      // plays west: its green end is the west end
      else { const Px = end - b.y1; out[i] = [Px, low + b.x1, -Math.PI / 2]; end = Px + b.y0; }        // plays east: its green end is the east end
    });
  };
  const idx = H.map((h, i) => i);
  nine(idx.slice(0, 9), 1);
  if (H.length > 9) nine(idx.slice(9, 18), -1);
  return out;
}
/* holes side by side in columns, each playing the other way from the last (up the page, then back down);
   the front nine out to the right, the back nine home along a second row above it, right to left */
function rowsLayout(H, per) {
  const out = [];
  let base = -25, cur = H[0].bounds.x0, top = base;
  H.forEach((h, i) => {
    const b = h.bounds, k = i % per, row = Math.floor(i / per), up = k % 2 === 0;
    if (k === 0 && row > 0) base = top;
    const rtl = row % 2 === 1;
    let x;
    if (!rtl) { x = up ? cur - b.x0 : cur + b.x1; cur = up ? x + b.x1 : x - b.x0; }
    else { x = up ? cur - b.x1 : cur + b.x0; cur = up ? x + b.x0 : x - b.x1; }
    const y = up ? base + 25 : base + b.y1;
    out.push([x, y, up ? 0 : Math.PI]);
    top = Math.max(top, up ? y + b.y1 : y + 25);
  });
  return out;
}
const xf = (P, p) => { const c = Math.cos(P.r), s = Math.sin(P.r); return { x: p.x * c - p.y * s + P.x, y: p.x * s + p.y * c + P.y }; };
const xfInv = (P, p) => { const c = Math.cos(P.r), s = Math.sin(P.r), dx = p.x - P.x, dy = p.y - P.y; return { x: dx * c + dy * s, y: -dx * s + dy * c }; };
const xfE = (P, e) => Object.assign({}, e, xf(P, e), { rot: (e.rot || 0) + P.r });
const xfInvE = (P, e) => Object.assign({}, e, xfInv(P, e), { rot: (e.rot || 0) - P.r });

// a hole's cart path, in its own frame: off the tee to the right, up the right edge of the fairway
// (clear of its bunkers and water by a few yards), and round to the right side of the green
// 0.21: built as one smooth line, not point by point: a line a set distance off the fairway's edge, and where
// water or sand is in the way the whole stretch eases out round it together (never a single point jumping
// out and back). It tries the right side and the left, and takes whichever needs the smaller detour.
function cartPath(h) {
  if (h._cart) return h._cart;
  if (h.cart) return (h._cart = h.cart.map(q => ({ x: q.x, y: q.y })));                // (a hand-drawn hole's own)
  const G = h.green, F = (h.ownFair || h.fair).slice().sort((a, b) => a.y - b.y);
  const nodes = [{ y: h.tee.y + 3, x: h.tee.x, w: 16 }].concat(F.map(e => ({ y: e.y, x: e.x, w: Math.max(e.rx, e.ry) * 0.9 + 12 })), [{ y: G.y + 2, x: G.x, w: G.rx + 12 }])
    .sort((a, b) => a.y - b.y);
  const at = y => { let k = 0; while (k < nodes.length - 2 && nodes[k + 1].y < y) k++; const a = nodes[k], b = nodes[k + 1], t = clamp((y - a.y) / ((b.y - a.y) || 1), 0, 1); return { x: lerp(a.x, b.x, t), w: lerp(a.w, b.w, t) }; };
  const ys = []; for (let y = nodes[0].y; y < G.y + 2; y += 5) ys.push(y); ys.push(G.y + 2);
  const bad = h.water.concat(h.bunkers), B = h.bounds;
  const side = s => {
    const base = ys.map(y => { const q = at(y); return q.x + s * q.w; });
    const raw = ys.map((y, i) => { let d = 0; while (d < 70 && bad.some(e => inEll(e, base[i] + s * d, y, 5))) d += 1; return d; });
    const n = raw.length, dil = raw.map((_, i) => Math.max(...raw.slice(Math.max(0, i - 4), i + 5)));
    let sm = dil;
    for (let pass = 0; pass < 3; pass++) sm = sm.map((_, i) => { const w = sm.slice(Math.max(0, i - 2), Math.min(n, i + 3)); return w.reduce((a, b) => a + b, 0) / w.length; });
    sm = sm.map((v, i) => Math.max(v, raw[i]));
    const pts = ys.map((y, i) => ({ x: base[i] + s * sm[i], y }));
    let cost = sm.reduce((a, b) => a + b, 0) + (s < 0 ? 15 : 0);                      // (the right side, all else equal)
    pts.forEach(q => { if (B && (q.x < B.x0 + 3 || q.x > B.x1 - 3)) cost += 40; if (bad.some(e => inEll(e, q.x, q.y, 3))) cost += 400; });
    return { pts, cost };
  };
  const r = side(1), l = side(-1), best = l.cost < r.cost ? l : r;
  // thin it to a point every ~10 yards; the world pass adds its own points back in between
  const out = best.pts.filter((q, i) => i % 2 === 0 || i === best.pts.length - 1);
  return (h._cart = out);
}
// the cut rough: a soft, wandering band around the fairway, tee and green, wider in places, never a box
function roughOf(h, seed) {
  const out = [], wave = (x, y) => Math.sin(x * 0.061 + seed) * Math.sin(y * 0.047 + seed * 1.7) + 0.5 * Math.sin(y * 0.13 + x * 0.02 + seed * 3.1);
  const add = (x, y, r) => { const g = Math.max(6, r + 7 * wave(x, y)); out.push({ x, y, rx: g, ry: g }); };
  h.fair.forEach((e, i) => { if (i % 2 === 0) add(e.x, e.y, Math.max(e.rx, e.ry) + 15); });
  // from the tee out to where the fairway starts (or the green, on a par 3)
  const first = h.fair[0] || h.green, L = Math.hypot(first.x - h.tee.x, first.y - h.tee.y);
  for (let t = 0; t <= L; t += 7) add(lerp(h.tee.x, first.x, t / L), lerp(h.tee.y, first.y, t / L), 13);
  add(h.tee.x, h.tee.y, 16);
  // 0.18: and from the end of the fairway on to the green, so the approach is never bare native grass
  const lastF = h.fair.length ? h.fair.reduce((a, e) => e.y > a.y ? e : a, h.fair[0]) : null;
  if (lastF) { const D = Math.hypot(h.green.x - lastF.x, h.green.y - lastF.y); for (let t = 0; t <= D; t += 6) add(lerp(lastF.x, h.green.x, t / D), lerp(lastF.y, h.green.y, t / D), 20); }
  for (let a = 0; a < 6.28; a += 0.6) add(h.green.x + Math.cos(a) * h.green.rx * 0.8, h.green.y + Math.sin(a) * h.green.ry * 0.8, 17);
  h.bunkers.forEach(e => add(e.x, e.y, Math.max(e.rx, e.ry) + 6));
  return out;
}
function routeCourse(c) {
  const H = c.holes, P = LAYOUTS[c.key].map(([x, y, r]) => ({ x, y, r })), pal = Object.assign({}, TURF, PALETTES[c.key]);
  const W = { name: c.name, isWorld: true, pal, groups: [], fair: [], water: [], bunkers: [], trees: [], rough: [], zones: [] };
  // 0.20: a creek runs on off through the woods, but stops short of any neighbouring hole
  H.forEach((h, i) => { h.water = h.water.filter(e => { if (!e.creek) return true; const w = xf(P[i], e);
    return !H.some((h2, j) => { if (j === i) return false; const q = xfInv(P[j], w), B = h2.bounds; return q.x > B.x0 - 8 && q.x < B.x1 + 8 && q.y > B.y0 - 8 && q.y < B.y1 + 8; }); }); });
  H.forEach((h, i) => {
    const p = P[i];
    W.groups.push({ hole: i, fair: h.fair.map(e => xfE(p, e)), green: xfE(p, h.green), pin: xf(p, h.pin), tee: xf(p, h.tee), tees: (h.tees || []).map(t => Object.assign(xf(p, t), { set: t.set })) });
    W.fair.push(...h.fair.map(e => xfE(p, e)));
    W.water.push(...h.water.map(e => Object.assign(xfE(p, e), { hole: i })));
    W.bunkers.push(...h.bunkers.map(e => xfE(p, e)));
    W.trees.push(...h.trees.map(t => Object.assign({}, t, xf(p, t), { hole: i })));
    W.rough.push(...roughOf(h, 3 + i * 5 + c.key.length).map(e => xfE(p, e)));
    W.zones.push(rectPts(h.bounds).map(q => xf(p, q)));
  });
  // 0.25: streams that belong to the land rather than one hole: on Willow Brook one links the long creek's pond
  // (left of the 7th) to the Duck Pond on the 2nd, and the 7th's creek runs on north out of sight
  W.extra = [];
  if (c.key === 'meadow') {
    const g2 = W.water.filter((e, k) => !e.creek && e.hole === 1), g7 = W.water.filter(e => !e.creek && e.hole === 6);
    const A = g7.reduce((m, e) => e.x < m.x ? e : m, g7[0] || { x: 1019, y: 211 }), B = g2.reduce((m, e) => e.y > m.y ? e : m, g2[0] || { x: 646, y: 138 });
    if (g7.length && g2.length) {
      const pts = []; const y0 = 208;
      for (let x = A.x - A.rx * 0.6, k = 0; x > B.x + 30; x -= 12, k++) pts.push([x, y0 + 5 * Math.sin(k * 0.7) + 3 * Math.sin(k * 0.23), 3.5]);
      pts.push([B.x + 22, (y0 + B.y) / 2 + 12, 3.5], [B.x + 8, B.y + B.ry * 0.5, 3.5]);
      W.extra.push(...ribbon(pts, 1.2, 0.015).map(e => Object.assign(e, { creek: true })));
    }
    // the 7th's creek: on north from where it ends, winding away into the woods
    const ck = W.water.filter(e => e.creek && e.hole === 6).sort((a, b) => b.y - a.y)[0];
    if (ck) { const pts = []; for (let k = 0, x = ck.x, y = ck.y; k < 60; k++) { pts.push([x, y, 3.5]); y += 12; x += 7 * Math.sin(k * 0.5) + 2; }
      W.extra.push(...ribbon(pts, 1.2, 0.015).map(e => Object.assign(e, { creek: true }))); }
    W.water.push(...W.extra);
  }
  // the clubhouse lawn between the nines (routed courses): kept clear, with the building and a row of carts
  const looped = c.key !== 'practice';
  if (looped) {
    const top = Math.max(...W.groups.map(g => Math.max(g.tee.y, g.pin.y)));
    W.club = { x0: -CLUB_GAP + 4, x1: CLUB_GAP - 4, y0: -10, y1: top + 20, house: { x: 0, y: top * 0.5 + 8, a: 0 } };
    W.zones.push(rectPts({ x0: W.club.x0, x1: W.club.x1, y0: W.club.y0, y1: W.club.y1 }));
    for (let x = W.club.x0 + 6; x < W.club.x1; x += 10) for (let y = W.club.y0 + 6; y < W.club.y1; y += 10) W.rough.push({ x, y, rx: 8, ry: 8 });     // a mown lawn
  }
  const xs = W.zones.flat().map(q => q.x), ys = W.zones.flat().map(q => q.y);
  W.bounds = { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) };
  // cart paths: up the right side of every hole from tee to green, then on to the next tee
  W.paths = []; W.carts = [];
  const CR = rng(c.key.length * 31 + 5);
  H.forEach((h, i) => {
    const p = P[i], loc = cartPath(h), pts = loc.map(q => xf(p, q));
    const next = H[i + 1] ? xf(P[i + 1], cartPath(H[i + 1])[0]) : null;
    // 0.24: every path runs on to the next tee, however far: none ends in the grass or starts from nowhere
    if (next) pts.push(next);
    W.paths.push(pts);
    // a cart or two parked by the tee and beside the green, facing along the path
    const park = (q0, q1, off) => { const a = Math.atan2(q1.x - q0.x, q1.y - q0.y); W.carts.push({ x: q0.x + Math.cos(a) * off, y: q0.y - Math.sin(a) * off, a, col: CR() < 0.5 ? 0 : 1 }); };
    if (CR() < 0.8) park(pts[0], pts[1], 4);
    const g = loc.length - 1, q0 = xf(p, loc[g - 1]), q1 = xf(p, loc[g]);
    park(q1, { x: q1.x + (q1.x - q0.x), y: q1.y + (q1.y - q0.y) }, 4);
  });
  // 0.19: a path never runs into a pond: put a point every few yards along it and push any that are in the
  // water (with a margin) straight out to the bank; a creek it simply crosses, on a bridge
  // 0.22: and never over a green or a tee box (any hole's): those are kept clear the same way, with room to spare
  const ponds = W.water.filter(e => !e.creek).map(e => Object.assign({}, e, { pad: 6 }))
    .concat(W.groups.map(g => Object.assign({}, g.green, { pad: 6 })))
    .concat(W.groups.flatMap(g => (g.tees && g.tees.length ? g.tees : [g.tee]).map(t => ({ x: t.x, y: t.y, rx: 6, ry: 6, pad: 5 }))))
    .concat(W.bunkers.map(e => Object.assign({}, e, { pad: 4 })));          // 0.25: and never through a bunker
  const inOb = (e, x, y, extra = 0) => inEll(e, x, y, e.pad + extra);
  W.paths = W.paths.map(L => { const out = [L[0]];
    for (let k = 1; k < L.length; k++) { const a = L[k - 1], b = L[k], n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 6)); for (let j = 1; j <= n; j++) out.push({ x: lerp(a.x, b.x, j / n), y: lerp(a.y, b.y, j / n) }); }
    // 0.20: round a pond in one smooth bend: every point of a run through the water goes out the same side
    // (the near side, away from the pond's middle), square to the path, then the bend is eased in and out
    for (let pass = 0; pass < 3; pass++) for (let i = 1; i < out.length - 1; i++) {
      const e = ponds.find(e => inOb(e, out[i].x, out[i].y)); if (!e) continue;
      let j = i; while (j + 1 < out.length - 1 && inOb(e, out[j + 1].x, out[j + 1].y)) j++;
      const A = out[i - 1], B = out[j + 1], ux = B.x - A.x, uy = B.y - A.y, L = Math.hypot(ux, uy) || 1;
      let nx = -uy / L, ny = ux / L; if ((e.x - A.x) * nx + (e.y - A.y) * ny > 0) { nx = -nx; ny = -ny; }
      for (let k = i; k <= j; k++) for (let t = 0; t < 80 && inOb(e, out[k].x, out[k].y); t++) { out[k].x += nx * 1.2; out[k].y += ny * 1.2; }
      i = j;
    }
    for (let s = 0; s < 4; s++) for (let i = 1; i < out.length - 1; i++) {        // ease it: no kinks, no hitches
      const q = { x: (out[i - 1].x + out[i].x * 2 + out[i + 1].x) / 4, y: (out[i - 1].y + out[i].y * 2 + out[i + 1].y) / 4 };
      if (!ponds.some(e => inOb(e, q.x, q.y, -1))) out[i] = q;
    }
    return out; });
  if (c.key === 'practice') {        // 0.17: the practice green's path runs along behind the chipping area, with carts parked off it
    W.paths = [[{ x: -48, y: -16 }, { x: -22, y: -19 }, { x: 22, y: -19 }, { x: 48, y: -16 }]]; W.carts = [];
    for (let k = 0; k < 3; k++) W.carts.push({ x: -30 + k * 6, y: -23, a: Math.PI / 2, col: k % 2 });
  }
  if (W.club) {
    const hs = W.club.house;
    W.paths.push([{ x: -CLUB_GAP + 6, y: 4 }, { x: hs.x - 20, y: 4 }, { x: hs.x - 20, y: hs.y - 14 }, { x: hs.x + 20, y: hs.y - 14 }, { x: hs.x + 20, y: 4 }, { x: CLUB_GAP - 6, y: 4 }]);
    for (let k = 0; k < 5; k++) W.carts.push({ x: hs.x - 14 + k * 7, y: hs.y - 20, a: 0, col: k % 2 });
  }
  // the woods: everywhere off the course, thick in places, thinning right at the boundary, and kept clear
  // behind every tee so they never stand between you and the ball
  const R = rng(c.key.length * 104729 + 7), b = W.bounds, M = 60;
  W.forest = [];
  // (each hole's turn worked out once: these run for every tree)
  const HT = H.map((h, i) => ({ B: h.bounds, x: P[i].x, y: P[i].y, c: Math.cos(P[i].r), s: Math.sin(P[i].r) }));
  const away = (x, y) => { let m = Infinity; for (const t of HT) { const dx = x - t.x, dy = y - t.y, u = dx * t.c + dy * t.s, v = -dx * t.s + dy * t.c, B = t.B, o = Math.max(B.x0 - u, u - B.x1, B.y0 - v, v - B.y1); if (o < m) m = o; } return m; };
  const behindTee = (x, y) => { for (const t of HT) { const dx = x - t.x, dy = y - t.y, u = dx * t.c + dy * t.s, v = -dx * t.s + dy * t.c; if (v < 12 && v > -110 && Math.abs(u) < 75) return true; } return false; };
  // the water sorted into 60-yard squares, so a tree only checks what's near it
  const wetCells = new Map(), wk = (i, j) => i * 100003 + j;
  W.water.forEach(e => { const f = Math.max(e.rx, e.ry) * 1.8 + 14; for (let i = Math.floor((e.x - f) / 60); i <= Math.floor((e.x + f) / 60); i++) for (let j = Math.floor((e.y - f) / 60); j <= Math.floor((e.y + f) / 60); j++) { const k = wk(i, j); let L = wetCells.get(k); if (!L) wetCells.set(k, L = []); L.push(e); } });
  const inWater = (x, y, g) => { const L = wetCells.get(wk(Math.floor(x / 60), Math.floor(y / 60))); return !!L && L.some(e => inEll(e, x, y, g)); };
  const n = (b.x1 - b.x0 + 2 * M) * (b.y1 - b.y0 + 2 * M) / 55;
  for (let i = 0; i < n; i++) {
    const x = b.x0 - M + R() * (b.x1 - b.x0 + 2 * M), y = b.y0 - M + R() * (b.y1 - b.y0 + 2 * M);
    const out = away(x, y);
    if (out <= 0 || out > M || behindTee(x, y) || (W.club && x > W.club.x0 - 4 && x < W.club.x1 + 4 && y > W.club.y0 - 6 && y < W.club.y1 + 4)) continue;
    const thick = pal.forest * (0.55 + 0.45 * Math.sin(x / 23 + c.key.length) * Math.sin(y / 31));
    if (R() > thick || (out < 4 && R() < 0.5)) continue;
    const aspen = R() < pal.aspen;
    W.forest.push({ x, y, r: aspen ? 4.5 + R() * 3 : 4 + R() * 3.5, h: aspen ? 15 + R() * 7 : 19 + R() * 12, kind: aspen ? 'aspen' : 'pine', v: Math.floor(R() * 4) });
  }
  // 0.19: Maine granite: boulders through the woods and on the pond banks, one beside each tee; reeds and
  // cattails in the shallows. (Trees never stand in the water.)
  W.forest = W.forest.filter(t => !inWater(t.x, t.y, t.r * 0.6 + 2));
  const RK = rng(c.key.length * 613 + 11); W.rocks = []; W.reeds = [];
  W.forest.forEach(t => { if (RK() < 0.07) W.rocks.push({ x: t.x + (RK() - 0.5) * 8, y: t.y + (RK() - 0.5) * 8, r: 1.4 + RK() * 2.6, v: Math.floor(RK() * 1000) }); });
  // 0.23: granite you can actually see: outcrops of two or three boulders out in the rough, either side of each
  // fairway, where the mowing stops and the woods start
  const nearGreenOrTee = (x, y, pad) => W.groups.some(g => inEll(g.green, x, y, pad) || (g.tees && g.tees.length ? g.tees : [g.tee]).concat([g.tee]).some(t => Math.hypot(x - t.x, y - t.y) < pad + 16));
  W.groups.forEach(g => { const dx = g.pin.x - g.tee.x, dy = g.pin.y - g.tee.y, dl = Math.hypot(dx, dy) || 1, px = dy / dl, py = -dx / dl;
    g.fair.forEach((e, k) => {
    if (k % 7 || RK() > 0.42) return;
    const side = RK() < 0.5 ? -1 : 1, off = Math.max(e.rx, e.ry) + 14 + RK() * 10, x = e.x + side * off * px, y = e.y + side * off * py;
    if (W.water.some(o => inEll(o, x, y, 4)) || W.groups.some(o => o.fair.some(f => inEll(f, x, y, 3))) || nearGreenOrTee(x, y, 10)) return;
    for (let j = 0, n = 2 + Math.floor(RK() * 2); j < n; j++) W.rocks.push({ x: x + (RK() - 0.5) * 7, y: y + (RK() - 0.5) * 5, r: (j ? 1.6 : 2.8) + RK() * 1.8, v: Math.floor(RK() * 1000) });
  }); });
  W.water.filter(e => !e.creek).forEach(e => { if (Math.min(e.rx, e.ry) < 6) return;         // 0.25: pond shores only (not bunkers, greens or tees)
    const c0 = Math.cos(e.rot || 0), s0 = Math.sin(e.rot || 0);
    for (let a = RK() * 0.5; a < 6.28; a += 0.2 + RK() * 0.22) {          // 0.22: a fuller shore
      const k = 1 + (RK() * 0.08), lx = Math.cos(a) * (e.rx * k + 0.6), ly = Math.sin(a) * (e.ry * k + 0.6), q = { x: e.x + lx * c0 - ly * s0, y: e.y + lx * s0 + ly * c0 };
      if (W.water.some(o => o !== e && inEll(o, q.x, q.y, -0.5))) continue;      // not where it joins another lobe
      const r = RK(); if (nearGreenOrTee(q.x, q.y, 9)) continue;     // 0.23: no reeds round a green
      if (r < 0.55) W.reeds.push({ x: q.x, y: q.y, n: 6 + Math.floor(RK() * 9), v: Math.floor(RK() * 1000) }); else if (r < 0.72) W.rocks.push({ x: q.x, y: q.y, r: 0.6 + RK() * 1.6, v: Math.floor(RK() * 1000) });
    } });
  W.groups.forEach((g, i) => { const p = P[i], h = H[i]; W.rocks.push(Object.assign(xf(p, { x: h.tee.x - 13, y: h.tee.y + 1 }), { r: 1.5, v: i * 37 + 5, tee: true })); });
  // 0.24: the ground round every green is kept clear: no boulders or reeds dotted about it
  const clearOfGreens = q => !W.groups.some(g => inEll(g.green, q.x, q.y, 24));
  W.rocks = W.rocks.filter(q => q.tee || clearOfGreens(q)); W.reeds = W.reeds.filter(clearOfGreens);
  // and past the last hole the woods go on, thinning toward the horizon, so the land never just stops
  W.outer = [];
  const R2 = rng(c.key.length * 7919 + 3), OM = 230, nO = (b.x1 - b.x0 + 2 * (M + OM)) * (b.y1 - b.y0 + 2 * (M + OM)) / 170;
  for (let i = 0; i < nO; i++) {
    const x = b.x0 - M - OM + R2() * (b.x1 - b.x0 + 2 * (M + OM)), y = b.y0 - M - OM + R2() * (b.y1 - b.y0 + 2 * (M + OM));
    const out = Math.max(b.x0 - x, x - b.x1, b.y0 - y, y - b.y1);
    if (out < M - 5 || R2() > 1.15 - out / (M + OM) * 0.6) continue;
    const aspen = R2() < pal.aspen;
    W.outer.push({ x, y, r: aspen ? 5 + R2() * 3 : 4.5 + R2() * 4, h: aspen ? 15 + R2() * 7 : 20 + R2() * 13, kind: aspen ? 'aspen' : 'pine', v: Math.floor(R2() * 4) });
  }
  W.outer = W.outer.filter(t => !inWater(t.x, t.y, t.r * 0.6 + 2));     // 0.20: not in a creek either
  // 0.25: on Willow Brook the land north of the 9th is deep, unbroken forest
  // (thickest in the middle and thinning out into the woods round it, with no edge you can see)
  if (c.key === 'meadow') { const R3 = rng(9091), F = { x: 480, y: 600, rx: 380, ry: 240 };
    for (let k = 0; k < 4200; k++) { const a = R3() * 6.283, rr = Math.sqrt(R3()) * 1.45, x = F.x + Math.cos(a) * F.rx * rr + 30 * Math.sin(a * 5), y = F.y + Math.sin(a) * F.ry * rr;
      if (R3() > clamp(1.35 - rr * 0.95, 0, 1)) continue;
      if (away(x, y) < 6 || inWater(x, y, 4)) continue; const aspen = R3() < pal.aspen * 0.6;
      W.outer.push({ x, y, r: aspen ? 5 + R3() * 3 : 4.5 + R3() * 4, h: aspen ? 16 + R3() * 7 : 21 + R3() * 13, kind: aspen ? 'aspen' : 'pine', v: Math.floor(R3() * 4) }); } }
  // 0.25: no tree stands on a cart path: any whose trunk is on or right beside one is taken out
  const cell = new Map(), ck = (x, y) => Math.floor(x / 12) * 100003 + Math.floor(y / 12);
  W.paths.flat().forEach(q => { const k = ck(q.x, q.y); if (!cell.has(k)) cell.set(k, []); cell.get(k).push(q); });
  const onPath = (x, y, r) => { for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) { const L = cell.get(ck(x + dx * 12, y + dy * 12)); if (L && L.some(q => Math.hypot(q.x - x, q.y - y) < r * 0.7 + 3.5)) return true; } return false; };
  W.forest = W.forest.filter(t => !onPath(t.x, t.y, t.r)); W.outer = W.outer.filter(t => !onPath(t.x, t.y, t.r)); W.trees = W.trees.filter(t => !onPath(t.x, t.y, t.r));
  H.forEach((h, i) => { h.trees = h.trees.filter(t => { const w = xf(P[i], t); return !onPath(w.x, w.y, t.r); }); });
  c.world = W;
  // each hole sees the course around it from its own tee: its neighbours within a long drive or two
  // (holes farther off can't be reached, so they're left out to keep every lie check quick)
  const box = W.zones.map(z => ({ x0: Math.min(...z.map(q => q.x)), x1: Math.max(...z.map(q => q.x)), y0: Math.min(...z.map(q => q.y)), y1: Math.max(...z.map(q => q.y)) }));
  const gapTo = (a, x, y) => Math.max(a.x0 - x, x - a.x1, a.y0 - y, y - a.y1, 0);
  const boxGap = (a, b) => Math.max(a.x0 - b.x1, b.x0 - a.x1, a.y0 - b.y1, b.y0 - a.y1, 0);
  const own = H.map(h => ({ water: h.water, bunkers: h.bunkers }));       // each hole's own, before any are merged
  H.forEach((h, i) => {
    const p = P[i], NEAR = 280, nb = H.map((o, j) => j !== i && boxGap(box[i], box[j]) < NEAR);
    const toL = e => xfInvE(p, e), ptL = q => xfInv(p, q), here = (x, y) => gapTo(box[i], x, y) < NEAR + 60;
    const ownTrees = h.trees;
    h._near = { i, box: box[i], nb, NEAR };
    Object.assign(h, {
      place: p, world: W, pal, ownFair: h.fair,
      fair: h.fair.concat(...W.groups.filter((g, j) => nb[j]).map(g => g.fair.map(toL))),
      water: own[i].water.concat(...H.map((o, j) => nb[j] ? own[j].water.map(e => toL(xfE(P[j], e))) : [])).concat((W.extra || []).filter(e => here(e.x, e.y)).map(toL)),
      bunkers: own[i].bunkers.concat(...H.map((o, j) => nb[j] ? own[j].bunkers.map(e => toL(xfE(P[j], e))) : [])),
      trees: ownTrees.concat(W.trees.filter(t => t.hole !== i && nb[t.hole]).map(t => Object.assign({}, t, ptL(t))).filter(t => !(t.y < 8 && t.y > -90 && Math.abs(t.x) < 45))),
      forest: W.forest.filter(t => here(t.x, t.y)).map(t => Object.assign({}, t, ptL(t))),
      rough: W.rough.filter(e => here(e.x, e.y)).map(toL),
      zones: W.zones.filter((z, j) => nb[j] || (j >= H.length && here(z[0].x, z[0].y))).map(z => z.map(ptL)),
      paths: W.paths.filter(L => L.some(q => here(q.x, q.y))).map(L => L.map(ptL)), ownPath: W.paths[i].map(ptL),
      carts: W.carts.filter(q => here(q.x, q.y)).map(q => Object.assign({}, q, ptL(q), { a: q.a - p.r })),
      rocks: W.rocks.filter(q => here(q.x, q.y)).map(q => Object.assign({}, q, ptL(q))), reeds: W.reeds.filter(q => here(q.x, q.y)).map(q => Object.assign({}, q, ptL(q))),
      house: W.club && here(W.club.house.x, W.club.house.y) ? Object.assign({}, ptL(W.club.house), { a: -p.r }) : null,
      groups: [{ hole: i, fair: h.fair, green: h.green, pin: h.pin, tee: h.tee, tees: h.tees }]
        .concat(W.groups.filter((g, j) => nb[j]).map(g => ({ hole: g.hole, fair: g.fair.map(toL), green: toL(g.green), pin: ptL(g.pin), tee: ptL(g.tee), tees: g.tees.map(t => Object.assign(ptL(t), { set: t.set })) }))),
    });
  });
}

const COURSES = {
  // 0.22: `about` is what the course is like (the course list); `club` and `est` go on the scorecard, like a real one
  meadow: { key: 'meadow', name: 'Willow Brook', club: 'Willow Brook Golf Club · Bethel, Maine', est: 1931, about: 'Your home course: ponds, a winding brook and birch woods', holes: MEADOW, wind: 0.55 },
  harbor: { key: 'harbor', name: 'Harbor Links', club: 'Harbor Links · Camden, Maine', est: 1912, about: 'Lakes, creeks and spruce along the harbor', holes: HOLES, wind: 1 },
  pinecrest: { key: 'pinecrest', name: 'Pinecrest Ridge', club: 'Pinecrest Ridge Golf Club · Rangeley, Maine', est: 1954, about: 'Tight, tree-lined holes and a mountain creek', holes: PINECREST, wind: 0.7 },
  saltmarsh: { key: 'saltmarsh', name: 'Saltmarsh Dunes', club: 'Saltmarsh Dunes · Wells, Maine', est: 1898, about: 'Open links: pot bunkers, marsh and wind', holes: SALTMARSH, wind: 1.45 },
};
COURSES.practice = { key: 'practice', name: 'Practice Green', about: '', holes: [PRACTICE_GREEN], wind: 0, hidden: true };
// 0.28: a course is laid out the first time it's played, not all of them before the game can open
function readyCourse(c) { if (c && !c.world) routeCourse(c); return c; }
const PLAY_COURSES = () => Object.values(COURSES).filter(c => !c.hidden);
const coursePar = c => c.holes.reduce((a, h) => a + h.par, 0);
