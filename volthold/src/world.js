// The arena: ceramic islands above a sea of cloud, under a ringed planet at golden hour.
import * as THREE from 'three';
import { Kit, rb, cyl, tube, tor, ext, taper, lathe, sph, surfaceMaterial } from './kit.js';
import { ISLANDS, PLOTS, STATIC, SHARDS, TEAM } from './rules.js';

export const SUN = new THREE.Vector3(-0.62, 0.46, 0.5).normalize();
const HAZE = new THREE.Color('#e9b594');
export const NOISE = `
float h21(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<5;i++){ s+=a*vn(p); p=p*2.03+17.; a*=.5; } return s; }`;

function sky() {
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, toneMapped: true, uniforms: { sun: { value: SUN }, t: { value: 0 } },
    vertexShader: 'varying vec3 d; void main(){ d = position; vec4 p = projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.); gl_Position = p.xyww; }',
    fragmentShader: `varying vec3 d; uniform vec3 sun; uniform float t; ${NOISE}
    void main(){ vec3 v = normalize(d); float y = v.y, s = max(dot(v,sun),0.);
      vec3 zen = vec3(.075,.20,.31), mid = vec3(.36,.47,.52), hor = vec3(.93,.52,.32);
      vec3 c = mix(hor, mid, smoothstep(-.02,.24,y)); c = mix(c, zen, smoothstep(.16,.8,y));
      c += vec3(1.,.55,.28)*pow(s,6.)*.4 + vec3(1.,.8,.55)*pow(s,60.)*.9;
      // ringed planet
      vec3 P = normalize(vec3(.55,.36,-.75)), R = normalize(cross(vec3(0,1,0),P)), U = cross(P,R);
      vec2 q = vec2(dot(v,R),dot(v,U))/max(dot(v,P),.001); float front = step(0.,dot(v,P)), r = length(q)/.2;
      vec2 e = mat2(.94,-.34,.34,.94)*q; float er = length(e*vec2(1.,3.7))/.2;
      float band = .5+.5*sin(e.y*95.+vn(e*24.)*2.5); vec3 L = normalize(vec3(-.75,.35,.55));
      float z = sqrt(max(0.,1.-r*r)); float lit = smoothstep(-.12,.85,dot(vec3(q/.2,z),L));
      vec3 pc = mix(vec3(.80,.56,.44),vec3(.55,.36,.36),band*.6)*(.10+lit*1.05); float pm = smoothstep(1.,.985,r)*front;
      c = mix(c, mix(c,pc,.82), pm); 
      float rm = smoothstep(1.28,1.33,er)*smoothstep(2.15,2.05,er)*(.42+.4*sin(er*34.)*sin(er*13.))*front; float behind = step(0.,e.y)*pm; rm *= 1.-behind;
      c = mix(c, vec3(1.,.83,.68), clamp(rm,0.,1.)*.62);
      float st = step(.9975,h21(floor(v.xz/(abs(v.y)+.35)*190.))); c += st*smoothstep(.35,.8,y)*.55*(1.-pm);
      // high thin cloud
      vec2 cp = v.xz/(y+.12); float cl = fbm(cp*vec2(.7,1.9)+vec2(t*.004,0.)); c = mix(c, vec3(1.,.77,.62)*(.75+pow(s,3.)*.8), smoothstep(.5,.86,cl)*.5*smoothstep(.03,.2,y)*(1.-pm*.8));
      c += vec3(1.,.86,.66)*smoothstep(.9988,.9994,dot(v,sun))*14.;
      gl_FragColor = vec4(c,1.); 
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` });
  const o = new THREE.Mesh(new THREE.SphereGeometry(500, 40, 24), m); o.frustumCulled = false; o.renderOrder = -10; return o;
}
function clouds() {
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: 0 }, sun: { value: SUN }, haze: { value: HAZE } },
    vertexShader: 'varying vec3 w; void main(){ vec4 p = modelMatrix*vec4(position,1.); w = p.xyz; gl_Position = projectionMatrix*viewMatrix*p; }',
    fragmentShader: `varying vec3 w; uniform float t; uniform vec3 sun, haze; ${NOISE}
    void main(){ vec2 p = w.xz*.0085 + t*vec2(.006,.002); float a = fbm(p), b = fbm(p + sun.xz*.16); float l = clamp(.55 + (a-b)*3.4, 0., 1.4);
      vec3 c = mix(vec3(.38,.40,.47), vec3(1.05,.72,.52), l); float d = length(w.xz); c = mix(c, haze*vec3(1.02,.9,.8), smoothstep(150.,850.,d));
      gl_FragColor = vec4(c, smoothstep(.12,.42,a+.12)*smoothstep(1000.,800.,d)+.0); if (d > 300.) gl_FragColor.a = max(gl_FragColor.a, smoothstep(300.,600.,d)*smoothstep(1000.,900.,d));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` });
  const g = new THREE.Group(); for (const y of [-26, -34]) { const p = new THREE.Mesh(new THREE.CircleGeometry(1000, 48), m); p.rotation.x = -Math.PI / 2; p.position.y = y; p.renderOrder = y < -30 ? -6 : -5; g.add(p); } g.userData.m = m; return g;
}
function floorMaterial() {
  const m = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.62, metalness: 0.05 }), u = m.userData.u = { uTeam: { value: TEAM.map(c => new THREE.Color(c)) }, uT: { value: 0 }, uLive: { value: [1, 1] } };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 isl; varying vec4 vI; varying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvI = isl; vW = (modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec4 vI; varying vec3 vW; uniform vec3 uTeam[2]; uniform float uT; uniform float uLive[2]; ${NOISE} vec3 fGlow; float fR;
      float ln(float d, float w){ float a = fwidth(d)+1e-4; return 1.-smoothstep(w-a*.5, w+a, abs(d)); }
      float grid(vec2 p, float s, float w){ vec2 q = abs(fract(p/s+.5)-.5)*s; return max(ln(q.x,w), ln(q.y,w)); }`)
      .replace('#include <color_fragment>', `
      vec2 p = vW.xz; fGlow = vec3(0.); float far = smoothstep(130.,40.,length(vViewPosition)); vec2 q = vI.zw - abs(vI.xy); float e = min(q.x,q.y), home = step(40.,abs(p.x)); vec3 tc = p.x < 0. ? uTeam[0] : uTeam[1]; float live = p.x < 0. ? uLive[0] : uLive[1]; vec3 gc = mix(vec3(1.,.66,.36), tc*live, home);
      vec2 tile = floor(p/8.+.5); float tv = h21(tile); vec3 c = mix(vec3(.50,.455,.41), vec3(.60,.55,.50), tv); c = mix(c, vec3(.36,.35,.35), step(.84,tv)*.55);
      float grime = fbm(p*.32), fine = vn(p*9.); c *= .72 + grime*.52; c *= .95+fine*.09; fR = .5 + grime*.34;
      c = mix(c, vec3(.10,.10,.11), grid(p, 8., .045)*.85*far); c *= 1. - grid(p+2., 4., .018)*.3*far*step(.5,h21(tile+7.));
      vec2 bolt = abs(fract(p/8.+.5)-.5)*8.; c = mix(c, vec3(.2), (1.-smoothstep(.05,.09,length(abs(bolt)-vec2(.42))))*.7*far);
      // hazard edge and light strip
      c = mix(c, vec3(.15,.15,.16), 1.-smoothstep(1.18,1.22,e)); float hz = step(.5, fract((p.x+p.y)*.55)); c = mix(c, vec3(.85,.42,.16), hz*ln(e-.32,.22)*.85); fGlow += gc*ln(e-1.2,.055)*1.9; c = mix(c, vec3(.03), ln(e-1.2,.055));
      if (home > .5) { vec2 k = vec2(abs(p.x)-66., p.y); float d = max(abs(k.x),abs(k.y))-14.; float in1 = 1.-smoothstep(-.02,.02,d); c = mix(c, vec3(.30,.31,.33)*(.78+grime*.42), in1); c = mix(c, vec3(.11), in1*grid(p+vec2(0.,2.),4.,.03)*far); fGlow += tc*live*ln(length(k)-3.4,.06)*1.8; fGlow += tc*live*ln(length(k)-4.1,.03);
        // chevrons run from the gate to the edge
        float al = 56.-abs(p.x); float on = step(0.,al)*step(al,10.6); float ch = on*step(abs(p.y),2.2)*step(.62,fract((al-abs(p.y)*.7)*.34 - uT*.5)); fGlow += tc*live*ch*.55; c = mix(c, vec3(.08), ch*.6); }
      else if (vI.z > 15.) { float r = length(p); c = mix(c, vec3(.13,.13,.14), ln(max(abs(p.x),abs(p.y))-8.2,.25)); for (int i=0;i<2;i++) { float sgn = i==0?-1.:1.; float on = step(12.,p.x*sgn)*step(abs(p.y),2.); fGlow += uTeam[i]*uLive[i]*on*ln(abs(p.y)-1.9,.05)*1.6; } }
      else if (vI.z > 5.) { float r = length(vI.xy); fGlow += vec3(.45,.95,1.)*(ln(r-4.6,.06)*1.3 + ln(r-1.5,.03)); c = mix(c, vec3(.12,.15,.17), (1.-smoothstep(4.55,4.6,r))*.65); }
      diffuseColor.rgb = c;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(fR,.2,1.);').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += fGlow;');
  };
  return m;
}
function floorGeometry() {
  const P = [], N = [], I = []; for (const [x, z, w, d] of ISLANDS) for (const [a, b] of [[-1, -1], [-1, 1], [1, 1], [-1, -1], [1, 1], [1, -1]]) { P.push(x + a * w / 2, 0, z + b * d / 2); N.push(0, 1, 0); I.push(a * w / 2, b * d / 2, w / 2, d / 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('isl', new THREE.Float32BufferAttribute(I, 4)); return g;
}
/** The body of a floating island: rim, engine blocks and a rocky-looking keel of plates. */
function island(k, [x, z, w, d], i) {
  const big = Math.min(w, d); k.add(rb(w + 0.5, 1.5, d + 0.5, 0.18), 'P', [x, -0.79, z]); k.add(rb(w + 0.75, 0.34, d + 0.75, 0.1), 'S', [x, -1.1, z]); k.add(rb(w - 0.6, 1.8, d - 0.6, 0.2), 'D', [x, -2.2, z]);
  const h = 3 + big * 0.36; k.add(taper(rb(w * 0.86, h, d * 0.86, 0.4), h, [1, 1], [0.34, 0.34]), 'P', [x, -2.6 - h / 2, z]); k.add(taper(rb(w * 0.9, h * 0.3, d * 0.9, 0.2), h * 0.3, [1, 1], [0.86, 0.86]), 'D', [x, -3.4, z]);
  k.add(cyl(big * 0.17, big * 0.1, h * 0.5, 16, 0.1), 'D', [x, -2.6 - h * 1.15, z]); k.add(cyl(big * 0.09, big * 0.09, 0.3, 16), 'G', [x, -2.6 - h * 1.41, z]);
  if (big > 10) for (const a of [-1, 1]) for (const b of [-1, 1]) { const X = x + a * w * 0.36, Z = z + b * d * 0.36; k.add(cyl(1.5, 1.1, 3.2, 20, 0.2), 'P', [X, -4.6, Z]); k.add(tube(1.75, 1.3, 0.7, 24), 'S', [X, -4.2, Z]); k.add(cyl(0.9, 0.7, 0.3, 18), 'G', [X, -6.3, Z]); }
}
const PAL = { P: { c: '#d9d2c6', m: 0, r: 0.5 }, S: { c: '#c4693a', m: 0.1, r: 0.55 }, D: { c: '#33383e', m: 0.6, r: 0.5 }, M: { c: '#8f959b', m: 0.95, r: 0.35 }, B: { c: '#15181b', m: 0.3, r: 0.5 }, G: { c: '#ffb070', m: 0, r: 0.5, e: 2.4 } };

function propKit(kind, w, h, d) {
  const k = new Kit();
  if (kind === 'dais') {
    k.add(taper(rb(w, h, d, 0.12), h, [0.985, 0.985]), 'P', [0, h / 2, 0]); k.add(rb(w + 0.3, 0.35, d + 0.3, 0.1), 'D', [0, 0.17, 0]); k.add(rb(w - 0.8, 0.06, d - 0.8, 0.02), 'D', [0, h + 0.0, 0]);
    for (let s = 0; s < 4; s++) for (const o of [-w * 0.33, w * 0.33]) { const a = s * Math.PI / 2, x = Math.sin(a) * w / 2, z = Math.cos(a) * d / 2; k.add(rb(w * 0.27, 0.9, 0.16, 0.06), 'D', [x + Math.cos(a) * o, 1.25, z - Math.sin(a) * o], [0, a, 0]); k.add(rb(w * 0.23, 0.08, 0.08, 0.02), 'G', [x * 1.008 + Math.cos(a) * o, 1.25, z * 1.008 - Math.sin(a) * o], [0, a, 0]); k.add(rb(0.5, 2.5, 0.5, 0.08), 'S', [x + Math.cos(a) * o * 0.54, 1.25, z - Math.sin(a) * o * 0.54], [0, a, 0]); }
    for (const r of [3.3, 5.1]) k.add(tube(r, r - 0.16, 0.05, 72, 0.01), 'G', [0, h + 0.03, 0]);
  } else if (kind === 'spire') {
    k.add(rb(w, 1.1, d, 0.18), 'D', [0, 0.55, 0]); k.add(taper(rb(w * 0.86, h - 1.5, d * 0.86, 0.35, 3), h - 1.5, [0.5, 0.5]), 'P', [0, h / 2 + 0.3, 0]);
    for (let s = 0; s < 4; s++) { const a = s * Math.PI / 2; k.add(ext([[-0.5, 1], [0.5, 1], [0.22, 7.6], [-0.22, 7.6]], 0.3, 0.05), 'D', [Math.sin(a) * 1.35, 0.4, Math.cos(a) * 1.35], [-0.115, 0, 0].map((v, i) => i === 1 ? a : v)); k.add(ext([[-0.16, 1.4], [0.16, 1.4], [0.06, 7], [-0.06, 7]], 0.14, 0.02), 'G', [Math.sin(a) * 1.46, 0.4, Math.cos(a) * 1.46], [0, a, 0]);
      k.add(ext([[0, 0], [1.4, 0], [1.05, 1.2], [0.3, 3.6], [0, 3.6]], 0.45, 0.08), 'S', [Math.sin(a + Math.PI / 4) * 1.6, 1, Math.cos(a + Math.PI / 4) * 1.6], [0, a + Math.PI / 4 - Math.PI / 2, 0]); }
    k.add(cyl(0.5, 0.9, 3, 24, 0.05), 'M', [0, h + 0.8, 0]); k.add(sph(0.85, 28, 20), 'G', [0, h + 3.1, 0]); k.add(tor(1.5, 0.12), 'P', [0, h + 3.1, 0], [1.2, 0.3, 0]); k.add(tor(1.95, 0.09), 'S', [0, h + 3.1, 0], [1.9, -0.4, 0]);
  } else if (kind === 'barrier') {
    const long = Math.max(w, d), r = d > w ? Math.PI / 2 : 0, t = Math.min(w, d);
    k.add(ext([[-t / 2, 0], [t / 2, 0], [t / 2 - 0.15, 0.7], [t / 2 - 0.45, h], [-t / 2 + 0.45, h], [-t / 2 + 0.15, 0.7]], long - 0.5, 0.08), 'P', [0, 0, 0], [0, r + Math.PI / 2, 0]);
    for (const o of [-1, 1]) k.add(ext([[-t / 2, 0], [t / 2, 0], [t / 2, 0.8], [t / 2 - 0.25, h + 0.06], [-t / 2 + 0.25, h + 0.06], [-t / 2, 0.8]], 0.55, 0.06), 'S', r ? [0, 0, o * (long / 2 - 0.3)] : [o * (long / 2 - 0.3), 0, 0], [0, r + Math.PI / 2, 0]);
    k.add(rb(long - 1.6, 0.1, t * 0.62, 0.03), 'D', [0, h, 0], [0, r, 0]); for (const s of [-1, 1]) k.add(rb(long - 2.4, 0.07, 0.05, 0.02), 'G', r ? [s * (t / 2 - 0.27), 1.5, 0] : [0, 1.5, s * (t / 2 - 0.27)], [0, r, 0]);
  } else if (kind === 'pylon') {
    k.add(taper(rb(w, 1.4, d, 0.2), 1.4, [0.86, 0.86]), 'D', [0, 0.7, 0]); k.add(taper(rb(w * 0.8, h - 1, d * 0.8, 0.4, 3), h - 1, [0.55, 0.55]), 'P', [0, h / 2 + 0.6, 0]);
    for (let i = 0; i < 3; i++) k.add(rb(w * (0.78 - i * 0.1), 0.35, d * (0.78 - i * 0.1), 0.08), i === 1 ? 'S' : 'D', [0, 3.2 + i * 3.2, 0]);
    for (let s = 0; s < 4; s++) { const a = s * Math.PI / 2; k.add(rb(0.22, 1.8, 0.1, 0.03), 'G', [Math.sin(a) * (w * 0.355), 4.8, Math.cos(a) * (d * 0.355)], [0, a, 0]); }
    k.add(cyl(0.12, 0.2, 4, 12), 'M', [0, h + 2, 0]); k.add(sph(0.22), 'G', [0, h + 4.1, 0]); k.add(tube(1.3, 1.12, 0.14, 40), 'P', [0, h + 1.6, 0]);
  } else {
    k.add(rb(w, h, d, 0.12), 'P', [0, h / 2, 0]); k.add(rb(w * 0.7, h * 1.02, d * 1.02, 0.05), 'D', [0, h / 2, 0]); k.add(rb(w * 1.02, h * 0.28, d * 0.62, 0.05), 'S', [0, h * 0.55, 0]);
    k.add(rb(w * 0.5, 0.06, d * 0.5, 0.02), 'M', [0, h + 0.01, 0]); for (const s of [-1, 1]) k.add(rb(w * 0.36, 0.09, 0.04, 0.015), 'G', [0, h * 0.72, s * d * 0.512]);
  }
  return k;
}
export class World {
  constructor(scene, renderer) {
    this.scene = scene; this.group = new THREE.Group(); scene.add(this.group); this.sky = sky(); this.clouds = clouds(); scene.add(this.sky, this.clouds);
    scene.fog = new THREE.Fog(HAZE, 100, 620);
    this.sun = new THREE.DirectionalLight('#ffd2a0', 3.6); this.sun.castShadow = true; const c = this.sun.shadow.camera; c.left = c.bottom = -46; c.right = c.top = 46; c.near = 10; c.far = 220; this.sun.shadow.bias = -0.0004; this.sun.shadow.normalBias = 0.05; scene.add(this.sun, this.sun.target);
    scene.add(new THREE.HemisphereLight('#a9c6d6', '#7a5a48', 0.5));
    // reflections come from the same sky
    const es = new THREE.Scene(), s2 = sky(); s2.material.toneMapped = false; es.add(s2); const gnd = new THREE.Mesh(new THREE.CircleGeometry(80, 32), new THREE.MeshBasicMaterial({ color: '#6b5a4e' })); gnd.rotation.x = -Math.PI / 2; gnd.position.y = -6; es.add(gnd);
    const pm = new THREE.PMREMGenerator(renderer); const tm = renderer.toneMapping; renderer.toneMapping = THREE.NoToneMapping; scene.environment = pm.fromScene(es, 0.02, 0.1, 600).texture; renderer.toneMapping = tm; scene.environmentIntensity = 0.85;
    this.floor = new THREE.Mesh(floorGeometry(), floorMaterial()); this.floor.position.y = 0.012; this.floor.receiveShadow = true; this.group.add(this.floor);
    const mat = surfaceMaterial({ grain: 0.22 }), k = new Kit(); ISLANDS.forEach((a, i) => island(k, a, i));
    for (const [x, z, w, d] of ISLANDS) if (w > 5) for (const a of [-1, 1]) for (const b of [-1, 1]) { k.add(rb(0.45, 1.2, 0.45, 0.07), 'D', [x + a * (w / 2 - 0.5), 0.6, z + b * (d / 2 - 0.5)]); k.add(rb(0.5, 0.1, 0.5, 0.02), 'G', [x + a * (w / 2 - 0.5), 1.0, z + b * (d / 2 - 0.5)]); }
    for (const o of STATIC) {
      if (o.kind === 'island') continue;
      const w = o.b[0] - o.a[0], h = o.b[1] - o.a[1], d = o.b[2] - o.a[2], x = (o.a[0] + o.b[0]) / 2, z = (o.a[2] + o.b[2]) / 2; let q;
      if (o.ramp !== undefined) { q = new Kit(); const L = d; q.add(ext([[-L / 2, 0], [L / 2, 0], [L / 2, h], [-L / 2, 0.02]], L - 0.4, 0.03), 'P', [0, 0, 0], [0, -Math.PI / 2, 0]); for (const s of [-1, 1]) q.add(ext([[-L / 2, 0], [L / 2, 0], [L / 2, h + 0.22], [-L / 2, 0.24]], 0.3, 0.04), 'S', [s * (L / 2 - 0.15), 0, 0], [0, -Math.PI / 2, 0]); const an = Math.atan2(h, L); for (let i = 0; i < 8; i++) { const f = (i + 0.5) / 8; q.add(rb(L - 1.6, 0.05, 0.22, 0.02), 'D', [0, f * h + 0.02, -L / 2 + f * L], [-an, 0, 0]); } for (const p of q.parts) p.M.premultiply(new THREE.Matrix4().makeRotationY(o.ramp * Math.PI / 2)); }
      else q = propKit(o.kind, w, h, d);
      const T = new THREE.Matrix4().makeTranslation(x, o.a[1], z); for (const p of q.parts) k.parts.push({ ...p, M: T.clone().multiply(p.M) });
    }
    const st = new THREE.Mesh(k.build(PAL), mat); st.castShadow = st.receiveShadow = true; this.group.add(st); this.static = st;
    this.far(); this.shards();
  }
  far() {
    let s = 11; const R = () => (s = (s * 16807) % 2147483647) / 2147483647, k = new Kit();
    const pal = { P: { c: '#b9a79a', m: 0, r: 0.8 }, D: { c: '#5c5a60', m: 0.1, r: 0.8 }, G: { c: '#ffd9a8', m: 0, r: 1, e: 1.8 } };
    for (let i = 0; i < 46; i++) { const a = R() * 6.283, d = 190 + R() * 330, h = 50 + R() * 150, w = 9 + R() * 20, x = Math.sin(a) * d, z = Math.cos(a) * d, y = -45 + h / 2, t = R();
      if (t < 0.5) k.add(cyl(w * 0.22, w * 0.6, h, 10, 0.3), 'P', [x, y, z]); else k.add(taper(rb(w, h, w * 0.7, 1), h, [0.45, 0.5]), 'P', [x, y, z], [0, R() * 3, 0]);
      const y1 = -45 + h * (0.55 + R() * 0.3); if (t < 0.8) k.add(tube(w * 0.95, w * 0.5, 2.5, 24, 0.4), 'D', [x, y1, z]); if (t > 0.35) k.add(tor(w * 0.96, 0.35), 'G', [x, y1, z], [Math.PI / 2, 0, 0]); k.add(cyl(0.2, 0.6, 26, 6, 0.1), 'D', [x, y + h / 2 + 10, z]); }
    this.group.add(new THREE.Mesh(k.build(pal), surfaceMaterial({ grain: 0.03 })));
  }
  shards() {
    const k = new Kit(), pal = { G: { c: '#9ff3ff', m: 0.1, r: 0.15, e: 0.9 }, g: { c: '#5fe0ff', m: 0, r: 0.2, e: 2.2 } }; const cr = (r, h) => lathe([[0, -h * 0.4], [r, 0], [r * 0.7, h * 0.35], [0, h * 0.6]], 6, 0.1);
    k.add(cr(0.26, 1.1), 'G', [0, 0, 0]); k.add(cr(0.15, 0.65), 'g', [0.3, -0.1, 0.05], [0, 0, -0.5]); k.add(cr(0.14, 0.6), 'G', [-0.26, -0.08, 0.1], [0.2, 0, 0.55]); const g = k.build(pal), m = surfaceMaterial({ grain: 0.8 });
    this.shardMeshes = SHARDS.map(s => { const o = new THREE.Mesh(g, m); o.position.set(s.x, s.y + 1.1, s.z); o.castShadow = true; this.group.add(o); return o; });
  }
  update(t, dt, focus) {
    this.sky.material.uniforms.t.value = t; this.clouds.userData.m.uniforms.t.value = t; this.floor.material.userData.u.uT.value = t;
    const sz = 92 / (this.sun.shadow.mapSize.x || 2048) * 4, x = Math.round(focus.x / sz) * sz, z = Math.round(focus.z / sz) * sz; this.sun.target.position.set(x, 0, z); this.sun.position.set(x, 0, z).addScaledVector(SUN, 110);
    this.shardMeshes.forEach((o, i) => { o.rotation.y = t * 1.1 + i; o.position.y = SHARDS[i].y + 1.1 + Math.sin(t * 1.8 + i) * 0.13; });
  }
}
