import type { ModuleDescriptor, ModuleHost, ModuleRuntimeHandle } from '@kt4/module-host';
import { createModuleHostSkeleton } from '@kt4/module-host';
import type { PluginHost, PluginLoadPlan, PluginRuntimeHandle } from '@kt4/plugin-host';
import { createPluginHostSkeleton } from '@kt4/plugin-host';
import type { DebugAgent, RuntimeSnapshot } from '@kt4/debug-agent';
import { createDebugAgentSkeleton } from '@kt4/debug-agent';
import type { ConversationPipeline, ConversationPipelineSnapshot } from '@kt4/conversation-pipeline';
import { createConversationPipelineSkeleton } from '@kt4/conversation-pipeline';
import type { PrivateModeSnapshot } from '@kt4/private-mode';
import type { ProxyAssignmentMode } from '@kt4/proxy';
import type {
  ConversationCheckpointSnapshotV1,
  ConversationDedupeSnapshotV1,
  DesktopAuthSnapshotV1,
  DesktopResourceSnapshotV1,
  DesktopResourceStatusBarSnapshotV1,
  HostOsV1,
  DesktopLocalPersistenceSnapshotV1,
  Kt4EntitlementSnapshotV1,
  PluginActivationPolicyV1,
  PluginAuthStateV1,
  PluginRuntimeStateSnapshotV1,
  PlatformRuntimeInjectionSnapshotV1,
  ReleaseChannelV1,
  RuntimeModeV1,
  TelegramConversationSnapshotV1,
  TranslationModeV1
} from '@kt4/contracts';
import type { TranslationMeteringTotals, TranslationProviderId } from '@kt4/translation';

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
  status?: 'unknown' | 'ready' | 'unavailable' | 'incompatible';
  capabilities?: string[];
  requiredCapabilities?: string[];
  missingCapabilities?: string[];
  lastCheckedAt?: string;
  lastError?: string;
}

export interface HostTranslationSnapshot {
  selectedPrimaryProvider: TranslationProviderId;
  remoteFallbackProvider?: TranslationProviderId;
  remoteFallbackEnabled: boolean;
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
  lastFailureReason?: string;
  lastAttemptFailures?: {
    provider: TranslationProviderId;
    attempt: number;
    reason: string;
  }[];
  meteringTotals: TranslationMeteringTotals;
}

export interface HostProxySnapshot {
  mode: ProxyAssignmentMode;
  selectedNodeId?: string | null;
  candidateNodeIds: string[];
}

export interface HostEntitlementSnapshot {
  status: 'idle' | 'ready' | 'failed';
  resource?: DesktopResourceSnapshotV1;
  statusBar?: DesktopResourceStatusBarSnapshotV1;
  snapshot?: Kt4EntitlementSnapshotV1;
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
  getPluginExecutionSnapshot?: () => Promise<HostPluginExecutionSnapshot | undefined>;
  getPluginObservedSnapshot?: () => Promise<HostPluginObservedSnapshot | undefined>;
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

export interface HostPluginResolutionRequestSnapshot {
  requestedAt?: string;
  desktopVersion: string;
  pluginApiVersion: string;
  releaseChannel: ReleaseChannelV1;
  runtimeMode: RuntimeModeV1;
  platforms: string[];
  electronVersion?: string;
  os?: HostOsV1;
  arch?: string;
  deviceId?: string;
  userId?: string;
  workspaceSessionId?: string;
}

export interface HostPluginResolutionSnapshot {
  status: 'idle' | 'ready' | 'failed';
  update?: {
    phase:
      | 'idle'
      | 'checking'
      | 'downloading'
      | 'verifying'
      | 'ready_to_apply'
      | 'applying'
      | 'reinjecting'
      | 'succeeded'
      | 'failed'
      | 'rollback_pending'
      | 'rolled_back'
      | 'interrupted';
    inFlight: boolean;
    pendingUpdateCount: number;
    rollbackAvailable: boolean;
    lastCorrelationId?: string;
    startedAt?: string;
    checkedAt?: string;
    readyAt?: string;
    appliedAt?: string;
    rolledBackAt?: string;
    lastError?: string;
    lastResult?: string;
  };
  official: {
    status: 'idle' | 'resolving' | 'ready' | 'failed';
    inFlight: boolean;
    lastCorrelationId?: string;
    lastRequest?: HostPluginResolutionRequestSnapshot;
    resolvedAt?: string;
    expiresAt?: string;
    pluginCount: number;
    revokedPluginCount: number;
    artifactStatus?: 'idle' | 'preparing' | 'ready' | 'partial' | 'failed';
    preparedPluginCount?: number;
    failedPluginCount?: number;
    runtimeStateReportedAt?: string;
    runtimeStateLastError?: string;
    failedPlugins?: Array<{
      pluginId: string;
      version: string;
      platform: string;
      reason: string;
    }>;
    lastError?: string;
  };
  debug: {
    status: 'idle' | 'attaching' | 'attached' | 'expired' | 'failed';
    inFlight: boolean;
    lastCorrelationId?: string;
    requestedAt?: string;
    requestedSessionId?: string;
    sessionId?: string;
    pluginId?: string;
    platform?: string;
    workspaceSessionId?: string;
    expiresAt?: string;
    priority?: number;
    artifactStatus?: 'idle' | 'preparing' | 'ready' | 'failed';
    artifactPreparedAt?: string;
    runtimeBytes?: number;
    stylesBytes?: number;
    lastError?: string;
  };
  effective: {
    pluginCount: number;
    overrideCount: number;
    revokedPluginCount: number;
    plugins: HostPluginResolutionSourceSnapshot[];
  };
}

export interface HostPluginExecutionPlanSnapshot {
  pluginId: string;
  platform: string;
  targetPlatform: string;
  source: 'registry' | 'debug-override' | 'local-fallback';
  activationPolicy: PluginActivationPolicyV1;
  resolution: 'resolved' | 'fallback-root' | 'fallback-dependency';
}

export interface HostPluginExecutionIssueSnapshot {
  pluginId: string;
  targetPlatform: string;
  reason:
    | 'missing-local-implementation'
    | 'missing-dependency'
    | 'unsupported-runtime-mode'
    | 'artifact-prepare-failed'
    | 'artifact-missing-runtime'
    | 'artifact-invalid-entry'
    | 'artifact-evaluation-failed'
    | 'artifact-bootstrap-failed';
  dependencyId?: string;
  expectedSource?: 'registry' | 'debug-override' | 'local-fallback';
  expectedPluginId?: string;
}

export interface HostPluginExecutionPlatformSnapshot {
  targetPlatform: string;
  status: 'resolved' | 'fallback' | 'degraded' | 'missing';
  detail:
    | 'resolved-registry'
    | 'resolved-debug-override'
    | 'fallback-local-root'
    | 'degraded-artifact-prepare-failed'
    | 'degraded-artifact-missing-runtime'
    | 'degraded-artifact-invalid-entry'
    | 'degraded-artifact-evaluation-failed'
    | 'degraded-artifact-bootstrap-failed'
    | 'degraded-missing-local-implementation'
    | 'degraded-missing-dependency'
    | 'degraded-unsupported-runtime-mode'
    | 'degraded-mixed'
    | 'missing-root';
  pluginId?: string;
  source?: 'registry' | 'debug-override' | 'local-fallback';
  resolution?: 'resolved' | 'fallback-root' | 'fallback-dependency';
  issueCount: number;
  issueReasons: HostPluginExecutionIssueSnapshot['reason'][];
  expectedSource?: 'registry' | 'debug-override' | 'local-fallback';
  expectedPluginId?: string;
  loadedStatus: 'not-loaded' | 'partial' | 'loaded';
  loadedHandleCount: number;
  loadedPluginIds: string[];
  loadedExecutionPaths: PluginRuntimeHandle['executionPath'][];
  loadedArtifactFailureReasons: Array<NonNullable<PluginRuntimeHandle['artifactExecutionFailureReason']>>;
  loadedArtifactErrors: string[];
}

export interface HostPluginExecutionSnapshot {
  status: 'idle' | 'ready' | 'degraded';
  builtAt?: string;
  planCount: number;
  fallbackCount: number;
  issueCount: number;
  platforms: HostPluginExecutionPlatformSnapshot[];
  plans: HostPluginExecutionPlanSnapshot[];
  issues: HostPluginExecutionIssueSnapshot[];
}

export interface HostPluginObservedIdentitySnapshot {
  accountId: string;
  uid?: string;
  displayName?: string;
  avatarUrl?: string;
  avatarAssetId?: string;
  avatarSha256?: string;
  avatarUploadedAt?: string;
  fetchedAt?: string;
  username?: string;
  phone?: string;
}

export interface HostPluginObservedInputReadySnapshot {
  selector?: string;
  inputKind?: string;
}

export interface HostPluginObservedSignalSnapshot {
  source: 'transport' | 'dom' | 'runtime';
  confidence?: number;
  sourceRuleIds?: string[];
  sourceSignals?: string[];
  observedAt?: string;
}

export interface HostPluginObservedPlatformSnapshot {
  targetPlatform: string;
  accountId?: string;
  authState?: PluginAuthStateV1;
  conversationId?: string;
  activeConversationId?: string;
  unreadCount?: number;
  isReady?: boolean;
  identity?: HostPluginObservedIdentitySnapshot;
  currentConversation?: TelegramConversationSnapshotV1;
  inputReady?: HostPluginObservedInputReadySnapshot;
  runtimeState?: PluginRuntimeStateSnapshotV1;
  authObservation?: HostPluginObservedSignalSnapshot;
  identityObservation?: HostPluginObservedSignalSnapshot;
  conversationObservation?: HostPluginObservedSignalSnapshot;
  inputObservation?: HostPluginObservedSignalSnapshot;
  updatedAt?: string;
}

export interface HostPluginObservedSnapshot {
  platforms: HostPluginObservedPlatformSnapshot[];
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
  pluginExecution?: HostPluginExecutionSnapshot;
  pluginObserved?: HostPluginObservedSnapshot;
  conversationPipeline: HostConversationPipelineSnapshot;
}

export interface HostRuntime {
  context: HostRuntimeContext;
  start(): Promise<void>;
  stop(): Promise<void>;
  replacePlugins(plans: PluginLoadPlan[]): Promise<void>;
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

  async function replacePluginHandles(plans: PluginLoadPlan[]) {
    for (const handle of [...pluginHandles].reverse()) {
      await pluginHost.unload(handle);
    }
    pluginHandles = [];

    for (const plan of plans) {
      pluginHandles.push(await pluginHost.load(plan));
    }
  }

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

      await replacePluginHandles(bootstrap.plugins ?? []);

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
    async replacePlugins(plans) {
      if (!started) {
        return;
      }

      await replacePluginHandles(plans);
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
        pluginExecution: await bootstrap.getPluginExecutionSnapshot?.(),
        pluginObserved: await bootstrap.getPluginObservedSnapshot?.(),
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
