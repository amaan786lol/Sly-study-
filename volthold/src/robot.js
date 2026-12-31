// The robots: parts catalogue, model builder and the procedural animation rig.
// Model space: feet at y=0, facing +Z, the robot's left is +X. About 2.4 m tall.
import * as THREE from 'three';
import { Kit, rb, sph, dome, cap, tor, cyl, tube, lathe, ext, warp, taper, wrap, surfaceMaterial } from './kit.js';
import { SKINS, BZ, bands, orbitKit, floorRing, capeAt } from './skins.js';

export const FRAMES = [
  { id: 'vanguard', name: 'Vanguard', note: 'All-round frontline frame', hp: 100, sh: 60, speed: 1, sx: 0.4, sy: 0.55 },
  { id: 'titan', name: 'Titan', note: 'Slow, very hard to stop', hp: 145, sh: 70, speed: 0.88, sx: 0.47, sy: 0.57 },
  { id: 'wraith', name: 'Wraith', note: 'Fast and fragile', hp: 80, sh: 50, speed: 1.14, sx: 0.345, sy: 0.55 },
  { id: 'seraph', name: 'Seraph', note: 'Big shield, light body', hp: 75, sh: 105, speed: 1.02, sx: 0.4, sy: 0.55 },
];
export const HEADS = ['Sentinel', 'Cyclops', 'Falcon', 'Oracle', 'Samurai', 'Mantis', 'Lantern', 'Bulwark'];
export const SHOULDERS = ['Plated', 'Rounded', 'Winged', 'Fortress', 'Bare'];
export const LEGS = ['Strider', 'Raptor', 'Bastion', 'Blade'];
export const BACKS = ['Twin jets', 'Blade wings', 'Reactor', 'Antennas', 'Halo', 'None'];
export const FINISHES = [
  { name: 'Ceramic', m: 0.0, r: 0.34 }, { name: 'Matte', m: 0.0, r: 0.78 }, { name: 'Metal', m: 0.85, r: 0.36 },
  { name: 'Chrome', m: 1.0, r: 0.1 }, { name: 'Brushed', m: 0.95, r: 0.55 },
];
export const PATTERNS = ['Solid', 'Race line', 'Hazard', 'Camo', 'Fade', 'Hex mesh'];
export const PAINTS = ['#f2ede4', '#c9ccd0', '#6d757d', '#23272c', '#e2492f', '#f08a24', '#f2c230', '#8fae3c', '#2f7d5b', '#1c8f9c', '#3a6fd0', '#5b4bb8', '#a04a9e', '#d9738f', '#7a4a30', '#d3b98a'];
export const GLOWS = ['#ff5a2e', '#ffb020', '#fff0c0', '#7dff5a', '#2effc4', '#35c8ff', '#6f7bff', '#d65bff', '#ff4fa0', '#ff2b2b'];
/** [catalogue size, label] for every field in a look, in saved order. */
export const LOOK_FIELDS = [['frame', 4], ['head', 8], ['shoulder', 5], ['legs', 4], ['back', 6], ['finish', 5], ['pattern', 6], ['c1', 16], ['c2', 16], ['glow', 10], ['skin', SKINS.length + 1], ['lvl', 3]];
export const DEFAULT_LOOK = { frame: 0, head: 0, shoulder: 0, legs: 0, back: 0, finish: 0, pattern: 1, c1: 0, c2: 4, glow: 5, skin: 0, lvl: 0 };
/** One character per field: 0-9, a-z, then A-Z, because there are more than 36 skins. */
const DIGITS = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
export const encodeLook = l => LOOK_FIELDS.map(([k]) => DIGITS[l[k] | 0] || '0').join('');
export function decodeLook(s) {
  const o = {}; LOOK_FIELDS.forEach(([k, n], i) => { const c = String(s || '')[i], v = c ? DIGITS.indexOf(c) : -1; o[k] = v >= 0 && v < n ? v : DEFAULT_LOOK[k]; }); return o;
}
export const randomLook = (r = Math.random) => {
  const o = {}; for (const [k, n] of LOOK_FIELDS) o[k] = Math.floor(r() * n);
  while (o.c2 === o.c1) o.c2 = Math.floor(r() * 16);
  o.skin = o.lvl = 0; return o;
};

const palette = l => {
  const f = FINISHES[l.finish], sk = SKINS[l.skin - 1];
  if (sk) { const g = l.team === undefined ? sk.glow : GLOWS[l.glow], base = palette({ ...DEFAULT_LOOK }); return { ...base, G: { ...base.G, c: g }, g: { ...base.g, c: g }, L: { c: sk.glow, m: 0, r: 0.4, e: 2.4 }, ...sk.mat, P: { ...sk.mat.P, t: 1 } }; }
  return {
    P: { c: PAINTS[l.c1], m: f.m, r: f.r, t: 1 }, S: { c: PAINTS[l.c2], m: f.m * 0.8, r: f.r + 0.06 },
    D: { c: '#23262b', m: 0.75, r: 0.5 }, M: { c: '#a9afb6', m: 1, r: 0.3 }, B: { c: '#0c0e11', m: 0.2, r: 0.42 },
    K: { c: '#07090c', m: 0.6, r: 0.08 }, G: { c: GLOWS[l.glow], m: 0, r: 0.4, e: 2.6 }, g: { c: GLOWS[l.glow], m: 0, r: 0.4, e: 1.1 },
  };
};
const H = Math.PI / 2;

// ---------- torsos ----------
function chest(l, bare) {
  const k = new Kit(), f = l.frame, F = FRAMES[f];
  // clothed skins hide the frame; `bare` then names the material of the shoulders
  if (bare && bare !== true) { k.both(cyl(0.088, 0.088, 0.16, 24), bare, [F.sx - 0.07, F.sy, 0], [0, 0, H]); return k; }
  // spine and waist, shared
  for (let i = 0; i < 4; i++) k.add(warp(rb((l.frame === 1 ? 0.38 : l.frame === 2 ? 0.23 : 0.3) - i * 0.012, 0.062, l.frame === 1 ? 0.27 : 0.215, 0.025), (x, y, z) => [x, y, z]), i % 2 ? 'B' : 'D', [0, 0.03 + i * 0.062, -0.01]);
  const wx = l.frame === 1 ? 0.17 : l.frame === 2 ? 0.12 : 0.15; k.both(cyl(0.018, 0.018, 0.26, 10), 'M', [wx, 0.12, 0.05], [0.12, 0, -0.16]);
  k.both(cyl(0.028, 0.028, 0.14, 12), 'D', [wx - 0.007, 0.07, 0.045], [0.12, 0, -0.16]);
  // shoulder sockets
  k.both(cyl(0.085, 0.085, 0.16, 24), 'D', [F.sx - 0.07, F.sy, 0], [0, 0, H]);
  k.both(tor(0.082, 0.012), 'M', [F.sx - 0.015, F.sy, 0], [0, H, 0]);
  // neck
  k.add(cyl(0.07, 0.085, 0.12, 20), 'D', [0, 0.72, -0.01]);
  k.add(tor(0.078, 0.014), 'B', [0, 0.71, -0.01], [H, 0, 0]);
  if (bare) return k;
  if (f === 0) {
    k.add(taper(rb(0.6, 0.4, 0.36, 0.06, 3), 0.4, [1, 1], [0.62, 0.78]), 'D', [0, 0.45, -0.01]);
    // chest plates: two halves that wrap around, with a gap for the core
    const pec = () => ext([[0.05, 0.2], [0.27, 0.21], [0.33, 0.1], [0.3, -0.06], [0.16, -0.17], [0.09, -0.1], [0.05, 0.02]], 0.07, 0.018);
    k.both(wrap(pec(), 0.42), 'P', [0, 0.47, 0.215], [-0.1, 0, 0]);
    k.both(wrap(ext([[0.12, 0.05], [0.28, 0.05], [0.25, -0.02], [0.13, -0.025]], 0.05, 0.01), 0.4), 'S', [0, 0.61, 0.245], [-0.1, 0, 0]);
    k.add(ext([[-0.055, 0.12], [0.055, 0.12], [0.075, 0.03], [0.04, -0.13], [-0.04, -0.13], [-0.075, 0.03]], 0.07, 0.014), 'S', [0, 0.42, 0.2], [-0.05, 0, 0]);
    k.add(cyl(0.036, 0.036, 0.03, 24), 'G', [0, 0.45, 0.238], [H, 0, 0]); k.add(tor(0.044, 0.009), 'M', [0, 0.45, 0.243]);
    k.both(rb(0.02, 0.11, 0.24, 0.008), 'P', [0.255, 0.36, 0.0], [0, 0, -0.32]); k.both(rb(0.022, 0.012, 0.18, 0.004), 'G', [0.27, 0.37, 0.0], [0, 0, -0.32]);
    k.add(ext([[-0.19, 0.03], [0.19, 0.03], [0.14, -0.05], [-0.14, -0.05]], 0.05, 0.012), 'P', [0, 0.26, 0.15], [-0.15, 0, 0]);
    k.add(ext([[-0.12, 0.03], [0.12, 0.03], [0.09, -0.045], [-0.09, -0.045]], 0.045, 0.01), 'P', [0, 0.165, 0.135], [-0.05, 0, 0]);
    k.both(taper(rb(0.17, 0.07, 0.3, 0.028), 0.07, [0.8, 0.85]), 'P', [0.17, 0.685, -0.02], [0, 0, -0.14]);
    k.add(taper(rb(0.44, 0.36, 0.1, 0.03), 0.36, [1, 1], [0.6, 0.8]), 'P', [0, 0.48, -0.2]);
  } else if (f === 1) {
    k.add(taper(rb(0.8, 0.5, 0.5, 0.09, 3), 0.5, [1, 1], [0.66, 0.74]), 'D', [0, 0.46, 0]);
    k.add(wrap(ext([[-0.38, 0.17], [-0.3, 0.24], [0.3, 0.24], [0.38, 0.17], [0.36, -0.03], [0.2, -0.16], [-0.2, -0.16], [-0.36, -0.03]], 0.13, 0.03, [[[-0.09, 0.09], [0.09, 0.09], [0.12, 0.03], [0.07, -0.09], [-0.07, -0.09], [-0.12, 0.03]]]), 0.85), 'P', [0, 0.5, 0.29], [-0.08, 0, 0]);
    k.add(cyl(0.085, 0.085, 0.06, 28), 'B', [0, 0.49, 0.25], [H, 0, 0]); k.add(cyl(0.05, 0.062, 0.05, 28), 'G', [0, 0.49, 0.27], [H, 0, 0]);
    for (let i = -1; i < 2; i++) k.add(rb(0.17, 0.014, 0.022, 0.006), 'M', [0, 0.49 + i * 0.045, 0.325]);
    k.both(wrap(ext([[0.16, 0.03], [0.34, 0.05], [0.33, -0.02], [0.18, -0.04]], 0.06, 0.012), 0.85), 'S', [0, 0.645, 0.345], [-0.08, 0, 0]);
    k.both(taper(rb(0.28, 0.13, 0.46, 0.05, 3), 0.13, [0.8, 0.84]), 'P', [0.25, 0.745, -0.02], [0, 0, -0.1]);
    k.both(rb(0.12, 0.02, 0.3, 0.008), 'S', [0.25, 0.815, -0.02], [0, 0, -0.1]);
    for (let i = 0; i < 3; i++) k.both(rb(0.022, 0.034, 0.26, 0.008), i % 2 ? 'B' : 'M', [0.35 - i * 0.02, 0.42 - i * 0.05, 0.02], [0, 0, -0.3]);
    k.add(taper(rb(0.42, 0.15, 0.13, 0.035), 0.15, [1, 1], [0.7, 0.8]), 'P', [0, 0.2, 0.13]); k.add(rb(0.12, 0.11, 0.05, 0.012), 'S', [0, 0.2, 0.185]);
    k.add(taper(rb(0.62, 0.46, 0.13, 0.045), 0.46, [1, 1], [0.7, 0.8]), 'P', [0, 0.5, -0.27]);
    for (let i = 0; i < 4; i++) k.add(rb(0.3, 0.02, 0.02, 0.006), 'B', [0, 0.6 - i * 0.05, -0.337]);
  } else if (f === 2) {
    k.add(taper(rb(0.44, 0.4, 0.26, 0.06, 3), 0.4, [1, 1], [0.5, 0.7]), 'D', [0, 0.45, 0]);
    for (let i = 0; i < 4; i++) k.both(wrap(ext([[0.02, 0.012], [0.2 - i * 0.026, 0.05], [0.215 - i * 0.026, 0.022], [0.03, -0.022]], 0.04, 0.008), 0.26), i ? 'P' : 'S', [0, 0.44 - i * 0.064, 0.155 - i * 0.012], [-0.05, 0, 0]);
    k.both(wrap(ext([[0.012, 0.03], [0.14, 0.15], [0.26, 0.13], [0.27, 0.04], [0.13, -0.05], [0.012, -0.08]], 0.055, 0.014), 0.3), 'P', [0, 0.55, 0.185], [-0.16, 0, 0]);
    k.add(ext([[0, 0.09], [0.02, 0.03], [0, -0.12], [-0.02, 0.03]], 0.03, 0.006), 'G', [0, 0.52, 0.215], [-0.16, 0, 0]);
    k.both(ext([[0, 0], [0.06, 0.02], [0.09, 0.2], [0.055, 0.17], [0.03, 0.06]], 0.24, 0.012), 'S', [0.08, 0.66, -0.03]);
    k.add(taper(rb(0.3, 0.4, 0.07, 0.025), 0.4, [1, 1], [0.35, 0.8]), 'P', [0, 0.46, -0.145]);
    for (let i = 0; i < 5; i++) k.add(taper(rb(0.05, 0.045, 0.07, 0.012), 0.045, [0.7, 0.6]), 'D', [0, 0.3 + i * 0.075, -0.195]);
  } else {
    // smooth shells
    const shell = warp(sph(0.3, 40, 28), (x, y, z) => { const t = (y + 0.3) / 0.6, w = 0.62 + 0.55 * Math.sin(Math.min(1, t * 1.15) * H); return [x * w * 1.12, y * 0.84, z * w * 0.72]; });
    k.add(shell, 'P', [0, 0.47, 0.0]);
    k.add(wrap(ext([[-0.2, 0.2], [0.2, 0.2], [0.12, 0.02], [0.03, -0.15], [-0.03, -0.15], [-0.12, 0.02]], 0.05, 0.02), 0.32), 'S', [0, 0.49, 0.215], [-0.14, 0, 0]);
    k.add(sph(0.05, 24, 16), 'G', [0, 0.52, 0.225], [0, 0, 0], [1, 1, 0.5]); k.add(tor(0.062, 0.01), 'M', [0, 0.52, 0.232], [-0.14, 0, 0]);
    k.both(warp(tor(0.22, 0.012, 1.5), (x, y, z) => [x, y, z]), 'g', [0.03, 0.42, 0.185], [0, 0.3, -1.15]);
    k.add(tube(0.15, 0.1, 0.09, 36, 0.02), 'P', [0, 0.7, -0.01]); k.add(tor(0.128, 0.01), 'G', [0, 0.748, -0.01], [H, 0, 0]);
    k.add(warp(sph(0.15, 28, 18), (x, y, z) => [x, y * 0.7, z * 0.8]), 'P', [0, 0.2, 0.01]);
  }
  return k;
}
function hips(l, bare) {
  const k = new Kit(), big = l.frame === 1 ? 1.2 : l.frame === 2 ? 0.9 : 1;
  k.add(taper(rb(0.28 * big, 0.15, 0.22, 0.04), 0.15, [1, 1], [0.7, 0.8]), 'D', [0, 0, 0]);
  if (bare) return k; k.both(cyl(0.075, 0.075, 0.1, 22), 'M', [0.14 * big, -0.03, 0], [0, 0, H]);
  k.add(ext([[-0.085, 0.07], [0.085, 0.07], [0.07, -0.05], [0, -0.13], [-0.07, -0.05]], 0.05, 0.014), 'P', [0, -0.005, 0.125], [0.08, 0, 0]);
  k.add(ext([[-0.03, 0.03], [0.03, 0.03], [0, -0.05]], 0.02, 0.004), 'G', [0, 0.0, 0.155], [0.08, 0, 0]);
  k.add(ext([[-0.1, 0.07], [0.1, 0.07], [0.06, -0.1], [-0.06, -0.1]], 0.05, 0.014), 'P', [0, -0.005, -0.12], [-0.08, 0, 0]);
  if (l.frame !== 2) k.both(wrap(ext([[-0.08, 0.07], [0.08, 0.07], [0.095, -0.06], [0.04, -0.13], [-0.05, -0.12]], 0.035, 0.01), 0.16), 'S', [0.155 * big + 0.045, 0.015, 0], [0, H, 0]);
  k.add(tube(0.16 * big, 0.12, 0.045, 28), 'D', [0, 0.075, 0], [0, 0, 0], [1, 1, 0.82]);
  return k;
}

// ---------- heads ----------
function head(l) {
  const k = new Kit(), h = l.head;
  k.add(cyl(0.055, 0.06, 0.08, 18), 'D', [0, 0.0, -0.01]);
  if (h === 0) { // Sentinel: full helmet, wide visor
    k.add(warp(sph(0.145, 32, 24), (x, y, z) => [x * (y < 0 ? 0.92 + y * 0.6 : 0.95), y * 1.12, z * 1.12]), 'P', [0, 0.145, -0.01]);
    k.add(wrap(ext([[-0.17, 0.05], [0.17, 0.05], [0.15, -0.025], [0.05, -0.05], [-0.05, -0.05], [-0.15, -0.025]], 0.04, 0.01), 0.15), 'K', [0, 0.155, 0.147]);
    k.add(wrap(rb(0.26, 0.022, 0.012, 0.005), 0.165), 'G', [0, 0.162, 0.167]);
    k.add(taper(rb(0.15, 0.085, 0.09, 0.022), 0.085, [1, 1], [0.7, 0.8]), 'S', [0, 0.055, 0.09]);
    k.both(cyl(0.042, 0.042, 0.03, 20), 'D', [0.138, 0.14, -0.01], [0, 0, H]); k.both(rb(0.012, 0.13, 0.03, 0.005), 'S', [0.155, 0.19, -0.03], [-0.35, 0, 0]);
    k.add(taper(rb(0.035, 0.05, 0.25, 0.012), 0.05, [0.6, 0.8]), 'S', [0, 0.3, -0.02], [-0.08, 0, 0]);
  } else if (h === 1) { // Cyclops: one huge lens
    k.add(warp(rb(0.27, 0.24, 0.27, 0.07, 4), (x, y, z) => [x * (1 - Math.abs(y) * 0.6), y, z]), 'P', [0, 0.145, -0.02]);
    k.add(tube(0.098, 0.07, 0.07, 36, 0.012), 'D', [0, 0.15, 0.125], [H, 0, 0]); k.add(cyl(0.074, 0.074, 0.03, 32), 'K', [0, 0.15, 0.125], [H, 0, 0]);
    k.add(cyl(0.03, 0.038, 0.02, 28), 'G', [0, 0.15, 0.145], [H, 0, 0]); k.add(tor(0.056, 0.005), 'G', [0, 0.15, 0.143]);
    k.both(rb(0.03, 0.1, 0.12, 0.012), 'S', [0.143, 0.14, -0.02]); k.add(cyl(0.006, 0.009, 0.2, 8), 'M', [0.1, 0.33, -0.08], [-0.2, 0, -0.1]); k.add(sph(0.012, 10, 8), 'G', [0.11, 0.43, -0.1]);
  } else if (h === 2) { // Falcon: beaked, swept back
    k.add(warp(sph(0.13, 32, 22), (x, y, z) => [x * (z > 0 ? 1 - z * 3.6 : 1 + z * 0.8), y * 1.08 - Math.max(0, z) * 0.35, z * (z > 0 ? 1.65 : 1.35)]), 'P', [0, 0.16, -0.02]);
    k.both(ext([[-0.06, 0], [0.04, 0.026], [0.055, 0.005], [0, -0.016]], 0.02, 0.004), 'G', [0.088, 0.165, 0.078], [0, 1.1, -0.1]);
    k.both(ext([[0, 0], [0.07, 0.035], [0.3, 0.12], [0.12, -0.02], [0.02, -0.045]], 0.022, 0.007), 'S', [0.112, 0.17, -0.01], [0, H - 0.12, 0]);
    k.add(taper(rb(0.09, 0.05, 0.14, 0.018), 0.05, [1, 1], [0.6, 0.8]), 'D', [0, 0.055, 0.06]);
  } else if (h === 3) { // Oracle: dark glass orb in a crown
    k.add(sph(0.135, 36, 26), 'K', [0, 0.165, 0]); k.add(sph(0.05, 20, 14), 'G', [0, 0.17, 0.098]);
    k.add(tor(0.142, 0.016), 'P', [0, 0.165, 0], [0, 0, 0]); k.add(tube(0.152, 0.13, 0.04, 40), 'P', [0, 0.09, 0]);
    k.add(warp(dome(0.15, 1.0), (x, y, z) => [x, y, z]), 'P', [0, 0.17, -0.018], [-0.55, 0, 0]);
    for (let i = -2; i < 3; i++) k.add(taper(rb(0.022, 0.12, 0.012, 0.005), 0.12, [0.25, 0.6]), 'S', [Math.sin(i * 0.42) * 0.13, 0.33 - Math.abs(i) * 0.02, -0.06 - Math.cos(i * 0.42) * 0.03], [-0.25, 0, -i * 0.28]);
  } else if (h === 4) { // Samurai: kabuto crest and flared guard
    k.add(warp(dome(0.155), (x, y, z) => [x, y * 0.95, z * 1.1]), 'P', [0, 0.17, -0.01]); k.add(taper(rb(0.23, 0.18, 0.22, 0.04), 0.18, [1, 1], [0.7, 0.8]), 'D', [0, 0.11, 0]);
    k.both(ext([[0, 0], [0.03, 0], [0.13, 0.17], [0.1, 0.24], [0.075, 0.13], [0, 0.03]], 0.018, 0.006), 'S', [0.012, 0.235, 0.14], [-0.15, 0, 0]);
    k.both(rb(0.06, 0.014, 0.02, 0.005), 'G', [0.048, 0.145, 0.115], [0, 0.2, 0.22]);
    for (let i = 0; i < 3; i++) k.add(warp(tube(0.165 + i * 0.022, 0.15 + i * 0.02, 0.04, 36, 0.008), (x, y, z) => [x, y, z > 0.06 ? 0.06 + (z - 0.06) * 0.1 : z]), i % 2 ? 'S' : 'P', [0, 0.16 - i * 0.04, -0.03]);
    k.add(ext([[-0.07, 0.03], [0.07, 0.03], [0.05, -0.05], [0, -0.075], [-0.05, -0.05]], 0.04, 0.01), 'P', [0, 0.07, 0.115], [0.1, 0, 0]);
  } else if (h === 5) { // Mantis: triangular, big side eyes
    k.add(warp(sph(0.14, 32, 22), (x, y, z) => { const t = (y + 0.14) / 0.28; return [x * (0.3 + t * 0.95), y * 1.15, z * (0.7 + t * 0.3)]; }), 'P', [0, 0.155, 0]);
    k.both(warp(sph(0.062, 24, 16), (x, y, z) => [x * 0.65, y * 1.35, z]), 'G', [0.112, 0.195, 0.055], [0.1, 0.2, -0.42]);
    k.both(warp(cyl(0.004, 0.01, 0.3, 8), (x, y, z) => [x, y, z - y * y * 1.6]), 'D', [0.055, 0.4, -0.05], [-0.5, 0, -0.3]);
    k.add(ext([[-0.04, 0.03], [0.04, 0.03], [0.015, -0.06], [-0.015, -0.06]], 0.03, 0.008), 'S', [0, 0.05, 0.075], [0.3, 0, 0]);
  } else if (h === 6) { // Lantern: caged flame of light
    k.add(cyl(0.08, 0.08, 0.17, 28, 0.03), 'G', [0, 0.16, 0]); k.add(cyl(0.12, 0.135, 0.04, 28), 'P', [0, 0.06, 0]); k.add(lathe([[0, 0.09], [0.02, 0.085], [0.05, 0.05], [0.145, 0.015], [0.145, 0], [0, 0]], 32), 'P', [0, 0.25, 0]);
    for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283 + 0.45; k.add(cyl(0.009, 0.009, 0.19, 8), 'D', [Math.sin(a) * 0.112, 0.155, Math.cos(a) * 0.112]); }
    k.add(tor(0.112, 0.008), 'S', [0, 0.16, 0], [H, 0, 0]); k.add(tor(0.03, 0.007), 'M', [0, 0.36, 0]);
  } else { // Bulwark: riot-helmet slab
    k.add(taper(rb(0.3, 0.25, 0.28, 0.05, 3), 0.25, [0.78, 0.8]), 'D', [0, 0.14, -0.02]);
    k.add(wrap(ext([[-0.15, 0.15], [0.15, 0.15], [0.17, 0.03], [0.13, -0.13], [-0.13, -0.13], [-0.17, 0.03]], 0.045, 0.014, [[[-0.11, 0.055], [0.11, 0.055], [0.1, 0.02], [-0.1, 0.02]]]), 0.22), 'P', [0, 0.155, 0.14], [-0.06, 0, 0]);
    k.add(rb(0.24, 0.04, 0.02, 0.006), 'G', [0, 0.193, 0.122]); for (let i = 0; i < 3; i++) k.add(rb(0.09, 0.01, 0.02, 0.004), 'B', [0, 0.1 - i * 0.024, 0.164]);
    k.both(rb(0.035, 0.16, 0.16, 0.014), 'S', [0.15, 0.13, -0.03]);
  }
  return k;
}

// ---------- limbs (left side; the right is mirrored) ----------
const UA = 0.33, FA = 0.33, TH = 0.52, SH = 0.52, ANK = 0.15;
function upperArm(l, bare) {
  const k = new Kit(), big = l.frame === 1 ? 1.22 : l.frame === 2 ? 0.86 : 1;
  k.add(sph(0.082 * big), 'D'); k.add(cyl(0.05 * big, 0.044 * big, UA, 18), 'D', [0, -UA / 2, 0]);
  if (bare) return k; k.add(cyl(0.015, 0.015, UA * 0.8, 10), 'M', [0.02, -UA / 2, -0.055 * big]);
  k.add(taper(rb(0.125 * big, 0.19, 0.135 * big, 0.035), 0.19, [1, 1], [0.78, 0.82]), l.frame === 3 ? 'S' : 'P', [0.012, -0.2, 0]);
  return k;
}
function pauldron(l) {
  const k = new Kit(), big = l.frame === 1 ? 1.22 : l.frame === 2 ? 0.86 : 1, s = l.shoulder;
  if (s === 0) {
    k.add(wrap(ext([[-0.13, 0.1], [0.13, 0.1], [0.15, -0.02], [0.07, -0.16], [-0.07, -0.16], [-0.15, -0.02]], 0.05, 0.016), 0.17), 'P', [0.085 * big, 0.02, 0], [0, H, 0], big);
    k.add(wrap(ext([[-0.1, 0.05], [0.1, 0.05], [0.07, -0.05], [-0.07, -0.05]], 0.03, 0.01), 0.17), 'S', [0.125 * big, 0.0, 0], [0, H, 0], big); k.add(taper(rb(0.18, 0.06, 0.26, 0.025), 0.06, [0.8, 0.8]), 'P', [0.02, 0.125 * big, 0], [0, 0, -0.18], big);
    k.add(rb(0.01, 0.012, 0.13, 0.003), 'G', [0.148 * big, -0.012, 0]);
  } else if (s === 1) {
    k.add(warp(dome(0.165, 1.9), (x, y, z) => [x * 0.95, y * 0.95, z]), 'P', [0.02, 0.0, 0], [0, 0, -0.42], big); k.add(tor(0.153, 0.013), 'S', [0.02, 0, 0], [H, -0.42, 0], big);
    k.add(cyl(0.05, 0.05, 0.02, 24), 'S', [0.098 * big, 0.125 * big, 0], [0, 0, -0.62]); k.add(cyl(0.028, 0.028, 0.02, 20), 'G', [0.104 * big, 0.133 * big, 0], [0, 0, -0.62]);
  } else if (s === 2) {
    for (let i = 0; i < 3; i++) k.add(ext([[0, 0], [0.09, 0.07], [0.3 - i * 0.05, 0.17 - i * 0.05], [0.13, 0], [0.03, -0.05]], 0.17 - i * 0.03, 0.012), i === 1 ? 'S' : 'P', [0.0, 0.055 - i * 0.06, 0], [0, 0, 0.1 - i * 0.36], big);
    k.add(rb(0.12, 0.01, 0.012, 0.003), 'G', [0.14 * big, 0.155 * big, 0.08], [0, 0, 0.62]);
  } else if (s === 3) {
    k.add(taper(rb(0.27, 0.25, 0.32, 0.05, 3), 0.25, [0.82, 0.8]), 'P', [0.075, 0.05, 0], [0, 0, -0.1], big); k.add(rb(0.05, 0.13, 0.2, 0.016), 'S', [0.205 * big, 0.03, 0], [0, 0, 0.0]);
    for (let i = -1; i < 2; i++) k.add(rb(0.02, 0.09, 0.02, 0.005), 'G', [0.226 * big, 0.03, i * 0.055]); k.add(tube(0.045, 0.03, 0.05, 20), 'D', [0.08, 0.05, 0.155 * big], [H, 0, 0]);
  } else k.add(tor(0.075 * big, 0.014), 'S', [0.045, 0.0, 0], [0, H, 0]);
  return k;
}
function foreArm(l, bare) {
  const k = new Kit(), big = l.frame === 1 ? 1.25 : l.frame === 2 ? 0.88 : 1;
  k.add(cyl(0.056 * big, 0.056 * big, 0.12 * big, 20), 'D', [0, 0, 0], [0, 0, H]); k.add(cyl(0.034 * big, 0.034 * big, 0.135 * big, 18), 'M', [0, 0, 0], [0, 0, H]);
  k.add(cyl(0.042 * big, 0.036 * big, FA, 18), 'D', [0, -FA / 2, 0]); if (bare) return k;
  if (l.frame === 3) k.add(warp(cap(0.066, 0.14), (x, y, z) => [x * (1 + y * 0.9), y, z * (1 + y * 0.9)]), 'P', [0, -0.18, 0]);
  else {
    k.add(taper(rb(0.13 * big, 0.23, 0.14 * big, 0.034), 0.23, [1.05, 1.08], [0.72, 0.75]), 'P', [0.008, -0.175, 0]);
    k.add(ext([[-0.045, 0.12], [0.045, 0.12], [0.035, -0.1], [0, -0.13], [-0.035, -0.1]], 0.03, 0.01), 'S', [0.075 * big, -0.165, 0], [0, H, 0.08]);
  }
  k.add(rb(0.012, 0.1, 0.016, 0.004), 'G', [0.09 * big, -0.165, 0], [0, 0, 0.08]);
  // hand
  const y = -FA;
  k.add(cyl(0.03, 0.034, 0.04, 14), 'M', [0, y + 0.01, 0]); k.add(rb(0.05 * big, 0.085, 0.09 * big, 0.018), 'D', [0, y - 0.05, 0]); k.add(rb(0.024, 0.06, 0.075 * big, 0.01), 'P', [0.032 * big, y - 0.045, 0]);
  for (let i = 0; i < 4; i++) { const z = (-0.033 + i * 0.022) * big; k.add(cap(0.0095, 0.032), 'B', [0, y - 0.107, z], [0, 0, 0.15]); k.add(cap(0.009, 0.026), 'D', [-0.024, y - 0.128, z], [0, 0, 1.25]); }
  k.add(cap(0.011, 0.04), 'D', [-0.03, y - 0.05, 0.045 * big], [0.7, 0, 0.6]);
  return k;
}
function thigh(l, bare) {
  const k = new Kit(), t = l.legs, big = t === 2 ? 1.25 : t === 3 ? 0.82 : 1;
  k.add(sph(0.075 * big), 'D'); k.add(cyl(0.058 * big, 0.046 * big, TH, 18), 'D', [0, -TH / 2, 0]);
  if (bare) return k; k.add(cyl(0.016, 0.016, TH * 0.7, 10), 'M', [0, -TH * 0.55, -0.07 * big]); k.add(cyl(0.025, 0.025, TH * 0.34, 12), 'D', [0, -TH * 0.4, -0.07 * big]);
  if (t === 3) { k.add(warp(cap(0.078, 0.25), (x, y, z) => [x * (0.86 + y * 0.8), y, z * (0.95 + y * 0.9)]), 'P', [0.005, -0.23, 0.008]); k.add(ext([[-0.02, 0.14], [0.02, 0.14], [0.012, -0.14], [-0.012, -0.14]], 0.02, 0.006), 'S', [0, -0.24, 0.092], [0.09, 0, 0]); }
  else {
    k.add(taper(rb(0.17 * big, 0.33, 0.19 * big, 0.05, 3), 0.33, [1, 1], [0.76, 0.76]), 'P', [0.008, -0.21, 0.01]);
    k.add(wrap(ext([[-0.06, 0.13], [0.06, 0.13], [0.07, 0], [0.04, -0.15], [-0.04, -0.15], [-0.07, 0]], 0.03, 0.01), 0.12), 'S', [0.0, -0.2, 0.115 * big], [0.1, 0, 0]);
    k.add(rb(0.012, 0.16, 0.02, 0.004), 'G', [0.09 * big, -0.2, 0], [0, 0, 0.07]);
    if (t === 2) k.add(taper(rb(0.05, 0.28, 0.22, 0.02), 0.28, [1, 1], [0.8, 0.7]), 'P', [0.125, -0.19, 0], [0, 0, 0.05]);
  }
  return k;
}
function shin(l, bare) {
  const k = new Kit(), t = l.legs, big = t === 2 ? 1.28 : t === 3 ? 0.82 : 1, b = t === 1 ? -1 : 1;
  k.add(cyl(0.066 * big, 0.066 * big, 0.14 * big, 22), 'D', [0, 0, 0], [0, 0, H]); k.add(cyl(0.038 * big, 0.038 * big, 0.16 * big, 18), 'M', [0, 0, 0], [0, 0, H]);
  k.add(cyl(0.045 * big, 0.036 * big, SH, 18), 'D', [0, -SH / 2, 0]); if (bare) return k;
  if (t === 1) {
    k.add(cyl(0.017, 0.017, 0.34, 10), 'M', [0, -0.25, 0.065]); k.add(cyl(0.027, 0.027, 0.17, 12), 'D', [0, -0.17, 0.065]);
    k.add(ext([[-0.02, 0.05], [0.1, 0.04], [0.135, -0.1], [0.075, -0.4], [0.03, -0.42], [0.0, -0.2]], 0.13, 0.025), 'P', [0, 0, 0], [0, H, 0]);
    k.add(ext([[0.09, 0.03], [0.17, 0.09], [0.14, -0.12]], 0.05, 0.012), 'S', [0, 0, 0], [0, H, 0]); k.add(rb(0.012, 0.2, 0.014, 0.004), 'G', [0.072, -0.2, -0.05], [-0.12, 0, 0]);
  } else if (t === 3) {
    k.add(warp(cap(0.07, 0.3), (x, y, z) => [x * (0.8 + y * 1.1), y, z * (0.9 + y * 1.1)]), 'P', [0, -0.24, 0]);
    k.add(ext([[0, 0.1], [0.055, 0.02], [0.02, -0.4], [0, -0.42]], 0.03, 0.01), 'S', [0, 0.0, 0.045], [0, -H, 0]); k.add(ext([[0, 0], [0.13, 0.1], [0.05, -0.18]], 0.025, 0.008), 'S', [0, -0.12, -0.05], [0, H, 0]);
    k.add(rb(0.01, 0.25, 0.012, 0.003), 'G', [0.062, -0.2, 0.02]);
  } else {
    k.add(taper(rb(0.165 * big, 0.37, 0.19 * big, 0.045, 3), 0.37, [1, 1], [0.7, 0.68]), 'P', [0, -0.24, -0.008]);
    k.add(ext([[-0.06, 0.09], [0.06, 0.09], [0.075, 0.02], [0.045, -0.09], [-0.045, -0.09], [-0.075, 0.02]], 0.05, 0.016), 'S', [0, 0.0, 0.085 * big], [0.1, 0, 0], big);
    k.add(wrap(ext([[-0.05, 0.13], [0.05, 0.13], [0.03, -0.15], [-0.03, -0.15]], 0.03, 0.01), 0.12), 'P', [0, -0.24, 0.1 * big], [0.08, 0, 0], big);
    k.add(tube(0.045 * big, 0.028 * big, 0.09, 20), 'D', [0, -0.1, -0.105 * big], [0.25, 0, 0]); k.add(cyl(0.028 * big, 0.028 * big, 0.02, 16), 'G', [0, -0.13, -0.115 * big], [0.25, 0, 0]);
    k.both(rb(0.01, 0.17, 0.016, 0.003), 'G', [0.074 * big, -0.24, 0.025], [0, 0, -0.06]);
  }
  return k;
}
function foot(l, bare) {
  const k = new Kit(), t = l.legs, big = t === 2 ? 1.3 : t === 3 ? 0.85 : 1, y = -ANK;
  k.add(sph(0.05 * big), 'M'); k.add(taper(rb(0.09 * big, 0.11, 0.11 * big, 0.025), 0.11, [0.8, 0.7]), 'D', [0, -0.05, 0]); if (bare) return k;
  if (t === 1) for (const a of [-0.32, 0.32, Math.PI]) {
    const L = a > 1 ? 0.13 : 0.22; k.add(ext([[0, 0], [0, 0.065], [L * 0.45, 0.055], [L, 0.012], [L, 0]], 0.062, 0.014), 'P', [Math.sin(a) * 0.03, y + 0.002, Math.cos(a) * 0.03], [0, a - H, 0]);
    k.add(ext([[0, 0], [0, 0.028], [0.055, 0]], 0.04, 0.006), 'M', [Math.sin(a) * L * 1.08, y, Math.cos(a) * L * 1.08], [0, a - H, 0]);
  } else if (t === 3) {
    k.add(ext([[-0.09, 0], [-0.07, 0.07], [0.0, 0.1], [0.1, 0.05], [0.25, 0.008], [0.25, 0]], 0.075, 0.018), 'P', [0, y, 0], [0, -H, 0]); k.add(rb(0.082, 0.012, 0.2, 0.004), 'g', [0, y + 0.018, 0.04]);
  } else {
    k.add(ext([[-0.12, 0.02], [-0.11, 0.075], [-0.03, 0.12], [0.06, 0.1], [0.17, 0.06], [0.2, 0.02]], 0.13, 0.024), 'P', [0, y, 0], [0, -H, 0], big); k.add(rb(0.14 * big, 0.03, 0.34 * big, 0.012), 'B', [0, y + 0.015, 0.04 * big]);
    k.add(rb(0.142 * big, 0.034, 0.085 * big, 0.012), 'S', [0, y + 0.045, 0.165 * big], [0.2, 0, 0]);
  }
  return k;
}
function back(l) {
  const k = new Kit(), b = l.back, z = [-0.24, -0.33, -0.18, -0.2][l.frame];
  if (b === 0) {
    k.both(lathe([[0.03, -0.24], [0.075, -0.24], [0.05, -0.15], [0.078, -0.1], [0.082, 0.14], [0.05, 0.21], [0, 0.22]], 28), 'P', [0.13, 0.5, z - 0.07], [0.12, 0, 0]);
    k.both(tor(0.081, 0.01), 'S', [0.13, 0.55, z - 0.065], [H + 0.12, 0, 0]); k.both(cyl(0.055, 0.05, 0.02, 20), 'G', [0.13, 0.275, z - 0.043], [0.12, 0, 0]);
    k.add(rb(0.14, 0.2, 0.09, 0.025), 'D', [0, 0.5, z - 0.02]); k.add(rb(0.02, 0.12, 0.02, 0.005), 'G', [0, 0.5, z - 0.068]);
  } else if (b === 1) {
    k.add(taper(rb(0.18, 0.26, 0.09, 0.03), 0.26, [0.8, 0.8]), 'D', [0, 0.52, z - 0.02]);
    for (let i = 0; i < 4; i++) { const a = 0.95 - i * 0.42, L = 0.68 - i * 0.09;
      k.both(ext([[0, -0.03], [L * 0.35, -0.055], [L, 0.03], [L * 0.3, 0.05], [0, 0.03]], 0.02, 0.006), i % 2 ? 'S' : 'P', [0.07, 0.56 - i * 0.03, z - 0.05 - i * 0.012], [0, 0.45, a]);
      k.both(rb(L * 0.55, 0.009, 0.026, 0.003), 'G', [0.07 + Math.cos(a) * L * 0.42 * 0.9, 0.56 - i * 0.03 + Math.sin(a) * L * 0.42, z - 0.05 - i * 0.012 - Math.cos(a) * L * 0.42 * 0.435], [0, 0.45, a]); }
  } else if (b === 2) {
    k.add(tube(0.17, 0.12, 0.11, 36, 0.02), 'P', [0, 0.5, z - 0.05], [H, 0, 0]); k.add(sph(0.1, 28, 20), 'G', [0, 0.5, z - 0.05], [0, 0, 0], [1, 1, 0.75]);
    for (let i = 0; i < 6; i++) { const a = i * 1.0472; k.add(rb(0.03, 0.1, 0.05, 0.01), i % 2 ? 'S' : 'D', [Math.sin(a) * 0.14, 0.5 + Math.cos(a) * 0.14, z - 0.1], [0.2, 0, -a]); }
    k.both(warp(cyl(0.02, 0.02, 0.36, 12), (x, y, zz) => [x, y, zz + y * y * 2]), 'B', [0.15, 0.33, z - 0.08], [0, 0, 0.35]);
  } else if (b === 3) {
    k.add(rb(0.3, 0.24, 0.12, 0.03), 'P', [0, 0.5, z - 0.05]); k.add(rb(0.2, 0.1, 0.03, 0.01), 'S', [0, 0.53, z - 0.11]);
    k.add(cyl(0.007, 0.012, 0.8, 8), 'M', [0.12, 0.95, z - 0.06], [-0.12, 0, -0.08]); k.add(cyl(0.007, 0.012, 0.55, 8), 'M', [0.07, 0.85, z - 0.06], [-0.12, 0, -0.03]); k.add(sph(0.018, 12, 8), 'G', [0.152, 1.35, z - 0.108]); k.add(sph(0.014, 12, 8), 'G', [0.078, 1.125, z - 0.093]);
    k.add(lathe([[0, 0], [0.05, 0.008], [0.11, 0.04], [0.115, 0.05], [0.05, 0.02], [0, 0.012]], 32), 'P', [-0.13, 0.74, z - 0.05], [0.5, 0, 0.5]); k.add(sph(0.016, 10, 8), 'G', [-0.16, 0.8, z - 0.02]); k.add(cyl(0.012, 0.012, 0.14, 8), 'D', [-0.12, 0.68, z - 0.05]);
  } else if (b === 4) {
    k.add(rb(0.12, 0.16, 0.08, 0.025), 'D', [0, 0.55, z - 0.02]); k.add(cyl(0.012, 0.014, 0.3, 10), 'M', [0, 0.74, z - 0.06], [-0.1, 0, 0]);
    k.add(tor(0.3, 0.012, Math.PI * 2, 72), 'G', [0, 1.0, z - 0.08]); k.add(tube(0.35, 0.325, 0.022, 72, 0.005), 'P', [0, 1.0, z - 0.08], [H, 0, 0]);
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; k.add(ext([[-0.018, 0], [0.018, 0], [0, i % 2 ? 0.07 : 0.13]], 0.012, 0.003), 'S', [Math.sin(a) * 0.35, 1.0 + Math.cos(a) * 0.35, z - 0.08], [0, 0, -a]); }
  }
  return k;
}

// ---------- weapons: origin at the grip, barrel along +Z ----------
export const GUN_TIP = [0.68, 0.6, 1.02, 0.72];
function gun(i) {
  const k = new Kit(), Z = [H, 0, 0];
  k.add(rb(0.035, 0.12, 0.05, 0.012), 'B', [0, -0.045, 0], [0.25, 0, 0]); k.add(tor(0.03, 0.006, Math.PI), 'D', [0, -0.012, 0.05], [Math.PI, H, 0]);
  const side = (p, d, m, x = 0, b) => k.add(ext(p, d, b || 0.01), m, [x, 0, 0], [0, -H, 0]);
  if (i === 0) {
    side([[-0.27, 0.0], [-0.25, 0.09], [0.1, 0.105], [0.32, 0.085], [0.32, 0.02], [0.08, 0.0]], 0.06, 'P'); side([[-0.18, 0.03], [0.02, 0.03], [0.05, 0.07], [-0.18, 0.075]], 0.072, 'S', 0, 0.006);
    k.add(cyl(0.018, 0.021, 0.36, 16), 'D', [0, 0.053, 0.48], Z); k.add(tube(0.03, 0.017, 0.09, 18), 'M', [0, 0.053, 0.62], Z); k.add(rb(0.03, 0.075, 0.13, 0.012), 'D', [0, -0.03, 0.16], [0.15, 0, 0]);
    for (let j = 0; j < 4; j++) k.add(tor(0.026, 0.006), 'G', [0, 0.053, 0.36 + j * 0.045]); k.add(rb(0.034, 0.03, 0.14, 0.01), 'D', [0, 0.128, 0.02]); k.add(cyl(0.011, 0.011, 0.01, 14), 'G', [0, 0.13, -0.052], Z); k.add(rb(0.066, 0.01, 0.1, 0.003), 'G', [0, 0.052, 0.2]);
  } else if (i === 1) {
    side([[-0.25, -0.01], [-0.24, 0.08], [0.0, 0.115], [0.24, 0.1], [0.26, 0.0], [0.05, -0.01]], 0.085, 'P'); k.both(cyl(0.028, 0.028, 0.34, 18), 'D', [0.03, 0.06, 0.41], Z); k.both(tube(0.036, 0.02, 0.07, 18), 'M', [0.03, 0.06, 0.55], Z);
    k.add(rb(0.12, 0.055, 0.16, 0.018), 'S', [0, 0.045, 0.36]); k.add(cyl(0.055, 0.055, 0.1, 24), 'D', [0, -0.03, 0.17], [0, 0, H]); k.both(cyl(0.035, 0.035, 0.01, 20), 'G', [0.052, -0.03, 0.17], [0, 0, H]); k.add(rb(0.02, 0.012, 0.15, 0.004), 'G', [0, 0.112, 0.1]);
  } else if (i === 2) {
    side([[-0.32, 0.01], [-0.3, 0.075], [0.05, 0.095], [0.16, 0.07], [0.16, 0.02], [0.05, 0.0]], 0.05, 'P'); for (const y of [0.032, 0.085]) k.add(taper(rb(0.03, 0.024, 0.85, 0.007), 0.024, [1, 1]), y > 0.05 ? 'S' : 'D', [0, y, 0.56]);
    k.add(rb(0.012, 0.014, 0.8, 0.004), 'G', [0, 0.058, 0.56]); for (let j = 0; j < 5; j++) k.add(tube(0.05, 0.036, 0.024, 20, 0.005), 'M', [0, 0.058, 0.28 + j * 0.15], Z);
    k.add(cyl(0.028, 0.034, 0.2, 20), 'D', [0, 0.145, 0.02], Z); k.add(cyl(0.022, 0.022, 0.01, 18), 'G', [0, 0.145, 0.124], Z); k.add(rb(0.02, 0.05, 0.05, 0.006), 'D', [0, 0.115, 0.02]);
  } else {
    k.add(tube(0.082, 0.058, 0.74, 30, 0.014), 'P', [0.0, 0.09, 0.34], Z); k.add(tube(0.096, 0.06, 0.09, 30, 0.014), 'S', [0, 0.09, 0.68], Z); k.add(tube(0.1, 0.05, 0.1, 30, 0.02), 'D', [0, 0.09, -0.06], Z);
    k.add(cyl(0.056, 0.056, 0.02, 24), 'G', [0, 0.09, 0.6], Z); k.add(tor(0.086, 0.008), 'G', [0, 0.09, 0.42]); k.add(rb(0.05, 0.07, 0.12, 0.014), 'D', [0.09, 0.13, 0.15]); k.add(cyl(0.018, 0.018, 0.01, 14), 'G', [0.09, 0.14, 0.215], Z); k.add(rb(0.035, 0.09, 0.05, 0.012), 'B', [0, -0.02, 0.32]);
  }
  return k;
}
const gripF = [[0, 0.0, 0.33], [0, 0.0, 0.33], [0, 0.0, 0.34], [0, -0.03, 0.32]];

// ---------- rig ----------
const tA = new THREE.Vector3(), tB = new THREE.Vector3(), tC = new THREE.Vector3(), tD = new THREE.Vector3(), X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), M4 = new THREE.Matrix4(), M5 = new THREE.Matrix4(), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion();
const look = (q, dir, hint) => { Y.copy(dir).negate().normalize(); X.crossVectors(Y, hint).normalize(); Z.crossVectors(X, Y); return q.setFromRotationMatrix(M4.makeBasis(X, Y, Z)); };
/** Two-bone reach: puts the end of (upper, lower) at target; pole is the way the joint bends. */
function reach(upper, lower, a, b, target, pole) {
  const d = tA.subVectors(target, upper.position); let L = d.length(); const max = a + b - 0.004;
  L = Math.min(Math.max(L, 0.08), max); d.normalize();
  const c = Math.min(1, Math.max(-1, (a * a + L * L - b * b) / (2 * a * L))), s = Math.sqrt(1 - c * c);
  tB.copy(pole).addScaledVector(d, -pole.dot(d)).normalize();
  tC.copy(d).multiplyScalar(a * c).addScaledVector(tB, a * s); tD.copy(d).multiplyScalar(L).sub(tC);
  look(upper.quaternion, tC, tB); look(Q, tD, tB); lower.quaternion.copy(upper.quaternion).invert().multiply(Q);
}
const cache = new Map();
const B2 = (r, k) => r.bones[k];
export class Robot {
  constructor(lookIn) {
    this.root = new THREE.Group(); this.mat = surfaceMaterial({ coat: 0.6, grain: 1.3 }); this.mat.envMapIntensity = 1.15;
    const G = () => new THREE.Group(), N = this.n = { hips: G(), spine: G(), chest: G(), head: G(), aim: G(), gun: G() };
    this.root.add(N.hips); N.hips.add(N.spine); N.spine.add(N.chest, N.aim); N.chest.add(N.head); N.aim.add(N.gun); this.bones = {};
    this.phase = 0; this.t = Math.random() * 10; this.recoil = 0; this.land = 0; this.air = 0; this.lean = new THREE.Vector2(); this.weapon = 0; this.vis = 1; this.twist = 0; this.carry = 1;
    this.setLook(lookIn);
  }
  setLook(lk) {
    const sk = SKINS[lk.skin - 1], l = this.look = sk ? { ...lk, ...sk.look } : { ...lk }; const pal = palette(l), F = this.frame = FRAMES[l.frame], N = this.n;
    this.dispose(false); this.guns = [];
    const own = sk?.own || {}, put = (parent, kit, mir) => { const m = new THREE.Mesh(kit.build(pal, mir), this.mat); m.castShadow = true; m.receiveShadow = true; parent.add(m); this.meshes.push(m); return m; };
    const dress = (kit, part, ...a) => { sk?.[part]?.(kit, l, ...a); return kit; }, z = BZ[l.frame];
    put(N.hips, dress(hips(l, own.limbs), 'hips')); put(N.chest, dress(chest(l, own.chest), 'chest', z)); if (l.back !== 5) put(N.chest, back(l)); put(N.head, dress(own.head ? new Kit() : head(l), 'head'));
    const L = (k, par, kit, mir) => { const g = this.bones[k] = new THREE.Group(); par.add(g); this.limbs.push([par, g]); put(g, kit, mir); return g; };
    const pd = dress(own.shoulder ? new Kit() : pauldron(l), 'shoulder'), ua = dress(upperArm(l, own.limbs), 'upper'), fa = dress(foreArm(l, own.limbs), 'arm'), th = dress(thigh(l, own.limbs), 'thigh'), sh = dress(shin(l, own.limbs), 'shin'), ft = dress(foot(l, own.limbs), 'foot');
    for (const [s, x, mir] of [['L', 1, false], ['R', -1, true]]) {
      const a = L('ua' + s, N.chest, ua, mir); a.position.set(x * (F.sx + 0.02), F.sy, 0); L('pd' + s, N.chest, pd, mir).position.copy(a.position); L('fa' + s, a, fa, mir).position.y = -UA;
      const t = L('th' + s, N.hips, th, mir); t.position.set(x * (l.frame === 1 ? 0.2 : l.frame === 2 ? 0.145 : 0.165), -0.03, 0); const q = L('sh' + s, t, sh, mir); q.position.y = -TH; L('ft' + s, q, ft, mir).position.y = -SH;
    }
    if (sk) {
      const add = (name, par, kit, p) => { L(name, par, kit, false).position.set(...p); };
      if (sk.cape) { const k = new Kit(); sk.cape(k, l); add('cape', N.chest, k, capeAt(l)); }
      if (sk.left) put(B2(this, 'faL'), dress(new Kit(), 'left'));
      (sk.spins || []).forEach((q, i) => { const k = new Kit(); q.fn(k, l); add('spin' + i, N.chest, k, q.p(l)); this.bones['spin' + i].userData.speed = q.speed; });
      if (l.lvl > 0) for (const s of ['L', 'R']) { put(B2(this, 'ua' + s), bands(0.075, [-0.2])); put(B2(this, 'th' + s), bands(0.095, [-0.3])); put(B2(this, 'sh' + s), bands(0.085, [-0.32])); }
      if (l.lvl > 1) { add('orbit', this.root, orbitKit(sk), [0, 1.15, 0]); add('floor', this.root, floorRing(), [0, 0.03, 0]); }
    }
    N.head.position.set(0, 0.765, -0.005); N.spine.position.y = 0.09; N.aim.position.set(0, F.sy - 0.02, 0);
    for (let i = 0; i < 4; i++) { const g = put(N.gun, gun(i)); g.visible = i === this.weapon; this.guns.push(g); }
    const u = this.mat.userData.u; u.uPattern.value = l.pattern; u.uSecond.value.set(sk ? sk.mat.S.c : PAINTS[l.c2]); this.mat.clearcoat = sk ? (sk.mat.P.r < 0.4 && !sk.cape && sk.mat.P.m < 0.5 ? 0.6 : 0) : [0.8, 0.0, 0.5, 0.3, 0.0][l.finish];
    this.root.scale.setScalar(l.frame === 1 ? 1.07 : l.frame === 2 ? 0.98 : 1);
    this.pose({ dt: 0 });
  }
  dispose(all = true) { for (const m of this.meshes || []) { m.geometry.dispose(); m.removeFromParent(); } for (const [p, g] of this.limbs || []) p.remove(g); this.meshes = []; this.limbs = []; this.bones = {}; if (all) { this.mat.dispose(); this.root.removeFromParent(); } }
  setWeapon(i) { this.weapon = i; this.guns.forEach((g, j) => (g.visible = i === j)); this.swap = 1; }
  muzzle(out) { return this.n.gun.localToWorld(out.set(0, 0.055, GUN_TIP[this.weapon])); }
  /** Put both empty hands somewhere (chest space), after pose(). Used by the movies. */
  arms(l, r) {
    const B = this.bones, P = new THREE.Vector3(); P.set(0.8, -0.9, -0.5).normalize(); reach(B.uaL, B.faL, UA, FA, l, P); P.set(-0.8, -0.9, -0.5).normalize(); reach(B.uaR, B.faR, UA, FA, r, P);
    B.pdL.quaternion.identity().slerp(B.uaL.quaternion, 0.22); B.pdR.quaternion.identity().slerp(B.uaR.quaternion, 0.22);
  }
  /** s: {dt, vx, vz (robot-local velocity; +vz is forward), pitch, ground, vy, build, idle} */
  pose(s) {
    const { dt = 0, vx = 0, vz = 0, pitch = 0, ground = true, vy = 0, build = false, idle = false, drop = 0, fL = null, fR = null } = s, N = this.n, B = this.bones, dig = this.look.legs === 1;
    this.t += dt; const sp = Math.hypot(vx, vz), run = Math.min(1, sp / 6), k = Math.min(1, dt * 12);
    this.phase += dt * (3.4 + sp * 0.98) * (sp > 0.4 ? 1 : 0); this.recoil *= Math.exp(-dt * 13); this.land *= Math.exp(-dt * 7); this.swap = (this.swap || 0) * Math.exp(-dt * 9);
    if (ground && this.air > 0.35) this.land = 1; this.air = ground ? 0 : this.air + dt;
    this.lean.x += ((vx / 8) * 0.13 - this.lean.x) * k; this.lean.y += ((vz / 8) * 0.17 - this.lean.y) * k; this.carry += ((idle ? 1 : 0) - this.carry) * Math.min(1, dt * 5 + (dt === 0 ? 1 : 0));
    const breathe = Math.sin(this.t * 1.9) * 0.008, bob = Math.abs(Math.sin(this.phase)) * 0.055 * run, stand = TH + SH + ANK;
    N.hips.position.y = stand - 0.045 - (dig ? 0.07 : 0) - run * 0.055 + bob + breathe - this.land * 0.17 - drop; N.hips.rotation.set(this.lean.y * 0.6, Math.sin(this.phase) * 0.1 * run * Math.sign(vz || 1), -this.lean.x * 0.6);
    const c = this.carry; N.spine.rotation.set(this.lean.y * 0.7 + 0.03 + this.land * 0.14, 0, -this.lean.x * 0.5);
    N.chest.rotation.set(-pitch * 0.25, -0.5 * (1 - c) - 0.18 * c - Math.sin(this.phase) * 0.06 * run, 0); N.head.rotation.set(-pitch * 0.5 - this.lean.y * 0.7, 0.46 * (1 - c) + 0.15 * c + Math.sin(this.t * 0.6) * 0.14 * c, 0);
    // weapon and hands
    N.aim.rotation.set(-pitch * (1 - c) + 0.62 * c + this.swap * 0.7 + (build ? 0.5 : 0), 0.62 * c, 0);
    const bz = this.weapon === 3 ? 0.1 : 0; N.gun.position.set(-0.17 + 0.1 * c, -0.13 - 0.06 * c + bz * 0.6 + breathe * 0.6, 0.33 - this.recoil * 0.1 - bz * 0.5); N.gun.rotation.set(-this.recoil * 0.12, 0, 0);
    for (const o of [N.chest, N.aim, N.gun]) o.updateMatrix(); M5.copy(N.chest.matrix).invert().multiply(N.aim.matrix).multiply(N.gun.matrix);
    const T = new THREE.Vector3(), P = new THREE.Vector3(); const wrist = 0.085;
    P.set(-0.75, -1, -0.45).normalize(); T.set(-0.03, 0.02, -wrist).applyMatrix4(M5); reach(B.uaR, B.faR, UA, FA, T, P);
    const f = gripF[this.weapon]; P.set(0.7, -1, -0.1).normalize(); T.set(f[0] + 0.05, f[1] - 0.02, f[2] - wrist * 0.8).applyMatrix4(M5); reach(B.uaL, B.faL, UA, FA, T, P);
    B.pdL.quaternion.identity().slerp(B.uaL.quaternion, 0.22); B.pdR.quaternion.identity().slerp(B.uaR.quaternion, 0.22);
    // skin pieces that move
    if (B.cape) { const w = Math.min(1.15, 0.1 + Math.max(0, vz) * 0.085 + (ground ? 0 : 0.35 - vy * 0.03)); this.flow = (this.flow ?? 0.1) + (w - (this.flow ?? 0.1)) * Math.min(1, dt * 7); B.cape.rotation.set(Math.max(0.03, this.flow) + Math.sin(this.t * 2.3 + this.phase) * 0.03 * (1 + run), 0, Math.sin(this.t * 1.7) * 0.03 - this.lean.x * 0.6); }
    for (let i = 0; B['spin' + i]; i++) B['spin' + i].rotation.z = this.t * B['spin' + i].userData.speed;
    if (B.orbit) { B.orbit.rotation.y = this.t * 1.1; B.orbit.position.y = 1.15 + Math.sin(this.t * 1.6) * 0.07; B.floor.rotation.y = -this.t * 0.5; }
    // legs
    for (const [sd, x, off] of [['L', 1, 0], ['R', -1, Math.PI]]) {
      const ph = this.phase + off, th = B['th' + sd], ft = B['ft' + sd]; let fx = th.position.x + 0.035 * x, fy = ANK, fz = x * 0.055 * (1 - run), toe = 0;
      if (ground) { const st = Math.min(0.46, sp * 0.066), q = Math.cos(ph); fx += (vx / (sp || 1)) * st * q; fz += (vz / (sp || 1)) * st * q; const up = Math.max(0, -Math.sin(ph)); fy += up * 0.3 * run * (sp > 0.4 ? 1 : 0); toe = (up * 0.75 - Math.max(0, q) * 0.22 * (vz >= 0 ? 1 : -1)) * run; }
      else { const a = Math.min(1, this.air * 5), d = Math.max(-1, Math.min(1, vy / 9)); fy += a * (0.2 + (x > 0 ? 0.2 : 0.02) * (1 + d * 0.4)); fz += a * (x > 0 ? 0.13 : -0.22); toe = a * 0.55; }
      const m = x > 0 ? fL : fR; if (m) { fz += m[0]; toe += m[1]; }
      N.hips.updateMatrix(); T.set(fx, fy, fz).applyMatrix4(M5.copy(N.hips.matrix).invert()); P.set(x * 0.13, 0, dig ? -1 : 1).normalize(); reach(th, B['sh' + sd], TH, SH, T, P);
      Q.copy(N.hips.quaternion).multiply(th.quaternion).multiply(B['sh' + sd].quaternion).invert(); Q2.setFromEuler(new THREE.Euler(toe, x * 0.12, 0)); ft.quaternion.copy(Q).multiply(Q2);
    }
  }
}
