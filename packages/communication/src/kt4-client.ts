import { createServiceClientInfo, sanitizeHttpHeaders, type ServiceClientInfo } from './client';
import {
  emitCommunicationNetworkLog,
  headersToRecord,
  markNetworkLogSkipHostFetch
} from './network-log';
import { businessDnsFetch, type BusinessDnsBaseFetch } from './business-dns';

export type Kt4ContractMode = 'kt4';

export interface Kt4IdentityProjection {
  memberId?: string;
  tenantId?: string;
  customerId?: string;
}

export interface Kt4GatewayOptions {
  baseUrl: string;
  defaultHeaders?: Record<string, string>;
  serviceName?: string;
  fetchImpl?: BusinessDnsBaseFetch;
}

export interface Kt4RequestEnvelope<TPayload = unknown> {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  endpoint: string;
  payload?: TPayload;
  query?: Record<string, string | number | boolean | undefined>;
  headers?: Record<string, string>;
  correlationId: string;
  timeoutMs?: number;
}

export interface Kt4ResponseEnvelope<TData = unknown> {
  success: boolean;
  status?: number;
  code?: string;
  data?: TData;
  error?: string;
  traceId?: string;
  correlationId?: string;
}

export interface Kt4Gateway {
  send<TPayload, TResponse>(request: Kt4RequestEnvelope<TPayload>): Promise<Kt4ResponseEnvelope<TResponse>>;
}

interface Kt4ServerEnvelope<TData = unknown> {
  success?: boolean;
  code?: string;
  message?: string;
  data?: TData;
  trace_id?: string;
  correlationId?: string;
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

function mergeIdentityValue(primary?: string, secondary?: string) {
  const primaryValue = primary?.trim();
  if (primaryValue) {
    return primaryValue;
  }

  const secondaryValue = secondary?.trim();
  if (secondaryValue) {
    return secondaryValue;
  }

  return undefined;
}

function isKt4ServerEnvelope<TData>(value: unknown): value is Kt4ServerEnvelope<TData> {
  return Boolean(value) && typeof value === 'object' && ('code' in (value as object) || 'success' in (value as object));
}

function normalizeServerEnvelope<TData>(
  response: Response,
  text: string,
  parsed?: Kt4ServerEnvelope<TData> | TData
): Kt4ResponseEnvelope<TData> {
  const envelope = isKt4ServerEnvelope<TData>(parsed) ? parsed : undefined;
  const success = response.ok && (envelope?.success ?? true);
  const error = success
    ? undefined
    : envelope?.message ?? (text.trim() || `${response.status} ${response.statusText}`.trim());

  return {
    success,
    status: response.status,
    code: envelope?.code,
    data: envelope ? envelope.data : (parsed as TData | undefined),
    error,
    traceId: envelope?.trace_id,
    correlationId: envelope?.correlationId
  };
}

export function mergeKt4IdentityProjection(
  defaultIdentity?: Kt4IdentityProjection,
  overrideIdentity?: Kt4IdentityProjection
): Kt4IdentityProjection | undefined {
  const merged: Kt4IdentityProjection = {
    memberId: mergeIdentityValue(overrideIdentity?.memberId, defaultIdentity?.memberId),
    tenantId: mergeIdentityValue(overrideIdentity?.tenantId, defaultIdentity?.tenantId),
    customerId: mergeIdentityValue(overrideIdentity?.customerId, defaultIdentity?.customerId)
  };

  if (!merged.memberId && !merged.tenantId && !merged.customerId) {
    return undefined;
  }

  return merged;
}

export function resolveKt4MemberId(identity?: Kt4IdentityProjection) {
  const memberId = identity?.memberId?.trim();
  if (!memberId) {
    throw new Error('kt4_member_id_required');
  }
  return memberId;
}

export function resolveKt4TenantId(identity?: Kt4IdentityProjection) {
  const tenantId = identity?.tenantId?.trim();
  if (!tenantId) {
    throw new Error('kt4_tenant_id_required');
  }
  return tenantId;
}

export function createKt4IdentityQuery(identity?: Kt4IdentityProjection) {
  if (!identity) {
    return undefined;
  }

  return {
    memberId: identity.memberId,
    tenantId: identity.tenantId,
    customerId: identity.customerId
  };
}

export function createKt4Gateway(options: Kt4GatewayOptions): Kt4Gateway {
  return {
    async send<TPayload, TResponse>(request: Kt4RequestEnvelope<TPayload>): Promise<Kt4ResponseEnvelope<TResponse>> {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), request.timeoutMs ?? 10_000);
      const method = request.method ?? 'POST';
      const url = buildUrl(options.baseUrl, request.endpoint, request.query);
      const headers = sanitizeHttpHeaders({
        'Content-Type': 'application/json',
        'X-Trace-ID': request.correlationId,
        'X-Correlation-Id': request.correlationId,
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
          correlationId: response.headers.get('x-correlation-id') ?? request.correlationId
        });
        const contentType = response.headers.get('content-type') ?? '';
        const looksLikeJSON = contentType.includes('application/json') || /^[\[{]/.test(text.trim());
        const parsed = text && looksLikeJSON ? ((JSON.parse(text) as Kt4ServerEnvelope<TResponse> | TResponse)) : undefined;

        return normalizeServerEnvelope<TResponse>(response, text, parsed);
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
          correlationId: request.correlationId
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

export function createKt4ConfiguredGateway(serviceName: string, options: Kt4GatewayOptions): [ServiceClientInfo, Kt4Gateway] {
  return [createServiceClientInfo(serviceName, options.baseUrl), createKt4Gateway({ ...options, serviceName })];
}
