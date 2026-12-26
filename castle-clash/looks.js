// The shop list and character designs. No drawing here: people.js and rally.js know how each thing looks.
// A design travels as a short code such as "0.4.2.1.0.3.0.0.2", one number for each of PARTS.
{
const SKINS = ['#c0885b', '#efc3a0', '#7a4a2e', '#e0a878', '#f6d7c0', '#a56a42', '#55321f', '#8fc36b'];
const HAIRS = ['#2a1712', '#9a4a1f', '#17100e', '#d9a83f', '#6b4226', '#c7472a', '#d9d4c8', '#3f6fd0', '#d65a9c', '#3f9a5a'];
const EYES = ['#6a3a1a', '#3f7a4a', '#2f6fa8', '#3a2012', '#6d6f78', '#8a4fc0', '#c08a1f', '#c23b3b'];
const PANTS = ['', '#3b2a5c', '#1f4a3a', '#6b3f22', '#8a8f98', '#7a2440', '#d8cdb4', '#1c4d78'];
const STYLES = ['short', 'tail', 'long', 'beard', 'spiky', 'curly', 'bun', 'mohawk', 'buzz', 'bald'];
// The shop uses real-money prices, but for now everything in it is free and no payment code exists.
// Turning `free` off closes the shop to new items until a real payment system (Google Play Billing in the app) is connected in Wallet.buyItem.
const STORE = { free: true, price: g => (g.price ? '$' + (g.price <= 20 ? 0.99 : g.price <= 35 ? 1.99 : 2.99) : '') };
// Things to buy. The last number is a value: STORE.price turns it into dollars. The first of each kind is always free and means "nothing extra".
const ITEMS = {
  hat: [['none', 'No hat', 0], ['cap', 'Cap', 15], ['party', 'Party hat', 20], ['flower', 'Flower crown', 25], ['headset', 'Headset', 30], ['tophat', 'Top hat', 35], ['horns', 'Viking helmet', 45], ['halo', 'Halo', 50], ['crown', 'Royal crown', 60]],
  face: [['none', 'Nothing', 0], ['glasses', 'Glasses', 15], ['patch', 'Eye patch', 20], ['shades', 'Sunglasses', 25], ['mask', 'Hero mask', 30]],
  back: [['none', 'Hero cape', 0], ['pack', 'Backpack', 20], ['royal', 'Royal cape', 40], ['jet', 'Jetpack', 45], ['wings', 'Wings', 60]],
  trail: [['none', 'No trail', 0], ['stars', 'Stars', 20], ['bubbles', 'Bubbles', 25], ['fire', 'Fire', 30], ['rainbow', 'Rainbow', 45]],
  car: [['fort', 'Rolling fort', 0], ['cart', 'Wooden cart', 25], ['tub', 'Bathtub', 40], ['tower', 'Tall tower', 50]],
};
for (const k in ITEMS) ITEMS[k] = ITEMS[k].map(([id, name, price]) => ({ id, name, price }));
const PARTS = [['skin', SKINS.length], ['style', STYLES.length], ['hair', HAIRS.length], ['eyes', EYES.length], ['pants', PANTS.length], ['hat', ITEMS.hat.length], ['face', ITEMS.face.length], ['back', ITEMS.back.length], ['trail', ITEMS.trail.length]];
// Any text in, a safe design out (or null when it is not one).
const read = code => {
  if (typeof code !== 'string' || !/^\d{1,2}(\.\d{1,2}){8}$/.test(code)) return null;
  const n = code.split('.').map(Number), o = {}; if (!PARTS.every(([k, len], i) => { o[k] = n[i]; return n[i] < len; })) return null; return o;
};
const write = o => PARTS.map(([k, len]) => (o?.[k] > 0 && o[k] < len ? Math.floor(o[k]) : 0)).join('.');
const PLAIN = write({});
// Player ranks, from experience earned by playing.
const RANKS = ['Rookie', 'Squire', 'Scout', 'Soldier', 'Knight', 'Captain', 'Champion', 'Hero', 'Legend'];
const rank = xp => { let level = 1, need = 60, left = Math.max(0, xp || 0); while (left >= need && level < 99) { left -= need; level++; need += 20; } return { level, name: RANKS[Math.min(RANKS.length - 1, Math.floor(level / 3))], part: Math.min(1, left / need) }; };
globalThis.CastleLooks = { SKINS, HAIRS, EYES, PANTS, STYLES, ITEMS, STORE, PARTS, read, write, PLAIN, rank };
}
