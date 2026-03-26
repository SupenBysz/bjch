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
}

interface StandardResponseEnvelope<TData = unknown> {
  success?: boolean;
  code?: number;
  data?: TData;
  msg?: string;
  error?: string;
  message?: string;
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

      try {
        const response = await fetch(buildUrl(options.baseUrl, request.endpoint, request.query), {
          method: request.method ?? 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Correlation-Id': request.context.correlationId,
            ...(options.defaultHeaders ?? {}),
            ...(request.headers ?? {})
          },
          body: request.payload === undefined || request.method === 'GET' ? undefined : JSON.stringify(request.payload),
          signal: controller.signal
        });

        const text = await response.text();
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
}

export function createConfiguredGateway(serviceName: string, options: ServiceClientFactoryOptions): [ServiceClientInfo, CommunicationGateway] {
  return [createServiceClientInfo(serviceName, options.baseUrl), createCommunicationGatewaySkeleton(options)];
}
