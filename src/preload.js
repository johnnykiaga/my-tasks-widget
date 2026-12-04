const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  // Always on top
  getAlwaysOnTop: () => ipcRenderer.invoke('get-always-on-top'),
  setAlwaysOnTop: (value) => ipcRenderer.send('set-always-on-top', value),
  onPinChanged: (callback) => ipcRenderer.on('pin-changed', (_e, value) => callback(value)),

  // Window control
  minimizeToTray: () => ipcRenderer.send('minimize-to-tray'),
  quitApp: () => ipcRenderer.send('quit-app'),
  setCollapsedSize: (collapsed) => ipcRenderer.send('set-collapsed-size', collapsed),

  // Notifications (native)
  showNotification: (title, body) => ipcRenderer.send('show-notification', { title, body }),

  // Clipboard
  readClipboard: () => ipcRenderer.invoke('read-clipboard'),
  writeClipboard: (text) => ipcRenderer.send('write-clipboard', text),
  onClipboardChange: (callback) => ipcRenderer.on('clipboard-change', (_e, text) => callback(text)),

  // External
  openExternal: (url) => ipcRenderer.send('open-external', url),

  // From main → renderer
  onOpenAddTask: (callback) => ipcRenderer.on('open-add-task', () => callback()),
  onSetCollapsed: (callback) => ipcRenderer.on('set-collapsed', (_e, value) => callback(value)),
});
