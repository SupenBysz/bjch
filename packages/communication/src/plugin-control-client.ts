import type {
  DebugCommandResultV1,
  DebugCommandV1,
  DebugPluginOverrideV1,
  DebugSessionCreateRequestV1,
  DebugSessionV1,
  PluginExecutionTargetV1
} from '@kt4/contracts';
import {
  createConfiguredGateway,
  createGetRequest,
  createPostRequest,
  sanitizeHttpHeaders,
  type ServiceClient,
  type ServiceClientFactoryOptions
} from './client';
import { businessDnsFetch } from './business-dns';
import {
  createKt4ConfiguredGateway,
  type Kt4ContractMode
} from './kt4-client';
import { markNetworkLogSkipHostFetch } from './network-log';

export interface PluginControlClient extends ServiceClient {
  createDebugSession(request: DebugSessionCreateRequestV1, correlationId: string): Promise<DebugSessionV1>;
  getDebugSession(sessionId: string, correlationId: string): Promise<DebugSessionV1 | undefined>;
  sendDebugCommand(command: DebugCommandV1, correlationId: string): Promise<DebugCommandResultV1>;
  getDebugOverrideRuntime(sessionId: string, correlationId: string): Promise<string>;
  getDebugOverrideStyles(sessionId: string, correlationId: string): Promise<string | undefined>;
}

export interface PluginControlClientOptions extends ServiceClientFactoryOptions {
  contractMode?: Kt4ContractMode;
}

interface LegacyCreateDebugSessionRequest {
  deviceId: string;
  userId?: string;
  pluginId: string;
  buildMode: 'debug';
  expiresInMinutes: number;
}

interface LegacyDebugSession {
  id: string;
  deviceId: string;
  userId?: string;
  pluginId: string;
  status: string;
  startedAt: string;
  endedAt?: string;
  expiresAt?: string;
  lastMessage?: string;
  override?: DebugPluginOverrideV1;
}

interface Kt4DebugSessionTarget {
  deviceId: string;
  pluginId: string;
  platform?: string;
  sessionId?: string;
  workspaceSessionId?: string;
}

interface Kt4DebugPluginOverride {
  scope?: string;
  priority: number;
  expiresAt: string;
  manifest: DebugPluginOverrideV1['manifest'];
  artifacts: DebugPluginOverrideV1['artifacts'];
  activationPolicy: DebugPluginOverrideV1['activationPolicy'];
  responsePatch?: DebugPluginOverrideV1['responsePatch'];
  transportTapOverride?: DebugPluginOverrideV1['transportTapOverride'];
  reason?: string;
}

interface Kt4DebugSession {
  sessionId: string;
  target: Kt4DebugSessionTarget;
  status: string;
  operator: string;
  startedAt: string;
  endedAt?: string;
  override?: Kt4DebugPluginOverride;
}

function inferPlatformFromPluginId(pluginId: string) {
  const normalized = pluginId.toLowerCase();
  if (normalized.includes('telegram')) {
    return 'telegram';
  }
  if (normalized.includes('whatsapp')) {
    return 'whatsapp';
  }
  if (normalized.includes('line')) {
    return 'line';
  }
  return undefined;
}

function inferExecutionTarget(pluginId: string, platform?: string): PluginExecutionTargetV1 {
  const normalized = (pluginId || '').toLowerCase();
  if (normalized.includes('telegram') || platform === 'telegram') {
    return 'page-runtime';
  }
  return 'host-runtime';
}

function normalizeOverride(override?: DebugPluginOverrideV1): DebugPluginOverrideV1 | undefined {
  if (!override) {
    return undefined;
  }

  return {
    ...override,
    manifest: {
      ...override.manifest,
      executionTarget:
        override.manifest.executionTarget ??
        inferExecutionTarget(override.manifest.pluginId, override.manifest.platform)
    }
  };
}

function normalizeKt4DebugScope(scope?: string): DebugPluginOverrideV1['scope'] {
  if (scope === 'platform' || scope === 'workspace' || scope === 'session') {
    return scope;
  }
  return 'device';
}

function normalizeKt4Override(override?: Kt4DebugPluginOverride): DebugPluginOverrideV1 | undefined {
  if (!override) {
    return undefined;
  }

  return normalizeOverride({
    scope: normalizeKt4DebugScope(override.scope),
    priority: override.priority,
    expiresAt: override.expiresAt,
    manifest: override.manifest,
    artifacts: override.artifacts,
    activationPolicy: override.activationPolicy,
    responsePatch: override.responsePatch,
    transportTapOverride: override.transportTapOverride,
    reason: override.reason
  });
}

function mapLegacyDebugStatus(status: string): DebugSessionV1['status'] {
  switch (status) {
    case 'active':
      return 'active';
    case 'stopped':
    case 'closed':
      return 'closed';
    case 'failed':
      return 'failed';
    default:
      return 'pending';
  }
}

function mapLegacySessionToDebugSession(
  session: LegacyDebugSession,
  targetOverrides?: Partial<DebugSessionV1['target']>
): DebugSessionV1 {
  const normalizedOverride = normalizeOverride(session.override);
  return {
    sessionId: session.id,
    target: {
      deviceId: session.deviceId,
      pluginId: session.pluginId,
      platform:
        targetOverrides?.platform ??
        normalizedOverride?.manifest.platform ??
        inferPlatformFromPluginId(normalizedOverride?.manifest.pluginId ?? session.pluginId),
      sessionId: targetOverrides?.sessionId,
      workspaceSessionId: targetOverrides?.workspaceSessionId
    },
    status: mapLegacyDebugStatus(session.status),
    operator: targetOverrides?.workspaceSessionId ?? 'plugin-control-service',
    startedAt: session.startedAt,
    endedAt: session.endedAt,
    override: normalizedOverride
  };
}

function mapKt4DebugStatus(status: string): DebugSessionV1['status'] {
  switch (status) {
    case 'active':
      return 'active';
    case 'closed':
      return 'closed';
    case 'failed':
      return 'failed';
    default:
      return 'pending';
  }
}

function mapKt4SessionToDebugSession(
  session: Kt4DebugSession,
  targetOverrides?: Partial<DebugSessionV1['target']>
): DebugSessionV1 {
  const normalizedOverride = normalizeKt4Override(session.override);
  return {
    sessionId: session.sessionId,
    target: {
      deviceId: session.target.deviceId,
      pluginId: session.target.pluginId,
      platform:
        targetOverrides?.platform ??
        session.target.platform ??
        normalizedOverride?.manifest.platform ??
        inferPlatformFromPluginId(normalizedOverride?.manifest.pluginId ?? session.target.pluginId),
      sessionId: targetOverrides?.sessionId ?? session.target.sessionId,
      workspaceSessionId: targetOverrides?.workspaceSessionId ?? session.target.workspaceSessionId
    },
    status: mapKt4DebugStatus(session.status),
    operator: session.operator,
    startedAt: session.startedAt,
    endedAt: session.endedAt,
    override: normalizedOverride
  };
}

export function createPluginControlClient(options: PluginControlClientOptions): PluginControlClient {
  const [info, gateway] = createConfiguredGateway('kt4-plugin-control-service', options);
  const [kt4Info, kt4Gateway] = createKt4ConfiguredGateway('kt4-plugin-service', options);
  const contractMode = options.contractMode ?? 'kt4';

  async function fetchDebugOverrideAsset(sessionId: string, assetPath: 'runtime.js' | 'styles.css', correlationId: string) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10_000);

    try {
      const assetPathname =
        contractMode === 'kt4'
          ? `/api/v1/plugins/debug-sessions/${sessionId}/override/${assetPath}`
          : `/api/plugin-control/v1/debug-sessions/${sessionId}/override/${assetPath}`;
      const baseUrl = contractMode === 'kt4' ? kt4Info.baseUrl : info.baseUrl;
      const response = await businessDnsFetch(
        new URL(assetPathname, baseUrl),
        markNetworkLogSkipHostFetch({
          method: 'GET',
          headers: sanitizeHttpHeaders({
            'X-Correlation-Id': correlationId,
            ...(contractMode === 'kt4'
              ? {
                  'X-Trace-ID': correlationId
                }
              : {})
          }),
          signal: controller.signal
        }),
        { baseFetch: options.fetchImpl }
      );

      if (response.status === 404 && assetPath === 'styles.css') {
        return undefined;
      }

      if (!response.ok) {
        throw new Error(`${assetPath}_fetch_failed:${response.status}`);
      }

      return await response.text();
    } finally {
      clearTimeout(timeout);
    }
  }

  return {
    info() {
      return contractMode === 'kt4' ? kt4Info : info;
    },
    async createDebugSession(request, correlationId) {
      if (contractMode === 'kt4') {
        const response = await kt4Gateway.send<DebugSessionCreateRequestV1, Kt4DebugSession>({
          method: 'POST',
          endpoint: '/api/v1/plugins/debug-sessions',
          correlationId,
          payload: request
        });
        if (!response.success || !response.data) {
          throw new Error(response.error ?? response.code ?? 'kt4_debug_session_create_failed');
        }
        return mapKt4SessionToDebugSession(response.data, request.target);
      }

      const legacyRequest: LegacyCreateDebugSessionRequest = {
        deviceId: request.target.deviceId,
        userId: undefined,
        pluginId: request.target.pluginId,
        buildMode: 'debug',
        expiresInMinutes: 30
      };

      const response = await gateway.send<LegacyCreateDebugSessionRequest, LegacyDebugSession>(
        createPostRequest('/api/plugin-control/v1/debug-sessions', correlationId, legacyRequest)
      );
      if (!response.success || !response.data) {
        throw new Error(response.error ?? 'debug_session_create_failed');
      }
      return mapLegacySessionToDebugSession(response.data, request.target);
    },
    async getDebugSession(sessionId, correlationId) {
      if (contractMode === 'kt4') {
        const response = await kt4Gateway.send<never, Kt4DebugSession>({
          method: 'GET',
          endpoint: `/api/v1/plugins/debug-sessions/${sessionId}`,
          correlationId
        });
        if (!response.success) {
          if (response.status === 404) {
            return undefined;
          }
          throw new Error(response.error ?? response.code ?? 'kt4_debug_session_fetch_failed');
        }
        return response.data ? mapKt4SessionToDebugSession(response.data) : undefined;
      }

      const response = await gateway.send<never, LegacyDebugSession>(
        createGetRequest(`/api/plugin-control/v1/debug-sessions/${sessionId}`, correlationId)
      );
      if (!response.success) {
        throw new Error(response.error ?? 'debug_session_fetch_failed');
      }
      return response.data ? mapLegacySessionToDebugSession(response.data) : undefined;
    },
    async sendDebugCommand(command, correlationId) {
      if (!command.target.sessionId) {
        throw new Error('debug_command_requires_session_id');
      }

      if (contractMode === 'kt4') {
        if (command.command === 'reload-plugin' || command.command === 'reinject-plugin') {
          return {
            accepted: true,
            sessionId: command.target.sessionId,
            message: 'kt4_debug_session_ready'
          };
        }

        return {
          accepted: false,
          sessionId: command.target.sessionId,
          message: 'debug_command_not_supported_by_kt4_plugin_service'
        };
      }

      if (command.command === 'reload-plugin' || command.command === 'reinject-plugin') {
        const response = await gateway.send<Record<string, never>, { session?: LegacyDebugSession; message?: string }>(
          createPostRequest(`/api/plugin-control/v1/debug-sessions/${command.target.sessionId}/install`, correlationId, {})
        );
        if (!response.success) {
          throw new Error(response.error ?? 'debug_command_failed');
        }
        return {
          accepted: true,
          sessionId: command.target.sessionId,
          message: response.data?.message ?? 'debug install dispatched'
        };
      }

      if (command.command === 'export-diagnostics' || command.command === 'toggle-overlay') {
        return {
          accepted: false,
          sessionId: command.target.sessionId,
          message: 'debug_command_not_supported_by_control_service'
        };
      }

      return {
        accepted: false,
        sessionId: command.target.sessionId,
        message: 'unknown_debug_command'
      };
    },
    async getDebugOverrideRuntime(sessionId, correlationId) {
      const runtime = await fetchDebugOverrideAsset(sessionId, 'runtime.js', correlationId);
      if (!runtime) {
        throw new Error('debug_override_runtime_missing');
      }
      return runtime;
    },
    async getDebugOverrideStyles(sessionId, correlationId) {
      return fetchDebugOverrideAsset(sessionId, 'styles.css', correlationId);
    }
  };
}
