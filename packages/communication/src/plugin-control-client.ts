import type { DebugCommandResultV1, DebugCommandV1, DebugSessionCreateRequestV1, DebugSessionV1 } from '@kt3/contracts';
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
}

export function createPluginControlClient(options: ServiceClientFactoryOptions): PluginControlClient {
  const [info, gateway] = createConfiguredGateway('kt3-plugin-control-service', options);

  return {
    info() {
      return info;
    },
    async createDebugSession(request, correlationId) {
      const response = await gateway.send<DebugSessionCreateRequestV1, DebugSessionV1>(
        createPostRequest('/api/plugin-control/v1/debug-sessions', correlationId, request)
      );
      if (!response.success || !response.data) {
        throw new Error(response.error ?? 'debug_session_create_failed');
      }
      return response.data;
    },
    async getDebugSession(sessionId, correlationId) {
      const response = await gateway.send<never, DebugSessionV1>(
        createGetRequest(`/api/plugin-control/v1/debug-sessions/${sessionId}`, correlationId)
      );
      if (!response.success) {
        throw new Error(response.error ?? 'debug_session_fetch_failed');
      }
      return response.data;
    },
    async sendDebugCommand(command, correlationId) {
      const response = await gateway.send<DebugCommandV1, DebugCommandResultV1>(
        createPostRequest('/api/plugin-control/v1/debug-commands', correlationId, command)
      );
      if (!response.success || !response.data) {
        throw new Error(response.error ?? 'debug_command_failed');
      }
      return response.data;
    }
  };
}
