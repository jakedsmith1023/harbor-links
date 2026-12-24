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
function ellPath(c, e, g = 0) { const pts = ellPts(grow(e, g), 64); c.moveTo(pts[0].x, pts[0].y); pts.forEach(p => c.lineTo(p.x, p.y)); c.closePath(); }

// paint the whole hole in world yards onto c (already transformed so 1 unit = 1 yard)
function paintTurf(c, d, area, K) {
  const R = rng(d.name.length * 7919 + (d.par || 0) * 31);
  const tufts = (n, cols, len) => {
    c.lineCap = 'round'; n *= 0.6;                // 0.27: fewer and fainter: texture, not speckle
    const fine = K > 10;                       // up close: more, finer blades
    if (fine) { n *= 2.5; len *= 0.5; }
    for (let i = 0; i < n; i++) {
      const x = area.x0 + R() * area.w, y = area.y0 + R() * area.h, col = cols[Math.floor(R() * cols.length)];
      c.strokeStyle = col; c.globalAlpha = fine ? 0.45 : 0.6; c.lineWidth = fine ? 0.07 : Math.max(0.12, 1.2 / K);
      for (let j = 0; j < 3; j++) {
        const a = -Math.PI / 2 + (R() - 0.5) * 1.6, L = len * (0.6 + R() * 0.6);
        c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * L, y + Math.sin(a) * L); c.stroke();
      }
    }
    c.globalAlpha = 1;
  };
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
    c.fillStyle = TURF.rough; c.fillRect(area.x0, area.y0, area.w, area.h); tufts(area.w * area.h * 0.05, ['#4f6a33', '#7f9a55', '#5c773b', '#8a9a5c'], 1.1); c.restore();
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
  tufts(area.w * area.h * 0.09, NT, 1.4);
  // the cut rough: its own wandering shape, feathered into the fescue around it
  c.save(); c.beginPath(); zonePath(); c.clip();
  c.fillStyle = T.rough;
  [[6, 0.18], [3.5, 0.3], [1.5, 0.5]].forEach(([g, al]) => { c.globalAlpha = al; c.beginPath(); roughPath(g); c.fill(); });
  c.globalAlpha = 1; c.beginPath(); roughPath(0); c.fill();
  c.beginPath(); roughPath(2); c.clip();
  tufts(area.w * area.h * 0.16, RT, 0.9);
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
  // water: a muddy bank, then the pond, darker in the middle
  // all of it as one body of water: every bank first, then every surface, then the depths, each layer one
  // path, so ponds that touch (and the discs of a creek) merge with no seams or circles showing
  const wpath = g => { c.beginPath(); d.water.forEach(e => { if (Math.min(e.rx, e.ry) + g > 0.3) ellPath(c, e, g); }); };
  // 0.23: real water is shallow and murky at the edge and deep and dark in the middle: a wet grassy bank, a thin
  // line of mud, a pale shallow margin where you can almost see the bottom, then it darkens toward the middle
  c.globalAlpha = 0.6; c.fillStyle = T.bank; wpath(2); c.fill(); c.globalAlpha = 1; c.fillStyle = mix(T.bank, '#24361a', 0.35); wpath(1.1); c.fill();
  c.fillStyle = '#c3b48a'; wpath(0.5); c.fill();                             // 0.27: a thin clean line of sand at the edge
  c.fillStyle = '#8fb8ab'; wpath(0.05); c.fill();
  // then one smooth run of colour from the clear shallows to the deep, a shade at a time
  { const sh = mix('#6ea7a8', T.water, 0.25), md = mix(T.water, '#2f7391', 0.55), dp = '#1f4c66', n = 26;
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
  if (d.paths) d.paths.forEach(L => { for (let k = 1; k < L.length; k++) {
    const a0 = L[k - 1], a1 = L[k], len = Math.hypot(a1.x - a0.x, a1.y - a0.y); if (!len) continue;
    const wet = t => d.water.some(e => e.creek && inEll(e, lerp(a0.x, a1.x, t), lerp(a0.y, a1.y, t), 0.8));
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
    const bp = (g, dx = 0, dy = 0) => { c.beginPath(); d.bunkers.forEach(e => { if (Math.min(e.rx, e.ry) + g > 0.35) ellPath(c, dx || dy ? Object.assign({}, e, { x: e.x + dx, y: e.y + dy }) : e, g); }); };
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
}

// per-pixel finish: grain, patchy color, greens lit by their slope, sand shaded under its lip
function finishTurf(cv, d, area, K, fade) {
  const g = cv.getContext('2d'), w = cv.width, h = cv.height, img = g.getImageData(0, 0, w, h), px = img.data;
  const LX = -0.6, LY = 0.8;                    // light from the left, toward the tee
  const shade = (i, k) => { px[i] = Math.min(255, px[i] * k); px[i + 1] = Math.min(255, px[i + 1] * k); px[i + 2] = Math.min(255, px[i + 2] * k); };
  // 0.19: the rises and hollows, lit softly: a coarse grid of shade, read back smoothly per pixel
  let hs = null; const HC = 2.5;
  if (d.hills && d.hills.length && !d.isWorld) {
    const gw = Math.ceil(area.w / HC) + 2, gh = Math.ceil(area.h / HC) + 2; hs = { gw, gh, a: new Float32Array(gw * gh) };
    for (let j = 0; j < gh; j++) for (let i2 = 0; i2 < gw; i2++) { const x = area.x0 + i2 * HC, y = area.y0 + j * HC, ex = elevAt(d, x + 1, y) - elevAt(d, x - 1, y), ey = elevAt(d, x, y + 1) - elevAt(d, x, y - 1);
      hs.a[j * gw + i2] = clamp(-(ex * LX + ey * LY) * 0.9, -0.16, 0.16); }
  }
  const hillAt = (wx, wy) => { const fx = (wx - area.x0) / HC, fy = (wy - area.y0) / HC, i0 = Math.floor(fx), j0 = Math.floor(fy), tx = fx - i0, ty = fy - j0, A = hs.a, gw = hs.gw;
    const at = (i2, j) => A[Math.min(hs.gh - 1, Math.max(0, j)) * gw + Math.min(gw - 1, Math.max(0, i2))];
    return lerp(lerp(at(i0, j0), at(i0 + 1, j0), tx), lerp(at(i0, j0 + 1), at(i0 + 1, j0 + 1), tx), ty); };
  for (let v = 0; v < h; v++) {
    const wy = area.y0 + (v + 0.5) / K;
    for (let u = 0; u < w; u++) {
      const i = (v * w + u) * 4;
      if (!px[i + 3]) continue;
      const wx = area.x0 + (u + 0.5) / K;
      if (px[i + 2] > px[i] + 16) { shade(i, 1 + 0.035 * smooth(wx / 14, wy / 5)); continue; }        // 0.27: water stays smooth: no grass grain on it
      shade(i, 1 + 0.028 * grain(u * 1.7, v * 1.3) + 0.055 * smooth(wx / 9, wy / 9) + 0.025 * smooth(wx / 2.5, wy / 2.5) + (hs ? hillAt(wx, wy) : 0));
    }
  }
  const box = (e, gr, f) => {
    const r = Math.max(e.rx, e.ry) + gr;
    const u0 = Math.max(0, Math.floor((e.x - r - area.x0) * K)), u1 = Math.min(w, Math.ceil((e.x + r - area.x0) * K));
    const v0 = Math.max(0, Math.floor((e.y - r - area.y0) * K)), v1 = Math.min(h, Math.ceil((e.y + r - area.y0) * K));
    const ro = -(e.rot || 0), cr = Math.cos(ro), sr = Math.sin(ro);
    for (let v = v0; v < v1; v++) for (let u = u0; u < u1; u++) {
      const wx = area.x0 + (u + 0.5) / K, wy = area.y0 + (v + 0.5) / K, dx = wx - e.x, dy = wy - e.y;
      const a = (dx * cr - dy * sr) / (e.rx + gr), b = (dx * sr + dy * cr) / (e.ry + gr), wb = e.wob ? wobAt(e, Math.atan2(b, a)) : 1, q = (a * a + b * b) / (wb * wb);
      if (q <= 1) f((v * w + u) * 4, wx, wy, q, dx, dy);
    }
  };
  if (d.pin && d.slope) box(d.green, 2.5, (i, x, y) => { const gg = greenGrad(d, x, y); shade(i, 1 + clamp(-(gg.x * LX + gg.y * LY) * 7, -0.14, 0.14)); });
  g.putImageData(img, 0, 0);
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
  paintTurf(c, d, area, K);
  c.setTransform(1, 0, 0, 1, 0, 0);
  finishTurf(cv, d, area, K, fade);
  return { cv, area };
}
// the whole hole at drone resolution; the green and around it sharp enough for the putting view
// phones (iPhone Safari especially) cap total canvas memory, so there only the two most recent holes
// keep their textures; a desktop keeps them all
const turfKept = [];
function turfFor(d) {
  if (d._turf) return d._turf;
  turfKept.push(d);
  if (touchMode) while (turfKept.length > 2) { const old = turfKept.shift(); old._turf = null; }
  let area;
  if (d.isRange) { const e = d.island; area = { x0: e.x - e.rx - 10, y0: e.y - e.ry - 10, w: e.rx * 2 + 20, h: e.ry * 2 + 20 }; }
  else { const b = d.bounds, m = TURF_MARGIN; area = { x0: b.x0 - m, y0: b.y0 - m, w: b.x1 - b.x0 + 2 * m, h: b.y1 - b.y0 + 2 * m }; }
  const t = { all: buildTurf(d, area, d.isRange ? 6 : 5) };
  if (d.green) {
    const r = Math.max(d.green.rx, d.green.ry) + 30;
    t.green = buildTurf(d, { x0: d.green.x - r, y0: d.green.y - r, w: r * 2, h: r * 2 }, 24, 8);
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

// paint every hole in the background soon after loading, so a new hole never stutters
setTimeout(() => [RANGE, ...HOLES].slice(0, touchMode ? 2 : 4).forEach((d, i) => setTimeout(() => turfFor(d), 250 * i)), 400);
// and the home course's whole map, which every hole shows around it
setTimeout(() => { if (HOLES[0].world) courseTurf(HOLES[0].world); }, touchMode ? 2400 : 1600);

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
