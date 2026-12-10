# BK Audio Player (Windows + macOS)

## Download BK Audio Player 1.5.20

| Computer | Download |
|---|---|
| **Windows** (installer, updates itself) | [BK-Audio-Player-Setup-1.5.20.exe](https://github.com/bksrinivasvizag/BK-Audio-Player-Releases/releases/download/v1.5.20/BK-Audio-Player-Setup-1.5.20.exe) |
| **Windows** (portable, no install) | [BK-Audio-Player-Portable-1.5.20.exe](https://github.com/bksrinivasvizag/BK-Audio-Player-Releases/releases/download/v1.5.20/BK-Audio-Player-Portable-1.5.20.exe) |
| **Mac with Apple chip** (M1 and newer) | [BK-Audio-Player-1.5.20-arm64.dmg](https://github.com/bksrinivasvizag/BK-Audio-Player-Releases/releases/download/v1.5.20/BK-Audio-Player-1.5.20-arm64.dmg) |

The newest version is always on the [Releases page](https://github.com/bksrinivasvizag/BK-Audio-Player-Releases/releases/latest). This repository holds the source code, under the MIT license.

## Run it
1. Install Node.js 20 or newer from https://nodejs.org
2. Open a terminal in this folder and run:
   ```
   npm install
   npm start
   ```

## Build an installer
- Windows (run on a PC): `npm run dist:win`. This makes an installer and a portable .exe in `dist/`.
- macOS (run on a Mac): `npm run dist:mac`. This makes a .dmg in `dist/`.

## Releases and updates
- Pushing a tag (e.g. `v1.5.7`) builds Windows and Mac (Apple chip) on GitHub and puts the files on the public repository
  [BK-Audio-Player-Releases](https://github.com/bksrinivasvizag/BK-Audio-Player-Releases/releases). The code here is open source (MIT license).
  The build needs the secret `RELEASES_TOKEN`: a fine-grained token with *Contents: Read and write* on that repository only.
- The installed Windows app downloads new versions by itself and installs them when it closes (or at once with "Restart and update").
  The portable .exe and the Mac app only say that a new version is out and open the download page. Settings → Updates can switch the checks off.

## Features
- **Left box:** library folders at the top. Tick a folder to include it in search, click it to browse only that folder, use ⟳ to rescan it or ✕ to remove it. The search box is at the bottom.
- **Right box:** the queue at the top and the player controls at the bottom.
- **Resizing:** the window resizes freely (minimum 360×300). Drag the bar between the two boxes, or the bar inside the left box. Double-click a bar to reset it. If the window is narrower than 640 px, the two boxes stack on top of each other.
- **Themes:** Midnight, Studio, Serene and Serene Dark. Pick one from the toolbar or in Settings.
- **Loop:** use **All** to repeat the whole queue or **One** to repeat the current song. Press L to switch between off, all and one.
- **Shuffle, stop, and fade out and stop:** set the fade length in Settings. Shuffle plays every song once per round; with Loop off the queue then ends, with Loop all a new round starts.
- **Sound output:** choose which sound card or speaker plays the audio. The list updates when devices are plugged in or removed.
- **Playlists:** save and load named playlists, or import and export `.m3u` files.
- **Keyboard:** Space, the arrow keys, M, L and S work in the app. Ctrl/⌘ + Alt/⌥ + Shift + Space / arrow shortcuts work while the app is in the background (they don't clash with BK Video Player's Ctrl/⌘ + Alt/⌥ keys; if another app holds one, Settings says which), and the keyboard media keys also work.
- **Drag and drop:** reorder the queue, or drag songs from the results into the queue. You can also drop folders or audio files onto the window from Explorer or Finder.
- **Right-click in Explorer / Finder:** a folder → Add to BK Audio Player library; audio or video files → Add to BK Audio Player queue, Add to BK Audio Player playlist, or Play in BK Audio Player. On Windows the playlist entry opens a list of your saved playlists plus New playlist… (Windows 11: Show more options, or Shift + right-click). On the Mac it is a Quick Action that asks which playlist inside the app. Songs already in a playlist aren't added twice. Turn this on or off in Settings.
- **Saved settings:** the app remembers your folders, queue, playback position, theme, sound output, volume and layout.

- **Video files:** MP4, M4V, MOV, MKV, WebM, AVI, WMV, FLV and MPG files appear with a small video icon. Only their sound is played, through the bundled ffmpeg. Use the All / Songs / Videos switch above the song list, or right-click → Open video to watch one in your video player.
- **YouTube (sound only):** paste links with the YouTube button above the queue, with Ctrl+V, with right-click → Paste in the YouTube window, or by dragging a link onto the queue. Playlist links add every video. Right-click → Save sound as MP3 keeps a copy in the folder set in Settings. The free yt-dlp tool is downloaded the first time and updates itself.

**Supported formats:** MP3, M4A/AAC, WAV, FLAC, OGG, OPUS, WEBM, plus the sound of MP4, M4V, MOV, MKV, AVI, WMV, FLV and MPG videos.

ffmpeg (GPL) is included in the builds; its licence text is in the app's `resources/ffmpeg` folder. Builds download it automatically (see `build/get-ffmpeg.js`).
