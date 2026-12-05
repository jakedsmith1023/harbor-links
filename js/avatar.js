'use strict';
// Your golfer: a 16×30 pixel-art sprite painted from the look you pick in the creator (body, skin, hair,
// eyes, hat, shirt, trousers, shoes, each with its own color), front and back, with a dark outline.
// Sprites are painted once per look and pose, then drawn crisp at any size.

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
const DEFAULT_LOOK = { name: 'Rookie', body: 'm', skin: 2, hair: 'short', hairCol: 1, eyes: 0, hat: 'cap', hatCol: 1, shirt: 'polo', shirtCol: 0, pants: 'trousers', pantsCol: 8, shoes: 'classic', shoesCol: 2 };
function playerLook() { return Object.assign({}, DEFAULT_LOOK, profile.look || {}); }
const playerName = () => (playerLook().name || 'You').slice(0, 14);

const avatarCache = new Map();
function avatarSprite(look, pose) {
  const key = pose + JSON.stringify(look);
  if (avatarCache.has(key)) return avatarCache.get(key);
  if (avatarCache.size > 24) avatarCache.clear();
  const c = document.createElement('canvas'); c.width = 18; c.height = 32;
  const g = c.getContext('2d');
  paintGolfer(g, look, pose === 'back');
  outline(g, c.width, c.height);
  avatarCache.set(key, c);
  return c;
}
const dark = (c, k = 0.28) => mix(c, '#000000', k), light = (c, k = 0.3) => mix(c, '#ffffff', k);
function paintGolfer(g, L, back) {
  const P = (x, y, c) => { g.fillStyle = c; g.fillRect(x + 1, y + 1, 1, 1); };
  const R = (x0, y0, x1, y1, c, shade = true) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) P(x, y, shade && x === x1 && x1 > x0 ? dark(c, 0.18) : c); };
  const skin = LOOK_OPTS.skin[L.skin] || LOOK_OPTS.skin[2], hairC = LOOK_OPTS.hairCol[L.hairCol] || '#3b2616';
  const cl = i => LOOK_OPTS.cloth[i] || '#f2f0ea', shirtC = cl(L.shirtCol), pantsC = cl(L.pantsCol), shoeC = cl(L.shoesCol), hatC = cl(L.hatCol);
  const fem = L.body === 'f', long = ['zip', 'vest', 'argyle'].includes(L.shirt);
  // legs and trousers (rows 20-27)
  const legs = (y0, y1, c) => { R(5, y0, 7, y1, c); R(8, y0, 10, y1, c); };
  if (L.pants === 'shorts') { R(5, 20, 10, 23, pantsC); P(7, 23, dark(pantsC)); P(8, 23, dark(pantsC)); legs(24, 26, skin); legs(27, 27, '#f4f2ee'); }
  else if (L.pants === 'skirt') { R(5, 20, 10, 21, pantsC); R(4, 22, 11, 24, pantsC); for (let x = 4; x <= 11; x += 2) P(x, 24, dark(pantsC, 0.15)); legs(25, 26, skin); legs(27, 27, '#f4f2ee'); }
  else {
    legs(20, 27, pantsC); P(7, 21, dark(pantsC)); P(8, 21, dark(pantsC));
    if (L.pants === 'joggers') { legs(27, 27, dark(pantsC, 0.35)); for (let y = 21; y <= 26; y++) { P(5, y, light(pantsC, 0.4)); P(10, y, light(pantsC, 0.4)); } }
    if (L.pants === 'plaid') for (let y = 20; y <= 27; y++) for (let x = 5; x <= 10; x++) if (y % 3 === 0 || x % 3 === 0) P(x, y, (x + y) % 2 ? dark(pantsC, 0.3) : light(pantsC, 0.25));
  }
  R(5, 20, 10, 20, L.pants === 'skirt' ? dark(pantsC, 0.2) : '#2a2018', false);              // belt
  if (L.pants !== 'skirt') P(back ? 7 : 7, 20, back ? '#2a2018' : '#c8a860');
  // shoes (rows 28-29)
  const shoe = (x0, x1) => {
    if (L.shoes === 'sneakers') { R(x0, 28, x1, 28, '#f6f6f2', false); P(x0 + 1, 28, shoeC); R(x0, 29, x1, 29, '#bdbdb6', false); }
    else if (L.shoes === 'saddle') { R(x0, 28, x1, 28, '#f6f6f2', false); P(x0 + 1, 28, shoeC); P(x0 + 2, 28, shoeC); R(x0, 29, x1, 29, '#2a2018', false); }
    else if (L.shoes === 'gold') { R(x0, 28, x1, 28, '#e4b44c', false); P(x0, 28, '#fff3c4'); R(x0, 29, x1, 29, '#7a5a18', false); }
    else { R(x0, 28, x1, 28, shoeC, false); R(x0, 29, x1, 29, '#f2f0ea', false); }
  };
  shoe(4, 7); shoe(8, 11);
  // torso (rows 12-19), narrower at the waist for the feminine build
  const torsoRow = y => fem && y >= 16 ? [5, 10] : [4, 11];
  for (let y = 12; y <= 19; y++) { const [a, b] = torsoRow(y); R(a, y, b, y, shirtC); }
  if (L.shirt === 'argyle') for (let y = 13; y <= 19; y++) { const [a, b] = torsoRow(y); for (let x = a; x <= b; x++) { const d = (Math.abs(((x - 4) % 4) - 2) + Math.abs(((y - 13) % 4) - 2)); if (d === 2) P(x, y, light(shirtC, 0.45)); else if (d === 0) P(x, y, dark(shirtC, 0.35)); } }
  // arms: short sleeves show skin, long sleeves don't; the vest has white sleeves under it
  const sleeve = L.shirt === 'vest' ? '#f2f0ea' : shirtC;
  for (const x of [2, 3, 12, 13]) for (let y = 12; y <= 19; y++) {
    if (x === 2 || x === 13) { if (y < 13) continue; }
    P(x, y, long || y <= 14 ? (x === 13 || x === 3 ? dark(sleeve, 0.15) : sleeve) : skin);
  }
  for (const x of [2, 3, 12, 13]) P(x, 20, dark(skin, 0.08));      // hands
  if (!back) {
    if (L.shirt === 'polo') { R(6, 12, 9, 12, light(shirtC, 0.35), false); P(7, 13, dark(shirtC, 0.3)); P(7, 14, dark(shirtC, 0.3)); }
    if (L.shirt === 'tee') { P(7, 12, skin); P(8, 12, skin); }
    if (L.shirt === 'zip') { R(6, 12, 9, 12, dark(shirtC, 0.3), false); for (let y = 12; y <= 16; y++) P(7, y, '#d8d4cc'); }
    if (L.shirt === 'vest') { P(7, 12, '#f2f0ea'); P(8, 12, '#f2f0ea'); P(7, 13, '#f2f0ea'); P(8, 13, '#f2f0ea'); P(6, 12, '#f2f0ea'); P(9, 12, '#f2f0ea'); }
  } else R(6, 12, 9, 12, L.shirt === 'polo' || L.shirt === 'zip' ? light(shirtC, 0.25) : L.shirt === 'vest' ? '#f2f0ea' : shirtC, false);
  // neck and head (rows 3-11)
  R(7, 11, 8, 11, dark(skin, 0.15), false);
  R(5, 3, 10, 10, skin);
  P(5, 10, dark(skin, 0.1)); P(10, 10, dark(skin, 0.25)); P(5, 3, dark(skin, 0.05));
  P(4, 6, skin); P(11, 6, dark(skin, 0.2)); P(4, 7, skin); P(11, 7, dark(skin, 0.2));      // ears
  if (!back) {
    const eye = LOOK_OPTS.eyes[L.eyes] || '#4a2c18';
    P(6, 7, eye); P(9, 7, eye);
    if (fem) { P(5, 6, '#2a1a12'); P(10, 6, '#2a1a12'); }
    P(7, 9, dark(skin, 0.3)); P(8, 9, dark(skin, 0.3));
    if (fem) { P(5, 8, mix(skin, '#e07a7a', 0.35)); P(10, 8, mix(skin, '#e07a7a', 0.35)); }
  }
  // hair
  // under a hat, hair only shows below its band: nothing pokes out of the top
  const top = { cap: 4, beanie: 5, bucket: 5, flat: 4, cowboy: 5 }[L.hat] || 0;
  const H = (x0, y0, x1, y1) => { if (y1 >= Math.max(y0, top)) R(x0, Math.max(y0, top), x1, y1, hairC); };
  const HP = (x, y, c) => { if (y >= top) P(x, y, c); };
  const hairBack = { short: 8, buzz: 6, side: 8, curly: 9, bob: 10, long: 13, ponytail: 8, bun: 8, mohawk: 5 }[L.hair] || 8;
  if (L.hair === 'mohawk') { H(7, 0, 8, back ? 9 : 3); }
  else if (back) {
    H(5, 2, 10, hairBack);
    if (['bob', 'long'].includes(L.hair)) H(4, 4, 11, hairBack);
    if (L.hair === 'ponytail') { H(7, 9, 8, 15); HP(7, 9, light(hairC, 0.3)); }
    if (L.hair === 'bun') { H(6, 0, 9, 2); }
    if (L.hair === 'curly') { H(4, 2, 11, 8); for (let y = 2; y <= 9; y++) for (let x = 4; x <= 11; x++) if ((x + y) % 3 === 0) HP(x, y, light(hairC, 0.25)); }
  } else {
    if (L.hair === 'buzz') { H(5, 3, 10, 3); HP(5, 4, hairC); HP(10, 4, hairC); }
    else if (L.hair === 'curly') { H(4, 1, 11, 4); H(4, 5, 4, 8); H(11, 5, 11, 8); for (let x = 4; x <= 11; x++) for (let y = 1; y <= 4; y++) if ((x + y) % 3 === 0) HP(x, y, light(hairC, 0.25)); }
    else {
      H(5, 2, 10, 4); HP(5, 5, hairC); HP(10, 5, hairC);
      if (L.hair === 'side') { HP(8, 5, hairC); HP(9, 5, hairC); HP(10, 6, hairC); HP(6, 2, light(hairC, 0.3)); }
      if (L.hair === 'bob') { H(4, 4, 4, 10); H(11, 4, 11, 10); }
      if (L.hair === 'long') { H(4, 4, 4, 14); H(11, 4, 11, 14); }
      if (L.hair === 'ponytail') { H(11, 5, 11, 9); }
      if (L.hair === 'bun') { H(6, 0, 9, 1); }
      HP(6, 2, light(hairC, 0.25));
    }
  }
  // hats
  const hc = hatC, hd = dark(hatC, 0.3);
  switch (L.hat) {
    case 'cap': R(5, 1, 10, 3, hc); if (back) { P(7, 3, hd); P(8, 3, hd); } else { R(4, 4, 11, 4, hd, false); P(7, 1, light(hc, 0.3)); } break;
    case 'beanie': R(5, 1, 10, 4, hc); R(5, 4, 10, 4, light(hc, 0.25), false); P(7, 0, '#f2f0ea'); P(8, 0, '#f2f0ea'); for (let x = 5; x <= 10; x += 2) P(x, 2, dark(hc, 0.15)); break;
    case 'visor': R(5, 3, 10, 3, hc); if (!back) R(4, 4, 11, 4, hd, false); break;
    case 'bucket': R(5, 1, 10, 3, hc); R(3, 4, 12, 4, hd, false); P(6, 3, dark(hc, 0.15)); break;
    case 'flat': R(5, 2, 10, 3, hc); if (!back) R(5, 4, 11, 4, hd, false); P(6, 2, light(hc, 0.2)); break;
    case 'cowboy': R(5, 0, 10, 3, hc); P(7, 0, hd); P(8, 0, hd); R(2, 4, 13, 4, hd, false); P(2, 3, hd); P(13, 3, hd); R(5, 3, 10, 3, dark(hc, 0.45), false); break;
  }
}
// a dark outline around the whole figure, one pixel wide
function outline(g, w, h) {
  const im = g.getImageData(0, 0, w, h), d = im.data, out = g.createImageData(w, h), o = out.data;
  const a = (x, y) => x >= 0 && y >= 0 && x < w && y < h && d[(y * w + x) * 4 + 3] > 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4;
    if (a(x, y)) { o[i] = d[i]; o[i + 1] = d[i + 1]; o[i + 2] = d[i + 2]; o[i + 3] = 255; }
    else if (a(x - 1, y) || a(x + 1, y) || a(x, y - 1) || a(x, y + 1)) { o[i] = 26; o[i + 1] = 20; o[i + 2] = 16; o[i + 3] = 235; }
  }
  g.putImageData(out, 0, 0);
}
// draw a golfer with their feet at (x, y), hpx tall (on the board, or any 2D context)
function drawAvatar(g, look, pose, x, y, hpx) {
  const spr = avatarSprite(look, pose), k = hpx / 30, w = spr.width * k, h = spr.height * k;
  const was = g.imageSmoothingEnabled; g.imageSmoothingEnabled = false;
  g.save(); g.fillStyle = 'rgba(0,0,0,0.28)'; g.beginPath(); g.ellipse(x, y, hpx * 0.22, hpx * 0.06, 0, 0, Math.PI * 2); g.fill(); g.restore();
  g.drawImage(spr, x - w / 2, y - h + k * 1.5, w, h);
  g.imageSmoothingEnabled = was;
}
// on the course: standing beside the ball at address, seen from behind
function drawGolferOnCourse(items) {
  if (game.view === 'putt') return;
  const h = game.heading, rx = Math.cos(h), ry = -Math.sin(h), o = game.ball;
  const p = { x: o.x - rx * 1.1, y: o.y - ry * 1.1 };
  const look = (game.mode === 'round' && activeP().look) || playerLook();
  items.push({ b: iso(p.x, p.y), draw: b => {
    const size = Math.max(20, 2 * cam.HX * cam.S * 1.4), dn = dance(performance.now());
    if (!dn) return drawAvatar(ctx, look, 'back', b.x, b.y, size);
    // Tempo Time: a little dance, hopping on the beat and turning side to side
    ctx.save(); ctx.translate(b.x, b.y - dn.hop * size * 0.3); ctx.rotate(dn.sway * 0.22); if (dn.flip) ctx.scale(-1, 1);
    drawAvatar(ctx, look, 'back', 0, 0, size);
    ctx.restore();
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
