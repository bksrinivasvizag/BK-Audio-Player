// BK Audio Player — THE DAYS AND TIMES OF A SCHEDULE. One set of rules and words for the Scheduler (scheduler.js, in the
// main process), the recording schedules (app.js) and Recorders 1–3 (recorders.js): on which days it is, at which
// times on each of them, and how that is said. Nothing here touches the screen (days-ui.js does).
//
// The days: repeat 'daily'
//   'days'  — days: [0 = Sunday … 6]
//   'date'  — date: 'YYYY-MM-DD'; dates: all of them, only when there are more than one
//           — or from, to (“From – to”): days: the days of the week between them; date: the first of its days
//   (A player older than 1.5.30 knows only date: there it is on the first day, never on a day it should not be.)
// The times: times — in the Scheduler 'HH:MM' or 'HH:MM:SS', with ends { start: end } and finish [the times that are
//   ends]; of a recording { t, stop, minutes, until }; of a recorder { t, until }
//   own (“Each day has its own time”): [{ day: 'YYYY-MM-DD' or days: [0 … 6], t, until … }] — times is empty then
(function (root, make) {
  const D = make();
  if (typeof module === 'object' && module.exports) module.exports = D; else root.Days = D;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const MAX = 366, ALL = [0, 1, 2, 3, 4, 5, 6], WEEK = [1, 2, 3, 4, 5, 6, 0];                 // (WEEK: as they are shown, Monday first)
  const DAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], MONTH = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const p2 = (n) => String(n).padStart(2, '0');
  const ymd = (d) => typeof d === 'string' ? d : `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
  const day = (s) => { if (typeof s !== 'string') return new Date(s.getFullYear(), s.getMonth(), s.getDate()); const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const add = (d, n) => { d = day(d); return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n); };
  const isDate = (s) => typeof s === 'string' && /^\d{4}-\d\d-\d\d$/.test(s) && s >= '1970' && ymd(day(s)) === s;
  const isKey = (k) => /^[0-6]$/.test(k);                                                      // (a day of the week, not a date)

  // ---- the days ----
  const cleanDays = (x) => [...new Set((Array.isArray(x) ? x : []).filter(d => d !== null && d !== '').map(Number).filter(d => ALL.includes(d)))].sort();
  const cleanDates = (x) => [...new Set((Array.isArray(x) ? x : []).filter(isDate))].sort().slice(0, MAX);
  const kind = (it) => it.repeat === 'days' ? 'days' : it.repeat === 'date' ? (it.from && it.to ? 'period' : 'dates') : 'daily';
  const dates = (it) => Array.isArray(it.dates) && it.dates.length ? it.dates : it.date ? [it.date] : [];
  const week = (it) => { const d = cleanDays(it.days); return d.length ? d : ALL; };          // (“From – to” without a choice: every day)
  const inPeriod = (from, to, days, s) => s >= from && s <= to && days.includes(day(s).getDay());
  // is it on this day? (a Date or 'YYYY-MM-DD')
  function matches(it, d) {
    const k = kind(it), s = ymd(d);
    if (k === 'daily') return true;
    if (k === 'days') return Array.isArray(it.days) && it.days.includes(day(d).getDay());
    return k === 'dates' ? dates(it).includes(s) : inPeriod(it.from, it.to, week(it), s);
  }
  function edge(from, to, days, back) {                                                       // the first (or the last) day of a period that counts
    for (let i = 0; i < 7; i++) { const s = ymd(back ? add(to, -i) : add(from, i)); if (inPeriod(from, to, days, s)) return s; }
    return '';
  }
  // its last day ('': it has none, or no day at all)
  const last = (it) => { const k = kind(it); return k === 'dates' ? dates(it).at(-1) || '' : k === 'period' ? edge(it.from, it.to, week(it), true) : ''; };
  // is it over: its last day has passed
  const over = (it, today) => ['dates', 'period'].includes(kind(it)) && last(it) < ymd(today);
  // its days from a day on, one after another (one without a last day: those of a year)
  function* next(it, from) {
    const k = kind(it);
    if (k === 'dates') { const f = ymd(from); for (const s of dates(it)) if (s >= f) yield day(s); return; }
    let d = day(from);
    if (k === 'period') {
      if (ymd(d) < it.from) d = day(it.from);
      for (; ymd(d) <= it.to; d = add(d, 1)) if (matches(it, d)) yield d;
      return;
    }
    for (let i = 0; i < 370; i++, d = add(d, 1)) if (matches(it, d)) yield d;
  }
  // the days of one that is saved, put right: { repeat, date, days, dates?, from?, to? } — error: what is missing
  function clean(x) {
    const days = cleanDays(x.days);
    if (x.repeat === 'days') return { repeat: 'days', date: '', days, ...(days.length ? {} : { error: 'Choose at least one day' }) };
    if (x.repeat !== 'date') return { repeat: 'daily', date: '', days: [] };
    if (isDate(x.from) && isDate(x.to) && x.to >= x.from) {
      const w = days.length ? days : ALL.slice(), first = edge(x.from, x.to, w, false);
      if (first) return { repeat: 'date', date: first, days: w, from: x.from, to: x.to };
    }
    const l = cleanDates(Array.isArray(x.dates) && x.dates.length ? x.dates : [x.date]);
    return { repeat: 'date', date: l[0] || '', days: [], ...(l.length > 1 ? { dates: l } : {}), ...(l.length ? {} : { error: 'Choose the date' }) };
  }

  // ---- the times ----
  const hasOwn = (it) => Array.isArray(it.own) && it.own.length > 0;
  const plain = (it) => (it.times || []).map(t => typeof t === 'string' ? { t, until: (it.ends && it.ends[t]) || '', finish: Array.isArray(it.finish) && it.finish.includes(t) } : t);
  const all = (it) => hasOwn(it) ? it.own : plain(it);
  const isOf = (e, d) => e.day ? e.day === ymd(d) : (e.days || []).includes(day(d).getDay());
  const byT = (a, b) => a.t.localeCompare(b.t);
  // its times on a day, in order (none: it is not on that day)
  const on = (it, d) => matches(it, d) ? (hasOwn(it) ? it.own.filter(e => isOf(e, d)) : plain(it)).sort(byT) : [];
  // the time t of a day, with its end — null: that day has no such time
  const entry = (it, t, d) => (hasOwn(it) ? it.own.filter(e => isOf(e, d)) : plain(it)).find(e => e.t === t) || null;
  const first = (it) => all(it).map(e => e.t).sort()[0] || '';
  // own times that are saved, put right. time: (entry) → the entry of that kind of schedule, or null
  function cleanOwn(own, days, time) {
    const byDate = kind(days) === 'dates', of = kind(days) === 'daily' ? ALL : cleanDays(days.days), seen = new Set(), out = [];
    for (const e of Array.isArray(own) ? own : []) {
      const x = e && time(e); if (!x) continue;
      const keys = (byDate ? (isDate(e.day) && matches(days, e.day) ? [e.day] : []) : cleanDays(e.days).filter(k => of.includes(k))).filter(k => !seen.has(`${k} ${x.t}`));
      if (!keys.length) continue;
      for (const k of keys) seen.add(`${k} ${x.t}`);
      out.push({ ...(byDate ? { day: keys[0] } : { days: keys }), ...x });
    }
    const at = (e) => e.day || String(Math.min(...e.days.map(d => WEEK.indexOf(d))));
    return out.sort((a, b) => at(a).localeCompare(at(b)) || byT(a, b));
  }
  // the times of the Scheduler: { times, ends, finish } from a list of entries
  function split(list) {
    const l = [...list].sort(byT), ends = {};
    for (const e of l) if (e.until && !e.finish) ends[e.t] = e.until;
    return { times: l.map(e => e.t), ends, finish: l.filter(e => e.finish).map(e => e.t) };
  }

  // ---- what is being edited: { ui: 'daily' | 'today' | 'date' | 'period' | 'days', dates, from, to, days, own: true / false,
  // lines: { a date or '0' … '6': its times } } — a day that is taken out keeps its line until the window is closed ----
  const bare = ({ day: _d, days: _w, ...e }) => ({ ...e });
  function edit(it, today) {
    const k = kind(it), l = dates(it), lines = {};
    for (const e of hasOwn(it) ? it.own : []) for (const key of e.day ? [e.day] : e.days.map(String)) (lines[key] = lines[key] || []).push(bare(e));
    return { ui: k === 'dates' ? (l.length === 1 && l[0] === ymd(today) ? 'today' : 'date') : k, dates: k === 'dates' ? l.slice() : [], from: it.from || '', to: it.to || '',
      days: k === 'days' || k === 'period' ? week(it).slice() : ALL.slice(), own: hasOwn(it), lines };
  }
  // the days that have a line, in order
  function keys(st) {
    if (st.ui === 'date') return st.dates.slice().sort();
    if (st.ui === 'daily') return WEEK.map(String);
    if (st.ui === 'days') return WEEK.filter(d => st.days.includes(d)).map(String);
    if (st.ui !== 'period' || !isDate(st.from) || !isDate(st.to) || st.to < st.from) return [];
    const come = new Set(); for (let i = 0; i < 7; i++) { const s = ymd(add(st.from, i)); if (s <= st.to) come.add(day(s).getDay()); }      // (of a few days only those)
    return WEEK.filter(d => st.days.includes(d) && come.has(d)).map(String);
  }
  // every chosen day has its line: a new one begins with the times of the day before it (else of the one after it, else dflt)
  function fill(st, dflt) {
    const l = keys(st), has = (k) => (st.lines[k] || []).length > 0;
    l.forEach((k, i) => {
      if (has(k)) return;
      const from = l.slice(0, i).reverse().find(has) || l.slice(i + 1).find(has);
      st.lines[k] = (from ? st.lines[from] : dflt).map(e => ({ ...e }));
    });
    return l;
  }
  const same = (e) => JSON.stringify([e.t, e.until || '', !!e.finish, e.stop || '', e.stop === 'minutes' ? e.minutes : 0]);
  const sameLine = (l) => l.map(same).sort().join();
  const name = (k) => isKey(k) ? DAY[+k] : `${DAY[day(k).getDay()]} ${day(k).getDate()} ${MONTH[day(k).getMonth()]}`;
  // what is wrong with the chosen days ('': nothing), without a full stop
  function problem(st, today) {
    const now = ymd(today), gone = 'Those dates have passed — choose today or a later day';
    if (st.ui === 'date') return !st.dates.length ? 'Choose at least one date' : st.dates.every(d => d < now) ? gone : '';
    if (st.ui === 'days') return st.days.length ? '' : 'Choose at least one day';
    if (st.ui !== 'period') return '';
    if (!isDate(st.from)) return 'Choose the first day';
    if (!isDate(st.to)) return 'Choose the last day';
    if (st.to < st.from) return 'The last day is before the first day';
    if (!st.days.length) return 'Choose at least one day of the week';
    const end = edge(st.from, st.to, st.days, true);
    return !end ? 'None of the chosen days of the week is between the first and the last day' : end < now ? gone : '';
  }
  // what is edited, as it is saved: { error } or { repeat, date, days, dates?, from?, to?, own? , times?: the same times on all its
  // days } — times only when “each day has its own time” is on but they are all the same (or it is one day)
  function pack(st, today) {
    const error = problem(st, today); if (error) return { error };
    const d = clean(st.ui === 'today' ? { repeat: 'date', date: ymd(today) } : st.ui === 'date' ? { repeat: 'date', dates: st.dates } : st.ui === 'period' ? { repeat: 'date', from: st.from, to: st.to, days: st.days } : { repeat: st.ui, days: st.days });
    if (!st.own || st.ui === 'today') return d;
    const l = keys(st);
    for (const k of l) {
      const line = st.lines[k] || [];
      if (!line.length || line.some(e => !e.t)) return { error: `${name(k)}: type the time` };
      if (new Set(line.map(e => e.t)).size < line.length) return { error: `${name(k)}: the same time is there twice` };
      const bad = line.find(e => e.until && e.until === e.t && !e.finish); if (bad) return { error: `${name(k)}: the end time is the same as the start` };
    }
    if (l.every(k => sameLine(st.lines[k]) === sameLine(st.lines[l[0]]))) return { ...d, times: st.lines[l[0]].map(bare).sort(byT) };
    if (st.ui === 'date') return { ...d, own: l.flatMap(k => st.lines[k].map(e => ({ day: k, ...bare(e) })).sort(byT)) };
    const by = new Map();
    for (const k of l) for (const e of st.lines[k]) { const s = same(e), o = by.get(s); if (o) o.days.push(+k); else by.set(s, { days: [+k], ...bare(e) }); }
    const at = (e) => WEEK.indexOf(e.days[0]);
    return { ...d, own: [...by.values()].sort((a, b) => at(a) - at(b) || byT(a, b)).map(e => ({ ...e, days: cleanDays(e.days) })) };
  }

  // ---- in words ----
  // "every day", "Mon – Fri", "Sat, Sun"
  function weekWords(days) {
    const l = WEEK.filter(d => days.includes(d)); if (l.length === 7) return 'every day';
    const out = [];
    for (let i = 0; i < l.length;) {
      let j = i; while (j + 1 < l.length && WEEK.indexOf(l[j + 1]) === WEEK.indexOf(l[j]) + 1) j++;
      if (j - i >= 2) out.push(`${DAY[l[i]]} – ${DAY[l[j]]}`); else for (let k = i; k <= j; k++) out.push(DAY[l[k]]);
      i = j + 1;
    }
    return out.join(', ');
  }
  // [{ a, b }] → "5, 9, 14 Jan", "30 Dec 2026, 2, 5 – 8 Jan 2027": the month once for its days, the year (only when one is not this year) once for its months
  function runWords(runs, today) {
    const y0 = day(today).getFullYear(), l = runs.map(r => ({ a: day(r.a), b: day(r.b) })), years = l.some(r => r.a.getFullYear() !== y0 || r.b.getFullYear() !== y0);
    const oneMonth = (r) => r.a.getMonth() === r.b.getMonth() && r.a.getFullYear() === r.b.getFullYear(), M = (d) => MONTH[d.getMonth()];
    return l.map((r, i) => {
      const n = l[i + 1], one = +r.a === +r.b, goesOn = n && oneMonth(n) && n.a.getMonth() === r.b.getMonth() && n.a.getFullYear() === r.b.getFullYear();
      const from = one ? '' : oneMonth(r) ? `${r.a.getDate()} – ` : `${r.a.getDate()} ${M(r.a)}${years && r.a.getFullYear() !== r.b.getFullYear() ? ' ' + r.a.getFullYear() : ''} – `;
      return from + r.b.getDate() + (goesOn ? '' : ` ${M(r.b)}${years && (!n || n.a.getFullYear() !== r.b.getFullYear()) ? ' ' + r.b.getFullYear() : ''}`);
    }).join(', ');
  }
  // three or more days that follow each other are one run ("5 – 8"); many: the first six parts of those to come, then "+ 4 more"
  function datesWords(list, today, most = 6) {
    let l = cleanDates(list); const now = ymd(today);
    if (l.length && l.at(-1) >= now) l = l.filter(d => d >= now);
    const runs = [];
    for (let i = 0; i < l.length;) {
      let j = i; while (j + 1 < l.length && ymd(add(l[j], 1)) === l[j + 1]) j++;
      if (j - i >= 2) runs.push({ a: l[i], b: l[j], n: j - i + 1 }); else for (let k = i; k <= j; k++) runs.push({ a: l[k], b: l[k], n: 1 });
      i = j + 1;
    }
    const left = runs.slice(most).reduce((n, r) => n + r.n, 0);
    return runWords(runs.slice(0, most), today) + (left ? ` + ${left} more` : '');
  }
  const periodWords = (from, to, days, today) => runWords([{ a: from, b: to }], today) + (days && days.length && days.length < 7 ? `, ${weekWords(days)}` : '');
  function daysWords(it, today) {
    const k = kind(it);
    if (k === 'daily') return 'every day';
    if (k === 'days') return it.days && it.days.length ? weekWords(it.days) : 'no day chosen';
    if (k === 'period') return periodWords(it.from, it.to, week(it), today);
    const l = dates(it); return !l.length ? 'no date chosen' : l.length === 1 && l[0] === ymd(today) ? 'today only' : `on ${datesWords(l, today)}`;
  }
  // own times: "Mon, Tue 11:00 · Thu, Fri 10:30", "1 Jan 08:00 · 2 Jan 11:00 + 3 more" — text: (entry) → one time in words
  function ownWords(it, today, text, most = 4) {
    const k = kind(it), line = (es) => es.slice().sort(byT).map(text).join(', ');
    if (k === 'dates') {
      let l = dates(it); const now = ymd(today); if (l.length > most && l.at(-1) >= now) l = l.filter(d => d >= now);
      return l.slice(0, most).map(d => `${runWords([{ a: d, b: d }], today)} ${line(it.own.filter(e => e.day === d))}`).join(' · ') + (l.length > most ? ` + ${l.length - most} more` : '');
    }
    const by = new Map();
    for (const d of WEEK) { const es = it.own.filter(e => (e.days || []).includes(d)); if (es.length) { const w = line(es); by.set(w, [...(by.get(w) || []), d]); } }
    return (k === 'period' ? `${periodWords(it.from, it.to, null, today)}: ` : '') + [...by].map(([w, l]) => `${weekWords(l)} ${w}`).join(' · ');
  }
  // the line under the chosen days: "3 days: 5, 9, 14 Jan 2027"
  function note(st, today) {
    if (st.ui === 'date') { const n = st.dates.length; return !n ? 'Click the days in the calendar; click a day again to take it out.' : `${n === 1 ? '1 day' : n + ' days'}: ${datesWords(st.dates, today)}${n >= MAX ? ' (no more can be added)' : ''}`; }
    if (st.ui !== 'period') return '';
    const p = problem(st, today); if (p) return p + '.';
    let n = 0; for (let d = day(st.from), i = 0; ymd(d) <= st.to && i < 4000; d = add(d, 1), i++) if (st.days.includes(d.getDay())) n++;
    return `${n === 1 ? '1 day' : n + ' days'}: ${periodWords(st.from, st.to, st.days, today)}`;
  }
  // a day that is not this week: "Fri 15 Jan" (with the year when it is another one)
  const dayWords = (s, today) => `${DAY[day(s).getDay()]} ${runWords([{ a: s, b: s }], today)}`;

  return { MAX, ALL, WEEK, DAY, MONTH, ymd, day, add, isDate, cleanDays, cleanDates, kind, dates, matches, last, over, next, clean, hasOwn, plain, all, on, entry, first, cleanOwn, split,
    edit, keys, fill, problem, pack, name, weekWords, datesWords, periodWords, daysWords, ownWords, note, dayWords };
});
