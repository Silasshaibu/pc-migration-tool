const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  startDiscovery: () => ipcRenderer.invoke('start-discovery'),

  networkSourceMode: (options) =>
    ipcRenderer.invoke('network-source-mode', options),
  networkDestMode: () => ipcRenderer.invoke('network-dest-mode'),
  onTransferProgress: (callback) => {
    ipcRenderer.on('transfer-progress', (event, data) => callback(data));
    return () => ipcRenderer.removeAllListeners('transfer-progress');
  },

  compressApps: (options) => ipcRenderer.invoke('compress-apps', options),
  decompressApps: (options) => ipcRenderer.invoke('decompress-apps', options),

  registryExport: (options) => ipcRenderer.invoke('registry-export', options),
  registryImport: (options) => ipcRenderer.invoke('registry-import', options),

  installApps: (options) => ipcRenderer.invoke('install-apps', options),

  storeSet: (key, value) => ipcRenderer.invoke('store-set', key, value),
  storeGet: (key) => ipcRenderer.invoke('store-get', key),

  openDirectory: () => ipcRenderer.invoke('dialog-open-directory'),

  log: (message) => ipcRenderer.invoke('log-message', message),
});
