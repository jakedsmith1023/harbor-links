'use strict';
// Course and range layouts. World units are yards: x runs right of the first tee, y runs forward.
// Shapes are ellipses {x, y, rx, ry, rot} (rot in radians) or rectangles {x0, x1, y0, y1}.
// Trees are {x, y, r, h}: canopy radius and height. Green slope: height = sx*dx + sy*dy (+ bumps),
// measured from the pin, so sx = 0.02 is a 2% slope rising to the right.

// Built like a real course: a fairway is a ribbon down a curving centre line ([x, y, half-width]),
// water and creeks too; greens, ponds and bunkers have irregular outlines (wob: [harmonic, size, phase]);
// trees grow in groves ({x, y, rx, ry, n}) in the rough, never on the short grass.
const HOLES = [
  { name: 'The Lighthouse', par: 3,
    tee: { x: 0, y: 0 }, pin: { x: 8, y: 160 },
    bounds: { x0: -70, x1: 78, y0: -25, y1: 212 },
    ribbons: [[[-6, 122, 9], [0, 134, 13], [5, 146, 12]]],
    green: { x: 7, y: 161, rx: 17, ry: 11.5, rot: 0.25, wob: [[2, 0.1, 0.3], [3, 0.15, 1.2], [5, 0.04, 2]] },
    bunkers: [{ x: -16, y: 147, rx: 8, ry: 4, rot: -0.55 }, { x: 31, y: 166, rx: 4.5, ry: 10, rot: 0.3 },
      { x: 3, y: 180, rx: 11, ry: 3.2, rot: 0.08 }, { x: -13, y: 171, rx: 3, ry: 3 }],
    water: [{ x: -2, y: 96, rx: 36, ry: 16, rot: 0.12, wob: [[2, 0.1, 0.6], [3, 0.12, 2.1], [5, 0.05, 1]] }, { x: 30, y: 110, rx: 12, ry: 9, rot: 0.6 }],
    creeks: [],
    groves: [{ x: -45, y: 70, rx: 14, ry: 55, n: 9 }, { x: 52, y: 70, rx: 12, ry: 45, n: 7 }, { x: -38, y: 180, rx: 16, ry: 22, n: 6 }, { x: 52, y: 182, rx: 12, ry: 20, n: 5 }, { x: 5, y: 200, rx: 45, ry: 6, n: 6 }],
    slope: { sx: 0.012, sy: -0.018, bumps: [{ x: 14, y: 164, a: 0.25, s: 4 }] } },
  { name: 'Dogleg Point', par: 4,
    tee: { x: 0, y: 0 }, pin: { x: 89, y: 361 },
    bounds: { x0: -70, x1: 150, y0: -25, y1: 400 },
    ribbons: [[[-2, 148, 12], [0, 185, 16], [8, 225, 17], [26, 262, 16], [50, 293, 14], [70, 320, 12], [82, 340, 9]]],
    green: { x: 90, y: 362, rx: 15, ry: 12, rot: 0.6, wob: [[2, 0.08, 1], [3, 0.13, 0.2], [4, 0.05, 2]] },
    bunkers: [{ x: -19, y: 236, rx: 9, ry: 4.5, rot: 0.45 }, { x: 110, y: 352, rx: 4.5, ry: 9, rot: 0.2 },
      { x: 72, y: 357, rx: 6, ry: 3.5, rot: 0.9 }, { x: 84, y: 381, rx: 9, ry: 3.2, rot: 0.5 }],
    water: [{ x: 53, y: 135, rx: 13, ry: 32, rot: 0.15 }, { x: 44, y: 166, rx: 9, ry: 7, rot: -0.4 }],
    creeks: [],
    groves: [{ x: 46, y: 222, rx: 12, ry: 18, n: 8 }, { x: -42, y: 150, rx: 12, ry: 80, n: 11 }, { x: 128, y: 300, rx: 12, ry: 45, n: 7 },
      { x: 100, y: 392, rx: 35, ry: 5, n: 6 }, { x: 40, y: 372, rx: 16, ry: 16, n: 5 }, { x: 30, y: 60, rx: 12, ry: 40, n: 5 }],
    slope: { sx: -0.015, sy: -0.01, bumps: [{ x: 84, y: 366, a: -0.2, s: 5 }] } },
  { name: 'Harbor Run', par: 5,
    tee: { x: 0, y: 0 }, pin: { x: -52, y: 498 },
    bounds: { x0: -130, x1: 70, y0: -25, y1: 540 },
    ribbons: [[[0, 110, 14], [3, 170, 18], [-4, 232, 18], [-10, 282, 15], [-12, 306, 11]],
      [[-18, 360, 12], [-28, 400, 16], [-38, 440, 15], [-46, 472, 10]]],
    green: { x: -52, y: 500, rx: 16, ry: 12, rot: -0.3, wob: [[2, 0.12, 2.4], [3, 0.1, 0.8], [4, 0.06, 1.9]] },
    bunkers: [{ x: 20, y: 232, rx: 8, ry: 5, rot: 0.3 }, { x: -76, y: 490, rx: 5, ry: 9, rot: -0.2 },
      { x: -34, y: 517, rx: 9, ry: 3.5, rot: -0.35 }, { x: -6, y: 412, rx: 7, ry: 3.8, rot: -0.5 }],
    // the creek runs out of the long lake on the left, across the fairway and into a pond on the right
    water: [{ x: -102, y: 255, rx: 17, ry: 85, rot: 0.05, wob: [[3, 0.08, 1], [5, 0.05, 2.2]] }, { x: 52, y: 343, rx: 13, ry: 9, rot: 0.3, wob: [[2, 0.12, 0.5], [3, 0.1, 1.7]] }],
    creeks: [[[-98, 316, 5], [-80, 330, 4.5], [-50, 325, 4], [-22, 336, 4], [8, 329, 4], [30, 338, 4], [46, 342, 4]]],
    groves: [{ x: 40, y: 140, rx: 12, ry: 85, n: 11 }, { x: 32, y: 420, rx: 14, ry: 55, n: 8 }, { x: -55, y: 532, rx: 35, ry: 5, n: 6 },
      { x: -50, y: 95, rx: 12, ry: 50, n: 7 }, { x: -85, y: 410, rx: 14, ry: 40, n: 6 }],
    slope: { sx: 0.01, sy: 0.02, bumps: [{ x: -46, y: 494, a: 0.22, s: 4.5 }] } },
];
// 0.23: the range is a proper practice ground in the valley: a long striped field (a squarish superellipse), long
// grass beyond it, tall nets down both sides and across the back, and the woods outside the nets
const RANGE = {
  name: 'Driving Range', isRange: true, tee: { x: 0, y: 0 }, pin: null,
  island: { x: 0, y: 180, rx: 104, ry: 222, p: 6 },
  bounds: { x0: -400, x1: 400, y0: -300, y1: 700 },
  targets: [{ x: -25, y: 100, c: '#f2c14e' }, { x: 20, y: 150, c: '#e2543f' }, { x: -12, y: 200, c: '#5aa9e6' }, { x: 30, y: 250, c: '#f6ead2' }],
  trees: [],
};
// the woods stand outside the nets, never inside them: two or three deep down each side and along the back
for (let y = -30, i = 0; y <= 420; y += 17, i++) for (const side of [-1, 1]) for (let row = 0; row < 2; row++) {
  const k = i * 3 + row * 7 + (side > 0 ? 5 : 0), aspen = (k % 5) === 1;
  RANGE.trees.push({ x: side * (120 + row * 11 + (k * 7) % 6), y: y + row * 8 + (k * 5) % 7, r: aspen ? 5 : 4.5, h: (aspen ? 15 : 18) + (k * 5) % 9, kind: aspen ? 'aspen' : 'pine', v: k % 4 });
}
for (let x = -112, i = 0; x <= 112; x += 14, i++) for (let row = 0; row < 2; row++) { const k = i * 5 + row * 3;
  RANGE.trees.push({ x: x + row * 7, y: 418 + row * 12 + (k * 3) % 5, r: 4.5, h: 19 + (k * 7) % 9, kind: k % 6 === 2 ? 'aspen' : 'pine', v: k % 4 }); }
// nets down both sides and across the back, just inside the edge of the field: a ball that gets there drops at its foot
RANGE.net = (x, y) => y > 20 && !inIsland(Object.assign({}, RANGE.island, { rx: RANGE.island.rx - 5, ry: RANGE.island.ry - 5 }), x, y);
const inIsland = (e, x, y) => Math.abs((x - e.x) / e.rx) ** e.p + Math.abs((y - e.y) / e.ry) ** e.p <= 1;
function islandPts(e, n = 96) {
  const pts = [];
  for (let i = 0; i < n; i++) {
    const a = i / n * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a);
    pts.push({ x: e.x + e.rx * Math.sign(c) * Math.abs(c) ** (2 / e.p), y: e.y + e.ry * Math.sign(s) * Math.abs(s) ** (2 / e.p) });
  }
  return pts;
}

const grow = (e, g) => Object.assign({}, e, { rx: e.rx + g, ry: e.ry + g });
// an outline's radius at angle a, as a share of the plain ellipse
function wobAt(e, a) { let r = 1; if (e.wob) for (const [k, m, ph] of e.wob) r += m * Math.sin(k * a + ph); return r; }
function ellPts(e, n = 36) {
  const r = e.rot || 0, cr = Math.cos(r), sr = Math.sin(r), pts = [];
  for (let i = 0; i < n; i++) {
    const a = i / n * 2 * Math.PI, w = wobAt(e, a), ex = Math.cos(a) * e.rx * w, ey = Math.sin(a) * e.ry * w;
    pts.push({ x: e.x + ex * cr - ey * sr, y: e.y + ex * sr + ey * cr });
  }
  return pts;
}
const rectPts = r => [{ x: r.x0, y: r.y0 }, { x: r.x1, y: r.y0 }, { x: r.x1, y: r.y1 }, { x: r.x0, y: r.y1 }];
function inEll(e, x, y, g = 0) {
  const dx = x - e.x, dy = y - e.y, far = (e.rx > e.ry ? e.rx : e.ry) * 1.8 + Math.abs(g) + 1;
  if (dx > far || dx < -far || dy > far || dy < -far) return false;      // 0.25: plainly nowhere near: no trig needed
  const r = -(e.rot || 0);
  const u = (dx * Math.cos(r) - dy * Math.sin(r)) / (e.rx + g), v = (dx * Math.sin(r) + dy * Math.cos(r)) / (e.ry + g), q = u * u + v * v;
  if (!e.wob) return q <= 1;
  const w = wobAt(e, Math.atan2(v, u));
  return q <= w * w;
}
const inRect = (r, x, y) => x >= r.x0 && x <= r.x1 && y >= r.y0 && y <= r.y1;
function inPoly(P, x, y) {
  let k = false;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++)
    if ((P[i].y > y) !== (P[j].y > y) && x < (P[j].x - P[i].x) * (y - P[i].y) / (P[j].y - P[i].y) + P[i].x) k = !k;
  return k;
}
// in bounds: this hole's own ground, or any other hole's on the same course
const inPlay = (d, x, y) => inRect(d.bounds, x, y) || (!!d.zones && d.zones.some(z => inPoly(z, x, y)));
// cut rough (its own wavy shape around each hole) or the long native grass beyond it
const inCutRough = (d, x, y) => !d.rough || d.rough.some(e => Math.abs(x - e.x) < e.rx * 1.4 && Math.abs(y - e.y) < e.ry * 1.4 && inEll(e, x, y));

// a cheap box test before the exact shape test (an outline never reaches past 1.6x its longer radius)
const near = (e, x, y) => { const r = (e.rx > e.ry ? e.rx : e.ry) * 1.6; return x > e.x - r && x < e.x + r && y > e.y - r && y < e.y + r; };
// what the ball is sitting on: ob | water | green | fringe | bunker | tee | fairway | rough
function lieAt(d, x, y) {
  if (!inPlay(d, x, y)) return 'ob';
  if (d.isRange) return !inIsland(d.island, x, y) ? 'rough' : d.targets.some(t => Math.hypot(x - t.x, y - t.y) < 13) ? 'green' : 'fairway';
  if (d.water.some(e => near(e, x, y) && inEll(e, x, y))) return 'water';
  if (inEll(d.green, x, y)) return 'green';
  if (d.bunkers.some(e => near(e, x, y) && inEll(e, x, y))) return 'bunker';
  if (inEll(d.green, x, y, 2.5)) return 'fringe';
  if ((d.tees || [d.tee]).some(t => Math.abs(x - t.x) < 5 && Math.abs(y - t.y) < 4)) return 'tee';
  if (d.fair.some(e => Math.abs(x - e.x) < e.rx + e.ry && Math.abs(y - e.y) < e.rx + e.ry && inEll(e, x, y))) return 'fairway';
  // another hole's green or tee: play it as you find it, like short grass
  if (d.groups && d.groups.some((g, i) => i > 0 && (inEll(g.green, x, y, 2.5) || Math.hypot(x - g.tee.x, y - g.tee.y) < 6))) return 'fairway';
  return 'rough';
}

function greenH(d, x, y) {
  const s = d.slope;
  let h = s.sx * (x - d.pin.x) + s.sy * (y - d.pin.y);
  for (const b of s.bumps) h += b.a * Math.exp(-((x - b.x) ** 2 + (y - b.y) ** 2) / (2 * b.s * b.s));
  return h;
}
function greenGrad(d, x, y) {
  const e = 0.05;
  return { x: (greenH(d, x + e, y) - greenH(d, x - e, y)) / (2 * e), y: (greenH(d, x, y + e) - greenH(d, x, y - e)) / (2 * e) };
}

/* ---------- building the holes ---------- */
// a smooth curve through the centre-line points (Catmull-Rom), every `step` yards
function spline(pts, step) {
  const out = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
    const n = Math.max(1, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / step));
    for (let j = 0; j < n; j++) {
      const t = j / n, t2 = t * t, t3 = t2 * t, f = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      out.push({ x: f(p0[0], p1[0], p2[0], p3[0]), y: f(p0[1], p1[1], p2[1], p3[1]), w: lerp(p1[2], p2[2], t) });
    }
  }
  const L = pts[pts.length - 1]; out.push({ x: L[0], y: L[1], w: L[2] });
  return out;
}
// a ribbon as a chain of overlapping discs, its edges gently wavy
const ribbon = (pts, step, waver) => spline(pts, step).map((p, i) => ({ x: p.x, y: p.y, rx: p.w * (1 + waver * Math.sin(i * 0.9) * Math.sin(i * 0.37 + 1)), ry: p.w * (1 + waver * Math.sin(i * 0.7 + 2)) }));
function autoWob(e, seed, m) {
  const R = (k) => Math.abs(Math.sin(seed * 12.9898 + k * 78.233) * 43758.5453) % 1;
  return [[2, m * 0.6 * R(1), R(2) * 6.3], [3, m * R(3), R(4) * 6.3], [4, m * 0.6 * R(5), R(6) * 6.3], [5, m * 0.4 * R(7), R(8) * 6.3]];
}
// small coves and points along a pond's shore
function pondCoves(seed) {
  const R = k => Math.abs(Math.sin(seed * 91.17 + k * 37.73) * 24634.6345) % 1;
  return [[6, 0.05 * R(1), R(2) * 6.3], [7, 0.035 * R(3), R(4) * 6.3], [9, 0.02 * R(5), R(6) * 6.3]];
}
/* 0.17: tee boxes like a real course: red up front, then white, blue, and the black tips (the hole's own
   tee). Each set sits on the line out toward the fairway, at a share of the hole's length; you move back
   as your career goes on (and quick rounds pick the set that suits how far you hit it). */
const TEE_SETS = [{ n: 'Red', c: '#c8452f', k: 0.88 }, { n: 'White', c: '#f2efe4', k: 0.93 }, { n: 'Blue', c: '#2f62b8', k: 0.97 }, { n: 'Black', c: '#1d1d1d', k: 1 }];
function teeBoxes(h) {
  const L = Math.hypot(h.pin.x - h.tee.x, h.pin.y - h.tee.y), r0 = h.ribbons && h.ribbons[0] && h.ribbons[0][0];
  const aim = h.par > 3 && r0 ? { x: r0[0], y: r0[1] } : h.green, D = Math.hypot(aim.x - h.tee.x, aim.y - h.tee.y);
  return TEE_SETS.map((t, k) => { const f = Math.min(L * (1 - t.k), D * 0.75) / D; return { x: lerp(h.tee.x, aim.x, f), y: lerp(h.tee.y, aim.y, f), set: k }; });
}
// a hole as played from tee set k: a light view over the hole (same turf, same everything) with its own tee
function teeView(h, k) {
  if (!h.tees || k == null || k >= TEE_SETS.length - 1) return h;
  h._tv = h._tv || [];
  if (!h._tv[k]) { const t = h.tees[k]; h._tv[k] = Object.assign(Object.create(h), { tee: { x: t.x, y: t.y }, teeSet: k, yards: Math.round(Math.hypot(h.pin.x - t.x, h.pin.y - t.y)) }); }
  return h._tv[k];
}
function buildHole(h, hi) {
  h.yards = Math.round(Math.hypot(h.pin.x - h.tee.x, h.pin.y - h.tee.y));
  if (!h.hills) h.hills = makeHills(h, hi);
  if (h.par >= 3) h.tees = teeBoxes(h);
  h.fair = h.ribbons.flatMap(r => ribbon(r, 4, 0.06));
  h.bunkers.forEach((e, i) => { if (!e.wob) e.wob = autoWob(e, hi * 10 + i + 1, 0.2); });
  // greens: never a plain oval
  // 0.19: soft, real green shapes (a pear, a kidney, a gentle oval), no lumpy lobes
  if (!h.green.wob) { const w = autoWob(h.green, hi * 10 + 9, 0.24); h.green.wob = [[2, 0.03 + w[0][1] * 0.35, w[0][2]], [3, 0.02 + w[1][1] * 0.18, w[1][2]]]; }
  // greenside bunkers and ponds sit just off the fringe, never cut into the green: nudge any that overlap
  // straight out, clear of the fringe and the bunker's lip
  const clearOf = (e, gap) => {
    const dx = e.x - h.green.x, dy = e.y - h.green.y, L = Math.hypot(dx, dy) || 1;
    for (let t = 0; t < 120 && ellPts(e, 32).some(p => inEll(h.green, p.x, p.y, gap)); t++) { e.x += dx / L * 0.5; e.y += dy / L * 0.5; }
  };
  h.bunkers.forEach(e => clearOf(e, 4.5));
  // ponds: never a plain oval. A hand-drawn pond keeps its shape and gains finer coves; the rest get a
  // fully irregular shoreline
  h.water.forEach((e, i) => { e.wob = (e.wob || autoWob(e, hi * 10 + i + 5, 0.26)).concat(pondCoves(hi * 10 + i + 5)); clearOf(e, 3.5); });
  // creeks: a smooth channel, a dense chain of even discs so its banks run clean instead of scalloped
  h.creeks.forEach(c => h.water.push(...ribbon(c, 1.2, 0.015).filter(e => !inEll(h.green, e.x, e.y, e.rx + 3.5)).map(e => Object.assign(e, { creek: true }))));
  // trees: seeded so a hole always grows the same; only in the rough, clear of the short grass
  let s = hi * 7919 + 17;
  const R = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  h.trees = [];
  for (const g of h.groves) {
    let placed = 0;
    for (let tries = 0; placed < g.n && tries < g.n * 40; tries++) {
      const a = R() * 6.283, rr = Math.sqrt(R()), x = g.x + Math.cos(a) * g.rx * rr, y = g.y + Math.sin(a) * g.ry * rr;
      const aspen = R() < 0.35, r = aspen ? 4.5 + R() * 3 : 3.8 + R() * 3.4, ht = aspen ? 14 + R() * 7 : 17 + R() * 11;
      const clear = [[0, 0], [r + 2, 0], [-r - 2, 0], [0, r + 2], [0, -r - 2]].every(([ox, oy]) => { const l = lieAt(h, x + ox, y + oy); return l === 'rough' || l === 'ob'; });
      if (!clear || lieAt(h, x, y) !== 'rough' || (h.tees || [h.tee]).some(t => Math.hypot(x - t.x, y - t.y) < 15) || h.trees.some(t => Math.hypot(t.x - x, t.y - y) < (t.r + r) * 0.75)) continue;
      h.trees.push({ x, y, r, h: ht, kind: aspen ? 'aspen' : 'pine', v: Math.floor(R() * 4) });
      placed++;
    }
  }
}
// the woods around a hole: out of bounds, thick in places, with clearings; open behind the tee so
// they never stand between you and the ball
function growForest(h, hi) {
  let s = hi * 104729 + 7;
  const R = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296), b = h.bounds, M = 55;
  h.forest = [];
  const area = (b.x1 - b.x0 + 2 * M) * (b.y1 - b.y0 + 2 * M) - (b.x1 - b.x0) * (b.y1 - b.y0);
  for (let i = 0; i < area / 55; i++) {
    const x = b.x0 - M + R() * (b.x1 - b.x0 + 2 * M), y = b.y0 - M + R() * (b.y1 - b.y0 + 2 * M);
    if (inRect(b, x, y) || (y < b.y0 + 10 && Math.abs(x - h.tee.x) < 70)) continue;
    const out = Math.max(b.x0 - x, x - b.x1, b.y0 - y, y - b.y1);       // yards beyond the boundary
    const thick = 0.55 + 0.45 * Math.sin(x / 23 + hi) * Math.sin(y / 31 + 2 * hi);
    if (R() > thick || (out < 4 && R() < 0.5)) continue;
    const aspen = R() < 0.25;
    h.forest.push({ x, y, r: aspen ? 4.5 + R() * 3 : 4 + R() * 3.5, h: aspen ? 15 + R() * 7 : 19 + R() * 12, kind: aspen ? 'aspen' : 'pine', v: Math.floor(R() * 4) });
  }
}
HOLES.forEach((h, i) => { h.fair = []; buildHole(h, i); growForest(h, i); });
RANGE.forest = [];

/* ---------- trees as solid shapes ----------
   The same shape the sprite shows (scenery.js): a pine is a cone of boughs from just above the ground to its
   tip; an aspen is a bare trunk under an oval crown. A ball only hits what you can see. */
const PINE_SLIM = [0.78, 1, 0.66, 0.9];
function treeRadAt(t, h) {
  const z = h / t.h;
  if (z < 0 || z > 1) return 0;
  if (t.kind === 'aspen') {
    const q = (z - 0.64) / 0.31;
    return Math.abs(q) < 1 ? t.r * 1.45 * 0.84 * Math.sqrt(1 - q * q) : z < 0.64 ? 0.25 : 0;
  }
  if (z < 0.07) return 0.25;
  return Math.max(0.25, t.r * 1.3 * PINE_SLIM[t.v || 0] * Math.pow(1 - clamp((z - 0.1) / 0.85, 0, 1), 0.9));
}
const treeHits = (t, p) => { const dx = p.x - t.x, dy = p.y - t.y, R = t.r * 1.5; return dx * dx + dy * dy < R * R && Math.hypot(dx, dy) < treeRadAt(t, p.h); };

/* 0.19: the lie of the land: each hole rolls gently, a few broad rises and hollows a few yards high, kept
   flat on the tee boxes and round the greens. It gives uphill, downhill and sidehill lies */
function makeHills(h, hi) {
  if (!h.bounds || h.isRange) return [];
  let s = hi * 48271 + 97; const R = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  const b = h.bounds, out = [];
  for (let i = 0; i < 7; i++) out.push({ x: lerp(b.x0, b.x1, R()), y: lerp(b.y0 + 30, b.y1 - 20, R()), r: 28 + R() * 45, a: (R() < 0.5 ? -1 : 1) * (1.6 + R() * 3.2) });
  return out;
}
function elevAt(d, x, y) {
  const hl = d.hills; if (!hl || !hl.length) return 0;
  let e = 0; for (const k of hl) { const dx = x - k.x, dy = y - k.y; e += k.a * Math.exp(-(dx * dx + dy * dy) / (k.r * k.r)); }
  const t = d.tee || { x: 0, y: 0 }, g = d.green;
  const ft = clamp((Math.hypot(x - t.x, y - t.y) - 8) / 22, 0, 1), fg = g ? clamp((Math.hypot(x - g.x, y - g.y) - Math.max(g.rx, g.ry) - 4) / 18, 0, 1) : 1;
  return e * ft * ft * (3 - 2 * ft) * fg * fg * (3 - 2 * fg);
}
// the slope where the ball sits, for a shot along dir: up (> 0 climbing toward the target) and side (> 0 the
// ground rising to the right, so for a right-hander the ball sits above the feet)
function slopeAt(d, p, dir) {
  if (!d || !d.hills) return { up: 0, side: 0 };
  const sx = Math.sin(dir), sy = Math.cos(dir), rx = Math.cos(dir), ry = -Math.sin(dir), k = 1.5;
  return { up: (elevAt(d, p.x + sx * k, p.y + sy * k) - elevAt(d, p.x - sx * k, p.y - sy * k)) / (2 * k),
    side: (elevAt(d, p.x + rx * k, p.y + ry * k) - elevAt(d, p.x - rx * k, p.y - ry * k)) / (2 * k) };
}
