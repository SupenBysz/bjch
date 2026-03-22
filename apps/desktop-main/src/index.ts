import { app, BrowserWindow, ipcMain } from 'electron';
import path from 'node:path';
import type { HostRuntimeSnapshot } from '@kt3/host-core';
import { createHostRuntimeSkeleton, type HostRuntimeContext } from '@kt3/host-core';
import { createPluginControlClient, createPrivateServiceClient, createRegistryClient } from '@kt3/communication';
import { createProxySelectorSkeleton, type ProxyAssignmentPolicy } from '@kt3/proxy';
import { createTranslationOrchestratorSkeleton, type TranslationProvider } from '@kt3/translation';
import { createTelegramPilotAdapter, createTelegramPilotResolvedPlugin } from './telegram-pilot';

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

const registryClient = createRegistryClient({
  baseUrl: process.env.KT3_PLUGIN_REGISTRY_URL ?? 'http://127.0.0.1:9511'
});

const pluginControlClient = createPluginControlClient({
  baseUrl: process.env.KT3_PLUGIN_CONTROL_URL ?? 'http://127.0.0.1:9512'
});

const privateServiceClient = createPrivateServiceClient({
  baseUrl: process.env.KT3_PRIVATE_SERVICE_URL ?? 'http://127.0.0.1:9513'
});

const translationProvider: TranslationProvider = {
  id: 'google-local',
  async translate(request) {
    return {
      requestId: request.requestId,
      translatedText: `[google-local] ${request.text}`,
      detectedSourceLang: request.sourceLang ?? 'auto',
      confidence: 0.5,
      contextUsed: false,
      usage: {
        sourceCharCount: request.text.length,
        resultCharCount: request.text.length + 15,
        billableCharCount: request.text.length,
        provider: 'google-local',
        mode: request.mode,
        latencyMs: 1,
        success: true
      }
    };
  }
};

const translationOrchestrator = createTranslationOrchestratorSkeleton({
  providers: {
    'google-local': translationProvider
  },
  policy: {
    primary: 'google-local',
    fallback: 'p2p-assist'
  }
});

const proxyPolicy: ProxyAssignmentPolicy = {
  mode: 'platform_sticky',
  nodes: [
    {
      id: 'proxy-node-1',
      endpoint: 'http://127.0.0.1:7890',
      protocol: 'http',
      healthy: true
    }
  ]
};

const proxySelector = createProxySelectorSkeleton(proxyPolicy);

const runtime = createHostRuntimeSkeleton(runtimeContext, {
  modules: [
    {
      moduleId: 'translation',
      displayName: 'Translation Module',
      version: '0.1.0',
      capabilities: ['translate', 'metering', 'reply-suggest']
    },
    {
      moduleId: 'proxy',
      displayName: 'Proxy Module',
      version: '0.1.0',
      capabilities: ['proxy.pool', 'proxy.routing']
    }
  ],
  plugins: [
    {
      plugin: createTelegramPilotResolvedPlugin(),
      targetViewId: 'telegram-pilot-view',
      executionContext: {
        pluginId: 'telegram',
        platform: 'telegram',
        runtimeMode: runtimeContext.options.runtimeMode,
        deviceId: runtimeContext.identity.deviceId,
        viewId: 'telegram-pilot-view',
        sessionId: 'telegram-pilot-session'
      },
      hostApi: {
        async emitLifecycle(event) {
          console.info('[kt3-desktop] lifecycle', event.stage, event.context.pluginId);
        },
        async emitConversationEvent(event) {
          console.info('[kt3-desktop] conversation-event', event.eventType, event.conversationId);
        },
        async requestTranslation(request) {
          return translationOrchestrator.translate(request);
        },
        async requestSendGate() {
          return {
            allowed: true,
            mode: 'assist'
          };
        },
        async log(level, message, extra) {
          console[level](`[kt3-desktop][plugin] ${message}`, extra ?? {});
        }
      },
      adapter: createTelegramPilotAdapter()
    }
  ],
  translation: {
    primaryProvider: 'google-local',
    fallbackProvider: 'p2p-assist'
  },
  proxy: {
    mode: proxyPolicy.mode,
    selectedNodeId: proxyPolicy.nodes[0]?.id ?? null,
    candidateNodeIds: proxyPolicy.nodes.map((node) => node.id)
  },
  services: [
    registryClient.info(),
    pluginControlClient.info(),
    privateServiceClient.info()
  ]
});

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

ipcMain.handle('kt3-desktop:get-runtime-summary', async (): Promise<HostRuntimeSnapshot> => {
  const selectedNode = await proxySelector.select({
    platform: 'telegram',
    sessionId: 'telegram-pilot-session'
  });
  const snapshot = await runtime.snapshot();
  return {
    ...snapshot,
    proxy: snapshot.proxy
      ? {
          ...snapshot.proxy,
          selectedNodeId: selectedNode?.id ?? snapshot.proxy.selectedNodeId ?? null
        }
      : undefined
  };
});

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
