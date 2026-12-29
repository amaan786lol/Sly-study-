// Desktop window for Volthold. The game itself is the same web build, in ./game
const { app, BrowserWindow, protocol, session, Menu } = require('electron');
const path = require('path'), fs = require('fs/promises');
const ROOT = path.join(__dirname, 'game'), HOME = 'app://volthold/index.html';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.jpg': 'image/jpeg', '.png': 'image/png' };

app.commandLine.appendSwitch('force_high_performance_gpu');
protocol.registerSchemesAsPrivileged([{ scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true } }]);
let win = null;
if (!app.requestSingleInstanceLock()) app.quit();
app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
app.on('window-all-closed', () => app.quit());

app.whenReady().then(() => {
  Menu.setApplicationMenu(null);
  protocol.handle('app', async req => {
    const file = path.normalize(path.join(ROOT, decodeURIComponent(new URL(req.url).pathname)));
    if (!file.startsWith(ROOT + path.sep)) return new Response('', { status: 403 });
    try { return new Response(await fs.readFile(file), { headers: { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' } }); } catch { return new Response('', { status: 404 }); }
  });
  const allowed = new Set(['pointerLock', 'fullscreen', 'clipboard-sanitized-write']);
  session.defaultSession.setPermissionRequestHandler((_, name, done) => done(allowed.has(name)));
  // a hidden host has to keep the match running for everybody else
  win = new BrowserWindow({ width: 1280, height: 720, minWidth: 800, minHeight: 500, show: false, backgroundColor: '#e2ab87', title: 'Volthold', webPreferences: { sandbox: true, contextIsolation: true, nodeIntegration: false, backgroundThrottling: false } });
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', (e, url) => { if (!url.startsWith('app://volthold/')) e.preventDefault(); });
  win.webContents.on('before-input-event', (e, key) => { if (key.type === 'keyDown' && key.key === 'F11') { win.setFullScreen(!win.isFullScreen()); e.preventDefault(); } });
  win.once('ready-to-show', () => { win.maximize(); win.show(); });
  win.loadURL(HOME);
});
