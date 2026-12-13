const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('personalVault', {
  getTheme: () => ipcRenderer.invoke('vault:theme'),
  setTheme: theme => ipcRenderer.invoke('vault:theme', theme),
  importOpenAI: () => ipcRenderer.invoke('vault:import-openai'),
});
