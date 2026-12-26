// BK Audio Player — the Recorder: sound from a microphone, a line input or a mixer (or what the player itself plays)
// written to a file. It has nothing to do with playing: the window sends the sound as it comes (plain samples,
// 16-bit), and the bundled ffmpeg — one of its own, never counted with the player's decoders — writes the file in
// the format asked for, as the recording goes on (so a long recording never sits in memory).
const { spawn } = require('child_process');
const fs = require('fs'), fsp = fs.promises, path = require('path');
const markers = require('./rec-markers');

const FORMATS = {
  mp3: { ext: 'mp3', name: 'MP3', lossy: true, args: (o) => ['-c:a', 'libmp3lame', '-b:a', `${o.kbps}k`, '-metadata_header_padding', '65536'] },   // (room at the start of the file, for the markers)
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
// (several recorders write at the same time: a name one of them is about to use counts as taken too)
const reserved = new Set(), nameKey = (f) => path.normalize(f).toLowerCase();
const taken = (f) => (reserved.has(nameKey(f)) ? Promise.resolve(true) : fsp.access(f).then(() => true, () => false));
// a file name that isn't taken: "Name.mp3", "Name (2).mp3" … — nor its list of markers ("Name markers.csv" is the
// same for every format: a recording of the same name must not write over another one's markers)
async function freeFile(dir, base, ext) {
  for (let n = 1; n < 1000; n++) {
    const f = path.join(dir, `${base}${n > 1 ? ` (${n})` : ''}.${ext}`);
    if (!(await taken(f)) && !(await taken(markers.listFile(f))) && !reserved.has(nameKey(f))) { reserved.add(nameKey(f)); setTimeout(() => reserved.delete(nameKey(f)), 30000); return f; }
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
  state() { const j = this.job; return j ? { on: true, file: j.file, bytes: j.bytes, secs: j.bytes / (j.rate * 4), format: j.format, markers: j.marks.length, lastMarker: j.marks[j.marks.length - 1] || null } : { on: false }; }
  // a marker at this moment of the recording: "Marker 01", "Marker 02" … (or the name given). It is noted in a list
  // beside the recording at once (a crash loses no marker), and put into the file itself when the recording ends.
  mark(name) {
    const j = this.job;
    if (!j || j.stopping) return { error: 'Nothing is being recorded' };
    const frame = Math.floor(j.bytes / 4), last = j.marks[j.marks.length - 1];
    if (last && frame - last.frame < j.rate * 0.4) return { ok: true, ...last, count: j.marks.length, same: true };   // (a double click is one marker)
    if (j.marks.length >= 999) return { error: 'This recording has 999 markers: no more fit' };
    const n = j.marks.length + 1;
    const m = { n, name: markers.cleanName(name) || markers.markerName(n), frame, secs: frame / j.rate };
    j.marks.push(m);
    const all = j.marks.slice();
    j.listed = j.listed.then(() => markers.writeList(j.file, all, j.rate)).catch(() => {});
    return { ok: true, ...m, count: n };
  }
  // o: { dir, name, format: 'mp3' | 'wav' | 'flac', kbps, mono, rate, markList: keep the markers' list beside the file too }
  async start(o) {
    if (this.job) return { error: 'A recording is already running' };
    const r = await this.open(o);
    if (!r.ok) return r;
    if (this.job) { this.drop(r.job); return { error: 'A recording is already running' }; }
    this.job = r.job;
    return r.info;
  }
  // the recording goes on in a new file (“a new file every hour”): the new file is opened first, then the sound goes
  // to it from one piece to the next — nothing is lost between the two — and the file so far is finished behind it.
  // → { ok, file: the new one, bytes: what it has by now, saved: the finished one }
  async next(name) {
    const old = this.job;
    if (!old || old.stopping) return { error: 'Nothing is being recorded' };
    const r = await this.open({ ...old.o, name });
    if (!r.ok) return r;                                  // (the recording goes on in the file it has)
    if (this.job !== old || old.stopping) { this.drop(r.job); return { error: 'The recording has ended' }; }
    this.job = r.job;
    const saved = await this.finish(old);
    return { ...r.info, bytes: r.job.bytes, saved };
  }
  // a file that was opened and is not needed after all
  drop(job) { job.stopping = true; try { job.p.kill(); } catch {} job.done.then(() => fsp.unlink(job.file).catch(() => {})); }
  // the file and the program that writes it, ready for the sound
  async open(o) {
    const format = FORMATS[o.format] ? o.format : 'mp3';
    const opts = { format, kbps: KBPS.includes(+o.kbps) ? +o.kbps : 192, mono: !!o.mono, rate: Math.max(8000, Math.min(192000, Math.round(+o.rate) || 48000)) };
    const dir = String(o.dir || '');
    try { await Promise.race([fsp.mkdir(dir, { recursive: true }), new Promise((_r, no) => setTimeout(() => no(new Error('the folder does not answer')), 10000))]); }
    catch (err) { return { error: `Can’t use the folder “${dir}” (${(err && err.message) || err})` }; }
    const file = await freeFile(dir, baseName(o.name), FORMATS[format].ext);
    let p;
    try { p = spawn(this.ffmpeg(), ffArgs(opts, file), { windowsHide: true, stdio: ['pipe', 'ignore', 'pipe'] }); }
    catch (err) { return { error: `The recorder could not start (${(err && err.message) || err})` }; }
    const job = { p, file, o, format, rate: opts.rate, bytes: 0, err: '', done: null, ended: false, stopping: false, at: Date.now(), marks: [], listed: Promise.resolve(), markList: !!o.markList };
    job.done = new Promise((res) => {
      const end = (code) => { if (job.ended) return; job.ended = true; res(code); if (this.job === job) { this.job = null; if (!job.stopping) this.onEnd({ file, error: job.err.trim().split(/\r?\n/).pop() || `the recorder stopped (${code})` }); } };
      p.on('close', end); p.on('error', (e) => { job.err += String((e && e.message) || e); end(-1); });
    });
    p.stderr.on('data', (d) => { if (job.err.length < 4000) job.err += d; });
    p.stdin.on('error', () => {});                       // (ffmpeg gone: its 'close' says so)
    return { ok: true, job, info: { ok: true, file, format, kbps: opts.kbps, mono: opts.mono, rate: opts.rate } };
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
    return this.finish(j);
  }
  async finish(j) {
    j.stopping = true;
    try { j.p.stdin.end(); } catch {}
    await Promise.race([j.done, new Promise(r => setTimeout(r, 20000))]);
    if (!j.ended) { try { j.p.kill(); } catch {} }
    if (this.job === j) this.job = null;
    let size = 0; try { size = (await fsp.stat(j.file)).size; } catch {}
    const secs = j.bytes / (j.rate * 4);
    if (!size) return { error: j.err.trim().split(/\r?\n/).pop() || 'Nothing was written', file: j.file };
    // the markers: into the file (WAV, MP3); the list beside it stays when asked for, or when the file can't hold them
    let markersIn = '';
    if (j.marks.length) {
      await j.listed;
      const inFile = await markers.embed(j.file, j.format, j.marks, j.rate);
      markersIn = inFile ? 'file' : 'list';
      if (inFile) { try { size = (await fsp.stat(j.file)).size; } catch {} if (!j.markList) await fsp.unlink(markers.listFile(j.file)).catch(() => {}); }
      else await markers.writeList(j.file, j.marks, j.rate).catch(() => {});
    }
    return { ok: true, file: j.file, size, secs, format: j.format, markers: j.marks.length, markersIn, markerList: j.marks.length && (markersIn === 'list' || j.markList) ? markers.listFile(j.file) : '' };
  }
  // the app is closing: the file is closed (ffmpeg finishes it by itself)
  end() { const j = this.job; if (j) { j.stopping = true; try { j.p.stdin.end(); } catch {} this.job = null; } }
}

module.exports = { Recorder, FORMATS, KBPS, baseName, freeFile, ffArgs };
