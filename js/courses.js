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
  const L = easy ? Math.round(par === 3 ? rr(115, 150) : par === 4 ? rr(290, 350) : rr(430, 480)) : Math.round(theme === 'drivable' ? rr(285, 310) : theme === 'chute' ? rr(415, 450) : par === 3 ? (theme === 'bunkerRing' ? rr(195, 220) : theme === 'peninsula' ? rr(125, 150) : rr(150, 180))
    : par === 4 ? rr(340, 425) : theme === 'lakeCorner' ? rr(510, 560) : rr(475, 530));
  const sd = side();
  // the centre line: a dogleg, an S, or near straight
  const wideH = theme === 'wide';                       // the lesson's first hole: a fairway you can't miss
  let bend = wideH ? rr(-6, 6) : easy ? (par === 3 ? rr(-6, 6) : rr(-30, 30)) : par === 3 ? rr(-10, 10) : theme === 'chute' || theme === 'lake' ? rr(-8, 8) : sd * rr(theme === 'lakeCorner' ? 90 : 25, theme === 'lakeCorner' ? 130 : par === 4 ? 80 : 110);
  const bendAt = rr(0.42, 0.62), wig = theme === 'doubleDogleg' ? sd * 38 : rr(-8, 8);
  const cx = t => { const k = clamp((t - bendAt) / (1 - bendAt), 0, 1); return bend * k * k * (3 - 2 * k) + wig * Math.sin(t * Math.PI * (theme === 'doubleDogleg' ? 2 : 1)); };
  if (theme === 'doubleDogleg') bend = -sd * rr(20, 40);
  const at = y => cx(y / L), pin = { x: Math.round(cx(1)), y: L };
  const dir = Math.atan2(cx(1) - cx(0.9), 0.1 * L);
  const big = theme === 'drivable' || theme === 'bunkerRing';
  const green = { x: pin.x, y: L + 2, rx: ri(big || easy ? 17 : 13, big || easy ? 21 : 17), ry: ri(easy ? 13 : 9, easy ? 16 : 13), rot: +(dir + rr(-0.5, 0.5)).toFixed(2) };
  const ribbons = [], creeks = [], water = [], bunkers = [], groves = [];
  const width = wideH ? 42 : easy ? rr(26, 32) : theme === 'chute' ? rr(10, 12) : theme === 'split' ? rr(9, 11) : rr(13, 21);
  const pond = (x, y, rx, ry, rot = rr(-0.3, 0.3)) => water.push({ x: Math.round(x), y: Math.round(y), rx: Math.round(rx), ry: Math.round(ry), rot: +rot.toFixed(2) });
  const sand = (x, y, rx, ry, rot = rr(-0.6, 0.6)) => bunkers.push({ x: Math.round(x), y: Math.round(y), rx: Math.round(rx), ry: Math.round(ry), rot: +rot.toFixed(2) });
  if (par === 3) ribbons.push([[Math.round(at(L - 40)), L - 40, 7], [Math.round(at(L - 28)), L - 28, 9]]);
  else {
    const start = Math.round(theme === 'drivable' ? 70 : rr(110, 150)), end = L - 26;
    const gap = theme === 'creek' ? Math.round(rr(0.52, 0.62) * L) : -1;
    let cur = [];
    for (let y = start; y <= end; y += 36) {
      if (gap > 0 && y > gap - 22 && y < gap + 26) { if (cur.length) ribbons.push(cur); cur = []; continue; }
      const near = clamp((end - y) / 80, 0, 1), pinch = theme === 'chute' || wideH ? 1 : 0.8 + 0.35 * Math.sin(y / 70 + seed);
      const w = Math.round(lerp(9, width * pinch, near));
      if (theme === 'split' && y > 140 && y < L - 90) { ribbons.push([[Math.round(at(y) - 17), y, w * 0.75], [Math.round(at(y + 36) - 17), y + 36, w * 0.75]]); cur.push([Math.round(at(y) + 17), y, w * 0.75]); continue; }
      cur.push([Math.round(at(y)), y, w]);
    }
    cur.push([Math.round(at(end)), end, 9]);
    ribbons.push(cur);
    if (gap > 0) { const xs = ribbons.flat().map(p => p[0]), lo = Math.min(0, ...xs) - 58, hi = Math.max(0, ...xs) + 58, pts = [];
      for (let x = lo; x <= hi + 1; x += (hi - lo) / 8) pts.push([Math.round(x), Math.round(gap + 5 * Math.sin(x / 40 + seed)), 4]);
      creeks.push(pts); }
  }
  // each hole's own idea
  const fx = y => at(y);
  switch (theme) {
    case 'lake': { const y0 = L * 0.3, y1 = L * 0.85; pond(fx((y0 + y1) / 2) - sd * (width + 30), (y0 + y1) / 2, rr(14, 20), (y1 - y0) / 2, rr(-0.1, 0.1)); break; }
    case 'chute': groves.push({ x: Math.round(fx(L * 0.5) - 28), y: Math.round(L * 0.5), rx: 8, ry: L * 0.38, n: 16 }, { x: Math.round(fx(L * 0.5) + 28), y: Math.round(L * 0.5), rx: 8, ry: L * 0.38, n: 16 }); break;
    case 'frontPond': pond(fx(L * 0.6), L * 0.62, rr(30, 40), rr(14, 19)); break;
    case 'waste': for (let y = 150; y < L - 60; y += 46) sand(fx(y) + sd * (width + rr(10, 16)), y, rr(10, 15), rr(18, 26), rr(-0.3, 0.3)); break;
    case 'crossBunkers': { const y = ri(235, 260); for (let k = -1; k <= 1; k++) sand(fx(y) + k * 15, y + rr(-4, 4), rr(5, 7), rr(3, 4), rr(-0.2, 0.2)); break; }
    case 'treeIsland': groves.push({ x: Math.round(fx(L * 0.58)), y: Math.round(L * 0.58), rx: 5, ry: 9, n: 4 }); break;
    case 'peninsula': pond(pin.x - sd * 14, L - 8, rr(26, 32), rr(16, 20), rr(-0.3, 0.3)); pond(fx(L * 0.45), L * 0.45, rr(22, 28), rr(10, 14)); break;
    case 'lakeCorner': pond(fx(L * 0.42) + Math.sign(bend) * (width + 45), L * 0.5, rr(26, 34), rr(55, 75), rr(-0.2, 0.2)); break;
    case 'drivable': for (let k = 0; k < 4; k++) { const a = -1.4 + k * 0.9 + rr(-0.2, 0.2); sand(green.x + Math.sin(a) * 26, green.y - Math.cos(a) * 20 - 6, rr(4, 7), rr(3, 5), a); } break;
    case 'diagonalCreek': { const pts = [], y0 = L - 70; for (let k = 0; k <= 8; k++) { const t = k / 8, x = lerp(-90, 90, t) + fx(y0); pts.push([Math.round(x), Math.round(y0 - 50 + 100 * t * (sd > 0 ? 1 : -1) * 0.5 + 25), 4]); } creeks.push(pts); break; }
    case 'bunkerRing': for (let k = 0; k < 6; k++) { const a = k * 1.05 + rr(-0.2, 0.2); if (Math.cos(a) < -0.7) continue; sand(green.x + Math.sin(a) * (green.rx + 7), green.y + Math.cos(a) * (green.ry + 6), rr(3.5, 6), rr(3, 4), a); } break;
    case 'split': sand(fx(L * 0.5), L * 0.5, 6, 30, 0); break;
    case 'greenPond': pond(pin.x - sd * 22, L - 18, rr(18, 24), rr(14, 18)); break;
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
  const bounds = { x0: lo - ri(58, 76) - (wideH ? 50 : easy ? 22 : 0), x1: hi + ri(58, 76) + (wideH ? 50 : easy ? 22 : 0), y0: -25, y1: L + 40 };
  if (theme !== 'chute') for (let y = 70; y < L - 20; y += rr(90, 140)) for (const s2 of [-1, 1]) if (R() < 0.75) {
    const cyy = Math.min(y + rr(0, 40), L - 30), gx = fx(cyy) + s2 * (wideH ? rr(92, 108) : easy ? rr(62, 78) : rr(38, 52));
    if (water.some(e => Math.abs(e.x - gx) < e.rx + 10 && Math.abs(e.y - cyy) < e.ry + 10)) continue;
    groves.push({ x: Math.round(gx), y: Math.round(cyy), rx: ri(8, 14), ry: ri(25, 60), n: ri(4, 10) });
  }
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
  water: [{ x: -150, y: 262, rx: 30, ry: 10, rot: 0.05 }, { x: -183, y: 292, rx: 11, ry: 26, rot: 0.1 },
    { x: -152, y: 322, rx: 30, ry: 10, rot: -0.1 }],
  creeks: [],
  groves: [{ x: -70, y: 165, rx: 42, ry: 62, n: 24 }, { x: -125, y: 215, rx: 24, ry: 22, n: 8 }, { x: 52, y: 140, rx: 10, ry: 75, n: 9 },
    { x: 18, y: 325, rx: 42, ry: 9, n: 9 }, { x: -96, y: 312, rx: 16, ry: 8, n: 4 }, { x: -40, y: 60, rx: 14, ry: 35, n: 5 }],
  slope: { sx: 0.012, sy: -0.01, bumps: [{ x: -146, y: 295, a: 0.2, s: 4 }] } };
HARBOR_MORE.forEach(([name, par, theme], k) => { const i = 3 + k, h = theme === 'cape' ? CAPE_CORNER : genHole(name, par, i, theme); h.fair = []; buildHole(h, i); HOLES.push(h); });

/* ---------- Willow Brook, the home course ----------
   Nine friendly holes to learn on: short, wide fairways, big flat greens, one bunker by each green at most
   and only a little water. Harbor Links is the step up, bought in the Pro Shop. */
const MEADOW_HOLES = [['First Tee', 4, 'wide'], ['Duck Pond', 3, 'frontPond'], ['Willow Walk', 5, 'open'], ['Lily Pad', 3, 'open'], ['Meadow Run', 4, 'lake'],
  ['Picnic Grove', 4, 'treeIsland'], ['Long Meadow', 5, 'open'], ['Sunny Slope', 3, 'open'], ['Last Call', 4, 'open']];
const MEADOW = MEADOW_HOLES.map(([name, par, theme], i) => { const h = genHole(name, par, 140 + i * 3, theme, true); h.fair = []; buildHole(h, 40 + i); return h; });
/* The practice green from the lesson: one big, gentle green with a short apron to chip from. */
const PRACTICE_GREEN = { name: 'Practice Green', par: 2, tee: { x: 0, y: 0 }, pin: { x: 3, y: 30 },
  bounds: { x0: -45, x1: 45, y0: -25, y1: 60 }, ribbons: [[[0, 2, 9], [1, 12, 11]]],
  green: { x: 2, y: 30, rx: 19, ry: 13, rot: 0.1 }, bunkers: [{ x: -24, y: 36, rx: 5, ry: 4, rot: 0.4 }], water: [], creeks: [],
  groves: [{ x: 2, y: 56, rx: 30, ry: 4, n: 5 }, { x: -38, y: 20, rx: 5, ry: 20, n: 3 }, { x: 40, y: 22, rx: 5, ry: 20, n: 3 }],
  slope: { sx: 0.006, sy: -0.006, bumps: [{ x: 5, y: 32, a: 0.05, s: 5 }] } };
PRACTICE_GREEN.fair = []; buildHole(PRACTICE_GREEN, 77);

PINECREST.forEach((h, i) => { h.fair = []; buildHole(h, 10 + i); });
SALTMARSH.forEach((h, i) => { h.fair = []; buildHole(h, 20 + i); });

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
  pinecrest: [[0, 0, 0], [114, 330, Math.PI], [238, 0, 0]],
  saltmarsh: [[0, 0, 0], [125, 440, -Math.PI / 2], [240, 353, Math.PI]],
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
    let end = side * CLUB_GAP;
    retIdx.slice().reverse().forEach(i => {
      const b = H[i].bounds;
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
function cartPath(h) {
  const pts = [{ x: h.tee.x + 9, y: h.tee.y + 3 }], F = (h.ownFair || h.fair).filter((e, i) => i % 2 === 0).sort((a, b) => a.y - b.y);
  F.forEach(e => pts.push({ x: e.x + Math.max(e.rx, e.ry) * 0.9 + 12, y: e.y }));
  const G = h.green;
  pts.push({ x: G.x + G.rx + 11, y: G.y - G.ry - 4 }, { x: G.x + G.rx + 12, y: G.y + 2 });
  // keep it out of the hole's own water and sand
  pts.forEach(q => { for (let k = 0; k < 6; k++) { const hit = h.water.concat(h.bunkers).find(e => Math.hypot((q.x - e.x) / (e.rx + 4), (q.y - e.y) / (e.ry + 4)) < 1); if (!hit) break; q.x += 6; } });
  return pts;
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
  for (let a = 0; a < 6.28; a += 0.6) add(h.green.x + Math.cos(a) * h.green.rx * 0.8, h.green.y + Math.sin(a) * h.green.ry * 0.8, 17);
  h.bunkers.forEach(e => add(e.x, e.y, Math.max(e.rx, e.ry) + 6));
  return out;
}
function routeCourse(c) {
  const H = c.holes, P = LAYOUTS[c.key].map(([x, y, r]) => ({ x, y, r })), pal = Object.assign({}, TURF, PALETTES[c.key]);
  const W = { name: c.name, isWorld: true, pal, groups: [], fair: [], water: [], bunkers: [], trees: [], rough: [], zones: [] };
  H.forEach((h, i) => {
    const p = P[i];
    W.groups.push({ hole: i, fair: h.fair.map(e => xfE(p, e)), green: xfE(p, h.green), pin: xf(p, h.pin), tee: xf(p, h.tee) });
    W.fair.push(...h.fair.map(e => xfE(p, e)));
    W.water.push(...h.water.map(e => xfE(p, e)));
    W.bunkers.push(...h.bunkers.map(e => xfE(p, e)));
    W.trees.push(...h.trees.map(t => Object.assign({}, t, xf(p, t), { hole: i })));
    W.rough.push(...roughOf(h, 3 + i * 5 + c.key.length).map(e => xfE(p, e)));
    W.zones.push(rectPts(h.bounds).map(q => xf(p, q)));
  });
  // the clubhouse lawn between the nines (routed courses): kept clear, with the building and a row of carts
  const looped = c.key === 'harbor' || c.key === 'meadow';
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
    if (next && Math.hypot(next.x - pts[pts.length - 1].x, next.y - pts[pts.length - 1].y) < 160) pts.push(next);
    W.paths.push(pts);
    // a cart or two parked by the tee and beside the green, facing along the path
    const park = (q0, q1, off) => { const a = Math.atan2(q1.x - q0.x, q1.y - q0.y); W.carts.push({ x: q0.x + Math.cos(a) * off, y: q0.y - Math.sin(a) * off, a, col: CR() < 0.5 ? 0 : 1 }); };
    if (CR() < 0.8) park(pts[0], pts[1], 4);
    const g = loc.length - 1, q0 = xf(p, loc[g - 1]), q1 = xf(p, loc[g]);
    park(q1, { x: q1.x + (q1.x - q0.x), y: q1.y + (q1.y - q0.y) }, 4);
  });
  if (W.club) {
    const hs = W.club.house;
    W.paths.push([{ x: -CLUB_GAP + 6, y: 4 }, { x: hs.x - 20, y: 4 }, { x: hs.x - 20, y: hs.y - 14 }, { x: hs.x + 20, y: hs.y - 14 }, { x: hs.x + 20, y: 4 }, { x: CLUB_GAP - 6, y: 4 }]);
    for (let k = 0; k < 5; k++) W.carts.push({ x: hs.x - 14 + k * 7, y: hs.y - 20, a: 0, col: k % 2 });
  }
  // the woods: everywhere off the course, thick in places, thinning right at the boundary, and kept clear
  // behind every tee so they never stand between you and the ball
  const R = rng(c.key.length * 104729 + 7), b = W.bounds, M = 60;
  W.forest = [];
  const away = (x, y) => Math.min(...H.map((h, i) => { const q = xfInv(P[i], { x, y }), B = h.bounds; return Math.max(B.x0 - q.x, q.x - B.x1, B.y0 - q.y, q.y - B.y1); }));
  const behindTee = (x, y) => H.some((h, i) => { const q = xfInv(P[i], { x, y }); return q.y < 12 && q.y > -110 && Math.abs(q.x) < 75; });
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
      water: own[i].water.concat(...H.map((o, j) => nb[j] ? own[j].water.map(e => toL(xfE(P[j], e))) : [])),
      bunkers: own[i].bunkers.concat(...H.map((o, j) => nb[j] ? own[j].bunkers.map(e => toL(xfE(P[j], e))) : [])),
      trees: ownTrees.concat(W.trees.filter(t => t.hole !== i && nb[t.hole]).map(t => Object.assign({}, t, ptL(t))).filter(t => !(t.y < 8 && t.y > -90 && Math.abs(t.x) < 45))),
      forest: W.forest.filter(t => here(t.x, t.y)).map(t => Object.assign({}, t, ptL(t))),
      rough: W.rough.filter(e => here(e.x, e.y)).map(toL),
      zones: W.zones.filter((z, j) => nb[j] || (j >= H.length && here(z[0].x, z[0].y))).map(z => z.map(ptL)),
      paths: W.paths.filter(L => L.some(q => here(q.x, q.y))).map(L => L.map(ptL)), ownPath: W.paths[i].map(ptL),
      carts: W.carts.filter(q => here(q.x, q.y)).map(q => Object.assign({}, q, ptL(q), { a: q.a - p.r })),
      house: W.club && here(W.club.house.x, W.club.house.y) ? Object.assign({}, ptL(W.club.house), { a: -p.r }) : null,
      groups: [{ hole: i, fair: h.fair, green: h.green, pin: h.pin, tee: h.tee }]
        .concat(W.groups.filter((g, j) => nb[j]).map(g => ({ hole: g.hole, fair: g.fair.map(toL), green: toL(g.green), pin: ptL(g.pin), tee: ptL(g.tee) }))),
    });
  });
}

const COURSES = {
  meadow: { key: 'meadow', name: 'Willow Brook', about: 'The home course: nine friendly holes, wide fairways and gentle greens', holes: MEADOW, wind: 0.55 },
  harbor: { key: 'harbor', name: 'Harbor Links', about: '18 holes of lakes, creeks and spruce along the harbor', holes: HOLES, wind: 1 },
  pinecrest: { key: 'pinecrest', name: 'Pinecrest Ridge', about: 'Tight, tree-lined holes and a mountain creek', holes: PINECREST, wind: 0.7 },
  saltmarsh: { key: 'saltmarsh', name: 'Saltmarsh Dunes', about: 'Open links: pot bunkers, marsh and wind', holes: SALTMARSH, wind: 1.45 },
};
COURSES.practice = { key: 'practice', name: 'Practice Green', about: '', holes: [PRACTICE_GREEN], wind: 0, hidden: true };
Object.values(COURSES).forEach(routeCourse);
const PLAY_COURSES = () => Object.values(COURSES).filter(c => !c.hidden);
const coursePar = c => c.holes.reduce((a, h) => a + h.par, 0);
