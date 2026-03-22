import type { RegistryResolveRequestV1, RegistryResolveResponseV1, ResolvedPluginV1 } from '@kt3/contracts';
import {
  createConfiguredGateway,
  createGetRequest,
  createPostRequest,
  type ServiceClient,
  type ServiceClientFactoryOptions
} from './client';

export interface RegistryClient extends ServiceClient {
  resolve(request: RegistryResolveRequestV1, correlationId: string): Promise<RegistryResolveResponseV1>;
  getPlugin(pluginId: string, correlationId: string): Promise<ResolvedPluginV1 | undefined>;
  getVersion(pluginId: string, version: string, correlationId: string): Promise<ResolvedPluginV1 | undefined>;
}

export function createRegistryClient(options: ServiceClientFactoryOptions): RegistryClient {
  const [info, gateway] = createConfiguredGateway('kt3-plugin-registry', options);

  return {
    info() {
      return info;
    },
    async resolve(request, correlationId) {
      const response = await gateway.send<RegistryResolveRequestV1, RegistryResolveResponseV1>(
        createPostRequest('/api/plugin-registry/v1/resolve', correlationId, request)
      );
      if (!response.success || !response.data) {
        throw new Error(response.error ?? 'registry_resolve_failed');
      }
      return response.data;
    },
    async getPlugin(pluginId, correlationId) {
      const response = await gateway.send<never, ResolvedPluginV1>(createGetRequest(`/api/plugin-registry/v1/plugins/${pluginId}`, correlationId));
      if (!response.success) {
        throw new Error(response.error ?? 'registry_plugin_fetch_failed');
      }
      return response.data;
    },
    async getVersion(pluginId, version, correlationId) {
      const response = await gateway.send<never, ResolvedPluginV1>(
        createGetRequest(`/api/plugin-registry/v1/plugins/${pluginId}/versions/${version}`, correlationId)
      );
      if (!response.success) {
        throw new Error(response.error ?? 'registry_version_fetch_failed');
      }
      return response.data;
    }
  };
}
