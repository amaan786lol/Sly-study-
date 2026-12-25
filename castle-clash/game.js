// Drawing, controls and sound. The rules live in sim.js.
import * as THREE from 'three';
const { Sim, CFG, CLASSES, HEAL_RANGE, stats } = globalThis.CastleSim, Wallet = globalThis.Wallet, MODELS = globalThis.MODELS;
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
scene.add(new THREE.HemisphereLight('#dff3ff', '#6d8f4a', 1.35));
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

// sky dome with sun-side glow
scene.add(new THREE.Mesh(new THREE.SphereGeometry(260, 32, 16), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false,
  vertexShader: 'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `varying vec3 p;void main(){float h=clamp(p.y,0.,1.);vec3 c=mix(vec3(.99,.93,.74),vec3(.45,.78,.88),smoothstep(0.,.28,h));
    c=mix(c,vec3(.13,.45,.72),smoothstep(.2,.9,h));c+=vec3(1.,.8,.4)*pow(max(dot(normalize(p),normalize(vec3(.5,.55,.6))),0.),60.)*.7;gl_FragColor=vec4(c,1.);}`,
})));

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
  const u = { uRise: { value: -1 }, uOwn: { value: team === 'red' ? 0 : 1 }, uTime };
  const mat = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.85 });
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      attribute vec3 cRed,cBlue;attribute float aKind;attribute vec2 aUv;uniform float uTime;varying vec3 vR,vB;varying float vY,vK;varying vec2 vU;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      vR=cRed;vB=cBlue;vY=position.y;vK=aKind;vU=aUv;
      if(aKind>3.5&&aKind<4.5){transformed.z+=sin(aUv.x*6.-uTime*5.+position.y)*.22*aUv.x;transformed.y-=aUv.x*aUv.x*.12;}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      uniform float uRise,uOwn;varying vec3 vR,vB;varying float vY,vK;varying vec2 vU;
      float h2(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}
      // stone blocks: x = mortar line, y = random shade per block. Fades out in the distance so it never shimmers.
      vec2 blocks(vec2 p,vec2 s){p/=s;p.x+=.5*mod(floor(p.y),2.);vec2 f=fract(p),e=min(f,1.-f)*s;float w=max(fwidth(p.x)*s.x,fwidth(p.y)*s.y);
        return vec2((1.-smoothstep(.02,.035+w,min(e.x,e.y)))*(1.-smoothstep(.08,.25,w)),h2(floor(p))-.5);}`)
      .replace('#include <color_fragment>', `float took=1.-smoothstep(uRise-.15,uRise+.15,vY);diffuseColor.rgb=mix(vR,vB,abs(uOwn-took));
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
  mesh.userData.set = p => { u.uRise.value = p <= 0 ? -1 : p >= 1 ? 99 : p * 17.6; };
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

// ---------- meadow ----------
const fieldTrees = new THREE.Group(); scene.add(fieldTrees); // hidden behind the title screen
const rnd = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(11);
{
  const cv = document.createElement('canvas'); cv.width = 1536; cv.height = 1024;
  const g = cv.getContext('2d'), X = x => (x / 180 + 0.5) * 1536, Z = z => (z / 120 + 0.5) * 1024;
  g.fillStyle = '#6fb049'; g.fillRect(0, 0, 1536, 1024);
  for (let i = 0; i < 2600; i++) { g.fillStyle = ['#7cbd52', '#64a541', '#86c75a', '#5e9c40'][i % 4]; g.globalAlpha = 0.35; g.beginPath(); g.ellipse(rnd() * 1536, rnd() * 1024, 6 + rnd() * 30, 4 + rnd() * 14, rnd() * 3, 0, 7); g.fill(); }
  g.globalAlpha = 1; g.lineCap = 'round'; g.lineJoin = 'round';
  for (const [w, c] of [[52, '#a98a55'], [42, '#d3b67c']]) {
    g.strokeStyle = c; g.lineWidth = w; g.beginPath();
    g.moveTo(X(-46), Z(0)); g.lineTo(X(46), Z(0));
    for (const s of [-1, 1]) for (const z of [-1, 1]) { g.moveTo(X(s * 10), Z(0)); g.quadraticCurveTo(X(s * 20), Z(z * 30), X(s * 27), Z(z * 32)); }
    g.stroke();
  }
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const field = new THREE.Mesh(new THREE.PlaneGeometry(180, 120).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ map: tex })); field.receiveShadow = true;
  const far = new THREE.Mesh(new THREE.CircleGeometry(270, 40).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: '#6aac46' })); far.position.y = -0.12;
  scene.add(field, far);
  const hill = new THREE.SphereGeometry(1, 20, 10), hm = ['#5d9c43', '#74b552', '#4f8d44'].map(c => new THREE.MeshLambertMaterial({ color: c }));
  for (let i = 0; i < 26; i++) { const a = i / 26 * Math.PI * 2, r = 1 + rnd() * 0.25, m = new THREE.Mesh(hill, hm[i % 3]); m.position.set(Math.cos(a) * 138 * r, -5, Math.sin(a) * 112 * r); m.scale.set(26 + rnd() * 16, 14 + rnd() * 16, 24 + rnd() * 12); scene.add(m); }
}
{
  const trees = new Sim(null).trees.map(t => ({ ...t })), nField = trees.length;
  for (let i = 0; i < 190; i++) { // forest edge, outside the field
    const a = i / 190 * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), k = 1 / Math.max(Math.abs(c) / 79, Math.abs(s) / 55) + rnd() * 9;
    trees.push({ x: c * k, z: s * k, s: 1 + rnd() * 0.9, k: 'tree' });
  }
  const T = trees.slice(nField).filter(t => t.k === 'tree'), F = Object.assign(trees.slice(0, nField).filter(t => t.k === 'tree'), { group: fieldTrees }), R = Object.assign(trees.filter(t => t.k === 'rock'), { group: fieldTrees }), o = new THREE.Object3D(), col = new THREE.Color();
  const inst = (geo, mat, list, f) => { const m = new THREE.InstancedMesh(geo, mat, list.length); m.castShadow = m.receiveShadow = true; list.forEach((t, i) => { o.rotation.set(0, t.x * 7, 0); f(o, t); o.updateMatrix(); m.setMatrixAt(i, o.matrix); if (mat.userData.tint) m.setColorAt(i, col.set(mat.userData.tint[i % 3])); }); m.frustumCulled = false; (list.group || scene).add(m); };
  const skirt = (r, h) => { // drooping layer of branches, darker underneath
    const g = new THREE.LatheGeometry([[r * 0.55, -h * 0.42], [r, -h * 0.5], [r * 0.5, -h * 0.05], [0, h * 0.55]].map(p => new THREE.Vector2(...p)), 16), a = g.attributes.position, c = [];
    for (let i = 0; i < a.count; i++) {
      const x = a.getX(i), z = a.getZ(i), t = (a.getY(i) / h + 0.5), k = Math.round(Math.atan2(z, x) / Math.PI * 8) % 2 ? 0.86 : 1.06;
      a.setXYZ(i, x * k, a.getY(i) + (Math.hypot(x, z) > r * 0.9 ? (k - 1) * h * -0.5 : 0), z * k); const v = 0.62 + t * 0.6; c.push(v, v, v * 0.9);
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.computeVertexNormals(); return g;
  };
  const leaf = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, userData: { tint: ['#4a9a44', '#5cad48', '#3f8b4a'] } });
  for (const L of [T, F]) inst(new THREE.CylinderGeometry(0.26, 0.44, 2.4, 14), wood, L, (o, t) => { o.position.set(t.x, 1.1 * t.s, t.z); o.scale.setScalar(t.s); });
  for (const L of [T, F]) [[2.1, 3, 3], [1.7, 2.7, 4.6], [1.15, 2.3, 6.1]].forEach(([r, h, y]) => inst(skirt(r, h), leaf, L, (o, t) => { o.position.set(t.x, y * t.s, t.z); o.scale.setScalar(t.s); }));
  inst(new THREE.IcosahedronGeometry(1.05, 1), new THREE.MeshLambertMaterial({ color: '#a9a79c', flatShading: true }), R, (o, t) => { o.position.set(t.x, 0.45 * t.s, t.z); o.scale.set(t.s, t.s * 0.8, t.s); });
  const flowers = Array.from({ length: 700 }, () => ({ x: (rnd() - 0.5) * 156, z: (rnd() - 0.5) * 108 })).filter(f => Math.abs(f.z) > 4);
  inst(new THREE.IcosahedronGeometry(0.09), new THREE.MeshLambertMaterial({ userData: { tint: ['#fffbe8', '#f7cf4d', '#f29bb0'] } }), flowers, (o, t) => { o.position.set(t.x, 0.09, t.z); o.scale.setScalar(1); });
}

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
scene.add(menuSet); fieldTrees.visible = false;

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
  clearMatch(); team = t; sim = new Sim(t, saved, played, Math.max(1, Wallet.level(played)));
  const g = new THREE.Group(); view = { g, men: [], castles: [] };
  for (const f of sim.fighters) { const m = makeMan(f.team, !f.bot, false, f.cls, f.lvl); g.add(m.root); view.men.push(m); }
  for (const c of sim.castles) {
    const m = makeCastle(c.team); m.position.x = c.x; m.position.z = c.z; m.rotation.y = c.team === 'red' ? Math.PI / 2 : -Math.PI / 2; g.add(m);
    const flat = (r0, r1, color, op, y) => { const r = new THREE.Mesh(new THREE.RingGeometry(r0, r1, ARC, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: op, depthWrite: false })); r.position.set(c.x, y, c.z); g.add(r); return r; };
    const zone = flat(0.1, CFG.ring - 0.6, RGB[c.team], 0.2, 0.03), edge = flat(CFG.ring - 0.6, CFG.ring, '#fff6df', 0.9, 0.04), arc = flat(CFG.ring - 0.75, CFG.ring + 0.15, RGB[c.team === 'red' ? 'blue' : 'red'], 1, 0.05);
    view.castles.push({ m, zone, edge, arc });
  }
  scene.add(g); menuSet.visible = false; fieldTrees.visible = true; mode = 'play';
  yaw = sim.player.yaw; pitch = 0.3; lastLook = -9; fresh = true;
  $('score').innerHTML = [team === 'red' ? 'blue' : 'red', team].map((t, i) => `<div class="team" style="background:${RGB[t]}">${i ? 'Protect' : 'Collect'}<div>${sim.castles.filter(c => c.team === t).map(c => { const n = sim.castles.indexOf(c); return `<svg viewBox="0 0 32 32"><defs><clipPath id="k${n}"><path d="M3 29V9h4v3h3V9h3l3-6 3 6h3v3h3V9h4v20z"/></clipPath></defs><g clip-path="url(#k${n})"><path fill="${t === 'red' ? '#7d1420' : '#152f7a'}" d="M0 0h32v32H0z"/><path id="f${n}" fill="#f5c542" d="M0 0h32v32H0z"/></g></svg>`; }).join('')}</div></div>`).join('');
  for (const id of ['menu', 'pause', 'end']) $(id).hidden = true;
  $('hud').hidden = false; held.clear(); stick.x = stick.z = 0; wantHit = wantJump = false;
  $('keys').style.opacity = 1;
  if (saved) for (const f of sim.fighters) { f.cls ??= 'knight'; f.lvl ??= 1; f.healed ??= 0; }
  if (!saved) note(`Collect the ${team === 'red' ? 'blue' : 'red'} castles`);
}
let noteT = 0;
function note(s) { $('note').textContent = s; $('note').classList.add('on'); noteT = 2.4; }
function pause(on) {
  if (on && mode === 'play') {
    mode = 'pause'; document.exitPointerLock?.();
    $('pInfo').textContent = 'Stand in the circle around an enemy castle for ${stats(sim.player.cls, sim.player.lvl).collect} seconds. If a defender is in there too, collecting stops until you beat them.';
    $('pause').hidden = false;
  } else if (!on && mode === 'pause') { mode = 'play'; $('pause').hidden = true; }
}
function toMenu() { clearMatch(); sim = null; mode = 'menu'; menuSet.visible = true; fieldTrees.visible = false; shop(); $('hud').hidden = $('pause').hidden = $('end').hidden = true; $('menu').hidden = false; }
function finish(pay) {
  mode = 'end'; document.exitPointerLock?.();
  const won = sim.winner === team, me = sim.player, s = Math.round(sim.time);
  $('eT').textContent = won ? 'You won!' : `${sim.winner === 'red' ? 'Red' : 'Blue'} wins`; $('eT').style.color = RGB[sim.winner];
  $('eP').textContent = won ? 'Your team collected all three castles.' : 'They collected all three of your castles.';
  const n = sim.castles.filter(c => c.team !== team && c.collected).length;
  $('eS').innerHTML = `<span><b>${n}</b>castles collected</span><span><b>${me.kills}</b>knights you beat</span><span><b>${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}</b>match time</span>`;
  if (won && pay) Wallet.earn(stats(me.cls, me.lvl).coins);
  $('eC').textContent = `You earned ${stats(me.cls, me.lvl).coins} coins`;
  $('eC').hidden = !won; if (me.healed >= 1) $('eP').textContent += ` You healed ${Math.round(me.healed)} health.`;
  $('bAgain').className = 'go ' + team; $('end').hidden = false; tune(won ? [523, 659, 784, 1047] : [392, 349, 311, 262], 0.16);
}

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
addEventListener('blur', () => { held.clear(); hitHeld = false; pause(true); });
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(true); });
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
  return { knight: `${s.collect} second castles${lvl > 1 ? `, ${+((s.speed - 1) * 100).toFixed(2)}% faster` : ''}`, medic: `Full heal in ${Math.round(100 / s.heal)} seconds`, attacker: `${s.collect} second castles`,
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
$('pRed').onclick = () => { audio(); start('red'); }; $('pBlue').onclick = () => { audio(); start('blue'); };
$('bPause').onclick = () => pause(true); $('bResume').onclick = () => { audio(); pause(false); }; $('bQuit').onclick = toMenu; $('bSwap').onclick = toMenu;
$('bAgain').onclick = () => start(team);
$('bSound').onclick = () => { muted = !muted; $('wave').style.display = muted ? 'none' : ''; $('bSound').blur(); };

function readInput() {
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
  g.fillStyle = '#5e9c40'; g.fillRect(0, 0, 444, 300);
  for (const c of sim.castles) {
    const own = c.collected ? (c.team === 'red' ? 'blue' : 'red') : c.team, hot = c.state === 'collecting' && Math.sin(clock * 10) > 0;
    g.fillStyle = hot ? '#f5c542' : '#ffffff55'; g.beginPath(); g.arc(X(c.x), Z(c.z), 43, 0, 7); g.fill();
    g.fillStyle = RGB[own]; g.fillRect(X(c.x) - 21, Z(c.z) - 21, 42, 42);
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
  sim.castles.forEach((c, i) => $('f' + i).setAttribute('transform', `translate(0 ${(1 - c.progress) * 32})`));
  const c = me.dead > 0 ? null : sim.castles.find(c => !c.collected && sim.inRing(me, c)); $('cap').hidden = !c;
  if (c) {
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
    const v = view.castles[i]; v.m.userData.set(c.progress);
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
    camera.position.set(Math.sin(a) * D, tall ? 9 : 5, Math.cos(a) * D); camera.lookAt(0, tall ? -4 : 6, -4);
    sun.target.position.set(0, 0, -6); sun.position.set(40, 58, 42);
    menuMen.forEach((m, i) => { const s = i ? 1 : -1, half = Math.tan(camera.fov * Math.PI / 360) * 18 * camera.aspect; m.root.position.set(tall ? s * 3.2 : s * half * 0.83, 0, tall ? 25 : 7); m.root.rotation.y = -s * (tall ? 0.35 : 0.75); });
    for (const m of menuMen) pose(m, 0, 0, false, false, dt, clock);
  } else if (mode !== 'pause') {
    const side = readInput();
    if (mode === 'play') {
      if (clock - lastLook > 1.2 && Math.abs(side) > 0.15 && sim.player.dead <= 0) yaw -= side * dt * 1.3; // camera drifts with you if you aren't steering it
      for (let n = Math.max(1, Math.round(dt * 60)), i = 0; i < n; i++) { sim.step(dt / n); if (i === 0) { sim.player.in.jump = false; } }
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
hot?.snapshot?.(() => (sim ? { team, paid: mode === 'end', sim: JSON.parse(JSON.stringify(sim.save())) } : {}));
if (hot?.ready) hot.ready(boot); else boot(hot?.data);
globalThis.__game = { get sim() { return sim; }, get mode() { return mode; }, look: (y, p) => { yaw = y; pitch = p; lastLook = clock; } };
