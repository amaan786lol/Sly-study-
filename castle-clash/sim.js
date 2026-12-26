// Game rules, with no drawing code. Works in the page and in Node (tools/test-sim.mjs).
{
const CFG = {
  drainTime: 75,        // seconds for a full castle to drain once nobody is collecting it
  ring: 15, castleHalf: 8, slab: 9, slabH: 0.15,
  halfX: 74, halfZ: 50,
  respawn: 5, playerSpeed: 7.6, botSpeed: 6.4,
  playerDamage: 34, botDamage: 13, reach: 2.7,
  teamSize: 4,
};
// Classes the player can pick, with three levels each. The page keeps the coins; these are the rules and prices.
// price: coins to reach that level. collect: seconds per castle. speed: times normal. heal: health a second. coins: per win.
// damage: health per hit. range: how far shots reach (0 = sword). splash: shots also hit everyone this close. wait: seconds between hits. armor: share of damage taken.
const BASE = { collect: 30, speed: 1, heal: 0, coins: 15, damage: 34, range: 0, splash: 0, wait: 0.48, armor: 1 };
const CLASSES = {
  knight: { name: 'Knight', about: 'A solid all-rounder', levels: [{ price: 0 }, { price: 20, collect: 22, speed: 1.25 }, { price: 30, collect: 15, speed: 1.5 }] },
  medic: { name: 'Medic', about: 'Heals teammates close by', levels: [{ price: 30, heal: 5 }, { price: 20, heal: 100 / 15 }, { price: 30, heal: 10 }] },
  attacker: { name: 'Attacker', about: 'Collects castles quickly', levels: [{ price: 39, collect: 15 }, { price: 25, collect: 10 }, { price: 40, collect: 5 }] },
  speedster: { name: 'Speedster', about: 'Runs much faster', levels: [{ price: 45, speed: 2 }, { price: 25, speed: 2.25 }, { price: 40, speed: 2.5 }] },
  archer: { name: 'Archer', about: 'Shoots arrows from far away', levels: [{ price: 35, range: 15, damage: 25, wait: 0.75 }, { price: 25, range: 18, damage: 34, wait: 0.75 }, { price: 40, range: 21, damage: 50, wait: 0.75 }] },
  guardian: { name: 'Guardian', about: 'Heavy armor, very hard to beat', levels: [{ price: 45, armor: 0.5, speed: 0.9 }, { price: 25, armor: 0.35, speed: 0.95 }, { price: 40, armor: 0.2 }] },
  wizard: { name: 'Wizard', about: 'Magic blasts that hit a whole group', levels: [{ price: 50, range: 11, splash: 3.5, damage: 25, wait: 1 }, { price: 30, range: 12, splash: 4.5, damage: 34, wait: 1 }, { price: 45, range: 13, splash: 5.5, damage: 50, wait: 1 }] },
  banker: { name: 'Banker', about: 'Earns more for every win', levels: [{ price: 25, coins: 20 }, { price: 20, coins: 25 }, { price: 30, coins: 30 }] },
};
// Abilities: one each, used with its own button. wait: seconds until it is ready again. price: coins in the shop.
const ABILITIES = {
  dash: { name: 'Dash', price: 0, wait: 6, about: 'Zoom forward in a flash' },
  build: { name: 'Build', price: 25, wait: 11, life: 9, half: 2.4, about: 'Raise a wall that blocks rivals and shots' },
  shield: { name: 'Shield', price: 30, wait: 15, life: 5, r: 3.8, about: 'A bubble that keeps your team safe' },
  pulse: { name: 'Shockwave', price: 35, wait: 12, r: 8, damage: 20, about: 'Rings that knock every rival back' },
};
const BOT_ABILITY = ['dash', 'build', 'shield', 'pulse'];
// How good the rivals are when you play the computer. coins: for a win. damage, speed: times normal. armor: share of damage they take. wait: seconds between hits, times normal.
// pierce: heavy armor cannot block more than this lets it. lvl: the level of their heroes. back: seconds until a beaten rival returns. pace: how fast they drive in Fort Rally.
const LEVELS = {
  easy: { name: 'Easy', coins: 15, damage: 1, speed: 1, armor: 1, wait: 1, lvl: 1, back: 5, pace: 0, about: 'Relaxed rivals. A good place to start.' },
  medium: { name: 'Medium', coins: 25, damage: 1.25, speed: 1.05, armor: 0.85, wait: 0.95, lvl: 1, back: 5, pace: 0.02, about: 'Rivals hit harder and run a little faster.' },
  hard: { name: 'Hard', coins: 35, damage: 1.4, speed: 1.08, armor: 0.76, wait: 0.9, lvl: 1, back: 5, pace: 0.032, about: 'Quick, tough rivals. Bring your best hero.' },
  impossible: { name: 'Impossible', coins: 100, damage: 1.6, speed: 1.14, armor: 0.62, wait: 0.82, lvl: 2, back: 4, pace: 0.055, pierce: 0.4, about: 'Level 2 rivals at full power. Very, very hard to win.' },
};
const HEAL_RANGE = 8;
const BOT_CLASS = ['knight', 'archer', 'medic', 'guardian']; // computer players: the same four on each team
const stats = (cls, lvl = 1) => ({ ...BASE, ...(CLASSES[cls] || CLASSES.knight).levels[lvl - 1] });
const TEAMS = ['red', 'blue'];
const other = t => (t === 'red' ? 'blue' : 'red');
// Maps. layout: blue's castles (red's are mirrored). zones: ground that changes your speed, k times normal.
const MAPS = {
  meadow: { name: 'Green Meadow', layout: [[36, -32], [55, 0], [36, 32]], spawnX: 31, guardX: 30, zones: [] },
  snow: { name: 'Frozen Pass', layout: [[56, -33], [36, 0], [56, 33]], spawnX: 57, guardX: 20,
    zones: [{ x: 0, z: -30, r: 13, k: 1.4, kind: 'ice' }, { x: 0, z: 30, r: 13, k: 1.4, kind: 'ice' }] },
  desert: { name: 'Desert Dunes', layout: [[44, -35], [44, 0], [44, 35]], spawnX: 61, guardX: 23,
    zones: [{ x: 9, z: -27, r: 9, k: 0.5, kind: 'sand' }, { x: -9, z: 27, r: 9, k: 0.5, kind: 'sand' }] },
  // holes: gaps you can fall through. void: the edge of the map is a drop too.
  sky: { name: 'Sky Islands', layout: [[44, -33], [48, 0], [44, 33]], spawnX: 62, guardX: 27, zones: [], void: true,
    holes: [[20, -23, 9], [20, 23, 9], [-20, -23, 9], [-20, 23, 9], [0, -39, 9], [0, 39, 9]].map(([x, z, r]) => ({ x, z, r })) },
  river: { name: 'River Run', layout: [[44, -33], [54, 0], [44, 33]], spawnX: 31, guardX: 27, zones: [], river: { half: 9, isle: 17, deep: 3.2, bridges: [-32, 32], wide: 3.2 } },
  temple: { name: 'Temple Leap', layout: [[46, -33], [54, 0], [46, 33]], spawnX: 32, guardX: 28, zones: [], void: true,
    holes: [[20, -20, 7], [20, 20, 7], [-20, -20, 7], [-20, 20, 7]].map(([x, z, r]) => ({ x, z, r })),
    pads: [-20, 20].flatMap(z => [-29, -11, 11, 29].map(x => ({ x, z }))), switches: [{ x: 0, z: -32 }, { x: 0, z: 32 }] },
};
// Five small towers for Tower Rush. The first two are the teams' home towers, also used in Home Tower.
const TOWERS = [[-50, 0, 'red'], [50, 0, 'blue'], [0, 0], [38, -32], [-38, 32]], TOWER = { half: 2.2, ring: 7, hp: 1500, take: 8 };
// Big versions of the maps: everything further apart, and more fighters. Gaps, rivers and jump pads keep their size so every jump still works.
const SIZES = { normal: { name: 'Normal', k: 1, team: 4 }, big: { name: 'Big', k: 1.5, team: 6 } };
// With six in a team, one player counts for less, so the rivals are a little softer to keep each difficulty feeling the same. Impossible stays impossible.
const EASED = {}; for (const id in LEVELS) { const l = LEVELS[id]; e = { easy: 1, medium: 0.55, hard: 0.35, impossible: 0 }[id]; EASED[id] = { ...l, damage: l.damage * (1 - 0.2 * e), armor: l.armor * (1 + 0.25 * e), wait: l.wait * (1 + 0.1 * e) }; }
const LANDS = {}; for (const size in SIZES) {
  const { k } = SIZES[size], at = o => ({ ...o, x: o.x * k, z: o.z * k }); LANDS[size] = {};
  for (const id in MAPS) {
    const m = MAPS[id], holes = m.holes?.map(at);
    LANDS[size][id] = { ...m, k, halfX: CFG.halfX * k, halfZ: CFG.halfZ * k, towers: TOWERS.map(([x, z, t]) => [x * k, z * k, t]), layout: m.layout.map(([x, z]) => [x * k, z * k]), spawnX: m.spawnX * k, guardX: m.guardX * k, zones: m.zones.map(z => ({ ...at(z), r: z.r * (1 + (k - 1) * 0.6) })),
      ...(holes && { holes }), ...(m.river && { river: { ...m.river, bridges: m.river.bridges.map(z => z * k) } }), ...(m.switches && { switches: m.switches.map(at) }),
      ...(m.pads && { pads: m.pads.map(p => { const i = m.holes.reduce((b, h, i) => (Math.hypot(h.x - p.x, h.z - p.z) < Math.hypot(m.holes[b].x - p.x, m.holes[b].z - p.z) ? i : b), 0); return { x: holes[i].x + p.x - m.holes[i].x, z: holes[i].z + p.z - m.holes[i].z }; }) }) };
  }
}
const RUSH = { time: 10, wait: 25, speed: 1.2, damage: 1.3 }; // what the switch gives a team
const MODES = {
  collect: { name: 'Castle Collect', goal: 3, how: 'Stand in the circle around an enemy castle to collect it. Collect all three to win.' },
  battle: { name: 'Knight Battle', goal: 50, how: 'No collecting here, just sword fights. The first team to beat 50 rivals wins.' },
  king: { name: 'King of the Castle', goal: 90, how: 'One golden castle in the middle. Have more fighters in its circle than the other team to score. First to 90 points wins.' },
  towers: { name: 'Tower Rush', goal: 5, limit: 180, how: 'Five towers, three minutes. Stand by a tower to take it. The team with the most towers when time runs out wins.' },
  siege: { name: 'Home Tower', goal: 100, limit: 240, how: 'Break the other team\u2019s home tower before they break yours. Hit it or shoot it, and guard your own.' },
};
const NAMES = { red: ['Rowan', 'Garnet', 'Ember', 'Rusty', 'Poppy', 'Brick'], blue: ['Sky', 'Indigo', 'River', 'Denim', 'Misty', 'Finn'] };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const turn = (a, b, m) => { const d = Math.atan2(Math.sin(b - a), Math.cos(b - a)); return a + clamp(d, -m, m); };

// Height of the ground: 0 almost everywhere, lower in the river, and nothing at all (-99) over a gap.
const VOID = -99;
function height(map, x, z, y = 0) {
  if (map.void && (Math.abs(x) > map.halfX + 1 || Math.abs(z) > map.halfZ + 1)) return VOID;
  if (map.holes?.some(h => Math.hypot(x - h.x, z - h.z) < h.r)) return VOID;
  const w = map.river; if (!w || Math.abs(x) >= w.half) return 0;
  if (y > -1 && w.bridges.some(b => Math.abs(z - b) < w.wide)) return 0;
  return -w.deep * clamp((w.half - Math.abs(x)) / 2.5, 0, 1) * clamp((Math.hypot(x, z) - w.isle) / 2.5, 0, 1);
}
const taken = (map, x, z) => map.towers.some(([a, b]) => Math.hypot(x - a, z - b) < 9) || map.holes?.some(h => Math.hypot(x - h.x, z - h.z) < h.r + 2.5) || map.pads?.some(p => Math.hypot(x - p.x, z - p.z) < 5)
  || map.switches?.some(p => Math.hypot(x - p.x, z - p.z) < 5) || (map.river && Math.abs(x) < map.river.half + 2);
function makeTrees(map) {
  let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const out = [];
  for (let i = 0; i < 900 * map.k ** 2 && out.length < 46 * map.k ** 2; i++) {
    const x = -4 - rnd() * (map.halfX - 7), z = (rnd() * 2 - 1) * (map.halfZ - 3);
    if (Math.abs(z) < 7 || Math.hypot(x, z) < CFG.ring + 3 || (Math.abs(Math.abs(x) - map.spawnX - 1) < 8 && Math.abs(z) < 12)) continue;
    if (map.zones.some(o => Math.hypot(x - o.x, z - o.z) < o.r + 1.5 || Math.hypot(-x - o.x, -z - o.z) < o.r + 1.5)) continue;
    if (map.layout.some(([a, b]) => Math.hypot(Math.abs(x) - a, z - b) < CFG.ring + 2.5)) continue;
    if (taken(map, x, z) || taken(map, -x, -z)) continue;
    if (out.some(t => Math.hypot(t.x - x, t.z - z) < 5)) continue;
    const t = { x, z, r: 0.7, s: 0.8 + rnd() * 0.7, k: rnd() < 0.7 ? 'tree' : 'rock' };
    out.push(t, { ...t, x: -x, z: -z }); // mirrored, so neither side has an advantage
  }
  return out;
}

class Sim {
  constructor(playerTeam, saved, playerClass = 'knight', playerLevel = 1, setup = {}) {
    this.mode = MODES[saved?.mode || setup.mode] ? saved?.mode || setup.mode : 'collect';
    this.map = MAPS[saved?.map || setup.map] ? saved?.map || setup.map : 'meadow';
    this.size = Object.hasOwn(SIZES, saved?.size || setup.size) ? saved?.size || setup.size : 'normal';
    this.score = { red: 0, blue: 0 };
    this.trees = makeTrees(this.land);
    this.events = []; this.shots = []; this.things = []; this.nid = 0; this.rush = { red: 0, blue: 0 }; this.sw = (this.land.switches || []).map(() => 0);
    if (saved) { const { mode, map, size, ...rest } = saved; Object.assign(this, rest); return; }
    this.playerTeam = playerTeam;   // null = bots only
    this.level = Object.hasOwn(LEVELS, setup.level) ? setup.level : 'easy';
    this.time = 0; this.winner = null;
    this.castles = [];
    if (this.mode === 'towers') this.land.towers.forEach(([x, z, home], i) => this.castles.push({ team: null, tower: true, i, goal: true, holder: home || null, by: null, x, z, half: TOWER.half, ring: TOWER.ring, progress: 0, collected: false, state: 'idle' }));
    else if (this.mode === 'siege') this.land.towers.slice(0, 2).forEach(([x, z, team], i) => this.castles.push({ team, tower: true, i, goal: true, x, z, half: TOWER.half, ring: TOWER.ring, progress: 0, hot: 0, collected: false, state: 'idle' }));
    else for (const team of TEAMS) this.land.layout.forEach(([x, z], i) => this.castles.push({
      team, i, goal: this.mode === 'collect', // other modes keep these as scenery
      x: team === 'red' ? -x : x, z, progress: 0, collected: false, state: 'idle', attackers: 0, defenders: 0 }));
    if (this.mode === 'king') this.castles.push({ team: null, i: 0, goal: true, holder: null, x: 0, z: 0, progress: 0, collected: false, state: 'idle' });
    this.fighters = [];
    for (const team of TEAMS) for (let i = 0; i < SIZES[this.size].team; i++) {
      const f = { id: this.fighters.length, team, slot: i, name: NAMES[team][i], bot: !(team === playerTeam && i === 0), cls: BOT_CLASS[i % 4], lvl: playerTeam && team !== playerTeam ? LEVELS[this.level].lvl : 1, healing: 0, healed: 0,
        x: 0, z: 0, y: 0, vy: 0, yaw: 0, speed: 0, hp: 100, dead: 0, cd: 0, swing: 0, hurt: 99, kills: 0, shield: 0, swc: 0, sp: 0, by: -1, // swc, sp: how many swings and spawns so far (online play)
        ab: BOT_ABILITY[i % 4], acd: 5 + Math.random() * 8, uses: 0, dash: 0, px: 0, pz: 0, boost: false, look: '',
        in: { x: 0, z: 0, attack: false, jump: false, use: false }, ai: { t: 0, gx: 0, gz: 0, stuck: 0, side: 1, castle: -1, foe: -1 } };
      if (!f.bot) { f.name = 'You'; f.cls = playerClass; f.lvl = playerLevel; f.ab = ABILITIES[setup.ab] ? setup.ab : 'dash'; f.acd = 0; f.look = setup.look || ''; }
      this.spawn(f); this.fighters.push(f);
    }
  }
  boss(f) { return f.bot && this.playerTeam && f.team !== this.playerTeam ? (this.size === 'big' ? EASED : LEVELS)[this.level] || LEVELS.easy : LEVELS.easy; }
  get land() { return LANDS[this.size][this.map]; } // this map at this size
  get n() { return this.fighters.length / 2; } // fighters in a team
  save() { const { size, level, playerTeam, time, winner, castles, fighters, mode, map, score, things, nid, rush, sw } = this; return { size, level, playerTeam, time, winner, castles, fighters, mode, map, score, things, nid, rush, sw }; }
  get left() { const l = MODES[this.mode].limit; return l ? Math.max(0, l - this.time) : null; } // seconds on the clock
  wet(f) { return !!this.land.river && f.y < -0.7; }
  zone(f) { return this.land.zones.find(o => Math.hypot(f.x - o.x, f.z - o.z) < o.r); }
  get player() { return this.fighters[this.me] || this.fighters.find(f => !f.bot); }
  ground(x, z, y) {
    return this.castles.some(c => !c.tower && Math.max(Math.abs(x - c.x), Math.abs(z - c.z)) < CFG.slab) ? CFG.slabH : height(this.land, x, z, y);
  }
  spawn(f) {
    const s = f.team === 'red' ? -1 : 1;
    f.x = s * (this.land.spawnX + (f.slot % 2) * 3); f.z = s * (f.slot - (this.n - 1) / 2) * 3.2; f.y = 0; f.vy = 0;
    f.yaw = -s * Math.PI / 2; f.hp = 100; f.dead = 0; f.swing = 0; f.shield = 1.5; f.ai.t = 0; f.dash = f.px = f.pz = 0; f.boost = false; f.sp++;
  }
  step(dt) {
    if (this.winner) return;
    this.time += dt;
    this.flip = !this.flip; // take turns going first, so neither team always hits first
    for (const f of this.flip ? this.fighters : [...this.fighters].reverse()) {
      if (f.dead > 0) { f.dead -= dt; if (f.dead <= 0) { this.spawn(f); this.events.push({ t: 'spawn', f }); } continue; }
      if (f.bot) this.think(f, dt);
      if (!f.remote) this.move(f, dt); // people online move themselves
      if (f.y < -14) { f.hp = 0; f.dead = 3; f.swing = 0; f.speed = 0; f.by = -1; this.events.push({ t: 'fell', f }); continue; }
      f.acd -= dt;
      if (f.in.use && f.acd <= 0) this.use(f);
      this.fight(f, dt);
    }
    this.fly(dt);
    this.separate();
    this.heal(dt);
    this.switches(dt); this.age(dt);
    this.collect(dt);
    if (this.left === 0) this.timeUp();
  }
  timeUp() { // most towers, or the healthier home tower. A draw plays on until somebody gets ahead. After a minute more, the team with more rivals beaten wins
    let { red, blue } = this.score; if (red === blue && this.time > MODES[this.mode].limit + 60) for (const f of this.fighters) if (f.team === 'red') red += f.kills; else blue += f.kills;
    if (this.winner || red === blue) { if (!this.extra) { this.extra = true; this.events.push({ t: 'extra' }); } return; }
    this.winner = red > blue ? 'red' : 'blue'; this.events.push({ t: 'win' });
  }
  age(dt) { for (const o of this.things) o.t -= dt; this.things = this.things.filter(o => o.t > 0); for (const t of TEAMS) this.rush[t] = Math.max(0, this.rush[t] - dt); }
  switches(dt) {
    this.sw.forEach((cd, i) => {
      if (cd > 0) { this.sw[i] = Math.max(0, cd - dt); return; }
      const q = this.land.switches[i], f = this.fighters.find(f => f.dead <= 0 && f.y < 0.6 && Math.hypot(f.x - q.x, f.z - q.z) < 1.5);
      if (f) { this.sw[i] = RUSH.wait; this.rush[f.team] = RUSH.time; this.events.push({ t: 'switch', team: f.team, i }); }
    });
  }
  // ---- abilities ---- at: where it happened (people online say where they were)
  use(f, at = f, real = true) { // real = false: only for show
    const A = ABILITIES[f.ab], x = at.x, z = at.z, yaw = at.yaw; f.acd = A.wait; f.uses++;
    if (f.ab === 'dash') f.dash = 0.26;
    if (f.ab === 'build') this.things.push({ k: 'wall', id: ++this.nid * (real ? 1 : -1), team: f.team, x: x + Math.sin(yaw) * 2, z: z + Math.cos(yaw) * 2, yaw, t: A.life });
    if (f.ab === 'shield') this.things.push({ k: 'dome', id: ++this.nid * (real ? 1 : -1), team: f.team, x, z, yaw: 0, t: A.life });
    if (f.ab === 'pulse' && real) for (const o of this.fighters) {
      const dx = o.x - x, dz = o.z - z, d = Math.hypot(dx, dz) || 0.01;
      if (o.team === f.team || o.dead > 0 || o.shield > 0 || d > A.r || this.safe(o, f)) continue;
      this.shove(o, dx / d, dz / d); this.strike(f, o, A.damage, 0, 0);
    }
    this.events.push({ t: 'use', f, x, z, yaw });
  }
  shove(o, dx, dz) { o.px = dx * 22; o.pz = dz * 22; }
  safe(o, f) { return this.things.some(d => d.k === 'dome' && d.team === o.team && Math.hypot(o.x - d.x, o.z - d.z) < ABILITIES.shield.r && Math.hypot(f.x - d.x, f.z - d.z) > ABILITIES.shield.r); }
  move(f, dt) {
    const i = f.in, len = Math.hypot(i.x, i.z), k = len > 1 ? 1 / len : 1;
    const max = (f.bot ? CFG.botSpeed * this.boss(f).speed : CFG.playerSpeed) * stats(f.cls, f.lvl).speed * (f.swing > 0 ? 0.55 : 1) * (f.y < 0.3 ? this.zone(f)?.k ?? 1 : 1);
    const wet = this.wet(f); let vx = i.x * k * max, vz = i.z * k * max;
    if (wet) { vx *= 0.6; vz *= 0.6; } if (this.rush[f.team] > 0) { vx *= RUSH.speed; vz *= RUSH.speed; }
    if (f.boost) { const l = Math.hypot(vx, vz) || 1; vx *= 14.5 / l; vz *= 14.5 / l; }
    if (f.dash > 0) { f.dash -= dt; vx = Math.sin(f.yaw) * 27; vz = Math.cos(f.yaw) * 27; }
    f.speed = Math.hypot(vx, vz);
    if (f.speed > 0.2 && f.swing <= 0) f.yaw = turn(f.yaw, Math.atan2(vx, vz), 12 * dt);
    f.x += (vx + f.px) * dt; f.z += (vz + f.pz) * dt; const fade = Math.exp(-dt * 5); f.px *= fade; f.pz *= fade;
    const g = this.ground(f.x, f.z, f.y), on = f.y <= g + 0.01;
    if (i.jump && (on || wet)) { f.vy = wet ? 6 : 7.5; if (!f.bot) this.events.push({ t: 'jump', f }); }
    else if (on && !f.bot && f.speed > 3 && this.land.pads?.some(p => Math.hypot(f.x - p.x, f.z - p.z) < 1.7)) { f.vy = 13; f.boost = true; this.events.push({ t: 'pad', f }); }
    f.vy -= (wet ? 9 : 21) * dt; if (wet) f.vy = Math.max(f.vy, -3.5); f.y += f.vy * dt;
    if (f.y <= g && f.y > g - 3.6) { f.y = g; f.vy = 0; f.boost = false; } // further below than that: falling past the edge
    this.block(f);
  }
  block(f) {
    const e = this.land.void && !f.bot ? 6 : 0; f.x = clamp(f.x, -this.land.halfX - e, this.land.halfX + e); f.z = clamp(f.z, -this.land.halfZ - e, this.land.halfZ + e);
    for (const c of this.castles) {
      const h = (c.half ?? CFG.castleHalf) + 0.45;
      const dx = f.x - c.x, dz = f.z - c.z;
      if (Math.abs(dx) < h && Math.abs(dz) < h) {
        if (h - Math.abs(dx) < h - Math.abs(dz)) f.x = c.x + h * (dx < 0 ? -1 : 1); else f.z = c.z + h * (dz < 0 ? -1 : 1);
      }
    }
    for (const t of this.trees) {
      const dx = f.x - t.x, dz = f.z - t.z, d = Math.hypot(dx, dz) || 0.01, r = t.r * t.s + 0.4;
      if (d < r) { f.x = t.x + dx / d * r; f.z = t.z + dz / d * r; }
    }
    for (const w of this.things) if (w.k === 'wall' && (f.y ?? 0) < 2.4) { // built walls
      const s = Math.sin(w.yaw), c = Math.cos(w.yaw), dx = f.x - w.x, dz = f.z - w.z, a = dx * c - dz * s, b = dx * s + dz * c, L = ABILITIES.build.half + 0.35, T = 0.8;
      if (Math.abs(a) > L || Math.abs(b) > T) continue;
      if (L - Math.abs(a) < T - Math.abs(b)) { const n = (a < 0 ? -L : L) - a; f.x += n * c; f.z -= n * s; } else { const n = (b < 0 ? -T : T) - b; f.x += n * s; f.z += n * c; }
    }
  }
  separate() {
    const L = this.fighters.filter(f => f.dead <= 0);
    for (let a = 0; a < L.length; a++) for (let b = a + 1; b < L.length; b++) {
      const dx = L[b].x - L[a].x, dz = L[b].z - L[a].z, d = Math.hypot(dx, dz) || 0.01;
      if (d < 0.9) {
        const p = (0.9 - d) / 2 / d;
        L[a].x -= dx * p; L[a].z -= dz * p; L[b].x += dx * p; L[b].z += dz * p;
        this.block(L[a]); this.block(L[b]);
      }
    }
  }
  nearestFoe(f, r) {
    let best = null, bd = r;
    for (const o of this.fighters) if (o.team !== f.team && o.dead <= 0) {
      const d = Math.hypot(o.x - f.x, o.z - f.z); if (d < bd) { bd = d; best = o; }
    }
    return best;
  }
  fight(f, dt) {
    const k = stats(f.cls, f.lvl);
    f.cd -= dt; f.hurt += dt; f.shield -= dt;
    if (f.hurt > 4 && f.hp < 100) f.hp = Math.min(100, f.hp + 14 * dt);
    if (f.in.attack && f.cd <= 0) {
      this.face(f);
      f.swing = 0.4; f.hit = false; f.swc++; f.cd = f.bot ? (0.95 + Math.random() * 0.35) * this.boss(f).wait : k.wait;
      this.events.push({ t: 'swing', f });
    }
    if (f.swing > 0) {
      f.swing -= dt;
      if (!f.hit && f.swing < 0.24) {
        f.hit = true;
        if (k.range) { this.shoot(f); return; }
        for (const o of this.fighters) {
          if (o.team === f.team || o.dead > 0 || o.shield > 0 || Math.abs(o.y - f.y) > 1.9) continue;
          const dx = o.x - f.x, dz = o.z - f.z, d = Math.hypot(dx, dz);
          if (d > CFG.reach || (d > 0.8 && (dx * Math.sin(f.yaw) + dz * Math.cos(f.yaw)) / d < 0.35)) continue;
          this.strike(f, o, k.damage, dx / (d || 1), dz / (d || 1));
        }
        const w = this.mode === 'siege' && this.castles.find(c => c.team !== f.team); if (w && Math.hypot(w.x - f.x, w.z - f.z) < TOWER.half * 1.42 + 1.9) this.smash(f, w, k.damage);
      }
    }
  }
  power(f) { return (f.bot ? CFG.botDamage / CFG.playerDamage * this.boss(f).damage : 1) * (this.rush[f.team] > 0 ? RUSH.damage : 1); }
  smash(f, c, damage) { // Home Tower: walls take damage
    const n = damage * this.power(f) * (this.playerTeam && c.team !== this.playerTeam ? (LEVELS[this.level] || LEVELS.easy).armor : 1); c.progress = Math.min(1, c.progress + n / TOWER.hp); if (c.hot <= 0 && c.progress > 0.02) this.events.push({ t: 'alarm', c }); c.hot = 6; c.state = 'collecting';
    this.score[f.team] = Math.round(c.progress * 1000) / 10; this.events.push({ t: 'smash', f, c, n });
    if (c.progress >= 1 && !this.winner) { c.collected = true; c.state = 'collected'; this.score[f.team] = 100; this.winner = f.team; this.events.push({ t: 'collected', c }, { t: 'win' }); }
  }
  strike(f, o, damage, dx, dz) {
    if (this.safe(o, f)) { this.events.push({ t: 'safe', o }); return; }
    const n = damage * this.power(f) * Math.max(stats(o.cls, o.lvl).armor, this.boss(f).pierce || 0) * this.boss(o).armor; o.hp -= n; o.hurt = 0;
    o.x += dx * 0.5; o.z += dz * 0.5; this.block(o);
    this.events.push({ t: 'hit', f, o, n });
    if (o.hp <= 0.01) { o.hp = 0; o.dead = this.boss(o).back; o.swing = 0; o.speed = 0; o.by = f.id; f.kills++; this.events.push({ t: 'defeat', f, o }); if (this.mode === 'battle') this.addScore(f.team, 1); }
  }
  // ---- arrows and magic ----
  face(f) { const foe = this.target(f); if (foe) f.yaw = Math.atan2(foe.x - f.x, foe.z - f.z); }
  target(f) {
    const r = stats(f.cls, f.lvl).range; if (!r) return this.nearestFoe(f, 4);
    let best = null, bd = r;
    for (const o of this.fighters) if (o.team !== f.team && o.dead <= 0) { const d = Math.hypot(o.x - f.x, o.z - f.z); if (d < bd && this.clear(f, o)) { bd = d; best = o; } }
    if (!best && this.mode === 'siege') { const c = this.castles.find(c => c.team !== f.team); if (Math.hypot(c.x - f.x, c.z - f.z) < r + TOWER.half) return { x: c.x, z: c.z, y: 0.6, dead: 0, wall: true }; }
    return best;
  }
  clear(a, b) { // no castle in the way
    const n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z));
    for (let i = 1; i < n; i++) if (this.inCastle(a.x + (b.x - a.x) * i / n, a.z + (b.z - a.z) * i / n)) return false;
    return true;
  }
  inCastle(x, z) { return this.castles.find(c => Math.max(Math.abs(x - c.x), Math.abs(z - c.z)) < (c.half ?? CFG.castleHalf)); }
  stopped(s) { // by a wall or a bubble of the other team
    return this.things.some(o => { const dx = s.x - o.x, dz = s.z - o.z; if (o.team === s.f.team) return false;
      if (o.k === 'dome') return Math.hypot(dx, dz) < ABILITIES.shield.r && Math.hypot(s.f.x - o.x, s.f.z - o.z) > ABILITIES.shield.r;
      return s.y < 3 && Math.abs(dx * Math.cos(o.yaw) - dz * Math.sin(o.yaw)) < ABILITIES.build.half && Math.abs(dx * Math.sin(o.yaw) + dz * Math.cos(o.yaw)) < 0.6; });
  }
  shoot(f) {
    const k = stats(f.cls, f.lvl), foe = this.target(f);
    this.shots.push({ f, foe, magic: k.splash > 0, x: f.x + Math.sin(f.yaw) * 0.6, z: f.z + Math.cos(f.yaw) * 0.6, y: f.y + 1.35, yaw: f.yaw, v: k.splash ? 17 : 32, left: k.range + 3, k });
  }
  fly(dt, real = true) { // real = false: only for show, on pages that are not running the match
    for (let i = this.shots.length; i--;) {
      const s = this.shots[i], go = Math.min(s.v * dt, 1); s.left -= s.v * dt;
      if (s.foe && s.foe.dead <= 0) { s.yaw = turn(s.yaw, Math.atan2(s.foe.x - s.x, s.foe.z - s.z), 5 * dt); s.y += (s.foe.y + 1.15 - s.y) * Math.min(1, dt * 6); }
      s.x += Math.sin(s.yaw) * go; s.z += Math.cos(s.yaw) * go;
      const on = o => o.team !== s.f.team && o.dead <= 0 && Math.abs(o.y + 1 - s.y) < 1.4;
      const hit = this.fighters.find(o => on(o) && Math.hypot(o.x - s.x, o.z - s.z) < 0.85);
      const stone = this.inCastle(s.x, s.z), held = this.stopped(s); if (!hit && s.left > 0 && !stone && !held) continue;
      this.shots.splice(i, 1); this.events.push({ t: 'land', s });
      if (real && stone && this.mode === 'siege' && stone.team !== s.f.team) this.smash(s.f, stone, s.k.damage);
      if (real && !held) for (const o of s.magic ? this.fighters.filter(o => on(o) && Math.hypot(o.x - s.x, o.z - s.z) < s.k.splash) : hit ? [hit] : []) if (o.shield <= 0) this.strike(s.f, o, s.k.damage, Math.sin(s.yaw) * 0.6, Math.cos(s.yaw) * 0.6);
    }
  }
  addScore(team, n) {
    if (this.winner) return;
    this.score[team] = Math.min(MODES[this.mode].goal, this.score[team] + n);
    if (this.score[team] >= MODES[this.mode].goal) { this.winner = team; this.events.push({ t: 'win' }); }
  }
  haste(t) { return this.rush[t] > 0 ? 2 : 1; }
  claim(c, here, dt) { // Tower Rush: stand by it with no rivals there and it is yours
    const red = here.filter(f => f.team === 'red').length, blue = here.length - red, was = c.state, t = red && blue ? null : red ? 'red' : blue ? 'blue' : null;
    if (red && blue) { c.state = 'blocked'; return; }
    if (!t || t === c.holder) { c.state = 'idle'; c.progress = Math.max(0, c.progress - dt / TOWER.take); return; }
    if (c.by !== t) { c.by = t; c.progress = 0; }
    c.state = 'collecting'; c.time = TOWER.take * Math.min(...here.map(f => stats(f.cls, f.lvl).collect)) / BASE.collect; c.progress += dt / c.time * this.haste(t);
    if (was === 'idle' && c.holder) this.events.push({ t: 'alarm', c });
    if (c.progress < 1) return;
    c.holder = t; c.progress = 0; c.by = null; c.state = 'idle'; this.events.push({ t: 'taken', c });
    for (const k of TEAMS) this.score[k] = this.castles.filter(o => o.holder === k).length;
    if (this.score[t] === this.castles.length) { this.winner = t; this.events.push({ t: 'win' }); }
  }
  hold(c, here, dt) { // King of the Castle: the team with more fighters in the circle scores a point a second (more with quick collectors)
    const red = here.filter(f => f.team === 'red').length, blue = here.length - red;
    c.state = red !== blue ? 'collecting' : red ? 'blocked' : 'idle';
    if (red === blue) return;
    const top = red > blue ? 'red' : 'blue';
    if (c.holder !== top) { c.holder = top; this.events.push({ t: 'taken', c }); }
    this.addScore(c.holder, this.haste(top) * dt * BASE.collect / Math.min(...here.filter(f => f.team === top).map(f => stats(f.cls, f.lvl).collect)));
    c.progress = this.score[c.holder] / MODES.king.goal;
  }
  heal(dt) { // medics heal everyone on their team who is close, even mid-fight, and themselves at half speed
    for (const m of this.fighters) {
      m.healing = 0;
      const k = stats(m.cls, m.lvl); if (!k.heal || m.dead > 0) continue;
      for (const f of this.fighters) {
        if (f.team !== m.team || f.dead > 0 || f.hp >= 100 || Math.hypot(f.x - m.x, f.z - m.z) > HEAL_RANGE) continue;
        const add = Math.min(100 - f.hp, k.heal * (f === m ? 0.5 : 1) * dt);
        f.hp += add; if (f !== m) { m.healing++; m.healed += add; }
      }
    }
  }
  inRing(f, c, pad = 0) { return Math.hypot(f.x - c.x, f.z - c.z) < (c.ring ?? CFG.ring) + pad; }
  collect(dt) {
    for (const c of this.castles) {
      if (c.collected || c.goal === false) continue;
      if (this.mode === 'siege') { if (c.hot > 0 && (c.hot -= dt) <= 0) c.state = 'idle'; continue; }
      const here = this.fighters.filter(f => f.dead <= 0 && this.inRing(f, c));
      if (c.tower) { this.claim(c, here, dt); if (this.winner) return; continue; }
      if (!c.team) { this.hold(c, here, dt); continue; }
      c.attackers = here.filter(f => f.team !== c.team).length; c.defenders = here.length - c.attackers;
      const was = c.state;
      if (c.attackers && c.defenders) c.state = 'blocked';
      else if (c.attackers) {
        c.state = 'collecting'; // the quickest collector in the circle sets the speed
        c.time = Math.min(...here.map(f => stats(f.cls, f.lvl).collect)); c.progress += dt / c.time * this.haste(here[0].team);
      }
      else { c.state = 'idle'; c.progress = Math.max(0, c.progress - dt / CFG.drainTime); }
      if (c.state === 'collecting' && was === 'idle') this.events.push({ t: 'alarm', c });
      if (c.progress >= 1 - 1e-9) {
        c.progress = 1; c.collected = true; c.state = 'collected';
        this.events.push({ t: 'collected', c });
        if (this.castles.every(o => o.team !== c.team || o.collected)) { this.winner = other(c.team); this.events.push({ t: 'win' }); }
      }
    }
  }
  // ---- bots ----
  think(f, dt) {
    const a = f.ai; a.t -= dt;
    if (a.t <= 0) { a.t = 0.6 + Math.random() * 0.6; this.plan(f); }
    const foe = this.fighters[a.foe];
    f.in.attack = false; f.in.jump = false; f.in.use = f.acd <= 0 && this.wants(f, foe);
    if (foe && foe.dead <= 0 && Math.hypot(foe.x - f.x, foe.z - f.z) < 11) {
      const d = Math.hypot(foe.x - f.x, foe.z - f.z);
      const r = stats(f.cls, f.lvl).range;
      if (d < CFG.reach - 0.3 || (r && d < r - 1 && this.clear(f, foe))) { f.in.x = f.in.z = 0; if (f.cd <= 0) f.in.attack = true; }
      else this.steer(f, foe.x, foe.z, dt);
    } else {
      this.steer(f, a.gx, a.gz, dt);
      const w = this.mode === 'siege' && this.castles.find(c => c.team !== f.team), d = w && Math.hypot(w.x - f.x, w.z - f.z), r = stats(f.cls, f.lvl).range;
      if (w && d < Math.max(TOWER.half * 1.42 + 1.8, r)) { if (r) f.in.x = f.in.z = 0; f.yaw = Math.atan2(w.x - f.x, w.z - f.z); if (f.cd <= 0) f.in.attack = true; }
    }
  }
  wants(f, foe) { // should a computer player use its ability now?
    const d = foe && foe.dead <= 0 ? Math.hypot(foe.x - f.x, foe.z - f.z) : 99;
    if (f.ab === 'pulse') return d < 5; if (f.ab === 'shield') return f.hp < 65 && d < 9; if (f.ab === 'build') return d > 4 && d < 11 && f.speed < 1 + stats(f.cls, f.lvl).speed * CFG.botSpeed;
    const run = Math.hypot(f.ai.gx - f.x, f.ai.gz - f.z) > 16 && d > 12; if (!run) return false;
    for (let i = 1; i < 11; i++) if (this.ground(f.x + Math.sin(f.yaw) * i, f.z + Math.cos(f.yaw) * i, f.y) !== 0) return false;
    return true;
  }
  plan(f) {
    const q = this.land.switches; // one runner a team likes the switch
    if (q && f.slot === 1) { const i = q.findIndex((q, i) => !this.sw[i] && Math.hypot(q.x - f.x, q.z - f.z) < 34 * this.land.k); if (i >= 0) { f.ai.castle = f.ai.foe = -1; f.ai.gx = q[i].x; f.ai.gz = q[i].z; return; } }
    if (this.mode === 'towers' || this.mode === 'siege') { this.planTowers(f); return; }
    if (this.mode !== 'collect') { this.planOpen(f); return; }
    const a = f.ai, mine = this.castles.filter(c => c.team === f.team && !c.collected), theirs = this.castles.filter(c => c.team !== f.team && !c.collected);
    if (f.team === 'blue') { mine.reverse(); theirs.reverse(); } // the two sides are mirror images
    let target = null;
    // Two guards early on; later in a long match they join the attack so it always finishes.
    const guards = this.time < 240 ? 2 : this.time < 420 ? 1 : 0;
    if (f.slot >= this.n - guards) {
      target = mine.filter(c => c.attackers).sort((p, q) => q.progress - p.progress)[0];
      if (!target) { a.castle = -1; a.gx = (f.team === 'red' ? -1 : 1) * this.land.guardX; a.gz = (f.team === 'red' ? -1 : 1) * (f.slot % 2 ? 1 : -1) * (12 + Math.sin(this.time / 9) * 8); }
    } else { // attackers go for one castle together: the one furthest along
      target = theirs.reduce((p, q) => (q.progress > p.progress + 0.1 ? q : p), theirs[0]);
      if (!guards) target = theirs[f.slot % theirs.length]; // split up to end a deadlock
    }
    if (target) {
      a.castle = this.castles.indexOf(target);
      const ang = Math.atan2(f.z - target.z, f.x - target.x) + (Math.random() - 0.5) * 1.1;
      a.gx = target.x + Math.cos(ang) * 12.9; a.gz = target.z + Math.sin(ang) * 12.9;
    }
    const foe = !guards && target && !this.inRing(f, target) ? null : this.nearestFoe(f, 9);
    a.foe = foe && (!target || !this.inRing(f, target) || this.inRing(foe, target, 2)) ? foe.id : -1;
  }
  planTowers(f) {
    const a = f.ai, side = f.team === 'red' ? -1 : 1; a.castle = -1; let c;
    if (this.mode === 'towers') { // the nearest tower that needs us; team mates spread out
      const need = this.castles.filter(c => c.holder !== f.team || (c.state !== 'idle' && c.by !== f.team)), busy = c => this.fighters.filter(o => o !== f && o.team === f.team && o.dead <= 0 && o.ai.castle === c.i).length;
      const far = c => Math.hypot(c.x - f.x, c.z - f.z) + busy(c) * 14; c = need.sort((p, q) => far(p) - far(q))[0] || this.castles[2];
    } else c = this.castles.find(c => (c.team === f.team) === (f.slot === 3 || (f.slot === 2 && this.time < 90 && this.castles.find(o => o.team === f.team).hot > 0)));
    const home = this.mode === 'siege' && c.team === f.team; a.castle = c.i;
    const ang = Math.atan2(f.z - c.z, f.x - c.x) + (Math.random() - 0.5) * 1.2, r = home ? 8 : this.mode === 'siege' ? 4.4 : 4.6;
    a.gx = c.x + Math.cos(home ? (side > 0 ? Math.PI : 0) + Math.sin(this.time / 5) : ang) * r; a.gz = c.z + Math.sin(home ? (side > 0 ? Math.PI : 0) + Math.sin(this.time / 5) : ang) * r;
    const foe = this.nearestFoe(f, home ? 16 : this.mode === 'towers' ? 8 : f.slot ? 3.5 : 6); a.foe = foe && (home || !this.inRing(f, c) || this.inRing(foe, c, 3)) ? foe.id : -1;
  }
  planOpen(f) { // Knight Battle and King of the Castle
    const a = f.ai, c = this.castles.find(c => !c.team); a.castle = -1;
    if (c) {
      const rivals = this.fighters.filter(o => o.team !== f.team && o.dead <= 0 && this.inRing(o, c)).sort((p, q) => Math.hypot(p.x - f.x, p.z - f.z) - Math.hypot(q.x - f.x, q.z - f.z));
      const ang = Math.atan2(f.z, f.x) + (Math.random() - 0.5) * 1.4;
      a.gx = rivals[0]?.x ?? Math.cos(ang) * 12.9; a.gz = rivals[0]?.z ?? Math.sin(ang) * 12.9;
      const foe = this.nearestFoe(f, 9); a.foe = foe && (!this.inRing(f, c) || this.inRing(foe, c, 2)) ? foe.id : -1;
    } else {
      const foe = this.nearestFoe(f, 999); a.foe = foe ? foe.id : -1;
      a.gx = foe ? foe.x : 0; a.gz = foe ? foe.z : (f.slot - 1.5) * 4;
    }
  }
  steer(f, gx, gz, dt) {
    const a = f.ai, w = this.land.river;
    if (w && !this.wet(f) && Math.sign(f.x) !== Math.sign(gx) && Math.abs(gx) > 3) { // over the middle or a bridge, whichever is shorter
      const z = [w.bridges[0], 0, w.bridges[1]].sort((p, q) => Math.abs(f.z - p) + Math.abs(gz - p) - Math.abs(f.z - q) - Math.abs(gz - q))[0], s = Math.sign(f.x) || 1, room = z ? 1.6 : 12;
      if (z) { gx = Math.abs(f.z - z) < room ? -s * 11 : s * 11; gz = z; } else if (Math.abs(f.z) > room && Math.abs(f.x) < 14) { gx = f.x; gz = Math.sign(f.z) * 8; } else if (Math.abs(f.z) > room) { gx = s * 12; gz = Math.sign(f.z) * 9; }
    }
    let dx = gx - f.x, dz = gz - f.z; const d = Math.hypot(dx, dz);
    if (d < 0.7) { f.in.x = f.in.z = 0; a.stuck = 0; return; }
    dx /= d; dz /= d;
    this.round ||= [...this.castles.map(c => ({ x: c.x, z: c.z, R: c.tower ? 3.9 : 11.8 })), ...(this.land.holes || []).map(h => ({ x: h.x, z: h.z, R: h.r + 1.7 }))];
    for (const c of this.round.map(c => [Math.hypot(c.x - f.x, c.z - f.z) - c.R, c]).sort((p, q) => p[0] - q[0]).map(p => p[1])) { // go round castles and gaps, not into them
      const R = c.R;
      const cx = c.x - f.x, cz = c.z - f.z, cd = Math.hypot(cx, cz), along = cx * dx + cz * dz, side = cx * dz - cz * dx;
      if (along <= 0 || along > d + R || Math.abs(side) > R || (d < cd && Math.hypot(gx - c.x, gz - c.z) > R)) continue;
      const s = side >= 0 ? 1 : -1, ux = cx / cd, uz = cz / cd;
      const out = cd < R ? 0.5 : -Math.sqrt(Math.max(0, 1 - (R / cd) ** 2)), sidew = cd < R ? 1 : R / cd;
      dx = -uz * s * sidew - ux * out; dz = ux * s * sidew - uz * out;
      break;
    }
    const moved = Math.hypot(f.x - (a.px ?? 1e9), f.z - (a.pz ?? 1e9)); a.px = f.x; a.pz = f.z;
    a.stuck = moved < CFG.botSpeed * dt * 0.35 ? a.stuck + dt : Math.max(0, a.stuck - dt * 0.7);
    if (a.stuck > 0.25) { if (a.stuck > 1.6) { a.stuck = 0.3; a.side = -a.side; } const t = dx; dx = dx * 0.2 - dz * a.side; dz = dz * 0.2 + t * a.side; }
    if (this.land.void) for (const t of [0, 0.6, -0.6, 1.2, -1.2, 1.9, -1.9, 2.6, -2.6]) { // never step off an edge
      const x = dx * Math.cos(t) - dz * Math.sin(t), z = dx * Math.sin(t) + dz * Math.cos(t); if (this.ground(f.x + x * 1.1, f.z + z * 1.1) === VOID) continue; dx = x; dz = z; break;
    }
    f.in.x = dx; f.in.z = dz;
  }
}
globalThis.CastleSim = { LEVELS, SIZES, LANDS, BOT_CLASS, BOT_ABILITY, ABILITIES, TOWER, RUSH, VOID, height, Sim, CFG, CLASSES, MAPS, MODES, HEAL_RANGE, stats, TEAMS, other };
}
