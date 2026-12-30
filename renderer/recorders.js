// =====================================================================================================
// RECORDERS 1, 2 AND 3 — three recorders beside the Recorder. Each has its own sound source, volume, format, folder,
// file name, and times at which it records by itself; all of them can record at the same time, also from three
// different sound cards. They share the Recorder's ear (recInput, recCard in app.js) and its way of writing a file
// (recorder.js); each writes its own file.
// =====================================================================================================
const RACK_N = 3;
const RACK_KBPS = [64, 96, 128, 192, 256, 320];
var rackRuns = {};                               // 'rack0|2026-12-26|07:00' → { started | done }: what each time of a day has come to
const rack = Array.from({ length: RACK_N }, (_x, n) => ({ n, cfg: rackClean(null, n), inp: null, inpSource: '', on: false, starting: false, busy: false, plan: null, file: '', frames: 0, rate: 48000,
  peak: 0, peakAt: 0, heardAt: 0, quiet: false, splitAt: 0, freeAt: 0, problem: '', tryAt: 0, fails: 0, saved: null, shown: 0,
  at: 0, away: 0, awayNo: 0, inAt: 0, gap: false, who: null, keep: null }));     // (away …: the sound went away while it records, and it waits for it — recComeBack)
function rackClean(x, n) {
  x = x && typeof x === 'object' ? x : {};
  const seen = new Set(), times = [];
  const time = (e) => { const t = todOf(e && e.t), until = todOf(e && e.until); return t ? { t, until: until !== t ? until : '' } : null; };
  const { error: _no, ...days } = Days.clean(x), own = Days.cleanOwn(x.own, days, time);      // (the days, and own times for each of them: days.js)
  if (!own.length) for (const e of (Array.isArray(x.times) ? x.times : []).map(time)) if (e && !seen.has(e.t)) { seen.add(e.t); times.push(e); }
  const one = (v, list, def) => (v !== undefined && list.includes(+v) ? +v : def);
  return { use: n === 0 || !!x.use,              // (Recorder 1 is always there; 2 and 3 are turned on in Settings › Recording)
    name: recSchedFileClean(x.name), source: String(x.source || REC_PLAYER), sourceName: String(x.sourceName || ''), format: ['mp3', 'wav', 'flac'].includes(x.format) ? x.format : 'mp3',
    kbps: one(x.kbps, RACK_KBPS, 192), mono: !!x.mono, gain: Number.isFinite(+x.gain) && x.gain !== undefined && x.gain !== null ? Math.max(0, Math.min(200, Math.round(+x.gain))) : 100,
    folder: String(x.folder || ''), split: one(x.split, REC_SPLITS, 0), silence: one(x.silence, REC_SILENCES, 60),
    enabled: !!x.enabled, times: times.sort((a, b) => a.t.localeCompare(b.t)), ...days, ...(own.length ? { own } : {}) };
}
const rackName = (u, c = u.cfg) => c.name || `Recorder ${u.n + 1}`;
const rackSave = () => api.setConfig({ recRack: rack.map(u => u.cfg) });
// its times in the shape of a recording schedule: when it is due, and when it is next, are worked out the same way
const rackTime = (e) => ({ ...e, stop: e.until ? 'time' : 'manual', minutes: 60 });
const rackItem = (u, c = u.cfg) => ({ ...c, id: `rack${u.n}`, name: rackName(u, c), times: c.times.map(rackTime), ...(c.own ? { own: c.own.map(rackTime) } : {}) });
function rackRunSet(key, v) {
  rackRuns[key] = v;
  const keep = new Set([ymdOf(new Date()), ymdOf(new Date(Date.now() - 86400000))]);          // (older days are forgotten)
  for (const k of Object.keys(rackRuns)) if (!keep.has(k.split('|')[1])) delete rackRuns[k];
  api.setConfig({ recRackRuns: rackRuns });
}
const rackLog = (u, words) => api.rec.log(`●  ${rackName(u)}: ${words}`);
const rackFileOf = (f) => String(f || '').split(/[\\/]/).pop();
// something went wrong, or was put right: said on the screen and in the schedule log — the same thing only once
function rackSay(u, words, bad, logged) {
  if (bad && u.problem === words) return;
  u.problem = bad ? words : '';
  toast(`${rackName(u)}: ${words}`, bad ? 9000 : 3500); if (!logged) rackLog(u, (bad ? '⚠ ' : '') + words); rackUi();
}

// ---------------- one recorder: listen, record, a new file, stop ----------------
// the source's id at this moment (Windows gives an input another id when it is plugged in elsewhere: found by its name)
// keep: a planned recording that starts again after its input went away — “System default” may be another one now: only that one will do
async function rackSourceId(c, keep) {
  if (keep && c.source === 'default') { const id = await recAgainId(c.source, keep); if (!id) throw new Error(`“${keep.name}” is not connected`); return id; }
  if (c.source === REC_PLAYER || c.source === REC_COMPUTER || c.source === 'default' || c.source.startsWith(REC_CARD)) return c.source;
  const list = await recSources();
  if (list.some(o => o.id === c.source)) return c.source;
  const same = c.sourceName && list.find(o => o.name === c.sourceName);
  return same ? same.id : c.source;
}
function rackPiece(u, d) {
  const now = performance.now(), p = Math.max(d.peak[0], d.peak[1]);
  u.peak = p; u.peakAt = now; if (p > REC_QUIET) u.heardAt = now;
  recPut(u, d.pcm, (pcm) => api.rack.data(u.n, pcm));
}
const rackFill = (u) => { if (u.away) recFill(u, (pcm) => api.rack.data(u.n, pcm)); };
async function rackListen(u) {
  if (u.inp && !u.inp.closed && u.inpSource === u.cfg.source) return;
  await rackLetGo(u);
  const source = u.cfg.source;
  const inp = await recInput(await rackSourceId(u.cfg, u.keep), u.cfg.gain, (d) => rackPiece(u, d), (lost) => { if (u.inp === lost) rackLost(u); });
  Object.assign(u, { inp, inpSource: source, rate: inp.rate, gap: false, peakAt: performance.now(), heardAt: performance.now() });
}
async function rackLetGo(u) { const i = u.inp; u.inp = null; u.inpSource = ''; u.peak = 0; if (i) await i.close(); }
// → '' when it records, else why not
async function rackBegin(u, plan) {
  if (u.on || u.starting) return '';
  u.starting = true; rackUi();
  try {
    const free = await api.rec.free(u.n).catch(() => null);
    if (free !== null && free < REC_MIN_FREE + 200 * 1048576) return `its drive is almost full (${recMb(free)} free)`;      // (a little more than where it stops: it does not start and stop in turn)
    await rackListen(u);
    const r = await api.rack.start(u.n, { name: recFileName(new Date(), rackName(u)), format: u.cfg.format, kbps: u.cfg.kbps, mono: u.cfg.mono, rate: u.rate });
    if (!r || !r.ok) { await rackLetGo(u); return (r && r.error) || 'the file could not be opened'; }
    Object.assign(u, { on: true, at: Date.now(), inAt: Date.now(), away: 0, gap: false, who: null, frames: 0, file: r.file, plan: plan || null, saved: null, problem: '', fails: 0, tryAt: 0, quiet: false, heardAt: performance.now(), peakAt: performance.now(), freeAt: performance.now(), splitAt: recNextFile(u.cfg.split) });
    if (plan) rackRunSet(plan.key, { ...rackRuns[plan.key], started: Date.now() });
    return '';
  } catch (err) { await rackLetGo(u); return recWhy(err); }
  finally { u.starting = false; rackUi(); }
}
// the recording goes on in a new file; nothing is lost between the two
async function rackNextFile(u) {
  rackFill(u);                                   // (it waits for the sound: each file still has its own time)
  u.splitAt = recNextFile(u.cfg.split);
  const r = await api.rack.next(u.n, recFileName(new Date(), rackName(u))).catch(e => ({ error: String((e && e.message) || e) }));
  if (!u.on) return false;
  if (!r || !r.ok) { rackSay(u, `a new file could not be opened — it goes on in the same file (${(r && r.error) || 'unknown problem'})`, true); return false; }
  Object.assign(u, { file: r.file, frames: (r.bytes || 0) / 4 });
  if (r.saved && r.saved.ok) rackLog(u, `saved ${rackFileOf(r.saved.file)} (${recClock(r.saved.secs)}, ${recMb(r.saved.size)}) — it goes on in ${rackFileOf(r.file)}`);
  rackUi();
  return true;
}
const rackOff = (u) => Object.assign(u, { on: false, plan: null, quiet: false, away: 0, awayNo: u.awayNo + 1, gap: false });
// its time is not over: it starts again as soon as it can (one without an end: within an hour)
function rackAgain(u, plan) {
  u.tryAt = recAgainAt(u.at); u.keep = plan ? u.who : null;
  if (plan) rackRunSet(plan.key, { ...rackRuns[plan.key], again: true, till: Date.now() + 3600000 });
}
// stopped and saved. again: its time is not over
async function rackEnd(u, again) {
  if (!u.on) return null;
  const plan = u.plan; rackOff(u);
  if (again) rackAgain(u, plan); else { u.keep = null; if (plan) rackRunSet(plan.key, { done: true }); }
  const r = await api.rack.stop(u.n).catch(e => ({ error: String((e && e.message) || e) }));
  await rackLetGo(u);
  if (r && r.ok) { u.saved = r; rackLog(u, `saved ${rackFileOf(r.file)} (${recClock(r.secs)}, ${recMb(r.size)})`); }
  rackUi();
  return r;
}
// the input went away: it waits for it and goes on in the same file. Not back within a minute: what was recorded is
// saved, and a planned recording is tried again until its end
async function rackLost(u, why = 'the sound input went away') {
  if (!u.on) return rackLetGo(u);
  if (u.away) return;
  const from = u.inAt;
  Object.assign(u, { away: from, gap: true, quiet: false, peak: 0 });
  rackSay(u, `${why} — the recording waits for it`, true);
  const w = await recComeBack(u, { source: u.inpSource, gain: () => u.cfg.gain, onPiece: (d) => rackPiece(u, d), onLost: (lost) => { if (u.inp === lost) rackLost(u); } });
  if (w === 'over') return;
  if (w === 'back') return rackSay(u, `the sound is back after ${recAwayWords(Date.now() - from)} — the recording goes on in the same file`);
  const plan = u.plan; await rackEnd(u, true);
  rackSay(u, `the sound did not come back — what was recorded is saved${plan ? `, and it is tried again${plan.end ? ` until ${hmOf(plan.end)}` : ''}` : ''}`, true);
}
api.rack.onEnded((n, info) => {
  const u = rack[n]; if (!u || !u.on) return;
  const plan = u.plan; rackOff(u); rackAgain(u, plan);
  rackLetGo(u);
  rackSay(u, `the recording stopped: ${(info && info.error) || 'the file could not be written'}${plan ? ' — it is tried again' : ''}`, true);
});

// ---------------- their times ----------------
var rackSec = 0;
async function rackTick(u, second) {
  if (u.busy || u.starting) return;
  u.busy = true;
  try {
    const now = Date.now(), item = rackItem(u);
    if (!u.cfg.use && !u.on) return;
    const all = item.enabled ? recSchedDue([item], now, rackRuns) : [], due = all[all.length - 1] || null;       // (of two that have begun, the one that began last)
    if (u.on) {
      const p = u.plan;
      if (due && (!p || p.key !== due.key)) {              // the next time has come while it records: from here on in a new file
        if (u.inpSource !== u.cfg.source) { await rackEnd(u); return; }                 // (another source was chosen meanwhile: it starts anew, a moment from now)
        if (await rackNextFile(u) || !u.on) { if (p) rackRunSet(p.key, { done: true }); if (u.on) { u.plan = due; rackRunSet(due.key, { started: now }); rackSay(u, `records${due.end ? ` until ${hmOf(due.end)}` : ''}`); } }
        else { if (p) rackRunSet(p.key, { done: true }); u.plan = due; }
        return;
      }
      if (p && p.end && now >= p.end) {
        const r = await rackEnd(u);
        rackSay(u, r && r.ok ? `saved — ${rackFileOf(r.file)} (${fmtTime(Math.round(r.secs))})` : `the recording could not be saved: ${(r && r.error) || 'unknown problem'}`, !(r && r.ok), !!(r && r.ok));
        return;
      }
      if (!second) return;
      const t = performance.now();
      if (u.away) u.heardAt = t;
      else if (t - u.peakAt > 6000) { rackLost(u, 'the sound input stopped answering'); return; }           // (not waited for: its end is still kept)
      const quiet = u.cfg.silence > 0 && t - u.heardAt > u.cfg.silence * 1000;
      if (quiet !== u.quiet) {
        u.quiet = quiet; rackUi();
        if (quiet) { const w = `it records, but no sound has come in for ${recSilenceWords(u.cfg.silence)}`; toast(`${rackName(u)}: ${w}`, 9000); rackLog(u, '⚠ ' + w); }
        else rackLog(u, 'the sound is back');
      }
      if (u.splitAt && now >= u.splitAt && !(p && p.end && p.end - now < 5000)) await rackNextFile(u);
      if (u.on && t - u.freeAt > 10000) {
        u.freeAt = t;
        const free = await api.rec.free(u.n).catch(() => null);
        if (u.on && free !== null && free < REC_MIN_FREE) { await rackEnd(u, true); rackSay(u, `stopped and saved: its drive is almost full (${recMb(free)} free)`, true); }
      }
      return;
    }
    if (due) {
      if (u.tryAt && now < u.tryAt) return;
      const why = await rackBegin(u, due);
      if (why) { u.fails++; u.tryAt = Date.now() + (u.keep ? 5000 : u.fails > 4 ? 60000 : 15000); rackSay(u, `can’t record: ${why} — it is tried again${due.end ? ` until ${hmOf(due.end)}` : ''}`, true); }
      else if (u.on) rackSay(u, `records${due.end ? ` until ${hmOf(due.end)}` : ' — press Stop to end it'}${now - due.start > 90000 ? ` (its time began at ${due.e.t})` : ''}`);
      return;
    }
    u.keep = null;
    if (!second) return;
    // a few seconds before its time the source is opened, so the recording begins on time; otherwise it is let go
    const nx = recSchedNext(item, now), at = nx && nx.today ? todAt(nx.time) : 0;
    if (at && at - now < 10000) { if (!u.inp) await rackListen(u).catch(() => {}); }
    else if (u.inp) await rackLetGo(u);
  } catch (err) { console.error('recorder', u.n + 1, err); } finally { u.busy = false; }
}
setInterval(() => {
  if (!initDone) return;
  const s = Math.floor(Date.now() / 1000), second = s !== rackSec; rackSec = s;
  for (const u of rack) rackTick(u, second);
  if (second) rackUi();
}, 250);

// ---------------- the top bar's button and the window ----------------
const rackFmt = (c) => c.format === 'mp3' ? `MP3 ${c.kbps}${c.mono ? ' mono' : ''}` : `${c.format.toUpperCase()}${c.mono ? ' mono' : ''}`;
var rackSources = [], rackFolders = [];
const rackSourceWords = (c) => { const o = rackSources.find(s => s.id === c.source); return o ? o.words || o.label : c.source === REC_PLAYER ? 'What this player plays' : c.source === REC_COMPUTER ? 'What the default sound card plays' : c.source.startsWith(REC_CARD) ? `What “${c.source.slice(REC_CARD.length)}” plays` : c.sourceName || 'System default'; };
// → [words, is it something to look at]
function rackState(u) {
  if (u.on && u.away) return ['The sound went away: the recording waits for it', true];
  if (u.on) return u.quiet ? ['Records, but no sound comes in', true] : [u.plan && u.plan.end ? `Records until ${hmOf(u.plan.end)}` : 'Records until you press Stop', false];
  if (u.starting) return ['Starting…', false];
  if (u.problem) return [u.problem[0].toUpperCase() + u.problem.slice(1), true];
  const saved = u.saved ? `Saved: ${rackFileOf(u.saved.file)} · ` : '', c = u.cfg;
  if (!Days.all(c).length) return [saved ? saved.slice(0, -3) : 'Ready', false];
  if (!c.enabled) return [saved + 'Its times are off', false];
  const nx = recSchedNext(rackItem(u)), e = nx && Days.entry(c, nx.time, nx.date);
  return [saved + (nx ? `${nx.today ? 'Next ' + nx.time : 'Next: ' + whenText(nx)}${e && e.until ? `–${e.until}` : ''}` : 'Its date is over'), false];
}
function rackUi() {
  const b = $('#rackBtn'); if (!b) return;
  const st = rack.map(rackState), used = rack.filter(u => u.cfg.use);
  b.querySelectorAll('b').forEach((el, n) => { el.hidden = !rack[n].cfg.use; el.className = rack[n].on ? (rack[n].quiet || rack[n].away ? 'on bad' : 'on') : st[n][1] ? 'bad' : ''; });
  b.classList.toggle('any', used.some(u => u.on || st[u.n][1]));
  b.title = `${used.length > 1 ? `Recorders ${used.map(u => u.n + 1).join(', ')} — each with its` : 'Recorder 1 — with its'} own sound card, format, folder and times\n` + used.map(u => `${u.n + 1} · ${rackName(u)}: ${st[u.n][0]}`).join('\n');
  if ($('#rackModal').hidden || $('#rackListView').hidden) return;
  rack.forEach((u, n) => {
    const row = $(`#rackList [data-n="${n}"]`); if (!row) return;
    const set = (sel, v) => { const el = row.querySelector(sel); if (el.textContent !== v) el.textContent = v; return el; };
    row.classList.toggle('on', u.on);
    set('.rack-name', rackName(u));
    const s = set('.rack-state', st[n][0]); s.classList.toggle('bad', st[n][1]); s.title = st[n][0];
    set('.rack-clock', recClock(u.on ? u.frames / u.rate : 0));
    set('.rack-fmt', `${rackSourceWords(u.cfg)} · ${rackFmt(u.cfg)}${u.cfg.split ? ` · ${recSplitWords(u.cfg.split)}` : ''}`);
    set('.rack-in', rackFolders[n] ? `Saves in ${rackFolders[n]}` : '');
    row.querySelector('.rack-fmt').title = `${rackSourceWords(u.cfg)}\n${rackFmt(u.cfg)}\n${rackFolders[n] || ''}`;
    const go = row.querySelector('[data-act="rec"]'), want = u.on ? 'stop' : 'go';
    if (go.dataset.w !== want) { go.dataset.w = want; go.className = u.on ? '' : 'rack-go'; go.innerHTML = u.on ? svg('stop') + '<span>Stop</span>' : svg('rec') + '<span>Record</span>'; go.title = u.on ? 'Stop this recorder and save its file' : 'Start this recorder now'; }
    go.disabled = u.starting;
  });
}
function rackListShow() {
  rackTestOff();
  $('#rackListView').hidden = false; $('#rackEditView').hidden = true; $('#rackTitle').textContent = 'Recorders';
  $('#rackMore').hidden = rack.every(u => u.cfg.use);
  $('#rackList').innerHTML = rack.filter(u => u.cfg.use).map(u => `<div class="rack-row" data-n="${u.n}">
      <span class="rack-no">${u.n + 1}</span>
      <div class="t"><div class="rack-name"></div><div class="sub rack-state"></div><div class="sub rack-fmt"></div><div class="sub rack-in"></div></div>
      <span class="rack-clock"></span>
      <button data-act="rec"></button>
      <button class="icon-btn small" data-act="open" title="Open the folder of its recordings">${icon('folderOpen')}</button>
      <button class="icon-btn small" data-act="set" title="Its settings: sound card, format, folder and times">${icon('gear')}</button>
      <div class="rec-bar rack-lv" title="How loud the sound is (while it records)"><i></i></div>
    </div>`).join('');
  rackUi();
  recSources().then(l => { rackSources = l; rackUi(); });
  api.rack.info().then(l => { rackFolders = l.map(x => x.folder); rackUi(); }).catch(() => {});
}
function openRack() { rackListShow(); openModal('#rackModal'); }
$('#rackBtn').onclick = openRack;
$('#rackList').addEventListener('click', async (e) => {
  const row = e.target.closest('.rack-row'), b = e.target.closest('[data-act]'); if (!row || !b) return;
  const u = rack[+row.dataset.n];
  if (b.dataset.act === 'open') return api.rack.open(u.n);
  if (b.dataset.act === 'set') { const go = () => { openRack(); rackEdit(u.n); }; if (lockOk(go)) rackEdit(u.n); return; }
  if (!u.on) {
    u.problem = ''; u.keep = null;
    const why = await rackBegin(u, null);
    if (why) rackSay(u, `can’t record: ${why}`, true); else if (u.on) rackSay(u, `records — ${rackFileOf(u.file)}`);
    return;
  }
  const plan = u.plan;
  if (!(await api.confirm({ message: `Stop “${rackName(u)}” and save its recording?`, detail: `${rackFileOf(u.file)} — ${recClock(u.frames / u.rate)} recorded.${plan ? ' It was started by its times: it does not start again for this one.' : ''}`, ok: 'Stop and save' }))) return;
  if (!u.on) return;
  const r = await rackEnd(u);
  rackSay(u, r && r.ok ? `saved — ${rackFileOf(r.file)} (${fmtTime(Math.round(r.secs))}, ${recMb(r.size)})` : `the recording could not be saved: ${(r && r.error) || 'unknown problem'}`, !(r && r.ok), !!(r && r.ok));
});
const rackPos = (p) => (p > 0.001 ? Math.max(0, Math.min(1, (20 * Math.log10(p) + 60) / 60)) : 0);           // (−60 dB … 0 dB)
function rackBar(el, pos) { el.style.width = (pos * 100).toFixed(1) + '%'; el.className = pos > 0.98 ? 'clip' : pos > 0.85 ? 'hot' : ''; }
setInterval(() => {
  if ($('#rackModal').hidden) { if (rackTest || rackTestWant) rackTestOff(); return; }
  const now = performance.now();
  if (!$('#rackListView').hidden) for (const u of rack) {
    const bar = $(`#rackList [data-n="${u.n}"] .rack-lv i`); if (!bar) continue;
    u.shown = Math.max(u.on && now - u.peakAt < 400 ? rackPos(u.peak) : 0, u.shown - 0.04); rackBar(bar, u.shown);
  } else { rackTestShown = Math.max(rackTest && now - rackTest.at < 400 ? rackPos(rackTest.peak) : 0, rackTestShown - 0.04); rackBar($('#rkLevel'), rackTestShown); }
}, 60);

// ---------------- one recorder's settings ----------------
var rk = null;                                   // { n, c: its settings while they are edited, folder }
// the chosen source is listened to while the settings are open: its level shows that it is the right one
var rackTest = null, rackTestWant = '', rackTestShown = 0, rackTestNo = 0;
function rackTestOff() { rackTestWant = ''; rackTestNo++; const t = rackTest; rackTest = null; if (t) t.inp.close(); }
async function rackTestOn() {
  if (!rk) return;
  rackTestOff();
  const no = rackTestNo, source = rackTestWant = rk.c.source, note = $('#rkSourceState');
  note.textContent = 'Listening…'; note.classList.remove('bad');
  try {
    const t = { inp: null, peak: 0, at: 0 };
    const inp = await recInput(await rackSourceId(rk.c), rk.c.gain, (d) => { t.peak = Math.max(d.peak[0], d.peak[1]); t.at = performance.now(); }, () => { if (rackTest === t) { rackTest = null; note.textContent = 'This source went away'; note.classList.add('bad'); } });
    if (no !== rackTestNo || !rk || rk.c.source !== source || $('#rackModal').hidden) { inp.close(); return; }
    t.inp = inp; rackTest = t; note.textContent = 'The bar moves when sound comes in';
  } catch (err) { if (no === rackTestNo) { note.textContent = recWhy(err); note.classList.add('bad'); } }
}
async function rackFillSources() {
  rackSources = await recSources(); if (!rk) return;
  $('#rkSource').innerHTML = recOptions(rackSources, rk.c.source, rk.c.sourceName); $('#rkSource').value = rk.c.source;
}
function rackEdit(n) {
  const u = rack[n];
  rk = { n, c: JSON.parse(JSON.stringify(u.cfg)), folder: rackFolders[n] || '' };
  $('#rackListView').hidden = true; $('#rackEditView').hidden = false; $('#rackTitle').textContent = `Recorder ${n + 1}`;
  const c = rk.c;
  $('#rkName').value = c.name; $('#rkName').placeholder = `Recorder ${n + 1}`; $('#rkFormat').value = c.format; $('#rkKbps').value = String(c.kbps); $('#rkMono').checked = c.mono; $('#rkGain').value = String(c.gain);
  $('#rkSplit').value = String(c.split); $('#rkSilence').value = String(c.silence); $('#rkOn').checked = c.enabled;
  $('#rkProblem').hidden = true;
  $('#rkSource').innerHTML = recOptions(rackSources, c.source, c.sourceName); $('#rkSource').value = c.source;
  rackFillSources(); rkPick.open(c);
  api.rack.info().then(l => { rackFolders = l.map(x => x.folder); if (rk && rk.n === n && !rk.folder) { rk.folder = rackFolders[n]; rackEditShow(); } }).catch(() => {});
  rackEditShow(); rackTestOn();
  openModal('#rackModal');
}
function rackEditShow() {
  if (!rk) return;
  const c = rk.c, u = rack[rk.n];
  $('#rkTimes').innerHTML = c.times.map((e, i) => `<div class="rk-time" data-i="${i}"><label>from <span class="t-box"><span class="t-hms" aria-hidden="true"><i>HH</i><i>MM</i><i>SS</i></span><input type="time" step="1" data-k="t" value="${esc(e.t)}" title="Hours : minutes : seconds"></span></label><label>to <span class="t-box"><span class="t-hms" aria-hidden="true"><i>HH</i><i>MM</i><i>SS</i></span><input type="time" step="1" data-k="until" value="${esc(e.until)}" title="Hours : minutes. Empty: it records until you press Stop"></span></label><span class="sub">${esc(rackSpanWords(e))}</span><button class="icon-btn small" data-act="del" title="Take this time out">${icon('x')}</button></div>`).join('');
  rackEditNotes();
  $('#rkWhen').hidden = !c.enabled;
  $('#rkFolder').textContent = c.folder || rk.folder || rackFolders[rk.n] || '';
  $('#rkRunning').hidden = !u.on;
}
const rackSpanWords = (e) => {
  if (!HM.test(e.t)) return '';
  if (!HM.test(e.until) || e.until === e.t) return 'until you press Stop';
  let d = todSecs(e.until) - todSecs(e.t); const next = d <= 0; if (next) d += 86400;
  const h = Math.floor(d / 3600), m = Math.floor(d % 3600 / 60), s = d % 60;
  return [h && h + ' h', m && m + ' min', s && s + ' s'].filter(Boolean).join(' ') + (next ? ', until the next day' : '');
};
function rackEditNotes() {
  const c = rk.c, u = rack[rk.n];
  $('#rkKbpsRow').hidden = c.format !== 'mp3';
  $('#rkGainNum').textContent = c.gain + '%'; $('#rkGain').style.setProperty('--p', (c.gain / 2) + '%');
  $('#rkFile').textContent = `${recFileName(new Date(), recSchedFileClean($('#rkName').value) || `Recorder ${u.n + 1}`)}.${c.format} — one hour is about ${recMb(recPerHour(c))}`;
}
// what is wrong with its times, or ''
function rackWrong(c) {
  if (!c.enabled) return '';
  if (!Days.all(c).length) return 'Add the time it starts, or take the tick off “Record by itself”.';
  const spans = [], it = { id: 'x', ...rackItem(rack[rk.n], c) };
  const end = Days.last(c) ? null : Days.add(new Date(), 9);          // (its real days: all that are to come — of one that goes on, nine)
  for (const d of Days.next(it, new Date())) { if (end && d >= end) break; for (const e of Days.on(it, d)) spans.push({ ...recSchedOcc(it, e, d), day: Days.hasOwn(c) ? Days.name(Days.kind(c) === 'dates' ? ymdOf(d) : String(d.getDay())) + ' ' : '' }); }
  spans.sort((a, b) => a.start - b.start);
  for (let i = 1; i < spans.length; i++) if (spans[i - 1].end > spans[i].start) return `${spans[i - 1].day}${spans[i - 1].e.t}–${spans[i - 1].e.until} runs into ${spans[i].day}${spans[i].e.t}. One recorder makes one recording at a time: use another recorder for one of them.`;
  return '';
}
$('#rkName').addEventListener('input', rackEditNotes);
$('#rkSource').addEventListener('change', (e) => { const o = rackSources.find(s => s.id === e.target.value); rk.c.source = e.target.value; rk.c.sourceName = o ? o.name : ''; rackTestOn(); });
$('#rkRefresh').onclick = async () => { await rackFillSources(); rackTestOn(); };
$('#rkGain').addEventListener('input', (e) => { rk.c.gain = +e.target.value; if (rackTest) rackTest.inp.setGain(rk.c.gain); rackEditNotes(); });
$('#rkGain').addEventListener('dblclick', (e) => { e.target.value = '100'; rk.c.gain = 100; if (rackTest) rackTest.inp.setGain(100); rackEditNotes(); });
$('#rkFormat').addEventListener('change', (e) => { rk.c.format = e.target.value; rackEditNotes(); });
$('#rkKbps').addEventListener('change', (e) => { rk.c.kbps = +e.target.value; rackEditNotes(); });
$('#rkMono').addEventListener('change', (e) => { rk.c.mono = e.target.checked; rackEditNotes(); });
$('#rkOpen').onclick = () => api.rack.open(rk.n, rk.c.folder);
$('#rkChoose').onclick = async () => { const f = await api.rack.choose(rk.c.folder || rk.folder).catch(() => ''); if (f && rk) { rk.c.folder = f; rackEditShow(); } };
$('#rkOn').addEventListener('change', (e) => { rk.c.enabled = e.target.checked; if (rk.c.enabled && !rk.c.times.length && !rkPick.own()) rackAddTime(); rackEditShow(); });
$('#rkTimes').addEventListener('input', (e) => {
  const row = e.target.closest('.rk-time'), k = e.target.dataset.k; if (!row || !k) return;
  const t = rk.c.times[+row.dataset.i]; t[k] = todOf(e.target.value); row.querySelector('.sub').textContent = rackSpanWords(t); $('#rkProblem').hidden = true;
});
$('#rkTimes').addEventListener('click', (e) => { if (!e.target.closest('[data-act="del"]')) return; rk.c.times.splice(+e.target.closest('.rk-time').dataset.i, 1); rackEditShow(); });
// a new row: an hour that begins where the last one ends (the first: the next full hour)
function rackAddTime() {
  const last = rk.c.times[rk.c.times.length - 1], from = last && HM.test(last.until) ? last.until : `${String((new Date().getHours() + 1) % 24).padStart(2, '0')}:00`;
  rk.c.times.push({ t: from, until: `${String((+from.slice(0, 2) + 1) % 24).padStart(2, '0')}${from.slice(2)}` });
}
$('#rkAdd').onclick = () => { rackAddTime(); rackEditShow(); };
const rkPick = dayPicker('rk', { today: false, week: [1, 2, 3, 4, 5], untilTip: 'It stops at this time and is saved (empty: it records until you press Stop)',
  usual: () => (rk ? rk.c.times : []).filter(e => e.t).map(e => ({ t: e.t, until: e.until || '' })), setUsual: (l) => { if (rk) rk.c.times = l; }, empty: () => '07:00', typed: () => { $('#rkProblem').hidden = true; },
  changed: (own) => { $('#rkTimesPart').hidden = own; $('#rkOwnNote').hidden = !own; $('#rkProblem').hidden = true; if (rk) rackEditShow(); } });
$('#rkSplit').addEventListener('change', (e) => { rk.c.split = +e.target.value; });
$('#rkSilence').addEventListener('change', (e) => { rk.c.silence = +e.target.value; });
$('#rkCancel').onclick = () => { rk = null; rackListShow(); };
$('#rkSave').onclick = () => {
  if (!rk) return;
  const u = rack[rk.n], say = (w) => { $('#rkProblem').textContent = w; $('#rkProblem').hidden = !w; if (w) $('#rkProblem').scrollIntoView({ block: 'nearest' }); return !!w; };
  const { error, times: all, ...days } = rkPick.pack(), own = !!days.own;
  if (all) rk.c.times = all;
  if (rk.c.enabled && error) return say(error + '.');
  if (rk.c.enabled && !own && rk.c.times.some(e => !HM.test(e.t))) return say('Type the time it starts in every row, or take the row out.');
  if (rk.c.enabled && !own && new Set(rk.c.times.map(e => e.t)).size < rk.c.times.length) return say('Two rows start at the same time.');
  const { repeat: _r, date: _d, days: _w, dates: _l, from: _f, to: _t, own: _o, ...rest } = rk.c;
  const c = rackClean({ ...rest, ...(error ? { repeat: _r, date: _d, days: _w, dates: _l, from: _f, to: _t, own: _o } : days), name: $('#rkName').value }, rk.n);      // (days not finished while its times are off: as they were)
  if (say(rackWrong(c))) return;
  u.cfg = c; u.tryAt = 0; u.fails = 0; if (!u.on) u.problem = '';
  if (u.on) {
    if (u.inp && u.inpSource === c.source) u.inp.setGain(c.gain);
    u.splitAt = recNextFile(c.split);
    // (the time it is recording for now may have been given another end)
    if (u.plan) { const [, day, t] = u.plan.key.split('|'), e = Days.entry(rackItem(u), t, day); if (e) u.plan.end = recSchedOcc({ id: `rack${u.n}` }, e, new Date(day + 'T12:00:00')).end; }
  }
  rackSave(); rk = null;
  toast(`${rackName(u)}: saved${u.on ? ' — source, format and folder count from its next recording' : ''}`);
  rackListShow();
};
// Settings › Recording: Recorder 2 and Recorder 3 on or off (their settings are kept)
function rackUseShow() { for (const u of rack.slice(1)) $(`#rackUse${u.n + 1}`).checked = u.cfg.use; }
for (const u of rack.slice(1)) $(`#rackUse${u.n + 1}`).addEventListener('change', (e) => {
  if (!e.target.checked && u.on) { e.target.checked = true; return toast(`${rackName(u)} is recording now — stop it first`); }
  u.cfg.use = e.target.checked; u.problem = ''; if (!u.cfg.use) rackLetGo(u);
  rackSave(); if (!$('#rackListView').hidden) rackListShow(); rackUi();
  toast(`Recorder ${u.n + 1}: ${u.cfg.use ? 'on — open it with “REC” in the top bar' : 'off'}`);
});
$('#rackMore').onclick = () => { closeModals(); openSettings('Recording'); };
$('#rackSetOpen').onclick = () => { if (settingsWin && !settingsWin.closed) settingsWin.close(); window.focus(); openRack(); };
// (called when the saved settings are in: initOptions)
function initRack(cfg) {
  const l = Array.isArray(cfg.recRack) ? cfg.recRack : [];
  for (const u of rack) u.cfg = rackClean(l[u.n], u.n);
  rackRuns = cfg.recRackRuns && typeof cfg.recRackRuns === 'object' ? cfg.recRackRuns : {};
  rackUseShow(); rackUi();
}
