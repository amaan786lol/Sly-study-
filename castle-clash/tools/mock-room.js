// A stand-in for the page's live room, for tests: same calls, messages delayed like a real network.
globalThis.makeMockRooms = (delay = 60) => {
  const rooms = new Map(), clock = { t: 0 }, queue = [];
  const later = fn => queue.push([clock.t + delay, fn]);
  const page = peer => {
    let silent = false;
    const open = name => {
      const R = rooms.get(name) || rooms.set(name, new Map()).get(name), seen = new Map(), hears = new Set(), entry = { seen, hears, pres: {} };
      const deliver = (to, from, pres) => later(() => { if (!pres) to.seen.delete(from); else to.seen.set(from, { peer: from, sameTab: false, isMe: false, kind: 'viewer', presence: pres, updatedAt: clock.t }); to.hears.forEach(f => f({})); });
      R.set(peer, entry); seen.set(peer, { peer, sameTab: true, isMe: true, kind: 'viewer', presence: {}, updatedAt: 0 });
      for (const [q, o] of R) if (q !== peer) { deliver(entry, q, o.pres); deliver(o, peer, {}); }
      return { name, peers: () => [...seen.values()], onPeers(f) { hears.add(f); return () => hears.delete(f); }, connected: () => true,
        async presence(patch) {
          const m = { ...entry.pres }; for (const k in patch) if (patch[k] === null) delete m[k]; else m[k] = patch[k];
          const text = JSON.stringify(m); if (new TextEncoder().encode(text).length > 4096) throw Error('over 4 KiB'); page.max = Math.max(page.max || 0, text.length);
          entry.pres = JSON.parse(text); seen.set(peer, { ...seen.get(peer), presence: entry.pres, updatedAt: clock.t });
          if (!silent) for (const [q, o] of R) if (q !== peer) deliver(o, peer, entry.pres);
        },
        async leave() { R.delete(peer); for (const [, o] of R) deliver(o, peer, null); } };
    };
    return { ...open('lobby'), join: async n => open(n), silence(v) { silent = v; } };
  };
  return { page, clock, run(dt) { clock.t += dt * 1000; for (let i = 0; i < queue.length;) if (queue[i][0] <= clock.t) queue.splice(i, 1)[0][1](); else i++; } };
};
