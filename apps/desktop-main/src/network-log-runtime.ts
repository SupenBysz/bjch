import type { Session } from 'electron';
import type { NetworkLogEntryInputV1, NetworkLogEntryV1, NetworkLogSnapshotV1, NetworkLogSourceV1 } from '@kt4/contracts';

const HOST_FETCH_SKIP_SYMBOL = Symbol.for('kt4.network-log.skip-host-fetch');
const BODY_PREVIEW_LIMIT = 32 * 1024;
const DEFAULT_CAPACITY = 1000;
const PENDING_WEB_REQUEST_TTL_MS = 2 * 60_000;
const PENDING_WEB_REQUEST_PRUNE_INTERVAL_MS = 60_000;
const PENDING_WEB_REQUEST_MAX_ENTRIES = 2000;

type ElectronNetModule = typeof import('electron').net;

export interface NetworkLogRuntimeOptions {
  capacity?: number;
  now?: () => Date;
  onEntry?: (entry: NetworkLogEntryV1) => void;
}

export interface NetworkLogRuntime {
  append(input: NetworkLogEntryInputV1): NetworkLogEntryV1 | null;
  snapshot(): NetworkLogSnapshotV1;
  clear(): NetworkLogSnapshotV1;
  setEnabled(enabled: boolean): NetworkLogSnapshotV1;
  installHostFetchHook(): void;
  installNetFetchHook(netModule: ElectronNetModule): void;
  installWebContentsSessionHook(targetSession: Session): void;
}

interface PendingWebRequest {
  method: string;
  url: string;
  startedAtMs: number;
  startedAt: string;
  requestHeaders?: Record<string, string>;
  responseHeaders?: Record<string, string>;
}

function normalizeError(error: unknown) {
  return error instanceof Error ? error.message : String(error ?? 'request_failed');
}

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

function previewBody(value: unknown) {
  if (value === undefined || value === null) {
    return {
      preview: undefined,
      truncated: false
    };
  }

  if (typeof value === 'string') {
    return truncatePreview(value);
  }

  if (value instanceof URLSearchParams) {
    return truncatePreview(value.toString());
  }

  if (ArrayBuffer.isView(value)) {
    return {
      preview: `[${value.constructor.name} ${value.byteLength} bytes]`,
      truncated: false
    };
  }

  if (value instanceof ArrayBuffer) {
    return {
      preview: `[ArrayBuffer ${value.byteLength} bytes]`,
      truncated: false
    };
  }

  if (typeof Blob !== 'undefined' && value instanceof Blob) {
    return {
      preview: `[Blob ${value.type || 'application/octet-stream'} ${value.size} bytes]`,
      truncated: false
    };
  }

  if (typeof FormData !== 'undefined' && value instanceof FormData) {
    return {
      preview: '[FormData]',
      truncated: false
    };
  }

  try {
    return truncatePreview(JSON.stringify(value, null, 2));
  } catch {
    return truncatePreview(String(value));
  }
}

function headersToRecord(headers: Headers | undefined | null): Record<string, string> | undefined {
  if (!headers) {
    return undefined;
  }
  return Object.fromEntries(headers.entries());
}

function normalizeRequestHeaders(headers: HeadersInit | undefined) {
  if (!headers) {
    return undefined;
  }
  return Object.fromEntries(new Headers(headers).entries());
}

function normalizeElectronHeaders(headers: Record<string, string | string[]> | undefined) {
  if (!headers) {
    return undefined;
  }
  return Object.fromEntries(
    Object.entries(headers).map(([key, value]) => [key, Array.isArray(value) ? value.join(', ') : String(value)])
  );
}

function resolveRequestInfo(input: RequestInfo | URL, init?: RequestInit) {
  if (typeof Request !== 'undefined' && input instanceof Request) {
    return {
      url: input.url,
      method: init?.method ?? input.method ?? 'GET',
      headers: normalizeRequestHeaders(init?.headers ?? input.headers),
      body: init?.body
    };
  }

  return {
    url: input instanceof URL ? input.toString() : String(input),
    method: init?.method ?? 'GET',
    headers: normalizeRequestHeaders(init?.headers),
    body: init?.body
  };
}

function shouldSkipHostFetch(init: RequestInit | undefined) {
  return Boolean(init && (init as Record<symbol, unknown>)[HOST_FETCH_SKIP_SYMBOL]);
}

function isResponseBodyPreviewable(response: Response) {
  const contentLength = Number.parseInt(response.headers.get('content-length') ?? '', 10);
  if (Number.isFinite(contentLength) && contentLength > BODY_PREVIEW_LIMIT * 4) {
    return false;
  }

  const contentType = response.headers.get('content-type')?.toLowerCase() ?? '';
  if (!contentType) {
    return true;
  }

  return (
    contentType.includes('json') ||
    contentType.includes('text') ||
    contentType.includes('xml') ||
    contentType.includes('x-www-form-urlencoded')
  );
}

async function previewResponseBody(response: Response) {
  if (!isResponseBodyPreviewable(response)) {
    return {
      preview: `[body omitted: ${response.headers.get('content-type') ?? 'binary'}]`,
      truncated: false
    };
  }

  try {
    const text = await response.clone().text();
    return previewBody(text);
  } catch (error) {
    return {
      preview: `[body unavailable: ${normalizeError(error)}]`,
      truncated: false
    };
  }
}

function inferSource(defaultSource: NetworkLogSourceV1, url: string): NetworkLogSourceV1 {
  const normalized = url.toLowerCase();
  if (normalized.includes('/api/v1/privacy/')) {
    return 'host.privateRuntime';
  }
  if (normalized.includes('/api/v1/translations/') || normalized.includes('translate.googleapis.com')) {
    return 'host.translationProvider';
  }
  if (normalized.includes('/api/v1/plugin')) {
    return 'host.pluginRuntime';
  }
  return defaultSource;
}

function extractTraceId(headers?: Record<string, string>) {
  return headers?.['x-trace-id'] ?? headers?.['x-request-id'] ?? headers?.['trace-id'];
}

function extractCorrelationId(headers?: Record<string, string>) {
  return headers?.['x-correlation-id'] ?? headers?.['correlation-id'];
}

export function createNetworkLogRuntime(options: NetworkLogRuntimeOptions = {}): NetworkLogRuntime {
  const capacity = Math.max(1, options.capacity ?? DEFAULT_CAPACITY);
  const now = options.now ?? (() => new Date());
  const entries: NetworkLogEntryV1[] = [];
  const pendingWebRequests = new Map<string, PendingWebRequest>();
  let enabled = true;
  let sequence = 0;
  let droppedCount = 0;
  let hostFetchHookInstalled = false;
  let netFetchHookInstalled = false;
  let webContentsHookInstalled = false;
  let pendingWebRequestPruneTimer: NodeJS.Timeout | null = null;
  let updatedAt = now().toISOString();

  function append(input: NetworkLogEntryInputV1): NetworkLogEntryV1 | null {
    if (!enabled) {
      return null;
    }

    sequence += 1;
    const entry: NetworkLogEntryV1 = {
      ...input,
      id: input.id ?? `network-log-${sequence}`,
      sequence: input.sequence ?? sequence,
      method: input.method.toUpperCase(),
      url: input.url,
      requestHeaders: input.requestHeaders,
      responseHeaders: input.responseHeaders,
      redacted: input.redacted
    };

    entries.push(entry);
    while (entries.length > capacity) {
      entries.shift();
      droppedCount += 1;
    }

    updatedAt = now().toISOString();
    options.onEntry?.(entry);
    return entry;
  }

  function snapshot(): NetworkLogSnapshotV1 {
    prunePendingWebRequests();
    return {
      enabled,
      capacity,
      total: entries.length,
      droppedCount,
      updatedAt,
      entries: [...entries]
    };
  }

  function clear(): NetworkLogSnapshotV1 {
    entries.length = 0;
    droppedCount = 0;
    updatedAt = now().toISOString();
    return snapshot();
  }

  function setEnabled(nextEnabled: boolean): NetworkLogSnapshotV1 {
    enabled = nextEnabled;
    updatedAt = now().toISOString();
    return snapshot();
  }

  function installHostFetchHook() {
    if (hostFetchHookInstalled || typeof globalThis.fetch !== 'function') {
      return;
    }

    hostFetchHookInstalled = true;
    const originalFetch = globalThis.fetch.bind(globalThis);
    globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      if (shouldSkipHostFetch(init)) {
        return originalFetch(input, init);
      }

      const request = resolveRequestInfo(input, init);
      const startedAtMs = Date.now();
      const requestBody = previewBody(request.body);

      try {
        const response = await originalFetch(input, init);
        const responseBody = await previewResponseBody(response);
        const responseHeaders = headersToRecord(response.headers);
        const endedAtMs = Date.now();
        append({
          channel: 'host',
          source: inferSource('host.fetch', request.url),
          method: request.method,
          url: request.url,
          status: response.status,
          ok: response.ok,
          durationMs: Math.max(0, endedAtMs - startedAtMs),
          startedAt: new Date(startedAtMs).toISOString(),
          endedAt: new Date(endedAtMs).toISOString(),
          requestHeaders: request.headers,
          responseHeaders,
          requestBodyPreview: requestBody.preview,
          responseBodyPreview: responseBody.preview,
          requestBodyTruncated: requestBody.truncated,
          responseBodyTruncated: responseBody.truncated,
          traceId: extractTraceId(responseHeaders) ?? extractTraceId(request.headers),
          correlationId: extractCorrelationId(responseHeaders) ?? extractCorrelationId(request.headers),
          redacted: false
        });
        return response;
      } catch (error) {
        const endedAtMs = Date.now();
        append({
          channel: 'host',
          source: inferSource('host.fetch', request.url),
          method: request.method,
          url: request.url,
          ok: false,
          durationMs: Math.max(0, endedAtMs - startedAtMs),
          startedAt: new Date(startedAtMs).toISOString(),
          endedAt: new Date(endedAtMs).toISOString(),
          requestHeaders: request.headers,
          requestBodyPreview: requestBody.preview,
          requestBodyTruncated: requestBody.truncated,
          error: normalizeError(error),
          traceId: extractTraceId(request.headers),
          correlationId: extractCorrelationId(request.headers),
          redacted: false
        });
        throw error;
      }
    }) as typeof fetch;
  }

  function installNetFetchHook(netModule: ElectronNetModule) {
    if (netFetchHookInstalled || typeof netModule.fetch !== 'function') {
      return;
    }

    netFetchHookInstalled = true;
    const originalFetch = netModule.fetch.bind(netModule);
    (netModule as unknown as { fetch: typeof netModule.fetch }).fetch = (async (input, init) => {
      const request = resolveRequestInfo(input as RequestInfo | URL, init as RequestInit | undefined);
      const startedAtMs = Date.now();
      const requestBody = previewBody((init as RequestInit | undefined)?.body);

      try {
        const response = await originalFetch(input, init);
        const responseBody = await previewResponseBody(response as unknown as Response);
        const responseHeaders = headersToRecord((response as unknown as Response).headers);
        const endedAtMs = Date.now();
        append({
          channel: 'host',
          source: inferSource('host.netFetch', request.url),
          method: request.method,
          url: request.url,
          status: response.status,
          ok: response.ok,
          durationMs: Math.max(0, endedAtMs - startedAtMs),
          startedAt: new Date(startedAtMs).toISOString(),
          endedAt: new Date(endedAtMs).toISOString(),
          requestHeaders: request.headers,
          responseHeaders,
          requestBodyPreview: requestBody.preview,
          responseBodyPreview: responseBody.preview,
          requestBodyTruncated: requestBody.truncated,
          responseBodyTruncated: responseBody.truncated,
          traceId: extractTraceId(responseHeaders) ?? extractTraceId(request.headers),
          correlationId: extractCorrelationId(responseHeaders) ?? extractCorrelationId(request.headers),
          redacted: false
        });
        return response;
      } catch (error) {
        const endedAtMs = Date.now();
        append({
          channel: 'host',
          source: inferSource('host.netFetch', request.url),
          method: request.method,
          url: request.url,
          ok: false,
          durationMs: Math.max(0, endedAtMs - startedAtMs),
          startedAt: new Date(startedAtMs).toISOString(),
          endedAt: new Date(endedAtMs).toISOString(),
          requestHeaders: request.headers,
          requestBodyPreview: requestBody.preview,
          requestBodyTruncated: requestBody.truncated,
          error: normalizeError(error),
          traceId: extractTraceId(request.headers),
          correlationId: extractCorrelationId(request.headers),
          redacted: false
        });
        throw error;
      }
    }) as typeof netModule.fetch;
  }

  function installWebContentsSessionHook(targetSession: Session) {
    if (webContentsHookInstalled) {
      return;
    }

    webContentsHookInstalled = true;
    startPendingWebRequestPruneTimer();
    targetSession.webRequest.onBeforeRequest((details, callback) => {
      prunePendingWebRequests();
      const key = String(details.id);
      pendingWebRequests.set(key, {
        method: details.method,
        url: details.url,
        startedAtMs: Date.now(),
        startedAt: new Date().toISOString()
      });
      callback({});
    });

    targetSession.webRequest.onBeforeSendHeaders((details, callback) => {
      const pending = pendingWebRequests.get(String(details.id));
      if (pending) {
        pending.requestHeaders = normalizeElectronHeaders(details.requestHeaders);
      }
      callback({ requestHeaders: details.requestHeaders });
    });

    targetSession.webRequest.onHeadersReceived((details, callback) => {
      const pending = pendingWebRequests.get(String(details.id));
      if (pending) {
        pending.responseHeaders = normalizeElectronHeaders(details.responseHeaders);
      }
      callback({ responseHeaders: details.responseHeaders });
    });

    targetSession.webRequest.onCompleted((details) => {
      const key = String(details.id);
      const pending = pendingWebRequests.get(key);
      pendingWebRequests.delete(key);
      const endedAtMs = Date.now();
      append({
        channel: 'webcontents',
        source: 'webcontents.session',
        method: pending?.method ?? details.method,
        url: pending?.url ?? details.url,
        status: details.statusCode,
        ok: details.statusCode >= 200 && details.statusCode < 400,
        durationMs: pending ? Math.max(0, endedAtMs - pending.startedAtMs) : undefined,
        startedAt: pending?.startedAt ?? new Date(endedAtMs).toISOString(),
        endedAt: new Date(endedAtMs).toISOString(),
        requestHeaders: pending?.requestHeaders,
        responseHeaders: pending?.responseHeaders,
        redacted: false
      });
    });

    targetSession.webRequest.onErrorOccurred((details) => {
      const key = String(details.id);
      const pending = pendingWebRequests.get(key);
      pendingWebRequests.delete(key);
      const endedAtMs = Date.now();
      append({
        channel: 'webcontents',
        source: 'webcontents.session',
        method: pending?.method ?? details.method,
        url: pending?.url ?? details.url,
        ok: false,
        durationMs: pending ? Math.max(0, endedAtMs - pending.startedAtMs) : undefined,
        startedAt: pending?.startedAt ?? new Date(endedAtMs).toISOString(),
        endedAt: new Date(endedAtMs).toISOString(),
        requestHeaders: pending?.requestHeaders,
        responseHeaders: pending?.responseHeaders,
        error: details.error,
        redacted: false
      });
    });
  }

  function prunePendingWebRequests(nowMs = Date.now()) {
    for (const [key, pending] of pendingWebRequests.entries()) {
      if (nowMs - pending.startedAtMs > PENDING_WEB_REQUEST_TTL_MS) {
        pendingWebRequests.delete(key);
      }
    }
    if (pendingWebRequests.size <= PENDING_WEB_REQUEST_MAX_ENTRIES) {
      return;
    }
    const overflowCount = pendingWebRequests.size - PENDING_WEB_REQUEST_MAX_ENTRIES;
    const oldestKeys = Array.from(pendingWebRequests.entries())
      .sort((left, right) => left[1].startedAtMs - right[1].startedAtMs)
      .slice(0, overflowCount)
      .map(([key]) => key);
    oldestKeys.forEach((key) => pendingWebRequests.delete(key));
  }

  function startPendingWebRequestPruneTimer() {
    if (pendingWebRequestPruneTimer) {
      return;
    }
    pendingWebRequestPruneTimer = setInterval(() => prunePendingWebRequests(), PENDING_WEB_REQUEST_PRUNE_INTERVAL_MS);
    pendingWebRequestPruneTimer.unref?.();
  }

  return {
    append,
    snapshot,
    clear,
    setEnabled,
    installHostFetchHook,
    installNetFetchHook,
    installWebContentsSessionHook
  };
}
