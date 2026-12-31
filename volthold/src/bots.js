// Computer players. They use the same controls as a person: move, aim, shoot, bridge, buy.
import * as R from './rules.js';
const ang = (a, b) => { let d = (a - b) % 6.28318; if (d > Math.PI) d -= 6.28318; if (d < -Math.PI) d += 6.28318; return d; };
export const SKILL = [
  { name: 'Rookie', err: 0.07, turn: 3.4, react: 0.75, power: 0.6, greed: 0.45, wait: 26 },
  { name: 'Veteran', err: 0.034, turn: 5.8, react: 0.4, power: 0.8, greed: 0.75, wait: 10 },
  { name: 'Elite', err: 0.015, turn: 9.5, react: 0.17, power: 1, greed: 1, wait: 0 },
];
export function think(e, dt, g) {
  const S = SKILL[g.match.diff ?? 1], m = e.mem, I = e.in; e.err = S.err; e.skill = S.power; I.jump = I.dash = I.reload = I.fire = false; if (!e.alive) { I.mx = I.mz = 0; return; }
  const sd = e.team ? 1 : -1, home = R.PLOTS[e.team], away = R.PLOTS[1 - e.team], T = g.teams[e.team], foeT = g.teams[1 - e.team], role = e.slot % 3; // x of own side is sd * something
  // shopping
  m.shop = (m.shop ?? 1 + Math.random() * 3) - dt; if (m.shop <= 0) { m.shop = 2.5; const list = [role === 1 ? 'w3' : 'w1', T.core > 0 && T.core < 500 ? 'fix' : 'armor', role === 1 ? 'w1' : 'w3', 'w2', 'power', 'armor']; if (g.atHome(e)) for (const id of list) { const w = g.shopState(e, id); if (!w) { g.buy(e, id); break; } if (w === 'Not enough alloy') break; } }
  // decide what to do, a few times a second. A lane is needed from the very first step
  m.lane ??= R.MAP.lanes[role]; m.goal ??= g.fast ? (g.rule === 2 ? 'zone' : g.rule === 3 ? 'gem' : 'hunt') : 'hold';
  m.t = (m.t ?? Math.random() * 0.5) - dt;
  if (m.t <= 0) {
    m.t = 0.25 + Math.random() * 0.25; let see = null, bd = 60; for (const q of g.foes(e)) if (q.alive && q.safe <= 0 && q.y > -4 && !g.hidden(q, e.x, e.z)) { const d = Math.hypot(q.x - e.x, q.z - e.z) * (m.foe === q.slot ? 0.6 : 1); if (d < bd && g.clear([e.x, e.y + 1.9, e.z], q, null, e.team)) { bd = d; see = q; } }
    const raided = g.time - T.raid < 6 && T.core > 0, depth = -e.x * sd, atCore = !g.fast && foeT.core > 0 && Math.hypot(e.x - away.x, e.z - away.z) < 24; // depth: how far into enemy land
    if (g.fast) m.goal = g.setup ? 'hold' : g.rule === 2 && !(see && bd < 14 && role === 1) ? 'zone' : g.rule === 3 && !(see && bd < 10 && role === 1) ? 'gem' : 'hunt'; else if (g.overload) m.goal = 'attack'; else if (g.setup || g.clock < R.SETUP_TIME + S.wait * (0.5 + role * 0.4)) m.goal = 'hold'; else if (raided && role !== 1 && depth < 12) m.goal = 'defend'; else if (role === 2 && T.core > 0 && g.clock < 200 && foeT.core > 0) m.goal = (Math.floor(g.clock / 40) & 1) ? 'attack' : 'mid'; else m.goal = 'attack';
    if (atCore && see && bd > 12 && g.time - e.hurtAt > 1) see = null; m.see = see; if (see !== m.was) { m.was = see; m.aware = S.react * (0.6 + Math.random() * 0.8); }
    if (!R.MAP.lanes.includes(m.lane) || Math.random() < 0.003) m.lane = R.MAP.lanes[(role + (Math.random() < 0.25 ? 1 : 0)) % 3];
  }
  if (m.aware > 0) m.aware -= dt;
  // ---- route: pick a target point, then walk island by island towards it
  const L = m.lane, fort = Math.abs(e.x - home.x) < 10.4 && Math.abs(e.z) < 10.4; let tx, tz, stop = 1, core = null, P;
  if (m.goal === 'hold' && g.fast) P = { x: sd * 48, z: (role - 1) * 3.4, stop: 1.5 };
  else if (m.goal === 'zone') { const q = g.spots[(Math.floor(g.time / 6) * 5 + e.slot * 7) % (g.spots.length || 1)] || { x: 0, z: 0 }; P = { x: q.x, z: q.z, stop: 1.2 }; }
  else if (m.goal === 'gem') { let b = 1e9; P = { x: 0, z: 0, stop: 1.2 }; g.gemAt.forEach((i, n) => { const q = g.spots[i]; if (!q) return; const d = Math.hypot(q.x - e.x, q.z - e.z) + ((n + role) % 3) * 4; if (d < b) { b = d; P = { x: q.x, z: q.z, stop: 0.5 }; } }); }
  else if (m.goal === 'hold') P = { x: sd * (50 + role * 1.5), z: (role - 1) * 6, stop: 1.5 };
  else if (m.goal === 'defend') { const f = g.ents[T.raider]; P = f?.alive ? { x: f.x, z: f.z, stop: 7 } : { x: home.x - sd * 7, z: 0, stop: 3 }; }
  else if (m.goal === 'mid') { const n = Math.floor(g.time / 9) + e.slot, q = R.SHARDS[R.MAP.dais ? n % 4 : (L < 0 ? 2 : 0) + n % 2]; P = { x: q.x, z: q.z, stop: 0.6, up: R.MAP.dais }; }
  else if (foeT.core > 0 && !g.fast) { P = { x: away.x, z: L * 0.25, stop: 6 }; if (Math.hypot(away.x - e.x, e.z) < 30) core = away; }
  else { let t = m.see, bd = 1e9; if (!t?.alive) for (const q of g.foes(e)) { const d = Math.hypot(q.x - e.x, q.z - e.z); if (q.alive && d < bd) { bd = d; t = q; } } P = t?.alive ? { x: t.x, z: t.z, stop: m.see ? 7 : 2, up: t.y > 1.5 } : { x: sd * 50, z: 0, stop: 3 }; }
  const zone = x => (Math.abs(x) <= 16.4 ? 0 : Math.sign(x) * (Math.abs(x) >= 43.6 ? 2 : 1)), ze = zone(e.x), zp = zone(P.x), dir = Math.sign(P.x - e.x) || 1, sx = Math.sign(e.x) || 1;
  if (ze === zp && ze !== 0) { tx = P.x; tz = P.z; stop = P.stop; }
  else if (Math.abs(ze) === 2) { if (Math.abs(e.z - L) > 1.5) { tx = sx * 46.4; tz = L; if (Math.abs(e.x) < 47.5) tx = e.x; } else { tx = sx * 40; tz = L; } stop = 0.3; }
  else if (Math.abs(ze) === 1) { tx = e.x + (Math.abs(zp) === 1 && zp === ze ? P.x - e.x : dir * 6); tz = L; stop = 0.2; }
  else if (!R.MAP.dais) { // the middle: follow the lane, and leave it only for something on the same side
    const x1 = e.x + dir * 1.2, lz = R.laneZ(L, x1); if (zp === 0 && (Math.abs(P.z - e.z) < 9 || Math.abs(P.x - e.x) < 7)) { tx = P.x; tz = P.z; stop = P.stop; } else if (Math.abs(lz - e.z) > 1.6 && Math.abs(e.x) < 17) { tx = e.x + dir * 0.8; tz = lz; stop = 0.3; } else { tx = e.x + dir * 6; tz = e.z + (R.laneZ(L, e.x + dir * 2.5) - e.z) * 2; stop = 0.2; } }
  else { // the middle island: up the ramp, or round the raised part
    const side = role === 0 ? 1 : -1, k = e.x * dir; if (zp === 0) { if (P.up && e.y < 1.5) { const rx = sx * 14.2; if (Math.abs(e.z) > 1.4 && Math.abs(e.x) < 13) { tx = rx; tz = Math.abs(e.x) > 8 && Math.abs(e.z) < 6 ? 0 : e.z; if (Math.abs(e.x) > 12.4) tz = 0; } else if (Math.abs(e.z) > 1.4) { tx = e.x; tz = 0; } else { tx = sx * 4; tz = 0; } stop = 0.3; } else { tx = P.x; tz = P.z; stop = P.stop; if (Math.abs(e.x) < 8 && Math.abs(P.x) < 8 && e.z * P.z < 0 && e.y < 1.5) { tx = sx * 9.8; tz = e.z; } } }
    else if (e.y > 1.5) { tx = dir * 13; tz = Math.abs(e.x) < 3.4 && k < 0 ? 4.4 * side : 0; if (Math.abs(e.z) < 3 && k < 0) { tx = e.x; tz = 4.4 * side; } else if (k < 3) { tx = dir * 4; tz = e.z; } }
    else if (k < -8.5) { tx = -dir * 9.6; tz = 9.8 * side; if (Math.abs(e.z) < 3 && k > -12.4) tx = e.x; } else if (k < 9) { tx = dir * 10.5; tz = 9.8 * side; } else if (Math.abs(e.z - L) > 1.6) { tx = dir * 15; tz = L; } else { tx = dir * 22; tz = L; } stop = Math.min(stop, 0.4); }
  if (fort && Math.abs(tx - home.x) > 10) { if (Math.abs(e.z) > 1.1) { tx = sd * 59; tz = 0; if (Math.abs(e.x - sd * 60) > 3 && Math.abs(e.x) > 63) { tx = sd * 60.5; tz = e.z; } } else { tx = sd * 53; tz = 0; } stop = 0.3; }
  let dx = tx - e.x, dz = tz - e.z, dist = Math.hypot(dx, dz) || 1, mx = 0, mz = 0; if (dist > stop) { mx = dx / dist; mz = dz / dist; }
  // ---- who or what to shoot
  let aim = null; const foe = m.see, gap = Math.abs(e.x) > 16.5 && Math.abs(e.x) < 43.5; if (foe && foe.alive && !(m.aware > 0)) { const d = Math.hypot(foe.x - e.x, foe.z - e.z); aim = { x: foe.x + foe.vx * 0.05, y: foe.y + 1.25, z: foe.z + foe.vz * 0.05, d };
    if (d < 28 && !gap) { m.st = (m.st ?? 0) - dt; if (m.st <= 0) { m.st = 0.5 + Math.random() * 0.9; m.sd = Math.random() < 0.5 ? -1 : 1; } const fx = (foe.x - e.x) / d, fz = (foe.z - e.z) / d, pull = d > 15 ? 0.7 : d < 6 ? -0.7 : 0.15, k = m.goal === 'attack' && d > 12 ? 0.8 : 0.1; mx = mx * k - fz * m.sd * 0.8 + fx * pull; mz = mz * k + fx * m.sd * 0.8 + fz * pull; if (Math.random() < 0.008) I.jump = true; if (g.time - e.hurtAt < 0.3 && Math.random() < 0.05 * S.greed) I.dash = !gap; } }
  if (!aim && !g.setup && core) { const d = Math.hypot(core.x - e.x, core.z - e.z); if (d < 27) aim = { x: core.x, y: 1.9, z: core.z, d, siege: true }; }
  if (m.stuck > 0.4 && e.bump?.key && e.bump.team !== e.team) { const c = R.pieceCentre(e.bump); aim = { x: c[0], y: Math.min(c[1], e.y + 1.6), z: c[2], d: 3, siege: true }; }
  if (aim) {
    const ax = aim.x - e.x, ay = aim.y - (e.y + 1.85), az = aim.z - e.z, l = Math.hypot(ax, az), wy = Math.atan2(ax, az), wp = Math.atan2(ay, l), k = S.turn * dt; e.yaw += Math.max(-k, Math.min(k, ang(wy, e.yaw))); e.pitch += Math.max(-k, Math.min(k, wp - e.pitch));
    m.w = (m.w ?? 0) - dt; if (m.w <= 0) { m.w = 1.2 + Math.random(); const want = aim.siege ? [3, l < 9 ? 1 : 0, 0] : l < 11 ? [1, 0] : l > 34 ? [2, 0] : gap || Math.random() < 0.25 ? [3, 0] : [0]; g.setWeapon(e, want.find(i => e.owned[i]) ?? 0); } if (e.weapon === 3 && l < 3.5) g.setWeapon(e, e.owned[1] ? 1 : 0);
    if (Math.abs(ang(wy, e.yaw)) < 0.09 && Math.abs(wp - e.pitch) < 0.12 && !g.setup) { m.burst = (m.burst ?? 0) - dt; if (m.burst < -1.1 - S.greed) m.burst = 0.25 + (1 - S.greed) * 0.8; if (m.burst <= 0) I.fire = true; }
  } else { if (Math.hypot(mx, mz) > 0.1) e.yaw += Math.max(-4 * dt, Math.min(4 * dt, ang(Math.atan2(mx, mz), e.yaw))); else e.yaw += Math.sin(g.time * 0.5 + e.slot) * dt * 0.5; e.pitch *= 0.95; if (e.ammo[e.weapon] < R.WEAPONS[e.weapon].mag * 0.5) I.reload = true; }
  // ---- steering: go round cover, hop low things, bridge gaps, never walk off
  const want = Math.hypot(mx, mz) > 0.2; if (want) { const l = Math.hypot(mx, mz); mx /= l; mz /= l; if (m.av > 0) { m.av -= dt; [mx, mz] = [mx * 0.3 - mz * m.as, mz * 0.3 + mx * m.as]; } if (e.bump && e.bump.b[1] - e.y < 2.75) I.jump = true; else if (e.bump && !e.bump.key && !(m.av > 0)) { m.av = 0.6; m.as = m.last === e.bump ? -(m.as || 1) : Math.random() < 0.5 ? -1 : 1; m.last = e.bump; } else if (e.bump?.key && e.bump.team === e.team && !(m.av > 0)) { m.av = 0.5; m.as = Math.random() < 0.5 ? -1 : 1; } }
  if (I.jump && e.jumps === 1 && e.vy > 1) I.jump = false; const sp = Math.hypot(e.vx, e.vz); m.stuck = want && sp < 1.6 ? (m.stuck || 0) + dt : Math.max(0, (m.stuck || 0) - dt * 2);
  const on = (x, z) => g.build.floor(x, z);
  if (e.y > -1) { const ok = (a, b, r) => on(e.x + a * r, e.z + b * r); if (want && !(ok(mx, mz, 1.1) && ok(mx, mz, 2.2))) { const spot = !e.ground ? null : Math.abs(mx) > 0.7 ? g.bridgeSpot(e, Math.sign(mx), 0, 5) : !R.MAP.dais && Math.abs(mz) > 0.7 && Math.abs(e.x) < 16 ? g.bridgeSpot(e, 0, Math.sign(mz), 5) : null; m.lay = (m.lay ?? 0) - dt; if (spot && m.lay <= 0 && m.goal !== 'hold' && !g.setup) { m.lay = 0.28 + (1 - S.greed) * 0.3; g.place(e, R.BRIDGE, spot[0], spot[1], 0, 0); } if (gap) { const c = R.Z0 + (R.cellAt(0, e.z)[1] + 0.5) * R.CELL; mz = Math.max(-1, Math.min(1, c - e.z)); } if (!ok(mx, mz, 1.1)) { if (ok(mx, 0, 1.3)) mz = 0; else if (ok(0, mz, 1.3)) mx = 0; else mx = mz = 0; } I.jump = false; } }
  else { const c = [home, away, { x: 0, z: 0 }].sort((a, b) => Math.hypot(a.x - e.x, a.z - e.z) - Math.hypot(b.x - e.x, b.z - e.z))[0], l = Math.hypot(c.x - e.x, c.z - e.z); mx = (c.x - e.x) / l; mz = (c.z - e.z) / l; I.jump = e.jumps < 2; }
  if (!e.ground && !on(e.x + e.vx * 0.4, e.z + e.vz * 0.4)) { // knocked off: steer back over solid ground
    let b = null, bd = 99; for (let a = 0; a < 8; a++) for (const r of [2, 4, 6]) { const x = Math.sin(a * 0.785) * r, z = Math.cos(a * 0.785) * r; if (r < bd && on(e.x + x, e.z + z)) { bd = r; b = [x / r, z / r]; } } if (b) { [mx, mz] = b; if (e.vy < -1 && e.jumps < 2 && Math.random() < 0.3 + S.greed * 0.5) I.jump = !e.held; if (e.jumps >= 2 && e.vy < -2 && Math.random() < 0.1 * S.greed) I.dash = true; } }
  I.mx = mx; I.mz = mz;
}
