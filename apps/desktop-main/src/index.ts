import { app, BrowserWindow, dialog, ipcMain, session, type BrowserWindowConstructorOptions } from 'electron';
import { Resolver } from 'node:dns/promises';
import path from 'node:path';
import type { HostRuntimeSnapshot } from '@kt3/host-core';
import { createHostRuntimeSkeleton, type HostRuntimeContext } from '@kt3/host-core';
import { createAuthClient, createEntitlementClient, createPluginControlClient, createPrivateServiceClient, createRegistryClient } from '@kt3/communication';
import { createConversationPipelineSkeleton } from '@kt3/conversation-pipeline';
import { createDebugAgentSkeleton } from '@kt3/debug-agent';
import type {
  ConversationEventV1,
  DesktopAuthSnapshotV1,
  DesktopLoginNetworkProbeV1,
  DesktopPlatformInstanceV1,
  PluginHostApiV1,
  RuntimeBridgeLogSignalV1,
  RuntimeInjectionSignalV1,
  RuntimeSendGateRequestV1,
  SendGateDecisionV1,
  TranslationRequestV1
} from '@kt3/contracts';
import type { PrivateMirrorIntentV1, PrivateNotificationIntentV1, PrivateRiskIntentV1 } from '@kt3/private-mode';
import { createPrivateModeModuleSkeleton } from '@kt3/private-mode';
import { createProxySelectorSkeleton, type ProxyAssignmentPolicy } from '@kt3/proxy';
import { createTranslationOrchestratorSkeleton, type TranslationProvider } from '@kt3/translation';
import { createAuthRuntime } from './auth-runtime';
import { createEntitlementRuntime } from './entitlement-runtime';
import { createLinePilotAdapter, createLinePilotResolvedPlugin } from './line-pilot';
import { createLocalPersistenceRuntime } from './local-persistence-runtime';
import { createTelegramPilotAdapter, createTelegramPilotResolvedPlugin } from './telegram-pilot';
import { createTelegramRuntimeInjectionController, type TelegramRuntimeInjectionController } from './telegram-runtime-injection';
import { createWhatsAppPilotAdapter, createWhatsAppPilotResolvedPlugin } from './whatsapp-pilot';
import { createWhatsAppRuntimeInjectionController, type WhatsAppRuntimeInjectionController } from './whatsapp-runtime-injection';

const APP_DISPLAY_NAME = '控天AI智能拓客';
const APP_VERSION = '3.6.0';
interface DesktopWindowState {
  platform: NodeJS.Platform;
  isMaximized: boolean;
  isFullScreen: boolean;
  isFocused: boolean;
}

app.setName(APP_DISPLAY_NAME);

function configureGeolocationPermissions() {
  session.defaultSession.setPermissionRequestHandler((_webContents, permission, callback) => {
    if (permission === 'geolocation') {
      callback(true);
      return;
    }
    callback(false);
  });
}

interface PilotHostBinding {
  platform: 'telegram' | 'whatsapp' | 'line';
  accountId: string;
}

type RuntimePlatform = 'telegram' | 'whatsapp';
type RuntimeInjectionController = TelegramRuntimeInjectionController | WhatsAppRuntimeInjectionController;

interface RuntimeWindowBinding extends PilotHostBinding {
  platform: RuntimePlatform;
  instanceId: string;
  viewId: string;
  partitionKey: string;
  userAgent?: string | null;
}

interface RuntimeWindowHandle {
  binding: RuntimeWindowBinding;
  window: BrowserWindow;
  controller: RuntimeInjectionController;
}

const runtimeContext: HostRuntimeContext = {
  identity: {
    appName: APP_DISPLAY_NAME,
    appVersion: APP_VERSION,
    deviceId: 'bootstrap-device'
  },
  options: {
    mode: process.env.NODE_ENV === 'production' ? 'production' : 'development',
    runtimeMode: (process.env.KT3_RUNTIME_MODE as 'official' | 'private' | undefined) ?? 'official'
  }
};

const authBaseUrl = process.env.KT3_AUTH_BASE_URL ?? 'https://bus3.ktapi.org';
const entitlementBaseUrl = process.env.KT3_ENTITLEMENT_SERVICE_URL ?? 'https://bus3.ktapi.org';
const networkProbeDnsServer = '1.1.1.1';
const networkProbeLookupHost = 'one.one.one.one';
const businessProbeTargetUrl = `${authBaseUrl.replace(/\/$/, '')}/api/auth/v1/healthz`;

const registryClient = createRegistryClient({
  baseUrl: process.env.KT3_PLUGIN_REGISTRY_URL ?? 'http://127.0.0.1:9511'
});

const authClient = createAuthClient({
  authBaseUrl,
  clientMode: runtimeContext.options.runtimeMode,
  clientTag: 'kt3-desktop',
  clientBranch: 'kt3-desktop'
});

const entitlementClient = createEntitlementClient({
  baseUrl: entitlementBaseUrl
});

const pluginControlClient = createPluginControlClient({
  baseUrl: process.env.KT3_PLUGIN_CONTROL_URL ?? 'http://127.0.0.1:9512'
});

const privateServiceClient = createPrivateServiceClient({
  baseUrl: process.env.KT3_PRIVATE_SERVICE_URL ?? 'http://127.0.0.1:9513'
});

const authRuntime = createAuthRuntime({
  authBaseUrl,
  clientMode: runtimeContext.options.runtimeMode,
  clientTag: 'kt3-desktop',
  clientBranch: 'kt3-desktop'
});
const entitlementRuntime = createEntitlementRuntime({
  client: entitlementClient,
  authRuntime
});
const localPersistenceRuntime = createLocalPersistenceRuntime({
  defaultSecondaryNavMode: 'fixed'
});
runtimeContext.identity.deviceId = authRuntime.snapshot().deviceId;

async function measureEndpointLatency(
  probeId: 'network' | 'business' | 'kt3-auth',
  label: string,
  targetUrl: string,
  transformLatencyMs: (rttMs: number) => number = (rttMs) => rttMs
): Promise<DesktopLoginNetworkProbeV1> {
  const startedAt = Date.now();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4_000);

  try {
    await fetch(targetUrl, {
      method: 'GET',
      signal: controller.signal,
      redirect: 'follow',
      headers: {
        'Cache-Control': 'no-cache'
      }
    });

    return {
      probeId,
      label,
      latencyMs: Math.max(1, transformLatencyMs(Date.now() - startedAt)),
      status: 'ok'
    };
  } catch (error) {
    return {
      probeId,
      label,
      latencyMs: Date.now() - startedAt,
      status: error instanceof Error && error.name === 'AbortError' ? 'timeout' : 'failed',
      error: error instanceof Error ? error.message : 'network_probe_failed'
    };
  } finally {
    clearTimeout(timer);
  }
}

async function measureDnsLatency(
  probeId: 'network',
  label: string,
  dnsServer: string,
  lookupHost: string
): Promise<DesktopLoginNetworkProbeV1> {
  const startedAt = Date.now();
  const resolver = new Resolver();
  resolver.setServers([dnsServer]);

  let timer: NodeJS.Timeout | undefined;
  const timeoutPromise = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      reject(new Error('dns_probe_timeout'));
    }, 4_000);
  });

  try {
    await Promise.race([resolver.resolve4(lookupHost), timeoutPromise]);
    return {
      probeId,
      label,
      latencyMs: Date.now() - startedAt,
      status: 'ok'
    };
  } catch (error) {
    return {
      probeId,
      label,
      latencyMs: Date.now() - startedAt,
      status: error instanceof Error && error.message === 'dns_probe_timeout' ? 'timeout' : 'failed',
      error: error instanceof Error ? error.message : 'dns_probe_failed'
    };
  } finally {
    if (timer) {
      clearTimeout(timer);
    }
  }
}

async function measureLoginDiagnostics() {
  const probes = await Promise.all([
    measureDnsLatency('network', '网络延时', networkProbeDnsServer, networkProbeLookupHost),
    measureEndpointLatency('business', '业务延时', businessProbeTargetUrl, (rttMs) => Math.round(rttMs / 2))
  ]);

  return {
    appName: APP_DISPLAY_NAME,
    appVersion: APP_VERSION,
    probes,
    measuredAt: new Date().toISOString()
  };
}

const PRIVATE_SESSION_CONTEXT_SYNC_TTL_MS = 30_000;

const googleLocalTranslationProvider: TranslationProvider = {
  id: 'google-local',
  capabilities: {
    modes: ['translate'],
    supportsContext: false,
    supportsReplySuggestions: false
  },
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

const peerAssistTranslationProvider: TranslationProvider = {
  id: 'p2p-assist',
  capabilities: {
    modes: ['translate'],
    supportsContext: false,
    supportsReplySuggestions: false
  },
  async translate(request) {
    return {
      requestId: request.requestId,
      translatedText: `[p2p-assist] ${request.text}`,
      detectedSourceLang: request.sourceLang ?? 'auto',
      confidence: 0.4,
      contextUsed: false,
      usage: {
        sourceCharCount: request.text.length,
        resultCharCount: request.text.length + 13,
        billableCharCount: request.text.length,
        provider: 'p2p-assist',
        mode: request.mode,
        latencyMs: 5,
        success: true
      }
    };
  }
};

const aiContextTranslationProvider: TranslationProvider = {
  id: 'ai-context',
  capabilities: {
    modes: ['translate_with_context', 'reply_suggest'],
    supportsContext: true,
    supportsReplySuggestions: true
  },
  async translate(request) {
    return {
      requestId: request.requestId,
      translatedText: `[ai-context] ${request.text}`,
      replySuggestions:
        request.mode === 'reply_suggest'
          ? ['收到，我先确认下细节。', '可以，我稍后给你回复。']
          : ['建议回复：收到，我先处理。'],
      detectedSourceLang: request.sourceLang ?? 'auto',
      confidence: 0.82,
      contextUsed: (request.contextMessages?.length ?? 0) > 0 || request.mode !== 'translate',
      usage: {
        sourceCharCount: request.text.length,
        resultCharCount: request.text.length + 12,
        billableCharCount: request.text.length + (request.contextMessages?.join('').length ?? 0),
        provider: 'ai-context',
        mode: request.mode,
        latencyMs: 9,
        success: true
      }
    };
  }
};

const translationOrchestrator = createTranslationOrchestratorSkeleton({
  providers: {
    'google-local': googleLocalTranslationProvider,
    'p2p-assist': peerAssistTranslationProvider,
    'ai-context': aiContextTranslationProvider
  },
  policy: {
    defaultProvider: 'google-local',
    fallbackChain: ['p2p-assist'],
    modeProviders: {
      translate_with_context: 'ai-context',
      reply_suggest: 'ai-context'
    }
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

const privateModeModule = createPrivateModeModuleSkeleton({
  runtimeMode: runtimeContext.options.runtimeMode,
  sendGatePolicy: {
    mode: runtimeContext.options.runtimeMode === 'private' ? 'strict' : 'assist',
    requireTranslationBeforeSend: runtimeContext.options.runtimeMode === 'private',
    blockOnHighRisk: runtimeContext.options.runtimeMode === 'private',
    notifyOnRisk: runtimeContext.options.runtimeMode === 'private'
  },
  async onMirrorIntentQueued(intent: PrivateMirrorIntentV1) {
    try {
      const result = await privateServiceClient.mirrorConversationEvents(
        {
          deviceId: runtimeContext.identity.deviceId,
          events: [intent.conversationEvent]
        },
        `mirror-${intent.intentId}`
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
      throw error;
    }
  },
  async onRiskIntentQueued(intent: PrivateRiskIntentV1) {
    await privateServiceClient.dispatchRiskIntents(
      {
        deviceId: runtimeContext.identity.deviceId,
        intents: [
          {
            intentId: intent.intentId,
            eventId: intent.eventId,
            conversationId: intent.conversationId,
            severity: intent.severity,
            ruleId: intent.ruleId,
            createdAt: intent.createdAt
          }
        ]
      },
      `risk-${intent.intentId}`
    );
  },
  async onNotificationIntentQueued(intent: PrivateNotificationIntentV1) {
    await privateServiceClient.dispatchNotificationIntents(
      {
        deviceId: runtimeContext.identity.deviceId,
        intents: [
          {
            intentId: intent.intentId,
            eventId: intent.eventId,
            conversationId: intent.conversationId,
            kind: intent.kind,
            createdAt: intent.createdAt
          }
        ]
      },
      `notify-${intent.intentId}`
    );
  }
});

let translationSnapshot = translationOrchestrator.snapshot();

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
let lastPrivateServiceContextSyncAt = 0;
const runtimeWindowHandles = new Map<RuntimePlatform, RuntimeWindowHandle>();
const runtimeInjectionControllers = new Map<string, RuntimeInjectionController>();
let primaryWindow: BrowserWindow | null = null;
let isQuitting = false;

async function syncPrivateServiceContext(force = false) {
  const now = Date.now();
  if (!force && now - lastPrivateServiceContextSyncAt < PRIVATE_SESSION_CONTEXT_SYNC_TTL_MS) {
    return;
  }

  lastPrivateServiceContextSyncAt = now;

  try {
    const sessionContext = await privateServiceClient.getSessionContext('private-session-context');
    await privateModeModule.applyServiceContext(sessionContext);
  } catch (error) {
    await privateModeModule.recordServiceContextError(
      error instanceof Error ? error.message : 'private_session_context_failed'
    );
  }
}

async function processConversationEvent(event: ConversationEventV1) {
  await conversationPipeline.append(event);
  try {
    await privateModeModule.ingest(event);
  } catch (error) {
    privateSyncSnapshot = {
      status: 'failed',
      lastBatchSize: 1,
      lastError: error instanceof Error ? error.message : 'private_mode_ingest_failed'
    };
  }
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
  translationSnapshot = translationOrchestrator.snapshot();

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
      await syncPrivateServiceContext();
      const privateDecision = await privateModeModule.decideSendGate(event);
      if (!privateDecision.allowed || privateDecision.reasonCode) {
        return privateDecision;
      }
      return conversationPipeline.decideOutgoing(event);
    },
    async log(level: 'debug' | 'info' | 'warn' | 'error', message: string, extra?: Record<string, unknown>) {
      console[level](`[kt3-desktop][plugin] ${message}`, extra ?? {});
    }
  };
}

const telegramBinding: PilotHostBinding = {
  platform: 'telegram',
  accountId: 'telegram-pilot-account'
};

const whatsappBinding: PilotHostBinding = {
  platform: 'whatsapp',
  accountId: 'whatsapp-pilot-account'
};

const lineBinding: PilotHostBinding = {
  platform: 'line',
  accountId: 'line-pilot-account'
};

const telegramHostApi = createPilotHostApi(telegramBinding);
const whatsappHostApi = createPilotHostApi(whatsappBinding);
const lineHostApi = createPilotHostApi(lineBinding);

function getRuntimeInjections() {
  return Array.from(runtimeInjectionControllers.values()).map((controller) => controller.snapshot());
}

const debugAgent = createDebugAgentSkeleton({
  getExpectedPlatforms: () => ['telegram', 'whatsapp', 'line'],
  getRuntimeInjections
});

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
    },
    {
      moduleId: 'private-mode',
      displayName: 'Private Mode Module',
      version: '0.1.0',
      capabilities: ['private.sync.intent', 'private.send-gate', 'private.notification.intent']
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
      hostApi: telegramHostApi,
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
      hostApi: whatsappHostApi,
      adapter: createWhatsAppPilotAdapter()
    },
    {
      plugin: createLinePilotResolvedPlugin(),
      targetViewId: 'line-pilot-view',
      executionContext: {
        pluginId: 'line',
        platform: 'line',
        runtimeMode: runtimeContext.options.runtimeMode,
        deviceId: runtimeContext.identity.deviceId,
        viewId: 'line-pilot-view',
        sessionId: 'line-pilot-session'
      },
      hostApi: lineHostApi,
      adapter: createLinePilotAdapter()
    }
  ],
  getTranslationSnapshot: () => translationSnapshot,
  proxy: {
    mode: proxyPolicy.mode,
    selectedNodeId: proxyPolicy.nodes[0]?.id ?? null,
    candidateNodeIds: proxyPolicy.nodes.map((node) => node.id)
  },
  getRuntimeInjections,
  services: [
    authClient.info(),
    entitlementClient.info(),
    registryClient.info(),
    pluginControlClient.info(),
    privateServiceClient.info()
  ],
  getAuthSnapshot: async () => authRuntime.snapshot(),
  getEntitlementSnapshot: async () => entitlementRuntime.snapshot(),
  getLocalPersistenceSnapshot: async () => localPersistenceRuntime.snapshot(),
  getPrivateSyncSnapshot: async () => privateSyncSnapshot,
  getPrivateModeSnapshot: async () => privateModeModule.snapshot()
}, {
  conversationPipeline,
  debugAgent
});

function resolveRendererEntry(): string {
  return path.resolve(__dirname, '../../desktop-renderer/dist/index.html');
}

function resolvePreloadEntry(): string {
  return path.resolve(__dirname, '../../desktop-preload/dist/index.js');
}

function createFixtureUrl(html: string): string {
  return `data:text/html;charset=UTF-8,${encodeURIComponent(html)}`;
}

function isRuntimePlatform(platform: string): platform is RuntimePlatform {
  return platform === 'telegram' || platform === 'whatsapp';
}

function buildRuntimeControllerKey(target: { platform: string; viewId: string; accountId: string }) {
  return `${target.platform}:${target.viewId}:${target.accountId}`;
}

function createRuntimeWindowBinding(instance: DesktopPlatformInstanceV1): RuntimeWindowBinding {
  if (!isRuntimePlatform(instance.platform)) {
    throw new Error(`unsupported_runtime_platform:${instance.platform}`);
  }

  return {
    platform: instance.platform,
    accountId: instance.instanceId,
    instanceId: instance.instanceId,
    viewId: `${instance.platform}-runtime-${instance.instanceId}`,
    partitionKey: instance.partitionKey,
    userAgent: instance.userAgent ?? null
  };
}

function createRuntimeInjectionController(binding: RuntimeWindowBinding): RuntimeInjectionController {
  const hostApi = createPilotHostApi({
    platform: binding.platform,
    accountId: binding.accountId
  });

  if (binding.platform === 'telegram') {
    return createTelegramRuntimeInjectionController({
      accountId: binding.accountId,
      viewId: binding.viewId,
      hostApi
    });
  }

  return createWhatsAppRuntimeInjectionController({
    accountId: binding.accountId,
    viewId: binding.viewId,
    hostApi
  });
}

async function closeRuntimeWindow(platform: RuntimePlatform) {
  const existingHandle = runtimeWindowHandles.get(platform);
  if (!existingHandle) {
    return;
  }

  runtimeInjectionControllers.delete(buildRuntimeControllerKey(existingHandle.binding));
  runtimeWindowHandles.delete(platform);

  if (!existingHandle.window.isDestroyed()) {
    existingHandle.window.destroy();
  }
}

async function closeAllRuntimeWindows() {
  await Promise.all(Array.from(runtimeWindowHandles.keys()).map((platform) => closeRuntimeWindow(platform)));
}

async function ensureRuntimeWindow(binding: RuntimeWindowBinding): Promise<BrowserWindow> {
  const existingHandle = runtimeWindowHandles.get(binding.platform);
  if (
    existingHandle &&
    !existingHandle.window.isDestroyed() &&
    existingHandle.binding.instanceId === binding.instanceId &&
    existingHandle.binding.partitionKey === binding.partitionKey
  ) {
    return existingHandle.window;
  }

  if (existingHandle) {
    await closeRuntimeWindow(binding.platform);
  }

  const controller = createRuntimeInjectionController(binding);
  const runtimeWindow = new BrowserWindow({
    show: false,
    width: 480,
    height: 720,
    title: APP_DISPLAY_NAME,
    webPreferences: {
      preload: resolvePreloadEntry(),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
      backgroundThrottling: false,
      partition: binding.partitionKey,
      additionalArguments: controller.additionalArguments
    }
  });

  runtimeWindow.on('closed', () => {
    const current = runtimeWindowHandles.get(binding.platform);
    if (current?.binding.instanceId === binding.instanceId) {
      runtimeWindowHandles.delete(binding.platform);
    }
    runtimeInjectionControllers.delete(buildRuntimeControllerKey(binding));
  });

  if (binding.userAgent) {
    runtimeWindow.webContents.setUserAgent(binding.userAgent);
  }

  await runtimeWindow.loadURL(createFixtureUrl(controller.fixtureHtml));
  await runtimeWindow.webContents.executeJavaScript(controller.buildInjectionScript(), true);

  runtimeWindowHandles.set(binding.platform, {
    binding,
    window: runtimeWindow,
    controller
  });
  runtimeInjectionControllers.set(buildRuntimeControllerKey(binding), controller);

  return runtimeWindow;
}

function findRuntimeInjectionController(target: { platform: string; viewId: string; accountId: string }) {
  return runtimeInjectionControllers.get(buildRuntimeControllerKey(target));
}

async function activatePlatformRuntimeInstance(args: {
  userId: string;
  platform: string;
  instanceId?: string | null;
}) {
  const snapshot = await localPersistenceRuntime.activatePlatformInstance(args);

  if (!args.instanceId) {
    return snapshot;
  }

  const instance = localPersistenceRuntime.resolvePlatformInstance({
    userId: args.userId,
    instanceId: args.instanceId
  });
  if (!instance) {
    throw new Error(`platform_instance_not_found:${args.instanceId}`);
  }

  if (!isRuntimePlatform(instance.platform)) {
    return snapshot;
  }

  await ensureRuntimeWindow(createRuntimeWindowBinding(instance));
  return localPersistenceRuntime.snapshot();
}

function buildPrimaryWindowState(window: BrowserWindow): DesktopWindowState {
  return {
    platform: process.platform,
    isMaximized: window.isMaximized(),
    isFullScreen: window.isFullScreen(),
    isFocused: window.isFocused()
  };
}

function emitPrimaryWindowState(window: BrowserWindow) {
  if (window.isDestroyed() || window.webContents.isDestroyed()) {
    return;
  }

  window.webContents.send('kt3-window:state-changed', buildPrimaryWindowState(window));
}

function resolveMainWindowOptions(): BrowserWindowConstructorOptions {
  const baseOptions: BrowserWindowConstructorOptions = {
    width: 1360,
    height: 860,
    minWidth: 1100,
    minHeight: 720,
    title: APP_DISPLAY_NAME,
    autoHideMenuBar: true,
    backgroundColor: '#ffffff',
    webPreferences: {
      preload: resolvePreloadEntry(),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false
    }
  };

  if (process.platform === 'darwin') {
    return {
      ...baseOptions,
      frame: false
    };
  }

  if (process.platform === 'win32') {
    return {
      ...baseOptions,
      frame: false
    };
  }

  return baseOptions;
}

async function createMainWindow(): Promise<BrowserWindow> {
  const mainWindow = new BrowserWindow(resolveMainWindowOptions());

  mainWindow.webContents.on('did-finish-load', () => {
    emitPrimaryWindowState(mainWindow);
  });

  if (process.env.KT3_RENDERER_DEV_URL) {
    await mainWindow.loadURL(process.env.KT3_RENDERER_DEV_URL);
  } else {
    await mainWindow.loadFile(resolveRendererEntry());
  }

  primaryWindow = mainWindow;

  mainWindow.on('closed', () => {
    if (primaryWindow === mainWindow) {
      primaryWindow = null;
    }
  });

  mainWindow.on('maximize', () => {
    emitPrimaryWindowState(mainWindow);
  });
  mainWindow.on('unmaximize', () => {
    emitPrimaryWindowState(mainWindow);
  });
  mainWindow.on('enter-full-screen', () => {
    emitPrimaryWindowState(mainWindow);
  });
  mainWindow.on('leave-full-screen', () => {
    emitPrimaryWindowState(mainWindow);
  });
  mainWindow.on('focus', () => {
    emitPrimaryWindowState(mainWindow);
  });
  mainWindow.on('blur', () => {
    emitPrimaryWindowState(mainWindow);
  });

  mainWindow.on('close', (event) => {
    if (isQuitting) {
      return;
    }

    event.preventDefault();
    void handlePrimaryWindowClose(mainWindow);
  });

  return mainWindow;
}

async function exitApplication() {
  isQuitting = true;

  try {
    await closeAllRuntimeWindows();
  } catch {
    // best effort
  }

  try {
    await runtime.stop();
  } catch {
    // best effort
  }

  app.exit(0);
}

async function handlePrimaryWindowClose(mainWindow: BrowserWindow) {
  const authSnapshot = authRuntime.snapshot();

  if (authSnapshot.status !== 'authenticated') {
    await exitApplication();
    return;
  }

  const { response } = await dialog.showMessageBox(mainWindow, {
    type: 'question',
    buttons: ['取消', '退出'],
    defaultId: 1,
    cancelId: 0,
    noLink: true,
    title: APP_DISPLAY_NAME,
    message: '确认退出控天AI智能拓客？',
    detail: '当前已登录，退出后会关闭聊天作业端。'
  });

  if (response === 1) {
    await exitApplication();
  }
}

ipcMain.handle('kt3-desktop:runtime-emit', async (_event, signal: RuntimeInjectionSignalV1) => {
  const controller = findRuntimeInjectionController(signal);
  if (!controller) {
    throw new Error(`runtime injection controller not found: ${signal.platform}:${signal.viewId}:${signal.accountId}`);
  }

  await controller.handleSignal(signal);
});

ipcMain.handle('kt3-desktop:runtime-request-send-gate', async (_event, request: RuntimeSendGateRequestV1) => {
  const controller = findRuntimeInjectionController(request);
  if (!controller) {
    throw new Error(`runtime injection controller not found: ${request.platform}:${request.viewId}:${request.accountId}`);
  }

  return controller.handleSendGateRequest(request);
});

ipcMain.handle('kt3-desktop:runtime-log', async (_event, signal: RuntimeBridgeLogSignalV1) => {
  const controller = findRuntimeInjectionController(signal);
  if (!controller) {
    throw new Error(`runtime injection controller not found: ${signal.platform}:${signal.viewId}:${signal.accountId}`);
  }

  await controller.handleLog(signal);
});

ipcMain.handle('kt3-desktop:get-runtime-summary', async (): Promise<HostRuntimeSnapshot> => {
  await syncPrivateServiceContext();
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

ipcMain.handle('kt3-desktop:get-auth-snapshot', async (): Promise<DesktopAuthSnapshotV1> => {
  return authRuntime.snapshot();
});

ipcMain.handle('kt3-desktop:set-secondary-nav-mode', async (_event, mode: 'fixed' | 'floating') => {
  return localPersistenceRuntime.setWorkspacePreference({
    userId: authRuntime.snapshot().userId,
    secondaryNavMode: mode
  });
});

ipcMain.handle(
  'kt3-desktop:create-platform-instance',
  async (
    _event,
    args: {
      platform: string;
      displayName?: string;
      remarkColor?: string | null;
      accountLanguage?: string | null;
      customerLanguage?: string | null;
      sourceUrl?: string | null;
      proxyMode?: string | null;
      userAgent?: string | null;
      timezone?: string | null;
      geoLocation?: string | null;
      status?: 'placeholder' | 'initialized' | 'authenticated' | 'expired' | 'archived';
    }
  ) => {
    const authSnapshot = authRuntime.snapshot();
    if (authSnapshot.status !== 'authenticated' || !authSnapshot.userId) {
      throw new Error('auth_required');
    }

    await localPersistenceRuntime.createPlatformInstance({
      userId: authSnapshot.userId,
      platform: args.platform,
      displayName: args.displayName,
      remarkColor: args.remarkColor,
      accountLanguage: args.accountLanguage,
      customerLanguage: args.customerLanguage,
      sourceUrl: args.sourceUrl,
      proxyMode: args.proxyMode,
      userAgent: args.userAgent,
      timezone: args.timezone,
      geoLocation: args.geoLocation,
      status: args.status
    });

    return localPersistenceRuntime.snapshot();
  }
);

ipcMain.handle(
  'kt3-desktop:update-platform-instance',
  async (
    _event,
    args: {
      instanceId: string;
      displayName: string;
      remarkColor?: string | null;
      accountLanguage?: string | null;
      customerLanguage?: string | null;
      sourceUrl?: string | null;
      proxyMode?: string | null;
      userAgent?: string | null;
      timezone?: string | null;
      geoLocation?: string | null;
    }
  ) => {
    const authSnapshot = authRuntime.snapshot();
    if (authSnapshot.status !== 'authenticated' || !authSnapshot.userId) {
      throw new Error('auth_required');
    }

    const snapshot = await localPersistenceRuntime.updatePlatformInstance({
      userId: authSnapshot.userId,
      instanceId: args.instanceId,
      displayName: args.displayName,
      remarkColor: args.remarkColor,
      accountLanguage: args.accountLanguage,
      customerLanguage: args.customerLanguage,
      sourceUrl: args.sourceUrl,
      proxyMode: args.proxyMode,
      userAgent: args.userAgent,
      timezone: args.timezone,
      geoLocation: args.geoLocation
    });

    const activeHandle = Array.from(runtimeWindowHandles.values()).find(
      (handle) => handle.binding.instanceId === args.instanceId
    );
    if (activeHandle) {
      const instance = localPersistenceRuntime.resolvePlatformInstance({
        userId: authSnapshot.userId,
        instanceId: args.instanceId
      });
      if (instance && isRuntimePlatform(instance.platform)) {
        await ensureRuntimeWindow(createRuntimeWindowBinding(instance));
      }
    }

    return snapshot;
  }
);

ipcMain.handle('kt3-desktop:archive-platform-instance', async (_event, args: { instanceId: string }) => {
  const authSnapshot = authRuntime.snapshot();
  if (authSnapshot.status !== 'authenticated' || !authSnapshot.userId) {
    throw new Error('auth_required');
  }

  const activeHandle = Array.from(runtimeWindowHandles.values()).find(
    (handle) => handle.binding.instanceId === args.instanceId
  );
  if (activeHandle) {
    await closeRuntimeWindow(activeHandle.binding.platform);
  }

  return localPersistenceRuntime.archivePlatformInstance({
    userId: authSnapshot.userId,
    instanceId: args.instanceId
  });
});

ipcMain.handle(
  'kt3-desktop:activate-platform-instance',
  async (_event, args: { platform: string; instanceId?: string | null }) => {
    const authSnapshot = authRuntime.snapshot();
    if (authSnapshot.status !== 'authenticated' || !authSnapshot.userId) {
      throw new Error('auth_required');
    }

    return activatePlatformRuntimeInstance({
      userId: authSnapshot.userId,
      platform: args.platform,
      instanceId: args.instanceId ?? null
    });
  }
);

ipcMain.handle('kt3-desktop:get-login-diagnostics', async () => {
  return measureLoginDiagnostics();
});

ipcMain.handle(
  'kt3-desktop:auth-login',
  async (
    _event,
    args: {
      username: string;
      password: string;
    }
  ): Promise<DesktopAuthSnapshotV1> => {
    const snapshot = await authRuntime.login(args);
    if (snapshot.status === 'authenticated') {
      await localPersistenceRuntime.restore({
        userId: snapshot.userId
      });
      await entitlementRuntime.sync('desktop-entitlement-login');
    } else {
      entitlementRuntime.clear();
    }
    return snapshot;
  }
);

ipcMain.handle('kt3-desktop:auth-logout', async (): Promise<DesktopAuthSnapshotV1> => {
  const snapshot = await authRuntime.logout();
  await closeAllRuntimeWindows();
  await localPersistenceRuntime.clear();
  entitlementRuntime.clear();
  return snapshot;
});

ipcMain.handle('kt3-window:get-state', async (): Promise<DesktopWindowState> => {
  if (!primaryWindow || primaryWindow.isDestroyed()) {
    return {
      platform: process.platform,
      isMaximized: false,
      isFullScreen: false,
      isFocused: false
    };
  }

  return buildPrimaryWindowState(primaryWindow);
});

ipcMain.handle('kt3-window:minimize', async () => {
  primaryWindow?.minimize();
});

ipcMain.handle('kt3-window:maximize', async () => {
  if (primaryWindow && !primaryWindow.isMaximized()) {
    primaryWindow.maximize();
  }
});

ipcMain.handle('kt3-window:unmaximize', async () => {
  if (primaryWindow && primaryWindow.isMaximized()) {
    primaryWindow.unmaximize();
  }
});

ipcMain.handle('kt3-window:toggle-maximize', async (): Promise<DesktopWindowState> => {
  if (primaryWindow && !primaryWindow.isDestroyed()) {
    if (primaryWindow.isMaximized()) {
      primaryWindow.unmaximize();
    } else {
      primaryWindow.maximize();
    }

    return buildPrimaryWindowState(primaryWindow);
  }

  return {
    platform: process.platform,
    isMaximized: false,
    isFullScreen: false,
    isFocused: false
  };
});

ipcMain.handle('kt3-window:close', async () => {
  if (!primaryWindow || primaryWindow.isDestroyed()) {
    await exitApplication();
    return;
  }

  await handlePrimaryWindowClose(primaryWindow);
});

app.whenReady().then(async () => {
  configureGeolocationPermissions();
  const restoredAuth = await authRuntime.restore();
  runtimeContext.identity.deviceId = restoredAuth.deviceId;
  await localPersistenceRuntime.restore({
    userId: restoredAuth.userId
  });
  if (restoredAuth.status === 'authenticated') {
    await entitlementRuntime.sync('desktop-entitlement-restore');
  } else {
    entitlementRuntime.clear();
  }
  await syncPrivateServiceContext(true);
  await runtime.start();
  await createMainWindow();

  app.on('activate', async () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      await createMainWindow();
    }
  });
});

app.on('window-all-closed', async () => {
  if (isQuitting || process.platform !== 'darwin') {
    try {
      await runtime.stop();
    } catch {
      // best effort
    }
    app.quit();
  }
});
