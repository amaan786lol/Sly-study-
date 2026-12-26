// Coins, unlocked classes, things bought in the shop, and the player's own character design. Saved to the player's private spot in the page's database when it has one,
// otherwise in this browser (for example when the game is hosted somewhere else).
{
const KEY = 'castle-clash-wallet';
const PAID = ['medic', 'attacker', 'speedster', 'banker', 'archer', 'guardian', 'wizard'];
const { ITEMS, STORE, PARTS, read, write, PLAIN } = globalThis.CastleLooks, ABILITY = { build: 1, shield: 1, pulse: 1 };
const COUNT = v => Math.max(0, Math.min(1e9, Math.floor(Number(v) || 0)));
// Everything that can be owned, as "hat:crown" or "ability:build".
const known = id => { const [k, n] = String(id).split(':'); return k === 'ability' ? Object.hasOwn(ABILITY, n) : Object.hasOwn(ITEMS, k) && ITEMS[k].some(i => i.id === n && i.price > 0); };
// Reads today's saves, the ones before the shop ({coins, levels}) and the first version's ({coins, owned}).
const clean = d => {
  const levels = { knight: 1 };
  for (const c of ['knight', ...PAID]) {
    const n = Math.min(3, Math.floor(Number(d?.levels?.[c]) || (Array.isArray(d?.owned) && d.owned.includes(c) ? 1 : 0)));
    if (n > 0) levels[c] = n;
  }
  const items = [...new Set((Array.isArray(d?.items) ? d.items : []).filter(i => typeof i === 'string' && known(i)))].sort();
  const o = read(d?.look) || read(PLAIN); for (const [k] of PARTS) if (ITEMS[k] && o[k] && !items.includes(k + ':' + ITEMS[k][o[k]].id)) o[k] = 0; // only wear what you own
  const car = ITEMS.car.some(c => c.id === d?.car) && items.includes('car:' + d.car) ? d.car : 'fort', ability = items.includes('ability:' + d?.ability) ? d.ability : 'dash';
  return { coins: COUNT(d?.coins), levels, items, look: write(o), car, ability, xp: COUNT(d?.xp), cups: COUNT(d?.cups) };
};
const W = {
  ...clean(null), ready: false, problem: '', onchange() {},
  level: c => W.levels[c] || 0,
  owns: (kind, id) => W.items.includes(kind + ':' + id),
  earn(n, xp = 0, cup = 0) { change(d => { d.coins += n; d.xp += xp; d.cups += cup; }); },
  buyItem(kind, id) { // shop things never cost coins
    const key = kind + ':' + id; if (!W.ready || !known(key) || W.items.includes(key) || !STORE.free) return false;
    change(d => { d.items = [...d.items, key]; }); return true;
  },
  wear(patch) { change(d => Object.assign(d, patch)); }, // look, car or ability
  buy(c, price) { // the next level of a class
    if (!W.ready || W.level(c) >= 3 || W.coins < price) return false;
    change(d => { d.coins -= price; d.levels[c] = (d.levels[c] || 0) + 1; }); return true;
  },
};
const copy = () => ({ coins: W.coins, levels: { ...W.levels }, items: [...W.items], look: W.look, car: W.car, ability: W.ability, xp: W.xp, cups: W.cups });
let ref = null, early = [], saving = false, dirty = false, tries = 0;
const show = d => { Object.assign(W, clean(d)); W.onchange(); };
function change(fn) {
  if (!W.ready) { early.push(fn); return; } // won before the saved coins arrived: add it once they do
  const d = copy(); fn(d); show(d); save();
}
function loaded(d) { W.ready = true; W.problem = ''; show(d); early.splice(0).forEach(change); }
async function save() {
  dirty = true; if (saving) return; saving = true;
  while (dirty) {
    dirty = false; const d = copy();
    try { if (ref && tries < 3) await ref.set(d); else localStorage.setItem(KEY, JSON.stringify(d)); W.problem = ''; tries = ref ? 0 : tries; }
    catch {
      if (++tries >= 3) { ref = null; dirty = true; continue; } // guests may not be allowed to save here: keep the coins in this browser
      W.problem = 'Your coins have not saved yet. Trying again.'; dirty = !!ref; W.onchange(); if (!ref) break; await new Promise(r => setTimeout(r, 4000)); }
  }
  saving = false; W.onchange();
}
const backup = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } };
const local = () => { let d = null; try { d = JSON.parse(localStorage.getItem(KEY)); } catch { /* start fresh */ } loaded(d); };
(async () => {
  if (!window.claude?.use) { local(); return; }
  const slow = setTimeout(() => { if (!W.ready) { W.problem = 'Your coins are slow to load. You can still play.'; W.onchange(); } }, 10000);
  try {
    const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]), id = db && user && await user.id();
    if (!id) { clearTimeout(slow); local(); return; }
    ref = db.doc('data/users/' + id + '/castle-clash');
    ref.onSnapshot(s => {
      if (s.metadata?.fromCache || saving) return; // only trust what the server holds, and never undo a save in progress
      clearTimeout(slow); const d = s.exists ? s.data() : null;
      if (!ref) return; if (W.ready) show(d); else loaded(d || backup());
    }, () => { W.problem = 'Your coins could not load. Reopen the game to try again.'; W.onchange(); });
  } catch { W.problem = 'Your coins could not load. Reopen the game to try again.'; W.onchange(); }
})();
globalThis.Wallet = W;
}
