// All sound is synthesised, so there is nothing to download.
export class Sound {
  constructor() { this.vol = 0.7; this.music = 0.5; this.ear = { x: 0, y: 0, z: 0, yaw: 0 }; this.last = {}; }
  unlock() {
    if (this.x) { if (this.x.state === 'suspended') this.x.resume().catch(() => {}); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; const x = this.x = new AC(); this.out = x.createGain(); this.out.gain.value = this.vol; const c = x.createDynamicsCompressor(); c.threshold.value = -16; this.out.connect(c).connect(x.destination);
    const n = this.noise = x.createBuffer(1, x.sampleRate, x.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    this.mus = x.createGain(); this.mus.gain.value = this.music * 0.35; this.mus.connect(this.out); this.next = x.currentTime + 0.2; this.beat = 0; this.heat = 0;
  }
  set(vol, music) { this.vol = vol; this.music = music; if (this.x) { this.out.gain.value = vol; this.mus.gain.value = music * 0.35; } }
  at(p, r = 60) { // volume and pan from a world position
    if (!p) return [1, 0]; const dx = p.x - this.ear.x, dz = p.z - this.ear.z, d = Math.hypot(dx, dz, (p.y || 0) - this.ear.y); return [Math.max(0, 1 - d / r) ** 1.7, d < 2 ? 0 : Math.max(-0.8, Math.min(0.8, -(dx * Math.cos(this.ear.yaw) - dz * Math.sin(this.ear.yaw)) / d))];
  }
  node(v, pan) { const g = this.x.createGain(), p = this.x.createStereoPanner?.(); if (p) { p.pan.value = pan; g.connect(p).connect(this.out); } else g.connect(this.out); return g; }
  tone(f0, f1, t, v, type = 'square', pos, r, delay = 0) { if (!this.x) return; const [a, p] = this.at(pos, r); if (a * v < 0.004) return; const T = this.x.currentTime + delay, o = this.x.createOscillator(), g = this.node(1, p); o.type = type; o.frequency.setValueAtTime(f0, T); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), T + t); g.gain.setValueAtTime(a * v, T); g.gain.exponentialRampToValueAtTime(0.0008, T + t); o.connect(g); o.start(T); o.stop(T + t + 0.02); }
  hiss(f0, f1, t, v, pos, r, q = 0.8, type = 'bandpass') { if (!this.x) return; const [a, p] = this.at(pos, r); if (a * v < 0.004) return; const T = this.x.currentTime, s = this.x.createBufferSource(), f = this.x.createBiquadFilter(), g = this.node(1, p); s.buffer = this.noise; s.loop = true; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, T); f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), T + t); g.gain.setValueAtTime(a * v, T); g.gain.exponentialRampToValueAtTime(0.0008, T + t); s.connect(f).connect(g); s.start(T, Math.random() * 0.5); s.stop(T + t + 0.02); }
  every(k, ms) { const n = performance.now(); if (n - (this.last[k] || 0) < ms) return false; this.last[k] = n; return true; }
  shot(w, pos) {
    if (w === 0) { this.tone(920, 180, 0.1, 0.16, 'sawtooth', pos, 70); this.hiss(3200, 700, 0.07, 0.22, pos, 70); this.tone(240, 60, 0.07, 0.2, 'sine', pos, 50); }
    else if (w === 1) { this.hiss(1800, 200, 0.24, 0.6, pos, 70, 0.5); this.tone(190, 38, 0.2, 0.5, 'triangle', pos, 60); this.tone(700, 1100, 0.05, 0.08, 'square', pos, 30, 0.32); }
    else if (w === 2) { this.tone(2600, 90, 0.45, 0.2, 'sawtooth', pos, 130); this.hiss(6000, 400, 0.4, 0.4, pos, 130); this.tone(130, 32, 0.35, 0.55, 'sine', pos, 90); }
    else if (w === 3) { this.hiss(500, 1500, 0.45, 0.45, pos, 80); this.tone(110, 45, 0.22, 0.55, 'triangle', pos, 80); }
    else if (this.every('turret', 50)) { this.tone(1300, 380, 0.07, 0.09, 'square', pos, 55); this.hiss(4000, 1500, 0.05, 0.12, pos, 50); }
  }
  boom(pos, big = 1) { if (!this.every('boom', 45)) return; this.hiss(900, 60, 0.7 * big, 0.8, pos, 120, 0.4, 'lowpass'); this.tone(120, 24, 0.6 * big, 0.7, 'sine', pos, 120); }
  hit(head, kill) { if (kill) { [660, 880, 1320].forEach((f, i) => this.tone(f, f, 0.14, 0.16, 'triangle', null, 0, i * 0.055)); } else if (this.every('hit', 35)) this.tone(head ? 1800 : 1250, head ? 1500 : 1050, 0.05, head ? 0.18 : 0.11, 'triangle'); }
  hurt() { if (this.every('hurt', 90)) { this.hiss(700, 200, 0.14, 0.4); this.tone(200, 90, 0.12, 0.25, 'sawtooth'); } }
  clank(pos) { if (this.every('clank', 40)) this.hiss(2600, 1500, 0.05, 0.2, pos, 45, 4); }
  build(pos) { if (!this.every('build', 50)) return; this.tone(160, 320, 0.09, 0.3, 'square', pos, 40); this.hiss(1200, 3400, 0.16, 0.25, pos, 40, 2); this.tone(640, 960, 0.12, 0.1, 'triangle', pos, 40, 0.07); }
  deny() { if (this.every('deny', 200)) this.tone(180, 130, 0.13, 0.16, 'square'); }
  ui(f = 700) { this.tone(f, f * 1.25, 0.05, 0.1, 'triangle'); }
  pick() { this.tone(880, 1320, 0.1, 0.16, 'triangle'); this.tone(1320, 1980, 0.12, 0.12, 'triangle', null, 0, 0.06); }
  step(pos) { this.hiss(420, 160, 0.06, 0.16, pos, 24, 1.4); } dash(pos) { this.hiss(600, 3200, 0.26, 0.35, pos, 40, 1); } jump(pos) { this.hiss(900, 2200, 0.16, 0.18, pos, 30, 1); }
  reload(k) { this.tone(k ? 520 : 340, k ? 780 : 260, 0.06, 0.13, 'square'); }
  alarm() { for (let i = 0; i < 3; i++) this.tone(520, 390, 0.2, 0.14, 'sawtooth', null, 0, i * 0.26); }
  combo(n) { for (let i = 0; i <= Math.min(4, n); i++) { const f = 440 * 2 ** ([0, 4, 7, 12, 16][i] / 12); this.tone(f, f * 1.01, 0.16, 0.17, 'triangle', null, 0, i * 0.06); this.tone(f / 2, f / 2, 0.12, 0.08, 'square', null, 0, i * 0.06); } }
  fanfare(win) { (win ? [392, 523, 659, 784, 1047] : [392, 349, 311, 262]).forEach((f, i) => { this.tone(f, f, 0.5, 0.16, 'triangle', null, 0, i * 0.15); this.tone(f / 2, f / 2, 0.5, 0.1, 'sawtooth', null, 0, i * 0.15); }); }
  /** Generative score: slow pad and pulse, drums join in when there is fighting. */
  tick(dt, fighting) {
    if (!this.x || this.music <= 0) return; this.heat += ((fighting ? 1 : 0) - this.heat) * Math.min(1, dt * 0.7); const x = this.x, B = 60 / 104 / 2; if (this.next < x.currentTime - 1) this.next = x.currentTime;
    while (this.next < x.currentTime + 0.12) {
      const s = this.beat++, T = this.next, bar = Math.floor(s / 16) % 4, root = [55, 43.65, 65.41, 49][bar], v = (f, t, a, type, cut) => { const o = x.createOscillator(), g = x.createGain(), l = x.createBiquadFilter(); l.type = 'lowpass'; l.frequency.value = cut; o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, T); g.gain.linearRampToValueAtTime(a, T + Math.min(0.4, t * 0.3)); g.gain.exponentialRampToValueAtTime(0.0008, T + t); o.connect(l).connect(g).connect(this.mus); o.start(T); o.stop(T + t + 0.05); };
      if (s % 16 === 0) for (const m of [1, 1.5, 2.4, 3]) v(root * 2 * m, B * 17, 0.1, 'sawtooth', 480 + this.heat * 500);
      if (s % 2 === 0) v(root * (s % 8 === 6 ? 2 : 1), B * 1.4, 0.3 + this.heat * 0.15, 'triangle', 400); if ([0, 3, 6, 10, 13].includes(s % 16)) v(root * 4 * [1, 1.5, 2, 2.4, 3][(s * 7 + bar) % 5], B * 1.6, 0.07, 'square', 1300);
      if (this.heat > 0.3) { const d = (f, q, t, a) => { const n = x.createBufferSource(), l = x.createBiquadFilter(), g = x.createGain(); n.buffer = this.noise; l.type = q; l.frequency.value = f; g.gain.setValueAtTime(a * this.heat, T); g.gain.exponentialRampToValueAtTime(0.0008, T + t); n.connect(l).connect(g).connect(this.mus); n.start(T, 0.1); n.stop(T + t); }; if (s % 4 === 0) { const o = x.createOscillator(), g = x.createGain(); o.frequency.setValueAtTime(130, T); o.frequency.exponentialRampToValueAtTime(38, T + 0.14); g.gain.setValueAtTime(0.7 * this.heat, T); g.gain.exponentialRampToValueAtTime(0.001, T + 0.2); o.connect(g).connect(this.mus); o.start(T); o.stop(T + 0.22); } if (s % 8 === 4) d(1700, 'bandpass', 0.16, 0.45); if (s % 2) d(7000, 'highpass', 0.04, 0.14); }
      this.next += B;
    }
  }
}
