// Checks the Fort Rally rules and runs computer-only races. Run: node tools/test-race.mjs
import assert from 'assert'; import '../race.js';
const { Race, TRACK, CAR, ROAD, N, LAPS } = globalThis.CastleRace;
let near = 1e9; TRACK.pts.forEach((p, i) => TRACK.pts.forEach((q, j) => { const o = Math.min(Math.abs(i - j), N - Math.abs(i - j)); if (o > 45) near = Math.min(near, Math.hypot(p.x - q.x, p.z - q.z)); }));
assert(near > ROAD * 2 + 4, 'the road never touches itself: ' + near);
{ const r = new Race('tub'), c = r.player; for (const o of r.cars) if (!o.me) { o.x = 999; o.skill = 0; } r.cars = [c]; r.time = -0.01; const run = s => { for (let i = 0; i < s * 60; i++) r.step(1 / 60); };
  assert.equal(c.lap, -1); run(4); assert(c.v > 20, 'it drives by itself: ' + c.v); c.gems = 7; c.in.boost = true; run(0.7); assert(c.gems < 7 && c.v > 31, 'boost: ' + c.v);
  const w = r.walls[0], p = TRACK.pts[w.at]; c.boost = 0; c.v = 27; c.at = w.at - 5; c.x = w.x - p.dx * 4; c.z = w.z - p.dz * 4; c.yaw = Math.atan2(p.dx, p.dz); run(0.3); assert(w.out > 0 && c.v < 20, 'boards slow you down');
  w.out = 0; c.boost = 1; c.v = 35; c.at = w.at - 5; c.x = w.x - p.dx * 4; c.z = w.z - p.dz * 4; c.yaw = Math.atan2(p.dx, p.dz); run(0.2); assert(w.out > 0 && c.v > 30, 'unless you boost'); }
const times = [], wins = {}; let got = 0;
for (let g = 0; g < 40; g++) {
  const r = new Race('fort', false); while (!r.over && r.time < 300) { r.step(1 / 60); for (const c of r.cars) assert(Math.abs(c.side) < ROAD + 1 && isFinite(c.x), 'stays on the road'); r.events.length = 0; }
  assert(r.over, 'everyone finishes'); assert(r.cars.every(c => c.lap >= LAPS)); const w = r.cars.find(c => c.place === 1); wins[w.kind + w.id] = (wins[w.kind + w.id] || 0) + 1; times.push(w.done, Math.max(...r.cars.map(c => c.done))); got += r.cars.reduce((a, c) => a + c.got, 0) / 6;
}
times.sort((a, b) => a - b); console.log('race ok. Track', Math.round(TRACK.total), 'm, gap', near.toFixed(1), 'first/last finish', times[0].toFixed(0), times.at(-1).toFixed(0), 'gems', (got / 40).toFixed(0), wins);
