// Online play. Two ways to connect, same messages:
//  - on a Claude page: the page's shared room (everyone who has it open)
//  - on a normal website: direct player-to-player links through PeerJS
// Every player keeps publishing one small document: their robot and their recent hits.
// The host's document also carries the match: seats, cores and everything built.
import { cleanName } from './game.js';
import { SLOTS, MAPS, RULES } from './rules.js';

const wait = ms => new Promise(r => setTimeout(r, ms));
class ClaudeLink {
  static async make() { if (!window.claude?.use) return null; const room = await Promise.race([window.claude.use('room'), wait(9000).then(() => null)]).catch(() => null); return room ? new ClaudeLink(room) : null; }
  constructor(room) { this.room = room; room.onPeers(() => {}, e => { this.dead = e?.code || 'closed'; }); }
  get id() { return this.room.peers().find(p => p.sameTab)?.peer; }
  docs() { const m = new Map(); for (const p of this.room.peers()) if (p.kind === 'viewer' && !p.sameTab && p.presence?.g) m.set(p.peer, p.presence.g); return m; }
  async open(kind, code) {
    for (let i = 0; i < 60 && !(this.room.connected() && this.id) && !this.dead; i++) await wait(100); if (this.dead || !this.id) throw new Error('Could not connect to other players here. Everyone has to be signed in to Claude, and the page has to be shared with them.');
    if (kind === 'host') return true; this.publish({ c: code }); for (let i = 0; i < 25; i++) { for (const d of this.docs().values()) if (d.c === code && d.h) return false; await wait(100); } if (kind === 'quick') return true; throw new Error('No room with that code. Check it with your friend.');
  }
  publish(d) { this.room.presence({ g: d }).catch(() => {}); }
  close() { this.room.presence({ g: null }).catch(() => {}); }
}
const PRE = 'volthold-r3-';
class PeerLink {
  static async make() { if (!window.Peer) await new Promise((ok, no) => { const s = document.createElement('script'); s.src = new URL('../vendor/peerjs.min.js', import.meta.url); s.onload = ok; s.onerror = no; document.head.append(s); }).catch(() => {}); return window.Peer ? new PeerLink() : null; }
  constructor() { this.map = new Map(); this.conns = new Map(); this.seen = new Map(); addEventListener('pagehide', () => this.close()); }
  get id() { return this.peer?.id; }
  /** Latest document from everyone, minus anybody who has gone quiet. */
  docs() { const now = performance.now(); for (const id of this.map.keys()) if (now - this.seen.get(id) > 5000) { this.map.delete(id); const c = this.conns.get(id); if (c) { this.conns.delete(id); c.close(); } } return this.map; }
  put(id, d) { this.map.set(id, d); this.seen.set(id, performance.now()); }
  up(id) { return new Promise((ok, no) => { const o = window.VOLTHOLD_PEER || {}, p = id ? new window.Peer(id, o) : new window.Peer(o), t = setTimeout(() => { p.destroy(); no({ type: 'timeout' }); }, 12000); p.on('open', () => { clearTimeout(t); this.peer = p; ok(p); }); p.on('error', e => { clearTimeout(t); this.onerr?.(e); no(e); }); p.on('disconnected', () => setTimeout(() => { try { if (!p.destroyed) p.reconnect(); } catch { /* closed meanwhile */ } }, 1500)); }); }
  async host(code) {
    const p = await this.up(PRE + code); this.isHost = true;
    p.on('connection', c => { const bye = () => { if (this.conns.get(c.peer) === c) { this.conns.delete(c.peer); this.map.delete(c.peer); } }; c.on('open', () => { if (this.conns.size >= SLOTS - 1) { c.send({ full: 1 }); setTimeout(() => c.close(), 400); } else this.conns.set(c.peer, c); }); c.on('data', d => { if (this.conns.has(c.peer) && d?.d && typeof d.d === 'object') this.put(c.peer, d.d); }); c.on('close', bye); c.on('error', bye); c.on('iceStateChanged', s => { if (s === 'failed' || s === 'closed') bye(); }); }); return true;
  }
  async join(code) {
    if (!this.peer) await this.up(); return new Promise((ok, no) => { const c = this.peer.connect(PRE + code, { reliable: false, serialization: 'json' }), t = setTimeout(() => { c.close(); no({ type: 'slow' }); }, 11000); this.onerr = e => { clearTimeout(t); no(e); }; let first = true; const bye = () => { this.map.clear(); this.conns.clear(); };
      c.on('data', d => { if (d?.full) { clearTimeout(t); return no({ type: 'full' }); } if (first) { first = false; clearTimeout(t); this.onerr = null; this.conns.set('host', c); ok(false); } if (d?.id && d.d && typeof d.d === 'object') this.put(String(d.id), d.d); if (d?.gone) this.map.delete(String(d.gone)); }); c.on('close', bye); c.on('iceStateChanged', s => { if (s === 'failed' || s === 'closed') bye(); }); });
  }
  async open(kind, code) {
    try {
      if (kind === 'host') return await this.host(code); if (kind === 'join') return await this.join(code);
      // public matches live at well-known ids: join the first that answers, open the first that is free
      for (let i = 1; i < 9; i++) { try { return await this.join('PUBLIC' + i); } catch (e) { if (e.type === 'full' || e.type === 'slow') continue; if (e.type !== 'peer-unavailable') throw e; this.peer.destroy(); this.peer = null; try { return await this.host('PUBLIC' + i); } catch (e2) { if (e2.type !== 'unavailable-id') throw e2; await wait(900); i--; } } } throw { type: 'allfull' };
    } catch (e) { this.close(); const net = 'Could not reach the matchmaking service. Check your connection and try again.'; throw new Error({ 'peer-unavailable': 'No room with that code. Check it with your friend.', full: 'That room is full.', allfull: 'Every public match is full right now.', slow: 'Found the room but could not reach it. One of your networks may be blocking direct connections.', timeout: net, network: net, 'server-error': net, 'socket-error': net, 'unavailable-id': 'That code is taken. Try again.' }[e?.type] || 'Could not connect.'); }
  }
  publish(d) { const tx = (c, m) => { try { if (c.open && (c.dataChannel?.bufferedAmount || 0) < 60000) c.send(m); } catch { /* link is closing */ } }; if (this.isHost) { const now = new Set(this.map.keys()); for (const [to, c] of this.conns) { tx(c, { id: this.id, d }); for (const [id, x] of this.map) if (id !== to) tx(c, { id, d: x }); for (const g of this.was || []) if (!now.has(g)) tx(c, { gone: g }); } this.was = now; } else for (const c of this.conns.values()) tx(c, { d }); }
  close() { try { this.peer?.destroy(); } catch { /* already gone */ } this.map.clear(); this.conns.clear(); }
}

export class Online {
  /** app: {profile(), start(match, host), game(), lobby(), fill(i), note(text)} */
  constructor(app) { this.app = app; this.state = 'idle'; this.lost = new Map(); this.diff = 1; this.map = 0; this.team = 0; }
  get id() { return this.link?.id; }
  /** Strangers in public matches see a random call sign, never the name somebody typed. */
  who() { const p = this.app.profile(); return this.public ? { ...p, name: this.alias } : p; }
  get where() { return window.claude?.use ? 'claude' : 'web'; }
  async open(kind, code) {
    this.leave(); this.state = 'connecting'; const turn = (this.turn = {}), link = await (this.where === 'claude' ? ClaudeLink : PeerLink).make(); if (this.turn !== turn) return link?.close(); if (!link) { this.state = 'idle'; throw new Error(this.where === 'claude' ? 'Online play is not available in this view. Open the page on claude.ai while signed in.' : 'Could not load the online part of the game.'); }
    this.public = kind === 'quick'; this.alias = ['Rook', 'Comet', 'Bishop', 'Pylon', 'Astra', 'Rebel', 'Orbit', 'Flint'][Math.floor(Math.random() * 8)] + '-' + (10 + Math.floor(Math.random() * 90)); this.code = this.public ? 'PUBLIC' : code || Array.from({ length: 4 }, () => 'BCDFGHJKLMNPQRSTVWXZ'[Math.floor(Math.random() * 20)]).join('');
    try { const h = await link.open(kind, this.code); if (this.turn !== turn) return link.close(); this.host = h; } catch (e) { if (this.turn === turn) this.state = 'idle'; throw e; }
    this.link = link; this.state = 'lobby'; this.since = performance.now(); this.lost.clear(); this.app.lobby(); if (this.host && this.public) this.begin();
  }
  leave() { this.public = false; this.turn = null; this.link?.close(); this.link = null; this.state = 'idle'; this.host = false; this.match = null; }
  /** Other people in the same room. */
  peers() { const o = []; if (!this.link) return o; for (const [id, d] of this.link.docs()) if (d && typeof d === 'object' && (this.where === 'web' || d.c === this.code)) o.push({ id, d }); return o.sort((a, b) => (a.id < b.id ? -1 : 1)); }
  players() { const p = this.who(); return [{ id: this.id, name: p.name, look: p.look, me: true, host: this.host, team: this.team }, ...this.peers().filter(q => q.d.n).map(q => ({ id: q.id, name: cleanName(q.d.n), look: String(q.d.l || ''), host: !!q.d.h, team: q.d.g ? 1 : 0 }))]; }
  begin() {
    if (!this.host) return; const s = Array(SLOTS), order = t => (t ? [4, 3, 5, 1, 0, 2] : [1, 0, 2, 4, 3, 5]); this.players().slice(0, SLOTS).forEach((p, n) => { const t = this.public ? n % 2 : p.team, i = order(t).find(q => !s[q]); s[i] = { owner: p.id, name: p.name, look: p.look, bot: false }; });
    for (let i = 0; i < SLOTS; i++) s[i] ||= this.app.fill(i, this.id); this.run({ id: Math.random().toString(36).slice(2, 8), slots: s, rule: this.public ? [1, 2, 3, 4, 5, 6, 7, 0][Math.floor(Math.random() * 8)] : this.rule | 0, diff: this.diff, map: this.public ? Math.floor(Math.random() * MAPS.length) : this.map, elapsed: 0 });
  }
  run(m) { this.match = m; this.state = 'match'; this.lost.clear(); this.app.start({ ...m, self: this.id, me: m.slots.findIndex(s => s.owner === this.id && !s.bot), online: true }, this.host); }
  wire(m, clock) { return { id: m.id, d: m.diff, m: m.map | 0, r: m.rule | 0, t: Math.round(clock * 10) / 10, s: m.slots.map(s => [s.owner, s.name, s.look, s.bot ? 1 : 0]) }; }
  tick(now) {
    if (!this.link || this.state === 'idle' || this.state === 'connecting' || now - (this.last || 0) < 64) return; this.last = now; const cur = () => { const G = this.app.game(); return G && this.match && G.match.id === this.match.id ? G : null; }; let g = cur(); const p = this.who(), peers = this.peers(), H = peers.find(q => q.d.h);
    if (this.host && H && H.id < this.id && now - this.since < 6000 && this.where === 'claude') { this.host = false; this.match = null; g = null; } // two people opened the same room at once
    if (!this.host && H?.d.m && Array.isArray(H.d.m.s) && H.d.m.s.length === SLOTS) {
      const w = H.d.m, slots = w.s.map(s => ({ owner: String(s?.[0]), name: cleanName(s?.[1]), look: String(s?.[2] || '').slice(0, 12), bot: !!s?.[3] })), mine = slots.findIndex(s => s.owner === this.id && !s.bot);
      if (mine >= 0 && this.match?.id !== w.id) { this.run({ id: String(w.id), slots, diff: w.d | 0, map: MAPS[w.m] ? w.m | 0 : 0, rule: RULES[w.r] ? w.r | 0 : 0, elapsed: +w.t || 0 }); g = cur(); if (H.d.w) g.applyWorld(H.d.w, true); for (const q of peers) for (const a of Array.isArray(q.d.e) ? q.d.e : []) { const e = Array.isArray(a) && g.ents[a[0]]; if (e && (e.owner === q.id || (a[0] === mine && q === H))) g.apply(e, a, true); } const e = g.player; e.net = null; e.name = cleanName(p.name); }
      else if (g && mine >= 0) { slots.forEach((s, i) => { const c = g.match.slots[i]; if (c.owner !== s.owner || c.bot !== s.bot) { g.adopt(i, s.owner, s.bot, s.name); if (c.look !== s.look) g.relook(i, s.look); } }); if (Math.abs(g.clock - w.t) > 0.7 && !g.over) g.clock = +w.t || g.clock; }
    }
    if (g) for (const q of peers) g.receive(q.id, q.d, !!q.d.h);
    if (g && !g.over) { // someone left, or someone new wants in
      const here = new Set([this.id, ...peers.map(q => q.id)]), gone = id => this.lost.has(id) && now - this.lost.get(id) > 3500; for (const s of g.match.slots) if (here.has(s.owner)) this.lost.delete(s.owner); else if (!this.lost.has(s.owner)) this.lost.set(s.owner, now);
      if (!this.host && !H && g.match.slots.some(s => gone(s.owner)) && ![...here].some(i => i < this.id)) { this.host = g.host = true; this.app.note('The host left. The match goes on.'); }
      if (this.host) { g.match.slots.forEach((s, i) => { if (gone(s.owner)) { if (!s.bot) this.app.note(`${s.name} left. A bot took over.`); g.adopt(i, this.id, true); } });
        for (const q of peers) if (q.d.n && !g.match.slots.some(s => s.owner === q.id) && g.clock < (g.fast ? 150 : 330)) { const hum = [0, 1].map(t => g.ents.filter(e => !e.bot && e.team === t).length), want = this.public ? (hum[0] <= hum[1] ? 0 : 1) : q.d.g ? 1 : 0, ok = e => e.bot && e.local && !e.out && g.teams[e.team].core > 0, e = g.ents.find(e => ok(e) && e.team === want) || g.ents.find(ok); if (e) { e.handover = g.time + 2; const n = cleanName(q.d.n); g.adopt(e.slot, q.id, false, n); g.relook(e.slot, String(q.d.l || '').slice(0, 12)); this.app.note(`${n} joined the match`); } } }
    }
    const d = { c: this.code, n: p.name, l: p.look, g: this.team }; if (this.host) { d.h = 1; if (g) d.m = this.wire(g.match, g.clock); } if (g) Object.assign(d, g.pack()); if (d.v) while (d.v.length && JSON.stringify(d).length > 3850) d.v.splice(0, 4); this.link.publish(d);
  }
}
