// Checks the coin purse against a stand-in database. Run: node tools/test-coins.mjs
import assert from 'assert'; import fs from 'fs'; import '../looks.js';
const L = globalThis.CastleLooks, NEW = { items: [], look: L.PLAIN, car: 'fort', ability: 'dash', xp: 0, cups: 0 };
const src = fs.readFileSync(new URL('../coins.js', import.meta.url), 'utf8'), wait = ms => new Promise(r => setTimeout(r, ms));
function open(stored, { delay = 5, fail = 0 } = {}) {
  const box = { data: stored, sets: 0, cb: null }, g = { CastleLooks: L }, win = { claude: { use: async n => n === 'user' ? { id: async () => 'u1' } : { doc: p => (box.path = p, {
    onSnapshot(cb) { box.cb = cb; const s = c => ({ exists: !!box.data, data: () => box.data, metadata: { fromCache: c } }); if (box.cached) cb(s(true)); setTimeout(() => cb(s(false)), delay); },
    async set(d) { box.sets++; await wait(2); if (fail-- > 0) throw Error('offline'); box.data = structuredClone(d); } }) } } };
  new Function('window', 'claude', 'globalThis', 'localStorage', src)(win, win.claude, g, box.ls = { v: null, getItem() { return this.v; }, setItem(k, v) { this.v = v; } });
  return { W: g.Wallet, box };
}
let { W, box } = open(null); await wait(20);
assert(W.ready && W.coins === 0); assert.equal(box.sets, 0, 'loading never writes'); assert.equal(box.path.split('/').length, 4);
assert.equal(W.buy('medic', 30), false, 'cannot buy without coins');
W.earn(15); W.earn(15); await wait(20); assert.equal(box.data.coins, 30);
assert(W.buy('medic', 30)); assert.equal(W.buy('medic', 20), false, 'upgrades cost coins too'); await wait(20);
assert.deepEqual(box.data, { ...NEW, coins: 0, levels: { knight: 1, medic: 1 } });
W.earn(100); assert(W.buy('medic', 20) && W.buy('medic', 30)); assert.equal(W.buy('medic', 0), false, 'level 3 is the top'); await wait(20);
assert.deepEqual(box.data, { ...NEW, coins: 50, levels: { knight: 1, medic: 3 } });
({ W } = open({ coins: 15, owned: ['knight', 'medic'] })); await wait(20);
assert(W.coins === 15 && W.level('medic') === 1 && W.level('attacker') === 0, 'older saves carry over');
({ W, box } = open({ coins: 39, owned: ['knight'] }, { delay: 30 })); W.earn(15); assert.equal(box.sets, 0);
assert.equal(W.buy('attacker', 39), false, 'cannot buy before coins load'); await wait(60);
assert.equal(box.data.coins, 54, 'a win before loading is added, not lost');
({ W, box } = open(null, { fail: 99 })); await wait(20); W.earn(15); await wait(8300);
assert(box.ls.v && JSON.parse(box.ls.v).coins === 15 && box.data === null, 'a guest who cannot save online keeps coins in the browser');
{ // the shop: pay once, wear only what you own, nonsense is ignored
  const hat = L.ITEMS.hat.findIndex(i => i.id === 'crown'), crown = L.write({ skin: 2, hat });
  ({ W, box } = open({ coins: 100, levels: { knight: 2 }, items: ['hat:crown2', '__proto__:x', 'hat:none', 7], look: crown, car: 'tub', ability: 'build', xp: -4 })); await wait(20);
  assert(W.items.length === 0 && L.read(W.look).hat === 0 && L.read(W.look).skin === 2 && W.car === 'fort' && W.ability === 'dash' && W.xp === 0 && W.level('knight') === 2, 'a cheated save is cleaned');
  assert.equal(W.buyItem('hat', 'nope'), false); assert(W.buyItem('hat', 'crown')); assert.equal(W.buyItem('hat', 'crown'), false, 'never get it twice'); assert.equal(W.coins, 100, 'the shop takes no coins'); L.STORE.free = false; assert.equal(W.buyItem('car', 'tub'), false, 'closed until payments exist'); L.STORE.free = true;
  W.wear({ look: crown }); assert.equal(W.look, crown); assert(W.buyItem('ability', 'build')); W.wear({ ability: 'build' }); W.earn(5, 50, 1); await wait(20);
  assert(W.coins === 105 && box.data.look === crown && box.data.ability === 'build' && box.data.xp === 50 && box.data.cups === 1);
  for (const bad of ['', '9', '99.0.0.0.0.0.0.0.0', '0.0.0.0.0.0.0.0', '<b>', null, {}, '0.0.0.0.0.0.0.0.0.0']) assert.equal(L.read(bad), null);
  assert.equal(L.rank(0).name, 'Rookie'); assert.equal(L.rank(60).level, 2);
}
console.log('coins ok');
