import type {
  Kt3ExchangeResultV1,
  Kt3IntrospectionResultV1,
  Kt3LoginRequestV1,
  Kt3LoginResultV1
} from '@kt3/contracts';
import { createCommunicationGatewaySkeleton, createGetRequest, createPostRequest, createRequestContext, type ServiceClient } from './client';

export interface AuthClientOptions {
  authBaseUrl: string;
  clientMode: 'official' | 'private';
  clientTag: string;
  clientBranch: string;
  defaultHeaders?: Record<string, string>;
}

export interface AuthClient extends ServiceClient {
  login(request: Kt3LoginRequestV1, correlationId: string): Promise<Kt3LoginResultV1>;
  introspect(accessToken: string, deviceId: string, correlationId: string): Promise<Kt3IntrospectionResultV1>;
  refresh(refreshToken: string, deviceId: string, correlationId: string): Promise<Kt3ExchangeResultV1>;
  revoke(accessToken: string, correlationId: string): Promise<void>;
}

export function createAuthClient(options: AuthClientOptions): AuthClient {
  const authGateway = createCommunicationGatewaySkeleton({
    baseUrl: options.authBaseUrl,
    defaultHeaders: options.defaultHeaders
  });

  return {
    info() {
      return {
        serviceName: 'kt3-auth-service',
        baseUrl: options.authBaseUrl
      };
    },
    async login(request, correlationId) {
      const response = await authGateway.send<Kt3LoginRequestV1, Kt3LoginResultV1>(
        createPostRequest('/api/auth/v1/login', correlationId, {
          ...request,
          clientMode: request.clientMode || options.clientMode,
          clientTag: request.clientTag || options.clientTag,
          clientBranch: request.clientBranch || options.clientBranch
        })
      );

      if (!response.success || !response.data) {
        throw new Error(response.error ?? 'kt3_login_failed');
      }
      return response.data;
    },
    async introspect(accessToken, deviceId, correlationId) {
      const response = await authGateway.send<never, Kt3IntrospectionResultV1>({
        ...createGetRequest('/api/auth/v1/introspect', correlationId),
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'X-KTC-Device-Id': deviceId
        }
      });

      if (!response.success || !response.data) {
        throw new Error(response.error ?? 'kt3_introspect_failed');
      }

      return response.data;
    },
    async refresh(refreshToken, deviceId, correlationId) {
      const response = await authGateway.send<never, Kt3ExchangeResultV1>({
        method: 'POST',
        endpoint: '/api/auth/v1/refresh',
        context: createRequestContext(correlationId),
        headers: {
          Authorization: `Bearer ${refreshToken}`,
          'X-KTC-Device-Id': deviceId
        }
      });

      if (!response.success || !response.data) {
        throw new Error(response.error ?? 'kt3_refresh_failed');
      }

      return response.data;
    },
    async revoke(accessToken, correlationId) {
      const response = await authGateway.send<never, { status: string }>({
        method: 'POST',
        endpoint: '/api/auth/v1/revoke',
        context: createRequestContext(correlationId),
        headers: {
          Authorization: `Bearer ${accessToken}`
        }
      });

      if (!response.success) {
        throw new Error(response.error ?? 'kt3_revoke_failed');
      }
    }
  };
}
