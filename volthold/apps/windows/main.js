// Desktop window for Volthold. The game itself is the same web build, in ./game
const { app, BrowserWindow, protocol, session, Menu, net } = require('electron');
const { Live } = require('./live.js');
const path = require('path'), fs = require('fs/promises');
const ROOT = path.join(__dirname, 'game'), HOME = 'app://volthold/index.html';
/** Where new versions come from. Written into every installed app, so this address has to stay alive. */
const SOURCE = 'https://raw.githubusercontent.com/amaan786lol/Sly-study-/refs/heads/claude/jolly-ptolemy-8mioxc/volthold/';
/** The tester app is this same app under another name. */
const NAME = require('./package.json').productName;
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.jpg': 'image/jpeg', '.png': 'image/png' };

app.commandLine.appendSwitch('force_high_performance_gpu');
protocol.registerSchemesAsPrivileged([{ scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true } }]);
let win = null;
if (!app.requestSingleInstanceLock()) app.quit();
app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
app.on('window-all-closed', () => app.quit());

app.whenReady().then(() => {
  Menu.setApplicationMenu(null);
  const live = new Live(ROOT, path.join(app.getPath('userData'), 'live'), SOURCE, (u, o) => net.fetch(u, o));
  protocol.handle('app', async req => {
    const name = decodeURIComponent(new URL(req.url).pathname).slice(1), file = live.file(name); if (!file) return new Response('', { status: 404 });
    try { return new Response(await fs.readFile(file), { headers: { 'content-type': TYPES[path.extname(name)] || 'application/octet-stream', 'cache-control': 'no-store' } }); } catch { return new Response('', { status: 404 }); }
  });
  const allowed = new Set(['pointerLock', 'fullscreen', 'clipboard-sanitized-write']);
  session.defaultSession.setPermissionRequestHandler((_, name, done) => done(allowed.has(name)));
  // a hidden host has to keep the match running for everybody else
  win = new BrowserWindow({ width: 1280, height: 720, minWidth: 800, minHeight: 500, show: false, backgroundColor: '#e2ab87', title: NAME, webPreferences: { sandbox: true, contextIsolation: true, nodeIntegration: false, backgroundThrottling: false } });
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', (e, url) => { if (!url.startsWith('app://volthold/')) e.preventDefault(); });
  win.webContents.on('before-input-event', (e, key) => { if (key.type === 'keyDown' && key.key === 'F11') { win.setFullScreen(!win.isFullScreen()); e.preventDefault(); } });
  win.once('ready-to-show', () => { win.maximize(); win.show(); });
  if (NAME.endsWith('Tester')) win.webContents.setUserAgent(win.webContents.getUserAgent() + ' VoltholdTester');
  win.loadURL(HOME);
  // look for a new version now and every 10 minutes, and change to it only while the player is on the home screen
  let waiting = null;
  const look = async () => { if (!waiting) try { waiting = await live.fetch(); } catch (e) { console.log('No update: ' + e.message); } swap(); };
  const swap = async () => { if (!waiting || !win || win.isDestroyed()) return; try { if (await win.webContents.executeJavaScript('window.voltBusy ? voltBusy() : true')) return; const b = waiting; waiting = null; live.use(b); win.webContents.reloadIgnoringCache(); console.log('Now on build ' + b.number); } catch (e) { console.log('Update not used: ' + e.message); } };
  win.webContents.once('did-finish-load', look); setInterval(look, 600000); setInterval(swap, 5000);
});
