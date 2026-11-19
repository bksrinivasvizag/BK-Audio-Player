// Safe bridge between the window and the main process
const { contextBridge, ipcRenderer, webUtils, webFrame } = require('electron');

contextBridge.exposeInMainWorld('api', {
  platform: process.platform,
  setZoom: (z) => webFrame.setZoomFactor(z),
  displayInfo: () => ipcRenderer.invoke('display:info'),
  getConfig: () => ipcRenderer.invoke('config:get'),
  setConfig: (partial) => ipcRenderer.send('config:set', partial),
  pickFolders: () => ipcRenderer.invoke('folders:pick'),
  scanFolder: (root) => ipcRenderer.invoke('library:scan', root),
  tracksFromPaths: (paths) => ipcRenderer.invoke('tracks:fromPaths', paths),
  classifyPaths: (paths) => ipcRenderer.invoke('paths:classify', paths),
  pathForFile: (file) => { try { return webUtils.getPathForFile(file); } catch { return ''; } },
  reveal: (p) => ipcRenderer.invoke('shell:reveal', p),
  openFolder: (p) => ipcRenderer.invoke('shell:openFolder', p),
  getOpenAtLogin: () => ipcRenderer.invoke('login:get'),
  setOpenAtLogin: (on) => ipcRenderer.invoke('login:set', on),
  watchFolders: (roots) => ipcRenderer.invoke('library:watch', roots),
  onLibraryChanged: (cb) => ipcRenderer.on('library:changed', (_e, root) => cb(root)),
  setGlobalShortcuts: (on) => ipcRenderer.invoke('shortcuts:set', on),
  playlists: {
    list: () => ipcRenderer.invoke('playlists:list'),
    save: (name, paths) => ipcRenderer.invoke('playlists:save', name, paths),
    load: (name) => ipcRenderer.invoke('playlists:load', name),
    remove: (name) => ipcRenderer.invoke('playlists:delete', name),
    exportM3U: (paths, name) => ipcRenderer.invoke('m3u:export', paths, name),
    importM3U: () => ipcRenderer.invoke('m3u:import'),
  },
  onCommand: (cb) => ipcRenderer.on('command', (_e, cmd) => cb(cmd)),
  onOpenFiles: (cb) => ipcRenderer.on('open-files', (_e, tracks) => cb(tracks)),
});
