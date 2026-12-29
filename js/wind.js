'use strict';
// Wind: one prevailing wind for the day, from one direction across the whole course (the holes turn
// through it), with gentle gusts and a little drift. The lie panel shows the wind where the ball is, and
// it agrees with the windsocks, flags and drifting seeds. Directions are where the wind blows TO (0 = +y).

const wind = { dir: 0, mph: 8, base: 0, p1: 0, p2: 0, p3: 0 };
// a round has one day's weather: the strength stays about the same from hole to hole (within ~2 mph),
// only the direction changes as the holes turn
function newWind(calm, newDay) {
  if (newDay || !wind.base) { wind.base = calm ? 3 + Math.random() * 6 : 4 + Math.random() * 11; wind.day = Math.random() * Math.PI * 2; }
  wind.dir = (wind.day ?? Math.random() * Math.PI * 2) + (Math.random() - 0.5) * 0.35;      // the same breeze all day, give or take 10°
  wind.mph = Math.max(1, wind.base + (Math.random() - 0.5) * 4);
  wind.p1 = Math.random() * 10; wind.p2 = Math.random() * 10; wind.p3 = Math.random() * 10;
  seeds.length = 0;
}
// the same wind for everyone who plays this hole today (or this match): picked from a seed, not at random
function seededWind(seed, k = 1) {
  const R = rng(seed * 2654435 + 17);
  wind.base = (4 + R() * 11) * k; wind.day = R() * Math.PI * 2; wind.dir = wind.day;
  wind.mph = Math.max(1, wind.base); wind.p1 = R() * 10; wind.p2 = R() * 10; wind.p3 = R() * 10;
}
function windAt(x, y, t = performance.now() / 1000) {
  const a = wind.dir + 0.1 * Math.sin(x / 90 + y / 130 + wind.p1) + 0.06 * Math.sin(t * 0.09 + wind.p2);
  const m = Math.max(0, wind.mph * (1 + 0.1 * Math.sin(y / 80 - x / 60 + wind.p3) + 0.06 * Math.sin(t * 0.45 + x / 40)));
  return { x: Math.sin(a) * m, y: Math.cos(a) * m, mph: m, a };
}

// What the wind does to a shot, worked out at impact from the wind along its path (higher = more).
// Headwind costs about 1% of carry per mph, tailwind adds 0.5%; crosswind drifts it.
function applyWind(s) {
  s.drift = 0;
  let wx = 0, wy = 0, ws = 0;
  for (let i = 1; i <= 12; i++) {
    const p = airAt(s, i / 12), w = windAt(p.x, p.y), k = 0.3 + p.h / Math.max(1, s.apex);
    wx += w.x * k; wy += w.y * k; ws += k;
  }
  wx /= ws; wy /= ws;
  const d = s.dir + s.a * 0.5, hi = clamp(s.apex / 30, 0.15, 1.1);
  const along = wx * Math.sin(d) + wy * Math.cos(d), cross = wx * Math.cos(d) - wy * Math.sin(d);
  const before = s.carry;
  s.carry *= 1 + (along >= 0 ? 0.005 : 0.01) * along * hi;
  s.drift = cross * before * 0.0053 * hi;
  s.wind = { along, cross, carryDelta: s.carry - before };
}

/* ---------- reading the wind on the course ---------- */
function sockSpots(d) {
  if (d.sockSpots) return d.sockSpots;
  const pts = [];
  // 0.21: one sock a hole, where a course would put it: on a pole just off the side of the tee box, where you
  // read it before you hit (or, if that's in trouble, by the green)
  if (d.isRange) pts.push({ x: -40, y: 8 });
  else {
    const dx = d.pin.x - d.tee.x, dy = d.pin.y - d.tee.y, L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L, rx = uy, ry = -ux;
    const ok = (x, y) => inRect(d.bounds, x, y) && !d.water.some(e => inEll(e, x, y, 4)) && !(d.trees || []).some(t => Math.hypot(t.x - x, t.y - y) < t.r + 2)
      && !(d.path && d.path.some && d.path.some(q => Math.hypot((q.x ?? q[0]) - x, (q.y ?? q[1]) - y) < 4));
    const cands = [[-3, 13], [-3, -13], [6, 16], [6, -16]].map(([a, s]) => [d.tee.x + ux * a + rx * s, d.tee.y + uy * a + ry * s])
      .concat([[8, 14], [8, -14]].map(([b, s]) => [d.pin.x + ux * b + rx * s, d.pin.y + uy * b + ry * s]));
    const c = cands.find(([x, y]) => ok(x, y)) || cands[0];
    pts.push({ x: c[0], y: c[1] });
  }
  return (d.sockSpots = pts);
}
// a striped windsock: it stands straight out in a strong wind and droops in a light one
function drawSock(p, now, proj = iso) {
  const w = windAt(p.x, p.y), ext = clamp(w.mph / 16, 0.12, 1), base = proj(p.x, p.y, 0), top = proj(p.x, p.y, 7);
  if (!base || !top) return;
  ctx.strokeStyle = '#d9cdb4'; ctx.lineWidth = 2; line(base, top);
  const ux = w.mph > 0.1 ? w.x / w.mph : 0, uy = w.mph > 0.1 ? w.y / w.mph : 1, L = 4.5;
  const segs = [];
  for (let i = 0; i <= 4; i++) {
    const f = i / 4, fl = Math.sin(now / 130 + i * 1.3) * 0.25 * f * (0.4 + ext);
    segs.push(proj(p.x + (ux * ext - uy * fl) * L * f, p.y + (uy * ext + ux * fl) * L * f, 6.6 - (1 - ext) * 3.5 * f * f));
  }
  if (segs.some(q => !q)) return;
  ctx.lineCap = 'round';
  for (let i = 0; i < 4; i++) { ctx.strokeStyle = i % 2 ? '#f6ead2' : '#e2683a'; ctx.lineWidth = 5 - i * 0.8; line(segs[i], segs[i + 1]); }
  ctx.lineCap = 'butt';
}
// a pennant that streams with the local wind
function drawFlag(x, y, c, now, proj = iso, h = 8) {
  const b = proj(x, y), t = proj(x, y, h);
  if (!b || !t) return;
  const w = windAt(x, y), ext = clamp(w.mph / 14, 0.15, 1), ux = w.mph > 0.1 ? w.x / w.mph : 0, uy = w.mph > 0.1 ? w.y / w.mph : 1;
  const wv = Math.sin(now / 160 + x) * 0.3 * ext, L = 3.2;
  const tip = proj(x + (ux - uy * wv) * L * ext, y + (uy + ux * wv) * L * ext, h - 0.7 - (1 - ext) * 2.2);
  const low = proj(x, y, h - 1.5);
  if (proj === iso) ell(b.x, b.y, Math.max(1.1, 0.12 * cam.S), Math.max(0.7, 0.07 * cam.S), '#0d0907');   // the cup: a small dark dot
  ctx.strokeStyle = '#f6ead2'; ctx.lineWidth = 2; line(b, t);
  if (!tip || !low) return;
  ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(t.x, t.y); ctx.lineTo(tip.x, tip.y); ctx.lineTo(low.x, low.y); ctx.fill();
}

// cottonwood seeds drifting on the local wind around the camera
const seeds = [];
function updateSeeds(dt) {
  const n = 46, R = 130 / Math.max(1, cam.S / 1.6);
  while (seeds.length < n) seeds.push({ x: cam.bx + (Math.random() - 0.5) * 2 * R, y: cam.by + Math.random() * R * 2.4 - R * 0.4, h: 1 + Math.random() * 6, life: Math.random() * 6 });
  for (let i = seeds.length - 1; i >= 0; i--) {
    const s = seeds[i], w = windAt(s.x, s.y);
    s.px = s.x; s.py = s.y;
    s.x += w.x * 0.45 * dt; s.y += w.y * 0.45 * dt; s.life += dt;
    if (s.life > 9 || Math.hypot(s.x - cam.bx, s.y - cam.by - R * 0.8) > R * 1.8) seeds.splice(i, 1);
  }
}
function drawSeeds() {
  ctx.strokeStyle = '#fff6e0'; ctx.lineCap = 'round'; ctx.lineWidth = 1.6;
  for (const s of seeds) {
    const w = windAt(s.x, s.y), a = iso(s.x, s.y, s.h), b = iso(s.x - w.x * 0.08, s.y - w.y * 0.08, s.h);
    ctx.globalAlpha = 0.35 * Math.sin(Math.PI * clamp(s.life / 9, 0, 1));
    line(a, b);
  }
  ctx.globalAlpha = 1; ctx.lineCap = 'butt';
}

// HUD: the wind at the pin (or the far target on the range), to the mph and the direction it's blowing
function windGuess() {
  const w = windAt(game.ball.x, game.ball.y);
  return { mph: Math.max(0, Math.round(w.mph)), a: w.a };
}
// a small arrow showing which way the wind blows across the screen (the world direction through the camera)
function windArrow(cx, cy, r, a, col) {
  let ux, uy;
  if (fpBig) { const rel = a - (cam.heading + (sw.aim || 0)); ux = Math.sin(rel); uy = -Math.cos(rel); }   // golfer's view: up is straight ahead
  else { const o = iso(cam.bx, cam.by), t = iso(cam.bx + Math.sin(a), cam.by + Math.cos(a)), L = Math.hypot(t.x - o.x, t.y - o.y) || 1; ux = (t.x - o.x) / L; uy = (t.y - o.y) / L; }
  ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
  line({ x: cx - ux * r, y: cy - uy * r }, { x: cx + ux * r * 0.55, y: cy + uy * r * 0.55 });
  ctx.beginPath(); ctx.moveTo(cx + ux * r * 1.1, cy + uy * r * 1.1); ctx.lineTo(cx + ux * r * 0.3 - uy * r * 0.55, cy + uy * r * 0.3 + ux * r * 0.55); ctx.lineTo(cx + ux * r * 0.3 + uy * r * 0.55, cy + uy * r * 0.3 - ux * r * 0.55); ctx.fill();
  ctx.lineCap = 'butt';
}

/* ---------- weather ----------
   Each round has a day's weather. Sun bakes the ground firm: the ball runs out farther and the greens are
   quick. Rain soaks it: shots carry a little shorter, plug and stop on landing, and putts roll slower.
   The lie panel shows it; the aim line already allows for it. */
const WEATHER = {
  sunny: { k: 'sunny', name: 'SUNNY', ground: 'FIRM', carry: 1.02, roll: 1.35, bounce: 1.25, green: 0.86, w: 0.34 },
  fair: { k: 'fair', name: 'FAIR', ground: 'NORMAL', carry: 1, roll: 1, bounce: 1, green: 1, w: 0.3 },
  cloudy: { k: 'cloudy', name: 'OVERCAST', ground: 'DAMP', carry: 0.99, roll: 0.85, bounce: 0.9, green: 1.08, w: 0.2 },
  rain: { k: 'rain', name: 'RAIN', ground: 'SOFT', carry: 0.95, roll: 0.5, bounce: 0.55, green: 1.45, w: 0.16 },     // 0.19: wet greens roll slower
};
let weather = WEATHER.fair;
// pick the day's weather (from a seed when everyone must get the same day)
function pickWeather(R = Math.random) {
  let x = R();
  for (const w of Object.values(WEATHER)) { if (x < w.w) return w; x -= w.w; }
  return WEATHER.fair;
}
function newWeather(R = Math.random) { weather = pickWeather(R); return weather; }
// what seededWind would give, without changing today's wind (for the Hole of the Day screen)
function windForSeed(seed, k = 1) { const R = rng(seed * 2654435 + 17); return { mph: Math.max(1, Math.round((4 + R() * 11) * k)), dir: R() * Math.PI * 2 }; }
