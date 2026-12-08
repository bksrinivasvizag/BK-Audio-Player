# Third-party notices

BK Audio Player is released under the MIT License (see [LICENSE](LICENSE)). It builds on the open-source components below. Each keeps its own license, and the MIT License of this project does not replace them.

- **Electron** (MIT), https://www.electronjs.org. It includes Chromium; Electron's own LICENSE and LICENSES.chromium.html list the licenses of Chromium and its dependencies.
- **electron-updater** (MIT), https://github.com/electron-userland/electron-builder. Used for automatic updates.
- **electron-builder** (MIT), https://www.electron.build. Build tool only.
- **qrcode** (MIT), https://github.com/soldair/node-qrcode. Used to draw QR codes.
- **FFmpeg** (GNU GPL), https://ffmpeg.org. The installers include FFmpeg binaries taken from the ffmpeg-static release b6.1.1 (https://github.com/eugeneware/ffmpeg-static/releases/tag/b6.1.1). The build copies the FFmpeg license text next to the binary. FFmpeg source code is available from https://ffmpeg.org/download.html.
- **yt-dlp** (Unlicense): not included in this repository or in the builds. It is downloaded at run time from its official GitHub releases, https://github.com/yt-dlp/yt-dlp.