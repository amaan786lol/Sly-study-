// Online play for the Android app: gives net.js the same kind of "room" as the web version, over our own server (server/).
{
const FLUSH = 100, WAIT = 8000, RETRY = 14000;
const fail = why => Object.assign(Error(why), { why });
globalThis.CastleRelay = (server, WS = WebSocket) => {
  const connect = (code, query) => new Promise((ok, no) => {
    const ws = new WS(`${server.replace(/^http/, 'ws')}/v1/game/${code}${query}`), slow = setTimeout(() => { no(fail('net')); ws.close(); }, WAIT);
    ws.onmessage = e => { clearTimeout(slow); ok([ws, JSON.parse(e.data)]); }; ws.onclose = e => { clearTimeout(slow); no(fail(['taken', 'full', 'gone'].includes(e.reason) ? e.reason : 'net')); };
  });
  const join = async (name, opt = {}) => {
    const code = name.replace('castle-', ''), seen = new Map(), hears = new Map(); let [ws, hi] = await connect(code, opt.create ? '?new=1' : '');
    const me = hi.you, key = hi.key; let has = {}, out = {}, timer = 0, sent = 0, done = false;
    const put = (id, presence) => seen.set(id, { peer: id, sameTab: id === me, presence, updatedAt: Date.now() }), changed = () => hears.forEach((_, f) => f());
    const flush = () => { timer = 0; if (ws?.readyState === 1 && Object.keys(out).length) { ws.send(JSON.stringify(out)); out = {}; sent = Date.now(); } };
    const listen = all => {
      for (const id of seen.keys()) if (id !== me && !all.some(a => a[0] === id)) seen.delete(id); for (const [id, d] of all) put(id, d);
      ws.onmessage = e => { let m; try { m = JSON.parse(e.data); } catch { return; } if (typeof m?.p !== 'string' || m.p === me) return;
        if (m.d === null) seen.delete(m.p); else { const n = { ...seen.get(m.p)?.presence }; for (const k in m.d) if (m.d[k] === null) delete n[k]; else n[k] = m.d[k]; put(m.p, n); } changed(); };
      ws.onclose = () => { if (!done) back(); };
    };
    const back = async () => { // the signal dropped: try to get the same place again
      ws = null; const until = Date.now() + RETRY;
      while (!done && Date.now() < until) {
        try { const [w, h] = await connect(code, `?id=${me}&key=${key}`); if (done) { w.close(); return; } ws = w; listen(h.all); out = { ...has }; flush(); changed(); return; }
        catch (e) { if (e.why === 'gone') break; await new Promise(r => setTimeout(r, 1000)); }
      }
      if (!done) { done = true; hears.forEach(lost => lost?.()); }
    };
    put(me, {}); listen(hi.all);
    return { name, peers: () => [...seen.values()], connected: () => !!ws,
      onPeers(f, lost) { hears.set(f, lost); return () => hears.delete(f); },
      async presence(patch) { for (const k in patch) { if (patch[k] === null) delete has[k]; else has[k] = patch[k]; out[k] = patch[k]; } put(me, { ...has }); if (!timer) timer = setTimeout(flush, Math.max(0, sent + FLUSH - Date.now())); },
      async leave() { done = true; clearTimeout(timer); hears.clear(); if (ws?.readyState === 1) ws.send('{"bye":1}'); ws?.close(); } };
  };
  return { peers: () => [], presence: async () => {}, onPeers: () => () => {}, join };
};
}
