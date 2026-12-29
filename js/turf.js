'use strict';
// Turf: each hole is painted once, top-down, into an offscreen canvas in world yards, the way a course
// looks from a drone: muted natural greens, mowing stripes, fescue tufts in the rough, sand with a
// shaded lip, greens lit by their own slope. The views then draw that picture through their camera
// (the iso view and the putting view are both flat maps of the ground, so one affine transform does it).

const TURF = {
  native: '#9d985f', rough: '#5e8040', cut: '#70944a', fair: '#84ad54', fair2: '#98be66',
  fringe: '#8ab45c', green: '#9ac46a', green2: '#a3ca72', sand: '#efe2bf', sandLip: '#b89f6e',
  water: '#4b7c92', waterMid: '#5a8399', bank: '#5f6f3e', tee: '#93b862',
};
const TURF_MARGIN = 40;

// cheap deterministic noise in world yards: a fine grain and slow patches
const NOISE = (() => { const n = 256, a = new Float32Array(n * n); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1; return { n, a }; })();
function grain(x, y) { const n = NOISE.n; return NOISE.a[((Math.floor(y) % n + n) % n) * n + ((Math.floor(x) % n + n) % n)]; }
function smooth(x, y) {
  const x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
  const a = grain(x0 + 97, y0 + 13), b = grain(x0 + 98, y0 + 13), c = grain(x0 + 97, y0 + 14), d = grain(x0 + 98, y0 + 14);
  return lerp(lerp(a, b, sx), lerp(c, d, sx), sy);
}
// a seeded random so a hole always looks the same
function rng(seed) { let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

function holeDir(d) { return d.pin ? Math.atan2(d.pin.x - d.tee.x, d.pin.y - d.tee.y) : 0; }
// 0.28: a shape's outline is worked out once and kept, and shapes that fall outside the picture are skipped
const outlines = new WeakMap(); let cullArea = null;
function outlineOf(e) {
  let o = outlines.get(e); const rot = e.rot || 0;
  if (o && o.rot === rot && o.wob === e.wob) return o;
  const n = 64, u = new Float32Array(n), v = new Float32Array(n);
  for (let i = 0; i < n; i++) { const a = i / n * 2 * Math.PI, w = wobAt(e, a); u[i] = Math.cos(a) * w; v[i] = Math.sin(a) * w; }
  o = { rot, wob: e.wob, n, u, v, cr: Math.cos(rot), sr: Math.sin(rot) }; outlines.set(e, o); return o;
}
function ellPath(c, e, g = 0, ox = 0, oy = 0) {
  const rx = e.rx + g, ry = e.ry + g, x = e.x + ox, y = e.y + oy, A = cullArea;
  if (A) { const far = Math.max(rx, ry) * 1.6 + 1; if (x + far < A.x0 || x - far > A.x0 + A.w || y + far < A.y0 || y - far > A.y0 + A.h) return; }
  if (!e.wob) { if (rx <= 0 || ry <= 0) return; const r = e.rot || 0; c.moveTo(x + rx * Math.cos(r), y + rx * Math.sin(r)); c.ellipse(x, y, rx, ry, r, 0, 2 * Math.PI); c.closePath(); return; }
  const o = outlineOf(e), st = cullArea && cullArea.coarse ? 3 : 1;
  for (let i = 0; i < o.n; i += st) { const a = o.u[i] * rx, b = o.v[i] * ry, px = x + a * o.cr - b * o.sr, py = y + a * o.sr + b * o.cr; i ? c.lineTo(px, py) : c.moveTo(px, py); }
  c.closePath();
}
/* 0.28: the grass texture is stamped from small repeating tiles instead of being worked out for every pixel of
   every hole: the same look, painted many times faster (a phone used to sit frozen for ten seconds) */
const tuftTiles = new Map();
function tuftTile(cols, len, dens, K) {
  const key = [cols.join(), len, dens, K.toFixed(3)].join('|'); if (tuftTiles.has(key)) return tuftTiles.get(key);
  const fine = K > 10, S0 = fine ? 14 : K < 3 ? 110 : 56, px = Math.round(S0 * K), S = px / K, cv = document.createElement('canvas'); cv.width = cv.height = px;
  const c = cv.getContext('2d'), R = rng(len * 1000 + cols.length * 17 + 5); c.scale(K, K); c.lineCap = 'round';
  c.globalAlpha = fine ? 0.45 : 0.6; c.lineWidth = fine ? 0.07 : Math.max(0.12, 1.2 / K);
  const n = S * S * dens * 0.6 * (fine ? 2.5 : 1), L0 = fine ? len * 0.5 : len;
  cols.forEach(col => { c.strokeStyle = col; c.beginPath();
    for (let i = 0; i < n / cols.length; i++) { const x = R() * S, y = R() * S;
      for (let j = 0; j < 3; j++) { const a = -Math.PI / 2 + (R() - 0.5) * 1.6, L = L0 * (0.6 + R() * 0.6), dx = Math.cos(a) * L, dy = Math.sin(a) * L;
        for (const ox of x > S - L0 * 1.3 ? [0, -S] : x < L0 * 1.3 ? [0, S] : [0]) for (const oy of y < L0 * 1.3 ? [0, S] : [0]) { c.moveTo(x + ox, y + oy); c.lineTo(x + ox + dx, y + oy + dy); } } }
    c.stroke(); });
  const t = { cv, S }; tuftTiles.set(key, t); return t;
}
const tilePat = (c, cv, scale) => { const q = c.createPattern(cv, 'repeat'); q.setTransform(new DOMMatrix([scale, 0, 0, scale, 0, 0])); return q; };
// mid-grey noise, blended in 'overlay': a fine grain, and slow patches of lighter and darker grass
let grainCv = null, patchCv = null;
function noiseTiles() {
  if (grainCv) return;
  const make = (n, f) => { const cv = document.createElement('canvas'); cv.width = cv.height = n; const g = cv.getContext('2d'), im = g.createImageData(n, n), p = im.data;
    for (let y = 0, i = 0; y < n; y++) for (let x = 0; x < n; x++, i += 4) { p[i] = p[i + 1] = p[i + 2] = Math.round(127.5 * (1 + f(x, y))); p[i + 3] = 255; } g.putImageData(im, 0, 0); return cv; };
  const wrap = (x, y, m, o) => { const x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy), G = (a, b) => grain(a % m + o, b % m + o);
    return lerp(lerp(G(x0, y0), G(x0 + 1, y0), sx), lerp(G(x0, y0 + 1), G(x0 + 1, y0 + 1), sx), sy); };
  grainCv = make(128, (x, y) => 0.034 * grain(x, y));
  patchCv = make(256, (x, y) => 0.06 * wrap(x / 16, y / 16, 16, 97) + 0.028 * wrap(x / 4, y / 4, 64, 11));
}
function stampNoise(c, area, K) {
  noiseTiles(); c.save(); c.globalCompositeOperation = 'overlay';
  c.fillStyle = tilePat(c, patchCv, 144 / 256); c.fillRect(area.x0, area.y0, area.w, area.h);
  if (K > 2) { c.fillStyle = tilePat(c, grainCv, 1 / K); c.fillRect(area.x0, area.y0, area.w, area.h); }
  c.restore();
}
// a small map of light and shade, stretched smoothly over the ground: at(x, y) is how much lighter (or darker)
function stampShade(c, x0, y0, w, h, cell, at) {
  const nx = Math.ceil(w / cell) + 1, ny = Math.ceil(h / cell) + 1, cv = document.createElement('canvas'); cv.width = nx; cv.height = ny;
  const g = cv.getContext('2d'), im = g.createImageData(nx, ny), p = im.data;
  for (let j = 0, i = 0; j < ny; j++) for (let k = 0; k < nx; k++, i += 4) { const v = at(x0 + (k + 0.5) * cell, y0 + (j + 0.5) * cell, k, j); p[i] = p[i + 1] = p[i + 2] = v > 0 ? 255 : 0; p[i + 3] = Math.abs(v) * (v > 0 ? 150 : 255); }
  g.putImageData(im, 0, 0); c.save(); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; c.drawImage(cv, x0, y0, nx * cell, ny * cell); c.restore();
}
const LIGHT_X = -0.6, LIGHT_Y = 0.8;            // light from the left, toward the tee
// the rises and hollows, lit softly
function stampHills(c, d, area) {
  if (!d.hills || !d.hills.length || d.isWorld) return;
  const C = 4, nx = Math.ceil(area.w / C) + 3, ny = Math.ceil(area.h / C) + 3, E = new Float32Array(nx * ny);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) E[j * nx + i] = elevAt(d, area.x0 + (i - 0.5) * C, area.y0 + (j - 0.5) * C);
  stampShade(c, area.x0, area.y0, area.w, area.h, C, (x, y, i, j) => { const q = (j + 1) * nx + i + 1; return clamp(-((E[q + 1] - E[q - 1]) * LIGHT_X + (E[q + nx] - E[q - nx]) * LIGHT_Y) / C * 0.9, -0.16, 0.16); });
}

// paint the whole hole in world yards onto c (already transformed so 1 unit = 1 yard)
function paintTurf(c, d, area, K) {
  const tufts = (dens, cols, len) => { const t = tuftTile(cols, len, dens, K); c.fillStyle = tilePat(c, t.cv, 1 / K); c.fillRect(area.x0, area.y0, area.w, area.h); };
  const stripes = (clip, dir, w, c0, c1, ox, oy) => {
    c.save(); c.beginPath(); clip(); c.clip();
    c.fillStyle = c0; c.fillRect(area.x0, area.y0, area.w, area.h);
    c.translate(ox, oy); c.rotate(-dir);
    const L = Math.hypot(area.w, area.h) * 2;
    c.fillStyle = c1;
    for (let s = -L; s < L; s += w * 2) c.fillRect(-L, s, L * 2, w);
    c.restore();
  };

  if (d.isRange) {
    // a band of cut rough round the field, feathering it into the long grass, then the striped field
    const band = islandPts(Object.assign({}, d.island, { rx: d.island.rx + 8, ry: d.island.ry + 8 }), 160), isl = islandPts(d.island, 160);
    c.save(); c.beginPath(); band.forEach((p, i) => i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y)); c.closePath(); c.clip();
    c.fillStyle = TURF.rough; c.fillRect(area.x0, area.y0, area.w, area.h); tufts(0.05, ['#4f6a33', '#7f9a55', '#5c773b', '#8a9a5c'], 1.1); c.restore();
    c.beginPath(); isl.forEach((p, i) => i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y)); c.closePath(); c.clip();
    stripes(() => c.rect(area.x0, area.y0, area.w, area.h), 0, 8, TURF.fair, TURF.fair2, 0, 0);
    // the tee deck: a long level strip of tee grass, scarred with rows of divots, and the hitting bays' rope line
    c.fillStyle = TURF.tee; c.fillRect(-72, -7, 144, 12);
    c.fillStyle = '#7d9c50'; for (let k = 0; k < 140; k++) { const x = -70 + hash1(k * 3.1) * 140, y = -5 + hash1(k * 7.7) * 7; c.fillRect(x, y, 1.1, 0.6); }
    c.fillStyle = '#b09a6a'; for (let k = 0; k < 60; k++) { const x = -70 + hash1(k * 5.3) * 140, y = -4 + hash1(k * 2.9) * 6; c.fillRect(x, y, 0.8, 0.45); }
    c.strokeStyle = '#f4efe2'; c.lineWidth = 0.35; c.setLineDash([1.2, 1.2]); c.beginPath(); c.moveTo(-72, 5.5); c.lineTo(72, 5.5); c.stroke(); c.setLineDash([]);
    for (const t of d.targets) {
      c.fillStyle = TURF.fringe; c.beginPath(); c.arc(t.x, t.y, 15, 0, 7); c.fill();
      stripes(() => c.arc(t.x, t.y, 13, 0, 7), 0.6, 1.6, TURF.green, TURF.green2, t.x, t.y);
    }
    stampNoise(c, area, K);
    return;
  }
  const T = d.pal || TURF, NT = T.ntufts || ['#c9b98a', '#b3a676', '#7f8350', '#8d8a58'], RT = T.rtufts || ['#4f6a33', '#7f9a55', '#5c773b', '#8a9a5c'];
  const groups = d.groups || [{ fair: d.fair, green: d.green, pin: d.pin, tee: d.tee }];
  // in bounds: this hole's ground and every other hole's
  const zones = (d.isWorld ? [] : [rectPts(d.bounds)]).concat(d.zones || []);
  const zonePath = () => zones.forEach(z => { c.moveTo(z[0].x, z[0].y); z.forEach(q => c.lineTo(q.x, q.y)); c.closePath(); });
  const roughPath = g => { if (d.rough) d.rough.forEach(e => ellPath(c, e, g)); else zonePath(); };
  // the land: native fescue everywhere
  c.fillStyle = T.native; c.fillRect(area.x0, area.y0, area.w, area.h);
  tufts(0.09, NT, 1.4);
  // the cut rough: its own wandering shape, feathered into the fescue around it
  c.save(); c.beginPath(); zonePath(); c.clip();
  c.fillStyle = T.rough;
  (K < 3 ? [[4, 0.35]] : [[6, 0.18], [3.5, 0.3], [1.5, 0.5]]).forEach(([g, al]) => { c.globalAlpha = al; c.beginPath(); roughPath(g); c.fill(); });
  c.globalAlpha = 1; c.beginPath(); roughPath(0); c.fill();
  c.beginPath(); roughPath(2); c.clip();
  tufts(0.16, RT, 0.9);
  c.restore();
  // white stakes along the boundary where the course ends and the woods begin
  zones.forEach((z, zi) => z.forEach((p0, k) => {
    const p1 = z[(k + 1) % z.length], L = Math.hypot(p1.x - p0.x, p1.y - p0.y), nx = (p1.y - p0.y) / L, ny = -(p1.x - p0.x) / L;
    for (let t = 6; t < L; t += 14) {
      const x = lerp(p0.x, p1.x, t / L), y = lerp(p0.y, p1.y, t / L);
      if (zones.some((o, oi) => oi !== zi && (inPoly(o, x + nx * 1.5, y + ny * 1.5) || inPoly(o, x - nx * 1.5, y - ny * 1.5)))) continue;
      if (x < area.x0 || x > area.x0 + area.w || y < area.y0 || y > area.y0 + area.h) continue;
      c.fillStyle = '#1a240f55'; c.beginPath(); c.arc(x + 0.5, y + 0.4, 0.7, 0, 7); c.fill();
      c.fillStyle = '#f4f1e6'; c.beginPath(); c.arc(x, y, 0.55, 0, 7); c.fill();
    }
  }));
  // fairways: a first cut, then the striped short grass, each mown along its own hole
  c.fillStyle = T.cut; c.beginPath(); groups.forEach(gr => gr.fair.forEach(e => ellPath(c, e, 2.2))); c.fill();
  c.fillStyle = 'rgba(24,44,14,0.16)'; c.beginPath(); groups.forEach(gr => gr.fair.forEach(e => ellPath(c, e, 0.5))); c.fill();      // the step down from the first cut
  groups.forEach(gr => { if (gr.fair.length) stripes(() => gr.fair.forEach(e => ellPath(c, e)), holeDir(gr), 6, T.fair, T.fair2, gr.tee.x, gr.tee.y); });
  // tee boxes, squared to their hole
  groups.forEach(gr => (gr.tees && gr.tees.length ? gr.tees : [gr.tee]).forEach(t => {
    const a = holeDir(gr), fx = Math.sin(a), fy = Math.cos(a), rx = Math.cos(a), ry = -Math.sin(a);
    const box = () => { [[-5, -5.5], [5, -5.5], [5, 2.5], [-5, 2.5]].forEach(([u, v], k) => { const x = t.x + rx * u + fx * v, y = t.y + ry * u + fy * v; k ? c.lineTo(x, y) : c.moveTo(x, y); }); c.closePath(); };
    stripes(box, a, 1.4, T.tee, T.fair2, t.x, t.y);
    if (t.set != null) [-3, 3].forEach(u => {           // its two markers, in the set's colour
      const x = t.x + rx * u + fx * 0.8, y = t.y + ry * u + fy * 0.8;      // 0.19: square with the ball
      c.fillStyle = '#1a240f33'; c.beginPath(); c.arc(x + 0.15, y + 0.15, 0.25, 0, 7); c.fill();       // 0.18: just a worn spot: the markers themselves stand up (drawn in both views)
    });
  }));
  stampNoise(c, area, K); stampHills(c, d, area);                             // the land's texture and light, before the water goes in, so water stays smooth
  // water: a muddy bank, then the pond, darker in the middle
  // all of it as one body of water: every bank first, then every surface, then the depths, each layer one
  // path, so ponds that touch (and the discs of a creek) merge with no seams or circles showing
  const wpath = g => { c.beginPath(); d.water.forEach(e => { if (Math.min(e.rx, e.ry) + g > 0.3 && !(K < 3 && e.creek && g < -0.5)) ellPath(c, e, g); }); };
  // 0.23: real water is shallow and murky at the edge and deep and dark in the middle: a wet grassy bank, a thin
  // line of mud, a pale shallow margin where you can almost see the bottom, then it darkens toward the middle
  c.globalAlpha = 0.6; c.fillStyle = T.bank; wpath(2); c.fill(); c.globalAlpha = 1; c.fillStyle = mix(T.bank, '#24361a', 0.35); wpath(1.1); c.fill();
  c.fillStyle = '#c3b48a'; wpath(0.5); c.fill();                             // 0.27: a thin clean line of sand at the edge
  c.fillStyle = '#8fb8ab'; wpath(0.05); c.fill();
  // then one smooth run of colour from the clear shallows to the deep, a shade at a time
  { const sh = mix('#6ea7a8', T.water, 0.25), md = mix(T.water, '#2f7391', 0.55), dp = '#1f4c66', n = K < 3 ? 9 : 26;
    for (let k = 0; k < n; k++) { const u = k / (n - 1); c.fillStyle = u < 0.35 ? mix(sh, md, u / 0.35) : mix(md, dp, (u - 0.35) / 0.65); wpath(-0.35 - 17 * u ** 1.5); c.fill(); } }
  // cart paths: a pale ribbon of crushed shell with a darker edge, rounded at every bend
  if (d.paths) {
    const run = () => d.paths.forEach(L => { c.beginPath(); c.moveTo(L[0].x, L[0].y);
      for (let k = 1; k < L.length - 1; k++) c.quadraticCurveTo(L[k].x, L[k].y, (L[k].x + L[k + 1].x) / 2, (L[k].y + L[k + 1].y) / 2);
      c.lineTo(L[L.length - 1].x, L[L.length - 1].y); c.stroke(); });
    c.lineCap = 'round'; c.lineJoin = 'round';
    c.strokeStyle = T.pathEdge || '#8f8a74'; c.lineWidth = 3; run();
    c.strokeStyle = T.path || '#cfc8b2'; c.lineWidth = 2.3; run();
    c.lineCap = 'butt';
  }
  // 0.19: a wooden bridge wherever a path crosses a creek: planks across, a rail down each side
  const creeks = d.water.filter(e => e.creek);
  if (d.paths) d.paths.forEach(L => { for (let k = 1; k < L.length; k++) {
    const a0 = L[k - 1], a1 = L[k], len = Math.hypot(a1.x - a0.x, a1.y - a0.y); if (!len) continue;
    const mx = (a0.x + a1.x) / 2, my = (a0.y + a1.y) / 2, cks = creeks.filter(e => Math.abs(e.x - mx) < len / 2 + 14 && Math.abs(e.y - my) < len / 2 + 14); if (!cks.length) continue;
    const wet = t => cks.some(e => inEll(e, lerp(a0.x, a1.x, t), lerp(a0.y, a1.y, t), 0.8));
    let t0 = -1; for (let j = 0; j <= 12; j++) { const t = j / 12, w = wet(t); if (w && t0 < 0) t0 = t; if ((!w || j === 12) && t0 >= 0) {
      const t1 = t, ux = (a1.x - a0.x) / len, uy = (a1.y - a0.y) / len, nx = -uy, ny = ux, x0 = lerp(a0.x, a1.x, t0) - ux * 2, y0 = lerp(a0.y, a1.y, t0) - uy * 2, x1 = lerp(a0.x, a1.x, t1) + ux * 2, y1 = lerp(a0.y, a1.y, t1) + uy * 2;
      const quad = (o, col) => { c.fillStyle = col; c.beginPath(); c.moveTo(x0 + nx * o, y0 + ny * o); c.lineTo(x1 + nx * o, y1 + ny * o); c.lineTo(x1 - nx * o, y1 - ny * o); c.lineTo(x0 - nx * o, y0 - ny * o); c.closePath(); c.fill(); };
      quad(2.4, '#00000030'); quad(2, '#8a6a44');
      c.strokeStyle = '#6b4f30'; c.lineWidth = 0.12; const bl = Math.hypot(x1 - x0, y1 - y0);
      for (let q = 0.4; q < bl; q += 0.5) { const px = x0 + ux * q, py = y0 + uy * q; c.beginPath(); c.moveTo(px + nx * 2, py + ny * 2); c.lineTo(px - nx * 2, py - ny * 2); c.stroke(); }
      c.strokeStyle = '#5a4128'; c.lineWidth = 0.4; [2, -2].forEach(o => { c.beginPath(); c.moveTo(x0 + nx * o, y0 + ny * o); c.lineTo(x1 + nx * o, y1 + ny * o); c.stroke(); });
      t0 = -1; } } } });
  // the collars, then bunkers cut into them (a ragged grass lip, then sand), then the putting surfaces
  c.fillStyle = T.fringe; c.beginPath(); groups.forEach(gr => ellPath(c, gr.green, 2.5)); c.fill();
  // 0.27: a bunker is a hole in the ground: a rolled grass edge, a shaded face under the lip on the sunny side, smooth
  // pale sand in the floor, a bright far lip, and the marks of the rake. Bunkers that touch are painted as one
  if (d.bunkers.length) {
    const bp = (g, dx = 0, dy = 0) => { c.beginPath(); d.bunkers.forEach(e => { if (Math.min(e.rx, e.ry) + g > 0.35) ellPath(c, e, g, dx, dy); }); };
    c.fillStyle = 'rgba(30,48,18,0.22)'; bp(1.5); c.fill();
    c.fillStyle = mix(T.rough, '#25380f', 0.3); bp(0.75); c.fill();
    c.fillStyle = mix(T.fringe, '#ffffff', 0.12); bp(0.62, 0.12, -0.16); c.fill();
    c.save(); bp(0); c.clip();
    c.fillStyle = mix(T.sandLip, '#6b5230', 0.42); bp(0.2); c.fill();
    [[-0.05, 0.3, mix(T.sandLip, T.sand, 0.1)], [-0.2, 0.46, mix(T.sandLip, T.sand, 0.4)], [-0.4, 0.6, mix(T.sandLip, T.sand, 0.72)], [-0.65, 0.7, T.sand]].forEach(([g, o, col]) => { c.fillStyle = col; bp(g + 0.25, o * 0.6, -o * 0.8); c.fill(); });
    c.fillStyle = mix(T.sand, '#ffffff', 0.35); c.globalAlpha = 0.5; bp(-1.7, 0.5, -0.6); c.fill(); c.globalAlpha = 1;
    if (K > 3) { c.lineWidth = K > 10 ? 0.07 : 0.14; for (let k = 0; k < 9; k++) { c.strokeStyle = k % 2 ? 'rgba(255,252,238,0.55)' : 'rgba(150,122,74,0.3)'; bp(-1 - k * 0.32, 0.3, -0.4); c.stroke(); } }
    c.restore();
  }
  c.fillStyle = 'rgba(24,44,14,0.14)'; c.beginPath(); groups.forEach(gr => ellPath(c, gr.green, 0.35)); c.fill();
  groups.forEach(gr => stripes(() => ellPath(c, gr.green), holeDir(gr) + 0.5, 1.5, T.green, T.green2, gr.pin.x, gr.pin.y));
  // the same texture on the short grass and sand painted after it, and the green lit by its own slope
  c.save(); c.beginPath(); groups.forEach(gr => ellPath(c, gr.green, 2.5)); d.bunkers.forEach(e => ellPath(c, e)); c.clip(); stampNoise(c, area, K); c.restore();
  if (d.pin && d.slope) { const e = d.green, r = Math.max(e.rx, e.ry) * 1.3 + 3; c.save(); c.beginPath(); ellPath(c, e, 2.5); c.clip();
    stampShade(c, e.x - r, e.y - r, r * 2, r * 2, 0.7, (x, y) => { const g = greenGrad(d, x, y); return clamp(-(g.x * LIGHT_X + g.y * LIGHT_Y) * 7, -0.14, 0.14); }); c.restore(); }
}

function finishTurf(cv, d, area, K, fade) {
  const g = cv.getContext('2d'), w = cv.width, h = cv.height;
  // fade the far edges into the backdrop
  if (!d.isRange) {
    g.globalCompositeOperation = 'destination-out';
    const m = fade * K;
    [[0, 0, m, 0, 0, 0, m, h], [w, 0, w - m, 0, w - m, 0, m, h], [0, 0, 0, m, 0, 0, w, m], [0, h, 0, h - m, 0, h - m, w, m]].forEach(([x0, y0, x1, y1, rx, ry, rw, rh]) => {
      const gr = g.createLinearGradient(x0, y0, x1, y1); gr.addColorStop(0, '#000'); gr.addColorStop(1, '#0000');
      g.fillStyle = gr; g.fillRect(rx, ry, rw, rh);
    });
    g.globalCompositeOperation = 'source-over';
  }
}

function buildTurf(d, area, K, fade = TURF_MARGIN * 0.8) {
  const cv = document.createElement('canvas');
  cv.width = Math.ceil(area.w * K); cv.height = Math.ceil(area.h * K);
  const c = cv.getContext('2d');
  c.setTransform(K, 0, 0, K, -area.x0 * K, -area.y0 * K);
  cullArea = Object.assign({ coarse: K < 3 }, area); try { paintTurf(c, d, area, K); } finally { cullArea = null; }
  c.setTransform(1, 0, 0, 1, 0, 0);
  finishTurf(cv, d, area, K, fade);
  return { cv, area };
}
// the whole hole at drone resolution; the green and around it sharp enough for the putting view
// phones (iPhone Safari especially) cap total canvas memory, so there only the two most recent holes
// keep their textures; a desktop keeps them all
const turfKept = [];
// give a picture's memory back at once (iPhone Safari holds on to it otherwise, and runs out)
function dropTurf(d) { const t = d._turf; d._turf = null; if (t) [t.all, t.green].forEach(q => { if (q) q.cv.width = q.cv.height = 0; }); }
function turfFor(d) {
  if (d._turf) return d._turf;
  if (d.teeSet != null && d.tees) d = Object.getPrototypeOf(d);        // 0.28: one picture for the hole, whichever tee you play
  if (d._turf) return d._turf;
  turfKept.push(d);
  while (turfKept.length > (touchMode ? 2 : 6)) { const old = turfKept.shift(); if (old !== d) dropTurf(old); }
  let area;
  if (d.isRange) { const e = d.island; area = { x0: e.x - e.rx - 10, y0: e.y - e.ry - 10, w: e.rx * 2 + 20, h: e.ry * 2 + 20 }; }
  else { const b = d.bounds, m = TURF_MARGIN; area = { x0: b.x0 - m, y0: b.y0 - m, w: b.x1 - b.x0 + 2 * m, h: b.y1 - b.y0 + 2 * m }; }
  const t = { all: buildTurf(d, area, touchMode ? 4 : d.isRange ? 6 : 5) };
  if (d.green) {
    const r = Math.max(d.green.rx, d.green.ry) + 30;
    t.green = buildTurf(d, { x0: d.green.x - r, y0: d.green.y - r, w: r * 2, h: r * 2 }, touchMode ? 18 : 24, 8);
  }
  return (d._turf = t);
}

// the whole course, coarser, so every other hole shows around the one you're playing
function courseTurf(W) {
  if (W._turf) return W._turf;
  // 0.20: wide enough to take in every creek too, so one runs on out of view instead of fading out in the woods
  const b = Object.assign({}, W.bounds), m = 70;
  W.water.forEach(e => { const r = Math.max(e.rx, e.ry); b.x0 = Math.min(b.x0, e.x - r - 10); b.x1 = Math.max(b.x1, e.x + r + 10); b.y0 = Math.min(b.y0, e.y - r - 10); b.y1 = Math.max(b.y1, e.y + r + 10); });
  const area = { x0: b.x0 - m, y0: b.y0 - m, w: b.x1 - b.x0 + 2 * m, h: b.y1 - b.y0 + 2 * m };
  // a big course gets a coarser picture, so it stays a sane size in memory (phones most of all)
  const K = Math.min(touchMode ? 1.6 : 2.2, Math.sqrt((touchMode ? 3e6 : 9e6) / (area.w * area.h)));
  return (W._turf = buildTurf(W, area, K, m * 0.85));
}
// draw a turf picture through a flat projection fn(x, y) -> screen
function drawTurf(t, fn, g = ctx) {
  const o = fn(0, 0), a = fn(1, 0), b = fn(0, 1);
  g.save();
  g.transform(a.x - o.x, a.y - o.y, b.x - o.x, b.y - o.y, o.x, o.y);
  // 'high' smoothing only helps when shrinking the texture, and it is very slow on a turned view (the
  // putting green): when the texture is being enlarged, plain smoothing looks the same at full speed
  const shown = Math.hypot(a.x - o.x, a.y - o.y) * (g === ctx ? RS : 1), K = t.cv.width / t.area.w;
  g.imageSmoothingEnabled = true; g.imageSmoothingQuality = shown >= K * 0.9 ? 'low' : 'high';
  g.drawImage(t.cv, t.area.x0, t.area.y0, t.area.w, t.area.h);
  g.restore();
}

/* ---------- the land around the course ----------
   A tile of native fescue that repeats forever under everything, so the ground never ends at an edge. */
const nativeTiles = {};
function nativeTile(T = TURF) {
  if (nativeTiles[T.native]) return nativeTiles[T.native];
  const S = 48, K = 5, cv = document.createElement('canvas'); cv.width = cv.height = S * K;
  const c = cv.getContext('2d'), R = rng(4242);
  c.setTransform(K, 0, 0, K, 0, 0);
  c.fillStyle = T.native; c.fillRect(0, 0, S, S);
  for (let i = 0; i < 40; i++) {                      // soft patches of greener and drier grass
    const x = R() * S, y = R() * S, r = 3 + R() * 7, col = (T.ntufts || ['', '#aca174', '', '#8f9160'])[R() < 0.5 ? 3 : 1];
    for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) { c.globalAlpha = 0.35; c.fillStyle = col; c.beginPath(); c.arc(x + ox, y + oy, r, 0, 7); c.fill(); }
  }
  c.globalAlpha = 0.5; c.lineCap = 'round'; c.lineWidth = 0.24;
  const cols = (T.ntufts || ['#c9b98a', '#b3a676', '#7f8350', '#8d8a58']).concat('#6f7748');
  for (let i = 0; i < S * S * 0.08; i++) {
    const x = R() * S, y = R() * S; c.strokeStyle = cols[Math.floor(R() * cols.length)];
    for (let j = 0; j < 3; j++) {
      const a = -Math.PI / 2 + (R() - 0.5) * 1.6, L = 1.4 * (0.6 + R() * 0.6);
      for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) { c.beginPath(); c.moveTo(x + ox, y + oy); c.lineTo(x + ox + Math.cos(a) * L, y + oy + Math.sin(a) * L); c.stroke(); }
    }
  }
  c.globalAlpha = 1;
  return (nativeTiles[T.native] = { cv, S, K });
}
// fill everything (the clip decides what) with endless native grass, seen through a flat projection
function drawNative(fn, g = ctx, T) {
  const t = nativeTile(T), o = fn(0, 0), a = fn(1, 0), b = fn(0, 1);
  const pat = g.createPattern(t.cv, 'repeat');
  pat.setTransform(new DOMMatrix([1 / t.K, 0, 0, 1 / t.K, 0, 0]));
  g.save(); g.transform(a.x - o.x, a.y - o.y, b.x - o.x, b.y - o.y, o.x, o.y);
  g.fillStyle = pat; g.fillRect(-6000, -6000, 12000, 12000);
  g.restore();
}
