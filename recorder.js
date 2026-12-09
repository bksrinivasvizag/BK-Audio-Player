// BK Audio Player — the Recorder: sound from a microphone, a line input or a mixer (or what the player itself plays)
// written to a file. It has nothing to do with playing: the window sends the sound as it comes (plain samples,
// 16-bit), and the bundled ffmpeg — one of its own, never counted with the player's decoders — writes the file in
// the format asked for, as the recording goes on (so a long recording never sits in memory).
const { spawn } = require('child_process');
const fs = require('fs'), fsp = fs.promises, path = require('path');

const FORMATS = {
  mp3: { ext: 'mp3', name: 'MP3', lossy: true, args: (o) => ['-c:a', 'libmp3lame', '-b:a', `${o.kbps}k`] },
  wav: { ext: 'wav', name: 'WAV', args: () => ['-c:a', 'pcm_s16le', '-rf64', 'auto'] },      // (rf64: a file over 4 GB — more than six hours — stays right)
  flac: { ext: 'flac', name: 'FLAC', args: () => ['-c:a', 'flac', '-compression_level', '5'] },
};
const KBPS = [64, 96, 128, 192, 256, 320];
const pad = (n) => String(n).padStart(2, '0');
// "Recording 2026-12-09 19-50-12" — or the name given, without what a file name can't hold
function baseName(name, at = new Date()) {
  const clean = String(name || '').replace(/[\\/:*?"<>|\x00-\x1f]+/g, ' ').replace(/\s+/g, ' ').replace(/[. ]+$/, '').trim().slice(0, 120);
  return clean || `Recording ${at.getFullYear()}-${pad(at.getMonth() + 1)}-${pad(at.getDate())} ${pad(at.getHours())}-${pad(at.getMinutes())}-${pad(at.getSeconds())}`;
}
// a file name that isn't taken: "Name.mp3", "Name (2).mp3" …
async function freeFile(dir, base, ext) {
  for (let n = 1; n < 1000; n++) {
    const f = path.join(dir, `${base}${n > 1 ? ` (${n})` : ''}.${ext}`);
    try { await fsp.access(f); } catch { return f; }
  }
  return path.join(dir, `${base} ${Date.now()}.${ext}`);
}
function ffArgs(o, file) {
  const f = FORMATS[o.format] || FORMATS.mp3;
  return ['-hide_banner', '-loglevel', 'error', '-nostdin', '-f', 's16le', '-ar', String(o.rate), '-ac', '2', '-i', 'pipe:0',
    ...(o.mono ? ['-ac', '1'] : []), ...f.args(o),
    '-flush_packets', '1',          // every piece goes to the disk at once: a power cut or a crash loses seconds, not the recording
    '-y', file];
}

class Recorder {
  // ffmpeg: () => the program's path; onEnd({ file, error }): it stopped by itself (the disk is full, the folder went away)
  constructor({ ffmpeg, onEnd }) { this.ffmpeg = ffmpeg; this.onEnd = onEnd || (() => {}); this.job = null; }
  active() { return !!this.job; }
  state() { const j = this.job; return j ? { on: true, file: j.file, bytes: j.bytes, secs: j.bytes / (j.rate * 4), format: j.format } : { on: false }; }
  // o: { dir, name, format: 'mp3' | 'wav' | 'flac', kbps, mono, rate }
  async start(o) {
    if (this.job) return { error: 'A recording is already running' };
    const format = FORMATS[o.format] ? o.format : 'mp3';
    const opts = { format, kbps: KBPS.includes(+o.kbps) ? +o.kbps : 192, mono: !!o.mono, rate: Math.max(8000, Math.min(192000, Math.round(+o.rate) || 48000)) };
    const dir = String(o.dir || '');
    try { await Promise.race([fsp.mkdir(dir, { recursive: true }), new Promise((_r, no) => setTimeout(() => no(new Error('the folder does not answer')), 10000))]); }
    catch (err) { return { error: `Can’t use the folder “${dir}” (${(err && err.message) || err})` }; }
    const file = await freeFile(dir, baseName(o.name), FORMATS[format].ext);
    let p;
    try { p = spawn(this.ffmpeg(), ffArgs(opts, file), { windowsHide: true, stdio: ['pipe', 'ignore', 'pipe'] }); }
    catch (err) { return { error: `The recorder could not start (${(err && err.message) || err})` }; }
    const job = { p, file, format, rate: opts.rate, bytes: 0, err: '', done: null, ended: false, stopping: false, at: Date.now() };
    job.done = new Promise((res) => {
      const end = (code) => { if (job.ended) return; job.ended = true; res(code); if (this.job === job) { this.job = null; if (!job.stopping) this.onEnd({ file, error: job.err.trim().split(/\r?\n/).pop() || `the recorder stopped (${code})` }); } };
      p.on('close', end); p.on('error', (e) => { job.err += String((e && e.message) || e); end(-1); });
    });
    p.stderr.on('data', (d) => { if (job.err.length < 4000) job.err += d; });
    p.stdin.on('error', () => {});                       // (ffmpeg gone: its 'close' says so)
    this.job = job;
    return { ok: true, file, format, kbps: opts.kbps, mono: opts.mono, rate: opts.rate };
  }
  // sound: 16-bit samples, left and right in turn
  write(buf) {
    const j = this.job;
    if (!j || j.stopping || !buf) return;
    const b = Buffer.isBuffer(buf) ? buf : Buffer.from(buf.buffer || buf, buf.byteOffset || 0, buf.byteLength);
    j.bytes += b.length;
    try { j.p.stdin.write(b); } catch {}
  }
  // the file is finished and closed
  async stop() {
    const j = this.job;
    if (!j) return { error: 'Nothing is being recorded' };
    j.stopping = true;
    try { j.p.stdin.end(); } catch {}
    await Promise.race([j.done, new Promise(r => setTimeout(r, 20000))]);
    if (!j.ended) { try { j.p.kill(); } catch {} }
    if (this.job === j) this.job = null;
    let size = 0; try { size = (await fsp.stat(j.file)).size; } catch {}
    const secs = j.bytes / (j.rate * 4);
    if (!size) return { error: j.err.trim().split(/\r?\n/).pop() || 'Nothing was written', file: j.file };
    return { ok: true, file: j.file, size, secs, format: j.format };
  }
  // the app is closing: the file is closed (ffmpeg finishes it by itself)
  end() { const j = this.job; if (j) { j.stopping = true; try { j.p.stdin.end(); } catch {} this.job = null; } }
}

module.exports = { Recorder, FORMATS, KBPS, baseName, freeFile, ffArgs };
