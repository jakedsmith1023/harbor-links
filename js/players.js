'use strict';
// Computer opponents. On their turn they read the hole like a player: pick a club and a target (the pin,
// or a spot on the fairway that sets up the next shot, away from water, trees and sand), then swing with
// the same meter and taps you do, missing the beat by an amount that depends on their skill (0 to 1).
// You can watch each shot, or Skip to take their shot at once.

const cpuSkill = () => (activeP().cpu && activeP().cpu.skill) || 0.5;
const LIE_COST = { water: 400, ob: 400, bunker: 14, rough: 6, fringe: 0, green: 0, fairway: 0, tee: 0, cup: -50 };

// a well-struck shot with club ci toward dir at a given power: where it comes to rest
function cpuSim(ci, shotIdx, dir, power) {
  const m = lieMod(game.lie, ci), mid = (m.lo + m.hi) / 2, st = SHOTS[shotIdx];
  const s = makeShot(ci, { power, swing: 0 }, [...Array(st.beats)].map(() => ({ off: 0 })), Object.assign({}, m, { lo: mid, hi: mid }), game.ball, dir, st);
  simulate(s, worldFns());
  return s;
}
function cpuPlanShot() {
  const d = game.def, pin = d.pin, o = game.ball, toPin = distToPin();
  const targets = [pin].concat((d.ownFair || d.fair || []).filter((f, i) => i % 3 === 0).map(f => ({ x: f.x, y: f.y })));
  const first = autoClub(), shotIdx = game.shotIdx;
  let best = null;
  for (const ci of [first, first + 1, first + 2]) {
    if (ci >= PUTTER || (ci === 0 && noDriver()) || !shotOk(shotIdx, ci)) continue;
    const m = lieMod(game.lie, ci), reach = clubCarry(ci) * (m.lo + m.hi) / 2 * SHOTS[shotIdx].carry;
    for (const t of targets) {
      const dist = Math.hypot(t.x - o.x, t.y - o.y);
      if (dist < 5 || dist > reach * 1.15 || (t !== pin && Math.hypot(t.x - pin.x, t.y - pin.y) > toPin - 10)) continue;
      const dir = Math.atan2(t.x - o.x, t.y - o.y);
      // dial the power in so it comes to rest at the target, roll and all
      let power = clamp(dist / reach, 0.25, 1), s = cpuSim(ci, shotIdx, dir, power);
      for (let k = 0; k < 2; k++) {
        const got = Math.hypot(s.rest.x - o.x, s.rest.y - o.y);
        if (got < 1) break;
        power = clamp(power * dist / got, 0.2, 1); s = cpuSim(ci, shotIdx, dir, power);
      }
      const score = Math.hypot(s.rest.x - pin.x, s.rest.y - pin.y) + (s.holed ? -50 : LIE_COST[s.restLie] || 0) + (s.tree ? 45 : 0);
      if (!best || score < best.score) best = { ci, shotIdx, dir, power, score };
    }
  }
  return best || { ci: first, shotIdx, dir: game.heading, power: 1 };
}
// their swing: the planned shot, with human error
function cpuShotInputs(plan) {
  const k = cpuSkill(), N = SHOTS[plan.shotIdx].beats, d = sw.T.down || 200, sig = lerp(34, 8, k);
  const taps = [...Array(N)].map(() => ({ off: clamp(gauss() * sig, -d, d), missed: false }));
  if (Math.random() < (1 - k) * 0.05) taps[N - 1] = { off: d, missed: true };
  const at = { power: clamp(plan.power * (1 + gauss() * lerp(0.06, 0.015, k)), 0.15, 1.08), swing: clamp(gauss() * lerp(0.25, 0.05, k), -1, 1), overswung: false };
  const aim = clamp(angDiff(game.heading, plan.dir) + gauss() * lerp(2.2, 0.6, k) * Math.PI / 180, -AIM_MAX, AIM_MAX);
  return { taps, at, aim, N };
}
// 0.26: you see them take it: the club goes back and comes through, then the ball's away
const CPU_SWING_MS = 1300, CPU_PUTT_MS = 1000;
function cpuSwing(now) {
  const plan = cpuPlanShot();
  setClub(plan.ci, true); setShot(plan.shotIdx, true);
  const inp = cpuShotInputs(plan);
  sw.aim = inp.aim; sw.N = inp.N; sw.taps = inp.taps; sw.at = inp.at; sw.perfectAt = 0;
  game.cpuSw = { t0: now, inp };
}
function cpuSwingGo(now) { game.cpuSw = null; Sound.whoosh(); launch(now); }

/* putting: try a fan of lines around the hole, find the pace that runs each one just past the cup, and
   take the best; then miss it a little, by skill */
function cpuPuttPlan() {
  const pin = game.def.pin, base = Math.atan2(pin.x - pt.pos.x, pin.y - pt.pos.y), far = Math.hypot(pin.x - pt.pos.x, pin.y - pt.pos.y);
  const k = puttLieK();
  let best = null;
  for (let a = -10; a <= 10; a += 1.25) {
    const dir = base + a * Math.PI / 180;
    let lo = 0.01, hi = 1, pick = null;
    for (let it = 0; it < 7; it++) {
      const p = (lo + hi) / 2, r = puttTry(dir, puttV0(p, k));
      if (r.r === 'holed') { pick = { p, r }; break; }
      const along = (r.end.x - pt.pos.x) * Math.sin(dir) + (r.end.y - pt.pos.y) * Math.cos(dir);
      if (along < far + 0.35) lo = p; else hi = p;
      pick = { p, r };
    }
    const miss = pick.r.r === 'holed' ? -1 : Math.hypot(pick.r.end.x - pin.x, pick.r.end.y - pin.y);
    if (!best || miss < best.miss) best = { dir, p: pick.p, miss };
    if (miss < 0 && Math.abs(a) < 3) break;
  }
  const sk = cpuSkill(), ft = far * 3;
  // 0.19: how real golfers miss. Tap-ins go in: a firm rap at the back of the cup. Past that, a weaker player
  // under-reads the break (starts it too close to straight at the hole, so it misses on the low side) and leaves
  // long putts short, with the odd one charged past; a good player reads it and gets the pace right
  if (ft < 3) return { dir: best.dir + gauss() * 0.15 * Math.PI / 180, p: clamp(best.p * 1.06, 0.01, 1), v0: puttV0(clamp(best.p * 1.06, 0.01, 1), k) };
  const len = Math.min(1, ft / 30), read = clamp(lerp(0.5, 0.95, sk) + gauss() * 0.15, 0.2, 1.1);
  const dir = base + angDiff(base, best.dir) * read + gauss() * lerp(1.3, 0.45, sk) * (0.25 + len) * Math.PI / 180;
  const short = lerp(0.07, 0.015, sk) * len, spread = lerp(0.11, 0.04, sk) * (0.3 + 0.7 * len);
  const p = clamp(best.p * (1 - short + gauss() * spread), 0.01, 1);
  return { dir, p, v0: puttV0(p, k) };
}
function cpuPutt(now) {
  const plan = cpuPuttPlan();
  pt.aim = angDiff(pt.heading, plan.dir); pt.tap = null;
  pt.cpu = { t0: now, dir: plan.dir, v0: plan.v0, p: plan.p }; pt.state = 'cpu';
}
function cpuPuttGo() { const c = pt.cpu; puttStrike(c.dir, c.v0, c.p); }

// on their turn: a moment to line it up, then swing; between shots, walk on after a beat
function cpuThink(now) {
  if (game.waiting || overlay) return;
  if (game.cpuSw) { if (now - game.cpuSw.t0 >= CPU_SWING_MS) cpuSwingGo(now); return; }
  const putt = game.view === 'putt';
  const ready = game.awaitNext || (putt ? pt.state === 'aim' : canSetUp() && sw.state === 'aim');
  if (!ready) { game.cpuAt = 0; return; }
  if (!game.cpuAt) { game.cpuAt = now + (game.awaitNext ? 1200 : 1000) * (quick() ? 0.45 : 1); return; }
  if (now < game.cpuAt) return;
  game.cpuAt = 0;
  if (game.awaitNext) nextShot(now);
  else if (putt) cpuPutt(now);
  else cpuSwing(now);
}
