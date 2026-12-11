// Football Chat — zero-dependency Node server. Run: node server.js  → http://localhost:3000
const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 3000;
const SITE = 'https://site.api.espn.com/apis/site/v2/sports/soccer';
const STAND = 'https://site.web.api.espn.com/apis/v2/sports/soccer';
const LEAGUES = ['eng.1', 'eng.2', 'esp.1', 'ger.1', 'ita.1', 'fra.1', 'ned.1', 'por.1', 'sco.1',
  'tur.1', 'bel.1', 'usa.1', 'mex.1', 'bra.1', 'arg.1', 'ksa.1'];
const CUPS = ['uefa.champions', 'uefa.europa', 'uefa.europa.conf'];

const cache = new Map();
async function get(url, ttl = 120000) {
  const hit = cache.get(url);
  if (hit && Date.now() - hit.t < ttl) return hit.v;
  const r = await fetch(url, { headers: { 'User-Agent': 'football-chat' } });
  if (!r.ok) throw new Error(`${r.status} ${url}`);
  const v = await r.json();
  cache.set(url, { t: Date.now(), v });
  return v;
}

// ---------- team index ----------
let teams = [];
const norm = s => (s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
const ALIASES = { 'man utd': 'manchester united', 'man united': 'manchester united', 'man city': 'manchester city',
  spurs: 'tottenham hotspur', barca: 'barcelona', psg: 'paris saint germain', bayern: 'bayern munich',
  inter: 'internazionale', juve: 'juventus', wolves: 'wolverhampton wanderers', 'atletico': 'atletico madrid',
  'villa': 'aston villa', 'newcastle': 'newcastle united', 'west ham': 'west ham united', 'forest': 'nottingham forest',
  'leverkusen': 'bayer leverkusen', 'dortmund': 'borussia dortmund', 'bvb': 'borussia dortmund', 'gunners': 'arsenal',
  'reds': 'liverpool', 'blues': 'chelsea', 'toffees': 'everton', 'brighton': 'brighton hove albion', 'miami': 'inter miami cf' };

async function loadTeams() {
  const out = [];
  await Promise.all(LEAGUES.map(async lg => {
    try {
      const d = await get(`${SITE}/${lg}/teams`, 864e5);
      const L = d.sports[0].leagues[0];
      for (const { team: t } of L.teams) out.push({
        id: t.id, league: lg, leagueName: L.name, name: t.displayName, logo: t.logos?.[0]?.href,
        keys: [t.displayName, t.shortDisplayName, t.name, t.nickname, t.location].map(norm).filter(Boolean),
        abbr: (t.abbreviation || '').toLowerCase(),
      });
    } catch (e) { console.warn('league load failed', lg, e.message); }
  }));
  teams = out;
  console.log(`Loaded ${teams.length} teams from ${LEAGUES.length} leagues`);
}

function findTeam(q) {
  let s = ' ' + norm(q) + ' ';
  for (const [a, full] of Object.entries(ALIASES)) if (s.includes(' ' + a + ' ')) s += ' ' + full + ' ';
  let best = null, bestScore = 0;
  for (const t of teams) {
    let score = 0;
    for (const k of t.keys) if (k.length > 2 && s.includes(' ' + k + ' ')) score = Math.max(score, k.length * 2);
    if (t.abbr.length >= 3 && s.includes(' ' + t.abbr + ' ')) score = Math.max(score, 3);
    if (!score) { // partial word match, e.g. "arsenl" won't hit but "tottenham" will
      const words = s.trim().split(' ').filter(w => w.length > 3);
      for (const k of t.keys) for (const w of words) if (k.split(' ').includes(w)) score = Math.max(score, w.length);
    }
    if (t.league.endsWith('.1')) score += 0.5; // prefer top flight on ties
    if (score > bestScore) { best = t; bestScore = score; }
  }
  return bestScore >= 3 ? best : null;
}

// ---------- data builders ----------
const statVal = (cats, name) => { for (const c of cats || []) for (const s of c.stats) if (s.name === name) return +s.value || 0; return 0; };
const INJURY_RE = /injur|hamstring|ruled out|sidelined|knee|ankle|groin|calf|fitness|doubt|surgery|setback|out for|absence|return(s|ing)? from|\bknock\b|muscle|\bACL\b/i;

function mapEvent(e, teamId) {
  const c = e.competitions[0];
  const home = c.competitors.find(x => x.homeAway === 'home'), away = c.competitors.find(x => x.homeAway === 'away');
  const st = c.status?.type || e.status?.type || {};
  const sc = x => x.score?.displayValue ?? x.score ?? null;
  const me = c.competitors.find(x => x.team.id === teamId);
  return {
    id: e.id, date: e.date, comp: e.season?.displayName || e.league?.name || '', venue: c.venue?.fullName,
    state: st.state, detail: st.shortDetail || st.detail,
    home: { name: home.team.displayName, logo: home.team.logos?.[0]?.href, score: sc(home) },
    away: { name: away.team.displayName, logo: away.team.logos?.[0]?.href, score: sc(away) },
    result: st.state === 'post' && me ? (me.winner ? 'W' : c.competitors.some(x => x.winner) ? 'L' : 'D') : null,
  };
}

async function buildTeam(t) {
  const base = `${SITE}/${t.league}`;
  const safe = p => p.catch(() => null);
  const [info, results, fixtures, roster, news, standings, ...cups] = await Promise.all([
    safe(get(`${base}/teams/${t.id}`)),
    safe(get(`${base}/teams/${t.id}/schedule`)),
    safe(get(`${base}/teams/${t.id}/schedule?fixture=true`)),
    safe(get(`${base}/teams/${t.id}/roster`, 6e5)),
    safe(get(`${base}/news?team=${t.id}&limit=30`)),
    safe(get(`${STAND}/${t.league}/standings`, 6e5)),
    ...CUPS.flatMap(cup => [safe(get(`${SITE}/${cup}/teams/${t.id}/schedule`)), safe(get(`${SITE}/${cup}/teams/${t.id}/schedule?fixture=true`))]),
  ]);

  // games (league + European cups), de-duplicated
  const seen = new Set(), games = [];
  for (const src of [results, fixtures, ...cups]) for (const e of src?.events || []) {
    if (seen.has(e.id)) continue; seen.add(e.id);
    try { games.push(mapEvent(e, t.id)); } catch {}
  }
  games.sort((a, b) => new Date(a.date) - new Date(b.date));
  const played = games.filter(g => g.state === 'post'), upcoming = games.filter(g => g.state !== 'post');

  // record
  const rec = Object.fromEntries((info?.team?.record?.items?.[0]?.stats || []).map(s => [s.name, s.value]));

  // players
  const players = (roster?.athletes || []).map(a => {
    const cats = a.statistics?.splits?.categories;
    return { name: a.displayName, pos: a.position?.displayName, num: a.jersey, age: a.age,
      flag: a.flag?.href, apps: statVal(cats, 'appearances'), goals: statVal(cats, 'totalGoals'),
      assists: statVal(cats, 'goalAssists'), shots: statVal(cats, 'totalShots'), yc: statVal(cats, 'yellowCards'),
      rc: statVal(cats, 'redCards'), saves: statVal(cats, 'saves'),
      injuries: (a.injuries || []).map(i => i.details?.type || i.status || 'Injured'), status: a.status?.name };
  });

  // last match box score
  let lastMatch = null;
  const last = played[played.length - 1];
  if (last) {
    const lg = CUPS.find((cup, i) => cups[i * 2]?.events?.some(e => e.id === last.id)) || t.league;
    const s = await safe(get(`${SITE}/${lg}/summary?event=${last.id}`));
    if (s) lastMatch = {
      ...last,
      stats: (s.boxscore?.teams || []).map(x => ({ team: x.team.displayName, stats: x.statistics.map(y => ({ label: y.label, v: y.displayValue })) })),
      events: (s.keyEvents || []).filter(k => /goal|card|penalty/i.test(k.type?.text || '')).map(k => ({ min: k.clock?.displayValue, text: k.text || k.type?.text })),
    };
  }

  // news
  const articles = (news?.articles || []).map(a => ({ headline: a.headline, desc: a.description, published: a.published,
    url: a.links?.web?.href, img: a.images?.[0]?.url }));
  const injuryNews = articles.filter(a => INJURY_RE.test(a.headline + ' ' + a.desc));

  // table
  const entries = standings?.children?.[0]?.standings?.entries || [];
  const table = entries.map(e => {
    const s = Object.fromEntries(e.stats.map(x => [x.name, x.value]));
    return { team: e.team.displayName, logo: e.team.logos?.[0]?.href, id: e.team.id, rank: s.rank, p: s.gamesPlayed, w: s.wins, d: s.ties, l: s.losses,
      gf: s.pointsFor, ga: s.pointsAgainst, gd: s.pointDifferential, pts: s.points };
  }).sort((a, b) => a.rank - b.rank);

  return {
    team: { id: t.id, name: t.name, logo: info?.team?.logos?.[0]?.href || t.logo, color: info?.team?.color, league: t.leagueName,
      standing: info?.team?.standingSummary, record: rec },
    form: played.slice(-5).map(g => g.result),
    played: played.reverse(), upcoming, players, lastMatch, articles, injuryNews,
    injuredPlayers: players.filter(p => p.injuries.length),
    table,
  };
}

function intent(q) {
  const s = q.toLowerCase();
  if (/injur|fit|hurt|out for|missing/.test(s)) return 'injuries';
  if (/table|standing|position|league table/.test(s)) return 'table';
  if (/stat|scorer|goals|assist|top player|player/.test(s)) return 'stats';
  if (/next|fixture|upcoming|when do|when is|play next/.test(s)) return 'fixtures';
  if (/result|score|last game|last match|won|lost|game|match/.test(s)) return 'results';
  if (/squad|roster|team sheet|lineup/.test(s)) return 'squad';
  if (/news|latest|rumou?r|transfer/.test(s)) return 'news';
  return 'all';
}

module.exports = { loadTeams, buildTeam, intent, findTeam, norm, ALIASES, getTeams: () => teams };

if (require.main === module) {
// ---------- http ----------
const STATIC = { '/': ['index.html', 'text/html; charset=utf-8'], '/manifest.webmanifest': ['manifest.webmanifest', 'application/manifest+json'],
  '/sw.js': ['sw.js', 'text/javascript'], '/icon.svg': ['icon.svg', 'image/svg+xml'], '/icon-180.png': ['icon-180.png', 'image/png'],
  '/icon-192.png': ['icon-192.png', 'image/png'], '/icon-512.png': ['icon-512.png', 'image/png'] };
http.createServer(async (req, res) => {
  const u = new URL(req.url, 'http://x');
  if (u.pathname === '/api/ask') {
    const q = (u.searchParams.get('q') || '').slice(0, 300);
    res.setHeader('Content-Type', 'application/json');
    try {
      if (!teams.length) await loadTeams();
      const t = findTeam(q);
      if (!t) return res.end(JSON.stringify({ error: `I couldn't find a team in "${q}". Try a club name, e.g. "Arsenal latest news" or "Real Madrid injuries".` }));
      res.end(JSON.stringify({ q, intent: intent(q), ...(await buildTeam(t)) }));
    } catch (e) {
      console.error(e); res.statusCode = 500; res.end(JSON.stringify({ error: 'Something went wrong fetching data: ' + e.message }));
    }
    return;
  }
  const f = STATIC[u.pathname] || STATIC['/'];
  res.setHeader('Content-Type', f[1]); fs.createReadStream(path.join(__dirname, f[0])).pipe(res);
}).listen(PORT, () => { console.log(`Football Chat on http://localhost:${PORT}`); loadTeams(); });
}
