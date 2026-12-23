// BK Audio Player — silence at the start and the end of a song (Settings › Playback › “Skip silence…”).
// The bundled ffmpeg listens to the first and the last 40 seconds of the file (its “silencedetect” filter) — not
// the whole file, so a long recording on a network drive is measured as quickly as a short song.
const HEAD = 40;            // seconds looked at, at each end
const NOISE = '-50dB';      // quieter than this is silence
const MIN = 0.3;            // …when it lasts this long

const secs = (h, m, s) => (+h) * 3600 + (+m) * 60 + (+s);
const round2 = (n) => Math.round(n * 100) / 100;

// what ffmpeg wrote: the silences ({ s: start, e: end or null — still silent at the end }), the file's length, and
// how much it read
function parse(text) {
  text = String(text || '');
  const ev = [];
  for (const m of text.matchAll(/silence_(start|end): (-?[\d.]+)/g)) {
    if (m[1] === 'start') ev.push({ s: Math.max(0, +m[2]), e: null });
    else if (ev.length && ev[ev.length - 1].e === null) ev[ev.length - 1].e = +m[2];
  }
  const d = /Duration: (\d+):(\d\d):(\d\d(?:\.\d+)?)/.exec(text);
  const times = [...text.matchAll(/time=(\d+):(\d\d):(\d\d(?:\.\d+)?)/g)], t = times[times.length - 1];
  return { ev, dur: d ? secs(d[1], d[2], d[3]) : 0, time: t ? secs(t[1], t[2], t[3]) : 0 };
}
// seconds of silence before the first sound (0: none — or nothing but silence in the part looked at)
function leadOf(text, win = HEAD) {
  const f = parse(text).ev[0];
  if (!f || f.s > 0.08 || f.e === null || f.e >= win - 0.5) return 0;
  return f.e;
}
// seconds of silence after the last sound; text: ffmpeg's words about the file's last `win` seconds
function trailOf(text, win = HEAD) {
  const { ev, dur, time } = parse(text);
  const L = time > 0 ? time : dur > 0 ? Math.min(win, dur) : 0;       // how long that last part really was
  const last = ev[ev.length - 1];
  if (!last || !L) return 0;
  if (last.e !== null && last.e < L - 0.35) return 0;                 // (sound after the last silence)
  if (last.s <= 0.08) return 0;                                       // (nothing but silence: left alone)
  return Math.max(0, L - last.s);
}

// run: media.run (starts the bundled ffmpeg)
// what ffmpeg wrote — or null when it did not get to the end (stopped as too slow, or failed)
function ff(run, args, ms = 25000) {
  return new Promise((res) => {
    let err = '', p;
    try { p = run(args, { probe: true }); } catch { res(null); return; }
    const timer = setTimeout(() => { try { p.kill(); } catch {} }, ms);
    p.stderr.on('data', (d) => { if (err.length < 400000) err += d; });
    p.stdout.on('data', () => {});
    p.on('close', (code) => { clearTimeout(timer); res(code === 0 ? err : null); });
    p.on('error', () => { clearTimeout(timer); res(null); });
  });
}
// { a: silence at the start, b: silence at the end, d: the file's length } — seconds. null: not measured (half a
// listen would take a pause for the end), so nothing is kept and it is measured again another time
async function analyse(file, run, ms) {
  const filter = ['-vn', '-sn', '-dn', '-af', `silencedetect=noise=${NOISE}:d=${MIN}`, '-f', 'null', '-'];
  const head = await ff(run, ['-hide_banner', '-nostats', '-t', String(HEAD), '-i', file, ...filter], ms);
  if (head === null) return null;
  const dur = parse(head).dur;
  // (a file shorter than the part looked at was heard whole the first time)
  const tail = dur > 0 && dur <= HEAD ? head : await ff(run, ['-hide_banner', '-nostats', '-sseof', String(-HEAD), '-i', file, ...filter], ms);
  if (tail === null) return null;
  let a = leadOf(head), b = trailOf(tail);
  if (dur && a + b > dur - 5) { a = 0; b = 0; }        // (hardly any sound at all: it plays as it is)
  return { a: round2(a), b: round2(b), d: round2(dur) };
}

module.exports = { parse, leadOf, trailOf, analyse, HEAD };
