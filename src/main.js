const { app, BrowserWindow, Tray, Menu, nativeImage, ipcMain, Notification, shell, clipboard } = require('electron');
const path = require('path');
const fs = require('fs');

// Keep references
let mainWindow = null;
let tray = null;
let isQuitting = false;

// App settings (persisted simply)
const userDataPath = app.getPath('userData');
const settingsPath = path.join(userDataPath, 'window-state.json');

function loadWindowState() {
  try {
    if (fs.existsSync(settingsPath)) {
      return JSON.parse(fs.readFileSync(settingsPath, 'utf8'));
    }
  } catch (e) {}
  return {
    x: undefined,
    y: undefined,
    width: 360,
    height: 520,
    isCollapsed: false,
    alwaysOnTop: true
  };
}

function saveWindowState(state) {
  try {
    fs.writeFileSync(settingsPath, JSON.stringify(state, null, 2));
  } catch (e) {}
}

function createWindow() {
  const state = loadWindowState();

  mainWindow = new BrowserWindow({
    width: state.width || 360,
    height: state.height || 520,
    x: state.x,
    y: state.y,
    minWidth: 52,
    minHeight: 52,
    frame: false,
    transparent: true,
    resizable: true,
    maximizable: false,
    fullscreenable: false,
    skipTaskbar: false,
    alwaysOnTop: state.alwaysOnTop !== false,
    hasShadow: true,
    thickFrame: false,
    backgroundColor: '#00000000',
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    },
    icon: path.join(__dirname, '..', 'build', process.platform === 'win32' ? 'icon.ico' : 'icon.png')
  });

  mainWindow.loadFile(path.join(__dirname, 'index.html'));

  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
    if (state.isCollapsed) {
      mainWindow.webContents.send('set-collapsed', true);
    }
  });

  const saveState = () => {
    if (!mainWindow) return;
    const bounds = mainWindow.getBounds();
    const current = loadWindowState();
    saveWindowState({
      ...current,
      x: bounds.x,
      y: bounds.y,
      width: bounds.width,
      height: bounds.height,
      alwaysOnTop: mainWindow.isAlwaysOnTop()
    });
  };

  mainWindow.on('moved', saveState);
  mainWindow.on('resized', saveState);

  mainWindow.on('close', (e) => {
    if (!isQuitting) {
      e.preventDefault();
      mainWindow.hide();
    }
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  if (process.argv.includes('--enable-logging')) {
    mainWindow.webContents.openDevTools({ mode: 'detach' });
  }
}

function createTray() {
  const trayIconPath = path.join(__dirname, '..', 'build', 'tray-icon.png');
  const iconPath = path.join(__dirname, '..', 'build', 'icon.png');

  let trayIcon = nativeImage.createFromPath(
    fs.existsSync(trayIconPath) ? trayIconPath : iconPath
  );
  if (trayIcon.isEmpty()) {
    trayIcon = nativeImage.createEmpty();
  } else {
    trayIcon = trayIcon.resize({ width: 16, height: 16 });
  }

  tray = new Tray(trayIcon);
  tray.setToolTip('My Tasks');

  const contextMenu = Menu.buildFromTemplate([
    {
      label: 'Show My Tasks',
      click: () => {
        if (mainWindow) {
          mainWindow.show();
          mainWindow.focus();
        }
      }
    },
    {
      label: 'Add Task',
      click: () => {
        if (mainWindow) {
          mainWindow.show();
          mainWindow.focus();
          mainWindow.webContents.send('open-add-task');
        }
      }
    },
    { type: 'separator' },
    {
      label: 'Always on Top',
      type: 'checkbox',
      checked: mainWindow ? mainWindow.isAlwaysOnTop() : true,
      click: (item) => {
        if (mainWindow) {
          mainWindow.setAlwaysOnTop(item.checked);
          const state = loadWindowState();
          state.alwaysOnTop = item.checked;
          saveWindowState(state);
          mainWindow.webContents.send('pin-changed', item.checked);
        }
      }
    },
    { type: 'separator' },
    {
      label: 'Quit',
      click: () => {
        isQuitting = true;
        app.quit();
      }
    }
  ]);

  tray.setContextMenu(contextMenu);

  tray.on('click', () => {
    if (mainWindow) {
      if (mainWindow.isVisible()) {
        mainWindow.hide();
      } else {
        mainWindow.show();
        mainWindow.focus();
      }
    }
  });

  tray.on('double-click', () => {
    if (mainWindow) {
      mainWindow.show();
      mainWindow.focus();
    }
  });
}

// ========== IPC Handlers ==========
ipcMain.handle('get-always-on-top', () => {
  return mainWindow ? mainWindow.isAlwaysOnTop() : false;
});

ipcMain.on('set-always-on-top', (event, value) => {
  if (mainWindow) {
    mainWindow.setAlwaysOnTop(!!value);
    const state = loadWindowState();
    state.alwaysOnTop = !!value;
    saveWindowState(state);
  }
});

ipcMain.on('minimize-to-tray', () => {
  if (mainWindow) mainWindow.hide();
});

ipcMain.on('quit-app', () => {
  isQuitting = true;
  app.quit();
});

ipcMain.on('set-collapsed-size', (event, collapsed) => {
  if (!mainWindow) return;
  if (collapsed) {
    mainWindow.setSize(56, 56, true);
    mainWindow.setResizable(false);
  } else {
    mainWindow.setResizable(true);
    const state = loadWindowState();
    mainWindow.setSize(state.width || 360, state.height || 520, true);
  }
});

ipcMain.on('show-notification', (event, { title, body }) => {
  if (Notification.isSupported()) {
    const notif = new Notification({
      title: title || 'Task Reminder',
      body: body || '',
      silent: false
    });
    notif.show();
    notif.on('click', () => {
      if (mainWindow) {
        mainWindow.show();
        mainWindow.focus();
      }
    });
  }
});

ipcMain.on('open-external', (event, url) => {
  shell.openExternal(url);
});

// Clipboard
ipcMain.handle('read-clipboard', () => {
  try {
    return clipboard.readText() || '';
  } catch (e) {
    return '';
  }
});

ipcMain.on('write-clipboard', (event, text) => {
  try {
    clipboard.writeText(String(text || ''));
  } catch (e) {}
});

// Poll clipboard for changes (simple, reliable)
let lastClipboardText = '';
setInterval(() => {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  try {
    const text = clipboard.readText() || '';
    if (text && text !== lastClipboardText && text.length < 50000) {
      lastClipboardText = text;
      mainWindow.webContents.send('clipboard-change', text);
    }
  } catch (e) {}
}, 1200);

// ========== App lifecycle ==========
app.whenReady().then(() => {
  const buildDir = path.join(__dirname, '..', 'build');
  if (!fs.existsSync(buildDir)) fs.mkdirSync(buildDir, { recursive: true });

  createWindow();
  createTray();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    } else if (mainWindow) {
      mainWindow.show();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    // Don't quit — stay in tray
  }
});

app.on('before-quit', () => {
  isQuitting = true;
});

// Single instance
const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.show();
      mainWindow.focus();
    }
  });
}
