// The schedule log: a plain text file (one per month, in "Schedule log" in the app's data folder) that says what each
// schedule did — when it started and ended, each song played (from–to) or skipped (and why), songs skipped
// beforehand in “Coming up”, swaps, times skipped, folders that couldn't be read, new rounds. For people to read
// (Scheduler › History, or the file itself); the player keeps what it needs (which songs of a folder have played)
// in its settings, updated from the same events.
const fs = require('fs'), fsp = fs.promises, path = require('path');

const pad = (n) => String(n).padStart(2, '0');
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const KEEP_MONTHS = 24;

function clock(d) { return `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`; }
function dayKey(d) { return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; }
function dayTitle(d) { return `${DAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`; }
// 3:48, 1:02:05
function len(secs) {
  secs = Math.max(0, Math.round(+secs || 0));
  const h = Math.floor(secs / 3600), m = Math.floor((secs % 3600) / 60), s = secs % 60;
  return h ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`;
}

class ScheduleLog {
  constructor(dir, now = () => new Date()) {
    this.dir = dir; this.now = now;
    this.lastDay = null;             // the day of the last line written (a header when it changes)
    this.chain = Promise.resolve();
  }
  fileFor(d) { return path.join(this.dir, `${d.getFullYear()}-${pad(d.getMonth() + 1)}.txt`); }
  file() { return this.fileFor(this.now()); }
  // lines: strings; each gets the time in front (an indented line is a detail of the line above it)
  write(lines) {
    const at = this.now();
    lines = (Array.isArray(lines) ? lines : [lines]).filter(Boolean).map(l => String(l).replace(/[\r\n]+/g, ' '));
    if (!lines.length) return this.chain;
    this.chain = this.chain.then(async () => {
      await fsp.mkdir(this.dir, { recursive: true });
      const f = this.fileFor(at);
      if (this.lastDay === null) this.lastDay = await this.lastDayIn(f);
      let text = '';
      if (this.lastDay !== dayKey(at)) { text += `${this.lastDay ? '\n' : ''}──────── ${dayTitle(at)} ────────\n`; this.lastDay = dayKey(at); }
      text += lines.map(l => `${clock(at)}  ${l}\n`).join('');
      await fsp.appendFile(f, text, 'utf8');
    }).catch(() => {});
    return this.chain;
  }
  // the last day header in a file (read from its end)
  async lastDayIn(f) {
    try {
      const st = await fsp.stat(f), size = Math.min(st.size, 64 * 1024);
      const fh = await fsp.open(f, 'r');
      try {
        const buf = Buffer.alloc(size);
        await fh.read(buf, 0, size, st.size - size);
        const heads = [...buf.toString('utf8').matchAll(/──── \w+ (\d+) (\w+) (\d{4}) ────/g)];
        const h = heads[heads.length - 1];
        if (!h) return '';
        return `${h[3]}-${pad(MONTHS.indexOf(h[2]) + 1)}-${pad(+h[1])}`;
      } finally { await fh.close(); }
    } catch { return ''; }
  }
  // the last lines (this month's file and the one before), oldest first
  async recent(maxLines = 1500) {
    await this.chain;
    const n = this.now(), prev = new Date(n.getFullYear(), n.getMonth() - 1, 1);
    let lines = [];
    for (const f of [this.fileFor(prev), this.fileFor(n)]) {
      try { lines = lines.concat((await fsp.readFile(f, 'utf8')).split(/\r?\n/)); } catch {}
    }
    while (lines.length && !lines[lines.length - 1]) lines.pop();
    return lines.slice(-maxLines);
  }
  // files older than two years are removed
  async prune() {
    try {
      const n = this.now(), oldest = `${new Date(n.getFullYear(), n.getMonth() - KEEP_MONTHS, 1).getFullYear()}-${pad(new Date(n.getFullYear(), n.getMonth() - KEEP_MONTHS, 1).getMonth() + 1)}`;
      for (const f of await fsp.readdir(this.dir)) if (/^\d{4}-\d{2}\.txt$/.test(f) && f.slice(0, 7) < oldest) await fsp.unlink(path.join(this.dir, f)).catch(() => {});
    } catch {}
  }
}

module.exports = { ScheduleLog, len };
