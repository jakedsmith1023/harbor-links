'use strict';
// The menus beyond the first screen: the golfer creator, the Pro Shop, awards and records, career, and
// the course picker; plus coin counts and the award toasts.

const LOCK = '<svg class="lockic" viewBox="0 0 12 15" aria-hidden="true"><path d="M3 6.5V4.5a3 3 0 0 1 6 0v2" fill="none" stroke="currentColor" stroke-width="1.6"/><rect x="1" y="6.5" width="10" height="8" rx="1.6" fill="currentColor"/><circle cx="6" cy="10.2" r="1.1" fill="#111"/></svg>';
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
function refreshCoins() {
  const n = profile.coins.toLocaleString();
  ['coinCount', 'coinMiniCount', 'shopCoins'].forEach(id => { const e = $(id); if (e && e.textContent !== n) e.textContent = n; });
  const sp = String(profile.sp); ['spBadge', 'spMini'].forEach(id => { const b = $(id); if (b && b.textContent !== sp) b.textContent = sp; });
}

/* ---------- award toasts: one at a time, never in the middle of a swing ---------- */
let toastUntil = 0;
function pumpAwards(now) {
  if (now < toastUntil) return;
  const el = $('awardToast');
  const busy = screen === 'game' && (sw.state === 'back' || sw.state === 'down' || pt.state === 'back');
  if (!awardQueue.length || busy) { el.hidden = true; return; }
  const a = awardQueue.shift();
  const gain = a.unlock ? '<span class="sp">NEW</span>' : a.sp ? `<span class="sp">SP</span>` : `+${a.coins.toLocaleString()} <span class="coin" style="display:inline-block;vertical-align:-2px"></span>`;
  const go = a.sp && (screen !== 'game' || overlay === 'card');         // skill points: tap to go and spend them (not mid-round)
  el.innerHTML = `<span class="medal${a.sp || a.unlock ? ' spm' : ''}"></span><div><div class="t">${esc(a.title)}</div><div class="d">${esc(a.about)}</div>${go ? '<div class="go">Tap to spend ›</div>' : ''}</div><div class="c">${gain}</div>`;
  el.classList.toggle('tap', !!go);
  el.hidden = true; void el.offsetWidth; el.hidden = false;           // restart the slide-in
  toastUntil = now + 3400;
  Sound.sparkle();
}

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
function goCreator(first, then) {
  setScreen('creator'); hideAll(); creatorFirst = first; creatorPose = 'front'; creatorThen = then || null;
  draftLook = playerLook();
  $('creator').hidden = false; $('creator').querySelector('h2').textContent = first ? 'Create your player' : 'Your golfer';
  const goal = { career: 'start your career', hotd: 'play the Hole of the Day', h2h: 'play Head to Head' }[then];
  $('creatorNote').hidden = !first;
  $('creatorNote').textContent = first ? `Pick a name and design your golfer${goal ? ` to ${goal}` : ''}. Your name goes on the leaderboards. Close this (×) to back out: nothing is saved.` : '';
  $('creatorDone').textContent = first ? ({ career: 'Start my career', hotd: 'To the Hole of the Day', h2h: 'Find a match' }[then] || 'Save my golfer') : 'Save';
  $('coinBadge').hidden = first;
  renderCreator();
}
function renderCreator() {
  const L = draftLook;
  $('lookRows').innerHTML = LOOK_ROWS.map(([k, label, opts]) => {
    if (k === 'name') return `<div class="lrow"><span>${label}</span><input type="text" id="lookName" maxlength="14" value="${esc(L.name)}" autocomplete="off"></div>`;
    const o = LOOK_OPTS[opts];
    if (typeof o[0] === 'string') return `<div class="lrow"><span>${label}</span><div class="swatches">${o.map((c, i) => { const open = wearOpen(k, i);
      return `<button data-k="${k}" data-v="${i}" class="${L[k] === i ? 'on' : ''}${open ? '' : ' lock'}" style="background:${c}" aria-label="${label} ${i + 1}${open ? '' : ' (in the Pro Shop)'}" title="${open ? '' : 'In the Pro Shop'}">${open ? '' : LOCK}</button>`; }).join('')}</div></div>`;
    return `<div class="lrow"><span>${label}</span><div class="opts">${o.map(([v, name]) => {
      const open = wearOpen(k, v);
      return `<button data-k="${k}" data-v="${v}" class="${L[k] === v ? 'on' : ''}${open ? '' : ' lock'}" title="${open ? name : 'In the Pro Shop'}">${open ? '' : LOCK}${name}</button>`;
    }).join('')}</div></div>`;
  }).join('');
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

/* ---------- the Pro Shop ---------- */
const SHOP_TABS = [['clubs', 'Clubs'], ['apparel', 'Apparel'], ['courses', 'Courses'], ['extras', 'Extras'], ['jams', 'Tempo Jams'], ['sounds', 'Metronome']];
let shopTab = 'clubs';
function goShop(tab) {
  setScreen('shop'); hideAll(); if (tab) shopTab = tab;
  $('shop').hidden = false; $('coinBadge').hidden = true;
  renderShop();
}
const isOn = it => it.slot && (profile.equip[it.slot] === it.id || (it.std && !profile.equip[it.slot]));
function renderShop() {
  refreshCoins();
  $('shopTabs').innerHTML = SHOP_TABS.map(([k, n]) => `<button data-tab="${k}" class="${k === shopTab ? 'on' : ''}" role="tab">${n}</button>`).join('');
  $('shopTabs').querySelectorAll('button').forEach(b => b.onclick = () => { shopTab = b.dataset.tab; Sound.ui(); renderShop(); });
  const listen = shopTab === 'jams' || shopTab === 'sounds';
  $('shopItems').innerHTML = SHOP.filter(it => it.cat === shopTab && !it.hidden).map(it => {
    const have = owns(it.id), on = isOn(it), afford = canAfford(it);
    if (it.consumable) {
      const n = profile[it.consumable], full = n >= it.max;
      return `<div class="item"><h4>${esc(it.name)} <small class="held">${n} held</small></h4><p>${esc(it.about)}</p><div class="row"><span class="coins"><span class="coin"></span>${it.price.toLocaleString()}</span>` +
        `<button data-buy="${it.id}" ${afford && !full ? '' : 'disabled'}>${full ? 'Full' : afford ? 'Buy one' : `Need ${(it.price - profile.coins).toLocaleString()} coins`}</button></div></div>`;
    }
    const short = [it.price > profile.coins ? `${(it.price - profile.coins).toLocaleString()} coins` : '', (it.sp || 0) > profile.sp ? `${it.sp - profile.sp} SP` : ''].filter(Boolean).join(' + ');
    let act;
    if (!have) act = `<button data-buy="${it.id}" ${afford ? '' : 'disabled'}>${afford ? 'Buy' : `Need ${short}`}</button>`;
    else if (it.slot) act = on ? (it.std ? '<button disabled>In use</button>' : `<button data-off="${it.id}">Equipped · remove</button>`) : `<button data-eq="${it.id}">Equip</button>`;
    else act = '<button disabled>Owned</button>';
    const price = have ? '' : `<span class="coins"><span class="coin"></span>${it.price.toLocaleString()}${it.sp ? ` <span class="sp">${it.sp} SP</span>` : ''}</span>`;
    return `<div class="item${on ? ' eq' : ''}"><h4>${esc(it.name)}</h4><p>${esc(it.about)}</p><div class="row">${price}${listen ? `<button class="play" data-play="${it.id}">Listen</button>` : ''}${act}</div></div>`;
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
  $('awardList').innerHTML = AWARDS.map(a => `<div class="aw${profile.awards[a.id] ? ' got' : ''}"><span class="medal"></span><div><b>${esc(a.name)}</b><small>${esc(a.about)} · ${a.coins} coins</small></div></div>`).join('');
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
  $('careerPlay').focus();
}
function showHub(v) {
  const hub = v === 'hub';
  $('hub').hidden = !hub; $('calView').hidden = hub;
  $('careerTitle').textContent = hub ? EVENTS[Math.min(profile.career.stage, EVENTS.length - 1)].chapter : 'Season Calendar';
  if (hub) renderHub(); else renderCalendar();
}
const monthKey = e => `${e.when.getFullYear()}-${e.when.getMonth()}`;
const eventState = i => i < profile.career.stage ? 'done' : i === profile.career.stage ? 'next' : 'locked';
function careerSubText() {
  const P = profile.career, done = P.stage >= EVENTS.length, sq = P.squad ? `${P.squad === 'varsity' ? 'Varsity' : 'JV'}${P.seed ? ` · #${P.seed} seed` : ''} · ` : '';
  return done ? 'High school career complete' : `${sq}${SCHOOL.name} · ${profile.sp} SP to spend`;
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
function drawTalk() {
  const L = talk.lines, line = L[Math.min(talk.k, L.length - 1)];
  const cv = $('sceneCv'), g = cv.getContext('2d'), w = cv.width, h = cv.height;
  // the clubhouse lawn at golden hour, and whoever is talking
  const sky = g.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, '#f3c98b'); sky.addColorStop(0.55, '#e9b77a'); sky.addColorStop(0.56, '#6f9c4f'); sky.addColorStop(1, '#4d7a36');
  g.fillStyle = sky; g.fillRect(0, 0, w, h);
  g.fillStyle = '#8a5a3a'; g.fillRect(w - 120, 34, 110, 60); g.fillStyle = '#5b3a26'; g.beginPath(); g.moveTo(w - 128, 36); g.lineTo(w - 65, 8); g.lineTo(w - 2, 36); g.fill();
  g.fillStyle = '#f4ecd9'; for (let k = 0; k < 3; k++) g.fillRect(w - 108 + k * 34, 52, 18, 16);
  g.fillStyle = '#3f6a2c'; [[20, 60, 26], [60, 54, 20], [w - 150, 62, 22]].forEach(([x, y, r]) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); });
  g.strokeStyle = '#f4ecd9'; g.lineWidth = 2; g.beginPath(); g.moveTo(150, 96); g.lineTo(150, 62); g.stroke(); g.fillStyle = '#c8322c'; g.beginPath(); g.moveTo(150, 62); g.lineTo(166, 67); g.lineTo(150, 72); g.fill();
  const who = line ? line[0] : 'coach', cast = [['coach', 70], ['you', 180], ['dakota', 290]];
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
$('talkNext').onclick = () => { talk.k++; Sound.ui(); drawTalk(); if (talk.k >= talk.lines.length - 1) $('careerPlay').focus(); };
document.querySelectorAll('[data-hub]').forEach(b => b.onclick = () => {
  Sound.ui(); const g = b.dataset.hub;
  if (g === 'cal') return showHub('cal');
  backTo = 'career';
  if (g === 'shop') goShop(); else if (g === 'creator') goCreator(false); else if (g === 'skills') goPractice(); else if (g === 'stats') goStats();
});
// one event, described: what it is, where, and what's on the line
function eventHTML(i) {
  const e = resolveEv(i), st = eventState(i), best = profile.career.results[i];
  const what = e.type === 'lesson' ? `Lesson on the range · ${DRILLS[e.drill].goal(e.need)}` : e.type === 'bet' ? `${holesLbl(e)} match play against Dakota for coins · you move on win or lose`
    : e.type === 'tryout' ? `Stroke play over ${holesLbl(e)} · ${e.field} players for ${e.spots} spots · your finish is your seed${e.must ? ' · miss and you try again' : ' · miss and you play JV'}`
    : e.type === 'team' ? `Dual match over ${holesLbl(e)} vs ${RIVALS[e.school][0]} · low ${TEAM_COUNT} on each team count · finish high on your team to move up`
    : `Stroke play over ${holesLbl(e)} · field of ${e.field} · ${e.qual ? `top ${e.cut} go to State` : `top ${e.cut} medal`}`;
  const gets = [e.type === 'bet' ? `win and take your wager plus ${e.purse} coins` : `purse ${e.purse} coins`, e.unlock ? `unlocks ${UNLOCKS[e.unlock].toLowerCase()}` : '',
    (e.clubs || []).length ? `new club: ${e.clubs.map(c => CLUBS[c].n).join(', ')}` : ''].filter(Boolean).join(' · ');
  const stTxt = st === 'done' ? `Done${best ? ` · best ${e.type === 'lesson' ? 'passed' : isMatchEv(e) ? (best === 1 ? 'won' : 'lost') : ordinal(best)}` : best === 0 ? ' · did not qualify' : ''}` : st === 'next' ? (best && e.type !== 'lesson' ? `Next up · last try ${ordinal(best)}` : 'Next up') : evOpen(e) ? 'Get through the events before it first' : 'Needs a spot on varsity, or a State qualifying finish';
  return `<b>${esc(e.name)}</b><small>${e.when.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })} · ${e.course ? COURSES[e.course].name : 'The driving range'}</small>` +
    `<small>${what}</small><small>${gets}</small>` + (e.type === 'bet' && st !== 'locked' ? wagerHTML(i) : '') + `<small class="st ${st}">${stTxt}</small>`;
}
function setPlay(i) {
  const ok = i >= 0 && eventState(i) !== 'locked' && evOpen(EVENTS[i]);
  $('careerPlay').disabled = !ok;
  $('careerPlay').textContent = i < 0 ? 'Done' : !ok ? 'Locked' : `Play: ${resolveEv(i).name}`;
  $('careerPlay').onclick = () => { if (!ok) return; Sound.ui(); goFull(); goGame('career', i); };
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
  if (!ch.length) return '<small class="wager">No coins to wager yet: play it for the purse</small>';
  return `<div class="wager"><small>Your wager</small>${ch.map(v => `<button data-w="${v}" class="${v === w ? 'on' : ''}">${v.toLocaleString()}</button>`).join('')}</div>`;
}
$('calPrev').onclick = () => { calMonth = Math.max(0, calMonth - 1); Sound.ui(); renderCalendar(); };
$('calNext').onclick = () => { calMonth = Math.min(SEASON_MONTHS.length - 1, calMonth + 1); Sound.ui(); renderCalendar(); };

/* ---------- quick round: choose a course ---------- */
let qrPlayers = 1;
const qrNames = ['', 'Player 2', 'Player 3', 'Player 4'];
function renderPlayers() {
  $('playerCount').innerHTML = [1, 2, 3, 4].map(n => `<button data-n="${n}" class="${n === qrPlayers ? 'on' : ''}">${n === 1 ? 'Just me' : n}</button>`).join('');
  $('playerCount').querySelectorAll('button').forEach(b => b.onclick = () => { qrPlayers = +b.dataset.n; Sound.ui(); renderPlayers(); });
  $('playerNames').innerHTML = qrPlayers > 1 ? `<span class="note">Pass the device: each player plays the hole in turn.</span>` +
    [...Array(qrPlayers - 1)].map((_, k) => `<input type="text" maxlength="14" data-k="${k + 1}" value="${esc(qrNames[k + 1])}" aria-label="Player ${k + 2} name">`).join('') : '';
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
    return `<button class="course${open ? '' : ' locked'}" data-c="${c.key}"><div><b>${esc(c.name)}</b><small>${esc(c.about)} · ${c.holes.length} holes · par ${coursePar(c)}${rec != null ? ` · best ${rec}` : ''}</small></div>` +
      `<span class="go">${open ? 'Play ›' : `${LOCK}Locked<small>Unlock: ${it.price.toLocaleString()} coins + ${it.sp} SP</small>`}</span></button>`;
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
  $('skillList').innerHTML = SKILLS.map(k => {
    const lv = skillLv(k.id), max = lv >= SKILL_MAX, cost = skillCost(k.id);
    const pips = [...Array(SKILL_MAX)].map((_, i) => `<i class="${i < lv ? 'on' : ''}"></i>`).join('');
    return `<div class="skill"><div><b>${k.name}</b><small>${k.about} ${k.per}</small></div><div class="pips">${pips}</div>` +
      `<button data-up="${k.id}" ${max || profile.sp < cost ? 'disabled' : ''}>${max ? 'Maxed' : `Train · ${cost} SP`}</button></div>`;
  }).join('');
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
    `<small class="pay">Coins by where you finish: ${HOTD_PAY.map(([p, coins, lbl]) => `${lbl.toLowerCase()} ${coins}`).join(' · ')}</small>`;
  hotdPlayBtn();
  $('hotdBoard').innerHTML = '<p class="note">Loading today’s results…</p>';
  const b = await hotdBoard();
  if (screen === 'hotd') $('hotdBoard').innerHTML = hotdBoardHTML(b, h.par, st);
}
function hotdPlayBtn() {
  const st = hotdState(), btn = $('hotdPlay'), cost = st.tries ? hotdRetryCost(st.tries) : 0;
  if (st.tries >= HOTD_TRIES) { btn.disabled = true; btn.textContent = 'Come back tomorrow'; $('hotdNote').textContent = 'That was your last try today. A new hole tomorrow.'; return; }
  btn.disabled = cost > profile.coins;
  btn.textContent = cost ? `Try ${st.tries + 1} of ${HOTD_TRIES} · ${cost} coins` : 'Play';
  $('hotdNote').textContent = cost ? `Another try costs ${cost} coins; your best score counts.${cost > profile.coins ? ' Not enough coins.' : ''}` : `Your first try is free (${HOTD_TRIES} at most). Mulligans are off.`;
  btn.onclick = () => {
    if (cost) { if (profile.coins < cost) return; profile.coins -= cost; writeSave(); refreshCoins(); }
    st.tries++; writeSave();
    Sound.ui(); goFull(); hotdPlay();
  };
}
function hotdPlay() {
  const H = hotdHole();
  lastGame = null;
  goGame('round', H.courseKey, [{ name: playerName(), look: playerLook(), me: true }], [H.idx, 1], { hotd: { day: H.day }, windSeed: H.seed });
  setSub(`HOLE OF THE DAY · ${H.hole.name.toUpperCase()}, ${H.course.name.toUpperCase()} · TRY ${hotdState().tries} OF ${HOTD_TRIES}`);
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
  $('cardNote').textContent = `${strokes} (${scoreName(strokes, H.hole.par)}) · ${lbl.toLowerCase()} · ${owed > 0 ? `+${owed} coins` : 'no more coins than your best already paid'}`;
}

/* ---------- Head to Head ---------- */
async function goH2h() {
  setScreen('h2h'); hideAll(); $('h2h').hidden = false; $('coinBadge').hidden = false;
  const render = r => {
    const P = profile.h2h;
    $('h2hSub').textContent = Online.live ? 'Rated matches against other players: three holes at Willow Brook, lowest total wins' : 'Offline: rated matches against computer golfers near your rating';
    $('h2hRating').innerHTML = `<b>${profile.rating}</b><small>rating</small><span>${P.wins} W · ${P.losses} L · ${P.draws} D</span>`;
    $('h2hNote').textContent = `Win ${H2H_WIN} coins, draw ${H2H_DRAW}. Beat someone rated above you to climb faster.${P.open.length ? ` ${P.open.length} of your rounds ${P.open.length > 1 ? 'are' : 'is'} waiting for an opponent.` : ''}`;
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
  goGame('round', 'meadow', [{ name: playerName(), look: playerLook(), me: true }], h2hRange(m.seed), { h2h: m, windSeed: m.seed % 100000 });
  setSub(m.opp ? `HEAD TO HEAD · VS ${m.opp.name.toUpperCase()} (${m.opp.rating}) · ${H2H_HOLES} HOLES, LOWEST TOTAL WINS` : `HEAD TO HEAD · YOU GO FIRST: YOUR ROUND WAITS FOR AN OPPONENT`);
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
