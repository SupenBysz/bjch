import { app, BrowserView, BrowserWindow, dialog, ipcMain, session, type BrowserWindowConstructorOptions } from 'electron';
import { Resolver } from 'node:dns/promises';
import path from 'node:path';
import type {
  HostPluginExecutionIssueSnapshot,
  HostPluginExecutionPlatformSnapshot,
  HostPluginExecutionSnapshot,
  HostPluginObservedPlatformSnapshot,
  HostRuntimeSnapshot
} from '@kt3/host-core';
import { createHostRuntimeSkeleton, type HostPluginResolutionSnapshot, type HostRuntimeContext } from '@kt3/host-core';
import { createAuthClient, createEntitlementClient, createPluginControlClient, createPrivateServiceClient, createRegistryClient } from '@kt3/communication';
import { createConversationPipelineSkeleton } from '@kt3/conversation-pipeline';
import { createDebugAgentSkeleton } from '@kt3/debug-agent';
import type {
  ConversationEventV1,
  DesktopAuthSnapshotV1,
  DesktopLoginNetworkProbeV1,
  DesktopPlatformInstanceV1,
  DesktopPlatformPortDialogPayloadV1,
  DesktopPlatformPortDialogResultV1,
  DesktopPlatformPortDialogSubmitArgsV1,
  DebugSessionV1,
  PluginHostApiV1,
  RegistryResolveRequestV1,
  RegistryResolveResponseV1,
  ResolvedPluginV1,
  RuntimeBridgeLogSignalV1,
  RuntimeInjectionSignalV1,
  RuntimeSendGateRequestV1,
  SendGateDecisionV1,
  TranslationRequestV1,
  PluginExecutionContextV1,
  PluginRuntimeStateSnapshotV1,
  PluginTransportTapConfigV1,
  PluginTransportTapRuleV1,
  TelegramConversationSnapshotV1
} from '@kt3/contracts';
import type { PluginLoadPlan, PluginPreparedArtifacts } from '@kt3/plugin-host';
import type { PrivateMirrorIntentV1, PrivateNotificationIntentV1, PrivateRiskIntentV1 } from '@kt3/private-mode';
import { createPrivateModeModuleSkeleton } from '@kt3/private-mode';
import { createProxySelectorSkeleton, type ProxyAssignmentPolicy } from '@kt3/proxy';
import { createTranslationOrchestratorSkeleton, type TranslationProvider } from '@kt3/translation';
import { createAuthRuntime } from './auth-runtime';
import { createEntitlementRuntime } from './entitlement-runtime';
import { createLocalPersistenceRuntime } from './local-persistence-runtime';
import {
  getLocalPilotPluginById,
  getLocalPilotPluginByPlatform,
  getLocalPilotPluginDefinitions,
  getLocalPilotPreparedArtifacts,
  getLocalPilotPlatformAdapterDefinitions,
  type LocalPilotPlatform
} from './local-plugin-registry';
import { createPluginResolutionRuntime } from './plugin-resolution-runtime';
import { createTelegramRuntimeInjectionController, type TelegramRuntimeInjectionController } from './telegram-runtime-injection';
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

interface RuntimePagePluginSelection {
  plugin: ResolvedPluginV1;
  source: 'registry' | 'debug-override' | 'local-fallback';
  preparedArtifacts?: PluginPreparedArtifacts;
  context: PluginExecutionContextV1;
}

interface WorkspaceBrowserBinding {
  userId: string;
  platform: string;
  instanceId: string;
  partitionKey: string;
  sourceUrl: string;
  userAgent?: string | null;
}

interface WorkspaceBrowserBounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface WorkspaceBrowserViewHandle {
  binding: WorkspaceBrowserBinding;
  view: BrowserView;
  currentUrl: string;
  attached: boolean;
  lastActivatedAt: number;
}

interface LanguagePickerWindowHandle {
  window: BrowserWindow;
  resolve: (value: string | null) => void;
  settled: boolean;
}

interface PlatformPortDialogWindowHandle {
  window: BrowserWindow;
  payload: DesktopPlatformPortDialogPayloadV1;
  resolve: (value: DesktopPlatformPortDialogResultV1 | null) => void;
  settled: boolean;
}

interface AnnouncementsPanelWindowHandle {
  window: BrowserWindow;
  locale: 'zh-CN' | 'en-US';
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
const PLATFORM_SOURCE_URLS: Record<string, string> = {
  whatsapp: 'https://web.whatsapp.com',
  facebook: 'https://www.facebook.com/messages',
  messenger: 'https://www.messenger.com',
  telegram: 'https://web.telegram.org',
  'telegram-cn': 'https://web.telegram.org',
  line: 'https://line.me',
  tiktok: 'https://www.tiktok.com',
  instagram: 'https://www.instagram.com',
  'google-voice': 'https://voice.google.com',
  skype: 'https://web.skype.com'
};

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
const pluginResolutionRuntime = createPluginResolutionRuntime({
  registryClient,
  pluginControlClient,
  desktopVersion: APP_VERSION,
  pluginApiVersion: '1.0',
  releaseChannel: (process.env.KT3_RELEASE_CHANNEL as 'stable' | 'beta' | 'alpha' | 'debug' | undefined) ?? 'stable',
  runtimeMode: runtimeContext.options.runtimeMode,
  getAuthSnapshot: () => authRuntime.snapshot(),
  getWorkspaceSessionId: () => {
    const authSnapshot = authRuntime.snapshot();
    const persistenceSnapshot = localPersistenceRuntime.snapshot();
    const workspacePreference = persistenceSnapshot.workspacePreference;

    if (authSnapshot.status !== 'authenticated' || !authSnapshot.userId || !workspacePreference?.lastPlatform) {
      return undefined;
    }

    const lastInstanceSegment = workspacePreference.lastInstanceId?.trim() || 'platform-home';
    return `ws:${authSnapshot.userId}:${workspacePreference.lastPlatform}:${lastInstanceSegment}`;
  }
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
const WORKSPACE_BROWSER_KEEPALIVE_LIMIT = 3;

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
const pluginObservedPlatformStates = new Map<string, HostPluginObservedPlatformSnapshot>();
let lastPrivateServiceContextSyncAt = 0;
const runtimeWindowHandles = new Map<RuntimePlatform, RuntimeWindowHandle>();
const runtimeInjectionControllers = new Map<string, RuntimeInjectionController>();
let runtimePagePluginSelections = new Map<RuntimePlatform, RuntimePagePluginSelection>();
const workspaceBrowserViewHandles = new Map<string, WorkspaceBrowserViewHandle>();
const workspaceBrowserResetAttempts = new Set<string>();
let activeWorkspaceBrowserInstanceId: string | null = null;
let latestWorkspaceBrowserStateRequestId = 0;
let latestWorkspaceBrowserDesiredState:
  | {
      requestId: number;
      userId: string;
      visible: boolean;
      platform?: string | null;
      instanceId?: string | null;
      bounds?: WorkspaceBrowserBounds | null;
    }
  | null = null;
let workspaceBrowserRetryTimers: NodeJS.Timeout[] = [];
let primaryWindow: BrowserWindow | null = null;
let languagePickerWindowHandle: LanguagePickerWindowHandle | null = null;
let platformPortDialogWindowHandle: PlatformPortDialogWindowHandle | null = null;
let announcementsPanelWindowHandle: AnnouncementsPanelWindowHandle | null = null;
let isQuitting = false;

function clearWorkspaceBrowserRetryTimers() {
  workspaceBrowserRetryTimers.forEach((timer) => clearTimeout(timer));
  workspaceBrowserRetryTimers = [];
}

function isWorkspaceBrowserViewActuallyAttached(handle: WorkspaceBrowserViewHandle) {
  if (!primaryWindow || primaryWindow.isDestroyed()) {
    return false;
  }

  return primaryWindow.getBrowserViews().includes(handle.view);
}

function scheduleWorkspaceBrowserViewResyncForInstance(instanceId: string, delays = [0, 180, 620]) {
  const desiredState = latestWorkspaceBrowserDesiredState;
  if (!desiredState || !desiredState.visible || desiredState.instanceId !== instanceId) {
    return;
  }

  delays.forEach((delay) => {
    setTimeout(() => {
      const nextDesiredState = latestWorkspaceBrowserDesiredState;
      if (
        !nextDesiredState ||
        !nextDesiredState.visible ||
        nextDesiredState.instanceId !== instanceId
      ) {
        return;
      }

      void syncWorkspaceBrowserView({
        requestId: nextDesiredState.requestId,
        userId: nextDesiredState.userId,
        visible: nextDesiredState.visible,
        platform: nextDesiredState.platform,
        instanceId: nextDesiredState.instanceId ?? null,
        bounds: nextDesiredState.bounds ?? null
      });
    }, delay);
  });
}

function scheduleWorkspaceBrowserViewRetry(
  args: {
    requestId: number;
    userId: string;
    visible: boolean;
    platform?: string | null;
    instanceId?: string | null;
    bounds?: WorkspaceBrowserBounds | null;
  },
  delays = [180, 620, 1400]
) {
  clearWorkspaceBrowserRetryTimers();
  workspaceBrowserRetryTimers = delays.map((delay) =>
    setTimeout(() => {
      if (!latestWorkspaceBrowserDesiredState) {
        return;
      }
      if (
        latestWorkspaceBrowserDesiredState.requestId !== args.requestId ||
        !latestWorkspaceBrowserDesiredState.visible ||
        latestWorkspaceBrowserDesiredState.instanceId !== args.instanceId
      ) {
        return;
      }
      void syncWorkspaceBrowserView({
        requestId: args.requestId,
        userId: args.userId,
        visible: args.visible,
        platform: args.platform,
        instanceId: args.instanceId ?? null,
        bounds: args.bounds ?? null
      });
    }, delay)
  );
}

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
  const storage = new Map<string, unknown>();

  async function log(level: 'debug' | 'info' | 'warn' | 'error', message: string, extra?: Record<string, unknown>) {
    console[level](`[kt3-desktop][plugin] ${message}`, extra ?? {});
  }

  async function emitConversationEvent(event: ConversationEventV1) {
    await processConversationEvent(event);
    console.info('[kt3-desktop] conversation-event', event.eventType, event.conversationId);
  }

  async function requestTranslation(request: TranslationRequestV1) {
    return requestTranslationWithPipeline(request, binding);
  }

  async function requestSendGate(event: ConversationEventV1): Promise<SendGateDecisionV1> {
    await syncPrivateServiceContext();
    const privateDecision = await privateModeModule.decideSendGate(event);
    if (!privateDecision.allowed || privateDecision.reasonCode) {
      return privateDecision;
    }
    return conversationPipeline.decideOutgoing(event);
  }

  return {
    session: {
      async getActive() {
        return {
          deviceId: runtimeContext.identity.deviceId,
          platform: binding.platform,
          runtimeMode: runtimeContext.options.runtimeMode,
          viewId: `${binding.platform}-pilot-view`,
          accountId: binding.accountId,
          sessionId: `${binding.platform}-pilot-session`,
          authState: 'logged_in'
        };
      },
      async updateState(input) {
        const extra = input.extra && typeof input.extra === 'object' ? input.extra : undefined;
        const sessionSignalType =
          typeof extra?.sessionSignalType === 'string' ? extra.sessionSignalType : undefined;
        const inputSignalType =
          typeof extra?.inputSignalType === 'string' ? extra.inputSignalType : undefined;

        let currentConversation: TelegramConversationSnapshotV1 | undefined;
        if (sessionSignalType === 'session_snapshot') {
          currentConversation = {
            conversationId: input.conversationId ?? '',
            peerId: typeof extra?.peerId === 'string' ? extra.peerId : '',
            title: typeof extra?.title === 'string' ? extra.title : '',
            kind:
              extra?.kind === 'user' ||
              extra?.kind === 'group' ||
              extra?.kind === 'channel' ||
              extra?.kind === 'bot'
                ? extra.kind
                : 'user',
            unreadCount: typeof extra?.unreadCount === 'number' ? extra.unreadCount : undefined,
            pinned: typeof extra?.pinned === 'boolean' ? extra.pinned : undefined
          };
        }

        mergeObservedPlatformState(binding.platform, {
          accountId: input.accountId ?? binding.accountId,
          authState: input.authState,
          authObservation:
            input.authState || (extra && typeof extra.confidence === 'number')
              ? {
                  source:
                    typeof extra?.transportSignalType === 'string' ? 'transport' : 'runtime',
                  confidence:
                    typeof extra?.confidence === 'number' ? extra.confidence : undefined,
                  sourceRuleIds: Array.isArray(extra?.sourceRuleIds)
                    ? extra.sourceRuleIds.filter(
                        (value): value is string => typeof value === 'string'
                      )
                    : undefined,
                  observedAt: new Date().toISOString()
                }
              : undefined,
          conversationId: input.conversationId,
          activeConversationId: input.activeConversationId,
          unreadCount: input.unreadCount,
          isReady: input.isReady,
          currentConversation,
          conversationObservation:
            sessionSignalType === 'session_snapshot'
              ? {
                  source: 'dom',
                  confidence:
                    typeof extra?.confidence === 'number' ? extra.confidence : undefined,
                  sourceSignals: Array.isArray(extra?.sourceSignals)
                    ? extra.sourceSignals.filter(
                        (value): value is string => typeof value === 'string'
                      )
                    : undefined,
                  observedAt: new Date().toISOString()
                }
              : undefined,
          inputReady:
            inputSignalType === 'input_ready'
              ? {
                  selector: typeof extra?.selector === 'string' ? extra.selector : undefined,
                  inputKind:
                    extra?.inputKind === 'contenteditable' ||
                    extra?.inputKind === 'textarea' ||
                    extra?.inputKind === 'plaintext'
                      ? extra.inputKind
                      : undefined
                }
              : undefined,
          inputObservation:
            inputSignalType === 'input_ready'
              ? {
                  source: 'dom',
                  confidence:
                    typeof extra?.confidence === 'number' ? extra.confidence : undefined,
                  sourceSignals: Array.isArray(extra?.sourceSignals)
                    ? extra.sourceSignals.filter(
                        (value): value is string => typeof value === 'string'
                      )
                    : undefined,
                  observedAt: new Date().toISOString()
                }
              : undefined
        });
        await log('debug', 'session state updated', { ...input });
      }
    },
    identity: {
      async upsert(input) {
        const raw = input.raw && typeof input.raw === 'object' ? input.raw : undefined;
        mergeObservedPlatformState(binding.platform, {
          accountId: input.accountId,
          identity: {
            accountId: input.accountId,
            uid: input.uid,
            displayName: input.displayName,
            avatarUrl: input.avatarUrl,
            fetchedAt: input.fetchedAt,
            username: typeof raw?.username === 'string' ? raw.username : undefined,
            phone: typeof raw?.phone === 'string' ? raw.phone : undefined
          },
          identityObservation: {
            source: raw?.source === 'transport-signal' ? 'transport' : 'runtime',
            confidence: typeof raw?.confidence === 'number' ? raw.confidence : undefined,
            sourceRuleIds: Array.isArray(raw?.sourceRuleIds)
              ? raw.sourceRuleIds.filter((value): value is string => typeof value === 'string')
              : undefined,
            observedAt: input.fetchedAt ?? new Date().toISOString()
          }
        });
        await log('debug', 'identity updated', {
          ...input,
          raw: input.raw ? { present: true } : undefined
        });
      }
    },
    conversation: {
      async emit(event) {
        return emitConversationEvent(event);
      }
    },
    sendGate: {
      async evaluate(event) {
        return requestSendGate(event);
      }
    },
    translation: {
      async request(input) {
        return requestTranslation(input);
      }
    },
    contacts: {
      async query() {
        return {
          items: []
        };
      }
    },
    storage: {
      async get<T>(key: string) {
        return (storage.get(key) as T | undefined) ?? null;
      },
      async set<T>(key: string, value: T) {
        storage.set(key, value);
      },
      async remove(key: string) {
        storage.delete(key);
      }
    },
    debug: {
      async log(level, message, extra) {
        return log(level, message, extra);
      },
      async state(input) {
        mergeObservedPlatformState(binding.platform, {
          accountId: input.sessionId ?? binding.accountId,
          authState: input.authState,
          runtimeState: input as PluginRuntimeStateSnapshotV1
        });
        await log('debug', 'plugin runtime state', { ...input });
      }
    },
    async emitLifecycle(event) {
      console.info('[kt3-desktop] lifecycle', event.stage, event.context.pluginId);
    },
    emitConversationEvent,
    requestTranslation,
    requestSendGate,
    log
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

const pilotHostApisByPlatform: Record<LocalPilotPlatform, PluginHostApiV1> = {
  telegram: telegramHostApi,
  whatsapp: whatsappHostApi,
  line: lineHostApi
};

type PilotPlanResolution = 'resolved' | 'fallback-root' | 'fallback-dependency';

interface PilotPlanEntry {
  plugin: ResolvedPluginV1;
  source: 'registry' | 'debug-override' | 'local-fallback';
  resolution: PilotPlanResolution;
}

function isResolvedPluginRuntimeModeSupported(plugin: ResolvedPluginV1) {
  return plugin.manifest.runtimeModes.includes(runtimeContext.options.runtimeMode);
}

function mapResolvedArtifactFailureToIssueReason(
  reason?: string
): HostPluginExecutionIssueSnapshot['reason'] {
  if (!reason) {
    return 'artifact-prepare-failed';
  }

  switch (reason) {
    case 'artifact-missing-runtime':
      return 'artifact-missing-runtime';
    case 'artifact-invalid-entry':
      return 'artifact-invalid-entry';
    case 'artifact-evaluation-failed':
      return 'artifact-evaluation-failed';
    case 'artifact-bootstrap-failed':
      return 'artifact-bootstrap-failed';
    default:
      return 'artifact-prepare-failed';
  }
}

function mapArtifactFailureReasonToPlatformDetail(
  reason: HostPluginExecutionIssueSnapshot['reason']
): HostPluginExecutionPlatformSnapshot['detail'] | null {
  switch (reason) {
    case 'artifact-missing-runtime':
      return 'degraded-artifact-missing-runtime';
    case 'artifact-invalid-entry':
      return 'degraded-artifact-invalid-entry';
    case 'artifact-evaluation-failed':
      return 'degraded-artifact-evaluation-failed';
    case 'artifact-bootstrap-failed':
      return 'degraded-artifact-bootstrap-failed';
    case 'artifact-prepare-failed':
      return 'degraded-artifact-prepare-failed';
    default:
      return null;
  }
}

let pluginExecutionSnapshot: HostPluginExecutionSnapshot = {
  status: 'idle',
  planCount: 0,
  fallbackCount: 0,
  issueCount: 0,
  platforms: [],
  plans: [],
  issues: []
};

function mergeObservedPlatformState(
  targetPlatform: string,
  patch: Partial<HostPluginObservedPlatformSnapshot>
) {
  const current = pluginObservedPlatformStates.get(targetPlatform) ?? {
    targetPlatform
  };
  const next: HostPluginObservedPlatformSnapshot = {
    ...current,
    targetPlatform,
    accountId: patch.accountId ?? current.accountId,
    authState: patch.authState ?? current.authState,
    conversationId: patch.conversationId ?? current.conversationId,
    activeConversationId: patch.activeConversationId ?? current.activeConversationId,
    unreadCount: patch.unreadCount ?? current.unreadCount,
    isReady: patch.isReady ?? current.isReady,
    identity: patch.identity ? { ...(current.identity ?? {}), ...patch.identity } : current.identity,
    authObservation: patch.authObservation
      ? { ...(current.authObservation ?? {}), ...patch.authObservation }
      : current.authObservation,
    identityObservation: patch.identityObservation
      ? { ...(current.identityObservation ?? {}), ...patch.identityObservation }
      : current.identityObservation,
    conversationObservation: patch.conversationObservation
      ? { ...(current.conversationObservation ?? {}), ...patch.conversationObservation }
      : current.conversationObservation,
    inputObservation: patch.inputObservation
      ? { ...(current.inputObservation ?? {}), ...patch.inputObservation }
      : current.inputObservation,
    currentConversation: patch.currentConversation
      ? { ...(current.currentConversation ?? {}), ...patch.currentConversation }
      : current.currentConversation,
    inputReady: patch.inputReady
      ? { ...(current.inputReady ?? {}), ...patch.inputReady }
      : current.inputReady,
    runtimeState: patch.runtimeState
      ? {
          ...(current.runtimeState ?? {}),
          ...patch.runtimeState,
          extra: patch.runtimeState.extra
            ? {
                ...((current.runtimeState?.extra as Record<string, unknown> | undefined) ?? {}),
                ...patch.runtimeState.extra
              }
            : current.runtimeState?.extra
        }
      : current.runtimeState,
    updatedAt: new Date().toISOString()
  };

  pluginObservedPlatformStates.set(targetPlatform, next);
}

function createPilotExecutionContext(pluginId: string, platform: string): PluginExecutionContextV1 {
  return {
    pluginId,
    platform,
    runtimeMode: runtimeContext.options.runtimeMode,
    deviceId: runtimeContext.identity.deviceId,
    viewId: `${platform}-pilot-view`,
    sessionId: `${platform}-pilot-session`
  };
}

function createPilotLoadPlan(platform: 'telegram' | 'whatsapp' | 'line', hostApi: PluginHostApiV1): PluginLoadPlan {
  const definition = getLocalPilotPluginByPlatform(platform);
  if (!definition) {
    throw new Error(`pilot_plugin_definition_not_found:${platform}`);
  }

  const executionContext = createPilotExecutionContext(definition.pluginId, platform);

  return {
    plugin: definition.createResolvedPlugin(),
    targetViewId: executionContext.viewId,
    targetPlatform: platform,
    executionContext,
    hostApi,
    source: 'local-fallback',
    preparedArtifacts: getLocalPilotPreparedArtifacts(definition.pluginId),
    adapter: definition.createAdapter()
  };
}

function createPilotLoadPlanFromResolvedPlugin(
  plugin: ResolvedPluginV1,
  targetPlatform: LocalPilotPlatform,
  source: 'registry' | 'debug-override' | 'local-fallback',
  preparedArtifacts?: PluginPreparedArtifacts
): PluginLoadPlan | undefined {
  const definition = getLocalPilotPluginById(plugin.pluginId);
  if (!definition) {
    return undefined;
  }

  const executionContext = createPilotExecutionContext(plugin.pluginId, targetPlatform);

  return {
    plugin,
    targetViewId: executionContext.viewId,
    targetPlatform,
    executionContext,
    hostApi: pilotHostApisByPlatform[targetPlatform],
    source,
    preparedArtifacts,
    adapter: definition.createAdapter()
  };
}

function cloneTransportTapRule(rule: PluginTransportTapRuleV1): PluginTransportTapRuleV1 {
  return {
    ...rule,
    direction: [...rule.direction],
    match: {
      ...rule.match
    },
    capture: {
      ...rule.capture
    }
  };
}

function mergeTransportTapConfig(
  builtinConfig?: PluginTransportTapConfigV1,
  resolvedConfig?: PluginTransportTapConfigV1
): PluginTransportTapConfigV1 | undefined {
  if (!builtinConfig && !resolvedConfig) {
    return undefined;
  }

  const mergedRules = new Map<string, PluginTransportTapRuleV1>();
  for (const rule of builtinConfig?.whitelist ?? []) {
    mergedRules.set(rule.ruleId, cloneTransportTapRule(rule));
  }
  for (const rule of resolvedConfig?.whitelist ?? []) {
    mergedRules.set(rule.ruleId, cloneTransportTapRule(rule));
  }

  return {
    enabled: resolvedConfig?.enabled ?? builtinConfig?.enabled ?? false,
    whitelist: Array.from(mergedRules.values())
  };
}

function withEffectiveTransportTap(plugin: ResolvedPluginV1): ResolvedPluginV1 {
  const builtinDefinition = getLocalPilotPluginById(plugin.pluginId);
  const builtinTransportTap = builtinDefinition?.createResolvedPlugin().manifest.transportTap;
  const effectiveTransportTap = mergeTransportTapConfig(builtinTransportTap, plugin.manifest.transportTap);
  if (!effectiveTransportTap && !plugin.manifest.transportTap) {
    return plugin;
  }

  return {
    ...plugin,
    manifest: {
      ...plugin.manifest,
      transportTap: effectiveTransportTap
    }
  };
}

function collectLocalPilotPluginChain(
  targetPlatform: LocalPilotPlatform,
  plugin: ResolvedPluginV1,
  source: 'registry' | 'debug-override' | 'local-fallback',
  resolution: PilotPlanResolution,
  effectivePluginsById: Map<string, ResolvedPluginV1>,
  effectivePluginSourcesById: Map<string, 'registry' | 'debug-override'>,
  failedResolvedPluginsById: Map<string, string>,
  seen: Set<string>,
  issues: HostPluginExecutionSnapshot['issues']
): PilotPlanEntry[] {
  const dedupeKey = `${targetPlatform}:${plugin.pluginId}`;
  if (seen.has(dedupeKey)) {
    return [];
  }
  seen.add(dedupeKey);

  const dependencies = plugin.manifest.inject.dependsOn ?? [];
  const resolvedDependencies = dependencies.flatMap((dependencyId) => {
    const resolvedDependencyFromRegistry = effectivePluginsById.get(dependencyId);
    const resolvedDependencyFromLocal = getLocalPilotPluginById(dependencyId)?.createResolvedPlugin();
    const resolvedDependency = resolvedDependencyFromRegistry ?? resolvedDependencyFromLocal;
    if (!resolvedDependency) {
      const failedReason = failedResolvedPluginsById.get(dependencyId);
      issues.push({
        pluginId: dependencyId,
        targetPlatform,
        reason: failedReason ? mapResolvedArtifactFailureToIssueReason(failedReason) : 'missing-dependency',
        dependencyId,
        expectedSource: effectivePluginSourcesById.get(dependencyId) ?? (failedReason ? 'registry' : 'local-fallback'),
        expectedPluginId: dependencyId
      });
      return [];
    }
    if (!isResolvedPluginRuntimeModeSupported(resolvedDependency)) {
      issues.push({
        pluginId: resolvedDependency.pluginId,
        targetPlatform,
        reason: 'unsupported-runtime-mode',
        dependencyId,
        expectedSource: effectivePluginSourcesById.get(dependencyId) ?? 'local-fallback',
        expectedPluginId: resolvedDependency.pluginId
      });
      if (!resolvedDependencyFromLocal) {
        return [];
      }
    }
    const dependencySource = effectivePluginSourcesById.get(dependencyId) ?? 'local-fallback';
    return collectLocalPilotPluginChain(
      targetPlatform,
      isResolvedPluginRuntimeModeSupported(resolvedDependency) ? resolvedDependency : resolvedDependencyFromLocal!,
      isResolvedPluginRuntimeModeSupported(resolvedDependency) ? dependencySource : 'local-fallback',
      resolvedDependencyFromRegistry && isResolvedPluginRuntimeModeSupported(resolvedDependency) ? 'resolved' : 'fallback-dependency',
      effectivePluginsById,
      effectivePluginSourcesById,
      failedResolvedPluginsById,
      seen,
      issues
    );
  });

  return [...resolvedDependencies, { plugin, source, resolution }];
}

function buildPluginExecutionPlatformSnapshots(
  planEntries: Array<{
    targetPlatform: LocalPilotPlatform;
    plugin: ResolvedPluginV1;
    source: 'registry' | 'debug-override' | 'local-fallback';
    resolution: PilotPlanResolution;
  }>,
  issues: HostPluginExecutionSnapshot['issues'],
  effectivePluginSourcesById: Map<string, 'registry' | 'debug-override'>
): HostPluginExecutionSnapshot['platforms'] {
  return getLocalPilotPlatformAdapterDefinitions().map((definition) => {
    const platformIssues = issues.filter((issue) => issue.targetPlatform === definition.pluginPlatform);
    const rootEntry = planEntries.find((entry) => {
      if (entry.targetPlatform !== definition.pluginPlatform) {
        return false;
      }

      const pluginDefinition = getLocalPilotPluginById(entry.plugin.pluginId);
      return pluginDefinition?.kind === 'platform-adapter' && pluginDefinition.pluginPlatform === definition.pluginPlatform;
    });
    const issueReasons = Array.from(new Set(platformIssues.map((issue) => issue.reason)));
    const expectedSource =
      platformIssues.find((issue) => issue.expectedSource)?.expectedSource ??
      effectivePluginSourcesById.get(definition.pluginId) ??
      'local-fallback';
    const expectedPluginId =
      platformIssues.find((issue) => issue.expectedPluginId)?.expectedPluginId ??
      definition.pluginId;

    if (!rootEntry) {
      return {
        targetPlatform: definition.pluginPlatform,
        status: 'missing',
        detail: 'missing-root',
        pluginId: definition.pluginId,
        issueCount: platformIssues.length,
        issueReasons,
        expectedSource,
        expectedPluginId,
        loadedStatus: 'not-loaded',
        loadedHandleCount: 0,
        loadedPluginIds: [],
        loadedExecutionPaths: [],
        loadedArtifactFailureReasons: [],
        loadedArtifactErrors: []
      };
    }

    let detail: HostPluginExecutionSnapshot['platforms'][number]['detail'];
    if (platformIssues.length === 0) {
      detail =
        rootEntry.source === 'registry'
          ? 'resolved-registry'
          : rootEntry.source === 'debug-override'
            ? 'resolved-debug-override'
            : 'fallback-local-root';
    } else if (issueReasons.length === 1 && mapArtifactFailureReasonToPlatformDetail(issueReasons[0])) {
      detail = mapArtifactFailureReasonToPlatformDetail(issueReasons[0])!;
    } else if (issueReasons.length > 1) {
      detail = 'degraded-mixed';
    } else if (issueReasons[0] === 'missing-local-implementation') {
      detail = 'degraded-missing-local-implementation';
    } else if (issueReasons[0] === 'unsupported-runtime-mode') {
      detail = 'degraded-unsupported-runtime-mode';
    } else {
      detail = 'degraded-missing-dependency';
    }

    return {
      targetPlatform: definition.pluginPlatform,
      status: platformIssues.length > 0 ? 'degraded' : rootEntry.resolution === 'resolved' ? 'resolved' : 'fallback',
      detail,
      pluginId: rootEntry.plugin.pluginId,
      source: rootEntry.source,
      resolution: rootEntry.resolution,
      issueCount: platformIssues.length,
      issueReasons,
      expectedSource,
      expectedPluginId,
      loadedStatus: 'not-loaded',
      loadedHandleCount: 0,
      loadedPluginIds: [],
      loadedExecutionPaths: [],
      loadedArtifactFailureReasons: [],
      loadedArtifactErrors: []
    };
  });
}

function syncPluginExecutionLoadedState(loadedHandles: HostRuntimeSnapshot['plugins']) {
  const isLoadedArtifactIssueReason = (
    reason: HostPluginExecutionIssueSnapshot['reason']
  ): reason is
    | 'artifact-missing-runtime'
    | 'artifact-invalid-entry'
    | 'artifact-evaluation-failed'
    | 'artifact-bootstrap-failed' =>
    reason === 'artifact-missing-runtime' ||
    reason === 'artifact-invalid-entry' ||
    reason === 'artifact-evaluation-failed' ||
    reason === 'artifact-bootstrap-failed';

  const loadedByPlatform = new Map<string, HostRuntimeSnapshot['plugins']>();
  for (const handle of loadedHandles) {
    const existing = loadedByPlatform.get(handle.targetPlatform) ?? [];
    existing.push(handle);
    loadedByPlatform.set(handle.targetPlatform, existing);
  }

  const resolveArtifactFailureDetail = (
    failureReasons: HostRuntimeSnapshot['plugins'][number]['artifactExecutionFailureReason'][]
  ): HostPluginExecutionSnapshot['platforms'][number]['detail'] | null => {
    const normalized = Array.from(
      new Set(
        failureReasons.filter(
          (
            reason
          ): reason is NonNullable<HostRuntimeSnapshot['plugins'][number]['artifactExecutionFailureReason']> =>
            Boolean(reason)
        )
      )
    );

    if (normalized.length === 0) {
      return null;
    }

    if (normalized.length > 1) {
      return 'degraded-mixed';
    }

    return mapArtifactFailureReasonToPlatformDetail(normalized[0]) ?? 'degraded-mixed';
  };

  const baseIssues = pluginExecutionSnapshot.issues.filter((issue) => !isLoadedArtifactIssueReason(issue.reason));
  const runtimeIssues = Array.from(
    loadedHandles.reduce((result, handle) => {
      const reason = handle.artifactExecutionFailureReason
        ? mapResolvedArtifactFailureToIssueReason(handle.artifactExecutionFailureReason)
        : undefined;
      if (!reason || !isLoadedArtifactIssueReason(reason)) {
        return result;
      }

      const issueKey = `${handle.pluginId}:${handle.targetPlatform}:${reason}`;
      if (!result.has(issueKey)) {
        result.set(issueKey, {
          pluginId: handle.pluginId,
          targetPlatform: handle.targetPlatform,
          reason,
          expectedSource: handle.source,
          expectedPluginId: handle.pluginId
        } satisfies HostPluginExecutionSnapshot['issues'][number]);
      }

      return result;
    }, new Map<string, HostPluginExecutionSnapshot['issues'][number]>()).values()
  );
  const nextIssues = [...baseIssues, ...runtimeIssues];
  const issuesByPlatform = nextIssues.reduce((result, issue) => {
    const existing = result.get(issue.targetPlatform) ?? [];
    existing.push(issue);
    result.set(issue.targetPlatform, existing);
    return result;
  }, new Map<string, HostPluginExecutionSnapshot['issues']>());

  pluginExecutionSnapshot = {
    ...pluginExecutionSnapshot,
    issueCount: nextIssues.length,
    issues: nextIssues,
    platforms: pluginExecutionSnapshot.platforms.map((platformState) => {
      const platformIssues = issuesByPlatform.get(platformState.targetPlatform) ?? [];
      const loadedHandlesForPlatform = loadedByPlatform.get(platformState.targetPlatform) ?? [];
      const loadedPluginIds = Array.from(new Set(loadedHandlesForPlatform.map((handle) => handle.pluginId)));
      const loadedExecutionPaths = Array.from(new Set(loadedHandlesForPlatform.map((handle) => handle.executionPath)));
      const loadedArtifactFailureReasons = Array.from(
        new Set(
          loadedHandlesForPlatform
            .map((handle) => handle.artifactExecutionFailureReason)
            .filter(
              (
                reason
              ): reason is NonNullable<
                (typeof loadedHandlesForPlatform)[number]['artifactExecutionFailureReason']
              > => Boolean(reason)
            )
        )
      );
      const loadedArtifactErrors = Array.from(
        new Set(
          loadedHandlesForPlatform
            .map((handle) => handle.artifactExecutionError)
            .filter((error): error is string => Boolean(error))
        )
      );
      const plannedPluginIds = new Set(
        pluginExecutionSnapshot.plans
          .filter((plan) => plan.targetPlatform === platformState.targetPlatform)
          .map((plan) => plan.pluginId)
      );
      const loadedPlanCount = loadedPluginIds.filter((pluginId) => plannedPluginIds.has(pluginId)).length;
      const loadedStatus =
        loadedHandlesForPlatform.length === 0
          ? ('not-loaded' as const)
          : plannedPluginIds.size > 0 && loadedPlanCount >= plannedPluginIds.size
            ? ('loaded' as const)
            : ('partial' as const);
      const artifactFailureDetail = resolveArtifactFailureDetail(loadedArtifactFailureReasons);
      const nextStatus =
        artifactFailureDetail && platformState.status !== 'missing' ? ('degraded' as const) : platformState.status;
      const nextDetail = artifactFailureDetail ?? platformState.detail;
      const issueReasons = Array.from(new Set(platformIssues.map((issue) => issue.reason)));

      return {
        ...platformState,
        status: nextStatus,
        detail: nextDetail,
        issueCount: platformIssues.length,
        issueReasons,
        loadedStatus,
        loadedHandleCount: loadedHandlesForPlatform.length,
        loadedPluginIds,
        loadedExecutionPaths,
        loadedArtifactFailureReasons,
        loadedArtifactErrors
      };
    })
  };
}

function buildPilotRootEntries(
  effectivePlugins: ResolvedPluginV1[],
  effectivePluginSourcesById: Map<string, 'registry' | 'debug-override'>,
  failedResolvedPluginsByPlatform: Map<LocalPilotPlatform, { pluginId: string; reason: string }>,
  issues: HostPluginExecutionSnapshot['issues']
): Array<{
  targetPlatform: LocalPilotPlatform;
  plugin: ResolvedPluginV1;
  source: 'registry' | 'debug-override' | 'local-fallback';
  resolution: 'resolved' | 'fallback-root';
}> {
  return getLocalPilotPlatformAdapterDefinitions().map((definition) => {
    const platformCandidates = effectivePlugins.filter(
      (plugin) => plugin.manifest.kind === 'platform-adapter' && plugin.platform === definition.pluginPlatform
    );
    const locallySupportedCandidate = platformCandidates.find((plugin) => {
      const localDefinition = getLocalPilotPluginById(plugin.pluginId);
      return localDefinition?.kind === 'platform-adapter' && localDefinition.pluginPlatform === definition.pluginPlatform;
    });
    const unsupportedResolvedCandidate = platformCandidates[0];
    const failedResolvedCandidate = failedResolvedPluginsByPlatform.get(definition.pluginPlatform);

    if (locallySupportedCandidate) {
      if (!isResolvedPluginRuntimeModeSupported(locallySupportedCandidate)) {
        issues.push({
          pluginId: locallySupportedCandidate.pluginId,
          targetPlatform: definition.pluginPlatform,
          reason: 'unsupported-runtime-mode',
          expectedSource: effectivePluginSourcesById.get(locallySupportedCandidate.pluginId) ?? 'local-fallback',
          expectedPluginId: locallySupportedCandidate.pluginId
        });
        return {
          targetPlatform: definition.pluginPlatform,
          plugin: definition.createResolvedPlugin(),
          source: 'local-fallback' as const,
          resolution: 'fallback-root' as const
        };
      }
      const source = effectivePluginSourcesById.get(locallySupportedCandidate.pluginId) ?? 'local-fallback';
      return {
        targetPlatform: definition.pluginPlatform,
        plugin: locallySupportedCandidate,
        source,
        resolution: source === 'local-fallback' ? ('fallback-root' as const) : ('resolved' as const)
      };
    }

    if (failedResolvedCandidate) {
      issues.push({
        pluginId: failedResolvedCandidate.pluginId,
        targetPlatform: definition.pluginPlatform,
        reason: mapResolvedArtifactFailureToIssueReason(failedResolvedCandidate.reason),
        expectedSource: 'registry',
        expectedPluginId: failedResolvedCandidate.pluginId
      });
      return {
        targetPlatform: definition.pluginPlatform,
        plugin: definition.createResolvedPlugin(),
        source: 'local-fallback' as const,
        resolution: 'fallback-root' as const
      };
    }

    if (unsupportedResolvedCandidate) {
      issues.push({
        pluginId: unsupportedResolvedCandidate.pluginId,
        targetPlatform: definition.pluginPlatform,
        reason: 'missing-local-implementation',
        expectedSource: effectivePluginSourcesById.get(unsupportedResolvedCandidate.pluginId) ?? 'local-fallback',
        expectedPluginId: unsupportedResolvedCandidate.pluginId
      });
    }

    return {
      targetPlatform: definition.pluginPlatform,
      plugin: definition.createResolvedPlugin(),
      source: 'local-fallback' as const,
      resolution: 'fallback-root' as const
    };
  });
}

function buildEffectivePilotLoadPlans() {
  const resolutionSnapshot = pluginResolutionRuntime.snapshot();
  const effectivePlugins = pluginResolutionRuntime.getEffectivePlugins();
  const effectivePluginsById = new Map(effectivePlugins.map((plugin) => [plugin.pluginId, plugin]));
  const effectivePluginSourcesById = new Map(
    resolutionSnapshot.effective.plugins.map((plugin) => [plugin.pluginId, plugin.source] as const)
  );
  const failedResolvedPluginsById = new Map(
    (resolutionSnapshot.official.failedPlugins ?? []).map((plugin) => [plugin.pluginId, plugin.reason] as const)
  );
  const failedResolvedPluginsByPlatform = new Map(
    (resolutionSnapshot.official.failedPlugins ?? [])
      .filter((plugin) => plugin.platform === 'telegram' || plugin.platform === 'whatsapp' || plugin.platform === 'line')
      .map(
        (plugin) => [plugin.platform as LocalPilotPlatform, { pluginId: plugin.pluginId, reason: plugin.reason }] as const
      )
  );
  const issues: HostPluginExecutionSnapshot['issues'] = [];
  const rootEntries = buildPilotRootEntries(
    effectivePlugins,
    effectivePluginSourcesById,
    failedResolvedPluginsByPlatform,
    issues
  );
  const nextRuntimePageSelections = new Map<RuntimePlatform, RuntimePagePluginSelection>();
  const resolvedPluginChains = rootEntries.flatMap(({ targetPlatform, plugin, source, resolution }) => {
    const definition = getLocalPilotPluginByPlatform(targetPlatform);
    if (!definition) {
      issues.push({
        pluginId: plugin.pluginId,
        targetPlatform,
        reason: 'missing-local-implementation',
        expectedSource: source
      });
      return [];
    }
    return collectLocalPilotPluginChain(
      targetPlatform,
      plugin,
      source,
      resolution,
      effectivePluginsById,
      effectivePluginSourcesById,
      failedResolvedPluginsById,
      new Set(),
      issues
    ).map((entry) => ({
      targetPlatform,
      plugin: entry.plugin,
      source: entry.source,
      resolution: entry.resolution
    }));
  });
  const platformSnapshots = buildPluginExecutionPlatformSnapshots(
    resolvedPluginChains,
    issues,
    effectivePluginSourcesById
  );
  const plans = resolvedPluginChains
    .map(({ plugin, targetPlatform, source }) => {
      const effectivePlugin = withEffectiveTransportTap(plugin);
      const preparedArtifacts =
        source === 'registry'
          ? pluginResolutionRuntime.getPreparedResolvedPluginArtifacts(plugin)
          : source === 'debug-override'
            ? pluginResolutionRuntime.getPreparedDebugOverrideArtifacts()
            : getLocalPilotPreparedArtifacts(plugin.pluginId);
      if (
        (targetPlatform === 'telegram' || targetPlatform === 'whatsapp') &&
        effectivePlugin.manifest.kind === 'platform-adapter' &&
        effectivePlugin.manifest.executionTarget === 'page-runtime'
      ) {
        nextRuntimePageSelections.set(targetPlatform, {
          plugin: effectivePlugin,
          source,
          preparedArtifacts,
          context: createPilotExecutionContext(effectivePlugin.pluginId, targetPlatform)
        });
      }
      return createPilotLoadPlanFromResolvedPlugin(effectivePlugin, targetPlatform, source, preparedArtifacts);
    })
    .filter((plan): plan is PluginLoadPlan => Boolean(plan));

  runtimePagePluginSelections = nextRuntimePageSelections;

  pluginExecutionSnapshot = {
    status: issues.length > 0 ? 'degraded' : plans.length > 0 ? 'ready' : 'idle',
    builtAt: new Date().toISOString(),
    planCount: resolvedPluginChains.length,
    fallbackCount: resolvedPluginChains.filter((entry) => entry.resolution !== 'resolved').length,
    issueCount: issues.length,
    platforms: platformSnapshots,
    plans: resolvedPluginChains.map((entry) => ({
      pluginId: entry.plugin.pluginId,
      platform: entry.plugin.platform,
      targetPlatform: entry.targetPlatform,
      source: entry.source,
      activationPolicy: entry.plugin.activationPolicy,
      resolution: entry.resolution
    })),
    issues
  };

  if (plans.length > 0) {
    return plans;
  }

  const fallbackPlans = getLocalPilotPlatformAdapterDefinitions().map((definition) =>
    createPilotLoadPlan(definition.pluginPlatform, pilotHostApisByPlatform[definition.pluginPlatform])
  );
  pluginExecutionSnapshot = {
    status: 'ready',
    builtAt: new Date().toISOString(),
    planCount: fallbackPlans.length,
    fallbackCount: fallbackPlans.length,
    issueCount: issues.length,
    platforms: buildPluginExecutionPlatformSnapshots(
      fallbackPlans.map((plan) => ({
        targetPlatform: plan.targetPlatform as LocalPilotPlatform,
        plugin: plan.plugin,
        source: plan.source,
        resolution: 'fallback-root' as const
      })),
      issues,
      effectivePluginSourcesById
    ),
    plans: fallbackPlans.map((plan) => ({
      pluginId: plan.plugin.pluginId,
      platform: plan.plugin.platform,
      targetPlatform: plan.targetPlatform,
      source: plan.source,
      activationPolicy: plan.plugin.activationPolicy,
      resolution: 'fallback-root'
    })),
    issues
  };
  return fallbackPlans;
}

async function syncRuntimePluginPlans() {
  const runtimeWithPluginReplace = runtime as typeof runtime & {
    replacePlugins(plans: PluginLoadPlan[]): Promise<void>;
  };
  await runtimeWithPluginReplace.replacePlugins(buildEffectivePilotLoadPlans());
  await refreshActiveRuntimeWindows();
  const runtimeSnapshot = await runtime.snapshot();
  syncPluginExecutionLoadedState(runtimeSnapshot.plugins);
}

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
    ...buildEffectivePilotLoadPlans()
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
  getPrivateModeSnapshot: async () => privateModeModule.snapshot(),
  getPluginResolutionSnapshot: async () => pluginResolutionRuntime.snapshot(),
  getPluginExecutionSnapshot: async () => pluginExecutionSnapshot,
  getPluginObservedSnapshot: async () => ({
    platforms: Array.from(pluginObservedPlatformStates.values()).sort((left, right) =>
      left.targetPlatform.localeCompare(right.targetPlatform)
    )
  })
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

async function loadRendererWindow(targetWindow: BrowserWindow, query?: Record<string, string>) {
  if (process.env.KT3_RENDERER_DEV_URL) {
    const targetUrl = new URL(process.env.KT3_RENDERER_DEV_URL);
    if (query) {
      Object.entries(query).forEach(([key, value]) => {
        targetUrl.searchParams.set(key, value);
      });
    }
    await targetWindow.loadURL(targetUrl.toString());
    return;
  }

  if (query) {
    await targetWindow.loadFile(resolveRendererEntry(), { query });
    return;
  }

  await targetWindow.loadFile(resolveRendererEntry());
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
      hostApi,
      pageRuntimeSelection: runtimePagePluginSelections.get('telegram')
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

async function refreshActiveRuntimeWindows() {
  const bindings = Array.from(runtimeWindowHandles.values()).map((handle) => handle.binding);
  for (const binding of bindings) {
    await closeRuntimeWindow(binding.platform);
    await ensureRuntimeWindow(binding);
  }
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

function resolvePlatformSourceUrl(platform: string, sourceUrl?: string | null) {
  const trimmed = sourceUrl?.trim();
  if (trimmed) {
    return trimmed;
  }

  return PLATFORM_SOURCE_URLS[platform] ?? 'about:blank';
}

function createWorkspaceBrowserBinding(args: {
  userId: string;
  instance: DesktopPlatformInstanceV1;
}): WorkspaceBrowserBinding {
  return {
    userId: args.userId,
    platform: args.instance.platform,
    instanceId: args.instance.instanceId,
    partitionKey: args.instance.partitionKey,
    sourceUrl: resolvePlatformSourceUrl(args.instance.platform, args.instance.sourceUrl),
    userAgent: args.instance.userAgent ?? null
  };
}

function buildWorkspaceAutofixScript(platform: string) {
  if (platform !== 'whatsapp') {
    return null;
  }

  return `
    (() => {
      if (window.__kt3WorkspaceAutofixInstalled) {
        return;
      }
      window.__kt3WorkspaceAutofixInstalled = true;

      const actionPatterns = [
        /使用此窗口/i,
        /在此窗口中使用/i,
        /use this window/i,
        /use here/i,
        /use whatsapp in this window/i,
        /继续使用/i
      ];
      const dialogPatterns = [
        /另一窗口/i,
        /已在另一窗口中打开/i,
        /open in another window/i,
        /already open in another window/i
      ];

      const collectElements = (root, selector, acc = []) => {
        acc.push(...Array.from(root.querySelectorAll(selector)));
        const shadowHosts = Array.from(root.querySelectorAll('*')).filter((node) => node.shadowRoot);
        for (const host of shadowHosts) {
          collectElements(host.shadowRoot, selector, acc);
        }
        return acc;
      };

      const isActionElement = (node) => {
        if (!(node instanceof HTMLElement)) {
          return false;
        }
        if (node.matches('button, [role="button"], a')) {
          return true;
        }
        return node.tabIndex >= 0 || node.onclick !== null;
      };

      const findClickableAncestor = (node) => {
        let current = node;
        while (current && current !== document.body) {
          if (isActionElement(current)) {
            return current;
          }
          current = current.parentElement;
        }
        return null;
      };

      const clickElement = (node) => {
        if (!(node instanceof HTMLElement)) {
          return false;
        }
        node.focus?.();
        ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'click'].forEach((type) => {
          node.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true, view: window }));
        });
        node.click?.();
        return true;
      };

      const isVisible = (node) => {
        if (!(node instanceof HTMLElement)) {
          return false;
        }
        const rect = node.getBoundingClientRect();
        const style = window.getComputedStyle(node);
        return rect.width > 0 && rect.height > 0 && style.visibility !== 'hidden' && style.display !== 'none';
      };

      const tryDirectActionClick = () => {
        const candidates = collectElements(document, 'button, [role="button"], a, div, span');
        for (const node of candidates) {
          const text = (node.textContent || '').trim();
          if (!text) {
            continue;
          }
          if (actionPatterns.some((pattern) => pattern.test(text))) {
            const target = findClickableAncestor(node) || node;
            clickElement(target);
            console.log('[kt3-workspace-autofix] direct action click', text);
            return true;
          }
        }
        return false;
      };

      const tryDialogPrimaryAction = () => {
        const containers = collectElements(document, 'div, section, article, [role="dialog"]');
        for (const container of containers) {
          if (!(container instanceof HTMLElement) || !isVisible(container)) {
            continue;
          }
          const text = (container.textContent || '').trim();
          if (!text || !dialogPatterns.some((pattern) => pattern.test(text))) {
            continue;
          }

          const actions = collectElements(container, 'button, [role="button"], a, div, span').filter((node) => {
            if (!(node instanceof HTMLElement) || !isVisible(node)) {
              return false;
            }
            const label = (node.textContent || '').trim();
            return label && !/关闭|close|cancel/i.test(label) && isActionElement(node);
          });

          const primaryAction = actions
            .sort((left, right) => {
              const leftRect = left.getBoundingClientRect();
              const rightRect = right.getBoundingClientRect();
              if (leftRect.top !== rightRect.top) {
                return rightRect.top - leftRect.top;
              }
              return rightRect.left - leftRect.left;
            })
            .at(0);
          if (primaryAction instanceof HTMLElement) {
            clickElement(primaryAction);
            console.log('[kt3-workspace-autofix] dialog primary click', (primaryAction.textContent || '').trim());
            return true;
          }
        }
        return false;
      };

      const tryClick = () => {
        return tryDirectActionClick() || tryDialogPrimaryAction();
      };

      tryClick();
      const observer = new MutationObserver(() => {
        tryClick();
      });
      observer.observe(document.documentElement, {
        childList: true,
        subtree: true
      });

      const interval = window.setInterval(() => {
        tryClick();
      }, 700);

      setTimeout(() => {
        observer.disconnect();
        window.clearInterval(interval);
      }, 30000);
    })();
  `;
}

async function applyWorkspaceAutofix(view: BrowserView, binding: WorkspaceBrowserBinding) {
  const script = buildWorkspaceAutofixScript(binding.platform);
  if (!script) {
    return;
  }

  try {
    await view.webContents.executeJavaScript(script, true);
  } catch (error) {
    console.warn('[workspace-browser] autofix failed', {
      instanceId: binding.instanceId,
      platform: binding.platform,
      error: error instanceof Error ? error.message : String(error)
    });
  }
}

function detachWorkspaceBrowserView(handle: WorkspaceBrowserViewHandle) {
  const actuallyAttached = isWorkspaceBrowserViewActuallyAttached(handle);
  if (primaryWindow && !primaryWindow.isDestroyed() && (handle.attached || actuallyAttached)) {
    try {
      primaryWindow.removeBrowserView(handle.view);
    } catch {
      // best effort
    }
  }
  handle.attached = false;
}

function detachAllWorkspaceBrowserViews(exceptInstanceId?: string | null) {
  for (const handle of workspaceBrowserViewHandles.values()) {
    if (exceptInstanceId && handle.binding.instanceId === exceptInstanceId) {
      continue;
    }
    detachWorkspaceBrowserView(handle);
  }
  if (!exceptInstanceId) {
    activeWorkspaceBrowserInstanceId = null;
  }
}

function destroyWorkspaceBrowserView(handle: WorkspaceBrowserViewHandle) {
  detachWorkspaceBrowserView(handle);
  workspaceBrowserViewHandles.delete(handle.binding.instanceId);
  workspaceBrowserResetAttempts.delete(handle.binding.instanceId);
  if (activeWorkspaceBrowserInstanceId === handle.binding.instanceId) {
    activeWorkspaceBrowserInstanceId = null;
  }
  if (!handle.view.webContents.isDestroyed()) {
    const destroyableWebContents = handle.view.webContents as Electron.WebContents & {
      destroy?: () => void;
    };
    if (typeof destroyableWebContents.destroy === 'function') {
      destroyableWebContents.destroy();
    }
  }
}

async function disposeWorkspaceBrowserViews() {
  for (const handle of Array.from(workspaceBrowserViewHandles.values())) {
    destroyWorkspaceBrowserView(handle);
  }
}

function buildWorkspaceTakeoverDetectScript(platform: string) {
  if (platform !== 'whatsapp') {
    return null;
  }

  return `
    (() => {
      const patterns = [
        /另一窗口/i,
        /已在另一窗口中打开/i,
        /open in another window/i,
        /already open in another window/i
      ];
      const text = (document.body?.innerText || document.documentElement?.innerText || '').trim();
      return patterns.some((pattern) => pattern.test(text));
    })();
  `;
}

async function maybeResetWorkspaceSessionForTakeover(view: BrowserView, binding: WorkspaceBrowserBinding) {
  const detectScript = buildWorkspaceTakeoverDetectScript(binding.platform);
  if (!detectScript || workspaceBrowserResetAttempts.has(binding.instanceId)) {
    return;
  }

  try {
    const hasTakeoverPrompt = await view.webContents.executeJavaScript(detectScript, true);
    if (!hasTakeoverPrompt) {
      return;
    }

    workspaceBrowserResetAttempts.add(binding.instanceId);
    console.warn('[workspace-browser] takeover prompt detected, resetting partition', {
      instanceId: binding.instanceId,
      platform: binding.platform,
      partitionKey: binding.partitionKey
    });

    const partitionSession = session.fromPartition(binding.partitionKey);
    await partitionSession.clearStorageData();
    await partitionSession.clearCache();
    await view.webContents.loadURL(binding.sourceUrl);
    await applyWorkspaceAutofix(view, binding);
  } catch (error) {
    console.warn('[workspace-browser] takeover reset failed', {
      instanceId: binding.instanceId,
      platform: binding.platform,
      error: error instanceof Error ? error.message : String(error)
    });
  }
}

function enforceWorkspaceBrowserPoolLimit(targetInstanceId: string) {
  while (workspaceBrowserViewHandles.size >= WORKSPACE_BROWSER_KEEPALIVE_LIMIT) {
    const evictionCandidate = Array.from(workspaceBrowserViewHandles.values())
      .filter((handle) => handle.binding.instanceId !== targetInstanceId)
      .sort((left, right) => left.lastActivatedAt - right.lastActivatedAt)[0];
    if (!evictionCandidate) {
      break;
    }
    destroyWorkspaceBrowserView(evictionCandidate);
  }
}

function navigateWorkspaceBrowserView(handle: WorkspaceBrowserViewHandle, binding: WorkspaceBrowserBinding) {
  handle.currentUrl = binding.sourceUrl;
  void handle.view.webContents
    .loadURL(binding.sourceUrl)
    .then(() => applyWorkspaceAutofix(handle.view, binding))
    .catch((error) => {
      console.error('[workspace-browser] loadURL failed', {
        instanceId: binding.instanceId,
        platform: binding.platform,
        sourceUrl: binding.sourceUrl,
        error: error instanceof Error ? error.message : String(error)
      });
    });
}

async function ensureWorkspaceBrowserView(binding: WorkspaceBrowserBinding): Promise<WorkspaceBrowserViewHandle> {
  const existingHandle = workspaceBrowserViewHandles.get(binding.instanceId);
  if (existingHandle && !existingHandle.view.webContents.isDestroyed() && existingHandle.binding.partitionKey === binding.partitionKey) {
    existingHandle.binding = binding;
    existingHandle.lastActivatedAt = Date.now();
    const actualUrl = existingHandle.view.webContents.getURL();
    if (existingHandle.currentUrl !== binding.sourceUrl || !actualUrl || actualUrl === 'about:blank') {
      navigateWorkspaceBrowserView(existingHandle, binding);
    }
    return existingHandle;
  }

  if (existingHandle) {
    destroyWorkspaceBrowserView(existingHandle);
  }

  enforceWorkspaceBrowserPoolLimit(binding.instanceId);

  const view = new BrowserView({
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
      backgroundThrottling: false,
      partition: binding.partitionKey
    }
  });

  if (binding.userAgent) {
    view.webContents.setUserAgent(binding.userAgent);
  }

  view.setBackgroundColor('#ffffff');
  view.setAutoResize({
    width: true,
    height: true
  });
  view.webContents.setWindowOpenHandler(({ url }) => {
    void view.webContents.loadURL(url);
    return { action: 'deny' };
  });
  view.webContents.on('did-fail-load', (_event, errorCode, errorDescription, validatedURL, isMainFrame) => {
    if (!isMainFrame) {
      return;
    }
    console.error('[workspace-browser] did-fail-load', {
      instanceId: binding.instanceId,
      platform: binding.platform,
      errorCode,
      errorDescription,
      validatedURL
    });
  });
  view.webContents.on('did-finish-load', () => {
    console.info('[workspace-browser] did-finish-load', {
      instanceId: binding.instanceId,
      platform: binding.platform,
      url: view.webContents.getURL()
    });
    scheduleWorkspaceBrowserViewResyncForInstance(binding.instanceId, [0, 160, 520]);
    setTimeout(() => {
      void maybeResetWorkspaceSessionForTakeover(view, binding);
    }, 1200);
  });
  view.webContents.on('dom-ready', () => {
    void applyWorkspaceAutofix(view, binding);
  });
  view.webContents.on('did-stop-loading', () => {
    void applyWorkspaceAutofix(view, binding);
    scheduleWorkspaceBrowserViewResyncForInstance(binding.instanceId, [0, 180, 620]);
    setTimeout(() => {
      void maybeResetWorkspaceSessionForTakeover(view, binding);
    }, 1200);
  });
  view.webContents.on('console-message', (_event, level, message) => {
    if (!message.includes('[kt3-workspace-autofix]')) {
      return;
    }
    console.info('[workspace-browser] console', {
      instanceId: binding.instanceId,
      platform: binding.platform,
      level,
      message
    });
  });

  const handle: WorkspaceBrowserViewHandle = {
    binding,
    view,
    currentUrl: binding.sourceUrl,
    attached: false,
    lastActivatedAt: Date.now()
  };
  workspaceBrowserViewHandles.set(binding.instanceId, handle);
  navigateWorkspaceBrowserView(handle, binding);

  return handle;
}

async function syncWorkspaceBrowserView(args: {
  requestId: number;
  userId: string;
  visible: boolean;
  platform?: string | null;
  instanceId?: string | null;
  bounds?: WorkspaceBrowserBounds | null;
}) {
  if (!primaryWindow || primaryWindow.isDestroyed()) {
    return;
  }

  const { bounds } = args;
  if (
    !args.visible ||
    !args.instanceId ||
    !bounds ||
    bounds.width < 16 ||
    bounds.height < 16
  ) {
    detachAllWorkspaceBrowserViews();
    return;
  }

  const instance = localPersistenceRuntime.resolvePlatformInstance({
    userId: args.userId,
    instanceId: args.instanceId
  });
  if (!instance || instance.archivedAt) {
    await disposeWorkspaceBrowserViews();
    return;
  }

  const binding = createWorkspaceBrowserBinding({
    userId: args.userId,
    instance
  });
  const nextHandle = await ensureWorkspaceBrowserView(binding);

  if (args.requestId !== latestWorkspaceBrowserStateRequestId) {
    return;
  }

  detachAllWorkspaceBrowserViews(nextHandle.binding.instanceId);

  const actuallyAttached = isWorkspaceBrowserViewActuallyAttached(nextHandle);
  if (!nextHandle.attached || !actuallyAttached) {
    try {
      if (!actuallyAttached) {
        primaryWindow.addBrowserView(nextHandle.view);
      }
      nextHandle.attached = true;
    } catch (error) {
      nextHandle.attached = isWorkspaceBrowserViewActuallyAttached(nextHandle);
      console.warn('[workspace-browser] addBrowserView failed', {
        instanceId: nextHandle.binding.instanceId,
        platform: nextHandle.binding.platform,
        error: error instanceof Error ? error.message : String(error)
      });
    }
  }
  if (!isWorkspaceBrowserViewActuallyAttached(nextHandle)) {
    scheduleWorkspaceBrowserViewResyncForInstance(nextHandle.binding.instanceId, [120, 520, 1200]);
    return;
  }
  primaryWindow.setTopBrowserView(nextHandle.view);
  nextHandle.view.setBounds(bounds);
  nextHandle.lastActivatedAt = Date.now();
  activeWorkspaceBrowserInstanceId = nextHandle.binding.instanceId;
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
    if (isRuntimePlatform(args.platform)) {
      await closeRuntimeWindow(args.platform);
    }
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

  await closeRuntimeWindow(instance.platform);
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
      sandbox: false,
      webviewTag: true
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

  await loadRendererWindow(mainWindow);

  primaryWindow = mainWindow;

  mainWindow.on('closed', () => {
    if (primaryWindow === mainWindow) {
      primaryWindow = null;
    }
    void disposeWorkspaceBrowserViews();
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
    await disposeWorkspaceBrowserViews();
  } catch {
    // best effort
  }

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

function settleLanguagePickerWindow(value: string | null) {
  const currentHandle = languagePickerWindowHandle;
  if (!currentHandle) {
    return;
  }

  if (!currentHandle.settled) {
    currentHandle.settled = true;
    currentHandle.resolve(value);
  }

  if (!currentHandle.window.isDestroyed()) {
    currentHandle.window.close();
  }

  if (languagePickerWindowHandle === currentHandle) {
    languagePickerWindowHandle = null;
  }
}

function settlePlatformPortDialogWindow(value: DesktopPlatformPortDialogResultV1 | null) {
  const currentHandle = platformPortDialogWindowHandle;
  if (!currentHandle) {
    return;
  }

  if (!currentHandle.settled) {
    currentHandle.settled = true;
    currentHandle.resolve(value);
  }

  if (!currentHandle.window.isDestroyed()) {
    currentHandle.window.close();
  }

  if (platformPortDialogWindowHandle === currentHandle) {
    platformPortDialogWindowHandle = null;
  }
}

function closeAnnouncementsPanelWindow() {
  const currentHandle = announcementsPanelWindowHandle;
  if (!currentHandle) {
    return;
  }

  if (!currentHandle.window.isDestroyed()) {
    currentHandle.window.close();
  }

  if (announcementsPanelWindowHandle === currentHandle) {
    announcementsPanelWindowHandle = null;
  }
}

function resizeAnnouncementsPanelWindow(height: number) {
  const currentHandle = announcementsPanelWindowHandle;
  if (!currentHandle || currentHandle.window.isDestroyed()) {
    return;
  }

  const nextHeight = Math.max(120, Math.min(520, Math.ceil(height)));
  const currentBounds = currentHandle.window.getBounds();
  if (currentBounds.height === nextHeight) {
    return;
  }

  currentHandle.window.setBounds({
    ...currentBounds,
    height: nextHeight
  });
}

async function openLanguagePickerWindow(
  args: {
    locale: 'zh-CN' | 'en-US';
    field: 'account' | 'customer' | 'ui';
    selectedValue?: string | null;
  },
  parentWindow?: BrowserWindow | null
) {
  const resolvedParent = parentWindow && !parentWindow.isDestroyed() ? parentWindow : primaryWindow;
  if (!resolvedParent || resolvedParent.isDestroyed()) {
    throw new Error('main_window_unavailable');
  }

  if (languagePickerWindowHandle) {
    settleLanguagePickerWindow(null);
  }

  const isUiLanguagePicker = args.field === 'ui';

  return new Promise<string | null>((resolve) => {
    const modalWindow = new BrowserWindow({
      parent: resolvedParent,
      modal: true,
      show: false,
      frame: false,
      transparent: true,
      roundedCorners: false,
      hasShadow: false,
      resizable: true,
      width: isUiLanguagePicker ? 760 : 980,
      height: isUiLanguagePicker ? 460 : 640,
      minWidth: isUiLanguagePicker ? 680 : 820,
      minHeight: isUiLanguagePicker ? 380 : 520,
      backgroundColor: '#00000000',
      maximizable: false,
      minimizable: false,
      fullscreenable: false,
      title: APP_DISPLAY_NAME,
      webPreferences: {
        preload: resolvePreloadEntry(),
        contextIsolation: true,
        nodeIntegration: false,
        sandbox: false,
        webviewTag: false
      }
    });

    const handle: LanguagePickerWindowHandle = {
      window: modalWindow,
      resolve,
      settled: false
    };
    languagePickerWindowHandle = handle;

    modalWindow.on('closed', () => {
      if (languagePickerWindowHandle === handle) {
        languagePickerWindowHandle = null;
      }
      if (!handle.settled) {
        handle.settled = true;
        resolve(null);
      }
    });

    modalWindow.once('ready-to-show', () => {
      modalWindow.show();
      modalWindow.focus();
    });

    void loadRendererWindow(modalWindow, {
      modal: 'language-picker',
      locale: args.locale,
      field: args.field,
      selected: args.selectedValue?.trim() ?? ''
    }).catch((error) => {
      if (!handle.settled) {
        handle.settled = true;
        resolve(null);
      }
      if (!modalWindow.isDestroyed()) {
        modalWindow.destroy();
      }
      if (languagePickerWindowHandle === handle) {
        languagePickerWindowHandle = null;
      }
      console.error('[language-picker] failed to load modal window', error);
    });
  });
}

async function openAnnouncementsPanelWindow(
  args: { locale: 'zh-CN' | 'en-US' },
  parentWindow?: BrowserWindow | null
) {
  const resolvedParent = parentWindow && !parentWindow.isDestroyed() ? parentWindow : primaryWindow;
  if (!resolvedParent || resolvedParent.isDestroyed()) {
    throw new Error('main_window_unavailable');
  }

  if (announcementsPanelWindowHandle) {
    const sameLocale = announcementsPanelWindowHandle.locale === args.locale;
    closeAnnouncementsPanelWindow();
    if (sameLocale) {
      return;
    }
  }

  const panelWidth = 320;
  const panelHeight = 240;
  const parentBounds = resolvedParent.getBounds();
  const marginRight = 86;
  const marginTop = 72;
  const x = Math.max(parentBounds.x + 12, parentBounds.x + parentBounds.width - panelWidth - marginRight);
  const y = parentBounds.y + marginTop;

  const panelWindow = new BrowserWindow({
    parent: resolvedParent,
    modal: false,
    show: false,
    frame: false,
    transparent: true,
    roundedCorners: false,
    hasShadow: false,
    resizable: false,
    movable: false,
    skipTaskbar: true,
    alwaysOnTop: true,
    focusable: true,
    width: panelWidth,
    height: panelHeight,
    x,
    y,
    backgroundColor: '#00000000',
    maximizable: false,
    minimizable: false,
    fullscreenable: false,
    title: APP_DISPLAY_NAME,
    webPreferences: {
      preload: resolvePreloadEntry(),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
      webviewTag: false
    }
  });

  const handle: AnnouncementsPanelWindowHandle = {
    window: panelWindow,
    locale: args.locale
  };
  announcementsPanelWindowHandle = handle;

  panelWindow.on('blur', () => {
    if (!panelWindow.isDestroyed()) {
      panelWindow.close();
    }
  });

  panelWindow.on('closed', () => {
    if (announcementsPanelWindowHandle === handle) {
      announcementsPanelWindowHandle = null;
    }
  });

  panelWindow.webContents.once('did-finish-load', () => {
    if (!panelWindow.isDestroyed()) {
      panelWindow.show();
      panelWindow.focus();
    }
  });

  void loadRendererWindow(panelWindow, {
    modal: 'announcements-panel',
    locale: args.locale
  }).catch((error) => {
    if (!panelWindow.isDestroyed()) {
      panelWindow.destroy();
    }
    if (announcementsPanelWindowHandle === handle) {
      announcementsPanelWindowHandle = null;
    }
    console.error('[announcements-panel] failed to load panel window', error);
  });
}

async function openPlatformPortDialogWindow(
  payload: DesktopPlatformPortDialogPayloadV1,
  parentWindow?: BrowserWindow | null
) {
  const resolvedParent = parentWindow && !parentWindow.isDestroyed() ? parentWindow : primaryWindow;
  if (!resolvedParent || resolvedParent.isDestroyed()) {
    throw new Error('main_window_unavailable');
  }

  if (platformPortDialogWindowHandle) {
    settlePlatformPortDialogWindow(null);
  }

  return new Promise<DesktopPlatformPortDialogResultV1 | null>((resolve) => {
    const modalWindow = new BrowserWindow({
      parent: resolvedParent,
      modal: true,
      show: false,
      frame: false,
      transparent: true,
      roundedCorners: false,
      hasShadow: false,
      resizable: true,
      width: 920,
      height: 760,
      minWidth: 860,
      minHeight: 620,
      backgroundColor: '#00000000',
      maximizable: false,
      minimizable: false,
      fullscreenable: false,
      title: APP_DISPLAY_NAME,
      webPreferences: {
        preload: resolvePreloadEntry(),
        contextIsolation: true,
        nodeIntegration: false,
        sandbox: false,
        webviewTag: false
      }
    });

    const handle: PlatformPortDialogWindowHandle = {
      window: modalWindow,
      payload,
      resolve,
      settled: false
    };
    platformPortDialogWindowHandle = handle;

    modalWindow.on('closed', () => {
      if (platformPortDialogWindowHandle === handle) {
        platformPortDialogWindowHandle = null;
      }
      if (!handle.settled) {
        handle.settled = true;
        resolve(null);
      }
    });

    modalWindow.once('ready-to-show', () => {
      modalWindow.show();
      modalWindow.focus();
    });

    void loadRendererWindow(modalWindow, {
      modal: 'platform-port-dialog'
    }).catch((error) => {
      if (!handle.settled) {
        handle.settled = true;
        resolve(null);
      }
      if (!modalWindow.isDestroyed()) {
        modalWindow.destroy();
      }
      if (platformPortDialogWindowHandle === handle) {
        platformPortDialogWindowHandle = null;
      }
      console.error('[platform-port-dialog] failed to load modal window', error);
    });
  });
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

ipcMain.handle(
  'kt3-desktop:plugin-resolve-official',
  async (
    _event,
    args?: {
      correlationId?: string;
      overrides?: Partial<RegistryResolveRequestV1>;
    }
  ): Promise<RegistryResolveResponseV1> => {
    const response = await pluginResolutionRuntime.resolveOfficial(args);
    await syncRuntimePluginPlans();
    return response;
  }
);

ipcMain.handle(
  'kt3-desktop:plugin-create-debug-session',
  async (
    _event,
    args: {
      pluginId: string;
      platform?: string;
      reason?: string;
      correlationId?: string;
      workspaceSessionId?: string;
    }
  ): Promise<DebugSessionV1> => {
    const session = await pluginResolutionRuntime.createAndAttachDebugOverride(args);
    await syncRuntimePluginPlans();
    return session;
  }
);

ipcMain.handle(
  'kt3-desktop:plugin-attach-debug-override',
  async (
    _event,
    args: {
      sessionId: string;
      correlationId?: string;
    }
  ): Promise<DebugSessionV1 | undefined> => {
    const session = await pluginResolutionRuntime.attachDebugOverride(args.sessionId, args.correlationId);
    await syncRuntimePluginPlans();
    return session;
  }
);

ipcMain.handle('kt3-desktop:plugin-clear-debug-override', async (): Promise<HostPluginResolutionSnapshot> => {
  pluginResolutionRuntime.clearDebugOverride();
  await syncRuntimePluginPlans();
  return pluginResolutionRuntime.snapshot();
});

ipcMain.handle('kt3-desktop:get-plugin-resolution-snapshot', async (): Promise<HostPluginResolutionSnapshot> => {
  return pluginResolutionRuntime.snapshot();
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

ipcMain.handle('kt3-desktop:set-secondary-nav-width', async (_event, width: number) => {
  return localPersistenceRuntime.setWorkspacePreference({
    userId: authRuntime.snapshot().userId,
    secondaryNavWidth: width
  });
});

ipcMain.handle(
  'kt3-desktop:open-language-picker',
  async (
    event,
    args: {
      locale: 'zh-CN' | 'en-US';
      field: 'account' | 'customer' | 'ui';
      selectedValue?: string | null;
    }
  ) => {
    return openLanguagePickerWindow(args, BrowserWindow.fromWebContents(event.sender));
  }
);

ipcMain.handle(
  'kt3-desktop:open-announcements-panel',
  async (
    event,
    args: {
      locale: 'zh-CN' | 'en-US';
    }
  ) => {
    await openAnnouncementsPanelWindow(args, BrowserWindow.fromWebContents(event.sender));
  }
);

ipcMain.handle('kt3-desktop:resize-announcements-panel', async (_event, args: { height: number }) => {
  resizeAnnouncementsPanelWindow(args.height);
});

ipcMain.handle(
  'kt3-desktop:open-platform-port-dialog',
  async (event, args: DesktopPlatformPortDialogPayloadV1) => {
    return openPlatformPortDialogWindow(args, BrowserWindow.fromWebContents(event.sender));
  }
);

ipcMain.handle('kt3-desktop:get-platform-port-dialog-payload', async () => {
  if (!platformPortDialogWindowHandle) {
    throw new Error('platform_port_dialog_unavailable');
  }
  return platformPortDialogWindowHandle.payload;
});

ipcMain.handle(
  'kt3-desktop:submit-platform-port-dialog',
  async (_event, args: DesktopPlatformPortDialogSubmitArgsV1) => {
    const currentHandle = platformPortDialogWindowHandle;
    if (!currentHandle) {
      throw new Error('platform_port_dialog_unavailable');
    }

    const authSnapshot = authRuntime.snapshot();
    if (authSnapshot.status !== 'authenticated' || !authSnapshot.userId) {
      throw new Error('auth_required');
    }

    let localPersistence;
    let selectedPlatform: string | null = currentHandle.payload.dialog.platformId;
    let selectedInstanceId: string | null = null;

    if (currentHandle.payload.dialog.type === 'create') {
      await localPersistenceRuntime.createPlatformInstance({
        userId: authSnapshot.userId,
        platform: currentHandle.payload.dialog.platformId,
        displayName: args.draft.displayName,
        remarkColor: args.draft.remarkColor,
        accountLanguage: args.draft.accountLanguage || null,
        customerLanguage: args.draft.customerLanguage || null,
        sourceUrl: args.draft.sourceUrl.trim() || null,
        proxyMode: args.draft.proxyMode,
        userAgent: args.draft.userAgent.trim() || null,
        timezone: args.draft.timezone || null,
        geoLocation: args.draft.geoLocation.trim() || null,
        status: 'initialized'
      });
      localPersistence = await localPersistenceRuntime.snapshot();
      const createdInstance = [...localPersistence.instances]
        .filter((instance) => instance.platform === currentHandle.payload.dialog.platformId && !instance.archivedAt)
        .sort((left, right) => left.sortOrder - right.sortOrder)
        .at(-1);
      selectedInstanceId = createdInstance?.instanceId ?? null;
    } else if (currentHandle.payload.dialog.type === 'edit') {
      localPersistence = await localPersistenceRuntime.updatePlatformInstance({
        userId: authSnapshot.userId,
        instanceId: currentHandle.payload.dialog.instanceId!,
        displayName: args.draft.displayName,
        remarkColor: args.draft.remarkColor,
        accountLanguage: args.draft.accountLanguage || null,
        customerLanguage: args.draft.customerLanguage || null,
        sourceUrl: args.draft.sourceUrl.trim() || null,
        proxyMode: args.draft.proxyMode,
        userAgent: args.draft.userAgent.trim() || null,
        timezone: args.draft.timezone || null,
        geoLocation: args.draft.geoLocation.trim() || null
      });
      const activeHandle = Array.from(runtimeWindowHandles.values()).find(
        (handle) => handle.binding.instanceId === currentHandle.payload.dialog.instanceId
      );
      if (activeHandle) {
        await closeRuntimeWindow(activeHandle.binding.platform);
      }
      const workspaceHandle = workspaceBrowserViewHandles.get(currentHandle.payload.dialog.instanceId!);
      if (workspaceHandle) {
        destroyWorkspaceBrowserView(workspaceHandle);
      }
      selectedInstanceId = currentHandle.payload.dialog.instanceId ?? null;
    } else {
      const activeHandle = Array.from(runtimeWindowHandles.values()).find(
        (handle) => handle.binding.instanceId === currentHandle.payload.dialog.instanceId
      );
      if (activeHandle) {
        await closeRuntimeWindow(activeHandle.binding.platform);
      }
      const workspaceHandle = workspaceBrowserViewHandles.get(currentHandle.payload.dialog.instanceId!);
      if (workspaceHandle) {
        destroyWorkspaceBrowserView(workspaceHandle);
      }
      localPersistence = await localPersistenceRuntime.archivePlatformInstance({
        userId: authSnapshot.userId,
        instanceId: currentHandle.payload.dialog.instanceId!
      });
      selectedInstanceId = null;
    }

    settlePlatformPortDialogWindow({
      localPersistence,
      selectedSection: 'platform',
      selectedPlatform,
      selectedInstanceId
    });
  }
);

ipcMain.handle('kt3-desktop:cancel-platform-port-dialog', async () => {
  settlePlatformPortDialogWindow(null);
});

ipcMain.handle('kt3-desktop:submit-language-picker', async (_event, args: { value: string }) => {
  settleLanguagePickerWindow(args.value);
});

ipcMain.handle('kt3-desktop:cancel-language-picker', async () => {
  settleLanguagePickerWindow(null);
});

ipcMain.handle(
  'kt3-desktop:create-platform-instance',
  async (
    _event,
    args: {
      platform: string;
      displayName?: string;
      navVisible?: boolean;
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
      navVisible: args.navVisible,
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
      cachedAvatarUrl?: string | null;
      cachedDisplayName?: string | null;
      cachedUid?: string | null;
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
      cachedAvatarUrl: args.cachedAvatarUrl,
      cachedDisplayName: args.cachedDisplayName,
      cachedUid: args.cachedUid,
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
      await closeRuntimeWindow(activeHandle.binding.platform);
    }
    const workspaceHandle = workspaceBrowserViewHandles.get(args.instanceId);
    if (workspaceHandle) {
      destroyWorkspaceBrowserView(workspaceHandle);
    }

    return snapshot;
  }
);

ipcMain.handle(
  'kt3-desktop:set-platform-instance-nav-visibility',
  async (_event, args: { instanceId: string; navVisible: boolean }) => {
    const authSnapshot = authRuntime.snapshot();
    if (authSnapshot.status !== 'authenticated' || !authSnapshot.userId) {
      throw new Error('auth_required');
    }

    return localPersistenceRuntime.setPlatformInstanceNavVisibility({
      userId: authSnapshot.userId,
      instanceId: args.instanceId,
      navVisible: args.navVisible
    });
  }
);

ipcMain.handle('kt3-desktop:release-platform-instance', async (_event, args: { instanceId: string }) => {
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
  const workspaceHandle = workspaceBrowserViewHandles.get(args.instanceId);
  if (workspaceHandle) {
    destroyWorkspaceBrowserView(workspaceHandle);
  }

  return localPersistenceRuntime.releasePlatformInstance({
    userId: authSnapshot.userId,
    instanceId: args.instanceId
  });
});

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
  const workspaceHandle = workspaceBrowserViewHandles.get(args.instanceId);
  if (workspaceHandle) {
    destroyWorkspaceBrowserView(workspaceHandle);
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

ipcMain.handle(
  'kt3-desktop:refresh-platform-instance',
  async (_event, args: { platform: string; instanceId: string }) => {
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

    const workspaceHandle = workspaceBrowserViewHandles.get(args.instanceId);
    if (workspaceHandle) {
      destroyWorkspaceBrowserView(workspaceHandle);
    }

    return activatePlatformRuntimeInstance({
      userId: authSnapshot.userId,
      platform: args.platform,
      instanceId: args.instanceId
    });
  }
);

ipcMain.handle(
  'kt3-desktop:set-workspace-browser-state',
  async (
    _event,
    args: {
      requestId: number;
      visible: boolean;
      platform?: string | null;
      instanceId?: string | null;
      bounds?: WorkspaceBrowserBounds | null;
    }
  ) => {
    const authSnapshot = authRuntime.snapshot();
    if (authSnapshot.status !== 'authenticated' || !authSnapshot.userId) {
      latestWorkspaceBrowserDesiredState = null;
      clearWorkspaceBrowserRetryTimers();
      await disposeWorkspaceBrowserViews();
      return;
    }

    if (args.requestId < latestWorkspaceBrowserStateRequestId) {
      return;
    }
    latestWorkspaceBrowserStateRequestId = args.requestId;
    latestWorkspaceBrowserDesiredState = {
      requestId: args.requestId,
      userId: authSnapshot.userId,
      visible: args.visible,
      platform: args.platform,
      instanceId: args.instanceId ?? null,
      bounds: args.bounds ?? null
    };

    if (!args.visible || !args.instanceId || !args.bounds) {
      clearWorkspaceBrowserRetryTimers();
    } else {
      scheduleWorkspaceBrowserViewRetry(latestWorkspaceBrowserDesiredState);
    }

    await syncWorkspaceBrowserView({
      requestId: args.requestId,
      userId: authSnapshot.userId,
      visible: args.visible,
      platform: args.platform,
      instanceId: args.instanceId ?? null,
      bounds: args.bounds ?? null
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
  await disposeWorkspaceBrowserViews();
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
