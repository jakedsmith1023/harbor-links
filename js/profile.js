'use strict';
// The player's profile: coins, what they own and have equipped from the Pro Shop, their golfer's look,
// accomplishments, records and career progress. It lives in the save (save.profile) and is checked and
// filled in here, so an old or damaged save still loads.

/* ---------- the Pro Shop catalog ----------
   slot: which equipment slot an item fills (one item per slot is equipped; the free starter is 'std').
   Club effects: dist multiplies the club's distance, spray how far off line it can go, rescue softens
   rough and sand lies. Putters: cup lets firmer putts drop, meter slows the putt meter. */
const SHOP = [
  { id: 'drv_graphite', cat: 'clubs', slot: 'driver', name: 'Graphite Pro Driver', about: '+4% stock yardage off the tee', price: 700, fx: { dist: 1.04 } },
  { id: 'drv_tour', cat: 'clubs', slot: 'driver', name: 'Tour Long Driver', about: '+8% stock yardage, a little harder to keep straight', price: 1800, fx: { dist: 1.08, spray: 1.08 } },
  { id: 'wd_ti', cat: 'clubs', slot: 'woods', name: 'Titanium Fairway Woods', about: '+5% stock yardage with woods and hybrid, better from the rough', price: 1000, fx: { dist: 1.05, rescue: 0.06 } },
  { id: 'ir_cavity', cat: 'clubs', slot: 'irons', name: 'Forged Cavity Irons', about: 'Forgiving: iron shots fly 15% straighter', price: 900, fx: { spray: 0.85 } },
  { id: 'ir_blades', cat: 'clubs', slot: 'irons', name: 'Tour Blades', about: '+4% stock yardage and 20% straighter, for the pure striker', price: 2200, fx: { dist: 1.04, spray: 0.8 } },
  { id: 'wg_spin', cat: 'clubs', slot: 'wedges', name: 'Spin Milled Wedges', about: 'Wedges escape rough and sand far better', price: 800, fx: { rescue: 0.12 } },
  { id: 'pt_mallet', cat: 'clubs', slot: 'putter', name: 'Mallet Putter', about: 'Firmer putts still drop (10% more forgiving cup)', price: 900, fx: { cup: 1.1 } },
  { id: 'pt_counter', cat: 'clubs', slot: 'putter', name: 'Counterbalanced Putter', about: 'A 20% slower putt meter for finer pace', price: 700, fx: { meter: 1.2 } },

  { id: 'course_harbor', cat: 'courses', name: 'Harbor Links', about: '18 holes of lakes, creeks and spruce along the harbor: the real test', price: 1200, sp: 1 },
  { id: 'course_pinecrest', cat: 'courses', name: 'Pinecrest Ridge', about: '9 tight, tree-lined holes and a mountain creek', price: 2500, sp: 1 },
  { id: 'course_saltmarsh', cat: 'courses', name: 'Saltmarsh Dunes', about: '9 holes of open links golf: pot bunkers, marsh and wind', price: 4000, sp: 1 },

  { id: 'mulligan', cat: 'extras', name: 'Mulligan', about: 'Take a shot back and hit it again, no stroke. For quick rounds and the career. Hold up to 3.', price: 600, consumable: 'mulligans', max: 3 },
  { id: 'hotd_retry', cat: 'extras', name: 'Hole of the Day: another try', about: 'Bought from the Hole of the Day screen: 3 tries a day at most', price: 0, hidden: true },

  { id: 'jam_smooth', cat: 'jams', slot: 'jam', name: 'Smooth Operator', about: 'Round bass, soft keys, an easy kit', price: 0, std: true },
  { id: 'jam_lofi', cat: 'jams', slot: 'jam', name: 'Lo-Fi Sunday', about: 'Dusty keys and a lazy beat', price: 250 },
  { id: 'jam_bossa', cat: 'jams', slot: 'jam', name: 'Bossa Breeze', about: 'Nylon guitar, rim clicks and a shaker', price: 300 },
  { id: 'jam_neosoul', cat: 'jams', slot: 'jam', name: 'Neo Soul Glide', about: 'Behind-the-beat keys and a mellow sax', price: 400 },
  { id: 'jam_funk', cat: 'jams', slot: 'jam', name: 'Late Night Funk', about: 'A clavinet vamp and a busy bass', price: 500 },

  { id: 'click_beep', cat: 'sounds', slot: 'click', name: 'Classic Beep', about: 'The standard metronome', price: 0, std: true },
  { id: 'click_wood', cat: 'sounds', slot: 'click', name: 'Woodblock', about: 'A warm, hollow knock', price: 120 },
  { id: 'click_rim', cat: 'sounds', slot: 'click', name: 'Rimshot', about: 'A crisp snare rim', price: 120 },
  { id: 'click_clave', cat: 'sounds', slot: 'click', name: 'Clave', about: 'A bright, clean tick', price: 150 },
  { id: 'click_shaker', cat: 'sounds', slot: 'click', name: 'Shaker', about: 'Soft and breathy', price: 150 },
  { id: 'click_cowbell', cat: 'sounds', slot: 'click', name: 'Cowbell', about: 'More cowbell', price: 200 },
  { id: 'click_thump', cat: 'sounds', slot: 'click', name: 'Bass Thump', about: 'Feel the beat in your chest', price: 200 },
];
// the golfer's look: most of it is locked at the start and unlocked in the Pro Shop (avatar.js lists it all).
// [part, style, name, price]: a part of 'cloth' or 'hairCol' with a number is a colour (cloth colours work on
// every piece of clothing)
const APPAREL = [
  ['hair', 'side', 'Side Part', 150], ['hair', 'curly', 'Curly Hair', 250], ['hair', 'ponytail', 'Ponytail', 250], ['hair', 'bun', 'Bun', 250], ['hair', 'mohawk', 'Mohawk', 600],
  ['hairCol', 4, 'Copper Hair', 150], ['hairCol', 6, 'Platinum Hair', 300], ['hairCol', 7, 'Silver Hair', 200], ['hairCol', 8, 'Electric Blue Hair', 500], ['hairCol', 9, 'Bubblegum Hair', 500],
  ['hat', 'beanie', 'Beanie', 200], ['hat', 'visor', 'Visor', 300], ['hat', 'bucket', 'Bucket Hat', 400], ['hat', 'flat', 'Flat Cap', 500], ['hat', 'cowboy', 'Cowboy Hat', 900],
  ['shirt', 'zip', 'Quarter-Zip', 500], ['shirt', 'vest', 'Sweater Vest', 600], ['shirt', 'argyle', 'Argyle Sweater', 900],
  ['pants', 'joggers', 'Joggers', 400], ['pants', 'plaid', 'Plaid Trousers', 800],
  ['shoes', 'sneakers', 'Sneakers', 250], ['shoes', 'saddle', 'Saddle Shoes', 500], ['shoes', 'gold', 'Gold Spikes', 2000],
  // 0.23: everything that isn't Grandpa's first outfit is bought: these used to be free
  ['hat', 'cap', 'Cap', 150], ['shirt', 'tee', 'Tee', 150], ['pants', 'shorts', 'Shorts', 200], ['pants', 'skirt', 'Skirt', 200],
  ['cloth', 1, 'Navy Dye', 100], ['cloth', 3, 'Red Dye', 120],
  ['cloth', 5, 'Sky Blue Dye', 150], ['cloth', 6, 'Pink Dye', 200], ['cloth', 7, 'Gold Dye', 300], ['cloth', 9, 'Slate Dye', 150], ['cloth', 10, 'Purple Dye', 250], ['cloth', 11, 'Orange Dye', 250],
];
APPAREL.forEach(([part, style, name, price]) => SHOP.push({ id: `wear_${part}_${style}`, cat: 'apparel', name, price, part, style,
  about: part === 'cloth' ? `A new colour for every piece of your golfer's clothing` : `Unlocks ${/hair|dye/i.test(name) ? '' : 'the '}${name.toLowerCase()} for your golfer` }));
/* 0.17: money is money. Coins are dollars now, priced like a high schooler's world: a used-but-good driver is
   a couple of hundred, a hat is twenty bucks, a song is a dollar or two. You start with $40 of allowance. */
const PRICE_USD = { drv_graphite: 180, drv_tour: 350, wd_ti: 220, ir_cavity: 400, ir_blades: 650, wg_spin: 110, pt_mallet: 140, pt_counter: 120,
  course_harbor: 90, course_pinecrest: 45, course_saltmarsh: 55, mulligan: 5,
  jam_lofi: 2, jam_bossa: 2, jam_neosoul: 3, jam_funk: 3, click_wood: 1, click_rim: 1, click_clave: 1, click_shaker: 1, click_cowbell: 2, click_thump: 2 };
SHOP.forEach(i => { if (PRICE_USD[i.id] != null) i.price = PRICE_USD[i.id]; else if (i.cat === 'apparel') i.price = Math.max(5, Math.round(i.price / 10 / 5) * 5); });
const money = n => '$' + Math.round(n).toLocaleString();
const SHOP_BY_ID = Object.fromEntries(SHOP.map(i => [i.id, i]));
const PUTTER_IDX = 13;
const SLOT_OF_CLUB = ci => ci === 0 ? 'driver' : ci <= 3 ? 'woods' : ci < 9 ? 'irons' : ci < 13 ? 'wedges' : 'putter';

/* ---------- the bag: you start with a driver, the irons, a sand wedge and a putter; the career hands
   you the rest (computer players always carry all fourteen) ---------- */
const STARTER_CLUBS = [0, 4, 5, 6, 7, 8, 11, 13];
const myBag = ci => profile.bag.includes(ci);
const inBag = ci => (typeof cpuTurn === 'function' && cpuTurn()) || myBag(ci);
function unlockClub(ci) {
  if (myBag(ci)) return;
  profile.bag.push(ci); profile.bag.sort((a, b) => a - b); writeSave();
  awardQueue.push({ title: `New club: ${CLUBS[ci].n}`, about: `${clubCarry(ci)} yards · in your bag now`, coins: 0, unlock: true });
}

/* ---------- player skills ----------
   Skill points come from playing: one for every round finished, more for getting through career events
   (more the further along). Each level costs one more point than the last. */
const SKILL_MAX = 5;
const SKILLS = [
  { id: 'power', name: 'Power', about: '+2% stock yardage with every club', per: 'per level' },
  { id: 'accuracy', name: 'Accuracy', about: 'The on-time beat circles are 10% bigger', per: 'per level' },
  { id: 'recovery', name: 'Recovery', about: 'Rough and sand cost 3% less distance', per: 'per level' },
  { id: 'touch', name: 'Touch', about: 'Putts drop at a 3% firmer pace', per: 'per level' },
  { id: 'shaping', name: 'Shaping', about: 'Draws and fades: 2.5° more curve to dial in, and 8% more forgiving timing', per: 'per level' },
];
const skillLv = id => (profile.skills && profile.skills[id]) || 0;
const skillCost = id => skillLv(id) + 1;
function addSP(n, why, title, level) { if (n <= 0) return; profile.sp += n; profile.spEarned += n; writeSave(); if (typeof refreshCoins === 'function') refreshCoins(); awardQueue.push({ title: title || `+${n} skill point${n > 1 ? 's' : ''}`, about: why, coins: 0, sp: n, level }); }
/* 0.19: experience. What you do on the course (fairways, greens, putts, saves, scores) earns XP; each level
   takes a little more than the last, and every new level brings one skill point. Skill points come only from levels. */
const XP_FOR = { fir: 10, gir: 15, putts: 8, onePutt: 14, scramble: 18, sand: 22 };
const SCORE_XP = d => d <= -3 ? 120 : d === -2 ? 70 : d === -1 ? 35 : d === 0 ? 14 : d === 1 ? 5 : 0;
const xpNeed = L => 100 + 60 * (L - 1);
function levelOf(xp) { let L = 1, x = Math.max(0, xp || 0); while (x >= xpNeed(L)) { x -= xpNeed(L); L++; } return { L, into: x, need: xpNeed(L) }; }
const playerLevel = () => levelOf(profile.xp).L;
function addXP(n) {
  if (!(n > 0)) return 0;
  const before = playerLevel(); profile.xp = (profile.xp || 0) + n; const after = playerLevel();
  if (after > before) addSP(after - before, `+${after - before} skill point${after - before > 1 ? 's' : ''} to spend in Skills`, `Level ${after}`, after);
  else writeSave();
  if (after > before) levelUnlocks();
  if (typeof refreshCoins === 'function') refreshCoins();
  return after - before;
}
function upgradeSkill(id) {
  if (skillLv(id) >= SKILL_MAX || profile.sp < skillCost(id)) return false;
  profile.sp -= skillCost(id); profile.skills[id] = skillLv(id) + 1; writeSave(); applyGear();
  return true;
}

/* ---------- accomplishments ---------- */
const AWARDS = [
  ['first_round', 'Opening Round', 'Finish your first round', 50],
  ['birdie', 'Birdie', 'One under par on a hole', 50],
  ['eagle', 'Eagle', 'Two under par on a hole', 200],
  ['albatross', 'Albatross', 'Three under par on a hole', 500],
  ['ace', 'Hole in One', 'Hole your tee shot', 750],
  ['even_round', 'Level Par', 'Finish a round at even par or better', 150],
  ['under_round', 'Red Numbers', 'Finish a round under par', 300],
  ['clean_round', 'Bogey Free', 'A round with no bogeys', 250],
  ['chip_in', 'Chip-In', 'Hole a chip from inside 40 yards', 150],
  ['hole_out', 'Hole Out', 'Hole a full shot from 40 yards or more', 300],
  ['fringe_putt', 'From the Fringe', 'Hole a putt from off the green', 100],
  ['long_putt', 'Downtown', 'Hole a putt from 30 feet or more', 120],
  ['sand_holed', 'Sandy', 'Hole it from a bunker', 300],
  ['drive_250', 'Big Stick', 'A 250-yard drive', 75],
  ['drive_300', 'Bomber', 'A 300-yard drive', 250],
  ['drive_green', 'Drive the Green', 'Reach a par 4 green with your tee shot', 300],
  ['tempo_1', 'Tempo Time', 'Every beat right on', 25],
  ['tempo_10', 'In the Groove', '10 Tempo Times', 100],
  ['tempo_3', 'Hot Hand', '3 Tempo Times in one round', 150],
  ['career_1', 'Made the Team', 'Make the JV team at tryouts', 100],
  ['varsity', 'Varsity', 'Make the varsity team', 300],
  ['career_win', 'Medalist', 'Win a career match or tournament outright', 300],
  ['match_win', 'Bragging Rights', 'Win a bet with Dakota', 150],
  ['state_champ', 'State Champion', 'Win the State Championship', 800],
  ['grad', 'Senior Night', 'Finish your high school career', 1000],
].map(([id, name, about]) => ({ id, name, about, coins: 0 }));      // 0.17: awards are for glory; money comes from career purses
const AWARD_BY_ID = Object.fromEntries(AWARDS.map(a => [a.id, a]));
// coins for a hole, by score against par
const holeCoins = () => 0;        // 0.17: no money per hole; it comes from career purses

// 0.26: a quick round pays a little at the end, by score: the pro shop's credit for playing well
const holePay = (strokes, par) => strokes === 1 ? 20 : strokes <= par - 2 ? 5 : strokes === par - 1 ? 2 : strokes === par ? 1 : 0;

// 0.23: Grandpa's first outfit: his old flat cap, a white polo, khaki trousers and classic shoes, in his colours
const STARTER_FIT = { hat: 'flat', hatCol: 4, shirt: 'polo', shirtCol: 0, pants: 'trousers', pantsCol: 8, shoes: 'classic', shoesCol: 2 };
const STARTER_WEAR = new Set(['wear_hat_flat', 'wear_cloth_0', 'wear_cloth_2', 'wear_cloth_4', 'wear_cloth_8']);
/* ---------- the profile in the save ---------- */
function freshProfile() {
  return { coins: 0, xp: 0, sp: 0, spEarned: 0, skills: {}, owned: [], equip: {}, look: null, created: false, awards: {}, records: {}, career: { stage: 0, results: {} },
    unlocks: {}, challenges: {}, bag: STARTER_CLUBS.slice(), mulligans: 0, rating: 1200, h2h: { games: 0, wins: 0, losses: 0, draws: 0, open: [] }, hotd: null, uid: '' };
}
(function checkProfile() {
  const p = Object.assign(freshProfile(), save.profile || {});
  p.coins = Number.isFinite(p.coins) && p.coins >= 0 ? Math.floor(p.coins) : 0;
  p.sp = Number.isFinite(p.sp) && p.sp >= 0 ? Math.floor(p.sp) : 0;
  p.spEarned = Number.isFinite(p.spEarned) ? p.spEarned : p.sp;
  p.xp = Number.isFinite(p.xp) && p.xp >= 0 ? Math.floor(p.xp) : 0;
  if (!p.skills || typeof p.skills !== 'object') p.skills = {};
  for (const k in p.skills) if (!Number.isInteger(p.skills[k]) || p.skills[k] < 0) delete p.skills[k]; else p.skills[k] = Math.min(SKILL_MAX, p.skills[k]);
  p.owned = Array.isArray(p.owned) ? p.owned.filter(id => SHOP_BY_ID[id]) : [];
  for (const k in p.equip) if (!SHOP_BY_ID[p.equip[k]] || !owns(p.equip[k], p)) delete p.equip[k];
  if (typeof p.awards !== 'object' || !p.awards) p.awards = {};
  if (typeof p.records !== 'object' || !p.records) p.records = {};
  if (!p.career || typeof p.career !== 'object') p.career = { stage: 0, results: {} };
  if (!p.unlocks || typeof p.unlocks !== 'object') p.unlocks = {};
  if (!p.challenges || typeof p.challenges !== 'object') p.challenges = {};
  p.bag = Array.isArray(p.bag) ? [...new Set(STARTER_CLUBS.concat(p.bag.filter(i => Number.isInteger(i) && i >= 0 && i <= 13)))].sort((a, b) => a - b) : STARTER_CLUBS.slice();
  p.mulligans = Number.isInteger(p.mulligans) && p.mulligans >= 0 ? p.mulligans : 0;
  p.rating = Number.isFinite(p.rating) ? Math.round(p.rating) : 1200;
  if (!p.h2h || typeof p.h2h !== 'object') p.h2h = { games: 0, wins: 0, losses: 0, draws: 0, open: [] };
  if (!Array.isArray(p.h2h.open)) p.h2h.open = [];
  if (!p.uid) p.uid = (crypto.randomUUID ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx'.replace(/x/g, () => (Math.random() * 16 | 0).toString(16)));
  p.career.stage = Number.isInteger(p.career.stage) ? p.career.stage : 0;
  p.career.results = p.career.results || {};
  // 0.9: Harbor Links grew from 3 holes to 18, so a best round from the short course no longer compares
  if (!(save.profile && save.profile.harbor18)) { delete p.records.round_harbor; save.best = null; }
  p.harbor18 = true;
  // 0.26: Pinecrest and Saltmarsh grew from 3 holes to 9: the old bests don't compare either
  if (!p.nines) { delete p.records.round_pinecrest; delete p.records.round_saltmarsh; p.nines = true; }
  p.tee = Number.isInteger(p.tee) ? Math.max(0, Math.min(3, p.tee)) : 0;        // the tees your scores have earned
  // 0.23: the career was rewritten (Grandpa, Shape It moved to the first lesson): it starts again from the top
  if (p.careerV !== 24) { p.career = { stage: 0, results: {} }; p.metCoach = false; p.careerV = 24; }      // 0.24: a fresh career, from Grandpa's introduction
  save.profile = p;
})();
const profile = save.profile;
function owns(id, p = profile) { const it = SHOP_BY_ID[id]; return !!it && !it.consumable && (it.price === 0 || it.std || STARTER_WEAR.has(id) || p.owned.includes(id)); }
// what's in a slot: an item id, or the standard one
function equippedItem(slot) { const id = profile.equip[slot]; return id && owns(id) ? SHOP_BY_ID[id] : null; }
// the jam or click sound in use, as its short name ('smooth', 'wood', ...)
function equipped(slot) { const it = equippedItem(slot); return it ? it.id.split('_')[1] : slot === 'jam' ? 'smooth' : slot === 'click' ? 'beep' : null; }
function addCoins(n) { profile.coins += n; writeSave(); if (typeof refreshCoins === 'function') refreshCoins(); }
function buy(id) {
  const it = SHOP_BY_ID[id];
  if (!it || owns(id) || !canAfford(it)) return false;
  if (it.consumable) {                               // mulligans: used up, bought again
    if (profile[it.consumable] >= it.max) return false;
    profile.coins -= it.price; profile[it.consumable]++; writeSave(); if (typeof refreshCoins === 'function') refreshCoins();
    return true;
  }
  profile.coins -= it.price; profile.sp -= it.sp || 0; profile.owned.push(id);
  if (it.slot) profile.equip[it.slot] = id;
  writeSave(); applyGear(); if (typeof refreshCoins === 'function') refreshCoins();
  return true;
}
const canAfford = it => profile.coins >= it.price && profile.sp >= (it.sp || 0);
function equip(id) { const it = SHOP_BY_ID[id]; if (!it || !it.slot || !owns(id)) return; profile.equip[it.slot] = id; writeSave(); applyGear(); }
const courseOpen = key => key === 'meadow' || owns('course_' + key);
const CLOTH_PARTS = ['hatCol', 'shirtCol', 'pantsCol', 'shoesCol'];
const wearId = (part, style) => `wear_${CLOTH_PARTS.includes(part) ? 'cloth' : part}_${style}`;
const wearOpen = (part, style) => !SHOP_BY_ID[wearId(part, style)] || owns(wearId(part, style));

/* ---------- shots you unlock ----------
   Full swings and chips are yours from the start. Shot shaping, the punch, the pitch and the flop are earned
   in Skill Challenges on the range (or the career's lessons); a lesson or challenge lends you the shot it
   teaches while you try it. */
const UNLOCKS = { shape: 'Shot shaping', punch: 'The punch', pitch: 'The pitch', flop: 'The flop', dist: 'Distance control', ballpos: 'Ball position', fwdriver: 'Driver off the fairway' };
const hasUnlock = k => !!profile.unlocks[k] || !!(typeof game !== 'undefined' && game.allow && game.allow[k]);
function unlockShot(k) {
  if (profile.unlocks[k]) return;
  profile.unlocks[k] = true; writeSave();
  awardQueue.push({ title: `Unlocked: ${UNLOCKS[k]}`, about: k === 'shape' ? 'Drag the beat arc to draw or fade' : k === 'ballpos' ? 'Ball forward to hit it higher, back to keep it low' : k === 'dist' ? 'Drag the landing spot to set the distance' : 'Now in the shot list', coins: 0, unlock: true });
}

// 0.25.1: until their mini-games are built, these shots come with your level, so none of them is out of reach
const UNLOCK_LEVEL = { shape: 2, ballpos: 4, dist: 6, flop: 8, fwdriver: 10 };
function levelUnlocks() { const L = playerLevel(); for (const k in UNLOCK_LEVEL) if (L >= UNLOCK_LEVEL[k]) unlockShot(k); }

/* ---------- gear effects ---------- */
// a club's lie result, tuned by the equipped club in that slot
// a club's stock yardage: Power and a longer Pro Shop club raise it; lies only ever take distance away
/* 0.17: you start as a young high schooler (driver ~205 yards) and fill out as the career goes on: a
   little each school year, up to ~90% of the club's full distance by senior year (plus the Power skill). */
function strength() { const C = profile && profile.career; return 0.805 + 0.045 * clamp((C && C.yrNow) || 0, 0, 3); }     // 0.18: a 225-yard driver to start
function clubCarry(ci) {
  const c = CLUBS[ci]; if (c.putter) return 0;
  const it = equippedItem(SLOT_OF_CLUB(ci)), fx = (it && it.fx) || {};
  return Math.round(c.carry * strength() * (1 + 0.02 * skillLv('power')) * (fx.dist || 1));
}
// 0.23: the yardage on the club is what a pure full swing carries today: the day's air and ground included
function stockYds(ci) { const w = typeof weather === 'object' && weather ? weather.carry : 1; return Math.round(clubCarry(ci) * w); }
function gearLie(m, ci, lie) {
  const it = equippedItem(SLOT_OF_CLUB(ci)), fx = (it && it.fx) || {};
  const o = Object.assign({}, m);
  if (ci < PUTTER_IDX) {                                  // the player's skills
    const rc = 0.03 * skillLv('recovery');
    if (rc && (lie === 'rough' || lie === 'bunker')) { o.lo = Math.min(1, o.lo + rc); o.hi = Math.min(1, o.hi + rc); }
  }
  if (fx.spray) o.spray *= fx.spray;
  o.lo = Math.min(1, o.lo); o.hi = Math.min(1, o.hi);       // a lie never adds distance: 100% is the most
  if (fx.rescue && (lie === 'rough' || lie === 'bunker')) { o.lo = Math.min(1, o.lo + fx.rescue); o.hi = Math.min(1, o.hi + fx.rescue); o.apex = Math.min(1, o.apex + fx.rescue); }
  return o;
}
const PUTT_BASE = {};
function applyGear() {
  if (typeof PUTT === 'undefined') return;
  if (!PUTT_BASE.cup) Object.assign(PUTT_BASE, { cup: PUTT.CUP_SPEED, ms: PUTT.FULL_MS });
  const fx = (equippedItem('putter') || {}).fx || {};
  PUTT.CUP_SPEED = PUTT_BASE.cup * (fx.cup || 1) * (1 + 0.03 * skillLv('touch'));
  ON_BEAT_MS = 20 * (1 + 0.1 * skillLv('accuracy'));
  PUTT.FULL_MS = PUTT_BASE.ms * (fx.meter || 1);
}

/* ---------- awards and records ---------- */
const awardQueue = [];
function award(id) {
  const a = AWARD_BY_ID[id];
  if (!a || profile.awards[id]) return;
  profile.awards[id] = new Date().toLocaleDateString('en-CA');
  profile.coins += a.coins; writeSave();
  awardQueue.push({ title: a.name, about: a.about, coins: a.coins });
  if (typeof refreshCoins === 'function') refreshCoins();
}
// a coin reward that isn't an award (a hole score, a finish in an event): shown the same way
function reward(title, about, coins) { if (coins <= 0) return; addCoins(coins); awardQueue.push({ title, about, coins }); }
function record(key, v, better = (a, b) => a > b) {
  const r = profile.records;
  if (r[key] == null || better(v, r[key])) { r[key] = v; writeSave(); return true; }
  return false;
}
// a shot came to rest: drives and holed shots
function noteShot(s, from, club, lieFrom, holed, pin, par) {
  if (par === 4 && lieFrom === 'tee' && (holed || s.restLie === 'green')) award('drive_green');
  const yds = Math.hypot(s.rest.x - from.x, s.rest.y - from.y);
  if (club === 0 && lieFrom === 'tee' && s.restLie !== 'water' && s.restLie !== 'ob') {
    record('drive', Math.round(yds));
    if (yds >= 250) award('drive_250');
    if (yds >= 300) award('drive_300');
  }
  if (!holed || !pin) return;
  const d = Math.hypot(pin.x - from.x, pin.y - from.y);
  record('holeout', Math.round(d));
  if (lieFrom === 'bunker') award('sand_holed');
  if (d >= 40) award('hole_out'); else if (lieFrom !== 'green') award('chip_in');
}
function notePutt(from, lieFrom, pin) {
  const ft = Math.round(Math.hypot(pin.x - from.x, pin.y - from.y) * 3);
  record('putt', ft);
  if (lieFrom !== 'green') award('fringe_putt');
  if (ft >= 30) award('long_putt');
}
function noteHole(strokes, diff) {
  if (strokes === 1) award('ace');
  if (diff <= -3) award('albatross'); else if (diff === -2) award('eagle'); else if (diff === -1) award('birdie');
  const c = holeCoins(strokes, diff) + holeStats(strokes, diff);
  addCoins(c);
  return c;
}
// the hole's stats from its shot log, kept for the all-time stats page, and a few coins for the good
// habits: a fairway hit, a green in regulation, a one-putt, a par saved after missing the green
const STAT_COINS = { fir: 0, gir: 0, onePutt: 0, scramble: 0, sand: 0 };
function holeStats(strokes, diff) {
  const L = game.shotLog || [], par = game.def.par, st = save.stats;
  game.holeChecks = null;
  if (!L.length || tut.on) return 0;
  let n = 0, gir = false, coins = 0, sandOpp = false;
  for (const e of L) {
    n += 1 + (e.pen || 0);
    if (!gir && !e.pen && (e.holed || e.toLie === 'green') && n <= par - 2) gir = true;
    if (!e.putt && e.lie === 'bunker' && e.yd < 60) sandOpp = true;
  }
  const fir = par > 3 && L[0].tee && !L[0].pen && L[0].toLie === 'fairway';
  const putts = L.filter(e => e.putt && e.lie === 'green').length;
  st.sHoles++; st.strokes += strokes; st.par += par; st.girHit += gir ? 1 : 0; st.putts += putts;
  if (par > 3) { st.firOpp++; if (fir) st.firHit++; }
  if (putts === 1) st.onePutts++; if (putts >= 3) st.threePutts++;
  if (!gir) { st.scrOpp++; if (diff <= 0) st.scrHit++; }
  if (sandOpp) { st.sandOpp++; if (diff <= 0) st.sandHit++; }
  st.pens += L.reduce((a, e) => a + (e.pen || 0), 0);
  if (diff <= -2) st.eagles++; else if (diff === -1) st.birdies++; else if (diff === 0) st.pars++; else if (diff === 1) st.bogeys++; else st.doubles++;
  writeSave();
  // 0.19: the end-of-hole checklist, each line worth XP
  const items = [];
  if (par > 3) items.push({ t: 'Fairway hit', ok: fir, xp: XP_FOR.fir });
  items.push({ t: 'Green in regulation', ok: gir, xp: XP_FOR.gir });
  const onePutt = putts === 1 && L[L.length - 1].putt;
  if (putts) items.push(onePutt ? { t: 'One putt', ok: true, xp: XP_FOR.onePutt } : { t: putts >= 3 ? `${putts} putts` : 'Two putts or fewer', ok: putts <= 2, xp: XP_FOR.putts });
  if (!gir) items.push({ t: sandOpp ? 'Sand save' : 'Up and down', ok: diff <= 0, xp: sandOpp ? XP_FOR.sand : XP_FOR.scramble });
  const sx = SCORE_XP(strokes === 1 ? -3 : diff);
  items.push({ t: `Score: ${holeScoreName(strokes, diff)}`, ok: sx > 0, xp: sx });
  game.holeChecks = { items, xp: items.reduce((a, i) => a + (i.ok ? i.xp : 0), 0) };
  game.statNote = '';
  return coins;
}
function noteRound(courseKey, total, toParV, scores, pars) {
  award('first_round');
  if (toParV <= 0) award('even_round');
  if (toParV < 0) award('under_round');
  if (scores.every((s, i) => s <= pars[i])) award('clean_round');
  const k = 'round_' + courseKey, prev = profile.records[k];
  return record(k, total, (a, b) => a < b) && prev != null;
}
function noteTempo(inRound) {
  award('tempo_1');
  if (save.stats.perfect >= 10) award('tempo_10');
  if (inRound >= 3) award('tempo_3');
}

const holeScoreName = (strokes, diff) => strokes === 1 ? 'Hole in one' : ({ '-3': 'Albatross', '-2': 'Eagle', '-1': 'Birdie', 0: 'Par', 1: 'Bogey', 2: 'Double bogey', 3: 'Triple bogey' })[diff] || `+${diff}`;
