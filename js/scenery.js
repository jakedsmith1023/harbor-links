'use strict';
// Scenery: a mountain lake in Maine at golden hour. The sky and the old, rounded, wooded mountains behind
// every view, the range island in the lake, spruce and birch, the other golfers on the range, and the
// quiet lake on the home screen.

const HORIZON = 150;
// Mountains: soft rounded profiles worn down by time, in three ranges far to near, blue with distance and
// dark with spruce up close; haze gathers toward the water. `off` turns them with the golfer's aim.
// Painted into a cache, since they only change when the view turns.
function hash1(i) { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
function vnoise(x) { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return lerp(hash1(i), hash1(i + 1), u) * 2 - 1; }
function ridge(x, seed, amp) {
  const broad = 0.5 + 0.5 * vnoise(x / 260 + seed * 17.3), hills = vnoise(x / 95 + seed * 5.7), knolls = vnoise(x / 38 + seed * 2.1);
  return amp * (0.22 + 0.62 * Math.pow(broad, 1.3) + 0.12 * hills + 0.03 * knolls);
}
const MOUNTAINS = [
  { seed: 1.3, amp: 105, lift: 0, top: '#a3adc4', base: '#b9b8c8', haze: '#d6c3c0' },
  { seed: 4.1, amp: 70, lift: -6, top: '#73859a', base: '#8d97a8', haze: '#b9b2bc' },
  { seed: 7.7, amp: 38, lift: -14, top: '#3d5550', base: '#33463f', haze: '#7d8a8c', spruce: true },
];
const mtnCache = new Map();
function drawMountains(x0, w, base, scale = 1, off = 0) {
  const key = `${Math.round(x0)}|${Math.round(w)}|${Math.round(base)}|${scale.toFixed(3)}|${Math.round(off)}|${RS}`;
  let cv = mtnCache.get(key);
  if (!cv) {
    cv = paintMountains(Math.ceil(w) + 2, Math.ceil(base) + 4, base, scale, off - x0 / scale);
    mtnCache.set(key, cv);
    if (mtnCache.size > 6) mtnCache.delete(mtnCache.keys().next().value);
  }
  ctx.drawImage(cv, x0, 0, cv.width / cv.rs, cv.height / cv.rs);
}
function paintMountains(w, h, base, scale, off) {
  const cv = document.createElement('canvas'); cv.width = Math.ceil(w * RS); cv.height = Math.ceil(h * RS); cv.rs = RS;
  const g = cv.getContext('2d'), step = 2;
  g.scale(RS, RS);
  for (const L of MOUNTAINS) {
    const top = [], X = x => x / scale + off;
    // 0.21: a real skyline: the broad shapes, then rock and shoulders breaking up the line (finer the farther)
    for (let x = 0; x <= w + step; x += step) { const xx = X(x), fine = L.spruce ? 0 : L.amp * (0.035 * vnoise(xx / 13 + L.seed * 3.3) + 0.014 * vnoise(xx / 4.6 + L.seed * 9.1));
      top.push(base - L.lift * scale - (ridge(xx, L.seed, L.amp) + fine) * scale); }
    const minTop = Math.min(...top);
    g.beginPath(); g.moveTo(0, base + 2); top.forEach((y, i) => g.lineTo(i * step, y)); g.lineTo(w + step, base + 2); g.closePath();
    const fill = g.createLinearGradient(0, minTop, 0, base); fill.addColorStop(0, L.top); fill.addColorStop(1, L.base);
    g.fillStyle = fill; g.fill();
    g.save(); g.beginPath(); g.moveTo(0, base + 2); top.forEach((y, i) => g.lineTo(i * step, y)); g.lineTo(w + step, base + 2); g.closePath(); g.clip();
    // 0.27: real relief: a rough height for every point of the slope (ridges and gullies running down from the crest),
    // lit by the low sun on the right, so spurs catch a warm edge and the gullies between them fall into cool shade
    const n = top.length;
    if (!L.spruce) {
      const q = 3, cw = Math.ceil(w / q), ch = Math.ceil((base - minTop) / q), rc = document.createElement('canvas'); rc.width = cw; rc.height = Math.max(1, ch);
      const rg = rc.getContext('2d'), im = rg.createImageData(cw, Math.max(1, ch)), D = im.data;
      const rid = (x, y) => 1 - Math.abs(smooth(x, y)), hgt = (x, d) => { const wx = x + smooth(x / 60 + L.seed, d / 50) * 26; return rid(wx / 46 + d / 150 + L.seed * 7, d / 120) * 1 + rid(wx / 19 - d / 90, d / 60 + L.seed) * 0.42 + rid(wx / 8 + d / 50, d / 24) * 0.16; };
      for (let i = 0; i < cw; i++) { const x = i * q, tp = top[Math.min(n - 1, Math.round(x / step))], ti = Math.min(n - 1, Math.round(x / step)), sl = (top[Math.min(n - 1, ti + 9)] - top[Math.max(0, ti - 9)]) / (18 * step);
        for (let j = 0; j < ch; j++) { const d = minTop + j * q - tp; if (d < -q) continue; const xx = X(x), dd = Math.max(0, d) / scale;
          const l = clamp((hgt(xx - 2.2, dd) - hgt(xx + 2.2, dd)) * 3.4 + sl * 0.7, -1, 1) * (1 - 0.55 * clamp((minTop + j * q - minTop) / (base - minTop), 0, 1)), o = (j * cw + i) * 4;
          if (l > 0) { D[o] = 255; D[o + 1] = 218; D[o + 2] = 182; D[o + 3] = l * 120; } else { D[o] = 38; D[o + 1] = 46; D[o + 2] = 82; D[o + 3] = -l * 105; } } }
      rg.putImageData(im, 0, 0); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(rc, 0, minTop, cw * q, ch * q);
    } else {                                           // the near ridge is spruce all the way along its crest
      for (let i = 0; i < n; i++) {
        const x = i * step + (hash1(i * 1.7) - 0.5) * 1.6, th = (3.5 + hash1(i * 7.3) * 5 + 2 * Math.max(0, vnoise(i / 9 + 3))) * scale, wd = th * (0.26 + hash1(i * 2.9) * 0.1);
        g.fillStyle = hash1(i * 4.1) < 0.5 ? '#2f453f' : '#344c45';
        g.beginPath(); g.moveTo(x - wd, top[i] + 2); g.lineTo(x, top[i] - th); g.lineTo(x + wd, top[i] + 2); g.fill();
        g.fillStyle = 'rgba(255,210,160,0.16)'; g.beginPath(); g.moveTo(x, top[i] - th); g.lineTo(x + wd, top[i] + 2); g.lineTo(x + wd * 0.2, top[i] + 2); g.fill();
      }
    }
    const hz = g.createLinearGradient(0, minTop, 0, base);
    hz.addColorStop(0, L.haze + '00'); hz.addColorStop(0.6, L.haze + '30'); hz.addColorStop(1, L.haze + 'a0');
    g.fillStyle = hz; g.fillRect(0, minTop - 10, w + step, base - minTop + 12);
    g.restore();
  }
  return cv;
}
function drawSky(y0, y1, x0 = VIEW.x0, w = viewW()) {
  const g = ctx.createLinearGradient(0, y0, 0, y1);
  g.addColorStop(0, '#4d6394'); g.addColorStop(0.28, '#7a83aa'); g.addColorStop(0.55, '#c4a0a2'); g.addColorStop(0.8, '#efc08e'); g.addColorStop(1, '#ffdba0');
  ctx.fillStyle = g; ctx.fillRect(x0, y0, w, y1 - y0);
  drawClouds(x0, y0, w, y1 - y0);
}
// 0.21: thin evening cloud: long soft streaks lit warm from beneath, painted once into a cache
const cloudCache = new Map();
function drawClouds(x0, y0, w, h) {
  if (h < 30) return;
  const key = `${Math.round(x0)}|${Math.round(y0)}|${Math.round(w)}|${Math.round(h)}|${RS}`;
  let cv = cloudCache.get(key);
  if (!cv) {
    cv = document.createElement('canvas'); cv.width = Math.ceil(w * RS); cv.height = Math.ceil(h * RS);
    const g = cv.getContext('2d'); g.scale(RS, RS);
    const R = treeRng(Math.round(x0) * 7 + 11), sc = h / 160;
    for (let k = 0; k < 26; k++) {
      const cy = h * (0.12 + 0.62 * R()), cx = R() * w, len = (60 + R() * 170) * Math.max(0.5, sc), th = (2 + R() * 5) * Math.max(0.5, sc), low = cy / h;
      for (let j = 0; j < 7; j++) {
        const x = cx + (R() - 0.5) * len * 0.8, y = cy + (R() - 0.5) * th * 1.6, rx = len * (0.18 + R() * 0.25), ry = th * (0.6 + R() * 0.6);
        const gr = g.createRadialGradient(x, y, 0, x, y, rx); const a = (0.1 + 0.12 * R()) * (0.5 + low);
        gr.addColorStop(0, low > 0.5 ? `rgba(255,214,176,${a})` : `rgba(236,214,222,${a})`); gr.addColorStop(1, 'rgba(255,220,190,0)');
        g.save(); g.translate(x, y); g.scale(1, ry / rx); g.translate(-x, -y); g.fillStyle = gr; g.fillRect(x - rx, y - rx, rx * 2, rx * 2); g.restore();
      }
    }
    cloudCache.set(key, cv); if (cloudCache.size > 6) cloudCache.delete(cloudCache.keys().next().value);
  }
  ctx.drawImage(cv, x0, y0, w, h);
}
// 0.21: the low sun: a hot white core with a soft warm rim, a wide bloom and a faint halo round it
function drawSun(x, y, r = 22) {
  const b = ctx.createRadialGradient(x, y, r * 0.5, x, y, r * 8);
  b.addColorStop(0, 'rgba(255,236,196,0.55)'); b.addColorStop(0.15, 'rgba(255,222,170,0.3)'); b.addColorStop(0.45, 'rgba(255,206,150,0.1)'); b.addColorStop(1, 'rgba(255,200,150,0)');
  ctx.fillStyle = b; ctx.fillRect(x - r * 8, y - r * 8, r * 16, r * 16);
  const c = ctx.createRadialGradient(x, y, 0, x, y, r * 1.15);
  c.addColorStop(0, '#fffef8'); c.addColorStop(0.62, '#fff8e2'); c.addColorStop(0.86, '#ffe7b6'); c.addColorStop(1, 'rgba(255,226,170,0)');
  ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, r * 1.15, 0, 7); ctx.fill();
}
// the backdrop behind the isometric view: sky, sun, mountains, then lake (range) or pine forest (course)
function drawBackdrop(now, lake) {
  const X0 = VIEW.x0, VW = viewW();
  drawSky(VIEW.y0, HORIZON + 10);
  const wet = typeof weather === 'object' && (weather.k === 'rain' || weather.k === 'cloudy');
  if (!wet) drawSun(640, HORIZON - 50, 17);      // (low, just above the hills; no sun through the cloud)
  drawMountains(X0, VW, HORIZON + 4);
  if (lake) {
    const g = ctx.createLinearGradient(0, HORIZON, 0, H);
    g.addColorStop(0, '#9fb3c6'); g.addColorStop(0.15, '#5f86a0'); g.addColorStop(1, '#25495e');
    ctx.fillStyle = g; ctx.fillRect(X0, HORIZON, VW, VIEW.y1 - HORIZON);
    ctx.strokeStyle = '#ffe6b02a'; ctx.lineWidth = 1.5;
    const t = now / 1000;
    for (let r = 0; r < 16; r++) {
      const y = HORIZON + 8 + r * r * 1.9, x = X0 + (r * 137 + t * (6 + r)) % (VW + 200) - 100, len = 30 + r * 6;
      line({ x, y }, { x: x + len, y });
    }
    ctx.fillStyle = '#ffe2a822'; ctx.fillRect(600, HORIZON + 2, 80, 3);     // the sun on the water
  } else {
    ctx.fillStyle = '#3f5232'; ctx.fillRect(X0, HORIZON, VW, VIEW.y1 - HORIZON);
    drawTreeLine(X0, VIEW.x1, HORIZON + 6);
  }
}
// 0.21: the far edge of the woods: two rows of spruce of every height, each a stack of drooping tiers, the
// back row softer and bluer with distance, the front lit warm on the side toward the sun
function spruceShape(x, b, h, w, k) {
  ctx.beginPath(); ctx.moveTo(x, b - h);
  const tiers = 4 + (k % 3);
  for (let t = 1; t <= tiers; t++) { const f = t / tiers, y = b - h + h * f * 0.92, ww = w * (0.25 + 0.75 * f); ctx.lineTo(x + ww, y); if (t < tiers) ctx.lineTo(x + ww * 0.45, y - h * 0.05); }
  ctx.lineTo(x + w * 0.12, b); ctx.lineTo(x - w * 0.12, b);
  for (let t = tiers; t >= 1; t--) { const f = t / tiers, y = b - h + h * f * 0.92, ww = w * (0.25 + 0.75 * f); if (t < tiers) ctx.lineTo(x - ww * 0.45, y - h * 0.05); ctx.lineTo(x - ww, y); }
  ctx.closePath(); ctx.fill();
}
function drawTreeLine(x0, x1, base) {
  for (const [row, col, sz, gap] of [[0, '#4d6458', 0.75, 7], [1, '#2c4436', 1, 9]]) {
    for (let x = Math.floor(x0 / gap) * gap - 12; x < x1 + 20; x += gap) {
      const k = Math.floor(x / gap) + row * 101, j = hash1(k * 1.31), xx = x + (j - 0.5) * gap * 0.8;
      const h = (12 + 13 * hash1(k * 2.7) + 6 * Math.max(0, vnoise(x / 60 + row * 5))) * sz, w = h * (0.2 + 0.07 * hash1(k * 5.3)), b = base + row * 3 + hash1(k * 9.1) * 2;
      ctx.fillStyle = col; spruceShape(xx, b, h, w, k);
      if (row) { ctx.fillStyle = 'rgba(255,206,150,0.13)'; ctx.beginPath(); ctx.moveTo(xx, b - h); ctx.lineTo(xx + w, b - 2); ctx.lineTo(xx + w * 0.2, b - 2); ctx.fill(); }
    }
  }
}
// the range island: its reflection, an earthy shore, then grass
function drawIsland(d) {
  const shore = islandPts(Object.assign({}, d.island, { rx: d.island.rx + 3, ry: d.island.ry + 3 })).map(p => iso(p.x, p.y));
  const drop = 5 * cam.S;
  ctx.save(); ctx.globalAlpha = 0.25; fillPts(shore.map(p => ({ x: p.x, y: p.y + drop * 2.2 })), '#10202a'); ctx.restore();
  fillPts(shore.map(p => ({ x: p.x, y: p.y + drop })), '#6b4a2e');
  fillPts(shore, '#cdb48a');
}

/* ---------- trees ----------
   Each kind of tree is painted once into a sprite (trunk at the bottom middle), lit from the upper left:
   lodgepole pines and spruce in tiers of drooping boughs, and aspens with round leafy clumps (one
   variant turned gold). The views stretch a sprite to the tree's height and canopy width. */
const TREE_SW = 192, TREE_SH = 384, treeSprites = {};
function treeRng(seed) { let s = seed * 9301 + 49297; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
/* 0.27: redrawn. A spruce is a stack of real boughs, each a feathered fan of needles drooping from the trunk: the
   lower and farther ones deep and cool, the upper ones catching the low sun on the right. A birch (the 'aspen')
   is a white trunk under a crown built of leaf masses, each shaded as a ball, with a leafy, uneven edge. */
function paintPine(g, v) {
  const R = treeRng(v + 1), cx = TREE_SW / 2, slim = PINE_SLIM[v];
  const pal = [['#14291f', '#1f3d2b', '#31583a', '#4d7a48', '#86a55f'], ['#152c24', '#224332', '#355f42', '#53814f', '#8dab66'],
    ['#15271b', '#213a26', '#345233', '#527040', '#8b9c58'], ['#183026', '#264a36', '#3b6848', '#5a8a56', '#95b26c']][v];
  const tk = g.createLinearGradient(cx - 5, 0, cx + 5, 0); tk.addColorStop(0, '#2c2019'); tk.addColorStop(0.6, '#5b4433'); tk.addColorStop(1, '#8a6a4c');
  g.fillStyle = tk; g.beginPath(); g.moveTo(cx - 5.5, TREE_SH); g.lineTo(cx - 1.2, TREE_SH * 0.1); g.lineTo(cx + 1.2, TREE_SH * 0.1); g.lineTo(cx + 5.5, TREE_SH); g.fill();
  g.lineCap = 'round';
  const tiers = 19;
  for (let i = 0; i < tiers; i++) {
    const t = i / (tiers - 1), y = lerp(TREE_SH * 0.9, TREE_SH * 0.045, t), hw = ((TREE_SW / 2 - 5) * slim * Math.pow(1 - t, 0.82) + 4) * (0.86 + 0.2 * R()), drop = hw * 0.32 + 9;
    // the shade under this ring of boughs
    g.fillStyle = pal[0]; g.beginPath(); g.moveTo(cx, y - drop * 1.3);
    g.quadraticCurveTo(cx - hw * 0.55, y - drop * 0.2, cx - hw * 0.94, y + drop * 0.55);
    const m = Math.max(4, Math.round(hw / 6)); for (let k = 0; k <= m; k++) { const f = -0.94 + 1.88 * k / m; g.lineTo(cx + hw * f, y + drop * (0.5 + 0.25 * (1 - f * f)) + (k % 2 ? 4 : -2)); }
    g.quadraticCurveTo(cx + hw * 0.55, y - drop * 0.2, cx, y - drop * 1.3); g.fill();
    // boughs, back to front, each a fan of fine needles
    const n = Math.max(7, Math.round(hw / 3.6));
    for (let k = 0; k < n; k++) {
      const f = (k + 0.5) / n * 2 - 1 + (R() - 0.5) * 0.12, ex = cx + hw * f * (0.92 + 0.12 * R()), ey = y + drop * (0.15 + 0.5 * f * f) + drop * 0.35 * (1 - Math.abs(f)) + (R() - 0.5) * 4, bx = cx + hw * f * 0.12, by = y - drop * (0.95 - 0.2 * Math.abs(f));
      const lit = clamp(0.54 + f * 0.4 + (R() - 0.5) * 0.24 + t * 0.12, 0, 1), ci = 1 + Math.min(2, Math.floor(lit * 2.99));
      const st = 9;
      for (let q = 1; q <= st; q++) {
        const u = q / st, px = lerp(bx, ex, u), py = lerp(by, ey, u * u * 0.55 + u * 0.45), nl = (3 + hw * 0.085) * (1.15 - 0.55 * u);
        g.strokeStyle = pal[ci]; g.lineWidth = 1.5; g.beginPath();
        const dx = (ex - bx) / hw; g.moveTo(px, py); g.lineTo(px + dx * nl - nl * 0.55, py + nl * 0.8); g.moveTo(px, py); g.lineTo(px + dx * nl + nl * 0.55, py + nl * 0.8); g.moveTo(px, py); g.lineTo(px + dx * nl * 1.3, py + nl * 0.55); g.stroke();
        if (lit > 0.45 && u > 0.3) { g.strokeStyle = pal[4]; g.globalAlpha = Math.min(0.9, (lit - 0.45) * 1.7); g.lineWidth = 1.2; g.beginPath(); g.moveTo(px, py - 1); g.lineTo(px + dx * nl + nl * 0.4, py + nl * 0.4 - 1); g.stroke(); g.globalAlpha = 1; }
      }
    }
  }
  g.strokeStyle = pal[2]; g.lineWidth = 2; g.beginPath(); g.moveTo(cx, TREE_SH * 0.06); g.lineTo(cx, 2); g.stroke();
}
function paintAspen(g, v) {
  const R = treeRng(v + 11), cx = TREE_SW / 2, gold = v === 3;
  const pal = gold ? ['#74501a', '#a87722', '#d29c2e', '#ecc04e', '#fbe08a'] : [['#2c4a24', '#446b2f', '#62903d', '#86b152', '#b9d478'], ['#29472a', '#3f6632', '#5b8840', '#7da853', '#afcc76'], ['#314d24', '#4c722f', '#6c9740', '#93b655', '#c5da80']][v];
  const limb = (x0, y0, x1, y1, w) => { const q = g.createLinearGradient(x0 - w, 0, x0 + w, 0); q.addColorStop(0, '#a29c92'); q.addColorStop(0.5, '#e6e1d6'); q.addColorStop(1, '#fbf7ec'); g.strokeStyle = q; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo((x0 + x1) / 2 + (x1 - x0) * 0.2, (y0 + y1) / 2, x1, y1); g.stroke(); };
  limb(cx, TREE_SH * 0.5, cx - 34, TREE_SH * 0.3, 3.4); limb(cx, TREE_SH * 0.54, cx + 36, TREE_SH * 0.33, 3.4);
  limb(cx - 1, TREE_SH + 4, cx + 1, TREE_SH * 0.3, 8.5);
  g.fillStyle = '#38322c'; for (let k = 0; k < 11; k++) { const y = TREE_SH * (0.6 + 0.036 * k + 0.012 * R()), w = 2 + R() * 4, sd = R() < 0.5; g.beginPath(); g.ellipse(cx + (sd ? -4 + w / 2 : 4 - w / 2), y, w / 1.6, 1 + R() * 0.7, 0, 0, 7); g.fill(); }
  const ccy = TREE_SH * 0.345, crx = TREE_SW * 0.4, cry = TREE_SH * 0.3, mass = [];
  for (let k = 0; k < 24; k++) { const a = k * 2.39996 + v, rr = Math.sqrt((k + 0.4) / 24); mass.push({ x: cx + Math.cos(a) * crx * rr * 0.8, y: ccy + Math.sin(a) * cry * rr * 0.84 + 6, r: 17 + R() * 11 }); }
  mass.sort((p, q) => q.y - p.y);                    // the lowest first: the crown's top sits over them
  for (const m of mass) {
    const hi = clamp(0.5 + (m.x - cx) / crx * 0.28 - (m.y - ccy) / cry * 0.34, 0, 1);
    for (let k = 0; k < 150; k++) {                  // leaves: dark below and left, light where the sun lands
      const a = R() * 6.283, rr = Math.sqrt(R()), dx = Math.cos(a) * rr, dy = Math.sin(a) * rr, x = m.x + dx * m.r * 1.12, y = m.y + dy * m.r * 0.95;
      const l = clamp(hi * 0.62 + dx * 0.2 - dy * 0.34 + 0.12 + (R() - 0.5) * 0.2, 0, 0.999), ci = Math.floor(l * 5);
      g.fillStyle = pal[ci]; g.beginPath(); g.ellipse(x, y, 2.2 + R() * 1.8, 1.5 + R() * 1.1, a, 0, 7); g.fill();
    }
  }
}
// each sprite keeps half- and quarter-size copies, so a small, far tree is as clean as a near one
function treeSprite(kind, v, h = 1e4) {
  const key = kind + v; let m = treeSprites[key];
  if (!m) {
    const cv = document.createElement('canvas'); cv.width = TREE_SW; cv.height = TREE_SH;
    (kind === 'aspen' ? paintAspen : paintPine)(cv.getContext('2d'), v);
    m = treeSprites[key] = [cv];
    for (let k = 1; k < 4; k++) { const c = document.createElement('canvas'), p = m[k - 1]; c.width = p.width / 2; c.height = p.height / 2; const q = c.getContext('2d'); q.imageSmoothingQuality = 'high'; q.drawImage(p, 0, 0, c.width, c.height); m.push(c); }
  }
  return m[h > TREE_SH * 0.6 ? 0 : h > TREE_SH * 0.3 ? 1 : h > TREE_SH * 0.13 ? 2 : 3];
}
// 0.20: the same trees seen from straight above (the putting view): a pine is a star of layered boughs, darker
// at the tips and catching the light toward the top-left round its leader; an aspen a round crown of leafy clumps
const topSprites = {};
function topTreeSprite(kind, v) {
  const key = kind + v; if (topSprites[key]) return topSprites[key];
  const S = 256, c = document.createElement('canvas'); c.width = c.height = S;
  const g = c.getContext('2d'), m = S / 2, R = treeRng(v + (kind === 'aspen' ? 71 : 31)); g.lineCap = 'round';
  if (kind === 'aspen') {
    const pal = v === 3 ? ['#74501a', '#a87722', '#d29c2e', '#ecc04e', '#fbe08a'] : [['#2c4a24', '#446b2f', '#62903d', '#86b152', '#b9d478'], ['#29472a', '#3f6632', '#5b8840', '#7da853', '#afcc76'], ['#314d24', '#4c722f', '#6c9740', '#93b655', '#c5da80']][v % 3], mass = [];
    for (let k = 0; k < 26; k++) { const a = k * 2.39996, rr = Math.sqrt((k + 0.3) / 26) * 0.76; mass.push({ x: m + Math.cos(a) * m * rr, y: m + Math.sin(a) * m * rr, r: 22 + R() * 13, d: rr }); }
    mass.sort((p, q) => q.d - p.d);
    for (const q of mass) for (let k = 0; k < 130; k++) {
      const a = R() * 6.283, rr = Math.sqrt(R()), dx = Math.cos(a) * rr, dy = Math.sin(a) * rr, x = q.x + dx * q.r, y = q.y + dy * q.r;
      const l = clamp(0.5 - ((q.x - m) + (q.y - m)) / m * 0.16 - (dx + dy) * 0.2 - q.d * 0.16 + (R() - 0.5) * 0.18, 0, 0.999);
      g.fillStyle = pal[Math.floor(l * 5)]; g.beginPath(); g.ellipse(x, y, 3 + R() * 2.4, 2 + R() * 1.4, a, 0, 7); g.fill(); }
  } else {
    const pal = [['#14291f', '#1f3d2b', '#31583a', '#4d7a48', '#7d9f5c'], ['#152c24', '#224332', '#355f42', '#53814f', '#86a663'], ['#15271b', '#213a26', '#345233', '#527040', '#839556'], ['#183026', '#264a36', '#3b6848', '#5a8a56', '#8cab68']][v % 4];
    // rings of boughs from the widest up to the leader, each bough a feather of needles running out from the trunk
    for (let tier = 0; tier < 7; tier++) {
      const rad = m * (0.97 - tier * 0.125), n = 19 - tier, rot = R() * 6.283;
      g.fillStyle = pal[0]; g.globalAlpha = 0.55; g.beginPath(); g.arc(m + 3, m + 3, rad * 0.5, 0, 7); g.fill(); g.globalAlpha = 1;
      for (let k = 0; k < n; k++) {
        const a = rot + (k + (R() - 0.5) * 0.4) / n * 6.283, len = rad * (0.88 + R() * 0.14), ca = Math.cos(a), sa = Math.sin(a), l0 = 0.4 - (ca + sa) * 0.22 + tier * 0.05;
        for (let q = 2; q <= 16; q++) { const u = q / 16, x = m + ca * len * u, y = m + sa * len * u, nl = (6 + rad * 0.2) * (1.1 - 0.7 * u);
          [-1, 1].forEach(sd => { const b2 = a + sd * 0.75, l = clamp(l0 + (R() - 0.5) * 0.2 - sd * (ca - sa) * 0.08, 0, 0.999);
            g.strokeStyle = pal[Math.floor(l * 5)]; g.lineWidth = 2.1; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(b2) * nl, y + Math.sin(b2) * nl); g.stroke(); }); }
      }
    }
    g.fillStyle = pal[4]; g.beginPath(); g.arc(m - 1, m - 1, 4, 0, 7); g.fill();
  }
  return (topSprites[key] = c);
}
function drawTopTree(t, c, r) {
  const spr = topTreeSprite(t.kind || 'pine', t.v || 0), w = r * (t.kind === 'aspen' ? 2.5 : 2.35);
  ell(c.x + r * 0.55, c.y + r * 0.45, w * 0.46, w * 0.44, '#0b140a55');       // the shadow on the ground
  ctx.imageSmoothingEnabled = true; ctx.drawImage(spr, c.x - w / 2, c.y - w / 2, w, w);
}
// b: the trunk's foot on screen, top: the tree's top, r: canopy radius on screen; t: the tree (kind, variant)
function drawPine(b, top, r, t) {
  const kind = (t && t.kind) || 'pine', v = t ? (t.v || 0) : 0, h = b.y - top.y, w = r * (kind === 'aspen' ? 2.9 : 2.6);
  if (h < 2) return;
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(treeSprite(kind, v, h * RS * BOARD.s), b.x - w / 2, top.y, w, h);
}

/* ---------- other golfers on the range ---------- */
const npcs = [-46, -31, -16, 16, 31, 46].map((x, i) => ({ x, y: -2 + (i % 2) * 2, next: 0, shot: null, swing: 0, col: ['#d9643a', '#3f7d9c', '#c9a34a', '#6a8d4f', '#9a5a8a', '#e0d2b0'][i] }));
function resetNpcs(now) { npcs.forEach(n => { n.next = now + 1500 + Math.random() * 9000; n.shot = null; }); }
function updateNpcs(now) {
  for (const n of npcs) {
    if (now >= n.next) {
      const carry = 110 + Math.random() * 160, s = { start: { x: n.x, y: n.y }, dir: (Math.random() - 0.5) * 0.12, a: (Math.random() - 0.5) * 0.3,
        carry, apex: 24 + Math.random() * 10, drift: 0, T: 1100 + carry * 5.5, t0: now };
      applyWind(s);
      n.shot = s; n.swing = now; n.next = now + 7000 + Math.random() * 11000;
      Sound.tock(0.12);
    }
    if (n.shot && now - n.shot.t0 > n.shot.T + 4000) n.shot = null;
  }
}
function drawNpcs(now) {
  npcs.forEach((n, i) => {
    n.look = n.look || randomLook(i * 37 + 5, 'Golfer');
    const t = now - n.swing, dn = dance(now, i * 0.7), ph = t < 0 ? 0 : t < 2600 ? -easeOut(clamp(t / 420, 0, 1)) * clamp((2600 - t) / 500, 0, 1) : n.next - now < 1100 ? Math.sin(clamp((1100 - (n.next - now)) / 800, 0, 1) * Math.PI / 2) * (n.next - now < 300 ? Math.max(0, (n.next - now) / 300) : 1) : 0;
    const p = stanceFor(n.x, n.y, 0), b = iso(p.x, p.y), S = figPx();
    figureAt(p.x, p.y, 0, n.look, dn ? 0 : ph, S, dn ? { at: { x: b.x + dn.sway * S * 0.06, y: b.y - dn.hop * S * 0.3 }, wave: dn.sway } : undefined);
  });
}
// their shots are faint and thin, so yours always stands out
function drawNpcTrails(now) {
  ctx.lineCap = 'round';
  for (const n of npcs) {
    const s = n.shot;
    if (!s) continue;
    const t = now - s.t0, u = Math.min(1, uAt(Math.min(1, t / s.T))), fade = t > s.T ? Math.max(0, 1 - (t - s.T) / 4000) : 1;
    ctx.globalAlpha = 0.22 * fade; ctx.strokeStyle = '#fff6e0'; ctx.lineWidth = 1.5; ctx.beginPath();
    for (let i = 0; i <= 30; i++) { const p = airAt(s, u * i / 30), q = iso(p.x, p.y, p.h); i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y); }
    ctx.stroke();
    const p = airAt(s, u), q = iso(p.x, p.y, p.h);
    ctx.globalAlpha = 0.5 * fade; ell(q.x, q.y, 2.2, 2.2, '#fff6e0');
  }
  ctx.globalAlpha = 1; ctx.lineCap = 'butt';
}

// firelight: a soft warm glow from the edges
function drawWarmth() {
  const cx = (VIEW.x0 + VIEW.x1) / 2, cy = (VIEW.y0 + VIEW.y1) / 2, R = Math.hypot(viewW(), viewH()) / 2;
  const g = ctx.createRadialGradient(cx, cy, R * 0.45, cx, cy, R * 1.05);
  g.addColorStop(0, 'rgba(255,170,90,0)'); g.addColorStop(1, 'rgba(70,30,10,0.22)');
  fillView(g);
  fillView('rgba(255,160,80,0.03)');
}

/* ---------- home: a still lake under the mountains, simple and calm ---------- */
let homeStill = null;
function paintHomeStill() {
  const X0 = Math.floor(VIEW.x0), Y0 = Math.floor(Math.min(0, VIEW.y0)), Y1 = Math.ceil(Math.max(H, VIEW.y1)), w = Math.ceil(VIEW.x1) - X0;
  const cv = document.createElement('canvas'); cv.width = Math.round(w * RS); cv.height = Math.round((Y1 - Y0) * RS);
  Object.assign(cv, { rs: RS, x0: X0, y0: Y0, y1: Y1, w });
  const g = cv.getContext('2d');
  g.scale(RS, RS); g.translate(-X0, -Y0);
  const sky = g.createLinearGradient(0, Y0, 0, 300);
  sky.addColorStop(0, '#34466a'); sky.addColorStop(0.5, '#8a8ca8'); sky.addColorStop(0.85, '#e2b493'); sky.addColorStop(1, '#f3d2a6');
  g.fillStyle = sky; g.fillRect(X0, Y0, w, 300 - Y0);
  const sun = g.createRadialGradient(W / 2, 292, 6, W / 2, 292, 190); sun.addColorStop(0, '#fff3d4'); sun.addColorStop(0.15, '#ffe0b080'); sun.addColorStop(1, '#ffd09000');
  g.fillStyle = sun; g.fillRect(W / 2 - 200, 100, 400, 200);
  const lake = g.createLinearGradient(0, 300, 0, Y1);
  lake.addColorStop(0, '#dcc0a2'); lake.addColorStop(0.12, '#8f97a8'); lake.addColorStop(0.55, '#4d5e76'); lake.addColorStop(1, '#2a3850');
  g.fillStyle = lake; g.fillRect(X0, 300, w, Y1 - 300);
  return cv;
}
// the far shore: a dark, even line of spruce, and its reflection
function drawShoreline(base, flip) {
  ctx.save();
  if (flip) { ctx.translate(0, base * 2); ctx.scale(1, -1); ctx.globalAlpha = 0.35; }
  ctx.fillStyle = '#2c3d3b'; ctx.fillRect(VIEW.x0, base - 3, viewW(), 4);
  for (const [gap, col, sz, k0] of [[6, '#47605a', 0.85, 900], [8, '#263b36', 1.1, 0]])        // 0.27: spruces of every size, the back row paler
    for (let k = Math.floor(VIEW.x0 / gap) - 2; k * gap < VIEW.x1 + gap; k++) {
      const q = k + k0, h = (7 + hash1(q * 1.7) * 11 + 5 * Math.max(0, vnoise(k * gap / 70 + k0))) * sz; ctx.fillStyle = col; spruceShape(k * gap + (hash1(q * 3.1) - 0.5) * gap, base, h, h * (0.2 + 0.07 * hash1(q * 5.3)), Math.abs(q)); }
  ctx.restore();
}
function drawHome(now) {
  const t = now / 1000;
  if (!homeStill || homeStill.rs !== RS || homeStill.x0 !== Math.floor(VIEW.x0) || homeStill.y0 !== Math.floor(Math.min(0, VIEW.y0)) || homeStill.y1 !== Math.ceil(Math.max(H, VIEW.y1)) || homeStill.w !== Math.ceil(VIEW.x1) - Math.floor(VIEW.x0)) homeStill = paintHomeStill();
  ctx.drawImage(homeStill, homeStill.x0, homeStill.y0, homeStill.w, homeStill.y1 - homeStill.y0);
  const X0 = VIEW.x0, VW = viewW();
  drawMountains(X0, VW, 300, 1.15, 40);
  ctx.save(); ctx.globalAlpha = 0.28; ctx.translate(0, 600); ctx.scale(1, -1); drawMountains(X0, VW, 300, 1.15, 40); ctx.restore();
  drawShoreline(301, false); drawShoreline(301, true);
  // the sun's path on the water, and a few slow, soft ripples
  for (let i = 0; i < 14; i++) { const y = 308 + i * i * 1.1, w = 60 - i * 3 + Math.sin(t * 1.5 + i) * 6; ctx.fillStyle = `rgba(255,226,180,${0.3 - i * 0.018})`; ctx.fillRect(W / 2 - w / 2 + Math.sin(t * 0.8 + i) * 3, y, w, 1.5); }
  ctx.strokeStyle = '#fff2dc12'; ctx.lineWidth = 1;
  for (let r = 0; r < 14; r++) { const y = 322 + r * r * 1.4, x = X0 + (r * 173 + t * 5) % (VW + 200) - 100; line({ x, y }, { x: x + 40 + r * 8, y }); }
  if (screen === 'home') {
    ctx.textAlign = 'center'; ctx.fillStyle = '#00000040';
    ctx.font = `600 72px ${FONT}`; ctx.fillText('Tempo Tees', W / 2 + 1.5, 130);
    ctx.fillStyle = '#fbf2e2'; ctx.fillText('Tempo Tees', W / 2, 128);
    ctx.font = `600 13px ${FONT_UI}`; ctx.fillStyle = '#fbf2e2cc';
    if ('letterSpacing' in ctx) ctx.letterSpacing = '5px';
    ctx.fillText('A TEMPO GOLF GAME', W / 2, 162);
    if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
  } else fillView('#0c0e14b0');
}
// 0.18: a small, real-looking trout: a tapered body, forked tail and fins, olive back fading to a pale belly,
// a faint pink band and a few dark speckles
function drawTrout(x, y, len, ang, bellyUp, alpha = 1) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang); if (bellyUp !== (Math.cos(ang) < 0)) ctx.scale(1, -1);
  ctx.globalAlpha = alpha;
  const L = len / 2, h = len * 0.13;
  // tail: forked, on a narrow wrist
  ctx.fillStyle = '#5f6d4c'; ctx.beginPath(); ctx.moveTo(-L * 0.78, 0); ctx.lineTo(-L * 1.12, -h * 1.15); ctx.quadraticCurveTo(-L * 0.98, 0, -L * 1.12, h * 1.15); ctx.closePath(); ctx.fill();
  // fins: dorsal on top, a little pelvic below
  ctx.beginPath(); ctx.moveTo(-L * 0.05, -h * 0.9); ctx.lineTo(-L * 0.28, -h * 1.55); ctx.lineTo(-L * 0.38, -h * 0.8); ctx.fill();
  ctx.fillStyle = '#c9b796'; ctx.beginPath(); ctx.moveTo(-L * 0.1, h * 0.85); ctx.lineTo(-L * 0.28, h * 1.35); ctx.lineTo(-L * 0.34, h * 0.75); ctx.fill();
  // body: a spindle, blunt at the head, thin at the tail
  const body = () => { ctx.beginPath(); ctx.moveTo(L, 0); ctx.bezierCurveTo(L * 0.9, -h * 1.15, L * 0.1, -h * 1.15, -L * 0.8, -h * 0.28);
    ctx.lineTo(-L * 0.8, h * 0.28); ctx.bezierCurveTo(L * 0.1, h * 1.1, L * 0.9, h * 1.05, L, 0); ctx.closePath(); };
  const gr = ctx.createLinearGradient(0, -h, 0, h);
  if (bellyUp) { gr.addColorStop(0, '#efe6d2'); gr.addColorStop(1, '#c8bda4'); }
  else { gr.addColorStop(0, '#4f5e3e'); gr.addColorStop(0.45, '#8f9a72'); gr.addColorStop(0.62, '#d9b3a0'); gr.addColorStop(1, '#efe8d8'); }
  ctx.fillStyle = gr; body(); ctx.fill();
  if (!bellyUp && len > 5) {
    ctx.save(); body(); ctx.clip();
    ctx.fillStyle = '#2a2a1e99';
    for (let i = 0; i < 7; i++) { const sx = L * (0.55 - i * 0.2), sy = -h * (0.55 - (i % 2) * 0.25); ctx.fillRect(sx, sy, Math.max(0.5, len * 0.022), Math.max(0.5, len * 0.022)); }
    ctx.restore();
  }
  ell(L * 0.68, -h * 0.18, Math.max(0.5, len * 0.028), Math.max(0.5, len * 0.028), '#15120c');   // the eye
  ctx.restore(); ctx.globalAlpha = 1;
}
function ripple(x, y, k, size) {          // k: 0..1 through the ripple
  ctx.strokeStyle = `rgba(255,246,224,${0.5 * (1 - k)})`; ctx.lineWidth = 1.2;
  for (const f of [1, 0.6]) { ctx.beginPath(); ctx.ellipse(x, y, size * k * f + 1, size * k * f * 0.4 + 0.5, 0, 0, 7); ctx.stroke(); }
}
// a jump: up out of the water in an arc and back in, with a ripple at each end
function drawJump(j, now, at) {
  const k = (now - j.t0) / j.dur;
  if (k < 0) return;
  const p0 = at(0), p1 = at(1);
  if (!p0 || !p1) return;
  const pos = q => ({ x: lerp(p0.x, p1.x, q), y: lerp(p0.y, p1.y, q) - j.hpx * 4 * q * (1 - q) });
  if (k < 1) { const a = pos(k), b = pos(k + 0.02); drawTrout(a.x, a.y, j.len, Math.atan2(b.y - a.y, b.x - a.x), false); }
  if (k < 1.2) ripple(p0.x, p0.y, clamp(k / 1.2, 0, 1), j.len * 1.4);
  if (k > 0.95 && k < 2.4) ripple(p1.x, p1.y, clamp((k - 0.95) / 1.4, 0, 1), j.len * 1.6);
}

// range: trout jump now and then out in the lake; a ball in the lake knocks one silly
const fish = { jumps: [], next: 0, stunned: [] };
function updateFish(now) {
  if (now > fish.next) {
    fish.next = now + 2500 + Math.random() * 6000;
    for (let tries = 0; tries < 8; tries++) {
      const sx = 230 + Math.random() * 640, sy = HORIZON + 25 + Math.random() * (H - HORIZON - 60), w = isoInv(sx, sy);
      if (lieAt(RANGE, w.x, w.y) !== 'water' || inIsland(Object.assign({}, RANGE.island, { rx: RANGE.island.rx + 12, ry: RANGE.island.ry + 12 }), w.x, w.y)) continue;
      const a = Math.random() * Math.PI * 2;
      fish.jumps.push({ x: w.x, y: w.y, dx: Math.cos(a) * 3, dy: Math.sin(a) * 3, t0: now, dur: 700 + Math.random() * 300, hpx: 7 + Math.random() * 6, len: 7 + Math.random() * 3 });
      break;
    }
  }
  fish.jumps = fish.jumps.filter(j => now - j.t0 < j.dur * 2.5);
  fish.stunned = fish.stunned.filter(f => now < f.gone);
}
// a trout knocked silly by a ball: small, the size of the ones that jump
const FISH_LEN = 7;
function stunFish(p, now) {
  const out = Math.atan2(p.x - RANGE.island.x, p.y - RANGE.island.y);       // swims away from the island
  const wake = now + 6500 + Math.random() * 2500;
  fish.stunned.push({ x: p.x, y: p.y, t0: now + 600, wake, gone: wake + 3200, dir: out + (Math.random() - 0.5) * 0.8 });
}
function drawFish(now) {
  for (const j of fish.jumps) drawJump(j, now, k => iso(j.x + j.dx * k, j.y + j.dy * k));
  for (const f of fish.stunned) {
    if (now < f.t0) continue;
    const t = (now - f.t0) / 1000, base = iso(f.x, f.y);
    if (now < f.wake) {                                    // floats up belly-up, bobbing, seeing stars
      const rise = Math.min(1, t / 0.8), bob = Math.sin(t * 2.2) * 1.5;
      ripple(base.x, base.y + 1, (t % 1.6) / 1.6, 10);
      drawTrout(base.x, base.y - 1 + bob * 0.5, FISH_LEN, Math.sin(t * 0.9) * 0.15, true, rise);
    } else {
      const w = (now - f.wake) / 1000;
      if (w < 0.7) {                                     // wakes with a start: wiggles, then flips over
        const flip = w > 0.45;
        drawTrout(base.x + Math.sin(w * 60) * 1.5, base.y - 1, FISH_LEN, Math.sin(w * 40) * 0.3, !flip);
      } else {                                           // and off it goes
        const s = w - 0.7, d = 10 * s + 6 * s * s, p = iso(f.x + Math.sin(f.dir) * d, f.y + Math.cos(f.dir) * d);
        const ahead = iso(f.x + Math.sin(f.dir) * (d + 1), f.y + Math.cos(f.dir) * (d + 1));
        const ang = Math.atan2(ahead.y - p.y, ahead.x - p.x);
        drawTrout(p.x, p.y + Math.min(3, s * 1.5), FISH_LEN * 0.9, ang + Math.sin(s * 25) * 0.25, false, clamp(1 - s / 2.5, 0, 1));
        ripple(p.x, p.y + 1, (s * 2) % 1, 8);
      }
    }
  }
}

/* ---------- fog ----------
   A morning fog over the course: the mountains go soft, the far ground fades into a pale bank so you
   can't see far past the hole you're on, and slow wisps drift across. Drawn over the ground and trees,
   under the aim line, the ball and the HUD. */
const FOG = '222,216,206';      // (warmed by the low sun)
function drawFog(now) {
  const X0 = VIEW.x0, VW = viewW();
  // one gradient from the top of the sky down past the horizon: thickest where the land meets the sky
  const top = VIEW.y0, bot = HORIZON + 250, at = y => clamp((y - top) / (bot - top), 0, 1);
  const g = ctx.createLinearGradient(0, top, 0, bot);
  [[top, 0], [HORIZON - 70, 0.05], [HORIZON - 18, 0.22], [HORIZON + 2, 0.62], [HORIZON + 40, 0.48], [HORIZON + 105, 0.2], [HORIZON + 175, 0.05], [bot, 0]]     // 0.22: light over the hills, but thick where the land meets them, so the course fades into the distance
    .forEach(([y, a]) => g.addColorStop(at(y), `rgba(${FOG},${a})`));
  ctx.fillStyle = g; ctx.fillRect(X0, top, VW, bot - top);
  // drifting wisps, thicker toward the back
  for (let i = 0; i < 6; i++) {
    const y = HORIZON + 18 + i * 34, sp = 0.004 + 0.002 * (i % 3), wide = 190 + 40 * (i % 2);
    const x = X0 - wide + ((i * 211 + now * sp) % (VW + 2 * wide));
    ctx.save(); ctx.translate(x, y); ctx.scale(1, 0.18);
    const r = ctx.createRadialGradient(0, 0, 0, 0, 0, wide);
    r.addColorStop(0, `rgba(${FOG},${0.2 - i * 0.03})`); r.addColorStop(1, `rgba(${FOG},0)`);
    ctx.fillStyle = r; ctx.fillRect(-wide, -wide, 2 * wide, 2 * wide);
    ctx.restore();
  }
}
/* ---------- weather on screen ----------
   Rain: a grey cast and slanting streaks that lean with the wind. Overcast: a flat grey light. Sun: a
   faint warm glow. Drawn over the course, under the HUD. */
function drawWeather(now) {
  const w = typeof weather === 'object' ? weather.k : 'fair', X0 = VIEW.x0, Y0 = VIEW.y0, VW = viewW(), VH = viewH();
  if (w === 'cloudy' || w === 'rain') { ctx.fillStyle = w === 'rain' ? 'rgba(60,72,84,0.28)' : 'rgba(110,118,124,0.16)'; ctx.fillRect(X0, Y0, VW, VH); }
  if (w === 'sunny') { const g = ctx.createRadialGradient(X0 + VW * 0.75, Y0, 0, X0 + VW * 0.75, Y0, VW * 0.8); g.addColorStop(0, 'rgba(255,226,160,0.16)'); g.addColorStop(1, 'rgba(255,226,160,0)'); ctx.fillStyle = g; ctx.fillRect(X0, Y0, VW, VH); }
  if (w !== 'rain') return;
  // 0.20: the rain slants the way the wind blows across the screen, through the camera, not the world
  let sx = Math.sin(wind.dir);
  if (typeof game !== 'undefined' && game.view === 'putt' && game.def) { const p = game.def.pin, a = td(p.x, p.y), b = td(p.x + Math.sin(wind.dir), p.y + Math.cos(wind.dir)), L = Math.hypot(b.x - a.x, b.y - a.y) || 1; sx = (b.x - a.x) / L; }
  else if (typeof cam !== 'undefined') { const a = iso(cam.bx, cam.by), b = iso(cam.bx + Math.sin(wind.dir), cam.by + Math.cos(wind.dir)), L = Math.hypot(b.x - a.x, b.y - a.y) || 1; sx = (b.x - a.x) / L; }
  const lean = clamp(sx * wind.mph / 20, -0.6, 0.6), n = perfLow ? 70 : 150;
  ctx.strokeStyle = 'rgba(210,222,235,0.45)'; ctx.lineWidth = 1; ctx.beginPath();
  for (let i = 0; i < n; i++) {
    const sp = 0.55 + (i * 37 % 11) / 22, len = 9 + (i * 13 % 7);
    const y = Y0 + ((i * 97.3 + now * sp) % (VH + 40)) - 20, x = X0 + ((i * 151.7 + (y - Y0) * lean) % VW + VW) % VW;
    ctx.moveTo(x, y); ctx.lineTo(x + lean * len, y + len);
  }
  ctx.stroke();
}

/* ---------- golf carts and the clubhouse ----------
   Drawn as little boxes in the isometric view: each side face is a quad through iso(), painted far to near. */
function isoBox(x, y, a, u0, u1, v0, v1, h0, h1, top, side, dark) {
  const fx = Math.sin(a), fy = Math.cos(a), rx = Math.cos(a), ry = -Math.sin(a);
  const P = (u, v, h) => iso(x + rx * u + fx * v, y + ry * u + fy * v, h);
  const quad = (pts, col) => { ctx.fillStyle = col; ctx.beginPath(); pts.forEach((q, k) => k ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y)); ctx.closePath(); ctx.fill(); };
  const faces = [[[u0, v0], [u1, v0]], [[u1, v0], [u1, v1]], [[u1, v1], [u0, v1]], [[u0, v1], [u0, v0]]].map(([[a1, b1], [a2, b2]], k) => {
    const pts = [P(a1, b1, h0), P(a2, b2, h0), P(a2, b2, h1), P(a1, b1, h1)];
    return { pts, y: (pts[0].y + pts[1].y) / 2, col: k % 2 ? side : dark };
  }).sort((p, q) => p.y - q.y);
  faces.forEach(f => quad(f.pts, f.col));
  quad([P(u0, v0, h1), P(u1, v0, h1), P(u1, v1, h1), P(u0, v1, h1)], top);
}
const CART_COLS = [['#fbf8ef', '#e6e1d2', '#c4bdab', '#2f6a3a'], ['#fbf8ef', '#e6e1d2', '#c4bdab', '#e9dfc6'],
  ['#2f4437', '#26372d', '#1b2820', '#1f2a24'], ['#fbf8ef', '#e6e1d2', '#c4bdab', '#c8452f']];     // the marshal's dark cart; the cart girl's red canopy
const CART_K = FIG_K;        // drawn at the same scale as the golfers (see FIG_K)
// 0.27: a proper cart: wheels with hubs, a sloped front, a bench and seat back, the posts, a windscreen and a canopy
function drawCart(t) {
  const [top, side, dk, roof] = CART_COLS[t.col || 0], K = CART_K, s = cam.S * K;
  const fx = Math.sin(t.a), fy = Math.cos(t.a), rx = Math.cos(t.a), ry = -Math.sin(t.a);
  const at = (u, v, h) => iso(t.x + (rx * u + fx * v) * K, t.y + (ry * u + fy * v) * K, h * K);
  const b = iso(t.x, t.y);
  fillPts([at(-0.7, -1.35, 0), at(0.75, -1.35, 0), at(1.35, -0.9, 0), at(1.35, 1.5, 0), at(0.8, 1.45, 0), at(-0.7, 1.35, 0)], '#141d0c4d');
  const box = (u0, u1, v0, v1, h0, h1, c0, c1, c2) => isoBox(t.x, t.y, t.a, u0 * K, u1 * K, v0 * K, v1 * K, h0 * K, h1 * K, c0, c1, c2);
  const wheels = [[-0.62, -0.82], [0.62, -0.82], [-0.62, 0.86], [0.62, 0.86]].map(([u, v]) => at(u, v, 0.24)).sort((p, q) => p.y - q.y);
  const wheel = w => { ell(w.x, w.y, 0.36 * s, 0.4 * s, '#191a1a'); ell(w.x, w.y, 0.17 * s, 0.2 * s, '#cfcabc'); };
  wheel(wheels[0]); wheel(wheels[1]);
  box(-0.6, 0.6, -1.2, 1.2, 0.26, 0.52, mix(top, '#000000', 0.3), mix(side, '#000000', 0.35), mix(dk, '#000000', 0.35));       // the floor pan
  const parts = [[0.4, () => box(-0.6, 0.6, 0.55, 1.25, 0.5, 0.92, top, side, dk)], [-0.4, () => { box(-0.58, 0.58, -0.62, 0.02, 0.5, 0.82, '#d9c9a4', '#bfae88', '#a59470'); box(-0.58, 0.58, -0.74, -0.58, 0.8, 1.24, '#e2d3b0', '#c9b892', '#ad9c78'); }],
    [-1, () => { box(-0.6, 0.6, -1.25, -0.74, 0.5, 0.84, top, side, dk); if (t.role !== 'bev') [-0.28, 0.28].forEach((u, i) => { box(u - 0.17, u + 0.17, -1.14, -0.82, 0.84, 1.42, '#2c3036', i ? '#30527c' : '#7c2f2a', '#1c1f24');
      ctx.strokeStyle = '#cfd6da'; ctx.lineWidth = Math.max(0.5, 0.05 * s); [-0.09, 0, 0.09].forEach(q => line(at(u + q, -0.98, 1.42), at(u + q * 1.4, -0.98, 1.68))); }); }]];
  parts.sort((p, q) => at(0, p[0], 0).y - at(0, q[0], 0).y).forEach(p => p[1]());
  if (t.role) { const hd = at(-0.28, -0.3, 1.5), bd0 = at(-0.28, -0.34, 0.82), bd1 = at(-0.28, -0.34, 1.26); ctx.lineCap = 'round'; ctx.strokeStyle = t.role === 'bev' ? '#f2efe6' : '#c9b23a'; ctx.lineWidth = 0.42 * s; line(bd0, bd1); ctx.lineCap = 'butt'; ell(hd.x, hd.y, 0.19 * s, 0.21 * s, '#dcae88'); ell(hd.x, hd.y - 0.09 * s, 0.21 * s, 0.13 * s, t.role === 'bev' ? '#c8452f' : '#f2efe6'); }
  if (t.role === 'bev') { box(-0.52, 0.52, -1.7, -1.2, 0.5, 1.2, '#4b8fd2', '#3b7fc4', '#2a639c'); }     // the drinks cooler on the back
  fillPts([at(-0.56, 0.62, 0.92), at(0.56, 0.62, 0.92), at(0.56, 0.5, 1.8), at(-0.56, 0.5, 1.8)], '#dcecf23a');      // the windscreen
  ctx.strokeStyle = '#3b3f3c'; ctx.lineWidth = Math.max(0.7, 0.07 * s);
  [[-0.57, 0.62, 0.5], [0.57, 0.62, 0.5], [-0.57, -0.76, -0.76], [0.57, -0.76, -0.76]].forEach(([u, v, v1]) => line(at(u, v, 0.86), at(u, v1, 1.84)));
  box(-0.7, 0.7, -1.02, 0.78, 1.82, 1.94, roof, mix(roof, '#000000', 0.16), mix(roof, '#000000', 0.3));   // the canopy
  fillPts([at(-0.6, -0.92, 1.95), at(0.1, -0.92, 1.95), at(0.1, 0.68, 1.95), at(-0.6, 0.68, 1.95)], '#ffffff22');
  wheel(wheels[2]); wheel(wheels[3]);
  if (t.role === 'marshal') { const p0 = at(0.6, -1, 1.95), p1 = at(0.6, -1, 2.9); ctx.strokeStyle = '#ddd'; line(p0, p1); fillPts([p1, at(0.6, -1.6, 2.75), at(0.6, -1, 2.6)], '#f2c230'); }   // a little flag
}
// 0.27: the clubhouse: white clapboard under a pitched cedar-shingle roof with a brick chimney, lit windows, and a
// covered porch on the course side
function drawClubhouse(hs) {
  const fx = Math.sin(hs.a), fy = Math.cos(hs.a), rx = Math.cos(hs.a), ry = -Math.sin(hs.a), s = cam.S;
  const at = (u, v, h) => iso(hs.x + rx * u + fx * v, hs.y + ry * u + fy * v, h), toward = (u, v) => at(u, v, 0).y > at(0, 0, 0).y;
  fillPts([at(-18, -11, 0), at(20, -11, 0), at(27, -4, 0), at(27, 13, 0), at(20, 13, 0), at(-14, 11, 0)], '#141d0c45');
  const wall = (p, q, h0, h1, col) => { fillPts([at(...p, h0), at(...q, h0), at(...q, h1), at(...p, h1)], col);
    if (s > 0.9) { ctx.strokeStyle = 'rgba(70,64,50,0.13)'; ctx.lineWidth = 0.6; for (let h = h0 + 0.7; h < h1; h += 0.7) line(at(...p, h), at(...q, h)); } };
  const win = (p, q, f, w, h0, h1, col = '#ffdf9c') => { const P = (g, h) => at(lerp(p[0], q[0], g), lerp(p[1], q[1], g), h); fillPts([P(f - w * 1.25, h0 - 0.3), P(f + w * 1.25, h0 - 0.3), P(f + w * 1.25, h1 + 0.3), P(f - w * 1.25, h1 + 0.3)], '#fffdf4'); fillPts([P(f - w, h0), P(f + w, h0), P(f + w, h1), P(f - w, h1)], col);
    ctx.strokeStyle = '#fffdf4'; ctx.lineWidth = Math.max(0.5, 0.16 * s); line(P(f, h0), P(f, h1)); line(P(f - w, (h0 + h1) / 2), P(f + w, (h0 + h1) / 2)); };
  const U = 16, V = 8, E0 = 6, RH = 12.5, ends = [[U, -1], [-U, 1]].filter(([u]) => toward(u, 0)), sides = [V, -V].filter(v => toward(0, v));
  sides.forEach(v => { const p = [-U, v], q = [U, v]; wall(p, q, 0, E0, v > 0 ? '#e6e0d0' : '#f3eee1'); [0.12, 0.27, 0.73, 0.88].forEach(f => win(p, q, f, 0.035, 1.8, 4.6)); win(p, q, 0.5, 0.045, 0, 4.4, '#2f5a3c'); });
  ends.forEach(([u]) => { const p = [u, -V], q = [u, V]; wall(p, q, 0, E0, '#d8d1bf'); fillPts([at(u, -V, E0), at(u, V, E0), at(u, 0, RH - 0.4)], '#d8d1bf'); [0.28, 0.72].forEach(f => win(p, q, f, 0.09, 1.8, 4.6)); win(p, q, 0.5, 0.07, 7, 9.2); });
  // the roof's two slopes, the far one first
  const O = 1.4, slope = v => { const e = v * (V + O), P = [at(-U - O, e, E0 - 0.6), at(U + O, e, E0 - 0.6), at(U + O, 0, RH), at(-U - O, 0, RH)]; fillPts(P, toward(0, v) ? '#6d4a37' : '#57392b');
    if (s > 0.8) { ctx.strokeStyle = 'rgba(30,18,10,0.2)'; ctx.lineWidth = 0.7; for (let k = 1; k < 9; k++) { const f = k / 9; line(at(-U - O, e * (1 - f), lerp(E0 - 0.6, RH, f)), at(U + O, e * (1 - f), lerp(E0 - 0.6, RH, f))); } }
    ctx.strokeStyle = '#fffdf4'; ctx.lineWidth = Math.max(0.7, 0.28 * s); line(P[0], P[1]); ends.forEach(([u]) => { const w = u + Math.sign(u) * O; line(at(w, e, E0 - 0.6), at(w, 0, RH)); }); };
  [1, -1].sort((p, q) => at(0, p, 0).y - at(0, q, 0).y).forEach(slope);
  isoBox(hs.x, hs.y, hs.a, -9, -6.4, -1.3, 1.3, RH - 2, RH + 2.6, '#8f5a48', '#a5684f', '#7c4a3a');
  // the porch: a deck, white posts and a low roof
  if (toward(0, -V)) {
    isoBox(hs.x, hs.y, hs.a, -13, 13, -12.4, -V, 0, 0.5, '#c0a37c', '#a68a66', '#8f7555');
    ctx.strokeStyle = '#fffdf4'; ctx.lineWidth = Math.max(0.8, 0.42 * s); for (let k = 0; k <= 6; k++) line(at(-12.6 + k * 4.2, -12, 0.5), at(-12.6 + k * 4.2, -12, 4.2));
    fillPts([at(-13.6, -12.8, 4.1), at(13.6, -12.8, 4.1), at(13.6, -V, 5.7), at(-13.6, -V, 5.7)], '#7c5642'); ctx.lineWidth = Math.max(0.7, 0.3 * s); line(at(-13.6, -12.8, 4.1), at(13.6, -12.8, 4.1));
  }
}

/* 0.27: Maine granite: a boulder in a few clean facets, the top catching the low sun, moss at its foot; and a clump
   of reeds with a cattail or two, swaying a little */
function drawRock(b, t) {
  const R = treeRng((t.v || 1) * 17 + 3), r = t.r * cam.S, h = r * (0.75 + R() * 0.35); if (r < 0.8) return;
  ell(b.x + r * 0.45, b.y + r * 0.08, r * 1.35, r * 0.42, '#10180a45');
  const pt = (x, y) => ({ x: b.x + x * r, y: b.y - y * h }), j = () => (R() - 0.5) * 0.14;
  const A = pt(-1, -0.08), B = pt(-0.86 + j(), 0.52 + j()), C = pt(-0.34 + j(), 0.95 + j()), D = pt(0.36 + j(), 0.86 + j()), E = pt(0.9 + j(), 0.42 + j()), F = pt(1, -0.1), G = pt(0.1, -0.24), M = pt(-0.12 + j(), 0.44 + j()), N = pt(0.5 + j(), 0.4 + j());
  fillPts([A, B, C, D, E, F, G], '#8d877e'); fillPts([B, C, D, N, M], '#d5cdc1'); fillPts([D, E, N], '#ece2d0'); fillPts([N, E, F, G], '#b3aaa0'); fillPts([M, N, G], '#9c958b'); fillPts([A, B, M, G], '#77726b');
  if (r > 4) { const q = R(); for (let i = 0; i < 14; i++) { const x = (R() - 0.5) * 1.3, y = R() * 0.7; ctx.fillStyle = i % 3 ? '#5a554e44' : '#c79f9466'; ctx.fillRect(b.x + x * r, b.y - y * h, r * 0.05, r * 0.05); } }
  ctx.fillStyle = '#5f7a3a'; for (let i = 0; i < 7; i++) { const x = b.x + (i / 6 * 2 - 1) * r * 0.95, y = b.y + r * 0.2 * (1 - Math.abs(i / 3 - 1)); ctx.beginPath(); ctx.moveTo(x - r * 0.12, y + 1); ctx.lineTo(x + (R() - 0.5) * r * 0.1, y - r * (0.14 + 0.12 * R())); ctx.lineTo(x + r * 0.12, y + 1); ctx.fill(); }
}
function drawReeds(b, t, now) {
  const R = treeRng((t.v || 1) * 7 + 13), H0 = 1.7 * cam.S * cam.HX, sway = Math.sin(now / 900 + (t.v || 0)) * 0.07;
  const n = Math.round(t.n * 1.6);
  for (let i = 0; i < n; i++) {                      // each a blade that tapers to a point, dark at the foot, sunlit at the tip
    const x = b.x + (R() - 0.5) * cam.S * 2.2, y = b.y + (R() - 0.5) * cam.S * 0.6, hh = H0 * (0.55 + R() * 0.55), lean = (R() - 0.5) * 0.6 + sway, w = Math.max(0.5, cam.S * 0.09), tx = x + lean * hh, ty = y - hh;
    ctx.fillStyle = ['#48642f', '#62803a', '#839a4c', '#a9b064'][Math.floor(R() * 4)];
    ctx.beginPath(); ctx.moveTo(x - w, y); ctx.quadraticCurveTo(x + lean * hh * 0.25 - w, y - hh * 0.6, tx, ty); ctx.quadraticCurveTo(x + lean * hh * 0.25 + w, y - hh * 0.6, x + w, y); ctx.fill();
    if (i % 6 === 2) { ctx.lineCap = 'round'; ctx.strokeStyle = '#6a4526'; ctx.lineWidth = Math.max(1.2, cam.S * 0.24); line({ x: x + lean * hh * 0.86, y: y - hh * 0.9 }, { x: x + lean * hh * 0.95, y: y - hh * 1.06 }); ctx.lineCap = 'butt'; }
  }
}
