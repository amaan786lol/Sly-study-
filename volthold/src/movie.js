// The movies: a small film player (actors, moves, gestures, props, cameras, captions) and the films of the story.
import * as THREE from 'three';
import { Kit, rb, sph, tor, cyl, tube, lathe, surfaceMaterial, setDetail } from './kit.js';
import { gear } from './shapes.js';
import { lantern } from './amaan.js';
import { Robot, DEFAULT_LOOK } from './robot.js';
import { NOMAD, ZAY, LAVA, AMAAN } from './skins.js';

const PI = Math.PI, H = PI / 2, GUARD = 14, RAIDER = 19, rnd = (a = 1) => (Math.random() - 0.5) * 2 * a;
const mix = (a, b, k) => a + (b - a) * k, ease = k => k * k * (3 - 2 * k), clamp = k => Math.min(1, Math.max(0, k)), V = a => new THREE.Vector3(...a);
const $ = id => document.getElementById(id);

// ---------- gestures: where the left and right hand go, in chest space ----------
const rest = [[0.52, -0.05, 0.12], [-0.52, -0.05, 0.12]];
const HANDS = {
  rest: () => rest,
  talk: t => [[0.44, 0.14 + Math.sin(t * 2.3) * 0.05, 0.36], [-0.38 + Math.sin(t * 1.7) * 0.07, 0.34 + Math.sin(t * 3.1) * 0.1, 0.44]],
  shrug: t => [[0.62, 0.3 + Math.sin(t * 2) * 0.03, 0.34], [-0.62, 0.3 + Math.sin(t * 2) * 0.03, 0.34]],
  point: t => [rest[0], [-0.3, 0.62 + Math.sin(t * 2) * 0.02, 0.62]],
  crown: t => [rest[0], [-0.16, 1.05 + Math.sin(t * 2) * 0.01, 0.16]],
  cheer: t => [[0.5, 1.08 + Math.sin(t * 9) * 0.07, 0.12], [-0.5, 1.08 + Math.sin(t * 9 + 1) * 0.07, 0.12]],
  wave: t => [rest[0], [-0.55 + Math.sin(t * 8) * 0.14, 1.05, 0.2]],
  hold: t => [[0.17, 0.3 + Math.sin(t * 1.6) * 0.012, 0.47], [-0.17, 0.3 + Math.sin(t * 1.6) * 0.012, 0.47]],
  give: () => [[0.18, 0.42, 0.62], [-0.18, 0.42, 0.62]],
  cross: () => [[-0.1, 0.3, 0.31], [0.1, 0.36, 0.35]],
  work: t => [[0.16, 0.42 + Math.sin(t * 7) * 0.09, 0.52], [-0.16, 0.42 - Math.sin(t * 7) * 0.09, 0.52]],
  tired: t => [[0.3, -0.06 + Math.sin(t * 3) * 0.015, 0.42], [-0.3, -0.06 + Math.sin(t * 3) * 0.015, 0.42]],
  march: t => [[0.5, 0.02, 0.1 + Math.sin(t * 7) * 0.3], [-0.5, 0.02, 0.1 - Math.sin(t * 7) * 0.3]],
  dance: t => [[0.5, 0.6 + Math.sin(t * 6.5) * 0.45, 0.25], [-0.5, 0.6 - Math.sin(t * 6.5) * 0.45, 0.25]],
};

// ---------- props ----------
const PAL = { P: { c: '#cfc6b8', m: 0.1, r: 0.6 }, S: { c: '#a4552c', m: 0.6, r: 0.5 }, D: { c: '#2b2d31', m: 0.6, r: 0.5 }, M: { c: '#b98a4a', m: 0.95, r: 0.32 }, B: { c: '#8b4a33', m: 0, r: 0.9 }, C: { c: '#d9a05a', m: 0, r: 0.85 }, c: { c: '#f0cf94', m: 0, r: 0.9 }, W: { c: '#f4efe6', m: 0, r: 0.8 }, w: { c: '#7a5636', m: 0, r: 0.8 } };
const PROPS = {
  lantern: ['#ffb45a', k => { lantern(k); for (const q of k.parts) q.m = { L: 'G', Y: 'M', S: 'D' }[q.m] || q.m; }],
  heart: ['#ffb45a', k => { k.add(sph(0.15, 28, 20), 'G'); k.add(tor(0.25, 0.018), 'M', [0, 0, 0], [H, 0, 0]); k.add(tor(0.25, 0.018), 'M'); k.add(tor(0.21, 0.012), 'P', [0, 0, 0], [0.6, 0.7, 0]); for (let i = 0; i < 4; i++) k.add(rb(0.06, 0.05, 0.06, 0.012), 'S', [Math.cos(i * H) * 0.25, 0, Math.sin(i * H) * 0.25]); }],
  lamp: ['#ffc56a', k => { k.add(cyl(0.2, 0.28, 0.16, 12, 0.02), 'D', [0, 0.08, 0]); k.add(cyl(0.05, 0.07, 2.9, 12), 'S', [0, 1.5, 0]); k.add(tor(0.22, 0.03, PI, 24), 'S', [0.22, 2.9, 0]); k.add(lathe([[0, 0.3], [0.05, 0.3], [0.2, 0.12], [0.2, 0.08]], 16), 'M', [0.44, 2.62, 0]); k.add(sph(0.13, 18, 14), 'G', [0.44, 2.66, 0]); }],
  pump: ['#7ff0dc', k => { k.add(rb(1.5, 0.3, 1.1, 0.06), 'D', [0, 0.15, 0]); k.add(cyl(0.38, 0.42, 1.2, 20, 0.04), 'S', [-0.25, 0.9, 0]); k.add(tor(0.41, 0.035), 'M', [-0.25, 1.2, 0], [H, 0, 0]); k.add(tor(0.41, 0.035), 'M', [-0.25, 0.6, 0], [H, 0, 0]); k.add(tube(0.16, 0.11, 0.4, 18), 'M', [-0.25, 1.65, 0]); k.add(sph(0.12, 16, 12), 'G', [-0.25, 1.86, 0]); k.add(gear(0.36, 14, 0.12, 0.02), 'M', [0.42, 0.85, 0.2]); k.add(gear(0.22, 10, 0.12, 0.02), 'P', [0.42, 1.34, 0.2]); k.add(rb(0.12, 1.2, 0.12, 0.02), 'D', [0.42, 0.8, 0]); k.add(cyl(0.09, 0.09, 0.1, 14), 'G', [-0.25, 0.9, 0.4], [H, 0, 0]); }],
  relay: ['#8fd8ff', k => { k.add(rb(1.7, 0.35, 1.7, 0.08), 'D', [0, 0.17, 0]); for (const x of [-1, 1]) for (const z of [-1, 1]) k.add(cyl(0.05, 0.08, 5.6, 10), 'P', [x * 0.38, 3, z * 0.38], [z * 0.09, 0, -x * 0.09]); for (let i = 0; i < 6; i++) k.add(rb(0.92 - i * 0.11, 0.06, 0.92 - i * 0.11, 0.02), 'S', [0, 0.8 + i * 0.9, 0]); k.add(tor(0.75, 0.07, 4.6, 36), 'M', [0, 6.1, 0], [0.4, 0, 0.6]); k.add(sph(0.2, 18, 14), 'G', [0, 6.1, 0]); k.add(tor(0.9, 0.075, 2.2, 26), 'D', [0.95, 0.3, 0.1], [H, 0, -0.6]); k.add(cyl(0.045, 0.045, 0.24, 8), 'M', [0.3, 0.3, 1.1], [H, 0, 0.5]); }],
  oven: ['#ff8a2e', k => { k.add(rb(2.4, 0.9, 2, 0.08), 'B', [0, 0.45, 0]); k.add(lathe([[0, 1.35], [0.6, 1.22], [1.05, 0.75], [1.18, 0]], 30), 'P', [0, 0.9, 0]); k.add(cyl(0.2, 0.24, 1.2, 14, 0.03), 'B', [0, 2.6, -0.3]); k.add(rb(1, 0.72, 0.3, 0.1), 'D', [0, 1.24, 1.02]); k.add(rb(0.82, 0.54, 0.08, 0.1), 'G', [0, 1.22, 1.17]); k.add(rb(1.3, 0.12, 0.6, 0.03), 'w', [0, 0.86, 1.25]); }],
  bread: ['#ffb45a', k => { k.add(sph(0.2, 22, 14), 'C', [0, 0, 0], [0, 0, 0], [1.25, 0.7, 0.82]); for (let i = -1; i < 2; i++) k.add(rb(0.03, 0.025, 0.2, 0.01), 'c', [i * 0.1, 0.13 - Math.abs(i) * 0.015, 0], [0, 0.5, -i * 0.3]); }],
  table: ['#ffb45a', k => { k.add(rb(2.6, 0.1, 1, 0.03), 'w', [0, 0.95, 0]); for (const x of [-1, 1]) for (const z of [-1, 1]) k.add(rb(0.1, 0.9, 0.1, 0.02), 'w', [x * 1.15, 0.45, z * 0.38]); k.add(rb(1, 0.02, 1.02, 0.005), 'W', [0, 1.01, 0]); }],
};
const holo = (geo, c) => { const m = new THREE.LineSegments(new THREE.WireframeGeometry(geo), new THREE.LineBasicMaterial({ color: c, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false })); geo.dispose(); return m; };
/** Clockmaker drawings hanging in the air. */
const PLANS = { planHeart: () => { const g = new THREE.Group(); g.add(holo(new THREE.IcosahedronGeometry(0.42, 1), '#ffb65c'), holo(new THREE.TorusGeometry(0.72, 0.03, 4, 32), '#5fe3d3')); const b = holo(new THREE.TorusGeometry(0.72, 0.03, 4, 32), '#5fe3d3'); b.rotation.y = H; g.add(b); return g; }, planCrown: () => { const g = new THREE.Group(); g.add(holo(new THREE.CylinderGeometry(0.42, 0.38, 0.22, 20, 1, true), '#ffd76a')); for (let i = 0; i < 8; i++) { const c = holo(new THREE.ConeGeometry(0.1, 0.34, 4), '#ffd76a'); c.position.set(Math.cos(i * PI / 4) * 0.4, 0.27, Math.sin(i * PI / 4) * 0.4); g.add(c); } return g; }, planWheel: () => { const g = new THREE.Group(); g.add(holo(new THREE.TorusGeometry(0.95, 0.07, 5, 36), '#5fe3d3')); for (let i = 0; i < 3; i++) { const c = holo(new THREE.BoxGeometry(1.8, 0.05, 0.05), '#5fe3d3'); c.rotation.z = i * PI / 3; g.add(c); } return g; } };

export const NIGHT = { zen: [0.008, 0.012, 0.035], mid: [0.025, 0.04, 0.1], hor: [0.12, 0.11, 0.19], glow: [0.35, 0.35, 0.55], stars: 1.7, lit: [0.16, 0.17, 0.27], dark: [0.04, 0.05, 0.1], haze: '#262b41', sun: '#a9bcf0', sunI: 1.3, hemi: ['#5c6fa5', '#2a2430', 0.4], envI: 0.32 };
const VOICE = { Zay: [250, 'triangle'], MN: [150, 'square'], Amaan: [320, 'sine'], Hollow: [112, 'triangle'], 'Master of Lava': [58, 'sawtooth'] };
const ID = { Zay: 'zay', MN: 'mn', Amaan: 'amaan', Hollow: 'hollow', 'Master of Lava': 'lava' };
export const lineTime = s => 1.5 + s.length * 0.062;

export class Movie {
  /** env: {scene, map(i, over), fx, sound, world}. film: {map, cast: {id: skin or [skin, size, detail]}, props: {id: kind}, shots}. done() runs at the end. */
  constructor(env, film, done) {
    this.env = env; this.film = film; this.done = done; this.A = {}; this.O = {}; this.T = 0; this.i = -1; this.hot = false; this.pos = new THREE.Vector3(); this.see = new THREE.Vector3();
    for (const [id, c] of Object.entries(film.cast)) {
      const [skin, size = 1, d = 0.85] = Array.isArray(c) ? c : [c]; setDetail(d); let r; try { r = new Robot({ ...DEFAULT_LOOK, frame: 1, skin, lvl: 0 }); } finally { setDetail(1); }
      r.guns.forEach(g => (g.visible = false)); r.size = r.root.scale.x * size; r.root.scale.setScalar(r.size); r.root.visible = false; env.scene.add(r.root);
      this.A[id] = { id, r, p: [0, 0, 0], a: [0, 0, 0], b: null, yaw: 0, want: 0, g: 'rest', drop: 0, dropTo: 0, kneel: false, sit: false, hands: rest.map(q => V(q)), glow: 1, tilt: 0, tiltTo: 0, t: Math.random() * 9 };
    }
    for (const [id, kind] of Object.entries(film.props || {})) {
      let g; if (PLANS[kind]) g = PLANS[kind](); else { const [c, make] = PROPS[kind], k = new Kit(); make(k); const mat = surfaceMaterial({ grain: 0.5 }); g = new THREE.Mesh(k.build({ ...PAL, G: { c, m: 0, r: 0.4, e: 2.8 } }), mat); g.castShadow = g.receiveShadow = true; }
      g.visible = false; env.scene.add(g); this.O[id] = g;
    }
    this.key = new THREE.PointLight('#ffe9d0', 0, 12, 1.5); this.lamp = new THREE.PointLight('#ffb45a', 0, 16, 1.6); env.scene.add(this.key, this.lamp); this.next();
  }
  get shot() { return this.film.shots[this.i]; }
  next() {
    if (this.over) return; const s = this.film.shots[++this.i]; if (!s) return this.end(); this.t = 0; this.cues = [...(s.fx || [])]; this.len = Math.max(s.t || 0, s.say ? lineTime(s.say[1]) : 0) || 3; this.said = 0;
    if (s.map !== undefined || this.i === 0) this.env.map(s.map ?? this.film.map, s.night ? NIGHT : undefined);
    if (s.map !== undefined || s.fade || this.i === 0) { const f = $('film-fade'); f.style.transition = 'none'; f.style.opacity = 1; void f.offsetWidth; f.style.transition = 'opacity .7s'; f.style.opacity = 0; }
    if (s.hot !== undefined) this.hot = s.hot;
    for (const [id, o] of Object.entries(s.act || {})) {
      const a = this.A[id]; if (o.hide) { a.r.root.visible = false; continue; } a.r.root.visible = true; if (o.at) a.p = [o.at[0], o.at[2] ?? 0, o.at[1]]; a.a = [...a.p]; a.b = o.to ? [o.to[0], o.to[2] ?? 0, o.to[1]] : null; a.arc = o.arc || 0; a.wait = o.wait || 0; a.dur = o.dur; a.look = o.look; a.fly = !!o.fly;
      if (o.g) a.g = o.g; if (o.glow !== undefined) a.glow = o.glow; if (o.tilt !== undefined) a.tiltTo = o.tilt; a.kneel = !!o.kneel; a.sit = !!o.sit; a.dropTo = o.kneel ? 0.42 : o.sit ? 0.6 : 0;
      if (o.face !== undefined) a.want = typeof o.face === 'string' ? this.toward(a, o.face) : o.face; else if (a.b) a.want = Math.atan2(a.b[0] - a.p[0], a.b[2] - a.p[2]); if (o.at) { a.yaw = a.want; a.drop = a.dropTo; a.tilt = a.tiltTo; }
    }
    for (const [id, o] of Object.entries(s.put || {})) { const g = this.O[id]; if (o === null) { g.visible = false; continue; } g.visible = true; if (o.at) g.position.set(o.at[0], o.at[2] ?? 0, o.at[1]); if (o.yaw !== undefined) g.rotation.set(0, o.yaw, 0); if (o.s) g.scale.setScalar(o.s); if (o.glow !== undefined && g.material) g.material.userData.u.uGlow.value = o.glow; }
    const who = s.say?.[0], cap = $('film-cap'); cap.hidden = !s.say; $('film-who').textContent = who === 'MN' ? 'MN, the Mechanical Nomad' : who || ''; $('film-who').className = who === 'MN' ? 'mn' : who === 'Master of Lava' ? 'lava' : who === 'Amaan' ? 'amaan' : ''; $('film-text').textContent = s.say?.[1] || '';
    const T = $('film-title'); T.hidden = !s.title; if (s.title) { T.replaceChildren(...s.title.map((x, i) => { const e = document.createElement(i ? 'b' : 'span'); e.textContent = x; return e; })); }
  }
  end() { if (this.over) return; this.over = true; this.dispose(); this.done?.(); }
  dispose() { this.over = true; for (const a of Object.values(this.A)) { this.env.scene.remove(a.r.root); a.r.dispose(); } for (const g of Object.values(this.O)) { this.env.scene.remove(g); g.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); }); } this.env.scene.remove(this.key, this.lamp); this.extra?.forEach(o => this.env.scene.remove(o)); }
  toward(a, id) { const q = this.A[id] ? this.A[id].p : [this.O[id].position.x, 0, this.O[id].position.z]; return Math.atan2(q[0] - a.p[0], q[2] - a.p[2]); }
  /** World position of an actor's head, chest or hands. */
  part(id, k = 'head') { const n = this.A[id].r.n, v = new THREE.Vector3(); this.A[id].r.root.updateWorldMatrix(true, true); return k === 'hands' ? n.chest.localToWorld(v.set(0, 0.36, 0.6)) : n[k].localToWorld(v.set(0, k === 'head' ? 0.14 : 0.3, 0)); }
  update(cam, dt, W, H2) {
    const s = this.shot, { fx, sound } = this.env; if (!s || this.over) return this.pos; this.t += dt; this.T += dt; const k = clamp(this.t / this.len);
    while (this.cues.length && this.cues[0][0] <= this.t) this.cues.shift()[1](this);
    for (const a of Object.values(this.A)) { if (a.r.root.visible) this.act(a, dt, s); }
    s.tick?.(this, dt, k); if (this.O.heart?.visible && !this.still) { this.O.heart.rotation.y += dt * 0.8; } 
    // babble: each robot has its own voice
    if (s.say && VOICE[s.say[0]] && this.t < s.say[1].length * 0.05 && this.t > this.said) { const [f, w] = VOICE[s.say[0]], c = s.say[1].charCodeAt(Math.floor(this.t / 0.05)) || 32; this.said = this.t + 0.085; if (c !== 32 && c !== 46) sound.tone(f * (0.86 + (c % 9) * 0.045), f * (0.8 + (c % 5) * 0.06), 0.075, 0.075, w); }
    this.camera(cam, dt, k, s, W, H2); if (this.t >= this.len) this.next(); return this.see;
  }
  act(a, dt, s) {
    const r = a.r, old = [...a.p]; a.t += dt; if (a.b) { const D = a.dur || this.len - a.wait, k = clamp((this.t - a.wait) / D), e = a.arc || a.fly ? ease(k) : k; for (let i = 0; i < 3; i++) a.p[i] = mix(a.a[i], a.b[i], e); a.p[1] += Math.sin(k * PI) * a.arc; if (k >= 1) { a.a = [...a.b]; a.b = null; if (a.arc) { r.land = 1; this.env.sound.hiss(300, 90, 0.2, 0.3); } } }
    const vx = dt ? (a.p[0] - old[0]) / dt : 0, vz = dt ? (a.p[2] - old[2]) / dt : 0, vy = dt ? (a.p[1] - old[1]) / dt : 0, air = a.fly || (a.arc && a.b && this.t > a.wait), moving = Math.hypot(vx, vz) > 0.3;
    if (a.look && !moving) a.want = this.toward(a, a.look); let d = (a.want - a.yaw) % (PI * 2); if (d > PI) d -= PI * 2; if (d < -PI) d += PI * 2; a.yaw += d * Math.min(1, dt * 6); a.drop = mix(a.drop, a.dropTo, Math.min(1, dt * 5)); a.tilt = mix(a.tilt, a.tiltTo, Math.min(1, dt * 2.2));
    const c = Math.cos(a.yaw), n = Math.sin(a.yaw), z = r.size > 1.3 ? r.size : 1, q = Math.min(1, a.drop / 0.42);
    r.pose({ dt, vx: (vx * c - vz * n) / z, vz: (vx * n + vz * c) / z, vy, ground: !air, idle: true, drop: a.drop, fR: a.sit ? [0.62, -1.1] : a.kneel ? [-0.5 * q, 0.95 * q] : null, fL: a.sit ? [0.62, -1.1] : a.kneel ? [0.22 * q, 0] : null });
    const say = s.say && this.name(s.say[0]) === a.id && this.t < s.say[1].length * 0.052, g = say && a.g === 'rest' ? 'talk' : moving && a.g === 'rest' && !air ? 'march' : a.g, h = HANDS[g](g === 'march' ? r.phase / 7 * 1 : a.t); a.hands.forEach((v, i) => v.lerp(V(h[i]), Math.min(1, dt * 7))); r.arms(a.hands[0], a.hands[1]);
    const N = r.n; N.chest.rotation.y = g === 'dance' ? Math.sin(a.t * 6.5) * 0.25 : 0; N.head.rotation.y = Math.sin(a.t * 0.7) * 0.12; if (say) N.head.rotation.x += Math.sin(a.t * 9) * 0.05; if (a.g === 'tired') N.head.rotation.x += 0.35; if (a.nod) N.head.rotation.x += a.nod; if (g === 'dance') N.hips.position.y += Math.abs(Math.sin(a.t * 6.5)) * 0.09;
    r.mat.userData.u.uGlow.value = a.glow; r.root.position.set(a.p[0], a.p[1], a.p[2]); r.root.rotation.set(0, a.yaw, 0); if (a.tilt) r.root.rotateX(-a.tilt);
    if (air && a.fly && Math.random() < dt * 60) for (const x of [-0.16, 0.16]) this.env.fx.jet(N.chest.localToWorld(new THREE.Vector3(x, 0.1, -0.3)), '#ffb45a');
  }
  name(who) { return ID[who]; }
  camera(cam, dt, k, s, W, H2) {
    const c = s.cam, e = c.lin ? k : ease(k), at = q => (typeof q === 'function' ? q(this) : q.isVector3 ? q : V(q)), A = at(c.a), P = at(c.p), b = c.b ? at(c.b) : A, q = c.q ? at(c.q) : P, tall = W / H2 < 1, w = 0.012, t = this.T, sh = this.env.fx.shake;
    this.pos.copy(A).lerp(b, e); if (this.pos.x < -51.4 && this.pos.y < 6 && Math.abs(this.pos.z) > 1.5) this.pos.x = -51.4; /* never inside the fort wall */ this.see.copy(P).lerp(q, e); cam.position.copy(this.pos); cam.position.x += Math.sin(t * 0.9) * w + rnd(sh * 0.12); cam.position.y += Math.sin(t * 1.3) * w + rnd(sh * 0.12); cam.lookAt(this.see); const f = c.f ? mix(c.f, c.g || c.f, e) : 40;
    cam.fov = tall ? Math.min(100, 2 * Math.atan(Math.tan(f * PI / 360) * 1.75) * 180 / PI) : f; cam.setViewOffset(W, H2, 0, H2 * (tall ? 0.06 : 0.05), W, H2); cam.updateProjectionMatrix();
    this.key.position.copy(this.pos).lerp(this.see, 0.35); this.key.position.y += 1.2; this.key.intensity = s.key ?? 9; const L = s.light; if (L) { this.lamp.position.copy(at(L[0])); this.lamp.color.set(L[1]); this.lamp.distance = L[3] || 16; this.lamp.intensity = typeof L[2] === 'function' ? L[2](k, this) : L[2]; } else this.lamp.intensity = 0;
  }
}

// ---------- helpers for directing ----------
const X = -47.4, Zz = -1.75, Mz = 1.75; // the front edge of the home island
const boom = (p, r = 3, c) => f => { f.env.fx.explode(...p, r, c); f.env.fx.shake = Math.max(f.env.fx.shake, 0.5); f.env.sound.hiss(600, 60, 0.9, 0.7); f.env.sound.tone(90, 28, 0.7, 0.7, 'sine'); };
const spark = (p, c = '#8fe6ff', n = 12) => f => { f.env.fx.burst(...p, n, 5, { c, life: 0.5, s: 0.08, gr: 10, k: 5 }); f.env.sound.hiss(5000, 1800, 0.12, 0.25); };
const thunk = (id, on = false) => f => { const g = f.O[id]; if (g) g.material.userData.u.uGlow.value = on ? 1 : 0; else f.A[id].glow = on ? 1 : 0.02; f.env.sound.tone(on ? 330 : 130, on ? 660 : 45, on ? 0.35 : 0.3, 0.35, on ? 'sine' : 'triangle'); };
const chord = (up = true) => f => (up ? [262, 330, 392, 523] : [196, 233, 294]).forEach((n, i) => f.env.sound.tone(n, n, 2.2, 0.12, 'sine', null, 60, i * 0.14));
const drift = (c, n, box, vy = 0.5) => (f, dt) => { if (Math.random() < dt * n) f.env.fx.spawn(box[0] + rnd(box[3]), box[1] + rnd(box[4]), box[2] + rnd(box[5]), rnd(0.4), vy, rnd(0.4), { c, s: 0.07, life: 2.2, k: 3 }); };
const all = (...fs) => (f, dt, k) => fs.forEach(q => q(f, dt, k)), carryAs = (o, id) => f => f.O[o].position.copy(f.part(id, 'hands')), carry = id => f => { f.O.heart.position.copy(f.part(id, 'hands')); };
/** Close shot of a head. side: which side of the face the camera is on. */
const face = (id, side = 1, d = 2, f = 34) => ({ a: m => { const p = m.part(id), y = m.A[id].yaw + side * 0.55, z = m.A[id].r.size; return p.add(V([Math.sin(y) * d * z, 0.02, Math.cos(y) * d * z])); }, b: m => { const p = m.part(id), y = m.A[id].yaw + side * 0.45, z = m.A[id].r.size; return p.add(V([Math.sin(y) * d * 0.88 * z, 0.05, Math.cos(y) * d * 0.88 * z])); }, p: m => m.part(id).add(V([0, -0.16 * m.A[id].r.size, 0])), f });
const card = (n, t) => ['Chapter ' + n, t];

// ---------- the opening of every chapter ----------
/** Turns the lines before a fight into a filmed talk: they walk up to each other, and the camera follows whoever speaks. */
export function opening(ch, n) {
  const giant = ch.before.some(l => l[0] === 'Master of Lava'), spoke = who => ch.before.some(l => l[0] === who), two = spoke('Hollow') ? 'hollow' : 'mn', near = spoke('MN') || spoke('Hollow'), cast = { zay: ZAY }; if (spoke('MN')) cast.mn = NOMAD; if (spoke('Hollow')) cast.hollow = 8; if (spoke('Amaan')) cast.amaan = AMAAN; let here = false; if (giant) cast.lava = [LAVA, 5, 0.7]; let narr = 0, met = false, last = 0;
  const shots = ch.before.map(([who, text], i) => {
    const s = { say: [who, text], act: {} }; if (i === 0) { s.title = card(n, ch.title); s.t = 5; }
    if (!who) { const v = narr++; s.cam = v === 0 ? { a: [X - 9, 8, 8], b: [X - 3.8, 4.6, 5], p: [X + 6, 2, 0], q: [X, 1.5, 0], f: 50 } : v === 1 ? { a: [X + 7, 1.3, -5], b: [X + 5, 1.7, -3.4], p: [X, 1.4, 0.5], f: 42 } : { a: [X - 5, 1, 5], b: [X - 5, 2.6, 4], p: [X + 2, 2.4, 0], f: 48 };
      if (v === 0) s.act.zay = { at: [X - 9, -1], to: [X, Zz], g: 'rest' }; if (v === 1 && near && !met) { s.act[two] = { at: [X + 13, 0.3], to: [X + 0.4, Mz] }; s.act.zay = { look: two, g: 'cross' }; met = true; s.t = 5; } return s; }
    const id = ID[who]; if (i === 0 || last === 0 && id !== 'zay') s.act.zay = { at: [X, Zz], face: 0 };
    if (id === 'amaan') { // Amaan stands on Zay's other side
      const o = met ? two : 'zay'; s.act.amaan = here ? { look: o, g: ['point', 'talk', 'shrug'][last % 3] } : { at: [X - 5, Zz - 3.4], to: [X - 0.3, Zz - 1.9], dur: 2, look: o, g: 'rest' }; if (last) s.act.zay = { look: 'amaan', g: 'rest' }; else s.act.zay = { at: [X, Zz], look: 'amaan', g: 'rest' };
      s.cam = here ? face('amaan', 1, 2.2) : { a: [X + 4.2, 1.6, Zz + 1.6], b: [X + 3.2, 1.75, Zz + 0.6], p: [X - 0.6, 1.55, Zz - 1.3], f: 42 }; if (!here) s.t = 4.6; here = true; last++; return s; }
    if (id === two && !met) { s.act[two] = { at: [X + 9, 0.6], to: [X, Mz], dur: 2.6, g: 'rest' }; s.act.zay = { look: two, g: 'rest' }; s.cam = { a: [X - 2.6, 1.9, Zz - 1.6], b: [X - 2.2, 1.9, Zz - 1.2], p: [X + 2.4, 1.5, 1.2], q: [X + 0.4, 1.6, Mz], f: 44 }; s.t = 4.2; met = true; last++; return s; }
    if (id === 'lava') { s.act.lava = last && ch.before.slice(0, i).some(l => l[0] === who) ? { g: 'point' } : { at: [X + 26, 0, -16], to: [X + 26, 0, -6.4], dur: 2.6, face: -H, g: 'rest' }; s.t = 5; s.cam = i % 4 === 1 ? { a: [X - 4, 1.1, 3.4], b: [X - 3.4, 1.3, 2.6], p: [X + 14, 2, 0], q: [X + 20, 3, 0], f: 46 } : { a: [X + 14, 5, -5], b: [X + 15.5, 5.4, -3.6], p: [X + 26, 3.7, 0], f: 48 }; s.light = [[X + 16, 5, 0], '#ff6a2e', 420, 34]; s.tick = drift('#ff7a2a', 40, [X + 18, 0, 0, 8, 3, 8], 2); if (i < 3) s.fx = [[0.2, f => { f.env.fx.shake = 1; f.env.sound.tone(50, 26, 2, 0.8, 'sawtooth'); }]]; return s; }
    const o = id !== 'zay' ? 'zay' : here && ch.before[i - 1]?.[0] === 'Amaan' ? 'amaan' : met ? two : here ? 'amaan' : two; s.act[id] = { ...(met || o === 'amaan' ? { look: o } : { face: 0.9 }), g: ['rest', 'point', 'shrug', 'cross'][last++ % 4] }; if (met || o === 'amaan') s.act[o] = { look: id, g: 'rest' };
    s.cam = i % 3 === 2 && met ? { a: [X - 5.2, 1.9, 1.4], b: [X - 4.8, 2, 0.2], p: [X, 1.45, 0], f: 42 } : face(id, id === 'zay' ? -1 : 1, 2.1); return s;
  });
  return { map: ch.map, cast, shots };
}

// ---------- the film after every chapter ----------
const dead = (x, z, yaw, tilt = 1.48, y = 0.3) => ({ at: [x, z, y], face: yaw, tilt, glow: 0.02, g: 'rest' });
export const FILMS = [
  // 1. The gate holds. MN signs the crown.
  (a, t) => ({ map: 0, cast: { zay: ZAY, mn: NOMAD }, shots: [
    { title: card(1, 'The gate holds'), t: 4.6, act: { mn: { at: [X, 2], kneel: true, face: PI, g: 'tired' }, zay: { at: [X - 7, -1.2], to: [X, -1.6], g: 'rest' } }, cam: { a: [X + 6.5, 0.9, 5.5], b: [X + 4.6, 1.5, 3.6], p: [X - 2, 1.4, 0], f: 44 }, tick: drift('#ffb45a', 14, [X, 1.5, 1, 4, 1.5, 4]), fx: [[0.4, spark([X, 1.5, 2.4])], [2.2, spark([X, 1.6, 2.4])]] },
    { say: a[0], t: 4.4, act: { mn: { look: 'zay', g: 'rest' }, zay: { look: 'mn', g: 'cross' } }, cam: { a: [X + 4.4, 1.5, 4.4], b: [X + 3.4, 1.7, 3.8], p: [X - 2, 2, 1], f: 40 } },
    { say: a[1], act: { zay: { look: 'mn', g: 'shrug' } }, cam: face('zay', -1) },
    { say: a[2], act: { mn: { look: 'zay', g: 'point' } }, cam: { a: [X - 1.5, 2.1, -3.7], b: [X - 1.2, 2.05, -3.2], p: [X, 1.75, 2], f: 36 } },
    { t: 4.4, hot: true, act: { mn: { to: [X + 30, 0, 12], fly: true, wait: 0.5, g: 'cheer' }, zay: { look: 'mn', g: 'rest' } }, fx: [[0.5, f => { f.env.sound.hiss(300, 2400, 1.6, 0.5); boom([X, 0.2, 2], 1.6, '#5fe3d3')(f); }]], cam: { a: [X - 5, 1, -4], b: [X - 4.4, 1.2, -3.6], p: f => f.part('mn', 'chest'), f: 48 } },
    { t: 5.4, hot: false, act: { zay: { face: 1.2, g: 'crown' } }, fx: [[1.6, spark([X + 0.2, 2.6, -1.5], '#ffd76a', 20)], [1.7, chord()]], cam: { a: [X + 3.4, 1.7, -0.4], b: [X + 1.5, 2.5, -0.9], p: [X, 1.7, -1.6], q: [X, 2.25, -1.6], f: 38 }, light: [[X + 0.8, 2.9, -1.2], '#ffd76a', k => k * 22] },
  ] }),
  // 2. One night, all the lights.
  a => ({ map: 1, cast: { zay: ZAY, mn: NOMAD, amaan: AMAAN, d1: [RAIDER, 1, 0.5], d2: [1, 1, 0.5], d3: [15, 1, 0.5] }, props: { pump: 'pump', l1: 'lamp', l2: 'lamp', l3: 'lamp', oven: 'oven' }, shots: [
    { title: card(2, 'What the machines were'), t: 5, act: { d1: dead(X, 0.6, 0.6), d2: dead(X + 1, 3.6, 2.4), d3: dead(X - 0.6, -3.4, -0.6), zay: { at: [X - 7, 0], to: [X - 1.9, 0.8], g: 'rest' } }, put: { pump: { at: [X + 1.4, -1.4], yaw: -0.7, glow: 0 }, l1: { at: [X - 1, 5], yaw: 1, glow: 0 }, l2: { at: [X + 2, -4.6], yaw: 2, glow: 0 }, l3: { at: [X + 2.4, 2], yaw: 3, glow: 0 }, oven: { at: [X - 0.4, -6.2], yaw: -0.9, glow: 0 } }, cam: { a: [X + 5, 0.8, 6.5], b: [X + 5, 1.6, 0.4], p: [X, 0.6, 3], q: [X, 0.9, -1], f: 46, lin: true } },
    { say: a[0], act: { zay: { look: 'd1', kneel: true, g: 'work' } }, cam: { a: [X + 2.6, 1.2, 3.4], b: [X + 1.9, 1.5, 2.9], p: [X - 1.2, 1.2, 0.6], f: 42 } },
    { say: ['MN', 'A whole country, king.'], map: 1, night: true, t: 4.4, key: 3, act: { zay: { hide: 1 }, d1: { at: [X, 0.6], face: -1.3, tilt: 0, glow: 1, g: 'wave' }, d2: { at: [X + 1, 3.6], face: -1.8, tilt: 0, glow: 1, g: 'dance' }, d3: { at: [X - 0.6, -3.6], look: 'oven', tilt: 0, glow: 1, g: 'work' } }, put: { pump: { glow: 1 }, l1: { glow: 1 }, l2: { glow: 1 }, l3: { glow: 1 }, oven: { glow: 1 } }, cam: { a: [X - 3.9, 1.5, 3], b: [X - 4, 2, 1.2], p: [X, 1.5, 0], q: [X, 1.45, -0.6], f: 66 }, light: [[X - 1.6, 2.6, 0], '#ffb45a', 46], fx: [[0.3, chord()]] },
    { say: ['MN', 'It went dark in one night.'], t: 6, key: 2, act: { d1: { g: 'rest', look: 'd3' }, d2: { g: 'rest', look: 'd1' } }, cam: { a: [X - 4, 2, 1.2], b: [X - 4, 3.2, -0.4], p: [X, 1.45, -0.6], f: 66 }, light: [[X - 1.6, 2.6, 0], '#ffb45a', k => Math.max(0, 46 * (1 - k * 1.4))], fx: [[0.7, thunk('l1')], [1.3, thunk('l2')], [1.8, thunk('l3')], [2.4, thunk('oven')], [2.9, thunk('pump')], [3.5, f => { thunk('d3')(f); f.A.d3.g = 'tired'; }], [4, f => { thunk('d2')(f); f.A.d2.g = 'tired'; }], [4.6, f => { thunk('d1')(f); f.A.d1.g = 'tired'; }]] },
    { say: ['MN', 'Ask yourself which night.'], map: 1, t: 4.6, act: { d1: dead(X, 0.6, 0.6), d2: dead(X + 1, 3.6, 2.4), d3: dead(X - 0.6, -3.4, -0.6), zay: { at: [X - 1.9, 0.8], look: 'mn', tilt: 0, glow: 1, g: 'rest' }, mn: { at: [X + 4, 0, 0], face: -H, g: 'cross' } }, put: { pump: { glow: 0 }, oven: { glow: 0 } }, cam: { a: [X - 5, 1.8, 3], b: [X - 4.2, 1.8, 2.2], p: [X + 3, 1.5, 0.1], f: 34 } },
    { t: 5, act: { mn: { hide: 1 }, zay: { look: 'd1', kneel: true, g: 'give' } }, put: { l3: { glow: 0 } }, cam: { a: [X + 2.8, 1.6, 4.4], b: [X + 4.2, 3.4, 6.4], p: [X - 0.4, 0.9, 0.9], q: [X + 0.4, 1.4, 1], f: 40 }, fx: [[1.4, thunk('l3', true)], [1.5, f => { f.A.d1.glow = 1; }], [2.5, thunk('l3')], [2.6, thunk('d1')]], light: [[X + 2, 2.6, 2], '#ffc56a', k => (k > 0.28 && k < 0.5 ? 20 : 0)] },
    { say: a[2], t: 6.4, key: 5, act: { zay: { at: [X - 1.9, 0.8], look: 'amaan', kneel: false, g: 'rest' }, amaan: { at: [X + 7, -3.4], to: [X + 0.2, -1.4], dur: 3.8, g: 'rest', look: 'zay' } }, cam: { a: [X - 2.6, 1.6, -5], b: [X - 2.1, 1.75, -4.2], p: [X + 2.6, 1.6, -1.4], q: [X - 0.4, 1.6, -0.6], f: 44 }, light: [f => f.part('amaan').add(V([0, 0.5, 0])), '#ffbe55', 16], fx: [[3.9, chord()]] },
    { say: a[3], act: { zay: { look: 'amaan', g: 'talk' } }, cam: face('zay', -1, 2.2), light: [f => f.part('amaan').add(V([0, 0.5, 0])), '#ffbe55', 14] },
    { say: a[4], t: 5.6, act: { amaan: { look: 'zay', g: 'point' }, zay: { look: 'amaan', g: 'rest' } }, cam: face('amaan', 1, 2.2), light: [f => f.part('amaan').add(V([0, 0.5, 0])), '#ffbe55', 14] },
    { t: 4.6, act: { amaan: { to: [X - 8, -3], dur: 4.6, g: 'rest' }, zay: { to: [X - 9, 0.4], dur: 4.6, g: 'rest' } }, cam: { a: [X + 4, 1.2, 1.4], b: [X + 5, 2.4, 1.8], p: [X - 3, 1.5, -0.6], f: 44 }, light: [f => f.part('amaan').add(V([0, 0.5, 0])), '#ffbe55', 16], fx: [[0.6, chord()]] },
  ] }),
  // 3. The cut cable.
  a => ({ map: 2, cast: { zay: ZAY, mn: NOMAD }, props: { relay: 'relay' }, shots: [
    { title: card(3, 'The cut'), t: 5, act: { zay: { at: [X - 5, -4], to: [X - 0.4, 0.3], g: 'rest' } }, put: { relay: { at: [X + 0.4, 2.6], yaw: 0.4, glow: 0 } }, cam: { a: [X - 6, 1, 6.5], b: [X - 5.4, 2, 4.6], p: [X + 1, 4.8, 2], q: [X, 1.8, 1.4], f: 50 }, tick: drift('#dff2ff', 30, [X - 2, 3, 2, 5, 2, 5], -0.6), fx: [[1.4, spark([X + 1.4, 0.5, 2.7])], [3.1, spark([X + 1.4, 0.5, 2.7])]] },
    { say: a[0], act: { zay: { look: 'relay', kneel: true, g: 'work' } }, cam: { a: [X + 4.2, 1.5, -1.4], b: [X + 3.4, 1.5, -0.8], p: [X, 1.45, 0.7], f: 40 }, tick: drift('#dff2ff', 30, [X, 2, 1, 4, 2, 4], -0.6), fx: [[0.9, spark([X + 1, 0.5, 1.9])], [2.6, spark([X + 1, 0.5, 1.9])]] },
    { say: a[1], t: 5.6, act: { mn: { at: [X - 4.4, -3.4], to: [X - 1.8, -2.4], dur: 2, look: 'zay' }, zay: { look: 'mn', g: 'rest' } }, cam: { a: [X - 5.4, 0.8, -6], b: [X - 4.6, 1.2, -5.4], p: [X - 1.4, 2.3, -1.6], f: 46 }, tick: drift('#dff2ff', 30, [X - 2, 3, -2, 4, 2, 4], -0.6) },
    { t: 5.4, hot: true, act: { zay: { face: H, g: 'rest' }, mn: { face: H, g: 'point' } }, put: { relay: { glow: 1 } }, fx: [[0.6, f => { const q = [X + 0.4, 6.1, 2.6]; f.env.fx.tracer(q, [X + 90, 12, 10], '#8fd8ff', 0.09, 1.6, true); f.env.sound.tone(200, 900, 1.4, 0.3, 'sine'); }], [2.1, thunk('relay')], [2.2, spark([X + 0.4, 6.1, 2.6], '#8fd8ff', 24)]], cam: { a: [X - 7, 1.6, -0.6], b: [X - 6, 2.6, -0.4], p: [X + 4, 3.4, 1], f: 52 }, light: [[X, 5, 2], '#8fd8ff', k => (k > 0.1 && k < 0.4 ? 60 : 0)] },
    { t: 4.6, hot: false, act: { mn: { hide: 1 }, zay: { at: [X - 0.4, 0.3], face: -2.4, g: 'rest' } }, cam: { a: [X - 3.2, 1.7, -2.4], b: [X - 6.6, 4, -5], p: [X - 0.2, 1.6, 0.4], f: 40 }, tick: drift('#dff2ff', 40, [X - 2, 3, -1, 5, 2, 5], -0.6), fx: [[0.4, chord(false)]] },
  ] }),
  // 4. The drawings, and the guards.
  a => ({ map: 3, cast: { zay: ZAY, mn: NOMAD, g1: [GUARD, 1, 0.55], g2: [GUARD, 1, 0.55] }, props: { heart: 'heart', h1: 'planHeart', h2: 'planHeart', cr: 'planCrown', wh: 'planWheel' }, shots: [
    { title: card(4, 'Thirty years of drawings'), t: 5.4, act: { zay: { at: [X - 5.5, -0.5], to: [X - 1.4, 0], g: 'rest' } }, put: { h1: { at: [X + 0.6, -1.9, 1.7] }, h2: { at: [X + 0.6, 1.9, 1.7] }, cr: { at: [X + 1.2, 0, 2.1] }, wh: { at: [X + 2.6, 0, 2.2] } }, tick: (f, dt) => ['h1', 'h2', 'cr', 'wh'].forEach((q, i) => { f.O[q].rotation.y += dt * (i % 2 ? 0.7 : -0.5); }), cam: { a: [X + 5, 1.2, -4.4], b: [X + 3.6, 2, 3.4], p: [X - 0.6, 1.7, 0], f: 46 }, light: [[X + 0.6, 2, 0], '#5fe3d3', 18] },
    { say: a[0], act: { mn: { at: [X - 4.6, 1.8], look: 'zay', g: 'cross' }, zay: { look: 'mn', g: 'shrug' } }, cam: face('zay', 1, 2.4), light: [[X + 0.6, 2, 0], '#5fe3d3', 14] },
    { say: ['MN', 'I told the last king at the gate.'], map: 0, night: true, t: 4.8, act: { zay: { hide: 1 }, mn: { at: [X + 7, 0.2], to: [X + 0.6, 0.2], dur: 4, g: 'hold' } }, put: { h1: null, h2: null, cr: null, wh: null, heart: { at: [X + 1, 0, 1.6], glow: 1 } }, tick: all(carry('mn'), drift('#9fb4e8', 60, [X, 4, 0, 6, 2, 5], -7)), cam: { a: [X - 5, 1.1, -2.6], b: [X - 3.6, 1.4, -2], p: [X + 2, 1.5, 0.2], q: [X + 0.6, 1.5, 0.2], f: 42 }, light: [f => f.part('mn', 'hands'), '#ffb45a', 16] },
    { say: ['MN', 'He sent guards.'], t: 4.8, act: { mn: { face: -H, g: 'hold' }, g1: { at: [X - 9, -2], to: [X - 1.5, -0.7] }, g2: { at: [X - 9, 2.4], to: [X - 1.5, 1.1] } }, tick: all(carry('mn'), drift('#9fb4e8', 60, [X, 4, 0, 6, 2, 5], -7)), cam: { a: [X + 4.6, 0.9, 2.6], b: [X + 3.4, 1.2, 2.2], p: [X - 1.6, 1.6, 0], f: 46 }, light: [f => f.part('mn', 'hands'), '#ffb45a', k => 16 * (1 - k * 0.7)], fx: [0.6, 1.2, 1.8, 2.4, 3, 3.6].map(t => [t, f => f.env.sound.tone(70, 40, 0.12, 0.4, 'triangle')]) },
    { map: 3, t: 5.6, act: { g1: { hide: 1 }, g2: { hide: 1 }, mn: { hide: 1 }, zay: { at: [X - 1.4, 0], face: H, g: 'rest' } }, put: { heart: null, h1: { at: [X + 0.6, -0.9, 1.7] }, h2: { at: [X + 0.6, 0.9, 1.7] } }, tick: (f, dt, k) => ['h1', 'h2'].forEach(q => { f.O[q].rotation.y += dt; f.O[q].position.y = 1.7 + ease(k) * 4; }), cam: { a: [X - 4.6, 1.2, 0], b: [X - 5.4, 1.4, 0], p: [X, 1.7, 0], q: [X, 3.6, 0], f: 46 }, light: [f => f.O.h1.position, '#ffb45a', 20], fx: [[0.6, chord(false)]] },
  ] }),
  // 5. The wheel lets go of the sun.
  a => ({ map: 4, cast: { zay: ZAY, mn: NOMAD }, shots: [
    { title: card(5, 'The foundry falls quiet'), t: 5, hot: true, act: { zay: { at: [X - 1, Zz], look: 'mn', g: 'rest' }, mn: { at: [X, Mz], kneel: true, face: PI, g: 'tired' } }, cam: { a: [X - 6.5, 1.2, -3], b: [X - 6, 1.7, -1.5], p: [X + 3, 2.4, 0.4], f: 50 }, fx: [[0.3, boom([X + 20, 3, 8], 6)], [1.4, boom([X + 28, 5, -7], 7)], [2.7, boom([X + 16, 1, -3], 5)], [4, boom([X + 26, 7, 4], 7)]], tick: drift('#ff9a4a', 30, [X, 2, 0, 6, 2, 5], 1) },
    { say: a[0], act: { zay: { look: 'mn', g: 'point' } }, cam: { a: [X + 2.4, 1.6, 3.6], b: [X + 1.8, 1.7, 3.1], p: [X - 0.6, 1.6, Zz], f: 38 }, fx: [[1, boom([X - 22, 5, -12], 5)]] },
    { say: ['MN', 'It was never the foundry, Zay. It was the wheel on my back.'], act: { mn: { look: 'zay', g: 'rest' } }, cam: face('mn', 1, 2.3) },
    { say: ['MN', 'It has been turning since your gate.'], t: 5, act: { mn: { face: 0.3, g: 'rest' }, zay: { look: 'mn', g: 'rest' } }, cam: { a: [X - 1.6, 2, -1.2], b: [X - 0.7, 2.1, 0.2], p: [X, 1.95, Mz], f: 36 }, light: [f => f.part('mn', 'chest').add(V([0, 0.4, -0.7])), '#5fe3d3', k => k * 11], tick: (f, dt, k) => { f.A.mn.glow = 1 + k * 1.6; f.A.mn.r.t += dt * k * 9; }, fx: [[0.3, f => f.env.sound.tone(90, 620, 4.4, 0.25, 'sawtooth')]] },
    { t: 4, act: { mn: { face: 0.3, g: 'cheer' }, zay: { look: 'mn', g: 'rest' } }, tick: (f, dt) => { const q = f.part('mn', 'chest'); f.env.fx.tracer([q.x, q.y + 0.6, q.z], [q.x - 40, 60, q.z + 34], '#5fe3d3', 0.22, 0.06, true); f.env.fx.shake = 0.35; f.A.mn.r.t += dt * 12; }, cam: { a: [X + 6, 0.8, -5], b: [X + 7, 0.6, -6], p: [X - 1, 2.6, 1.6], q: [X - 4, 6, 4], f: 56 }, light: [f => f.part('mn', 'chest'), '#5fe3d3', 60], fx: [[0, f => { f.env.sound.hiss(200, 3000, 3.4, 0.5); f.env.sound.tone(400, 1200, 3.4, 0.2, 'sawtooth'); }]] },
    { say: a[2], map: 5, t: 6.4, hot: false, key: 3, act: { mn: { hide: 1 }, zay: { at: [X + 1, 0], face: -0.9, g: 'rest' } }, cam: { a: [X + 4.6, 0.7, -4.4], b: [X + 7, 0.7, -6.6], p: [X - 1, 2.6, 0.6], q: [X - 3, 6, 2.6], f: 56 }, fx: [[0.3, f => { f.env.sound.tone(60, 30, 4, 0.6, 'sine'); }], [1.2, chord(false)]] },
  ] }),
  // 6. The wheel comes off, and the lights go on.
  a => ({ map: 5, cast: { zay: ZAY, mn: NOMAD, amaan: AMAAN, d1: [RAIDER, 1, 0.5], d2: [1, 1, 0.5], d3: [15, 1, 0.5], lava: [LAVA, 5, 0.6] }, props: { heart: 'heart', pump: 'pump', l1: 'lamp', l2: 'lamp', l3: 'lamp', oven: 'oven' }, shots: [
    { title: card(6, 'Lefty, twice'), t: 4, act: { mn: { at: [X, 0.6], kneel: true, face: H, g: 'tired' }, zay: { at: [X - 7, 0.4], to: [X - 1.7, 0.6] } }, cam: { a: [X + 4.6, 0.8, -3.6], b: [X + 3.8, 1.2, -2.8], p: [X - 0.8, 1.4, 0.6], f: 44 }, fx: [[1, spark([X - 0.4, 1.7, 0.6], '#5fe3d3')], [2.6, spark([X - 0.4, 1.7, 0.6], '#5fe3d3')]] },
    { say: a[0], t: 5.4, act: { mn: { kneel: true, face: H, g: 'tired' }, zay: { face: H, g: 'work' } }, cam: { a: [X + 1.4, 1.8, -3.8], b: [X + 0.8, 1.8, -3.3], p: [X - 0.8, 1.6, 0.6], f: 44 }, fx: [[1.4, spark([X - 0.6, 1.7, 0.6], '#ffd76a')], [3, spark([X - 0.6, 1.7, 0.6], '#ffd76a')], [3.6, spark([X - 0.6, 1.7, 0.6], '#ffd76a')]] },
    { t: 5, hot: true, act: { mn: { kneel: true, face: H, g: 'tired' }, zay: { face: H, g: 'cheer' } }, fx: [[0.1, f => { const w = f.A.mn.r.bones.spin0; if (w) { f.env.scene.attach(w); f.wheel = w; (f.extra ||= []).push(w); f.wheelAt = w.position.clone(); } f.env.sound.tone(200, 1600, 3.2, 0.25, 'sawtooth'); }], [3.4, f => { const p = f.wheel?.position; if (p) boom([p.x, p.y, p.z], 9, '#ffe2a0')(f); if (f.wheel) f.wheel.visible = false; $('film-fade').style.transition = 'opacity 1.2s'; $('film-fade').style.background = '#fff3d8'; $('film-fade').style.opacity = 1; }]], tick: (f, dt, k) => { if (!f.wheel) return; f.wheel.position.y = f.wheelAt.y + ease(clamp(k * 1.5)) * 8; f.wheel.scale.setScalar(1 + k * 1.6); }, cam: { a: [X - 5, 0.9, -4.6], b: [X - 5.6, 0.7, -5.2], p: f => V([X - 0.5, 2 + Math.max(0, (f.wheel?.position.y ?? 2) - 2) * 0.72, 0.6]), f: 62 }, light: [f => f.wheel?.position || V([X, 2, 0.6]), '#5fe3d3', k => 30 + k * 70] },
    { say: a[1], map: 0, t: 5.4, hot: false, act: { mn: { at: [X, 1.15], face: PI, look: 'zay', g: 'rest' }, zay: { at: [X, -1.15], face: 0, look: 'mn', g: 'give' } }, put: { heart: { at: [X, 0, 1.6], glow: 1 } }, tick: carry('zay'), cam: { a: [X - 4.6, 1.7, 0.8], b: [X - 3.6, 1.7, 0.2], p: [X, 1.5, 0], f: 40 }, light: [f => f.O.heart.position, '#ffb45a', 14], fx: [[0.1, f => { $('film-fade').style.background = ''; }], [0.4, chord()]] },
    { say: a[2], act: { mn: { look: 'zay', g: 'hold' }, zay: { look: 'mn', g: 'rest' } }, tick: carry('mn'), cam: face('mn', 1, 2.3), light: [f => f.O.heart.position, '#ffb45a', 14] },
    { say: a[3], act: { zay: { look: 'mn', g: 'crown' } }, tick: carry('mn'), cam: face('zay', -1, 2.2) },
    { say: a[4], act: { mn: { look: 'zay', g: 'hold' }, zay: { look: 'mn', g: 'rest' } }, tick: carry('mn'), cam: { a: [X - 4.8, 1.6, 0], b: [X - 4.2, 1.7, 0], p: [X, 1.5, 0], f: 40 } },
    { t: 5, act: { mn: { to: [X + 14, 0], g: 'hold' }, zay: { face: H, g: 'wave' } }, tick: carry('mn'), cam: { a: [X - 4.6, 1.5, -2.6], b: [X - 6, 2.4, -3], p: [X + 1, 1.5, -0.4], q: [X + 5, 1.6, 0], f: 44 } },
    { say: a[5], map: 1, night: true, t: 9, key: 3, act: { zay: { hide: 1 }, amaan: { at: [X - 0.7, -1.7], look: 'mn', g: 'wave' }, mn: { at: [X - 3.6, -0.4], to: [X - 1.2, 0], dur: 1.8, g: 'give' }, d1: { at: [X, 1.6], face: -H, glow: 0.02, tilt: 0, g: 'tired' }, d2: { at: [X + 1, 3.8], face: -1.9, glow: 0.02, g: 'tired' }, d3: { at: [X - 0.4, -3.4], face: -1.2, glow: 0.02, g: 'tired' } }, put: { pump: { at: [X + 1.4, -1.2], yaw: -0.7, glow: 0 }, l1: { at: [X - 1, 5.2], yaw: 1, glow: 0 }, l2: { at: [X + 2, -4.6], yaw: 2, glow: 0 }, l3: { at: [X + 2.6, 2.4], yaw: 3, glow: 0 }, oven: { at: [X - 0.4, -6.4], yaw: -0.9, glow: 0 }, heart: { glow: 1.3 } }, tick: carry('mn'), cam: { a: [X - 3.8, 1.5, 2], b: [X - 4, 3.4, 0.2], p: [X, 1.4, 0.4], q: [X + 0.4, 1.3, -0.4], f: 66 }, light: [[X - 1.8, 2.6, 0], '#ffb45a', k => 8 + clamp((k - 0.25) * 2.4) * 46], fx: [[2.4, thunk('pump', true)], [2.9, thunk('l3', true)], [3.3, thunk('l1', true)], [3.7, thunk('l2', true)], [4.2, thunk('oven', true)], [4.7, f => { thunk('d1', true)(f); f.A.d1.g = 'cheer'; }], [5.2, f => { thunk('d2', true)(f); f.A.d2.g = 'dance'; }], [5.6, f => { thunk('d3', true)(f); f.A.d3.g = 'wave'; }], [5.8, chord()]] },
    { say: a[6], map: 6, t: 7, hot: true, key: 0, act: { mn: { hide: 1 }, amaan: { hide: 1 }, d1: { hide: 1 }, d2: { hide: 1 }, d3: { hide: 1 }, lava: { at: [X + 25, 0, -16], to: [X + 25, 0, -6.5], wait: 1.6, face: -H, glow: 2, g: 'rest' } }, put: { pump: null, l1: null, l2: null, l3: null, oven: null, heart: null }, tick: drift('#ff7a2a', 60, [X + 14, 0, 0, 10, 3, 8], 3), cam: { a: [X - 3, 2, 0], b: [X - 1.6, 1.5, 0], p: [X + 20, 0, 0], q: [X + 20, 3.4, 0], f: 44 }, light: [[X + 16, 4, 0], '#ff5a1e', k => 40 + k * 420, 34], fx: [[1.6, f => { f.env.fx.shake = 1.4; f.env.sound.tone(46, 24, 4, 0.9, 'sawtooth'); }], [3.2, f => { f.env.fx.shake = 1; }], [4.6, boom([X + 16, -1, 7], 5, '#ff5a1e')], [5.2, boom([X + 16, -1, -7], 5, '#ff5a1e')]] },
  ] }),
  // 7. The best bread in the world.
  a => ({ map: 6, cast: { zay: ZAY, mn: NOMAD, amaan: AMAAN, lava: [LAVA, 3.4, 0.8], d1: [RAIDER, 1, 0.5], baker: [1, 1, 0.6], g1: [GUARD, 1, 0.5] }, props: { oven: 'oven', table: 'table', b1: 'bread', b2: 'bread', b3: 'bread', heart: 'heart' }, shots: [
    { title: card(7, 'Sitting down'), t: 5, hot: true, act: { zay: { at: [X - 3, -1.4], face: H, g: 'rest' }, mn: { at: [X - 2.4, 1.4], face: H, g: 'cross' }, lava: { at: [X + 3.6, 0], face: -H, g: 'tired', sit: true } }, cam: { a: [X - 4, 1, 4.6], b: [X - 4, 1.6, 3.8], p: [X + 1, 2.8, 0], f: 66 }, fx: [[0.3, f => { f.env.fx.shake = 1.6; f.env.sound.tone(60, 24, 1.4, 1, 'sine'); }], [0.35, boom([X + 2, 0.2, 4], 3, '#ff5a1e')], [0.4, boom([X + 2, 0.2, -4], 3, '#ff5a1e')]], tick: drift('#ff7a2a', 40, [X + 2, 2, 0, 6, 2, 5], 2), light: [[X, 3, 0], '#ff5a1e', 30] },
    { say: a[0], hot: false, act: { lava: { face: -H, sit: true, g: 'rest' } }, cam: { a: [X - 3.4, 3, -2.4], b: [X - 2.4, 3.6, -1.8], p: [X + 3.6, 4.2, 0], f: 44 }, light: [[X, 3, 0], '#ff5a1e', 30] },
    { say: a[1], act: { zay: { face: H, g: 'point' }, mn: { face: H, g: 'cross' } }, cam: { a: [X + 0.4, 1.9, -3.4], b: [X - 0.3, 1.9, -2.8], p: [X - 3, 1.7, -0.9], f: 38 } },
    { say: a[2], act: { lava: { face: -H, sit: true, g: 'shrug' } }, cam: { a: [X - 5.6, 1.5, 0], b: [X - 5.2, 1.7, 0], p: [X + 2, 2.9, 0], f: 52 }, light: [[X, 3, 0], '#ff5a1e', 30] },
    { say: a[3], act: { mn: { look: 'zay', g: 'point' }, zay: { look: 'mn', g: 'rest' } }, cam: face('mn', -1, 2.4) },
    { say: a[4], map: 1, t: 7.5, act: { lava: { at: [X + 7.4, -2.4, -2.6], face: -H, g: 'hold' }, zay: { at: [X - 1.5, 1.4], face: 1, look: 'mn', g: 'hold' }, mn: { at: [X + 0.5, 2.8], look: 'zay', g: 'rest' }, baker: { at: [X - 0.2, -2.4], look: 'oven', g: 'work' }, d1: { at: [X + 1.5, 4.6], face: -1.8, g: 'cheer' }, g1: { at: [X - 1.8, 4.2], face: -2.4, g: 'dance' } }, put: { oven: { at: [X + 0.6, -4.9], yaw: -0.5, glow: 1.4 }, table: { at: [X - 1.4, -0.4], yaw: 0.2 }, b1: { at: [X - 2.1, -0.4, 1.15], yaw: 0.4 }, b2: { at: [X - 1.4, -0.3, 1.15], yaw: 1 }, b3: { at: [X - 1.5, 1.4, 1.4], yaw: 0 } }, tick: all(f => f.O.b3.position.copy(f.part('zay', 'hands')), drift('#e8dfd2', 8, [X + 0.6, 3.4, -5.1, 0.2, 0.2, 0.2], 1.4)), cam: { a: [X - 3.9, 1.6, -4], b: [X - 4, 2, 2.2], p: [X, 1.5, -2.6], q: [X, 1.8, 0.6], f: 64 }, light: [[X - 0.4, 1.6, -3.4], '#ff9a3e', 16], fx: [[0.4, chord()]] },
    { t: 7, title: ['A month of good bread', 'To be continued'], act: { amaan: { at: [X - 1.2, 6], face: -1.9, g: 'cheer' }, zay: { at: [X - 1.5, 1.2], face: -H, g: 'dance' }, mn: { at: [X - 1.4, 3.2], face: -H, g: 'dance' }, baker: { at: [X - 1.6, -1.2], face: -H, g: 'cheer' }, d1: { at: [X, 4.8], face: -1.8, g: 'dance' }, g1: { at: [X, -3], face: -1.3, g: 'dance' }, lava: { face: -H, g: 'wave' } }, put: { table: null, b1: null, b2: null, b3: null }, cam: { a: [X - 3.9, 1.2, 1], b: [X - 4.1, 2.9, 1], p: [X, 2, 1], q: [X + 1, 2.1, 1], f: 74 }, tick: drift('#ffd76a', 40, [X, 3, 1, 4, 2, 5], 0.6), fx: [[0.2, chord()], [1.4, boom([X + 10, 9, -7], 3, '#ffd76a')], [2.3, boom([X + 12, 11, 7], 3, '#5fe3d3')], [3.2, boom([X + 10, 10, 1], 3, '#ff5a36')], [4.2, boom([X + 12, 12, -3], 3, '#ffd76a')], [5, boom([X + 11, 9, 5], 3, '#8fe6ff')], [2.6, chord()]] },
  ] }),
  // 8. The last lamp.
  a => ({ map: 7, cast: { zay: ZAY, mn: NOMAD, amaan: AMAAN, hollow: 8, baker: [1, 1, 0.5], d1: [RAIDER, 1, 0.5] }, props: { lan: 'lantern', l1: 'lamp', l2: 'lamp', l3: 'lamp', l4: 'lamp' }, shots: [
    { title: card(8, 'Forty lamps'), t: 5.4, act: { hollow: { at: [X, 1.2], face: PI, kneel: true, g: 'tired', glow: 0.25 }, amaan: { at: [X - 7, -1.6], to: [X - 0.3, -0.9], dur: 4.6 }, zay: { at: [X - 9, -3.2], to: [X - 2.2, -2.8], dur: 5 }, mn: { at: [X - 10, 0.4], to: [X - 3.2, -0.4], dur: 5 } }, put: { l1: { at: [X - 0.2, 3.4], yaw: 2 }, l2: { at: [X - 1.8, 4.2], yaw: 1 }, l3: { at: [X - 2.4, 2.6], yaw: 3 }, l4: { at: [X - 3.6, 3.6], yaw: 0.4 } }, cam: { a: [X + 6, 3.2, 5.6], b: [X + 4.8, 1.9, 4.4], p: [X - 1, 1.6, 0.6], f: 46 }, light: [[X, 2.6, 2.4], '#ffb45a', 22], fx: [[0.3, chord(false)]] },
    { say: a[0], act: { hollow: { look: 'amaan', kneel: true, g: 'tired' }, amaan: { look: 'hollow', g: 'rest' } }, cam: { a: [X + 2.6, 1.7, -0.9], b: [X + 2, 1.65, -0.5], p: [X, 1.45, 1.15], f: 40 }, light: [[X, 2.6, 2.6], '#ffb45a', 12] },
    { say: a[1], act: { amaan: { look: 'hollow', g: 'shrug' } }, cam: face('amaan', 1, 2.2), light: [[X, 2.6, 2.4], '#ffb45a', 14] },
    { say: a[2], t: 5.6, act: { amaan: { look: 'hollow', g: 'hold' }, zay: { look: 'amaan', g: 'talk' } }, put: { lan: { at: [X, 0, 1.6], s: 1.5, glow: 1.4 } }, tick: carryAs('lan', 'amaan'), cam: { a: [X + 3.4, 1.8, -3.8], b: [X + 2.6, 1.8, -3.2], p: [X - 1, 1.55, -1.7], f: 40 }, light: [f => f.O.lan.position, '#ffb45a', 14] },
    { say: a[3], act: { amaan: { look: 'hollow', g: 'hold' }, zay: { look: 'amaan', g: 'rest' } }, tick: carryAs('lan', 'amaan'), cam: face('amaan', 1, 2.3), light: [f => f.O.lan.position, '#ffb45a', 14] },
    { t: 5.4, act: { amaan: { at: [X, -0.35], look: 'hollow', g: 'give' }, hollow: { at: [X, 1.15], face: PI, kneel: false, g: 'give', glow: 0.25 }, mn: { at: [X - 3.4, 0.6], look: 'hollow', g: 'cross' } }, tick: (f, dt, k) => { f.O.lan.position.copy(f.part(k < 0.45 ? 'amaan' : 'hollow', 'hands')); f.A.hollow.glow = 0.25 + ease(clamp((k - 0.45) * 2.6)) * 1.5; }, cam: { a: [X + 3.8, 1.7, 0.4], b: [X + 2.8, 1.7, 0.4], p: [X, 1.45, 0.4], f: 40 }, light: [f => f.O.lan.position, '#ffb45a', k => 12 + k * 26], fx: [[2.5, chord()]] },
    { say: a[4], act: { mn: { look: 'zay', g: 'cross' }, zay: { look: 'mn', g: 'rest' }, hollow: { look: 'amaan', g: 'hold' }, amaan: { look: 'mn', g: 'rest' } }, tick: carryAs('lan', 'hollow'), cam: face('mn', -1, 2.4), light: [f => f.O.lan.position, '#ffb45a', 14] },
    { say: a[5], act: { amaan: { look: 'mn', g: 'point' }, mn: { look: 'amaan', g: 'shrug' } }, tick: carryAs('lan', 'hollow'), cam: { a: [X + 2.6, 1.7, -2.6], b: [X + 1.8, 1.75, -2.2], p: [X - 1.2, 1.55, 0], f: 40 }, light: [f => f.O.lan.position, '#ffb45a', 14] },
    { say: a[6], map: 0, night: true, t: 9, key: 5, act: { amaan: { at: [X - 1, -0.6], face: 1.2, g: 'point' }, hollow: { at: [X - 1.1, 0.9], face: 1.4, g: 'hold', glow: 1.6 }, zay: { at: [X - 1.4, -2.2], face: 1.3, g: 'rest' }, mn: { at: [X - 1.6, 2.4], face: 1.7, g: 'cross' }, baker: { at: [X - 2.4, -3.8], face: 1.2, g: 'hold' }, d1: { at: [X - 2.4, 4], face: 1.8, g: 'wave' } }, put: { l1: { at: [X + 0.8, -5], yaw: 1, glow: 0 }, l2: { at: [X + 0.8, 5.4], yaw: 2, glow: 0 }, l3: { at: [X - 2.6, -6.6], yaw: 0, glow: 0 }, l4: { at: [X - 2.6, 7], yaw: 3, glow: 0 } }, tick: carryAs('lan', 'hollow'), cam: { a: [X + 3.4, 1.5, 0.4], b: [X + 6.6, 3.4, 0.6], p: [X - 1.4, 1.5, 0.2], q: [X - 1.6, 2.3, 0.2], f: 52 }, light: [[X + 0.4, 2.8, 0.2], '#ffb45a', k => 10 + k * 44], fx: [[1.6, thunk('l1', true)], [2.4, thunk('l2', true)], [3.2, thunk('l3', true)], [4, thunk('l4', true)], [4.6, chord()]] },
    { t: 7, title: ['Zay, Amaan and the Nomad', 'The End'], act: { amaan: { face: H, g: 'cheer' }, hollow: { face: H, g: 'hold' }, zay: { face: H, g: 'dance' }, mn: { face: H, g: 'dance' }, baker: { face: H, g: 'cheer' }, d1: { face: H, g: 'dance' } }, tick: all(carryAs('lan', 'hollow'), drift('#ffd76a', 40, [X, 3, 0, 4, 2, 5], 0.6)), cam: { a: [X + 5.6, 1.6, 0.2], b: [X + 7.4, 2.8, 0.2], p: [X - 1.5, 2, 0.2], f: 50 }, light: [[X + 0.6, 2.8, 0.2], '#ffb45a', 54], fx: [[0.2, chord()], [1.2, boom([X - 16, 12, -8], 3, '#ffd76a')], [2.1, boom([X - 18, 14, 8], 3, '#5fe3d3')], [3, boom([X - 16, 13, 1], 3, '#ff5a36')], [4, boom([X - 18, 15, -3], 3, '#ffbe55')], [2.6, chord()]] },
  ] }),
];
