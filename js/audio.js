'use strict';
// Every sound is synthesized with Web Audio (no audio files), so the game runs straight from disk.
// Music is a small step sequencer: one chord per bar, with pad, bass, arpeggio, melody and drums.

const Sound = (() => {
  let ac = null, musicBus, sfxBus, noiseBuf, latency = 0;
  let want = null, song = null, step = 0, stepT = 0, duck = 1;
  const queue = [];               // metronome clicks: {t: performance.now() time to be heard, hi}
  const hz = m => 440 * 2 ** ((m - 69) / 12);

  const CH = { maj: [0, 4, 7], min: [0, 3, 7], maj7: [0, 4, 7, 11], min7: [0, 3, 7, 10], add9: [0, 4, 7, 14], sus2: [0, 2, 7] };
  // 16 steps per bar; 'x' plays on that step. Chord roots are MIDI notes.
  // Warm and slow: soft pads, plucked arpeggios, brushed drums. Each place has its own ambience:
  // a loon on the lake, birds on the course.
  const SONGS = {
    home: { bpm: 72, prog: [[50, 'maj7'], [47, 'min7'], [43, 'maj7'], [45, 'sus2']], amb: null,
      kick: 'x.........x.....', snare: '', hat: '....x.......x...', bass: 'x.......x.......',
      arp: [0, 1, 2, 3, 2, 1], arpEvery: 2, melody: { 0: 2, 6: 1, 8: 3, 12: 2 } },
    range: { bpm: 66, prog: [[48, 'maj7'], [45, 'min7'], [41, 'maj7'], [43, 'add9']], amb: 'lake',
      kick: 'x.........x.....', snare: '', hat: '....x.......x...', bass: 'x.........x.....',
      arp: [0, 2, 1, 3], arpEvery: 4 },
    course: { bpm: 84, prog: [[55, 'add9'], [52, 'min7'], [48, 'maj7'], [50, 'sus2']], amb: 'birds',
      kick: 'x.......x.......', snare: '', hat: '....x.......x...', bass: 'x.......x...x...',
      arp: [0, 1, 2, 1, 2, 1, 0, 2], arpEvery: 2, melody: { 0: 0, 4: 1, 8: 2, 10: 1 } },
  };

  function init() {
    if (ac) { if (ac.state !== 'running') ac.resume(); return; }
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return;
    ac = new C();
    const comp = ac.createDynamicsCompressor();
    comp.connect(ac.destination);
    musicBus = ac.createGain(); sfxBus = ac.createGain();
    musicBus.connect(comp); sfxBus.connect(comp);
    noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    latency = (ac.outputLatency || 0) + (ac.baseLatency || 0);
    volumes();
    if (want) start(want);
    setInterval(tick, 25);
  }
  function volumes() {
    if (!ac) return;
    musicBus.gain.setTargetAtTime(settings.music * 0.5 * duck, ac.currentTime, 0.15);
    sfxBus.gain.setTargetAtTime(settings.sfx, ac.currentTime, 0.02);
  }
  // music drops right down while you swing so the metronome is easy to hear
  function setDuck(on) { duck = on ? 0.2 : 1; volumes(); }

  function env(g, t, a, peak, d) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
  }
  function tone(bus, t, f, type, a, peak, d, cut) {
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t);
    let n = o;
    if (cut) { const fl = ac.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = cut; o.connect(fl); n = fl; }
    n.connect(g); g.connect(bus);
    env(g, t, a, peak, d);
    o.start(t); o.stop(t + a + d + 0.05);
  }
  function noise(bus, t, type, f, peak, d) {
    const s = ac.createBufferSource(), fl = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = noiseBuf; fl.type = type; fl.frequency.value = f;
    s.connect(fl).connect(g).connect(bus);
    env(g, t, 0.002, peak, d);
    s.start(t, Math.random() * 0.5); s.stop(t + d + 0.05);
  }
  function kick(t) {
    const o = ac.createOscillator(), g = ac.createGain();
    o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.13);
    o.connect(g).connect(musicBus);
    env(g, t, 0.004, 0.35, 0.2);
    o.start(t); o.stop(t + 0.3);
  }

  /* Tempo Time: on a perfect swing the music slides into two bars of a laid-back jam and then back.
     Each jam is a little band: a round, legato bass, an easy soft kit (a felt kick, a rim or brush on the
     backbeat, quiet hats), chords on keys or guitar, and a few lead notes. Jams are bought in the Pro Shop. */
  const M9 = [0, 3, 7, 10, 14], MA9 = [0, 4, 7, 11, 14], D9 = [0, 4, 7, 10, 14], M7 = [0, 3, 7, 10], MA7 = [0, 4, 7, 11];
  const JAMS = {
    smooth: { bpm: 84, swing: 0.22, prog: [[57, M9], [50, M9]], keys: 'rhodes', lead: 'flute',
      kick: 'x.........x.....', snare: '....r.......r...', hat: '..h...h...h...hh',
      bass: { 0: [0, 5.5], 6: [7, 1.8], 8: [10, 1.8], 10: [12, 3.5], 14: [7, 1.8] },
      comp: { 0: 6, 7: 2.5, 10: 3.5 }, lick: [{ 4: 76, 7: 79, 10: 81 }, { 2: 79, 6: 77, 9: 76, 12: 74 }] },
    lofi: { bpm: 74, swing: 0.28, prog: [[53, MA7], [52, M7]], keys: 'rhodes', lead: 'bell', crackle: true,
      kick: 'x......x..x.....', snare: '....b.......b...', hat: 'h.h.h.h.h.h.h.h.',
      bass: { 0: [0, 6], 7: [7, 2], 10: [12, 5] }, comp: { 0: 7, 8: 6 }, lick: [{ 0: 84, 3: 81, 6: 79 }, { 8: 76, 11: 79, 14: 76 }] },
    bossa: { bpm: 96, swing: 0, prog: [[50, M9], [55, D9]], keys: 'nylon', lead: 'flute',
      kick: 'x..x....x..x....', snare: 'r..r..r...r..r..', hat: 's.s.s.s.s.s.s.s.',
      bass: { 0: [0, 2.5], 3: [7, 1], 8: [0, 2.5], 11: [7, 1] }, comp: { 0: 1.5, 3: 1.5, 6: 1.5, 10: 1.5, 13: 1.5 },
      lick: [{ 0: 81, 4: 79, 6: 77, 8: 76 }, { 0: 74, 4: 76, 8: 77, 12: 79 }] },
    neosoul: { bpm: 78, swing: 0.32, prog: [[51, MA9], [50, M9]], keys: 'rhodes', lead: 'sax',
      kick: 'x.....x...x.....', snare: '....r.......r..r', hat: '..h.h..h..h.h..h',
      bass: { 0: [0, 3], 3: [12, 1], 6: [10, 2], 10: [7, 2], 13: [5, 2] }, comp: { 2: 3, 9: 5 },
      lick: [{ 3: 75, 5: 77, 7: 79, 10: 82 }, { 1: 81, 4: 79, 8: 77, 12: 74 }] },
    funk: { bpm: 96, swing: 0.12, prog: [[52, D9], [52, D9]], keys: 'clav', lead: 'sax',
      kick: 'x.....x...x..x..', snare: '....b.......b...', hat: 'hhhhhhhhhhhhhhhh',
      bass: { 0: [0, 1.5], 3: [12, 0.8], 6: [10, 1], 7: [12, 0.8], 10: [7, 1.5], 13: [5, 1], 14: [7, 1] }, comp: { 2: 0.8, 5: 0.8, 9: 0.8, 11: 0.8, 14: 0.8 },
      lick: [{ 8: 79, 10: 81, 12: 83 }, { 0: 86, 3: 83, 6: 81, 9: 79 }] },
  };
  function rhodes(t, f, peak, d) {             // bell-ish tine over a warm body
    tone(musicBus, t, f, 'sine', 0.008, peak, d);
    tone(musicBus, t, f * 2, 'sine', 0.003, peak * 0.2, d * 0.35);
    tone(musicBus, t, f * 3.01, 'sine', 0.001, peak * 0.05, 0.1);
  }
  function nylon(t, f, peak, d) { tone(musicBus, t, f, 'triangle', 0.003, peak * 1.2, d * 0.7, 1800); tone(musicBus, t, f * 2, 'sine', 0.002, peak * 0.3, d * 0.3); }
  function clav(t, f, peak, d) { tone(musicBus, t, f, 'square', 0.002, peak * 0.5, Math.min(d, 0.22), 1400); }
  // a round, legato bass: eases in from a hair flat, holds, then lets go gently
  function softBass(t, f, d) {
    const o = ac.createOscillator(), o2 = ac.createOscillator(), fl = ac.createBiquadFilter(), g = ac.createGain();
    o.type = 'sine'; o2.type = 'triangle';
    [o, o2].forEach((x, k) => { x.frequency.setValueAtTime(f * (k ? 2 : 1) * 0.975, t); x.frequency.exponentialRampToValueAtTime(f * (k ? 2 : 1), t + 0.07); });
    fl.type = 'lowpass'; fl.frequency.value = 420;
    const g2 = ac.createGain(); g2.gain.value = 0.18;
    o.connect(g); o2.connect(g2).connect(fl).connect(g); g.connect(musicBus);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.4, t + 0.035); g.gain.setTargetAtTime(0.27, t + 0.05, d * 0.5);
    g.gain.setTargetAtTime(0.0001, t + d, 0.07);
    o.start(t); o2.start(t); o.stop(t + d + 0.5); o2.stop(t + d + 0.5);
  }
  function softKick(t) {
    const o = ac.createOscillator(), g = ac.createGain(), fl = ac.createBiquadFilter();
    o.frequency.setValueAtTime(95, t); o.frequency.exponentialRampToValueAtTime(44, t + 0.16);
    fl.type = 'lowpass'; fl.frequency.value = 260;
    o.connect(fl).connect(g).connect(musicBus); env(g, t, 0.006, 0.3, 0.3); o.start(t); o.stop(t + 0.4);
  }
  const rim = t => { noise(musicBus, t, 'bandpass', 1900, 0.09, 0.03); tone(musicBus, t, 820, 'sine', 0.001, 0.05, 0.03); };
  const brush = t => { noise(musicBus, t, 'bandpass', 2400, 0.06, 0.2); noise(musicBus, t + 0.01, 'highpass', 5000, 0.02, 0.25); };
  const hat = (t, v = 1) => noise(musicBus, t, 'highpass', 8000, 0.016 * v, 0.03);
  const shaker = t => noise(musicBus, t, 'bandpass', 6500, 0.02, 0.05);
  function lead(kind, t, f, d) {
    if (kind === 'sax') return sax(t, f, d);
    if (kind === 'bell') { tone(musicBus, t, f, 'sine', 0.002, 0.05, d * 1.5); tone(musicBus, t, f * 4, 'sine', 0.001, 0.008, 0.3); return; }
    const o = ac.createOscillator(), g = ac.createGain(), lfo = ac.createOscillator(), lg = ac.createGain();     // a breathy flute
    o.type = 'sine'; o.frequency.value = f; lfo.frequency.value = 4.8; lg.gain.value = f * 0.006; lfo.connect(lg).connect(o.frequency);
    o.connect(g).connect(musicBus);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.055, t + 0.06); g.gain.setTargetAtTime(0.0001, t + d, 0.1);
    o.start(t); lfo.start(t); o.stop(t + d + 0.6); lfo.stop(t + d + 0.6);
    noise(musicBus, t, 'bandpass', 3000, 0.012, 0.1);
  }
  function sax(t, f, d) {                      // a soft reedy saw with slow vibrato and some breath
    const o = ac.createOscillator(), fl = ac.createBiquadFilter(), g = ac.createGain(), lfo = ac.createOscillator(), lg = ac.createGain();
    o.type = 'sawtooth'; o.frequency.setValueAtTime(f * 0.985, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.08);
    lfo.frequency.value = 5.2; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(f * 0.012, t + d * 0.7);
    lfo.connect(lg).connect(o.frequency);
    fl.type = 'lowpass'; fl.frequency.setValueAtTime(800, t); fl.frequency.linearRampToValueAtTime(1500, t + 0.12); fl.Q.value = 1.5;
    o.connect(fl).connect(g).connect(musicBus);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.05, t + 0.07); g.gain.setTargetAtTime(0.0001, t + d, 0.08);
    o.start(t); lfo.start(t); o.stop(t + d + 0.5); lfo.stop(t + d + 0.5);
  }
  function jamStep(J, i, t) {
    const st = i % 16, bar = Math.floor(i / 16), spb = 60 / J.bpm / 4;
    const tt = t + (st % 2 ? spb * J.swing : 0);
    const [root, ch] = J.prog[bar % J.prog.length];
    if (J.kick[st] === 'x') softKick(tt);
    const b = J.snare[st]; if (b === 'r') rim(tt); else if (b === 'b') brush(tt);
    const h = J.hat[st]; if (h === 'h') hat(tt, st % 4 === 2 ? 1.3 : 0.8); else if (h === 's') shaker(tt);
    if (J.crackle && Math.random() < 0.5) noise(musicBus, tt + Math.random() * spb, 'highpass', 3000 + Math.random() * 3000, 0.012, 0.006);
    const c = J.comp[st];
    if (c) ch.forEach((n, k) => { const f = hz(root + 12 + n), at = tt + k * (J.keys === 'nylon' ? 0.02 : 0.012), d = spb * c;
      if (J.keys === 'nylon') nylon(at, f, 0.03, d); else if (J.keys === 'clav') clav(at, f, 0.03, d); else rhodes(at, f, st === 0 ? 0.04 : 0.028, d); });
    const bn = J.bass[st]; if (bn) softBass(tt, hz(root - 24 + bn[0]), spb * bn[1]);
    const m = J.lick[bar % J.lick.length][st]; if (m) lead(J.lead, tt, hz(m), spb * 2.2);
  }
  function groove(id) {
    if (!ac) return;
    const J = JAMS[id || (typeof equipped === 'function' && equipped('jam')) || 'smooth'] || JAMS.smooth;
    const back = want, name = song && song.name === 'tempo' ? song.back : back;
    song = Object.assign({ name: 'tempo', custom: (i, t) => jamStep(J, i, t), back: name, bars: 2 }, J);
    step = 0; stepT = ac.currentTime + 0.02;
  }
  /* metronome click sounds: picked in the Pro Shop */
  function click(kind, t, hi) {
    const v = hi ? 1.15 : 1;
    switch (kind) {
      case 'wood': tone(sfxBus, t, hi ? 1250 : 950, 'sine', 0.001, 0.4 * v, 0.06); noise(sfxBus, t, 'bandpass', hi ? 2200 : 1700, 0.25, 0.02); break;
      case 'rim': noise(sfxBus, t, 'bandpass', 1900, 0.5 * v, 0.035); tone(sfxBus, t, 830, 'triangle', 0.001, 0.18, 0.04); break;
      case 'cowbell': tone(sfxBus, t, hi ? 800 : 560, 'square', 0.001, 0.08 * v, 0.18, 2500); tone(sfxBus, t, (hi ? 800 : 560) * 1.5, 'square', 0.001, 0.06 * v, 0.14, 2500); break;
      case 'shaker': noise(sfxBus, t, 'bandpass', 6200, 0.4 * v, 0.07); break;
      case 'clave': tone(sfxBus, t, hi ? 2500 : 2100, 'sine', 0.0005, 0.35 * v, 0.07); break;
      case 'thump': { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(hi ? 150 : 120, t); o.frequency.exponentialRampToValueAtTime(50, t + 0.1);
        o.connect(g).connect(sfxBus); env(g, t, 0.003, 0.7 * v, 0.14); o.start(t); o.stop(t + 0.2); tone(sfxBus, t, 1200, 'sine', 0.001, 0.05, 0.02); break; }
      default: tone(sfxBus, t, hi ? 1600 : 1000, 'square', 0.002, 0.13, 0.05);
    }
  }

  function playStep(i, t) {
    if (song.custom) return song.custom(i, t);
    const s = song, st = i % 16, bar = Math.floor(i / 16), spb = 60 / s.bpm / 4;
    const [root, type] = s.prog[bar % s.prog.length], tones = CH[type];
    if (s.kick[st] === 'x') kick(t);
    if (s.snare && s.snare[st] === 'x') noise(musicBus, t, 'bandpass', 1800, 0.16, 0.12);
    if (s.hat[st] === 'x') noise(musicBus, t, 'bandpass', 5000, 0.035, 0.09);      // a brush, not a hat
    if (st === 0) tones.forEach(n => { tone(musicBus, t, hz(root + 12 + n), 'triangle', 0.8, 0.03, spb * 15, 1100); tone(musicBus, t, hz(root + 12 + n) * 1.004, 'sawtooth', 0.9, 0.008, spb * 14, 600); });
    if (s.bass[st] === 'x') tone(musicBus, t, hz(root - 12), 'sine', 0.02, 0.3, spb * 6);
    if (st % s.arpEvery === 0) {
      const k = s.arp[(st / s.arpEvery) % s.arp.length] % tones.length;
      tone(musicBus, t, hz(root + 24 + tones[k]), 'triangle', 0.003, 0.07, spb * 2.5, 2400);
      tone(musicBus, t, hz(root + 36 + tones[k]), 'sine', 0.002, 0.015, spb * 1.5);
    }
    if (s.melody && bar % 2 === 0 && s.melody[st] !== undefined)
      tone(musicBus, t, hz(root + 36 + tones[s.melody[st] % tones.length]), 'sine', 0.03, 0.07, spb * 5);
  }
  function start(name) {
    if (song && song.name === name) return;
    song = Object.assign({ name }, SONGS[name]);
    step = 0; stepT = ac.currentTime + 0.15;
  }
  function play(name) { want = name; if (ac) start(name); }

  function tick() {
    const now = performance.now();
    while (queue.length && queue[0].t < now + 100) {
      const b = queue.shift();
      if (!metroOn || b.t < now - 5) continue;
      click(typeof equipped === 'function' ? equipped('click') : 'beep', ac.currentTime + Math.max(0, (b.t - now) / 1000 - latency), b.hi);
    }
    if (!song) return;
    ambience();
    if (stepT < ac.currentTime - 0.1) stepT = ac.currentTime + 0.05;   // tab was asleep: don't play the backlog
    while (song && stepT < ac.currentTime + 0.25) {
      if (song.custom && step >= song.bars * 16) { const b = song.back; song = null; if (b) start(b); continue; }   // groove over: back to the music
      playStep(step, stepT); step++; stepT += 60 / song.bpm / 4;
    }
  }
  function ambience() {
    const t = ac.currentTime + 0.05, a = song.amb;
    if (a === 'fire') {
      if (Math.random() < 0.35) noise(musicBus, t + Math.random() * 0.02, 'highpass', 1500 + Math.random() * 4000, 0.02 + Math.random() * 0.07, 0.008 + Math.random() * 0.03);
      if (Math.random() < 0.02) noise(musicBus, t, 'lowpass', 400, 0.06, 0.4);
    }
    if (a === 'lake' && Math.random() < 1 / 1100) {            // a loon, far across the water
      const o = ac.createOscillator(), g = ac.createGain();
      o.type = 'sine'; o.frequency.setValueAtTime(620, t); o.frequency.linearRampToValueAtTime(930, t + 0.5); o.frequency.setValueAtTime(930, t + 1.3); o.frequency.linearRampToValueAtTime(780, t + 1.9);
      o.connect(g).connect(musicBus); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.05, t + 0.3); g.gain.linearRampToValueAtTime(0.04, t + 1.6); g.gain.linearRampToValueAtTime(0.0001, t + 2.2);
      o.start(t); o.stop(t + 2.3);
    }
    if (a === 'birds' && Math.random() < 1 / 500) {
      const base = 2400 + Math.random() * 1500;
      for (let i = 0; i < 2 + (Math.random() * 3 | 0); i++) {
        const o = ac.createOscillator(), g = ac.createGain(), tt = t + i * 0.13;
        o.frequency.setValueAtTime(base, tt); o.frequency.exponentialRampToValueAtTime(base * 1.4, tt + 0.07);
        o.connect(g).connect(musicBus); env(g, tt, 0.01, 0.03, 0.07); o.start(tt); o.stop(tt + 0.1);
      }
    }
  }
  function queueClicks(start, every, n) {
    queue.length = 0;
    for (let k = 1; k <= n; k++) queue.push({ t: start + k * every, hi: k === n });
  }

  const fx = f => (...args) => { if (ac) f(ac.currentTime, ...args); };
  return {
    init, play, volumes, setDuck, queueClicks, groove,
    // the Pro Shop's listen buttons
    previewJam: id => { init(); if (ac) groove(id); },
    previewClick: id => { init(); if (ac) for (let k = 0; k < 4; k++) click(id, ac.currentTime + 0.05 + k * 0.33, k === 3); },
    playing: () => song && song.name,           // which music is on (for checks)
    clearClicks: () => { queue.length = 0; },
    beep: fx(t => tone(sfxBus, t, 880, 'sine', 0.005, 0.4, 0.22)),
    whoosh: fx(t => {
      const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
      s.buffer = noiseBuf; f.type = 'bandpass'; f.Q.value = 2;
      f.frequency.setValueAtTime(400, t); f.frequency.exponentialRampToValueAtTime(2500, t + 0.2);
      s.connect(f).connect(g).connect(sfxBus); env(g, t, 0.05, 0.22, 0.18); s.start(t); s.stop(t + 0.3);
    }),
    strike: fx((t, pure) => {
      if (pure) { noise(sfxBus, t, 'highpass', 2500, 0.7, 0.05); tone(sfxBus, t, 220, 'sine', 0.002, 0.7, 0.1); tone(sfxBus, t, 1800, 'triangle', 0.001, 0.15, 0.08); }
      else { noise(sfxBus, t, 'lowpass', 450, 0.8, 0.2); tone(sfxBus, t, 85, 'sine', 0.002, 0.7, 0.22); }
    }),
    sparkle: fx(t => [84, 88, 91, 96, 100].forEach((m, i) => tone(sfxBus, t + i * 0.06, hz(m), 'sine', 0.005, 0.2, 0.4))),
    fanfare: fx(t => {
      [72, 76, 79, 84].forEach((m, i) => tone(sfxBus, t + i * 0.11, hz(m), 'triangle', 0.01, 0.3, 0.3));
      [72, 76, 79, 84].forEach(m => tone(sfxBus, t + 0.48, hz(m), 'sawtooth', 0.02, 0.06, 1.0, 2400));
    }),
    slam: fx(t => { tone(sfxBus, t, 60, 'sawtooth', 0.005, 0.6, 0.5, 400); noise(sfxBus, t, 'lowpass', 300, 0.9, 0.35); tone(sfxBus, t + 0.05, 45, 'square', 0.005, 0.3, 0.4, 200); }),
    splash: fx(t => { noise(sfxBus, t, 'lowpass', 1500, 0.6, 0.6); noise(sfxBus, t + 0.05, 'highpass', 3500, 0.25, 0.35); }),
    // the ball in the hole: it tips over the lip, drops four inches onto the plastic cup with a hollow
    // clunk, then rattles a few times, quicker and quieter, and settles
    cup: fx(t => {
      const rim = ac.createBufferSource(), rf = ac.createBiquadFilter(), rg = ac.createGain();
      rim.buffer = noiseBuf; rf.type = 'lowpass'; rf.frequency.value = 700; rim.connect(rf).connect(rg).connect(sfxBus);
      rg.gain.setValueAtTime(0, t); rg.gain.linearRampToValueAtTime(0.12, t + 0.05); rg.gain.linearRampToValueAtTime(0, t + 0.11);
      rim.start(t, Math.random() * 0.5); rim.stop(t + 0.14);
      const hit = (at, amp) => {
        const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
        s.buffer = noiseBuf; f.type = 'bandpass'; f.frequency.value = 1700 + Math.random() * 300; f.Q.value = 5;
        s.connect(f).connect(g).connect(sfxBus); env(g, at, 0.001, 0.9 * amp, 0.04); s.start(at, Math.random() * 0.5); s.stop(at + 0.08);
        const s2 = ac.createBufferSource(), f2 = ac.createBiquadFilter(), g2 = ac.createGain();
        s2.buffer = noiseBuf; f2.type = 'bandpass'; f2.frequency.value = 4300; f2.Q.value = 7;
        s2.connect(f2).connect(g2).connect(sfxBus); env(g2, at, 0.001, 0.4 * amp, 0.02); s2.start(at, Math.random() * 0.5); s2.stop(at + 0.05);
        const o = ac.createOscillator(), og = ac.createGain();       // the cup's hollow ring, dropping in pitch
        o.type = 'sine'; o.frequency.setValueAtTime(640, at); o.frequency.exponentialRampToValueAtTime(470, at + 0.07);
        o.connect(og).connect(sfxBus); env(og, at, 0.001, 0.32 * amp, 0.09); o.start(at); o.stop(at + 0.14);
        tone(sfxBus, at, 165, 'sine', 0.001, 0.45 * amp, 0.07);     // the thud through the ground
      };
      [[0.1, 1], [0.19, 0.42], [0.255, 0.22], [0.3, 0.12], [0.332, 0.06]].forEach(([dt, amp]) => hit(t + dt, amp));
    }),
    putt: fx(t => { tone(sfxBus, t, 650, 'sine', 0.001, 0.4, 0.06); noise(sfxBus, t, 'highpass', 3000, 0.2, 0.03); }),
    ui: fx(t => tone(sfxBus, t, 660, 'sine', 0.003, 0.2, 0.08)),
    tock: fx((t, v) => { tone(sfxBus, t, 900, 'sine', 0.001, 0.4 * v, 0.05); noise(sfxBus, t, 'highpass', 2500, 0.3 * v, 0.03); }),
    rattle: fx(t => {
      for (let i = 0; i < 7; i++) { const tt = t + i * 0.06 + Math.random() * 0.02; tone(sfxBus, tt, 1100 + Math.random() * 500, 'sine', 0.001, 0.25 * (1 - i / 8), 0.04); noise(sfxBus, tt, 'bandpass', 3000, 0.12, 0.02); }
      tone(sfxBus, t + 0.45, 330, 'triangle', 0.01, 0.2, 0.25); tone(sfxBus, t + 0.65, 262, 'triangle', 0.01, 0.2, 0.4);
    }),
    aw: fx(t => { tone(sfxBus, t, 392, 'triangle', 0.01, 0.25, 0.25); tone(sfxBus, t + 0.25, 330, 'triangle', 0.01, 0.25, 0.45); }),
  };
})();
