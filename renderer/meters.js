// ================= LEVEL METERS and the WAVEFORM on the time bar =================
// Both are parts of the window that can be shown or hidden (Settings › Show / hide › Player). Hidden, they cost
// nothing: no sound is looked at and no file is read. While the window is minimized they rest too.
'use strict';

// ---- level meters: how loud the music is, left and right ----
// The sound is looked at before the volume slider (a low volume does not make the meters small), with the fades in it;
// muted, they stand still.
var lvl = { split: null, an: [], buf: null, timer: null, now: [0, 0], hold: [0, 0], holdAt: [0, 0], els: null };
const LVL_MS = 66, LVL_LOW = -48;                 // fifteen times a second; the left end is −48 dB
const lvlAwake = () => isShown('lvl') && (!audio.paused || gfPlaying()) && !document.hidden && !$('#app').classList.contains('win-hidden');
// (called when the sound's path is laid: app.js, routeAudio)
function lvlTap() {
  if (!lvl.split || !actx) return;
  if (isShown('lvl')) { try { (S.leveling ? aGain : aMix).connect(lvl.split); } catch {} }
}
async function lvlSync() {
  if (isShown('lvl') && !lvl.split) {
    await audioGraph();
    lvl.split = actx.createChannelSplitter(2);
    lvl.an = [0, 1].map(ch => { const a = actx.createAnalyser(); a.fftSize = 4096; a.smoothingTimeConstant = 0; lvl.split.connect(a, ch); return a; });
    lvl.buf = new Float32Array(4096);
    routeAudio(); applyVolume();
    if (actx.state !== 'running') actx.resume().catch(() => {});
  } else if (!isShown('lvl') && lvl.split) { lvl.split = null; lvl.an = []; routeAudio(); }
  const run = lvlAwake();
  if (run && !lvl.timer) lvl.timer = setInterval(lvlTick, LVL_MS);
  else if (!run && lvl.timer) { clearInterval(lvl.timer); lvl.timer = null; lvl.now = [0, 0]; lvl.hold = [0, 0]; lvlDraw(); }
}
function lvlTick() {
  if (!lvl.an.length) return;
  const k = S.muted ? 0 : tGain * fadeMul * (annMul || 1), t = performance.now(), n = Math.min(4096, Math.ceil(actx.sampleRate * LVL_MS / 1000 * 1.3));
  for (let c = 0; c < 2; c++) {
    lvl.an[c].getFloatTimeDomainData(lvl.buf);
    let p = 0; for (let i = 4096 - n; i < 4096; i++) { const v = lvl.buf[i]; if (v > p) p = v; else if (-v > p) p = -v; }
    p *= k;
    const w = p > 0 ? clamp((20 * Math.log10(p) - LVL_LOW) / -LVL_LOW, 0, 1) : 0;
    lvl.now[c] = Math.max(w, lvl.now[c] - 0.06);          // (up at once, down slowly)
    if (w >= lvl.hold[c]) { lvl.hold[c] = w; lvl.holdAt[c] = t; } else if (t - lvl.holdAt[c] > 1200) lvl.hold[c] = Math.max(w, lvl.hold[c] - 0.03);      // (the loudest moment stays a little)
  }
  lvlDraw();
}
function lvlDraw() {
  if (!lvl.els) lvl.els = [...$('#lvl').querySelectorAll('.lvl-b')].map(b => [b.children[0], b.children[1]]);
  lvl.els.forEach(([bar, hold], c) => {
    bar.style.transform = `translateX(${(lvl.now[c] * 100).toFixed(1)}%)`;      // (a cover moves over the colours: nothing is painted again)
    hold.style.transform = `translateX(${(lvl.hold[c] * 100).toFixed(1)}%)`; hold.style.opacity = lvl.hold[c] > 0.01 ? 1 : 0;
  });
}
for (const ev of ['play', 'pause', 'ended', 'emptied']) audio.addEventListener(ev, () => lvlSync());
document.addEventListener('visibilitychange', () => { lvlSync(); waveSync(); });

// ---- the waveform: the shape of the song, on the time bar ----
var wave = { path: '', want: '', data: null };
const waveOk = (t) => !!t && !t.missing && !isYt(t) && !isLive(t) && !isFolderEntry(t) && !isVideo(t);      // (a video: its whole file would have to be read)
async function waveSync() {
  const t = nowSong(), p = isShown('wave') && waveOk(t) ? t.path : '';
  if (p === wave.want) return;
  if (p && (document.hidden || $('#app').classList.contains('win-hidden'))) return;      // (nobody sees it: when the window is shown)
  wave.want = p; wave.data = null; wave.path = ''; waveDraw();
  if (!p) return;
  await new Promise(r => setTimeout(r, 400));          // (the song itself starts first; quick Nexts read nothing)
  if (wave.want !== p) return;
  const d = await api.wave(p).catch(() => null);
  if (wave.want !== p) return;
  wave.data = d && d.length ? d : null; wave.path = p; waveDraw();
}
function waveDraw() {
  const box = $('#seekWrap'), has = !!wave.data;
  box.classList.toggle('wave', has);
  if (!has) { for (const id of ['#waveBase', '#waveDone']) { const c = $(id); c.width = 0; c.height = 0; } return; }
  const r = box.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1), W = Math.round(r.width * dpr), H = Math.round(r.height * dpr);
  if (W < 20 || H < 6) return;
  const css = getComputedStyle($('#app')), step = Math.max(2, Math.round(3 * dpr)), bar = Math.max(1, step - Math.round(dpr)), n = Math.floor(W / step), d = wave.data;
  for (const [id, color] of [['#waveBase', css.getPropertyValue('--muted')], ['#waveDone', css.getPropertyValue('--accent')]]) {
    const c = $(id), g = c.getContext('2d'); c.width = W; c.height = H; g.fillStyle = color.trim() || '#888';
    for (let i = 0; i < n; i++) {
      const a = Math.floor(i * d.length / n), b = Math.max(a + 1, Math.floor((i + 1) * d.length / n));
      let m = 0; for (let k = a; k < b; k++) if (d[k] > m) m = d[k];
      const h = Math.max(Math.round(dpr), Math.round(m / 255 * H)); g.fillRect(i * step, Math.round((H - h) / 2), bar, h);
    }
  }
}
new ResizeObserver(debounce(() => { if (wave.data) waveDraw(); }, 120)).observe($('#seekWrap'));
// (shown or hidden in Settings, the window minimized or back)
function metersSync() { lvlSync(); waveSync(); if (wave.data) requestAnimationFrame(waveDraw); }
