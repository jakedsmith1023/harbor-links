'use strict';
// The game's version, and everything saved on this device: settings, best round, tutorial, stats and
// (schema 2) the player's profile: coins, gear, golfer, awards, records and career.
// It all lives in one save under one localStorage key, with a schema number so later versions can
// upgrade an old save instead of losing it.

const VERSION = '0.27.0', STAGE = 'alpha';         // bump with tools/release.sh, which also renames the file links
// 0.27: while the game is in testing every update starts everyone over, intro and all, so each new version is seen from
// the beginning: the save belongs to its version, and only the settings carry over from the one before
const SAVE_KEY = 'tempoTees.save.' + VERSION, SAVE_SCHEMA = 2;

// the actions you can put on any key, with their default keys (the game reads the defaults)
const KEY_ACTIONS = [
  ['swing', 'Swing · next shot', 'Enter'], ['left', 'Aim left', 'ArrowLeft'], ['right', 'Aim right', 'ArrowRight'],
  ['clubUp', 'Longer club', 'ArrowUp'], ['clubDown', 'Shorter club', 'ArrowDown'], ['shot', 'Shot type', 'q'],
  ['drawShape', 'Shape: more draw', 'z'], ['fadeShape', 'Shape: more fade', 'x'], ['ball', 'Ball position', 'b'],
  ['practice', 'Practice swing', 'p'], ['cancel', 'Cancel the swing', 'c'], ['view', "Golfer's view", 'v'], ['details', 'Shot details', 'i'], ['pause', 'Pause', 'Escape'],
];
const DEFAULT_KEYS = Object.fromEntries(KEY_ACTIONS.map(a => [a[0], a[2]]));
const DEFAULTS = { backBpm: 100, downBpm: 300, music: 0.5, sfx: 0.8, metronome: true, colorblind: false, gfx: 'auto', puttBeat: true, pace: 'full', vibrate: true };      // 0.26: the putting beat, the pace of play, phone vibration
const defaultSettings = () => Object.assign({}, DEFAULTS, { keys: Object.assign({}, DEFAULT_KEYS) });

// everything counted for the all-time stats page (only your own shots, never the tutorial's)
const STAT_KEYS = ['rounds', 'holes', 'swings', 'perfect', 'strokes', 'par', 'firHit', 'firOpp', 'girHit', 'putts', 'onePutts', 'threePutts',
  'scrOpp', 'scrHit', 'sandOpp', 'sandHit', 'eagles', 'birdies', 'pars', 'bogeys', 'doubles', 'pens', 'sHoles'];
const save = loadSave();
const settings = save.settings;

function readJSON(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
function loadSave() {
  let raw = readJSON(SAVE_KEY);
  if (!raw || typeof raw !== 'object') {            // a new version: take the settings from the newest save before it
    const ver = k => { const n = k.replace(/^.*save\.?/, '').split('.').map(Number); return n.length >= 3 && n.every(Number.isFinite) ? n[0] * 1e6 + n[1] * 1e3 + n[2] : (n[0] || 0) / 1e3; };      // (the old saves were numbered 13 to 17)
    let keys = []; try { keys = Object.keys(localStorage).filter(k => (k.startsWith('tempoTees.save') || k === 'harborLinks.save') && k !== SAVE_KEY).sort((a, b) => ver(b) - ver(a)); } catch (e) { /* storage off */ }
    for (const k of keys) { const o = readJSON(k); if (o && o.settings) { raw = { schema: SAVE_SCHEMA, settings: o.settings }; break; } }
  }
  if (!raw || typeof raw !== 'object') {
    // before 0.6 the settings and the best round were kept under two separate keys
    const old = readJSON('harborLinks.settings'), best = readJSON('harborLinks.bestRound');
    raw = old || best ? { schema: 0, settings: old || {}, best, tutorialDone: true } : {};
  }
  return upgrade(raw);
}
// bring any older (or damaged) save up to the current schema, keeping whatever is still valid
function upgrade(raw) {
  const s = defaultSettings(), rs = raw.settings || {};
  for (const k in DEFAULTS) if (typeof rs[k] === typeof DEFAULTS[k]) s[k] = rs[k];
  if (!['auto', 'high', 'low'].includes(s.gfx)) s.gfx = 'auto';
  if (!['full', 'quick'].includes(s.pace)) s.pace = 'full';
  if (rs.keys && typeof rs.keys === 'object') for (const a in DEFAULT_KEYS) if (typeof rs.keys[a] === 'string' && rs.keys[a]) s.keys[a] = rs.keys[a];
  const st = raw.stats || {}, num = v => (Number.isFinite(v) && v >= 0 ? v : 0);
  const best = raw.best && Number.isFinite(raw.best.strokes) ? raw.best : null;
  return {
    schema: SAVE_SCHEMA, settings: s, best, tutorialDone: !!raw.tutorialDone, iosTipDone: !!raw.iosTipDone,
    stats: Object.fromEntries(STAT_KEYS.map(k => [k, num(st[k])])),
    profile: raw.profile && typeof raw.profile === 'object' ? raw.profile : null,   // coins, gear, golfer, awards (profile.js checks it)
    firstVersion: raw.firstVersion || VERSION, lastVersion: VERSION,
  };
}
function writeSave() { save.lastVersion = VERSION; try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { /* storage off */ } }
const saveSettings = writeSave;
const loadBest = () => save.best;
function saveBest(r) { save.best = r; writeSave(); }
function bumpStat(k, n = 1) { save.stats[k] += n; writeSave(); }

// how to name a control on screen: the key it's bound to, or the touch gesture on phones and tablets
let touchMode = false;
const KEY_NAMES = { Enter: 'ENTER', Escape: 'ESC', ' ': 'SPACE', ArrowLeft: '←', ArrowRight: '→', ArrowUp: '↑', ArrowDown: '↓', Backspace: 'BACKSPACE', Tab: 'TAB', Shift: 'SHIFT' };
const keyName = k => KEY_NAMES[k] || k.toUpperCase();
const keyLbl = a => typeof PAD === 'object' && PAD.used && PAD_LBL[a] ? PAD_LBL[a] : keyName(settings.keys[a]);      // 0.26: a controller's own button names while you use one
const swingLbl = () => touchMode ? 'TAP' : keyLbl('swing');
