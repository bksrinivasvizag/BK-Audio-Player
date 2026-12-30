// BK Audio Player — CHOOSING THE DAYS: the same part in the Scheduler's editor, the one of a recording schedule and the
// settings of Recorders 1–3. Every day | Today only | Dates (a small calendar) | From – to | Selected days, and “Each day
// has its own time”: one line for each day, one below the other. (The rules and the words are in days.js.)
'use strict';

const DP_WEEK = '<button type="button" data-d="1">Mon</button><button type="button" data-d="2">Tue</button><button type="button" data-d="3">Wed</button><button type="button" data-d="4">Thu</button><button type="button" data-d="5">Fri</button><button type="button" data-d="6">Sat</button><button type="button" data-d="0">Sun</button>';
const dpTime = (k, v, title) => `<span class="t-box"><span class="t-hms" aria-hidden="true"><i>HH</i><i>MM</i><i>SS</i></span><input type="time" step="1" data-k="${k}" value="${esc(v || '')}" title="${title} (hours : minutes : seconds)"></span>`;
const dpLater = (t, secs) => hmOf(todAt(t) + secs * 1000);

// p: the start of its ids ('se', 'rs', 'rk'). o: { today: has “Today only”, week: the days “Selected days” begins with,
//   ends: a time can be the end of the songs, usual(): the times all days have now, setUsual(list): …given back,
//   empty(): the time a first line begins with, hint(e): words after a time, changed(): something else is chosen }
// a time: { t, until, finish? }
function dayPicker(p, o) {
  const host = $(`#${p}Pick`), id = (k) => $(`#${p}${k}`);
  host.classList.add('day-pick');
  host.innerHTML = `<span class="seg se-seg" id="${p}Repeat"><button type="button" data-r="daily">Every day</button>${o.today ? '<button type="button" data-r="today">Today only</button>' : ''}<button type="button" data-r="date" title="One date or several, chosen in a small calendar">Dates</button><button type="button" data-r="period" title="From a first day to a last day">From – to</button><button type="button" data-r="days">Selected days</button></span>
    <div class="dp-cal" id="${p}Dates" hidden></div>
    <div class="set-row inline dp-span" id="${p}Span" hidden><label>First day <input type="date" id="${p}From"></label><label>Last day <input type="date" id="${p}To"></label></div>
    <div class="se-days" id="${p}Days" hidden>${DP_WEEK}</div>
    <div class="sub dp-note" id="${p}DaysNote" hidden></div>
    <label class="set-row check dp-own" id="${p}OwnRow" hidden><input type="checkbox" id="${p}Own"> <span></span></label>
    <div class="dp-lines" id="${p}Lines" hidden></div>`;
  let st = Days.edit({ repeat: 'daily' }, new Date()), month = new Date(), weeks = {}, back = '';
  const today = () => ymdOf(new Date()), own = () => st.own && st.ui !== 'today';
  const usual = () => { const l = o.usual(); return l.length ? l : [{ t: o.empty(), until: '' }]; };

  // ---- the small calendar: two months side by side ----
  function calendar() {
    const now = today();
    return [0, 1].map(n => {
      const a = new Date(month.getFullYear(), month.getMonth() + n, 1), len = new Date(a.getFullYear(), a.getMonth() + 1, 0).getDate();
      let h = '<i></i>'.repeat((a.getDay() + 6) % 7);
      for (let d = 1; d <= len; d++) {
        const s = ymdOf(new Date(a.getFullYear(), a.getMonth(), d)), on = st.dates.includes(s);
        h += `<button type="button" data-date="${s}" class="${on ? 'on' : ''}${s === now ? ' now' : ''}" ${s < now && !on ? 'disabled' : ''} aria-pressed="${on}" title="${on ? 'Take this day out' : s < now ? 'This day is over' : 'Choose this day'}">${d}</button>`;
      }
      return `<div class="dp-month"><div class="dp-head">${n ? '<span class="sp"></span>' : `<button type="button" class="icon-btn small dp-back" data-go="-1" title="The month before">${icon('chev')}</button>`}<b>${Days.MONTH[a.getMonth()]} ${a.getFullYear()}</b>${n ? `<button type="button" class="icon-btn small" data-go="1" title="The next month">${icon('chev')}</button>` : '<span class="sp"></span>'}</div>
        <div class="dp-grid se-days"><span>Mo</span><span>Tu</span><span>We</span><span>Th</span><span>Fr</span><span>Sa</span><span>Su</span>${h}</div></div>`;
    }).join('') + `<button type="button" class="dp-clear" data-clear ${st.dates.length ? '' : 'disabled'}>Clear</button>`;
  }
  // ---- the days with their own times ----
  function lines() {
    const keys = Days.fill(st, usual());
    return keys.map(k => {
      const l = st.lines[k], only = st.ui === 'daily' && l.length === 1;
      return `<div class="dp-line" data-key="${k}"><b>${Days.name(k)}</b><div class="dp-times">` + l.map((e, i) => `<span class="dp-time" data-i="${i}">`
        + (o.ends ? `<select data-k="finish" title="The songs start at this time, or they finish at it" aria-label="Starts at or ends at"><option value="">Starts at</option><option value="1" ${e.finish ? 'selected' : ''}>Ends at</option></select>` : '')
        + dpTime('t', e.t, e.finish ? 'The songs finish at this time' : 'It starts at this time')
        + '<span class="dp-end">' + (e.finish ? `<small class="dp-hint">${esc(o.hint ? o.hint(e) : '')}</small>` : `<span class="dp-until">until</span>${dpTime('until', e.until, o.untilTip)}`)
        + (only ? '' : `<button type="button" class="icon-btn small" data-out title="${l.length === 1 ? 'Take this day out' : 'Take this time out'}">${icon('x')}</button>`)
        + (i < l.length - 1 ? '' : `<button type="button" class="icon-btn small" data-add title="Another time on this day">${icon('plus')}</button>`) + '</span></span>').join('') + '</div></div>';
    }).join('');
  }
  function show() {
    const ui = st.ui, on = own();
    id('Repeat').querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.r === ui));
    const cal = id('Dates'); cal.hidden = ui !== 'date';
    if (ui === 'date') {
      const at = cal.contains(document.activeElement) && document.activeElement.dataset;      // (chosen with the keyboard: it stays there)
      cal.innerHTML = calendar();
      if (at) { const b = cal.querySelector(at.date ? `[data-date="${at.date}"]` : at.go ? `[data-go="${at.go}"]` : '[data-clear]'); if (b && !b.disabled) b.focus(); }
    }
    id('Span').hidden = ui !== 'period';
    for (const [k, v] of [['From', st.from], ['To', st.to]]) if (id(k).value !== v && document.activeElement !== id(k)) id(k).value = v;
    const w = id('Days'); w.hidden = !['days', 'period'].includes(ui);
    w.querySelectorAll('button').forEach(b => b.classList.toggle('on', st.days.includes(+b.dataset.d)));
    const note = Days.note(st, new Date()); id('DaysNote').textContent = note; id('DaysNote').hidden = !note;
    id('OwnRow').hidden = ui === 'today'; id('Own').checked = st.own;
    id('OwnRow').querySelector('span').textContent = ui === 'date' ? 'Each date has its own time' : 'Each day has its own time';
    id('Lines').hidden = !on; id('Lines').innerHTML = on ? lines() : '';
    o.changed(on);
  }
  // the first day's times are given to all days again
  function give() { const k = Days.keys(st).find(x => (st.lines[x] || []).length); if (k) o.setUsual(st.lines[k].map(e => ({ ...e }))); }

  id('Repeat').addEventListener('click', (e) => {
    const b = e.target.closest('[data-r]'); if (!b || b.dataset.r === st.ui) return;
    const was = own();
    if (['days', 'period'].includes(st.ui)) weeks[st.ui] = st.days;
    st.ui = b.dataset.r;
    if (['days', 'period'].includes(st.ui)) st.days = weeks[st.ui] || (st.ui === 'days' ? o.week || Days.ALL : Days.ALL).slice();
    if (was && !own() && !o.usual().length) give();
    show();
  });
  id('Dates').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.go) month = new Date(month.getFullYear(), month.getMonth() + +b.dataset.go, 1);
    else if (b.dataset.date) {
      const d = b.dataset.date;
      if (st.dates.includes(d)) st.dates = st.dates.filter(x => x !== d);
      else if (st.dates.length >= Days.MAX) return toast(`${Days.MAX} dates at most`);
      else st.dates = [...st.dates, d].sort();
    } else st.dates = [];
    show();
  });
  for (const [k, f] of [['From', 'from'], ['To', 'to']]) id(k).addEventListener('change', (e) => { st[f] = Days.isDate(e.target.value) ? e.target.value : ''; show(); });
  id('Days').addEventListener('click', (e) => { const b = e.target.closest('[data-d]'); if (!b) return; const d = +b.dataset.d; st.days = st.days.includes(d) ? st.days.filter(x => x !== d) : Days.cleanDays([...st.days, d]); show(); });
  id('Own').addEventListener('change', (e) => {
    if (e.target.checked) { if (back && back !== JSON.stringify(o.usual())) st.lines = {}; st.own = true; }      // (the usual times were changed meanwhile: from them)
    else { give(); st.own = false; back = JSON.stringify(o.usual()); }
    show();
  });
  const lineOf = (e) => { const r = e.target.closest('.dp-line'), t = e.target.closest('.dp-time'); return r && { key: r.dataset.key, l: st.lines[r.dataset.key], i: t ? +t.dataset.i : -1, t }; };
  id('Lines').addEventListener('input', (e) => {
    const at = lineOf(e), k = e.target.dataset.k; if (!at || !['t', 'until'].includes(k)) return;
    const x = at.l[at.i]; x[k] = todOf(e.target.value);
    const h = at.t.querySelector('.dp-hint'); if (h) h.textContent = o.hint ? o.hint(x) : '';
    o.typed && o.typed();
  });
  id('Lines').addEventListener('change', (e) => { const at = lineOf(e); if (!at || e.target.dataset.k !== 'finish') return; const x = at.l[at.i]; if (e.target.value) { x.finish = true; x.until = ''; } else delete x.finish; show(); });
  id('Lines').addEventListener('click', (e) => {
    const at = lineOf(e), b = e.target.closest('[data-add], [data-out]'); if (!at || !b) return;
    if (b.dataset.add !== undefined) {              // (an hour after the last one, or where it ends; as long as it is)
      const z = [...at.l].filter(x => x.t).sort((x, y) => x.t.localeCompare(y.t)).pop() || { t: o.empty(), until: '' };
      const len = z.until ? (todSecs(z.until) - todSecs(z.t) + 86400) % 86400 : 0, t = todOf(z.until) || dpLater(z.t, 3600);
      at.l.push({ t, until: len ? dpLater(t, len) : '', ...(z.finish ? { finish: true } : {}) });
    } else {
      at.l.splice(at.i, 1);
      if (!at.l.length) { delete st.lines[at.key]; if (st.ui === 'date') st.dates = st.dates.filter(d => d !== at.key); else st.days = st.days.filter(d => String(d) !== at.key); }
    }
    show();
    if (b.dataset.add !== undefined) { const r = id('Lines').querySelector(`[data-key="${at.key}"]`), i = r && [...r.querySelectorAll('[data-k="t"]')].pop(); if (i) i.focus(); }
  });

  return {
    // a schedule is opened: { repeat, date, days, … } — its own times in the shape used here
    open(it) {
      st = Days.edit(it, new Date()); weeks = {}; back = '';
      const at = st.ui === 'date' && st.dates.length ? st.dates.find(d => d >= today()) || st.dates.at(-1) : today(), m = Days.day(at); month = new Date(m.getFullYear(), m.getMonth(), 1);
      id('From').value = st.from; id('To').value = st.to;
      show();
    },
    // a day chosen in the calendar: it is on that day
    day(date) { st.ui = o.today && date === today() ? 'today' : 'date'; st.dates = [date]; const m = Days.day(date); month = new Date(m.getFullYear(), m.getMonth(), 1); show(); },
    show, own, ui: () => st.ui,
    entries: () => own() ? Days.keys(st).flatMap(k => st.lines[k] || []) : [],
    hints() { for (const r of id('Lines').querySelectorAll('.dp-time')) { const h = r.querySelector('.dp-hint'); if (h) h.textContent = o.hint(st.lines[r.closest('.dp-line').dataset.key][+r.dataset.i]); } },
    // → { error } or the days as they are saved, with own, or with times when every day has the same (days.js)
    pack() {
      if (own()) { const bad = [...id('Lines').querySelectorAll('input')].find(i => i.validity.badInput); if (bad) return { error: `${Days.name(bad.closest('.dp-line').dataset.key)}: finish the time you began to type, or empty it` }; }
      return Days.pack(st, new Date());
    },
  };
}

// ---- the three of them ----
const sePick = dayPicker('se', { today: true, ends: true, untilTip: 'The scheduled songs stop at this time (empty: they play to their end)',
  usual: () => (seItem ? Days.plain(seItem) : []).map(e => ({ t: e.t, until: e.until, ...(e.finish ? { finish: true } : {}) })),
  setUsual: (l) => { if (seItem) Object.assign(seItem, Days.split(l)); },
  empty: () => todOf($('#seTime').value) || '07:00', hint: (e) => seItem && e.t ? seStartWords(e.t).start : '',
  changed: (own) => { $('#seTimesPart').hidden = own; $('#seOwnNote').hidden = !own; if (seItem) renderSeTimes(); } });
const rsPick = dayPicker('rs', { today: true, untilTip: 'The recording stops at this time and is saved (empty: it records until you stop it)',
  usual: () => (rsItem ? rsItem.times : []).map(rsLine), setUsual: (l) => { if (rsItem) rsItem.times = l.map(rsBack).sort((a, b) => a.t.localeCompare(b.t)); },
  empty: () => todOf($('#rsTime').value) || '07:00', typed: () => rsProblem(''),
  changed: (own) => { $('#rsTimesPart').hidden = own; $('#rsOwnNote').hidden = !own; if (rsItem) { rsProblem(''); renderRecSchedEditor(); } } });
