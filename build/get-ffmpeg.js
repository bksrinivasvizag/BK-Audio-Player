// electron-builder "beforePack" hook: puts the right ffmpeg into each build
// (Windows x64, Mac with Intel chip, Mac with Apple chip). BK Audio Player uses it to play the sound of
// video files and YouTube links, and yt-dlp uses it to save YouTube sound as MP3.
//
// The binaries come from the ffmpeg-static project's GitHub release and are checked against their SHA-256.
// ffmpeg is free software (GPL) — its licence text is copied next to it in the app.
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const crypto = require('crypto');
const { execFileSync } = require('child_process');

const TAG = 'b6.1.1';
const BASE = `https://github.com/eugeneware/ffmpeg-static/releases/download/${TAG}/`;
const SHA256 = {   // of the .gz files in that release
  'win32-x64': '8883a3dffbd0a16cf4ef95206ea05283f78908dbfb118f73c83f4951dcc06d77',
  'darwin-x64': '929b375c1182d956c51f7ac25e0b2b0411fb01f6f407aa15c9758efeb4242106',
  'darwin-arm64': '8923876afa8db5585022d7860ec7e589af192f441c56793971276d450ed3bbfa',
};
const ARCH = { 0: 'ia32', 1: 'x64', 2: 'armv7l', 3: 'arm64', 4: 'universal' };

async function get(url) {
  for (let attempt = 1; ; attempt++) {
    try {
      const r = await fetch(url);
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return Buffer.from(await r.arrayBuffer());
    } catch (e) {
      if (attempt >= 3) throw new Error(`${url}: ${e.message}`);
      await new Promise(res => setTimeout(res, 3000 * attempt));
    }
  }
}

exports.default = async function getFfmpeg(context) {
  const platform = context.electronPlatformName;
  const arch = typeof context.arch === 'number' ? ARCH[context.arch] : String(context.arch);
  const key = `${platform}-${arch}`;
  const projectDir = (context.packager && context.packager.info && context.packager.info.projectDir) || process.cwd();
  const root = path.join(projectDir, 'vendor', 'ffmpeg');
  const exe = platform === 'win32' ? 'ffmpeg.exe' : 'ffmpeg';
  const dir = path.join(root, key);
  const bin = path.join(dir, exe);

  if (!fs.existsSync(bin)) {
    fs.mkdirSync(dir, { recursive: true });
    if (process.env.BKAP_FFMPEG_LOCAL) {                  // local test builds: use an ffmpeg already on this computer
      fs.copyFileSync(process.env.BKAP_FFMPEG_LOCAL, bin);
    } else {
      if (!SHA256[key]) throw new Error(`No ffmpeg available for ${key}`);
      console.log(`  • downloading ffmpeg for ${key}`);
      const gz = await get(`${BASE}ffmpeg-${key}.gz`);
      const sum = crypto.createHash('sha256').update(gz).digest('hex');
      if (sum !== SHA256[key]) throw new Error(`ffmpeg for ${key}: checksum mismatch (${sum})`);
      fs.writeFileSync(bin, zlib.gunzipSync(gz));
      try { fs.writeFileSync(path.join(dir, 'LICENSE.txt'), await get(`${BASE}${key}.LICENSE`)); } catch (e) { console.log(`  • ffmpeg licence text not downloaded: ${e.message}`); }
    }
    fs.chmodSync(bin, 0o755);
  }

  // vendor/ffmpeg/current is what package.json's extraResources copies into this build
  const cur = path.join(root, 'current');
  fs.rmSync(cur, { recursive: true, force: true });
  fs.mkdirSync(cur, { recursive: true });
  fs.copyFileSync(bin, path.join(cur, exe));
  fs.chmodSync(path.join(cur, exe), 0o755);
  if (fs.existsSync(path.join(dir, 'LICENSE.txt'))) fs.copyFileSync(path.join(dir, 'LICENSE.txt'), path.join(cur, 'LICENSE.txt'));
  // Macs with Apple chips only run signed programs: give ffmpeg a local ("ad-hoc") signature
  if (platform === 'darwin' && process.platform === 'darwin') {
    try { execFileSync('codesign', ['--force', '--sign', '-', path.join(cur, exe)]); } catch (e) { console.log(`  • codesign ffmpeg: ${e.message}`); }
  }
  console.log(`  • ffmpeg for ${key} ready`);
};
