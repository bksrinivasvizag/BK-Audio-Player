// BK Audio Player — YouTube links (sound only), using the free yt-dlp tool.
//
// yt-dlp is fetched from its official GitHub releases the first time YouTube is used (checked against the
// release's SHA-256 list) and kept up to date by itself, because YouTube changes often.
// YouTube now needs a JavaScript engine to unlock its videos: the app's own engine is lent to yt-dlp for that
// (the app's program run with ELECTRON_RUN_AS_NODE behaves like Node.js), so nothing else has to be installed.
const { app, net } = require('electron');
const path = require('path');
const fs = require('fs');
const fsp = fs.promises;
const crypto = require('crypto');
const { spawn } = require('child_process');
const media = require('./media');

const RELEASES = 'https://github.com/yt-dlp/yt-dlp/releases/latest/download/';
const ASSET = process.platform === 'win32' ? 'yt-dlp.exe'
  : process.platform === 'darwin' ? 'yt-dlp_macos'
  : process.arch === 'arm64' ? 'yt-dlp_linux_aarch64' : 'yt-dlp_linux';
const toolDir = () => path.join(app.getPath('userData'), 'tools');
const toolPath = () => process.env.BKAP_YTDLP || path.join(toolDir(), process.platform === 'win32' ? 'yt-dlp.exe' : 'yt-dlp');
const watchUrl = (id) => `https://www.youtube.com/watch?v=${id}`;
const playlistUrl = (id) => `https://www.youtube.com/playlist?list=${encodeURIComponent(id)}`;

let notify = () => {};           // (event) → sent to the window as 'yt:progress'
let getConfig = () => ({});
let saveConfig = () => {};
function init(opts) { notify = opts.notify || notify; getConfig = opts.getConfig || getConfig; saveConfig = opts.saveConfig || saveConfig; }

// ---------- the tool ----------
function exists(p) { try { return fs.statSync(p).isFile(); } catch { return false; } }
let fetching = null;
async function download() {
  await fsp.mkdir(toolDir(), { recursive: true });
  notify({ kind: 'tool', pct: 0 });
  // the checksum list must come first: without it (GitHub busy, an error page) nothing is downloaded or run
  const sumsRes = await net.fetch(RELEASES + 'SHA2-256SUMS', { signal: AbortSignal.timeout(60000) });
  if (!sumsRes.ok) throw new Error(`could not get the checksum list (${sumsRes.status})`);
  const sums = await sumsRes.text();
  const line = sums.split(/\r?\n/).find(l => l.trim().split(/\s+/).pop() === ASSET);
  const want = line && line.trim().split(/\s+/)[0].toLowerCase();
  if (!want || !/^[0-9a-f]{64}$/.test(want)) throw new Error('the checksum list has no entry for ' + ASSET);
  const res = await net.fetch(RELEASES + ASSET, { signal: AbortSignal.timeout(15 * 60000) });
  if (!res.ok) throw new Error(`download failed (${res.status})`);
  const total = +res.headers.get('content-length') || 0;
  const reader = res.body.getReader();
  const chunks = []; let got = 0, lastPct = -1;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(Buffer.from(value)); got += value.length;
    const pct = total ? Math.floor(got / total * 100) : 0;
    if (pct !== lastPct) { lastPct = pct; notify({ kind: 'tool', pct }); }
  }
  const buf = Buffer.concat(chunks);
  const have = crypto.createHash('sha256').update(buf).digest('hex');
  if (have !== want) throw new Error('the download was damaged (checksum mismatch)');
  const tmp = toolPath() + '.part';
  await fsp.writeFile(tmp, buf, { mode: 0o755 });
  await fsp.rename(tmp, toolPath());
  const c = getConfig(); c.ytChecked = Date.now(); saveConfig();
  notify({ kind: 'tool', pct: 100, done: true });
}
async function ensure() {
  if (exists(toolPath())) return toolPath();
  if (!fetching) fetching = download().finally(() => { fetching = null; });
  await fetching;
  return toolPath();
}
function ytEnv() { return { ...process.env, ELECTRON_RUN_AS_NODE: '1', PYTHONIOENCODING: 'utf-8', PYTHONUTF8: '1' }; }
function commonArgs() {
  return ['--no-warnings', '--ignore-config', '--no-colors',
    '--js-runtimes', `node:${process.execPath}`, '--remote-components', 'ejs:github',
    '--ffmpeg-location', media.ffmpegPath()];
}
// runs yt-dlp; onLine gets every line it prints; resolves {code, out, err}
// the tool and what it started (ffmpeg): all of it ends — on Windows killing the tool alone leaves ffmpeg running
const toolProcs = new Set();
function killTree(p) {
  if (!p || p.exitCode !== null) return;
  if (process.platform === 'win32' && p.pid) { try { spawn('taskkill', ['/pid', String(p.pid), '/T', '/F'], { windowsHide: true, stdio: 'ignore' }).on('error', () => {}); return; } catch {} }
  try { p.kill('SIGKILL'); } catch {}
}
function killAll() { for (const p of toolProcs) killTree(p); toolProcs.clear(); }
// timeout: its longest run; stall: ended when it has said nothing for that long (a download that hangs) — a number,
// or a function: how long the next silence may be (asked after each thing it says)
function runTool(args, { onLine, timeout = 120000, stall = 0 } = {}) {
  return new Promise((resolve) => {
    const p = spawn(toolPath(), [...commonArgs(), ...args], { windowsHide: true, env: ytEnv() });
    toolProcs.add(p);
    let out = '', err = '', partial = '', finished = false, stallT = null;
    const t = timeout ? setTimeout(() => killTree(p), timeout) : null;
    const alive = () => { const ms = typeof stall === 'function' ? stall() : stall; if (!ms) return; clearTimeout(stallT); stallT = setTimeout(() => { err += '\nstopped: no progress for a long time'; killTree(p); }, ms); };
    alive();
    p.stdout.setEncoding('utf8'); p.stderr.setEncoding('utf8');
    p.stdout.on('data', d => {
      out += d;
      if (onLine) {
        partial += d;
        const lines = partial.split(/\r?\n|\r/); partial = lines.pop();
        for (const l of lines) if (l.trim()) onLine(l.trim());
      }
      alive();      // (after its lines: one of them may change how long the next silence may be)
    });
    p.stderr.on('data', d => { alive(); if (err.length < 20000) err += d; });
    const done = (code) => {
      if (finished) return; finished = true;
      if (t) clearTimeout(t); clearTimeout(stallT); toolProcs.delete(p);
      if (onLine && partial.trim()) onLine(partial.trim()); resolve({ code, out, err });
    };
    p.on('close', done);
    p.on('exit', (code) => setTimeout(() => done(code), 1500));      // (a child still holding its output open must not keep it waiting)
    p.on('error', (e) => { err += String(e.message || e); done(-1); });
  });
}
// the first useful line of yt-dlp's error output, in plain words where we can
function explain(err) {
  const line = String(err || '').split(/\r?\n/).map(l => l.trim()).find(l => /^ERROR:/i.test(l)) || String(err || '').trim().split(/\r?\n/).pop() || '';
  const msg = line.replace(/^ERROR:\s*(\[[^\]]+\]\s*)?([\w-]{11}:\s*)?/i, '');
  if (/private video/i.test(msg)) return 'This video is private';
  if (/(video unavailable|not available|has been removed)/i.test(msg)) return 'This video is not available';
  if (/sign in to confirm your age|age-restricted/i.test(msg)) return 'This video is age-restricted (needs sign-in)';
  if (/sign in to confirm you.re not a bot/i.test(msg)) return 'YouTube is asking for a sign-in check — try again later';
  if (/unable to download|getaddrinfo|network|timed out|connection/i.test(msg)) return 'No connection to YouTube — check the internet';
  if (/ffmpeg|ffprobe|postprocess/i.test(msg)) return 'Converting the sound failed — try “Original sound” in Download quality';
  return msg.slice(0, 200) || 'YouTube did not answer';
}

// ---------- links → videos ----------
const FIELDS = '%(.{id,title,duration,channel,uploader,live_status,_type,url,playlist_title})j';
async function resolve(links) {
  await ensure();
  const r = await runTool(['--flat-playlist', '--ignore-errors', '--ignore-no-formats-error', '--skip-download', '-O', FIELDS, ...links], { timeout: 300000 });
  const items = [];
  let playlist = '';
  for (const l of r.out.split(/\r?\n/)) {
    if (!l.trim().startsWith('{')) continue;
    try {
      const j = JSON.parse(l);
      if (!j.id || !/^[\w-]{11}$/.test(j.id)) continue;
      if (j.playlist_title && !playlist) playlist = j.playlist_title;
      items.push({
        id: j.id, title: j.title || '', duration: +j.duration || 0, channel: j.channel || j.uploader || '',
        live: j.live_status === 'is_live',             // on air now: plays (Stream only)
        upcoming: j.live_status === 'is_upcoming',     // a live stream that has not started yet
        unavailable: /^\[(private|deleted) video\]$/i.test(j.title || ''),
      });
    } catch {}
  }
  return { items, playlist, error: items.length ? '' : explain(r.err) };
}
const resolveVideo = (id) => resolve([watchUrl(id)]);
// a channel's live page (…/channel/UC…/live, …/@name/live): what it streams live now →
// { id, title, channel, live, upcoming } or { error } (not live now: "The channel is not live now")
async function liveNow(url) {
  const r = await resolve([url]);
  const v = r.items[0];
  if (!v) return { error: /not (currently )?live|is not live|no live|offline/i.test(r.error || '') ? 'The channel is not live now' : r.error || 'YouTube did not answer' };
  return { id: v.id, title: v.title, channel: v.channel, live: !!v.live, upcoming: !!v.upcoming };
}
const resolvePlaylist = (id) => resolve([playlistUrl(id)]);

// ---------- playing: where the sound is ----------
const streams = new Map();   // id → { src, headers, duration, expires } or a pending promise
async function stream(id) {
  const c = streams.get(id);
  if (c && c.then) return c;
  if (c && c.expires > Date.now()) return c;
  const job = (async () => {
    await ensure();
    // a live stream has no file, only an HLS feed: its audio-only feed when YouTube offers one, otherwise a
    // small video feed (only its sound is used)
    const r = await runTool(['--no-playlist', '-f', 'bestaudio[protocol=https]/bestaudio[protocol=http]/bestaudio/best[height<=360]/best', '-O', '%(.{url,duration,http_headers,live_status,protocol})j', watchUrl(id)]);
    const line = r.out.split(/\r?\n/).find(l => l.trim().startsWith('{'));
    if (!line) throw new Error(/not (yet )?started|will begin|premieres? in|upcoming/i.test(r.err) ? 'This live stream has not started yet' : explain(r.err));
    const j = JSON.parse(line);
    if (j.live_status === 'is_upcoming') throw new Error('This live stream has not started yet');
    if (!j.url) throw new Error('No sound found for this video');
    const live = j.live_status === 'is_live';
    const h = j.http_headers || {};
    const headers = [];
    if (h['User-Agent']) headers.push('-user_agent', h['User-Agent']);
    const extra = Object.entries(h).filter(([k]) => k !== 'User-Agent').map(([k, v]) => `${k}: ${v}\r\n`).join('');
    if (extra) headers.push('-headers', extra);
    // reconnect options only for ordinary YouTube: with a live HLS feed they make it stall (found on the Pi)
    if (/^https?:/i.test(j.url) && !live) headers.push('-reconnect', '1', '-reconnect_streamed', '1', '-reconnect_on_network_error', '1', '-reconnect_delay_max', '5');
    const exp = +(/[?&]expire=(\d+)/.exec(j.url) || [])[1];
    return {
      src: j.url, headers, duration: live ? 0 : +j.duration || 0, live,
      // a live stream's address only for a short while: its broadcast may end (YouTube then makes it private and the
      // old address gives no sound, with no error) — a later Play asks YouTube again
      expires: live ? Date.now() + 2 * 60000 : exp ? Math.min(exp * 1000 - 10 * 60000, Date.now() + 5 * 3600000) : Date.now() + 3 * 3600000,
    };
  })();
  streams.set(id, job);
  try {
    const s = await job;
    if (!(s.duration > 0) && !s.live) throw new Error('Could not read the length of this video');
    streams.set(id, s);
    return s;
  } catch (e) { streams.delete(id); throw e; }
}
const invalidate = (id) => streams.delete(id);
// the sound stream failed while playing (after the retries in media.js): forget the address, keep the reason
const failures = new Map();   // id → { why, at }
function streamFailed(id, errText) {
  invalidate(id);
  const t = String(errText || '');
  const why = /\b403\b|forbidden/i.test(t) ? 'YouTube refused the sound stream (HTTP 403) — try again in a moment'
    : /\b404\b|\b410\b/.test(t) ? 'the sound address had expired'
    : /timed? ?out|connection|network|resolve|getaddrinfo|unreachable/i.test(t) ? 'No connection to YouTube — check the internet'
    : /\b5\d\d\b/.test(t) ? 'YouTube had a server problem — try again in a moment'
    : 'the sound stream stopped';
  failures.set(id, { why, at: Date.now() });
}
function lastFailure(id) {
  const f = failures.get(id);
  return f && Date.now() - f.at < 60000 ? f.why : '';
}

// ---------- saving the sound as MP3 ----------
const defaultFolder = () => path.join(app.getPath('music'), 'BK Audio Player YouTube');
function saveFolder() { const f = getConfig().ytFolder; return f || defaultFolder(); }
let saveChain = Promise.resolve();
let saving = 0;                  // downloads asked for and not finished yet
function save(id, quality) {
  // One download at a time. Keep the destination selected when this request was made.
  const folder = path.resolve(saveFolder());
  saving++;
  const job = saveChain.then(() => doSave(id, quality, folder)).finally(() => { saving--; });
  saveChain = job.catch(() => {});
  return job;
}

// ---------- also on a NAS (or another folder): each download is copied or moved there (Settings › YouTube) ----------
// A folder that can't be reached (NAS switched off, network drive not connected): the file waits in the save
// folder and goes over by itself when the folder is back (tried every minute while songs wait). A song that is
// playing can't be moved on Windows: it is moved a little later.
function isInside(child, parent) {
  const r = path.relative(path.resolve(parent), path.resolve(child));
  return r === '' || (!!r && !r.startsWith('..') && !path.isAbsolute(r));
}
function nasSetting() {
  const c = getConfig(), folder = c.ytNasFolder || '', m = c.ytNasMode;
  return { mode: folder && (m === 'copy' || m === 'move') ? m : 'off', folder };
}
const nasWaiting = () => (getConfig().ytNasTodo || []).length;
function nasInfo() { const c = getConfig(); return { mode: ['copy', 'move'].includes(c.ytNasMode) ? c.ytNasMode : 'off', folder: c.ytNasFolder || '', waiting: nasWaiting() }; }
// mode off | copy | move; folder: the NAS folder (kept when not given)
function setNas(mode, folder) {
  if (!['off', 'copy', 'move'].includes(mode)) return { error: 'unknown setting' };
  const c = getConfig(), was = nasSetting();
  const f = folder ? path.resolve(String(folder)) : (c.ytNasFolder || '');
  if (mode !== 'off') {
    if (!f) return { error: 'Choose the folder first' };
    if (isInside(f, saveFolder())) return { error: 'Choose a folder outside the YouTube save folder' };
  }
  c.ytNasMode = mode; c.ytNasFolder = f;
  if (mode === 'off' || f !== was.folder) c.ytNasTodo = [];       // songs waiting for the old setting don't go anymore
  saveConfig();
  return { ok: true, ...nasInfo() };
}
// where a song went when it was moved (playlists and old lists still find it)
function remember(from, to) {
  const c = getConfig(), m = { ...(c.ytMovedTo || {}) };
  delete m[from]; m[from] = to;
  for (const k of Object.keys(m)) if (m[k] === from) m[k] = to;
  const keys = Object.keys(m);
  for (const k of keys.slice(0, Math.max(0, keys.length - 3000))) delete m[k];
  c.ytMovedTo = m; saveConfig();
}
function movedTo(p) { const to = (getConfig().ytMovedTo || {})[p]; return to && exists(to) ? to : null; }
function withTimeout(p, ms, fallback) { return Promise.race([p, new Promise(r => setTimeout(() => r(fallback), ms))]); }
// the folder must already be there (chosen in Settings): a network drive that is not connected must not be
// made again on this computer's own disk by mistake
function reachable(folder) {
  return withTimeout((async () => { if (!(await fsp.stat(folder)).isDirectory()) return false; await fsp.access(folder, fs.constants.W_OK); return true; })().catch(() => false), 8000, false);
}
let nasChain = Promise.resolve(), nasTimer = null;
// files that have just reached the save folder go to the other folder too (and those still waiting for it)
// announce: say so even when nothing could go yet (the folder can't be reached)
function toNas(files = [], announce = !!(files && files.length)) {
  const { mode, folder } = nasSetting();
  if (mode === 'off') return Promise.resolve(null);
  const c = getConfig(), save = path.resolve(saveFolder()), todo = c.ytNasTodo || [];
  const add = (files || []).filter(f => f && path.resolve(path.dirname(f)) === save && !todo.some(t => t.file === f) && exists(f)).map(f => ({ file: f, folder, mode }));
  if (add.length) { c.ytNasTodo = [...todo, ...add]; saveConfig(); }
  if (!add.length && !todo.length) return Promise.resolve(null);
  const job = nasChain.then(() => doNas(announce));
  nasChain = job.catch(() => {});
  return job;
}
// "Copy / Move the songs already saved"
function nasExisting() {
  const { mode, folder } = nasSetting();
  if (mode === 'off') return { error: 'Choose Copy or Move and the folder first' };
  if (saving) return { error: 'Wait until the YouTube downloads have finished' };
  const save = path.resolve(saveFolder());
  let names = [];
  try { names = fs.readdirSync(save, { withFileTypes: true }).filter(d => d.isFile() && media.isMedia(d.name)).map(d => path.join(save, d.name)); } catch {}
  if (!names.length) return { count: 0, mode, folder };
  toNas(names, true);
  return { count: names.length, mode, folder };
}
async function copyInto(file, folder) {
  const base = path.basename(file), ext = path.extname(base), stem = path.basename(base, ext);
  const size = (await fsp.stat(file)).size;
  let to = path.join(folder, base);
  for (let n = 2; ; n++) {
    let st = null; try { st = await fsp.stat(to); } catch {}
    if (!st) break;
    if (st.isFile() && st.size === size) return to;      // already there (copied before)
    to = path.join(folder, `${stem} (${n})${ext}`);
  }
  const part = to + '.part';
  try { await fsp.copyFile(file, part); await fsp.rename(part, to); }
  catch (e) { await fsp.unlink(part).catch(() => {}); throw e; }
  return to;
}
async function doNas(announce) {
  const c = getConfig(), list = c.ytNasTodo || [];
  const r = { copied: 0, moved: 0, waiting: 0, failed: 0, busy: 0, folder: '', last: '', announce };
  const left = [], reach = new Map();
  // is a waiting song still wanted? (switched off, or another folder chosen, while this runs: no)
  const wanted = (t) => { const s = nasSetting(); return s.mode !== 'off' && s.folder === t.folder; };
  for (const t of list) {
    if (!wanted(t)) continue;
    if (!exists(t.file) || isInside(t.file, t.folder)) continue;     // gone, or already in that folder
    if (!reach.has(t.folder)) reach.set(t.folder, await reachable(t.folder));
    if (!reach.get(t.folder)) { left.push(t); r.waiting++; continue; }
    let to;
    try { to = await copyInto(t.file, t.folder); }
    catch { r.failed++; if ((t.tries || 0) < 5) left.push({ ...t, tries: (t.tries || 0) + 1 }); continue; }
    // (asked after the copy: switched to Copy or Off meanwhile — the song stays here too)
    if (t.mode === 'move' && wanted(t) && nasSetting().mode === 'move') {
      try { await fsp.unlink(t.file); }
      catch (e) {                                          // playing right now (Windows keeps it open): later
        if (/EBUSY|EPERM|EACCES/.test(e.code || '') && (t.busy || 0) < 120) { left.push({ ...t, busy: (t.busy || 0) + 1 }); r.busy++; continue; }
        r.failed++; continue;
      }
      const saved = { ...(c.ytSaved || {}) };
      for (const k of Object.keys(saved)) if (saved[k] === t.file) saved[k] = to;
      c.ytSaved = saved;
      remember(t.file, to);
      notify({ kind: 'moved', from: t.file, to, folder: t.folder });
      r.moved++;
    } else r.copied++;
    r.folder = t.folder; r.last = to;
  }
  // files added while this ran wait for the next run (it is already queued)
  const now = getConfig().ytNasTodo || [], still = left.filter(wanted);
  getConfig().ytNasTodo = [...still, ...now.filter(t => !list.some(o => o.file === t.file && o.folder === t.folder))];
  saveConfig();
  if (!r.folder) r.folder = (list[0] || {}).folder || '';
  if (still.length) scheduleNas();
  if (r.copied || r.moved || r.failed || (announce && r.waiting)) notify({ kind: 'nas', ...r, waitingNow: nasWaiting() });
  return r;
}
// while songs wait for the folder: try again every minute (also after the app started)
function scheduleNas(ms = 60000) {
  clearTimeout(nasTimer); nasTimer = null;
  if (!nasWaiting()) return;
  nasTimer = setTimeout(() => { toNas([], false).finally(() => scheduleNas()); }, ms);
}
// a conversion that was cut off leaves half an MP3 under its final name, and the next try would take it for the
// finished one: removed (only this video's, written by this run)
async function dropHalf(folder, ending, since) {
  for (const n of await fsp.readdir(folder).catch(() => [])) {
    if (!n.endsWith(ending)) continue;
    const f = path.join(folder, n), st = await fsp.stat(f).catch(() => null);
    if (st && st.mtimeMs >= since - 2000) await fsp.unlink(f).catch(() => {});
  }
}
async function doSave(id, quality, folder) {
  const requested = String(quality);
  const original = requested === 'original';
  const kbps = ['128', '192', '256', '320'].includes(requested) ? requested : '192';
  const variant = original ? 'original' : kbps + 'k';
  // Legacy entries keyed only by video ID cannot identify the saved quality.
  const key = JSON.stringify([id, variant, folder]);
  const c = getConfig();
  const known = c.ytSaved && c.ytSaved[key];
  if (known && exists(known)) return { file: known };
  await ensure();
  await fsp.mkdir(folder, { recursive: true });
  notify({ kind: 'save', id, pct: 0 });
  let file = '', arrived = false;       // arrived: all of the sound is here — ffmpeg converts it, saying nothing
  const began = Date.now();
  const fmt = original ? ['-f', 'bestaudio[ext=m4a]/bestaudio/best', '-x'] : ['-f', 'bestaudio/best', '-x', '--audio-format', 'mp3', '--audio-quality', kbps + 'K'];
  const filename = `%(title).150B [%(id)s] [${variant}].%(ext)s`;
  const r = await runTool(['--no-playlist', ...fmt,
    '--embed-metadata', '--no-mtime', '--no-overwrites', '--newline', '--progress',
    '--progress-template', 'download:BKP %(progress._percent_str)s',
    '-P', folder, '-o', filename, '--print', 'after_move:BKF %(filepath)j', watchUrl(id)], {
    // (a download that hangs would hold up every download after it; converting a very long one is silent for long)
    timeout: 3 * 3600000, stall: () => (arrived ? 60 : 5) * 60000,
    onLine: (l) => {
      if (l.startsWith('BKP ')) { const pct = parseFloat(l.slice(4)); if (isFinite(pct)) { arrived = pct >= 100; notify({ kind: 'save', id, pct: Math.min(99, Math.floor(pct)) }); } }
      else if (l.startsWith('BKF ')) {
        try { const reported = JSON.parse(l.slice(4)); if (typeof reported === 'string') file = reported; } catch {}
      }
    },
  });
  if (r.code !== 0 || !file || !exists(file)) {
    if (r.code !== 0 && arrived && !original) await dropHalf(folder, `[${id}] [${variant}].mp3`, began);
    notify({ kind: 'save', id, error: true });
    return { error: r.code !== 0 ? explain(r.err || r.out) : 'Could not identify the saved audio file' };
  }
  c.ytSaved = { ...(c.ytSaved || {}), [key]: file };
  saveConfig();
  notify({ kind: 'save', id, pct: 100, done: true });
  return { file };
}

// ---------- the tool's version and updates ----------
async function version() {
  if (!exists(toolPath())) return '';
  const r = await runTool(['--version'], { timeout: 30000 });
  return (r.out.trim().split(/\r?\n/).pop() || '').trim();
}
async function update() {
  if (!exists(toolPath())) { await ensure(); return version(); }
  await runTool(['-U'], { timeout: 180000 });
  const c = getConfig(); c.ytChecked = Date.now(); saveConfig();
  return version();
}
// once a day, a little after start-up
function autoUpdate() {
  if (process.env.BKAP_YTDLP || !exists(toolPath())) return;
  if (Date.now() - (getConfig().ytChecked || 0) < 20 * 3600000) return;
  setTimeout(() => { update().catch(() => {}); }, 30000);
}

module.exports = { killAll, init, ensure, resolve, resolveVideo, resolvePlaylist, liveNow, stream, invalidate, streamFailed, lastFailure, save, saveFolder, defaultFolder, version, update, autoUpdate, watchUrl, toolPath, exists,
  isInside, nasInfo, setNas, toNas, nasExisting, scheduleNas, movedTo };
