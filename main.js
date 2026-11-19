// Audio Player — Electron main process (Windows + macOS)
const { app, BrowserWindow, ipcMain, dialog, shell, session, globalShortcut, screen, Menu } = require('electron');
const path = require('path');
const fs = require('fs');
const fsp = fs.promises;
const { pathToFileURL } = require('url');

const AUDIO_EXT = new Set(['.mp3', '.m4a', '.m4b', '.aac', '.wav', '.flac', '.ogg', '.oga', '.opus', '.weba', '.webm']);

const userDir = app.getPath('userData');
const configFile = path.join(userDir, 'config.json');
const playlistDir = path.join(userDir, 'playlists');

let win = null;
let config = {};
let saveTimer = null;

// ---------- config persistence ----------
function loadConfig() {
  try { config = JSON.parse(fs.readFileSync(configFile, 'utf8')); } catch { config = {}; }
}
function writeConfigNow() {
  clearTimeout(saveTimer); saveTimer = null;
  try {
    fs.mkdirSync(userDir, { recursive: true });
    fs.writeFileSync(configFile + '.tmp', JSON.stringify(config, null, 2));
    fs.renameSync(configFile + '.tmp', configFile);
  } catch (e) { console.error('config save failed', e); }
}
function saveConfigSoon() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(writeConfigNow, 400);
}

// ---------- tracks ----------
function makeTrack(p, root) {
  const ext = path.extname(p);
  const r = root || path.dirname(p);
  const rel = path.relative(r, path.dirname(p));
  return {
    path: p,
    url: pathToFileURL(p).href,
    name: path.basename(p, ext),
    ext: ext.slice(1).toUpperCase(),
    root: r,
    rootName: path.basename(r) || r,
    rel: rel === '.' ? '' : rel,
  };
}
const isAudio = (p) => AUDIO_EXT.has(path.extname(p).toLowerCase());

async function scanFolder(root) {
  const out = [];
  async function walk(dir, depth) {
    if (depth > 25) return;
    let entries;
    try { entries = await fsp.readdir(dir, { withFileTypes: true }); } catch { return; }
    for (const e of entries) {
      if (e.name.startsWith('.') || e.name.startsWith('$')) continue;
      const full = path.join(dir, e.name);
      if (e.isDirectory()) await walk(full, depth + 1);
      else if (e.isFile() && isAudio(e.name)) out.push(makeTrack(full, root));
    }
  }
  await walk(root, 0);
  const coll = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });
  out.sort((a, b) => coll.compare(a.rel, b.rel) || coll.compare(a.name, b.name));
  return out;
}

// ---------- window ----------
function createWindow() {
  const b = config.bounds || {};
  let bounds = { width: b.width || 1200, height: b.height || 760, x: b.x, y: b.y };
  // make sure a saved position is still on a connected screen
  if (bounds.x !== undefined) {
    const visible = screen.getAllDisplays().some(d => {
      const a = d.workArea;
      return bounds.x < a.x + a.width - 50 && bounds.x + bounds.width > a.x + 50 &&
             bounds.y < a.y + a.height - 50 && bounds.y + bounds.height > a.y;
    });
    if (!visible) { delete bounds.x; delete bounds.y; }
  }

  win = new BrowserWindow({
    ...bounds,
    minWidth: 340,
    minHeight: 260,
    resizable: true,
    maximizable: true,
    fullscreenable: true,
    title: 'Audio Player',
    icon: path.join(__dirname, 'renderer', 'icon.png'),
    backgroundColor: '#0f1117',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      backgroundThrottling: false,
    },
  });
  if (b.maximized) win.maximize();

  win.loadFile(path.join(__dirname, 'renderer', 'index.html'));
  // Settings opens as its own movable window (stays above the player, can go anywhere on screen)
  win.webContents.setWindowOpenHandler(({ frameName }) => {
    if (frameName !== 'apSettings') return { action: 'deny' };
    return {
      action: 'allow',
      overrideBrowserWindowOptions: {
        parent: win, title: 'Settings — Audio Player', minWidth: 360, minHeight: 300,
        autoHideMenuBar: true, backgroundColor: '#171a23', icon: path.join(__dirname, 'renderer', 'icon.png'),
        minimizable: false, fullscreenable: false,
        webPreferences: { contextIsolation: true, sandbox: true, nodeIntegration: false },
      },
    };
  });
  win.webContents.on('did-create-window', (child) => {
    child.setMenu(null);
    child.webContents.setZoomFactor(win.webContents.getZoomFactor());
  });
  win.webContents.on('did-finish-load', () => {
    if (pendingOpen.length) { const f = pendingOpen; pendingOpen = []; setTimeout(() => openFiles(f), 800); }
  });

  const rememberBounds = () => {
    if (!win || win.isDestroyed()) return;
    config.bounds = { ...(win.isMaximized() || win.isFullScreen() ? config.bounds : win.getBounds()), maximized: win.isMaximized() };
    saveConfigSoon();
  };
  win.on('resize', rememberBounds);
  win.on('move', rememberBounds);
  win.on('maximize', rememberBounds);
  win.on('unmaximize', rememberBounds);
  win.on('closed', () => { win = null; });
}

// ---------- global shortcuts (work while the app is in the background) ----------
const GLOBAL_KEYS = {
  'CommandOrControl+Alt+Space': 'toggle',
  'CommandOrControl+Alt+Right': 'next',
  'CommandOrControl+Alt+Left': 'prev',
  'CommandOrControl+Alt+Up': 'volUp',
  'CommandOrControl+Alt+Down': 'volDown',
};
function applyGlobalShortcuts(enabled) {
  globalShortcut.unregisterAll();
  if (!enabled) return;
  for (const [acc, cmd] of Object.entries(GLOBAL_KEYS)) {
    try { globalShortcut.register(acc, () => win && win.webContents.send('command', cmd)); } catch {}
  }
}

// ---------- IPC ----------
ipcMain.handle('config:get', () => config);
ipcMain.on('config:set', (_e, partial) => { Object.assign(config, partial); saveConfigSoon(); });

ipcMain.handle('folders:pick', async () => {
  const r = await dialog.showOpenDialog(win, { title: 'Add music folders', properties: ['openDirectory', 'multiSelections'] });
  return r.canceled ? [] : r.filePaths;
});
ipcMain.handle('library:scan', async (_e, root) => {
  try { if (!(await fsp.stat(root)).isDirectory()) return null; } catch { return null; }   // drive / folder not available
  return scanFolder(root);
});

ipcMain.handle('tracks:fromPaths', async (_e, paths) => {
  const out = [];
  for (const p of paths || []) {
    try { if ((await fsp.stat(p)).isFile() && isAudio(p)) out.push(makeTrack(p)); } catch {}
  }
  return out;
});

// dropped items: folders become library folders, files go to the queue
ipcMain.handle('paths:classify', async (_e, paths) => {
  const folders = [], tracks = [];
  for (const p of paths || []) {
    try {
      const st = await fsp.stat(p);
      if (st.isDirectory()) folders.push(p);
      else if (st.isFile() && isAudio(p)) tracks.push(makeTrack(p));
    } catch {}
  }
  return { folders, tracks };
});

ipcMain.handle('shell:reveal', (_e, p) => shell.showItemInFolder(p));
ipcMain.handle('display:info', () => {
  const d = win ? screen.getDisplayMatching(win.getBounds()) : screen.getPrimaryDisplay();
  return { width: d.workAreaSize.width, height: d.workAreaSize.height, scale: d.scaleFactor };
});
ipcMain.handle('shell:openFolder', (_e, p) => shell.openPath(p));

// start with Windows / open at login (same registry name the installer uses)
const LOGIN_OPTS = process.platform === 'win32' ? { name: 'Audio Player' } : {};
ipcMain.handle('login:get', () => app.getLoginItemSettings(LOGIN_OPTS).openAtLogin);
ipcMain.handle('login:set', (_e, on) => { app.setLoginItemSettings({ ...LOGIN_OPTS, openAtLogin: !!on }); return true; });

// watch library folders so new / removed songs show up without a manual rescan
const watchers = new Map();
const watchTimers = new Map();
ipcMain.handle('library:watch', (_e, roots) => {
  roots = Array.isArray(roots) ? roots : [];
  for (const [r, w] of watchers) if (!roots.includes(r)) { try { w.close(); } catch {} watchers.delete(r); }
  for (const r of roots) {
    if (watchers.has(r)) continue;
    try {
      const w = fs.watch(r, { recursive: true }, (_type, file) => {
        const f = file ? String(file) : '';
        if (f && path.extname(f) && !isAudio(f)) return;   // ignore non-audio files (folders have no extension)
        clearTimeout(watchTimers.get(r));
        watchTimers.set(r, setTimeout(() => {
          watchTimers.delete(r);
          if (win && !win.isDestroyed()) win.webContents.send('library:changed', r);
        }, 2000));
      });
      w.on('error', () => { try { w.close(); } catch {} watchers.delete(r); });
      watchers.set(r, w);
    } catch { /* folder missing or not watchable (e.g. some network drives) */ }
  }
  return true;
});
ipcMain.handle('shortcuts:set', (_e, enabled) => { applyGlobalShortcuts(enabled); return true; });

// playlists (stored as JSON in the app's data folder)
const safeName = (n) => String(n).replace(/[\\/:*?"<>|]/g, '_').trim().slice(0, 100) || 'Playlist';
ipcMain.handle('playlists:list', async () => {
  await fsp.mkdir(playlistDir, { recursive: true });
  const files = (await fsp.readdir(playlistDir)).filter(f => f.endsWith('.json'));
  const list = [];
  for (const f of files) {
    try {
      const d = JSON.parse(await fsp.readFile(path.join(playlistDir, f), 'utf8'));
      list.push({ name: d.name || f.slice(0, -5), count: (d.paths || []).length, saved: d.saved || 0 });
    } catch {}
  }
  return list.sort((a, b) => b.saved - a.saved);
});
ipcMain.handle('playlists:save', async (_e, name, paths) => {
  await fsp.mkdir(playlistDir, { recursive: true });
  await fsp.writeFile(path.join(playlistDir, safeName(name) + '.json'), JSON.stringify({ name, saved: Date.now(), paths }, null, 2));
  return true;
});
ipcMain.handle('playlists:load', async (_e, name) => {
  const d = JSON.parse(await fsp.readFile(path.join(playlistDir, safeName(name) + '.json'), 'utf8'));
  const out = [];
  for (const p of d.paths || []) { try { await fsp.access(p); out.push(makeTrack(p)); } catch {} }
  return { tracks: out, missing: (d.paths || []).length - out.length };
});
ipcMain.handle('playlists:delete', async (_e, name) => {
  await fsp.unlink(path.join(playlistDir, safeName(name) + '.json')).catch(() => {});
  return true;
});

// M3U import / export
ipcMain.handle('m3u:export', async (_e, paths, suggested) => {
  const r = await dialog.showSaveDialog(win, {
    title: 'Export playlist', defaultPath: safeName(suggested || 'Playlist') + '.m3u8',
    filters: [{ name: 'M3U Playlist', extensions: ['m3u8', 'm3u'] }],
  });
  if (r.canceled || !r.filePath) return false;
  await fsp.writeFile(r.filePath, '#EXTM3U\n' + paths.join('\n') + '\n', 'utf8');
  return true;
});
ipcMain.handle('m3u:import', async () => {
  const r = await dialog.showOpenDialog(win, {
    title: 'Import playlist', properties: ['openFile'],
    filters: [{ name: 'M3U Playlist', extensions: ['m3u8', 'm3u'] }],
  });
  if (r.canceled || !r.filePaths[0]) return null;
  const file = r.filePaths[0];
  const base = path.dirname(file);
  const lines = (await fsp.readFile(file, 'utf8')).split(/\r?\n/).map(l => l.trim()).filter(l => l && !l.startsWith('#'));
  const out = [];
  for (let l of lines) {
    if (l.startsWith('file://')) { try { l = require('url').fileURLToPath(l); } catch { continue; } }
    const p = path.isAbsolute(l) ? l : path.resolve(base, l);
    try { await fsp.access(p); if (isAudio(p)) out.push(makeTrack(p)); } catch {}
  }
  return { name: path.basename(file, path.extname(file)), tracks: out, missing: lines.length - out.length };
});

// ---------- only one copy of the app; extra launches hand their files to it ----------
let pendingOpen = [];
const audioArgs = (argv) => argv.filter(a => a && !a.startsWith('-') && isAudio(a) && fs.existsSync(a));
function openFiles(paths) {
  const files = audioArgs(paths);
  if (!files.length) return;
  if (win && !win.isDestroyed() && !win.webContents.isLoading()) win.webContents.send('open-files', files.map(p => makeTrack(p)));
  else pendingOpen.push(...files);
}
if (!app.requestSingleInstanceLock()) {
  app.quit();
  return;
}
app.on('second-instance', (_e, argv) => {
  if (win) { if (win.isMinimized()) win.restore(); win.show(); win.focus(); }
  openFiles(argv.slice(1));
});
app.on('open-file', (e, p) => { e.preventDefault(); openFiles([p]); });   // macOS
pendingOpen = audioArgs(process.argv.slice(1));

// ---------- app lifecycle ----------
app.whenReady().then(() => {
  loadConfig();
  // no menu bar on Windows/Linux (keeps Ctrl +/- free for the app's own interface size)
  if (process.platform !== 'darwin') Menu.setApplicationMenu(null);

  // allow the page to see audio output device names and switch sound cards
  session.defaultSession.setPermissionCheckHandler(() => true);
  session.defaultSession.setPermissionRequestHandler((_wc, _permission, cb) => cb(true));

  createWindow();
  applyGlobalShortcuts(config.globalShortcuts !== false);

  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
});

app.on('before-quit', writeConfigNow);
app.on('will-quit', () => globalShortcut.unregisterAll());
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
