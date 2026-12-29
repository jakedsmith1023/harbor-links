'use strict';
// Your golfer, painted from the look you pick in the creator (body, skin, hair, eyes, hat, shirt, trousers, shoes,
// each with its own color): a portrait in smooth shapes (drawAvatar) for the menus, and a jointed figure with a real
// swing (drawFigure) for the course.

const LOOK_OPTS = {
  body: [['m', 'Masculine'], ['f', 'Feminine']],
  skin: ['#ffe0c4', '#f5c9a0', '#e8b48a', '#d19a6c', '#b27a50', '#8f5a36', '#6b4226', '#4a2c18'],
  hair: [['short', 'Short'], ['buzz', 'Buzz'], ['side', 'Side Part'], ['curly', 'Curly'], ['bob', 'Bob'], ['long', 'Long'], ['ponytail', 'Ponytail'], ['bun', 'Bun'], ['mohawk', 'Mohawk']],
  hairCol: ['#1c1612', '#3b2616', '#6b4424', '#8a3a1c', '#c0561e', '#d8b46a', '#eee0c0', '#9a9a9a', '#3a6ad0', '#e070a8'],
  eyes: ['#4a2c18', '#7a5a2a', '#3a7a44', '#3a6ad0', '#6a7480', '#b07a1a'],
  hat: [['none', 'None'], ['cap', 'Cap'], ['beanie', 'Beanie'], ['visor', 'Visor'], ['bucket', 'Bucket'], ['flat', 'Flat Cap'], ['cowboy', 'Cowboy']],
  shirt: [['polo', 'Polo'], ['tee', 'Tee'], ['zip', 'Quarter-Zip'], ['vest', 'Sweater Vest'], ['argyle', 'Argyle']],
  pants: [['trousers', 'Trousers'], ['shorts', 'Shorts'], ['skirt', 'Skirt'], ['joggers', 'Joggers'], ['plaid', 'Plaid']],
  shoes: [['classic', 'Classic'], ['sneakers', 'Sneakers'], ['saddle', 'Saddle'], ['gold', 'Gold Spikes']],
  cloth: ['#f2f0ea', '#1f2f55', '#26262a', '#b8322c', '#2f6a3a', '#6aa8d8', '#e09ab8', '#e8c24a', '#c8b48a', '#8a8a8a', '#6a4a9a', '#e0782c'],
};
const DEFAULT_LOOK = { name: 'Rookie', body: 'm', skin: 2, hair: 'short', hairCol: 1, eyes: 0, hat: 'flat', hatCol: 4, shirt: 'polo', shirtCol: 0, pants: 'trousers', pantsCol: 8, shoes: 'classic', shoesCol: 2 };
function playerLook() { return Object.assign({}, DEFAULT_LOOK, profile.look || {}); }
const playerName = () => (playerLook().name || 'You').slice(0, 14);

const dark = (c, k = 0.28) => mix(c, '#000000', k), light = (c, k = 0.3) => mix(c, '#ffffff', k);
// a look's colours, ready to paint with
function lookCols(L) {
  const cl = i => LOOK_OPTS.cloth[i] || '#f2f0ea';
  return { skin: LOOK_OPTS.skin[L.skin] || LOOK_OPTS.skin[2], hair: LOOK_OPTS.hairCol[L.hairCol] || '#3b2616', eye: LOOK_OPTS.eyes[L.eyes] || '#4a2c18',
    shirt: cl(L.shirtCol), pants: cl(L.pantsCol), shoe: L.shoes === 'gold' ? '#dcae48' : L.shoes === 'classic' ? cl(L.shoesCol) : '#f4f3ee', trim: cl(L.shoesCol), hat: cl(L.hatCol),
    sleeve: L.shirt === 'vest' ? '#f4f2ec' : cl(L.shirtCol), long: ['zip', 'vest', 'argyle'].includes(L.shirt), fem: L.body === 'f' };
}

/* ---------- 0.27: the portrait (your golfer in the closet, the career's scenes, the shop) ----------
   Drawn in smooth shapes at true proportions, a hundred units tall with the feet at 0, lit from the left. Each part
   is one clean shape with a soft shade across it, so it's as sharp at two inches as at two hundred pixels. */
function drawAvatar(g, look, pose, x, y, hpx) {
  const L = look, C = lookCols(L), back = pose === 'back', k = hpx / 100, F = C.fem;
  g.save(); g.translate(x, y); g.scale(k, k); g.lineJoin = 'round'; g.lineCap = 'round';
  const shade = (c, x0, x1) => { const q = g.createLinearGradient(x0, 0, x1, 0); q.addColorStop(0, light(c, 0.1)); q.addColorStop(0.45, c); q.addColorStop(1, dark(c, 0.2)); return q; };
  const P = (d, f) => { g.fillStyle = f; g.fill(new Path2D(d)); };
  const S = (d, c, w) => { g.strokeStyle = c; g.lineWidth = w; g.stroke(new Path2D(d)); };
  const inside = (d, fn) => { g.save(); g.clip(new Path2D(d)); fn(); g.restore(); };
  const E = (cx, cy, rx, ry, c, rot = 0) => { g.fillStyle = c; g.beginPath(); g.ellipse(cx, cy, rx, ry, rot, 0, 7); g.fill(); };
  E(4, 0.5, 22, 3.4, 'rgba(20,30,16,0.24)');

  // a club at their side, its head on the turf
  const club = () => { S('M17.6 -47L23.4 -3.4', '#7d858c', 1.05); S('M17.4 -47L23.2 -3.4', '#d9dee2', 0.45); S('M16.6 -54L18.3 -41', '#23262a', 2); P('M22 -4.6c1.2-.5 2.4-.3 3.2.6 2.2 1.2 4.6 1.8 5.2 3 .3.9-.4 1.4-1.6 1.4h-5.6c-1.4 0-2-1.4-1.7-2.8z', '#3a4047'); P('M23 -3.4c2 .6 4.6 1.3 6.6 2.6-2.4.3-4.6.3-6.4 0z', '#69727b'); };

  // hair that falls behind the shoulders
  const longHair = L.hair === 'long', H = C.hair;
  if (!back && longHair) P('M-8.6 -88C-10.8 -78 -10.4 -72 -9 -67.5C-4 -65 4 -65 9 -67.5C10.4 -72 10.8 -78 8.6 -88Z', dark(H, 0.22));
  if (!back && L.hair === 'bob') P('M-8.4 -89C-10.4 -82 -10 -78 -8.6 -76.4L8.6 -76.4C10 -78 10.4 -82 8.4 -89Z', dark(H, 0.22));

  // shoes
  const shoe = sd => { g.save(); g.scale(sd, 1);
    P('M2.2 -4.8C2 -2 2 -.8 2.4 -.4L11.6 -.4C12.8 -.6 12.4 -2.4 11 -3.2C9.4 -4 8.6 -4.8 8.4 -5.6Z', shade(C.shoe, sd > 0 ? 2 : 12, sd > 0 ? 12 : 2));
    if (L.shoes === 'saddle') P('M5 -5.2L8.6 -5.4C8.4 -3.8 8.4 -2.2 8.8 -1L4.8 -1Z', C.trim);
    if (L.shoes === 'sneakers') S('M5 -3.8L8.4 -1.8M6.4 -4.4L9.4 -2.4', C.trim, 0.8);
    P('M2.2 -1.1L12.2 -1.1C12.5 -.3 12 .3 11.2 .3L3 .3C2.3 .3 2.1 -.4 2.2 -1.1Z', L.shoes === 'classic' ? '#ece8dc' : L.shoes === 'gold' ? '#7a5a18' : '#c9c7bd'); g.restore(); };
  shoe(-1); shoe(1);

  // legs
  const hip = F ? 10.2 : 10, leg = [`M-${hip} -52C-${hip + 0.6} -38 -9.6 -20 -9 -4.2L-2.6 -4.2C-2 -20 -1.2 -34 -.2 -43L0 -52Z`, `M${hip} -52C${hip + 0.6} -38 9.6 -20 9 -4.2L2.6 -4.2C2 -20 1.2 -34 .2 -43L0 -52Z`];
  const calf = sd => { g.save(); g.scale(sd, 1); P('M2.6 -30C2.4 -20 3 -12 3.4 -4.5L7.8 -4.5C8.8 -12 9.6 -18 9 -30Z', shade(C.skin, sd > 0 ? 2 : 9, sd > 0 ? 9 : 2)); P('M3.2 -8.6L8.4 -8.6L8 -4.2L3.4 -4.2Z', '#f4f2ec'); g.restore(); };
  if (L.pants === 'shorts') { calf(-1); calf(1); const s0 = `M-${hip} -52C-${hip + 1.2} -42 -11 -34 -10.8 -27.5L-1.2 -27.5L0 -41L1.2 -27.5L10.8 -27.5C11 -34 ${hip + 1.2} -42 ${hip} -52Z`; P(s0, shade(C.pants, -11, 11)); S('M0 -48L0 -41', dark(C.pants, 0.3), 0.5); S('M-10.6 -29L-1.6 -29M1.6 -29L10.6 -29', dark(C.pants, 0.18), 0.4); }
  else if (L.pants === 'skirt') { calf(-1); calf(1); const s0 = 'M-9.6 -52C-11 -44 -13 -36 -14 -30.5C-6 -28.4 6 -28.4 14 -30.5C13 -36 11 -44 9.6 -52Z'; P(s0, shade(C.pants, -13, 13)); S('M-6.6 -47L-8.4 -29.6M-2.4 -47L-3 -29M2.4 -47L3 -29M6.6 -47L8.4 -29.6', dark(C.pants, 0.2), 0.5); }
  else {
    leg.forEach((d, i) => { P(d, shade(C.pants, i ? 0 : -10, i ? 10 : 0));
      if (L.pants === 'plaid') inside(d, () => { for (let q = -12; q <= 12; q += 4) S(`M${q} -54V0`, light(C.pants, 0.35), 0.5); for (let q = -52; q < 0; q += 4) S(`M-12 ${q}H12`, dark(C.pants, 0.35), 0.5); }); });
    if (L.pants === 'joggers') { S('M-9.8 -50C-10.2 -36 -9.4 -20 -8.6 -7M9.8 -50C10.2 -36 9.4 -20 8.6 -7', light(C.pants, 0.55), 0.9); S('M-8.8 -5.2H-2.8M2.8 -5.2H8.8', dark(C.pants, 0.4), 1.8); }
    else S('M-5.8 -44C-6 -30 -5.8 -16 -5.7 -6M5.8 -44C6 -30 5.8 -16 5.7 -6', dark(C.pants, 0.12), 0.35);
    S('M0 -50L0 -43', dark(C.pants, 0.32), 0.5);
  }

  // arms: the far hand relaxed, the near one on the grip
  const arm = sd => { const up = sd < 0 ? 'M-11.4 -72C-14.6 -66 -15.4 -60 -15.8 -55' : 'M11.4 -72C14.6 -67 15.6 -62 16 -57', lo = sd < 0 ? 'M-15.8 -55C-16.2 -51 -15.9 -48 -15 -44.8' : 'M16 -57C16.6 -53 17 -50 17.4 -47.4', hx = sd < 0 ? -14.8 : 17.5, hy = sd < 0 ? -43.4 : -46.4;
    const skin = sd < 0 ? C.skin : dark(C.skin, 0.1), sl = sd < 0 ? C.sleeve : dark(C.sleeve, 0.13), w = F ? 5 : 5.8;
    if (sd > 0) club();
    S(lo, C.long ? sl : skin, C.long ? w - 0.8 : w - 1.9); if (!C.long) S(up, skin, w - 1.5);
    S(C.long ? up : (sd < 0 ? 'M-11.4 -72C-13.2 -69 -14.2 -66 -14.7 -63' : 'M11.4 -72C13.2 -69 14.2 -66 14.8 -63.6'), sl, w + 0.5);
    E(hx, hy, 2.4, 2.9, skin); if (C.long) S(sd < 0 ? 'M-17 -46.6L-13.4 -45.8' : 'M15.6 -49.2L19.2 -49.6', dark(C.sleeve, 0.22), 0.8); };
  arm(-1); arm(1);

  // body
  const sh = F ? 11.6 : 13.2, wa = F ? 8.2 : 10.2, tuck = L.shirt === 'polo' || L.shirt === 'argyle' || L.shirt === 'tee', hem = tuck ? -51 : -47.5;
  const body = `M-3.6 -78.6C-7 -77.4 -${sh - 2} -76.6 -${sh} -73.6C-${sh + 0.4} -69 -${wa + 1} -62 -${wa} -57C-${wa} -54 -${F ? 9.9 : 10.2} -52 -10.2 ${hem}C-5 ${hem + 1.2} 5 ${hem + 1.2} 10.2 ${hem}C${F ? 9.9 : 10.2} -52 ${wa} -54 ${wa} -57C${wa + 1} -62 ${sh + 0.4} -69 ${sh} -73.6C${sh - 2} -76.6 7 -77.4 3.6 -78.6Z`;
  P(body, shade(C.shirt, -13, 13));
  if (L.shirt === 'argyle') inside(body, () => { for (let r = 0; r < 5; r++) for (let q = -3; q <= 3; q++) { const cx = q * 6 + (r % 2 ? 3 : 0), cy = -75 + r * 5.6; P(`M${cx} ${cy - 5}L${cx + 2.6} ${cy}L${cx} ${cy + 5}L${cx - 2.6} ${cy}Z`, r % 2 ? light(C.shirt, 0.5) : dark(C.shirt, 0.3)); } });
  if (tuck && L.pants !== 'skirt') { P('M-10.2 -52.2C-5 -51 5 -51 10.2 -52.2L10.2 -49.4C5 -48.2 -5 -48.2 -10.2 -49.4Z', '#33271d'); if (!back) { g.fillStyle = '#d2b061'; g.fillRect(-1.5, -51.2, 3, 2.3); g.fillStyle = '#33271d'; g.fillRect(-0.7, -50.5, 1.4, 0.9); } }
  if (!tuck) S(`M-10 ${hem - 1.6}C-5 ${hem - 0.4} 5 ${hem - 0.4} 10 ${hem - 1.6}`, dark(C.shirt, 0.22), 0.5);
  // neck, then the collar over it
  P('M-3.2 -82L3.2 -82L3.8 -77C2 -75.4 -2 -75.4 -3.8 -77Z', dark(C.skin, 0.13));
  if (back) P('M-4.4 -79C-2 -77.6 2 -77.6 4.4 -79L5 -76.4C2 -75 -2 -75 -5 -76.4Z', L.shirt === 'vest' ? '#f4f2ec' : light(C.shirt, 0.16));
  else if (L.shirt === 'polo' || L.shirt === 'argyle') { P('M-4 -79.2L0 -74.6L-3 -71.8L-6.2 -76.8Z', light(C.shirt, 0.2)); P('M4 -79.2L0 -74.6L3 -71.8L6.2 -76.8Z', dark(C.shirt, 0.07)); S('M0 -74.4L0 -67.4', dark(C.shirt, 0.24), 0.6); E(0, -71.8, 0.45, 0.45, light(C.shirt, 0.6)); E(0, -69.2, 0.45, 0.45, light(C.shirt, 0.6)); }
  else if (L.shirt === 'zip') { P('M-4.4 -80L4.4 -80L5 -76C2 -74.6 -2 -74.6 -5 -76Z', dark(C.shirt, 0.16)); S('M0 -78.8L0 -66', '#e2ded2', 0.7); E(0, -65.6, 0.7, 0.9, '#e2ded2'); }
  else if (L.shirt === 'vest') { P('M-4.6 -79.2L0 -67L4.6 -79.2L3 -80L-3 -80Z', '#f4f2ec'); P('M-4 -79.6L0 -75L-2.6 -72.6L-5 -77Z', '#ffffff'); P('M4 -79.6L0 -75L2.6 -72.6L5 -77Z', '#e4e1d8'); S('M-4.8 -78.6L0 -66.6L4.8 -78.6', dark(C.shirt, 0.28), 0.9); }
  else { P('M-3.6 -78.8C-2 -75.4 2 -75.4 3.6 -78.8Z', dark(C.skin, 0.06)); S('M-4 -78.8C-2.2 -75 2.2 -75 4 -78.8', dark(C.shirt, 0.18), 0.8); }

  // head
  const hy = -87.4;
  if (!back) { E(-7.3, hy + 0.6, 1.4, 2, dark(C.skin, 0.06)); E(7.3, hy + 0.6, 1.4, 2, dark(C.skin, 0.2)); }
  const face = F ? 'M-7 -90C-7.4 -84.6 -5 -79.2 0 -78.6C5 -79.2 7.4 -84.6 7 -90C6.6 -97.4 -6.6 -97.4 -7 -90Z' : 'M-7.2 -90C-7.5 -84.4 -5.8 -79.4 -2 -78.4L2 -78.4C5.8 -79.4 7.5 -84.4 7.2 -90C6.8 -97.6 -6.8 -97.6 -7.2 -90Z';
  P(face, shade(C.skin, -8, 8));
  if (!back) {
    const br = dark(H, 0.1);
    E(-2.9, hy, 1.15, 1.3, '#ffffff'); E(2.9, hy, 1.15, 1.3, '#ffffff'); E(-2.8, hy, 0.85, 1.1, C.eye); E(3, hy, 0.85, 1.1, C.eye); E(-2.55, hy - 0.35, 0.3, 0.3, '#ffffff'); E(3.25, hy - 0.35, 0.3, 0.3, '#ffffff');
    S(`M-4.4 ${hy - 1.1}Q-2.9 ${hy - 2.1} -1.5 ${hy - 1.1}M1.5 ${hy - 1.1}Q2.9 ${hy - 2.1} 4.4 ${hy - 1.1}`, F ? '#2a1a12' : dark(C.skin, 0.45), F ? 0.6 : 0.35);
    S(`M-4.6 ${hy - 3}Q-3 ${hy - 3.9} -1.5 ${hy - 3.1}M1.5 ${hy - 3.1}Q3 ${hy - 3.9} 4.6 ${hy - 3}`, br, F ? 0.55 : 0.85);
    S(`M.2 ${hy + 0.6}Q1.2 ${hy + 2.4} -.4 ${hy + 2.6}`, dark(C.skin, 0.25), 0.45);
    S(`M-2.2 ${hy + 4.6}Q0 ${hy + 6.1} 2.4 ${hy + 4.4}`, F ? mix(C.skin, '#a8323a', 0.6) : dark(C.skin, 0.42), 0.6);
    E(-4.6, hy + 2.6, 1.5, 1, mix(C.skin, '#e0605a', 0.3) + '66'); E(4.8, hy + 2.6, 1.4, 1, mix(C.skin, '#e0605a', 0.3) + '55');
  }

  // hair
  const hs = shade(H, -8, 8), curls = pts => pts.forEach(([a, b, r]) => { E(a, b, r, r, H); E(a - r * 0.25, b - r * 0.3, r * 0.5, r * 0.45, light(H, 0.14)); });
  if (back) {
    if (L.hair === 'mohawk') { P(face, dark(C.skin, 0.04)); P('M-2 -99C-2.4 -92 -2 -84 -1.4 -81L1.4 -81C2 -84 2.4 -92 2 -99C.8 -100.6 -.8 -100.6 -2 -99Z', hs); }
    else {
      const lo = { buzz: -84.6, short: -83.4, side: -83.4, curly: -81, bob: -76.4, long: -66.4, ponytail: -82.4, bun: -82.4 }[L.hair] || -82, ww = L.hair === 'long' || L.hair === 'bob' ? 9 : 6.6;
      P(`M-7.6 -90C-8 -99 8 -99 7.6 -90C${ww + 0.4} -86 ${ww} ${lo + 3} ${ww - 1.6} ${lo}C3 ${lo + 1.4} -3 ${lo + 1.4} -${ww - 1.6} ${lo}C-${ww} ${lo + 3} -${ww + 0.4} -86 -7.6 -90Z`, hs);
      if (L.hair === 'curly') curls([[-6, -93, 3], [0, -96, 3.2], [6, -93, 3], [-7, -87, 2.8], [7, -87, 2.8], [-3, -90, 3], [3, -90, 3], [-4, -83, 2.6], [4, -83, 2.6], [0, -85, 3]]);
      else S('M-4 -93Q-5 -87 -4 -82M0 -94Q0 -88 0 -82M4 -93Q5 -87 4 -82', dark(H, 0.16), 0.4);
      if (L.hair === 'ponytail') { P('M-1.6 -88C-4 -82 -3.4 -74 0 -68C3.4 -74 4 -82 1.6 -88Z', hs); S('M-1.8 -87.4L1.8 -87.4', '#c9a25a', 1.2); }
      if (L.hair === 'bun') { E(0, -97.6, 3.6, 3.2, H); E(-0.9, -98.4, 1.6, 1.2, light(H, 0.16)); }
    }
  } else if (L.hair === 'mohawk') P('M-2.2 -92.4C-2.8 -97 -2 -101 0 -101.6C2 -101 2.8 -97 2.2 -92.4Q0 -91.4 -2.2 -92.4Z', hs);
  else if (L.hair === 'buzz') P('M-7.3 -89.4C-7.8 -98 7.8 -98 7.3 -89.4C6.6 -92.4 5 -94 0 -94C-5 -94 -6.6 -92.4 -7.3 -89.4Z', dark(H, 0.05));
  else {
    if (longHair || L.hair === 'bob') { const lo = longHair ? -68 : -77; P(`M-7 -92C-9.6 -88 -10 -78 -9 ${lo}C-8 ${lo + 0.6} -7 ${lo + 0.4} -6.6 ${lo - 0.6}C-7.4 -78 -7.2 -84 -6 -90Z`, H); P(`M7 -92C9.6 -88 10 -78 9 ${lo}C8 ${lo + 0.6} 7 ${lo + 0.4} 6.6 ${lo - 0.6}C7.4 -78 7.2 -84 6 -90Z`, dark(H, 0.14)); }
    if (L.hair === 'curly') curls([[-7, -89, 2.6], [7, -89, 2.6], [-6.4, -93.4, 3], [6.4, -93.4, 3], [-3, -96.4, 3.2], [3, -96.4, 3.2], [0, -94.4, 2.6]]);
    else if (L.hair === 'side') P('M-7.4 -87.6C-9.6 -101 9 -103 7.5 -87.6C7 -90 6.4 -91.2 5.4 -92C2 -91.6 -2 -92 -4.2 -94C-5 -92 -6.6 -91 -7.4 -87.6Z', hs);
    else if (F) P('M-7.4 -88C-9.6 -101.6 9.6 -101.6 7.4 -88C6.6 -91 4.4 -93.4 .6 -94.4C-2.6 -93.4 -6 -91.6 -7.4 -88Z', hs);
    else P('M-7.4 -87.4C-9.4 -102 9.4 -102 7.4 -87.4C7 -89.6 6.4 -91 5.6 -92C2.4 -93 -1 -91.4 -5.4 -92.4C-6.4 -91.2 -7 -89.8 -7.4 -87.4Z', hs);
    if (L.hair === 'ponytail') P('M7 -91C10.4 -89 10.4 -80 8.4 -75C7.8 -80 7.6 -86 6.6 -89Z', dark(H, 0.12));
    if (L.hair === 'bun') { E(0, -99.4, 3.2, 2.8, H); E(-0.8, -100.2, 1.4, 1, light(H, 0.16)); }
  }

  // hats
  const hc = shade(C.hat, -8, 8), hd = dark(C.hat, 0.26), crown = 'M-7.9 -91.4C-8.6 -101.4 8.6 -101.4 7.9 -91.4C4 -92.6 -4 -92.6 -7.9 -91.4Z';
  switch (L.hat) {
    case 'cap': P(crown, hc); S('M0 -98.9L0 -92.4M-4.4 -97.8Q-5.2 -95 -5 -92M4.4 -97.8Q5.2 -95 5 -92', dark(C.hat, 0.14), 0.35); E(0, -98.9, 0.8, 0.5, hd);
      if (back) P('M-3 -92.3C-2.4 -95 2.4 -95 3 -92.3Z', back && L.hair !== 'mohawk' ? H : C.skin); else { P('M-7.6 -91.8C-4 -93.6 4 -93.6 7.6 -91.8C9 -90.4 8.6 -89.6 7.6 -89.8C3.6 -91.2 -3.6 -91.2 -7.6 -89.8C-8.6 -89.6 -9 -90.4 -7.6 -91.8Z', hd); E(0, -95.4, 1.7, 1.5, light(C.hat, 0.75) + 'cc'); } break;
    case 'beanie': P('M-8 -90.6C-9.4 -103 9.4 -103 8 -90.6Z', hc); S('M-4 -99Q-5 -95.6 -4.8 -93M0 -99.8V-93M4 -99Q5 -95.6 4.8 -93', dark(C.hat, 0.16), 0.5); P('M-8.3 -93.4C-4 -94.6 4 -94.6 8.3 -93.4L8.1 -89.8C4 -91 -4 -91 -8.1 -89.8Z', light(C.hat, 0.16)); E(0, -101, 2.3, 2.1, '#f4f2ec'); break;
    case 'visor': P('M-7.9 -94C-4 -95.4 4 -95.4 7.9 -94L7.8 -91C4 -92.4 -4 -92.4 -7.8 -91Z', hc); if (!back) P('M-7.6 -91.8C-4 -93.6 4 -93.6 7.6 -91.8C9 -90.2 8.6 -89.4 7.6 -89.6C3.6 -91 -3.6 -91 -7.6 -89.6C-8.6 -89.4 -9 -90.2 -7.6 -91.8Z', hd); break;
    case 'bucket': P('M-7 -91.6L-6 -98.4C-3 -100 3 -100 6 -98.4L7 -91.6Z', hc); P('M-7 -93.2C-3 -94.2 3 -94.2 7 -93.2C9.6 -91.6 11.4 -89.4 11 -88.4C5 -90.6 -5 -90.6 -11 -88.4C-11.4 -89.4 -9.6 -91.6 -7 -93.2Z', dark(C.hat, 0.12)); S('M-6.9 -93.3C-3 -94.4 3 -94.4 6.9 -93.3', hd, 0.5); break;
    case 'flat': P('M-8.3 -91.8C-10 -97 -5 -99.8 0 -99.6C5.4 -99.6 10 -96.6 8.5 -91.8C4 -93.2 -4 -93.2 -8.3 -91.8Z', hc); S('M0 -99.4Q-1 -96 -1.4 -93M-5 -98.2Q-6.4 -95.4 -6 -92.6M5 -98.2Q6.4 -95.4 6 -92.6', dark(C.hat, 0.12), 0.35); if (!back) P('M-7.6 -92.2C-4 -93.8 4 -93.8 7.6 -92.2C8.6 -91 8.2 -90 7.2 -90.2C3.6 -91.4 -3.6 -91.4 -7.2 -90.2C-8.2 -90 -8.6 -91 -7.6 -92.2Z', hd); break;
    case 'cowboy': P('M-6.8 -92C-7.4 -100 -4.4 -102 -1.8 -101C-.8 -100.2 .8 -100.2 1.8 -101C4.4 -102 7.4 -100 6.8 -92Z', hc); P('M-6.9 -94.6C-3 -95.6 3 -95.6 6.9 -94.6L6.9 -92.6C3 -93.6 -3 -93.6 -6.9 -92.6Z', dark(C.hat, 0.5)); P('M-15 -94.6C-11 -93 -8 -93.4 -6.9 -93.4C-3 -94.2 3 -94.2 6.9 -93.4C8 -93.4 11 -93 15 -94.6C14 -90.6 9 -89.4 6 -90C3 -90.8 -3 -90.8 -6 -90C-9 -89.4 -14 -90.6 -15 -94.6Z', dark(C.hat, 0.1)); break;
  }
  g.restore();
}

/* ---------- 0.27: the golfer on the course ----------
   A jointed figure posed in three dimensions and seen through the course's own camera, so the swing is a real one:
   the shoulders turn, the arms and club travel one tilted plane from the ball up over the shoulder, through it and
   round to the finish. Lengths are in body heights: f toward the ball, t toward the target, u up.
   base: the feet on screen; F and T: one body height toward the ball and toward the target, on screen. */
const BALL_F = 0.47;                        // how far in front of the feet the ball sits, in body heights
function drawFigure(g, base, F, T, size, look, ph, o = {}) {
  const C = lookCols(look), A = Math.abs(ph), fin = Math.max(0, -ph), top = Math.max(0, ph);
  const at = (f, t, u) => ({ x: base.x + F.x * f + T.x * t, y: base.y + F.y * f + T.y * t - size * u, d: f * F.y + t * T.y });
  const ps = 1.5 * ph, ph2 = 0.75 * ph, hipT = 0.05 * fin - 0.02 * top, nk = lerp(0.14, 0.05, fin), nu = lerp(0.79, 0.83, fin);
  const hip = s => at(-0.05 + Math.sin(ph2) * 0.065 * s, hipT + Math.cos(ph2) * 0.065 * s, 0.5), sho = s => at(nk - 0.02 + Math.sin(ps) * 0.105 * s, hipT * 1.1 + Math.cos(ps) * 0.105 * s, nu - 0.03);
  const kneeR = at(0.05, -0.11 + 0.1 * fin, 0.27), kneeL = at(0.05 + 0.02 * top, 0.11 - 0.04 * top, 0.27), footR = at(0, -0.12 + 0.03 * fin, 0.02 + 0.05 * fin), footL = at(0, 0.12, 0.02);
  // the arms and club, swung in their plane about the chest
  const cf = nk - 0.03, cu = nu - 0.06, len = Math.hypot(BALL_F - cf, cu), Df = (BALL_F - cf) / len, Du = -cu / len, r = 0.35, clubL = len - r;
  const a = ph >= 0 ? -2.15 * ph : 2.35 * fin, ac = a + (ph >= 0 ? -1.55 * Math.pow(top, 0.8) : 1.5 * Math.pow(fin, 1.4)), dir = q => [Df * Math.cos(q), Math.sin(q), Du * Math.cos(q)];
  const h = dir(a), c = dir(ac), H3 = [cf + h[0] * r, hipT + h[1] * r, cu + h[2] * r];
  if (o.wave != null) { H3[0] = 0.1; H3[1] = 0.05 + o.wave * 0.14; H3[2] = 1.0; c[0] = 0; c[1] = o.wave; c[2] = 0.9; }
  const hands = at(...H3), tip = at(H3[0] + c[0] * clubL, H3[1] + c[1] * clubL, H3[2] + c[2] * clubL);
  const elbow = s => { const S0 = sho(s), k = 0.52; return { x: lerp(S0.x, hands.x, k) + (s < 0 ? -1 : 0.3) * size * 0.03 * A, y: lerp(S0.y, hands.y, k) + size * 0.035 * (s < 0 ? 1 : 0.3) }; };
  const prim = [], ln = (pts, w, col) => prim.push({ pts, w: w * size, col }), dot = (p, rr, col) => prim.push({ p, r: rr * size, col });
  const shin = L => look.pants === 'shorts' || look.pants === 'skirt' ? C.skin : C.pants;
  const club = () => { ln([hands, tip], 0.02, '#c9d0d5'); const q = 0.05; ln([{ x: tip.x - F.x * q * 0.3, y: tip.y - F.y * q * 0.3 }, { x: tip.x + F.x * q * 0.9, y: tip.y + F.y * q * 0.9 }], 0.045, '#33393f'); ln([hands, { x: lerp(hands.x, tip.x, 0.2), y: lerp(hands.y, tip.y, 0.2) }], 0.03, '#24272b'); };
  const legOf = (H0, K, B, s) => { ln([K, B], 0.062, shade2(shin(), s)); ln([H0, K], 0.088, shade2(C.pants, s)); ln([B, { x: B.x + F.x * 0.075, y: B.y + F.y * 0.075 }], 0.05, shade2(C.shoe, s)); };
  const armOf = s => { const S0 = sho(s), E0 = elbow(s); ln([E0, hands], 0.045, shade2(C.long ? C.sleeve : C.skin, s)); ln([S0, E0], 0.062, shade2(C.sleeve, s)); };
  const head = at(nk + 0.05, hipT * 1.1, nu + 0.115), hr = 0.072;
  const clubBack = ph > 0.45 || fin > 0.5;
  if (clubBack) club();
  legOf(hip(1), kneeL, footL, 1); armOf(1);
  legOf(hip(-1), kneeR, footR, 0);
  if (look.pants === 'skirt') prim.push({ poly: [hip(1), hip(-1), at(0.02, -0.14, 0.32), at(0.06, 0.12, 0.32)], w: size * 0.05, col: C.pants });
  const sR = sho(-1), sL = sho(1), hR = hip(-1), hL = hip(1);
  prim.push({ poly: [sR, sL, hL, hR], w: size * 0.085, col: C.shirt });
  prim.push({ poly: [sR, { x: lerp(sR.x, sL.x, 0.4), y: lerp(sR.y, sL.y, 0.4) }, { x: lerp(hR.x, hL.x, 0.4), y: lerp(hR.y, hL.y, 0.4) }, hR], w: size * 0.05, col: light(C.shirt, 0.12), top: true });
  ln([at(nk, hipT, nu), head], 0.05, dark(C.skin, 0.12));
  // hair behind, face, then the hat with its brim toward the ball
  const bk = { x: head.x - F.x * 0.022, y: head.y - F.y * 0.022 - size * 0.008 };
  if (look.hair === 'long' || look.hair === 'ponytail' || look.hair === 'bob') ln([bk, { x: bk.x - F.x * 0.05, y: bk.y - F.y * 0.05 + size * (look.hair === 'bob' ? 0.06 : 0.14) }], look.hair === 'ponytail' ? 0.05 : 0.09, dark(C.hair, 0.1));
  if (look.hair !== 'mohawk') dot(bk, hr * 1.06, C.hair);
  dot({ x: head.x + F.x * 0.014, y: head.y + F.y * 0.014 + size * 0.006 }, hr * 0.93, C.skin);
  if (look.hat !== 'none') {
    const hy = head.y - size * 0.03, br = look.hat === 'cowboy' || look.hat === 'bucket' ? 0.13 : 0.1;
    if (look.hat === 'cowboy' || look.hat === 'bucket') ln([{ x: head.x - F.x * br, y: hy - F.y * br * 0.4 }, { x: head.x + F.x * br, y: hy + F.y * br * 0.4 }], 0.035, dark(C.hat, 0.2));
    else if (look.hat !== 'beanie') ln([{ x: head.x, y: hy }, { x: head.x + F.x * 0.12, y: hy + F.y * 0.1 }], 0.03, dark(C.hat, 0.25));
    prim.push({ dome: { x: head.x - F.x * 0.006, y: hy + size * 0.006 }, r: hr * 1.08 * size, col: C.hat });
  } else if (look.hair !== 'buzz') prim.push({ dome: { x: head.x - F.x * 0.012, y: head.y - size * 0.016 }, r: hr * 1.04 * size, col: C.hair });
  armOf(-1); dot(hands, 0.032, '#f3efe4');           // a white glove on the grip
  if (!clubBack) club();
  // a soft dark edge all round first, so the figure reads against the grass, then the figure itself
  g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
  g.fillStyle = 'rgba(18,30,14,0.26)'; g.beginPath(); g.ellipse(base.x + size * 0.16, base.y + size * 0.02, size * 0.3, size * 0.075, 0, 0, 7); g.fill();
  for (const pass of [0, 1]) for (const p of prim) {
    const e = pass ? 0 : p.w && p.w < size * 0.025 ? size * 0.004 : Math.max(0.6, size * 0.013), col = pass ? p.col : 'rgba(24,34,20,0.72)';
    if (!pass && p.top) continue;
    g.fillStyle = g.strokeStyle = col;
    if (p.pts) { g.lineWidth = Math.max(pass ? 0.9 : 0, p.w) + e * 2; g.beginPath(); p.pts.forEach((q, i) => i ? g.lineTo(q.x, q.y) : g.moveTo(q.x, q.y)); g.stroke(); }
    else if (p.poly) { g.lineWidth = p.w + e * 2; g.beginPath(); p.poly.forEach((q, i) => i ? g.lineTo(q.x, q.y) : g.moveTo(q.x, q.y)); g.closePath(); g.fill(); g.stroke(); }
    else if (p.dome) { g.beginPath(); g.ellipse(p.dome.x, p.dome.y, p.r + e, p.r + e, 0, Math.PI, 0); g.closePath(); g.fill(); }
    else { g.beginPath(); g.arc(p.p.x, p.p.y, p.r + e, 0, 7); g.fill(); }
  }
  g.restore();
}
const shade2 = (c, far) => far ? dark(c, 0.16) : c;
// the same figure at a spot on the course, playing toward a heading (its feet at x, y in yards)
function figureAt(x, y, heading, look, ph, size = figPx(), o) {
  const b = iso(x, y), s = Math.sin(heading), c = Math.cos(heading), r = iso(x + c, y - s), f = iso(x + s, y + c), k = size / cam.S;
  drawFigure(ctx, o && o.at || b, { x: (r.x - b.x) * k, y: (r.y - b.y) * k }, { x: (f.x - b.x) * k, y: (f.y - b.y) * k }, size, look, ph, o);
}
// where their feet go for a ball at (x, y)
const stanceFor = (x, y, heading) => { const d = BALL_F * figPx() / cam.S; return { x: x - Math.cos(heading) * d, y: y + Math.sin(heading) * d }; };
/* 0.26: the club in a golfer's hands, and where it is in the swing: 0 at the ball, up to 1 at the top (and a touch past),
   then back through 0 to -1, the finish. Yours follows your hold and your beats; a computer player's goes on its own. */
function swingPhase(now) {
  const thru = t => -easeOut(clamp(t / 420, 0, 1));
  if (game.cpuSw) { const t = now - game.cpuSw.t0, p = Math.min(1.05, 0.35 + 0.65 * game.cpuSw.inp.at.power); return t < 250 ? 0 : t < 950 ? p * Math.sin((t - 250) / 700 * Math.PI / 2) : p * (1 - clamp((t - 950) / 350, 0, 1) ** 2); }
  if (sw.state === 'back') return Math.min(1.08, swPower(now));
  if (sw.state === 'down') { const L = sw.shapeOff + sw.N * sw.T.down, k = clamp((now - sw.release) / Math.max(1, L), 0, 1); return Math.min(1.08, sw.at.power) * (1 - k * k); }
  if (sw.state === 'flight' && sw.shot) return thru(now - sw.shot.t0) * Math.min(1, 0.4 + 0.6 * sw.at.power);
  if (sw.state === 'rest' && sw.shot) return -Math.min(1, 0.4 + 0.6 * sw.at.power);
  if (sw.state === 'practice' && sw.ghost) return thru(now - sw.ghost.t0) * Math.min(1, 0.4 + 0.6 * sw.at.power);
  return 0;
}
// on the course: standing to the ball, swinging, and holding the finish while it flies
function drawGolferOnCourse(items) {
  if (game.view === 'putt') return;
  const h = game.heading + (sw.aim || 0), o = game.ball, p = stanceFor(o.x, o.y, h);
  const look = (game.mode === 'round' && activeP().look) || playerLook();
  items.push({ b: iso(p.x, p.y), draw: b => {
    const now = performance.now(), size = figPx(), dn = dance(now);
    if (!dn) return figureAt(p.x, p.y, h, look, swingPhase(now), size);
    // Tempo Time: a little dance, hopping on the beat and waving the club from side to side
    figureAt(p.x, p.y, h, look, 0, size, { at: { x: b.x + dn.sway * size * 0.06, y: b.y - dn.hop * size * 0.3 }, wave: dn.sway });
  } });
}

// a look for a friend or a computer player: any free options, picked by a seed so it stays the same
function randomLook(seed, name) {
  let x = (seed * 2654435761) >>> 0;
  const R = n => { x = (x * 1664525 + 1013904223) >>> 0; return x % n; };
  const pick = (k, list) => { const open = list.filter(([v]) => wearOpen(k, v) || k === 'body' || k === 'hair'); return open[R(open.length)][0]; };
  return { name, body: pick('body', LOOK_OPTS.body), skin: R(LOOK_OPTS.skin.length), hair: pick('hair', LOOK_OPTS.hair), hairCol: R(8), eyes: R(LOOK_OPTS.eyes.length),
    hat: ['none', 'cap', 'visor', 'beanie', 'bucket', 'flat'][R(6)], hatCol: R(12), shirt: ['polo', 'tee', 'zip', 'vest'][R(4)], shirtCol: R(12),
    pants: ['trousers', 'shorts', 'joggers'][R(3)], pantsCol: R(12), shoes: ['classic', 'sneakers', 'saddle'][R(3)], shoesCol: R(12) };
}
