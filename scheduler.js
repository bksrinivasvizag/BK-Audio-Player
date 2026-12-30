// BK Audio Player — Scheduler: songs that play at set times (every day, today only, on a date, or on selected
// weekdays), at one or more times a day, on the player's sound card or on another card. Same rules as the
// Raspberry Pi player. This file (main process) keeps the schedules and decides when one is due; the window plays
// it (renderer: schedulePlay). Times are this computer's clock. A schedule fires once per time; a time missed while
// the app was closed or the computer was asleep is not played late (only within 2 minutes, in case it was busy).
//
// Songs on a network drive (NAS, \\server\share, a mapped drive) or a USB drive are copied to this computer
// (Music › BK Audio Player Scheduled) when a schedule is saved, so they play even when the NAS is off or the
// pendrive is out at that time. A schedule song is then { path: the copy, from: where it came from }. A drive
// that can't be reached: tried again every minute. A song replaced there under the same name is copied again
// (looked at on save and every 10 minutes). Copies no schedule uses any more are removed (only copies made here;
// other files in that folder are kept).
//
// Times are 'HH:MM', or 'HH:MM:SS' when they have seconds (07:00:30).
// End times ("until", e.g. a YouTube live 07:00 – 08:30): ends[start] = 'HH:MM'. At it the scheduled songs stop
// (then what "after" says); the app opened between the start and the end still plays it (late). An end at or
// before its start is the next day (23:00 – 01:00). A song may be a YouTube channel's live page (…/live): it plays
// what the channel streams live at that time, and such a schedule needs an end for every time.
//
// “Ends at” (finish: the times that are END times): the songs finish at that time — their lengths are added up (less
// the silence that is skipped, at the playing speed) and they start that much earlier. The lengths are measured
// ahead and kept (schedLengths), as the start has to be known before it comes. A YouTube live has no length, so it
// can't be used. Everything else (the day, skips, “already played”) still goes by the time that was chosen.
//
// A folder in rotation (source 'folder'): each time, perRun songs of the folder (and its subfolders) play — at
// random or by name — and none plays again until every song of the folder has played (a round). rot keeps the
// round: played (paths inside the folder), next (the songs of the next time: shown in “coming up”), last (the songs
// that played last), round, total. A song that plays counts at once (also when it is stopped); a time that is
// skipped or missed uses up no song; “Play it now” plays the next songs without counting them. Songs added to the
// folder join the round; songs taken out are dropped from it. A folder on a network / USB drive: the next songs
// are copied to this computer ahead of their time, so they play even when the drive is not there then.
//
// “After the playing song” (soft): at its time the window lets the song that is playing end first, for at most soft
// minutes (−1: however long it is); when nothing plays it starts at once. Not for “ends at”, nor on another card.
//
// Skips (“coming up” › Skip): skips holds 'YYYY-MM-DD HH:MM' keys of times that are not to play; undone with Undo.
// One song skipped at one time (“coming up” › its songs › Skip): songSkips { 'YYYY-MM-DD HH:MM': [the song] } — the
// song's path (a list of songs) or its place in the folder (a folder): the other songs play; a folder's skipped song
// is not counted as played, so it comes another time.
const crypto = require('crypto');
const fs = require('fs');
const fsp = fs.promises;
const path = require('path');
const { execFile } = require('child_process');

const GRACE_MS = 2 * 60000;
const ON_WAY = 'It is about to play: skip the whole time, or press Next while it plays';
const YT_WATCH = /^https?:\/\/(?:www\.|m\.|music\.)?(?:youtube\.com\/watch\?(?:.*&)?v=|youtu\.be\/)([\w-]{11})/i;   // (as main.js)
const YT_LIVE_PAGE = /^https?:\/\/(?:www\.|m\.)?youtube\.com\/((?:@[\w.-]+|channel\/[\w-]+|c\/[\w.-]+|user\/[\w.-]+))\/live\/?(?:[?#].*)?$/i;   // (as main.js)
const isYtLink = (p) => YT_WATCH.test(p) || YT_LIVE_PAGE.test(p);
const pad = (n) => String(n).padStart(2, '0');
const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const hm = (d) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;
const hms = (d) => `${hm(d)}:${pad(d.getSeconds())}`;
const MAX_RUN = 12 * 3600;          // “ends at”: the longest its songs may be (seconds)
const LEN_EVERY = 2 * 60000;        // …and how often their files are looked at again (one replaced under its name)
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/;
const tidyTime = (t) => (/^\d\d:\d\d:00$/.test(t) ? t.slice(0, 5) : t);      // ('07:00:00' is kept as '07:00': one time has one name)
const onDay = (day, t) => { const [h, m, s = 0] = t.split(':').map(Number); return new Date(day.getFullYear(), day.getMonth(), day.getDate(), h, m, s); };
const clock = (d) => (d.getSeconds() ? hms(d) : hm(d));      // (its seconds only when it has some)
const DATE_RE = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const firstTime = (it) => [...(it.times || [])].sort()[0] || '99:99';
const byTime = (a, b) => firstTime(a).localeCompare(firstTime(b)) || String(a.name || '').localeCompare(String(b.name || ''), undefined, { numeric: true });
function isInside(child, parent) {
  if (!child || !parent) return false;
  const r = path.relative(path.resolve(parent), path.resolve(child));
  return r === '' || (!!r && !r.startsWith('..') && !path.isAbsolute(r));
}
function withTimeout(p, ms, fallback) { return Promise.race([p, new Promise(r => setTimeout(() => r(fallback), ms))]); }

// ---- a folder in rotation ----
const ROT_MAX = 5000, ROT_DEPTH = 6, PER_RUN_MAX = 20, MINUTES_MAX = 600;
const natural = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });
const isFolderItem = (it) => !!it && it.source === 'folder' && !!it.folder;
const slen = (secs) => { secs = Math.max(0, Math.round(+secs || 0)); const h = Math.floor(secs / 3600), m = Math.floor((secs % 3600) / 60), x = secs % 60; return h ? `${h}:${String(m).padStart(2, '0')}:${String(x).padStart(2, '0')}` : `${m}:${String(x).padStart(2, '0')}`; };
const songName = (p) => String(p || '').split(/[\\/]/).pop().replace(/\.[^.]+$/, '');
// the songs of a folder and its subfolders: paths inside it ('a/b.mp3'), by name — or null: it can't be read now
async function scanFolder(dir, exts, timeoutMs = 20000, maxDepth = ROT_DEPTH) {
  const out = [];
  let unreadable = false;
  const walk = async (d, rel, depth) => {
    let ents;
    try { ents = await fsp.readdir(d, { withFileTypes: true }); } catch { if (!rel) unreadable = true; return; }
    const dirs = [];
    for (const e of ents) {
      if (out.length >= ROT_MAX) return;
      if (e.name.startsWith('.')) continue;                  // (hidden, and copies being made)
      const r = rel ? `${rel}/${e.name}` : e.name;
      if (e.isDirectory()) dirs.push([path.join(d, e.name), r]);
      else if (e.isFile() && exts.has(path.extname(e.name).toLowerCase())) out.push(r);
    }
    if (depth < maxDepth) for (const [full, r] of dirs) await walk(full, r, depth + 1);
  };
  const done = await withTimeout(walk(dir, '', 0).then(() => true), timeoutMs, false);
  if (!done || unreadable) return null;
  // by the song's own name (1, 2, 3…), wherever it is in the folder; then by its subfolder
  const base = (r) => r.slice(r.lastIndexOf('/') + 1);
  return out.sort((a, b) => natural.compare(base(a), base(b)) || natural.compare(a, b));
}
const emptyRot = () => ({ played: [], next: [], last: [], round: 1, total: 0 });
// the songs for the next time. limit: { k } songs, or { secs, len } — songs that fit in secs together (len: the
// length of each song; none is cut off): at random, any that still fit; by name, in order until the next one doesn't
// fit (it is the first next time). From the songs not played in this round; when they run out, the first of a new
// round (not the songs that just played, while there are others). exclude: not these (“play another song”)
function pickRotation(files, rot, limit, order, rand = Math.random, exclude = []) {
  if (typeof limit === 'number') limit = { k: limit };
  const secs = limit.secs || 0, len = limit.len || {};
  const k = secs ? Infinity : Math.min(limit.k || 1, files.length);
  const played = new Set(rot.played || []), ex = new Set(exclude), out = [];
  let left = secs, stopped = false;
  const full = () => (secs ? stopped : out.length >= k);
  const take = (pool) => {
    while (!full() && pool.length) {
      if (!secs) { out.push(pool.splice(order === 'name' ? 0 : Math.floor(rand() * pool.length), 1)[0]); continue; }
      if (order === 'name') {
        if (!(len[pool[0]] <= left)) { stopped = true; break; }
        const f = pool.shift(); out.push(f); left -= len[f];
      } else {
        const fit = pool.filter(f => len[f] <= left);
        if (!fit.length) break;
        const f = fit[Math.floor(rand() * fit.length)];
        pool.splice(pool.indexOf(f), 1); out.push(f); left -= len[f];
      }
    }
  };
  const last = new Set(rot.last || []);
  const unplayed = files.filter(f => !played.has(f) && !ex.has(f));
  take(unplayed.filter(f => !last.has(f)));            // (a round that just began: not the songs that just played)
  take(unplayed.filter(f => last.has(f) && !out.includes(f)));
  // a new round only once every song of this one is in (a song never plays twice in a round)
  if (!full() && unplayed.every(f => out.includes(f))) {
    const chosen = new Set(out);
    const pool = files.filter(f => !chosen.has(f) && !ex.has(f));
    const fresh = pool.filter(f => !last.has(f));
    take(secs || fresh.length >= k - out.length ? fresh : pool);
  }
  if (!out.length || (!secs && out.length < k)) take(files.filter(f => !out.includes(f)));      // (only when exclude leaves too few)
  return out;
}
// are the next songs still right? (all still in the folder, as many as wanted / fitting in the time; a played one
// only once the round has no unplayed song left out of them)
function nextValid(files, rot, limit) {
  if (typeof limit === 'number') limit = { k: limit };
  const next = rot.next || [], have = new Set(files), played = new Set(rot.played || []);
  if (!next.length || new Set(next).size !== next.length || !next.every(f => have.has(f))) return false;
  if (limit.secs) { if (next.reduce((t, f) => t + (limit.len[f] || Infinity), 0) > limit.secs) return false; }
  else if (next.length !== Math.min(limit.k, files.length)) return false;
  if (next.some(f => played.has(f))) return files.every(f => played.has(f) || next.includes(f));
  return true;
}
// after picks played: they count; when every song of the folder has played, a new round (with the picks that
// were already from it)
function advanceRotation(files, rot, picks) {
  const old = new Set(rot.played || []);
  const merged = new Set([...old, ...picks]);
  if (files.length && files.every(f => merged.has(f))) return { ...rot, played: picks.filter(p => old.has(p)), round: (rot.round || 1) + 1, last: picks };
  return { ...rot, played: files.filter(f => merged.has(f)), last: picks };
}

// ---- network / USB drives: their songs are copied to this computer ----
// Windows: \\server\share paths, and drive letters that are network (mapped) or removable (pendrives, card
// readers) — asked from Windows now and then. Mac: other volumes under /Volumes. Linux: /media, /mnt, /run/media.
let driveTypes = new Map(), drivesAt = 0, drivesAsking = null;
function refreshDrives() {
  if (process.platform !== 'win32') return Promise.resolve();
  if (drivesAsking) return drivesAsking;
  const cmd = "[System.IO.DriveInfo]::GetDrives() | ForEach-Object { $_.Name.Substring(0,1) + '|' + $_.DriveType }";
  drivesAsking = new Promise((resolve) => {
    execFile('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', cmd], { windowsHide: true, timeout: 15000 }, (err, out) => {
      if (!err) {
        const m = new Map();
        for (const line of String(out).split(/\r?\n/)) { const [l, t] = line.trim().split('|'); if (l && t) m.set(l.toUpperCase(), t); }
        if (m.size) driveTypes = m;
      }
      drivesAt = Date.now();      // also after a failure (PowerShell blocked or slow): asked again in 5 minutes, not every tick
      resolve();
    });
  }).finally(() => { drivesAsking = null; });
  return drivesAsking;
}
function isRemote(p) {
  if (!p || isYtLink(p) || !path.isAbsolute(p)) return false;
  if (process.platform === 'win32') {
    if (/^\\\\/.test(p)) return true;                                   // \\server\share
    const t = driveTypes.get(p[0].toUpperCase());
    // a letter Windows doesn't have now: a pendrive taken out, a network drive not connected — not "this computer"
    if (t === undefined && driveTypes.size) return true;
    return t === 'Network' || t === 'Removable';
  }
  if (process.platform === 'darwin') {
    const m = /^\/Volumes\/([^/]+)/.exec(p); if (!m) return false;
    try { return fs.realpathSync('/Volumes/' + m[1]) !== '/'; } catch { return true; }   // the boot disk is a link to /
  }
  return /^\/(media|mnt|run\/media)\//.test(p);
}

class Scheduler {
  // opts: cfg { get, set, saveNow }, notify(event) → the window, folder (the copies), log, now (tests), tickMs
  constructor(opts) {
    this.cfg = opts.cfg; this.notify = opts.notify || (() => {});
    this.log = opts.log || (() => {});
    // the schedule log (schedule-log.js): lines for people to read — what played, when, what was skipped
    this.hist = opts.history ? (lines) => { try { opts.history.write(lines); } catch {} } : () => {};
    this.now = opts.now || (() => new Date());
    this.tickMs = opts.tickMs || 5000;
    this.folder = opts.folder || null;
    this.isRemote = opts.isRemote || isRemote;
    // does Windows' answer about the drives exist yet? (until then nothing is known about a drive letter)
    this.drivesKnown = opts.drivesKnown || (opts.isRemote ? () => true : () => process.platform !== 'win32' || driveTypes.size > 0);
    this.timer = null;
    this.syncing = null; this.syncAgain = false; this.lastSync = 0; this.announce = false;
    this.soon = []; this.soonSig = '';
    // times sent early (“fade out … s before”) whose start has not come: 'id YYYY-MM-DD HH:MM' → { id, key, time,
    // at, and for a folder: its songs (picks) and its round before they were counted (folder, rot) }
    this.early = new Map();
    this.exts = new Set((opts.exts || ['.mp3', '.m4a', '.aac', '.wav', '.flac', '.ogg', '.opus', '.wma']).map(e => String(e).toLowerCase()));
    this.rand = opts.rand || Math.random;
    this.measure = opts.measure || null;          // (file) → its length in seconds (0: can't be read)
    this.silence = opts.silence || null;          // (file) → { a, b }: the silence at its start and end
    this.ytLength = opts.ytLength || null;        // (a YouTube video link) → seconds
    this.measuring = null; this.lenAt = 0;
    this.rotChains = new Map(); this.rotAt = 0;
  }
  items() { return this.cfg.get('schedules', []); }
  // the end of the time t (a start) on day — or null: no end time (the songs play to their end)
  endOf(it, t, day) {
    const e = it.ends && it.ends[t];
    if (!e || !TIME_RE.test(e)) return null;
    const start = onDay(day, t), end = onDay(day, e);
    if (end <= start) end.setDate(end.getDate() + 1);
    return end;
  }
  // how late a time may still start: 2 minutes, or with an end time until 30 s before its end (never after its end)
  lateLimit(it, t, at) { const end = this.endOf(it, t, at); return end ? Math.max(Math.min(GRACE_MS, end - at - 1000), end - at - 30000) : GRACE_MS; }
  on() { return this.cfg.get('schedulerOn', true) !== false; }
  // ---- “ends at”: how long the songs are, so the start can be worked out ----
  isFinish(it, t) { return Array.isArray(it.finish) && it.finish.includes(t); }
  hasFinish(it) { return Array.isArray(it.finish) && it.finish.length > 0; }
  // where a song of a list plays from: its copy (a copy that is gone: from where it came from)
  playPath(s) { return s.from && !this.exists(s.path) ? s.from : s.path; }
  // the songs whose lengths decide the start: k as songSkips knows them, file as they are played
  timedSongs(it) {
    if (isFolderItem(it)) return ((it.rot || {}).next || []).map(f => ({ k: f, name: songName(f), file: this.folderPath(it.folder, f), alt: path.join(it.folder, f) }));
    return (it.songs || []).map(s => ({ k: s.path, name: s.name || songName(s.path), file: this.playPath(s), alt: s.from || s.path }));
  }
  onMain(it) { const c = it.card || 'main'; return c === 'main' || c === this.cfg.get('outputDeviceId', 'default'); }
  fadeLen() { const f = +this.cfg.get('fadeLen', 3); return f > 0 && f <= 60 ? f : 3; }
  // how long a measured file plays: on the player's card at its speed, less the silence it skips (as the window does)
  playSecs(it, e) {
    if (!e || !(e.d > 0)) return 0;
    if (!this.onMain(it)) return e.d;
    let d = e.d;
    if (this.cfg.get('trimSilence', false)) d -= (e.a >= 0.4 ? e.a - 0.12 : 0) + (e.b >= 0.8 ? e.b - 0.3 : 0);
    return Math.max(0, d) / Math.max(0.5, Math.min(2, +this.cfg.get('speed', 1) || 1));
  }
  // { secs (without the skipped ones), each: { k: secs }, pending: some not measured yet, unknown: names that
  // can't be read }
  runLength(it, off = []) {
    const cache = this.cfg.get('schedLengths', {}), skip = new Set(off), each = {}, unknown = [];
    let secs = 0, pending = false;
    for (const x of this.timedSongs(it)) {
      const e = cache[x.file] || cache[x.alt];
      if (!e) { pending = true; continue; }
      const d = this.playSecs(it, e);
      if (!(d > 0)) { unknown.push(x.name); continue; }
      each[x.k] = d;
      if (!skip.has(x.k)) secs += d;
    }
    return { secs, each, pending, unknown };
  }
  // the time t of a day: tm (that time), at (when its songs start — earlier than tm with “ends at”)
  startOf(it, t, day) {
    const tm = onDay(day, t);
    if (!this.isFinish(it, t)) return { tm, at: tm, finish: false };
    const r = this.runLength(it, (it.songSkips || {})[`${ymd(tm)} ${t}`] || []);
    return { tm, at: new Date(tm.getTime() - Math.min(r.secs, MAX_RUN) * 1000), finish: true, secs: r.secs, pending: r.pending };
  }
  lengthsWaiting() {
    const cache = this.cfg.get('schedLengths', {});
    return this.items().some(it => this.hasFinish(it) && this.timedSongs(it).some(x => !cache[x.file]));
  }
  // one file's length (and silence), kept with its size and time → true when something changed
  async measureFile(file) {
    if (!this.measure) return false;
    const old = this.cfg.get('schedLengths', {})[file];
    let e;
    if (isYtLink(file)) {
      if (old && old.d > 0) return false;
      const d = this.ytLength ? await withTimeout(Promise.resolve(this.ytLength(file)).catch(() => 0), 30000, 0) : 0;
      e = { d: Math.round((+d || 0) * 10) / 10 };
    } else {
      const st = await withTimeout(fsp.stat(file).catch(() => null), 8000, null);
      if (!st || !st.isFile()) {
        if (old) return false;          // (its drive is away: the length last seen stays)
        e = { d: 0 };
      } else {
        const s = st.size, m = Math.round(st.mtimeMs), trim = !!this.silence && !!this.cfg.get('trimSilence', false);
        if (old && old.s === s && old.m === m && old.d > 0 && (!trim || old.a !== undefined)) return false;
        const d = await withTimeout(Promise.resolve(this.measure(file)).catch(() => 0), 60000, 0);
        e = { s, m, d: Math.round((+d || 0) * 10) / 10 };
        if (trim && e.d > 0) {
          const z = await withTimeout(Promise.resolve(this.silence(file)).catch(() => null), 60000, null);
          e.a = z ? z.a : 0; e.b = z ? z.b : 0;
        }
      }
    }
    if (old && JSON.stringify(old) === JSON.stringify(e)) return false;
    this.cfg.set({ schedLengths: { ...this.cfg.get('schedLengths', {}), [file]: e } });
    return true;
  }
  // the lengths of every “ends at” schedule; one pass at a time, asked again meanwhile: once more
  measureLengths() {
    if (this.measuring) { this.measureAgain = true; return this.measuring; }
    this.measuring = (async () => {
      do { this.measureAgain = false; await this.doMeasure(); } while (this.measureAgain);
    })().catch(e => this.log(`scheduler: lengths: ${e.message}`)).finally(() => { this.measuring = null; });
    return this.measuring;
  }
  async doMeasure() {
    this.lenAt = Date.now();
    const used = new Set();
    let changed = false;
    for (const it of this.items()) {
      if (!this.hasFinish(it)) continue;
      for (const x of this.timedSongs(it)) {
        used.add(x.file); used.add(x.alt);
        if (await this.measureFile(x.file)) changed = true;
      }
    }
    const cache = Object.entries(this.cfg.get('schedLengths', {})), keep = cache.filter(([f]) => used.has(f));
    if (keep.length !== cache.length) this.cfg.set({ schedLengths: Object.fromEntries(keep) });
    if (changed) { this.cfg.saveNow(); this.changed(); }
  }
  // for the editor: how long these songs play (“ends at” shows when they would start)
  async preview(x) {
    const old = x && this.items().find(s => s.id === x.id);
    let it;
    if (x && x.source === 'folder') {
      if (!old || old.folder !== x.folder) return { secs: 0, unknown: [] };
      it = { ...old, card: String(x.card || 'main') };
    } else {
      it = { card: String((x && x.card) || 'main'), songs: (Array.isArray(x && x.songs) ? x.songs : []).slice(0, 200)
        .map(s => ({ path: String((s && s.path) || ''), name: String((s && s.name) || ''), ...(s && s.from ? { from: String(s.from) } : {}) })).filter(s => s.path) };
    }
    for (const f of this.timedSongs(it)) await this.measureFile(f.file);
    const r = this.runLength(it);
    return { secs: r.secs, unknown: r.unknown };
  }
  // “fade the playing song out … s before the time” (seconds; 0: off — the music fades out at the time)
  preOf(it) { return Math.max(0, Math.min(300, Math.round(+it.fadeBefore) || 0)); }
  start() {
    refreshDrives().then(() => this.refreshFolders()).then(() => this.syncCopies().catch(() => {}));
    clearInterval(this.timer);
    this.timer = setInterval(() => this.tick(), this.tickMs); this.tick();
  }
  stop() { clearInterval(this.timer); this.timer = null; clearTimeout(this.exact); this.exact = null; }
  changed() { this.takeBack(); this.refreshSoon(); this.nextLook(); this.notify({ kind: 'changed' }); }
  // a time that comes before the next look (tick) is looked at right then: 07:00:30 starts at 07:00:30, not a few
  // seconds later
  nextLook() {
    clearTimeout(this.exact); this.exact = null;
    if (!this.timer || !this.on()) return;
    const now = this.now(); let next = Infinity;
    for (const d of [0, 1]) {
      const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() + d);
      for (const it of this.items()) if (it.enabled) for (const t of it.times || []) { const ms = onDay(day, t) - now; if (ms > 0 && ms < next) next = ms; }
    }
    if (next <= this.tickMs + 500) this.exact = setTimeout(() => this.tick(), next + 2);
  }
  // sent early and its time not come yet (or null)
  onItsWay(id, key = '') {
    for (const s of this.early.values()) if (s.id === id && (!key || s.key === key) && s.at > +this.now()) return s;
    return null;
  }
  // a time sent early that isn't wanted any more (skipped, switched off, its time taken out) before it came: it is
  // not fired after all (Undo or switching on again sends it again), and a folder's songs are not used up
  takeBack() {
    let taken = false;
    for (const [k, sent] of this.early) {
      if (sent.at <= +this.now()) { this.early.delete(k); continue; }
      const it = this.items().find(x => x.id === sent.id);
      if (it && this.on() && it.enabled && (it.times || []).includes(sent.time) && this.dayMatches(it, new Date(`${sent.key.slice(0, 10)}T12:00:00`)) && !(it.skips || []).includes(sent.key)) continue;
      this.early.delete(k);
      sent.cancelled = true;      // (a folder still being read: it is not sent)
      if (!it) continue;
      const back = sent.rot && it.folder === sent.folder ? { rot: { ...it.rot, ...sent.rot } } : {};
      this.cfg.set({ schedules: this.items().map(x => (x.id === sent.id ? { ...x, ...back, fired: (x.fired || []).filter(f => f !== sent.key) } : x)) });
      // (history has its “▶” line already; a skipped time gets its own line when due)
      if (!(it.skips || []).includes(sent.key)) this.hist(`·  “${it.name || 'Schedule'}” at ${sent.time} — not played after all (switched off or changed before its time)`);
      taken = true;
    }
    if (taken) this.cfg.saveNow();
  }
  toast(msg) { this.notify({ kind: 'toast', msg }); }
  // what plays within the next hour: shown above the queue (amber), with the time and the songs
  upcoming(within = 3600000, now = this.now()) {
    if (!this.on()) return [];
    const out = [];
    for (const it of this.items()) {
      if (!it.enabled) continue;
      const fold = isFolderItem(it);
      const rot = it.rot || emptyRot();
      // the songs: [key (folder: its place in the folder; a list: the song's path), name, seconds]
      const len = this.hasFinish(it) ? this.runLength(it).each : {};
      // (a folder's song already sent is no longer one of the next: its length is looked up by its file)
      const relSecs = (f) => len[f] || (this.hasFinish(it) && this.playSecs(it, this.cfg.get('schedLengths', {})[this.folderPath(it.folder, f)])) || (rot.len || {})[f] || 0;
      const all = fold ? (rot.next || []).map(f => [f, songName(f), relSecs(f)]) : (it.songs || []).map(s => [s.path, s.name || songName(s.path), len[s.path] || s.dur || 0]);
      const skips = it.skips || [], songSkips = it.songSkips || {};
      for (let d = -1; d < 2; d++) {         // yesterday's still playing (past midnight), today, and tomorrow just after midnight
        const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() + d);
        if (!this.dayMatches(it, day)) continue;
        for (const t of it.times || []) {
          const when = this.startOf(it, t, day), key = `${ymd(when.tm)} ${t}`;
          const end = when.finish ? null : this.endOf(it, t, day);
          // sent early for “fade out … s before”: still coming until its time (sent: true), so it can be skipped
          const early = this.early.get(`${it.id} ${key}`), sent = early && early.at > +now ? early : null;
          const at = sent ? new Date(sent.at) : when.at;     // (on its way: the start it was sent with)
          if (at - now > within || now - at >= this.lateLimit(it, t, when.tm) || (!sent && (it.fired || []).includes(key))) continue;
          const off = new Set(songSkips[key] || []);
          // (a folder's time on its way: the songs sent, not the ones chosen for the time after it)
          const mine = sent && sent.picks ? sent.picks.map(f => [f, songName(f), relSecs(f)]) : all;
          const list = mine.map(([k, n, secs]) => ({ k, name: n, ...(secs ? { secs: Math.round(secs) } : {}), ...(off.has(k) ? { skipped: true } : {}) }));
          const songs = list.filter(x => !x.skipped).map(x => x.name);
          out.push({ id: it.id, name: it.name || '', time: t, ...(end ? { until: clock(end) } : {}), ...(when.finish ? { finish: true, start: hms(at) } : {}), date: ymd(when.tm), at: at.getTime(), mins: Math.max(0, Math.ceil((at - now) / 60000)),
            songs: songs.slice(0, 20), count: fold ? (mine.length ? songs.length : it.perRun || 1) : songs.length, list: list.slice(0, 200), card: it.card || 'main', after: it.after || 'resume', ...(this.preOf(it) ? { pre: this.preOf(it) } : {}), ...(it.soft && !when.finish ? { soft: it.soft } : {}),
            ...(sent ? { sent: true } : {}),
            ...(list.length && !songs.length ? { allSkipped: true } : {}),
            ...(fold ? { folder: { name: path.basename(it.folder), path: it.folder, order: it.order || 'random', played: (rot.played || []).length, total: rot.total || 0,
              ...(this.secsOf(it) ? { minutes: this.secsOf(it) / 60, secs: Math.round(list.filter(x => !x.skipped).reduce((t, x) => t + (x.secs || 0), 0)) } : {}) } } : {}),
            ...(skips.includes(key) ? { skipped: true } : {}) });
        }
      }
    }
    out.sort((a, b) => a.at - b.at);
    // a folder's next songs are those of its first time; a later time plays the songs after them (not known yet)
    const seen = new Set();
    for (const o of out) {
      if (!o.folder || o.sent) continue;      // (a time on its way has its own songs)
      if (seen.has(o.id)) { o.songs = []; o.list = []; delete o.allSkipped; }
      if (!o.skipped) seen.add(o.id);
    }
    return out;
  }
  // the window sees it; it changes as time goes by (checked with each tick)
  refreshSoon() {
    const soon = this.upcoming();
    const sig = JSON.stringify(soon);
    if (sig === this.soonSig) return;
    this.soonSig = sig; this.soon = soon;
    this.notify({ kind: 'soon', soon });
  }
  save(list) { this.cfg.set({ schedules: list }); this.changed(); }

  dayMatches(it, d) {
    if (it.repeat === 'daily') return true;
    if (it.repeat === 'date') return it.date === ymd(d);
    if (it.repeat === 'days') return Array.isArray(it.days) && it.days.includes(d.getDay());
    return false;
  }
  // every few seconds: is a time due now?
  tick() {
    this.takeBack();
    if (this.on()) this.fireDue();
    this.nextLook();
    this.refreshSoon();
    // songs still waiting to be copied (the drive couldn't be reached when the schedule was saved): every minute
    if (Date.now() - this.lastSync > 60000 && this.waitingCopies()) refreshDrives().then(() => this.syncCopies().catch(() => {}));
    // every 10 minutes: songs replaced on their drive are copied again
    else if (this.lastSync && Date.now() - this.lastSync > 10 * 60000) this.syncCopies().catch(() => {});
    if (Date.now() - drivesAt > 5 * 60000) refreshDrives();
    // folders in rotation: songs added or taken out (every 10 minutes)
    if (Date.now() - this.rotAt > 10 * 60000) this.refreshFolders();
    // “ends at”: new songs measured at once, all of them looked at again every 2 minutes
    if (!this.measuring && this.items().some(it => this.hasFinish(it)) && (Date.now() - this.lenAt > LEN_EVERY || this.lengthsWaiting())) this.measureLengths();
  }
  fireDue() {
    const now = this.now();
    for (const it of this.items()) {
      if (!it.enabled) continue;
      // today's times, and yesterday's: a time just before midnight, or one whose end is after midnight
      // (23:00–01:00 and the app opened at 00:20), is still due after the date changed. And tomorrow's: a time
      // just after midnight, sent early for “fade out … s before”
      for (const d of [0, -1, 1]) {
        const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() + d);
        if (!this.dayMatches(it, day)) continue;
        for (const t of it.times || []) {
          const when = this.startOf(it, t, day);
          if (when.pending) continue;          // (“ends at”: a length still being read — the next tick)
          const due = when.at;
          const late = now - due;
          // “fade out … s before”: sent to the window that much (and a tick) early — the window starts the fade when
          // it is due, and the scheduled songs start at the time itself. “Ends at”: the songs must start to the
          // second, so it is always sent early, and on the player's card the music's fade ends at the start
          const pre = this.preOf(it) || (when.finish && this.onMain(it) ? this.fadeLen() : 0);
          const early = pre || when.finish ? pre * 1000 + this.tickMs + 1000 : 0;
          // with an end time: still played late, until the end (the app opened during a live stream's time)
          if (late < -early || late > this.lateLimit(it, t, when.tm)) continue;
          const key = `${ymd(when.tm)} ${t}`;
          const cur = this.items().find(x => x.id === it.id);
          if ((cur?.fired || []).includes(key)) continue;
          if ((cur?.skips || []).includes(key)) {          // skipped (“coming up” › Skip): no song is used up
            // (written once; not marked as played: Undo still plays it late, within its time)
            this.skipLogged = this.skipLogged || new Set();
            if (this.skipLogged.has(`${it.id} ${key}`)) continue;
            this.skipLogged.add(`${it.id} ${key}`);
            this.hist(`·  “${it.name || 'Schedule'}” at ${t} — skipped (Coming up › Skip): nothing played${isFolderItem(it) ? ', no song used up' : ''}`);
            continue;
          }
          this.markFired(it.id, key);
          const end = when.finish ? null : this.endOf(it, t, day);
          this.log(`scheduler: “${it.name || 'schedule'}” ${when.finish ? `to end at ${t}, starts ${hms(due)}` : `due at ${t}`}${end ? ` until ${clock(end)}` : ''}${late > GRACE_MS ? ` (${Math.round(late / 60000)} min late)` : ''}`);
          let sent = null;
          if (late < 0) this.early.set(`${it.id} ${key}`, sent = { id: it.id, key, time: t, at: due.getTime() });
          this.fire(it, t, end ? end.getTime() : 0, true, (cur?.songSkips || {})[key] || [], key, { ...(sent ? { startAt: due.getTime(), pre } : {}), ...(when.finish ? { finish: true } : {}) }, sent);
        }
      }
    }
  }
  // the window plays it: songs copied from a network / USB drive play from the copy (a copy that is gone: from where
  // it came from). endAt (ms, optional): the scheduled songs stop then
  // off: the songs skipped at this time (“coming up” › its songs › Skip)
  // extra: { startAt (ms), pre (s) } — sent early, for “fade out … s before”; sent: its note in this.early
  fire(it, label, endAt = 0, count = true, off = [], key = '', extra = {}, sent = null) {
    if (isFolderItem(it)) { this.fireFolder(it, label, endAt, count, off, key, extra, sent).catch(e => this.log(`scheduler: ${e.message}`)); return; }
    const skip = new Set(off);
    const list = (it.songs || []).filter(s => !skip.has(s.path));
    const paths = list.map(s => this.playPath(s));
    const nm = it.name || 'Schedule';
    const lines = [`▶  “${nm}” ${extra.finish ? 'to end at' : 'at'} ${label}${count ? '' : ' (Run now — tried by hand)'} — ${paths.length} song${paths.length === 1 ? '' : 's'}${endAt ? `, until ${(count ? clock : hm)(new Date(endAt))}` : ''}${this.cardWords(it)}`];
    if (list.length) lines.push(`     songs: ${list.map(s => s.name || songName(s.path)).join(' · ')}`);
    if (skip.size) lines.push(`     skipped beforehand (Coming up): ${[...skip].map(songName).join(' · ')}`);
    if (!paths.length) { this.nothingSent(sent); lines.push('     every song was skipped — nothing played'); this.hist(lines); this.log(`scheduler: “${nm}”: every song skipped at ${label}`); return; }
    this.hist(lines);
    this.send(it, paths, label, endAt, { key, counted: false, ...extra });
  }
  cardWords(it) { return it.card && it.card !== 'main' ? ' · on another sound card' : ''; }
  // nothing went to the window after all: it isn't on its way
  nothingSent(sent) { if (sent) this.early.delete(`${sent.id} ${sent.key}`); }
  // meta: { key ('YYYY-MM-DD HH:MM'), counted (a folder's songs were counted as played), rels (path → its place in
  // the folder) } — the window reports back what really played (report())
  send(it, paths, label, endAt, meta = {}) {
    this.notify({ kind: 'fire', item: { id: it.id, name: it.name || '', card: it.card || 'main', after: it.after || 'resume', volume: it.volume ?? 80 }, paths, label, endAt, meta });
  }
  // ---- a folder in rotation ----
  // one change of a schedule's rotation at a time (reading a folder takes a while: it may be changed meanwhile).
  // Each schedule has its own line: a big folder being measured doesn't hold up the others
  serialRot(id, fn) { const p = (this.rotChains.get(id) || Promise.resolve()).then(fn); this.rotChains.set(id, p.catch(() => {})); return p; }
  setRot(id, rot) {
    const list = this.items();
    const old = list.find(x => x.id === id);
    if (!old || JSON.stringify(old.rot || null) === JSON.stringify(rot)) return;
    this.cfg.set({ schedules: list.map(x => (x.id === id ? { ...x, rot } : x)) });
  }
  perRun(it) { return Math.max(1, Math.min(PER_RUN_MAX, Math.round(+it.perRun) || 1)); }
  // a time instead of a number of songs: the songs that fit in it, none cut off (seconds, or 0)
  secsOf(it) { return it.limit === 'time' ? Math.max(1, Math.min(MINUTES_MAX, Math.round(+it.minutes) || 1)) * 60 : 0; }
  // read the folder again: songs added / taken out, the next songs chosen when needed. mode 'another': other songs
  // for the next time. → { it, files (null: can't be read now), rot }
  rotation(id, mode = '') {
    return this.serialRot(id, async () => {
      let it = this.items().find(x => x.id === id);
      if (!isFolderItem(it)) return null;
      const folder = it.folder;
      const files = await scanFolder(folder, this.exts);
      // with a time: each song's length (measured once, kept in rot.len)
      let len = null;
      if (files && this.secsOf(it)) {
        const have = new Set(files);
        len = Object.fromEntries(Object.entries((it.rot || {}).len || {}).filter(([f, d]) => have.has(f) && d > 0));
        if (this.measure) {
          for (const f of files) {
            if (len[f] > 0) continue;
            const d = await Promise.resolve(this.measure(path.join(folder, f))).catch(() => 0);
            if (d > 0) len[f] = Math.round(d * 10) / 10;
          }
        }
      }
      it = this.items().find(x => x.id === id);
      if (!isFolderItem(it) || it.folder !== folder) return null;
      let rot = { ...emptyRot(), ...(it.rot || {}) };
      if (!files) return { it, files: null, pool: null, rot };
      const secs = this.secsOf(it);
      if (len) rot.len = len;
      len = rot.len || {};
      // with a time: the songs longer than it are left out (none is cut off); songs not measured yet wait
      const pool = secs ? files.filter(f => len[f] > 0 && len[f] <= secs) : files;
      const limit = secs ? { secs, len } : { k: this.perRun(it) };
      const inPool = new Set(pool);
      rot = { ...rot, played: (rot.played || []).filter(f => inPool.has(f)), total: pool.length,
        long: secs ? files.filter(f => len[f] > secs).length : 0, unmeasured: secs ? files.filter(f => !(len[f] > 0)).length : 0 };
      if (pool.length && rot.played.length >= pool.length) rot = { ...rot, played: [], round: (rot.round || 1) + 1 };
      if (!pool.length) rot.next = [];
      else if (mode === 'another') rot.next = pickRotation(pool, rot, limit, it.order, this.rand, rot.next);
      else if (!nextValid(pool, rot, limit)) rot.next = pickRotation(pool, rot, limit, it.order, this.rand);
      this.setRot(id, rot);
      return { it, files, pool, limit, rot };
    });
  }
  async refreshFolders() {
    this.rotAt = Date.now();
    const before = JSON.stringify(this.items().map(x => x.rot || null));
    for (const it of this.items()) if (isFolderItem(it)) await this.rotation(it.id).catch(() => {});
    if (JSON.stringify(this.items().map(x => x.rot || null)) !== before) { this.changed(); this.syncCopies().catch(() => {}); }
  }
  // where a song of the folder plays from: its copy on this computer (a network / USB folder), else the folder
  folderPath(folder, rel) {
    const abs = path.join(folder, rel);
    const local = this.copyOf(abs);
    if (local && this.exists(local)) return local;      // (a copy that is here plays, whatever is known about the drive now)
    return abs;
  }
  copyOf(src) { for (const [l, s] of Object.entries(this.cfg.get('schedCopies', {}))) if (s === src) return l; return null; }
  // the folder's songs to copy here (the next) and to keep (the next and the last: the last may still be playing)
  folderSources(it, withLast = false) {
    if (!isFolderItem(it) || !this.needsCopy(path.join(it.folder, 'x'))) return [];
    const rot = it.rot || {};
    return [...new Set([...(rot.next || []), ...(withLast ? rot.last || [] : [])])].map(r => path.join(it.folder, r));
  }
  async fireFolder(it, label, endAt, count, off = [], key = '', extra = {}, sent = null) {
    const r = await this.rotation(it.id);
    if (!r || sent?.cancelled) return;
    let picks = r.rot.next || [];
    const nm = it.name || 'Schedule', fname = path.basename(it.folder);
    const secs = this.secsOf(it);
    const head = `▶  “${nm}” ${extra.finish ? 'to end at' : 'at'} ${label}${count ? '' : ' (Run now — tried by hand, not counted)'} — from the folder “${fname}”, ${secs ? `songs for ${secs / 60} min` : `${this.perRun(it)} song${this.perRun(it) === 1 ? '' : 's'}`} ${it.order === 'name' ? 'by name' : 'at random'}${endAt ? `, until ${hm(new Date(endAt))}` : ''}${this.cardWords(it)}`;
    if (!r.files) {
      // the folder can't be read now (a NAS that is off, a pendrive taken out): the next songs that were copied here
      // still play
      if (!picks.length || !picks.every(p => { const l = this.copyOf(path.join(it.folder, p)); return l && this.exists(l); })) {
        this.toast(`Scheduler: “${it.name || 'schedule'}” — the folder ${path.basename(it.folder)} can’t be read now, so nothing played`);
        this.log(`scheduler: “${it.name || 'schedule'}”: folder ${it.folder} can't be read`);
        this.hist([head, `     ✕ the folder can’t be read now (${it.folder}) — nothing played`]);
        this.nothingSent(sent);
        return;
      }
    } else if (!r.pool.length) {
      this.toast(`Scheduler: “${it.name || 'schedule'}” — ${r.files.length ? `no song of the folder ${path.basename(it.folder)} is short enough for ${this.secsOf(r.it) / 60} min` : `no songs in the folder ${path.basename(it.folder)}`}`);
      this.hist([head, `     ✕ ${r.files.length ? `no song of the folder is short enough for ${this.secsOf(r.it) / 60} min` : 'no songs in the folder'} — nothing played`]);
      this.nothingSent(sent);
      return;
    }
    // songs skipped this time: not played, and not counted (they come another time)
    const skip = new Set(off);
    const skipped = picks.filter(p => skip.has(p));
    picks = picks.filter(p => !skip.has(p));
    const r0 = { ...emptyRot(), ...(r.rot || {}) };
    const lines = [head, `     round ${r0.round || 1}: ${(r0.played || []).length} of ${r0.total || '?'} songs had played · ${it.folder}`];
    if (picks.length) lines.push(`     picked: ${picks.map(songName).join(' · ')}`);
    if (skipped.length) lines.push(`     skipped beforehand (Coming up): ${skipped.map(songName).join(' · ')} — not counted, they come another time`);
    if (!picks.length) { this.nothingSent(sent); lines.push('     every song was skipped — nothing played'); this.hist(lines); this.log(`scheduler: “${it.name || 'schedule'}”: every song skipped at ${label}`); return; }
    this.hist(lines);
    const paths = picks.map(p => this.folderPath(it.folder, p));
    if (count) {
      // counted at once (written now: a restart doesn't play them again in this round), the songs after them chosen
      await this.serialRot(it.id, async () => {
        const cur = this.items().find(x => x.id === it.id);
        if (!isFolderItem(cur) || sent?.cancelled) return;
        const before = { ...emptyRot(), ...(cur.rot || {}) };
        let rot;
        if (r.files) rot = advanceRotation(r.pool, before, picks);
        else {        // (the folder can't be read: counted by the number of songs it had)
          rot = { ...before, played: [...new Set([...(before.played || []), ...picks])], last: picks };
          if (rot.total && rot.played.length >= rot.total) rot = { ...rot, played: [], round: (rot.round || 1) + 1 };
        }
        rot.next = r.files ? pickRotation(r.pool, rot, r.limit, cur.order, this.rand) : [];
        if ((rot.round || 1) > (before.round || 1)) this.hist(`     every song of “${path.basename(cur.folder)}” has now been picked — round ${rot.round} begins`);
        // (sent early: the round as it was, in case the time is skipped before it comes)
        if (sent) Object.assign(sent, { picks, folder: cur.folder, rot: { played: before.played, next: before.next, last: before.last, round: before.round } });
        this.setRot(cur.id, rot);
        this.cfg.saveNow();
      });
      this.changed();
      this.syncCopies().catch(() => {});
    }
    if (sent?.cancelled) return;      // (skipped or switched off while the folder was read)
    this.log(`scheduler: “${it.name || 'schedule'}” from ${it.folder}: ${picks.join(', ')}${count ? '' : ' (not counted)'}`);
    const rels = {};
    picks.forEach((p, k) => { rels[paths[k]] = p; });
    this.send(it, paths, label, endAt, { key, counted: !!count, rels, ...extra });
  }
  // ---- what the window says really happened (the log; a folder's song that didn't play is not counted) ----
  // ev: { kind: 'song', id, name, time, title, outcome: 'played'|'skipped'|'notReached'|'takenOut', why, from, to,
  //       secs (played), dur, rel, counted }  |  { kind: 'end', id, name, time, how, then, played, skipped, from, to }
  report(ev) {
    if (!ev || typeof ev !== 'object') return { ok: false };
    const it = this.items().find(x => x.id === ev.id);
    const nm = String(ev.name || (it && it.name) || 'Schedule').slice(0, 120), title = String(ev.title || '').slice(0, 200);
    const t = (ms) => (ms ? new Date(+ms).toTimeString().slice(0, 8) : '');
    if (ev.kind === 'song') {
      const fold = isFolderItem(it) && ev.rel && ev.counted;
      if (ev.outcome === 'played') this.hist(`     ♪ played       ${title} — ${t(ev.from)}–${t(ev.to)} (${slen(ev.secs)}${ev.dur && Math.abs(ev.dur - ev.secs) > 3 ? ` of ${slen(ev.dur)}` : ''})${ev.why ? ` · ${ev.why}` : ''}`);
      else {
        const what = ev.outcome === 'takenOut' ? 'taken out  ' : ev.outcome === 'notReached' ? 'not played ' : 'skipped    ';
        const when = ev.from ? ` — ${t(ev.from)}–${t(ev.to)}, after ${slen(ev.secs)}${ev.dur ? ` of ${slen(ev.dur)}` : ''}` : '';
        this.hist(`     ⤼ ${what}  ${title}${when}${ev.why ? ` (${ev.why})` : ''}${fold ? ' · not counted: it comes another time' : ''}`);
        if (fold) this.notPlayed(ev.id, String(ev.rel)).catch(() => {});
      }
      return { ok: true };
    }
    if (ev.kind === 'end') {
      const mins = ev.from && ev.to ? Math.round((ev.to - ev.from) / 60000) : 0;
      this.hist(`■  “${nm}” at ${ev.time} ${ev.how || 'finished'} — ${ev.played || 0} played${ev.skipped ? `, ${ev.skipped} skipped` : ''}${ev.from ? ` · ${t(ev.from).slice(0, 5)}–${t(ev.to).slice(0, 5)} (${mins} min)` : ''}${ev.then ? ` · then ${ev.then}` : ''}`);
      this.notify({ kind: 'changed' });          // (History / a description shows it)
      return { ok: true };
    }
    if (ev.kind === 'note') { this.hist(`·  “${nm}”${ev.time ? ` at ${ev.time}` : ''}: ${String(ev.text || '').slice(0, 300)}`); return { ok: true }; }
    return { ok: false };
  }
  // a folder's song that was counted when its time came but didn't play (skipped, the schedule ended first): it
  // is not counted any more, so it comes another time
  notPlayed(id, rel) {
    return this.serialRot(id, async () => {
      const it = this.items().find(x => x.id === id);
      if (!isFolderItem(it) || !it.rot) return;
      const played = (it.rot.played || []).filter(f => f !== rel);
      if (played.length !== (it.rot.played || []).length) { this.setRot(id, { ...it.rot, played }); this.cfg.saveNow(); this.changed(); }
    });
  }
  async anotherSong(id) {
    if (this.onItsWay(id)) return { ok: false, error: ON_WAY };
    const r = await this.rotation(id, 'another').catch(() => null);
    if (!r) return { ok: false, error: 'That schedule was not found' };
    if (!r.files) return { ok: false, error: 'The folder can’t be read now' };
    this.changed(); this.syncCopies().catch(() => {});
    this.hist(`·  Coming up: “${r.it.name || 'Schedule'}” — other songs picked: ${(r.rot.next || []).map(songName).join(' · ')}`);
    return { ok: true, msg: `Next: ${(r.rot.next || []).map(songName).join(' · ')}` };
  }
  async restartRound(id) {
    await this.serialRot(id, async () => { const it = this.items().find(x => x.id === id); if (isFolderItem(it)) this.setRot(id, { ...emptyRot(), round: ((it.rot || {}).round || 1) + 1 }); });
    for (const s of this.early.values()) if (s.id === id) delete s.rot;      // (the new round is not undone by a skip)
    const r = await this.rotation(id).catch(() => null);
    if (!r) return { ok: false, error: 'That schedule was not found' };
    this.changed(); this.syncCopies().catch(() => {});
    this.hist(`·  “${r.it.name || 'Schedule'}”: round started again by hand — every song of “${path.basename(r.it.folder)}” can play again`);
    return { ok: true, msg: 'A new round: every song of the folder can play again' };
  }
  // ---- skipping a time (“coming up” › Skip) ----
  skip(id, date, time, wholeDay = false) {
    if (!DATE_RE.test(String(date)) || !TIME_RE.test(String(time))) return { ok: false, error: 'That time was not found' };
    const it = this.items().find(x => x.id === id);
    if (!it) return { ok: false, error: 'That schedule was not found' };
    const [y, mo, d] = date.split('-').map(Number);
    const day = new Date(y, mo - 1, d);
    const keys = wholeDay ? (this.dayMatches(it, day) ? it.times || [] : []).map(t => `${date} ${t}`) : [`${date} ${time}`];
    if (!keys.includes(`${date} ${time}`)) keys.push(`${date} ${time}`);
    const keep = this.keepSkips(it.skips);
    const skips = [...new Set([...keep, ...keys])];
    this.cfg.set({ schedules: this.items().map(x => (x.id === id ? { ...x, skips } : x)) }); this.cfg.saveNow();
    this.changed();
    this.hist(`·  Coming up: “${it.name || 'Schedule'}” ${wholeDay && keys.length > 1 ? `— all its times on ${date} skipped` : `at ${time} (${date}) will be skipped`}`);
    return { ok: true, msg: wholeDay && keys.length > 1 ? `“${it.name || 'Schedule'}” skipped today` : `“${it.name || 'Schedule'}” at ${time} skipped` };
  }
  unskip(id, date, time) {
    const it = this.items().find(x => x.id === id);
    if (!it) return { ok: false, error: 'That schedule was not found' };
    const skips = this.keepSkips(it.skips).filter(k => k !== `${date} ${time}`);
    this.cfg.set({ schedules: this.items().map(x => (x.id === id ? { ...x, skips } : x)) }); this.cfg.saveNow();
    this.changed();
    this.hist(`·  Coming up: “${it.name || 'Schedule'}” at ${time} (${date}) — skip undone, it plays`);
    return { ok: true, msg: `“${it.name || 'Schedule'}” at ${time} plays again` };
  }
  // ---- one song at one time (“coming up” › its songs) ----
  skipSong(id, date, time, song, on = true) {
    if (!DATE_RE.test(String(date)) || !TIME_RE.test(String(time)) || typeof song !== 'string' || !song) return { ok: false, error: 'That song was not found' };
    const it = this.items().find(x => x.id === id);
    if (!it) return { ok: false, error: 'That schedule was not found' };
    const key = `${date} ${time}`;
    if (this.onItsWay(id, key)) return { ok: false, error: ON_WAY };      // (the window has its songs already)
    const all = this.keepSongSkips(it.songSkips);
    const cur = new Set(all[key] || []);
    if (on) cur.add(song); else cur.delete(song);
    if (cur.size) all[key] = [...cur].slice(-200); else delete all[key];
    this.cfg.set({ schedules: this.items().map(x => (x.id === id ? { ...x, songSkips: all } : x)) }); this.cfg.saveNow();
    this.changed();
    const nm = songName(song);
    this.hist(`·  Coming up: “${it.name || 'Schedule'}” at ${time} — “${nm}” ${on ? 'will be skipped' : 'skip undone, it plays'}`);
    return { ok: true, msg: on ? `“${nm}” skipped at ${time}${isFolderItem(it) ? ' — it comes another time' : ''}` : `“${nm}” plays at ${time} again` };
  }
  keepSongSkips(obj) {
    const n = this.now(), y = ymd(new Date(n.getFullYear(), n.getMonth(), n.getDate() - 1));
    const out = {};
    for (const [k, v] of Object.entries(obj && typeof obj === 'object' ? obj : {})) if (k.slice(0, 10) >= y && Array.isArray(v)) out[k] = v.filter(x => typeof x === 'string');
    return out;
  }
  // a folder: another song in place of one of the next songs (with a time: as many as fit in its place)
  async swapSong(id, song) {
    if (this.onItsWay(id)) return { ok: false, error: ON_WAY };
    const r = await this.rotation(id).catch(() => null);
    if (!r) return { ok: false, error: 'That schedule was not found' };
    if (!r.files) return { ok: false, error: 'The folder can’t be read now' };
    const res = await this.serialRot(id, async () => {
      const it = this.items().find(x => x.id === id);
      if (!isFolderItem(it)) return { ok: false, error: 'That schedule was not found' };
      const rot = { ...emptyRot(), ...(it.rot || {}) }, next = rot.next || [];
      const at = next.indexOf(song);
      if (at < 0) return { ok: false, error: 'That song is no longer one of the next songs' };
      const others = next.filter(f => f !== song), len = rot.len || {};
      const secs = this.secsOf(it);
      const limit = secs ? { secs: secs - others.reduce((t, f) => t + (len[f] || 0), 0), len } : { k: 1 };
      // not the song itself, nor the other next songs
      const pool = r.pool.filter(f => f !== song && !others.includes(f));
      let put = pool.length && (!secs || limit.secs > 0) ? pickRotation(pool, rot, limit, it.order, this.rand) : [];
      put = put.filter(f => f !== song && !others.includes(f));
      if (!put.length) return { ok: false, error: secs ? 'No other song fits in the time left' : 'There is no other song in the folder' };
      let nn = [...next.slice(0, at), ...put, ...next.slice(at + 1)];
      if (it.order === 'name') { const pos = new Map(r.pool.map((f, i) => [f, i])); nn = nn.sort((a, b) => pos.get(a) - pos.get(b)); }   // (by name: still in name order)
      this.setRot(id, { ...rot, next: nn });
      this.hist(`·  Coming up: “${it.name || 'Schedule'}” — “${songName(song)}” swapped for ${put.map(f => `“${songName(f)}”`).join(' · ')} (it stays unplayed: it comes another time)`);
      return { ok: true, msg: `“${songName(song)}” → ${put.map(songName).join(' · ')}` };
    });
    if (res.ok) { this.changed(); this.syncCopies().catch(() => {}); }
    return res;
  }
  // skips of times long gone are dropped (from yesterday on are kept: a time past midnight)
  keepSkips(list) {
    const n = this.now(), y = ymd(new Date(n.getFullYear(), n.getMonth(), n.getDate() - 1));
    return (Array.isArray(list) ? list : []).filter(k => typeof k === 'string' && k.slice(0, 10) >= y).slice(-50);
  }
  markFired(id, key) {
    const list = this.items().map(x => (x.id === id ? { ...x, fired: [...(x.fired || []), key].slice(-20) } : x));
    this.cfg.set({ schedules: list }); this.cfg.saveNow();      // written at once: never twice after a restart
  }
  // the next time a schedule plays (within 8 days): { at (the start), t (the chosen time), finish, pending } or null
  nextPlay(it, from = this.now()) {
    if (!it.enabled || !(it.times || []).length) return null;
    let best = null, after = 0;
    // from yesterday: a time whose end is after midnight may still start; one day past the first found: with
    // “ends at” a time just after midnight starts before it
    for (let d = -1; d < 9 && after < 2; d++) {
      const day = new Date(from.getFullYear(), from.getMonth(), from.getDate() + d);
      if (this.dayMatches(it, day)) {
        for (const t of it.times) {
          const w = this.startOf(it, t, day), key = `${ymd(w.tm)} ${t}`;
          if ((it.skips || []).includes(key)) continue;
          const fired = (it.fired || []).includes(key);
          if (w.at > from) { if (fired && w.finish && !this.early.has(`${it.id} ${key}`)) continue; }     // (played: shorter songs now don't bring it back)
          else if (fired || from - w.at >= this.lateLimit(it, t, w.tm)) continue;
          if (!best || w.at < best.at) best = { ...w, t };
        }
      }
      if (best) after++;
    }
    return best;
  }
  describe(it) {
    const when = it.repeat === 'daily' ? 'every day' : it.repeat === 'date' ? (it.date === ymd(this.now()) ? 'today only' : `on ${it.date}`)
      : (it.days || []).length === 7 ? 'every day' : (it.days || []).slice().sort().map(d => DAY_NAMES[d]).join(' ');
    return `${(it.times || []).slice().sort().map(t => (this.isFinish(it, t) ? `ends ${t}` : it.ends && it.ends[t] ? `${t}–${it.ends[t]}` : t)).join(' · ')} — ${when}`;
  }
  list() {
    const now = this.now();
    return {
      ok: true, on: this.on(), now: hm(now), today: ymd(now), day: now.getDay(),
      folder: this.folder, copies: this.copyInfo(), waiting: this.waitingCopies(),
      items: this.items().map(it => {
        const n = this.nextPlay(it, now);
        const run = this.hasFinish(it) ? this.runLength(it) : null;
        const done = it.repeat === 'date' && it.date < ymd(now);
        const songs = (it.songs || []).map(s => ({ ...s, where: this.songWhere(s) }));
        const rotation = isFolderItem(it) ? { played: (it.rot?.played || []).length, total: it.rot?.total || 0, round: it.rot?.round || 1,
          next: (it.rot?.next || []).map(songName), folderName: path.basename(it.folder), long: it.rot?.long || 0, unmeasured: it.rot?.unmeasured || 0,
          secs: Math.round((it.rot?.next || []).reduce((t, f) => t + ((it.rot?.len || {})[f] || 0), 0)), where: this.needsCopy(path.join(it.folder, 'x')) ? 'remote' : 'here' } : undefined;
        return { ...it, songs, rot: undefined, skips: undefined, skipped: this.keepSkips(it.skips), songSkips: undefined, rotation, fired: undefined, summary: this.describe(it), next: n ? { date: ymd(n.at), time: n.finish ? hm(n.at) : clock(n.at), today: ymd(n.at) === ymd(now) } : null, done, ...(run ? { runSecs: run.pending ? 0 : Math.round(run.secs * 10) / 10 } : {}) };
      }).sort(byTime),            // arranged by time of day: the earliest time first (then the name)
    };
  }

  // ---- songs from a network / USB drive: copied to this computer ----
  // (never our own copies: the Music folder itself may be on a network drive)
  needsCopy(p) { return !!this.folder && !!p && !isYtLink(p) && path.isAbsolute(p) && !isInside(p, this.folder) && this.isRemote(p); }
  exists(p) { try { return fs.statSync(p).isFile(); } catch { return false; } }
  // where a schedule song plays from: 'here' (on this computer), 'wait' (to be copied here), 'yt' (YouTube:
  // needs the internet), 'gone' (not found)
  songWhere(s) {
    if (isYtLink(s.path)) return 'yt';              // (a video, or a channel's live page)
    if (this.needsCopy(s.path)) return 'wait';
    if (this.exists(s.path)) return 'here';
    return s.from && this.needsCopy(s.from) ? 'wait' : 'gone';
  }
  // for the editor: is each of these songs on a network / USB drive (copied when saved)?
  async whereOf(paths) {
    await refreshDrives();
    return (paths || []).map(p => (isYtLink(p) ? 'yt' : this.needsCopy(p) ? 'remote' : 'here'));
  }
  // the song to copy for this schedule song, or null
  copySource(s) {
    if (this.needsCopy(s.path)) return s.path;
    if (s.from && this.needsCopy(s.from) && !this.exists(s.path)) return s.from;      // its copy was deleted
    return null;
  }
  waitingCopies() {
    if (!this.folder) return 0;
    const src = new Set();
    for (const it of this.items()) for (const s of it.songs || []) { const c = this.copySource(s); if (c) src.add(c); }
    for (const it of this.items()) for (const f of this.folderSources(it)) { const l = this.copyOf(f); if (!l || !this.exists(l)) src.add(f); }
    return src.size;
  }
  copyInfo() {
    const copies = this.cfg.get('schedCopies', {});
    let count = 0, bytes = 0;
    for (const f of Object.keys(copies)) { try { bytes += fs.statSync(f).size; count++; } catch {} }
    return { count, bytes };
  }
  async reachable(src) { return withTimeout(fsp.stat(src).then(st => st.isFile(), () => false), 10000, false); }
  // over: the copy to write again (the song was replaced on its drive)
  async copyIn(src, over = '') {
    const ext = path.extname(src), stem = path.basename(src, ext);
    let to = over || path.join(this.folder, stem + ext);
    if (!over) for (let n = 2; fs.existsSync(to); n++) to = path.join(this.folder, `${stem} (${n})${ext}`);
    const part = path.join(path.dirname(to), `.${path.basename(to)}.copying`);
    const st = await fsp.stat(src);      // (noted before copying: a change meanwhile is seen the next time)
    try {
      await fsp.copyFile(src, part);
      if (over) await fsp.chmod(over, 0o666).catch(() => {});      // (a read-only song makes a read-only copy)
      await fsp.rename(part, to);
    } catch (e) { await fsp.unlink(part).catch(() => {}); throw e; }
    this.stamp(to, st);
    return to;
  }
  // what a copy's song was like when it was copied (size and time)
  stamp(local, st) { this.cfg.set({ schedCopyStamps: { ...this.cfg.get('schedCopyStamps', {}), [local]: { size: st.size, mtime: st.mtimeMs } } }); }
  replaced(local, st) {
    const was = this.cfg.get('schedCopyStamps', {})[local];
    if (was) return st.size !== was.size || Math.abs(st.mtimeMs - was.mtime) > 2000;
    // (copied by an older version, nothing noted: another size, or changed after the copy was made)
    let copy; try { copy = fs.statSync(local); } catch { return false; }
    if (st.size !== copy.size || st.mtimeMs > copy.mtimeMs + 2000) return true;
    this.stamp(local, st);
    return false;
  }
  // a song replaced on its drive (same name) since it was copied: copied again over the copy, so the schedule keeps
  // its path. A drive that doesn't answer: the copy is all there is. → how many were copied
  async refreshCopies(wanted) {
    const used = new Set(this.items().flatMap(it => (it.songs || []).map(s => s.path)));
    const slow = new Set();      // (a drive that doesn't answer is not asked again for each of its songs)
    let n = 0;
    for (const [local, src] of Object.entries(this.cfg.get('schedCopies', {}))) {
      if (!(used.has(local) || wanted.has(src)) || !isInside(local, this.folder) || !this.exists(local)) continue;
      const drive = (/^\/Volumes\/[^/]+/.exec(src) || [path.parse(src).root])[0];
      if (slow.has(drive)) continue;
      const st = await withTimeout(fsp.stat(src).catch(() => null), 10000, 'slow');
      if (st === 'slow') { slow.add(drive); continue; }
      if (!st || !st.isFile() || !this.replaced(local, st)) continue;
      try { await this.copyIn(src, local); n++; this.log(`scheduler: ${src} was replaced — copied again → ${local}`); }
      catch (e) { this.log(`scheduler: could not copy ${src} again: ${e.message}`); }      // (the copy may be playing: next time)
    }
    return n;
  }
  // one at a time; asked again while running: runs once more at the end
  syncCopies(announce = false) {
    if (!this.folder) return Promise.resolve(null);
    if (announce) this.announce = true;
    if (this.syncing) { this.syncAgain = true; return this.syncing; }
    this.syncing = (async () => {
      let r;
      do { this.syncAgain = false; r = await this.doSync(); } while (this.syncAgain);
      return r;
    })().finally(() => { this.syncing = null; });
    return this.syncing;
  }
  async doSync() {
    this.lastSync = Date.now();
    const copies = { ...this.cfg.get('schedCopies', {}) };
    const bySrc = new Map(Object.entries(copies).filter(([l]) => this.exists(l)).map(([l, s]) => [s, l]));
    const sources = new Set();
    for (const it of this.items()) for (const s of it.songs || []) { const c = this.copySource(s); if (c) sources.add(c); }
    for (const it of this.items()) for (const f of this.folderSources(it)) sources.add(f);       // a folder's next songs
    if (sources.size) await fsp.mkdir(this.folder, { recursive: true }).catch(() => {});
    let copied = await this.refreshCopies(sources), waiting = 0, failed = 0;
    for (const src of sources) {
      let local = bySrc.get(src);
      if (!local) {
        if (!(await this.reachable(src))) { waiting++; continue; }
        try {
          local = await this.copyIn(src);
          copies[local] = src; bySrc.set(src, local); copied++;
          this.cfg.set({ schedCopies: { ...this.cfg.get('schedCopies', {}), [local]: src } });
          this.log(`scheduler: copied ${src} → ${local}`);
        } catch (e) { failed++; this.log(`scheduler: could not copy ${src}: ${e.message}`); continue; }
      }
      // every schedule with this song plays the copy from now on
      const list = this.items().map(it => ({ ...it, songs: (it.songs || []).map(s => (this.copySource(s) === src ? { ...s, path: local, from: src } : s)) }));
      this.cfg.set({ schedules: list });
    }
    // copies no schedule uses any more
    const used = new Set();
    for (const it of this.items()) for (const s of it.songs || []) used.add(s.path);
    for (const it of this.items()) for (const f of this.folderSources(it, true)) { const l = this.copyOf(f); if (l) used.add(l); }
    const keep = {};
    let removed = 0;
    // never while its drive is not there (a pendrive taken out, a NAS that is off) or while Windows hasn't said what
    // the drives are: then the copy is all there is to play, and it is not known that no schedule needs it
    const known = this.drivesKnown(), rootUp = new Map();
    const rootThere = async (src) => {
      if (typeof src !== 'string' || !path.isAbsolute(src)) return true;
      const root = path.parse(src).root || src;
      if (!rootUp.has(root)) rootUp.set(root, await withTimeout(fsp.stat(root).then(() => true, () => false), 10000, false));
      return rootUp.get(root);
    };
    for (const [local, src] of Object.entries(this.cfg.get('schedCopies', {}))) {
      if (used.has(local) || !isInside(local, this.folder)) { keep[local] = src; continue; }
      if (!known || !(await rootThere(src))) { keep[local] = src; continue; }
      await fsp.unlink(local).catch(() => {}); removed++;
    }
    if (removed || Object.keys(keep).length !== Object.keys(this.cfg.get('schedCopies', {})).length) this.cfg.set({ schedCopies: keep });
    const stamps = Object.entries(this.cfg.get('schedCopyStamps', {}));
    const left = stamps.filter(([l]) => l in keep);
    if (left.length !== stamps.length) this.cfg.set({ schedCopyStamps: Object.fromEntries(left) });
    const announce = this.announce; this.announce = false;
    if (copied || removed) this.changed();
    if (copied) this.toast(`Scheduler: ${copied === 1 ? '1 song' : copied + ' songs'} copied to this computer (${path.basename(this.folder)}) — ${copied === 1 ? 'it plays' : 'they play'} even when the network or USB drive is not there`);
    if (announce && (waiting || failed)) this.toast(`Scheduler: ${waiting + failed === 1 ? '1 song' : waiting + failed + ' songs'} could not be copied to this computer yet — is the drive connected? Trying again every minute`);
    return { copied, waiting, failed, removed };
  }
  // ---- changes from the Scheduler window ----
  check(x) {
    const name = String(x.name || '').trim().slice(0, 80);
    const songs = (Array.isArray(x.songs) ? x.songs : []).slice(0, 200)
      .map(s => {
        const o = { path: String((s && s.path) || '').slice(0, 2000), name: String((s && s.name) || '').slice(0, 200) };
        // a copy remembers where it came from (only a network / USB place)
        const from = String((s && s.from) || '').slice(0, 2000);
        if (from && this.needsCopy(from) && this.folder && isInside(o.path, this.folder)) o.from = from;
        return o;
      }).filter(s => s.path);
    // a folder in rotation: perRun songs of it each time, at random or by name
    const source = x.source === 'folder' ? 'folder' : 'songs';
    let fold = {};
    if (source === 'folder') {
      const folder = String(x.folder || '').slice(0, 2000);
      if (!folder || !path.isAbsolute(folder)) return { error: 'Choose the folder' };
      fold = { source, folder, perRun: Math.max(1, Math.min(PER_RUN_MAX, Math.round(+x.perRun) || 1)), order: x.order === 'name' ? 'name' : 'random',
        limit: x.limit === 'time' ? 'time' : 'count', minutes: Math.max(1, Math.min(MINUTES_MAX, Math.round(+x.minutes) || 5)) };
      songs.length = 0;
    } else if (!songs.length) return { error: 'Add at least one song' };
    const times = [...new Set((Array.isArray(x.times) ? x.times : []).map(String).filter(t => TIME_RE.test(t)).map(tidyTime))].sort();
    if (!times.length) return { error: 'Add at least one time' };
    const repeat = ['daily', 'date', 'days'].includes(x.repeat) ? x.repeat : 'daily';
    let date = '', days = [];
    if (repeat === 'date') { date = String(x.date || ''); if (!DATE_RE.test(date)) return { error: 'Choose the date' }; }
    if (repeat === 'days') { days = [...new Set((Array.isArray(x.days) ? x.days : []).map(Number).filter(d => d >= 0 && d <= 6))].sort(); if (!days.length) return { error: 'Choose at least one day' }; }
    const card = String(x.card || 'main').slice(0, 300);
    const after = ['resume', 'next', 'stop'].includes(x.after) ? x.after : 'resume';
    const volume = Math.max(0, Math.min(100, Math.round(+x.volume >= 0 ? +x.volume : 80)));
    // soft: at its time it waits for the playing song to end — at most so many minutes (−1: however long it is)
    const soft = [-1, 5, 10, 15, 30, 60].includes(+x.soft) ? +x.soft : 0;
    const fadeBefore = soft ? 0 : Math.max(0, Math.min(300, Math.round(+x.fadeBefore) || 0));
    // “ends at”: these times are when the songs finish
    const finish = [...new Set((Array.isArray(x.finish) ? x.finish : []).map(String).map(tidyTime))].filter(t => times.includes(t)).sort();
    if (finish.length && songs.some(s => YT_LIVE_PAGE.test(s.path))) return { error: 'A YouTube live has no length, so it can’t use “Ends at” — use “Starts at” with “until”' };
    // end times, one for a start time (optional): never the same as its start; ends of times that are gone are dropped
    const ends = {};
    for (const [t, e] of Object.entries(x.ends && typeof x.ends === 'object' ? x.ends : {}).map(p => p.map(v => tidyTime(String(v || ''))))) {
      if (!times.includes(t) || !e || finish.includes(t)) continue;
      if (!TIME_RE.test(e)) return { error: `Choose the end time for ${t}` };
      if (e === t) return { error: `The end time for ${t} is the same as its start` };
      ends[t] = e;
    }
    // a channel's live page plays as long as it is live: it needs an end time
    if (songs.some(s => YT_LIVE_PAGE.test(s.path)) && times.some(t => !ends[t])) return { error: 'A YouTube live needs an end time for every start time (“until”)' };
    return { item: { name, ...fold, songs, times, ...(Object.keys(ends).length ? { ends } : {}), ...(finish.length ? { finish } : {}), repeat, date, days, card, after, volume, ...(fadeBefore ? { fadeBefore } : {}), ...(soft ? { soft } : {}), enabled: x.enabled !== false } };
  }
  async upsert(x) {
    await refreshDrives();
    const c = this.check(x || {});
    if (c.error) return { ok: false, error: c.error };
    // “ends at” with chosen songs: every length must be known, or there is no start to work out
    if (c.item.finish && !isFolderItem(c.item)) {
      for (const f of this.timedSongs(c.item)) await this.measureFile(f.file);
      const r = this.runLength(c.item);
      if (r.unknown.length) return { ok: false, error: `“Ends at” needs every song’s length — it can’t be read for “${r.unknown[0]}”${r.unknown.length > 1 ? ` and ${r.unknown.length - 1} more` : ''}` };
      if (r.secs > MAX_RUN) return { ok: false, error: '“Ends at”: the songs together are longer than 12 hours' };
    }
    const list = this.items().slice();
    const i = x.id ? list.findIndex(s => s.id === x.id) : -1;
    const id = i >= 0 ? list[i].id : 's' + crypto.randomBytes(4).toString('hex');
    const old = i >= 0 ? list[i] : null;
    const item = { id, ...c.item, fired: old ? (old.fired || []) : [] };
    if (old && old.skips) item.skips = old.skips;
    if (old && old.songSkips) item.songSkips = old.songSkips;
    // the same folder: its round goes on (another order or number: the next songs chosen again)
    if (isFolderItem(item) && isFolderItem(old) && old.folder === item.folder && old.rot) {
      const same = old.order === item.order && this.perRun(old) === this.perRun(item) && this.secsOf(old) === this.secsOf(item);
      item.rot = same ? old.rot : { ...old.rot, next: [] };
    }
    if (i >= 0) list[i] = item; else list.push(item);
    this.save(list);
    const n = this.nextPlay(item);
    const day = n ? (ymd(n.at) === ymd(this.now()) ? 'today' : ymd(n.at)) : '';
    const next = !n ? '' : !n.finish ? ` — next: ${day} ${clock(n.at)}`
      : isFolderItem(item) ? ` — it will end at ${n.t}; the start is worked out from the songs chosen`
        : ` — next: ${day} ${hms(n.at)}, to end at ${n.t}`;
    const toCopy = item.songs.filter(s => this.copySource(s)).length;
    if (isFolderItem(item)) {           // the folder read, the next songs chosen (and copied here if it is on a drive)
      this.rotation(id).then(() => { this.changed(); return this.syncCopies(true); }).catch(() => {});
    } else this.syncCopies(true).catch(() => {});        // network / USB songs → this computer; unused copies go
    return { ok: true, id, msg: `Saved “${item.name || 'schedule'}”` + next +
      (toCopy ? ` · copying ${toCopy === 1 ? '1 song' : toCopy + ' songs'} to this computer` : '') };
  }
  remove(id) {
    const list = this.items(); const it = list.find(s => s.id === id);
    if (!it) return { ok: false, error: 'That schedule was not found' };
    this.save(list.filter(s => s.id !== id));
    this.syncCopies().catch(() => {});            // its copies are removed when no other schedule uses them
    return { ok: true, msg: `Deleted “${it.name || 'schedule'}”` };
  }
  setEnabled(id, on) {
    const list = this.items().map(s => (s.id === id ? { ...s, enabled: !!on } : s));
    if (!list.some(s => s.id === id)) return { ok: false, error: 'That schedule was not found' };
    this.save(list); return { ok: true };
  }
  setOn(on) { this.cfg.set({ schedulerOn: !!on }); this.changed(); return { ok: true, msg: on ? 'Scheduler on' : 'Scheduler off — no schedule plays until it is on again' }; }
  runNow(id) {
    const it = this.items().find(s => s.id === id);
    if (!it) return { ok: false, error: 'That schedule was not found' };
    // played now, to try it: until the end of the time it is in now (if it has one), else as long as its first time
    // with an end lasts
    const now = this.now();
    let endAt = 0;
    for (const t of it.times || []) {
      for (const d of [0, -1]) {
        const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() + d);
        const at = onDay(day, t), end = this.endOf(it, t, day);
        if (end && at <= now && now < end) endAt = end.getTime();
      }
    }
    if (!endAt && it.ends) {
      const t = (it.times || []).find(x => it.ends[x]);
      const end = t && this.endOf(it, t, now);
      if (end) endAt = now.getTime() + (end - onDay(now, t));
    }
    this.fire(it, hm(now), endAt, false);          // (a folder's next songs: not counted)
    return { ok: true };
  }
}

module.exports = { Scheduler, ymd, hm, isInside, isRemote, refreshDrives, scanFolder, pickRotation, nextValid, advanceRotation };
