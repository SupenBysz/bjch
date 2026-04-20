import type { AssetDownloadURLRequestV1, AssetDownloadURLResponseV1 } from '@kt4/contracts';
import {
  createConfiguredGateway,
  createRequestContext,
  type ServiceClient,
  type ServiceClientFactoryOptions
} from './client';
import { createKt4Gateway, type Kt4ContractMode } from './kt4-client';

export interface AssetServiceAuthContext {
  accessToken?: string;
  deviceId?: string;
  userId?: string;
  username?: string;
  tenantId?: string;
}

export interface AssetClientOptions extends ServiceClientFactoryOptions {
  contractMode?: Kt4ContractMode;
}

export interface AssetRemoteIngestRequest {
  sourceUrl: string;
  kind: string;
  mimeType?: string;
  fileName?: string;
  sizeBytes?: number;
  sha256?: string;
}

export interface AssetRecord {
  assetId: string;
  kind: string;
  mimeType?: string;
  fileName?: string;
  sizeBytes?: number;
  sha256?: string;
  status: string;
  createdAt: string;
  updatedAt: string;
}

export interface AssetUploadSessionRequest {
  platform: string;
  instanceId: string;
  accountId: string;
  conversationId: string;
  messageId?: string;
  kind: string;
  mimeType?: string;
  fileName?: string;
  sizeBytes?: number;
  sha256?: string;
}

export interface AssetUploadSessionAuthorization {
  uploadSessionId: string;
  uploadAuthorizationId: string;
  uploadAuthorizationExpiresAt: string;
  objectKey?: string;
  status: string;
}

export interface AssetUploadSessionCompleteRequest {
  objectKey: string;
}

export interface AssetUploadSessionCompletion {
  uploadSessionId: string;
  assetId: string;
  kind: string;
  objectKey: string;
  status: string;
  updatedAt: string;
}

export interface AssetClient extends ServiceClient {
  createDownloadUrl(
    assetId: string,
    payload: AssetDownloadURLRequestV1 | undefined,
    auth: AssetServiceAuthContext,
    correlationId: string
  ): Promise<AssetDownloadURLResponseV1>;
  ingestRemote(
    payload: AssetRemoteIngestRequest,
    auth: AssetServiceAuthContext,
    correlationId: string
  ): Promise<AssetRecord>;
  createUploadSession(
    payload: AssetUploadSessionRequest,
    auth: AssetServiceAuthContext,
    correlationId: string
  ): Promise<AssetUploadSessionAuthorization>;
  completeUploadSession(
    uploadSessionId: string,
    payload: AssetUploadSessionCompleteRequest,
    auth: AssetServiceAuthContext,
    correlationId: string
  ): Promise<AssetUploadSessionCompletion>;
}

function buildAuthHeaders(auth: AssetServiceAuthContext) {
  const headers: Record<string, string> = {};

  if (auth.accessToken) {
    headers['X-KT4-Token'] = auth.accessToken;
  }
  if (auth.deviceId) {
    headers['X-KTC-Device-Id'] = auth.deviceId;
  }
  if (auth.userId) {
    headers['X-Debug-User-Id'] = auth.userId;
  }
  if (auth.tenantId) {
    headers['X-Debug-Tenant-Id'] = auth.tenantId;
    headers['X-KT4-Tenant-Id'] = auth.tenantId;
  }

  return headers;
}

function buildKt4AuthHeaders(auth: AssetServiceAuthContext) {
  const headers: Record<string, string> = {};

  if (auth.accessToken) {
    headers.Authorization = `Bearer ${auth.accessToken}`;
  }
  if (auth.deviceId) {
    headers['X-KTC-Device-Id'] = auth.deviceId;
  }
  if (auth.userId) {
    headers['X-Debug-User-Id'] = auth.userId;
  }
  if (auth.tenantId) {
    headers['X-Debug-Tenant-Id'] = auth.tenantId;
  }

  return headers;
}

export function createAssetClient(options: AssetClientOptions): AssetClient {
  const contractMode = options.contractMode ?? 'kt4';
  const [info, gateway] = createConfiguredGateway('kt4-asset-service', options);
  const kt4Gateway = createKt4Gateway({
    baseUrl: options.baseUrl,
    serviceName: 'kt4-asset-service',
    defaultHeaders: options.defaultHeaders
  });
  const kt4Info = {
    serviceName: 'kt4-asset-service',
    baseUrl: options.baseUrl
  };

  return {
    info() {
      return contractMode === 'kt4' ? kt4Info : info;
    },
    async createDownloadUrl(assetId, payload, auth, correlationId) {
      if (contractMode === 'kt4') {
        const response = await kt4Gateway.send<AssetDownloadURLRequestV1, AssetDownloadURLResponseV1>({
          method: 'POST',
          endpoint: `/api/v1/assets/${encodeURIComponent(assetId)}/download-url`,
          payload: payload ?? {},
          headers: buildKt4AuthHeaders(auth),
          correlationId
        });
        if (!response.success || !response.data) {
          throw new Error(response.error ?? response.code ?? 'asset_create_download_url_failed');
        }
        return response.data;
      }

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
    },
    async ingestRemote(payload, auth, correlationId) {
      if (contractMode !== 'kt4') {
        throw new Error('asset_remote_ingest_requires_kt4_contract');
      }
      const response = await kt4Gateway.send<AssetRemoteIngestRequest, AssetRecord>({
        method: 'POST',
        endpoint: '/api/v1/assets/ingest/remote',
        payload,
        headers: buildKt4AuthHeaders(auth),
        correlationId
      });
      if (!response.success || !response.data) {
        throw new Error(response.error ?? response.code ?? 'asset_remote_ingest_failed');
      }
      return response.data;
    },
    async createUploadSession(payload, auth, correlationId) {
      if (contractMode !== 'kt4') {
        throw new Error('asset_upload_session_requires_kt4_contract');
      }
      const response = await kt4Gateway.send<AssetUploadSessionRequest, AssetUploadSessionAuthorization>({
        method: 'POST',
        endpoint: '/api/v1/assets/upload-sessions',
        payload,
        headers: buildKt4AuthHeaders(auth),
        correlationId
      });
      if (!response.success || !response.data) {
        throw new Error(response.error ?? response.code ?? 'asset_upload_session_failed');
      }
      return response.data;
    },
    async completeUploadSession(uploadSessionId, payload, auth, correlationId) {
      if (contractMode !== 'kt4') {
        throw new Error('asset_upload_session_complete_requires_kt4_contract');
      }
      const response = await kt4Gateway.send<AssetUploadSessionCompleteRequest, AssetUploadSessionCompletion>({
        method: 'POST',
        endpoint: `/api/v1/assets/upload-sessions/${encodeURIComponent(uploadSessionId)}/complete`,
        payload,
        headers: buildKt4AuthHeaders(auth),
        correlationId
      });
      if (!response.success || !response.data) {
        throw new Error(response.error ?? response.code ?? 'asset_upload_session_complete_failed');
      }
      return response.data;
    }
  };
}
