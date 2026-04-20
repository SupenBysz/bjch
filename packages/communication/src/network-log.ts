import type { NetworkLogEntryInputV1, NetworkLogSourceV1 } from '@kt4/contracts';

export const KT4_NETWORK_LOG_SKIP_HOST_FETCH = Symbol.for('kt4.network-log.skip-host-fetch');

export type CommunicationNetworkLogObserver = (entry: NetworkLogEntryInputV1) => void;

export interface CommunicationNetworkLogInput {
  source?: NetworkLogSourceV1;
  serviceName?: string;
  method: string;
  url: string;
  startedAt: number;
  endedAt: number;
  status?: number;
  ok?: boolean;
  requestHeaders?: Record<string, string>;
  responseHeaders?: Record<string, string>;
  requestBody?: unknown;
  responseBodyText?: string;
  error?: string;
  traceId?: string;
  correlationId?: string;
}

let observer: CommunicationNetworkLogObserver | undefined;

const BODY_PREVIEW_LIMIT = 32 * 1024;

function truncatePreview(value: string) {
  if (value.length <= BODY_PREVIEW_LIMIT) {
    return {
      preview: value,
      truncated: false
    };
  }
  return {
    preview: `${value.slice(0, BODY_PREVIEW_LIMIT)}\n...[truncated ${value.length - BODY_PREVIEW_LIMIT} chars]`,
    truncated: true
  };
}

function previewUnknownBody(value: unknown) {
  if (value === undefined || value === null) {
    return {
      preview: undefined,
      truncated: false
    };
  }
  if (typeof value === 'string') {
    return truncatePreview(value);
  }
  try {
    return truncatePreview(JSON.stringify(value, null, 2));
  } catch {
    return truncatePreview(String(value));
  }
}

function inferSource(source: NetworkLogSourceV1 | undefined, serviceName: string | undefined, url: string): NetworkLogSourceV1 {
  if (source) {
    return source;
  }
  const normalizedService = `${serviceName ?? ''}`.toLowerCase();
  const normalizedUrl = url.toLowerCase();
  if (normalizedService.includes('private') || normalizedUrl.includes('/api/v1/privacy/')) {
    return 'host.privateRuntime';
  }
  if (normalizedService.includes('plugin') || normalizedUrl.includes('/api/v1/plugin')) {
    return 'host.pluginRuntime';
  }
  if (normalizedService.includes('translation') || normalizedUrl.includes('/api/v1/translations/')) {
    return 'host.translationProvider';
  }
  return 'host.kt4Gateway';
}

export function markNetworkLogSkipHostFetch<T extends RequestInit>(init: T): T {
  Object.defineProperty(init, KT4_NETWORK_LOG_SKIP_HOST_FETCH, {
    configurable: true,
    enumerable: false,
    value: true
  });
  return init;
}

export function isNetworkLogSkipHostFetch(init: unknown) {
  return Boolean(init && typeof init === 'object' && (init as Record<symbol, unknown>)[KT4_NETWORK_LOG_SKIP_HOST_FETCH]);
}

export function setCommunicationNetworkLogObserver(nextObserver: CommunicationNetworkLogObserver | undefined) {
  observer = nextObserver;
}

export function emitCommunicationNetworkLog(input: CommunicationNetworkLogInput) {
  if (!observer) {
    return;
  }

  const requestBody = previewUnknownBody(input.requestBody);
  const responseBody = previewUnknownBody(input.responseBodyText);
  const startedAt = new Date(input.startedAt).toISOString();
  const endedAt = new Date(input.endedAt).toISOString();
  const entry: NetworkLogEntryInputV1 = {
    channel: 'host',
    source: inferSource(input.source, input.serviceName, input.url),
    serviceName: input.serviceName,
    method: input.method.toUpperCase(),
    url: input.url,
    status: input.status,
    ok: input.ok,
    durationMs: Math.max(0, input.endedAt - input.startedAt),
    startedAt,
    endedAt,
    requestHeaders: input.requestHeaders,
    responseHeaders: input.responseHeaders,
    requestBodyPreview: requestBody.preview,
    responseBodyPreview: responseBody.preview,
    requestBodyTruncated: requestBody.truncated,
    responseBodyTruncated: responseBody.truncated,
    error: input.error,
    traceId: input.traceId,
    correlationId: input.correlationId,
    redacted: false
  };

  observer(entry);
}

export function headersToRecord(headers: Headers) {
  return Object.fromEntries(headers.entries());
}
