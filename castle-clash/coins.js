// Coins and unlocked classes. Saved to the player's private spot in the page's database when it has one,
// otherwise in this browser (for example when the game is hosted somewhere else).
{
const KEY = 'castle-clash-wallet';
const clean = d => ({ coins: Math.max(0, Math.floor(Number(d?.coins) || 0)), owned: ['knight', ...['medic', 'attacker'].filter(c => Array.isArray(d?.owned) && d.owned.includes(c))] });
const W = {
  coins: 0, owned: ['knight'], ready: false, problem: '', onchange() {},
  owns: c => W.owned.includes(c),
  earn(n) { change(d => { d.coins += n; }); },
  buy(c, price) {
    if (!W.ready || W.owns(c) || W.coins < price) return false;
    change(d => { d.coins -= price; d.owned.push(c); }); return true;
  },
};
let ref = null, early = [], saving = false, dirty = false;
const show = d => { Object.assign(W, clean(d)); W.onchange(); };
function change(fn) {
  if (!W.ready) { early.push(fn); return; } // won before the saved coins arrived: add it once they do
  const d = { coins: W.coins, owned: [...W.owned] }; fn(d); show(d); save();
}
function loaded(d) { W.ready = true; W.problem = ''; show(d); early.splice(0).forEach(change); }
async function save() {
  dirty = true; if (saving) return; saving = true;
  while (dirty) {
    dirty = false; const d = { coins: W.coins, owned: W.owned.slice() };
    try { if (ref) await ref.set(d); else localStorage.setItem(KEY, JSON.stringify(d)); W.problem = ''; }
    catch { W.problem = 'Your coins have not saved yet. Trying again.'; dirty = !!ref; W.onchange(); if (!ref) break; await new Promise(r => setTimeout(r, 4000)); }
  }
  saving = false; W.onchange();
}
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
      if (W.ready) show(d); else loaded(d);
    }, () => { W.problem = 'Your coins could not load. Reopen the game to try again.'; W.onchange(); });
  } catch { W.problem = 'Your coins could not load. Reopen the game to try again.'; W.onchange(); }
})();
globalThis.Wallet = W;
}
