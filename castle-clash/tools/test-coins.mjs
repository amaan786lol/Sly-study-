// Checks the coin purse against a stand-in database. Run: node tools/test-coins.mjs
import assert from 'assert'; import fs from 'fs';
const src = fs.readFileSync(new URL('../coins.js', import.meta.url), 'utf8'), wait = ms => new Promise(r => setTimeout(r, ms));
function open(stored, { delay = 5, fail = 0 } = {}) {
  const box = { data: stored, sets: 0, cb: null }, g = {}, win = { claude: { use: async n => n === 'user' ? { id: async () => 'u1' } : { doc: p => (box.path = p, {
    onSnapshot(cb) { box.cb = cb; const s = c => ({ exists: !!box.data, data: () => box.data, metadata: { fromCache: c } }); if (box.cached) cb(s(true)); setTimeout(() => cb(s(false)), delay); },
    async set(d) { box.sets++; await wait(2); if (fail-- > 0) throw Error('offline'); box.data = structuredClone(d); } }) } } };
  new Function('window', 'claude', 'globalThis', 'localStorage', src)(win, win.claude, g, null);
  return { W: g.Wallet, box };
}
let { W, box } = open(null); await wait(20);
assert(W.ready && W.coins === 0); assert.equal(box.sets, 0, 'loading never writes'); assert.equal(box.path.split('/').length, 4);
assert.equal(W.buy('medic', 30), false, 'cannot buy without coins');
W.earn(15); W.earn(15); await wait(20); assert.equal(box.data.coins, 30);
assert(W.buy('medic', 30)); assert.equal(W.buy('medic', 30), false, 'no double buy'); await wait(20);
assert.deepEqual(box.data, { coins: 0, owned: ['knight', 'medic'] });
({ W, box } = open({ coins: 39, owned: ['knight'] }, { delay: 30 })); W.earn(15); assert.equal(box.sets, 0);
assert.equal(W.buy('attacker', 39), false, 'cannot buy before coins load'); await wait(60);
assert.equal(box.data.coins, 54, 'a win before loading is added, not lost');
console.log('coins ok');
