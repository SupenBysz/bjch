import type { PluginControlClient, RegistryClient } from '@kt3/communication';
import type {
  DebugPluginOverrideV1,
  DebugSessionCreateRequestV1,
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

interface CreateAndAttachDebugOverrideArgs {
  pluginId: string;
  platform?: string;
  reason?: string;
  correlationId?: string;
  workspaceSessionId?: string;
}

export interface PluginResolutionRuntime {
  resolveOfficial(args?: ResolveOfficialArgs): Promise<RegistryResolveResponseV1>;
  createAndAttachDebugOverride(args: CreateAndAttachDebugOverrideArgs): Promise<DebugSessionV1>;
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
  let lastOfficialRequestedAt: string | undefined;
  let officialInFlight = false;
  let inflightOfficialRequest: Promise<RegistryResolveResponseV1> | null = null;

  let debugSession: DebugSessionV1 | undefined;
  let lastDebugCorrelationId: string | undefined;
  let lastDebugError: string | undefined;
  let lastDebugRequestedAt: string | undefined;
  let lastDebugRequestedSessionId: string | undefined;
  let debugInFlight = false;
  let inflightDebugAttach: Promise<DebugSessionV1 | undefined> | null = null;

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
      if (inflightOfficialRequest) {
        return inflightOfficialRequest;
      }

      const correlationId = args.correlationId ?? buildCorrelationId('plugin-resolve');
      lastOfficialCorrelationId = correlationId;
      lastOfficialRequest = buildResolveRequest(args.overrides);
      lastOfficialRequestedAt = new Date().toISOString();
      lastOfficialError = undefined;
      officialInFlight = true;

      inflightOfficialRequest = (async () => {
        try {
          const response = await options.registryClient.resolve(lastOfficialRequest!, correlationId);
          lastOfficialResponse = response;
          return response;
        } catch (error) {
          lastOfficialError = error instanceof Error ? error.message : 'plugin_registry_resolve_failed';
          throw error;
        } finally {
          officialInFlight = false;
          inflightOfficialRequest = null;
        }
      })();

      return inflightOfficialRequest;
    },
    async createAndAttachDebugOverride(args) {
      if (inflightDebugAttach) {
        return inflightDebugAttach as Promise<DebugSessionV1>;
      }

      const authSnapshot = options.getAuthSnapshot();
      if (authSnapshot.status !== 'authenticated' || !authSnapshot.deviceId) {
        throw new Error('plugin_debug_session_requires_authenticated_user');
      }

      const correlationId = args.correlationId ?? buildCorrelationId('plugin-debug-create');
      const request: DebugSessionCreateRequestV1 = {
        target: {
          deviceId: authSnapshot.deviceId,
          pluginId: args.pluginId,
          platform: args.platform,
          workspaceSessionId: args.workspaceSessionId ?? options.getWorkspaceSessionId?.()
        },
        operator: authSnapshot.username ?? authSnapshot.userId ?? 'kt3-desktop',
        reason: args.reason?.trim() || 'manual_debug_override'
      };

      lastDebugCorrelationId = correlationId;
      lastDebugRequestedAt = new Date().toISOString();
      lastDebugRequestedSessionId = undefined;
      lastDebugError = undefined;
      debugInFlight = true;

      inflightDebugAttach = (async () => {
        try {
          const session = await options.pluginControlClient.createDebugSession(request, correlationId);
          debugSession = session;
          lastDebugRequestedSessionId = session.sessionId;
          await options.pluginControlClient.sendDebugCommand(
            {
              command: 'reinject-plugin',
              target: {
                ...session.target,
                sessionId: session.sessionId
              }
            },
            correlationId
          );
          const refreshedSession = await options.pluginControlClient.getDebugSession(session.sessionId, correlationId);
          if (refreshedSession) {
            debugSession = refreshedSession;
          }
          if (!debugSession?.override) {
            lastDebugError = 'plugin_control_service_missing_override_payload';
          }
          return debugSession ?? session;
        } catch (error) {
          lastDebugError = error instanceof Error ? error.message : 'plugin_debug_session_create_failed';
          throw error;
        } finally {
          debugInFlight = false;
          inflightDebugAttach = null;
        }
      })();

      return inflightDebugAttach as Promise<DebugSessionV1>;
    },
    async attachDebugOverride(sessionId, correlationId = buildCorrelationId('plugin-debug')) {
      if (inflightDebugAttach) {
        return inflightDebugAttach;
      }

      lastDebugCorrelationId = correlationId;
      lastDebugRequestedAt = new Date().toISOString();
      lastDebugRequestedSessionId = sessionId;
      lastDebugError = undefined;
      debugInFlight = true;

      inflightDebugAttach = (async () => {
        try {
          const session = await options.pluginControlClient.getDebugSession(sessionId, correlationId);
          debugSession = session;
          if (session && !session.override) {
            lastDebugError = 'plugin_control_service_missing_override_payload';
          }
          return session;
        } catch (error) {
          lastDebugError = error instanceof Error ? error.message : 'plugin_debug_session_fetch_failed';
          throw error;
        } finally {
          debugInFlight = false;
          inflightDebugAttach = null;
        }
      })();

      return inflightDebugAttach;
    },
    clearDebugOverride() {
      debugSession = undefined;
      lastDebugCorrelationId = undefined;
      lastDebugError = undefined;
      lastDebugRequestedAt = undefined;
      lastDebugRequestedSessionId = undefined;
    },
    getEffectivePlugins,
    snapshot() {
      const effectivePlugins = getEffectivePlugins();
      const activeDebugSession = getActiveDebugSession();
      const revokedPluginCount = lastOfficialResponse?.revokedPlugins?.length ?? 0;
      const officialStatus = officialInFlight
        ? 'resolving'
        : lastOfficialError
          ? 'failed'
          : lastOfficialResponse
            ? 'ready'
            : 'idle';
      const debugStatus = debugInFlight
        ? 'attaching'
        : debugSession
          ? isDebugOverrideExpired(debugSession)
            ? 'expired'
            : lastDebugError && !debugSession.override
              ? 'failed'
            : debugSession.status === 'failed'
              ? 'failed'
              : activeDebugSession
                ? 'attached'
                : 'idle'
          : 'idle';

      return {
        status: officialStatus === 'failed' ? 'failed' : officialStatus === 'ready' ? 'ready' : 'idle',
        official: {
          status: officialStatus,
          inFlight: officialInFlight,
          lastCorrelationId: lastOfficialCorrelationId,
          lastRequest: lastOfficialRequest
            ? {
                ...lastOfficialRequest,
                requestedAt: lastOfficialRequestedAt
              }
            : undefined,
          resolvedAt: lastOfficialResponse?.resolvedAt,
          expiresAt: lastOfficialResponse?.expiresAt,
          pluginCount: lastOfficialResponse?.plugins.length ?? 0,
          revokedPluginCount,
          lastError: lastOfficialError
        },
        debug: {
          status: debugStatus,
          inFlight: debugInFlight,
          lastCorrelationId: lastDebugCorrelationId,
          requestedAt: lastDebugRequestedAt,
          requestedSessionId: lastDebugRequestedSessionId,
          sessionId: debugSession?.sessionId,
          pluginId: debugSession?.target.pluginId,
          platform: debugSession?.target.platform,
          workspaceSessionId: debugSession?.target.workspaceSessionId,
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
