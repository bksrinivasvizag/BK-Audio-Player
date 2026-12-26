// BK Audio Player — what one sound card plays, for the recorders (Windows only; the listening itself: sound-card.cs)
const { spawn } = require('child_process');
const fs = require('fs'), fsp = fs.promises, path = require('path');

const RATE = 48000, PIECE = 4096 * 4;                 // (pieces of a twelfth of a second, as the recorders' own)
const supported = () => process.platform === 'win32';
// the program's text, where PowerShell can read it (inside the installed app it is packed)
let codeAt = null;
async function codeFile(dir) {
  if (codeAt) return codeAt;
  const text = await fsp.readFile(path.join(__dirname, 'sound-card.cs'), 'utf8'), file = path.join(dir, 'sound-card.cs');
  const old = await fsp.readFile(file, 'utf8').catch(() => '');
  if (old !== text) await fsp.writeFile(file, text, 'utf8');
  return (codeAt = file);
}

class CardListener {
  // dir: a folder of the app's own; onPiece(Buffer); onEnd(why): it stopped by itself
  constructor({ dir, onPiece, onEnd }) { this.dir = dir; this.onPiece = onPiece; this.onEnd = onEnd; this.p = null; }
  // → { ok, rate } once the sound comes, or { error }
  async start(name) {
    if (!supported()) return { error: 'What a sound card plays can only be recorded on Windows' };
    let file; try { file = await codeFile(this.dir); } catch (err) { return { error: String((err && err.message) || err) }; }
    const q = (s) => `'${String(s).replace(/['\u2018\u2019\u201a\u201b]/g, (c) => c + c)}'`;
    const cmd = `$ErrorActionPreference='Stop'; Add-Type -TypeDefinition ([IO.File]::ReadAllText(${q(file)})); exit [BkSoundCard]::Listen(${q(name)})`;
    return new Promise((res) => {
      let p, answered = false, err = '', rest = Buffer.alloc(0);
      const answer = (r) => { if (answered) return; answered = true; clearTimeout(slow); res(r); };
      const slow = setTimeout(() => { answer({ error: 'The sound card did not answer' }); this.stop(); }, 20000);
      try { p = this.p = spawn('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', cmd], { windowsHide: true, stdio: ['pipe', 'pipe', 'pipe'] }); }
      catch (e) { return answer({ error: `Windows PowerShell could not be started (${(e && e.message) || e})` }); }
      p.stdin.on('error', () => {});
      p.stderr.on('data', (d) => { if (err.length < 2000) err += d; });
      p.stdout.on('data', (d) => {
        answer({ ok: true, rate: RATE });
        if (this.p !== p) return;
        rest = rest.length ? Buffer.concat([rest, d]) : d;
        while (rest.length >= PIECE) { this.onPiece(rest.subarray(0, PIECE)); rest = rest.subarray(PIECE); }
      });
      const gone = (e) => {
        const why = e ? `Windows PowerShell could not be started (${e.message || e})` : (err.trim().split(/\r?\n/)[0] || 'The sound card stopped answering').slice(0, 200);
        const was = this.p === p; if (was) this.p = null;
        if (!answered) answer({ error: why }); else if (was) this.onEnd(why);
      };
      p.on('error', gone); p.on('close', () => gone());
    });
  }
  stop() {
    const p = this.p; this.p = null; if (!p) return;
    try { p.stdin.end(); } catch {}                    // (it ends by itself; if it does not, it is ended)
    const t = setTimeout(() => { try { p.kill(); } catch {} }, 1500); p.on('close', () => clearTimeout(t));
  }
}
module.exports = { CardListener, supported };
