// BK Audio Player — right-click menu in Windows File Explorer and macOS Finder
//
// Windows: adds per-user registry entries (HKCU, no admin needed):
//   folders / drives  → "Add to BK Audio Player library"
//   audio files       → "Add to BK Audio Player queue", "Play in BK Audio Player"
//   (Windows 11 shows these under "Show more options")
// macOS: installs Quick Actions in ~/Library/Services (right-click → Quick Actions)
//
// Each menu item starts the app with a self-contained argument
// (--ap-add-folder=PATH, --ap-queue=PATH, --ap-play=PATH); the running app picks it up.

const { app } = require('electron');
const path = require('path');
const fs = require('fs');
const os = require('os');
const { execFile } = require('child_process');

const AUDIO_EXTS = ['.mp3', '.m4a', '.m4b', '.aac', '.wav', '.flac', '.ogg', '.oga', '.opus', '.weba', '.webm'];
// video files: their sound is played
const VIDEO_EXTS = ['.mp4', '.m4v', '.mov', '.mkv', '.avi', '.wmv', '.flv', '.mpg', '.mpeg'];
const MENU_EXTS = [...AUDIO_EXTS, ...VIDEO_EXTS];
const run = (cmd, args) => new Promise((resolve) => execFile(cmd, args, { windowsHide: true }, (err) => resolve(!err)));

// ---------------- Windows ----------------
const HK = 'HKEY_CURRENT_USER\\Software\\Classes';
const regStr = (s) => '"' + String(s).replace(/\\/g, '\\\\').replace(/"/g, '\\"') + '"';
function winKeys() {
  const keys = [`${HK}\\Directory\\shell\\AudioPlayer.AddLibrary`, `${HK}\\Drive\\shell\\AudioPlayer.AddLibrary`];
  for (const e of MENU_EXTS) {
    keys.push(`${HK}\\SystemFileAssociations\\${e}\\shell\\AudioPlayer.Queue`);
    keys.push(`${HK}\\SystemFileAssociations\\${e}\\shell\\AudioPlayer.Play`);
  }
  return keys;
}
async function regImport(lines) {
  const file = path.join(os.tmpdir(), `audio-player-menu-${process.pid}.reg`);
  fs.writeFileSync(file, Buffer.from('\ufeff' + ['Windows Registry Editor Version 5.00', '', ...lines, ''].join('\r\n'), 'utf16le'));
  const ok = await run('reg', ['import', file]);
  try { fs.unlinkSync(file); } catch {}
  return ok;
}
async function winRegister() {
  const exe = process.execPath;
  const icon = regStr(`"${exe}",0`);
  const lines = [];
  const add = (key, label, arg, multi) => {
    lines.push(`[${key}]`, `@=${regStr(label)}`, `"Icon"=${icon}`);
    if (multi) lines.push(`"MultiSelectModel"="Player"`);
    lines.push('', `[${key}\\command]`, `@=${regStr(`"${exe}" "${arg}"`)}`, '');
  };
  add(`${HK}\\Directory\\shell\\AudioPlayer.AddLibrary`, 'Add to BK Audio Player library', '--ap-add-folder=%V', true);
  // drive roots end with "\" — the trailing "." stops it from escaping the closing quote ("I:\." = "I:\")
  add(`${HK}\\Drive\\shell\\AudioPlayer.AddLibrary`, 'Add to BK Audio Player library', '--ap-add-folder=%V.', false);
  for (const e of MENU_EXTS) {
    add(`${HK}\\SystemFileAssociations\\${e}\\shell\\AudioPlayer.Queue`, 'Add to BK Audio Player queue', '--ap-queue=%1', true);
    add(`${HK}\\SystemFileAssociations\\${e}\\shell\\AudioPlayer.Play`, 'Play in BK Audio Player', '--ap-play=%1', true);
  }
  return regImport(lines);
}
async function winUnregister() {
  return regImport(winKeys().map(k => `[-${k}]`));
}

// ---------------- macOS ----------------
const servicesDir = () => path.join(os.homedir(), 'Library', 'Services');
const MAC_ACTIONS = [
  { file: 'Add to BK Audio Player Library.workflow', label: 'Add to BK Audio Player Library', flag: '--ap-add-folder', test: '-d', types: ['public.folder'] },
  { file: 'Add to BK Audio Player Queue.workflow', label: 'Add to BK Audio Player Queue', flag: '--ap-queue', test: '-f', types: ['public.audio', 'public.movie'] },
  { file: 'Play in BK Audio Player.workflow', label: 'Play in BK Audio Player', flag: '--ap-play', test: '-f', types: ['public.audio', 'public.movie'] },
];
const xml = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
// fixed IDs, made from the Quick Action's name: the file comes out the same at every start, so it isn't rewritten
const uuid = (seed) => {
  const h = require('crypto').createHash('sha1').update('BK Audio Player|' + seed).digest('hex').toUpperCase();
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-8${h.slice(17, 20)}-${h.slice(20, 32)}`;
};
function macBundlePath() { return path.resolve(process.execPath, '..', '..', '..'); }   // …/BK Audio Player.app
function infoPlist(a) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
	<key>NSServices</key>
	<array>
		<dict>
			<key>NSBackgroundColorName</key><string>background</string>
			<key>NSIconName</key><string>NSActionTemplate</string>
			<key>NSMenuItem</key><dict><key>default</key><string>${xml(a.label)}</string></dict>
			<key>NSMessage</key><string>runWorkflowAsService</string>
			<key>NSRequiredContext</key><dict><key>NSApplicationIdentifier</key><string>com.apple.finder</string></dict>
			<key>NSSendFileTypes</key><array>${a.types.map(t => `<string>${t}</string>`).join('')}</array>
		</dict>
	</array>
</dict>
</plist>
`;
}
function wflow(a, appPath) {
  const script = [
    `APP=${JSON.stringify(appPath)}`,
    'args=()',
    `for f in "$@"; do if [ ${a.test} "$f" ]; then args+=("${a.flag}=$f"); fi; done`,
    'if [ ${#args[@]} -gt 0 ]; then open -n "$APP" --args "${args[@]}"; fi',
  ].join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
	<key>AMApplicationBuild</key><string>523</string>
	<key>AMApplicationVersion</key><string>2.10</string>
	<key>AMDocumentVersion</key><string>2</string>
	<key>actions</key>
	<array>
		<dict>
			<key>action</key>
			<dict>
				<key>AMAccepts</key><dict><key>Container</key><string>List</string><key>Optional</key><true/><key>Types</key><array><string>com.apple.cocoa.string</string></array></dict>
				<key>AMActionVersion</key><string>2.0.3</string>
				<key>AMApplication</key><array><string>Automator</string></array>
				<key>AMParameterProperties</key><dict><key>COMMAND_STRING</key><dict/><key>CheckedForUserDefaultShell</key><dict/><key>inputMethod</key><dict/><key>shell</key><dict/><key>source</key><dict/></dict>
				<key>AMProvides</key><dict><key>Container</key><string>List</string><key>Types</key><array><string>com.apple.cocoa.string</string></array></dict>
				<key>ActionBundlePath</key><string>/System/Library/Automator/Run Shell Script.action</string>
				<key>ActionName</key><string>Run Shell Script</string>
				<key>ActionParameters</key>
				<dict>
					<key>COMMAND_STRING</key><string>${xml(script)}</string>
					<key>CheckedForUserDefaultShell</key><true/>
					<key>inputMethod</key><integer>1</integer>
					<key>shell</key><string>/bin/bash</string>
					<key>source</key><string></string>
				</dict>
				<key>BundleIdentifier</key><string>com.apple.RunShellScript</string>
				<key>CFBundleVersion</key><string>2.0.3</string>
				<key>CanShowSelectedItemsWhenRun</key><false/>
				<key>CanShowWhenRun</key><true/>
				<key>Category</key><array><string>AMCategoryUtilities</string></array>
				<key>Class Name</key><string>RunShellScriptAction</string>
				<key>InputUUID</key><string>${uuid(a.file + '|input')}</string>
				<key>Keywords</key><array><string>Shell</string><string>Script</string></array>
				<key>OutputUUID</key><string>${uuid(a.file + '|output')}</string>
				<key>UUID</key><string>${uuid(a.file + '|action')}</string>
				<key>UnlocalizedApplications</key><array><string>Automator</string></array>
				<key>arguments</key>
				<dict>
					<key>0</key><dict><key>default value</key><integer>0</integer><key>name</key><string>inputMethod</string><key>required</key><string>0</string><key>type</key><string>0</string><key>uuid</key><string>0</string></dict>
					<key>1</key><dict><key>default value</key><false/><key>name</key><string>CheckedForUserDefaultShell</string><key>required</key><string>0</string><key>type</key><string>0</string><key>uuid</key><string>1</string></dict>
					<key>2</key><dict><key>default value</key><string></string><key>name</key><string>source</string><key>required</key><string>0</string><key>type</key><string>0</string><key>uuid</key><string>2</string></dict>
					<key>3</key><dict><key>default value</key><string></string><key>name</key><string>COMMAND_STRING</string><key>required</key><string>0</string><key>type</key><string>0</string><key>uuid</key><string>3</string></dict>
					<key>4</key><dict><key>default value</key><string>/bin/sh</string><key>name</key><string>shell</string><key>required</key><string>0</string><key>type</key><string>0</string><key>uuid</key><string>4</string></dict>
				</dict>
				<key>isViewVisible</key><integer>1</integer>
				<key>location</key><string>309.000000:253.000000</string>
				<key>nibPath</key><string>/System/Library/Automator/Run Shell Script.action/Contents/Resources/Base.lproj/main.nib</string>
			</dict>
			<key>isViewVisible</key><integer>1</integer>
		</dict>
	</array>
	<key>connectors</key><dict/>
	<key>workflowMetaData</key>
	<dict>
		<key>applicationBundleID</key><string>com.apple.finder</string>
		<key>applicationBundleIDsByPath</key><dict><key>/System/Library/CoreServices/Finder.app</key><string>com.apple.finder</string></dict>
		<key>applicationPath</key><string>/System/Library/CoreServices/Finder.app</string>
		<key>inputTypeIdentifier</key><string>com.apple.Automator.fileSystemObject</string>
		<key>outputTypeIdentifier</key><string>com.apple.Automator.nothing</string>
		<key>presentationMode</key><integer>15</integer>
		<key>processesInput</key><false/>
		<key>serviceInputTypeIdentifier</key><string>com.apple.Automator.fileSystemObject</string>
		<key>serviceOutputTypeIdentifier</key><string>com.apple.Automator.nothing</string>
		<key>serviceProcessesInput</key><false/>
		<key>systemImageName</key><string>NSActionTemplate</string>
		<key>useAutomaticInputType</key><false/>
		<key>workflowTypeIdentifier</key><string>com.apple.Automator.servicesMenu</string>
	</dict>
</dict>
</plist>
`;
}
const OLD_MAC_FILES = ['Add to Audio Player Library.workflow', 'Add to Audio Player Queue.workflow', 'Play in Audio Player.workflow'];
function removeOldMacActions() {
  let removed = false;
  for (const f of OLD_MAC_FILES) {
    const p = path.join(servicesDir(), f);
    if (fs.existsSync(p)) { try { fs.rmSync(p, { recursive: true, force: true }); removed = true; } catch {} }
  }
  return removed;
}
// write only when the file is missing or different (the app checks the Quick Actions at every start)
function writeIfChanged(file, content) {
  try { if (fs.readFileSync(file, 'utf8') === content) return false; } catch {}
  fs.writeFileSync(file, content);
  return true;
}
async function macRegister() {
  let changed = removeOldMacActions();
  const appPath = macBundlePath();
  for (const a of MAC_ACTIONS) {
    const dir = path.join(servicesDir(), a.file, 'Contents');
    fs.mkdirSync(dir, { recursive: true });
    if (writeIfChanged(path.join(dir, 'Info.plist'), infoPlist(a))) changed = true;
    if (writeIfChanged(path.join(dir, 'document.wflow'), wflow(a, appPath))) changed = true;
  }
  if (changed) await run('/System/Library/CoreServices/pbs', ['-update']);   // tell macOS only when something changed
  return true;
}
async function macUnregister() {
  removeOldMacActions();
  for (const a of MAC_ACTIONS) { try { fs.rmSync(path.join(servicesDir(), a.file), { recursive: true, force: true }); } catch {} }
  await run('/System/Library/CoreServices/pbs', ['-update']);
  return true;
}

// ---------------- public ----------------
const supported = () => app.isPackaged && (process.platform === 'win32' || process.platform === 'darwin');
async function setShellMenu(on) {
  if (!supported()) return false;
  try {
    if (process.platform === 'win32') return on ? winRegister() : winUnregister();
    return on ? macRegister() : macUnregister();
  } catch (e) { console.error('shell menu', e); return false; }
}

module.exports = { setShellMenu, supported, AUDIO_EXTS, VIDEO_EXTS };
