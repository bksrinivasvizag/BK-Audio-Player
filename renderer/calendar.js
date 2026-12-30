// ================= SCHEDULE CALENDAR: every schedule and planned recording, by week or by month =================
// It shows what the Scheduler, the recording schedules, Recorders 1–3 and the songs with a set time will do (and, for
// the days before, what was planned). Nothing is kept here but the view: a double-click opens the same editors as the
// Scheduler does, and Skip is the same as in “Coming up”.
'use strict';

const CAL_KINDS = { sched: 'Schedule', side: 'Schedule on another sound card', rec: 'Recording', timed: 'Song with a set time' };
const CAL_HOUR = 44, CAL_MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const cal = { kind: 'week', day: new Date(), show: 'all', list: [], scrolled: false };
const calOpen = () => !$('#calModal').hidden;
const calDay = (d, n = 0) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const calMonday = (d) => calDay(d, -((d.getDay() + 6) % 7));
const calHm = (ms) => { const d = new Date(ms); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
const calAt = (day, t) => todAt(t, day);
const calFrom = (e) => e.fin ? calHm(e.start) : e.t;      // (as it was typed, with its seconds — “ends at”: the start that is worked out)
const calSchedName = (it) => it.name || (it.rotation && it.rotation.folderName) || (it.songs && it.songs[0] && it.songs[0].name) || 'Schedule';

// everything that starts on the days from … to (both included): { kind, id, name, start, end, sure, t, date, skipped }
function calEvents(from, to) {
  const out = [], want = (id, kind) => cal.show === 'all' || cal.show === id || cal.show === kind;
  const days = []; for (let d = calDay(from); d <= to; d = calDay(d, 1)) days.push(d);
  for (const it of (SCHED && SCHED.items) || []) {
    if (!want(it.id, 'songs') || (it.enabled === false && cal.show !== it.id)) continue;
    const kind = isMainCard(it.card || 'main') ? 'sched' : 'side', skipped = new Set(it.skipped || []);
    for (const day of days) {
      const date = ymdOf(day);
      if (!(it.repeat === 'daily' || (it.repeat === 'date' ? it.date === date : (it.days || []).includes(day.getDay())))) continue;
      for (const t of it.times || []) {
        const L = schedTimeLen(it, t), fin = (it.finish || []).includes(t), at = calAt(day, t);
        const start = fin ? at - L.m * 60000 : at;
        out.push({ kind, id: it.id, name: calSchedName(it), start, end: start + L.m * 60000, sure: L.sure, t, till: fin ? t : (it.ends || {})[t] || '', date, fin, skipped: skipped.has(`${date} ${t}`), off: it.enabled === false || !SCHED.on, it });
      }
    }
  }
  const recs = (typeof recScheds === 'undefined' ? [] : recScheds).map(it => ({ it, id: it.id, name: it.name || 'Scheduled recording', off: !SCHED || !SCHED.on }));
  for (const u of rack) if (u.cfg.use) recs.push({ it: rackItem(u), id: `rack${u.n}`, rack: u.n, name: rackName(u) });
  for (const r of recs) {
    if (!want(r.id, 'recs') || (!r.it.enabled && cal.show !== r.id)) continue;
    for (const day of days) if (recSchedDay(r.it, day)) for (const e of r.it.times) {
      const o = recSchedOcc(r.it, e, day);
      out.push({ kind: 'rec', id: r.id, rack: r.rack, name: r.name, start: o.start, end: o.end || o.start + 3600000, sure: !!o.end, t: e.t, till: e.stop === 'time' ? e.until : '', date: ymdOf(day), off: r.off || !r.it.enabled, it: r.it });
    }
  }
  if (cal.show === 'all' || cal.show === 'songs') for (const t of S.queue) if (t.playAt && !t.ff && t.playAt >= +from && t.playAt < +calDay(to, 1)) {
    const secs = durations.get(t.path) || 240;
    out.push({ kind: 'timed', id: '', name: t.name, start: t.playAt, end: t.playAt + secs * 1000, sure: durations.has(t.path), t: todOf(atHms(new Date(t.playAt))), date: ymdOf(new Date(t.playAt)), track: t });
  }
  return out.sort((a, b) => a.start - b.start || a.end - b.end);
}
function calTip(e) {
  const span = `${hmShow(calFrom(e))} – ${e.sure ? '' : 'about '}${hmShow(e.till || calHm(e.end))}`;
  return `${e.name}\n${span}${e.fin ? ' (it ends at its time)' : ''}\n${CAL_KINDS[e.kind]}${e.rack !== undefined ? ` — recorder ${e.rack + 1}` : ''}${e.skipped ? '\nSkipped: it does not start this time' : ''}${e.off ? '\nIt is off: it does not start' : ''}${e.track ? '' : '\nDouble-click to change it'}`;
}
const calCls = (e, now) => `cal-ev k-${e.kind}${e.end < now ? ' over' : ''}${e.skipped ? ' skipped' : ''}${e.off ? ' off' : ''}`;

function calRender() {
  if (!calOpen()) return;
  const now = Date.now(), today = ymdOf(new Date());
  $('#calKind').querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.k === cal.kind));
  $('#calGo').value = ymdOf(cal.day);
  const items = (SCHED && SCHED.items) || [];
  // which are shown
  const opt = (v, w) => `<option value="${esc(v)}">${esc(w)}</option>`;
  const names = items.map(it => [it.id, calSchedName(it) + (it.enabled === false ? ' (off)' : '')]);
  const recs = [...recScheds.map(it => [it.id, (it.name || 'Scheduled recording') + (it.enabled ? '' : ' (off)')]), ...rack.filter(u => u.cfg.use && u.cfg.times.length).map(u => [`rack${u.n}`, rackName(u)])];
  $('#calShow').innerHTML = opt('all', 'Everything') + opt('songs', 'Songs only') + opt('recs', 'Recordings only')
    + (names.length ? `<optgroup label="Only this schedule">${names.map(x => opt(...x)).join('')}</optgroup>` : '') + (recs.length ? `<optgroup label="Only this recording">${recs.map(x => opt(...x)).join('')}</optgroup>` : '');
  $('#calShow').value = cal.show;
  if ($('#calShow').selectedIndex < 0) { cal.show = 'all'; $('#calShow').value = 'all'; }
  $('#calOff').hidden = !SCHED || SCHED.on;
  const g = $('#calGrid');
  if (cal.kind === 'week') {
    const a = calMonday(cal.day), b = calDay(a, 6);
    $('#calTitle').textContent = a.getMonth() === b.getMonth() ? `${a.getDate()} – ${b.getDate()} ${CAL_MONTHS[b.getMonth()]} ${b.getFullYear()}` : `${a.getDate()} ${CAL_MONTHS[a.getMonth()].slice(0, 3)} – ${b.getDate()} ${CAL_MONTHS[b.getMonth()].slice(0, 3)} ${b.getFullYear()}`;
    const evs = cal.list = calEvents(calDay(a, -1), b);
    const y = (ms) => ms / 3600000 * CAL_HOUR;
    let heads = '<span></span>', cols = `<div class="cal-hours">${Array.from({ length: 24 }, (_x, h) => `<span style="top:${h * CAL_HOUR}px">${h ? esc(hmShow(`${String(h).padStart(2, '0')}:00`)) : ''}</span>`).join('')}</div>`;
    for (let i = 0; i < 7; i++) {
      const d = calDay(a, i), d0 = +d, d1 = +calDay(d, 1), date = ymdOf(d);
      heads += `<button class="cal-dh${date === today ? ' today' : ''}" data-date="${date}" title="This day in the month">${DAYS[d.getDay()]} <b>${d.getDate()}</b></button>`;
      // (blocks that meet lie side by side)
      const day = evs.map((e, k) => ({ e, k, a: Math.max(e.start, d0), b: Math.min(e.end, d1) })).filter(x => x.b > x.a);
      let group = [], until = 0; const lanes = [];
      const close = () => { for (const x of group) x.n = lanes.length; group = []; lanes.length = 0; };
      for (const x of day) {
        const end = Math.max(x.b, x.a + 16 / CAL_HOUR * 3600000);               // (as tall as it is drawn)
        if (x.a >= until) close();
        let l = lanes.findIndex(v => v <= x.a); if (l < 0) l = lanes.length;
        lanes[l] = end; x.l = l; group.push(x); until = Math.max(until, end);
      }
      close();
      cols += `<div class="cal-col${date === today ? ' today' : ''}" data-date="${date}">` + day.map(x => {
        const h = Math.max(15, y(x.b - x.a) - 1), w = 100 / x.n;
        return `<div class="${calCls(x.e, now)}${h < 30 ? ' one' : ''}" data-k="${x.k}" title="${esc(calTip(x.e))}" style="top:${y(x.a - d0)}px;height:${h}px;left:${x.l * w}%;width:calc(${w}% - 2px)"><b>${esc(hmShow(calFrom(x.e)))}</b> <span>${esc(x.e.name)}</span></div>`;
      }).join('') + (date === today ? `<i class="cal-now" style="top:${y(now - d0)}px"></i>` : '') + '</div>';
    }
    const old = g.querySelector('.cal-scroll'), top = old ? old.scrollTop : 0;
    g.innerHTML = `<div class="cal-week"><div class="cal-heads">${heads}</div><div class="cal-scroll"><div class="cal-cols" style="height:${24 * CAL_HOUR}px">${cols}</div></div></div>`;
    const sc = g.querySelector('.cal-scroll');
    if (cal.scrolled) sc.scrollTop = top;
    else {      // (at first: a little before now — in another week, before the first of its times)
      const inWeek = now >= +a && now < +calDay(b, 1), first = Math.min(...evs.filter(e => e.start >= +a).map(e => { const d = new Date(e.start); return d.getHours() + d.getMinutes() / 60; }), 7);
      sc.scrollTop = Math.max(0, (inWeek ? new Date().getHours() - 1.5 : first - .5) * CAL_HOUR); cal.scrolled = true;
    }
  } else {
    const m = new Date(cal.day.getFullYear(), cal.day.getMonth(), 1), a = calMonday(m), rows = Math.ceil(((m.getDay() + 6) % 7 + new Date(m.getFullYear(), m.getMonth() + 1, 0).getDate()) / 7);
    $('#calTitle').textContent = `${CAL_MONTHS[m.getMonth()]} ${m.getFullYear()}`;
    const evs = cal.list = calEvents(a, calDay(a, rows * 7 - 1)), room = Math.max(1, Math.floor(((g.clientHeight - 24) / rows - 22) / 17));
    const by = new Map(); evs.forEach((e, k) => { (by.get(e.date) || by.set(e.date, []).get(e.date)).push([e, k]); });
    let cells = '';
    for (let i = 0; i < rows * 7; i++) {
      const d = calDay(a, i), date = ymdOf(d);
      // (a schedule with many times on a day is one line: 06:00 ×16)
      const lines = new Map();
      for (const [e, k] of by.get(date) || []) { const id = e.id || `t${k}`, l = lines.get(id); if (l) { l.n++; if (l.e.skipped && !e.skipped) { l.e = e; l.k = k; } if (e.end > l.last) l.last = e.end; } else lines.set(id, { e, k, n: 1, last: e.end }); }
      const all = [...lines.values()], few = all.length > room ? all.slice(0, Math.max(0, room - 1)) : all;
      cells += `<div class="cal-cell${d.getMonth() === m.getMonth() ? '' : ' out'}${date === today ? ' today' : ''}" data-date="${date}"><button class="cal-dn" title="This week">${d.getDate()}</button>`
        + few.map(l => `<div class="${calCls({ ...l.e, end: l.last }, now)} line" data-k="${l.k}" title="${esc(calTip(l.e))}${l.n > 1 ? `\n${l.n} times on this day` : ''}"><b>${esc(hmShow(calFrom(l.e)))}${l.n > 1 ? ` ×${l.n}` : ''}</b> <span>${esc(l.e.name)}</span></div>`).join('')
        + (all.length > few.length ? `<button class="cal-more" title="Show the week">+${all.length - few.length} more</button>` : '') + '</div>';
    }
    g.innerHTML = `<div class="cal-month"><div class="cal-mh">${[1, 2, 3, 4, 5, 6, 0].map(d => `<span>${DAYS[d]}</span>`).join('')}</div><div class="cal-cells" style="grid-template-rows:repeat(${rows},minmax(0,1fr))">${cells}</div></div>`;
  }
}
async function openCalendar() {
  if (!lockOk(openCalendar)) return;
  closeModals();
  openModal('#calModal'); cal.scrolled = false;
  calRender();
  await loadSchedules();
  cal.scrolled = false; calRender();
}
function calMove(n) { cal.day = cal.kind === 'week' ? calDay(cal.day, n * 7) : new Date(cal.day.getFullYear(), cal.day.getMonth() + n, 1); cal.scrolled = cal.kind === 'week' && cal.scrolled; calRender(); }
function calKind(k, day) { cal.kind = k; if (day) cal.day = day; cal.scrolled = false; api.setConfig({ calView: k }); calRender(); }

// ---- change, add: the Scheduler's own editors; Save or Cancel there comes back to the calendar ----
async function calEdit(e) {
  if (e.track) { toast(`“${e.name}” is a song of the queue: right-click it there to change its time`); return; }
  if (e.rack !== undefined) { closeModals(); openRack(); rackEdit(e.rack); return; }
  if (e.kind === 'rec') { const it = recScheds.find(x => x.id === e.id); if (!it) return; closeModals(); openModal('#schedModal'); editRecSched(it); }
  else { const it = SCHED.items.find(x => x.id === e.id); if (!it) return; closeModals(); openModal('#schedModal'); editSchedule(it); }
  calBack = true;
}
function calNew(date, t, rec) {
  const today = ymdOf(new Date());
  if (date && (date < today || (t && calAt(new Date(date + 'T12:00:00'), t) < Date.now()))) { toast('That time is over — choose one that is still to come'); return; }
  closeModals(); openModal('#schedModal');
  if (rec) {
    editRecSched(null);
    if (date) { rsItem.ui = date === today ? 'today' : 'date'; rsItem.date = date; $('#rsDate').value = date; if (t) rsItem.times = [{ t, stop: 'minutes', minutes: 60, until: '' }]; renderRecSchedEditor(); }
  } else {
    editSchedule(null);
    if (date) { seItem.ui = date === today ? 'today' : 'date'; seItem.date = date; $('#seDate').value = date; if (t) { seItem.times = [t]; $('#seTime').value = t; } renderEditor(); }
  }
  calBack = true;
}
// where the mouse is: { date, t } — in the week to the quarter of an hour
function calPlace(ev) {
  const col = ev.target.closest('.cal-col'), cell = ev.target.closest('.cal-cell');
  if (cell) return { date: cell.dataset.date, t: '' };
  if (!col) return null;
  const q = clamp(Math.floor((ev.clientY - col.getBoundingClientRect().top) / CAL_HOUR * 4), 0, 95);
  return { date: col.dataset.date, t: `${String(Math.floor(q / 4)).padStart(2, '0')}:${String(q % 4 * 15).padStart(2, '0')}` };
}
const calOf = (ev) => { const b = ev.target.closest('.cal-ev'); return b ? cal.list[+b.dataset.k] : null; };
$('#calGrid').addEventListener('dblclick', (ev) => {
  const e = calOf(ev); if (e) { calEdit(e); return; }
  if (ev.target.closest('button')) return;
  const p = calPlace(ev); if (p) calNew(p.date, p.t);
});
$('#calGrid').addEventListener('click', (ev) => {
  const day = (el) => new Date(el.closest('[data-date]').dataset.date + 'T12:00:00');
  if (ev.target.closest('.cal-dn,.cal-more')) calKind('week', day(ev.target));
  else if (ev.target.closest('.cal-dh')) calKind('month', day(ev.target));
});
$('#calGrid').addEventListener('contextmenu', (ev) => {
  const e = calOf(ev), p = calPlace(ev);
  if (!e && !p) return;
  const done = (r) => { if (r && (r.msg || r.error)) toast(r.msg || r.error); loadSchedules(); };
  const items = [];
  if (e) {
    items.push({ label: e.track ? 'A song of the queue' : 'Edit…', icon: 'edit', disabled: !!e.track, action: () => calEdit(e) });
    if (e.kind === 'sched' || e.kind === 'side') {
      items.push({ label: 'Play it now', icon: 'playSmall', action: () => api.sched.runNow(e.id) });
      if (e.end > Date.now() && !e.off) items.push('-', ...(e.skipped
        ? [{ label: `Play it at ${hmShow(e.t)} after all`, icon: 'refresh', action: async () => done(await api.sched.unskip(e.id, e.date, e.t).catch(() => null)) }]
        : [{ label: `Skip this time (${hmShow(e.t)} only)`, icon: 'next', action: async () => done(await api.sched.skip(e.id, e.date, e.t, false).catch(() => null)) },
          e.it.times.length > 1 && { label: 'Skip all its times on this day', icon: 'x', action: async () => done(await api.sched.skip(e.id, e.date, e.t, true).catch(() => null)) }]));
    }
    if (e.id) items.push('-', cal.show === e.id ? { label: 'Show everything again', icon: 'list', action: () => { cal.show = 'all'; calRender(); } } : { label: 'Show only this one', icon: 'list', action: () => { cal.show = e.id; calRender(); } });
  } else {
    const at = `${p.t ? ` at ${hmShow(p.t)}` : ''}`;
    items.push({ label: `New schedule${at}…`, icon: 'plus', action: () => calNew(p.date, p.t) }, { label: `New recording${at}…`, icon: 'rec', action: () => calNew(p.date, p.t, true) });
    if (cal.show !== 'all') items.push('-', { label: 'Show everything again', icon: 'list', action: () => { cal.show = 'all'; calRender(); } });
  }
  showMenu(ev, items);
});
$('#calPrev').onclick = () => calMove(-1);
$('#calNext').onclick = () => calMove(1);
$('#calToday').onclick = () => { cal.day = new Date(); cal.scrolled = false; calRender(); };
$('#calNew').onclick = () => calNew('', '');
$('#calGo').addEventListener('change', (e) => { const d = new Date(e.target.value + 'T12:00:00'); if (!isNaN(d)) { cal.day = d; cal.scrolled = false; calRender(); } });
$('#calShow').addEventListener('change', (e) => { cal.show = e.target.value; calRender(); });
$('#calKind').addEventListener('click', (e) => { const b = e.target.closest('[data-k]'); if (b) calKind(b.dataset.k); });
$('#schedCalBtn').onclick = openCalendar;
setInterval(() => { if (calOpen() && document.visibilityState === 'visible') calRender(); }, 30000);
window.addEventListener('resize', () => { if (calOpen()) calRender(); });
function initCalendar(cfg) { cal.kind = cfg.calView === 'month' ? 'month' : 'week'; }
