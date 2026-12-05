'use strict';
// After each swing: a small card. Collapsed it shows what the shot did and your tap timing; the arrow
// (or I) opens the full story: backswing, how the taps added up, what the lie and wind did, and a tip.
// It stays up until you press Enter.

const ins = { card: null, t0: 0, open: false, toggle: null };
const ms = v => `${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(Math.round(v))}`;
const sideTxt = deg => Math.abs(deg) < 0.5 ? 'on line' : `${Math.abs(deg).toFixed(0)}° ${deg < 0 ? 'left' : 'right'}`;
const timing = off => Math.abs(off) <= ON_BEAT_MS ? 'on the beat' : `${Math.abs(Math.round(off))} ms ${off < 0 ? 'early (rushing)' : 'late (dragging)'}`;

function insightStart(s, at, taps, T) {
  const held = sw.release - sw.holdStart, real = taps.filter(t => !t.missed), N = s.N;
  const rows = [];
  rows.push(['BACKSWING', at.overswung
    ? `Overswing: ${Math.round(at.power * 100)}% power, ${sideTxt(s.overDeg)} from the swaying top`
    : `${(held / 1000).toFixed(2)} s of ${(T.full / 1000).toFixed(2)} · ${Math.round(at.power * 100)}% power`]);
  let tip;
  if (s.n === 0) {
    rows.push(['DOWNSWING', 'No taps after you let go']);
    tip = `Topped. After you let go, tap ${touchMode ? 'the screen' : keyLbl('swing')} on each of the ${N} clicks.`;
  } else if (s.n < N - 1 || (N <= 2 && s.n < N)) {
    rows.push(['DOWNSWING', `${s.n} of ${N} taps`]);
    tip = `${s.look.text}: the club bottomed out in the wrong place. Keep tapping through all ${N} clicks.`;
  } else if (s.n === N - 1) {
    rows.push(['DOWNSWING', `${s.n} of ${N} taps · ${timing(avg(real.map(t => t.off)))}`]);
    tip = `A missed beat means a full ${s.look.text.toLowerCase()}. Finish all ${N} taps.`;
  } else {
    rows.push(['DOWNSWING', `Average ${timing(s.meanOff)} → ${sideTxt(s.tempoDeg)}`]);
    if (s.ballPos) rows.push(['BALL', s.ballPos > 0 ? 'Forward in your stance: it launched higher and landed softer' : 'Back in your stance: it flew lower and ran out']);
    if (Math.abs(s.shapeDeg) > 0.2) rows.push(['SHAPE', `${shapeName(at.shapeOff / sw.T.down / SHAPE_SHARE, s.ci, s.style)}: beats moved ${Math.abs(Math.round(at.shapeOff))} ms ${at.shapeOff < 0 ? 'earlier' : 'later'} → ${sideTxt(s.shapeDeg)}`]);
    if (at.overswung || Math.abs(s.shapeDeg) > 0.2) rows.push(['ADDED UP', [at.overswung ? `overswing ${sideTxt(s.overDeg)}` : '', `timing ${sideTxt(s.tempoDeg)}`, Math.abs(s.shapeDeg) > 0.2 ? `shape ${sideTxt(s.shapeDeg)}` : ''].filter(Boolean).join(' + ') + ` = ${sideTxt(s.deg)}`]);
    const offs = taps.map(t => t.off), spread = Math.max(...offs) - Math.min(...offs);
    const worst = offs.reduce((w, v, i) => Math.abs(v) > Math.abs(offs[w]) ? i : w, 0);
    if (at.overswung && Math.abs(s.deg) < Math.abs(s.overDeg) * 0.5) tip = 'Nice save: your downswing timing cancelled most of the overswing.';
    else if (at.overswung) tip = `The overswing added ${Math.round((at.power - 1) * 100)}% distance but cost ${Math.abs(s.overDeg).toFixed(0)}°. Rush to pull a right sway back, drag to push a left one.`;
    else if (spread > 2.5 * ON_BEAT_MS && Math.abs(s.meanOff) <= ON_BEAT_MS) tip = `On time on average, but uneven (${Math.round(spread)} ms spread). Tap ${worst + 1} was furthest off.`;
    else if (s.meanOff < -ON_BEAT_MS) tip = 'Rushing: you pressed before the clicks. Let the beat come to you.';
    else if (s.meanOff > ON_BEAT_MS) tip = 'Dragging: you pressed after the clicks. Press right on the beat.';
    else if (at.power < 0.85) tip = `Good tempo. The backswing was short, so only ${Math.round(at.power * 100)}% power.`;
    else tip = 'That is the tempo. Repeat it.';
  }
  ins.card = { s, rows, taps: taps.slice(), tip, after: [], done: false };
  ins.t0 = performance.now();
}
// once the ball has stopped: what the lie and the wind did
function insightRest(s, extra) {
  const c = ins.card;
  if (!c || c.s !== s) return;
  if (s.lieMul < 0.995) c.after.push(`${({ rough: 'The rough', bunker: 'The bunker', fringe: 'The fringe', fairway: 'Off the deck, the driver' })[s.lieFrom] || 'The lie'}${s.lieTag ? ` (${s.lieTag.toLowerCase()})` : ''} took ${Math.round((1 - s.lieMul) * 100)}% off the distance`);
  if (s.wind && s.apex > 2) {
    const w = s.wind, mph = Math.round(Math.hypot(w.along, w.cross)), dy = Math.round(w.carryDelta), dx = Math.round(Math.abs(s.drift));
    if (mph >= 2) {
      const parts = [];
      if (Math.abs(dy) >= 1) parts.push(`${dy > 0 ? '+' : '−'}${Math.abs(dy)} yds carry`);
      if (dx >= 1) parts.push(`${dx} yds ${s.drift < 0 ? 'left' : 'right'}`);
      c.after.push(`Wind ~${mph} mph${parts.length ? ': ' + parts.join(', ') : ''}`);
    }
  }
  if (s.tree) c.after.push('Clipped a tree');
  if (extra) c.after.push(extra);
  c.done = true;
}
function insightClear() { ins.card = null; }
function insightClick(x, y) {
  const r = ins.toggle;
  if (!ins.card || !r || x < r.x || x > r.x + r.w || y < r.y || y > r.y + r.h) return false;
  ins.open = !ins.open; Sound.ui();
  return true;
}

function wrapLines(text, maxW) {
  const out = [];
  let ln = '';
  for (const w of text.split(' ')) { const t = ln ? ln + ' ' + w : w; if (ctx.measureText(t).width > maxW && ln) { out.push(ln); ln = w; } else ln = t; }
  if (ln) out.push(ln);
  return out;
}
const INS_W = 300;
function drawInsight(now) {
  const c = ins.card;
  if (!c) { ins.toggle = null; ins.box = null; return; }
  const a = clamp((now - ins.t0) / 300, 0, 1), w = INS_W, pad = 16, inner = w - pad * 2, u = HUD.ui * 0.82, X = HUD.R - w * u + (1 - easeOut(a)) * 30, Y = (HUD.cardB || HUD.T + 60) + 8 / BOARD.s, x = 0, y = 0;     // top right, under the scorecard
  // lay out the details first so the card can be sized to fit them
  const body = [];
  if (ins.open) {
    ctx.font = `600 13px ${FONT}`;
    for (const [label, text] of c.rows) body.push({ label, font: `600 13px ${FONT}`, color: CARD_INK, lines: wrapLines(text, inner) });
    for (const t of c.after) body.push({ font: `600 13px ${FONT}`, color: '#1f3a2acc', lines: wrapLines('· ' + t, inner) });
    ctx.font = `italic 700 13px ${FONT}`;
    body.push({ font: `italic 700 13px ${FONT}`, color: '#2f6a3a', lines: wrapLines(c.tip, inner) });
  }
  let bodyH = 0;
  for (const b of body) bodyH += (b.label ? 15 : 0) + b.lines.length * 18 + 6;
  const h = 38 + 30 + (ins.open ? bodyH + 4 : 0) + 26;
  ins.box = { x: X, y: Y, w: w * u, h: h * u };            // where it is (the tutorial points at it)
  ctx.save(); ctx.translate(X, Y); ctx.scale(u, u);
  ctx.globalAlpha = a;
  cardBox(x, y, w, h, 12);
  rrect(x + 6, y + 6, w - 12, 34, [7, 7, 3, 3], '#2c4a33');
  // what the shot did
  let ty = y + 28;
  ell(x + pad + 7, ty - 6, 7, 7, c.s.color);
  ctx.textAlign = 'left'; ctx.fillStyle = '#f4ecd9'; ctx.font = `900 17px ${FONT}`;
  ctx.fillText(c.s.n === c.s.N ? `${c.s.look.text} · ${sideTxt(c.s.deg)}` : c.s.look.text, x + pad + 22, ty);
  const titleW = ctx.measureText(c.s.n === c.s.N ? `${c.s.look.text} · ${sideTxt(c.s.deg)}` : c.s.look.text).width;
  ctx.textAlign = 'right'; ctx.font = `700 11px ${FONT}`; ctx.fillStyle = '#f4ecd9b0';
  let club = c.s.style.k === 'full' ? c.s.club : `${c.s.style.n} · ${c.s.club}`;
  if (ctx.measureText(club).width > inner - 22 - titleW - 10) club = club.replace(/(\w)\w* Wedge/, '$1W').replace('Hybrid', 'H').replace(' Iron', 'i').replace(' Wood', 'W');
  ctx.fillText(club, x + w - pad, ty - 2);
  // the taps
  ty += 30;
  const cw = Math.min(64, (inner - (c.taps.length - 1) * 6) / c.taps.length);
  c.taps.forEach((t, i) => {
    const cx = x + pad + i * (cw + 6), k = t.missed ? null : kind(t.off);
    rrect(cx, ty - 14, cw, 20, 10, t.missed ? '#1f3a2a18' : TAPCOL[k] + '55');
    ctx.textAlign = 'center'; ctx.font = `800 12px ${FONT}`; ctx.fillStyle = t.missed ? '#1f3a2a77' : mix(TAPCOL[k], '#10200f', 0.45);
    ctx.fillText(t.missed ? 'miss' : k === 'on' ? 'perfect' : `${ms(t.off)} ms`, cx + cw / 2, ty + 1);
  });
  ty += 18;
  if (ins.open) {
    ty += 6;
    for (const b of body) {
      if (b.label) { ctx.textAlign = 'left'; ctx.font = `800 10px ${FONT}`; ctx.fillStyle = CARD_GOLD; ctx.fillText(b.label, x + pad, ty + 8); ty += 15; }
      ctx.textAlign = 'left'; ctx.font = b.font; ctx.fillStyle = b.color;
      for (const ln of b.lines) { ty += 18; ctx.fillText(ln, x + pad, ty - 4); }
      ty += 6;
    }
  }
  // footer: the expand arrow, and Enter to move on
  const fy = y + h - 14;
  ins.toggle = { x: X + 6 * u, y: Y + (fy - 18) * u, w: 120 * u, h: 26 * u };
  ctx.textAlign = 'left'; ctx.font = `800 12px ${FONT}`; ctx.fillStyle = CARD_GOLD;
  ctx.fillText(ins.open ? '▾ Less' : `▸ More info${touchMode ? '' : ` (${keyLbl('details')})`}`, x + pad, fy);
  if (c.done) {
    ctx.textAlign = 'right'; ctx.font = `900 12px ${FONT}`; ctx.fillStyle = CARD_INK; ctx.globalAlpha = a * (0.6 + 0.4 * Math.sin(now / 300));
    ctx.fillText(`${swingLbl()} · NEXT SHOT`, x + w - pad, fy);
  }
  ctx.globalAlpha = 1; ctx.restore();
}
