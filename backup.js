// BK Audio Player — every setting in one backup file (Settings › Backup), and putting it back in one go
// after Windows / macOS is reinstalled or on a new computer.
//
// The file (.bkbackup) is a plain ZIP — stored, not compressed (the songs in it are compressed already):
//   backup.json        what it is: the app version, the computer, when, and where things were on that computer
//   config.json        every setting: library folders, queue, favourites, Recently / Most played, schedules,
//                      remote key, sound cards, YouTube and every other option
//   playlists/app/     playlists kept inside the app (.json)
//   playlists/folder/  playlists in the chosen playlists folder (.m3u8 / .m3u)
//   scheduled/         the Scheduler's copies of NAS / USB songs (Music › BK Audio Player Scheduled)
// The songs of the library themselves are not in it: they stay on their drives / NAS.
//
// On the same kind of computer (Windows → Windows, Mac → Mac) the places inside the user's own folder follow
// the new user name: C:\Users\Old\Music\… → C:\Users\New\Music\… (also the Scheduler's folder and the Music
// folder when they moved). Folders elsewhere (D:\, a NAS) keep their names.
'use strict';
const fs = require('fs');
const fsp = fs.promises;
const path = require('path');
const zlib = require('zlib');
const { fileURLToPath, pathToFileURL } = require('url');

const FORMAT = 1;
const MAX_ZIP = 0xFFFFFFF0;             // no ZIP64: a backup up to 4 GB (the Scheduled songs are left out beyond that)
const MAX_SCHEDULED = 3.5 * 1024 ** 3;
// settings that belong to this computer's screen, not to the backup
const KEEP_HERE = ['bounds', 'settingsBounds', 'miniBounds', 'ytBounds', 'ytChecked', 'lastBackup'];

// ---------------------------------------------------------------- ZIP
const CRC_TABLE = (() => {
  const t = new Int32Array(256);
  for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c; }
  return t;
})();
const crc32 = typeof zlib.crc32 === 'function' ? (b) => zlib.crc32(b) >>> 0
  : (b) => { let c = -1; for (let i = 0; i < b.length; i++) c = CRC_TABLE[(c ^ b[i]) & 0xFF] ^ (c >>> 8); return (c ^ -1) >>> 0; };
function dosTime(d) {
  const y = Math.max(1980, d.getFullYear());
  return { time: (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1), date: ((y - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate() };
}
// entries: [{ name, data: Buffer, mtime? }] — written to file.part, then renamed (a half-written backup never
// takes the place of a good one)
async function writeZip(file, entries) {
  const tmp = file + '.part';
  const fh = await fsp.open(tmp, 'w');
  let off = 0; const central = [];
  try {
    for (const e of entries) {
      const name = Buffer.from(e.name, 'utf8'), data = e.data, crc = crc32(data), { time, date } = dosTime(e.mtime || new Date());
      if (off + 30 + name.length + data.length > MAX_ZIP) throw new Error('the backup would be bigger than 4 GB');
      const h = Buffer.alloc(30);
      h.writeUInt32LE(0x04034b50, 0); h.writeUInt16LE(20, 4); h.writeUInt16LE(0x0800, 6); h.writeUInt16LE(0, 8);   // UTF-8 names, stored
      h.writeUInt16LE(time, 10); h.writeUInt16LE(date, 12); h.writeUInt32LE(crc, 14);
      h.writeUInt32LE(data.length, 18); h.writeUInt32LE(data.length, 22); h.writeUInt16LE(name.length, 26); h.writeUInt16LE(0, 28);
      await fh.write(h); await fh.write(name); if (data.length) await fh.write(data);
      central.push({ name, crc, size: data.length, time, date, off });
      off += 30 + name.length + data.length;
    }
    const cdStart = off;
    for (const c of central) {
      const h = Buffer.alloc(46);
      h.writeUInt32LE(0x02014b50, 0); h.writeUInt16LE(20, 4); h.writeUInt16LE(20, 6); h.writeUInt16LE(0x0800, 8); h.writeUInt16LE(0, 10);
      h.writeUInt16LE(c.time, 12); h.writeUInt16LE(c.date, 14); h.writeUInt32LE(c.crc, 16); h.writeUInt32LE(c.size, 20); h.writeUInt32LE(c.size, 24);
      h.writeUInt16LE(c.name.length, 28); h.writeUInt32LE(c.off, 42);
      await fh.write(h); await fh.write(c.name);
      off += 46 + c.name.length;
    }
    const end = Buffer.alloc(22);
    end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(central.length, 8); end.writeUInt16LE(central.length, 10);
    end.writeUInt32LE(off - cdStart, 12); end.writeUInt32LE(cdStart, 16);
    await fh.write(end);
    await fh.sync().catch(() => {});
  } catch (e) { await fh.close().catch(() => {}); await fsp.unlink(tmp).catch(() => {}); throw e; }
  await fh.close();
  await fsp.rm(file, { force: true }).catch(() => {});
  await fsp.rename(tmp, file);
  return off + 22;
}
async function readFully(fh, len, pos) {
  const buf = Buffer.alloc(len); let got = 0;
  while (got < len) { const { bytesRead } = await fh.read(buf, got, len - got, pos + got); if (!bytesRead) throw new Error('the file ends too early'); got += bytesRead; }
  return buf;
}
// a ZIP's table of contents; get(name) reads one entry (stored or deflated) and checks it
async function readZip(file) {
  const fh = await fsp.open(file, 'r');
  try {
    const size = (await fh.stat()).size;
    const tailLen = Math.min(size, 65557);
    if (tailLen < 22) throw new Error('this is not a BK Audio Player backup file');
    const tail = await readFully(fh, tailLen, size - tailLen);
    let i = tail.length - 22;
    while (i >= 0 && tail.readUInt32LE(i) !== 0x06054b50) i--;
    if (i < 0) throw new Error('this is not a BK Audio Player backup file');
    const count = tail.readUInt16LE(i + 10), cdSize = tail.readUInt32LE(i + 12), cdOff = tail.readUInt32LE(i + 16);
    const cd = await readFully(fh, cdSize, cdOff);
    const entries = new Map(); let p = 0;
    for (let k = 0; k < count; k++) {
      if (cd.readUInt32LE(p) !== 0x02014b50) throw new Error('the backup file is damaged');
      const flags = cd.readUInt16LE(p + 8), method = cd.readUInt16LE(p + 10), crc = cd.readUInt32LE(p + 16), csize = cd.readUInt32LE(p + 20);
      const nl = cd.readUInt16LE(p + 28), xl = cd.readUInt16LE(p + 30), cl = cd.readUInt16LE(p + 32), loff = cd.readUInt32LE(p + 42);
      const name = cd.toString(flags & 0x800 ? 'utf8' : 'latin1', p + 46, p + 46 + nl).replace(/\\/g, '/');
      entries.set(name, { method, crc, csize, loff });
      p += 46 + nl + xl + cl;
    }
    const get = async (name) => {
      const e = entries.get(name); if (!e) return null;
      const lh = await readFully(fh, 30, e.loff);
      if (lh.readUInt32LE(0) !== 0x04034b50) throw new Error('the backup file is damaged');
      const raw = await readFully(fh, e.csize, e.loff + 30 + lh.readUInt16LE(26) + lh.readUInt16LE(28));
      const data = e.method === 0 ? raw : e.method === 8 ? zlib.inflateRawSync(raw) : null;
      if (!data) throw new Error(`“${name}” in the backup is packed in a way this app can't read`);
      if (crc32(data) !== e.crc) throw new Error(`“${name}” in the backup is damaged`);
      return data;
    };
    return { names: [...entries.keys()], get, close: () => fh.close() };
  } catch (e) { await fh.close().catch(() => {}); throw e; }
}

// ---------------------------------------------------------------- places on the old and the new computer
const trimSep = (s) => String(s || '').replace(/[\\/]+$/, '');
// a function that moves a path (or a file:// address) from the old computer's place to the new one's
function makeRemap(pairs, win) {
  const norm = win ? (s) => s.toLowerCase().replace(/\//g, '\\') : (s) => s;
  const list = pairs.map(([a, b]) => [trimSep(a), trimSep(b)]).filter(([a, b]) => a && b && norm(a) !== norm(b))
    .sort((x, y) => y[0].length - x[0].length);
  const one = (s) => {
    for (const [a, b] of list) {
      if (s.length >= a.length && norm(s.slice(0, a.length)) === norm(a) && (s.length === a.length || /[\\/]/.test(s[a.length]))) return b + s.slice(a.length);
    }
    return s;
  };
  return (s) => {
    if (typeof s !== 'string' || !list.length || !s) return s;
    if (/^file:\/\//i.test(s)) {
      try { const p = fileURLToPath(s), q = one(p); return q === p ? s : pathToFileURL(q).href; } catch { return s; }
    }
    return one(s);
  };
}
function deepMap(v, f) {
  if (typeof v === 'string') return f(v);
  if (Array.isArray(v)) return v.map(x => deepMap(x, f));
  if (v && typeof v === 'object') { const o = {}; for (const [k, x] of Object.entries(v)) o[f(k)] = deepMap(x, f); return o; }
  return v;
}
const isInside = (child, parent) => { const r = path.relative(parent, child); return !!r && !r.startsWith('..') && !path.isAbsolute(r); };
async function listFiles(dir, deep) {
  const out = [];
  for (const d of await fsp.readdir(dir, { withFileTypes: true }).catch(() => [])) {
    const full = path.join(dir, d.name);
    if (d.isFile()) out.push(full);
    else if (deep && d.isDirectory()) out.push(...await listFiles(full, true));
  }
  return out;
}

// ---------------------------------------------------------------- save
// ctx: { userDir, playlistDir, playlistFolder (the chosen one, when it can be reached), schedFolder, music, home,
//        version, platform, computer, openAtLogin }
async function save(file, config, ctx) {
  const entries = [];
  const counts = { folders: (config.folders || []).length, favs: (config.favs || []).length, schedules: (config.schedules || []).length,
    queue: (config.queue || []).length, playlists: 0, scheduled: 0, scheduledLeftOut: 0 };
  for (const f of (await listFiles(ctx.playlistDir, false)).filter(f => /\.json$/i.test(f))) {
    entries.push({ name: 'playlists/app/' + path.basename(f), data: await fsp.readFile(f), mtime: (await fsp.stat(f)).mtime }); counts.playlists++;
  }
  if (ctx.playlistFolder) {
    for (const f of (await listFiles(ctx.playlistFolder, false)).filter(f => /\.m3u8?$/i.test(f))) {
      entries.push({ name: 'playlists/folder/' + path.basename(f), data: await fsp.readFile(f), mtime: (await fsp.stat(f)).mtime }); counts.playlists++;
    }
  }
  let schedBytes = 0;
  for (const f of await listFiles(ctx.schedFolder, true)) {
    const st = await fsp.stat(f).catch(() => null); if (!st) continue;
    if (schedBytes + st.size > MAX_SCHEDULED) { counts.scheduledLeftOut++; continue; }
    schedBytes += st.size;
    entries.push({ name: 'scheduled/' + path.relative(ctx.schedFolder, f).split(path.sep).join('/'), data: await fsp.readFile(f), mtime: st.mtime });
    counts.scheduled++;
  }
  const meta = {
    app: 'BK Audio Player', kind: 'settings backup', format: FORMAT, version: ctx.version, platform: ctx.platform,
    computer: ctx.computer || '', made: new Date().toISOString(), counts,
    places: { home: ctx.home, music: ctx.music, userData: ctx.userDir, scheduled: ctx.schedFolder, playlistFolder: ctx.playlistFolder || null },
    openAtLogin: typeof ctx.openAtLogin === 'boolean' ? ctx.openAtLogin : null,
  };
  const cfg = { ...config }; delete cfg.lastBackup; delete cfg.justRestored;
  entries.unshift({ name: 'config.json', data: Buffer.from(JSON.stringify(cfg, null, 1), 'utf8') });
  entries.unshift({ name: 'backup.json', data: Buffer.from(JSON.stringify(meta, null, 1), 'utf8') });
  const size = await writeZip(file, entries);
  // read it back: a backup that can't be opened is worse than none
  const z = await readZip(file);
  try { const back = JSON.parse((await z.get('config.json')).toString('utf8')); if (!back || typeof back !== 'object') throw new Error('x'); }
  catch { throw new Error('the saved file could not be read back — try another place (a pendrive, another drive)'); }
  finally { await z.close(); }
  return { file, size, counts };
}

// ---------------------------------------------------------------- open / describe
async function inspect(file) {
  const z = await readZip(file);
  try {
    const metaBuf = await z.get('backup.json'), cfgBuf = await z.get('config.json');
    let meta = null, cfg = null;
    try { meta = JSON.parse(metaBuf.toString('utf8')); cfg = JSON.parse(cfgBuf.toString('utf8')); } catch {}
    if (!meta || meta.app !== 'BK Audio Player' || !cfg || typeof cfg !== 'object') throw new Error('this is not a BK Audio Player backup file');
    if (meta.format > FORMAT) throw new Error('this backup was made by a newer BK Audio Player — update the app first');
    return { meta, config: cfg };
  } finally { await z.close(); }
}
const two = (n) => String(n).padStart(2, '0');
const when = (iso) => { const d = new Date(iso); return isNaN(d) ? '' : `${two(d.getDate())}-${two(d.getMonth() + 1)}-${d.getFullYear()} ${two(d.getHours())}:${two(d.getMinutes())}`; };
const osName = (p) => (p === 'darwin' ? 'Mac' : p === 'win32' ? 'Windows' : p || '');
const many = (n, one, more) => `${n} ${n === 1 ? one : more || one + 's'}`;
// the text of the "Restore this backup?" question
function describe(info, platform) {
  const m = info.meta, c = m.counts || {};
  const lines = [
    `Made on ${when(m.made)}${m.computer ? ` on “${m.computer}”` : ''} (BK Audio Player ${m.version || '?'}, ${osName(m.platform)}).`,
    `It holds: ${many(c.folders || 0, 'library folder')} · ${many(c.favs || 0, 'favourite')} · ${many(c.schedules || 0, 'schedule')}` +
      `${c.scheduled ? ` (${many(c.scheduled, 'copied song')})` : ''} · ${many(c.playlists || 0, 'playlist')} — and the queue, Recently / Most played, the remote key and every option.`,
    '',
    'The settings, library list, queue, favourites, schedules and playlists on this computer are replaced by these, then BK Audio Player starts again. (A copy of the current settings is kept as config.before-restore.json.)',
  ];
  if (m.platform && m.platform !== platform) lines.push('', `This backup was made on ${osName(m.platform) === 'Mac' ? 'a Mac' : 'Windows'}: folders have other names here, so library folders may have to be added again.`);
  return lines.join('\n');
}

// ---------------------------------------------------------------- restore
// Writes the playlists and the Scheduled songs back, and returns the settings to use (main.js saves them and
// restarts the app). current = this computer's settings now (window places etc. stay).
async function restore(file, current, ctx) {
  const { meta } = await inspect(file);
  const z = await readZip(file);
  const notes = [];
  try {
    let cfg = JSON.parse((await z.get('config.json')).toString('utf8'));
    const old = meta.places || {};
    const same = meta.platform === ctx.platform;
    const remap = makeRemap(same ? [[old.scheduled, ctx.schedFolder], [old.music, ctx.music], [old.userData, ctx.userDir], [old.home, ctx.home]] : [], ctx.platform === 'win32');
    cfg = deepMap(cfg, remap);
    // this computer's own: window places, the chosen network for phone links, the YouTube tool's last check
    for (const k of KEEP_HERE) { if (current[k] === undefined) delete cfg[k]; else cfg[k] = current[k]; }
    if (cfg.remote && typeof cfg.remote === 'object') { cfg.remote = { ...cfg.remote }; if (current.remote && current.remote.net) cfg.remote.net = current.remote.net; else delete cfg.remote.net; }
    cfg.wasPlaying = false; cfg.resumeAfterUpdate = false;
    // playlists kept inside the app
    const appLists = z.names.filter(n => /^playlists\/app\/[^/]+\.json$/i.test(n));
    if (appLists.length) await fsp.mkdir(ctx.playlistDir, { recursive: true });
    for (const n of appLists) {
      const target = path.join(ctx.playlistDir, path.basename(n));
      const buf = await z.get(n);
      let out = buf;
      try { out = Buffer.from(JSON.stringify(deepMap(JSON.parse(buf.toString('utf8')), remap)), 'utf8'); } catch {}
      await fsp.writeFile(target, out);
    }
    // playlists in the chosen playlists folder: put back there (a file already there is left alone); when that
    // folder can't be reached, into Music › BK Audio Player Playlists
    const folderLists = z.names.filter(n => /^playlists\/folder\/[^/]+\.m3u8?$/i.test(n));
    if (folderLists.length) {
      let folder = cfg.playlistFolder || '';
      let ok = false;
      if (folder) { try { await fsp.mkdir(folder, { recursive: true }); await fsp.access(folder, fs.constants.W_OK); ok = true; } catch {} }
      if (!ok) {
        const fallback = path.join(ctx.music, 'BK Audio Player Playlists');
        await fsp.mkdir(fallback, { recursive: true });
        if (folder) notes.push(`the playlists folder “${folder}” can't be reached: the playlists are in ${fallback}`);
        folder = fallback; cfg.playlistFolder = fallback;
      }
      for (const n of folderLists) {
        const target = path.join(folder, path.basename(n));
        if (fs.existsSync(target)) continue;
        const text = (await z.get(n)).toString('utf8').split(/(\r?\n)/).map(l => (l.trim() && !l.startsWith('#') && !/^\r?\n$/.test(l) ? remap(l) : l)).join('');
        await fsp.writeFile(target, text, 'utf8');
      }
    }
    // the Scheduler's copied songs
    const sched = z.names.filter(n => n.startsWith('scheduled/') && !n.endsWith('/'));
    for (const n of sched) {
      const rel = n.slice('scheduled/'.length).split('/').filter(Boolean);
      const target = path.join(ctx.schedFolder, ...rel);
      if (!rel.length || rel.some(p => p === '..') || !isInside(target, ctx.schedFolder)) continue;   // never outside its folder
      await fsp.mkdir(path.dirname(target), { recursive: true });
      await fsp.writeFile(target, await z.get(n));
    }
    if (!same && meta.platform) notes.push(`made on ${osName(meta.platform)}: library folders may have to be added again`);
    cfg.justRestored = { made: meta.made, computer: meta.computer || '', version: meta.version || '', at: Date.now(), notes };
    return { config: cfg, openAtLogin: typeof meta.openAtLogin === 'boolean' ? meta.openAtLogin : null, notes };
  } finally { await z.close(); }
}

module.exports = { save, inspect, describe, restore, makeRemap, deepMap, writeZip, readZip, when };
