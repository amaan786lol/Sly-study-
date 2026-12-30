// The story of Zay and MN: chapters, the scenes before and after each match, and the chapter list.
import * as THREE from 'three';
import { Robot, DEFAULT_LOOK, encodeLook } from './robot.js';
import { NOMAD, ZAY, LAVA, SKINS } from './skins.js';
import { SKILL } from './bots.js';
import { MAPS } from './rules.js';

const GUARD = 14, RAIDER = 19, crew = (a, b, c) => [a, b, c];
const Z = 'Zay', M = 'MN', N = '', L = 'Master of Lava';
/** say: [who, line]. foes and mates: [name, skin]. diff: 0 Rookie, 1 Veteran, 2 Elite. pay: volts for the first win. gift: skin for the first win. */
export const CHAPTERS = [
  { title: 'The wheel at the gate', map: 0, diff: 0, pay: 60, foes: crew(['MN', NOMAD], ['Cogsworth', RAIDER], ['Sprig', RAIDER]),
    before: [[N, 'Crownfall floats because of its Hearts, the power cores. The king keeps them burning. That is what the crown is for.'], [N, 'One evening a wheel comes over the edge of the city. Someone is carrying it.'], [M, 'Four deserts, one king. You looked taller on the statues.'], [Z, 'And you look like a clock somebody left out in the rain.'], [M, 'Give me the Heart behind you and the crown stays on your head.'], [Z, 'It stays on either way. Come and see.']],
    bark: ['MN', 'Four deserts. You had better be worth it.'],
    after: [[M, 'Your gate held. Good. I built that gate.'], [Z, 'You built what?'], [M, 'Turn your crown over some time, king. Read who signed it.']] },
  { title: 'Where machines go to stop', map: 1, diff: 0, pay: 80, gift: RAIDER, foes: crew(['Old Ratchet', RAIDER], ['Sprig', RAIDER], ['Cogsworth', RAIDER]),
    before: [[N, 'The trail goes out into Dunegrave, where old machines lie half buried in the sand.'], [Z, 'They all have the same mark. A wheel with six spokes.'], [N, 'It is the mark inside the crown.'], [M, 'Every one of them was running until the light ran out. Do not dig there. My crew gets upset.']],
    bark: ['Old Ratchet', 'Nobody digs up our family. Nobody.'],
    after: [[Z, 'These were not weapons. They were pumps. Lamps. A bakery.'], [M, 'A whole country, king. It went dark in one night. Ask yourself which night.']] },
  { title: 'The cold road', map: 2, diff: 1, pay: 100, foes: crew(['Frostjaw', 4], ['Sprig', RAIDER], ['Hollow', 8]),
    before: [[N, 'North of the dunes stands the Frostline relay. It used to carry light from Crownfall to the desert.'], [Z, 'So this is what you broke.'], [M, 'Look at the cut. Go on. Which side is it on?'], [Z, 'Ours.'], [M, 'Ours, says the king. My crew is behind you, by the way.']],
    bark: ['Frostjaw', 'Relay is ours now. So is the hill.'],
    after: [[Z, 'The relay was cut from the Crownfall side. Before my time.'], [M, 'Your time. My time. The dark did not check the calendar.']] },
  { title: 'The clockmaker', map: 3, diff: 1, pay: 120, foes: crew(['Volt Nine', 15], ['Hollow', 8], ['Cogsworth', RAIDER]),
    before: [[N, 'Neon Harbor. Above a noodle shop there is a workshop nobody has opened in thirty years.'], [Z, 'There are drawings here. Both Hearts. The gate. The crown.'], [Z, 'Royal Clockmaker, it says. Mechanical N...'], [M, 'I was young. I liked long titles.'], [M, 'The old king promised me one Heart for the desert. I built two. He kept two.']],
    bark: ['Volt Nine', 'Shop is closed, your majesty.'],
    after: [[Z, 'You could have told me this at the gate.'], [M, 'I told the last king at the gate. He sent guards.']] },
  { title: 'The walking foundry', map: 4, diff: 1, pay: 150, foes: crew(['MN', NOMAD], ['Old Ratchet', RAIDER], ['Cinder', 10]),
    before: [[N, 'MN lives on Ironwake, a foundry with legs. Today it is walking towards Crownfall.'], [Z, 'Stop this thing and talk to me.'], [M, 'I asked nicely for thirty years. This is the part that comes after nicely.'], [Z, 'Then I will stop it for you.'], [M, 'There you are. That is the king I came for.']],
    bark: ['MN', 'Mind the furnace. It bites.'],
    after: [[Z, 'It is over. Shut the wheel down.'], [M, 'It was never the foundry, Zay. It was the wheel on my back. It has been turning since your gate.'], [N, 'Over Crownfall, the sun goes out.']] },
  { title: 'The long eclipse', map: 5, diff: 2, pay: 250, gift: ZAY, foes: crew(['MN', NOMAD], ['Old Ratchet', RAIDER], ['Night Koi', 16]),
    before: [[N, 'The wheel drinks the light from both Hearts. In an hour Crownfall falls, and the desert gets one bright day.'], [M, 'One day. Do you know what they would give for one day?'], [Z, 'I do now. I read your drawings. All of them.'], [M, 'Then you know I cannot stop it. Only somebody who beats me can.'], [Z, 'Then stand up straight, clockmaker. This one is for both of us.']],
    bark: ['MN', 'No guards this time. Just us.'],
    after: [[M, 'Well. Take the wheel off, then. Lefty, twice, and mind the spring.'], [Z, 'One Heart stays here. The other one goes home with you.'], [M, 'And the crown?'], [Z, 'It has your name in it. Somebody should look after it for you.'], [M, 'You really do look smaller than the statues.'], [N, 'The lights came back on over Crownfall. Far out in the dunes, for the first time in thirty years, so did the others.'], [N, 'The end. Unless you count what was listening underneath.']] },
  { title: 'The Master of Lava', map: 6, diff: 2, pay: 300, gift: LAVA, mates: [['MN', NOMAD], ['Aurel', GUARD]], foes: crew(['Master of Lava', LAVA], ['Cinder', 10], ['Frostjaw', 4]),
    before: [[N, 'A month later the ground under the desert starts to glow. Something down there has noticed that the lights are back on.'], [L, 'Two little Hearts, burning on top of my roof. Did nobody think to ask who lives below?'], [Z, 'Friend of yours?'], [M, 'I dug one well too deep when I was young. We do not talk about it.'], [L, 'Bring me both Hearts, or I will come up and get them.'], [M, 'I have an idea, king. You will hate it. We stand on the same side.'], [Z, 'Mind the edge, clockmaker.']],
    bark: ['Master of Lava', 'My house. My fire. My rules.'],
    after: [[L, 'Hm. It has been a thousand years since anybody made me sit down.'], [Z, 'Keep the volcano. Leave the Hearts.'], [L, 'Fine. But I want visitors. It gets quiet down here.'], [M, 'I know a baker who needs a very hot oven.'], [N, 'And that is how the desert got the best bread in the world.']] },
];
const MATES = [['Aurel', GUARD], ['Brant', GUARD]];
const $ = id => document.getElementById(id), el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; };

/** app: {store, scene, wallet, sound, go(match), show(panel), map(i), look(), hero(on)} */
export class Story {
  constructor(app) { this.app = app; const s = app.store.get('story', { done: 0, lost: 0 }); this.done = Math.min(CHAPTERS.length, Math.max(0, s.done | 0)); this.lost = Math.max(0, s.lost | 0); this.cur = 0; this.cast = null; $('sc-next').addEventListener('click', () => this.next()); $('sc-skip').addEventListener('click', () => this.finish()); $('p-scene').addEventListener('click', e => { if (!e.target.closest('button')) this.next(); }); }
  get complete() { return this.done >= CHAPTERS.length; }
  all() { this.done = CHAPTERS.length; this.lost = 0; this.save(); }
  save() { this.app.store.set('story', { done: this.done, lost: this.lost }); }
  /** Two lost tries at the newest chapter make its bots one step easier. */
  diff(i) { return Math.max(0, CHAPTERS[i].diff - (i === this.done && this.lost >= 2 ? 1 : 0)); }
  list() {
    $('story-list').replaceChildren(...CHAPTERS.map((c, i) => { const open = i <= this.done, b = el('button', 'chap' + (i === this.done ? ' new' : '')); b.disabled = !open; b.append(el('b', '', String(i + 1)), el('span', '', open ? c.title : 'Locked'), el('small', '', !open ? 'Win the chapter before it' : `${MAPS[c.map].name}, ${SKILL[this.diff(i)].name}${i < this.done ? ', won' : `. First win: ${c.pay} volts${c.gift && !this.app.wallet.has(c.gift) ? ` and the ${SKINS[c.gift - 1].name} skin` : ''}`}`)); b.onclick = () => { this.app.sound.unlock(); this.app.sound.ui(); this.start(i); }; return b; }));
  }
  start(i) { this.cur = i; this.play(CHAPTERS[i].before, () => this.fight(i)); }
  fight(i) {
    this.cur = i; const c = CHAPTERS[i], own = this.app.look(), one = (skin, lvl = 0, frame = 1) => encodeLook({ ...DEFAULT_LOOK, frame, skin, lvl }), bot = ([name, skin], k) => ({ owner: 'me', name, bot: true, look: one(skin, 0, [1, 2, 0][k]) });
    this.app.go({ id: 'story' + Math.random(), self: 'me', me: 1, story: i, map: c.map, diff: this.diff(i), slots: [bot((c.mates || MATES)[0], 0), { owner: 'me', name: 'Zay', bot: false, look: one(ZAY, this.app.wallet.own[ZAY] || 0, own.frame) }, bot((c.mates || MATES)[1], 2), ...[1, 0, 2].map(k => bot(c.foes[k], k))] });
  }
  /** Book the result. Returns the extra line for the end screen. */
  result(win) {
    const i = this.cur, c = CHAPTERS[i], first = win && i === this.done; if (!win) { if (i === this.done) { this.lost++; this.save(); } return this.lost === 2 && c.diff ? 'The next try is one step easier.' : ''; }
    if (!first) return ''; this.done++; this.lost = 0; this.save(); this.app.wallet.v += c.pay; let t = ` Chapter reward: ${c.pay} volts`; if (c.gift && !this.app.wallet.has(c.gift)) { this.app.wallet.own[c.gift] = 0; t += ` and the ${SKINS[c.gift - 1].name} skin`; } this.app.wallet.save(); return t + '.';
  }
  outro() { const i = this.cur; this.play(CHAPTERS[i].after, () => this.app.show('story')); }

  // ---------- scenes ----------
  play(lines, then) {
    this.app.map(CHAPTERS[this.cur].map); this.lines = lines; this.at = -1; this.then = then;
    if (!this.cast) { this.cast = [ZAY, NOMAD].map((skin, i) => { const r = new Robot({ ...DEFAULT_LOOK, skin, lvl: 0, frame: 1 }); r.root.rotation.y = i ? Math.PI : 0; this.app.scene.add(r.root); return r; }); this.key = new THREE.PointLight('#ffe9d0', 13, 10, 1.5); this.app.scene.add(this.key); }
    this.app.hero(false); this.app.show('scene'); this.next();
  }
  next() { if (!this.lines) return; if (++this.at >= this.lines.length) return this.finish(); const [who, t] = this.lines[this.at]; this.app.sound.unlock(); this.app.sound.ui(who === L ? 160 : who === M ? 300 : who === Z ? 520 : 420); $('sc-who').textContent = who === M ? 'MN, the Mechanical Nomad' : who; $('sc-who').className = who === M ? 'mn' : ''; $('sc-text').textContent = t; $('sc-next').textContent = this.at === this.lines.length - 1 ? (this.lines === CHAPTERS[this.cur].before ? 'Fight' : 'Done') : 'Next'; this.t = 0; }
  finish() { const f = this.then; if (!this.lines) return; this.close(); f(); }
  close() { this.lines = null; if (this.cast) { for (const r of this.cast) { this.app.scene.remove(r.root); r.dispose(); } this.app.scene.remove(this.key); this.cast = null; } this.app.hero(true); }
  /** Over-the-shoulder shots on the front edge of the home island. */
  camera(cam, dt, t, W, H) {
    const X = -47.4, D = 1.75, tall = W / H < 1, who = this.lines[this.at]?.[0], s = who === M ? 1 : -1; this.t += dt; this.cast.forEach((r, i) => { r.root.position.set(X, 0, i ? D : -D); r.pose({ dt, idle: true }); r.setWeapon(0); });
    const wide = who !== Z && who !== M, slow = Math.min(1, this.t / 9), y = 1.98; if (wide) { cam.position.set(X - 6.4 + slow * 0.7, 2.0 + slow * 0.25, 1.2 - slow * 2.0); cam.lookAt(X + 4, 1.35, 0); cam.fov = tall ? 92 : 46; } else { cam.position.set(X - 1.75 + slow * 0.12, y + 0.02, s * (D - 2.75 + slow * 0.16)); cam.lookAt(X + 0.28, y - 0.13, s * (D + 0.25)); cam.fov = tall ? 58 : 36; }
    cam.setViewOffset(W, H, 0, H * (tall ? 0.16 : 0.1), W, H); cam.updateProjectionMatrix(); this.key.position.set(X - 2.2, 3.2, wide ? 0 : s * (D - 1.6)); return this.cast[s > 0 ? 1 : 0].root.position;
  }
}
