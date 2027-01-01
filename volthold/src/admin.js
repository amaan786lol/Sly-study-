// The owner's admin panel: powers for matches against bots, and unlocks. Opened with a code; only its hash is here.
// Powers never apply online (see Game.px), so they cannot spoil anyone else's match.
const HASH = '51af2ec406dcaf7e26a7f782be099512c42d4921e7fffe6c094b013824beb6c9';
const POWERS = [['god', 'God mode', 'Nothing hurts you'], ['hit', 'One-shot', 'Every hit destroys'], ['ammo', 'Endless ammo', 'Never reload'], ['rapid', 'Rapid fire', 'Shoot 3 times faster'], ['speed', 'Super speed', 'Run twice as fast, dash nonstop'], ['fly', 'Fly', 'Hold Jump to rise, cross gaps on air'], ['rich', 'Endless alloy', 'And shop from anywhere'], ['core', 'Safe core', 'Your core cannot be hurt'], ['see', 'See everyone', 'Enemies show through walls'], ['freeze', 'Freeze enemies', 'Enemy bots stand still']];
const $ = id => document.getElementById(id), el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; };

/** app: {store, sound, wallet, story, game(), toast(b, s), changed()} */
export class Admin {
  constructor(app) {
    this.app = app; const s = app.store.get('admin', { open: false, on: {} }); this.open = s.open === HASH; this.on = {}; if (this.open) for (const [k] of POWERS) if (s.on?.[k]) this.on[k] = true;
    $('ad-close').onclick = () => this.show(false); $('ad-go').onclick = () => this.unlock($('ad-code').value); $('ad-code').addEventListener('keydown', e => { if (e.key === 'Enter') this.unlock($('ad-code').value); }); this.badge();
  }
  get shown() { return !$('admin').hidden; }
  save() { this.app.store.set('admin', { open: this.open ? HASH : false, on: this.on }); }
  badge() { for (const b of document.querySelectorAll('.adm')) b.hidden = !this.open; }
  async unlock(text) {
    const code = text.toUpperCase().replace(/[^A-Z0-9]/g, ''), d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('volthold:' + code)), h = [...new Uint8Array(d)].map(b => b.toString(16).padStart(2, '0')).join('');
    if (h !== HASH) { this.app.sound.deny(); $('ad-msg').textContent = 'That code is not right.'; return; } $('ad-code').value = ''; this.open = true; this.save(); this.badge(); this.app.sound.fanfare(true); this.draw();
  }
  show(on) { $('admin').hidden = !on; if (on) { $('ad-msg').textContent = ''; this.draw(); $('admin').querySelector('.panel').scrollTop = 0; } }
  button(name, note, on, f) { const b = el('button', on ? 'on' : ''); b.append(el('span', '', name), el('small', '', note)); if (on !== undefined) b.setAttribute('aria-pressed', !!on); b.onclick = () => { this.app.sound.unlock(); this.app.sound.ui(on ? 380 : 620); f(); this.draw(); }; return b; }
  draw() {
    $('ad-lock').hidden = this.open; $('ad-body').hidden = !this.open; if (!this.open) return; const g = this.app.game(), all = POWERS.every(([k]) => this.on[k]), set = f => { for (const [k] of POWERS) f(k); this.save(); };
    const a = $('ad-all'); a.textContent = all ? 'Turn every power off' : 'Make me OP'; a.classList.toggle('hot', !all); a.onclick = () => { this.app.sound.unlock(); this.app.sound.fanfare(!all); set(k => { if (all) delete this.on[k]; else this.on[k] = true; }); this.draw(); };
    $('ad-note').textContent = g?.match.online ? 'You are in an online match, so powers are off until it ends.' : 'Work in bot matches, story and training. Never online.';
    $('ad-powers').replaceChildren(...POWERS.map(([k, n, t]) => this.button(n, t, !!this.on[k], () => { if (this.on[k]) delete this.on[k]; else this.on[k] = true; this.save(); })));
    const live = g && !g.match.online && !g.over; $('ad-now').hidden = !live; if (live) $('ad-acts').replaceChildren(...[
      ['Win now', 'End the match with a victory', () => g.adminWin(), !g.match.yard], ['Start the fight', 'Skip the shield time', () => { g.clock = Math.max(g.clock, g.startAt); }, g.setup], ['Break their core', 'They stop respawning', () => g.adminCore(), !g.match.yard && !g.fast], ['Knock out enemies', 'All of them, right now', () => g.adminWipe(), !g.match.yard],
      ['All weapons', 'Plus full armor', () => g.adminGear()], ['Heal my squad', 'And repair your core', () => g.adminHeal()]].filter(q => q[3] !== false).map(([n, t, f]) => this.button(n, t, undefined, () => { f(); this.show(false); this.app.resume(); this.app.toast(n, ''); })));
    const w = this.app.wallet, s = this.app.story; $('ad-own').replaceChildren(this.button('+10,000 volts', `You have ${w.v.toLocaleString('en')}`, undefined, () => { w.v += 10000; w.save(); this.app.changed(); }), this.button('Unlock all skins', w.complete() ? 'Done. All at Aura' : 'Every one, at Aura level', undefined, () => { w.all(); this.app.changed(); }), this.button('Unlock the whole story', s.complete ? 'Done. Every chapter is open' : 'Open every chapter', undefined, () => { s.all(); this.app.changed(); }));
  }
}
