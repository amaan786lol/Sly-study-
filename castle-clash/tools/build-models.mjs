// Turns the Prisma 3D exports in ../source into ../models.js (small enough for phones).
// Run: npm i meshoptimizer && node build-models.mjs
import fs from 'fs';
import { MeshoptSimplifier as M } from 'meshoptimizer';
await M.ready;
const dir = new URL('../source/', import.meta.url);
const read = f => fs.readFileSync(new URL(f, dir), 'utf8');
const b64 = a => Buffer.from(a.buffer, a.byteOffset, a.byteLength).toString('base64');

// ---- man ----
const g = JSON.parse(read('man.gltf'));
const bin = Buffer.from(g.buffers[0].uri.split(',')[1], 'base64');
const acc = (i, T, n) => {
  const a = g.accessors[i], o = (g.bufferViews[a.bufferView].byteOffset || 0) + (a.byteOffset || 0);
  return new T(bin.buffer.slice(bin.byteOffset + o, bin.byteOffset + o + a.count * n * 4));
};
// Two levels of detail: "near" for fighters close to the camera, "far" for the rest.
const KEEP = {
  near: { skin: 5200, cloth: 6000, hair: 3000, pants: 2600, shoes: 2400, leather: 900, trim: 700, white: 700, iris: 400, black: 700, brow: 400, lips: 200 },
  far: { skin: 1700, cloth: 1900, hair: 900, pants: 800, shoes: 700, leather: 250, trim: 200, white: 160, iris: 120, black: 160, brow: 100, lips: 60 },
};
function man(keep) {
  const pos = [], nrm = [], idx = [], parts = [];
  for (const m of g.meshes) {
    const p = m.primitives[0], P = acc(p.attributes.POSITION, Float32Array, 3), N = acc(p.attributes.NORMAL, Float32Array, 3);
    let src = acc(p.indices, Uint32Array, 1);
    if (m.name === 'skin') { // drop the arm hidden inside the sleeve (it poked through) and the loose fingers (the game adds a fist)
      const out = [];
      for (let t = 0; t < src.length; t += 3) {
        const T = [src[t], src[t + 1], src[t + 2]];
        if (T.every(v => Math.abs(P[v * 3]) > 0.2 && P[v * 3 + 1] < 1.1 && (P[v * 3 + 1] > 0.8 || P[v * 3 + 1] < 0.672))) continue;
        out.push(...T);
      }
      src = new Uint32Array(out);
    }
    const [I] = M.simplify(src, P, 3, keep[m.name] * 3, 0.05);
    const map = new Map(), start = pos.length / 3;
    for (const i of I) {
      if (!map.has(i)) {
        map.set(i, pos.length / 3);
        for (let k = 0; k < 3; k++) { pos.push(Math.round(P[i * 3 + k] * 10000)); nrm.push(Math.round(N[i * 3 + k] * 127)); }
      }
      idx.push(map.get(i));
    }
    parts.push({ name: m.name, start, count: pos.length / 3 - start, color: g.materials[p.material].pbrMetallicRoughness.baseColorFactor.slice(0, 3).map(v => +v.toFixed(4)) });
  }
  console.log('man triangles', idx.length / 3);
  return { scale: 1e-4, pos: b64(new Int16Array(pos)), nrm: b64(new Int8Array(nrm)), idx: b64(new Uint16Array(idx)), parts };
}

// ---- castles (same shape, two palettes) ----
const mtl = f => Object.fromEntries([...read(f).matchAll(/newmtl \w+?_(\w+)\s+Kd ([\d.]+) ([\d.]+) ([\d.]+)/g)].map(m => [m[1], [+m[2], +m[3], +m[4]]]));
const V = [], tris = {};
let part;
for (const l of read('red_castle.obj').split('\n')) {
  const t = l.trim().split(/\s+/);
  if (t[0] === 'v') V.push(t.slice(1).map(Number));
  else if (t[0] === 'o') tris[part = t[1]] = [];
  else if (t[0] === 'f') tris[part].push(t.slice(1).map(s => V[parseInt(s) - 1]));
}
// The towers are 16-sided in the export. Take those faces out and rebuild them round, same radius and height.
const near = (a, b) => Math.abs(a - b) < 0.012;
const TOWERS = [[4, 4], [4, -4], [-4, 4], [-4, -4]].map(([x, z]) => ({ x, z, wall: [1.05, 0, 4.2], trim: [1.25, 4.2, 4.65], roof: [1.35, 4.65, 6.85] }));
{ // the keep tower: read its size from the file
  const span = name => { const P = tris[name].flat().filter(p => (name === 'wall' ? p[1] > 7.7 : name === 'trim' ? p[1] > 8.05 : p[1] < 8.15 && p[1] > 8.05)); const x = P.map(p => p[0]), z = P.map(p => p[2]); return { r: (Math.max(...x) - Math.min(...x)) / 2, z: (Math.max(...z) + Math.min(...z)) / 2 }; };
  const w = span('wall'), t = span('trim'), r = span('roof');
  TOWERS.push({ x: 0, z: w.z, wall: [w.r, 5.45, 7.75], trim: [t.r, 7.75, 8.1], roof: [r.r, 8.1, 10.7] });
  console.log('keep tower', TOWERS[4]);
}
const pos = [], nrm = [], uv = [], cparts = [];
const S = 1.5, push = (p, n, u, v) => { pos.push(...p.map(a => Math.round(a * 1000))); nrm.push(...n.map(a => Math.round(a * 127))); uv.push(u, v); };
for (const name in tris) {
  const start = pos.length / 3;
  if (name === 'gold') { // flags: rebuilt as cloth with enough strips to wave
    for (let f = 0; f < tris.gold.length; f += 12) {
      const P = tris.gold.slice(f, f + 12).flat(), lo = [0, 1, 2].map(k => Math.min(...P.map(p => p[k]))), hi = [0, 1, 2].map(k => Math.max(...P.map(p => p[k]))), z = (lo[2] + hi[2]) / 2;
      const N = 10, at = (i, y) => { const t = i / N; push([lo[0] + (hi[0] - lo[0]) * t, y ? hi[1] : lo[1], z], [0, 0, 1], t, y); };
      for (let i = 0; i < N; i++) { at(i, 0); at(i + 1, 0); at(i + 1, 1); at(i, 0); at(i + 1, 1); at(i, 1); }
    }
  } else for (const t of tris[name]) {
    if (['wall', 'trim', 'roof'].includes(name) && TOWERS.some(w => { const [r, y0, y1] = w[name]; return t.every(p => { const d = Math.hypot(p[0] - w.x, p[2] - w.z); return (near(d, r) || d < 0.012) && (near(p[1], y0) || near(p[1], y1)); }); })) continue;
    const a = t[0], e = t[1].map((v, k) => v - a[k]), f = t[2].map((v, k) => v - a[k]);
    let n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]]; const L = Math.hypot(...n) || 1; n = n.map(v => v / L);
    const A = n.map(Math.abs), ax = A[1] > A[0] && A[1] > A[2] ? 1 : A[0] > A[2] ? 0 : 2;
    for (const p of t) push(p, n, (ax === 0 ? p[2] : p[0]) * S, (ax === 1 ? p[2] : p[1]) * S);
  }
  const ring = (w, r0, r1, y0, y1, tile, count) => {
    const N = 40, sl = (r0 - r1) / Math.hypot(r0 - r1, y1 - y0), up = Math.sqrt(1 - sl * sl), len = Math.hypot(r0 - r1, y1 - y0);
    const at = (i, top) => { const a = i / N * Math.PI * 2, r = top ? r1 : r0; push([w.x + Math.cos(a) * r, top ? y1 : y0, w.z + Math.sin(a) * r], [Math.cos(a) * up, sl, Math.sin(a) * up], i / N * (count ?? Math.max(4, Math.round(2 * Math.PI * r0 * S / tile))) * tile, (top ? len : 0) * S + (count ? 0 : y0 * S)); };
    for (let i = 0; i < N; i++) { at(i, 0); at(i, 1); at(i + 1, 1); at(i, 0); at(i + 1, 1); at(i + 1, 0); }
  };
  for (const w of TOWERS) {
    if (name === 'wall') ring(w, w.wall[0], w.wall[0], w.wall[1], w.wall[2], 1.1);
    if (name === 'trim') {
      const [r, y0, y1] = w.trim, b = w.wall[1];
      ring(w, w.wall[0], r, y0 - 0.16, y0, 1.1); ring(w, r, r, y0, y1, 1.1); ring(w, r, w.wall[0], y1, y1 + 0.01, 1.1);
      ring(w, w.wall[0] + 0.12, w.wall[0] + 0.12, b, b + 0.3, 1.1); ring(w, w.wall[0] + 0.12, w.wall[0], b + 0.3, b + 0.42, 1.1); // stone foot
    }
    if (name === 'roof') { const [r, y0, y1] = w.roof; ring(w, r, 0, y0, y1, 0.7, 18); ring(w, 0.02, r, y0 - 0.001, y0, 0.7, 18); }
  }
  cparts.push({ name, start, count: pos.length / 3 - start });
}
const out = {
  man: { near: man(KEEP.near), far: man(KEEP.far) },
  castle: { scale: 1e-3, pos: b64(new Int16Array(pos)), nrm: b64(new Int8Array(nrm)), uv: b64(new Float32Array(uv)), parts: cparts, red: mtl('red_castle.mtl'), blue: mtl('blue_castle.mtl') },
};
fs.writeFileSync(new URL('../models.js', import.meta.url), '// Generated by tools/build-models.mjs from source/\nglobalThis.MODELS = ' + JSON.stringify(out, null, 1) + ';\n');
console.log('castle triangles', pos.length / 9);
