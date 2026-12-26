// Plays online matches between simulated players on a slow pretend network. Run: node tools/test-net.mjs
import assert from 'assert'; import '../sim.js'; import '../looks.js'; import '../net.js'; import './mock-room.js';
const { Net } = globalThis.CastleNet, M = globalThis.makeMockRooms(80), DT = 1 / 30;
const all = [];
const player = (id, team, cls = 'knight', lvl = 1) => { const u = { id, began: 0, ev: [], who: { name: id, cls, lvl, team } }; u.lobby = M.page(id); u.net = new Net(u.lobby, { begin(s) { u.began++; u.sim = s; }, changed() {} }, () => M.clock.t); all.push(u); return u; };
const run = (secs, each) => { for (let t = 0; t < secs; t += DT) { M.run(DT); each?.(t); for (const u of all) if (!u.asleep) { if (Math.random() < 4 * DT) u.net.poll(); if (u.net.sim && u.sim === u.net.sim) { u.net.step(DT); u.ev.push(...u.net.sim.events.splice(0)); } } } };
const mine = u => u.net.sim.player;

const a = player('ann', 'red', 'attacker', 3), b = player('bob', 'blue', 'speedster', 1), c = player('cat', 'red');
await a.net.open('', a.who, { mode: 'collect', map: 'snow' }); run(0.5);
assert.equal(b.net.games()[0].code, a.net.code, 'open games are listed');
await b.net.open(a.net.code.toLowerCase(), b.who); run(2);
assert.equal(a.net.players().length, 2); assert(!b.net.host && b.net.setup.map === 'snow');
a.net.start(); run(2);
assert(a.began === 1 && b.began === 1); assert(mine(a).team === 'red' && mine(b).team === 'blue' && mine(b).cls === 'speedster');
assert.equal(a.sim.fighters.filter(f => f.bot).length, 6, 'bots fill the empty places');
for (const u of [a, b]) u.net.sim.think = () => {}; for (const f of a.sim.fighters) f.in = { x: 0, z: 0, attack: false, jump: false };

const z0 = mine(b).z; mine(b).in.z = 1; run(0.9); mine(b).in.z = 0; run(1);
const seen = a.sim.fighters[mine(b).id]; assert(Math.abs(mine(b).z - z0) > 12, 'moves at once at double speed'); assert(Math.hypot(seen.x - mine(b).x, seen.z - mine(b).z) < 0.3, 'the host sees the same place');

{ // Bob fights Ann over the network
  const A = mine(a); A.x = mine(b).x - 1.5; A.z = mine(b).z; A.shield = 0; run(0.5);
  for (let i = 0; i < 3; i++) { mine(b).in.attack = true; run(DT); mine(b).in.attack = false; run(0.8); }
  assert(A.dead > 0, 'three hits beat the other player'); assert(b.ev.some(e => e.t === 'defeat' && e.f === mine(b)), 'Bob is told he did it'); assert.equal(mine(b).kills, 1);
  run(6); assert(A.dead <= 0 && A.hp === 100); assert(b.sim.fighters[A.id].dead <= 0.02, 'everyone sees the return'); }

{ // Ann (level 3 attacker) collects in 5 s and Bob's page shows it
  const k = a.sim.castles.find(k => k.team === 'blue'); mine(a).x = k.x - 11; mine(a).z = k.z; mine(a).dead = 0; a.sim.fighters.forEach(f => { if (f.bot) f.dead = 1e9; });
  run(6); assert(k.collected && b.sim.castles[a.sim.castles.indexOf(k)].collected); assert(b.ev.some(e => e.t === 'collected')); }

{ // Bob becomes an archer: his arrow is seen by both and hurts Ann
  const A = mine(a), S = a.sim, f = S.fighters[mine(b).id]; f.cls = 'archer'; f.lvl = 3; A.dead = 0; A.hp = 100; A.shield = 0; A.hurt = 0; A.x = 0; A.z = 0; mine(b).x = f.tx = f.x = 9; mine(b).z = f.tz = f.z = 1; run(0.6);
  b.ev.length = 0; mine(b).in.attack = true; run(DT); mine(b).in.attack = false; let shown = false; run(0.9, () => { shown ||= b.net.sim.shots.length > 0; }); assert(shown, 'arrow drawn for the shooter'); assert(A.hp < 60, 'arrow hurts over the network: ' + A.hp); assert(b.ev.some(e => e.t === 'hit')); }
await c.net.open(a.net.code, c.who); run(3); assert.equal(c.began, 1, 'a late friend drops straight in'); assert(mine(c).team === 'red' && !a.sim.fighters[mine(c).id].bot);

{ // the host's phone goes to sleep
  const before = b.net.sim.castles.map(k => k.collected).join(); a.asleep = true; a.lobby.silence(true); run(9);
  const hosts = [b, c].filter(u => u.net.host); assert.equal(hosts.length, 1, 'exactly one takes over');
  assert.equal(hosts[0].net.sim.castles.map(k => k.collected).join(), before, 'the score carries on'); const t = hosts[0].net.sim.time; run(2); assert(hosts[0].net.sim.time > t + 1.5);
  const cl = [b, c].find(u => !u.net.host); assert(Math.abs(cl.net.sim.time - hosts[0].net.sim.time) < 0.5, 'the other follows');
  a.asleep = false; a.lobby.silence(false); run(4); assert(!a.net.host, 'the old host comes back as a player'); assert(a.net.sim.player.owner === 'ann'); }

{ // finish, everyone hears it, then a second match
  const h = all.find(u => u.net.host); h.net.sim.winner = 'red'; h.net.sim.events.push({ t: 'win' }); run(1);
  assert(all.every(u => u.net.sim.winner === 'red')); all.forEach(u => u.net.toWaiting()); run(2); assert(all.every(u => u.net.phase === 'wait'));
  const n = all.map(u => u.began); h.net.setSetup({ mode: 'king', map: 'desert' }); h.net.start(); run(2); assert(all.every((u, i) => u.began === n[i] + 1 && u.net.sim.mode === 'king' && u.net.sim.map === 'desert' && u.net.sim.castles.length === 7)); }

{ // junk from a broken or cheating page must not crash anyone
  const h = all.find(u => u.net.host), o = all.find(u => !u.net.host);
  for (const i of [null, 'x', [], [NaN, 1e99, {}, [], 'a', null, -1], [1, 2, 3], { length: 7 }]) { o.net.say({ i, pl: { n: '<img src=x onerror=1>\u202e', c: '__proto__', l: 99, t: 7, a: 'z' } }); run(0.3); }
  for (const s of ['x', { f: 1 }, { f: [], c: [], sc: [] }, { f: Array(8).fill(null), c: Array(7).fill('q'), sc: [{}, null], m: h.net.match }, { f: Array(8).fill([]), c: Array(7).fill([]), sc: [], m: h.net.match }]) { o.net.hear(s); }
  run(1); assert(h.net.sim.fighters.every(f => isFinite(f.x) && isFinite(f.z) && f.name.length <= 14)); }

{ // eight people, longest names: still fits in one message
  for (let i = 0; i < 6; i++) { const u = player('extra-peer-label-' + i, i % 2 ? 'red' : 'blue', 'banker', 3); u.who.name = '🏰'.repeat(7); await u.net.open(all.find(u => u.net.host).net.code, u.who); }
  for (const u of all) u.net.setWho({ look: '7.9.9.7.7.8.4.4.4', ab: 'build' });
  run(4); const h = all.find(u => u.net.host); assert.equal(h.net.sim.fighters.filter(f => f.owner).length, 8, 'eight seats, ninth waits'); }
{ // abilities, falling, tower captures and designs travel too (a fresh pair of players on Sky Islands)
  all.length = 0; const d = player('dan', 'red'), e = player('eve', 'blue'); d.who.ab = 'build'; e.who.ab = 'pulse'; e.who.look = '1.2.3.0.0.8.1.4.2'; await d.net.open('', d.who, { mode: 'towers', map: 'sky' }); run(0.5); await e.net.open(d.net.code, e.who); run(2); d.net.start(); run(2);
  for (const u of all) u.net.sim.think = () => {}; const D = mine(d), E = mine(e), S = d.net.sim, eve = S.fighters[E.id]; S.fighters.forEach(f => { if (f.bot) f.dead = 1e9; f.in = { x: 0, z: 0 }; }); eve.shield = D.shield = 0;
  assert.equal(eve.look, '1.2.3.0.0.8.1.4.2'); assert.equal(e.net.sim.fighters[E.id].ab, 'pulse'); assert.equal(d.net.sim.castles.length, 5);
  D.x = -30; D.z = 0; D.yaw = 1; D.acd = 0; D.in.use = true; run(DT); D.in.use = false; run(0.4); assert(e.net.sim.things.length === 1 && e.net.sim.things[0].k === 'wall', 'the wall shows on both'); assert(e.ev.some(v => v.t === 'use' && v.f.id === D.id));
  E.x = eve.x = eve.tx = -30; E.z = eve.z = eve.tz = 4; D.hp = 100; const x0 = Math.hypot(D.x + 30, D.z - 4); run(0.5); E.acd = eve.acd = 0; E.in.use = true; run(0.9); assert(D.hp < 90 && Math.hypot(D.x - E.x, D.z - E.z) > x0 + 2, 'a shockwave from far away pushes: ' + D.hp);
  D.x = -30; D.z = 0; D.px = D.pz = 0; E.x = eve.x = eve.tx = 0; E.z = eve.z = eve.tz = 4.5; run(9); assert(S.castles[2].holder === 'blue' && e.net.sim.castles[2].holder === 'blue' && S.score.blue === 2 && e.net.sim.score.blue === 2, 'a tower is taken by someone far away');
  E.x = eve.x = eve.tx = 0; E.z = eve.z = eve.tz = 30; run(0.3); E.in.z = 1; run(1.9); E.in.z = 0; assert(E.dead > 0 && e.ev.some(v => v.t === 'fell'), 'falling through a gap counts'); run(4); assert(E.dead <= 0 && E.y > -1, 'and you come back'); }
console.log('online ok. Biggest message', M.page.max, 'of 4096 characters');
