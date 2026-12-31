// One match: two squads, two forts, combat. Each player's device runs their own robot.
// The host's device also runs the bots, both cores and everything built on the map.
import { SKINS } from './skins.js';
import * as THREE from 'three';
import * as R from './rules.js';
import { setDetail } from './kit.js';
import { Robot, FRAMES, GLOWS, decodeLook, encodeLook, randomLook } from './robot.js';
import { think } from './bots.js';
import { powerOf, powerInfo } from './powers.js';

const V = () => new THREE.Vector3(), clamp = (v, a, b) => Math.min(b, Math.max(a, v)), num = (v, d = 0) => (Number.isFinite(v) ? v : d);
const angDiff = (a, b) => { let d = (a - b) % 6.28318; if (d > Math.PI) d -= 6.28318; if (d < -Math.PI) d += 6.28318; return d; };
const boxDist = (o, p) => Math.hypot(Math.max(o.a[0] - p[0], 0, p[0] - o.b[0]), Math.max(o.a[1] - p[1], 0, p[1] - o.b[1]), Math.max(o.a[2] - p[2], 0, p[2] - o.b[2]));
export const cleanName = s => String(s ?? '').replace(/[^\p{L}\p{N} _.\-'!?]/gu, '').trim().slice(0, 14) || 'Robot';
export const BOT_NAMES = ['Rivet', 'Old Copper', 'Halogen', 'Mags', 'Tin Saint', 'Vector', 'Bolt Ross', 'Nyx-9', 'Gantry', 'Quill', 'Sable', 'Torque', 'Ember-2', 'Juno', 'Cobalt', 'Piston Pete', 'Wren', 'Oxide', 'Dynamo', 'Larkspur'];
/** In a match the second colour and the lights show the team; the rest stays the player's own. */
/** In a match, second colour and lights are the team's, and a main colour that reads as the other team turns neutral. */
const NEUTRAL = [{ 9: 1, 10: 2, 11: 3, 12: 3, 4: 0 }, { 4: 0, 5: 1, 6: 0, 13: 1, 14: 3, 10: 0 }];
export const teamLook = (l, team) => l.skin ? { ...l, team, glow: team ? 5 : 0 } : ({ ...l, c2: team ? 10 : 4, c1: NEUTRAL[team][l.c1] ?? l.c1, glow: team ? 5 : 0 });

const NONE = {};
export class Game {
  /** match: {id, self, me, slots:[{owner,name,look,bot}|null x6], diff, yard, elapsed}; env: scene, fx, sound, ui, castles, world, host */
  constructor(env, match) {
    Object.assign(this, env); this.match = match; this.me = match.me; this.time = 0; this.clock = match.elapsed || 0; this.over = false; this.events = []; this.found = {}; this.world.gold(!match.yard); this.seq = 0; this.taken = {}; this.sig = ''; this.fight = 0; this.build = new R.Build(); this.rule = match.yard ? 0 : R.RULES[match.rule] ? match.rule : 0; this.fast = this.rule > 0; this.score = [0, 0]; this.holder = -1; this.zoneT = 0; { const n = Math.max(...[0, 1].map(t => match.slots.filter((s, i) => s && R.teamOf(i) === t).length)); this.goal = R.RULES[this.rule].goal?.[clamp(n, 1, 3) - 1] || 0; }
    this.teams = [0, 1].map(i => ({ core: R.CORE_HP, power: 0, dome: 0, raid: -99 })); this.ents = match.slots.map((s, i) => (s ? this.makeEnt(s, i) : null)); for (const t of [0, 1]) for (const q of R.fortPlan(t)) this.build.add(t, ...q); if (this.fast) this.layLanes(); if (this.rule === 2) this.makeZone(); if (this.rule === 3) this.makeGems(); this.round = this.seen = 0;
    this.world.shardMeshes.forEach(m => (m.visible = true)); this.world.floor.material.userData.u.uLive.value = [1, 1]; this.fx.clear(); this.refreshSolids();
  }
  get player() { return this.ents[this.me]; }
  get setup() { return !this.match.yard && this.clock < this.startAt; }
  /** Seconds left on the clock that matters now. */
  get left() { return this.setup ? this.startAt - this.clock : this.fast ? (R.RULES[this.rule].secs || R.FAST_TIME) + this.startAt - this.clock : this.overload ? 0 : R.OVERLOAD_AT - this.clock; }
  spawn(i) { return this.fast ? R.frontPoint(i) : R.spawnPoint(i); }
  /** Admin powers of a robot: only the player's own, and never online. */
  px(e) { return e && e.slot === this.me && !e.bot && !this.match.online && this.powers || NONE; }
  /** What this robot's skin can do. */
  pw(e) { return e ? powerOf(e.look, e.bot) : NONE; }
  cost(e, t) { return Math.max(1, Math.round(R.PIECES[t].cost * (1 - Math.min(0.8, this.pw(e).cheap || 0)))); }
  /** Can this robot not be seen from here right now? */
  hidden(q, x, z) { const g = this.pw(q).ghost; return !!g && this.time - (q.loudAt ?? -99) > 2 && Math.hypot(q.x - x, q.z - z) > g; }
  /** For the bar on screen: name of the power and how ready it is, 0 to 1. */
  powerState(e) {
    const p = this.pw(e), i = powerInfo(e.look.skin); if (!i) return null; let v = 1; if (p.fly) v = (e.fuel ?? p.fly) / p.fly; else if (p.rise) v = 1 - (e.riseCd || 0) / p.rise; else if (p.bubble) v = 1 - (e.bubbleCd || 0) / p.bubble; else if (p.ghost) v = clamp((this.time - (e.loudAt ?? -99)) / 2, 0, 1); else if (p.slash || p.blast || p.dash) v = 1 - clamp(e.dash / 2.6, 0, 1); else if (p.streak) v = (e.streak || 0) / 5;
    return { name: i[0], v: clamp(v, 0, 1) };
  }
  /** The one weapon this robot may use right now, or -1 when every weapon is fine. */
  only(e) { return this.rule === 5 ? R.LADDER[Math.min(3, Math.floor(this.score[e.team] / (this.goal / 4)))] : this.rule === 6 ? 2 : this.rule === 7 ? 3 : -1; }
  /** Keep a robot on that weapon. */
  arm(e) { const w = this.only(e); if (w < 0 || (e.weapon === w && e.arms === w)) return; const first = e.arms === undefined; e.arms = w; e.owned = [0, 0, 0, 0]; e.owned[w] = 1; e.weapon = w; e.reload = 0; e.ammo[w] = R.WEAPONS[w].mag; e.cool = Math.max(e.cool, 0.3); if (!first && !e.bot && e.slot === this.me) { this.ui.call(R.WEAPONS[w].name, w === 2 ? 'Last weapon. Finish it!' : 'Next weapon'); this.sound.pick(); } }
  heal(e, v) { if (e.alive && v > 0) e.hp = Math.min(e.F.hp, e.hp + v); }
  get startAt() { return this.fast ? R.FAST_SETUP : R.SETUP_TIME; }
  foes(e) { return this.ents.filter(q => q && q.team !== e.team); }
  makeEnt(s, i) {
    const look = decodeLook(s.look), F = FRAMES[look.frame], team = R.teamOf(i), local = s.owner === this.match.self;
    const e = { slot: i, team, name: cleanName(s.name), look, bot: !!s.bot, owner: s.owner, local, F, ...this.spawn(i), vx: 0, vy: 0, vz: 0, pitch: 0, ground: true, hp: F.hp, sh: F.sh, alive: true, respawn: 0, weapon: 0, owned: this.match.yard || this.fast ? [1, 1, 1, 1] : [1, 0, 0, 0], armor: 0, ammo: R.WEAPONS.map(w => w.mag), reload: 0, cool: 0, shots: 0, kills: 0, deaths: 0, smashed: 0, alloy: this.match.yard ? 99999 : this.fast ? 160 : 80, out: false, hurtAt: -99, jumps: 0, dash: 0, dashT: 0, bloom: 0, safe: 2, in: { mx: 0, mz: 0 }, net: null, mem: {}, building: false, zoom: false, glow: GLOWS[team ? 5 : 0] };
    e.robot = this.lite(e, () => new Robot(teamLook(look, team))); this.rim(e); this.scene.add(e.robot.root); return e;
  }
  /** Build a robot's model with only as much detail as the graphics level needs. */
  lite(e, f) { const d = this.detail || [1, 1]; setDetail(e.slot === this.me && !e.bot ? d[0] : d[1]); try { return f(); } finally { setDetail(1); } }
  /** Team-coloured edge light. Skins keep their own colours, so theirs is stronger. */
  rim(e) { e.robot.mat.userData.u.uRim.value.set(R.TEAM[e.team]).multiplyScalar(e.look.skin ? 1.1 : 0.55); }
  adopt(i, owner, bot, name) { const e = this.ents[i], s = this.match.slots[i]; if (!e) return; s.owner = e.owner = owner; s.bot = e.bot = bot; e.local = owner === this.match.self; e.net = null; e.mem = {}; e.in = { mx: 0, mz: 0 }; if (name) s.name = e.name = cleanName(name); }
  relook(i, look) { const e = this.ents[i]; if (!e) return; e.look = decodeLook(look); e.F = FRAMES[e.look.frame]; this.lite(e, () => e.robot.setLook(teamLook(e.look, e.team))); this.rim(e); this.match.slots[i].look = look; }
  refreshSolids() { const sig = this.build.version + '|' + this.teams.map(t => +(t.core > 0)); if (sig === this.sig) return; this.sig = sig; this.solids = [...R.STATIC, ...this.build.pieces.values()]; this.teams.forEach((t, i) => { if (t.core > 0) this.solids.push(R.coreBox(i)); }); }
  dispose() { for (const e of this.ents) e?.robot.dispose(); this.castles.ghost(-1); if (this.ring) { this.scene.remove(this.ring); this.ring.traverse(m => { m.geometry?.dispose(); m.material?.dispose(); }); } if (this.gemG) { this.scene.remove(this.gemG); this.gemG.traverse(m => { m.geometry?.dispose(); m.material?.dispose(); }); } }
  maxSh(e) { return e.F.sh + e.armor * 30 + (this.pw(e).shield || 0); }

  // ---------- main step ----------
  update(dt) {
    this.time += dt; if (!this.over) this.clock += dt; this.refreshSolids(); this.overload = this.clock > R.OVERLOAD_AT && !this.match.yard && !this.fast; if (this.host) this.stepWorld(dt);
    this.teams.forEach(t => { t.dome = this.setup ? 0.8 : t.dome * Math.exp(-dt * 3); });
    for (const e of this.ents) if (e) { if (e.local) { if (e.bot && !this.over) { if (e.team !== this.player?.team && this.px(this.player).freeze) e.in = { mx: 0, mz: 0 }; else think(e, dt, this); } this.stepEnt(e, dt); } else this.follow(e, dt); this.draw(e, dt); }
    this.stepTurrets(dt); this.stepRockets(dt); this.stepShards(); if (this.fast) this.stepFast(dt); this.refreshSolids(); this.fight = Math.max(0, this.fight - dt);
    if (!this.over && !this.match.yard && !this.setup && !this.fast) for (const t of [0, 1]) { const m = this.ents.filter(e => e && e.team === t); if (m.length && m.every(e => e.out)) { this.over = true; this.winner = 1 - t; this.ui.end(this); break; } }
  }
  stepWorld(dt) {
    if (this.over) return; this.teams.forEach((t, i) => { if (this.overload && t.core > 0) this.coreDamage(i, dt * R.CORE_HP / 45, -1); if (t.core <= 0 && !this.match.yard) { t.rot = (t.rot ?? 1.5) - dt; if (t.rot <= 0) { t.rot = 0.6; const k = [...this.build.pieces.values()].filter(p => p.team === i && p.t !== R.BRIDGE); if (k.length) this.breakPiece(k[Math.floor(Math.random() * k.length)].key); } } });
    this.mend = (this.mend || 0) - dt; if (this.mend <= 0) { this.mend = 1; for (const p of this.build.pieces.values()) if (p.t !== R.BRIDGE && p.hp < p.max && this.teams[p.team].core > 0 && this.time - (p.hitAt || -99) > 14) { p.hp = Math.min(p.max, p.hp + p.max * 0.05); this.build.version++; } }
  }
  stepEnt(e, dt) {
    this.arm(e); const I = e.in, F = e.F, T = this.teams[e.team], X = this.px(e), Y = this.pw(e); if (X.rich) e.alloy = 99999; if (X.speed) e.dash = Math.min(e.dash, 0); e.cool -= dt; e.dash -= dt; e.safe -= dt; e.bloom *= Math.exp(-dt * 6); if (this.match.yard) e.alloy = 99999; else if (!this.over && !this.setup) e.alloy += dt * (T.core > 0 ? 3 : 1.5) * (1 + (Y.loot || 0));
    if (e.riseCd > 0) e.riseCd -= dt; if (e.bubbleCd > 0) e.bubbleCd -= dt;
    if (!e.alive) { if (!e.out && !this.over) { e.respawn -= dt; if (T.core <= 0) this.eliminate(e); else if (e.respawn <= 0) this.revive(e); } return; }
    if (this.time - e.hurtAt > 4 / (Y.flow ? 1 + Y.flow : 1)) e.sh = Math.min(this.maxSh(e), e.sh + 22 * (1 + (Y.flow || 0)) * dt); this.stepPower(e, dt, Y); if (!e.alive) return; const plot = R.PLOTS[e.team], nearCore = T.core > 0 && Math.hypot(e.x - plot.x, e.z - plot.z) < 9; if (nearCore || this.time - e.hurtAt > 7) e.hp = Math.min(F.hp, e.hp + (nearCore ? 14 : 6) * dt);
    const m = Math.hypot(I.mx, I.mz) || 1, sp = 7.4 * F.speed * (X.speed ? 2 : 1) * (1 + (Y.speed || 0) + (e.ground ? 0 : Y.wing || 0)) * (e.slowT > this.time ? 0.55 : 1) * (e.zoom ? 0.55 : 1), tx = I.mx / Math.max(1, m) * sp, tz = I.mz / Math.max(1, m) * sp, a = (e.ground || X.fly ? 62 : Y.fly || Y.air || this.rule === 7 ? 40 : 24) * (X.speed ? 2 : 1) * dt;
    if (I.dash && e.dash <= 0 && e.dashT <= 0) { e.dash = 2.6 / (1 + (Y.dash || 0)); e.dashT = 0.17; e.cut = []; if (Y.blast) this.bass(e, Y.blast); if (Y.trick) e.loudAt = -99; const l = Math.hypot(I.mx, I.mz); e.dx = l > 0.1 ? I.mx / l : Math.sin(e.yaw); e.dz = l > 0.1 ? I.mz / l : Math.cos(e.yaw); this.sound.dash(e); this.fx.burst(e.x, e.y + 0.8, e.z, 10, 3, { c: e.glow, life: 0.35, s: 0.22, k: 2 }); }
    if (e.dashT > 0) { e.dashT -= dt; e.vx = e.dx * 23; e.vz = e.dz * 23; e.vy = Math.max(e.vy, 0); if (e.dashT <= 0) { e.vx *= 0.4; e.vz *= 0.4; } } else { const dx = tx - e.vx, dz = tz - e.vz, l = Math.hypot(dx, dz) || 1, s = Math.min(1, a / l); e.vx += dx * s; e.vz += dz * s; }
    if (e.ground) { e.jumps = 0; if (Y.bubble && e.y > -1 && this.build.floor(e.x, e.z)) e.last = [e.x, e.y, e.z]; } if (I.jump && !e.held && (e.ground || e.jumps < 2 + (Y.jumps || 0))) { if (!e.ground && e.jumps === 0) e.jumps = 1; e.vy = (e.jumps ? 8 : 8.4) * (Y.lift || 1); e.jumps++; e.ground = false; this.sound.jump(e); if (e.jumps > 1) this.fx.burst(e.x, e.y + 0.2, e.z, 8, 2.5, { c: e.glow, life: 0.3, s: 0.24, k: 2, ny: -0.8 }); } e.held = I.jump;
    e.vy -= 22 * (Y.grav ?? 1) * (this.rule === 7 ? 0.42 : 1) * dt; if (Y.fly && !X.fly) this.wings(e, dt, Y, I); if (X.fly) { if (I.jump) e.vy = e.y < 32 ? 10 : 0; else if (!e.ground) e.vy = e.y < 0.3 && e.y > -3 ? Math.max(e.vy, 0) : Math.max(e.vy, -5); } e.bump = R.moveBody(e, dt, this.solids); if (e.y < -16 && X.god) Object.assign(e, this.spawn(e.slot), { vx: 0, vy: 0, vz: 0, yaw: e.yaw }); if (e.y < -12 && Y.bubble && !(e.bubbleCd > 0)) this.bubble(e, Y); if (e.y < -16) { this.damage(e, 9999, this.time - (e.lastAt ?? -99) < 7 ? e.lastBy : -1, 9); return; }
    const W = R.WEAPONS[e.weapon], mine = e.slot === this.me && !e.bot; if (X.ammo || this.rule === 7) { e.reload = 0; e.ammo[e.weapon] = W.mag; } if (e.reload > 0) { e.reload -= dt * (1 + (Y.rate || 0)); if (e.reload <= 0) { e.ammo[e.weapon] = W.mag; if (mine) this.sound.reload(1); } } else if ((I.reload && !X.ammo && e.ammo[e.weapon] < W.mag) || e.ammo[e.weapon] <= 0) { e.reload = W.reload; if (mine) this.sound.reload(0); }
    if (mine) this.explore(e);
    if (I.fire && !this.over && !e.building && e.cool <= 0 && e.reload <= 0 && e.ammo[e.weapon] > 0) { e.cool = W.rate / (X.rapid ? 3 : 1 + (Y.rate || 0)); e.ammo[e.weapon]--; this.fire(e); }
  }
  // ---------- outside the arena ----------
  /** Landing in a sky town, or flying far out over nothing, pays the player volts. Once per match each. */
  explore(e) {
    const F = this.found, fly = this.pw(e).fly || this.px(e).fly; if (this.over || this.setup || this.match.yard || e.y < -2) return;
    if (!F.town && e.ground && R.inTown(e.x, e.z)) this.find(e, 'town'); if (!F.far && fly && !e.ground && R.outBy(e.x, e.z) >= R.FAR) this.find(e, 'far');
  }
  find(e, kind) { this.found[kind] = Math.round(R.FIND[kind] * (1 + (this.pw(e).finder || 0))); if (kind === 'town') this.world.gold(false); this.fx.burst(e.x, e.y + 1.4, e.z, 70, 8, { c: '#ffd23c', life: 1.1, s: 0.34, k: 2 }); this.ui.found(kind, this.found[kind]); }
  // ---------- skin powers ----------
  stepPower(e, dt, Y) {
    const near = (q, r) => q.alive && Math.hypot(q.x - e.x, q.z - e.z) < r && Math.abs(q.y - e.y) < 3;
    if (Y.regen) this.heal(e, Y.regen * dt); for (const q of this.ents) if (q && q.team === e.team && this.pw(q).feed && near(q, 9)) this.heal(e, this.pw(q).feed * dt);
    if (e.burnT > this.time && e.burnBy !== undefined) { e.burnK = (e.burnK || 0) + dt; if (e.burnK >= 0.5) { e.burnK -= 0.5; this.damage(e, e.burnD * 0.5, e.burnBy, 7); if (!e.alive) return; } }
    if (this.over || this.setup) return;
    if (Y.heat) { e.heatK = (e.heatK || 0) - dt; if (e.heatK <= 0) { e.heatK = 0.5; for (const q of this.foes(e)) if (near(q, 5)) this.hitRobot(q, Y.heat * 0.5, e.slot, 7); } }
    if (Y.slash && e.dashT > 0) for (const q of this.foes(e)) if (near(q, 2.4) && !e.cut?.includes(q.slot)) { e.cut?.push(q.slot); this.hitRobot(q, Y.slash, e.slot, 6); this.fx.burst(q.x, q.y + 1.3, q.z, 18, 7, { c: '#ffffff', life: 0.3, s: 0.2, k: 3 }); }
  }
  bass(e, v) { this.fx.explode(e.x, e.y + 0.6, e.z, 1.4, e.glow); if (this.setup || this.over) return; for (const q of this.foes(e)) if (q.alive && Math.hypot(q.x - e.x, q.y - e.y, q.z - e.z) < 6.5) this.hitRobot(q, v, e.slot, 6); }
  wings(e, dt, Y, I) { e.fuel ??= Y.fly; if (e.ground) e.fuel = Math.min(Y.fly, e.fuel + dt * Y.fly * 0.8); else if (I.jump && e.fuel > 0 && e.vy < 7) { e.fuel -= dt; e.vy = Math.min(e.y > 17 ? 0 : 7, e.vy + 52 * dt); if (Math.random() < dt * 40) this.fx.burst(e.x, e.y + 0.9, e.z, 2, 2, { c: e.glow, life: 0.4, s: 0.24, k: 2, ny: -1 }); } }
  bubble(e, Y) { const l = e.last && this.build.floor(e.last[0], e.last[2]) ? { x: e.last[0], y: e.last[1] + 0.6, z: e.last[2] } : this.spawn(e.slot); Object.assign(e, l, { yaw: e.yaw, vx: 0, vy: 0, vz: 0, safe: 1, bubbleCd: Y.bubble }); this.fx.burst(e.x, e.y + 1.2, e.z, 30, 4, { c: '#7dffd2', life: 0.7, s: 0.3, k: 3 }); if (e.slot === this.me && !e.bot) this.ui.toast('Rescue bubble', `Ready again in ${Math.round(Y.bubble)} seconds`); }
  setWeapon(e, i) { if (i === e.weapon || !R.WEAPONS[i] || !e.owned[i]) return false; e.weapon = i; e.reload = 0; e.cool = Math.max(e.cool, 0.28); return true; }
  /** Where a robot's shots start and which way they go. */
  aimRay(e) { const cp = Math.cos(e.pitch), d = [Math.sin(e.yaw) * cp, Math.sin(e.pitch), Math.cos(e.yaw) * cp]; if (e.slot === this.me && !e.bot && this.camRay) return this.camRay(d); return { o: [e.x, e.y + 1.85, e.z], d }; }
  muzzle(e, out) { e.robot.root.updateWorldMatrix(true, true); return e.robot.muzzle(out); }
  spread(d, s) { const a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * s, u = [d[2], 0, -d[0]], ul = Math.hypot(u[0], u[2]) || 1; u[0] /= ul; u[2] /= ul; const v = [d[1] * u[2], d[2] * u[0] - d[0] * u[2], -d[1] * u[0]], c = Math.cos(a) * r, k = Math.sin(a) * r, o = [d[0] + u[0] * c + v[0] * k, d[1] + v[1] * k, d[2] + u[2] * c + v[2] * k], l = Math.hypot(...o); return o.map(q => q / l); }
  /** Nearest thing along a ray for a shooter. Teammates do not block shots. */
  trace(o, d, max, team) {
    const kind = b => (b.core !== undefined ? 'core' : b.key ? 'piece' : 'static'), h = R.castSolids(this.solids, ...o, ...d, max, team); let best = h ? { ...h, kind: kind(h.o) } : { t: max, kind: 'none', n: [0, 1, 0] };
    for (const e of this.ents) if (e && e.alive && e.team !== team) { const q = R.castRobot(e, ...o, ...d); if (q && q.t < best.t) best = { t: q.t, kind: 'robot', e, head: q.head, n: d.map(v => -v) }; }
    best.p = [o[0] + d[0] * best.t, o[1] + d[1] * best.t, o[2] + d[2] * best.t]; return best;
  }
  boost(slot) { const e = this.ents[slot]; return e ? (1 + this.teams[e.team].power * 0.15) * (e.skill || 1) * (this.px(e).hit ? 60 : 1) * (this.rule === 6 ? 11 : 1) * (1 + (this.pw(e).dmg || 0) + (this.pw(e).streak || 0) * (e.streak || 0)) : 1; }
  fire(e) {
    const W = R.WEAPONS[e.weapon], ray = this.aimRay(e), mz = this.muzzle(e, V()), c = e.glow, mine = e.slot === this.me && !e.bot, pw = this.boost(e.slot); e.shots = (e.shots + 1) % 1000; e.loudAt = this.time; e.robot.recoil = Math.min(1.4, W.kick); this.sound.shot(e.weapon, mine ? null : e); this.fx.muzzle(mz, c, e.weapon ? 1.7 : 1); if (mine) this.fight = 6; if (e.safe > 0) e.safe = 0;
    if (W.rocket) { const aim = this.trace(ray.o, this.spread(ray.d, W.spread + (e.err || 0) * 0.5), W.range, e.team), d = [aim.p[0] - mz.x, aim.p[1] - mz.y, aim.p[2] - mz.z], l = Math.hypot(...d); if (l < 1.2) this.blast(e.slot, [mz.x, mz.y, mz.z], true); else this.rocket(e.slot, mz, d.map(v => v / l), c, true); }
    else {
      const agg = new Map(), s = W.spread * (e.zoom ? 0.35 : 1) + e.bloom * 0.02 + (e.err || 0); if (W.auto) e.bloom = Math.min(1, e.bloom + 0.14);
      for (let i = 0; i < (W.pellets || 1); i++) {
        const d = this.spread(ray.d, s); let h = this.trace(ray.o, d, W.range, e.team);
        // the shot must also clear whatever is right in front of the robot
        if (mine) { const o2 = [e.x, e.y + 1.75, e.z], d2 = h.p.map((v, j) => v - o2[j]), l2 = Math.hypot(...d2); if (l2 > 0.5) { const b = R.castSolids(this.solids, ...o2, ...d2.map(v => v / l2), l2 - 0.15, e.team); if (b) h = { ...b, kind: b.o.core !== undefined ? 'core' : b.o.key ? 'piece' : 'static', p: o2.map((v, j) => v + d2[j] / l2 * b.t) }; } }
        const rail = e.weapon === 2; this.fx.tracer(mz, h.p, c, rail ? 0.05 : 0.02, rail ? 0.45 : 0.12, rail); if (h.kind !== 'none') this.fx.impact(h.p, h.n, c, h.kind); const fall = e.weapon === 1 ? clamp(1.25 - h.t / 30, 0.3, 1) : 1, k = h.kind === 'robot' ? 'r' + h.e.slot : h.kind === 'piece' ? h.o.key : h.kind === 'core' ? 'c' + h.o.core : ''; if (!k) continue; const g = agg.get(k) || { h, dmg: 0, head: false }; g.dmg += W.dmg * fall * pw * (h.kind === 'robot' ? (h.head ? R.HEAD_MULT : 1) : W.build); g.head ||= h.head; agg.set(k, g);
      }
      for (const { h, dmg, head } of agg.values()) this.strike(h, dmg, e.slot, e.weapon, head);
    }
    if (mine) this.ui.kick?.(W.kick);
  }
  strike(h, dmg, by, w, head) { if (h.kind === 'robot') this.hitRobot(h.e, dmg, by, w, head); else if (h.kind === 'piece') this.hitPiece(h.o.key, dmg, by); else if (h.kind === 'core') this.hitCore(h.o.core, dmg, by); }
  rocket(slot, m, d, c, real) { this.fx.rockets.push({ x: m.x, y: m.y, z: m.z, dx: d[0], dy: d[1], dz: d[2], c, slot, real, life: 3.2 }); }
  stepRockets(dt) { const l = R.WEAPONS[3].rocket * dt; this.fx.rockets = this.fx.rockets.filter(r => { const h = this.trace([r.x, r.y, r.z], [r.dx, r.dy, r.dz], l + 0.15, R.teamOf(r.slot)); if (h.kind !== 'none') { if (r.real && h.kind === 'robot') this.strike(h, 24, r.slot, 3, false); this.blast(r.slot, h.p.map((v, i) => v + h.n[i] * 0.15), r.real); return false; } r.x += r.dx * l; r.y += r.dy * l; r.z += r.dz * l; return (r.life -= dt) > 0; }); }
  blast(by, p, real) {
    const W = R.WEAPONS[3], r = W.splash, me = this.ents[by], pw = this.boost(by); this.fx.explode(...p, 2.4, me?.glow || '#ff9a4a'); this.sound.boom({ x: p[0], y: p[1], z: p[2] }); this.shakeAt(p, 0.5); if (!real || this.setup || this.over || !me) return;
    for (const e of this.foes(me)) if (e.alive) { const d = Math.hypot(e.x - p[0], e.y + 1.1 - p[1], e.z - p[2]); if (d < r) this.hitRobot(e, W.dmg * (1 - d / r * 0.7) * pw, by, 3, false); }
    for (const q of [...this.build.pieces.values()]) if (q.team !== me.team) { const d = boxDist(q, p); if (d < r * 0.55) this.hitPiece(q.key, W.dmg * W.build * (1 - d / r) * pw, by); } const c = 1 - me.team, d = boxDist(R.coreBox(c), p); if (d < r * 0.5) this.hitCore(c, W.dmg * 1.5 * (1 - d / r) * pw, by);
  }
  shakeAt(p, a) { const e = this.player; if (e) this.fx.shake = Math.min(1.2, this.fx.shake + a * clamp(1 - Math.hypot(e.x - p[0], e.y - p[1], e.z - p[2]) / 26, 0, 1)); }
  human(by) { return by === this.me && this.player && !this.player.bot; }

  // ---------- damage. Robots belong to their player's device; the map belongs to the host. ----------
  send(...ev) { this.events.push({ s: ++this.seq, at: this.time, ev }); }
  hitRobot(e, dmg, by, w, head) { if (!e.alive || this.over || this.setup || e.safe > 0 || this.ents[by]?.team === e.team) return; const f = this.ents[by], Y = this.pw(f), shot = w < 4; e.loudAt = this.time;
    if (shot) { if (Y.close && Math.hypot(f.x - e.x, f.z - e.z) < 10) dmg *= 1 + Y.close; if (Y.head && head) dmg *= 1 + Y.head; if (Y.leech) this.heal(f, Math.min(dmg, e.hp + e.sh) * Y.leech); if (Y.burn && !this.pw(e).fireproof) e.burnT = this.time + 3; if (Y.slow) e.slowT = this.time + Y.slow; }
    if (shot && Y.chain) { let n = null, bd = 9; for (const q of this.foes(f)) if (q !== e && q.alive) { const d = Math.hypot(q.x - e.x, q.y - e.y, q.z - e.z); if (d < bd) { bd = d; n = q; } } if (n) { this.fx.tracer(new THREE.Vector3(e.x, e.y + 1.3, e.z), [n.x, n.y + 1.3, n.z], '#9fd8ff', 0.06, 0.25, true); this.hitRobot(n, dmg * Y.chain, by, 8); } }
    if (this.human(by)) this.ui.hit(e, dmg, head); e.robot.mat.userData.u.uFlash.value = 0.5; if (e.local) this.damage(e, dmg, by, w); else this.send('d', e.slot, by, Math.round(dmg * 10), w); }
  damage(e, dmg, by, w) {
    if (!e.alive || !(dmg > 0) || this.px(e).god) return; const f = this.ents[by], Y = this.pw(e), P = this.pw(f); if (dmg < 900) { if (w === 7 && Y.fireproof) return; dmg *= 1 - Math.min(0.6, Y.armor || 0); if (w === 3) dmg *= 1 - (Y.rockets || 0); if (f && w < 4) { if (P.burn && !Y.fireproof) { e.burnT = this.time + 3; e.burnBy = by; e.burnD = P.burn; } if (P.slow) e.slowT = this.time + P.slow; } } if (Y.mirror && f && f.team !== e.team && w < 4) this.hitRobot(f, dmg * Y.mirror, e.slot, 8); e.hurtAt = e.loudAt = this.time; if (f) { e.lastBy = by; e.lastAt = this.time; e.mem.foe = by; const push = (this.fast ? 0.7 : 1) * (Y.still ? 0 : w === 6 && P.blast ? 36 : (R.WEAPONS[w]?.push || 0) + (w < 4 && P.kick ? P.kick * 2 : 0)), dx = e.x - f.x, dz = e.z - f.z, l = Math.hypot(dx, dz) || 1, k = push * Math.min(1, dmg / 45); if (k > 0.2 && dmg < 900) { e.vx += dx / l * k; e.vz += dz / l * k; if (k > 3) { e.vy = Math.max(e.vy, k * 0.42); e.ground = false; } } }
    const s = Math.min(e.sh, dmg); e.sh -= s; e.hp -= dmg - s; if (e.slot === this.me && !e.bot) { this.ui.hurt(e, f, dmg); this.sound.hurt(); this.fx.shake = Math.min(1, this.fx.shake + Math.min(dmg, 80) * 0.006); this.fight = 6; }
    if (e.hp <= 0 && Y.rise && !(e.riseCd > 0) && dmg < 900) { e.hp = e.F.hp / 2; e.sh = 0; e.safe = 1.5; e.riseCd = Y.rise; e.burnT = 0; this.fx.burst(e.x, e.y + 1.2, e.z, 50, 7, { c: '#ffd23c', life: 0.9, s: 0.32, k: 2 }); if (e.slot === this.me && !e.bot) this.ui.toast('Risen again', `Ready again in ${Math.round(Y.rise)} seconds`); return; }
    if (e.hp <= 0) { e.streak = 0; e.burnT = e.slowT = 0; e.alive = false; e.hp = 0; e.deaths++; e.respawn = this.fast ? R.FAST_RESPAWN : R.RESPAWN; e.downBy = by; e.downW = w; e.in = { mx: 0, mz: 0 }; e.zoom = false; e.building = false; this.send('k', e.slot, by, w); this.onKill(e.slot, by, w); if (this.teams[e.team].core <= 0) this.eliminate(e); else if (this.rule === 4) e.out = true; }
  }
  onKill(v, by, w) {
    const e = this.ents[v], k = this.ents[by]; if (!e) return; if (R.RULES[this.rule].ko && this.host && !this.over) this.score[1 - e.team]++; e.downBy = by; e.downW = w; this.ui.kill?.(e, k && k !== e ? k : null, this); if (e.y > -6) { const y = e.y + 1.2; this.fx.explode(e.x, y, e.z, 1.7, e.glow); this.fx.debris(e.x, y, e.z, 16, 9, ['#2a2d31', '#d8d2c8', R.TEAM[e.team]], 0.32); this.sound.boom(e, 1.1); this.shakeAt([e.x, e.y, e.z], 0.6); }
    if (k && k !== e && k.look.lvl && e.y > -6) { const c = SKINS[k.look.skin - 1]?.glow; if (c) this.fx.burst(e.x, e.y + 1.3, e.z, k.look.lvl > 1 ? 70 : 40, k.look.lvl > 1 ? 9 : 6, { c, life: 1, s: 0.3, k: 2.2, gr: 5 }); }
    if (k && k !== e && k.local) { const Y = this.pw(k); k.kills++; k.alloy += Math.round(40 * (1 + (Y.loot || 0))); if (Y.streak) k.streak = Math.min(5, (k.streak || 0) + 1); if (Y.feast) this.heal(k, Y.feast); } this.ui.feed(k && k !== e ? k : null, e, w); if (this.human(by) && k !== e) { this.sound.hit(0, 1); this.ui.toast(w === 9 ? `${e.name} knocked into the clouds` : `${e.name} destroyed`, `+${Math.round(40 * (1 + (this.pw(k).loot || 0)))} alloy`); }
  }
  eliminate(e) { if (e.out) return; e.out = true; this.ui.out?.(e); }
  revive(e) { Object.assign(e, this.spawn(e.slot), { vx: 0, vy: 0, vz: 0, pitch: 0, hp: e.F.hp, sh: this.maxSh(e), alive: true, out: false, ground: true, reload: 0, safe: 2.2, hurtAt: -99, lastBy: -1, lastAt: -99 }); e.ammo = R.WEAPONS.map(w => w.mag); e.mem = {}; this.fx.burst(e.x, e.y + 1.2, e.z, 26, 4, { c: e.glow, life: 0.6, s: 0.25, k: 3 }); if (e.slot === this.me && !e.bot) this.ui.face?.(e.yaw); }
  hitPiece(key, dmg, by) {
    const p = this.build.pieces.get(key), f = this.ents[by]; if (!p || this.over || this.setup || (f && f.team === p.team)) return; if (this.human(by)) this.ui.hit(null, dmg, false); this.sound.clank({ x: p.a[0], y: p.a[1], z: p.a[2] }); if (this.host) this.pieceDamage(p, dmg, by); else if (f?.local) this.send('p', by, key, Math.round(dmg));
  }
  pieceDamage(p, dmg, by) { if (this.fast && p.t === R.BRIDGE) return; p.hp -= dmg; p.hitAt = this.time; this.build.version++; if (p.hp <= 0) { this.breakPiece(p.key); this.reward(by, 5); } }
  breakPiece(key) { const gone = this.build.remove(key); gone.forEach((p, i) => i < 14 && this.crumble(p)); if (gone[0]) this.sound.boom({ x: gone[0].a[0], y: 2, z: gone[0].a[2] }, 0.7); }
  crumble(p) { const c = R.pieceCentre(p); this.fx.debris(...c, p.t === R.BRIDGE ? 6 : 9, 7, ['#d9d2c6', '#3a3f45', R.TEAM[p.team]], 0.55); if (p.t === R.BRIDGE) this.fx.burst(...c, 10, 4, { c: R.TEAM[p.team], life: 0.5, s: 0.2, gr: 8, k: 3 }); else for (let i = 0; i < 4; i++) this.fx.spawn(c[0] + Math.random() * 2 - 1, c[1] + Math.random() * 2 - 1, c[2] + Math.random() * 2 - 1, 0, 0.8, 0, { c: '#b5a596', s: 1, s1: 2.6, life: 1.1, smoke: true, k: 1, al: 0.45 }); this.shakeAt(c, 0.3); }
  reward(by, v) { const k = this.ents[by]; if (!k) return; if (k.local) { k.alloy += v; if (v < 50) k.smashed++; } else this.send('a', by, v); }
  hitCore(team, dmg, by) { const T = this.teams[team], f = this.ents[by]; if (T.core <= 0 || this.over || this.setup || this.fast || f?.team === team) return; this.castles.cores[team].hit = 1; if (this.human(by)) this.ui.hit(null, dmg, false, true); if (this.host) this.coreDamage(team, dmg, by); else if (f?.local) this.send('c', by, team, Math.round(dmg)); }
  coreDamage(team, dmg, by) { const T = this.teams[team]; if (this.fast || T.core <= 0 || (this.player?.team === team && this.px(this.player).core)) return; if (by >= 0) dmg *= 1 - Math.max(0, ...this.ents.map(e => (e && e.team === team && !e.out && this.pw(e).guard) || 0)); T.core -= dmg; if (by >= 0) { T.raid = this.time; T.raider = by; } if (T.core <= 0) { T.core = 0; this.send('x', team, by); this.onCore(team, by); this.reward(by, 120); } }
  onCore(team, by) { this.teams[team].core = 0; const p = R.PLOTS[team]; this.fx.explode(p.x, 2.2, p.z, 5, R.TEAM[team]); this.fx.debris(p.x, 2, p.z, 30, 14, ['#d9d2c6', R.TEAM[team], '#33383e'], 0.6); this.sound.boom({ x: p.x, y: 2, z: p.z }, 1.8); this.shakeAt([p.x, 2, p.z], 1.4); this.world.floor.material.userData.u.uLive.value[team] = 0.06; this.ui.core?.(team, this.ents[by]); }

  // ---------- gadgets and shop ----------
  /** Put a gadget down. Guests see it at once and the host confirms it. */
  place(e, t, x, z, l, r) {
    const cost = this.cost(e, t); if (!e.alive) return 'Wait for your respawn'; if (e.alloy < cost) return 'Not enough alloy'; const w = this.build.why(e.team, t, x, z, l, r); if (w) return w; if (!this.match.yard) e.alloy -= cost; this.putPiece(e.team, t, x, z, l, r); if (!this.host) { this.build.pieces.get(R.pieceKey(t, x, z, l, r)).wait = this.time + 1.6; this.send('b', e.slot, t, x, z, l, r); } return '';
  }
  putPiece(team, t, x, z, l, r) { const p = this.build.add(team, t, x, z, l, r); p.born = this.time; this.sound.build({ x: p.a[0], y: p.a[1], z: p.a[2] }); this.unstick(p); }
  /** If a robot is standing where a wall went up, nudge it out of the way. */
  unstick(p) { for (const q of this.ents) if (q && q.local && q.alive && p.solidFor !== q.team && p.ramp === undefined && q.y < p.b[1] - R.STEP && q.y + 2.3 > p.a[1] && q.x + 0.5 > p.a[0] && q.x - 0.5 < p.b[0] && q.z + 0.5 > p.a[2] && q.z - 0.5 < p.b[2]) { const c = R.pieceCentre(p), dx = q.x - c[0], dz = q.z - c[2], wx = p.b[0] - p.a[0], wz = p.b[2] - p.a[2]; if (wx < wz) q.x = c[0] + Math.sign(dx || 1) * (wx / 2 + 0.52); else q.z = c[2] + Math.sign(dz || 1) * (wz / 2 + 0.52); } }
  /** Next bridge tile straight ahead of a robot, or null when there is no gap there. */
  bridgeSpot(e, dx, dz, reach = 7.5) { const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l; for (let d = 0; d <= reach; d += 0.5) { const x = e.x + dx * d, z = e.z + dz * d; if (this.build.floor(x, z)) continue; const [cx, cz] = R.cellAt(x, z); return this.build.why(e.team, R.BRIDGE, cx, cz, 0, 0) ? null : [cx, cz]; } return null; }
  atHome(e) { return !!this.px(e).rich || Math.abs(e.x - R.PLOTS[e.team].x) < 23 && Math.abs(e.z) < 19 && e.y > -2; }
  shopState(e, id) { // '' when it can be bought
    const it = R.SHOP.find(s => s.id === id), T = this.teams[e.team]; if (!it) return 'Unknown'; if (id[0] === 'w' && this.only(e) >= 0) return 'Not in this mode'; if (id[0] === 'w' && e.owned[+id[1]]) return 'Owned'; if (id === 'armor' && e.armor >= 2) return 'Maxed'; if (id === 'power' && T.power >= 2) return 'Maxed'; if (id === 'fix' && T.core <= 0) return 'Core is gone'; if (id === 'fix' && T.core >= R.CORE_HP) return 'Undamaged'; if (id === 'fix' && this.overload) return 'Too late'; if (id === 'fort' && T.core <= 0) return 'Core is gone'; if (e.alive && !this.atHome(e)) return 'Go back to your island'; if (e.alloy < it.cost) return 'Not enough alloy'; return '';
  }
  buy(e, id) {
    const w = this.shopState(e, id); if (w) return w; if (!this.match.yard) e.alloy -= R.SHOP.find(s => s.id === id).cost; if (id[0] === 'w') { e.owned[+id[1]] = 1; this.setWeapon(e, +id[1]); } else if (id === 'armor') { e.armor++; e.sh += 30; } else if (this.host) this.teamBuy(e.team, id); else this.send('u', e.slot, id); return '';
  }
  // ---------- admin buttons ----------
  adminCore() { this.clock = Math.max(this.clock, this.startAt); const t = 1 - this.player.team; this.coreDamage(t, 1e6, this.me); }
  adminWipe() { this.clock = Math.max(this.clock, this.startAt); for (const e of this.foes(this.player)) this.damage(e, 9999, this.me, 3); }
  adminWin() { if (this.fast) { this.clock = Math.max(this.clock, this.startAt); this.score[this.player.team] = this.goal; return; } this.adminCore(); this.adminWipe(); for (const e of this.foes(this.player)) this.eliminate(e); }
  adminGear() { const e = this.player; e.owned = [1, 1, 1, 1]; e.armor = 2; e.sh = this.maxSh(e); e.ammo = R.WEAPONS.map(w => w.mag); }
  adminHeal() { for (const e of this.ents) if (e && e.team === this.player.team && e.alive) { e.hp = e.F.hp; e.sh = this.maxSh(e); } const T = this.teams[this.player.team]; if (T.core > 0) T.core = R.CORE_HP; }
  teamBuy(team, id) { const T = this.teams[team]; if (id === 'power') T.power = Math.min(2, T.power + 1); else if (id === 'fix' && T.core > 0 && !this.overload) T.core = Math.min(R.CORE_HP, T.core + 400); else if (id === 'fort' && T.core > 0) for (const q of R.fortPlan(team)) if (!this.build.why(team, ...q)) this.putPiece(team, ...q); }
  stepTurrets(dt) {
    if (this.over) return; for (const p of this.build.pieces.values()) { if (p.t !== R.TURRET || this.teams[p.team].core <= 0) continue; const c = [(p.a[0] + p.b[0]) / 2, p.a[1] + 1.6, (p.a[2] + p.b[2]) / 2]; p.scan = (p.scan ?? Math.random() * 0.4) - dt; p.cd = (p.cd || 0) - dt; p.yaw ??= Math.atan2(-c[0], 0);
      if (p.scan <= 0) { p.scan = 0.35; p.tgt = null; let bd = 27; if (!this.setup) for (const q of this.ents) if (q && q.alive && q.team !== p.team && q.safe <= 0) { const d = Math.hypot(q.x - c[0], q.y + 1.2 - c[1], q.z - c[2]); if (d < bd && this.clear(c, q, p, p.team)) { bd = d; p.tgt = q; } } }
      const q = p.tgt; if (!q || !q.alive) { p.pitch = (p.pitch || 0) * 0.95; continue; } const dx = q.x - c[0], dy = q.y + 1.2 - c[1], dz = q.z - c[2], l = Math.hypot(dx, dy, dz), ty = Math.atan2(dx, dz); p.yaw += clamp(angDiff(ty, p.yaw), -dt * 5, dt * 5); p.pitch = Math.asin(dy / l);
      if (p.cd <= 0 && Math.abs(angDiff(ty, p.yaw)) < 0.12) { p.cd = 0.45; p.kick = 1; const s = (p.side = -(p.side || 1)), col = R.TEAM[p.team], m = new THREE.Vector3(c[0] + dx / l * 1.35 + Math.cos(p.yaw) * 0.42 * s, c[1] + dy / l * 1.3, c[2] + dz / l * 1.35 - Math.sin(p.yaw) * 0.42 * s), miss = Math.random() < 0.2 + l * 0.008, j = () => (miss ? (Math.random() - 0.5) * 2.4 : 0), end = [q.x + j(), q.y + 1.2 + j() * 0.5, q.z + j()]; this.fx.tracer(m, end, col, 0.025, 0.08); this.fx.muzzle(m, col, 0.8); this.sound.shot(4, { x: c[0], y: c[1], z: c[2] }); if (!miss) { this.fx.impact(end, [-dx / l, 0, -dz / l], col, 'robot'); if (this.host) { if (q.local) this.damage(q, 6, -1, 5); else this.send('d', q.slot, -1, 60, 5); } } } }
  }
  clear(c, q, self, team) { const dx = q.x - c[0], dy = q.y + 1.3 - c[1], dz = q.z - c[2], l = Math.hypot(dx, dy, dz), h = R.castSolids(self ? this.solids.filter(o => o !== self) : this.solids, ...c, dx / l, dy / l, dz / l, l - 0.6, team); return !h; }
  stepShards() { const e = this.player; this.world.shardMeshes.forEach((m, i) => { const s = R.SHARDS[i]; for (const q of this.ents) if (q && q.local && q.alive) { const k = i + '_' + q.slot; if (this.time < (this.taken[k] || 0)) continue; const Y = this.pw(q), far = Y.magnet || 1.5, v = Math.round(s.v * (1 + (Y.gem || 0))); if (Math.hypot(q.x - s.x, q.z - s.z) < far && Math.abs(q.y - s.y) < Math.max(2.4, far)) { this.taken[k] = this.time + 25; q.alloy += v; if (q === e && !q.bot) { this.sound.pick(); this.ui.toast(`+${v} alloy`, ''); this.fx.burst(s.x, s.y + 1.1, s.z, 16, 4, { c: '#8fefff', life: 0.5, s: 0.16, k: 3 }); } } } m.visible = !e || this.time >= (this.taken[i + '_' + e.slot] || 0); }); }

  // ---------- the fast modes ----------
  /** Ready-made bridges on every lane. The host puts broken ones back. */
  layLanes() { let n = 0; for (const L of [...new Set(R.MAP.lanes.flatMap(L => (L ? [L, L + Math.sign(L) * 4] : [0, 4, -4])))]) for (const s of [-1, 1]) for (let x = 42; x > 0; x -= 4) { const [a, b] = R.cellAt(s * x, L); if (!this.build.why(s < 0 ? 0 : 1, R.BRIDGE, a, b, 0, 0)) { const p = this.build.add(s < 0 ? 0 : 1, R.BRIDGE, a, b, 0, 0); p.born = this.time; n++; } } return n; }
  inZone(e) { return e.alive && e.y > -3 && Math.hypot(e.x, e.z) < R.ZONE_R; }
  makeZone() {
    const g = (this.ring = new THREE.Group()), m = o => new THREE.MeshBasicMaterial({ color: '#fff2d8', transparent: true, depthWrite: false, side: THREE.DoubleSide, ...o }), wall = new THREE.Mesh(new THREE.CylinderGeometry(R.ZONE_R, R.ZONE_R, 1.5, 64, 1, true), m({ opacity: 0.2, blending: THREE.AdditiveBlending })), line = new THREE.Mesh(new THREE.TorusGeometry(R.ZONE_R, 0.09, 6, 80), m({ opacity: 0.9 })); wall.position.y = 0.75; line.rotation.x = Math.PI / 2; line.position.y = 0.1; const top = line.clone(); top.material = line.material.clone(); top.material.opacity = 0.35; top.position.y = 1.5; g.add(wall, line, top); this.scene.add(g); this.makeSpots();
  }
  /** Free places on the ground of the middle island. */
  makeSpots() {
    this.spots = []; for (const r of [5.5, 8, 10]) for (let a = 0; a < 12; a++) { const x = Math.sin(a * 0.5236) * r, z = Math.cos(a * 0.5236) * r; if (R.onIsland(x, z, 0.8) && !R.STATIC.some(o => o.kind !== 'island' && x > o.a[0] - 0.8 && x < o.b[0] + 0.8 && z > o.a[2] - 0.8 && z < o.b[2] + 0.8)) this.spots.push({ x, z }); }
  }
  makeGems() {
    this.makeSpots(); this.gemAt = []; this.gemT = []; if (this.host) for (let i = 0; i < R.GEMS; i++) this.gemAt[i] = this.freeSpot(); const g = (this.gemG = new THREE.Group()), geo = new THREE.OctahedronGeometry(0.42), ring = new THREE.TorusGeometry(0.85, 0.045, 6, 40);
    for (let i = 0; i < R.GEMS; i++) { const m = new THREE.Group(), a = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: '#c86bff', emissive: '#a028ff', emissiveIntensity: 1.6, roughness: 0.15, flatShading: true })), b = new THREE.Mesh(ring, new THREE.MeshBasicMaterial({ color: '#d99bff', transparent: true, opacity: 0.8 })); a.scale.set(0.8, 1.35, 0.8); a.position.y = 1.15; a.castShadow = true; b.rotation.x = Math.PI / 2; b.position.y = 0.08; m.add(a, b); m.visible = false; g.add(m); } this.scene.add(g);
  }
  freeSpot() { const o = this.spots.map((_, i) => i).filter(i => !this.gemAt.includes(i)); return o.length ? o[Math.floor(Math.random() * o.length)] : 0; }
  stepGems(dt) {
    if (this.host && !this.over && !this.setup) this.gemAt.forEach((i, n) => { const s = this.spots[i]; if (!s) { if ((this.gemT[n] = (this.gemT[n] || 0) - dt) <= 0) this.gemAt[n] = this.freeSpot(); } else for (const e of this.ents) if (e?.alive && Math.abs(e.y) < 2.4 && Math.hypot(e.x - s.x, e.z - s.z) < 1.6 + (this.pw(e).magnet || 0) * 0.15) { this.score[e.team]++; this.gemAt[n] = 99; this.gemT[n] = 2 + Math.random() * 2; break; } });
    this.gemG.children.forEach((m, n) => { const s = this.spots[this.gemAt[n]]; if (m.userData.i !== this.gemAt[n]) { if (m.visible) { const p = m.position; this.fx.burst(p.x, 1.2, p.z, 26, 5, { c: '#d99bff', life: 0.6, s: 0.2, k: 3 }); const e = this.player, near = e?.alive && Math.hypot(e.x - p.x, e.z - p.z) < 3; if (near) { this.sound.pick(); if (!e.bot) this.ui.toast('+1 crystal', ''); } } m.userData.i = this.gemAt[n]; m.visible = !!s; if (s) m.position.set(s.x, 0, s.z); } m.children[0].rotation.y = this.time * 1.6 + n; m.children[0].position.y = 1.15 + Math.sin(this.time * 2.2 + n) * 0.13; });
  }
  /** One life a round. The host decides when a round is over; everybody stands their own robots up again. */
  stepRounds(dt) {
    if (this.seen !== this.round) { this.seen = this.round; this.roundT = 0; for (const e of this.ents) if (e?.local) this.revive(e); this.ui.call(`Round ${this.round + 1}`, 'One life. Make it count'); }
    this.roundT = (this.roundT || 0) + dt; if (!this.host || this.over || this.setup) return;
    if (this.breakT > 0) { this.breakT -= dt; if (this.breakT <= 0) this.round++; return; } if (this.roundT < 2.5) return;
    const late = this.roundT > R.ROUND_TIME, up = [0, 1].map(t => this.ents.reduce((n, e) => n + (e && e.team === t && e.alive ? 1000 + e.hp + e.sh : 0), 0)); if (up[0] && up[1] && !late) return; // a round that takes too long goes to the squad with more robots, then more armour, left
    if (up[0] !== up[1]) this.score[up[0] > up[1] ? 0 : 1]++; this.breakT = 3;
  }
  stepFast(dt) {
    if (this.gemG) this.stepGems(dt); if (this.rule === 4) this.stepRounds(dt);
    if (this.ring) { const c = new THREE.Color(this.holder >= 0 ? R.TEAM[this.holder] : this.holder === -2 ? '#ffd23c' : '#fff2d8'); for (const m of this.ring.children) m.material.color.lerp(c, Math.min(1, dt * 6)); }
    if (this.over || this.setup || !this.host) return; this.laneT = (this.laneT ?? 10) - dt; if (this.laneT <= 0) { this.laneT = 10; if (this.layLanes()) this.sound.build({ x: 0, y: 0, z: 0 }); }
    if (this.rule === 2) { const n = [0, 0]; for (const e of this.ents) if (e && this.inZone(e)) n[e.team]++; this.holder = n[0] && n[1] ? -2 : n[0] ? 0 : n[1] ? 1 : -1; if (this.holder >= 0) { this.zoneT += dt; if (this.zoneT >= 1) { this.zoneT -= 1; this.score[this.holder]++; } } }
    const [a, b] = this.score; if (a !== b && (Math.max(a, b) >= this.goal || this.left <= 0)) this.finish(a > b ? 0 : 1);
  }
  finish(w) { if (this.over) return; this.over = true; this.winner = w; this.ui.end(this); }

  // ---------- drawing ----------
  draw(e, dt) {
    const r = e.robot, u = r.mat.userData.u; const me = this.player; r.root.visible = e.alive && !(e.slot === this.me && !e.bot && this.hideMe) && !(me && me.team !== e.team && me.alive && this.hidden(e, me.x, me.z)); if (e.alive && e.burnT > this.time && Math.random() < dt * 30) this.fx.burst(e.x, e.y + 0.6 + Math.random() * 1.4, e.z, 2, 1.5, { c: '#ff7a1e', life: 0.45, s: 0.3, k: 2, gr: -4 }); if (e.alive && e.slowT > this.time && Math.random() < dt * 20) this.fx.burst(e.x, e.y + 0.8, e.z, 2, 1.5, { c: '#a8ecff', life: 0.5, s: 0.2, k: 2 }); u.uFlash.value *= Math.exp(-dt * 14); if (!e.alive) return;
    r.root.position.set(e.x, e.y, e.z); const s = Math.sin(e.yaw), c = Math.cos(e.yaw); e.bodyYaw ??= e.yaw; e.bodyYaw += angDiff(e.yaw, e.bodyYaw) * Math.min(1, dt * 18); r.root.rotation.y = e.bodyYaw; if (r.weapon !== e.weapon) r.setWeapon(e.weapon);
    const ph = Math.floor(r.phase / Math.PI); r.pose({ dt, vx: e.vx * c - e.vz * s, vz: e.vx * s + e.vz * c, vy: e.vy, pitch: e.pitch, ground: e.ground, build: e.building }); if (e.ground && Math.floor(r.phase / Math.PI) !== ph && Math.hypot(e.vx, e.vz) > 2) this.sound.step(e.slot === this.me ? null : e); u.uGlow.value = e.safe > 0 ? 1.6 + Math.sin(this.time * 18) * 0.7 : 1;
  }

  // ---------- network ----------
  pack() {
    const e = this.ents.filter(q => q && (q.local || q.handover > this.time)).map(q => [q.slot, Math.round(q.x * 50), Math.round(q.y * 50), Math.round(q.z * 50), Math.round(angDiff(q.yaw, 0) * 100), Math.round(q.pitch * 100), Math.round(q.vx * 10), Math.round(q.vz * 10), (q.ground ? 1 : 0) | (q.alive ? 2 : 0) | (q.out ? 4 : 0) | (q.building ? 8 : 0) | (q.safe > 0 ? 16 : 0), q.weapon, q.shots, Math.ceil(q.hp), Math.ceil(q.sh), q.kills, q.deaths, q.smashed, Math.min(9999, Math.floor(q.alloy)), Math.round(Math.max(0, q.respawn) * 10), q.owned[1] | (q.owned[2] << 1) | (q.owned[3] << 2) | (q.armor << 3)]);
    this.events = this.events.filter(v => this.time - v.at < 2); const d = { e, v: this.events.map(v => [v.s, ...v.ev]) }; if (this.host) d.w = { t: this.teams.map(t => [Math.ceil(t.core), t.power, this.time - t.raid < 1 ? 1 : 0]), b: this.build.encode() }; if (this.host && this.fast) d.w.s = [...this.score, this.holder, this.over ? this.winner : -1, this.round, ...(this.gemAt || [])]; return d;
  }
  receive(from, doc, isHost) {
    for (const a of Array.isArray(doc.e) ? doc.e.slice(0, 6) : []) { const q = Array.isArray(a) && this.ents[a[0]]; if (q && !q.local && q.owner === from) this.apply(q, a); }
    if (isHost && !this.host && doc.w) this.applyWorld(doc.w);
    const seen = (this.seen ||= {}), last = seen[from]; let max = last ?? 0; for (const v of Array.isArray(doc.v) ? doc.v.slice(0, 200) : []) if (Array.isArray(v) && v[0] > (last ?? 0)) { max = Math.max(max, v[0]); if (last !== undefined || this.time > 3) this.event(from, v.slice(1), isHost); } seen[from] = max;
  }
  applyWorld(w, quiet) {
    if (this.fast && Array.isArray(w.s)) { this.score = [clamp(num(w.s[0]) | 0, 0, 999), clamp(num(w.s[1]) | 0, 0, 999)]; this.holder = clamp(num(w.s[2], -1) | 0, -2, 1); this.round = clamp(num(w.s[4]) | 0, 0, 99); if (quiet) this.seen = this.round; if (this.gemAt) for (let i = 0; i < R.GEMS; i++) this.gemAt[i] = clamp(num(w.s[5 + i]) | 0, 0, 99); if ((w.s[3] === 0 || w.s[3] === 1) && !this.over) this.finish(w.s[3]); }
    if (Array.isArray(w.t)) this.teams.forEach((T, i) => { const a = w.t[i]; if (!Array.isArray(a)) return; const c = clamp(num(a[0]), 0, R.CORE_HP); if (c <= 0 && T.core > 0) { if (quiet) T.core = 0; } else T.core = T.core <= 0 && !quiet ? 0 : c; T.power = clamp(a[1] | 0, 0, 2); if (a[2]) T.raid = this.time; });
    if (typeof w.b === 'string' && w.b.length <= R.MAX_PIECES * 5 && w.b !== this.lastB) { this.lastB = w.b; const { added, gone } = this.build.decode(w.b, this.time); if (!quiet) { added.forEach(p => { p.born = this.time; this.unstick(p); }); if (added.length) this.sound.build({ x: added[0].a[0], y: 1, z: added[0].a[2] }); gone.slice(0, 10).forEach(p => this.crumble(p)); if (gone.length) this.sound.boom({ x: gone[0].a[0], y: 1, z: gone[0].a[2] }, 0.7); } } else if (this.lastB === w.b) for (const p of this.build.pieces.values()) if (p.wait && p.wait < this.time) { p.wait = 0; this.lastB = null; }
  }
  apply(q, a, force) {
    const n = i => num(a[i]); q.net = { x: clamp(n(1) / 50, -150, 150), y: clamp(n(2) / 50, -40, 60), z: clamp(n(3) / 50, -150, 150), yaw: n(4) / 100, pitch: clamp(n(5) / 100, -1.5, 1.5), vx: clamp(n(6) / 10, -30, 30), vz: clamp(n(7) / 10, -30, 30), t: this.time }; const f = n(8), alive = !!(f & 2); q.ground = !!(f & 1); q.building = !!(f & 8); q.safe = f & 16 ? 0.2 : 0; if (alive && (!q.alive || force)) { q.x = q.net.x; q.y = q.net.y; q.z = q.net.z; } q.alive = alive; if (f & 4 && !q.out) { q.out = true; if (!force && this.rule !== 4) this.ui.out?.(q); } else if (!(f & 4)) q.out = false;
    q.weapon = clamp(n(9) | 0, 0, 3); q.hp = clamp(n(11), 0, 300); q.sh = clamp(n(12), 0, 300); q.kills = clamp(n(13), 0, 999); q.deaths = clamp(n(14), 0, 999); q.smashed = clamp(n(15), 0, 9999); q.alloy = clamp(n(16), 0, 9999); q.respawn = n(17) / 10; const o = n(18); q.owned = [1, o & 1, (o >> 1) & 1, (o >> 2) & 1]; q.armor = clamp(o >> 3, 0, 2);
    const sh = n(10); if (q.lastShots === undefined || force) q.lastShots = sh; const d = (sh - q.lastShots + 1000) % 1000; q.lastShots = q.shots = sh; q.pend = Math.min(3, (q.pend || 0) + (d < 20 ? d : 0));
  }
  follow(e, dt) {
    const n = e.net; if (!n) return; const age = Math.min(0.25, this.time - n.t), k = Math.min(1, dt * 13), px = n.x + n.vx * age, pz = n.z + n.vz * age; if (Math.hypot(px - e.x, pz - e.z) > 9) { e.x = px; e.z = pz; e.y = n.y; } e.vy = (n.y - e.y) * 6; e.x += (px - e.x) * k; e.y += (n.y - e.y) * k; e.z += (pz - e.z) * k; e.vx = n.vx; e.vz = n.vz; e.yaw += angDiff(n.yaw, e.yaw) * k; e.pitch += (n.pitch - e.pitch) * k; e.cool -= dt; if (e.pend > 0 && e.alive && e.cool <= 0) { e.pend--; e.cool = Math.min(0.1, R.WEAPONS[e.weapon].rate); this.ghostShot(e); }
  }
  ghostShot(e) { // draw someone else's shot; damage arrives as an event
    e.loudAt = this.time;    const W = R.WEAPONS[e.weapon], c = e.glow, m = this.muzzle(e, V()), { o, d } = this.aimRay(e), rail = e.weapon === 2; e.robot.recoil = W.kick; this.sound.shot(e.weapon, e); this.fx.muzzle(m, c, e.weapon ? 1.7 : 1); if (W.rocket) return this.rocket(e.slot, m, d, c, false); for (let i = 0; i < (W.pellets ? 6 : 1); i++) { const h = this.trace(o, this.spread(d, W.spread), W.range, e.team); this.fx.tracer(m, h.p, c, rail ? 0.05 : 0.02, rail ? 0.45 : 0.12, rail); if (h.kind !== 'none') this.fx.impact(h.p, h.n, c, h.kind); }
  }
  event(from, v, isHost) {
    const own = i => this.ents[i]?.owner === from, [k, a, b, c, d] = v, e = this.ents[a], live = !this.setup && !this.over;
    if (k === 'd') { if (e?.local && live && e.safe <= 0 && ((own(b) && this.ents[b].team !== e.team) || (b === -1 && isHost))) { e.robot.mat.userData.u.uFlash.value = 0.5; this.damage(e, clamp(num(c) / 10, 0, 200), b, d | 0); } }
    else if (k === 'k') { if (own(a) || isHost) { if (e) { e.alive = false; this.onKill(a, num(b, -1), c | 0); } } } else if (k === 'x') { if (isHost && this.teams[a]) this.onCore(a, num(b, -1)); } else if (k === 'a') { if (e?.local && isHost) { const q = clamp(num(b), 0, 150); e.alloy += q; if (q < 50) e.smashed++; } }
    else if (this.host && own(a)) { // requests to the host
      if (k === 'p' && live) { const p = this.build.pieces.get(String(b)); if (p && p.team !== e.team) this.pieceDamage(p, clamp(num(c), 0, 250), a); } else if (k === 'c' && live && this.teams[b] && b !== e.team) { this.castles.cores[b].hit = 1; this.coreDamage(b, clamp(num(c), 0, 250), a); }
      else if (k === 'b') { const [, , t, x, z, l, r] = v; if (R.GADGETS.includes(t) && [x, z, l, r].every(Number.isInteger) && r >= 0 && r < 4 && !this.build.why(e.team, t, x, z, l, r)) this.putPiece(e.team, t, x, z, l, r); } else if (k === 'u') this.teamBuy(e.team, String(b));
    }
  }
}
/** Bots wear anything except the three story characters. */
const BOT_SKINS = SKINS.map((s, i) => i + 1).filter(i => !SKINS[i - 1].special);
export function botMaker(self, rnd = Math.random) { const names = [...BOT_NAMES].sort(() => rnd() - 0.5); return i => ({ owner: self, name: names[i], look: encodeLook({ ...randomLook(rnd), skin: rnd() < 0.55 ? BOT_SKINS[Math.floor(rnd() * BOT_SKINS.length)] : 0, lvl: Math.floor(rnd() * 3) }), bot: true }); }
