// BK Audio Player — Electron main process (Windows + macOS)
const { app, BrowserWindow, ipcMain, dialog, shell, session, globalShortcut, screen, Menu, clipboard, powerSaveBlocker, systemPreferences, nativeImage, powerMonitor } = require('electron');
const path = require('path');
const os = require('os');
const fs = require('fs');
const fsp = fs.promises;
const { pathToFileURL } = require('url');
const { isUtf8 } = require('buffer');

const media = require('./media');        // video files: their sound, through the bundled ffmpeg
const youtube = require('./youtube');    // YouTube links: sound only
const { isMedia } = media;
media.registerScheme();                  // apmedia:// (must be set up before the app is ready)

// The app was renamed "Audio Player" → "BK Audio Player". Keep using the original settings folder
// so the library, queue, favourites, playlists and settings carry over.
app.setPath('userData', path.join(app.getPath('appData'), 'Audio Player'));
const userDir = app.getPath('userData');
const configFile = path.join(userDir, 'config.json');
const playlistDir = path.join(userDir, 'playlists');

let win = null;
let config = {};
let saveTimer = null;
let restoring = false;     // a backup is being put back (Settings › Backup): nothing may change the restored settings
// the page can take what the scheduler sends only while it is loaded: a scheduled time that comes while it is not
// (it crashed and is starting again, or on a Mac its window was closed) waits for it — up to 3 minutes, then it is
// written down as not played
let pageUp = false, pageCrashes = [];
const heldEvents = [];
function toPage(ev) {
  if (win && !win.isDestroyed() && pageUp) { win.webContents.send('sched:event', ev); return; }
  if (ev && ev.kind === 'fire') {
    heldEvents.push({ ev, at: Date.now() }); if (heldEvents.length > 20) heldEvents.shift();
    if (!win && app.isReady()) createWindow();     // (the window was closed: it opens again to play what is due)
  }
}
function flushHeld() {
  for (const h of heldEvents.splice(0)) {
    if (Date.now() - h.at < 180000 && win && !win.isDestroyed()) { win.webContents.send('sched:event', h.ev); continue; }
    try { schedLog && schedLog.write([`     ✕ “${(h.ev.item && h.ev.item.name) || 'Schedule'}” at ${h.ev.label || ''} — the player’s window was not ready, so nothing played`]); } catch {}
  }
}

// ---------- config persistence ----------
// Saved so that a power cut can't leave a half-written file: written to a .tmp file, flushed to the disk, then put in
// place — and the last good file is kept as config.json.bak (renewed every 10 minutes). A file that can't be read at
// start-up is never saved over: it is set aside (config.damaged-….json) and the .bak copy is used instead.
let configNote = null, bakAt = 0, lastConfigWrite = 0;
function loadConfig() {
  const read = (f) => { const o = JSON.parse(fs.readFileSync(f, 'utf8')); if (!o || typeof o !== 'object' || Array.isArray(o)) throw new Error('not settings'); return o; };
  const bak = configFile + '.bak';
  if (!fs.existsSync(configFile)) {                 // the first start — or the file is gone: the last good copy, if there is one
    try { config = read(bak); configNote = { how: 'missing', from: fs.statSync(bak).mtimeMs, aside: '' }; } catch { config = {}; }
    return;
  }
  try { config = read(configFile); return; } catch {}
  let aside = '';
  try { aside = path.join(userDir, `config.damaged-${new Date().toISOString().replace(/[:.]/g, '-')}.json`); fs.renameSync(configFile, aside); } catch { aside = ''; }
  try { config = read(bak); configNote = { how: 'bak', from: fs.statSync(bak).mtimeMs, aside }; }
  catch { config = {}; configNote = { how: 'lost', aside }; }
}
// said once, when the window is there
function tellConfigNote() {
  const n = configNote; if (!n || !win || win.isDestroyed()) return;
  configNote = null;
  const when = n.from ? new Date(n.from).toLocaleString() : '';
  const kept = n.aside ? `\n\nThe damaged file was kept as:\n${n.aside}` : '';
  const message = n.how === 'lost' ? 'The settings file was damaged, and there was no good copy of it.'
    : n.how === 'missing' ? 'The settings file was missing. The last good copy is in use.'
    : 'The settings file was damaged (often after a power cut). The last good copy is in use.';
  const detail = n.how === 'lost'
    ? `The player started with empty settings. If you have a backup file, Settings › Backup › Restore brings everything back.${kept}`
    : `The copy was saved on ${when}. Changes made after that time are lost — please check your schedules.${kept}`;
  dialog.showMessageBox(win, { type: 'warning', title: 'BK Audio Player', message, detail, buttons: ['OK'] }).catch(() => {});
}
function writeConfigNow() {
  clearTimeout(saveTimer); saveTimer = null;
  try {
    fs.mkdirSync(userDir, { recursive: true });
    const tmp = configFile + '.tmp';
    const fd = fs.openSync(tmp, 'w');
    try { fs.writeFileSync(fd, JSON.stringify(config)); fs.fsyncSync(fd); } finally { fs.closeSync(fd); }   // (really on the disk before it replaces the old file)
    lastConfigWrite = Date.now();
    // the file in place now is a good one (read at start-up, or flushed when it was written): it becomes the .bak
    if (Date.now() - bakAt > 600000) { bakAt = Date.now(); try { if (fs.existsSync(configFile)) fs.copyFileSync(configFile, configFile + '.bak'); } catch {} }
    fs.renameSync(tmp, configFile);
  } catch (e) { console.error('config save failed', e); }
}
// a file (a playlist) written the same way: a power cut leaves the old file or the new one, never half of one
async function writeFileSafe(file, text) {
  const tmp = file + '.tmp';
  try {
    const fh = await fsp.open(tmp, 'w');
    try { await fh.writeFile(text, 'utf8'); await fh.sync(); } finally { await fh.close(); }
    await fsp.rename(tmp, file);
  } catch (e) { await fsp.unlink(tmp).catch(() => {}); throw e; }
}
function saveConfigSoon() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(writeConfigNow, 400);
}

// ---------- tracks ----------
// YouTube links are kept as tracks too (path = the watch address)
const YT_WATCH = /^https?:\/\/(?:www\.|m\.|music\.)?(?:youtube\.com\/watch\?(?:.*&)?v=|youtu\.be\/)([\w-]{11})/i;
// a channel's live page — whatever it streams live at that moment (the Scheduler: a YouTube live at set times):
// youtube.com/channel/UC…/live · /@name/live · /c/name/live · /user/name/live → the page's address, or ''
// (the same in scheduler.js and the window)
const YT_LIVE_PAGE = /^https?:\/\/(?:www\.|m\.)?youtube\.com\/((?:@[\w.-]+|channel\/[\w-]+|c\/[\w.-]+|user\/[\w.-]+))\/live\/?(?:[?#].*)?$/i;
function liveLinkOf(text) {
  let t = String(text || '').trim();
  if (t && !/^https?:/i.test(t)) t = 'https://' + t;
  const m = YT_LIVE_PAGE.exec(t);
  return m ? `https://www.youtube.com/${m[1]}/live` : '';
}
// a YouTube video, or a channel's live page (both kept as links in playlists)
const isYtLink = (p) => YT_WATCH.test(String(p || '')) || YT_LIVE_PAGE.test(String(p || ''));
// a channel's live page → a short name until its own name is known: @handle, or the channel's ID
function channelLabel(url) { const m = /youtube\.com\/(?:channel\/|c\/|user\/)?([^/?#]+)\/live/i.exec(String(url || '')); return m ? decodeURIComponent(m[1]) : 'YouTube live'; }
// a YouTube live channel as a list item (a playlist entry, Settings › YouTube): the window turns it into what the
// channel streams live when it is played (liveCh: the channel's live page)
function channelTrack(url, name) {
  const link = liveLinkOf(url);
  return { path: link, url: link, liveCh: link, name: name || channelLabel(link), ext: 'LIVE', root: 'YouTube', rootName: 'YouTube', rel: 'live channel' };
}
function ytTrack(id, title) {
  return { path: youtube.watchUrl(id), url: youtube.watchUrl(id), yt: id, name: title || '', ext: 'YT', root: 'YouTube', rootName: 'YouTube', rel: '' };
}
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
    ...(media.isVideoExt(p) ? { video: true } : {}),
  };
}

// files yt-dlp is still working on during a YouTube download (not songs yet): partial downloads,
// "name.temp.mp3" while the tags are written, "name.f251.webm" format parts, and the downloaded sound of an
// MP3 download before it is converted ("Title [id] [192k].webm" — the finished file is the .mp3)
function isUnfinishedDownload(name) {
  return /\.(part|ytdl)$/i.test(name) || /\.temp\.\w+$/i.test(name) || /\.f\d+\.\w+$/i.test(name) ||
    /\[[\w-]{11}\] \[\d+k\]\.(?!mp3$)\w+$/i.test(name);
}
// fn for every item, n at a time, the results in the items' order
async function mapPool(items, n, fn) {
  const out = new Array(items.length); let k = 0;
  const worker = async () => { for (;;) { const i = k++; if (i >= items.length) return; out[i] = await fn(items[i], i); } };
  await Promise.all(Array.from({ length: Math.min(n, items.length) }, worker));
  return out;
}
// a job that is not waited for longer than ms: the answer is then `late`
function inTime(job, ms, late) {
  let t;
  return Promise.race([job, new Promise(r => { t = setTimeout(() => r(late), ms); })]).finally(() => clearTimeout(t));
}
// the drive or share a path is on (a Mac: the volume)
const driveOf = (p) => (/^\/Volumes\/[^/]+/.exec(p) || [])[0] || path.parse(p).root;
// "is it there now?" for a long list: each drive or share is asked once — all of them at the start, so several that are
// off are waited for together — and what does not answer within 10 s counts as not there: a NAS that is off holds up
// the start for 10 s, not for each of its songs
function reachCheck(lines) {
  const drives = new Map(), silent = new Set();     // (silent: folders where something did not answer)
  const drive = (p) => {
    const d = driveOf(p);
    if (!drives.has(d)) drives.set(d, inTime(fsp.stat(d).then(() => true, (e) => e.code === 'EACCES' || e.code === 'EPERM'), 10000, false));
    return drives.get(d);
  };
  for (const l of lines) {
    const p = fq.isFolderLine(l) ? (fq.parse(l) || {}).folder : /^https?:/i.test(l) ? '' : String(l);
    if (p) drive(p);
  }
  return async (p, folder) => {
    if (!(await drive(p)) || silent.has(path.dirname(p))) return false;
    const ok = await inTime(fsp.stat(p).then(st => (folder ? st.isDirectory() : st.isFile()), () => false), 10000, null);
    if (ok === null) silent.add(path.dirname(p));
    return !!ok;
  };
}
async function scanFolder(root) {
  const out = [];
  // level by level, 12 folders at a time (one at a time, a big library on a network drive took minutes)
  let dirs = [root];
  for (let depth = 0; dirs.length && depth <= 25; depth++) {
    const next = [];
    await mapPool(dirs, 12, async (dir) => {
      let entries;
      try { entries = await fsp.readdir(dir, { withFileTypes: true }); } catch { return; }
      for (const e of entries) {
        if (e.name.startsWith('.') || e.name.startsWith('$')) continue;
        const full = path.join(dir, e.name);
        if (e.isDirectory()) next.push(full);
        else if (e.isFile() && isMedia(e.name) && !isUnfinishedDownload(e.name)) out.push(makeTrack(full, root));
      }
    });
    dirs = next;
  }
  const coll = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });
  out.sort((a, b) => coll.compare(a.rel, b.rel) || coll.compare(a.name, b.name));
  return media.markVideos(out);
}
// the last scan of each library folder is kept (its songs' places under the folder), so the library is there at
// once at the next start — the folder is read again behind it
const libCacheDir = path.join(userDir, 'library-cache');
const libCacheFile = (root) => path.join(libCacheDir, require('crypto').createHash('sha1').update(String(root).toLowerCase()).digest('hex') + '.json');
async function libCacheSave(root, tracks) {
  try {
    await fsp.mkdir(libCacheDir, { recursive: true });
    await writeFileSafe(libCacheFile(root), JSON.stringify({ root, at: Date.now(), files: tracks.map(t => path.relative(root, t.path)), videos: tracks.map((t, i) => (t.video ? i : -1)).filter(i => i >= 0) }));
  } catch {}
}
async function libCacheLoad(root) {
  try {
    const d = JSON.parse(await fsp.readFile(libCacheFile(root), 'utf8'));
    if (!d || d.root !== root || !Array.isArray(d.files)) return null;
    const vid = new Set(d.videos || []);
    return d.files.map((rel, i) => { const t = makeTrack(path.join(root, rel), root); if (vid.has(i)) t.video = true; return t; });
  } catch { return null; }
}

// ---------- right-click in any text box (YouTube links box, search…): Cut / Copy / Paste / Select all ----------
// (lists that have their own right-click menu in the page are not affected)
// (clipboard.readText() gives a Promise in newer Electron versions, plain text in older ones)
async function clipText() { try { return String((await clipboard.readText()) || ''); } catch { return ''; } }
async function textBoxMenu(wc, p) {
  const f = p.editFlags || {};
  const hasText = !!(await clipText());
  if (wc.isDestroyed()) return;
  const item = (label, acc, ok, fn) => ({ label, accelerator: acc, registerAccelerator: false, enabled: !!ok, click: fn });
  Menu.buildFromTemplate([
    item('Cut', 'CmdOrCtrl+X', f.canCut, () => wc.cut()),
    item('Copy', 'CmdOrCtrl+C', f.canCopy, () => wc.copy()),
    item('Paste', 'CmdOrCtrl+V', hasText, () => wc.paste()),
    { type: 'separator' },
    item('Select all', 'CmdOrCtrl+A', f.canSelectAll !== false, () => wc.selectAll()),
  ]).popup({ window: BrowserWindow.fromWebContents(wc) || undefined });
}
app.on('web-contents-created', (_e, wc) => {
  wc.on('context-menu', (_ev, p) => { if (p.isEditable) textBoxMenu(wc, p); });
});

// ---------- window ----------
// The Recorder is a window of its own (it stays when the player is minimized), so the player coming forward — or
// Settings, which belongs to the player — would cover it. It is put back right above the player: in front of the
// player, behind Settings.
let recWindow = null;
// The separate windows (Settings, Timeline, Recorder, YouTube, mini player) can stick to the player's window
// (config.stickWins, a small pin in each of them): moving the player's window then moves them by as much. Only a
// move counts — the player's window resized, maximized or snapped to a side leaves them where they are.
const childWins = {};
let stickLast = null;
// On macOS a window that belongs to the player's window (Settings, Timeline, YouTube) always moves with it — that
// is what "stuck" is there: so these start out stuck on a Mac (as they always were), and unsticking one lets it go
// (it no longer belongs to the player's window; it is given back when it is stuck again).
const STICK_OWNED = new Set(['apSettings', 'apTimeline', 'apYouTube']);
const stickOwned = (name) => process.platform === 'darwin' && STICK_OWNED.has(name);
function isStuck(name) { const v = (config.stickWins || {})[name]; return typeof v === 'boolean' ? v : stickOwned(name); }
function stickApply() {
  if (process.platform !== 'darwin' || !win || win.isDestroyed()) return;
  for (const [name, c] of Object.entries(childWins)) {
    try {
      if (!STICK_OWNED.has(name) || !c || c.isDestroyed()) continue;
      const want = isStuck(name) ? win : null;
      if (c.getParentWindow() !== want) c.setParentWindow(want);
    } catch {}
  }
}
// On Windows these windows draw their own title bar (Windows keeps its minimize / maximize / close buttons at the
// right of it), so the pin can sit in the title bar, right before the minimize button. Its colours follow the theme.
let barColors = { color: '#171a23', symbolColor: '#c9cdd8' };
const BAR_H = 32;
// Their place and size: the page gives (and remembers) them as Windows counts a window — with the unseen border it
// keeps around a window for resizing (8 at the left, the right and the bottom); Electron counts without it here.
function ownBar(place) {
  if (process.platform !== 'win32') return {};
  const o = { titleBarStyle: 'hidden', titleBarOverlay: { ...barColors, height: BAR_H } };
  if (place && place.width) Object.assign(o, { x: place.x + 8, y: place.y, width: Math.max(200, place.width - 16), height: Math.max(120, place.height - 8) });
  return o;
}
ipcMain.on('win:bar', (_e, c) => {
  if (!c || typeof c.color !== 'string' || typeof c.symbolColor !== 'string') return;
  barColors = { color: c.color.slice(0, 40), symbolColor: c.symbolColor.slice(0, 40) };
  if (process.platform !== 'win32') return;
  for (const [name, w] of Object.entries(childWins)) {
    if (name === 'apMini') continue;
    try { if (w && !w.isDestroyed()) w.setTitleBarOverlay({ ...barColors, height: BAR_H }); } catch {}
  }
});
function stickFollow() {
  if (!win || win.isDestroyed() || win.isMinimized() || win.isMaximized() || win.isFullScreen()) return;
  const b = win.getBounds(), l = stickLast;
  stickLast = b;
  if (!l || b.width !== l.width || b.height !== l.height) return;
  const dx = b.x - l.x, dy = b.y - l.y;
  if (!dx && !dy) return;
  for (const [name, c] of Object.entries(childWins)) {
    try {
      if (stickOwned(name)) continue;                 // (macOS moves these itself while they belong to the player's window)
      if (!isStuck(name) || !c || c.isDestroyed() || !c.isVisible() || c.isMinimized() || c.isFullScreen()) continue;
      const p = c.getPosition();
      c.setPosition(p[0] + dx, p[1] + dy);
    } catch {}
  }
}
// the mini player is too low for its help box: taller while that is open (and moved up if the screen ends below it)
let miniShort = null;
ipcMain.on('mini:tall', (_e, on) => {
  const m = childWins.apMini;
  if (!m || m.isDestroyed()) { miniShort = null; return; }
  try {
    if (!on) { if (miniShort) m.setContentBounds(miniShort); miniShort = null; return; }
    if (miniShort) return;
    miniShort = m.getContentBounds();
    const a = screen.getDisplayMatching(miniShort).workArea;
    m.setContentBounds({ ...miniShort, height: 170, y: Math.max(a.y, Math.min(miniShort.y, a.y + a.height - 178)) });
  } catch {}
});
function recKeepAbove() {
  setTimeout(() => {
    try {
      if (!recWindow || recWindow.isDestroyed() || !win || win.isDestroyed()) return;
      if (!recWindow.isVisible() || recWindow.isMinimized() || recWindow.isFocused() || !win.isVisible() || win.isMinimized()) return;
      recWindow.moveAbove(win.getMediaSourceId());
    } catch {}
  }, 40);
}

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
    title: 'BK Audio Player',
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
  win.webContents.setWindowOpenHandler(({ frameName, features }) => {
    if (frameName === 'apMini') {
      // mini player: small, always on top, no frame (stays visible when the main window is minimized)
      return {
        action: 'allow',
        overrideBrowserWindowOptions: {
          title: 'BK Audio Player — mini', frame: false, alwaysOnTop: true, resizable: true,
          minWidth: 300, minHeight: 84, maxHeight: 170, fullscreenable: false, maximizable: false,
          backgroundColor: '#171a23', icon: path.join(__dirname, 'renderer', 'icon.png'), skipTaskbar: false,
          webPreferences: { contextIsolation: true, sandbox: true, nodeIntegration: false },
        },
      };
    }
    if (frameName === 'apTimeline') {
      // the Timeline: its own window (what plays when), can be moved anywhere
      return {
        action: 'allow',
        overrideBrowserWindowOptions: {
          ...onPlayerScreen(features), ...ownBar(onPlayerScreen(features)),
          parent: win, title: 'Timeline — BK Audio Player', minWidth: 320, minHeight: 260,
          autoHideMenuBar: true, backgroundColor: '#171a23', icon: path.join(__dirname, 'renderer', 'icon.png'),
          fullscreenable: false,
          webPreferences: { contextIsolation: true, sandbox: true, nodeIntegration: false },
        },
      };
    }
    if (frameName === 'apRecorder') {
      // the Recorder: a window of its own (it stays when the player's window is minimized)
      return {
        action: 'allow',
        overrideBrowserWindowOptions: {
          ...onPlayerScreen(features), ...ownBar(onPlayerScreen(features)),
          title: 'Recorder — BK Audio Player', minWidth: 340, minHeight: 160,
          autoHideMenuBar: true, backgroundColor: '#171a23', icon: path.join(__dirname, 'renderer', 'icon.png'),
          fullscreenable: false, maximizable: false,
          webPreferences: { contextIsolation: true, sandbox: true, nodeIntegration: false },
        },
      };
    }
    if (frameName === 'apYouTube') {
      // "Add from YouTube": its own window, can be moved anywhere on the screen
      return {
        action: 'allow',
        overrideBrowserWindowOptions: {
          ...onPlayerScreen(features), ...ownBar(onPlayerScreen(features)),
          parent: win, title: 'Add from YouTube — BK Audio Player', minWidth: 460, minHeight: 420,
          autoHideMenuBar: true, backgroundColor: '#171a23', icon: path.join(__dirname, 'renderer', 'icon.png'),
          minimizable: false, fullscreenable: false,
          webPreferences: { contextIsolation: true, sandbox: true, nodeIntegration: false },
        },
      };
    }
    if (frameName !== 'apSettings') return { action: 'deny' };
    return {
      action: 'allow',
      overrideBrowserWindowOptions: {
        ...onPlayerScreen(features), ...ownBar(onPlayerScreen(features)),
        parent: win, title: 'Settings — BK Audio Player', minWidth: 360, minHeight: 300,
        autoHideMenuBar: true, backgroundColor: '#171a23', icon: path.join(__dirname, 'renderer', 'icon.png'),
        minimizable: false, fullscreenable: false,
        webPreferences: { contextIsolation: true, sandbox: true, nodeIntegration: false },
      },
    };
  });
  win.webContents.on('did-create-window', (child, details) => {
    child.setMenu(null);
    { const name = details.frameName; childWins[name] = child; child.on('closed', () => { if (childWins[name] === child) delete childWins[name]; }); stickApply(); }
    if (details.frameName === 'apMini') child.setAlwaysOnTop(true, 'floating');
    if (details.frameName === 'apRecorder') { recWindow = child; child.on('closed', () => { if (recWindow === child) recWindow = null; }); }
    else if (details.frameName !== 'apMini') { child.on('focus', recKeepAbove); child.on('closed', recKeepAbove); }
    if (details.frameName === 'apYouTube') {
      // right-click anywhere in the YouTube window (outside the text box) → "Paste YouTube links"
      child.webContents.on('context-menu', async (_ev, p) => {
        if (p.isEditable) return;   // the text box gets the normal Cut / Copy / Paste menu
        const hasText = !!(await clipText()).trim();
        if (child.isDestroyed()) return;
        Menu.buildFromTemplate([{
          label: 'Paste YouTube links', accelerator: 'CmdOrCtrl+V', registerAccelerator: false,
          enabled: hasText,
          click: async () => { const txt = await clipText(); if (win && !win.isDestroyed()) win.webContents.send('yt:paste', txt); },
        }]).popup({ window: child });
      });
    }
    child.webContents.setZoomFactor(win.webContents.getZoomFactor());
  });
  win.webContents.on('did-finish-load', () => {
    if (pendingActions.folders.length || pendingActions.queue.length || pendingActions.play.length) setTimeout(flushActions, 800);
    pageUp = true; flushHeld();
    if (exitAsked) exitAsked.done(false);          // (loaded again while it was asking “Close the player?”: that question is gone)
    setTimeout(tellConfigNote, 1500);
  });
  // the page crashed (or Windows ended it for memory): it is loaded again, and the music carries on — not in a loop
  win.webContents.on('render-process-gone', (_e, d) => {
    pageUp = false;
    if (exitAsked) exitAsked.done(false);
    for (const r of allRecorders()) { try { r.end(); } catch {} }             // (a recording: what was recorded so far is kept, its file closed)
    if (!d || d.reason === 'clean-exit') return;
    const now = Date.now();
    pageCrashes = pageCrashes.filter(t => now - t < 300000); pageCrashes.push(now);
    console.error('the window stopped working:', d.reason);
    try { schedLog && schedLog.write([`⚠  The player’s window stopped working (${d.reason}) — ${pageCrashes.length > 3 ? 'for the 4th time in 5 minutes: not started again' : 'it starts again by itself'}`]); } catch {}
    if (pageCrashes.length > 3) {
      dialog.showMessageBox({ type: 'error', title: 'BK Audio Player', message: 'The player stopped working several times in a row.', detail: 'Please close it and open it again. If it keeps happening, restart the computer.', buttons: ['OK'] }).catch(() => {});
      return;
    }
    config.resumeAfterUpdate = true; writeConfigNow();      // (it carries on where it was playing, as after an update)
    setTimeout(() => { if (win && !win.isDestroyed()) win.webContents.reload(); }, 1500);
  });

  const rememberBounds = () => {
    if (!win || win.isDestroyed()) return;
    config.bounds = { ...(win.isMaximized() || win.isFullScreen() ? config.bounds : win.getBounds()), maximized: win.isMaximized() };
    saveConfigSoon();
  };
  // the page keeps running in the background (backgroundThrottling off, for the music): tell it when it can't be seen,
  // so it stops drawing animations nobody sees
  const shown = (v) => () => { if (win && !win.isDestroyed()) win.webContents.send('window:shown', v); };
  win.on('minimize', shown(false)); win.on('hide', shown(false));
  win.on('restore', shown(true)); win.on('show', shown(true));
  win.on('resize', rememberBounds);
  win.on('move', rememberBounds);
  stickLast = win.getBounds();
  win.on('move', stickFollow);
  win.on('resize', stickFollow);          // (its new size is noted: nothing moves)
  win.on('maximize', rememberBounds);
  win.on('unmaximize', rememberBounds);
  // a recording is running: closing the player asks first (closing ends the recording)
  exitOk = false;
  win.on('close', (e) => {
    if (quitReady()) return;
    e.preventDefault();
    quitAsk().then((ok) => { if (ok && win && !win.isDestroyed()) win.close(); });
  });
  // (Windows itself shuts down or signs out: nothing is asked, it would only hold it up)
  for (const ev of ['query-session-end', 'session-end']) win.on(ev, () => { exitOk = true; setTimeout(() => { exitOk = false; }, 60000).unref(); });
  win.on('focus', recKeepAbove);
  win.on('restore', recKeepAbove);
  win.on('closed', () => { win = null; pageUp = false; });
}

// ---------- global shortcuts (work while the app is in the background) ----------
// Ctrl/⌘ + Alt/⌥ + Shift + key, so they don't clash with BK Video Player, which uses Ctrl/⌘ + Alt/⌥ + key.
const GLOBAL_KEYS = {
  'CommandOrControl+Alt+Shift+Space': 'toggle',
  'CommandOrControl+Alt+Shift+Right': 'next',
  'CommandOrControl+Alt+Shift+Left': 'prev',
  'CommandOrControl+Alt+Shift+Up': 'volUp',
  'CommandOrControl+Alt+Shift+Down': 'volDown',
};
// register() returns false when another app already holds the key: report those keys so the user is told
let shortcutState = { on: false, taken: [] };
function applyGlobalShortcuts(enabled) {
  globalShortcut.unregisterAll();
  const taken = [];
  if (enabled) {
    for (const [acc, cmd] of Object.entries(GLOBAL_KEYS)) {
      let ok = false;
      try { ok = globalShortcut.register(acc, () => win && win.webContents.send('command', cmd)); } catch {}
      if (!ok) taken.push(acc);
    }
  }
  shortcutState = { on: !!enabled, taken };
  return shortcutState;
}

// ---------- IPC ----------
ipcMain.handle('config:get', () => config);
ipcMain.on('config:set', (_e, partial) => { if (restoring) return; Object.assign(config, partial); saveConfigSoon(); if (partial && 'keepAwake' in partial) awakeCheck(); if (partial && 'stickWins' in partial) stickApply(); });
// where the music is (sent every 15 s while it plays): kept, and written with the next save — by itself only every
// 30 s, so a day of music isn't thousands of rewrites of the whole settings file
ipcMain.on('config:pos', (_e, partial) => {
  if (restoring) return;
  Object.assign(config, partial);
  if (!saveTimer && Date.now() - lastConfigWrite > 30000) saveConfigSoon();
});
// song lengths (path → seconds): kept in their own file, so they are known at once at the next start — read from
// the songs again (a NAS: one by one, for minutes) the times in the queue and the Timeline were guesses meanwhile
const durationsFile = path.join(userDir, 'durations.json');
ipcMain.handle('durations:load', async () => { try { const o = JSON.parse(await fsp.readFile(durationsFile, 'utf8')); return o && typeof o === 'object' ? o : {}; } catch { return {}; } });
ipcMain.handle('durations:save', async (_e, o) => { try { if (o && typeof o === 'object') await writeFileSafe(durationsFile, JSON.stringify(o)); return true; } catch { return false; } });

ipcMain.handle('folders:pick', async () => {
  const r = await dialog.showOpenDialog(win, { title: 'Add music folders', properties: ['openDirectory', 'multiSelections'] });
  return r.canceled ? [] : r.filePaths;
});
ipcMain.handle('library:scan', async (_e, root) => {
  // drive / folder not available — a network drive that doesn't answer in 10 s counts as that (asked again later)
  const there = await Promise.race([fsp.stat(root).then(st => st.isDirectory(), () => false), new Promise(r => setTimeout(() => r(false), 10000))]);
  if (!there) return null;
  const tracks = await scanFolder(root);
  libCacheSave(root, tracks);
  return tracks;
});
ipcMain.handle('library:cached', (_e, root) => libCacheLoad(String(root || '')));

// keepMissing (the saved queue): one entry for every path, in order — what can't be reached now comes back marked
// missing: true, so it is not dropped from the queue for good
ipcMain.handle('tracks:fromPaths', async (_e, paths, o) => {
  const list = Array.isArray(paths) ? paths : [];
  const there = o && o.keepMissing ? reachCheck(list) : null;
  // 16 at a time, in the order given (one at a time, a long queue on a network drive held up the start for a minute)
  const got = await mapPool(list, 16, async (p) => {
    if (fq.isFolderLine(p)) {     // a folder entry
      const t = fq.folderTrack(p);
      if (!there) return t || null;
      if (!t) return { path: p, kind: 'folder', folder: '', fo: null, name: 'Folder', ext: 'FOLDER', missing: true };
      return (await there(t.folder, true)) ? t : { ...t, missing: true };
    }
    const yt = YT_WATCH.exec(String(p));
    if (yt) return ytTrack(yt[1]);
    if (YT_LIVE_PAGE.test(String(p))) return channelTrack(String(p));
    if (there) {     // the file where it is, or where it was moved to (a YouTube song moved to the NAS folder)
      for (const f of [String(p), (config.ytMovedTo || {})[p]]) if (f && isMedia(f) && await there(f)) return makeTrack(f);
      return { ...makeTrack(String(p)), missing: true };
    }
    try { if ((await fsp.stat(p)).isFile() && isMedia(p)) return makeTrack(p); } catch {}
    const to = youtube.movedTo(String(p));     // a YouTube song moved to the NAS folder since (Settings › YouTube)
    return to ? makeTrack(to) : null;
  });
  await media.markVideos(got.filter(t => t && !t.missing));     // (a missing file is not opened)
  return got.filter(Boolean);
});

// dropped items: folders become library folders, files go to the queue
ipcMain.handle('paths:classify', async (_e, paths) => {
  const folders = [], tracks = [];
  for (const p of paths || []) {
    try {
      const st = await fsp.stat(p);
      if (st.isDirectory()) folders.push(p);
      else if (st.isFile() && isMedia(p)) tracks.push(makeTrack(p));
    } catch {}
  }
  return { folders, tracks: await media.markVideos(tracks) };
});

// Settings and "Add from YouTube" open on the player's own screen: at their remembered place when that is on
// this screen (kept fully visible), otherwise in the middle of it, same size. Worked out before the window
// appears, so it never shows up on another monitor first. (The mini player keeps its own place: it may be
// put on another screen on purpose.)
function onPlayerScreen(features) {
  if (!win || win.isDestroyed()) return {};
  const f = {};
  for (const kv of String(features || '').split(',')) { const [k, v] = kv.split('='); if (k && v !== undefined && v !== '') f[k.trim()] = Number(v); }
  const player = screen.getDisplayMatching(win.getBounds()), wa = player.workArea;
  const w = Math.min(Math.round(f.width || 560), wa.width), h = Math.min(Math.round(f.height || 600), wa.height);
  let x = Number.isFinite(f.left) ? Math.round(f.left) : null, y = Number.isFinite(f.top) ? Math.round(f.top) : null;
  const there = x !== null && y !== null ? screen.getDisplayMatching({ x, y, width: w, height: h }) : null;
  if (!there || there.id !== player.id) {
    x = Math.round(wa.x + (wa.width - w) / 2); y = Math.round(wa.y + (wa.height - h) / 2);
  } else {
    x = Math.min(Math.max(x, wa.x), wa.x + wa.width - w); y = Math.min(Math.max(y, wa.y), wa.y + wa.height - h);
  }
  return { x, y, width: w, height: h };
}

ipcMain.handle('shell:reveal', (_e, p) => shell.showItemInFolder(p));
ipcMain.handle('display:info', () => {
  const d = win ? screen.getDisplayMatching(win.getBounds()) : screen.getPrimaryDisplay();
  return { width: d.workAreaSize.width, height: d.workAreaSize.height, scale: d.scaleFactor };
});
ipcMain.handle('main:show', () => { if (win) { if (win.isMinimized()) win.restore(); win.show(); win.focus(); recKeepAbove(); } });
// mini player opened: on macOS the main window is hidden, not minimized (a minimized window gets its own
// Dock icon beside the Trash unless "Minimize windows into application icon" is on); the Dock icon brings it back
ipcMain.handle('main:minimize', () => { if (win) { if (process.platform === 'darwin') win.hide(); else win.minimize(); } });
// fold / unfold the library panel: the window gets smaller or bigger on the library's side only,
// so the queue + player box keeps its size and stays where it is on the screen
ipcMain.handle('main:resizeBy', (_e, axis, d) => {
  if (!win || win.isDestroyed() || win.isMaximized() || win.isFullScreen() || !Number.isFinite(d) || !d) return 0;
  const b = win.getBounds();
  const wa = screen.getDisplayMatching(b).workArea;
  const [minW, minH] = win.getMinimumSize();
  if (axis === 'y') {
    const h = Math.max(minH, Math.min(Math.max(wa.height, b.height), b.height + Math.round(d)));
    const y = Math.max(wa.y, b.y + b.height - h);                  // keep the bottom edge where it is
    win.setBounds({ x: b.x, y, width: b.width, height: h });
    return win.getBounds().height - b.height;
  }
  const w = Math.max(minW, Math.min(Math.max(wa.width, b.width), b.width + Math.round(d)));
  const x = Math.max(wa.x, b.x + b.width - w);                     // keep the right edge where it is
  win.setBounds({ x, y: b.y, width: w, height: b.height });
  return win.getBounds().width - b.width;
});

// remote control (Stream Deck / phone)
const remote = require('./remote');
const remoteSend = (cmd, arg) => { if (win && !win.isDestroyed()) win.webContents.send('command', cmd, arg); };
// the phone / tablet page asks the player (queue, search, playlists, actions…): passed to the window, answer back
const remoteWaiting = new Map();
let remoteReqId = 0;
function remoteAsk(name, params) {
  return new Promise((resolve) => {
    if (!win || win.isDestroyed()) return resolve({ ok: false, error: 'BK Audio Player is not open' });
    const id = ++remoteReqId;
    const timer = setTimeout(() => { remoteWaiting.delete(id); resolve({ ok: false, error: 'no answer from the player' }); }, name === 'youtube' ? 120000 : 15000);
    remoteWaiting.set(id, (r) => { clearTimeout(timer); resolve(r); });
    win.webContents.send('remote:req', id, name, params);
  });
}
ipcMain.on('remote:res', (_e, id, r) => { const done = remoteWaiting.get(id); if (done) { remoteWaiting.delete(id); done(r); } });
// A random key: 10 letters and numbers (no look-alikes such as 0/o, 1/l/i), from the system's secure random source.
// Older versions made 4-digit keys; one of those is replaced as soon as phones on the Wi-Fi may connect
// (4 digits can be found by trying them all). Programs on this PC alone (Stream Deck) may keep a short key.
const KEY_CHARS = '23456789abcdefghjkmnpqrstuvwxyz';
const KEY_RE = /^[A-Za-z0-9]{8,40}$/;
function randomKey() {
  const crypto = require('crypto');
  let k = '';
  while (k.length < 10) { const b = crypto.randomBytes(1)[0]; if (b < 248) k += KEY_CHARS[b % KEY_CHARS.length]; }
  return k;
}
let remoteKeyMadeLonger = false;   // said once in Settings: phones and Stream Deck buttons need the new key
function remoteConfig() {
  const r = config.remote || {};
  if (!r.key || (r.lan && !KEY_RE.test(r.key))) { if (r.key) remoteKeyMadeLonger = true; r.key = randomKey(); }
  if (!r.port) r.port = 8765;
  config.remote = r; saveConfigSoon();
  return r;
}
function remoteReply(r, st) {
  const out = { ...r, ...st };
  if (remoteKeyMadeLonger) { out.keyMadeLonger = true; remoteKeyMadeLonger = false; }
  return out;
}
ipcMain.handle('remote:get', () => remoteReply(remoteConfig(), remote.status()));
ipcMain.handle('remote:set', async (_e, opts = {}) => {
  const r = remoteConfig();
  if (opts.key !== undefined) {                 // a key the user typed: 8 to 40 letters or numbers (safe in a link)
    const k = String(opts.key).trim();
    if (!KEY_RE.test(k)) return { ...r, ...remote.status(), keyError: 'Use 8 to 40 letters or numbers (no spaces or other signs).' };
    r.key = k;
  }
  if (opts.newKey) r.key = randomKey();
  if (opts.on !== undefined) r.on = !!opts.on;
  if (opts.lan !== undefined) r.lan = !!opts.lan;
  if (r.lan && !KEY_RE.test(r.key)) { r.key = randomKey(); remoteKeyMadeLonger = true; }   // a short key from an older version
  if (opts.port !== undefined && Number(opts.port) > 0) r.port = Number(opts.port);
  if (opts.net !== undefined) r.net = String(opts.net);   // the network picked for the phone link / QR code
  config.remote = r; saveConfigSoon();
  if (Object.keys(opts).length === 1 && opts.net !== undefined) return { ...r, ...remote.status() };   // only the network: no restart
  if (!r.on) { await remote.stop(); return remoteReply(r, { on: false }); }
  const st = await remote.start({ port: r.port, lan: !!r.lan, key: r.key }, remoteSend, remoteAsk);
  if (!st.on) { r.on = false; config.remote = r; saveConfigSoon(); }
  return remoteReply(r, st);
});
ipcMain.on('remote:state', (_e, s) => remote.setState(s));
ipcMain.on('remote:toast', (_e, msg) => remote.toast(msg));   // the player's messages, also shown on the phones
// QR code (SVG) for the phone link in Settings, made here: nothing goes to the internet
ipcMain.handle('remote:qr', (_e, text) => require('qrcode').toString(String(text || '').slice(0, 400),
  { type: 'svg', margin: 1, errorCorrectionLevel: 'M', color: { dark: '#000000', light: '#ffffff' } }));
ipcMain.handle('clipboard:write', (_e, text) => { clipboard.writeText(String(text || '')); return true; });

// only folders are opened (a file is shown in its folder, never started)
ipcMain.handle('shell:openFolder', async (_e, p) => {
  if (typeof p !== 'string' || !path.isAbsolute(p)) return 'not a folder';
  try {
    const st = await fsp.stat(p);
    if (st.isDirectory()) return shell.openPath(p);
    if (st.isFile()) { shell.showItemInFolder(p); return ''; }
  } catch {}
  return 'not found';
});

// ---------- video files ----------
// the window says which sounds it still uses: decoders (ffmpeg) for anything else are stopped
ipcMain.on('media:inUse', (_e, urls) => { media.releaseUnused(urls); });
ipcMain.handle('media:decoders', () => media.decoderCount());
ipcMain.handle('media:info', (_e, p) => (typeof p === 'string' && path.isAbsolute(p) && isMedia(p) ? media.mediaInfo(p) : null));
// "Open video": only video files are handed to the computer's video player
ipcMain.handle('media:openVideo', async (_e, p) => {
  if (typeof p !== 'string' || !path.isAbsolute(p)) return false;
  if (!(media.isVideoExt(p) || (media.extOf(p) === '.webm' && await media.webmHasVideo(p)))) return false;
  return (await shell.openPath(p)) === '';
});

// ---------- YouTube ----------
youtube.init({
  notify: (ev) => { if (win && !win.isDestroyed()) win.webContents.send('yt:progress', ev); },
  getConfig: () => config,
  saveConfig: () => saveConfigSoon(),
});
const ytCall = async (fn) => { try { return await fn(); } catch (e) { return { error: String(e && e.message || e) }; } };
ipcMain.handle('yt:ensure', () => ytCall(async () => ({ ok: !!(await youtube.ensure()) })));
ipcMain.handle('yt:video', (_e, id) => ytCall(() => youtube.resolveVideo(String(id))));
ipcMain.handle('yt:playlist', (_e, id) => ytCall(() => youtube.resolvePlaylist(String(id))));
// a channel's live page: what it streams live now ({ id, title, channel, live, upcoming } or { error })
ipcMain.handle('yt:liveNow', (_e, url) => {
  const link = liveLinkOf(url);
  if (!link) return { error: 'That is not a YouTube channel’s live page (…/channel/…/live or …/@name/live)' };
  return ytCall(async () => ({ link, ...(await youtube.liveNow(link)) }));
});
ipcMain.handle('app:hostname', () => os.hostname());
ipcMain.handle('yt:prepare', (_e, id) => ytCall(async () => {
  const failed = youtube.lastFailure(String(id));          // why the last play of it stopped, if it did
  const st = await youtube.stream(String(id));
  return { ok: true, duration: st.duration, live: !!st.live, failed };
}));
ipcMain.handle('yt:save', async (_e, id, quality) => {
  const r = await ytCall(() => youtube.save(String(id), quality));
  if (r.file) { const t = makeTrack(r.file); return { file: r.file, track: t }; }
  return r;
});
ipcMain.handle('yt:folder', () => ({ path: youtube.saveFolder(), custom: !!config.ytFolder }));
ipcMain.handle('clipboard:text', () => clipText());
ipcMain.handle('yt:chooseFolder', async () => {
  const r = await dialog.showOpenDialog(win, { title: 'Folder for sound saved from YouTube', defaultPath: youtube.saveFolder(), properties: ['openDirectory', 'createDirectory'] });
  if (r.canceled || !r.filePaths[0]) return null;
  const nas = youtube.nasInfo();
  if (nas.mode !== 'off' && nas.folder && youtube.isInside(nas.folder, r.filePaths[0])) return { error: 'The “Also copy / move to” folder is inside this folder — choose another one' };
  config.ytFolder = r.filePaths[0]; saveConfigSoon();
  return { path: config.ytFolder, custom: true };
});
// Settings › YouTube › also on a NAS (or another folder): copy / move each download there
ipcMain.handle('yt:nas', () => youtube.nasInfo());
ipcMain.handle('yt:nasSet', (_e, mode, folder) => youtube.setNas(String(mode), folder));
ipcMain.handle('yt:nasChoose', async () => {
  const cur = youtube.nasInfo().folder;
  const r = await dialog.showOpenDialog(win, { title: 'NAS folder (or another folder) for the YouTube songs', defaultPath: cur || undefined, properties: ['openDirectory', 'createDirectory'] });
  return r.canceled || !r.filePaths[0] ? null : r.filePaths[0];
});
ipcMain.handle('yt:nasNow', () => youtube.nasExisting());

// ---------- Scheduler: songs at set times (scheduler.js decides when; the window plays them) ----------
const { Scheduler } = require('./scheduler');
const { ScheduleLog } = require('./schedule-log');
let schedLog = null;             // the schedule log: what each schedule played, when, and what was skipped
let scheduler = null;
// a folder in the queue / a playlist: its songs, picked when its turn comes (folder-queue.js)
const fq = require('./folder-queue');
let folderQueue = null;          // made when the app is ready (it needs the Music folder)
function makeScheduler() {
  schedLog = new ScheduleLog(path.join(app.getPath('userData'), 'Schedule log'));
  schedLog.prune();
  scheduler = new Scheduler({
    history: schedLog,
    cfg: {
      get: (k, d) => (config[k] === undefined ? d : config[k]),
      set: (o) => { if (restoring) return; Object.assign(config, o); saveConfigSoon(); },
      saveNow: () => writeConfigNow(),
    },
    notify: (ev) => toPage(ev),
    folder: path.join(app.getPath('music'), 'BK Audio Player Scheduled'),
    exts: media.MEDIA_EXTS,
    measure: async (f) => { const i = await media.mediaInfo(f); return (i && i.audio && i.duration) || 0; },     // (a folder schedule with a time, “ends at”)
    silence: (f) => silenceOf(f),                 // (“ends at”, while silence is skipped)
    ytLength: async (url) => {
      const m = /(?:[?&]v=|youtu\.be\/)([\w-]{11})/i.exec(url), r = m && await youtube.resolveVideo(m[1]), v = r && r.items && r.items[0];
      return (v && !v.live && v.duration) || 0;
    },
  });
  folderQueue = new fq.FolderQueue({
    cfg: { get: (k, d) => (config[k] === undefined ? d : config[k]), set: (o) => { if (restoring) return; Object.assign(config, o); saveConfigSoon(); } },
    exts: media.MEDIA_EXTS,
    measure: async (f) => { const i = await media.mediaInfo(f); return (i && i.audio && i.duration) || 0; },
  });
}
ipcMain.handle('sched:list', () => scheduler.list());
ipcMain.handle('sched:soon', () => { scheduler.refreshSoon(); return scheduler.soon; });
ipcMain.handle('sched:upcoming', (_e, hours) => scheduler.upcoming(Math.max(1, Math.min(24, +hours || 6)) * 3600000));
ipcMain.handle('sched:save', (_e, item) => scheduler.upsert(item));
ipcMain.handle('sched:preview', (_e, item) => scheduler.preview(item));      // (how long its songs play: “ends at”)
ipcMain.handle('sched:delete', (_e, id) => scheduler.remove(String(id)));
ipcMain.handle('sched:enable', (_e, id, on) => scheduler.setEnabled(String(id), !!on));
ipcMain.handle('sched:on', (_e, on) => scheduler.setOn(!!on));
ipcMain.handle('sched:runNow', (_e, id) => scheduler.runNow(String(id)));
ipcMain.handle('sched:skip', (_e, id, date, time, wholeDay) => scheduler.skip(String(id), String(date), String(time), !!wholeDay));
ipcMain.handle('sched:unskip', (_e, id, date, time) => scheduler.unskip(String(id), String(date), String(time)));
ipcMain.handle('sched:another', (_e, id) => scheduler.anotherSong(String(id)));
ipcMain.handle('sched:skipSong', (_e, id, date, time, song, on) => scheduler.skipSong(String(id), String(date), String(time), String(song), on !== false));
ipcMain.handle('sched:swapSong', (_e, id, song) => scheduler.swapSong(String(id), String(song)));
ipcMain.handle('sched:newRound', (_e, id) => scheduler.restartRound(String(id)));
ipcMain.handle('sched:pickFolder', async () => {
  const r = await dialog.showOpenDialog(win, { title: 'The folder whose songs play in turn', properties: ['openDirectory'] });
  return r.canceled || !r.filePaths[0] ? '' : r.filePaths[0];
});
ipcMain.handle('folder:pick', async (_e, folder, o) => {
  folder = String(folder || '');
  if (!path.isAbsolute(folder)) return { ok: false, error: 'That folder was not found' };
  const r = await (o && +o.fit > 0 ? folderQueue.pickFit(folder, o, +o.fit) : folderQueue.pick(folder, o));      // (fit: one song for a silence of so many seconds)
  if (r.ok) r.tracks = await media.markVideos(r.paths.map(p => makeTrack(p, folder)));
  return r;
});
ipcMain.handle('folder:info', (_e, folder, o) => (path.isAbsolute(String(folder || '')) ? folderQueue.info(String(folder), o) : { ok: false }));
ipcMain.handle('folder:reset', (_e, folder, o) => (path.isAbsolute(String(folder || '')) ? folderQueue.reset(String(folder), o) : { ok: false }));
ipcMain.handle('folder:line', (_e, folder, o) => fq.line(String(folder), o ? fq.cleanOpts(o) : null));
ipcMain.handle('folder:defaults', () => folderQueue.defaults());
ipcMain.handle('folder:setDefaults', (_e, o) => { config.folderDefaults = fq.cleanOpts(o); saveConfigSoon(); return config.folderDefaults; });
ipcMain.handle('folder:choose', async () => {
  const r = await dialog.showOpenDialog(win, { title: 'A folder for the queue — its songs play in turn', properties: ['openDirectory'] });
  return r.canceled || !r.filePaths[0] ? '' : r.filePaths[0];
});
ipcMain.handle('sched:whereOf', (_e, paths) => scheduler.whereOf(Array.isArray(paths) ? paths.map(String) : []));
ipcMain.handle('sched:pickFiles', async () => {
  const r = await dialog.showOpenDialog(win, { title: 'Add songs to the schedule', properties: ['openFile', 'multiSelections'],
    filters: [{ name: 'Songs and videos', extensions: media.MEDIA_EXTS.map(e => e.slice(1)) }, { name: 'All files', extensions: ['*'] }] });
  return r.canceled ? [] : r.filePaths;
});
// the schedule log: the window reports what really played; Scheduler › History reads it; the file and its folder open
ipcMain.handle('sched:report', (_e, ev) => scheduler.report(ev));
// the Play log: every song the player played (the same kind of file, in "Play log")
let playLog = null;
app.whenReady().then(() => { playLog = new ScheduleLog(path.join(app.getPath('userData'), 'Play log')); playLog.prune(); });
ipcMain.on('playlog:write', (_e, lines) => { if (playLog) playLog.write(lines); });
ipcMain.handle('playlog:recent', async () => playLog ? ({ lines: await playLog.recent(3000), file: playLog.file(), folder: playLog.dir }) : null);
ipcMain.handle('playlog:open', async (_e, which) => {
  if (!playLog) return '';
  await fsp.mkdir(playLog.dir, { recursive: true }).catch(() => {});
  const f = playLog.file();
  if (which === 'file') { await playLog.chain; if (!fs.existsSync(f)) await fsp.writeFile(f, '', 'utf8').catch(() => {}); return shell.openPath(f); }
  return shell.openPath(playLog.dir);
});
// the Play log of a month as a table for Excel (play-report.js): one file with every line, one with each song's total
const playReport = require('./play-report');
ipcMain.handle('playlog:months', async () => {
  if (!playLog) return [];
  await playLog.chain;
  try { return (await fsp.readdir(playLog.dir)).filter(f => /^\d{4}-\d{2}\.txt$/.test(f)).map(f => f.slice(0, 7)).sort().reverse(); } catch { return []; }
});
ipcMain.handle('playlog:export', async (e, month) => {
  if (!playLog || !/^\d{4}-\d{2}$/.test(String(month))) return { error: 'Choose a month' };
  await playLog.chain;
  let text;
  try { text = await fsp.readFile(path.join(playLog.dir, `${month}.txt`), 'utf8'); } catch { return { error: `Nothing was played in ${month}` }; }
  const rows = playReport.parseLog(text);
  if (!rows.length) return { error: `Nothing was played in ${month}` };
  const parent = BrowserWindow.fromWebContents(e.sender) || win;
  const r = await dialog.showSaveDialog(parent, {
    title: 'Save the Play log as a table (CSV, opens in Excel)', defaultPath: path.join(config.playReportDir && fs.existsSync(config.playReportDir) ? config.playReportDir : app.getPath('documents'), `BK Audio Player - Play log ${month}.csv`),
    filters: [{ name: 'CSV (Excel)', extensions: ['csv'] }],
  });
  if (r.canceled || !r.filePath) return { canceled: true };
  try {
    const file = r.filePath, totals = file.replace(/(\.csv)?$/i, ' - songs.csv');
    await writeFileSafe(file, playReport.detailCsv(rows));
    await writeFileSafe(totals, playReport.totalsCsv(rows, month));
    config.playReportDir = path.dirname(file); saveConfigSoon();
    shell.showItemInFolder(file);
    return { ok: true, file, totals, rows: rows.length, played: rows.filter(x => x.event === 'Played').length, songs: playReport.songTotals(rows).length };
  } catch (err) { return { error: String((err && err.message) || err) }; }
});
// a log on paper (log-print.js): the days asked for, with a name and a logo at the top — to a printer or as a PDF
const logPrint = require('./log-print');
const logoFile = path.join(userDir, 'print-logo.png');
async function printHead() {
  let logo = '';
  try { logo = 'data:image/png;base64,' + (await fsp.readFile(logoFile)).toString('base64'); } catch {}
  return { name: String(config.printName || ''), logo };
}
ipcMain.handle('print:head', () => printHead());
ipcMain.on('print:name', (_e, n) => { config.printName = String(n || '').slice(0, 120); saveConfigSoon(); });
ipcMain.handle('print:logo', async (e, pick) => {
  if (!pick) { await fsp.unlink(logoFile).catch(() => {}); return { logo: '' }; }
  const r = await dialog.showOpenDialog(BrowserWindow.fromWebContents(e.sender) || win, { title: 'The logo at the top of the page', properties: ['openFile'], filters: [{ name: 'Pictures', extensions: ['png', 'jpg', 'jpeg'] }] });
  if (r.canceled || !r.filePaths[0]) return null;
  let img = nativeImage.createFromPath(r.filePaths[0]);
  if (img.isEmpty()) return { error: 'That picture could not be read. Use a PNG or JPG file.' };
  const s = img.getSize(), k = Math.min(1, 300 / s.height, 800 / s.width);        // (sharp on paper at 72 px high)
  if (k < 1) img = img.resize({ width: Math.max(1, Math.round(s.width * k)), height: Math.max(1, Math.round(s.height * k)), quality: 'best' });
  try { await fsp.writeFile(logoFile, img.toPNG()); } catch (err) { return { error: String((err && err.message) || err) }; }
  return { logo: (await printHead()).logo };
});
ipcMain.handle('print:log', async (e, ask) => {
  const day = /^\d{4}-\d{2}-\d{2}$/;
  if (!ask || !day.test(ask.from) || !day.test(ask.to) || ask.from > ask.to) return { error: 'Choose the days' };
  const log = ask.kind === 'play' ? playLog : schedLog; if (!log) return { error: 'The log is not ready yet' };
  await log.chain;
  let text = '';
  for (const m of logPrint.months(ask.from, ask.to)) { try { text += (await fsp.readFile(path.join(log.dir, `${m}.txt`), 'utf8')) + '\n'; } catch {} }
  const p = logPrint.page(ask, text, await printHead(), `Made by BK Audio Player ${app.getVersion()} on ${new Date().toLocaleString('en-GB', { dateStyle: 'long', timeStyle: 'short' })}`);
  if (!p.rows) return { error: 'Nothing is in the log for these days.' };
  const parent = BrowserWindow.fromWebContents(e.sender) || win;
  let file = '';
  if (ask.how === 'pdf') {
    const r = await dialog.showSaveDialog(parent, { title: 'Save the log as a PDF', defaultPath: path.join(config.playReportDir && fs.existsSync(config.playReportDir) ? config.playReportDir : app.getPath('documents'),
      `${p.title} ${ask.from}${ask.to !== ask.from ? ` to ${ask.to}` : ''}.pdf`), filters: [{ name: 'PDF', extensions: ['pdf'] }] });
    if (r.canceled || !r.filePath) return { canceled: true };
    file = r.filePath;
  }
  const tmp = path.join(app.getPath('temp'), `bk-audio-player-log-${process.pid}-${Date.now()}.html`);
  const w = new BrowserWindow({ show: false, parent, webPreferences: { sandbox: true, contextIsolation: true, nodeIntegration: false, javascript: false } });
  try {
    await fsp.writeFile(tmp, p.html, 'utf8');
    await w.loadFile(tmp);
    if (file) {
      const pdf = await w.webContents.printToPDF({ printBackground: true, preferCSSPageSize: true, displayHeaderFooter: true, headerTemplate: '<span></span>',
        footerTemplate: '<div style="width:100%;font-size:8px;color:#667085;text-align:center"><span class="pageNumber"></span> / <span class="totalPages"></span></div>' });
      await fsp.writeFile(file, pdf);
      config.playReportDir = path.dirname(file); saveConfigSoon();
      shell.showItemInFolder(file);
      return { ok: true, file };
    }
    return await new Promise((res) => w.webContents.print({ silent: false, printBackground: true }, (ok, why) => res(ok ? { ok: true } : /cancel/i.test(why || '') ? { canceled: true } : { error: `It could not be printed${why ? ` (${why})` : ''}. Save it as a PDF and print that.` })));
  } catch (err) { return { error: String((err && err.message) || err) }; } finally { try { w.destroy(); } catch {} fsp.unlink(tmp).catch(() => {}); }
});
// the song playing now, in a text file (for OBS and other programs) — the window says when it changes
let nowFileChain = Promise.resolve();
ipcMain.on('nowfile:write', (_e, f, text) => {
  f = String(f || ''); if (!path.isAbsolute(f) || !/\.txt$/i.test(f)) return;
  nowFileChain = nowFileChain.then(() => fsp.writeFile(f, String(text || '').slice(0, 2000), 'utf8')).then(() => '', (err) => String((err && err.message) || err)).then((bad) => { if (win && !win.isDestroyed()) win.webContents.send('nowfile:said', bad); });
});
ipcMain.handle('nowfile:choose', async (e, now) => {
  const r = await dialog.showSaveDialog(BrowserWindow.fromWebContents(e.sender) || win, { title: 'The text file with the song playing now', defaultPath: String(now || '') || path.join(app.getPath('documents'), 'Now playing.txt'), filters: [{ name: 'Text', extensions: ['txt'] }] });
  return r.canceled || !r.filePath ? '' : /\.txt$/i.test(r.filePath) ? r.filePath : r.filePath + '.txt';
});
ipcMain.handle('sched:logRecent', async () => ({ lines: await schedLog.recent(), file: schedLog.file(), folder: schedLog.dir }));
ipcMain.handle('sched:logOpen', async (_e, which) => {
  await fsp.mkdir(schedLog.dir, { recursive: true }).catch(() => {});
  const f = schedLog.file();
  if (which === 'file') { await schedLog.chain; if (!fs.existsSync(f)) await fsp.writeFile(f, '', 'utf8').catch(() => {}); return shell.openPath(f); }
  return shell.openPath(schedLog.dir);
});
ipcMain.handle('sched:openFolder', async () => { const f = scheduler.folder; await fsp.mkdir(f, { recursive: true }).catch(() => {}); return shell.openPath(f); });
ipcMain.on('yt:toNas', (_e, files) => { youtube.toNas(Array.isArray(files) ? files.map(String) : []).catch(() => {}); });
ipcMain.handle('yt:openFolder', async () => { const f = youtube.saveFolder(); await fsp.mkdir(f, { recursive: true }).catch(() => {}); return shell.openPath(f); });
ipcMain.handle('yt:openPage', (_e, id) => (/^[\w-]{11}$/.test(String(id)) ? shell.openExternal(youtube.watchUrl(id)) : false));
ipcMain.handle('yt:tool', async () => ({ installed: youtube.exists(youtube.toolPath()), version: await youtube.version().catch(() => ''), checked: config.ytChecked || 0 }));
ipcMain.handle('yt:update', () => ytCall(async () => ({ version: await youtube.update() })));

// start with Windows / open at login (same registry name the installer uses)
// (the portable version runs from a temporary copy that is gone after closing: Windows is given the portable file itself)
const portableExe = process.env.PORTABLE_EXECUTABLE_FILE || '';
const LOGIN_OPTS = process.platform === 'win32' ? { name: 'BK Audio Player', ...(portableExe ? { path: portableExe } : {}) } : {};
ipcMain.handle('login:get', () => app.getLoginItemSettings(LOGIN_OPTS).openAtLogin);
ipcMain.handle('login:set', (_e, on) => { app.setLoginItemSettings({ ...LOGIN_OPTS, openAtLogin: !!on }); return true; });

// ---------- backup: every setting in one file, put back in one go (Settings › Backup; see backup.js) ----------
const backup = require('./backup');
const backupCtx = () => ({
  userDir, playlistDir, playlistFolder: plFolderNow(), schedFolder: scheduler.folder, music: app.getPath('music'), home: app.getPath('home'),
  version: app.getVersion(), platform: process.platform, computer: os.hostname(),
  openAtLogin: app.isPackaged ? app.getLoginItemSettings(LOGIN_OPTS).openAtLogin : undefined,
});
const dayStamp = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const backupDir = () => { const f = config.lastBackup && config.lastBackup.file; return f && fs.existsSync(path.dirname(f)) ? path.dirname(f) : app.getPath('documents'); };
ipcMain.handle('backup:info', () => config.lastBackup || null);
ipcMain.handle('backup:save', async (e) => {
  const parent = BrowserWindow.fromWebContents(e.sender) || win;
  const r = await dialog.showSaveDialog(parent, {
    title: 'Save a backup of BK Audio Player', defaultPath: path.join(backupDir(), `BK Audio Player backup ${dayStamp()}.bkbackup`),
    filters: [{ name: 'BK Audio Player backup', extensions: ['bkbackup'] }],
  });
  if (r.canceled || !r.filePath) return { canceled: true };
  try {
    await userPlFolder();
    const out = await backup.save(r.filePath, config, backupCtx());
    config.lastBackup = { at: Date.now(), file: r.filePath, size: out.size }; saveConfigSoon();
    return { ok: true, ...out, last: config.lastBackup };
  } catch (err) { return { error: String((err && err.message) || err) }; }
});
ipcMain.handle('backup:restore', async (e) => {
  const parent = BrowserWindow.fromWebContents(e.sender) || win;
  const r = await dialog.showOpenDialog(parent, {
    title: 'Restore BK Audio Player from a backup file', defaultPath: backupDir(), properties: ['openFile'],
    filters: [{ name: 'BK Audio Player backup', extensions: ['bkbackup', 'zip'] }, { name: 'All files', extensions: ['*'] }],
  });
  if (r.canceled || !r.filePaths[0]) return { canceled: true };
  const file = r.filePaths[0];
  let info;
  try { info = await backup.inspect(file); } catch (err) { return { error: String((err && err.message) || err) }; }
  const ask = await dialog.showMessageBox(parent, {
    type: 'question', buttons: ['Restore and restart', 'Cancel'], defaultId: 0, cancelId: 1, noLink: true,
    message: 'Restore this backup?', detail: backup.describe(info, process.platform),
  });
  if (ask.response !== 0) return { canceled: true };
  await userPlFolder();
  restoring = true;                        // from here on the window's own saving can't overwrite the restored settings
  try { scheduler && scheduler.stop(); } catch {}        // (the scheduler rests meanwhile: nothing it does could be saved)
  try {
    const res = await backup.restore(file, config, backupCtx());
    try { fs.copyFileSync(configFile, path.join(userDir, 'config.before-restore.json')); } catch {}
    config = res.config;
    writeConfigNow();
    if (app.isPackaged && typeof res.openAtLogin === 'boolean') { try { app.setLoginItemSettings({ ...LOGIN_OPTS, openAtLogin: res.openAtLogin }); } catch {} }
  } catch (err) { restoring = false; try { scheduler && scheduler.start(); } catch {} return { error: String((err && err.message) || err) }; }
  setTimeout(() => {                       // start again with the restored settings
    try { globalShortcut.unregisterAll(); remote.stop(); media.killAll(); youtube.killAll(); } catch {}
    updater.holdInstall();     // (a waiting update is not installed on this way out: the player would be left closed)
    app.relaunch(portableExe ? { execPath: portableExe } : {}); app.exit(0);
  }, 400);
  return { ok: true };
});

// ---------- a backup by itself, once a day (Settings › Backup — off until it is turned on) ----------
// One file a day in a folder of its own (the same file as “Save backup file…”); the oldest go when there are more
// than the number kept. Tried again every 15 minutes while it could not be written (a NAS that is off).
const AUTO_RE = /^BK Audio Player backup \d{4}-\d{2}-\d{2} \(auto\)\.bkbackup$/;
const autoDir = () => config.autoBackupFolder || path.join(app.getPath('documents'), 'BK Audio Player backups');
let autoBusy = false;
async function autoBackupRun(force = false) {
  if (autoBusy || restoring) return { error: 'Busy — try again in a moment' };
  if (!force && (!config.autoBackupOn || config.autoBackupLast === dayStamp())) return null;
  autoBusy = true;
  try {
    const dir = autoDir();
    await Promise.race([fsp.mkdir(dir, { recursive: true }), new Promise((_r, no) => setTimeout(() => no(new Error('The folder does not answer (is the drive connected?)')), 15000))]);
    const file = path.join(dir, `BK Audio Player backup ${dayStamp()} (auto).bkbackup`);
    await userPlFolder();
    const out = await backup.save(file, config, backupCtx());
    config.autoBackupLast = dayStamp(); config.autoBackupInfo = { at: Date.now(), file, size: out.size }; delete config.autoBackupError;
    const keep = Math.max(1, Math.min(365, Math.round(+config.autoBackupKeep) || 14));
    const old = (await fsp.readdir(dir)).filter(f => AUTO_RE.test(f)).sort().reverse().slice(keep);
    for (const f of old) await fsp.unlink(path.join(dir, f)).catch(() => {});
    saveConfigSoon();
    return { ok: true, file };
  } catch (err) {
    config.autoBackupError = { at: Date.now(), msg: String((err && err.message) || err) }; saveConfigSoon();
    return { error: config.autoBackupError.msg };
  } finally { autoBusy = false; }
}
const autoBackupState = () => ({ on: !!config.autoBackupOn, folder: autoDir(), keep: Math.round(+config.autoBackupKeep) || 14, info: config.autoBackupInfo || null, error: config.autoBackupError || null });
app.whenReady().then(() => { setTimeout(() => autoBackupRun(), 90000); setInterval(() => autoBackupRun(), 15 * 60000); });
ipcMain.handle('autobackup:get', () => autoBackupState());
ipcMain.handle('autobackup:set', async (_e, p) => {
  if (restoring || !p) return autoBackupState();
  if ('on' in p) config.autoBackupOn = !!p.on;
  if ('keep' in p) config.autoBackupKeep = Math.max(1, Math.min(365, Math.round(+p.keep) || 14));
  saveConfigSoon();
  if (config.autoBackupOn && 'on' in p) await autoBackupRun();          // (turned on: today's file is written now)
  return autoBackupState();
});
ipcMain.handle('autobackup:choose', async (e) => {
  const r = await dialog.showOpenDialog(BrowserWindow.fromWebContents(e.sender) || win, { title: 'Folder for the daily backups', defaultPath: autoDir(), properties: ['openDirectory', 'createDirectory'] });
  if (r.canceled || !r.filePaths[0] || restoring) return autoBackupState();
  config.autoBackupFolder = r.filePaths[0]; delete config.autoBackupLast; saveConfigSoon();
  if (config.autoBackupOn) await autoBackupRun();
  return autoBackupState();
});
ipcMain.handle('autobackup:now', async () => { const r = await autoBackupRun(true); return { ...autoBackupState(), result: r }; });
ipcMain.handle('autobackup:open', async () => { const d = autoDir(); await fsp.mkdir(d, { recursive: true }).catch(() => {}); return shell.openPath(d); });

// ---------- the Recorder (recorder.js): sound from an input — or from the player — written to a file ----------
const { Recorder } = require('./recorder');
const recorder = new Recorder({ ffmpeg: media.ffmpegPath, onEnd: (info) => { if (win && !win.isDestroyed()) win.webContents.send('rec:ended', info); } });
const recDir = () => config.recFolder || path.join(app.getPath('music'), 'BK Audio Player recordings');
// Recorders 1, 2 and 3 (renderer/recorders.js): each has its own file, and all of them can record at the same time
const RACK = 3;
const rack = Array.from({ length: RACK }, (_x, n) => new Recorder({ ffmpeg: media.ffmpegPath, onEnd: (info) => { if (win && !win.isDestroyed()) win.webContents.send('rack:ended', n, info); } }));
const rackDir = (n) => (Array.isArray(config.recRack) && config.recRack[n] && String(config.recRack[n].folder || '')) || recDir();
const allRecorders = () => [recorder, ...rack];
const recRunning = () => allRecorders().filter(r => r.active());
// the window was loaded again (after it stopped working): it knows of no recording — the file is finished as it is
app.on('web-contents-created', (_e, wc) => wc.on('did-finish-load', () => { if (win && !win.isDestroyed() && wc === win.webContents) { cardsStop(); for (const r of recRunning()) r.stop().catch(() => {}); } }));
// ---- exit protection (Settings › Exit protection): before the player closes, the window asks — or asks for the code ----
// (the code's fingerprint is checked by the window; a window that does not answer never keeps the player open)
let exitOk = false, exitAsked = null, quitAsking = false;
const exitGuard = () => { const x = config.exitLock || {}; return (x.mode === 'ask' || (x.mode === 'code' && !!x.hash)) && !!win && !win.isDestroyed() && pageUp; };
const quitReady = () => (exitOk || !exitGuard()) && (recQuitOk || !recRunning().length);
function exitAsk() {
  return new Promise((done) => {
    if (win.isMinimized()) win.restore();
    win.show(); win.focus();
    const t = setTimeout(() => {                  // (the window has not even shown the question)
      dialog.showMessageBox({ type: 'warning', buttons: ['Cancel', 'Close it'], defaultId: 0, cancelId: 0, noLink: true, title: 'BK Audio Player', message: 'The player’s window does not answer', detail: 'Close BK Audio Player anyway?' })
        .then(r => { if (exitAsked) exitAsked.done(r.response === 1); });
    }, 4000);
    exitAsked = { shown: () => clearTimeout(t), done: (ok) => { clearTimeout(t); exitAsked = null; done(!!ok); } };
    win.webContents.send('exit:ask');
  });
}
ipcMain.on('exit:shown', () => { if (exitAsked) exitAsked.shown(); });
ipcMain.on('exit:answer', (_e, ok) => { if (exitAsked) exitAsked.done(ok === true); });
ipcMain.on('exit:minimize', () => { if (exitAsked) exitAsked.done(false); if (win && !win.isDestroyed()) win.minimize(); });
// everything to be asked before the player closes. true: it may close now
async function quitAsk() {
  if (quitAsking) { if (win && !win.isDestroyed()) win.show(); return false; }
  quitAsking = true;
  try {
    if (!exitOk && exitGuard() && !(await exitAsk())) return false;
    exitOk = true;
    if (!recQuitOk && recRunning().length && !(await recConfirmQuit())) { exitOk = false; return false; }
    return true;
  } finally { quitAsking = false; }
}
// closing the player while it records: say so, and let the user choose. true: the recording was stopped and saved
let recQuitOk = false, recAsking = false;
async function recConfirmQuit() {
  if (recAsking) return false;
  recAsking = true;
  try {
    const running = recRunning();
    if (!running.length) return true;
    const many = running.length > 1;
    const lines = running.map((r) => { const st = r.state(), secs = Math.round(st.secs); return `“${path.basename(st.file)}” — ${Math.floor(secs / 3600)}:${String(Math.floor((secs % 3600) / 60)).padStart(2, '0')}:${String(secs % 60).padStart(2, '0')} recorded so far.`; });
    if (win && !win.isDestroyed()) { if (win.isMinimized()) win.restore(); win.show(); }
    const opts = {
      type: 'warning', buttons: ['Keep recording', many ? 'Stop the recordings and close' : 'Stop the recording and close'], defaultId: 0, cancelId: 0, noLink: true,
      title: 'BK Audio Player', message: many ? `${running.length} recordings are running` : 'A recording is running',
      detail: `${lines.join('\n')}

Closing BK Audio Player stops ${many ? 'the recordings' : 'the recording'}. What has been recorded is saved.`,
    };
    const r = win && !win.isDestroyed() ? await dialog.showMessageBox(win, opts) : await dialog.showMessageBox(opts);
    if (r.response !== 1) return false;
    await Promise.all(recRunning().map(r => r.stop().catch(() => {})));
    recQuitOk = true;
    return true;
  } finally { recAsking = false; }
}
// may a sound input be used? macOS asks the user the first time (and gives silence, not an error, to an app that
// was never allowed); Windows has a switch for all desktop apps
ipcMain.handle('rec:mic', async () => {
  try {
    const st = systemPreferences.getMediaAccessStatus('microphone');
    if (process.platform === 'darwin' && st === 'not-determined') return (await systemPreferences.askForMediaAccess('microphone')) ? 'granted' : 'denied';
    return st === 'denied' || st === 'restricted' ? 'denied' : 'granted';
  } catch { return 'granted'; }
});
// the Recorder's window is exactly as tall as what it shows (no empty space; only its width can be dragged)
ipcMain.on('rec:fit', (_e, h) => {
  try {
    if (!recWindow || recWindow.isDestroyed()) return;
    h = Math.round(+h) || 0;
    if (h < 120 || h > 1400) return;
    const [cw, ch] = recWindow.getContentSize();
    const frame = recWindow.getSize()[1] - ch;
    recWindow.setMaximumSize(900, 2000); recWindow.setMinimumSize(340, 120);
    if (ch !== h) recWindow.setContentSize(cw, h);
    recWindow.setMinimumSize(340, h + frame); recWindow.setMaximumSize(900, h + frame);
  } catch {}
});
ipcMain.handle('rec:info', () => ({ folder: recDir(), ...recorder.state() }));
ipcMain.handle('rec:start', (_e, o) => { recQuitOk = false; return recorder.start({ ...(o || {}), dir: recDir() }); });      // (a Mac keeps running when its window is closed: every recording is asked about anew)
ipcMain.on('rec:data', (_e, buf) => { try { recorder.write(Buffer.from(buf)); } catch {} });
ipcMain.handle('rec:stop', () => recorder.stop());
ipcMain.handle('rec:mark', (_e, name) => recorder.mark(name));
ipcMain.handle('rec:choose', async (e) => {
  const r = await dialog.showOpenDialog(BrowserWindow.fromWebContents(e.sender) || win, { title: 'Folder for recordings', defaultPath: recDir(), properties: ['openDirectory', 'createDirectory'] });
  if (!r.canceled && r.filePaths[0] && !restoring) { config.recFolder = r.filePaths[0]; saveConfigSoon(); }
  return recDir();
});
ipcMain.handle('rec:next', (_e, name) => recorder.next(name));       // (the recording goes on in a new file)
// how many bytes are free where a recorder writes (n: 0 to 2 — else the Recorder); null: it could not be found out
async function freeAt(dir) {
  const ask = async () => {
    for (let d = path.resolve(dir), i = 0; i < 40; i++) {           // (the folder may not be there yet: the nearest one above it)
      try { const s = await fsp.statfs(d); return s.bavail * s.bsize; } catch {}
      const up = path.dirname(d); if (up === d) return null; d = up;
    }
    return null;
  };
  return Promise.race([ask(), new Promise(r => setTimeout(() => r(null), 8000))]);
}
ipcMain.handle('rec:free', (_e, n) => freeAt(rack[n] ? rackDir(n) : recDir()));
ipcMain.handle('rack:info', () => rack.map((r, n) => ({ folder: rackDir(n), ...r.state() })));
ipcMain.handle('rack:start', (_e, n, o) => { if (!rack[n]) return { error: 'There is no such recorder' }; recQuitOk = false; return rack[n].start({ ...(o || {}), dir: rackDir(n) }); });
ipcMain.on('rack:data', (_e, n, buf) => { try { rack[n].write(Buffer.from(buf)); } catch {} });
ipcMain.handle('rack:next', (_e, n, name) => (rack[n] ? rack[n].next(name) : { error: 'There is no such recorder' }));
ipcMain.handle('rack:stop', (_e, n) => (rack[n] ? rack[n].stop() : { error: 'There is no such recorder' }));
ipcMain.handle('rack:choose', async (e, from) => {
  const r = await dialog.showOpenDialog(BrowserWindow.fromWebContents(e.sender) || win, { title: 'Folder for this recorder', defaultPath: String(from || '') || recDir(), properties: ['openDirectory', 'createDirectory'] });
  return !r.canceled && r.filePaths[0] ? r.filePaths[0] : '';
});
// (dir: chosen in its settings, not saved yet)
ipcMain.handle('rack:open', async (_e, n, dir) => {
  if (dir && fs.existsSync(dir) && fs.statSync(dir).isDirectory()) return shell.openPath(String(dir));
  const d = rackDir(n); await fsp.mkdir(d, { recursive: true }).catch(() => {}); return shell.openPath(d);
});
// (what the recorders did is in the schedule log too: when it was not watched, that is where it is looked for)
ipcMain.on('rec:log', (_e, line) => { try { schedLog && schedLog.write([String(line || '').slice(0, 300)]); } catch {} });
// what one sound card plays (Windows; sound-card.js): the window asks for a card by its name and gets its sound piece by piece
const { CardListener } = require('./sound-card');
const cards = new Map(); let cardNo = 0;
const cardsStop = () => { for (const c of cards.values()) c.stop(); cards.clear(); };
ipcMain.handle('card:open', async (_e, name) => {
  const id = ++cardNo, tell = (ch, x) => { if (win && !win.isDestroyed()) win.webContents.send(ch, id, x); };
  const c = new CardListener({ dir: userDir, onPiece: (b) => tell('card:data', b), onEnd: (why) => { cards.delete(id); tell('card:ended', why); } });
  cards.set(id, c);
  const r = await c.start(String(name || ''));
  if (!r.ok) cards.delete(id);
  return { ...r, id };
});
ipcMain.on('card:close', (_e, id) => { const c = cards.get(id); if (c) { cards.delete(id); c.stop(); } });
// while something is being recorded, the computer is asked not to go to sleep by itself (the screen may turn off)
let recAwakeId = null;
setInterval(() => {
  const on = recRunning().length > 0;
  if (on === (recAwakeId !== null)) return;
  if (on) { try { recAwakeId = powerSaveBlocker.start('prevent-app-suspension'); } catch {} }
  else { try { powerSaveBlocker.stop(recAwakeId); } catch {} recAwakeId = null; }
}, 5000);
ipcMain.handle('rec:open', async () => { const d = recDir(); await fsp.mkdir(d, { recursive: true }).catch(() => {}); return shell.openPath(d); });

// ---------- keep the computer awake (Settings › Running unattended — off until it is turned on) ----------
// config.keepAwake: { mode: 'off' | 'always' | 'hours', from: 'HH:MM' or 'HH:MM:SS', to: the same, screen: bool }. Windows / macOS
// are asked not to go to sleep while the player is open (the screen may still turn off, unless “screen” is on).
// A computer that is already asleep can't be woken by the player: the hours must begin while it is still awake.
let awakeId = null, awakeKind = '';
function awakeWanted(now = new Date()) {
  const k = config.keepAwake;
  if (!k || !k.mode || k.mode === 'off') return '';
  let on = k.mode === 'always';
  if (k.mode === 'hours') {
    const secs = (s) => { const m = /^(\d\d):(\d\d)(?::(\d\d))?$/.exec(String(s || '')); return m ? +m[1] * 3600 + +m[2] * 60 + +(m[3] || 0) : null; };
    const f = secs(k.from), t = secs(k.to), n = now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds();
    on = f !== null && t !== null && (f === t || (f < t ? n >= f && n < t : n >= f || n < t));       // (from 22:00 to 06:00: over midnight)
  }
  return on ? (k.screen ? 'prevent-display-sleep' : 'prevent-app-suspension') : '';
}
function awakeCheck() {
  const want = restoring ? '' : awakeWanted();
  if (want === awakeKind) return;
  if (awakeId !== null) { try { powerSaveBlocker.stop(awakeId); } catch {} awakeId = null; }
  if (want) { try { awakeId = powerSaveBlocker.start(want); } catch { awakeId = null; } }
  awakeKind = awakeId !== null ? want : '';
}
app.whenReady().then(() => { awakeCheck(); setInterval(awakeCheck, 1000); });
ipcMain.handle('awake:state', () => { awakeCheck(); return { on: awakeId !== null && powerSaveBlocker.isStarted(awakeId), screen: awakeKind === 'prevent-display-sleep' }; });

// ---------- silence at the start and end of a song (Settings › Playback — off until it is turned on; silence.js) ----------
// Measured once for each file (again when the file changes) and kept in a small file of its own.
const silence = require('./silence');
const silenceFile = path.join(userDir, 'silence.json');
let silenceMap = null, silenceTimer = null, silenceChain = Promise.resolve();
async function silenceLoad() {
  if (silenceMap) return silenceMap;
  try { silenceMap = new Map(Object.entries(JSON.parse(await fsp.readFile(silenceFile, 'utf8')))); } catch { silenceMap = new Map(); }
  return silenceMap;
}
async function silenceOf(p) {
  p = String(p || '');
  if (!p || /^[a-z][a-z0-9+.-]+:\/\//i.test(p) || !media.isAudio(p)) return null;
  const map = await silenceLoad();
  let st; try { st = await fsp.stat(p); } catch { return null; }
  const had = map.get(p);
  if (had && had.s === st.size && had.m === Math.round(st.mtimeMs)) return { a: had.a, b: had.b };
  // (one file at a time)
  const job = silenceChain.then(() => silence.analyse(p, media.run)).catch(() => null);
  silenceChain = job.then(() => {});
  const r = await job;
  if (!r) return null;
  if (map.size > 30000) map.delete(map.keys().next().value);
  map.set(p, { s: st.size, m: Math.round(st.mtimeMs), a: r.a, b: r.b });
  clearTimeout(silenceTimer);
  silenceTimer = setTimeout(() => writeFileSafe(silenceFile, JSON.stringify(Object.fromEntries(map))).catch(() => {}), 10000);
  return { a: r.a, b: r.b };
}
// the shape of a song, for the time bar (waves.js)
let waves = null;
ipcMain.handle('wave:get', (_e, p) => {
  p = String(p || '');
  if (!path.isAbsolute(p) || !media.MEDIA_EXTS.includes(path.extname(p).toLowerCase())) return null;
  if (!waves) waves = new (require('./waves')).Waves(path.join(userDir, 'Waveforms'), media.run);
  return waves.get(p);
});
// the last part of a song as plain sound (16 bit, two sides), cut exactly — for the crossfade (renderer/crossfade.js)
ipcMain.handle('tail:get', (_e, p, from, secs, rate) => new Promise((res) => {
  p = String(p || '');
  if (!path.isAbsolute(p) || !media.MEDIA_EXTS.includes(path.extname(p).toLowerCase())) { res(null); return; }
  from = Math.max(0, +from || 0); secs = Math.min(70, Math.max(1, +secs || 1)); rate = Math.min(192000, Math.max(8000, Math.round(+rate) || 48000));
  let c; const parts = [];
  try { c = media.run(['-hide_banner', '-nostats', '-loglevel', 'error', '-ss', from.toFixed(3), '-t', secs.toFixed(3), '-i', p, '-vn', '-sn', '-dn', '-ac', '2', '-ar', String(rate), '-f', 's16le', '-'], { probe: true }); } catch { res(null); return; }
  const timer = setTimeout(() => { parts.length = 0; try { c.kill(); } catch {} }, 8000);
  c.stderr.on('data', () => {});
  c.stdout.on('data', (d) => parts.push(d));
  c.on('error', () => { clearTimeout(timer); res(null); });
  c.on('close', () => { clearTimeout(timer); const b = Buffer.concat(parts); res(b.length > rate ? b : null); });
}));
ipcMain.handle('silence:get', (_e, p) => silenceOf(p));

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
        if (f && path.extname(f) && !isMedia(f)) return;   // ignore other files (folders have no extension)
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
ipcMain.handle('shortcuts:set', (_e, enabled) => applyGlobalShortcuts(enabled));
ipcMain.handle('shortcuts:state', () => shortcutState);

// ---------- playlists ----------
// By default playlists live inside the app's data folder (JSON).
// If the user picks a playlists folder, they are saved there as standard .m3u8 files
// (other players can open them, and any .m3u/.m3u8 put in that folder shows up in the app).
const safeName = (n) => String(n).replace(/[\\/:*?"<>|\u0000-\u001f\u007f]/g, '_').trim().slice(0, 100) || 'Playlist';
// The user's own playlists folder, when it can be reached. Asked without blocking — a folder on a NAS that is switched
// off would freeze the whole player (the scheduler too) for Windows' network timeout at each use — and the answer is
// kept for 20 s.
let plFolderSeen = { f: '', ok: false, at: 0 }, plFolderAsking = null;
async function userPlFolder() {
  const f = config.playlistFolder;
  if (!f) return null;
  if (plFolderSeen.f === f && Date.now() - plFolderSeen.at < 20000) return plFolderSeen.ok ? f : null;
  if (!plFolderAsking || plFolderAsking.f !== f) {
    const p = Promise.race([fsp.stat(f).then(st => st.isDirectory(), () => false), new Promise(r => setTimeout(() => r(false), 10000))])
      .then((ok) => { plFolderSeen = { f, ok, at: Date.now() }; if (plFolderAsking && plFolderAsking.p === p) plFolderAsking = null; return ok ? f : null; });
    plFolderAsking = { f, p };
  }
  return plFolderAsking.p;
}
const plFolderNow = () => (config.playlistFolder && plFolderSeen.f === config.playlistFolder && plFolderSeen.ok ? config.playlistFolder : null);   // (the last answer)
const isM3U = (f) => /\.m3u8?$/i.test(f);

// a time of day in a playlist file: pu=0700 — and its seconds, when it has some, beside it (pus=30: 07:00:30), so an
// older version of the player still reads the 07:00
const dayTimeOut = (k, t) => { const m = /^(\d\d):(\d\d)(?::(\d\d))?$/.exec(t || ''); return m ? `,${k}=${m[1]}${m[2]}${+m[3] ? `,${k}s=${m[3]}` : ''}` : ''; };
const dayTimeIn = (v, s) => {      // → 'HH:MM', or 'HH:MM:SS' when it has seconds; '' when it is none
  if (typeof v === 'number') v = v >= 0 ? String(v).padStart(4, '0').replace(/^(\d\d)(\d\d)$/, '$1:$2') + (s >= 1 && s <= 59 ? ':' + String(s).padStart(2, '0') : '') : '';
  return /^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/.test(v || '') ? v.replace(/^(\d\d:\d\d):00$/, '$1') : '';
};
// items are paths, or {path, name} (YouTube links keep their titles)

function m3uEntries(items) {
  return items.map(it => {
    const p = typeof it === 'string' ? it : it.path;
    const title = (typeof it === 'object' && it.name) || (fq.isFolderLine(p) ? path.basename((fq.parse(p) || {}).folder || '') || 'Folder'
      : isYtLink(p) ? 'YouTube' : path.basename(p, path.extname(p)));
    const tm = typeof it === 'object' && it && (it.cut || it.wait || it.stop || it.pf || it.pu || it.wu || it.wn) ? `#BKTIMING:cut=${Math.round(+it.cut || 0)},wait=${Math.round(+it.wait || 0)},stop=${it.stop ? 1 : 0},pf=${Math.round(+it.pf || 0)}${dayTimeOut('pu', it.pu)}${dayTimeOut('wu', it.wu)}${it.wn ? ',wn=1' : ''}${it.wf && typeof it.wf !== 'string' ? ',wf=1' : ''}\n${typeof it.wf === 'string' ? `#BKWAITFILL:${it.wf.replace(/[\r\n]+/g, ' ')}\n` : ''}` : '';
    return `#EXTINF:-1,${String(title).replace(/[\r\n]+/g, ' ')}\n${tm}${p}`;
  }).join('\n');
}
function m3uText(name, items) {
  // (a line break in a name — the phone remote can send one — would add lines of its own to the file)
  return '#EXTM3U\n#PLAYLIST:' + String(name).replace(/[\u0000-\u001f\u007f]+/g, ' ') + '\n' + m3uEntries(items) + '\n';
}
// a song's own timing kept in a playlist: { cut, wait } seconds (cut -1: always the whole song)
function withTiming(t, tm) {
  if (!t || !tm) return t;
  const c = Math.round(+tm.cut), w = Math.round(+tm.wait);
  if (c === -1 || (c >= 5 && c <= 36000)) t.cut = c;
  if (w >= 1 && w <= 36000) t.waitAfter = w;
  else if (+tm.stop) t.stopAfter = true;
  const pf = Math.round(+tm.pf); if (t.kind === 'folder' && pf >= 5 && pf <= 36000) t.playFor = pf;
  // until a time of day: 'HH:MM' or 'HH:MM:SS' (in a playlist file: pu=HHMM, pus=SS — 00:00 is pu=0000)
  const pu = dayTimeIn(tm.pu, tm.pus);
  if (t.kind === 'folder' && pu) { t.playUntil = pu; delete t.playFor; }
  // a wait until a time of day, in place of a wait for a length of time (in a playlist file: wu=HHMM, wus=SS)
  const wu = dayTimeIn(tm.wu, tm.wus);
  if (wu) { t.waitUntil = wu; delete t.waitAfter; delete t.stopAfter; }
  else if (+tm.wn) { t.waitNext = true; delete t.waitAfter; delete t.stopAfter; }        // (a wait until the next song's set time)
  if (tm.wf && (t.waitAfter || t.waitUntil || t.waitNext)) t.waitFill = typeof tm.wf === 'string' && !/^\d$/.test(tm.wf) ? tm.wf : '*';      // (music plays in it: a folder, or the default folder)
  return t;
}
// a playlist file's text: UTF-8 — or, a file another program saved in the Windows code page (names with accents
// would be lost), read as that
function m3uDecode(buf) {
  if (buf[0] === 0xff && buf[1] === 0xfe) return new TextDecoder('utf-16le').decode(buf);
  try { return new TextDecoder('utf-8', { fatal: true }).decode(buf); } catch {}
  try { return new TextDecoder('windows-1252').decode(buf); } catch { return buf.toString('latin1'); }
}
async function readM3U(file) {
  const base = path.dirname(file);
  const all = m3uDecode(await fsp.readFile(file)).replace(/^﻿/, '').split(/\r?\n/).map(l => l.trim()).filter(Boolean);
  const tracks = [];
  let title = '', count = 0, timing = null;
  for (let l of all) {
    if (l.startsWith('#BKTIMING:')) { timing = {}; for (const [k, v] of l.slice(10).split(',').map(x => x.split('='))) timing[k.trim()] = +v; continue; }   // (BK Audio Player: the song's own timing)
    if (l.startsWith('#BKWAITFILL:')) { if (timing) timing.wf = l.slice(12); continue; }      // (… and the folder whose music plays in its wait)
    if (l.startsWith('#')) { const m = /^#EXTINF:[^,]*,(.*)$/.exec(l); if (m) title = m[1].trim(); continue; }
    count++;
    const tm = timing; timing = null;
    const out = { push: (t) => tracks.push(withTiming(t, tm)) };
    const yt = YT_WATCH.exec(l);
    if (yt) { out.push(ytTrack(yt[1], title === 'YouTube' ? '' : title)); title = ''; continue; }
    // a YouTube live channel (its live page): played as what the channel streams live then
    if (YT_LIVE_PAGE.test(l)) { out.push(channelTrack(l, title === 'YouTube' ? '' : title)); title = ''; continue; }
    if (fq.isFolderLine(l)) { const t = fq.folderTrack(l, title); if (t) out.push(t); title = ''; continue; }      // a folder entry
    title = '';
    if (l.startsWith('file://')) { try { l = require('url').fileURLToPath(l); } catch { continue; } }
    const p = path.resolve(base, l);      // (a line without a drive — \Music\a.mp3 — is on the playlist's own drive)
    try { await fsp.access(p); if (isMedia(p)) out.push(makeTrack(p)); } catch {}
  }
  await media.markVideos(tracks);
  return { tracks, missing: count - tracks.length, count };
}
async function m3uFileFor(folder, name) {
  for (const ext of ['.m3u8', '.m3u']) {
    const f = path.join(folder, safeName(name) + ext);
    try { await fsp.access(f); return f; } catch {}
  }
  // name may differ from the file name (e.g. made by another program)
  for (const f of await fsp.readdir(folder)) if (isM3U(f) && path.basename(f, path.extname(f)) === name) return path.join(folder, f);
  return null;
}

async function listPlaylists() {
  const folder = await userPlFolder();
  const list = [];
  if (folder) {
    for (const f of await fsp.readdir(folder).catch(() => [])) {
      if (!isM3U(f)) continue;
      const full = path.join(folder, f);
      try {
        const st = await fsp.stat(full);
        const n = (await fsp.readFile(full, 'utf8')).split(/\r?\n/).filter(l => l.trim() && !l.trim().startsWith('#')).length;
        list.push({ name: path.basename(f, path.extname(f)), count: n, saved: st.mtimeMs });
      } catch {}
    }
  } else {
    await fsp.mkdir(playlistDir, { recursive: true });
    for (const f of (await fsp.readdir(playlistDir)).filter(f => f.endsWith('.json'))) {
      try {
        const d = JSON.parse(await fsp.readFile(path.join(playlistDir, f), 'utf8'));
        list.push({ name: d.name || f.slice(0, -5), count: (d.paths || []).length, saved: d.saved || 0 });
      } catch {}
    }
  }
  return list.sort((a, b) => b.saved - a.saved);
}
ipcMain.handle('playlists:list', async () => {
  const list = await listPlaylists();
  syncShellPlaylists(list);                  // a playlist file may have been added or removed outside the app
  return list;
});

// add songs to a saved playlist (made if it doesn't exist yet); songs already in it are left out
const pathKey = (p) => (isYtLink(p) || fq.isFolderLine(p) ? p : process.platform === 'win32' ? path.resolve(p).toLowerCase() : path.resolve(p));
async function addToPlaylist(name, items) {
  name = String(name || '').trim();
  if (!name) throw new Error('the playlist has no name');
  const itemPath = (it) => (typeof it === 'string' ? it : it.path);
  const seen = new Set();
  const newOnes = (have) => items.filter(it => {
    const k = pathKey(itemPath(it));
    if (have.has(k) || seen.has(k)) return false;
    seen.add(k); return true;
  });
  const folder = await userPlFolder();
  let created = false, add;
  if (folder) {
    const f = await m3uFileFor(folder, name);
    if (!f) {
      created = true; add = newOnes(new Set());
      await writeFileSafe(path.join(folder, safeName(name) + '.m3u8'), m3uText(name, add));
    } else {
      const buf = await fsp.readFile(f);
      const text = m3uDecode(buf).replace(/^\ufeff/, '');
      const base = path.dirname(f), have = new Set();
      for (let l of text.split(/\r?\n/)) {
        l = l.trim();
        if (!l || l.startsWith('#')) continue;
        if (l.startsWith('file://')) { try { l = require('url').fileURLToPath(l); } catch { continue; } }
        have.add(pathKey(isYtLink(l) || fq.isFolderLine(l) || path.isAbsolute(l) ? l : path.resolve(base, l)));
      }
      add = newOnes(have);
      if (add.length) {
        const more = (text && !text.endsWith('\n') ? '\n' : '') + m3uEntries(add) + '\n';
        // a file in the Windows code page can't just be added to (two encodings in one file lose names): all of it is
        // written again, as UTF-8
        if (isUtf8(buf)) await fsp.appendFile(f, more, 'utf8');
        else await writeFileSafe(f, '\ufeff' + text + more);
      }
    }
  } else {
    const file = path.join(playlistDir, safeName(name) + '.json');
    let raw = null;
    try { raw = await fsp.readFile(file, 'utf8'); } catch (e) { if (e.code !== 'ENOENT') throw e; }
    const d = raw === null ? { name, paths: [], names: {} } : JSON.parse(raw);   // a damaged file is not overwritten
    created = raw === null;
    d.paths = d.paths || []; d.names = d.names || {};
    add = newOnes(new Set(d.paths.map(pathKey)));
    for (const it of add) {
      const p = itemPath(it);
      d.paths.push(p);
      if (typeof it === 'object' && it.name && isYtLink(p)) d.names[p] = it.name;
      if (typeof it === 'object' && it && (it.cut || it.wait || it.stop || it.pf || it.pu || it.wu || it.wn)) {   // (its timing, as playlists:save keeps it)
        d.timing = d.timing || {};
        d.timing[d.paths.length - 1] = { ...(it.cut ? { cut: it.cut } : {}), ...(it.wait ? { wait: it.wait } : {}), ...(it.stop ? { stop: 1 } : {}), ...(it.pf ? { pf: it.pf } : {}), ...(it.pu ? { pu: it.pu } : {}), ...(it.wu ? { wu: it.wu } : {}), ...(it.wn ? { wn: 1 } : {}), ...(it.wf ? { wf: typeof it.wf === 'string' ? it.wf.slice(0, 1000) : 1 } : {}) };
      }
    }
    d.saved = Date.now();
    await fsp.mkdir(playlistDir, { recursive: true });
    await writeFileSafe(file, JSON.stringify(d, null, 2));
  }
  if (created) syncShellPlaylists();
  return { name, added: add.length, already: items.length - add.length, created };
}
ipcMain.handle('playlists:add', (_e, name, items) => addToPlaylist(name, items));

ipcMain.handle('playlists:save', async (_e, name, paths) => {
  const folder = await userPlFolder();
  if (folder) {
    // (a playlist made by another program — Name.m3u — is saved to its own file: a second one would show it twice)
    const own = await m3uFileFor(folder, name).catch(() => null);
    await writeFileSafe(own || path.join(folder, safeName(name) + '.m3u8'), m3uText(name, paths));
  } else {
    await fsp.mkdir(playlistDir, { recursive: true });
    const names = {};
    for (const it of paths) if (typeof it === 'object' && it && isYtLink(it.path) && it.name) names[it.path] = it.name;
    const list = paths.map(it => (typeof it === 'string' ? it : it.path));
    const timing = {};
    paths.forEach((it, k) => { if (typeof it === 'object' && it && (it.cut || it.wait || it.stop || it.pf || it.pu || it.wu || it.wn)) timing[k] = { ...(it.cut ? { cut: it.cut } : {}), ...(it.wait ? { wait: it.wait } : {}), ...(it.stop ? { stop: 1 } : {}), ...(it.pf ? { pf: it.pf } : {}), ...(it.pu ? { pu: it.pu } : {}), ...(it.wu ? { wu: it.wu } : {}), ...(it.wn ? { wn: 1 } : {}), ...(it.wf ? { wf: typeof it.wf === 'string' ? it.wf.slice(0, 1000) : 1 } : {}) }; });
    await writeFileSafe(path.join(playlistDir, safeName(name) + '.json'), JSON.stringify({ name, saved: Date.now(), paths: list, names, ...(Object.keys(timing).length ? { timing } : {}) }, null, 2));
  }
  syncShellPlaylists();
  return true;
});
ipcMain.handle('playlists:load', async (_e, name) => {
  const folder = await userPlFolder();
  if (folder) {
    const f = await m3uFileFor(folder, name);
    if (!f) return { tracks: [], missing: 0 };
    const r = await readM3U(f);
    return { tracks: r.tracks, missing: r.missing };
  }
  const d = JSON.parse(await fsp.readFile(path.join(playlistDir, safeName(name) + '.json'), 'utf8'));
  const tracks = [];
  const names = d.names || {}, timing = d.timing || {};
  for (const [k, p] of (d.paths || []).entries()) {
    const out = { push: (t) => tracks.push(withTiming(t, timing[k])) };
    const yt = YT_WATCH.exec(p);
    if (yt) { out.push(ytTrack(yt[1], names[p])); continue; }
    if (YT_LIVE_PAGE.test(p)) { out.push(channelTrack(p, names[p])); continue; }      // a YouTube live channel
    if (fq.isFolderLine(p)) { const t = fq.folderTrack(p, names[p]); if (t) out.push(t); continue; }      // a folder entry
    try { await fsp.access(p); out.push(makeTrack(p)); } catch {}
  }
  await media.markVideos(tracks);
  return { tracks, missing: (d.paths || []).length - tracks.length };
});
// ---------- the clock: checked with internet time (NTP) ----------
// One NTP question to a time server: how far this computer's clock is off (ms; + means the clock is behind).
function ntpOffset(host, timeout = 3000) {
  const dgram = require('dgram');
  return new Promise((resolve, reject) => {
    const sock = dgram.createSocket('udp4');
    const msg = Buffer.alloc(48); msg[0] = 0x1B;            // (client, version 3)
    let t1 = 0, done = false;
    const end = (fn) => { if (done) return; done = true; clearTimeout(timer); try { sock.close(); } catch {} fn(); };
    const timer = setTimeout(() => end(() => reject(new Error('no answer'))), timeout);
    sock.on('error', (e) => end(() => reject(e)));
    sock.on('message', (m) => {
      const t4 = Date.now();
      if (m.length < 48) return end(() => reject(new Error('bad answer')));
      const ts = (o) => (m.readUInt32BE(o) - 2208988800) * 1000 + m.readUInt32BE(o + 4) * 1000 / 0x100000000;
      const t2 = ts(32), t3 = ts(40);
      if (!(t3 > 0)) return end(() => reject(new Error('bad answer')));
      end(() => resolve({ offset: ((t2 - t1) + (t3 - t4)) / 2, delay: (t4 - t1) - (t3 - t2), host }));
    });
    t1 = Date.now();
    sock.send(msg, 0, 48, 123, host, (e) => { if (e) end(() => reject(e)); });
  });
}
ipcMain.handle('clock:check', async () => {
  for (const h of ['time.windows.com', 'time.google.com', 'pool.ntp.org']) {
    try { return { ok: true, ...(await ntpOffset(h)) }; } catch {}
  }
  return { ok: false, error: 'No internet time server answered — is the computer online?' };
});
// set Windows' clock right: moved by the difference (Windows asks for permission first)
ipcMain.handle('clock:fix', async (_e, offsetMs) => {
  if (process.platform !== 'win32') return { ok: false, error: 'Set the clock in the system settings' };
  const ms = Math.round(+offsetMs);
  if (!Number.isFinite(ms) || Math.abs(ms) > 400 * 86400000) return { ok: false, error: 'The difference is not right' };
  const inner = `Set-Date -Adjust ([TimeSpan]::FromMilliseconds(${ms}))`;
  const cmd = `try { Start-Process powershell -Verb RunAs -Wait -WindowStyle Hidden -ArgumentList '-NoProfile','-Command','${inner}' -ErrorAction Stop } catch { exit 1 }`;
  return new Promise((res) => require('child_process').execFile('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', cmd], { windowsHide: true },
    (err) => res(err ? { ok: false, error: 'The clock was not changed (Windows’ permission was not given)' } : { ok: true })));
});
// a yes / no question in the system's own dialog (e.g. before deleting a playlist)
ipcMain.handle('dialog:confirm', async (e, o = {}) => {
  const parent = BrowserWindow.fromWebContents(e.sender) || win;
  const r = await dialog.showMessageBox(parent, {
    type: 'question', buttons: [String(o.ok || 'OK'), 'Cancel'], defaultId: 1, cancelId: 1, noLink: true,
    message: String(o.message || ''), detail: o.detail ? String(o.detail) : undefined,
  });
  return r.response === 0;
});
ipcMain.handle('playlists:delete', async (_e, name) => {
  const folder = await userPlFolder();
  if (folder) {
    const f = await m3uFileFor(folder, name);
    if (f) { try { await shell.trashItem(f); } catch { await fsp.unlink(f).catch(() => {}); } }   // to the Recycle Bin / Trash
  } else {
    await fsp.unlink(path.join(playlistDir, safeName(name) + '.json')).catch(() => {});
  }
  syncShellPlaylists();
  return true;
});
// where playlists are kept
ipcMain.handle('playlists:folder', async () => ({ folder: await userPlFolder(), appFolder: playlistDir }));
ipcMain.handle('playlists:chooseFolder', async () => {
  const r = await dialog.showOpenDialog(win, {
    title: 'Choose a folder for your playlists', properties: ['openDirectory', 'createDirectory'],
    defaultPath: config.playlistFolder || app.getPath('music'),
  });
  if (r.canceled || !r.filePaths[0]) return null;
  const folder = r.filePaths[0];
  // copy the playlists saved so far into the new folder (existing files there are left alone)
  let copied = 0;
  await fsp.mkdir(playlistDir, { recursive: true });
  for (const f of (await fsp.readdir(playlistDir).catch(() => [])).filter(f => f.endsWith('.json'))) {
    try {
      const d = JSON.parse(await fsp.readFile(path.join(playlistDir, f), 'utf8'));
      const name = d.name || f.slice(0, -5);
      const target = path.join(folder, safeName(name) + '.m3u8');
      const items = (d.paths || []).map((p, k) => ({ path: p, ...(d.names && d.names[p] ? { name: d.names[p] } : {}), ...((d.timing && d.timing[k]) || {}) }));   // (names and timing go along)
      if (!fs.existsSync(target)) { await fsp.writeFile(target, m3uText(name, items), 'utf8'); copied++; }
    } catch {}
  }
  config.playlistFolder = folder; saveConfigSoon();
  syncShellPlaylists();
  return { folder, copied };
});
ipcMain.handle('playlists:useAppFolder', () => { config.playlistFolder = null; saveConfigSoon(); syncShellPlaylists(); return true; });
ipcMain.handle('playlists:openFolder', async () => shell.openPath((await userPlFolder()) || playlistDir));

// save any list of songs as an .m3u8 file wherever the user wants
ipcMain.handle('m3u:export', async (_e, paths, suggested) => {
  const r = await dialog.showSaveDialog(win, {
    title: 'Save as playlist file',
    defaultPath: path.join((await userPlFolder()) || app.getPath('music'), safeName(suggested || 'Playlist') + '.m3u8'),
    filters: [{ name: 'M3U Playlist', extensions: ['m3u8', 'm3u'] }],
  });
  if (r.canceled || !r.filePath) return null;
  await fsp.writeFile(r.filePath, m3uText(suggested || path.basename(r.filePath, path.extname(r.filePath)), paths), 'utf8');
  return r.filePath;
});
ipcMain.handle('m3u:import', async () => {
  const r = await dialog.showOpenDialog(win, {
    title: 'Open playlist file', properties: ['openFile'],
    defaultPath: (await userPlFolder()) || app.getPath('music'),
    filters: [{ name: 'M3U Playlist', extensions: ['m3u8', 'm3u'] }],
  });
  if (r.canceled || !r.filePaths[0]) return null;
  const file = r.filePaths[0];
  const res = await readM3U(file);
  return { name: path.basename(file, path.extname(file)), tracks: res.tracks, missing: res.missing };
});

// ---------- command line: right-click menu actions, "Open with", files dropped on the shortcut ----------
//   --ap-add-folder=PATH  add a folder to the library
//   --ap-queue=PATH       add an audio file to the end of the queue
//   --ap-play=PATH        play an audio file now
//   --ap-playlist=HEX:PATH   add an audio file to a saved playlist (name as UTF-8 hex; Windows submenu)
//   --ap-pick-playlist=PATH  ask in the app which playlist to add it to
//   plain PATH            folder → library, audio file → play
const shellMenu = require('./shell-integration');
const FLAGS = [['--ap-add-folder=', 'folders'], ['--ap-queue=', 'queue'], ['--ap-play=', 'play'], ['--ap-pick-playlist=', 'pick']];
const PL_FLAG = '--ap-playlist=';
const noActions = () => ({ folders: [], queue: [], play: [], pick: [], toPlaylist: [] });
function normPath(p) {
  p = String(p || '').trim().replace(/^"+|"+$/g, '');
  if (!p) return null;
  p = path.resolve(p);                       // also turns "I:\." into "I:\"
  return fs.existsSync(p) ? p : null;
}
function parseArgs(argv) {
  const out = noActions();
  const appDir = path.resolve(app.getAppPath());
  for (const raw of argv || []) {
    const a = String(raw || '');
    if (a.toLowerCase().startsWith(PL_FLAG)) {
      const m = /^([0-9a-f]+):(.+)$/i.exec(a.slice(PL_FLAG.length));
      const name = m && m[1].length % 2 === 0 ? Buffer.from(m[1], 'hex').toString('utf8').trim() : '';
      const p = m && normPath(m[2]);
      if (name && p && isMedia(p)) out.toPlaylist.push({ name, path: p });
      continue;
    }
    const flag = FLAGS.find(([f]) => a.toLowerCase().startsWith(f));
    if (flag) { const p = normPath(a.slice(flag[0].length)); if (p) out[flag[1]].push(p); continue; }
    if (a.startsWith('-')) continue;           // other switches
    const p = normPath(a);
    if (!p || p === appDir) continue;          // ignore the app's own folder (development runs)
    try {
      const st = fs.statSync(p);
      if (st.isDirectory()) out.folders.push(p);
      else if (st.isFile() && isMedia(p)) out.play.push(p);
    } catch {}
  }
  out.queue = out.queue.filter(isMedia);
  out.play = out.play.filter(isMedia);
  out.pick = out.pick.filter(isMedia);
  return out;
}
// Explorer starts one copy per selected file — collect them for a moment, then send together
let pendingActions = noActions();
let actionTimer = null;
function queueActions(a) {
  for (const k of Object.keys(pendingActions)) pendingActions[k].push(...(a[k] || []));
  if (!Object.values(pendingActions).some(v => v.length)) return;
  clearTimeout(actionTimer);
  actionTimer = setTimeout(flushActions, 400);
}
async function flushActions() {
  if (!win || win.isDestroyed() || win.webContents.isLoading()) { actionTimer = setTimeout(flushActions, 500); return; }
  const a = pendingActions;
  pendingActions = noActions();
  const uniq = (arr) => [...new Set(arr)];
  const tracks = (paths) => media.markVideos(uniq(paths).map(p => makeTrack(p)));
  // songs for a saved playlist are written here; the window only says what happened
  const byName = new Map();
  for (const { name, path: p } of a.toPlaylist) { if (!byName.has(name)) byName.set(name, []); byName.get(name).push(p); }
  const playlists = [];
  for (const [name, paths] of byName) {
    try { playlists.push(await addToPlaylist(name, uniq(paths))); } catch (e) { playlists.push({ name, error: String(e.message || e) }); }
  }
  const [queue, play, pick] = await Promise.all([tracks(a.queue), tracks(a.play), tracks(a.pick)]);
  if (win && !win.isDestroyed()) win.webContents.send('shell-actions', { folders: uniq(a.folders), queue, play, pick, playlists });
}

// The Windows right-click menu lists the saved playlists, so it is written again when they change.
let shellMenuShown = null;   // what the submenu shows now
async function applyShellMenu(on) {
  if (!on) { shellMenuShown = null; return shellMenu.setShellMenu(false); }
  const names = (await listPlaylists().catch(() => [])).map(p => p.name);
  shellMenuShown = JSON.stringify(shellMenu.playlistMenuItems(names));
  return shellMenu.setShellMenu(true, names);
}
async function syncShellPlaylists(list) {
  if (process.platform !== 'win32' || config.shellMenu === false || !shellMenu.supported()) return;
  const names = (list || await listPlaylists().catch(() => [])).map(p => p.name);
  if (JSON.stringify(shellMenu.playlistMenuItems(names)) === shellMenuShown) return;
  shellMenuShown = JSON.stringify(shellMenu.playlistMenuItems(names));
  shellMenu.setShellMenu(true, names);
}

// installer runs "BK Audio Player.exe --ap-register-menu" once so the menu works straight after setup
if (process.argv.includes('--ap-register-menu')) {
  app.whenReady().then(async () => {
    loadConfig();
    if (config.shellMenu !== false) await applyShellMenu(true);
    app.exit(0);
  });
  return;
}

// ---------- only one copy of the app; extra launches hand their arguments to it ----------
if (!app.requestSingleInstanceLock()) {
  // Portable: this launch was unpacked into the same temporary folder as the running player, and its launcher empties
  // that folder as soon as we end — so wait, doing nothing, until the running player has closed (its lockfile goes)
  if (process.platform === 'win32' && portableExe) {
    const nap = new Int32Array(new SharedArrayBuffer(4));
    while (fs.existsSync(path.join(userDir, 'lockfile'))) Atomics.wait(nap, 0, 0, 1000);
  }
  app.quit();
  return;
}
// macOS: the app keeps running with its window closed — opening a file then brings the window back
function ensureWindow() {
  if (!app.isReady()) return;          // the window is made at start-up
  if (win && !win.isDestroyed()) return;
  if (BrowserWindow.getAllWindows().length === 0) createWindow();
}
app.on('second-instance', (_e, argv) => {
  ensureWindow();
  if (win && !win.isDestroyed()) { if (win.isMinimized()) win.restore(); win.show(); win.focus(); }
  queueActions(parseArgs(argv.slice(1)));
});
app.on('open-file', (e, p) => {   // macOS: "Open with", files dropped on the Dock icon
  e.preventDefault();
  try { queueActions(fs.statSync(p).isDirectory() ? { folders: [p] } : { play: [p] }); } catch {}
  ensureWindow();
});
queueActions(parseArgs(process.argv.slice(1)));

// ---------- new versions (see updater.js) ----------
const updater = require('./updater');
ipcMain.handle('update:get', () => ({ ...updater.info(), on: config.autoUpdate !== false }));
ipcMain.handle('update:set', (_e, on) => { config.autoUpdate = !!on; saveConfigSoon(); updater.schedule(!!on); return true; });
ipcMain.handle('update:check', () => updater.check());
ipcMain.handle('update:install', async () => {
  // a recording is running: asked first — the installer is started before the app could ask, and would end it
  if (updater.canRestart() && !(await recConfirmQuit())) return false;
  exitOk = true;                                    // (it starts again by itself: the exit protection is not for this)
  const installing = updater.install();
  if (!installing) exitOk = false;
  // "Restart and update" while a song plays: the new version carries on playing it
  if (installing) { config.resumeAfterUpdate = true; writeConfigNow(); }
  return installing;
});

ipcMain.handle('shellmenu:get', () => ({ supported: shellMenu.supported(), on: config.shellMenu !== false, platform: process.platform }));
ipcMain.handle('shellmenu:set', async (_e, on) => {
  config.shellMenu = !!on; saveConfigSoon();
  return applyShellMenu(!!on);
});

// ---------- app lifecycle ----------
app.whenReady().then(() => {
  loadConfig();
  // no menu bar on Windows/Linux (keeps Ctrl +/- free for the app's own interface size)
  if (process.platform !== 'darwin') Menu.setApplicationMenu(null);

  // allow the page to see audio output device names and switch sound cards (and paste links); what an audio
  // player never needs is refused
  const DENIED = new Set(['openExternal', 'geolocation', 'notifications', 'midi', 'midiSysex', 'hid', 'serial', 'usb',
    'display-capture', 'idle-detection', 'pointerLock', 'keyboardLock', 'fileSystem', 'mediaKeySystem', 'storage-access',
    'top-level-storage-access', 'bluetooth']);
  session.defaultSession.setPermissionCheckHandler((_wc, permission) => !DENIED.has(permission));
  session.defaultSession.setPermissionRequestHandler((_wc, permission, cb) => cb(!DENIED.has(permission)));

  // a live broadcast whose channel is known (Settings › YouTube, a channel's live page) that is over — YouTube then
  // gives its recording, or makes it private — is not played as a recording: the window follows the channel to
  // what it streams live now (renderer: liveReconnect)
  const ytForMedia = Object.create(youtube);
  ytForMedia.stream = async (id) => {
    const s = await youtube.stream(id);
    const i = config.ytInfo && config.ytInfo[id];
    if (!s.live && i && i.l && i.h) { youtube.invalidate(id); throw new Error('This live broadcast has ended'); }
    return s;
  };
  media.handleProtocol(ytForMedia);
  makeScheduler();
  createWindow();
  applyGlobalShortcuts(config.globalShortcuts !== false);
  // the YouTube tool is checked for a new version once a day — also while the app stays open for days
  youtube.autoUpdate();
  setInterval(() => youtube.autoUpdate(), 6 * 3600000);
  youtube.scheduleNas(20000);          // songs still waiting for the NAS folder (Settings › YouTube) from last time
  // Scheduler: starts once the window is ready to play what is due
  win.webContents.once('did-finish-load', () => setTimeout(() => scheduler.start(), 2500));
  if (config.shellMenu !== false) setTimeout(() => applyShellMenu(true), 3000);
  updater.start((st) => { if (win && !win.isDestroyed()) win.webContents.send('update:state', st); }, config.autoUpdate !== false);
  if (config.remote && config.remote.on) {
    const r = remoteConfig();
    remote.start({ port: r.port, lan: !!r.lan, key: r.key }, remoteSend, remoteAsk);
  }

  // macOS: clicking the Dock icon (or opening the app again) shows the main window, also after the mini player hid it
  app.on('activate', () => {
    if (!win || win.isDestroyed()) { if (BrowserWindow.getAllWindows().length === 0) createWindow(); return; }
    if (win.isMinimized()) win.restore();
    if (!win.isVisible()) win.show();
  });
});

app.on('before-quit', writeConfigNow);
// (quitting another way — the tray, the keyboard, a new version being put in place — asks the same)
app.on('before-quit', (e) => {
  if (quitReady()) return;
  e.preventDefault();
  quitAsk().then((ok) => { if (ok) app.quit(); });
});
// (what the window saved while it was closing comes after before-quit: written here, or the last changes are lost)
app.on('will-quit', () => { writeConfigNow(); globalShortcut.unregisterAll(); remote.stop(); media.killAll(); try { youtube.killAll(); } catch {} for (const r of allRecorders()) { try { r.end(); } catch {} } try { cardsStop(); } catch {} });
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
// (a Mac that shuts down or logs out: exit protection does not hold it up — on Windows the window is told, above)
app.whenReady().then(() => { if (process.platform !== 'win32') powerMonitor.on('shutdown', () => { exitOk = true; setTimeout(() => { exitOk = false; }, 60000).unref(); }); });
// the now-playing file: no song name is left in it when the player closes
app.on('will-quit', () => { const n = config.nowOut; if (n && n.on && path.isAbsolute(String(n.file || '')) && /\.txt$/i.test(n.file)) { try { fs.writeFileSync(n.file, String(n.idle || '').slice(0, 2000), 'utf8'); } catch {} } });
