import {
  emitCommunicationNetworkLog,
  headersToRecord,
  markNetworkLogSkipHostFetch
} from './network-log';
import { businessDnsFetch, type BusinessDnsBaseFetch } from './business-dns';

export interface RequestContext {
  correlationId: string;
  timeoutMs: number;
}

export interface RequestEnvelope<TPayload = unknown> {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  endpoint: string;
  payload?: TPayload;
  query?: Record<string, string | number | boolean | undefined>;
  headers?: Record<string, string>;
  context: RequestContext;
}

export interface ResponseEnvelope<TData = unknown> {
  success: boolean;
  status?: number;
  data?: TData;
  error?: string;
}

export interface CommunicationGateway {
  send<TPayload, TResponse>(request: RequestEnvelope<TPayload>): Promise<ResponseEnvelope<TResponse>>;
}

export interface CommunicationGatewayOptions {
  baseUrl: string;
  defaultHeaders?: Record<string, string>;
  serviceName?: string;
  fetchImpl?: BusinessDnsBaseFetch;
}

interface StandardResponseEnvelope<TData = unknown> {
  success?: boolean;
  code?: number;
  data?: TData;
  msg?: string;
  error?: string;
  message?: string;
}

function hashHeaderValue(value: string) {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619) >>> 0;
  }
  return hash.toString(16).padStart(8, '0');
}

export function sanitizeHttpHeaderValue(value: string, fallbackPrefix = 'kt4-header') {
  const normalized = `${value ?? ''}`.replace(/[\r\n]/g, ' ').trim();
  if (!normalized) {
    return '';
  }
  if (/^[\x20-\x7e]+$/.test(normalized)) {
    return normalized;
  }

  const slug = normalized
    .replace(/[^\x20-\x7e]+/g, '-')
    .replace(/[^A-Za-z0-9._~:-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 48);
  const hash = hashHeaderValue(normalized);
  return slug ? `${fallbackPrefix}-${slug}-${hash}` : `${fallbackPrefix}-${hash}`;
}

export function sanitizeHttpHeaders(headers: Record<string, string>) {
  return Object.fromEntries(
    Object.entries(headers).map(([key, value]) => [key, sanitizeHttpHeaderValue(value, key.toLowerCase())])
  );
}

const FETCH_FORBIDDEN_HEADER_NAMES = new Set([
  'accept-charset',
  'accept-encoding',
  'access-control-request-headers',
  'access-control-request-method',
  'connection',
  'content-length',
  'cookie',
  'cookie2',
  'date',
  'dnt',
  'expect',
  'host',
  'keep-alive',
  'origin',
  'referer',
  'te',
  'trailer',
  'transfer-encoding',
  'upgrade',
  'via'
]);

export function isFetchForbiddenHeaderName(name: string) {
  const normalized = `${name ?? ''}`.trim().toLowerCase();
  return (
    FETCH_FORBIDDEN_HEADER_NAMES.has(normalized) ||
    normalized.startsWith('proxy-') ||
    normalized.startsWith('sec-')
  );
}

export function filterFetchForbiddenHeaders(headers: Record<string, string>) {
  return Object.fromEntries(
    Object.entries(headers).filter(([key]) => !isFetchForbiddenHeaderName(key))
  );
}

function buildUrl(baseUrl: string, endpoint: string, query?: Record<string, string | number | boolean | undefined>) {
  const url = new URL(endpoint, baseUrl);
  if (query) {
    Object.entries(query).forEach(([key, value]) => {
      if (value !== undefined) {
        url.searchParams.set(key, String(value));
      }
    });
  }
  return url;
}

export function createCommunicationGatewaySkeleton(options?: CommunicationGatewayOptions): CommunicationGateway {
  return {
    async send<TPayload, TResponse>(request: RequestEnvelope<TPayload>): Promise<ResponseEnvelope<TResponse>> {
      if (!options) {
        return {
          success: false,
          error: 'not_configured'
        };
      }

      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), request.context.timeoutMs);
      const method = request.method ?? 'POST';
      const url = buildUrl(options.baseUrl, request.endpoint, request.query);
      const headers = sanitizeHttpHeaders({
        'Content-Type': 'application/json',
        'X-Correlation-Id': request.context.correlationId,
        ...(options.defaultHeaders ?? {}),
        ...(request.headers ?? {})
      });
      const body = request.payload === undefined || method === 'GET' ? undefined : JSON.stringify(request.payload);
      const startedAt = Date.now();

      try {
        const response = await businessDnsFetch(
          url,
          markNetworkLogSkipHostFetch({
            method,
            headers,
            body,
            signal: controller.signal
          }),
          { baseFetch: options.fetchImpl }
        );

        const text = await response.text();
        emitCommunicationNetworkLog({
          serviceName: options.serviceName,
          method,
          url: url.toString(),
          startedAt,
          endedAt: Date.now(),
          status: response.status,
          ok: response.ok,
          requestHeaders: headers,
          responseHeaders: headersToRecord(response.headers),
          requestBody: request.payload,
          responseBodyText: text,
          traceId: response.headers.get('x-trace-id') ?? response.headers.get('x-request-id') ?? undefined,
          correlationId: response.headers.get('x-correlation-id') ?? request.context.correlationId
        });
        const contentType = response.headers.get('content-type') ?? '';
        const looksLikeJSON = contentType.includes('application/json') || /^[\[{]/.test(text.trim());
        const parsed = text && looksLikeJSON ? (JSON.parse(text) as StandardResponseEnvelope<TResponse> | TResponse) : undefined;
        const standard =
          parsed && typeof parsed === 'object' && 'success' in parsed ? (parsed as StandardResponseEnvelope<TResponse>) : undefined;

        if (standard) {
          return {
            success: Boolean(standard.success),
            status: response.status,
            data: standard.data,
            error: standard.success ? undefined : (standard.msg ?? standard.error ?? standard.message ?? text ?? response.statusText)
          };
        }

        return {
          success: response.ok,
          status: response.status,
          data: parsed as TResponse | undefined,
          error: response.ok ? undefined : text || `${response.status} ${response.statusText}`.trim()
        };
      } catch (error) {
        emitCommunicationNetworkLog({
          serviceName: options.serviceName,
          method,
          url: url.toString(),
          startedAt,
          endedAt: Date.now(),
          requestHeaders: headers,
          requestBody: request.payload,
          error: error instanceof Error ? error.message : 'request_failed',
          correlationId: request.context.correlationId
        });
        return {
          success: false,
          error: error instanceof Error ? error.message : 'request_failed'
        };
      } finally {
        clearTimeout(timeout);
      }
    }
  };
}

export function createRequestContext(correlationId: string, timeoutMs = 10_000): RequestContext {
  return {
    correlationId,
    timeoutMs
  };
}

export function createGetRequest(endpoint: string, correlationId: string, query?: Record<string, string | number | boolean | undefined>): RequestEnvelope<never> {
  return {
    method: 'GET',
    endpoint,
    query,
    context: createRequestContext(correlationId)
  };
}

export function createPostRequest<TPayload>(endpoint: string, correlationId: string, payload: TPayload): RequestEnvelope<TPayload> {
  return {
    method: 'POST',
    endpoint,
    payload,
    context: createRequestContext(correlationId)
  };
}

export interface ServiceClientInfo {
  serviceName: string;
  baseUrl: string;
}

export interface ServiceClient {
  info(): ServiceClientInfo;
}

export function createServiceClientInfo(serviceName: string, baseUrl: string): ServiceClientInfo {
  return { serviceName, baseUrl };
}

export interface ServiceClientFactoryOptions {
  baseUrl: string;
  defaultHeaders?: Record<string, string>;
  fetchImpl?: BusinessDnsBaseFetch;
}

export function createConfiguredGateway(serviceName: string, options: ServiceClientFactoryOptions): [ServiceClientInfo, CommunicationGateway] {
  return [createServiceClientInfo(serviceName, options.baseUrl), createCommunicationGatewaySkeleton({ ...options, serviceName })];
}
