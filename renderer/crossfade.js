// ================= CROSSFADE: the next song starts while the one before is still fading out =================
// Settings › Extra features › Between songs › “Crossfade”. The player has one sound (audio); for the overlap a second
// one (xf.el) takes over the end of the playing song: a few seconds before, it plays the same song, silently, and is
// brought to the same place: nearly, by the players' clocks, and then exactly, by comparing the two sounds themselves
// (xfMatch; when they do not fit, there is no overlap). Then it takes the sound over from the first one, which is free
// to start the next song. Both are mixed before the volume (app.js, audioGraph), so the volume, the leveller, the
// Recorder and the level meters treat them as one.
// Only between two songs that are files of this computer or network, with nothing set between them: a wait, “stop
// after it”, a part of a song, a schedule waiting, a video or YouTube — there it plays straight on, as without it.
'use strict';

var xf = { el: null, src: null, late: null, seeA: null, seeB: null, gain: null, cut: null, state: '', attempt: -1, no: -1, pass: false, inEnd: false, until: 0, matched: false, found: false, listen: 0, shift: 0, pausedAt: 0, tries: 0 };
const xfLen = () => (S.transition.startsWith('cross') ? +S.transition.slice(5) || 0 : 0);
const xfFile = (t) => !!t && !t.missing && !t.yt && !isYt(t) && !isLive(t) && !isVideo(t) && !/^[a-z][a-z0-9+.-]+:\/\//i.test(t.path || '');
const XF_UP = Float32Array.from({ length: 65 }, (_x, i) => Math.sin(i / 64 * Math.PI / 2)), XF_DOWN = XF_UP.slice().reverse();
// (chosen: the sound goes through the app's own path, where two songs can be mixed)
async function xfReady() {
  if (!xfLen()) { xfCut(); return; }
  if (!actx) { await audioGraph(); routeAudio(); applyVolume(); if (actx.state !== 'running') actx.resume().catch(() => {}); }
  if (!xf.el) {
    const el = new Audio(); el.preload = 'auto'; el.preservesPitch = true;
    xf.src = actx.createMediaElementSource(el); xf.gain = actx.createGain(); xf.gain.gain.value = 0;
    xf.late = actx.createDelay(1); xf.seeA = actx.createAnalyser(); xf.seeB = actx.createAnalyser(); xf.seeA.fftSize = xf.seeB.fftSize = 32768;
    xf.src.connect(xf.late); xf.late.connect(xf.gain); xf.gain.connect(aMix); xf.src.connect(xf.seeB); xf.el = el;
    el.addEventListener('error', () => { if (el.getAttribute('src')) xfDrop(); });
  }
}
// may the playing song run into the next one? (asked in its last seconds only)
function xfWanted(t, d) {
  const F = xfLen();
  if (!F || !xf.el || !xfFile(t) || t.sched || schedRun || schedSoft() || fading || sleepStopping || cutting || cutPart(t) || !isFinite(d) || d / (audio.playbackRate || 1) < F * 2 + 4) return false;
  if (audio.loop || S.loopMode === 'one' || S.stopEach || t.stopAfter || hasWait(t) || (S.sleep && S.sleep.mode === 'end')) return false;
  const j = nextIndex(true, true), n = j >= 0 ? S.queue[j] : null;
  if (!n) return fillReady() && !atWaited() && !gfTrail();      // (not into the silence before a set time)
  if (!isFolderEntry(n) && !xfFile(n)) return false;
  const e = t.ff && S.queue.includes(t.ff.entry) && !((n.ff && n.ff.g === t.ff.g) || n === t.ff.entry) ? t.ff.entry : null;      // (the last song of a folder's turn)
  return !(e && (hasWait(e) || e.stopAfter || foOf(e).then === 'stop'));
}
// ---- the second player plays the song's last part, cut exactly by ffmpeg and kept in memory (tail:get) ----
// (opened by itself in the middle, an OGG or an MP3 of changing quality starts up to a second beside the place asked for)
async function xfAsk(t, from, secs) {
  const no = playbackAttempt, mine = xf.cut = { no, from, url: '', pcm: null, end: 0, more: false, wait: true };
  const b = await api.tail(t.path, from, secs, actx.sampleRate).catch(() => null);
  mine.wait = false;
  if (!b || xf.cut !== mine || no !== playbackAttempt) return;
  const r = actx.sampleRate, h = new DataView(new ArrayBuffer(44)), n = b.byteLength & ~3, w = (o, s) => { for (let i = 0; i < s.length; i++) h.setUint8(o + i, s.charCodeAt(i)); };
  w(0, 'RIFF'); h.setUint32(4, 36 + n, true); w(8, 'WAVEfmt '); h.setUint32(16, 16, true); h.setUint16(20, 1, true); h.setUint16(22, 2, true);
  h.setUint32(24, r, true); h.setUint32(28, r * 4, true); h.setUint16(32, 4, true); h.setUint16(34, 16, true); w(36, 'data'); h.setUint32(40, n, true);
  mine.end = from + n / 4 / r; mine.more = n / 4 / r > secs - 0.1;                 // (where the song really ends — or it goes on after this part)
  mine.pcm = new Int16Array(b.buffer.slice(b.byteOffset, b.byteOffset + n));
  mine.url = URL.createObjectURL(new Blob([h.buffer, mine.pcm], { type: 'audio/wav' }));
}
function xfForget() { if (xf.cut && xf.cut.url) URL.revokeObjectURL(xf.cut.url); xf.cut = null; }
// How far the second player is ahead of the first (seconds), from the sound of both: it is kept well ahead (XF_LEAD),
// the two sounds are laid over each other, and a delay of exactly that length brings them together.
// → seconds · 0: silence, nothing to compare · -1: not the same sound
const XF_LEAD = 0.28, XF_N = 4096, XF_Q = 8;
const xfAlike = (x, y, at, len, k, step = 1) => { let xy = 0, xx = 0, yy = 0; for (let i = at; i < at + len; i += step) { const p = x[i], q = y[i - k]; xy += p * q; xx += p * p; yy += q * q; } return xy / Math.sqrt(xx * yy + 1e-12); };
const xfSmall = (x) => { const o = new Float32Array(Math.floor(x.length / XF_Q)); for (let i = 0; i < o.length * XF_Q; i++) o[i >> 3] += x[i]; return o; };      // (every 8 samples as one)
function xfMatch() {
  const n = xf.seeA.fftSize, a = new Float32Array(n), b = new Float32Array(n), N = XF_N, Q = XF_Q;
  xf.seeA.getFloatTimeDomainData(a); xf.seeB.getFloatTimeDomainData(b);
  let e = 0; for (let i = n - N; i < n; i++) e += a[i] * a[i];
  if (e / N < 1e-7) return 0;
  // roughly first, then to the sample around the best places
  const sa = xfSmall(a), sb = xfSmall(b), at = (n - N) / Q, top = [];
  for (let k = 0; k <= at; k++) { const c = xfAlike(sa, sb, at, N / Q, k); if (top.length < 8 || c > top[7][0]) { top.push([c, k]); top.sort((p, q) => q[0] - p[0]); top.length = Math.min(8, top.length); } }
  let best = 0, k0 = 0;
  for (const [, k] of top) for (let m = Math.max(0, k * Q - Q); m <= Math.min(n - N, k * Q + Q); m++) { const c = xfAlike(a, b, n - N, N, m); if (c > best) { best = c; k0 = m; } }
  xf.like = best;
  return best > (audio.playbackRate === 1 ? 0.9 : 0.75) ? k0 / actx.sampleRate : -1;      // (another speed cuts the two differently)
}
// the first player itself is not where its clock says (moved by hand in such a file): its sound is looked for in the
// cut part, some seconds around. → the clock's error in seconds, or null
function xfFind() {
  const k = xf.cut; if (!k || !k.pcm || S.speed !== 1) return null;
  const r = actx.sampleRate, n = xf.seeA.fftSize, a = new Float32Array(n); xf.seeA.getFloatTimeDomainData(a);
  const x = xfSmall(a).slice(-XF_N / XF_Q), len = x.length, y = new Float32Array(Math.floor(k.pcm.length / 2 / XF_Q));
  for (let i = 0; i < y.length * XF_Q; i++) y[i >> 3] += k.pcm[i * 2] + k.pcm[i * 2 + 1];
  const mid = Math.round((audio.currentTime - k.from) * r / XF_Q) - len, far = Math.round(8 * r / XF_Q); let best = 0, at = 0;
  for (let i = Math.max(0, mid - far); i <= Math.min(y.length - len, mid + far); i++) { const c = xfAlike(x, y, 0, len, -i, 2); if (c > best) { best = c; at = i; } }
  return best > 0.85 ? (at + len) * XF_Q / r + k.from - audio.currentTime : null;
}
function xfTick() {
  const F = xfLen();
  if (xf.state === 'tail') {           // (the first player was paused, or nothing took over: the end does not play on alone)
    if (!audio.paused || xf.pass) xf.pausedAt = 0; else if (!xf.pausedAt) xf.pausedAt = performance.now(); else if (performance.now() - xf.pausedAt > 250) xfCut();
    return;
  }
  if (xf.cut && !xf.state && xf.cut.no !== playbackAttempt) xfForget();
  if (!F || audio.paused || audio.seeking) { if (xf.state === 'ready') xfDrop(); return; }
  // (its end as ffmpeg found it: some MP3 files carry no length, and the player's own is then only a guess)
  const t = S.queue[S.current], rate = audio.playbackRate || 1, d = (xf.cut && xf.cut.end ? xf.cut.end - (xf.state ? xf.shift : 0) : audio.duration) - trimTail(), left = (d - audio.currentTime) / rate;
  if (!(left < F + 16)) { if (xf.state === 'ready') xfDrop(); return; }
  if (xf.state === 'ready' && (xf.attempt !== playbackAttempt || left > F + 7 || left < 1)) { xfDrop(); return; }
  if (!xf.state) {
    if (left < F + 2.5 || xf.no === playbackAttempt || !xfWanted(t, d)) return;
    if (!xf.cut) { const from = Math.max(0, d - (F + 10) * rate - 5); xfAsk(t, from, d - from + 15); return; }
    if (left > F + 6 || xf.cut.wait) return;
    if (xf.cut.more) { xfForget(); xfAsk(t, Math.max(0, audio.currentTime - 1), (F + 24) * rate); return; }      // (it is longer than thought: the next part)
    if (!xf.cut.url) { xf.no = playbackAttempt; return; }
    Object.assign(xf, { state: 'ready', attempt: playbackAttempt, matched: false, listen: 0, tries: 0, shift: 0, found: false, lead: XF_LEAD + 0.1 });
    const el = xf.el; xf.gain.gain.cancelScheduledValues(0); xf.gain.gain.value = 0;
    el.src = xf.cut.url; el.defaultPlaybackRate = el.playbackRate = rate; xfAim(rate);
    el.play().catch(() => { if (xf.state === 'ready') xfDrop(); });
    return;
  }
  // brought to the same place (a little ahead: XF_LEAD): a jump when it is far off, then a hair faster or slower until it is there
  const el = xf.el;
  if ((el.paused && !el.ended) || el.seeking || el.readyState < 2) { if (left <= F) xfDrop(); return; }
  const off = (el.currentTime + xf.cut.from - audio.currentTime - xf.shift) / rate - XF_LEAD;
  if (!xf.matched) {
    if (Math.abs(off) > 0.12 && xf.tries < 5) { xf.tries++; xf.lead = clamp(xf.lead - off, 0, 1.5); xfAim(rate); return; }
    if (!xf.listen) {
      const want = Math.abs(off) < 0.03 ? rate : rate * (1 - clamp(off / 0.4, -0.08, 0.08));
      if (Math.abs(el.playbackRate - want) > 1e-5) el.playbackRate = want;
      if (want === rate || left < F + 1.5) { el.playbackRate = rate; el.preservesPitch = true; aSrc.connect(xf.seeA); xf.listen = performance.now(); }      // (as the first one, from here on)
    } else if (performance.now() - xf.listen > 750) {
      const ahead = xfMatch();
      if (ahead > 0 || (ahead === 0 && left < F + 0.15)) { xf.matched = true; xf.late.delayTime.value = ahead || off + XF_LEAD; xfDeaf(); }
      else if (ahead < 0 && !xf.found && left > F + 1.2) {
        const s = xfFind(); xf.found = true;
        if (s !== null) { xf.shift = s; xf.lead = XF_LEAD + 0.1; xfAim(rate); xfDeaf(); }
      }
    }
  }
  if (left > F) return;
  if (!xf.matched || !xfWanted(t, d)) { xf.no = playbackAttempt; xfDrop(); return; }        // (the sounds do not fit, or something else comes after it now: straight on)
  xfGo(t, Math.min(F, left - 0.1), rate);
}
function xfAim(rate) { xf.tries = xf.tries || 0; xf.el.preservesPitch = false; xf.el.currentTime = Math.max(0, audio.currentTime + xf.shift - xf.cut.from + xf.lead * rate); }      // (silent still: a plain faster or slower is exact)
function xfDeaf() { if (xf.listen) { try { aSrc.disconnect(xf.seeA); } catch {} } xf.listen = 0; }
function xfGo(t, F, rate) {
  const now = actx.currentTime, a = aDeck.gain, b = xf.gain.gain;
  xf.el.playbackRate = rate;
  a.cancelScheduledValues(now); a.setValueAtTime(1, now); a.linearRampToValueAtTime(0, now + 0.03);
  b.cancelScheduledValues(now); b.setValueAtTime(0, now); b.linearRampToValueAtTime(1, now + 0.03);
  b.setValueCurveAtTime(XF_DOWN, now + 0.04, F);
  Object.assign(xf, { state: 'tail', until: now + 0.04 + F, pausedAt: 0 });
  setTimeout(() => {
    if (xf.state !== 'tail') return;
    if (S.queue[S.current] !== t || fading || schedRun) { xfCut(); return; }
    // the next song starts now, by the same way as when a song has ended
    const pa = playbackAttempt; xf.pass = true; xf.inEnd = true;
    try { songEnded(); } finally { xf.inEnd = false; }
    if (playbackAttempt === pa) audio.pause();           // (a folder's next song is still being chosen)
    setTimeout(() => { if (xf.pass) { xf.pass = false; aDeck.gain.cancelScheduledValues(0); aDeck.gain.value = 1; } }, 4000);      // (nothing came)
  }, 45);
  setTimeout(() => { if (xf.state === 'tail' && actx.currentTime >= xf.until - 0.05) xfOver(); }, F * 1000 + 250);
}
// playIndex: a song starts (auto: by itself). The one the overlap was made for comes in softly; any other ends it
function xfOnPlay(auto) {
  if (!actx) return;
  if (xf.state === 'tail' && xf.pass && auto) {
    xf.pass = false; aDeck.gain.cancelScheduledValues(0); aDeck.gain.value = 0;
    const no = playbackAttempt;
    audio.addEventListener('playing', () => {
      if (no !== playbackAttempt) return;
      const now = actx.currentTime, g = aDeck.gain, left = Math.max(0.3, xf.until - now);
      g.cancelScheduledValues(now); g.setValueCurveAtTime(XF_UP, now, left);
    }, { once: true });
    return;
  }
  xfCut();
}
function xfFree() { const el = xf.el; xf.state = ''; xf.pass = false; if (el && el.getAttribute('src')) { el.pause(); el.removeAttribute('src'); el.load(); } }
function xfOver() { xf.gain.gain.cancelScheduledValues(0); xf.gain.gain.value = 0; xfFree(); }                       // the end has faded out
function xfDrop() { if (xf.state !== 'ready') return; xfDeaf(); xfOver(); }                                                              // not needed after all: nobody heard it
function xfCut() {                                                                                                     // something else happens: the overlap ends at once (softly)
  if (!actx || xf.inEnd) return;
  if (aDeck.gain.value !== 1 || xf.state === 'tail') { aDeck.gain.cancelScheduledValues(0); aDeck.gain.setTargetAtTime(1, actx.currentTime, 0.01); }
  if (xf.state === 'ready') { xfDrop(); return; }
  if (xf.state !== 'tail') return;
  const g = xf.gain.gain, now = actx.currentTime, v = g.value; g.cancelScheduledValues(0); g.setValueAtTime(v, now); g.linearRampToValueAtTime(0, now + 0.12);
  xf.state = 'cut'; xf.pass = false; setTimeout(() => { if (xf.state === 'cut') xfOver(); }, 180);
}
audio.addEventListener('seeking', xfDrop);          // (moved by hand: the second player is in the wrong place now; it starts again)
setInterval(xfTick, 100);
