import { createServiceClientInfo, sanitizeHttpHeaders, type ServiceClientInfo } from './client';

export type Kt4ContractMode = 'kt4';

export interface Kt4IdentityProjection {
  memberId?: string;
  tenantId?: string;
  customerId?: string;
}

export interface Kt4GatewayOptions {
  baseUrl: string;
  defaultHeaders?: Record<string, string>;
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

      try {
        const response = await fetch(buildUrl(options.baseUrl, request.endpoint, request.query), {
          method: request.method ?? 'POST',
          headers: sanitizeHttpHeaders({
            'Content-Type': 'application/json',
            'X-Trace-ID': request.correlationId,
            'X-Correlation-Id': request.correlationId,
            ...(options.defaultHeaders ?? {}),
            ...(request.headers ?? {})
          }),
          body: request.payload === undefined || request.method === 'GET' ? undefined : JSON.stringify(request.payload),
          signal: controller.signal
        });

        const text = await response.text();
        const contentType = response.headers.get('content-type') ?? '';
        const looksLikeJSON = contentType.includes('application/json') || /^[\[{]/.test(text.trim());
        const parsed = text && looksLikeJSON ? ((JSON.parse(text) as Kt4ServerEnvelope<TResponse> | TResponse)) : undefined;

        return normalizeServerEnvelope<TResponse>(response, text, parsed);
      } catch (error) {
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
  return [createServiceClientInfo(serviceName, options.baseUrl), createKt4Gateway(options)];
}
