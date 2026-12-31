// Game rules with no graphics: islands, fort and gadget pieces, collision, rays, weapons, shop.
import { MAPS, home, TOWNS, HOUSES } from './maps.js';
export { MAPS, TOWNS };
export const CELL = 4, HALF = 14, GRID = 7, LEVELS = 3, STEP = 0.6;
/** One building grid covers the whole map. Corner of cell (0,0): */
export const X0 = -92, Z0 = -54, GX = 46, GZ = 27;
export const SLOTS = 6, MAX_PIECES = 330, CORE_HP = 950;
export const SETUP_TIME = 8, OVERLOAD_AT = 390, RESPAWN = 5;
/** Weapon order of the ladder: launcher, scatter, pulse, rail. */
/** Seconds a round of Last One Standing may take. */
export const ROUND_TIME = 60;
export const LADDER = [3, 1, 0, 2], GEMS = 4;
/** Ways to play. New ones go at the end: matches and saves store a mode by its place. ko: knockouts are points. The fast ones have a score, a short clock, all weapons and ready-made bridges; cores cannot be hurt. */
export const RULES = [
  { id: 'core', name: 'Core Battle', time: 'About 7 min', note: 'The big one. Buy weapons, break their core, then finish them all.' },
  { id: 'blitz', name: 'Blitz', time: '3 min', note: 'Every weapon, instant action. The squad with the most knockouts wins.', score: 'knockouts', goal: [10, 18, 25], ko: true, how: n => `First squad to ${n} knockouts` },
  { id: 'hold', name: 'Hold the Middle', time: '3 min', note: 'Stand in the ring without enemies in it. Every second is a point.', score: 'points', goal: [45, 60, 60], how: n => `Hold the glowing ring. First to ${n} points` },
  { id: 'crystal', name: 'Crystal Rush', time: '3 min', note: 'Purple crystals pop up in the middle. Run over them before the other squad does.', score: 'crystals', goal: [15, 28, 40], how: n => `Grab the purple crystals. First to ${n}` },
  { id: 'last', name: 'Last One Standing', time: '4 min', note: 'One life each round. The last squad on its feet wins the round. Three rounds win it all.', score: 'rounds', goal: [3, 3, 3], secs: 240, how: n => `One life each round. First to ${n} rounds` },
  { id: 'ladder', name: 'Weapon Ladder', time: '3 min', note: 'Everybody has the same weapon. Keep knocking robots out and your squad gets the next one.', score: 'knockouts', goal: [8, 16, 20], ko: true, how: n => `New weapon every ${n / 4} knockouts. First to ${n}` },
  { id: 'oneshot', name: 'One Shot', time: '3 min', note: 'Rail lances only, and one hit is enough. Do not stand still.', score: 'knockouts', goal: [8, 15, 20], ko: true, how: n => `One hit knocks out. First to ${n}` },
  { id: 'moon', name: 'Moon Rockets', time: '3 min', note: 'Low gravity, rockets that never run out, and a long way down.', score: 'knockouts', goal: [10, 18, 25], ko: true, how: n => `Float and fire. First to ${n} knockouts` },
];
export const FAST_TIME = 180, FAST_SETUP = 4, FAST_RESPAWN = 2.5, ZONE_R = 12;
/** Seats 0-2 are team 0, seats 3-5 are team 1. */
export const teamOf = i => (i < 3 ? 0 : 1);
export const PLOTS = [{ x: -66, z: 0, rot: 1 }, { x: 66, z: 0, rot: 3 }];
export const TEAM = ['#ff5a36', '#2fb9ea'], TEAM_NAME = ['Ember', 'Tide'];
export const DIRS = [[0, 1], [1, 0], [0, -1], [-1, 0]];

export const WEAPONS = [
  { name: 'Pulse rifle', dmg: 9, build: 0.8, rate: 0.105, mag: 32, reload: 1.35, spread: 0.012, range: 95, auto: true, zoom: 1.35, kick: 0.35, push: 0.7 },
  { name: 'Scatter', dmg: 9, pellets: 9, build: 0.7, rate: 0.75, mag: 7, reload: 1.7, spread: 0.062, range: 32, zoom: 1.2, kick: 1, push: 8 },
  { name: 'Rail lance', dmg: 72, build: 0.7, rate: 1.15, mag: 4, reload: 2, spread: 0.0008, range: 170, zoom: 3.2, kick: 1.2, push: 6 },
  { name: 'Siege launcher', dmg: 58, build: 2.6, rate: 1.0, mag: 3, reload: 2.3, spread: 0.004, range: 120, zoom: 1.3, kick: 1.3, rocket: 46, splash: 4.6, push: 12 },
];
export const HEAD_MULT = 1.6;

/** slot: e = wall edge, d = floor tile, c = fills a cell. Gadgets are the pieces players can place. */
export const PIECES = [
  { id: 'wall', name: 'Wall', cost: 12, hp: 260, slot: 'e', tip: 'Instant cover' },
  { id: 'gate', name: 'Gate', cost: 20, hp: 220, slot: 'e' },
  { id: 'rampart', name: 'Rampart', cost: 8, hp: 160, slot: 'e' },
  { id: 'deck', name: 'Deck', cost: 8, hp: 200, slot: 'd' },
  { id: 'ramp', name: 'Ramp', cost: 12, hp: 200, slot: 'c', tip: 'Get over their walls' },
  { id: 'turret', name: 'Turret', cost: 70, hp: 220, slot: 'c', tip: 'Shoots enemies by itself', dev: true, max: 5 },
  { id: 'bridge', name: 'Bridge', cost: 4, hp: 90, slot: 'd', tip: 'Cross the gap. Enemies can shoot it out from under you' },
  { id: 'beacon', name: 'Beacon', cost: 50, hp: 220, slot: 'c', dev: true, max: 2 },
];
export const W = 0, GATE = 1, RAMPART = 2, DECK = 3, RAMP = 4, TURRET = 5, BRIDGE = 6, BEACON = 7;
export const GADGETS = [BRIDGE, W, RAMP, TURRET];
export const SHOP = [
  { id: 'w1', name: 'Scatter', cost: 90, tip: 'Deadly up close, knocks robots back' },
  { id: 'w2', name: 'Rail lance', cost: 160, tip: 'Long-range sniper' },
  { id: 'w3', name: 'Siege launcher', cost: 200, tip: 'Rockets that wreck forts and cores' },
  { id: 'armor', name: 'Extra shield', cost: 120, max: 2, tip: '+30 shield for you' },
  { id: 'power', name: 'Team power', cost: 240, max: 2, tip: '+15% damage for your whole team' },
  { id: 'fix', name: 'Repair core', cost: 150, tip: 'Restores 400 core health' },
  { id: 'fort', name: 'Rebuild fort', cost: 120, tip: 'Puts broken fort walls back up' },
];
const DEV_SIZE = { 5: [2.0, 2.1], 7: [1.4, 2.6] };

export const pieceKey = (t, x, z, l, r) => { const s = PIECES[t].slot; return s === 'e' ? `e${r & 1}.${x}.${z}.${l}` : `${s}.${x}.${z}.${l}`; };
/** Every grid corner a piece touches. Two pieces that share a corner hold each other up. */
export function corners(t, x, z, l, r) {
  const s = PIECES[t].slot, o = [];
  if (s === 'e') { const a = [[x, z], r & 1 ? [x, z + 1] : [x + 1, z]]; for (const [u, v] of a) { o.push(u + ',' + v + ',' + l); if (t !== RAMPART) o.push(u + ',' + v + ',' + (l + 1)); } }
  else for (const [u, v] of [[x, z], [x + 1, z], [x, z + 1], [x + 1, z + 1]]) {
    const high = t === RAMP && (r === 0 ? v === z + 1 : r === 1 ? u === x + 1 : r === 2 ? v === z : u === x); o.push(u + ',' + v + ',' + (high ? l + 1 : l));
  }
  return o;
}
export function pieceBox(t, x, z, l, r) {
  const X = X0 + x * CELL, Z = Z0 + z * CELL, Y = l * CELL, s = PIECES[t].slot;
  if (s === 'e') { const h = t === RAMPART ? 1.35 : CELL, w = 0.32; return r & 1 ? { a: [X - w, Y, Z - w], b: [X + w, Y + h, Z + CELL + w] } : { a: [X - w, Y, Z - w], b: [X + CELL + w, Y + h, Z + w] }; }
  if (s === 'd') return { a: [X, Y - 0.35, Z], b: [X + CELL, Y, Z + CELL] };
  if (t === RAMP) return { a: [X, Y, Z], b: [X + CELL, Y + CELL, Z + CELL], ramp: r };
  const [w, h] = DEV_SIZE[t], c = CELL / 2; return { a: [X + c - w / 2, Y, Z + c - w / 2], b: [X + c + w / 2, Y + h, Z + c + w / 2] };
}
export const pieceCentre = p => [(p.a[0] + p.b[0]) / 2, (p.a[1] + p.b[1]) / 2, (p.a[2] + p.b[2]) / 2];

// ---------- islands ----------
/** [x, z, width, depth] of every platform; tops are at y = 0. Filled in by setMap. */
export const ISLANDS = [];
export const onIsland = (x, z, m = 0) => ISLANDS.some(([a, b, w, d]) => Math.abs(x - a) <= w / 2 - m && Math.abs(z - b) <= d / 2 - m);
const cornerGround = c => { const [x, z, l] = c.split(','); return l === '0' && onIsland(X0 + x * CELL, Z0 + z * CELL, -0.01); };
export const cellAt = (x, z) => [Math.floor((x - X0) / CELL), Math.floor((z - Z0) / CELL)];
const CH = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ_-';

/** Everything standing on the map apart from the fixed scenery. */
export class Build {
  constructor() { this.pieces = new Map(); this.version = 0; }
  count(t, team) { let n = 0; for (const p of this.pieces.values()) if (p.t === t && p.team === team) n++; return n; }
  floor(x, z) { const [cx, cz] = cellAt(x, z); return onIsland(x, z) || this.pieces.has(`d.${cx}.${cz}.0`); }
  /** '' when the piece can go there, otherwise the reason it cannot. */
  why(team, t, x, z, l, r) {
    const P = PIECES[t], s = P.slot; if (!(x >= 0 && z >= 0 && x < GX && z < GZ && l >= 0 && l <= LEVELS)) return 'Out of range';
    if (this.pieces.has(pieceKey(t, x, z, l, r))) return 'Something is already here'; const cx = X0 + x * CELL + 2, cz = Z0 + z * CELL + 2, land = onIsland(cx, cz);
    if (t === BRIDGE) { if (l) return 'Bridges stay level'; if (land) return 'Bridges go over gaps'; }
    if (this.pieces.size >= MAX_PIECES) return 'Too much on the map';
    if (P.max && this.count(t, team) >= P.max) return `Your team already has ${P.max}`;
    if (s === 'c' && l === 0 && !land && !this.pieces.has(`d.${x}.${z}.0`)) return 'Needs ground under it';
    if (s === 'c') for (const [i, q] of PLOTS.entries()) { if (l === 0 && Math.abs(cx - q.x) < 2 && Math.abs(cz - q.z) < 2) return 'A core is here'; if (P.dev && i !== team && Math.abs(cx - q.x) < 24) return 'Too close to their fort'; }
    if (P.dev && l > 0 && !this.pieces.has(`d.${x}.${z}.${l}`)) return 'Needs a floor under it';
    if (s !== 'd' || l === 0) { const b = pieceBox(t, x, z, l, r); for (const o of STATIC) if (o.kind !== 'island' && o.b[0] > b.a[0] + 0.3 && o.a[0] < b.b[0] - 0.3 && o.b[2] > b.a[2] + 0.3 && o.a[2] < b.b[2] - 0.3 && o.b[1] > b.a[1] + 0.1 && o.a[1] < b.b[1] - 0.1) return 'Blocked'; }
    const own = corners(t, x, z, l, r); if (own.some(cornerGround)) return ''; const set = new Set(own); for (const p of this.pieces.values()) for (const c of p.k) if (set.has(c)) return ''; return 'Must connect to something';
  }
  add(team, t, x, z, l, r, hp = PIECES[t].hp) {
    const key = pieceKey(t, x, z, l, r), p = { team, key, t, x, z, l, r, hp, max: PIECES[t].hp, k: corners(t, x, z, l, r), born: -9, ...pieceBox(t, x, z, l, r), solidFor: t === GATE ? team : -1 }; p.base = p.k.some(cornerGround);
    this.pieces.set(key, p); this.version++; return p;
  }
  /** Remove a piece plus everything that is no longer held up. Returns all removed pieces. */
  remove(key) {
    const p = this.pieces.get(key); if (!p) return []; this.pieces.delete(key); this.version++; const out = [p], at = new Map(), seen = new Set(), q = [];
    for (const o of this.pieces.values()) { for (const c of o.k) (at.get(c) || at.set(c, []).get(c)).push(o); if (o.base) { seen.add(o); q.push(o); } }
    while (q.length) for (const c of q.pop().k) for (const n of at.get(c)) if (!seen.has(n)) { seen.add(n); q.push(n); }
    const loose = o => !seen.has(o) || (PIECES[o.t].slot === 'c' && (o.l > 0 ? PIECES[o.t].dev : !onIsland(X0 + o.x * CELL + 2, Z0 + o.z * CELL + 2)) && !this.pieces.has(`d.${o.x}.${o.z}.${o.l}`));
    for (const o of [...this.pieces.values()]) if (loose(o)) { this.pieces.delete(o.key); out.push(o); } return out;
  }
  encode() { let s = ''; for (const p of this.pieces.values()) s += CH[p.t + p.team * 8] + CH[p.x] + CH[p.z] + CH[p.l * 4 + p.r] + CH[Math.max(1, Math.ceil(p.hp / p.max * 50))]; return s; }
  /** Bring this copy in line with the host's list. Pieces we just placed wait for the host's answer. */
  decode(s, now) {
    const keep = new Set(), added = [], gone = [];
    for (let i = 0; i + 4 < s.length && keep.size < MAX_PIECES; i += 5) { const [a, x, z, lr, h] = [0, 1, 2, 3, 4].map(j => CH.indexOf(s[i + j])); if (a < 0 || a > 15 || x < 0 || x > GX || z < 0 || z > GZ || lr < 0 || lr > 15 || h < 0) continue;
      const t = a & 7, k = pieceKey(t, x, z, lr >> 2, lr & 3); keep.add(k); let p = this.pieces.get(k); if (p && (p.t !== t || p.team !== a >> 3)) { this.pieces.delete(k); gone.push(p); p = null; } if (!p) added.push(p = this.add(a >> 3, t, x, z, lr >> 2, lr & 3)); p.wait = 0; const hp = Math.min(1, h / 50) * p.max; if (Math.abs(hp - p.hp) > p.max / 45) { p.hp = hp; this.version++; } }
    for (const [k, p] of this.pieces) if (!keep.has(k) && !(p.wait > now)) { this.pieces.delete(k); gone.push(p); this.version++; } return { added, gone };
  }
}

/** Turn a blueprint coordinate (gate towards +z) to match the plot. */
export function turn(rot, t, x, z, r) {
  const s = PIECES[t].slot;
  for (let i = 0; i < rot; i++) {
    if (s === 'e') { if (r & 1) [x, z, r] = [z, GRID - x, 0]; else [x, z, r] = [z, GRID - 1 - x, 1]; }
    else { [x, z] = [z, GRID - 1 - x]; r = (r + 1) & 3; }
  }
  return [t, x, z, r];
}
/** The fort each team starts with: [type, x, z, level, r] on the map grid. */
export function fortPlan(team) {
  const plot = PLOTS[team], ox = (plot.x - HALF - X0) / CELL, oz = (plot.z - HALF - Z0) / CELL, o = [], put = (t, x, z, l, r = 0) => { const q = turn(plot.rot, t, x, z, r); o.push([t, q[1] + ox, q[2] + oz, l, q[3]]); };
  put(GATE, 3, 6, 0); for (const x of [2, 4, 1, 5]) put(W, x, 6, 0); for (let i = 5; i >= 1; i--) { put(i === 2 ? GATE : W, 1, i, 0, 1); put(i === 2 ? GATE : W, 6, i, 0, 1); } for (const x of [3, 2, 4, 1, 5]) put(W, x, 1, 0);
  for (const x of [1, 2, 3, 4, 5]) { put(DECK, x, 5, 1); put(RAMPART, x, 6, 1); } for (const x of [1, 5]) { put(DECK, x, 4, 1); put(TURRET, x, 5, 1); put(RAMP, x, 3, 0); for (const z of [4, 5]) put(RAMPART, x === 1 ? 1 : 6, z, 1, 1); put(W, x, 1, 1); put(W, x, 2, 1); put(W, x, 1, 1, 1); put(W, x + 1, 1, 1, 1); put(DECK, x, 1, 2); put(RAMPART, x, 1, 2); put(RAMPART, x, 2, 2); put(RAMPART, x, 1, 2, 1); put(RAMPART, x + 1, 1, 2, 1); }
  put(BEACON, 3, 1, 0); return o;
}

// ---------- fixed arena pieces: boxes {a, b} and ramps ----------
export const STATIC = [], SHARDS = [];
export let MAP = null, mapId = -1;
/** Swap the arena. Everything that reads ISLANDS, STATIC and SHARDS follows. */
export function setMap(i) {
  i = MAPS[i] ? i : 0; if (i === mapId) return i; mapId = i; MAP = MAPS[i]; ISLANDS.splice(0, 99, ...MAP.islands); STATIC.length = 0;
  const box = (x, z, w, d, h, y = 0, kind = 'crate') => STATIC.push({ a: [x - w / 2, y, z - d / 2], b: [x + w / 2, y + h, z + d / 2], kind, solidFor: -1 });
  for (const [x, z, w, d] of ISLANDS) box(x, z, w, d, 3, -3, 'island');
  const b = { box, ramp: (x, z, s, h, r) => STATIC.push({ a: [x - s / 2, 0, z - s / 2], b: [x + s / 2, h, z + s / 2], ramp: r, kind: 'ramp', solidFor: -1 }) }; MAP.build(b); home(b);
  for (const [x, z, w, d] of TOWNS) { const t = Math.sign(z); box(x, z, w, d, 3, -3, 'island'); for (const [kind, a, c, bw, bd, h] of HOUSES) box(x + a * t, z + c * t, bw, bd, h, 0, kind); }
  SHARDS.splice(0, 99, ...MAP.shards.map(([x, z, v, y = 0]) => ({ x, z, y, v }))); return i;
}
/** What a trip outside the arena pays, once per match each. */
export const FIND = { town: 3000, far: 2000 }, FAR = 18;
const off = ([a, b, w, d], x, z) => Math.hypot(Math.max(0, Math.abs(x - a) - w / 2), Math.max(0, Math.abs(z - b) - d / 2));
export const inTown = (x, z) => TOWNS.some(t => off(t, x, z) === 0);
/** Distance to the nearest ground. */
export const outBy = (x, z) => Math.min(...ISLANDS.map(i => off(i, x, z)), ...TOWNS.map(i => off(i, x, z)));
/** Where a lane runs across the middle, at a given x. */
export function laneZ(lane, x) {
  const p = MAP.paths[lane ? 1 : 0], k = Math.abs(x), s = lane < 0 ? -1 : 1; if (k >= p[0][0]) return p.length > 1 ? lane : p[0][1] * s;
  for (let i = 1; i < p.length; i++) if (k >= p[i][0]) { const [a, b] = p[i - 1], [c, d] = p[i]; return (d + (b - d) * (k - c) / (a - c)) * s; } return p.at(-1)[1] * s;
}
setMap(0);
export const coreBox = i => ({ a: [PLOTS[i].x - 1.35, 0, PLOTS[i].z - 1.35], b: [PLOTS[i].x + 1.35, 3.6, PLOTS[i].z + 1.35], core: i, solidFor: -1 });
/** The fast modes start on the front edge of the island, next to the bridges. */
export const frontPoint = i => { const s = teamOf(i) ? 1 : -1; return { x: s * 48.2, y: 0.1, z: [-3.4, 0, 3.4][i % 3], yaw: s > 0 ? -Math.PI / 2 : Math.PI / 2 }; };
export const spawnPoint = i => { const p = PLOTS[teamOf(i)], d = DIRS[p.rot], s = ((i % 3) - 1) * 2.7; return { x: p.x + d[0] * 4.4 + d[1] * s, y: 0.1, z: p.z + d[1] * 4.4 + d[0] * s, yaw: Math.atan2(d[0], d[1]) }; };

// ---------- collision ----------
/** Top surface of a ramp at a point. */
export function rampY(o, x, z) {
  const r = o.ramp, k = r === 0 ? (z - o.a[2]) / (o.b[2] - o.a[2]) : r === 1 ? (x - o.a[0]) / (o.b[0] - o.a[0]) : r === 2 ? (o.b[2] - z) / (o.b[2] - o.a[2]) : (o.b[0] - x) / (o.b[0] - o.a[0]);
  return o.a[1] + Math.min(1, Math.max(0, k)) * (o.b[1] - o.a[1]);
}
const RAMP_T = 0.4;
/** Moves a robot (upright box, half width R, height H) and slides it along whatever it hits. */
export function moveBody(e, dt, solids, R = 0.5, H = 2.3) {
  const near = [], reach = R + 1.5 + Math.hypot(e.vx, e.vz) * dt;
  for (const o of solids) if ((o.solidFor ?? -1) !== e.team && o.b[0] > e.x - reach && o.a[0] < e.x + reach && o.b[2] > e.z - reach && o.a[2] < e.z + reach) near.push(o);
  const blocked = () => {
    for (const o of near) {
      if (o.b[0] <= e.x - R || o.a[0] >= e.x + R || o.b[2] <= e.z - R || o.a[2] >= e.z + R) continue;
      if (o.ramp !== undefined) { const top = rampY(o, e.x, e.z), low = Math.max(o.a[1], top - RAMP_T); if (e.y < top - STEP - 0.35 && e.y + H > low) return o; }
      else if (e.y < o.b[1] - STEP && e.y + H > o.a[1]) return o;
    }
  };
  let hit = null; const n = Math.max(1, Math.ceil(Math.hypot(e.vx, e.vz) * dt / 0.3));
  for (let i = 0; i < n; i++) {
    const already = blocked(); // never trap a robot that something was built on top of
    let p = e.x; e.x += e.vx * dt / n; let b = blocked(); if (b && b !== already) { e.x = p; e.vx = 0; hit = b; }
    p = e.z; e.z += e.vz * dt / n; b = blocked(); if (b && b !== already) { e.z = p; e.vz = 0; hit = b; }
  }
  const y0 = e.y; e.y += e.vy * dt; let floor = -1e9, roof = 1e9; const r = R * 0.8;
  for (const o of near) {
    if (o.b[0] <= e.x - r || o.a[0] >= e.x + r || o.b[2] <= e.z - r || o.a[2] >= e.z + r) continue;
    const top = o.ramp !== undefined ? rampY(o, e.x, e.z) : o.b[1], low = o.ramp !== undefined ? Math.max(o.a[1], top - RAMP_T) : o.a[1];
    if (top <= y0 + STEP + 0.3) floor = Math.max(floor, top); else if (low >= y0 + H - 0.3) roof = Math.min(roof, low);
  }
  if (e.y + H > roof && e.vy > 0) { e.y = roof - H; e.vy = 0; }
  const was = e.ground, snap = was && e.vy <= 0 ? 0.45 : 0;
  if (e.y <= floor + snap && e.vy <= 0) { e.y = floor; e.vy = 0; e.ground = true; } else e.ground = false;
  return hit;
}

// ---------- rays ----------
function slab(ax, ay, az, bx, by, bz, ox, oy, oz, dx, dy, dz, max, n) {
  let t0 = 0, t1 = max, ax0 = -1;
  for (let i = 0; i < 3; i++) {
    const o = i === 0 ? ox : i === 1 ? oy : oz, d = i === 0 ? dx : i === 1 ? dy : dz, lo = i === 0 ? ax : i === 1 ? ay : az, hi = i === 0 ? bx : i === 1 ? by : bz;
    if (Math.abs(d) < 1e-9) { if (o < lo || o > hi) return -1; continue; }
    let a = (lo - o) / d, b = (hi - o) / d; if (a > b) { const q = a; a = b; b = q; }
    if (a > t0) { t0 = a; ax0 = i; } if (b < t1) t1 = b; if (t0 > t1) return -1;
  }
  if (ax0 < 0) return -1; n[0] = n[1] = n[2] = 0; n[ax0] = (ax0 === 0 ? dx : ax0 === 1 ? dy : dz) > 0 ? -1 : 1; return t0;
}
const NN = [0, 0, 0];
/** Nearest solid along a ray: {t, o, n} or null. Friendly gates let their own team's shots through. */
export function castSolids(solids, ox, oy, oz, dx, dy, dz, max, team = -2) {
  let best = null, bt = max;
  for (const o of solids) {
    if (o.solidFor === team) continue; let t;
    if (o.ramp !== undefined) { // shear the ramp into a plain slab
      const h = o.b[1] - o.a[1], wx = o.b[0] - o.a[0], wz = o.b[2] - o.a[2], gx = o.ramp === 1 ? h / wx : o.ramp === 3 ? -h / wx : 0, gz = o.ramp === 0 ? h / wz : o.ramp === 2 ? -h / wz : 0;
      const bx = o.ramp === 3 ? o.b[0] : o.a[0], bz = o.ramp === 2 ? o.b[2] : o.a[2];
      t = slab(o.a[0], o.a[1] - RAMP_T, o.a[2], o.b[0], o.a[1], o.b[2], ox, oy - (ox - bx) * gx - (oz - bz) * gz, oz, dx, dy - dx * gx - dz * gz, dz, bt, NN);
      if (t >= 0) { const l = Math.hypot(gx, gz, 1); NN[0] = -gx / l; NN[1] = 1 / l; NN[2] = -gz / l; }
    } else t = slab(o.a[0], o.a[1], o.a[2], o.b[0], o.b[1], o.b[2], ox, oy, oz, dx, dy, dz, bt, NN);
    if (t >= 0 && t < bt) { bt = t; best = { t, o, n: [NN[0], NN[1], NN[2]] }; }
  }
  return best;
}
const ball = (cx, cy, cz, r, ox, oy, oz, dx, dy, dz) => { const x = ox - cx, y = oy - cy, z = oz - cz, b = x * dx + y * dy + z * dz, c = x * x + y * y + z * z - r * r, d = b * b - c; if (d < 0) return -1; const t = -b - Math.sqrt(d); return t > 0 ? t : -1; };
/** Robot hit test: head ball, then body balls. */
export function castRobot(e, ox, oy, oz, dx, dy, dz) {
  const h = ball(e.x, e.y + 2.2, e.z, 0.27, ox, oy, oz, dx, dy, dz); let t = -1;
  for (const [y, r] of [[1.65, 0.52], [1.05, 0.44], [0.5, 0.38]]) { const q = ball(e.x, e.y + y, e.z, r, ox, oy, oz, dx, dy, dz); if (q >= 0 && (t < 0 || q < t)) t = q; }
  if (h >= 0 && (t < 0 || h < t)) return { t: h, head: true }; return t >= 0 ? { t, head: false } : null;
}
