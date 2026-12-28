// ================= MUSIC IN THE SILENCES: songs of a folder fill the silence before a set time, or in a wait =================
// Where the queue is silent — until the set time of the next song, or in a “wait after this song” — songs of a folder
// can play: the default folder (Settings › Running unattended) or another one. Chosen for one silence (right-click it in
// the queue), for every silence there is now, or by itself before every set time (Settings).
//
// The queue knows nothing of it: it waits as in silence (app.js, startGap), and a second player (gf.el) sounds meanwhile.
// It starts softly, and has faded out when the silence is over, so the next song starts at its time. Its sound is mixed
// before the volume (app.js, audioGraph): the volume, the leveller, the Recorder and the level meters treat it as the music.
// The folder is asked for one song at a time (folder-queue.js, pickFit): one that fits the time that is left, else any.
//
// What is chosen:  entry.gapFill  (the silence before its set time)  undefined: as Settings say · '': silent · '*': the default folder · a folder
//                  song.waitFill  (the wait after it)                undefined: silent · '*' · a folder
'use strict';

const GF_CUT = 1;                        // (seconds: something else plays now, or Stop — it goes quickly, but not with a click)
const gfClock = (ms) => new Date(ms).toTimeString().slice(0, 8);

// ---- the silence now: is it to be filled, and until when ----
function gfWant() {
  const who = gapUntil > Date.now() && !schedRun && !S.stopEach ? gapWall || gapAfter : null; if (!who) return null;
  const folder = gapWall ? gfBefore(gapWall) : gfAfter(gapAfter);
  if (!folder) return null;
  // (another song's set time may fall into it: that one cuts in)
  let until = gapUntil; const now = Date.now();
  if (gapWall && gapWall.gapFill === undefined && !fillGaps() && gfLent && gfLent.e === gapWall) until = Math.min(until, gfLent.until);
  for (const t of S.queue) if (t.playAt > now && t.playAt < until && !t.ff && !t.missing) until = t.playAt;
  return { who, folder, until };
}
// a song of the folder is being chosen (a slow drive: this takes a moment) — it is not “silent” then
const gfBusy = () => !!gf.who && gapUntil > Date.now() && gf.pick > 0 && gf.pick === gf.no;
// (called when a silence begins, when something is chosen for it, and by gfTick)
function gfSync() {
  const w = gfWant();
  if (!w) {
    // (“ends at” is taken up a second ahead: the music fades to the start itself)
    if (gf.who && !(atSoon && atSoon === gf.who && audio.paused)) gfEnd(GF_CUT, 'the silence was ended');
    return;
  }
  const left = w.until - Date.now();
  if (gf.who === w.who && gf.folder === w.folder) {
    gf.until = w.until;
    if (!gf.t && !gf.out && !gf.again && !gfBusy() && left >= GF_MIN * 1000) gfPick();      // (it was nearly over, and now lasts longer)
    return;
  }
  if (left < GF_MIN * 1000) { if (gf.who) gfEnd(GF_CUT, 'the silence was ended'); return; }
  Object.assign(gf, { who: w.who, folder: w.folder, until: w.until, soft: Math.min(gfSoft(), left / 3000), held: false, bad: 0, said: false });
  if (!gf.timer) gf.timer = setInterval(gfTick, 100);
  if (gf.t) gfFade(GF_CUT, 'another folder was chosen', gfPick); else gfPick();
}
// the next song of the folder
async function gfPick() {
  const no = ++gf.no; gf.pick = no;
  try { await gfPickOne(no); } finally { if (gf.pick === no) gf.pick = 0; }
}
async function gfPickOne(no) {
  const left = () => (gf.until - Date.now()) / 1000, mine = () => no === gf.no && !!gf.who;
  clearTimeout(gf.again); gf.again = 0; gf.t = null; gfSaid();
  if (left() < GF_MIN) return;           // (what is left stays silent)
  await gfReady().catch(() => {});
  if (!mine()) return;
  const r = await api.folder.pick(gf.folder, { how: 'count', n: 1, order: fill.order, rep: 'round', done: 'again', cut: 'whole', sub: true, newSongs: 'join', then: 'next', fit: Math.max(1, left() * S.speed) }).catch(e => ({ ok: false, error: String((e && e.message) || e) }));
  if (!mine()) return;
  if (!r || !r.ok || !r.tracks || !r.tracks.length) return gfFailed(`“${folderName(gf.folder)}” can’t fill the silence: ${(r && r.error) || 'it has no songs'}`);
  if (left() < GF_MIN / 2) return;       // (it took too long)
  gf.t = ytFill(r.tracks[0]); gf.src = folderName(gf.folder); gf.from = 0; gf.at = 0; gf.d = +r.secs || 0;
  gf.pick = 0; gfLoad();
}
function gfLoad() {
  const no = gf.no, el = gf.el, t = gf.t; if (!el || !t) return;
  gfLevel(0, true);
  setSource(el, t); el.defaultPlaybackRate = el.playbackRate = S.speed;
  if (!gf.held) el.play().catch((err) => { if (no === gf.no && gf.t === t && err.name !== 'AbortError' && !el.error) gfBad(); });
  gfSaid();
}
// nothing could be chosen (a drive that is off): silent, and asked again
function gfFailed(why) {
  if (!gf.said) { gf.said = true; toast(`${why} — it is tried again`, 8000); plog('⚠ ' + why); }
  clearTimeout(gf.again); gf.again = setTimeout(() => { gf.again = 0; gfPick(); }, 20000);
}
// this song can't be played: once more through the converter, else another one — not for ever
function gfBad() {
  const t = gf.t; if (!t || !gf.who) return;
  if (!t.yt && !isVideo(t) && !viaConverter.has(t.path) && gf.el.error && gf.el.error.code >= 3) { viaConverter.add(t.path); gfLoad(); return; }
  plog(`⤼ “${t.name}” · from folder “${folderName(gf.folder)}” — could not be played`);
  if (++gf.bad >= 5) { gf.t = null; gf.no++; gfSaid(); gfFailed(`The songs of “${folderName(gf.folder)}” can’t be played now`); gf.bad = 0; return; }
  gfPick();
}
// ---- its sound ----
async function gfReady() {
  if (!actx) { await audioGraph(); routeAudio(); applyVolume(); }
  if (!gf.el) {
    const el = gf.el = new Audio(); el.preload = 'auto';
    gf.gain = actx.createGain(); gf.gain.gain.value = 0;
    actx.createMediaElementSource(el).connect(gf.gain); gf.gain.connect(aMix);
    el.addEventListener('playing', () => { errorsOver(); if (!gf.from) gf.from = performance.now(); if (!gf.at) gf.at = Date.now(); gfSaid(); });
    el.addEventListener('ended', () => { if (gf.out) return; gfLog('played to the end'); gfPick(); });
    el.addEventListener('error', () => { if (el.getAttribute('src') && gf.t && !gf.out) gfBad(); });
    el.addEventListener('timeupdate', () => { if (gfOn()) { updateTime(); updateMini(false); } });
    el.addEventListener('loadedmetadata', () => { if (gf.t && isFinite(el.duration)) { gf.d = el.duration; updateTrackDuration(gf.t.path, el.duration); } });
  }
  if (actx.state !== 'running') actx.resume().catch(() => {});
  if (audio.paused && !fading) { tGain = 1; applyVolume(); }      // (the song before had faded out at its end)
}
function errorsOver() { gf.bad = 0; gf.said = false; }
// v: 0…1 of a fade (it sounds even when it rises as its square)
function gfLevel(v, now = false) {
  gf.v = v; if (!gf.gain) return;
  const g = gf.gain.gain;
  if (now) { g.cancelScheduledValues(0); g.value = v * v; } else g.setTargetAtTime(v * v, actx.currentTime, 0.05);
}
function gfTick() {
  const now = performance.now();           // (not the time of day: the clock may be set)
  if (gf.out) {
    if (!gf.who && (!audio.paused || schedRun)) gfCut();      // (something else sounds now)
    const o = gf.out, v = o.v * clamp(1 - (now - o.at) / o.ms, 0, 1);
    gfLevel(v);
    if (v > 0) return;
    gf.out = null; gf.el.pause(); gfLog(o.why);
    // (what was to follow: only while this silence lasts)
    if (o.then && gf.who && gfWant()) return o.then();
    if (!gf.who || o.then) return gfOff();
    return;
  }
  gfSync(); if (!gf.who || gf.out) return;
  if (!gf.t || !gf.from) return;
  const up = (now - gf.from) / (gf.soft * 1000), down = (gf.until - Date.now()) / (gf.soft * 1000);
  gfLevel(clamp(Math.min(up, down), 0, 1));
}
// it fades out from where it is, then stops — or goes on with something else
function gfFade(secs, why, then = null) {
  gf.no++; clearTimeout(gf.again);
  if (!gf.t || !gf.el || gf.el.paused || !(gf.v > 0)) { gfLog(why); if (gf.el) gf.el.pause(); if (then) then(); else gfOff(); return; }
  gf.out = { at: performance.now(), ms: Math.max(0.05, secs) * 1000, v: gf.v, why, then };
}
// a long fade-out is cut short: something else sounds now, or Stop
function gfCut() {
  const o = gf.out; if (!o || o.then || o.ms - (performance.now() - o.at) <= GF_CUT * 1000) return;
  Object.assign(o, { at: performance.now(), ms: GF_CUT * 1000, v: gf.v });
}
// the silence is over (secs: how long it fades out)
function gfEnd(secs, why = '') {
  if (!gf.who) return;
  if (gf.until - Date.now() < 1200) why = 'faded out at the end of the silence';
  gf.who = null;
  if (gf.until > Date.now()) secs = Math.min(secs, Math.max(GF_CUT, (gf.until - Date.now()) / 1000));      // (a long one ends when the next song starts)
  if (gf.out) gf.out.then = null; else gfFade(secs, why);
  if (gf.out) gfSaid();                  // (the player shows the queue again)
}
function gfOff() {
  clearInterval(gf.timer); gf.timer = null; clearTimeout(gf.again); gf.again = 0;
  Object.assign(gf, { who: null, t: null, out: null, held: false, from: 0, v: 0 }); gf.no++;
  if (gf.el && !unloadConverted(gf.el) && gf.el.getAttribute('src')) { gf.el.removeAttribute('src'); gf.el.load(); }
  gfSaid(); save();
}
// ---- the player's buttons, while it plays ----
function gfToggle() {
  if (!gf.t) gf.held = !gf.held;         // (being chosen: it will not start, or start after all)
  else if (gf.held) { gf.held = false; gf.from = performance.now(); gfLevel(0, true); gf.el.play().catch(() => {}); } else { gf.held = true; gf.el.pause(); }
  gfSaid(); save();
}
function gfNext() { if (!gf.out) { gf.held = false; gfFade(0.5, 'Next', gfPick); } }
// everything that shows what plays
function gfSaid() { showNowPlaying(); updatePlayState(); updateTime(); updateMini(true); renderQueueRows(); lvlSync(); pushRemoteState(true); }
// the Play log: as any other song
function gfLog(how) {
  const t = gf.t, at = gf.at; gf.at = 0; if (!t || !at) return;
  const secs = Math.round((gf.el.currentTime || 0)), d = durations.get(t.path) || gf.d;
  if (secs < 2) return;
  plog(`♪ “${t.name}” · from folder “${gf.src}”, in the silence · ${gfClock(at)}–${gfClock(Date.now())} · played ${fmtTime(secs)}${d ? ` of ${fmtTime(d)}` : ''} — ${how || 'the silence was ended'}`);
}
// the note under the player
function gfNote(left) {
  if (!gfOn() || !(gapUntil > Date.now())) return '';
  return `Music from “${folderName(gf.folder)}”${gf.held ? ' (paused)' : ''} until ${gapWall ? `“${gapWall.name}” plays at ${atLabel(gapUntil)}` : 'the next song plays'}, in ${left}`;
}
// ---- the last of the queue is over, and a song with a set time is still to come: music until then ----
const gfFirst = () => S.queue.filter(t => t.playAt && !t.ff && !t.missing).sort((a, b) => a.playAt - b.playAt)[0] || null;
function gfTrail() {
  const e = S.stopEach ? null : gfFirst();
  return e && gfBefore(e) && e.playAt - Date.now() > GF_MIN * 1000 ? e : null;
}
// will music fill the time from now until its set time?
const gfFills = (e) => !!e && !S.stopEach && !e.missing && e.playAt - Date.now() > GF_MIN * 1000 && !!gfBefore(e);
function gfTrailGo(e) {
  const since = endFirst();
  fillStop(); queueEnded = false;
  if (S.shuffle) shuffleDone = new Set(S.queue);      // (at random: the songs before it have had their turn)
  // (“Clear at end”: the list that has ended goes; what still waits for its set time, or was not found, stays)
  if (S.clearEnd) { S.queue = S.queue.filter(t => (t.playAt && !t.ff) || t.missing); S.current = -1; S.selected = -1; S.shuffleHistory = []; qSel.clear(); }
  // (it goes where it would play without the music: right after the song that has ended — what is still in the queue
  // follows it. When that song is not known, the songs above have had their turn: it is the last)
  const cur = S.queue[S.current], sel = S.queue[S.selected], from = cur || (S.queue.includes(stood) ? stood : null);
  if (!S.shuffle && from !== e) {
    // (others set for the same moment go with it, in the order they stand)
    const go = S.queue.filter(t => t === e || (t !== from && t.playAt && !t.ff && !t.missing && Math.abs(t.playAt - e.playAt) <= 1000));
    S.queue = S.queue.filter(t => !go.includes(t));
    let at = from ? S.queue.indexOf(from) + 1 : S.removePlayed ? 0 : S.queue.includes(since) ? S.queue.indexOf(since) : S.queue.length;
    if (from && from.ff) while (at < S.queue.length && S.queue[at].ff && S.queue[at].ff.g === from.ff.g) at++;
    S.queue.splice(at, 0, ...go); S.current = cur ? S.queue.indexOf(cur) : -1; S.selected = sel ? S.queue.indexOf(sel) : -1;
  }
  gfWaits = e; atWaitFor(e);
}
// (nothing plays now, and nothing is to come but that one) → does it?
function gfTrailNow() { const e = !schedRun && audio.paused ? gfTrail() : null; if (e) gfTrailGo(e); return !!e; }
function gfSwap(old, e) { if (gf.who === old) gf.who = e; if (gfWaits === old) gfWaits = e; if (gfLent && gfLent.e === old) gfLent.e = e; }

// ================= CHOOSING IT =================
// every silence of the queue: [entry, 'wall' (before its set time) | 'wait' (after it)]
function gfAll() {
  const out = [];
  for (const t of S.queue) { if (t.playAt && !t.ff && !t.missing && !t.atPass) out.push([t, 'wall']); if (hasWait(t)) out.push([t, 'wait']); }
  return out;
}
const gfOf = ([t, kind]) => (kind === 'wall' ? gfBefore(t) : gfAfter(t));
// c: '' silent · '*' the default folder · a folder
async function gfSet(list, c, said) {
  if (c === '*' && !fill.folder && !(await fillChoose())) return;
  for (const [t, kind] of list) { if (kind === 'wall') t.gapFill = c; else if (c) t.waitFill = c; else delete t.waitFill; }
  gfChanged();
  const f = c === '*' ? fill.folder : c, what = said || (list[0][1] === 'wall' ? `the silence before “${list[0][0].name}”` : `the wait after “${list[0][0].name}”`);
  toast(f ? `Music from “${folderName(f)}” fills ${what}` : `${what[0].toUpperCase()}${what.slice(1)} stays silent`);
}
function gfChanged() {
  renderQueue(); save(); gfSync();
  // (the queue has ended, and is silent until a set time: the music starts now)
  if (queueEnded) gfTrailNow();
  tlTick(true); renderQueueRows();
}
// “Fill with songs”: the songs below it play until its time
function gfPass(t) {
  const i = S.queue.indexOf(t); if (i < 0) return;
  t.atPass = true;
  if (gapWall === t && gapUntil > Date.now()) { clearGap(); atGoOn(i); }
  else if (i === S.current && audio.paused && !schedRun && !(gapUntil > Date.now())) { const j = nextIndex(true, true); if (j > i) playIndex(j, { autoplay: false }); }      // (paused on it: Play starts the songs below it)
  renderQueue(); save(); tlTick(true);
  toast(`The songs below it play until ${atLabel(t.playAt)}, then “${t.name}” cuts in`);
}
function gfAllItem() {
  const list = gfAll(), on = list.length > 0 && list.every(gfOf), n = list.length, what = n === 1 ? 'the silence in the queue' : `the ${n} silences in the queue`;
  return on ? { label: 'Leave every silence in the queue silent', icon: 'undo', reset: true, action: () => gfSet(list, '', what) }
    : { label: 'Fill every silence in the queue', icon: 'folderOpen', disabled: !n, action: () => gfSet(list, '*', what) };
}
// the menu of one silence
function gfMenu(e, t, kind) {
  const f = gfOf([t, kind]), one = [[t, kind]], def = !!f && f === fill.folder;
  showMenu(e, [
    { label: kind === 'wall' ? `The silence before “${t.name}”` : `The wait after “${t.name}”`, icon: 'hourglass', disabled: true },
    '-',
    { label: fill.folder ? `Fill with music from “${folderName(fill.folder)}”` : 'Fill with music from the default folder…', icon: def ? 'check' : 'folderOpen', hl: def, action: () => gfSet(one, '*') },
    { label: f && !def ? `Music from “${folderName(f)}” — another folder…` : 'Fill from another folder…', icon: f && !def ? 'check' : 'folder', hl: !!f && !def, action: async () => { const x = await api.folder.choose().catch(() => ''); if (x) gfSet(one, x); } },
    kind === 'wall' && atHeld(S.queue.indexOf(t)) && { label: 'Fill with the songs below it', icon: 'list', action: () => gfPass(t) },
    f && { label: 'Leave it silent', icon: 'undo', reset: true, action: () => gfSet(one, '') },
    '-',
    gfAllItem(),
    kind === 'wait' && { label: 'Change the wait…', icon: 'hourglass', action: () => openTiming([t], 'wait') },
    { label: 'Settings…', icon: 'gear', action: () => openSettings('Running unattended') },
  ]);
}
// ---- the rows of the silences in the queue ----
const gfNamed = (f) => `“${esc(folderName(f))}”`;
// while it plays in the silence of t (html) — '': silent
const gfRow = (t) => (gfOn() && gf.who === t ? `“${esc(gf.t.name)}”${gf.held ? ' (paused)' : ''}` : '');
const gfIcon = (t) => (gfOn() && gf.who === t ? (gf.held ? 'pause' : 'note') : 'hourglass');
