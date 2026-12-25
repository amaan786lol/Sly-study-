// Drawing, controls and sound. The rules live in sim.js.
import * as THREE from 'three';
import { makeWorld, skyDome, slabColor } from './world.js';
const { Sim, CFG, CLASSES, MAPS, MODES, HEAL_RANGE, stats } = globalThis.CastleSim, Wallet = globalThis.Wallet, { Net, cleanName, cleanCode } = globalThis.CastleNet, MODELS = globalThis.MODELS;
const $ = id => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)).buffer;
const RGB = { red: '#c9302c', blue: '#2f68c8' };

// ---------- scene ----------
const renderer = new THREE.WebGLRenderer({ canvas: $('c'), antialias: true });
renderer.shadowMap.enabled = true;
const scene = new THREE.Scene();
scene.fog = new THREE.Fog('#bfe3ea', 90, 230);
const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 500);
const hemi = new THREE.HemisphereLight('#dff3ff', '#6d8f4a', 1.35); scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff0cf', 2.6);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.04;
Object.assign(sun.shadow.camera, { left: -42, right: 42, top: 42, bottom: -42, near: 1, far: 170 });
scene.add(sun, sun.target);
function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, document.body.classList.contains('touch') ? 1.6 : 2));
  renderer.setSize(w, h, false);
  camera.aspect = w / h; camera.fov = w < h ? 74 : 58; camera.updateProjectionMatrix();
}
addEventListener('resize', resize);
if (matchMedia('(pointer:coarse)').matches) document.body.classList.add('touch');

scene.add(skyDome);

// ---------- the user's models ----------
const lin = (rgb, srgb) => { const c = new THREE.Color(); return srgb ? c.setRGB(...rgb, THREE.SRGBColorSpace) : c.setRGB(...rgb); };
const KIND = { wall: 1, trim: 2, roof: 3, gold: 4, grass: 5, wood: 6, dark: 7 };
const castleGeo = (() => {
  const m = MODELS.castle, q = new Int16Array(bytes(m.pos)), n = q.length / 3, S = 1.5;
  const pos = Float32Array.from(q, v => v * m.scale * S), nrm = Float32Array.from(new Int8Array(bytes(m.nrm)), v => v / 127);
  const red = new Float32Array(n * 3), blue = new Float32Array(n * 3), kind = new Float32Array(n);
  for (const p of m.parts) {
    kind.fill(KIND[p.name], p.start, p.start + p.count);
    for (const [arr, pal] of [[red, m.red], [blue, m.blue]]) { const c = lin(pal[p.name], true); for (let i = p.start; i < p.start + p.count; i++) arr.set([c.r, c.g, c.b], i * 3); }
  }
  const g = new THREE.BufferGeometry(), set = (k, a, w) => g.setAttribute(k, new THREE.BufferAttribute(a, w));
  set('position', pos, 3); set('normal', nrm, 3); set('cRed', red, 3); set('cBlue', blue, 3); set('aKind', kind, 1); set('aUv', new Float32Array(bytes(m.uv)), 2);
  return g;
})();
const uTime = { value: 0 };
// The new team's colour climbs the castle as it is collected.
function makeCastle(team) {
  const u = { uRise: { value: -1 }, uOwn: { value: team === 'blue' ? 1 : 0 }, uTime, uGold: { value: team ? 0 : 1 }, uSlab: slabColor }; // no team: the golden castle
  const mat = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.85 });
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      attribute vec3 cRed,cBlue;attribute float aKind;attribute vec2 aUv;uniform float uTime;varying vec3 vR,vB;varying float vY,vK;varying vec2 vU;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      vR=cRed;vB=cBlue;vY=position.y;vK=aKind;vU=aUv;
      if(aKind>3.5&&aKind<4.5){transformed.z+=sin(aUv.x*6.-uTime*5.+position.y)*.22*aUv.x;transformed.y-=aUv.x*aUv.x*.12;}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      uniform float uRise,uOwn,uGold;uniform vec3 uSlab;varying vec3 vR,vB;varying float vY,vK;varying vec2 vU;
      float h2(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}
      // stone blocks: x = mortar line, y = random shade per block. Fades out in the distance so it never shimmers.
      vec2 blocks(vec2 p,vec2 s){p/=s;p.x+=.5*mod(floor(p.y),2.);vec2 f=fract(p),e=min(f,1.-f)*s;float w=max(fwidth(p.x)*s.x,fwidth(p.y)*s.y);
        return vec2((1.-smoothstep(.02,.035+w,min(e.x,e.y)))*(1.-smoothstep(.08,.25,w)),h2(floor(p))-.5);}`)
      .replace('#include <color_fragment>', `float took=1.-smoothstep(uRise-.15,uRise+.15,vY);diffuseColor.rgb=mix(vR,vB,abs(uOwn-took));
        if(uGold>.5&&vK<3.5){vec3 stone=vK<1.5?vec3(.9,.55,.13):vK<2.5?vec3(1.,.82,.4):vec3(.86,.46,.04);diffuseColor.rgb=mix(stone,mix(vR,vB,uOwn),took);}
        if(vK>4.5&&vK<5.5)diffuseColor.rgb=uSlab;
        if(vK<1.5){vec2 b=blocks(vU,vec2(1.1,.55));diffuseColor.rgb*=(1.+b.y*.16)*(1.-.3*b.x);}
        else if(vK<2.5){vec2 b=blocks(vU,vec2(1.1,.7));diffuseColor.rgb*=1.+b.y*.08;}
        else if(vK<3.5){vec2 t=vec2(vU.x/.7,vU.y/.5);t.x+=.5*mod(floor(t.y),2.);vec2 f=fract(t);float w=max(fwidth(t.x),fwidth(t.y)),k=1.-smoothstep(.25,.7,w);
          float edge=smoothstep(.0,.16+w,f.y-.42*pow(abs(f.x*2.-1.),2.2)*.6);diffuseColor.rgb*=mix(1.,(.62+.5*edge)*(1.+(h2(floor(t))-.5)*.16),k)*1.25;}
        else if(vK>5.5&&vK<6.5){float p=fract(vU.x/.34);diffuseColor.rgb*=1.-.3*(1.-smoothstep(.03,.1,min(p,1.-p)));}
        if(vK<2.5)diffuseColor.rgb*=mix(.72,1.,smoothstep(0.,2.4,vY));
        diffuseColor.rgb+=vec3(1.,.75,.2)*(1.-smoothstep(0.,.3,abs(vY-uRise)))*.6;`);
  };
  const mesh = new THREE.Mesh(castleGeo, mat);
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.position.y = CFG.slabH;
  mesh.userData.set = (p, holder) => { if (!team) u.uOwn.value = holder === 'blue' ? 1 : 0; u.uRise.value = p <= 0 ? -1 : p >= 1 ? 99 : p * 17.6; };
  return mesh;
}

// The man has no skeleton in the file, so give him one: [name, parent, x, y, z]
const BONES = [['hips', -1, 0, 0.8, 0], ['chest', 0, 0, 0.88, 0], ['head', 1, 0, 1.24, 0],
  ['armL', 1, 0.23, 1.15, 0], ['foreL', 3, 0.31, 0.88, 0], ['armR', 1, -0.23, 1.15, 0], ['foreR', 5, -0.31, 0.88, 0],
  ['legL', 0, 0.085, 0.78, 0], ['shinL', 7, 0.095, 0.43, 0], ['legR', 0, -0.085, 0.78, 0], ['shinR', 9, -0.095, 0.43, 0]];
const SHINE = { hair: 0.42, white: 0.12, iris: 0.1, black: 0.1, leather: 0.45, shoes: 0.42, trim: 0.3, skin: 0.62, cloth: 0.88, pants: 0.85, brow: 0.8, lips: 0.45 };
const makeManGeo = (m, hat) => {
  const q = new Int16Array(bytes(m.pos)), nq = new Int8Array(bytes(m.nrm)), n = q.length / 3;
  const pos = Float32Array.from(q, v => v * m.scale), nrm = Float32Array.from(nq, v => v / 127);
  if (hat) for (const p of m.parts) if (p.name === 'hair') for (let i = p.start * 3; i < (p.start + p.count) * 3; i += 3) { // tuck the hair under the hat
    const x = pos[i], y = pos[i + 1] - 1.575, z = pos[i + 2] + 0.035, d = Math.hypot(x, y, z), up = y * 0.94 - z * 0.33;
    const k = 1 + (Math.min(1, 0.228 / d) - 1) * smooth(-0.03, 0.03, up);
    pos[i] = x * k; pos[i + 1] = y * k + 1.575; pos[i + 2] = z * k - 0.035;
  }
  const si = new Uint16Array(n * 4), sw = new Float32Array(n * 4), rough = new Float32Array(n);
  const cols = { red: new Float32Array(n * 3), blue: new Float32Array(n * 3) };
  for (const p of m.parts) for (let i = p.start; i < p.start + p.count; i++) {
    const x = pos[i * 3], y = pos[i * 3 + 1], ax = Math.abs(x), L = x > 0;
    for (const t of ['red', 'blue']) {
      const c = p.name === 'cloth' && t === 'blue' ? lin([0.16, 0.42, 0.85], true) : lin(p.color);
      cols[t].set([c.r, c.g, c.b], i * 3);
    }
    rough[i] = SHINE[p.name];
    let w = [];
    if (p.name === 'pants' || p.name === 'shoes') {
      const thigh = p.name === 'shoes' ? 1 : smooth(0.83, 0.68, y) * (y > 0.5 ? 0.5 + 0.5 * smooth(0, 0.03, ax) : 1);
      const knee = smooth(0.49, 0.37, y), a = L ? 7 : 9;
      w = [[a, thigh * (1 - knee)], [a + 1, thigh * knee], [0, 1 - thigh]];
    } else if (p.name === 'cloth' || (p.name === 'skin' && y < 1.05)) {
      const edge = y < 0.8 ? 0.245 - (y - 0.7) * 0.35 : Math.max(0.185, 0.21 - (y - 0.8) * 0.25);
      const arm = p.name === 'skin' ? 1 : y < 0.95 ? smooth(edge - 0.008, edge + 0.008, ax) : smooth(0.16, 0.25, ax);
      const elbow = smooth(0.94, 0.82, y), a = L ? 3 : 5;
      const skirt = smooth(0.85, 0.67, y) * 0.55 * (1 - arm), hip = smooth(0.92, 0.84, y) * (1 - arm) - skirt;
      w = arm > 0.001 ? [[a, arm * (1 - elbow)], [a + 1, arm * elbow], [1, 1 - arm]]
        : [[1, 1 - Math.max(0, hip) - skirt], [0, Math.max(0, hip)], [7, skirt * smooth(-0.1, 0.1, x)], [9, skirt * smooth(0.1, -0.1, x)]];
    } else if (p.name === 'leather' || (p.name === 'trim' && y < 1)) w = [[0, 0.5], [1, 0.5]];
    else if (p.name === 'trim') w = [[1, 1]];
    else { const h = smooth(1.2, 1.3, y); w = [[2, h], [1, 1 - h]]; }
    const sum = w.reduce((a, b) => a + b[1], 0);
    w.slice(0, 4).forEach(([b, v], k) => { si[i * 4 + k] = b; sw[i * 4 + k] = v / sum; });
  }
  const idx = new THREE.BufferAttribute(new Uint16Array(bytes(m.idx)), 1), out = {};
  const A = { position: new THREE.BufferAttribute(pos, 3), normal: new THREE.BufferAttribute(nrm, 3), skinIndex: new THREE.BufferAttribute(si, 4), skinWeight: new THREE.BufferAttribute(sw, 4), aRough: new THREE.BufferAttribute(rough, 1) };
  for (const t of ['red', 'blue']) {
    const g = out[t] = new THREE.BufferGeometry();
    for (const k in A) g.setAttribute(k, A[k]);
    g.setAttribute('color', new THREE.BufferAttribute(cols[t], 3)); g.setIndex(idx);
  }
  return out;
};
const manGeo = { near: makeManGeo(MODELS.man.near), far: makeManGeo(MODELS.man.far), nearhat: makeManGeo(MODELS.man.near, true), farhat: makeManGeo(MODELS.man.far, true) };
const manMat = new THREE.MeshStandardMaterial({ vertexColors: true });
manMat.onBeforeCompile = s => {
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aRough;varying float vRo;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRo=aRough;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vRo;').replace('#include <roughnessmap_fragment>', 'float roughnessFactor=vRo;')
    .replace('#include <opaque_fragment>', 'outgoingLight+=diffuseColor.rgb*pow(1.-saturate(dot(normal,normalize(vViewPosition))),3.)*.55;\n#include <opaque_fragment>'); // soft rim light
};
const std = (color, roughness, metalness = 0, more) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...more });
const steel = std('#dfe6ec', 0.22, 0.75), gold = std('#f5c542', 0.32, 0.45), wood = std('#6b4226', 0.75), leather = std('#4a2b18', 0.5);
const skinMat = std(new THREE.Color(...MODELS.man.near.parts.find(p => p.name === 'skin').color), 0.62);
const white = std('#fdfaf0', 0.8), green = std('#2faa5a', 0.5), glow = std('#7dffb0', 0.3, 0, { emissive: '#2fd873', emissiveIntensity: 0.9 });
const goldBlade = std('#ffd34d', 0.2, 0.55, { emissive: '#8a5a00', emissiveIntensity: 0.35 }), bright = std('#ffd21f', 0.6, 0, { side: THREE.DoubleSide }), dark = std('#23202b', 0.45), sack = std('#c79a5b', 0.85);
const teamMat = { red: std('#c9302c', 0.8, 0, { side: THREE.DoubleSide }), blue: std('#2f68c8', 0.8, 0, { side: THREE.DoubleSide }) };
const discGeo = new THREE.RingGeometry(0.64, 0.76, 72).rotateX(-Math.PI / 2);
const HPW = 1.1, bar = c => new THREE.Mesh(new THREE.PlaneGeometry(HPW, 0.13), new THREE.MeshBasicMaterial({ color: c }));
const part = (parent, geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = true; parent.add(m); return m; };
const G = {
  palm: new THREE.SphereGeometry(0.044, 16, 12).scale(0.8, 1, 1.05), finger: new THREE.CapsuleGeometry(0.0125, 0.032, 4, 8), grip: new THREE.CylinderGeometry(0.017, 0.017, 0.2, 12).rotateX(Math.PI / 2),
  ball: new THREE.SphereGeometry(0.03, 16, 12), guard: new THREE.CapsuleGeometry(0.02, 0.17, 6, 12), plus: new THREE.BoxGeometry(1, 0.32, 0.2),
  blade: (() => { // tapered blade with a diamond cross-section
    const sh = new THREE.Shape([[0, -0.042], [0.68, -0.034], [0.84, 0], [0.68, 0.034], [0, 0.042]].map(p => new THREE.Vector2(...p)));
    const g = new THREE.ExtrudeGeometry(sh, { depth: 0.004, bevelEnabled: true, bevelThickness: 0.009, bevelSize: 0.012, bevelSegments: 1 }); return g.rotateY(-Math.PI / 2); })(),
};
const cross = (parent, mat, s, ...at) => { const c = new THREE.Group(); c.scale.setScalar(s); c.position.set(at[0], at[1], at[2]); c.rotation.set(at[3] || 0, at[4] || 0, 0); part(c, G.plus, mat); part(c, G.plus, mat, 0, 0, 0, 0, 0, Math.PI / 2); parent.add(c); return c; };
function fist(bone, s) { // closed hand around the grip
  const h = new THREE.Group(); h.position.set(s * 0.056, -0.232, 0.006); h.rotation.x = -0.5; bone.add(h);
  part(h, G.palm, skinMat);
  for (let i = 0; i < 4; i++) part(h, G.finger, skinMat, -s * 0.026, 0, 0.032 - i * 0.021, 0, 0, 0.15 * s);
  part(h, G.finger, skinMat, -s * 0.008, 0.03, 0.03, 0, 0, 1.2);
  return h;
}
function dress(B, cls, team, hand, lvl) {
  const blade = lvl >= 3 ? goldBlade : steel; // level 3 weapons turn gold
  if (cls === 'speedster') { // headband, scarf, lightning badge, ankle wings
    const band = part(B.head, new THREE.TorusGeometry(0.222, 0.02, 10, 56), teamMat[team], 0, 0.375, -0.032, Math.PI / 2 - 0.2); band.scale.set(1.03, 1.0, 1.5);
    const wrap = part(B.chest, new THREE.TorusGeometry(0.088, 0.034, 12, 36), bright, 0, 0.375, 0, Math.PI / 2 + 0.12); wrap.scale.set(1.05, 1, 1.1);
    B.cape = new THREE.Group(); B.cape.position.set(0.03, 0.37, -0.09); B.chest.add(B.cape);
    for (const [x, len, r] of [[0.045, 0.42, 0.12], [-0.045, 0.34, -0.12]]) part(B.cape, new THREE.BoxGeometry(0.075, len, 0.012).translate(0, -len / 2, 0), bright, x, 0, 0, 0.12, 0, r);
    const bolt = new THREE.Shape([[0.02, 0.09], [-0.055, -0.012], [-0.008, -0.012], [-0.026, -0.09], [0.055, 0.02], [0.008, 0.02], [0.045, 0.09]].map(p => new THREE.Vector2(...p)));
    part(B.chest, new THREE.ExtrudeGeometry(bolt, { depth: 0.012, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.004, bevelSegments: 1 }), bright, 0, 0.17, 0.128, -0.12);
    const wing = new THREE.Shape(); wing.moveTo(0, 0); wing.quadraticCurveTo(-0.04, 0.1, -0.17, 0.13); wing.quadraticCurveTo(-0.12, 0.09, -0.14, 0.07); wing.quadraticCurveTo(-0.09, 0.05, -0.1, 0.02); wing.quadraticCurveTo(-0.05, 0.02, 0, 0);
    const wg = new THREE.ExtrudeGeometry(wing, { depth: 0.01, bevelEnabled: true, bevelSize: 0.005, bevelThickness: 0.005, bevelSegments: 1 });
    for (const [b, s] of [[B.shinL, 1], [B.shinR, -1]]) part(b, wg, white, s * 0.05, -0.23, -0.03, 0, s > 0 ? -2.4 : -0.74, 0).scale.setScalar(1.15);
  }
  if (cls === 'banker') { // top hat, monocle, coin medal, money bag
    const hat = new THREE.Group(); hat.position.set(0, 0.335, -0.035); hat.rotation.x = -0.24; B.head.add(hat);
    part(hat, new THREE.CylinderGeometry(0.245, 0.226, 0.3, 48), dark, 0, 0.21, 0); part(hat, new THREE.CylinderGeometry(0.34, 0.34, 0.018, 56), dark, 0, 0.065, 0);
    part(hat, new THREE.TorusGeometry(0.34, 0.012, 8, 64), dark, 0, 0.065, 0, Math.PI / 2); part(hat, new THREE.CylinderGeometry(0.234, 0.231, 0.055, 48), gold, 0, 0.105, 0);
    part(B.head, new THREE.TorusGeometry(0.047, 0.007, 8, 32), gold, 0.079, 0.279, 0.208, 0, 0.32);
    part(B.chest, new THREE.TorusGeometry(0.1, 0.007, 8, 40), gold, 0, 0.265, 0.075, -0.75).scale.set(1, 1.15, 1);
    part(B.chest, new THREE.CylinderGeometry(0.045, 0.045, 0.014, 32), gold, 0, 0.17, 0.148, Math.PI / 2 - 0.1);
    const bag = new THREE.Group(); bag.position.set(0.2, -0.02, -0.1); B.hips.add(bag);
    part(bag, new THREE.SphereGeometry(0.085, 24, 18), sack, 0, -0.03, 0).scale.set(1, 1.1, 0.95); part(bag, new THREE.CylinderGeometry(0.05, 0.026, 0.05, 20), sack, 0, 0.085, 0);
    part(bag, new THREE.TorusGeometry(0.03, 0.009, 8, 24), gold, 0, 0.062, 0, Math.PI / 2); part(bag, new THREE.CylinderGeometry(0.036, 0.036, 0.012, 28), gold, 0.08, -0.03, -0.03, 0, 0.35, Math.PI / 2);
  }
  if (cls === 'medic') { // healing staff, white cap, satchel
    part(hand, new THREE.CylinderGeometry(0.016, 0.02, 1.15, 12), wood, -0.012, 0, 0.12, Math.PI / 2);
    part(hand, new THREE.TorusGeometry(0.075, 0.013, 10, 28, 4.4), gold, -0.012, 0, 0.77, Math.PI / 2, Math.PI / 2, 0.95);
    part(hand, new THREE.SphereGeometry(0.044 + lvl * 0.006, 20, 14), lvl >= 3 ? goldBlade : glow, -0.012, 0, 0.78);
    const cap = part(B.head, new THREE.SphereGeometry(0.247, 32, 16, 0, Math.PI * 2, 0, 1.25), white, 0, 0.335, -0.035, -0.32); cap.scale.set(1, 0.98, 1);
    part(cap, new THREE.TorusGeometry(0.236, 0.018, 10, 48), teamMat[team], 0, 0.077, 0, Math.PI / 2);
    cross(cap, green, 0.1, 0, 0.13, 0.215, -0.52);
    const strap = [[-0.13, 1.2, 0.075], [-0.05, 1.12, 0.137], [0.05, 1.01, 0.152], [0.14, 0.9, 0.135], [0.205, 0.83, 0.03], [0.14, 0.9, -0.14], [0.05, 1.01, -0.152], [-0.05, 1.12, -0.13], [-0.13, 1.2, -0.08], [-0.15, 1.232, 0]];
    part(B.chest, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(strap.map(p => new THREE.Vector3(p[0], p[1] - 0.88, p[2])), true), 80, 0.013, 8, true), leather);
    const bag = part(B.hips, new THREE.BoxGeometry(0.075, 0.15, 0.18), white, 0.232, -0.06, 0.0, 0, 0, 0.1);
    part(bag, new THREE.BoxGeometry(0.085, 0.05, 0.19), leather, 0, 0.055, 0); cross(bag, green, 0.075, 0.042, -0.02, 0, 0, Math.PI / 2);
  } else {
    const w = new THREE.Group(); w.position.x = -0.012; hand.add(w);
    part(w, G.grip, leather); part(w, G.ball, gold, 0, 0, -0.115); part(w, G.guard, gold, 0, 0, 0.1); part(w, G.blade, blade, 0.002, 0, 0.115);
  }
  if (cls === 'attacker') { // helmet with crest, shoulder plates, cape, shield
    const helm = part(B.head, new THREE.SphereGeometry(0.252, 36, 18, 0, Math.PI * 2, 0, 1.42), std('#cfd8e0', 0.25, 0.7, { side: THREE.DoubleSide }), 0, 0.33, -0.035, -0.36);
    part(helm, new THREE.TorusGeometry(0.25, 0.017, 10, 48), gold, 0, 0.038, 0, Math.PI / 2);
    const crest = new THREE.Shape(); crest.absarc(0, 0, 0.35, -0.15, 2.5); crest.absarc(0, 0, 0.235, 2.5, -0.15, true);
    part(helm, new THREE.ExtrudeGeometry(crest, { depth: 0.03, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, curveSegments: 24 }), teamMat[team], 0.015, 0, 0, 0, -Math.PI / 2, 0).rotation.set(0, -Math.PI / 2, 0);
    for (const [b, s] of [[B.armL, 1], [B.armR, -1]]) {
      const p = part(b, new THREE.SphereGeometry(0.105, 24, 12, 0, Math.PI * 2, 0, 1.45), steel, s * 0.02, -0.03, 0, 0, 0, -s * 0.55); part(p, new THREE.TorusGeometry(0.104, 0.009, 8, 32), gold, 0, 0.012, 0, Math.PI / 2);
    }
    const cape = new THREE.PlaneGeometry(0.4, 0.72, 10, 10), a = cape.attributes.position;
    for (let i = 0; i < a.count; i++) { const t = 0.5 - a.getY(i) / 0.72, x = a.getX(i) * (0.85 + t * 0.5); a.setXYZ(i, x, a.getY(i) - 0.36, -0.045 * t * 2 + Math.cos(x * 32) * 0.013 * t + x * x * 0.8); }
    cape.computeVertexNormals(); B.cape = part(B.chest, cape, teamMat[team], 0, 0.31, -0.125); B.cape.rotation.x = 0.12;
    const sh = new THREE.Group(); sh.position.set(0.105, -0.15, 0.02); sh.rotation.set(0, Math.PI / 2, 0); B.foreL.add(sh);
    part(sh, new THREE.SphereGeometry(0.42, 36, 10, 0, Math.PI * 2, 0, 0.52), teamMat[team], 0, 0, -0.36, Math.PI / 2);
    part(sh, new THREE.TorusGeometry(0.21, 0.018, 10, 48), gold); part(sh, new THREE.SphereGeometry(0.045, 20, 12), gold, 0, 0, 0.055);
  }
}
function makeMan(team, isYou, plain, cls = 'knight', lvl = 1) {
  const hat = cls === 'knight' || cls === 'speedster' ? '' : 'hat';
  const root = new THREE.Group(), body = new THREE.Group(), bones = [];
  BONES.forEach(([name, p, x, y, z]) => {
    const b = new THREE.Bone(); b.name = name;
    if (p < 0) { b.position.set(x, y, z); body.add(b); }
    else { const q = BONES[p]; b.position.set(x - q[2], y - q[3], z - q[4]); bones[p].add(b); }
    bones.push(b);
  });
  const mesh = new THREE.SkinnedMesh(manGeo['near' + hat][team], manMat);
  mesh.castShadow = true; mesh.frustumCulled = false;
  body.add(mesh); body.updateMatrixWorld(true); mesh.bind(new THREE.Skeleton(bones), new THREE.Matrix4());
  root.add(body); root.scale.setScalar(1.12);
  const B = Object.fromEntries(bones.map(b => [b.name, b]));
  const hand = fist(B.foreR, -1); fist(B.foreL, 1); dress(B, cls, team, hand, lvl);
  const o = { root, body, B, mesh, team, hat, walk: 0 };
  if (!plain) {
    o.disc = new THREE.Mesh(discGeo, new THREE.MeshBasicMaterial({ color: isYou ? '#f5c542' : RGB[team], transparent: true, opacity: 0.9, depthWrite: false }));
    o.disc.position.y = 0.06; root.add(o.disc);
    if (!isYou) {
      o.hp = new THREE.Group(); o.hp.position.y = 2.1; o.fill = bar(team === 'red' ? '#ff5a4d' : '#58a0ff'); o.fill.position.z = 0.01;
      const back = bar('#2a1a12'); back.scale.set(1.08, 1.5, 1); o.hp.add(back, o.fill); root.add(o.hp);
    }
    if (cls === 'medic') { const r = HEAL_RANGE / 1.12; o.aura = new THREE.Mesh(new THREE.RingGeometry(r - 0.12, r, 96).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#5dff9c', transparent: true, opacity: 0.55, depthWrite: false })); o.aura.position.y = 0.07; root.add(o.aura); }
  }
  return o;
}
function pose(m, speed, swing, air, dead, dt, t) {
  const B = m.B, run = clamp(speed / 7, 0, 1);
  m.walk += dt * (3 + speed * 1.45) * (speed > 0.2 ? 1 : 0);
  const s = Math.sin(m.walk), k = Math.min(1, dt * 16), to = (b, ax, v) => { b.rotation[ax] += (v - b.rotation[ax]) * k; };
  const idle = Math.sin(t * 2 + m.root.id) * 0.03;
  if (air) { to(B.legL, 'x', -0.7); to(B.legR, 'x', 0.35); to(B.shinL, 'x', 0.9); to(B.shinR, 'x', 0.7); }
  else {
    to(B.legL, 'x', -s * 0.85 * run); to(B.legR, 'x', s * 0.85 * run);
    to(B.shinL, 'x', Math.max(0, Math.cos(m.walk)) * 1.15 * run); to(B.shinR, 'x', Math.max(0, -Math.cos(m.walk)) * 1.15 * run);
  }
  to(B.armL, 'x', s * 0.8 * run + idle); to(B.foreL, 'x', -0.25 - 0.8 * run);
  if (swing > 0) {
    const p = 1 - swing / 0.4, a = p < 0.35 ? -2.7 * (p / 0.35) : -2.7 + 2.3 * smooth(0.35, 0.75, p);
    B.armR.rotation.x = a; B.foreR.rotation.x = -0.25; B.chest.rotation.y = p < 0.35 ? -0.35 * p / 0.35 : -0.35 + 0.8 * smooth(0.35, 0.75, p);
  } else { to(B.armR, 'x', -s * 0.45 * run - 0.25 - idle); to(B.foreR, 'x', -0.7); to(B.chest, 'y', s * 0.1 * run); }
  to(B.chest, 'x', run * 0.14 + idle * 0.5); to(B.head, 'x', -run * 0.1);
  B.hips.position.y = 0.8 + (air ? 0 : Math.abs(Math.cos(m.walk)) * 0.045 * run);
  if (B.cape) B.cape.rotation.x = 0.12 + run * 0.55 + Math.sin(t * 7) * 0.05 * run;
  m.body.rotation.x += ((dead ? -Math.PI / 2 : 0) - m.body.rotation.x) * Math.min(1, dt * 9);
  m.body.position.y = dead ? 0.15 : 0;
}

// ---------- maps and modes ----------
const setup = { mode: 'collect', map: 'meadow' }; // remembered in this browser, only for convenience
try { const o = JSON.parse(localStorage.getItem('castle-clash-setup')); if (MODES[o?.mode]) setup.mode = o.mode; if (MAPS[o?.map]) setup.map = o.map; } catch { /* use the defaults */ }
let world = null, worldId = '';
function showMap(id) {
  if (id === worldId) return;
  world?.userData.dispose(); worldId = id;
  world = makeWorld(id, MAPS[id], new Sim(null, null, 'knight', 1, { map: id }).trees, { hemi, sun, scene, wood, time: uTime });
}
showMap(setup.map);

// ---------- title scene: both castles side by side ----------
const menuSet = new THREE.Group(), menuMen = [];
let picked = 'knight', played = 'knight';
for (const [team, s] of [['red', -1], ['blue', 1]]) {
  const c = makeCastle(team); c.position.set(s * 11.5, CFG.slabH, -14); menuSet.add(c);
}
function dressMenu() { // the title-screen fighters wear the class you are looking at
  menuMen.splice(0).forEach(m => menuSet.remove(m.root));
  for (const [team, s] of [['red', -1], ['blue', 1]]) { const m = makeMan(team, false, true, picked, Math.max(1, Wallet.level(picked))); m.root.position.set(s * 3.2, 0, 7); m.root.rotation.y = -s * 0.35; m.root.scale.setScalar(2.1); menuSet.add(m.root); menuMen.push(m); }
}
dressMenu();
scene.add(menuSet); world.userData.field.visible = false;

// ---------- match ----------
let sim = null, mode = 'menu', view = null, team = 'red', yaw = 0, pitch = 0.3, shake = 0, lastLook = 0, clock = 0;
const sparks = [], ARC = 180;
const sparkGeo = new THREE.TetrahedronGeometry(0.13);
const dustMat = new THREE.MeshBasicMaterial({ color: '#ffe35a' });
function burst(x, y, z, color, n) {
  const mat = new THREE.MeshBasicMaterial({ color });
  for (let i = 0; i < n; i++) { const m = new THREE.Mesh(sparkGeo, mat); m.position.set(x, y, z); scene.add(m); sparks.push({ m, v: new THREE.Vector3((Math.random() - 0.5) * 8, 2 + Math.random() * 5, (Math.random() - 0.5) * 8), t: 0.7 }); }
}
function clearMatch() { if (view) scene.remove(view.g); view = null; sparks.splice(0).forEach(s => scene.remove(s.m)); }
function start(t, saved) {
  team = t; sim = new Sim(t, saved, played, Math.max(1, Wallet.level(played)), setup); begin(saved);
}
function addMan(f) {
  const you = f === sim.player, m = makeMan(f.team, you, false, f.cls, f.lvl); m.key = manKey(f); if (online && f.owner && !you) m.root.add(nameTag(f.name)); return m;
}
const manKey = f => [f.cls, f.lvl, f === sim.player, f.owner ? f.name : ''].join();
function nameTag(text) {
  const c = document.createElement('canvas'); c.width = 384; c.height = 72; const g = c.getContext('2d');
  g.font = '800 46px "Alegreya Sans",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 9; g.lineJoin = 'round'; g.strokeStyle = '#2a1a12'; g.strokeText(text, 192, 38, 370); g.fillStyle = '#fff'; g.fillText(text, 192, 38, 370);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthWrite: false })); s.scale.set(2, 0.375, 1); s.position.y = 2.42; return s;
}
function begin(saved) {
  clearMatch(); showMap(sim.map);
  const g = new THREE.Group(); view = { g, men: [], castles: [] };
  if (saved) for (const f of sim.fighters) { f.cls ??= 'knight'; f.lvl ??= 1; f.healed ??= 0; f.swc ??= 0; f.sp ??= 0; }
  for (const f of sim.fighters) { const m = addMan(f); g.add(m.root); view.men.push(m); }
  for (const c of sim.castles) {
    const m = makeCastle(c.team); m.position.x = c.x; m.position.z = c.z; m.rotation.y = c.team === 'red' ? Math.PI / 2 : -Math.PI / 2; g.add(m);
    if (c.goal === false) { view.castles.push({ m }); continue; }
    const flat = (r0, r1, color, op, y) => { const r = new THREE.Mesh(new THREE.RingGeometry(r0, r1, ARC, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: op, depthWrite: false })); r.position.set(c.x, y, c.z); g.add(r); return r; };
    const zone = flat(0.1, CFG.ring - 0.6, c.team ? RGB[c.team] : '#f5c542', 0.2, 0.03), edge = flat(CFG.ring - 0.6, CFG.ring, '#fff6df', 0.9, 0.04), arc = flat(CFG.ring - 0.75, CFG.ring + 0.15, RGB[c.team === 'red' ? 'blue' : 'red'], 1, 0.05);
    view.castles.push({ m, zone, edge, arc });
  }
  scene.add(g); menuSet.visible = false; world.userData.field.visible = true; mode = 'play';
  yaw = sim.player.yaw; pitch = 0.3; lastLook = -9; fresh = true;
  if (sim.mode !== 'collect') $('score').innerHTML = [team, team === 'red' ? 'blue' : 'red'].map((t, i) => `<div class="team pts" style="background:${RGB[t]}">${i ? 'Them' : 'You'}<b id="pt-${t}">0</b></div>`).join('');
  else $('score').innerHTML = [team === 'red' ? 'blue' : 'red', team].map((t, i) => `<div class="team" style="background:${RGB[t]}">${i ? 'Protect' : 'Collect'}<div>${sim.castles.filter(c => c.team === t).map(c => { const n = sim.castles.indexOf(c); return `<svg viewBox="0 0 32 32"><defs><clipPath id="k${n}"><path d="M3 29V9h4v3h3V9h3l3-6 3 6h3v3h3V9h4v20z"/></clipPath></defs><g clip-path="url(#k${n})"><path fill="${t === 'red' ? '#7d1420' : '#152f7a'}" d="M0 0h32v32H0z"/><path id="f${n}" fill="#f5c542" d="M0 0h32v32H0z"/></g></svg>`; }).join('')}</div></div>`).join('');
  for (const id of ['menu', 'pause', 'end', 'online']) $(id).hidden = true;
  $('hud').hidden = false; held.clear(); stick.x = stick.z = 0; wantHit = wantJump = false;
  $('keys').style.opacity = 1;
  if (!saved) note(sim.mode === 'king' ? 'Hold the golden castle!' : sim.mode === 'battle' ? `First to ${MODES.battle.goal} wins!` : `Collect the ${team === 'red' ? 'blue' : 'red'} castles`);
}
let noteT = 0;
function note(s) { $('note').textContent = s; $('note').classList.add('on'); noteT = 2.4; }
function pause(on) {
  if (online && mode === 'play') { // other people are playing, so the match carries on
    $('pInfo').textContent = MODES[sim.mode].how + ' The match keeps going while this is open.'; $('pause').hidden = !on; if (on) document.exitPointerLock?.(); return;
  }
  if (on && mode === 'play') {
    mode = 'pause'; document.exitPointerLock?.();
    $('pInfo').textContent = MODES[sim.mode].how + (sim.mode === 'collect' ? ` It takes you ${stats(sim.player.cls, sim.player.lvl).collect} seconds.` : '') + (sim.mode !== 'collect' ? '' : ' If a rival is in the circle too, it stops until you beat them.');
    $('pause').hidden = false;
  } else if (!on && mode === 'pause') { mode = 'play'; $('pause').hidden = true; }
}
function toMenu() { if (online) { online = false; net.leave(); } clearMatch(); sim = null; mode = 'menu'; menuSet.visible = true; showMap(setup.map); world.userData.field.visible = false; shop(); $('hud').hidden = $('pause').hidden = $('end').hidden = true; $('menu').hidden = false; }
function finish(pay) {
  mode = 'end'; document.exitPointerLock?.();
  const won = sim.winner === team, me = sim.player, s = Math.round(sim.time);
  $('eT').textContent = won ? 'You won!' : `${sim.winner === 'red' ? 'Red' : 'Blue'} wins`; $('eT').style.color = RGB[sim.winner];
  $('eP').textContent = sim.mode === 'king' ? `${won ? 'Your team' : 'The other team'} held the golden castle to ${MODES.king.goal} points.` : sim.mode === 'battle' ? `${won ? 'Your team' : 'The other team'} beat ${MODES.battle.goal} rivals first.`
    : won ? 'Your team collected all three castles.' : 'They collected all three of your castles.';
  const n = sim.castles.filter(c => c.team !== team && c.collected).length;
  $('eS').innerHTML = `${sim.mode === 'collect' ? `<span><b>${n}</b>castles collected</span>` : `<span><b>${Math.floor(sim.score[team])}</b>team score</span>`}<span><b>${me.kills}</b>knights you beat</span><span><b>${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}</b>match time</span>`;
  if (won && pay) Wallet.earn(stats(me.cls, me.lvl).coins);
  $('eC').textContent = `You earned ${stats(me.cls, me.lvl).coins} coins`;
  $('eC').hidden = !won; if (me.healed >= 1) $('eP').textContent += ` You healed ${Math.round(me.healed)} health.`;
  $('bAgain').textContent = online ? 'Back to the waiting room' : 'Play again'; $('bSwap').textContent = online ? 'Leave online game' : 'Change team or class';
  $('pause').hidden = true; $('bAgain').className = 'go ' + team; $('end').hidden = false; tune(won ? [523, 659, 784, 1047] : [392, 349, 311, 262], 0.16);
}

// ---------- online ----------
let net = null, online = false, netState = 'wait';
const el = (tag, text, cls) => { const e = document.createElement(tag); if (text) e.textContent = text; if (cls) e.className = cls; return e; };
let nick = ''; try { nick = localStorage.getItem('castle-clash-name') || ''; } catch { /* ask again */ }
nick = cleanName(nick || ['Brave', 'Swift', 'Lucky', 'Mighty'][Math.floor(Math.random() * 4)] + ' ' + ['Fox', 'Bear', 'Owl', 'Wolf'][Math.floor(Math.random() * 4)]);
$('oName').value = nick;
$('oName').onchange = () => { nick = $('oName').value = cleanName($('oName').value); try { localStorage.setItem('castle-clash-name', nick); } catch { /* not remembered */ } };
$('oCode').oninput = () => { $('oCode').value = cleanCode($('oCode').value); };
(async () => {
  let room = null; try { room = window.claude?.use ? await window.claude.use('room') : null; } catch { /* stays null */ }
  if (!room) { netState = 'none'; showOnline(true); return; }
  net = new Net(room, {
    begin(s) { online = true; sim = s; team = s.player.team; begin(); },
    changed() { if (online && !net.on) { toMenu(); $('oMsg').textContent = 'You lost the connection to that game.'; $('online').hidden = false; $('menu').hidden = true; } showOnline(true); },
  });
  netState = 'ready'; room.onPeers(() => showOnline(true), () => { netState = 'none'; showOnline(true); });
  setInterval(() => { if (!(document.hidden && online)) net.poll(); }, 250); // tab in the background: go quiet so someone else runs the match
  showOnline(true);
})();
function showOnline(quiet) { // quiet: only refresh it if it is already open
  if (quiet && $('online').hidden) return;
  $('menu').hidden = true; $('online').hidden = false;
  const inRoom = !!net?.on; $('oLobby').hidden = inRoom; $('oRoom').hidden = !inRoom; $('oTitle').textContent = inRoom ? 'Waiting room' : 'Play online';
  $('oNew').disabled = $('oJoin').disabled = netState !== 'ready';
  if (!inRoom) {
    $('oGames').replaceChildren(...(net ? net.games() : []).slice(0, 5).map(g => { const b = el('button', `Join ${g.name}: ${MODES[g.mode].name}, ${MAPS[g.map].name} (${g.count} of 8)`, 'row'); b.onclick = () => goOnline(g.code); return b; }));
    if (netState === 'wait') $('oMsg').textContent = 'Connecting…';
    else if (netState === 'none') $('oMsg').textContent = 'Online play needs the game open on claude.ai while signed in, by someone it has been shared with.';
    else if ($('oMsg').textContent === 'Connecting…') $('oMsg').textContent = '';
    return;
  }
  const P = net.players(), found = net.host || net.hostInfo;
  $('oShow').textContent = net.code;
  for (const t of ['red', 'blue']) $('o-' + t).replaceChildren(...P.filter(p => p.team === t).map(p => el('span', `${p.name}${p.peer === net.me ? ' (you)' : ''}, ${CLASSES[p.cls].name} ${p.lvl}`)));
  $('oSetup').hidden = !net.host; if (net.setup) { $('oMode').value = net.setup.mode; $('oMap').value = net.setup.map; }
  $('oStart').hidden = !net.host; $('oStart').textContent = P.length > 1 ? `Start with ${P.length} players` : 'Start (computer players fill in)';
  const boss = !net.host && net.hostInfo && P.find(p => p.peer === net.hostInfo.peer);
  $('oMsg').textContent = !found ? `Nobody is in game ${net.code} yet. Check the code, or wait for your friend.` : net.host ? '' : net.phase === 'play' ? 'A match is on. You will join as soon as there is a free place.' : `${MODES[net.setup.mode].name} on ${MAPS[net.setup.map].name}. Waiting for ${boss ? boss.name : 'the host'} to start.`;
}
async function goOnline(code, make) {
  audio(); $('oName').onchange(); $('oMsg').textContent = 'Connecting…'; $('oNew').disabled = $('oJoin').disabled = true;
  try { await net.open(code, { name: nick, cls: played, lvl: Math.max(1, Wallet.level(played)), team: net.team || 'red' }, make ? setup : null); }
  catch { await net.leave(); showOnline(); $('oMsg').textContent = 'That did not connect. Please try again.'; return; }
  if (!make) { // join the smaller team
    setTimeout(() => { if (!net.on || net.sim) return; const o = net.players().filter(p => p.peer !== net.me), r = o.filter(p => p.team === 'red').length; if (r * 2 > o.length) net.setWho({ team: 'blue' }); }, 900);
  }
  showOnline();
}
for (const [id, key, list] of [['oMode', 'mode', MODES], ['oMap', 'map', MAPS]]) { for (const k in list) $(id).add(new Option(list[k].name, k)); $(id).onchange = () => net.setSetup({ [key]: $(id).value }); }
$('bOnline').onclick = () => { audio(); $('oMsg').textContent = ''; showOnline(); };
$('oNew').onclick = () => goOnline('', true);
$('oForm').onsubmit = e => { e.preventDefault(); if ($('oCode').value.length === 4) goOnline($('oCode').value); else $('oMsg').textContent = 'The code is 4 letters.'; };
$('oSwap').onclick = () => net.setWho({ team: net.who.team === 'red' ? 'blue' : 'red' });
$('oStart').onclick = () => { audio(); net.start(); };
$('oBack').onclick = async () => { if (net?.on) { await net.leave(); online = false; $('oMsg').textContent = ''; showOnline(); } else { $('online').hidden = true; $('menu').hidden = false; shop(); } };

// ---------- sound ----------
let ac = null, muted = false;
const audio = () => { try { ac ??= new AudioContext(); ac.resume(); } catch { /* no sound */ } };
function beep(f, d, type = 'triangle', v = 0.12, to = f, at = 0) {
  if (!ac || muted) return; const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + at;
  o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + d);
  g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + d); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d);
}
const tune = (n, gap) => n.forEach((f, i) => beep(f, 0.35, 'triangle', 0.14, f, i * gap));

function handle(e) {
  const me = sim.player, near = f => Math.hypot(f.x - me.x, f.z - me.z) < 18;
  if (e.t === 'swing' && near(e.f)) beep(520, 0.12, 'sawtooth', e.f === me ? 0.04 : 0.015, 160);
  if (e.t === 'jump') beep(260, 0.15, 'triangle', 0.06, 480);
  if (e.t === 'hit') { burst(e.o.x, 1.3 + e.o.y, e.o.z, '#fff1b8', 5); if (near(e.o)) beep(190, 0.14, 'square', 0.07, 70); if (e.o === me) { shake = 0.25; $('hurt').style.opacity = 0.75; } }
  if (e.t === 'defeat') {
    burst(e.o.x, 1, e.o.z, RGB[e.o.team], 16);
    if (e.f === me) { note(`You beat ${e.o.name}!`); tune([660, 880], 0.08); }
    if (e.o === me) { note(`${e.f.name} beat you. Back in ${CFG.respawn}…`); beep(300, 0.6, 'sawtooth', 0.08, 60); }
  }
  if (e.t === 'spawn' && e.f === me) { yaw = me.yaw; fresh = true; }
  if (e.t === 'alarm' && e.c.team === team) { note('Your castle is under attack!'); tune([440, 330, 440, 330], 0.13); }
  if (e.t === 'collected') { burst(e.c.x, 10, e.c.z, '#f5c542', 40); note(e.c.team === team ? 'They collected one of your castles' : 'Castle collected!'); tune(e.c.team === team ? [330, 262] : [523, 659, 784], 0.12); }
  if (e.t === 'taken') { burst(0, 14, 0, RGB[e.c.holder], 24); note(e.c.holder === team ? 'Your team holds the castle!' : 'They took the castle!'); tune(e.c.holder === team ? [440, 660] : [330, 262], 0.1); }
  if (e.t === 'win') { view.endIn = 1.6; }
}

// ---------- controls ----------
const held = new Set(), stick = { x: 0, z: 0, id: null, ox: 0, oy: 0 }, look = { id: null, x: 0, y: 0 };
let wantHit = false, wantJump = false, hitHeld = false, fresh = true;
const MOVE = { KeyW: [0, 1], ArrowUp: [0, 1], KeyS: [0, -1], ArrowDown: [0, -1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] };
addEventListener('keydown', e => {
  if (e.code === 'Escape' || e.code === 'KeyP') { if (!e.repeat) pause(mode === 'play'); return; }
  if (mode !== 'play') return;
  held.add(e.code); if (!e.repeat && e.code === 'Space') wantJump = true; if (e.code === 'KeyF' || e.code === 'KeyJ') wantHit = true;
  if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
});
addEventListener('keyup', e => held.delete(e.code));
addEventListener('blur', () => { held.clear(); hitHeld = false; if (!online) pause(true); });
document.addEventListener('visibilitychange', () => { if (document.hidden && !online) pause(true); });
const turnBy = (dx, dy, k) => { yaw -= dx * k; pitch = clamp(pitch + dy * k * 0.7, 0.05, 1.05); lastLook = clock; };
const cv = $('c'), knob = $('stick').firstElementChild;
cv.addEventListener('contextmenu', e => e.preventDefault());
cv.addEventListener('pointerdown', e => {
  if (mode !== 'play') return;
  if (e.pointerType === 'mouse') {
    wantHit = true; hitHeld = true;
    if (document.pointerLockElement !== cv) { try { cv.requestPointerLock?.()?.catch?.(() => {}); } catch { /* drag to look instead */ } }
    look.id = e.pointerId; look.x = e.clientX; look.y = e.clientY; return;
  }
  if (!document.body.classList.contains('touch')) { document.body.classList.add('touch'); resize(); }
  cv.setPointerCapture(e.pointerId);
  if (e.clientX < innerWidth * 0.45 && stick.id === null) {
    stick.id = e.pointerId; stick.ox = e.clientX; stick.oy = e.clientY;
    Object.assign($('stick').style, { left: e.clientX - 60 + 'px', top: e.clientY - 60 + 'px', bottom: 'auto' });
  } else if (look.id === null) { look.id = e.pointerId; look.x = e.clientX; look.y = e.clientY; }
});
addEventListener('pointermove', e => {
  if (mode !== 'play') return;
  if (document.pointerLockElement === cv) { turnBy(e.movementX, e.movementY, 0.0026); return; }
  if (e.pointerId === stick.id) {
    const dx = e.clientX - stick.ox, dy = e.clientY - stick.oy, d = Math.hypot(dx, dy), k = d > 46 ? 46 / d : 1;
    stick.x = dx * k / 46; stick.z = -dy * k / 46; knob.style.transform = `translate(${dx * k}px,${dy * k}px)`;
  } else if (e.pointerId === look.id) { turnBy(e.clientX - look.x, e.clientY - look.y, 0.006); look.x = e.clientX; look.y = e.clientY; }
});
const up = e => {
  if (e.pointerType === 'mouse') hitHeld = false;
  if (e.pointerId === stick.id) { stick.id = null; stick.x = stick.z = 0; knob.style.transform = ''; $('stick').removeAttribute('style'); }
  if (e.pointerId === look.id) look.id = null;
};
addEventListener('pointerup', up); addEventListener('pointercancel', up);
$('hit').addEventListener('pointerdown', () => { wantHit = true; hitHeld = true; });
for (const n of ['pointerup', 'pointercancel', 'pointerleave']) $('hit').addEventListener(n, () => { hitHeld = false; });
$('jump').addEventListener('pointerdown', () => { wantJump = true; });
// class picker, levels and coin purse
const effect = (id, lvl) => {
  const s = stats(id, lvl);
  return { knight: `${s.collect} second castles${lvl > 1 ? `, ${s.speed} times speed` : ''}`, medic: `Full heal in ${Math.round(100 / s.heal)} seconds`, attacker: `${s.collect} second castles`,
    speedster: `${s.speed} times speed`, banker: `${s.coins} coins a win` }[id];
};
function shop() {
  $('coins').textContent = Wallet.ready ? `${Wallet.coins} coins` : 'Loading coins…';
  for (const id in CLASSES) {
    const b = $('k-' + id), n = Wallet.level(id);
    b.setAttribute('aria-pressed', id === picked); b.querySelector('i').textContent = n ? `Level ${n}` : `${CLASSES[id].levels[0].price} coins`;
  }
  const c = CLASSES[picked], n = Wallet.level(picked); if (n) played = picked;
  $('about').textContent = `${c.name}: ${c.about.toLowerCase()}`;
  c.levels.forEach((l, i) => { const e = $('lv').children[i]; e.className = i < n ? 'have' : i === n ? 'next' : ''; e.children[0].textContent = `Level ${i + 1}`; e.children[1].textContent = effect(picked, i + 1); e.children[2].textContent = i < n ? 'Yours' : `Costs ${l.price}`; });
  const next = c.levels[n], short = next ? next.price - Wallet.coins : 0, can = next && Wallet.ready && short <= 0;
  $('buy').hidden = !can; if (can) $('buy').textContent = n ? `Upgrade ${c.name} to level ${n + 1} for ${next.price} coins` : `Buy ${c.name} for ${next.price} coins`;
  $('msg').hidden = can; $('msg').textContent = Wallet.problem || (!next ? `${c.name} is at the top level!` : !Wallet.ready ? 'Loading your coins…' : `${short} more coins for ${n ? 'level ' + (n + 1) : 'the ' + c.name}. ${n ? 'A win pays' : `Playing as ${CLASSES[played].name} for now. A win pays`} ${stats(played, Wallet.level(played)).coins}.`);
}
for (const id in CLASSES) $('k-' + id).onclick = () => { if (picked !== id) { picked = id; dressMenu(); } shop(); };
$('buy').onclick = () => { audio(); const next = CLASSES[picked].levels[Wallet.level(picked)]; if (next && Wallet.buy(picked, next.price)) { tune([523, 659, 784, 1047], 0.09); dressMenu(); } shop(); };
Wallet.onchange = shop; shop();
// mode and map pickers
for (const [id, key, list] of [['selMode', 'mode', MODES], ['selMap', 'map', MAPS]]) {
  for (const k in list) $(id).add(new Option(list[k].name, k));
  $(id).onchange = () => { setup[key] = $(id).value; try { localStorage.setItem('castle-clash-setup', JSON.stringify(setup)); } catch { /* not remembered */ } showSetup(); };
}
function showSetup() {
  $('selMode').value = setup.mode; $('selMap').value = setup.map; $('how').textContent = MODES[setup.mode].how;
  for (const [id, foe] of [['pRed', 'blue'], ['pBlue', 'red']]) $(id).lastElementChild.textContent = setup.mode === 'king' ? 'Hold the golden castle' : setup.mode === 'battle' ? `Beat the ${foe} knights` : `Collect the ${foe} castles`;
  if (mode === 'menu') { showMap(setup.map); world.userData.field.visible = false; }
}
showSetup();
$('pRed').onclick = () => { audio(); start('red'); }; $('pBlue').onclick = () => { audio(); start('blue'); };
$('bPause').onclick = () => pause(true); $('bResume').onclick = () => { audio(); pause(false); }; $('bQuit').onclick = toMenu; $('bSwap').onclick = toMenu;
$('bAgain').onclick = () => { if (!online) { start(team); return; } net.toWaiting(); clearMatch(); sim = null; mode = 'menu'; menuSet.visible = true; showMap(setup.map); world.userData.field.visible = false; $('hud').hidden = $('end').hidden = true; showOnline(); };
$('bSound').onclick = () => { muted = !muted; $('wave').style.display = muted ? 'none' : ''; $('bSound').blur(); };

function readInput() {
  if (!$('pause').hidden) { Object.assign(sim.player.in, { x: 0, z: 0, attack: false, jump: false }); return 0; }
  let x = stick.x, z = stick.z;
  for (const k of held) if (MOVE[k]) { x += MOVE[k][0]; z += MOVE[k][1]; }
  const i = sim.player.in, s = Math.sin(yaw), c = Math.cos(yaw);
  i.x = s * z - c * x; i.z = c * z + s * x; i.attack = wantHit || hitHeld; i.jump = wantJump;
  return x;
}

// ---------- each frame ----------
const mapG = $('map').getContext('2d');
function drawMap() {
  const g = mapG, X = x => 222 + x * 2.9, Z = z => 150 + z * 2.9;
  g.fillStyle = world.userData.mini; g.fillRect(0, 0, 444, 300);
  for (const z of MAPS[sim.map].zones) { g.fillStyle = z.kind === 'ice' ? '#d9f3ff' : '#96672f'; g.beginPath(); g.arc(X(z.x), Z(z.z), z.r * 2.9, 0, 7); g.fill(); }
  for (const c of sim.castles) {
    const own = c.collected ? (c.team === 'red' ? 'blue' : 'red') : c.team || c.holder, hot = c.state === 'collecting' && Math.sin(clock * 10) > 0;
    if (c.goal !== false) { g.fillStyle = hot ? '#f5c542' : '#ffffff55'; g.beginPath(); g.arc(X(c.x), Z(c.z), 43, 0, 7); g.fill(); }
    g.fillStyle = RGB[own] || '#f5c542'; g.fillRect(X(c.x) - 21, Z(c.z) - 21, 42, 42);
  }
  for (const f of sim.fighters) if (f.dead <= 0 && f.bot) { g.fillStyle = f.team === 'red' ? '#ffb3a8' : '#bcd9ff'; g.strokeStyle = '#2a1a12'; g.lineWidth = 3; g.beginPath(); g.arc(X(f.x), Z(f.z), 8, 0, 7); g.fill(); g.stroke(); }
  const p = sim.player; g.save(); g.translate(X(p.x), Z(p.z)); g.rotate(-yaw); g.fillStyle = '#f5c542'; g.strokeStyle = '#2a1a12'; g.lineWidth = 4;
  g.beginPath(); g.moveTo(0, 18); g.lineTo(13, -13); g.lineTo(0, -6); g.lineTo(-13, -13); g.closePath(); g.fill(); g.stroke(); g.restore();
}
let hudT = 0;
function hud(dt) {
  const me = sim.player;
  noteT -= dt; if (noteT <= 0) $('note').classList.remove('on');
  $('hurt').style.opacity = Math.max(0, $('hurt').style.opacity - dt * 2);
  if (sim.time > 12) $('keys').style.opacity = 0;
  if ((hudT -= dt) > 0) return; hudT = 0.08;
  $('life').firstElementChild.style.transform = `scaleX(${me.hp / 100})`;
  $('life').lastElementChild.textContent = me.dead > 0 ? `Back in ${Math.ceil(me.dead)}` : `Health ${Math.ceil(me.hp)}`;
  $('heal').hidden = me.cls !== 'medic' || me.dead > 0; $('heal').textContent = me.healing ? `Healing ${me.healing} teammate${me.healing > 1 ? 's' : ''}` : 'Stay near teammates to heal them';
  if (sim.mode !== 'collect') for (const t in RGB) $('pt-' + t).textContent = `${Math.floor(sim.score[t])} / ${MODES[sim.mode].goal}`;
  else sim.castles.forEach((c, i) => $('f' + i).setAttribute('transform', `translate(0 ${(1 - c.progress) * 32})`));
  const c = me.dead > 0 ? null : sim.castles.find(c => !c.collected && c.goal !== false && sim.inRing(me, c)); $('cap').hidden = !c;
  if (c && !c.team) {
    $('capT').textContent = c.state === 'blocked' ? 'Even teams: beat a rival to score' : c.holder === team ? 'Holding the castle: scoring points' : 'They have more fighters here!';
    $('capB').style.background = RGB[team]; $('capB').style.transform = `scaleX(${sim.score[team] / MODES.king.goal})`;
  } else if (c) {
    const left = Math.ceil((1 - c.progress) * (c.time || stats(me.cls, me.lvl).collect)), mine = c.team === team;
    $('capT').textContent = mine ? (c.attackers ? 'Beat the rival in your circle!' : c.progress > 0 ? 'Your castle is recovering' : 'Your castle is safe')
      : c.state === 'blocked' ? 'Blocked! Beat the defender in the circle' : `Collecting castle: ${left} seconds left`;
    $('capB').style.background = RGB[c.team === 'red' ? 'blue' : 'red']; $('capB').style.transform = `scaleX(${c.progress})`;
  }
  drawMap();
}
const camP = new THREE.Vector3(), aim = new THREE.Vector3();
function follow(dt) {
  const p = sim.player, cp = Math.cos(pitch), wantD = innerWidth < innerHeight ? 7.6 : 6.6;
  const ty = p.y + 1.75, dx = -Math.sin(yaw) * cp, dy = Math.sin(pitch), dz = -Math.cos(yaw) * cp;
  let d = 1.2; // pull the camera in when a castle is behind the player
  for (; d < wantD; d += 0.3) if (sim.castles.some(c => Math.max(Math.abs(p.x + dx * d - c.x), Math.abs(p.z + dz * d - c.z)) < CFG.castleHalf + 0.35)) break;
  camP.set(p.x + dx * d, Math.max(0.5, ty + dy * d), p.z + dz * d);
  if (fresh) { camera.position.copy(camP); fresh = false; } else camera.position.lerp(camP, 1 - Math.exp(-dt * 16));
  shake = Math.max(0, shake - dt);
  camera.position.x += (Math.random() - 0.5) * shake * 0.5; camera.position.y += (Math.random() - 0.5) * shake * 0.5;
  camera.lookAt(aim.set(p.x, ty, p.z));
  sun.target.position.set(p.x, 0, p.z); sun.position.set(p.x + 40, 58, p.z + 48);
}
function draw(dt) {
  sim.fighters.forEach((f, i) => {
    if (view.men[i].key !== manKey(f)) { view.g.remove(view.men[i].root); view.g.add((view.men[i] = addMan(f)).root); } // someone joined, left or changed class
    const m = view.men[i], r = m.root; r.position.set(f.x, f.y, f.z); r.rotation.y = f.yaw;
    pose(m, f.dead > 0 ? 0 : f.speed, f.swing, f.y > sim.ground(f.x, f.z) + 0.05, f.dead > 0, dt, clock);
    r.visible = f.dead <= 0 || f.dead > CFG.respawn - 2.2; m.disc.visible = f.dead <= 0;
    m.mesh.geometry = manGeo[(camera.position.distanceToSquared(r.position) < 200 ? 'near' : 'far') + m.hat][m.team];
    if (m.aura) { m.aura.visible = f.dead <= 0; m.aura.material.opacity = f.healing ? 0.65 + Math.sin(clock * 6) * 0.25 : 0.3; }
    if (m.hp) { m.hp.visible = f.dead <= 0; m.hp.quaternion.copy(r.quaternion).invert().multiply(camera.quaternion); m.fill.scale.x = Math.max(0.01, f.hp / 100); m.fill.position.x = -(1 - f.hp / 100) * HPW / 2; }
  });
  const me = sim.player; // yellow sparks behind a Speedster
  if (me.cls === 'speedster' && me.dead <= 0 && me.speed > 11 && (view.dust = (view.dust || 0) + dt) > 0.05) { view.dust = 0; const m = new THREE.Mesh(sparkGeo, dustMat); m.position.set(me.x - Math.sin(me.yaw) * 0.4, me.y + 0.15, me.z - Math.cos(me.yaw) * 0.4); scene.add(m); sparks.push({ m, v: new THREE.Vector3((Math.random() - 0.5) * 2, 1.5 + Math.random() * 2, (Math.random() - 0.5) * 2), t: 0.4 }); }
  sim.castles.forEach((c, i) => {
    const v = view.castles[i]; if (!v.zone) return;
    v.m.userData.set(c.progress, c.holder); if (!c.team && c.holder) { v.arc.material.color.set(RGB[c.holder]); v.zone.material.color.set(RGB[c.holder]); }
    v.arc.geometry.setDrawRange(0, Math.round(c.progress * ARC) * 6); v.arc.visible = !c.collected;
    v.zone.visible = v.edge.visible = !c.collected;
    v.zone.material.opacity = c.state === 'collecting' ? 0.28 + Math.sin(clock * 5) * 0.1 : 0.2;
    v.edge.material.color.set(c.state === 'blocked' ? '#f5c542' : '#fff6df');
  });
  for (let i = sparks.length; i--;) { const s = sparks[i]; s.t -= dt; s.v.y -= 14 * dt; s.m.position.addScaledVector(s.v, dt); s.m.rotation.x += dt * 9; s.m.scale.setScalar(Math.max(0.01, s.t * 1.6)); if (s.t <= 0) { scene.remove(s.m); sparks.splice(i, 1); } }
}
const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000); last = now; clock += dt; uTime.value = clock;
  if (mode === 'menu') {
    const a = still ? 0 : Math.sin(clock * 0.35) * 0.1, tall = innerWidth < innerHeight, D = tall ? 46 : 25;
    camera.position.set(Math.sin(a) * D, tall ? 9 : 5, Math.cos(a) * D); camera.lookAt(0, tall ? -6 : 5, -4);
    sun.target.position.set(0, 0, -6); sun.position.set(40, 58, 42);
    menuMen.forEach((m, i) => { const s = i ? 1 : -1, half = Math.tan(camera.fov * Math.PI / 360) * 18 * camera.aspect; m.root.position.set(tall ? s * 3.2 : s * half * 0.83, 0, tall ? 25 : 7); m.root.rotation.y = -s * (tall ? 0.35 : 0.75); });
    for (const m of menuMen) pose(m, 0, 0, false, false, dt, clock);
  } else if (mode !== 'pause') {
    const side = readInput();
    if (mode === 'play') {
      if (clock - lastLook > 1.2 && Math.abs(side) > 0.15 && sim.player.dead <= 0) yaw -= side * dt * 1.3; // camera drifts with you if you aren't steering it
      for (let n = Math.max(1, Math.round(dt * 60)), i = 0; i < n; i++) { if (online) net.step(dt / n); else sim.step(dt / n); if (i === 0) { sim.player.in.jump = false; } }
      wantHit = wantJump = false;
    }
    for (const e of sim.events.splice(0)) handle(e);
    follow(dt); draw(dt); hud(dt);
    if (view.endIn > 0 && (view.endIn -= dt) <= 0) finish(true);
  }
  if (globalThis.__game.cam) { const c = globalThis.__game.cam; camera.position.set(c[0], c[1], c[2]); camera.lookAt(c[3], c[4], c[5]); }
  renderer.render(scene, camera);
}
{ // soft sky reflections for metal, hair and eyes
  const sky = new THREE.Scene(), pm = new THREE.PMREMGenerator(renderer);
  sky.add(new THREE.Mesh(new THREE.SphereGeometry(50, 24, 12), new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'varying vec3 p;void main(){vec3 c=p.y<0.?mix(vec3(.5,.55,.35),vec3(.16,.28,.1),-p.y):mix(vec3(1.,.96,.85),vec3(.3,.55,.85),smoothstep(0.,.7,p.y));c+=vec3(5.,4.4,3.2)*smoothstep(.93,.98,dot(p,normalize(vec3(.5,.7,.6))));gl_FragColor=vec4(c,1.);}' })));
  scene.environment = pm.fromScene(sky, 0.02).texture; scene.environmentIntensity = 0.45; pm.dispose();
}
resize();
// If the page is updated mid-match, carry on from the same spot (paused).
function boot(d) { if (d?.sim) { played = d.sim.fighters?.find(f => !f.bot)?.cls || 'knight'; start(d.team, d.sim); if (sim.winner) finish(!d.paid); else pause(true); } requestAnimationFrame(frame); }
const hot = window.claude?.hot;
hot?.snapshot?.(() => (sim && !online ? { team, paid: mode === 'end', sim: JSON.parse(JSON.stringify(sim.save())) } : {}));
if (hot?.ready) hot.ready(boot); else boot(hot?.data);
globalThis.__game = { get net() { return net; }, get sim() { return sim; }, get mode() { return mode; }, look: (y, p) => { yaw = y; pitch = p; lastLook = clock; } };
