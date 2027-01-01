// What each skin can do. A power is a few numbers that game.js reads; the texts are for the shop.
// Glow and Aura make the numbers bigger. Bots get a weaker version, so nobody needs a skin to win.
import { SKINS } from './skins.js';
const NONE = {}, LEVEL = [1, 1.25, 1.5], BOT = 0.6;
/** name: [power name, what it does, k => numbers]. k is 1, 1.25 or 1.5. */
export const POWERS = {
  'Tin Funnel': ['Hard shell', 'You take less damage from everything.', k => ({ armor: 0.15 * k })],
  Buzzwing: ['Wings', 'Fly! Jump, then hold Jump. Land to rest your wings.', k => ({ fly: 1.8 * k })],
  'Deep Diver': ['Rescue bubble', 'Fall off the map and a bubble carries you back.', k => ({ bubble: 24 / k })],
  Frostbite: ['Deep freeze', 'Your shots slow enemies down.', k => ({ slow: 1.4 * k })],
  Mosswalker: ['Regrowth', 'Your health always grows back, even in a fight.', k => ({ regen: 7 * k })],
  Ronin: ['Blade dash', 'Dash through enemies to slash them.', k => ({ slash: 50 * k })],
  Corsair: ['Treasure hunter', 'You earn a lot more alloy.', k => ({ loot: 0.6 * k })],
  Phantom: ['Vanish', 'Stop shooting and enemies far away cannot see you.', k => ({ ghost: 12 / k })],
  Stargazer: ['Moon gravity', 'Float through huge, slow jumps.', k => ({ grav: 1 - 0.45 * k, air: 1 })],
  Magmaw: ['Burning shots', 'Your shots set enemies on fire.', k => ({ burn: 9 * k })],
  Wyrmguard: ['Dragon', 'Fly, and set enemies on fire. Jump, then hold Jump.', k => ({ fly: 1.4 * k, burn: 5 * k })],
  'Royal Guard': ['Core guardian', 'Your squad\'s core takes less damage.', k => ({ guard: 0.3 * k })],
  'Neon Lynx': ['Cat jumps', 'Jump four times in a row.', k => ({ jumps: 2, lift: 1 + 0.1 * (k - 1) * 4 })],
  'Koi Lord': ['Flowing shield', 'Your shield comes back sooner and faster.', k => ({ flow: k })],
  'Sun Pharaoh': ['Rise again', 'When you are knocked out, you get back up. Then it recharges.', k => ({ rise: 60 / k })],
  Tempest: ['Chain lightning', 'Your shots jump to a second enemy close by.', k => ({ chain: 0.4 * k })],
  'Clockwork Raider': ['Overclock', 'You shoot and reload faster.', k => ({ rate: 0.2 * k })],
  'Master of Lava': ['Lava lord', 'Your shots burn, and enemies near you catch fire.', k => ({ burn: 8 * k, heat: 10 * k, fireproof: 1 })],
  Skater: ['Speed run', 'You run much faster.', k => ({ speed: 0.28 * k })],
  Baller: ['Slam dunk', 'You jump twice as high.', k => ({ lift: 1.22 + 0.22 * k })],
  Striker: ['Power kick', 'Your shots knock enemies far back.', k => ({ kick: 5 * k })],
  'DJ Static': ['Bass drop', 'Dash to blast everyone around you away.', k => ({ blast: 16 * k })],
  Firefighter: ['Fireproof', 'Nothing burns you, and rockets hurt far less.', k => ({ fireproof: 1, rockets: 0.45 * k })],
  'Road Racer': ['Turbo', 'Your dash is ready again almost at once.', k => ({ dash: 1.9 * k })],
  'Head Chef': ['Hot meals', 'You and squadmates near you keep healing.', k => ({ feed: 5 * k })],
  Detective: ['X-ray', 'You see enemies through walls and on the map.', k => ({ see: 1, dmg: 0.08 * (k - 1) * 2 })],
  Champ: ['Knockout punch', 'You hit much harder up close.', k => ({ close: 0.35 * k })],
  'Site Boss': ['Cheap builds', 'Bridges and gadgets cost you much less.', k => ({ cheap: 0.5 * k })],
  'Park Ranger': ['Crystal magnet', 'Crystals fly to you and are worth more.', k => ({ magnet: 5 * k, gem: 0.4 * k })],
  'Secret Agent': ['Sharp eye', 'Your headshots hurt even more.', k => ({ head: 0.45 * k })],
  'Ace Pilot': ['Jetpack', 'Fly fast and far. Jump, then hold Jump.', k => ({ fly: 2.8 * k, wing: 0.3 })],
  Linebacker: ['Unmovable', 'A bigger shield, and nothing pushes you back.', k => ({ shield: 40 * k, still: 1 })],
  Zay: ['King\'s power', 'Fly, hit harder, and heal with every knockout.', k => ({ fly: 2 * k, dmg: 0.12 * k, feast: 40 * k, speed: 0.08 * k })],
  'Mechanical Nomad': ['Upgrade', 'Your hits heal you, and each knockout makes you stronger until you go down.', k => ({ leech: 0.22 * k, streak: 0.07 * k, armor: 0.08 * k })],
  Snowboarder: ['Fresh powder', 'You run faster, and your shots slow enemies down.', k => ({ speed: 0.14 * k, slow: 0.8 * k })],
  'Sky Courier': ['Long haul', 'Fly further than anyone else. Jump, then hold Jump.', k => ({ fly: 3.6 * k, wing: 0.15 })],
  'Treasure Seeker': ['Gold nose', 'Fly, and gold in the sky pays you half as much again.', k => ({ fly: 1.7 * k, finder: 0.5 * k, speed: 0.06 * k })],
  Magician: ['Disappear', 'Dash and enemies far away lose sight of you at once.', k => ({ ghost: 10 / k, trick: 1, dash: 0.5 * k })],
  'Storm Angel': ['Thunder wings', 'Fly, and your shots jump to a second enemy.', k => ({ fly: 2.4 * k, wing: 0.2, chain: 0.3 * k })],
  'Diamond King': ['Mirror', 'Part of every shot that hits you flies back at the shooter.', k => ({ mirror: 0.3 * k, armor: 0.12 * k })],
  Amaan: ['Guiding light', 'You and squadmates near you heal, and you see enemies through walls.', k => ({ feed: 6 * k, see: 1, speed: 0.08 * k })],
};
const list = SKINS.map(s => POWERS[s.name]);
export const powerInfo = id => list[id - 1];
/** The numbers for a look, kept until the look changes. */
const made = new Map();
export function powerOf(look, bot) { if (!look.skin || !list[look.skin - 1]) return NONE; const l = look.lvl | 0, key = look.skin * 8 + l * 2 + (bot ? 1 : 0); let p = made.get(key); if (!p) made.set(key, (p = list[look.skin - 1][2](LEVEL[l] * (bot ? BOT : 1)))); return p; }
