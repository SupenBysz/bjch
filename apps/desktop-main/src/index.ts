import { app, BrowserWindow } from 'electron';
import path from 'node:path';
import { createHostRuntimeSkeleton, type HostRuntimeContext } from '@kt3/host-core';

const runtimeContext: HostRuntimeContext = {
  identity: {
    appName: 'kt3-desktop',
    appVersion: '0.1.0',
    deviceId: 'bootstrap-device'
  },
  options: {
    mode: process.env.NODE_ENV === 'production' ? 'production' : 'development',
    runtimeMode: (process.env.KT3_RUNTIME_MODE as 'official' | 'private' | undefined) ?? 'official'
  }
};

const runtime = createHostRuntimeSkeleton(runtimeContext);

function resolveRendererEntry(): string {
  return path.resolve(__dirname, '../../desktop-renderer/dist/index.html');
}

function resolvePreloadEntry(): string {
  return path.resolve(__dirname, '../../desktop-preload/dist/index.js');
}

async function createMainWindow(): Promise<BrowserWindow> {
  const mainWindow = new BrowserWindow({
    width: 1360,
    height: 860,
    minWidth: 1100,
    minHeight: 720,
    autoHideMenuBar: true,
    webPreferences: {
      preload: resolvePreloadEntry(),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false
    }
  });

  if (process.env.KT3_RENDERER_DEV_URL) {
    await mainWindow.loadURL(process.env.KT3_RENDERER_DEV_URL);
  } else {
    await mainWindow.loadFile(resolveRendererEntry());
  }

  return mainWindow;
}

app.whenReady().then(async () => {
  await runtime.start();
  await createMainWindow();

  app.on('activate', async () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      await createMainWindow();
    }
  });
});

app.on('window-all-closed', async () => {
  if (process.platform !== 'darwin') {
    await runtime.stop();
    app.quit();
  }
});
