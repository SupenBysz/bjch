import { createServiceClientInfo, sanitizeHttpHeaders, type ServiceClient } from './client';
import {
  emitCommunicationNetworkLog,
  headersToRecord,
  markNetworkLogSkipHostFetch
} from './network-log';
import { businessDnsFetch } from './business-dns';

export interface DeviceRuntimeHeartbeatRequest {
  sessionId: string;
  userId: string;
  username: string;
  clientId: string;
  clientType: string;
  deviceId: string;
  clientVersion: string;
  platform: string;
  deviceInfo?: DeviceRuntimeDeviceInfo;
  networkInfo?: DeviceRuntimeNetworkInfo;
  resourceUsage?: DeviceRuntimeResourceUsage;
}

export interface DeviceRuntimeSessionView {
  id: string;
  user_id: string;
  username: string;
  client_id: string;
  client_type: string;
  device_id: string;
  client_version: string;
  platform: string;
  auth_mode?: string;
  auth_fallback?: boolean;
  last_auth_fallback_at?: string;
  status: string;
  first_seen_at: string;
  last_heartbeat_at: string;
  expires_at: string;
  kicked_at?: string;
  kick_reason?: string;
  device_info?: DeviceRuntimeDeviceInfo;
  network_info?: DeviceRuntimeNetworkInfo;
  resource_usage?: DeviceRuntimeResourceUsage;
  has_telemetry?: boolean;
  resource_status?: string;
  resource_summary?: string;
}

export interface DeviceRuntimeDeviceInfo {
  os_name?: string;
  os_version?: string;
  os_arch?: string;
  platform?: string;
  hostname?: string;
  cpu_model?: string;
  cpu_cores?: number;
  memory_total?: number;
  disk_total?: number;
  disk_free?: number;
  friendly_text?: string;
  collected_at?: string;
  collection_error?: string;
}

export interface DeviceRuntimeNetworkInfo {
  status?: string;
  public_ip?: string;
  ip_country?: string;
  ip_region?: string;
  ip_city?: string;
  ip_region_text?: string;
  isp?: string;
  api_latency_ms?: number;
  device_latency_ms?: number;
  network_latency_ms?: number;
  collected_at?: string;
  collection_error?: string;
}

export interface DeviceRuntimeResourceUsage {
  cpu_percent?: number;
  process_cpu_percent?: number;
  memory_used?: number;
  memory_total?: number;
  memory_percent?: number;
  process_memory?: number;
  disk_free?: number;
  disk_total?: number;
  disk_percent?: number;
  collected_at?: string;
  collection_error?: string;
}

export interface DeviceRuntimeEffectiveKeepAliveConfig {
  enabled: boolean;
  keep_alive_count: number;
  config_source: string;
  config_source_label?: string;
  max_keep_alive_count?: number;
  memory_pressure_release?: boolean;
  memory_pressure_threshold?: number;
  low_memory_fallback_count?: number;
  matched_rule_label?: string;
  memory_total?: number;
  updated_at?: string;
}

export interface DeviceRuntimeHeartbeatResult {
  user_id: string;
  username: string;
  online_count: number;
  session: DeviceRuntimeSessionView;
  auth_mode?: string;
  auth_fallback?: boolean;
  pending_commands?: DeviceRuntimeCommandView[];
  social_keep_alive?: DeviceRuntimeEffectiveKeepAliveConfig;
  as_of: string;
}

export interface DeviceRuntimeUserClientsResult {
  user_id: string;
  username?: string;
  online_count: number;
  clients: DeviceRuntimeSessionView[];
  as_of: string;
}

export interface DeviceRuntimeCommandView {
  id: string;
  type: string;
  platform: 'telegram' | 'whatsapp' | 'all' | string;
  user_id?: string;
  device_id?: string;
  session_id?: string;
  account_id?: string;
  sync_mode?: string;
  reason?: string;
  status: string;
  requested_by?: string;
  message?: string;
  error_code?: string;
  contact_count?: number;
  uploaded_count?: number;
  payload?: Record<string, unknown>;
  created_at: string;
  updated_at: string;
  expires_at: string;
  delivered_at?: string;
  received_at?: string;
  started_at?: string;
  finished_at?: string;
}

export interface DeviceRuntimeCommandsResult {
  total: number;
  items: DeviceRuntimeCommandView[];
  as_of: string;
}

export interface DeviceRuntimePendingCommandsRequest {
  userId?: string;
  deviceId?: string;
  sessionId?: string;
}

export interface DeviceRuntimeCommandStatusReport {
  status: string;
  userId?: string;
  deviceId?: string;
  sessionId?: string;
  message?: string;
  errorCode?: string;
  contactCount?: number;
  uploadedCount?: number;
}

export interface DeviceRuntimeClient extends ServiceClient {
  heartbeat(request: DeviceRuntimeHeartbeatRequest, correlationId: string): Promise<DeviceRuntimeHeartbeatResult>;
  listUserClients(userId: string, correlationId: string): Promise<DeviceRuntimeUserClientsResult>;
  listPendingCommands(
    request: DeviceRuntimePendingCommandsRequest,
    correlationId: string
  ): Promise<DeviceRuntimeCommandsResult>;
  reportCommandStatus(
    commandId: string,
    request: DeviceRuntimeCommandStatusReport,
    correlationId: string
  ): Promise<DeviceRuntimeCommandView>;
}

export interface DeviceRuntimeClientOptions {
  baseUrl: string;
  getDeviceToken?: () => string | Promise<string | undefined> | undefined;
  getAccessToken?: () => string | Promise<string | undefined> | undefined;
  getDeviceId?: () => string | Promise<string | undefined> | undefined;
}

interface Kt4Envelope<T> {
  code?: string;
  message?: string;
  data?: T;
}

export class DeviceRuntimeRequestError extends Error {
  readonly status?: number;
  readonly code?: string;

  constructor(message: string, status?: number, code?: string) {
    super(message);
    this.name = 'DeviceRuntimeRequestError';
    this.status = status;
    this.code = code;
  }
}

function buildUrl(baseUrl: string, endpoint: string) {
  return new URL(endpoint, baseUrl);
}

function isRecoverableDeviceTokenError(error: unknown) {
  const text = `${error instanceof Error ? error.message : error ?? ''}`.toLowerCase();
  return (
    text.includes('401') ||
    text.includes('unauthorized') ||
    text.includes('auth_invalid_token') ||
    text.includes('auth_session_expired') ||
    text.includes('auth_session_replaced') ||
    text.includes('authorization token is invalid') ||
    text.includes('inactive session') ||
    text.includes('inactive token') ||
    text.includes('令牌无效') ||
    text.includes('kt4_device_token_missing')
  );
}

async function resolveRuntimeAuthorization(args: {
  getDeviceToken?: () => string | Promise<string | undefined> | undefined;
  getAccessToken?: () => string | Promise<string | undefined> | undefined;
}) {
  let deviceTokenError: unknown;
  try {
    const deviceToken = args.getDeviceToken ? await args.getDeviceToken() : undefined;
    if (typeof deviceToken === 'string' && deviceToken.trim()) {
      return { token: deviceToken.trim(), authMode: 'device_token' as const };
    }
    deviceTokenError = new Error('kt4_device_token_missing');
  } catch (error) {
    deviceTokenError = error;
  }

  if (args.getAccessToken && isRecoverableDeviceTokenError(deviceTokenError)) {
    const accessToken = await args.getAccessToken();
    if (typeof accessToken === 'string' && accessToken.trim()) {
      return { token: accessToken.trim(), authMode: 'access_token_fallback' as const };
    }
  }

  throw deviceTokenError instanceof Error ? deviceTokenError : new Error('kt4_device_token_missing');
}

async function sendDeviceRuntimeRequest<TPayload, TResponse>(args: {
  baseUrl: string;
  endpoint: string;
  method: 'GET' | 'POST';
  correlationId: string;
  payload?: TPayload;
  getDeviceToken?: () => string | Promise<string | undefined> | undefined;
  getAccessToken?: () => string | Promise<string | undefined> | undefined;
  getDeviceId?: () => string | Promise<string | undefined> | undefined;
  deviceId?: string;
}): Promise<TResponse> {
  const authorization = await resolveRuntimeAuthorization(args);
  const deviceId = args.deviceId ?? (args.getDeviceId ? await args.getDeviceId() : undefined);

  const url = buildUrl(args.baseUrl, args.endpoint);
  const headers = sanitizeHttpHeaders(
    Object.fromEntries(
      Object.entries({
        'Content-Type': 'application/json',
        'X-Trace-ID': args.correlationId,
        'X-Correlation-Id': args.correlationId,
        'X-KTC-Device-Id': deviceId,
        'X-KT4-Device-Auth-Mode': authorization.authMode,
        Authorization: `Bearer ${authorization.token}`
      }).filter((entry): entry is [string, string] => typeof entry[1] === 'string' && entry[1].trim().length > 0)
    )
  );
  const startedAt = Date.now();
  const body = args.method === 'GET' || args.payload === undefined ? undefined : JSON.stringify(args.payload);

  const response = await businessDnsFetch(url, markNetworkLogSkipHostFetch({
    method: args.method,
    headers,
    body
  }));
  const text = await response.text();
  emitCommunicationNetworkLog({
    serviceName: 'kt4-device-service',
    method: args.method,
    url: url.toString(),
    startedAt,
    endedAt: Date.now(),
    status: response.status,
    ok: response.ok,
    requestHeaders: headers,
    responseHeaders: headersToRecord(response.headers),
    requestBody: args.payload,
    responseBodyText: text,
    traceId: response.headers.get('x-trace-id') ?? response.headers.get('x-request-id') ?? undefined,
    correlationId: response.headers.get('x-correlation-id') ?? args.correlationId
  });

  let parsed: Kt4Envelope<TResponse> | undefined;
  if (text.trim()) {
    parsed = JSON.parse(text) as Kt4Envelope<TResponse>;
  }
  if (!response.ok || !parsed?.data) {
    throw new DeviceRuntimeRequestError(
      parsed?.message ?? parsed?.code ?? `${response.status} ${response.statusText}`.trim(),
      response.status,
      parsed?.code
    );
  }
  return parsed.data;
}

export function createDeviceRuntimeClient(options: DeviceRuntimeClientOptions): DeviceRuntimeClient {
  const info = createServiceClientInfo('kt4-device-service', options.baseUrl);

  return {
    info() {
      return info;
    },
    async heartbeat(request, correlationId) {
      return sendDeviceRuntimeRequest<
        {
          session_id: string;
          user_id: string;
          username: string;
          client_id: string;
          client_type: string;
          device_id: string;
          client_version: string;
          platform: string;
          device_info?: DeviceRuntimeDeviceInfo;
          network_info?: DeviceRuntimeNetworkInfo;
          resource_usage?: DeviceRuntimeResourceUsage;
        },
        DeviceRuntimeHeartbeatResult
      >({
        baseUrl: options.baseUrl,
        endpoint: '/api/v1/device/runtime/sessions/heartbeat',
        method: 'POST',
        correlationId,
        payload: {
          session_id: request.sessionId,
          user_id: request.userId,
          username: request.username,
          client_id: request.clientId,
          client_type: request.clientType,
          device_id: request.deviceId,
          client_version: request.clientVersion,
          platform: request.platform,
          device_info: request.deviceInfo,
          network_info: request.networkInfo,
          resource_usage: request.resourceUsage
        },
        getDeviceToken: options.getDeviceToken,
        getAccessToken: options.getAccessToken,
        getDeviceId: options.getDeviceId,
        deviceId: request.deviceId
      });
    },
    async listUserClients(userId, correlationId) {
      return sendDeviceRuntimeRequest<never, DeviceRuntimeUserClientsResult>({
        baseUrl: options.baseUrl,
        endpoint: `/api/v1/device/runtime/users/${encodeURIComponent(userId)}/clients`,
        method: 'GET',
        correlationId,
        getDeviceToken: options.getDeviceToken,
        getAccessToken: options.getAccessToken,
        getDeviceId: options.getDeviceId
      });
    },
    async listPendingCommands(request, correlationId) {
      const params = new URLSearchParams();
      if (request.userId) {
        params.set('user_id', request.userId);
      }
      if (request.deviceId) {
        params.set('device_id', request.deviceId);
      }
      if (request.sessionId) {
        params.set('session_id', request.sessionId);
      }
      const query = params.toString();
      return sendDeviceRuntimeRequest<never, DeviceRuntimeCommandsResult>({
        baseUrl: options.baseUrl,
        endpoint: `/api/v1/device/runtime/commands/pending${query ? `?${query}` : ''}`,
        method: 'GET',
        correlationId,
        getDeviceToken: options.getDeviceToken,
        getAccessToken: options.getAccessToken,
        getDeviceId: options.getDeviceId,
        deviceId: request.deviceId
      });
    },
    async reportCommandStatus(commandId, request, correlationId) {
      return sendDeviceRuntimeRequest<
        {
          status: string;
          user_id?: string;
          device_id?: string;
          session_id?: string;
          message?: string;
          error_code?: string;
          contact_count?: number;
          uploaded_count?: number;
        },
        DeviceRuntimeCommandView
      >({
        baseUrl: options.baseUrl,
        endpoint: `/api/v1/device/runtime/commands/${encodeURIComponent(commandId)}/status`,
        method: 'POST',
        correlationId,
        payload: {
          status: request.status,
          user_id: request.userId,
          device_id: request.deviceId,
          session_id: request.sessionId,
          message: request.message,
          error_code: request.errorCode,
          contact_count: request.contactCount,
          uploaded_count: request.uploadedCount
        },
        getDeviceToken: options.getDeviceToken,
        getAccessToken: options.getAccessToken,
        getDeviceId: options.getDeviceId,
        deviceId: request.deviceId
      });
    }
  };
}
