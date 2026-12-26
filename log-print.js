// BK Audio Player — a log made ready for paper (Scheduler › History › Print…): the days asked for, with a name and a
// logo at the top. The log files are plain text (schedule-log.js); play-report.js reads the lines of the Play log.
const { parseLog, songTotals, hms } = require('./play-report');
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const pad = (n) => String(n).padStart(2, '0');
const E = (s) => String(s === null || s === undefined ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const dayWords = (key) => { const [y, m, d] = key.split('-').map(Number), D = new Date(y, m - 1, d); return `${D.toLocaleDateString('en-GB', { weekday: 'long' })} ${d} ${MONTHS[m - 1]} ${y}`; };
const datesWords = (from, to) => (from === to ? dayWords(from) : `${dayWords(from)} to ${dayWords(to)}`);
// the months ("2026-12") the days from–to are in: those files are read
function months(from, to) {
  const out = []; let [y, m] = from.split('-').map(Number);
  for (const end = to.slice(0, 7); `${y}-${pad(m)}` <= end && out.length < 60;) { out.push(`${y}-${pad(m)}`); if (++m > 12) { m = 1; y++; } }
  return out;
}
// the schedule log's lines by day: { date, at, text, detail }
function schedLines(text) {
  const out = []; let date = '';
  for (const raw of String(text || '').split(/\r?\n/)) {
    const h = /^─+ \w+ (\d+) (\w+) (\d{4}) ─+$/.exec(raw.trim());
    if (h) { date = `${h[3]}-${pad(MONTHS.indexOf(h[2]) + 1)}-${pad(+h[1])}`; continue; }
    const l = /^(\d\d:\d\d:\d\d)  (\s*)(.*)$/.exec(raw);
    if (l && l[3]) out.push({ date, at: l[1], text: l[3], detail: l[2].length > 0 });
  }
  return out;
}
const CSS = `
  @page { size: A4; margin: 14mm 12mm 16mm; }
  body { font-family: "Segoe UI", -apple-system, "Nirmala UI", "Noto Sans Telugu", "Noto Sans Devanagari", Helvetica, Arial, sans-serif; color: #1d2430; margin: 0; font-size: 12px; }
  header { display: flex; align-items: center; gap: 18px; border-bottom: 2px solid #1d2430; padding-bottom: 12px; margin-bottom: 14px; }
  header img { max-height: 72px; max-width: 200px; }
  h1 { font-size: 22px; margin: 0; } h2 { font-size: 14px; font-weight: 600; margin: 3px 0 0; color: #445064; }
  h3 { font-size: 14px; margin: 18px 0 6px; break-after: avoid; }
  table { border-collapse: collapse; width: 100%; } thead { display: table-header-group; }
  th, td { text-align: left; padding: 4px 7px; border-bottom: 1px solid #d3dae3; vertical-align: top; }
  th { background: #eef1f5; font-weight: 600; } tr { break-inside: avoid; }
  td.t, th.t { white-space: nowrap; width: 1%; } td.n, th.n { text-align: right; white-space: nowrap; width: 1%; } th:last-child:not(.n) { min-width: 112px; }
  td.dim, .dim { color: #667085; } tr.off td { color: #667085; } td.in { padding-left: 24px; color: #445064; }
  header small { margin-left: auto; align-self: flex-end; text-align: right; color: #667085; font-size: 9.5px; white-space: nowrap; }`;
// ask: { kind: 'play' | 'sched', from, to, songs (only what played), totals (each song's total at the end) }
function page(ask, text, head, madeBy) {
  const inDays = (r) => r.date && r.date >= ask.from && r.date <= ask.to, play = ask.kind === 'play';
  const title = play ? (ask.songs ? 'Songs played' : 'Everything played') : 'Schedule log', name = String(head.name || '').trim();
  const rows = (play ? parseLog(text) : schedLines(text)).filter(inDays).filter(r => !play || !ask.songs || r.event === 'Played');
  const days = new Map(); for (const r of rows) { if (!days.has(r.date)) days.set(r.date, []); days.get(r.date).push(r); }
  const many = ask.from !== ask.to, songs = play ? rows.filter(r => r.event === 'Played') : [];
  let b = `<header>${head.logo ? `<img alt="" src="${E(head.logo)}">` : ''}<div>${name ? `<h1>${E(name)}</h1>` : ''}<h2>${E(title)} — ${E(datesWords(ask.from, ask.to))}</h2></div><small>${E(madeBy).replace(' on ', '<br>')}</small></header>\n`;
  if (!rows.length) b += '<p>Nothing is in the log for these days.</p>\n';
  for (const [day, list] of days) {
    if (many) b += `<h3>${E(dayWords(day))}</h3>\n`;
    if (play) {
      b += '<table><thead><tr><th class="t">Started</th><th class="t">Ended</th><th>Song</th><th>From</th><th class="n">Played</th><th>How it ended</th></tr></thead><tbody>\n';
      for (const r of list) {
        const of = r.of ? `${r.source}: ${r.of}` : r.source;
        b += r.event === 'Played' ? `<tr><td class="t">${E(r.from)}</td><td class="t">${E(r.to)}</td><td>${E(r.song)}</td><td class="dim">${E(of)}</td><td class="n">${E(r.played)}</td><td class="dim">${E(r.note === 'played to the end' ? 'to the end' : r.note)}</td></tr>\n`
          : r.event === 'Not played' ? `<tr class="off"><td class="t">${E(r.at)}</td><td></td><td>${E(r.song)}</td><td>${E(of)}</td><td class="n">—</td><td>not played${r.note ? ` (${E(r.note)})` : ''}</td></tr>\n`
            : `<tr class="off"><td class="t">${E(r.at)}</td><td></td><td colspan="4">${E(r.event === 'Note' ? '' : r.event + ': ')}${E(r.note)}</td></tr>\n`;
      }
    } else {
      b += '<table><thead><tr><th class="t">Time</th><th>What happened</th></tr></thead><tbody>\n';
      for (const r of list) b += `<tr><td class="t">${E(r.at)}</td><td${r.detail ? ' class="in"' : ''}>${E(r.text)}</td></tr>\n`;
    }
    b += '</tbody></table>\n';
  }
  if (play && songs.length) {
    const all = songTotals(songs), secs = songs.reduce((n, r) => n + (+r.secs || 0), 0);
    if (ask.totals) b += `<h3>Each song</h3>\n<table><thead><tr><th>Song</th><th class="n">Times</th><th class="n">Time played</th></tr></thead><tbody>\n${all.map(s => `<tr><td>${E(s.song)}</td><td class="n">${s.times}</td><td class="n">${hms(s.secs)}</td></tr>`).join('\n')}\n</tbody></table>\n`;
    b += `<p><b>${songs.length} song${songs.length === 1 ? '' : 's'} played</b> (${all.length} different) · ${hms(secs)} of music</p>\n`;
  }
  return { rows: rows.length, title, html: `<!DOCTYPE html>\n<html lang="en"><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; style-src 'unsafe-inline'"><title>${E([name, title, datesWords(ask.from, ask.to)].filter(Boolean).join(' — '))}</title><style>${CSS}</style></head><body>\n${b}</body></html>` };
}
module.exports = { page, months, schedLines, datesWords };
