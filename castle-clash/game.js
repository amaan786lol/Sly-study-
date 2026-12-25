// Drawing, controls and sound. The rules live in sim.js.
import * as THREE from 'three';
const { Sim, CFG } = globalThis.CastleSim, MODELS = globalThis.MODELS;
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
scene.add(new THREE.HemisphereLight('#dff3ff', '#6d8f4a', 1.7));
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
const castleGeo = (() => {
  const m = MODELS.castle, q = new Int16Array(bytes(m.pos)), n = q.length / 3, S = 1.5;
  const pos = new Float32Array(q.length), red = new Float32Array(q.length), blue = new Float32Array(q.length);
  for (let i = 0; i < q.length; i++) pos[i] = q[i] * m.scale * S;
  for (const p of m.parts) for (const [arr, pal] of [[red, m.red], [blue, m.blue]]) {
    const c = lin(pal[p.name], true);
    for (let i = p.start; i < p.start + p.count; i++) arr.set([c.r, c.g, c.b], i * 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('cRed', new THREE.BufferAttribute(red, 3)); g.setAttribute('cBlue', new THREE.BufferAttribute(blue, 3));
  g.computeVertexNormals();
  return g;
})();
// The new team's colour climbs the castle as it is collected.
function makeCastle(team) {
  const u = { uRise: { value: -1 }, uOwn: { value: team === 'red' ? 0 : 1 } };
  const mat = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide });
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 cRed,cBlue;varying vec3 vR,vB;varying float vY;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvR=cRed;vB=cBlue;vY=position.y;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uRise,uOwn;varying vec3 vR,vB;varying float vY;')
      .replace('#include <color_fragment>', `float took=1.-smoothstep(uRise-.15,uRise+.15,vY);diffuseColor.rgb=mix(vR,vB,abs(uOwn-took));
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
const manGeo = (() => {
  const m = MODELS.man, q = new Int16Array(bytes(m.pos)), nq = new Int8Array(bytes(m.nrm)), n = q.length / 3;
  const pos = Float32Array.from(q, v => v * m.scale), nrm = Float32Array.from(nq, v => v / 127);
  const si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
  const cols = { red: new Float32Array(n * 3), blue: new Float32Array(n * 3) };
  for (const p of m.parts) for (let i = p.start; i < p.start + p.count; i++) {
    const x = pos[i * 3], y = pos[i * 3 + 1], ax = Math.abs(x), L = x > 0;
    for (const t of ['red', 'blue']) {
      const c = p.name === 'cloth' && t === 'blue' ? lin([0.16, 0.42, 0.85], true) : lin(p.color);
      cols[t].set([c.r, c.g, c.b], i * 3);
    }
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
  const A = { position: new THREE.BufferAttribute(pos, 3), normal: new THREE.BufferAttribute(nrm, 3), skinIndex: new THREE.BufferAttribute(si, 4), skinWeight: new THREE.BufferAttribute(sw, 4) };
  for (const t of ['red', 'blue']) {
    const g = out[t] = new THREE.BufferGeometry();
    for (const k in A) g.setAttribute(k, A[k]);
    g.setAttribute('color', new THREE.BufferAttribute(cols[t], 3)); g.setIndex(idx);
  }
  return out;
})();
const manMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72 });
const steel = new THREE.MeshStandardMaterial({ color: '#e4e9ee', roughness: 0.3, metalness: 0.35 });
const gold = new THREE.MeshStandardMaterial({ color: '#f5c542', roughness: 0.5 });
const wood = new THREE.MeshLambertMaterial({ color: '#6b4226' });
const discGeo = new THREE.RingGeometry(0.62, 0.78, 28).rotateX(-Math.PI / 2);
const HPW = 1.1, bar = c => new THREE.Mesh(new THREE.PlaneGeometry(HPW, 0.13), new THREE.MeshBasicMaterial({ color: c, depthTest: true }));
function makeMan(team, isYou, plain) {
  const root = new THREE.Group(), body = new THREE.Group(), bones = [];
  BONES.forEach(([name, p, x, y, z]) => {
    const b = new THREE.Bone(); b.name = name;
    if (p < 0) { b.position.set(x, y, z); body.add(b); }
    else { const q = BONES[p]; b.position.set(x - q[2], y - q[3], z - q[4]); bones[p].add(b); }
    bones.push(b);
  });
  const mesh = new THREE.SkinnedMesh(manGeo[team], manMat);
  mesh.castShadow = true; mesh.frustumCulled = false;
  body.add(mesh); body.updateMatrixWorld(true); mesh.bind(new THREE.Skeleton(bones), new THREE.Matrix4());
  const sword = new THREE.Group();
  const add = (geo, mat, z) => { const m = new THREE.Mesh(geo, mat); m.position.z = z; m.castShadow = true; sword.add(m); };
  add(new THREE.BoxGeometry(0.035, 0.035, 0.24), wood, 0); add(new THREE.BoxGeometry(0.05, 0.24, 0.05), gold, 0.13);
  add(new THREE.BoxGeometry(0.022, 0.085, 0.78), steel, 0.54);
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.0425, 0.14, 4), steel); tip.rotation.x = Math.PI / 2; tip.scale.x = 0.36; tip.position.z = 1; sword.add(tip);
  sword.position.set(-0.055, -0.25, 0.03); sword.rotation.x = -0.5; bones[6].add(sword);
  root.add(body); root.scale.setScalar(1.12);
  const B = Object.fromEntries(bones.map(b => [b.name, b]));
  const o = { root, body, B, walk: 0 };
  if (!plain) {
    o.disc = new THREE.Mesh(discGeo, new THREE.MeshBasicMaterial({ color: isYou ? '#f5c542' : RGB[team], transparent: true, opacity: 0.9, depthWrite: false }));
    o.disc.position.y = 0.06; root.add(o.disc);
    if (!isYou) {
      o.hp = new THREE.Group(); o.hp.position.y = 2.1; o.fill = bar(team === 'red' ? '#ff5a4d' : '#58a0ff'); o.fill.position.z = 0.01;
      const back = bar('#2a1a12'); back.scale.set(1.08, 1.5, 1); o.hp.add(back, o.fill); root.add(o.hp);
    }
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
  const leaf = new THREE.MeshLambertMaterial({ flatShading: true, userData: { tint: ['#3f8a3c', '#4f9d3f', '#367a40'] } });
  for (const L of [T, F]) inst(new THREE.CylinderGeometry(0.28, 0.42, 2.4, 7), wood, L, (o, t) => { o.position.set(t.x, 1.1 * t.s, t.z); o.scale.setScalar(t.s); });
  for (const L of [T, F]) [[2.1, 3, 3], [1.7, 2.7, 4.6], [1.15, 2.3, 6.1]].forEach(([r, h, y]) => inst(new THREE.ConeGeometry(r, h, 8), leaf, L, (o, t) => { o.position.set(t.x, y * t.s, t.z); o.scale.setScalar(t.s); }));
  inst(new THREE.DodecahedronGeometry(1.05), new THREE.MeshLambertMaterial({ color: '#a9a79c', flatShading: true }), R, (o, t) => { o.position.set(t.x, 0.45 * t.s, t.z); o.scale.set(t.s, t.s * 0.8, t.s); });
  const flowers = Array.from({ length: 700 }, () => ({ x: (rnd() - 0.5) * 156, z: (rnd() - 0.5) * 108 })).filter(f => Math.abs(f.z) > 4);
  inst(new THREE.IcosahedronGeometry(0.09), new THREE.MeshLambertMaterial({ userData: { tint: ['#fffbe8', '#f7cf4d', '#f29bb0'] } }), flowers, (o, t) => { o.position.set(t.x, 0.09, t.z); o.scale.setScalar(1); });
}

// ---------- title scene: both castles side by side ----------
const menuSet = new THREE.Group(), menuMen = [];
for (const [team, s] of [['red', -1], ['blue', 1]]) {
  const c = makeCastle(team); c.position.set(s * 11.5, CFG.slabH, -14); menuSet.add(c);
  const m = makeMan(team, false, true); m.root.position.set(s * 3.2, 0, 7); m.root.rotation.y = -s * 0.35; m.root.scale.setScalar(2.1); menuSet.add(m.root); menuMen.push(m);
}
scene.add(menuSet); fieldTrees.visible = false;

// ---------- match ----------
let sim = null, mode = 'menu', view = null, team = 'red', yaw = 0, pitch = 0.3, shake = 0, lastLook = 0, clock = 0;
const sparks = [];
const sparkGeo = new THREE.TetrahedronGeometry(0.13);
function burst(x, y, z, color, n) {
  const mat = new THREE.MeshBasicMaterial({ color });
  for (let i = 0; i < n; i++) { const m = new THREE.Mesh(sparkGeo, mat); m.position.set(x, y, z); scene.add(m); sparks.push({ m, v: new THREE.Vector3((Math.random() - 0.5) * 8, 2 + Math.random() * 5, (Math.random() - 0.5) * 8), t: 0.7 }); }
}
function clearMatch() { if (view) scene.remove(view.g); view = null; sparks.splice(0).forEach(s => scene.remove(s.m)); }
function start(t, saved) {
  clearMatch(); team = t; sim = new Sim(t, saved);
  const g = new THREE.Group(); view = { g, men: [], castles: [] };
  for (const f of sim.fighters) { const m = makeMan(f.team, !f.bot); g.add(m.root); view.men.push(m); }
  for (const c of sim.castles) {
    const m = makeCastle(c.team); m.position.x = c.x; m.position.z = c.z; m.rotation.y = c.team === 'red' ? Math.PI / 2 : -Math.PI / 2; g.add(m);
    const flat = (r0, r1, color, op, y) => { const r = new THREE.Mesh(new THREE.RingGeometry(r0, r1, 96, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: op, depthWrite: false })); r.position.set(c.x, y, c.z); g.add(r); return r; };
    const zone = flat(0.1, CFG.ring - 0.6, RGB[c.team], 0.2, 0.03), edge = flat(CFG.ring - 0.6, CFG.ring, '#fff6df', 0.9, 0.04), arc = flat(CFG.ring - 0.75, CFG.ring + 0.15, RGB[c.team === 'red' ? 'blue' : 'red'], 1, 0.05);
    view.castles.push({ m, zone, edge, arc });
  }
  scene.add(g); menuSet.visible = false; fieldTrees.visible = true; mode = 'play';
  yaw = sim.player.yaw; pitch = 0.3; lastLook = -9; fresh = true;
  $('score').innerHTML = [team === 'red' ? 'blue' : 'red', team].map((t, i) => `<div class="team" style="background:${RGB[t]}">${i ? 'Protect' : 'Collect'}<div>${sim.castles.filter(c => c.team === t).map(c => { const n = sim.castles.indexOf(c); return `<svg viewBox="0 0 32 32"><defs><clipPath id="k${n}"><path d="M3 29V9h4v3h3V9h3l3-6 3 6h3v3h3V9h4v20z"/></clipPath></defs><g clip-path="url(#k${n})"><path fill="${t === 'red' ? '#7d1420' : '#152f7a'}" d="M0 0h32v32H0z"/><path id="f${n}" fill="#f5c542" d="M0 0h32v32H0z"/></g></svg>`; }).join('')}</div></div>`).join('');
  for (const id of ['menu', 'pause', 'end']) $(id).hidden = true;
  $('hud').hidden = false; held.clear(); stick.x = stick.z = 0; wantHit = wantJump = false;
  $('keys').style.opacity = 1;
  if (!saved) note(`Collect the ${team === 'red' ? 'blue' : 'red'} castles`);
}
let noteT = 0;
function note(s) { $('note').textContent = s; $('note').classList.add('on'); noteT = 2.4; }
function pause(on) {
  if (on && mode === 'play') {
    mode = 'pause'; document.exitPointerLock?.();
    $('pInfo').textContent = 'Stand in the circle around an enemy castle for 30 seconds. If a defender is in there too, collecting stops until you beat them.';
    $('pause').hidden = false;
  } else if (!on && mode === 'pause') { mode = 'play'; $('pause').hidden = true; }
}
function toMenu() { clearMatch(); sim = null; mode = 'menu'; menuSet.visible = true; fieldTrees.visible = false; $('hud').hidden = $('pause').hidden = $('end').hidden = true; $('menu').hidden = false; }
function finish() {
  mode = 'end'; document.exitPointerLock?.();
  const won = sim.winner === team, me = sim.player, s = Math.round(sim.time);
  $('eT').textContent = won ? 'You won!' : `${sim.winner === 'red' ? 'Red' : 'Blue'} wins`; $('eT').style.color = RGB[sim.winner];
  $('eP').textContent = won ? 'Your team collected all three castles.' : 'They collected all three of your castles.';
  const n = sim.castles.filter(c => c.team !== team && c.collected).length;
  $('eS').innerHTML = `<span><b>${n}</b>castles collected</span><span><b>${me.kills}</b>knights you beat</span><span><b>${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}</b>match time</span>`;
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
  sim.castles.forEach((c, i) => $('f' + i).setAttribute('transform', `translate(0 ${(1 - c.progress) * 32})`));
  const c = me.dead > 0 ? null : sim.castles.find(c => !c.collected && sim.inRing(me, c)); $('cap').hidden = !c;
  if (c) {
    const left = Math.ceil((1 - c.progress) * CFG.collectTime), mine = c.team === team;
    $('capT').textContent = mine ? (c.attackers ? 'Beat the attacker in your circle!' : c.progress > 0 ? 'Your castle is recovering' : 'Your castle is safe')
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
    if (m.hp) { m.hp.visible = f.dead <= 0; m.hp.quaternion.copy(r.quaternion).invert().multiply(camera.quaternion); m.fill.scale.x = Math.max(0.01, f.hp / 100); m.fill.position.x = -(1 - f.hp / 100) * HPW / 2; }
  });
  sim.castles.forEach((c, i) => {
    const v = view.castles[i]; v.m.userData.set(c.progress);
    v.arc.geometry.setDrawRange(0, Math.round(c.progress * 96) * 6); v.arc.visible = !c.collected;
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
  const dt = Math.min(0.05, (now - last) / 1000); last = now; clock += dt;
  if (mode === 'menu') {
    const a = still ? 0 : Math.sin(clock * 0.35) * 0.1, tall = innerWidth < innerHeight, D = tall ? 46 : 25;
    camera.position.set(Math.sin(a) * D, tall ? 9 : 5, Math.cos(a) * D); camera.lookAt(0, tall ? 7 : 8, -4);
    sun.target.position.set(0, 0, -6); sun.position.set(40, 58, 42);
    menuMen.forEach(m => { m.root.position.z = tall ? 25 : 7; });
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
    if (view.endIn > 0 && (view.endIn -= dt) <= 0) finish();
  }
  renderer.render(scene, camera);
}
resize();
// If the page is updated mid-match, carry on from the same spot (paused).
function boot(d) { if (d?.sim) { start(d.team, d.sim); if (sim.winner) finish(); else pause(true); } requestAnimationFrame(frame); }
const hot = window.claude?.hot;
hot?.snapshot?.(() => (sim ? { team, sim: JSON.parse(JSON.stringify(sim.save())) } : {}));
if (hot?.ready) hot.ready(boot); else boot(hot?.data);
globalThis.__game = { get sim() { return sim; }, get mode() { return mode; }, look: (y, p) => { yaw = y; pitch = p; lastLook = clock; } };
