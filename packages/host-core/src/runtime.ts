import type { ModuleDescriptor, ModuleHost, ModuleRuntimeHandle } from '@kt3/module-host';
import { createModuleHostSkeleton } from '@kt3/module-host';
import type { PluginHost, PluginLoadPlan, PluginRuntimeHandle } from '@kt3/plugin-host';
import { createPluginHostSkeleton } from '@kt3/plugin-host';
import type { DebugAgent, RuntimeSnapshot } from '@kt3/debug-agent';
import { createDebugAgentSkeleton } from '@kt3/debug-agent';
import type { ConversationPipeline, ConversationPipelineSnapshot } from '@kt3/conversation-pipeline';
import { createConversationPipelineSkeleton } from '@kt3/conversation-pipeline';
import type { PrivateModeSnapshot } from '@kt3/private-mode';
import type { ProxyAssignmentMode } from '@kt3/proxy';
import type {
  ConversationCheckpointSnapshotV1,
  ConversationDedupeSnapshotV1,
  DesktopAuthSnapshotV1,
  DesktopLocalPersistenceSnapshotV1,
  Kt3EntitlementSnapshotV1,
  PluginActivationPolicyV1,
  PlatformRuntimeInjectionSnapshotV1,
  TranslationModeV1
} from '@kt3/contracts';
import type { TranslationMeteringTotals, TranslationProviderId } from '@kt3/translation';

export interface HostIdentity {
  appName: string;
  appVersion: string;
  deviceId: string;
}

export interface HostBootstrapOptions {
  mode: 'development' | 'production' | 'test';
  runtimeMode: 'official' | 'private';
}

export interface HostRuntimeContext {
  identity: HostIdentity;
  options: HostBootstrapOptions;
}

export interface HostServiceEndpoint {
  serviceName: string;
  baseUrl: string;
}

export interface HostTranslationSnapshot {
  defaultProvider: TranslationProviderId;
  fallbackChain: TranslationProviderId[];
  modeProviders: Partial<Record<TranslationModeV1, TranslationProviderId>>;
  availableProviders: TranslationProviderId[];
  lastRequestId?: string;
  lastResolvedProvider?: TranslationProviderId;
  lastTranslatedText?: string;
  lastReplySuggestionCount?: number;
  lastMode?: TranslationModeV1;
  lastContextUsed?: boolean;
  meteringTotals: TranslationMeteringTotals;
}

export interface HostProxySnapshot {
  mode: ProxyAssignmentMode;
  selectedNodeId?: string | null;
  candidateNodeIds: string[];
}

export interface HostEntitlementSnapshot {
  status: 'idle' | 'ready' | 'failed';
  snapshot?: Kt3EntitlementSnapshotV1;
  lastSyncAt?: string;
  lastError?: string;
}

export interface HostLocalPersistenceSnapshot extends DesktopLocalPersistenceSnapshotV1 {}

export interface HostConversationPipelineSnapshot {
  attached: boolean;
  sendGateDefaultMode: 'assist' | 'warn' | 'strict';
  eventCount: number;
  checkpointCount: number;
  lastEventType?: string;
  lastConversationId?: string;
  lastCheckpoint?: ConversationCheckpointSnapshotV1;
  dedupe: ConversationDedupeSnapshotV1;
}

export interface HostRuntimeBootstrap {
  modules?: ModuleDescriptor[];
  plugins?: PluginLoadPlan[];
  getAuthSnapshot?: () => Promise<DesktopAuthSnapshotV1 | undefined>;
  translation?: HostTranslationSnapshot;
  getTranslationSnapshot?: () => HostTranslationSnapshot | undefined;
  proxy?: HostProxySnapshot;
  runtimeInjections?: PlatformRuntimeInjectionSnapshotV1[];
  getRuntimeInjections?: () => PlatformRuntimeInjectionSnapshotV1[] | undefined;
  services?: HostServiceEndpoint[];
  getEntitlementSnapshot?: () => Promise<HostEntitlementSnapshot | undefined>;
  getLocalPersistenceSnapshot?: () => Promise<HostLocalPersistenceSnapshot | undefined>;
  getPrivateSyncSnapshot?: () => Promise<HostPrivateSyncSnapshot | undefined>;
  getPrivateModeSnapshot?: () => Promise<HostPrivateModeSnapshot | undefined>;
  getPluginResolutionSnapshot?: () => Promise<HostPluginResolutionSnapshot | undefined>;
}

export interface HostPrivateSyncSnapshot {
  status: 'idle' | 'success' | 'failed';
  lastBatchSize: number;
  acceptedCount?: number;
  rejectedCount?: number;
  lastError?: string;
}

export interface HostPrivateModeSnapshot extends PrivateModeSnapshot {}

export interface HostPluginResolutionSourceSnapshot {
  pluginId: string;
  platform: string;
  version: string;
  source: 'registry' | 'debug-override';
  activationPolicy: PluginActivationPolicyV1;
  priority?: number;
}

export interface HostPluginResolutionSnapshot {
  status: 'idle' | 'ready' | 'failed';
  official: {
    lastCorrelationId?: string;
    resolvedAt?: string;
    expiresAt?: string;
    pluginCount: number;
    revokedPluginCount: number;
    lastError?: string;
  };
  debug: {
    status: 'idle' | 'attached' | 'expired' | 'failed';
    lastCorrelationId?: string;
    sessionId?: string;
    pluginId?: string;
    platform?: string;
    expiresAt?: string;
    priority?: number;
    lastError?: string;
  };
  effective: {
    pluginCount: number;
    overrideCount: number;
    revokedPluginCount: number;
    plugins: HostPluginResolutionSourceSnapshot[];
  };
}

export interface HostRuntimeSnapshot {
  identity: HostIdentity;
  options: HostBootstrapOptions;
  auth?: DesktopAuthSnapshotV1;
  entitlement?: HostEntitlementSnapshot;
  localPersistence?: HostLocalPersistenceSnapshot;
  services: HostServiceEndpoint[];
  modules: ModuleRuntimeHandle[];
  plugins: PluginRuntimeHandle[];
  debug: RuntimeSnapshot;
  translation?: HostTranslationSnapshot;
  proxy?: HostProxySnapshot;
  runtimeInjections?: PlatformRuntimeInjectionSnapshotV1[];
  privateSync?: HostPrivateSyncSnapshot;
  privateMode?: HostPrivateModeSnapshot;
  pluginResolution?: HostPluginResolutionSnapshot;
  conversationPipeline: HostConversationPipelineSnapshot;
}

export interface HostRuntime {
  context: HostRuntimeContext;
  start(): Promise<void>;
  stop(): Promise<void>;
  snapshot(): Promise<HostRuntimeSnapshot>;
}

export interface HostRuntimeDependencies {
  moduleHost?: ModuleHost;
  pluginHost?: PluginHost;
  debugAgent?: DebugAgent;
  conversationPipeline?: ConversationPipeline;
}

export function createHostRuntimeSkeleton(
  context: HostRuntimeContext,
  bootstrap: HostRuntimeBootstrap = {},
  dependencies: HostRuntimeDependencies = {}
): HostRuntime {
  const moduleHost = dependencies.moduleHost ?? createModuleHostSkeleton();
  const pluginHost = dependencies.pluginHost ?? createPluginHostSkeleton();
  const debugAgent = dependencies.debugAgent ?? createDebugAgentSkeleton();
  const conversationPipeline = dependencies.conversationPipeline ?? createConversationPipelineSkeleton();

  let started = false;
  let moduleHandles: ModuleRuntimeHandle[] = [];
  let pluginHandles: PluginRuntimeHandle[] = [];

  return {
    context,
    async start() {
      if (started) {
        return;
      }

      moduleHandles = [];
      for (const descriptor of bootstrap.modules ?? []) {
        moduleHandles.push(await moduleHost.register(descriptor));
      }

      pluginHandles = [];
      for (const plan of bootstrap.plugins ?? []) {
        pluginHandles.push(await pluginHost.load(plan));
      }

      started = true;
      return;
    },
    async stop() {
      if (!started) {
        return;
      }

      for (const handle of [...pluginHandles].reverse()) {
        await pluginHost.unload(handle);
      }
      pluginHandles = [];

      for (const handle of [...moduleHandles].reverse()) {
        await moduleHost.unload(handle.moduleId);
      }
      moduleHandles = [];

      started = false;
      return;
    },
    async snapshot() {
      const debug = await debugAgent.snapshot();
      const pipelineSnapshot: ConversationPipelineSnapshot = await conversationPipeline.snapshot();

      return {
        identity: context.identity,
        options: context.options,
        auth: await bootstrap.getAuthSnapshot?.(),
        entitlement: await bootstrap.getEntitlementSnapshot?.(),
        localPersistence: await bootstrap.getLocalPersistenceSnapshot?.(),
        services: bootstrap.services ?? [],
        modules: moduleHandles,
        plugins: pluginHandles,
        debug,
        translation: bootstrap.getTranslationSnapshot?.() ?? bootstrap.translation,
        proxy: bootstrap.proxy,
        runtimeInjections: bootstrap.getRuntimeInjections?.() ?? bootstrap.runtimeInjections,
        privateSync: await bootstrap.getPrivateSyncSnapshot?.(),
        privateMode: await bootstrap.getPrivateModeSnapshot?.(),
        pluginResolution: await bootstrap.getPluginResolutionSnapshot?.(),
        conversationPipeline: {
          attached: Boolean(conversationPipeline),
          sendGateDefaultMode: pipelineSnapshot.lastDecision?.mode ?? 'assist',
          eventCount: pipelineSnapshot.eventCount,
          checkpointCount: pipelineSnapshot.checkpointCount,
          lastEventType: pipelineSnapshot.lastEvent?.eventType,
          lastConversationId: pipelineSnapshot.lastEvent?.conversationId,
          lastCheckpoint: pipelineSnapshot.lastCheckpoint,
          dedupe: pipelineSnapshot.dedupe
        }
      };
    }
  };
}
