// BK Audio Player — remote control over HTTP
//   Stream Deck (or any app) on this PC:  http://127.0.0.1:PORT/api/next?k=KEY
//   Phone / tablet on the same Wi-Fi:     http://PC-ADDRESS:PORT/?k=KEY  (when "allow Wi-Fi" is on)
// Simple commands (Stream Deck): playpause play pause next prev stop fade volup voldown mute shuffle loop stopeach
//                                volume?v=0-100   seek?s=SECONDS   jump?s=±SECONDS (e.g. -10 = 10 seconds back)
// The phone page also opens at /phone/ (the address the Companion module's QR code buttons use)
// Full remote (the phone / tablet page in remote-ui/):
//   /api/events  live updates (Server-Sent Events: the player pushes its state, the page reconnects by itself)
//   /api/q/NAME  requests answered by the player (queue, search, folders, playlists, sound cards, actions…)
const http = require('http');
const os = require('os');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const COMMANDS = ['playpause', 'play', 'pause', 'next', 'prev', 'stop', 'fade', 'volup', 'voldown', 'mute', 'shuffle', 'loop', 'stopeach', 'volume', 'seek', 'jump'];
const UI = path.join(__dirname, 'remote-ui');
const FILES = {             // the page's own files (no secrets in them: served without the key)
  '/app.js': [path.join(UI, 'app.js'), 'text/javascript; charset=utf-8'],
  '/app.css': [path.join(UI, 'app.css'), 'text/css; charset=utf-8'],
  '/icon.png': [path.join(__dirname, 'renderer', 'icon.png'), 'image/png'],
};
let server = null;
let state = {};
let current = null;   // { port, lan, key }
let ask = async () => ({ ok: false, error: 'the player is not ready' });
const clients = new Set();   // open live-update connections

// Wrong keys: after MAX_FAILS wrong tries a device (an IP address) has to wait, longer each time, so a key
// can't be found by trying them all. Programs on this PC (Stream Deck) are never locked out.
const MAX_FAILS = 10, LOCK_MS = 10 * 60000;
const fails = new Map();   // ip → { n, locks, until }
const isLoopback = (ip) => /^(127\.|::1$|::ffff:127\.)/.test(ip || '');
function lockedFor(ip) {
  const f = fails.get(ip);
  return f && f.until > Date.now() ? f.until - Date.now() : 0;
}
function wrongKey(ip) {
  if (isLoopback(ip)) return;
  const f = fails.get(ip) || { n: 0, locks: 0, until: 0 };
  f.n++;
  if (f.n >= MAX_FAILS) { f.n = 0; f.locks++; f.until = Date.now() + LOCK_MS * Math.min(2 ** (f.locks - 1), 144); }
  fails.set(ip, f);
  if (fails.size > 5000) fails.delete(fails.keys().next().value);
}
// the keys compared in constant time (no hint from how long a wrong key takes)
const digest = (k) => crypto.createHash('sha256').update(String(k == null ? '' : k)).digest();
const sameKey = (a, b) => crypto.timingSafeEqual(digest(a), digest(b));
// Web pages in a browser must not reach the player: a page on another site (Sec-Fetch-Site / Origin) or one
// reached through a name that points at this PC from outside (DNS rebinding: Host is not an address or a
// local name) is refused. The phone page itself, Stream Deck and Companion send none of these.
function fromWebPage(req) {
  const site = req.headers['sec-fetch-site'];
  if (site && site !== 'same-origin' && site !== 'none') return true;
  const host = String(req.headers.host || '').toLowerCase();
  const name = host.replace(/:\d+$/, '').replace(/^\[|\]$/g, '');
  const localName = !name || /^[\d.]+$/.test(name) || name.includes(':') || name === 'localhost' || !name.includes('.') ||
    /\.(local|lan|home|internal|home\.arpa)$/.test(name);
  if (!localName) return true;
  const origin = req.headers.origin;
  if (origin && origin !== 'null') { try { if (new URL(origin).host.toLowerCase() !== host) return true; } catch { return true; } }
  return false;
}

// The PC's networks with their names, the one a phone most likely shares first (Wi-Fi / cable / VLAN before
// VPNs, ZeroTier, audio networks like Dante and virtual adapters). The user can pick another in Settings.
const VIRTUAL = /zerotier|tailscale|vpn|wireguard|virtual|vmware|vbox|vethernet|hyper-v|wsl|docker|loopback|bluetooth|dante|npcap|^tap|^tun|^utun|bridge|awdl|llw/i;
const PHYSICAL = /wi-?fi|wlan|wireless|ethernet|^eth|^en\d|^wl|lan/i;
function lanNets(opts) {
  const out = [];
  for (const [name, list] of Object.entries(os.networkInterfaces())) {
    for (const i of list || []) {
      if (!i || i.family !== 'IPv4' || i.internal) continue;
      let score = 0;
      if (PHYSICAL.test(name)) score += 2;
      if (VIRTUAL.test(name)) score -= 3;
      if (/^(192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(i.address)) score += 1;
      if (/^169\.254\./.test(i.address)) score -= 5;          // self-assigned: not really on a network
      out.push({ name, ip: i.address, url: `http://${i.address}:${opts.port}/?k=${opts.key}`, score });
    }
  }
  return out.sort((a, b) => b.score - a.score).map(({ score, ...n }) => n);
}
function urls(opts) {
  const list = [`http://127.0.0.1:${opts.port}/?k=${opts.key}`];
  if (opts.lan) for (const n of lanNets(opts)) list.push(n.url);
  return list;
}
const info = (opts) => ({ on: true, urls: urls(opts), nets: opts.lan ? lanNets(opts) : [] });

// start and stop one at a time (two quick changes in Settings must not overlap)
let chain = Promise.resolve();
const serial = (fn) => { const p = chain.then(fn, fn); chain = p.catch(() => {}); return p; };
function stop() { return serial(stopNow); }
function stopNow() {
  return new Promise((resolve) => {
    if (!server) return resolve();
    const s = server; server = null; current = null;
    for (const c of clients) { try { c.end(); } catch {} }
    clients.clear();
    s.close(() => resolve());
    try { s.closeAllConnections(); } catch {}
    setTimeout(resolve, 500);
  });
}
// sendCommand(cmd, arg): simple commands; askPlayer(name, params) → Promise of the player's answer
function start(opts, sendCommand, askPlayer) { return serial(() => startNow(opts, sendCommand, askPlayer)); }
async function startNow(opts, sendCommand, askPlayer) {
  await stopNow();
  if (askPlayer) ask = askPlayer;
  return new Promise((resolve) => {
    const s = http.createServer((req, res) => handle(req, res, opts, sendCommand));
    s.on('error', (err) => resolve({ on: false, error: err.code === 'EADDRINUSE' ? `Port ${opts.port} is already in use` : err.message }));
    s.listen(opts.port, opts.lan ? '0.0.0.0' : '127.0.0.1', () => {
      server = s; current = opts;
      resolve(info(opts));
    });
  });
}
function status() { return current ? info(current) : { on: false }; }
// the player's state: kept for /api/status and pushed at once to every open phone / tablet
function setState(s) {
  state = s || {};
  if (!clients.size) return;
  const msg = `event: state\ndata: ${JSON.stringify(state)}\n\n`;
  for (const c of clients) { try { c.write(msg); } catch {} }
}
// a message from the player ("Loop all: on", "Added 3 songs…"): shown on every open phone / tablet too
function toast(msg) {
  if (!clients.size || !msg) return;
  const ev = `event: toast\ndata: ${JSON.stringify({ msg: String(msg).slice(0, 300) })}\n\n`;
  for (const c of clients) { try { c.write(ev); } catch {} }
}

function send(res, code, body, type = 'application/json; charset=utf-8') {
  res.writeHead(code, { 'Content-Type': type, 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
  res.end(typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body));
}
function readBody(req, limit = 200000) {
  return new Promise((resolve) => {
    let size = 0; const parts = [];
    // too big: the rest is not kept, and the answer is "too large" (the connection is closed after it)
    req.on('data', (d) => { size += d.length; if (size > limit) { parts.length = 0; resolve(null); } else parts.push(d); });
    req.on('end', () => resolve(Buffer.concat(parts).toString('utf8')));
    req.on('error', () => resolve(null));
  });
}
function handle(req, res, opts, sendCommand) {
  let url;
  try { url = new URL(req.url, 'http://x'); } catch { return send(res, 400, { ok: false }); }
  if (url.pathname === '/favicon.ico') return send(res, 204, '');
  const file = FILES[url.pathname];
  if (file) { try { return send(res, 200, fs.readFileSync(file[0]), file[1]); } catch { return send(res, 404, ''); } }
  // the page itself has no secrets: it takes the key from the link, or the one this phone remembered;
  // everything it asks (/api/…) still needs the key
  if (url.pathname === '/' || url.pathname === '/remote' || url.pathname === '/phone' || url.pathname === '/phone/') {
    try { return send(res, 200, fs.readFileSync(path.join(UI, 'index.html')), 'text/html; charset=utf-8'); } catch { return send(res, 500, 'remote page missing', 'text/plain'); }
  }
  const isApi = url.pathname.startsWith('/api');
  if (fromWebPage(req)) return send(res, 403, { ok: false, error: 'not allowed from a web page' });
  const ip = req.socket.remoteAddress;
  const wait = lockedFor(ip);
  if (wait) {
    res.setHeader('Retry-After', String(Math.ceil(wait / 1000)));
    return send(res, 429, { ok: false, error: `too many wrong keys — try again in ${Math.ceil(wait / 60000)} min` });
  }
  const key = req.headers['x-key'] || url.searchParams.get('k');
  if (!opts.key || !sameKey(key, opts.key)) {
    wrongKey(ip);
    return send(res, 403, isApi ? { ok: false, error: 'wrong key' } : forbiddenPage(), isApi ? undefined : 'text/html; charset=utf-8');
  }
  fails.delete(ip);
  if (url.pathname === '/api/status') return send(res, 200, { ok: true, ...state });
  if (url.pathname === '/api/events') {          // live updates for the phone / tablet page
    res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store', Connection: 'keep-alive', 'X-Accel-Buffering': 'no' });
    res.write(`retry: 2000\n\nevent: state\ndata: ${JSON.stringify(state)}\n\n`);
    clients.add(res);
    const ping = setInterval(() => { try { res.write(': ping\n\n'); } catch {} }, 15000);
    req.on('close', () => { clearInterval(ping); clients.delete(res); });
    return;
  }
  if (url.pathname.startsWith('/api/q/')) {      // a request the player answers (see remoteHandlers in renderer/app.js)
    const name = url.pathname.slice(7);
    if (!/^[a-zA-Z]{1,30}$/.test(name)) return send(res, 400, { ok: false, error: 'bad request' });
    (async () => {
      let params = {};
      try {
        const body = req.method === 'POST' ? await readBody(req) : '';
        if (body === null) { res.setHeader('Connection', 'close'); res.on('finish', () => req.destroy()); return send(res, 413, { ok: false, error: 'request too large' }); }
        params = body ? JSON.parse(body) : JSON.parse(url.searchParams.get('p') || '{}');
      } catch { return send(res, 400, { ok: false, error: 'bad request' }); }
      let r;
      try { r = await ask(name, params && typeof params === 'object' ? params : {}); } catch (e) { r = { ok: false, error: String(e.message || e) }; }
      send(res, 200, r || { ok: false });
    })();
    return;
  }
  const m = url.pathname.match(/^\/api\/([a-z]+)$/);
  if (m && COMMANDS.includes(m[1])) {
    const need = m[1] === 'volume' ? 'v' : m[1] === 'seek' || m[1] === 'jump' ? 's' : null;
    let arg;
    if (need) {
      const raw = url.searchParams.get(need);
      arg = raw === null || raw.trim() === '' ? NaN : Number(raw);
      if (!isFinite(arg)) return send(res, 400, { ok: false, error: `${m[1]} needs ?${need}=a number` });
    }
    sendCommand(m[1], arg);
    return send(res, 200, { ok: true, command: m[1] });
  }
  return send(res, 404, { ok: false, error: 'unknown command', commands: COMMANDS });
}

function forbiddenPage() {
  return `<!DOCTYPE html><meta name="viewport" content="width=device-width,initial-scale=1"><body style="font-family:sans-serif;background:#0f1117;color:#e7e9ee;padding:24px">
  <h3>BK Audio Player remote</h3><p>This link is missing the remote key, or the key was changed. Open BK Audio Player → Settings → Remote control and scan the QR code shown there.</p></body>`;
}

module.exports = { start, stop, status, setState, toast, COMMANDS };
