'use strict';
// The golfer's view: standing a stride behind the ball with eyes 6 ft up, looking down the aim line.
// The ground is the same painted course as the overhead view, laid out in true perspective one screen
// row at a time, with grass blades up close. That scene (ground, trees) is cached and only repainted
// when the ball or the aim moves. The dotted line is a clean strike with this club from this lie (no
// wind); it turns red from where it would clip a branch.

let fpBig = false;
const FP = { back: 3, eye: 2 };                // yards: a stride behind the ball, eyes at 6 ft
const fpCache = { key: '', cv: null };
const BLADE = { rough: [0.11, ['#4f6a33', '#6a8a44', '#7f9a55', '#5c773b']], ob: [0.16, ['#b3a676', '#c9b98a', '#8d8a58', '#7f8350']],
  fairway: [0.035, ['#7da04e', '#97b964', '#86aa55']], tee: [0.03, ['#7da04e', '#9cbe68']], fringe: [0.045, ['#7aa64f', '#94bd62']],
  green: [0.012, ['#8fbd60', '#a6cc74']] };

function fpCam(r, dir, o = game.ball) {
  const sn = Math.sin(dir), cs = Math.cos(dir);
  return { sn, cs, ex: o.x - sn * FP.back, ey: o.y - cs * FP.back, F: r.w * 0.5, cx: r.w / 2, hy: r.h * 0.32 };
}
const fpTo = (C, x, y) => { const dx = x - C.ex, dy = y - C.ey; return { f: dx * C.sn + dy * C.cs, s: dx * C.cs - dy * C.sn }; };
const fpScr = (C, f, s, h) => ({ x: C.cx + s / f * C.F, y: C.hy + (FP.eye - h) / f * C.F });
const fpWorld = (C, f, s) => ({ x: C.ex + s * C.cs + f * C.sn, y: C.ey - s * C.sn + f * C.cs });

// paint the still scene: ground row by row, haze, grass, trees
function fpPaint(C, w, h, d) {
  if (!fpCache.cv || fpCache.cv.width !== w || fpCache.cv.height !== h) { fpCache.cv = document.createElement('canvas'); fpCache.cv.width = w; fpCache.cv.height = h; }
  const g = fpCache.cv.getContext('2d'), tf = turfFor(d);
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h);
  let pat = null;
  { const tl = nativeTile(); pat = g.createPattern(tl.cv, 'repeat'); pat.setTransform(new DOMMatrix([1 / tl.K, 0, 0, 1 / tl.K, 0, 0])); }
  for (let y = Math.floor(C.hy); y < h; y++) {
    const f0 = FP.eye * C.F / (y + 0.5 - C.hy);
    if (f0 <= 0) continue;
    g.save(); g.beginPath(); g.rect(0, y, w, 1); g.clip();
    if (f0 > 2500) { g.fillStyle = '#9ea9aa'; g.fillRect(0, y, w, 1); g.restore(); continue; }
    const kx = C.F / f0, k = -FP.eye * C.F / (f0 * f0);
    g.setTransform(kx * C.cs, k * C.sn, -kx * C.sn, k * C.cs, C.cx - kx * (C.cs * C.ex - C.sn * C.ey), y + 0.5 - k * (C.sn * C.ex + C.cs * C.ey + f0));
    g.fillStyle = pat; g.fillRect(-6000, -6000, 12000, 12000);
    g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
    g.drawImage(tf.all.cv, tf.all.area.x0, tf.all.area.y0, tf.all.area.w, tf.all.area.h);
    if (tf.green && f0 < 90) g.drawImage(tf.green.cv, tf.green.area.x0, tf.green.area.y0, tf.green.area.w, tf.green.area.h);
    g.restore();
  }
  // haze toward the horizon
  const hz = g.createLinearGradient(0, C.hy, 0, C.hy + h * 0.06);
  hz.addColorStop(0, '#9ea9aacc'); hz.addColorStop(1, '#9ea9aa00');
  g.fillStyle = hz; g.fillRect(0, C.hy, w, h * 0.06);

  // grass up close: blades sized by distance, by what they grow in
  let sd = Math.floor(Math.abs(game.ball.x * 131 + game.ball.y * 197)) + 1;
  const R = () => ((sd = (sd * 1664525 + 1013904223) >>> 0) / 4294967296);
  const n = Math.round(w * h / 45), blades = [];
  for (let i = 0; i < n; i++) {
    const f = 0.9 + Math.pow(R(), 1.7) * 16, s = (R() - 0.5) * 2.2 * f * (w / 2) / C.F, p = fpWorld(C, f, s);
    const lie = lieAt(d, p.x, p.y), B = BLADE[lie];
    if (!B) { if (lie === 'bunker') blades.push({ f, sand: true, p, light: R() < 0.5 }); continue; }
    blades.push({ f, p, lean: (R() - 0.5) * 0.6, col: B[1][Math.floor(R() * B[1].length)], hh: B[0] * (0.6 + R() * 0.8) });
  }
  blades.sort((a, b) => b.f - a.f);
  g.lineCap = 'round';
  for (const b of blades) {
    const c = fpTo(C, b.p.x, b.p.y), base = fpScr(C, c.f, c.s, 0);
    if (b.sand) { g.fillStyle = b.light ? '#f0e4c4' : '#cdbb92'; g.fillRect(base.x, base.y, Math.max(1, 0.03 / c.f * C.F), Math.max(1, 0.02 / c.f * C.F)); continue; }
    const tip = fpScr(C, c.f, c.s + b.lean * b.hh, b.hh);
    g.strokeStyle = b.col; g.lineWidth = Math.max(0.6, 0.012 / c.f * C.F);
    g.beginPath(); g.moveTo(base.x, base.y); g.lineTo(tip.x, tip.y); g.stroke();
  }
  g.lineCap = 'butt';

  // 0.18: the tee markers stand up: little painted domes with a shadow and a shine, a club-length apart
  if (d.tees && d.tees.length) {
    const a = holeDir(d), fx = Math.sin(a), fy = Math.cos(a), rx = Math.cos(a), ry = -Math.sin(a), mk = [];
    d.tees.forEach(t => { if (t.set != null) [-3, 3].forEach(u => mk.push({ x: t.x + rx * u + fx * 0.8, y: t.y + ry * u + fy * 0.8, col: TEE_SETS[t.set].c })); });
    mk.map(m => Object.assign(m, { c: fpTo(C, m.x, m.y) })).filter(m => m.c.f > 0.5 && m.c.f < 160).sort((p, q) => q.c.f - p.c.f).forEach(m => {
      const b = fpScr(C, m.c.f, m.c.s, 0), R = 0.14 / m.c.f * C.F, Hh = 0.2 / m.c.f * C.F;
      if (R < 0.6) return;
      g.fillStyle = '#10180a55'; g.beginPath(); g.ellipse(b.x + R * 0.5, b.y + R * 0.08, R * 1.5, R * 0.35, 0, 0, 7); g.fill();
      const gr = g.createRadialGradient(b.x - R * 0.35, b.y - Hh * 0.7, R * 0.1, b.x, b.y - Hh * 0.4, R * 1.2);
      gr.addColorStop(0, mix(m.col, '#ffffff', 0.55)); gr.addColorStop(0.45, m.col); gr.addColorStop(1, mix(m.col, '#000000', 0.45));
      g.fillStyle = gr; g.beginPath(); g.ellipse(b.x, b.y, R, Hh, 0, Math.PI, 0); g.ellipse(b.x, b.y, R, R * 0.28, 0, 0, Math.PI); g.fill();
    });
  }

  // trees and the woods, far to near
  const trees = [];
  for (const t of (d.trees || []).concat(d.forest || [])) {
    const c = fpTo(C, t.x, t.y);
    if (c.f < 0.4 || c.f > 1200 || Math.abs(c.s / c.f * C.F) > w / 2 + t.r / c.f * C.F * 1.5) continue;     // right up close too: a ball only hits trees you can see
    trees.push({ t, c });
  }
  trees.sort((a, b) => b.c.f - a.c.f);
  g.imageSmoothingEnabled = true;
  for (const { t, c } of trees) {
    const b = fpScr(C, c.f, c.s, 0), top = fpScr(C, c.f, c.s, t.h), rr = t.r / c.f * C.F, tw = rr * (t.kind === 'aspen' ? 2.9 : 2.6);
    if (b.y - top.y < 1.5) continue;
    g.globalAlpha = 0.25; g.fillStyle = '#1a240f'; g.beginPath(); g.ellipse(b.x + rr * 0.6, b.y, rr * 1.3, Math.max(0.5, rr * 0.25), 0, 0, 7); g.fill(); g.globalAlpha = 1;
    g.drawImage(treeSprite(t.kind || 'pine', t.v || 0, b.y - top.y), b.x - tw / 2, top.y, tw, b.y - top.y);
  }
}

function drawFirstPerson(r, now) {
  // while a shot (or a practice swing's ghost) is out, stay where it was hit from, looking down its line
  const live = sw.shot && (sw.state === 'flight' || sw.state === 'rest') ? sw.shot : sw.state === 'practice' ? sw.ghost : null;
  const d = game.def, o = live ? live.start : game.ball, dir = live ? live.dir : game.heading + sw.aim, C = fpCam(r, dir, o);
  // the still scene is painted at q× the board's pixels (sharper on high-res screens, cheaper on slow ones)
  // while the aim is moving it repaints every frame, so paint rough and quick, then sharp once it settles
  const base = `${d.name}|${o.x.toFixed(2)}|${o.y.toFixed(2)}|${dir.toFixed(4)}|${r.w}x${r.h}`;
  if (base !== fpCache.base) { if (fpCache.base && base.split('|')[4] === fpCache.base.split('|')[4]) fpCache.moved = now; fpCache.base = base; }
  const qCap = Math.sqrt(2.2e6 / (r.w * r.h)), q0 = Math.min(fpQ(r.big), qCap);
  const q = +(now - (fpCache.moved || -1e9) < 200 ? Math.min(0.5, q0) : q0).toFixed(3), key = `${base}|${q}`;
  if (fpCache.key !== key) { const pw = Math.round(r.w * q), ph = Math.round(r.h * q); fpPaint(fpCam({ w: pw, h: ph }, dir, o), pw, ph, d); fpCache.key = key; }
  const proj = (x, y, h = 0) => { const c = fpTo(C, x, y); if (c.f < 0.3) return null; const p = fpScr(C, c.f, c.s, h); return { x: p.x + r.x, y: p.y + r.y }; };

  ctx.save();
  ctx.beginPath(); ctx.roundRect(r.x, r.y, r.w, r.h, r.big ? 0 : 14); ctx.clip();
  drawSky(r.y, r.y + C.hy + 2, r.x, r.w);
  drawMountains(r.x, r.w, r.y + C.hy + 1, r.h / 600 * 1.2, dir * 300);
  ctx.drawImage(fpCache.cv, r.x, r.y, r.w, r.h);
  // the moving things: windsocks and flags
  sockSpots(d).forEach(p => { const c = fpTo(C, p.x, p.y); if (c.f > 2) drawSock(p, now, proj); });
  if (d.pin) {
    const c = fpTo(C, d.pin.x, d.pin.y);
    if (c.f > 1) {                                   // the cup: a small dark oval at true size
      const q = proj(d.pin.x, d.pin.y, 0), rx = Math.max(1.2, 0.06 / c.f * C.F);
      ell(q.x, q.y, rx, Math.max(0.6, rx * FP.eye / c.f), '#0d0907');
    }
    if (c.f > 2) drawFlag(d.pin.x, d.pin.y, '#e2683a', now, proj, 8);
  }
  if (d.isRange) d.targets.forEach(t => { const c = fpTo(C, t.x, t.y); if (c.f > 2) drawFlag(t.x, t.y, t.c, now, proj, 6); });

  const c = CLUBS[game.club], st = SHOTS[game.shotIdx], shot = live;
  if (shot) {                                  // the real ball (or a practice ghost), flying
    ctx.globalAlpha = shot.ghost ? 0.55 : 1;
    const t = now - shot.t0, u = t < shot.airT ? uAt(t / shot.T) : shot.uMax, pts = [];
    for (let i = 0; i <= 50; i++) { const p = airAt(shot, u * i / 50), q = proj(p.x, p.y, p.h); if (q) pts.push(q); }
    if (t >= shot.airT) for (let i = 0; i <= 20; i++) { const p = rollAt(shot, Math.min(shot.endK, (t - shot.airT) / shot.rollMs) * i / 20), q = proj(p.x, p.y, p.h); if (q) pts.push(q); }
    ctx.lineCap = 'round'; ctx.strokeStyle = shot.color; ctx.lineWidth = r.big ? 4 : 2.5; ctx.beginPath(); pts.forEach((q, i) => i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y)); ctx.stroke(); ctx.lineCap = 'butt';
    const bn = ballNow(shot, now), bq = proj(bn.x, bn.y, bn.h), dropT = shot.airT + shot.endK * shot.rollMs;
    const gone = (shot.restLie === 'water' && t >= shot.airT) || (shot.holed && t >= dropT);
    if (bq && !gone) ell(bq.x, bq.y, r.big ? 5 : 3, r.big ? 5 : 3, '#ffffff');
    if (shot.holed && t >= dropT && t < dropT + 900) {          // it dropped: a ring at the cup
      const q = proj(d.pin.x, d.pin.y, 0), k = (t - dropT) / 900;
      if (q) { ctx.strokeStyle = `rgba(255,255,255,${0.9 * (1 - k)})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(q.x, q.y, 3 + 14 * k, (3 + 14 * k) * 0.35, 0, 0, 7); ctx.stroke(); }
    }
    ctx.globalAlpha = 1;
  } else if (!c.putter) {
    // a clean strike from this lie, worked out exactly as the real ball would fly it (the same shot the
    // overhead line shows): bending the way you've shaped it, red from the first branch it would clip
    const s = planShot(), e1 = airAt(s, 1), hit = s.tree && !s.net;
    const clear = [], blocked = [], N = clamp(Math.ceil(s.carry * 2), 80, 600);
    for (let i = 0; i <= N; i++) {
      const u = i / N, p = airAt(s, u), q = proj(p.x, p.y, p.h);
      if (!q) continue;
      if (u <= s.uMax) clear.push(q);
      if (hit && u >= s.uMax - 1 / N) blocked.push(q);
    }
    ctx.lineWidth = r.big ? 3 : 2; ctx.setLineDash([5, 5]); ctx.lineCap = 'round';
    [[clear, '#fff6e0'], [blocked, '#ff5a43']].forEach(([pts, col]) => {
      if (pts.length < 2) return;
      ctx.strokeStyle = col; ctx.beginPath(); pts.forEach((q, i) => i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y)); ctx.stroke();
    });
    ctx.setLineDash([]); ctx.lineCap = 'butt';
    const lp = proj(e1.x, e1.y, 0);
    if (lp && !hit) { const c2 = fpTo(C, e1.x, e1.y), rr = 5 / c2.f * C.F; ctx.strokeStyle = '#fff6e0'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(lp.x, lp.y, Math.max(3, rr), Math.max(1.5, rr * FP.eye / c2.f), 0, 0, 7); ctx.stroke(); }
  }
  // the ball at your feet, sitting in whatever it's in
  const b = proj(game.ball.x, game.ball.y, 0);
  if (b && !shot) {
    const br = Math.max(r.big ? 5 : 3.5, 0.023 / FP.back * C.F * 1.6), down = game.lie === 'rough' || game.lie === 'bunker' ? game.lieSev : 0;
    ell(b.x + br * 0.3, b.y + br * 0.4, br * 1.1, br * 0.5, '#00000040');
    const lift = game.lie === 'tee' ? br * 0.9 : 0;           // up on a wooden tee
    if (lift) { ctx.fillStyle = '#e8d6a4'; ctx.beginPath(); ctx.moveTo(b.x - br * 0.45, b.y - lift); ctx.lineTo(b.x + br * 0.45, b.y - lift); ctx.lineTo(b.x + br * 0.12, b.y + br * 0.1); ctx.lineTo(b.x - br * 0.12, b.y + br * 0.1); ctx.fill(); }
    shadedBall(b.x, b.y - br * (1 - down * 0.9) - lift, br);
    const B = BLADE[game.lie];
    if (B && (game.lie === 'rough' || game.lie === 'fringe')) {        // blades in front of the ball
      let sd = 99; const R = () => ((sd = (sd * 1664525 + 1013904223) >>> 0) / 4294967296);
      ctx.lineCap = 'round';
      for (let i = 0; i < 26; i++) {
        const ox = (R() - 0.5) * br * 5, hh = br * (0.6 + R() * 1.2) * (0.4 + down);
        ctx.strokeStyle = B[1][i % B[1].length]; ctx.lineWidth = Math.max(0.8, br * 0.22);
        ctx.beginPath(); ctx.moveTo(b.x + ox, b.y + br * 0.6); ctx.lineTo(b.x + ox + (R() - 0.5) * br, b.y + br * 0.6 - hh); ctx.stroke();
      }
      ctx.lineCap = 'butt';
    }
  }
  ctx.restore();
  if (!r.big) {
    ctx.strokeStyle = '#8a5a32'; ctx.lineWidth = 2; ctx.beginPath(); ctx.roundRect(r.x, r.y, r.w, r.h, 14); ctx.stroke();
    pill(touchMode ? "GOLFER'S VIEW · TAP" : `GOLFER'S VIEW · ${keyLbl('view')}`, r.x + 8, r.y + 8, 'left', 10, '#0e120ebb', '#fbead0');
  }
}
