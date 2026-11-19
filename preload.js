// Safe bridge between the window and the main process
const { contextBridge, ipcRenderer, webUtils } = require('electron');

contextBridge.exposeInMainWorld('api', {
  platform: process.platform,
  getConfig: () => ipcRenderer.invoke('config:get'),
  setConfig: (partial) => ipcRenderer.send('config:set', partial),
  pickFolders: () => ipcRenderer.invoke('folders:pick'),
  scanFolder: (root) => ipcRenderer.invoke('library:scan', root),
  tracksFromPaths: (paths) => ipcRenderer.invoke('tracks:fromPaths', paths),
  classifyPaths: (paths) => ipcRenderer.invoke('paths:classify', paths),
  pathForFile: (file) => { try { return webUtils.getPathForFile(file); } catch { return ''; } },
  reveal: (p) => ipcRenderer.invoke('shell:reveal', p),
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
});
