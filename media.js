// BK Audio Player — sound from video files (and YouTube), played through the bundled ffmpeg.
//
// The window asks for  apmedia://local/sound.wav?p=<file>   or   apmedia://local/sound.wav?yt=<video id>
// and gets back an ordinary WAV file. Only the sound is decoded (the picture is skipped), so it is light
// on the computer, works with every format ffmpeg knows (AVI, WMV, FLV, MPG, MKV/MP4 with AC3/DTS sound …)
// and seeking works: every byte range the player asks for is produced on the spot from that point in time.
const { protocol } = require('electron');
const path = require('path');
const fs = require('fs');
const fsp = fs.promises;
const { spawn } = require('child_process');

const AUDIO_EXT = new Set(['.mp3', '.m4a', '.m4b', '.aac', '.wav', '.flac', '.ogg', '.oga', '.opus', '.weba', '.webm']);
const VIDEO_EXT = new Set(['.mp4', '.m4v', '.mov', '.mkv', '.avi', '.wmv', '.flv', '.mpg', '.mpeg']);
// .webm can be a song or a video: it counts as a video when its header names a picture codec
const extOf = (p) => path.extname(String(p)).toLowerCase();
const isAudio = (p) => AUDIO_EXT.has(extOf(p));
const isVideoExt = (p) => VIDEO_EXT.has(extOf(p));
const isMedia = (p) => isAudio(p) || isVideoExt(p);
const MEDIA_EXTS = [...AUDIO_EXT, ...VIDEO_EXT];

// ---------- ffmpeg ----------
function ffmpegPath() {
  const exe = process.platform === 'win32' ? 'ffmpeg.exe' : 'ffmpeg';
  const cands = [
    process.resourcesPath && path.join(process.resourcesPath, 'ffmpeg', exe),   // installed app
    path.join(__dirname, 'vendor', 'ffmpeg', 'current', exe),                   // development copy
  ].filter(Boolean);
  for (const c of cands) { try { if (fs.statSync(c).isFile()) return c; } catch {} }
  return exe;                                                                   // ffmpeg on the PATH
}
const procs = new Set();
// Stop an ffmpeg for sure. On macOS / Linux a plain kill() only asks it to quit (SIGTERM), and a decoder whose
// output is paused is stuck writing to its full pipe, so it never gets to quit: close the pipe and force it.
// (Windows always ends the process at once.) Marked, so its stream doesn't count as a failed sound.
function hardKill(p) {
  if (!p) return;
  p.released = true;
  try { if (p.stdout) p.stdout.destroy(); } catch {}
  try { p.kill('SIGKILL'); } catch {}
}
// probe: a short look at a file (its length), never counted as a decoder and never stopped to make room
function run(args, { probe = false, ...opts } = {}) {
  const p = spawn(ffmpegPath(), args, { windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'], ...opts });
  p.probe = probe;
  procs.add(p);
  p.on('close', () => procs.delete(p));
  p.on('error', () => procs.delete(p));
  // never let more than a handful of decoders pile up (each seek starts a new one): the oldest one of a sound the
  // window no longer plays goes first — the sound playing now is only stopped when nothing else is left
  const decs = [...procs].filter(x => !x.probe);
  if (!probe && decs.length > 10) {
    const old = decs.find(x => !inUse.has(decoders.get(x))) || decs[0];
    hardKill(old); procs.delete(old); decoders.delete(old);
  }
  return p;
}
// at most 3 files are measured at once; the others wait their turn
const PROBES_AT_ONCE = 3;
let probesRunning = 0;
const probeWaiting = [];
async function probeSlot(fn) {
  if (probesRunning >= PROBES_AT_ONCE) await new Promise(r => probeWaiting.push(r));
  probesRunning++;
  try { return await fn(); } finally { probesRunning--; const next = probeWaiting.shift(); if (next) next(); }
}
function killAll() { for (const p of procs) hardKill(p); procs.clear(); }

// ---------- decoders that are no longer needed ----------
// A cancelled request does not always reach the stream below, so a decoder could stay paused (alive) after
// the player moved on. The window says which sounds it still uses; every other decoder is stopped.
const decoders = new Map();   // ffmpeg process → key ('p:<file>' or 'yt:<id>')
const keyOfUrl = (u) => {
  try {
    const url = new URL(u);
    if (url.protocol !== 'apmedia:') return '';
    const yt = url.searchParams.get('yt'); if (yt) return 'yt:' + yt;
    const p = url.searchParams.get('p'); return p ? 'p:' + p : '';
  } catch { return ''; }
};
let inUse = new Set();          // the sounds the window uses now (keys), from releaseUnused
const KEEP_PER_SOUND = 2;      // each seek starts a decoder: the newest ones of a sound in use are kept
function trackDecoder(p, key) {
  decoders.set(p, key);
  const forget = () => decoders.delete(p);
  p.on('close', forget); p.on('error', forget);
  const same = [...decoders].filter(([, k]) => k === key).map(([proc]) => proc);
  for (const old of same.slice(0, Math.max(0, same.length - KEEP_PER_SOUND))) { hardKill(old); decoders.delete(old); }
}
function releaseUnused(urlsInUse) {
  const keep = new Set((Array.isArray(urlsInUse) ? urlsInUse : []).map(keyOfUrl).filter(Boolean));
  inUse = keep;
  let n = 0;
  for (const [p, key] of decoders) if (!keep.has(key)) { hardKill(p); decoders.delete(p); n++; }
  return n;
}
const decoderCount = () => decoders.size;

// ---------- .webm: song or video? ----------
const webmCache = new Map();
async function webmHasVideo(p) {
  if (webmCache.has(p)) return webmCache.get(p);
  let v = false;
  try {
    const fh = await fsp.open(p, 'r');
    try {
      const buf = Buffer.alloc(16384);
      const { bytesRead } = await fh.read(buf, 0, buf.length, 0);
      v = /V_VP8|V_VP9|V_AV1|V_MPEG|V_THEORA/.test(buf.subarray(0, bytesRead).toString('latin1'));
    } finally { await fh.close(); }
  } catch {}
  webmCache.set(p, v);
  return v;
}
// marks video files in a list of tracks (t.video = true)
async function markVideos(tracks) {
  const webms = [];
  for (const t of tracks) {
    if (isVideoExt(t.path)) t.video = true;
    else if (extOf(t.path) === '.webm') webms.push(t);
  }
  for (let i = 0; i < webms.length; i += 8) {
    await Promise.all(webms.slice(i, i + 8).map(async t => { if (await webmHasVideo(t.path)) t.video = true; }));
  }
  return tracks;
}

// ---------- length and contents of a file ----------
const infoCache = new Map();
function parseInfo(text) {
  const m = /Duration:\s*(\d+):(\d+):(\d+(?:\.\d+)?)/.exec(text);
  return {
    duration: m ? (+m[1]) * 3600 + (+m[2]) * 60 + parseFloat(m[3]) : 0,
    audio: /Stream #\d+:\d+[^\n]*: Audio:/.test(text),
    video: /Stream #\d+:\d+[^\n]*: Video:(?![^\n]*attached pic)/.test(text),
  };
}
// what ffmpeg wrote, and whether it ended by itself (complete: not stopped, not failed)
function readStderr(p, limit, ms) {
  return new Promise((resolve) => {
    let err = '', settled = false;
    const t = setTimeout(() => hardKill(p), ms);
    p.stderr.on('data', d => { if (err.length < limit) err += d; });
    p.stdout.resume();
    const done = (code) => {
      if (settled) return; settled = true;
      clearTimeout(t);
      resolve({ text: err, complete: !p.released && code === 0 });
    };
    p.on('close', (code) => done(code)); p.on('error', () => done(-1));
  });
}
async function mediaInfo(file) {
  let st;
  try { st = await fsp.stat(file); } catch { return null; }
  const key = file + '|' + st.size + '|' + st.mtimeMs;
  if (infoCache.has(key)) return infoCache.get(key);
  const job = (async () => {
    // (ffmpeg -i with no output always ends with an error code: what it printed is what counts)
    const info = parseInfo((await probeSlot(() => readStderr(run(['-hide_banner', '-nostdin', '-i', file], { probe: true }), 400000, 20000))).text);
    if (info.audio && !(info.duration > 0)) {
      // no length in the file's header (some old MPG/FLV files): decode the sound once to measure it — only a
      // run that reached the end counts (one stopped half way would give a length that is too short)
      const r = await probeSlot(() => readStderr(run(['-hide_banner', '-nostdin', '-i', file, '-map', '0:a:0', '-vn', '-f', 'null', '-'], { probe: true }), 2000000, 180000));
      const all = r.complete && [...r.text.matchAll(/time=(\d+):(\d+):(\d+(?:\.\d+)?)/g)].pop();
      if (all) info.duration = (+all[1]) * 3600 + (+all[2]) * 60 + parseFloat(all[3]);
      else info.unmeasured = true;
    }
    return info;
  })();
  infoCache.set(key, job);
  const r = await job;
  if (!r.audio || r.unmeasured) infoCache.delete(key);    // asked again next time (not kept as a wrong length)
  return r;
}

// ---------- the WAV stream ----------
const RATE = 44100, FRAME = 4;   // 16-bit stereo
// a live stream has no length: its WAV says "as long as a WAV can be" (about 6¾ hours); the window shows LIVE
const LIVE_SECONDS = Math.floor((0xFFFFFFFF - 44) / (RATE * FRAME)) - 1;
function wavHeader(dataLen) {
  const b = Buffer.alloc(44);
  b.write('RIFF', 0); b.writeUInt32LE(Math.min(0xFFFFFFFF, 36 + dataLen), 4); b.write('WAVE', 8);
  b.write('fmt ', 12); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(2, 22);
  b.writeUInt32LE(RATE, 24); b.writeUInt32LE(RATE * FRAME, 28); b.writeUInt16LE(FRAME, 32); b.writeUInt16LE(16, 34);
  b.write('data', 36); b.writeUInt32LE(Math.min(0xFFFFFFFF - 36, dataLen), 40);
  return b;
}
// bytes [start, end] of a WAV whose sound comes from `input` (a file, or a web address with headers)
// A YouTube address can answer "403 Forbidden" for the first seconds after yt-dlp handed it out:
// the same address is then tried again a few times (2 s, 3 s, 4 s later) before giving up.
const RETRY_403 = [2000, 3000, 4000];
function wavStream(input, dataLen, start, end, onFail) {
  const want = end - start + 1;
  let proc = null, sent = 0, closed = false, padding = false, retryTimer = null, tries = 0;
  const stop = () => { clearTimeout(retryTimer); if (proc) { hardKill(proc); proc = null; } };
  const pad = (c) => {
    while (sent < want && c.desiredSize > 0) {
      const size = Math.min(1 << 16, want - sent, c.desiredSize);
      c.enqueue(new Uint8Array(size));
      sent += size;
    }
    if (sent === want) {
      closed = true;
      c.close();
    }
  };
  return new ReadableStream({
    start(c) {
      const push = (u8) => { c.enqueue(u8); sent += u8.length; };
      if (start < 44) push(new Uint8Array(wavHeader(dataLen).subarray(start, Math.min(44, end + 1))));
      if (sent >= want) { closed = true; c.close(); return; }
      const pcmStart = Math.max(0, start - 44);
      const frame = Math.floor(pcmStart / FRAME);
      const args = ['-hide_banner', '-loglevel', 'error', '-nostdin'];
      if (input.headers) args.push(...input.headers);
      if (frame > 0 && !input.live) args.push('-ss', (frame / RATE).toFixed(6));   // (a live feed always plays from now)
      args.push('-i', input.src, '-map', '0:a:0', '-vn', '-sn', '-dn', '-ac', '2', '-ar', String(RATE),
        '-f', 's16le', '-acodec', 'pcm_s16le', 'pipe:1');
      const begin = () => {
        let skip = pcmStart - frame * FRAME, gotData = false;
        proc = run(args);
        const p = proc;
        if (input.key) trackDecoder(p, input.key);
        let errText = '';
        p.stderr.on('data', d => { if (errText.length < 4000) errText += d; });
        p.stdout.on('data', (buf) => {
          if (closed || p !== proc) return;
          gotData = true;
          if (skip) { const k = Math.min(skip, buf.length); buf = buf.subarray(k); skip -= k; if (!buf.length) return; }
          const n = Math.min(buf.length, want - sent);
          try { c.enqueue(new Uint8Array(buf.subarray(0, n))); } catch { closed = true; stop(); return; }
          sent += n;
          if (sent >= want) { closed = true; try { c.close(); } catch {} stop(); return; }
          if (c.desiredSize !== null && c.desiredSize <= 0) p.stdout.pause();
        });
        const finish = (code) => {
          if (closed || padding || p !== proc) return;
          proc = null;
          if (p.released) { closed = true; try { c.error(new Error('stopped')); } catch {} return; }   // stopped on purpose (no longer used)
          if (code !== 0) {
            // web address refused before any sound came: wait a moment and ask the same address again
            if (!gotData && /^https?:/i.test(input.src) && /\b403\b|forbidden/i.test(errText) && tries < RETRY_403.length) {
              retryTimer = setTimeout(() => { if (!closed) begin(); }, RETRY_403[tries++]);
              return;
            }
            closed = true;
            onFail?.(errText);
            c.error(new Error(errText.trim() || 'ffmpeg failed'));
            return;
          }
          // a live feed that ended (its address expired, the broadcast stopped): say so, don't fill hours with
          // silence — the window reconnects
          if (input.live) { closed = true; onFail?.('the live feed ended'); try { c.error(new Error('the live feed ended')); } catch {} return; }
          // Pad a clean early EOF on demand to honor the advertised WAV length.
          padding = true;
          pad(c);
        };
        p.on('close', finish);
        p.on('error', () => finish(1));
      };
      begin();
    },
    pull(c) {
      if (padding) pad(c);
      else if (proc) proc.stdout.resume();
    },
    cancel() { closed = true; stop(); },
  }, { highWaterMark: 1 << 20, size: (u8) => u8.byteLength });
}

// ---------- apmedia:// ----------
function registerScheme() {
  protocol.registerSchemesAsPrivileged([{
    scheme: 'apmedia',
    privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true, stream: true },
  }]);
}
// youtube: optional { stream(id) → {src, headers, duration}, invalidate(id) }
function handleProtocol(youtube) {
  protocol.handle('apmedia', async (req) => {
    const cors = { 'Access-Control-Allow-Origin': '*' };
    const fail = (status, msg) => new Response(msg || null, { status, headers: { ...cors, 'Content-Type': 'text/plain' } });
    try {
      const u = new URL(req.url);
      let input, duration;
      if (u.searchParams.get('yt')) {
        const id = u.searchParams.get('yt');
        if (!youtube || !/^[\w-]{11}$/.test(id)) return fail(400);
        const s = await youtube.stream(id);
        input = { src: s.src, headers: s.headers, key: 'yt:' + id, live: !!s.live };
        duration = s.live ? LIVE_SECONDS : s.duration + 1;   // YouTube gives whole seconds: never cut the last word
        input.onFail = (errText) => (youtube.streamFailed ? youtube.streamFailed(id, errText) : youtube.invalidate(id));
      } else {
        const file = u.searchParams.get('p') || '';
        if (!path.isAbsolute(file) || !isMedia(file)) return fail(403);
        const info = await mediaInfo(file);
        if (!info) return fail(404, 'File not found');
        if (!info.audio) return fail(415, 'This file has no sound');
        if (!(info.duration > 0)) return fail(415, 'Could not read the length of this file');
        input = { src: file, key: 'p:' + file };
        duration = info.duration;
      }
      const dataLen = Math.ceil(duration * RATE) * FRAME, total = 44 + dataLen;
      let start = 0, end = total - 1, partial = false;
      const m = /bytes=(\d*)-(\d*)/.exec(req.headers.get('range') || '');
      if (m && (m[1] || m[2])) {
        partial = true;
        if (m[1]) { start = +m[1]; if (m[2]) end = Math.min(+m[2], total - 1); }
        else { start = Math.max(0, total - +m[2]); }
      }
      if (start >= total) return new Response(null, { status: 416, headers: { ...cors, 'Content-Range': `bytes */${total}` } });
      const headers = {
        ...cors, 'Content-Type': 'audio/wav', 'Accept-Ranges': 'bytes', 'Cache-Control': 'no-store',
        'Content-Length': String(end - start + 1),
      };
      if (partial) headers['Content-Range'] = `bytes ${start}-${end}/${total}`;
      const body = req.method === 'HEAD' ? null : wavStream(input, dataLen, start, end, input.onFail);
      return new Response(body, { status: partial ? 206 : 200, headers });
    } catch (e) {
      return fail(502, String(e && e.message || e));
    }
  });
}

module.exports = {
  AUDIO_EXT, VIDEO_EXT, MEDIA_EXTS, isAudio, isVideoExt, isMedia, extOf, webmHasVideo, markVideos,
  ffmpegPath, mediaInfo, registerScheme, handleProtocol, killAll, run, releaseUnused, decoderCount,
};
