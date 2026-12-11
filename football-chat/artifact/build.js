// Refreshes the artifact's data snapshot: node artifact/build.js, then republish artifact/site
const fs = require('fs'), path = require('path');
const { loadTeams, buildTeam, getTeams } = require('../server.js');
const OUT = path.join(__dirname, 'site', 'data');
(async () => {
  await loadTeams();
  const teams = getTeams();
  fs.mkdirSync(OUT, { recursive: true });
  const byLeague = {};
  let i = 0, done = 0, failed = [];
  const strip = g => { delete g.home.logo; delete g.away.logo; return g; };
  async function worker() {
    while (i < teams.length) {
      const t = teams[i++];
      try {
        const d = await buildTeam(t);
        delete d.team.logo;
        d.played = d.played.map(strip); d.upcoming = d.upcoming.map(strip);
        if (d.lastMatch) strip(d.lastMatch);
        for (const a of [...d.articles, ...d.injuryNews]) delete a.img;
        d.players = d.players.map(({ flag, ...p }) => p);
        d.table = d.table.map(({ logo, ...r }) => r);
        (byLeague[t.league] ??= {})[t.id] = d;
      } catch (e) { failed.push(t.name + ': ' + e.message); }
      if (++done % 25 === 0) console.log(done, '/', teams.length);
    }
  }
  await Promise.all(Array.from({ length: 8 }, worker));
  for (const [lg, o] of Object.entries(byLeague)) fs.writeFileSync(path.join(OUT, lg + '.json'), JSON.stringify(o));
  const ok = teams.filter(t => byLeague[t.league]?.[t.id]);
  fs.writeFileSync(path.join(OUT, 'index.json'), JSON.stringify({
    built: new Date().toISOString(),
    teams: ok.map(t => ({ id: t.id, n: t.name, l: t.leagueName, lg: t.league, k: t.keys, a: t.abbr })),
  }));
  console.log('done', ok.length, 'failed', failed);
})();
