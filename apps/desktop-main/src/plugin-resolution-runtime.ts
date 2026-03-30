import type { PluginControlClient, RegistryClient } from '@kt3/communication';
import type {
  DebugPluginOverrideV1,
  DebugSessionV1,
  DesktopAuthSnapshotV1,
  HostOsV1,
  RegistryResolveRequestV1,
  RegistryResolveResponseV1,
  ResolvedPluginV1,
  RuntimeModeV1
} from '@kt3/contracts';
import type { HostPluginResolutionSnapshot } from '@kt3/host-core';

interface PluginResolutionRuntimeOptions {
  registryClient: RegistryClient;
  pluginControlClient: PluginControlClient;
  desktopVersion: string;
  pluginApiVersion: string;
  releaseChannel: 'stable' | 'beta' | 'alpha' | 'debug';
  runtimeMode: RuntimeModeV1;
  getAuthSnapshot: () => DesktopAuthSnapshotV1;
  getPlatforms?: () => string[];
  getWorkspaceSessionId?: () => string | undefined;
}

interface ResolveOfficialArgs {
  correlationId?: string;
  overrides?: Partial<RegistryResolveRequestV1>;
}

export interface PluginResolutionRuntime {
  resolveOfficial(args?: ResolveOfficialArgs): Promise<RegistryResolveResponseV1>;
  attachDebugOverride(sessionId: string, correlationId?: string): Promise<DebugSessionV1 | undefined>;
  clearDebugOverride(): void;
  getEffectivePlugins(): ResolvedPluginV1[];
  snapshot(): HostPluginResolutionSnapshot;
}

function mapHostOs(platform: NodeJS.Platform): HostOsV1 {
  if (platform === 'darwin') {
    return 'macos';
  }
  if (platform === 'win32') {
    return 'windows';
  }
  return 'linux';
}

function buildCorrelationId(prefix: string) {
  return `${prefix}-${Date.now()}`;
}

function isDebugOverrideExpired(session?: DebugSessionV1) {
  if (!session?.override?.expiresAt) {
    return false;
  }
  return Date.parse(session.override.expiresAt) <= Date.now();
}

function buildIntegrityFromOverride(override: DebugPluginOverrideV1) {
  const assets = override.artifacts.reduce<Record<string, string>>((result, artifact) => {
    if (artifact.kind === 'asset') {
      result[artifact.url] = artifact.checksum;
    }
    return result;
  }, {});

  return {
    runtime: override.manifest.checksums.runtime,
    styles: override.manifest.checksums.styles,
    assets: Object.keys(assets).length > 0 ? assets : undefined
  };
}

function buildResolvedPluginFromOverride(session: DebugSessionV1, override: DebugPluginOverrideV1): ResolvedPluginV1 {
  return {
    pluginId: override.manifest.pluginId,
    platform: session.target.platform ?? override.manifest.platform,
    version: override.manifest.version,
    manifest: override.manifest,
    artifacts: override.artifacts,
    integrity: buildIntegrityFromOverride(override),
    activationPolicy: override.activationPolicy,
    priority: override.priority,
    responsePatch: override.responsePatch,
    updateAction: 'upgrade'
  };
}

export function createPluginResolutionRuntime(options: PluginResolutionRuntimeOptions): PluginResolutionRuntime {
  let lastOfficialRequest: RegistryResolveRequestV1 | undefined;
  let lastOfficialResponse: RegistryResolveResponseV1 | undefined;
  let lastOfficialCorrelationId: string | undefined;
  let lastOfficialError: string | undefined;

  let debugSession: DebugSessionV1 | undefined;
  let lastDebugCorrelationId: string | undefined;
  let lastDebugError: string | undefined;

  function buildResolveRequest(overrides: Partial<RegistryResolveRequestV1> = {}): RegistryResolveRequestV1 {
    const authSnapshot = options.getAuthSnapshot();

    return {
      desktopVersion: options.desktopVersion,
      pluginApiVersion: options.pluginApiVersion,
      releaseChannel: options.releaseChannel,
      runtimeMode: options.runtimeMode,
      platforms: options.getPlatforms?.() ?? ['telegram', 'whatsapp', 'line'],
      electronVersion: process.versions.electron,
      os: mapHostOs(process.platform),
      arch: process.arch,
      deviceId: authSnapshot.deviceId,
      userId: authSnapshot.userId,
      workspaceSessionId: options.getWorkspaceSessionId?.(),
      ...overrides
    };
  }

  function getActiveDebugSession() {
    if (!debugSession || debugSession.status !== 'active' || !debugSession.override) {
      return undefined;
    }
    if (isDebugOverrideExpired(debugSession)) {
      return undefined;
    }
    return debugSession;
  }

  function getEffectivePlugins() {
    const revokedPluginIds = new Set(lastOfficialResponse?.revokedPlugins ?? []);
    const merged = new Map<string, ResolvedPluginV1>();

    for (const plugin of lastOfficialResponse?.plugins ?? []) {
      if (!revokedPluginIds.has(plugin.pluginId)) {
        merged.set(plugin.pluginId, plugin);
      }
    }

    const activeDebugSession = getActiveDebugSession();
    if (activeDebugSession?.override) {
      const overridePlugin = buildResolvedPluginFromOverride(activeDebugSession, activeDebugSession.override);
      merged.set(overridePlugin.pluginId, overridePlugin);
    }

    return Array.from(merged.values()).sort((left, right) => (right.priority ?? 0) - (left.priority ?? 0));
  }

  return {
    async resolveOfficial(args = {}) {
      const correlationId = args.correlationId ?? buildCorrelationId('plugin-resolve');
      lastOfficialCorrelationId = correlationId;
      lastOfficialRequest = buildResolveRequest(args.overrides);
      lastOfficialError = undefined;

      try {
        const response = await options.registryClient.resolve(lastOfficialRequest, correlationId);
        lastOfficialResponse = response;
        return response;
      } catch (error) {
        lastOfficialError = error instanceof Error ? error.message : 'plugin_registry_resolve_failed';
        throw error;
      }
    },
    async attachDebugOverride(sessionId, correlationId = buildCorrelationId('plugin-debug')) {
      lastDebugCorrelationId = correlationId;
      lastDebugError = undefined;

      try {
        const session = await options.pluginControlClient.getDebugSession(sessionId, correlationId);
        debugSession = session;
        return session;
      } catch (error) {
        lastDebugError = error instanceof Error ? error.message : 'plugin_debug_session_fetch_failed';
        throw error;
      }
    },
    clearDebugOverride() {
      debugSession = undefined;
      lastDebugCorrelationId = undefined;
      lastDebugError = undefined;
    },
    getEffectivePlugins,
    snapshot() {
      const effectivePlugins = getEffectivePlugins();
      const activeDebugSession = getActiveDebugSession();
      const revokedPluginCount = lastOfficialResponse?.revokedPlugins?.length ?? 0;

      return {
        status: lastOfficialError ? 'failed' : lastOfficialResponse ? 'ready' : 'idle',
        official: {
          lastCorrelationId: lastOfficialCorrelationId,
          resolvedAt: lastOfficialResponse?.resolvedAt,
          expiresAt: lastOfficialResponse?.expiresAt,
          pluginCount: lastOfficialResponse?.plugins.length ?? 0,
          revokedPluginCount,
          lastError: lastOfficialError
        },
        debug: {
          status: debugSession
            ? isDebugOverrideExpired(debugSession)
              ? 'expired'
              : debugSession.status === 'failed'
                ? 'failed'
                : activeDebugSession
                  ? 'attached'
                  : 'idle'
            : 'idle',
          lastCorrelationId: lastDebugCorrelationId,
          sessionId: debugSession?.sessionId,
          pluginId: debugSession?.target.pluginId,
          platform: debugSession?.target.platform,
          expiresAt: debugSession?.override?.expiresAt,
          priority: debugSession?.override?.priority,
          lastError: lastDebugError
        },
        effective: {
          pluginCount: effectivePlugins.length,
          overrideCount: activeDebugSession?.override ? 1 : 0,
          revokedPluginCount,
          plugins: effectivePlugins.map((plugin) => ({
            pluginId: plugin.pluginId,
            platform: plugin.platform,
            version: plugin.version,
            source:
              activeDebugSession?.override && plugin.pluginId === activeDebugSession.override.manifest.pluginId
                ? 'debug-override'
                : 'registry',
            activationPolicy: plugin.activationPolicy,
            priority: plugin.priority
          }))
        }
      };
    }
  };
}
