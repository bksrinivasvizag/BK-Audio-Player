// BK Audio Player — the shape of a song, for the time bar (Settings › Show / hide › “Waveform on the time bar”).
// The bundled ffmpeg reads the song once, as quickly as it can but behind everything else (a low priority, one song
// at a time), and 600 small numbers — how loud each part is — are kept in a file of their own: the next time the song
// plays nothing is read again. Only the numbers are kept, never the sound.
const fs = require('fs'), fsp = fs.promises, path = require('path'), os = require('os'), crypto = require('crypto');
const PARTS = 600;                 // how many numbers a song gets
const RATE = 8000, STEP = 400;     // the sound is looked at 8000 times a second; one value for each 1/20 s
const LONGEST = 4 * 3600;          // longer than this: no shape (hours of reading for a thin line)
const KEEP = 4000;                 // files kept (600 bytes each)

class Waves {
  // run: media.run (starts the bundled ffmpeg)
  constructor(dir, run) { this.dir = dir; this.run = run; this.now = null; this.next = null; this.made = 0; }
  async fileOf(p) {
    const st = await fsp.stat(p); if (!st.isFile()) return null;
    return path.join(this.dir, crypto.createHash('sha1').update(`${p}|${st.size}|${Math.round(st.mtimeMs)}`).digest('hex').slice(0, 24) + '.wave');
  }
  // → a Buffer of 600 bytes (0–255), or null: it can't be read, or another song was asked for meanwhile
  async get(p) {
    let f = null;
    try { f = await this.fileOf(p); if (!f) return null; const b = await fsp.readFile(f); if (b.length === PARTS) return b; } catch { if (!f) return null; }
    if (this.now && this.now.p === p) return this.now.job;
    if (this.now) {                                  // (one at a time; of those that wait, only the newest)
      if (this.next) this.next(false);
      const turn = await new Promise(r => { this.next = r; });
      if (!turn) return null;
      try { const b = await fsp.readFile(f); if (b.length === PARTS) { this.done(); return b; } } catch {}
    }
    const job = this.read(p).then(async (b) => {
      if (b) { try { await fsp.mkdir(this.dir, { recursive: true }); await fsp.writeFile(f, b); if (++this.made % 50 === 1) this.tidy(); } catch {} }
      return b;
    }).catch(() => null);
    this.now = { p, job };
    try { return await job; } finally { this.now = null; this.done(); }
  }
  done() { const n = this.next; this.next = null; if (n) n(true); }
  read(p) {
    return new Promise((res) => {
      let c;
      try { c = this.run(['-hide_banner', '-nostats', '-loglevel', 'error', '-threads', '1', '-t', String(LONGEST + 60), '-i', p, '-vn', '-sn', '-dn', '-ac', '1', '-ar', String(RATE), '-f', 's16le', '-'], { probe: true }); } catch { res(null); return; }
      try { os.setPriority(c.pid, os.constants.priority.PRIORITY_LOW); } catch {}
      const steps = []; let max = 0, n = 0, odd = null, over = false;
      const timer = setTimeout(() => { over = true; try { c.kill(); } catch {} }, 300000);
      c.stderr.on('data', () => {});
      c.stdout.on('data', (d) => {
        if (odd) { d = Buffer.concat([odd, d]); odd = null; }
        const end = d.length & ~1; if (d.length !== end) odd = d.subarray(end);
        for (let i = 0; i < end; i += 2) {
          const v = d.readInt16LE(i), a = v < 0 ? -v : v;
          if (a > max) max = a;
          if (++n === STEP) { steps.push(max); max = 0; n = 0; }
        }
        if (steps.length * STEP / RATE > LONGEST) { over = true; try { c.kill(); } catch {} }
      });
      c.on('error', () => { clearTimeout(timer); res(null); });
      c.on('close', () => {
        clearTimeout(timer);
        if (over || steps.length < 20) { res(null); return; }
        res(Waves.shape(steps));
      });
    });
  }
  // the loudest value of each part, measured against the loudest of the song; a little lifted, so quiet parts show
  static shape(steps, parts = PARTS) {
    const top = steps.reduce((m, v) => (v > m ? v : m), 0) || 1, out = Buffer.alloc(parts);
    for (let i = 0; i < parts; i++) {
      const a = Math.floor(i * steps.length / parts), b = Math.max(a + 1, Math.floor((i + 1) * steps.length / parts));
      let m = 0; for (let k = a; k < b && k < steps.length; k++) if (steps[k] > m) m = steps[k];
      out[i] = Math.round(255 * Math.pow(m / top, 0.8));
    }
    return out;
  }
  async tidy() {
    try {
      const list = await fsp.readdir(this.dir); if (list.length <= KEEP) return;
      const st = await Promise.all(list.map(async f => { const p = path.join(this.dir, f); try { return { p, t: (await fsp.stat(p)).mtimeMs }; } catch { return null; } }));
      for (const x of st.filter(Boolean).sort((a, b) => a.t - b.t).slice(0, list.length - KEEP + 200)) await fsp.unlink(x.p).catch(() => {});
    } catch {}
  }
}
module.exports = { Waves, PARTS };
