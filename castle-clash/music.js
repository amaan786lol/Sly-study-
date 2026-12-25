// The game's own music, played live from the notes below: no sound files, nothing borrowed.
// Lute, flute, a low drone and a hand drum. One calm tune for the title screen, one quick tune for matches.
{
const NOTE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const hz = n => 440 * 2 ** ((NOTE[n[0]] + (n[1] === 'b' ? -1 : 0) + 12 * (+n.at(-1) + 1) - 69) / 12);
// "D5:2" is a note and its length in steps; "-" is a rest. Every bar adds up to `bar` steps.
const line = s => { let at = 0; return s.replace(/\|/g, ' ').trim().split(/\s+/).map(w => { const [n, l = 1] = w.split(':'), e = { at, n, l: +l }; at += +l; return e; }).filter(e => e.n !== '-'); };
const CH = { Dm: ['D3', 'A3', 'D4', 'F4'], C: ['C3', 'G3', 'C4', 'E4'], G: ['G2', 'D3', 'B3', 'D4'], F: ['F2', 'C3', 'A3', 'C4'], Am: ['A2', 'E3', 'A3', 'C4'], Bb: ['Bb2', 'F3', 'Bb3', 'D4'] };
const plucked = (chords, pattern, bar) => chords.split(' ').flatMap((c, i) => pattern.map(([at, k, v]) => ({ at: i * bar + at, n: CH[c][k], l: 3, v })));
const TUNES = {
  menu: (() => { const bar = 6, ch = 'Dm C Dm Am Dm C G Dm F C G Dm Bb C Am Dm'; // gentle three-time
    return { step: 0.27, bar, bars: 16, lute: plucked(ch, [[0, 0, 1], [1, 1, 0.55], [2, 2, 0.65], [3, 3, 0.75], [4, 2, 0.6], [5, 1, 0.5]], bar), drone: ch.split(' '),
      flute: line(`D5:3 E5:1 F5:2 | E5:2 D5:1 C5:3 | D5:2 A4:2 D5:2 | C5:3 -:3 | D5:3 E5:1 F5:2 | G5:2 E5:1 C5:3 | D5:2 B4:2 G4:2 | D5:4 -:2 |
        A5:3 G5:1 F5:2 | G5:2 E5:1 C5:3 | D5:2 E5:1 D5:1 B4:2 | A4:4 -:2 | F5:3 E5:1 D5:2 | E5:2 D5:1 C5:3 | A4:2 C5:2 E5:2 | D5:5 -:1`), drum: [[0, 0.25]] }; })(),
  match: (() => { const bar = 8, ch = 'Dm Dm C Dm Dm G C Dm F C Dm Am Bb C Dm Dm'; // a march
    return { step: 0.205, bar, bars: 16, lute: plucked(ch, [[0, 0, 1], [1, 2, 0.5], [2, 3, 0.7], [3, 2, 0.5], [4, 1, 0.9], [5, 2, 0.5], [6, 3, 0.7], [7, 2, 0.5]], bar), drone: ch.split(' '),
      flute: line(`D5:2 D5 E5 F5:2 E5 D5 | A5:3 G5 F5:2 E5:2 | C5:2 E5 G5 E5:2 D5 C5 | D5:3 A4 D5:4 | D5:2 D5 E5 F5:2 E5 D5 | G5:3 A5 B5:2 G5:2 | E5:2 G5 E5 C5:2 E5:2 | D5:6 -:2 |
        A5:2 A5 G5 F5:2 G5 A5 | G5:2 E5 C5 G5:4 | F5:2 E5 D5 A4:2 D5:2 | E5:3 D5 C5:2 A4:2 | D5:2 F5 D5 Bb5:2 A5 G5 | E5:2 G5 E5 C5:2 E5 G5 | A5:2 F5 D5 E5:2 C5:2 | D5:6 -:2`),
      drum: [[0, 1], [3, 0.4], [4, 0.75], [6, 0.35], [7, 0.45]] }; })(),
};
const LOUD = 1.4;
const M = {
  want: '', ac: null, out: null, quiet: false,
  setup(ac) { // a soft room around the instruments
    M.ac = ac; M.cache = new Map(); M.out = ac.createGain(); M.out.gain.value = M.quiet ? 0 : LOUD; const wet = ac.createDelay(1), back = ac.createGain(), dull = ac.createBiquadFilter(); wet.delayTime.value = 0.19; back.gain.value = 0.28; dull.frequency.value = 1700;
    M.out.connect(ac.destination); M.out.connect(wet); wet.connect(dull).connect(back); back.connect(wet); back.connect(ac.destination);
  },
  string(f) { // a plucked string: a burst of noise going round a loop that softens it
    if (M.cache.has(f)) return M.cache.get(f);
    const r = M.ac.sampleRate, n = Math.floor(r * 1.6), b = M.ac.createBuffer(1, n, r), d = b.getChannelData(0), len = Math.max(2, Math.round(r / f + 0.5)); let seed = 7, low = 0;
    const loop = new Float32Array(len); for (let i = 0; i < len; i++) { seed = seed * 16807 % 2147483647; low += 0.45 * ((seed / 1073741824 - 1) - low); loop[i] = low; } const mean = loop.reduce((a, v) => a + v, 0) / len, top = Math.max(...loop.map(v => Math.abs(v - mean)));
    for (let i = 0; i < n; i++) { const j = i % len, v = loop[j]; d[i] = (v - mean) / top * Math.min(1, i / 60) * Math.min(1, (n - i) / 2000); loop[j] = 0.4975 * (v + loop[(j + 1) % len]) + mean * 0.005; }
    M.cache.set(f, b); return b;
  },
  pluck(n, t, v) { const s = M.ac.createBufferSource(), g = M.ac.createGain(), f = hz(n), b = M.string(f); s.buffer = b; s.playbackRate.value = f * (Math.max(2, Math.round(b.sampleRate / f + 0.5)) - 0.5) / b.sampleRate; g.gain.value = v; s.connect(g).connect(M.out); s.start(t); },
  flute(n, t, d, v) {
    const A = M.ac, g = A.createGain(), vib = A.createOscillator(), depth = A.createGain(), f = hz(n); vib.frequency.value = 5; depth.gain.setValueAtTime(0, t); depth.gain.linearRampToValueAtTime(f * 0.006, t + Math.min(d, 0.45)); vib.connect(depth);
    for (const [k, a] of [[1, 1], [2, 0.22], [3, 0.09]]) { const o = A.createOscillator(), h = A.createGain(); o.frequency.value = f * k; h.gain.value = a; depth.connect(o.frequency); o.connect(h).connect(g); o.start(t); o.stop(t + d + 0.12); }
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.045); g.gain.setValueAtTime(v * 0.9, t + d * 0.75); g.gain.linearRampToValueAtTime(0, t + d + 0.08); g.connect(M.out); vib.start(t); vib.stop(t + d + 0.12);
  },
  drone(c, t, d, v) { for (const n of CH[c].slice(0, 2)) { const o = M.ac.createOscillator(), g = M.ac.createGain(); o.type = 'triangle'; o.frequency.value = hz(n); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.2); g.gain.setValueAtTime(v, t + d - 0.1); g.gain.linearRampToValueAtTime(0, t + d + 0.15); o.connect(g).connect(M.out); o.start(t); o.stop(t + d + 0.2); } },
  thump(t, v) { const o = M.ac.createOscillator(), g = M.ac.createGain(); o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(62, t + 0.09); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.22); o.connect(g).connect(M.out); o.start(t); o.stop(t + 0.25); },
  bar(T, i, t) { // everything in one bar
    const k = i % T.bars, a = k * T.bar, s = T.step, inBar = e => e.at >= a && e.at < a + T.bar, rest = Math.floor(i / T.bars) % 3 === 2; // every third time round the flute rests
    for (const e of T.lute) if (inBar(e)) M.pluck(e.n, t + (e.at - a) * s, 0.075 * e.v);
    if (!rest) for (const e of T.flute) if (inBar(e)) M.flute(e.n, t + (e.at - a) * s, e.l * s * 0.92, 0.032);
    M.drone(T.drone[k], t, T.bar * s, 0.014); for (const [at, v] of T.drum) M.thump(t + at * s, 0.1 * v);
  },
  // Call often. which: 'menu', 'match' or '' for silence.
  play(which) {
    if (!M.ac || M.ac.state !== 'running') return; const now = M.ac.currentTime;
    if (which !== M.want) { // let the old tune fade, then start the new one
      const old = M.want; M.want = which; M.i = 0; M.next = now + (old ? 0.5 : 0.1);
      if (old) { const o = M.out; o.gain.setValueAtTime(o.gain.value, now); o.gain.linearRampToValueAtTime(0, now + 0.4); const c = M.cache; setTimeout(() => o.disconnect(), 700); M.setup(M.ac); M.cache = c; }
    }
    if (!which) return; const T = TUNES[which]; if (M.next < now - 1) M.next = now + 0.1; // was asleep
    while (M.next < now + 0.7) { M.bar(T, M.i++, Math.max(now, M.next)); M.next += T.bar * T.step; }
  },
  mute(on) { M.quiet = on; if (M.out) M.out.gain.setTargetAtTime(on ? 0 : LOUD, M.ac.currentTime, 0.05); },
  TUNES,
};
globalThis.Music = M;
}
