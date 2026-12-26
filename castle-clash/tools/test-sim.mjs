// Checks the rules and plays bot-only matches. Run: node tools/test-sim.mjs
import assert from 'assert';
import '../sim.js';
const { LEVELS, Sim, CFG, CLASSES, MAPS, MODES, ABILITIES, TOWER, RUSH, VOID, stats } = globalThis.CastleSim;
const alone = (team, cls, lvl) => { const s = new Sim(team, null, cls, lvl); s.fighters.forEach(f => { if (f.bot) f.dead = 1e9; }); return s; };
const DT = 1 / 60;

let s = alone('blue'), c = s.castles.find(c => c.team === 'red'), p = s.player;
p.x = c.x + 12; p.z = c.z; let t = 0;
while (!c.collected && t < 60) { s.step(DT); t += DT; }
assert(Math.abs(t - 30) < 0.1, 'castle takes 30 s, took ' + t);

for (const [cls, want] of [['knight', [30, 22, 15]], ['attacker', [15, 10, 5]], ['medic', [30, 30, 30]], ['speedster', [30, 30, 30]], ['banker', [30, 30, 30]]]) want.forEach((secs, i) => {
  const s = alone('blue', cls, i + 1), c = s.castles.find(c => c.team === 'red'), p = s.player; p.x = c.x + 12; p.z = c.z; let t = 0;
  while (!c.collected && t < 60) { s.step(DT); t += DT; }
  assert(Math.abs(t - secs) < 0.1, `${cls} level ${i + 1} takes ${secs} s, took ${t}`);
});
const run = (cls, lvl) => { const s = alone('blue', cls, lvl), p = s.player; p.x = 20; p.z = 0; p.in.x = -1; for (let i = 0; i < 60; i++) s.step(DT); return 20 - p.x; };
const normal = run('knight', 1);
for (const [cls, lvl, k] of [['speedster', 1, 2], ['speedster', 2, 2.25], ['speedster', 3, 2.5], ['knight', 2, 1.25], ['knight', 3, 1.5]]) assert(Math.abs(run(cls, lvl) / normal - k) < 0.001, cls + lvl + ' speed');
assert.deepEqual([1, 2, 3].map(l => stats('banker', l).coins), [20, 25, 30]); assert.equal(stats('knight', 3).coins, 15);
{ // level 3 medic: a teammate goes from almost nothing to full in 10 s
  const s = alone('blue', 'medic', 3), p = s.player, pal = s.fighters[5]; s.think = () => {}; pal.dead = 0; pal.hp = 0.01; pal.hurt = -99; pal.x = p.x; pal.z = p.z + 4;
  let t = 0; while (pal.hp < 100 && t < 60) { s.step(DT); t += DT; }
  assert(Math.abs(t - 10) < 0.1, 'full heal took ' + t);
}

for (const [cls, heals] of [['medic', true], ['knight', false]]) {
  const s = alone('blue', cls), p = s.player, [pal, rival] = [s.fighters[5], s.fighters[0]]; s.think = () => {};
  for (const f of [pal, rival]) { f.dead = 0; f.hp = 20; f.hurt = -99; f.x = p.x; f.z = p.z + 4; } // hurt -99: no natural recovery
  for (let i = 0; i < 120; i++) s.step(DT);
  assert.equal(pal.hp > 29, heals, cls + ' heals teammate: ' + pal.hp); assert.equal(rival.hp, 20, 'never heals rivals');
}

s = alone('blue'); c = s.castles.find(c => c.team === 'blue'); p = s.player; p.x = c.x - 12; p.z = c.z;
for (let i = 0; i < 600; i++) s.step(DT);
assert.equal(c.progress, 0, 'own castle cannot be collected');

s = alone('red'); c = s.castles.find(c => c.team === 'blue'); p = s.player; p.x = c.x - 12; p.z = c.z;
const d = s.fighters.find(f => f.team === 'blue'); d.dead = 0; d.bot = false; d.x = c.x + 12; d.z = c.z;
for (let i = 0; i < 300; i++) s.step(DT);
assert.equal(c.progress, 0, 'defender blocks'); assert.equal(c.state, 'blocked');

s = alone('red'); p = s.player;
for (const c of s.castles.filter(c => c.team === 'blue')) { p.x = c.x - 12; p.z = c.z; for (let i = 0; i < 31 * 60; i++) s.step(DT); }
assert.equal(s.winner, 'red', 'three castles win');

s = alone('blue'); p = s.player; const foe = s.fighters[0]; s.think = () => {};
foe.dead = 0; foe.shield = 0; p.x = 0; p.z = 0; foe.x = -1.5; foe.z = 0; p.in.attack = true;
for (let i = 0; i < 100; i++) s.step(DT);
assert.equal(p.kills, 1, 'three sword hits beat a rival'); assert(foe.dead > 0);
for (let i = 0; i < 300; i++) s.step(DT);
assert(foe.dead <= 0 && foe.hp > 0, 'beaten fighters come back');

// scoring and special ground
{ const s = alone('blue'), k = new Sim('blue', null, 'knight', 1, { mode: 'king' }), p = k.player; k.fighters.forEach(f => { if (f.bot) f.dead = 1e9; }); p.x = 12; p.z = 0;
  let t = 0; while (!k.winner && t < 200) { k.step(DT); t += DT; } assert(k.winner === 'blue' && Math.abs(t - 90) < 0.1, 'king takes 90 s alone: ' + t);
  assert(s.castles.length === 6 && k.castles.length === 7); }
for (const map of ['snow', 'desert']) { const z = MAPS[map].zones[0], s = new Sim('blue', null, 'knight', 1, { map }), p = s.player; s.fighters.forEach(f => { if (f.bot) f.dead = 1e9; });
  p.x = z.x; p.z = z.z; p.in.x = 1; for (let i = 0; i < 30; i++) s.step(DT); assert(Math.abs((p.x - z.x) / (CFG.playerSpeed * 0.5) - z.k) < 0.01, map + ' ground speed'); }
{ const a = new Sim('red', null, 'knight', 1, { mode: 'king', map: 'snow' }); a.step(DT); const b = new Sim('red', JSON.parse(JSON.stringify(a.save()))); assert(b.mode === 'king' && b.map === 'snow' && b.castles.length === 7); }
for (const map in MAPS) for (const f of new Sim(null, null, 'knight', 1, { map }).fighters) { const x = f.x, z = f.z, s = new Sim(null, null, 'knight', 1, { map }); s.block(f); assert(f.x === x && f.z === z, map + ' start spots are clear'); }
// archer, wizard, guardian
const duel = (cls, lvl, d, foeCls, n = 1) => { const s = alone('blue', cls, lvl), p = s.player; s.think = () => {}; p.x = 0; p.z = 0; const foes = s.fighters.slice(0, n); foes.forEach((f, i) => { f.dead = 0; f.shield = 0; f.cls = foeCls; f.x = -d; f.z = i * 1.5; f.hurt = -99; f.in = { x: 0, z: 0 }; });
  p.in.attack = true; let hits = 0, hurt = 0, t = 0; while (!foes[0].dead && t < 20) { s.step(DT); t += DT; for (const e of s.events.splice(0)) if (e.t === 'hit' && e.o === foes[0]) { hits++; hurt = e.n; } } return { hits, hurt, beaten: foes.filter(f => f.dead > 0).length, left: foes[0].hp }; };
assert.deepEqual([1, 2, 3].map(l => duel('archer', l, 12, 'knight').hits), [4, 3, 2], 'arrows needed'); assert.equal(duel('archer', 1, 25, 'knight').hits, 0, 'too far to shoot');
assert.deepEqual([1, 2, 3].map(l => duel('wizard', l, 8, 'knight', 3).hits), [4, 3, 2], 'blasts needed'); assert.equal(duel('wizard', 1, 8, 'knight', 3).beaten, 3, 'a blast hits the whole group'); assert.equal(duel('archer', 1, 8, 'knight', 3).beaten, 1, 'an arrow hits one');
assert.deepEqual([duel('knight', 1, 1.5, 'guardian').hurt, duel('knight', 1, 1.5, 'knight').hurt], [17, 34], 'a guardian takes half damage');
{ const s = new Sim('blue', null, 'archer', 3), c = s.castles[0], a = { x: c.x - 12, z: c.z }, b = { x: c.x + 12, z: c.z }; assert(!s.clear(a, b), 'no shooting through castles'); }
// abilities
const at = (map, mode, ab, team = 'blue') => { const s = new Sim(team, null, 'knight', 1, { map, mode, ab }); s.trees = []; s.fighters.forEach(f => { if (f.bot) f.dead = 1e9; }); return s; };
const go = (s, t) => { const ev = []; for (let k = 0; k < t; k += DT) { s.step(DT); ev.push(...s.events.splice(0)); } return ev; };
const rival = (s, x, z) => { const o = s.fighters.find(f => f.team !== s.player.team); Object.assign(o, { dead: 0, shield: 0, x, z, y: 0, hp: 100 }); s.think = () => {}; o.in = { x: 0, z: 0 }; return o; };
{ const s = at('meadow', 'battle', 'dash'), p = s.player; p.x = 0; p.z = 0; p.yaw = 0; p.in.use = true; const ev = go(s, 0.4); assert(p.z > 6 && p.z < 8, 'dash length ' + p.z); assert(ev.some(e => e.t === 'use') && p.uses === 1); go(s, 1); assert.equal(p.uses, 1, 'has to recharge'); go(s, ABILITIES.dash.wait); assert.equal(p.uses, 2); }
{ const s = at('meadow', 'battle', 'build'), p = s.player; p.x = 0; p.z = 0; p.yaw = 0; p.in.use = true; go(s, 0.1); p.in.use = false; assert.equal(s.things.length, 1); p.in.z = 1; go(s, 2); assert(p.z < 2, 'a wall stops people'); go(s, ABILITIES.build.life); assert.equal(s.things.length, 0); assert(p.z > 5, 'and goes away again'); }
{ const s = at('meadow', 'battle', 'pulse'), p = s.player, o = rival(s, 0, 4); p.x = 0; p.z = 0; p.in.use = true; go(s, 1); assert(o.hp <= 100 - ABILITIES.pulse.damage && o.hp > 0 && o.z > 7, 'pushed back'); }
{ const s = at('meadow', 'battle', 'shield'), p = s.player, o = rival(s, 0, 6); p.shield = 0; p.x = 0; p.z = 0; p.in.use = true; go(s, 0.1); assert(s.safe(p, o), 'safe from outside'); o.z = 2; assert(!s.safe(p, o), 'not from inside'); }
// towers: take one, take it back, and the home tower
{ const s = at('meadow', 'towers'), c = s.castles.find(c => !c.holder), p = s.player; assert.equal(s.castles.length, 5); p.x = c.x + 4; p.z = c.z; const ev = go(s, 40); assert.equal(c.holder, 'blue'); assert(ev.some(e => e.t === 'taken') && s.score.blue === 2 && s.score.red === 1); go(s, 150); assert.equal(s.winner, 'blue', 'most towers when the time is up'); }
{ const s = at('meadow', 'towers'); const ev = go(s, 185); assert(!s.winner && s.extra && ev.some(e => e.t === 'extra'), 'a draw plays on'); s.player.kills = 1; go(s, 60); assert.equal(s.winner, 'blue', 'then the rivals beaten decide'); }
{ const s = at('meadow', 'siege'), c = s.castles.find(c => c.team === 'red'), p = s.player; p.x = c.x + 3.4; p.z = c.z; go(s, 1); assert.equal(s.score.blue, 0); p.in.attack = true; go(s, 5); p.in.attack = false; assert(s.score.blue > 0 && s.score.red === 0, 'damage counts'); go(s, 236); assert.equal(s.winner, 'blue'); }
// the new maps: falling, swimming, jump pads, switches
{ const s = at('sky', 'battle'), p = s.player, h = MAPS.sky.holes[0]; p.x = h.x; p.z = h.z; const ev = go(s, 4); assert(ev.some(e => e.t === 'fell'), 'fell through'); assert.equal(s.ground(h.x, h.z), VOID); go(s, 10); assert(p.dead <= 0 && p.y > -1, 'and came back'); }
{ const s = at('river', 'battle'), p = s.player; p.x = 0; p.z = 26; go(s, 3); assert(p.y < -1.5 && s.wet(p), 'under water'); p.in.x = 1; p.in.jump = true; go(s, 6); assert(p.x > MAPS.river.river.half && p.y > -0.1, 'climbed out'); }
{ const s = at('temple', 'battle'), p = s.player, d = MAPS.temple.pads[0]; p.x = d.x; p.z = d.z; p.in.x = 1; p.in.z = 0; const ev = go(s, 0.6); assert(ev.some(e => e.t === 'pad') && p.y > 2, 'flying');
  const q = MAPS.temple.switches[0], t = at('temple', 'battle'); t.player.x = q.x; t.player.z = q.z; const e2 = go(t, 0.1); assert(e2.some(e => e.t === 'switch') && t.rush.blue > RUSH.time - 1 && t.rush.red === 0); }
// difficulty: only the computer rivals change, never your own team
assert.deepEqual(Object.values(LEVELS).map(l => l.coins), [15, 25, 35, 100]);
{ const L = ['easy', 'medium', 'hard', 'impossible'].map(level => { const s = new Sim('blue', null, 'knight', 1, { mode: 'battle', level }), p = s.player, o = s.fighters.find(f => f.team === 'red' && f.cls === 'knight'), m = s.fighters.find(f => f.team === 'blue' && f.bot); o.shield = p.shield = 0;
    s.strike(o, p, 34, 0, 0); s.strike(p, o, 34, 0, 0); assert(Math.abs(s.power(m) - CFG.botDamage / CFG.playerDamage) < 1e-9 && m.lvl === 1, 'team mates stay the same'); assert.equal(new Sim('blue', JSON.parse(JSON.stringify(s.save()))).level, level); return [100 - p.hp, 100 - o.hp]; });
  for (let i = 1; i < 4; i++) assert(L[i][0] > L[i - 1][0] && L[i][1] < L[i - 1][1], 'each level hits harder and falls slower'); assert(Math.abs(L[0][0] - 13) < 1e-9 && L[0][1] === 34);
  assert.equal(new Sim('red', null, 'knight', 1, { level: 'constructor' }).level, 'easy'); const b = new Sim(null, null, 'knight', 1, { level: 'impossible' }); assert(b.fighters.every(f => f.lvl === 1 && b.power(f) < 0.4), 'online stays fair'); }
console.log('rules ok');

// bot-only matches. "node tools/test-sim.mjs king snow" plays one pairing 60 times; "king" every map 12 times; with no names, everything.
const [onlyMode, onlyMap] = process.argv.slice(2);
for (const mode in MODES) for (const map in MAPS) {
  if ((onlyMode && mode !== onlyMode) || (onlyMap && map !== onlyMap)) continue;
  const wins = { red: 0, blue: 0, none: 0 }, times = [], N = onlyMap ? 60 : 12; let stuck = 0;
  for (let g = 0; g < N; g++) {
    const s = new Sim(null, null, 'knight', 1, { mode, map });
    while (!s.winner && s.time < 1200) { s.step(1 / 30); for (const f of s.fighters) if (f.ai.stuck > 1.5) stuck++; s.events.length = 0; }
    wins[s.winner ?? 'none']++; times.push(Math.round(s.time));
  }
  times.sort((a, b) => a - b); console.log(mode, map, wins, 'seconds min/median/max', times[0], times[N >> 1], times[N - 1], 'stuck', stuck);
}
