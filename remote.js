// BK Audio Player — remote control over HTTP
//   Stream Deck (or any app) on this PC:  http://127.0.0.1:PORT/api/next?k=KEY
//   Phone / tablet on the same Wi-Fi:     http://PC-ADDRESS:PORT/?k=KEY  (when "allow Wi-Fi" is on)
// Commands: playpause play pause next prev stop fade volup voldown mute shuffle loop stopeach
//           volume?v=0-100   seek?s=SECONDS
const http = require('http');
const os = require('os');

const COMMANDS = ['playpause', 'play', 'pause', 'next', 'prev', 'stop', 'fade', 'volup', 'voldown', 'mute', 'shuffle', 'loop', 'stopeach', 'volume', 'seek'];
let server = null;
let state = {};
let current = null;   // { port, lan, key }

function lanAddresses() {
  return Object.values(os.networkInterfaces()).flat()
    .filter(i => i && i.family === 'IPv4' && !i.internal).map(i => i.address);
}
function urls(opts) {
  const list = [`http://127.0.0.1:${opts.port}/?k=${opts.key}`];
  if (opts.lan) for (const a of lanAddresses()) list.push(`http://${a}:${opts.port}/?k=${opts.key}`);
  return list;
}
function stop() {
  return new Promise((resolve) => {
    if (!server) return resolve();
    const s = server; server = null; current = null;
    s.close(() => resolve());
    setTimeout(resolve, 500);
  });
}
async function start(opts, sendCommand) {
  await stop();
  return new Promise((resolve) => {
    const s = http.createServer((req, res) => handle(req, res, opts, sendCommand));
    s.on('error', (err) => resolve({ on: false, error: err.code === 'EADDRINUSE' ? `Port ${opts.port} is already in use` : err.message }));
    s.listen(opts.port, opts.lan ? '0.0.0.0' : '127.0.0.1', () => {
      server = s; current = opts;
      resolve({ on: true, urls: urls(opts) });
    });
  });
}
function status() { return current ? { on: true, urls: urls(current) } : { on: false }; }
function setState(s) { state = s || {}; }

function send(res, code, body, type = 'application/json; charset=utf-8') {
  res.writeHead(code, { 'Content-Type': type, 'Cache-Control': 'no-store' });
  res.end(typeof body === 'string' ? body : JSON.stringify(body));
}
function handle(req, res, opts, sendCommand) {
  let url;
  try { url = new URL(req.url, 'http://x'); } catch { return send(res, 400, { ok: false }); }
  if (url.pathname === '/favicon.ico') return send(res, 204, '');
  const key = url.searchParams.get('k') || req.headers['x-key'];
  if (String(key) !== String(opts.key)) return send(res, 403, url.pathname.startsWith('/api') ? { ok: false, error: 'wrong key' } : forbiddenPage(), url.pathname.startsWith('/api') ? undefined : 'text/html; charset=utf-8');
  if (url.pathname === '/' || url.pathname === '/remote') return send(res, 200, remotePage(), 'text/html; charset=utf-8');
  if (url.pathname === '/api/status') return send(res, 200, { ok: true, ...state });
  const m = url.pathname.match(/^\/api\/([a-z]+)$/);
  if (m && COMMANDS.includes(m[1])) {
    const arg = m[1] === 'volume' ? Number(url.searchParams.get('v')) : m[1] === 'seek' ? Number(url.searchParams.get('s')) : undefined;
    sendCommand(m[1], arg);
    return send(res, 200, { ok: true, command: m[1] });
  }
  return send(res, 404, { ok: false, error: 'unknown command', commands: COMMANDS });
}

function forbiddenPage() {
  return `<!DOCTYPE html><meta name="viewport" content="width=device-width,initial-scale=1"><body style="font-family:sans-serif;background:#0f1117;color:#e7e9ee;padding:24px">
  <h3>BK Audio Player remote</h3><p>This link is missing the remote key. Open BK Audio Player → Settings → Remote control and use the link shown there.</p></body>`;
}
function remotePage() {
  return `<!DOCTYPE html>
<html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1">
<title>BK Audio Player — remote</title>
<style>
  *{box-sizing:border-box;margin:0;padding:0;-webkit-tap-highlight-color:transparent}
  body{font-family:-apple-system,"Segoe UI",Roboto,sans-serif;background:#0f1117;color:#e7e9ee;min-height:100vh;display:flex;flex-direction:column;align-items:center;padding:18px}
  .card{width:100%;max-width:440px;background:#171a23;border:1px solid #232735;border-radius:18px;padding:18px}
  .app{font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:#8a92a6;margin-bottom:12px}
  .title{font-size:19px;font-weight:700;line-height:1.3;word-break:break-word;min-height:50px}
  .sub{font-size:13px;color:#8a92a6;margin-top:4px;min-height:18px}
  .bar{height:6px;border-radius:3px;background:#2a2f40;margin:16px 0 6px;overflow:hidden}
  .bar i{display:block;height:100%;width:0;background:linear-gradient(90deg,#7c5cff,#ff5c9a)}
  .times{display:flex;justify-content:space-between;font-size:12px;color:#8a92a6;font-variant-numeric:tabular-nums}
  .row{display:flex;justify-content:center;align-items:center;gap:14px;margin-top:18px}
  button{border:none;background:#232838;color:#e7e9ee;border-radius:14px;font-size:22px;width:64px;height:64px;cursor:pointer}
  button.big{width:84px;height:84px;border-radius:50%;background:#fff;color:#0f1117;font-size:30px}
  button.small{font-size:14px;width:auto;height:48px;padding:0 16px;border-radius:12px}
  button.on{background:#7c5cff}
  button:active{transform:scale(.96)}
  .vol{display:flex;align-items:center;gap:12px;margin-top:20px}
  .vol input{flex:1;accent-color:#9d86ff;height:30px}
  .next{font-size:13px;color:#8a92a6;margin-top:16px;text-align:center}
  .off{opacity:.5}
</style></head>
<body><div class="card" id="card">
  <div class="app">BK Audio Player</div>
  <div class="title" id="title">Connecting…</div>
  <div class="sub" id="sub"></div>
  <div class="bar"><i id="bar"></i></div>
  <div class="times"><span id="cur">0:00</span><span id="left"></span></div>
  <div class="row">
    <button onclick="c('prev')" aria-label="Previous">&#9198;</button>
    <button class="big" id="pp" onclick="c('playpause')" aria-label="Play or pause">&#9654;</button>
    <button onclick="c('next')" aria-label="Next">&#9197;</button>
  </div>
  <div class="row">
    <button class="small" onclick="c('stop')">&#9632; Stop</button>
    <button class="small" onclick="c('fade')">Fade out</button>
    <button class="small" id="lp" onclick="c('loop')">Loop</button>
    <button class="small" id="sh" onclick="c('shuffle')">Shuffle</button>
  </div>
  <div class="vol"><button class="small" onclick="c('mute')" id="mu">&#128264;</button>
    <input type="range" min="0" max="100" id="vol" oninput="vol(this.value)"></div>
  <div class="next" id="next"></div>
</div>
<script>
  const k = new URLSearchParams(location.search).get('k') || '';
  const fmt = s => { if(!isFinite(s)||s<0) return '0:00'; s=Math.floor(s); const h=Math.floor(s/3600),m=Math.floor(s%3600/60),x=s%60; return h? h+':'+String(m).padStart(2,'0')+':'+String(x).padStart(2,'0') : m+':'+String(x).padStart(2,'0'); };
  let dragging = false;
  async function c(cmd, q='') { try { await fetch('/api/'+cmd+'?k='+encodeURIComponent(k)+q); } catch {} setTimeout(poll, 150); }
  let vt; function vol(v){ dragging = true; clearTimeout(vt); vt = setTimeout(()=>{ c('volume','&v='+v); dragging=false; }, 120); }
  async function poll() {
    try {
      const s = await (await fetch('/api/status?k='+encodeURIComponent(k))).json();
      document.getElementById('card').classList.remove('off');
      document.getElementById('title').textContent = s.title || 'Nothing playing';
      document.getElementById('sub').textContent = s.folder || '';
      document.getElementById('pp').innerHTML = s.playing ? '&#10074;&#10074;' : '&#9654;';
      document.getElementById('bar').style.width = (s.duration ? s.position / s.duration * 100 : 0) + '%';
      document.getElementById('cur').textContent = fmt(s.position);
      document.getElementById('left').textContent = s.duration ? '-' + fmt(s.duration - s.position) : '';
      document.getElementById('lp').textContent = s.loop === 'one' ? 'Loop one' : s.loop === 'all' ? 'Loop all' : 'Loop';
      document.getElementById('lp').classList.toggle('on', s.loop !== 'off');
      document.getElementById('sh').classList.toggle('on', !!s.shuffle);
      document.getElementById('mu').innerHTML = s.muted ? '&#128263;' : '&#128264;';
      if (!dragging) document.getElementById('vol').value = s.volume ?? 80;
      document.getElementById('next').textContent = s.next ? 'Next: ' + s.next : '';
    } catch { document.getElementById('card').classList.add('off'); document.getElementById('title').textContent = 'Not connected — is BK Audio Player open?'; }
  }
  poll(); setInterval(poll, 1000);
</script></body></html>`;
}

module.exports = { start, stop, status, setState, COMMANDS };
