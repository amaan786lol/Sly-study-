// Fort Rally: race rules, with no drawing code. Works in the page and in Node (tools/test-race.mjs). rally.js draws it.
{
const POINTS = [[0, -72], [58, -76], [98, -44], [70, -4], [96, 38], [56, 74], [8, 50], [-32, 78], [-84, 62], [-98, 14], [-58, -10], [-90, -50], [-48, -78]];
const N = 600, ROAD = 9.5, LAPS = 3, CARS = 6, R = 1.9;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
// The middle of the road as N evenly spaced points: x, z, direction (dx, dz).
const TRACK = (() => {
  const n = POINTS.length, raw = [];
  for (let i = 0; i < n; i++) for (let k = 0; k < 60; k++) {
    const [a, b, c, d] = [-1, 0, 1, 2].map(o => POINTS[(i + o + n) % n]), t = k / 60, f = j => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3);
    raw.push([f(0), f(1)]);
  }
  const at = [0]; for (let i = 1; i <= raw.length; i++) { const p = raw[i - 1], q = raw[i % raw.length]; at.push(at[i - 1] + Math.hypot(q[0] - p[0], q[1] - p[1])); }
  const total = at.at(-1), pts = []; let j = 0;
  for (let i = 0; i < N; i++) { const s = i / N * total; while (at[j + 1] < s) j++; const k = (s - at[j]) / (at[j + 1] - at[j]), p = raw[j], q = raw[(j + 1) % raw.length]; pts.push({ x: p[0] + (q[0] - p[0]) * k, z: p[1] + (q[1] - p[1]) * k }); }
  pts.forEach((p, i) => { const a = pts[(i - 1 + N) % N], b = pts[(i + 1) % N], l = Math.hypot(b.x - a.x, b.z - a.z); p.dx = (b.x - a.x) / l; p.dz = (b.z - a.z) / l; });
  return { pts, total, step: total / N };
})();
const spot = (i, side) => { const p = TRACK.pts[((Math.round(i) % N) + N) % N]; return { x: p.x + p.dz * side, z: p.z - p.dx * side, yaw: Math.atan2(p.dx, p.dz) }; };
// One small strength each, so every car can win. speed in metres a second.
const CAR = {
  fort: { about: 'Steady all-rounder', speed: 27, turn: 1.75, boost: 10, tough: 0.4 },
  cart: { about: 'Turns the quickest', speed: 26.7, turn: 2.3, boost: 10, tough: 0.35 },
  tub: { about: 'Boosts with only 7 gems', speed: 27, turn: 1.75, boost: 7, tough: 0.35 },
  tower: { about: 'Barely slows when it crashes', speed: 27, turn: 1.65, boost: 10, tough: 0.8 },
};
const NAMES = ['Garnet', 'River', 'Rusty', 'Indigo', 'Ember'];

class Race {
  constructor(car = 'fort', player = true, pace = 0) { // pace: how much quicker the rivals are
    this.time = -3.6; this.events = []; this.over = false; this.count = 4;
    const kinds = Object.keys(CAR);
    this.cars = Array.from({ length: CARS }, (_, i) => {
      const me = player && i === CARS - 1, s = spot(-5 - Math.floor(i / 2) * 9, i % 2 ? 3.6 : -3.6); // you start at the back
      return { id: i, me, name: me ? 'You' : NAMES[i % 5], kind: me ? car : kinds[i % 4], x: s.x, z: s.z, yaw: s.yaw, v: 0, at: N - 5 - Math.floor(i / 2) * 9, lap: -1, gems: 0, got: 0, boost: 0, jolt: 0, done: 0, side: 0, place: i + 1,
        in: { steer: 0, brake: false, boost: false }, lane: (i % 3 - 1) * 4, think: 0, skill: 0.93 + ((i * 7) % 5) * 0.014 + (player ? pace : 0) };
    });
    this.gems = []; this.walls = [];
    for (let i = 24, k = 0; i < N - 12; i += 25, k++) {
      if (k % 4 === 3) { const open = (k * 5) % 3; for (let l = 0; l < 3; l++) if (l !== open) this.walls.push({ at: i, side: (l - 1) * 6.2, out: 0, ...spot(i, (l - 1) * 6.2) }); } // two boards, one way past
      else for (let j = 0; j < 4; j++) { const side = Math.sin(k * 2.1 + j * 0.35) * 6; this.gems.push({ at: i + j * 3, side, out: 0, ...spot(i + j * 3, side) }); }
    }
  }
  get player() { return this.cars.find(c => c.me); }
  dist(c) { return c.lap * N + c.at; }
  step(dt) {
    if (this.over) return;
    this.time += dt; const n = Math.ceil(-this.time); if (this.time < 0) { if (n < this.count) { this.count = n; if (n < 4) this.events.push({ t: 'count', n }); } return; }
    if (this.count) { this.count = 0; this.events.push({ t: 'go' }); }
    for (const c of this.cars) { if (!c.me || c.done) this.drive(c, dt); this.move(c, dt); }
    this.bump();
    for (const g of [...this.gems, ...this.walls]) g.out = Math.max(0, g.out - dt);
    const order = [...this.cars].sort((a, b) => (a.done || 1e9) - (b.done || 1e9) || this.dist(b) - this.dist(a)); order.forEach((c, i) => { c.place = i + 1; });
    const me = this.player; if (me ? me.done && this.time > me.done + 2.5 : this.cars.every(c => c.done)) this.over = true;
  }
  drive(c, dt) { // computer drivers aim at a point further along the road
    if ((c.think -= dt) <= 0) {
      c.think = 0.5 + Math.random() * 0.7; c.lane = clamp(c.lane + (Math.random() - 0.5) * 5, -6, 6);
      const g = this.gems.find(g => !g.out && (g.at - c.at + N) % N < 22 && (g.at - c.at + N) % N > 4); if (g && Math.random() < 0.5) c.lane = g.side;
      const w = this.walls.filter(w => !w.out && (w.at - c.at + N) % N < 34); if (w.length && Math.random() < 0.8) c.lane = [-6.2, 0, 6.2].find(l => !w.some(q => q.at === w[0].at && q.side === l)) ?? c.lane;
    }
    const a = spot(c.at + 11, c.lane); c.in.steer = clamp(wrap(Math.atan2(a.x - c.x, a.z - c.z) - c.yaw) * 2.4, -1, 1); c.in.boost = c.gems >= CAR[c.kind].boost && Math.abs(c.in.steer) < 0.3; c.in.brake = false;
  }
  move(c, dt) {
    const k = CAR[c.kind], ahead = this.player && !c.me ? this.dist(this.player) - this.dist(c) : 0; // nobody gets hopelessly far away
    if (c.in.boost && c.gems >= k.boost && c.boost <= 0) { c.gems -= k.boost; c.boost = 1.7; this.events.push({ t: 'boost', c }); }
    c.in.boost = false; c.boost = Math.max(0, c.boost - dt); c.jolt = Math.max(0, c.jolt - dt);
    const top = (c.done ? 12 : k.speed) * (c.me ? 1 : c.skill + clamp(ahead / 900, -0.05, 0.05)) * (c.boost > 0 ? 1.45 : 1) * (c.in.brake ? 0.35 : 1) * (1 - 0.1 * Math.abs(c.in.steer));
    c.v += clamp(top - c.v, -30 * dt, (c.boost > 0 ? 40 : 15) * dt); c.yaw += c.in.steer * k.turn * dt * Math.min(1, c.v / 10); c.x += Math.sin(c.yaw) * c.v * dt; c.z += Math.cos(c.yaw) * c.v * dt;
    // where on the road is that?
    let best = 1e9, bi = c.at; for (let o = -6; o <= 10; o++) { const i = (c.at + o + N) % N, p = TRACK.pts[i], d = (p.x - c.x) ** 2 + (p.z - c.z) ** 2; if (d < best) { best = d; bi = i; } }
    if (bi - c.at < -N / 2) { c.lap++; if (c.lap > 0) this.events.push({ t: 'lap', c }); if (c.lap >= LAPS && !c.done) { c.done = this.time; this.events.push({ t: 'finish', c }); } } else if (bi - c.at > N / 2) c.lap--;
    c.at = bi; this.rail(c);
    for (const g of this.gems) if (!g.out && Math.hypot(g.x - c.x, g.z - c.z) < 2.4) { g.out = 7; c.gems = Math.min(30, c.gems + 1); c.got++; this.events.push({ t: 'gem', c, g }); }
    for (const w of this.walls) if (!w.out && Math.hypot(w.x - c.x, w.z - c.z) < 5) {
      const p = TRACK.pts[w.at], dx = c.x - w.x, dz = c.z - w.z; if (Math.abs(dx * p.dx + dz * p.dz) > 2 || Math.abs(dx * p.dz - dz * p.dx) > 3.9) continue;
      w.out = 9; if (c.boost <= 0) { c.v *= k.tough; c.jolt = 0.4; } this.events.push({ t: 'smash', c, w });
    }
  }
  rail(c) { // slide along the wall at the side of the road
    const p = TRACK.pts[c.at], side = (c.x - p.x) * p.dz - (c.z - p.z) * p.dx, L = ROAD - R; c.side = side; if (Math.abs(side) <= L) return;
    const s = Math.sign(side); c.x += p.dz * (s * L - side); c.z -= p.dx * (s * L - side); const off = wrap(Math.atan2(p.dx, p.dz) - c.yaw); if (Math.abs(off) > 0.05) { c.yaw += off * 0.12; c.v *= 1 - Math.min(0.03, Math.abs(off) * 0.05); }
  }
  bump() {
    const L = this.cars; for (let a = 0; a < L.length; a++) for (let b = a + 1; b < L.length; b++) {
      const dx = L[b].x - L[a].x, dz = L[b].z - L[a].z, d = Math.hypot(dx, dz) || 0.01; if (d >= R * 2) continue;
      const p = (R * 2 - d) / 2 / d; L[a].x -= dx * p; L[a].z -= dz * p; L[b].x += dx * p; L[b].z += dz * p; if (!L[a].jolt && !L[b].jolt && (L[a].me || L[b].me)) { this.events.push({ t: 'bump' }); L[a].jolt = L[b].jolt = 0.3; } this.rail(L[a]); this.rail(L[b]);
    }
  }
}
globalThis.CastleRace = { Race, TRACK, CAR, ROAD, LAPS, N, spot };
}
