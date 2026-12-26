// Fort Rally: draws the track, the cars and the race. The rules live in race.js.
import * as THREE from 'three';
const { TRACK, ROAD, N, spot } = globalThis.CastleRace;
const std = (color, roughness = 0.7, metalness = 0, more) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...more }), lam = (color, more) => new THREE.MeshLambertMaterial({ color, ...more });
const RIDES = ['#c9302c', '#2f68c8', '#2f9d63', '#8a56c8', '#e08a24', '#1f9fb0']; // one colour per driver
const box = new THREE.BoxGeometry(1, 1, 1), tyre = new THREE.CylinderGeometry(1, 1, 1, 22).rotateZ(Math.PI / 2), rimG = new THREE.CylinderGeometry(0.55, 0.55, 1.06, 10).rotateZ(Math.PI / 2);
const M = { rubber: std('#23242e', 0.9), gold: std('#f2b733', 0.3, 0.8), stone: std('#ece6da', 0.85), wood: std('#a8713f', 0.75), dark: std('#3a2a20', 0.8), white: std('#fbfaf5', 0.18), chrome: std('#dfe6ec', 0.2, 0.9), duck: std('#ffcc2e', 0.45), beak: std('#f0862a', 0.5), eye: std('#14141c', 0.2), foam: new THREE.MeshStandardMaterial({ color: '#8fdcf2', roughness: 0.1, transparent: true, opacity: 0.85 }), window: std('#2a2f45', 0.4) };

// ---------- cars ---------- a car faces +z. makeCastle draws the user's castle, for the rolling fort.
export function makeCar(kind, color, makeCastle, team) {
  const g = new THREE.Group(), body = new THREE.Group(), wheels = [], paint = std(color, 0.45), own = [paint]; g.add(body);
  const add = (geo, m, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1, up = body) => { const q = new THREE.Mesh(geo, m); q.position.set(x, y, z); q.scale.set(sx, sy, sz); q.castShadow = true; up.add(q); return q; };
  const wheel = (x, z, r, w = 0.42) => { const h = new THREE.Group(); h.position.set(x, r, z); g.add(h); add(tyre, M.rubber, 0, 0, 0, w, r, r, h); add(rimG, M.gold, 0, 0, 0, w, r, r, h); for (let i = 0; i < 3; i++) add(box, paint, 0, 0, 0, w * 1.09, r * 1.0, r * 0.16, h).rotation.x = i * Math.PI / 3; wheels.push({ h, r }); };
  let seat = [0, 0.95, -1.55], big = 1;
  if (kind === 'fort' || kind === 'tower') {
    for (const z of [-1.5, 0, 1.5]) for (const s of [-1, 1]) wheel(s * 1.35, z, 0.52); add(box, M.stone, 0, 0.82, 0, 2.5, 0.34, 4.6); add(box, paint, 0, 1.03, 0, 2.7, 0.12, 4.75); for (const s of [-1, 1]) for (let i = 0; i < 6; i++) add(new THREE.OctahedronGeometry(0.09), M.gold, s * 1.27, 0.82, -1.9 + i * 0.76);
    if (kind === 'fort') { const c = makeCastle(team); c.scale.setScalar(0.155); c.position.set(0, 1.06, 0.75); body.add(c); own.push(c.material); }
    else for (let i = 0; i < 4; i++) { const w = 1.7 - i * 0.2, y = 1.1 + i * 0.95; add(new THREE.CylinderGeometry(w * 0.62, w * 0.7, 0.85, 8), M.stone, 0, y + 0.42, 0.75); add(new THREE.CylinderGeometry(w * 0.72, w * 0.72, 0.13, 8), paint, 0, y + 0.9, 0.75); for (const a of [0, 1.57, 3.14, 4.71]) add(box, M.window, Math.sin(a) * w * 0.61, y + 0.45, 0.75 + Math.cos(a) * w * 0.61, 0.2, 0.36, 0.2); if (i === 3) { add(new THREE.ConeGeometry(0.85, 1.25, 8), paint, 0, y + 1.6, 0.75); add(new THREE.SphereGeometry(0.1, 12, 8), M.gold, 0, y + 2.26, 0.75); } }
    for (const s of [-1, 1]) for (const z of [-2.1, -1.0]) add(box, M.stone, s * 1.1, 1.3, z, 0.24, 0.5, 0.4); seat = [0, 0.62, -1.55];
  }
  if (kind === 'cart') {
    for (const [z, r] of [[-1.15, 0.72], [1.2, 0.58]]) for (const s of [-1, 1]) wheel(s * 1.12, z, r, 0.24); add(box, M.wood, 0, 0.75, 0, 1.75, 0.16, 3.5);
    for (const s of [-1, 1]) for (const y of [0.98, 1.24]) add(box, M.wood, s * 0.9, y, 0, 0.12, 0.2, 3.5); for (const z of [-1.7, 1.7]) for (const y of [0.98, 1.24]) add(box, M.wood, 0, y, z, 1.9, 0.2, 0.12); for (const s of [-1, 1]) for (const z of [-1.7, 0, 1.7]) add(box, M.dark, s * 0.92, 1.08, z, 0.18, 0.78, 0.18);
    add(new THREE.CylinderGeometry(0.05, 0.05, 2.6, 8), M.dark, -0.75, 2.2, -1.55); add(new THREE.PlaneGeometry(1.1, 0.65), std(color, 0.7, 0, { side: THREE.DoubleSide }), -0.75, 3.15, -2.1).rotation.y = Math.PI / 2; add(new THREE.CylinderGeometry(0.34, 0.34, 0.75, 16), M.wood, 0.4, 1.2, 1.1); for (const y of [1.0, 1.4]) add(new THREE.TorusGeometry(0.35, 0.03, 6, 24).rotateX(Math.PI / 2), M.chrome, 0.4, y, 1.1); seat = [0, 0.45, -0.35];
  }
  if (kind === 'tub') {
    for (const z of [-1.15, 1.15]) for (const s of [-1, 1]) wheel(s * 0.95, z, 0.5); const shell = (pts, m) => { const q = add(new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), 40), m, 0, 0.62, 0, 1, 1, 1.75); q.material = m; return q; };
    shell([[0, 0], [0.7, 0.02], [0.95, 0.35], [1.08, 0.95], [1.19, 1.0], [1.2, 1.07], [1.08, 1.1], [0.98, 1.02], [0.86, 0.4], [0.6, 0.14], [0, 0.12]], M.white); shell([[1.0, 0.42], [1.05, 0.44], [1.095, 0.72], [1.05, 0.74]], paint); add(new THREE.CircleGeometry(0.99, 36).rotateX(-Math.PI / 2), M.foam, 0, 1.47, 0, 1, 1, 1.72);
    for (let i = 0; i < 16; i++) add(new THREE.SphereGeometry(0.13 + (i % 3) * 0.05, 10, 7), M.white, Math.sin(i * 2.4) * 0.75, 1.5, Math.cos(i * 2.4) * 1.35); const tap = new THREE.CatmullRomCurve3([[0, 1.6, 1.95], [0, 2.15, 1.95], [0, 2.3, 1.7], [0, 2.1, 1.5]].map(p => new THREE.Vector3(...p))); add(new THREE.TubeGeometry(tap, 16, 0.09, 8), M.gold); for (const s of [-1, 1]) add(new THREE.SphereGeometry(0.13, 12, 8), s > 0 ? paint : M.chrome, s * 0.3, 1.78, 1.95);
    const d = new THREE.Group(); d.position.set(0.3, 1.58, 0.75); d.rotation.y = -0.5; body.add(d); add(new THREE.SphereGeometry(0.3, 18, 12), M.duck, 0, 0.1, 0, 0.9, 0.75, 1.15, d); add(new THREE.SphereGeometry(0.2, 16, 12), M.duck, 0, 0.42, 0.16, 1, 1, 1, d); add(new THREE.ConeGeometry(0.09, 0.2, 10).rotateX(Math.PI / 2), M.beak, 0, 0.4, 0.4, 1.3, 0.6, 1, d); for (const s of [-1, 1]) add(new THREE.SphereGeometry(0.035, 8, 6), M.eye, s * 0.09, 0.49, 0.32, 1, 1, 1, d); add(new THREE.ConeGeometry(0.12, 0.3, 8).rotateX(-1.1), M.duck, 0, 0.25, -0.35, 1, 1, 1, d);
    for (const s of [-1, 1]) add(new THREE.CylinderGeometry(0.16, 0.12, 0.6, 14).rotateX(Math.PI / 2), M.rubber, s * 0.45, 0.8, -1.85); seat = [0, 0.5, -0.5];
  }
  const fire = new THREE.Group(); for (const s of [-1, 1]) { const f = new THREE.Mesh(new THREE.ConeGeometry(0.28, 1.9, 12).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffb03a', transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false })); f.position.set(s * 0.6, 0.85, -3.1); fire.add(f); own.push(f.material); } fire.visible = false; g.add(fire);
  g.userData = { body, wheels, fire, seat, dispose() { own.forEach(m => m.dispose()); } }; return g;
}

const board = () => { const c = document.createElement('canvas'); c.width = 256; c.height = 160; const g = c.getContext('2d'); g.fillStyle = '#f2b91f'; g.fillRect(0, 0, 256, 160); g.fillStyle = '#23242e'; for (let i = -8; i < 12; i++) { g.beginPath(); g.moveTo(i * 36, 160); g.lineTo(i * 36 + 18, 160); g.lineTo(i * 36 + 98, 0); g.lineTo(i * 36 + 80, 0); g.fill(); } g.fillStyle = '#d8342f'; g.fillRect(20, 20, 216, 120); g.strokeStyle = '#fff6df'; g.lineWidth = 20; g.lineCap = 'round'; g.beginPath(); g.moveTo(92, 44); g.lineTo(164, 116); g.moveTo(164, 44); g.lineTo(92, 116); g.stroke(); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };

export function makeRally({ scene, hemi, sun, sky, makeCastle, makeMan, pose, burst, team, look, cls, lvl, race }) {
  const G = new THREE.Group(), junk = []; scene.add(G); sky(['#e6f6ff', '#8fd0f5', '#3f8fdd'], '#cfeafb'); hemi.color.set('#eaf8ff'); hemi.groundColor.set('#6d8f4a'); hemi.intensity = 1.4; sun.color.set('#fff6dc'); sun.intensity = 2.6;
  const put = (geo, m, shadow) => { const q = new THREE.Mesh(geo, m); q.receiveShadow = true; q.castShadow = !!shadow; G.add(q); return q; }, col = c => new THREE.Color(c);
  put(new THREE.CircleGeometry(300, 40).rotateX(-Math.PI / 2), lam('#6fb553')).position.y = -0.06;
  const strip = (rows, colour, m) => { // sweeps a line of [side, height] points round the track
    const P = [], C = [], I = []; for (let i = 0; i <= N; i++) { const p = TRACK.pts[i % N]; for (const [s, y] of rows) { P.push(p.x + p.dz * s, y, p.z - p.dx * s); const c = colour(i, s); C.push(c.r, c.g, c.b); } }
    const n = rows.length; for (let i = 0; i < N; i++) for (let k = 0; k < n - 1; k++) { const a = i * n + k, b = a + 1, c = a + n, d = c + 1; I.push(a, b, c, b, d, c); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); const f = g.toNonIndexed(); f.computeVertexNormals(); return put(f, m, false);
  };
  const paint = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), W = ROAD + 0.4, road = col('#a9afb8'), road2 = col('#a2a8b2'), line = col('#eef2f5'), blue = col('#3f7fd8'), white = col('#f5f7fa'), navy = col('#33405e'), red = col('#d8443c'), yellow = col('#f2b733');
  strip([[-W, 0], [-3.2, 0.02], [3.2, 0.02], [W, 0]], i => (i % 12 < 6 ? road : road2), paint); strip([[-0.14, 0.035], [0.14, 0.035]], i => (i % 8 < 4 ? line : road), paint);
  for (const s of [-1, 1]) { strip([[s * W, 0], [s * W, 0.24], [s * (W + 0.9), 0.24]], i => (Math.floor(i / 4) % 2 ? blue : white), paint); strip([[s * (W + 0.9), 0.2], [s * (W + 0.9), 1.5]], () => navy, paint); strip([[s * (W + 0.8), 1.5], [s * (W + 0.8), 1.8], [s * (W + 1.4), 1.8], [s * (W + 1.4), 0]], i => (Math.floor(i / 10) % 2 ? red : yellow), paint); }
  // start line, gate, flags, trees, castles
  const o = new THREE.Object3D(), inst = (geo, m, list, shadow = true) => { const q = new THREE.InstancedMesh(geo, m, list.length); list.forEach((t, i) => { o.position.set(t.x, t.y || 0, t.z); o.rotation.set(0, t.yaw || 0, 0); if (t.sx) o.scale.set(t.sx, t.sy, t.sz); else o.scale.setScalar(t.s || 1); o.updateMatrix(); q.setMatrixAt(i, o.matrix); if (t.c) q.setColorAt(i, col(t.c)); }); q.castShadow = shadow; q.frustumCulled = false; G.add(q); return q; };
  const L = []; for (let a = 0; a < 2; a++) for (let b = 0; b < 16; b++) { const s = spot(a, (b - 7.5) * 1.22); L.push({ ...s, y: 0.05, sx: 1.22, sy: 0.02, sz: TRACK.step * 1.05, c: (a + b) % 2 ? '#23242e' : '#ffffff' }); } inst(box, lam('#ffffff'), L, false);
  const gate = new THREE.Group(), g0 = spot(1, 0); gate.position.set(g0.x, 0, g0.z); gate.rotation.y = g0.yaw; G.add(gate); for (const s of [-1, 1]) { const t = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.3, 9, 10), M.stone), r = new THREE.Mesh(new THREE.ConeGeometry(1.6, 2.8, 10), std(s > 0 ? '#c9302c' : '#2f68c8')); t.position.set(s * (W + 2.6), 4.5, 0); r.position.set(s * (W + 2.6), 10.3, 0); t.castShadow = r.castShadow = true; gate.add(t, r); } const bar = new THREE.Mesh(box, std('#33405e')); bar.scale.set(W * 2 + 4, 1.7, 0.7); bar.position.y = 7.4; gate.add(bar); for (let i = 0; i < 18; i++) for (let j = 0; j < 2; j++) if ((i + j) % 2) { const q = new THREE.Mesh(box, M.white); q.scale.set(1.2, 0.6, 0.74); q.position.set((i - 8.5) * 1.2, 7.1 + j * 0.6, 0); gate.add(q); }
  const poles = [], flags = [], tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.Float32BufferAttribute([-0.55, 0, 0, 0.55, 0, 0, 0, -1, 0], 3)); tri.computeVertexNormals();
  for (let i = 8; i < N; i += 15) for (const s of [-1, 1]) { const p = spot(i, s * (W + 2)), q = spot(i + 15, s * (W + 2)); poles.push({ ...p, y: 2.4 }); if ((i + (s > 0 ? 0 : 15)) % 30 < 15) for (let k = 1; k < 10; k++) flags.push({ x: p.x + (q.x - p.x) * k / 10, z: p.z + (q.z - p.z) * k / 10, y: 4.7 - Math.sin(k / 10 * Math.PI) * 0.7, yaw: Math.atan2(q.x - p.x, q.z - p.z) + Math.PI / 2, c: ['#3f7fd8', '#8a56c8', '#f2b733', '#d8443c'][(i + k) % 4] }); }
  inst(new THREE.CylinderGeometry(0.09, 0.11, 4.8, 8), std('#e9e4d8'), poles, false); inst(tri, lam('#ffffff', { side: THREE.DoubleSide }), flags, false);
  let seed = 5; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, trees = [], free = (x, z, r) => TRACK.pts.every((p, i) => i % 6 || Math.hypot(p.x - x, p.z - z) > ROAD + r);
  for (let i = 0; i < 1500 && trees.length < 190; i++) { const x = (rnd() - 0.5) * 290, z = (rnd() - 0.5) * 250; if (free(x, z, 6) && !trees.some(t => Math.hypot(t.x - x, t.z - z) < 5)) trees.push({ x, z, s: 1 + rnd() * 0.9, yaw: rnd() * 6 }); }
  inst(new THREE.CylinderGeometry(0.3, 0.45, 2, 8).translate(0, 1, 0), M.dark, trees); for (const [r, h, y, c] of [[2.2, 3, 3, '#3f9f5c'], [1.75, 2.7, 4.7, '#4bae68'], [1.2, 2.4, 6.3, '#5dbd78']]) inst(new THREE.ConeGeometry(r, h, 9).translate(0, y, 0), lam(c, { flatShading: true }), trees);
  for (const [t, x, z, y] of [['red', 38, 22, 0.6], ['blue', -30, 28, 2.4], ['blue', 40, -38, 3.6], ['red', -20, -38, 0.2]]) { const c = makeCastle(t); c.position.set(x, 0, z); c.rotation.y = y; c.scale.setScalar(0.9); G.add(c); }
  const hills = []; for (let i = 0; i < 22; i++) { const a = i / 22 * 6.283; hills.push({ x: Math.cos(a) * 200, z: Math.sin(a) * 180, y: -6, sx: 40, sy: 18 + rnd() * 20, sz: 36, c: ['#7f9fc0', '#8fb0cc', '#6f8fb4'][i % 3] }); } inst(new THREE.SphereGeometry(1, 18, 10), lam('#ffffff'), hills, false);
  // gems and boards
  const gemM = std('#b48cff', 0.15, 0.1, { emissive: '#7a4fe0', emissiveIntensity: 0.55, flatShading: true }), gems = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.62), gemM, race.gems.length); gems.frustumCulled = false; G.add(gems);
  const face = std('#ffffff', 0.7, 0, { map: board() }), edge = std('#33405e'), walls = race.walls.map(w => { const m = new THREE.Mesh(box, [edge, edge, edge, edge, face, face]); m.scale.set(6, 2.6, 0.5); m.position.set(w.x, 1.35, w.z); m.rotation.y = w.yaw; m.castShadow = true; G.add(m); return m; });
  // everybody's car, with a driver in it
  const cars = race.cars.map((c, i) => {
    const t = c.me ? team : i % 2 ? 'blue' : 'red', g = makeCar(c.kind, c.me ? { red: RIDES[0], blue: RIDES[1] }[team] : RIDES[i % 4 + (i > 3 ? 2 : 0)] || RIDES[2], makeCastle, t), man = makeMan(t, false, true, c.me ? cls : ['knight', 'speedster', 'attacker', 'knight', 'speedster'][i % 5], c.me ? lvl : 1, c.me ? look : i % 4);
    man.near(c.me); man.root.position.set(...g.userData.seat); g.userData.body.add(man.root); G.add(g); return { g, man, d: g.userData, lean: 0, sit: c.kind !== 'fort' && c.kind !== 'tower' };
  });
  let camYaw = null;
  return {
    update(dt, clock, camera) {
      race.gems.forEach((q, i) => { o.position.set(q.x, 1.15 + Math.sin(clock * 3 + i) * 0.15, q.z); o.rotation.set(0, clock * 2.2 + i, 0); o.scale.setScalar(q.out ? 0.0001 : 1).multiply(new THREE.Vector3(0.85, 1.25, 0.85)); o.updateMatrix(); gems.setMatrixAt(i, o.matrix); }); gems.instanceMatrix.needsUpdate = true;
      race.walls.forEach((w, i) => { walls[i].visible = !w.out; });
      race.cars.forEach((c, i) => {
        const v = cars[i]; v.g.position.set(c.x, 0, c.z); v.g.rotation.y = c.yaw; v.lean += (c.in.steer * Math.min(1, c.v / 20) - v.lean) * Math.min(1, dt * 7);
        v.d.body.rotation.set(-0.02 * Math.min(1, c.boost) + (c.jolt ? Math.sin(c.jolt * 40) * 0.06 : 0), v.lean * 0.12, v.lean * 0.07); v.d.body.position.y = Math.abs(Math.sin(c.at * 0.9 + i)) * 0.035; for (const w of v.d.wheels) w.h.rotation.x += c.v / w.r * dt;
        v.d.fire.visible = c.boost > 0; if (c.boost > 0) v.d.fire.scale.z = 0.8 + Math.sin(clock * 50 + i) * 0.25;
        pose(v.man, 0, 0, false, false, dt, clock); if (v.sit) { v.man.B.legL.rotation.x = v.man.B.legR.rotation.x = -1.35; } for (const s of ['L', 'R']) { v.man.B['arm' + s].rotation.x = -1.05 + v.lean * (s === 'L' ? 0.25 : -0.25); v.man.B['fore' + s].rotation.x = -0.35; } if (c.done && c.place <= 3) { v.man.cheer = true; }
      });
      const me = race.player || race.cars[0]; camYaw ??= me.yaw; camYaw += Math.atan2(Math.sin(me.yaw - camYaw), Math.cos(me.yaw - camYaw)) * (1 - Math.exp(-dt * 5)); const tall = innerWidth < innerHeight, D = (tall ? 13.5 : 10.5) + (me.boost > 0 ? 1.6 : 0);
      camera.position.set(me.x - Math.sin(camYaw) * D, tall ? 7.2 : 5.4, me.z - Math.cos(camYaw) * D); if (me.jolt) camera.position.y += Math.sin(me.jolt * 60) * 0.12; camera.lookAt(me.x + Math.sin(camYaw) * 5, 1.9, me.z + Math.cos(camYaw) * 5);
      race.cars.forEach((c, i) => { cars[i].g.visible = c === me || (c.x - camera.position.x) * Math.sin(camYaw) + (c.z - camera.position.z) * Math.cos(camYaw) > D - 2.5 || Math.hypot(c.x - camera.position.x, c.z - camera.position.z) > 9; }); // never let a car behind you block the view
      sun.target.position.set(me.x, 0, me.z); sun.position.set(me.x + 40, 58, me.z + 48);
    },
    dispose() { scene.remove(G); cars.forEach(v => { v.man.dispose(); v.d.dispose(); }); G.traverse(m => { if (m.isInstancedMesh) m.dispose(); }); face.map.dispose(); },
  };
}
