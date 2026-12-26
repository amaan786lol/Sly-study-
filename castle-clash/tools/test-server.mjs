// Plays a real match through the online server, and tries to misuse it. Run: node tools/test-server.mjs http://localhost:8787
import assert from 'assert'; import '../sim.js'; import '../looks.js'; import '../net.js'; import '../relay.js';
const url = process.argv[2], { Net } = globalThis.CastleNet, sleep = ms => new Promise(r => setTimeout(r, ms)), ORIGIN = 'https://appassets.androidplatform.net', socks = [];
class WS extends WebSocket { constructor(u) { super(u, { headers: { origin: ORIGIN } }); socks.push(this); } }
const until = async (f, why, ms = 8000) => { for (const t = Date.now(); Date.now() - t < ms; await sleep(30)) if (f()) return; assert.fail('waited too long: ' + why); };
const code = () => Array.from({ length: 4 }, () => 'abcdefgh'[Math.floor(Math.random() * 8)]).join(''), R = () => globalThis.CastleRelay(url, WS);
{ // the door
  const get = (p, h) => fetch(url + p, { headers: h }); assert.equal((await get('/v1/game/abcd')).status, 426); assert.equal((await get('/v1/game/abcde')).status, 404);
  assert.match(await (await get('/privacy')).text(), /privacy policy/i);
  const bad = new WebSocket(url.replace('http', 'ws') + '/v1/game/abcd', { headers: { origin: 'https://example.com' } }); assert.equal(await new Promise(r => { bad.onopen = () => r('open'); bad.onerror = () => r('refused'); }), 'refused', 'other websites are refused'); }
{ // rooms
  const c = 'castle-' + code(), a = await R().join(c, { create: true }); await assert.rejects(R().join(c, { create: true }), e => e.why === 'taken');
  const more = await Promise.all(Array.from({ length: 7 }, () => R().join(c))); await assert.rejects(R().join(c), e => e.why === 'full'); await until(() => a.peers().length === 8, 'everyone seen');
  await more[0].presence({ n: 1, evil: 'x'.repeat(10), pl: { n: 'hi' } }); await until(() => a.peers().some(p => p.presence.pl), 'values arrive'); assert(!a.peers().some(p => p.presence.evil), 'unknown values are dropped');
  await more[1].presence({ pl: 'y'.repeat(5000) }); await sleep(300); assert(!a.peers().some(p => typeof p.presence.pl === 'string'), 'big messages are dropped');
  for (const m of more) await m.leave(); await until(() => a.peers().length === 1, 'leaving is seen'); await a.leave(); await sleep(200); const again = await R().join(c, { create: true }); await again.leave(); }
// a match in real time
const all = [], add = (name, team, cls) => { const u = { began: 0, lost: 0, who: { name, team, cls, lvl: 1 } }; u.net = new Net(R(), { begin(s) { u.began++; u.sim = s; }, changed() {} }); all.push(u); return u; };
const loop = setInterval(() => { for (const u of all) if (!u.asleep && u.net.sim && u.sim === u.net.sim) { u.net.step(1 / 30); u.net.sim.events.length = 0; } }, 33), poll = setInterval(() => all.forEach(u => u.asleep || u.net.poll()), 250);
const a = add('Brave Fox', 'red', 'knight'), b = add('Swift Owl', 'blue', 'speedster'), c = add('Jolly Bear', 'red', 'medic');
await a.net.open('', a.who, { mode: 'battle', map: 'snow' }); await b.net.open(a.net.code, b.who); await until(() => a.net.players().length === 2 && b.net.setup?.map === 'snow', 'friend joins');
a.net.start(); await until(() => a.began && b.began, 'match begins'); const me = b.net.sim.player, z = me.z; for (const u of all) if (u.net.sim) u.net.sim.think = () => {};
me.in.z = me.z > 0 ? -1 : 1; await sleep(700); me.in.z = 0; await sleep(700); const seen = a.net.sim.fighters[me.id]; assert(Math.abs(me.z - z) > 5, 'moved'); assert(Math.hypot(seen.x - me.x, seen.z - me.z) < 0.6, 'both phones agree where he is');
await c.net.open(a.net.code, c.who); await until(() => c.began, 'a late friend gets in');
socks[socks.length - 2].close(); await sleep(300); await until(() => b.net.room.connected() && a.net.sim.fighters.some(f => f.owner === b.net.me), 'a dropped signal comes back to the match'); assert.equal(b.net.on, true);
a.asleep = true; await until(() => b.net.host || c.net.host, 'someone takes over when the host goes quiet', 12000); const h = b.net.host ? b : c, o = h === b ? c : b, t = o.net.sim.time; await sleep(1500); assert(o.net.sim.time > t, 'the match carries on');
clearInterval(loop); clearInterval(poll); for (const u of all) await u.net.leave(); console.log('server ok'); process.exit(0);
