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
    for (let x = 0; x <= w + step; x += step) top.push(base - L.lift * scale - ridge(X(x), L.seed, L.amp) * scale);
    const minTop = Math.min(...top);
    g.beginPath(); g.moveTo(0, base + 2); top.forEach((y, i) => g.lineTo(i * step, y)); g.lineTo(w + step, base + 2); g.closePath();
    const fill = g.createLinearGradient(0, minTop, 0, base); fill.addColorStop(0, L.top); fill.addColorStop(1, L.base);
    g.fillStyle = fill; g.fill();
    if (L.spruce) {                                   // the near ridge is all spruce: a soft row of tips
      g.fillStyle = L.top;
      for (let i = 0; i < top.length; i += 2) {
        const x = i * step + hash1(i) * 2, th = (3 + hash1(i * 7) * 4) * scale;
        g.beginPath(); g.moveTo(x - 2 * scale, top[i] + 1); g.lineTo(x, top[i] - th); g.lineTo(x + 2 * scale, top[i] + 1); g.fill();
      }
    }
    g.save(); g.beginPath(); g.moveTo(0, base + 2); top.forEach((y, i) => g.lineTo(i * step, y)); g.lineTo(w + step, base + 2); g.closePath(); g.clip();
    const hz = g.createLinearGradient(0, minTop, 0, base);
    hz.addColorStop(0, L.haze + '00'); hz.addColorStop(0.6, L.haze + '30'); hz.addColorStop(1, L.haze + 'a0');
    g.fillStyle = hz; g.fillRect(0, minTop - 10, w + step, base - minTop + 12);
    g.restore();
  }
  return cv;
}
function drawSky(y0, y1, x0 = VIEW.x0, w = viewW()) {
  const g = ctx.createLinearGradient(0, y0, 0, y1);
  g.addColorStop(0, '#5b6fa0'); g.addColorStop(0.45, '#c9a3a0'); g.addColorStop(0.8, '#f4c58c'); g.addColorStop(1, '#ffdca0');
  ctx.fillStyle = g; ctx.fillRect(x0, y0, w, y1 - y0);
}
// the backdrop behind the isometric view: sky, sun, mountains, then lake (range) or pine forest (course)
function drawBackdrop(now, lake) {
  const X0 = VIEW.x0, VW = viewW();
  drawSky(VIEW.y0, HORIZON + 10);
  const wet = typeof weather === 'object' && (weather.k === 'rain' || weather.k === 'cloudy');
  if (!wet) { ell(640, HORIZON - 30, 90, 90, '#ffe6b033'); ell(640, HORIZON - 30, 40, 40, '#fff0c8'); }      // no sun through the cloud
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
    for (let x = Math.floor(X0 / 14) * 14 - 10; x < VIEW.x1 + 20; x += 14) {   // a far line of pines
      const h = 14 + 8 * Math.abs(Math.sin(x * 0.37));
      ctx.fillStyle = '#2f4a3a'; ctx.beginPath(); ctx.moveTo(x - 7, HORIZON + 6); ctx.lineTo(x, HORIZON + 6 - h); ctx.lineTo(x + 7, HORIZON + 6); ctx.fill();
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
const TREE_SW = 128, TREE_SH = 256, treeSprites = {};
function treeRng(seed) { let s = seed * 9301 + 49297; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
function paintPine(g, v) {
  const R = treeRng(v + 1), cx = TREE_SW / 2, slim = PINE_SLIM[v];
  const pal = [['#1b3324', '#28482f', '#3c6340', '#5f8550'], ['#1d3628', '#2a4d35', '#41694a', '#66905c'],
    ['#1a3021', '#263f2a', '#38593a', '#58784a'], ['#20392a', '#2e5238', '#47704a', '#6e955c']][v];
  g.fillStyle = '#4a3526'; g.fillRect(cx - 3, TREE_SH * 0.62, 6, TREE_SH * 0.38);
  g.fillStyle = '#2e2118'; g.fillRect(cx + 1, TREE_SH * 0.62, 2, TREE_SH * 0.38);
  const tiers = 16;
  for (let i = 0; i < tiers; i++) {
    const t = i / (tiers - 1), y = lerp(TREE_SH * 0.9, TREE_SH * 0.05, t), th = TREE_SH * 0.11 * (1 - 0.5 * t);
    const hw = (TREE_SW / 2 - 3) * slim * Math.pow(1 - t, 0.9) * (0.82 + 0.3 * R()) + 3;
    // the bough's dark underside, drooping at the tips
    g.fillStyle = pal[0]; g.beginPath(); g.moveTo(cx, y - th);
    g.quadraticCurveTo(cx - hw * 0.6, y - th * 0.3, cx - hw, y + th * 0.25);
    for (let k = 0; k <= 8; k++) g.lineTo(cx - hw + (2 * hw) * k / 8, y + th * (0.05 + 0.25 * R()));
    g.quadraticCurveTo(cx + hw * 0.6, y - th * 0.3, cx, y - th); g.fill();
    // needle clumps, lighter where the sun hits (left and top)
    const n = 10 + hw * 1.1;
    for (let k = 0; k < n; k++) {
      const fx = R() * 2 - 1, px = cx + fx * hw * 0.95, py = y - th * (0.75 - Math.abs(fx) * 0.6) * R() + th * 0.1;
      const lit = clamp(0.55 - fx * 0.5 + (R() - 0.5) * 0.5 + t * 0.2, 0, 1);
      g.fillStyle = pal[Math.min(3, Math.floor(lit * 3.6))];
      g.beginPath(); g.ellipse(px, py, 2 + R() * 3, 1.3 + R() * 1.6, (R() - 0.5) * 0.8, 0, 7); g.fill();
    }
  }
  g.strokeStyle = pal[1]; g.lineWidth = 2; g.beginPath(); g.moveTo(cx, TREE_SH * 0.06); g.lineTo(cx, 0); g.stroke();
}
function paintAspen(g, v) {
  const R = treeRng(v + 11), cx = TREE_SW / 2, gold = v === 3;
  const pal = gold ? ['#8a6418', '#c08f22', '#e0b23c', '#f3d572'] : [['#3d5f28', '#5a8236', '#7aa246', '#a3c46a'], ['#34552a', '#4f7834', '#6f9a44', '#98bb64'], ['#45662c', '#66903a', '#86ad4c', '#b0cc76']][v];
  // pale trunk with dark knots, a couple of limbs
  g.fillStyle = '#d8d2c2'; g.fillRect(cx - 3.5, TREE_SH * 0.45, 7, TREE_SH * 0.55);
  g.fillStyle = '#9b958a'; g.fillRect(cx + 1.5, TREE_SH * 0.45, 2, TREE_SH * 0.55);
  g.fillStyle = '#3a3530'; for (let k = 0; k < 7; k++) g.fillRect(cx - 3.5, TREE_SH * (0.55 + 0.06 * k + 0.02 * R()), 4 + R() * 3, 1.6);
  g.strokeStyle = '#bdb6a6'; g.lineWidth = 2.5;
  [[-1, 0.5], [1, 0.42], [-1, 0.36]].forEach(([sd, f]) => { g.beginPath(); g.moveTo(cx, TREE_SH * (f + 0.1)); g.lineTo(cx + sd * TREE_SW * 0.22, TREE_SH * f); g.stroke(); });
  // leafy clumps inside a lumpy crown, back to front: soft shading, then a scatter of leaves that breaks the outline
  const ccy = TREE_SH * 0.36, crx = TREE_SW * 0.42, cry = TREE_SH * 0.31, clumps = [];
  for (let k = 0; k < 70; k++) { const a = R() * 6.283, rr = Math.sqrt(R()); clumps.push({ x: cx + Math.cos(a) * crx * rr * (0.75 + 0.2 * Math.sin(a * 3 + v)), y: ccy + Math.sin(a) * cry * rr * 0.85, r: 5 + R() * 6 }); }
  clumps.sort((a, b) => a.y - b.y);
  const litOf = (x, y) => clamp(0.55 - (x - cx) / crx * 0.4 - (y - ccy) / cry * 0.35, 0, 1);
  for (const c of clumps) {
    const lit = litOf(c.x, c.y), i = Math.min(2, Math.floor(lit * 2.99));
    g.fillStyle = pal[i]; g.beginPath(); g.arc(c.x, c.y, c.r, 0, 7); g.fill();
    g.fillStyle = pal[i + 1]; g.globalAlpha = 0.55; g.beginPath(); g.arc(c.x - c.r * 0.3, c.y - c.r * 0.3, c.r * 0.55, 0, 7); g.fill(); g.globalAlpha = 1;
  }
  for (let k = 0; k < 420; k++) {
    const a = R() * 6.283, rr = Math.pow(R(), 0.6), x = cx + Math.cos(a) * crx * rr * 1.02, y = ccy + Math.sin(a) * cry * rr * 0.95;
    const lit = clamp(litOf(x, y) + (R() - 0.5) * 0.45, 0, 1);
    g.fillStyle = pal[Math.min(3, Math.floor(lit * 3.99))];
    g.beginPath(); g.ellipse(x, y, 1.6 + R() * 1.4, 1 + R(), a, 0, 7); g.fill();
  }
}
function treeSprite(kind, v) {
  const key = kind + v;
  if (treeSprites[key]) return treeSprites[key];
  const cv = document.createElement('canvas'); cv.width = TREE_SW; cv.height = TREE_SH;
  (kind === 'aspen' ? paintAspen : paintPine)(cv.getContext('2d'), v);
  return (treeSprites[key] = cv);
}
// b: the trunk's foot on screen, top: the tree's top, r: canopy radius on screen; t: the tree (kind, variant)
function drawPine(b, top, r, t) {
  const kind = (t && t.kind) || 'pine', v = t ? (t.v || 0) : 0, h = b.y - top.y, w = r * (kind === 'aspen' ? 2.9 : 2.6);
  if (h < 2) return;
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(treeSprite(kind, v), b.x - w / 2, top.y, w, h);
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
    const b0 = iso(n.x - 1.5, n.y), S = cam.S, h = 11 * S * 0.9, dn = dance(now, i * 0.7);
    const b = dn ? { x: b0.x + dn.sway * 1.2 * S, y: b0.y - dn.hop * 4 * S } : b0;
    ell(b0.x, b0.y, 3 * S, 1.4 * S, "#00000030");
    ctx.strokeStyle = '#2a1a10'; ctx.lineWidth = Math.max(1.5, S); ctx.lineCap = 'round';
    line({ x: b.x - 1.2 * S, y: b.y }, { x: b.x, y: b.y - h * 0.45 }); line({ x: b.x + 1.2 * S, y: b.y }, { x: b.x, y: b.y - h * 0.45 });
    ctx.strokeStyle = n.col; ctx.lineWidth = Math.max(2, 1.6 * S); line({ x: b.x, y: b.y - h * 0.45 }, { x: b.x, y: b.y - h * 0.85 });
    ell(b.x, b.y - h * 0.95, 1.4 * S, 1.4 * S, '#e9c9a4');
    const st = (now - n.swing) / 600;
    let ang = st < 1 ? 1.2 - 3.4 * Math.sin(Math.min(1, st) * Math.PI / 2) : -2.2;
    if (dn) ang = -Math.PI / 2 + Math.sin(dn.ph) * 0.9;            // club up, waving it on the beat
    ctx.strokeStyle = '#cfc6b6'; ctx.lineWidth = 1;
    const sh = { x: b.x, y: b.y - h * 0.8 };
    line(sh, { x: sh.x + Math.cos(ang) * h * 0.75, y: sh.y + Math.sin(ang) * h * 0.75 });
    ctx.lineCap = 'butt';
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
  for (let x = Math.floor(VIEW.x0 / 5) * 5 - 5, i = 0; x < VIEW.x1 + 5; x += 5, i++) {
    const h = 6 + hash1(x * 0.37) * 9;
    ctx.beginPath(); ctx.moveTo(x - 3, base); ctx.lineTo(x, base - h); ctx.lineTo(x + 3, base); ctx.fill();
  }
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
function drawTrout(x, y, len, ang, bellyUp, alpha = 1) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang); if (bellyUp !== (Math.cos(ang) < 0)) ctx.scale(1, -1);
  ctx.globalAlpha = alpha;
  const h = len * 0.36;
  ctx.fillStyle = '#7d8f6a'; ctx.beginPath(); ctx.moveTo(-len * 0.45, 0); ctx.lineTo(-len * 0.75, -h * 0.8); ctx.lineTo(-len * 0.72, h * 0.8); ctx.fill();   // tail
  ctx.fillStyle = bellyUp ? '#f3ead8' : '#8c9e74'; ctx.beginPath(); ctx.ellipse(0, 0, len / 2, h / 2, 0, 0, 7); ctx.fill();
  ctx.fillStyle = bellyUp ? '#e8d9bd' : '#e7dcc4'; ctx.beginPath(); ctx.ellipse(0, h * 0.18, len * 0.42, h * 0.26, 0, 0, Math.PI); ctx.fill();
  ctx.fillStyle = '#e88a7a'; ctx.fillRect(-len * 0.32, -h * 0.05, len * 0.6, h * 0.14);                                                                 // rainbow stripe
  if (bellyUp) { ctx.strokeStyle = '#24160c'; ctx.lineWidth = 1.2; const ex = len * 0.3, ey = h * 0.08, r = len * 0.05; line({ x: ex - r, y: ey - r }, { x: ex + r, y: ey + r }); line({ x: ex - r, y: ey + r }, { x: ex + r, y: ey - r }); }
  else ell(len * 0.3, -h * 0.08, len * 0.045, len * 0.045, '#24160c');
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
      fish.jumps.push({ x: w.x, y: w.y, dx: Math.cos(a) * 3, dy: Math.sin(a) * 3, t0: now, dur: 700 + Math.random() * 300, hpx: 22 + Math.random() * 12, len: 18 + Math.random() * 6 });
      break;
    }
  }
  fish.jumps = fish.jumps.filter(j => now - j.t0 < j.dur * 2.5);
  fish.stunned = fish.stunned.filter(f => now < f.gone);
}
// a trout knocked silly by a ball: small, the size of the ones that jump
const FISH_LEN = 13;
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
      ripple(base.x, base.y + 1, (t % 1.6) / 1.6, 18);
      drawTrout(base.x, base.y - 1 + bob * 0.5, FISH_LEN, Math.sin(t * 0.9) * 0.15, true, rise);
      for (let i = 0; i < 3; i++) {
        const a = t * 3 + i * 2.09, sx = base.x + Math.cos(a) * 8, sy = base.y - 10 + Math.sin(a) * 3;
        ctx.fillStyle = '#ffd07a'; ctx.globalAlpha = rise; star(sx, sy, 2.2, a); ctx.globalAlpha = 1;
      }
    } else {
      const w = (now - f.wake) / 1000;
      if (w < 0.7) {                                     // wakes with a start: wiggles, then flips over
        const flip = w > 0.45;
        drawTrout(base.x + Math.sin(w * 60) * 1.5, base.y - 1, FISH_LEN, Math.sin(w * 40) * 0.3, !flip);
        ctx.font = `900 12px ${FONT}`; ctx.textAlign = 'center'; ctx.fillStyle = '#ffd07a'; ctx.fillText('!', base.x, base.y - 12 - w * 8);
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
const FOG = '214,219,211';
function drawFog(now) {
  const X0 = VIEW.x0, VW = viewW();
  // one gradient from the top of the sky down past the horizon: thickest where the land meets the sky
  const top = VIEW.y0, bot = HORIZON + 250, at = y => clamp((y - top) / (bot - top), 0, 1);
  const g = ctx.createLinearGradient(0, top, 0, bot);
  [[top, 0], [HORIZON - 70, 0.25], [HORIZON - 15, 0.75], [HORIZON + 5, 0.95], [HORIZON + 45, 0.8], [HORIZON + 110, 0.4], [HORIZON + 180, 0.12], [bot, 0]]
    .forEach(([y, a]) => g.addColorStop(at(y), `rgba(${FOG},${a})`));
  ctx.fillStyle = g; ctx.fillRect(X0, top, VW, bot - top);
  // drifting wisps, thicker toward the back
  for (let i = 0; i < 6; i++) {
    const y = HORIZON + 18 + i * 34, sp = 0.004 + 0.002 * (i % 3), wide = 190 + 40 * (i % 2);
    const x = X0 - wide + ((i * 211 + now * sp) % (VW + 2 * wide));
    ctx.save(); ctx.translate(x, y); ctx.scale(1, 0.18);
    const r = ctx.createRadialGradient(0, 0, 0, 0, 0, wide);
    r.addColorStop(0, `rgba(${FOG},${0.32 - i * 0.045})`); r.addColorStop(1, `rgba(${FOG},0)`);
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
  const lean = clamp(Math.sin(wind.dir) * wind.mph / 20, -0.6, 0.6), n = perfLow ? 70 : 150;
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
const CART_COLS = [['#f3f0e6', '#d9d4c4', '#b9b3a1', '#2f6a3a'], ['#f3f0e6', '#d9d4c4', '#b9b3a1', '#c8b484']];
const CART_K = 2.4;          // drawn bigger than life, like the golfers, so they read at a distance
function drawCart(t) {
  const [top, side, dark, roof] = CART_COLS[t.col || 0], K = CART_K, s = Math.max(1, cam.S) * K;
  const b = iso(t.x, t.y);
  ell(b.x + 2 * s, b.y + 0.6 * s, 3.2 * s, 1.2 * s, '#1a240f40');                  // its shadow
  const fx = Math.sin(t.a), fy = Math.cos(t.a), rx = Math.cos(t.a), ry = -Math.sin(t.a);
  const at = (u, v, h) => iso(t.x + (rx * u + fx * v) * K, t.y + (ry * u + fy * v) * K, h * K);
  [[-0.6, -0.8], [0.6, -0.8], [-0.6, 0.85], [0.6, 0.85]].forEach(([u, v]) => { const w = at(u, v, 0.2); ell(w.x, w.y, 0.35 * s, 0.35 * s, '#1c1c1c'); });
  const box = (u0, u1, v0, v1, h0, h1, c0, c1, c2) => isoBox(t.x, t.y, t.a, u0 * K, u1 * K, v0 * K, v1 * K, h0 * K, h1 * K, c0, c1, c2);
  box(-0.62, 0.62, -1.2, 1.2, 0.25, 0.8, top, side, dark);                                     // the body
  box(-0.5, 0.5, -0.9, -0.2, 0.8, 1.15, '#3a3a36', '#2c2c28', '#24241f');                     // the seat back
  ctx.strokeStyle = '#4a4a44'; ctx.lineWidth = Math.max(1, 0.12 * s);
  [[-0.55, 0.7], [0.55, 0.7], [-0.55, -1.1], [0.55, -1.1]].forEach(([u, v]) => line(at(u, v, 0.8), at(u, v, 1.85)));
  box(-0.7, 0.7, -1.25, 0.85, 1.85, 1.95, roof, mix(roof, '#000000', 0.2), mix(roof, '#000000', 0.3));   // the canopy
}
// the clubhouse: white clapboard, a dark roof, a porch on the course side
function drawClubhouse(hs) {
  const b = iso(hs.x, hs.y), s = cam.S;
  ell(b.x + 14 * s, b.y + 4 * s, 22 * s, 8 * s, '#1a240f45');
  isoBox(hs.x, hs.y, hs.a, -16, 16, -8, 8, 0, 6, '#efe9dc', '#e2dccd', '#c9c1ae');
  isoBox(hs.x, hs.y, hs.a, -17, 17, -9, 9, 6, 7.5, '#5b3a2a', '#4a3022', '#3c271c');
  isoBox(hs.x, hs.y, hs.a, -12, 12, -6, 6, 7.5, 10, '#6a4532', '#583826', '#47301f');
  isoBox(hs.x, hs.y, hs.a, -14, 14, -11, -8, 0, 0.6, '#b49a76', '#9c8464', '#8a7356');       // the porch
}
