const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('pomodoroAPI', {
  onTimerComplete: (mode) => ipcRenderer.invoke('timer-complete', mode),
  updateTrayTitle: (text) => ipcRenderer.invoke('update-tray-title', text),
});
