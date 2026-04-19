import { type ServiceClient, type ServiceClientFactoryOptions } from './client';
import { createKt4ConfiguredGateway } from './kt4-client';

export interface RuntimeHeartbeatRequest {
  sessionId: string;
  userId: string;
  username: string;
  clientId: string;
  clientType: string;
  deviceId: string;
  clientVersion: string;
  platform: string;
}

export interface RuntimeSessionView {
  id: string;
  user_id: string;
  username: string;
  client_id: string;
  client_type: string;
  device_id: string;
  client_version: string;
  platform: string;
  status: string;
  first_seen_at: string;
  last_heartbeat_at: string;
  expires_at: string;
  kicked_at?: string;
  kick_reason?: string;
}

export interface RuntimeHeartbeatResult {
  user_id: string;
  username: string;
  online_count: number;
  session: RuntimeSessionView;
  as_of: string;
}

export interface RuntimeUserClientsResult {
  user_id: string;
  username?: string;
  online_count: number;
  clients: RuntimeSessionView[];
  as_of: string;
}

export interface RuntimeControlClient extends ServiceClient {
  heartbeat(request: RuntimeHeartbeatRequest, correlationId: string): Promise<RuntimeHeartbeatResult>;
  listUserClients(userId: string, correlationId: string): Promise<RuntimeUserClientsResult>;
}

export function createRuntimeControlClient(options: ServiceClientFactoryOptions): RuntimeControlClient {
  const [info, gateway] = createKt4ConfiguredGateway('kt4-runtime-control-service', options);

  return {
    info() {
      return info;
    },
    async heartbeat(request, correlationId) {
      const response = await gateway.send<
        {
          session_id: string;
          user_id: string;
          username: string;
          client_id: string;
          client_type: string;
          device_id: string;
          client_version: string;
          platform: string;
        },
        RuntimeHeartbeatResult
      >({
        method: 'POST',
        endpoint: '/api/v1/runtime/sessions/heartbeat',
        correlationId,
        payload: {
          session_id: request.sessionId,
          user_id: request.userId,
          username: request.username,
          client_id: request.clientId,
          client_type: request.clientType,
          device_id: request.deviceId,
          client_version: request.clientVersion,
          platform: request.platform
        }
      });

      if (!response.success || !response.data) {
        throw new Error(response.error ?? response.code ?? 'kt4_runtime_heartbeat_failed');
      }

      return response.data;
    },
    async listUserClients(userId, correlationId) {
      const response = await gateway.send<never, RuntimeUserClientsResult>({
        method: 'GET',
        endpoint: `/api/v1/runtime/users/${encodeURIComponent(userId)}/clients`,
        correlationId
      });

      if (!response.success || !response.data) {
        throw new Error(response.error ?? response.code ?? 'kt4_runtime_list_user_clients_failed');
      }

      return response.data;
    }
  };
}
