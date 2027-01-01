// Volts (earned by playing, never bought), the skins a player owns, and the skin shop panel.
import { powerInfo } from './powers.js';
import * as THREE from 'three';
import { SKINS, LEVELS, NOMAD, ZAY, upgradeCost, LAVA, AMAAN } from './skins.js';
import { Robot, DEFAULT_LOOK } from './robot.js';

export const PAY = { match: 40, win: 60, kill: 10, core: 40 };
const LEVEL_NOTE = ['', 'Light bands, and knockouts burst in the colour of the skin.', 'Everything in Glow, plus circling pieces and a ring of light.'];
const $ = id => document.getElementById(id), el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; };

export class Wallet {
  constructor(store) {
    const w = store.get('wallet', { v: 150, own: {} }); this.store = store; this.v = Math.max(0, Math.floor(+w.v) || 0); this.own = {};
    if (w.own && typeof w.own === 'object') for (let i = 1; i <= SKINS.length; i++) if (w.own[i] >= 0) this.own[i] = Math.min(2, w.own[i] | 0);
  }
  complete() { return SKINS.every((s, i) => this.own[i + 1] === 2); }
  all() { SKINS.forEach((s, i) => (this.own[i + 1] = 2)); this.save(); }
  save() { this.store.set('wallet', { v: this.v, own: this.own }); }
  has(id) { return id === 0 || this.own[id] !== undefined; }
  /** Next thing to pay for on this skin, or null when it is complete. */
  next(id) { if (!id) return null; if (!this.has(id)) return { level: 0, cost: SKINS[id - 1].price }; const l = this.own[id]; return l < 2 ? { level: l + 1, cost: upgradeCost(id, l + 1) } : null; }
  buy(id) { const n = this.next(id); if (!n || n.cost > this.v) return false; this.v -= n.cost; this.own[id] = n.level; this.save(); return true; }
  /** Pay for a finished match. Returns the lines for the end screen. */
  earn(win, kills, cores) {
    const L = [['match', PAY.match]]; if (win) L.push(['win', PAY.win]); if (kills) L.push([kills === 1 ? '1 knockout' : `${kills} knockouts`, Math.min(kills, 20) * PAY.kill]); if (cores) L.push([cores === 1 ? 'core' : `${cores} cores`, cores * PAY.core]);
    const total = L.reduce((a, q) => a + q[1], 0); this.v += total; this.save(); return { total, lines: L };
  }
  /** Cheapest skin that is not owned yet and can be paid for now. */
  affordable() { return SKINS.map((s, i) => i + 1).filter(i => !this.has(i) && SKINS[i - 1].price <= this.v).sort((a, b) => SKINS[b - 1].price - SKINS[a - 1].price)[0] || 0; }
}

/** The bot that turns up on the other side when somebody wears one half of the rivalry. */
export const rivalOf = skin => (skin === ZAY ? { name: 'MN', full: 'Mechanical Nomad', skin: NOMAD, line: 'came for your crown' } : skin === NOMAD ? { name: 'Zay', full: 'King Zay', skin: ZAY, line: 'is defending the crown' } : null);

/** env: {wallet, look(), wear(id, lvl), preview(id, lvl), sound, renderer, scene} */
export function skinShop(env) {
  const { wallet, sound } = env, pics = {}; let sel = 0, lvl = 0, drawing = false;
  const pay = n => { const s = el('span', 'volts'); s.append(el('i'), String(n)); s.setAttribute('aria-label', `${n} volts`); return s; };
  const pick = (id, l) => { sel = id; lvl = l ?? (wallet.own[id] || 0); env.preview(sel, lvl); draw(); };
  function detail() {
    const s = SKINS[sel - 1], d = $('skin-now'), cur = env.look(), worn = cur.skin === sel && (!sel || cur.lvl === lvl), n = wallet.next(sel), top = wallet.own[sel] ?? -1; d.replaceChildren();
    const h = el('h3', 'sname', s ? s.name : 'Your own build'); if (s?.best) h.append(el('b', 'tag', 'Best skin')); if (s?.tag) h.append(el('b', 'tag', s.tag));
    d.append(h, el('p', 'note', s ? (lvl ? LEVEL_NOTE[lvl] : s.note) : 'The robot you made under Customize robot.'));
    if (s) { const [n, t] = powerInfo(sel), p = el('p', 'pow'); p.append(el('b', '', n), ' ', t); if (lvl) p.append(el('i', '', lvl > 1 ? ' 50% stronger.' : ' 25% stronger.')); d.append(p); }
    if (s) { const c = el('div', 'chips lv'); LEVELS.forEach((t, i) => { const b = el('button', lvl === i ? 'on' : '', t); b.setAttribute('aria-pressed', lvl === i); if (i > top) b.append(i === 0 ? pay(s.price) : pay(upgradeCost(sel, i))); b.onclick = () => { sound.unlock(); sound.ui(560 + i * 90); pick(sel, i); }; c.append(b); }); d.append(c); }
    const b = el('button', 'big hot'); b.id = 'skin-go';
    if (!sel || lvl <= top) { b.textContent = worn ? 'Wearing it' : 'Wear it'; b.disabled = worn; b.onclick = () => { env.wear(sel, lvl); sound.unlock(); sound.pick(); draw(); }; }
    else if (lvl > n.level) { b.textContent = n.level === 0 ? 'Buy the skin first' : `Get ${LEVELS[n.level]} first`; b.disabled = true; }
    else if (n.cost > wallet.v) { b.append(`${n.cost - wallet.v} more volts needed`); b.disabled = true; }
    else { b.append(n.level ? `Upgrade to ${LEVELS[n.level]}` : `Buy ${s.name}`, pay(n.cost)); b.onclick = () => { sound.unlock(); if (!wallet.buy(sel)) return sound.deny(); env.wear(sel, n.level); lvl = n.level; sound.fanfare(true); draw(); }; }
    d.append(b);
  }
  function card(id) {
    const s = SKINS[id - 1], b = el('button', 'skin' + (s?.special ? ' sp' : '') + (sel === id ? ' on' : '')); b.dataset.skin = id; b.setAttribute('aria-pressed', sel === id); const im = el('img'); im.alt = ''; if (pics[id]) im.src = pics[id]; else im.style.visibility = 'hidden';
    const worn = env.look().skin === id; b.append(im, el('span', '', s ? s.name : 'Your own build')); if (s) b.append(el('small', '', powerInfo(id)[0])); const f = el('em'); if (worn) f.textContent = 'Wearing'; else if (wallet.has(id)) f.textContent = id ? `Owned${wallet.own[id] ? ', ' + LEVELS[wallet.own[id]] : ''}` : 'Free'; else f.append(pay(s.price)); b.append(f); b.onclick = () => { sound.unlock(); sound.ui(); pick(id); }; return b;
  }
  function draw() {
    $('skin-purse').replaceChildren(pay(wallet.v)); detail(); const focus = document.activeElement?.dataset?.skin;
    $('skin-list').replaceChildren(...[ZAY, AMAAN, NOMAD, LAVA, ...SKINS.map((s, i) => i + 1).filter(i => !SKINS[i - 1].special), 0].map(card)); if (focus !== undefined) $('skin-list').querySelector(`[data-skin="${focus}"]`)?.focus();
  }
  /** Portraits are drawn one per frame, the first time the shop opens. */
  async function portraits() {
    if (drawing) return; drawing = true; const w = 192, h = 176, { renderer } = env, rt = new THREE.WebGLRenderTarget(w, h, { samples: 4 }), s = new THREE.Scene(), c = new THREE.PerspectiveCamera(20, w / h, 0.1, 30), buf = new Uint8Array(w * h * 4), cv = document.createElement('canvas'), x = cv.getContext('2d'); cv.width = w; cv.height = h;
    s.environment = env.scene.environment; const L = new THREE.DirectionalLight('#fff3e2', 3.2); L.position.set(2, 4, 4); s.add(L); c.position.set(1.25, 2.25, 4.0); c.lookAt(0, 2.04, 0);
    for (const id of [ZAY, AMAAN, NOMAD, LAVA, ...SKINS.keys()].map((v, i) => (i < 4 ? v : v + 1)).filter((v, i, a) => a.indexOf(v) === i).concat(0)) {
      await new Promise(r => setTimeout(r, 30)); const r = new Robot(id ? { ...DEFAULT_LOOK, skin: id } : { ...env.look(), skin: 0, lvl: 0 }); r.pose({ dt: 0, idle: true }); r.root.traverse(m => { m.frustumCulled = false; }); s.add(r.root);
      const tm = renderer.toneMapping, cc = renderer.getClearColor(new THREE.Color()), ca = renderer.getClearAlpha(); renderer.setRenderTarget(rt); renderer.setClearColor(0, 0); renderer.clear(); renderer.toneMapping = THREE.NoToneMapping; renderer.render(s, c); renderer.toneMapping = tm; renderer.readRenderTargetPixels(rt, 0, 0, w, h, buf); renderer.setRenderTarget(null); renderer.setClearColor(cc, ca);
      const d = x.createImageData(w, h); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const a = (j * w + i) * 4, o = ((h - 1 - j) * w + i) * 4; for (let q = 0; q < 3; q++) d.data[o + q] = 255 * Math.pow(buf[a + q] / 255, 1 / 2.2); d.data[o + 3] = buf[a + 3]; } x.putImageData(d, 0, 0); pics[id] = cv.toDataURL(); r.dispose(); const im = $('skin-list').querySelector(`[data-skin="${id}"] img`); if (im) { im.src = pics[id]; im.style.visibility = ''; }
    }
    rt.dispose(); drawing = false;
  }
  return { open(id) { const cur = env.look(); pick(id ?? (cur.skin || ZAY), id === undefined && cur.skin ? cur.lvl : undefined); delete pics[0]; portraits(); }, close() { env.preview(null); } };
}
