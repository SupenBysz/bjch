import { createServiceClientInfo, sanitizeHttpHeaders, type ServiceClient } from './client';
import {
  emitCommunicationNetworkLog,
  headersToRecord,
  markNetworkLogSkipHostFetch
} from './network-log';
import { businessDnsFetch, type BusinessDnsBaseFetch } from './business-dns';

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
  runtimeSummary?: DeviceRuntimeSummary;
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
  runtime_summary?: DeviceRuntimeSummary;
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
  app_process_memory?: number;
  app_process_count?: number;
  renderer_process_count?: number;
  disk_free?: number;
  disk_total?: number;
  disk_percent?: number;
  collected_at?: string;
  collection_error?: string;
}

export interface DeviceRuntimePlatformInstanceSummary {
  platform: string;
  instance_count?: number;
  logged_in_count?: number;
  active_account_id?: string;
}

export interface DeviceRuntimeSummary {
  open_instance_count?: number;
  keep_alive_instance_count?: number;
  keep_alive_limit?: number;
  runtime_window_count?: number;
  logged_in_social_count?: number;
  active_platform?: string;
  active_account_id?: string;
  active_instance_id?: string;
  plugin_issue_count?: number;
  plugin_loaded_count?: number;
  plugin_effective_count?: number;
  platform_instances?: DeviceRuntimePlatformInstanceSummary[];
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

export interface DeviceRuntimeDiagnosticItem {
  key: string;
  label: string;
  status: string;
  message?: string;
  platform?: string;
  pluginId?: string;
  version?: string;
  detail?: string;
  updatedAt?: string;
}

export interface DeviceRuntimePlatformVersionInfo {
  platform: string;
  webVersion?: string;
  pluginId?: string;
  pluginName?: string;
  version?: string;
  status?: string;
  message?: string;
}

export interface DeviceRuntimeProcessMetric {
  processName: string;
  pid?: number;
  cpuPercent?: number;
  memoryBytes?: number;
  diskReadBytes?: number;
  diskWriteBytes?: number;
  networkRxBytes?: number;
  networkTxBytes?: number;
  sampleMethod?: string;
  confidence?: string;
}

export interface DeviceRuntimeDiagnosticReportRequest {
  reportId?: string;
  type: 'plugin_diagnostics' | 'performance_metrics' | string;
  commandId?: string;
  deviceId: string;
  userId?: string;
  username?: string;
  sessionId?: string;
  clientVersion?: string;
  os?: string;
  arch?: string;
  status: string;
  summary?: string;
  errorCode?: string;
  message?: string;
  durationSeconds?: number;
  sampleIntervalSeconds?: number;
  collectionMethod?: string;
  items?: DeviceRuntimeDiagnosticItem[];
  platformVersions?: DeviceRuntimePlatformVersionInfo[];
  topCPU?: DeviceRuntimeProcessMetric[];
  topMemory?: DeviceRuntimeProcessMetric[];
  topDiskIO?: DeviceRuntimeProcessMetric[];
  topNetworkIO?: DeviceRuntimeProcessMetric[];
}

export interface DeviceRuntimeDiagnosticReportView {
  report_id: string;
  type: string;
  command_id?: string;
  device_id: string;
  user_id?: string;
  username?: string;
  session_id?: string;
  client_version?: string;
  os?: string;
  arch?: string;
  status: string;
  summary?: string;
  error_code?: string;
  message?: string;
  duration_seconds?: number;
  sample_interval_seconds?: number;
  collection_method?: string;
  created_at: string;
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
  reportDiagnostic(
    request: DeviceRuntimeDiagnosticReportRequest,
    correlationId: string
  ): Promise<DeviceRuntimeDiagnosticReportView>;
}

export interface DeviceRuntimeClientOptions {
  baseUrl: string;
  getDeviceToken?: () => string | Promise<string | undefined> | undefined;
  getAccessToken?: () => string | Promise<string | undefined> | undefined;
  getDeviceId?: () => string | Promise<string | undefined> | undefined;
  fetchImpl?: BusinessDnsBaseFetch;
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
  fetchImpl?: BusinessDnsBaseFetch;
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

  const response = await businessDnsFetch(
    url,
    markNetworkLogSkipHostFetch({
      method: args.method,
      headers,
      body
    }),
    { baseFetch: args.fetchImpl }
  );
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
          runtime_summary?: DeviceRuntimeSummary;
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
          resource_usage: request.resourceUsage,
          runtime_summary: request.runtimeSummary
        },
        getDeviceToken: options.getDeviceToken,
        getAccessToken: options.getAccessToken,
        getDeviceId: options.getDeviceId,
        deviceId: request.deviceId,
        fetchImpl: options.fetchImpl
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
        getDeviceId: options.getDeviceId,
        fetchImpl: options.fetchImpl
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
        deviceId: request.deviceId,
        fetchImpl: options.fetchImpl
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
        deviceId: request.deviceId,
        fetchImpl: options.fetchImpl
      });
    },
    async reportDiagnostic(request, correlationId) {
      return sendDeviceRuntimeRequest<
        {
          report_id?: string;
          type: string;
          command_id?: string;
          device_id: string;
          user_id?: string;
          username?: string;
          session_id?: string;
          client_version?: string;
          os?: string;
          arch?: string;
          status: string;
          summary?: string;
          error_code?: string;
          message?: string;
          duration_seconds?: number;
          sample_interval_seconds?: number;
          collection_method?: string;
          items?: Array<{
            key: string;
            label: string;
            status: string;
            message?: string;
            platform?: string;
            plugin_id?: string;
            version?: string;
            detail?: string;
            updated_at?: string;
          }>;
          platform_versions?: Array<{
            platform: string;
            web_version?: string;
            plugin_id?: string;
            plugin_name?: string;
            version?: string;
            status?: string;
            message?: string;
          }>;
          top_cpu?: Array<{
            process_name: string;
            pid?: number;
            cpu_percent?: number;
            memory_bytes?: number;
            disk_read_bytes?: number;
            disk_write_bytes?: number;
            network_rx_bytes?: number;
            network_tx_bytes?: number;
            sample_method?: string;
            confidence?: string;
          }>;
          top_memory?: Array<{
            process_name: string;
            pid?: number;
            cpu_percent?: number;
            memory_bytes?: number;
            disk_read_bytes?: number;
            disk_write_bytes?: number;
            network_rx_bytes?: number;
            network_tx_bytes?: number;
            sample_method?: string;
            confidence?: string;
          }>;
          top_disk_io?: Array<{
            process_name: string;
            pid?: number;
            cpu_percent?: number;
            memory_bytes?: number;
            disk_read_bytes?: number;
            disk_write_bytes?: number;
            network_rx_bytes?: number;
            network_tx_bytes?: number;
            sample_method?: string;
            confidence?: string;
          }>;
          top_network_io?: Array<{
            process_name: string;
            pid?: number;
            cpu_percent?: number;
            memory_bytes?: number;
            disk_read_bytes?: number;
            disk_write_bytes?: number;
            network_rx_bytes?: number;
            network_tx_bytes?: number;
            sample_method?: string;
            confidence?: string;
          }>;
        },
        DeviceRuntimeDiagnosticReportView
      >({
        baseUrl: options.baseUrl,
        endpoint: '/api/v1/device/runtime/diagnostic-reports',
        method: 'POST',
        correlationId,
        payload: {
          report_id: request.reportId,
          type: request.type,
          command_id: request.commandId,
          device_id: request.deviceId,
          user_id: request.userId,
          username: request.username,
          session_id: request.sessionId,
          client_version: request.clientVersion,
          os: request.os,
          arch: request.arch,
          status: request.status,
          summary: request.summary,
          error_code: request.errorCode,
          message: request.message,
          duration_seconds: request.durationSeconds,
          sample_interval_seconds: request.sampleIntervalSeconds,
          collection_method: request.collectionMethod,
          items: request.items?.map((item) => ({
            key: item.key,
            label: item.label,
            status: item.status,
            message: item.message,
            platform: item.platform,
            plugin_id: item.pluginId,
            version: item.version,
            detail: item.detail,
            updated_at: item.updatedAt
          })),
          platform_versions: request.platformVersions?.map((item) => ({
            platform: item.platform,
            web_version: item.webVersion,
            plugin_id: item.pluginId,
            plugin_name: item.pluginName,
            version: item.version,
            status: item.status,
            message: item.message
          })),
          top_cpu: request.topCPU?.map(toRuntimeProcessMetricPayload),
          top_memory: request.topMemory?.map(toRuntimeProcessMetricPayload),
          top_disk_io: request.topDiskIO?.map(toRuntimeProcessMetricPayload),
          top_network_io: request.topNetworkIO?.map(toRuntimeProcessMetricPayload)
        },
        getDeviceToken: options.getDeviceToken,
        getAccessToken: options.getAccessToken,
        getDeviceId: options.getDeviceId,
        deviceId: request.deviceId,
        fetchImpl: options.fetchImpl
      });
    }
  };
}

function toRuntimeProcessMetricPayload(metric: DeviceRuntimeProcessMetric) {
  return {
    process_name: metric.processName,
    pid: metric.pid,
    cpu_percent: metric.cpuPercent,
    memory_bytes: metric.memoryBytes,
    disk_read_bytes: metric.diskReadBytes,
    disk_write_bytes: metric.diskWriteBytes,
    network_rx_bytes: metric.networkRxBytes,
    network_tx_bytes: metric.networkTxBytes,
    sample_method: metric.sampleMethod,
    confidence: metric.confidence
  };
}
