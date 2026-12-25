// Passes messages between the phones in one game. Nothing is stored: a game exists only while people are in it.
// One "Game" object per 4-letter code. Each player has a small set of values (where they are, which hero...);
// a change is sent on to everyone else in the same game.
import { DurableObject } from 'cloudflare:workers';
import privacy from './privacy.html';

const APP = 'https://appassets.androidplatform.net'; // where the game's page lives inside the app
const SEATS = 8, BIGGEST = 4096, PER_SECOND = 40, SILENT = 45000, KEYS = ['pl', 'h', 's', 'i', 'n'];

export default {
  async fetch(req, env) {
    const url = new URL(req.url), m = url.pathname.match(/^\/v1\/game\/([a-z]{4})$/);
    if (url.pathname === '/privacy') return new Response(privacy, { headers: { 'content-type': 'text/html; charset=utf-8' } });
    if (!m) return new Response('Castle Snatchers', { status: url.pathname === '/' ? 200 : 404 });
    if (req.headers.get('upgrade') !== 'websocket') return new Response('Open this from the game', { status: 426 });
    if (![APP, env.TEST_ORIGIN].includes(req.headers.get('origin'))) return new Response('Open this from the game', { status: 403 });
    return env.GAMES.getByName(m[1]).fetch(req);
  },
};

export class Game extends DurableObject {
  people = new Map(); // id -> { ws, key, has, at, left, second, count }
  timer = null;

  fetch(req) {
    const q = new URL(req.url).searchParams, [mine, theirs] = Object.values(new WebSocketPair()); theirs.accept();
    const no = why => { theirs.close(4000, why); return new Response(null, { status: 101, webSocket: mine }); }; // a reason the page can read
    this.sweep();
    const back = this.people.get(q.get('id')), again = !!back && back.key === q.get('key'), here = this.here().length;
    if (!again && q.has('id')) return no('gone');
    if (!again && q.has('new') && here) return no('taken');
    if (!again && here >= SEATS) return no('full');
    const id = again ? q.get('id') : crypto.randomUUID().slice(0, 8), key = again ? back.key : crypto.randomUUID();
    if (again) { const old = back.ws; back.ws = theirs; try { old.close(4001, 'replaced'); } catch { /* already gone */ } }
    const p = again ? back : { key, has: {} }; Object.assign(p, { ws: theirs, at: Date.now(), left: 0, second: 0, count: 0 }); this.people.set(id, p);
    theirs.addEventListener('message', e => this.hear(id, p, theirs, e.data));
    const bye = () => { if (p.ws === theirs && !p.left) this.drop(id, p); };
    theirs.addEventListener('close', bye); theirs.addEventListener('error', bye);
    theirs.send(JSON.stringify({ you: id, key, all: this.here().filter(o => o[0] !== id).map(([i, o]) => [i, o.has]) }));
    this.tell(id, { p: id, d: p.has });
    this.timer ??= setInterval(() => this.sweep(), 10000);
    return new Response(null, { status: 101, webSocket: mine });
  }
  here() { return [...this.people].filter(([, p]) => !p.left); }
  tell(from, msg) { const text = JSON.stringify(msg); for (const [id, p] of this.here()) if (id !== from) try { p.ws.send(text); } catch { /* its close event follows */ } }
  hear(id, p, ws, text) {
    if (p.ws !== ws || p.left) return;
    const now = Date.now(), second = Math.floor(now / 1000); if (second !== p.second) { p.second = second; p.count = 0; }
    if (typeof text !== 'string' || text.length > BIGGEST || ++p.count > PER_SECOND) { if (p.count > PER_SECOND * 5 || typeof text !== 'string') ws.close(4002, 'too much'); return; }
    let d; try { d = JSON.parse(text); } catch { return; }
    if (!d || typeof d !== 'object' || Array.isArray(d)) return;
    if (d.bye === 1) { this.people.delete(id); this.tell(id, { p: id, d: null }); ws.close(1000, 'bye'); this.rest(); return; }
    const out = {}; for (const k of KEYS) if (Object.hasOwn(d, k)) { out[k] = d[k]; if (d[k] === null) delete p.has[k]; else p.has[k] = d[k]; }
    p.at = now; this.tell(id, { p: id, d: out });
  }
  drop(id, p) { p.left = Date.now(); this.tell(id, { p: id, d: null }); this.rest(); } // their place is kept for half a minute in case the signal comes back
  sweep() {
    const now = Date.now();
    for (const [id, p] of this.people) if (p.left) { if (now - p.left > 30000) this.people.delete(id); } else if (now - p.at > SILENT) { try { p.ws.close(4003, 'silent'); } catch { /* gone */ } this.drop(id, p); }
    this.rest();
  }
  rest() { if (!this.people.size && this.timer) { clearInterval(this.timer); this.timer = null; } }
}
