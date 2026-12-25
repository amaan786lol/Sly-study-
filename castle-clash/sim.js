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
};
const MODES = {
  collect: { name: 'Castle Collect', goal: 3, how: 'Stand in the circle around an enemy castle to collect it. Collect all three to win.' },
  battle: { name: 'Knight Battle', goal: 50, how: 'No collecting here, just sword fights. The first team to beat 50 rivals wins.' },
  king: { name: 'King of the Castle', goal: 90, how: 'One golden castle in the middle. Have more fighters in its circle than the other team to score. First to 90 points wins.' },
};
const NAMES = { red: ['Rowan', 'Garnet', 'Ember', 'Rusty'], blue: ['Sky', 'Indigo', 'River', 'Denim'] };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const turn = (a, b, m) => { const d = Math.atan2(Math.sin(b - a), Math.cos(b - a)); return a + clamp(d, -m, m); };

function makeTrees(map) {
  let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const out = [];
  for (let i = 0; i < 900 && out.length < 46; i++) {
    const x = -4 - rnd() * (CFG.halfX - 7), z = (rnd() * 2 - 1) * (CFG.halfZ - 3);
    if (Math.abs(z) < 7 || Math.hypot(x, z) < CFG.ring + 3 || (Math.abs(Math.abs(x) - map.spawnX - 1) < 8 && Math.abs(z) < 12)) continue;
    if (map.zones.some(o => Math.hypot(x - o.x, z - o.z) < o.r + 1.5 || Math.hypot(-x - o.x, -z - o.z) < o.r + 1.5)) continue;
    if (map.layout.some(([a, b]) => Math.hypot(Math.abs(x) - a, z - b) < CFG.ring + 2.5)) continue;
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
    this.score = { red: 0, blue: 0 };
    this.trees = makeTrees(MAPS[this.map]);
    this.events = []; this.shots = [];
    if (saved) { const { mode, map, ...rest } = saved; Object.assign(this, rest); return; }
    this.playerTeam = playerTeam;   // null = bots only
    this.time = 0; this.winner = null;
    this.castles = [];
    for (const team of TEAMS) MAPS[this.map].layout.forEach(([x, z], i) => this.castles.push({
      team, i, goal: this.mode === 'collect', // other modes keep these as scenery
      x: team === 'red' ? -x : x, z, progress: 0, collected: false, state: 'idle', attackers: 0, defenders: 0 }));
    if (this.mode === 'king') this.castles.push({ team: null, i: 0, goal: true, holder: null, x: 0, z: 0, progress: 0, collected: false, state: 'idle' });
    this.fighters = [];
    for (const team of TEAMS) for (let i = 0; i < CFG.teamSize; i++) {
      const f = { id: this.fighters.length, team, slot: i, name: NAMES[team][i], bot: !(team === playerTeam && i === 0), cls: BOT_CLASS[i], lvl: 1, healing: 0, healed: 0,
        x: 0, z: 0, y: 0, vy: 0, yaw: 0, speed: 0, hp: 100, dead: 0, cd: 0, swing: 0, hurt: 99, kills: 0, shield: 0, swc: 0, sp: 0, by: -1, // swc, sp: how many swings and spawns so far (online play)
       
        in: { x: 0, z: 0, attack: false, jump: false }, ai: { t: 0, gx: 0, gz: 0, stuck: 0, side: 1, castle: -1, foe: -1 } };
      if (!f.bot) { f.name = 'You'; f.cls = playerClass; f.lvl = playerLevel; }
      this.spawn(f); this.fighters.push(f);
    }
  }
  save() { const { playerTeam, time, winner, castles, fighters, mode, map, score } = this; return { playerTeam, time, winner, castles, fighters, mode, map, score }; }
  zone(f) { return MAPS[this.map].zones.find(o => Math.hypot(f.x - o.x, f.z - o.z) < o.r); }
  get player() { return this.fighters[this.me] || this.fighters.find(f => !f.bot); }
  ground(x, z) {
    return this.castles.some(c => Math.max(Math.abs(x - c.x), Math.abs(z - c.z)) < CFG.slab) ? CFG.slabH : 0;
  }
  spawn(f) {
    const s = f.team === 'red' ? -1 : 1;
    f.x = s * (MAPS[this.map].spawnX + (f.slot % 2) * 3); f.z = s * (f.slot - 1.5) * 3.2; f.y = 0; f.vy = 0;
    f.yaw = -s * Math.PI / 2; f.hp = 100; f.dead = 0; f.swing = 0; f.shield = 1.5; f.ai.t = 0; f.sp++;
  }
  step(dt) {
    if (this.winner) return;
    this.time += dt;
    this.flip = !this.flip; // take turns going first, so neither team always hits first
    for (const f of this.flip ? this.fighters : [...this.fighters].reverse()) {
      if (f.dead > 0) { f.dead -= dt; if (f.dead <= 0) { this.spawn(f); this.events.push({ t: 'spawn', f }); } continue; }
      if (f.bot) this.think(f, dt);
      if (!f.remote) this.move(f, dt); // people online move themselves
      this.fight(f, dt);
    }
    this.fly(dt);
    this.separate();
    this.heal(dt);
    this.collect(dt);
  }
  move(f, dt) {
    const i = f.in, len = Math.hypot(i.x, i.z), k = len > 1 ? 1 / len : 1;
    const max = (f.bot ? CFG.botSpeed : CFG.playerSpeed) * stats(f.cls, f.lvl).speed * (f.swing > 0 ? 0.55 : 1) * (f.y < 0.3 ? this.zone(f)?.k ?? 1 : 1);
    const vx = i.x * k * max, vz = i.z * k * max;
    f.speed = Math.hypot(vx, vz);
    if (f.speed > 0.2 && f.swing <= 0) f.yaw = turn(f.yaw, Math.atan2(vx, vz), 12 * dt);
    f.x += vx * dt; f.z += vz * dt;
    const g = this.ground(f.x, f.z);
    if (i.jump && f.y <= g + 0.01) { f.vy = 7.5; if (!f.bot) this.events.push({ t: 'jump', f }); }
    f.vy -= 21 * dt; f.y += f.vy * dt;
    if (f.y <= g) { f.y = g; f.vy = 0; }
    this.block(f);
  }
  block(f) {
    f.x = clamp(f.x, -CFG.halfX, CFG.halfX); f.z = clamp(f.z, -CFG.halfZ, CFG.halfZ);
    const h = CFG.castleHalf + 0.45;
    for (const c of this.castles) {
      const dx = f.x - c.x, dz = f.z - c.z;
      if (Math.abs(dx) < h && Math.abs(dz) < h) {
        if (h - Math.abs(dx) < h - Math.abs(dz)) f.x = c.x + h * (dx < 0 ? -1 : 1); else f.z = c.z + h * (dz < 0 ? -1 : 1);
      }
    }
    for (const t of this.trees) {
      const dx = f.x - t.x, dz = f.z - t.z, d = Math.hypot(dx, dz) || 0.01, r = t.r * t.s + 0.4;
      if (d < r) { f.x = t.x + dx / d * r; f.z = t.z + dz / d * r; }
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
      f.swing = 0.4; f.hit = false; f.swc++; f.cd = f.bot ? 0.95 + Math.random() * 0.35 : k.wait;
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
      }
    }
  }
  strike(f, o, damage, dx, dz) {
    const n = damage * (f.bot ? CFG.botDamage / CFG.playerDamage : 1) * stats(o.cls, o.lvl).armor; o.hp -= n; o.hurt = 0;
    o.x += dx * 0.5; o.z += dz * 0.5; this.block(o);
    this.events.push({ t: 'hit', f, o, n });
    if (o.hp <= 0.01) { o.hp = 0; o.dead = CFG.respawn; o.swing = 0; o.speed = 0; o.by = f.id; f.kills++; this.events.push({ t: 'defeat', f, o }); if (this.mode === 'battle') this.addScore(f.team, 1); }
  }
  // ---- arrows and magic ----
  face(f) { const foe = this.target(f); if (foe) f.yaw = Math.atan2(foe.x - f.x, foe.z - f.z); }
  target(f) {
    const r = stats(f.cls, f.lvl).range; if (!r) return this.nearestFoe(f, 4);
    let best = null, bd = r;
    for (const o of this.fighters) if (o.team !== f.team && o.dead <= 0) { const d = Math.hypot(o.x - f.x, o.z - f.z); if (d < bd && this.clear(f, o)) { bd = d; best = o; } }
    return best;
  }
  clear(a, b) { // no castle in the way
    const n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z));
    for (let i = 1; i < n; i++) if (this.inCastle(a.x + (b.x - a.x) * i / n, a.z + (b.z - a.z) * i / n)) return false;
    return true;
  }
  inCastle(x, z) { return this.castles.some(c => Math.max(Math.abs(x - c.x), Math.abs(z - c.z)) < CFG.castleHalf); }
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
      if (!hit && s.left > 0 && !this.inCastle(s.x, s.z)) continue;
      this.shots.splice(i, 1); this.events.push({ t: 'land', s });
      if (real) for (const o of s.magic ? this.fighters.filter(o => on(o) && Math.hypot(o.x - s.x, o.z - s.z) < s.k.splash) : hit ? [hit] : []) if (o.shield <= 0) this.strike(s.f, o, s.k.damage, Math.sin(s.yaw) * 0.6, Math.cos(s.yaw) * 0.6);
    }
  }
  addScore(team, n) {
    if (this.winner) return;
    this.score[team] = Math.min(MODES[this.mode].goal, this.score[team] + n);
    if (this.score[team] >= MODES[this.mode].goal) { this.winner = team; this.events.push({ t: 'win' }); }
  }
  hold(c, here, dt) { // King of the Castle: the team with more fighters in the circle scores a point a second (more with quick collectors)
    const red = here.filter(f => f.team === 'red').length, blue = here.length - red;
    c.state = red !== blue ? 'collecting' : red ? 'blocked' : 'idle';
    if (red === blue) return;
    const top = red > blue ? 'red' : 'blue';
    if (c.holder !== top) { c.holder = top; this.events.push({ t: 'taken', c }); }
    this.addScore(c.holder, dt * BASE.collect / Math.min(...here.filter(f => f.team === top).map(f => stats(f.cls, f.lvl).collect)));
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
  inRing(f, c, pad = 0) { return Math.hypot(f.x - c.x, f.z - c.z) < CFG.ring + pad; }
  collect(dt) {
    for (const c of this.castles) {
      if (c.collected || c.goal === false) continue;
      const here = this.fighters.filter(f => f.dead <= 0 && this.inRing(f, c));
      if (!c.team) { this.hold(c, here, dt); continue; }
      c.attackers = here.filter(f => f.team !== c.team).length; c.defenders = here.length - c.attackers;
      const was = c.state;
      if (c.attackers && c.defenders) c.state = 'blocked';
      else if (c.attackers) {
        c.state = 'collecting'; // the quickest collector in the circle sets the speed
        c.time = Math.min(...here.map(f => stats(f.cls, f.lvl).collect)); c.progress += dt / c.time;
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
    f.in.attack = false; f.in.jump = false;
    if (foe && foe.dead <= 0 && Math.hypot(foe.x - f.x, foe.z - f.z) < 11) {
      const d = Math.hypot(foe.x - f.x, foe.z - f.z);
      const r = stats(f.cls, f.lvl).range;
      if (d < CFG.reach - 0.3 || (r && d < r - 1 && this.clear(f, foe))) { f.in.x = f.in.z = 0; if (f.cd <= 0) f.in.attack = true; }
      else this.steer(f, foe.x, foe.z, dt);
    } else this.steer(f, a.gx, a.gz, dt);
  }
  plan(f) {
    if (this.mode !== 'collect') { this.planOpen(f); return; }
    const a = f.ai, mine = this.castles.filter(c => c.team === f.team && !c.collected), theirs = this.castles.filter(c => c.team !== f.team && !c.collected);
    if (f.team === 'blue') { mine.reverse(); theirs.reverse(); } // the two sides are mirror images
    let target = null;
    // Two guards early on; later in a long match they join the attack so it always finishes.
    const guards = this.time < 240 ? 2 : this.time < 420 ? 1 : 0;
    if (f.slot >= CFG.teamSize - guards) {
      target = mine.filter(c => c.attackers).sort((p, q) => q.progress - p.progress)[0];
      if (!target) { a.castle = -1; a.gx = (f.team === 'red' ? -1 : 1) * MAPS[this.map].guardX; a.gz = (f.team === 'red' ? -1 : 1) * (f.slot === 3 ? 1 : -1) * (12 + Math.sin(this.time / 9) * 8); }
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
    const a = f.ai; let dx = gx - f.x, dz = gz - f.z; const d = Math.hypot(dx, dz);
    if (d < 0.7) { f.in.x = f.in.z = 0; a.stuck = 0; return; }
    dx /= d; dz /= d;
    const R = 11.8;
    for (const c of this.castles) { // go round castles, not into them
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
    f.in.x = dx; f.in.z = dz;
  }
}
globalThis.CastleSim = { BOT_CLASS, Sim, CFG, CLASSES, MAPS, MODES, HEAL_RANGE, stats, TEAMS, other };
}
