import type { AssetDownloadURLRequestV1, AssetDownloadURLResponseV1 } from '@kt3/contracts';
import {
  createConfiguredGateway,
  createRequestContext,
  type ServiceClient,
  type ServiceClientFactoryOptions
} from './client';

export interface AssetServiceAuthContext {
  accessToken?: string;
  deviceId?: string;
  userId?: string;
  username?: string;
  tenantId?: string;
}

export interface AssetClient extends ServiceClient {
  createDownloadUrl(
    assetId: string,
    payload: AssetDownloadURLRequestV1 | undefined,
    auth: AssetServiceAuthContext,
    correlationId: string
  ): Promise<AssetDownloadURLResponseV1>;
}

function buildAuthHeaders(auth: AssetServiceAuthContext) {
  const headers: Record<string, string> = {};

  if (auth.accessToken) {
    headers['X-KT3-Token'] = auth.accessToken;
  }
  if (auth.deviceId) {
    headers['X-KTC-Device-Id'] = auth.deviceId;
  }
  if (auth.userId) {
    headers['X-Debug-User-Id'] = auth.userId;
  }
  if (auth.tenantId) {
    headers['X-Debug-Tenant-Id'] = auth.tenantId;
    headers['X-KT3-Tenant-Id'] = auth.tenantId;
  }

  return headers;
}

export function createAssetClient(options: ServiceClientFactoryOptions): AssetClient {
  const [info, gateway] = createConfiguredGateway('kt3-asset-service', options);

  return {
    info() {
      return info;
    },
    async createDownloadUrl(assetId, payload, auth, correlationId) {
      const response = await gateway.send<AssetDownloadURLRequestV1, AssetDownloadURLResponseV1>({
        method: 'POST',
        endpoint: `/api/asset/v1/assets/${encodeURIComponent(assetId)}/download-url`,
        payload: payload ?? {},
        headers: buildAuthHeaders(auth),
        context: createRequestContext(correlationId)
      });
      if (!response.success || !response.data) {
        throw new Error(response.error ?? 'asset_create_download_url_failed');
      }
      return response.data;
    }
  };
}
