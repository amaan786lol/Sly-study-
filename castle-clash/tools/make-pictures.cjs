// Takes the hero portraits and map pictures used in the menus, from the game itself.
// Run with a page server and Playwright: node tools/make-pictures.cjs http://localhost:PORT/ [path to three/build] [heroes|items|maps]
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const [url, three, only] = process.argv.slice(2), want = k => !only || only === k, out = path.join(__dirname, '../img/'), save = (n, d) => fs.writeFileSync(out + n, Buffer.from(d.split(',')[1], 'base64'));
fs.mkdirSync(out, { recursive: true });
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), g = await b.newPage({ viewport: { width: 640, height: 420 } });
  g.on('pageerror', e => console.log('page error', e.message));
  if (three) await g.route('https://cdn.jsdelivr.net/**', r => r.fulfill({ path: path.join(three, path.basename(new URL(r.request().url()).pathname)), contentType: 'text/javascript' }));
  await g.goto(url); await g.waitForFunction('window.__game');
  const pics = !want('heroes') && !want('items') ? {} : await g.evaluate(async ([heroes, items]) => {
    const T = await import('three'), { makeMan, pose } = await import(new URL('people.js', location.href)), r = new T.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true }); r.setSize(320, 280);
    const s = new T.Scene(), cam = new T.PerspectiveCamera(22, 320 / 280, 0.1, 50), sun = new T.DirectionalLight('#fff0cf', 3); sun.position.set(3, 4, 5); s.add(sun, new T.HemisphereLight('#eaf4ff', '#b59a78', 1.9));
    const sky = new T.Scene(), pm = new T.PMREMGenerator(r); sky.add(new T.Mesh(new T.SphereGeometry(50, 24, 12), new T.ShaderMaterial({ side: T.BackSide, vertexShader: 'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 p;void main(){vec3 c=p.y<0.?vec3(.5,.42,.3):mix(vec3(1.,.96,.85),vec3(.35,.6,.9),p.y);c+=vec3(5.)*smoothstep(.93,.98,dot(p,normalize(vec3(.5,.7,.6))));gl_FragColor=vec4(c,1.);}' }))); s.environment = pm.fromScene(sky, 0.02).texture; s.environmentIntensity = 0.55;
    const res = {}; if (heroes) for (const c in CastleSim.CLASSES) for (const t of ['red', 'blue']) { const m = makeMan(t, false, true, c, 2, 0); for (let i = 0; i < 9; i++) pose(m, 0, 0, false, false, 0.05, 0); m.blink = 9; m.u.uOpen.value = 2; m.root.rotation.y = 0.42; s.add(m.root); const y = c === 'wizard' || c === 'banker' ? 1.72 : c === 'guardian' ? 1.75 : 1.6, d = c === 'guardian' ? 4.5 : c === 'wizard' || c === 'banker' ? 4.5 : 3.6; cam.position.set(0, y + 0.1, d); cam.lookAt(0, y, 0); r.render(s, cam); res[`${c}-${t}`] = r.domElement.toDataURL('image/webp', 0.9); s.remove(m.root); }
    if (!items) return res;
    const L = CastleLooks, { makeCar } = await import(new URL('rally.js', location.href)); r.setSize(200, 176); cam.aspect = 200 / 176; cam.updateProjectionMatrix();
    const snap = (name, o, y, d) => { s.add(o); cam.position.set(0, y + 0.1, d); cam.lookAt(0, y, 0); r.render(s, cam); res[name] = r.domElement.toDataURL('image/webp', 0.88); s.remove(o); };
    const man = (o, name, y, d, turn = 0.42) => { const m = makeMan('blue', false, true, 'knight', 1, L.write(o)); for (let i = 0; i < 9; i++) pose(m, 0, 0, false, false, 0.05, 0); m.u.uOpen.value = 2; m.root.rotation.y = turn; snap(name, m.root, y, d); };
    L.STYLES.forEach((v, i) => man({ skin: 1, hair: 4, style: i }, 'hair-' + v, 1.78, 2.5));
    for (const k of ['hat', 'face', 'back']) L.ITEMS[k].forEach((g, i) => man({ hair: 4, [k]: i }, `item-${k}-${g.id}`, k === 'hat' ? 1.85 : k === 'face' ? 1.68 : 1.3, k === 'hat' ? 2.75 : k === 'face' ? 2.1 : 5.2, k === 'back' ? Math.PI - 0.5 : 0.42));
    L.ITEMS.car.forEach(g => { const c = makeCar(g.id, '#2f68c8', __game.makeCastle, 'blue'); c.rotation.y = 0.75; snap('item-car-' + g.id, c, g.id === 'tower' ? 2.8 : 1.7, g.id === 'tower' ? 17 : 14); });
    const c = document.createElement('canvas'); c.width = 200; c.height = 176; const x = c.getContext('2d'); // trails are drawn flat
    for (const { id } of L.ITEMS.trail) { x.clearRect(0, 0, 200, 176); if (id === 'none') { x.strokeStyle = '#77563c'; x.lineWidth = 11; x.lineCap = 'round'; x.beginPath(); x.arc(100, 88, 40, 0, 7); x.moveTo(72, 116); x.lineTo(128, 60); x.stroke(); }
      if (id === 'rainbow') ['#ff5a4d', '#ff9a2e', '#ffe04a', '#5fd66a', '#4aa8ff', '#a06bff'].forEach((v, i) => { x.strokeStyle = v; x.lineWidth = 13; x.beginPath(); x.arc(100, 140, 100 - i * 12, Math.PI, 0); x.stroke(); });
      else if (id !== 'none') for (let i = 0; i < 12; i++) { const a = 30 + (i * 53) % 145, b = 24 + (i * 37) % 130, q = 9 + (i * 7) % 15; x.beginPath(); if (id === 'stars') { for (let k = 0; k < 10; k++) { const t = k * Math.PI / 5, w = k % 2 ? q * 0.45 : q; x[k ? 'lineTo' : 'moveTo'](a + Math.sin(t) * w, b - Math.cos(t) * w); } x.closePath(); x.fillStyle = i % 2 ? '#ffc21f' : '#ff9f1c'; x.fill(); } else if (id === 'bubbles') { x.arc(a, b, q, 0, 7); x.fillStyle = '#7fd0f0aa'; x.strokeStyle = '#2f8fc0'; x.lineWidth = 3; x.fill(); x.stroke(); } else { x.moveTo(a, b - q * 1.7); x.quadraticCurveTo(a + q * 1.5, b + q * 0.3, a, b + q); x.quadraticCurveTo(a - q * 1.5, b + q * 0.3, a, b - q * 1.7); x.fillStyle = ['#ff7a1f', '#ffb02e', '#e8451f'][i % 3]; x.fill(); } }
      res['item-trail-' + id] = c.toDataURL('image/webp', 0.9); }
    return res; }, [want('heroes'), want('items')]);
  for (const n in pics) save(n + '.webp', pics[n]);
  if (want('maps')) for (const map of ['meadow', 'snow', 'desert', 'sky', 'river', 'temple', 'rally', 'cup']) {
    await g.evaluate(m => { localStorage.setItem('castle-clash-setup', JSON.stringify({ map: m, mode: m === 'rally' ? m : ['sky', 'river'].includes(m) ? 'towers' : 'collect' })); }, map); await g.reload(); await g.waitForFunction('window.__game'); if (map === 'cup') await g.evaluate(() => { localStorage.setItem('castle-clash-setup', JSON.stringify({ map: 'temple', mode: 'towers' })); }).then(() => g.reload()).then(() => g.waitForFunction('window.__game')); await g.click('#play');
    if (map === 'rally') await g.waitForFunction('__game.race.time > -0.4', null, { timeout: 30000 }); else     await g.evaluate(m => { const S = __game.sim; S.think = () => {}; const c = S.castles[m === 'snow' ? 1 : 0]; __game.cam = m === 'snow' ? [c.x + 34, 13, c.z + 27, c.x + 4, 4, c.z - 2] : m === 'desert' ? [c.x + 31, 13, c.z + 31, c.x + 3, 4, c.z] : m === 'sky' ? [34, 22, 44, -4, -3, 2] : m === 'river' ? [17, 11, 56, -2, 0, 24] : m === 'temple' ? [c.x + 32, 17, c.z + 26, c.x + 6, 2, c.z - 4] : m === 'cup' ? [11, 7, 15, 0, 5.2, 0] : [c.x + 27, 12, c.z + 25, c.x, 5, c.z]; }, map); await g.evaluate(() => { document.getElementById('hud').hidden = true; });
    await g.waitForTimeout(1500); const png = (await g.screenshot({ type: 'png' })).toString('base64');
    save(`map-${map}.webp`, await g.evaluate(async p => { const i = new Image(); i.src = 'data:image/png;base64,' + p; await i.decode(); const c = document.createElement('canvas'); c.width = 360; c.height = 236; c.getContext('2d').drawImage(i, 0, 0, 640, 420, 0, 0, 360, 236); return c.toDataURL('image/webp', 0.85); }, png));
  }
  await b.close();
})();
