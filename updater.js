// BK Audio Player — new versions
//
// New versions are published on the public repository BK-Audio-Player-Releases (build.publish in package.json;
// the build writes it into the app as app-update.yml).
//   Windows, installed copy: electron-updater downloads a new version in the background and installs it
//     when the app closes, or at once with "Restart and update".
//   Mac: the app updates itself without a paid Apple signature (macUpdater below): it downloads the .dmg named in
//     latest-mac.yml on the release, checks it, copies the app out of it, and when the app quits a small script puts
//     the new app in place of this one ("Restart and update" also starts it again). macOS's own way (Squirrel,
//     used by electron-updater) only accepts apps signed with a paid Apple ID.
//   Windows portable copy, and a Mac copy that can't replace itself (not in a folder this Mac user may change,
//     or started straight from the .dmg / Downloads): the app only says that a new version is out and opens its
//     download page.
// Checks run 15 s after the start and then every 6 hours, unless switched off in Settings.
// A new version is only installed by itself when latest.yml / latest-mac.yml carries the project's signature
// (update-key.js) and the downloaded installer matches the checksum in it; otherwise it is only offered as a
// download page.

const { app, net, shell } = require('electron');
const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const { execFile, spawn } = require('child_process');
const updateKey = require('./update-key');

const OWNER = 'bksrinivasvizag', REPO = 'BK-Audio-Player-Releases';
const BASE = `https://github.com/${OWNER}/${REPO}`;
const PAGE = `${BASE}/releases/latest`;
const FIRST_CHECK = 15 * 1000, EVERY = 6 * 60 * 60 * 1000;

const isPortable = () => !!process.env.PORTABLE_EXECUTABLE_DIR;
const canInstall = () => app.isPackaged && process.platform === 'win32' && !isPortable();

// status: idle | checking | none | downloading | ready | available | error
// failed (with error): 'check' | 'download' | 'install'
let state = { status: 'idle', version: null, percent: 0, error: null, failed: null };
let send = () => {};
let timer = null;
const set = (s) => { state = { ...state, ...s }; send(info()); };
const info = () => ({ ...state, current: app.getVersion(), mode: canInstall() || macCan() ? 'install' : 'download',
  reason: macFailed ? 'failed' : (macMode().reason || null), lastFailure: macFailed, supported: app.isPackaged });

// is version a newer than b? ("1.5.10" is newer than "1.5.9")
function newer(a, b) {
  const pa = String(a).replace(/^v/, '').split('.').map(n => parseInt(n, 10) || 0);
  const pb = String(b).replace(/^v/, '').split('.').map(n => parseInt(n, 10) || 0);
  for (let i = 0; i < 3; i++) if ((pa[i] || 0) !== (pb[i] || 0)) return (pa[i] || 0) > (pb[i] || 0);
  return false;
}
function shortError(e) {
  const m = String((e && e.message) || e || '');
  if (/ENOTFOUND|EAI_AGAIN|ERR_INTERNET_DISCONNECTED|ERR_NAME_NOT_RESOLVED|ECONNREFUSED|ETIMEDOUT|ERR_CONNECTION|ERR_NETWORK_CHANGED|ERR_TIMED_OUT/i.test(m)) return 'no internet connection';
  if (/\b404\b|no release|No published versions|Cannot find latest/i.test(m)) return 'no published version found';
  if (/ENOSPC/i.test(m)) return 'the disk is full';
  return m.split('\n')[0].slice(0, 160) || 'unknown problem';
}

// the update file of the latest release (latest.yml / latest-mac.yml), only when it carries the project's signature:
// { version, files } — or null when the release has no signature, or one that doesn't match
async function signedYml(name) {
  const text = await getText(`${BASE}/releases/latest/download/${name}`);
  let sig = '';
  try { sig = await getText(`${BASE}/releases/latest/download/${name}.sig`); } catch (e) { if (!/HTTP 404/.test(e.message)) throw e; }
  if (!sig || !updateKey.verify(text, sig)) return { yml: parseMacYml(text), signed: false };
  return { yml: parseMacYml(text), signed: true };
}
function sha512File(file) {
  return new Promise((resolve, reject) => {
    const h = crypto.createHash('sha512');
    fs.createReadStream(file).on('data', d => h.update(d)).on('end', () => resolve(h.digest('base64'))).on('error', reject);
  });
}

// Windows installed copy: electron-updater (reads app-update.yml written by the build). It downloads by itself;
// the installer is only run (on quit, or "Restart and update") after it was checked against the signed latest.yml.
let updater = null;
let verified = false;
let held = false;       // see holdInstall()
function nsisUpdater() {
  if (updater) return updater;
  updater = require('electron-updater').autoUpdater;
  updater.autoDownload = true;
  updater.autoInstallOnAppQuit = false;       // switched on below, once the download is checked
  updater.logger = null;
  updater.on('checking-for-update', () => set({ status: 'checking', error: null, failed: null }));
  updater.on('update-not-available', () => set({ status: 'none' }));
  updater.on('update-available', (i) => { verified = false; set({ status: 'downloading', version: i.version, percent: 0 }); });
  updater.on('download-progress', (p) => set({ status: 'downloading', percent: Math.round(p.percent || 0) }));
  updater.on('update-downloaded', (i) => {
    verified = false;
    checkDownload(i).then((ok) => {
      if (ok === true) {
        verified = true;
        updater.autoInstallOnAppQuit = !held;
        if (typeof updater.addQuitHandler === 'function') updater.addQuitHandler();
        set({ status: 'ready', version: i.version, percent: 100 });
      } else {
        // not signed (or not matching): only offered as a download page
        set({ status: 'available', version: i.version, percent: 0, error: ok, failed: null });
      }
    }, (e) => set({ status: 'error', error: shortError(e), failed: 'download' }));
  });
  updater.on('error', (e) => { if (state.status !== 'ready') set({ status: 'error', error: shortError(e), failed: state.status === 'downloading' ? 'download' : 'check' }); });
  return updater;
}
// true, or why the downloaded installer is not installed by itself
async function checkDownload(i) {
  const { yml, signed } = await signedYml('latest.yml');
  if (!signed) return 'this version is not signed: download it from the releases page';
  if (yml.version !== i.version) return 'the signed version is not the one downloaded';
  const file = i.downloadedFile;
  if (!file || !fs.existsSync(file)) return 'the download is missing';
  const have = await sha512File(file);
  if (!yml.files.some(f => f.sha512 === have)) return 'the download does not match the signed checksum';
  return true;
}

// portable copy (and a Mac release without latest-mac.yml): …/releases/latest redirects to …/releases/tag/vX.Y.Z
// (no API, no rate limit). net.request reports the redirect (net.fetch follows it but doesn't say where to).
function latestVersion(page = PAGE) {
  return new Promise((resolve, reject) => {
    const req = net.request({ url: page, method: 'HEAD', redirect: 'manual' });
    let timer = null;
    const done = (fn, v) => { clearTimeout(timer); try { req.abort(); } catch {} fn(v); };
    timer = setTimeout(() => done(reject, new Error('ETIMEDOUT')), 20000);
    req.on('redirect', (_status, _method, url) => {
      const m = /\/releases\/tag\/v?(\d+\.\d+\.\d+)/.exec(url || '');
      if (m) done(resolve, m[1]); else done(reject, new Error('no release'));
    });
    req.on('response', () => done(reject, new Error('no release')));   // no redirect: nothing published (404)
    req.on('error', (e) => done(reject, e));
    req.end();
  });
}

// ================= Mac: the app replaces itself =================
// Work folder: the new app waits here until the app quits; the old one is moved here and deleted.
const STAGE = path.join(os.homedir(), 'Library', 'Caches', 'BK Audio Player Update');
const NEW_APP = path.join(STAGE, 'BK Audio Player.app');
const macBundle = () => path.resolve(process.execPath, '..', '..', '..');   // …/BK Audio Player.app/Contents/MacOS/BK Audio Player
let staged = null;          // { version, app } downloaded and checked, put in place when the app quits
let relaunch = false;       // "Restart and update": start the new version after putting it in place
let macFailed = null;       // why the last install went wrong: this session only offers the download page

// Can this copy replace itself? (it must be able to move its own .app and put another in its folder)
let macCache = null;
function macMode() {
  if (process.platform !== 'darwin' || !app.isPackaged) return { ok: false };
  if (macCache) return macCache;
  const b = macBundle();
  let r;
  if (!/\.app$/i.test(b)) r = { ok: false, reason: 'unknown' };
  else if (b.includes('/AppTranslocation/') || /^\/Volumes\/BK Audio Player/i.test(b)) r = { ok: false, reason: 'move' };
  else {
    try { fs.accessSync(path.dirname(b), fs.constants.W_OK); fs.accessSync(b, fs.constants.W_OK); r = { ok: true }; }
    catch { r = { ok: false, reason: b.startsWith('/Volumes/') ? 'move' : 'rights' }; }
  }
  return (macCache = r);
}
const macCan = () => macMode().ok && !macFailed;

function run(cmd, args, timeout = 180000) {
  return new Promise((resolve, reject) => execFile(cmd, args, { timeout, maxBuffer: 4 * 1024 * 1024 }, (e, out, err) => {
    if (e) reject(new Error(`${path.basename(cmd)}: ${String(err || e.message).trim().split('\n').pop()}`));
    else resolve(String(out));
  }));
}
const rmrf = (p) => { try { fs.rmSync(p, { recursive: true, force: true }); } catch {} };
const plistValue = async (appPath, key) => (await run('/usr/bin/plutil', ['-extract', key, 'raw', '-o', '-', path.join(appPath, 'Contents', 'Info.plist')], 20000)).trim();

// latest-mac.yml, written by electron-builder next to the .dmg:
//   version: 1.5.14 / files: - url: BK-Audio-Player-1.5.14-arm64.dmg  sha512: …  size: …
function parseMacYml(text) {
  const version = (/^version:\s*['"]?([0-9][^'"\s]*)/m.exec(text) || [])[1] || null;
  const files = [];
  let cur = null;
  for (const line of String(text).split(/\r?\n/)) {
    let m;
    if ((m = /^\s*-\s+url:\s*['"]?(.+?)['"]?\s*$/.exec(line))) { cur = { url: m[1] }; files.push(cur); }
    else if (cur && (m = /^\s+(sha512|size):\s*['"]?(.+?)['"]?\s*$/.exec(line))) cur[m[1]] = m[1] === 'size' ? Number(m[2]) : m[2];
    else if (/^\S/.test(line)) cur = null;
  }
  return { version, files };
}
// the .dmg for this Mac (Apple chip: …-arm64.dmg)
function pickDmg(files) {
  const dmgs = files.filter(f => /\.dmg$/i.test(f.url) && f.sha512 && f.size > 0 && !/[\/\\]|\.\./.test(f.url));
  return dmgs.find(f => f.url.includes(process.arch)) || (dmgs.length === 1 ? dmgs[0] : null);
}

// GET a small text file (follows GitHub's redirects to its download server)
function getText(url) {
  return new Promise((resolve, reject) => {
    const req = net.request({ url, redirect: 'follow' });
    let timer = setTimeout(() => { try { req.abort(); } catch {} reject(new Error('ETIMEDOUT')); }, 30000);
    req.on('response', (res) => {
      if (res.statusCode !== 200) { clearTimeout(timer); res.on('data', () => {}); reject(new Error(`HTTP ${res.statusCode}`)); return; }
      const parts = [];
      res.on('data', (d) => parts.push(d));
      res.on('end', () => { clearTimeout(timer); resolve(Buffer.concat(parts).toString('utf8')); });
      res.on('error', (e) => { clearTimeout(timer); reject(e); });
    });
    req.on('error', (e) => { clearTimeout(timer); reject(e); });
    req.end();
  });
}

// download to file, checking size and sha512; progress as 0–100
function download(url, file, want, progress) {
  return new Promise((resolve, reject) => {
    const part = file + '.part';
    const out = fs.createWriteStream(part);
    const hash = crypto.createHash('sha512');
    const req = net.request({ url, redirect: 'follow' });
    let got = 0, idle = null, finished = false;
    const fail = (e) => {
      if (finished) return; finished = true; clearTimeout(idle);
      try { req.abort(); } catch {}
      out.destroy(); rmrf(part); reject(e);
    };
    const stall = () => { clearTimeout(idle); idle = setTimeout(() => fail(new Error('ETIMEDOUT')), 60000); };
    out.on('error', fail);
    req.on('response', (res) => {
      if (res.statusCode !== 200) { res.on('data', () => {}); fail(new Error(`HTTP ${res.statusCode}`)); return; }
      stall();
      res.on('data', (d) => {
        if (finished) return;
        got += d.length; hash.update(d); stall();
        if (!out.write(d)) { res.pause(); out.once('drain', () => res.resume()); }
        progress(Math.min(99, Math.floor(got * 100 / want.size)));
      });
      res.on('end', () => {
        if (finished) return;
        clearTimeout(idle);
        out.end(() => {
          if (finished) return; finished = true;
          if (got !== want.size) { rmrf(part); return reject(new Error('the download was incomplete')); }
          if (hash.digest('base64') !== want.sha512) { rmrf(part); return reject(new Error('the download was damaged (checksum)')); }
          try { fs.renameSync(part, file); } catch (e) { rmrf(part); return reject(e); }
          resolve();
        });
      });
      res.on('error', fail);
    });
    req.on('error', fail);
    req.end();
  });
}

// is the app in the work folder version v of this app, complete and with a valid signature?
let myId = null;
async function stagedOk(appPath, v) {
  try {
    if (!fs.existsSync(path.join(appPath, 'Contents', 'Info.plist'))) return false;
    if (!myId) myId = await plistValue(macBundle(), 'CFBundleIdentifier');
    if (await plistValue(appPath, 'CFBundleShortVersionString') !== v) return false;
    if (await plistValue(appPath, 'CFBundleIdentifier') !== myId) return false;
    await run('/usr/bin/codesign', ['--verify', '--deep', '--strict', appPath]);
    return true;
  } catch { return false; }
}

// open the .dmg hidden from the Finder (macOS 26+ calls hdiutil's attach "deprecated" and suggests diskutil image,
// which older macOS doesn't have: try both)
async function attachDmg(dmg, mnt) {
  try { await run('/usr/bin/hdiutil', ['attach', dmg, '-nobrowse', '-noautoopen', '-readonly', '-noverify', '-mountpoint', mnt]); }
  catch (e) {
    try { await run('/usr/sbin/diskutil', ['image', 'attach', '--readOnly', '--nobrowse', '--mountPoint', mnt, dmg]); }
    catch { throw e; }
  }
}
async function detachDmg(mnt) {
  try { await run('/usr/bin/hdiutil', ['detach', mnt, '-force'], 60000); }
  catch { await run('/usr/sbin/diskutil', ['eject', 'force', mnt], 60000).catch(() => {}); }
}

// download the .dmg of version v and copy the app out of it into the work folder
async function macPrepare(v, file) {
  fs.mkdirSync(STAGE, { recursive: true });
  if (await stagedOk(NEW_APP, v)) return;          // downloaded before (the app was not quit since)
  rmrf(NEW_APP);
  const dmg = path.join(STAGE, file.url);
  await download(`${BASE}/releases/download/v${v}/${encodeURIComponent(file.url)}`, dmg, file,
    (p) => { if (p !== state.percent) set({ percent: p }); });
  const mnt = fs.mkdtempSync(path.join(STAGE, 'mnt-'));
  try {
    await attachDmg(dmg, mnt);
    try {
      const src = fs.readdirSync(mnt).find(n => /\.app$/i.test(n));
      if (!src) throw new Error('no app in the download');
      await run('/usr/bin/ditto', [path.join(mnt, src), NEW_APP], 600000);
    } finally { await detachDmg(mnt); }
  } finally { rmrf(mnt); rmrf(dmg); }
  await run('/usr/bin/xattr', ['-dr', 'com.apple.quarantine', NEW_APP], 60000).catch(() => {});
  if (!(await stagedOk(NEW_APP, v))) { rmrf(NEW_APP); throw new Error('the downloaded app did not pass the check'); }
}

async function macCheck() {
  set({ status: 'checking', error: null, failed: null });
  const cur = app.getVersion();
  let yml = null, signed = false;
  try { ({ yml, signed } = await signedYml('latest-mac.yml')); }
  catch (e) { if (!/HTTP 404/.test(e.message)) throw e; }
  if (!yml || !yml.version) {
    // a release without latest-mac.yml (made before 1.5.14, or its Mac build is not finished): only say it is out
    const v = await latestVersion();
    return set(newer(v, cur) ? { status: 'available', version: v } : { status: 'none', version: v });
  }
  if (!newer(yml.version, cur)) return set({ status: 'none', version: yml.version });
  // without the project's signature it is not installed by itself: only offered as a download page
  if (!signed) return set({ status: 'available', version: yml.version });
  const file = pickDmg(yml.files);
  if (!file) return set({ status: 'available', version: yml.version });
  set({ status: 'downloading', version: yml.version, percent: 0 });
  try { await macPrepare(yml.version, file); }
  catch (e) { e.failed = 'download'; throw e; }
  staged = { version: yml.version, app: NEW_APP };
  set({ status: 'ready', version: yml.version, percent: 100 });
}

// When the app quits with a new version waiting: a script (not part of the app, so it can replace it) waits until
// this process has ended, moves the old app away, puts the new one in its place and, after "Restart and update",
// starts it. If anything goes wrong it puts the old app back and leaves a note ("failed") for the next start.
const INSTALL_SH = `#!/bin/sh
PID="$1"; TARGET="$2"; NEW="$3"; RELAUNCH="$4"; STAGE="$5"
LOG="$STAGE/install.log"; OLD="$STAGE/old.app"
say() { echo "$(date '+%Y-%m-%d %H:%M:%S') $*" >>"$LOG"; }
fail() { echo "$*" >"$STAGE/failed"; say "not installed: $*"; }
say "waiting for the app to quit (pid $PID): $TARGET"
n=0
while kill -0 "$PID" 2>/dev/null; do
  n=$((n+1)); if [ $n -gt 600 ]; then fail "the app did not quit"; exit 1; fi
  sleep 0.2
done
rm -rf "$OLD"
if mv "$TARGET" "$OLD" 2>>"$LOG"; then
  if mv "$NEW" "$TARGET" 2>>"$LOG"; then
    rm -f "$STAGE/failed"; say "installed"
    rm -rf "$OLD"
  else
    mv "$OLD" "$TARGET" 2>>"$LOG"; fail "the new version could not be put in place"
  fi
else
  fail "macOS did not let the app replace itself; allow BK Audio Player in System Settings › Privacy & Security › App Management"
fi
xattr -dr com.apple.quarantine "$TARGET" 2>/dev/null
if [ "$RELAUNCH" = 1 ]; then open -n "$TARGET" || say "could not start the app again"; fi
exit 0
`;
let installStarted = false;
function macInstallOnQuit() {
  if (held || installStarted || !staged || !macCan() || !fs.existsSync(staged.app)) return;
  installStarted = true;
  try {
    const sh = path.join(STAGE, 'install.sh');
    fs.writeFileSync(sh, INSTALL_SH);
    const log = path.join(STAGE, 'install.log');
    try { if (fs.statSync(log).size > 200000) fs.unlinkSync(log); } catch {}
    spawn('/bin/sh', [sh, String(process.pid), macBundle(), staged.app, relaunch ? '1' : '0', STAGE],
      { detached: true, stdio: 'ignore' }).unref();
  } catch (e) { console.error('update: could not start the install', e); }
}

// at the start: tidy up the work folder, and report an install that went wrong last time (this session then only
// offers the download page; the next start tries again by itself)
function macStart() {
  if (!macMode().ok) return;
  try {
    const note = path.join(STAGE, 'failed');
    if (fs.existsSync(note)) {
      macFailed = fs.readFileSync(note, 'utf8').trim() || 'unknown problem';
      rmrf(note);
      set({ status: 'error', failed: 'install', error: macFailed });
    }
    if (!fs.existsSync(STAGE)) return;
    for (const n of fs.readdirSync(STAGE)) {
      const p = path.join(STAGE, n);
      if (n.startsWith('mnt-')) detachDmg(p).then(() => rmrf(p));
      else if (n === 'old.app' || n.endsWith('.part') || n.endsWith('.dmg')) rmrf(p);
    }
    // a new app left from before: keep it only if it is still newer than this one (checked again before use)
    if (fs.existsSync(NEW_APP)) plistValue(NEW_APP, 'CFBundleShortVersionString')
      .then((v) => { if (!newer(v, app.getVersion())) rmrf(NEW_APP); }, () => rmrf(NEW_APP));
  } catch {}
}

let checking = null;
function check() {
  if (!app.isPackaged) return Promise.resolve(info());
  if (state.status === 'ready' || state.status === 'downloading') return Promise.resolve(info());
  if (checking) return checking;
  checking = (async () => {
    try {
      if (canInstall()) await nsisUpdater().checkForUpdates();
      else if (macCan()) await macCheck();
      else {
        set({ status: 'checking', error: null, failed: null });
        const v = await latestVersion();
        set(newer(v, app.getVersion()) ? { status: 'available', version: v } : { status: 'none', version: v });
      }
    } catch (e) {
      if (state.status !== 'ready') set({ status: 'error', error: shortError(e), failed: e.failed || 'check' });
    } finally { checking = null; }
    return info();
  })();
  return checking;
}

function schedule(on) {
  clearTimeout(timer); clearInterval(timer); timer = null;
  if (!on || !app.isPackaged) return;
  timer = setTimeout(() => { check(); timer = setInterval(check, EVERY); }, FIRST_CHECK);
}

// sender(info) passes every change on to the window; on = automatic checks wanted
function start(sender, on) {
  send = sender || send;
  if (process.platform === 'darwin') { macStart(); app.on('quit', macInstallOnQuit); }
  schedule(on);
}

// the app is about to start itself again (a restored backup): a waiting update is not installed on this way out —
// the installer would end the new copy, or leave the player closed (it installs at a later quit)
function holdInstall() { held = true; if (updater) updater.autoInstallOnAppQuit = false; }
// true: "Restart and update" would close the app now (otherwise install() only opens the download page)
const canRestart = () => state.status === 'ready' && ((canInstall() && !!updater && verified) || (!!staged && macCan()));

// "Restart and update" (downloaded) or "Download" (opens the release page)
function install() {
  if (state.status === 'ready' && canInstall() && updater && verified) {
    setImmediate(() => updater.quitAndInstall(true, true));   // quiet install, then start the new version
    return true;
  }
  if (state.status === 'ready' && staged && macCan()) {
    relaunch = true;
    setImmediate(() => app.quit());                          // the new version is put in place once the app has quit
    return true;
  }
  shell.openExternal(PAGE);
  return false;
}

module.exports = { start, schedule, check, install, canRestart, holdInstall, info, newer, latestVersion, parseMacYml, pickDmg, PAGE };
