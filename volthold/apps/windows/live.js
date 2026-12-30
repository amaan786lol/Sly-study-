// Keeps the game inside the PC app up to date, the same way as Live.java does on Android. live.txt lists every game file
// with its SHA-256. Only changed files are downloaded, and a new build is used only after every file has arrived and matches.
const fs = require('fs'), path = require('path'), { createHash } = require('crypto');
const MAX_FILE = 20 << 20, sha = d => createHash('sha256').update(d).digest('hex');

function parse(text) {
  const b = { number: 0, files: new Map(), text };
  for (const raw of text.split('\n')) {
    const line = raw.trim(); if (!line) continue;
    if (/^build [0-9]{1,9}$/.test(line)) b.number = Number(line.slice(6));
    else if (/^[0-9a-f]{64} [A-Za-z0-9_./-]+$/.test(line) && !line.includes('..')) b.files.set(line.slice(65), line.slice(0, 64));
    else throw new Error('Not a build list');
  }
  if (b.number < 1 || !b.files.has('index.html')) throw new Error('Not a build list');
  return b;
}
const write = (to, data) => { fs.writeFileSync(to + '.part', data, { flush: true }); fs.renameSync(to + '.part', to); };

class Live {
  /** packed: folder of the game inside the app. dir: where downloads go. base: address of the newest version. get: fetch function. */
  constructor(packed, dir, base, get) {
    Object.assign(this, { packed, dir, base, get }); this.shipped = this.active = parse(fs.readFileSync(path.join(packed, 'live.txt'), 'utf8'));
    try { fs.mkdirSync(dir, { recursive: true }); const b = parse(fs.readFileSync(path.join(dir, 'live.txt'), 'utf8')); if (b.number > this.shipped.number && this.complete(b)) this.active = b; } catch { /* no update downloaded yet: play the packed one */ }
    if (this.active === this.shipped) this.tidy();
  }
  mine(b, f) { return b.files.get(f) === this.shipped.files.get(f); }
  complete(b) { return [...b.files].every(([f, h]) => this.mine(b, f) || fs.existsSync(path.join(this.dir, h))); }
  /** Where a game file of the build in use is on disk, or null if it is not part of the game. */
  file(f) { const h = this.active.files.get(f); return !h ? null : this.mine(this.active, f) ? path.join(this.packed, f) : path.join(this.dir, h); }
  async download(f) {
    const r = await this.get(this.base + f, { cache: 'no-store', signal: AbortSignal.timeout(30000) }); if (!r.ok) throw new Error(`${r.status} for ${f}`);
    const d = Buffer.from(await r.arrayBuffer()); if (d.length > MAX_FILE) throw new Error('Too big'); return d;
  }
  /** Downloads a newer build if there is one. Gives it back ready to use, or null. */
  async fetch() {
    const b = parse((await this.download('live.txt')).toString('utf8')); if (b.number <= this.active.number) return null;
    for (const [f, h] of b.files) { const to = path.join(this.dir, h); if (this.mine(b, f) || fs.existsSync(to)) continue; const d = await this.download(f); if (sha(d) !== h) throw new Error('Not the listed version yet: ' + f); write(to, d); }
    return b;
  }
  /** Switch to a downloaded build. Reload the page afterwards. */
  use(b) { write(path.join(this.dir, 'live.txt'), b.text); this.active = b; this.tidy(); }
  tidy() { const keep = new Set(this.active.files.values()); if (this.active !== this.shipped) keep.add('live.txt'); try { for (const f of fs.readdirSync(this.dir)) if (!keep.has(f)) fs.rmSync(path.join(this.dir, f), { force: true }); } catch { /* tidied next time */ } }
}
module.exports = { Live };
