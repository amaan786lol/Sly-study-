// Drawing, controls and sound. The rules live in sim.js.
import * as THREE from 'three';
import { makeWorld, setSky, skyDome, slabColor } from './world.js';
import { makeCar, makeRally } from './rally.js';
import { makeMan, pose, RGB, HPW } from './people.js';
const { Race, CAR, LAPS } = globalThis.CastleRace, { SKINS, HAIRS, EYES, PANTS, STYLES, ITEMS, STORE, PARTS, read, write, PLAIN, rank } = globalThis.CastleLooks;
const { LEVELS, SIZES, LANDS, ABILITIES, RUSH, TOWER, VOID, Sim, CFG, CLASSES, MAPS, MODES, HEAL_RANGE, stats } = globalThis.CastleSim, Wallet = globalThis.Wallet, { Net, madeUp, allowed, cleanName, cleanCode } = globalThis.CastleNet, MODELS = globalThis.MODELS;
const icon = n => `<svg class="ic" aria-hidden="true"><use href="#i-${n}"/></svg>`;
const ICON = { knight: 'sword', attacker: 'swords', medic: 'cross', speedster: 'bolt', archer: 'bow', guardian: 'shield', wizard: 'wand', banker: 'coin' }, MODEI = { collect: 'castle', battle: 'swords', king: 'crown', towers: 'tower', siege: 'shield', rally: 'car', cup: 'trophy' }, ABI = { dash: 'dash', build: 'wall', shield: 'dome', pulse: 'rings' };
// Two games live only here: a race and a tournament. Everything in MODES can also be played online.
const GAMES = { ...MODES, rally: { name: 'Fort Rally', how: 'Race castles on wheels! Three laps. Grab gems, press Boost, and smash the red boards.' }, cup: { name: 'Tournament', how: 'Win two of three qualifiers, then the grand final. The champions get a trophy and 60 coins.' } };
const $ = id => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)).buffer;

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
let sharp = 1, slow = 0; // on a slow device the picture gets a little softer so the game stays smooth
function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, document.body.classList.contains('touch') ? 1.6 : 2) * sharp);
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

const wood = new THREE.MeshStandardMaterial({ color: '#6b4226', roughness: 0.75 });

// ---------- maps and modes ----------
const setup = { mode: 'collect', map: 'meadow', team: 'red', level: 'easy', size: 'big' }; // remembered in this browser, only for convenience
try { const o = JSON.parse(localStorage.getItem('castle-clash-setup')); if (GAMES[o?.mode]) setup.mode = o.mode; if (MAPS[o?.map]) setup.map = o.map; if (o?.team === 'blue') setup.team = 'blue'; if (Object.hasOwn(LEVELS, o?.level)) setup.level = o.level; if (Object.hasOwn(SIZES, o?.size)) setup.size = o.size; } catch { /* use the defaults */ }
let world = null, worldId = '';
function showMap(id, plain, size = 'normal') { // plain: the ground behind the title screen, with no gaps or river
  const m = LANDS[size][id], cut = plain && (m.void || m.river), key = id + size + (cut ? '-plain' : ''); if (key === worldId) return;
  world?.userData.dispose(); worldId = key;
  world = makeWorld(id, cut ? { ...m, void: false, holes: null, river: null, pads: null } : m, new Sim(null, null, 'knight', 1, { map: id, size }).trees, { hemi, sun, scene, wood, time: uTime });
}
showMap(setup.map, true);

// ---------- title scene: your hero on a stage, both castles behind ----------
const menuSet = new THREE.Group(), plinth = new THREE.Group(); let hero = null, heroYaw = 0.3, heroSwing = 0, dressed = '', trying = null, ride = null;
const wantLook = () => { const o = read(Wallet.look) || read(PLAIN); if (trying && trying.kind in o) o[trying.kind] = trying.i; return write(o); };
let picked = 'knight', played = 'knight';
for (const [team, s] of [['red', -1], ['blue', 1]]) { const c = makeCastle(team); c.position.set(s * 14, CFG.slabH, -34); c.rotation.y = -s * 0.25; menuSet.add(c); }
{ const st = new THREE.MeshStandardMaterial({ color: '#b9b2a4', roughness: 0.85 }), rim = new THREE.MeshStandardMaterial({ color: '#f2b733', roughness: 0.3, metalness: 0.8 });
  for (const [r0, r1, h, y] of [[1.12, 1.2, 0.16, 0.08], [0.94, 1.0, 0.14, 0.23]]) { const m = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, 48), st); m.position.y = y; m.receiveShadow = m.castShadow = true; plinth.add(m); }
  const t = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.025, 10, 64).rotateX(Math.PI / 2), rim); t.position.y = 0.3; plinth.add(t); }
menuSet.add(plinth);
function dressMenu(swing) {
  if (hero) { menuSet.remove(hero.root); hero.dispose(); }
  dressed = wantLook(); hero = makeMan(setup.team, false, true, picked, Math.max(1, Wallet.level(picked)), dressed); hero.root.position.y = 0.3; menuSet.add(hero.root); if (swing) heroSwing = 0.4;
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
// ---------- arrows, magic, sword trails and numbers ----------
const fx = [], flash = (color, op = 0.9) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity: op, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }), tint = (color, op = 0.9) => { const m = flash(color, op); m.blending = THREE.NormalBlending; return m; }; // tint also shows up on pale ground
const effectAt = (m, life, step) => { scene.add(m); fx.push({ m, t: life, life, step }); };
const trailGeo = (() => { const g = new THREE.RingGeometry(0.75, 1.55, 28, 1, -1.15, 2.3), a = g.attributes.position, c = []; for (let i = 0; i < a.count; i++) { const k = (Math.atan2(a.getY(i), a.getX(i)) + 1.15) / 2.3; c.push(k * k, k * k, k * k); } g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); return g; })();
const ringGeo = new THREE.RingGeometry(0.82, 1, 48).rotateX(-Math.PI / 2), orbGeo = new THREE.IcosahedronGeometry(1, 2);
const arrow = (() => { const g = new THREE.Group(), w = new THREE.MeshStandardMaterial({ color: '#8a5a34' }), s = new THREE.MeshStandardMaterial({ color: '#dfe6ec', roughness: 0.25, metalness: 0.7 }), f = new THREE.MeshStandardMaterial({ color: '#fff', side: THREE.DoubleSide });
  const part = (geo, m, z) => { const q = new THREE.Mesh(geo, m); q.position.z = z; g.add(q); return q; }; part(new THREE.CylinderGeometry(0.014, 0.014, 0.8, 8).rotateX(Math.PI / 2), w, 0); part(new THREE.ConeGeometry(0.04, 0.12, 8).rotateX(Math.PI / 2), s, 0.45); for (const r of [0, 1]) part(new THREE.PlaneGeometry(0.13, 0.18), f, -0.32).rotation.set(-Math.PI / 2, r * Math.PI / 2, 0); return g; })();
const words = new Map();
function pop(text, color, x, y, z) { // a number that floats up
  const key = text + color; if (!words.has(key)) { const c = document.createElement('canvas'); c.width = 128; c.height = 64; const g = c.getContext('2d'); g.font = '800 52px "Alegreya Sans",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 11; g.lineJoin = 'round'; g.strokeStyle = '#2a1a12'; g.strokeText(text, 64, 34); g.fillStyle = color; g.fillText(text, 64, 34); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; words.set(key, t); }
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: words.get(key), transparent: true, depthTest: false })); s.position.set(x + (Math.random() - 0.5) * 0.5, y, z); s.scale.set(1.5, 0.75, 1);
  effectAt(s, 0.8, (m, k, dt) => { m.position.y += dt * 1.6; m.material.opacity = Math.min(1, (1 - k) * 2.5); });
}
function drawShots(dt) {
  const live = new Set(sim.shots);
  for (const [s, m] of view.shots) if (!live.has(s)) { scene.remove(m); view.shots.delete(s); }
  for (const s of sim.shots) {
    let m = view.shots.get(s); if (!m) { if (s.magic) { m = new THREE.Mesh(orbGeo, flash('#8fe0ff', 1)); m.scale.setScalar(0.24); const h = new THREE.Mesh(orbGeo, flash(RGB[s.f.team], 0.45)); h.scale.setScalar(2); m.add(h); } else m = arrow.clone(); scene.add(m); view.shots.set(s, m); }
    m.position.set(s.x, s.y, s.z); m.rotation.y = s.yaw; if (s.magic && Math.random() < dt * 40) { const p = new THREE.Mesh(orbGeo, flash('#8fe0ff', 0.8)); p.position.copy(m.position); p.scale.setScalar(0.13); effectAt(p, 0.35, (q, k) => q.scale.setScalar(0.13 * (1 - k) + 0.001)); }
  }
}
const KEYS = { play: '<span><b>WASD</b>Move</span><span><b>Mouse</b>Look</span><span><b>Click</b>Attack</span><span><b>Space</b>Jump</span><span><b>E</b>Ability</span>', rally: '<span><b>A D</b>Steer</span><span><b>S</b>Brake</span><span><b>Space</b>Boost</span>' };
// What the title camera frames: height and width to fit, the middle, and a turn of the hero.
const BODY = { h: 2.95, w: 1.9, y: 1.35, turn: 0 }, fit = { ...BODY }, now2 = { ...BODY };
const besideCard = () => { const c = $('end').firstElementChild.getBoundingClientRect(); return innerWidth < innerHeight * 1.1 ? { left: 0, top: 0, width: innerWidth, height: Math.max(150, c.top) } : { left: 0, top: 0, width: Math.max(200, c.left), height: innerHeight }; };
// ---------- small towers, built walls and bubbles ----------
const pale = new THREE.MeshStandardMaterial({ color: '#efe9dc', roughness: 0.8 }), gray = new THREE.MeshStandardMaterial({ color: '#b9b2a4', roughness: 0.85 }), PALE = '#d9c9a0';
function makeTower() {
  const g = new THREE.Group(), paint = new THREE.MeshStandardMaterial({ color: PALE, roughness: 0.55 }), gem = new THREE.MeshStandardMaterial({ color: PALE, roughness: 0.15, metalness: 0.1, emissiveIntensity: 0.45, flatShading: true }), o = new THREE.Object3D();
  const ivory = pale.clone(), slate = gray.clone(), mats = [paint, gem, ivory, slate];
  const add = (geo, m, y) => { const q = new THREE.Mesh(geo, m); q.position.y = y; q.castShadow = q.receiveShadow = true; g.add(q); return q; };
  const ring = (geo, m, n, r, y) => { const q = new THREE.InstancedMesh(geo, m, n); for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; o.position.set(Math.sin(a) * r, y, Math.cos(a) * r); o.rotation.set(0, a, 0); o.updateMatrix(); q.setMatrixAt(i, o.matrix); } q.castShadow = q.receiveShadow = true; q.frustumCulled = false; g.add(q); };
  add(new THREE.CylinderGeometry(2.55, 2.85, 0.45, 8), slate, 0.22); add(new THREE.CylinderGeometry(2.2, 2.4, 0.4, 8), paint, 0.6); add(new THREE.CylinderGeometry(1.55, 1.75, 5, 28), ivory, 3.2); ring(new THREE.BoxGeometry(0.62, 4.7, 0.22), paint, 8, 1.62, 3.2); ring(new THREE.OctahedronGeometry(0.2).scale(1, 1.4, 0.5), ivory, 8, 1.78, 3.4);
  add(new THREE.CylinderGeometry(2.2, 1.65, 0.7, 28), ivory, 5.95); add(new THREE.CylinderGeometry(2.26, 2.26, 0.28, 28), paint, 6.35); add(new THREE.CylinderGeometry(2.1, 2.1, 0.3, 28), ivory, 6.6); ring(new THREE.BoxGeometry(0.78, 0.75, 0.42), ivory, 9, 1.95, 7.05); const c = add(new THREE.OctahedronGeometry(0.85).scale(1, 1.35, 1), gem, 8.5);
  g.userData.tick = (k, t) => { const col = RGB[k.team || k.holder] || PALE; paint.color.set(col); gem.color.set(col); gem.emissive.set(col); c.rotation.y = t * 0.9; c.position.y = 8.5 + Math.sin(t * 1.7 + k.x) * 0.18; const hit = k.team && k.state === 'collecting' ? 0.02 : 0; g.rotation.z = Math.sin(t * 37) * hit + (k.team ? k.progress ** 3 * 0.12 : 0); if (k.team && k.progress >= 1) g.scale.y = Math.max(0.15, g.scale.y - 0.03); if (k.team && k.progress > 0.55 && Math.random() < 0.12) { const p = new THREE.Mesh(orbGeo, new THREE.MeshBasicMaterial({ color: '#6d6a70', transparent: true, opacity: 0.45, depthWrite: false })); p.position.set(k.x + Math.random() * 2 - 1, 6, k.z + Math.random() * 2 - 1); effectAt(p, 1.6, (m, f, dt) => { m.position.y += dt * 2.2; m.scale.setScalar(0.4 + f * 1.3); m.material.opacity = 0.45 * (1 - f); }); } };
  g.userData.fade = a => { for (const m of mats) { m.opacity = a; if (m.transparent !== a < 1) { m.transparent = a < 1; m.depthWrite = a === 1; m.needsUpdate = true; } } };
  g.position.y = 0; return g;
}
const wallTop = {}, wallSide = {}; for (const t in RGB) { wallTop[t] = new THREE.MeshStandardMaterial({ color: t === 'red' ? '#ffb7a8' : '#a9dcff', roughness: 0.3 }); wallSide[t] = new THREE.MeshStandardMaterial({ color: t === 'red' ? '#a82a27' : '#2a57a8', roughness: 0.5 }); }
const cube = new THREE.BoxGeometry(1, 1, 1), domeGeo = new THREE.SphereGeometry(1, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2);
function drawThings(dt) {
  const live = new Set(sim.things.map(o => o.id)); for (const [id, m] of view.things) if (!live.has(id)) { scene.remove(m); view.things.delete(id); }
  for (const o of sim.things) {
    let m = view.things.get(o.id), life = ABILITIES[o.k === 'wall' ? 'build' : 'shield'].life;
    if (!m) {
      m = new THREE.Group(); if (o.k === 'wall') [2.1, 2.9, 3.4, 2.5].forEach((h, i) => { const c = new THREE.Group(); c.position.x = (i - 1.5) * 1.2; for (const [mat, w, y, hh] of [[wallSide[o.team], 1.16, h / 2, h], [wallTop[o.team], 1.22, h, 0.16], [wallTop[o.team], 1.2, 0.1, 0.2]]) { const q = new THREE.Mesh(cube, mat); q.scale.set(w, hh, 0.9 + (w - 1.16)); q.position.y = y; q.castShadow = q.receiveShadow = true; c.add(q); } const g = new THREE.Mesh(new THREE.OctahedronGeometry(0.26), wallTop[o.team]); g.scale.z = 2; g.position.y = h * 0.6; c.add(g); m.add(c); });
      else { const c = o.team === 'red' ? '#ff9d8a' : '#8fe0ff', q = new THREE.Mesh(domeGeo, tint(c, 0.22)), r = new THREE.Mesh(ringGeo, tint(c, 0.9)); r.position.y = 0.08; m.add(q, r); m.scale.setScalar(ABILITIES.shield.r); }
      m.position.set(o.x, Math.max(0, sim.ground(o.x, o.z, 0)), o.z); m.rotation.y = o.yaw; scene.add(m); view.things.set(o.id, m);
    }
    const age = life - o.t, out = Math.min(1, o.t * 3);
    if (o.k === 'wall') m.children.forEach((c, i) => { c.scale.y = clamp((age - i * 0.06) * 6, 0.01, 1) * Math.max(0.01, out); }); else { m.scale.setScalar(ABILITIES.shield.r * Math.min(1, age * 5 + 0.1)); m.children[0].material.opacity = (0.2 + Math.sin(clock * 5) * 0.05) * out; m.children[1].material.opacity = 0.9 * out; }
  }
}
function showUse({ f, x, z, yaw }) {
  if (f.ab === 'pulse') for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(ringGeo, tint('#a66bff', 0)); m.position.set(x, 0.3 + i * 0.35 + f.y, z); effectAt(m, 0.75, (q, k) => { const t = clamp(k * 1.5 - i * 0.18, 0, 1); q.scale.setScalar(0.5 + t * ABILITIES.pulse.r); q.material.opacity = t ? 0.95 * (1 - t) : 0; }); }
  if (f.ab === 'dash') for (let i = 0; i < 9; i++) { const m = new THREE.Mesh(cube, tint(i % 2 ? '#ffffff' : '#7fd8ff', 0.8)), s = (Math.random() - 0.5) * 1.1, l = 2 + Math.random() * 3; m.scale.set(0.05, 0.05, l); m.position.set(x + Math.cos(yaw) * s + Math.sin(yaw) * (l / 2 + i * 0.4), f.y + 0.3 + Math.random() * 1.7, z - Math.sin(yaw) * s + Math.cos(yaw) * (l / 2 + i * 0.4)); m.rotation.y = yaw; effectAt(m, 0.45, (q, k) => { q.material.opacity = 0.8 * (1 - k); }); }
}
// ---------- trails from the shop ----------
const RAIN = ['#ff5a4d', '#ff9a2e', '#ffe04a', '#5fd66a', '#4aa8ff', '#a06bff'];
function leaveTrail(id, x, y, z, yaw, dt, who, drift = 0) {
  if (id === 'none' || (who.trailT = (who.trailT || 0) + dt) < (id === 'rainbow' ? 0.035 : 0.06)) return; who.trailT = 0; const bx = -Math.sin(yaw), bz = -Math.cos(yaw), r = () => Math.random() - 0.5;
  if (id === 'rainbow') { RAIN.forEach((c, i) => { const m = new THREE.Mesh(cube, new THREE.MeshBasicMaterial({ color: c, transparent: true, depthWrite: false })); m.scale.set(0.12, 0.05, 0.62); m.rotation.y = yaw; const s = (i - 2.5) * 0.12; m.position.set(x + bx * 0.5 + bz * s, y + 0.25, z + bz * 0.5 - bx * s); effectAt(m, 0.55, (q, k, dt) => { q.position.x += bx * drift * dt; q.position.z += bz * drift * dt; q.material.opacity = 0.9 * (1 - k); }); }); return; }
  const m = id === 'stars' ? new THREE.Mesh(starGeo, new THREE.MeshBasicMaterial({ color: ['#ffe35a', '#fff6c9', '#ffc21f'][Math.floor(Math.random() * 3)], side: THREE.DoubleSide, transparent: true })) : id === 'fire' ? new THREE.Mesh(orbGeo, flash(Math.random() < 0.5 ? '#ff7a1f' : '#ffc23a', 0.9)) : new THREE.Mesh(orbGeo, new THREE.MeshBasicMaterial({ color: '#bfefff', transparent: true, depthWrite: false }));
  m.position.set(x + bx * 0.4 + r() * 0.5, y + 0.2 + Math.random() * 0.7, z + bz * 0.4 + r() * 0.5); const s = (id === 'stars' ? 0.16 : id === 'fire' ? 0.2 : 0.11) * (0.7 + Math.random() * 0.7), up = id === 'stars' ? 0.5 : 1.4;
  effectAt(m, 0.8, (q, k, dt) => { q.position.x += bx * drift * dt; q.position.z += bz * drift * dt; q.position.y += up * dt; q.rotation.y += dt * 5; q.scale.setScalar(Math.max(0.001, s * (id === 'bubbles' ? 1 : 1 - k))); q.material.opacity = id === 'bubbles' ? 0.65 * (1 - k) : 1 - k * 0.6; });
}
const starGeo = (() => { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5, r = i % 2 ? 0.45 : 1; s[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r); } return new THREE.ShapeGeometry(s); })();
function clearMatch() { rally?.dispose(); if (rally) worldId = ''; rally = race = null; clearEnd(); if (view) { scene.remove(view.g); view.men.forEach(m => m.dispose()); view.shots.forEach(m => scene.remove(m)); view.things.forEach(m => scene.remove(m)); } view = null; fx.splice(0).forEach(f => scene.remove(f.m)); sparks.splice(0).forEach(s => scene.remove(s.m)); }
function start(t, saved) {
  const lvl = Math.max(1, Wallet.level(played)), kit = { ab: Wallet.ability, look: Wallet.look, level: setup.level }; team = t; trying = null;
  if (!saved && setup.mode === 'cup' && !cup) { cup = { results: [] }; showCup(); return; }
  if (!saved && setup.mode === 'rally') { startRally(t, lvl); return; }
  sim = new Sim(t, saved, played, lvl, cup ? { ...cupMatch(), ...kit } : { mode: setup.mode, map: setup.map, size: setup.size, ...kit });
  if (cup && !saved && cup.results.length > 2) for (const f of sim.fighters) if (f.team !== t) f.lvl = Math.max(2, f.lvl); // tougher rivals in the final
  begin(saved);
}
// ---------- tournament ----------
let cup = null; const CUPS = [{ mode: 'towers', map: 'sky' }, { mode: 'siege', map: 'river' }, { mode: 'king', map: 'temple' }], FINAL = { mode: 'towers', map: 'temple' };
const cupWins = () => cup.results.slice(0, 3).filter(r => r === 1).length, cupLost = () => cup.results.slice(0, 3).filter(r => r === 0).length;
const cupMatch = () => (cup.results.length > 2 ? FINAL : CUPS[cup.results.length]);
function showCup() {
  const out = cupLost() > 1, final = cupWins() > 1, R = cup.results; if (final) while (R.length < 3) R.push(-1); // two wins: straight to the final
  $('cT').textContent = out ? 'Tournament over' : final ? 'Grand final!' : 'Qualifiers';
  $('cB').innerHTML = [0, 1, 2, 3].map(i => { const m = i > 2 ? FINAL : CUPS[i], r = R[i], now = !out && i === (final ? 3 : R.length); return `<div class="${r === 1 ? 'have' : r === 0 ? 'lost' : now ? 'next' : r === -1 ? 'skip' : ''}"><b>${i > 2 ? 'Final' : '0' + (i + 1)}</b>${icon(r === 1 ? 'check' : r === 0 ? 'x' : i > 2 ? 'trophy' : MODEI[m.mode])}<span>${MODES[m.mode].name}</span></div>`; }).join('');
  $('cL').textContent = `${LEVELS[setup.level].name}: ${prize(setup.level, played)} coins a win`; $('cP').textContent = out ? 'Two losses and you are out. Every champion lost a few first.' : `${final ? 'Win this one and the trophy is yours.' : cupLost() ? 'One loss already. Win the rest!' : 'Win two of three to reach the final.'} Next: ${MODES[cupMatch().mode].name} on ${MAPS[cupMatch().map].name}.`;
  $('cGo').lastElementChild.textContent = out ? 'Start again' : 'Play match'; $('menu').hidden = true; $('end').hidden = true; $('cup').hidden = false;
}
// ---------- rally ----------
let race = null, rally = null;
function startRally(t, lvl) {
  clearMatch(); world?.userData.dispose(); world = null; worldId = 'rally'; menuSet.visible = false; race = new Race(Wallet.car, true, LEVELS[setup.level].pace); race.level = setup.level;
  rally = makeRally({ scene, hemi, sun, sky: (c, f) => setSky(scene, c, f), makeCastle, makeMan, pose, team: t, look: Wallet.look, cls: played, lvl, race }); mode = 'play'; camera.clearViewOffset(); resize(); view = null; sim = null;
  $('score').innerHTML = `<div class="team pts box plain">Place<b id="rP"></b></div><div class="team pts box plain">Lap<b id="rL"></b></div><div class="team pts box plain">Time<b id="rT"></b></div>`;
  $('hitI').setAttribute('href', '#i-flame'); $('hitT').textContent = 'Boost'; $('where').textContent = `Fort Rally, ${LEVELS[race.level].name}`; for (const id of ['menu', 'pause', 'end', 'cup', 'online']) $(id).hidden = true;
  $('hud').hidden = false; document.body.classList.add('racing'); $('gems').hidden = false; $('heal').hidden = $('cap').hidden = $('rush').hidden = true; $('hurt').style.opacity = 0; $('wet').style.opacity = 0; held.clear(); stick.x = stick.z = 0; wantHit = wantJump = wantUse = false; $('keys').style.opacity = 1; $('keys').innerHTML = KEYS.rally; note('Get ready!');
}
const nth = n => n + (['', 'st', 'nd', 'rd'][n] || 'th');
function rallyFrame(dt) {
  const me = race.player;
  if (mode === 'play') {
    let x = stick.x, z = stick.z; for (const k of held) if (MOVE[k]) { x += MOVE[k][0]; z += MOVE[k][1]; }
    me.in.steer = clamp(-x, -1, 1); me.in.brake = z < -0.6; if (wantHit || wantJump || wantUse) me.in.boost = true; wantHit = wantJump = wantUse = false;
    for (let n = Math.max(1, Math.round(dt * 60)), i = 0; i < n; i++) race.step(dt / n);
  }
  for (const e of race.events.splice(0)) {
    if (e.t === 'count') { note(String(e.n)); beep(440, 0.2, 'triangle', 0.14); } if (e.t === 'go') { note('Go!'); beep(880, 0.5, 'triangle', 0.16); }
    if (e.t === 'smash') { burst(e.w.x, 1.5, e.w.z, '#d8443c', 9); burst(e.w.x, 1.5, e.w.z, '#f2b91f', 9); if (e.c === me) { beep(150, 0.3, 'square', 0.1, 50); note(me.boost > 0 ? 'Smash!' : 'Crash!'); } }
    if (e.c !== me && e.t !== 'bump') continue;
    if (e.t === 'gem') { burst(e.g.x, 1.2, e.g.z, '#c9a8ff', 3); beep(780 + me.gems * 25, 0.12, 'triangle', 0.08); if (me.gems === CAR[me.kind].boost) note('Boost ready!'); } if (e.t === 'boost') { beep(200, 0.8, 'sawtooth', 0.07, 700); } if (e.t === 'bump') beep(120, 0.12, 'square', 0.06, 70);
    if (e.t === 'lap' && me.lap < LAPS) { note(me.lap === LAPS - 1 ? 'Last lap!' : `Lap ${me.lap + 1}`); tune([523, 659], 0.1); } if (e.t === 'finish') { note(`You came ${nth(me.place)}!`); }
  }
  rally.update(mode === 'play' ? dt : 0, clock, camera); stepFx(dt); noteT -= dt; if (noteT <= 0) $('note').classList.remove('on'); if (race.time > 8) $('keys').style.opacity = 0;
  $('rP').textContent = nth(me.place); $('rL').textContent = `${clamp(me.lap + 1, 1, LAPS)} / ${LAPS}`; $('rT').textContent = mmss(Math.max(0, me.done || race.time)); const need = CAR[me.kind].boost;
  $('gems').lastElementChild.textContent = me.gems >= need ? `${me.gems}: press Boost!` : `${me.gems} / ${need}`; $('gems').classList.toggle('gold', me.gems >= need); $('hit').classList.toggle('dim', me.gems < need);
  if (race.over && mode === 'play') finishRally();
}
const mmss = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
// Coins for a win: set by the difficulty, plus whatever a Banker adds.
const prize = (level, cls, lvl = Math.max(1, Wallet.level(cls))) => (LEVELS[level] || LEVELS.easy).coins + stats(cls, lvl).coins - LEVELS.easy.coins;
function finishRally() {
  const me = race.player, best = [...race.cars].sort((a, b) => a.place - b.place).slice(0, 3), pay = Math.round(prize(race.level, played) * ([0, 1, 0.5, 0.25][me.place] || 0)); mode = 'end'; document.exitPointerLock?.();
  $('eT').textContent = me.place === 1 ? 'You won the race!' : `You came ${nth(me.place)}`; $('eT').style.color = me.place === 1 ? '#b57a00' : ''; $('eP').textContent = me.place === 1 ? 'First across the line.' : me.place < 4 ? 'A place on the podium.' : 'The top three get coins. Save your gems for a boost near the end.';
  $('eS').innerHTML = `<span><b>${mmss(me.done)}</b>your time</span><span><b>${me.got}</b>gems</span><span><b>${nth(me.place)}</b>of ${race.cars.length}</span>`;
  const men = best.map((c, i) => ({ team: c.me ? team : c.id % 2 ? 'blue' : 'red', cls: c.me ? played : ['knight', 'speedster', 'attacker', 'knight', 'speedster'][c.id % 5], look: c.me ? Wallet.look : c.id % 4, x: [0, -1.55, 1.55][i], y: [1, 0.65, 0.4][i], step: i + 1 }));
  clearMatch(); endScene(men, me.place === 1, false); reward(pay, me.place === 1 ? 50 : 25); $('hud').hidden = true; document.body.classList.remove('racing'); $('gems').hidden = true;
  $('bAgain').lastElementChild.textContent = 'Race again'; $('bSwap').lastElementChild.textContent = 'Main menu'; $('end').hidden = false; tune(me.place < 4 ? [523, 659, 784, 1047] : [392, 349, 311], 0.16);
}
function reward(coins, xp, cups = 0) { // pays the player and says so
  const was = rank(Wallet.xp).level; Wallet.earn(coins, xp, cups); const now = rank(Wallet.xp); $('eC').hidden = !coins; $('eC').lastElementChild.textContent = `You earned ${coins} coins`; $('eR').hidden = now.level === was; $('eR').textContent = `Rank up! You are now ${now.name}, level ${now.level}.`;
}
// ---------- the scene behind the result: your team on the title stage, or a podium ----------
let endSet = null; const endMen = [];
function clearEnd() { if (!endSet) return; scene.remove(endSet); endMen.splice(0).forEach(m => m.dispose()); endSet = null; }
const paperBits = (() => { const m = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.09, 0.14), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), 170), c = new THREE.Color(); for (let i = 0; i < 170; i++) m.setColorAt(i, c.set(['#f5c542', '#d8443c', '#3f7fd8', '#4fb35a', '#f07fb0', '#ffffff'][i % 6])); m.frustumCulled = false; m.visible = false; scene.add(m); return m; })();
function endScene(men, happy, trophy) {
  clearEnd(); showMap(setup.map, true); world.userData.field.visible = false; menuSet.visible = true; hero.root.visible = false; plinth.visible = false; endSet = new THREE.Group(); scene.add(endSet);
  for (const m of men) {
    const q = makeMan(m.team, false, true, m.cls, m.lvl || 1, m.look); q.cheer = happy || !!m.step; q.root.position.set(m.x, (m.y || 0) + (trophy && m.z > 0.5 ? 0.3 : 0), m.z || 0); q.root.rotation.y = -m.x * 0.12; endSet.add(q.root); endMen.push(q);
    if (m.step) { const b = new THREE.Mesh(new THREE.BoxGeometry(1.5, m.y, 1.3), new THREE.MeshStandardMaterial({ color: ['', '#f2b733', '#c3ccd6', '#c9824a'][m.step], roughness: 0.4, metalness: 0.4 })); b.position.set(m.x, m.y / 2, 0); b.castShadow = b.receiveShadow = true; endSet.add(b); }
  }
  if (trophy) { const g = new THREE.Group(), gold = new THREE.MeshStandardMaterial({ color: '#f5bd35', roughness: 0.18, metalness: 0.95 }), add = (geo, x, y) => { const q = new THREE.Mesh(geo, gold); q.position.set(x, y, 0); q.castShadow = true; g.add(q); };
    add(new THREE.LatheGeometry([[0, 0], [0.34, 0], [0.34, 0.1], [0.14, 0.18], [0.09, 0.4], [0.16, 0.5], [0.4, 0.68], [0.52, 1.0], [0.55, 1.35], [0.5, 1.35], [0.45, 1.0], [0, 0.7]].map(p => new THREE.Vector2(...p)), 40), 0, 0); for (const s of [-1, 1]) add(new THREE.TorusGeometry(0.24, 0.045, 10, 30), s * 0.6, 1.05); g.position.set(men[0].x, 0.05, 1.5); g.scale.setScalar(0.85); g.name = 'cup'; endSet.add(g); }
  paperBits.visible = happy; fit.w = men.length > 3 ? 5.9 : 5; fit.h = 3.7; fit.y = 1.65;
}
function addMan(f) {
  const you = f === sim.player, m = makeMan(f.team, you, false, f.cls, f.lvl, f.look && (you || f.look !== PLAIN) ? f.look : you ? 0 : (f.slot + (f.team === 'red' ? 0 : 2)) % 4); m.key = manKey(f); if (online && f.owner && !you) m.root.add(nameTag(f.name)); return m;
}
const manKey = f => [f.cls, f.lvl, f === sim.player, f.owner ? f.name : '', f.look].join();
function nameTag(text) {
  const c = document.createElement('canvas'); c.width = 384; c.height = 72; const g = c.getContext('2d');
  g.font = '800 46px "Alegreya Sans",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 9; g.lineJoin = 'round'; g.strokeStyle = '#2a1a12'; g.strokeText(text, 192, 38, 370); g.fillStyle = '#fff'; g.fillText(text, 192, 38, 370);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthWrite: false })); s.scale.set(2, 0.375, 1); s.position.y = 2.42; return s;
}
function begin(saved) {
  clearMatch(); showMap(sim.map, false, sim.size); paperBits.visible = false;
  const g = new THREE.Group(); view = { g, men: [], castles: [], shots: new Map(), things: new Map() };
  if (saved) for (const f of sim.fighters) { f.cls ??= 'knight'; f.lvl ??= 1; f.healed ??= 0; f.swc ??= 0; f.sp ??= 0; f.ab ??= 'dash'; f.acd ??= 0; f.uses ??= 0; f.px ??= 0; f.pz ??= 0; f.look ??= ''; }
  for (const f of sim.fighters) { const m = addMan(f); g.add(m.root); view.men.push(m); }
  for (const c of sim.castles) {
    const m = c.tower ? makeTower() : makeCastle(c.team), R = c.ring ?? CFG.ring; m.position.x = c.x; m.position.z = c.z; m.rotation.y = c.team === 'red' ? Math.PI / 2 : -Math.PI / 2; g.add(m);
    if (c.goal === false) { view.castles.push({ m }); continue; }
    const flat = (r0, r1, color, op, y) => { const r = new THREE.Mesh(new THREE.RingGeometry(r0, r1, ARC, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: op, depthWrite: false })); r.position.set(c.x, y, c.z); g.add(r); return r; };
    const zone = flat(0.1, R - 0.6, c.team ? RGB[c.team] : '#f5c542', 0.2, 0.03), edge = flat(R - 0.6, R, '#fff6df', 0.9, 0.04), arc = flat(R - 0.75, R + 0.15, RGB[c.team === 'red' ? 'blue' : 'red'], 1, 0.05);
    view.castles.push({ m, zone, edge, arc });
  }
  scene.add(g); menuSet.visible = false; world.userData.field.visible = true; mode = 'play'; camera.clearViewOffset(); resize();
  $('hitI').setAttribute('href', '#i-' + ICON[sim.player.cls]); $('hitT').textContent = { archer: 'Shoot', wizard: 'Magic' }[sim.player.cls] || 'Attack';
  yaw = sim.player.yaw; pitch = 0.3; lastLook = -9; fresh = true;
  $('abiI').setAttribute('href', '#i-' + ABI[sim.player.ab]); $('abiT').textContent = ABILITIES[sim.player.ab].name; $('where').textContent = MAPS[sim.map].name + (online ? '' : `, ${(LEVELS[sim.level] || LEVELS.easy).name}`); $('keys').innerHTML = KEYS.play; $('gems').hidden = true; $('hit').classList.remove('dim'); document.body.classList.remove('racing');
  if (sim.mode !== 'collect') $('score').innerHTML = [team, team === 'red' ? 'blue' : 'red'].map((t, i) => `<div class="team pts box ${t}">${i ? 'Them' : 'You'}<b id="pt-${t}">0</b></div>`).join(MODES[sim.mode].limit ? '<div class="team pts box plain" id="clock">Time<b></b></div>' : '');
  else $('score').innerHTML = [team === 'red' ? 'blue' : 'red', team].map((t, i) => `<div class="team box ${t}">${i ? 'Protect' : 'Collect'}<div>${sim.castles.filter(c => c.team === t).map(c => { const n = sim.castles.indexOf(c); return `<svg viewBox="0 0 32 32"><defs><clipPath id="k${n}"><path d="M3 29V9h4v3h3V9h3l3-6 3 6h3v3h3V9h4v20z"/></clipPath></defs><g clip-path="url(#k${n})"><path fill="${t === 'red' ? '#7d1420' : '#152f7a'}" d="M0 0h32v32H0z"/><path id="f${n}" fill="#f5c542" d="M0 0h32v32H0z"/></g></svg>`; }).join('')}</div></div>`).join('');
  for (const id of ['menu', 'pause', 'end', 'online', 'cup']) $(id).hidden = true;
  $('hud').hidden = false; held.clear(); stick.x = stick.z = 0; wantHit = wantJump = wantUse = false;
  $('keys').style.opacity = 1;
  if (!saved) note(sim.mode === 'towers' ? 'Capture the towers!' : sim.mode === 'siege' ? 'Break their home tower!' : sim.mode === 'king' ? 'Hold the golden castle!' : sim.mode === 'battle' ? `First to ${MODES.battle.goal} wins!` : `Collect the ${team === 'red' ? 'blue' : 'red'} castles`);
}
let noteT = 0;
function note(s) { $('note').textContent = s; $('note').classList.add('on'); noteT = 2.4; }
function pause(on) {
  if (online && mode === 'play') { // other people are playing, so the match carries on
    $('pInfo').textContent = MODES[sim.mode].how + ' The match keeps going while this is open.'; $('pause').hidden = !on; if (on) document.exitPointerLock?.(); return;
  }
  if (on && mode === 'play') {
    mode = 'pause'; document.exitPointerLock?.();
    $('pInfo').textContent = race ? GAMES.rally.how : MODES[sim.mode].how + (sim.mode === 'collect' ? ` It takes you ${stats(sim.player.cls, sim.player.lvl).collect} seconds.` : '') + (sim.mode !== 'collect' ? '' : ' If a rival is in the circle too, it stops until you beat them.');
    $('pause').hidden = false;
  } else if (!on && mode === 'pause') { mode = 'play'; $('pause').hidden = true; }
}
function toMenu() { cup = null; $('cup').hidden = true; document.body.classList.remove('racing'); $('gems').hidden = true; if (online) { online = false; net.leave(); } clearMatch(); sim = null; mode = 'menu'; stageBack(); shop(); $('hud').hidden = $('pause').hidden = $('end').hidden = true; $('menu').hidden = false; panel('home'); }
const stageBack = () => { menuSet.visible = hero.root.visible = plinth.visible = true; paperBits.visible = false; Object.assign(fit, BODY); showMap(setup.map, true); world.userData.field.visible = false; };
function finish(pay) {
  mode = 'end'; document.exitPointerLock?.();
  const won = sim.winner === team, me = sim.player, s = Math.round(sim.time);
  $('eT').textContent = won ? 'You won!' : `${sim.winner === 'red' ? 'Red' : 'Blue'} wins`; $('eT').style.color = RGB[sim.winner];
  $('eP').textContent = sim.mode === 'king' ? `${won ? 'Your team' : 'The other team'} held the golden castle to ${MODES.king.goal} points.` : sim.mode === 'towers' ? `${won ? 'Your team' : 'The other team'} held ${sim.score[sim.winner]} of the five towers${sim.score.red === sim.score.blue ? ' and beat more rivals' : ''}.` : sim.mode === 'siege' ? (won ? 'Their home tower took the most damage.' : 'Your home tower took the most damage.') : sim.mode === 'battle' ? `${won ? 'Your team' : 'The other team'} beat ${MODES.battle.goal} rivals first.`
    : won ? 'Your team collected all three castles.' : 'They collected all three of your castles.';
  const n = sim.castles.filter(c => c.team !== team && c.collected).length;
  $('eS').innerHTML = `${sim.mode === 'collect' ? `<span><b>${n}</b>castles collected</span>` : `<span><b>${Math.floor(sim.score[team])}${sim.mode === 'siege' ? '%' : ''}</b>${{ towers: 'towers held', siege: 'damage done' }[sim.mode] || 'team score'}</span>`}<span><b>${me.kills}</b>rivals you beat</span><span><b>${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}</b>match time</span>`;
  const champion = cup && won && cup.results.length > 2, coins = prize(online ? 'easy' : sim.level, me.cls, me.lvl) + (champion ? 60 : 0);
  if (pay) reward(won ? coins : 0, won ? 50 : 20, champion ? 1 : 0); else { $('eC').hidden = !won; $('eC').lastElementChild.textContent = `You earned ${coins} coins`; $('eR').hidden = true; }
  if (cup) { cup.results.push(won ? 1 : 0); if (cup.results.length > 3) { $('eT').textContent = champion ? 'Champions!' : 'Second place'; $('eP').textContent = champion ? 'You won the whole tournament. The trophy is yours.' : 'So close! You made it all the way to the final.'; } }
  if (me.healed >= 1) $('eP').textContent += ` You healed ${Math.round(me.healed)} health.`;
  $('bAgain').lastElementChild.textContent = online ? 'Back to the waiting room' : cup ? (cup.results.length > 3 ? 'New tournament' : 'Next') : 'Play again'; $('bSwap').lastElementChild.textContent = online ? 'Leave online game' : 'Main menu';
  const mates = sim.fighters.filter(f => f.team === team && f !== me).slice(0, 3); $('hud').hidden = true; const S = sim; clearMatch(); sim = S;
  endScene([{ f: me, x: 0, z: 0.75 }, ...mates.map((f, i) => ({ f, x: [-1.3, 1.3, -2.45, 2.45, 0][i], z: [0, 0, -0.4, -0.4, -1.4][i] }))].map(({ f, x, z }) => ({ team, cls: f.cls, lvl: f.lvl, look: f.look && (f === me || f.look !== PLAIN) ? f.look : f === me ? 0 : (f.slot + (team === 'red' ? 0 : 2)) % 4, x: x + (mates.length === 3 ? 0.55 : 0), z })), won, champion);
  $('pause').hidden = true; $('end').hidden = false; tune(won ? [523, 659, 784, 1047] : [392, 349, 311, 262], 0.16);
}

// ---------- online ----------
let net = null, online = false, netState = 'wait';
const el = (tag, text, cls) => { const e = document.createElement(tag); if (text) e.textContent = text; if (cls) e.className = cls; return e; };
const inApp = !!globalThis.CASTLE_SERVER; // the Android app: our own server, and ready-made names only
let nick = ''; try { nick = localStorage.getItem('castle-clash-name') || ''; } catch { /* ask again */ }
if (!nick || (inApp && !allowed(nick))) nick = madeUp();
const setNick = n => { nick = $('oName').value = cleanName(n); try { localStorage.setItem('castle-clash-name', nick); } catch { /* not remembered */ } };
nick = $('oName').value = cleanName(nick); $('oName').onchange = () => setNick($('oName').value);
$('oName').readOnly = inApp; $('oDice').hidden = !inApp; $('oDice').onclick = () => { audio(); let n; do n = madeUp(); while (n === nick); setNick(n); };
$('oCode').oninput = () => { $('oCode').value = cleanCode($('oCode').value); };
(async () => {
  let room = null; try { room = inApp ? CastleRelay(CASTLE_SERVER) : window.claude?.use ? await window.claude.use('room') : null; } catch { /* stays null */ }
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
  $('oSetup').hidden = !net.host; if (net.setup) for (const [id, v] of [['oMode', net.setup.mode], ['oMap', net.setup.map]]) for (const b of $(id).children) b.setAttribute('aria-pressed', b.dataset.k === v);
  $('oStart').hidden = !net.host; $('oStart').lastElementChild.textContent = P.length > 1 ? `Start with ${P.length} players` : 'Start';
  const boss = !net.host && net.hostInfo && P.find(p => p.peer === net.hostInfo.peer);
  $('oMsg').textContent = !found ? `Nobody is in game ${net.code} yet. Check the code, or wait for your friend.` : net.host ? '' : net.phase === 'play' ? 'A match is on. You will join as soon as there is a free place.' : `${MODES[net.setup.mode].name} on ${MAPS[net.setup.map].name}. Waiting for ${boss ? boss.name : 'the host'} to start.`;
}
async function goOnline(code, make) {
  audio(); $('oName').onchange(); $('oMsg').textContent = 'Connecting…'; $('oNew').disabled = $('oJoin').disabled = true;
  try { await net.open(code, { name: nick, cls: played, lvl: Math.max(1, Wallet.level(played)), team: setup.team, ab: Wallet.ability, look: Wallet.look }, make ? { mode: MODES[setup.mode] ? setup.mode : 'towers', map: setup.map } : null); }
  catch (e) { await net.leave(); showOnline(); $('oMsg').textContent = e?.why === 'full' ? 'That game is full. 8 people can play at once.' : inApp ? 'That did not connect. Check your internet and try again.' : 'That did not connect. Please try again.'; return; }
  if (!make) { // join the smaller team
    setTimeout(() => { if (!net.on || net.sim) return; const o = net.players().filter(p => p.peer !== net.me), r = o.filter(p => p.team === 'red').length; if (r * 2 > o.length) net.setWho({ team: 'blue' }); }, 900);
  }
  showOnline();
}
for (const [id, key, list] of [['oMode', 'mode', MODES], ['oMap', 'map', MAPS]]) for (const k in list) { const b = el('button'); b.dataset.k = k; b.innerHTML = (key === 'map' ? `<img alt="" src="img/map-${k}.webp">` : icon(MODEI[k])) + list[k].name; b.onclick = () => net.setSetup({ [key]: k }); $(id).append(b); }
$('bOnline').onclick = () => { audio(); $('oMsg').textContent = ''; showOnline(); };
$('oNew').onclick = () => goOnline('', true);
$('oForm').onsubmit = e => { e.preventDefault(); if ($('oCode').value.length === 4) goOnline($('oCode').value); else $('oMsg').textContent = 'The code is 4 letters.'; };
$('oSwap').onclick = () => net.setWho({ team: net.who.team === 'red' ? 'blue' : 'red' });
$('oStart').onclick = () => { audio(); net.start(); };
$('oBack').onclick = async () => { if (net?.on) { await net.leave(); online = false; $('oMsg').textContent = ''; showOnline(); } else { $('online').hidden = true; $('menu').hidden = false; shop(); } };

// ---------- sound ----------
let ac = null, muted = false;
const audio = () => { try { if (!ac) { ac = new AudioContext(); Music.setup(ac); } if (!document.hidden) ac.resume(); } catch { /* no sound */ } };
function beep(f, d, type = 'triangle', v = 0.12, to = f, at = 0) {
  if (!ac || muted) return; const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + at;
  o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + d);
  g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + d); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d);
}
setInterval(() => { if (!document.hidden) Music.play(mode === 'play' ? 'match' : mode === 'menu' ? 'menu' : ''); }, 200);
for (const n of ['pointerup', 'keydown']) addEventListener(n, () => { if (ac?.state !== 'running') audio(); }); // browsers want a tap before any sound
document.addEventListener('visibilitychange', () => { if (document.hidden) ac?.suspend(); else if (ac) audio(); });
const tune = (n, gap) => n.forEach((f, i) => beep(f, 0.35, 'triangle', 0.14, f, i * gap));

function handle(e) {
  const me = sim.player, near = f => Math.hypot(f.x - me.x, f.z - me.z) < 18;
  if (e.t === 'swing') {
    const k = stats(e.f.cls, e.f.lvl); if (near(e.f)) { if (k.splash) beep(300, 0.3, 'sine', 0.06, 900); else if (k.range) beep(900, 0.1, 'triangle', 0.05, 220); else beep(520, 0.12, 'sawtooth', e.f === me ? 0.04 : 0.015, 160); }
    if (!k.range && near(e.f)) { const f = e.f, m = new THREE.Mesh(trailGeo, flash(f.lvl >= 3 ? '#ffd873' : '#ffffff', 0)); m.material.vertexColors = true; m.rotation.order = 'YXZ'; effectAt(m, 0.4, (q, t) => { q.position.set(f.x, f.y + 1.25, f.z); q.rotation.set(-Math.PI / 2 + 0.5, f.yaw - Math.PI / 2, 0); q.rotation.set(0.35, f.yaw - Math.PI / 2 + 0.2, 0.25 - t * 0.6); q.material.opacity = t > 0.3 ? Math.max(0, 0.75 - Math.abs(t - 0.52) * 2.6) : 0; }); }
  }
  if (e.t === 'land' && e.s.magic) { const s = e.s; if (near(s)) beep(160, 0.35, 'sawtooth', 0.06, 50); burst(s.x, s.y, s.z, '#8fe0ff', 10); for (const [geo, c, y] of [[ringGeo, RGB[s.f.team], 0.12], [orbGeo, '#8fe0ff', s.y]]) { const m = new THREE.Mesh(geo, flash(c, 0.7)); m.position.set(s.x, y, s.z); effectAt(m, 0.45, (q, k) => { q.scale.setScalar(s.k.splash * (geo === ringGeo ? 1 : 0.6) * (0.25 + 0.75 * Math.sqrt(k))); q.material.opacity = (geo === ringGeo ? 0.8 : 0.28) * (1 - k); }); } }
  if (e.t === 'use') { showUse(e); if (near(e)) { const s = { dash: [300, 0.25, 'sawtooth', 0.05, 1100], build: [140, 0.35, 'square', 0.07, 320], shield: [420, 0.6, 'sine', 0.09, 840], pulse: [700, 0.6, 'sawtooth', 0.06, 90] }[e.f.ab]; beep(...s); } }
  if (e.t === 'safe' && near(e.o)) pop('Safe', '#9be8ff', e.o.x, 2.3 + e.o.y, e.o.z);
  if (e.t === 'pad' && near(e.f)) { beep(300, 0.4, 'triangle', 0.1, 1200); burst(e.f.x, 0.4, e.f.z, '#7fe6ff', 10); }
  if (e.t === 'fell') { if (e.f === me) { note('Whoops! Back soon…'); beep(500, 0.7, 'triangle', 0.1, 80); } }
  if (e.t === 'switch') { const q = sim.land.switches[e.i]; burst(q.x, 1, q.z, '#ffd34d', 24); note(e.team === team ? 'Rush! Faster and double collecting' : 'They hit the switch!'); tune(e.team === team ? [523, 784, 1047] : [330, 262], 0.09); }
  if (e.t === 'extra') { note('It is a draw: next one wins!'); tune([660, 660, 880], 0.12); }
  if (e.t === 'smash') { const c = e.c; if (Math.random() < 0.5) burst(c.x + (Math.random() - 0.5) * 3, 2 + Math.random() * 3, c.z + (Math.random() - 0.5) * 3, '#cfc6bd', 4); if (e.n && near(c)) pop(String(Math.round(e.n)), '#ffe08a', c.x, 5, c.z); if (near(c)) beep(110, 0.15, 'square', 0.07, 60); }
  if (e.t === 'jump') beep(260, 0.15, 'triangle', 0.06, 480);
  if (e.t === 'hit') { if (e.n && near(e.o)) pop(String(Math.max(1, Math.round(e.n))), e.o === me ? '#ff8d7a' : '#fff', e.o.x, 2.3 + e.o.y, e.o.z); burst(e.o.x, 1.3 + e.o.y, e.o.z, '#fff1b8', 5); if (near(e.o)) beep(190, 0.14, 'square', 0.07, 70); if (e.o === me) { shake = 0.25; $('hurt').style.opacity = 0.75; } }
  if (e.t === 'defeat') {
    burst(e.o.x, 1, e.o.z, RGB[e.o.team], 16);
    if (e.f === me) { note(`You beat ${e.o.name}!`); tune([660, 880], 0.08); }
    if (e.o === me) { note(`${e.f.name} beat you. Back in ${CFG.respawn}…`); beep(300, 0.6, 'sawtooth', 0.08, 60); }
  }
  if (e.t === 'spawn' && e.f === me) { yaw = me.yaw; fresh = true; }
  if (e.t === 'alarm' && e.c.team === team) { note(sim.mode === 'siege' ? 'Your home tower is under attack!' : 'Your castle is under attack!'); tune([440, 330, 440, 330], 0.13); }
  if (e.t === 'alarm' && e.c.tower && !e.c.team && e.c.holder === team) { note('They are taking a tower!'); beep(440, 0.2, 'triangle', 0.1, 330); }
  if (e.t === 'collected' && e.c.tower) { burst(e.c.x, 5, e.c.z, '#f5c542', 50); burst(e.c.x, 3, e.c.z, '#cfc6bd', 40); note(e.c.team === team ? 'Your home tower fell!' : 'Their home tower fell!'); }
  else if (e.t === 'collected') { burst(e.c.x, 10, e.c.z, '#f5c542', 40); note(e.c.team === team ? 'They collected one of your castles' : 'Castle collected!'); tune(e.c.team === team ? [330, 262] : [523, 659, 784], 0.12); }
  if (e.t === 'taken' && e.c.tower) { burst(e.c.x, 6, e.c.z, RGB[e.c.holder], 26); note(e.c.holder === team ? '+1 tower!' : 'They took a tower'); tune(e.c.holder === team ? [523, 659, 880] : [330, 262], 0.1); }
  else if (e.t === 'taken') { burst(0, 14, 0, RGB[e.c.holder], 24); note(e.c.holder === team ? 'Your team holds the castle!' : 'They took the castle!'); tune(e.c.holder === team ? [440, 660] : [330, 262], 0.1); }
  if (e.t === 'win') { view.endIn = 1.6; }
}

// ---------- controls ----------
const held = new Set(), stick = { x: 0, z: 0, id: null, ox: 0, oy: 0 }, look = { id: null, x: 0, y: 0 };
let wantHit = false, wantJump = false, wantUse = false, hitHeld = false, fresh = true;
const MOVE = { KeyW: [0, 1], ArrowUp: [0, 1], KeyS: [0, -1], ArrowDown: [0, -1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] };
addEventListener('keydown', e => {
  if (e.code === 'Escape' && mode === 'menu' && $('home').hidden) { panel('home'); return; }
  if (e.code === 'Escape' || (e.code === 'KeyP' && mode !== 'menu')) { if (!e.repeat) pause(mode === 'play'); return; }
  if (mode !== 'play') return;
  held.add(e.code); if (!e.repeat && e.code === 'Space') wantJump = true; if (e.code === 'KeyF' || e.code === 'KeyJ') wantHit = true; if (!e.repeat && (e.code === 'KeyE' || e.code === 'KeyQ' || e.code === 'ShiftLeft')) wantUse = true;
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
$('jump').addEventListener('pointerdown', () => { wantJump = true; }); $('abi').addEventListener('pointerdown', e => { e.preventDefault(); wantUse = true; });
// ---------- title screen ----------
const effect = (id, lvl) => {
  const s = stats(id, lvl), hits = Math.ceil(100 / s.damage);
  return { knight: `${s.collect} second castles${lvl > 1 ? `, ${s.speed} times speed` : ''}`, medic: `Full heal in ${Math.round(100 / s.heal)} seconds`, attacker: `${s.collect} second castles`,
    speedster: `${s.speed} times speed`, banker: `${s.coins} coins a win`, archer: `${hits} arrows beat a rival`, guardian: `Blocks ${Math.round(100 - s.armor * 100)}% of damage`, wizard: `${hits} blasts beat a group` }[id];
};
function panel(id) {
  for (const p of ['home', 'heroes', 'modes', 'maps', 'design', 'store', 'levels']) $(p).hidden = p !== id;
  trying = null; if (id === 'home' || id === 'design' || id === 'store') picked = played; if (id === 'store') openTab(tab, true); else aimStage(id === 'design' ? 'face' : 'body');
  $('side').scrollTop = 0; shop();
}
const face = (cls, t) => `img/${cls}-${t}.webp`;
for (const id in CLASSES) { const b = document.createElement('button'); b.className = 'hero'; b.id = 'k-' + id; b.innerHTML = `<span class="pic"><img alt=""></span><b>${CLASSES[id].name}</b><i></i>`; b.onclick = () => { audio(); if (picked !== id) { picked = id; dressMenu(true); } shop(); }; $('kinds').append(b); }
function choices(id, key, list, pic, text) {
  for (const k in list) { const b = document.createElement('button'); b.className = 'pick'; b.id = `${id}-${k}`; b.innerHTML = `${pic(k)}<span><h3>${list[k].name}</h3>${text(k)}</span>${icon('check')}`; b.onclick = () => { audio(); setup[key] = k; keep(); if (key === 'map') { showMap(k, true); world.userData.field.visible = false; } panel('home'); }; $(id).append(b); }
}
choices('levels', 'level', LEVELS, k => `<span class="pic ${{ easy: 'green', medium: 'gold', hard: 'red', impossible: 'dark' }[k]}">${icon('lv-' + k)}</span>`, k => `${LEVELS[k].about}<b class="prize">${icon('coin')}${LEVELS[k].coins} a win</b>`);
choices('modes', 'mode', GAMES, k => `<span class="pic ${{ collect: 'red', battle: 'plain', king: 'gold', towers: 'blue', siege: 'plain', rally: 'green', cup: 'gold' }[k]}">${icon(MODEI[k])}</span>`, k => GAMES[k].how);
choices('maps', 'map', MAPS, k => `<span class="pic"><img alt="" src="img/map-${k}.webp"></span>`, k => ({ meadow: 'Wide open grass. No surprises.', snow: 'Frozen ponds make you run faster.', desert: 'Quicksand slows you right down.', sky: 'Floating islands. Do not fall through the gaps!', river: 'Two bridges and a river deep enough to swim in.', temple: 'Jump pads fly you over the gaps. Hit a switch for a team rush.' })[k]);
const keep = () => { try { localStorage.setItem('castle-clash-setup', JSON.stringify(setup)); } catch { /* not remembered */ } };
function shop() {
  if (Wallet.level(picked)) played = picked; if (dressed !== wantLook() || hero.cls !== picked || hero.team !== setup.team) dressMenu();
  { const r = rank(Wallet.xp); $('rank').firstElementChild.textContent = `${r.name} ${r.level}`; $('rank').querySelector('i i').style.transform = `scaleX(${r.part})`; $('cups').hidden = !Wallet.cups; $('cups').lastElementChild.textContent = Wallet.cups; }
  if (!$('design').hidden) showDesign(); if (!$('store').hidden) showStore();
  $('coins').lastElementChild.textContent = Wallet.ready ? Wallet.coins : '…';
  for (const id in CLASSES) {
    const b = $('k-' + id), n = Wallet.level(id), src = face(id, setup.team), im = b.querySelector('img'); if (im.getAttribute('src') !== src) im.src = src;
    b.setAttribute('aria-pressed', id === picked); b.classList.toggle('locked', !n); b.querySelector('i').innerHTML = n ? [1, 2, 3].map(i => `<span class="pip${i <= n ? ' on' : ''}"></span>`).join('') : `${icon('lock')}${CLASSES[id].levels[0].price}`;
    b.setAttribute('aria-label', `${CLASSES[id].name}, ${n ? 'level ' + n : CLASSES[id].levels[0].price + ' coins'}`);
  }
  const c = CLASSES[picked], n = Wallet.level(picked);
  $('tag').firstElementChild.textContent = c.name; $('tag').lastElementChild.textContent = n ? `Level ${n}` : 'Locked';
  const h = $('tHero'), hs = face(played, setup.team); if (h.querySelector('img').getAttribute('src') !== hs) h.querySelector('img').src = hs; h.querySelector('b').textContent = CLASSES[played].name;
  $('tMode').querySelector('use').setAttribute('href', '#i-' + MODEI[setup.mode]); $('tMode').querySelector('b').textContent = GAMES[setup.mode].name; const own = !MODES[setup.mode]; $('tMap').disabled = own; $('tMap').querySelector('img').src = `img/map-${own ? setup.mode : setup.map}.webp`; $('tMap').querySelector('b').textContent = own ? { rally: 'Race track', cup: 'Three maps' }[setup.mode] : MAPS[setup.map].name;
  { const b = $('tLevel'), L = LEVELS[setup.level]; b.dataset.l = setup.level; b.querySelector('use').setAttribute('href', '#i-lv-' + setup.level); b.querySelector('b').textContent = L.name; b.querySelector('small').lastChild.textContent = prize(setup.level, played); b.setAttribute('aria-label', `Difficulty: ${L.name}. A win pays ${prize(setup.level, played)} coins.`); }
  for (const k in SIZES) $('size-' + k).setAttribute('aria-pressed', setup.size === k); $('tMap').querySelector('small').textContent = own ? 'Map' : setup.size === 'big' ? 'Big map' : 'Map';
  for (const [id, k] of [['levels', 'level'], ['modes', 'mode'], ['maps', 'map']]) for (const b of $(id).querySelectorAll('.pick')) b.setAttribute('aria-pressed', b.id === `${id}-${setup[k]}`);
  $('tRed').setAttribute('aria-pressed', setup.team === 'red'); $('tBlue').setAttribute('aria-pressed', setup.team === 'blue');
  $('about').innerHTML = `${icon(ICON[picked])}<b>${c.name}</b><span>${c.about}</span>`;
  c.levels.forEach((l, i) => { const e = $('lv').children[i]; e.className = i < n ? 'have' : i === n ? 'next' : ''; e.children[0].textContent = `Level ${i + 1}`; e.children[1].textContent = effect(picked, i + 1); e.children[2].innerHTML = i < n ? icon('check') : `${icon('coin')}${l.price}`; });
  const next = c.levels[n], short = next ? next.price - Wallet.coins : 0, can = next && Wallet.ready && short <= 0;
  $('buy').hidden = !can; if (can) $('buy').innerHTML = `${icon('coin')}<span>${n ? `Level ${n + 1}` : `Unlock ${c.name}`} for ${next.price}</span>`;
  $('use').hidden = !n; $('use').lastElementChild.textContent = `Play as ${c.name}`;
  $('msg').hidden = !!can && !Wallet.problem; $('msg').textContent = Wallet.problem || (!next ? 'Top level reached!' : !Wallet.ready ? 'Loading your coins…' : `${short} more coins to ${n ? 'upgrade' : 'unlock'}. A win pays ${prize(setup.level, played)}.`);
}
// ---------- character designer ----------
function aimStage(what) {
  Object.assign(fit, { body: BODY, face: { h: 1.45, w: 1.35, y: 2.02, turn: 0 }, back: { ...BODY, turn: Math.PI - 0.5 }, car: { h: 4.4, w: 5.2, y: 1.7, turn: 0 }, trail: { ...BODY, w: 2.6, turn: 1.1 } }[what]);
  if (ride) { menuSet.remove(ride); ride.userData.dispose(); ride = null; }
  if (what === 'car') { ride = makeCar(ITEMS.car[trying?.i ?? ITEMS.car.findIndex(c => c.id === Wallet.car)].id, RGB[setup.team], makeCastle, setup.team); ride.position.y = 0.05; menuSet.add(ride); }
  hero.root.visible = plinth.visible = what !== 'car';
}
const LABEL = { skin: 'Skin', style: 'Hair', hair: 'Hair color', eyes: 'Eyes', pants: 'Trousers' }, COLOURS = { skin: SKINS, hair: HAIRS, eyes: EYES, pants: PANTS }, NAMED = { short: 'Short', tail: 'Ponytail', long: 'Long', beard: 'Beard', spiky: 'Spiky', curly: 'Curly', bun: 'Bun', mohawk: 'Mohawk', buzz: 'Buzz cut', bald: 'Bald' };
const setPart = (k, i) => { audio(); const o = read(Wallet.look); o[k] = i; aimStage(k === 'pants' ? 'body' : 'face'); Wallet.wear({ look: write(o) }); };
for (const k in LABEL) {
  const row = document.createElement('div'); row.className = 'drow box'; row.innerHTML = `<h3>${LABEL[k]}</h3><div class="${k === 'style' ? 'styles' : 'dots'}"></div>`; $('parts').append(row);
  (k === 'style' ? STYLES : COLOURS[k]).forEach((v, i) => { const b = document.createElement('button'); b.id = `d-${k}-${i}`; b.setAttribute('aria-label', k === 'style' ? NAMED[v] : `${LABEL[k]} ${i + 1}`); if (k === 'style') b.innerHTML = `<img alt="" src="img/hair-${v}.webp"><span>${NAMED[v]}</span>`; else { b.className = 'dot'; b.style.background = v || 'linear-gradient(135deg,#3a3d4a 50%,#d8cdb4 50%)'; } b.onclick = () => setPart(k, i); row.lastElementChild.append(b); });
}
function showDesign() { const o = read(Wallet.look); for (const k in LABEL) [...$('parts').querySelectorAll(`[id^="d-${k}-"]`)].forEach((b, i) => b.setAttribute('aria-pressed', o[k] === i)); }
$('dDice').onclick = () => { audio(); const o = read(Wallet.look), r = n => Math.floor(Math.random() * n); for (const [k, n] of PARTS) if (k in LABEL) o[k] = r(k === 'skin' ? n - 1 : n); aimStage('face'); Wallet.wear({ look: write(o) }); };
// ---------- shop ----------
const TABS = { hat: 'Hats', face: 'Faces', back: 'Backs', trail: 'Trails', ability: 'Abilities', car: 'Cars' }; let tab = 'hat';
const goods = k => (k === 'ability' ? Object.keys(ABILITIES).map(id => ({ id, ...ABILITIES[id] })) : ITEMS[k]);
const worn = k => (k === 'ability' ? goods(k).findIndex(g => g.id === Wallet.ability) : k === 'car' ? goods(k).findIndex(g => g.id === Wallet.car) : read(Wallet.look)[k]);
for (const k in TABS) { const b = document.createElement('button'); b.id = 't-' + k; b.textContent = TABS[k]; b.onclick = () => { audio(); openTab(k); }; $('tabs').append(b); }
const seeTab = () => aimStage({ hat: 'face', face: 'face', back: 'back', trail: 'trail', car: 'car' }[tab] || 'body');
function openTab(k, quiet) {
  tab = k; trying = { kind: k, i: worn(k) }; seeTab();
  $('goods').dataset.n = k; $('goods').replaceChildren(...goods(k).map((g, i) => { const b = document.createElement('button'); b.className = 'hero'; b.id = `g-${g.id}`; b.innerHTML = `<span class="pic">${k === 'ability' ? icon(ABI[g.id]) : `<img alt="" src="img/item-${k}-${g.id}.webp">`}</span><b>${g.name}</b><i></i>`; b.onclick = () => { audio(); trying = { kind: k, i }; if (k === 'car') seeTab(); shop(); }; return b; })); if (!quiet) shop(); $('side').scrollTop = 0;
}
const have = (k, g) => !g.price || Wallet.owns(k, g.id);
function showStore() {
  for (const k in TABS) $('t-' + k).setAttribute('aria-pressed', k === tab);
  const G = goods(tab), on = worn(tab), g = G[trying.i]; G.forEach((g, i) => { const b = $('goods').children[i]; b.setAttribute('aria-pressed', i === trying.i); b.lastElementChild.innerHTML = i === on ? `${icon('check')}On` : have(tab, g) ? 'Yours' : STORE.free ? 'Free' : STORE.price(g); });
  $('gT').textContent = g.name; const cost = have(tab, g) ? '' : STORE.free ? ` Free for now. Later: ${STORE.price(g)}.` : ` ${STORE.price(g)}`; $('gP').textContent = (tab === 'ability' ? `${g.about}. Ready again after ${g.wait} seconds.` : tab === 'car' ? `${CAR[g.id].about}. For Fort Rally.` : Wallet.problem || 'Shows in every game and online.') + cost;
  const mine = have(tab, g), b = $('gBuy'); b.className = `go ${mine ? 'green' : 'gold'}`; b.disabled = mine ? trying.i === on : !Wallet.ready || !STORE.free; b.innerHTML = mine ? `${icon('check')}<span>${trying.i === on ? 'Using this' : 'Use it'}</span>` : `${icon('shop')}<span>${STORE.free ? 'Get it free' : 'Coming soon'}</span>`;
}
$('gBuy').onclick = () => {
  audio(); const g = goods(tab)[trying.i]; if (!have(tab, g)) { if (!Wallet.buyItem(tab, g.id)) return; tune([523, 659, 784, 1047], 0.09); heroSwing = 0.4; }
  if (tab === 'car' || tab === 'ability') Wallet.wear({ [tab]: g.id }); else { const o = read(Wallet.look); o[tab] = trying.i; Wallet.wear({ look: write(o) }); }
};
$('tDesign').onclick = () => { audio(); panel('design'); }; $('tShop').onclick = () => { audio(); panel('store'); }; $('dShop').onclick = () => { audio(); panel('store'); };
$('cGo').onclick = () => { audio(); if (cupLost() > 1) { cup = { results: [] }; showCup(); return; } start(setup.team); }; $('cBack').onclick = toMenu;
$('buy').onclick = () => { audio(); const next = CLASSES[picked].levels[Wallet.level(picked)]; if (next && Wallet.buy(picked, next.price)) { tune([523, 659, 784, 1047], 0.09); dressMenu(true); } shop(); };
Wallet.onchange = shop; shop();
$('tHero').onclick = () => { audio(); panel('heroes'); }; $('tMode').onclick = () => { audio(); panel('modes'); }; $('tMap').onclick = () => { audio(); panel('maps'); };
for (const b of document.querySelectorAll('.back')) b.onclick = () => { audio(); panel('home'); };
for (const [id, t] of [['tRed', 'red'], ['tBlue', 'blue']]) $(id).onclick = () => { audio(); setup.team = t; keep(); dressMenu(true); shop(); };
for (const k in SIZES) $('size-' + k).onclick = () => { audio(); setup.size = k; keep(); shop(); };
$('tLevel').onclick = () => { audio(); panel('levels'); };
$('play').onclick = () => { audio(); start(setup.team); };
{ let grab = null; const st = $('stage'); // turn your hero round
  st.addEventListener('pointerdown', e => { grab = e.clientX; st.setPointerCapture(e.pointerId); }); st.addEventListener('pointermove', e => { if (grab !== null) { heroYaw += (e.clientX - grab) * 0.012; grab = e.clientX; } });
  for (const n of ['pointerup', 'pointercancel']) st.addEventListener(n, () => { grab = null; }); }
$('bPause').onclick = () => pause(true); $('bResume').onclick = () => { audio(); pause(false); }; $('bQuit').onclick = toMenu; $('bSwap').onclick = toMenu;
$('bAgain').onclick = () => { if (cup) { if (cup.results.length > 3) cup = { results: [] }; clearMatch(); sim = null; mode = 'menu'; stageBack(); showCup(); return; } if (!online) { start(team); return; } net.toWaiting(); clearMatch(); sim = null; mode = 'menu'; stageBack(); $('hud').hidden = $('end').hidden = true; showOnline(); };
for (const b of document.querySelectorAll('.bs')) b.onclick = () => { muted = !muted; Music.mute(muted); document.querySelectorAll('.bs use').forEach(u => u.setAttribute('href', muted ? '#i-mute' : '#i-sound')); b.blur(); };

function readInput() {
  if (!$('pause').hidden) { Object.assign(sim.player.in, { x: 0, z: 0, attack: false, jump: false, use: false }); return 0; }
  let x = stick.x, z = stick.z;
  for (const k of held) if (MOVE[k]) { x += MOVE[k][0]; z += MOVE[k][1]; }
  const i = sim.player.in, s = Math.sin(yaw), c = Math.cos(yaw);
  i.x = s * z - c * x; i.z = c * z + s * x; i.attack = wantHit || hitHeld || held.has('KeyF') || held.has('KeyJ'); i.jump = wantJump; i.use = wantUse;
  return x;
}

// ---------- each frame ----------
const mapG = $('map').getContext('2d');
function drawMap() {
  const g = mapG, S = 2.9 / sim.land.k, X = x => 222 + x * S, Z = z => 150 + z * S;
  g.fillStyle = world.userData.mini; g.fillRect(0, 0, 444, 300);
  for (const z of sim.land.zones) { g.fillStyle = z.kind === 'ice' ? '#d9f3ff' : '#96672f'; g.beginPath(); g.arc(X(z.x), Z(z.z), z.r * S, 0, 7); g.fill(); }
  const W = sim.land; if (W.void) { g.fillStyle = '#bfe3f5'; for (const h of W.holes) { g.beginPath(); g.arc(X(h.x), Z(h.z), h.r * S, 0, 7); g.fill(); } }
  if (W.river) { const r = W.river; g.fillStyle = '#4fa8d8'; for (const s of [-1, 1]) g.fillRect(X(-r.half), s > 0 ? Z(r.isle) : 0, r.half * 2 * S, 150 - r.isle * S); g.fillStyle = '#b98a55'; for (const b of r.bridges) g.fillRect(X(-r.half - 1), Z(b - r.wide), r.half * 2 * S + 6, r.wide * 2 * S); }
  for (const p of W.pads || []) { g.fillStyle = '#2f7f9a'; g.beginPath(); g.arc(X(p.x), Z(p.z), 6, 0, 7); g.fill(); } (W.switches || []).forEach((p, i) => { g.fillStyle = sim.sw[i] > 0 ? '#8a7a70' : '#ffc21f'; g.fillRect(X(p.x) - 8, Z(p.z) - 8, 16, 16); });
  for (const c of sim.castles) {
    if (c.tower) { const hot = c.state === 'collecting' && Math.sin(clock * 10) > 0; g.fillStyle = hot ? '#f5c542' : '#ffffff66'; g.beginPath(); g.arc(X(c.x), Z(c.z), c.ring * S, 0, 7); g.fill(); g.fillStyle = RGB[c.team || c.holder] || '#fff6df'; g.strokeStyle = '#2a1a12'; g.lineWidth = 3; g.beginPath(); g.arc(X(c.x), Z(c.z), 11, 0, 7); g.fill(); g.stroke(); continue; }
    const own = c.collected ? (c.team === 'red' ? 'blue' : 'red') : c.team || c.holder, hot = c.state === 'collecting' && Math.sin(clock * 10) > 0;
    if (c.goal !== false) { g.fillStyle = hot ? '#f5c542' : '#ffffff55'; g.beginPath(); g.arc(X(c.x), Z(c.z), CFG.ring * S, 0, 7); g.fill(); }
    g.fillStyle = RGB[own] || '#f5c542'; g.fillRect(X(c.x) - 7.25 * S, Z(c.z) - 7.25 * S, 14.5 * S, 14.5 * S);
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
  { const w = ABILITIES[me.ab].wait, cd = Math.max(0, me.acd), b = $('abi'); b.classList.toggle('dim', cd > 0); b.style.setProperty('--cd', Math.min(1, cd / w)); $('abiN').textContent = cd > 0 ? Math.ceil(cd) : ''; }
  const left = sim.left; if (left !== null) { $('clock').lastElementChild.textContent = left > 0 ? mmss(Math.ceil(left)) : 'Extra'; $('clock').classList.toggle('hot', left < 15); }
  $('rush').hidden = !(sim.rush[team] > 0); $('rush').lastElementChild.textContent = `Rush: ${Math.ceil(sim.rush[team])}`; $('wet').style.opacity = sim.wet(me) && camera.position.y < -0.5 ? 1 : 0;
  $('life').querySelector('.track i').style.transform = `scaleX(${me.hp / 100})`;
  $('life').lastElementChild.textContent = me.dead > 0 ? `Back in ${Math.ceil(me.dead)}` : Math.ceil(me.hp);
  $('heal').hidden = me.cls !== 'medic' || me.dead > 0; $('heal').lastElementChild.textContent = me.healing ? `Healing ${me.healing} teammate${me.healing > 1 ? 's' : ''}` : 'Stay near teammates to heal them';
  if (sim.mode !== 'collect') for (const t in RGB) $('pt-' + t).textContent = sim.mode === 'towers' ? sim.score[t] : sim.mode === 'siege' ? `${Math.ceil(100 - sim.score[t === 'red' ? 'blue' : 'red'])}%` : `${Math.floor(sim.score[t])} / ${MODES[sim.mode].goal}`;
  else sim.castles.forEach((c, i) => $('f' + i).setAttribute('transform', `translate(0 ${(1 - c.progress) * 32})`));
  const c = me.dead > 0 ? null : sim.castles.find(c => !c.collected && c.goal !== false && sim.inRing(me, c)); $('cap').hidden = !c;
  if (sim.mode === 'siege') {
    const mine = sim.castles.find(c => c.team === team), its = c && c !== mine ? c : mine.hot > 0 || mine.state === 'collecting' || c ? mine : null; $('cap').hidden = !its;
    if (its) { $('capT').textContent = its === mine ? (mine.state === 'collecting' ? 'Home tower: defend it!' : 'Your home tower') : 'Their home tower: hit it!'; $('capB').style.background = RGB[its.team]; $('capB').style.transform = `scaleX(${1 - its.progress})`; }
  } else if (c?.tower) {
    $('capT').textContent = c.state === 'blocked' ? 'Blocked! Beat the rival by the tower' : c.state === 'collecting' ? (c.by === team ? 'Taking the tower…' : 'They are taking it. Stop them!') : c.holder === team ? 'This tower is yours' : 'Stand here to take it';
    $('capB').style.background = RGB[c.state === 'idle' ? c.holder || team : c.by] || '#fff'; $('capB').style.transform = `scaleX(${c.state === 'idle' ? (c.holder ? 1 : 0) : c.progress})`;
  } else if (c && !c.team) {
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
  const wet = sim.wet(p), py = Math.max(p.y, -5), ty = py + 1.75, dx = -Math.sin(yaw) * cp, dy = Math.sin(pitch), dz = -Math.cos(yaw) * cp;
  let d = 1.2; // pull the camera in when a castle is behind the player
  for (; d < wantD; d += 0.3) if (sim.castles.some(c => !c.tower && Math.max(Math.abs(p.x + dx * d - c.x), Math.abs(p.z + dz * d - c.z)) < (c.half ?? CFG.castleHalf) + 0.35)) break;
  { const x = p.x + dx * d, z = p.z + dz * d, g = sim.ground(x, z, wet ? -9 : 0); camP.set(x, Math.max(g === VOID ? -9 : g + 0.5, ty + dy * d), z); if (wet) camP.y = Math.min(camP.y, -0.8); }
  if (fresh) { camera.position.copy(camP); fresh = false; } else camera.position.lerp(camP, 1 - Math.exp(-dt * 16));
  sim.castles.forEach((c, i) => { // a tower in the way turns see-through
    if (!c.tower) return; const v = view.castles[i], k = clamp(((c.x - p.x) * dx + (c.z - p.z) * dz) / (dx * dx + dz * dz || 1), 0, d + 1); v.fade ??= 1; const to = k > 0.2 && Math.hypot(p.x + dx * k - c.x, p.z + dz * k - c.z) < c.half + 0.7 ? 0.22 : 1;
    v.fade += clamp(to - v.fade, -dt * 5, dt * 5); v.m.userData.fade(v.fade); });
  shake = Math.max(0, shake - dt);
  camera.position.x += (Math.random() - 0.5) * shake * 0.5; camera.position.y += (Math.random() - 0.5) * shake * 0.5;
  camera.lookAt(aim.set(p.x, ty, p.z));
  sun.target.position.set(p.x, 0, p.z); sun.position.set(p.x + 40, 58, p.z + 48);
}
function stepFx(dt) {
  for (let i = fx.length; i--;) { const f = fx[i]; f.t -= dt; if (f.t <= 0) { scene.remove(f.m); f.m.material?.dispose(); fx.splice(i, 1); } else f.step(f.m, 1 - f.t / f.life, dt); }
  for (let i = sparks.length; i--;) { const s = sparks[i]; s.t -= dt; s.v.y -= 14 * dt; s.m.position.addScaledVector(s.v, dt); s.m.rotation.x += dt * 9; s.m.scale.setScalar(Math.max(0.01, s.t * 1.6)); if (s.t <= 0) { scene.remove(s.m); sparks.splice(i, 1); } }
}
function draw(dt) {
  sim.fighters.forEach((f, i) => {
    if (view.men[i].key !== manKey(f)) { view.g.remove(view.men[i].root); view.men[i].dispose(); view.g.add((view.men[i] = addMan(f)).root); } // someone joined, left or changed class
    const m = view.men[i], r = m.root; r.position.set(f.x, f.y, f.z); r.rotation.y = f.yaw;
    pose(m, f.dead > 0 ? 0 : f.speed, f.swing, f.y > sim.ground(f.x, f.z, f.y) + 0.05, f.dead > 0, dt, clock);
    r.visible = f.dead <= 0 || f.dead > CFG.respawn - 2.2; m.disc.visible = f.dead <= 0;
    m.near(camera.position.distanceToSquared(r.position) < 170);
    if (m.aura) { m.aura.visible = f.dead <= 0; m.aura.material.opacity = f.healing ? 0.65 + Math.sin(clock * 6) * 0.25 : 0.3; }
    if (m.hp) { m.hp.visible = f.dead <= 0; m.hp.quaternion.copy(r.quaternion).invert().multiply(camera.quaternion); m.fill.scale.x = Math.max(0.01, f.hp / 100); m.fill.position.x = -(1 - f.hp / 100) * HPW / 2; }
  });
  drawShots(dt); drawThings(dt); for (const f of sim.fighters) if (f.look && f.dead <= 0 && f.speed > 3) leaveTrail(ITEMS.trail[read(f.look)?.trail || 0].id, f.x, f.y, f.z, f.yaw, dt, f);
  const me = sim.player; // yellow sparks behind a Speedster
  if (me.cls === 'speedster' && me.dead <= 0 && me.speed > 11 && (view.dust = (view.dust || 0) + dt) > 0.05) { view.dust = 0; const m = new THREE.Mesh(sparkGeo, dustMat); m.position.set(me.x - Math.sin(me.yaw) * 0.4, me.y + 0.15, me.z - Math.cos(me.yaw) * 0.4); scene.add(m); sparks.push({ m, v: new THREE.Vector3((Math.random() - 0.5) * 2, 1.5 + Math.random() * 2, (Math.random() - 0.5) * 2), t: 0.4 }); }
  sim.castles.forEach((c, i) => {
    const v = view.castles[i]; if (!v.zone) return;
    if (c.tower) { v.m.userData.tick(c, clock); const own = c.team || c.holder, arc = c.team ? 1 - c.progress : c.progress; v.zone.material.color.set(RGB[own] || '#fff6df'); v.zone.material.opacity = c.state === 'collecting' ? 0.32 + Math.sin(clock * 6) * 0.12 : 0.2; v.arc.material.color.set(RGB[c.team || c.by] || '#fff'); v.arc.geometry.setDrawRange(0, Math.round(arc * ARC) * 6); v.edge.material.color.set(c.state === 'blocked' ? '#f5c542' : '#fff6df'); return; }
    v.m.userData.set(c.progress, c.holder); if (!c.team && c.holder) { v.arc.material.color.set(RGB[c.holder]); v.zone.material.color.set(RGB[c.holder]); }
    v.arc.geometry.setDrawRange(0, Math.round(c.progress * ARC) * 6); v.arc.visible = !c.collected;
    v.zone.visible = v.edge.visible = !c.collected;
    v.zone.material.opacity = c.state === 'collecting' ? 0.28 + Math.sin(clock * 5) * 0.1 : 0.2;
    v.edge.material.color.set(c.state === 'blocked' ? '#f5c542' : '#fff6df');
  });
  stepFx(dt);
}
const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  const real = now - last, dt = Math.min(0.05, real / 1000); last = now;
  if (mode === 'play' && real < 500) { slow = Math.max(0, slow + (real > 25 ? real : -real * 1.5)); if (slow > 2500 && sharp > 0.55) { sharp *= 0.8; slow = 0; resize(); } } clock += dt; uTime.value = clock;
  if (world) world.userData.update(clock, sim);
  if (race) rallyFrame(dt); else if (mode === 'menu' || mode === 'end') {
    const b = mode === 'end' ? besideCard() : $('menu').hidden ? { left: 0, top: 0, width: innerWidth, height: innerHeight } : $('stage').getBoundingClientRect(), F = 30, room = Math.max(120, b.height - ($('menu').hidden ? 0 : 44)), ease = 1 - Math.exp(-dt * 7); for (const k in now2) now2[k] += (fit[k] - now2[k]) * ease;
    const D = Math.max(now2.h * innerHeight / room, now2.w * innerHeight / Math.max(120, b.width)) / (2 * Math.tan(F * Math.PI / 360)); // fit the hero to the free part of the screen
    camera.fov = F; camera.position.set(0, now2.y + 0.4, D); camera.lookAt(0, now2.y, 0); camera.setViewOffset(innerWidth, innerHeight, innerWidth / 2 - b.left - b.width / 2, innerHeight / 2 - b.top - room / 2, innerWidth, innerHeight);
    sun.target.position.set(0, 0, -8); sun.position.set(18, 40, 42); hero.root.rotation.y = heroYaw + fit.turn + (still ? 0 : Math.sin(clock * 0.5) * 0.12); heroSwing = Math.max(0, heroSwing - dt * 0.7); const tr = !$('store').hidden && tab === 'trail' && mode === 'menu' ? ITEMS.trail[trying?.i ?? read(Wallet.look).trail].id : 'none'; pose(hero, tr === 'none' ? 0 : 7, heroSwing, false, false, dt, clock);
    if (tr !== 'none') leaveTrail(tr, 0, 0.35, 0, hero.root.rotation.y, dt, hero, 5);
    if (ride) { ride.rotation.y = heroYaw + 0.5; ride.userData.wheels.forEach(w => { w.h.rotation.x += dt * 2; }); }
    for (const m of endMen) pose(m, 0, 0, false, false, dt, clock); const c = endSet?.getObjectByName('cup'); if (c) c.rotation.y = clock * 0.8;
    if (paperBits.visible) { const o = paperBits.userData.o ||= new THREE.Object3D(); for (let i = 0; i < 170; i++) { const y = 6 - (clock * (0.7 + (i % 7) * 0.09) + i * 1.37) % 6.4; o.position.set(((i * 2.71) % 9) - 4.5 + Math.sin(clock + i) * 0.3, y, ((i * 1.93) % 4) - 1.6); o.rotation.set(clock * 2 + i, clock * 1.3 + i * 2, i); o.updateMatrix(); paperBits.setMatrixAt(i, o.matrix); } paperBits.instanceMatrix.needsUpdate = true; }
    stepFx(dt);
  } else if (mode !== 'pause') {
    const side = readInput();
    if (mode === 'play') {
      if (clock - lastLook > 1.2 && Math.abs(side) > 0.15 && sim.player.dead <= 0) yaw -= side * dt * 1.3; // camera drifts with you if you aren't steering it
      for (let n = Math.max(1, Math.round(dt * 60)), i = 0; i < n; i++) { if (online) net.step(dt / n); else sim.step(dt / n); if (i === 0) { sim.player.in.jump = false; sim.player.in.use = false; } }
      wantHit = wantJump = wantUse = false;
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
function boot(d) { if (d?.sim) { if (Array.isArray(d.cup)) cup = { results: d.cup.filter(r => [-1, 0, 1].includes(r)).slice(0, 4) }; played = d.sim.fighters?.find(f => !f.bot)?.cls || 'knight'; start(d.team, d.sim); if (sim.winner) finish(!d.paid); else pause(true); } requestAnimationFrame(frame); }
// The phone's Back button in the Android app. Says false when there is nothing left to go back to.
if (document.body.classList.contains('app')) audio(); // the app may play from the start
globalThis.goBack = () => {
  if (!$('online').hidden) $('oBack').click(); else if (!$('cup').hidden) toMenu(); else if (mode === 'play') pause(true); else if (mode === 'pause' || mode === 'end') toMenu(); else if ($('home').hidden) panel('home'); else return false;
  return true;
};
const hot = window.claude?.hot;
hot?.snapshot?.(() => (sim && !online ? { team, paid: mode === 'end', cup: cup && mode !== 'end' ? cup.results : null, sim: JSON.parse(JSON.stringify(sim.save())) } : {}));
if (hot?.ready) hot.ready(boot); else boot(hot?.data);
globalThis.__game = { makeCastle, get race() { return race; }, get cup() { return cup; }, get info() { return renderer.info.render; }, get net() { return net; }, get sim() { return sim; }, get mode() { return mode; }, look: (y, p) => { yaw = y; pitch = p; lastLook = clock; } };
