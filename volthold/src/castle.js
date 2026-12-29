// Fort and gadget visuals: one instanced mesh per piece type, power cores, shield domes, placement preview.
import * as THREE from 'three';
import { Kit, rb, cyl, tube, tor, ext, taper, lathe, sph, dome, surfaceMaterial } from './kit.js';
import { CELL, HALF, PIECES, PLOTS, TEAM, MAX_PIECES, CORE_HP, GATE, RAMP, TURRET, BEACON, X0, Z0 } from './rules.js';

const PAL = { P: { c: '#e3ddd2', m: 0, r: 0.42 }, D: { c: '#363b42', m: 0.65, r: 0.45 }, M: { c: '#9aa0a6', m: 1, r: 0.32 }, B: { c: '#15181c', m: 0.3, r: 0.5 }, T: { c: '#ffffff', m: 0.1, r: 0.45, t: 1 }, G: { c: '#ffffff', m: 0, r: 0.5, t: 1, e: 2.3 } };
const H = Math.PI / 2, C = CELL;
/** Shapes: edges run along x, centred on the edge, standing on y=0. Cells are centred too. */
function kits() {
  const out = [];
  { // wall
    const k = new Kit(); k.add(rb(C - 0.5, C - 0.5, 0.36, 0.05), 'D', [0, C / 2, 0]);
    for (const s of [-1, 1]) { k.add(ext([[-1.55, 0.35], [1.55, 0.35], [1.55, 2.5], [1.1, 3.35], [-1.1, 3.35], [-1.55, 2.5]], 0.14, 0.05), 'P', [0, 0, s * 0.2]); k.add(ext([[-0.95, 0.75], [0.95, 0.75], [0.95, 2.3], [0.7, 2.8], [-0.7, 2.8], [-0.95, 2.3]], 0.08, 0.03), 'P', [0, 0, s * 0.27]); k.add(rb(1.3, 0.09, 0.05, 0.02), 'G', [0, 2.32, s * 0.315]); k.add(rb(0.1, 0.9, 0.05, 0.02), 'D', [-0.55, 1.4, s * 0.31]); k.add(rb(0.1, 0.9, 0.05, 0.02), 'D', [-0.35, 1.4, s * 0.31]); }
    for (const s of [-1, 1]) { k.add(taper(rb(0.56, C, 0.64, 0.07), C, [0.84, 0.84]), 'P', [s * (C / 2), C / 2, 0]); k.add(rb(0.6, 0.4, 0.7, 0.06), 'D', [s * C / 2, 0.2, 0]); k.add(ext([[-0.17, 1.5], [0.17, 1.5], [0.17, 3.2], [-0.17, 3.2]], 0.68, 0.03), 'T', [s * (C / 2), 0, 0]); }
    k.add(rb(C, 0.32, 0.6, 0.07), 'T', [0, C - 0.16, 0]); k.add(rb(C, 0.24, 0.62, 0.05), 'D', [0, 0.12, 0]); out.push(k);
  }
  { // gate
    const k = new Kit(); for (const s of [-1, 1]) { k.add(ext([[0, 0], [0.75, 0], [0.62, 0.9], [0.5, 2.6], [0.95, 3.4], [0.95, C], [0, C]], 0.72, 0.07), 'P', [s * (C / 2 + 0.05), 0, 0], [0, s > 0 ? Math.PI : 0, 0]); k.add(rb(0.14, 2.3, 0.78, 0.03), 'T', [s * (C / 2 - 0.2), 1.6, 0]); k.add(rb(0.07, 2.4, 0.16, 0.02), 'G', [s * (C / 2 - 0.62), 1.4, 0], [0, 0, s * 0.03]); }
    k.add(rb(C, 0.62, 0.66, 0.1), 'P', [0, C - 0.31, 0]); k.add(ext([[-0.7, 0.34], [0.7, 0.34], [0.5, -0.3], [0, -0.5], [-0.5, -0.3]], 0.84, 0.05), 'T', [0, C - 0.4, 0]); k.add(rb(0.5, 0.1, 0.9, 0.02), 'G', [0, C - 0.4, 0]); k.add(rb(C - 1.2, 0.1, 0.7, 0.03), 'D', [0, 0.05, 0]); out.push(k);
  }
  { // rampart
    const k = new Kit(); k.add(rb(C, 0.72, 0.4, 0.05), 'P', [0, 0.4, 0]); k.add(rb(C, 0.2, 0.56, 0.05), 'D', [0, 0.1, 0]); for (const s of [-1, 1]) k.add(rb(C - 0.8, 0.07, 0.04, 0.015), 'G', [0, 0.5, s * 0.21]);
    for (const x of [-1.5, 0, 1.5]) { k.add(ext([[-0.48, 0.6], [0.48, 0.6], [0.48, 1.15], [0.3, 1.4], [-0.3, 1.4], [-0.48, 1.15]], 0.5, 0.05), 'P', [x, 0, 0]); k.add(rb(0.4, 0.12, 0.54, 0.03), 'T', [x, 1.12, 0]); } out.push(k);
  }
  { // deck, top at y=0
    const k = new Kit(); k.add(rb(C, 0.22, C, 0.04), 'D', [0, -0.2, 0]); for (const x of [-1, 1]) for (const z of [-1, 1]) k.add(rb(1.9, 0.12, 1.9, 0.04), 'P', [x * 0.98, -0.055, z * 0.98]); k.add(rb(1.2, 0.05, 1.2, 0.02), 'M', [0, 0.0, 0]); k.add(rb(0.75, 0.04, 0.75, 0.015), 'T', [0, 0.015, 0]);
    for (const s of [-1, 1]) { k.add(rb(C - 0.1, 0.34, 0.16, 0.03), 'D', [0, -0.2, s * (C / 2 - 0.1)]); k.add(rb(0.16, 0.34, C - 0.1, 0.03), 'D', [s * (C / 2 - 0.1), -0.2, 0]); } out.push(k);
  }
  { // ramp rising towards +z
    const k = new Kit(), L = Math.hypot(C, C), a = Math.PI / 4; k.add(rb(C - 0.5, 0.2, L, 0.04), 'P', [0, C / 2 - 0.14, 0], [-a, 0, 0]);
    for (const s of [-1, 1]) { k.add(rb(0.26, 0.46, L + 0.1, 0.06), 'P', [s * (C / 2 - 0.15), C / 2 - 0.05, 0], [-a, 0, 0]); k.add(rb(0.06, 0.06, L - 0.8, 0.02), 'G', [s * (C / 2 - 0.15), C / 2 + 0.135, -0.13], [-a, 0, 0]); k.add(rb(0.2, C - 0.4, 0.2, 0.04), 'D', [s * (C / 2 - 0.2), C / 2 - 0.4, C / 2 - 0.2]); }
    for (let i = 0; i < 9; i++) { const f = (i + 0.5) / 9; k.add(rb(C - 0.9, 0.08, 0.16, 0.02), 'D', [0, f * C + 0.0, -C / 2 + f * C], [-a, 0, 0]); } out.push(k);
  }
  { // turret base
    const k = new Kit(); k.add(cyl(0.72, 0.95, 0.35, 8, 0.05), 'D', [0, 0.17, 0], [0, H / 4, 0]); k.add(cyl(0.44, 0.66, 0.75, 24, 0.05), 'P', [0, 0.68, 0]); k.add(tube(0.5, 0.36, 0.14, 28), 'M', [0, 1.08, 0]); k.add(tor(0.6, 0.035), 'G', [0, 0.55, 0], [H, 0, 0]); for (let i = 0; i < 4; i++) { const a = i * H + H / 2; k.add(rb(0.24, 0.45, 0.5, 0.06), 'T', [Math.sin(a) * 0.72, 0.27, Math.cos(a) * 0.72], [0.3, a, 0]); } out.push(k);
  }
  { // hard-light bridge tile, top at y=0
    const k = new Kit(); for (const q of [-1, 1]) { k.add(rb(0.22, 0.3, C, 0.05), 'P', [q * (C / 2 - 0.12), -0.15, 0]); k.add(rb(C, 0.3, 0.22, 0.05), 'P', [0, -0.15, q * (C / 2 - 0.12)]); k.add(rb(0.06, 0.05, C - 0.5, 0.02), 'G', [q * (C / 2 - 0.3), -0.02, 0]); k.add(rb(C - 0.5, 0.05, 0.06, 0.02), 'G', [0, -0.02, q * (C / 2 - 0.3)]); }
    for (const x of [-1, 0, 1]) for (const z of [-1, 0, 1]) k.add(rb(1.04, 0.12, 1.04, 0.04), (x + z) % 2 ? 'D' : 'T', [x * 1.12, -0.08, z * 1.12]); k.add(rb(0.9, 0.25, 0.9, 0.08), 'D', [0, -0.28, 0]); k.add(rb(0.5, 0.08, 0.5, 0.03), 'G', [0, -0.41, 0]); out.push(k);
  }
  { // beacon base
    const k = new Kit(); k.add(cyl(0.55, 0.72, 0.3, 24, 0.05), 'D', [0, 0.15, 0]); k.add(lathe([[0, 0.3], [0.42, 0.3], [0.2, 0.7], [0.13, 1.4], [0.24, 1.75], [0.42, 1.9], [0.36, 1.92], [0, 1.8]], 28), 'P'); k.add(tor(0.33, 0.03), 'G', [0, 0.42, 0], [H, 0, 0]); k.add(tube(0.2, 0.12, 0.3, 24), 'T', [0, 1.1, 0]); k.add(sph(0.2), 'G', [0, 2.2, 0]); out.push(k);
  }
  return out;
}
function movers() {
  const t = new Kit(); // turret head: pivot at its centre, barrels +z
  t.add(ext([[-0.55, -0.25], [0.35, -0.3], [0.62, -0.08], [0.5, 0.2], [0.1, 0.4], [-0.45, 0.32]], 0.62, 0.07), 'P', [0, 0.12, 0], [0, -H, 0]); for (const s of [-1, 1]) { t.add(rb(0.2, 0.4, 0.72, 0.07), 'T', [s * 0.42, 0.1, 0.05]); t.add(cyl(0.07, 0.085, 0.9, 16), 'D', [s * 0.42, 0.1, 0.8], [H, 0, 0]); t.add(tube(0.11, 0.06, 0.2, 18), 'M', [s * 0.42, 0.1, 1.2], [H, 0, 0]); t.add(tor(0.085, 0.018), 'G', [s * 0.42, 0.1, 0.72]); }
  t.add(rb(0.34, 0.12, 0.06, 0.03), 'G', [0, 0.16, 0.62], [-0.5, 0, 0]); t.add(rb(0.4, 0.25, 0.3, 0.05), 'D', [0, 0.12, -0.55]);
  const b = new Kit(); b.add(tor(0.52, 0.05), 'P'); b.add(tor(0.52, 0.02), 'G', [0, 0, 0.045]); for (let i = 0; i < 3; i++) { const a = i * 2.094; b.add(rb(0.14, 0.16, 0.14, 0.03), 'T', [Math.sin(a) * 0.52, Math.cos(a) * 0.52, 0], [0, 0, -a]); }
  return [t, b];
}
const energy = (o = {}) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 }, a: { value: 1 }, col: { value: new THREE.Color('#fff') } }, defines: o.inst ? { INST: 1 } : {},
  vertexShader: `varying vec3 p, n, v, c; uniform vec3 col;
  #ifdef INST
  attribute vec4 iTint;
  #endif
  void main(){ p = position; vec4 w = vec4(position,1.); n = normal; c = col;
  #ifdef INST
  w = instanceMatrix*w; c = iTint.rgb; n = mat3(instanceMatrix)*n;
  #endif
  w = modelViewMatrix*w; n = normalize(normalMatrix*n); v = normalize(-w.xyz); gl_Position = projectionMatrix*w; }`,
  fragmentShader: o.dome ? `varying vec3 p,n,v,c; uniform float t,a; void main(){ float f = pow(1.-abs(dot(n,v)),2.4); vec2 q = vec2(atan(p.x,p.z)*9., p.y*.62); q.x += step(1.,mod(q.y,2.))*.5; vec2 g = abs(fract(q)-.5); float e = smoothstep(.44,.5,max(g.x,g.y)); float s = smoothstep(.9,1.,sin(p.y*.35 - t*1.6)); gl_FragColor = vec4(c*(f*.8 + e*.13 + s*.12 + .02)*a, 1.); }`
    : `varying vec3 p,n,v,c; uniform float t,a; void main(){ float l = .5+.5*sin(p.y*26. - t*7.); float w = .5+.5*sin(p.x*3. + t*2. + sin(p.y*4.-t)*1.2); float e = smoothstep(.75,1.35,abs(p.x)); gl_FragColor = vec4(c*(.18 + l*.12 + w*.16 + e*.8)*a, 1.); }` });

export class Castles {
  constructor(scene) {
    this.g = new THREE.Group(); scene.add(this.g); this.mat = surfaceMaterial({ instanced: true, grain: 0.33 }); this.tint = TEAM.map(c => new THREE.Color(c)); this.version = -1; this.anim = 0;
    const inst = (geo, mat, n, shadow = true) => { const m = new THREE.InstancedMesh(geo, mat, n); geo.setAttribute('iTint', new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4).setUsage(THREE.DynamicDrawUsage)); m.count = 0; m.frustumCulled = false; m.castShadow = m.receiveShadow = shadow; this.g.add(m); return m; };
    this.kits = kits(); const cap = i => (PIECES[i].max ? PIECES[i].max * 2 + 4 : MAX_PIECES + 8);
    this.types = this.kits.map((k, i) => inst(k.build(PAL), this.mat, cap(i)));
    const mv = movers(); this.heads = inst(mv[0].build(PAL), this.mat, cap(TURRET)); this.halos = inst(mv[1].build(PAL), this.mat, cap(BEACON));
    this.fieldMat = energy({ inst: 1 }); const fg = new THREE.PlaneGeometry(2.8, 3.3, 1, 1); fg.translate(0, 1.7, 0); this.fields = inst(fg, this.fieldMat, 80, false);
    // cores
    this.cores = PLOTS.map((p, i) => { const g = new THREE.Group(); g.position.set(p.x, 0, p.z); const pal = { ...PAL, T: { ...PAL.T, c: TEAM[i], t: 0 }, G: { ...PAL.G, c: TEAM[i], t: 0 } }, mat = surfaceMaterial({ grain: 0.4 }); const add = k => { const m = new THREE.Mesh(k.build(pal), mat); m.castShadow = m.receiveShadow = true; g.add(m); return m; };
      const b = new Kit(); b.add(cyl(1.45, 1.75, 0.4, 8, 0.06), 'D', [0, 0.2, 0], [0, H / 4, 0]); b.add(cyl(0.95, 1.3, 0.5, 32, 0.08), 'P', [0, 0.62, 0]); b.add(tor(1.12, 0.05), 'G', [0, 0.66, 0], [H, 0, 0]);
      for (let j = 0; j < 4; j++) { const a = j * H + H / 2; b.add(ext([[0, 0], [0.5, 0], [0.62, 1.2], [0.42, 2.4], [0.02, 3.35], [-0.12, 3.3], [0.12, 2.3], [0.18, 1.3], [-0.1, 0.6]], 0.34, 0.06), 'P', [Math.sin(a) * 1.05, 0.35, Math.cos(a) * 1.05], [0, a - H, 0]); b.add(rb(0.08, 1.1, 0.1, 0.02), 'G', [Math.sin(a) * 1.66, 1.6, Math.cos(a) * 1.66], [0.02, a, 0]); b.add(rb(0.36, 0.5, 0.2, 0.05), 'T', [Math.sin(a) * 1.62, 0.62, Math.cos(a) * 1.62], [0, a, 0]); } add(b);
      const r1 = new Kit(); r1.add(tor(0.86, 0.06), 'M'); for (let j = 0; j < 4; j++) r1.add(rb(0.2, 0.16, 0.2, 0.04), 'T', [Math.cos(j * H) * 0.86, Math.sin(j * H) * 0.86, 0]); const r2 = new Kit(); r2.add(tor(0.66, 0.045), 'P'); r2.add(tor(0.66, 0.018), 'G', [0, 0, 0.04]);
      const a1 = add(r1), a2 = add(r2); a1.position.y = a2.position.y = 2.1; const o = new Kit(); o.add(sph(0.42, 28, 20), 'G'); const orb = add(o); orb.position.y = 2.1; const L = new THREE.PointLight(TEAM[i], 26, 16, 1.8); L.position.y = 2.1; g.add(L); this.g.add(g);
      const dm = energy({ dome: 1 }); dm.uniforms.col.value.set(TEAM[i]); const dd = new THREE.Mesh(new THREE.SphereGeometry(HALF * 1.32, 48, 24, 0, Math.PI * 2, 0, H), dm); dd.scale.y = 0.8; dd.visible = false; g.add(dd);
      return { g, a1, a2, orb, L, dome: dd, mat, hit: 0, dead: false }; });
    // preview
    this.ghostMat = surfaceMaterial({ instanced: false }); this.ghostMat.transparent = true; this.ghostMat.depthWrite = false; this.ghostMat.userData.u.uHolo.value = 1; const gp = Object.fromEntries(Object.entries(PAL).map(([k, v]) => [k, { ...v, t: 0 }])); this.ghosts = this.kits.map(k => { const m = new THREE.Mesh(k.build(gp), this.ghostMat); m.visible = false; m.renderOrder = 5; this.g.add(m); return m; });
  }
  static place(p, m, s = 1) {
    const S = PIECES[p.t].slot, X = X0 + p.x * C, Z = Z0 + p.z * C; const x = S === 'e' ? (p.r & 1 ? X : X + C / 2) : X + C / 2, z = S === 'e' ? (p.r & 1 ? Z + C / 2 : Z) : Z + C / 2; const ry = S === 'e' ? (p.r & 1 ? H : 0) : p.t === RAMP ? p.r * H : 0;
    return m.compose(new THREE.Vector3(x, p.l * C, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry), new THREE.Vector3(1, s, 1));
  }
  ghost(t, spec, ok) { this.ghosts.forEach((g, i) => (g.visible = i === t)); if (t < 0) return; const g = this.ghosts[t]; Castles.place(spec, g.matrix); g.matrixAutoUpdate = false; g.matrixWorldNeedsUpdate = true; this.ghostMat.userData.u.uTint.value.set(ok ? '#6fffd0' : '#ff4a3a'); }
  /** Rewrites instance data only when something changed or a piece is still rising. */
  update(build, time, dt, view) {
    let dirty = this.anim > 0; if (this.version !== build.version || this.of !== build) { this.version = build.version; this.of = build; dirty = true; this.anim = 0.45; } this.anim -= dt;
    const M = new THREE.Matrix4(), v = new THREE.Vector3(), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'), one = new THREE.Vector3(1, 1, 1);
    if (dirty) {
      const n = this.types.map(() => 0); let f = 0; this.devs = [[], []];
      for (const p of build.pieces.values()) { const age = Math.min(1, (time - p.born) / 0.4), s = age >= 1 ? 1 : 1 - Math.pow(1 - age, 3) * Math.cos(age * 7) * 0.98, T = this.types[p.t], c = this.tint[p.team], i = n[p.t]++; Castles.place(p, M, Math.max(0.02, s)); T.setMatrixAt(i, M); const d = Math.min(1, 1 - p.hp / p.max); T.geometry.attributes.iTint.setXYZW(i, c.r, c.g, c.b, d);
        if (p.t === GATE && f < 80) { this.fields.setMatrixAt(f, M); this.fields.geometry.attributes.iTint.setXYZW(f++, c.r, c.g, c.b, 0); } if (p.t === TURRET || p.t === BEACON) { p.vis = { x: M.elements[12], y: M.elements[13], z: M.elements[14] }; this.devs[p.t === TURRET ? 0 : 1].push([p, c, d]); } }
      this.types.forEach((T, i) => { T.count = n[i]; T.instanceMatrix.needsUpdate = T.geometry.attributes.iTint.needsUpdate = true; }); this.fields.count = f; this.fields.instanceMatrix.needsUpdate = this.fields.geometry.attributes.iTint.needsUpdate = true;
    }
    [this.heads, this.halos].forEach((T, j) => { const D = this.devs?.[j] || []; T.count = D.length; D.forEach(([p, c, d], i) => { if (j === 0) { e.set(-(p.pitch || 0), p.yaw ?? Math.atan2(-p.vis.x, -p.vis.z), 0); v.set(p.vis.x, p.vis.y + 1.5, p.vis.z); p.kick = (p.kick || 0) * Math.exp(-dt * 14); v.x -= Math.sin(e.y) * p.kick * 0.16; v.z -= Math.cos(e.y) * p.kick * 0.16; } else { e.set(Math.sin(time * 1.1) * 0.3 + H * 0.6, time * 1.4, 0); v.set(p.vis.x, p.vis.y + 2.2, p.vis.z); } T.setMatrixAt(i, M.compose(v, q.setFromEuler(e), one)); T.geometry.attributes.iTint.setXYZW(i, c.r, c.g, c.b, d); }); T.instanceMatrix.needsUpdate = T.geometry.attributes.iTint.needsUpdate = true; });
    this.fieldMat.uniforms.t.value = time; this.ghostMat.userData.u.uTime.value = time;
    this.cores.forEach((c, i) => { const s = view[i]; const k = s ? s.core / CORE_HP : 1, live = !s || s.core > 0; c.hit *= Math.exp(-dt * 6); c.a1.visible = c.a2.visible = c.orb.visible = live; const sp = 1 + (1 - k) * 2.5; c.a1.rotation.set(time * 0.9 * sp, time * 0.5, 0); c.a2.rotation.set(0.6, -time * 1.3 * sp, time * 0.7); c.orb.scale.setScalar(1 + Math.sin(time * (2 + (1 - k) * 12)) * 0.05 + c.hit * 0.3); c.mat.userData.u.uGlow.value = live ? 1 + c.hit * 1.5 : 0.02; c.L.intensity = live ? 26 * (0.7 + 0.3 * k) + c.hit * 40 : 0; const D = c.dome, a = s?.dome || 0; D.visible = a > 0.01; D.material.uniforms.a.value = a; D.material.uniforms.t.value = time; });
  }
}
