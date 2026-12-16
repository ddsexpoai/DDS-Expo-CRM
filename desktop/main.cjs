const { app, BrowserWindow, shell, session } = require('electron');

const configuredUrl = process.env.DDS_CRM_URL || require('./config.json').url;
if (!configuredUrl) {
  console.error(
    'DDS_CRM_URL is required. Set it to the deployed HTTPS CRM URL before launching the desktop app.',
  );
  app.quit();
}

let mainWindow;
let trustedOrigin;

function isTrustedUrl(value) {
  try {
    const parsed = new URL(value);
    return parsed.origin === trustedOrigin && parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

async function createWindow() {
  const target = new URL(configuredUrl);
  if (target.protocol !== 'https:') {
    throw new Error('DDS_CRM_URL must use HTTPS.');
  }
  trustedOrigin = target.origin;

  const persistentSession = session.fromPartition('persist:dds-crm');

  mainWindow = new BrowserWindow({
    width: 1440,
    height: 920,
    minWidth: 960,
    minHeight: 640,
    show: false,
    autoHideMenuBar: true,
    backgroundColor: '#f8fafc',
    webPreferences: {
      partition: 'persist:dds-crm',
      preload: require('node:path').join(__dirname, 'preload.cjs'),
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true,
      webSecurity: true,
      allowRunningInsecureContent: false,
    },
  });

  mainWindow.once('ready-to-show', () => mainWindow.show());

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (isTrustedUrl(url)) {
      void mainWindow.loadURL(url);
    } else if (/^https?:|^mailto:/.test(url)) {
      void shell.openExternal(url);
    }
    return { action: 'deny' };
  });

  mainWindow.webContents.on('will-navigate', (event, url) => {
    if (!isTrustedUrl(url)) event.preventDefault();
  });

  mainWindow.webContents.on('will-redirect', (event, url) => {
    if (!isTrustedUrl(url)) event.preventDefault();
  });

  await mainWindow.loadURL(target.toString());

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.whenReady().then(async () => {
  try {
    await createWindow();
  } catch (error) {
    console.error('Unable to start DDS Expo CRM desktop shell:', error);
    app.quit();
  }
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0 && configuredUrl) {
    void createWindow();
  }
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
