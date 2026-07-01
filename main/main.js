// main/main.js
// Electron app entry point. Creates the window, sets up the tray (minimize-to-tray
// on close), initializes the database, purges expired hidden trash on startup,
// and registers all IPC handlers.

const { app, BrowserWindow, Tray, Menu, nativeImage } = require('electron');
const fs = require('fs');
const path = require('path');

const appDataDir = path.join(app.getPath('appData'), 'MyNotes');
const cacheDir = path.join(appDataDir, 'Cache');
const sessionDir = path.join(appDataDir, 'Session');

fs.mkdirSync(cacheDir, { recursive: true });
fs.mkdirSync(sessionDir, { recursive: true });

app.setPath('userData', appDataDir);
app.setPath('cache', cacheDir);
app.setPath('sessionData', sessionDir);
app.commandLine.appendSwitch('disable-gpu-shader-disk-cache');

const db = require('./db');
const storage = require('./storage');
const settings = require('./settings');
const { registerIpcHandlers } = require('./ipcHandlers');

let mainWindow = null;
let tray = null;
let isQuitting = false;

function createWindow() {
  const { width, height } = settings.getWindowState();

  mainWindow = new BrowserWindow({
    width,
    height,
    minWidth: 800,
    minHeight: 600,
    autoHideMenuBar: true,
    icon: path.join(__dirname, '../renderer/src/assets/icon.ico'),
    backgroundColor: '#121212', // avoids a white flash on launch, dark mode only
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  const startUrl = process.env.ELECTRON_START_URL || `file://${path.join(__dirname, '../renderer/dist/index.html')}`;
  mainWindow.loadURL(startUrl);

  // Persist window size whenever it changes (debounced lightly via 'resize')
  let resizeTimer = null;
  mainWindow.on('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      const [w, h] = mainWindow.getSize();
      settings.setWindowState({ width: w, height: h });
    }, 500);
  });

  // Minimize to tray instead of quitting when the window is closed
  mainWindow.on('close', (event) => {
    if (!isQuitting) {
      event.preventDefault();
      mainWindow.hide();
    }
  });
}

function createTray() {
  const iconPath = path.join(__dirname, '../renderer/src/assets/tray-icon.png');
  let icon;
  try {
    icon = nativeImage.createFromPath(iconPath);
  } catch {
    icon = nativeImage.createEmpty();
  }

  tray = new Tray(icon);
  tray.setToolTip('MyNotes');

  const contextMenu = Menu.buildFromTemplate([
    {
      label: 'Open MyNotes',
      click: () => {
        mainWindow.show();
        mainWindow.focus();
      },
    },
    { type: 'separator' },
    {
      label: 'Quit',
      click: () => {
        isQuitting = true;
        app.quit();
      },
    },
  ]);

  tray.setContextMenu(contextMenu);

  tray.on('click', () => {
    mainWindow.show();
    mainWindow.focus();
  });
}

app.whenReady().then(() => {
  db.init();
  registerIpcHandlers();

  // Disable default menu bar
  Menu.setApplicationMenu(null);

  // Auto-purge hidden notes that have been in trash for 30+ days
  const purgedCount = storage.purgeExpiredTrash();
  if (purgedCount > 0) {
    console.log(`Purged ${purgedCount} expired note(s) from hidden trash`);
  }

  createWindow();
  createTray();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    } else {
      mainWindow.show();
    }
  });
});

// Don't quit when all windows are closed — app lives in the tray (Windows/Linux).
// On macOS this is standard behavior anyway; kept consistent here since this is a
// Windows-first app per the spec.
app.on('window-all-closed', () => {
  // intentionally no-op: tray keeps the app alive
});

app.on('before-quit', () => {
  isQuitting = true;
});