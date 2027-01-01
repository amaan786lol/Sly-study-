// New Year: a night sky and fireworks behind the menu, fireworks over the arenas, and one gift. Runs by itself every year, 31 December to 7 January.
const d = new Date(), m = d.getMonth(), day = d.getDate();
export const ON = (m === 11 && day === 31) || (m === 0 && day <= 7);
export const YEAR = d.getFullYear() + (m === 11 ? 1 : 0);
const COLOURS = ['#ffd23c', '#ff5a36', '#5fe3d3', '#c86bff', '#8dff9d', '#ff6fa8', '#6fb8ff'];
const any = a => a[Math.floor(Math.random() * a.length)], between = (a, b) => a + Math.random() * (b - a);

export class NewYear {
  /** app: {store, wallet, sound, fx, changed()} */
  constructor(app) { this.app = app; this.t = 0.6; this.up = []; this.many = 0; this.got = app.store.get('newyear', { year: 0 }).year === YEAR; }
  /** The button under the title. */
  card(button, lead) {
    button.hidden = !ON; lead.hidden = ON; if (!ON) return;
    button.textContent = this.got ? `Happy New Year ${YEAR}!` : `Happy New Year! Open your gift: ${YEAR.toLocaleString('en')} volts`; button.classList.toggle('got', this.got);
    button.onclick = () => { const a = this.app; a.sound.unlock(); this.many = 9; this.t = 0; if (!this.got) { this.got = true; a.store.set('newyear', { year: YEAR }); a.wallet.v += YEAR; a.wallet.save(); a.sound.fanfare(true); a.changed(); } this.card(button, lead); };
  }
  /** menu: the view behind the home screen, which looks out past the robot. small: fewer sparks for weak phones. */
  tick(dt, menu, small) {
    if (!ON) return; this.t -= dt;
    if (this.t <= 0) {
      this.t = this.many > 0 ? (this.many--, 0.28) : menu ? between(0.7, 1.9) : between(2.5, 6); const c = any(COLOURS);
      const a = Math.random() * 6.283, q = between(-0.02, 1.05), l = between(48, 74), p = menu ? [-50 + Math.sin(q) * l, between(11, 21), 5 - Math.cos(q) * l] : [Math.sin(a) * between(60, 80), between(24, 38), Math.cos(a) * between(48, 64)];
      this.up.push({ x: p[0], y: p[1] - 20, z: p[2], top: p[1], c });
    }
    const { fx, sound } = this.app; this.up = this.up.filter(r => {
      r.y += dt * 24; fx.spawn(r.x, r.y, r.z, 0, -2, 0, { c: '#ffe2a8', life: 0.45, s: 1.3, s1: 0, k: 3 }); if (r.y < r.top) return true;
      const n = small ? 45 : 90; fx.burst(r.x, r.y, r.z, n, 15, { c: r.c, life: 1.9, s: 1.9, gr: 3.5, drag: 1.3, k: 4 }); fx.burst(r.x, r.y, r.z, n >> 1, 8, { c: Math.random() < 0.5 ? '#fff2d8' : any(COLOURS), life: 1.5, s: 1.3, gr: 3, drag: 1.3, k: 4 });
      fx.spawn(r.x, r.y, r.z, 0, 0, 0, { c: '#fff2d8', life: 0.16, s: 14, k: 2 }); const v = menu ? 0.22 : 0.1; sound.hiss(700, 70, 0.8, v, null, 0, 0.5, 'lowpass'); sound.hiss(3600, 1800, 0.5, v * 0.25, null, 0, 1.2); return false;
    });
  }
}
