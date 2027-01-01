// The story of Zay and MN: chapters, the scenes before and after each match, and the chapter list.
import { DEFAULT_LOOK, encodeLook } from './robot.js';
import { NOMAD, ZAY, LAVA, AMAAN, SKINS } from './skins.js';
import { SKILL } from './bots.js';
import { MAPS } from './rules.js';
import { Movie, FILMS, opening } from './movie.js';

const GUARD = 14, RAIDER = 19, crew = (a, b, c) => [a, b, c];
const Z = 'Zay', M = 'MN', N = '', L = 'Master of Lava', A = 'Amaan', W = 'Hollow';
/** say: [who, line]. foes and mates: [name, skin]. diff: 0 Rookie, 1 Veteran, 2 Elite. pay: volts for the first win. gift: skin for the first win. */
export const CHAPTERS = [
  { title: 'The wheel at the gate', map: 0, diff: 0, pay: 60, foes: crew(['MN', NOMAD], ['Cogsworth', RAIDER], ['Sprig', RAIDER]),
    before: [[N, 'Crownfall floats because of its Hearts, the power cores. The king keeps them burning. That is what the crown is for.'], [N, 'One evening a wheel comes over the edge of the city. Someone is carrying it.'], [M, 'Four deserts, one king. You looked taller on the statues.'], [Z, 'And you look like a clock somebody left out in the rain.'], [M, 'Give me the Heart behind you and the crown stays on your head.'], [Z, 'It stays on either way. Come and see.']],
    bark: ['MN', 'Four deserts. You had better be worth it.'],
    after: [[M, 'Your gate held. Good. I built that gate.'], [Z, 'You built what?'], [M, 'Turn your crown over some time, king. Read who signed it.']] },
  { title: 'Where machines go to stop', map: 1, diff: 0, pay: 80, gift: RAIDER, foes: crew(['Old Ratchet', RAIDER], ['Sprig', RAIDER], ['Cogsworth', RAIDER]),
    before: [[N, 'The trail goes out into Dunegrave, where old machines lie half buried in the sand.'], [A, 'Careful where you step, your majesty. That one used to be a baker.'], [Z, 'They all have the same mark. A wheel with six spokes.'], [N, 'It is the mark inside the crown.'], [M, 'Every one of them was running until the light ran out. Do not dig there. My crew gets upset.']],
    bark: ['Old Ratchet', 'Nobody digs up our family. Nobody.'],
    after: [[Z, 'These were not weapons. They were pumps. Lamps. A bakery.'], [M, 'A whole country, king. It went dark in one night. Ask yourself which night.'], [A, 'I light one lamp here every night. I hoped somebody would see it in the end.'], [Z, 'I see it. What do they call you?'], [A, 'Amaan. It means safe. Come on, king. I know the road north.']] },
  { title: 'The cold road', map: 2, diff: 1, pay: 100, foes: crew(['Frostjaw', 4], ['Sprig', RAIDER], ['Hollow', 8]),
    before: [[N, 'North of the dunes stands the Frostline relay. It used to carry light from Crownfall to the desert.'], [A, 'Walk behind my lamp. The snow hides the holes.'], [Z, 'So this is what you broke.'], [M, 'Look at the cut. Go on. Which side is it on?'], [Z, 'Ours.'], [M, 'Ours, says the king. My crew is behind you, by the way.']],
    bark: ['Frostjaw', 'Relay is ours now. So is the hill.'],
    after: [[Z, 'The relay was cut from the Crownfall side. Before my time.'], [M, 'Your time. My time. The dark did not check the calendar.']] },
  { title: 'The clockmaker', map: 3, diff: 1, pay: 120, foes: crew(['Volt Nine', 15], ['Hollow', 8], ['Cogsworth', RAIDER]),
    before: [[N, 'Neon Harbor. Above a noodle shop there is a workshop nobody has opened in thirty years.'], [A, 'I learned to light lamps in this room. Then one day my teacher was gone.'], [Z, 'There are drawings here. Both Hearts. The gate. The crown.'], [Z, 'Royal Clockmaker, it says. Mechanical N...'], [M, 'I was young. I liked long titles.'], [M, 'The old king promised me one Heart for the desert. I built two. He kept two.']],
    bark: ['Volt Nine', 'Shop is closed, your majesty.'],
    after: [[Z, 'You could have told me this at the gate.'], [M, 'I told the last king at the gate. He sent guards.']] },
  { title: 'The walking foundry', map: 4, diff: 1, pay: 150, foes: crew(['MN', NOMAD], ['Old Ratchet', RAIDER], ['Cinder', 10]),
    before: [[N, 'MN lives on Ironwake, a foundry with legs. Today it is walking towards Crownfall.'], [Z, 'Stop this thing and talk to me.'], [M, 'I asked nicely for thirty years. This is the part that comes after nicely.'], [Z, 'Then I will stop it for you.'], [A, 'You left, clockmaker. I stayed with the lamps. Please, sit down and talk.'], [M, 'You brought my apprentice. That is not fair, king.']],
    bark: ['MN', 'Mind the furnace. It bites.'],
    after: [[Z, 'It is over. Shut the wheel down.'], [M, 'It was never the foundry, Zay. It was the wheel on my back. It has been turning since your gate.'], [N, 'Over Crownfall, the sun goes out.']] },
  { title: 'The long eclipse', map: 5, diff: 2, pay: 250, gift: ZAY, foes: crew(['MN', NOMAD], ['Old Ratchet', RAIDER], ['Night Koi', 16]),
    before: [[N, 'The wheel drinks the light from both Hearts. In an hour Crownfall falls, and the desert gets one bright day.'], [A, 'The lamps are going out behind us. I can keep one alive. Go and get the rest.'], [M, 'One day. Do you know what they would give for one day?'], [Z, 'I do now. I read your drawings. All of them.'], [M, 'Then you know I cannot stop it. Only somebody who beats me can.'], [Z, 'Then stand up straight, clockmaker. This one is for both of us.']],
    bark: ['MN', 'No guards this time. Just us.'],
    after: [[M, 'Well. Take the wheel off, then. Lefty, twice, and mind the spring.'], [Z, 'One Heart stays here. The other one goes home with you.'], [M, 'And the crown?'], [Z, 'It has your name in it. Somebody should look after it for you.'], [M, 'You really do look smaller than the statues.'], [N, 'The lights came back on over Crownfall. Far out in the dunes, for the first time in thirty years, so did the others.'], [N, 'The end. Unless you count what was listening underneath.']] },
  { title: 'The Master of Lava', map: 6, diff: 2, pay: 300, gift: LAVA, mates: [['MN', NOMAD], ['Amaan', AMAAN]], foes: crew(['Master of Lava', LAVA], ['Cinder', 10], ['Frostjaw', 4]),
    before: [[N, 'A month later the ground under the desert starts to glow. Something down there has noticed that the lights are back on.'], [L, 'Two little Hearts, burning on top of my roof. Did nobody think to ask who lives below?'], [A, 'I told you both the well was breathing.'], [Z, 'Friend of yours, clockmaker?'], [M, 'I dug one well too deep when I was young. We do not talk about it.'], [L, 'Bring me both Hearts, or I will come up and get them.'], [M, 'I have an idea, king. You will hate it. We stand on the same side.'], [Z, 'Mind the edge, clockmaker.']],
    bark: ['Master of Lava', 'My house. My fire. My rules.'],
    after: [[L, 'Hm. It has been a thousand years since anybody made me sit down.'], [Z, 'Keep the volcano. Leave the Hearts.'], [L, 'Fine. But I want visitors. It gets quiet down here.'], [M, 'I know a baker who needs a very hot oven.'], [N, 'And that is how the desert got the best bread in the world.']] },
  { title: 'The last lamp', map: 7, diff: 2, pay: 350, gift: AMAAN, mates: [['Amaan', AMAAN], ['MN', NOMAD]], foes: crew(['Hollow', 8], ['Volt Nine', 15], ['Frostjaw', 4]),
    before: [[N, 'Winter. All over the city the street lamps go dark, one every night. Somebody is carrying them off across the roofs.'], [A, 'Forty lamps, king. I know every one of them by name.'], [Z, 'Then we go and ask for them back. You lead this time.'], [A, 'Me? I only light the way.'], [Z, 'That is what leading is, Amaan.'], [W, 'Go home. They are mine now. All of them.'], [A, 'I know that voice. Hollow, is that you?']],
    bark: ['Hollow', 'You have so many. I have none.'],
    after: [[W, 'My own light is going out. I only wanted to sit next to one.'], [A, 'Then you should have knocked. That is what the lamps are for.'], [Z, 'Amaan, that is your lantern. You have carried it all your life.'], [A, 'And now I know the way in the dark. Somebody here does not.'], [M, 'My apprentice. I taught that.'], [A, 'You taught me gears, clockmaker. The rest I learned from the baker.'], [N, 'So the city has a king, a clockmaker and a lamplighter. And if you look up at night, there is always one lamp burning.']] },
];
/** Amaan joins the squad after the second chapter. */
const mates = i => CHAPTERS[i].mates || [['Aurel', GUARD], i < 2 ? ['Brant', GUARD] : ['Amaan', AMAAN]];
const $ = id => document.getElementById(id), el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; };

/** app: {store, scene, wallet, sound, go(match), show(panel), map(i), look(), hero(on)} */
export class Story {
  constructor(app) { this.app = app; const s = app.store.get('story', { done: 0, lost: 0 }); this.done = Math.min(CHAPTERS.length, Math.max(0, s.done | 0)); this.lost = Math.max(0, s.lost | 0); this.cur = 0; this.film = null; $('sc-skip').addEventListener('click', () => this.film?.end()); $('sc-stop').addEventListener('click', () => { this.close(); this.app.show('story'); }); $('watch-all').addEventListener('click', () => this.all_films()); $('p-scene').addEventListener('click', e => { if (!e.target.closest('button')) this.next(); }); }
  get complete() { return this.done >= CHAPTERS.length; }
  all() { this.done = CHAPTERS.length; this.lost = 0; this.save(); }
  save() { this.app.store.set('story', { done: this.done, lost: this.lost }); }
  /** Two lost tries at the newest chapter make its bots one step easier. */
  diff(i) { return Math.max(0, CHAPTERS[i].diff - (i === this.done && this.lost >= 2 ? 1 : 0)); }
  list() {
    $('story-list').replaceChildren(...CHAPTERS.map((c, i) => { const open = i <= this.done, b = el('button', 'chap' + (i === this.done ? ' new' : '')); b.disabled = !open; b.append(el('b', '', String(i + 1)), el('span', '', open ? c.title : 'Locked'), el('small', '', !open ? 'Win the chapter before it' : `${MAPS[c.map].name}, ${SKILL[this.diff(i)].name}${i < this.done ? ', won' : `. First win: ${c.pay} volts${c.gift && !this.app.wallet.has(c.gift) ? ` and the ${SKINS[c.gift - 1].name} skin` : ''}`}`)); b.onclick = () => { this.app.sound.unlock(); this.app.sound.ui(); this.start(i); }; if (i >= this.done) return b; const row = el('div', 'chrow'), w = el('button', 'watch', 'Watch'); w.setAttribute('aria-label', `Watch the movie of ${c.title}`); w.onclick = () => this.watch(i); row.append(b, w); return row; }));
  }
  fight(i) {
    this.cur = i; const c = CHAPTERS[i], own = this.app.look(), one = (skin, lvl = 0, frame = 1) => encodeLook({ ...DEFAULT_LOOK, frame, skin, lvl }), bot = ([name, skin], k) => ({ owner: 'me', name, bot: true, look: one(skin, 0, [1, 2, 0][k]) });
    this.app.go({ id: 'story' + Math.random(), self: 'me', me: 1, story: i, map: c.map, diff: this.diff(i), slots: [bot(mates(i)[0], 0), { owner: 'me', name: 'Zay', bot: false, look: one(ZAY, this.app.wallet.own[ZAY] || 0, own.frame) }, bot(mates(i)[1], 2), ...[1, 0, 2].map(k => bot(c.foes[k], k))] });
  }
  /** Book the result. Returns the extra line for the end screen. */
  result(win) {
    const i = this.cur, c = CHAPTERS[i], first = win && i === this.done; if (!win) { if (i === this.done) { this.lost++; this.save(); } return this.lost === 2 && c.diff ? 'The next try is one step easier.' : ''; }
    if (!first) return ''; this.done++; this.lost = 0; this.save(); this.app.wallet.v += c.pay; let t = ` Chapter reward: ${c.pay} volts`; if (c.gift && !this.app.wallet.has(c.gift)) { this.app.wallet.own[c.gift] = 0; t += ` and the ${SKINS[c.gift - 1].name} skin`; } this.app.wallet.save(); return t + '.';
  }
  outro() { const i = this.cur; this.play(CHAPTERS[i].after, () => this.app.show('story')); }

  // ---------- movies ----------
  /** Runs a film full screen, then calls then(). */
  play(film, then) {
    this.close(); this.app.sound.unlock(); this.app.hero(false); this.app.show('scene'); document.body.classList.add('film');
    this.film = new Movie(this.app, film, () => { this.film = null; this.close(); then(); });
  }
  start(i) { this.cur = i; this.marathon = false; this.play(opening(CHAPTERS[i], i + 1), () => this.fight(i)); }
  watch(i) { this.marathon = false; this.play(FILMS[i](CHAPTERS[i].after), () => this.app.show('story')); }
  outro(i) { this.watch(i); }
  /** The whole story as one long movie, no fights. */
  all_films(i = 0) { this.marathon = true; if (!CHAPTERS[i]) { this.marathon = false; return this.app.show('story'); } this.play(opening(CHAPTERS[i], i + 1), () => this.play(FILMS[i](CHAPTERS[i].after), () => this.all_films(i + 1))); }
  /** After a win the movie starts by itself; tapping any button first cancels the wait. */
  count() { clearInterval(this.wait); let n = 6; const b = $('again'), end = $('end'); const stop = () => { clearInterval(this.wait); end.removeEventListener('pointerdown', stop); b.textContent = 'Watch the movie'; }; end.addEventListener('pointerdown', stop); this.wait = setInterval(() => { if (end.hidden) return stop(); b.textContent = `Watch the movie (${--n})`; if (n <= 0) { stop(); b.click(); } }, 1000); }
  next() { this.film?.next(); }
  close() { clearInterval(this.wait); document.body.classList.remove('film'); const f = $('film-fade'); f.style.transition = 'none'; f.style.opacity = 0; f.style.background = ''; if (this.film) { this.film.dispose(); this.film = null; } this.app.hero(true); }
}
