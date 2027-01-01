// Extra tools for the tester apps: a report button, a frame counter and a checklist. The normal apps never switch this on.
export const TESTER = /VoltholdTester/.test(navigator.userAgent);
const KINDS = ['Something broke', 'It lags', 'Looks wrong', 'Too hard', 'Too easy', 'Idea'];
const LIST = ['Play one Blitz match', 'Try 3 of the new modes', 'Win story chapter 1 and watch its movie', 'Build your own robot', 'Wear a skin and use its power', 'Play online with a private room code', 'Turn the internet off and play', 'Close the app and check that your progress is still there'];
const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; };

export class Tester {
  /** app: {store, sound, state()}. state gives facts about the game for the report. */
  constructor(app) {
    this.app = app; this.shown = false; if (!TESTER) return; const s = app.store.get('tester', {}); this.done = Array.isArray(s.done) ? s.done : []; this.kind = 0; this.errors = []; this.n = this.t = 0; this.fps = this.low = 0;
    const note = m => { const t = String(m).slice(0, 220); if (this.errors.at(-1) !== t) this.errors.push(t); this.errors = this.errors.slice(-5); };
    addEventListener('error', e => note(e.error?.stack || e.message)); addEventListener('unhandledrejection', e => note(e.reason?.stack || e.reason));
    this.box = el('div', 'over'); this.box.id = 'tester'; this.box.hidden = true; document.body.append(this.box); this.meter = el('div', '', ''); this.meter.id = 'fps'; document.body.append(this.meter);
    const open = () => { app.sound.unlock(); app.sound.ui(); this.show(true); };
    const a = el('button', 'tst', 'Tester'), b = el('button', 'tst', 'Report a problem'); a.onclick = b.onclick = open; document.querySelector('#home .go-admin').replaceWith(a); document.querySelector('#pause .setbox').before(b);
  }
  show(on) { this.shown = on; if (!this.box) return; this.box.hidden = !on; if (on) this.draw(); }
  draw() {
    const p = el('div', 'panel wide'), h = el('header'), x = el('button', 'back', 'Close'); x.onclick = () => this.show(false); h.append(x, el('h2', '', 'Tester tools'));
    const kinds = el('div', 'chips'); KINDS.forEach((k, i) => { const b = el('button', i === this.kind ? 'on' : '', k); b.onclick = () => { this.kind = i; for (const q of kinds.children) q.className = q === b ? 'on' : ''; }; kinds.append(b); });
    const t = this.text = el('textarea'); t.rows = 3; t.value = this.words || ''; t.oninput = () => (this.words = t.value); t.placeholder = 'What happened? What were you doing?'; t.setAttribute('aria-label', 'What happened?');
    const msg = el('p', 'hint', 'Your device, map, mode and speed are added by themselves. Nothing is sent until you choose where.'); msg.setAttribute('role', 'status'); const go = el('button', 'hot', window.VoltShare ? 'Send report' : 'Copy report'), pw = el('button', '', 'Powers and unlocks'); go.onclick = () => this.send(msg); pw.onclick = () => { this.show(false); this.app.powers(); }; h.append(go);
    const list = el('div', 'checks'); LIST.forEach((q, i) => { const l = el('label'), c = el('input'); c.type = 'checkbox'; c.checked = this.done.includes(i); c.onchange = () => { this.done = this.done.filter(d => d !== i); if (c.checked) this.done.push(i); this.app.store.set('tester', { done: this.done }); count(); }; l.append(c, el('span', '', q)); list.append(l); });
    const head = el('h3'), count = () => (head.textContent = `Things to test: ${this.done.length} of ${LIST.length}`); count();
    p.append(h, el('h3', '', 'Report'), kinds, t, msg, pw, head, list); this.box.replaceChildren(p);
  }
  report() {
    const s = this.app.state(), d = new Date(), two = n => String(n).padStart(2, '0');
    return ['VOLTHOLD TEST REPORT', `${KINDS[this.kind]}: ${this.text?.value.trim() || '(no text)'}`, '', `Who: ${s.name}`, `Build: ${s.build}`, `When: ${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())} ${two(d.getHours())}:${two(d.getMinutes())}`, `Where: ${s.where}`, `Robot: ${s.robot}`, `Speed: ${Math.round(this.fps)} fps, lowest ${Math.round(this.low)}, graphics ${s.quality}`, `Screen: ${innerWidth}x${innerHeight} at ${devicePixelRatio}, ${s.controls} controls`, `Device: ${navigator.userAgent.replace(/Mozilla\/5.0 |AppleWebKit\S* |\(KHTML, like Gecko\) |Safari\S* ?|VoltholdTester/g, '').trim()}`, `Graphics chip: ${s.gpu}`, `Tested: ${this.done.length} of ${LIST.length}`, ...(this.errors.length ? ['', 'Errors:', ...this.errors] : [])].join('\n');
  }
  async send(msg) {
    const t = this.report(); if (window.VoltShare) { window.VoltShare.text(t); this.words = ''; msg.textContent = 'Pick WhatsApp, or wherever you want to send it.'; return; }
    let ok = true; try { await navigator.clipboard.writeText(t); } catch { const a = el('textarea'); a.value = t; this.box.append(a); a.select(); ok = document.execCommand('copy'); a.remove(); } if (ok) this.words = ''; msg.textContent = ok ? 'Copied. Now paste it in your chat.' : 'Could not copy. Take a screenshot instead.';
  }
  /** Frames per second over the last second, and the lowest of this session's matches. */
  tick(now, playing) {
    if (!this.meter) return; this.n++; if (!this.t || now - this.t > 3000) { this.t = now; this.n = 0; return; } if (now - this.t < 1000) return;
    this.fps = this.n * 1000 / (now - this.t); this.t = now; this.n = 0; this.calm = playing ? (this.calm || 0) + 1 : 0; if (this.calm > 3) this.low = Math.min(this.low || 999, this.fps); this.meter.textContent = `${Math.round(this.fps)} fps`;
  }
}
