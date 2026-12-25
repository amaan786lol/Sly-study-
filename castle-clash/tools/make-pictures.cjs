// Takes the hero portraits and map pictures used in the menus, from the game itself.
// Run with a page server and Playwright: node tools/make-pictures.cjs http://localhost:PORT/ [path to three/build]
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const [url, three] = process.argv.slice(2), out = path.join(__dirname, '../img/'), save = (n, d) => fs.writeFileSync(out + n, Buffer.from(d.split(',')[1], 'base64'));
fs.mkdirSync(out, { recursive: true });
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), g = await b.newPage({ viewport: { width: 640, height: 420 } });
  g.on('pageerror', e => console.log('page error', e.message));
  if (three) await g.route('https://cdn.jsdelivr.net/**', r => r.fulfill({ path: path.join(three, path.basename(new URL(r.request().url()).pathname)), contentType: 'text/javascript' }));
  await g.goto(url); await g.waitForFunction('window.__game');
  const heroes = await g.evaluate(async () => {
    const T = await import('three'), { makeMan, pose } = await import(new URL('people.js', location.href)), r = new T.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true }); r.setSize(320, 280);
    const s = new T.Scene(), cam = new T.PerspectiveCamera(22, 320 / 280, 0.1, 50), sun = new T.DirectionalLight('#fff0cf', 3); sun.position.set(3, 4, 5); s.add(sun, new T.HemisphereLight('#eaf4ff', '#b59a78', 1.9));
    const sky = new T.Scene(), pm = new T.PMREMGenerator(r); sky.add(new T.Mesh(new T.SphereGeometry(50, 24, 12), new T.ShaderMaterial({ side: T.BackSide, vertexShader: 'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 p;void main(){vec3 c=p.y<0.?vec3(.5,.42,.3):mix(vec3(1.,.96,.85),vec3(.35,.6,.9),p.y);c+=vec3(5.)*smoothstep(.93,.98,dot(p,normalize(vec3(.5,.7,.6))));gl_FragColor=vec4(c,1.);}' }))); s.environment = pm.fromScene(sky, 0.02).texture; s.environmentIntensity = 0.55;
    const res = {}; for (const c in CastleSim.CLASSES) for (const t of ['red', 'blue']) { const m = makeMan(t, false, true, c, 2, 0); for (let i = 0; i < 9; i++) pose(m, 0, 0, false, false, 0.05, 0); m.blink = 9; m.u.uOpen.value = 2; m.root.rotation.y = 0.42; s.add(m.root); const y = c === 'wizard' || c === 'banker' ? 1.72 : c === 'guardian' ? 1.75 : 1.6, d = c === 'guardian' ? 4.5 : c === 'wizard' || c === 'banker' ? 4.5 : 3.6; cam.position.set(0, y + 0.1, d); cam.lookAt(0, y, 0); r.render(s, cam); res[`${c}-${t}`] = r.domElement.toDataURL('image/webp', 0.9); s.remove(m.root); }
    return res; });
  for (const n in heroes) save(n + '.webp', heroes[n]);
  for (const map of ['meadow', 'snow', 'desert']) {
    await g.evaluate(m => { localStorage.setItem('castle-clash-setup', JSON.stringify({ map: m })); }, map); await g.reload(); await g.waitForFunction('window.__game'); await g.click('#play');
    await g.evaluate(m => { const S = __game.sim; S.think = () => {}; const c = S.castles[m === 'snow' ? 1 : 0]; __game.cam = m === 'snow' ? [c.x + 34, 13, c.z + 27, c.x + 4, 4, c.z - 2] : m === 'desert' ? [c.x + 31, 13, c.z + 31, c.x + 3, 4, c.z] : [c.x + 27, 12, c.z + 25, c.x, 5, c.z]; document.getElementById('hud').hidden = true; }, map);
    await g.waitForTimeout(1500); const png = (await g.screenshot({ type: 'png' })).toString('base64');
    save(`map-${map}.webp`, await g.evaluate(async p => { const i = new Image(); i.src = 'data:image/png;base64,' + p; await i.decode(); const c = document.createElement('canvas'); c.width = 360; c.height = 236; c.getContext('2d').drawImage(i, 0, 0, 640, 420, 0, 0, 360, 236); return c.toDataURL('image/webp', 0.85); }, png));
  }
  await b.close();
})();
