/* BK Audio Player — renderer */
'use strict';
// `api` is provided by preload.js (contextBridge) as a global
// Settings lives in its own window; `$` also finds elements there while it is open
let settingsWin = null, ytWin = null;
const $ = (s) => document.querySelector(s) || (settingsWin && !settingsWin.closed ? settingsWin.document.querySelector(s) : null) ||
  (ytWin && !ytWin.closed ? ytWin.document.querySelector(s) : null);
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
  repeat1: '<path d="M17 2l4 4-4 4"/><path d="M3 11V9a3 3 0 0 1 3-3h15"/><path d="M7 22l-4-4 4-4"/><path d="M21 13v2a3 3 0 0 1-3 3H3"/><path d="M10.6 10.2 12.4 9v6.2" stroke-width="2.4"/>',
  vol: '<path d="M11 5 6 9H2v6h4l5 4z" fill="currentColor"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M19 5a10 10 0 0 1 0 14"/>',
  volLow: '<path d="M11 5 6 9H2v6h4l5 4z" fill="currentColor"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/>',
  mute: '<path d="M11 5 6 9H2v6h4l5 4z" fill="currentColor"/><path d="M22 9l-6 6"/><path d="M16 9l6 6"/>',
  speaker: '<rect x="5" y="2" width="14" height="20" rx="2"/><circle cx="12" cy="14" r="4"/><circle cx="12" cy="6.5" r="1" fill="currentColor"/>',
  print: '<path d="M7 9V3.5h10V9"/><rect x="3.5" y="9" width="17" height="8" rx="1.8"/><path d="M7 14.5h10v6H7z"/>',
  calendar: '<rect x="3.5" y="5" width="17" height="15.5" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/><path d="M8 14h.01M12 14h.01M16 14h.01M8 17h.01M12 17h.01" stroke-width="2.4"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  check: '<path d="M5 12l5 5 9-10" stroke-width="3"/>',
  undo: '<path d="M8 4L4 8l4 4"/><path d="M4 8h10a5 5 0 0 1 0 10H9"/>',
  pin: '<path d="M9 3h6l-1 7 3.5 3.5V15h-11v-1.5L10 10z"/><path d="M12 15v6"/>',
  timer: '<circle cx="12" cy="13.5" r="7.5"/><path d="M12 9.5v4l2.5 2"/><path d="M9.5 2.5h5"/>',
  between: '<path d="M3 7c7 0 11 10 18 10"/><path d="M3 17c7 0 11-10 18-10"/>',
  silence: '<path d="M5 5v14M19 5v14"/><path d="M9.5 12h.01M12 12h.01M14.5 12h.01" stroke-width="2.6"/>',
  folder: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  refresh: '<path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/>',
  save: '<path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><path d="M17 21v-8H7v8M7 3v5h8"/>',
  list: '<path d="M8 6h13M8 12h13M8 18h13"/><circle cx="3.5" cy="6" r="1" fill="currentColor"/><circle cx="3.5" cy="12" r="1" fill="currentColor"/><circle cx="3.5" cy="18" r="1" fill="currentColor"/>',
  trash: '<path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14"/>',
  note: '<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3" fill="currentColor"/><circle cx="18" cy="16" r="3" fill="currentColor"/>',
  grip: '<circle cx="9" cy="6" r="1.3" fill="currentColor"/><circle cx="15" cy="6" r="1.3" fill="currentColor"/><circle cx="9" cy="12" r="1.3" fill="currentColor"/><circle cx="15" cy="12" r="1.3" fill="currentColor"/><circle cx="9" cy="18" r="1.3" fill="currentColor"/><circle cx="15" cy="18" r="1.3" fill="currentColor"/>',
  headphones: '<path d="M3 18v-6a9 9 0 0 1 18 0v6"/><path d="M21 19a2 2 0 0 1-2 2h-1v-6h3zM3 19a2 2 0 0 0 2 2h1v-6H3z" fill="currentColor"/>',
  heart: '<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8z"/>',
  heartFill: '<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8z" fill="currentColor"/>',
  top: '<path d="M5 4h14"/><path d="M12 20V9"/><path d="M7 13l5-5 5 5"/>',
  bottom: '<path d="M5 20h14"/><path d="M12 4v11"/><path d="M7 11l5 5 5-5"/>',
  playNext: '<path d="M3 6h12M3 12h8M3 18h8"/><path d="M15 12v8l6-4z" fill="currentColor"/>',
  speed: '<path d="M12 14l4-4"/><path d="M3.3 19a10 10 0 1 1 17.4 0"/>',
  moon: '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  rec: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4" fill="currentColor" stroke="none"/>',
  marker: '<path d="M7 4h10v9l-5 6.5L7 13z"/>',
  unlock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 7.6-1.7"/>',
  announce: '<path d="M3 10v4h3l8 4V6l-8 4z"/><path d="M17.5 9a4.5 4.5 0 0 1 0 6"/><path d="M7 14v4.2a.8.8 0 0 0 .8.8H10"/>',
  scissors: '<circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M20 4 8.12 15.88M14.47 14.48 20 20M8.12 8.12 12 12"/>',
  hourglass: '<path d="M6 2h12M6 22h12"/><path d="M7 2v4c0 2 5 4 5 6s-5 4-5 6v4M17 2v4c0 2-5 4-5 6s5 4 5 6v4"/>',
  timeline: '<path d="M3 12h18"/><circle cx="7" cy="12" r="2" fill="currentColor"/><path d="M7 5h6M15 19h5M7 5v5M17 14v5"/><circle cx="17" cy="12" r="2"/>',
  chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  folderOpen: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v1H7l-4 9z"/><path d="M3 19l3-8h16l-3 8z"/>',
  dot: '',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>',
  up: '<path d="M12 19V5M6 11l6-6 6 6"/>',
  down2: '<path d="M12 5v14M6 13l6 6 6-6"/>',
  stopEach: '<path d="M5 5v14l9-7z" fill="currentColor" stroke="none"/><rect x="16" y="5" width="3" height="14" rx="1" fill="currentColor" stroke="none"/>',
  sidebar: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16"/><path d="M5 8h2M5 11h2" stroke-width="1.6"/>',
  more: '<circle cx="5" cy="12" r="1.6" fill="currentColor"/><circle cx="12" cy="12" r="1.6" fill="currentColor"/><circle cx="19" cy="12" r="1.6" fill="currentColor"/>',
  mini: '<rect x="2" y="4" width="20" height="16" rx="2"/><rect x="11" y="12" width="9" height="6" rx="1" fill="currentColor"/>',
  expand: '<path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/>',
  shuffleOnce: '<path d="M16 3h5v5"/><path d="M4 20 21 3"/><path d="M21 16v5h-5"/><path d="M15 15l6 6"/><path d="M4 4l5 5"/>',
  sortAZ: '<path d="M4 6h10M4 12h7M4 18h4"/><path d="M18 5v14M15 16l3 3 3-3"/>',
  reverse: '<path d="M7 4v16M3 16l4 4 4-4"/><path d="M17 20V4M13 8l4-4 4 4"/>',
  dedupe: '<rect x="3" y="3" width="12" height="12" rx="2"/><path d="M9 21h10a2 2 0 0 0 2-2V9"/>',
  chev: '<path d="M9 6l6 6-6 6" stroke-width="2.5"/>',
  playSmall: '<path d="M8 5v14l11-7z" fill="currentColor" stroke="none"/>',
  reveal: '<path d="M14 3h7v7"/><path d="M10 14 21 3"/><path d="M21 14v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5"/>',
  video: '<rect x="2.5" y="6" width="13" height="12" rx="2.5"/><path d="M15.5 10.5 21.5 7v10l-6-3.5z"/>',
  yt: '<rect x="2" y="5" width="20" height="14" rx="4"/><path d="M10 9v6l5.2-3z" fill="currentColor" stroke="none"/>',
  download: '<path d="M12 4v11M7 10l5 5 5-5"/><path d="M5 20h14"/>',
  clearEnd: '<path d="M3 6h13M3 11h10M3 16h6"/><path d="M14.5 14.5l6 6M20.5 14.5l-6 6"/>',
  removePlayed: '<path d="M3 6h13M3 11h13M3 16h8"/><path d="M14.5 17.5h6.5"/>',
  back10: '<path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3L4.5 9"/><path d="M4.5 4.5V9H9"/><text x="13" y="15.6" text-anchor="middle" font-size="7.5" font-weight="700" font-family="Arial, sans-serif" fill="currentColor" stroke="none">10</text>',
  fwd10: '<path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3L19.5 9"/><path d="M19.5 4.5V9H15"/><text x="11" y="15.6" text-anchor="middle" font-size="7.5" font-weight="700" font-family="Arial, sans-serif" fill="currentColor" stroke="none">10</text>',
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
let toastTimer, lastToast = '';
// remote control: declared early because the queue and save() tell it about changes
let remoteOn = false, remotePushTimer = null, remotePushAt = 0, lastRemoteJSON = '';
const remoteVer = { queue: 0, devices: 0, playlists: 0, settings: 0 };   // the phone / tablet fetches a list again when its number changes (settings: Companion's QR code links)
let devSig = '';
// Scheduler (scheduler.js says when; this window plays): the run on the player's own card, songs alongside on another card
let schedRun = null, schedN = 0, schedInternal = false, schedAlong = null;
// shortcut names on a Mac: ⌘ instead of Ctrl, ⌥ instead of Alt, ⇧ instead of Shift (messages, tooltips, menus)
function modKeys(s) {
  if (!isMac) return String(s);
  return String(s).replace(/Ctrl\/⌘/g, '⌘').replace(/Ctrl ?\+ ?/g, '⌘').replace(/Alt ?\+ ?/g, '⌥').replace(/Shift ?\+ ?/g, '⇧').replace(/\bCtrl\b/g, '⌘');
}
function toast(msg, ms = 2600) {
  lastToast = String(msg || ''); const t = $('#toast'); t.textContent = modKeys(msg); t.classList.add('show'); clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), ms);
  if (remoteOn && lastToast) api.remote.toast?.(lastToast);   // phones / tablets show the player's messages too
}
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
  outputDeviceId: 'default', outputDeviceName: '',   // sound card picked in Settings (kept until the user picks another)
  fadeLen: 3,
  globalShortcuts: true,
  scope: null,          // {root, key} — library folder (key '') or subfolder (key 'A/B') to browse
  expanded: new Set(),  // open folders in the tree: 'root|key'
  favs: [],             // favourite tracks (newest first)
  recent: [],           // [{track, ts}] recently played (newest first)
  counts: {},           // path -> {track, n, last} play counts
  resume: {},           // path -> seconds, for long tracks
  resumeLong: true,
  speed: 1,
  timeMode: 'left',
  stopEach: false,       // cue mode: stop after every song
  transition: 'none',    // between songs: none | gap2 gap5 gap10 gap30 | fade3 fade5 fade8
  leveling: false,       // even out loudness
  miniMinimize: true,    // minimize the main window when the mini player opens
  miniBounds: null,
  textSize: 1,
  show: {},             // key -> false when hidden in Settings > Show / hide
  uiZoom: 'auto',
  cueDeviceId: 'default', cueDeviceName: '', cueVolume: 80, cueSpeed: 1,
  cueOn: true,           // pre-listen turned on (Settings › Sound output); off hides every pre-listen control
  playerName: '',        // the player's own name (Settings › Display); '' = this computer's name
  ytChannels: [],        // YouTube live channels (Settings › YouTube): [{ url: the channel's live page, name }]
  layout: { leftPct: 38, leftPctStacked: 45, foldersPct: 45 },
  shuffleHistory: [],
  mediaFilter: 'all',    // song list: all | songs | videos
  ytInfo: {},            // YouTube video id -> { t: title, c: channel, d: seconds } (so titles show at once)
  ytAddLib: true,        // add the YouTube save folder to the library
  ytMode: 'stream',      // Add from YouTube: stream | download
  ytWhere: 'end',        // Add from YouTube: end | next
  ytQuality: '192',      // MP3 kbps for downloads
  clearEnd: false,       // clear the queue list when the last song has finished
  removePlayed: false,   // each song leaves the queue after it has played (or when Next skips it)
  resumeOnStart: false,  // when the app opens, carry on playing if it was playing when it was closed
};
const durations = new Map(); // path -> seconds
// lengths in the Songs list (Settings › Show / hide — off unless switched on): read only for the rows on screen
var resDurObs = null, resDurCells = new Map(), resWant = new Map();   // path → its cell; path → a song on screen whose length isn't known yet

// ---- video files & YouTube: only their sound is played ----
const VIDEO_EXTS = new Set(['MP4', 'M4V', 'MOV', 'MKV', 'AVI', 'WMV', 'FLV', 'MPG', 'MPEG']);
const isYt = (t) => !!(t && t.yt);
// a YouTube live stream (on air): plays (Stream only), has no length — LIVE instead — and reconnects when its feed drops
const isLive = (t) => !!(t && t.yt && S.ytInfo[t.yt] && S.ytInfo[t.yt].l);
// a YouTube channel's live page (…/channel/UC…/live, …/@name/live): what it streams live at that moment (the
// Scheduler plays it at set times; the YouTube window and the phone take it too) — the same in main.js
const LIVE_PAGE_RE = /^https?:\/\/(?:www\.|m\.)?youtube\.com\/((?:@[\w.-]+|channel\/[\w-]+|c\/[\w.-]+|user\/[\w.-]+))\/live\/?(?:[?#].*)?$/i;
function liveLinkOf(text) {
  let t = String(text || '').trim();
  if (t && !/^https?:/i.test(t)) t = 'https://' + t;
  const m = LIVE_PAGE_RE.exec(t);
  return m ? `https://www.youtube.com/${m[1]}/live` : '';
}
// ---- YouTube live channels (Settings › YouTube; the library's "YouTube live"; the phone; the Scheduler): kept by
// the channel's live page, so each plays what the channel streams live then — a broadcast's own link (watch?v=…)
// stops working when it ends (many channels start a new broadcast every day). A channel in a list is an item with
// liveCh; it becomes what the channel streams live now when it is played or added to the queue. ----
function channelLabel(url) { const m = /youtube\.com\/(?:channel\/|c\/|user\/)?([^/?#]+)\/live/i.exec(String(url || '')); return m ? decodeURIComponent(m[1]) : 'YouTube live'; }
const isChannel = (t) => !!(t && t.liveCh);
function channelName(url) { const c = (S.ytChannels || []).find(x => x.url === url); return (c && c.name) || channelLabel(url); }
function channelTrack(c) { return { path: c.url, url: c.url, liveCh: c.url, name: c.name || channelLabel(c.url), ext: 'LIVE', root: 'YouTube', rootName: 'YouTube', rel: 'live channel' }; }
// a channel's live page → a queue item of what it streams live now (with its channel: followed to its next
// broadcast), or null when it is not live now (it says so)
async function channelNow(url) {
  const link = liveLinkOf(url); if (!link) return null;
  let v;
  try { v = await api.yt.liveNow(link); } catch (e) { v = { error: String(e?.message || e) }; }
  if (!v || !v.id || !(v.live || v.upcoming)) {
    toast(`“${channelName(link)}” is not live now${v && v.error && !/not live/i.test(v.error) ? ` (${v.error})` : ''}`);
    return null;
  }
  rememberYt({ id: v.id, title: v.title, channel: v.channel, live: true, ch: link });
  return { ...ytTrackOf(v.id), ch: link };
}
// channels in a list → what they stream live now (the ones not live are left out and counted)
async function resolveChannels(list) {
  const out = []; let missed = 0;
  for (const t of list) {
    if (!isChannel(t)) { out.push(t); continue; }
    const r = await channelNow(t.liveCh);
    if (r) out.push(r); else missed++;
  }
  if (out.some(t => t.ch)) save();
  return { list: out, missed };
}
const LIVE_TAG = '<span class="live-tag">LIVE</span>';
const isVideo = (t) => !!t && !t.yt && (t.video === true || (t.video === undefined && VIDEO_EXTS.has(t.ext)));
const viaConverter = new Set();   // songs the built-in player can't open: their sound goes through the converter too
function playUrl(t) {
  if (t.yt) return 'apmedia://local/sound.wav?yt=' + encodeURIComponent(t.yt);
  if (isVideo(t) || viaConverter.has(t.path)) return 'apmedia://local/sound.wav?p=' + encodeURIComponent(t.path);
  return t.url;
}
function setSource(el, t) {
  const u = playUrl(t);
  el.crossOrigin = u.startsWith('apmedia:') ? 'anonymous' : null;   // lets the sound go through the loudness / sound-card chain
  el.src = u;
  reportMediaInUse();
}
// tell the main process which converted sounds (video files, YouTube) are still in use: it stops the other decoders
const reportMediaInUse = debounce(() => {
  const urls = [audio, cue, schedAudio, ...(gf && gf.el ? [gf.el] : [])].map(el => el.getAttribute('src') || '').filter(u => u.startsWith('apmedia:'));
  api.mediaInUse(urls);
}, 300);
// a stopped video / YouTube sound lets go of its decoder (pressing Play opens it again)
function unloadConverted(el) {
  if (!(el.getAttribute('src') || '').startsWith('apmedia:')) return false;
  el.removeAttribute('src'); el.load();
  reportMediaInUse();
  return true;
}
function mediaMark(t) {
  if (isChannel(t)) return `<i class="mmark yt" title="YouTube live channel — plays what the channel streams live now">${svg('yt')}</i>`;
  if (isYt(t)) return `<i class="mmark yt" title="YouTube — only the sound plays">${svg('yt')}</i>`;
  if (isVideo(t)) return `<i class="mmark vid" title="Video file — only the sound plays">${svg('video')}</i>`;
  return '';
}
let favSet = new Set();       // favourite paths
const audio = new Audio();
audio.preload = 'auto';
let fading = false;
const schedAudio = new Audio();   // scheduled songs on another sound card, alongside the music
schedAudio.preload = 'auto';
// Loop one repeats the song — never a scheduled one (it plays once), nor with "Sleep: after this song"
// — nor while a schedule waits for the song to end
const wantLoop = () => S.loopMode === 'one' && S.sleep?.mode !== 'end' && !S.queue[S.current]?.sched && !S.queue[S.current]?.stopAfter && !(initDone && schedSoft());

let initDone = false;   // never save before the saved settings/queue have been loaded
function saveNow() {
  if (!initDone) return;
  pushRemoteState(true);                         // a setting changed: phones / tablets see it at once
  if (typeof tlSoon === 'function') tlSoon();       // (and the timeline follows it)
  // scheduled songs are not saved in the queue (they only play at their time); while they play, the song
  // they interrupted is saved as the current one
  // (a folder's songs are not saved either: the folder entry is; with one of them playing, the folder is the current)
  const keepQ = S.queue.filter(t => !t.sched && !t.ff && !t.fill), curT0 = S.queue[S.current], inRun = !!(curT0 && curT0.sched);
  const curT = curT0 && curT0.ff ? curT0.ff.entry : curT0 || (gapUntil > Date.now() ? gapWall : null);      // (the silence before a folder: that folder)
  api.setConfig({
    folders: S.folders.map(f => ({ path: f.path, enabled: f.enabled })),
    queue: keepQ.map(t => t.path),
    // each song's own timing (play only part of it, wait after it), by its place in the queue
    queueTiming: keepQ.map((t, k) => (t.cut || hasWait(t) || t.stopAfter || t.playAt || t.playFor || t.playUntil ? { k, p: t.path, ...(t.waitUntil ? { wu: t.waitUntil } : {}), ...(t.waitNext ? { wn: 1 } : {}), ...(t.playAt && t.atPass ? { ap: 1 } : {}), ...(t.playAt && t.gapFill !== undefined ? { gf: t.gapFill } : {}), ...(hasWait(t) && t.waitFill ? { wf: t.waitFill } : {}), ...(t.cut ? { cut: t.cut } : {}), ...(t.waitAfter > 0 ? { wait: t.waitAfter } : {}), ...(t.stopAfter ? { stop: 1 } : {}), ...(t.playAt ? { at: t.playAt } : {}), ...(t.playAt && t.endAt ? { ea: t.endAt } : {}), ...(t.playFor ? { pf: t.playFor } : {}), ...(t.playUntil ? { pu: t.playUntil } : {}) } : null)).filter(Boolean),
    current: inRun ? (schedRun && schedRun.interrupted ? keepQ.indexOf(schedRun.interrupted) : -1) : keepQ.indexOf(curT),
    position: inRun ? (schedRun ? schedRun.position : 0) : curT0 && curT0.ff ? 0 : curT0 && curT0.keepPos && !audio.getAttribute('src') ? curT0.keepPos : (audio.currentTime || 0),
    loopMode: S.loopMode, shuffle: S.shuffle, volume: S.volume, muted: S.muted, theme: S.theme,
    outputDeviceId: S.outputDeviceId, outputDeviceName: S.outputDeviceName, fadeLen: S.fadeLen, expanded: [...S.expanded],
    favs: S.favs, recent: S.recent, counts: S.counts, resume: S.resume, resumeLong: S.resumeLong, speed: S.speed, timeMode: S.timeMode, textSize: S.textSize, stopEach: S.stopEach, transition: S.transition, leveling: S.leveling, miniMinimize: S.miniMinimize, miniBounds: S.miniBounds, tlBounds: S.tlBounds, longCut: S.longCut, clock12: !!S.clock12, show: S.show, views: viewsNow(), uiZoom: S.uiZoom, settingsBounds: S.settingsBounds,
    cueDeviceId: S.cueDeviceId, cueDeviceName: S.cueDeviceName, cueVolume: S.cueVolume, cueSpeed: S.cueSpeed, cueOn: S.cueOn, playerName: S.playerName, ytChannels: S.ytChannels, globalShortcuts: S.globalShortcuts, layout: S.layout,
    mediaFilter: S.mediaFilter, ytInfo: S.ytInfo, ytAddLib: S.ytAddLib, ytMode: S.ytMode, ytWhere: S.ytWhere, ytQuality: S.ytQuality, ytBounds: S.ytBounds, clearEnd: S.clearEnd, removePlayed: S.removePlayed,
    resumeOnStart: S.resumeOnStart,                // "carry on playing" when the app opens again
    wasPlaying: inRun ? !!(schedRun && schedRun.wasPlaying) : !!(audio.getAttribute('src') && !audio.paused),
    wasFill: !!(curT0 && curT0.fill),               // (the default folder was playing)
    wasGap: !!gapWall && !!gf.who && !gf.held,      // (music filled the time until the current one's set time)
  });
}
const save = debounce(saveNow, 300);
// while the music plays, every 15 s: only where it is (for “carry on playing” after a power cut) — not all the settings
function savePosition() {
  if (!initDone) return;
  const keepQ = S.queue.filter(t => !t.sched && !t.ff && !t.fill), curT0 = S.queue[S.current], inRun = !!(curT0 && curT0.sched);
  const curT = curT0 && curT0.ff ? curT0.ff.entry : curT0 || (gapUntil > Date.now() ? gapWall : null);      // (the silence before a folder: that folder)
  api.setPosition({
    current: inRun ? (schedRun && schedRun.interrupted ? keepQ.indexOf(schedRun.interrupted) : -1) : keepQ.indexOf(curT),
    position: inRun ? (schedRun ? schedRun.position : 0) : curT0 && curT0.ff ? 0 : curT0 && curT0.keepPos && !audio.getAttribute('src') ? curT0.keepPos : (audio.currentTime || 0),
    wasPlaying: inRun ? !!(schedRun && schedRun.wasPlaying) : !!(audio.getAttribute('src') && !audio.paused),
    wasFill: !!(curT0 && curT0.fill),               // (the default folder was playing)
    wasGap: !!gapWall && !!gf.who && !gf.held,
    resume: S.resume,
  });
}

// ================= THEME =================
function applyTheme(t) {
  S.theme = t;
  const app = $('#app');
  [...app.classList].filter(c => c.startsWith('theme-')).forEach(c => app.classList.remove(c));
  app.classList.add('theme-' + t);
  $('#themeSelect').value = t;
  $('#themeCards').querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.theme === t));
  syncSettingsTheme(); syncMiniTheme(); syncYtTheme(); if (typeof syncTlTheme === 'function') syncTlTheme();
  if (typeof syncWinBar === 'function') requestAnimationFrame(syncWinBar);
  if (typeof metersSync === 'function') metersSync();   // (the waveform is drawn in the theme's colours)
  renderQueue(); // studio shows numbers differently
  showNowPlaying();
  save();
}

// ================= LAYOUT / SPLITTERS =================
const split = $('#split'), leftBox = $('#leftBox'), foldersPane = $('#foldersPane');
let stacked = false;
// While the library is folded away the window is made smaller by exactly the library's size, so the
// queue + player box keeps its size. Everything else must look as before, so the folded part still counts.
function viewSize() {
  const L = S.layout, extra = L.leftHidden ? (L.leftShrink || 0) / currentZoom() : 0;
  return { w: innerWidth + (L.leftAxis === 'y' ? 0 : extra), h: innerHeight + (L.leftAxis === 'y' ? extra : 0) };
}
// window-size classes (used by styles.css instead of @media, so the folded library still counts)
// a window's place and size: true when it differs from the one kept (then it is saved; unchanged: nothing written)
const sameBounds = (a, b) => !!a && !!b && a.x === b.x && a.y === b.y && a.w === b.w && a.h === b.h;
function setViewClasses(box, w, h) {
  if (!box) return;
  box.classList.toggle('vw1000', w <= 1000);
  box.classList.toggle('vw760', w <= 760);
  box.classList.toggle('vw520', w <= 520);
  box.classList.toggle('vh520', h <= 520);
  box.classList.toggle('cmp', w <= 900 || h <= 680);
}
function applyLayout() {
  const L = S.layout, { w, h } = viewSize();
  setViewClasses($('#app'), w, h);
  stacked = (L.leftHidden && typeof L.hiddenStacked === 'boolean') ? L.hiddenStacked : (w < 480 || (w < 640 && h > w));
  split.classList.toggle('stacked', stacked);
  leftBox.style.flexBasis = (stacked ? S.layout.leftPctStacked : S.layout.leftPct) + '%';
  foldersPane.style.flexBasis = S.layout.foldersPct + '%';
  if (typeof applyTlSide === 'function') applyTlSide();
}
function dragSplitter(el, onMove, cursorClass) {
  el.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || e.target.closest('.split-arrow')) return;   // the arrow button is clicked, not dragged
    if (el.id === 'mainSplitter' && S.layout.leftHidden) return;        // nothing to resize while the library is folded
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
$('#mainSplitter').addEventListener('dblclick', () => { if (S.layout.leftHidden) return; S.layout.leftPct = 38; S.layout.leftPctStacked = 45; applyLayout(); save(); });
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
  renderFolders(); save(); syncWatchers();
  if (added) toast(`Added ${added} folder${added > 1 ? 's' : ''} to the library`);
  else if (paths.length) toast(paths.length === 1 ? `“${folderName(paths[0])}” is already in the library` : 'Those folders are already in the library');
}
async function scan(f) {
  f.scanning = true; renderFolders();
  let r = null;
  try { r = await api.scanFolder(f.path); } catch { r = []; }
  const wasMissing = f.missing;
  f.missing = r === null;           // folder / drive not available
  if (f.missing && wasMissing && !f.tracks.length) { f.scanning = false; renderFolders(); return; }   // (still not there: nothing changed)
  if (!f.missing) f.retryN = 0;
  f.tracks = r || [];
  if (wasMissing && !f.missing) { syncWatchers(); toast(`${folderName(f.path)} is available again`); findMissing(S.queue.filter(t => t.missing && String(t.path).startsWith(f.path))); }
  f.tree = buildTree(f.tracks);
  f.scanning = false;
  if (S.scope && S.scope.root === f.path && S.scope.key && !findNode(f.tree, S.scope.key)) S.scope = null;
  renderFolders(); renderResults();
  // (something changed in it while it was being read: read it once more)
  if (f.changed) { delete f.changed; if (S.folders.includes(f)) libraryChanged(f); }
}
// ---- subfolder tree (built from the scanned song paths) ----
const coll = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });
const relShow = (t) => (t.rel || '').split(/[\\/]/).filter(Boolean).join(' › ');
const relKey = (t) => (t.rel || '').split(/[\\/]/).filter(Boolean).join('/');
const expKey = (root, key) => root + '|' + key;
const isScoped = (root, key) => !!S.scope && S.scope.root === root && S.scope.key === key;
function buildTree(tracks) {
  const root = { name: '', key: '', count: 0, children: new Map() };
  for (const t of tracks) {
    root.count++;
    let node = root;
    for (const part of relKey(t).split('/').filter(Boolean)) {
      if (!node.children.has(part)) node.children.set(part, { name: part, key: node.key ? node.key + '/' + part : part, count: 0, children: new Map() });
      node = node.children.get(part);
      node.count++;
    }
  }
  return root;
}
function findNode(tree, key) {
  let node = tree;
  for (const part of key.split('/').filter(Boolean)) { node = node?.children.get(part); if (!node) return null; }
  return node;
}
const kids = (n) => [...n.children.values()].sort((a, b) => coll.compare(a.name, b.name));
const folderName = (p) => p.split(/[\\/]/).filter(Boolean).pop() || p;

function renderSubfolders(f, i, node, depth) {
  return kids(node).map(n => {
    const has = n.children.size > 0;
    const open = has && S.expanded.has(expKey(f.path, n.key));
    return `
    <div class="row subf ${f.enabled ? '' : 'off'} ${isScoped(f.path, n.key) ? 'scoped' : ''}" draggable="true" data-i="${i}" data-key="${esc(n.key)}"
         style="padding-left:${6 + depth * 18}px" title="${esc(n.key.replace(/\//g, ' › '))}\nClick to see the songs in this folder">
      <span class="tw ${has ? '' : 'none'} ${open ? 'open' : ''}" data-act="expand" title="${has ? 'Show subfolders' : ''}">${has ? icon('chev') : ''}</span>
      <span class="ficon">${icon('folder')}</span>
      <div class="t"><div>${esc(n.name)}</div></div>
      <span class="count">${n.count}</span>
    </div>` + (open ? renderSubfolders(f, i, n, depth + 1) : '');
  }).join('');
}
function renderFolders() {
  const el = $('#folderList');
  const keepScroll = el.scrollTop;
  const collRow = (c, ic, label, n) => `
    <div class="row coll ${S.scope?.coll === c ? 'scoped' : ''}" data-coll="${c}" title="Click to see ${label.toLowerCase()}">
      <span class="tw none"></span><span class="ficon coll-ic">${icon(ic)}</span>
      <div class="t"><div>${label}</div></div><span class="count">${n}</span>
    </div>`;
  const parts = [
    isShown('fav') && collRow('fav', 'heartFill', 'Favourites', S.favs.length),
    isShown('recent') && collRow('recent', 'clock', 'Recently played', S.recent.length),
    isShown('most') && collRow('most', 'chart', 'Most played', Object.keys(S.counts).length),
    isShown('live') && collRow('live', 'yt', 'YouTube live', (S.ytChannels || []).length),
  ].filter(Boolean);
  const colls = parts.length ? parts.join('') + `<div class="coll-sep"></div>` : '';
  if (!S.folders.length) {
    el.innerHTML = colls + `<div class="empty">No folders yet.<br>Click <b>Add</b> or drop a folder here.</div>`;
    return;
  }
  el.innerHTML = colls + S.folders.map((f, i) => {
    const has = !!f.tree && f.tree.children.size > 0;
    const open = has && S.expanded.has(expKey(f.path, ''));
    return `
    <div class="row folder ${f.enabled ? '' : 'off'} ${f.missing ? 'missing' : ''} ${isScoped(f.path, '') ? 'scoped' : ''}" draggable="true" data-i="${i}" data-key="" title="${esc(f.path)}\nClick to see only this folder's songs · drag it to the queue">
      <span class="tw ${has ? '' : 'none'} ${open ? 'open' : ''}" data-act="expand" title="${has ? 'Show subfolders' : ''}">${has ? icon('chev') : ''}</span>
      <span class="chk ${f.enabled ? 'on' : ''}" data-act="toggle" title="Include in search">${f.enabled ? icon('check') : ''}</span>
      <span class="ficon">${icon('folder')}</span>
      <div class="t"><div>${esc(folderName(f.path))}</div><div class="sub">${f.missing ? 'Not found — is the drive connected?' : esc(f.path)}</div></div>
      ${f.scanning ? `<span class="count"><i data-icon="refresh" class="spin" style="width:11px;height:11px">${svg('refresh')}</i></span>` : `<span class="count">${f.missing ? '!' : f.tracks.length}</span>`}
      <span class="acts">
        <button class="icon-btn" data-act="rescan" title="Rescan">${icon('refresh')}</button>
        <button class="icon-btn" data-act="remove" title="Remove from library (files are not deleted)">${icon('x')}</button>
      </span>
    </div>` + (open ? renderSubfolders(f, i, f.tree, 1) : '');
  }).join('');
  el.scrollTop = keepScroll;
}
$('#folderList').addEventListener('click', (e) => {
  const cr = e.target.closest('.coll');
  if (cr) { S.scope = S.scope?.coll === cr.dataset.coll ? null : { coll: cr.dataset.coll }; renderFolders(); renderResults(); return; }
  const row = e.target.closest('.folder, .subf'); if (!row) return;
  const i = +row.dataset.i, f = S.folders[i], key = row.dataset.key || '';
  const act = e.target.closest('[data-act]')?.dataset.act;
  if (act === 'expand') {
    if (e.target.closest('.tw.none')) return;
    const k = expKey(f.path, key);
    S.expanded.has(k) ? S.expanded.delete(k) : S.expanded.add(k);
    renderFolders(); save(); return;
  }
  if (act === 'toggle') { f.enabled = !f.enabled; if (!f.enabled && S.scope?.root === f.path) S.scope = null; }
  else if (act === 'rescan') { scan(f); return; }
  else if (act === 'remove') { removeFolder(i); return; }
  else {
    S.scope = isScoped(f.path, key) ? null : { root: f.path, key };
    if (S.scope) {
      f.enabled = true;
      // opening a folder to browse it also shows its subfolders
      if (row.querySelector('.tw:not(.none)')) S.expanded.add(expKey(f.path, key));
    }
  }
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
  const kind = (t) => (isVideo(t) ? ' video' : isYt(t) ? ' youtube' : '');
  const matches = (t) => !terms.length || terms.every(w => (t.name + ' ' + t.rel + ' ' + t.rootName + ' ' + t.ext + kind(t)).toLowerCase().includes(w));
  const mf = mediaFilterOn() ? S.mediaFilter : 'all';
  const fits = (t) => mf === 'all' || (mf === 'videos' ? isVideo(t) : !isVideo(t));
  if (S.scope?.coll) return rankResults(collTracks(S.scope.coll).filter(t => fits(t) && matches(t)), q, terms);
  const out = [];
  for (const f of S.folders) {
    if (!f.enabled || (S.scope && S.scope.root !== f.path)) continue;
    const sk = S.scope?.key || '';
    for (const t of f.tracks) {
      if (mf !== 'all' && !fits(t)) continue;
      if (sk) { const rk = relKey(t); if (rk !== sk && !rk.startsWith(sk + '/')) continue; }
      if (terms.length) {
        const hay = (t.name + ' ' + t.rel + ' ' + t.rootName + ' ' + t.ext + kind(t)).toLowerCase();
        if (!terms.every(w => hay.includes(w))) continue;
      }
      out.push(t);
    }
  }
  return rankResults(out, q, terms);
}

// ---- search ranking: names that START with what you typed come first ----
// Leading track numbers ("075 ", "01 - ") are skipped, so "075 SHIVA BABA" counts as starting with "shiva".
const escRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const bareName = (n) => n.replace(/^[\s\d._\-–—()\[\]#]+/, '');
function wordStart(n, w) {
  return new RegExp('(^|[^\\p{L}\\p{N}\\p{M}])' + escRe(w), 'u').test(n);
}
function searchRank(t, q, first) {
  const n = t.name.toLowerCase(), b = bareName(n);
  if (n.startsWith(q)) return 0;              // name starts with the whole search
  if (b.startsWith(q)) return 1;              // …after a track number
  if (wordStart(n, q)) return 2;              // a word in the name starts with it
  if (n.startsWith(first) || b.startsWith(first)) return 3;
  if (n.includes(q)) return 4;                // somewhere in the name
  if (wordStart(n, first)) return 5;
  if (n.includes(first)) return 6;
  return 7;                                   // matched only by folder name
}
function rankResults(list, q, terms) {
  if (!terms.length) return list;
  const first = terms[0];
  const wordRe = (w) => new RegExp('(^|[^\\p{L}\\p{N}\\p{M}])' + escRe(w), 'u');
  const reQ = wordRe(q), reF = first === q ? reQ : wordRe(first);
  const rows = list.map((t, i) => {
    const n = t.name.toLowerCase(), b = bareName(n);
    const r = n.startsWith(q) ? 0 : b.startsWith(q) ? 1 : reQ.test(n) ? 2 : (n.startsWith(first) || b.startsWith(first)) ? 3
      : n.includes(q) ? 4 : reF.test(n) ? 5 : n.includes(first) ? 6 : 7;        // (the ranks of searchRank, above)
    return { t, i, r, b };
  });
  rows.sort((a, b) => a.r - b.r || coll.compare(a.b, b.b) || a.i - b.i);
  return rows.map(x => x.t);
}
// highlight the matching letters in the song name
function markName(name) {
  const q = $('#searchInput').value.trim();
  if (!q) return esc(name);
  const terms = q.toLowerCase().split(/\s+/).filter(Boolean).sort((a, b) => b.length - a.length);
  const low = name.toLowerCase();
  const ranges = [];
  for (const w of terms) {
    let from = 0, i;
    while ((i = low.indexOf(w, from)) !== -1) { ranges.push([i, i + w.length]); from = i + w.length; }
  }
  if (!ranges.length) return esc(name);
  ranges.sort((a, b) => a[0] - b[0]);
  let out = '', pos = 0;
  for (const [a, b] of ranges) {
    if (a < pos) continue;
    out += esc(name.slice(pos, a)) + '<mark>' + esc(name.slice(a, b)) + '</mark>';
    pos = b;
  }
  return out + esc(name.slice(pos));
}
function updateAddAll(count) {
  const button = $('#addAllBtn');
  const label = count ? `Add ${count.toLocaleString()} ${count === 1 ? 'result' : 'results'}` : 'Add all';
  button.querySelector('span').textContent = label;
  button.title = count ? `${label} to the queue` : 'No matching results to add';
  button.disabled = count === 0;
}

// search box turns red while something is typed in it (the song list is then filtered)
function markSearchActive() { $('#searchInput').closest('.search').classList.toggle('active', !!$('#searchInput').value.trim()); }
function renderResults() {
  markSearchActive();
  results = computeResults();
  updateAddAll(results.length);
  const q = $('#searchInput').value.trim();
  const total = S.folders.filter(f => f.enabled).reduce((n, f) => n + f.tracks.length, 0);
  const scopeF = S.scope && S.folders.find(f => f.path === S.scope.root);
  const scopeName = scopeF ? [folderName(scopeF.path), ...S.scope.key.split('/').filter(Boolean)].join(' › ') : '';
  const collName = { fav: 'Favourites', recent: 'Recently played', most: 'Most played', live: 'YouTube live' }[S.scope?.coll];
  showMediaFilter();
  const noun = mediaFilterOn() && S.mediaFilter === 'videos' ? 'Videos' : 'Songs';
  $('#resultsTitle').innerHTML = (collName ? `${collName} (${results.length})` : q ? `Results (${results.length})` : `${noun} (${results.length})`) +
    (scopeF ? `<span class="scope-chip" id="scopeChip" title="Show all folders">in ${esc(scopeName)} ✕</span>` : '') +
    (collName ? `<span class="scope-chip" id="scopeChip" title="Back to all folders">✕</span>` : '');
  $('#searchInput').placeholder = `Search ${total} song${total === 1 ? '' : 's'} in selected folders…`;
  const el = $('#resultsList');
  if (collName && !results.length) {
    el.innerHTML = `<div class="empty">${q ? `No songs match <b>${esc(q)}</b>.` : { fav: 'No favourites yet.<br>Right-click a song or press ♡ on the player to add one.', recent: 'Nothing played yet.', most: 'Nothing played yet.', live: 'No live channels yet.<br>Add them in Settings › YouTube (the channel’s …/live page).' }[S.scope.coll]}</div>`; return;
  }
  if (!S.folders.length && !collName) { el.innerHTML = `<div class="empty">Add a music folder to see songs here.</div>`; return; }
  if (!results.length) { el.innerHTML = `<div class="empty">${q ? `No songs match <b>${esc(q)}</b>.` : 'No songs in the selected folders.'}</div>`; return; }
  const shown = results.slice(0, RESULT_LIMIT);
  el.innerHTML = shown.map((t, i) => `
    <div class="row res ${rSel.has(t.path) ? 'sel' : ''}" data-i="${i}" data-path="${esc(t.path)}" draggable="true" title="${esc(t.path)}\nDouble-click to add to the end of the queue · drag to the queue · Ctrl/Shift + click to select several">
      <div class="t"><div>${mediaMark(t)}${markName(t.name)}${favMark(t)}</div><div class="sub">${esc(t.rootName)}${t.rel ? ' › ' + esc(relShow(t)) : ''}${extraInfo(t)}</div></div>
      <span class="fmt">${esc(t.ext)}</span>
      <span class="acts">
        <button class="icon-btn" data-act="cue" title="Pre-listen (headphones)">${icon('headphones')}</button>
        <button class="icon-btn" data-act="play" title="Play now">${icon('playSmall')}</button>
        <button class="icon-btn" data-act="add" title="Add to queue">${icon('plus')}</button>
      </span>
      <span class="dur">${durations.get(t.path) > 0 && !isLive(t) ? fmtTime(durations.get(t.path)) : ''}</span>
    </div>`).join('') +
    (results.length > RESULT_LIMIT ? `<div class="more">Showing ${RESULT_LIMIT} of ${results.length} — type to narrow down</div>` : '');
  if (rSel.size) { const have = new Set(shown.map(t => t.path)); for (const p of [...rSel]) if (!have.has(p)) rSel.delete(p); }
  updateSelBar();
  resDurWatch();
}
// the lengths of the songs in this list: a length that isn't known yet is read when its row comes on screen (one
// file at a time, after the queue's songs) and kept for next time — nothing is read while the lengths are hidden
function resDurWatch() {
  if (resDurObs) resDurObs.disconnect();
  resDurCells.clear(); resWant.clear();
  if (!isShown('resDur')) return;
  const list = $('#resultsList');
  if (!resDurObs) resDurObs = new IntersectionObserver((seen) => {
    for (const e of seen) {
      const t = results[+e.target.dataset.i]; if (!t) continue;
      if (e.isIntersecting && !durations.has(t.path)) resWant.set(t.path, t); else resWant.delete(t.path);
    }
    if (resWant.size) probeNextDuration();
  }, { root: list, rootMargin: '150px 0px' });
  for (const row of list.querySelectorAll('.row.res')) {
    const t = results[+row.dataset.i]; if (!t) continue;
    resDurCells.set(t.path, row.querySelector('.dur'));
    if (!t.yt && !durations.has(t.path)) resDurObs.observe(row);
  }
}
$('#searchInput').addEventListener('input', markSearchActive);
$('#searchInput').addEventListener('input', debounce(renderResults, 120));
$('#searchClear').onclick = () => { $('#searchInput').value = ''; renderResults(); $('#searchInput').focus(); };
$('#searchInput').addEventListener('keydown', (e) => {
  if (e.key === 'Enter') { renderResults(); if (results[0]) e.shiftKey ? addToQueue(results) : playNow(results[0]); }
  if (e.key === 'Escape') { e.target.value = ''; renderResults(); }
});
$('#resultsTitle').addEventListener('click', (e) => { if (e.target.closest('#scopeChip')) { S.scope = null; renderFolders(); renderResults(); } });
$('#resultsList').addEventListener('click', (e) => {
  const row = e.target.closest('.res');
  if (!row) { if (e.target === e.currentTarget && rSel.size) { rSel.clear(); markResSel(); } return; }
  const i = +row.dataset.i, t = results[i];
  const act = e.target.closest('[data-act]')?.dataset.act;
  if (act === 'add') addToQueue(rSel.size > 1 && rSel.has(t.path) ? selectedResults() : [t]);
  else if (act === 'play') playNow(t);
  else if (act === 'cue') prelisten(t);
  else selectResultRow(i, e);
});
// double-click in the song list / search results: add the song to the END of the queue (does not start playing)
$('#resultsList').addEventListener('dblclick', (e) => {
  const row = e.target.closest('.res'); if (!row || e.target.closest('[data-act]')) return;
  addToQueue([results[+row.dataset.i]]);
  requestAnimationFrame(() => { qList.scrollTop = qList.scrollHeight; });   // show where it went
});
$('#addAllBtn').onclick = () => { if (results.length) addToQueue(results); };

// ================= SELECTING SEVERAL SONGS =================
// Click = one song, Ctrl/⌘ + click = add or remove one, Shift + click = a range, Ctrl/⌘ + A = all
const qSel = new Set();          // selected queue entries (kept when the order changes)
const rSel = new Set();          // selected songs in the song list (by path)
let rAnchor = -1;
let activeList = 'queue';        // the list the keyboard works on
const selMod = (e) => !!e && (isMac ? e.metaKey : e.ctrlKey);
const qSelected = () => S.queue.filter(t => qSel.has(t));          // in queue order
const selectedResults = () => results.filter(t => rSel.has(t.path));
const plural = (n, list) => (n === 1 && list && list[0] ? `“${list[0].name || 'YouTube video'}”` : `${n} songs`);
function syncQueueSel() {
  if (qSel.size) { const inQ = new Set(S.queue); for (const t of [...qSel]) if (!inQ.has(t)) qSel.delete(t); }
  if (qSel.size <= 1) { qSel.clear(); if (S.selected >= 0 && S.queue[S.selected]) qSel.add(S.queue[S.selected]); }
}
function markQueueSel() {
  qList.querySelectorAll('.q').forEach(r => r.classList.toggle('sel', qSel.has(S.queue[+r.dataset.i])));
  updateSelBar();
}
function markResSel() {
  $('#resultsList').querySelectorAll('.res').forEach(r => r.classList.toggle('sel', rSel.has(r.dataset.path)));
  updateSelBar();
}
function updateSelBar() {
  const qn = qSel.size, rn = rSel.size;
  $('#qSelBar').hidden = qn < 2; $('#qSelN').textContent = `${qn} selected`;
  $('#rSelBar').hidden = rn < 2; $('#rSelN').textContent = `${rn} selected`;
}
function selectQueueRow(i, e) {
  const t = S.queue[i]; if (!t) return;
  activeList = 'queue';
  if (e && e.shiftKey && S.selected >= 0 && S.selected < S.queue.length) {
    if (!selMod(e)) qSel.clear();
    const a = Math.min(S.selected, i), b = Math.max(S.selected, i);
    for (let k = a; k <= b; k++) qSel.add(S.queue[k]);
  } else if (selMod(e)) {
    if (qSel.has(t)) qSel.delete(t); else qSel.add(t);
    const left = qSelected();
    S.selected = qSel.has(t) ? i : (left.length ? S.queue.indexOf(left[left.length - 1]) : -1);
  } else { qSel.clear(); qSel.add(t); S.selected = i; }
  markQueueSel();
}
function selectResultRow(i, e) {
  const t = results[i]; if (!t) return;
  activeList = 'results';
  if (e && e.shiftKey && rAnchor >= 0 && rAnchor < results.length) {
    if (!selMod(e)) rSel.clear();
    const a = Math.min(rAnchor, i), b = Math.min(Math.max(rAnchor, i), RESULT_LIMIT - 1);
    for (let k = a; k <= b; k++) rSel.add(results[k].path);
  } else if (selMod(e)) {
    if (rSel.has(t.path)) rSel.delete(t.path); else rSel.add(t.path);
    rAnchor = i;
  } else { rSel.clear(); rSel.add(t.path); rAnchor = i; }
  markResSel();
}
function selectAllIn(list) {
  if (list === 'results') {
    rSel.clear(); results.slice(0, RESULT_LIMIT).forEach(t => rSel.add(t.path)); markResSel();
    if (rSel.size) toast(`${rSel.size} selected — drag them to the queue or press Enter to add them`);
  } else {
    qSel.clear(); S.queue.forEach(t => qSel.add(t)); if (S.queue.length && S.selected < 0) S.selected = 0; markQueueSel();
    if (qSel.size) toast(`${qSel.size} selected`);
  }
}
// move several queue entries so they sit at position "to" (an index in the queue as it is now)
function moveEntries(list, to, dropped = false) {
  list = list.filter(t => S.queue.includes(t));
  if (!list.length) return;
  const curT = S.queue[S.current], focus = S.queue[S.selected];
  const set = new Set(list);
  const at = S.queue.slice(0, clamp(to, 0, S.queue.length)).filter(t => !set.has(t)).length;
  const rest = S.queue.filter(t => !set.has(t));
  rest.splice(at, 0, ...list);
  const same = rest.every((t, k) => t === S.queue[k]), was = S.queue;
  S.queue = rest;
  S.current = curT ? S.queue.indexOf(curT) : -1;
  S.selected = focus && set.has(focus) ? S.queue.indexOf(focus) : S.queue.indexOf(list[0]);
  if (same) return;
  S.shuffleHistory = [];
  const said = atMoved(was, list, false, dropped);
  renderQueue(); save(); gapSync(list); if (said) said();
}
let queueUndo = null;

function rememberQueueRemoval(remaining) {
  queueUndo = {
    before: S.queue.slice(), remaining: remaining.slice(),
    selected: S.selected, selection: [...qSel],
  };
}

function syncQueueUndo() {
  if (queueUndo && (S.queue.length !== queueUndo.remaining.length ||
    S.queue.some((track, index) => track !== queueUndo.remaining[index]))) queueUndo = null;
  $('#undoQueueBtn').hidden = !queueUndo;
}

function undoQueueRemoval() {
  syncQueueUndo();
  if (!queueUndo) return;
  const { before, selected, selection } = queueUndo;
  const playing = S.queue[S.current];
  queueUndo = null;
  S.queue = before;
  S.current = playing ? before.indexOf(playing) : -1;
  S.selected = selected;
  qSel.clear();
  for (const track of selection) qSel.add(track);
  S.shuffleHistory = [];
  renderQueue();
  probeDurations();
  save();
  toast('Queue restored');
}

function removeEntries(list) {
  const tracksInQueue = new Set(S.queue);
  list = list.filter(t => tracksInQueue.has(t));
  if (!list.length) return;
  if (list.length === 1) { removeFromQueue(S.queue.indexOf(list[0])); return; }
  const curT = S.queue[S.current], gone = new Set(list), was = S.queue;
  for (const t of list) if (t.sched) schedSongLeft(t, 'removed from the queue', 'takenOut');
  const remaining = withoutOrphans(S.queue.filter(t => !gone.has(t)), gone.has(curT) ? null : curT), goOn = atWaitGone(list);
  rememberQueueRemoval(remaining);
  S.queue = remaining;
  // (a scheduled song playing: stop() ends its run, and the interrupted song is the current one again)
  if (curT && gone.has(curT)) { S.current = -1; stood = curT; stop(true); showNowPlaying(); }
  else S.current = curT ? S.queue.indexOf(curT) : -1;
  if (gone.has(stood)) stood = was.slice(0, was.indexOf(stood)).reverse().find(t => !gone.has(t)) || null;
  qSel.clear(); S.selected = -1; S.shuffleHistory = [];
  renderQueue(); probeDurations(); save();
  toast(`Removed ${list.length} songs from the queue`);
  if (goOn) goOn();
}
// the queue without the picked songs of a folder entry that is no longer in it (the song playing stays, and shows;
// so does the one a schedule interrupted)
function withoutOrphans(list, cur) {
  const have = new Set(list), back = schedRun && schedRun.interrupted;
  return list.filter(t => !t.ff || t === cur || t === back || have.has(t.ff.entry));
}
// where “play next” goes: right after the song playing — while a folder's songs play, after all of them (in the
// middle of them it would be passed over)
function nextSlot() {
  if (gapWall && gapUntil > Date.now() && S.queue.includes(gapWall)) return S.queue.indexOf(gapWall);      // (it waits for a set time: before that one)
  { const b = gapNow(); if (b && !b.e.ff) return S.queue.indexOf(b.e); }      // (a wait between two songs: before the one that is ready)
  let at = S.current >= 0 ? S.current + 1 : 0;
  const g = S.queue[S.current]?.ff?.g;
  if (g !== undefined) while (at < S.queue.length && S.queue[at].ff?.g === g) at++;
  return at;
}
const ofPlayingFolder = (t) => !!t.ff && S.queue[S.current]?.ff?.g === t.ff.g;   // (one of those songs: right after the one playing)
// a drop among the playing folder's songs (below the one playing) lands after them all — unless only its own songs move
function pastFolder(to, items) {
  const g = S.queue[S.current]?.ff?.g;
  if (g === undefined || to <= (gapNow() ? gapFrom(gapBase) : S.current) || (items && items.every(ofPlayingFolder))) return to;
  while (to < S.queue.length && S.queue[to].ff?.g === g) to++;
  return to;
}
function queueSelAction(a) {
  const list = qSelected();
  if (a === 'none') { qSel.clear(); S.selected = -1; markQueueSel(); return; }
  if (!list.length) return;
  if (a === 'remove') removeEntries(list);
  if (a === 'top') moveEntries(list, 0);
  if (a === 'bottom') moveEntries(list, S.queue.length);
  if (a === 'next') {
    const l = list.filter(t => t !== S.queue[S.current]), own = l.filter(ofPlayingFolder);
    moveEntries(l.filter(t => !own.includes(t)), nextSlot()); moveEntries(own, S.current + 1);
    toast(`${plural(l.length, l)} will play next`);
  }
}
function resultsSelAction(a) {
  const list = selectedResults();
  if (a === 'none') { rSel.clear(); markResSel(); return; }
  if (!list.length) return;
  if (a === 'add') addToQueue(list);
  if (a === 'next') queueNext(list);
  if (a === 'play') queueAndPlay(list, nextSlot());
}
$('#qSelBar').addEventListener('click', (e) => { const b = e.target.closest('[data-sa]'); if (b) queueSelAction(b.dataset.sa); });
$('#rSelBar').addEventListener('click', (e) => { const b = e.target.closest('[data-sa]'); if (b) resultsSelAction(b.dataset.sa); });
$('#queueList').addEventListener('mousedown', () => { activeList = 'queue'; });
$('#resultsList').addEventListener('mousedown', () => { activeList = 'results'; });
$('.queue-pane').addEventListener('focusin', () => { activeList = 'queue'; });
$('.search-pane').addEventListener('focusin', () => { activeList = 'results'; });
function addFavs(list) {
  let n = 0;
  list = list.filter(t => !isFolderEntry(t));      // (a folder entry of the queue is not a song)
  if (!list.length) return toast('A folder can’t be a favourite');
  for (const t of list) if (!favSet.has(t.path)) { S.favs.unshift(slim(t)); favSet.add(t.path); n++; }
  refreshLists(); save();
  toast(n ? `Added ${n} song${n === 1 ? '' : 's'} to favourites` : 'They are already favourites');
}

// ================= QUEUE =================
// The same song is not added to the queue twice: songs already in it are left out, the app says so and
// selects the one that is there. (Loading a saved playlist keeps it exactly as it was saved.)
const qKey = (t) => (t.yt ? 'yt:' + t.yt : api.platform === 'win32' ? String(t.path).toLowerCase() : String(t.path));
function queueIndexOf(t) {                       // the queue entry for this song (-1: not in the queue)
  const i = S.queue.indexOf(t);
  if (i >= 0) return i;
  const k = qKey(t);
  return S.queue.findIndex(e => qKey(e) === k);
}
function splitNew(tracks) {                      // songs new to the queue (each once) / songs it already has
  const have = new Set(S.queue.map(qKey)), fresh = [], already = [];
  for (const t of tracks) { const k = qKey(t); if (have.has(k)) already.push(t); else { have.add(k); fresh.push(t); } }
  return { fresh, already };
}
function showInQueue(i) {                        // select a queue row and scroll it into view
  if (i < 0 || i >= S.queue.length) return;
  qSel.clear(); qSel.add(S.queue[i]); S.selected = i;
  if (queueIsVirtual() && qRowH) {
    const y = i * qRowH, top = qList.scrollTop, view = qList.clientHeight;
    if (y < top || y + qRowH > top + view) qList.scrollTop = Math.max(0, y - view / 2 + qRowH / 2);
    renderQueueRows();
  } else qList.querySelector(`.q[data-i="${i}"]`)?.scrollIntoView({ block: 'nearest' });
  markQueueSel();
}
const alreadyText = (already) => (already.length === 1 ? `“${already[0].name || 'YouTube video'}” is already in the queue` : `${already.length} songs are already in the queue`);
// ================= A FOLDER IN THE QUEUE =================
// One entry stands for a folder: when its turn comes, some of its songs (folder-queue.js picks them: a number, a
// time, or all; at random or by name; songs already played wait for the rest) go in right under it and play; then
// the queue goes on. Its songs (t.ff: { g: the group, entry: the folder entry }) leave the queue when the music
// moves on from them, and are not saved. Options: right-click › Folder options…, defaults in Settings.
const isFolderEntry = (t) => !!t && t.kind === 'folder';
const FO_DEFAULTS = { how: 'count', n: 4, min: 10, cut: 'whole', cutMin: 3, order: 'random', rep: 'round', newSongs: 'join', done: 'again', then: 'next', sub: true };
let folderGroupN = 0, folderAttempt = 0;
const foOf = (t) => ({ ...FO_DEFAULTS, ...(S.folderDefaults || {}), ...(t.fo || {}) });
function foWords(o) {
  const how = o.how === 'all' ? 'all songs' : o.how === 'time' ? `${o.min} min of songs` : `${o.n} song${o.n === 1 ? '' : 's'}`;
  return `${how} ${o.order === 'name' ? 'by name' : 'at random'}${o.cut === 'cut' ? `, each at most ${o.cutMin} min` : ''}${o.rep === 'fresh' ? ', may repeat' : ''}${!o.sub ? ', no subfolders' : ''}`;
}
// ---- the options form (Folder options…, and the defaults in Settings) ----
const FO_FIELDS = [
  ['how', 'Each time', [['all', 'all songs'], ['count', 'songs'], ['time', 'minutes']]],
  ['cut', 'Each song', [['whole', 'plays to its end'], ['cut', 'plays at most (min)']]],
  ['order', 'Order', [['random', 'At random'], ['name', 'By name (1, 2, 3…)']]],
  ['rep', 'Songs already played', [['round', 'Not again until every song has played'], ['fresh', 'Any song, chosen afresh each time']]],
  ['newSongs', 'Songs added to the folder later', [['join', 'Join in'], ['first', 'Play first']]],
  ['done', 'When every song has played', [['again', 'Start a new round'], ['skip', 'Pass the folder over']]],
  ['then', 'After the folder’s songs', [['next', 'Go on with the queue'], ['again', 'Play this folder again'], ['stop', 'Stop']]],
];
function foFormMake(box, onChange) {
  // (the number box and its buttons stay on one row)
  box.innerHTML = FO_FIELDS.map(([k, label, opts]) => `<div class="fo-row" data-row="${k}"><span class="fo-lbl">${esc(label)}</span><span class="fo-ctl">`
    + (k === 'how' ? '<input type="number" class="fo-num" data-n="how" min="1" step="1" title="How many songs, or how many minutes">' : '')
    + `<span class="seg se-seg" data-f="${k}">${opts.map(([v, t]) => `<button type="button" data-v="${v}">${esc(t)}</button>`).join('')}</span>`
    + (k === 'cut' ? '<input type="number" class="fo-num" data-n="cutMin" min="1" max="600" step="1" title="How many minutes each song plays at most">' : '') + '</span></div>').join('')
    + '<label class="set-row check fo-sub"><input type="checkbox" data-f="sub"> With its subfolders</label><div class="set-note fo-note"></div>';
  box._change = onChange;
  box.addEventListener('click', (e) => {
    const b = e.target.closest('[data-v]'); if (!b || !box._o) return;
    box._o[b.closest('[data-f]').dataset.f] = b.dataset.v; foFormShow(box); box._change?.();
  });
  const num = box.querySelector('.fo-num[data-n="how"]');
  const take = (n) => { if (box._o.how === 'time') box._o.min = n; else box._o.n = n; };
  num.addEventListener('input', () => { const n = Math.round(+num.value); if (n >= 1 && box._o) { take(Math.min(box._o.how === 'time' ? 600 : 200, n)); foFormShow(box); box._change?.(); } });
  num.addEventListener('change', () => { if (!box._o) return; const n = Math.round(+num.value); if (n >= 1) take(Math.min(box._o.how === 'time' ? 600 : 200, n)); num.value = ''; foFormShow(box); box._change?.(); });
  const cn = box.querySelector('.fo-num[data-n="cutMin"]');
  cn.addEventListener('input', () => { const n = Math.round(+cn.value); if (n >= 1 && box._o) { box._o.cutMin = Math.min(600, n); foFormShow(box); box._change?.(); } });
  cn.addEventListener('change', () => { if (box._o) { cn.value = ''; foFormShow(box); } });
  box.querySelector('[data-f="sub"]').addEventListener('change', (e) => { if (box._o) { box._o.sub = e.target.checked; foFormShow(box); box._change?.(); } });
}
function foFormSet(box, o) { box._o = { ...FO_DEFAULTS, ...o }; foFormShow(box); }
function foFormShow(box) {
  const o = box._o; if (!o) return;
  box.querySelectorAll('[data-f] [data-v]').forEach(b => b.classList.toggle('on', o[b.closest('[data-f]').dataset.f] === b.dataset.v));
  const num = box.querySelector('.fo-num[data-n="how"]');
  num.hidden = o.how === 'all'; num.max = o.how === 'time' ? '600' : '200';
  if (num.ownerDocument.activeElement !== num) num.value = String(o.how === 'time' ? o.min : o.n);
  box.querySelector('[data-f="sub"]').checked = o.sub !== false;
  const cn = box.querySelector('.fo-num[data-n="cutMin"]');
  cn.hidden = o.cut !== 'cut';
  if (cn.ownerDocument.activeElement !== cn) cn.value = String(o.cutMin || 3);
  box.querySelector('[data-row="newSongs"]').hidden = box.querySelector('[data-row="done"]').hidden = o.rep === 'fresh';
  const how = o.how === 'all' ? (o.rep === 'round' ? 'all its songs not played yet in this round play' : 'all its songs play')
    : o.how === 'time' ? (o.cut === 'cut' ? `as many songs as fit in ${o.min} min play (each counts as at most ${o.cutMin} min${o.order === 'name' ? '; by name it stops before a song that would go over' : ''})`
      : `as many whole songs as fit in ${o.min} min play (none is cut off; songs longer than ${o.min} min are left out${o.order === 'name' ? '; by name it stops before a song that would go over, so it is often a little less' : ''})`)
    : `${o.n === 1 ? '1 song plays' : o.n + ' songs play'}`;
  box.querySelector('.fo-note').textContent = `When its turn comes, ${how}, ${o.order === 'name' ? 'in name order (going on from where it stopped last time)' : 'chosen at random'}. `
    + (o.rep === 'round' ? `A song plays again only once every song of the folder has played (remembered, also after a restart)${o.newSongs === 'first' ? '; songs added to the folder play first' : ''}. When every song has played: ${o.done === 'skip' ? 'the folder is passed over until you start its round again' : 'a new round starts'}. ` : 'Any song may come again. ')
    + (o.cut === 'cut' ? `Each song plays at most ${o.cutMin} min, then fades out to the next (a shorter one plays to its end). ` : '')
    + { next: 'Then the queue goes on.', again: 'Then this folder plays again (it never moves on by itself).', stop: 'Then the music stops.' }[o.then];
}
let foEntry = null;
function openFolderOptions(e) {
  if (!isFolderEntry(e)) return;
  foEntry = e;
  $('#foTitle').textContent = `Folder options — ${e.name}`;
  $('#foPath').textContent = e.folder;
  $('#foUseDef').checked = !e.fo;
  foFormSet($('#foForm'), foOf(e));
  $('#foForm').classList.toggle('off', !e.fo);
  const f = e.finfo;
  $('#foRoundRow').hidden = !(f && f.total) || foOf(e).rep !== 'round';
  if (f && f.total) $('#foRound').textContent = f.done ? `Every song (${f.total}) has played` : `Round ${f.round || 1}: ${f.played} of ${f.total} played`;
  openModal('#folderModal');
}
$('#foUseDef').addEventListener('change', (e) => {
  $('#foForm').classList.toggle('off', e.target.checked);
  if (e.target.checked && foEntry) foFormSet($('#foForm'), foOf({}));        // (shows the defaults)
});
$('#foCancel').onclick = () => closeModals();
$('#foSave').onclick = async () => {
  const e = foEntry; if (!e) return;
  const o = $('#foUseDef').checked ? null : { ...$('#foForm')._o };
  e.fo = o;
  e.path = await api.folder.line(e.folder, o);
  e.finfo = null; folderInfoAsked.delete(e);
  closeModals(); renderQueue(); save();
  toast(`“${e.name}”: ${foWords(foOf(e))}${o ? '' : ' (the default)'}`);
};
$('#foNewRound').onclick = () => { if (foEntry) folderNewRound(foEntry).then(() => openFolderOptions(foEntry)); };
async function folderNewRound(e) {
  if (!(await api.confirm({ message: `Start the round of “${e.name}” again?`, detail: 'Every song of the folder can play again — also the ones that played in this round.', ok: 'Start again' }))) return;
  await api.folder.reset(e.folder, e.fo).catch(() => {});
  for (const x of S.queue) if (isFolderEntry(x) && x.folder === e.folder) { x.finfo = null; folderInfoAsked.delete(x); }
  renderQueue(); toast(`“${e.name}”: a new round — every song can play again`);
}
// Settings › Folders in the queue: the defaults (every folder without options of its own follows them)
foFormMake($('#foForm'));
foFormMake($('#foDefForm'), () => {
  S.folderDefaults = { ...$('#foDefForm')._o };
  api.folder.setDefaults(S.folderDefaults).catch(() => {});
  for (const x of S.queue) if (isFolderEntry(x) && !x.fo) { x.finfo = null; folderInfoAsked.delete(x); }
  renderQueue();
});
async function addFolderEntry(folder, at) {
  if (!folder) return;
  const line = await api.folder.line(folder, null);
  addToQueue([{ path: line, kind: 'folder', folder, fo: null, name: folderName(folder) || folder, ext: 'FOLDER' }], at);
}
// the songs a folder entry put in the queue (all of them, or one group)
const folderSongsOf = (e) => S.queue.filter(t => t.ff && t.ff.entry === e);
// the last song of a folder that says "stop" after its songs has ended: stop there (its songs leave the queue)
function folderThenStop(was) {
  const fe = S.queue[was];
  if (!(fe && fe.ff && S.queue.includes(fe.ff.entry) && foOf(fe.ff.entry).then === 'stop' && !pfLeft(fe.ff.entry) && !S.queue.some((t, k) => k > was && t.ff && t.ff.g === fe.ff.g))) return false;
  stop(); dropFolderGroup(fe.ff.g); S.current = -1; showNowPlaying(); renderQueue(); save();
  toast(`“${fe.ff.entry.name}” has played — stopped`);
  return true;
}
function dropFolderGroup(g) {
  const cur = S.queue[S.current], sel = S.queue[S.selected];
  const gone = S.queue.filter(t => t.ff && t.ff.g === g);
  if (!gone.length) return;
  for (const t of gone) qSel.delete(t);
  S.queue = S.queue.filter(t => !(t.ff && t.ff.g === g));
  S.current = cur ? S.queue.indexOf(cur) : -1;
  S.selected = sel ? S.queue.indexOf(sel) : -1;
}
// the music moves to entry i: the songs of the folder that was playing leave the queue (→ i's new place)
function folderLeave(i) {
  const cur = S.queue[S.current], target = S.queue[i];
  if (!cur || !cur.ff || (target && target.ff && target.ff.g === cur.ff.g)) return i;
  dropFolderGroup(cur.ff.g);
  return S.queue.indexOf(target);
}
// a folder entry's turn: its songs go in under it and the first plays. Nothing to play (the folder can't be read,
// every song played with “pass over”): the queue goes on after it
async function playFolderEntry(i, { autoplay = true, auto = false } = {}, tries = 0) {
  const e = S.queue[i]; if (!isFolderEntry(e)) return;
  const attempt = ++folderAttempt;
  // its songs from before leave (the music isn't on them: playIndex took care of that)
  for (const g of new Set(folderSongsOf(e).map(t => t.ff.g))) { if (!(S.queue[S.current]?.ff?.g === g)) dropFolderGroup(g); }
  const pa = playbackAttempt;
  const r = await api.folder.pick(e.folder, e.fo).catch(err => ({ ok: false, error: String(err?.message || err) }));
  if (attempt !== folderAttempt || pa !== playbackAttempt) return;   // (stopped, or something else played, meanwhile)
  i = S.queue.indexOf(e); if (i < 0) return;
  shuffleDone.add(e);
  if (!r || !r.ok || !r.tracks || !r.tracks.length) {
    e.pfOn = false;
    toast((r && r.error) || `Nothing to play in “${e.name}”`, 4000);
    if (r && r.done) e.finfo = { ...(e.finfo || {}), done: true }; else e.failAt = Date.now();
    renderQueue();
    if (!auto) return;
    const was = S.current; S.current = i;
    const j = tries >= S.queue.length ? -1 : nextIndex(true); S.current = was;
    const w = j < 0 ? atWaited(i) : null; if (w) return atWaitFor(w);
    if (j < 0 || j === i) { queueStuck(); return; }
    if (isFolderEntry(S.queue[j])) return playFolderEntry(j, { autoplay, auto }, tries + 1);
    return playIndex(j, { autoplay, auto });
  }
  e.finfo = { played: r.played, total: r.total, round: r.round, long: r.long };
  if (pfTimed(e) && !e.pfOn) {                                         // (a length of time / until a time: its turn starts)
    e.pfEnd = e.playUntil ? puEnd(e.playUntil) : 0;
    if (!e.playUntil || e.pfEnd) { e.pfOn = true; e.pfUsed = 0; }
    else toast(`“${e.name}”: it is past ${hmShow(e.playUntil)} — its usual songs play`, 4000);
  }
  const g = ++folderGroupN;
  const kids = r.tracks.map(t => ({ ...t, ff: { g, entry: e } }));
  S.queue.splice(i + 1, 0, ...kids);
  if (S.current > i) S.current += kids.length;
  if (S.selected > i) S.selected += kids.length;
  renderQueue(); probeDurations();
  plog(`📁 Folder “${e.name}” — ${kids.length === 1 ? '1 song' : kids.length + ' songs'} picked${r.secs ? ` (${fmtTime(r.secs)})` : ''}${e.pfOn ? `, plays ${pfWords(e)}` : ''} · ${r.played} of ${r.total} played${foOf(e).rep === 'fresh' ? '' : ' this round'}`);
  toast(`“${e.name}”: ${kids.length === 1 ? '1 song' : kids.length + ' songs'}${r.secs ? ` (${fmtTime(r.secs)})` : ''} · ${r.played} of ${r.total} played${foOf(e).rep === 'fresh' ? '' : ' this round'}`);
  return playIndex(i + 1, { autoplay, auto });
}
// how far a folder entry's round is (shown on its row; asked once, then after each turn)
const folderInfoAsked = new WeakSet();
function folderInfo(e) {
  if (e.finfo || folderInfoAsked.has(e)) return;
  folderInfoAsked.add(e);
  api.folder.info(e.folder, e.fo).then(r => { if (r && r.ok) { e.finfo = r; if (S.queue.includes(e)) renderQueueRows(); } else if (r) { e.finfo = { error: r.error || 'can’t be read now' }; renderQueueRows(); } }).catch(() => {});
}
function folderRowSub(e) {
  if (e.missing) return `${icon('folder')} Folder · not found — is the drive connected?`;
  const o = foOf(e), f = e.finfo || {};
  const where = f.error ? ` · <span class="yt-err">${esc(f.error)}</span>` : f.done ? ' · every song has played' : f.total ? ` · ${f.played} of ${f.total} played` : '';
  return `${icon('folder')} Folder · ${esc(foWords(o))}${e.fo ? '' : ' (default)'}${where}`;
}
function addToQueue(tracks, at) {
  if (!tracks.length) return { added: [], already: [] };
  // a YouTube live channel: what it streams live now (asked first)
  if (tracks.some(isChannel)) { resolveChannels(tracks).then(({ list }) => { if (list.length) addToQueue(list, at); }); return { added: [], already: [] }; }
  const { fresh, already } = splitNew(tracks);
  if (!fresh.length) {
    toast(tracks.length > 1 && already.length > 1 ? `All ${already.length} songs are already in the queue` : alreadyText(already));
    showInQueue(queueIndexOf(already[0]));
    return { added: [], already };
  }
  const added = fresh.map(t => ({ ...t }));      // every queue entry is its own item
  const pos = at === undefined ? S.queue.length : Math.min(at, S.queue.length);
  S.queue.splice(pos, 0, ...added);
  if (S.current >= pos && S.current !== -1 && at !== undefined) S.current += added.length;
  if (S.selected >= pos && S.selected !== -1 && at !== undefined) S.selected += added.length;
  renderQueue(); probeDurations(); save();
  toast((added.length === 1 ? `Added “${added[0].name}”` : `Added ${added.length} songs to the queue`) +
    (already.length ? ` (${already.length === 1 ? '1 was' : already.length + ' were'} already in it)` : '') + atLater(added));
  return { added, already };
}
// add (if needed) and play the first of them; a song already in the queue plays where it is
function queueAndPlay(list, at) {
  if (!list.length) return;
  if (list.some(isChannel)) { resolveChannels(list).then(({ list: l }) => { if (l.length) queueAndPlay(l, at); }); return; }
  const { fresh } = splitNew(list);
  if (fresh.length) {
    const added = fresh.map(t => ({ ...t }));
    const pos = Math.min(at, S.queue.length);
    S.queue.splice(pos, 0, ...added);
    if (S.current >= pos && S.current !== -1) S.current += added.length;
    if (S.selected >= pos && S.selected !== -1) S.selected += added.length;
    renderQueue(); probeDurations(); save();
  }
  playIndex(queueIndexOf(list[0]));
}
function playNow(t) { queueAndPlay([t], S.current >= 0 ? S.current + 1 : S.queue.length); }   // right after the playing song
// "Play next": new songs go right after the playing one; songs already in the queue move up there
function queueNext(list) {
  if (list.some(isChannel)) { resolveChannels(list).then(({ list: l }) => { if (l.length) queueNext(l); }); return; }
  const curT = S.queue[S.current], focus = S.queue[S.selected];
  const items = [], seen = new Set(), rdy = gapNow() && !gapBase.e.ff ? gapBase.e : null, wE = gapWall && gapUntil > Date.now() ? gapWall : rdy;
  let qAt = null;
  for (const t of list) {
    const k = qKey(t);
    if (seen.has(k) || (curT && qKey(curT) === k) || t === wE) continue;   // the song playing now stays where it is
    seen.add(k);
    if (!qAt) { qAt = new Map(); S.queue.forEach((e, n) => { const key = qKey(e); if (!qAt.has(key)) qAt.set(key, n); }); }
    const i = S.queue.indexOf(t) >= 0 ? S.queue.indexOf(t) : qAt.has(k) ? qAt.get(k) : -1;
    items.push(i >= 0 ? S.queue[i] : { ...t });
  }
  if (!items.length) { toast(wE ? `“${wE.name}” is next${wE.playAt ? ` — it plays at ${atLabel(wE.playAt)}` : ''}` : `“${curT?.name || 'That song'}” is playing now`); return; }
  const moved = items.filter(e => S.queue.includes(e)).length;
  const set = new Set(items);
  const own = items.filter(ofPlayingFolder);
  S.queue = S.queue.filter(e => !set.has(e));
  S.current = curT ? S.queue.indexOf(curT) : -1;
  S.queue.splice(nextSlot(), 0, ...items.filter(e => !own.includes(e)));
  if (curT) S.current = S.queue.indexOf(curT);
  S.queue.splice(S.current + 1, 0, ...own);
  S.selected = focus ? S.queue.indexOf(focus) : -1;
  renderQueue(); probeDurations(); save();
  gapSync(items);
  toast(`${plural(items.length, items)} will play next` + (moved ? ` (${moved === 1 && items.length === 1 ? 'moved up — it was' : moved + ' moved up — already'} in the queue)` : '') + (tlTick(true), atSaid(items)));
  // (in the silence before a set time: it plays now)
  const x = gapWall && gapUntil > Date.now() ? items.find(t => atBehind(t) && !t.missing) : null;
  if (x) { clearGap(); playIndex(S.queue.indexOf(x), { auto: true }); }
}
function removeFromQueue(i) {
  if (i < 0 || i >= S.queue.length) return;
  if (S.queue[i].sched) schedSongLeft(S.queue[i], 'removed from the queue', 'takenOut');
  const goOn = atWaitGone([S.queue[i]]);
  qSel.delete(S.queue[i]);
  if (stood === S.queue[i]) stood = S.queue[i - 1] || null;
  S.queue.splice(i, 1);
  // (a scheduled song playing: stop() ends its run, and the interrupted song is the current one again)
  if (i === S.current) { S.current = -1; stood = S.queue[i - 1] || null; stop(true); showNowPlaying(); }
  else if (i < S.current) S.current--;
  if (i < S.selected) S.selected--;              // the selected song stays selected
  if (S.selected >= S.queue.length) S.selected = S.queue.length - 1;
  // (a folder entry removed: the songs it picked go with it, except the one playing)
  const cur = S.queue[S.current], sel = S.queue[S.selected], left = withoutOrphans(S.queue, cur);
  if (left.length !== S.queue.length) { S.queue = left; S.current = cur ? left.indexOf(cur) : -1; S.selected = sel ? left.indexOf(sel) : -1; }
  renderQueue(); save(); if (goOn) goOn();
}
const queueDurationCells = new Map();
const EQ_HTML = '<span class="eq"><i></i><i></i><i></i></span>';
function queueLead(i, studio) {
  if (i === S.current) return `<span class="num">${audio.paused ? icon('pause') : EQ_HTML}</span>`;
  return `<span class="num">${studio ? String(i + 1).padStart(2, '0') : i + 1}</span>`;
}
function queueRowHtml(t, i, studio) {
  if (isFolderEntry(t)) {
    if (!t.missing) folderInfo(t);
    const on = S.queue[S.current]?.ff?.entry === t;
    // this turn's songs: folded under it; the small dropdown shows them (with the one playing now)
    const kids = folderSongsOf(t), nowK = on ? kids.indexOf(S.queue[S.current]) : -1;
    const sub = on && nowK >= 0 ? `${icon('playSmall')} Now: ${esc(S.queue[S.current].name)} (${nowK + 1} of ${kids.length})` : folderRowSub(t);
    const chev = kids.length ? `<button class="fo-drop ${t.open ? 'open' : ''}" data-act="fopen" title="${t.open ? 'Hide' : 'Show'} the songs it plays now">${kids.length} song${kids.length === 1 ? '' : 's'}${icon('chev')}</button>` : '';
    return `
    <div class="row q qfolder ${on ? 'fon' : ''} ${qSel.has(t) ? 'sel' : ''} ${t.missing ? 'missing' : ''}" data-i="${i}" draggable="true" title="${esc(t.folder || t.path)}">
      <span class="grip">${icon('grip')}</span>${on ? `<span class="num">${audio.paused ? icon('pause') : EQ_HTML}</span>` : `<span class="num">${studio ? String(i + 1).padStart(2, '0') : i + 1}</span>`}
      ${tlRowTime(t)}<div class="t"><div>${icon('folderOpen')}${esc(t.name)}${chev}</div><div class="sub"><span class="qsub-t">${sub}</span>${atTag(t)}${timingTags(t)}${tlRowCut(t)}</div></div>
      <span class="acts">
        <button class="icon-btn" data-act="fopts" title="Folder options">${icon('gear')}</button>
        <button class="icon-btn" data-act="reveal" title="Open the folder">${icon('reveal')}</button>
        <button class="icon-btn" data-act="remove" title="Remove from queue">${icon('x')}</button>
      </span>
      <span class="dur"></span>
    </div>`;
  }
  const d = durations.get(t.path);
  return `
    <div class="row q ${i === S.current ? 'cur' : ''} ${qSel.has(t) ? 'sel' : ''} ${S.current > i && !S.shuffle && !t.sched && !t.playAt ? 'played' : ''} ${t.sched ? 'sched' : ''} ${t.missing ? 'missing' : ''} ${t.ff ? 'qchild' : ''} ${t.ff && !t.ff.entry.open && !queueIsVirtual() && S.queue.includes(t.ff.entry) ? 'qhide' : ''}" data-i="${i}" draggable="true" title="${esc(t.path)}">
      <span class="grip">${icon('grip')}</span>${queueLead(i, studio)}
      ${tlRowTime(t)}<div class="t"><div>${mediaMark(t)}${esc(t.name || 'YouTube video')}${favMark(t)}</div><div class="sub"><span class="qsub-t">${t.fill ? 'Default folder — the queue has ended · ' : ''}${queueSub(t)}</span>${atTag(t)}${timingTags(t)}${tlRowCut(t)}</div></div>
      ${studio ? `<span class="fmt">${esc(t.ext)}</span>` : ''}
      <span class="acts">
        <button class="icon-btn" data-act="cue" title="Pre-listen (headphones)">${icon('headphones')}</button>
        ${isYt(t) ? `<button class="icon-btn" data-act="ytsave" title="Save the sound to your folder">${icon('download')}</button>`
          : `<button class="icon-btn" data-act="reveal" title="Show in ${isMac ? 'Finder' : 'Explorer'}">${icon('reveal')}</button>`}
        <button class="icon-btn" data-act="remove" title="Remove from queue">${icon('x')}</button>
      </span>
      <span class="dur">${isLive(t) ? LIVE_TAG : d ? fmtTime(d) : ''}</span>
    </div>`;
}

// A long queue only draws the rows that can be seen (plus a few around them); empty space above and below
// stands in for the rest. Thousands of rows no longer slow the window down or take lots of memory.
const VIRT_MIN = 250, VIRT_EXTRA = 15;
let qRowH = 0;   // height of one queue row (measured)
const queueIsVirtual = () => S.queue.length > VIRT_MIN;
const tlRefreshSoon = debounce(() => tlRefreshSched(), 400);
var remoteQueueSig = '';
function renderQueue() {
  if (typeof tlSoon === 'function') tlSoon();
  { // phones / tablets showing the queue fetch it again — when its songs, their order or names changed
    let sig = S.queue.length + '|' + S.favs.length;
    for (const t of S.queue) sig += '\u0001' + t.path + '\u0002' + (t.name || '');
    if (sig !== remoteQueueSig) { remoteQueueSig = sig; remoteVer.queue++; nowSoon(); }
    pushRemoteState(true);
  }
  syncQueueUndo();
  updateQueueTitle();
  syncQueueSel();
  renderQueueRows();
}
function renderQueueRows() {
  const el = $('#queueList');
  queueDurationCells.clear();
  if (!S.queue.length) {
    el.innerHTML = `<div class="empty">The queue is empty.<br>Double-click a song, press <b>+</b>, or drag songs here.</div>`;
    updateSelBar();
    return;
  }
  const studio = S.theme === 'studio';
  const n = S.queue.length;
  let from = 0, to = n, html = '';
  if (queueIsVirtual()) {
    if (!qRowH) {   // measure one row once
      el.innerHTML = queueRowHtml(S.queue[0], 0, studio) + queueRowHtml(S.queue[1], 1, studio);
      const r = el.querySelectorAll('.row.q');
      qRowH = (r[1].offsetTop - r[0].offsetTop) || r[0].offsetHeight || 44;
    }
    const top = el.scrollTop, view = el.clientHeight || 600;
    from = Math.max(0, Math.floor(top / qRowH) - VIRT_EXTRA);
    to = Math.min(n, Math.ceil((top + view) / qRowH) + VIRT_EXTRA);
    html += `<div class="qv-pad" style="height:${from * qRowH}px"></div>`;
  }
  const strips = !queueIsVirtual(), lost = strips && gapUntil && gapAfter && !S.queue.includes(gapAfter);
  for (let i = from; i < to; i++) {
    if (lost && i === S.current) html += waitStripHtml(gapAfter, -1);       // (the song that waits was removed after playing)
    const x = S.queue[i], nx = S.queue[i + 1];
    if (strips && ((x.playAt && !x.ff) || gapWall === x)) html += wallStripHtml(x, i);
    html += queueRowHtml(x, i, studio);
    if (strips) {
      if (isFolderEntry(x) && nx && nx.ff && nx.ff.entry === x) {}                    // (a folder's strip: after its songs)
      else if (x.ff) { if (!(nx && nx.ff && nx.ff.g === x.ff.g) && S.queue.includes(x.ff.entry)) html += waitStripHtml(x.ff.entry, S.queue.indexOf(x.ff.entry)); }
      else html += waitStripHtml(x, i);
    }
  }
  if (to < n) html += `<div class="qv-pad" style="height:${(n - to) * qRowH}px"></div>`;
  const keep = el.scrollTop;
  el.innerHTML = html;
  if (el.scrollTop !== keep) el.scrollTop = keep;
  el.querySelectorAll('.row.q').forEach((row) => {
    const cell = row.querySelector('.dur'), path = S.queue[+row.dataset.i].path;
    if (!queueDurationCells.has(path)) queueDurationCells.set(path, []);
    queueDurationCells.get(path).push(cell);
  });
  if (queueIsVirtual()) {
    // the row height changes with the theme, text size and compact mode: measure again when it differs
    const r = el.querySelectorAll('.row.q');
    const h = r.length > 1 ? r[1].offsetTop - r[0].offsetTop : 0;
    if (h > 0 && Math.abs(h - qRowH) > 0.5) { qRowH = h; requestAnimationFrame(renderQueueRows); }
  }
  updateSelBar();
}
let qScrollFrame = 0;
$('#queueList').addEventListener('scroll', () => {
  if (!queueIsVirtual() || qScrollFrame) return;
  qScrollFrame = requestAnimationFrame(() => { qScrollFrame = 0; renderQueueRows(); });
}, { passive: true });
// play / pause only changes the playing row's icon: no need to draw the list again
function updateCurrentRowIcon() {
  for (const num of $('#queueList').querySelectorAll('.row.q.cur .num, .row.q.fon .num')) num.innerHTML = audio.paused ? icon('pause') : EQ_HTML;   // (a folder whose song plays, too)
}
$('#queueList').addEventListener('click', (e) => {
  const row = e.target.closest('.q'); if (!row) return;
  const i = +row.dataset.i;
  const act = e.target.closest('[data-act]')?.dataset.act;
  if (act === 'remove') return qSel.size > 1 && qSel.has(S.queue[i]) ? removeEntries(qSelected()) : removeFromQueue(i);
  if (act === 'reveal') return isFolderEntry(S.queue[i]) ? api.openFolder(S.queue[i].folder) : api.reveal(S.queue[i].path);
  if (act === 'fopts') return openFolderOptions(S.queue[i]);
  if (act === 'fopen') { S.queue[i].open = !S.queue[i].open; renderQueueRows(); return; }
  if (act === 'atx') { atCancel(S.queue[i], atOff(S.queue[i])); return; }
  if (act === 'ytsave') return saveYouTube(qSel.size > 1 && qSel.has(S.queue[i]) ? qSelected() : [S.queue[i]]);
  if (act === 'cue') return prelisten(S.queue[i]);
  // update the selection without redrawing the list (a redraw would swallow double-clicks)
  selectQueueRow(i, e);
});
$('#queueList').addEventListener('click', (e) => { if (e.target === e.currentTarget && qSel.size) { qSel.clear(); S.selected = -1; markQueueSel(); } });
// double-click in the queue: play that song where it is (the order of the queue does not change)
function playFromQueue(i) {
  if (!Number.isInteger(i) || i < 0 || i >= S.queue.length) return;
  S.selected = i; qSel.clear(); qSel.add(S.queue[i]);
  playIndex(i);
}
$('#queueList').addEventListener('dblclick', (e) => {
  const row = e.target.closest('.q'); if (!row || e.target.closest('[data-act]')) return;
  playFromQueue(+row.dataset.i);
});
$('#undoQueueBtn').onclick = undoQueueRemoval;
$('#clearBtn').onclick = () => {
  if (!S.queue.length) return;
  const keep = S.current >= 0 && !audio.paused ? S.queue[S.current] : null;
  const remaining = keep ? [keep] : [];
  if (remaining.length === S.queue.length) return;
  for (const t of S.queue) if (t.sched && t !== keep) schedSongLeft(t, 'removed from the queue', 'takenOut');
  rememberQueueRemoval(remaining);
  S.queue = remaining;
  S.current = keep ? 0 : -1;
  S.selected = -1;
  S.shuffleHistory = [];
  qSel.clear();
  if (!keep) { stop(true); showNowPlaying(); }
  else if (fading && fadeThen?.timed) cancelFade();      // (it was fading out for a set time that is gone: it plays on)
  renderQueue(); probeDurations(); save();
  toast(keep ? 'Queue cleared (kept the playing song)' : 'Queue cleared');
};

// ---- drag & drop: reorder queue, drag from results ----
let drag = null; // {type:'queue', items} | {type:'results', tracks}
$('#resultsList').addEventListener('dragstart', (e) => {
  const row = e.target.closest('.res'); if (!row) return;
  const t = results[+row.dataset.i];
  if (!rSel.has(t.path)) { rSel.clear(); rSel.add(t.path); rAnchor = +row.dataset.i; markResSel(); }
  drag = { type: 'results', tracks: rSel.size > 1 ? selectedResults() : [t] };
  e.dataTransfer.effectAllowed = 'copy'; e.dataTransfer.setData('text/plain', 'track');
});
// a folder of the library, dragged to the queue: as a folder (some songs in turn) or all its songs — asked on the drop
$('#folderList').addEventListener('dragstart', (e) => {
  const row = e.target.closest('.folder, .subf'); if (!row) return;
  const f = S.folders[+row.dataset.i]; if (!f) return;
  const key = row.dataset.key || '', sep = sepFor(f.path);
  const full = key ? f.path.replace(/[\\/]+$/, '') + sep + key.split('/').join(sep) : f.path;
  drag = { type: 'folder', full, name: folderName(full) || full, list: tracksIn(f, key) };
  e.dataTransfer.effectAllowed = 'copy'; e.dataTransfer.setData('text/plain', 'folder');
});
function dropFolder(e, d, to) {
  const before = S.queue[to] || null;
  const at = () => { const k = before ? S.queue.indexOf(before) : -1; return k >= 0 ? k : S.queue.length; };
  showMenu(e, [
    { label: `“${d.name}”`, icon: 'folder', disabled: true },
    '-',
    { label: 'Add as a folder — plays some songs in turn', icon: 'folderOpen', hl: true, action: () => addFolderEntry(d.full, at()) },
    { label: `Add all ${d.list.length} song${d.list.length === 1 ? '' : 's'}`, icon: 'plus', disabled: !d.list.length, action: () => addToQueue(d.list, at()) },
  ]);
}
const qList = $('#queueList');
qList.addEventListener('dragstart', (e) => {
  const row = e.target.closest('.q'); if (!row) return;
  const t = S.queue[+row.dataset.i];
  if (!qSel.has(t)) { qSel.clear(); qSel.add(t); S.selected = +row.dataset.i; markQueueSel(); }
  drag = { type: 'queue', items: qSelected() };
  qList.querySelectorAll('.q.sel').forEach(r => r.classList.add('dragging'));
  e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', 'queue');
});
function clearDropMarks() { qList.querySelectorAll('.drop-before,.drop-after,.dragging').forEach(r => r.classList.remove('drop-before', 'drop-after', 'dragging')); }
// the row a drop lands beside; a “Wait …” strip counts as the lower half of the row above it
function dropRow(e) {
  const strip = e.target.closest('.qwait');
  if (strip) {
    let row = strip.previousElementSibling;
    while (row && !row.classList.contains('q')) row = row.previousElementSibling;
    return row ? { row, after: true } : null;
  }
  const row = e.target.closest('.q'); if (!row) return null;
  const r = row.getBoundingClientRect();
  return { row, after: e.clientY > r.top + r.height / 2 };
}
function dropIndex(e) { const d = dropRow(e); return d ? +d.row.dataset.i + (d.after ? 1 : 0) : S.queue.length; }
function markDrop(e) {
  qList.querySelectorAll('.drop-before,.drop-after').forEach(r => r.classList.remove('drop-before', 'drop-after'));
  const d = dropRow(e);
  if (d) d.row.classList.add(d.after ? 'drop-after' : 'drop-before');
}
qList.addEventListener('dragover', (e) => {
  if (!drag) return;
  e.preventDefault();
  markDrop(e);
});
qList.addEventListener('drop', (e) => {
  if (!drag) return;
  e.preventDefault(); e.stopPropagation();
  const to = pastFolder(dropIndex(e), drag.type === 'queue' ? drag.items : null);
  if (drag.type === 'results') { const was = S.queue.slice(), r = addToQueue(drag.tracks, to), said = r && r.added.length && dropRow(e) ? atMoved(was, r.added, true) : null; if (said) { renderQueue(); save(); said(); } }
  else if (drag.type === 'folder') dropFolder(e, drag, to);
  else moveEntries(drag.items, to, true);
  clearDropMarks(); drag = null;
});
document.addEventListener('dragend', () => { clearDropMarks(); drag = null; });

// ---- durations (read lazily from file metadata) ----
const probe = new Audio(); probe.preload = 'metadata'; probe.muted = true;
let probing = false;
let pendingDurations = [][Symbol.iterator]();
function probeDurations() {
  pendingDurations = S.queue.filter(t => !t.yt && !t.missing && !isFolderEntry(t) && !durations.has(t.path)).values();
  probeNextDuration();
}
function probeNextDuration() {
  if (probing) return;
  let item = pendingDurations.next();
  while (!item.done && durations.has(item.value.path)) item = pendingDurations.next();
  let t = item.done ? null : item.value;
  // (after the queue's songs: the songs on screen in the Songs list, when their lengths are shown)
  while (!t && resWant.size) { const [p, x] = resWant.entries().next().value; resWant.delete(p); if (!durations.has(p)) t = x; }
  if (!t) return;
  probing = true;
  let done = false;
  let timeout;
  const finish = (d) => {
    if (done) return;
    done = true;
    clearTimeout(timeout);
    probe.onloadedmetadata = probe.onerror = null;
    probe.removeAttribute('src');
    probe.load();
    if (!durations.has(t.path)) updateTrackDuration(t.path, d);
    probing = false;
    setTimeout(probeNextDuration, 0);
  };
  const viaInfo = () => api.mediaInfo(t.path).then(i => finish(i && i.audio ? i.duration : 0), () => finish(0));
  if (isVideo(t) || viaConverter.has(t.path)) { timeout = setTimeout(() => finish(0), 30000); viaInfo(); return; }
  probe.onloadedmetadata = () => finish(probe.duration);
  probe.onerror = () => { if (done) return; viaInfo(); };       // a format the built-in player doesn't know
  timeout = setTimeout(() => finish(0), 8000);
  probe.src = t.url;
}
const renderQueueDebounced = debounce(renderQueue, 150);
const updateQueueTitleDebounced = debounce(updateQueueTitle, 150);

// song lengths are kept from one start to the next (a file of their own, written a minute after one is learned)
let durDirty = false;
setInterval(() => {
  if (!durDirty || !initDone) return;
  durDirty = false;
  const o = {}; let n = 0;
  for (const [p, d] of durations) { if (d > 0 && !/^https?:/i.test(p)) { o[p] = Math.round(d * 10) / 10; if (++n >= 30000) break; } }
  api.durations.save(o).catch(() => {});
}, 60000);
function updateTrackDuration(path, seconds) {
  const duration = Number.isFinite(seconds) ? seconds : 0;
  if (duration > 0 && durations.get(path) !== duration) durDirty = true;
  durations.set(path, duration);
  for (const cell of queueDurationCells.get(path) || []) {
    cell.textContent = duration ? fmtTime(duration) : '';
  }
  const rc = resDurCells.get(path); if (rc) rc.textContent = duration ? fmtTime(duration) : '';
  updateQueueTitleDebounced();
}

// ================= SAVED SONGS THAT CAN'T BE REACHED (a drive that is off) =================
// They stay in the queue (t.missing), are saved with it, and playing passes over them. Asked again now and then: found,
// they are filled in where they are (their timing and set time stay)
let findChain = Promise.resolve();
function findMissing(list) {
  findChain = findChain.then(async () => {
    const want = list.filter(t => t.missing && S.queue.includes(t));
    if (!want.length) return;
    const got = await api.tracksFromPaths(want.map(t => t.path), { keepMissing: true });     // (one for each, in order)
    let n = 0;
    want.forEach((t, k) => { const nt = got[k]; if (nt && !nt.missing) { delete t.missing; Object.assign(t, ytFill(nt)); n++; } });
    if (!n) return;
    renderQueue(); probeDurations(); save();
    toast(`${n === 1 ? '1 song of the queue is' : n + ' songs of the queue are'} available again`);
  }).catch(() => {});
  return findChain;
}
// every half minute, less often the longer they stay away (asking a drive that is off takes Windows a while)
let missTries = 0, missNext = 0;
setInterval(() => {
  if (!initDone || Date.now() < missNext) return;
  const list = S.queue.filter(t => t.missing);
  if (!list.length) { missTries = 0; return; }
  missNext = Date.now() + Math.min(10, ++missTries) * 30000;
  findMissing(list).then(() => {
    // the current song of the last time is back: got ready where it was, as at any start
    const c = S.queue[S.current];
    if (c && !c.missing && c.keepPos !== undefined && !audio.getAttribute('src') && !(gapUntil > Date.now())) playIndex(S.current, { autoplay: false, startAt: c.keepPos, lazy: true });
  });
}, 30000);
// a song not found is wanted: asked once more. Still not there: chosen by hand, say so; else the next one that is
async function playMissing(t, o) {
  const attempt = playbackAttempt;
  await findMissing([t]);
  if (attempt !== playbackAttempt) return;        // (something else was started meanwhile)
  const i = S.queue.indexOf(t); if (i < 0) return;
  if (!t.missing) return playIndex(i, o);
  if (!o.pass && !o.auto && !o.sched) return toast(`Not found: “${t.name}” — is the drive connected?`);
  const was = S.current; S.current = i;
  const j = nextIndex(true); S.current = was;
  if (j < 0 || j === i) {
    const w = j < 0 && o.autoplay !== false ? atWaited(i) : null;
    if (w) return atWaitFor(w);
    if (o.autoplay === false) toast(`Not found: “${t.name}” — end of queue`);      // (only to be got ready: nothing starts)
    else queueStuck(`Not found: “${t.name}” — end of queue`);
    return;
  }
  toast(`Not found: “${t.name}” — passed over`);
  return playIndex(j, { ...o, startAt: 0 });
}

// ================= PLAYBACK =================
let playbackAttempt = 0;
let playbackStopped = false;
let skipTimer;
// a YouTube live stream whose feed dropped (its address expired, a network blip): tried again after 2, 5, 10, 30,
// 60 s… (as in the Raspberry Pi player); after half a minute of playing it counts as fine again
const LIVE_DELAYS = [2000, 5000, 10000, 30000, 60000];
let liveRetry = 0, liveTimer = null, livePending = false;
function liveReconnect(t) {
  if (livePending) return;                // (one is on its way: asked again before it ran, it would never run)
  livePending = true;
  clearTimeout(liveTimer);
  const wait = LIVE_DELAYS[Math.min(liveRetry, LIVE_DELAYS.length - 1)];
  liveRetry++;
  if (liveRetry === 1) toast(`The live stream “${t.name || 'YouTube live'}” was interrupted — reconnecting…`);
  const attempt = playbackAttempt;
  liveTimer = setTimeout(async () => {
    livePending = false;
    if (attempt !== playbackAttempt || S.queue[S.current] !== t || playbackStopped) return;
    // from a channel's live page: what it streams now (channels end one broadcast and start another, with a new video)
    if (t.ch) {
      try {
        const v = await api.yt.liveNow(t.ch);
        if (v && v.id && v.live && v.id !== t.yt) {
          rememberYt({ id: v.id, title: v.title, channel: v.channel, live: true, ch: t.ch });
          t.yt = v.id; t.path = t.url = ytWatch(v.id); t.name = v.title || t.name; t.rel = v.channel || t.rel;
          save();
        }
      } catch {}
      if (attempt !== playbackAttempt || S.queue[S.current] !== t || playbackStopped) return;
    }
    playIndex(S.current, { autoplay: true });
  }, wait);
}
// a scheduled live stream before its end time (Scheduler › until): when it stops it is still wanted — it
// reconnects instead of counting as finished
function schedLiveOn(t) { return !!(t && isLive(t) && t.sched && schedRun && t.sched.end && Date.now() < t.sched.end - 5000); }
audio.addEventListener('timeupdate', () => { if (liveRetry && audio.currentTime > 30) liveRetry = 0; });
// a live stream "playing" while its position stands still gives no sound (seen with a broadcast that had ended: the
// feed waits for pieces that never come, with no error): after 20 s it is reconnected like a dropped stream — its
// channel's broadcast now, when it came from a channel's live page. Looked at every 5 s.
let liveStallMs = 20000, liveLastPos = null, liveMovedAt = 0, liveWatchAttempt = -1;
setInterval(() => {
  const t = S.queue[S.current];
  if (!t || !isLive(t) || audio.paused || !audio.getAttribute('src') || playbackStopped) { liveLastPos = null; return; }
  const now = Date.now(), c = audio.currentTime;
  if (liveWatchAttempt !== playbackAttempt || c !== liveLastPos) { liveWatchAttempt = playbackAttempt; liveLastPos = c; liveMovedAt = now; return; }
  if (now - liveMovedAt < liveStallMs) return;
  liveLastPos = null;
  liveReconnect(t);
}, 5000);
// the player itself asks again while a live feed is away (no error): say so when it has been waiting 5 s
let liveWaitTimer = null;
audio.addEventListener('waiting', () => {
  const t = S.queue[S.current];
  if (!isLive(t)) return;
  clearTimeout(liveWaitTimer);
  liveWaitTimer = setTimeout(() => {
    if (S.queue[S.current] === t && !audio.paused && audio.readyState < 3) toast(`The live stream “${t.name || 'YouTube live'}” was interrupted — reconnecting…`);
  }, 5000);
});
audio.addEventListener('playing', () => clearTimeout(liveWaitTimer));
let resumeMetadata;
let readySong = null;   // the song only got ready (a wait, “stop after each”, start-up): not started yet
audio.addEventListener('playing', () => { readySong = null; });

function cancelPendingPlayback() {
  playbackAttempt++;
  clearTimeout(skipTimer); clearTimeout(liveTimer); livePending = false;
  if (resumeMetadata) audio.removeEventListener('loadedmetadata', resumeMetadata);
  resumeMetadata = null;
}

function scheduleErrorSkip(attempt, delay) {
  clearTimeout(skipTimer);
  skipTimer = setTimeout(() => {
    if (attempt === playbackAttempt) next(true);
  }, delay);
}

// lazy: only get ready, don't open the sound yet (a song restored at start-up: a YouTube or video sound
// is only fetched when Play is pressed, so nothing is downloaded or decoded that isn't played)
// sched: started by the Scheduler itself (a scheduled song, or what comes after the scheduled songs)
async function playIndex(i, { autoplay = true, startAt = 0, auto = false, lazy = false, sched = false, pass = false } = {}) {
  if (!Number.isInteger(i) || i < 0 || i >= S.queue.length || !S.queue[i]) return;
  if (S.queue[i].missing) return playMissing(S.queue[i], { autoplay, startAt, auto, lazy, sched, pass });
  if (schedRun || S.queue[S.current]?.sched) { i = schedBeforePlay(i, sched); if (i < 0) return; }
  // the turn of an entry that the queue waits for (after a schedule, for one): silence until its time
  if (autoplay && (auto || sched) && !schedRun && S.queue[i].playAt > Date.now() + 1500 && S.queue[i] !== atFiring && atTurn(i)) return atWaitFor(S.queue[i]);
  // a folder: some of its songs go in under it and play; leaving a folder's songs: they leave the queue
  if (isFolderEntry(S.queue[i])) {
    if (!autoplay) { S.selected = i; renderQueue(); return; }      // (opened with it current: it waits for Play)
    const e = S.queue[i];
    if (plogCur && !(plogCur.t.ff && plogCur.t.ff.entry === e && auto)) plogClose('');   // (the Play log: the song it takes over from)
    atStarted(e);
    if (!auto) { e.pfOn = false; e.pfUsed = 0; }              // (started by hand: its time starts again)
    { const c0 = S.queue[S.current]; if (c0 && c0.ff && c0.ff.entry !== e && !audio.paused) stop(true); }   // (another folder's song: it stops now)
    i = folderLeave(i); if (i < 0) return;
    if (S.queue[S.current]?.ff?.entry === e) { stop(true); S.current = -1; }
    return playFolderEntry(S.queue.indexOf(e), { autoplay, auto });
  }
  const schedIn = !!(sched && S.queue[i] && S.queue[i].sched);   // (a schedule cutting in: the folder's songs stay — it may come back to them)
  fillTry = !!(auto && S.queue[S.current]?.fill && i < S.current);      // (Loop all: from the default folder back to the queue)
  if (!schedIn) { i = folderLeave(i); if (i < 0) return; i = fillLeave(i); if (i < 0) return; }
  if (autoplay && !sched) fillStop();
  if (autoplay && !auto && !sched && S.shuffle && !S.queue.some(t => !shuffleDone.has(t) && !t.ff && !t.fill && !t.playAt && !t.missing)) shuffleDone = new Set();      // (every song had its turn: a song started by hand begins a new round)
  if (plogCur && plogCur.t !== S.queue[i]) plogClose(sched && S.queue[i].sched ? `scheduled “${S.queue[i].sched.name}” (${S.queue[i].sched.time}) cut in` : '');
  if (autoplay && !sched && !atFiring && fading && fadeThen && fadeThen.back && fadeThen.timed !== S.queue[i]) fadeThen.back();      // (not when another set time comes seconds later: they follow each other)
  cancelPendingPlayback();
  playbackStopped = false;
  const attempt = playbackAttempt;
  cancelFade(); sleepStopping = false; clearGap(); cutFor = null; cutting = null; queueEnded = false;
  xfOnPlay(auto);
  autoStarted = auto; tGain = auto && S.transition.startsWith('fade') ? 0.05 : 1; applyVolume();   // no loud blip before the fade-in
  S.current = i; stood = null;
  if (autoplay) atStarted(S.queue[i]);      // (only got ready, e.g. at start-up: it keeps its set time)
  atKeepAhead(); i = S.current;
  if (!schedIn) for (const x of S.queue) if (x.pfOn && S.queue[i] !== x && !(S.queue[i].ff && S.queue[i].ff.entry === x)) { x.pfOn = false; x.pfUsed = 0; }   // (another song: a folder's timed turn is over)
  pfEnding = false;
  const t = S.queue[i];
  readySong = !autoplay && !startAt ? t : null;
  delete t.keepPos;
  resetPlayCount();
  audio.preload = lazy && !autoplay && (t.yt || isVideo(t)) ? 'none' : 'auto';
  setSource(audio, t);
  if (t.yt) ytWaitHint(t);
  audio.defaultPlaybackRate = audio.playbackRate = S.speed;
  audio.loop = wantLoop();                       // (a scheduled song plays once)
  const whole = !!t.fromStart; delete t.fromStart;      // (“ends at”: from its beginning, also a long song)
  const resumeAt = !startAt && !whole && S.resumeLong && !t.sched ? (S.resume[t.path] || 0) : 0;
  if (startAt || resumeAt) {
    resumeMetadata = () => {
      resumeMetadata = null;
      if (attempt !== playbackAttempt) return;
      if (startAt) audio.currentTime = Math.min(startAt, Math.max(0, audio.duration - 1) || 0);
      else if (audio.duration >= LONG_TRACK && resumeAt < audio.duration - 15) { audio.currentTime = resumeAt; toast(`Resuming “${t.name}” at ${fmtTime(resumeAt)}`); }
    };
    audio.addEventListener('loadedmetadata', resumeMetadata, { once: true });
  }
  showNowPlaying();
  renderQueue();
  scrollCurrentIntoView();
  if (autoplay) {
    try { await audio.play(); } catch (err) { if (attempt === playbackAttempt && err.name !== 'AbortError' && !t.yt && !audio.error) { toast(`Can't play “${t.name}”`); } }   // YouTube problems are explained by ytPlayError
  }
  save();
}
// ---- playing bars: a few steps a second, only while playing and while the window can be seen ----
const EQ_STEPS = [[.5, .9, .65], [.85, .45, 1], [.6, 1, .4], [1, .6, .8], [.4, .8, .55], [.9, .5, .95]];
let eqTimer = null, eqStep = 0;
function eqTick() {
  const f = EQ_STEPS[eqStep++ % EQ_STEPS.length];
  $('#queueList').querySelectorAll('.row.q.cur .eq i, .row.q.fon .eq i').forEach((b, k) => { b.style.transform = `scaleY(${f[k]})`; });
}
function syncEqTimer() {
  const run = !audio.paused && !document.hidden && !$('#app').classList.contains('win-hidden');
  if (run && !eqTimer) eqTimer = setInterval(eqTick, 250);
  else if (!run && eqTimer) { clearInterval(eqTimer); eqTimer = null; }
}
document.addEventListener('visibilitychange', syncEqTimer);
// window minimised / hidden (the page keeps running for the music): stop the bars
api.onWindowShown((v) => { $('#app').classList.toggle('win-hidden', !v); syncEqTimer(); metersSync(); });
function scrollCurrentIntoView() {
  if (queueIsVirtual() && qRowH && S.current >= 0) {
    const y = S.current * qRowH, top = qList.scrollTop, view = qList.clientHeight;
    if (y < top || y + qRowH > top + view) { qList.scrollTop = Math.max(0, y - view / 2 + qRowH / 2); renderQueueRows(); }
    return;
  }
  const row = qList.querySelector('.row.cur');
  if (row) row.scrollIntoView({ block: 'nearest' });
}
// where Play starts the queue: its first song (one with a set time keeps it: the songs below it wait for it — playFirst)
function firstToPlay() { const k = S.queue.findIndex((t, i) => !t.missing && (!t.playAt || atHeld(i))); return k >= 0 ? k : Math.max(0, S.queue.findIndex(t => !t.missing)); }
// Play, from the top of the queue: before a set time it is silent, or music plays until then
function playFirst() {
  const e = S.queue[firstToPlay()]; if (!e) return;
  const music = gfFills(e);
  if (!music && !(atHeld(S.queue.indexOf(e)) && e.playAt > Date.now() + 1500)) return playIndex(S.queue.indexOf(e), { pass: true });
  if (!music) toast(`Silence until ${atLabel(e.playAt)}, then “${e.name}” — press Play to start it now`);
  gfWaits = e; atWaitFor(e);
}
function togglePlay() {
  if (gfOn() || gfBusy()) return gfToggle();        // (music fills the silence: that is what plays)
  if (queueEnded && S.queue.length && audio.paused) { const sel = S.selected >= 0 && S.selected !== S.current && S.selected !== queueEndSel ? S.selected : -1; return sel >= 0 ? playIndex(sel, { pass: true }) : playFirst(); }
  if (S.current < 0) {
    if (gapUntil > Date.now() && S.queue.includes(gapWall)) playIndex(S.queue.indexOf(gapWall));      // (the silence before a folder: it starts now)
    else if (S.queue.length) { const e = S.queue[S.selected]; if (gfFills(e)) { gfWaits = e; atWaitFor(e); } else if (e) playIndex(S.selected, { pass: true }); else playFirst(); }
    else if (results.length) queueAndPlay(results.slice(0, 1), S.queue.length);
    return;
  }
  // (stopped in the silence before its set time, which music fills: the music plays again until then)
  { const e = S.queue[S.current]; if (e && audio.paused && !audio.currentTime && !(gapUntil > Date.now()) && !schedRun && gfFills(e)) { gfWaits = e; return atWaitFor(e); } }
  // nothing loaded, or the last try failed (e.g. a YouTube stream error): Play tries the song again
  if (!audio.getAttribute('src') || audio.error) return playIndex(S.current, { pass: true });
  playbackStopped = false;
  if (audio.paused) { cancelFade(); clearGap(); audio.play().catch(() => {}); } else audio.pause();
}
function stop(silent) {
  if (plogCur) plogClose(plogWhy || `stopped at ${fmtTime(audio.currentTime || 0)}`);
  cancelPendingPlayback();
  xfCut();                                        // (the end of the song before, still fading out, stops too)
  playbackStopped = true;
  cancelFade(); clearGap();
  audio.pause();
  if (!unloadConverted(audio) && audio.src) audio.currentTime = 0;
  if (schedRun && !schedInternal) cancelRun();   // Stop during scheduled songs: they leave the queue
  if (!silent) { fillStop(); gfCut(); }          // (Stop: the default folder does not start by itself later; music that fades out in a silence goes quickly)
  if (!silent) renderQueue();
}
// Shuffle plays every song once per round (in a random order). With Loop off the queue ends after the
// last one (so "Clear at end" works); with Loop all a new round starts.
let shuffleDone = new Set();   // queue entries already played in this round
// peek: only asks whether a song follows (the fade between songs) — the round is left as it is
function nextIndex(auto, peek = false) {
  const n = S.queue.length; if (!n) return -1;
  // a song of the default folder: only what was put after it — the queue before it has had its turn
  if (S.queue[S.current]?.fill) {
    const w = atWall(), k = S.queue.findIndex((t, i) => i > S.current && (w < 0 || i < w) && !t.playAt && !t.missing && !t.ff && !t.fill);
    return k >= 0 || w >= 0 || S.loopMode !== 'all' ? k : S.queue.findIndex(t => !t.missing && !t.fill && !t.playAt && !(Date.now() - t.failAt < 600000));      // (not one that could not be played a moment ago)
  }
  // a folder's songs: the next of them; after the last, what the folder says (again: the folder once more)
  const curE = S.queue[S.current];
  if (curE && curE.ff) {
    for (let k = S.current + 1; k < n; k++) if (S.queue[k].ff && S.queue[k].ff.g === curE.ff.g) return k;
    const fe = curE.ff.entry;
    if (auto && ((foOf(fe).then === 'again' && !pfTimed(fe)) || pfLeft(fe)) && S.queue.includes(fe)) return S.queue.indexOf(fe);   // (again, or more songs while its time is not up)
  }
  if (S.shuffle && n > 1) {
    const cur = S.queue[S.current];
    const done = peek ? new Set(shuffleDone) : shuffleDone;
    if (cur) done.add(cur);
    let left = [];
    for (let i = 0; i < n; i++) if (i !== S.current && !done.has(S.queue[i]) && !S.queue[i].ff && !S.queue[i].playAt && !S.queue[i].missing) left.push(i);
    if (!left.length) {
      // every song had its turn: Loop all starts a new round; with Loop off the queue ends here, and the next
      // song started (by hand, or with Next) begins a new round too — never stuck at "End of queue"
      if (S.loopMode !== 'all' && auto) { if (!peek) shuffleDone = new Set(); return -1; }
      if (!peek) shuffleDone = new Set(cur ? [cur] : []);
      for (let i = 0; i < n; i++) if (i !== S.current && !S.queue[i].ff && !S.queue[i].playAt && !S.queue[i].missing) left.push(i);
      if (!left.length) return -1;
    }
    return left[Math.floor(Math.random() * left.length)];
  }
  let k = S.current + 1;
  const wall = atWall();
  while (k < n && k !== wall && ((S.queue[k].ff && curE?.ff?.g !== S.queue[k].ff.g) || S.queue[k].playAt || S.queue[k].missing)) k++;     // (songs of another folder turn, entries waiting for their set time, and songs not found: passed over)
  if (k === wall) return -1;                       // (songs were put behind it: the queue waits for its time — atWaited)
  if (k < n) return k;
  if (S.loopMode === 'all') return S.queue.findIndex(t => !t.missing && !t.playAt);      // (again from the top: one with a set time cuts in at its time — the music goes on until then)
  return -1;
}
function next(auto = false) {
  if (!auto && gfBusy()) return;                    // (… which is being chosen just now)
  if (!auto && gfOn()) return gfNext();             // (music fills the silence: another song of it)
  if (!auto && gapUntil > Date.now()) { gapSync(); const f = gapThen; clearGap(); gapGo(f); return; }   // in a wait: as “Play now”
  const was = S.current;
  if (S.queue[was]?.sched && schedRun) { schedWhyNext = 'Next'; try { schedAdvance(); } finally { schedWhyNext = ''; } return; }   // Next during a scheduled song
  { const h = schedSoft(); if (h) { schedSoftGo(h, S.queue[was]); return; } }      // (a schedule waits for this song to end: it is what comes next)
  const noFill = false;
  if (auto && folderThenStop(was)) return;
  if (was >= 0) pushShuffleHistory(S.queue[was]);
  let j = nextIndex(auto);
  const waitE = j < 0 ? atWaited() : null;
  // "Remove played": the song skipped with Next leaves the queue too (not when a song failed and was skipped by itself)
  if (S.removePlayed && !auto && was >= 0) {
    dropEntry(was);
    if (j > was) j--; else if (j === was) j = -1;
    if (j === -1 && !waitE) { stop(); showNowPlaying(); save(); queueFinished(noFill); return; }
  }
  if (waitE) { if (!auto) toast(`Silence until ${atLabel(waitE.playAt)}, then “${waitE.name}” — press Play to start it now`); return atWaitFor(waitE); }
  if (j === -1) { if (auto || fillReady() || gfTrail()) { stop(); queueFinished(noFill); } return; }
  playIndex(j, { auto });
}
// ---- "Remove played": a song leaves the queue once it has played to the end, or when Next skips it
function dropEntry(i) {                          // take entry i out of the queue, keep the positions right
  const e = S.queue[i]; if (!e) return;
  S.queue.splice(i, 1);
  qSel.delete(e);
  if (S.current > i) S.current--; else if (S.current === i) S.current = -1;
  if (S.selected > i) S.selected--; else if (S.selected === i) S.selected = -1;
}
function removeFinished() {                      // the playing song finished and nothing follows right now
  if (!S.removePlayed || S.current < 0) return;
  dropEntry(S.current);
  showNowPlaying(); renderQueue(); save();
}
function setRemovePlayed(on, notify) {
  S.removePlayed = !!on;
  $('#removePlayedBtn').classList.toggle('on', S.removePlayed);
  $('#removePlayedChk').checked = S.removePlayed;
  if (notify) {
    toast(S.removePlayed ? 'Remove played: on — each song leaves the queue after it has played (or when Next skips it)' : 'Remove played: off — songs stay in the queue');
    save();
  }
}
$('#removePlayedBtn').onclick = () => setRemovePlayed(!S.removePlayed, true);
$('#removePlayedChk').addEventListener('change', (e) => setRemovePlayed(e.target.checked, true));
// Prev in shuffle goes back through the songs played before (kept as the songs, so moving or removing rows
// never sends it to another song; one no longer in the queue is passed over)
function pushShuffleHistory(e) { if (!e) return; S.shuffleHistory.push(e); if (S.shuffleHistory.length > 500) S.shuffleHistory.shift(); }
function prev() {
  const live = isLive(S.queue[S.current]);
  if (gfOn() && gf.el.currentTime > 3) { gf.el.currentTime = 0; return; }      // (music fills the silence: this song from its start)
  if (!live && audio.currentTime > 3) { audio.currentTime = 0; return; }
  const ok = (t) => !!t && !t.missing && !t.playAt;      // (one with a set time keeps it: it is passed over)
  let j = -1;
  if (S.shuffle) while (S.shuffleHistory.length && j < 0) { j = S.queue.indexOf(S.shuffleHistory.pop()); if (!ok(S.queue[j])) j = -1; }
  if (j < 0) {
    j = S.current - 1; const cf = S.queue[S.current];
    if (cf && cf.ff && j >= 0 && S.queue[j] === cf.ff.entry) j--;      // (not the same folder again)
    while (j >= 0 && !ok(S.queue[j])) j--;
  }
  if (j < 0) {
    if (S.loopMode === 'all') { j = S.queue.length - 1; while (j >= 0 && !ok(S.queue[j])) j--; }
    else j = S.queue.findIndex((t, i) => i <= Math.max(0, S.current) && ok(t));
    if (j < 0) { if (S.queue.some(t => t.playAt)) return; j = 0; }
  }
  playIndex(j);
}
function songEnded(byCut = false) {
  // the song ended while a fade was on its way to something (a set time, a folder's time, the end of a part): that
  // happens now — only “Fade out and stop” (nothing after it) stays stopped, below
  if (fading && fadeThen) {
    const f = fadeThen, t = S.queue[S.current], r = schedRun;
    if (r && !r.begun && (f === r.go || f === r.begin) && !(t && t.sched)) {      // (it faded out for scheduled songs: it has finished, afterwards the next one plays)
      if (S.loopMode === 'one') r.position = 0; else if (r.after === 'resume') r.after = 'next';
      if (S.stopEach || (t && t.stopAfter)) r.wasPlaying = false;
    }
    cancelFade(); f(); return;
  }
  const t = S.queue[S.current];
  if (plogCur) plogClose(byCut ? plogCutWhy(t) : 'played to the end');
  // the music ended by itself while it was fading out for scheduled songs: they start now (and afterwards the
  // queue goes on with the next song — the interrupted one has finished)
  if (schedRun && !(t && t.sched)) {
    const first = S.queue.find(x => x.sched && x.sched.run === schedRun.id);
    if (first) { if (schedRun.after === 'resume') schedRun.after = 'next'; cancelFade(); playIndex(S.queue.indexOf(first), { sched: true }); return; }
  }
  if (t && S.resume[t.path] !== undefined) { delete S.resume[t.path]; save(); }
  if (S.sleep?.mode === 'end') { stop(); setSleep('0'); toast('Sleep timer: stopped at the end of the song'); removeFinished(); return; }
  if (sleepStopping) { sleepStopping = false; stop(); removeFinished(); return; }
  // "Fade out and stop" was still fading when the song ended: stay stopped (the next song is not started)
  if (fading) { cancelFade(); stop(); removeFinished(); return; }
  // a scheduled song finished: it leaves the queue; the next scheduled song, or what the schedule says — not a
  // scheduled live stream before its end time: it reconnects (below)
  if (t && t.sched && schedRun && !schedLiveOn(t)) { schedAdvance(); return; }
  // a live stream never ends by itself: its feed stopped — reconnect
  if (t && isLive(t)) { liveReconnect(t); return; }
  // a schedule was waiting for this song to end: it plays now, and the queue goes on after it
  { const h = schedSoft(); if (h) { schedSoftGo(h, t); return; } }
  const was = S.current, noFill = S.stopEach || !!(t && t.stopAfter);        // (told to stop after it: the default folder does not go on)
  if (folderThenStop(was)) return;
  if (was >= 0) pushShuffleHistory(S.queue[was]);
  let j = nextIndex(true);
  const waitE = j < 0 ? atWaited() : null;       // (songs were put behind one with a set time: silence until then)
  if (j < 0 && !noFill) gfLend(t, waitE || (fillReady() ? null : gfFirst()));      // (the default folder plays on by itself)
  if (S.removePlayed && was >= 0) {              // "Remove played": the finished song leaves the queue
    dropEntry(was);
    if (j > was) j--; else if (j === was) j = -1;
    if (j === -1 && !waitE) { stop(); showNowPlaying(); save(); queueFinished(noFill); return; }
  }
  if (waitE) j = S.queue.indexOf(waitE);
  if (j === -1) { stop(); queueFinished(noFill); return; }
  // a folder next, with "stop after each song" or a gap: its songs are picked when it starts
  // "wait after this song" (that song only) instead of the usual pause between songs
  // (the last song of a folder's turn: the folder's own "wait after" / "stop after")
  const nxt = S.queue[j], leavingE = t && t.ff && S.queue.includes(t.ff.entry) && !(nxt && ((nxt.ff && nxt.ff.g === t.ff.g) || nxt === t.ff.entry)) ? t.ff.entry : null;
  const waitOf = waitE ? null : hasWait(t) ? t : hasWait(leavingE) ? leavingE : null;
  const waitS = waitLen(waitOf), waitBy = waitS ? waitOf : null;
  if (waitOf && !waitS) plog(`⌛ No wait after “${waitOf.name}”: ${waitOf.waitNext ? 'no song of the queue has a set time to come' : `${hmShow(waitOf.waitUntil)} has passed`}`);
  const stopBy = t && t.stopAfter ? t : leavingE && leavingE.stopAfter ? leavingE : null;
  const stopA = !!stopBy;                            // "stop after it" (that song / folder only)
  const gapF = waitS || (S.transition.startsWith('gap') ? +S.transition.slice(3) : 0);
  if (stopA) plog(`■ Stopped after “${stopBy.name}” (its setting)`);
  else if (S.stopEach) plog('■ Stopped after the song (Stop after each song is on)');
  if (waitE && !stopA && !S.stopEach) return atWaitFor(waitE);
  if (isFolderEntry(S.queue[j]) && (S.stopEach || stopA)) {
    const e = S.queue[j];
    folderLeave(j); stop(true); S.current = -1; S.selected = S.queue.indexOf(e); showNowPlaying(); renderQueue(); save();
    toast(`Stopped after ${stopA ? `“${stopBy.name}” (its setting)` : 'the song'} — press Play (Space) for “${e.name}”`); return;
  }
  if (S.stopEach || stopA) {                // cue mode: get the next song ready, but wait
    playIndex(j, { autoplay: false });
    toast(`Stopped after ${stopA ? `“${stopBy.name}” (its setting)` : 'the song'} — ${waitE ? `“${waitE.name}” plays at ${atLabel(waitE.playAt)} (Play starts it now)` : 'press Play (Space) for the next one'}`);
    return;
  }
  if (gapF) return gapReady(S.queue[j], gapF, waitBy, t);
  playIndex(j, { auto: true });
}
audio.addEventListener('ended', () => songEnded());
// "Clear at end": the last song has finished — empty the queue list
// the queue has played to its end: Play starts it again from the top (or the selected song), and the times
// in the queue and the Timeline show it that way
var queueHad = new Set();      // (the songs that had had their turn when it ended)
// the queue has ended: the first song in it that has not played — put in since then, or its set time was cancelled
const endFirst = () => (queueEnded && S.queue.find(t => atBehind(t) && !t.missing && !queueHad.has(t))) || null;
var queueEnded = false, queueEndSel = -1;      // (queueEndSel: the selection then — a song chosen since is where Play starts)
function queueFinished(noFill = false) {
  { const e = noFill ? null : gfTrail(); if (e) return gfTrailGo(e); }      // (a song with a set time is still to come: music until then)
  if (!noFill && fillReady()) return fillStart();
  toast('End of queue');
  queueEnded = true; queueEndSel = S.selected; queueHad = new Set(S.queue.filter(atBehind)); tlTick(true);
  plog('■ End of the queue');
  if (!S.clearEnd || !S.queue.length) return;
  setTimeout(() => {
    if (audio.src && !audio.paused) return;          // something was started in the meantime
    const held = S.queue.filter(t => (t.playAt && !t.ff) || t.missing);      // (not had their turn — a set time to come, or not found: they stay)
    if (held.length === S.queue.length) return;
    stop(true);
    S.queue = held; S.current = -1; S.selected = -1; S.shuffleHistory = []; qSel.clear();
    showNowPlaying(); renderQueue(); save();
    toast(held.length ? 'Queue finished — the list was cleared (songs still waiting for their time, or not found, stay)' : 'Queue finished — the list was cleared');
  }, 400);
}
// ---- the default folder (Settings › Running unattended): when the queue has ended, songs of this folder play on, one
// after another, so there is no silence. A song of it (t.fill) is in the queue only while it plays: a song put in the
// queue meanwhile comes right after it. The folder is asked for one song at a time (folder-queue.js: none plays again
// until all have played); when it can't be read (a drive that is not there), it is asked again every 20 seconds.
// The same folder also fills silences inside the queue (gapfill.js): gaps — by itself before every set time (null: not
// chosen yet, as “on”); soft — how long that music takes to start and to end (seconds).
var fill = { on: false, folder: '', order: 'random', gaps: null, soft: 5 }, fillTimer = null, fillSaid = false, fillNo = 0, fillTry = false;
// its turn has come but nothing plays yet (the folder is being asked, or can't be read now):
// { over: the entries whose turn is over, first: it takes over from the queue, clear: “Clear at end” takes them out }
var fillWait = null;
const fillReady = () => !!(fill.on && fill.folder);
const fillGaps = () => (fill.gaps === null ? fill.on : fill.gaps);
// ---- music in the silences (gapfill.js) ----
// who: the entry whose silence it fills now · t: the song that plays in it · held: paused by hand · out: it is fading out
const GF_MIN = 15;                       // a shorter silence stays silent (seconds)
var gf = { who: null, t: null, folder: '', el: null, gain: null, until: 0, soft: 5, from: 0, at: 0, d: 0, v: 0, no: 0, bad: 0, said: false, held: false, out: null, timer: null, again: 0, pick: 0 }, gfWaits = null;
const gfSoft = () => Math.max(1, Math.min(30, +fill.soft || 5));
const gfPath = (c) => (c === '*' ? fill.folder : c || '');
// the folder whose music fills the silence before e's set time / the wait after t ('': silent)
function gfBefore(e) {
  const l = gfLent;
  return gfPath(e.gapFill !== undefined ? e.gapFill : fillGaps() ? '*' : l && l.e === e && l.until > Date.now() ? l.f : '');
}
// a song's wait, filled with music, runs into the silence before a set time: its music plays there (as long as the wait)
var gfLent = null;
function gfLend(t, e) {
  const w = hasWait(t) ? t : t && t.ff && hasWait(t.ff.entry) ? t.ff.entry : null, s = w && e ? waitLen(w) : 0;
  gfLent = s && w.waitFill ? { e, f: w.waitFill, until: Date.now() + s * 1000 } : null;
}
function gfAfter(t) { return gfPath(t.waitFill); }
function gfOn() { return !!(gf && gf.who && gf.t); }
function gfPlaying() { return gfOn() && !gf.held; }
// what is heard: its song and its player, or the queue's
function nowSong() { return gfOn() ? gf.t : S.queue[S.current]; }
function nowEl() { return gfOn() && gf.el ? gf.el : audio; }
// something else plays now, or the music was told to stop: it does not start by itself later
function fillStop() { clearTimeout(fillTimer); fillWait = null; fillNo++; }
// (stuck: the queue has not ended, its songs just can't be played now — they stay in it)
async function fillStart(stuck = false) {
  clearTimeout(fillTimer);
  if (stuck !== true && gfTrailNow()) return;
  if (!fillReady()) { fillStop(); return; }
  const no = ++fillNo, first = !S.queue[S.current]?.fill;
  if (!fillWait) fillWait = { over: new Set(S.queue), first, clear: first && stuck !== true };
  const w = fillWait, later = () => { fillTimer = setTimeout(fillStart, 20000); };
  // a song put in the queue meanwhile has its turn first
  const added = () => {
    const k = S.queue.findIndex(t => !w.over.has(t) && !t.playAt && !t.missing && !t.ff && !t.fill && !t.sched);
    if (k < 0) return false;
    fillWait = null; if (S.shuffle) shuffleDone = new Set(w.over);
    playIndex(k, { auto: true }); return true;
  };
  if (schedRun) return later();                     // (scheduled songs play: after them)
  if (added()) return;
  const r = await api.folder.pick(fill.folder, { how: 'count', n: 1, order: fill.order, rep: 'round', done: 'again', cut: 'whole', sub: true, newSongs: 'join', then: 'next' }).catch(e => ({ ok: false, error: String((e && e.message) || e) }));
  if (no !== fillNo) return;                        // (something else plays by now, or Stop was pressed)
  if (!fillReady() || (audio.getAttribute('src') && !audio.paused && !schedRun)) { fillStop(); return; }
  if (schedRun) return later();
  if (added()) return;
  if (!r || !r.ok || !r.tracks || !r.tracks.length) {
    if (!fillSaid) { fillSaid = true; const why = `The default folder “${folderName(fill.folder)}” can’t be played: ${(r && r.error) || 'it has no songs'}`; toast(`${why} — it is tried again every 20 seconds`, 8000); plog('⚠ ' + why); }
    return later();
  }
  fillSaid = false; fillWait = null;
  // (“Clear at end”: the list that has ended goes; what still waits for its set time, or was not found, stays)
  if (S.clearEnd && w.clear) { S.queue = S.queue.filter(t => !w.over.has(t) || (t.playAt && !t.ff) || t.missing); S.current = -1; S.selected = -1; S.shuffleHistory = []; qSel.clear(); }
  if (w.first) { plog(`📁 End of the queue — the default folder “${folderName(fill.folder)}” plays on`); toast(`End of the queue — “${folderName(fill.folder)}” plays on`); }
  if (S.shuffle) shuffleDone = new Set(S.queue);    // (at random: the songs before it have had their turn)
  S.queue.push({ ...ytFill(r.tracks[0]), fill: true });
  probeDurations();
  playIndex(S.queue.length - 1, { auto: true });
}
audio.addEventListener('play', () => { if (fillWait && !S.queue[S.current]?.sched) fillStop(); });      // (Play was pressed)
// nothing of the queue can be played now (its drive is off, no internet): the default folder plays on, if there is one
function queueStuck(text) {
  stop();
  if (fillReady() && !S.stopEach) fillStart(true); else toast(text || 'End of queue');
}
// one song after another could not be played (a moment later: a folder of broken songs is not run through at once)
function errorStuck(text) {
  errorRun = 0; toast(text);
  if (!fillReady() || S.stopEach) return;
  const attempt = playbackAttempt;
  clearTimeout(skipTimer);
  skipTimer = setTimeout(() => { if (attempt === playbackAttempt) queueStuck(); }, fillTry ? 300 : 5000);
}
// → true: this song is passed over; false: enough songs were tried
const errorGoesOn = (t) => !!(t && t.sched && schedRun) || !(errorRun >= S.queue.length || (fillTry && fillReady()));
// another entry plays now: the default folder's song leaves the queue
function fillLeave(i) {
  const target = S.queue[i], cur = S.queue[S.current];
  if (!S.queue.some(t => t.fill && t !== target)) return i;
  S.queue = S.queue.filter(t => !t.fill || t === target);
  S.current = cur ? S.queue.indexOf(cur) : -1; S.selected = S.selected >= 0 ? Math.min(S.selected, S.queue.length - 1) : -1;
  return S.queue.indexOf(target);
}
function fillShow() {
  $('#fillOn').checked = fill.on; $('#fillOrder').value = fill.order; $('#fillFolder').textContent = fill.folder || 'No folder chosen yet';
  $('#fillGaps').checked = fillGaps(); $('#fillSoft').value = String(gfSoft());
}
function fillSave() { api.setConfig({ fillFolder: fill }); fillSaid = false; fillShow(); if (typeof tlSoon === 'function') tlSoon(); }
async function fillChoose() { const f = await api.folder.choose().catch(() => ''); if (f) { fill.folder = f; fillSave(); } return !!f; }
$('#fillOn').addEventListener('change', async (e) => {
  fill.on = e.target.checked; fillSave();
  if (fill.on && !fill.folder && !(await fillChoose())) { fill.on = false; fillSave(); }
  gfChanged();
  toast(fillReady() ? `When the queue ends, “${folderName(fill.folder)}” plays on` : 'When the queue ends, the music stops');
});
$('#fillGaps').addEventListener('change', async (e) => {
  fill.gaps = e.target.checked;
  if (fill.gaps && !fill.folder && !(await fillChoose())) fill.gaps = false;
  fillSave(); gfChanged();
  toast(fill.gaps ? `“${folderName(fill.folder)}” fills every silence before a set time` : 'The silences before a set time stay silent');
});
$('#fillSoft').addEventListener('change', (e) => { fill.soft = +e.target.value || 5; fillSave(); });
$('#fillChoose').onclick = async () => { if (await fillChoose()) gfChanged(); };
$('#fillOrder').addEventListener('change', (e) => { fill.order = e.target.value === 'name' ? 'name' : 'random'; fillSave(); });
function setClearEnd(on, notify) {
  S.clearEnd = !!on;
  $('#clearEndBtn').classList.toggle('on', S.clearEnd);
  $('#clearEndChk').checked = S.clearEnd;
  if (notify) { toast(S.clearEnd ? 'Clear at end: on — the queue list is cleared after the last song' : 'Clear at end: off — the queue list stays'); save(); }
}
$('#clearEndBtn').onclick = () => setClearEnd(!S.clearEnd, true);
$('#clearEndChk').addEventListener('change', (e) => setClearEnd(e.target.checked, true));
// ================= SONG TIMING: play only part of a song; wait after a song =================
// t.cut: this song plays at most so many seconds, then fades out and the next song plays (-1: always the whole
// song). Without its own choice: its folder's option (Folder options › Each song at most N min), then Settings ›
// Playback › Long songs. Scheduled songs always play as their schedule says.
// t.waitAfter: seconds of silence after this song only, then the next one plays (a countdown under the player).
// The part counts from the song's start — or from where it starts, when that is further on (a long song resumed).
function cutRule(t) {
  if (!t || isFolderEntry(t) || isLive(t) || t.sched || t.asched) return null;
  if (t.cut === -1) return null;
  if (t.cut > 0) return { secs: t.cut, why: 'its own setting' };
  if (t.ff) { const o = foOf(t.ff.entry); return o.cut === 'cut' ? { secs: o.cutMin * 60, why: `the folder “${t.ff.entry.name}”` } : null; }
  const r = S.longCut, d = durations.get(t.path);
  if (r && r.on && d > r.over * 60) return { secs: r.play * 60, why: 'Settings › Long songs' };
  return null;
}
// a part shorter than the song (else it simply plays to its end)
function cutPart(t) { const r = cutRule(t), d = durations.get(t.path); return r && !(d > 0 && d <= r.secs + 1) ? r : null; }
var cutFor = null, cutBase = 0, cutSkip = false, cutting = null;
audio.addEventListener('timeupdate', () => {
  const t = S.queue[S.current];
  if (!t || audio.paused || fading || cutting) return;
  const r = cutRule(t); if (!r) return;
  const c = audio.currentTime || 0;
  if (cutFor !== t) { cutFor = t; cutSkip = false; cutBase = c > r.secs - 2 ? c : 0; }
  if (cutSkip) return;
  const end = cutBase + r.secs, d = audio.duration;
  if (isFinite(d) && d <= end + 1) return;                 // it ends by itself first
  const F = Math.max(0.5, Math.min(S.fadeLen, r.secs / 4));
  if (c < end - F) return;
  cutting = t;
  fadeOut(F, () => {
    const was = cutting; cutting = null; if (was !== t || S.queue[S.current] !== t) return;
    if (wantLoop()) { audio.currentTime = cutBase; audio.play().catch(() => {}); return; }   // (Loop one: the part again)
    songEnded(true);
  });
});
// the user moved past the end of the part: this time it plays on
audio.addEventListener('seeking', () => {
  const t = S.queue[S.current], r = cutRule(t);
  if (r && cutFor === t && !cutting && audio.currentTime >= cutBase + r.secs - 1) cutSkip = true;
});
// paused (or stopped) while the part was fading out: the fade stops, nothing else is started
audio.addEventListener('pause', () => { if (cutting) { cutting = null; cancelFade(); } });   // (its own pause at the end comes after the next song has started)
// ---- a time of day, as it is kept: 'HH:MM' — and 'HH:MM:SS' only when it has seconds (07:00:30), so the times saved
// before the boxes had seconds stay what they are. The boxes always show the seconds, 00 at first ----
const TOD = /^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/;
const todOf = (v) => { v = String(v || ''); return TOD.test(v) ? v.replace(/^(\d\d:\d\d):00$/, '$1') : ''; };      // (from a box, or saved: '' when it is none)
const todSecs = (t) => { const [h, m, s = 0] = t.split(':').map(Number); return h * 3600 + m * 60 + s; };
const todAt = (t, day = new Date(), plus = 0) => { const [h, m, s = 0] = t.split(':').map(Number); return new Date(day.getFullYear(), day.getMonth(), day.getDate() + plus, h, m, s).getTime(); };
const todWhole = (...boxes) => { for (const b of boxes) if (b.value) b.value = b.value.slice(0, 5); };      // (a box used again: its seconds are 00 again)
// an empty box: the first digit typed fills in the rest with 00 (hours and minutes typed are a time, as before)

document.addEventListener('keydown', (e) => {
  const b = e.target;
  if (b && b.type === 'time' && !b.value && !b.validity.badInput && /^\d$/.test(e.key) && !e.ctrlKey && !e.altKey && !e.metaKey) b.value = '00:00:00';
}, true);
// ---- a folder entry: plays for a length of time (e.playFor seconds) or until a time of day (e.playUntil 'HH:MM') ----
// until a time of day: its end is the next time it is that time — if that is more than 12 hours away, the time has
// passed (it plays its usual songs)
function puEnd(hm, from = Date.now()) {
  if (!TOD.test(hm || '')) return 0;
  let at = todAt(hm, new Date(from)); if (at <= from) at += 86400000;
  return at - from <= 12 * 3600000 ? at : 0;
}
const pfTimed = (e) => !!(e && (e.playFor || e.playUntil));
// a wait after a song (or a folder): for a length of time (waitAfter, seconds), until a time of day (waitUntil,
// 'HH:MM'), or until the time the next song is set to play at (waitNext — that song's "Play at a specific time")
const hasWait = (t) => !!t && (t.waitAfter > 0 || !!t.waitUntil || !!t.waitNext);
// the entry of the queue whose set time comes next (after `from`, within 12 hours) — what a "waitNext" waits for
function waitNextE(t, from = Date.now()) {
  let best = null;
  for (const x of S.queue) if (x !== t && x.playAt && !x.ff && !x.missing && x.playAt > from && x.playAt - from <= 12 * 3600000 && (!best || x.playAt < best.playAt)) best = x;
  return best;
}
// how long it waits (seconds) when its song ends at `from` — until a time that has passed by then: no wait
function waitLen(t, from = Date.now()) {
  if (!t) return 0;
  if (t.waitNext) { const e = waitNextE(t, from); return e ? Math.max(0.05, (e.playAt - from) / 1000) : 0; }
  if (!t.waitUntil) return t.waitAfter > 0 ? t.waitAfter : 0;
  const end = puEnd(t.waitUntil, from);
  return end ? Math.max(0.05, (end - from) / 1000) : 0;
}
const waitWords = (t) => t.waitNext ? 'until the next set time' : t.waitUntil ? `until ${hmShow(t.waitUntil)}` : fmtTime(t.waitAfter);                       // "Waits … after it"
const waitSilence = (t) => t.waitNext ? 'silence until the next song’s set time' : t.waitUntil ? `silence until ${hmShow(t.waitUntil)}` : `${fmtTime(t.waitAfter)} of silence`;
// the wait for the next song's set time is over (or "Play now"): that song plays — before the one that was made
// ready meanwhile, which follows it. Nothing with a set time any more: the queue goes on as after any wait.
function waitNextGo(before, fallback, by = null) {      // (by: the entry whose wait it is — a new set time of its own is not what was waited for)
  const e = S.queue.filter(x => x !== before && x !== by && x.playAt && !x.ff && !x.missing).sort((a, b) => a.playAt - b.playAt)[0];
  if (!e || schedRun) return fallback ? fallback() : gapGo();
  const label = atLabel(e.playAt), onTime = e.playAt <= Date.now() + 1500;
  const more = S.queue.filter(x => x !== e && x !== before && x.playAt && !x.ff && !x.missing && x.playAt <= e.playAt + 1000);      // (set for the same moment: they follow it)
  if (e.endAt) e.fromStart = true;
  for (const x of [e, ...more]) atClear(x);
  const cur = S.queue[S.current], sel = S.queue[S.selected];
  S.queue = S.queue.filter(x => x !== e && !more.includes(x));
  const k = before && S.queue.includes(before) ? S.queue.indexOf(before) : cur && S.queue.includes(cur) ? S.queue.indexOf(cur) + 1 : 0;
  S.queue.splice(k, 0, e, ...more);
  S.current = cur ? S.queue.indexOf(cur) : -1; S.selected = sel ? S.queue.indexOf(sel) : -1;
  renderQueue(); save();
  toast(onTime ? `${label}: “${e.name}” plays now (its set time)` : `“${e.name}” plays now — its set time (${label}) is cancelled`);
  if (onTime) { plog(`⏰ “${e.name}”${isFolderEntry(e) ? ' (folder)' : ''} — its set time, ${label} (the song before it waited for it)`); plogWhy = `“${e.name}” started at its set time`; }
  atFiring = e; try { playIndex(S.queue.indexOf(e), { auto: true }); } finally { atFiring = null; }
}
const pfRemain = (e) => e.playUntil ? (e.pfEnd ? (e.pfEnd - Date.now()) / 1000 : 0) : e.playFor - (e.pfUsed || 0);
const pfWords = (e) => e.playUntil ? `until ${hmShow(e.playUntil)}` : `for ${fmtTime(e.playFor)}`;
// the queue's tag / the menu: 'for 10:00' · 'until 3:10 PM'
// Its songs play for that long: when the songs of its turn have played and time is left, more are picked (its own
// number of songs doesn't limit it); at the time the song playing fades out and the queue goes on (or what "after it"
// says). e.pfOn / e.pfUsed: its turn is on, and how long its songs have played in it.
function pfLeft(e) { return !!(e && e.pfOn && pfTimed(e) && pfRemain(e) > 2); }
var pfLast = null, pfPos = 0, pfEnding = false;
audio.addEventListener('timeupdate', () => {
  const c = S.queue[S.current], e = c && c.ff && c.ff.entry, p = audio.currentTime || 0;
  if (!e || !e.pfOn || !pfTimed(e) || audio.paused || fading || !S.queue.includes(e)) { pfLast = c; pfPos = p; return; }   // (its entry removed: the song plays on)
  if (pfLast === c) { const d = p - pfPos; if (d > 0 && d < 1.5) e.pfUsed = (e.pfUsed || 0) + d; }
  pfLast = c; pfPos = p;
  const F = Math.max(0.5, Math.min(S.fadeLen, 4));
  if (pfEnding || pfRemain(e) > F) return;
  pfEnding = true;
  fadeOut(F, () => { pfEnding = false; pfDone(e, c); });
});
audio.addEventListener('pause', () => { if (pfEnding) { if (fadeTimer) cancelFade(); pfEnding = false; } });   // (paused during its fade: the fade stops, nothing else starts)
function pfDone(e, c) {
  e.pfOn = false; e.pfUsed = 0;
  if (S.queue[S.current] !== c || !c.ff) return;
  // the other songs of its turn leave; then on as when a folder's songs have played
  const g = c.ff.g, sel = S.queue[S.selected];
  S.queue = S.queue.filter(t => t === c || !(t.ff && t.ff.g === g));
  S.current = S.queue.indexOf(c); S.selected = sel ? S.queue.indexOf(sel) : -1;
  toast(`“${e.name}” has played ${pfWords(e)}`);
  plogClose(`faded out — folder “${e.name}” played ${pfWords(e)}`);
  plog(`📁 Folder “${e.name}” — played ${pfWords(e)} (its time)`);
  songEnded(true);
}
// ---- the tags in the queue row ----
function timingTags(t) {
  if (isFolderEntry(t)) return (pfTimed(t) ? `<span class="qtag" data-tm="cut" title="Its songs play ${pfWords(t)} (more are picked if needed), then the queue goes on — double-click to change">${icon(t.playUntil ? 'clock' : 'scissors')}${pfWords(t)}${t.pfOn ? ` · ${fmtTime(Math.max(0, Math.round(pfRemain(t))))} left` : ''}</span>` : '')
    + (hasWait(t) ? `<span class="qtag" data-tm="wait" title="After its songs: ${waitSilence(t)}, then the next — double-click to change">${icon('hourglass')}${waitWords(t)}</span>` : '')
    + (t.stopAfter ? `<span class="qtag stop" data-tm="cut" title="The music stops after its songs — double-click to change">${icon('stop')}stop</span>` : '');
  const r = cutPart(t);
  return (r ? `<span class="qtag" data-tm="cut" title="Plays only the first ${fmtTime(r.secs)} (${esc(r.why)}), then fades out and the next song plays — double-click to change">${icon('scissors')}${fmtTime(r.secs)}</span>` : '')
    + (hasWait(t) ? `<span class="qtag" data-tm="wait" title="After it: ${waitSilence(t)}, then the next song — double-click to change">${icon('hourglass')}${waitWords(t)}</span>` : '')
    + (t.stopAfter ? `<span class="qtag stop" data-tm="cut" title="The music stops after it (the next song waits for Play) — double-click to change">${icon('stop')}stop</span>` : '');
}
// ---- the dialog: right-click › Play only part… / Wait after this song… ----
// "3", "2.5" (minutes) or "2:30" → seconds (5 s to 10 h)
function parseMinutes(v) {
  v = String(v || '').trim().replace(',', '.'); if (!v) return 0;
  let s;
  if (v.includes(':')) { const [m, x] = v.split(':'); s = (+m || 0) * 60 + (+x || 0); } else s = +v * 60;
  return isFinite(s) && s >= 5 ? Math.min(36000, Math.round(s)) : 0;
}
const minText = (s) => (s % 60 ? fmtTime(s) : String(s / 60));
// Two dialogs: "Play only part of it…" (how much plays, then: continue / stop / wait and continue) and
// "Wait after this song…" (only the time).
var tmList = [], tmMode = 'cut', tmAfter = 'next', tmPf = 'for';
// the time boxes: minutes and seconds (p: 'tmCut' or 'tmWait') → seconds (at least 5 s for a part, 1 s for a wait)
function msRead(p, least = 1) {
  const m = Math.max(0, Math.floor(+$(`#${p}M`).value || 0)), s = Math.max(0, Math.floor(+$(`#${p}S`).value || 0));
  const t = m * 60 + s;
  return t >= least ? Math.min(36000, t) : 0;
}
function msSet(p, secs) { $(`#${p}M`).value = String(Math.floor(secs / 60)); $(`#${p}S`).value = String(secs % 60).padStart(2, '0'); }
function openTiming(list, mode) {
  tmList = list.filter(t => t && !t.sched && !t.ff);
  if (!tmList.length) return;
  tmMode = mode === 'wait' ? 'wait' : 'cut';
  const t = tmList[0], n = tmList.length, d = durations.get(t.path), fold = isFolderEntry(t);
  $('#tmTitle').textContent = `${tmMode === 'cut' ? (fold ? 'How long the folder plays' : 'Play only part') : fold ? 'Wait after the folder' : 'Wait after the song'} — ${n === 1 ? `“${t.name || 'song'}”` : n + ' entries'}`;
  $('#tmWhat').textContent = n > 1 ? `The ${n} selected` : fold ? `Folder · usually plays ${foWords(foOf(t))} each time` : d ? `Length ${fmtTime(d)}` : '';
  $('#tmCutH').textContent = fold ? 'Keep playing songs from this folder' : 'How much of it plays';
  $('#tmCutLbl').textContent = fold ? 'Play for' : 'The first';
  $('#tmAfterH').textContent = fold ? 'When the time is up' : 'After it';
  $('#tmOnly').textContent = fold ? 'Only this folder in the queue — kept when the queue is saved as a playlist.' : 'Only this song in the queue — kept when the queue is saved as a playlist.';
  $('#tmPfKind').hidden = !fold;
  tmPf = fold && t.playUntil ? 'until' : 'for';
  const r = fold ? null : cutRule(t);
  msSet('tmCut', fold ? t.playFor || 600 : t.cut > 0 ? t.cut : r ? r.secs : 180);
  if (fold) { const d1 = new Date(Date.now() + 3600000); $('#tmUntil').value = t.playUntil || `${String(d1.getHours()).padStart(2, '0')}:00`; }
  msSet('tmWait', t.waitAfter > 0 ? t.waitAfter : 240);
  tmWt = t.waitNext ? 'next' : t.waitUntil ? 'until' : 'for';
  { const d1 = new Date(Date.now() + 3600000); $('#tmWaitUntil').value = t.waitUntil || `${String(d1.getHours()).padStart(2, '0')}:00`; }
  tmAfter = t.stopAfter ? 'stop' : hasWait(t) ? 'wait' : 'next';
  tmShow();
  openModal('#timingModal');
  setTimeout(() => { if (tmMode === 'cut') $('#tmCutM').select(); else if (tmWt === 'until') $('#tmWaitUntil').focus(); else $('#tmWaitM').select(); }, 40);
}
var tmWt = 'for';            // the wait: 'for' a length of time, 'until' a time of day, or until the 'next' song's set time
function tmShow() {
  const cut = tmMode === 'cut';
  $('#tmCutBox').hidden = !cut;
  $('#tmWaitBox').hidden = cut && tmAfter !== 'wait';
  $('#tmWaitH').hidden = cut;
  $('#tmAfter').querySelectorAll('[data-v]').forEach(b => b.classList.toggle('on', b.dataset.v === tmAfter));
  const cs = msRead('tmCut', 5), ws = msRead('tmWait');
  const F = Math.max(0.5, Math.min(S.fadeLen, (cs || 180) / 4));
  const fold = tmList.length && isFolderEntry(tmList[0]), until = fold && tmPf === 'until';
  $('#tmPfKind').querySelectorAll('[data-v]').forEach(b => b.classList.toggle('on', b.dataset.v === tmPf));
  $('#tmForLine').hidden = until; $('#tmUntilLine').hidden = !until;
  const FF = Math.max(0.5, Math.min(S.fadeLen, 4)), usual = fold ? foWords(foOf(tmList[0])) : '';
  if (until) {
    const hm = todOf($('#tmUntil').value), end = puEnd(hm);
    $('#tmUntilIn').textContent = end ? `— ${fmtTime(Math.round((end - Date.now()) / 1000))} from now` : '';
    $('#tmCutNote').textContent = !hm ? 'Type the time of day.'
      : `Songs from this folder keep playing until ${hmShow(hm)} by the clock. When its usual songs (${usual}) have played, more are picked. At ${hmShow(hm)} the song playing fades out (${FF} s). If the folder starts after ${hmShow(hm)}, it plays its usual songs.`;
  } else $('#tmCutNote').textContent = !cs ? 'Type the time — at least 5 seconds.' : fold
    ? `Songs from this folder keep playing for ${fmtTime(cs)} in all. When its usual songs (${usual}) have played, more are picked. Then the song playing fades out (${FF} s).`
    : `It plays the first ${fmtTime(cs)}, then fades out (${F} s). A song shorter than that plays to its end.`;
  const wUntil = tmWt === 'until', whm = todOf($('#tmWaitUntil').value), wOk = !!whm, wEnd = wOk ? puEnd(whm) : 0;
  $('#tmWtKind').querySelectorAll('[data-v]').forEach(b => b.classList.toggle('on', b.dataset.v === tmWt));
  const wNext = tmWt === 'next', nx = waitNextE(tmList[0]);
  // "until the next song's set time" can be chosen only when a song of the queue has been given a time
  const nb = $('#tmWtKind').querySelector('[data-v="next"]');
  nb.disabled = !nx && !wNext;
  nb.title = nx ? `Until ${atLabel(nx.playAt)} — the time “${nx.name}” is set to play at` : 'No song in the queue has a set time yet. Give the next song one first: right-click it › Play at a specific time…';
  const nextNote = nx ? `The next set time in the queue: ${atLabel(nx.playAt)} — “${nx.name}”. After this ${fold ? 'folder' : 'song'} there is silence until then, and it plays at its time; the queue goes on after it.`
    : 'No song in the queue has a set time yet: give the next song one (right-click it › Play at a specific time…). Without one, the next song plays at once.';
  $('#tmWaitForLine').hidden = tmWt !== 'for'; $('#tmWaitUntilLine').hidden = !wUntil;
  $('#tmWaitUntilIn').textContent = wEnd ? `— ${fmtTime(Math.round((wEnd - Date.now()) / 1000))} from now, then the next song plays` : wOk ? '— more than 12 hours from now' : '';
  $('#tmAfterNote').textContent = { next: 'Then the next song in the queue plays.', stop: 'Then the music stops — the next song is ready: press Play (Space) for it.', wait: wNext ? nextNote : wUntil ? (wOk ? `Then silence until ${hmShow(whm)} by the clock (a strip under the song in the queue counts it down), and the next song plays.` : 'Type the time of day the next song plays at.') : ws ? `Then ${fmtTime(ws)} of silence (a strip under the song in the queue counts it down), and the next song plays.` : 'Type how long to wait.' }[tmAfter];
  if (wNext) $('#tmWaitNote').textContent = nextNote + ' A strip under the song in the queue counts the wait down (“Play now” ends it).';
  else if (wUntil) $('#tmWaitNote').textContent = !wOk ? 'Type the time of day the next song plays at.'
    : `When the song has finished: silence until ${hmShow(whm)} by the clock — a strip under it in the queue counts it down (“Play now” ends the wait) — then the next song plays. If the song ends after ${hmShow(whm)}, the next song plays at once.`;
  else $('#tmWaitNote').textContent = ws ? `When the song has finished: ${fmtTime(ws)} of silence — a strip under it in the queue counts it down (“Play now” ends the wait) — then the next song plays.` : 'Type how long to wait.';
}
$('#tmPfKind').addEventListener('click', (e) => { const b = e.target.closest('[data-v]'); if (!b) return; tmPf = b.dataset.v; tmShow(); (tmPf === 'until' ? $('#tmUntil') : $('#tmCutM')).focus(); });
$('#tmUntil').addEventListener('input', tmShow);
$('#tmWtKind').addEventListener('click', (e) => { const b = e.target.closest('[data-v]'); if (!b) return; tmWt = b.dataset.v; tmShow(); if (tmWt === 'until') $('#tmWaitUntil').focus(); else if (tmWt === 'for') $('#tmWaitM').select(); });
$('#tmWaitUntil').addEventListener('input', tmShow);
$('#tmWaitUntil').addEventListener('keydown', (e) => { if (e.key === 'Enter') $('#tmSave').click(); });
$('#tmUntil').addEventListener('keydown', (e) => { if (e.key === 'Enter') $('#tmSave').click(); });
$('#tmAfter').addEventListener('click', (e) => { const b = e.target.closest('[data-v]'); if (b) { tmAfter = b.dataset.v; tmShow(); if (tmAfter === 'wait') $('#tmWaitM').select(); } });
for (const id of ['tmCutM', 'tmCutS', 'tmWaitM', 'tmWaitS']) {
  const el = $('#' + id);
  el.addEventListener('input', tmShow);
  el.addEventListener('focus', () => el.select());
  el.addEventListener('keydown', (e) => { if (e.key === 'Enter') $('#tmSave').click(); });
  // seconds over 59 carry into the minutes
  if (id.endsWith('S')) el.addEventListener('change', () => { const p = id.slice(0, -1), t = (+$(`#${p}M`).value || 0) * 60 + (+el.value || 0); msSet(p, Math.max(0, Math.round(t))); tmShow(); });
}
$('#tmCancel').onclick = () => closeModals();
$('#tmSave').onclick = () => {
  const cs = msRead('tmCut', 5), ws = msRead('tmWait');
  const cut = tmMode === 'cut', wait = cut ? tmAfter === 'wait' : true;
  const fold = isFolderEntry(tmList[0]), until = cut && fold && tmPf === 'until', hm = todOf($('#tmUntil').value);
  if (until && !hm) { toast('Type the time of day'); $('#tmUntil').focus(); return; }
  if (cut && !until && !cs) { toast('Type how much of it plays — at least 5 seconds'); $('#tmCutM').focus(); return; }
  const wUntil = wait && tmWt === 'until', wNext = wait && tmWt === 'next', whm = todOf($('#tmWaitUntil').value);
  if (wUntil && !whm) { toast('Type the time of day the next song plays at'); $('#tmWaitUntil').focus(); return; }
  if (wait && !wUntil && !wNext && !ws) { toast('Type how long to wait'); $('#tmWaitM').focus(); return; }
  for (const t of tmList) {
    if (cut) {
      if (!isFolderEntry(t)) t.cut = cs;
      else {
        if (until) { t.playUntil = hm; delete t.playFor; } else { t.playFor = cs; delete t.playUntil; }
        if (t.pfOn) { t.pfEnd = t.playUntil ? puEnd(t.playUntil) : 0; if (t.playUntil && !t.pfEnd) t.pfOn = false; }   // (playing now: the new time counts)
      }
    }
    delete t.waitAfter; delete t.waitUntil; delete t.waitNext; if (!wait) delete t.waitFill;
    if (wait) { if (wNext) t.waitNext = true; else if (wUntil) t.waitUntil = whm; else t.waitAfter = ws; delete t.stopAfter; }
    else if (tmAfter === 'stop') t.stopAfter = true;
    else delete t.stopAfter;
  }
  if (tmList.includes(S.queue[S.current])) { cutFor = null; audio.loop = wantLoop(); }      // (the playing song: its part counts from where it is, if that is further)
  closeModals(); renderQueue(); save();
  const who = tmList.length === 1 ? `“${tmList[0].name}”` : `${tmList.length} songs`;
  toast(`${who}: ${cut ? `plays ${fold ? pfWords(tmList[0]) : fmtTime(cs)}, then ` : 'after it, '}${wait ? `${wNext ? 'silence until the next song’s set time' : wUntil ? `silence until ${hmShow(whm)}` : `${fmtTime(ws)} of silence`}, then the next song` : tmAfter === 'stop' ? 'the music stops' : 'the next song'}`);
};
// right-click › Stop after this song (on) / Don’t stop after it: when it has finished the music stops, and the next song is
// ready and waits for Play (songEnded). It takes the place of a wait after it.
function stopAfterSet(list, on) {
  const waits = on && list.some(hasWait), now = on && gapUntil > Date.now() && list.includes(gapAfter);
  for (const t of list) {
    if (on) { t.stopAfter = true; delete t.waitAfter; delete t.waitUntil; delete t.waitNext; delete t.waitFill; }
    else delete t.stopAfter;
  }
  audio.loop = wantLoop();
  if (now) stop();                                 // (it has finished, and its wait is running: stopped now)
  renderQueue(); save();
  const who = list.length === 1 ? `“${list[0].name}”` : `each of the ${list.length} songs`;
  toast(!on ? `After ${who} the next song plays` : now ? `Stopped after ${who} — press Play (Space) for the next one` : `The music stops after ${who}${waits ? ' (instead of the wait)' : ''} — the next song waits for Play`);
}
// the right-click items (one song, or the selected songs)
function timingMenu(list) {
  const folders = list.filter(t => isFolderEntry(t));
  if (folders.length && folders.length === list.length) {
    const t = folders[0], one = folders.length === 1;
    const redraw = () => { renderQueue(); save(); };
    return [
      { label: one && pfTimed(t) ? `Plays ${pfWords(t)} — change…` : 'Play for a time, or until a time…', icon: 'scissors', action: () => openTiming(folders, 'cut') },
      one && pfTimed(t) && { label: `Play its usual songs (${foWords(foOf(t))})`, icon: 'undo', reset: true, action: () => { delete t.playFor; delete t.playUntil; t.pfOn = false; redraw(); toast(`“${t.name}”: ${foWords(foOf(t))} again`); } },
      { label: one && hasWait(t) ? `Waits ${waitWords(t)} after it — change…` : 'Wait after it…', icon: 'hourglass', action: () => openTiming(folders, 'wait') },
      one && hasWait(t) && { label: 'No wait after it', icon: 'undo', reset: true, action: () => { delete t.waitAfter; delete t.waitUntil; delete t.waitNext; delete t.waitFill; redraw(); toast(`After “${t.name}” the next plays at once`); } },
      one && t.stopAfter && { label: 'Don’t stop after it', icon: 'undo', reset: true, action: () => { delete t.stopAfter; redraw(); toast(`After “${t.name}” the queue goes on`); } },
    ];
  }
  const songs = list.filter(t => !isFolderEntry(t) && !t.sched);
  if (!songs.length) return [];
  const t = songs[0], one = songs.length === 1, r = one ? cutPart(t) : null;
  const redraw = () => { if (songs.includes(S.queue[S.current])) cutFor = null; renderQueue(); save(); };
  return [
    !songs.every(isLive) && { label: one && t.cut > 0 ? `Plays only ${fmtTime(t.cut)} — change…` : one && r ? `Plays only ${fmtTime(r.secs)} (as set) — change…` : 'Play only part of it…', icon: 'scissors', action: () => openTiming(songs, 'cut') },
    one && t.cut > 0 && { label: 'Play the whole song', icon: 'undo', reset: true, action: () => { delete t.cut; redraw(); toast(`“${t.name}” plays to its end`); } },
    { label: one && hasWait(t) ? `Waits ${waitWords(t)} after it — change…` : 'Wait after this song…', icon: 'hourglass', action: () => openTiming(songs, 'wait') },
    one && hasWait(t) && { label: 'No wait after it', icon: 'undo', reset: true, action: () => { delete t.waitAfter; delete t.waitUntil; delete t.waitNext; delete t.waitFill; redraw(); toast(`After “${t.name}” the next song plays at once`); } },
    songs.every(x => x.stopAfter) ? { label: `Don’t stop after ${one ? 'it' : 'them'}`, icon: 'undo', reset: true, action: () => stopAfterSet(songs, false) }
      : !songs.every(isLive) && { label: one ? 'Stop after this song' : 'Stop after each of these songs', icon: 'stop', action: () => stopAfterSet(songs, true) },
  ];
}
// ================= PLAY AT A SPECIFIC TIME =================
// t.playAt: the time (ms) this queue entry — a song or a folder — plays. It stays in its place in the queue: what
// stands above it plays until then, what stands below it plays after it (atWall, below). At its time the playing song
// fades out and it plays (also when nothing plays then); then the queue goes on after it. Right-click › Play at a
// specific time…; beside it in the queue its time, × cancels it. A schedule playing then goes first: it plays right after it.
// Or › End at a specific time… (t.endAt, below): the time a song finishes.
const atClock = (ms) => { const s = Math.floor((ms + 50) / 1000) * 1000; return clockFmt(s, s % 60000 !== 0); };      // (its seconds only when it has some: 07:11, 07:11:30)
const atLabel = (ms) => { const d = new Date(ms), today = new Date(); return `${d.toDateString() === today.toDateString() ? '' : 'tomorrow '}${atClock(ms)}`; };
function atTag(t) {
  if (!t.playAt) return '';
  const tip = t.endAt ? `Ends at ${atLabel(t.endAt)}, so it starts at ${tlClockS(t.playAt)}` : `Plays at ${atLabel(t.playAt)}`;
  return `<span class="qat" data-tm="at" title="${tip} — ${t.atPass ? 'the songs below it play until then' : 'the songs below it play after it'} (double-click to change)">${icon('clock')}${esc(t.endAt ? `ends ${atLabel(t.endAt)}` : atLabel(t.playAt))}<button class="qat-x" data-act="atx" title="Cancel: play it in its turn again">${icon('x')}</button></span>`;
}
// double-click a tag in the queue: change it (instead of playing the song)
$('#queueList').addEventListener('dblclick', (e) => {
  const g = e.target.closest('[data-tm]'); if (!g) return;
  const row = g.closest('.q'), t = row && S.queue[+row.dataset.i]; if (!t) return;
  e.stopPropagation(); e.preventDefault();
  if (g.dataset.tm === 'at') openPlayAt([t], !!t.endAt); else openTiming([t], g.dataset.tm);
}, true);
// (above the playing song its turn has passed: that is said)
const qPlace = () => (S.current >= 0 || !gapUntil ? S.current : S.queue.indexOf(gapNow() ? gapBase.e : gapWall));      // (where the queue stands — also in a wait before a folder)
const atOff = (t) => `the set time is cancelled — ${S.queue.indexOf(t) < qPlace() && !S.shuffle && S.loopMode !== 'all' ? 'it stands above the playing song: drag it down, or choose Play next, if it is to play' : 'it plays in its turn'}`;
function atCancel(t, why) {
  if (!t || !t.playAt) return;
  const was = t.endAt ? `to end at ${atLabel(t.endAt)}` : atLabel(t.playAt);
  atClear(t); renderQueue(); save();
  if (why) toast(`“${t.name}”: ${why} (was ${was})`);
}
// a timed entry started by hand (or its folder's turn): its time is done with
function atStarted(t) { if (t && t.playAt && t !== atFiring) atCancel(t, 'plays now — its time is cancelled'); }
var atFiring = null;
audio.addEventListener('play', () => atStarted(S.queue[S.current]));   // (Play pressed on a song that was only ready)
// those that the queue passes over until their time (t.atPass) stay right after the song playing (after this turn's folder songs)
function atKeepAhead() {
  const cur = S.queue[S.current]; if (!cur) return;
  const held = S.queue.filter((t, k) => t.playAt && t.atPass && k < S.current && t !== cur && !t.ff);
  if (!held.length) return;
  const sel = S.queue[S.selected];
  for (const t of held) S.queue.splice(S.queue.indexOf(t), 1);
  let at = S.queue.indexOf(cur) + 1;
  if (cur.ff) while (at < S.queue.length && S.queue[at].ff && S.queue[at].ff.g === cur.ff.g) at++;
  S.queue.splice(at, 0, ...held);
  S.current = S.queue.indexOf(cur);
  if (sel) S.selected = S.queue.indexOf(sel);
}
// ---- the songs below an entry with a set time ----
// They play after it: the queue plays up to it, then there is silence until its time (or music that fills it: gapfill.js).
// t.atPass: “Fill with songs” was chosen — the songs below it play until its time; it is passed over, and stands where
// its time falls.
const atBehind = (t) => !t.playAt && !t.ff && !t.sched && !t.fill;
// does the queue wait for entry i? (something stands below it; at random there is no order to keep)
function atHeld(i) { const t = S.queue[i]; return !!t && !!t.playAt && !t.atPass && !t.ff && !S.shuffle && S.queue.some((x, k) => k > i && atBehind(x)); }
// the place of the entry ahead that the queue waits for, or -1
function atWall(from = S.current) {
  if (S.shuffle) return -1;
  let last = S.queue.length - 1; while (last > from && !atBehind(S.queue[last])) last--;      // (below the last song there is nothing to hold back)
  for (let i = from + 1; i < last; i++) { const t = S.queue[i]; if (t.playAt && !t.atPass && !t.ff && !t.missing) return i; }
  return -1;
}
// nothing plays before it any more: what comes next then — the first with a set time, up to that place
function atWaited(from = S.current) {
  const w = atWall(from);
  return w < 0 ? null : S.queue.slice(from + 1, w + 1).find(t => t.playAt && !t.ff && !t.missing) || null;
}
// is entry i what the queue waits for now? (songs stand below it, or it stands right before such a one)
function atTurn(i) {
  const e = S.queue[i]; if (!e || !e.playAt || e.ff || e.missing) return false;
  if (e === gfWaits) return true;                 // (the last of the queue: music fills the time until it plays)
  if (S.shuffle) return false;
  if (atHeld(i)) return true;
  const w = atWall(i); return w >= 0 && S.queue.slice(i + 1, w).every(t => t.playAt || t.missing || t.ff);
}
// silence until its time: it is got ready, and atCheck starts it
function atWaitFor(e) {
  if (isFolderEntry(e)) {
    folderLeave(S.queue.indexOf(e)); stop(true);
    S.current = -1; S.selected = S.queue.indexOf(e); showNowPlaying(); renderQueue(); save();
  } else playIndex(S.queue.indexOf(e), { autoplay: false });
  startGap(Math.max(0.05, (e.playAt - Date.now()) / 1000), null, () => atWaitOver(e), e);
}
function atWaitOver(e) {
  const i = S.queue.indexOf(e); if (i < 0) return;
  if (e.playAt > Date.now() + 1500) return playIndex(i);              // (“Play now”: its time is cancelled)
  if (e.playAt) atCheck(e); else if (!e.missing) playIndex(i, { auto: true }); else atGoOn(i);
}
// the queue goes on after place k
function atGoOn(k) {
  S.current = k; const j = nextIndex(true), w = j < 0 ? atWaited(k) : null; S.current = -1;
  if (j >= 0) playIndex(j, { auto: true }); else if (w) atWaitFor(w); else { stop(true); showNowPlaying(); renderQueue(); queueFinished(); }
}
// the entry it waits for is about to be removed from the queue: what to do after that — the queue goes on now
var stood = null;       // (the playing song was removed by hand: the entry that stood before it — until something plays)
var atSoon = null;      // (it was silent until this one, which starts within a second: “ends at” is taken up a little ahead)
function atWaitGone(list) {
  { const b = gapNow(); if (b && list.includes(b.e)) { const until = gapUntil, by = gapAfter; return () => { if (!schedRun) gapRedo(b, until, by); }; } }      // (a wait between two songs, and this is the next one: the wait goes on)
  const e = gapUntil > Date.now() ? gapWall : atSoon;
  // (the playing song is removed while it fades out for a set time: the timed one plays all the same)
  if (!e || !list.includes(e)) return fading && fadeThen?.timed && list.includes(S.queue[S.current]) && !list.includes(fadeThen.timed) ? fadeThen : null;
  const before = S.queue.slice(0, S.queue.indexOf(e));
  return () => {
    clearGap(); if (!S.queue.length) { if (fillReady()) queueFinished(); return; }      // (the default folder plays on)
    let k = -1; for (const t of before) k = Math.max(k, S.queue.indexOf(t));
    atGoOn(k);
  };
}
// while it waits: the time was changed, or cancelled (then it is its turn now)
function atWaitSync() {
  if (gapSync()) return;
  if (fading && fadeThen && fadeThen.timed && fadeThen.timed.playAt > Date.now() + 1500) cancelFade();      // (the music fades out for it, and it was given a later time: the music plays on)
  const e = gapWall;
  // (“wait until the next song’s set time”: that time was changed)
  if (!e && gapUntil > Date.now() && gapAfter && gapAfter.waitNext) { const x = waitNextE(gapAfter); if (x && x.playAt - gapUntil > 1000) startGap((x.playAt - Date.now()) / 1000, gapAfter, gapThen); return; }
  if (!e || !(gapUntil > Date.now())) return;
  if (!S.queue.includes(e)) return clearGap();
  if (!e.playAt && !e.missing) { clearGap(); playIndex(S.queue.indexOf(e), { auto: true }); }
  else if (e.playAt && Math.abs(e.playAt - gapUntil) > 1000) startGap(Math.max(0.05, (e.playAt - Date.now()) / 1000), null, gapThen, e);
}
// entries were moved by hand (was: the queue before; added: new songs dropped at a place) → what to say about it
// (dropped: by dragging — also a song that has played is meant to play after it then)
function atMoved(was, list, added = false, dropped = false) {
  if (S.shuffle) return null;
  const old = new Map(was.map((t, i) => [t, i])), now = new Map(S.queue.map((t, i) => [t, i])), cur = S.queue[S.current];
  const timed = S.queue.filter(t => t.playAt && !t.ff && !t.missing), curWas = cur && old.has(cur) ? old.get(cur) : -1;
  let held = null, song = null;
  for (const e of timed) for (const x of S.queue) {
    if (x === cur || !atBehind(x) || now.get(x) < now.get(e) || (cur && now.get(x) < S.current) || (!dropped && old.get(x) < curWas)) continue;
    // (new songs: only those dropped right under it)
    if (old.has(x) && old.has(e) ? old.get(x) < old.get(e) : added && list.includes(x) && S.queue[now.get(list[0]) - 1] === e) { delete e.atPass; held = e; song = x; }
  }
  // in the silence, a song put before the one that is waited for: it plays now
  const w = gapWall && gapUntil > Date.now() ? gapWall : null;
  const x = w && S.queue.find(t => atBehind(t) && !t.missing && now.get(t) < now.get(w) && (old.has(t) ? old.get(t) > old.get(w) : added && list.includes(t)));
  if (x) return () => { clearGap(); playIndex(S.queue.indexOf(x), { auto: true }); };
  if (!held) return null;
  return () => {
    tlTick(true);
    const s = wallSpan(held);
    toast(`“${song.name}” plays after “${held.name}”${s && s.len ? ` — ${s.len} of ${gfBefore(held) ? 'music' : 'silence'} before “${held.name}”, until ${tlClock(s.end)}` : ''}`);
  };
}
// the silence before it, by the forecast (its time may be after the hours that shows)
function wallSpan(e) {
  if (queueEnded && audio.paused && !S.shuffle && e === gfFirst()) return { at: Date.now(), end: e.playAt, now: true, secs: (e.playAt - Date.now()) / 1000 };      // (the queue is over: it is silent now)
  const s = tlData && tlData.items.find(x => x.wall === e && (x.kind === 'wait' || x.kind === 'end')); if (!s) return null;
  const end = s.far || s.kind === 'end' ? e.playAt : s.end; return { at: s.at, end, secs: (end - s.at) / 1000, idle: s.idle, len: fmtTime(Math.round((end - s.at) / 1000)) };
}
// the strip above it in the queue: the silence before it
function wallStripHtml(e, i) {
  const on = gapWall === e && gapUntil > Date.now(), f = gfBefore(e);
  if (on) {
    const left = Math.max(0, Math.ceil((gapUntil - Date.now()) / 1000)), pct = gapLen ? Math.min(100, Math.max(0, 100 - left / gapLen * 100)) : 0;
    return `<div class="qwait on${f ? ' mus' : ''}" data-gf="wall" data-i="${i}" title="${f ? `Music from ${gfNamed(f)}` : 'Silence'} until “${esc(e.name)}” plays at its set time (right-click for more)"><span class="qw-ic">${icon(gfIcon(e))}</span>
      <span class="qw-t">${gfRow(e) || 'Silence'} — “${esc(e.name)}” plays in <b class="qw-left">${fmtTime(left)}</b></span><span class="qw-bar"><i style="width:${pct.toFixed(1)}%"></i></span>
      <button class="qw-btn" data-wact="now" title="End the ${f ? 'music' : 'silence'}: play it now (its set time is cancelled)">Play now</button></div>`;
  }
  const s = e.playAt ? wallSpan(e) : null;
  if (!s || s.secs < 1) return '';
  const mus = f && s.secs >= GF_MIN, held = atHeld(i), name = `“${esc(e.name)}”`;
  const btn = mus ? ['quiet', 'Leave silent', 'No music: silence until its time'] : held ? ['fill', 'Fill with songs', 'No silence: the songs below it play until its time, then it cuts in'] : ['music', 'Fill with music', `Music from ${fill.folder ? gfNamed(fill.folder) : 'the default folder'} plays until its time`];
  return `<div class="qwait${mus ? ' mus' : ''}" data-gf="wall" data-i="${i}" title="${mus ? `Music from ${gfNamed(f)} plays until the set time of ${name}` : `Nothing plays until the set time of ${name}${held ? ': the songs below it play after it' : ''}`} (right-click to fill the silence with music)"><span class="qw-ic">${icon(mus ? 'folderOpen' : 'hourglass')}</span>
    <span class="qw-t">${mus && s.idle ? `Silence — Play starts music from ${gfNamed(f)}, until <b>${tlClock(s.end)}</b>` : `${mus ? `${gfNamed(f)} plays` : 'Silence'} ${s.now ? `until <b>${tlClock(s.end)}</b>` : `<b>${s.len}</b> · ${tlClock(s.at)} – ${tlClock(s.end)}`}`}, then ${name}</span>
    <button class="qw-btn" data-wact="${btn[0]}" data-i="${i}" title="${btn[2]}">${btn[1]}</button></div>`;
}
// one that is passed over until its time (t.atPass) stands where it plays: right after the entry playing at that time
// (from the timeline). No other entry is ever moved: a set time does not change the order of the queue.
var atPlaceWas = [];
function atPlace(data) {
  // (on: the song playing — or, in a wait before a folder, that folder: nothing is current then)
  const on = S.queue[S.current] || (gapUntil ? (gapNow() ? gapBase.e : gapWall) : null) || (S.queue.includes(stood) ? stood : null);
  if (!on && queueEnded) return false;           // (the queue has ended: it stays where it is)
  const held = S.queue.filter(t => t.playAt && t.atPass && !t.ff && t !== on).sort((a, b) => a.playAt - b.playAt || S.queue.indexOf(a) - S.queue.indexOf(b));
  if (!held.length || !data) return false;
  const heldSet = new Set(held);
  const starts = new Map();
  for (const x of data.items) if (x.track && !x.cont && !starts.has(x.track)) starts.set(x.track, x.at);
  const cur = S.queue[S.current], sel = S.queue[S.selected];
  const rest = S.queue.filter(t => !heldSet.has(t));
  const curK = on ? rest.indexOf(on) : -1;
  for (const e of held) {
    // the last entry (not played yet) that starts at or before its time
    let k = -1;
    for (let j = Math.max(0, curK); j < rest.length; j++) { const at = heldSet.has(rest[j]) ? rest[j].playAt : starts.get(rest[j]); if (at != null && at <= e.playAt + 1000) k = j; }
    if (k < 0) {                                   // nothing starts before it: before the first that has a time
      const first = rest.findIndex((x, j) => j >= Math.max(0, curK) && starts.has(x));
      k = first < 0 ? rest.length - 1 : first - 1;
    }
    let p = k + 1;
    const x = rest[k];
    if (x && (x.ff || isFolderEntry(x))) { const g = x.ff ? x.ff.g : null; while (p < rest.length && rest[p].ff && (rest[p].ff.g === g || rest[p].ff.entry === x)) p++; }   // (past a folder's songs)
    if (on && p <= rest.indexOf(on)) p = rest.indexOf(on) + 1;                // (never above the song playing)
    rest.splice(p, 0, e);
  }
  if (rest.every((t, i) => t === S.queue[i])) return false;
  // (going back to an order it left a moment ago: leave it — the times would only swap them again)
  atPlaceWas = atPlaceWas.filter(o => Date.now() - o.at < 10000);
  if (atPlaceWas.some(o => o.q.length === rest.length && rest.every((t, i) => t === o.q[i]))) return false;
  atPlaceWas.push({ q: S.queue.slice(), at: Date.now() });
  S.queue = rest;
  S.current = cur ? S.queue.indexOf(cur) : -1;
  S.selected = sel ? S.queue.indexOf(sel) : -1;
  return true;
}
// ---- “ends at” ----
// t.endAt: the time (ms) a song of the queue finishes. Its playAt is worked out from it — that much earlier as the
// song plays — and kept right (its length is learned, the speed is changed, only part of it is to play…).
const atClear = (t) => { delete t.playAt; delete t.endAt; delete t.atPass; delete t.gapFill; };
// (a time that is changed, or put back: whether it is passed over, and what fills the silence before it, stay)
const atKeeps = (t) => { const k = { atPass: t.atPass, gapFill: t.gapFill }; return () => { for (const x in k) if (k[x] !== undefined) t[x] = k[x]; }; };
const END_LATE = 2 * 60000;          // it may start this late (after a schedule, a busy moment); later it is passed over
// how long a song plays, by the clock (seconds; 0: its length isn't known): only its part, if one is set, without
// the silence that is skipped, at the playing speed
function endSecs(t) {
  const d = durations.get(t.path); if (!(d > 0) || isLive(t)) return 0;
  const v = trimFor(t) && trims.get(t.path), r = cutPart(t);
  const from = v && v.a ? Math.max(0, v.a - 0.12) : 0, to = v && v.b && d >= 8 ? d - v.b + 0.3 : d;
  if (r) {                                       // (its part fades out over its last F seconds)
    const F = Math.max(0.5, Math.min(S.fadeLen, r.secs / 4));
    if (r.secs - F < to) return Math.max(1, (r.secs - F - from) / S.speed + F);
  }
  return Math.max(1, (to - from) / S.speed);
}
// what has to be known for it: its length, and the silence at its ends
async function endLearn(t) {
  if (trimFor(t)) await trimAsk(t);
  if (durations.get(t.path) > 0) return;
  if (t.yt) { const r = await api.yt.video(t.yt).catch(() => null), v = r && r.items && r.items[0]; if (v) rememberYt(v); }
  else { const i = await api.mediaInfo(t.path).catch(() => null); if (i && i.audio && i.duration > 0) updateTrackDuration(t.path, i.duration); }
}
function endSync() {
  let moved = false;
  for (const t of S.queue) {
    if (!t.endAt || !t.playAt) continue;
    if (trimFor(t) && !trims.has(t.path)) trimAsk(t);
    const secs = endSecs(t), at = Math.round(t.endAt - secs * 1000);
    if (secs && Math.abs(at - t.playAt) > 200) { t.playAt = at; moved = true; }
  }
  if (moved) { renderQueue(); save(); tlTick(true); }
}
// its time has come
function atCheck(waited) {
  endSync(); atWaitSync();
  const waitE = [waited, gapWall].find(t => t && S.queue.includes(t)) || null;      // (the queue is silent until this one plays)
  const now = Date.now(), music = !!audio.getAttribute('src') && !audio.paused;
  // (“ends at” is taken up a little ahead: the fade-out of the music ends, and the song starts, right at its start)
  const lead = (t) => !t.endAt ? 0 : (music && !fading ? S.fadeLen * 1000 : 0) + 1000;
  let due = S.queue.filter(t => t.playAt && t.playAt - lead(t) <= now && !t.ff).sort((a, b) => a.playAt - b.playAt);
  if (!due.length || schedRun) return;                 // (a schedule playing: right after it)
  // too late to end at its time (the computer slept, a schedule played): it is not started
  for (const t of due.filter(t => t.endAt && now - t.playAt > END_LATE)) {
    toast(`“${t.name}” did not start: it is too late for it to end at ${atClock(t.endAt)} — it plays in its turn`); plog(`⤼ “${t.name}” — too late to end at ${atClock(t.endAt)}: its set time is cancelled`);
    due = due.filter(x => x !== t); atClear(t);
    { const c = S.queue[S.current], i = S.queue.indexOf(t);
      if (c && i < S.current) {      // (above the playing song its turn would never come: it plays next)
        const sel = S.queue[S.selected]; S.queue.splice(i, 1); S.current = S.queue.indexOf(c);
        let at = S.current + 1; if (c.ff) while (at < S.queue.length && S.queue[at].ff && S.queue[at].ff.g === c.ff.g) at++;
        S.queue.splice(at, 0, t); if (sel) S.selected = S.queue.indexOf(sel);
      } }
    renderQueue(); save();
    if (t === waitE && !due.length) { clearGap(); playIndex(S.queue.indexOf(t), { auto: true }); return; }      // (its turn is now)
  }
  // one not found (its drive is off): its time passes, the music goes on
  for (const t of due.filter(t => t.missing)) {
    toast(`${atLabel(t.playAt)}: “${t.name}” was not found — it did not play`); plog(`⤼ “${t.name}” — not found at its set time, ${atLabel(t.playAt)}`);
    atClear(t); renderQueue(); save();
    if (t === waitE && !due.some(x => !x.missing)) { clearGap(); atGoOn(S.queue.indexOf(t)); return; }
  }
  due = due.filter(t => !t.missing); if (!due.length) return;
  due = due.filter(t => t.playAt <= Math.max(now, due[0].playAt + 1000));      // (one taken up ahead is not yet the turn of the others)
  if (gapUntil && gapAfter && gapAfter.waitNext && gapThen && due[0] !== gapAfter && due[0] !== (gapNow() ? gapBase.e : S.queue[S.current] || S.queue[S.selected])) {
    if (due[0].playAt > now) return;
    const f = gapThen; clearGap(); return f();          // (a song is waiting for this very time)
  }
  const e = due[0], startAt = e.playAt, endAt = e.endAt || 0, label = atLabel(e.playAt), keeps = atKeeps(e);
  const cur = S.queue[S.current], playing = (!!audio.getAttribute('src') && !audio.paused) || gapUntil > now;
  // others due at the same moment (set together, or their times passed while the computer slept): they follow it in
  // order — each firing by itself a second later would cut the one before it off
  const more = due.slice(1).filter(x => x !== cur);
  for (const x of due) atClear(x);
  const sel = S.queue[S.selected];
  // a song only got ready (a wait, “stop after each”) or a folder waiting for Play hasn't played: before it, not after
  const ready = waitE || (gapNow() && !gapBase.e.ff ? gapBase.e : cur ? (audio.paused && cur === readySong && !cur.ff ? cur : null) : isFolderEntry(sel) ? sel : null);
  // (nothing current: the songs above it have not played — or only those above the one that was removed while it played)
  if (e !== cur && e !== ready && !(!cur && !ready && stood === e)) {
    S.queue.splice(S.queue.indexOf(e), 1);
    let at = ready ? S.queue.indexOf(ready) : cur ? S.queue.indexOf(cur) + 1 : S.queue.includes(stood) || !queueEnded || S.removePlayed ? S.queue.indexOf(stood) + 1 : endFirst() ? S.queue.indexOf(endFirst()) : S.queue.length;      // (the queue has ended: after it all, and before what was put in since)
    if (!ready && cur && cur.ff) while (at < S.queue.length && S.queue[at].ff && S.queue[at].ff.g === cur.ff.g) at++;
    S.queue.splice(at, 0, e);
  }
  // (it is the one the queue waited for: others with a later time that stand right above it follow it, as when a song plays)
  else if (e === ready && !S.shuffle) {
    const i = S.queue.indexOf(e); let at = i;
    while (at > 0 && S.queue[at - 1].playAt && !S.queue[at - 1].ff) at--;
    if (at < i) { S.queue.splice(i, 1); S.queue.splice(at, 0, e); }
  }
  if (more.length) {
    S.queue = S.queue.filter(x => !more.includes(x));
    let at = S.queue.indexOf(e) + 1;
    while (at < S.queue.length && S.queue[at].ff && S.queue[at].ff.entry === e) at++;
    S.queue.splice(at, 0, ...more);
  }
  if (cur) S.current = S.queue.indexOf(cur);
  if (sel) S.selected = S.queue.indexOf(sel);
  renderQueue(); save();
  toast(`${endAt ? `“${e.name}” starts, to end at ${atClock(endAt)}` : `${label}: “${e.name}” plays now (its set time)`}${more.length ? ` — then ${more.length === 1 ? `“${more[0].name}”` : `${more.length} more set for that time`}` : ''}`);
  plog(`⏰ “${e.name}”${isFolderEntry(e) ? ' (folder)' : ''} — ${endAt ? `starts at ${tlClockS(startAt)}, to end at ${atClock(endAt)}` : `its set time, ${label}`}`);
  plogWhy = `“${e.name}” started at its set time`;
  const faded = music && !fading;
  // (something else starts while the music fades out for it — a schedule, a song started by hand: its time is not lost, it plays right after)
  const back = () => { if (!S.queue.includes(e) || e.playAt) return; e.playAt = startAt; if (endAt) e.endAt = endAt; keeps(); };
  // (it was silent, and it does not start after all: the silence — or the wait between two songs — goes on)
  const wait0 = gapNow(), until0 = gapUntil, by0 = gapAfter, off0 = playbackStopped;
  const still = () => {
    if (!audio.paused || (playbackStopped && !off0) || schedRun || gapUntil > Date.now()) return;
    if (waitE && S.queue.includes(waitE)) { if (waitE.playAt) atWaitFor(waitE); else atWaitOver(waitE); } else if (wait0) gapRedo(wait0, until0, by0);
  };
  const go = () => {
    // (given a later time while the music faded out for it: the song before it plays on)
    if (S.queue.includes(e) && e.playAt) {
      if (e.playAt > Date.now() + 1500) {
        if (!faded) return still();
        if (!audio.paused || playbackStopped || schedRun) return;
        if (audio.ended) songEnded(true); else audio.play().catch(() => {});
        return;
      }
      atClear(e);
    }
    // (removed while the music faded out for it: the queue goes on as when a song has ended — not after Stop, or Play)
    if (!S.queue.includes(e)) {
      if (!faded) return still();
      if (!audio.paused || playbackStopped || schedRun) return;
      if (wantLoop()) { audio.currentTime = 0; audio.play().catch(() => {}); }       // (Loop one: the song again)
      else if (isLive(S.queue[S.current] || {})) next(true); else songEnded(true);
      return;
    }
    if (endAt) {
      const ms = startAt - Date.now();
      if (ms > 40) { setTimeout(go, ms); return; }                          // (the song before it ended in its fade, or nothing plays: at the start itself)
      if (schedRun) return back();                                          // (a schedule came in just now: after it)
      if (S.queue[S.current] === e && !audio.paused) return;                // (started by hand meanwhile)
      e.fromStart = true;
    }
    // (songs put above it while the music faded out for it: they follow it)
    { const c = S.queue[S.current], i = S.queue.indexOf(e);
      if (c && i > S.current && S.queue.slice(S.current + 1, i).some(atBehind)) {
        S.queue.splice(i, 1);
        let at = S.current + 1; if (c.ff) while (at < S.queue.length && S.queue[at].ff && S.queue[at].ff.g === c.ff.g) at++;
        S.queue.splice(at, 0, e); if (S.selected >= at && S.selected < i) S.selected++; else if (S.selected === i) S.selected = at;
      } }
    atFiring = e; try { playIndex(S.queue.indexOf(e), { auto: true }); } finally { atFiring = null; }
  };
  go.starts = true; go.timed = e; go.back = back;      // (stopAtTick leaves this fade alone)
  clearGap(); if (e === waitE) atSoon = e;
  if (endAt && startAt > now) { if (music && !fading) fadeOut(Math.max(0.05, (startAt - Date.now()) / 1000), go); else go(); }
  else if (playing && !audio.paused) fadeOut(Math.max(0.05, S.fadeLen), go); else go();
}
setInterval(atCheck, 1000);
// ---- the Play log: everything the player plays (Scheduler › History › Everything played) ----
// One line when a song stops playing: when it started, how long it played, and how it ended — queue songs,
// folder songs and scheduled songs alike; and the waits, set times, folder turns and stops in between.
var plogCur = null, plogWhy = '';
const plogClock = (ms) => new Date(ms).toTimeString().slice(0, 8);
function plog(lines) { try { api.playlog.write(lines); } catch {} }
function plogWhere(t) {
  if (t.sched) return ` · scheduled “${t.sched.name}” (${t.sched.time})`;
  if (t.ff) return ` · from folder “${t.ff.entry.name}”`;
  return t.yt ? ' · YouTube' : '';
}
function plogOpen(t) { plogCur = { t, at: Date.now(), played: 0, pos: audio.currentTime || 0 }; }
function plogClose(how) {
  const c = plogCur; plogCur = null;
  const why = how || plogWhy || 'another song was started'; plogWhy = '';
  if (!c) return;
  const t = c.t, d = durations.get(t.path), secs = Math.round(c.played);
  if (secs < 2 && !/end/.test(why)) { plog(`⤼ “${t.name}”${plogWhere(t)} — not played (${why})`); return; }
  plog(`♪ “${t.name}”${plogWhere(t)} · ${plogClock(c.at)}–${plogClock(Date.now())} · played ${fmtTime(secs)}${d && !isLive(t) ? ` of ${fmtTime(d)}` : ''} — ${why}`);
}
audio.addEventListener('playing', () => {
  const c = S.queue[S.current]; if (!c) return;
  if (plogCur && plogCur.t === c) return;
  if (plogCur) plogClose();
  plogOpen(c);
});
audio.addEventListener('timeupdate', () => {
  const c = plogCur; if (!c || c.t !== S.queue[S.current]) return;
  const p = audio.currentTime || 0, d = p - c.pos;
  if (!audio.paused && d > 0 && d < 1.5) c.played += d;
  c.pos = p;
});
window.addEventListener('beforeunload', () => plogClose('the player was closed'));
// how a song cut short ended
function plogCutWhy(t) {
  const e = t && t.ff && t.ff.entry;
  if (e && pfTimed(e) && !e.pfOn) return `faded out — folder “${e.name}” played ${pfWords(e)}`;
  const r = t && cutRule(t);
  return r ? `✂ faded out after ${fmtTime(r.secs)} (${r.why})` : 'faded out';
}
// ---- the dialog ----
var atList = [], atEnd = false, atBusy = false;      // (atEnd: the time chosen is when the song ends)
const atHms = (d, secs = true) => [d.getHours(), d.getMinutes(), secs ? d.getSeconds() : 0].map(n => String(n).padStart(2, '0')).join(':');
function openPlayAt(list, end = false) {
  atList = list.filter(t => t && !t.sched && !t.ff);
  if (!atList.length) return;
  const t = atList[0];
  atEnd = end && atList.length === 1 && !isFolderEntry(t);
  $('#atHead').textContent = atEnd ? 'End it at' : 'Play it at';
  $('#atTime').setAttribute('aria-label', atEnd ? 'The time it ends at' : 'The time it plays at');
  $('#atTitle').textContent = `${atEnd ? 'End' : 'Play'} at a specific time — ${atList.length === 1 ? t.name || 'song' : atList.length + ' entries'}`;
  const was = atEnd ? t.endAt : !t.endAt && t.playAt;      // (not set yet: a whole minute is suggested)
  $('#atTime').value = atHms(new Date(was || Date.now() + (atEnd ? endSecs(t) + 600 : 600) * 1000), !!was);
  $('#atRemove').hidden = !t.playAt;
  atBusy = atEnd;
  if (atEnd) endLearn(t).catch(() => {}).then(() => { if (atEnd && atList[0] === t) { atBusy = false; atShow(); } });
  atShow();
  openModal('#atModal');
  setTimeout(() => $('#atTime').focus(), 40);
}
function atWhen() {
  const v = $('#atTime').value; if (!/^\d\d:\d\d/.test(v)) return 0;
  const [h, m, s = 0] = v.split(':').map(Number), now = new Date();
  let at = new Date(now.getFullYear(), now.getMonth(), now.getDate(), h, m, s).getTime();
  if (at <= Date.now()) at += 86400000;              // (past today: tomorrow)
  if (atEnd && at - endSecs(atList[0]) * 1000 <= Date.now()) at += 86400000;      // (it is too long to end then today)
  return at;
}
function atShow() {
  const at = atWhen(), secs = atEnd ? endSecs(atList[0]) : 0;
  $('#atQuick').querySelectorAll('[data-in]').forEach(b => { b.disabled = atEnd && b.dataset.in * 60 - 60 <= secs; });      // (sooner than the song is long)
  if (atEnd) {
    const day = (ms) => (new Date(ms).toDateString() === new Date().toDateString() ? 'today' : 'tomorrow'), start = at - secs * 1000;
    const [h, m, s = 0] = $('#atTime').value.split(':').map(Number), today = new Date().setHours(h, m, s, 0);
    $('#atNote').textContent = !at ? 'Choose the time.' : atBusy ? 'Reading the length of the song…' : !secs ? 'The length of this song can’t be read, so its start can’t be worked out.'
      : `${today > Date.now() && at > today + 1000 ? `Too late to end at ${atClock(at)} today. ` : ''}It plays for ${fmtTime(Math.round(secs))}: it starts ${day(start)} at ${tlClockS(start)} and ends ${day(at)} at ${atClock(at)}. The song playing then fades out just before. It stays in its place in the queue: the songs below it play after it.`;
    return;
  }
  $('#atNote').textContent = at ? `${new Date(at).toDateString() === new Date().toDateString() ? 'Today' : 'Tomorrow'} at ${atClock(at)} — in ${fmtTime(Math.round((at - Date.now()) / 1000))}. It stays in its place in the queue: the songs above it play until then, the songs below it play after it. At ${atClock(at)} the playing song fades out and it plays — also if nothing is playing then.` : 'Choose the time.';
}
$('#atTime').addEventListener('input', atShow);
$('#atTime').addEventListener('keydown', (e) => { if (e.key === 'Enter') $('#atSave').click(); });
$('#atQuick').addEventListener('click', (e) => {
  const b = e.target.closest('[data-in]'); if (!b) return;
  $('#atTime').value = atHms(new Date(Date.now() + +b.dataset.in * 60000), false); atShow();
});
$('#atCancel').onclick = () => closeModals();
$('#atRemove').onclick = () => { for (const t of atList) atClear(t); closeModals(); renderQueue(); save(); toast(atList.length === 1 ? atOff(atList[0]).replace(/^t/, 'T') : 'The set times are cancelled — they play in their turn'); };
$('#atSave').onclick = () => {
  const at = atWhen(); if (!at) { toast('Choose the time'); return; }
  const secs = atEnd ? endSecs(atList[0]) : 0;
  if (atEnd && !secs) { toast(atBusy ? 'Reading the length of the song — one moment' : 'The length of this song can’t be read, so it can’t be set to end at a time'); return; }
  const cur = S.queue[S.current];
  const set = atList.filter(t => !(t === cur && !audio.paused));
  for (const t of set) { const keeps = atKeeps(t); atClear(t); keeps(); t.playAt = at; if (atEnd) { t.endAt = at; t.playAt = Math.round(at - secs * 1000); } }
  closeModals(); renderQueue(); save(); tlTick(true);
  if (!set.length) { toast(`“${atList[0].name}” is playing now, so no time was set for it`); return; }
  const after = atSaid(set);
  if (atEnd) { toast(`“${set[0].name}” ends at ${atLabel(at)} — it starts at ${tlClockS(set[0].playAt)}${after}`); return; }
  toast(`${set.length === 1 ? `“${set[0].name}”` : `${set.length} entries`} play${set.length === 1 ? 's' : ''} at ${atLabel(at)}${set.length < atList.length ? ' — the one playing now gets no time' : ''}${after}`);
};
// what a time that was just set means for the songs around it
function atSaid(set) {
  const e = set.find(t => atHeld(S.queue.indexOf(t)) && S.queue.indexOf(t) > S.current); if (!e) return '';
  const s = wallSpan(e);
  return `. The songs below play after it${s && s.len ? ` — ${s.len} of ${gfBefore(e) ? `music from “${folderName(gfBefore(e))}”` : 'silence'} before it` : ''}`;
}
// songs were put into the queue below one with a set time: they wait for it
function atLater(list) {
  const from = (e) => S.queue.indexOf(e), w = gapWall && gapUntil > Date.now() && from(gapWall) >= 0 ? from(gapWall) : atWall(); if (w < 0) return '';
  const n = list.filter(t => atBehind(t) && from(t) > w).length, e = S.queue[w]; if (!n || S.shuffle || e.atPass) return '';
  return ` — ${list.length === 1 ? 'it plays' : n === list.length ? 'they play' : `${n} of them play`} after “${e.name}” (${atLabel(e.playAt)})`;
}
// the order was changed: which songs wait for a set time now
function atOrder() { const w = atWall(), e = S.queue[w]; return e ? `. The songs below “${e.name}” play after it (${atLabel(e.playAt)})` : ''; }
function atMenu(list) {
  const items = list.filter(t => !t.sched && !t.ff);
  if (!items.length) return [];
  const t = items[0], one = items.length === 1;
  return [
    { label: one && t.playAt && !t.endAt ? `${isFolderEntry(t) ? 'Starts' : 'Plays'} at ${atLabel(t.playAt)} — change…` : isFolderEntry(t) ? 'Start at a specific time…' : 'Play at a specific time…', icon: 'clock', action: () => openPlayAt(items) },
    // (one song: a folder's songs are only picked at its turn, and a live stream has no length)
    one && !isFolderEntry(t) && !isLive(t) && { label: t.endAt ? `Ends at ${atLabel(t.endAt)} — change…` : 'End at a specific time…', icon: 'clock', action: () => openPlayAt(items, true) },
    one && t.playAt && { label: 'Cancel the set time', icon: 'undo', reset: true, action: () => atCancel(t, atOff(t)) },
  ];
}
// ---- the clock in the top bar (the time now, with seconds) ----
function tickClock() {
  const el = $('#tbClock');
  if (el) el.textContent = clockFmt(Date.now(), true);
  setTimeout(tickClock, 1000 - (Date.now() % 1000) + 5);
}
tickClock();
// the time as the player shows it: 24-hour (14:05) or 12-hour (2:05 PM) — right-click the clock to change
function clockFmt(ms, secs = false) {
  const d = new Date(ms), h = d.getHours(), m = String(d.getMinutes()).padStart(2, '0'), x = secs ? ':' + String(d.getSeconds()).padStart(2, '0') : '';
  return S.clock12 ? `${h % 12 || 12}:${m}${x} ${h < 12 ? 'AM' : 'PM'}` : `${String(h).padStart(2, '0')}:${m}${x}`;
}
function hmShow(hm) {      // 'HH:MM' or 'HH:MM:SS' (as the Scheduler gives it) → as the player shows times
  if (!S.clock12 || !TOD.test(hm || '')) return hm || '';
  const h = +hm.slice(0, 2);
  return `${h % 12 || 12}${hm.slice(2)} ${h < 12 ? 'AM' : 'PM'}`;
}
function setClock12(on) {
  S.clock12 = !!on;
  $('#app').classList.toggle('clock12', S.clock12);
  const el = $('#tbClock'); if (el) el.textContent = clockFmt(Date.now(), true);
  tlQueueSig = ''; renderQueue(); renderSoon(); tlTick(true); layoutTopBar(); save();
}
$('#tbClockBox').addEventListener('contextmenu', (e) => {
  const now = Date.now(), h = new Date(now).getHours();
  showMenu(e, [
    { label: 'Clock', icon: 'clock', disabled: true },
    '-',
    { label: `24-hour  (${String(h).padStart(2, '0')}:00)`, icon: S.clock12 ? 'dot' : 'check', hl: !S.clock12, action: () => setClock12(false) },
    { label: `12-hour, AM / PM  (${h % 12 || 12}:00 ${h < 12 ? 'AM' : 'PM'})`, icon: S.clock12 ? 'check' : 'dot', hl: S.clock12, action: () => setClock12(true) },
    '-',
    { label: 'Check with internet time', icon: 'refresh', action: () => $('#clockSync').click() },
    { label: 'Hide the clock', icon: 'x', action: () => hidePart('clock') },
  ]);
});
// the sync button: how far the computer's clock is off, by internet time; set it right if it is
$('#clockSync').onclick = async () => {
  const b = $('#clockSync'); if (b.classList.contains('busy')) return;
  b.classList.add('busy');
  let r;
  try { r = await api.clock.check(); } catch { r = null; } finally { b.classList.remove('busy'); }
  if (!r || !r.ok) { toast((r && r.error) || 'Could not check the clock'); return; }
  const off = r.offset, abs = Math.abs(off), words = abs < 60000 ? `${(abs / 1000).toFixed(1)} s` : fmtTime(Math.round(abs / 1000));
  $('#tbClock').title = `The time now — checked with internet time (${r.host}) at ${clockFmt(Date.now(), true)}: ${abs < 1000 ? 'right' : `${words} ${off > 0 ? 'slow' : 'fast'}`}`;
  if (abs < 1000) { toast(`The clock is right — checked with internet time (off by ${(abs / 1000).toFixed(2)} s)`); return; }
  const ok = await api.confirm({ message: `This computer's clock is ${words} ${off > 0 ? 'slow' : 'fast'}.`, detail: `Set it right by internet time (${r.host})? Windows asks for permission first. The schedules and set times follow the computer's clock.`, ok: 'Set the clock' });
  if (!ok) return;
  const f = await api.clock.fix(off).catch(() => null);
  if (!f || !f.ok) { toast((f && f.error) || 'The clock was not changed'); return; }
  const again = await api.clock.check().catch(() => null);
  toast(again && again.ok && Math.abs(again.offset) < 1500 ? 'The clock is set right by internet time' : 'The clock was changed — press the sync button again to check');
};
// ---- Settings › Playback › Long songs ----
function showLongCut() {
  const r = S.longCut || {};
  $('#longCutOn').checked = !!r.on; $('#longCutPlay').value = String(r.play || 3); $('#longCutOver').value = String(r.over || 10);
  $('#longCutNote').textContent = `${r.on ? 'On' : 'Off'}: a song longer than ${r.over || 10} min plays only its first ${r.play || 3} min, then fades out and the next song plays. A song’s own choice (right-click › Play only part…) and a folder’s option come first; live streams and scheduled songs are not cut.`;
}
function setLongCut() {
  const play = Math.max(1, Math.min(600, Math.round(+$('#longCutPlay').value) || 3)), over = Math.max(1, Math.min(600, Math.round(+$('#longCutOver').value) || 10));
  S.longCut = { on: $('#longCutOn').checked, play, over };
  cutFor = null; showLongCut(); renderQueue(); save();
}
for (const id of ['longCutOn', 'longCutPlay', 'longCutOver']) $('#' + id).addEventListener('change', setLongCut);
audio.addEventListener('play', updatePlayState);
audio.addEventListener('pause', updatePlayState);
let errorRun = 0;
audio.addEventListener('playing', () => { errorRun = 0; fillTry = false; const t = S.queue[S.current]; if (t) delete t.failAt; });
audio.addEventListener('error', () => {
  if (playbackStopped || S.current < 0 || !audio.getAttribute('src')) return;
  const t = S.queue[S.current];
  // was it meant to be playing? (a song only got ready — at start-up or in cue mode — must not start by itself)
  const wanted = !audio.paused;
  // nothing plays now: show Play, and a press tries again (togglePlay sees audio.error)
  if (!audio.paused) audio.pause(); else updatePlayState();
  // the next song, got ready during a wait: nothing now (the wait goes on) — when it is over it is tried again
  if (!wanted && gapUntil > Date.now() && (!gapThen || gapWall)) return;
  // a song in a format the built-in player can't open: try once more through the converter
  if (t && !t.yt && !isVideo(t) && !viaConverter.has(t.path) && audio.error && audio.error.code >= 3) {
    viaConverter.add(t.path); playIndex(S.current, { autoplay: wanted }); return;
  }
  if (t && isLive(t) && (wanted || liveRetry)) { liveReconnect(t); return; }   // a live feed that dropped: connect again
  if (t && t.yt) { ytPlayError(t, playbackAttempt, wanted); return; }
  if (!wanted) { toast(`Couldn't open “${t?.name}”`); return; }
  errorRun++; if (t) t.failAt = Date.now();
  if (!errorGoesOn(t)) { errorStuck(fillTry ? `Couldn't play “${t?.name}”` : "Couldn't play any song in the queue"); return; }
  toast(`Couldn't play “${S.queue[S.current]?.name}” — skipping`);
  scheduleErrorSkip(playbackAttempt, errorRun > 5 && fillReady() ? 150 : 600);      // (a drive that is off: the default folder is not kept waiting)
});
audio.addEventListener('loadedmetadata', () => {
  const t = S.queue[S.current];
  if (t && isFinite(audio.duration) && !isLive(t)) updateTrackDuration(t.path, audio.duration);   // (a live stream has none)
  updateTime();
});
let lastSave = 0;
// a play is counted after 10 s (or half of a short song) really listened — resuming or seeking further doesn't count
let counted = false, listened = 0, lastTick = -1;
function resetPlayCount() { counted = false; listened = 0; lastTick = -1; }
audio.addEventListener('seeking', () => { lastTick = -1; });
audio.addEventListener('play', () => { lastTick = -1; });
const LONG_TRACK = 600; // seconds — tracks this long remember where you stopped
function rememberPosition() {
  const t = S.queue[S.current];
  if (!t || !S.resumeLong || !(audio.duration >= LONG_TRACK)) return;
  const c = audio.currentTime;
  if (c > 5 && c < audio.duration - 15) {
    delete S.resume[t.path]; S.resume[t.path] = Math.floor(c);   // re-insert = most recent
    const keys = Object.keys(S.resume);
    if (keys.length > 300) for (const k of keys.slice(0, keys.length - 300)) delete S.resume[k];
  } else delete S.resume[t.path];
}
audio.addEventListener('timeupdate', () => {
  updateTime();
  if (!counted) {
    const c = audio.currentTime;
    if (!audio.paused && !audio.seeking && lastTick >= 0) { const d = c - lastTick; if (d > 0 && d < 2) listened += d; }
    lastTick = c;
    if (listened >= Math.min(10, (audio.duration || 20) / 2)) { counted = true; recordPlay(S.queue[S.current]); }
  }
  if (Date.now() - lastSave > 15000) { lastSave = Date.now(); rememberPosition(); savePosition(); }
});
audio.addEventListener('pause', () => { rememberPosition(); save(); });

function updatePlayState() {
  updateTopBar();
  const quiet = audio.paused && !gfPlaying();
  setIcon($('#playBtn'), quiet ? 'play' : 'pause');
  if ('mediaSession' in navigator) navigator.mediaSession.playbackState = quiet ? 'paused' : 'playing';
  updateCurrentRowIcon();
  syncEqTimer();
}
const seek = $('#seek');
const seekP = (p) => $('#seekWrap').style.setProperty('--p', p + '%');        // (the bar and the waveform behind it)
let seeking = false;
// queue header: number of songs, total length and — while playing — how long until the queue ends
function updateQueueTitle() {
  const name = S.theme === 'studio' ? 'Cue list' : 'Queue';
  const el = $('#queueTitle');
  if (!S.queue.length) { el.textContent = name; el.title = ''; return; }
  const total = S.queue.reduce((n, t) => n + (durations.get(t.path) || 0), 0);
  let txt = `${name} · ${S.queue.length} song${S.queue.length > 1 ? 's' : ''}${total ? ' · ' + fmtTime(total) : ''}`;
  let tip = '';
  if (S.current >= 0 && !S.shuffle && isFinite(audio.duration) && audio.src) {
    let left = Math.max(0, audio.duration - audio.currentTime);
    for (let i = S.current + 1; i < S.queue.length; i++) left += durations.get(S.queue[i].path) || 0;
    txt += ` · ${fmtTime(left)} left`;
    tip = `About ${fmtTime(left)} until the end of the queue`;
  }
  el.textContent = txt; el.title = tip ? `${txt} — ${tip}` : txt;
  if (el.clientWidth && el.scrollWidth > el.clientWidth + 1) {
    const rest = txt.split(' · ').slice(1);                     // (without “Queue”; then without the word “songs”)
    el.textContent = rest.join(' · ');
    if (el.scrollWidth > el.clientWidth + 1) { rest[0] = String(S.queue.length); el.textContent = rest.join(' · '); }
  }
}
// time display modes (click the right-hand time to switch):
//  left  → left "1:37"         right "−3:12"   (default)
//  both  → left "1:37 / 4:49"  right "−3:12"
//  total → left "1:37"         right "4:49"
const TIME_MODES = ['left', 'both', 'total'];
function leftTime(d, c) {
  return fmtTime(c) + (S.timeMode === 'both' && isFinite(d) ? ' / ' + fmtTime(d) : '');
}
function rightTime(d, c) {
  if (!isFinite(d)) return '0:00';
  return S.timeMode === 'total' ? fmtTime(d) : '−' + fmtTime(Math.max(0, d - c));
}
let lastQueueTitle = 0;
function updateTime() {
  if (isLive(nowSong() || {})) {              // a live stream: no length, no seeking — LIVE
    $('#curTime').textContent = fmtTime(audio.currentTime); $('#durTime').innerHTML = LIVE_TAG;
    seek.disabled = true; seek.value = 0; seekP(0);
    return;
  }
  if (seek.disabled) seek.disabled = false;
  const d = nowEl().duration, c = nowEl().currentTime;
  if (!seeking) { $('#curTime').textContent = leftTime(d, c); $('#durTime').textContent = rightTime(d, c); }
  if (Date.now() - lastQueueTitle > 1000) { lastQueueTitle = Date.now(); updateQueueTitle(); }
  if (!seeking) { const p = d ? c / d * 1000 : 0; seek.value = p; seekP(p / 10); }
}
seek.addEventListener('input', () => {
  seeking = true;
  seekP(seek.value / 10);
  const d = nowEl().duration;
  if (d) {
    const c = seek.value / 1000 * d;
    $('#curTime').textContent = leftTime(d, c);
    $('#durTime').textContent = rightTime(d, c);
  }
});
function setTimeMode(m, notify) {
  S.timeMode = TIME_MODES.includes(m) ? m : 'left';
  $('#timeMode').value = S.timeMode;
  $('#durTime').title = 'Click to change how times are shown';
  updateTime(); save();
  if (notify) toast({ both: 'Showing played / full length and time left', left: 'Showing played and time left', total: 'Showing played and full length' }[S.timeMode]);
}
$('#durTime').addEventListener('click', () => setTimeMode(TIME_MODES[(TIME_MODES.indexOf(S.timeMode) + 1) % TIME_MODES.length], true));
$('#timeMode').addEventListener('change', (e) => setTimeMode(e.target.value, true));
seek.addEventListener('change', () => {
  { const el = nowEl(); if (el.duration) el.currentTime = seek.value / 1000 * el.duration; }
  seeking = false;
});

function showNowPlaying() {
  const t = nowSong();
  $('#npTitle').innerHTML = t ? mediaMark(t) + esc(t.name || 'YouTube video') : 'Nothing playing';
  $('#npSub').textContent = !t ? 'Add songs from the left to start' : t.missing ? 'Not found — is the drive connected?' : t.rootName + (t.rel ? ' › ' + relShow(t) : '');
  $('#npFmt').textContent = t ? t.ext : '';
  updateFavBtn();
  const art = $('#art');
  if (t && S.theme !== 'studio') {
    const h = hashHue(t.name);
    art.style.background = `linear-gradient(135deg, hsl(${h} 75% 62%), hsl(${(h + 60) % 360} 80% 60%))`;
  } else art.style.background = '';
  document.title = windowTitle();   // window title: only the player's name (never the song: Windows finds the window by it)
  updateTopBar();
  if ('mediaSession' in navigator) {
    navigator.mediaSession.metadata = t ? new MediaMetadata({ title: t.name, artist: t.rootName, album: t.rel ? relShow(t) : t.rootName }) : null;
  }
  if (!t) updateTime();
  waveSync(); nowSoon();
}

// ---- loop / shuffle ----
function setLoop(mode) {
  S.loopMode = mode;
  audio.loop = wantLoop();
  $('#loopAllBtn').classList.toggle('on', mode === 'all');
  $('#loopOneBtn').classList.toggle('on', mode === 'one');
  save();
}
$('#loopAllBtn').onclick = () => { setLoop(S.loopMode === 'all' ? 'off' : 'all'); toast(S.loopMode === 'all' ? 'Loop all: on' : 'Loop: off'); };
$('#loopOneBtn').onclick = () => { setLoop(S.loopMode === 'one' ? 'off' : 'one'); toast(S.loopMode === 'one' ? 'Loop one: on' : 'Loop: off'); };
function cycleLoop() { const m = { off: 'all', all: 'one', one: 'off' }[S.loopMode]; setLoop(m); toast(m === 'off' ? 'Loop: off' : `Loop ${m}: on`); }
function setShuffle(on) { S.shuffle = on; S.shuffleHistory = []; shuffleDone = new Set(); $('#shuffleBtn').classList.toggle('on', on); renderQueue(); updateQueueTitle(); save(); }
$('#shuffleBtn').onclick = () => { setShuffle(!S.shuffle); toast(S.shuffle ? 'Shuffle: on' : 'Shuffle: off'); };

// ---- transport buttons ----
$('#playBtn').onclick = togglePlay;
$('#nextBtn').onclick = () => next(false);
$('#prevBtn').onclick = prev;
$('#stopBtn').onclick = () => stop();

// ---- fade out ----
let fadeTimer = null, fadeThen = null;
function cancelFade() {
  if (!fadeTimer) return;
  clearInterval(fadeTimer); fadeTimer = null; fading = false; fadeMul = 1; fadeThen = null;
  applyVolume();
}
// then: instead of only pausing at the end, call it (scheduled songs follow the fade)
function fadeOut(seconds = S.fadeLen, then = null) {
  if (audio.paused || fading) { if (then) { cancelFade(); then(); } return; }
  fading = true; fadeThen = then;
  const steps = Math.max(1, Math.round(seconds * 20)); let k = 0;
  fadeTimer = setInterval(() => {
    k++; fadeMul = Math.max(0, 1 - k / steps); applyVolume();
    if (k >= steps) {
      clearInterval(fadeTimer); fadeTimer = null; fading = false; fadeThen = null; audio.pause(); fadeMul = 1; applyVolume();
      if (then) { then(); return; }
      sleepStopping = false;
    }
  }, 50);
}
$('#fadeBtn').onclick = () => {
  if (cutting) { cutting = null; return; }
  if (audio.paused && gapUntil > Date.now()) { const w = gapWall; gfEnd(fadeNow(), 'faded out by hand'); clearGap(); toast(w && w.playAt ? `The wait was ended — “${w.name}” still plays at ${atLabel(w.playAt)}` : 'The wait was ended — the music stays stopped'); return; }   // (in a wait: nothing to fade)
  fadeOut(fadeNow());
};   // (while a part fades out: it stops there)
// the little box beside it: how long the fade button fades. It shows the default (Settings › Playback ›
// Fade-out length, in yellow); another time chosen there is used by the fade button until it is changed back.
const FADE_TIMES = [1, 2, 3, 5, 8, 10, 15, 20, 30];
var fadeChoice = 0;
const fadeNow = () => fadeChoice || S.fadeLen;
function renderFadeLen() {
  const b = $('#fadeLenBtn'); if (!b) return;
  const v = fadeNow(), def = v === S.fadeLen;
  b.textContent = `${v}s`;
  b.classList.toggle('def', def);
  b.title = `Fade-out: ${v} s${def ? ' (the default)' : ` — the default is ${S.fadeLen} s`} — click to choose`;
  $('#fadeBtn').title = `Fade out and stop (${v} s)`;
}
$('#fadeLenBtn').onclick = (e) => {
  const v = fadeNow();
  showMenu(e, [
    { label: 'Fade-out time', icon: 'fade', disabled: true },
    '-',
    ...FADE_TIMES.map(s => ({ label: `${s} s${s === S.fadeLen ? '  — default' : ''}`, icon: s === v ? 'check' : 'dot', hl: s === S.fadeLen,
      action: () => { fadeChoice = s === S.fadeLen ? 0 : s; renderFadeLen(); toast(`Fade-out: ${s} s${s === S.fadeLen ? ' (the default)' : ''}`); } })),
    v !== S.fadeLen && '-',
    v !== S.fadeLen && { label: `Make ${v} s the default`, icon: 'gear', action: () => { S.fadeLen = v; fadeChoice = 0; $('#fadeLen').value = String(v); renderFadeLen(); save(); toast(`Default fade-out: ${v} s`); } },
  ]);
};

// ---- volume ----
const vol = $('#volume');
let tGain = 1;     // fade between songs (1 = full)
let fadeMul = 1;   // fade-out button / sleep timer (1 = full)
// sound chain once "Even out loudness" has been used: player → (leveller) → volume → sound card
let actx = null, aSrc = null, aDeck = null, aMix = null, aComp = null, aGain = null, aVol = null;
// ---- announcement (Settings › Extra features — off until it is turned on): the music is lowered while someone
// speaks, and comes back up — nothing else changes (the queue, schedules and timers go on) ----
var annCfg = { on: false, level: 20 }, annOn = false, annMul = 1, annTimer = null;
function setAnnounce(on, quiet) {
  on = !!on && annCfg.on;
  if (on === annOn && !quiet) return;
  annOn = on;
  const b = $('#annBtn'); if (b) { b.classList.toggle('on', annOn); b.setAttribute('aria-pressed', String(annOn)); }
  clearInterval(annTimer);
  const from = annMul, to = annOn ? Math.pow(Math.max(5, Math.min(80, +annCfg.level || 20)) / 100, 2) : 1;
  const t0 = performance.now(), ms = annOn ? 500 : 1500;              // (down quickly, back up gently)
  annTimer = setInterval(() => {
    const k = Math.min(1, (performance.now() - t0) / ms);
    annMul = from + (to - from) * k; applyVolume();
    if (k >= 1) clearInterval(annTimer);
  }, 40);
  if (!quiet) { toast(annOn ? `Announcement: the music is lowered to ${annCfg.level}% — press the button (or A) again to bring it back` : 'Announcement over: the music is back'); plog(annOn ? '📢 Announcement: the music was lowered' : '📢 Announcement over: the music came back'); }
}
function applyVolume() {
  const level = S.muted ? 0 : Math.pow(S.volume / 100, 2) * tGain * fadeMul * (annMul || 1);   // perceptual curve
  if (aVol) {
    // the volume is turned down after the leveller, so the leveller always hears the song at its own level
    audio.volume = 1;
    aVol.gain.setTargetAtTime(level, actx.currentTime, 0.015);
  } else audio.volume = level;
  vol.value = S.volume;
  vol.style.setProperty('--p', (S.muted ? 0 : S.volume) + '%');
  setIcon($('#muteBtn'), S.muted || S.volume === 0 ? 'mute' : S.volume < 50 ? 'volLow' : 'vol');
}
vol.addEventListener('input', () => { S.volume = +vol.value; S.muted = false; applyVolume(); save(); });
vol.addEventListener('wheel', (e) => { e.preventDefault(); changeVolume(e.deltaY < 0 ? 5 : -5); }, { passive: false });
$('#muteBtn').onclick = () => { S.muted = !S.muted; applyVolume(); save(); };
function changeVolume(d) { S.volume = clamp(S.volume + d, 0, 100); S.muted = false; applyVolume(); save(); }

// ================= SOUND OUTPUT (sound card) =================
// The sound cards picked in Settings (one for playing, one for pre-listen) stay picked until the user picks
// another one — also after a restart. Each is saved with its name as well, so it is found again even when
// Windows / macOS gives it a new id (other USB port, driver update). While the playing card is not connected
// (switched off, or not ready yet right after the computer starts), the sound goes to the system default
// for the time being and moves back by itself as soon as the card is there again.
// Pre-listen is different: it never moves to another card by itself (that could be the speakers everybody
// hears). While its card is missing it doesn't play, and the user is asked to choose another card.
let devList = [];                              // connected outputs: { id, label (shown), name (the device's own name) }
const sinkNow = { out: null, cue: null };      // device each player is really sending its sound to
const devMissing = { out: false, cue: false };
const devKeys = { out: ['outputDeviceId', 'outputDeviceName'], cue: ['cueDeviceId', 'cueDeviceName'] };
function findDevice(id, name) {                // id of the connected device for a saved choice (null = not connected)
  if (!id || id === 'default') return 'default';
  if (devList.some(d => d.id === id)) return id;
  const byName = name && devList.find(d => d.name === name);
  return byName ? byName.id : null;
}
async function routeSink(which, id) {          // send the sound there (does not change the saved choice)
  const sid = id === 'default' ? '' : id;
  if (which === 'out') {
    if (actx) await actx.setSinkId(sid);       // sound goes through the leveller
    else if (typeof audio.setSinkId === 'function') await audio.setSinkId(sid);
  } else if (typeof cue.setSinkId === 'function') await cue.setSinkId(sid);
  sinkNow[which] = id;
}
// "Test" in Settings › Sound output: a short beep on the card the player (or pre-listen) really uses
let beepUrl = null;
function beepWav() {
  if (beepUrl) return beepUrl;
  const sr = 44100, n = Math.round(sr * 0.35), buf = new ArrayBuffer(44 + n * 2), v = new DataView(buf);
  const str = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
  str(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); str(8, 'WAVE'); str(12, 'fmt '); v.setUint32(16, 16, true);
  v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, sr, true); v.setUint32(28, sr * 2, true);
  v.setUint16(32, 2, true); v.setUint16(34, 16, true); str(36, 'data'); v.setUint32(40, n * 2, true);
  const edge = sr * 0.02;                          // 20 ms soft start and end: no click
  for (let i = 0; i < n; i++) v.setInt16(44 + i * 2, Math.round(Math.sin(2 * Math.PI * 880 * i / sr) * Math.min(1, i / edge, (n - i) / edge) * 0.3 * 32767), true);
  return (beepUrl = URL.createObjectURL(new Blob([buf], { type: 'audio/wav' })));
}
async function testBeep(which) {
  const [kId, kName] = devKeys[which];
  const id = sinkNow[which] || findDevice(S[kId], S[kName]);
  if (which === 'cue' && (devMissing.cue || id === null)) return toast('The pre-listen sound card is not connected — choose another one');
  const el = new Audio(beepWav());
  try {
    if (id && id !== 'default' && typeof el.setSinkId === 'function') await el.setSinkId(id);
    await el.play();
    toast(which === 'out' ? 'Playing a short beep on the player’s sound card' : 'Playing a short beep on the pre-listen sound card');
  } catch (e) { toast('Couldn’t play the beep: ' + (e?.message || e)); }
}
$('#testOutBtn').onclick = () => testBeep('out');
$('#testCueBtn').onclick = () => testBeep('cue');
async function followSavedDevice(which) {
  const [kId, kName] = devKeys[which];
  const found = findDevice(S[kId], S[kName]);
  if (found && found !== 'default') {
    const d = devList.find(x => x.id === found);
    if (found !== S[kId] || (d.name && d.name !== S[kName])) { S[kId] = found; if (d.name) S[kName] = d.name; save(); }   // same card, new id
  }
  const label = S[kName] || 'the saved sound card';
  if (which === 'cue') {
    if (!S.cueOn) { devMissing.cue = false; return; }   // pre-listen turned off: its card is not looked for
    if (!found) {                               // pre-listen card gone: stop, don't move to another card
      if (!devMissing.cue) {
        devMissing.cue = true;
        const wasPlaying = cueStoppedByCard || (!!cueTrack && !cue.paused);
        cueStoppedByCard = false;
        if (!cue.paused) cue.pause();
        if (wasPlaying || !$('#cueRow').hidden) askCueCard(wasPlaying);
        else toast(`Pre-listen sound card “${label}” is not connected — you'll be asked to choose another one`);
      }
      showDeviceChoices();
      return;
    }
    if (devMissing.cue) { devMissing.cue = false; closeCueCardAsk(); toast(`Pre-listen sound card “${label}” is back`); }
  } else {
    if (!found && !devMissing.out) toast(`Sound output “${label}” is not connected — using the system default until it is back`);
    else if (found && devMissing.out) toast(`Sound output is back on “${label}”`);
    devMissing.out = !found;
  }
  const use = found || 'default';
  if (sinkNow[which] !== use) { try { await routeSink(which, use); } catch {} }
}
// ---- pre-listen card not connected: ask which card to use (nothing plays until then)
let cueStoppedByCard = false;                    // pre-listen was playing when its card went away
let cueAskPlay = false;                          // start / continue pre-listen after the user picks a card
function askCueCard(play) {
  cueAskPlay = !!play;
  const label = S.cueDeviceName || 'saved sound card';
  const mainId = sinkNow.out ?? findDevice(S.outputDeviceId, S.outputDeviceName);
  $('#cueCardMsg').textContent = `The sound card chosen for pre-listen, “${label}”, is not connected. ` +
    'Pre-listen doesn’t move to another sound card by itself (it could be the speakers everybody hears). Choose one:';
  const pick = $('#cueCardPick');
  pick.innerHTML = devList.map(o => `<option value="${esc(o.id)}">${esc(o.label)}${o.id === mainId ? ' — main player' : ''}</option>`).join('');
  const best = devList.find(o => o.id !== 'default' && o.id !== 'communications' && o.id !== mainId) || devList[0];
  if (best) pick.value = best.id;
  openModal('#cueCardModal');
  setTimeout(() => pick.focus(), 50);
}
function closeCueCardAsk() { const m = $('#cueCardModal'); if (m && !m.hidden) m.hidden = true; cueAskPlay = false; }
$('#cueCardUse').onclick = async () => {
  const id = $('#cueCardPick').value, play = cueAskPlay;
  closeCueCardAsk();
  await chooseDevice('cue', id);
  if (play && cueTrack && !devMissing.cue) cueStart();
};
// pre-listen playing and its card is unplugged: pause at once, before the sound can move to other speakers
navigator.mediaDevices?.addEventListener?.('devicechange', async () => {
  if (!cueTrack || cue.paused || !sinkNow.cue || sinkNow.cue === 'default') return;
  try {
    const devs = await navigator.mediaDevices.enumerateDevices();
    if (!devs.some(d => d.kind === 'audiooutput' && d.deviceId === sinkNow.cue)) { cueStoppedByCard = true; cue.pause(); }
  } catch {}
});
function fillDeviceSelect(sel, which) {
  if (!sel) return;
  const [kId, kName] = devKeys[which];
  const at = findDevice(S[kId], S[kName]);
  let html = devList.map(o => `<option value="${esc(o.id)}">${esc(o.label)}</option>`).join('');
  if (!at) html += `<option value="${esc(S[kId])}">${esc(S[kName] || 'Saved sound card')} — not connected</option>`;
  sel.innerHTML = html;
  sel.value = at || S[kId];
}
function showDeviceChoices() {
  fillDeviceSelect($('#outputSelect'), 'out'); fillDeviceSelect($('#outputSelect2'), 'out'); fillDeviceSelect($('#cueSelect'), 'cue');
  fillDeviceSelect($('#cueSelect2'), 'cue');
  const same = cueSameCard();
  const box = $('#cueOut');
  if (box) { box.classList.toggle('same', same); box.title = same ? 'Pre-listen plays on the same sound card as the main player — pick your headphones here' : 'Sound card the pre-listen plays on'; }
}
// do the pre-listen and the main player end up on the same sound card?
function cueSameCard() {
  const a = sinkNow.cue ?? findDevice(S.cueDeviceId, S.cueDeviceName), b = sinkNow.out ?? findDevice(S.outputDeviceId, S.outputDeviceName);
  return (a || 'default') === (b || 'default');
}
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
    opts.push({ id: d.deviceId, label, name: d.deviceId === 'default' ? '' : (d.label || '') });
  }
  if (!opts.some(o => o.id === 'default')) opts.unshift({ id: 'default', label: 'System default', name: '' });
  devList = opts;
  const sig = opts.map(o => o.id + '=' + o.label).join('|');
  if (sig !== devSig) { devSig = sig; remoteVer.devices++; }   // phones / tablets fetch the card list again only when it changed
  await followSavedDevice('out');
  await followSavedDevice('cue');
  showDeviceChoices();
  // a card plugged in or out while a schedule is being edited: its card list follows; "coming up" names the cards
  if (seItem && !$('#schedModal').hidden && !$('#schedEditView').hidden) fillSchedCards();
  renderSoon();
}
// the user picks a sound card in Settings: this is the only place the saved choice changes
async function chooseDevice(which, id) {
  const [kId, kName] = devKeys[which];
  const d = devList.find(x => x.id === id);
  if (!d) { showDeviceChoices(); return; }     // the "not connected" entry: it stays the choice
  try {
    await routeSink(which, id);
    S[kId] = id; S[kName] = d.name;
    devMissing[which] = false;
    toast((which === 'out' ? 'Sound output: ' : 'Pre-listen output: ') + d.label);
  } catch {
    toast(which === 'out' ? "Couldn't switch to that device" : "Couldn't switch pre-listen to that device");
  }
  showDeviceChoices();
  save();
}
$('#outputSelect').addEventListener('change', (e) => chooseDevice('out', e.target.value));
$('#outputSelect2').addEventListener('change', (e) => chooseDevice('out', e.target.value));
$('#refreshDevBtn').onclick = () => { refreshDevices(); toast('Device list refreshed'); };
navigator.mediaDevices?.addEventListener?.('devicechange', debounce(refreshDevices, 400));

// ================= PLAYLISTS =================
// all of a dialog inside the window (as far as it fits): one the user hasn't moved is centred again; one they moved
// is only brought back in
function fitDialog(d) {
  if (!d || d.closest('.modal[hidden]')) return;
  const r = d.getBoundingClientRect(); if (!r.width) return;
  if (!d.dataset.moved) { placeDialog(d, (innerWidth - r.width) / 2, Math.max(8, (innerHeight - r.height) / 2)); return; }
  const x = Math.max(8, Math.min(r.left, innerWidth - r.width - 8)), y = Math.max(4, Math.min(r.top, innerHeight - r.height - 8));
  if (Math.abs(x - r.left) > 1 || Math.abs(y - r.top) > 1) placeDialog(d, x, y);
}
var dialogFit = new ResizeObserver((list) => requestAnimationFrame(() => { for (const e of list) fitDialog(e.target); }));
function openModal(id) {
  const m = $(id); m.hidden = false;
  const d = m.querySelector('.dialog');
  d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true');
  d.setAttribute('aria-label', ((d.querySelector('.dlg-hdr') || d).textContent || '').replace(/\s+/g, ' ').trim().slice(0, 80));
  if (!d.dataset.fitWatch) { d.dataset.fitWatch = '1'; dialogFit.observe(d); }
  if (!d.dataset.moved) {
    const r = d.getBoundingClientRect();
    placeDialog(d, (innerWidth - r.width) / 2, Math.max(8, (innerHeight - r.height) / 2));
  } else placeDialog(d, parseFloat(d.style.left), parseFloat(d.style.top));
}
// dialogs can be dragged anywhere by their title bar (kept inside the window)
function placeDialog(d, x, y) {
  const r = d.getBoundingClientRect();
  d.style.transform = 'none';
  d.style.left = clamp(x, 8 - r.width + 120, innerWidth - 120) + 'px';
  d.style.top = clamp(y, 4, innerHeight - 44) + 'px';
}
document.querySelectorAll('.dialog').forEach((d) => {
  const hdr = d.querySelector('.dlg-hdr');
  hdr.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || e.target.closest('button, select, input')) return;
    e.preventDefault();
    const r = d.getBoundingClientRect(), dx = e.clientX - r.left, dy = e.clientY - r.top;
    hdr.setPointerCapture(e.pointerId);
    const move = (ev) => placeDialog(d, ev.clientX - dx, ev.clientY - dy);
    hdr.addEventListener('pointermove', move);
    hdr.addEventListener('pointerup', () => { hdr.removeEventListener('pointermove', move); d.dataset.moved = '1'; }, { once: true });
  });
  hdr.addEventListener('dblclick', (e) => { if (e.target.closest('button')) return; delete d.dataset.moved; const m = d.closest('.modal'); if (!m.hidden) openModal('#' + m.id); });
});
window.addEventListener('resize', () => document.querySelectorAll('.modal:not([hidden]) .dialog').forEach(fitDialog));   // (kept inside the window)
function closeModals() { document.querySelectorAll('.modal').forEach(m => m.hidden = true); }
document.querySelectorAll('.modal').forEach(m => {
  m.addEventListener('click', (e) => { if (e.target === m || e.target.closest('[data-close]')) closeModals(); });
});
async function renderPlaylistFolder() {
  let f = null;
  try { f = await api.playlists.folder(); } catch {}
  const custom = !!f?.folder;
  $('#plFolderName').textContent = custom ? folderName(f.folder) : 'Inside the app';
  $('#plFolderPath').textContent = custom ? f.folder + '  ·  saved as .m3u8 files' : 'Choose a folder to keep playlists as .m3u8 files you can copy or open in other players';
  $('#plFolderReset').hidden = !custom;
}
// saved playlists changed on this PC: phones / tablets showing Playlists fetch the list again
function playlistsChanged() { remoteVer.playlists++; pushRemoteState(true); }
// a playlist action that failed (a damaged or deleted file, a folder that can't be reached) says so
const plFailed = (what) => (e) => toast(`${what}: ${String((e && e.message) || e).replace(/^Error invoking remote method '[^']+': (Error: )?/, '')}`);
async function renderPlaylists() {
  renderPlaylistFolder();
  let list = [];
  try { list = await api.playlists.list(); } catch (e) { plFailed('Could not read the playlists')(e); }
  $('#plList').innerHTML = list.length ? list.map(p => `
    <div class="row" data-name="${esc(p.name)}">
      <div class="t"><div>${esc(p.name)}</div><div class="sub">${p.count} song${p.count === 1 ? '' : 's'}</div></div>
      <button data-act="load" title="Replace the queue with this playlist">Load</button>
      <button data-act="append" title="Add to the end of the queue">Append</button>
      <button data-act="export" class="icon-btn small" title="Save a copy as a file in another folder">${icon('save')}</button>
      <button data-act="delete" class="icon-btn small" title="Delete playlist">${icon('trash')}</button>
    </div>`).join('') : `<div class="empty">No saved playlists yet.</div>`;
}
$('#savePlBtn').onclick = () => { openModal('#playlistModal'); renderPlaylists(); setTimeout(() => $('#plName').focus(), 50); };
$('#loadPlBtn').onclick = () => { openModal('#playlistModal'); renderPlaylists(); };
async function savePlaylist() {
  const name = $('#plName').value.trim();
  if (!name) return toast('Type a name for the playlist');
  if (!S.queue.length) return toast('The queue is empty');
  try { await api.playlists.save(name, plItems(S.queue.filter(t => !t.sched && !t.ff && !t.fill))); }   // (scheduled songs only visit the queue)
  catch (e) { return plFailed(`Could not save “${name}”`)(e); }
  playlistsChanged();
  $('#plName').value = ''; renderPlaylists(); toast(`Saved playlist “${name}”`);
}
$('#plSaveBtn').onclick = savePlaylist;
$('#plName').addEventListener('keydown', (e) => { if (e.key === 'Enter') savePlaylist(); });
function loadTracks(tracks, replace, missing, label) {
  // YouTube live channels in the playlist: what they stream live now (not live now: counted as missing)
  if (tracks.some(isChannel)) { resolveChannels(tracks).then(({ list, missed }) => loadTracks(list, replace, (missing || 0) + missed, label)); return; }
  tracks = tracks.map(ytFill);
  if (replace) { stop(true); S.queue = []; S.current = -1; S.selected = -1; showNowPlaying(); }
  // Load: the playlist exactly as saved. Append: songs already in the queue aren't added twice.
  const { fresh, already } = replace ? { fresh: tracks, already: [] } : splitNew(tracks);
  S.queue.push(...fresh.map(t => ({ ...t })));
  renderQueue(); probeDurations(); save(); ytFetchMissing();
  toast(`${replace ? 'Loaded' : 'Appended'} “${label}” — ${fresh.length} song${fresh.length === 1 ? '' : 's'}${missing ? ` (${missing} missing)` : ''}` +
    (already.length ? ` · ${already.length} already in the queue` : ''));
}
$('#plList').addEventListener('click', async (e) => {
  const row = e.target.closest('[data-name]'); const act = e.target.closest('[data-act]')?.dataset.act;
  if (!row || !act) return;
  const name = row.dataset.name;
  if (act === 'delete') {
    const sure = await api.confirm({ message: `Delete the playlist “${name}”?`, ok: 'Delete',
      detail: `It goes to the ${isMac ? 'Trash' : 'Recycle Bin'} (playlists kept inside the app are removed for good). The songs themselves are not touched.` });
    if (!sure) return;
    try { await api.playlists.remove(name); } catch (e) { return plFailed(`Could not delete “${name}”`)(e); }
    playlistsChanged(); renderPlaylists(); toast(`Deleted “${name}”`); return;
  }
  let r;
  try { r = await api.playlists.load(name); } catch (e) { return plFailed(`Could not open “${name}”`)(e); }
  if (!r || !Array.isArray(r.tracks)) return toast(`Could not open “${name}”`);
  if (act === 'export') {
    if (!r.tracks.length) return toast('That playlist has no songs that can be found');
    try {
      const file = await api.playlists.exportM3U(plItems(r.tracks.map(ytFill)), name);
      if (file) toast(`Saved “${name}” to ${file}`);
    } catch (e) { plFailed(`Could not save “${name}”`)(e); }
    return;
  }
  loadTracks(r.tracks, act === 'load', r.missing, name);
  closeModals();
});
$('#m3uImportBtn').onclick = async () => {
  let r;
  try { r = await api.playlists.importM3U(); } catch (e) { return plFailed('Could not open that playlist file')(e); }
  if (!r) return;
  loadTracks(r.tracks, false, r.missing, r.name); closeModals();
};
$('#m3uExportBtn').onclick = async () => {
  if (!S.queue.length) return toast('The queue is empty');
  try {
    const file = await api.playlists.exportM3U(plItems(S.queue.filter(t => !t.sched && !t.ff && !t.fill)), $('#plName').value.trim() || 'Queue');
    if (file) toast(`Queue saved to ${file}`);
  } catch (e) { plFailed('Could not save the queue')(e); }
};
$('#plFolderChoose').onclick = async () => {
  let r;
  try { r = await api.playlists.chooseFolder(); } catch (e) { return plFailed('Could not use that folder')(e); }
  if (!r) return;
  playlistsChanged();
  toast(`Playlists will be saved in ${r.folder}` + (r.copied ? ` — copied ${r.copied} existing playlist${r.copied > 1 ? 's' : ''} there` : ''));
  renderPlaylists();
};
$('#plFolderOpen').onclick = () => api.playlists.openFolder();
$('#plFolderReset').onclick = async () => {
  try { await api.playlists.useAppFolder(); } catch (e) { return plFailed('Could not switch back')(e); }
  playlistsChanged(); toast('Playlists are kept inside the app again'); renderPlaylists();
};

// ================= SETTINGS =================
$('#settingsBtn').onclick = () => openSettings();
$('#themeSelect').addEventListener('change', (e) => applyTheme(e.target.value));
$('#themeCards').addEventListener('click', (e) => { const b = e.target.closest('[data-theme]'); if (b) applyTheme(b.dataset.theme); });
$('#fadeLen').addEventListener('change', (e) => { S.fadeLen = +e.target.value; renderFadeLen(); save(); toast(`Fade-out length: ${S.fadeLen} s`); });
// global shortcuts: say which keys another app (e.g. BK Video Player) already holds, instead of failing silently
const keyName = (acc) => acc.split('+').map(k => ({ CommandOrControl: isMac ? '⌘' : 'Ctrl', Alt: isMac ? '⌥' : 'Alt', Shift: isMac ? '⇧' : 'Shift',
  Space: 'Space', Left: '←', Right: '→', Up: '↑', Down: '↓' })[k] || k).join(isMac ? '' : '+');
function reportGlobalKeys(st, always) {
  const note = $('#globalKeysNote');
  const taken = (st && st.on && st.taken) || [];
  if (note) { note.hidden = !taken.length; note.textContent = taken.length ? `Used by another app, so they don't work here: ${taken.map(keyName).join(', ')}` : ''; }
  if (taken.length) toast(`Global shortcut${taken.length > 1 ? 's' : ''} ${taken.map(keyName).join(', ')} ${taken.length > 1 ? 'are' : 'is'} used by another app`);
  else if (always && st && st.on) toast('Global shortcuts: on');
}
$('#globalKeys').addEventListener('change', async (e) => {
  S.globalShortcuts = e.target.checked; save();
  reportGlobalKeys(await api.setGlobalShortcuts(S.globalShortcuts), true);
});
if (isMac) {
  document.querySelectorAll('.mod').forEach(m => m.textContent = '⌘');
  document.querySelectorAll('.alt').forEach(m => m.textContent = '⌥');
  document.querySelectorAll('.shift').forEach(m => m.textContent = '⇧');
  document.querySelectorAll('[title]').forEach(el => { el.title = modKeys(el.title); });
} else document.querySelectorAll('.mac-only').forEach(m => m.remove());

// ================= KEYBOARD =================
document.addEventListener('keydown', (e) => {
  if (e.defaultPrevented) return;
  const editing = e.target.isContentEditable || e.target.matches('input, textarea, select');
  const activating = (e.key === ' ' || e.key === 'Enter') && e.target.closest('button, a[href]');
  const mod = isMac ? e.metaKey : e.ctrlKey;
  if (e.key === 'F1') { e.preventDefault(); showHelp(); return; }   // Help (Settings › Help)
  if (mod && e.key.toLowerCase() === 'b') { e.preventDefault(); setLeftHidden(!S.layout.leftHidden, true); return; }
  if (mod && e.key.toLowerCase() === 'f') {
    e.preventDefault();
    if (S.layout.resultsCollapsed) setSection('results', false);
    const wasHidden = S.layout.leftHidden;
    if (wasHidden) setLeftHidden(false);
    setTimeout(() => { $('#searchInput').focus(); $('#searchInput').select(); }, wasHidden ? 250 : 30);
    return;
  }
  if (mod && e.shiftKey && (e.key === '+' || e.key === '=')) { e.preventDefault(); stepText(1); return; }
  if (mod && e.shiftKey && (e.key === '_' || e.key === '-')) { e.preventDefault(); stepText(-1); return; }
  if (mod && (e.key === '+' || e.key === '=')) { e.preventDefault(); stepZoom(1); return; }
  if (mod && (e.key === '-' || e.key === '_')) { e.preventDefault(); stepZoom(-1); return; }
  if (mod && e.key === '0') { e.preventDefault(); S.uiZoom = 'auto'; applyZoom(true); save(); return; }
  if (e.key === 'Escape') { hideMenu(); closeModals(); if (editing) e.target.blur(); return; }
  if (editing || activating || !$('#playlistModal').hidden || e.target.closest('.dialog')) return;
  if (queueUndo && mod && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 'z') {
    e.preventDefault();
    undoQueueRemoval();
    return;
  }
  if (mod && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 'a') { e.preventDefault(); selectAllIn(activeList); return; }
  if (e.shiftKey && !mod && !e.altKey && e.key.toLowerCase() === 'k') { e.preventDefault(); setClearEnd(!S.clearEnd, true); return; }
  switch (e.key) {
    case ' ': e.preventDefault(); togglePlay(); break;
    case 'ArrowRight': e.preventDefault(); if (mod) next(false); else { const el = nowEl(); el.currentTime = Math.min(el.currentTime + 5, el.duration || 0); } break;
    case 'ArrowLeft': e.preventDefault(); if (mod) prev(); else { const el = nowEl(); el.currentTime = Math.max(el.currentTime - 5, 0); } break;
    case 'ArrowUp': e.preventDefault(); changeVolume(5); break;
    case 'ArrowDown': e.preventDefault(); changeVolume(-5); break;
    case 'm': case 'M': S.muted = !S.muted; applyVolume(); save(); break;
    case 'a': case 'A': if (!mod && !e.shiftKey && !e.altKey && annCfg.on) setAnnounce(!annOn); break;
    case 'l': case 'L': cycleLoop(); break;
    case 'f': case 'F': if (!mod && nowSong()) toggleFav(nowSong()); break;
    case 's': case 'S': if (!mod) { setShuffle(!S.shuffle); toast(S.shuffle ? 'Shuffle: on' : 'Shuffle: off'); } break;
    case 'p': case 'P': if (!mod && !e.altKey && cueKey(e.shiftKey)) e.preventDefault(); break;   // pre-listen play-pause / stop
    case 'n': case 'N': if (!mod && !e.altKey && !e.shiftKey && S.cueOn) { e.preventDefault(); prelistenNext(); } break;
    case 'Backspace':   // the Mac ⌫ key (fn + ⌫ sends 'Delete')
      if (!isMac) break;
      // falls through
    case 'Delete':
      if (activeList !== 'queue') break;
      if (qSel.size > 1) removeEntries(qSelected());
      else if (S.selected >= 0) removeFromQueue(S.selected);
      break;
    case 'Enter':
      if (activeList === 'results') {
        if (rSel.size) resultsSelAction('add');
      } else if (S.selected >= 0) playFromQueue(S.selected);
      break;
  }
});
// global shortcuts, Stream Deck and the phone / tablet remote
function runCommand(cmd, arg) {
  ({
    toggle: togglePlay, playpause: togglePlay,
    play: () => { if (audio.paused && !gfPlaying() && !(gfBusy() && !gf.held)) togglePlay(); }, pause: () => { if (gfPlaying() || (gfBusy() && !gf.held)) gfToggle(); else if (!audio.paused) audio.pause(); },
    next: () => next(false), prev, stop: () => stop(), fade: () => (gfOn() ? $('#fadeBtn').click() : fadeOut(fadeNow())),
    volUp: () => changeVolume(5), volDown: () => changeVolume(-5), volup: () => changeVolume(5), voldown: () => changeVolume(-5),
    mute: () => { S.muted = !S.muted; applyVolume(); save(); },
    shuffle: () => setShuffle(!S.shuffle), loop: cycleLoop, stopeach: () => setStopEach(!S.stopEach, true),
    volume: () => { if (isFinite(arg)) { S.volume = clamp(Math.round(arg), 0, 100); S.muted = false; applyVolume(); save(); } },
    seek: () => { const el = nowEl(); if (isFinite(arg) && el.duration) el.currentTime = clamp(arg, 0, el.duration - 0.5); },
    jump: () => { const el = nowEl(); if (isFinite(arg) && el.duration && !(el === audio && isLive(S.queue[S.current]))) el.currentTime = clamp(el.currentTime + +arg, 0, el.duration - 0.5); },
  })[cmd]?.();
  pushRemoteState(true);
}
api.onCommand((cmd, arg) => runCommand(cmd, arg));
// hardware media keys / OS media controls
if ('mediaSession' in navigator) {
  const ms = navigator.mediaSession;
  ms.setActionHandler('play', () => togglePlay());
  ms.setActionHandler('pause', () => { if (gfPlaying() || (gfBusy() && !gf.held)) gfToggle(); else audio.pause(); });
  ms.setActionHandler('stop', () => stop());
  ms.setActionHandler('previoustrack', prev);
  ms.setActionHandler('nexttrack', () => next(false));
  try { ms.setActionHandler('seekto', (d) => { nowEl().currentTime = d.seekTime; }); } catch {}
}


// ================= FAVOURITES & HISTORY =================
const isFav = (t) => !!t && favSet.has(t.path);
const favMark = (t) => isFav(t) ? `<span class="favmark" title="Favourite">${icon('heartFill')}</span>` : '';
const slim = (t) => ({ path: t.path, url: t.url, name: t.name, ext: t.ext, root: t.root, rootName: t.rootName, rel: t.rel, ...(t.yt ? { yt: t.yt } : {}), ...(t.video !== undefined ? { video: t.video } : {}), ...(t.liveCh ? { liveCh: t.liveCh } : {}) });
function refreshLists() { renderQueue(); renderResults(); renderFolders(); updateFavBtn(); }
function toggleFav(t) {
  if (!t) return;
  if (favSet.has(t.path)) {
    S.favs = S.favs.filter(x => x.path !== t.path); favSet.delete(t.path);
    toast(`Removed “${t.name}” from favourites`);
  } else {
    S.favs.unshift(slim(t)); favSet.add(t.path);
    toast(`Added “${t.name}” to favourites`);
  }
  refreshLists(); save();
}
function updateFavBtn() {
  const t = nowSong(), b = $('#favBtn');
  b.disabled = !t;
  b.classList.toggle('on', isFav(t));
  setIcon(b, isFav(t) ? 'heartFill' : 'heart');
}
$('#favBtn').onclick = () => toggleFav(nowSong());
function recordPlay(t) {
  if (!t) return;
  const now = Date.now();
  S.recent = [{ track: slim(t), ts: now }, ...S.recent.filter(r => r.track.path !== t.path)].slice(0, 100);
  const c = S.counts[t.path] || { n: 0 };
  c.n++; c.last = now; c.track = slim(t);
  S.counts[t.path] = c;
  const keys = Object.keys(S.counts);
  if (keys.length > 1000) keys.sort((a, b) => S.counts[a].last - S.counts[b].last).slice(0, keys.length - 1000).forEach(k => delete S.counts[k]);
  renderFolders();
  if (S.scope?.coll) renderResults();
  save();
}
function collTracks(c) {
  if (c === 'fav') return S.favs;
  if (c === 'recent') return S.recent.map(r => r.track);
  if (c === 'most') return Object.values(S.counts).sort((a, b) => b.n - a.n || b.last - a.last).slice(0, 300).map(x => x.track);
  if (c === 'live') return (S.ytChannels || []).map(channelTrack);
  return [];
}
function timeAgo(ts) {
  const m = Math.round((Date.now() - ts) / 60000);
  if (m < 1) return 'just now'; if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60); if (h < 24) return `${h} h ago`;
  const d = Math.round(h / 24); return `${d} day${d > 1 ? 's' : ''} ago`;
}
function extraInfo(t) {
  if (S.scope?.coll === 'most') { const n = S.counts[t.path]?.n || 0; return ` · ${n} play${n === 1 ? '' : 's'}`; }
  if (S.scope?.coll === 'recent') { const r = S.recent.find(r => r.track.path === t.path); return r ? ' · ' + timeAgo(r.ts) : ''; }
  return '';
}
function clearColl(c) {
  if (c === 'fav') { S.favs = []; favSet.clear(); toast('Favourites cleared'); }
  if (c === 'recent') { S.recent = []; toast('History cleared'); }
  if (c === 'most') { S.counts = {}; toast('Play counts reset'); }
  refreshLists(); save();
}

// ================= SPEED & SLEEP TIMER =================
function setSpeed(v, notify = true) {
  S.speed = clamp(+v || 1, 0.5, 2);
  audio.preservesPitch = true;
  audio.defaultPlaybackRate = audio.playbackRate = S.speed;
  if (gf.el) gf.el.defaultPlaybackRate = gf.el.playbackRate = S.speed;
  $('#speedSel').value = String(S.speed);
  $('#speedSel').closest('.mini').classList.toggle('on', S.speed !== 1);
  if (notify) { toast(`Speed: ${S.speed}×`); save(); }
}
$('#speedSel').addEventListener('change', (e) => setSpeed(e.target.value));
let sleepTick = null, sleepStopping = false;
function setSleep(v) {
  clearInterval(sleepTick); sleepTick = null;
  S.sleep = v === 'end' ? { mode: 'end' } : (+v > 0 ? { mode: 'time', until: Date.now() + v * 60000 } : null);
  audio.loop = wantLoop();
  $('#sleepSel').value = v === 'end' ? 'end' : String(+v || 0);
  $('#sleepSel').closest('.mini').classList.toggle('on', !!S.sleep);
  if (S.sleep?.mode === 'time') sleepTick = setInterval(updateSleepLeft, 1000);
  updateSleepLeft();
  if (S.sleep) toast(S.sleep.mode === 'end' ? 'Sleep timer: stop after this song' : `Sleep timer: ${v} min`);
}
function updateSleepLeft() {
  const el = $('#sleepLeft');
  if (S.sleep?.mode !== 'time') { el.textContent = S.sleep?.mode === 'end' ? 'after song' : ''; return; }
  const left = (S.sleep.until - Date.now()) / 1000;
  if (left <= 0) {
    setSleep('0'); fillStop();
    if (!audio.paused) { sleepStopping = true; fadeOut(Math.max(S.fadeLen, 5)); }
    else if (gapUntil > Date.now()) { gfEnd(Math.max(S.fadeLen, 5), 'the sleep timer'); clearGap(); }       // (in a wait between songs: the next song doesn't start)
    toast('Sleep timer: playback stopped');
    return;
  }
  el.textContent = fmtTime(left);
}
$('#sleepSel').addEventListener('change', (e) => { setSleep(e.target.value); if (!S.sleep) toast('Sleep timer: off'); });

// ================= STOP THE MUSIC AT A TIME OF DAY =================
// (“Stop at…”, above the heart) At a set time whatever plays fades out and stops; the queue does not go on. Off
// unless a time is set — and several can be set (07:00 every day, 10:00 every day, 22:30 once…): the dialog keeps
// their list. stopAts: [{ id, time 'HH:MM' or 'HH:MM:SS', kind 'end' (silent at the time: the fade starts before it) | 'start'
// (the fade starts at the time), fade (seconds), daily, at (ms — “the next time only”) }] — kept in the settings
var stopAts = [];
const stopAtDone = {};          // id → the time (ms) it last stopped the music at
let stopAtSig = '';
const stopAtFade = (c) => Math.max(1, Math.min(300, Math.round(+(c && c.fade)) || 10));
const stopAtDayTime = (hm, plusDays = 0) => todAt(hm, new Date(), plusDays);
// the next time `hm` comes (today, or tomorrow when it has passed)
const stopAtNextOf = (hm, now = Date.now()) => { const t = stopAtDayTime(hm); return t > now + 1000 ? t : stopAtDayTime(hm, 1); };
// when c stops the music next (ms)
function stopAtWhen(c, now = Date.now()) {
  if (!c.daily) return +c.at || 0;
  const t = stopAtDayTime(c.time);
  return t > (stopAtDone[c.id] || 0) && now < t + 1500 ? t : stopAtDayTime(c.time, 1);
}
// the one that comes next: { c, at } (null: none is set)
function stopAtNext(now = Date.now()) {
  let best = null;
  for (const c of stopAts) { const at = stopAtWhen(c, now); if (at && (!best || at < best.at)) best = { c, at }; }
  return best;
}
const stopAtTime = () => { const n = stopAtNext(); return n ? n.at : 0; };
const stopAtClean = (c) => ({
  id: c.id || 'sa' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), time: todOf(c.time), kind: c.kind === 'start' ? 'start' : 'end',
  fade: stopAtFade(c), daily: !!c.daily, ...(c.daily ? {} : { at: +c.at || stopAtNextOf(c.time) }),
});
function stopAtSave() {
  stopAts.sort((a, b) => a.time.localeCompare(b.time) || (a.daily ? 0 : 1) - (b.daily ? 0 : 1));
  api.setConfig({ stopAt: stopAts });
  stopAtSig = ''; stopAtShow();
}
const stopAtDayWord = (at) => (at && new Date(at).getDate() !== new Date().getDate() ? ' tomorrow' : '');
// a time is added — or, with its id, changed (the same time and “every day / once” a second time: that one is changed)
function stopAtPut(c, quiet = false) {
  c = stopAtClean(c);
  stopAts = stopAts.filter(x => x.id === c.id || !(x.time === c.time && !!x.daily === c.daily));
  const k = stopAts.findIndex(x => x.id === c.id);
  if (k >= 0) stopAts[k] = c; else stopAts.push(c);
  delete stopAtDone[c.id];
  stopAtSave();
  if (!quiet) toast(`The music stops at ${hmShow(c.time)}${c.daily ? ' every day' : stopAtDayWord(c.at)}`);
  return c;
}
function stopAtRemove(id, quiet = false) {
  const c = stopAts.find(x => x.id === id); if (!c) return;
  stopAts = stopAts.filter(x => x !== c); stopAtSave();
  if (!quiet) toast(`Stop at ${hmShow(c.time)}: taken out`);
}
function stopAtClear(quiet = false) {
  if (!stopAts.length) return;
  stopAts = []; stopAtSave();
  if (!quiet) toast('Stop at a time: off');
}
const stopAtIn = (ms) => { const m = Math.max(0, Math.round(ms / 60000)); return ms < 90000 ? `${Math.max(1, Math.round(ms / 1000))} s` : m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')} min`; };
const stopAtWords = (c) => `${c.daily ? 'every day' : 'once,' + (stopAtDayWord(stopAtWhen(c)) || ' today')} · ${c.kind === 'start' ? `the fade starts at the time, ${stopAtFade(c)} s` : `silent at the time, ${stopAtFade(c)} s fade`}`;
function stopAtShow() {
  const b = $('#stopAtBtn'); if (!b) return;
  const n = stopAtNext(), on = !!n, left = on ? n.at - Date.now() : 0, soon = on && left < 60000, more = stopAts.length - 1;
  const txt = !on ? 'Stop at…' : `${hmShow(n.c.time)}${soon ? ` · ${Math.max(0, Math.ceil(left / 1000))}s` : more > 0 ? ` +${more}` : ''}`;
  const sig = `${on}|${txt}|${soon}|${on ? Math.round(left / 60000) : ''}|${stopAts.length}`;
  if (sig === stopAtSig) return;
  stopAtSig = sig;
  b.classList.toggle('on', on); b.classList.toggle('soon', soon);
  $('#stopAtTxt').textContent = txt;
  b.title = on ? `The music stops at ${hmShow(n.c.time)} — in ${stopAtIn(left)} (${stopAtWords(n.c)})`
      + `${more > 0 ? `. Also set: ${stopAts.filter(x => x !== n.c).map(x => `${hmShow(x.time)}${x.daily ? ' every day' : ' once'}`).join(', ')}` : ''}. Click to add a time, change one or turn them off`
    : 'Stop the music at a time of day — click to set a time (several can be set)';
}
function stopAtTick() {
  if (!stopAts.length) return;
  const now = Date.now(); let due = null, changed = false;
  for (const c of stopAts.slice()) {
    const at = stopAtWhen(c, now); if (!at) continue;
    if (!c.daily && now > at + 60000) { stopAts = stopAts.filter(x => x !== c); changed = true; continue; }      // (its time passed while the player was closed)
    if (now < (c.kind === 'start' ? at : at - stopAtFade(c) * 1000)) continue;
    stopAtDone[c.id] = at;
    if (!c.daily) { stopAts = stopAts.filter(x => x !== c); changed = true; }      // once: done, it leaves the list
    if (!due) due = { c, at };
  }
  if (changed) stopAtSave(); else stopAtShow();
  if (changed && !$('#stopAtModal').hidden) stopAtDlg();
  if (!due) return;
  const filling = !!fillWait; fillStop();
  const len = due.c.kind === 'start' ? stopAtFade(due.c) : Math.max(0.2, (due.at - now) / 1000), time = hmShow(due.c.time);
  if (!audio.paused && audio.getAttribute('src')) {
    // already fading out towards a schedule's or a set time's start: that fade goes on (stopping it would lose the
    // start and leave the schedule stuck); the music does not come back after a schedule
    if (fading && fadeThen && fadeThen.starts) {
      if (schedRun && !schedRun.begun) schedRun.wasPlaying = false;
      toast(`Stop at ${time}: the music stops — what is due at that moment still plays`);
      return;
    }
    cancelFade(); sleepStopping = true; fadeOut(len);
    toast(`Stop at ${time}: the music fades out and stops`);
  } else if (gapUntil > Date.now()) { gfEnd(len, `stopped at ${time}`); clearGap(); toast(`Stop at ${time}: the next song does not start`); }
  else if (filling) toast(`Stop at ${time}: the default folder does not start`);
}
setInterval(stopAtTick, 500);
// its dialog: the list of the times that are set, and under it a time to add (or the one being changed)
let saItem = null, saEdit = '';       // the form; the id of the time being changed ('': a new one)
function stopAtForm(c) {
  const d = new Date(Date.now() + 3600000), last = stopAts[stopAts.length - 1];
  saItem = c ? { ...c } : { time: `${String(d.getHours()).padStart(2, '0')}:00`, kind: last ? last.kind : 'end', fade: last ? last.fade : 10, daily: last ? !!last.daily : false };
  $('#saTime').value = saItem.time; $('#saFade').value = stopAtFade(saItem);
}
function stopAtOpen() {
  saEdit = ''; stopAtForm(null); stopAtDlg();
  openModal('#stopAtModal');
  setTimeout(() => { try { $('#saTime').focus(); } catch {} }, 60);
}
function stopAtDlg() {
  const it = saItem; if (!it) return;
  if (saEdit && !stopAts.some(x => x.id === saEdit)) saEdit = '';
  const next = stopAtNext();
  $('#saList').hidden = !stopAts.length;
  $('#saList').innerHTML = stopAts.map(c => `<div class="sa-row${c.id === saEdit ? ' cur' : ''}${next && next.c === c ? ' next' : ''}" data-id="${esc(c.id)}" title="Click to change it">
      <b class="sa-t">${esc(hmShow(c.time))}</b><span class="sa-w">${esc(stopAtWords(c))}</span><span class="sub sa-in">in ${esc(stopAtIn(stopAtWhen(c) - Date.now()))}</span>
      <button type="button" class="icon-btn small" data-edit title="Change this time">${icon('edit')}</button><button type="button" class="icon-btn small" data-del title="Take this time out">${icon('x')}</button>
    </div>`).join('');
  const ed = saEdit && stopAts.find(x => x.id === saEdit);
  $('#saFormH').textContent = ed ? `Change ${hmShow(ed.time)}` : stopAts.length ? 'Add another time' : 'Set a time';
  $('#saKind').querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.v === it.kind));
  $('#saRepeat').querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.v === (it.daily ? 'daily' : 'once')));
  const ok = TOD.test(it.time || ''), at = ok ? stopAtNextOf(it.time) : 0, f = stopAtFade(it);
  $('#saIn').textContent = ok ? `in ${stopAtIn(at - Date.now())}${stopAtDayWord(at)}` : '';
  $('#saSave').disabled = !ok; $('#saSave').textContent = ed ? 'Save the change' : stopAts.length ? 'Add this time' : 'Set';
  $('#saNew').hidden = !ed;
  $('#saOff').hidden = !stopAts.length; $('#saOffTxt').textContent = stopAts.length > 1 ? 'Turn all off' : 'Turn it off';
  const t = ok ? hmShow(it.time) : 'the time';
  $('#saNote').textContent = (it.kind === 'start' ? `The music plays until ${t}, then fades out over ${f} s and stops.` : `The music starts to fade out ${f} s before ${t}: at ${t} nothing plays any more.`)
    + ` The queue does not go on after it — press Play to start again.${it.daily ? ' It does this every day until it is taken out.' : ' It does this once, then it leaves the list.'} Songs of the Scheduler still play at their times.`;
}
$('#stopAtBtn').onclick = stopAtOpen;
$('#saTime').addEventListener('input', (e) => { if (saItem) { saItem.time = todOf(e.target.value); stopAtDlg(); } });
$('#saFade').addEventListener('input', (e) => { if (saItem) { saItem.fade = e.target.value; stopAtDlg(); } });
$('#saFade').addEventListener('change', (e) => { if (saItem) { saItem.fade = stopAtFade(saItem); e.target.value = saItem.fade; stopAtDlg(); } });
$('#saKind').addEventListener('click', (e) => { const b = e.target.closest('[data-v]'); if (b && saItem) { saItem.kind = b.dataset.v; stopAtDlg(); } });
$('#saRepeat').addEventListener('click', (e) => { const b = e.target.closest('[data-v]'); if (b && saItem) { saItem.daily = b.dataset.v === 'daily'; stopAtDlg(); } });
$('#saList').addEventListener('click', (e) => {
  const row = e.target.closest('[data-id]'); if (!row) return;
  const id = row.dataset.id, c = stopAts.find(x => x.id === id); if (!c) return;
  if (e.target.closest('[data-del]')) { stopAtRemove(id); if (saEdit === id) { saEdit = ''; stopAtForm(null); } stopAtDlg(); return; }
  if (saEdit === id) { saEdit = ''; stopAtForm(null); } else { saEdit = id; stopAtForm(c); }      // (clicked again: back to adding a time)
  stopAtDlg();
});
$('#saNew').onclick = () => { saEdit = ''; stopAtForm(null); stopAtDlg(); };
$('#saCancel').onclick = () => { saItem = null; saEdit = ''; closeModals(); };
$('#saOff').onclick = () => { saEdit = ''; stopAtClear(); stopAtForm(null); stopAtDlg(); };
// (the dialog stays open: the next time can be added straight away)
$('#saSave').onclick = () => {
  const it = saItem; if (!it || !TOD.test(it.time || '')) return;
  stopAtPut({ ...it, id: saEdit || '', at: 0 });
  saEdit = ''; stopAtForm(null); stopAtDlg();
};

// ================= PRE-LISTEN (second sound card, e.g. headphones) =================
const cue = new Audio(); cue.preload = 'auto';
let cueTrack = null, cueWarned = false;
function applyCueVolume() {
  cue.volume = Math.pow(S.cueVolume / 100, 2);
  $('#cueVol').value = S.cueVolume;
  $('#cueVol').style.setProperty('--p', S.cueVolume + '%');
}
$('#cueSelect').addEventListener('change', (e) => chooseDevice('cue', e.target.value));
$('#cueSelect2').addEventListener('change', (e) => chooseDevice('cue', e.target.value));   // the same choice, right in the pre-listen bar
function cueStart() {
  if (!cueTrack) return;
  if (devMissing.cue) { askCueCard(true); return; }                // its card is not connected: ask, don't play elsewhere
  if (!cue.getAttribute('src')) setSource(cue, cueTrack);          // after Stop a video / YouTube sound was let go
  cue.defaultPlaybackRate = cue.playbackRate = S.cueSpeed;
  cue.play().catch(() => toast(`Can't pre-listen “${cueTrack.name}”`));
}
// Pre-listen on / off (Settings › Sound output). Off: the 🎧 buttons, the menu entries, the pre-listen bar, its
// sound card and keys are hidden (on the phone / tablet too), and its sound card is no longer looked for.
function setCueOn(on, notify) {
  S.cueOn = !!on;
  document.body.classList.toggle('cue-off', !S.cueOn);
  $('#cueOnChk').checked = S.cueOn;
  if (!S.cueOn) { if (cueTrack) stopCue(); closeCueCardAsk(); devMissing.cue = false; }
  if (!notify) return;
  toast(S.cueOn ? 'Pre-listen is on' : 'Pre-listen is off — its buttons are hidden');
  if (S.cueOn) refreshDevices();                   // its sound card is looked for again
  else showDeviceChoices();
  remoteVer.devices++;
  save();
}
$('#cueOnChk').addEventListener('change', (e) => setCueOn(e.target.checked, true));
const cueOffMsg = 'Pre-listen is turned off — turn it on in Settings › Sound output';
function prelisten(t) {
  if (!t) return;
  if (!S.cueOn) { toast(cueOffMsg); return; }
  if (isChannel(t)) { channelNow(t.liveCh).then(r => { if (r) prelisten(r); }); return; }
  cueTrack = t;
  setSource(cue, t);
  cueStart();
  $('#cueName').textContent = t.name;
  $('#cueName').title = t.name;
  $('#cueRow').hidden = false;
  updateCueTime(); syncCueButtons();
  if (cueSameCard() && !cueWarned) {
    cueWarned = true;
    toast('Pre-listen is using the same speakers — pick your headphones under the pre-listen bar');
  }
}
// Stop: back to the start, the bar stays (Play starts it again); × closes the bar
function cueStopToStart() {
  cue.pause();
  if (!unloadConverted(cue)) { try { cue.currentTime = 0; } catch {} }
  updateCueTime(); syncCueButtons();
}
function stopCue() { cue.pause(); cue.removeAttribute('src'); cue.load(); cueTrack = null; $('#cueRow').hidden = true; reportMediaInUse(); }
// jump back / forward a few seconds
function cueJump(sec) {
  if (!cueTrack || !cue.getAttribute('src')) return;
  const d = isFinite(cue.duration) ? cue.duration : Infinity;
  cue.currentTime = clamp(cue.currentTime + sec, 0, Math.max(0, d - 0.5));
  updateCueTime();
}
// the next song to pre-listen: the one after the pre-listened queue song, or else after the playing song
function cueNextTrack() {
  const qi = cueTrack ? S.queue.indexOf(cueTrack) : -1;
  const from = qi >= 0 ? qi : S.current;
  return S.queue[from + 1] || null;
}
function prelistenNext() {
  if (!S.cueOn) { toast(cueOffMsg); return; }
  const t = cueNextTrack();
  if (!t) { toast(S.queue.length ? 'No next song in the queue to pre-listen' : 'The queue is empty'); return; }
  prelisten(t);
}
// the pre-listened song goes to the main player, from the same point
function cueToMain() {
  if (!cueTrack) return;
  const t = cueTrack, at = cue.getAttribute('src') ? cue.currentTime : 0;
  stopCue();
  let i = queueIndexOf(t);                          // already in the queue: play that entry
  if (i < 0) {                                     // otherwise it goes right after the playing song
    i = S.current >= 0 ? S.current + 1 : S.queue.length;
    S.queue.splice(i, 0, { ...t });
    renderQueue(); probeDurations();
  }
  playIndex(i, { startAt: at });
  toast(`Playing “${t.name}” in the main player` + (at >= 1 ? ` from ${fmtTime(at)}` : ''));
}
// keyboard: P = play / pause, Shift + P = stop (back to the start)
function cueKey(shift) {
  if (!cueTrack) return false;
  if (shift) cueStopToStart();
  else if (cue.paused || !cue.getAttribute('src')) cueStart();
  else cue.pause();
  return true;
}
$('#cueClose').onclick = stopCue;
$('#cuePlay').onclick = cueStart;
$('#cuePause').onclick = () => { cue.pause(); };
$('#cueStopBtn').onclick = cueStopToStart;
$('#cueBack').onclick = () => cueJump(-10);
$('#cueFwd').onclick = () => cueJump(10);
$('#cueNext').onclick = prelistenNext;
$('#cueToMain').onclick = cueToMain;
$('#cueAdd').onclick = () => { if (cueTrack) addToQueue([cueTrack]); };
cue.addEventListener('ended', cueStopToStart);                       // finished: ready to play again
cue.addEventListener('play', () => syncCueButtons());
cue.addEventListener('pause', () => syncCueButtons());
function syncCueButtons() {
  const playing = !!cueTrack && !cue.paused;
  $('#cuePlay').classList.toggle('on', playing);
  $('#cuePause').classList.toggle('on', !!cueTrack && cue.paused && cue.currentTime > 0);
}
// pre-listen speed (kept between sessions; the main player has its own)
function setCueSpeed(v) {
  S.cueSpeed = [0.5, 0.75, 0.9, 1, 1.1, 1.25, 1.5, 1.75, 2].includes(+v) ? +v : 1;
  $('#cueSpeed').value = String(S.cueSpeed);
  $('#cueSpeedMini').classList.toggle('on', S.cueSpeed !== 1);
  cue.defaultPlaybackRate = cue.playbackRate = S.cueSpeed;
}
$('#cueSpeed').addEventListener('change', (e) => { setCueSpeed(e.target.value); save(); });
const cueSeek = $('#cueSeek'); let cueSeeking = false;
function updateCueTime() {
  const d = cue.duration, c = cue.getAttribute('src') ? cue.currentTime : 0;
  const len = isFinite(d) && d > 0 ? d : (cueTrack && durations.get(cueTrack.path)) || 0;
  $('#cueTime').textContent = fmtTime(c) + ' / ' + (len ? fmtTime(len) : '–:––');
  if (!cueSeeking) { const p = len ? c / len * 1000 : 0; cueSeek.value = p; cueSeek.style.setProperty('--p', p / 10 + '%'); }
}
cue.addEventListener('timeupdate', updateCueTime);
cue.addEventListener('loadedmetadata', updateCueTime);
cueSeek.addEventListener('input', () => { cueSeeking = true; cueSeek.style.setProperty('--p', cueSeek.value / 10 + '%'); });
cueSeek.addEventListener('change', () => { if (cue.duration) cue.currentTime = cueSeek.value / 1000 * cue.duration; cueSeeking = false; });
$('#cueVol').addEventListener('input', (e) => { S.cueVolume = +e.target.value; applyCueVolume(); save(); });

// ================= RIGHT-CLICK MENUS =================
const ctx = $('#ctxMenu');
let ctxItems = [];
function hideMenu() { ctx.hidden = true; }
function showMenu(e, items) {
  e.preventDefault();
  ctxItems = items.filter(Boolean);
  ctx.innerHTML = ctxItems.map((it, k) => it === '-' ? '<div class="ctx-sep"></div>' :
    `<button data-k="${k}" class="${it.danger ? 'danger' : ''}${it.hl ? ' hl' : ''}${it.reset ? ' reset' : ''}" ${it.disabled ? 'disabled' : ''}>${icon(it.icon || 'dot')}<span>${esc(modKeys(it.label))}</span></button>`).join('');
  ctx.style.left = '0px'; ctx.style.top = '0px';
  ctx.hidden = false;
  const r = ctx.getBoundingClientRect();
  ctx.style.left = Math.max(4, Math.min(e.clientX, innerWidth - r.width - 6)) + 'px';
  ctx.style.top = Math.max(4, Math.min(e.clientY, innerHeight - r.height - 6)) + 'px';
}
ctx.addEventListener('click', (e) => {
  const b = e.target.closest('button[data-k]'); if (!b) return;
  const it = ctxItems[+b.dataset.k]; hideMenu(); it.action();
});
ctx.addEventListener('contextmenu', (e) => e.preventDefault());
document.addEventListener('mousedown', (e) => { if (!ctx.hidden && !ctx.contains(e.target)) hideMenu(); });
document.addEventListener('scroll', hideMenu, true);
window.addEventListener('blur', hideMenu);
window.addEventListener('resize', hideMenu);
const revealLabel = `Show in ${isMac ? 'Finder' : 'Explorer'}`;
const sepFor = (p) => (p.includes('\\') ? '\\' : '/');
const favItem = (t) => ({ label: isFav(t) ? 'Remove from favourites' : 'Add to favourites', icon: isFav(t) ? 'heartFill' : 'heart', action: () => toggleFav(t) });

function moveInQueue(from, to) {
  if (from < 0 || from >= S.queue.length) return;
  const cur = S.queue[S.current], was = S.queue.slice();
  const [t] = S.queue.splice(from, 1);
  to = clamp(to, 0, S.queue.length);
  S.queue.splice(to, 0, t);
  S.current = cur ? S.queue.indexOf(cur) : -1;
  S.selected = to; S.shuffleHistory = [];
  const said = atMoved(was, [t]);
  renderQueue(); save(); gapSync([t]); if (said) said();
}
function playNextTrack(t) { queueNext([t]); }
function playAll(list) {
  if (!list.length) return;
  if (list.some(isChannel)) { resolveChannels(list).then(({ list: l }) => { if (l.length) playAll(l); }); return; }
  stop(true);
  S.queue = list.map(t => ({ ...t })); S.current = -1; S.selected = -1; S.shuffleHistory = []; shuffleDone = new Set();   // (every queue entry is its own item)
  renderQueue(); probeDurations();
  playIndex(S.shuffle ? Math.floor(Math.random() * S.queue.length) : 0);
  toast(`Playing ${list.length} song${list.length > 1 ? 's' : ''}`);
}
function tracksIn(f, key) { return key ? f.tracks.filter(t => { const k = relKey(t); return k === key || k.startsWith(key + '/'); }) : f.tracks; }
function removeFolder(i) {
  const f = S.folders[i]; if (!f) return;
  S.folders.splice(i, 1);
  if (S.scope?.root === f.path) S.scope = null;
  for (const k of [...S.expanded]) if (k.startsWith(f.path + '|')) S.expanded.delete(k);
  toast('Folder removed from library (files are not deleted)');
  syncWatchers(); renderFolders(); renderResults(); save();
}

qList.addEventListener('contextmenu', (e) => {
  const strip = e.target.closest('.qwait[data-gf]'), row = e.target.closest('.q');
  if (strip) { const t = S.queue[+strip.dataset.i] || gapAfter; if (t) gfMenu(e, t, strip.dataset.gf); return; }      // (the row of a silence)
  if (!row) { if (S.queue.length) showMenu(e, [gfAllItem(), { label: 'Settings…', icon: 'gear', action: () => openSettings('Running unattended') }]); return; }
  const i = +row.dataset.i, t = S.queue[i];
  activeList = 'queue';
  if (qSel.size > 1 && qSel.has(t)) {
    const list = qSelected(), n = list.length, yts = list.filter(isYt);
    showMenu(e, [
      { label: `${n} selected`, icon: 'check', disabled: true },
      '-',
      { label: 'Play next', icon: 'playNext', action: () => queueSelAction('next') },
      { label: 'Move to top', icon: 'top', action: () => queueSelAction('top') },
      { label: 'Move to bottom', icon: 'bottom', action: () => queueSelAction('bottom') },
      '-',
      ...atMenu(list),
      ...timingMenu(list),
      '-',
      { label: 'Add to favourites', icon: 'heart', action: () => addFavs(list) },
      playlistItem(list),
      yts.length && { label: `Save the sound of ${yts.length} YouTube song${yts.length === 1 ? '' : 's'}`, icon: 'download', action: () => saveYouTube(yts) },
      { label: 'Select all', icon: 'list', action: () => selectAllIn('queue') },
      { label: 'Clear the selection', icon: 'dot', action: () => queueSelAction('none') },
      '-',
      gfAll().length > 0 && gfAllItem(),
      { label: `Remove ${n} from the queue`, icon: 'x', danger: true, action: () => removeEntries(list) },
    ]);
    return;
  }
  S.selected = i; qSel.clear(); qSel.add(t); markQueueSel();
  // the rows may move while the menu is open (a song ends with "Remove played" on): find the song again
  const at = (fn) => () => { const k = S.queue.indexOf(t); if (k >= 0) fn(k); else toast(`“${t.name}” is no longer in the queue`); };
  if (t.sched) { schedSongMenu(e, t); return; }
  if (isFolderEntry(t)) {
    const o = foOf(t);
    showMenu(e, [
      { label: 'Play this folder now', icon: 'playSmall', action: at((k) => playFromQueue(k)) },
      { label: 'Folder options…', icon: 'gear', action: () => openFolderOptions(t) },
      o.rep === 'round' && { label: 'Start its round again', icon: 'refresh', action: () => folderNewRound(t) },
      '-',
      ...atMenu([t]),
      ...timingMenu([t]),
      '-',
      { label: 'Move to top', icon: 'top', disabled: i === 0, action: at((k) => moveInQueue(k, 0)) },
      { label: 'Move to bottom', icon: 'bottom', disabled: i === S.queue.length - 1, action: at((k) => moveInQueue(k, S.queue.length)) },
      playlistItem([t]),
      { label: `Open in ${isMac ? 'Finder' : 'Explorer'}`, icon: 'folderOpen', action: () => api.openFolder(t.folder) },
      { label: 'Defaults for folders in Settings…', icon: 'gear', action: () => openSettings('Folders in the queue') },
      '-',
      gfAll().length > 0 && gfAllItem(),
      { label: 'Remove from queue', icon: 'x', danger: true, action: at((k) => removeFromQueue(k)) },
    ]);
    return;
  }
  showMenu(e, [
    { label: 'Play', icon: 'playSmall', action: at((k) => playFromQueue(k)) },
    i !== S.current && { label: 'Play next', icon: 'playNext', action: at((k) => { const to = ofPlayingFolder(t) ? S.current + 1 : nextSlot(); moveInQueue(k, k < to ? to - 1 : to); }) },
    { label: 'Move to top', icon: 'top', disabled: i === 0, action: at((k) => moveInQueue(k, 0)) },
    { label: 'Move to bottom', icon: 'bottom', disabled: i === S.queue.length - 1, action: at((k) => moveInQueue(k, S.queue.length)) },
    '-',
    ...atMenu([t]),
    ...timingMenu([t]),
    '-',
    S.cueOn && { label: 'Pre-listen', icon: 'headphones', action: () => prelisten(t) },
    favItem(t),
    playlistItem([t]),
    ...mediaMenu(t),
    !isYt(t) && { label: revealLabel, icon: 'reveal', action: () => api.reveal(t.path) },
    '-',
    gfAll().length > 0 && gfAllItem(),
    { label: 'Remove from queue', icon: 'x', danger: true, action: at((k) => removeFromQueue(k)) },
  ]);
});
$('#resultsList').addEventListener('contextmenu', (e) => {
  const row = e.target.closest('.res'); if (!row) return;
  const t = results[+row.dataset.i];
  const c = S.scope?.coll;
  activeList = 'results';
  // a YouTube live channel: play / add what it streams live now; the list is kept in Settings › YouTube
  if (isChannel(t) && !(rSel.size > 1 && rSel.has(t.path))) {
    if (!rSel.has(t.path)) { rSel.clear(); rSel.add(t.path); rAnchor = +row.dataset.i; markResSel(); }
    showMenu(e, [
      { label: 'Play now', icon: 'playSmall', action: () => playNow(t) },
      { label: 'Play next', icon: 'playNext', action: () => playNextTrack(t) },
      { label: 'Add to queue', icon: 'plus', action: () => addToQueue([t]) },
      '-',
      { label: 'Live channels in Settings…', icon: 'gear', action: () => openSettings('YouTube') },
      { label: 'Remove this live channel', icon: 'x', danger: true, action: () => removeYtChannel(t.liveCh) },
    ]);
    return;
  }
  if (rSel.size > 1 && rSel.has(t.path)) {
    const list = selectedResults(), n = list.length;
    showMenu(e, [
      { label: `${n} selected`, icon: 'check', disabled: true },
      '-',
      { label: `Add ${n} to the queue`, icon: 'plus', action: () => resultsSelAction('add') },
      { label: 'Play next', icon: 'playNext', action: () => resultsSelAction('next') },
      { label: 'Play now', icon: 'playSmall', action: () => resultsSelAction('play') },
      '-',
      { label: 'Add to favourites', icon: 'heart', action: () => addFavs(list) },
      playlistItem(list),
      { label: 'Select all', icon: 'list', action: () => selectAllIn('results') },
      { label: 'Clear the selection', icon: 'dot', action: () => resultsSelAction('none') },
    ]);
    return;
  }
  if (!rSel.has(t.path)) { rSel.clear(); rSel.add(t.path); rAnchor = +row.dataset.i; markResSel(); }
  showMenu(e, [
    { label: 'Play now', icon: 'playSmall', action: () => playNow(t) },
    { label: 'Play next', icon: 'playNext', action: () => playNextTrack(t) },
    { label: 'Add to queue', icon: 'plus', action: () => addToQueue([t]) },
    '-',
    S.cueOn && { label: 'Pre-listen', icon: 'headphones', action: () => prelisten(t) },
    favItem(t),
    playlistItem([t]),
    ...mediaMenu(t),
    !isYt(t) && { label: revealLabel, icon: 'reveal', action: () => api.reveal(t.path) },
    c === 'recent' && '-',
    c === 'recent' && { label: 'Remove from history', icon: 'x', danger: true, action: () => { S.recent = S.recent.filter(r => r.track.path !== t.path); refreshLists(); save(); } },
    c === 'most' && '-',
    c === 'most' && { label: 'Reset play count', icon: 'x', danger: true, action: () => { delete S.counts[t.path]; refreshLists(); save(); } },
  ]);
});
$('#folderList').addEventListener('contextmenu', (e) => {
  const cr = e.target.closest('.coll');
  if (cr) {
    const c = cr.dataset.coll, list = collTracks(c);
    showMenu(e, [
      { label: 'Play all (replace queue)', icon: 'playSmall', disabled: !list.length, action: () => playAll(list) },
      { label: 'Add all to queue', icon: 'plus', disabled: !list.length, action: () => addToQueue(list) },
      '-',
      c === 'live' ? { label: 'Add / remove live channels…', icon: 'gear', action: () => openSettings('YouTube') }
        : { label: { fav: 'Clear favourites', recent: 'Clear history', most: 'Reset play counts' }[c], icon: 'trash', danger: true, disabled: !list.length, action: () => clearColl(c) },
      { label: 'Hide from this list', icon: 'x', action: () => hidePart(c) },
    ]);
    return;
  }
  const row = e.target.closest('.folder, .subf'); if (!row) return;
  const i = +row.dataset.i, f = S.folders[i], key = row.dataset.key || '';
  const list = tracksIn(f, key);
  const sep = sepFor(f.path);
  const full = key ? f.path.replace(/[\\/]+$/, '') + sep + key.split('/').join(sep) : f.path;
  showMenu(e, [
    { label: 'Play all (replace queue)', icon: 'playSmall', disabled: !list.length, action: () => playAll(list) },
    { label: `Add all ${list.length} to queue`, icon: 'plus', disabled: !list.length, action: () => addToQueue(list) },
    { label: 'Add to queue as a folder (plays some songs in turn)', icon: 'folder', action: () => addFolderEntry(full) },
    { label: 'Browse this folder', icon: 'search', action: () => { S.scope = { root: f.path, key }; f.enabled = true; renderFolders(); renderResults(); } },
    { label: `Open in ${isMac ? 'Finder' : 'Explorer'}`, icon: 'folderOpen', action: () => api.openFolder(full) },
    !key && '-',
    !key && { label: 'Rescan', icon: 'refresh', action: () => scan(f) },
    !key && { label: 'Remove from library', icon: 'x', danger: true, action: () => removeFolder(i) },
  ]);
});

// ================= AUTO-DETECT NEW FILES =================
function syncWatchers() { api.watchFolders?.(S.folders.map(f => f.path)); }
function libraryChanged(f) {
  const before = new Set(f.tracks.map(t => t.path));
  scan(f).then(() => {
    const d = f.tracks.filter(t => !before.has(t.path)).length;   // songs that weren't there before
    if (d > 0) toast(`${d} new song${d > 1 ? 's' : ''} found in ${folderName(f.path)}`);
  });
}
api.onLibraryChanged?.((root) => {
  const f = S.folders.find(x => x.path === root);
  if (!f) return;
  if (f.scanning) { f.changed = true; return; }      // (being read now: it is read once more after)
  libraryChanged(f);
});

// ================= MORE SETTINGS =================
$('#resumeOnStart').addEventListener('change', (e) => {
  S.resumeOnStart = e.target.checked; save();
  toast(S.resumeOnStart ? 'When BK Audio Player opens, it carries on playing' : 'When BK Audio Player opens, it waits for Play');
});
$('#resumeLong').addEventListener('change', (e) => {
  S.resumeLong = e.target.checked; if (!S.resumeLong) S.resume = {}; save();
  toast(S.resumeLong ? 'Long tracks remember where you stopped' : 'Long tracks start from the beginning');
});
(async () => { try { $('#startLogin').checked = !!(await api.getOpenAtLogin()); } catch {} })();
$('#startLogin').addEventListener('change', (e) => { api.setOpenAtLogin(e.target.checked); toast(e.target.checked ? 'BK Audio Player will start when you sign in' : 'BK Audio Player won’t start automatically'); });
if (!isMac) $('#startLoginLabel').textContent = 'Start BK Audio Player when Windows starts';


// ================= DISPLAY: interface size & what to show =================
const ZOOMS = [0.75, 0.8, 0.85, 0.9, 1, 1.1, 1.25, 1.5];
let autoZoomValue = 1;
async function computeAutoZoom() {
  try {
    const d = await api.displayInfo();
    // small / low-resolution screens get a slightly smaller interface so everything fits
    autoZoomValue = (d.height < 700 || d.width < 1150) ? 0.85 : (d.height < 850 || d.width < 1400) ? 0.9 : 1;
  } catch { autoZoomValue = 1; }
}
const currentZoom = () => (S.uiZoom === 'auto' ? autoZoomValue : +S.uiZoom || 1);
function applyZoom(notify) {
  api.setZoom?.(currentZoom());
  $('#uiZoom').value = String(S.uiZoom);
  if (notify) toast(`Interface size: ${Math.round(currentZoom() * 100)}%${S.uiZoom === 'auto' ? ' (auto)' : ''}`);
  setTimeout(applyLayout, 50);
}
function stepZoom(dir) {
  const z = currentZoom();
  const next = dir > 0 ? ZOOMS.find(v => v > z + 0.001) : [...ZOOMS].reverse().find(v => v < z - 0.001);
  if (next) { S.uiZoom = String(next); applyZoom(true); save(); }
}
$('#uiZoom').addEventListener('change', (e) => { S.uiZoom = e.target.value; applyZoom(true); save(); });

// every part of the window that can be hidden
const SHOW_ITEMS = [
  ['Library list', [['fav', 'Favourites'], ['recent', 'Recently played'], ['most', 'Most played'], ['live', 'YouTube live channels'], ['addAll', '“Add all” button'], ['rescan', 'Rescan button']]],
  ['Songs', [['mediaFilter', 'All / Songs / Videos filter'], ['sub', 'Folder name under each song'], ['fmt', 'Format tags (MP3, FLAC…)'], ['dur', 'Song lengths in the queue'], ['resDur', 'Song lengths in the Songs list (read as the songs come on screen)'], ['acts', 'Quick buttons on hover'], ['cueBtn', 'Pre-listen buttons']]],
  ['Queue', [['ytBtn', 'YouTube button'], ['queueTools', 'Save / playlists / clear buttons'], ['queueMore', 'Queue tools (⋯) button']]],
  ['Player', [['art', 'Album art'], ['favBtn', 'Favourite (♡) button'], ['lvl', 'Level meters (how loud the music is, left and right)'], ['wave', 'Waveform on the time bar (the shape of the song)'], ['times', 'Time counters'], ['shuffle', 'Shuffle'], ['loopAll', 'Loop all'], ['loopOne', 'Loop one'],
              ['stop', 'Stop'], ['fade', 'Fade out'], ['stopEachBtn', 'Stop after each song'], ['transBtn', '“Between songs” button (only while a silence or a smooth fade is set)'], ['stopAtBtn', '“Stop the music at a time” button'], ['clearEnd', 'Clear at end'], ['removePlayed', 'Remove played'], ['volume', 'Volume'], ['output', 'Sound output'], ['speed', 'Speed'], ['sleep', 'Sleep timer']]],
  ['Panel divider', [['splitArrow', 'Arrow between the library and the queue']]],
  ['Timeline', [['tlBtn', 'A — Timeline window button (beside the Scheduler)'], ['tlQueue', 'B — Start times in the queue, and where a schedule cuts in'], ['tlBar', 'C — Timeline bar of the next hour under the player'], ['tlSide', 'D — Timeline panel on the right (opens and folds with a small arrow)']]],
  ['Top bar', [['recBtn', 'Recorder button'], ['recMarkBtn', 'Marker button beside it (only while it records)'], ['rackBtn', 'REC button (Recorder 1 — and 2 and 3, when they are on)'], ['helpI', 'ⓘ help buttons in the main window'], ['clock', 'Clock (the time now, with seconds)'], ['tbNow', 'Name of the playing file'], ['libBtn', 'Library panel button'], ['miniBtn', 'Mini player button'], ['themePick', 'Theme picker']]],
];
// (these are hidden until they are switched on; everything else is shown until it is hidden)
const SHOW_OFF = new Set(['resDur', 'lvl']);
const isShown = (k) => (SHOW_OFF.has(k) ? S.show[k] === true : S.show[k] !== false);
function buildShowChecks() {
  $('#showChecks').innerHTML = SHOW_ITEMS.map(([group, items]) =>
    `<div class="show-group">${group}</div>` +
    items.map(([k, label]) => `<label${k === 'cueBtn' ? ' class="cue-only"' : ''}><input type="checkbox" data-show="${k}" ${isShown(k) ? 'checked' : ''}> ${esc(label)}</label>`).join('')).join('');
}
function applyShow() {
  const app = $('#app');
  for (const [, items] of SHOW_ITEMS) for (const [k] of items) app.classList.toggle('hide-' + k, !isShown(k));
  if (!isShown('speed') && S.speed !== 1) setSpeed(1, false);   // hidden speed control = normal speed
  if (!isShown('sleep') && S.sleep) setSleep('0');               // hidden sleep timer = off
  if (!isShown('stopAtBtn') && stopAts.length) stopAtClear(true);   // (and so is a hidden “Stop at a time”)
  if (S.scope?.coll && !isShown(S.scope.coll)) S.scope = null;
  metersSync();
  if (typeof tlTick === 'function') setTimeout(() => tlTick(true), 0);     // (the timeline's parts shown / hidden)
  applyTlSide();
  requestAnimationFrame(() => typeof fitControls === 'function' && fitControls());
  $('#showChecks').querySelectorAll('input[data-show]').forEach(cb => { cb.checked = isShown(cb.dataset.show); });
}
$('#showChecks').addEventListener('change', (e) => {
  const k = e.target.dataset.show; if (!k) return;
  if (SHOW_OFF.has(k)) { if (e.target.checked) S.show[k] = true; else delete S.show[k]; }
  else if (e.target.checked) delete S.show[k]; else S.show[k] = false;
  applyShow(); renderFolders(); renderResults(); save();
});
$('#showAllBtn').onclick = () => { S.show = {}; for (const k of SHOW_OFF) S.show[k] = true; applyShow(); renderFolders(); renderResults(); save(); toast('Everything is shown again'); };
buildShowChecks();

// ---- views: which parts are shown, by name (each person their own) — Settings › Show / hide, or a right-click on the gear ----
// The view that is chosen follows what is shown now: it is written down whenever the settings are saved.
var views = { cur: 'Standard', list: [] };           // list: { name, show, panels: { left, folders, results, tl } } (the first is “Standard”)
const viewState = () => ({ show: { ...S.show }, panels: { left: !!S.layout.leftHidden, folders: !!S.layout.foldersCollapsed, results: !!S.layout.resultsCollapsed, tl: !!S.layout.tlSide } });
function viewsNow() {
  if (!views) return undefined;
  let v = views.list.find(x => x.name === views.cur);
  if (!v) { v = { name: 'Standard' }; views.list.unshift(v); views.cur = 'Standard'; }
  if (!viewBusy) Object.assign(v, viewState());
  return views;
}
var viewBusy = false, viewNaming = '';
function viewsShow() {
  viewsNow();
  $('#viewSel').innerHTML = views.list.map(v => `<option>${esc(v.name)}</option>`).join('');
  $('#viewSel').selectedIndex = views.list.findIndex(v => v.name === views.cur);
  $('#viewRename').disabled = $('#viewDel').disabled = views.cur === views.list[0].name;
  $('#viewNameRow').hidden = !viewNaming; $('#viewRow').classList.toggle('naming', !!viewNaming);
}
async function viewUse(name) {
  const v = views.list.find(x => x.name === name); if (!v || name === views.cur || viewBusy) { viewsShow(); return; }
  viewsNow(); views.cur = name; viewBusy = true;
  try {
    const p = v.panels || {};
    S.show = { ...(v.show || {}) }; S.layout.foldersCollapsed = !!p.folders; S.layout.resultsCollapsed = !!p.results; S.layout.tlSide = !!p.tl;
    applyShow(); applyTlSide(); await setLeftHidden(!!p.left, false); applyPanels();
  } finally { viewBusy = false; }
  renderFolders(); renderResults(); viewsShow(); saveNow(); toast(`View: ${name}`);
}
function viewName(what) { viewNaming = what; viewsShow(); $('#viewName').value = what === 'rename' ? views.cur : ''; if (what) $('#viewName').focus(); }
function viewNamed() {
  const n = $('#viewName').value.trim().replace(/\s+/g, ' '); if (!n) { $('#viewName').focus(); return; }
  const same = views.list.find(v => v.name.toLowerCase() === n.toLowerCase());
  if (same && !(viewNaming === 'rename' && same.name === views.cur)) { toast(`There is a view “${same.name}” already`); $('#viewName').focus(); return; }
  if (viewNaming === 'rename') { views.list.find(v => v.name === views.cur).name = n; } else { viewsNow(); views.list.push({ name: n, ...viewState() }); }
  views.cur = n; const made = viewNaming !== 'rename'; viewName(''); saveNow(); toast(made ? `View “${n}” — what you show or hide now is kept in it` : `The view is called “${n}”`);
}
$('#viewSel').addEventListener('change', (e) => viewUse(e.target.value));
$('#viewNew').onclick = () => viewName('new');
$('#viewRename').onclick = () => viewName('rename');
$('#viewOk').onclick = viewNamed; $('#viewNo').onclick = () => viewName('');
$('#viewName').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); viewNamed(); } if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); viewName(''); } });
$('#viewDel').onclick = async () => {
  const n = views.cur; if (n === views.list[0].name) return;
  await viewUse(views.list[0].name); views.list = views.list.filter(v => v.name !== n); viewsShow(); saveNow(); toast(`View “${n}” deleted`);
};
$('#settingsBtn').addEventListener('contextmenu', (e) => {
  if (views.list.length < 2) return;                  // (only “Standard”: nothing to choose)
  e.stopPropagation();
  showMenu(e, [{ label: 'View', icon: 'gear', disabled: true }, '-', ...views.list.map(v => ({ label: v.name, icon: v.name === views.cur ? 'check' : 'dot', action: () => { const go = () => viewUse(v.name); if (lockOk(go)) go(); } })), '-', { label: 'Views…', icon: 'gear', action: () => openSettings('Show / hide') }]);
});

// right-click a control → "Hide"
const HIDE_TARGETS = [['.theme-pick', 'themePick'], ['#addAllBtn', 'addAll'], ['#rescanBtn', 'rescan'], ['.queue-pane .q-tools', 'queueTools'],
  ['.art', 'art'], ['#favBtn', 'favBtn'], ['.seek-row .time', 'times'], ['#lvl', 'lvl'], ['#seekWrap.wave', 'wave'], ['#shuffleBtn', 'shuffle'], ['#loopAllBtn', 'loopAll'], ['#loopOneBtn', 'loopOne'],
  ['#stopBtn', 'stop'], ['#fadeBtn', 'fade'], ['#fadeLenBtn', 'fade'], ['#stopEachBtn', 'stopEachBtn'], ['#transBtn', 'transBtn'], ['#clearEndBtn', 'clearEnd'], ['#removePlayedBtn', 'removePlayed'], ['#queueMoreBtn', 'queueMore'], ['#ytBtn', 'ytBtn'], ['#mediaFilter', 'mediaFilter'], ['#miniBtn', 'miniBtn'], ['#rackBtn', 'rackBtn'], ['#libBtn', 'libBtn'], ['#splitArrow', 'splitArrow'], ['#tlTab', 'tlSide'], ['.vol-g', 'volume'], ['.out-dev', 'output'], ['#speedMini', 'speed'], ['#sleepMini', 'sleep']];
const showLabel = (k) => SHOW_ITEMS.flatMap(g => g[1]).find(([kk]) => kk === k)?.[1] || k;
function hidePart(k) {
  S.show[k] = false; applyShow(); renderFolders(); renderResults(); save();
  toast(`“${showLabel(k)}” hidden — bring it back in Settings › Show / hide`);
}
document.addEventListener('contextmenu', (e) => {
  if (e.defaultPrevented) return;            // songs / folders have their own menus
  const hit = HIDE_TARGETS.find(([sel]) => e.target.closest(sel));
  if (!hit) return;
  showMenu(e, [
    { label: `Hide “${showLabel(hit[1])}”`, icon: 'x', action: () => hidePart(hit[1]) },
    { label: 'Show / hide settings…', icon: 'gear', action: () => openSettings('Show / hide') },
  ]);
});


// ---- the separate windows can stick to the player's window: a small pin in each of them. Stuck, a window moves
// when the player's window is moved (the main process does it: config.stickWins); it can still be moved by itself.
var stickWins = {};
const STICK_NAMES = { apSettings: 'Settings', apTimeline: 'The Timeline', apRecorder: 'The Recorder', apYouTube: '“Add from YouTube”', apMini: 'The mini player' };
// (on a Mac, Settings, the Timeline and YouTube belong to the player's window and so move with it: they start stuck)
const isStuck = (name) => typeof stickWins[name] === 'boolean' ? stickWins[name] : isMac && ['apSettings', 'apTimeline', 'apYouTube'].includes(name);
function stickShow(w, name) {
  let b = null; try { b = w && !w.closed && w.document.getElementById('winStick'); } catch {}
  if (!b) return;
  const on = isStuck(name);
  b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on));
  b.title = on ? 'Stuck to the player’s window: it moves when the player’s window is moved — click to unstick' : 'Stick this window to the player’s window: it then moves when the player’s window is moved';
}
// On Windows these windows have a title bar of their own (the main process: ownBar), with the pin right before
// Windows' minimize button; elsewhere the pin sits in the window's top right corner.
const WIN_BAR = api.platform === 'win32';
var winBarColors = null;
function syncWinBar() {
  if (!WIN_BAR) return;
  try {
    // a solid colour (Windows paints its buttons' strip with it): the top bar's own, laid over a light or a dark
    // ground when it is see-through or a gradient (the light themes)
    const nums = (c) => { const m = /rgba?\(([^)]+)\)/.exec(c || ''); return m ? m[1].split(/[,\s/]+/).filter(Boolean).map(Number) : null; };
    const symbolColor = getComputedStyle($('#app')).color, sc = nums(symbolColor) || [230, 230, 230];
    const base = 0.299 * sc[0] + 0.587 * sc[1] + 0.114 * sc[2] < 128 ? [233, 236, 251] : [23, 26, 35];
    const tc = nums(getComputedStyle(document.querySelector('header.toolbar')).backgroundColor) || [0, 0, 0, 0], al = tc.length > 3 ? tc[3] : 1;
    const color = `rgb(${[0, 1, 2].map(i => Math.round(tc[i] * al + base[i] * (1 - al))).join(', ')})`;
    winBarColors = { color, symbolColor };
    api.winBar(winBarColors);
    for (const w of [settingsWin, ytWin, typeof tlWin === 'undefined' ? null : tlWin, typeof recWin === 'undefined' ? null : recWin]) {
      try { const bar = w && !w.closed && w.document.querySelector('.win-bar'); if (bar) { bar.style.background = color; bar.style.color = symbolColor; } } catch {}
    }
  } catch {}
}
function stickAdd(w, name, before) {
  try {
    const d = w.document; if (d.getElementById('winStick')) return stickShow(w, name);
    const b = d.createElement('button');
    b.id = 'winStick'; b.type = 'button'; b.className = before ? 'icon-btn small win-stick-in' : 'win-stick'; b.innerHTML = svg('pin');
    if (before) before.parentNode.insertBefore(b, before);
    else if (WIN_BAR) {
      const bar = d.createElement('div');
      bar.className = 'win-bar';
      bar.innerHTML = `<img src="${new URL('icon.png', location.href).href}" alt=""><span class="win-bar-t"></span>`;
      bar.querySelector('.win-bar-t').textContent = d.title;
      bar.appendChild(b);
      d.getElementById('app').appendChild(bar);
      d.body.classList.add('win-barred');
      syncWinBar();
    }
    else d.getElementById('app').appendChild(b);
    b.onclick = () => {
      stickWins = { ...stickWins, [name]: !isStuck(name) };
      api.setConfig({ stickWins });
      stickShow(w, name);
      toast(stickWins[name] ? `${STICK_NAMES[name]} now moves with the player’s window` : `${STICK_NAMES[name]} no longer moves with the player’s window`);
    };
    stickShow(w, name);
  } catch {}
}

// ================= FIT PLAYER CONTROLS TO THE REAL FREE SPACE =================
const ctrlEl = $('.ctrl'), btnRow = $('.btn-row');
// The first layout that fits wins: text labels off → smaller buttons → tiny buttons (all on one line)
// → two lines with normal buttons → two lines, smaller → (only if still too narrow) no Stop & Fade.
const FIT_STEPS = [[], ['fit-1'], ['fit-1', 'fit-s'], ['fit-1', 'fit-s', 'fit-xs'],
  ['fit-1', 'fit-3'], ['fit-1', 'fit-3', 'fit-s'], ['fit-1', 'fit-3', 'fit-s', 'fit-2']];
function fitControls() {
  const over = () => btnRow.scrollWidth > btnRow.clientWidth + 1 ||
    [...btnRow.children].some(g => g.scrollWidth > g.clientWidth + 1);
  for (const step of FIT_STEPS) {
    ctrlEl.classList.remove('fit-1', 'fit-2', 'fit-3', 'fit-s', 'fit-xs');
    ctrlEl.classList.add(...step);
    if (!over()) break;
  }
}
new ResizeObserver(() => requestAnimationFrame(fitControls)).observe(ctrlEl);

// pre-listen top line: hide the least needed parts until + and × fit (also when the time text grows)
const cueTop = $('.cue-top');
const CUE_STEPS = [[], ['cfit-1'], ['cfit-1', 'cfit-2'], ['cfit-1', 'cfit-2', 'cfit-3']];
function fitCueTop() {
  if ($('#cueRow').hidden) return;
  for (const step of CUE_STEPS) {
    cueTop.classList.remove('cfit-1', 'cfit-2', 'cfit-3');
    cueTop.classList.add(...step);
    if (cueTop.scrollWidth <= cueTop.clientWidth + 1) break;
  }
}
const cueFit = new ResizeObserver(() => requestAnimationFrame(fitCueTop));
cueFit.observe(cueTop); cueFit.observe($('#cueTime'));

// folders on a disconnected drive are re-checked every 30 seconds
// (one folder at a time, and each less often while it stays away — 30 s, 1, 2, 4, then every 5 minutes: asking a
// network drive that is off ties the computer up for Windows' timeout each time)
setInterval(() => {
  const now = Date.now();
  const f = S.folders.find(x => x.missing && !x.scanning && now >= (x.retryAt || 0));
  if (!f) return;
  f.retryN = (f.retryN || 0) + 1;
  f.retryAt = now + Math.min(300000, 30000 * 2 ** Math.min(4, f.retryN - 1)) - 1000;
  scan(f);
}, 30000);

// right-click menu in File Explorer / Finder, "Open with", files dropped on the app icon
api.onShellActions?.(async (a) => {
  await appReady;
  if (a.folders?.length) addFolders(a.folders);
  if (a.queue?.length) addToQueue(a.queue);
  if (a.play?.length) {        // songs already in the queue aren't added again; the first one plays
    queueAndPlay(a.play, S.current >= 0 ? S.current + 1 : S.queue.length);
    toast(a.play.length === 1 ? `Playing “${a.play[0].name}”` : `Playing ${a.play.length} songs`);
  }
  if (a.playlists?.length) {       // right-click → Add to BK Audio Player playlist → (name): already saved by the app
    playlistsChanged();
    toast(a.playlists.map(plAddedMsg).join('  ·  '));
    if (!$('#playlistModal').hidden) renderPlaylists();
  }
  if (a.pick?.length) openPlaylistPicker(a.pick);
});

// what happened when songs were added to a saved playlist
function plAddedMsg(r) {
  if (r.error) return `Could not add to “${r.name}”: ${r.error}`;
  const songs = (n) => `${n} song${n === 1 ? '' : 's'}`;
  if (!r.added) return r.already === 1 ? `That song is already in “${r.name}”` : `All ${r.already} songs are already in “${r.name}”`;
  return (r.created ? `New playlist “${r.name}” with ${songs(r.added)}` : `Added ${songs(r.added)} to “${r.name}”`)
    + (r.already ? ` (${r.already} already in it)` : '');
}

// "Add to playlist" chooser: right-click a song (queue or library) → Add to playlist…, and from Explorer / Finder
// (Add to BK Audio Player Playlist… / New playlist…)
let plPickTracks = [];
const playlistItem = (list) => ({ label: 'Add to playlist…', icon: 'list', action: () => openPlaylistPicker(list) });
async function openPlaylistPicker(tracks) {
  plPickTracks = tracks;
  const names = tracks.map(t => t.name);
  $('#plPickWhat').textContent = `${tracks.length === 1 ? '1 song' : tracks.length + ' songs'}: ${names.slice(0, 3).join(', ')}${names.length > 3 ? ', …' : ''}`;
  $('#plPickName').value = '';
  const list = await api.playlists.list().catch(() => []);
  $('#plPickList').innerHTML = list.length ? list.map(p => `
    <div class="row" data-name="${esc(p.name)}" title="Add to “${esc(p.name)}”">
      <div class="t"><div>${esc(p.name)}</div><div class="sub">${p.count} song${p.count === 1 ? '' : 's'}</div></div>
      <button data-act="add">Add</button>
    </div>`).join('') : `<div class="empty">No saved playlists yet. Type a name above.</div>`;
  openModal('#plPickModal');
  setTimeout(() => $('#plPickName').focus(), 50);
}
async function plPickAdd(name) {
  if (!plPickTracks.length) return;
  const items = plItems(plPickTracks);
  plPickTracks = [];
  closeModals();
  const r = await api.playlists.add(name, items).catch(e => ({ name, error: String(e?.message || e) }));
  if (!r.error) playlistsChanged();
  toast(plAddedMsg(r));
}
$('#plPickList').addEventListener('click', (e) => { const row = e.target.closest('[data-name]'); if (row) plPickAdd(row.dataset.name); });
$('#plPickNew').onclick = () => { const n = $('#plPickName').value.trim(); if (!n) return toast('Type a name for the playlist'); plPickAdd(n); };
$('#plPickName').addEventListener('keydown', (e) => { if (e.key === 'Enter') $('#plPickNew').click(); });


// ================= SETTINGS WINDOW (a real window you can move anywhere) =================
const settingsDialog = document.querySelector('#settingsModal .dialog');
let settingsWatch = null;
function syncSettingsTheme() {
  if (!settingsWin || settingsWin.closed) return;
  const box = settingsWin.document.getElementById('app');
  if (box) {
    box.className = [...$('#app').classList].filter(c => c.startsWith('theme-')).join(' ') + ' settings-window';
    box.style.setProperty('--fs', S.textSize);
    setViewClasses(box, settingsWin.innerWidth, settingsWin.innerHeight);
  }
}
function settingsClosed() {
  clearInterval(settingsWatch); settingsWatch = null;
  setFindClear();
  if (settingsDialog.ownerDocument !== document) $('#settingsModal').appendChild(document.adoptNode(settingsDialog));
  settingsWin = null;
}
// ---- Settings: each section folds open / closed with its arrow — one at a time, easier to read ----
// (the sections are made here from the headings, so the window's markup stays as it was)
(function foldSettings() {
  const body = settingsDialog.querySelector('.dlg-body');
  let inner = null;
  for (const el of [...body.children]) {
    if (el.tagName === 'H4') {
      const name = el.textContent.trim();
      const sec = document.createElement('section');
      sec.className = 'set-sec'; sec.dataset.sec = name;
      sec.innerHTML = `<button type="button" class="set-sec-head" aria-expanded="false" title="Show / hide ${esc(name)}"><span>${esc(name)}</span><i class="chev" aria-hidden="true">${svg('chev')}</i></button><div class="set-sec-body"></div>`;
      body.insertBefore(sec, el); el.remove();
      inner = sec.querySelector('.set-sec-body');
      continue;
    }
    if (inner) inner.appendChild(el);
  }
  body.addEventListener('click', (e) => {
    const h = e.target.closest('.set-sec-head'); if (!h) return;
    const sec = h.parentElement;
    if (setFindOn) { openSetSec(sec.dataset.sec); return; }     // (while finding: the whole section, and the search is over)
    openSetSec(sec.classList.contains('open') ? null : sec.dataset.sec);
  });
})();
// open one section (and close the others); null closes them all
function openSetSec(name) {
  if (name && setFindOn) setFindClear();          // (a section is opened: what was being looked for is put away)
  let opened = null;
  settingsDialog.querySelectorAll('.set-sec').forEach(s => {
    const on = s.dataset.sec === name;
    s.classList.toggle('open', on);
    s.querySelector('.set-sec-head').setAttribute('aria-expanded', String(on));
    if (on) opened = s;
  });
  if (opened) setTimeout(() => opened.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 30);
}
// ---- Settings: “Find a setting…” — type a word: only the settings with it stay, each under its section ----
// Every row of every section is looked through as it is on screen (its words, its choices, its notes), so a new setting
// is found without being listed anywhere. Below: other words people use for a setting — found too, never shown.
const SET_FIND_SEC = {
  'Help': 'manual guide instructions how to use',
  'Theme': 'colour color colours colors dark light look skin appearance',
  'Display': 'size zoom scale font screen name',
  'Show / hide': 'hide show visible buttons panels remove tidy clean view views profile profiles person user',
  'Sound output': 'sound card soundcard speaker speakers audio device headphones output',
  'Playback': 'play playing',
  'Folders in the queue': 'folder entry random shuffle',
  'YouTube': 'yt video download stream live channel',
  'Scheduler': 'schedule schedules timer time alarm automatic',
  'Recording': 'record recorder microphone mic line input',
  'Running unattended': 'sleep awake power standby 24 hours all day default folder fill silence gap music',
  'Remote control (Stream Deck / phone)': 'mobile tablet wifi wi-fi qr link web browser',
  'Updates': 'update version upgrade new release',
  'Backup': 'back up restore export import save settings copy',
  'Operator lock': 'password pin protect lock security',
  'Keyboard shortcuts': 'keys hotkey hotkeys shortcut key',
};
const SET_FIND_WORDS = [
  ['#playerNameIn', 'station title rename'], ['#uiZoom', 'zoom scale bigger smaller dpi'], ['#textSize', 'font letters bigger smaller'],
  ['#outputSelect2', 'speaker speakers audio device main output'], ['#cueOnChk', 'cue preview monitor'], ['#cueSelect', 'cue preview monitor second output'],
  ['#timeMode', 'counter elapsed remaining clock'], ['#fadeLen', 'fade out seconds'], ['#longCutOn', 'limit shorten cut minutes'],
  ['#trimSilenceSet', 'trim gap quiet blank'], ['#resumeLong', 'position continue bookmark resume'], ['#resumeOnStart', 'autoplay auto play resume start power cut restart'],
  ['#startLogin', 'startup start-up autostart boot start with windows login'], ['#shellMenu', 'explorer finder context menu send to'], ['#globalKeys', 'hotkey hotkeys keyboard background'],
  ['#stopEachSet', 'pause manual one by one'], ['#clearEndChk', 'empty'], ['#removePlayedChk', 'delete played'],
  ['#transitionSel', 'crossfade cross-fade gap silence pause mix'], ['#levelingSet', 'normalize normalise volume level loud quiet compressor'],
  ['#miniMinSet', 'small window compact'], ['#annOnSet', 'talk over talkover duck ducking microphone mic speak'],
  ['#ytQualitySet', 'bitrate kbps mp3'], ['#ytNasMode', 'network copy second folder'], ['#ytUpdateBtn', 'yt-dlp downloader'],
  ['#setSchedOn', 'timer automatic'], ['#schedWarnSet', 'clash conflict'], ['#setSchedFolder', 'offline copies nas usb pendrive'],
  ['#recSourceSet', 'microphone mic line input mixer source'], ['#recFormatSet', 'mp3 wav flac type'], ['#recKbpsSet', 'bitrate kbps quality'],
  ['#recFolderSet', 'save location path where'], ['#recPrefixSet', 'filename name prefix'], ['#recMarkListSet', 'marker markers csv audition cue'],
  ['#awakeMode', 'sleep power standby screen saver'], ['#remoteOn', 'phone mobile stream deck web'], ['#remoteLan', 'wifi wi-fi network qr'],
  ['#remoteKey', 'password code'], ['#autoUpdate', 'automatic update upgrade'], ['#updateCheckBtn', 'upgrade new release'],
  ['#backupSaveBtn', 'export'], ['#backupRestoreBtn', 'import'], ['#abOn', 'automatic daily'], ['#lockPin1', 'password protect'], ['#fillOn', 'default folder fallback filler silence empty queue ends'], ['#recSplitSet', 'split parts hourly every hour long'], ['#recSilenceSet', 'silence quiet alarm'], ['#rackUse2', 'multiple several second third multi'],
  ['#nowOn', 'obs vmix now playing title txt stream'], ['#viewSel', 'profile person user layout'], ['#exitMode', 'close quit exit protection code password closing shut'],
];
const setNorm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’‘]/g, "'").replace(/\s+/g, ' ');
for (const [sel, words] of SET_FIND_WORDS) {
  const el = settingsDialog.querySelector(sel);
  const row = el && (el.closest('.set-row, .fo-row, tr, .pl-folder, .show-checks > label') || el);
  if (row) row.dataset.find = ((row.dataset.find || '') + ' ' + words).trim();
}
var setFindOn = false;
// a section's rows, in the groups that are shown together: a setting, the small buttons that belong to it and the notes
// under it; a list of ticks or keys is taken apart, each line by itself under its small heading
function setFindGroups(body) {
  const groups = []; let last = null;
  const justButtons = (el) => el.matches('.set-row') && !el.querySelector('input, select, textarea') && !!el.querySelector('button')
    && ![...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim());
  const walk = (box) => {
    let head = null;
    for (const el of box.children) {
      if (el.matches('.show-checks, table.keys, .keys > tbody, .remote-info, .fo-form')) { walk(el); last = null; continue; }
      if (el.matches('.show-group')) { head = { els: [el], kids: [], isHead: true }; groups.push(head); last = null; continue; }
      const prev = last && last.els[last.els.length - 1];
      if (last && (el.matches('.set-note') || (justButtons(el) && (prev.matches('.pl-folder, .set-note') || prev.querySelector('input, select'))))) { last.els.push(el); continue; }
      last = { els: [el], head }; groups.push(last); if (head) head.kids.push(last);
    }
  };
  walk(body);
  return groups;
}
const setFindText = (g) => setNorm(g.els.map(el => el.matches('.help-box') ? '' : [el.textContent, el.dataset.find || '',
  ...[...el.querySelectorAll('[placeholder], [title], [data-find]')].map(x => `${x.getAttribute('placeholder') || ''} ${x.title || ''} ${x.dataset.find || ''}`)].join(' ')).join(' '));
function setFindMarks(terms, boxes) {
  const d = settingsDialog.ownerDocument, w = d.defaultView;
  if (!w || !w.CSS || !w.CSS.highlights || !w.Highlight) return;
  w.CSS.highlights.delete('set-find');
  if (!terms.length) return;
  const ranges = [];
  for (const box of boxes) {
    const tw = d.createTreeWalker(box, NodeFilter.SHOW_TEXT);
    for (let n = tw.nextNode(); n; n = tw.nextNode()) {
      const txt = n.nodeValue, low = txt.toLowerCase();
      if (low.length !== txt.length || n.parentElement.closest('select, script, style')) continue;
      for (const t of terms) for (let i = low.indexOf(t); i >= 0; i = low.indexOf(t, i + t.length)) { const r = d.createRange(); r.setStart(n, i); r.setEnd(n, i + t.length); ranges.push(r); }
    }
  }
  if (ranges.length) w.CSS.highlights.set('set-find', new w.Highlight(...ranges));
}
function setFindRun() {
  const input = $('#setFindIn'); if (!input) return;
  const terms = setNorm(input.value).split(' ').filter(Boolean);
  const dlg = settingsDialog, secs = [...dlg.querySelectorAll('.set-sec')];
  dlg.querySelectorAll('.sf-hide').forEach(el => el.classList.remove('sf-hide'));
  dlg.querySelectorAll('.sf-hit').forEach(el => el.classList.remove('sf-hit'));
  secs.forEach(s => s.classList.remove('sf-none'));
  setFindOn = terms.length > 0;
  dlg.classList.toggle('sf-on', setFindOn);
  $('#setFind').classList.toggle('on', setFindOn);
  $('#setFindClear').hidden = !input.value;
  $('#setFindInfo').hidden = !setFindOn;
  if (!setFindOn) { setFindMarks([], []); return; }
  let found = 0; const shown = [];
  for (const sec of secs) {
    const secText = setNorm(sec.dataset.sec + ' ' + (SET_FIND_SEC[sec.dataset.sec] || ''));
    const all = terms.every(t => secText.includes(t));                     // the section itself is what was asked for: all of it
    const groups = setFindGroups(sec.querySelector('.set-sec-body'));
    const seen = (g) => g.els.some(el => (el.infoBtn || el).getClientRects().length > 0);   // (not a row this computer or these settings don't show; words behind an ⓘ: its ⓘ)
    const hit = new Map();
    for (const g of groups) {
      const text = setFindText(g);
      hit.set(g, all || (terms.every(t => text.includes(t) || secText.includes(t)) && terms.some(t => text.includes(t))));
    }
    let n = 0;
    for (const g of groups) {
      if (g.isHead) continue;
      const want = hit.get(g) || (g.head && hit.get(g.head));
      g.on = want && seen(g);                // (a row that is not on screen now is not counted — and not held back if it comes)
      if (g.on) { n++; shown.push(...g.els); } else if (!want) g.els.forEach(el => el.classList.add('sf-hide'));
    }
    for (const g of groups) if (g.isHead) { const on = g.kids.some(k => k.on); if (on) shown.push(...g.els); else g.els.forEach(el => el.classList.add('sf-hide')); }
    sec.classList.toggle('sf-none', !n);
    if (n) shown.push(sec.querySelector('.set-sec-head'));
    found += n;
  }
  $('#setFindCount').textContent = found ? `${found} found` : `No setting has “${input.value.trim()}”.`;
  setFindMarks(terms, shown);
  // the word is behind an ⓘ: the ⓘ is marked
  for (const el of shown) if (el.infoBtn && terms.some(t => setNorm(el.textContent).includes(t))) el.infoBtn.classList.add('sf-hit');
  dlg.querySelector('.dlg-body').scrollTop = 0;
}
function setFindClear(focus) {
  const input = $('#setFindIn'); if (!input) return;
  if (input.value || setFindOn) { input.value = ''; setFindRun(); }
  if (focus) input.focus();
}
$('#setFindIn').addEventListener('input', debounce(setFindRun, 100));
$('#setFindIn').addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && e.target.value) { e.preventDefault(); e.stopPropagation(); setFindClear(true); }   // (Esc clears first; again, it closes Settings)
  if (e.key === 'Enter') {      // to the first setting found
    setFindRun();
    const first = [...settingsDialog.querySelectorAll('.sf-on .set-sec:not(.sf-none) .set-sec-body :is(input, select, button, textarea)')].find(el => el.getClientRects().length && !el.disabled);
    if (first) first.focus();
  }
});
$('#setFindClear').onclick = () => setFindClear(true);
$('#setFindHelp').onclick = () => {
  const q = $('#setFindIn').value.trim();
  showHelp();
  const h = $('#helpSearch'); if (h) { h.value = q; renderHelpList(); }
};
function openSettings(section = null) {
  if (!lockOk(() => openSettings(section))) return;
  refreshDevices(); refreshYtSettings(); loadSchedSettings(); loadBackupNote(); loadAutoBackup(); showAwake(); showLock(); recSetFill();
  if (settingsWin && !settingsWin.closed) { if (section) openSetSec(section); settingsWin.focus(); return; }
  openSetSec(section);                 // opens with every section folded (or the one asked for)
  const b = S.settingsBounds || {};
  const w = b.w || 560, h = b.h || Math.min(780, screen.availHeight - 40);
  const x = b.x ?? (window.screenX + Math.max(0, window.outerWidth - w - 30));
  const y = b.y ?? (window.screenY + 40);
  const win = window.open('', 'apSettings', `width=${w},height=${h},left=${x},top=${y}`);
  if (!win) { openModal('#settingsModal'); return; }        // fallback: inside the main window
  settingsWin = win;
  const d = win.document;
  d.open();
  d.write(`<!DOCTYPE html><html><head><meta charset="UTF-8"><title>Settings — BK Audio Player</title>
    <link rel="stylesheet" href="${new URL('styles.css', location.href).href}"></head>
    <body><div id="app" class="settings-window"></div></body></html>`);
  d.close();
  d.getElementById('app').appendChild(d.adoptNode(settingsDialog));
  stickAdd(win, 'apSettings');
  syncSettingsTheme();
  if (!section) setTimeout(() => { if (settingsWin === win && !win.closed) $('#setFindIn')?.focus(); }, 200);   // ready to type what you are looking for
  win.addEventListener('keydown', (e) => {
    if (e.key === 'F1') { e.preventDefault(); showHelp(); return; }
    if ((e.ctrlKey || e.metaKey) && !e.altKey && e.key.toLowerCase() === 'f') { e.preventDefault(); const f = $('#setFindIn'); if (f) { f.focus(); f.select(); } return; }
    if (e.key === 'Escape') { if (closeHelpZoom()) return; win.close(); }   // (an enlarged help picture closes first)
  });
  const remember = () => {   // (while closing, the window may report size 0: keep the last real size then)
    try {
      if (win.outerWidth > 100 && win.outerHeight > 100) {
        const b = { x: win.screenX, y: win.screenY, w: win.outerWidth, h: win.outerHeight };
        if (!sameBounds(b, S.settingsBounds)) { S.settingsBounds = b; save(); }
      }
    } catch {}
  };
  win.addEventListener('resize', debounce(remember, 400));
  win.addEventListener('resize', () => setViewClasses(d.getElementById('app'), win.innerWidth, win.innerHeight));
  win.addEventListener('beforeunload', () => { remember(); settingsClosed(); });
  settingsWatch = setInterval(() => { if (win.closed) settingsClosed(); else remember(); }, 1500);
}
window.addEventListener('beforeunload', () => { if (settingsWin && !settingsWin.closed) settingsWin.close(); if (ytWin && !ytWin.closed) ytWin.close(); });


// ================= HELP (Settings › Help): topics you can search, with pictures =================
// The topics are in renderer/help/help.js (window.HELP_TOPICS: id, group, title, summary, words, body HTML with
// pictures from renderer/help/). Search looks in the title, the extra words (what people call things) and the text.
const HELP = Array.isArray(window.HELP_TOPICS) ? window.HELP_TOPICS : [];
const helpPlain = (html) => String(html).replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&[a-z]+;/g, ' ')
  .replace(/\s+/g, ' ').replace(/\s+([.,;:!?)])/g, '$1').replace(/([(“])\s+/g, '$1').trim();
for (const t of HELP) { t._title = t.title.toLowerCase(); t._sum = String(t.summary || '').toLowerCase(); t._words = String(t.words || '').toLowerCase(); t._plain = helpPlain(t.body); t._text = t._plain.toLowerCase(); }
const helpTerms = (q) => String(q || '').toLowerCase().split(/\s+/).filter(w => w.length > 0);
// how well a word is found in a piece of text: a whole word or the start of one (“schedule” in “scheduler”) counts
// fully, inside another word (“phone” in “headphones”) much less; very short words must start a word to count much
function helpHit(text, w) {
  const i = text.indexOf(w); if (i < 0) return 0;
  const re = new RegExp('(^|[^\\p{L}\\p{N}])' + escRe(w) + '([^\\p{L}\\p{N}]|$)', 'u');
  if (re.test(text)) return 1;
  if (new RegExp('(^|[^\\p{L}\\p{N}])' + escRe(w), 'u').test(text)) return w.length >= 4 ? 1 : 0.7;
  return 0.4;
}
function helpFind(q) {
  const terms = helpTerms(q);
  if (!terms.length) return HELP.map(t => ({ t, score: 0 }));
  const phrase = terms.length > 1 ? terms.join(' ') : '';
  const out = [];
  for (const t of HELP) {
    let score = 0;
    for (const w of terms) {
      const s = Math.max(10 * helpHit(t._title, w), 6 * Math.max(helpHit(t._words, w), helpHit(t._sum, w)), 2 * helpHit(t._text, w));
      if (!s) { score = -1; break; }               // every word must be found somewhere
      score += s;
    }
    if (score < 0) continue;
    if (phrase) score += t._title.includes(phrase) ? 15 : (t._words.includes(phrase) || t._sum.includes(phrase)) ? 10 : t._text.includes(phrase) ? 4 : 0;
    out.push({ t, score });
  }
  return out.sort((a, b) => b.score - a.score);    // (equal scores keep the topics’ own order)
}
// the words searched for, lit in a piece of plain text
function helpMark(text, terms) {
  let h = esc(text);
  for (const w of [...new Set(terms)].sort((a, b) => b.length - a.length)) h = h.replace(new RegExp('(' + escRe(esc(w)) + ')(?![^<]*>)', 'gi'), '<mark>$1</mark>');
  return h;
}
// a line of the topic's text around the first word found (when the title doesn't say it)
function helpSnippet(t, terms) {
  const w = terms.find(x => !t._title.includes(x) && t._text.includes(x)); if (!w) return '';
  const i = t._text.indexOf(w);
  let a = Math.max(0, i - 50), b = Math.min(t._plain.length, i + w.length + 70);
  if (a > 0) { const sp = t._plain.indexOf(' ', a); if (sp >= 0 && sp < i) a = sp + 1; }          // (whole words at both ends)
  if (b < t._plain.length) { const sp = t._plain.lastIndexOf(' ', b); if (sp > i + w.length) b = sp; }
  return (a > 0 ? '…' : '') + t._plain.slice(a, b) + (b < t._plain.length ? '…' : '');
}
function renderHelpList() {
  const box = $('#helpList'); if (!box) return;
  const q = $('#helpSearch').value.trim(), terms = helpTerms(q), found = helpFind(q);
  $('#helpTopic').hidden = true; box.hidden = false; $('#helpIntro').hidden = false;
  if (!found.length) {
    box.innerHTML = `<div class="empty small">No help topic matches “${esc(q)}”.<br>Try other words — for example “sound card”, “schedule”, “YouTube”, “phone” or “playlist”.</div>`;
    return;
  }
  let html = '', group = null;
  for (const { t } of found) {
    if (!terms.length && t.group !== group) { group = t.group; html += `<div class="help-group">${esc(group)}</div>`; }
    const snip = terms.length ? helpSnippet(t, terms) : '';
    html += `<button type="button" class="help-item" data-help="${esc(t.id)}"><b>${helpMark(t.title, terms)}</b><span>${helpMark(t.summary || '', terms)}</span>${snip ? `<em>${helpMark(snip, terms)}</em>` : ''}</button>`;
  }
  if (terms.length) html = `<div class="help-group">${found.length} topic${found.length === 1 ? '' : 's'} found</div>` + html;
  box.innerHTML = html;
}
function openHelpTopic(id) {
  const t = HELP.find(x => x.id === id); if (!t) return;
  const base = new URL('help/', location.href).href;        // (the Settings window has no address of its own)
  const terms = helpTerms($('#helpSearch').value);
  let body = t.body.replace(/src="help\//g, `src="${base}`);
  if (isMac) body = body.replace(/<kbd>Ctrl<\/kbd>/g, '<kbd>⌘</kbd>').replace(/<kbd>Alt<\/kbd>/g, '<kbd>⌥</kbd>');   // (as the Mac keyboard says)
  if (terms.length) body = body.replace(/>([^<]+)</g, (m, txt) => '>' + helpMarkHtml(txt, terms) + '<');
  const rel = (t.see || []).map(i => HELP.find(x => x.id === i)).filter(Boolean);
  $('#helpList').hidden = true; $('#helpIntro').hidden = true;   // (the introduction shows with the list of topics)
  const el = $('#helpTopic'); el.hidden = false;
  el.innerHTML = `<button type="button" class="link-btn help-back" data-help-back>← All help topics</button>
    <h3 class="help-title">${esc(t.title)}</h3><div class="help-body">${body}</div>
    ${rel.length ? `<div class="help-see"><b>See also</b>${rel.map(r => `<a data-topic="${esc(r.id)}">${esc(r.title)}</a>`).join('')}</div>` : ''}`;
  el.querySelectorAll('img').forEach(img => { img.loading = 'lazy'; img.title = 'Click to see it bigger'; });
  setTimeout(() => el.closest('.set-sec')?.scrollIntoView({ block: 'start' }), 20);
}
// (text already escaped in the topic: only light the words)
function helpMarkHtml(text, terms) {
  const ws = [...new Set(terms)].filter(w => w.length > 1).sort((a, b) => b.length - a.length);
  if (!ws.length) return text;
  const re = new RegExp('(' + ws.map(escRe).join('|') + ')', 'gi');
  return text.split(/(&[#\w]+;)/).map(part => (part.startsWith('&') && part.endsWith(';') ? part : part.replace(re, '<mark>$1</mark>'))).join('');
}
// open Settings at Help (F1), ready to type
function showHelp() {
  openSettings('Help');
  setTimeout(() => { const s = $('#helpSearch'); if (s) { s.focus(); s.select(); } }, 250);
}
// a picture clicked: shown big over the Settings window (click or Esc to close)
function closeHelpZoom() { const z = settingsDialog.querySelector('.help-zoom'); if (!z) return false; z.remove(); return true; }
$('#helpSearch').addEventListener('input', debounce(renderHelpList, 120));
$('#helpSearch').addEventListener('keydown', (e) => {
  if (e.key === 'Enter') { const first = $('#helpList').querySelector('[data-help]'); if (first) openHelpTopic(first.dataset.help); }
});
$('#helpBox').addEventListener('click', (e) => {
  const item = e.target.closest('[data-help]'); if (item) { openHelpTopic(item.dataset.help); return; }
  if (e.target.closest('[data-help-back]')) { renderHelpList(); return; }
  const link = e.target.closest('[data-topic]'); if (link) { e.preventDefault(); openHelpTopic(link.dataset.topic); return; }
  const img = e.target.closest('.help-body img');
  if (img) {
    const z = img.ownerDocument.createElement('div');
    z.className = 'help-zoom'; z.title = 'Click to close';
    z.innerHTML = `<img src="${esc(img.src)}" alt="${esc(img.alt)}">`;
    z.addEventListener('click', () => z.remove());
    settingsDialog.appendChild(z);
  }
});
renderHelpList();

// ================= TEXT SIZE (only the text — buttons & layout stay the same) =================
const TEXT_SIZES = [0.9, 1, 1.15, 1.3, 1.5];
function setTextSize(v, notify) {
  S.textSize = TEXT_SIZES.includes(+v) ? +v : 1;
  $('#app').style.setProperty('--fs', S.textSize);
  $('#textSize').value = String(S.textSize);
  syncSettingsTheme(); syncMiniTheme(); syncYtTheme(); if (typeof syncTlTheme === 'function') syncTlTheme();
  requestAnimationFrame(() => { fitControls(); applyLayout(); });
  if (notify) { toast(`Text size: ${$('#textSize').selectedOptions[0]?.textContent || S.textSize}`); save(); }
}
function stepText(dir) {
  const i = TEXT_SIZES.indexOf(S.textSize);
  const j = clamp((i < 0 ? 1 : i) + dir, 0, TEXT_SIZES.length - 1);
  if (TEXT_SIZES[j] !== S.textSize) setTextSize(TEXT_SIZES[j], true);
}
$('#textSize').addEventListener('change', (e) => setTextSize(e.target.value, true));
$('#textSmaller').onclick = () => stepText(-1);
$('#textBigger').onclick = () => stepText(1);

// ================= RIGHT-CLICK MENU IN FILE EXPLORER / FINDER (setting) =================
(async () => {
  const cb = $('#shellMenu'), note = $('#shellMenuNote'), label = $('#shellMenuLabel');
  if (isMac) {
    label.textContent = 'Show BK Audio Player in the Finder right-click menu';
    note.textContent = 'Right-click a folder, or an audio or video file → Quick Actions (or Services): add to the library, the queue or a saved playlist, or play it.';
  }
  let st = null;
  try { st = await api.getShellMenu(); } catch {}
  if (!st || !st.supported) { cb.disabled = true; cb.checked = false; note.textContent = 'Available in the installed app.'; note.classList.remove('info-gone'); return; }
  cb.checked = st.on;
  cb.addEventListener('change', async () => {
    const ok = await api.setShellMenu(cb.checked);
    toast(ok ? (cb.checked ? 'Added to the right-click menu' : 'Removed from the right-click menu') : 'Could not change the right-click menu');
  });
})();


// ================= NEW VERSIONS (updater.js) =================
// Windows installed copy and Mac: downloaded in the background → "Update to X" in the top bar restarts and installs.
// Portable copy (and a Mac copy that can't replace itself): "X available" opens the download page.
let upd = null;
const updWhen = () => isMac ? 'when you quit the app' : 'when you close the app';
function updText(s) {
  switch (s.status) {
    case 'checking': return 'checking…';
    case 'none': return '— the newest version';
    case 'downloading': return `— downloading ${s.version}${s.percent ? ` (${s.percent}%)` : ''}…`;
    case 'ready': return `— ${s.version} is downloaded; it installs ${updWhen()}`;
    case 'available': return `— ${s.version} is available`;
    case 'error': return s.failed === 'install' ? `— the new version could not be installed (${s.error})`
      : s.failed === 'download' ? `— could not download ${s.version || 'the new version'} (${s.error})`
      : `— could not check (${s.error})`;
    default: return '';
  }
}
function showUpdate(s) {
  if (!s) return;
  const prev = upd; upd = s;
  $('#appVersion').textContent = s.current;
  $('#updateStatus').textContent = updText(s);
  const offer = s.status === 'ready' || s.status === 'available';
  $('#updateGoBtn').hidden = !offer;
  $('#updateGoBtn').textContent = s.status === 'ready' ? 'Restart and update' : 'Download';
  const pill = $('#updateBtn');
  pill.hidden = !offer;
  pill.textContent = s.status === 'ready' ? `Update to ${s.version}` : `${s.version} available`;
  pill.title = s.status === 'ready'
    ? `BK Audio Player ${s.version} is downloaded. Click to restart and update now, or it installs ${updWhen()}.`
    : `BK Audio Player ${s.version} is out. Click to open the download page.`;
  if (offer && (!prev || prev.status !== s.status || prev.version !== s.version))
    toast(s.status === 'ready' ? `BK Audio Player ${s.version} is ready: it installs ${updWhen()}` : `BK Audio Player ${s.version} is available`);
}
async function updateGo() {
  if (!upd) return;
  if (upd.status === 'ready') {
    const ok = await api.confirm({ message: `Restart BK Audio Player and update to ${upd.version}?`, ok: 'Restart and update',
      detail: 'Your queue, library, playlists and settings are kept.' });
    if (!ok) return;
  }
  api.update.install();
}
(async () => {
  let s = null;
  try { s = await api.update.get(); } catch {}
  if (!s) return;
  $('#autoUpdate').checked = s.on;
  $('#updateNote').textContent = !s.supported ? 'Available in the installed app.'
    : s.mode === 'install' ? `New versions download in the background and are installed ${updWhen()} (or click “Restart and update”).`
    : isMac && s.reason === 'failed' ? `The last new version could not be put in place (${s.lastFailure}). Until the app is opened again it opens the download page for new versions; then it tries again by itself.`
    : isMac && s.reason === 'move' ? 'To get new versions by itself, drag BK Audio Player into the Applications folder and open it from there. Until then the app tells you when a new version is out and opens its download page.'
    : isMac ? 'This Mac user may not change the app where it is installed, so the app tells you when a new version is out and opens its download page.'
    : 'This portable copy can’t update itself: the app tells you when a new version is out and opens its download page.';
  $('#autoUpdate').disabled = $('#updateCheckBtn').disabled = !s.supported;
  showUpdate(s);
  api.update.onState(showUpdate);
  $('#autoUpdate').addEventListener('change', (e) => api.update.set(e.target.checked));
  $('#updateCheckBtn').onclick = async () => showUpdate(await api.update.check());
  $('#updateGoBtn').onclick = updateGo;
  $('#updateBtn').onclick = updateGo;
})();

// ---- the player's own name (Settings › Display › Player name): several players on one network are told apart ----
// Shown beside "BK Audio Player" in the top bar, in the window title and on the phone remote; none chosen: this
// computer's name.
// (hoisted: the window title is set before this part of the file has run)
var hostName = '';
function cleanName(n) { return String(n || '').replace(/[\x00-\x1f\x7f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 40); }
function playerName() { return (S && S.playerName) || hostName || ''; }
// the window's title is the player's name and nothing else (other programs find this player's window by it)
function windowTitle() { return playerName() || 'BK Audio Player'; }
function showPlayerName() {
  const nm = $('#tbName');
  if (nm) { nm.textContent = playerName(); nm.hidden = !playerName(); }
  document.title = windowTitle();
  layoutTopBar();
  const i = $('#playerNameIn');
  if (i && i.ownerDocument.activeElement !== i) i.value = S.playerName || '';
  if (i) i.placeholder = hostName;
  const note = $('#playerNameNote');
  if (note) note.textContent = `Empty: this computer’s name${hostName ? ` (${hostName})` : ''}. Shown in the top bar, the window title and on the phone remote — to tell the players on one network apart.`;
  $('#playerNameSave')?.classList.remove('primary');
}
function savePlayerName() {
  const n = cleanName($('#playerNameIn').value);
  S.playerName = n; $('#playerNameIn').value = n;
  showPlayerName(); save(); pushRemoteState(true);   // (phones and Companion see it at once)
  toast(n ? `This player is “${n}”` : `This player is called by this computer’s name again (“${hostName}”)`);
}
$('#playerNameSave').onclick = savePlayerName;
$('#playerNameIn').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); savePlayerName(); } });
$('#playerNameIn').addEventListener('input', (e) => $('#playerNameSave').classList.toggle('primary', cleanName(e.target.value) !== (S.playerName || '')));

// top bar: name of the file that is playing (and the player's own name beside it)
function updateTopBar() {
  const t = nowSong();
  const el = $('#tbNow'), brand = $('#tbBrand');
  if (!el) return;
  const nm = $('#tbName');
  if (nm) { nm.textContent = playerName(); nm.hidden = !playerName(); }
  if (!t) { el.textContent = 'BK Audio Player'; el.title = ''; brand.className = 'brand idle'; layoutTopBar(); return; }
  const file = t.yt ? (t.name || 'YouTube video') + ' (YouTube)' : t.path.split(/[\\/]/).pop();
  el.textContent = file;
  el.title = t.path;
  brand.className = 'brand' + (audio.paused && !gfPlaying() ? ' paused' : '');
  layoutTopBar();
}
// the playing song sits in the middle of the top bar (the player's name stays on the left); when the middle has
// too little room between the name and the buttons on the right, it goes beside the name
function layoutTopBar() {
  const bar = document.querySelector('header.toolbar'), now = $('#tbNow');
  if (!bar || !now) return;
  const br = bar.getBoundingClientRect(), cx = br.left + br.width / 2;
  const nm = $('#tbName'), ic = $('#tbIcon');
  const leftEnd = (nm && !nm.hidden && nm.offsetWidth ? nm : ic).getBoundingClientRect().right;
  let rightStart = br.right - 12;
  for (const c of bar.children) {
    if (c.id === 'tbBrand' || !c.offsetWidth) continue;
    rightStart = Math.min(rightStart, c.getBoundingClientRect().left);
  }
  const room = 2 * (Math.min(cx - leftEnd, rightStart - cx) - 14);
  const side = room < 180;
  bar.classList.toggle('now-side', side);
  now.style.maxWidth = side ? '' : room + 'px';
}
if (window.ResizeObserver) new ResizeObserver(() => layoutTopBar()).observe(document.querySelector('header.toolbar'));


// ================= CUE MODE: STOP AFTER EACH SONG =================
function setStopEach(on, notify) {
  S.stopEach = !!on;
  $('#stopEachBtn').classList.toggle('on', S.stopEach);
  $('#stopEachSet').checked = S.stopEach;
  if (initDone) gfSync();                          // (in a silence: no music then, or again)
  if (notify) toast(S.stopEach ? 'Stop after each song: on' : 'Stop after each song: off');
  save();
}
$('#stopEachBtn').onclick = () => setStopEach(!S.stopEach, true);
$('#stopEachSet').addEventListener('change', (e) => setStopEach(e.target.checked, true));

// ================= BETWEEN SONGS: GAP OR SMOOTH FADE =================
var gapTimer = null, gapTick = null, autoStarted = false, gapUntil = 0, gapWall = null;      // (gapWall: the entry with a set time that the queue waits for)
function clearGap() {
  clearTimeout(gapTimer); clearInterval(gapTick); gapTimer = gapTick = null; gapUntil = 0; gapThen = null; atSoon = null;
  if (gapWall) { gapWall = null; renderQueueRows(); }
  $('#gapNote').hidden = true;
  if (gapAfter) { gapAfter = null; renderQueueRows(); }
}
// "wait after this song": a strip right under the song in the queue — its wait, and while it waits the time left
var gapAfter = null, gapLen = 0, gapThen = null;     // (gapThen: what starts when the wait is over — a folder, for one)
// before the wait: while its song plays, how long until the wait starts (counting down); for a later song, its
// clock times (from the Timeline)
function curLeft() {
  const c = S.queue[S.current]; if (!c) return 0;
  const L = tlLen(c);
  return L.live ? 0 : Math.max(0, (L.part && cutFor === c ? cutBase : 0) + L.secs - (audio.currentTime || 0));
}
function waitWhen(t) {
  if (t === S.queue[S.current] && audio.getAttribute('src')) return ` · starts in <b class="qw-in">${fmtTime(curLeft())}</b>${audio.paused ? ' (paused)' : ''}`;
  const w = typeof tlData !== 'undefined' && tlData && tlData.items.find(x => x.kind === 'wait' && x.wfor === t);
  return w ? ` · <b>${tlClock(w.at)}</b> – <b>${tlClock(w.end)}</b>` : '';
}
setInterval(() => { const el = document.querySelector('#queueList .qwait .qw-in'); if (el) el.textContent = fmtTime(curLeft()); }, 500);
function waitStripHtml(t, i) {
  const on = !!(gapUntil && gapAfter === t);
  if (!on && !hasWait(t)) return '';
  const left = on ? Math.max(0, Math.ceil((gapUntil - Date.now()) / 1000)) : 0;
  const pct = on && gapLen ? Math.min(100, Math.max(0, 100 - left / gapLen * 100)) : 0;
  const f = !t.waitNext && !t.waitUntil && t.waitAfter < GF_MIN ? '' : gfAfter(t), how = f ? `${gfNamed(f)} plays` : 'Wait', row = on ? gfRow(t) : '';
  return `<div class="qwait${on ? ' on' : ''}${f ? ' mus' : ''}" data-gf="wait" data-i="${i}" title="${on ? `${f ? 'Music from the folder' : 'Silence'} after the song — the next song starts when the time is up` : f ? `After “${esc(t.name)}”: music from ${gfNamed(f)}, then the next song` : `After “${esc(t.name)}”: ${waitSilence(t)}, then the next song`} (right-click for more)">
    <span class="qw-ic">${icon(on ? gfIcon(t) : f ? 'folderOpen' : 'hourglass')}</span>
    <span class="qw-t">${on ? `${row || 'Waiting'} — the next song plays in <b class="qw-left">${fmtTime(left)}</b>` : t.waitNext ? `${how} <b>until the next song’s set time</b>${(() => { const e = waitNextE(t); return e ? ` — ${esc(atLabel(e.playAt))}, “${esc(e.name)}”` : ' — no song has a set time yet: the next plays at once'; })()}${waitWhen(t)}` : `${how} ${f && !t.waitUntil ? 'for ' : ''}<b>${waitWords(t)}</b>, then the next song${waitWhen(t)}`}</span>
    <span class="qw-bar"><i style="width:${pct.toFixed(1)}%"></i></span>
    ${on ? '<button class="qw-btn" data-wact="now" title="End the wait: play the next song now">Play now</button>' : i >= 0 ? `<button class="qw-btn" data-wact="edit" data-i="${i}" title="Change the wait">Change</button>` : ''}
  </div>`;
}
$('#queueList').addEventListener('click', (e) => {
  const b = e.target.closest('.qwait [data-wact]'); if (!b) return;
  e.stopPropagation();
  if (b.dataset.wact === 'now') { gapSync(); const f = gapThen; clearGap(); gapGo(f); }
  else if (b.dataset.wact === 'fill') {
    const x = S.queue[+b.dataset.i]; if (!x) return;
    gfPass(x);
  }
  else if (b.dataset.wact === 'music' || b.dataset.wact === 'quiet') { const x = S.queue[+b.dataset.i]; if (x) gfSet([[x, 'wall']], b.dataset.wact === 'music' ? '*' : ''); }
  else if (S.queue[+b.dataset.i]) openTiming([S.queue[+b.dataset.i]], 'wait');
}, true);
// the wait is over (or “Play now”): what was waiting starts — a folder; a song that couldn't be opened while it
// waited is tried again as a song that should play (so one that still can't is skipped, not left silent)
function gapGo(then) {
  if (then) return then();
  if (S.current >= 0 && (!audio.getAttribute('src') || audio.error)) return playIndex(S.current, { auto: true });
  audio.play().catch(() => {});
}
// the wait between two songs (after: the one that ended, by: the entry whose “wait after” it is): `e`, the next one, is
// got ready — a folder's songs are picked when it starts
function gapReady(e, sec, by, after) {
  const q = S.queue, i = q.indexOf(e), toNext = !!(by && by.waitNext);        // (toNext: the wait ends when the next song's set time comes — that song plays then)
  const base = { e, after, len: sec, above: new Set(q.slice(0, i)) };
  gapBase = null;
  if (isFolderEntry(e)) {
    folderLeave(i); stop(true); S.current = -1; S.selected = S.queue.indexOf(e); showNowPlaying(); renderQueue(); save();
    const goE = () => {
      const i = S.queue.indexOf(e); if (S.current >= 0 || i < 0) return;
      if (e.playAt > Date.now() + 1500) return atTurn(i) ? atWaitFor(e) : atGoOn(i);      // (it was given a set time meanwhile)
      playIndex(i, { auto: true });
    };
    startGap(sec, by, toNext ? () => waitNextGo(e, goE, by) : goE);
  } else {
    playIndex(i, { autoplay: false }); const ready = S.queue[S.current];
    startGap(sec, by, toNext ? () => waitNextGo(ready, null, by) : null);
  }
  gapBase = base;
}
// The queue is changed by hand during that wait: what stands next when it is over is what plays. (An entry put before
// the one that is ready, or that one moved down, or removed: nothing is passed over, and the wait goes on)
var gapBase = null, gapAgain = false;
function gapNow() { return gapBase && gapUntil && !gapWall && !schedRun && S.queue.includes(gapBase.e) && (S.queue[S.current] === gapBase.e || (S.current < 0 && isFolderEntry(gapBase.e))) ? gapBase : null; }
function gapFrom(b) {      // the place the queue goes on from: the song that ended — or what stood above the one that is ready
  const q = S.queue, i = q.indexOf(b.e), a = q.indexOf(b.after);
  if (a >= 0 && (i < 0 || a < i)) return a;
  let k = -1; q.forEach((t, n) => { if (b.above.has(t) && (i < 0 || n < i)) k = n; });
  return k;
}
function gapSync(moved = []) {      // (moved: the entries that were just moved — one from above may be meant to play again)
  const b = gapNow(); if (!b) return false;
  for (const t of moved) { b.above.delete(t); if (t === b.after) b.after = null; }
  if (S.shuffle || S.loopMode === 'one' || b.e.ff) return false;
  const i = S.queue.indexOf(b.e), k = gapFrom(b);
  if (!S.queue.slice(k + 1, i).some(t => !b.above.has(t) && !t.ff && !t.sched && !t.fill && !t.missing)) return false;
  return gapRedo(b, gapUntil, gapAfter);
}
function gapRedo(b, until, by) {
  const k = gapFrom(b), c0 = S.current, on = S.queue.includes(b.e) && !!gapUntil;
  S.current = k; const j = nextIndex(true), w = j < 0 ? atWaited(k) : null; S.current = c0;
  if (on && S.queue[j] === b.e) { for (const t of S.queue.slice(k + 1, j)) b.above.add(t); return false; }      // (it is still the next one)
  gapBase = null;
  if (w) { atWaitFor(w); return true; }
  if (j < 0) { clearGap(); stop(true); S.current = -1; showNowPlaying(); renderQueue(); queueFinished(); return true; }
  gapAgain = true; try { gapReady(S.queue[j], Math.max(0.05, (until - Date.now()) / 1000), by, b.after); } finally { gapAgain = false; }
  gapLen = gapBase.len = b.len; renderQueueRows();
  return true;
}
function startGap(sec, after = null, then = null, wall = null) {
  clearGap();
  const until = Date.now() + sec * 1000;
  gapUntil = until; gapAfter = after; gapLen = sec; gapThen = then; gapWall = wall;
  if (wall) { plog(`⌛ Silence for ${fmtTime(Math.round(sec))} — until “${wall.name}” at its set time`); renderQueueRows(); }
  if (after && !gapAgain) plog(`⌛ Wait ${fmtTime(Math.round(sec))} after “${after.name}”${after.waitNext ? ' (until the next song’s set time)' : after.waitUntil ? ` (until ${hmShow(after.waitUntil)})` : ''}, then the next`);
  if (after) renderQueueRows();
  const note = $('#gapNote');
  const show = () => {
    const left = Math.max(1, Math.ceil((until - Date.now()) / 1000));
    note.hidden = false; note.textContent = gfNote(left >= 60 ? fmtTime(left) : left + ' s') || `${wall ? `Silence until ${atLabel(until)} — next` : after ? `Waiting after “${after.name}” — next` : 'Next'} song in ${left >= 60 ? fmtTime(left) : left + ' s'} — press Play to start now`;
    const strip = $('#queueList .qwait.on');      // (the strip in the queue counts down too)
    if (strip) { strip.querySelector('.qw-left').textContent = fmtTime(left); strip.querySelector('.qw-bar i').style.width = Math.max(0, Math.min(100, 100 - left / (gapLen || sec) * 100)).toFixed(1) + '%'; }
  };
  show(); gapTick = setInterval(show, 250);
  gapTimer = setTimeout(() => {
    if (gapSync()) return;                         // (the queue was changed just now)
    const f = gapThen, w = gapWall;
    if (w && S.queue.includes(w) && w.playAt > Date.now() + 1500) return startGap((w.playAt - Date.now()) / 1000, null, f, w);      // (the clock was set back meanwhile: not yet)
    clearGap();
    // (the song that is ready got a set time meanwhile)
    const r = !f && !w && !schedRun ? S.queue[S.current] : null;
    if (r && r.playAt > Date.now() + 1500) return atTurn(S.current) ? atWaitFor(r) : atGoOn(S.current);
    gapGo(f);
  }, sec * 1000);
  gfSync();
}
function setTransition(v, notify) {
  S.transition = /^(none|gap(2|5|10|30)|fade(3|5|8)|cross(3|5|8|12))$/.test(v) ? v : 'none';
  $('#transitionSel').value = S.transition;
  if (!S.transition.startsWith('fade')) { tGain = 1; applyVolume(); }
  xfReady();
  if (notify) toast('Between songs: ' + $('#transitionSel').selectedOptions[0].textContent);
  renderTransBtn();
  save();
}
// "Between songs" on the player: a small button while a silence or a smooth fade is set (as the Announcement button —
// only there when it is on); a click chooses another, or turns it off
function renderTransBtn() {
  const b = $('#transBtn'); if (!b) return;
  const v = S.transition, on = v !== 'none', cross = v.startsWith('cross'), fade = cross || v.startsWith('fade'), secs = +v.replace(/\D/g, '');
  b.hidden = !on;
  if (on) {
    b.innerHTML = `${icon(fade ? 'between' : 'silence')}<span>${secs}s</span>`;
    b.classList.toggle('gap', !fade);
    b.title = `Between songs: ${cross ? `crossfade — two songs overlap for ${secs} s` : fade ? `smooth fade (${secs} s)` : `${secs} seconds of silence`} — click to change or turn off`;
  }
  requestAnimationFrame(() => typeof fitControls === 'function' && fitControls());
}
$('#transBtn').onclick = (e) => {
  showMenu(e, [
    { label: 'Between songs', icon: 'between', disabled: true },
    '-',
    ...[...$('#transitionSel').options].filter(o => o.value !== 'none').map(o => ({ label: o.textContent, icon: o.value === S.transition ? 'check' : 'dot', action: () => setTransition(o.value, true) })),
    '-',
    { label: 'Play straight on (turn this off)', icon: 'undo', reset: true, action: () => { setTransition('none'); toast('Between songs: play straight on — set it again in Settings › Extra features'); } },
    { label: 'Settings…', icon: 'gear', action: () => openSettings('Extra features') },
  ]);
};
$('#transitionSel').addEventListener('change', (e) => setTransition(e.target.value, true));
// smooth fade: lower the volume over the last seconds of a song, raise it at the start of the next
setInterval(() => {
  if (!S.transition.startsWith('fade') || audio.paused || fading) return;
  const F = +S.transition.slice(4), d = audio.duration - trimTail(), c = audio.currentTime;   // (its end: its last sound)
  let g = 1;
  // (what comes next is only worked out in the song's last seconds — not ten times a second all through it)
  if (isFinite(d) && d > F * 3 && d - c < F && S.loopMode !== 'one' && !S.stopEach && nextIndex(true, true) !== -1) g = Math.max(0.02, (d - c) / F);
  if (autoStarted && c < F && (!isFinite(d) || d > F * 3)) g = Math.min(g, Math.max(0.05, c / F));
  if (autoStarted && c >= F) autoStarted = false;
  if (Math.abs(g - tGain) > 0.01) { tGain = g; applyVolume(); }
}, 100);

// ================= EVEN OUT LOUDNESS (compressor) =================
// Player → compressor → makeup gain → volume → sound card. The compressor works on the song at its own
// level (the volume comes after it), so loud and quiet recordings end up close together at any volume:
// measured with Chromium's compressor, songs 22 dB apart come out about 4 dB apart. The makeup gain keeps
// a normally loud song about as loud as without the leveller, so switching it on doesn't make everything louder.
function routeAudio() {
  if (!actx) return;
  try { aMix.disconnect(); aComp.disconnect(); aGain.disconnect(); } catch {}
  if (S.leveling) { aMix.connect(aComp); aComp.connect(aGain); aGain.connect(aVol); }
  else aMix.connect(aVol);
  lvlTap();                                               // (the level meters listen here: meters.js)
}
async function setLeveling(on, notify) {
  S.leveling = !!on;
  $('#levelingSet').checked = S.leveling;
  if (S.leveling) await audioGraph();
  routeAudio();
  applyVolume();
  if (actx && actx.state !== 'running') actx.resume().catch(() => {});
  if (notify) toast(S.leveling ? 'Even out loudness: on' : 'Even out loudness: off');
  save();
}
// the player's sound through the app's own path (for the leveller — and for the Recorder, to listen to the music)
async function audioGraph() {
  if (!actx) {
    // once made, the sound always goes through this path (the leveller off: it is just passed by)
    actx = new AudioContext({ latencyHint: 'playback' });
    aSrc = actx.createMediaElementSource(audio);
    // the song — and, while two songs overlap, the end of the one before (crossfade.js) — are mixed here
    aDeck = actx.createGain(); aMix = actx.createGain(); aSrc.connect(aDeck); aDeck.connect(aMix);
    aComp = actx.createDynamicsCompressor();
    aComp.threshold.value = -32; aComp.knee.value = 8; aComp.ratio.value = 8; aComp.attack.value = 0.01; aComp.release.value = 0.4;
    aGain = actx.createGain(); aGain.gain.value = 1.33;     // +2.5 dB: a loud song stays as loud as before
    aVol = actx.createGain(); aVol.gain.value = 0;
    aVol.connect(actx.destination);
    try { if (sinkNow.out && sinkNow.out !== 'default') await actx.setSinkId(sinkNow.out); } catch {}
  }
}
audio.addEventListener('play', () => { if (actx && actx.state !== 'running') actx.resume().catch(() => {}); });
$('#levelingSet').addEventListener('change', (e) => setLeveling(e.target.checked, true));

// ================= QUEUE TOOLS =================
function reorderQueue(fn, msg) {
  if (!S.queue.length) return toast('The queue is empty');
  const cur = S.queue[S.current];
  const before = S.queue.length;
  S.queue = withoutOrphans(fn(S.queue.slice()), cur);
  S.current = cur ? S.queue.indexOf(cur) : -1;
  S.selected = -1; S.shuffleHistory = [];
  renderQueue(); save();
  toast((typeof msg === 'function' ? msg(before - S.queue.length) : msg) + atOrder());
}
const queueTools = () => [
  { label: 'Remove duplicates', icon: 'dedupe', action: () => reorderQueue(q => {
      const ci = S.current, seen = new Set(ci >= 0 ? [q[ci].path] : []);   // the playing song is always kept
      return q.filter((t, i) => { if (i === ci) return true; if (seen.has(t.path)) return false; seen.add(t.path); return true; });
    }, n => n ? `Removed ${n} duplicate${n > 1 ? 's' : ''}` : 'No duplicates found') },
  { label: 'Remove played songs', icon: 'x', disabled: S.current <= 0, action: () => reorderQueue(q => {
      // (not the entry of the folder playing, nor the song a schedule interrupted: neither has been played)
      const back = schedRun && schedRun.interrupted, keep = new Set([q[S.current]?.ff?.entry, back, back?.ff?.entry]);
      return q.filter((t, i) => i >= S.current || keep.has(t) || t.missing || (t.playAt && !t.ff));      // (one with a set time is still to come)
    }, n => `Removed ${n} played song${n === 1 ? '' : 's'}`) },
  '-',
  { label: 'Shuffle the order (once)', icon: 'shuffleOnce', action: () => reorderQueue(q => { const cur = S.queue[S.current]; const rest = q.filter(t => t !== cur); for (let i = rest.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [rest[i], rest[j]] = [rest[j], rest[i]]; } return cur ? [cur, ...rest] : rest; }, 'Queue shuffled — the playing song stays first') },
  { label: 'Sort by name (A–Z)', icon: 'sortAZ', action: () => reorderQueue(q => q.sort((a, b) => coll.compare(bareName(a.name), bareName(b.name))), 'Queue sorted by name') },
  { label: 'Sort by folder', icon: 'folder', action: () => reorderQueue(q => q.sort((a, b) => coll.compare(a.rootName + '/' + a.rel, b.rootName + '/' + b.rel) || coll.compare(a.name, b.name)), 'Queue sorted by folder') },
  { label: 'Reverse the order', icon: 'reverse', action: () => reorderQueue(q => q.reverse(), 'Queue order reversed') },
  '-',
  { label: 'History — everything played…', icon: 'clock', action: () => openPlayLog() },
  '-',
  { label: 'Add YouTube links…', icon: 'yt', action: () => openYouTubeBox() },
  { label: 'Add a folder (plays some songs in turn)…', icon: 'folder', action: async () => addFolderEntry(await api.folder.choose().catch(() => '')) },
  S.queue.some(isYt) && { label: `Save the sound of YouTube songs (${S.queue.filter(isYt).length})`, icon: 'download', action: () => saveYouTube(S.queue.filter(isYt)) },
  '-',
  { label: 'Clear the queue', icon: 'trash', danger: true, action: () => $('#clearBtn').click() },
];
$('#queueMoreBtn').onclick = (e) => {
  const r = e.currentTarget.getBoundingClientRect();
  showMenu({ preventDefault() {}, clientX: r.right - 220, clientY: r.bottom + 4 }, queueTools());
};

// ================= MINI PLAYER (small window, always on top) =================
// The mini player is opened with the size of its inside, but screenX and outerWidth/Height count its unseen frame
// too: kept as read, it came back a little bigger (and further left) every time. (The other windows of our own: the
// main process allows for it — ownBar.) x, y, w, h: what it was opened with → () => the place and size to keep
function keptPlace(win, x, y, w, h) {
  const near = (v) => (Math.abs(v) <= 48 ? v : 0);                 // (more than a frame: it was put somewhere else)
  const up = () => win.outerWidth > 100 && win.screenX > -30000;   // (closing or minimized: odd numbers)
  let f = null;
  setTimeout(() => { try { if (up()) f = { x: near(win.screenX - x), y: near(win.screenY - y), w: near(win.outerWidth - w), h: near(win.outerHeight - h) }; } catch {} }, 700);
  return () => (f && up() ? { x: win.screenX - f.x, y: win.screenY - f.y, w: win.outerWidth - f.w, h: win.outerHeight - f.h } : null);
}
let miniWin = null, miniWatch = null;
const miniEl = (id) => (miniWin && !miniWin.closed ? miniWin.document.getElementById(id) : null);
function openMini() {
  if (miniWin && !miniWin.closed) { miniWin.focus(); return; }
  const b = S.miniBounds || {};
  const w = b.w || 440, h = b.h || 96;
  const x = b.x ?? (window.screenX + window.outerWidth - w - 20), y = b.y ?? (window.screenY + window.outerHeight - h - 60);
  const win = window.open('', 'apMini', `width=${w},height=${h},left=${x},top=${y}`);
  if (!win) return toast('Could not open the mini player');
  miniWin = win;
  const d = win.document;
  d.open();
  d.write(`<!DOCTYPE html><html><head><meta charset="UTF-8"><title>BK Audio Player — mini</title>
    <link rel="stylesheet" href="${new URL('styles.css', location.href).href}"></head>
    <body><div id="app" class="mini-window">
      <div class="mini">
        <div class="mini-art" id="mArt">${svg('note')}</div>
        <div class="mini-main">
          <div class="mini-title" id="mTitle">Nothing playing</div>
          <div class="mini-seek"><span class="time" id="mCur">0:00</span><input type="range" class="range" id="mSeek" min="0" max="1000" value="0"><span class="time" id="mLeft"></span></div>
        </div>
        <div class="mini-btns">
          <button class="icon-btn" id="mPrev" title="Previous">${svg('prev')}</button>
          <button class="play" id="mPlay" title="Play / pause">${svg('play')}</button>
          <button class="icon-btn" id="mNext" title="Next">${svg('next')}</button>
          <button class="icon-btn small" id="mMain" title="Show the full player">${svg('expand')}</button>
          <button class="icon-btn small" id="mClose" title="Close the mini player">${svg('x')}</button>
        </div>
      </div>
    </div></body></html>`);
  d.close();
  syncMiniTheme();
  win.addEventListener('resize', () => setViewClasses(miniEl('app'), win.innerWidth, win.innerHeight));
  miniEl('mPrev').onclick = prev;
  miniEl('mNext').onclick = () => next(false);
  miniEl('mPlay').onclick = togglePlay;
  miniEl('mMain').onclick = () => api.showMain();
  miniEl('mClose').onclick = () => win.close();
  stickAdd(win, 'apMini', miniEl('mMain'));
  const kept = keptPlace(win, x, y, w, h);
  if (window.InfoHelp) d.querySelector('.mini-btns').append(InfoHelp.corner(d, 'mini'));
  const ms = miniEl('mSeek');
  // while it is held, the playing position doesn't move it back (updateMini)
  ms.addEventListener('pointerdown', () => { ms.held = true; });
  for (const ev of ['pointerup', 'pointercancel', 'blur']) ms.addEventListener(ev, () => { ms.held = false; });
  ms.addEventListener('input', () => ms.style.setProperty('--p', ms.value / 10 + '%'));
  ms.addEventListener('change', () => { const el = nowEl(); if (el.duration) el.currentTime = ms.value / 1000 * el.duration; });
  win.addEventListener('keydown', (e) => { if (e.key === ' ') { e.preventDefault(); togglePlay(); } if (e.key === 'Escape') win.close(); });
  const remember = () => {
    if (win.infoGrown) return;        // (made taller for its help: not the size to come back to)
    try { const b = kept(); if (b && !sameBounds(b, S.miniBounds)) { S.miniBounds = b; save(); } } catch {}
  };
  win.addEventListener('resize', debounce(remember, 400));
  win.addEventListener('beforeunload', () => { remember(); miniClosed(); });
  miniWatch = setInterval(() => { if (win.closed) miniClosed(); else remember(); }, 1500);
  updateMini(true);
  if (S.miniMinimize) api.minimizeMain();
}
function miniClosed() { clearInterval(miniWatch); miniWatch = null; miniWin = null; api.showMain(); }
function syncMiniTheme() {
  const box = miniEl('app'); if (!box) return;
  box.className = [...$('#app').classList].filter(c => c.startsWith('theme-')).join(' ') + ' mini-window';
  box.style.setProperty('--fs', S.textSize);
  if (miniWin && !miniWin.closed) setViewClasses(box, miniWin.innerWidth, miniWin.innerHeight);
}
function updateMini(full) {
  if (!miniWin || miniWin.closed) return;
  const t = nowSong();
  if (full) {
    miniEl('mTitle').innerHTML = t ? mediaMark(t) + esc(t.name || 'YouTube video') : 'Nothing playing';
    miniEl('mTitle').title = t ? t.path : '';
    syncMiniTheme();
  }
  { const b = miniEl('mPlay'), st = audio.paused && !gfPlaying() ? 'play' : 'pause'; if (b.dataset.st !== st) { b.dataset.st = st; b.innerHTML = svg(st); } }   // (only when it changes)
  const d = nowEl().duration, c = nowEl().currentTime;
  miniEl('mCur').textContent = fmtTime(c);
  miniEl('mLeft').textContent = isFinite(d) ? '−' + fmtTime(Math.max(0, d - c)) : '';
  const p = d ? c / d * 1000 : 0;
  const ms = miniEl('mSeek'); if (!ms.held) { ms.value = p; ms.style.setProperty('--p', p / 10 + '%'); }
}
$('#miniBtn').onclick = openMini;
$('#miniMinSet').addEventListener('change', (e) => { S.miniMinimize = e.target.checked; save(); });
audio.addEventListener('timeupdate', () => updateMini(false));
audio.addEventListener('play', () => updateMini(true));
audio.addEventListener('pause', () => updateMini(false));
window.addEventListener('beforeunload', () => { if (miniWin && !miniWin.closed) miniWin.close(); });

// ================= BACKUP (Settings › Backup) =================
// Every setting in one file (backup.js in the main process makes and reads it); Restore puts it all back and
// the app starts again with it.
const two = (n) => String(n).padStart(2, '0');
const dayTime = (ms) => { const d = new Date(ms); return `${two(d.getDate())}-${two(d.getMonth() + 1)}-${d.getFullYear()} ${two(d.getHours())}:${two(d.getMinutes())}`; };
const sizeText = (b) => (b >= 1048576 ? `${(b / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`);
let lastBackup = null;
function showBackupNote() {
  const n = $('#backupNote'); if (!n) return;
  if (!lastBackup || !lastBackup.file) { n.textContent = 'No backup saved yet.'; return; }
  const name = lastBackup.file.split(/[\\/]/).pop();
  n.innerHTML = `Last backup: ${esc(dayTime(lastBackup.at))} — <span title="${esc(lastBackup.file)}">${esc(name)}</span>` +
    (lastBackup.size ? ` (${sizeText(lastBackup.size)})` : '') + `<button class="link-btn" id="backupShowBtn">${esc(isMac ? 'Show in Finder' : 'Show in Explorer')}</button>`;
  $('#backupShowBtn').onclick = () => api.reveal(lastBackup.file);
}
async function loadBackupNote() { try { lastBackup = await api.backup.info(); } catch {} showBackupNote(); }
$('#backupSaveBtn').onclick = async () => {
  saveNow();                                       // the newest queue / favourites go into the file
  const b = $('#backupSaveBtn'); b.disabled = true;
  let r; try { r = await api.backup.save(); } finally { b.disabled = false; }
  if (!r || r.canceled) return;
  if (r.error) { toast('The backup was not saved: ' + r.error); return; }
  lastBackup = r.last; showBackupNote();
  const c = r.counts || {};
  toast(`Backup saved (${sizeText(r.size)}): ${c.folders} library folder${c.folders === 1 ? '' : 's'}, ${c.favs} favourite${c.favs === 1 ? '' : 's'}, ` +
    `${c.schedules} schedule${c.schedules === 1 ? '' : 's'}, ${c.playlists} playlist${c.playlists === 1 ? '' : 's'} and every setting` +
    (c.scheduledLeftOut ? ` — ${c.scheduledLeftOut} Scheduled songs were left out (over 3.5 GB)` : ''));
};
$('#backupRestoreBtn').onclick = async () => {
  saveNow();
  const r = await api.backup.restore();
  if (!r || r.canceled) return;
  if (r.error) { toast('Couldn’t restore: ' + r.error); return; }
  toast('Backup restored — BK Audio Player starts again…');
};
// just started again after a restore: say so (once)
function announceRestore(j) {
  if (!j || !j.at) return;
  api.setConfig({ justRestored: null });
  const from = [j.made ? dayTime(Date.parse(j.made)) : '', j.computer ? `“${j.computer}”` : ''].filter(Boolean).join(', ');
  setTimeout(() => toast(`Settings restored from the backup${from ? ` (${from})` : ''}` + (j.notes && j.notes.length ? ' — ' + j.notes.join('; ') : '')), 1500);
}

// ================= REMOTE CONTROL (Stream Deck / phone / tablet) =================
// The phone / tablet page (remote-ui/) gets the player's state pushed live (remoteState) and asks for lists
// and actions (remoteHandlers); remote.js and the main process carry the messages.
const rIds = new WeakMap(); let rIdN = 0;     // queue entries get a number the phone can refer to
const entryId = (t) => { if (!rIds.has(t)) rIds.set(t, ++rIdN); return rIds.get(t); };
const entryIndex = (id) => S.queue.findIndex(t => rIds.get(t) === +id);
const plainSub = (t) => (isChannel(t) ? 'YouTube · live channel' : t.yt ? 'YouTube' + (t.rel ? ' · ' + t.rel : '') : (t.rootName || '') + (t.rel ? ' › ' + relShow(t) : ''));
const rTrack = (t, extra) => ({ path: t.path, name: t.name || (t.yt ? 'YouTube video' : folderName(t.path)), sub: plainSub(t),
  dur: durations.get(t.path) || 0, yt: !!t.yt, video: isVideo(t), fav: isFav(t), ...extra });
function remoteState() {
  const t = nowSong(), el = nowEl();
  const j = S.current >= 0 && !S.shuffle ? S.current + 1 : -1;
  const label = (id) => devList.find(d => d.id === id)?.label || '';
  return {
    title: t ? (t.name || (t.yt ? 'YouTube video' : '')) : '', folder: t ? plainSub(t) : '',
    playing: !audio.paused || gfPlaying(), position: el.currentTime || 0, duration: isFinite(el.duration) && !isLive(t) ? el.duration : 0, live: isLive(t),
    volume: S.volume, muted: S.muted, loop: S.loopMode, shuffle: S.shuffle, stopEach: S.stopEach,
    removePlayed: !!S.removePlayed, clearEnd: !!S.clearEnd, speed: S.speed, leveling: !!S.leveling, transition: S.transition, fadeLen: S.fadeLen,
    sleep: !S.sleep ? null : S.sleep.mode === 'end' ? 'end' : Math.max(0, Math.round((S.sleep.until - Date.now()) / 1000)),
    gap: gapUntil ? Math.max(1, Math.ceil((gapUntil - Date.now()) / 1000)) : 0,   // "Between songs: N s of silence" countdown
    fav: t ? isFav(t) : false,                                                      // the playing song is a favourite
    cueOn: S.cueOn,                                                                 // pre-listen turned on (Settings › Sound output)
    queue: S.queue.length, index: S.current, currentId: S.queue[S.current] ? entryId(S.queue[S.current]) : 0, next: gapUntil > Date.now() && gapWall ? gapWall.name : j >= 0 && S.queue[j] ? S.queue[j].name : '',
    qv: remoteVer.queue, dv: remoteVer.devices, pv: remoteVer.playlists, cv: remoteVer.settings,
    out: label(sinkNow.out ?? findDevice(S.outputDeviceId, S.outputDeviceName) ?? 'default') || S.outputDeviceName || 'System default', outMissing: devMissing.out,
    cueCard: S.cueDeviceName || label(S.cueDeviceId || 'default') || 'System default', cueMissing: devMissing.cue,
    cue: cueTrack ? { name: cueTrack.name || 'YouTube video', playing: !cue.paused, position: cue.currentTime || 0,
      duration: isFinite(cue.duration) ? cue.duration : 0, volume: S.cueVolume, speed: S.cueSpeed } : null,
    version: upd?.current || '',
    name: playerName(), hostname: hostName,                // which player this is (Settings › Display › Player name)
  };
}
// send soon (now = within 60 ms, otherwise within ~1 s); only when something changed
function pushRemoteState(now) {
  if (!remoteOn) return;
  const due = Date.now() + (now ? 60 : 900);
  if (remotePushTimer && remotePushAt <= due) return;
  clearTimeout(remotePushTimer);
  remotePushAt = due;
  remotePushTimer = setTimeout(() => {
    remotePushTimer = null;
    let s; try { s = remoteState(); } catch { return; }
    const json = JSON.stringify(s);
    if (json === lastRemoteJSON) return;
    lastRemoteJSON = json; api.remote.state(s);
  }, Math.max(0, due - Date.now()));
}
setInterval(() => pushRemoteState(false), 1000);   // position, sleep timer, pre-listen time
audio.addEventListener('timeupdate', () => pushRemoteState(false));
// a song by its path: from the library, favourites / history, YouTube, or read from the disk
function libTrack(p) {
  for (const f of S.folders) { const t = f.tracks.find(x => x.path === p); if (t) return t; }
  const k = (x) => x && x.path === p;
  return S.favs.find(k) || S.recent.map(r => r.track).find(k) || Object.values(S.counts).map(c => c.track).find(k) || null;
}
async function tracksFor(paths) {
  const list = (Array.isArray(paths) ? paths : []).slice(0, 5000).map(String);
  const found = new Map(), missing = [];
  let byPath = null;
  if (list.length > 20) {            // (many songs: every place they can be found, indexed once)
    byPath = new Map();
    const put = (t) => { if (t && t.path && !byPath.has(t.path)) byPath.set(t.path, t); };
    for (const f of S.folders) for (const t of f.tracks) put(t);
    S.favs.forEach(put); S.recent.forEach(r => put(r.track)); Object.values(S.counts).forEach(c => put(c.track)); S.queue.forEach(put);
  }
  for (const p of list) {
    // a YouTube live channel's page: what it streams live now (not live: left out — it says so)
    if (LIVE_PAGE_RE.test(p)) { const r = await channelNow(p); if (r) found.set(p, r); continue; }
    const yt = /[?&]v=([\w-]{11})/.exec(p);
    const t = (byPath ? byPath.get(p) : libTrack(p) || S.queue.find(x => x.path === p)) || (yt ? ytTrackOf(yt[1]) : null);
    if (t) found.set(p, t); else missing.push(p);
  }
  // a song not in the library: looked up on this PC only — never a network path (\\server\share…) sent from a phone,
  // which would make Windows connect to that computer and hand it the user's sign-in
  // (also inside a folder entry, and in Windows' other spellings of a network path)
  const netPath = (s) => /^[\\/]{2}/.test(s) || /^[\\/]\?\?[\\/]/.test(s) || /^[a-z][a-z0-9+.-]*:\/\//i.test(s);
  const folderOf = (p) => { if (!p.startsWith('bkfolder:')) return null; try { const f = JSON.parse(p.slice(9)).p; return typeof f === 'string' ? f : ''; } catch { return ''; } };
  const local = missing.filter(p => { const f = folderOf(p); return f === null ? !netPath(p) : !!f && !netPath(f); });
  if (local.length) { try { for (const t of await api.tracksFromPaths(local)) found.set(t.path, t); } catch {} }
  return list.map(p => found.get(p)).filter(Boolean);
}
function searchLibrary(q, limit = 200) {
  const terms = String(q || '').trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (!terms.length) return { total: 0, items: [] };
  const kind = (t) => (isVideo(t) ? ' video' : isYt(t) ? ' youtube' : '');
  const out = [];
  for (const f of S.folders) {
    if (!f.enabled) continue;
    for (const t of f.tracks) {
      const hay = (t.name + ' ' + t.rel + ' ' + t.rootName + ' ' + t.ext + kind(t)).toLowerCase();
      if (terms.every(w => hay.includes(w))) out.push(t);
    }
  }
  const ranked = rankResults(out, terms.join(' '), terms);
  return { total: ranked.length, items: ranked.slice(0, limit).map(t => rTrack(t)) };
}
const folderSongs = (f, key, deep) => f.tracks.filter(t => { const rk = relKey(t); return rk === key || (deep && (!key || rk.startsWith(key + '/'))); });
const gone = () => ({ ok: false, error: 'That song is no longer in the queue' });
const said = (fallback = '') => ({ ok: true, msg: lastToast || fallback });
const remoteHandlers = {
  // ---- playback
  cmd: ({ name, arg }) => { runCommand(String(name), arg); return { ok: true }; },
  set: ({ what, value }) => {
    lastToast = '';
    switch (what) {
      case 'loop': setLoop(['off', 'all', 'one'].includes(value) ? value : 'off'); break;
      case 'shuffle': setShuffle(!!value); break;
      case 'stopEach': setStopEach(!!value, true); break;
      case 'removePlayed': setRemovePlayed(!!value, true); break;
      case 'clearEnd': setClearEnd(!!value, true); break;
      case 'speed': setSpeed(value); break;
      case 'leveling': setLeveling(!!value, true); break;
      case 'transition': if ([...$('#transitionSel').options].some(o => o.value === value)) setTransition(value, true); break;
      case 'fadeLen': if ([...$('#fadeLen').options].some(o => +o.value === +value)) { S.fadeLen = +value; $('#fadeLen').value = String(S.fadeLen); renderFadeLen(); save(); toast(`Fade-out length: ${S.fadeLen} s`); } break;
      case 'sleep': setSleep(String(value)); if (String(value) === '0') toast('Sleep timer: off'); break;
      case 'muted': S.muted = !!value; applyVolume(); save(); break;
      case 'cueOn': setCueOn(!!value, true); break;
      default: return { ok: false, error: 'unknown setting' };
    }
    return said();
  },
  options: () => ({ ok: true,
    transitions: [...$('#transitionSel').options].map(o => ({ value: o.value, label: o.textContent })),
    fadeLens: [...$('#fadeLen').options].map(o => ({ value: o.value, label: o.textContent })),
    sleeps: [...$('#sleepSel').options].map(o => ({ value: o.value, label: o.textContent })),
    speeds: [...$('#speedSel').options].map(o => ({ value: o.value, label: o.textContent })) }),
  // ---- queue
  queue: () => ({ ok: true, version: remoteVer.queue, current: S.current, items: S.queue.map(t => rTrack(t, { id: entryId(t) })) }),
  playAt: ({ id }) => { const i = entryIndex(id); if (i < 0) return gone(); playFromQueue(i); return { ok: true }; },
  nextAt: ({ id }) => { const i = entryIndex(id); if (i < 0) return gone(); lastToast = ''; queueNext([S.queue[i]]); return said(); },
  removeAt: ({ id }) => { const i = entryIndex(id); if (i < 0) return gone(); const n = S.queue[i].name; removeFromQueue(i); return { ok: true, msg: `Removed “${n}”` }; },
  moveAt: ({ id, to }) => {
    const i = entryIndex(id); if (i < 0) return gone();
    const at = { up: i - 1, down: i + 2, top: 0, bottom: S.queue.length }[to];
    if (at === undefined || (to === 'up' && i === 0) || (to === 'down' && i === S.queue.length - 1)) return { ok: true };
    moveEntries([S.queue[i]], at); return { ok: true };
  },
  clearQueue: () => { if (!S.queue.length) return { ok: true, msg: 'The queue is already empty' }; lastToast = ''; $('#clearBtn').click(); return said('Queue cleared'); },
  undo: () => { syncQueueUndo(); if (!queueUndo) return { ok: false, error: 'Nothing to undo' }; undoQueueRemoval(); return { ok: true, msg: 'Queue restored' }; },
  // ---- settings: what Companion's QR code buttons need (the phone links on the networks phones can reach)
  settings: () => {
    const st = remoteSt || {}, first = remoteNet(st);
    const nets = st.lan && first ? [first, ...(st.nets || []).filter(n => n !== first)] : [];
    return { ok: true, version: upd?.current || '', cueOn: S.cueOn, name: playerName(), hostname: hostName, remote: { key: st.key || '', port: st.port || 0, urls: nets.map(n => n.url) } };
  },
  // ---- library
  search: ({ q, limit }) => ({ ok: true, ...searchLibrary(q, Math.min(+limit || 200, 500)) }),
  folders: () => ({ ok: true, items: S.folders.map(f => ({ root: f.path, name: folderName(f.path), count: f.tracks.length, enabled: f.enabled, missing: !!f.missing, scanning: !!f.scanning })) }),
  browse: ({ root, key = '' }) => {
    const f = S.folders.find(x => x.path === root);
    const node = f && f.tree && (key ? findNode(f.tree, key) : f.tree);
    if (!node) return { ok: false, error: 'Folder not found' };
    return { ok: true, root, key, crumbs: [folderName(root), ...String(key).split('/').filter(Boolean)],
      subs: [...node.children.values()].sort((a, b) => coll.compare(a.name, b.name)).map(n => ({ name: n.name, key: n.key, count: n.count })),
      songs: folderSongs(f, key, false).sort((a, b) => coll.compare(a.name, b.name)).slice(0, 3000).map(t => rTrack(t)) };
  },
  coll: ({ which }) => {
    const extra = (t) => which === 'most' ? { extra: `${S.counts[t.path]?.n || 0} plays` }
      : which === 'recent' ? { extra: timeAgo(S.recent.find(r => r.track.path === t.path)?.ts || Date.now()) } : {};
    return { ok: true, items: collTracks(which).slice(0, 500).map(t => rTrack(t, extra(t))) };
  },
  add: async ({ paths, how }) => {
    const list = await tracksFor(paths);
    if (!list.length) return { ok: false, error: 'Song not found' };
    lastToast = '';
    if (how === 'play') queueAndPlay(list, S.current >= 0 ? S.current + 1 : S.queue.length);
    else if (how === 'next') queueNext(list);
    else addToQueue(list);
    return said(how === 'play' ? `Playing “${list[0].name}”` : '');
  },
  addFolder: async ({ root, key = '', how }) => {
    const f = S.folders.find(x => x.path === root); if (!f) return { ok: false, error: 'Folder not found' };
    return remoteHandlers.add({ paths: folderSongs(f, key, true).map(t => t.path), how });
  },
  fav: async ({ path }) => { const [t] = await tracksFor([path]); if (!t) return { ok: false, error: 'Song not found' }; lastToast = ''; toggleFav(t); return said(isFav(t) ? 'Added to favourites' : 'Removed from favourites'); },
  // ---- playlists
  playlists: async () => ({ ok: true, items: await api.playlists.list() }),
  playlistLoad: async ({ name, replace }) => {
    let r;
    try { r = await api.playlists.load(String(name)); } catch { return { ok: false, error: `Could not open “${name}”` }; }
    if (!r || !Array.isArray(r.tracks)) return { ok: false, error: `Could not open “${name}”` };
    lastToast = ''; loadTracks(r.tracks, !!replace, r.missing, String(name)); return said();
  },
  playlistSave: async ({ name }) => {
    name = String(name || '').trim();
    if (!name) return { ok: false, error: 'Type a name for the playlist' };
    if (!S.queue.length) return { ok: false, error: 'The queue is empty' };
    try { await api.playlists.save(name, plItems(S.queue.filter(t => !t.sched && !t.ff && !t.fill))); } catch { return { ok: false, error: `Could not save “${name}”` }; }
    playlistsChanged();
    return { ok: true, msg: `Saved playlist “${name}”` };
  },
  playlistAdd: async ({ name, paths }) => {
    const items = Array.isArray(paths) && paths.length ? plItems(await tracksFor(paths)) : (nowSong() ? plItems([nowSong()]) : []);
    if (!items.length) return { ok: false, error: 'Nothing is playing' };
    const r = await api.playlists.add(String(name), items).catch(e => ({ name: String(name), error: String(e?.message || e) }));
    if (!r.error) playlistsChanged();
    return { ok: !r.error, msg: plAddedMsg(r) };
  },
  // ---- YouTube links pasted on the phone
  youtube: async ({ text, mode, where }) => {
    const links = parseYouTube(text);
    if (!links.length) return { ok: false, error: 'That doesn’t look like a YouTube link' };
    const tracks = [];
    let liveErr = '';
    for (const l of links) {
      try {
        if (l.kind === 'chlive') {       // a channel's live page: the video it streams live now, remembered with the channel
          const v = await api.yt.liveNow(l.id);
          if (v && v.id && v.live) { rememberYt({ id: v.id, title: v.title, channel: v.channel, live: true, ch: l.id }); tracks.push(ytTrackOf(v.id)); }
          else liveErr = v && v.upcoming ? 'This live stream has not started yet' : (v && v.error) || 'The channel is not live now';
          continue;
        }
        const r = l.kind === 'video' ? await api.yt.video(l.id) : await api.yt.playlist(l.id);
        for (const v of ((r && r.items) || []).filter(v => !v.unavailable && !v.upcoming)) { rememberYt(v); tracks.push(ytTrackOf(v.id)); }
      } catch {}
    }
    if (!tracks.length) return { ok: false, error: liveErr || 'Could not read that link' };
    const { fresh, already } = splitNew(tracks);
    const at = where === 'next' && S.current >= 0 ? S.current + 1 : S.queue.length;
    S.queue.splice(at, 0, ...fresh);
    if (S.current >= at && S.current !== -1) S.current += fresh.length;
    renderQueue(); save(); ytFetchMissing();
    if (mode === 'download') saveYouTube(tracks);
    const n = (k) => `${k} video${k === 1 ? '' : 's'}`;
    return { ok: true, msg: (fresh.length ? `Added ${n(fresh.length)}` : 'Nothing new added') + (already.length ? ` · ${already.length} already in the queue` : '') +
      (mode === 'download' ? ` · saving as ${S.ytQuality === 'original' ? 'M4A' : 'MP3'}` : '') };
  },
  // ---- pre-listen (second sound card)
  cue: async ({ act, id, path, v }) => {
    if (!S.cueOn) return { ok: false, error: cueOffMsg };
    if (act === 'start') {
      let t = null;
      if (id) { const i = entryIndex(id); if (i >= 0) t = S.queue[i]; }
      if (!t && path) [t] = await tracksFor([path]);
      if (!t) return { ok: false, error: 'Song not found' };
      prelisten(t);
      return devMissing.cue ? { ok: false, error: `Pre-listen sound card “${S.cueDeviceName || 'saved card'}” is not connected — choose another one under Sound` } : { ok: true };
    }
    if (act === 'next') { lastToast = ''; prelistenNext(); return devMissing.cue ? { ok: false, error: 'Pre-listen sound card is not connected — choose another one under Sound' } : said(); }
    if (!cueTrack) return { ok: false, error: 'Nothing is in pre-listen' };
    lastToast = '';
    switch (act) {
      case 'play': cueStart(); if (devMissing.cue) return { ok: false, error: 'Pre-listen sound card is not connected — choose another one under Sound' }; break;
      case 'pause': cue.pause(); break;
      case 'stop': cueStopToStart(); break;
      case 'back': cueJump(-10); break;
      case 'fwd': cueJump(10); break;
      case 'close': stopCue(); break;
      case 'toMain': cueToMain(); return said();
      case 'seek': if (isFinite(+v) && isFinite(cue.duration)) cue.currentTime = clamp(+v, 0, cue.duration - 0.3); break;
      case 'volume': S.cueVolume = clamp(Math.round(+v || 0), 0, 100); applyCueVolume(); save(); break;
      case 'speed': setCueSpeed(v); break;
      default: return { ok: false, error: 'unknown' };
    }
    return { ok: true };
  },
  // ---- sound cards
  devices: async () => {
    await refreshDevices();
    return { ok: true, list: devList.map(d => ({ id: d.id, label: d.label })),
      out: findDevice(S.outputDeviceId, S.outputDeviceName) || S.outputDeviceId || 'default', outMissing: devMissing.out, outName: S.outputDeviceName || '',
      cue: findDevice(S.cueDeviceId, S.cueDeviceName) || S.cueDeviceId || 'default', cueMissing: devMissing.cue, cueName: S.cueDeviceName || '' };
  },
  setDevice: async ({ which, id }) => {
    if (which !== 'out' && which !== 'cue') return { ok: false, error: 'unknown' };
    if (which === 'cue' && !S.cueOn) return { ok: false, error: 'Pre-listen is turned off — turn it on first' };
    lastToast = '';
    await chooseDevice(which, String(id));
    if (which === 'cue' && !devMissing.cue) closeCueCardAsk();
    remoteVer.devices++;
    return said();
  },
};
api.remote.onRequest(async (id, name, params) => {
  const h = Object.prototype.hasOwnProperty.call(remoteHandlers, name) ? remoteHandlers[name] : null;
  let r;
  try { r = h ? await h(params || {}) : { ok: false, error: 'unknown request' }; } catch (e) { r = { ok: false, error: String(e?.message || e) }; }
  api.remote.reply(id, r);
  pushRemoteState(true);
});
audio.addEventListener('play', () => pushRemoteState(true));
audio.addEventListener('pause', () => pushRemoteState(true));
// Phone link as a QR code (made by the app, nothing goes online); click it or "Bigger QR" for a large one right
// here in Settings. A PC can be on several networks (Wi-Fi, cable, VPN, ZeroTier, Dante…): the phone link uses
// the one picked under "Network" (the most likely one first; the choice is remembered).
let remoteSt = null, remoteBigQR = false;
const qrCache = new Map();
async function qrSvg(url) {
  if (!qrCache.has(url)) { try { qrCache.set(url, await api.remote.qr(url)); } catch { return ''; } }
  return qrCache.get(url);
}
const remoteNet = (st = remoteSt) => { const nets = st?.nets || []; return nets.find(n => n.ip === st.net) || nets[0] || null; };
let remoteSig = '';
async function showRemote(st) {
  remoteSt = st;
  remoteOn = !!st.on;
  // the key, Wi-Fi or network changed: Companion's QR code buttons ask for the phone links again
  const sig = [st.key, st.port, st.lan ? 1 : 0, st.net || '', (st.nets || []).map(n => n.ip).join(',')].join('|');
  if (sig !== remoteSig) { remoteSig = sig; remoteVer.settings++; }
  $('#remoteOn').checked = remoteOn;
  $('#remoteLan').checked = !!st.lan;
  $('#remoteKey').textContent = st.key || '';
  const box = $('#remoteInfo');
  box.hidden = !remoteOn;
  if (remoteOn && st.urls) {
    const api1 = st.urls[0].replace('/?k=', '/api/next?k=');
    const nets = st.nets || [], net = remoteNet(st);
    let phone;
    if (!st.lan) phone = `<div class="rl sub">Tick “Allow phones and tablets on the same Wi-Fi” to control the player from a phone.</div>`;
    else if (!net) phone = `<div class="rl sub">This computer isn't on a network right now — connect it to Wi-Fi or a network cable.</div>`;
    else {
      phone = `<div class="rl rq-title"><b>Phone / tablet on the same Wi-Fi</b></div>
        <div class="rq-card${remoteBigQR ? ' big' : ''}">
          <button class="rq-qr" data-rq="size" title="${remoteBigQR ? 'Click for a smaller QR code' : 'Click for a bigger QR code'}">${await qrSvg(net.url)}</button>
          <div class="rq-side">
            <div class="rq-hint">Scan with the phone's camera</div>
            <code>${esc(net.url)}</code>
            ${nets.length > 1
              ? `<label class="rq-net">Network <select id="remoteNet">${nets.map(n => `<option value="${esc(n.ip)}"${n === net ? ' selected' : ''}>${esc(n.name)} — ${esc(n.ip)}</option>`).join('')}</select></label>`
              : `<div class="rq-net">Network: ${esc(net.name)} — ${esc(net.ip)}</div>`}
            <div class="rq-btns"><button data-rq="copy">Copy link</button><button data-rq="size">${remoteBigQR ? 'Smaller QR' : 'Bigger QR'}</button></div>
          </div>
        </div>`;
    }
    $('#remoteLinks').innerHTML =
      `<div class="rl"><b>Stream Deck on this PC</b> — use a web-request action with:<code>${esc(api1)}</code>
         <span class="sub">Replace <i>next</i> with playpause, prev, stop, fade, volup, voldown, mute, loop, shuffle or stopeach — or jump?s=-10 (10 seconds back; jump?s=10 forward).</span></div>` + phone;
    pushRemoteState(true);
  }
  if (st.error) toast('Remote control: ' + st.error);
  if (st.keyMadeLonger) toast('The remote key was made longer for safety — scan the new QR code on each phone and use the new key on Stream Deck buttons', 9000);
}
async function setRemote(opts) {
  const st = await api.remote.set(opts);
  await showRemote(st);
  if (opts.on !== undefined && opts.key === undefined && !opts.newKey) toast(st.on ? 'Remote control is on' : (st.error ? 'Remote control could not start' : 'Remote control is off'));
  return st;
}
$('#remoteOn').addEventListener('change', (e) => setRemote({ on: e.target.checked }));
$('#remoteLan').addEventListener('change', (e) => setRemote({ lan: e.target.checked, on: $('#remoteOn').checked }));
$('#remoteNewKey').onclick = async () => { await setRemote({ newKey: true, on: $('#remoteOn').checked }); toast('New remote key — scan the new QR code on each phone'); };
$('#remoteInfo').addEventListener('click', async (e) => {
  const b = e.target.closest('[data-rq]'); if (!b) return;
  if (b.dataset.rq === 'size') {
    remoteBigQR = !remoteBigQR;
    // the bigger QR may reach below what can be seen: bring all of it into view
    Promise.resolve(showRemote(remoteSt)).then(() => { const c = $('#remoteLinks .rq-card'); if (c) c.scrollIntoView({ block: 'nearest' }); });
  }
  if (b.dataset.rq === 'copy') { const n = remoteNet(); if (n) { await api.copyText(n.url); toast('Link copied — paste it on the phone, or scan the QR code'); } }
});
$('#remoteInfo').addEventListener('change', (e) => { if (e.target.id === 'remoteNet') setRemote({ net: e.target.value }); });
// ---- your own remote key
const KEY_NOTE = '8 to 40 letters or numbers. Saving a new key stops all old links and QR codes (Stream Deck buttons too) — scan the new QR code on each phone.';
function keyEditing(on) {
  $('#remoteKeyView').hidden = on; $('#remoteKeyEditRow').hidden = !on;
  const note = $('#remoteKeyNote'); note.hidden = !on; note.textContent = KEY_NOTE; note.classList.remove('warn');
  if (on) { const i = $('#remoteKeyInput'); i.value = remoteSt?.key || ''; setTimeout(() => { i.focus(); i.select(); }, 30); }
}
async function saveKey() {
  const v = $('#remoteKeyInput').value.trim(), note = $('#remoteKeyNote');
  const bad = (msg) => { note.textContent = msg; note.classList.add('warn'); $('#remoteKeyInput').focus(); };
  if (!/^[A-Za-z0-9]{8,40}$/.test(v)) return bad('Use 8 to 40 letters or numbers (no spaces or other signs).');
  if (v === remoteSt?.key) { keyEditing(false); return; }
  const st = await setRemote({ key: v, on: $('#remoteOn').checked });
  if (st.keyError) return bad(st.keyError);
  keyEditing(false);
  toast('Remote key saved — scan the new QR code on each phone');
}
$('#remoteKeyEdit').onclick = () => keyEditing(true);
$('#remoteKeyCancel').onclick = () => keyEditing(false);
$('#remoteKeySave').onclick = saveKey;
$('#remoteKeyInput').addEventListener('keydown', (e) => {
  if (e.key === 'Enter') { e.preventDefault(); saveKey(); }
  if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); keyEditing(false); }   // don't close Settings
});
(async () => { try { showRemote(await api.remote.get()); } catch {} })();


// ================= HIDE / SHOW THE LIBRARY PANEL & FOLD ITS SECTIONS =================
function applyPanels(sync) {
  const L = S.layout, app = $('#app');
  app.classList.toggle('left-hidden', !!L.leftHidden);
  app.classList.toggle('folders-collapsed', !!L.foldersCollapsed);
  app.classList.toggle('results-collapsed', !!L.resultsCollapsed);
  const b = $('#libBtn');
  b.classList.toggle('on', !L.leftHidden);
  b.title = modKeys((L.leftHidden ? 'Show' : 'Hide') + ' the library panel (Ctrl+B)');
  $('#pLeft').checked = !L.leftHidden;
  $('#pFolders').checked = !L.foldersCollapsed;
  $('#pResults').checked = !L.resultsCollapsed;
  document.querySelector('[data-collapse="folders"]').title = L.foldersCollapsed ? 'Show the library folders' : 'Fold away the library folders';
  document.querySelector('[data-collapse="results"]').title = L.resultsCollapsed ? 'Show the song list' : 'Fold away the song list';
  $('#splitArrow').title = modKeys((L.leftHidden ? 'Show' : 'Hide') + ' the library panel (Ctrl+B)');
  $('#mainSplitter').title = L.leftHidden ? '' : 'Drag to resize';
  if (sync) { applyLayout(); fitControls(); }
  else requestAnimationFrame(() => { applyLayout(); fitControls(); });
}
// resolves after the window has finished a resize (or shortly, if it didn't change)
const nextResize = () => new Promise((res) => {
  let done = false; const fin = () => { if (!done) { done = true; res(); } };
  window.addEventListener('resize', () => requestAnimationFrame(fin), { once: true });
  setTimeout(fin, 400);
});
// Fold the library away / bring it back. Only the library changes: the window shrinks or grows on the
// library's side, so the queue + player box keeps its size and stays in the same place on the screen.
// (A maximised or full-screen window can't change size, so there the queue simply takes the space.)
let panelBusy = false;
async function setLeftHidden(hidden, notify) {
  hidden = !!hidden;
  const L = S.layout, rb = $('#rightBox');
  if (hidden === !!L.leftHidden) { applyPanels(); return; }
  if (panelBusy) return;
  panelBusy = true;
  try {
    const z = currentZoom();
    if (hidden) {
      const axis = stacked ? 'y' : 'x';
      const before = rb.getBoundingClientRect();
      L.leftHidden = true; L.hiddenStacked = stacked; L.leftAxis = axis; L.leftShrink = 0;
      applyPanels(true);
      const after = rb.getBoundingClientRect();
      const grew = axis === 'y' ? after.height - before.height : after.width - before.width;
      if (grew > 0.5) {
        const want = Math.round(grew * z);
        L.leftShrink = want;                      // counted from now on, so nothing else changes while the window shrinks
        const resized = nextResize();
        const got = -(await api.resizeMainBy(axis, -want)) || 0;
        if (got) await resized;
        L.leftShrink = Math.max(0, got);
        applyLayout(); fitControls();
      }
    } else {
      const axis = L.leftAxis || 'x';
      const keep = rb.getBoundingClientRect();   // the queue box exactly as it is now
      const grow = L.leftShrink || 0;
      L.leftShrink = 0;
      let got = 0;
      if (grow > 0) {
        const resized = nextResize();
        got = (await api.resizeMainBy(axis, grow)) || 0;
        if (got) await resized;
      }
      L.leftHidden = false;
      applyPanels(true);
      // the library gets the space the window grew by, the queue box stays the same size
      if (got > 0 && (axis === 'y') === stacked) {
        const now = rb.getBoundingClientRect(), lb = leftBox.getBoundingClientRect();
        const diff = axis === 'y' ? now.height - keep.height : now.width - keep.width;
        if (Math.abs(diff) > 0.5) {
          const cs = getComputedStyle(split);
          const inner = axis === 'y' ? split.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom)
                                     : split.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
          const px = (axis === 'y' ? lb.height : lb.width) + diff;
          if (axis === 'y') S.layout.leftPctStacked = clamp(px / inner * 100, 120 / inner * 100, 100 - 120 / inner * 100);
          else S.layout.leftPct = clamp(px / inner * 100, 220 / inner * 100, 100 - Math.max(220, 300) / inner * 100);
          applyLayout(); fitControls();
        }
      }
    }
  } finally {
    panelBusy = false;
    save();
  }
  if (notify) toast(hidden ? 'Library panel hidden — click the arrow, “Library” or press Ctrl+B to bring it back' : 'Library panel shown');
}
function setSection(which, collapsed) {
  S.layout[which === 'folders' ? 'foldersCollapsed' : 'resultsCollapsed'] = !!collapsed;
  applyPanels(); save();
}
const toggleSection = (which) => setSection(which, !S.layout[which === 'folders' ? 'foldersCollapsed' : 'resultsCollapsed']);
$('#libBtn').onclick = () => setLeftHidden(!S.layout.leftHidden, true);
$('#libTab').onclick = () => setLeftHidden(false, false);
$('#splitArrow').onclick = (e) => { e.stopPropagation(); setLeftHidden(!S.layout.leftHidden, false); };
$('#splitArrow').addEventListener('dblclick', (e) => e.stopPropagation());   // don't reset the panel sizes
document.querySelectorAll('[data-collapse]').forEach(b => b.addEventListener('click', (e) => { e.stopPropagation(); toggleSection(b.dataset.collapse); }));
document.querySelectorAll('[data-collapse-title]').forEach(t => t.addEventListener('dblclick', (e) => {
  if (e.target.closest('#scopeChip')) return;
  toggleSection(t.dataset.collapseTitle);
}));
$('#pLeft').addEventListener('change', (e) => setLeftHidden(!e.target.checked));
$('#pFolders').addEventListener('change', (e) => setSection('folders', !e.target.checked));
$('#pResults').addEventListener('change', (e) => setSection('results', !e.target.checked));
$('#pTimeline').addEventListener('change', (e) => {
  const on = e.target.checked;
  S.layout.tlSide = on;
  if (on && S.show.tlSide === false) { delete S.show.tlSide; applyShow(); }     // (it was hidden in Show / hide: shown again)
  setTlSide(on);
});
// right-click a section header
document.addEventListener('contextmenu', (e) => {
  if (e.defaultPrevented) return;
  const hdr = e.target.closest('.folders-pane > .hdr, .search-pane > .hdr');
  if (!hdr || e.target.closest('button')) return;
  const which = hdr.parentElement.classList.contains('folders-pane') ? 'folders' : 'results';
  const folded = S.layout[which === 'folders' ? 'foldersCollapsed' : 'resultsCollapsed'];
  showMenu(e, [
    { label: folded ? 'Show this section' : 'Fold away this section', icon: 'chev', action: () => toggleSection(which) },
    { label: 'Hide the library panel (Ctrl+B)', icon: 'sidebar', action: () => setLeftHidden(true, true) },
  ]);
}, true);

// ================= DRAG & DROP FROM FILE EXPLORER / FINDER =================
//   left box  → folders are added to the library, audio files go to the end of the queue
//   right box → audio files (and the songs inside dropped folders) go into the queue where you drop them
let dragDepth = 0;
const isExternal = (e) => !drag && [...(e.dataTransfer?.types || [])].some(t => t === 'Files' || t === 'text/uri-list' || t === 'text/plain');
const dropZoneOf = (e) => (e.target.closest?.('#rightBox') ? 'queue' : 'library');
function markDropZone(zone) {
  const L = $('#leftBox'), R = $('#rightBox');
  L.classList.toggle('drop-zone', zone === 'library');
  R.classList.toggle('drop-zone', zone === 'queue');
  L.dataset.drop = 'Drop folders here to add them to the library';
  R.dataset.drop = 'Drop songs or folders here to add them to the queue';
  if (zone !== 'queue') clearDropMarks();
}
window.addEventListener('dragenter', (e) => { if (isExternal(e)) { dragDepth++; markDropZone(dropZoneOf(e)); } });
window.addEventListener('dragleave', (e) => { if (isExternal(e) && --dragDepth <= 0) { dragDepth = 0; markDropZone(null); } });
window.addEventListener('dragover', (e) => {
  if (!isExternal(e)) return;
  e.preventDefault();
  e.dataTransfer.dropEffect = 'copy';
  const zone = dropZoneOf(e);
  markDropZone(zone);
  if (zone === 'queue') markDrop(e);   // show where the songs will land
});
window.addEventListener('drop', async (e) => {
  if (!isExternal(e)) return;
  e.preventDefault();
  dragDepth = 0;
  const zone = dropZoneOf(e);
  const at = zone === 'queue' && e.target.closest('#queueList') ? pastFolder(dropIndex(e)) : S.queue.length;
  // the song the dropped ones go before (null: the end) — found again after reading the folders, since the queue may
  // change meanwhile (Remove played, a schedule)
  const before = S.queue[at] || null;
  markDropZone(null); clearDropMarks();
  const paths = [...e.dataTransfer.files].map(f => api.pathForFile(f)).filter(Boolean);
  if (!paths.length) {        // a link dragged from the browser
    const links = parseYouTube((e.dataTransfer.getData('text/uri-list') || '') + '\n' + (e.dataTransfer.getData('text/plain') || ''));
    const text = (e.dataTransfer.getData('text/uri-list') || '') + '\n' + (e.dataTransfer.getData('text/plain') || '');
    if (links.length) { if (!$('#ytModal').hidden) ytAddLinks(text); else openYT(text); }
    else toast('Drop YouTube links, music files or folders here');
    return;
  }
  const { folders, tracks } = await api.classifyPaths(paths);
  if (zone === 'library') {
    if (folders.length) addFolders(folders);
    if (tracks.length) addToQueue(tracks);
    if (!folders.length && !tracks.length) toast('No folders or audio files in what you dropped');
    return;
  }
  // queue: dropped files + every song inside dropped folders, in order — or the folders as folder entries (asked)
  const atNow = () => { const k = before ? S.queue.indexOf(before) : -1; return k >= 0 ? k : S.queue.length; };
  const allSongs = async () => {
    let list = tracks.slice();
    for (const f of folders) {
      const found = await api.scanFolder(f);
      if (found?.length) list.push(...found);
    }
    if (!list.length) { toast('No audio files in what you dropped'); return; }
    addToQueue(list, atNow());
  };
  if (!folders.length) return allSongs();
  const one = folders.length === 1, name = one ? `“${folderName(folders[0]) || folders[0]}”` : `${folders.length} folders`;
  showMenu(e, [
    { label: name, icon: 'folder', disabled: true },
    '-',
    { label: one ? 'Add as a folder — plays some songs in turn' : 'Add as folders — each plays some songs in turn', icon: 'folderOpen', hl: true, action: async () => {
      if (tracks.length) addToQueue(tracks, atNow());
      for (const f of folders) await addFolderEntry(f, atNow());
    } },
    { label: `Add all the songs${tracks.length ? ` (and the ${tracks.length} file${tracks.length === 1 ? '' : 's'})` : ''}`, icon: 'plus', action: allSongs },
  ]);
});

// ================= STARTUP =================
const appReady = (async function init() {
  hydrateIcons();
  // (the files after this one — recorders.js, calendar.js … — have to be read too: a fast answer could come before them)
  if (document.readyState === 'loading') await new Promise(r => document.addEventListener('DOMContentLoaded', r, { once: true }));
  const cfg = await api.getConfig();
  Object.assign(S.layout, cfg.layout || {});
  S.volume = cfg.volume ?? 80; S.muted = !!cfg.muted;
  S.fadeLen = FADE_TIMES.includes(+cfg.fadeLen) ? +cfg.fadeLen : 3; $('#fadeLen').value = String(S.fadeLen); renderFadeLen();
  S.longCut = cfg.longCut && typeof cfg.longCut === 'object' ? { on: !!cfg.longCut.on, play: Math.max(1, Math.min(600, +cfg.longCut.play || 3)), over: Math.max(1, Math.min(600, +cfg.longCut.over || 10)) } : { on: false, play: 3, over: 10 };
  showLongCut();
  S.expanded = new Set(cfg.expanded || []);
  S.favs = Array.isArray(cfg.favs) ? cfg.favs : []; favSet = new Set(S.favs.map(t => t.path));
  S.recent = Array.isArray(cfg.recent) ? cfg.recent : [];
  S.counts = cfg.counts && typeof cfg.counts === 'object' ? cfg.counts : {};
  S.resume = cfg.resume && typeof cfg.resume === 'object' ? cfg.resume : {};
  S.resumeLong = cfg.resumeLong !== false; $('#resumeLong').checked = S.resumeLong;
  S.show = {}; for (const [k, v] of Object.entries(cfg.show || {})) { if (v === false) S.show[k] = false; else if (v === true && SHOW_OFF.has(k)) S.show[k] = true; }
  if (cfg.views && Array.isArray(cfg.views.list) && cfg.views.list.length) {
    views.list = cfg.views.list.filter(v => v && v.name).map(v => ({ name: String(v.name), show: { ...(v.show || {}) }, panels: { ...(v.panels || {}) } }));
    views.cur = views.list.some(v => v.name === cfg.views.cur) ? cfg.views.cur : (views.list[0] || {}).name || 'Standard';
  }
  S.uiZoom = cfg.uiZoom || 'auto';
  setTimeMode(cfg.timeMode || 'left');
  setTextSize(cfg.textSize || 1);
  setStopEach(!!cfg.stopEach); setTransition(cfg.transition || 'none');
  S.miniMinimize = cfg.miniMinimize !== false; $('#miniMinSet').checked = S.miniMinimize; S.miniBounds = cfg.miniBounds || null; S.tlBounds = cfg.tlBounds || null;
  S.clock12 = !!cfg.clock12; $('#app').classList.toggle('clock12', S.clock12);
  S.settingsBounds = cfg.settingsBounds || null;
  S.mediaFilter = ['all', 'songs', 'videos'].includes(cfg.mediaFilter) ? cfg.mediaFilter : 'all';
  S.ytInfo = cfg.ytInfo && typeof cfg.ytInfo === 'object' ? cfg.ytInfo : {};
  S.ytAddLib = cfg.ytAddLib !== false;
  S.ytMode = ['stream', 'download', 'save'].includes(cfg.ytMode) ? cfg.ytMode : 'stream';
  S.ytWhere = cfg.ytWhere === 'next' ? 'next' : 'end';
  S.ytBounds = cfg.ytBounds || null;
  setClearEnd(!!cfg.clearEnd, false);
  setRemovePlayed(!!cfg.removePlayed, false);
  S.ytQuality = ['128', '192', '256', '320', 'original'].includes(String(cfg.ytQuality)) ? String(cfg.ytQuality) : '192';
  for (const [id, i] of Object.entries(S.ytInfo)) if (i && i.d) durations.set(ytWatch(id), i.d);
  await computeAutoZoom(); applyZoom(false);
  setSpeed(cfg.speed || 1, false);
  applyShow();
  S.cueDeviceId = cfg.cueDeviceId || 'default'; S.cueDeviceName = cfg.cueDeviceName || '';
  S.cueVolume = cfg.cueVolume ?? 80; applyCueVolume();
  setCueSpeed(cfg.cueSpeed || 1);
  setCueOn(cfg.cueOn !== false, false);
  S.playerName = cleanName(cfg.playerName);
  S.ytChannels = Array.isArray(cfg.ytChannels) ? cfg.ytChannels.filter(c => c && liveLinkOf(c.url)).map(c => ({ url: liveLinkOf(c.url), name: String(c.name || '').slice(0, 80) })) : [];
  hostName = await api.hostname().catch(() => '') || '';
  showPlayerName();
  S.globalShortcuts = cfg.globalShortcuts !== false; $('#globalKeys').checked = S.globalShortcuts;
  api.globalShortcutState().then((st) => reportGlobalKeys(st, false)).catch(() => {});
  S.outputDeviceId = cfg.outputDeviceId || 'default'; S.outputDeviceName = cfg.outputDeviceName || '';
  applyLayout();
  applyPanels();
  applyTheme(cfg.theme || 'midnight');
  setLoop(cfg.loopMode || 'off');
  setShuffle(!!cfg.shuffle);
  applyVolume();
  if (cfg.leveling) setLeveling(true);

  // song lengths known from before (the queue's times and the Timeline are right from the start)
  try { for (const [p, d] of Object.entries(await api.durations.load())) if (d > 0 && !durations.has(p)) durations.set(p, +d); } catch {}
  S.folders = (cfg.folders || []).map(f => ({ path: f.path, enabled: f.enabled !== false, tracks: [], tree: null, scanning: true }));
  renderFolders(); renderResults();
  // each folder's last scan shows at once; the folder is read again behind it
  S.folders.forEach((f) => {
    Promise.resolve(api.libraryCached(f.path)).catch(() => null).then((old) => {
      if (old && old.length && f.scanning && !f.tracks.length && S.folders.includes(f)) { f.tracks = old; f.tree = buildTree(old); renderFolders(); renderResults(); }
    });
    scan(f);
  });
  syncWatchers();

  S.resumeOnStart = !!cfg.resumeOnStart; $('#resumeOnStart').checked = S.resumeOnStart;
  initOptions(cfg); viewsShow();
  S.folderDefaults = cfg.folderDefaults || null; foFormSet($('#foDefForm'), foOf({}));
  // carry on playing: chosen in Settings, or the app was restarted by "Restart and update" while playing
  const carryOn = !!cfg.wasPlaying && (S.resumeOnStart || !!cfg.resumeAfterUpdate);
  const carryGap = !!cfg.wasGap && !cfg.wasPlaying && (S.resumeOnStart || !!cfg.resumeAfterUpdate);
  if (cfg.resumeAfterUpdate) api.setConfig({ resumeAfterUpdate: false });
  let carryIdx = -1, carryFolder = null;
  if (cfg.queue?.length) {
    // one for each saved line, in order — also what can't be reached now (missing), so it is not lost
    S.queue = (await api.tracksFromPaths(cfg.queue, { keepMissing: true })).map(ytFill);
    for (const x of Array.isArray(cfg.queueTiming) ? cfg.queueTiming : []) {
      // (by its place: a song moved since comes back under its new path)
      const t = cfg.queue[x.k] === x.p && S.queue[x.k] ? S.queue[x.k] : S.queue.find(y => y.path === x.p && !y.cut && !hasWait(y) && !y.stopAfter);
      if (t) takeTiming(t, x);
      // a set time: kept while it is still to come (a time that passed while the player was closed is dropped)
      if (t && +x.at > Date.now() - 60000) { t.playAt = +x.at; if (+x.ea > t.playAt) t.endAt = +x.ea; if (x.ap) t.atPass = true; if (typeof x.gf === 'string') t.gapFill = x.gf; }
      else if (t && x.at) setTimeout(() => toast(`“${t.name}” was set to ${+x.ea ? `end at ${atClock(+x.ea)}, so to start` : 'play'} at ${atClock(+x.at)} — that time passed while the player was closed`), 1500);
    }
    renderQueue(); probeDurations(); ytFetchMissing();
    const cur = cfg.current >= 0 && S.queue[cfg.current] ? cfg.current : -1;
    if (cur >= 0 && isFolderEntry(S.queue[cur])) { S.selected = cur; if (carryOn) carryFolder = S.queue[cur]; }
    else if (cur >= 0 && S.queue[cur].missing) {       // not found now: it stays the current one, with where it was
      S.current = S.selected = cur; S.queue[cur].keepPos = cfg.position || 0; showNowPlaying(); renderQueue();
      if (carryOn) carryIdx = cur;                     // (carrying on: the next one that is there)
    }
    else if (cur >= 0) {                                                // otherwise it never starts by itself
      const loading = playIndex(cur, { autoplay: false, startAt: cfg.position || 0, lazy: !carryOn });
      if (carryOn) { carryIdx = cur; await Promise.resolve(loading).catch(() => {}); }
    }
  } else renderQueue();
  initDone = true;
  announceRestore(cfg.justRestored);              // started again after Settings › Backup › Restore

  await refreshDevices();   // puts both players on the saved sound cards (or waits for them to be connected)
  // only now (on the right sound card): carry on where it was
  if (carryIdx >= 0 && S.current === carryIdx && audio.paused) { togglePlay(); toast('Carrying on where it was playing'); }
  else if (carryOn && cfg.wasFill && fillReady() && audio.paused) fillStart();
  else if (carryGap && audio.paused && S.queue[cfg.current] && !S.queue[cfg.current].missing) {
    const e = S.queue[cfg.current];
    if (!e.playAt) { playIndex(cfg.current, { pass: true }); toast(`Carrying on with “${e.name}” — its set time passed while the player was closed`); }
    else if (gfFills(e)) { gfWaits = e; atWaitFor(e); }
  }
  else if (carryFolder && S.current < 0 && S.queue.includes(carryFolder) && audio.paused) { playIndex(S.queue.indexOf(carryFolder), { pass: true }); toast(`Carrying on with the folder “${carryFolder.name}”`); }
})();
window.addEventListener('beforeunload', () => { rememberPosition(); saveNow(); });   // save right away when closing
// playing / stopped is saved as it changes (for "carry on playing", also after a power cut)
audio.addEventListener('play', () => save());
audio.addEventListener('pause', () => save());

// ================= VIDEO FILES & YOUTUBE (sound only) =================
// ---- song list filter: All / Songs / Videos (shown only when the library has videos) ----
function mediaFilterOn() {
  if (S.scope?.coll) return collTracks(S.scope.coll).some(isVideo);
  return S.folders.some(f => f.enabled && f.tracks.some(isVideo));
}
function showMediaFilter() {
  const el = $('#mediaFilter'); if (!el) return;
  el.hidden = !mediaFilterOn();
  el.querySelectorAll('[data-mf]').forEach(b => b.classList.toggle('on', b.dataset.mf === S.mediaFilter));
}
$('#mediaFilter').addEventListener('click', (e) => {
  const b = e.target.closest('[data-mf]'); if (!b) return;
  S.mediaFilter = b.dataset.mf; renderResults(); save();
});

// ---- right-click items for videos and YouTube ----
function mediaMenu(t) {
  if (isYt(t)) return [
    !isLive(t) && { label: `Save sound (${S.ytQuality === 'original' ? 'M4A' : 'MP3'})`, icon: 'download', action: () => saveYouTube([t]) },
    { label: 'Open on YouTube', icon: 'yt', action: () => api.yt.openPage(t.yt) },
  ];
  if (isVideo(t)) return [{ label: 'Open video', icon: 'video', action: async () => { if (!(await api.openVideo(t.path))) toast('Couldn\'t open the video'); } }];
  return [];
}

// ---- YouTube tracks ----
function ytWatch(id) { return 'https://www.youtube.com/watch?v=' + id; }
// (ch / ytInfo h: the channel's live page it came from — when that broadcast ends, the channel's next one is played
// on reconnecting)
function ytTrackOf(id) {
  const i = S.ytInfo[id] || {};
  return { path: ytWatch(id), url: ytWatch(id), yt: id, name: i.t || '', ext: 'YT', root: 'YouTube', rootName: 'YouTube', rel: i.c || '', ...(i.h ? { ch: i.h } : {}) };
}
function ytFill(t) {
  if (!isYt(t)) return t;
  const i = S.ytInfo[t.yt];
  if (i) { if (!t.name) t.name = i.t || ''; if (!t.rel) t.rel = i.c || ''; if (i.h && !t.ch) t.ch = i.h; }
  return t;
}
function rememberYt(v) {
  if (!v || !v.id) return;
  const had = S.ytInfo[v.id] || {}, ch = v.ch || had.h;
  delete S.ytInfo[v.id];
  S.ytInfo[v.id] = { t: v.title || '', c: v.channel || '', d: v.live ? 0 : v.duration || 0, ...(v.live ? { l: 1 } : {}), ...(ch ? { h: ch } : {}) };
  if (v.duration && !v.live) durations.set(ytWatch(v.id), v.duration);
  // keep the newest 1000 — and always those of videos in the queue (and of a batch being added: ytPinned)
  const keys = Object.keys(S.ytInfo);
  let extra = keys.length - 1000;
  if (extra <= 0) return;
  const keep = new Set(ytPinned);
  for (const t of S.queue) if (t.yt) keep.add(t.yt);
  for (let k = 0; k < keys.length && extra > 0; k++) if (!keep.has(keys[k])) { delete S.ytInfo[keys[k]]; extra--; }
}
const ytPinned = new Set();
// (a live stream from a YouTube live channel is kept as the channel's live page — the broadcast's own link stops
// working when it ends; loading the playlist plays what the channel streams live then)
const plItems = (list) => list.map(t => {
  const it = isChannel(t) ? { path: t.liveCh, name: t.name }
    : isYt(t) ? (t.ch && isLive(t) ? { path: t.ch, name: channelName(t.ch) } : { path: t.path, name: t.name }) : t.path;
  if (!t.cut && !hasWait(t) && !t.stopAfter && !t.playFor && !t.playUntil) return it;
  return { ...(typeof it === 'string' ? { path: it } : it), ...(t.cut ? { cut: t.cut } : {}), ...(t.waitAfter > 0 ? { wait: t.waitAfter } : {}), ...(t.stopAfter ? { stop: 1 } : {}), ...(t.playFor ? { pf: t.playFor } : {}), ...(t.playUntil ? { pu: t.playUntil } : {}), ...(t.waitUntil ? { wu: t.waitUntil } : {}), ...(t.waitNext ? { wn: 1 } : {}), ...(hasWait(t) && t.waitFill ? { wf: t.waitFill === '*' ? 1 : t.waitFill } : {}) };   // (the song's own timing)
});
// a song's own timing from a saved queue or playlist: { cut, wait } (seconds; cut -1 = always the whole song)
function takeTiming(t, x) {
  if (!t || !x) return t;
  const c = Math.round(+x.cut), w = Math.round(+x.wait);
  if (c === -1 || (c >= 5 && c <= 36000)) t.cut = c;
  if (w >= 1 && w <= 36000) t.waitAfter = w;
  else if (+x.stop) t.stopAfter = true;
  const pf = Math.round(+x.pf); if (isFolderEntry(t) && pf >= 5 && pf <= 36000) t.playFor = pf;
  const pu = todOf(x.pu), wu = todOf(x.wu);
  if (isFolderEntry(t) && pu) { t.playUntil = pu; delete t.playFor; }
  if (wu) { t.waitUntil = wu; delete t.waitAfter; delete t.stopAfter; }      // (a wait until a time of day)
  else if (+x.wn) { t.waitNext = true; delete t.waitAfter; delete t.stopAfter; }                                           // (… or until the next song's set time)
  if (x.wf && hasWait(t)) t.waitFill = typeof x.wf === 'string' ? x.wf : '*';      // (… and what plays in it)
  return t;
}

// what the second line of a YouTube row says: channel, loading, saving %, problems
const ytState = new Map();   // id -> { saving: pct } | { error: text }
function queueSub(t) {
  if (t.missing) return 'Not found — is the drive connected?';
  if (t.ff) return `${icon('folder')} From “${esc(t.ff.entry.name)}”${t.rel ? ' › ' + esc(relShow(t)) : ''} · leaves the queue when done`;
  if (t.sched) return `${icon('clock')} Scheduled ${t.sched.finish ? 'to end at ' : ''}${esc(t.sched.time)}${t.sched.name ? ' · ' + esc(t.sched.name) : ''}${t.sched.pre ? ` · ${icon('fade')} the music fades out ${t.sched.pre} s before` : ''} · leaves the queue when done`;
  if (!isYt(t)) return esc(t.rootName) + (t.rel ? ' › ' + esc(relShow(t)) : '');
  const st = ytState.get(t.yt);
  if (st && st.saving !== undefined) return `YouTube · saving ${st.saving}%`;
  if (st && st.error) return `YouTube · <span class="yt-err">${esc(st.error)}</span>`;
  if (!t.name) return 'YouTube · getting the title…';
  return 'YouTube' + (t.rel ? ' · ' + esc(t.rel) : '');
}
function setYtState(id, st) {
  if (st) ytState.set(id, st); else ytState.delete(id);
  // update just those rows (redrawing the whole queue would swallow clicks while downloads report progress)
  qList.querySelectorAll('.q').forEach(row => {
    const t = S.queue[+row.dataset.i];
    if (t && t.yt === id) { const sub = row.querySelector('.sub .qsub-t'); if (sub) sub.innerHTML = queueSub(t); }
  });
}
function applyYtInfo(id) {
  let touched = false;
  for (const t of S.queue) if (t.yt === id) { ytFill(Object.assign(t, { name: '', rel: '' })); touched = true; }
  if (!touched) return;
  renderQueueDebounced();
  if (S.queue[S.current]?.yt === id) { showNowPlaying(); updateMini?.(true); }
}

// titles (and lengths) of YouTube videos that don't have one yet — two at a time
const ytWaiting = [], ytAsked = new Set();
let ytFetchRunning = 0;
function ytFetchMissing() {
  for (const t of S.queue) {
    if (!isYt(t) || S.ytInfo[t.yt] || ytAsked.has(t.yt) || ytState.get(t.yt)?.error) continue;
    ytAsked.add(t.yt); ytWaiting.push(t.yt);
  }
  while (ytFetchRunning < 2 && ytWaiting.length) {
    const id = ytWaiting.shift();
    ytFetchRunning++;
    api.yt.video(id).then((r) => {
      const v = r && r.items && r.items[0];
      if (v) { rememberYt(v); applyYtInfo(id); save(); if (v.upcoming) setYtState(id, { error: 'live stream — not started yet' }); }
      else setYtState(id, { error: (r && r.error) || 'not available' });
    }, () => setYtState(id, { error: 'not available' })).finally(() => { ytAsked.delete(id); ytFetchRunning--; ytFetchMissing(); });
  }
}

// ---- links: watch / youtu.be / shorts / live / embed links, and playlist pages ----
function parseYouTube(text) {
  const out = [], seen = new Set();
  const found = String(text || '').match(/(?:https?:\/\/)?(?:[\w-]+\.)?(?:youtube(?:-nocookie)?\.com|youtu\.be)\/[^\s"'<>]+/gi) || [];
  for (let raw of found) {
    if (!/^https?:/i.test(raw)) raw = 'https://' + raw;
    let u; try { u = new URL(raw); } catch { continue; }
    const host = u.hostname.replace(/^(www|m|music)\./i, '').toLowerCase();
    let it = null;
    if (host === 'youtu.be') { const id = u.pathname.slice(1, 12); if (/^[\w-]{11}$/.test(id)) it = { kind: 'video', id }; }
    else {
      const v = u.searchParams.get('v'), list = u.searchParams.get('list');
      const pm = u.pathname.match(/^\/(?:shorts|live|embed|v)\/([\w-]{11})/);
      if (v && /^[\w-]{11}$/.test(v)) it = { kind: 'video', id: v };               // a video (even if opened from a playlist)
      else if (pm) it = { kind: 'video', id: pm[1] };
      else if (list && /^\/playlist/i.test(u.pathname) && /^[\w-]+$/.test(list)) it = { kind: 'list', id: list };
      else if (liveLinkOf(raw)) it = { kind: 'chlive', id: liveLinkOf(raw) };       // a channel's live page: what it streams now
    }
    if (it && !seen.has(it.kind + it.id)) { seen.add(it.kind + it.id); out.push(it); }
  }
  return out;
}

// ---- "Add from YouTube": build a list of videos / playlists, then add them all (same window as BK Video Player) ----
const ytRows = [];          // { k, link, kind, id, state: loading | ok | error, items, playlist, error, mode, p }
let ytKey = 0;
async function openYT(prefill) {
  $('#ytQuality2').value = S.ytQuality;
  $('#ytWhereSel').value = S.ytWhere;
  try { $('#ytWhere').textContent = `Downloads are saved to: ${(await api.yt.folder()).path}`; } catch {}
  if (prefill) ytAddLinks(prefill);
  renderYtList(); renderYtJobs();
  if (!openYtWindow()) openModal('#ytModal');           // fallback: inside the main window
  setTimeout(() => { try { (ytWin && !ytWin.closed ? ytWin : window).focus(); } catch {} $('#ytInput').focus(); }, 80);
}
// ---- the YouTube window: a real window you can move anywhere (like Settings) ----
const ytDialog = document.querySelector('#ytModal .dialog');
let ytWinTimer = null;
function syncYtTheme() {
  if (!ytWin || ytWin.closed) return;
  const box = ytWin.document.getElementById('app');
  if (!box) return;
  box.className = [...$('#app').classList].filter(c => c.startsWith('theme-')).join(' ') + ' yt-window';
  box.style.setProperty('--fs', S.textSize);
  setViewClasses(box, ytWin.innerWidth, ytWin.innerHeight);
}
function ytWindowClosed() {
  clearInterval(ytWinTimer); ytWinTimer = null;
  if (ytDialog.ownerDocument !== document) $('#ytModal').appendChild(document.adoptNode(ytDialog));
  ytWin = null;
}
function closeYT() {
  if (ytWin && !ytWin.closed) ytWin.close(); else closeModals();
}
function openYtWindow() {
  if (ytWin && !ytWin.closed) { ytWin.focus(); return true; }
  const b = S.ytBounds || {};
  const w = b.w || 720, h = b.h || Math.min(720, screen.availHeight - 40);
  const x = b.x ?? Math.max(0, Math.round(window.screenX + (window.outerWidth - w) / 2));
  const y = b.y ?? (window.screenY + 50);
  const win = window.open('', 'apYouTube', `width=${w},height=${h},left=${x},top=${y}`);
  if (!win) return false;
  ytWin = win;
  const d = win.document;
  d.open();
  d.write(`<!DOCTYPE html><html><head><meta charset="UTF-8"><title>Add from YouTube — BK Audio Player</title>
    <link rel="stylesheet" href="${new URL('styles.css', location.href).href}"></head>
    <body><div id="app" class="yt-window"></div></body></html>`);
  d.close();
  d.getElementById('app').appendChild(d.adoptNode(ytDialog));
  stickAdd(win, 'apYouTube');
  syncYtTheme();
  win.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') win.close();
    if ((isMac ? e.metaKey : e.ctrlKey) && e.key === 'Enter') { e.preventDefault(); ytAddAll(); }
  });
  // paste or drop links anywhere in this window
  let pasteSeenHere = 0;
  d.addEventListener('paste', (e) => {
    if (e.target.closest?.('input, textarea, select')) return;
    pasteSeenHere = Date.now();
    const txt = e.clipboardData?.getData('text') || '';
    if (parseYouTube(txt).length) { e.preventDefault(); ytAddLinks(txt); }
  });
  // Ctrl+V outside the text box: some systems send no paste event then, so read the clipboard ourselves
  win.addEventListener('keydown', (e) => {
    if (!((isMac ? e.metaKey : e.ctrlKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 'v')) return;
    if (e.target.closest?.('input, textarea, select, [contenteditable]')) return;
    const t0 = Date.now();
    setTimeout(async () => {
      if (pasteSeenHere >= t0) return;
      try { const txt = await api.clipboardText(); if (parseYouTube(txt).length) ytAddLinks(txt); } catch {}
    }, 150);
  });
  d.addEventListener('dragover', (e) => { e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; });
  d.addEventListener('drop', (e) => {
    e.preventDefault();
    const txt = (e.dataTransfer.getData('text/uri-list') || '') + '\n' + (e.dataTransfer.getData('text/plain') || '');
    if (parseYouTube(txt).length) ytAddLinks(txt); else toast('Drop YouTube links here');
  });
  const remember = () => {
    try {
      if (win.outerWidth > 100 && win.outerHeight > 100) {
        const b = { x: win.screenX, y: win.screenY, w: win.outerWidth, h: win.outerHeight };
        if (!sameBounds(b, S.ytBounds)) { S.ytBounds = b; save(); }
      }
    } catch {}
  };
  win.addEventListener('resize', debounce(remember, 400));
  win.addEventListener('resize', () => setViewClasses(d.getElementById('app'), win.innerWidth, win.innerHeight));
  win.addEventListener('beforeunload', () => { remember(); ytWindowClosed(); });
  ytWinTimer = setInterval(() => { if (win.closed) ytWindowClosed(); else remember(); }, 1500);
  return true;
}
$('#ytCancelBtn').addEventListener('click', (e) => { e.stopPropagation(); closeYT(); });
ytDialog.querySelector('.dlg-hdr [data-close]')?.addEventListener('click', () => closeYT());

// ---- status: what is being downloaded / saved, and how it went ----
const ytJobList = [];   // { id, title, mode: download | save, state: waiting | saving | done | error, pct, file, error }
const ytBtnTitle = document.getElementById('ytBtn').title;
let ytToolState = null; // { pct } while the YouTube tool is being fetched (first time only)
function ytJob(id) { return ytJobList.find(j => j.id === id && j.state !== 'done' && j.state !== 'error'); }
function renderYtJobs() {
  // the number of downloads waiting / running, on the YouTube button (they go on after the window is closed)
  const busy = ytJobList.filter(j => j.state === 'waiting' || j.state === 'saving').length;
  const ytb = document.getElementById('ytBtn');
  if (ytb) { if (busy) { ytb.dataset.busy = String(busy); ytb.title = `Add from YouTube — ${busy} download${busy === 1 ? '' : 's'} waiting or running`; } else if (ytb.dataset.busy) { delete ytb.dataset.busy; ytb.title = ytBtnTitle; } }
  const box = $('#ytStatusBox'); if (!box) return;
  const show = ytJobList.length || ytToolState;
  box.hidden = !show;
  if (!show) return;
  const n = (st) => ytJobList.filter(j => j.state === st).length;
  const active = n('waiting') + n('saving');
  $('#ytStatusTitle').textContent = 'Status · ' + [active && `${active} in progress`, n('done') && `${n('done')} saved`, n('error') && `${n('error')} failed`].filter(Boolean).join(', ');
  const fmtName = S.ytQuality === 'original' ? 'M4A' : 'MP3';
  const rows = [];
  if (ytToolState) rows.push(`<div class="yt-job tool"><span class="ic">◌</span><div class="t"><div>Getting the YouTube tool (first time only)</div><div class="sub">${ytToolState.pct || 0}%</div></div><div class="bar"><i style="width:${ytToolState.pct || 0}%"></i></div></div>`);
  for (const j of ytJobList.slice().reverse()) {
    const ic = { waiting: '…', saving: '◌', done: '✓', error: '✕' }[j.state];
    const sub = j.state === 'waiting' ? 'Waiting…'
      : j.state === 'saving' ? `Saving as ${fmtName}… ${j.pct || 0}%`
      : j.state === 'done' ? `Saved — ${j.file ? j.file.split(/[\\/]/).pop() : ''}${j.mode === 'download' ? ' (in the queue)' : ''}`
      : `Not saved: ${j.error || 'failed'}`;
    rows.push(`<div class="yt-job ${j.state}" title="${esc(j.file || '')}"><span class="ic">${ic}</span><div class="t"><div>${esc(j.title || 'YouTube video')}</div><div class="sub">${esc(sub)}</div></div><div class="bar"><i style="width:${j.pct || 0}%"></i></div></div>`);
  }
  $('#ytJobs').innerHTML = rows.join('');
}
$('#ytClearDone').onclick = () => { for (let i = ytJobList.length - 1; i >= 0; i--) if (ytJobList[i].state === 'done' || ytJobList[i].state === 'error') ytJobList.splice(i, 1); renderYtJobs(); };
$('#ytOpenFolder').onclick = () => api.yt.openFolder();
const openYouTubeBox = () => openYT();
function ytAddLinks(text) {
  const links = parseYouTube(text);
  let added = 0;
  for (const l of links) {
    if (ytRows.some(r => r.kind === l.kind && r.id === l.id)) continue;
    const link = l.kind === 'video' ? ytWatch(l.id) : l.kind === 'chlive' ? l.id : 'https://www.youtube.com/playlist?list=' + l.id;
    const row = { k: ++ytKey, link, kind: l.kind, id: l.id, state: 'loading', items: [], mode: S.ytMode };
    // a channel's live page: the video it streams live now, remembered with the channel (a new broadcast is followed)
    const ask = l.kind === 'chlive'
      ? api.yt.liveNow(l.id).then((v) => {
        if (!v || !v.id || (!v.live && !v.upcoming)) return { items: [], error: (v && v.error) || 'The channel is not live now' };
        const item = { id: v.id, title: v.title, channel: v.channel, live: !!v.live, upcoming: !!v.upcoming, duration: 0 };
        if (v.live) { rememberYt({ ...item, ch: l.id }); save(); }
        return { items: [item], error: '' };       // (a stream "coming soon": the row says it has not started yet)
      })
      : l.kind === 'video' ? api.yt.video(l.id) : api.yt.playlist(l.id);
    row.p = ask.then((r) => {
      const items = ((r && r.items) || []).filter(v => !v.unavailable);
      const playable = items.filter(v => !v.upcoming);       // live streams on air play (Stream only)
      if (!items.length) { row.state = 'error'; row.error = (r && r.error) || 'Could not read this link'; }
      else if (!playable.length) { row.state = 'error'; row.error = 'This live stream has not started yet'; }
      else { row.state = 'ok'; row.items = playable; row.playlist = l.kind === 'list' ? ((r && r.playlist) || 'YouTube playlist') : ''; }
    }).catch(() => { row.state = 'error'; row.error = 'Could not read this link'; }).finally(renderYtList);
    ytRows.push(row); added++;
  }
  if (links.length && !added) toast('Already in the list');
  else if (!links.length && String(text || '').trim()) toast('That doesn\'t look like a YouTube link');
  renderYtList();
  return added;
}
const ytVideosIn = (r) => (r.state === 'ok' ? r.items.length : r.state === 'loading' ? 1 : 0);
function renderYtList() {
  const el = $('#ytList'); if (!el) return;
  if (!ytRows.length) {
    el.innerHTML = `<div class="empty">Paste one or more YouTube links above and press <b>Add</b>.<br>Keep pasting to add more — videos, Shorts and whole playlists.</div>`;
  } else {
    el.innerHTML = ytRows.map((r) => {
      const thumbId = r.kind === 'video' ? r.id : (r.items[0] && r.items[0].id);
      const first = r.items[0];
      const title = r.state === 'ok' ? (r.playlist || (first && first.title) || r.link) : r.link.replace(/^https?:\/\/(www\.)?/, '');
      const sub = r.state === 'loading' ? 'Reading the link…' : r.state === 'error' ? r.error
        : r.playlist ? `Playlist · ${r.items.length} video${r.items.length === 1 ? '' : 's'}`
        : [(first && first.channel) || 'YouTube video', first && first.duration ? fmtTime(first.duration) : ''].filter(Boolean).join(' · ');
      return `<div class="yt-row ${r.state}" data-k="${r.k}" title="${esc(r.link)}">
        <span class="thumb">${thumbId ? `<img src="https://i.ytimg.com/vi/${esc(thumbId)}/mqdefault.jpg" alt="">` : ''}${r.playlist ? '<span class="tdur">☰ ' + r.items.length + '</span>' : ''}</span>
        <div class="t"><div>${esc(title)}</div><div class="sub">${esc(sub)}</div></div>
        ${r.state === 'error' ? '' : `<span class="seg yt-seg">${[['stream', 'Stream'], ['download', 'Download'], ['save', 'Save only']].map(([m, l]) => `<button data-m="${m}" class="${r.mode === m ? 'on' : ''}">${l}</button>`).join('')}</span>`}
        <button class="icon-btn small" data-act="rm" title="Remove from the list">${icon('x')}</button>
      </div>`;
    }).join('');
  }
  const ok = ytRows.filter(r => r.state !== 'error');
  const vids = ok.reduce((n, r) => n + ytVideosIn(r), 0);
  const loading = ytRows.some(r => r.state === 'loading');
  const nDl = ok.filter(r => r.mode === 'download').length, nSv = ok.filter(r => r.mode === 'save').length, nSt = ok.length - nDl - nSv;
  $('#ytCount').textContent = !ytRows.length ? 'No videos yet'
    : `${ytRows.length} link${ytRows.length === 1 ? '' : 's'} · ${vids} video${vids === 1 ? '' : 's'}${loading ? ' (reading…)' : ''}` +
      (ok.length ? ' · ' + [`${nSt} stream`, `${nDl} download`, nSv && `${nSv} save only`].filter(Boolean).join(', ') : '');
  $('#ytSetAll').querySelectorAll('button').forEach(b => b.classList.toggle('on', ok.length > 0 && ok.every(r => r.mode === b.dataset.m)));
  const go = $('#ytGoBtn');
  go.disabled = !ok.length;
  const qv = ok.filter(r => r.mode !== 'save').reduce((n, r) => n + ytVideosIn(r), 0), sv = vids - qv;
  const vs = (n) => `${n} video${n === 1 ? '' : 's'}`;
  go.textContent = !ok.length ? 'Add to queue' : !sv ? `Add ${vs(qv)} to the queue` : !qv ? `Save ${vs(sv)}` : `Add ${qv} to the queue · save ${sv}`;
  const cancel = $('#ytCancelBtn'); if (cancel) cancel.textContent = ytRows.length ? 'Cancel' : 'Close';
}
async function ytAddAll() {
  if (!ytRows.some(r => r.state !== 'error')) { toast('Add a YouTube link first'); return; }
  const go = $('#ytGoBtn');
  if (ytRows.some(r => r.state === 'loading')) { go.textContent = 'Reading links…'; go.disabled = true; await Promise.all(ytRows.map(r => r.p)); }
  const rows = ytRows.filter(r => r.state === 'ok');
  if (!rows.length) { renderYtList(); toast('None of those links could be read'); return; }
  S.ytWhere = $('#ytWhereSel').value;
  let at = S.ytWhere === 'next' ? (S.current >= 0 ? S.current + 1 : S.queue.length) : S.queue.length;
  const toSave = [];
  let nStream = 0, nDl = 0, nSave = 0, nAlready = 0;
  let nLive = 0;
  for (const r of rows) for (const v of r.items) ytPinned.add(v.id);   // a long playlist: its first titles are not pushed out by its last
  for (const r of rows) {
    r.items.forEach(rememberYt);
    let tracks = r.items.map(v => ytTrackOf(v.id));
    // a live stream never ends: it can only be streamed (with Download or Save only it goes in the queue to stream)
    const live = r.mode === 'stream' ? [] : tracks.filter(isLive);
    if (live.length) { nLive += live.length; tracks = tracks.filter(t => !isLive(t)); }
    if (r.mode === 'save') {                             // saved in the folder only
      toSave.push(...tracks); nSave += tracks.length;
      if (!live.length) continue;
      tracks = live;
    }
    const { fresh, already } = splitNew(r.mode === 'save' ? tracks : [...tracks, ...live]);   // videos already in the queue aren't added twice
    nAlready += already.length;
    S.queue.splice(at, 0, ...fresh);
    if (S.current >= at && S.current !== -1) S.current += fresh.length;
    at += fresh.length;
    if (r.mode === 'download') { toSave.push(...tracks); nDl += fresh.filter(t => !isLive(t)).length; nStream += fresh.filter(isLive).length; } else nStream += fresh.length;
  }
  ytRows.length = 0;
  renderQueue(); save();
  // downloads: keep the window open so their status can be followed; only streaming: close it
  if (toSave.length) {
    const inQueue = new Set(S.queue.filter(isYt).map(t => t.yt));
    for (const t of toSave) if (!ytJob(t.yt)) ytJobList.push({ id: t.yt, title: t.name || (S.ytInfo[t.yt] && S.ytInfo[t.yt].t) || 'YouTube video', mode: inQueue.has(t.yt) ? 'download' : 'save', state: 'waiting', pct: 0 });
    renderYtList(); renderYtJobs();
  } else closeYT();
  ytPinned.clear();
  const fmtName = S.ytQuality === 'original' ? 'M4A' : 'MP3';
  toast([nStream && `${nStream} streaming`, nDl && `${nDl} downloading as ${fmtName}`].filter(Boolean).join(' · ') + ((nStream || nDl) ? ' — added to the queue' : '') +
    (nSave ? `${(nStream || nDl) ? ' · ' : ''}saving ${nSave} as ${fmtName} to your folder` : '') +
    (nAlready ? `${(nStream || nDl || nSave) ? ' · ' : ''}${nAlready === 1 ? '1 video was' : nAlready + ' videos were'} already in the queue` : '') +
    (nLive ? ` · a live stream can only be streamed, not saved` : ''));
  if (toSave.length) saveYouTube(toSave);   // they can already play (streamed) while the MP3 is being saved
}
$('#ytBtn').onclick = () => openYT();
// right-click → "Paste YouTube links" in the YouTube window (outside the text box)
api.yt.onPaste((txt) => ytAddLinks(txt));
$('#ytAddLinkBtn').onclick = () => { const v = $('#ytInput').value; ytAddLinks(v); if (parseYouTube(v).length) $('#ytInput').value = ''; $('#ytInput').focus(); };
$('#ytInput').addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); ytAddAll(); return; }
  if (e.key === 'Enter') { e.preventDefault(); $('#ytAddLinkBtn').click(); }
});
// pasting into the box adds the links straight away (many at once is fine)
$('#ytInput').addEventListener('paste', (e) => {
  const txt = e.clipboardData?.getData('text') || '';
  if (parseYouTube(txt).length) { e.preventDefault(); e.stopPropagation(); ytAddLinks(txt); $('#ytInput').value = ''; }
});
$('#ytList').addEventListener('error', (e) => { if (e.target.tagName === 'IMG') e.target.classList.add('bad'); }, true);
$('#ytList').addEventListener('click', (e) => {
  const rowEl = e.target.closest('.yt-row'); if (!rowEl) return;
  const i = ytRows.findIndex(r => r.k === +rowEl.dataset.k); if (i < 0) return;
  const b = e.target.closest('button');
  if (b && b.dataset.act === 'rm') { ytRows.splice(i, 1); renderYtList(); return; }
  if (b && b.dataset.m) { ytRows[i].mode = b.dataset.m; renderYtList(); }
});
$('#ytSetAll').addEventListener('click', (e) => {
  const b = e.target.closest('button[data-m]'); if (!b) return;
  S.ytMode = b.dataset.m; ytRows.forEach(r => { r.mode = S.ytMode; }); renderYtList(); save();
});
$('#ytClearList').onclick = () => { ytRows.length = 0; renderYtList(); };
$('#ytGoBtn').onclick = ytAddAll;
$('#ytWhereSel').addEventListener('change', (e) => { S.ytWhere = e.target.value; save(); });
$('#ytQuality2').addEventListener('change', (e) => { S.ytQuality = e.target.value; $('#ytQualitySet').value = S.ytQuality; save(); });
$('#ytQualitySet').addEventListener('change', (e) => { S.ytQuality = e.target.value; $('#ytQuality2').value = S.ytQuality; save(); });

// ---- Ctrl+V anywhere in the player (not while typing in a box) ----
let pasteSeen = 0;
document.addEventListener('paste', (e) => {
  if (e.target.closest?.('input, textarea, select, [contenteditable]')) return;
  pasteSeen = Date.now();
  const txt = e.clipboardData?.getData('text') || '';
  if (!parseYouTube(txt).length) return;
  e.preventDefault();
  if (!$('#ytModal').hidden) ytAddLinks(txt); else openYT(txt);
});
document.addEventListener('keydown', (e) => {
  if (!((isMac ? e.metaKey : e.ctrlKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 'v')) return;
  if (e.target.closest?.('input, textarea, select, [contenteditable]')) return;
  const t0 = Date.now();
  // some systems send no paste event outside text boxes: read the clipboard ourselves then
  setTimeout(async () => {
    if (pasteSeen >= t0) return;
    try { const txt = await navigator.clipboard.readText(); if (parseYouTube(txt).length) { if (!$('#ytModal').hidden) ytAddLinks(txt); else openYT(txt); } } catch {}
  }, 150);
});

// ---- playing ----
let ytHintTimer = null;
function ytWaitHint(t) {
  clearTimeout(ytHintTimer);
  ytHintTimer = setTimeout(() => {
    if (S.queue[S.current] === t && audio.readyState < 2 && !audio.error) toast('Getting the sound from YouTube…');
  }, 1500);
}
audio.addEventListener('playing', () => { const t = S.queue[S.current]; if (t && t.yt) { t._retried = false; if (ytState.get(t.yt)?.error) setYtState(t.yt, null); } });
async function ytPlayError(t, attempt, wanted = true) {
  errorRun++;
  const r = await api.yt.prepare(t.yt);
  if (attempt !== playbackAttempt || S.queue[S.current] !== t) return;
  // the same address was already tried again a few times; now once more with a fresh address
  if (r && r.ok && !t._retried) { t._retried = true; playIndex(S.current, { autoplay: wanted }); return; }
  const why = (r && (r.failed || r.error)) || 'the sound stream stopped';
  setYtState(t.yt, { error: why });
  if (!wanted) { toast(`Couldn't open “${t.name || 'YouTube video'}”: ${why} — press Play to try again`); errorRun = 0; return; }
  t.failAt = Date.now();
  if (!errorGoesOn(t)) { errorStuck(`Couldn't play “${t.name || 'YouTube video'}”: ${why}`); return; }
  toast(`Couldn't play “${t.name || 'YouTube video'}”: ${why} — skipping`);
  scheduleErrorSkip(attempt, 1500);
}

// ---- saving the sound as MP3 ----
async function saveYouTube(tracks) {
  const liveSkipped = tracks.some(isLive);              // a live stream never ends: it can only be streamed
  const ids = [...new Set(tracks.filter(t => isYt(t) && !isLive(t)).map(t => t.yt))];
  if (!ids.length) { if (liveSkipped) toast('A live stream can only be streamed, not saved'); return; }
  let ok = 0, lastName = '', firstErr = '';
  const savedFiles = [];
  await Promise.all(ids.map(async (id) => {            // the app downloads them one after another
    setYtState(id, { saving: 0 });
    let job = ytJob(id);
    if (!job) { job = { id, title: (S.ytInfo[id] && S.ytInfo[id].t) || 'YouTube video', mode: 'download', state: 'waiting', pct: 0 }; ytJobList.push(job); }
    renderYtJobs();
    const r = await api.yt.save(id, S.ytQuality);
    if (r && r.track) { job.state = 'done'; job.pct = 100; job.file = r.file; } else { job.state = 'error'; job.error = (r && r.error) || 'failed'; }
    renderYtJobs();
    if (r && r.track) { ok++; lastName = r.file.split(/[\\/]/).pop(); setYtState(id, null); replaceYt(id, r.track); savedFiles.push(r.file); }
    else { const why = (r && r.error) || 'failed'; firstErr = firstErr || why; setYtState(id, { error: 'not saved: ' + why }); }
  }));
  if (ok) {
    const f = await api.yt.folder();
    let added = false;
    if (S.ytAddLib && !S.folders.some(x => x.path === f.path)) { addFolders([f.path]); added = true; }
    else { const lib = S.folders.find(x => x.path === f.path); if (lib && !lib.scanning) scan(lib); }
    toast((ok === 1 ? `Saved “${lastName}”` : `Saved ${ok} files`) + ` in ${folderName(f.path)}` + (added ? ' (folder added to the library)' : '') + (firstErr ? ` — ${ids.length - ok} failed` : ''));
    // Settings › YouTube › also on a NAS: copy / move them there now (or when it can be reached again)
    if (savedFiles.length) api.yt.toNas(savedFiles);
  } else if (firstErr) toast(`Couldn't save: ${firstErr}`);
}
// queue entry i becomes track nt (a moved file, a saved YouTube song): what only the queue entry knows stays —
// that it is a scheduled song (sched), its live channel (ch) — and so does its place in the selection, the shuffle
// round and an interrupted schedule (they hold the entry itself)
function swapQueueEntry(i, nt) {
  const old = S.queue[i];
  const e = { ...nt, ...(old.sched ? { sched: old.sched } : {}), ...(old.ch && !nt.ch ? { ch: old.ch } : {}) };
  for (const k of ['cut', 'waitAfter', 'waitUntil', 'waitNext', 'stopAfter', 'playAt', 'endAt', 'atPass', 'gapFill', 'waitFill', 'ff']) if (old[k] !== undefined) e[k] = old[k];   // (its timing stays)
  S.queue[i] = e;
  if (cutFor === old) cutFor = e;
  if (cutting === old) cutting = e;
  if (gapAfter === old) gapAfter = e;
  if (stood === old) stood = e;
  if (gapWall === old) { gapWall = e; if (gapThen) gapThen = () => atWaitOver(e); }
  gfSwap(old, e);
  if (plogCur && plogCur.t === old) plogCur.t = e;
  if (qSel.delete(old)) qSel.add(e);
  if (shuffleDone.delete(old)) shuffleDone.add(e);
  S.shuffleHistory = S.shuffleHistory.map(x => (x === old ? e : x));
  if (schedRun && schedRun.interrupted === old) schedRun.interrupted = e;
}
// a YouTube song moved to the NAS folder (Settings › YouTube): the queue, favourites, history follow it
async function fileMoved(from, to) {
  const [nt] = await api.tracksFromPaths([to]).catch(() => []);
  if (!nt) return;
  S.queue.forEach((t, i) => { if (t.path === from) swapQueueEntry(i, nt); });
  for (const t of [...S.favs, ...S.recent.map(r => r.track), ...Object.values(S.counts).map(c => c.track)]) if (t && t.path === from) Object.assign(t, nt);
  if (S.counts[from]) { S.counts[to] = S.counts[from]; delete S.counts[from]; }
  if (S.resume[from] !== undefined) { S.resume[to] = S.resume[from]; delete S.resume[from]; }
  if (favSet.delete(from)) favSet.add(to);
  if (durations.has(from)) durations.set(to, durations.get(from));
  if (cueTrack && cueTrack.path === from) cueTrack = { ...nt };
  renderQueue(); refreshLists(); save();
  if (S.queue[S.current]?.path === to) showNowPlaying();
}
// copied / moved to the NAS folder, or waiting for it: say so, and show the songs there in the library
function nasDone(r) {
  if (r.folder && (r.copied || r.moved)) {
    const norm = (p) => { const s = String(p).replace(/[\\/]+$/, ''); return isMac ? s : s.toLowerCase(); };
    const lib = S.folders.find(f => norm(r.folder) === norm(f.path) || norm(r.folder).startsWith(norm(f.path) + (isMac ? '/' : '\\')));
    if (lib) { if (!lib.scanning) scan(lib); }
    else if (r.moved && S.ytAddLib) addFolders([r.folder]);     // the songs left the save folder: keep them in the library
  }
  const n = r.copied + r.moved, where = r.folder ? folderName(r.folder) : 'the NAS';
  const verb = r.moved && !r.copied ? 'Moved' : !r.moved ? 'Copied' : 'Copied / moved';
  const parts = [];
  if (n) parts.push(n === 1 ? `${verb} “${(r.last || '').split(/[\\/]/).pop()}” to ${where}` : `${verb} ${n} songs to ${where}`);
  if (r.waiting && (r.announce || n)) parts.push(`${r.waiting === 1 ? '1 song waits' : r.waiting + ' songs wait'} for ${where} and ${r.waiting === 1 ? 'goes' : 'go'} there by itself when it can be reached`);
  if (r.failed) parts.push(`${r.failed === 1 ? '1 song' : r.failed + ' songs'} couldn't be copied to ${where}`);
  if (parts.length) toast(parts.join(' · '));
  ytNas.waiting = r.waitingNow || 0; showYtNas();
}
// a saved YouTube song becomes the MP3 file in the queue (the playing one keeps playing)
function replaceYt(id, track) {
  const old = ytWatch(id);
  if (S.resume[old]) { S.resume[track.path] = S.resume[old]; delete S.resume[old]; }
  if (S.ytInfo[id]?.d && !durations.has(track.path)) durations.set(track.path, S.ytInfo[id].d);
  S.queue.forEach((t, i) => { if (t.yt === id) swapQueueEntry(i, track); });
  renderQueue(); save();
  if (S.queue[S.current]?.path === track.path) { showNowPlaying(); updateMini?.(true); }
}

// ---- progress from the app: the YouTube tool download, MP3 saving ----
let toolToastAt = 0;
api.yt.onProgress((ev) => {
  if (ev.kind === 'moved') { fileMoved(ev.from, ev.to); return; }
  if (ev.kind === 'nas') { nasDone(ev); return; }
  if (ev.kind === 'tool') {
    ytToolState = ev.done ? null : { pct: ev.pct || 0 }; renderYtJobs();
    if (ev.done) toast('YouTube tool ready');
    else if (Date.now() - toolToastAt > 700) { toolToastAt = Date.now(); toast(`Getting the YouTube tool (first time only)… ${ev.pct}%`); }
  } else if (ev.kind === 'save' && ev.id && !ev.done && !ev.error) {
    setYtState(ev.id, { saving: ev.pct || 0 });
    const job = ytJob(ev.id); if (job) { job.state = 'saving'; job.pct = ev.pct || 0; renderYtJobs(); }
    if (!S.queue.some(t => t.yt === ev.id) && Date.now() - toolToastAt > 700) {   // "Save only": nothing in the queue shows it
      toolToastAt = Date.now();
      toast(`Saving “${(S.ytInfo[ev.id] && S.ytInfo[ev.id].t) || 'YouTube video'}”… ${ev.pct || 0}%`);
    }
  }
});

// ---- Settings › YouTube ----
async function refreshYtSettings() {
  try {
    const f = await api.yt.folder();
    $('#ytFolderPath').textContent = f.path;
    $('#ytAddLibSet').checked = S.ytAddLib;
    $('#ytQualitySet').value = S.ytQuality;
    refreshYtNas();
    renderYtChannels();
    const i = await api.yt.tool();
    $('#ytToolInfo').textContent = i.installed ? (i.version ? 'version ' + i.version : 'ready') : 'downloads the first time you add a YouTube link';
  } catch {}
}
$('#ytFolderChoose').onclick = async () => { const r = await api.yt.chooseFolder(); if (r && r.error) toast(r.error); else if (r) refreshYtSettings(); };
// ---- Settings › YouTube › YouTube live channels: kept by the channel's live page (…/channel/UC…/live) — they play
// what the channel streams live now. Also in the library ("YouTube live"), on the phone and in the Scheduler. ----
let ytChEditing = '';                 // the channel being renamed (its live page)
function renderYtChannels() {
  const el = $('#ytChList'); if (!el) return;
  const list = S.ytChannels || [];
  el.innerHTML = list.length ? list.map((c, i) => `
    <div class="yt-ch" data-url="${esc(c.url)}">
      <i class="yt-ch-ic">${svg('yt')}</i>
      ${ytChEditing === c.url
        ? `<input class="yt-ch-rename" maxlength="80" value="${esc(c.name || '')}" spellcheck="false"><button data-act="save" class="primary">Save</button><button data-act="cancel">Cancel</button>`
        : `<div class="t"><div>${esc(c.name || channelLabel(c.url))}</div><div class="sub">${esc(c.url)}</div></div>
      <button class="icon-btn small" data-act="up" title="Move up" ${i ? '' : 'disabled'}>${icon('up')}</button>
      <button class="icon-btn small" data-act="rename" title="Rename">${icon('edit')}</button>
      <button class="icon-btn small" data-act="rm" title="Remove">${icon('x')}</button>`}
    </div>`).join('') : '<div class="set-note yt-ch-note">No live channels yet — paste a channel’s live page below.</div>';
  const inp = el.querySelector('.yt-ch-rename'); if (inp) { inp.focus(); inp.select(); }
}
function ytChannelsChanged() {
  save(); renderYtChannels(); renderFolders(); fillSchedLiveChannels();
  if (S.scope?.coll === 'live') renderResults();
}
// add a channel (or, with old, rename / change one); with no name the channel's own name comes from YouTube
async function saveYtChannel(url, name, old) {
  const link = liveLinkOf(url);
  if (!link) return { ok: false, error: 'Paste a channel’s live page: youtube.com/channel/UC…/live or youtube.com/@name/live' };
  const list = (S.ytChannels || []).filter(c => c.url !== old);
  if (list.some(c => c.url === link)) return { ok: false, error: 'That channel is already in the list' };
  name = String(name || '').replace(/\s+/g, ' ').trim().slice(0, 80);
  let live = null;
  if (!name || !old) { try { live = await api.yt.liveNow(link); } catch (e) { live = { error: String(e?.message || e) }; } }
  if (!name) name = (live && live.channel) || channelLabel(link);
  const at = old ? (S.ytChannels || []).findIndex(c => c.url === old) : -1;
  list.splice(at >= 0 ? at : list.length, 0, { url: link, name });
  S.ytChannels = list; ytChannelsChanged();
  const msg = old ? `Saved “${name}”` : `Added the live channel “${name}”` + (live && live.live ? ' — live now' : live && live.upcoming ? ' — a live stream is coming' : ' — not live now; it plays when the channel is live');
  toast(msg);
  return { ok: true, msg, item: { url: link, name }, live: !!(live && live.live) };
}
function removeYtChannel(url) {
  const c = (S.ytChannels || []).find(x => x.url === url); if (!c) return false;
  S.ytChannels = S.ytChannels.filter(x => x.url !== url); ytChannelsChanged();
  toast(`Removed the live channel “${c.name || channelLabel(url)}”`);
  return true;
}
$('#ytChAdd').onclick = async () => {
  const url = $('#ytChUrl').value.trim(), name = $('#ytChName').value.trim();
  if (!url) { toast('Paste the channel’s live page (youtube.com/channel/UC…/live)'); return; }
  if (!liveLinkOf(url)) { toast('That is not a channel’s live page — it looks like youtube.com/channel/UC…/live or youtube.com/@name/live'); return; }
  const b = $('#ytChAdd'); b.disabled = true; b.textContent = 'Reading…';
  let r; try { r = await saveYtChannel(url, name); } finally { b.disabled = false; b.textContent = 'Add'; }
  if (r && r.ok) { $('#ytChUrl').value = ''; $('#ytChName').value = ''; } else if (r) toast(r.error);
};
for (const id of ['#ytChUrl', '#ytChName']) $(id).addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); $('#ytChAdd').click(); } });
$('#ytChList').addEventListener('click', async (e) => {
  const b = e.target.closest('[data-act]'), row = e.target.closest('.yt-ch'); if (!b || !row) return;
  const url = row.dataset.url, list = S.ytChannels || [], i = list.findIndex(x => x.url === url); if (i < 0) return;
  const c = list[i];
  if (b.dataset.act === 'up' && i > 0) { [list[i - 1], list[i]] = [list[i], list[i - 1]]; ytChannelsChanged(); }
  if (b.dataset.act === 'rename') { ytChEditing = url; renderYtChannels(); }
  if (b.dataset.act === 'cancel') { ytChEditing = ''; renderYtChannels(); }
  if (b.dataset.act === 'save') {
    const name = row.querySelector('.yt-ch-rename').value.trim();
    ytChEditing = '';
    if (name && name !== c.name) await saveYtChannel(url, name, url); else renderYtChannels();
  }
  if (b.dataset.act === 'rm' && await api.confirm({ message: `Remove the live channel “${c.name || channelLabel(url)}”?`, detail: 'Schedules and playlists that play it keep it.', ok: 'Remove' })) removeYtChannel(url);
});
$('#ytChList').addEventListener('keydown', (e) => {
  if (!e.target.classList.contains('yt-ch-rename')) return;
  if (e.key === 'Enter') { e.preventDefault(); e.target.closest('.yt-ch').querySelector('[data-act="save"]').click(); }
  if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); ytChEditing = ''; renderYtChannels(); }
});
// ---- Settings › YouTube › also on a NAS (or another folder): each download is copied / moved there ----
let ytNas = { mode: 'off', folder: '', waiting: 0 };
function showYtNas() {
  const { mode, folder, waiting } = ytNas;
  $('#ytNasMode').value = mode;
  $('#ytNasBox').hidden = mode === 'off';
  $('#ytNasLabel').textContent = mode === 'move' ? 'Move to this folder' : 'Copy to this folder';
  $('#ytNasPath').textContent = folder || 'Not chosen yet';
  $('#ytNasNow').textContent = mode === 'move' ? 'Move the songs already saved' : 'Copy the songs already saved';
  const what = mode === 'move'
    ? 'Each download is moved to this folder when it has finished, so it no longer takes space here. The queue, favourites and playlists follow the song.'
    : 'Each download is copied to this folder when it has finished, and stays in the save folder too.';
  $('#ytNasNote').textContent = what + ' When the NAS or network drive can’t be reached, songs wait in the save folder and go over by themselves when it is back.';
  $('#ytNasWaiting').textContent = waiting ? `Waiting for the folder now: ${waiting === 1 ? '1 song' : waiting + ' songs'}.` : '';
  $('#ytNasWaiting').hidden = !waiting;
}
async function refreshYtNas() { try { ytNas = await api.yt.nas(); showYtNas(); } catch {} }
async function setYtNas(mode, folder) {
  const r = await api.yt.nasSet(mode, folder);
  if (r.error) { toast(r.error); showYtNas(); return false; }
  ytNas = r; showYtNas();
  toast(r.mode === 'off' ? 'YouTube downloads stay in the save folder only'
    : `Each new YouTube download will be ${r.mode === 'copy' ? 'copied' : 'moved'} to ${folderName(r.folder)}`);
  return true;
}
async function chooseYtNasFolder(mode) {
  const f = await api.yt.nasChoose();
  if (!f) return false;
  return setYtNas(mode, f);
}
$('#ytNasMode').addEventListener('change', async (e) => {
  const mode = e.target.value;
  if (mode !== 'off' && !ytNas.folder) {            // first time: choose the folder first
    if (!(await chooseYtNasFolder(mode))) showYtNas();
    return;
  }
  await setYtNas(mode);
});
$('#ytNasChoose').onclick = () => chooseYtNasFolder(ytNas.mode !== 'off' ? ytNas.mode : 'copy');
$('#ytNasNow').onclick = async () => {
  const r = await api.yt.nasNow();
  if (r.error) return toast(r.error);
  if (!r.count) return toast('There are no songs in the YouTube save folder');
  toast(`${r.mode === 'copy' ? 'Copying' : 'Moving'} ${r.count === 1 ? '1 song' : r.count + ' songs'} to ${folderName(r.folder)}…`);
};
$('#ytFolderOpen').onclick = () => api.yt.openFolder();
$('#ytAddLibSet').addEventListener('change', (e) => {
  S.ytAddLib = e.target.checked; save();
  toast(S.ytAddLib ? 'The save folder is added to the library' : 'The save folder is not added to the library');
});
$('#ytUpdateBtn').onclick = async () => {
  $('#ytToolInfo').textContent = 'updating…';
  const r = await api.yt.update();
  if (r && r.error) toast(`Couldn't update the YouTube tool: ${r.error}`);
  else toast('YouTube tool is up to date');
  refreshYtSettings();
};

// ================= SCHEDULER: SONGS AT SET TIMES (as in the Raspberry Pi player) =================
// scheduler.js (main process) says when; this plays them. On the player's own card: the music fades out
// (fade-out length), the scheduled songs are put in the queue right after the playing song (amber) and play;
// each leaves the queue when it has played (or is skipped); then what the schedule says: back to the interrupted
// song (from where it was), the next song in the queue, or stop. Music that wasn't playing isn't started.
// On another card: the songs play there (their own player), alongside the music.
function isMainCard(card) {
  if (!card || card === 'main') return true;
  return card === S.outputDeviceId || card === sinkNow.out;
}
const deviceLabel = (id) => (devList.find(d => d.id === id) || {}).label || '';
// endAt (ms, optional): the scheduled songs stop then — e.g. a YouTube live 07:00 – 08:30 (Scheduler › until)
const hhmm = (ms) => clockFmt(ms);
// starts still to come: a schedule sent early (“fade out … s before”) waiting for its fade or its time, or one waiting
// for a YouTube live to start — { id, name, time, key ('YYYY-MM-DD HH:MM'; '' for Run now), startAt, timer, … }
const schedHeld = new Set();
let schedLiveWaitMs = 30000;
function schedCancelHeld(h) { h.cancelled = true; clearTimeout(h.timer); schedHeld.delete(h); if (h.soft) audio.loop = wantLoop(); }
// ---- “after the playing song” (item.soft): its time has come, and it waits for the song on the player's card to end —
// for at most soft minutes (−1: however long it is). The song ends (or Next is pressed): it starts (songEnded, next).
// Nothing plays any more, the minutes are over, or a live stream plays: it starts as any other schedule does
const schedSoft = () => { for (const h of schedHeld) if (h.soft && !h.cancelled) return h; return null; };
function schedSoftWait(item, tracks, label, endAt, h) {
  if (!item.soft || item.meta?.finish || !item.meta?.counted || !isMainCard(item.card) || h.softOver) return false;
  const cur = S.queue[S.current], now = Date.now();
  const on = !!cur && !cur.sched && !isLive(cur) && !!audio.getAttribute('src') && !audio.paused && !audio.ended;
  if (!on || schedRun || gapUntil > now || (fading && !fadeThen)) { h.softOver = true; return false; }
  if (!h.soft) {
    h.soft = { item, tracks, label, endAt, until: item.soft > 0 ? now + item.soft * 60000 : Infinity };
    audio.loop = wantLoop();
    toast(`Scheduled ${label}: “${h.name}” plays after this song`);
    api.rec.log(`⌛  “${h.name}” (${label}) waits for the playing song to end: “${cur.name}”${item.soft > 0 ? ` — ${item.soft} minutes at most` : ''}`);
    if (typeof tlSoon === 'function') tlSoon();
    schedShowNow();
  }
  if (endAt && now >= endAt) { schedCancelHeld(h); toast(`Schedule “${h.name}”: its end time came before the song was over`); api.rec.log(`·  “${h.name}” (${label}) — not played: its end time came while it waited for the song to end`); schedShowNow(); return true; }
  if (now >= h.soft.until) { h.softOver = true; api.rec.log(`·  “${h.name}” (${label}) has waited ${item.soft} minutes: it cuts in now`); return false; }
  clearTimeout(h.timer);
  h.timer = setTimeout(() => schedStart(item, tracks, label, endAt), 500);
  return true;
}
// the song it waited for is over (t)
function schedSoftGo(h, t) {
  clearTimeout(h.timer); h.softOver = true;
  if (plogCur && !(t && t.sched)) plogClose(audio.ended ? 'played to the end' : 'Next');
  if (t && S.resume[t.path] !== undefined) delete S.resume[t.path];
  const { item, tracks, label, endAt } = h.soft;
  schedStart(item, tracks, label, endAt, { t, stop: S.stopEach || !!(t && t.stopAfter) });
}
async function schedulePlay(item, paths, label = '', endAt = 0) {
  paths = paths || [];
  let h = item.held;      // (the same one at every try)
  if (!h) {
    h = item.held = { id: item.id, name: item.name || 'Scheduled songs', time: label, finish: !!item.meta?.finish, key: item.meta?.key || '', startAt: +item.meta?.startAt || 0 };
    for (const o of schedHeld) if (o.id === h.id && o.live) schedCancelHeld(o);    // (a new time of it: the older wait is over)
    schedHeld.add(h);
  }
  // a channel's live page (…/live): what it streams live now. Not live yet: asked again every 30 s until the end
  // time (or for half an hour) — the music meanwhile goes on
  const found = {};
  for (const url of paths.filter(p => LIVE_PAGE_RE.test(p))) {
    let v = null;
    try { v = await api.yt.liveNow(url); } catch (e) { v = { error: e.message }; }
    if (h.cancelled) return;                      // (skipped, switched off or stopped meanwhile)
    if (v && v.id && v.live) { found[url] = v; continue; }
    return schedLiveWait(item, paths, label, endAt, url, (v && (v.upcoming ? 'the live stream has not started yet' : v.error)) || 'not live');
  }
  const others = paths.filter(p => !found[p]);
  const loaded = others.length ? (await api.tracksFromPaths(others).catch(() => [])).map(ytFill) : [];
  if (h.cancelled) return;
  // (in their places among the songs)
  const tracks = [];
  for (const p of paths) {
    const v = found[p];
    if (v) { rememberYt({ id: v.id, title: v.title, channel: v.channel, live: true, ch: p }); tracks.push({ ...ytTrackOf(v.id), ch: p }); continue; }
    const yt = /[?&]v=([\w-]{11})|youtu\.be\/([\w-]{11})/.exec(p);
    const t = loaded.find(x => x.path === p || (yt && x.yt === (yt[1] || yt[2])));
    if (t) tracks.push(t);
  }
  h.live = false;
  return schedStart(item, tracks.length ? tracks : loaded, label, endAt);
}
// a channel not live yet at the start time: again in 30 s, until the end time (or half an hour)
function schedLiveWait(item, paths, label, endAt, url, why) {
  const h = item.held, first = !h.until;        // the message is shown once, not at every try
  const until = h.until = endAt || h.until || Date.now() + 30 * 60000;
  h.live = true;
  const title = item.name || 'YouTube live';
  if (Date.now() + 30000 >= until) {
    schedCancelHeld(h);
    toast(`Schedule “${title}”: the YouTube live did not start before its end time`);
    schedShowNow();
    return;
  }
  if (first) toast(`Schedule “${title}”: ${why} — trying again every 30 seconds until ${hhmm(until)}`);
  clearTimeout(h.timer);
  h.timer = setTimeout(() => { schedulePlay(item, paths, label, endAt).catch(() => {}); }, schedLiveWaitMs);
  schedShowNow();
}
// ended: the song it waited for has just ended — { t: the song, stop: the music would have stopped after it }
function schedStart(item, tracks, label, endAt, ended = null) {
  const title = item.name || (tracks[0] && tracks[0].name) || 'Scheduled songs';
  const h = item.held || (item.held = {});
  if (h.cancelled) return;
  if (!tracks.length) { schedHeld.delete(h); toast(`Schedule “${title}”: none of its songs were found`); return; }
  const meta = item.meta || {}, atTime = meta.finish ? `to end at ${label}` : label;
  // “fade the playing song out … s before the time”: the schedule comes early (meta.startAt: its time, meta.pre:
  // the seconds). Until the fade is due — or while there is nothing to fade out (nothing plays, another sound
  // card) — it waits here; its songs start at the time itself
  const startAt = +meta.startAt || 0, preS = +meta.pre || 0;
  const lead = startAt ? startAt - Date.now() : 0;
  if (lead > 250 && !(schedRun && isMainCard(item.card))) {
    const on = isMainCard(item.card) && !!audio.getAttribute('src') && !audio.paused && !audio.ended;
    const wait = on ? lead - preS * 1000 : lead;
    if (wait > 60) {
      clearTimeout(h.timer);
      h.timer = setTimeout(() => schedStart(item, tracks, label, endAt), Math.min(wait, 500));
      if (!h.waiting) { h.waiting = true; schedShowNow(); }
      return;
    }
  }
  if (!ended && schedSoftWait(item, tracks, label, endAt, h)) return;
  if (schedHeld.delete(h)) schedShowNow();
  if (!isMainCard(item.card)) return schedAlongside(item, tracks, label, title, endAt);
  let run = schedRun;
  const runId = run ? run.id : ++schedN;
  // (end: each schedule's songs stop at its own end time, also when another one follows them in the queue)
  const entries = tracks.map(t => ({ ...t, sched: { run: runId, id: item.id, name: title, time: label, rel: (meta.rels || {})[t.path] || '', counted: !!meta.counted, ...(endAt ? { end: endAt } : {}), ...(preS ? { pre: preS } : {}), ...(meta.finish ? { finish: true } : {}) } }));
  const tally = { id: item.id, name: title, time: label, played: 0, notPlayed: 0, from: Date.now(), key: meta.key || '', startAt };
  if (run) {      // another schedule while scheduled songs play: its songs follow them
    const last = Math.max(...S.queue.map((t, k) => (t.sched && t.sched.run === run.id ? k : -1)));
    S.queue.splice(last + 1, 0, ...entries);
    run.tallies.push(tally);
    schedEndArm(run);
    renderQueue(); toast(`Scheduled ${atTime}: “${title}” plays after the scheduled songs${endAt ? ` (until ${atClock(endAt)})` : ''}`);
    return;
  }
  if (fading && fadeThen && fadeThen.back) fadeThen.back();      // (a set time came just now: that song plays right after the scheduled ones)
  const cur = S.queue[S.current];
  const playing = !ended && !!audio.getAttribute('src') && !audio.paused;
  const stopping = sleepStopping && fading;     // (“stop at” or the sleep timer is fading it out: it stays stopped after)
  // in a wait between songs the music is on its way: it goes on after the schedule. What waits — the next song (got
  // ready, not started) or the folder — hasn't played yet: the scheduled songs go in before it, and it follows them
  const waiting = gapUntil > Date.now();
  const waitE = !waiting ? null : S.queue.includes(gapWall) ? gapWall : gapNow() ? gapBase.e : S.current >= 0 ? cur : isFolderEntry(S.queue[S.selected]) ? S.queue[S.selected] : null;
  run = schedRun = {
    id: runId, after: ['resume', 'next', 'stop'].includes(item.after) ? item.after : 'resume',
    interrupted: waitE || cur || null, position: waitE ? 0 : audio.currentTime || 0, wasPlaying: (playing && !stopping) || waiting,
    at: waitE ? S.queue.indexOf(waitE) : S.current >= 0 ? S.current + 1 : 0, waited: !!waitE,
    tallies: [tally],
  };
  // (after the song it waited for: that one is over, so “back to the interrupted song” is the next one — with Loop one, itself)
  if (ended) Object.assign(run, { position: 0, wasPlaying: !ended.stop, after: run.after === 'resume' && S.loopMode !== 'one' ? 'next' : run.after, over: ended.t || null });
  S.queue.splice(run.at, 0, ...entries);
  if (waitE) { if (S.current >= run.at) S.current += entries.length; if (S.selected >= run.at) S.selected += entries.length; }
  renderQueue(); schedShowNow();
  const fadeMs = playing && startAt ? startAt - Date.now() : 0;      // (> 0: the music fades out until its time)
  toast(fadeMs > 250 ? `Scheduled ${atTime}: “${title}” — the music fades out for ${Math.round(fadeMs / 1000)} s${endAt ? `, it plays until ${atClock(endAt)}` : ''}`
    : `Scheduled ${atTime}: “${title}”${endAt ? ` until ${atClock(endAt)}` : ''}`);
  // the end time: the scheduled songs stop (a live stream would play on), then what the schedule says
  schedEndArm(run);
  const go = () => {
    if (schedRun !== run || run.begun) return;
    run.begun = true; clearTimeout(run.preT);
    const first = S.queue.find(t => t.sched && t.sched.run === run.id);
    if (first) playIndex(S.queue.indexOf(first), { sched: true });
    else schedAdvance({ all: true, how: 'ended: its songs were taken out of the queue', why: 'taken out of the queue' });
  };
  // fading out before its time: the fade ends at the time. The song ends in its fade, or is paused: its songs still
  // start at the time. The fade was stopped (Play pressed): the usual short fade at the time
  const begin = () => {
    if (schedRun !== run || run.begun) return;
    clearTimeout(run.preT);
    const ms = startAt - Date.now(), on = !!audio.getAttribute('src') && !audio.paused && !audio.ended;
    if (ms > 250) {
      if (audio.ended && run.after === 'resume' && S.loopMode !== 'one') run.after = 'next';      // (the song ended meanwhile: it has finished)
      if (on) { fadeOut(ms / 1000, begin); if (!run.begun) run.preT = setTimeout(begin, startAt - Date.now() + 400); }
      else run.preT = setTimeout(begin, Math.min(ms, 500));
      return;
    }
    if (on && !fading) fadeOut(Math.max(0.05, S.fadeLen), go); else { cancelFade(); go(); }
  };
  go.starts = begin.starts = true;      // (a fade that leads to a start: “stop at” lets it run — stopAtTick)
  run.go = go; run.begin = begin;
  if (fadeMs > 250) begin();
  else if (playing) fadeOut(Math.max(0.05, S.fadeLen), go); else go();
}
let schedEndTimer = null;
// the next end time among the run's songs
function schedEndArm(run) {
  clearTimeout(schedEndTimer);
  if (schedRun !== run) return;
  const ends = runSongs(run).map(t => t.sched.end).filter(Boolean);
  if (ends.length) schedEndTimer = setTimeout(() => schedEndDue(run), Math.max(0, Math.min(...ends) - Date.now()));
}
function schedEndDue(run) {
  if (schedRun !== run) return;
  const songs = runSongs(run), out = songs.filter(t => t.sched.end && t.sched.end <= Date.now());
  if (!out.length) return schedEndArm(run);
  const at = atClock(out[0].sched.end), how = `stopped at its end time ${at}`;
  toast(`Schedule “${out[0].sched.name}” ended at ${at}`);
  if (out.length === songs.length) return schedAdvance({ all: true, how, why: 'its end time came' });
  // another schedule's songs are still to come: only these leave
  const cur = S.queue[S.current], sel = S.queue[S.selected], gone = new Set(out), left = songs.filter(t => !gone.has(t));
  for (const t of out) schedSongLeft(t, 'its end time came');
  const over = run.tallies.filter(x => out.some(t => ofTally(t, x)) && !left.some(t => ofTally(t, x)));
  for (const x of over) api.sched.report({ kind: 'end', id: x.id, name: x.name, time: x.time, how, then: 'the next scheduled songs', played: x.played, skipped: x.notPlayed, from: x.from, to: Date.now() }).catch(() => {});
  run.tallies = run.tallies.filter(x => !over.includes(x));
  S.queue = S.queue.filter(t => t === cur || !gone.has(t));
  S.current = cur ? S.queue.indexOf(cur) : -1;
  S.selected = sel ? S.queue.indexOf(sel) : -1;
  if (gone.has(cur)) playIndex(S.queue.indexOf(left[0]), { sched: true });
  else { renderQueue(); schedShowNow(); }
  schedEndArm(run);
}
const ofTally = (t, x) => t.sched.id === x.id && t.sched.time === x.time;
// a time sent early that is skipped or switched off before it comes: “coming up” no longer lists it (or says
// skipped). The main process takes it back (and writes the history): here it stops waiting, and its songs leave
function schedTakeBack() {
  const gone = (x) => x.startAt > Date.now() && x.key && !schedSoonList.some(s => !s.skipped && s.id === x.id && `${s.date} ${s.time}` === x.key);
  const names = [];
  for (const h of schedHeld) if (gone(h)) { names.push(h.name); schedCancelHeld(h); }
  const run = schedRun, out = run ? run.tallies.filter(gone) : [];
  if (out.length) { names.push(...out.map(x => x.name)); schedDrop(run, out); }
  if (!names.length) return;
  toast(`Schedule “${[...new Set(names)].join('”, “')}” does not play: skipped or switched off before its time`);
  schedShowNow();
}
// those schedules leave the run; nothing left of it: the run is over, and the music (fading out for it) goes on
function schedDrop(run, out) {
  const songs = runSongs(run), gone = new Set(songs.filter(t => out.some(x => ofTally(t, x))));
  for (const t of gone) t.sched.reported = true;      // (not for the log: the main process has written it)
  run.tallies = run.tallies.filter(x => !out.includes(x));
  const cur = S.queue[S.current], sel = S.queue[S.selected];
  S.queue = S.queue.filter(t => t === cur || !gone.has(t));
  S.current = cur ? S.queue.indexOf(cur) : -1;
  S.selected = sel ? S.queue.indexOf(sel) : -1;
  if (gone.has(cur)) return schedAdvance({ all: !run.tallies.length });      // (it was playing already)
  if (!run.tallies.length) {
    schedRun = null; clearTimeout(run.preT); clearTimeout(schedEndTimer);
    if (fading && (fadeThen === run.begin || fadeThen === run.go)) cancelFade();
    renderQueue(); save();
    if (audio.ended && cur) songEnded();      // (the song ran out in the fade: the queue goes on)
    return;
  }
  schedEndArm(run);
  renderQueue();
}
// deleted or switched off meanwhile: what still waits to start (a YouTube live, another sound card) is dropped
async function schedDropGone() {
  if (!schedHeld.size && !alongWaiting.length) return;
  const r = await api.sched.list().catch(() => null); if (!r || !r.ok) return;
  const gone = (id, key) => { const it = r.items.find(x => x.id === id); return !it || (!!key && (!r.on || !it.enabled || !Days.entry(it, key.slice(11), key.slice(0, 10)))); };
  for (const h of schedHeld) if (gone(h.id, h.key)) schedCancelHeld(h);
  for (let i = alongWaiting.length - 1; i >= 0; i--) if (gone(alongWaiting[i].item.id, alongWaiting[i].item.meta?.key || '')) alongWaiting.splice(i, 1);
  schedShowNow();
}
// before any song starts: a scheduled song that was playing leaves the queue; picking a song that isn't part of
// the scheduled run ends the run (its waiting songs leave the queue too)
function schedBeforePlay(i, fromSched) {
  const run = schedRun, target = S.queue[i], prev = S.queue[S.current];
  const other = run && !fromSched && !(target && target.sched && target.sched.run === run.id);
  if (prev && prev.sched && prev !== target) {
    schedSongLeft(prev, other ? 'another song was chosen' : schedWhyNext || 'another scheduled song was chosen');
    dropEntry(S.queue.indexOf(prev));
  }
  if (other) {
    for (const x of runSongs(run)) schedSongLeft(x, 'another song was chosen');
    schedRunEnded(run, 'ended — another song was chosen', `“${target ? target.name : ''}”`);
    const c = S.queue[S.current];
    S.queue = S.queue.filter(t => !(t.sched && t.sched.run === run.id));
    schedRun = null;
    S.current = c ? S.queue.indexOf(c) : -1;
  }
  return S.queue.indexOf(target);
}
// a scheduled song finished (or Next): the next one, or what the schedule says
function schedAdvance({ all = false, how = '', why = '' } = {}) {
  const run = schedRun, cur = S.queue[S.current];
  const rest = run ? S.queue.filter(t => t.sched && t.sched.run === run.id && t !== cur) : [];
  let lost = false, moved = false;
  if (rest.length && !all) { playIndex(S.queue.indexOf(rest[0]), { sched: true }); return; }
  // (the log: the song playing, the songs that didn't get their turn, and how it ended)
  if (cur && cur.sched) schedSongLeft(cur, why || schedWhyNext || 'ended by hand');
  for (const x of rest) schedSongLeft(x, why || 'the schedule was ended');
  if (run) {
    // (what follows, as below: worked out on the queue without the scheduled songs)
    const left = S.queue.filter(t => !(t.sched && t.sched.run === run.id) && t !== cur);
    const back = run.interrupted && left.includes(run.interrupted) ? run.interrupted : null;
    // the next song: in a wait, the one that was waiting; else what follows the interrupted song — worked out as at
    // the end of any song (shuffle, loop, a folder's next song); none: the end of the queue
    // (it waited for a set time, and that song was moved meanwhile: it keeps its time, and the queue goes on)
    if (run.waited && back && back.playAt > Date.now() + 1500) { const q0 = S.queue; S.queue = left; try { moved = !atTurn(left.indexOf(back)); } finally { S.queue = q0; } }
    // (songs were put between the scheduled ones and the song it goes back to — “Play next” while they played: the
    // queue goes on from there, and that song follows them)
    if (back && !moved && !S.shuffle && S.loopMode !== 'one') {
      const p = S.queue.findIndex(t => t.sched && t.sched.run === run.id), k = p < 0 ? -1 : S.queue.slice(0, p).filter(t => left.includes(t)).length;
      if (k >= 0 && left.slice(k, Math.max(k, left.indexOf(back))).some(t => atBehind(t) && !t.missing)) moved = true;
    }
    lost = !!run.interrupted && (!back || moved);
    if (run.waited && back && !moved) run.nextE = back;
    else if (lost) {      // (the interrupted song was removed meanwhile: what follows the place where the scheduled songs stand)
      const q0 = S.queue, c0 = S.current, p = q0.findIndex(t => t.sched && t.sched.run === run.id);
      S.queue = left; S.current = (p < 0 ? Math.min(run.at, left.length) : p) - 1;
      try { const j = nextIndex(true); run.nextE = j >= 0 ? left[j] : atWaited(); } catch { run.nextE = null; } finally { S.queue = q0; S.current = c0; }
    } else if (back) {
      const q0 = S.queue, c0 = S.current;
      S.queue = left; S.current = left.indexOf(back);
      try { const j = nextIndex(true); run.nextE = j >= 0 ? left[j] : atWaited(); } catch { run.nextE = null; } finally { S.queue = q0; S.current = c0; }
    } else run.nextE = left[Math.min(run.at, left.length - 1)] || null;
    const nx = run.nextE;
    const still = run.wasPlaying ? '' : ' (not started: the music wasn’t playing)';
    schedRunEnded(run, how || (all ? 'ended by hand' : 'finished'),
      run.after === 'resume' && back && !moved ? `back to “${back.name}”${still}` : (run.after === 'next' || (run.after === 'resume' && lost)) && nx ? `the next song “${nx.name}”${still}` : back && !moved ? `stopped at “${back.name}”` : 'stopped');
  }
  // the run is over: its songs leave the queue (with “Remove played”, the song before them that had ended, too)
  S.queue = S.queue.filter(t => !(t.sched && run && t.sched.run === run.id) && !(run && run.over === t && S.removePlayed && S.loopMode !== 'one'));
  if (cur && cur.sched && S.queue.includes(cur)) S.queue.splice(S.queue.indexOf(cur), 1);
  schedRun = null;
  S.current = -1; S.shuffleHistory = []; qSel.clear(); S.selected = -1;
  schedInternal = true;
  try {
    stop(true);
    const back = run && !moved && run.interrupted && S.queue.includes(run.interrupted) ? S.queue.indexOf(run.interrupted) : -1;
    const nextAt = run && run.nextE ? S.queue.indexOf(run.nextE) : -1;
    const after = run ? run.after : 'stop';
    const goesOn = nextAt >= 0 && (after === 'next' || (after === 'resume' && lost));
    // (its set time came while the scheduled songs played: it starts as at its time, and others that are due follow it)
    const dueE = S.queue[after === 'resume' && back >= 0 ? back : goesOn ? nextAt : -1];
    if (dueE && dueE.playAt && dueE.playAt <= Date.now() && !dueE.missing) atCheck(dueE);
    else if (after === 'resume' && back >= 0) playIndex(back, { startAt: run.position, sched: true, autoplay: run.wasPlaying, lazy: !run.wasPlaying });
    else if (goesOn) playIndex(nextAt, { sched: true, autoplay: run.wasPlaying, lazy: !run.wasPlaying });
    else if (back >= 0) playIndex(back, { startAt: run.position, sched: true, autoplay: false, lazy: true });
    else if (lost && nextAt >= 0) playIndex(nextAt, { sched: true, autoplay: false, lazy: true });      // (then stop: Play goes on with it)
    else showNowPlaying();
    // (the queue had ended — or the default folder was about to play when the schedule came)
    if (run && after === 'stop') fillStop();
    else if (run && (fillReady() || gfTrail()) && (fillWait || (run.wasPlaying && !(after === 'resume' && back >= 0) && !goesOn))) setTimeout(fillStart, 0);
  } finally { schedInternal = false; }
  renderQueue(); save(); schedShowNow();
}
// ---- the schedule log: what really played (schedule-log.js writes it; Scheduler › History shows it) ----
// A scheduled song counts as played when it played to its end or more than half of it (a live stream: always);
// otherwise it was skipped (with why), or not reached (the schedule ended before its turn). A folder's song that
// didn't play is not counted as played, so it comes another time.
let schedWhyNext = '';
audio.addEventListener('playing', () => { const c = S.queue[S.current]; if (c && c.sched && !c.sched.from) c.sched.from = Date.now(); });
audio.addEventListener('timeupdate', () => { const c = S.queue[S.current]; if (c && c.sched) { c.sched.pos = audio.currentTime || 0; if (isFinite(audio.duration)) c.sched.dur = audio.duration; } });
function schedSongLeft(t, why = '', outcome = '') {
  const m = t && t.sched; if (!m || m.reported) return;
  m.reported = true;
  const now = Date.now(), live = isLive(t);
  const secs = m.from ? (live ? (now - m.from) / 1000 : m.pos || 0) : 0, dur = live ? 0 : m.dur || 0;
  const ended = dur && secs >= dur - 1.5;
  if (!outcome) outcome = !m.from ? 'notReached' : live || ended || (dur && secs >= dur / 2) ? 'played' : 'skipped';
  const run = schedRun && schedRun.id === m.run ? schedRun : null;
  const tally = run && run.tallies.find(x => x.id === m.id && x.time === m.time);
  if (tally) { if (outcome === 'played') tally.played++; else tally.notPlayed++; }
  api.sched.report({ kind: 'song', id: m.id, name: m.name, time: m.time, title: t.name || '', outcome,
    why: outcome === 'played' ? (ended || live ? '' : `more than half played — ${why}`) : outcome === 'notReached' ? why : why,
    from: m.from || 0, to: m.from ? now : 0, secs, dur, rel: m.rel || '', counted: !!m.counted }).catch(() => {});
}
function schedRunEnded(run, how, then) {
  if (!run || run.logged) return;
  run.logged = true;
  for (const x of run.tallies || []) api.sched.report({ kind: 'end', id: x.id, name: x.name, time: x.time, how, then, played: x.played, skipped: x.notPlayed, from: x.from, to: Date.now() }).catch(() => {});
}

// ---- right-click a scheduled song: this song, this time's scheduled songs, and the schedule itself ----
const runSongs = (run) => (run ? S.queue.filter(x => x.sched && x.sched.run === run.id) : []);
const ymdNow = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
function schedSongMenu(e, t) {
  const run = schedRun && schedRun.id === t.sched.run ? schedRun : null;
  const songs = runSongs(run), cur = S.queue[S.current], isCur = t === cur;
  const title = t.sched.name || 'Schedule', id = t.sched.id, time = t.sched.time;
  const k0 = () => S.queue.indexOf(t);
  const back = run && run.interrupted && S.queue.includes(run.interrupted) ? run.interrupted : null;
  const afterTxt = { resume: back ? `back to “${back.name}”` : 'back to the music', next: 'the next song in the queue', stop: 'stop' };
  const setAfter = (v) => { if (!run) return; run.after = v; toast(`After “${title}” this time: ${afterTxt[v]}`); };
  const curIsNext = cur && cur.sched && songs.indexOf(t) === songs.indexOf(cur) + 1;
  showMenu(e, [
    { label: `“${title}” · ${time} · ${songs.length} song${songs.length === 1 ? '' : 's'} left`, icon: 'clock', disabled: true },
    '-',
    // this song
    !isCur && { label: 'Play this song now', icon: 'playSmall', action: () => { const k = k0(); if (k >= 0) playIndex(k, { sched: true }); } },
    !isCur && cur && cur.sched && !curIsNext && { label: 'Play it next', icon: 'playNext', action: () => { const k = k0(), c = S.queue.indexOf(S.queue[S.current]); if (k >= 0 && c >= 0) { moveInQueue(k, c + 1); } } },
    isCur ? { label: 'Skip this song (the next scheduled song)', icon: 'next', action: () => { schedWhyNext = 'skipped by hand'; try { schedAdvance(); } finally { schedWhyNext = ''; } } }
      : { label: 'Take this song out of the schedule', icon: 'x', action: () => { const k = k0(); if (k >= 0) { schedSongLeft(t, 'taken out of the schedule', 'takenOut'); S.queue.splice(k, 1); if (S.current > k) S.current--; renderQueue(); schedShowNow(); } } },
    '-',
    // this time's scheduled songs
    run && { label: `End “${title}” now — then ${afterTxt[run.after]}`, icon: 'stop', action: () => schedAdvance({ all: true, how: 'ended by hand (right-click › End now)', why: 'the schedule was ended by hand' }) },
    run && cur && cur.sched && !audio.paused && { label: 'Fade out and end it', icon: 'fade', action: () => fadeOut(Math.max(0.5, S.fadeLen), () => { if (schedRun === run) schedAdvance({ all: true, how: 'faded out and ended by hand', why: 'the schedule was ended by hand' }); }) },
    run && { label: `After it: ${afterTxt.resume}`, icon: run.after === 'resume' ? 'check' : 'dot', disabled: run.after === 'resume', action: () => setAfter('resume') },
    run && { label: `After it: ${afterTxt.next}`, icon: run.after === 'next' ? 'check' : 'dot', disabled: run.after === 'next', action: () => setAfter('next') },
    run && { label: `After it: ${afterTxt.stop}`, icon: run.after === 'stop' ? 'check' : 'dot', disabled: run.after === 'stop', action: () => setAfter('stop') },
    run && t.sched.end && { label: `Play all its songs (not stopped at ${atClock(t.sched.end)})`, icon: 'refresh', action: () => { for (const x of runSongs(run)) if (x.sched.id === id && x.sched.time === time) delete x.sched.end; schedEndArm(run); toast(`“${title}”: all its songs play`); } },
    run && songs.length > 2 && { label: 'Shuffle the songs still to come', icon: 'shuffle', action: () => schedShuffleRest(run) },
    run && { label: 'Keep its songs in the queue (as ordinary songs)', icon: 'list', action: () => schedKeepSongs(run, title) },
    '-',
    // the schedule itself
    { label: `Skip “${title}” for the rest of today`, icon: 'x', action: async () => { if (!lockOk()) return; const r = await api.sched.skip(id, ymdNow(), time, true).catch(() => null); toast(r ? (r.ok ? `“${title}”: its other times today are skipped` : r.error) : 'Could not skip it'); } },
    { label: 'Open this schedule…', icon: 'clock', action: () => openScheduleById(id) },
    { label: 'Turn this schedule off', icon: 'x', danger: true, action: async () => { if (!lockOk()) return; await api.sched.enable(id, false).catch(() => {}); toast(`“${title}” is off — it doesn’t play again until you turn it on (the songs now go on)`); schedShowNow(); } },
  ]);
}
// the scheduled songs still to come, in random order (the one playing stays)
function schedShuffleRest(run) {
  const cur = S.queue[S.current];
  const idx = S.queue.map((x, k) => (x.sched && x.sched.run === run.id && x !== cur ? k : -1)).filter(k => k >= 0);
  const rest = idx.map(k => S.queue[k]);
  for (let i = rest.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [rest[i], rest[j]] = [rest[j], rest[i]]; }
  idx.forEach((k, n) => { S.queue[k] = rest[n]; });
  renderQueue(); schedShowNow(); toast('The scheduled songs still to come: shuffled');
}
// the scheduled songs become ordinary queue songs: they stay, the music goes on through them and the queue
function schedKeepSongs(run, title) {
  schedRunEnded(run, `— its songs were kept in the queue as ordinary songs (${runSongs(run).length})`, '');
  for (const x of runSongs(run)) delete x.sched;
  if (schedRun === run) { schedRun = null; clearTimeout(schedEndTimer); }
  renderQueue(); save(); schedShowNow();
  toast(`“${title}”: its songs stay in the queue as ordinary songs`);
}
async function openScheduleById(id) {
  if (!lockOk(() => openScheduleById(id))) return;
  openScheduler();
  const r = await api.sched.list().catch(() => null);
  if (!r || !r.ok) return;
  SCHED = r; renderSchedules();
  const it = SCHED.items.find(x => x.id === id);
  if (it) editSchedule(it);
}
// Stop during scheduled songs: they leave the queue; the interrupted song is the current one again (stopped)
function cancelRun() {
  const run = schedRun; if (!run) return;
  for (const x of runSongs(run)) schedSongLeft(x, 'Stop');
  schedRunEnded(run, 'stopped (Stop)', 'stopped');
  const p = S.queue.findIndex(t => t.sched && t.sched.run === run.id);
  S.queue = S.queue.filter(t => !(t.sched && t.sched.run === run.id));
  schedRun = null;
  let back = run.interrupted ? S.queue.indexOf(run.interrupted) : -1, pos = run.position;
  // (songs were put before the one it goes back to — “Play next” while the scheduled songs played: they come first)
  if (p >= 0 && back >= p && !S.shuffle && S.loopMode !== 'one' && S.queue.slice(p, back).some(t => atBehind(t) && !t.missing)) {
    S.current = p - 1; let j = nextIndex(true); if (j < 0) j = S.queue.indexOf(atWaited());      // (they wait for a set time: that one is next)
    if (j >= 0 && j < back) { back = j; pos = 0; }
  }
  S.current = back; S.selected = -1; qSel.clear();
  if (back >= 0) playIndex(back, { startAt: pos, autoplay: false, lazy: true, sched: true }); else showNowPlaying();
  schedShowNow(); save();
}
// ---- on another sound card: its own player, alongside the music ----
let alongEndTimer = null;
// There is one player for the other sound cards. A schedule for the card already playing follows its songs; one
// for another card waits its turn (it is not played on the wrong card) and starts when that run is over.
const alongWaiting = [];
async function schedAlongside(item, tracks, label, title, endAt = 0) {
  const dev = devList.find(d => d.id === item.card);
  if (!dev) { toast(`Schedule “${title}”: its sound card is not connected`); return; }
  // (the log: each song knows its schedule; each schedule its tally)
  const meta = item.meta || {}, tally = { id: item.id, name: title, time: label, played: 0, notPlayed: 0, from: Date.now() };
  tracks = tracks.map(t => ({ ...t, asched: { id: item.id, name: title, time: label, rel: (meta.rels || {})[t.path] || '', counted: !!meta.counted, tally, ...(endAt ? { end: endAt } : {}) } }));
  if (schedAlong) {
    if (schedAlong.cardId === dev.id) { schedAlong.list.push(...tracks); schedAlong.tallies.push(tally); alongEndArm(schedAlong); schedShowNow(); return; }   // already playing there: these follow
    alongWaiting.push({ item, tracks, label, title, endAt });
    toast(`Schedule “${title}”: plays on ${dev.label} when the scheduled songs on ${schedAlong.card} are over`);
    schedShowNow(); return;
  }
  // taken at once (before waiting for the sound card), so a second schedule due in the same moment sees it
  const a = schedAlong = { name: title, time: label, finish: !!meta.finish, card: dev.label, cardId: dev.id, list: tracks.slice(), i: -1, tallies: [tally] };
  try { if (typeof schedAudio.setSinkId === 'function') await schedAudio.setSinkId(dev.id); }
  catch {
    toast(`Schedule “${title}”: its sound card is not connected`);
    if (schedAlong === a) { alongEnded(a, 'not played — its sound card is not connected', 'its sound card is not connected'); schedAlong = null; schedShowNow(); startWaitingAlong(); }
    return;
  }
  if (schedAlong !== a) return;        // stopped meanwhile
  schedAudio.volume = Math.pow(clamp(item.volume === undefined ? 80 : +item.volume, 0, 100) / 100, 2);
  schedAudio.loop = false; schedAudio.defaultPlaybackRate = schedAudio.playbackRate = 1;
  toast(`Scheduled ${meta.finish ? `to end at ${label}` : label}: “${title}” on ${dev.label}${endAt ? ` until ${atClock(endAt)}` : ''}`);
  alongEndArm(a);      // the end time: it stops there too
  alongNext();
}
// each schedule's songs on the other card stop at its own end time too
function alongEndArm(a) {
  clearTimeout(alongEndTimer);
  const ends = a.list.slice(Math.max(0, a.i)).map(t => t.asched.end).filter(Boolean);
  if (ends.length) alongEndTimer = setTimeout(() => alongEndDue(a), Math.max(0, Math.min(...ends) - Date.now()));
}
function alongEndDue(a) {
  if (schedAlong !== a) return;
  const from = Math.max(0, a.i), rest = a.list.slice(from), over = (t) => !!t.asched.end && t.asched.end <= Date.now();
  const out = rest.filter(over), stay = rest.filter(t => !over(t));
  if (!out.length) return alongEndArm(a);
  const at = atClock(out[0].asched.end), how = `stopped at its end time ${at}`;
  toast(`Schedule “${out[0].asched.name}” on ${a.card} ended at ${at}`);
  if (!stay.length) {
    alongEnded(a, how, 'its end time came');
    schedAlong = null; schedAudio.pause(); if (!unloadConverted(schedAudio)) schedAudio.removeAttribute('src');
    schedShowNow(); startWaitingAlong(); return;
  }
  // another schedule's songs follow: only these leave
  const playing = a.list[a.i];
  for (const t of out) alongSongLeft(t, 'its end time came');
  const done = a.tallies.filter(x => out.some(t => t.asched.tally === x) && !stay.some(t => t.asched.tally === x));
  for (const x of done) api.sched.report({ kind: 'end', id: x.id, name: x.name, time: x.time, how: `${how} (on ${a.card})`, then: '', played: x.played, skipped: x.notPlayed, from: x.from, to: Date.now() }).catch(() => {});
  a.tallies = a.tallies.filter(x => !done.includes(x));
  a.list = [...a.list.slice(0, from), ...stay];
  if (playing && over(playing)) { a.i--; alongNext(); } else schedShowNow();
  alongEndArm(a);
}
// the next schedule waiting for the other-card player (one whose end time has passed meanwhile is left out)
function startWaitingAlong() {
  while (alongWaiting.length && !schedAlong) {
    const w = alongWaiting.shift();
    if (w.endAt && w.endAt <= Date.now() + 30000) { toast(`Schedule “${w.title}” was not played: its end time passed while another schedule played`); continue; }
    schedAlongside(w.item, w.tracks, w.label, w.title, w.endAt);
  }
}
function alongNext() {
  const a = schedAlong; if (!a) return;
  if (a.list[a.i]) alongSongLeft(a.list[a.i], 'the next song was started');
  a.i++;
  const t = a.list[a.i];
  if (!t) { alongEnded(a, 'finished', ''); schedAudio.pause(); if (!unloadConverted(schedAudio)) schedAudio.removeAttribute('src'); schedAlong = null; schedShowNow(); startWaitingAlong(); return; }
  alongPlay(a, t);
  schedShowNow();
}
function alongPlay(a, t) {
  setSource(schedAudio, t);
  // (a file that can't play also sends “error”: that one moves on — never both, which would skip the song after it)
  schedAudio.play().catch((err) => { if (err.name !== 'NotSupportedError' && err.name !== 'AbortError') setTimeout(() => alongFailed(a, t), 300); });
}
// a song of the other card that can't play: through the converter once (as on the player's card), else the next one
function alongFailed(a, t) {
  if (schedAlong !== a || a.list[a.i] !== t) return;
  if (t && !t.yt && !isVideo(t) && !viaConverter.has(t.path) && schedAudio.error && schedAudio.error.code >= 3) { viaConverter.add(t.path); alongPlay(a, t); return; }
  alongNext();
}
schedAudio.addEventListener('ended', alongNext);
// (the log, as for the player's card)
schedAudio.addEventListener('playing', () => { const t = schedAlong && schedAlong.list[schedAlong.i]; if (t && t.asched && !t.asched.from) t.asched.from = Date.now(); });
schedAudio.addEventListener('timeupdate', () => { const t = schedAlong && schedAlong.list[schedAlong.i]; if (t && t.asched) { t.asched.pos = schedAudio.currentTime || 0; if (isFinite(schedAudio.duration)) t.asched.dur = schedAudio.duration; } });
function alongSongLeft(t, why) {
  const m = t && t.asched; if (!m || m.reported) return;
  m.reported = true;
  const now = Date.now(), live = isLive(t);
  const secs = m.from ? (live ? (now - m.from) / 1000 : m.pos || 0) : 0, dur = live ? 0 : m.dur || 0;
  const ended = dur && secs >= dur - 1.5;
  const outcome = !m.from ? 'notReached' : live || ended || (dur && secs >= dur / 2) ? 'played' : 'skipped';
  if (outcome === 'played') m.tally.played++; else m.tally.notPlayed++;
  api.sched.report({ kind: 'song', id: m.id, name: m.name, time: m.time, title: t.name || '', outcome, why: outcome === 'played' ? (ended || live ? '' : `more than half played — ${why}`) : why,
    from: m.from || 0, to: m.from ? now : 0, secs, dur, rel: m.rel || '', counted: !!m.counted }).catch(() => {});
}
function alongEnded(a, how, why) {
  if (!a || a.logged) return;
  a.logged = true;
  for (const t of a.list) alongSongLeft(t, why || 'the schedule ended');
  for (const x of a.tallies || []) api.sched.report({ kind: 'end', id: x.id, name: x.name, time: x.time, how: `${how} (on ${a.card})`, then: '', played: x.played, skipped: x.notPlayed, from: x.from, to: Date.now() }).catch(() => {});
}
schedAudio.addEventListener('error', () => { const a = schedAlong; if (a && schedAudio.getAttribute('src')) alongFailed(a, a.list[a.i]); });
// "Stop" in the Scheduler window: the scheduled songs stop now (on the player's card: what the schedule says next)
function schedStop() {
  // (and schedules still waiting for their time or for a YouTube live to start)
  for (const h of schedHeld) schedCancelHeld(h);
  alongWaiting.length = 0;
  if (schedAlong) { alongEnded(schedAlong, 'stopped (Scheduler › Stop)', 'Scheduler › Stop'); schedAlong = null; schedAudio.pause(); if (!unloadConverted(schedAudio)) schedAudio.removeAttribute('src'); }
  if (schedRun) schedAdvance({ all: true, how: 'stopped (Scheduler › Stop)', why: 'Scheduler › Stop' });
  schedShowNow();
}


// ================= TIMELINE: what plays when (the queue and the schedules) =================
// Worked out from the song playing now, the queue after it (folders in it, scheduled songs playing now) and the
// schedules of the next hours: a schedule on the player's card cuts in at its time (the song fades out), its songs
// play, then what it says (back to the song, the next song, or stop); one on another card plays alongside. Shown three
// ways (Settings › Show / hide › Timeline): A — its own window (the button beside the Scheduler), B — start times in
// the queue (and where a schedule cuts in), C — a bar of the next hour under the player. A song whose length isn't
// known yet counts as about 4 min (shown with ~).
const TL_EST = 240, TL_HOURS = 6;
let tlSched = [];                    // the schedules of the next hours (Scheduler › upcoming)
var tlData = null;                   // the last timeline worked out
async function tlRefreshSched() {
  try { tlSched = (await api.sched.upcoming(TL_HOURS)) || []; } catch {}
  tlTick(true);
}
const tlClock = (ms) => clockFmt(ms);
const tlClockS = (ms) => clockFmt(ms, true);
function tlLen(t) {
  if (isLive(t)) return { secs: Infinity, live: true };
  const d = durations.get(t.path), r = cutRule(t);
  if (d > 0) return r && d > r.secs + 1 ? { secs: r.secs, part: true } : { secs: d };
  return { secs: r ? Math.min(TL_EST, r.secs) : TL_EST, est: true };
}
// how long a schedule's songs play (its end time, if it has one, stops them)
function tlSchedLen(s) {
  if (s.timed) return { secs: s.len.secs === Infinity ? 3600 : s.len.secs, est: !!s.len.est };
  let secs = 0, est = false, live = false;
  const songs = (s.list || []).filter(x => !x.skipped);
  if (s.folder && s.folder.minutes) { secs = s.folder.secs || s.folder.minutes * 60; est = !s.folder.secs; }
  else if (songs.length) for (const x of songs) {
    // (its length: as the Scheduler measured it, or as this window knows it — by the song's path)
    const dir = s.folder && s.folder.path ? s.folder.path.replace(/[\\/]+$/, '') : '';
    const d = x.secs || durations.get(x.k) || (dir ? durations.get(dir + '\\' + x.k.replace(/\//g, '\\')) || durations.get(dir + '/' + x.k) : 0);
    if (/\/live\b|youtube\.com\/@/i.test(x.k)) live = true; else if (d > 0) secs += d; else { secs += TL_EST; est = true; }
  }
  else { secs = (s.count || 1) * TL_EST; est = true; }
  if (s.until) {
    let end = todAt(s.until, new Date(s.at));
    if (end <= s.at) end += 86400000;
    const span = (end - s.at) / 1000;
    if (live || span < secs) { secs = span; est = false; }
  } else if (live) { secs += TL_EST; est = true; }
  return { secs, est };
}
function tlFolderLen(e, from = Date.now()) {
  if (e.playUntil) { const end = puEnd(e.playUntil, from); if (end) return { secs: (end - from) / 1000 }; }
  else if (e.playFor) return { secs: e.playFor };
  const o = foOf(e);
  if (o.how === 'time') return { secs: o.min * 60, est: true };
  const each = o.cut === 'cut' ? Math.min(TL_EST, o.cutMin * 60) : TL_EST;
  if (o.how === 'all') return { secs: Math.max(1, (e.finfo && e.finfo.total ? e.finfo.total - (o.rep === 'round' ? e.finfo.played || 0 : 0) : 10)) * each, est: true };
  return { secs: o.n * each, est: true };
}
function tlSchedWords(s) {
  const f = s.folder, songs = (s.list || []).filter(x => !x.skipped);
  const what = f ? `${f.minutes ? `songs for ${f.minutes} min` : `${s.count} song${s.count === 1 ? '' : 's'}`} from “${f.name}”` : `${songs.length || s.count} song${(songs.length || s.count) === 1 ? '' : 's'}`;
  const names = (s.songs || []).slice(0, 3).join(' · ') + ((s.songs || []).length > 3 ? ` + ${(s.songs || []).length - 3} more` : '');
  return `${what}${names ? ': ' + names : ''}`;
}
function buildTimeline(hours = TL_HOURS) {
  const now = Date.now(), until = now + hours * 3600000;
  const out = [], notes = [];
  const waiting = gapUntil > now;                 // (silence between songs: the next one starts at its end)
  const playing = (!!audio.getAttribute('src') && !audio.paused) || waiting;
  const sch = tlSched.filter(s => !s.skipped && !s.allSkipped && s.at > now - 30000 && s.at < until).sort((a, b) => a.at - b.at);
  const mainS = sch.filter(s => isMainCard(s.card));
  for (const x of S.queue) if (x.playAt && x.playAt < until && !x.ff && !x.missing) mainS.push({ at: Math.max(x.playAt, now), name: x.name, after: 'next', timed: x, len: isFolderEntry(x) ? tlFolderLen(x) : tlLen(x) });
  { const h = schedSoft(); if (h) mainS.push({ at: now, name: h.name, time: h.time, after: h.soft.item.after || 'resume', soft: h.soft.until === Infinity ? -1 : Math.max(0.01, (h.soft.until - now) / 60000), list: h.soft.tracks.map(x => ({ k: x.path, name: x.name })), songs: h.soft.tracks.map(x => x.name) }); }
  mainS.sort((a, b) => a.at - b.at);
  for (const s of sch.filter(s => !isMainCard(s.card))) {
    const L = tlSchedLen(s);
    out.push({ kind: 'side', at: s.at, end: s.at + L.secs * 1000, est: L.est, name: s.name || 'Scheduled songs', sub: `${tlSchedWords(s)} — on ${deviceLabel(s.card) || 'another sound card'}, alongside the music`, s });
  }
  for (const s of tlSched.filter(s => s.skipped && s.at > now && s.at < until)) out.push({ kind: 'skip', at: s.at, end: s.at, name: s.name || 'Schedule', sub: 'skipped this time (Coming up › Skip)', s });
  let si = 0, t = now;
  const wallE = waiting && !S.shuffle && S.queue.includes(gapWall) ? gapWall : null;      // (that silence is drawn with the queue, below)
  if (waiting && !wallE) { const c = mainS[0] && mainS[0].timed && mainS[0].at > now && mainS[0].at < gapUntil - 1000 ? mainS[0].at : 0; out.push({ kind: 'wait', at: now, end: c || gapUntil, ...(gapWall ? { wall: gapWall } : gapAfter ? { wfor: gapAfter } : {}), name: gapWall ? `Silence — until “${gapWall.name}” at its set time` : gapAfter ? `Silence — waiting after “${gapAfter.name}”` : 'Silence between songs' }); t = c || gapUntil; }
  const gap = S.transition.startsWith('gap') ? +S.transition.slice(3) * 1000 : 0, lap = xfLen() * 1000;
  // (the sleep timer, or “Stop the music at a time” — whichever comes first)
  const sleepT = S.sleep && S.sleep.mode === 'time' ? S.sleep.until : 0, stopN = stopAtNext(), stopT = stopN ? stopN.at : 0;
  const sleepAt = stopT && (!sleepT || stopT < sleepT) ? stopT : sleepT;
  const sleepName = sleepAt && sleepAt === stopT ? `The music stops — set to stop at ${hmShow(stopN.c.time)}` : 'The sleep timer stops the music';
  const place = (s) => {
    const L = tlSchedLen(s), start = Math.max(t, s.at);
    out.push(s.timed ? { kind: 'timed', at: start, end: start + L.secs * 1000, est: L.est, name: s.name, sub: `set to ${s.timed.endAt ? `end at ${atLabel(s.timed.endAt)}` : `play at ${atLabel(s.timed.playAt)}`}${isFolderEntry(s.timed) ? ' · folder' : ''}`, track: s.timed, qi: S.queue.indexOf(s.timed), s }
      : { kind: 'sched', at: start, end: start + L.secs * 1000, est: L.est, name: s.name || 'Scheduled songs', sub: tlSchedWords(s), s, late: start > s.at + 30000 });
    t = start + L.secs * 1000;
  };
  // a stretch of music: schedules due in it cut in → 'done' (go on with the next) | 'stop'
  const play = (item, secs, noCut = false) => {
    let left = secs === Infinity ? until - t : secs * 1000, first = true;
    while (left > 0 && t < until) {
      if (sleepAt && sleepAt > t && sleepAt < t + left) {
        out.push({ ...item, at: t, end: sleepAt, cont: !first, cutBy: 'sleep' });
        t = sleepAt; out.push({ kind: 'stop', at: t, end: t, name: sleepName });
        return 'stop';
      }
      const s = !noCut && si < mainS.length && mainS[si].at < t + left ? mainS[si] : null;
      if (!s) { out.push({ ...item, at: t, end: t + left, cont: !first }); t += left; return 'done'; }
      // (“after the playing song”: this one plays to its end first, when that is not too long)
      if (s.soft && secs !== Infinity && (s.soft < 0 || t + left <= s.at + s.soft * 60000)) {
        out.push({ ...item, at: t, end: t + left, cont: !first }); t += left; si++; place(s);
        while (si < mainS.length && mainS[si].at <= t) place(mainS[si++]);
        if (s.after === 'stop') { out.push({ kind: 'stop', at: t, end: t, name: `The music stops — “${s.name || 'the schedule'}” says so` }); return 'stop'; }
        return 'done';
      }
      const cutAt = Math.max(t, s.at + (s.soft > 0 && secs !== Infinity ? s.soft * 60000 : 0));
      if (cutAt > t) out.push({ ...item, at: t, end: cutAt, cont: !first, cut: s });
      left -= cutAt - t; t = cutAt;
      si++; place(s);
      while (si < mainS.length && mainS[si].at <= t) place(mainS[si++]);      // (one due meanwhile follows at once)
      if (s.after === 'stop') { out.push({ kind: 'stop', at: t, end: t, name: `The music stops — “${s.name || 'the schedule'}” says so` }); return 'stop'; }
      if (s.after === 'next' || !(left > 1000)) return 'done';
      out.push({ kind: 'back', at: t, end: t, name: `Back to “${item.name}”`, sub: `${fmtTime(left / 1000)} left of it` });
      first = false;
    }
    return 'done';
  };
  // "wait after this song": silence, then the next one
  const tlWait = (tr) => {
    if (tr.stopAfter) { out.push({ kind: 'stop', at: t, end: t, name: `The music stops after “${tr.name}” (its setting)` }); return true; }
    const wl = waitLen(tr, t);                           // (until a time of day: from when the song ends, by this forecast)
    const c = wl > 0 && t < until && si < mainS.length && mainS[si].timed && mainS[si].at > t && mainS[si].at < t + wl * 1000 - 1000 ? mainS[si] : null;      // (a set time in it: that one cuts in, and the wait is over)
    if (c) { out.push({ kind: 'wait', wfor: tr, at: t, end: c.at, name: `Silence — after “${tr.name}”` }); si++; place(c); }
    else if (wl > 0 && t < until) { out.push({ kind: 'wait', wfor: tr, at: t, end: t + wl * 1000, name: `Silence — ${tr.waitUntil ? `until ${hmShow(tr.waitUntil)}` : fmtTime(wl)} after “${tr.name}”` }); t += wl * 1000; } };
  const songItem = (tr, k) => ({ kind: tr.sched ? 'schedSong' : 'song', name: tr.name || 'Song', sub: tr.fill ? `from the default folder “${folderName(fill.folder)}”` : tr.ff ? `from “${tr.ff.entry.name}”` : tr.sched ? `scheduled ${tr.sched.time} · ${tr.sched.name}` : (tr.rootName || ''), qi: k, track: tr, est: tlLen(tr).est, live: tlLen(tr).live });
  if (!playing && queueEnded) notes.push('The queue has played to its end — the times are as if you press Play now: it starts again from the top (or from the song you select).');
  else if (!playing) notes.push(audio.getAttribute('src') ? 'Paused — the times are as if you press Play now.' : 'Nothing is playing — the times are as if you press Play now. The schedules play at their times anyway.');
  if (S.shuffle) notes.push('Shuffle is on: which song comes after this one isn’t known yet, so only the schedules are shown after it.');
  let stopped = false;
  // (got ready to play at its set time: it is still to come, below)
  if (waiting && !wallE) while (si < mainS.length && mainS[si].timed && mainS[si].at <= t && mainS[si].at < gapUntil - 1000) place(mainS[si++]);      // (a set time in this wait cuts in, then the song that is ready)
  let toCome = wallE || (!playing && atTurn(S.current) ? S.queue[S.current] : null);
  const cur = (playing || !queueEnded) && !toCome && !S.queue[S.current]?.missing ? S.queue[S.current] : null;     // (the queue has ended: Play starts it again)
  let k = S.current;
  if (cur) {
    const L = tlLen(cur);
    const left = L.live ? Infinity : Math.max(0, (L.part && cutFor === cur ? cutBase : 0) + L.secs - (audio.currentTime || 0));
    const run = schedRun && cur.sched && schedRun.id === cur.sched.run ? schedRun : null;
    if (play({ ...songItem(cur, k), cur: true }, left, !!run) === 'stop') stopped = true;
    if (!stopped && !run && tlWait(cur)) stopped = true;
    // (the last song of a folder's turn: the folder's own wait / stop after it)
    if (!stopped && !run && cur.ff && !cur.ff.entry.pfOn && !S.queue.some((y, jj) => jj > k && y.ff && y.ff.g === cur.ff.g) && tlWait(cur.ff.entry)) stopped = true;
    if (L.live && !stopped) { notes.push('A live stream plays on until it is stopped.'); stopped = true; }
    if (run && !stopped) {
      for (let j = k + 1; j < S.queue.length && !stopped; j++) {
        const x = S.queue[j];
        if (!(x.sched && x.sched.run === run.id)) continue;
        if (play(songItem(x, j), tlLen(x).secs, true) === 'stop') stopped = true;
      }
      if (!stopped) {
        const back = run.interrupted && S.queue.includes(run.interrupted) ? run.interrupted : null;
        if (!run.wasPlaying || run.after === 'stop') { out.push({ kind: 'stop', at: t, end: t, name: run.wasPlaying ? 'The music stops — the schedule says so' : 'The music stays stopped (it wasn’t playing before the schedule)' }); stopped = true; }
        else if (run.after === 'resume' && back && back.playAt > t && atTurn(S.queue.indexOf(back))) { toCome = back; k = S.queue.indexOf(back) - 1; }      // (it waits for its set time again)
        else if (run.after === 'resume' && back) {
          out.push({ kind: 'back', at: t, end: t, name: `Back to “${back.name}”`, sub: `from ${fmtTime(run.position)}` });
          const bk = S.queue.indexOf(back);
          if (play(songItem(back, bk), Math.max(0, tlLen(back).secs - run.position)) === 'stop') stopped = true;
          k = bk;
        } else { const nx = S.queue.findIndex((x, j) => j >= run.at && !(x.sched && x.sched.run === run.id)); k = nx < 0 ? S.queue.length - 1 : nx - 1; if (nx >= 0 && S.queue[nx].playAt > t && atTurn(nx)) toCome = S.queue[nx]; }
      }
    }
  } else if (toCome) k = S.queue.indexOf(toCome) - 1;
  else k = Math.max(-1, (S.selected < 0 || (queueEnded && (S.selected === S.current || S.selected === queueEndSel)) ? firstToPlay() : S.selected) - 1);
  // the songs after it (not with shuffle, nor "loop one", nor "stop after each song")
  if (!stopped && S.loopMode === 'one' && cur) { notes.push('Loop one: this song plays again and again.'); stopped = true; }
  if (!stopped && S.stopEach && cur) { out.push({ kind: 'stop', at: t, end: t, name: 'Stops after this song (Stop after each song is on)' }); stopped = true; }
  if (!stopped && S.sleep && S.sleep.mode === 'end' && cur) { out.push({ kind: 'stop', at: t, end: t, name: 'The sleep timer stops the music after this song' }); stopped = true; }
  // a folder playing up to a time: the rest of its time, then what it says
  const pfE = cur && cur.ff && cur.ff.entry.pfOn && pfTimed(cur.ff.entry) ? cur.ff.entry : null;
  if (!stopped && pfE && !S.shuffle) {
    const rest = Math.max(0, pfRemain(pfE) - curLeft());
    if (rest > 1 && play({ kind: 'folder', name: pfE.name, sub: `more of its songs — it plays ${pfWords(pfE)}`, qi: S.queue.indexOf(pfE), est: true }, rest) === 'stop') stopped = true;
    if (!stopped && tlWait(pfE)) stopped = true;
    if (!stopped && foOf(pfE).then === 'stop') { out.push({ kind: 'stop', at: t, end: t, name: `The music stops after “${pfE.name}” (its option)` }); stopped = true; }
  }
  const due = (x) => x.playAt >= until || mainS.findIndex(s => s.timed === x) >= si;      // (its set time is still to come, by this forecast)
  // silence until x's set time (a schedule due before then plays), then it plays → true: the music stops there
  const hush = (x) => {
    const far = x.playAt >= until;                            // (its time is after the hours shown)
    while (si < mainS.length) {
      const s = mainS[si];
      if (sleepAt && sleepAt > t && sleepAt < s.at) { out.push({ kind: 'wait', wall: x, at: t, end: sleepAt, name: `Silence — until “${x.name}” at its set time` }, { kind: 'stop', at: sleepAt, end: sleepAt, name: sleepName }); t = sleepAt; return true; }
      if (s.at > t) out.push({ kind: 'wait', wall: x, at: t, end: s.at, name: `Silence — until “${x.name}” at its set time` });
      si++; place(s);
      if (s.timed === x) break;
      if (s.after === 'stop') { out.push({ kind: 'stop', at: t, end: t, name: `The music stops — “${s.name || 'the schedule'}” says so` }); return true; }
    }
    if (far) {
      const end = sleepAt > t && sleepAt < until ? sleepAt : until;
      if (t < end) out.push({ kind: 'wait', wall: x, at: t, end, far: true, name: `Silence — until “${x.name}” at its set time, ${atLabel(x.playAt)}` });
      if (end < until) out.push({ kind: 'stop', at: end, end, name: sleepName });
      t = end; return true;
    }
    return !!tlWait(x);
  };
  if (!stopped && !S.shuffle) {
    const curG = cur && cur.ff ? cur.ff.g : null;
    let steps = 0, wrapped = false;
    for (let j = k + 1; t < until && steps < 400; j++, steps++) {
      if (j >= S.queue.length) {
        if (S.loopMode === 'all' && S.queue.length && !wrapped) { j = -1; wrapped = true; continue; }
        // nothing is left to play, but one with a set time is still to come: music until then, or silence
        const x = S.queue.filter(y => y.playAt && !y.ff && !y.missing && due(y)).sort((a, b) => a.playAt - b.playAt)[0];
        if (x && gfBefore(x) && x.playAt - t >= GF_MIN * 1000) { if (hush(x)) { stopped = true; break; } j = S.queue.length - 1; continue; }
        // (silent until the first of them, and music before a later one)
        if (x && !fillReady() && S.queue.some(y => y !== x && y.playAt > x.playAt && !y.ff && !y.missing && due(y) && gfBefore(y))) { if (hush(x)) { stopped = true; break; } j = S.queue.length - 1; continue; }
        if (fillReady()) { const l = out[out.length - 1]; if (l && l.kind === 'wait' && l.wfor && l.end === t) { out.pop(); t = l.at; }      // (no wait after the last song: the folder plays at once)
          play({ kind: 'folder', name: `Default folder “${folderName(fill.folder)}”`, sub: 'the queue has ended: its songs play on', est: true }, Infinity); break; }
        out.push({ kind: 'end', at: t, end: t, name: 'End of the queue', ...(x ? { wall: x } : {}) }); break;
      }
      const x = S.queue[j];
      if (x.sched) continue;                                  // (scheduled songs: only while their run plays)
      // songs stand below it: silence until its time (a schedule due before then plays), then it plays
      if (x.playAt && !x.missing && !x.ff && (x === toCome || (atHeld(j) && !wrapped)) && due(x)) {
        if (hush(x)) { stopped = true; break; }
        continue;
      }
      if (x.playAt || x.missing) continue;                    // (it plays at its set time, or isn't found)
      if (x.ff && x.ff.g !== curG) continue;                  // (songs of another folder turn)
      if (pfE && x.ff && x.ff.g === curG) continue;            // (a folder playing up to a time: its time, below)
      if (wrapped && j >= Math.max(0, S.current)) { notes.push('Loop all: the queue starts again from the top.'); break; }
      const prev = j > 0 ? S.queue[j - 1] : null;
      if (gap && !(prev && waitLen(prev, t) > 0)) t += gap;
      if (lap && prev && xfFile(prev) && (isFolderEntry(x) || xfFile(x)) && !hasWait(prev) && !prev.stopAfter && !cutPart(prev)) t = Math.max(now, t - lap);      // (two songs overlap)
      if (isFolderEntry(x)) {
        const L = tlFolderLen(x, t);
        if (play({ kind: 'folder', name: x.name, sub: `folder · ${pfTimed(x) ? `plays ${pfWords(x)}` : foWords(foOf(x))}`, qi: j, track: x, est: !pfTimed(x) }, L.secs) === 'stop') { stopped = true; break; }
        if (tlWait(x)) { stopped = true; break; }
        const th = pfTimed(x) && foOf(x).then === 'again' ? 'next' : foOf(x).then;
        if (th === 'stop') { out.push({ kind: 'stop', at: t, end: t, name: `The music stops after “${x.name}” (its option)` }); stopped = true; break; }
        if (th === 'again') { notes.push(`“${x.name}” plays again and again (its option), so the queue doesn’t go on after it.`); stopped = true; break; }
        continue;
      }
      const L = tlLen(x);
      if (play(songItem(x, j), L.live ? Infinity : L.secs) === 'stop') { stopped = true; break; }
      if (tlWait(x)) { stopped = true; break; }
      if (L.live) { notes.push('A live stream plays on until it is stopped.'); stopped = true; break; }
      // the last song of the folder turn playing now: what the folder says after its songs
      if (x.ff && x.ff.g === curG && !S.queue.some((y, jj) => jj > j && y.ff && y.ff.g === curG)) {
        if (tlWait(x.ff.entry)) { stopped = true; break; }
        const th = foOf(x.ff.entry).then;
        if (th === 'stop') { out.push({ kind: 'stop', at: t, end: t, name: `The music stops after “${x.ff.entry.name}” (its option)` }); stopped = true; break; }
        if (th === 'again') { notes.push(`“${x.ff.entry.name}” plays again and again (its option).`); stopped = true; break; }
      }
    }
  }
  // schedules after the music: they play by themselves (nothing starts after them)
  while (si < mainS.length) { const s = mainS[si++]; t = Math.max(t, s.at); if (s.at >= until) break; place(s); out.push({ kind: 'stop', at: t, end: t, name: 'Then silence (no music was playing)' }); }
  out.sort((a, b) => a.at - b.at || (a.kind === 'side') - (b.kind === 'side'));
  // (nothing plays now: the silence it stands in goes on until Play)
  if (!playing) { const x = out.find(y => y.kind !== 'side' && y.kind !== 'skip'); if (x && x.kind === 'wait' && x.at < now + 1000) x.idle = true; }
  // (the silences that music fills)
  for (let i = 0; i < out.length; i++) {
    const x = out[i], l = gfLent; if (x.idle) continue;
    // (the music of a wait before a set time: as long as the wait, then silence)
    if (x.wall && x.kind === 'wait' && l && l.e === x.wall && x.wall.gapFill === undefined && !fillGaps() && l.until > x.at && l.until < x.end - 1000) { out.splice(i + 1, 0, { ...x, at: l.until, idle: true }); x.end = l.until; }
    const f = x.kind === 'wait' && !S.stopEach && x.end - x.at >= GF_MIN * 1000 ? (x.wall ? gfBefore(x.wall) : x.wfor ? gfAfter(x.wfor) : '') : '';
    if (f) { x.gf = folderName(f); x.name = `“${x.gf}” plays — ${x.name.replace(/^Silence — /, '')}`; }
  }
  return { now, until, items: out, notes, playing };
}
// worked out again every 5 s (and at once when something changes); the window, the queue and the bar follow it
let tlQueueSig = '', tlWallSig = '';
var tlStart = new Map(), tlCut = new Map();       // queue entry → its start time / the schedule that cuts into it
function tlTick(force) {
  const wantA = (tlWin && !tlWin.closed) || tlSideShown(), wantB = isShown('tlQueue'), wantC = isShown('tlBar');
  if (!wantB && tlQueueSig) { tlQueueSig = ''; tlStart.clear(); tlCut.clear(); renderQueueRows(); }   // (B switched off: the times go)
  const anyAt = S.queue.some(t => t.playAt && !t.ff);
  if (!wantA && !wantB && !wantC && !anyAt) return;
  tlData = buildTimeline();
  if (anyAt && atPlace(tlData)) { tlData = buildTimeline(); tlQueueSig = ''; renderQueue(); save(); }   // (a set time: its place in the queue)
  { // (the strips of silence before a set time)
    const w = tlData.items.filter(x => x.wall).map(x => `${S.queue.indexOf(x.wall)}@${tlClock(x.at)}-${tlClock(x.end)}~${Math.round((x.end - x.at) / 5000)}${x.gf || ''}`).join();
    if (w !== tlWallSig) { tlWallSig = w; if (wantB) tlQueueSig = ''; else renderQueueRows(); }
  }
  if (wantB) {
    tlStart.clear(); tlCut.clear();
    for (const x of tlData.items) {
      if (!x.track) continue;
      if (!tlStart.has(x.track)) tlStart.set(x.track, x.at);
      if (x.cut && !tlCut.has(x.track)) tlCut.set(x.track, { s: x.cut, at: x.end });
    }
    const qi = new Map(); S.queue.forEach((t, k) => qi.set(t, k));       // (each entry's place, looked up once)
    const sig = [...tlStart].map(([tr, at]) => `${qi.get(tr)}@${tlClock(at)}`).join(',') + '|' + [...tlCut].map(([tr, c]) => `${qi.get(tr)}:${tlClock(c.at)}`).join(',');
    if (sig !== tlQueueSig) { tlQueueSig = sig; renderQueueRows(); }
  }
  if (wantC) renderTlBar();
  if (wantA) { renderTlWin(force); renderTlSide(force); }
}
setInterval(() => tlTick(false), 5000);
setInterval(() => { if (tlWin && !tlWin.closed) tlWinClock(); tlSideClock(); }, 1000);
setInterval(tlRefreshSched, 60000);
// ---- B: in the queue — each row's start time; a schedule that cuts into a song ----
function tlRowTime(t) {
  if (!tlStart || !isShown('tlQueue')) return '';
  const at = tlStart.get(t);
  // (a set time shows itself; if a schedule playing then makes it start later, the tooltip says so)
  if (t.playAt) return `<span class="qtime set" title="${t.endAt ? `Starts at ${tlClockS(t.playAt)}, to end at ${atClock(t.endAt)}` : `Set to play at ${atClock(t.playAt)}`}${at && at - t.playAt > 60000 ? ` — about ${tlClock(at)}, right after the schedule playing then` : ''}">${tlClock(t.playAt)}</span>`;
  return at ? `<span class="qtime" title="Starts about ${tlClock(at)}">${tlClock(at)}</span>` : '<span class="qtime"></span>';
}
function tlRowCut(t) {
  if (!tlCut || !isShown('tlQueue')) return '';
  const c = tlCut.get(t);
  return c ? `<span class="qcut" title="The song fades out then and the scheduled songs play">${icon('clock')} ${tlClock(c.at)} “${esc(c.s.name || 'Schedule')}” cuts in</span>` : '';
}
// ---- C: a bar of the next hour under the player ----
function renderTlBar() {
  const bar = $('#tlBar'); if (!bar || !tlData) return;
  const from = tlData.now, span = 3600000, to = from + span;
  const pct = (ms) => ((Math.min(Math.max(ms, from), to) - from) / span * 100);
  let alt = 0;
  const blocks = tlData.items.filter(x => x.end > from && x.at < to && x.end > x.at && x.kind !== 'skip').map(x => {
    if (x.kind === 'wait' && !x.gf) return '';
    if (x.kind === 'timed') return `<i class="b-timed" style="left:${pct(x.at).toFixed(2)}%;width:${Math.max(0.3, pct(x.end) - pct(x.at)).toFixed(2)}%" title="${esc(`${tlClock(x.at)}–${tlClock(x.end)}  ${x.name} — ${x.sub}`)}"></i>`;
    const cls = x.kind === 'sched' || x.kind === 'schedSong' ? 'b-sched' : x.kind === 'side' ? 'b-side' : x.gf || x.kind === 'folder' || (x.track && x.track.ff) ? 'b-folder' : `b-song${(alt++ % 2) + 1}`;
    const tip = `${tlClock(x.at)}–${tlClock(x.end)}  ${x.name}${x.sub ? ' — ' + x.sub : ''}${x.est ? ' (about)' : ''}`;
    return `<i class="${cls}${x.cur ? ' b-cur' : ''}" style="left:${pct(x.at).toFixed(2)}%;width:${Math.max(0.3, pct(x.end) - pct(x.at)).toFixed(2)}%" title="${esc(tip)}"></i>`;
  }).join('');
  const marks = [0, 15, 30, 45, 60].map(m => `<span style="left:${m / 60 * 100}%">${m ? tlClock(from + m * 60000) : 'now'}</span>`).join('');
  const html = `<div class="tl-track">${blocks}</div><div class="tl-marks">${marks}</div>`;
  if (bar._html !== html) { bar._html = html; bar.innerHTML = html; }
}
$('#tlBar').addEventListener('click', () => openTimeline());
// ---- A: the Timeline window ----
var tlWin = null, tlWinSig = '';
const tlEl = (id) => (tlWin && !tlWin.closed ? tlWin.document.getElementById(id) : null);
function openTimeline() {
  if (tlWin && !tlWin.closed) { tlWin.focus(); return; }
  const b = S.tlBounds || {};
  const w = b.w || 460, h = b.h || 640;
  const x = b.x ?? (window.screenX + window.outerWidth - w - 40), y = b.y ?? (window.screenY + 60);
  const win = window.open('', 'apTimeline', `width=${w},height=${h},left=${x},top=${y}`);
  if (!win) return toast('Could not open the Timeline');
  tlWin = win;
  const d = win.document;
  d.open();
  d.write(`<!DOCTYPE html><html><head><meta charset="UTF-8"><title>Timeline — ${esc(windowTitle())}</title>
    <link rel="stylesheet" href="${new URL('styles.css', location.href).href}"></head>
    <body><div id="app" class="tl-window">
      <div class="tl-head"><div class="tl-now" id="tlNow"></div><div class="tl-cur" id="tlCur"></div></div>
      <div class="tl-notes" id="tlNotes"></div>
      <div class="tl-list" id="tlList"></div>
      <div class="tl-foot"><span class="sub">Lengths with ~ are not known yet (about 4 min). Schedules in amber.</span><button id="tlSched">${svg('clock')}<span>Scheduler</span></button></div>
    </div></body></html>`);
  d.close();
  syncTlTheme();
  tlEl('tlSched').onclick = () => { api.showMain(); openScheduler(); };
  stickAdd(win, 'apTimeline');
  if (window.InfoHelp) d.querySelector('.tl-head').append(InfoHelp.corner(d, 'timeline'));
  tlEl('tlList').addEventListener('dblclick', (e) => { const r = e.target.closest('[data-qi]'); if (r) { const k = +r.dataset.qi; if (S.queue[k]) playFromQueue(k); } });
  win.addEventListener('keydown', (e) => { if (e.key === 'Escape') win.close(); });
  const remember = () => { try { const nb = { x: win.screenX, y: win.screenY, w: win.outerWidth, h: win.outerHeight }; if (!sameBounds(nb, S.tlBounds)) { S.tlBounds = nb; save(); } } catch {} };
  win.addEventListener('resize', debounce(remember, 400));
  win.addEventListener('beforeunload', () => { remember(); tlWin = null; tlWinSig = ''; });
  tlWinSig = '';
  tlRefreshSched();
}
function syncTlTheme() {
  const box = tlEl('app'); if (!box) return;
  box.className = [...$('#app').classList].filter(c => c.startsWith('theme-')).join(' ') + ' tl-window';
  box.style.setProperty('--fs', S.textSize);
}
function tlWinClock() {
  const n = tlEl('tlNow'), c = tlEl('tlCur'); if (!n || !c) return;
  [n.innerHTML, c.innerHTML] = tlClockHtml(S.queue[S.current]);
}
// D: the Timeline panel on the right of the main window
function tlSideShown() { return !!S.show && S.show.tlSide !== false && !!S.layout.tlSide && !stacked; }
var tlSideSig = '';
function applyTlSide() {
  const app = $('#app'), can = (!S.show || S.show.tlSide !== false) && !stacked;
  app.classList.toggle('tl-side-on', can && !!S.layout.tlSide);
  app.classList.toggle('tl-side-off', can && !S.layout.tlSide);
  $('#tlSide').style.flexBasis = `${clamp(S.layout.tlW || 340, 240, 700)}px`;
  const cb = $('#pTimeline'); if (cb) cb.checked = !!S.layout.tlSide && (!S.show || S.show.tlSide !== false);
  if (tlSideShown()) { tlSideSig = ''; setTimeout(() => tlTick(true), 0); }
}
function setTlSide(on) { S.layout.tlSide = !!on; applyTlSide(); fitControls(); save(); }
$('#tlArrow').onclick = (e) => { e.stopPropagation(); setTlSide(false); };
$('#tlTab').onclick = () => setTlSide(true);
$('#tlsWin').onclick = () => openTimeline();
$('#tlsSched').onclick = () => openScheduler();
$('#tlsList').addEventListener('dblclick', (e) => { const r = e.target.closest('[data-qi]'); if (r) { const k = +r.dataset.qi; if (S.queue[k]) playFromQueue(k); } });
dragSplitter($('#tlSplitter'), (ev) => {
  const r = split.getBoundingClientRect();
  S.layout.tlW = Math.round(clamp(r.right - ev.clientX, 240, Math.min(700, r.width - 520)));
  $('#tlSide').style.flexBasis = S.layout.tlW + 'px';
}, 'resizing-col');
$('#tlSplitter').addEventListener('dblclick', (e) => { if (e.target.closest('.split-arrow')) return; S.layout.tlW = 340; applyTlSide(); save(); });
function tlClockHtml(cur) {
  const now = `<b>${tlClockS(Date.now())}</b><span class="sub">now</span>`;
  if (!cur) return [now, 'Nothing playing'];
  const L = tlLen(cur), left = L.live ? 0 : Math.max(0, (L.part && cutFor === cur ? cutBase : 0) + L.secs - (audio.currentTime || 0));
  return [now, `${audio.paused ? 'Paused' : 'Playing'} <b>${esc(cur.name || '')}</b>${L.live ? ' · live' : ` · ends ${tlClockS(Date.now() + left * 1000)} (${fmtTime(left)} left${L.est ? ', about' : ''})`}`];
}
function tlSideClock() {
  if (!tlSideShown() || $('#app').classList.contains('win-hidden')) return;      // (not while the window is minimised)
  const [n, c] = tlClockHtml(S.queue[S.current]);
  $('#tlsNow').innerHTML = n; $('#tlsCur').innerHTML = c;
}
function renderTlSide(force) {
  if (!tlSideShown() || !tlData) return;
  tlSideClock();
  const { rows, notes } = tlRowsHtml();
  const sig = rows + notes;
  if (!force && sig === tlSideSig) return;
  tlSideSig = sig;
  const list = $('#tlsList'), top = list.scrollTop;
  list.innerHTML = rows; list.scrollTop = top;
  $('#tlsNotes').innerHTML = notes; $('#tlsNotes').hidden = !notes;
}
function tlRowsHtml() {
  const rows = tlData.items.map(x => {
    const len = x.end > x.at ? `${x.est ? '~' : ''}${fmtTime((x.end - x.at) / 1000)}${x.track && cutPart(x.track) ? ' ✂' : ''}` : '';
    const ic = x.gf ? 'folderOpen' : { timed: 'clock', wait: 'hourglass', song: 'note', schedSong: 'clock', sched: 'clock', side: 'speaker', folder: 'folderOpen', back: 'refresh', stop: 'stop', end: 'dot', skip: 'next' }[x.kind] || 'dot';
    const cut = x.cut ? `<div class="tl-cutnote">${svg('clock')} fades out at ${tlClock(x.end)} — “${esc(x.cut.name || 'Schedule')}” cuts in</div>` : '';
    return `<div class="tl-row k-${x.gf ? 'folder' : x.kind}${x.cur ? ' cur' : ''}${x.cont ? ' cont' : ''}"${x.qi >= 0 && x.track && !x.cont ? ` data-qi="${x.qi}" title="Double-click to play it now"` : ''}>
      <span class="tl-time">${tlClock(x.at)}</span><span class="tl-ic">${svg(ic)}</span>
      <div class="tl-t"><div>${esc(x.cont ? `…${x.name} (the rest)` : x.name)}${x.late ? ' <span class="sub">(late)</span>' : ''}</div>${x.sub ? `<div class="sub">${esc(x.sub)}</div>` : ''}${cut}</div>
      <span class="tl-len">${len}</span></div>`;
  }).join('') || '<div class="empty">Nothing in the queue, and no schedule in the next hours.</div>';
  const notes = tlData.notes.map(n => `<div>${esc(n)}</div>`).join('');
  return { rows, notes };
}
function renderTlWin(force) {
  if (!tlWin || tlWin.closed || !tlData) return;
  tlWinClock();
  const { rows, notes } = tlRowsHtml();
  const sig = rows + notes;
  if (!force && sig === tlWinSig) return;
  tlWinSig = sig;
  tlEl('tlList').innerHTML = rows;
  tlEl('tlNotes').innerHTML = notes;
  tlEl('tlNotes').hidden = !notes;
}
$('#tlBtn').onclick = openTimeline;
window.addEventListener('beforeunload', () => { if (tlWin && !tlWin.closed) tlWin.close(); });
// things that change it at once
for (const ev of ['play', 'pause', 'loadedmetadata', 'seeked']) audio.addEventListener(ev, () => setTimeout(() => tlTick(true), 50));
const tlSoon = debounce(() => tlTick(true), 300);

// ---- what the Scheduler (main process) tells this window ----
let schedPending = [];        // due before the window was ready
api.sched.onEvent((ev) => {
  if (ev.kind === 'fire') { ev.item = { ...ev.item, meta: ev.meta || {} }; if (initDone) schedulePlay(ev.item, ev.paths, ev.label, ev.endAt); else schedPending.push(ev); return; }
  if (ev.kind === 'soon') { schedSoonList = ev.soon || []; schedTakeBack(); renderSoon(); tlRefreshSoon(); return; }
  if (ev.kind === 'toast') { toast(ev.msg); return; }
  if (ev.kind === 'changed') {
    tlRefreshSoon();
    schedDropGone();
    if (schedOpen.size && !$('#schedModal').hidden) schedLogLines = null;      // (an open description: its last times read again)
    if (!$('#schedModal').hidden && !$('#schedLogView').hidden && logKind === 'sched') loadSchedLog().then(renderSchedLog);
    if ((!$('#schedModal').hidden && !$('#schedListView').hidden) || !$('#calModal').hidden) loadSchedules(); if (settingsWin && !settingsWin.closed) loadSchedSettings(); }
});
const schedReady = setInterval(() => {
  if (!initDone) return;
  clearInterval(schedReady);
  for (const ev of schedPending.splice(0)) schedulePlay(ev.item, ev.paths, ev.label, ev.endAt);
  api.sched.soon().then((s) => { schedSoonList = s || []; schedTakeBack(); renderSoon(); }).catch(() => {});
  tlRefreshSched();
}, 300);

// ---- the Scheduler window: a list of schedules, and an editor for one ----
let SCHED = null;            // api.sched.list()
let seItem = null;           // the schedule being edited
var calBack = false;          // it was opened from the calendar (calendar.js)
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
async function loadSchedules() {
  const r = await api.sched.list().catch(() => null);
  if (!r || !r.ok) return;
  SCHED = r; renderSchedules(); schedShowNow(); renderRecScheds(); calRender();
}
function openScheduler() {
  if (!lockOk(openScheduler)) return;
  calBack = false; showSchedList();
  openModal('#schedModal');
  loadSchedules();
}
$('#schedBtn').onclick = openScheduler;
function showSchedList() {
  $('#schedEditView').hidden = true; $('#schedLogView').hidden = true; $('#recSchedEditView').hidden = true; $('#schedListView').hidden = false;
  $('#schedTitle').textContent = 'Scheduler'; seItem = null; rsItem = null;
  if (calBack) { calBack = false; openCalendar(); return; }      // (the editor was opened from the calendar: back to it)
  renderRecScheds();
}
// the little tag on a schedule that fades the playing song out before its time
const preTag = (secs, card) => (secs > 0 && isMainCard(card) ? `<span class="sched-pre" title="The playing song starts fading out ${secs} s before the time — the scheduled songs start exactly at the time">${icon('fade')}${secs}s</span>` : '');
const mainCardLabel = () => deviceLabel(sinkNow.out || S.outputDeviceId) || 'the player’s sound output';
function schedCardLabel(card) {
  if (!card || card === 'main') return 'player’s sound output';
  if (isMainCard(card)) return `${mainCardLabel()} (the player’s card)`;
  return (deviceLabel(card) || 'another sound card') + ' — alongside';
}
function whenText(n) {
  if (!n) return '—';
  if (n.today) return 'next ' + n.time;
  const d = new Date(n.date + 'T00:00:00'), t = new Date(); t.setDate(t.getDate() + 1);
  const tomorrow = d.getFullYear() === t.getFullYear() && d.getMonth() === t.getMonth() && d.getDate() === t.getDate();
  if (+d >= +Days.add(new Date(), 7)) return `${Days.datesWords([n.date], new Date())}, ${n.time}`;      // (a week away or more: the date, not only the day)
  return (tomorrow ? 'tomorrow ' : DAYS[d.getDay()] + ' ') + n.time;
}
// a folder in rotation, in words: "1 song at random", "2 songs by name"
function rotWords(it) {
  const k = it.perRun || 1, how = it.order === 'name' ? 'by name' : 'at random';
  return it.limit === 'time' ? `songs for ${it.minutes || 5} min ${how}` : `${k === 1 ? '1 song' : k + ' songs'} ${how}`;
}
const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;
function renderSchedules() {
  if (!SCHED) return;
  $('#schedOn').checked = !!SCHED.on;
  $('#schedClock').textContent = `Times use this computer’s clock — now ${SCHED.now}`;
  $('#schedList').classList.toggle('all-off', !SCHED.on);
  const el = $('#schedList');
  if (!SCHED.items.length) {
    el.innerHTML = '<div class="empty">No schedules yet.<br>Press <b>Add schedule</b> to play songs at set times — every day, today only, on dates you choose, from a day to a day, or on selected days.</div>';
    return;
  }
  el.innerHTML = SCHED.items.map(it => {
    const next = it.done ? 'done' : !it.enabled ? 'off' : whenText(it.next);
    const n = (it.songs || []).length, waitN = (it.songs || []).filter(s => s.where === 'wait').length;
    const rot = it.source === 'folder' ? it.rotation : null;
    const what = rot ? `${rotWords(it)} from “${esc(rot.folderName)}”${rot.total ? ` · ${rot.played} of ${rot.total} played` : ''}` : `${n} song${n === 1 ? '' : 's'}`;
    const open = schedOpen.has(it.id);
    return `<div class="row sched-row ${it.enabled && !it.done ? '' : 'off'} ${open ? 'open' : ''}" data-id="${esc(it.id)}" title="${open ? 'Hide' : 'Show'} what it does">
      <button class="icon-btn small sched-exp" data-act="expand" title="${open ? 'Hide' : 'Show'} what it does">${icon('chev')}</button>
      <input type="checkbox" class="sched-en" data-act="enable" title="This schedule on / off" ${it.enabled ? 'checked' : ''}>
      <div class="t"><div>${esc(it.name || (rot && rot.folderName) || (it.songs[0] && it.songs[0].name) || 'Schedule')}${preTag(it.fadeBefore, it.card)}</div>
        <div class="sub" title="${esc(it.summary)}">${esc(it.summary)} · ${esc(schedCardLabel(it.card))} · ${what}${waitN ? ` · <span class="se-where wait">${waitN} waiting to be copied to this computer</span>` : ''}</div></div>
      <span class="sub sched-next">${esc(next)}</span>
      <button class="icon-btn small" data-act="run" title="Play it now (to try it)">${icon('playSmall')}</button>
      <button class="icon-btn small" data-act="edit" title="Edit">${icon('edit')}</button>
      <button class="icon-btn small" data-act="delete" title="Delete">${icon('trash')}</button>
    </div>${open ? `<div class="sched-desc" data-id="${esc(it.id)}" data-act="desc">${schedDescHtml(it)}</div>` : ''}`;
  }).join('');
}
// ---- what a schedule does, in plain words (the ▸ on its row): read only, nothing can be changed by mistake ----
const schedOpen = new Set();
let schedLogLines = null;           // the schedule log (read when a description or History is opened)
function schedDescHtml(it) {
  const rot = it.source === 'folder' ? it.rotation : null;
  const one = (e) => (e.finish ? `ending at ${e.t}${it.runSecs > 0 ? ` (starts ${finishStart(e.t, it.runSecs)} — the songs are ${mmss(it.runSecs)} long)` : ''}` : `${Days.hasOwn(it) ? '' : 'at '}${e.until ? `${e.t}–${e.until}` : e.t}`);
  const kind = Days.kind(it), days = Days.daysWords(it, new Date());
  const when = Days.hasOwn(it) ? `each day at its own time — ${esc(Days.ownWords(it, new Date(), one, 12))}`
    : `${Days.all(it).slice().sort((x, y) => x.t.localeCompare(y.t)).map(one).join(', ') || '(no time)'}${kind === 'period' ? ',' : ''} ${esc(kind === 'days' && days !== 'every day' ? `every ${days}` : kind === 'dates' && days !== 'today only' ? `only ${days}` : days)}`;
  const p = [];
  p.push(`<b>When:</b> ${when}.${Days.all(it).some(e => e.until) ? ' With an end time, its songs stop at the end time (and it still starts late, up to its end, if the player was closed).' : ''}`);
  if (rot) {
    const how = it.limit === 'time' ? `as many whole songs as fit in ${it.minutes || 5} min (none is cut off${rot.long ? `; ${rot.long} song${rot.long === 1 ? ' is' : 's are'} longer than that and left out` : ''})` : `${it.perRun || 1} song${(it.perRun || 1) === 1 ? '' : 's'}`;
    p.push(`<b>Songs:</b> each time ${how}, ${it.order === 'name' ? 'by name (1, 2, 3… going on from where it stopped)' : 'at random'}, from the folder “${esc(rot.folderName)}” <span class="sub">(${esc(it.folder)})</span>${rot.where === 'remote' ? ' — a network / USB folder: the next songs are copied to this computer first' : ''}.`);
    p.push(`<b>Round:</b> a song plays again only once every song of the folder has played — now ${rot.played} of ${rot.total || '?'} played (round ${rot.round}). A song that is skipped or doesn’t get its turn is not counted.`);
    if (rot.next && rot.next.length) p.push(`<b>Next time:</b> ${rot.next.map(esc).join(' · ')}${rot.secs ? ` (${mmss(rot.secs)})` : ''}.`);
  } else {
    const n = (it.songs || []).length, wait = (it.songs || []).filter(s => s.where === 'wait').length;
    p.push(`<b>Songs:</b> ${n ? (it.songs || []).map(s => esc(s.name || s.path)).join(' · ') : 'none'}${wait ? ` — ${wait} waiting to be copied to this computer` : ''}.`);
  }
  const main = !it.card || it.card === 'main';
  const after = { resume: 'back to the song that was playing, where it was', next: 'the next song in the queue', stop: 'the music stops' }[it.after || 'resume'];
  p.push(main ? `<b>How:</b> on the player’s sound card — ${it.soft ? `the song playing then ends first${it.soft > 0 ? ` (after ${it.soft} min it cuts in)` : ''}` : 'the music fades out'}${it.fadeBefore ? ` from ${it.fadeBefore} s before the time (so the songs start exactly at the time)` : ''}, the songs play, then ${after}.`
    : `<b>How:</b> on ${esc(schedCardLabel(it.card))}, alongside the music (the music keeps playing), volume ${it.volume ?? 80}%.`);
  p.push(`<b>Now:</b> ${it.done ? `done — its ${Days.dates(it).length > 1 || Days.kind(it) === 'period' ? 'last day' : 'date'} has passed` : !it.enabled ? 'off — it doesn’t play until it is turned on' : !SCHED.on ? 'the Scheduler is off' : `on — ${esc(whenText(it.next))}`}.`);
  // its last times, from the log
  const name = it.name || (rot && rot.folderName) || '';
  if (schedLogLines && name) {
    const ends = schedLogLines.filter(l => /^\d\d:\d\d:\d\d  [■·▶]/.test(l) && l.includes(`“${name}”`) && /  [■]|skipped \(Coming up|nothing played|✕/.test(l)).slice(-3);
    if (ends.length) p.push(`<b>Last times:</b><br>${ends.map(l => `<span class="sub">${esc(l)}</span>`).join('<br>')}`);
  } else if (!schedLogLines) loadSchedLog().then(() => renderSchedules());
  p.push(`<button class="text-btn" data-act="history">Its history…</button>`);
  return p.map(x => `<div>${x}</div>`).join('');
}
var logKind = 'sched', playLogLines = null;
async function loadPlayLog() {
  const r = await api.playlog.recent().catch(() => null);
  playLogLines = (r && r.lines) || [];
  if (r) $('#schedLogInfo').textContent = r.file || '';
  return playLogLines;
}
const loadLogKind = () => logKind === 'play' ? loadPlayLog() : loadSchedLog();
function setLogKind(k) {
  logKind = k === 'play' ? 'play' : 'sched';
  $('#logKind').querySelectorAll('[data-k]').forEach(b => b.classList.toggle('on', b.dataset.k === logKind));
  $('#schedLogNoteSched').hidden = logKind !== 'sched'; $('#schedLogNotePlay').hidden = logKind !== 'play';
  $('#schedLogFind').placeholder = logKind === 'play' ? 'Find (a song, a folder, a date…)' : 'Find (a schedule’s name, a song, a date…)';
  $('#playExport').hidden = logKind !== 'play';
  if (logKind === 'play') loadExportMonths();
}
// a month of the Play log as a table for Excel
const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
async function loadExportMonths() {
  const sel = $('#playExportMonth'), had = sel.value;
  const months = await api.playlog.months().catch(() => []);
  sel.innerHTML = months.length ? months.map(m => `<option value="${m}">${MONTH_NAMES[+m.slice(5) - 1]} ${m.slice(0, 4)}</option>`).join('') : '<option value="">Nothing played yet</option>';
  if (had && months.includes(had)) sel.value = had;
  $('#playExportBtn').disabled = !months.length;
}
$('#playExportBtn').onclick = async () => {
  const m = $('#playExportMonth').value; if (!m) return;
  if (plogCur) { /* (the song playing now is written when it ends: it is in next time) */ }
  const r = await api.playlog.exportMonth(m).catch(e => ({ error: String(e?.message || e) }));
  if (!r || r.canceled) return;
  toast(r.error ? r.error : `Saved: ${r.played} plays of ${r.songs} song${r.songs === 1 ? '' : 's'} (${r.rows} lines) — and a second file with each song’s total`);
};
$('#logKind').addEventListener('click', (e) => { const b = e.target.closest('[data-k]'); if (!b) return; setLogKind(b.dataset.k); loadLogKind().then(renderSchedLog); });
async function loadSchedLog() {
  const r = await api.sched.logRecent().catch(() => null);
  schedLogLines = (r && r.lines) || [];
  if (r) $('#schedLogInfo').textContent = r.file || '';
  return schedLogLines;
}
// ---- Scheduler › History: the schedule log, newest at the bottom; find keeps the entries that match ----
function showSchedLog(find = '', kind = 'sched') {
  $('#schedListView').hidden = true; $('#schedEditView').hidden = true; $('#schedLogView').hidden = false;
  $('#schedLogFind').value = find;
  setLogKind(kind);
  loadLogKind().then(renderSchedLog);
}
function renderSchedLog() {
  const q = $('#schedLogFind').value.trim().toLowerCase();
  let lines = (logKind === 'play' ? playLogLines : schedLogLines) || [];
  if (q) {
    // an entry: a line and the indented lines after it (a day's header kept above what is kept from that day)
    const out = []; let day = '', dayShown = false, keep = false;
    for (const l of lines) {
      if (/^─/.test(l)) { day = l; dayShown = false; keep = false; continue; }
      if (!l.trim()) continue;
      const detail = /^\d\d:\d\d:\d\d {5}/.test(l);
      if (!detail) keep = l.toLowerCase().includes(q) || day.toLowerCase().includes(q);
      if (keep || l.toLowerCase().includes(q)) { if (!dayShown) { out.push('', day); dayShown = true; } out.push(l); }
    }
    lines = out;
  }
  const box = $('#schedLogText');
  box.textContent = lines.length ? lines.join('\n') : (q ? 'Nothing found.' : logKind === 'play' ? 'Nothing yet — the log fills as songs play.' : 'Nothing yet — the log fills as schedules play.');
  box.scrollTop = box.scrollHeight;
}
$('#schedLogBtn').onclick = () => showSchedLog();
$('#schedLogBack').onclick = () => { showSchedList(); loadSchedules(); };
$('#schedLogRefresh').onclick = () => loadLogKind().then(renderSchedLog);
$('#schedLogFind').addEventListener('input', debounce(renderSchedLog, 150));
$('#schedLogFile').onclick = () => logKind === 'play' ? api.playlog.open('file') : api.sched.logOpen('file');
$('#schedLogFolder').onclick = () => logKind === 'play' ? api.playlog.open('folder') : api.sched.logOpen('folder');
function openPlayLog() { if (!lockOk(openPlayLog)) return; openScheduler(); showSchedLog('', 'play'); }
// what is playing from a schedule now (top of the window), and the clock button lit while it plays
function schedShowNow() {
  const curT = S.queue[S.current];
  const onMain = !!(curT && curT.sched);
  $('#schedBtn').classList.toggle('on', onMain || !!schedAlong);
  const box = $('#schedNowBox'); if (!box) return;
  const parts = [];
  if (onMain) parts.push(`Playing scheduled “${esc(curT.sched.name)}” (${curT.sched.finish ? 'ends ' : ''}${esc(curT.sched.time)}) on the player’s sound card`);
  if (schedAlong) parts.push(`Playing “${esc((schedAlong.list[schedAlong.i] || {}).name || schedAlong.name)}” (${esc(schedAlong.name)}, ${schedAlong.finish ? 'ends ' : ''}${esc(schedAlong.time)}) on ${esc(schedAlong.card)}, alongside the music`);
  for (const h of schedHeld) {
    if (h.live) parts.push(`Waiting for the YouTube live of “${esc(h.name)}” — tried until ${hhmm(h.until)}`);
    else if (h.soft) parts.push(`“${esc(h.name)}” (${esc(h.time)}) plays after the song that is playing${h.soft.until < Infinity ? ` — at ${hhmm(h.soft.until)} at the latest` : ''}`);
    else if (h.waiting) parts.push(`“${esc(h.name)}” (${h.finish ? 'ends ' : ''}${esc(h.time)}) is waiting for its time`);
  }
  box.hidden = !parts.length;
  if (parts.length) box.innerHTML = `${icon('clock')}<span>${parts.join('<br>')}</span><button id="schedStopBtn" class="text-btn">Stop</button>`;
}
$('#schedNowBox').addEventListener('click', (e) => { if (e.target.closest('#schedStopBtn')) schedStop(); });
audio.addEventListener('play', schedShowNow);
audio.addEventListener('pause', schedShowNow);
// coming up within the hour: the time and the songs, in amber above the queue
let schedSoonList = [], soonSig = null;
function soonWhen(m) { return m <= 0 ? 'now' : m < 60 ? `in ${m} min` : 'in 1 hour'; }
// the times whose songs are shown (“coming up” › the small “7 songs” dropdown): 'id date time'
const soonOpen = new Set();
function soonSongsHtml(s, at) {
  const f = s.folder;
  return `<div class="soon-songs" ${at}>` + s.list.map((x, n) => `
    <div class="soon-song ${x.skipped ? 'skipped' : ''}" data-k="${esc(x.k)}" title="${esc(x.k)}">
      <span class="sn">${n + 1}</span><span class="nm">${esc(x.name)}</span>${x.secs ? `<span class="len">${mmss(x.secs)}</span>` : ''}
      ${x.skipped ? `<span class="tag">skipped${f ? ' — it comes another time' : ''}</span>${s.sent ? '' : `<button class="soon-btn small" data-songon title="Play it at ${esc(s.time)} after all">${icon('refresh')}<span>Undo</span></button>`}`
        : s.sent ? '' : `<button class="soon-btn small" data-songskip${f ? ' data-folder' : ''} title="Don’t play this song at ${esc(s.time)}${f ? ', or play another in its place' : ''}">${icon('next')}<span>Skip</span>${icon('chev')}</button>`}
    </div>`).join('') + '</div>';
}
function renderSoon() {
  const list = Array.isArray(schedSoonList) ? schedSoonList : [];
  const sig = JSON.stringify(list) + '|' + (sinkNow.out || '') + devList.length + '|' + [...soonOpen].join(',') + (S.clock12 ? '|12' : '');
  if (sig === soonSig) return;
  soonSig = sig;
  const el = $('#schedSoon');
  el.hidden = !list.length;
  if (!list.length) { el.innerHTML = ''; return; }
  // from – to: with “until”, and with “ends at” (from the start that was worked out)
  const span = (s) => s.finish ? `${esc(hmShow(String(s.start || '').slice(0, 5)))}–${esc(hmShow(s.time))}` : `${esc(hmShow(s.time))}${s.until ? `–${esc(hmShow(s.until))}` : ''}`;
  el.innerHTML = `<div class="soon-hdr">${icon('clock')}<span>Coming up — next hour</span></div>` + list.map(s => {
    const shown = (s.songs || []).slice(0, 3);
    let songsTxt = shown.join(' · ') + (s.count > shown.length && shown.length ? ` + ${s.count - shown.length} more` : '');
    const main = isMainCard(s.card);
    const where = main ? (s.soft ? `it plays here after the song playing then${s.soft > 0 ? ` (${s.soft} min later at most)` : ''}` : s.pre ? `the music fades out from ${s.pre} s before, it plays here at the time` : 'the music fades out and it plays here') : `plays on ${deviceLabel(s.card) || 'another sound card'}, alongside the music`;
    const after = main ? { resume: 'then back to the song', next: 'then the next song', stop: 'then stop' }[s.after] || '' : '';
    const f = s.folder;
    if (f && !shown.length) songsTxt = `${f.minutes ? `Songs for ${f.minutes} min` : s.count === 1 ? '1 song' : s.count + ' songs'} from “${f.name}”${f.order === 'name' ? ', by name' : ', at random'}`;
    const what = f ? `from “${f.name}”${f.minutes && shown.length && f.secs ? ` (${mmss(f.secs)} of ${f.minutes} min)` : ''}${f.total ? `, ${f.played} of ${f.total} played this round` : ''}` : `${s.count} song${s.count === 1 ? '' : 's'}`;
    // (a time of it is on its way: the main process picks no other songs for its folder until that has started)
    const at = `data-sid="${esc(s.id)}" data-date="${esc(s.date)}" data-time="${esc(s.time)}"${list.some(x => x.sent && x.id === s.id) ? ' data-onway' : ''}`;
    const okey = `${s.id} ${s.date} ${s.time}`, n = (s.list || []).length, open = n && soonOpen.has(okey);
    const nSkip = (s.list || []).filter(x => x.skipped).length;
    const drop = n && !s.skipped ? `<button class="fo-drop ${open ? 'open' : ''}" data-soonopen title="${open ? 'Hide' : 'Show'} the songs it plays${s.sent ? '' : ' — each can be skipped'}">${n} song${n === 1 ? '' : 's'}${nSkip ? ` · ${nSkip} skipped` : ''}${icon('chev')}</button>` : '';
    if (s.skipped) {
      return `<div class="row soon-row skipped" ${at} title="Open this schedule">
      <span class="soon-time"><b>${span(s)}</b><small>skipped</small></span>
      <div class="t"><div>${esc(songsTxt || s.name || 'Scheduled songs')}</div>
        <div class="sub">${esc(s.name || 'Schedule')} · skipped${f ? ' — the song stays for next time' : ''}</div></div>
      <button class="soon-btn" data-unskip title="Play it at ${esc(s.time)} after all">${icon('refresh')}<span>Undo</span></button>
    </div>`;
    }
    if (s.allSkipped) songsTxt = 'Every song skipped — nothing plays';
    return `<div class="row soon-row ${s.allSkipped ? 'all-off' : ''}" ${at} title="Open this schedule">
      <span class="soon-time"><b>${span(s)}</b><small>${esc(soonWhen(s.mins))}</small></span>
      <div class="t"><div class="soon-what"><span class="soon-names">${esc(songsTxt || s.name || 'Scheduled songs')}</span>${preTag(s.pre, s.card)}${drop}</div>
        <div class="sub">${esc(s.name || 'Schedule')} · ${esc(what)} · ${esc(where)}${after ? ', ' + esc(after) : ''}</div></div>
      <button class="soon-btn" data-skip${f ? ' data-folder' : ''} title="Don’t play it this time, or today">${icon('next')}<span>Skip</span>${icon('chev')}</button>
    </div>` + (open ? soonSongsHtml(s, at) : '');
  }).join('');
}
$('#schedSoon').addEventListener('click', async (e) => {
  const row = e.target.closest('[data-sid]'); if (!row) return;
  // (operator lock: skipping or changing a schedule asks for the PIN — looking at its songs doesn't)
  if (!e.target.closest('[data-soonopen]') && e.target.closest('[data-unskip],[data-k],[data-skip]') && !lockOk()) return;
  const { sid, date, time } = row.dataset, onWay = row.hasAttribute('data-onway');
  const done = (r) => { if (r) toast(r.msg || r.error || ''); };
  if (e.target.closest('[data-unskip]')) { done(await api.sched.unskip(sid, date, time).catch(() => null)); return; }
  // the songs of a time: shown / hidden; one of them skipped, put back, or another in its place
  if (e.target.closest('[data-soonopen]')) { const k = `${sid} ${date} ${time}`; if (!soonOpen.delete(k)) soonOpen.add(k); renderSoon(); return; }
  const song = e.target.closest('[data-k]');
  if (song) {
    const k = song.dataset.k, nm = song.querySelector('.nm')?.textContent || 'this song';
    if (e.target.closest('[data-songon]')) { done(await api.sched.skipSong(sid, date, time, k, false).catch(() => null)); return; }
    const b = e.target.closest('[data-songskip]');
    if (b) {
      const r = b.getBoundingClientRect();
      showMenu({ preventDefault() {}, clientX: r.left, clientY: r.bottom + 2 }, [
        { label: `Skip “${nm}” at ${time}${b.hasAttribute('data-folder') ? ' (it comes another time)' : ''}`, icon: 'next', action: async () => done(await api.sched.skipSong(sid, date, time, k, true).catch(() => null)) },
        !onWay && b.hasAttribute('data-folder') && { label: 'Play another song from the folder in its place', icon: 'shuffle', action: async () => done(await api.sched.swapSong(sid, k).catch(() => null)) },
      ]);
    }
    return;
  }
  const sk = e.target.closest('[data-skip]');
  if (sk) {
    const b = sk.getBoundingClientRect();
    showMenu({ preventDefault() {}, clientX: b.left, clientY: b.bottom + 2 }, [
      { label: `Skip this time (${time} only)`, icon: 'next', action: async () => done(await api.sched.skip(sid, date, time, false).catch(() => null)) },
      { label: 'Skip today (all its times today)', icon: 'x', action: async () => done(await api.sched.skip(sid, date, time, true).catch(() => null)) },
      !onWay && sk.hasAttribute('data-folder') && '-',
      !onWay && sk.hasAttribute('data-folder') && { label: 'Play another song from the folder', icon: 'shuffle', action: async () => done(await api.sched.another(sid).catch(() => null)) },
    ]);
    return;
  }
  openScheduleById(sid);      // (the operator lock first)
});
$('#schedOn').addEventListener('change', async (e) => { const r = await api.sched.setOn(e.target.checked); if (r && r.msg) toast(r.msg); loadSchedules(); });
$('#schedAddBtn').onclick = () => editSchedule(null);
$('#schedList').addEventListener('click', async (e) => {
  const row = e.target.closest('[data-id]'); if (!row || !SCHED) return;
  const id = row.dataset.id, it = SCHED.items.find(x => x.id === id); if (!it) return;
  const act = e.target.closest('[data-act]')?.dataset.act;
  if (act === 'history') { showSchedLog(`“${it.name || (it.rotation && it.rotation.folderName) || ''}”`); return; }
  if (act === 'desc') return;
  if (!act || act === 'expand') { if (!schedOpen.delete(id)) { schedOpen.add(id); loadSchedLog().then(() => renderSchedules()); } renderSchedules(); return; }
  if (act === 'enable') { await api.sched.enable(id, e.target.checked); loadSchedules(); return; }
  if (act === 'run') { api.sched.runNow(id); return; }
  if (act === 'delete') {
    if (await api.confirm({ message: `Delete the schedule “${it.name || 'Schedule'}”?`, detail: 'The songs themselves are not touched.', ok: 'Delete' })) {
      const r = await api.sched.remove(id); if (r && r.msg) toast(r.msg); loadSchedules();
    }
    return;
  }
  editSchedule(it);
});

// ---- one schedule ----
// a time is a start (the default) or an end: “Ends at” — the main process adds up the songs' lengths and starts them
// that much earlier. seLen: how long this schedule's songs play, asked again when they change
let seKind = 'start', seLen = { sig: '' };
const seRule = (it) => JSON.stringify([it.folder || '', it.perRun, it.order, it.limit, it.minutes]);
// when songs of `secs` seconds start, to end at t
const finishStart = (t, secs) => clockFmt(todAt(t) - secs * 1000, true);
function seLengthAsk() {
  const it = seItem; if (!it || !(sePick.own() ? sePick.entries().some(e => e.finish) : it.finish.length)) return;
  const fold = it.source === 'folder';
  const sig = JSON.stringify([it.source, it.card || 'main', fold ? seRule(it) : it.songs.map(s => s.path)]);
  if (sig === seLen.sig) return;
  if (fold ? !it.folder || seRule(it) !== it.savedRule : !it.songs.length) { seLen = { sig, later: fold, secs: 0 }; return; }
  seLen = { sig, busy: true };
  api.sched.preview({ id: it.id, source: it.source, folder: it.folder || '', card: it.card || 'main', songs: it.songs.map(s => ({ path: s.path, name: s.name, ...(s.from ? { from: s.from } : {}) })) })
    .catch(() => null).then((r) => {
      if (seItem !== it || seLen.sig !== sig) return;       // (changed meanwhile: asked again)
      seLen = { sig, secs: (r && r.secs) || 0, unknown: (r && r.unknown) || [], later: fold && !(r && r.secs) };
      renderSeTimes();
    });
}
// when the songs of a time they END at will start, in words
function seStartWords(t) {
  const bad = seItem.source !== 'folder' && seItem.songs.some(s => liveLinkOf(s.path)) ? 'a YouTube live has no length' : seLen.unknown && seLen.unknown.length ? `the length of “${seLen.unknown[0]}” can’t be read` : '';
  return { bad, start: bad || (!t ? '' : seLen.busy ? 'reading the length…' : seLen.secs > 0 ? `starts ${finishStart(t, seLen.secs)}` : seLen.later ? 'the start is worked out when you save' : 'add songs to see the start') };
}
// each time with its end (“until”, optional); a YouTube live needs one: a time without it is outlined in amber.
// An end time shows when its songs start
function renderSeTimes() {
  const it = seItem; if (!it) return;
  seLengthAsk();
  const ends = it.ends || {}, hasLive = it.source !== 'folder' && it.songs.some(s => liveLinkOf(s.path));
  if (sePick.own()) sePick.hints();
  const x = (t) => `<button data-t="${esc(t)}" title="Take this time out">${icon('x')}</button>`;
  const chip = (t) => {
    if (!it.finish.includes(t)) return `<span class="se-chip${hasLive && !ends[t] ? ' warn' : ''}" title="${ends[t] ? `From ${esc(t)} until ${esc(ends[t])}` : hasLive ? 'A YouTube live needs an end time: take this time out and add it again with “until”' : ''}">${esc(t)}${ends[t] ? ` – ${esc(ends[t])}` : ''}${x(t)}</span>`;
    const { bad, start } = seStartWords(t);
    return `<span class="se-chip${bad ? ' warn' : ''}" title="The songs finish at ${esc(t)}${!bad && seLen.secs > 0 ? ` — together they are ${mmss(seLen.secs)} long` : ''}">ends ${esc(t)} <small>· ${esc(start)}</small>${x(t)}</span>`;
  };
  $('#seTimes').innerHTML = it.times.length ? it.times.map(chip).join('') : '<span class="sub">No time yet — choose one below and press “Add this time”.</span>';
}
function editSchedule(it) {
  calBack = false;
  seItem = it ? JSON.parse(JSON.stringify(it)) : { name: '', songs: [], times: [], ends: {}, repeat: 'daily', date: '', days: [], card: 'main', after: 'resume', volume: 80, enabled: true };
  if (!seItem.ends) seItem.ends = {};
  seItem.source = seItem.source === 'folder' ? 'folder' : 'songs';
  seItem.perRun = seItem.perRun || 1; seItem.order = seItem.order === 'name' ? 'name' : 'random';
  seItem.limit = seItem.limit === 'time' ? 'time' : 'count'; seItem.minutes = seItem.minutes || 5;
  seItem.savedFolder = it ? seItem.folder || '' : '';          // (its round is shown while the folder is the same)
  seItem.savedLimit = seItem.limit; seItem.savedMinutes = seItem.minutes;
  seItem.finish = Array.isArray(seItem.finish) ? seItem.finish : [];
  seItem.savedRule = it ? seRule(seItem) : '';
  seKind = 'start'; seLen = { sig: '' };
  $('#seUntil').value = ''; todWhole($('#seTime'));
  $('#schedTitle').textContent = it ? 'Edit schedule' : 'New schedule';
  $('#schedListView').hidden = true; $('#schedEditView').hidden = false;
  $('#seName').value = seItem.name || '';
  $('#seEnabled').checked = seItem.enabled !== false;
  $('#seSearch').value = ''; $('#seResults').hidden = true; $('#seYt').value = '';
  sePick.open(seItem);
  $('#seVol').value = seItem.volume ?? 80; $('#seVolNum').textContent = String(seItem.volume ?? 80);
  fillSchedPlaylists(); fillSchedLiveChannels(); fillSchedCards(); renderEditor();
  const d = $('#schedModal .dialog'); if (!d.dataset.moved) openModal('#schedModal');   // taller now: centred again
  setTimeout(() => $('#seName').focus(), 30);
}
function renderEditor() {
  const it = seItem; if (!it) return;
  // songs I choose, or songs from a folder in turn
  const fold = it.source === 'folder';
  $('#seSource').querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.s === it.source));
  $('#seFolderBox').hidden = !fold; $('#seSongsBox').hidden = fold;
  $('#seFolderPath').textContent = it.folder || 'No folder chosen yet';
  $('#seFolderPath').classList.toggle('none', !it.folder);
  $('#seFolderPath').title = it.folder || '';
  // each time: a number of songs, or minutes (as many whole songs as fit)
  const timed = it.limit === 'time';
  const box = $('#sePerRun');
  box.max = timed ? '600' : '20';
  if (document.activeElement !== box) box.value = String(timed ? it.minutes : it.perRun || 1);     // (not while it is typed in)
  $('#seLimit').querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.l === it.limit));
  $('#seOrder').querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.o === it.order));
  const k = it.perRun || 1, words = k === 1 ? '1 song plays' : `${k} songs play`, m = it.minutes;
  $('#seRotNote').textContent = (timed
    ? (it.order === 'name'
      ? `Each time, songs play in name order (1, 2, 3…) as long as they fit in ${m} min together — it stops before a song that would go over, so it is often a little less than ${m} min. No song is cut off.`
      : `Each time, songs chosen at random that fit in ${m} min together — no song is cut off.`) + ` Songs longer than ${m} min are left out.`
    : it.order === 'name' ? `Each time ${words} in name order (1, 2, 3…), going on from where the last time stopped.` : `Each time ${words}, chosen at random.`)
    + ' No song plays again until every song in the folder (and its subfolders) has played. Songs you add to the folder join in. A time that is skipped, or when the computer is off, uses up no song.'
    + (it.rotation && it.rotation.where === 'remote' && it.folder === it.savedFolder ? ' The folder is on a network / USB drive: the next songs are copied to this computer ahead of their time.' : '');
  const rot = it.rotation;
  $('#seRotRow').hidden = !(fold && rot && it.folder === it.savedFolder && rot.total);
  const sameRule = rot && timed === (seItem.savedLimit === 'time') && (!timed || it.minutes === seItem.savedMinutes);
  if (rot) $('#seRotInfo').textContent = `Round ${rot.round}: ${rot.played} of ${rot.total} played`
    + (sameRule ? ` · next: ${(rot.next || []).join(' · ') || '—'}${timed && rot.secs ? ` (${mmss(rot.secs)})` : ''}` : ' · the next songs are chosen when you save')
    + (sameRule && timed && rot.long ? ` · ${rot.long === 1 ? '1 song is' : rot.long + ' songs are'} longer than ${it.minutes} min (left out)` : '')
    + (sameRule && timed && rot.unmeasured ? ` · ${rot.unmeasured} not measured yet` : '');
  const songsEl = $('#seSongs');
  songsEl.innerHTML = it.songs.length ? it.songs.map((s, i) => { const w = seWhere(s); return `<div class="row se-song" data-i="${i}">
      <span class="num">${i + 1}</span>
      <div class="t"><div>${seYtId(s.path) || liveLinkOf(s.path) ? `<i class="mmark yt">${svg('yt')}</i>` : ''}${esc(s.name || folderName(s.path))}</div><div class="sub"><span class="se-where ${w[0]}">${esc(w[1])}</span>${w[2] ? ' ' + esc(w[2]) : ''}</div></div>
      <button class="icon-btn small" data-act="up" title="Play it earlier" ${i === 0 ? 'disabled' : ''}>${icon('up')}</button>
      <button class="icon-btn small" data-act="down" title="Play it later" ${i === it.songs.length - 1 ? 'disabled' : ''}>${icon('down2')}</button>
      <button class="icon-btn small" data-act="rm" title="Take it out">${icon('x')}</button>
    </div>`; }).join('') : '<div class="empty small">No songs yet — search the library below, add files, a playlist, the playing song or a YouTube link.</div>';
  it.times.sort();
  renderSeTimes();
  const byEnd = seKind === 'end';
  $('#seTimeKind').querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.k === seKind));
  $('#seUntilBox').hidden = byEnd;
  $('#seTimeNote').textContent = byEnd
    ? '“Ends at”: the songs finish at this time. The player adds up their lengths and starts them that much earlier — a 5-minute song that ends at 07:00 starts at 06:55. If music is playing, it fades out just before the start.'
    : '“Starts at”: the songs start at this time. “until” is optional: the scheduled songs stop at that time, then what you choose below. A YouTube live needs it (a live stream never ends by itself); until then it reconnects by itself if it drops.';
  const main = isMainCard(it.card);
  $('#seVolRow').hidden = main;
  $('#seAfterBox').hidden = !main;
  $('#sePreBox').hidden = !main;
  const pre = main ? Math.max(0, Math.min(300, Math.round(+it.fadeBefore) || 0)) : 0;
  $('#seSoft').value = String([-1, 5, 10, 15, 30, 60].includes(+it.soft) ? +it.soft : 0);
  $('.se-pre').hidden = $('#seSoft').value !== '0';
  $('#sePreOn').checked = pre > 0;
  $('#sePreSecs').disabled = !pre;
  if (pre && document.activeElement !== $('#sePreSecs')) $('#sePreSecs').value = pre;
  $('#seAfter').querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.a === (it.after || 'resume')));
  $('#seCardNote').textContent = main
    ? `${+$('#seSoft').value ? 'At its time the playing song plays to its end first, then the scheduled songs play' : pre ? `From ${pre} s before its time the music fades out, and the scheduled songs start exactly at the time` : `At its time the music fades out (fade-out length ${S.fadeLen} s), the scheduled songs play`} — shown in amber in the queue — and each leaves the queue when it has played. Then what you choose below.`
    : 'They play on this sound card alongside the music — the music on the player’s card keeps playing.';
}
function fillSchedCards() {
  const sel = $('#seCard');
  let html = `<option value="main">The player’s sound output — ${esc(mainCardLabel())} (fades out the music)</option>`;
  for (const d of devList) {
    if (d.id === 'default' || d.id === 'communications') continue;
    html += `<option value="${esc(d.id)}">${esc(d.label)}${isMainCard(d.id) ? ' — the player’s card (fades out the music)' : ' — alongside the music'}</option>`;
  }
  if (seItem.card && seItem.card !== 'main' && !devList.some(d => d.id === seItem.card)) html += `<option value="${esc(seItem.card)}">Saved sound card — not connected</option>`;
  sel.innerHTML = html;
  sel.value = seItem.card || 'main';
}
// the YouTube live channels of Settings › YouTube (the list is hidden while there are none)
function fillSchedLiveChannels() {
  const sel = $('#seLiveCh'); if (!sel) return;
  const list = S.ytChannels || [];
  sel.hidden = !list.length;
  sel.innerHTML = '<option value="">Add a YouTube live channel…</option>' + list.map(c => `<option value="${esc(c.url)}">${esc(c.name || channelLabel(c.url))}</option>`).join('');
}
$('#seLiveCh').addEventListener('change', (e) => {
  const url = e.target.value; e.target.value = ''; if (!url) return;
  const c = (S.ytChannels || []).find(x => x.url === url); if (!c) return;
  const name = c.name || channelLabel(c.url);
  seAdd([{ path: c.url, name: `${name} — live`, sub: 'YouTube live' }]).then(() =>
    toast(`Added “${name}” — it plays what the channel streams live at the scheduled time. Give each time an end time (“until”)`));
});
async function fillSchedPlaylists() {
  const sel = $('#sePlaylist');
  const items = await api.playlists.list().catch(() => []);
  sel.innerHTML = '<option value="">Add a playlist…</option>' + items.map(p => `<option value="${esc(p.name)}">${esc(p.name)} (${p.count})</option>`).join('');
}
const seYtId = (p) => (/^https?:\/\/(?:www\.|m\.|music\.)?(?:youtube\.com\/watch\?(?:.*&)?v=|youtu\.be\/)([\w-]{11})/i.exec(String(p || '')) || [])[1] || '';
// add songs; songs on a network / USB drive are marked (they are copied to this computer when the schedule is saved)
// (it: the schedule they were picked for — a slow read must not land in another one opened meanwhile)
async function seAdd(list, it = seItem) {
  const add = list.filter(s => s && s.path).map(s => ({ path: s.path, name: s.name || '', sub: s.sub || '' }));
  if (!add.length || !it || seItem !== it) return;
  const where = await api.sched.whereOf(add.map(s => s.path)).catch(() => []);
  add.forEach((s, i) => { if (where[i] === 'remote') s.remote = true; });
  if (seItem !== it) return;
  it.songs.push(...add);
  renderEditor();
  toast(add.length === 1 ? `Added “${add[0].name || 'song'}”` : `Added ${add.length} songs`);
}
// where a schedule song plays from: [badge class, badge text, more]
function seWhere(s) {
  const parent = (p) => String(p).split(/[\\/]/).slice(-2, -1)[0] || '';
  if (liveLinkOf(s.path)) return ['yt', 'YouTube live', '· what the channel streams live at the time — needs the internet'];
  if (seYtId(s.path)) return ['yt', 'YouTube', '· streamed, needs the internet'];
  if (s.where === 'gone') return ['gone', 'Not found', '· ' + s.path];
  if (s.where === 'wait') return ['wait', 'Waiting to be copied to this computer', '· is the drive connected? (' + parent(s.path) + ')'];
  if (s.remote) return ['wait', 'Copied to this computer when you save', '· from a network / USB drive › ' + parent(s.path)];
  if (s.from) return ['here', 'On this computer', '· copied from › ' + parent(s.from)];
  return ['here', 'On this computer', s.sub ? '· ' + s.sub : ''];
}
$('#seFiles').onclick = async () => {
  const it = seItem;
  const files = await api.sched.pickFiles().catch(() => []);
  if (!files.length || seItem !== it) return;
  seAdd(files.map(p => ({ path: p, name: p.split(/[\\/]/).pop().replace(/\.[^.]+$/, ''), sub: '' })));
};
// search the library — names that start with the words come first, as in the song list
const seSearch = debounce(() => {
  const term = $('#seSearch').value.trim().toLowerCase();
  const box = $('#seResults');
  if (!term) { box.hidden = true; box.innerHTML = ''; return; }
  const terms = term.split(/\s+/).filter(Boolean), out = [];
  for (const f of S.folders) {
    if (!f.enabled) continue;
    for (const t of f.tracks || []) { const h = (t.name + ' ' + (t.rootName || '') + ' ' + (t.rel || '') + ' ' + (t.ext || '')).toLowerCase(); if (terms.every(w => h.includes(w))) out.push(t); }
  }
  const ranked = rankResults(out, term, terms).slice(0, 40);
  box.hidden = false;
  box.innerHTML = ranked.length ? ranked.map((t, i) => `<div class="row se-res" data-i="${i}" title="Add it"><span class="plus">${icon('plus')}</span><div class="t"><div>${esc(t.name)}</div><div class="sub">${esc(t.rootName || '')}${t.rel ? ' › ' + esc(relShow(t)) : ''}</div></div></div>`).join('')
    + (out.length > 40 ? `<div class="sub se-more">${out.length - 40} more — type more of the name</div>` : '')
    : '<div class="sub se-more">No song matches</div>';
  box._list = ranked;
}, 150);
$('#seSearch').addEventListener('input', seSearch);
$('#seResults').addEventListener('click', (e) => {
  const r = e.target.closest('.se-res'); if (!r) return;
  const t = $('#seResults')._list[+r.dataset.i];
  if (t) seAdd([{ path: t.path, name: t.name, sub: (t.rootName || '') + (t.rel ? ' › ' + relShow(t) : '') }]);
});
$('#sePlaylist').addEventListener('change', async (e) => {
  const name = e.target.value; e.target.value = ''; if (!name) return;
  const it = seItem;
  const r = await api.playlists.load(name).catch(() => null);
  // (a YouTube live channel stays its live page: the schedule plays what it streams live at that time)
  if (r && r.tracks) seAdd(r.tracks.map(t => (isChannel(t) ? { path: t.liveCh, name: `${t.name} — live`, sub: 'YouTube live' } : { path: t.path, name: t.name || '' })), it);
});
$('#sePlaying').onclick = () => {
  const t = S.queue[S.current];
  if (!t || t.sched || !audio.getAttribute('src')) { toast('Nothing is playing'); return; }
  seAdd([{ path: t.path, name: t.name, sub: isYt(t) ? 'YouTube' : (t.rootName || '') }]);
};
$('#seYtAdd').onclick = async () => {
  const text = $('#seYt').value.trim(), it = seItem;
  // a channel's live page: what the channel streams live at the scheduled time (it need not be live now)
  const live = liveLinkOf(text);
  if (live) {
    const b = $('#seYtAdd'); b.disabled = true; b.textContent = 'Reading…';
    const r = await api.yt.liveNow(live).catch(e => ({ error: String(e?.message || e) }));
    b.disabled = false; b.textContent = 'Add';
    const who = (r && r.channel) || decodeURIComponent(live.replace(/^https:\/\/www\.youtube\.com\/(?:channel\/|c\/|user\/)?/, '').replace(/\/live$/, ''));
    if (seItem !== it) return;      // (another schedule is open by now)
    await seAdd([{ path: live, name: `${who} — live`, sub: 'YouTube live' }], it);
    $('#seYt').value = '';
    toast(r && r.live ? `“${who}” is live now${r.title ? ` (“${r.title}”)` : ''} — give each time an end time (“until”)`
      : `Added “${who}” — not live now (${r && r.upcoming ? 'a live stream is coming' : (r && r.error) || 'not live'}); it plays what is live at the scheduled time. Give each time an end time (“until”)`);
    return;
  }
  const links = parseYouTube(text).filter(l => l.kind !== 'chlive');
  if (!links.length) { toast('That doesn’t look like a YouTube link'); return; }
  const b = $('#seYtAdd'); b.disabled = true; b.textContent = 'Reading…';
  const add = []; let err = '';
  for (const l of links) {
    const r = await (l.kind === 'list' ? api.yt.playlist(l.id) : api.yt.video(l.id)).catch(e => ({ error: String(e?.message || e) }));
    if (r && r.items) {
      for (const v of r.items) { if (v.unavailable) continue; rememberYt(v); add.push({ path: ytWatch(v.id), name: v.title || 'YouTube video', sub: 'YouTube' + (v.channel ? ' · ' + v.channel : '') }); }
      if (!r.items.length && r.error) err = err || r.error;
    } else err = err || (r && r.error) || 'Could not read that link';
  }
  b.disabled = false; b.textContent = 'Add';
  if (seItem !== it) return;
  if (!add.length) { toast(err || 'Nothing to add from that link'); return; }
  $('#seYt').value = '';
  seAdd(add, it);
};
$('#seYt').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); $('#seYtAdd').click(); } });
$('#seSongs').addEventListener('click', (e) => {
  const b = e.target.closest('[data-act]'), row = e.target.closest('[data-i]'); if (!b || !row) return;
  const i = +row.dataset.i, s = seItem.songs;
  if (b.dataset.act === 'rm') s.splice(i, 1);
  if (b.dataset.act === 'up' && i > 0) [s[i - 1], s[i]] = [s[i], s[i - 1]];
  if (b.dataset.act === 'down' && i < s.length - 1) [s[i + 1], s[i]] = [s[i], s[i + 1]];
  renderEditor();
});
$('#seSource').addEventListener('click', (e) => {
  const b = e.target.closest('[data-s]'); if (!b || !seItem) return;
  seItem.source = b.dataset.s; renderEditor();
  if (seItem.source === 'folder' && !seItem.folder) $('#seFolderPick').click();
});
$('#seFolderPick').onclick = async () => {
  const it = seItem;
  const f = await api.sched.pickFolder().catch(() => '');
  if (!f || seItem !== it) return;
  it.folder = f;
  if (!$('#seName').value.trim()) $('#seName').value = folderName(f);
  renderEditor();
};
// songs each time: a number, 1 to 20 (taken while it is typed; set right when the box is left)
// (the same box: minutes, 1 to 600, when “minutes” is on)
const perRunOf = (v) => { const n = Math.round(+v); return n >= 1 ? Math.min(seItem && seItem.limit === 'time' ? 600 : 20, n) : 0; };
const perRunSet = (n) => { if (seItem.limit === 'time') seItem.minutes = n; else seItem.perRun = n; };
const perRunNow = () => (seItem.limit === 'time' ? seItem.minutes : seItem.perRun) || 1;
$('#sePerRun').addEventListener('input', (e) => { const n = perRunOf(e.target.value); if (seItem && n) { perRunSet(n); renderEditor(); } });
$('#sePerRun').addEventListener('change', (e) => { if (!seItem) return; perRunSet(perRunOf(e.target.value) || perRunNow()); e.target.value = String(perRunNow()); renderEditor(); });
$('#seLimit').addEventListener('click', (e) => { const b = e.target.closest('[data-l]'); if (b && seItem) { seItem.limit = b.dataset.l; renderEditor(); } });
$('#seOrder').addEventListener('click', (e) => { const b = e.target.closest('[data-o]'); if (b && seItem) { seItem.order = b.dataset.o; renderEditor(); } });
$('#seNewRound').onclick = async () => {
  const it = seItem; if (!it || !it.id) return;
  if (!(await api.confirm({ message: 'Start the round again?', detail: 'Every song of the folder can play again — also the ones that played in this round.', ok: 'Start again' }))) return;
  const r = await api.sched.newRound(it.id).catch(() => null);
  if (r) toast(r.msg || r.error || '');
  const l = await api.sched.list().catch(() => null);
  const now = l && l.ok && l.items.find(x => x.id === it.id);
  if (now && seItem === it) { it.rotation = now.rotation; renderEditor(); }
};
$('#seTimeKind').addEventListener('click', (e) => { const b = e.target.closest('[data-k]'); if (!b || !seItem) return; seKind = b.dataset.k; renderEditor(); $('#seTime').focus(); });
$('#seTimeAdd').onclick = () => {
  const byEnd = seKind === 'end', t = todOf($('#seTime').value), u = byEnd ? '' : todOf($('#seUntil').value);
  if (!t) { toast('Choose a time'); return; }
  if (!byEnd && !u && $('#seUntil').validity.badInput) { toast('Finish the “until” time, or empty it'); return; }
  if (u && u === t) { toast('The end time is the same as the start'); return; }
  if (byEnd && seItem.source !== 'folder' && seItem.songs.some(s => liveLinkOf(s.path))) { toast('A YouTube live has no length, so it can’t use “Ends at” — use “Starts at” with “until”'); return; }
  if (!seItem.times.includes(t)) seItem.times.push(t);
  seItem.finish = seItem.finish.filter(x => x !== t);      // (the same time again: as it is chosen now)
  if (byEnd) seItem.finish.push(t);
  seItem.ends = { ...(seItem.ends || {}) };
  if (u) seItem.ends[t] = u; else delete seItem.ends[t];
  $('#seUntil').value = ''; todWhole($('#seTime'));
  renderEditor();
};
$('#seTimes').addEventListener('click', (e) => {
  const b = e.target.closest('[data-t]'); if (!b) return;
  seItem.times = seItem.times.filter(t => t !== b.dataset.t);
  if (seItem.ends) delete seItem.ends[b.dataset.t];      // (its end goes with it)
  seItem.finish = seItem.finish.filter(t => t !== b.dataset.t);
  renderEditor();
});
$('#seCard').addEventListener('change', (e) => { seItem.card = e.target.value; renderEditor(); });
$('#seVol').addEventListener('input', (e) => { seItem.volume = +e.target.value; $('#seVolNum').textContent = e.target.value; });
// “fade the playing song out … s before the time” (off: the music fades out at the time)
const sePreSecs = () => Math.max(1, Math.min(300, Math.round(+$('#sePreSecs').value) || 10));
$('#seSoft').addEventListener('change', (e) => { if (!seItem) return; seItem.soft = +e.target.value; renderEditor(); });
$('#sePreOn').addEventListener('change', (e) => { if (!seItem) return; seItem.fadeBefore = e.target.checked ? sePreSecs() : 0; renderEditor(); });
$('#sePreSecs').addEventListener('input', () => { if (seItem && $('#sePreOn').checked) { seItem.fadeBefore = sePreSecs(); renderEditor(); } });
$('#sePreSecs').addEventListener('change', (e) => { e.target.value = sePreSecs(); if (seItem && $('#sePreOn').checked) { seItem.fadeBefore = sePreSecs(); renderEditor(); } });
$('#seAfter').addEventListener('click', (e) => { const b = e.target.closest('[data-a]'); if (b) { seItem.after = b.dataset.a; renderEditor(); } });
$('#seCancel').onclick = () => showSchedList();
$('#seSave').onclick = async () => {
  const it = seItem; if (!it) return;
  // the days; with “each day has its own time” its times are there (or the same ones for all days)
  const { error, times: all, ...days } = sePick.pack();
  if (error) { toast(error); return; }
  if (all) Object.assign(it, Days.split(all));
  const item = {
    id: it.id, name: $('#seName').value.trim(), songs: it.songs.map(s => ({ path: s.path, name: s.name, ...(s.from ? { from: s.from } : {}) })), times: days.own ? [] : it.times,
    source: it.source, folder: it.folder || '', perRun: it.perRun || 1, order: it.order, limit: it.limit, minutes: it.minutes || 5,
    ends: Object.fromEntries(Object.entries(it.ends || {}).filter(([t]) => it.times.includes(t) && !it.finish.includes(t))),
    finish: it.finish.filter(t => it.times.includes(t)), ...(seLen.secs > 0 ? { runSecs: seLen.secs } : {}),      // (runSecs: for the overlap warning)
    ...days, card: it.card || 'main', after: it.after || 'resume', volume: it.volume ?? 80, enabled: $('#seEnabled').checked,
    fadeBefore: isMainCard(it.card) && $('#sePreOn').checked ? sePreSecs() : 0, soft: isMainCard(it.card) ? +$('#seSoft').value || 0 : 0,
  };
  if (schedWarn && item.enabled) {
    const clash = schedOverlaps(item);
    if (clash.length) {
      const more = clash.length > 6 ? `\n… and ${clash.length - 6} more` : '';
      const ok = await api.confirm({ message: clash.length === 1 ? 'This schedule overlaps another one' : `This schedule overlaps ${clash.length} times`,
        detail: clash.slice(0, 6).map(c => '•  ' + c).join('\n') + more + '\n\nTwo schedules on the same sound card can’t play together: the one that starts later cuts in on the other. (“about”: a length worked out from the songs.)', ok: 'Save anyway' });
      if (!ok) return;
    }
  }
  const r = await api.sched.save(item).catch(e => ({ ok: false, error: String(e?.message || e) }));
  if (!r || !r.ok) { toast((r && r.error) || 'Could not save the schedule'); return; }
  toast(r.msg);
  showSchedList(); loadSchedules();
};

// ---- Settings › Scheduler ----
async function loadSchedSettings() {
  const r = await api.sched.list().catch(() => null);
  if (!r || !r.ok) return;
  SCHED = r;
  $('#setSchedOn').checked = !!r.on;
  const items = r.items || [];
  const next = items.filter(i => i.enabled && i.next && !i.done).sort((a, b) => (a.next.date + a.next.time).localeCompare(b.next.date + b.next.time))[0];
  $('#setSchedSum').innerHTML = !items.length ? 'No schedules yet.'
    : `${items.length} schedule${items.length === 1 ? '' : 's'}` + (!r.on ? ' · <b>all off</b>'
      : next ? ` · next: <b>${esc(next.next.today ? 'today ' + next.next.time : whenText(next.next))}</b> “${esc(next.name || (next.rotation && next.rotation.folderName) || (next.songs[0] && next.songs[0].name) || 'Schedule')}”` : '');
  const c = r.copies || {};
  const mb = (b) => (b >= 1048576 ? (b / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB');
  $('#setSchedFolder').textContent = (r.folder || '') +
    (c.count ? `  ·  ${c.count} cop${c.count === 1 ? 'y' : 'ies'} of network / USB songs (${mb(c.bytes)})` : '') +
    (r.waiting ? `  ·  ${r.waiting} waiting to be copied (drive not connected?)` : '');
}
$('#setSchedOn').addEventListener('change', async (e) => { const r = await api.sched.setOn(e.target.checked); if (r && r.msg) toast(r.msg); loadSchedSettings(); });
const schedFromSettings = async (add) => {
  if (settingsWin && !settingsWin.closed) settingsWin.close();
  window.focus();
  if (!lockOk(() => schedFromSettings(add))) return;
  openScheduler();
  if (add) { const r = await api.sched.list().catch(() => null); if (r && r.ok) { SCHED = r; renderSchedules(); } editSchedule(null); }
};
$('#setSchedOpen').onclick = () => schedFromSettings(false);
$('#setSchedAdd').onclick = () => schedFromSettings(true);
$('#setSchedFolderOpen').onclick = () => api.sched.openFolder();

// =====================================================================================================
// Options that are off until they are turned on in Settings: operator lock, keeping the computer awake,
// the daily backup, the announcement button, the overlap warning, skipping silence.
// =====================================================================================================
var schedWarn = false, trimOn = false, awake = { mode: 'off', from: '05:00', to: '22:00', screen: false };
function initOptions(cfg) {
  const l = cfg.operatorLock; lockCfg = l && l.on && l.hash && l.salt ? { on: true, salt: String(l.salt), hash: String(l.hash) } : { on: false };
  const a = cfg.announce || {}; annCfg = { on: !!a.on, level: [10, 20, 30, 40, 50].includes(+a.level) ? +a.level : 20 };
  schedWarn = !!cfg.schedOverlapWarn;
  trimOn = !!cfg.trimSilence;
  const k = cfg.keepAwake || {};
  awake = { mode: ['always', 'hours'].includes(k.mode) ? k.mode : 'off', from: todOf(k.from) || '05:00', to: todOf(k.to) || '22:00', screen: !!k.screen };
  { const f = cfg.fillFolder || {}; fill = { on: !!f.on, folder: String(f.folder || ''), order: f.order === 'name' ? 'name' : 'random', gaps: typeof f.gaps === 'boolean' ? f.gaps : null, soft: Math.max(1, Math.min(30, Math.round(+f.soft) || 5)) }; fillShow(); }
  recBounds = cfg.recBounds || null;
  stickWins = cfg.stickWins && typeof cfg.stickWins === 'object' ? { ...cfg.stickWins } : {};
  stopAts = (Array.isArray(cfg.stopAt) ? cfg.stopAt : []).filter(c => c && typeof c === 'object' && TOD.test(c.time || '')).map(stopAtClean);
  stopAtTick(); stopAtShow();
  recScheds = (Array.isArray(cfg.recSchedules) ? cfg.recSchedules : []).map(recSchedClean).filter(Boolean);
  recSchedRuns = cfg.recSchedRuns && typeof cfg.recSchedRuns === 'object' ? cfg.recSchedRuns : {};
  const rc = cfg.rec || {};
  recCfg = { source: String(rc.source || 'default'), sourceName: String(rc.sourceName || ''), format: ['mp3', 'wav', 'flac'].includes(rc.format) ? rc.format : 'mp3',
    kbps: [64, 96, 128, 192, 256, 320].includes(+rc.kbps) ? +rc.kbps : 192, mono: !!rc.mono,
    gain: Number.isFinite(+rc.gain) && rc.gain !== undefined ? Math.max(0, Math.min(200, Math.round(+rc.gain))) : 100, prefix: String(rc.prefix || '').slice(0, 60), confirmStop: rc.confirmStop !== false, markList: !!rc.markList,
    split: REC_SPLITS.includes(+rc.split) ? +rc.split : 0, silence: rc.silence !== undefined && REC_SILENCES.includes(+rc.silence) ? +rc.silence : 60 };
  recSetShow(); initRack(cfg); initCalendar(cfg);
  { const x = cfg.nowOut || {}; nowOut = { on: !!x.on && !!x.file, file: String(x.file || ''), text: String(x.text || '{song}'), idle: String(x.idle || '') }; nowShow(); if (nowOut.on) nowWrite(true); }
  $('#annOnSet').checked = annCfg.on; $('#annLevelSet').value = String(annCfg.level);
  $('#schedWarnSet').checked = schedWarn; $('#trimSilenceSet').checked = trimOn;
  { const x = cfg.exitLock || {}; exitCfg = x.mode === 'ask' ? { mode: 'ask' } : x.mode === 'code' && x.hash ? { mode: 'code', salt: String(x.salt || ''), hash: String(x.hash) } : { mode: 'off' }; }
  showAnnounce(); showAwake(); showLock(); showExit();
}

// ---------------- operator lock ----------------
// A PIN for Settings and the Scheduler. It is a lock against changes made by mistake, by people who only play the
// music — not a safe: the PIN's fingerprint is in the settings file, and whoever can edit that file can remove it.
var lockCfg = { on: false }, lockOpenUntil = 0, lockRetry = null, lockTries = 0, lockWaitUntil = 0;
const LOCK_MS = 120000;                           // how long it stays open after Settings / the Scheduler are closed
const lockActive = () => !!(lockCfg.on && lockCfg.hash);
const lockIsOpen = () => !lockActive() || Date.now() < lockOpenUntil;
async function pinHash(pin, salt) {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(salt + ':' + pin));
  return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
}
// true: go on. false: the PIN is being asked — retry (when given) runs after the right PIN
function lockOk(retry) {
  if (lockIsOpen()) { if (lockActive()) lockOpenUntil = Date.now() + LOCK_MS; return true; }
  lockRetry = typeof retry === 'function' ? retry : null;
  $('#pinIn').value = ''; $('#pinNote').hidden = true;
  $('#pinWhat').textContent = lockRetry ? 'Settings and the Scheduler are locked. Type the PIN to open them.' : 'Changing a schedule is locked. Type the PIN, then do it again.';
  if (!document.hasFocus()) api.showMain();
  openModal('#pinModal');
  setTimeout(() => $('#pinIn').focus(), 40);
  return false;
}
async function pinTry() {
  const left = Math.ceil((lockWaitUntil - Date.now()) / 1000);
  const note = (t) => { $('#pinNote').textContent = t; $('#pinNote').hidden = false; };
  if (left > 0) { note(`Too many wrong tries — wait ${left} s.`); return; }
  const pin = $('#pinIn').value.trim(); if (!pin) return;
  if ((await pinHash(pin, lockCfg.salt)) !== lockCfg.hash) {
    $('#pinIn').value = ''; $('#pinIn').focus();
    if (++lockTries >= 5) { lockTries = 0; lockWaitUntil = Date.now() + 30000; note('Wrong PIN — five wrong tries: wait 30 s.'); } else note('Wrong PIN.');
    return;
  }
  lockTries = 0; lockOpenUntil = Date.now() + LOCK_MS;
  $('#pinModal').hidden = true; showLock();
  const f = lockRetry; lockRetry = null;
  if (f) f(); else toast('Unlocked');
}
$('#pinOk').onclick = pinTry;
$('#pinCancel').onclick = () => { $('#pinModal').hidden = true; lockRetry = null; };
$('#pinIn').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); pinTry(); } else if (e.key === 'Escape') { e.preventDefault(); $('#pinCancel').click(); } e.stopPropagation(); });
function lockNow(quiet) {
  lockOpenUntil = 0;
  if (settingsWin && !settingsWin.closed) settingsWin.close();
  for (const id of ['#settingsModal', '#schedModal', '#calModal', ...($('#rackEditView').hidden ? [] : ['#rackModal'])]) { const m = document.querySelector(id); if (m) m.hidden = true; }
  showLock(); if (!quiet) toast('Locked — Settings and the Scheduler ask for the PIN');
}
function showLock() {
  const b = $('#lockBtn'), on = lockActive(), open = lockIsOpen();
  b.hidden = !on;
  if (on) { setIcon(b, open ? 'unlock' : 'lock'); b.title = open ? 'Operator lock: open now — click to lock' : 'Operator lock: Settings and the Scheduler ask for the PIN — click to unlock'; b.classList.toggle('lock-open', open); }
  const save = $('#lockSave'); if (!save) return;
  save.textContent = on ? 'Change the PIN' : 'Turn the lock on';
  $('#lockOff').hidden = !on;
  $('#lockPinLabel').textContent = on ? 'New PIN (4 to 8 digits)' : 'PIN (4 to 8 digits)';
  if (!$('#lockNote').dataset.keep) $('#lockNote').textContent = on ? 'The lock is on.' : 'The lock is off.';
  delete $('#lockNote').dataset.keep;
}
$('#lockBtn').onclick = () => { if (lockIsOpen()) lockNow(); else lockOk(); };
$('#lockSave').onclick = async () => {
  const a = $('#lockPin1').value.trim(), b = $('#lockPin2').value.trim();
  const say = (t) => { $('#lockNote').textContent = t; };
  if (!/^\d{4,8}$/.test(a)) { say('The PIN is 4 to 8 digits (numbers only).'); return; }
  if (a !== b) { say('The two PINs are not the same — type it again.'); return; }
  const salt = [...crypto.getRandomValues(new Uint8Array(12))].map(x => x.toString(16).padStart(2, '0')).join('');
  lockCfg = { on: true, salt, hash: await pinHash(a, salt) };
  api.setConfig({ operatorLock: lockCfg });
  lockOpenUntil = Date.now() + LOCK_MS;
  $('#lockPin1').value = ''; $('#lockPin2').value = '';
  $('#lockNote').dataset.keep = '1'; say('The lock is on. Write the PIN down somewhere safe — it can’t be shown again.');
  showLock(); toast('Operator lock: on');
};
$('#lockOff').onclick = () => {
  lockCfg = { on: false }; api.setConfig({ operatorLock: lockCfg }); lockOpenUntil = 0;
  showLock(); toast('Operator lock: off');
};
// open while Settings or the Scheduler is open, and for two minutes after — then locked again
setInterval(() => {
  if (!lockActive() || !lockOpenUntil) return;
  const inUse = (settingsWin && !settingsWin.closed) || !document.querySelector('#schedModal').hidden || !$('#calModal').hidden || (!$('#rackModal').hidden && !$('#rackEditView').hidden) || (document.querySelector('#settingsModal') && !document.querySelector('#settingsModal').hidden);
  if (inUse) { if (Date.now() < lockOpenUntil) lockOpenUntil = Date.now() + LOCK_MS; return; }
  if (Date.now() >= lockOpenUntil) { lockOpenUntil = 0; showLock(); }
}, 5000);

// ---------------- exit protection ----------------
// Settings › Exit protection: before the player closes it asks, or asks for a code. The main process holds the closing
// back and asks this window (api.exit); a window that doesn't answer never keeps the player open (main.js).
// The same small window asks for the code before the protection itself is changed.
// ---- the song playing now, in a text file (OBS and other programs read it): Settings › Extra features ----
var nowOut = { on: false, file: '', text: '{song}', idle: '' }, nowLast = null, nowTimer = null;
function nowWords() {
  const t = nowSong(), on = !!t && (gfPlaying() || (!audio.paused && !audio.ended));
  if (!on) return nowOut.idle;
  const j = gfOn() ? S.queue.indexOf(gapWall || S.queue[S.current]) : nextIndex(true, true), n = S.shuffle && !t.ff && !gfOn() ? null : S.queue[j];        // (at random: the next one is not known yet)
  const start = gfOn() ? new Date(gf.at || Date.now()) : plogCur && plogCur.t === t ? new Date(plogCur.at) : new Date();
  const v = { song: t.name || '', next: n ? n.name || '' : '', folder: t.rel ? t.rel.split(/[\\/]/).pop() : t.rootName || '', start: hmShow(`${String(start.getHours()).padStart(2, '0')}:${String(start.getMinutes()).padStart(2, '0')}`) };
  return (nowOut.text || '{song}').replace(/\{(song|next|folder|start)\}/gi, (_m, k) => v[k.toLowerCase()]);
}
// (a moment later: between two songs the player stops for an instant, and the file should not go empty then)
function nowSoon() { if (!nowOut || !nowOut.on || !nowOut.file || nowTimer) return; nowTimer = setTimeout(() => { nowTimer = null; nowWrite(); }, 400); }
function nowWrite(again = false) {
  if (!nowOut.on || !nowOut.file) return;
  const w = nowWords(); if (w === nowLast && !again) return;
  nowLast = w; api.nowFile.write(nowOut.file, w);
}
for (const e of ['playing', 'pause', 'ended', 'emptied']) audio.addEventListener(e, nowSoon);
api.nowFile.onSaid((bad) => { $('#nowBad').hidden = !bad; $('#nowBad').textContent = bad ? `The file could not be written: ${bad}` : ''; });
function nowShow() { $('#nowOn').checked = nowOut.on; $('#nowBox').hidden = !nowOut.on; $('#nowFile').textContent = nowOut.file || 'No file chosen yet'; $('#nowText').value = nowOut.text; $('#nowIdle').value = nowOut.idle; }
function nowSave() { api.setConfig({ nowOut: { ...nowOut } }); nowShow(); nowWrite(true); }
async function nowChoose() { const f = await api.nowFile.choose(nowOut.file).catch(() => ''); if (f) { if (nowOut.on && nowOut.file && nowOut.file !== f) api.nowFile.write(nowOut.file, ''); nowOut.file = f; } return !!f; }
$('#nowOn').addEventListener('change', async (e) => {
  if (!e.target.checked) { if (nowOut.file) api.nowFile.write(nowOut.file, ''); nowOut.on = false; nowLast = null; nowSave(); toast('Now-playing file: off'); return; }      // (left empty: OBS shows nothing old)
  if (!nowOut.file && !(await nowChoose())) { nowShow(); return; }
  nowOut.on = true; nowSave(); toast('The song playing now is written into the file');
});
$('#nowChoose').onclick = async () => { if (await nowChoose()) nowSave(); };
$('#nowText').addEventListener('change', (e) => { nowOut.text = e.target.value.trim() || '{song}'; nowSave(); });
$('#nowIdle').addEventListener('change', (e) => { nowOut.idle = e.target.value; nowSave(); });
var exitCfg = { mode: 'off' }, exitDone = null, exitTries = 0, exitWait = 0;
const exitHasCode = () => exitCfg.mode === 'code' && !!exitCfg.hash;
// → true: the code was right (or, without a code, “Close the player” was chosen)
function exitQuestion(closing) {
  if (exitDone) exitDone(false);
  return new Promise((done) => {
    const code = exitHasCode();
    $('#exitTitle').textContent = closing ? 'Close the player?' : 'Exit protection';
    $('#exitWhat').textContent = (closing ? 'The music stops, and no schedule or recording starts while the player is closed.' : 'It is protected by a code.') + (code ? ` Type the code to ${closing ? 'close it' : 'change it'}.` : '');
    $('#exitLine').hidden = !code; $('#exitIn').value = ''; $('#exitWrong').hidden = true;
    $('#exitMin').hidden = !closing; $('#exitCancel').textContent = closing ? 'Keep it open' : 'Cancel'; $('#exitOk').textContent = closing ? 'Close the player' : 'OK';
    openModal('#exitModal');
    setTimeout(() => (code ? $('#exitIn') : $('#exitCancel')).focus(), 40);
    exitDone = (ok) => { exitDone = null; $('#exitModal').hidden = true; done(ok); };
  });
}
async function exitTry() {
  if (!exitDone) return;
  if (exitHasCode()) {
    const say = (t) => { $('#exitWrong').textContent = t; $('#exitWrong').hidden = false; $('#exitIn').value = ''; $('#exitIn').focus(); };
    const left = Math.ceil((exitWait - Date.now()) / 1000);
    if (left > 0) { say(`Too many wrong tries — wait ${left} s.`); return; }
    const pin = $('#exitIn').value.trim(); if (!pin) { $('#exitIn').focus(); return; }
    if ((await pinHash(pin, exitCfg.salt)) !== exitCfg.hash) {
      if (++exitTries >= 5) { exitTries = 0; exitWait = Date.now() + 30000; say('Wrong code — five wrong tries: wait 30 s.'); } else say('Wrong code.');
      return;
    }
    exitTries = 0;
  }
  if (exitDone) exitDone(true);
}
$('#exitOk').onclick = exitTry;
$('#exitCancel').onclick = () => exitDone && exitDone(false);
$('#exitMin').onclick = () => { if (exitDone) exitDone(false); api.exit.minimize(); };
$('#exitIn').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); exitTry(); } else if (e.key === 'Escape') { e.preventDefault(); $('#exitCancel').click(); } e.stopPropagation(); });
// (closed with its ✕, a click beside it, or Esc: the same as “Keep it open”)
new MutationObserver(() => { if ($('#exitModal').hidden && exitDone) exitDone(false); }).observe($('#exitModal'), { attributes: true, attributeFilter: ['hidden'] });
api.exit.onAsk(() => { api.exit.shown(); exitQuestion(true).then(ok => { if (ok) { rememberPosition(); saveNow(); } api.exit.answer(ok); }); });
function showExit(want = exitCfg.mode) {
  const el = $('#exitMode'); if (!el) return;
  el.value = want;
  $('#exitCodeRow').hidden = want !== 'code';
  $('#exitCodeLabel').textContent = exitHasCode() ? 'New code (4 to 8 digits)' : 'Code (4 to 8 digits)';
  $('#exitSave').textContent = exitHasCode() ? 'Change the code' : 'Save the code';
  $('#exitNote').textContent = exitHasCode() ? 'The player asks for the code before it closes.' : want === 'code' ? 'Type a code twice and save it: until then the player closes as before.' : want === 'ask' ? 'The player asks before it closes.' : '';
}
function exitSet(x, words) { exitCfg = x; api.setConfig({ exitLock: x }); showExit(); toast(words); }
$('#exitMode').addEventListener('change', async (e) => {
  const want = e.target.value;
  if (want === 'code') { showExit('code'); $('#exitPin1').focus(); return; }
  if (exitHasCode()) { api.showMain(); if (!(await exitQuestion(false))) { showExit(); return; } }
  exitSet({ mode: want }, want === 'ask' ? 'The player asks before it closes' : 'Exit protection: off');
});
$('#exitSave').onclick = async () => {
  const a = $('#exitPin1').value.trim(), b = $('#exitPin2').value.trim(), say = (t) => { $('#exitNote').textContent = t; };
  if (!/^\d{4,8}$/.test(a)) { say('The code is 4 to 8 digits (numbers only).'); return; }
  if (a !== b) { say('The two codes are not the same — type it again.'); return; }
  if (exitHasCode()) { api.showMain(); if (!(await exitQuestion(false))) return; }
  const salt = [...crypto.getRandomValues(new Uint8Array(12))].map(x => x.toString(16).padStart(2, '0')).join('');
  $('#exitPin1').value = ''; $('#exitPin2').value = '';
  exitSet({ mode: 'code', salt, hash: await pinHash(a, salt) }, 'Exit protection: on');
  say('The player asks for the code before it closes. Write it down somewhere safe — it can’t be shown again.');
};

// ---------------- announcement button ----------------
function showAnnounce() {
  $('#annBtn').hidden = !annCfg.on;
  $('#app').classList.toggle('ann-on', annCfg.on);
  if (!annCfg.on && annOn) setAnnounce(false, true);
  requestAnimationFrame(() => typeof fitControls === 'function' && fitControls());
}
$('#annBtn').onclick = () => setAnnounce(!annOn);
$('#annOnSet').addEventListener('change', (e) => { annCfg.on = e.target.checked; api.setConfig({ announce: annCfg }); showAnnounce(); toast(annCfg.on ? 'Announcement button: shown beside the volume' : 'Announcement button: off'); });
$('#annLevelSet').addEventListener('change', (e) => { annCfg.level = +e.target.value || 20; api.setConfig({ announce: annCfg }); if (annOn) setAnnounce(true, true); });

// ---------------- warn when a saved schedule overlaps another ----------------
$('#schedWarnSet').addEventListener('change', (e) => { schedWarn = e.target.checked; api.setConfig({ schedOverlapWarn: schedWarn }); });
// the times of `item` that run into another schedule's (or its own), as lines of words
// how long a time of a schedule lasts: { m: minutes, sure } — until its end time, else the length of its songs (4 minutes
// for one not measured yet)
// (e: { t, until, finish } — as days.js gives the times of a day)
function schedTimeLen(it, e) {
  if (e.until) { let d = todSecs(e.until) - todSecs(e.t); if (d <= 0) d += 86400; return { m: d / 60, sure: true }; }
  if (e.finish && it.runSecs > 0) return { m: it.runSecs / 60, sure: true };
  if (it.source === 'folder' && it.folder) return it.limit === 'time' ? { m: it.minutes || 5, sure: true } : { m: (it.perRun || 1) * 4, sure: false };
  let secs = 0, sure = true;
  for (const s of it.songs || []) { const d = durations.get(s.path); if (d > 0) secs += d; else { secs += 240; sure = false; } }
  return { m: Math.max(1, secs / 60), sure };
}
// (the real days are compared, each with the times it has: also a time that runs past midnight into the next day's)
function schedOverlaps(item, others = (SCHED && SCHED.items) || []) {
  const today = new Date(), spans = new Map();
  const on = (it, day) => {                    // the times of a day: { a, b (ms), txt }
    const k = `${it === item ? '' : it.id} ${Days.ymd(day)}`;
    if (!spans.has(k)) spans.set(k, Days.on(it, day).map(e => {
      const l = schedTimeLen(it, e), at = todAt(e.t, day), ms = l.m * 60000, w = (x) => `${l.sure ? '' : 'about '}${hmOf(Math.round(x / 60000) * 60000)}`;
      return e.finish ? { a: at - ms, b: at, txt: `${w(at - ms)}–${e.t}` } : { a: at, b: at + ms, txt: `${e.t}–${e.until || w(at + ms)}` };
    }));
    return spans.get(k);
  };
  const dated = (it) => ['dates', 'period'].includes(Days.kind(it));
  // the days to look at: those of the one with a last day; of two that go on, a week
  const daysOf = (it) => { const l = [], end = Days.add(today, 7); for (const d of Days.next(it, today)) { if (!dated(it) && d >= end) break; l.push(d); } return l; };
  const out = new Map(), title = (it) => it.name || (it.rotation && it.rotation.folderName) || (it.songs && it.songs[0] && it.songs[0].name) || 'a schedule';
  const say = (words, day, only) => { if (!out.has(words)) out.set(words, only ? ` — ${dated(only) ? `on ${Days.dayWords(Days.ymd(day), today)}` : `on ${Days.DAY[day.getDay()]}`}` : ''); };
  const meet = (x, y) => x.a < y.b && y.a < x.b;
  for (const o of others) {
    if (!o || o.id === item.id || o.enabled === false || o.done || (o.card || 'main') !== (item.card || 'main')) continue;
    const byItem = dated(item) || !dated(o), only = [item, o].find(dated) || [item, o].find(Days.hasOwn) || null;
    for (const day of daysOf(byItem ? item : o)) for (const n of [0, -1, 1]) for (const p of on(byItem ? item : o, day)) for (const q of on(byItem ? o : item, Days.add(day, n))) {
      const [x, y] = byItem ? [p, q] : [q, p];
      if (meet(x, y)) say(`${x.txt} runs into “${title(o)}” (${y.txt})`, day, only);
    }
  }
  for (const day of daysOf(item)) {
    const l = on(item, day);
    l.forEach((x, i) => { for (const y of [...l.slice(i + 1), ...on(item, Days.add(day, 1))]) if (meet(x, y)) say(`${x.txt} runs into its own time ${y.txt}`, day, dated(item) || Days.hasOwn(item) ? item : null); });
  }
  return [...out].map(([w, d]) => w + d);
}

// ---------------- keep the computer awake ----------------
async function showAwake() {
  if (!$('#awakeMode')) return;
  $('#awakeMode').value = awake.mode; $('#awakeFrom').value = awake.from; $('#awakeTo').value = awake.to; $('#awakeScreen').checked = awake.screen;
  $('#awakeHours').hidden = awake.mode !== 'hours'; $('#awakeScreenRow').hidden = awake.mode === 'off';
  if (awake.mode === 'off') { $('#awakeNote').hidden = true; return; }
  const st = await api.awakeState().catch(() => null);
  $('#awakeNote').textContent = (st && st.on ? `Now: the computer is kept awake${st.screen ? ' (the screen too)' : ' (the screen may still turn off)'}. ` : 'Now: not kept awake (outside the hours). ') + (awake.mode === 'hours' ? '' : 'Only while BK Audio Player is open.');
  $('#awakeNote').hidden = false;
}
function saveAwake() {
  awake = { mode: $('#awakeMode').value, from: todOf($('#awakeFrom').value) || '05:00', to: todOf($('#awakeTo').value) || '22:00', screen: $('#awakeScreen').checked };
  api.setConfig({ keepAwake: awake });
  setTimeout(showAwake, 300);
}
for (const id of ['#awakeMode', '#awakeFrom', '#awakeTo', '#awakeScreen']) $(id).addEventListener('change', saveAwake);

// ---------------- a backup by itself every day ----------------
function showAutoBackup(st) {
  if (!st || !$('#abOn')) return;
  $('#abOn').checked = !!st.on; $('#abKeep').value = String(st.keep); $('#abFolder').textContent = st.folder || '';
  const when = (ms) => new Date(ms).toLocaleString([], { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  $('#abNote').textContent = (st.on ? 'On: one file a day, the first time the player is open that day. ' : 'Off. ') +
    (st.info ? `Last daily backup: ${when(st.info.at)}. ` : '') +
    (st.error ? `It could not be written (${when(st.error.at)}): ${st.error.msg} — it is tried again every 15 minutes.` : '');
  $('#abNote').classList.toggle('warn', !!st.error);
}
async function loadAutoBackup() { showAutoBackup(await api.autoBackup.get().catch(() => null)); }
$('#abOn').addEventListener('change', async (e) => { saveNow(); showAutoBackup(await api.autoBackup.set({ on: e.target.checked }).catch(() => null)); toast(e.target.checked ? 'Daily backup: on' : 'Daily backup: off'); });
$('#abKeep').addEventListener('change', async (e) => showAutoBackup(await api.autoBackup.set({ keep: +e.target.value || 14 }).catch(() => null)));
$('#abChoose').onclick = async () => showAutoBackup(await api.autoBackup.choose().catch(() => null));
$('#abOpen').onclick = () => api.autoBackup.open();
$('#abNow').onclick = async () => {
  saveNow(); const b = $('#abNow'); b.disabled = true;
  const st = await api.autoBackup.now().catch(() => null); b.disabled = false;
  showAutoBackup(st);
  if (st && st.result) toast(st.result.ok ? 'Backup written' : `The backup could not be written: ${st.result.error}`);
};

// ---------------- skip silence at the start and the end of songs ----------------
// Each file is measured once by the main process (silence.js): { a: silence at the start, b: at the end }, seconds.
var trims = new Map(), trimAsked = new Map(), trimSkip = -1, trimFired = -1;
const trimFor = (t) => trimOn && t && !isFolderEntry(t) && !t.yt && !isLive(t) && !isVideo(t) && !/^[a-z][a-z0-9+.-]+:\/\//i.test(t.path || '');
function trimAsk(t) {
  if (!trimFor(t)) return Promise.resolve(null);
  if (trims.has(t.path)) return Promise.resolve(trims.get(t.path));
  if (!trimAsked.has(t.path)) {
    trimAsked.set(t.path, Promise.resolve(api.silenceOf(t.path)).catch(() => null).then((r) => {
      trimAsked.delete(t.path);
      const v = r && (r.a >= 0.4 || r.b >= 0.8) ? { a: r.a >= 0.4 ? r.a : 0, b: r.b >= 0.8 ? r.b : 0 } : { a: 0, b: 0 };
      trims.set(t.path, v); return v;
    }));
  }
  return trimAsked.get(t.path);
}
// the silence at the end of the song playing now (0: none, or not skipped) — the smooth fade counts from there
function trimTail() {
  const t = S.queue[S.current], v = trimFor(t) && trims.get(t.path);
  return v && v.b && trimSkip !== playbackAttempt ? Math.max(0, v.b - 0.3) : 0;
}
// the start: a song that starts from its beginning starts at its first sound
function trimStart() {
  const t = S.queue[S.current]; if (!trimFor(t)) return;
  const attempt = playbackAttempt;
  trimAsk(t).then((v) => {
    if (!v || !v.a || attempt !== playbackAttempt || S.queue[S.current] !== t) return;
    if (audio.currentTime < v.a - 0.3 && audio.currentTime < 4) audio.currentTime = Math.max(0, v.a - 0.12);   // (not a song carried on from further in)
  });
}
audio.addEventListener('play', trimStart);
audio.addEventListener('playing', () => {             // (the song after this one is measured ahead of its turn)
  if (!trimOn) return;
  try { const j = nextIndex(true, true); if (j >= 0) trimAsk(S.queue[j]); } catch {}
});
// the end: when only silence is left, the song has ended
audio.addEventListener('timeupdate', () => {
  if (!trimOn || audio.paused || audio.seeking || fading || cutting) return;
  const t = S.queue[S.current], v = trimFor(t) && trims.get(t.path);
  if (!v || !v.b || trimSkip === playbackAttempt) return;
  const d = audio.duration, c = audio.currentTime;
  if (!isFinite(d) || d < 8 || c < d - v.b + 0.3 || c < 2) return;
  if (audio.loop) { audio.currentTime = Math.max(0, v.a - 0.12); return; }       // (Loop one: from its first sound again)
  if (trimFired === playbackAttempt) return;
  trimFired = playbackAttempt;
  songEnded();
});
// the user moved into the silence at the end: this time it plays to the file's end
audio.addEventListener('seeking', () => {
  const t = S.queue[S.current], v = trimFor(t) && trims.get(t.path), d = audio.duration;
  if (v && v.b && isFinite(d) && audio.currentTime >= d - v.b + 0.2) trimSkip = playbackAttempt;
});
$('#trimSilenceSet').addEventListener('change', (e) => {
  trimOn = e.target.checked; api.setConfig({ trimSilence: trimOn });
  toast(trimOn ? 'Skip silence at the start and end of songs: on' : 'Skip silence: off');
  if (trimOn && S.queue[S.current]) trimAsk(S.queue[S.current]);
});

// =====================================================================================================
// THE RECORDER — its own part of the app: sound from a microphone, a line input or a mixer (or what the player
// plays) is written to a file (MP3, WAV or FLAC) in the folder chosen. This is the engine; the screen is below.
// The sound is heard by a small worklet (rec-worklet.js) and sent on, piece by piece, to the main process,
// where ffmpeg writes the file as the recording goes on (recorder.js).
// =====================================================================================================
const REC_PLAYER = 'player';                     // the source “what this player plays”
const REC_COMPUTER = 'computer';                 // the source “everything this computer plays” (Windows only: a Mac gives no program its sound)
const REC_CARD = 'card:';                        // 'card:Speakers (Realtek)': everything that one sound card plays (Windows only; sound-card.js)
const REC_COMPUTER_OK = api.platform === 'win32';
const REC_SPLITS = [0, 15, 30, 60, 120, 240], REC_SILENCES = [0, 30, 60, 120, 300];
const REC_MIN_FREE = 500 * 1048576;              // a recording stops, and is saved, before the drive is full
var recCfg = { source: 'default', sourceName: '', format: 'mp3', kbps: 192, mono: false, gain: 100, prefix: '', confirmStop: true, markList: false, split: 0, silence: 60 };   // gain: the recording volume, 0–200 % · split: a new file every … minutes · silence: warn after … seconds without sound
var rec = { on: false, paused: false, starting: false, ctx: null, stream: null, src: null, node: null, mute: null, tap: null, source: '', file: '', frames: 0, rate: 48000, peak: [0, 0], peakAt: 0, at: 0, stopAt: 0, away: 0, awayNo: 0, inAt: 0, gap: false, stuck: 0, listeners: new Set() };
const recEmit = () => { for (const f of rec.listeners) { try { f(); } catch {} } };
const recSecs = () => rec.frames / (rec.rate || 48000);
const recSaveCfg = () => api.setConfig({ rec: recCfg });
const REC_GROUPS = ['What comes in — microphones, line inputs, mixers', 'This player', 'What a sound card plays — from every program'];
const recCardName = (label) => String(label || '').replace(/\s*\([0-9a-f]{4}:[0-9a-f]{4}\)$/i, '').trim();      // (without the USB numbers the browser engine adds: Windows' own name)
// the choices of a “Record from” list, in their groups — with the one chosen before, also while it is not connected
function recOptions(list, id, name) {
  const opt = (o) => `<option value="${esc(o.id)}">${esc(o.label)}</option>`;
  return REC_GROUPS.map(g => { const l = list.filter(o => o.group === g); return l.length ? `<optgroup label="${esc(g)}">${l.map(opt).join('')}</optgroup>` : ''; }).join('')
    + (list.some(o => o.id === id) ? '' : `<option value="${esc(id)}">${esc(name.replace(REC_CARD, '') || 'The input chosen before')} — not connected</option>`);
}
// the inputs to choose from: every sound input Windows / macOS has, and the player itself
async function recSources() {
  let devs = [], outs = [];
  try {
    const all = await navigator.mediaDevices.enumerateDevices();
    devs = all.filter(d => d.kind === 'audioinput'); outs = all.filter(d => d.kind === 'audiooutput' && d.deviceId !== 'default' && d.deviceId !== 'communications');
  } catch {}
  const out = [], seen = new Set();
  for (const [n, d] of devs.entries()) {
    if (seen.has(d.deviceId)) continue; seen.add(d.deviceId);
    let label = d.label || `Sound input ${n + 1}`;
    if (d.deviceId === 'default') label = 'System default' + (d.label ? ` (${d.label.replace(/^Default\s*-\s*/i, '')})` : '');
    if (d.deviceId === 'communications') label = 'Communications' + (d.label ? ` (${d.label.replace(/^Communications\s*-\s*/i, '')})` : '');
    out.push({ id: d.deviceId, label, name: d.deviceId === 'default' ? '' : (d.label || ''), group: REC_GROUPS[0] });
  }
  out.push({ id: REC_PLAYER, label: 'What this player plays (the music, as it goes to the sound card)', words: 'What this player plays', name: '', group: REC_GROUPS[1] });
  if (REC_COMPUTER_OK) {
    out.push({ id: REC_COMPUTER, label: 'The default sound card of Windows, whichever it is', words: 'What the default sound card plays', name: '', group: REC_GROUPS[2] });
    for (const name of new Set(outs.map(d => recCardName(d.label)).filter(Boolean))) out.push({ id: REC_CARD + name, label: name, words: `What “${name}” plays`, name: REC_CARD + name, group: REC_GROUPS[2] });
  }
  // the input chosen before, found again by its name when Windows gave it another id
  if (!out.some(o => o.id === recCfg.source)) {
    const same = recCfg.sourceName && out.find(o => o.name === recCfg.sourceName);
    if (same) { recCfg.source = same.id; recSaveCfg(); }
  }
  return out;
}
function recWhy(err) {
  const n = err && err.name;
  if (n === 'NotFoundError' || n === 'OverconstrainedError') return 'That sound input is not connected';
  if (n === 'NotAllowedError' || n === 'SecurityError') return isMac ? 'macOS does not let BK Audio Player use the microphone (System Settings › Privacy & Security › Microphone)' : 'Windows does not let apps use the microphone (Settings › Privacy & security › Microphone)';
  if (n === 'NotReadableError') return 'The sound input is in use by another program, or it gave no sound';
  return String((err && err.message) || err || 'unknown problem');
}
// the source is let go (its meters stop)
async function recClose() {
  if (rec.on) return;
  const inp = rec.inp;
  Object.assign(rec, { inp: null, ctx: null, source: '', peak: [0, 0] });
  if (inp) await inp.close();
  recEmit();
}
// the source is opened: its level meters move; nothing is written until recStart. One opening at a time (two at
// once left two listeners, and every block was written twice)
let recOpening = Promise.resolve();
function recListen(sourceId = recCfg.source) {
  const p = recOpening.then(() => recOpenInput(sourceId));
  recOpening = p.catch(() => {});
  return p;
}
async function recOpenInput(sourceId) {
  if (rec.on || (rec.starting && rec.ctx && rec.source === sourceId)) return;
  await recClose();
  const inp = await recInput(sourceId, recCfg.gain, recPiece, (lost) => { if (rec.inp === lost) recLost(); });
  Object.assign(rec, { inp, ctx: inp.ctx, source: sourceId, rate: inp.rate, heardAt: performance.now(), peakAt: performance.now(), gap: false });
  recEmit();
}
// a sound source is opened and listened to (the Recorder, and Recorders 1–3 — each opens its own):
//   onPiece({ pcm, peak: [left, right] }) about twelve times a second · onLost(input): it was unplugged
//   again: { rate } — it is opened again for a file that goes on: at that rate, and only when sound really comes in
// → { ctx, rate, who: (promise) which input it is, setGain(0–200), close() }
const REC_QUIET = 0.001;                         // (−60 dB: below it, nothing is heard)
async function recInput(sourceId, gain, onPiece, onLost, again = null) {
  if (String(sourceId).startsWith(REC_CARD)) return recCard(sourceId.slice(REC_CARD.length), gain, onPiece, onLost);
  let stream, tap = null;
  if (sourceId === REC_PLAYER) {
    await audioGraph(); routeAudio(); applyVolume();
    if (actx.state !== 'running') actx.resume().catch(() => {});
    tap = actx.createMediaStreamDestination(); aVol.connect(tap); stream = tap.stream;
  } else if (sourceId === REC_COMPUTER) {
    if (!REC_COMPUTER_OK) throw new Error('What the computer plays can only be recorded on Windows');
    // (Windows gives the sound only together with a picture of the screen: the picture is let go at once)
    stream = await navigator.mediaDevices.getUserMedia({ audio: { mandatory: { chromeMediaSource: 'desktop' } }, video: { mandatory: { chromeMediaSource: 'desktop', maxWidth: 16, maxHeight: 16, maxFrameRate: 1 } } });
    stream.getVideoTracks().forEach(t => { t.stop(); stream.removeTrack(t); });
  } else {
    // (without the system's permission a Mac gives silence, not an error: asked for first, and said when refused)
    const mic = await api.rec.mic().catch(() => 'granted');
    if (mic !== 'granted') throw Object.assign(new Error('no permission to use a sound input'), { name: 'NotAllowedError' });
    stream = await navigator.mediaDevices.getUserMedia({ video: false, audio: {
      ...(sourceId && sourceId !== 'default' ? { deviceId: { exact: sourceId } } : {}),
      echoCancellation: false, noiseSuppression: false, autoGainControl: false, channelCount: { ideal: 2 } } });   // (the sound as it is: nothing "improved")
  }
  const ctx = new AudioContext({ latencyHint: 'playback', ...(again ? { sampleRate: again.rate } : {}) });
  try {
    const own = sourceId !== REC_PLAYER && sourceId !== REC_COMPUTER;            // (a sound input of the computer)
    if (again && own && !(await recHears(stream.getAudioTracks()[0]))) throw new Error('no sound comes in yet');
    await ctx.audioWorklet.addModule('rec-worklet.js');
    const src = ctx.createMediaStreamSource(stream);
    const node = new AudioWorkletNode(ctx, 'bk-rec', { numberOfInputs: 1, numberOfOutputs: 1, outputChannelCount: [2], channelCount: 2, channelCountMode: 'explicit', channelInterpretation: 'speakers' });
    const mute = ctx.createGain(); mute.gain.value = 0;                 // (it is only listened to, never played back)
    const vol = ctx.createGain(); vol.gain.value = gain / 100;          // the recording volume (the meters show the sound after it)
    src.connect(vol); vol.connect(node); node.connect(mute); mute.connect(ctx.destination);
    node.port.onmessage = (e) => onPiece(e.data);
    if (ctx.state !== 'running') await ctx.resume().catch(() => {});
    const inp = { ctx, rate: ctx.sampleRate, closed: false, who: own ? recWho(sourceId, stream.getAudioTracks()[0]) : Promise.resolve(null),
      setGain: (v) => vol.gain.setTargetAtTime(v / 100, ctx.currentTime, 0.02),
      close: async () => {
        if (inp.closed) return; inp.closed = true;
        try { node.port.onmessage = null; node.disconnect(); src.disconnect(); vol.disconnect(); mute.disconnect(); } catch {}
        try { if (tap && aVol) aVol.disconnect(tap); } catch {}
        try { if (!tap) stream.getTracks().forEach(t => t.stop()); } catch {}
        try { await ctx.close(); } catch {}
      } };
    // the input was unplugged: what was recorded is saved
    stream.getAudioTracks().forEach(t => t.addEventListener('ended', () => { if (!inp.closed) onLost(inp); }));
    return inp;
  } catch (err) {
    try { if (tap && aVol) aVol.disconnect(tap); else stream.getTracks().forEach(t => t.stop()); await ctx.close(); } catch {}
    throw err;
  }
}
// what one sound card plays: the main process listens to it and sends the sound on; the volume and the loudest value are done here
const recCards = new Map();
api.card.onData((id, buf) => { const c = recCards.get(id); if (c) c.data(buf); });
api.card.onEnded((id) => { const c = recCards.get(id); if (c) { recCards.delete(id); c.lost(); } });
async function recCard(name, gain, onPiece, onLost) {
  const r = await api.card.open(name);
  if (!r || !r.ok) throw new Error((r && r.error) || 'The sound card can’t be listened to');
  let g = gain / 100;
  const inp = { ctx: null, rate: r.rate, closed: false, who: Promise.resolve(null), setGain: (v) => { g = v / 100; }, close: async () => { if (inp.closed) return; inp.closed = true; recCards.delete(r.id); api.card.close(r.id); } };
  inp.ctx = inp;
  recCards.set(r.id, { data: (buf) => {
    const s = new Int16Array(buf.slice().buffer), peak = [0, 0];
    for (let i = 0; i < s.length; i++) {
      let v = s[i];
      if (g !== 1) { v = Math.round(v * g); v = s[i] = v > 32767 ? 32767 : v < -32768 ? -32768 : v; }
      if (v < 0) v = -v;
      if (v > peak[i & 1]) peak[i & 1] = v;
    }
    onPiece({ pcm: s.buffer, peak: [peak[0] / 32768, peak[1] / 32768] });
  }, lost: () => { if (!inp.closed) { inp.closed = true; onLost(inp); } } });
  return inp;
}
// ---- the sound goes away while it records (a cable, a USB card that is gone for a moment): the recording waits for it
// and goes on in the same file; the time between is silence, so the file keeps to the clock. The same for the Recorder
// and Recorders 1–3. r: rec or one of the rack — { on, paused, rate, frames, inp, away: since when it waits (0: it does
// not), awayNo, inAt: when the last sound came, gap: silence is still to be written } ----
const REC_WAIT = 60000;                          // it waits for a minute; then the file is saved (a planned recording is tried again)
const recSleep = (ms) => new Promise(r => setTimeout(r, ms));
// sound really comes in: a card that is just coming up can be opened and give nothing
async function recHears(track, ms = 3000) {
  if (typeof MediaStreamTrackProcessor !== 'function' || !track) return true;
  const t = track.clone(); let rd = null;
  try {
    rd = new MediaStreamTrackProcessor({ track: t }).readable.getReader();
    const r = await Promise.race([rd.read(), recSleep(ms)]);
    if (r && r.value) r.value.close();
    return !!(r && r.value);
  } catch { return true; } finally { if (rd) rd.cancel().catch(() => {}); t.stop(); }
}
const recInputs = async () => (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === 'audioinput');
// which input it is: { id, name } — “System default” stands for the one that is the default at this moment
async function recWho(sourceId, track) {
  const name = (track && track.label) || '';
  try {
    if (sourceId !== 'default' && sourceId !== 'communications') return { id: sourceId, name };
    const l = await recInputs(), d = l.find(x => x.deviceId === sourceId);
    const real = d && l.find(x => x.deviceId !== 'default' && x.deviceId !== 'communications' && x.groupId === d.groupId && x.label && d.label.endsWith(x.label));
    return real ? { id: real.deviceId, name: real.label } : { id: sourceId, name: (d && d.label) || name };
  } catch { return { id: sourceId, name }; }
}
// the id of the same input now, '' while it is not there — never another one, also when it is the default meanwhile.
// had: the inputs that were there when it went away (Windows may give it another id when it comes back)
async function recAgainId(source, who, had = null) {
  if (source === REC_PLAYER || source === REC_COMPUTER || source.startsWith(REC_CARD) || !who) return source;
  const l = await recInputs(), o = l.find(d => d.deviceId === who.id);
  if (o) return who.id !== 'default' && who.id !== 'communications' || o.label === who.name ? who.id : '';
  const same = l.find(d => d.label && d.label === who.name && d.deviceId !== 'default' && d.deviceId !== 'communications' && !(had && had.has(d.deviceId)));
  return same ? same.deviceId : '';
}
// the time since the last sound goes into the file as silence
function recFill(r, send, until = Date.now()) {
  let n = Math.round((until - r.inAt) / 1000 * r.rate);
  r.inAt = Math.max(r.inAt, until);
  if (n <= 0 || !r.on || r.paused) return;
  r.frames += n;
  for (; n > 0; n -= r.rate) send(new ArrayBuffer(Math.min(n, r.rate) * 4));
}
// a piece of sound for the file (the first one after a gap: the silence goes before it)
function recPut(r, pcm, send) {
  const now = Date.now(), n = pcm.byteLength / 4;
  if (r.gap) { r.gap = false; recFill(r, send, now - n / r.rate * 1000); }
  r.inAt = now;
  if (r.on && !r.paused) { r.frames += n; send(pcm); }
}
// it is opened again as soon as it is there → 'back', 'late' (not within a minute) or 'over' (stopped meanwhile)
// o: { source, gain: () => 0–200, onPiece, onLost }
async function recComeBack(r, o) {
  const no = ++r.awayNo, was = r.inp, who = was ? await was.who.catch(() => null) : null, over = () => r.awayNo !== no || !r.on;
  if (over()) return 'over';
  const card = o.source.startsWith(REC_CARD), had = new Set((await recInputs().catch(() => [])).map(d => d.deviceId));
  r.who = who; r.inp = null;
  if (was) was.close();
  for (;;) {
    if (over()) return 'over';
    if (!r.paused && Date.now() - r.away >= REC_WAIT) return 'late';
    let inp = null, open = false, gone = false;
    try {
      const id = await recAgainId(o.source, who, had);
      if (id) {
        const p = recInput(id, o.gain(), (d) => { if (open) o.onPiece(d); }, (lost) => { gone = true; if (open) o.onLost(lost); }, { rate: r.rate });
        inp = await Promise.race([p, recSleep(card ? 25000 : 8000)]);
        if (!inp) p.then(late => late.close()).catch(() => {});                 // (it does not answer: tried anew)
      }
    } catch {}
    if (inp && (over() || gone || inp.rate !== r.rate)) { await inp.close(); inp = null; if (over()) return 'over'; }
    if (inp) { open = true; r.inp = inp; r.away = 0; r.peakAt = r.heardAt = performance.now(); return 'back'; }
    await recSleep(card ? 1500 : 300);
  }
}
// when a planned recording that ended too early starts again (a short file: a minute later, so no row of tiny files is made)
const recAgainAt = (began, now = Date.now()) => now + (now - began >= 60000 ? 5000 : 60000);
const recAwayWords = (ms) => { const s = Math.max(1, Math.round(ms / 1000)); return s === 1 ? 'a second' : `${s} seconds`; };
const recLog = (words) => api.rec.log(`●  Recorder: ${words}`);
const recPiece = (d) => {
  rec.peak = d.peak; rec.peakAt = performance.now();
  if (Math.max(d.peak[0], d.peak[1]) > REC_QUIET) rec.heardAt = rec.peakAt;
  recPut(rec, d.pcm, api.rec.data);
};
async function recLost(why = 'the sound input went away') {
  if (!rec.on) return recClose();
  if (rec.away) return;
  const source = rec.source, from = rec.inAt;
  Object.assign(rec, { away: rec.paused ? Date.now() : from, gap: true, ctx: null, quiet: false, peak: [0, 0] });
  toast(`Recorder: ${why} — the recording waits for it`, 9000); recLog(`⚠ ${why} — the recording waits for it`); recEmit();
  const w = await recComeBack(rec, { source, gain: () => recCfg.gain, onPiece: recPiece, onLost: (lost) => { if (rec.inp === lost) recLost(); } });
  if (w === 'over') return;
  if (w === 'back') {
    rec.ctx = rec.inp.ctx;
    const words = `the sound is back after ${recAwayWords(Date.now() - from)} — the recording goes on in the same file`;
    toast(`Recorder: ${words}`, 5000); recLog(words); recEmit();
    return;
  }
  const plan = rec.sched, r = await recStop(true), again = plan ? ` — it is tried again${plan.endAt ? ` until ${hmOf(plan.endAt)}` : ''}` : '';
  await recClose();
  if (r && r.ok) recLastSaved = r;
  recProblem = r && r.ok ? `The sound did not come back: what was recorded is saved (${fmtTime(Math.round(r.secs))})${again}` : `The sound did not come back, and the recording could not be saved: ${(r && r.error) || 'unknown problem'}${again}`;
  toast(`Recorder: ${recProblem}`, 12000); recLog('⚠ ' + recProblem[0].toLowerCase() + recProblem.slice(1)); recUi();
}
// the recording volume: 100 % is the sound as it comes in, up to 200 % for a quiet input
function recSetGain(v, keep = true) {
  recCfg.gain = Math.max(0, Math.min(200, Math.round(+v) || 0));
  if (rec.inp) rec.inp.setGain(recCfg.gain);
  if (keep) recSaveCfg();
}
// the file's name: what Settings › Recording says it starts with, then the date and time
function recFileName(at = new Date(), start = recCfg.prefix) {
  const p = (n) => String(n).padStart(2, '0');
  return `${String(start || '').trim() || 'Recording'} ${at.getFullYear()}-${p(at.getMonth() + 1)}-${p(at.getDate())} ${p(at.getHours())}-${p(at.getMinutes())}-${p(at.getSeconds())}`;
}
// name: the file's name (empty: “Recording 2026-12-09 19-50-12”, or the start chosen in Settings)
// a planned recording that starts again — need: the space it wants on the drive · who: the input it had (“System default” may be another one now)
async function recStart(name = recFileName(), { need = REC_MIN_FREE, who = null } = {}) {
  if (rec.on || rec.starting) return { error: 'A recording is already running' };
  rec.starting = true;
  try {
    await recOpening;      // (the input still being opened: that one is used)
    const free = await api.rec.free().catch(() => null);
    if (free !== null && free < need) return { error: `Only ${recMb(free)} is free on the drive of the recordings folder — choose another folder in Settings › Recording` };
    const source = who && recCfg.source === 'default' ? await recAgainId('default', who) : recCfg.source;
    if (!source) return { error: `“${who.name}” is not connected` };
    if (!rec.ctx || rec.source !== source) await recListen(source);
    const r = await api.rec.start({ name, format: recCfg.format, kbps: recCfg.kbps, mono: recCfg.mono, rate: rec.rate, markList: recCfg.markList });
    if (!r || !r.ok) return { error: (r && r.error) || 'The recording could not start' };
    Object.assign(rec, { on: true, paused: false, frames: 0, file: r.file, at: Date.now(), marks: 0, lastMark: null, sched: null, stopAt: 0, splitAt: recNextFile(recCfg.split), parts: 1, heardAt: performance.now(), peakAt: performance.now(), inAt: Date.now(), quiet: false, away: 0, gap: false, stuck: 0, who: null });
    recFreeAt = 0;
    recEmit();
    return r;
  } catch (err) { return { error: recWhy(err) }; }
  finally { rec.starting = false; }
}
function recPause(on = !rec.paused) {
  if (!rec.on || !!on === rec.paused) return;
  if (rec.away) { if (on) recFill(rec, api.rec.data); else rec.away = rec.inAt = Date.now(); }       // (while it waits for the sound: the pause itself is not in the file)
  rec.paused = !!on; recEmit();
}
// a marker at this moment of the recording ("Marker 01", "Marker 02" …, as Adobe Audition names them): it is kept in
// the file itself (WAV, MP3) or in a list beside it, and shows at its place when the recording is opened in an editor
async function recMark(name) {
  if (!rec.on) return null;
  if (rec.away) recFill(rec, api.rec.data);      // (it waits for the sound: the marker stands at its time)
  const r = await api.rec.mark(name).catch(e => ({ error: String((e && e.message) || e) }));
  if (!r || !r.ok) { toast(`Recorder: ${(r && r.error) || 'the marker could not be placed'}`); return r; }
  rec.marks = r.count; rec.lastMark = r;
  if (!r.same) toast(`${r.name} — at ${recClock(r.secs)} of the recording`);
  for (const b of [$('#recMarkBtn'), recEl('recMarkW')]) if (b) { b.classList.add('hit'); setTimeout(() => b.classList.remove('hit'), 500); }
  recEmit();
  return r;
}
// the file is finished: { ok, file, size, secs } — the source stays open (its meters go on) until recClose
// again: it ended too early — a planned recording is not done with it, it starts again as soon as it can
async function recStop(again = false) {
  if (!rec.on) return { error: 'Nothing is being recorded' };
  recSchedOver(again); recOff();
  const r = await api.rec.stop().catch(e => ({ error: String((e && e.message) || e) }));
  recEmit();
  return r;
}
const recOff = () => Object.assign(rec, { on: false, paused: false, stopAt: 0, away: 0, awayNo: rec.awayNo + 1, gap: false });
// the file could not be written any more (the disk is full, the drive went away)
api.onRecEnded((info) => {
  if (!rec.on) return;
  const plan = rec.sched; recSchedOver(true); recOff();
  recProblem = `The recording stopped: ${(info && info.error) || 'the file could not be written'}${plan ? ' — it is tried again' : ''}`;
  toast(recProblem, 9000); recLog('⚠ ' + recProblem[0].toLowerCase() + recProblem.slice(1)); recEmit();
});
// ---- while it records: a new file every … minutes, a warning when no sound comes in, and the drive's free space ----
// the next time of the clock a new file begins: every hour is on the hour (0: never). A file is never shorter than a minute
function recNextFile(minutes, now = Date.now()) {
  if (!(minutes > 0)) return 0;
  const d = new Date(now), midnight = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(), step = minutes * 60000;
  let at = midnight + (Math.floor((now - midnight) / step) + 1) * step;
  if (at - now < 60000) at += step;
  return at;
}
// the next file of the same recording; nothing is lost between the two (recorder.js)
async function recNext() {
  if (rec.away) recFill(rec, api.rec.data);      // (it waits for the sound: each file still has its own time)
  rec.splitAt = recNextFile(recCfg.split);
  const name = rec.sched && rec.sched.file ? recFileName(new Date(), rec.sched.file) : recFileName();
  const r = await api.rec.next(name).catch(e => ({ error: String((e && e.message) || e) }));
  if (!rec.on) return;
  if (!r || !r.ok) { toast(`Recorder: the next file could not be opened — it goes on in the same file (${(r && r.error) || 'unknown problem'})`); return; }
  Object.assign(rec, { file: r.file, frames: (r.bytes || 0) / 4, marks: 0, lastMark: null, parts: (rec.parts || 1) + 1 });
  recEmit();
}
var recFreeAt = 0, recCareBusy = false;
setInterval(async () => {
  if (!rec.on || recCareBusy) return;
  recCareBusy = true;
  try {
    const now = performance.now();
    if (rec.paused || rec.away) rec.heardAt = now;
    rec.stuck = !rec.away && now - rec.peakAt > 6000 ? rec.stuck + 1 : 0;
    if (rec.stuck > 2) { rec.stuck = 0; recLost('the sound input stopped answering'); }     // (not at once: after the computer slept it may only be late)
    const quiet = recCfg.silence > 0 && now - rec.heardAt > recCfg.silence * 1000;
    if (quiet !== rec.quiet) {
      rec.quiet = quiet; recEmit();
      if (quiet) toast(`Recorder: it records, but no sound has come in for ${recSilenceWords(recCfg.silence)} — look at the cable, the mixer or the microphone`, 9000);
    }
    if (rec.splitAt && Date.now() >= rec.splitAt && !rec.paused && !(recStopTime() && recStopTime() - Date.now() < 5000)) await recNext();
    if (now - recFreeAt > 10000) {
      recFreeAt = now;
      const free = await api.rec.free().catch(() => null);
      if (rec.on && free !== null && free < REC_MIN_FREE) {
        const plan = rec.sched;
        await recFinish(true);
        recProblem = `The recording was stopped and saved: only ${recMb(free)} is free on that drive${plan ? ' — it is tried again when there is more' : ''}`;
        toast(recProblem, 12000); recLog('⚠ ' + recProblem[0].toLowerCase() + recProblem.slice(1)); recUi();
      }
    }
  } catch {} finally { recCareBusy = false; }
}, 1000);
const recSilenceWords = (s) => s < 60 ? `${s} seconds` : s === 60 ? 'a minute' : `${Math.round(s / 60)} minutes`;
const recSplitWords = (m) => !m ? 'one file' : m < 60 ? `a new file every ${m} min` : m === 60 ? 'a new file every hour' : `a new file every ${m / 60} hours`;
// (the window closing: the main process asks first, and finishes the file itself — nothing is stopped from here)
// ---------------- the Recorder's window (top bar › the round record button) ----------------
// Only what is needed while recording: Record, Pause, Stop, the level meters and the recording volume. What is
// recorded from, the format and the folder are in Settings › Recording.
var recWin = null, recBounds = null, recShown = [0, 0], recHold = [0, 0], recHoldAt = [0, 0], recLastSaved = null, recProblem = '', recFolderNow = '', recSourceList = [];
const recEl = (id) => (recWin && !recWin.closed ? recWin.document.getElementById(id) : null);
const recClock = (secs) => { secs = Math.max(0, Math.floor(secs)); return `${String(Math.floor(secs / 3600)).padStart(2, '0')}:${String(Math.floor((secs % 3600) / 60)).padStart(2, '0')}:${String(secs % 60).padStart(2, '0')}`; };
const recMb = (b) => b >= 1073741824 ? (b / 1073741824).toFixed(2) + ' GB' : b >= 1048576 ? (b / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB';
const recFmtWords = () => recCfg.format === 'mp3' ? `MP3 ${recCfg.kbps} kbps${recCfg.mono ? ', mono' : ''}` : `${recCfg.format.toUpperCase()}${recCfg.mono ? ', mono' : ''}`;
const recSourceWords = () => { const o = recSourceList.find(s => s.id === recCfg.source); return o ? o.words || o.label : recCfg.source === REC_PLAYER ? 'What this player plays' : recCfg.sourceName.replace(REC_CARD, '') || 'System default'; };
const recPerHour = (c = recCfg) => c.format === 'mp3' ? c.kbps * 125 * 3600 : 48000 * (c.mono ? 2 : 4) * 3600 * (c.format === 'flac' ? 0.6 : 1);
// about how big the file is by now (FLAC: about 60% of WAV)
function recSizeNow() {
  const s = recSecs(), wav = rec.rate * (recCfg.mono ? 2 : 4) * s;
  return recCfg.format === 'mp3' ? recCfg.kbps * 125 * s : recCfg.format === 'flac' ? wav * 0.6 : wav;
}
async function openRecorder() {
  if (recWin && !recWin.closed) { recWin.focus(); return; }
  const b = recBounds || {};
  const w = b.w || 380, h = 400;                 // (the height follows what the window shows: recFit)
  const x = b.x ?? (window.screenX + 40), y = b.y ?? (window.screenY + 90);       // (at the left: Settings opens at the right, so the two are seen side by side)
  const win = window.open('', 'apRecorder', `width=${w},height=${h},left=${x},top=${y}`);
  if (!win) return toast('Could not open the Recorder');
  recWin = win;
  const d = win.document;
  d.open();
  d.write(`<!DOCTYPE html><html><head><meta charset="UTF-8"><title>Recorder — ${esc(windowTitle())}</title>
    <link rel="stylesheet" href="${new URL('styles.css', location.href).href}"></head>
    <body><div id="app" class="rec-window"><div class="rec-box" id="recBox">
      <div class="rec-top"><span class="rec-dot" id="recDot"></span><span class="rec-time" id="recTime">00:00:00</span><span class="rec-count" id="recCount" hidden>${svg('stop')}<b id="recCountT"></b></span></div>
      <div class="rec-status" id="recStatus">Ready</div>
      <div class="rec-meters" title="How loud the sound comes in. Green and yellow are good; red at the right end is too loud (it will sound distorted) — turn the recording volume down.">
        <div class="rec-m"><span>L</span><div class="rec-bar"><i id="recL"></i><b id="recLp"></b></div></div>
        <div class="rec-m"><span>R</span><div class="rec-bar"><i id="recR"></i><b id="recRp"></b></div></div>
      </div>
      <div class="rec-btns">
        <button id="recGo" class="rec-go">${svg('rec')}<span>Record</span></button>
        <button id="recPauseBtn" disabled>${svg('pause')}<span>Pause</span></button>
        <button id="recMarkW" class="mark" disabled title="Place a marker at this moment of the recording (key M). Markers show at their places when the recording is opened in Adobe Audition or another editor.">${svg('marker')}<span>Marker</span></button>
        <button id="recTmBtn" class="tm" disabled title="Let the recording stop by itself: after a length of time, or at a time of day">${svg('timer')}<span>Stop at…</span></button>
        <button id="recStopBtn" disabled>${svg('stop')}<span>Stop and save</span></button>
      </div>
      <div class="rec-marks" id="recMarks" hidden></div>
      <div class="rec-vol"><span>Recording volume</span><input type="range" id="recGain" class="range" min="0" max="200" step="1" value="100" aria-label="Recording volume"><b id="recGainNum">100%</b></div>
      <div class="rec-sum"><div class="t" id="recSum"></div><button id="recSet" title="What is recorded from, the format and the folder: Settings › Recording">${svg('gear')}<span>Settings</span></button></div>
      <div class="saves-in" id="recIn"><span>Saves in</span><span class="path"></span><button title="Open this folder">Open</button></div>
      <div class="rec-last" id="recLast" hidden></div>
      </div>
      <div class="rec-ask" id="recAsk" hidden><div class="rec-ask-box" role="alertdialog" aria-label="Stop the recording?">
        <div class="t">Stop the recording and save it?</div>
        <div class="sub" id="recAskSub"></div>
        <div class="rec-ask-btns"><button id="recAskNo">Keep recording</button><button id="recAskYes" class="rec-go">${svg('stop')}<span>Stop and save</span></button></div>
      </div></div>
      <div class="rec-ask" id="recTm" hidden><div class="rec-ask-box" role="dialog" aria-label="Stop the recording by itself">
        <div class="t">Stop the recording by itself</div>
        <span class="seg" id="recTmKind"><button type="button" data-v="len">After a length of time</button><button type="button" data-v="at">At a time of day</button></span>
        <div class="rec-tm-line" id="recTmLenLine"><input type="number" id="recTmH" min="0" max="23" step="1" value="1" aria-label="Hours"><span>h</span><input type="number" id="recTmM" min="0" max="59" step="1" value="0" aria-label="Minutes"><span>min from now</span></div>
        <div class="rec-tm-line" id="recTmAtLine" hidden><span class="t-box"><span class="t-hms" aria-hidden="true"><i>HH</i><i>MM</i><i>SS</i></span><input type="time" id="recTmAt" step="1" title="Hours : minutes : seconds" aria-label="Time of day"></span></div>
        <div class="sub" id="recTmNote"></div>
        <div class="rec-ask-btns"><button id="recTmOff" class="off" hidden>${svg('undo')}<span>Turn it off</span></button><button id="recTmNo">Cancel</button><button id="recTmYes" class="rec-go">${svg('timer')}<span>Set</span></button></div>
      </div></div>
    </div></body></html>`);
  d.close();
  syncRecTheme();
  recEl('recGo').onclick = recGo;
  recEl('recPauseBtn').onclick = () => recPause();
  recEl('recStopBtn').onclick = recAskStop;
  recEl('recMarkW').onclick = () => recMark();
  recEl('recAskNo').onclick = () => recAskClose();
  recEl('recAskYes').onclick = () => { recAskClose(); recFinish(); };
  recEl('recTmBtn').onclick = recTmOpen;
  recEl('recTmKind').addEventListener('click', (e) => { const b = e.target.closest('button[data-v]'); if (!b) return; recTmKind = b.dataset.v; recTmShow(); recEl(recTmKind === 'len' ? 'recTmH' : 'recTmAt').focus(); });
  for (const id of ['recTmH', 'recTmM', 'recTmAt']) {
    recEl(id).addEventListener('input', recTmShow);
    recEl(id).addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); recEl('recTmYes').click(); } });
  }
  recEl('recTmNo').onclick = recTmClose;
  recEl('recTmYes').onclick = () => { const at = recTmWhen(); if (!at) return; recTmClose(); recSetStopAt(at); };
  recEl('recTmOff').onclick = () => { recTmClose(); recSetStopAt(0); };
  stickAdd(win, 'apRecorder');
  if (window.InfoHelp) recEl('recBox').append(InfoHelp.corner(d, 'recorder'));
  recFitLast = 0;
  try { recFitWatch = new win.ResizeObserver(() => recFit()); recFitWatch.observe(recEl('recBox')); } catch {}
  try { d.querySelector('link').addEventListener('load', () => recFit()); } catch {}
  for (const ms of [60, 300, 900]) setTimeout(recFit, ms);              // (once the styles are in)
  recEl('recGain').value = String(recCfg.gain);
  recEl('recGain').addEventListener('input', (e) => { recSetGain(e.target.value, false); recUi(); });
  recEl('recGain').addEventListener('change', (e) => recSetGain(e.target.value));
  recEl('recGain').addEventListener('dblclick', () => { recSetGain(100); recEl('recGain').value = '100'; recUi(); });      // (double-click: back to 100 %)
  recEl('recIn').querySelector('button').onclick = () => api.rec.open();
  recEl('recSet').onclick = () => { api.showMain(); openSettings('Recording'); };
  recEl('recLast').addEventListener('click', (e) => { if (e.target.closest('[data-show]') && recLastSaved) api.reveal(recLastSaved.file); });
  win.addEventListener('keydown', (e) => {
    if ((e.key === 'm' || e.key === 'M') && !e.ctrlKey && !e.metaKey && !e.altKey && !e.repeat && rec.on && recEl('recAsk').hidden && recEl('recTm').hidden) { e.preventDefault(); recMark(); return; }
    if (e.key !== 'Escape') return;
    if (recEl('recTm') && !recEl('recTm').hidden) recTmClose();
    else if (recEl('recAsk') && !recEl('recAsk').hidden) recAskClose();      // (Escape: keep recording)
    else if (!rec.on) win.close();
  });
  const remember = () => { try { const nb = { x: win.screenX, y: win.screenY, w: win.outerWidth, h: win.outerHeight }; if (!sameBounds(nb, recBounds)) { recBounds = nb; api.setConfig({ recBounds }); } } catch {} };
  win.addEventListener('resize', debounce(remember, 400));
  // closed: a recording goes on (the red time in the top bar shows it); with none, the input is let go
  win.addEventListener('beforeunload', () => { remember(); recWin = null; if (!rec.on) recClose(); recUi(); });
  recUi();
  recSetFill();
  if (!rec.on) recOpenSource();
}
function syncRecTheme() {
  const box = recEl('app'); if (!box) return;
  box.className = [...$('#app').classList].filter(c => c.startsWith('theme-')).join(' ') + ' rec-window';
  box.style.setProperty('--fs', S.textSize);
}
{ const old = syncTlTheme; syncTlTheme = function () { old(); syncRecTheme(); }; }        // (the theme and text size follow the main window)
// the chosen input is opened, so its level shows before anything is recorded
async function recOpenSource() {
  recProblem = '';
  try { await recListen(recCfg.source); recSetFill(); }      // (the inputs' names are known once one was opened)
  catch (err) { recProblem = recWhy(err); }
  recUi();
}
async function recGo() {
  if (rec.on) return;
  recProblem = '';
  const r = await recStart();
  if (!r || !r.ok) { recProblem = (r && r.error) || 'The recording could not start'; toast(`Recorder: ${recProblem}`); }
  else { recLastSaved = null; toast('Recording…'); }
  recUi();
}
// the window is as tall as what it shows
var recFitLast = 0, recFitWatch = null;
function recFit() {
  const box = recEl('recBox'); if (!box) return;
  const cs = recWin.getComputedStyle(recEl('app'));
  const bar = recWin.document.querySelector('.win-bar');           // (its own title bar, on Windows)
  const h = Math.ceil(box.getBoundingClientRect().height + parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom) + (bar ? bar.getBoundingClientRect().height : 0));
  if (h === recFitLast && Math.abs(recWin.innerHeight - h) <= 1) return;
  recFitLast = h; api.rec.fit(h);
}
// “Stop and save” asks first (Settings › Recording can turn the question off); the recording goes on meanwhile
function recAskStop() {
  if (!rec.on) return;
  if (!recCfg.confirmStop || !recEl('recAsk')) return recFinish();
  recEl('recAskSub').textContent = `${rec.file.split(/[\\/]/).pop()} · ${recClock(recSecs())} recorded. It keeps recording until you choose.`;
  recEl('recAsk').hidden = false;
  recEl('recAskNo').focus();
}
function recAskClose() { const a = recEl('recAsk'); if (a) a.hidden = true; }
// ---- the recording stops by itself: after a length of time from now, or at a time of day (“Stop at…”, before
// “Stop and save”). rec.stopAt: when (ms). A scheduled recording's own end shows the same way; a time set or
// taken off here takes its place. In its last 30 minutes the time left flashes beside the Recorder's time (and in
// the top bar).
const REC_STOP_SOON = 30 * 60000;
const recStopTime = () => rec.on ? (rec.stopAt || (rec.sched && rec.sched.endAt) || 0) : 0;
const recStopLeft = (at) => { const s = Math.max(0, Math.ceil((at - Date.now()) / 1000)); return s >= 3600 ? `${Math.floor(s / 3600)}:${String(Math.floor((s % 3600) / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}` : `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; };
const recStopDay = (at) => new Date(at).toDateString() === new Date().toDateString() ? '' : ' tomorrow';
function recSetStopAt(ms) {
  if (!rec.on) return;
  rec.stopAt = ms || 0;
  if (rec.sched) rec.sched.endAt = 0;            // (a scheduled recording: its own end no longer counts)
  toast(ms ? `The recording stops by itself at ${hmOf(ms)}${recStopDay(ms)} — in ${recStopLeft(ms)}` : 'The recording no longer stops by itself — end it with “Stop and save”');
  recUi();
}
var recTmKind = 'len', recStopBusy = false;
function recTmWhen() {
  if (recTmKind === 'len') {
    const h = Math.max(0, Math.min(23, Math.floor(+recEl('recTmH').value || 0))), m = Math.max(0, Math.min(59, Math.floor(+recEl('recTmM').value || 0)));
    return h || m ? Date.now() + (h * 60 + m) * 60000 : 0;
  }
  const v = todOf(recEl('recTmAt').value);
  if (!v) return 0;
  const at = todAt(v);
  return at > Date.now() ? at : todAt(v, new Date(), 1);      // (that time has passed today: tomorrow)
}
function recTmShow() {
  if (!recEl('recTm')) return;
  for (const b of recEl('recTmKind').querySelectorAll('button')) b.classList.toggle('on', b.dataset.v === recTmKind);
  recEl('recTmLenLine').hidden = recTmKind !== 'len'; recEl('recTmAtLine').hidden = recTmKind !== 'at';
  const at = recTmWhen(), cur = recStopTime();
  recEl('recTmNote').textContent = (at ? `It stops and saves at ${recTmKind === 'len' ? hmOf(at).slice(0, 5) : hmOf(at)}${recStopDay(at)} — in ${recStopLeft(at)}.` : recTmKind === 'len' ? 'Type how long it goes on recording from now.' : 'Type the time of day it stops at.')
    + (cur ? ` Set now: ${hmOf(cur)}${recStopDay(cur)}${rec.sched && rec.sched.endAt ? ' (its schedule)' : ''}.` : '');
  recEl('recTmYes').disabled = !at;
  recEl('recTmOff').hidden = !cur;
}
function recTmOpen() {
  if (!rec.on || !recEl('recTm')) return;
  recAskClose();
  const cur = recStopTime();
  if (cur) { recTmKind = 'at'; recEl('recTmAt').value = hmOf(cur); }
  else if (!recEl('recTmAt').value) { const d = new Date(Date.now() + 3600000); d.setMinutes(0, 0, 0); recEl('recTmAt').value = hmOf(d.getTime()); }
  else todWhole(recEl('recTmAt'));
  recTmShow();
  recEl('recTm').hidden = false;
  const f = recEl(recTmKind === 'len' ? 'recTmH' : 'recTmAt'); f.focus(); if (f.select) f.select();
}
function recTmClose() { const a = recEl('recTm'); if (a) a.hidden = true; }
setInterval(async () => {
  if (recEl('recTm') && !recEl('recTm').hidden) recTmShow();                  // (its "in 59:58" counts down while it is open)
  if (!rec.on || !rec.stopAt || Date.now() < rec.stopAt || recStopBusy) return;
  recStopBusy = true;
  try {
    rec.stopAt = 0;
    await recFinish();
    if (recLastSaved && !rec.on) toast(`The recording stopped at its set time — saved: ${recLastSaved.file.split(/[\\/]/).pop()} (${fmtTime(Math.round(recLastSaved.secs))})`);
  } finally { recStopBusy = false; }
}, 500);
async function recFinish(again = false) {
  if (!rec.on) return;
  const waited = !!rec.away, r = await recStop(again);
  if (r && r.ok) { recLastSaved = r; toast(`Recording saved: ${r.file.split(/[\\/]/).pop()} (${fmtTime(Math.round(r.secs))}, ${recMb(r.size)}${recMarkWords(r) ? ', ' + recMarkWords(r) : ''})`); }
  else { recProblem = (r && r.error) || 'The recording could not be saved'; toast(`Recorder: ${recProblem}`); }
  if (!recWin || recWin.closed) recClose(); else if (waited) { const p = recProblem; recOpenSource().then(() => { if (p) { recProblem = p; recUi(); } }); }
  recUi();
}
// "3 markers" — and where they are, when the file itself can't hold them
const recMarkWords = (r) => !r || !r.markers ? '' : `${r.markers} marker${r.markers === 1 ? '' : 's'}${r.markersIn === 'list' ? ' in a list beside it' : ''}`;
// “Saves in”: the folder of the recordings — in the Recorder, over the recording schedules and in the window of one
function recInShow() {
  for (const el of [recEl('recIn'), $('#recSchedIn'), $('#rsIn')]) { const p = el && el.querySelector('.path'); if (p && p.textContent !== recFolderNow) p.textContent = recFolderNow; }
}
async function recInAsk() { const i = await api.rec.info().catch(() => null); if (i) { recFolderNow = i.folder; recInShow(); } }
for (const id of ['#recSchedIn', '#rsIn']) $(id).querySelector('button').onclick = () => api.rec.open();
// what the window and the top bar's button show
function recUi() {
  const mk = $('#recMarkBtn');
  if (mk) { mk.hidden = !rec.on; mk.title = `Place a marker at this moment of the recording${rec.marks ? ` — ${rec.marks} so far, the last at ${recClock(rec.lastMark.secs)}` : ''}`; }
  const b = $('#recBtn'), t = $('#recBtnTime');
  if (b) {
    b.classList.toggle('rec-on', rec.on); b.classList.toggle('rec-paused', rec.on && rec.paused); b.classList.toggle('rec-quiet', rec.on && (!!rec.quiet || !!rec.away));
    t.hidden = !rec.on; if (rec.on) t.textContent = recClock(recSecs());
    const lf = $('#recBtnLeft'), sAt = recStopTime(), soon = !!sAt && sAt - Date.now() <= REC_STOP_SOON;
    if (lf) { lf.hidden = !soon; if (soon) lf.textContent = '■ ' + recStopLeft(sAt); }
    const wide = `${rec.on}|${soon}`;                 // (the button grew or shrank: the song's name in the middle makes room)
    if (recUi.wide !== wide) { recUi.wide = wide; requestAnimationFrame(layoutTopBar); setTimeout(layoutTopBar, 120); }
    b.title = rec.on ? `Recording${rec.paused ? ' (paused)' : rec.away ? ' (the sound went away: it waits for it)' : ''} — ${rec.file.split(/[\\/]/).pop()}${sAt ? ` — stops by itself at ${hmOf(sAt)}` : ''} — click for the Recorder` : 'Recorder — record from a microphone, a line input or a mixer (or what the player plays)';
  }
  if (!recEl('recTime')) return;
  recEl('recTime').textContent = recClock(rec.on ? recSecs() : 0);
  recEl('recDot').className = 'rec-dot' + (rec.on ? (rec.paused ? ' paused' : ' on') : '');
  const st = recEl('recStatus');
  st.classList.toggle('warn', rec.on ? !!rec.quiet || !!rec.away : !!recProblem);
  st.textContent = rec.on && rec.away ? `The sound went away: the recording waits for it${rec.paused ? ' (paused)' : ''} — ${rec.file.split(/[\\/]/).pop()}` : rec.on && rec.quiet ? `It records, but no sound comes in — ${rec.file.split(/[\\/]/).pop()}` : rec.on ? `${rec.paused ? 'Paused' : 'Recording'} — ${rec.file.split(/[\\/]/).pop()} · about ${recMb(recSizeNow())}${recStopTime() ? ` · stops by itself at ${hmOf(recStopTime())}` : ''}`
    : recProblem ? recProblem : rec.ctx ? 'Ready — the meters show the sound coming in' : 'Opening the sound input…';
  recEl('recGo').disabled = rec.on || rec.starting; recEl('recPauseBtn').disabled = !rec.on; recEl('recStopBtn').disabled = !rec.on; recEl('recMarkW').disabled = !rec.on;
  {
    const at = recStopTime(), tb = recEl('recTmBtn'), label = at ? `Stops ${hmOf(at)}` : 'Stop at…', cn = recEl('recCount'), soon = !!at && at - Date.now() <= REC_STOP_SOON;
    tb.disabled = !rec.on;
    if (tb.dataset.l !== label) { tb.dataset.l = label; tb.querySelector('span').textContent = label; tb.classList.toggle('set', !!at); tb.title = at ? `The recording stops by itself at ${hmOf(at)}${recStopDay(at)} — click to change it, or to take it off` : 'Let the recording stop by itself: after a length of time, or at a time of day'; }
    cn.hidden = !at;
    if (at) { recEl('recCountT').textContent = soon ? recStopLeft(at) : hmOf(at); cn.classList.toggle('soon', soon); cn.title = soon ? `Stops by itself in ${recStopLeft(at)} (at ${hmOf(at)})` : `Stops by itself at ${hmOf(at)}${recStopDay(at)}`; }
    if (!rec.on) recTmClose();
  }
  const ml = recEl('recMarks'), marks = rec.on && rec.marks ? `${rec.marks} marker${rec.marks === 1 ? '' : 's'} · the last: ${rec.lastMark.name} at ${recClock(rec.lastMark.secs)}` : '';
  if (ml.textContent !== marks) { ml.textContent = marks; ml.hidden = !marks; }
  const pb = recEl('recPauseBtn'), paused = rec.on && rec.paused;
  if (pb.dataset.p !== String(paused)) { pb.dataset.p = String(paused); pb.innerHTML = svg(paused ? 'play' : 'pause') + `<span>${paused ? 'Resume' : 'Pause'}</span>`; pb.classList.toggle('resume', paused); }
  if (!rec.on) recAskClose();                    // (the recording ended by itself while the question was open)
  setTimeout(recFit, 0);
  recEl('recGainNum').textContent = recCfg.gain + '%';
  recEl('recGain').style.setProperty('--p', (recCfg.gain / 2) + '%');
  recEl('recSum').innerHTML = `<div>From: <b>${esc(recSourceWords())}</b></div><div>${esc(recFmtWords())}${recCfg.split ? ` · ${esc(recSplitWords(recCfg.split))}` : ''}</div>`;
  recInShow();
  const last = recEl('recLast');
  last.hidden = !recLastSaved || rec.on;
  if (recLastSaved && !rec.on) last.innerHTML = `<span>Saved: <b>${esc(recLastSaved.file.split(/[\\/]/).pop())}</b> · ${fmtTime(Math.round(recLastSaved.secs))} · ${recMb(recLastSaved.size)}${recMarkWords(recLastSaved) ? ' · ' + recMarkWords(recLastSaved) : ''}</span><button data-show>Show in folder</button>`;
}
rec.listeners.add(recUi);
setInterval(() => { if (rec.on) recUi(); }, 500);
// the level meters: −60 dB (left end) to 0 dB (right end); the thin mark holds the loudest moment for a second
setInterval(() => {
  if (!recEl('recL')) return;
  const now = performance.now(), live = rec.ctx && now - rec.peakAt < 400;
  for (const [k, id] of [[0, 'recL'], [1, 'recR']]) {
    const p = live ? rec.peak[k] || 0 : 0;
    const pos = p > 0.001 ? Math.max(0, Math.min(1, (20 * Math.log10(p) + 60) / 60)) : 0;
    recShown[k] = Math.max(pos, recShown[k] - 0.04);
    if (pos >= recHold[k] || now - recHoldAt[k] > 1200) { recHold[k] = pos; recHoldAt[k] = now; }
    const bar = recEl(id), mark = recEl(id + 'p');
    bar.style.width = (recShown[k] * 100).toFixed(1) + '%';
    bar.className = recShown[k] > 0.98 ? 'clip' : recShown[k] > 0.85 ? 'hot' : '';
    mark.style.left = (recHold[k] * 100).toFixed(1) + '%'; mark.style.opacity = recHold[k] > 0.01 ? '1' : '0';
  }
}, 60);
$('#recBtn').onclick = openRecorder;

// ---------- Recording schedules: the Recorder starts by itself at set times, and stops after a number of minutes or
// at a time of the clock (they are listed in the Scheduler's window, under the schedules that play) ----------
// one: { id, name, file: 'auto' | 'name', fileName, times: [{ t: 'HH:MM' or 'HH:MM:SS', stop: 'minutes' | 'time' | 'manual', minutes, until: as t }],
//        the days, and own (each day has its own time): as in days.js, enabled }
var recScheds = [], recSchedRuns = {}, rsItem = null, recSchedBusy = false, recSchedMaster = { on: true, at: 0 };
const HM = TOD;
const hmOf = (ms) => todOf(atHms(new Date(ms)));      // ('HH:MM', with its seconds when it has some)
const ymdOf = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
function recSchedClean(x) {
  if (!x || typeof x !== 'object') return null;
  const seen = new Set(), one = (e0) => {
    const e = e0 && { ...e0, t: todOf(e0.t), until: todOf(e0.until) };
    if (!e || !e.t) return null;
    const stop = e.stop === 'time' && e.until && e.until !== e.t ? 'time' : e.stop === 'manual' ? 'manual' : e.stop === 'minutes' || e.stop === undefined ? 'minutes' : 'manual';
    return { t: e.t, stop, minutes: Math.max(1, Math.min(1440, Math.round(+e.minutes) || 60)), until: stop === 'time' ? e.until : '' };
  };
  const { error: _no, ...days } = Days.clean(x), own = Days.cleanOwn(x.own, days, one);
  const times = own.length ? [] : (Array.isArray(x.times) ? x.times : []).map(one).filter(e => e && !seen.has(e.t) && seen.add(e.t)).sort((p, q) => p.t.localeCompare(q.t));
  const fileName = recSchedFileClean(x.fileName);
  return { id: String(x.id || `rs${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`), name: String(x.name || '').replace(/\s+/g, ' ').trim().slice(0, 60), times,
    file: x.file === 'name' && fileName ? 'name' : 'auto', fileName,       // (the file's name: the usual one, or a start of its own — the date and the time follow either)
    ...days, ...(own.length ? { own } : {}), enabled: x.enabled !== false };
}
// a start of a file's name, without what a file name can't hold
const recSchedFileClean = (s) => String(s || '').replace(/[\\/:*?"<>|\x00-\x1f]+/g, ' ').replace(/\s+/g, ' ').replace(/[. ]+$/, '').trim().slice(0, 60);
// the name of the file a schedule's recording gets: "Recording 2026-12-10 07-00-00" (automatic) or "Murli class 2026-12-10 07-00-00"
const recSchedFile = (it, at = new Date()) => it.file === 'name' && it.fileName ? recFileName(at, it.fileName) : recFileName(at);
// a time of a schedule on a day: when it starts, when it ends by itself (0: it doesn't), and its name for "done"
function recSchedOcc(it, e, day) {
  const start = todAt(e.t, day);
  let end = 0;
  if (e.stop === 'minutes') end = start + e.minutes * 60000;
  else if (e.stop === 'time') end = todAt(e.until, day, e.until <= e.t ? 1 : 0);
  return { it, e, start, end, key: `${it.id}|${ymdOf(day)}|${e.t}` };
}
// what should be recording at this moment: a time that has begun and not ended (one that stops by itself may start
// late — the player was started after its time; one that is stopped by hand starts within two minutes of its time)
function recSchedDue(list = recScheds, now = Date.now(), runs = recSchedRuns) {
  const out = [];
  for (const it of list) {
    if (!it.enabled) continue;
    for (const back of [0, 1]) {                         // (today's times, and yesterday's that run past midnight)
      const day = new Date(now); day.setDate(day.getDate() - back);
      for (const e of Days.on(it, day)) {
        const o = recSchedOcc(it, e, day), run = runs[o.key] || {};
        if (run.again && run.end !== undefined) o.end = run.end;       // (it ended too early and starts again: until the end chosen by hand)
        if (now < o.start || now >= (o.end || run.till || o.start + 120000)) continue;
        if (run.done) continue;
        out.push(o);
      }
    }
  }
  return out.sort((a, b) => a.start - b.start);
}
// its next start: { time, date, today } (as the other schedules show theirs), or null
function recSchedNext(it, now = Date.now()) {
  if (!it.enabled) return null;
  for (const day of Days.next(it, new Date(now))) for (const e of Days.on(it, day)) if (recSchedOcc(it, e, day).start > now) return { time: e.t, date: ymdOf(day), today: ymdOf(day) === ymdOf(new Date(now)) };
  return null;
}
const recSchedStopWords = (e) => e.stop === 'minutes' ? `for ${e.minutes} min` : e.stop === 'time' ? `until ${e.until}` : 'until it is stopped';
// when it records, in words: "07:00 for 60 min · every day", or every day with its own times
const recSchedWhen = (it) => { const one = (e) => `${e.t} ${recSchedStopWords(e)}`; return Days.hasOwn(it) ? Days.ownWords(it, new Date(), one) : `${it.times.map(one).join(' · ') || 'no time yet'} · ${Days.daysWords(it, new Date())}`; };
function recSchedSave() { api.setConfig({ recSchedules: recScheds }); }
function recSchedRunSet(key, v) {
  recSchedRuns[key] = v;
  const keep = new Set([ymdOf(new Date()), ymdOf(new Date(Date.now() - 86400000))]);          // (older days are forgotten)
  for (const k of Object.keys(recSchedRuns)) if (!keep.has(k.split('|')[1])) delete recSchedRuns[k];
  api.setConfig({ recSchedRuns });
}
// the recording a schedule started has ended: by its time or by hand (done) — or too early (again: the sound input or the
// drive went away): then it is not done, and starts again until its end (one without an end: within an hour)
function recSchedOver(again) {
  const p = rec.sched; if (!p) return;
  const now = Date.now(), end = recStopTime();
  recSchedRunSet(p.key, !again || (end && now >= end) ? { done: true } : { again: true, ...(end !== p.end ? { end } : {}), till: now + 3600000, tryAt: recAgainAt(rec.at, now), ...(rec.who ? { who: rec.who } : {}) });
  rec.sched = null; rec.who = null;
}
async function recSchedIsOn() {
  if (Date.now() - recSchedMaster.at > 10000) { const c = await api.getConfig().catch(() => null); recSchedMaster = { on: !c || c.schedulerOn !== false, at: Date.now() }; }
  return recSchedMaster.on;
}
async function recSchedTick() {
  if (recSchedBusy) return;
  recSchedBusy = true;
  try {
    const now = Date.now();
    if (rec.on && rec.sched && rec.sched.endAt && now >= rec.sched.endAt) {       // its time is up: stop and save
      const name = rec.sched.name;
      await recFinish();
      if (recLastSaved && !rec.on) toast(`Scheduled recording “${name}” — stopped and saved`);
      return;
    }
    const due = recSchedDue(recScheds, now).filter(o => !(rec.sched && rec.sched.key === o.key));      // (not the one that is recording now)
    if (!due.length || rec.starting) return;
    if (!(await recSchedIsOn())) return;
    const o = due[0], name = o.it.name || 'Scheduled recording', run = recSchedRuns[o.key] || {};
    if (rec.on) {                                        // a recording is running: it goes on, with a marker here
      recSchedRunSet(o.key, { done: true });
      await recMark(`Schedule: ${name}`);
      toast(`Recording schedule “${name}”: a recording is already running — it goes on, with a marker here`);
      return;
    }
    if (run.tryAt && now < run.tryAt) return;
    const r = await recStart(recSchedFile(o.it), run.again ? { need: REC_MIN_FREE + 200 * 1048576, who: run.who } : {});      // (a little more than where it stops: it does not start and stop in turn)
    if (!r || !r.ok) {                                   // (the input is missing, the folder can't be reached…): tried again until its time is over
      if (!run.tryAt) { const w = `Recording schedule “${name}” could not start: ${(r && r.error) || 'the recording could not start'}`; toast(w); recLog(`⚠ ${w} — it is tried again`); }
      recSchedRunSet(o.key, { ...run, tryAt: now + (run.again ? 5000 : 60000) });
      return;
    }
    rec.sched = { id: o.it.id, name, key: o.key, endAt: o.end, end: o.end, file: o.it.file === 'name' ? o.it.fileName : '' };
    recSchedRunSet(o.key, { ...run, tryAt: 0, started: now });
    if (run.again) recLog(`schedule “${name}”: it records again — ${r.file.split(/[\\/]/).pop()}`);
    recLastSaved = null; recProblem = '';
    toast(`Scheduled recording “${name}” started${now - o.start > 90000 ? ` (its time began at ${o.e.t})` : ''} — ${o.end ? `it stops by itself at ${hmOf(o.end)}` : 'press Stop and save to end it'}`);
    recUi();
  } catch {} finally { recSchedBusy = false; }
}
setInterval(recSchedTick, 250);

// ---- the list, in the Scheduler's window ----
function renderRecScheds() {
  const box = $('#recSchedBox'), el = $('#recSchedList');
  if (!box || !el) return;
  box.hidden = !recScheds.length;
  if (recScheds.length) recInAsk();
  el.classList.toggle('all-off', !!SCHED && !SCHED.on);
  el.innerHTML = recScheds.map(it => {
    const next = !it.enabled ? 'off' : rec.sched && rec.sched.id === it.id ? 'recording' : whenText(recSchedNext(it)) === '—' ? 'done' : whenText(recSchedNext(it));
    return `<div class="row sched-row rs-row ${it.enabled && next !== 'done' ? '' : 'off'}" data-id="${esc(it.id)}" title="Edit this recording schedule">
      <span class="rs-ic">${icon('rec')}</span>
      <input type="checkbox" class="sched-en" data-act="enable" title="This recording schedule on / off" ${it.enabled ? 'checked' : ''}>
      <div class="t"><div>${esc(it.name || 'Scheduled recording')}</div><div class="sub" title="Records ${esc(recSchedWhen(it))}\nThe file: ${esc(recSchedFile(it))}.${esc(recCfg.format)}">Records ${esc(recSchedWhen(it))}${it.file === 'name' ? ` · file “${esc(it.fileName)} + date and time”` : ''}</div></div>
      <span class="sub sched-next">${esc(next)}</span>
      <button class="icon-btn small" data-act="edit" title="Edit">${icon('edit')}</button>
      <button class="icon-btn small" data-act="delete" title="Delete">${icon('trash')}</button>
    </div>`;
  }).join('');
}
$('#recSchedList').addEventListener('click', async (e) => {
  const row = e.target.closest('.rs-row'); if (!row) return;
  const it = recScheds.find(x => x.id === row.dataset.id); if (!it) return;
  const act = (e.target.closest('[data-act]') || {}).dataset;
  if (act && act.act === 'enable') { it.enabled = e.target.checked; recSchedSave(); renderRecScheds(); return; }
  if (act && act.act === 'delete') {
    if (await api.confirm({ message: `Delete the recording schedule “${it.name || 'Scheduled recording'}”?`, detail: 'The recordings it made are not touched.', ok: 'Delete' })) { recScheds = recScheds.filter(x => x !== it); recSchedSave(); renderRecScheds(); }
    return;
  }
  editRecSched(it);
});
$('#recSchedAddBtn').onclick = () => editRecSched(null);
// ---- one recording schedule ----
function editRecSched(it) {
  calBack = false;
  rsItem = it ? JSON.parse(JSON.stringify(it)) : { id: '', name: '', file: 'auto', fileName: '', times: [], repeat: 'daily', date: '', days: [], enabled: true };
  rsItem.stop = 'minutes';
  $('#schedListView').hidden = true; $('#schedEditView').hidden = true; $('#schedLogView').hidden = true; $('#recSchedEditView').hidden = false;
  $('#schedTitle').textContent = it ? 'Edit recording schedule' : 'New recording schedule';
  $('#rsName').value = rsItem.name; $('#rsEnabled').checked = rsItem.enabled;
  $('#rsFileName').value = rsItem.fileName || '';
  todWhole($('#rsTime'), $('#rsUntil'));
  $('#rsProblem').hidden = true;
  rsPick.open({ ...rsItem, own: (rsItem.own || []).map(e => ({ ...e, ...rsLine(e) })) });
  renderRecSchedEditor(); recInAsk();
  $('#rsName').focus();
}
function renderRecSchedEditor() {
  const it = rsItem; if (!it) return;
  $('#rsTimes').innerHTML = it.times.length ? it.times.map(e => `<span class="se-chip" title="Starts at ${esc(e.t)} and records ${esc(recSchedStopWords(e))}">${esc(e.t)} · ${esc(recSchedStopWords(e))}<button data-t="${esc(e.t)}" title="Take this time out">${icon('x')}</button></span>`).join('')
    : '<span class="sub">No time yet — choose the start and the stop below and press “Add this time”.</span>';
  $('#rsFile').querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.f === it.file));
  $('#rsFileNameRow').hidden = it.file !== 'name';
  const t0 = rsPick.own() ? (rsPick.entries()[0] || {}).t : it.times[0] ? it.times[0].t : todOf($('#rsTime').value), at = new Date(t0 ? todAt(t0) : Date.now());          // (the example: the first time's own start)
  const own = recSchedFileClean($('#rsFileName').value);
  $('#rsFileNote').textContent = it.file === 'name' && !own ? 'Type the start of the name: the date and the time follow it.'
    : `For example: “${recFileName(at, it.file === 'name' ? own : recCfg.prefix)}.${recCfg.format}”${it.file === 'auto' ? ' — the usual name of a recording; its start can be changed in Settings › Recording.' : ''}`;
  $('#rsStop').querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.s === it.stop));
  $('#rsMinBox').hidden = it.stop !== 'minutes'; $('#rsUntilBox').hidden = it.stop !== 'time';
}
// a time of its own: { t, until } — “Stop after” a number of minutes is a time of the clock there (min: it was, and is given back)
function rsLine(e) {
  const n = e.stop === 'minutes' ? e.minutes : 0;
  return { t: e.t, until: e.stop === 'time' ? e.until : n ? dpLater(e.t, Math.min(n, 1439) * 60) : '', ...(n && n < 1440 ? { min: n } : {}) };
}
const rsBack = (e) => e.min && e.until === dpLater(e.t, e.min * 60) ? { t: e.t, stop: 'minutes', minutes: e.min, until: '' } : { t: e.t, stop: e.until ? 'time' : 'manual', minutes: 60, until: e.until || '' };
const rsProblem = (msg) => { const p = $('#rsProblem'); p.textContent = msg || ''; p.hidden = !msg; return !msg; };
$('#rsStop').addEventListener('click', (e) => { const b = e.target.closest('[data-s]'); if (!b || !rsItem) return; rsItem.stop = b.dataset.s; renderRecSchedEditor(); });
$('#rsFile').addEventListener('click', (e) => {
  const b = e.target.closest('[data-f]'); if (!b || !rsItem) return;
  rsItem.file = b.dataset.f;
  if (rsItem.file === 'name' && !$('#rsFileName').value.trim()) $('#rsFileName').value = recSchedFileClean($('#rsName').value);      // (the schedule's own name, to start from)
  renderRecSchedEditor();
  if (rsItem.file === 'name') { $('#rsFileName').focus(); $('#rsFileName').select(); }
});
$('#rsFileName').addEventListener('input', () => { rsProblem(''); renderRecSchedEditor(); });
$('#rsTime').addEventListener('change', () => renderRecSchedEditor());
// the time in the boxes, as an entry — or the reason it can't be one
function rsTimeEntry() {
  const t = todOf($('#rsTime').value), stop = rsItem.stop;
  if (!t) return { error: 'Choose the time the recording starts.' };
  if (stop === 'minutes') { const n = Math.round(+$('#rsMinutes').value); if (!(n >= 1 && n <= 1440)) return { error: 'Minutes: a number from 1 to 1440 (24 hours).' }; return { t, stop, minutes: n, until: '' }; }
  if (stop === 'time') { const u = todOf($('#rsUntil').value); if (!u) return { error: 'Choose the time the recording stops.' }; if (u === t) return { error: 'The stop time is the same as the start.' }; return { t, stop, minutes: 60, until: u }; }
  return { t, stop: 'manual', minutes: 60, until: '' };
}
$('#rsTimeAdd').onclick = () => {
  if (!rsItem) return;
  const e = rsTimeEntry();
  if (e.error) return rsProblem(e.error);
  rsProblem('');
  rsItem.times = [...rsItem.times.filter(x => x.t !== e.t), e].sort((a, b) => a.t.localeCompare(b.t));
  todWhole($('#rsTime'), $('#rsUntil'));
  renderRecSchedEditor();
};
$('#rsTimes').addEventListener('click', (e) => { const b = e.target.closest('[data-t]'); if (!b || !rsItem) return; rsItem.times = rsItem.times.filter(x => x.t !== b.dataset.t); renderRecSchedEditor(); });
$('#rsCancel').onclick = () => showSchedList();
$('#rsSave').onclick = () => {
  const it = rsItem; if (!it) return;
  const { error, times: all, own, ...days } = rsPick.pack();
  if (all) it.times = all.map(rsBack);
  if (!it.times.length && !own && !error) {              // (a time chosen but not added yet: it is taken)
    const e = rsTimeEntry();
    if (e.error) return rsProblem(e.error);
    it.times = [e];
  }
  if (it.file === 'name' && !recSchedFileClean($('#rsFileName').value)) { $('#rsFileName').focus(); return rsProblem('File name: type the name the file starts with (or choose “Automatic”).'); }
  if (error) return rsProblem(error + '.');
  const clean = recSchedClean({ id: it.id, name: $('#rsName').value, file: it.file, fileName: $('#rsFileName').value, times: it.times, ...days, ...(own ? { own: own.map(e => ({ ...e, ...rsBack(e) })) } : {}), enabled: $('#rsEnabled').checked });
  const i = recScheds.findIndex(x => x.id === clean.id);
  if (i >= 0) recScheds[i] = clean; else recScheds.push(clean);
  recSchedSave();
  toast(`Recording schedule “${clean.name || 'Scheduled recording'}” saved`);
  showSchedList();
};
$('#recMarkBtn').onclick = () => recMark();
window.addEventListener('beforeunload', () => { if (recWin && !recWin.closed) recWin.close(); });

// ---------------- Settings › Recording: what is recorded from, the format, the file's name, the folder ----------------
function recSetShow() {
  if (!$('#recFormatSet')) return;
  $('#recFormatSet').value = recCfg.format; $('#recKbpsSet').value = String(recCfg.kbps); $('#recMonoSet').checked = recCfg.mono;
  $('#recConfirmSet').checked = recCfg.confirmStop; $('#recMarkListSet').checked = recCfg.markList;
  $('#recSplitSet').value = String(recCfg.split); $('#recSilenceSet').value = String(recCfg.silence);
  if ($('#recPrefixSet') !== document.activeElement && !(settingsWin && !settingsWin.closed && settingsWin.document.activeElement === $('#recPrefixSet'))) $('#recPrefixSet').value = recCfg.prefix;
  $('#recKbpsSetRow').hidden = recCfg.format !== 'mp3';
  $('#recNameNote').textContent = `A recording is named “${recFileName()}.${recCfg.format}” — the date and time it started.`;
  $('#recSizeSetNote').textContent = `${recFmtWords()}: one hour is about ${recMb(recPerHour())}.`;
  $('#recSourceSetNote').textContent = recCfg.source === REC_COMPUTER || recCfg.source.startsWith(REC_CARD) ? 'Every sound that goes to this sound card, from any program: this player, a browser, a call. What goes to another card is not in it. (Windows only: a Mac does not let a program record this.)'
    : recCfg.source === REC_PLAYER ? 'The music as it goes to the sound card — with the volume, fades and announcements as they are. Songs played beside it on a second sound card, and pre-listening, are not in it.'
    : 'A microphone, a line input, a USB mixer — every sound input this computer has. The sound is recorded as it comes in; only the recording volume changes it.';
  $('#recFolderSet').textContent = recFolderNow; recInShow();
}
// the inputs, and the folder (also for the Recorder's own summary line)
async function recSetFill() {
  const [list, info] = await Promise.all([recSources(), api.rec.info().catch(() => null)]);
  recSourceList = list; if (info) recFolderNow = info.folder;
  const sel = $('#recSourceSet');
  if (sel) {
    sel.innerHTML = recOptions(list, recCfg.source, recCfg.sourceName);
    sel.value = recCfg.source;
  }
  recSetShow(); recUi();
}
try { navigator.mediaDevices.addEventListener('devicechange', () => recSetFill()); } catch {}
$('#recSourceSet').addEventListener('change', (e) => {
  const o = recSourceList.find(s => s.id === e.target.value);
  recCfg.source = e.target.value; recCfg.sourceName = o ? o.name : ''; recSaveCfg(); recSetShow(); recUi();
  if (recWin && !recWin.closed && !rec.on) recOpenSource();           // (the Recorder's meters follow the new input)
});
$('#recSourceRefresh').onclick = () => recSetFill();
$('#recFormatSet').addEventListener('change', (e) => { recCfg.format = e.target.value; recSaveCfg(); recSetShow(); recUi(); });
$('#recKbpsSet').addEventListener('change', (e) => { recCfg.kbps = +e.target.value || 192; recSaveCfg(); recSetShow(); recUi(); });
$('#recMonoSet').addEventListener('change', (e) => { recCfg.mono = e.target.checked; recSaveCfg(); recSetShow(); recUi(); });
$('#recConfirmSet').addEventListener('change', (e) => { recCfg.confirmStop = e.target.checked; recSaveCfg(); });
$('#recMarkListSet').addEventListener('change', (e) => { recCfg.markList = e.target.checked; recSaveCfg(); });
$('#recSplitSet').addEventListener('change', (e) => { recCfg.split = +e.target.value || 0; recSaveCfg(); if (rec.on) rec.splitAt = recNextFile(recCfg.split); recSetShow(); recUi(); });
$('#recSilenceSet').addEventListener('change', (e) => { recCfg.silence = +e.target.value || 0; recSaveCfg(); recUi(); });
$('#recPrefixSet').addEventListener('input', (e) => { recCfg.prefix = e.target.value.replace(/[\\/:*?"<>|]+/g, ' ').slice(0, 60); recSaveCfg(); recSetShow(); });
$('#recChooseSet').onclick = async () => { const f = await api.rec.choose().catch(() => null); if (f) { recFolderNow = f; recSetShow(); recUi(); } };
$('#recOpenSet').onclick = () => api.rec.open();
$('#recOpenWin').onclick = () => openRecorder();
