// Online play. No drawing here, so it also runs in Node (tools/test-net.mjs).
// One player's page is the "host": it runs the match and shares the result about 15 times a second.
// Everyone else moves their own fighter at once and sends where it is. If the host goes quiet, another player takes over.
// Everything heard from other players is untrusted: it is checked here, and names are only ever shown as text.
{
const { Sim, BOT_CLASS, CFG, CLASSES, MAPS, MODES, stats } = globalThis.CastleSim;
const IDS = Object.keys(CLASSES), STATES = ['idle', 'collecting', 'blocked', 'collected'], RATE = 1 / 15, QUIET = 4000;
const num = (v, lo, hi, d = 0) => (typeof v === 'number' && isFinite(v) ? Math.max(lo, Math.min(hi, v)) : d);
const r2 = v => Math.round(v * 100) / 100;
const has = (o, k) => typeof k === 'string' && Object.hasOwn(o, k);
// Ready-made names. In the app these are the only names anyone can have or see, so nobody can write to a stranger.
const FIRST = ['Brave', 'Swift', 'Lucky', 'Mighty', 'Clever', 'Royal', 'Sunny', 'Silent', 'Golden', 'Jolly', 'Rapid', 'Bold'], SECOND = ['Fox', 'Bear', 'Owl', 'Wolf', 'Lion', 'Hawk', 'Otter', 'Tiger', 'Panda', 'Dragon', 'Falcon', 'Badger'];
const pick = a => a[Math.floor(Math.random() * a.length)], madeUp = () => `${pick(FIRST)} ${pick(SECOND)}`;
const allowed = n => { const [a, b, c] = n.split(' '); return c === undefined && FIRST.includes(a) && SECOND.includes(b); };
const cleanName = s => { const n = tidy(s); return globalThis.CASTLE_SERVER && !allowed(n) ? 'Player' : n; };
const tidy = s => String(s ?? '').replace(/[\p{C}\p{Zl}\p{Zp}]/gu, '').trim().slice(0, 14) || 'Player';
const cleanCode = s => String(s ?? '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4);
const newCode = () => Array.from({ length: 4 }, () => 'ABCDEFGHJKLMNPRSTUVWXYZ'[Math.floor(Math.random() * 23)]).join('');
const side = t => (t === 'blue' ? 'blue' : 'red');
const readPlayer = p => { const d = p.presence.pl; return d && typeof d === 'object' ? { peer: p.peer, name: cleanName(d.n), cls: has(CLASSES, d.c) ? d.c : 'knight', lvl: Math.round(num(d.l, 1, 3, 1)), team: side(d.t), at: num(d.a, 0, 9e15) } : null; };
const readHost = p => { const h = p.presence.h; return h && typeof h === 'object' && Number.isInteger(h.g) ? { peer: p.peer, g: h.g, phase: h.p === 'play' ? 'play' : 'wait', mode: has(MODES, h.md) ? h.md : 'collect', map: has(MAPS, h.mp) ? h.mp : 'meadow', match: num(h.m, 0, 1e9) } : null; };
const BOTS = { red: ['Rowan', 'Garnet', 'Ember', 'Rusty'], blue: ['Sky', 'Indigo', 'River', 'Denim'] };

class Net {
  // hooks: begin(sim) when a match starts for me, changed() when the waiting room should redraw
  constructor(lobby, hooks, now = () => Date.now()) {
    this.lobby = lobby; this.hooks = hooks; this.now = now; this.reset();
  }
  reset() { this.room = null; this.code = ''; this.host = false; this.g = 0; this.match = 0; this.phase = 'wait'; this.sim = null; this.lost = 0; this.acc = 0; this.tick = 0; this.sawHost = false; this.doneMatch = 0; this.hostInfo = null; this.lastSnap = null; this.beganAs = ''; }
  get on() { return !!this.room; }
  get me() { return this.room?.peers().find(p => p.sameTab)?.peer; }
  games() { // open games people here are hosting
    return this.lobby.peers().filter(p => !p.sameTab && p.presence.game && typeof p.presence.game === 'object').map(p => p.presence.game)
      .map(d => ({ code: cleanCode(d.c), name: cleanName(d.n), mode: has(MODES, d.md) ? d.md : 'collect', map: has(MAPS, d.mp) ? d.mp : 'meadow', count: num(d.k, 1, 8, 1) })).filter(d => d.code.length === 4);
  }
  async open(code, who, setup) { // setup given: host a new game. Otherwise join one.
    await this.leave();
    let room; for (let go = 0; !room; go++) {
      const c = setup ? newCode() : cleanCode(code);
      try { room = await this.lobby.join('castle-' + c.toLowerCase(), { create: !!setup }); this.code = c; }
      catch (e) { if (e?.why !== 'taken' || go > 4) throw e; } // somebody has that code: pick another
    }
    this.room = room; this.who = who; this.joined = this.now();
    if (setup) { this.host = true; this.g = 1; this.setup = { ...setup }; this.sawHost = true; }
    this.off = room.onPeers(() => this.hooks.changed(), () => this.leave().then(() => this.hooks.changed()));
    this.sendWho(); this.sendHost(); this.hooks.changed();
  }
  async leave() {
    const r = this.room; this.off?.(); this.off = null; this.reset();
    this.lobby.presence({ game: null }).catch(() => {});
    if (r) await r.leave().catch(() => {});
  }
  say(patch) { this.room?.presence(patch).catch(() => {}); }
  sendWho() { this.say({ pl: { n: this.who.name, c: this.who.cls, l: this.who.lvl, t: this.who.team, a: this.joined }, n: ++this.tick }); }
  sendHost() {
    if (!this.host) { this.say({ h: null, s: null }); this.lobby.presence({ game: null }).catch(() => {}); return; }
    this.say({ h: { g: this.g, p: this.phase, md: this.setup.mode, mp: this.setup.map, m: this.match } });
    this.lobby.presence({ game: { c: this.code, n: this.who.name, md: this.setup.mode, mp: this.setup.map, k: Math.max(1, this.players().length) } }).catch(() => {});
  }
  setWho(patch) { Object.assign(this.who, patch); this.sendWho(); this.hooks.changed(); }
  setSetup(patch) { if (this.host && this.phase === 'wait') { Object.assign(this.setup, patch); this.sendHost(); this.hooks.changed(); } }
  players() { return (this.room?.peers() || []).map(readPlayer).filter(Boolean).sort((a, b) => a.at - b.at || (a.peer < b.peer ? -1 : 1)); }
  fresh(peer) { const p = this.room.peers().find(p => p.peer === peer); return !!p && (p.sameTab || this.now() - p.updatedAt < QUIET); }
  findHost() { // newest claim wins, so everyone agrees after a takeover
    return (this.room?.peers() || []).map(readHost).filter(Boolean).filter(h => h.phase === 'wait' || this.fresh(h.peer)).sort((a, b) => b.g - a.g || (a.peer < b.peer ? -1 : 1))[0] || null;
  }

  // ---- called four times a second ----
  poll() {
    if (!this.room || !this.me) return;
    const h = this.findHost(), me = this.me;
    if (this.host) {
      if (h && h.peer !== me && (h.g > this.g || (h.g === this.g && h.peer < me))) { this.host = false; this.sendHost(); this.follow(h); this.hooks.changed(); return; }
      this.say({ n: ++this.tick }); if (this.sim) this.seats();
      if (this.count !== this.players().length) { this.count = this.players().length; this.sendHost(); }
      return;
    }
    if (h) { this.lost = 0; this.sawHost = true; this.follow(h); this.say({ n: ++this.tick }); return; }
    if (!this.sawHost) return;
    if (!this.lost) this.lost = this.now();
    const line = this.players().filter(p => this.fresh(p.peer)).map(p => p.peer).sort(), wait = (this.phase === 'play' ? 500 : 2500) + 1500 * Math.max(0, line.indexOf(me));
    if (this.now() - this.lost > wait) this.takeOver();
  }
  follow(h) {
    const i = this.hostInfo, redraw = !i || i.peer !== h.peer || i.phase !== h.phase || i.mode !== h.mode || i.map !== h.map;
    this.hostInfo = h; this.g = h.g; this.phase = h.phase; this.setup = { mode: h.mode, map: h.map };
    if (h.phase === 'wait' && this.sim) { this.sim = null; this.beganAs = ''; }
    if (redraw) this.hooks.changed();
    const s = this.room.peers().find(p => p.peer === h.peer)?.presence.s;
    if (h.phase === 'play' && !this.beganAs && s) this.hear(s); // keep listening until there is a place for me
  }
  takeOver() {
    this.host = true; this.g++; this.lost = 0; this.hostInfo = null; if (this.phase === 'play' && !this.sim) this.phase = 'wait';
    if (this.sim) { for (const f of this.sim.fighters) { f.remote = !!f.owner && f.owner !== this.me; f.bot = !f.owner; f.lastA = null; f.tx = f.x; f.tz = f.z; f.in = { x: 0, z: 0, attack: false, jump: false }; } this.share(); }
    this.sendHost(); this.hooks.changed();
  }

  // ---- host ----
  start() {
    if (!this.host) return;
    this.match++; this.phase = 'play'; this.beganAs = '';
    this.sim = new Sim(null, null, 'knight', 1, this.setup);
    this.seats(); this.share(); this.sendHost();
  }
  toWaiting() { // after a match
    this.doneMatch = this.match; this.beganAs = '';
    if (this.host) { this.phase = 'wait'; this.sim = null; this.say({ s: null }); this.sendHost(); }
    this.hooks.changed();
  }
  seats() { // people replace bots; bots stand in for anyone who left or went quiet
    const S = this.sim, me = this.me, P = this.players().filter(p => this.fresh(p.peer));
    for (const f of S.fighters) if (f.owner && !P.some(p => p.peer === f.owner)) Object.assign(f, { owner: null, bot: true, remote: false, cls: BOT_CLASS[f.slot], lvl: 1, name: BOTS[f.team][f.slot] });
    for (const p of P) {
      if (S.fighters.some(f => f.owner === p.peer)) continue;
      const free = t => S.fighters.find(f => f.team === t && !f.owner), f = free(p.team) || free(p.team === 'red' ? 'blue' : 'red');
      if (!f) continue;
      Object.assign(f, { owner: p.peer, bot: false, remote: p.peer !== me, name: p.name, cls: p.cls, lvl: p.lvl, lastA: null, want: 0, kills: 0, healed: 0, in: { x: 0, z: 0, attack: false, jump: false } });
      S.spawn(f); f.tx = f.x; f.tz = f.z;
    }
    this.begin();
  }
  begin() {
    const f = this.sim?.fighters.find(f => f.owner === this.me); if (!f || this.match === this.doneMatch) return;
    this.sim.me = f.id; const key = this.match + ':' + f.id; if (key !== this.beganAs) { this.beganAs = key; this.hooks.begin(this.sim); }
  }
  hostStep(dt) {
    const S = this.sim;
    for (const p of this.room.peers()) {
      const f = S.fighters.find(f => f.owner === p.peer && f.remote), i = p.presence.i; if (!f || !Array.isArray(i)) continue;
      const [x, z, y, yaw, speed, a, sp] = i;
      if (a !== f.lastA) { if (f.lastA !== null) f.want = 0.4; f.lastA = a; }
      if (sp !== f.sp || f.dead > 0) continue; // sent before the last respawn
      const t = { x: num(x, -CFG.halfX, CFG.halfX, f.x), z: num(z, -CFG.halfZ, CFG.halfZ, f.z) };
      if (Math.hypot(t.x - f.tx, t.z - f.tz) > 14) { f.sp++; continue; } // impossible jump: put them back
      S.block(t); f.tx = t.x; f.tz = t.z; f.y = num(y, 0, 3); if (f.swing <= 0) f.yaw = num(yaw, -1e4, 1e4); f.speed = num(speed, 0, 40);
    }
    for (const f of S.fighters) if (f.remote && f.dead <= 0) {
      const k = 1 - Math.exp(-dt * 18); f.x += (f.tx - f.x) * k; f.z += (f.tz - f.z) * k;
      f.want = Math.max(0, (f.want || 0) - dt); f.in.attack = f.want > 0; const n = f.swc; f.wasSwc = n;
    }
    S.step(dt);
    for (const f of S.fighters) if (f.remote) { if (f.swc !== f.wasSwc) f.want = 0; if (f.sp !== f.seenSp) { f.seenSp = f.sp; f.tx = f.x; f.tz = f.z; } }
    if ((this.acc += dt) >= RATE || S.winner) { this.acc = 0; this.share(); }
  }
  share() {
    const S = this.sim;
    this.say({ s: { m: this.match, md: S.mode, mp: S.map, t: r2(S.time), w: S.winner || 0, sc: [r2(S.score.red), r2(S.score.blue)],
      f: S.fighters.map(f => [r2(f.x), r2(f.z), r2(f.y), r2(f.yaw), r2(f.speed), Math.ceil(f.hp), r2(Math.max(0, f.dead)), f.swc, f.sp, f.by ?? -1, f.kills, f.healing, Math.round(f.healed), IDS.indexOf(f.cls), f.lvl, f.owner || 0, f.owner ? f.name : 0]),
      c: S.castles.map(c => [Math.round(c.progress * 1000) / 1000, c.collected ? 1 : 0, STATES.indexOf(c.state), c.attackers || 0, c.holder === 'red' ? 1 : c.holder ? 2 : 0, c.time || 0]) } });
  }

  // ---- everyone else ----
  hear(s) {
    if (!s || !Array.isArray(s.f) || !Array.isArray(s.c) || !Array.isArray(s.sc) || s === this.lastSnap) return;
    const mode = has(MODES, s.md) ? s.md : 'collect', map = has(MAPS, s.mp) ? s.mp : 'meadow', m = num(s.m, 0, 1e9);
    if (!this.sim || this.match !== m) {
      if (s.w && this.match !== m) { this.match = this.doneMatch = m; return; } // arrived after the end
      this.match = m; this.sim = new Sim(null, null, 'knight', 1, { mode, map }); this.beganAs = '';
      for (const f of this.sim.fighters) f.sp = -1;
    }
    if (s.f.length !== this.sim.fighters.length || s.c.length !== this.sim.castles.length) return;
    this.lastSnap = s; const S = this.sim, ev = S.events, me = this.me;
    S.time = num(s.t, 0, 1e6); S.score.red = num(s.sc[0], 0, 999); S.score.blue = num(s.sc[1], 0, 999);
    s.f.forEach((a, i) => {
      if (!Array.isArray(a)) return;
      const f = S.fighters[i], mine = a[15] === me, hp = num(a[5], 0, 100, 100), dead = num(a[6], 0, 60), sp = num(a[8], 0, 1e9), swc = num(a[7], 0, 1e9), jump = f.sp !== sp, first = f.sp === -1;
      f.owner = typeof a[15] === 'string' ? a[15] : null; f.bot = !f.owner; f.remote = !mine;
      f.name = f.owner ? cleanName(a[16]) : BOTS[f.team][f.slot]; f.cls = IDS[a[13]] || 'knight'; f.lvl = Math.round(num(a[14], 1, 3, 1));
      f.tx = num(a[0], -CFG.halfX, CFG.halfX); f.tz = num(a[1], -CFG.halfZ, CFG.halfZ); f.ty = num(a[2], 0, 5);
      if (jump || Math.hypot(f.tx - f.x, f.tz - f.z) > (mine ? 16 : 8)) { f.x = f.tx; f.z = f.tz; f.y = f.ty; f.vy = 0; if (jump) { f.yaw = num(a[3], -1e4, 1e4); f.swing = 0; } }
      if (jump && !first) ev.push({ t: 'spawn', f }); f.sp = sp;
      if (!mine) { f.tyaw = num(a[3], -1e4, 1e4); f.speed = num(a[4], 0, 40); if (swc !== f.swc && !first) { f.swing = 0.4; f.hit = false; ev.push({ t: 'swing', f }); } }
      if (!first && hp < f.hp && !jump && f.dead <= 0) { f.hurt = 0; ev.push({ t: 'hit', f, o: f, n: f.hp - hp }); }
      if (!first && dead > 0 && f.dead <= 0) { f.swing = 0; f.speed = 0; ev.push({ t: 'defeat', f: S.fighters[a[9]] || f, o: f }); }
      f.swc = swc; f.hp = hp; f.dead = dead; f.by = num(a[9], -1, 7, -1); f.kills = num(a[10], 0, 1e4); f.healing = num(a[11], 0, 8); f.healed = num(a[12], 0, 1e7);
    });
    s.c.forEach((a, i) => {
      if (!Array.isArray(a)) return;
      const c = S.castles[i], state = STATES[a[2]] || 'idle', holder = [null, 'red', 'blue'][a[4]] || null, got = a[1] === 1;
      if (state === 'collecting' && c.state === 'idle' && c.team) ev.push({ t: 'alarm', c });
      const newHolder = !c.team && holder && holder !== c.holder;
      c.progress = num(a[0], 0, 1); c.state = state; c.attackers = num(a[3], 0, 8); c.time = num(a[5], 0, 60); if (!c.team) c.holder = holder;
      if (newHolder) ev.push({ t: 'taken', c });
      if (got && !c.collected) { c.collected = true; ev.push({ t: 'collected', c }); }
    });
    if ((s.w === 'red' || s.w === 'blue') && !S.winner) { S.winner = s.w; ev.push({ t: 'win' }); }
    this.begin();
  }
  clientStep(dt) {
    const h = this.hostInfo && this.room.peers().find(p => p.peer === this.hostInfo.peer); if (h?.presence.s) this.hear(h.presence.s);
    const S = this.sim; if (!S || S.winner) return; const mine = S.fighters.find(f => f.owner === this.me);
    for (const f of S.fighters) {
      if (f.dead > 0) { f.dead = Math.max(0.01, f.dead - dt); continue; }
      f.swing = Math.max(0, f.swing - dt); f.cd -= dt; f.hurt += dt;
      if (f === mine) {
        S.move(f, dt);
        if (f.in.attack && f.cd <= 0) { S.face(f); f.swing = 0.4; f.hit = false; f.cd = stats(f.cls, f.lvl).wait; this.attacks = (this.attacks || 0) + 1; S.events.push({ t: 'swing', f }); }
      } else {
        const k = 1 - Math.exp(-dt * 12), d = Math.atan2(Math.sin(f.tyaw - f.yaw), Math.cos(f.tyaw - f.yaw));
        f.x += (f.tx - f.x) * k; f.z += (f.tz - f.z) * k; f.y += (f.ty - f.y) * k; f.yaw += d * k;
      }
      if (f.swing > 0 && f.swing < 0.24 && !f.hit) { f.hit = true; if (stats(f.cls, f.lvl).range) S.shoot(f); }
    }
    S.fly(dt, false);
    if (mine && (this.acc += dt) >= RATE) { this.acc = 0; this.say({ i: [r2(mine.x), r2(mine.z), r2(mine.y), r2(mine.yaw), r2(mine.speed), this.attacks || 0, mine.sp], n: ++this.tick }); }
  }
  step(dt) { if (this.host) this.hostStep(dt); else this.clientStep(dt); }
}
globalThis.CastleNet = { Net, madeUp, allowed, cleanName, cleanCode };
}
