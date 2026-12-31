// Shape kit: bevelled primitives that get merged into one mesh per bone / building part.
// Every vertex carries its own surface data (metalness, roughness, glow, tint), so a
// whole robot limb or castle wall draws in a single call with one shared material.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';

/** How finely round shapes are cut. 1 in the menu and shop; lower for robots in a match, where they are small on screen. */
let DETAIL = 1;
export const setDetail = k => { DETAIL = k; };
export const dq = (n, min = 3) => (DETAIL === 1 ? n : Math.max(Math.min(n, min), Math.round(n * DETAIL)));
const flat = g => (g.index ? g.toNonIndexed() : g);
/** Bevelled box. s = 1 is a plain box, for small or faraway parts. */
export const rb = (w, h, d, r = 0.03, s = 2) => s === 1 ? new THREE.BoxGeometry(w, h, d) : new RoundedBoxGeometry(w, h, d, dq(s, 1), Math.min(r, w / 2.01, h / 2.01, d / 2.01));
export const sph = (r, w = 18, h = 12) => { const c = r < 0.013 ? 7 : r < 0.024 ? 10 : r < 0.04 ? 14 : 99; return flat(new THREE.SphereGeometry(r, dq(Math.min(w, c), 5), dq(Math.min(h, Math.ceil(c * 0.7)), 4))); }; // small ones need fewer sides
export const dome = (r, a = Math.PI / 2) => flat(new THREE.SphereGeometry(r, dq(24), dq(10, 4), 0, Math.PI * 2, 0, a));
export const cap = (r, l) => flat(new THREE.CapsuleGeometry(r, l, dq(r < 0.02 ? 2 : 5, 1), dq(r < 0.02 ? 6 : 16, 5)));
export const tor = (r, t, arc = Math.PI * 2, seg = 40) => flat(new THREE.TorusGeometry(r, t, dq(t < 0.015 ? 6 : 8, 3), dq(r < 0.09 ? Math.min(seg, 24) : seg, 8), arc));
/** Spin a profile round y. It may be drawn from the top or from the bottom: the outside always faces out. */
const upward = p => (p.reduce((a, q, i) => { const n = p[(i + 1) % p.length]; return a + q[0] * n[1] - n[0] * q[1]; }, 0) < 0 ? [...p].reverse() : p);
export const lathe = (pts, seg = 22, crease = 0.6) =>
  toCreasedNormals(new THREE.LatheGeometry(upward(pts).map(p => new THREE.Vector2(Math.max(p[0], 1e-4), p[1])), dq(seg, 5)), crease);
export const cyl = (rt, rbm, h, seg = 16, b = 0.012) =>
  lathe([[0, -h / 2], [rbm - b, -h / 2], [rbm, -h / 2 + b], [rt, h / 2 - b], [rt - b, h / 2], [0, h / 2]], seg);
export const tube = (ro, ri, h, seg = 22, b = 0.01) =>
  lathe([[ri, -h / 2], [ro - b, -h / 2], [ro, -h / 2 + b], [ro, h / 2 - b], [ro - b, h / 2], [ri, h / 2], [ri, -h / 2]], seg);
/** Bevelled plate cut from a 2D outline, centred on its thickness (z). */
export function ext(pts, depth, bevel = 0.015, holes = []) {
  const s = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1])));
  for (const h of holes) s.holes.push(new THREE.Path(h.map(p => new THREE.Vector2(p[0], p[1]))));
  const core = Math.max(depth - bevel * 2, 0.002);
  const g = new THREE.ExtrudeGeometry(s, { depth: core, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: dq(2, 1), bevelOffset: -bevel, curveSegments: dq(10, 3) });
  g.translate(0, 0, -core / 2);
  return toCreasedNormals(flat(g), 0.5);
}
/** Bend any shape with a function of position; normals follow the bend exactly. */
export function warp(g, fn) {
  const p = g.attributes.position, n = g.attributes.normal, e = 1e-3;
  const a = new THREE.Vector3(), t1 = new THREE.Vector3(), t2 = new THREE.Vector3(), N = new THREE.Vector3();
  const f = v => { const r = fn(v.x, v.y, v.z); return new THREE.Vector3(r[0], r[1], r[2]); };
  for (let i = 0; i < p.count; i++) {
    a.fromBufferAttribute(p, i); N.fromBufferAttribute(n, i);
    t1.set(Math.abs(N.x) > 0.9 ? 0 : 1, Math.abs(N.x) > 0.9 ? 1 : 0, 0).cross(N).normalize();
    t2.crossVectors(N, t1);
    const o = f(a), side = d => { const s = f(d.clone().multiplyScalar(e).add(a)).sub(o); return s.lengthSq() > 1e-15 ? s : o.clone().sub(f(d.multiplyScalar(-e).add(a))); }, u = side(t1), w = side(t2); // at a clamped edge, look the other way
    N.crossVectors(u, w).normalize();
    p.setXYZ(i, o.x, o.y, o.z); n.setXYZ(i, N.x, N.y, N.z);
  }
  return g;
}
/** Taper along y. top/bot are [xScale, zScale]; shift slides the top along z. */
export const taper = (g, h, top, bot = [1, 1], shift = 0) => warp(g, (x, y, z) => {
  const k = Math.min(1.05, Math.max(-0.05, y / h + 0.5));
  return [x * (bot[0] + (top[0] - bot[0]) * k), y, z * (bot[1] + (top[1] - bot[1]) * k) + shift * k];
});
/** Curve a plate around the y axis (radius r) so armour wraps the limb under it. */
export const wrap = (g, r) => warp(g, (x, y, z) => { const a = x / r, R = r + z; return [Math.sin(a) * R, y, Math.cos(a) * R - r]; });

export class Kit {
  constructor() { this.parts = []; }
  /** m: material name looked up in the palette when built. */
  add(g, m, p = [0, 0, 0], r = [0, 0, 0], s = 1) {
    const M = new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), Array.isArray(s) ? new THREE.Vector3(...s) : new THREE.Vector3(s, s, s));
    this.parts.push({ g: flat(g), m, M });
    return this;
  }
  /** Same part on both sides of the body. */
  both(g, m, p, r = [0, 0, 0], s = 1) {
    this.add(g, m, p, r, s);
    const M = new THREE.Matrix4().makeScale(-1, 1, 1).multiply(this.parts.at(-1).M);
    this.parts.push({ g: flat(g), m, M });
    return this;
  }
  build(palette, mirror = false) {
    let n = 0; for (const q of this.parts) n += q.g.attributes.position.count;
    const P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3), S = new Float32Array(n * 4);
    const v = new THREE.Vector3(), NM = new THREE.Matrix3(), X = new THREE.Matrix4().makeScale(-1, 1, 1), M = new THREE.Matrix4(), c = new THREE.Color();
    let o = 0;
    for (const q of this.parts) {
      M.copy(q.M); if (mirror) M.premultiply(X);
      NM.getNormalMatrix(M);
      const mt = palette[q.m]; if (!mt) throw new Error('no material ' + q.m);
      c.set(mt.c);
      const p = q.g.attributes.position, nn = q.g.attributes.normal, flip = M.determinant() < 0;
      for (let i = 0; i < p.count; i++) {
        const j = flip ? i - (i % 3) + [0, 2, 1][i % 3] : i, k = o + i;
        v.fromBufferAttribute(p, j).applyMatrix4(M); P[k * 3] = v.x; P[k * 3 + 1] = v.y; P[k * 3 + 2] = v.z;
        v.fromBufferAttribute(nn, j).applyMatrix3(NM).normalize(); N[k * 3] = v.x; N[k * 3 + 1] = v.y; N[k * 3 + 2] = v.z;
        C[k * 3] = c.r; C[k * 3 + 1] = c.g; C[k * 3 + 2] = c.b;
        S[k * 4] = mt.m; S[k * 4 + 1] = mt.r; S[k * 4 + 2] = mt.e || 0; S[k * 4 + 3] = mt.t || 0;
      }
      o += p.count;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3));
    g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setAttribute('surf', new THREE.BufferAttribute(S, 4));
    return g;
  }
}

let grime;
function grimeTex() {
  if (grime) return grime;
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const x = c.getContext('2d'); x.fillStyle = '#808080'; x.fillRect(0, 0, 256, 256);
  let s = 7; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const wrapDraw = (px, py, r, fn) => { for (const a of [-256, 0, 256]) for (const b of [-256, 0, 256]) if (px + a > -r && px + a < 256 + r && py + b > -r && py + b < 256 + r) fn(px + a, py + b); };
  for (let i = 0; i < 260; i++) {
    const px = R() * 256, py = R() * 256, r = 6 + R() * 34, l = R() > 0.5 ? 255 : 0, al = 0.03 + R() * 0.05;
    wrapDraw(px, py, r, (X, Y) => { const g = x.createRadialGradient(X, Y, 0, X, Y, r); g.addColorStop(0, `rgba(${l},${l},${l},${al})`); g.addColorStop(1, `rgba(${l},${l},${l},0)`); x.fillStyle = g; x.fillRect(X - r, Y - r, r * 2, r * 2); });
  }
  for (let i = 0; i < 120; i++) { x.strokeStyle = `rgba(${R() > 0.4 ? '255,255,255' : '0,0,0'},${0.05 + R() * 0.12})`; x.lineWidth = 0.5 + R() * 0.6; const px = R() * 256, py = R() * 256, a = R() * 6.28, l = 6 + R() * 30; x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(a) * l, py + Math.sin(a) * l); x.stroke(); }
  grime = new THREE.CanvasTexture(c); grime.wrapS = grime.wrapT = THREE.RepeatWrapping; grime.anisotropy = 4;
  return grime;
}

/** The shared surface shader. opts: instanced (castles), coat (robots), grain (detail size). */
export function surfaceMaterial({ instanced = false, coat = 0, grain = 1.2 } = {}) {
  const m = coat ? new THREE.MeshPhysicalMaterial({ clearcoat: coat, clearcoatRoughness: 0.18 }) : new THREE.MeshStandardMaterial();
  m.vertexColors = true;
  const u = m.userData.u = {
    uGrime: { value: grimeTex() }, uGrain: { value: grain }, uGlow: { value: 1 }, uFlash: { value: 0 },
    uTint: { value: new THREE.Color('#fff') }, uSecond: { value: new THREE.Color('#222') }, uPattern: { value: 0 }, uHolo: { value: 0 }, uRim: { value: new THREE.Color(0) }, uTime: { value: 0 },
  };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      attribute vec4 surf; varying vec4 vSurf; varying vec3 vOP; varying vec3 vON; varying vec4 vTint;
      ${instanced ? 'attribute vec4 iTint;' : 'uniform vec3 uTint;'}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      vSurf = surf; vOP = position; vON = normal; vTint = ${instanced ? 'iTint' : 'vec4(uTint,0.)'};`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec4 vSurf; varying vec3 vOP; varying vec3 vON; varying vec4 vTint;
      uniform sampler2D uGrime; uniform float uGrain, uGlow, uFlash, uPattern, uHolo, uTime; uniform vec3 uSecond, uRim;
      float grimeAt(float k){ vec3 w = pow(abs(vON), vec3(4.)); w /= w.x+w.y+w.z; vec3 p = vOP*k;
        return texture2D(uGrime,p.zy).r*w.x + texture2D(uGrime,p.xz).r*w.y + texture2D(uGrime,p.xy).r*w.z; }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      float gr = grimeAt(uGrain); float paint = ${instanced ? '0.' : 'step(.5, vSurf.w)'};
      ${instanced ? 'diffuseColor.rgb = mix(diffuseColor.rgb, vTint.rgb, vSurf.w);' : `
      if (paint > .5 && uPattern > .5) {
        float k = 0.; vec3 p = vOP;
        if (uPattern < 1.5) k = smoothstep(.0,.02, abs(p.x + p.y*.35 - .06) - .035) < .5 ? 1. : 0.;
        else if (uPattern < 2.5) k = step(.5, fract((p.y + p.z*.6 + p.x*.2)*7.));
        else if (uPattern < 3.5) { float a = grimeAt(.9)*2. + grimeAt(.37)*3.; k = smoothstep(2.42,2.46,a); }
        else if (uPattern < 4.5) k = smoothstep(.25,-.2,p.y);
        else if (uPattern > 8.5) { vec2 q = vec2(p.x + p.z*.8, p.y)*9.; vec2 i = floor(q), f = fract(q); float d = mod(i.x + i.y, 2.) < .5 ? f.x - f.y : f.x + f.y - 1.; float h = fract(sin(dot(i + step(0., d)*vec2(.37,.71), vec2(12.9898,78.233)))*43758.5453); k = step(.58, h); }
        else if (uPattern > 7.5) k = step(0., p.x + p.z*.0001);
        else if (uPattern > 6.5) { vec2 q = vec2(p.x + p.z, p.y)*15.; q.x += step(1., mod(q.y,2.))*.5; k = smoothstep(.33,.29,length(fract(q)-.5)); }
        else if (uPattern > 5.5) { float w = sin(p.y*17. + p.z*6.)*.45 + sin(p.x*13. + p.y*7.)*.35; k = smoothstep(-.08,.08, sin((p.y*1.2 + abs(p.x)*.8 + p.z*.5)*24. + w*2.4)); }
        else { vec2 q = vec2(p.x + p.z, p.y)*16.; q.x += step(1., mod(q.y,2.))*.5; vec2 f = abs(fract(q)-.5); k = smoothstep(.36,.42,max(f.x,f.y))*.8; }
        diffuseColor.rgb = mix(diffuseColor.rgb, uSecond, k);
      }`}
      diffuseColor.rgb *= .82 + gr*.36;
      ${instanced ? 'diffuseColor.rgb *= 1. - vTint.a*.62*smoothstep(.62-.3*vTint.a,.4,gr);' : ''}
      diffuseColor.rgb *= 1. - min(1., vSurf.z)*.85;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(vSurf.y + (gr-.5)*.55, .05, 1.);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vSurf.x;')
      .replace('#include <emissivemap_fragment>', `
      vec3 glowC = ${instanced ? 'mix(vColor.rgb, vTint.rgb, vSurf.w)' : 'vColor.rgb'};
      totalEmissiveRadiance += glowC*vSurf.z*uGlow + vec3(1.,.35,.2)*uFlash + uRim*pow(1. - abs(dot(normalize(vNormal), normalize(vViewPosition))), 2.6);
      if (uHolo > .5) { float fr = pow(1. - abs(dot(normalize(vNormal), normalize(vViewPosition))), 1.5);
        totalEmissiveRadiance = vTint.rgb*(.25 + fr*1.1 + .25*step(.5, fract(vOP.y*5. - uTime*1.5))); diffuseColor = vec4(0.,0.,0.,.45); }`);
  };
  m.customProgramCacheKey = () => `surf${instanced}${coat > 0}`;
  return m;
}
