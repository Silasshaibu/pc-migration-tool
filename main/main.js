const { app, BrowserWindow, Menu, ipcMain, dialog } = require('electron');
const path = require('path');
const isDev = require('electron-is-dev');
const electronStore = require('electron-store');
const log = require('electron-log');

log.transports.file.level = 'info';

const store = new electronStore();

let mainWindow;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 800,
    minHeight: 600,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true,
      enableRemoteModule: false,
      sandbox: true,
    },
    icon: path.join(__dirname, '../assets/icon.png'),
  });

  const startUrl = isDev
    ? 'http://localhost:3000'
    : `file://${path.join(__dirname, '../client/build/index.html')}`;

  mainWindow.loadURL(startUrl);

  if (isDev) {
    mainWindow.webContents.openDevTools();
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.on('ready', createWindow);

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', () => {
  if (mainWindow === null) {
    createWindow();
  }
});

// ============================================
// IPC HANDLERS
// ============================================

const DiscoveryManager = require('./managers/DiscoveryManager');
const NetworkManager = require('./managers/NetworkManager');
const CompressionManager = require('./managers/CompressionManager');
const InstallationManager = require('./managers/InstallationManager');
const RegistryManager = require('./managers/RegistryManager');

ipcMain.handle('start-discovery', async (event) => {
  try {
    log.info('Starting app discovery...');
    const apps = await DiscoveryManager.scanInstalledApps();
    log.info(`Found ${apps.length} installed applications`);
    return { success: true, apps, error: null };
  } catch (error) {
    log.error('Discovery failed:', error);
    return { success: false, apps: [], error: error.message };
  }
});

ipcMain.handle('network-source-mode', async (event, options) => {
  try {
    log.info('Starting source mode for IP:', options.destIP);
    const result = await NetworkManager.startSourceMode(
      options.destIP,
      options.filePath,
      mainWindow
    );
    return { success: true, error: null };
  } catch (error) {
    log.error('Source mode failed:', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('network-dest-mode', async (event) => {
  try {
    log.info('Starting destination mode');
    const result = await NetworkManager.startDestinationMode(mainWindow);
    return { success: true, error: null };
  } catch (error) {
    log.error('Destination mode failed:', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('compress-apps', async (event, options) => {
  try {
    log.info('Compressing apps:', options.appPaths);
    const result = await CompressionManager.compressApps(
      options.appPaths,
      options.outputPath,
      mainWindow
    );
    return { success: true, result, error: null };
  } catch (error) {
    log.error('Compression failed:', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('decompress-apps', async (event, options) => {
  try {
    log.info('Decompressing apps');
    const result = await CompressionManager.decompressApps(
      options.zipPath,
      options.outputPath
    );
    return { success: true, result, error: null };
  } catch (error) {
    log.error('Decompression failed:', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('registry-export', async (event, options) => {
  try {
    log.info('Exporting registry');
    const result = await RegistryManager.exportRegistry(
      options.appNames,
      options.outputPath
    );
    return { success: true, result, error: null };
  } catch (error) {
    log.error('Registry export failed:', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('registry-import', async (event, options) => {
  try {
    log.info('Importing registry');
    const result = await RegistryManager.importRegistry(options.regFilePath);
    return { success: true, result, error: null };
  } catch (error) {
    log.error('Registry import failed:', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('install-apps', async (event, options) => {
  try {
    log.info('Installing apps');
    const result = await InstallationManager.installApps(
      options.appPaths,
      options.registryFile,
      mainWindow
    );
    return { success: true, result, error: null };
  } catch (error) {
    log.error('Installation failed:', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('store-set', (event, key, value) => {
  store.set(key, value);
  return { success: true };
});

ipcMain.handle('store-get', (event, key) => {
  return store.get(key);
});

ipcMain.handle('dialog-open-directory', async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    properties: ['openDirectory'],
  });
  return result;
});

ipcMain.handle('log-message', (event, message) => {
  log.info('[Renderer]', message);
});

log.info('PC Migration Tool started');
