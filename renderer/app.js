/* Audio Player — renderer */
'use strict';
// `api` is provided by preload.js (contextBridge) as a global
const $ = (s) => document.querySelector(s);
const isMac = api.platform === 'darwin';

// ---------------- icons ----------------
const ICONS = {
  play: '<path d="M7 4.5v15l12.5-7.5z" fill="currentColor" stroke="none"/>',
  pause: '<rect x="6" y="4.5" width="4" height="15" rx="1" fill="currentColor" stroke="none"/><rect x="14" y="4.5" width="4" height="15" rx="1" fill="currentColor" stroke="none"/>',
  prev: '<path d="M6 5v14"/><path d="M19 5 9 12l10 7z" fill="currentColor"/>',
  next: '<path d="M18 5v14"/><path d="M5 5l10 7-10 7z" fill="currentColor"/>',
  stop: '<rect x="6" y="6" width="12" height="12" rx="1.5" fill="currentColor" stroke="none"/>',
  fade: '<path d="M3 6h3l4 4 4 4h7"/><path d="M17 10l4 4-4 4"/>',
  shuffle: '<path d="M16 3h5v5"/><path d="M4 20 21 3"/><path d="M21 16v5h-5"/><path d="M15 15l6 6"/><path d="M4 4l5 5"/>',
  repeat: '<path d="M17 2l4 4-4 4"/><path d="M3 11V9a3 3 0 0 1 3-3h15"/><path d="M7 22l-4-4 4-4"/><path d="M21 13v2a3 3 0 0 1-3 3H3"/>',
  repeat1: '<path d="M17 2l4 4-4 4"/><path d="M3 11V9a3 3 0 0 1 3-3h15"/><path d="M7 22l-4-4 4-4"/><path d="M21 13v2a3 3 0 0 1-3 3H3"/><path d="M11 10h1.5v5" stroke-width="2"/>',
  vol: '<path d="M11 5 6 9H2v6h4l5 4z" fill="currentColor"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M19 5a10 10 0 0 1 0 14"/>',
  volLow: '<path d="M11 5 6 9H2v6h4l5 4z" fill="currentColor"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/>',
  mute: '<path d="M11 5 6 9H2v6h4l5 4z" fill="currentColor"/><path d="M22 9l-6 6"/><path d="M16 9l6 6"/>',
  speaker: '<rect x="5" y="2" width="14" height="20" rx="2"/><circle cx="12" cy="14" r="4"/><circle cx="12" cy="6.5" r="1" fill="currentColor"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  check: '<path d="M5 12l5 5 9-10" stroke-width="3"/>',
  folder: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  refresh: '<path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/>',
  save: '<path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><path d="M17 21v-8H7v8M7 3v5h8"/>',
  list: '<path d="M8 6h13M8 12h13M8 18h13"/><circle cx="3.5" cy="6" r="1" fill="currentColor"/><circle cx="3.5" cy="12" r="1" fill="currentColor"/><circle cx="3.5" cy="18" r="1" fill="currentColor"/>',
  trash: '<path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14"/>',
  note: '<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3" fill="currentColor"/><circle cx="18" cy="16" r="3" fill="currentColor"/>',
  grip: '<circle cx="9" cy="6" r="1.3" fill="currentColor"/><circle cx="15" cy="6" r="1.3" fill="currentColor"/><circle cx="9" cy="12" r="1.3" fill="currentColor"/><circle cx="15" cy="12" r="1.3" fill="currentColor"/><circle cx="9" cy="18" r="1.3" fill="currentColor"/><circle cx="15" cy="18" r="1.3" fill="currentColor"/>',
  playSmall: '<path d="M8 5v14l11-7z" fill="currentColor" stroke="none"/>',
  reveal: '<path d="M14 3h7v7"/><path d="M10 14 21 3"/><path d="M21 14v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5"/>',
};
const svg = (name) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICONS[name] || ''}</svg>`;
const icon = (name) => `<i data-icon="${name}">${svg(name)}</i>`;
function hydrateIcons(root = document) {
  root.querySelectorAll('i[data-icon]').forEach(el => { if (!el.firstChild) el.innerHTML = svg(el.dataset.icon); });
}
function setIcon(btn, name) { const i = btn.querySelector('i[data-icon]'); i.dataset.icon = name; i.innerHTML = svg(name); }

// ---------------- helpers ----------------
const esc = (s) => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmtTime = (s) => {
  if (!isFinite(s) || s < 0) return '0:00';
  s = Math.floor(s); const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
  return h ? `${h}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}` : `${m}:${String(sec).padStart(2, '0')}`;
};
const debounce = (fn, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };
let toastTimer;
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), 2600); }
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function hashHue(s) { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h % 360; }

// ---------------- state ----------------
const S = {
  folders: [],          // {path, enabled, tracks, scanning}
  queue: [],            // track objects
  current: -1,
  selected: -1,         // selected queue row
  loopMode: 'off',      // 'off' | 'all' | 'one'
  shuffle: false,
  volume: 80, muted: false,
  theme: 'midnight',
  outputDeviceId: 'default',
  fadeLen: 3,
  globalShortcuts: true,
  scope: null,          // folder path to limit search to
  layout: { leftPct: 38, leftPctStacked: 45, foldersPct: 45 },
  shuffleHistory: [],
};
const durations = new Map(); // path -> seconds
const audio = new Audio();
audio.preload = 'auto';
let fading = false;

const save = debounce(() => {
  api.setConfig({
    folders: S.folders.map(f => ({ path: f.path, enabled: f.enabled })),
    queue: S.queue.map(t => t.path), current: S.current, position: audio.currentTime || 0,
    loopMode: S.loopMode, shuffle: S.shuffle, volume: S.volume, muted: S.muted, theme: S.theme,
    outputDeviceId: S.outputDeviceId, fadeLen: S.fadeLen, globalShortcuts: S.globalShortcuts, layout: S.layout,
  });
}, 300);

// ================= THEME =================
function applyTheme(t) {
  S.theme = t;
  $('#app').className = 'theme-' + t;
  $('#themeSelect').value = t;
  document.querySelectorAll('#themeCards button').forEach(b => b.classList.toggle('on', b.dataset.theme === t));
  renderQueue(); // studio shows numbers differently
  showNowPlaying();
  save();
}

// ================= LAYOUT / SPLITTERS =================
const split = $('#split'), leftBox = $('#leftBox'), foldersPane = $('#foldersPane');
let stacked = false;
function applyLayout() {
  stacked = window.innerWidth < 640;
  split.classList.toggle('stacked', stacked);
  leftBox.style.flexBasis = (stacked ? S.layout.leftPctStacked : S.layout.leftPct) + '%';
  foldersPane.style.flexBasis = S.layout.foldersPct + '%';
}
function dragSplitter(el, onMove, cursorClass) {
  el.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    e.preventDefault();
    el.setPointerCapture(e.pointerId);
    el.classList.add('drag');
    const cls = typeof cursorClass === 'function' ? cursorClass() : cursorClass;
    document.body.classList.add('resizing', cls);
    const move = (ev) => onMove(ev);
    const up = () => {
      el.removeEventListener('pointermove', move);
      el.classList.remove('drag');
      document.body.classList.remove('resizing', cls);
      save();
    };
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up, { once: true });
    el.addEventListener('pointercancel', up, { once: true });
  });
}
dragSplitter($('#mainSplitter'), (ev) => {
  const r = split.getBoundingClientRect();
  if (stacked) {
    const min = 120 / r.height * 100;
    S.layout.leftPctStacked = clamp((ev.clientY - r.top) / r.height * 100, min, 100 - min);
  } else {
    const min = 220 / r.width * 100;
    S.layout.leftPct = clamp((ev.clientX - r.left) / r.width * 100, min, 100 - Math.max(min, 300 / r.width * 100));
  }
  applyLayout();
}, () => stacked ? 'resizing-row' : 'resizing-col');
dragSplitter($('#leftSplitter'), (ev) => {
  const r = leftBox.getBoundingClientRect();
  const min = 80 / r.height * 100;
  S.layout.foldersPct = clamp((ev.clientY - r.top) / r.height * 100, min, 100 - Math.max(min, 130 / r.height * 100));
  applyLayout();
}, 'resizing-row');
$('#mainSplitter').addEventListener('dblclick', () => { S.layout.leftPct = 38; S.layout.leftPctStacked = 45; applyLayout(); save(); });
$('#leftSplitter').addEventListener('dblclick', () => { S.layout.foldersPct = 45; applyLayout(); save(); });
window.addEventListener('resize', applyLayout);

// ================= FOLDERS =================
async function addFolders(paths) {
  let added = 0;
  for (const p of paths) {
    if (S.folders.some(f => f.path === p)) continue;
    const f = { path: p, enabled: true, tracks: [], scanning: true };
    S.folders.push(f); added++;
    scan(f);
  }
  renderFolders(); save();
  if (added) toast(`Added ${added} folder${added > 1 ? 's' : ''}`);
}
async function scan(f) {
  f.scanning = true; renderFolders();
  try { f.tracks = await api.scanFolder(f.path); } catch { f.tracks = []; }
  f.scanning = false;
  renderFolders(); renderResults();
}
function renderFolders() {
  const el = $('#folderList');
  if (!S.folders.length) {
    el.innerHTML = `<div class="empty">No folders yet.<br>Click <b>Add</b> or drop a folder here.</div>`;
    return;
  }
  el.innerHTML = S.folders.map((f, i) => `
    <div class="row folder ${f.enabled ? '' : 'off'} ${S.scope === f.path ? 'scoped' : ''}" data-i="${i}" title="${esc(f.path)}\nClick to browse only this folder">
      <span class="chk ${f.enabled ? 'on' : ''}" data-act="toggle" title="Include in search">${f.enabled ? icon('check') : ''}</span>
      <span class="ficon">${icon('folder')}</span>
      <div class="t"><div>${esc(f.path.split(/[\\/]/).filter(Boolean).pop() || f.path)}</div><div class="sub">${esc(f.path)}</div></div>
      ${f.scanning ? `<span class="count"><i data-icon="refresh" class="spin" style="width:11px;height:11px">${svg('refresh')}</i></span>` : `<span class="count">${f.tracks.length}</span>`}
      <span class="acts">
        <button class="icon-btn" data-act="rescan" title="Rescan">${icon('refresh')}</button>
        <button class="icon-btn" data-act="remove" title="Remove from library (files are not deleted)">${icon('x')}</button>
      </span>
    </div>`).join('');
}
$('#folderList').addEventListener('click', (e) => {
  const row = e.target.closest('.folder'); if (!row) return;
  const f = S.folders[+row.dataset.i];
  const act = e.target.closest('[data-act]')?.dataset.act;
  if (act === 'toggle') { f.enabled = !f.enabled; if (!f.enabled && S.scope === f.path) S.scope = null; }
  else if (act === 'rescan') { scan(f); return; }
  else if (act === 'remove') { S.folders.splice(+row.dataset.i, 1); if (S.scope === f.path) S.scope = null; toast('Folder removed from library'); }
  else { S.scope = S.scope === f.path ? null : f.path; if (S.scope) f.enabled = true; }
  renderFolders(); renderResults(); save();
});
$('#addFolderBtn').onclick = async () => addFolders(await api.pickFolders());
$('#rescanBtn').onclick = () => { S.folders.forEach(scan); toast('Rescanning folders…'); };

// ================= SEARCH / RESULTS =================
const RESULT_LIMIT = 400;
let results = [];
function computeResults() {
  const q = $('#searchInput').value.trim().toLowerCase();
  const terms = q.split(/\s+/).filter(Boolean);
  const out = [];
  for (const f of S.folders) {
    if (!f.enabled || (S.scope && S.scope !== f.path)) continue;
    for (const t of f.tracks) {
      if (terms.length) {
        const hay = (t.name + ' ' + t.rel + ' ' + t.rootName + ' ' + t.ext).toLowerCase();
        if (!terms.every(w => hay.includes(w))) continue;
      }
      out.push(t);
    }
  }
  return out;
}
function renderResults() {
  results = computeResults();
  const q = $('#searchInput').value.trim();
  const total = S.folders.filter(f => f.enabled).reduce((n, f) => n + f.tracks.length, 0);
  const scopeF = S.scope && S.folders.find(f => f.path === S.scope);
  const scopeName = scopeF ? scopeF.path.split(/[\\/]/).filter(Boolean).pop() : '';
  $('#resultsTitle').innerHTML = (q ? `Results (${results.length})` : `Songs (${results.length})`) +
    (scopeF ? `<span class="scope-chip" id="scopeChip" title="Show all folders">in ${esc(scopeName)} ✕</span>` : '');
  $('#searchInput').placeholder = `Search ${total} song${total === 1 ? '' : 's'} in selected folders…`;
  const el = $('#resultsList');
  if (!S.folders.length) { el.innerHTML = `<div class="empty">Add a music folder to see songs here.</div>`; return; }
  if (!results.length) { el.innerHTML = `<div class="empty">${q ? `No songs match <b>${esc(q)}</b>.` : 'No songs in the selected folders.'}</div>`; return; }
  const shown = results.slice(0, RESULT_LIMIT);
  el.innerHTML = shown.map((t, i) => `
    <div class="row res" data-i="${i}" draggable="true" title="${esc(t.path)}\nDouble-click to play · drag to the queue">
      <div class="t"><div>${esc(t.name)}</div><div class="sub">${esc(t.rootName)}${t.rel ? ' › ' + esc(t.rel) : ''}</div></div>
      <span class="fmt">${esc(t.ext)}</span>
      <span class="acts">
        <button class="icon-btn" data-act="play" title="Play now">${icon('playSmall')}</button>
        <button class="icon-btn" data-act="add" title="Add to queue">${icon('plus')}</button>
      </span>
    </div>`).join('') +
    (results.length > RESULT_LIMIT ? `<div class="more">Showing ${RESULT_LIMIT} of ${results.length} — type to narrow down</div>` : '');
}
$('#searchInput').addEventListener('input', debounce(renderResults, 120));
$('#searchInput').addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && results[0]) { e.shiftKey ? addToQueue(results) : playNow(results[0]); }
  if (e.key === 'Escape') { e.target.value = ''; renderResults(); }
});
$('#resultsTitle').addEventListener('click', (e) => { if (e.target.id === 'scopeChip') { S.scope = null; renderFolders(); renderResults(); } });
$('#resultsList').addEventListener('click', (e) => {
  const row = e.target.closest('.res'); if (!row) return;
  const t = results[+row.dataset.i];
  const act = e.target.closest('[data-act]')?.dataset.act;
  if (act === 'add') { addToQueue([t]); }
  else if (act === 'play') playNow(t);
});
$('#resultsList').addEventListener('dblclick', (e) => {
  const row = e.target.closest('.res'); if (!row || e.target.closest('[data-act]')) return;
  playNow(results[+row.dataset.i]);
});
$('#addAllBtn').onclick = () => { if (results.length) addToQueue(results); };

// ================= QUEUE =================
function addToQueue(tracks, at) {
  if (!tracks.length) return;
  const pos = at === undefined ? S.queue.length : at;
  S.queue.splice(pos, 0, ...tracks);
  if (S.current >= pos && S.current !== -1 && at !== undefined) S.current += tracks.length;
  renderQueue(); probeDurations(); save();
  toast(tracks.length === 1 ? `Added “${tracks[0].name}”` : `Added ${tracks.length} songs to the queue`);
}
function playNow(t) {
  const at = S.current >= 0 ? S.current + 1 : S.queue.length;
  S.queue.splice(at, 0, t);
  renderQueue(); probeDurations();
  playIndex(at);
}
function removeFromQueue(i) {
  if (i < 0 || i >= S.queue.length) return;
  S.queue.splice(i, 1);
  if (i === S.current) { stop(true); S.current = -1; showNowPlaying(); }
  else if (i < S.current) S.current--;
  if (S.selected >= S.queue.length) S.selected = S.queue.length - 1;
  renderQueue(); save();
}
function renderQueue() {
  const el = $('#queueList');
  const total = S.queue.reduce((n, t) => n + (durations.get(t.path) || 0), 0);
  $('#queueTitle').textContent = S.queue.length
    ? `${S.theme === 'studio' ? 'Cue list' : 'Queue'} · ${S.queue.length} song${S.queue.length > 1 ? 's' : ''}${total ? ' · ' + fmtTime(total) : ''}`
    : (S.theme === 'studio' ? 'Cue list' : 'Queue');
  if (!S.queue.length) {
    el.innerHTML = `<div class="empty">The queue is empty.<br>Double-click a song, press <b>+</b>, or drag songs here.</div>`;
    return;
  }
  const studio = S.theme === 'studio';
  el.innerHTML = S.queue.map((t, i) => {
    const cur = i === S.current;
    const d = durations.get(t.path);
    const lead = cur ? `<span class="num">${icon(audio.paused ? 'pause' : 'playSmall')}</span>` :
      `<span class="num">${studio ? String(i + 1).padStart(2, '0') : i + 1}</span>`;
    return `
    <div class="row q ${cur ? 'cur' : ''} ${i === S.selected ? 'sel' : ''} ${S.current > i && !S.shuffle ? 'played' : ''}" data-i="${i}" draggable="true" title="${esc(t.path)}">
      <span class="grip">${icon('grip')}</span>${lead}
      <div class="t"><div>${esc(t.name)}</div><div class="sub">${esc(t.rootName)}${t.rel ? ' › ' + esc(t.rel) : ''}</div></div>
      ${studio ? `<span class="fmt">${esc(t.ext)}</span>` : ''}
      <span class="acts">
        <button class="icon-btn" data-act="reveal" title="Show in ${isMac ? 'Finder' : 'Explorer'}">${icon('reveal')}</button>
        <button class="icon-btn" data-act="remove" title="Remove from queue">${icon('x')}</button>
      </span>
      <span class="dur">${d ? fmtTime(d) : ''}</span>
    </div>`;
  }).join('');
}
$('#queueList').addEventListener('click', (e) => {
  const row = e.target.closest('.q'); if (!row) return;
  const i = +row.dataset.i;
  const act = e.target.closest('[data-act]')?.dataset.act;
  if (act === 'remove') return removeFromQueue(i);
  if (act === 'reveal') return api.reveal(S.queue[i].path);
  S.selected = i; renderQueue();
});
$('#queueList').addEventListener('dblclick', (e) => {
  const row = e.target.closest('.q'); if (!row || e.target.closest('[data-act]')) return;
  playIndex(+row.dataset.i);
});
$('#clearBtn').onclick = () => {
  if (!S.queue.length) return;
  const keep = S.current >= 0 && !audio.paused ? S.queue[S.current] : null;
  S.queue = keep ? [keep] : []; S.current = keep ? 0 : -1; S.selected = -1;
  if (!keep) { stop(true); showNowPlaying(); }
  renderQueue(); save();
  toast(keep ? 'Queue cleared (kept the playing song)' : 'Queue cleared');
};

// ---- drag & drop: reorder queue, drag from results ----
let drag = null; // {type:'queue', from} | {type:'results', tracks}
$('#resultsList').addEventListener('dragstart', (e) => {
  const row = e.target.closest('.res'); if (!row) return;
  drag = { type: 'results', tracks: [results[+row.dataset.i]] };
  e.dataTransfer.effectAllowed = 'copy'; e.dataTransfer.setData('text/plain', 'track');
});
const qList = $('#queueList');
qList.addEventListener('dragstart', (e) => {
  const row = e.target.closest('.q'); if (!row) return;
  drag = { type: 'queue', from: +row.dataset.i };
  row.classList.add('dragging');
  e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', 'queue');
});
function clearDropMarks() { qList.querySelectorAll('.drop-before,.drop-after,.dragging').forEach(r => r.classList.remove('drop-before', 'drop-after', 'dragging')); }
function dropIndex(e) {
  const row = e.target.closest('.q');
  if (!row) return S.queue.length;
  const r = row.getBoundingClientRect();
  return +row.dataset.i + (e.clientY > r.top + r.height / 2 ? 1 : 0);
}
qList.addEventListener('dragover', (e) => {
  if (!drag) return;
  e.preventDefault();
  qList.querySelectorAll('.drop-before,.drop-after').forEach(r => r.classList.remove('drop-before', 'drop-after'));
  const row = e.target.closest('.q');
  if (row) { const r = row.getBoundingClientRect(); row.classList.add(e.clientY > r.top + r.height / 2 ? 'drop-after' : 'drop-before'); }
});
qList.addEventListener('drop', (e) => {
  if (!drag) return;
  e.preventDefault(); e.stopPropagation();
  let to = dropIndex(e);
  if (drag.type === 'results') addToQueue(drag.tracks, to);
  else {
    const from = drag.from;
    if (to > from) to--;
    if (to !== from) {
      const curTrack = S.queue[S.current];
      const [t] = S.queue.splice(from, 1);
      S.queue.splice(to, 0, t);
      S.current = curTrack ? S.queue.indexOf(curTrack) : -1;
      S.selected = to;
      renderQueue(); save();
    }
  }
  clearDropMarks(); drag = null;
});
document.addEventListener('dragend', () => { clearDropMarks(); drag = null; });

// ---- durations (read lazily from file metadata) ----
const probe = new Audio(); probe.preload = 'metadata'; probe.muted = true;
let probing = false;
function probeDurations() {
  if (probing) return;
  const t = S.queue.find(t => !durations.has(t.path));
  if (!t) return;
  probing = true;
  let done = false;
  const finish = (d) => {
    if (done) return; done = true;
    durations.set(t.path, isFinite(d) ? d : 0);
    probe.removeAttribute('src'); probe.load();
    probing = false; renderQueueDebounced(); setTimeout(probeDurations, 0);
  };
  probe.onloadedmetadata = () => finish(probe.duration);
  probe.onerror = () => finish(0);
  setTimeout(() => finish(0), 6000);
  probe.src = t.url;
}
const renderQueueDebounced = debounce(renderQueue, 150);

// ================= PLAYBACK =================
async function playIndex(i, { autoplay = true, startAt = 0 } = {}) {
  if (i < 0 || i >= S.queue.length) return;
  cancelFade();
  S.current = i;
  const t = S.queue[i];
  audio.src = t.url;
  audio.loop = S.loopMode === 'one';
  if (startAt) audio.addEventListener('loadedmetadata', () => { audio.currentTime = Math.min(startAt, audio.duration - 1 || 0); }, { once: true });
  showNowPlaying();
  renderQueue();
  scrollCurrentIntoView();
  if (autoplay) {
    try { await audio.play(); } catch (err) { if (err.name !== 'AbortError') { toast(`Can't play “${t.name}”`); } }
  }
  save();
}
function scrollCurrentIntoView() {
  const row = qList.querySelector('.row.cur');
  if (row) row.scrollIntoView({ block: 'nearest' });
}
function togglePlay() {
  if (S.current < 0) {
    if (S.queue.length) playIndex(S.selected >= 0 ? S.selected : 0);
    else if (results.length) { addToQueue(results.slice(0, 1)); playIndex(S.queue.length - 1); }
    return;
  }
  if (!audio.src) return playIndex(S.current);
  if (audio.paused) { cancelFade(); audio.play().catch(() => {}); } else audio.pause();
}
function stop(silent) {
  cancelFade();
  audio.pause();
  if (audio.src) audio.currentTime = 0;
  if (!silent) renderQueue();
}
function nextIndex(auto) {
  const n = S.queue.length; if (!n) return -1;
  if (S.shuffle && n > 1) {
    let j; do { j = Math.floor(Math.random() * n); } while (j === S.current);
    return j;
  }
  if (S.current + 1 < n) return S.current + 1;
  if (S.loopMode === 'all' || !auto) return S.loopMode === 'all' ? 0 : -1;
  return -1;
}
function next(auto = false) {
  if (S.current >= 0) S.shuffleHistory.push(S.current);
  const j = nextIndex(auto);
  if (j === -1) { if (auto) { stop(); toast('End of queue'); } return; }
  playIndex(j);
}
function prev() {
  if (audio.currentTime > 3) { audio.currentTime = 0; return; }
  let j;
  if (S.shuffle && S.shuffleHistory.length) j = S.shuffleHistory.pop();
  else j = S.current - 1;
  if (j < 0) j = S.loopMode === 'all' ? S.queue.length - 1 : 0;
  playIndex(j);
}
audio.addEventListener('ended', () => next(true));
audio.addEventListener('play', updatePlayState);
audio.addEventListener('pause', updatePlayState);
let errorRun = 0;
audio.addEventListener('playing', () => { errorRun = 0; });
audio.addEventListener('error', () => {
  if (S.current < 0 || !audio.src) return;
  errorRun++;
  if (errorRun >= S.queue.length) { toast("Couldn't play any song in the queue"); errorRun = 0; return; }
  toast(`Couldn't play “${S.queue[S.current]?.name}” — skipping`);
  setTimeout(() => next(true), 600);
});
audio.addEventListener('loadedmetadata', () => {
  const t = S.queue[S.current];
  if (t && isFinite(audio.duration)) { durations.set(t.path, audio.duration); renderQueueDebounced(); }
  updateTime();
});
let lastSave = 0;
audio.addEventListener('timeupdate', () => {
  updateTime();
  if (Date.now() - lastSave > 5000) { lastSave = Date.now(); save(); }
});

function updatePlayState() {
  setIcon($('#playBtn'), audio.paused ? 'play' : 'pause');
  if ('mediaSession' in navigator) navigator.mediaSession.playbackState = audio.paused ? 'paused' : 'playing';
  renderQueue();
}
const seek = $('#seek');
let seeking = false;
function updateTime() {
  const d = audio.duration, c = audio.currentTime;
  $('#curTime').textContent = fmtTime(c);
  $('#durTime').textContent = fmtTime(d);
  if (!seeking) { const p = d ? c / d * 1000 : 0; seek.value = p; seek.style.setProperty('--p', p / 10 + '%'); }
}
seek.addEventListener('input', () => {
  seeking = true;
  seek.style.setProperty('--p', seek.value / 10 + '%');
  if (audio.duration) $('#curTime').textContent = fmtTime(seek.value / 1000 * audio.duration);
});
seek.addEventListener('change', () => {
  if (audio.duration) audio.currentTime = seek.value / 1000 * audio.duration;
  seeking = false;
});

function showNowPlaying() {
  const t = S.queue[S.current];
  $('#npTitle').textContent = t ? t.name : 'Nothing playing';
  $('#npSub').textContent = t ? t.rootName + (t.rel ? ' › ' + t.rel : '') : 'Add songs from the left to start';
  $('#npFmt').textContent = t ? t.ext : '';
  const art = $('#art');
  if (t && S.theme !== 'studio') {
    const h = hashHue(t.name);
    art.style.background = `linear-gradient(135deg, hsl(${h} 75% 62%), hsl(${(h + 60) % 360} 80% 60%))`;
  } else art.style.background = '';
  document.title = t ? `${t.name} — Audio Player` : 'Audio Player';
  if ('mediaSession' in navigator) {
    navigator.mediaSession.metadata = t ? new MediaMetadata({ title: t.name, artist: t.rootName, album: t.rel || t.rootName }) : null;
  }
  if (!t) updateTime();
}

// ---- loop / shuffle ----
function setLoop(mode) {
  S.loopMode = mode;
  audio.loop = mode === 'one';
  $('#loopAllBtn').classList.toggle('on', mode === 'all');
  $('#loopOneBtn').classList.toggle('on', mode === 'one');
  save();
}
$('#loopAllBtn').onclick = () => { setLoop(S.loopMode === 'all' ? 'off' : 'all'); toast(S.loopMode === 'all' ? 'Loop all: on' : 'Loop: off'); };
$('#loopOneBtn').onclick = () => { setLoop(S.loopMode === 'one' ? 'off' : 'one'); toast(S.loopMode === 'one' ? 'Loop one: on' : 'Loop: off'); };
function cycleLoop() { const m = { off: 'all', all: 'one', one: 'off' }[S.loopMode]; setLoop(m); toast(m === 'off' ? 'Loop: off' : `Loop ${m}: on`); }
function setShuffle(on) { S.shuffle = on; S.shuffleHistory = []; $('#shuffleBtn').classList.toggle('on', on); renderQueue(); save(); }
$('#shuffleBtn').onclick = () => { setShuffle(!S.shuffle); toast(S.shuffle ? 'Shuffle: on' : 'Shuffle: off'); };

// ---- transport buttons ----
$('#playBtn').onclick = togglePlay;
$('#nextBtn').onclick = () => next(false);
$('#prevBtn').onclick = prev;
$('#stopBtn').onclick = () => stop();

// ---- fade out ----
let fadeTimer = null;
function cancelFade() {
  if (!fadeTimer) return;
  clearInterval(fadeTimer); fadeTimer = null; fading = false;
  applyVolume();
}
$('#fadeBtn').onclick = () => {
  if (audio.paused || fading) return;
  fading = true;
  const start = audio.volume, steps = S.fadeLen * 20; let k = 0;
  fadeTimer = setInterval(() => {
    k++; audio.volume = Math.max(0, start * (1 - k / steps));
    if (k >= steps) { clearInterval(fadeTimer); fadeTimer = null; fading = false; audio.pause(); applyVolume(); }
  }, 50);
};

// ---- volume ----
const vol = $('#volume');
function applyVolume() {
  if (!fading) audio.volume = S.muted ? 0 : Math.pow(S.volume / 100, 2); // perceptual curve
  vol.value = S.volume;
  vol.style.setProperty('--p', (S.muted ? 0 : S.volume) + '%');
  setIcon($('#muteBtn'), S.muted || S.volume === 0 ? 'mute' : S.volume < 50 ? 'volLow' : 'vol');
}
vol.addEventListener('input', () => { S.volume = +vol.value; S.muted = false; applyVolume(); save(); });
vol.addEventListener('wheel', (e) => { e.preventDefault(); changeVolume(e.deltaY < 0 ? 5 : -5); }, { passive: false });
$('#muteBtn').onclick = () => { S.muted = !S.muted; applyVolume(); save(); };
function changeVolume(d) { S.volume = clamp(S.volume + d, 0, 100); S.muted = false; applyVolume(); save(); }

// ================= SOUND OUTPUT (sound card) =================
async function refreshDevices() {
  let devs = [];
  try { devs = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === 'audiooutput'); } catch {}
  const opts = [];
  const seen = new Set();
  for (const [n, d] of devs.entries()) {
    if (seen.has(d.deviceId)) continue; seen.add(d.deviceId);
    let label = d.label || `Output device ${n + 1}`;
    if (d.deviceId === 'default') label = 'System default' + (d.label ? ` (${d.label.replace(/^Default\s*-\s*/i, '')})` : '');
    if (d.deviceId === 'communications') label = 'Communications' + (d.label ? ` (${d.label.replace(/^Communications\s*-\s*/i, '')})` : '');
    opts.push({ id: d.deviceId, label });
  }
  if (!opts.some(o => o.id === 'default')) opts.unshift({ id: 'default', label: 'System default' });
  const missing = S.outputDeviceId !== 'default' && !opts.some(o => o.id === S.outputDeviceId);
  const html = opts.map(o => `<option value="${esc(o.id)}">${esc(o.label)}</option>`).join('');
  for (const sel of [$('#outputSelect'), $('#outputSelect2')]) { sel.innerHTML = html; }
  if (missing) {
    toast('Saved sound output not found — using system default');
    await setOutput('default', false);
  } else {
    $('#outputSelect').value = $('#outputSelect2').value = S.outputDeviceId;
  }
}
async function setOutput(id, notify = true) {
  try {
    if (typeof audio.setSinkId === 'function') await audio.setSinkId(id === 'default' ? '' : id);
    S.outputDeviceId = id;
    if (notify) toast('Sound output: ' + ($('#outputSelect').selectedOptions[0]?.textContent || id));
  } catch (err) {
    toast("Couldn't switch to that device");
    S.outputDeviceId = 'default';
  }
  $('#outputSelect').value = $('#outputSelect2').value = S.outputDeviceId;
  save();
}
$('#outputSelect').addEventListener('change', (e) => setOutput(e.target.value));
$('#outputSelect2').addEventListener('change', (e) => { $('#outputSelect').value = e.target.value; setOutput(e.target.value); });
$('#refreshDevBtn').onclick = () => { refreshDevices(); toast('Device list refreshed'); };
navigator.mediaDevices?.addEventListener?.('devicechange', debounce(refreshDevices, 400));

// ================= PLAYLISTS =================
function openModal(id) { $(id).hidden = false; }
function closeModals() { document.querySelectorAll('.modal').forEach(m => m.hidden = true); }
document.querySelectorAll('.modal').forEach(m => {
  m.addEventListener('click', (e) => { if (e.target === m || e.target.closest('[data-close]')) closeModals(); });
});
async function renderPlaylists() {
  const list = await api.playlists.list();
  $('#plList').innerHTML = list.length ? list.map(p => `
    <div class="row" data-name="${esc(p.name)}">
      <div class="t"><div>${esc(p.name)}</div><div class="sub">${p.count} song${p.count === 1 ? '' : 's'}</div></div>
      <button data-act="load" title="Replace the queue with this playlist">Load</button>
      <button data-act="append" title="Add to the end of the queue">Append</button>
      <button data-act="delete" class="icon-btn small" title="Delete playlist">${icon('trash')}</button>
    </div>`).join('') : `<div class="empty">No saved playlists yet.</div>`;
}
$('#savePlBtn').onclick = () => { openModal('#playlistModal'); renderPlaylists(); setTimeout(() => $('#plName').focus(), 50); };
$('#loadPlBtn').onclick = () => { openModal('#playlistModal'); renderPlaylists(); };
async function savePlaylist() {
  const name = $('#plName').value.trim();
  if (!name) return toast('Type a name for the playlist');
  if (!S.queue.length) return toast('The queue is empty');
  await api.playlists.save(name, S.queue.map(t => t.path));
  $('#plName').value = ''; renderPlaylists(); toast(`Saved playlist “${name}”`);
}
$('#plSaveBtn').onclick = savePlaylist;
$('#plName').addEventListener('keydown', (e) => { if (e.key === 'Enter') savePlaylist(); });
function loadTracks(tracks, replace, missing, label) {
  if (replace) { stop(true); S.queue = []; S.current = -1; S.selected = -1; showNowPlaying(); }
  S.queue.push(...tracks);
  renderQueue(); probeDurations(); save();
  toast(`${replace ? 'Loaded' : 'Appended'} “${label}” — ${tracks.length} songs${missing ? ` (${missing} missing)` : ''}`);
}
$('#plList').addEventListener('click', async (e) => {
  const row = e.target.closest('[data-name]'); const act = e.target.closest('[data-act]')?.dataset.act;
  if (!row || !act) return;
  const name = row.dataset.name;
  if (act === 'delete') { await api.playlists.remove(name); renderPlaylists(); toast(`Deleted “${name}”`); return; }
  const r = await api.playlists.load(name);
  loadTracks(r.tracks, act === 'load', r.missing, name);
  closeModals();
});
$('#m3uImportBtn').onclick = async () => {
  const r = await api.playlists.importM3U(); if (!r) return;
  loadTracks(r.tracks, false, r.missing, r.name); closeModals();
};
$('#m3uExportBtn').onclick = async () => {
  if (!S.queue.length) return toast('The queue is empty');
  if (await api.playlists.exportM3U(S.queue.map(t => t.path), $('#plName').value.trim() || 'Queue')) toast('Playlist exported');
};

// ================= SETTINGS =================
$('#settingsBtn').onclick = () => { refreshDevices(); openModal('#settingsModal'); };
$('#themeSelect').addEventListener('change', (e) => applyTheme(e.target.value));
$('#themeCards').addEventListener('click', (e) => { const b = e.target.closest('[data-theme]'); if (b) applyTheme(b.dataset.theme); });
$('#fadeLen').addEventListener('change', (e) => { S.fadeLen = +e.target.value; save(); });
$('#globalKeys').addEventListener('change', (e) => { S.globalShortcuts = e.target.checked; api.setGlobalShortcuts(S.globalShortcuts); save(); });
if (isMac) document.querySelectorAll('.mod').forEach(m => m.textContent = '⌘');

// ================= KEYBOARD =================
document.addEventListener('keydown', (e) => {
  const typing = e.target.matches('input[type=text], input[type=search], textarea, select');
  const mod = isMac ? e.metaKey : e.ctrlKey;
  if (mod && e.key.toLowerCase() === 'f') { e.preventDefault(); $('#searchInput').focus(); $('#searchInput').select(); return; }
  if (e.key === 'Escape') { closeModals(); if (typing) e.target.blur(); return; }
  if (typing || !$('#settingsModal').hidden || !$('#playlistModal').hidden) return;
  switch (e.key) {
    case ' ': e.preventDefault(); togglePlay(); break;
    case 'ArrowRight': e.preventDefault(); mod ? next(false) : (audio.currentTime = Math.min(audio.currentTime + 5, audio.duration || 0)); break;
    case 'ArrowLeft': e.preventDefault(); mod ? prev() : (audio.currentTime = Math.max(audio.currentTime - 5, 0)); break;
    case 'ArrowUp': e.preventDefault(); changeVolume(5); break;
    case 'ArrowDown': e.preventDefault(); changeVolume(-5); break;
    case 'm': case 'M': S.muted = !S.muted; applyVolume(); save(); break;
    case 'l': case 'L': cycleLoop(); break;
    case 's': case 'S': if (!mod) { setShuffle(!S.shuffle); toast(S.shuffle ? 'Shuffle: on' : 'Shuffle: off'); } break;
    case 'Delete': case 'Backspace': if (S.selected >= 0) removeFromQueue(S.selected); break;
    case 'Enter': if (S.selected >= 0) playIndex(S.selected); break;
  }
});
// global shortcuts from the main process
api.onCommand((cmd) => {
  ({ toggle: togglePlay, next: () => next(false), prev, volUp: () => changeVolume(5), volDown: () => changeVolume(-5) })[cmd]?.();
});
// hardware media keys / OS media controls
if ('mediaSession' in navigator) {
  const ms = navigator.mediaSession;
  ms.setActionHandler('play', () => togglePlay());
  ms.setActionHandler('pause', () => audio.pause());
  ms.setActionHandler('stop', () => stop());
  ms.setActionHandler('previoustrack', prev);
  ms.setActionHandler('nexttrack', () => next(false));
  try { ms.setActionHandler('seekto', (d) => { audio.currentTime = d.seekTime; }); } catch {}
}

// ================= OS DRAG & DROP (folders / files) =================
let dragDepth = 0;
const isExternal = (e) => !drag && [...(e.dataTransfer?.types || [])].includes('Files');
window.addEventListener('dragenter', (e) => { if (isExternal(e)) { dragDepth++; $('#dropHint').classList.add('show'); } });
window.addEventListener('dragleave', (e) => { if (isExternal(e) && --dragDepth <= 0) { dragDepth = 0; $('#dropHint').classList.remove('show'); } });
window.addEventListener('dragover', (e) => { if (isExternal(e)) e.preventDefault(); });
window.addEventListener('drop', async (e) => {
  if (!isExternal(e)) return;
  e.preventDefault(); dragDepth = 0; $('#dropHint').classList.remove('show');
  const paths = [...e.dataTransfer.files].map(f => api.pathForFile(f)).filter(Boolean);
  const { folders, tracks } = await api.classifyPaths(paths);
  if (folders.length) addFolders(folders);
  if (tracks.length) addToQueue(tracks);
});

// ================= STARTUP =================
(async function init() {
  hydrateIcons();
  const cfg = await api.getConfig();
  Object.assign(S.layout, cfg.layout || {});
  S.volume = cfg.volume ?? 80; S.muted = !!cfg.muted;
  S.fadeLen = cfg.fadeLen || 3; $('#fadeLen').value = String(S.fadeLen);
  S.globalShortcuts = cfg.globalShortcuts !== false; $('#globalKeys').checked = S.globalShortcuts;
  S.outputDeviceId = cfg.outputDeviceId || 'default';
  applyLayout();
  applyTheme(cfg.theme || 'midnight');
  setLoop(cfg.loopMode || 'off');
  setShuffle(!!cfg.shuffle);
  applyVolume();

  S.folders = (cfg.folders || []).map(f => ({ path: f.path, enabled: f.enabled !== false, tracks: [], scanning: true }));
  renderFolders(); renderResults();
  S.folders.forEach(scan);

  if (cfg.queue?.length) {
    S.queue = await api.tracksFromPaths(cfg.queue);
    renderQueue(); probeDurations();
    const cur = cfg.current >= 0 ? S.queue.findIndex(t => t.path === cfg.queue[cfg.current]) : -1;
    if (cur >= 0) playIndex(cur, { autoplay: false, startAt: cfg.position || 0 });
  } else renderQueue();

  await refreshDevices();
  if (S.outputDeviceId !== 'default') await setOutput(S.outputDeviceId, false);
})();
window.addEventListener('beforeunload', () => save());
