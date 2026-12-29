'use strict';
// The menus beyond the first screen: the golfer creator, the Pro Shop, awards and records, career, and
// the course picker; plus coin counts and the award toasts.

const LOCK = '<svg class="lockic" viewBox="0 0 12 15" aria-hidden="true"><path d="M3 6.5V4.5a3 3 0 0 1 6 0v2" fill="none" stroke="currentColor" stroke-width="1.6"/><rect x="1" y="6.5" width="10" height="8" rx="1.6" fill="currentColor"/><circle cx="6" cy="10.2" r="1.1" fill="#111"/></svg>';
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
function refreshCoins() {
  const n = money(profile.coins);
  ['coinCount', 'coinMiniCount', 'shopCoins'].forEach(id => { const e = $(id); if (e && e.textContent !== n) e.textContent = n; });
  // 0.20: level and skill points each get their own section, like the money
  const lv = levelOf(profile.xp), lt = `LV ${lv.L}`, st = `${profile.sp || 0} SP`;
  const set = (id, v) => { const b = $(id); if (b && b.textContent !== v) b.textContent = v; };
  set('lvMini', lt); set('spMini', st); set('spBadge', String(lv.L)); set('spBadgeN', String(profile.sp || 0));
  ['xpMini', 'xpBadge'].forEach(id => { const bar = $(id); if (bar) bar.style.width = `${Math.round(lv.into / lv.need * 100)}%`; });
}

/* ---------- award toasts: one at a time, never in the middle of a swing ---------- */
let toastUntil = 0;
function pumpAwards(now) {
  if (now < toastUntil) return;
  const el = $('awardToast');
  const busy = screen === 'game' && (sw.state === 'back' || sw.state === 'down' || pt.state === 'back' || pt.state === 'thru');
  // 0.23: nothing pops up over another popup: not over the hole's page, the hole's summary or a level-up
  const covered = !$('levelUp').hidden || (screen === 'game' && (holeCardWaiting() || !!fb.hole));
  // 0.25.1: nor over the scorecard or the lesson's coach: accomplishments wait their turn (a new level still shows on the card)
  const wait = screen === 'game' && (overlay === 'card' || !$('coach').hidden);
  const next = !wait ? 0 : overlay === 'card' ? awardQueue.findIndex(q => q.level) : -1;
  if (!awardQueue.length || busy || covered || next < 0) { el.hidden = true; return; }
  const a = awardQueue.splice(next, 1)[0];
  if (a.level) { showLevelUp(a, now); return; }
  const gain = a.unlock ? '<span class="sp">NEW</span>' : a.sp ? `<span class="sp">SP</span>` : (a.coins > 0 ? `+${money(a.coins)}` : '');
  const go = a.sp && (screen !== 'game' || (overlay === 'card' && !$('cardSkills').hidden));         // skill points: tap to go and spend them (not mid-round)
  // 0.24: the star is drawn in outline, then fills with gold from the bottom up, and a burst of sparks goes off
  const STAR = 'M24 4.5L29.4 18.1L44 19L32.7 28.3L36.3 42.5L24 34.7L11.7 42.5L15.3 28.3L4 19L18.6 18.1Z';
  el.innerHTML = `<div class="aw-badge${a.sp || a.unlock ? ' spm' : ''}"><svg viewBox="0 0 48 48" aria-hidden="true"><defs><clipPath id="awFill"><rect class="aw-rise" x="0" y="0" width="48" height="48"/></clipPath></defs>` +
    `<path class="aw-out" d="${STAR}" pathLength="100"/><path class="aw-in" d="${STAR}" clip-path="url(#awFill)"/></svg>` +
    `${[...Array(8)].map((_, i) => `<i style="--a:${i * 45}deg"></i>`).join('')}</div>` +
    `<div class="aw-txt"><small>${a.unlock ? 'Unlocked' : a.sp ? 'Skill point' : 'Accomplishment'}</small><div class="t">${esc(a.title)}</div><div class="d">${esc(a.about)}</div>${go ? '<div class="go">Tap to spend ›</div>' : ''}</div>${gain ? `<div class="c">${gain}</div>` : ''}`;
  el.classList.toggle('tap', !!go);
  el.hidden = true; void el.offsetWidth; el.hidden = false;           // restart the slide-in
  toastUntil = now + 3800;
  setTimeout(() => Sound.sparkle(), 650);
}

// 0.22: a new level is a moment of its own: a card in the middle with the new number in a gold medallion,
// rays behind it, the skill point it brings, and how far it is to the next
function showLevelUp(a, now) {
  const el = $('levelUp'), lv = levelOf(profile.xp), go = screen !== 'game' || (overlay === 'card' && !$('cardSkills').hidden);
  el.innerHTML = `<div class="lu-rays"></div><div class="lu-card"><small>Level up</small><div class="lu-medal"><b>${a.level}</b></div>` +
    `<div class="lu-t">You reached level ${a.level}</div><div class="lu-d">${esc(a.about)}</div>` +
    `<div class="lu-bar"><i style="width:${Math.round(lv.into / lv.need * 100)}%"></i></div><div class="lu-n">${lv.need - lv.into} XP to level ${a.level + 1}</div>` +
    `${go ? '<button class="lu-go">Spend it in Skills ›</button>' : '<div class="lu-k">Tap to close</div>'}</div>`;
  el.hidden = true; void el.offsetWidth; el.hidden = false;
  toastUntil = now + 4800; Sound.sparkle(); setTimeout(() => Sound.sparkle(), 220);
  clearTimeout(showLevelUp.t); showLevelUp.t = setTimeout(() => { el.hidden = true; }, 4600);
  const b = el.querySelector('.lu-go'); if (b) b.onclick = e => { e.stopPropagation(); el.hidden = true; toastUntil = 0; overlay = null; $('card').hidden = true; backTo = screen === 'career' || game.career ? 'career' : 'home'; goPractice(); };
}
$('levelUp').addEventListener('click', () => { $('levelUp').hidden = true; toastUntil = 0; });
$('awardToast').addEventListener('click', () => {
  if (!$('awardToast').classList.contains('tap')) return;
  $('awardToast').hidden = true; toastUntil = 0; overlay = null; $('card').hidden = true; backTo = screen === 'career' || game.career ? 'career' : backTo === 'clubhouse' ? 'clubhouse' : 'home'; goPractice();
});

/* ---------- the golfer creator ---------- */
let draftLook = null, creatorFirst = false, creatorPose = 'front', creatorThen = null;
const LOOK_ROWS = [
  ['name', 'Name'], ['body', 'Build', 'body'], ['skin', 'Skin', 'skin'], ['hair', 'Hair', 'hair'], ['hairCol', 'Hair color', 'hairCol'], ['eyes', 'Eyes', 'eyes'],
  ['hat', 'Hat', 'hat'], ['hatCol', 'Hat color', 'cloth'], ['shirt', 'Top', 'shirt'], ['shirtCol', 'Top color', 'cloth'],
  ['pants', 'Bottoms', 'pants'], ['pantsCol', 'Bottoms color', 'cloth'], ['shoes', 'Shoes', 'shoes'], ['shoesCol', 'Shoe color', 'cloth'],
];
function goCreator(first, then, look) {
  setScreen('creator'); hideAll(); creatorFirst = first; creatorPose = 'front'; creatorThen = then || null;
  draftLook = look || playerLook();
  $('creator').hidden = false; $('creator').querySelector('h2').textContent = first ? 'Create your player' : 'Your golfer';
  const goal = { career: 'start your career', hotd: 'play the Hole of the Day', h2h: 'play Head to Head' }[then];
  $('creatorNote').hidden = !first;
  $('creatorNote').textContent = then === 'career' && look ? "Your closet. Grandpa's outfit is all you own for now; buy more in the Pro Shop." : first ? `Pick a name and design your golfer${goal ? ` to ${goal}` : ''}. Your name goes on the leaderboards.` : '';
  $('creatorDone').textContent = first ? ({ career: look ? 'Out to the range' : 'Start my career', hotd: 'To the Hole of the Day', h2h: 'Find a match' }[then] || 'Save my golfer') : 'Save';
  $('creator').querySelector('h2').textContent = first && then !== 'career' ? 'Create your player' : 'Your golfer & closet';
  $('coinBadge').hidden = first;
  renderCreator();
}
// 0.23: the clothes are your closet: only what you own shows; the rest is in the Pro Shop
const CLOSET_KEYS = ['hat', 'hatCol', 'shirt', 'shirtCol', 'pants', 'pantsCol', 'shoes', 'shoesCol'];
function renderCreator() {
  const L = draftLook;
  $('lookRows').innerHTML = LOOK_ROWS.map(([k, label, opts]) => {
    if (k === 'name') return `<div class="lrow"><span>${label}</span><input type="text" id="lookName" maxlength="14" value="${esc(L.name)}" autocomplete="off"></div>`;
    const closet = CLOSET_KEYS.includes(k), head = k === 'hat' ? '<h4 class="closethd">Your closet <button class="b-plain small" id="closetShop">Shop for more ›</button></h4>' : '';
    const o = LOOK_OPTS[opts];
    if (closet && typeof o[0] === 'string') return head + `<div class="lrow"><span>${label}</span><div class="swatches">${o.map((c, i) => !wearOpen(k, i) ? '' :
      `<button data-k="${k}" data-v="${i}" class="${L[k] === i ? 'on' : ''}" style="background:${c}" aria-label="${label} ${i + 1}"></button>`).join('')}</div></div>`;
    return head + rowHTML(k, label, closet ? o.filter(([v]) => wearOpen(k, v)) : o, L);
  }).join('');
  const cs = $('closetShop'); if (cs) cs.onclick = () => { Sound.ui(); if (profile.created) { profile.look = draftLook; writeSave(); } goShop('apparel'); };
  wireCreator();
}
function rowHTML(k, label, o, L) {
    if (typeof o[0] === 'string') return `<div class="lrow"><span>${label}</span><div class="swatches">${o.map((c, i) => { const open = wearOpen(k, i);
      return `<button data-k="${k}" data-v="${i}" class="${L[k] === i ? 'on' : ''}${open ? '' : ' lock'}" style="background:${c}" aria-label="${label} ${i + 1}${open ? '' : ' (in the Pro Shop)'}" title="${open ? '' : 'In the Pro Shop'}">${open ? '' : LOCK}</button>`; }).join('')}</div></div>`;
    return `<div class="lrow"><span>${label}</span><div class="opts">${o.map(([v, name]) => {
      const open = wearOpen(k, v);
      return `<button data-k="${k}" data-v="${v}" class="${L[k] === v ? 'on' : ''}${open ? '' : ' lock'}" title="${open ? name : 'In the Pro Shop'}">${open ? '' : LOCK}${name}</button>`;
    }).join('')}</div></div>`;
}
function wireCreator() {
  $('lookName').oninput = e => { draftLook.name = e.target.value; };
  $('lookRows').querySelectorAll('button[data-k]').forEach(b => b.onclick = () => {
    const k = b.dataset.k, v = isNaN(+b.dataset.v) ? b.dataset.v : +b.dataset.v;
    if (!wearOpen(k, v)) { Sound.ui(); if (profile.created) { profile.look = draftLook; writeSave(); } goShop('apparel'); return; }
    draftLook[k] = v; Sound.ui(); renderCreator();
  });
  paintPreview();
}
function paintPreview() {
  const c = $('avatarCv'), g = c.getContext('2d');
  if (c.width !== 320) { c.width = 320; c.height = 520; }
  g.clearRect(0, 0, c.width, c.height);
  drawAvatar(g, draftLook, creatorPose, 160, 490, 420);
}
$('avatarCv').onclick = () => { creatorPose = creatorPose === 'front' ? 'back' : 'front'; paintPreview(); };
$('lookRandom').onclick = () => {
  const pick = a => a[Math.random() * a.length | 0], L = draftLook;
  for (const [k, , opts] of LOOK_ROWS) {
    if (k === 'name') continue;
    const o = LOOK_OPTS[opts];
    L[k] = typeof o[0] === 'string' ? pick(o.map((c, i) => i).filter(i => wearOpen(k, i))) : pick(o.filter(([v]) => wearOpen(k, v)))[0];
  }
  Sound.ui(); renderCreator();
};
function creatorDone() {
  draftLook.name = (draftLook.name || '').trim() || 'Rookie';
  profile.look = draftLook; profile.created = true; writeSave(); avatarCache.clear();
  Sound.ui();
  if (creatorThen) homeGo(creatorThen, true); else if (backTo === 'clubhouse') goClubhouse(); else if (backTo === 'career') goCareer(); else goHome();
}
$('creatorDone').onclick = creatorDone;

/* ---------- 0.23: the career opens with Grandpa. He tells you about the dream the war took from him, then hands
   you what you need to chase it: his old clubs, his golf journal, and your first outfit (all your closet holds
   until you buy more) ---------- */
let meet = null;
const meetFirst = () => (meet.look.name || '').trim().split(' ')[0] || 'kiddo';
function goMeet() {
  setScreen('meet'); hideAll(); $('meet').hidden = false; backTo = 'home';
  meet = { look: playerLook(), q: 0, timers: [] };
  $('meetLog').innerHTML = ''; $('meetAns').innerHTML = '';
  const g = $('meetCv').getContext('2d'); g.clearRect(0, 0, 56, 56);
  g.save(); g.beginPath(); g.arc(28, 28, 27, 0, 7); g.clip(); g.fillStyle = '#e9b77a'; g.fillRect(0, 0, 56, 56); drawAvatar(g, GRANDPA.look, 'front', 28, 150, 160); g.restore();
  const story = ['There you are. Sit down a minute: I want to tell you something.',
    'When I was your age, all I wanted was to play golf for a living. And I was good.',
    'Then I got called up. I came home with a bad knee and a swing that was never the same, and that was the end of it.',
    "I never got to finish what I started. But you've got the swing I had. Maybe better."];
  meetSay(profile.created ? story : story.concat(["Remind your old grandpa: what name are we putting on the scorecards?"]), profile.created ? meetPlaying : meetName);
}
// he types a line or two (with the little dots first), then asks
function meetSay(lines, then) {
  const log = $('meetLog'); let t = 0;
  $('meetAns').innerHTML = '';
  lines.forEach(text => {
    t += 280;
    meet.timers.push(setTimeout(() => { const d = document.createElement('div'); d.className = 'msg them typing'; d.innerHTML = '<i></i><i></i><i></i>'; log.append(d); log.scrollTop = log.scrollHeight; }, t));
    t += 420 + Math.min(1100, text.length * 12);
    meet.timers.push(setTimeout(() => { const d = log.querySelector('.typing'); if (d) { d.className = 'msg them'; d.textContent = text; Sound.tock(0.15); } log.scrollTop = log.scrollHeight; }, t));
  });
  meet.timers.push(setTimeout(() => { if (screen === 'meet') then(); }, t + 250));
}
function meetReply(text) {
  const d = document.createElement('div'); d.className = 'msg you'; d.textContent = text; $('meetLog').append(d); $('meetLog').scrollTop = $('meetLog').scrollHeight; Sound.ui();
}
// a row of answers to tap
function meetChoose(opts, pick) {
  const a = $('meetAns'); a.innerHTML = '';
  opts.forEach(([label, v]) => { const b = document.createElement('button'); b.className = 'b-plain'; b.textContent = label;
    b.onclick = () => { a.innerHTML = ''; pick(v, label); }; a.append(b); });
  const f = a.querySelector('button'); if (f && !touchMode) f.focus();
}
function meetName() {
  const a = $('meetAns');
  a.innerHTML = `<input id="meetIn" type="text" maxlength="14" placeholder="Your name" autocomplete="off"><button id="meetSend" class="b-gold">Send</button>`;
  const go = () => { const v = $('meetIn').value.trim(); if (!v) { $('meetIn').focus(); return; } meet.look.name = v; meetReply(v);
    meetSay([`${meetFirst()}. Of course it is. How long have you been playing now?`], meetPlaying); };
  $('meetSend').onclick = go; $('meetIn').onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') go(); };
  if (!touchMode) $('meetIn').focus();
}
function meetPlaying() {
  if (profile.created && !meet.asked) { meet.asked = true; return meetSay(['How long have you been playing now?'], meetPlaying); }
  meetChoose([["I'm brand new", 0], ['A couple of summers', 1], ['Since I could walk', 2]], (v, label) => {
    meetReply(label);
    const r = ['Good. No bad habits to fix.', "Then you know there's always more to learn.", "Then let's see if the rhythm matches the talk."][v];
    meetSay([r, "Here. My old clubs: a driver, the irons, a sand wedge and a putter. They've got miles on them, but they're honest.",
      'And this is my journal. Every course I ever played, every hole, how to play it. Read the page before you tee off.',
      "Last thing: you can't show up to tryouts dressed like that. Here's your first outfit. Anything else, you buy yourself.",
      "Coach Alvarez runs the team at Willow Brook High. Tryouts are in nine days. Let's get you ready."], meetGifts);
  });
}
function meetGifts() {
  ['Grandpa’s old clubs', 'Grandpa’s golf journal', 'Your first outfit'].forEach((t, i) => setTimeout(() => toast(`NEW · ${t.toUpperCase()}`, { small: true }), i * 700));
  Object.assign(meet.look, STARTER_FIT);
  meetChoose([['Try it on ›', 1]], () => { profile.metCoach = true; writeSave(); const L = meet.look; meet = null; goCreator(true, 'career', L); });
}
function meetDone() { meetGifts(); }

/* ---------- the Pro Shop ---------- */
const SHOP_TABS = [['clubs', 'Clubs'], ['apparel', 'Apparel'], ['courses', 'Courses'], ['extras', 'Extras'], ['jams', 'Tempo Jams'], ['sounds', 'Metronome']];
let shopTab = 'clubs';
function goShop(tab) {
  setScreen('shop'); hideAll(); if (tab) shopTab = tab;
  $('shop').hidden = false; $('coinBadge').hidden = true;
  renderShop();
}
const isOn = it => it.slot && (profile.equip[it.slot] === it.id || (it.std && !profile.equip[it.slot]));
// 0.27: every club in the shop as a product photo: the real shape of its head (crown and face, cavity, muscle back,
// grooves, milled putters), in brushed metal, carbon or bronze, with a ferrule and a steel or graphite shaft.
// Seen from the target the toe is on the left and the shaft leaves on the right; from behind, the other way round.
const CLUB_LOOK = { drv_graphite: ['carbon', '#d8a52a'], drv_tour: ['black', '#e0492c'], wd_ti: ['ti', '#2f7a48'], ir_cavity: ['steel', '#2f62b8'],
  ir_blades: ['chrome', '#1f2f55'], wg_spin: ['bronze', '#d8a52a'], pt_mallet: ['black', '#e0392f'], pt_counter: ['steel', '#2f7a48'] };
const CLUB_METAL = { carbon: ['#5a626b', '#2a2f35', '#14171a', '#0b0d0f'], black: ['#4b5057', '#1e2125', '#101214', '#070809'], ti: ['#eef1f3', '#aab2ba', '#7a838c', '#525a63'],
  steel: ['#f4f6f7', '#c3cad0', '#929ba3', '#69727b'], chrome: ['#ffffff', '#d5dbe0', '#9aa4ad', '#717b85'], bronze: ['#e8c08c', '#b37f4c', '#825629', '#54361a'] };
function clubSvg(it) {
  const [fin, acc] = CLUB_LOOK[it.id] || ['steel', '#c9971f'], M = CLUB_METAL[fin], id = 'cl_' + it.id, u = n => `url(#${id}${n})`;
  const lg = (n, st, x2 = 0, y2 = 1) => `<linearGradient id="${id}${n}" x1="0" y1="0" x2="${x2}" y2="${y2}">${st.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a != null ? ` stop-opacity="${a}"` : ''}/>`).join('')}</linearGradient>`;
  const defs = `<defs>${lg('m', [[0, M[0]], [0.35, M[1]], [0.75, M[2]], [1, M[3]]])}${lg('h', [[0, M[2]], [0.3, M[0]], [0.55, M[1]], [1, M[3]]], 1, 0.25)}${lg('f', [[0, '#9aa2aa'], [0.45, '#5d656d'], [1, '#33393f']], 0.25, 1)}${lg('g', [[0, '#ffffff', 0.75], [1, '#ffffff', 0]])}${lg('d', [[0, '#000000', 0], [1, '#000000', 0.45]])}<radialGradient id="${id}s"><stop offset="0" stop-color="#2a2415" stop-opacity=".42"/><stop offset="1" stop-color="#2a2415" stop-opacity="0"/></radialGradient>
    <pattern id="${id}c" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(38)"><path d="M0 0h2.5v2.5H0zM2.5 2.5H5V5H2.5z" fill="#fff" opacity=".07"/></pattern></defs>`;
  const graphite = it.slot === 'driver' || it.slot === 'woods';
  // the shaft, from the hosel at (x0, y0) up and out of the picture, a black ferrule at its foot
  const shaft = (x0, y0, x1, y1, w = 5) => { const at = f => [x0 + (x1 - x0) * f, y0 + (y1 - y0) * f].map(v => v.toFixed(1)), L = (f0, f1, c, q, o = 0) => `<path d="M${at(f0).map((v, i) => i ? v : +v + o).join(' ')}L${at(f1).map((v, i) => i ? v : +v + o).join(' ')}" stroke="${c}" stroke-width="${q}"/>`;
    return (graphite ? L(0, 2, '#0d0f11', w) + L(0, 2, '#343a41', w * 0.55, -0.4) + L(0, 2, '#aab3bb', w * 0.14, -1) + L(0.42, 0.6, acc, w * 0.98) + L(0.42, 0.6, '#ffffff66', w * 0.16, -1)
      : L(0, 2, '#59626a', w) + L(0, 2, '#b4bdc4', w * 0.66, -0.3) + L(0, 2, '#ffffff', w * 0.2, -0.8) + [0.38, 0.56, 0.74, 0.92, 1.1, 1.28, 1.46, 1.64].map(f => L(f, f + 0.012, '#4b545c', w)).join(''))
      + L(0, 0.17, '#121416', w * 1.45) + L(0, 0.17, '#5a6169', w * 0.24, -1.4) + L(0.135, 0.155, acc, w * 1.45); };
  const wood = low => { const face = 'M40 90C48 73 92 64 130 65C168 66 196 76 203 89C200 108 170 123 124 123C78 123 43 109 40 90Z';
    return shaft(188, 74, 214, -14, 5.6) + `<path d="M172 82C176 72 180 66 184 62L194 65C194 74 198 82 201 90Z" fill="${u('h')}"/>
    <path d="M40 90C40 ${low ? 60 : 50} 88 ${low ? 44 : 30} 136 ${low ? 45 : 31}C178 ${low ? 47 : 34} 202 ${low ? 64 : 58} 203 89C196 76 168 66 130 65C92 64 48 73 40 90Z" fill="${u('m')}"/>${fin === 'carbon' ? `<path d="M40 90C40 50 88 30 136 31C178 34 202 58 203 89C196 76 168 66 130 65C92 64 48 73 40 90Z" fill="${u('c')}"/>` : ''}
    <path d="M54 ${low ? 70 : 62}C72 ${low ? 54 : 42} 108 ${low ? 48 : 35} 140 ${low ? 48 : 35}C120 ${low ? 54 : 44} 84 ${low ? 58 : 52} 54 ${low ? 70 : 62}Z" fill="${u('g')}" opacity="${fin === 'ti' ? 0.95 : 0.55}"/><path d="M42 85C52 70 94 62 130 62.6C166 63.4 192 72 201 84" fill="none" stroke="${acc}" stroke-width="2.2"/>
    <path d="M118 57l7-3 7 3-7 2z" fill="#fff" opacity=".85"/><path d="${face}" fill="${u('f')}"/><path d="${face}" fill="none" stroke="#e7ecef" stroke-width="1.2" opacity=".75"/>
    ${[78, 85, 92, 99, 106].map((y, i) => `<path d="M${66 + Math.abs(i - 1) * 3} ${y}H${100 - i}M${148 + i} ${y}H${182 - Math.abs(i - 1) * 4}" stroke="#e7ecef" stroke-width=".9" opacity=".6"/>`).join('')}
    <path d="M112 82h24l4 11-4 11h-24l-4-11z" fill="none" stroke="#e7ecef" stroke-width="1" opacity=".55"/><path d="M50 104C70 118 100 122 124 122C152 122 182 114 196 102C184 119 152 127 122 126.600C92 126 62 119 50 104Z" fill="${M[3]}"/><path d="M58 110C78 121 104 124 124 124" stroke="${acc}" stroke-width="1.6" fill="none"/>`; };
  // an iron's outline seen from the target: a high rounded toe, a topline falling to the heel, the hosel, a curved sole
  const HEAD = 'M46 62C48 46 62 40 76 45L158 75C166 78 171 73 173 64L180 30L194 33L188 82C186 104 176 114 158 116L82 121C58 122 44 104 44 84C44 76 45 70 46 62Z', WEDGE = 'M40 62C40 38 62 30 82 38L156 70C166 74 171 70 173 62L180 30L194 33L188 82C186 108 176 119 156 121L86 127C54 129 38 108 38 84C38 76 39 70 40 62Z';
  const face = (P, wedge) => `<path d="${P}" fill="${u('h')}"/><path d="M${wedge ? '46 58C52 42 68 40 82 46L152 76L148 113L86 118C62 118 48 102 46 84Z' : '52 60C56 50 66 49 76 53L150 80L148 107L82 112C64 112 53 98 52 82Z'}" fill="${M[2]}" opacity=".5"/>${Array.from({ length: wedge ? 10 : 8 }, (_, i) => { const y = (wedge ? 62 : 66) + i * 5.2, x1 = Math.min(150, 88 + (y - (wedge ? 50 : 58)) * 2.5); return `<path d="M${wedge ? 58 : 66} ${y}H${Math.max(x1, 96)}" stroke="${M[3]}" stroke-width="1.5"/><path d="M${wedge ? 58 : 66} ${y + 1.1}H${Math.max(x1, 96)}" stroke="#fff" stroke-width=".5" opacity=".6"/>`; }).join('')}
    <path d="M${wedge ? '44 100C52 118 68 124 86 122.500L158 116.500C172 114 182 106 186 92C186 110 176 119 156 121L86 127C62 128 48 116 44 100Z' : '48 100C54 113 66 117.500 82 116.500L158 111C172 109 182 102 186 90C184 106 174 114.500 158 116L82 121C64 122 52 113 48 100Z'}" fill="${M[0]}" opacity=".8"/><path d="${P}" fill="none" stroke="${M[3]}" stroke-width="1"/><path d="M181 36L177 66" stroke="#fff" stroke-width="2" opacity=".7"/>`;
  const backOf = () => `<g transform="translate(240 0) scale(-1 1)">${shaft(187, 31, 208, -16)}<path d="${HEAD}" fill="${u('h')}"/>${it.id === 'ir_cavity'
    ? `<path d="M56 64C60 54 68 54 77 57L150 84C152 94 148 100 140 101L84 104C64 104 55 92 55 80Z" fill="${M[3]}"/><path d="M58 66C62 58 69 57 77 60L147 86C149 93 146 97 139 98L84 101C67 101 58 91 58 80Z" fill="#3c444c"/><path d="M62 70C66 62 72 62 78 64L112 77L104 98L84 99C70 99 62 90 62 80Z" fill="${acc}"/><path d="M62 70C66 62 72 62 78 64L112 77L110 82L64 76Z" fill="#fff" opacity=".22"/><path d="M118 82L140 90M116 88L138 94" stroke="#aeb7be" stroke-width="1.6"/>`
    : `<path d="M50 86C70 78 120 82 168 92C164 108 158 112 150 113L82 117.500C62 118 50 104 50 86Z" fill="${u('m')}"/><path d="M50 86C70 78 120 82 168 92" stroke="${M[3]}" stroke-width="1.2" fill="none"/><path d="M52 84.500C72 76.500 122 80.500 168 90.500" stroke="#fff" stroke-width="1.6" fill="none" opacity=".9"/><path d="M96 97l10-3 10 3.600-10 4z" fill="${acc}"/><path d="M58 60C62 52 68 50 76 53L140 76" stroke="#fff" stroke-width="2" fill="none" opacity=".65"/>`}
    <path d="M50 102C58 114 68 117.500 82 116.500L158 111C172 109 182 102 186 90" stroke="#fff" stroke-width="1.600" fill="none" opacity=".6"/><path d="${HEAD}" fill="none" stroke="${M[3]}" stroke-width="1"/></g>`;
  let art = '', sh = [122, 128, 96];
  if (it.slot === 'driver') art = wood(false);
  else if (it.slot === 'woods') art = `<g transform="translate(76 16) scale(.62)" opacity=".96">${wood(true)}</g><g transform="translate(2 22) scale(.8)">${wood(true)}</g>`;
  else if (it.slot === 'irons') art = `<g transform="translate(76 18) scale(.74)">${shaft(187, 31, 208, -26)}${face(HEAD)}</g><g transform="translate(-10 26) scale(.8)">${backOf()}</g>`;
  else if (it.slot === 'wedges') art = `<g transform="translate(92 8) scale(.7)">${shaft(187, 31, 208, -16)}${face(WEDGE, true)}</g><g transform="translate(-14 16) scale(.88)">${shaft(187, 31, 208, -20)}${face(WEDGE, true)}<circle cx="164" cy="99" r="6.500" fill="${acc}"/><text x="164" y="102.200" text-anchor="middle" font-size="8.500" font-weight="800" fill="#3a2410" font-family="system-ui">56</text></g>`;
  else if (it.slot === 'putter') {
    const grip = it.id === 'pt_counter';
    art = it.id === 'pt_mallet'
      ? `<path d="M48 96C46 58 80 40 122 40C164 40 198 58 196 96Z" fill="${u('m')}"/><path d="M66 92C68 66 92 54 122 54C152 54 176 66 178 92Z" fill="#2c3137"/><path d="M84 92C86 74 100 66 122 66C144 66 158 74 160 92Z" fill="${u('m')}"/><path d="M60 72C72 52 96 45 122 45C108 48 82 54 60 72Z" fill="#fff" opacity=".4"/>
        <path d="M122 46V94" stroke="#fff" stroke-width="3"/><path d="M112 68V94M132 68V94" stroke="${acc}" stroke-width="2.200"/>`
      : `<path d="M44 78H200L204 96H40Z" fill="${u('m')}"/><path d="M76 66H168C172 66 174 69 174 73V82H70V73C70 69 72 66 76 66Z" fill="${M[2]}"/><path d="M80 70H164V81H80Z" fill="${M[3]}"/><path d="M80 78H164V81H80Z" fill="${M[1]}"/><path d="M122 70V95" stroke="${acc}" stroke-width="2.600"/><path d="M46 80H198" stroke="#fff" stroke-width="1.600" opacity=".8"/>`;
    art += `<path d="M${it.id === 'pt_mallet' ? '48 96H196V112C196 116 194 118 190 118H54C50 118 48 116 48 112Z' : '40 96H204V113C204 117 202 119 198 119H46C42 119 40 117 40 113Z'}" fill="${u('h')}"/><path d="M96 98H148V117H96Z" fill="${fin === 'black' ? '#8d969e' : '#5f686f'}"/>${Array.from({ length: 12 }, (_, i) => `<path d="M${98 + i * 4.300} 98V117" stroke="#fff" stroke-width=".6" opacity=".4"/>`).join('')}<path d="M44 97.200H200" stroke="#fff" stroke-width="1.400" opacity=".7"/>`;
    const nx = it.id === 'pt_mallet' ? 122 : 184; art += it.id === 'pt_mallet' ? shaft(172, 74, 190, -20, 5.4) : `<path d="M176 84V60C176 56 178 54 182 54H190V62H186V84Z" fill="${u('h')}"/>` + shaft(188, 56, 206, -20, 5.4);
    if (grip) art += `<path d="M197 20L206 -20" stroke="#15181b" stroke-width="13"/><path d="M196 20L205 -20" stroke="${acc}" stroke-width="2.400"/>`;
  }
  return `<svg class="clubart" viewBox="0 0 240 140" fill="none" stroke-linecap="butt" aria-hidden="true">${defs}<ellipse cx="${sh[0]}" cy="${sh[1]}" rx="${sh[2]}" ry="9" fill="${u('s')}"/>${art}</svg>`;
}
function renderShop() {
  refreshCoins();
  $('shopTabs').innerHTML = SHOP_TABS.map(([k, n]) => `<button data-tab="${k}" class="${k === shopTab ? 'on' : ''}" role="tab">${n}</button>`).join('');
  $('shopTabs').querySelectorAll('button').forEach(b => b.onclick = () => { shopTab = b.dataset.tab; Sound.ui(); renderShop(); });
  const listen = shopTab === 'jams' || shopTab === 'sounds';
  $('shopItems').innerHTML = SHOP.filter(it => it.cat === shopTab && !it.hidden).map(it => {
    const have = owns(it.id), on = isOn(it), afford = canAfford(it);
    if (it.consumable) {
      const n = profile[it.consumable], full = n >= it.max;
      return `<div class="item"><h4>${esc(it.name)} <small class="held">${n} held</small></h4><p>${esc(it.about)}</p><div class="row"><span class="coins">${money(it.price)}</span>` +
        `<button data-buy="${it.id}" ${afford && !full ? '' : 'disabled'}>${full ? 'Full' : afford ? 'Buy one' : `Need ${money(it.price - profile.coins)} more`}</button></div></div>`;
    }
    const short = [it.price > profile.coins ? `${money(it.price - profile.coins)}` : '', (it.sp || 0) > profile.sp ? `${it.sp - profile.sp} SP` : ''].filter(Boolean).join(' + ');
    let act;
    if (!have) act = `<button data-buy="${it.id}" ${afford ? '' : 'disabled'}>${afford ? 'Buy' : `Need ${short}`}</button>`;
    else if (it.slot) act = on ? (it.std ? '<button disabled>In use</button>' : `<button data-off="${it.id}">Equipped · remove</button>`) : `<button data-eq="${it.id}">Equip</button>`;
    else act = '<button disabled>Owned</button>';
    const price = have ? '' : `<span class="coins">${money(it.price)}${it.sp ? ` <span class="sp">${it.sp} SP</span>` : ''}</span>`;
    return `<div class="item${on ? ' eq' : ''}${it.cat === 'clubs' ? ' hasart' : ''}">${it.cat === 'clubs' ? clubSvg(it) : ''}<h4>${esc(it.name)}</h4><p>${esc(it.about)}</p><div class="row">${price}${listen ? `<button class="play" data-play="${it.id}">Listen</button>` : ''}${act}</div></div>`;
  }).join('');
  const q = s => $('shopItems').querySelectorAll(s);
  q('[data-buy]').forEach(b => b.onclick = () => { if (buy(b.dataset.buy)) { Sound.fanfare(); renderShop(); } });
  q('[data-eq]').forEach(b => b.onclick = () => { equip(b.dataset.eq); Sound.ui(); renderShop(); });
  q('[data-off]').forEach(b => b.onclick = () => { delete profile.equip[SHOP_BY_ID[b.dataset.off].slot]; writeSave(); applyGear(); Sound.ui(); renderShop(); });
  q('[data-play]').forEach(b => b.onclick = () => { const id = b.dataset.play.split('_')[1]; if (shopTab === 'jams') Sound.previewJam(id); else Sound.previewClick(id); });
}

/* ---------- awards and records ---------- */
function goAwards() {
  setScreen('awards'); hideAll(); $('awards').hidden = false;
  const r = profile.records, got = AWARDS.filter(a => profile.awards[a.id]).length;
  $('awardsCount').textContent = `${got} of ${AWARDS.length} earned`;
  const recs = [['Longest drive', r.drive != null ? `${r.drive} yds` : '—'], ['Longest putt holed', r.putt != null ? `${r.putt} ft` : '—'],
    ['Longest hole-out', r.holeout != null ? `${r.holeout} yds` : '—'], ['Tempo Times', save.stats.perfect]];
  PLAY_COURSES().forEach(c => { const v = r['round_' + c.key]; recs.push([`Best at ${c.name}`, v != null ? `${v} (${toPar(v - coursePar(c))})` : '—']); });
  $('records').innerHTML = recs.map(([k, v]) => `<div class="rec"><b>${v}</b><span>${k}</span></div>`).join('');
  $('awardList').innerHTML = AWARDS.map(a => `<div class="aw${profile.awards[a.id] ? ' got' : ''}"><span class="medal"></span><div><b>${esc(a.name)}</b><small>${esc(a.about)}</small></div></div>`).join('');
}

/* ---------- career: home base between events, and the season on a calendar ---------- */
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const SEASON_MONTHS = [...new Set(EVENTS.map(e => `${e.when.getFullYear()}-${e.when.getMonth()}`))];
let calMonth = 0, calPick = 0, talk = { lines: [], k: 0 };
function goCareer(pick) {
  setScreen('career'); hideAll(); $('career').hidden = false; $('coinBadge').hidden = false; backTo = 'home';
  careerSkip();
  const P = profile.career, stage = Math.min(P.stage, EVENTS.length - 1), done = P.stage >= EVENTS.length;
  calPick = pick ?? stage; calMonth = SEASON_MONTHS.indexOf(monthKey(EVENTS[calPick]));
  // the story: what was said after the last event, then what's said before the next
  const after = P.post && P.post.lines ? P.post.lines : [];
  const before = done ? [['coach', 'That was high school. College golf is next... when it opens up. For now, the course is yours.']] : preLines(stage);
  talk = { lines: after.concat(before), k: 0, seen: P.postSeen === P.stage };
  if (talk.seen) talk.k = Math.max(0, talk.lines.length - before.length);       // you've read the after part already
  P.postSeen = P.stage; writeSave();
  showHub(pick != null && pick !== stage ? 'cal' : 'hub');
  if (!$('talkNext').hidden) $('talkNext').focus(); else $('careerPlay').focus();
}
function showHub(v) {
  const hub = v === 'hub';
  $('hub').hidden = !hub; $('calView').hidden = hub;
  const ev = EVENTS[Math.min(profile.career.stage, EVENTS.length - 1)];
  $('careerTitle').textContent = hub ? ev.when.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }) : 'Season Calendar';
  $('career').classList.toggle('journal', hub);
  if (hub) renderHub(); else renderCalendar();
}
const monthKey = e => `${e.when.getFullYear()}-${e.when.getMonth()}`;
const eventState = i => i < profile.career.stage ? 'done' : i === profile.career.stage ? 'next' : 'locked';
function careerSubText() {
  const P = profile.career, done = P.stage >= EVENTS.length, sq = P.squad ? `${P.squad === 'varsity' ? 'Varsity' : 'JV'}${P.seed ? ` · #${P.seed} seed` : ''} · ` : '';
  return done ? 'High school career complete' : `${EVENTS[Math.min(P.stage, EVENTS.length - 1)].chapter} · ${sq}${SCHOOL.name}`;
}
// home base: the coach or Dakota talking, the next event, and the shop, golfer, skills and stats
function renderHub() {
  const P = profile.career, i = Math.min(P.stage, EVENTS.length - 1), done = P.stage >= EVENTS.length;
  $('careerSub').textContent = careerSubText();
  $('hubSp').textContent = profile.sp ? `(${profile.sp})` : '';
  drawTalk();
  $('hubNext').innerHTML = done ? '<b>Career complete</b><small>Replay any event from the calendar.</small>' : eventHTML(i);
  $('hubNext').querySelectorAll('[data-w]').forEach(b => b.onclick = () => { careerWager[i] = +b.dataset.w; Sound.ui(); renderHub(); });
  setPlay(done ? -1 : i);
}
// 0.27: the clubhouse lawn: dusk over the hills, the woods, the white clubhouse with its lamps lit, and a flag
let lawnCv = null;
function paintLawn(G, w, h) {
  if (!lawnCv) {
    lawnCv = document.createElement('canvas'); lawnCv.width = w * 3; lawnCv.height = h * 3; const g = lawnCv.getContext('2d'); g.scale(3, 3);
    const hz = h * 0.56, lg = (y0, y1, st) => { const q = g.createLinearGradient(0, y0, 0, y1); st.forEach(([o, c]) => q.addColorStop(o, c)); return q; }, poly = (p, c) => { g.fillStyle = c; g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.fill(); };
    g.fillStyle = lg(0, hz, [[0, '#8f9cc0'], [0.5, '#dcb3a4'], [1, '#ffdca4']]); g.fillRect(0, 0, w, h);
    [[0.34, 9, '#b3a9bb', 60], [0.2, 7, '#8a8ea4', 38]].forEach(([k, a, c, l]) => { g.fillStyle = c; g.beginPath(); g.moveTo(0, hz); for (let x = 0; x <= w; x += 3) g.lineTo(x, hz - h * k * 0.7 - vnoise(x / l + k * 40) * a); g.lineTo(w, hz); g.fill(); });
    for (let i = 0; i < 26; i++) { const x = i / 25 * w + (hash1(i) - 0.5) * 9, th = 26 + 16 * hash1(i * 3.3); g.globalAlpha = 0.8; g.drawImage(treeSprite('pine', i % 4, 90), x - th * 0.2, hz + 3 - th, th * 0.4, th); } g.globalAlpha = 1;
    g.fillStyle = lg(hz, h, [[0, '#8db760'], [1, '#5d8c3e']]); g.fillRect(0, hz, w, h - hz);
    for (let i = 0; i < 6; i += 2) poly([[w * (0.3 + i * 0.07), hz], [w * (0.3 + (i + 1) * 0.07), hz], [w * (-0.3 + (i + 1) * 0.27), h], [w * (-0.3 + i * 0.27), h]], 'rgba(255,255,230,0.045)');
    // the clubhouse
    const x0 = w - 128, x1 = w - 8, top = hz - 34, base = hz + 6; g.fillStyle = 'rgba(20,34,12,0.25)'; g.fillRect(x0 - 4, base - 1, 134, 4);
    g.fillStyle = lg(top, base, [[0, '#fbf6e8'], [1, '#e2dac6']]); g.fillRect(x0, top, x1 - x0, base - top); g.strokeStyle = 'rgba(90,80,60,0.14)'; g.lineWidth = 0.5; g.beginPath(); for (let y = top + 3; y < base; y += 3) { g.moveTo(x0, y); g.lineTo(x1, y); } g.stroke();
    g.fillStyle = '#95604c'; g.fillRect(x0 + 22, top - 27, 9, 20); poly([[x0 - 7, top + 1], [x0 + 14, top - 22], [x1 - 14, top - 22], [x1 + 7, top + 1]], '#65452f'); poly([[x0 - 7, top + 1], [x1 + 7, top + 1], [x1 + 7, top + 3], [x0 - 7, top + 3]], '#fffdf4');
    g.strokeStyle = 'rgba(25,14,8,0.2)'; g.beginPath(); for (let k = 1; k < 6; k++) { g.moveTo(x0 - 7 + k * 3.5, top + 1 - k * 3.8); g.lineTo(x1 + 7 - k * 3.5, top + 1 - k * 3.8); } g.stroke();
    [10, 34, 78, 102].forEach(q => { g.fillStyle = '#fffdf4'; g.fillRect(x0 + q - 5, top + 9, 14, 19); g.fillStyle = lg(top + 10, top + 27, [[0, '#ffe9b0'], [1, '#f6bf66']]); g.fillRect(x0 + q - 3.5, top + 10.5, 11, 16); g.fillStyle = '#fffdf4'; g.fillRect(x0 + q + 1.5, top + 10, 1, 17); g.fillRect(x0 + q - 4, top + 18, 12, 1); });
    g.fillStyle = '#2f5a3c'; g.fillRect(x0 + 54, top + 10, 13, base - top - 10); g.fillStyle = '#e8c26a'; g.beginPath(); g.arc(x0 + 64, top + 25, 0.9, 0, 7); g.fill();
    [[6, 0, 92, 'pine'], [40, 1, 72, 'aspen'], [w - 142, 2, 74, 'aspen']].forEach(([x, v, th, k]) => { g.fillStyle = 'rgba(20,34,12,0.2)'; g.beginPath(); g.ellipse(x + 8, hz + 9, 15, 2.4, 0, 0, 7); g.fill(); g.drawImage(treeSprite(k, v, 300), x - th * 0.24, hz + 9 - th, th * 0.48, th); });
    g.fillStyle = '#9fce6c'; g.beginPath(); g.ellipse(150, h * 0.7, 40, 5.5, 0, 0, 7); g.fill(); g.strokeStyle = '#fbf8ee'; g.lineWidth = 1.3; g.beginPath(); g.moveTo(150, h * 0.7); g.lineTo(150, h * 0.42); g.stroke(); poly([[150, h * 0.42], [164, h * 0.45], [150, h * 0.49]], '#d8452f');
  }
  G.drawImage(lawnCv, 0, 0, w, h);
}
function drawTalk() {
  const L = talk.lines, line = L[Math.min(talk.k, L.length - 1)];
  const cv = $('sceneCv'), g = cv.getContext('2d'), w = +(cv.dataset.w || (cv.dataset.w = cv.width)), h = +(cv.dataset.h || (cv.dataset.h = cv.height));
  if (cv.width !== w * 3) { cv.width = w * 3; cv.height = h * 3; } g.setTransform(3, 0, 0, 3, 0, 0);
  // the clubhouse lawn at golden hour, and whoever is talking
  paintLawn(g, w, h);
  const who = line ? line[0] : 'coach', said = new Set(L.map(l => l[0]));
  // 0.25.1: when Grandpa's part of the talk he's in the picture, with whoever else speaks; otherwise it's the coach, you and Dakota
  const names = said.has('grandpa') ? ['grandpa', 'coach', 'you', 'dakota'].filter(k => k === 'you' || said.has(k)) : ['coach', 'you', 'dakota'];
  const cast = names.map((k, i) => [k, names.length === 3 ? 70 + i * 110 : w * (i + 0.5) / names.length]);
  cast.forEach(([k, x]) => {
    const look = k === 'you' ? playerLook() : WHO[k].look, on = k === who;
    g.globalAlpha = !line || on || k === 'you' ? 1 : 0.55;
    drawAvatar(g, look, 'front', x, h - 8, on ? 118 : 100);
  });
  g.globalAlpha = 1;
  $('talkWho').textContent = line ? WHO[line[0]].name : '';
  $('talkText').textContent = line ? line[1] : '';
  $('talkNext').hidden = !line || talk.k >= L.length - 1;
  $('talkWho').parentElement.hidden = !line;
}
$('talkNext').onclick = () => { talk.k++; Sound.ui(); drawTalk(); renderHubPlay(); if (talk.k >= talk.lines.length - 1) $('careerPlay').focus(); else $('talkNext').focus(); };
function renderHubPlay() { const P = profile.career; if (P.stage < EVENTS.length) setPlay(Math.min(P.stage, EVENTS.length - 1)); }
document.querySelectorAll('[data-hub]').forEach(b => b.onclick = () => {
  Sound.ui(); const g = b.dataset.hub;
  if (g === 'cal') return showHub('cal');
  backTo = 'career';
  if (g === 'shop') goShop(); else if (g === 'creator') goCreator(false); else if (g === 'skills') goPractice(); else if (g === 'stats') goStats(); else if (g === 'green') practiceGreen();
});
// one event, described: what it is, where, and what's on the line
function eventHTML(i) {
  const e = resolveEv(i), st = eventState(i), best = profile.career.results[i];
  const bc = e.type === 'bet' ? betClub() : null;
  const what = e.type === 'lesson' ? `Lesson on the range · ${DRILLS[e.drill].goal(e.need)}` : e.type === 'bet' ? `${holesLbl(e)} ${e.fmt === 'skins' ? 'skins' : 'match play'} against Dakota · you move on win or lose`
    : e.type === 'tryout' ? `Stroke play over ${holesLbl(e)} · ${e.field} players for ${e.spots} spots · your finish is your seed${e.must ? ' · miss and you try again' : ' · miss and you play JV'}`
    : e.type === 'match' ? `${holesLbl(e)} match play vs ${e.opp} of ${RIVALS[e.school][0]}`
    : e.type === 'team' ? `Dual match over ${holesLbl(e)} vs ${RIVALS[e.school][0]} · low ${TEAM_COUNT} on each team count · finish high on your team to move up`
    : `Stroke play over ${holesLbl(e)} · field of ${e.field} · ${e.qual ? `top ${e.cut} go to State` : `top ${e.cut} medal`}`;
  const gets = [e.type === 'bet' ? (bc == null ? 'just for pride' : `win and Dakota's ${CLUBS[bc].n} goes in your bag`) : e.type === 'match' ? 'a friendly: no money on it' : e.type === 'team' ? `medalist prize ${money(15 + 5 * (e.yr - 1))}` : e.type === 'tryout' || e.type === 'lesson' ? '' : `winner's purse ${money(e.purse)}${e.fee ? ` · entry fee ${money(e.fee)}` : ''}`, e.unlock ? `unlocks ${UNLOCKS[e.unlock].toLowerCase()}` : '',
    (e.clubs || []).length ? `new club: ${e.clubs.map(c => CLUBS[c].n).join(', ')}` : ''].filter(Boolean).join(' · ');
  const stTxt = st === 'done' ? `Done${best ? ` · best ${e.type === 'lesson' ? 'passed' : isMatchEv(e) ? (best === 1 ? 'won' : 'lost') : ordinal(best)}` : best === 0 ? ' · did not qualify' : ''}` : st === 'next' ? (best && e.type !== 'lesson' ? `Next up · last try ${ordinal(best)}` : 'Next up') : evOpen(e) ? 'Get through the events before it first' : 'Needs a spot on varsity, or a State qualifying finish';
  return `<b>${esc(e.name)}</b><small>${e.when.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })} · ${e.course ? COURSES[e.course].name : 'The driving range'}</small>` +
    `<small>${what}</small><small>${gets}</small><small class="st ${st}">${stTxt}</small>`;
}
function setPlay(i) {
  const ok = i >= 0 && eventState(i) !== 'locked' && evOpen(EVENTS[i]);
  // 0.23: the story first: Play stays shut until you've read every line (Enter reads the next one)
  const unread = !$('hub').hidden && talk.lines.length && talk.k < talk.lines.length - 1;
  $('careerPlay').disabled = !ok || unread;
  $('careerPlay').textContent = i < 0 ? 'Done' : !ok ? 'Locked' : unread ? 'Read on first ›' : `Play: ${resolveEv(i).name}`;
  $('careerPlay').onclick = () => { if (!ok || ($('careerPlay').disabled)) return; Sound.ui(); goFull(); goGame('career', i); };
}
function renderCalendar() {
  $('careerSub').textContent = careerSubText();
  const [y, m] = SEASON_MONTHS[calMonth].split('-').map(Number);
  const inMonth = EVENTS.find(e => e.when.getFullYear() === y && e.when.getMonth() === m);
  $('calMonth').textContent = `${MONTHS[m]} ${y} · ${inMonth ? inMonth.chapter : ''}`;
  $('calPrev').disabled = calMonth === 0; $('calNext').disabled = calMonth === SEASON_MONTHS.length - 1;
  const first = new Date(y, m, 1).getDay(), days = new Date(y, m + 1, 0).getDate();
  let h = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(d => `<div class="dow">${d}</div>`).join('');
  for (let i = 0; i < first; i++) h += '<div class="day blank"></div>';
  for (let d = 1; d <= days; d++) {
    const i = EVENTS.findIndex(e => e.when.getFullYear() === y && e.when.getMonth() === m && e.when.getDate() === d);
    if (i < 0) { h += `<div class="day"><span class="dn">${d}</span></div>`; continue; }
    const e = EVENTS[i], st = eventState(i);
    h += `<button class="day ev ${st}${i === calPick ? ' pick' : ''}${isMatchEv(e) || e.type === 'team' ? ' match' : e.type === 'lesson' ? ' lesson' : ''}" data-i="${i}"><span class="dn">${d}</span><span class="en">${st === 'locked' ? LOCK : ''}${esc(resolveEv(i).name)}</span></button>`;
  }
  $('calGrid').innerHTML = h;
  $('calGrid').querySelectorAll('.ev').forEach(b => b.onclick = () => { calPick = +b.dataset.i; Sound.ui(); renderCalendar(); });
  $('calEvent').innerHTML = eventHTML(calPick);
  $('calEvent').querySelectorAll('[data-w]').forEach(b => b.onclick = () => { careerWager[calPick] = +b.dataset.w; Sound.ui(); renderCalendar(); });
  setPlay(calPick);
}
// the wager picker under a bet: the amounts you can cover
function wagerHTML(i) {
  const ch = wagerChoices(), w = betWager(i);
  if (!ch.length) return '<small class="wager">No cash to bet: play it for pride</small>';
  return `<div class="wager"><small>Your wager</small>${ch.map(v => `<button data-w="${v}" class="${v === w ? 'on' : ''}">${v.toLocaleString()}</button>`).join('')}</div>`;
}
$('calPrev').onclick = () => { calMonth = Math.max(0, calMonth - 1); Sound.ui(); renderCalendar(); };
$('calNext').onclick = () => { calMonth = Math.min(SEASON_MONTHS.length - 1, calMonth + 1); Sound.ui(); renderCalendar(); };

/* ---------- quick round: choose a course ---------- */
let qrPlayers = 1, qrTee = null;
const qrNames = ['', 'Player 2', 'Player 3', 'Player 4'];
function renderPlayers() {
  $('playerCount').innerHTML = [1, 2, 3, 4].map(n => `<button data-n="${n}" class="${n === qrPlayers ? 'on' : ''}">${n === 1 ? 'Just me' : n}</button>`).join('');
  $('playerCount').querySelectorAll('button').forEach(b => b.onclick = () => { qrPlayers = +b.dataset.n; Sound.ui(); renderPlayers(); });
  $('playerNames').innerHTML = qrPlayers > 1 ? `<span class="note">Pass the device: each player plays the hole in turn.</span>` +
    [...Array(qrPlayers - 1)].map((_, k) => `<input type="text" maxlength="14" data-k="${k + 1}" value="${esc(qrNames[k + 1])}" aria-label="Player ${k + 2} name">`).join('') : '';
  // 0.26: which tees: Auto is the set that suits how far you hit it and how you've been scoring
  const auto = Math.max(autoTee(), profile.tee || 0);
  $('teePick').innerHTML = [[null, `Auto (${TEE_SETS[auto].n})`]].concat(TEE_SETS.map((t, k) => [k, t.n])).map(([k, n]) => `<button data-t="${k ?? ''}" class="${k === qrTee ? 'on' : ''}">${k == null ? '' : `<i class="teedot" style="background:${TEE_SETS[k].c}"></i>`}${n}</button>`).join('');
  $('teePick').querySelectorAll('button').forEach(b => b.onclick = () => { qrTee = b.dataset.t === '' ? null : +b.dataset.t; Sound.ui(); renderPlayers(); });
  $('playerNames').querySelectorAll('input').forEach(inp => inp.oninput = () => { qrNames[+inp.dataset.k] = inp.value; });
}
function quickPlayers() {
  const list = [{ name: playerName(), look: playerLook(), me: true }];
  for (let k = 1; k < qrPlayers; k++) { const name = (qrNames[k] || '').trim() || `Player ${k + 1}`; list.push({ name, look: randomLook(k * 7919 + name.length, name) }); }
  return list;
}
function goCoursePick() {
  setScreen('coursePick'); hideAll(); $('coursePick').hidden = false; $('coinBadge').hidden = false;
  renderPlayers();
  $('courseList').innerHTML = PLAY_COURSES().map(c => {
    const open = courseOpen(c.key), it = SHOP_BY_ID['course_' + c.key], rec = profile.records['round_' + c.key];
    return `<button class="course${open ? '' : ' locked'}" data-c="${c.key}"><div><b>${esc(c.name)}</b><small>${esc(c.about)}</small><small class="meta">${c.holes.length} holes · Par ${coursePar(c)}${rec != null ? ` · Best ${rec}` : ''}</small></div>` +
      `<span class="go">${open ? 'Play ›' : `${LOCK}Locked<small>Unlock: ${money(it.price)} + ${it.sp} SP</small>`}</span></button>`;
  }).join('');
  $('courseList').querySelectorAll('.course').forEach(b => b.onclick = () => {
    Sound.ui();
    if (courseOpen(b.dataset.c)) { goFull(); goGame('round', b.dataset.c, quickPlayers()); } else goShop('courses');
  });
  $('courseList').querySelector('.course').focus();
}

/* ---------- the clubhouse: your golfer stands on the near shore ---------- */
/* ---------- skills ---------- */
function renderSkills() {
  $('spCount').textContent = `${profile.sp} skill point${profile.sp === 1 ? '' : 's'} to spend`;
  // 0.22: a training board, not a scorecard: your level and points up top, then a tile per skill with its
  // emblem, what it does, five pips for its levels and the button to train it
  const L = levelOf(profile.xp);
  const ICON = { power: '<path d="M13 2 5 14h6l-2 8 8-12h-6z"/>', accuracy: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r="1" fill="currentColor"/>',
    recovery: '<path d="M3 18c3-6 6-9 9-9s6 3 9 9"/><path d="M8 18c1-3 2.5-4.5 4-4.5s3 1.5 4 4.5"/>', touch: '<circle cx="12" cy="14" r="5"/><path d="M12 9V3M9 5l3-2 3 2"/>',
    shaping: '<path d="M4 20C6 10 14 6 20 4"/><path d="M15 3l5 1-1 5"/>' };
  const head = `<div class="st-head"><div class="st-pts"><b>${profile.sp}</b><small>skill point${profile.sp === 1 ? '' : 's'}</small></div>` +
    `<div class="st-who"><small>${esc(playerName())}</small><b>Level ${L.L}</b><i class="st-xp"><i style="width:${Math.round(L.into / L.need * 100)}%"></i></i><small>${L.need - L.into} XP to level ${L.L + 1} · each level brings a point</small></div></div>`;
  $('skillList').innerHTML = `<div class="skilltrain">${head}<div class="st-grid">` + SKILLS.map(k => {
    const lv = skillLv(k.id), max = lv >= SKILL_MAX, cost = skillCost(k.id), can = !max && profile.sp >= cost;
    const pips = [...Array(SKILL_MAX)].map((_, i) => `<i class="${i < lv ? 'on' : ''}"></i>`).join('');
    return `<div class="st-tile${lv ? ' has' : ''}"><div class="st-ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${ICON[k.id] || ''}</svg></div>` +
      `<div class="st-body"><div class="st-name">${k.name}<span>${max ? 'Max' : `Lv ${lv}`}</span></div><div class="st-about">${k.about} ${k.per}</div><div class="st-pips">${pips}</div></div>` +
      `<button data-up="${k.id}" class="${can ? 'can' : ''}" ${can ? '' : 'disabled'}>${max ? 'Maxed' : `Train<small>${cost} pt${cost > 1 ? 's' : ''}</small>`}</button></div>`;
  }).join('') + `</div></div>`;
  $('skillList').querySelectorAll('[data-up]').forEach(b => b.onclick = () => { if (upgradeSkill(b.dataset.up)) { Sound.sparkle(); renderSkills(); refreshCoins(); } });
}

/* ---------- Hole of the Day ---------- */
const SCORE_NAMES = { '-3': 'Albatross', '-2': 'Eagle', '-1': 'Birdie', 0: 'Par', 1: 'Bogey', 2: 'Double', 3: 'Triple' };
const scoreName = (strokes, par) => strokes === 1 ? 'Ace' : SCORE_NAMES[strokes - par] || `+${strokes - par}`;
async function goHotd() {
  setScreen('hotd'); hideAll(); $('hotd').hidden = false; $('coinBadge').hidden = false;
  const H = hotdHole(), st = hotdState(), h = H.hole;
  $('hotdSub').textContent = `${new Date(H.day + 'T12:00:00Z').toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })} · one hole, everyone, the same wind`;
  $('hotdHole').innerHTML = `<div class="hname"><b>${esc(h.name)}</b><span>${esc(H.course.name)} · hole ${H.idx + 1}</span></div>` +
    `<div class="hfacts"><span><small>Par</small>${h.par}</span><span><small>Length</small>${h.yards} yds</span><span><small>Wind</small>${H.wind.mph} mph</span><span><small>Weather</small>${H.weather.name.toLowerCase()} · ${H.weather.ground.toLowerCase()}</span></div>` +
    `<small class="pay">No prize money: just your percentile against everyone who played it today</small>`;
  hotdPlayBtn();
  $('hotdBoard').innerHTML = '<p class="note">Loading today’s results…</p>';
  const b = await hotdBoard();
  if (screen === 'hotd') $('hotdBoard').innerHTML = hotdBoardHTML(b, h.par, st);
}
function hotdPlayBtn() {
  const st = hotdState(), btn = $('hotdPlay'), cost = st.tries ? hotdRetryCost(st.tries) : 0;
  if (st.tries >= HOTD_TRIES) { btn.disabled = true; btn.textContent = 'Come back tomorrow'; $('hotdNote').textContent = 'That was your last try today. A new hole tomorrow.'; return; }
  btn.disabled = cost > profile.coins;
  btn.textContent = cost ? `Try ${st.tries + 1} of ${HOTD_TRIES} · ${money(cost)}` : 'Play';
  $('hotdNote').textContent = cost ? `Another try costs ${money(cost)}; your best score counts.${cost > profile.coins ? ' Not enough money.' : ''}` : `Your first try is free (${HOTD_TRIES} at most). Mulligans are off.`;
  btn.onclick = () => {
    if (cost) { if (profile.coins < cost) return; profile.coins -= cost; writeSave(); refreshCoins(); }
    st.tries++; writeSave();
    Sound.ui(); goFull(); hotdPlay();
  };
}
function hotdPlay() {
  const H = hotdHole();
  lastGame = null;
  goGame('round', H.courseKey, [{ name: playerName(), look: playerLook(), me: true }], [H.idx, 1], { hotd: { day: H.day }, windSeed: H.seed, teeSetNext: 1 });
  holeNote(`HOLE OF THE DAY · ${H.hole.name.toUpperCase()}, ${H.course.name.toUpperCase()} · TRY ${hotdState().tries} OF ${HOTD_TRIES}`);
}
// the day's results as a spread, not a list: what share of the field made each score, where you sit
function hotdDistHTML(b, par) {
  const dist = b.dist || {}, keys = Object.keys(dist).map(Number).sort((x, y) => x - y), total = Math.max(1, b.total);
  if (!keys.length) return '<p class="note">Nobody has played it yet today. Be the first.</p>';
  const cap = par + 3, rows = [];
  keys.forEach(k => { const key = Math.min(k, cap), r = rows.find(x => x.k === key); if (r) r.n += dist[k]; else rows.push({ k: key, n: dist[k] }); });
  const max = Math.max(...rows.map(r => r.n));
  return `<div class="hdist">${rows.map(r => { const me = b.mine != null && Math.min(b.mine, cap) === r.k, pct = 100 * r.n / total;
    return `<div class="drow${me ? ' me' : ''}"><span>${r.k === cap && keys.some(k => k > cap) ? `${cap}+` : r.k} <small>${r.k >= cap ? 'Worse' : scoreName(r.k, par)}</small></span><div class="bar"><i style="width:${Math.max(2, 100 * r.n / max)}%"></i></div><b>${pct < 1 ? pct.toFixed(1) : Math.round(pct)}%</b>${me ? '<em>you</em>' : ''}</div>`; }).join('')}</div>`;
}
function hotdPlaceLine(b) {
  const P = hotdPlace(b);
  if (!P) return `${b.total.toLocaleString()} players so far today`;
  return `You beat <b>${Math.round(P.beat * 100)}%</b> of today's ${P.total.toLocaleString()} players · top ${Math.max(1, Math.ceil(P.top * 100))}%`;
}
function hotdBoardHTML(b, par, st) {
  if (!b) return '';
  let h = `<p class="hplace">${hotdPlaceLine(b)}</p>` + hotdDistHTML(b, par);
  if (b.highlights && b.highlights.length) h += `<p class="note hhl">${b.highlights.map(esc).join('<br>')}</p>`;
  const S = st && st.stats;
  if (S) h += `<p class="note">Your best try: strokes gained <b>${fmtSG(S.sg)}</b>${S.best && S.best.sg > 0.15 ? ` · best shot: ${esc(S.best.text)} (${fmtSG(S.best.sg)})` : ''}${S.swings ? ` · ${S.onBeat} of ${S.swings} swings on the beat` : ''}</p>`;
  if (!b.online) h += '<p class="note soft">Offline for now: you’re playing against a field of computer golfers.</p>';
  return h;
}
// the hole is done: post it, place it, pay it (a better score on a retry pays the difference), and show how
// the round went shot by shot
async function hotdFinish(strokes) {
  const st = hotdState(), H = hotdHole(), A = holeAnalytics(game.shotLog || [], H.hole);
  const improved = st.best == null || strokes < st.best || (strokes === st.best && (!st.stats || A.total > st.stats.sg));
  if (improved) { st.best = strokes; st.stats = analyticsSummary(A); }
  writeSave();
  $('leaderboard').hidden = false; $('leaderboard').innerHTML = '<div class="hotdwrap"><p class="note">Posting your score…</p></div>';
  const b = await hotdBoard(strokes, improved ? st.stats : null), P = hotdPlace(b) || { top: 1, rank: 1, total: 1, beat: 1 };
  const [, coins, lbl] = hotdPay(P.top), owed = coins - (st.paid || 0);
  if (owed > 0) { st.paid = coins; writeSave(); reward(`Hole of the Day: ${lbl}`, `Beat ${Math.round(P.beat * 100)}% of the field`, owed); }
  $('leaderboard').innerHTML = `<div class="hotdwrap"><p class="hplace">${hotdPlaceLine(b)}</p>${hotdDistHTML(b, H.hole.par)}<h4>This try, shot by shot</h4>${analyticsHTML(A)}</div>`;
  $('cardNote').textContent = `${strokes} (${scoreName(strokes, H.hole.par)}) · ${lbl.toLowerCase()} · ${owed > 0 ? `+${money(owed)}` : 'your best counts'}`;
}

/* ---------- Head to Head ---------- */
async function goH2h() {
  setScreen('h2h'); hideAll(); $('h2h').hidden = false; $('coinBadge').hidden = false;
  const render = r => {
    const P = profile.h2h;
    $('h2hSub').textContent = Online.live ? 'Rated matches against other players: three holes at Willow Brook, lowest total wins' : 'Offline: rated matches against computer golfers near your rating';
    $('h2hRating').innerHTML = `<b>${profile.rating}</b><small>rating</small><span>${P.wins} W · ${P.losses} L · ${P.draws} D</span>`;
    $('h2hNote').textContent = `Rated play: beat someone rated above you to climb faster.${P.open.length ? ` ${P.open.length} of your rounds ${P.open.length > 1 ? 'are' : 'is'} waiting for an opponent.` : ''}`;
    const rec = (r && r.recent) || (Online.live ? [] : P.recent || []);
    $('h2hList').innerHTML = rec.length ? `<div class="h">Opponent</div><div class="h">You</div><div class="h">Them</div><div class="h">Result</div>` + rec.map(x => {
      const sum = a => (a || []).reduce((p, q) => p + q, 0);
      return `<div>${esc(x.opp || 'Waiting…')}</div><div>${sum(x.mine)}</div><div>${x.finished ? sum(x.theirs) : '–'}</div><div>${!x.finished ? 'Waiting' : x.score === 1 ? `Won ${x.delta > 0 ? '+' : ''}${x.delta}` : x.score === 0 ? `Lost ${x.delta}` : `Draw ${x.delta > 0 ? '+' : ''}${x.delta}`}</div>`;
    }).join('') : '';
  };
  render(null);
  $('h2hPlay').disabled = false; $('h2hPlay').textContent = 'Find a match';
  $('h2hPlay').onclick = async () => {
    Sound.ui(); $('h2hPlay').disabled = true; $('h2hPlay').textContent = 'Finding a match…';
    const m = await h2hFind();
    if (screen !== 'h2h') return;
    goFull(); h2hPlay(m);
  };
  const r = await h2hSync();
  if (screen === 'h2h') render(r);
}
function h2hPlay(m) {
  lastGame = null;
  goGame('round', 'meadow', [{ name: playerName(), look: playerLook(), me: true }], h2hRange(m.seed), { h2h: m, windSeed: m.seed % 100000, teeSetNext: 1 });
  holeNote(m.opp ? `HEAD TO HEAD · VS ${m.opp.name.toUpperCase()} (${m.opp.rating}) · ${H2H_HOLES} HOLES, LOWEST TOTAL WINS` : `HEAD TO HEAD · YOU GO FIRST: YOUR ROUND WAITS FOR AN OPPONENT`);
}
// after each hole: how the match stands against their recorded scores
function h2hStatus() {
  const m = game.h2h; if (!m || !m.oppScores) return '';
  const n = game.scores.length, a = game.scores.reduce((p, q) => p + q, 0), b = m.oppScores.slice(0, n).reduce((p, q) => p + q, 0);
  return a === b ? `All square with ${m.opp.name} after ${n}` : a < b ? `You lead ${m.opp.name} by ${b - a}` : `${m.opp.name} leads by ${a - b}`;
}

/* ---------- all-time stats: every hole you've played (quick rounds, career, Hole of the Day, Head to Head) ---------- */
function goStats() {
  setScreen('stats'); hideAll(); $('statsScreen').hidden = false; $('coinBadge').hidden = false;
  const s = save.stats, H = s.sHoles, pct = (a, b) => b ? `${Math.round(100 * a / b)}%` : '–', per = (a, b, d = 2) => b ? (a / b).toFixed(d) : '–';
  const avg = H ? (s.strokes - s.par) / H : 0, round18 = H ? `${(72 + avg * 18).toFixed(1)}` : '–';
  $('statsSub').textContent = H ? `${s.rounds} round${s.rounds === 1 ? '' : 's'} · ${H} hole${H === 1 ? '' : 's'} · ${s.swings} swings` : 'Play a hole and your numbers start here.';
  const tile = (label, value, sub, big) => `<div class="stile${big ? ' big' : ''}"><small>${label}</small><b>${value}</b>${sub ? `<i>${sub}</i>` : ''}</div>`;
  const tp = d => d === 0 ? 'E' : (d > 0 ? '+' : '') + d.toFixed(2);
  $('statGrid').innerHTML = [
    tile('Fairways hit', pct(s.firHit, s.firOpp), `${s.firHit} of ${s.firOpp} (par 4s and 5s)`, true),
    tile('Greens in regulation', pct(s.girHit, H), `${s.girHit} of ${H}`, true),
    tile('Putts per hole', per(s.putts, H), `${s.onePutts} one-putts · ${s.threePutts} three-putts`, true),
    tile('Scoring', H ? tp(avg) : '–', `per hole to par · about ${round18} a round on a par 72`, true),
    tile('Scrambling', pct(s.scrHit, s.scrOpp), 'par or better after missing the green'),
    tile('Sand saves', pct(s.sandHit, s.sandOpp), `${s.sandHit} of ${s.sandOpp}`),
    tile('Tempo Times', s.perfect, s.swings ? `${pct(s.perfect, s.swings)} of swings` : ''),
    tile('Penalty strokes', s.pens, H ? `${per(s.pens, H)} a hole` : ''),
    tile('Eagles or better', s.eagles), tile('Birdies', s.birdies), tile('Pars', s.pars), tile('Bogeys', s.bogeys), tile('Double or worse', s.doubles),
    tile('Longest drive', profile.records.drive != null ? `${profile.records.drive} yds` : '–'),
  ].join('');
  $('statsScreen').querySelector('.back').focus();
}
