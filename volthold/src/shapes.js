// Shapes the skins are sculpted from.
import * as THREE from 'three';
import { Kit, rb, sph, tor, cyl, lathe, ext, warp, dq } from './kit.js';

export const H = Math.PI / 2, flat = g => (g.index ? g.toNonIndexed() : g);
export const mt = (c, m = 0, r = 0.5, e = 0) => ({ c, m, r, e });
/** Where the back plate sits on each frame. */
export const BZ = [-0.24, -0.33, -0.18, -0.2];

// ---------- shapes the skins share ----------
export const cone = (r, h, seg = 10) => lathe([[0, 0], [r, 0], [r * 0.5, h * 0.5], [0, h]], seg, 0.9);
/** Horn, claw or tail that starts at the origin, points up and curls towards +z. */
export function horn(len, r, curl) {
  const pts = [[0, 0]]; for (let i = 0; i <= 9; i++) pts.push([r * (1 - i / 9.4), len * i / 9]); const R = len / curl;
  return warp(lathe(pts, 12, 1), (x, y, z) => { const a = y / len * curl; return [x, Math.sin(a) * (R - z), R - Math.cos(a) * (R - z)]; });
}
/** Thick curved shell, open at the front: hoods and helmets. a: half width, v0..v1: height angles. */
export const shell = (r, a, v0, v1, t = 0.02) => warp(flat(new THREE.BoxGeometry(2, 2, 2, dq(26, 6), dq(14, 4), 1)), (x, y, z) => { const A = Math.PI + x * a, v = v0 + (v1 - v0) * (y + 1) / 2, R = r + z * t / 2; return [Math.sin(A) * Math.cos(v) * R, Math.sin(v) * R, Math.cos(A) * Math.cos(v) * R]; });
/** Hanging cloth, pinned at its top edge. torn: how ragged the hem is. */
export const cloth = (w, len, flare = 1.5, torn = 0) => warp(flat(new THREE.BoxGeometry(2, 1, 1, dq(30, 8), dq(14, 5), 1)), (x, y, z) => { const k = 0.5 - y, hem = 1 - torn * k * (0.5 + 0.5 * Math.sin(x * 11 + Math.sin(x * 23) * 1.4)); return [x * w / 2 * (1 + (flare - 1) * k), -k * len * hem, z * 0.018 + Math.sin(x * 9) * 0.035 * k * 1.3 + (1 - x * x) * -0.05 - k * 0.1]; });
export function gear(r, teeth, depth, hole = 0.5) {
  const p = []; for (let i = 0; i < teeth; i++) for (const [o, q] of [[-0.3, 0.84], [-0.17, 1], [0.17, 1], [0.3, 0.84]]) { const a = (i + o) / teeth * Math.PI * 2; p.push([Math.cos(a) * r * q, Math.sin(a) * r * q]); }
  const h = []; for (let i = 0; i < 24; i++) h.push([Math.cos(-i / 24 * Math.PI * 2) * r * hole, Math.sin(-i / 24 * Math.PI * 2) * r * hole]); return ext(p, depth, 0.008, [h]);
}
export const leaf = (l, w) => ext([[0, 0], [w * 0.8, l * 0.35], [w * 0.6, l * 0.7], [0, l], [-w * 0.6, l * 0.7], [-w * 0.8, l * 0.35]], 0.014, 0.004);
export const zig = (l, w = 0.012) => ext([[0, 0], [w * 2.4, l * 0.24], [w * 0.5, l * 0.42], [w * 2.6, l * 0.7], [w, l], [w * 0.6, l * 0.72], [-w * 1.4, l * 0.44], [w * 0.4, l * 0.26]], 0.016, 0.003);
export const gem = r => flat(new THREE.OctahedronGeometry(r));
export const sword = (k, p, r, handle, metal, blade) => { const g = new Kit(); g.add(rb(0.03, 0.62, 0.05, 0.012), blade, [0, 0, 0]); g.add(tor(0.036, 0.009), metal, [0, 0.33, 0], [H, 0, 0]); g.add(cyl(0.015, 0.015, 0.2, 10), handle, [0, 0.44, 0]); g.add(sph(0.02, 10, 8), metal, [0, 0.55, 0]); const M = new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), new THREE.Vector3(1, 1, 1)); for (const q of g.parts) k.parts.push({ ...q, M: M.clone().multiply(q.M) }); };

// ---------- sculpting: bodies with changing cross-sections, plates and cords that follow them, and cloth ----------
const catmull = (p, y) => { let i = 0; while (i < p.length - 2 && y > p[i + 1][0]) i++; const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(p.length - 1, i + 2)], t = Math.min(1, Math.max(0, (y - b[0]) / (c[0] - b[0]))), f = j => { const m = (c[j] - a[j]) / 2, n = (d[j] - b[j]) / 2, t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * b[j] + (t3 - 2 * t2 + t) * m + (3 * t2 - 2 * t3) * c[j] + (t3 - t2) * n; }; return [f(1), f(2), f(3)]; };
/** A solid whose oval cross-section changes with height. rows: [y, half width, half depth, z shift], bottom to top. mod adds relief. */
export function body(rows, mod = () => 0) {
  const R = rows.map(r => [r[0], r[1], r[2], r[3] || 0]), y0 = R[0][0], y1 = R.at(-1)[0];
  const at = (th, y, off = 0) => { const [a, b, c] = catmull(R, y), o = off + mod(th, y); return [Math.sin(th) * (a + o), y, Math.cos(th) * (b + o) + c]; };
  return { at,
    skin: (m = 36, n = 20) => warp(flat(new THREE.CylinderGeometry(1, 1, 1, dq(m, 8), dq(n, 5))), (x, y, z) => { const r = Math.hypot(x, z), q = at(Math.atan2(x, z), y0 + (y1 - y0) * (y + 0.5)), c = catmull(R, q[1])[2]; return [q[0] * r, q[1], c + (q[2] - c) * r]; }),
    /** Bend a flat piece onto the surface; x runs round the body. */
    on: (g, y = 0, th = 0, off = 0) => warp(flat(g), (x, v, z) => { const [a, b] = catmull(R, y + v); return at(th + x / ((a + b) / 2), y + v, off + z); }),
    /** A cord along [angle, y] points on the surface. */
    cord: (pts, r = 0.006, off = 0, n = 24) => path(pts.map(p => at(p[0], p[1], off)), r, n) };
}
export const path = (pts, r = 0.01, n = 24, seg = 7, closed = false) => flat(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)), closed), dq(n, 4), r, dq(seg, 3), closed));
/** Cushioned plate from rows of [y, left, right], fine enough to bend. */
export const plate = (rows, t = 0.022, nx = 10, ny = 12) => warp(flat(new THREE.BoxGeometry(2, 1, 1, dq(nx, 3), dq(ny, 3), 1)), (x, y, z) => {
  const v = Math.min(1, Math.max(0, y + 0.5)), Y = rows[0][0] + (rows.at(-1)[0] - rows[0][0]) * v; let i = 0; while (i < rows.length - 2 && Y > rows[i + 1][0]) i++; const a = rows[i], b = rows[i + 1], k = Math.min(1, Math.max(0, (Y - a[0]) / (b[0] - a[0]))), L = a[1] + (b[1] - a[1]) * k, R = a[2] + (b[2] - a[2]) * k, e = Math.max(Math.abs(x), Math.abs(2 * v - 1));
  return [L + (R - L) * (x + 1) / 2, Y, z > 0 ? t * 2 * z * (1 - 0.6 * e ** 8) : t * 0.8 * z]; });
/** Thick roll of fur or wool along a path. */
export function fur(pts, r, amp = 0.2, n = 70, closed = false, seg = 12) {
  const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)), closed), dq(n, 12), r, dq(seg, 5), closed), p = g.attributes.position, q = g.attributes.normal;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), h = Math.sin(x * 97 + y * 41) * Math.sin(y * 113 + z * 37) * Math.sin(z * 89 + x * 53), k = r * amp * (h + 0.5 * Math.sin(x * 190 + z * 170) * Math.sin(y * 210)); p.setXYZ(i, x + q.getX(i) * k, y + q.getY(i) * k, z + q.getZ(i) * k); }
  g.computeVertexNormals(); return flat(g);
}
/** Hanging cloth as a function: u across (-1..1), k down (0..1), off outwards. Trims and emblems use the same folds. */
export const drape = ({ w, len, flare = 1.6, folds = 8, deep = 0.05, hug = 0.1, back = 0.14, torn = 0 }) => (u, k, off = 0) => { const hem = 1 - torn * k * k * (0.5 + 0.5 * Math.sin(u * 13 + Math.sin(u * 29) * 1.6)); return [u * w / 2 * (1 + (flare - 1) * k ** 0.8), -k * len * hem, Math.sin(u * folds + 0.6) * deep * k + Math.sin(u * folds * 2.3) * deep * 0.25 * k - (1 - u * u) * 0.05 + u * u * hug * (1 - k) - back * k - off]; };
export const sheet = (fn, [u0, u1, k0, k1], t = 0.014, nu = 36, nk = 14, off = 0) => warp(flat(new THREE.BoxGeometry(1, 1, 1, dq(nu, 6), dq(nk, 4), 1)), (x, y, z) => fn(u0 + (u1 - u0) * (x + 0.5), k0 + (k1 - k0) * (0.5 - y), off - z * t));
