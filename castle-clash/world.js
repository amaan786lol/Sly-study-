// Scenery for each map: sky, ground, hills, trees and weather. Positions of anything solid come from sim.js.
import * as THREE from 'three';

const THEMES = {
  meadow: { sky: ['#fdedbd', '#73c7e0', '#2173b8'], fog: '#bfe3ea', hemi: ['#dff3ff', '#6d8f4a', 1.35], sun: ['#fff0cf', 2.6],
    ground: '#6fb049', spots: ['#7cbd52', '#64a541', '#86c75a', '#5e9c40'], path: ['#a98a55', '#d3b67c'], far: '#6aac46', slab: '#5aa845', hills: ['#5d9c43', '#74b552', '#4f8d44'], rock: '#a9a79c', bits: ['#fffbe8', '#f7cf4d', '#f29bb0'], mini: '#5e9c40' },
  snow: { sky: ['#ffd9c4', '#a99ad6', '#3d4f9c'], fog: '#d3cbea', hemi: ['#e6e4ff', '#8b9ac0', 1.35], sun: ['#ffdcc0', 2.2],
    ground: '#e9f0f8', spots: ['#f7fbff', '#d9e4f1', '#ffffff', '#cfdcec'], path: ['#9d8f8a', '#c9bdb5'], far: '#e3ebf5', slab: '#dfe9f4', hills: ['#dbe5f2', '#f2f6fb', '#c6d3e6'], rock: '#8e97aa', bits: ['#ffffff', '#f4f8ff', '#cfe0f5'], mini: '#aebfd6' },
  desert: { sky: ['#ffe2a6', '#f2a469', '#4f8fb8'], fog: '#f3cf9b', hemi: ['#fff0d2', '#b98a50', 1.35], sun: ['#ffe2ac', 2.7],
    ground: '#e3bd78', spots: ['#edcb8a', '#d8ae66', '#f0d397', '#cfa35c'], path: ['#a87843', '#c4935a'], far: '#dfb672', slab: '#d2a55e', hills: ['#c66f3f', '#d98a52', '#b15f38'], rock: '#b98258', bits: ['#c98f52', '#f4dfb0', '#a86e40'], mini: '#cfa35c' },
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

// Snowflakes or blowing sand: a box of points that always surrounds the camera.
function weather(kind, time) {
  const snow = kind === 'snow', n = snow ? 1400 : 380, p = new Float32Array(n * 3).map(() => Math.random() * 60);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: time, v: { value: snow ? new THREE.Vector3(1.2, -3.2, 0.5) : new THREE.Vector3(9, -0.4, 2) }, col: { value: hex(snow ? '#ffffff' : '#f7dba6') }, size: { value: snow ? 95 : 60 } },
    vertexShader: 'uniform float t,size;uniform vec3 v;varying float a;void main(){vec3 q=position+v*t+vec3(sin(t+position.y),0.,cos(t*.8+position.x))*.5;q=mod(q-cameraPosition+30.,60.)-30.+cameraPosition;vec4 e=viewMatrix*vec4(q,1.);a=smoothstep(30.,18.,-e.z)*smoothstep(1.5,4.,-e.z);gl_PointSize=size/-e.z;gl_Position=projectionMatrix*e;}',
    fragmentShader: 'uniform vec3 col;varying float a;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(col,a*.85*smoothstep(.5,.3,d));}' }));
  m.frustumCulled = false; return m;
}

export function makeWorld(id, map, solids, { hemi, sun, scene, wood, time }) {
  const T = THEMES[id], world = new THREE.Group(), field = new THREE.Group(); world.add(field); // "field" is hidden behind the title screen
  const rnd = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(11);
  ['a', 'b', 'c'].forEach((k, i) => sky.uniforms[k].value.copy(hex(T.sky[i])));
  scene.fog.color.set(T.fog); slabColor.value.set(T.slab);
  hemi.color.set(T.hemi[0]); hemi.groundColor.set(T.hemi[1]); hemi.intensity = T.hemi[2]; sun.color.set(T.sun[0]); sun.intensity = T.sun[1];

  // ground with paths to every castle
  const cv = document.createElement('canvas'); cv.width = 1536; cv.height = 1024;
  const g = cv.getContext('2d'), X = x => (x / 180 + 0.5) * 1536, Z = z => (z / 120 + 0.5) * 1024;
  g.fillStyle = T.ground; g.fillRect(0, 0, 1536, 1024); g.globalAlpha = 0.35;
  for (let i = 0; i < 2600; i++) { g.fillStyle = T.spots[i % 4]; g.beginPath(); g.ellipse(rnd() * 1536, rnd() * 1024, 6 + rnd() * 30, 4 + rnd() * 14, rnd() * 3, 0, 7); g.fill(); }
  g.globalAlpha = 1; g.lineCap = 'round'; g.lineJoin = 'round';
  for (const [w, c] of [[52, T.path[0]], [42, T.path[1]]]) {
    g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(X(-20), Z(0)); g.lineTo(X(20), Z(0));
    for (const s of [-1, 1]) for (const [x, z] of map.layout) { g.moveTo(X(s * 10), Z(0)); g.quadraticCurveTo(X(s * x * 0.55), Z(z * 0.95), X(s * (x - 9)), Z(z)); }
    g.stroke();
  }
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(180, 120).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ map: tex })); ground.receiveShadow = true;
  const far = new THREE.Mesh(new THREE.CircleGeometry(270, 40).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: T.far })); far.position.y = -0.12;
  world.add(ground, far);

  // skyline: round hills, or flat-topped rocks in the desert
  const mesa = id === 'desert', hill = mesa ? new THREE.CylinderGeometry(0.62, 1, 1, 9, 3) : new THREE.SphereGeometry(1, 20, 10), hm = T.hills.map(c => new THREE.MeshLambertMaterial({ color: c, flatShading: mesa }));
  for (let i = 0; i < 26; i++) {
    const a = i / 26 * Math.PI * 2, r = 1 + rnd() * 0.25, m = new THREE.Mesh(hill, hm[i % 3]), h = 14 + rnd() * 16;
    m.position.set(Math.cos(a) * 138 * r, mesa ? h * 0.35 : -5, Math.sin(a) * 112 * r); m.scale.set((26 + rnd() * 16) * (mesa ? 0.7 : 1), h * (id === 'snow' ? 1.5 : 1), (24 + rnd() * 12) * (mesa ? 0.7 : 1)); m.rotation.y = a * 3; world.add(m);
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
  const edge = [];
  for (let i = 0; i < (mesa ? 110 : 190); i++) {
    const n = mesa ? 110 : 190, a = i / n * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), k = 1 / Math.max(Math.abs(c) / 79, Math.abs(s) / 55) + rnd() * 9;
    edge.push({ x: c * k, z: s * k, s: 1 + rnd() * 0.9 });
  }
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
      const leaf = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, userData: { tint: id === 'snow' ? ['#f3f8ff', '#ffffff', '#e4eefb'] : ['#4a9a44', '#5cad48', '#3f8b4a'] } });
      for (const [r, h, y] of [[2.1, 3, 3], [1.7, 2.7, 4.6], [1.15, 2.3, 6.1]]) inst(skirt(r, h, y), leaf, list, group);
    }
  }
  inst(new THREE.IcosahedronGeometry(1.05, 1), new THREE.MeshLambertMaterial({ color: T.rock, flatShading: true }), solids.filter(t => t.k === 'rock'), field, (p, t) => { p.position.y = 0.45 * t.s; p.scale.y *= 0.8; });
  const bits = Array.from({ length: 700 }, () => ({ x: (rnd() - 0.5) * 156, z: (rnd() - 0.5) * 108 })).filter(f => Math.abs(f.z) > 4);
  inst(new THREE.IcosahedronGeometry(0.09), new THREE.MeshLambertMaterial({ userData: { tint: T.bits } }), bits, world, p => { p.position.y = 0.09; });
  if (id !== 'snow') { // grass that moves in the wind, kept off the paths and castles
    const px = g.getImageData(0, 0, 1536, 1024).data, pc = new THREE.Color(T.path[1]).getRGB({}, THREE.SRGBColorSpace), pe = new THREE.Color(T.path[0]).getRGB({}, THREE.SRGBColorSpace), P = [], C = [], I = [], blade = [];
    const onPath = (x, z) => { const i = (Math.floor(Z(z)) * 1536 + Math.floor(X(x))) * 4; return [pc, pe].some(c => Math.abs(px[i] - c.r * 255) + Math.abs(px[i + 1] - c.g * 255) + Math.abs(px[i + 2] - c.b * 255) < 26); };
    for (let b = 0; b < 7; b++) { const a = b * 0.9, r = b ? 0.07 + (b % 3) * 0.04 : 0, x = Math.cos(a) * r, z = Math.sin(a) * r, h = 0.26 + (b * 37 % 10) * 0.018, w = 0.03, l = 0.09, i = P.length / 3, cx = Math.cos(a + 1.2) * w, cz = Math.sin(a + 1.2) * w;
      P.push(x - cx, 0, z - cz, x + cx, 0, z + cz, x + Math.cos(a) * l, h, z + Math.sin(a) * l); C.push(0.62, 0.62, 0.55, 0.62, 0.62, 0.55, 1.15, 1.15, 0.95); I.push(i, i + 1, i + 2); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(P.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); geo.setIndex(I);
    for (let i = 0; blade.length < (mesa ? 500 : 3600) && i < 20000; i++) { const x = (rnd() - 0.5) * 160, z = (rnd() - 0.5) * 108; if (onPath(x, z) || map.layout.some(([a, b]) => Math.max(Math.abs(Math.abs(x) - a), Math.abs(z - b)) < 9.6) || map.zones.some(o => Math.hypot(x - o.x, z - o.z) < o.r + 0.4)) continue; blade.push({ x, z, s: 0.75 + rnd() * 0.8 }); }
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, userData: { tint: mesa ? ['#c9a24e', '#b8933f', '#d8b765'] : ['#76bd4c', '#69ae44', '#88cb5a'] } });
    mat.onBeforeCompile = s => { s.uniforms.uT = time; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT;').replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat ph=instanceMatrix[3].x*.35+instanceMatrix[3].z*.22;transformed.xz+=vec2(sin(uT*1.9+ph),cos(uT*1.4+ph))*position.y*.28;'); };
    inst(geo, mat, blade, world); const last = world.children.at(-1); last.castShadow = false;
  }
  if (id !== 'meadow') world.add(weather(id, time));
  world.userData = { field, mini: T.mini, dispose() { scene.remove(world); tex.dispose(); world.traverse(m => { m.geometry?.dispose(); m.material?.dispose(); }); } };
  scene.add(world); return world;
}
