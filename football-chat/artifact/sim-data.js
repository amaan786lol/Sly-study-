// Builds site/data/sim-teams.json (20 clubs for the Season Challenge) from the snapshot: node artifact/sim-data.js
const fs = require('fs'), path = require('path');
const D = path.join(__dirname, 'site', 'data');
const idx = JSON.parse(fs.readFileSync(path.join(D, 'index.json')));
const CLUBS = ['Manchester United', 'Arsenal', 'Liverpool', 'Bayern Munich', 'Paris Saint-Germain',
  'Manchester City', 'Chelsea', 'Tottenham Hotspur', 'Newcastle United', 'Aston Villa', 'Real Madrid', 'Barcelona',
  'Atletico Madrid', 'Internazionale', 'AC Milan', 'Juventus', 'Napoli', 'Borussia Dortmund', 'Bayer Leverkusen', 'Benfica'];
const norm = s => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z ]/g, '');
const leagues = {}, out = [];
for (const c of CLUBS) {
  const t = idx.teams.find(x => norm(x.n) === norm(c)) || idx.teams.find(x => norm(x.n).includes(norm(c)));
  if (!t) { console.warn('missing', c); continue; }
  leagues[t.lg] ??= JSON.parse(fs.readFileSync(path.join(D, t.lg + '.json')));
  const d = leagues[t.lg][t.id], r = d.team.record;
  const gp = r.gamesPlayed || 1;
  const leagueAdj = { 'eng.1': 0, 'esp.1': -2, 'ita.1': -2, 'ger.1': -2, 'fra.1': -4, 'por.1': -9 }[t.lg] ?? -5; // stronger leagues are harder to dominate
  const rating = Math.round(Math.max(68, Math.min(90, 64 + (r.points / gp) * 7 + (r.pointDifferential / gp) * 3 + leagueAdj)));
  const ps = d.players.filter(p => p.apps > 0).sort((a, b) => b.apps - a.apps);
  const gk = ps.find(p => p.pos === 'Goalkeeper') || d.players.find(p => p.pos === 'Goalkeeper');
  const order = { Defender: 0, Midfielder: 1, Forward: 2 };
  const out4 = ps.filter(p => p.pos !== 'Goalkeeper').slice(0, 4).sort((a, b) => (order[a.pos] ?? 1) - (order[b.pos] ?? 1));
  const scorers = ps.filter(p => p.pos !== 'Goalkeeper').sort((a, b) => (b.goals * 3 + b.apps * 0.1) - (a.goals * 3 + a.apps * 0.1)).slice(0, 8)
    .map(p => [p.name, Math.max(0.3, p.goals)]);
  const short = { 'Manchester United': 'Man Utd', 'Manchester City': 'Man City', 'Paris Saint-Germain': 'PSG', 'Tottenham Hotspur': 'Spurs',
    'Newcastle United': 'Newcastle', 'Borussia Dortmund': 'Dortmund', 'Bayer Leverkusen': 'Leverkusen', 'Internazionale': 'Inter', 'Atletico Madrid': 'Atlético' }[d.team.name] || d.team.name;
  out.push({ name: d.team.name, short, color: '#' + (/^[0-9a-f]{6}$/i.test(d.team.color || '') ? d.team.color : '888888'), rating,
    rival: CLUBS.indexOf(c) < 5, players: [gk?.name || 'Keeper', ...out4.map(p => p.name)], scorers });
}
fs.writeFileSync(path.join(D, 'sim-teams.json'), JSON.stringify({ built: idx.built, teams: out }));
console.log(out.map(t => `${t.short} ${t.rating} ${t.color}`).join('\n'));
