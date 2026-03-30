import type {
  DebugCommandResultV1,
  DebugCommandV1,
  DebugPluginOverrideV1,
  DebugSessionCreateRequestV1,
  DebugSessionV1,
  PluginExecutionTargetV1
} from '@kt3/contracts';
import {
  createConfiguredGateway,
  createGetRequest,
  createPostRequest,
  type ServiceClient,
  type ServiceClientFactoryOptions
} from './client';

export interface PluginControlClient extends ServiceClient {
  createDebugSession(request: DebugSessionCreateRequestV1, correlationId: string): Promise<DebugSessionV1>;
  getDebugSession(sessionId: string, correlationId: string): Promise<DebugSessionV1 | undefined>;
  sendDebugCommand(command: DebugCommandV1, correlationId: string): Promise<DebugCommandResultV1>;
  getDebugOverrideRuntime(sessionId: string, correlationId: string): Promise<string>;
  getDebugOverrideStyles(sessionId: string, correlationId: string): Promise<string | undefined>;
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

export function createPluginControlClient(options: ServiceClientFactoryOptions): PluginControlClient {
  const [info, gateway] = createConfiguredGateway('kt3-plugin-control-service', options);

  async function fetchDebugOverrideAsset(sessionId: string, assetPath: 'runtime.js' | 'styles.css', correlationId: string) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10_000);

    try {
      const response = await fetch(
        new URL(`/api/plugin-control/v1/debug-sessions/${sessionId}/override/${assetPath}`, info.baseUrl),
        {
          method: 'GET',
          headers: {
            'X-Correlation-Id': correlationId
          },
          signal: controller.signal
        }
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
      return info;
    },
    async createDebugSession(request, correlationId) {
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
