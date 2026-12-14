// Season Challenge: pick a club, finish above the five rivals. Simulate matchdays or play them as a 5-a-side game.
(() => {
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const KEY = 'fc-season-v1';
const root = $('#sim');
let TEAMS = [], S = null;

const load = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } };
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} };

// ---------- season engine ----------
function roundRobin(n) { // circle method: n-1 rounds, alternating home/away
  const ids = [...Array(n).keys()], rounds = [];
  for (let r = 0; r < n - 1; r++) {
    const games = [];
    for (let i = 0; i < n / 2; i++) {
      const a = ids[i], b = ids[n - 1 - i];
      games.push((r + i) % 2 ? [a, b] : [b, a]);
    }
    rounds.push(games);
    ids.splice(1, 0, ids.pop());
  }
  return rounds.sort(() => Math.random() - 0.5);
}
function poisson(l) { let k = 0, p = Math.exp(-l), s = p, u = Math.random(); while (u > s && k < 9) { k++; p *= l / k; s += p; } return k; }
const TACTIC = { attack: [1.25, 1.2], balanced: [1, 1], defend: [0.75, 0.75] };
function simScore(h, a) {
  const rh = TEAMS[h].rating, ra = TEAMS[a].rating;
  let lh = 1.4 * Math.exp((rh - ra) / 20) * 1.1, la = 1.4 * Math.exp((ra - rh) / 20) * 0.9;
  if (h === S.me) { lh *= TACTIC[S.tactic][0]; la *= TACTIC[S.tactic][1]; }
  if (a === S.me) { la *= TACTIC[S.tactic][0]; lh *= TACTIC[S.tactic][1]; }
  return [poisson(lh), poisson(la)];
}
function pickScorer(t) {
  const list = TEAMS[t].scorers, tot = list.reduce((s, x) => s + x[1], 0);
  let r = Math.random() * tot; for (const [n, w] of list) if ((r -= w) <= 0) return n; return list[0][0];
}
function record(h, a, hg, ag, scorers) {
  for (const [t, f, g] of [[h, hg, ag], [a, ag, hg]]) {
    const r = S.table[t]; r.p++; r.gf += f; r.ga += g;
    if (f > g) { r.w++; r.pts += 3; } else if (f === g) { r.d++; r.pts++; } else r.l++;
  }
  if (h === S.me || a === S.me) {
    const mine = h === S.me ? hg : ag;
    const names = scorers || Array.from({ length: mine }, () => pickScorer(S.me));
    for (const n of names) S.goals[n] = (S.goals[n] || 0) + 1;
    S.log.unshift({ wk: S.week + 1, h, a, hg, ag, played: !!scorers });
  }
}
function finishWeek(myResult) {
  for (const [h, a] of S.fixtures[S.week]) {
    if ((h === S.me || a === S.me) && myResult) record(h, a, myResult.hg, myResult.ag, myResult.scorers);
    else { const [hg, ag] = simScore(h, a); record(h, a, hg, ag); }
  }
  S.week++; save(); render();
}
const myFixture = () => S.fixtures[S.week]?.find(g => g.includes(S.me));
const standings = () => TEAMS.map((t, i) => ({ i, ...S.table[i] }))
  .sort((a, b) => b.pts - a.pts || (b.gf - b.ga) - (a.gf - a.ga) || b.gf - a.gf);

function newSeason(me) {
  S = { me, tactic: 'balanced', week: 0, fixtures: roundRobin(TEAMS.length), log: [], goals: {},
    table: TEAMS.map(() => ({ p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0 })) };
  save(); render();
}

// ---------- UI ----------
const badge = (t, size = 34) => `<span class="sbadge" style="width:${size}px;height:${size}px;background:${esc(t.color)};color:${lum(t.color) > 0.6 ? '#111' : '#fff'}">${esc(t.short.split(/\s+/).map(w => w[0]).join('').slice(0, 3))}</span>`;
function lum(hex) { const n = parseInt(hex.slice(1), 16); return ((n >> 16) * 0.299 + ((n >> 8) & 255) * 0.587 + (n & 255) * 0.114) / 255; }

function render() {
  if (!TEAMS.length) { root.innerHTML = '<p class="muted">Loading clubs…</p>'; return; }
  if (!S) return renderPick();
  const tbl = standings(), pos = tbl.findIndex(r => r.i === S.me) + 1, me = TEAMS[S.me];
  const rivals = TEAMS.map((t, i) => i).filter(i => TEAMS[i].rival && i !== S.me);
  const above = rivals.filter(i => tbl.findIndex(r => r.i === i) > pos - 1);
  const done = S.week >= S.fixtures.length, fx = myFixture();
  const opp = fx && (fx[0] === S.me ? fx[1] : fx[0]), home = fx && fx[0] === S.me;
  const topScorers = Object.entries(S.goals).sort((a, b) => b[1] - a[1]).slice(0, 5);

  root.innerHTML = `
  <div class="shead">${badge(me, 48)}<div><h2>${esc(me.name)}</h2>
    <div class="muted">Rating ${me.rating} · Matchday ${Math.min(S.week + 1, S.fixtures.length)} of ${S.fixtures.length} · ${ord(pos)} place · ${S.table[S.me].pts} pts</div></div></div>
  ${done ? verdict(pos, above.length, rivals.length) : ''}
  <h3>Rival race: ${above.length} of ${rivals.length} beaten</h3>
  <div class="rivals">${rivals.map(i => { const p = tbl.findIndex(r => r.i === i) + 1, ok = p > pos;
    return `<div class="rival ${ok ? 'ok' : ''}">${badge(TEAMS[i], 26)}<span>${esc(TEAMS[i].short)}</span><b>${S.table[i].pts}</b><small>${ord(p)} ${ok ? '✓ below you' : '✗ above you'}</small></div>`; }).join('')}</div>
  ${done ? '' : `
  <div class="fixture">
    <div class="muted">Next match · ${home ? 'Home' : 'Away'}</div>
    <div class="vs">${badge(TEAMS[home ? S.me : opp], 40)} <b>${esc(TEAMS[home ? S.me : opp].short)}</b> <span>vs</span> <b>${esc(TEAMS[home ? opp : S.me].short)}</b> ${badge(TEAMS[home ? opp : S.me], 40)}</div>
    <div class="muted">${esc(TEAMS[opp].short)} rating ${TEAMS[opp].rating} · ${ord(tbl.findIndex(r => r.i === opp) + 1)} place</div>
    <div class="seg">${['attack', 'balanced', 'defend'].map(k => `<button class="tac ${S.tactic === k ? 'on' : ''}" data-t="${k}">${k[0].toUpperCase() + k.slice(1)}</button>`).join('')}</div>
    <div class="btns"><button class="big" id="play">▶ Play match</button><button class="big alt" id="simone">Simulate</button></div>
    <button class="link" id="simall">Simulate rest of season</button>
  </div>`}
  <div class="two">
    <div><h3>Your results</h3>${S.log.length ? S.log.slice(0, 8).map(r => { const my = r.h === S.me ? r.hg : r.ag, th = r.h === S.me ? r.ag : r.hg, res = my > th ? 'W' : my < th ? 'L' : 'D';
      return `<div class="res"><span class="f ${res}">${res}</span> MD${r.wk} ${esc(TEAMS[r.h].short)} ${r.hg}–${r.ag} ${esc(TEAMS[r.a].short)} ${r.played ? '<small class="muted">played</small>' : ''}</div>`; }).join('') : '<p class="muted">No games yet.</p>'}
      <h3>Your top scorers</h3>${topScorers.length ? topScorers.map(([n, g]) => `<div class="res">${esc(n)} <b style="float:right">${g}</b></div>`).join('') : '<p class="muted">No goals yet.</p>'}</div>
    <div><h3>Table</h3><table><tr><th>#</th><th>Club</th><th class="n">P</th><th class="n">GD</th><th class="n">Pts</th></tr>
      ${tbl.map((r, k) => `<tr class="${r.i === S.me ? 'me' : ''}"><td>${k + 1}</td><td>${esc(TEAMS[r.i].short)}${TEAMS[r.i].rival && r.i !== S.me ? ' <small class="muted">rival</small>' : ''}</td><td class="n">${r.p}</td><td class="n">${r.gf - r.ga}</td><td class="n">${r.pts}</td></tr>`).join('')}</table></div>
  </div>
  <p><button class="link" id="quit">Start over with a different club</button></p>`;

  root.querySelectorAll('.tac').forEach(b => b.onclick = () => { S.tactic = b.dataset.t; save(); render(); });
  $('#play') && ($('#play').onclick = () => playMatch(S.me, opp, home));
  $('#simone') && ($('#simone').onclick = () => finishWeek());
  $('#simall') && ($('#simall').onclick = () => { while (S.week < S.fixtures.length) { for (const [h, a] of S.fixtures[S.week]) { const [hg, ag] = simScore(h, a); record(h, a, hg, ag); } S.week++; } save(); render(); });
  $('#again') && ($('#again').onclick = () => newSeason(S.me));
  $('#quit').onclick = () => { S = null; save(); render(); };
}
const ord = n => n + (['th', 'st', 'nd', 'rd'][(n % 100 - 20) % 10] || ['th', 'st', 'nd', 'rd'][n % 100] || 'th');
function verdict(pos, beat, of) {
  const win = beat === of;
  return `<div class="verdict ${win ? 'win' : ''}"><b>${win ? '🏆 Challenge complete!' : 'Season over'}</b>
    You finished ${ord(pos)} and beat ${beat} of ${of} rivals.${win ? ' Better season than all of them.' : ' Try again: pick your tactics more carefully, or play the big games yourself.'}
    <br><button class="big" id="again">New season</button></div>`;
}
function renderPick() {
  root.innerHTML = `<h2>Season challenge</h2>
  <p>Pick a club and finish the season above <b>Man United, Arsenal, Liverpool, Bayern Munich and PSG</b>. 20 clubs play each other once (19 matchdays).
  Simulate each matchday, or play it yourself in a 5-a-side game.</p>
  <p class="muted">Club ratings come from each club's real form in this season's data. Lower rating = harder challenge.</p>
  <div class="pick">${TEAMS.map((t, i) => `<button class="pickc" data-i="${i}">${badge(t)}<span>${esc(t.short)}${t.rival ? '<small>rival</small>' : ''}</span><b>${t.rating}</b></button>`).join('')}</div>`;
  root.querySelectorAll('.pickc').forEach(b => b.onclick = () => newSeason(+b.dataset.i));
}

// ---------- playable match ----------
const W = 60, H = 100, GOAL = [22, 38], MATCH_SECONDS = 120;
function playMatch(me, opp, home) {
  const ov = document.createElement('div'); ov.className = 'matchov';
  ov.innerHTML = `<div class="stage" id="stage"></div>
    <div class="bug"><span class="bt" id="hsA"></span><span class="bsc" id="hs"></span><span class="bt" id="hsB"></span><span class="bclock" id="ht"></span></div>
    <button id="hq" class="quit" aria-label="Quit match">✕</button>
    <div class="banner" id="fl"></div>
    <div class="pad"><div class="joy" id="joy"><div class="knob"></div></div>
      <div class="acts"><button id="bp">PASS</button><button id="bs">SHOOT</button></div></div>
    <div class="help muted">Move: arrows / WASD · Space or J: pass, or tackle when defending · K or Enter: shoot, or slide when defending · You attack upward.</div>`;
  document.body.appendChild(ov); document.body.style.overflow = 'hidden';
  const A = TEAMS[me], B = TEAMS[opp];
  const colA = A.color, colB = Math.abs(lum(A.color) - lum(B.color)) < 0.25 ? (lum(A.color) > 0.5 ? '#222' : '#f2f2f2') : B.color;
  const skill = [1 + (A.rating - 75) / 150, 1 + (B.rating - 75) / 150];
  const FORM = [[30, 94], [17, 74], [43, 74], [20, 48], [40, 48]]; // GK, 2 defenders, 2 forwards (team 0 attacking up)
  const players = [];
  for (let team = 0; team < 2; team++) FORM.forEach(([x, y], k) => players.push({
    team, k, gk: k === 0, name: (team ? B : A).players[k] || '', hx: team ? W - x : x, hy: team ? H - y : y, x: 0, y: 0, vx: 0, vy: 0, cool: 0, think: Math.random() * .4,
  }));
  const ball = { x: W / 2, y: H / 2, vx: 0, vy: 0, owner: null, lastKick: null, noPick: 0 };
  const score = [0, 0], scorers = [];
  let t = 0, ctrl = null, pause = 0, msg = '', over = false, lastTouch = null;
  const input = { x: 0, y: 0, pass: false, shoot: false };

  function kickoff(team) {
    for (const p of players) { p.x = p.hx; p.y = p.team ? Math.min(p.hy, H / 2 - 4) : Math.max(p.hy, H / 2 + 4); p.vx = p.vy = 0; }
    const taker = players.find(p => p.team === team && p.k === 3);
    taker.x = W / 2; taker.y = H / 2 + (team ? -1.5 : 1.5);
    ball.x = W / 2; ball.y = H / 2; ball.vx = ball.vy = 0; ball.owner = taker; taker.think = .6;
  }
  kickoff(Math.random() < .5 ? 0 : 1);

  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const goalOf = team => ({ x: W / 2, y: team === 0 ? 0 : H }); // goal a team attacks
  function kick(p, tx, ty, speed, spread = 0) {
    let dx = tx - p.x, dy = ty - p.y, d = Math.hypot(dx, dy) || 1;
    const ang = Math.atan2(dy, dx) + (Math.random() - .5) * spread;
    ball.owner = null; ball.vx = Math.cos(ang) * speed; ball.vy = Math.sin(ang) * speed;
    ball.lastKick = p; ball.noPick = .25; lastTouch = p;
  }
  function bestPass(p, dirx = 0, diry = 0) {
    let best = null, bs = -1e9;
    for (const q of players) {
      if (q.team !== p.team || q === p || q.gk) continue;
      const d = dist(p, q); if (d < 5 || d > 45) continue;
      const fwd = (p.team ? q.y - p.y : p.y - q.y);
      let open = 99; for (const o of players) if (o.team !== p.team) open = Math.min(open, segDist(o, p, q));
      let s = fwd * .6 + Math.min(open, 8) * 3 - d * .15;
      if (dirx || diry) s += ((q.x - p.x) * dirx + (q.y - p.y) * diry) / d * 25;
      if (s > bs) { bs = s; best = q; }
    }
    return best;
  }
  function segDist(o, a, b) { const vx = b.x - a.x, vy = b.y - a.y, l = vx * vx + vy * vy || 1; const u = Math.max(0, Math.min(1, ((o.x - a.x) * vx + (o.y - a.y) * vy) / l)); return Math.hypot(a.x + u * vx - o.x, a.y + u * vy - o.y); }
  function shoot(p) { const g = goalOf(p.team), d = Math.hypot(g.x - p.x, g.y - p.y); kick(p, GOAL[0] + 2 + Math.random() * (GOAL[1] - GOAL[0] - 4), g.y, 62 + Math.random() * 10, .12 + d / 300 / skill[p.team]); }
  function moveTo(p, tx, ty, speed, dt) {
    const dx = tx - p.x, dy = ty - p.y, d = Math.hypot(dx, dy);
    const tvx = d > .5 ? dx / d * Math.min(speed, d * 4) : 0, tvy = d > .5 ? dy / d * Math.min(speed, d * 4) : 0;
    p.vx += (tvx - p.vx) * Math.min(1, dt * 8); p.vy += (tvy - p.vy) * Math.min(1, dt * 8);
  }

  function step(dt) {
    t += dt;
    if (pause > 0) { pause -= dt; if (pause <= 0) { msg = ''; } else return; }
    if (t >= MATCH_SECONDS) return end();
    const own = ball.owner, possTeam = own ? own.team : null;
    // choose human-controlled player
    if (own && own.team === 0) ctrl = own;
    else if (!ctrl || ctrl.gk || (ctrl.cool <= 0 && !(ctrl.slide > 0) && players.filter(p => p.team === 0 && !p.gk).some(p => dist(p, ball) < dist(ctrl, ball) - 2.5))) {
      ctrl = players.filter(p => p.team === 0 && !p.gk).sort((a, b) => dist(a, ball) - dist(b, ball))[0]; ctrl.cool = .3;
    }
    for (const p of players) {
      p.cool -= dt; p.think -= dt; p.protect = (p.protect || 0) - dt;
      const sp = (p.team ? 20 : 20) * skill[p.team] * (ball.owner === p ? .88 : 1);
      if (p === ctrl && p.slide > 0) { // sliding: fixed direction, fast
        p.slide -= dt; p.vx = p.sdx * 34; p.vy = p.sdy * 34;
        const o = ball.owner;
        if (o && o.team === 1 && !p.slideHit && dist(p, o) < 2.8) {
          p.slideHit = true;
          if (Math.random() < .68 * (2 - skill[1])) { ball.owner = null; ball.vx = p.sdx * 16; ball.vy = p.sdy * 16; ball.lastKick = o; ball.noPick = .4; o.stun = .7; flash('SLIDE TACKLE!'); }
          else flash('Missed!');
        } else if (!o && dist(p, ball) < 2.4) { ball.owner = p; p.protect = .6; lastTouch = p; }
        if (p.slide <= 0) p.stun = p.slideHit ? .25 : .55;
        input.pass = input.shoot = false; continue;
      }
      if (p.stun > 0) { p.stun -= dt; p.vx *= .85; p.vy *= .85; if (p === ctrl) input.pass = input.shoot = false; continue; }
      if (p === ctrl) {
        const m = Math.hypot(input.x, input.y);
        if (ball.owner !== p && input.pass) { // standing tackle
          const o = ball.owner;
          if (o && o.team === 1 && dist(p, o) < 3.4) {
            if (Math.random() < (o.gk ? .25 : .5 * (2 - skill[1]))) { ball.owner = p; p.protect = .7; o.stun = .5; lastTouch = p; flash('Tackle!'); } else { p.stun = .3; flash('Missed!'); }
          } else if (!o && dist(p, ball) < 3.4) { ball.owner = p; p.protect = .4; lastTouch = p; }
          else { const d = m ? m : 1; p.vx += (m ? input.x / d : 0) * 18; p.vy += (m ? input.y / d : 0) * 18; } // lunge
        }
        if (ball.owner !== p && input.shoot) { // slide
          let dx = input.x, dy = input.y;
          if (!dx && !dy) { dx = ball.x - p.x; dy = ball.y - p.y; }
          const d = Math.hypot(dx, dy) || 1; p.sdx = dx / d; p.sdy = dy / d; p.slide = .35; p.slideHit = false;
          input.pass = input.shoot = false; continue;
        }
        p.vx += ((m ? input.x / Math.max(1, m) : 0) * sp - p.vx) * Math.min(1, dt * 10);
        p.vy += ((m ? input.y / Math.max(1, m) : 0) * sp - p.vy) * Math.min(1, dt * 10);
        if (ball.owner === p && input.pass) { const q = bestPass(p, input.x, input.y); if (q) kick(p, q.x + q.vx * .3, q.y + q.vy * .3, 46); else kick(p, p.x + input.x * 20, p.y + (input.y || -1) * 20, 40); }
        if (ball.owner === p && input.shoot) shoot(p);
        input.pass = input.shoot = false;
        continue;
      }
      if (p.gk) { // keeper: hold line, track ball
        const gy = p.team ? 3 : H - 3, gx = Math.max(GOAL[0] + 1, Math.min(GOAL[1] - 1, ball.x));
        const rush = dist(p, ball) < 12 && !ball.owner && (p.team ? ball.y < 16 : ball.y > H - 16);
        const toward = !ball.owner && (p.team ? ball.vy < -20 : ball.vy > 20) && Math.abs(ball.y - gy) < 40;
        if (toward) { // dive: head for where the shot will cross the line
          const px = ball.x + ball.vx * (gy - ball.y) / ball.vy;
          moveTo(p, Math.max(GOAL[0] - 1, Math.min(GOAL[1] + 1, px)), gy, 26 * skill[p.team], dt);
        } else moveTo(p, rush ? ball.x : gx, rush ? ball.y : gy, 17 * skill[p.team], dt);
        if (ball.owner === p && p.think <= 0) { const q = bestPass(p); q ? kick(p, q.x, q.y, 48) : kick(p, W / 2, H / 2, 45, .4); }
        continue;
      }
      if (ball.owner === p) { // AI on the ball
        const g = goalOf(p.team), dg = Math.hypot(g.x - p.x, g.y - p.y);
        let near = 99; for (const o of players) if (o.team !== p.team && !o.gk) near = Math.min(near, dist(o, p));
        if (p.think <= 0) {
          p.think = .35 + Math.random() * .3;
          if (dg < 24 && Math.random() < .55 * skill[p.team]) { shoot(p); continue; }
          if (near < 5 && Math.random() < .6) { const q = bestPass(p); if (q) { kick(p, q.x + q.vx * .3, q.y + q.vy * .3, 46); continue; } }
        }
        let ax = 0; for (const o of players) if (o.team !== p.team && dist(o, p) < 8) ax += (p.x - o.x) / dist(o, p);
        moveTo(p, Math.max(4, Math.min(W - 4, g.x + ax * 6 + (p.x - W / 2) * .5)), g.y, sp, dt);
        continue;
      }
      // off the ball
      const mates = players.filter(q => q.team === p.team && !q.gk && q !== ctrl);
      if (p.team === 0 && possTeam === 1) { // press: nearest closes down the ball, next covers goal-side
        const rank = mates.sort((a, b) => dist(a, ball) - dist(b, ball)).indexOf(p);
        if (rank === 0) { moveTo(p, ball.x, ball.y, sp * .92, dt); continue; }
        if (rank === 1) { moveTo(p, ball.x + (W / 2 - ball.x) * .35, Math.min(H - 6, ball.y + 9), sp * .9, dt); continue; }
      }
      const chaser = possTeam !== p.team && mates.sort((a, b) => dist(a, ball) - dist(b, ball))[0] === p && (p.team === 1 || (possTeam === 1 && dist(p, ball) < 16));
      if (chaser) { moveTo(p, ball.x + ball.vx * .2, ball.y + ball.vy * .2, sp * (p.team ? .95 : .85), dt); continue; }
      const push = possTeam === p.team ? 12 : possTeam === null ? 4 : -4; // move up in attack, drop when defending
      const tx = p.hx + (ball.x - W / 2) * .35, ty = p.hy + (p.team ? push : -push) + (ball.y - H / 2) * .35;
      moveTo(p, Math.max(3, Math.min(W - 3, tx)), Math.max(4, Math.min(H - 4, ty)), sp * .8, dt);
    }
    // integrate, keep inside pitch, separate players
    for (const p of players) { p.x = Math.max(1, Math.min(W - 1, p.x + p.vx * dt)); p.y = Math.max(1, Math.min(H - 1, p.y + p.vy * dt)); }
    for (let i = 0; i < players.length; i++) for (let j = i + 1; j < players.length; j++) {
      const a = players[i], b = players[j], d = dist(a, b);
      if (d < 2 && d > 0) { const f = (2 - d) / 2; a.x += (a.x - b.x) / d * f; a.y += (a.y - b.y) / d * f; b.x -= (a.x - b.x) / d * f; b.y -= (a.y - b.y) / d * f; }
    }
    // ball
    ball.noPick -= dt;
    if (ball.owner) {
      const p = ball.owner, sp = Math.hypot(p.vx, p.vy) || 1, g = goalOf(p.team);
      const dx = sp > 1 ? p.vx / sp : (g.x - p.x) / 50, dy = sp > 1 ? p.vy / sp : Math.sign(g.y - p.y);
      ball.x = p.x + dx * 1.6; ball.y = p.y + dy * 1.6; ball.vx = p.vx; ball.vy = p.vy;
      if (ball.x > GOAL[0] && ball.x < GOAL[1]) { if (ball.y < 0 && p.team === 0) return goal(0); if (ball.y > H && p.team === 1) return goal(1); } // dribbled in
      if (p.protect <= 0) for (const o of players) { // tackles
        if (o.team === p.team || o.stun > 0 || o.slide > 0 || dist(o, p) > 2.2) continue;
        const rate = (o === ctrl ? 2.4 : o.team === 1 ? 2.0 * skill[1] : 1.3) / (p.gk ? 4 : 1);
        if (Math.random() < rate * dt) { ball.owner = o; o.cool = .4; o.protect = .5; lastTouch = o; break; }
      }
    } else {
      ball.x += ball.vx * dt; ball.y += ball.vy * dt;
      const fr = Math.exp(-1.1 * dt); ball.vx *= fr; ball.vy *= fr;
      if (ball.x < .5 || ball.x > W - .5) { ball.vx *= -.6; ball.x = Math.max(.5, Math.min(W - .5, ball.x)); }
      const inMouth = ball.x > GOAL[0] && ball.x < GOAL[1];
      if (ball.y < 0 && inMouth) return goal(0);
      if (ball.y > H && inMouth) return goal(1);
      if (!inMouth && (ball.y < .5 || ball.y > H - .5)) { ball.vy *= -.6; ball.y = Math.max(.5, Math.min(H - .5, ball.y)); }
      const spd = Math.hypot(ball.vx, ball.vy);
      for (const p of players) {
        if (ball.noPick > 0 && p === ball.lastKick) continue;
        const d = dist(p, ball);
        if (p.gk && d < 2.8 && spd > 20) { if (Math.random() < (p.team ? .74 : .66) * skill[p.team] - spd / 400) { ball.owner = p; p.think = .8; lastTouch = p; break; } else { ball.vx += (Math.random() - .5) * 12; ball.vx *= .9; ball.vy *= .9; ball.noPick = .4; ball.lastKick = p; break; } } // beaten keeper: fingertip, ball carries on
        if (p.stun > 0) continue;
        if (d < (p === ctrl ? 2.4 : 1.9) && spd < 42) { ball.owner = p; p.cool = .3; p.think = .2 + Math.random() * .3; lastTouch = p; break; }
      }
    }
  }
  let flashMsg = '', flashT = 0;
  function flash(m) { flashMsg = m; flashT = .8; }
  function goal(team) {
    score[team]++;
    const who = lastTouch && lastTouch.team === team ? lastTouch.name : (team === 0 ? 'Own goal' : '');
    if (team === 0) scorers.push(who && who !== 'Own goal' ? who : (A.scorers[0]?.[0] || A.players[3]));
    msg = `GOAL!  ${who ? who + ' · ' : ''}${team === 0 ? A.short : B.short}`; pause = 1.8; kickoff(1 - team);
  }
  function end() {
    over = true; cancelAnimationFrame(raf);
    const [mg, og] = score, res = mg > og ? 'You won!' : mg < og ? 'You lost.' : 'A draw.';
    ov.querySelector('.pad').innerHTML = `<div class="endbox"><b>Full time: ${esc(A.short)} ${mg}–${og} ${esc(B.short)}</b><br>${res}<br><button class="big" id="cont">Continue season</button></div>`;
    ov.querySelector('#cont').onclick = () => { close(); finishWeek({ hg: home ? mg : og, ag: home ? og : mg, scorers }); };
  }

  // drawing: 3D when three.js loaded, otherwise flat 2D
  const stage = ov.querySelector('#stage');
  let R3 = null;
  try { if (window.THREE && window.Match3D) R3 = Match3D.create(stage, { W, H, GOAL, colA, colB, gkA: '#3fd0ff', gkB: '#f5a623', players }); } catch (e) { R3 = null; }
  let cv, ctx;
  if (!R3) { cv = document.createElement('canvas'); stage.appendChild(cv); ctx = cv.getContext('2d'); }
  ov.querySelector('#hsA').textContent = A.short; ov.querySelector('#hsB').textContent = B.short;
  ov.querySelector('#hsA').style.borderColor = colA; ov.querySelector('#hsB').style.borderColor = colB;
  function fit() {
    const w = stage.clientWidth, h = stage.clientHeight;
    if (R3) return R3.resize(w, h);
    const scale = Math.max(2, Math.min(w / (W + 6), h / (H + 6))), dpr = devicePixelRatio || 1;
    cv.style.width = (W + 6) * scale + 'px'; cv.style.height = (H + 6) * scale + 'px';
    cv.width = (W + 6) * scale * dpr; cv.height = (H + 6) * scale * dpr;
    ctx.setTransform(dpr * scale, 0, 0, dpr * scale, 3 * dpr * scale, 3 * dpr * scale);
  }
  const ro = new ResizeObserver(fit); ro.observe(stage); fit();
  function draw2d() {
    for (let i = 0; i < 10; i++) { ctx.fillStyle = i % 2 ? '#2f8a3a' : '#2a7f35'; ctx.fillRect(-3, i * H / 10 - (i ? 0 : 3), W + 6, H / 10 + (i === 0 || i === 9 ? 3 : 0)); }
    ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = .35;
    ctx.strokeRect(0, 0, W, H); ctx.beginPath(); ctx.moveTo(0, H / 2); ctx.lineTo(W, H / 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(W / 2, H / 2, 8, 0, 7); ctx.stroke();
    for (const y of [0, H]) { const s = y ? -1 : 1; ctx.strokeRect(14, y, 32, 14 * s); ctx.strokeRect(GOAL[0], y, GOAL[1] - GOAL[0], 5 * s);
      ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.fillRect(GOAL[0], y, GOAL[1] - GOAL[0], -2.5 * s); }
    for (const p of players) {
      ctx.fillStyle = p.gk ? (p.team ? '#f5a623' : '#3fd0ff') : (p.team ? colB : colA);
      ctx.beginPath(); if (p.slide > 0) ctx.ellipse(p.x, p.y, 2.4, 1.2, Math.atan2(p.sdy, p.sdx), 0, 7); else ctx.arc(p.x, p.y, 1.5, 0, 7); ctx.fill();
      ctx.strokeStyle = p.team ? 'rgba(0,0,0,.6)' : '#fff'; ctx.lineWidth = .3; ctx.stroke();
      if (p === ctrl) { ctx.strokeStyle = '#ffe14d'; ctx.lineWidth = .45; ctx.beginPath(); ctx.arc(p.x, p.y, 2.6, 0, 7); ctx.stroke(); }
    }
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(ball.x, ball.y, .8, 0, 7); ctx.fill();
  }
  const fl = ov.querySelector('#fl'), hsEl = ov.querySelector('#hs'), htEl = ov.querySelector('#ht');
  let lastDraw = performance.now();
  function draw() {
    const now = performance.now(), dt = Math.min(.05, (now - lastDraw) / 1000); lastDraw = now;
    if (R3) R3.render({ ball, ctrl }, dt); else draw2d();
    if (flashT > 0) flashT -= dt;
    const banner = msg || (flashT > 0 ? flashMsg : '');
    if (fl.textContent !== banner) { fl.textContent = banner; fl.className = 'banner' + (banner ? ' on' : '') + (msg ? ' goal' : ''); }
    const has = ball.owner && ball.owner.team === 0, lab = has ? ['PASS', 'SHOOT'] : ['TACKLE', 'SLIDE'];
    if (bp.textContent !== lab[0]) { bp.textContent = lab[0]; bs.textContent = lab[1]; bp.classList.toggle('def', !has); bs.classList.toggle('def', !has); }
    hsEl.textContent = `${score[0]} – ${score[1]}`;
    htEl.textContent = Math.min(90, Math.floor(t / MATCH_SECONDS * 90)) + "'";
  }
  const bp = ov.querySelector('#bp'), bs = ov.querySelector('#bs');
  let raf, last = performance.now();
  function loop(now) { const dt = Math.min(.05, (now - last) / 1000); last = now; step(dt); if (!over) { draw(); raf = requestAnimationFrame(loop); } }
  raf = requestAnimationFrame(loop);

  // input: keyboard
  const keys = new Set();
  const updKeys = () => { input.x = (keys.has('ArrowRight') || keys.has('d') ? 1 : 0) - (keys.has('ArrowLeft') || keys.has('a') ? 1 : 0);
    input.y = (keys.has('ArrowDown') || keys.has('s') ? 1 : 0) - (keys.has('ArrowUp') || keys.has('w') ? 1 : 0); };
  const kd = e => { const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (k === ' ' || k === 'j') { input.pass = true; e.preventDefault(); }
    else if (k === 'k' || k === 'Enter') { input.shoot = true; e.preventDefault(); }
    else if (/^(Arrow|[wasd]$)/.test(k)) { keys.add(k); updKeys(); e.preventDefault(); } };
  const ku = e => { keys.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key); updKeys(); };
  addEventListener('keydown', kd); addEventListener('keyup', ku);
  // input: touch joystick + buttons
  const joy = ov.querySelector('#joy'), knob = joy.querySelector('.knob'); let jid = null;
  joy.onpointerdown = e => { jid = e.pointerId; joy.setPointerCapture(jid); jmove(e); };
  joy.onpointermove = e => { if (e.pointerId === jid) jmove(e); };
  joy.onpointerup = joy.onpointercancel = () => { jid = null; input.x = input.y = 0; knob.style.transform = ''; };
  function jmove(e) { const r = joy.getBoundingClientRect(), dx = e.clientX - r.left - r.width / 2, dy = e.clientY - r.top - r.height / 2, m = Math.hypot(dx, dy), R = r.width / 2;
    const k = Math.min(1, m / R); input.x = m ? dx / m * k : 0; input.y = m ? dy / m * k : 0; knob.style.transform = `translate(${input.x * R * .6}px,${input.y * R * .6}px)`; }
  ov.querySelector('#bp').onpointerdown = e => { e.preventDefault(); input.pass = true; };
  ov.querySelector('#bs').onpointerdown = e => { e.preventDefault(); input.shoot = true; };
  ov.querySelector('#hq').onclick = () => { over = true; cancelAnimationFrame(raf); close(); };
  function close() { ro.disconnect(); if (R3) R3.dispose(); removeEventListener('keydown', kd); removeEventListener('keyup', ku); ov.remove(); document.body.style.overflow = ''; }
}

fetch('data/sim-teams.json').then(r => r.json()).then(d => {
  TEAMS = d.teams; S = load();
  if (S && (S.table?.length !== TEAMS.length || S.me >= TEAMS.length)) S = null;
  render();
}).catch(() => { root.innerHTML = '<p class="muted">Could not load the clubs.</p>'; });
render();
})();
