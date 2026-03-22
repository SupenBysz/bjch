import { app, BrowserWindow, ipcMain } from 'electron';
import path from 'node:path';
import type { HostRuntimeSnapshot } from '@kt3/host-core';
import { createHostRuntimeSkeleton, type HostRuntimeContext } from '@kt3/host-core';
import { createPluginControlClient, createPrivateServiceClient, createRegistryClient } from '@kt3/communication';
import { createConversationPipelineSkeleton } from '@kt3/conversation-pipeline';
import type { ConversationEventV1, PluginHostApiV1, SendGateDecisionV1, TranslationRequestV1 } from '@kt3/contracts';
import { createProxySelectorSkeleton, type ProxyAssignmentPolicy } from '@kt3/proxy';
import { createTranslationOrchestratorSkeleton, type TranslationProvider } from '@kt3/translation';
import { createTelegramPilotAdapter, createTelegramPilotResolvedPlugin } from './telegram-pilot';
import { createWhatsAppPilotAdapter, createWhatsAppPilotResolvedPlugin } from './whatsapp-pilot';

interface PilotHostBinding {
  platform: 'telegram' | 'whatsapp';
  accountId: string;
}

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
const conversationPipeline = createConversationPipelineSkeleton();

let translationSnapshot: {
  primaryProvider: 'google-local' | 'p2p-assist' | 'ai-context';
  fallbackProvider?: 'google-local' | 'p2p-assist' | 'ai-context';
  lastRequestId?: string;
  lastTranslatedText?: string;
  lastMode?: 'translate' | 'translate_with_context' | 'reply_suggest';
} = {
  primaryProvider: 'google-local',
  fallbackProvider: 'p2p-assist'
};

let privateSyncSnapshot: {
  status: 'idle' | 'success' | 'failed';
  lastBatchSize: number;
  acceptedCount?: number;
  rejectedCount?: number;
  lastError?: string;
} = {
  status: 'idle',
  lastBatchSize: 0
};

async function mirrorConversationEvent(event: ConversationEventV1) {
  try {
    const result = await privateServiceClient.mirrorConversationEvents(
      {
        deviceId: runtimeContext.identity.deviceId,
        events: [event]
      },
      `mirror-${event.eventId}`
    );

    privateSyncSnapshot = {
      status: 'success',
      lastBatchSize: 1,
      acceptedCount: result.acceptedCount,
      rejectedCount: result.rejectedCount
    };
  } catch (error) {
    privateSyncSnapshot = {
      status: 'failed',
      lastBatchSize: 1,
      lastError: error instanceof Error ? error.message : 'private_event_mirror_failed'
    };
  }
}

async function processConversationEvent(event: ConversationEventV1) {
  await conversationPipeline.append(event);
  await mirrorConversationEvent(event);
}

async function requestTranslationWithPipeline(request: TranslationRequestV1, binding: PilotHostBinding) {
  await processConversationEvent({
    eventId: `${request.requestId}:requested`,
    conversationId: request.conversationId,
    platform: binding.platform,
    accountId: binding.accountId,
    eventType: 'translation.requested',
    seq: Date.now(),
    occurredAt: new Date().toISOString(),
    payload: {
      provider: request.provider,
      mode: request.mode,
      targetLang: request.targetLang,
      text: request.text
    }
  });

  const result = await translationOrchestrator.translate(request);
  translationSnapshot = {
    ...translationSnapshot,
    lastRequestId: result.requestId,
    lastTranslatedText: result.translatedText,
    lastMode: result.usage.mode
  };

  await processConversationEvent({
    eventId: `${request.requestId}:completed`,
    conversationId: request.conversationId,
    platform: binding.platform,
    accountId: binding.accountId,
    eventType: 'translation.completed',
    seq: Date.now() + 1,
    occurredAt: new Date().toISOString(),
    payload: {
      translatedText: result.translatedText,
      provider: result.usage.provider,
      mode: result.usage.mode,
      billableCharCount: result.usage.billableCharCount
    }
  });

  return result;
}

function createPilotHostApi(binding: PilotHostBinding): PluginHostApiV1 {
  return {
    async emitLifecycle(event) {
      console.info('[kt3-desktop] lifecycle', event.stage, event.context.pluginId);
    },
    async emitConversationEvent(event: ConversationEventV1) {
      await processConversationEvent(event);
      console.info('[kt3-desktop] conversation-event', event.eventType, event.conversationId);
    },
    async requestTranslation(request: TranslationRequestV1) {
      return requestTranslationWithPipeline(request, binding);
    },
    async requestSendGate(event: ConversationEventV1): Promise<SendGateDecisionV1> {
      return conversationPipeline.decideOutgoing(event);
    },
    async log(level: 'debug' | 'info' | 'warn' | 'error', message: string, extra?: Record<string, unknown>) {
      console[level](`[kt3-desktop][plugin] ${message}`, extra ?? {});
    }
  };
}

const runtime = createHostRuntimeSkeleton(runtimeContext, {
  modules: [
    {
      moduleId: 'translation',
      displayName: 'Translation Module',
      version: '0.1.0',
      capabilities: ['translate', 'metering', 'reply-suggest']
    },
    {
      moduleId: 'lead-gen',
      displayName: 'Lead Generation Module',
      version: '0.1.0',
      capabilities: ['lead.capture', 'lead.qualify', 'lead.route']
    },
    {
      moduleId: 'automation',
      displayName: 'Automation Module',
      version: '0.1.0',
      capabilities: ['automation.intent', 'automation.queue', 'automation.approval']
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
      hostApi: createPilotHostApi({
        platform: 'telegram',
        accountId: 'telegram-pilot-account'
      }),
      adapter: createTelegramPilotAdapter()
    },
    {
      plugin: createWhatsAppPilotResolvedPlugin(),
      targetViewId: 'whatsapp-pilot-view',
      executionContext: {
        pluginId: 'whatsapp',
        platform: 'whatsapp',
        runtimeMode: runtimeContext.options.runtimeMode,
        deviceId: runtimeContext.identity.deviceId,
        viewId: 'whatsapp-pilot-view',
        sessionId: 'whatsapp-pilot-session'
      },
      hostApi: createPilotHostApi({
        platform: 'whatsapp',
        accountId: 'whatsapp-pilot-account'
      }),
      adapter: createWhatsAppPilotAdapter()
    }
  ],
  translation: {
    primaryProvider: translationSnapshot.primaryProvider,
    fallbackProvider: translationSnapshot.fallbackProvider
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
  ],
  getPrivateSyncSnapshot: async () => privateSyncSnapshot
}, {
  conversationPipeline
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
    translation: {
      ...snapshot.translation,
      ...translationSnapshot
    },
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
