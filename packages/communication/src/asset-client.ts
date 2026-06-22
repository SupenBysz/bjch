import type { AssetDownloadURLRequestV1, AssetDownloadURLResponseV1 } from '@kt4/contracts';
import {
  createConfiguredGateway,
  createRequestContext,
  filterFetchForbiddenHeaders,
  sanitizeHttpHeaders,
  type ServiceClient,
  type ServiceClientFactoryOptions
} from './client';
import { createKt4Gateway, type Kt4ContractMode } from './kt4-client';
import {
  emitCommunicationNetworkLog,
  headersToRecord,
  markNetworkLogSkipHostFetch
} from './network-log';
import { businessDnsFetch, type BusinessDnsBaseFetch } from './business-dns';

export interface AssetServiceAuthContext {
  accessToken?: string;
  deviceId?: string;
  userId?: string;
  username?: string;
  tenantId?: string;
  institutionId?: string;
  teamId?: string;
  scopeType?: string;
}

export type AssetUploadMode = 'proxy' | 'direct';
export type AssetPreferredUploadMode = AssetUploadMode | 'auto';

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
  purpose?: string;
  preferredUploadMode?: AssetPreferredUploadMode;
  businessRefType?: string;
  businessRefId?: string;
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
  uploadMode?: AssetUploadMode;
  uploadUrl?: string;
  uploadHeaders?: Record<string, string>;
  maxSizeBytes?: number;
  status: string;
}

export interface AssetUploadSessionCompleteRequest {
  objectKey: string;
  sizeBytes?: number;
  sha256?: string;
}

export interface AssetUploadObjectRequest {
  uploadMode: AssetUploadMode;
  uploadUrl?: string;
  uploadHeaders?: Record<string, string>;
  content: BodyInit;
  contentType: string;
  contentLength: number;
  sha256?: string;
  timeoutMs?: number;
}

export interface AssetUploadObjectResult {
  uploadSessionId: string;
  objectKey?: string;
  uploadMode: AssetUploadMode;
  status: string;
  updatedAt?: string;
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
  uploadObject(
    uploadSessionId: string,
    payload: AssetUploadObjectRequest,
    auth: AssetServiceAuthContext,
    correlationId: string
  ): Promise<AssetUploadObjectResult>;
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
  const institutionId = auth.institutionId ?? auth.tenantId;

  if (auth.accessToken) {
    headers.Authorization = `Bearer ${auth.accessToken}`;
  }
  if (auth.deviceId) {
    headers['X-KTC-Device-Id'] = auth.deviceId;
    headers['X-KT4-Device-Id'] = auth.deviceId;
  }
  if (auth.userId) {
    headers['X-Debug-User-Id'] = auth.userId;
    headers['X-KT4-Actor-Id'] = auth.userId;
    headers['X-KT4-User-Id'] = auth.userId;
  }
  if (auth.username) {
    headers['X-KT4-Username'] = auth.username;
  }
  if (institutionId) {
    headers['X-Debug-Tenant-Id'] = institutionId;
    headers['X-KT4-Institution-Id'] = institutionId;
  }
  if (auth.teamId) {
    headers['X-KT4-Team-Id'] = auth.teamId;
  }
  if (auth.scopeType) {
    headers['X-KT4-Scope-Type'] = auth.scopeType;
  }
  headers['X-KT4-Created-By'] = 'desktop-client';

  return headers;
}

function normalizeUploadMode(value: unknown): AssetUploadMode {
  return value === 'direct' ? 'direct' : 'proxy';
}

function buildKt4ProxyUploadUrl(baseUrl: string, uploadSessionId: string) {
  return new URL(`/api/v1/assets/upload-sessions/${encodeURIComponent(uploadSessionId)}/object`, baseUrl).toString();
}

function buildFetchSafeHeaders(headers: Record<string, string>) {
  return filterFetchForbiddenHeaders(sanitizeHttpHeaders(headers));
}

function hasHttpHeader(headers: Record<string, string>, name: string) {
  const normalized = name.trim().toLowerCase();
  return Object.keys(headers).some((key) => key.trim().toLowerCase() === normalized);
}

function normalizeUploadBody(content: BodyInit): BodyInit {
  if (ArrayBuffer.isView(content)) {
    return new Uint8Array(content.buffer, content.byteOffset, content.byteLength) as unknown as BodyInit;
  }
  return content;
}

async function uploadObjectViaProxy(
  baseUrl: string,
  uploadSessionId: string,
  payload: AssetUploadObjectRequest,
  auth: AssetServiceAuthContext,
  correlationId: string,
  fetchImpl?: BusinessDnsBaseFetch
): Promise<AssetUploadObjectResult> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), payload.timeoutMs ?? 30_000);
  const url = buildKt4ProxyUploadUrl(baseUrl, uploadSessionId);
  const headers = buildFetchSafeHeaders({
    ...buildKt4AuthHeaders(auth),
    'Content-Type': payload.contentType,
    'X-KT4-Content-Length': String(payload.contentLength),
    'X-Trace-ID': correlationId,
    'X-Correlation-Id': correlationId,
    ...(payload.sha256 ? { 'X-KT4-Content-Sha256': payload.sha256 } : {})
  });
  const body = normalizeUploadBody(payload.content);
  const startedAt = Date.now();

  try {
    const response = await businessDnsFetch(url, markNetworkLogSkipHostFetch({
      method: 'PUT',
      headers,
      body,
      signal: controller.signal
    }), { baseFetch: fetchImpl });
    const text = await response.text();
    emitCommunicationNetworkLog({
      serviceName: 'kt4-asset-service',
      method: 'PUT',
      url,
      startedAt,
      endedAt: Date.now(),
      status: response.status,
      ok: response.ok,
      requestHeaders: headers,
      responseHeaders: headersToRecord(response.headers),
      responseBodyText: text,
      traceId: response.headers.get('x-trace-id') ?? response.headers.get('x-request-id') ?? undefined,
      correlationId: response.headers.get('x-correlation-id') ?? correlationId
    });
    const parsed = text.trim() ? JSON.parse(text) as {
      success?: boolean;
      code?: string;
      message?: string;
      data?: AssetUploadObjectResult;
    } : {};
    if (!response.ok || parsed.success === false || !parsed.data) {
      throw new Error(parsed.message ?? parsed.code ?? `asset_upload_object_http_${response.status}`);
    }
    return {
      ...parsed.data,
      uploadMode: normalizeUploadMode(parsed.data.uploadMode)
    };
  } catch (error) {
    emitCommunicationNetworkLog({
      serviceName: 'kt4-asset-service',
      method: 'PUT',
      url,
      startedAt,
      endedAt: Date.now(),
      requestHeaders: headers,
      error: error instanceof Error ? error.message : 'asset_upload_object_failed',
      correlationId
    });
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}

async function uploadObjectViaDirect(
  payload: AssetUploadObjectRequest,
  fetchImpl?: BusinessDnsBaseFetch
): Promise<AssetUploadObjectResult> {
  if (!payload.uploadUrl) {
    throw new Error('asset_direct_upload_url_missing');
  }
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), payload.timeoutMs ?? 60_000);
  const uploadHeaders = buildFetchSafeHeaders(payload.uploadHeaders ?? {});
  const headers = hasHttpHeader(uploadHeaders, 'content-type')
    ? uploadHeaders
    : buildFetchSafeHeaders({
        ...uploadHeaders,
        'Content-Type': payload.contentType
      });
  const body = normalizeUploadBody(payload.content);
  try {
    const response = await businessDnsFetch(payload.uploadUrl, markNetworkLogSkipHostFetch({
      method: 'PUT',
      headers,
      body,
      signal: controller.signal
    }), { baseFetch: fetchImpl });
    if (!response.ok) {
      const text = await response.text().catch(() => '');
      throw new Error(text.trim() || `asset_direct_upload_http_${response.status}`);
    }
    return {
      uploadSessionId: '',
      uploadMode: 'direct',
      status: 'uploaded'
    };
  } finally {
    clearTimeout(timeout);
  }
}

export function createAssetClient(options: AssetClientOptions): AssetClient {
  const contractMode = options.contractMode ?? 'kt4';
  const [info, gateway] = createConfiguredGateway('kt4-asset-service', options);
  const kt4Gateway = createKt4Gateway({
    baseUrl: options.baseUrl,
    serviceName: 'kt4-asset-service',
    defaultHeaders: options.defaultHeaders,
    fetchImpl: options.fetchImpl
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
    async uploadObject(uploadSessionId, payload, auth, correlationId) {
      if (contractMode !== 'kt4') {
        throw new Error('asset_upload_object_requires_kt4_contract');
      }
      const uploadMode = normalizeUploadMode(payload.uploadMode);
      if (uploadMode === 'direct') {
        return uploadObjectViaDirect(payload, options.fetchImpl);
      }
      return uploadObjectViaProxy(options.baseUrl, uploadSessionId, { ...payload, uploadMode }, auth, correlationId, options.fetchImpl);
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
