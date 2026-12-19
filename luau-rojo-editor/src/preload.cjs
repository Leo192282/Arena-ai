const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('studio', {
  chooseProject: () => ipcRenderer.invoke('choose-project'), listFiles: () => ipcRenderer.invoke('list-files'),
  readFile: rel => ipcRenderer.invoke('read-file', rel), saveFile: (rel, text, hash) => ipcRenderer.invoke('save-file', rel, text, hash),
  run: rel => ipcRenderer.invoke('run-script', rel), startRojo: () => ipcRenderer.invoke('start-rojo'), stop: kind => ipcRenderer.invoke('stop-process', kind),
  copySample: () => ipcRenderer.invoke('copy-sample'), openDocs: () => ipcRenderer.invoke('open-docs'),
  onProcess: callback => ipcRenderer.on('process-event', (_, event) => callback(event))
});
