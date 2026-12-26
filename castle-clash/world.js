// Scenery for each map: sky, ground, hills, trees and weather. Positions of anything solid come from sim.js.
import * as THREE from 'three';
const { height } = globalThis.CastleSim;

const THEMES = {
  meadow: { sky: ['#fdedbd', '#73c7e0', '#2173b8'], fog: '#bfe3ea', hemi: ['#dff3ff', '#6d8f4a', 1.35], sun: ['#fff0cf', 2.6],
    ground: '#6fb049', spots: ['#7cbd52', '#64a541', '#86c75a', '#5e9c40'], path: ['#a98a55', '#d3b67c'], far: '#6aac46', slab: '#5aa845', hills: ['#5d9c43', '#74b552', '#4f8d44'], rock: '#a9a79c', bits: ['#fffbe8', '#f7cf4d', '#f29bb0'], mini: '#5e9c40' },
  snow: { sky: ['#ffd9c4', '#a99ad6', '#3d4f9c'], fog: '#d3cbea', hemi: ['#e6e4ff', '#8b9ac0', 1.35], sun: ['#ffdcc0', 2.2],
    ground: '#e9f0f8', spots: ['#f7fbff', '#d9e4f1', '#ffffff', '#cfdcec'], path: ['#9d8f8a', '#c9bdb5'], far: '#e3ebf5', slab: '#dfe9f4', hills: ['#dbe5f2', '#f2f6fb', '#c6d3e6'], rock: '#8e97aa', bits: ['#ffffff', '#f4f8ff', '#cfe0f5'], mini: '#aebfd6' },
  desert: { sky: ['#ffe2a6', '#f2a469', '#4f8fb8'], fog: '#f3cf9b', hemi: ['#fff0d2', '#b98a50', 1.35], sun: ['#ffe2ac', 2.7],
    ground: '#e3bd78', spots: ['#edcb8a', '#d8ae66', '#f0d397', '#cfa35c'], path: ['#a87843', '#c4935a'], far: '#dfb672', slab: '#d2a55e', hills: ['#c66f3f', '#d98a52', '#b15f38'], rock: '#b98258', bits: ['#c98f52', '#f4dfb0', '#a86e40'], mini: '#cfa35c' },
  sky: { sky: ['#e6f6ff', '#8fd0f5', '#3f8fdd'], fog: '#cfeafb', hemi: ['#eaf8ff', '#7fa06a', 1.4], sun: ['#fff6dc', 2.6], tree: ['#3f9f5c', '#55b56c', '#2f8a58'],
    ground: '#7cc35a', spots: ['#8ad066', '#70b550', '#96d873', '#66aa49'], path: ['#9fa6ad', '#d3d8da'], far: '#7cc35a', slab: '#69b54f', hills: ['#8b93b0', '#a3aac4', '#7a82a2'], rock: '#8d93a8', bits: ['#fffbe8', '#f7cf4d', '#bcd9ff'], mini: '#6fb553', cliff: '#6d6a8c' },
  river: { sky: ['#fff1cf', '#8fd6e6', '#2f7fc4'], fog: '#c9ebee', hemi: ['#e4f7ff', '#6d8f4a', 1.35], sun: ['#fff0cf', 2.6], tree: ['#2f8a58', '#3f9f5c', '#2a7a5a'],
    ground: '#67ad4c', spots: ['#75ba55', '#5b9f44', '#80c55e', '#539440'], path: ['#a98a55', '#d9c08a'], far: '#62a748', slab: '#55a045', hills: ['#4f8d5c', '#63a566', '#437c58'], rock: '#9aa0a8', bits: ['#fffbe8', '#f29bb0', '#bcd9ff'], mini: '#5b9f44' },
  temple: { sky: ['#ffe3cf', '#f2b3a0', '#8f8fc8'], fog: '#f3cfc0', hemi: ['#fff0e2', '#b08a5a', 1.35], sun: ['#ffe0b4', 2.5], tree: ['#d9622b', '#e88a35', '#c04a2a'],
    ground: '#e0ac66', spots: ['#e9ba78', '#d49c55', '#efc88a', '#c98f4a'], path: ['#8f8a92', '#cfc6bd'], far: '#dfa962', slab: '#d09a52', hills: ['#8f7fa5', '#a797b8', '#7f6f98'], rock: '#8a7f96', bits: ['#e0672f', '#f0a040', '#c9482a'], mini: '#cf9a55', cliff: '#7a5a72' },
};

const sky = new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { a: { value: new THREE.Color() }, b: { value: new THREE.Color() }, c: { value: new THREE.Color() } },
  vertexShader: 'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `uniform vec3 a,b,c;varying vec3 p;
    float h(vec2 q){return fract(sin(dot(q,vec2(12.98,78.23)))*43758.5);}float n(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
    void main(){float h=clamp(p.y,0.,1.);vec3 k=mix(mix(a,b,smoothstep(0.,.28,h)),c,smoothstep(.2,.9,h));
    if(p.y>.03){vec2 q=normalize(p).xz/(p.y+.22)*2.1;float d=n(q)*.55+n(q*2.1)*.28+n(q*4.3)*.17,m=smoothstep(.52,.72,d);k=mix(k,mix(mix(a,vec3(1.),.6),vec3(1.),smoothstep(.55,.85,d)),m*.8*smoothstep(.03,.2,p.y));} // soft clouds
    k+=vec3(1.,.8,.4)*pow(max(dot(normalize(p),normalize(vec3(.5,.55,.6))),0.),60.)*.7;gl_FragColor=vec4(k,1.);}`,
});
export const skyDome = new THREE.Mesh(new THREE.SphereGeometry(260, 32, 16), sky);
export const slabColor = { value: new THREE.Color() };
const hex = c => new THREE.Color().setStyle(c, THREE.LinearSRGBColorSpace); // the sky shader writes screen colours directly

export const setSky = (scene, colours, fog) => { ['a', 'b', 'c'].forEach((k, i) => sky.uniforms[k].value.copy(hex(colours[i]))); scene.fog.color.set(fog); };
// Snowflakes or blowing sand: a box of points that always surrounds the camera.
function weather(kind, time) {
  const snow = kind === 'snow', n = snow ? 1400 : 380, p = new Float32Array(n * 3).map(() => Math.random() * 60);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: time, v: { value: snow ? new THREE.Vector3(1.2, -3.2, 0.5) : new THREE.Vector3(9, -0.4, 2) }, col: { value: hex(snow ? '#ffffff' : '#f7dba6') }, size: { value: snow ? 95 : 60 } },
    vertexShader: 'uniform float t,size;uniform vec3 v;varying float a;void main(){vec3 q=position+v*t+vec3(sin(t+position.y),0.,cos(t*.8+position.x))*.5;q=mod(q-cameraPosition+30.,60.)-30.+cameraPosition;vec4 e=viewMatrix*vec4(q,1.);a=smoothstep(30.,18.,-e.z)*smoothstep(1.5,4.,-e.z);gl_PointSize=size/-e.z;gl_Position=projectionMatrix*e;}',
    fragmentShader: 'uniform vec3 col;varying float a;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(col,a*.85*smoothstep(.5,.3,d));}' }));
  m.frustumCulled = false; return m;
}

// Sky maps: cliffs round every gap and edge, clouds far below and little islands floating past.
function islands(map, T, world, inst, skirt, wood, rnd) {
  const rock = new THREE.MeshLambertMaterial({ color: T.cliff, flatShading: true, side: THREE.DoubleSide }), turf = new THREE.MeshLambertMaterial({ color: T.slab }), put = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); world.add(m); return m; };
  const rough = g => { const a = g.attributes.position; for (let i = 0; i < a.count; i++) if (a.getY(i) < 0) { const k = 1 + Math.sin(a.getX(i) * 3.1 + a.getZ(i) * 2.3) * 0.05; a.setX(i, a.getX(i) * k); a.setZ(i, a.getZ(i) * k); } g.computeVertexNormals(); return g; };
  for (const h of map.holes) { put(rough(new THREE.CylinderGeometry(h.r, h.r * 1.12, 5, 36, 2, true).translate(0, -0.1, 0)), rock, h.x, -2.4, h.z); put(new THREE.TorusGeometry(h.r + 0.05, 0.22, 6, 60).rotateX(Math.PI / 2).scale(1, 0.6, 1), turf, h.x, 0, h.z); }
  const EX = map.halfX + 1, EZ = map.halfZ + 1, FAR = 74 * (map.k - 1), s = new THREE.Shape([[-EX, -EZ], [EX, -EZ], [EX, EZ], [-EX, EZ]].map(p => new THREE.Vector2(...p))), side = new THREE.ExtrudeGeometry(s, { depth: 7, bevelEnabled: false, steps: 2 }).rotateX(Math.PI / 2); side.clearGroups(); put(side, [rock, rock][0], 0, 0, 0).geometry.setDrawRange(12, Infinity); // only the sides
  for (const [w, x, z] of [[EX * 2 + 0.6, 0, -EZ], [EX * 2 + 0.6, 0, EZ]]) put(new THREE.BoxGeometry(w, 0.35, 0.5), turf, x, -0.1, z); for (const x of [-EX, EX]) put(new THREE.BoxGeometry(0.5, 0.35, EZ * 2), turf, x, -0.1, 0);
  const puffs = Array.from({ length: 150 }, () => ({ x: (rnd() - 0.5) * 380 * map.k, z: (rnd() - 0.5) * 300 * map.k, s: 8 + rnd() * 13 })); inst(new THREE.IcosahedronGeometry(1, 2), new THREE.MeshLambertMaterial({ color: '#ffffff', emissive: '#b9cfe6', emissiveIntensity: 0.55 }), puffs, world, (o, t) => { o.position.y = -24 - (t.x * 7 % 5); o.scale.y *= 0.42; }); const cl = world.children.at(-1); cl.castShadow = cl.receiveShadow = false;
  const isle = new THREE.Group(), list = [], trees = [];
  for (let i = 0; i < 13; i++) { const a = i / 13 * Math.PI * 2 + 0.2, k = 1 + rnd() * 0.35, x = Math.cos(a) * (122 + FAR) * k, z = Math.sin(a) * (98 + FAR) * k, y = -6 + rnd() * 26, r = 9 + rnd() * 10; list.push({ x, y, z, r }); for (let j = 0; j < 5; j++) { const b = rnd() * 6.3, d = rnd() * r * 0.7; trees.push({ x: x + Math.cos(b) * d, y, z: z + Math.sin(b) * d, s: 0.9 + rnd() * 0.8 }); } }
  const place = (o, t) => { o.position.y = t.y; if (t.r) o.scale.set(t.r, t.r, t.r); };
  inst(new THREE.CylinderGeometry(1, 0.96, 0.12, 20), turf, list, isle, place); inst(new THREE.ConeGeometry(0.97, 1.15, 11, 2).rotateX(Math.PI).translate(0, -0.62, 0), rock, list, isle, place); inst(new THREE.CylinderGeometry(0.26, 0.44, 2.4, 8).translate(0, 1.1, 0), wood.clone(), trees, isle, place);
  const leaf = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, userData: { tint: T.tree } }); for (const [r, h, y] of [[2.1, 3, 3], [1.7, 2.7, 4.6], [1.15, 2.3, 6.1]]) inst(skirt(r, h, y), leaf, trees, isle, place);
  isle.children.forEach(m => { m.castShadow = m.receiveShadow = false; }); world.add(isle); return t => { isle.position.y = Math.sin(t * 0.25) * 1.2; };
}
// River Run: water, bridges, fish, bubbles and weeds.
function water(map, world, field, wood, time, rnd) {
  const w = map.river, mat = new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, depthWrite: false, uniforms: { t: time }, vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'uniform float t;varying vec3 p;void main(){vec2 q=p.xz*.9;float a=sin(q.x*1.3+sin(q.y*.9+t*.8)*1.6+t),b=sin(q.y*1.1-t*1.3+sin(q.x*1.7)*1.3),l=smoothstep(1.35,1.8,a+b);vec3 c=mix(vec3(.12,.5,.72),vec3(.3,.72,.86),smoothstep(-1.5,1.5,a+b));float edge=smoothstep(7.4,8.3,abs(p.x)+sin(p.z*1.4+t)*.25);c=mix(c,vec3(.93,.99,1.),max(l*.75,edge*.8));gl_FragColor=vec4(c,.7+.25*max(l,edge));}' });
  const top = new THREE.Mesh(new THREE.PlaneGeometry(w.half * 2, 120 * map.k, 1, 1).rotateX(-Math.PI / 2), mat); top.position.y = -0.55; world.add(top);
  const post = wood.clone(), plank = new THREE.MeshStandardMaterial({ color: '#b98a55', roughness: 0.8 }), box = new THREE.BoxGeometry(1, 1, 1), o = new THREE.Object3D(), P = [], Q = [];
  for (const z of w.bridges) { for (let x = -10; x <= 10; x += 0.62) P.push([x, -0.11 + Math.sin(x * 9) * 0.015, z, 0.54, 0.2, w.wide * 2]); for (const s of [-1, 1]) { for (const x of [-10, -5, 0, 5, 10]) Q.push([x, 0.4, z + s * w.wide, 0.34, x % 10 ? 1.5 : 1.9, 0.34]); Q.push([0, 0.95, z + s * w.wide, 20, 0.12, 0.12], [0, 0.5, z + s * w.wide, 20, 0.1, 0.1]); for (const x of [-6, 0, 6]) Q.push([x, -1.9, z + s * (w.wide - 0.5), 0.5, 3.4, 0.5]); } }
  for (const [L, m] of [[P, plank], [Q, post]]) { const i = new THREE.InstancedMesh(box, m, L.length); L.forEach(([x, y, z, a, b, c], n) => { o.position.set(x, y, z); o.rotation.set(0, 0, 0); o.scale.set(a, b, c); o.updateMatrix(); i.setMatrixAt(n, o.matrix); }); i.castShadow = i.receiveShadow = true; i.frustumCulled = false; field.add(i); }
  const rocks = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshLambertMaterial({ color: '#8b9098', flatShading: true }), 16); for (let i = 0; i < 16; i++) { o.position.set((i % 8 - 3.5) * 3, 0.4, (i < 8 ? 1 : -1) * (60 * map.k - 1.5)); o.rotation.set(i, i * 2, 0); o.scale.set(2.4, 2 + (i % 3), 2.2); o.updateMatrix(); rocks.setMatrixAt(i, o.matrix); } rocks.frustumCulled = false; world.add(rocks);
  const weed = new THREE.InstancedMesh(new THREE.ConeGeometry(0.13, 1.5, 5).translate(0, 0.7, 0), new THREE.MeshLambertMaterial({ color: '#2f9f7a' }), 110); for (let i = 0; i < 110; i++) { o.position.set((rnd() - 0.5) * 11, -3.2, (20 + rnd() * (60 * map.k - 24)) * (i % 2 ? 1 : -1)); o.rotation.set(rnd() * 0.4 - 0.2, 0, rnd() * 0.4 - 0.2); o.scale.setScalar(0.6 + rnd() * 0.8); o.updateMatrix(); weed.setMatrixAt(i, o.matrix); } weed.frustumCulled = false; field.add(weed);
  const body = new THREE.SphereGeometry(1, 10, 8).scale(0.13, 0.2, 0.36), a = body.attributes.position, fish = new THREE.InstancedMesh(body, new THREE.MeshLambertMaterial(), 26), swim = Array.from({ length: 26 }, (_, i) => ({ x: (rnd() - 0.5) * 7, z: (24 + rnd() * (60 * map.k - 34)) * (i % 2 ? 1 : -1), y: -2.6 + rnd() * 1.5, r: 1.2 + rnd() * 1.6, v: 0.5 + rnd() * 0.6 }));
  for (let i = 0; i < a.count; i++) if (a.getZ(i) < -0.3) { a.setY(i, a.getY(i) * 6 + Math.sign(a.getY(i) || 1) * 0.16); a.setZ(i, a.getZ(i) - 0.16); } body.computeVertexNormals(); swim.forEach((_, i) => fish.setColorAt(i, new THREE.Color(['#f2b233', '#ff7a4d', '#ffe27a'][i % 3]))); fish.frustumCulled = false; field.add(fish);
  const air = new THREE.InstancedMesh(new THREE.SphereGeometry(0.09, 8, 6), new THREE.MeshBasicMaterial({ color: '#d9f6ff', transparent: true, opacity: 0.55, depthWrite: false }), 60); air.frustumCulled = false; field.add(air);
  return t => { if (!field.visible) return;
    swim.forEach((f, i) => { const b = t * f.v / f.r + i; o.position.set(f.x * 0.6 + Math.sin(b) * f.r, f.y + Math.sin(t + i) * 0.15, f.z + Math.cos(b) * f.r); o.rotation.set(0, b + Math.PI / 2 + Math.sin(t * 9 + i) * 0.15, 0); o.scale.setScalar(1.3); o.updateMatrix(); fish.setMatrixAt(i, o.matrix); }); fish.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < 60; i++) { const k = (t * 0.35 + i * 0.37) % 1; o.position.set(Math.sin(i * 7.7) * 5, -3.1 + k * 2.5, (22 + (i * 5.3) % 32) * (i % 2 ? 1 : -1)); o.rotation.set(0, 0, 0); o.scale.setScalar(0.5 + k); o.updateMatrix(); air.setMatrixAt(i, o.matrix); } air.instanceMatrix.needsUpdate = true; };
}
// Temple Leap: jump pads and the two switches.
function gadgets(map, field) {
  const dark = new THREE.MeshStandardMaterial({ color: '#2c2f45', roughness: 0.6 }), glow = new THREE.MeshBasicMaterial({ color: '#7fe6ff' }), stone = new THREE.MeshStandardMaterial({ color: '#b9aab5', roughness: 0.85 }), gold = new THREE.MeshStandardMaterial({ color: '#f2b733', roughness: 0.3, metalness: 0.7 });
  const add = (geo, m, x, y, z, up = field) => { const q = new THREE.Mesh(geo, m); q.position.set(x, y, z); q.castShadow = q.receiveShadow = true; up.add(q); return q; }, rings = [];
  for (const p of map.pads) { add(new THREE.CylinderGeometry(1.55, 1.75, 0.2, 32), dark, p.x, 0.08, p.z); add(new THREE.CylinderGeometry(1.25, 1.25, 0.06, 32), glow, p.x, 0.18, p.z); for (let i = 0; i < 2; i++) rings.push([add(new THREE.TorusGeometry(1.2, 0.045, 8, 40).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#c9f6ff', transparent: true, depthWrite: false }), p.x, 0.3, p.z), i / 2]); }
  const buttons = map.switches.map(p => { add(new THREE.CylinderGeometry(1.9, 2.15, 0.22, 8), stone, p.x, 0.09, p.z); add(new THREE.TorusGeometry(1.35, 0.1, 8, 40).rotateX(Math.PI / 2), gold, p.x, 0.22, p.z); const b = add(new THREE.CylinderGeometry(1.15, 1.2, 0.34, 32), new THREE.MeshStandardMaterial({ color: '#ffc21f', emissive: '#ff9a00', emissiveIntensity: 0.5, roughness: 0.35 }), p.x, 0.32, p.z); const beam = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.3, 9, 24, 1, true), new THREE.MeshBasicMaterial({ color: '#ffd34d', transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })); beam.position.set(p.x, 4.7, p.z); field.add(beam); return { b, beam }; });
  return (t, sim) => { for (const [m, k] of rings) { const f = (t * 0.7 + k) % 1; m.position.y = 0.25 + f * 1.7; m.scale.setScalar(1 - f * 0.3); m.material.opacity = (1 - f) * 0.9; }
    buttons.forEach(({ b, beam }, i) => { const ready = !(sim?.sw?.[i] > 0); b.position.y = ready ? 0.34 : 0.14; b.material.emissiveIntensity = ready ? 0.55 + Math.sin(t * 4) * 0.25 : 0; b.material.color.set(ready ? '#ffc21f' : '#8a7a70'); beam.visible = ready; }); };
}

export function makeWorld(id, map, solids, { hemi, sun, scene, wood, time }) {
  const K = map.k, W = 180 * K, H = 120 * K, CW = K > 1 ? 2048 : 1536, CH = Math.round(CW / 1.5), PX = CW / W, FAR = 74 * (K - 1); skyDome.scale.setScalar(K > 1 ? 1.5 : 1);
  const T = THEMES[id], world = new THREE.Group(), field = new THREE.Group(); world.add(field); // "field" is hidden behind the title screen
  const rnd = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(11);
  setSky(scene, T.sky, T.fog); slabColor.value.set(T.slab);
  hemi.color.set(T.hemi[0]); hemi.groundColor.set(T.hemi[1]); hemi.intensity = T.hemi[2]; sun.color.set(T.sun[0]); sun.intensity = T.sun[1];

  // ground with paths to every castle
  const cv = document.createElement('canvas'); cv.width = CW; cv.height = CH;
  const g = cv.getContext('2d'), X = x => (x / W + 0.5) * CW, Z = z => (z / H + 0.5) * CH;
  g.fillStyle = T.ground; g.fillRect(0, 0, CW, CH); g.globalAlpha = 0.35;
  for (let i = 0; i < 2600; i++) { g.fillStyle = T.spots[i % 4]; g.beginPath(); g.ellipse(rnd() * CW, rnd() * CH, 6 + rnd() * 30, 4 + rnd() * 14, rnd() * 3, 0, 7); g.fill(); }
  g.globalAlpha = 1; g.lineCap = 'round'; g.lineJoin = 'round';
  for (const [w, c] of [[6.1 * PX, T.path[0]], [4.92 * PX, T.path[1]]]) {
    g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(X(-20), Z(0)); g.lineTo(X(20), Z(0));
    for (const s of [-1, 1]) for (const [x, z] of map.layout) { g.moveTo(X(s * 10), Z(0)); g.quadraticCurveTo(X(s * x * 0.55), Z(z * 0.95), X(s * (x - 9)), Z(z)); }
    g.stroke();
  }
  if (map.void) { // cut out the gaps, and round off the edge of the island
    g.globalCompositeOperation = 'destination-out'; for (const h of map.holes) { g.beginPath(); g.ellipse(X(h.x), Z(h.z), h.r * PX, h.r * PX, 0, 0, 7); g.fill(); }
    g.fillRect(0, 0, CW, Z(-map.halfZ - 1)); g.fillRect(0, Z(map.halfZ + 1), CW, CH); g.fillRect(0, 0, X(-map.halfX - 1), CH); g.fillRect(X(map.halfX + 1), 0, CW, CH); g.globalCompositeOperation = 'source-over';
  }
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const land = map.river ? new THREE.PlaneGeometry(W, H, 180 * K, 100 * K).rotateX(-Math.PI / 2) : new THREE.PlaneGeometry(W, H).rotateX(-Math.PI / 2);
  if (map.river) { const a = land.attributes.position; for (let i = 0; i < a.count; i++) a.setY(i, height(map, a.getX(i), a.getZ(i), -9)); land.computeVertexNormals(); }
  const ground = new THREE.Mesh(land, new THREE.MeshLambertMaterial({ map: tex, alphaTest: map.void ? 0.5 : 0 })); ground.receiveShadow = true;
  const round = new THREE.Shape().absarc(0, 0, 270 + FAR * 2, 0, Math.PI * 2); if (map.river) round.holes.push(new THREE.Path([[1 - W / 2, 1 - H / 2], [W / 2 - 1, 1 - H / 2], [W / 2 - 1, H / 2 - 1], [1 - W / 2, H / 2 - 1]].map(p => new THREE.Vector2(...p))));
  const far = new THREE.Mesh(new THREE.ShapeGeometry(round, 40).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: T.far })); far.position.y = -0.12;
  world.add(ground); if (!map.void) world.add(far);

  // skyline: round hills, or flat-topped rocks in the desert
  const mesa = id === 'desert', hill = mesa ? new THREE.CylinderGeometry(0.62, 1, 1, 9, 3) : new THREE.SphereGeometry(1, 20, 10), hm = T.hills.map(c => new THREE.MeshLambertMaterial({ color: c, flatShading: mesa }));
  if (!map.void) for (let i = 0; i < 26; i++) {
    const a = i / 26 * Math.PI * 2, r = 1 + rnd() * 0.25, m = new THREE.Mesh(hill, hm[i % 3]), h = 14 + rnd() * 16;
    m.position.set(Math.cos(a) * (138 + FAR) * r, mesa ? h * 0.35 : -5, Math.sin(a) * (112 + FAR) * r); m.scale.set((26 + rnd() * 16) * (mesa ? 0.7 : 1), h * (id === 'snow' ? 1.5 : 1), (24 + rnd() * 12) * (mesa ? 0.7 : 1)); m.rotation.y = a * 3; world.add(m);
  }

  // ice or quicksand
  for (const z of map.zones) {
    const ice = z.kind === 'ice', m = new THREE.Mesh(new THREE.CircleGeometry(z.r, 72).rotateX(-Math.PI / 2), ice ? new THREE.MeshStandardMaterial({ color: '#a9dcf2', roughness: 0.08, metalness: 0.1 }) : new THREE.MeshLambertMaterial({ color: '#b98542' }));
    m.position.set(z.x, 0.02, z.z); m.receiveShadow = true; field.add(m);
    for (const [k, c] of ice ? [[1, '#ffffff']] : [[1, '#cf9d58'], [0.74, '#a87436'], [0.48, '#98672d'], [0.22, '#855721']]) {
      const r = new THREE.Mesh(new THREE.RingGeometry(z.r * k - (ice ? 0.5 : 0.8), z.r * k + 0.15, 72).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: c })); r.position.set(z.x, 0.03, z.z); r.receiveShadow = true; field.add(r);
    }
  }

  // trees (or cacti) and rocks
  let edge = [];
  for (let i = 0; i < (mesa ? 110 : 190) * K; i++) {
    const n = (mesa ? 110 : 190) * K, a = i / n * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), k = 1 / Math.max(Math.abs(c) / (map.halfX + 5), Math.abs(s) / (map.halfZ + 5)) + rnd() * 9;
    edge.push({ x: c * k, z: s * k, s: 1 + rnd() * 0.9 });
  }
  if (map.void) edge = []; if (map.river) edge = edge.filter(t => Math.abs(t.x) > 13);
  const o = new THREE.Object3D(), col = new THREE.Color();
  const inst = (geo, mat, list, group, place) => {
    const m = new THREE.InstancedMesh(geo, mat, list.length); m.castShadow = m.receiveShadow = true; m.frustumCulled = false;
    list.forEach((t, i) => { o.rotation.set(0, t.x * 7, 0); o.position.set(t.x, 0, t.z); o.scale.setScalar(t.s || 1); place?.(o, t); o.updateMatrix(); m.setMatrixAt(i, o.matrix); if (mat.userData.tint) m.setColorAt(i, col.set(mat.userData.tint[i % 3])); });
    group.add(m);
  };
  const skirt = (r, h, y) => { // drooping layer of branches: darker underneath, or snow on top
    const geo = new THREE.LatheGeometry([[r * 0.55, -h * 0.42], [r, -h * 0.5], [r * 0.5, -h * 0.05], [0, h * 0.55]].map(p => new THREE.Vector2(...p)), 16), a = geo.attributes.position, c = [];
    for (let i = 0; i < a.count; i++) {
      const x = a.getX(i), z = a.getZ(i), t = a.getY(i) / h + 0.5, k = Math.round(Math.atan2(z, x) / Math.PI * 8) % 2 ? 0.86 : 1.06, v = 0.62 + t * 0.6;
      a.setXYZ(i, x * k, a.getY(i) + (Math.hypot(x, z) > r * 0.9 ? (k - 1) * h * -0.5 : 0) + y, z * k);
      if (id !== 'snow') c.push(v, v, v * 0.9); else if (t > 0.3) c.push(1, 1, 1); else c.push(0.09, 0.27, 0.22);
    }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); geo.computeVertexNormals(); return geo;
  };
  const rib = (r, len, x, y, z = 0, flat) => { // ribbed cactus limb
    const geo = new THREE.CapsuleGeometry(r, len, 8, 24), a = geo.attributes.position;
    for (let i = 0; i < a.count; i++) { const k = 1 + 0.08 * Math.cos(Math.atan2(a.getZ(i), a.getX(i)) * 12); a.setXYZ(i, a.getX(i) * k, a.getY(i), a.getZ(i) * k); }
    if (flat) geo.rotateZ(Math.PI / 2); geo.computeVertexNormals(); return geo.translate(x, y, z);
  };
  for (const [list, group] of [[edge, world], [solids.filter(t => t.k === 'tree'), field]]) {
    if (mesa) {
      const green = new THREE.MeshLambertMaterial({ userData: { tint: ['#4f9152', '#5ca05a', '#458249'] } });
      for (const geo of [rib(0.48, 3.4, 0, 2), rib(0.27, 0.7, 0.75, 2, 0, true), rib(0.27, 1, 1.2, 2.55), rib(0.25, 0.5, -0.65, 2.7, 0, true), rib(0.25, 0.8, -1, 3.15)]) inst(geo, green, list, group);
    } else {
      inst(new THREE.CylinderGeometry(0.26, 0.44, 2.4, 14).translate(0, 1.1, 0), wood.clone(), list, group);
      const leaf = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, userData: { tint: id === 'snow' ? ['#f3f8ff', '#ffffff', '#e4eefb'] : T.tree || ['#4a9a44', '#5cad48', '#3f8b4a'] } });
      for (const [r, h, y] of [[2.1, 3, 3], [1.7, 2.7, 4.6], [1.15, 2.3, 6.1]]) inst(skirt(r, h, y), leaf, list, group);
    }
  }
  inst(new THREE.IcosahedronGeometry(1.05, 1), new THREE.MeshLambertMaterial({ color: T.rock, flatShading: true }), solids.filter(t => t.k === 'rock'), field, (p, t) => { p.position.y = 0.45 * t.s; p.scale.y *= 0.8; });
  const bits = Array.from({ length: 700 * K }, () => ({ x: (rnd() - 0.5) * 156 * K, z: (rnd() - 0.5) * 108 * K })).filter(f => Math.abs(f.z) > 4 && height(map, f.x, f.z, -9) === 0);
  inst(new THREE.IcosahedronGeometry(0.09), new THREE.MeshLambertMaterial({ userData: { tint: T.bits } }), bits, world, p => { p.position.y = 0.09; });
  if (id !== 'snow') { // grass that moves in the wind, kept off the paths and castles
    const px = g.getImageData(0, 0, CW, CH).data, pc = new THREE.Color(T.path[1]).getRGB({}, THREE.SRGBColorSpace), pe = new THREE.Color(T.path[0]).getRGB({}, THREE.SRGBColorSpace), P = [], C = [], I = [], blade = [];
    const onPath = (x, z) => { const i = (Math.floor(Z(z)) * CW + Math.floor(X(x))) * 4; return [pc, pe].some(c => Math.abs(px[i] - c.r * 255) + Math.abs(px[i + 1] - c.g * 255) + Math.abs(px[i + 2] - c.b * 255) < 26); };
    for (let b = 0; b < 7; b++) { const a = b * 0.9, r = b ? 0.07 + (b % 3) * 0.04 : 0, x = Math.cos(a) * r, z = Math.sin(a) * r, h = 0.26 + (b * 37 % 10) * 0.018, w = 0.03, l = 0.09, i = P.length / 3, cx = Math.cos(a + 1.2) * w, cz = Math.sin(a + 1.2) * w;
      P.push(x - cx, 0, z - cz, x + cx, 0, z + cz, x + Math.cos(a) * l, h, z + Math.sin(a) * l); C.push(0.62, 0.62, 0.55, 0.62, 0.62, 0.55, 1.15, 1.15, 0.95); I.push(i, i + 1, i + 2); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(P.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); geo.setIndex(I);
    for (let i = 0; blade.length < (mesa ? 500 : 3600) * K && i < 30000; i++) { const x = (rnd() - 0.5) * 160 * K, z = (rnd() - 0.5) * 108 * K; if (onPath(x, z) || height(map, x, z, -9) !== 0 || map.layout.some(([a, b]) => Math.max(Math.abs(Math.abs(x) - a), Math.abs(z - b)) < 9.6) || map.zones.some(o => Math.hypot(x - o.x, z - o.z) < o.r + 0.4)) continue; blade.push({ x, z, s: 0.75 + rnd() * 0.8 }); }
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, userData: { tint: mesa || id === 'temple' ? ['#c9a24e', '#b8933f', '#d8b765'] : ['#76bd4c', '#69ae44', '#88cb5a'] } });
    mat.onBeforeCompile = s => { s.uniforms.uT = time; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT;').replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat ph=instanceMatrix[3].x*.35+instanceMatrix[3].z*.22;transformed.xz+=vec2(sin(uT*1.9+ph),cos(uT*1.4+ph))*position.y*.28;'); };
    inst(geo, mat, blade, world); const last = world.children.at(-1); last.castShadow = false;
  }
  if (id === 'snow' || id === 'desert') world.add(weather(id, time));
  const extras = [map.void && islands(map, T, world, inst, skirt, wood, rnd), map.river && water(map, world, field, wood, time, rnd), map.pads && gadgets(map, field)].filter(Boolean);
  world.userData = { field, update(t, sim) { for (const f of extras) f(t, sim); }, mini: T.mini, dispose() { scene.remove(world); tex.dispose(); world.traverse(m => { m.geometry?.dispose(); m.material?.dispose(); }); } };
  scene.add(world); return world;
}
