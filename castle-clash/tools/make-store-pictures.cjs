// Makes the app icon, the store banner and the store screenshots from the game itself.
// node tools/make-store-pictures.cjs http://localhost:PORT/ icon|shots   (PORT serves the built app files)
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const [url, what] = process.argv.slice(2), A = path.join(__dirname, '../android/'), save = (n, d) => fs.writeFileSync(A + n, Buffer.from(d.split(',')[1], 'base64'));
const args = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'];
async function icon(b) {
  const g = await b.newPage({ viewport: { width: 500, height: 400 } }); g.on('pageerror', e => console.log(e.message)); await g.goto(url); await g.waitForFunction('window.__game');
  const r = await g.evaluate(async () => {
    const T = await import('three'), { makeMan, pose } = await import(new URL('people.js', location.href)), name = document.querySelector('h1').textContent;
    const R = new T.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true }), pm = new T.PMREMGenerator(R), sky = new T.Scene();
    sky.add(new T.Mesh(new T.SphereGeometry(50, 24, 12), new T.ShaderMaterial({ side: T.BackSide, vertexShader: 'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 p;void main(){vec3 c=p.y<0.?vec3(.5,.42,.3):mix(vec3(1.,.96,.85),vec3(.35,.6,.9),p.y);c+=vec3(5.)*smoothstep(.93,.98,dot(p,normalize(vec3(.5,.7,.6))));gl_FragColor=vec4(c,1.);}' })));
    const env = pm.fromScene(sky, 0.02).texture;
    const shot = (w, h, people, y, d, fov) => { const s = new T.Scene(), c = new T.PerspectiveCamera(fov, w / h, 0.1, 60), l = new T.DirectionalLight('#fff0cf', 3); l.position.set(3, 4, 5); s.environment = env; s.environmentIntensity = 0.55; s.add(l, new T.HemisphereLight('#eaf4ff', '#b59a78', 1.9)); R.setSize(w, h);
      for (const [cls, t, x, z, turn, swing, look] of people) { const m = makeMan(t, false, true, cls, 3, look || 0); for (let i = 0; i < 9; i++) pose(m, 0, swing, false, false, 0.05, 0); m.blink = 9; m.u.uOpen.value = 2; m.root.position.set(x, 0, z); m.root.rotation.y = turn; s.add(m.root); }
      c.position.set(0, y + 0.12, d); c.lookAt(0, y, 0); R.render(s, c); const o = document.createElement('canvas'); o.width = w; o.height = h; o.getContext('2d').drawImage(R.domElement, 0, 0); return o; };
    const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
    const ground = (g, w, h, cx, cy) => { for (const [x0, x1, a, z] of [[0, 1, '#ef5148', '#a51c24'], [1, 2, '#3f86ee', '#1a3f9c']]) { const q = g.createRadialGradient(cx, cy, 0, cx, cy, Math.max(w, h) * 0.75); q.addColorStop(0, a); q.addColorStop(1, z); g.fillStyle = q; g.beginPath(); const s = h * 0.12; if (x0) { g.moveTo(w / 2 + s, 0); g.lineTo(w, 0); g.lineTo(w, h); g.lineTo(w / 2 - s, h); } else { g.moveTo(0, 0); g.lineTo(w / 2 + s, 0); g.lineTo(w / 2 - s, h); g.lineTo(0, h); } g.fill(); }
      g.strokeStyle = '#f7c23c'; g.lineWidth = h * 0.022; g.beginPath(); g.moveTo(w / 2 + h * 0.13, -9); g.lineTo(w / 2 - h * 0.13, h + 9); g.stroke(); };
    // adaptive icon: 108 units wide, the middle 66 always shows
    const [back, bg] = cv(432, 432); ground(bg, 432, 432, 216, 200);
    const [front, fg] = cv(432, 432), man = shot(864, 864, [['guardian', 'red', 0, 0, 0.22, 0]], 1.82, 4.5, 24);
    { // a cream castle standing behind the hero
      const p = new Path2D('M2,22V9h3.2v2.2h2V9h2V6.5L12,1.5l2.8,5V9h2v2.2h2V9H22v13z'); bg.save(); bg.translate(216, 226); bg.scale(13, 13); bg.translate(-12, -12); bg.lineJoin = 'round'; bg.shadowColor = '#2a1a1288'; bg.shadowBlur = 16; bg.shadowOffsetY = 6; bg.strokeStyle = '#2a1a12'; bg.lineWidth = 1.1; bg.stroke(p); bg.shadowColor = 'transparent'; const q = bg.createLinearGradient(0, 1, 0, 22); q.addColorStop(0, '#fff3cf'); q.addColorStop(1, '#f2b733'); bg.fillStyle = q; bg.fill(p); bg.restore(); }
    fg.shadowColor = '#2a1a12aa'; fg.shadowBlur = 14; fg.shadowOffsetY = 6; fg.drawImage(man, 0, 0, 432, 432);
    const [ic, ig] = cv(512, 512); const k = 512 / 288; ig.drawImage(back, -72 * k, -72 * k, 432 * k, 432 * k); ig.shadowColor = '#2a1a12aa'; ig.shadowBlur = 20; ig.shadowOffsetY = 8; ig.drawImage(man, -72 * k, -72 * k, 432 * k, 432 * k);
    const [ban, g] = cv(1024, 500); ground(g, 1024, 500, 512, 200);
    const all = shot(2048, 1000, [['wizard', 'red', -3.05, -0.5, 0.5, 0], ['guardian', 'red', -2.05, 0, 0.45, 0], ['attacker', 'red', -0.98, 0.35, 0.3, 0], ['archer', 'blue', 0.98, 0.35, -0.3, 0, 1], ['guardian', 'blue', 2.05, 0, -0.45, 0, 2], ['medic', 'blue', 3.05, -0.5, -0.5, 0, 3]], 1.78, 8.6, 24);
    g.shadowColor = '#2a1a1299'; g.shadowBlur = 12; g.shadowOffsetY = 5; g.drawImage(all, 0, 0, 1024, 500); g.shadowColor = 'transparent';
    await document.fonts.load('800 120px "Grenze Gotisch"'); g.font = '800 116px "Grenze Gotisch"'; g.textAlign = 'center'; g.lineJoin = 'round'; g.strokeStyle = '#2a1a12'; g.lineWidth = 24; g.fillStyle = '#fff8e8'; g.strokeText(name, 512, 128); g.fillText(name, 512, 128);
    return { 'app/src/main/res/mipmap-xxxhdpi/ic_back.webp': back.toDataURL('image/webp', 0.95), 'app/src/main/res/mipmap-xxxhdpi/ic_front.webp': front.toDataURL('image/webp', 0.95), 'store/icon-512.png': ic.toDataURL('image/png'), 'store/banner-1024x500.png': ban.toDataURL('image/png') };
  });
  for (const n in r) save(n, r[n]);
}
const phone = { viewport: { width: 432, height: 768 }, deviceScaleFactor: 2.5, hasTouch: true, isMobile: true, bypassCSP: true };
const setup = (cls, map, mode, team = 'red') => `localStorage.setItem('castle-clash-wallet', JSON.stringify({coins:85,levels:{knight:3,archer:2,wizard:3,guardian:1,medic:1}}));localStorage.setItem('castle-clash-setup', JSON.stringify({map:'${map}',mode:'${mode}',team:'${team}'}));`;
const scenes = [
  ['1-heroes', 'knight', 'meadow', 'collect', async (g, end) => { await g.tap('#tHero'); await g.tap('#k-wizard'); await g.waitForTimeout(900); await end(); }],
  ['2-magic', 'wizard', 'meadow', 'battle', async (g, end) => { await fight(g, 7, true); await end(); }],
  ['3-castle', 'knight', 'desert', 'collect', async (g, end) => { await g.evaluate(() => { const S = __game.sim; S.think = () => {}; const c = S.castles.find(c => c.team === 'blue'), p = S.player; p.x = c.x - 10.5; p.z = c.z + 6; p.hp = 82; c.progress = 0.6; __game.look(1.9, 0.3); }); await g.waitForTimeout(1500); await end(); }],
  ['4-snow', 'archer', 'snow', 'battle', async (g, end) => { await fight(g, 6, false); await end(); }],
  ['5-home', 'guardian', 'desert', 'king', async (g, end) => { await end(); }],
  ['6-towers', 'knight', 'sky', 'towers', async (g, end) => { await g.evaluate(() => { const S = __game.sim, c = S.castles.find(c => !c.holder), p = S.player; S.think = () => {}; S.fighters.forEach((f, i) => { f.in = { x: 0, z: 0 }; if (f.bot && f.team !== 'red') f.dead = 999; else if (f.bot) { f.x = c.x + 4.5 - i * 2.5; f.z = c.z + 4.5; f.yaw = 3; } }); p.x = c.x - 3.5; p.z = c.z - 6; c.progress = 0.55; __game.look(0.35, 0.16); }); await g.waitForTimeout(1500); await end(); }],
  ['7-rally', 'knight', 'sky', 'rally', async (g, end) => { await g.evaluate(() => { while (__game.race.time < 0.5) __game.race.step(1 / 60); }); await g.waitForTimeout(400); await end(); }],
  ['8-design', 'knight', 'meadow', 'collect', async (g, end) => { await g.evaluate(() => Wallet.wear({ look: '4.4.8.2.5.0.0.0.0' })); await g.tap('#tDesign'); await g.waitForTimeout(1500); await end(); }],
];
async function fight(g, d, magic) {
  await g.evaluate(d => { const S = __game.sim, p = S.player; S.think = () => {}; S.fighters.forEach(f => { f.in = { x: 0, z: 0, attack: false, jump: false }; f.shield = 0; if (f.bot && f.id < 6) f.dead = 999; }); p.x = 0; p.z = 0; p.yaw = 0.6;
    [5, 6, 7].forEach((i, n) => { const f = S.fighters[i]; f.x = Math.sin(0.6) * d + n * 1.5 - 1.6; f.z = Math.cos(0.6) * d - n * 1.1; f.yaw = 3.7; f.dead = 0; f.hurt = 0; f.cls = ['guardian', 'knight', 'archer'][n]; }); __game.look(0.95, 0.24); }, d);
  await g.waitForTimeout(1200); // fast-forward the rules to the moment of the shot
  await g.evaluate(magic => { const S = __game.sim, p = S.player; for (let i = 0; i < 600; i++) { p.in.attack = true; S.step(1 / 60); if (magic ? S.fighters[6].hp < 100 : S.shots.length && S.shots[0].t !== undefined && i > 14) break; } }, magic);
}
async function shots(b, list) {
  await Promise.all(list.map(async ([n, cls, map, mode, go]) => { const c = await b.newContext(phone), g = await c.newPage(); g.on('pageerror', e => console.log(n, e.message)); await g.goto(url); await g.evaluate(setup(cls, map, mode)); await g.reload(); await g.waitForFunction('window.__game');
    if (cls !== 'knight') { await g.tap('#tHero'); await g.tap('#k-' + cls); await g.tap('#use'); } if (n[0] > 1 && n[0] < 8 && n[0] !== '5') { await g.evaluate(() => document.querySelector('#play').click()); } await g.waitForTimeout(700); await go(g, () => g.screenshot({ path: `${A}store/screenshot-${n}.png` })); await c.close(); }));
}
(async () => { const b = await chromium.launch({ args }); if (what === 'icon') await icon(b); else await shots(b, scenes.filter(s => !process.argv[4] || process.argv[4].includes(s[0][0]))); await b.close(); })();
