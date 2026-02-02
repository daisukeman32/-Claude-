const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('api', {
  getMemoryInfo: () => ipcRenderer.invoke('get-memory-info'),
  getSystemInfo: () => ipcRenderer.invoke('get-system-info'),
  getTopProcesses: () => ipcRenderer.invoke('get-top-processes'),
  releaseMemory: () => ipcRenderer.invoke('release-memory'),
  getCpuUsage: () => ipcRenderer.invoke('get-cpu-usage'),

  windowMinimize: () => ipcRenderer.send('window-minimize'),
  windowMaximize: () => ipcRenderer.send('window-maximize'),
  windowClose: () => ipcRenderer.send('window-close')
});
