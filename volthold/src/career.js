// Player level, daily missions and the daily gift. Everything stays on the device.
// Nothing here can be lost: days off do not reset the gift count, and missions simply change each day.
import { SKINS } from './skins.js';
const $ = id => document.getElementById(id), el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; };
export const RANKS = ['Scrapper', 'Welder', 'Runner', 'Captain', 'Warden', 'Champion', 'Legend'];
export const rankOf = l => RANKS[Math.min(RANKS.length - 1, Math.floor(l / 5))];
export const need = l => 100 + 40 * (l - 1); // points from level l to the next
/** Skins that come free with a level; every other level pays volts. */
const SKIN_AT = { 2: 'Buzzwing', 6: 'Skater', 12: 'Magmaw', 20: 'Phantom', 30: 'Tempest', 40: 'Wyrmguard' };
const id = n => SKINS.findIndex(s => s.name === n) + 1, volts = l => 40 + Math.min(20, l) * 10;
const POOL = [
  ['ko', 10, 'Knock out 10 robots', 60], ['ko', 20, 'Knock out 20 robots', 90], ['win', 1, 'Win a match', 60], ['win', 2, 'Win 2 matches', 90], ['play', 3, 'Finish 3 matches', 60],
  ['blitz', 2, 'Finish 2 Blitz matches', 60], ['hold', 1, 'Finish a Hold the Middle match', 60], ['core', 1, 'Finish a Core Battle or story match', 80], ['multi', 1, 'Get a double knockout', 70], ['alive', 1, 'Get 3 knockouts without going down', 80], ['smash', 8, 'Break 8 enemy walls or bridges', 60],
  ['crystal', 1, 'Finish a Crystal Rush match', 60], ['last', 1, 'Finish a Last One Standing match', 70], ['moon', 1, 'Finish a Moon Rockets match', 60],
];
export const today = (d = new Date()) => d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
/** Three different kinds of mission, the same all day. */
export function missionsFor(day) { let s = day * 7919 % 2147483647; const r = () => (s = s * 48271 % 2147483647) / 2147483647, out = [], used = new Set(); while (out.length < 3) { const i = Math.floor(r() * POOL.length); if (!used.has(POOL[i][0])) { used.add(POOL[i][0]); out.push(i); } } return out; }

/** app: {store, wallet, sound, changed()} */
export class Career {
  constructor(app) { this.app = app; const s = app.store.get('career', { xp: 0, level: 1, day: 0, n: [0, 0, 0], gift: 0, gifts: 0 }); this.level = Math.max(1, s.level | 0); this.xp = Math.max(0, +s.xp || 0); this.day = s.day | 0; this.pool = s.pool | 0; this.n = Array.isArray(s.n) ? [0, 1, 2].map(i => Math.max(0, s.n[i] | 0)) : [0, 0, 0]; this.gift = s.gift | 0; this.gifts = Math.max(0, s.gifts | 0); this.roll(); this.card(); }
  save() { this.app.store.set('career', { xp: this.xp, level: this.level, day: this.day, n: this.n, gift: this.gift, gifts: this.gifts, pool: this.pool }); }
  roll() { const t = today(); if (t !== this.day || this.pool !== POOL.length) { this.pool = POOL.length; this.day = t; this.n = [0, 0, 0]; this.save(); } }
  get missions() { return missionsFor(this.day).map((p, i) => ({ kind: POOL[p][0], goal: POOL[p][1], text: POOL[p][2], pay: POOL[p][3], n: Math.min(this.n[i], POOL[p][1]), done: this.n[i] >= POOL[p][1] })); }
  get giftReady() { return this.gift !== today(); }
  get giftPay() { return 50 + 10 * Math.min(10, this.gifts); }
  claim() { if (!this.giftReady) return 0; const v = this.giftPay; this.gift = today(); this.gifts++; this.app.wallet.v += v; this.app.wallet.save(); this.save(); return v; }
  prize(l) { const n = SKIN_AT[l], k = n && id(n); return k && !this.app.wallet.has(k) ? { skin: k, text: `the ${n} skin` } : { volts: n ? Math.round(SKINS[k - 1].price / 2) : volts(l), text: `${n ? Math.round(SKINS[k - 1].price / 2) : volts(l)} volts` }; }
  /** r: {win, ko, smash, multi, alive, rule}. Returns what to show on the end screen. */
  finish(r) {
    this.roll(); const add = { ko: r.ko, win: r.win ? 1 : 0, play: 1, blitz: r.rule === 1 ? 1 : 0, hold: r.rule === 2 ? 1 : 0, crystal: r.rule === 3 ? 1 : 0, last: r.rule === 4 ? 1 : 0, moon: r.rule === 7 ? 1 : 0, core: r.rule ? 0 : 1, multi: r.multi ? 1 : 0, alive: r.alive ? 1 : 0, smash: r.smash }, was = this.missions; this.missions.forEach((m, i) => (this.n[i] += add[m.kind] || 0));
    const now = this.missions, done = now.filter((m, i) => m.done && !was[i].done), all = done.length && now.every(m => m.done), W = this.app.wallet; let xp = 50 + (r.win ? 40 : 0) + Math.min(25, r.ko) * 5 + done.length * 40, pay = done.reduce((a, m) => a + m.pay, 0) + (all ? 100 : 0); const from = { level: this.level, k: this.xp / need(this.level) }, ups = [];
    this.xp += xp; while (this.xp >= need(this.level)) { this.xp -= need(this.level); this.level++; const p = this.prize(this.level); if (p.skin) W.own[p.skin] = 0; else pay += p.volts; ups.push({ level: this.level, text: p.text, rank: this.level % 5 === 0 && this.level / 5 < RANKS.length ? rankOf(this.level) : '' }); }
    W.v += pay; W.save(); this.save(); this.card(); return { xp, from, to: { level: this.level, k: this.xp / need(this.level) }, ups, done, all, missions: now };
  }

  // ---------- screens ----------
  bar(k) { const b = el('div', 'xpbar'), i = el('i'); i.style.transform = `scaleX(${Math.max(0, Math.min(1, k))})`; b.append(i); return b; }
  /** The small card on the home screen. */
  card() {
    const c = $('career'), left = this.missions.filter(m => !m.done).length; c.replaceChildren(); const h = el('span', 'lv-n'); h.append(el('b', '', this.level), el('span', '', rankOf(this.level))); c.append(h, this.bar(this.xp / need(this.level)), el('small', this.giftReady ? 'gift' : '', this.giftReady ? 'Daily gift ready' : left ? `${left} ${left === 1 ? 'mission' : 'missions'} left today` : 'All missions done')); c.setAttribute('aria-label', `Level ${this.level}, ${rankOf(this.level)}. Open missions and rewards`);
  }
  mission(m) { const d = el('div', 'mis' + (m.done ? ' done' : '')), v = el('span', 'volts'); v.append(el('i'), String(m.pay)); d.append(el('span', '', m.text), v, this.bar(m.n / m.goal), el('small', '', m.done ? 'Done' : `${m.n} / ${m.goal}`)); return d; }
  open() {
    this.roll(); const box = $('career-in'), g = el('button', 'big' + (this.giftReady ? ' hot' : '')); box.replaceChildren(); g.textContent = this.giftReady ? `Open today's gift: ${this.giftPay} volts` : 'Next gift tomorrow'; g.disabled = !this.giftReady; g.onclick = () => { const v = this.claim(); this.app.sound.unlock(); if (v) this.app.sound.fanfare(true); this.app.changed(); this.open(); this.card(); };
    const top = el('div', 'lvrow'), t = el('div'); t.append(el('b', '', rankOf(this.level)), el('small', '', `${Math.floor(this.xp)} of ${need(this.level)} to level ${this.level + 1}`), this.bar(this.xp / need(this.level))); top.append(el('b', 'lvbig', this.level), t);
    const road = el('div', 'road'); for (let l = this.level + 1; l <= this.level + 5; l++) { const d = el('div', SKIN_AT[l] ? 'sk' : ''); d.append(el('b', '', l), el('span', '', this.prize(l).text.replace(/^the /, ''))); road.append(d); }
    const nx = Object.keys(SKIN_AT).map(Number).find(l => l > this.level && !this.app.wallet.has(id(SKIN_AT[l]))); box.append(top, g, el('h3', '', "Today's missions"), ...this.missions.map(m => this.mission(m)), el('p', 'hint', 'Finish all three for 100 extra volts. New ones every day.'), el('h3', '', 'Next rewards'), road); if (nx) box.append(el('p', 'hint', `Next free skin: ${SKIN_AT[nx]} at level ${nx}.`));
  }
  /** Level bar, finished missions and rewards after a match. */
  report(box, r) {
    const top = el('div', 'lvrow'), n = el('b', 'lvbig', r.from.level), t = el('div'), b = this.bar(r.from.k), i = b.firstChild; t.append(el('b', '', `+${r.xp} XP`), b); top.append(n, t); box.replaceChildren(top); for (const u of r.ups) box.append(el('p', 'up', `Level ${u.level}! You got ${u.text}.${u.rank ? ` New rank: ${u.rank}.` : ''}`)); for (const m of r.done) box.append(el('p', 'up', `Mission done: ${m.text}. +${m.pay} volts`)); if (r.all) box.append(el('p', 'up', 'All missions done. +100 volts'));
    let l = r.from.level; const go = () => { if (!box.isConnected) return; if (l < r.to.level) { i.style.transform = 'scaleX(1)'; setTimeout(() => { l++; n.textContent = l; this.app.sound.fanfare(true); i.style.transition = 'none'; i.style.transform = 'scaleX(0)'; setTimeout(() => { i.style.transition = ''; go(); }, 60); }, 750); } else i.style.transform = `scaleX(${r.to.k})`; }; setTimeout(go, 500);
  }
}
