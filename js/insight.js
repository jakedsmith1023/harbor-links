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
    rows.push(['EVEN TEMPO', s.loss > 0.004 ? `Your taps wandered ${Math.round(s.uneven)} ms either side of their average → ${Math.round(s.loss * 100)}% off the distance` : 'Evenly spaced: full distance']);
    const offs = taps.map(t => t.off), spread = Math.max(...offs) - Math.min(...offs);
    const worst = offs.reduce((w, v, i) => Math.abs(v) > Math.abs(offs[w]) ? i : w, 0);
    if (at.overswung && Math.abs(s.deg) < Math.abs(s.overDeg) * 0.5) tip = 'Nice save: your downswing timing cancelled most of the overswing.';
    else if (at.overswung) tip = `The overswing added ${Math.round((at.power - 1) * 100)}% distance but cost ${Math.abs(s.overDeg).toFixed(0)}°. Rush to pull a right sway back, drag to push a left one.`;
    else if (s.loss > 0.004 && Math.abs(s.meanOff) <= ON_BEAT_MS) tip = `On time on average, but uneven (${Math.round(spread)} ms between your earliest and latest). Tap ${worst + 1} was furthest off. Even beats go full distance.`;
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
  if (s.cartHit) c.after.push('Hit a golf cart and kicked away');
  if (s.pathHit) c.after.push('Took a big hop off the cart path');
  if (extra) c.after.push(extra);
  // 0.22: where it left you: how far from the hole, and on what
  const d = game.def, r = s.rest;
  if (d && d.pin && r) c.toPin = s.holed ? 0 : Math.hypot(r.x - d.pin.x, r.y - d.pin.y);
  c.lie = s.holed ? 'cup' : s.restLie;
  c.done = true; c.doneAt = performance.now();
}
function insightClear() { ins.card = null; }
function insightClick(x, y) {
  const r = ins.toggle, B = ins.box;
  if (!ins.card || !r) return false;
  if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) { ins.open = !ins.open; Sound.ui(); return true; }
  // 0.23: a click anywhere else on the card is the same as Enter: on to the next shot
  if (B && x >= B.x && x <= B.x + B.w && y >= B.y && y <= B.y + B.h) {
    const now = performance.now();
    if (game.awaitNext && !(typeof tut !== 'undefined' && tut.on) && game.awaitSeen && now - game.awaitSeen > (quick() ? 250 : AWAIT_MS)) nextShot(now);
    return true;
  }
  return false;
}

function wrapLines(text, maxW) {
  const out = [];
  let ln = '';
  for (const w of text.split(' ')) { const t = ln ? ln + ' ' + w : w; if (ctx.measureText(t).width > maxW && ln) { out.push(ln); ln = w; } else ln = t; }
  if (ln) out.push(ln);
  return out;
}
const INS_W = 384;
const INS_LIE = { fairway: 'Fairway', rough: 'Rough', green: 'Green', bunker: 'Bunker', water: 'Water', ob: 'Out of bounds', fringe: 'Fringe', cup: 'In the hole', tee: 'Tee', native: 'Native grass', cut: 'First cut', path: 'Cart path' };
// 0.23: exactly how far off line, in degrees, never a word like "dead straight"
const degTxt = deg => { const a = Math.abs(deg || 0); return a < 0.05 ? '0.0° · on line' : `${a.toFixed(1)}° ${deg < 0 ? 'left' : 'right'}`; };
function beatTxt(c) {
  const s = c.s, real = c.taps.filter(t => !t.missed);
  if (s.n < s.N) return `${s.n} of ${s.N} beats`;
  if (real.every(t => kind(t.off) === 'on')) return 'every beat on time';
  const m = avg(real.map(t => t.off));
  if (s.loss >= 0.015) return `uneven beats: ${Math.round(s.loss * 100)}% short${Math.abs(m) > ON_BEAT_MS ? `, ${Math.abs(Math.round(m))} ms ${m < 0 ? 'early' : 'late'}` : ''}`;
  return Math.abs(m) <= ON_BEAT_MS ? `beats on time on average, ${Math.round(Math.max(...real.map(t => Math.abs(t.off))))} ms at worst` : `beats ${Math.abs(Math.round(m))} ms ${m < 0 ? 'early' : 'late'} on average`;
}
/* 0.22: the shot result, on the same cream card stock as the rest of the game, once the ball has
   stopped. 0.23: it stays until you move on (Enter or a click on it), says exactly how many degrees
   off line it went, how far it went in all, and how your beats were */
function drawInsight(now) {
  const c = ins.card;
  if (!c || !c.done) { ins.toggle = null; ins.box = null; return; }
  const age = now - c.doneAt, inA = easeOut(clamp(age / 280, 0, 1));
  const a = inA, w = INS_W, pad = 18, inner = w - pad * 2, u = HUD.ui * (smallScreen() ? 1.12 : 0.92);
  const s = c.s, INK = CARD_INK, GOLD = CARD_GOLD;
  // 0.24: MORE INFO slides open and shut rather than jumping
  const tgt = ins.open ? 1 : 0, dk = Math.min(50, now - (ins.kT || now)) / 220; ins.kT = now;
  ins.k = ins.k == null ? tgt : ins.k + clamp(tgt - ins.k, -dk, dk);
  const ek = ins.k * ins.k * (3 - 2 * ins.k);
  const body = [];
  if (ins.k > 0) {
    for (const [label, text] of c.rows) { ctx.font = `600 11.5px ${FONT}`; body.push({ label, font: `600 11.5px ${FONT}`, color: INK, lines: wrapLines(text, inner) }); }
    for (const t of c.after) { ctx.font = `600 11.5px ${FONT}`; body.push({ font: `600 11.5px ${FONT}`, color: '#1f3a2acc', lines: wrapLines('· ' + t, inner) }); }
    ctx.font = `italic 600 11.5px ${FONT}`; body.push({ font: `italic 600 11.5px ${FONT}`, color: '#7a5a22', lines: wrapLines(c.tip, inner) });
  }
  let bodyH = 0;
  for (const b of body) bodyH += (b.label ? 13 : 0) + b.lines.length * 15 + 5;
  const BASE = 214, h = BASE + (bodyH + 10) * ek;
  // 0.26: bottom right, over the golfer's view (which has nothing to show until the next shot), so the ball, the
  // green and where it landed stay in sight; in the lesson it's on the left, clear of the coach
  const side = typeof tut !== 'undefined' && tut.on && !$('coach').hidden && $('coach').classList.contains('at-r');
  const X = side ? VIEW.x0 + 30 : HUD.R - w * u, Y = (side ? (VIEW.y0 + VIEW.y1) / 2 - h * u / 2 : HUD.B - h * u) + (1 - inA) * 12;
  ins.box = { x: X, y: Y, w: w * u, h: h * u };
  ctx.save(); ctx.translate(X, Y); ctx.scale(u, u); ctx.globalAlpha = a;
  cardBox(0, 0, w, h, 14);
  rrect(10, 9, w - 20, 4, 2, s.color);                                    // how it was struck, as a colour
  ctx.textAlign = 'center';
  // the club, how far off line, then what kind of shot and how the beats were
  const club = s.style.k === 'full' ? s.club : `${s.club} · ${s.style.n}`;
  ctx.font = `800 8.5px ${FONT}`; ctx.fillStyle = GOLD; if ('letterSpacing' in ctx) ctx.letterSpacing = '2.5px';
  ctx.fillText(club.toUpperCase(), w / 2, 32);
  if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
  const full = s.n === s.N && s.look !== LOOKS.TOP;
  ctx.font = `500 24px ${SERIF}`; ctx.fillStyle = INK; ctx.fillText(full ? degTxt(s.deg) : s.look.text, w / 2, 58, inner);
  ctx.font = `italic 600 11px ${FONT}`; ctx.fillStyle = '#1f3a2a99';
  ctx.fillText([s.tree ? 'clipped a tree' : full ? s.look.text : '', beatTxt(c)].filter(Boolean).join(' · ').replace(/^./, m => m.toUpperCase()), w / 2, 76, inner);
  // five boxes: carry, roll, the whole distance, what's left, and where it finished
  const carry = Math.round(s.carry || 0), tot = s.rest && s.start ? Math.round(Math.hypot(s.rest.x - s.start.x, s.rest.y - s.start.y)) : carry;
  const left = c.toPin == null ? '–' : c.toPin === 0 ? 'Holed' : (c.lie === 'green' || c.toPin < 10) ? `${Math.max(1, Math.round(c.toPin * 3))} ft` : `${Math.round(c.toPin)} yds`;
  const cells = [['CARRY', `${carry}`], ['ROLL', `${Math.max(0, tot - carry)}`], ['TOTAL', `${tot} yds`], ['TO THE HOLE', left], ['NOW IN', INS_LIE[c.lie] || '–']];
  const bw = (inner - 4 * 5) / 5, by = 90;
  cells.forEach(([l, v], j) => {
    const x = pad + j * (bw + 5);
    rrect(x, by, bw, 42, 7, j === 2 ? '#2c4a3320' : '#2c4a3312'); ctx.strokeStyle = '#2c4a332e'; ctx.lineWidth = 1; ctx.beginPath(); ctx.roundRect(x + 0.5, by + 0.5, bw - 1, 41, 7); ctx.stroke();
    ctx.font = `800 6.5px ${FONT}`; ctx.fillStyle = GOLD; if ('letterSpacing' in ctx) ctx.letterSpacing = '1.2px'; ctx.fillText(l, x + bw / 2, by + 14, bw - 6);
    if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
    ctx.font = `800 ${v.length > 8 ? 10 : 13}px ${FONT}`; ctx.fillStyle = c.lie === 'water' && j === 4 ? '#2f5f8a' : INK; ctx.fillText(v, x + bw / 2, by + 32, bw - 6);
  });
  // the taps: a dot each, coloured by timing, how far off in ms under it
  const n = c.taps.length, gap = 40, tx0 = w / 2 - (n - 1) * gap / 2, ty = 152;
  ctx.font = `800 6.8px ${FONT}`; ctx.fillStyle = GOLD; ctx.textAlign = 'left'; if ('letterSpacing' in ctx) ctx.letterSpacing = '1.5px'; ctx.fillText('BEATS', pad, ty + 3);
  if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
  ctx.textAlign = 'center';
  c.taps.forEach((t, i) => {
    const cx = tx0 + i * gap, k = t.missed ? null : kind(t.off), col = t.missed ? '#1f3a2a33' : TAPCOL[k];
    ell(cx, ty, 5, 5, col); ctx.strokeStyle = '#1f3a2a55'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(cx, ty, 5, 0, 7); ctx.stroke();
    ctx.font = `800 7.5px ${FONT}`; ctx.fillStyle = '#1f3a2aaa'; ctx.fillText(t.missed ? 'missed' : Math.abs(t.off) < 6 ? 'perfect' : `${ms(t.off)} ms`, cx, ty + 16);
  });
  let yy = 186;
  if (ek > 0) {
    ctx.save(); ctx.beginPath(); ctx.rect(0, yy - 6, w, (bodyH + 10) * ek); ctx.clip(); ctx.globalAlpha = a * ek;
    ctx.strokeStyle = '#2c4a3326'; line({ x: pad, y: yy - 4 }, { x: w - pad, y: yy - 4 });
    yy += 4; ctx.textAlign = 'left';
    for (const b of body) {
      if (b.label) { ctx.font = `800 7.5px ${FONT}`; ctx.fillStyle = GOLD; ctx.fillText(b.label, pad, yy + 8); yy += 13; }
      ctx.font = b.font; ctx.fillStyle = b.color;
      for (const ln of b.lines) { yy += 15; ctx.fillText(ln, pad, yy - 4); }
      yy += 5;
    }
    ctx.restore();
  }
  const fy = h - 12;
  ctx.strokeStyle = '#2c4a3326'; line({ x: pad, y: fy - 15 }, { x: w - pad, y: fy - 15 });
  ins.toggle = { x: X, y: Y + (fy - 14) * u, w: 140 * u, h: 20 * u };
  ctx.textAlign = 'left'; ctx.font = `800 8.5px ${FONT}`; ctx.fillStyle = GOLD;
  ctx.fillText(ins.open ? '▾ LESS' : `▸ MORE INFO${touchMode ? '' : ` · ${keyLbl('details')}`}`, pad, fy);
  ctx.textAlign = 'right'; ctx.fillStyle = INK; ctx.globalAlpha = a * (0.55 + 0.35 * Math.sin(now / 300));
  ctx.fillText(`${swingLbl()} · NEXT SHOT`, w - pad, fy);
  ctx.globalAlpha = 1; ctx.restore();
}
