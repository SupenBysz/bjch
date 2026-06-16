import type {
  TranslationModeV1,
  TranslationObservedConsumptionModeV1,
  TranslationRequestV1,
  TranslationResultV1,
  VoiceTranslationRequestV1,
  VoiceTranslationResultV1
} from '@kt4/contracts';
import { sanitizeHttpHeaders } from '@kt4/communication';
import type { TranslationProvider } from '@kt4/translation';

export const REMOTE_RUNTIME_GATEWAY_PATH = '/api/v1/translations/dispatch';
export const REMOTE_RUNTIME_VOICE_GATEWAY_PATH = '/api/v1/translations/voice';

interface RemoteRuntimeDispatchRequest {
  requestId: string;
  conversationId: string;
  messageId?: string;
  clientMessageId?: string;
  providerHint: 'remote-runtime' | 'ai-context';
  priority?: 'high' | 'low';
  purpose?: string;
  contextMode?: string;
  contextDigest?: string;
  mode: TranslationModeV1;
  sourceLang?: string;
  targetLang: string;
  text: string;
  contextMessages?: string[];
  expectedQuotaOwnershipVersion?: number;
  observedConsumptionMode?: TranslationObservedConsumptionModeV1;
}

interface RemoteRuntimeDispatchUsage {
  sourceCharCount: number;
  contextCharCount?: number;
  resultCharCount: number;
  billableCharCount: number;
  chargedCharCount?: number;
  provider: TranslationResultV1['usage']['provider'];
  mode: TranslationResultV1['usage']['mode'];
  latencyMs: number;
  queueWaitMs?: number;
  providerLatencyMs?: number;
  billingMs?: number;
  totalMs?: number;
  success: boolean;
  billable?: boolean;
  billingReason?: string;
  billingStatus?: TranslationResultV1['usage']['billingStatus'];
  billingLedgerId?: string;
  reservationId?: string;
  usageVersion?: TranslationResultV1['usage']['usageVersion'];
  executionSide?: TranslationResultV1['usage']['executionSide'];
  cachePolicy?: TranslationResultV1['usage']['cachePolicy'];
  quotaSourceMode?: string;
  quotaSourceType?: string;
  quotaSourceId?: string;
  quotaOwnershipMode?: string;
  quotaOwnershipVersion?: number;
  displayScope?: string;
  observedConsumptionMode?: TranslationObservedConsumptionModeV1;
  effectiveConsumptionMode?: TranslationObservedConsumptionModeV1;
  billingResourceType?: TranslationResultV1['usage']['billingResourceType'];
}

interface RemoteRuntimeDispatchResult {
  requestId: string;
  translatedText?: string;
  replySuggestions?: string[];
  detectedSourceLang?: string;
  contextUsed: boolean;
  usage: RemoteRuntimeDispatchUsage;
  status?: string;
  errorCode?: string;
  errorMessage?: string;
}

interface RemoteRuntimeGatewayEnvelope {
  code?: string;
  message?: string;
  data?: RemoteRuntimeDispatchResult;
  trace_id?: string;
}

interface RemoteRuntimeVoiceGatewayEnvelope {
  code?: string;
  message?: string;
  data?: VoiceTranslationResultV1;
  trace_id?: string;
}

function stringifyVoiceGatewayRequest(request: VoiceTranslationRequestV1) {
  const audio = request.audio ?? {};
  const gatewayAudio: Record<string, unknown> = { ...audio };
  const explicitDataUrl = `${(audio as { dataUrl?: string }).dataUrl ?? ''}`.trim();
  const contractDataURL = `${audio.dataURL ?? ''}`.trim();
  delete gatewayAudio.dataURL;
  if (contractDataURL || explicitDataUrl) {
    gatewayAudio.dataUrl = contractDataURL || explicitDataUrl;
  }

  const gatewayRequest: Record<string, unknown> = { ...request, audio: gatewayAudio };
  const platformAccountId = `${request.accountId ?? ''}`.trim();
  delete gatewayRequest.accountId;
  if (platformAccountId) {
    gatewayRequest.platformAccountId = platformAccountId;
  }
  return JSON.stringify(gatewayRequest);
}

interface RemoteRuntimeResponseLike {
  ok: boolean;
  status: number;
  json(): Promise<unknown>;
}

type RemoteRuntimeFetch = (
  input: string,
  init?: {
    method?: string;
    headers?: Record<string, string>;
    body?: string;
    signal?: AbortSignal;
  }
) => Promise<RemoteRuntimeResponseLike>;

export interface RemoteRuntimeTranslationProviderOptions {
  gatewayBaseUrl?: string;
  fetchImpl?: RemoteRuntimeFetch;
  getAccessToken?: () => string | undefined;
  refreshAccessToken?: () => Promise<string | undefined>;
  onAuthSessionExpired?: (event: {
    reason: string;
    source: string;
    message?: string;
  }) => void;
  providerHint?: RemoteRuntimeDispatchRequest['providerHint'];
  modes?: TranslationModeV1[];
  supportsContext?: boolean;
  supportsReplySuggestions?: boolean;
  timeoutMs?: number;
  clientVersion?: string;
}

export interface RemoteRuntimeVoiceTranslationClient {
  translateVoice(request: VoiceTranslationRequestV1): Promise<VoiceTranslationResultV1>;
}

function buildGatewayRequest(
  request: TranslationRequestV1,
  providerHint: RemoteRuntimeDispatchRequest['providerHint']
): RemoteRuntimeDispatchRequest {
  const contextMessages =
    request.contextMessages?.map((item) => `${item ?? ''}`.trim()).filter(Boolean) ?? [];

  return {
    requestId: request.requestId,
    conversationId: request.conversationId,
    messageId: request.messageId,
    clientMessageId: request.clientMessageId,
    providerHint,
    priority: request.priority,
    purpose: request.purpose,
    contextMode: request.contextMode,
    contextDigest: request.contextDigest,
    mode: request.mode,
    sourceLang: request.sourceLang,
    targetLang: request.targetLang,
    text: request.text,
    ...(request.observedConsumptionMode ? { observedConsumptionMode: request.observedConsumptionMode } : {}),
    ...(typeof request.expectedQuotaOwnershipVersion === 'number' && Number.isFinite(request.expectedQuotaOwnershipVersion)
      ? { expectedQuotaOwnershipVersion: Math.max(0, Math.floor(request.expectedQuotaOwnershipVersion)) }
      : {}),
    ...(contextMessages.length > 0 ? { contextMessages } : {})
  };
}

function resolveGatewayURL(baseURL?: string) {
  const normalized = `${baseURL ?? ''}`.trim().replace(/\/$/, '');
  if (!normalized) {
    return '';
  }

  return `${normalized}${REMOTE_RUNTIME_GATEWAY_PATH}`;
}

function resolveVoiceGatewayURL(baseURL?: string) {
  const normalized = `${baseURL ?? ''}`.trim().replace(/\/$/, '');
  if (!normalized) {
    return '';
  }

  return `${normalized}${REMOTE_RUNTIME_VOICE_GATEWAY_PATH}`;
}

function buildTraceID(
  request: TranslationRequestV1,
  providerHint: RemoteRuntimeDispatchRequest['providerHint']
) {
  return `desktop-${providerHint}-${request.requestId}`;
}

function buildVoiceTraceID(request: VoiceTranslationRequestV1) {
  return `desktop-voice-${request.requestId}`;
}

function buildRemoteRuntimeUnavailableReason(input: {
  request: TranslationRequestV1;
  code: string;
  message: string;
  baseURL: string;
  traceID?: string;
}) {
  return [
    'remote_runtime_unavailable',
    input.code,
    `message=${input.message}`,
    `base=${input.baseURL || '(empty)'}`,
    `path=${REMOTE_RUNTIME_GATEWAY_PATH}`,
    `conversationId=${input.request.conversationId}`,
    `requestId=${input.request.requestId}`,
    input.traceID ? `traceId=${input.traceID}` : ''
  ]
    .filter(Boolean)
    .join(':');
}

function buildRemoteRuntimeVoiceUnavailableReason(input: {
  request: VoiceTranslationRequestV1;
  code: string;
  message: string;
  baseURL: string;
  traceID?: string;
}) {
  return [
    'remote_runtime_voice_unavailable',
    input.code,
    `message=${input.message}`,
    `base=${input.baseURL || '(empty)'}`,
    `path=${REMOTE_RUNTIME_VOICE_GATEWAY_PATH}`,
    `conversationId=${input.request.conversationId}`,
    `requestId=${input.request.requestId}`,
    input.traceID ? `traceId=${input.traceID}` : ''
  ]
    .filter(Boolean)
    .join(':');
}

function asErrorMessage(value: unknown, fallback: string) {
  const normalized = `${value ?? ''}`.trim();
  return normalized || fallback;
}

function normalizeRemoteRuntimeContentText(input: unknown) {
  return `${input ?? ''}`.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
}

function isRetryableGatewayAuthFailure(status: number, envelope?: { code?: string; message?: string } | null) {
  if (status !== 401) {
    return false;
  }
  const source = `${envelope?.code ?? ''} ${envelope?.message ?? ''}`.toLowerCase();
  return (
    source.includes('auth') ||
    source.includes('token') ||
    source.includes('unauthorized') ||
    source.includes('authorization')
  );
}

function isAiContextPlaceholderText(request: TranslationRequestV1, translatedText?: string) {
  const sourceText = `${request.text ?? ''}`.trim();
  const resultText = `${translatedText ?? ''}`.trim();
  return Boolean(sourceText && resultText === `[ai-context] ${sourceText}`);
}

const AI_CONTEXT_NO_MEANINGFUL_CONTENT_MARKER = '__KT4_AI_NO_MEANINGFUL_CONTENT__';

const aiContextClarificationResponsePatterns = [
  /does not (?:appear to )?contain meaningful content/i,
  /could you please provide (?:a )?(?:different|clearer|meaningful) (?:message|text|input)/i,
  /clarify what you would like to convey/i,
  /please provide[^.?!]*(?:message|text|input)[^.?!]*(?:translate|convey|clarify)/i,
  /(?:cannot|cant) translate[^.?!]*(?:provided|given) (?:text|message|input)/i
];

function isAiContextClarificationText(request: TranslationRequestV1, translatedText?: string) {
  if (request.mode === 'reply_suggest') {
    return false;
  }
  const sourceText = `${request.text ?? ''}`.trim();
  const resultText = `${translatedText ?? ''}`.trim();
  if (!sourceText || !resultText || resultText === sourceText) {
    return false;
  }
  if (resultText === AI_CONTEXT_NO_MEANINGFUL_CONTENT_MARKER) {
    return true;
  }
  return aiContextClarificationResponsePatterns.some((pattern) => pattern.test(resultText));
}

function assertSuccessfulDispatch(
  request: TranslationRequestV1,
  gatewayBaseURL: string,
  envelope: RemoteRuntimeGatewayEnvelope,
  providerHint: RemoteRuntimeDispatchRequest['providerHint']
): TranslationResultV1 {
  const code = `${envelope.code ?? ''}`.trim();
  const message = `${envelope.message ?? ''}`.trim();
  const result = envelope.data;

  if (!result || !result.usage) {
    throw new Error(
      buildRemoteRuntimeUnavailableReason({
        request,
        code: 'invalid_gateway_response',
        message: 'missing data payload',
        baseURL: gatewayBaseURL,
        traceID: envelope.trace_id
      })
    );
  }

  const dispatchFailed =
    code === 'translation_dispatch_completed_with_failure' ||
    result.status === 'failed' ||
    result.usage.success === false;
  if (dispatchFailed) {
    throw new Error(
      buildRemoteRuntimeUnavailableReason({
        request,
        code: result.errorCode || code || 'translation_dispatch_failed',
        message: asErrorMessage(result.errorMessage || message, 'translation dispatch completed with failure'),
        baseURL: gatewayBaseURL,
        traceID: envelope.trace_id
      })
    );
  }

  if (request.mode === 'reply_suggest' && (!Array.isArray(result.replySuggestions) || result.replySuggestions.length === 0)) {
    throw new Error(
      buildRemoteRuntimeUnavailableReason({
        request,
        code: 'invalid_gateway_response',
        message: 'reply_suggest response is missing reply suggestions',
        baseURL: gatewayBaseURL,
        traceID: envelope.trace_id
      })
    );
  }

  if (providerHint === 'ai-context' && isAiContextPlaceholderText(request, result.translatedText)) {
    throw new Error(
      buildRemoteRuntimeUnavailableReason({
        request,
        code: 'translation_ai_context_placeholder_response',
        message: 'ai-context returned placeholder echo text',
        baseURL: gatewayBaseURL,
        traceID: envelope.trace_id
      })
    );
  }

  const translatedText = providerHint === 'ai-context' && isAiContextClarificationText(request, result.translatedText)
    ? normalizeRemoteRuntimeContentText(request.text)
    : result.translatedText;

  if (request.mode !== 'reply_suggest' && `${translatedText ?? ''}`.trim().length === 0) {
    throw new Error(
      buildRemoteRuntimeUnavailableReason({
        request,
        code: 'invalid_gateway_response',
        message: 'translation response is missing translated text',
        baseURL: gatewayBaseURL,
        traceID: envelope.trace_id
      })
    );
  }

  return {
    requestId: result.requestId || request.requestId,
    translatedText,
    replySuggestions: result.replySuggestions,
    detectedSourceLang: result.detectedSourceLang ?? request.sourceLang,
    contextUsed: Boolean(result.contextUsed),
    usage: {
      sourceCharCount: result.usage.sourceCharCount,
      contextCharCount: result.usage.contextCharCount,
      resultCharCount: result.usage.resultCharCount,
      billableCharCount: result.usage.billableCharCount,
      chargedCharCount: result.usage.chargedCharCount,
      provider: result.usage.provider,
      mode: result.usage.mode,
      latencyMs: result.usage.latencyMs,
      queueWaitMs: result.usage.queueWaitMs,
      providerLatencyMs: result.usage.providerLatencyMs,
      billingMs: result.usage.billingMs,
      totalMs: result.usage.totalMs,
      success: result.usage.success,
      billable: result.usage.billable,
      billingReason: result.usage.billingReason,
      billingStatus: result.usage.billingStatus,
      billingLedgerId: result.usage.billingLedgerId,
      reservationId: result.usage.reservationId,
      usageVersion: result.usage.usageVersion,
      executionSide: result.usage.executionSide,
      cachePolicy: result.usage.cachePolicy,
      quotaSourceMode: result.usage.quotaSourceMode,
      quotaSourceType: result.usage.quotaSourceType,
      quotaSourceId: result.usage.quotaSourceId,
      quotaOwnershipMode: result.usage.quotaOwnershipMode === 'shared' || result.usage.quotaOwnershipMode === 'allocated'
        ? result.usage.quotaOwnershipMode
        : undefined,
      quotaOwnershipVersion: typeof result.usage.quotaOwnershipVersion === 'number' && Number.isFinite(result.usage.quotaOwnershipVersion)
        ? Math.max(0, Math.floor(result.usage.quotaOwnershipVersion))
        : undefined,
      displayScope: result.usage.displayScope,
      observedConsumptionMode: result.usage.observedConsumptionMode,
      effectiveConsumptionMode: result.usage.effectiveConsumptionMode,
      billingResourceType: result.usage.billingResourceType
    }
  };
}

function assertSuccessfulVoiceDispatch(
  request: VoiceTranslationRequestV1,
  gatewayBaseURL: string,
  envelope: RemoteRuntimeVoiceGatewayEnvelope
): VoiceTranslationResultV1 {
  const code = `${envelope.code ?? ''}`.trim();
  const message = `${envelope.message ?? ''}`.trim();
  const result = envelope.data;

  if (!result || !result.usage) {
    throw new Error(
      buildRemoteRuntimeVoiceUnavailableReason({
        request,
        code: 'invalid_gateway_response',
        message: 'missing data payload',
        baseURL: gatewayBaseURL,
        traceID: envelope.trace_id
      })
    );
  }

  const normalizedCode = code.toLocaleLowerCase();
  if (normalizedCode && normalizedCode !== 'ok' && !normalizedCode.endsWith('_completed')) {
    throw new Error(
      buildRemoteRuntimeVoiceUnavailableReason({
        request,
        code,
        message: asErrorMessage(message, 'voice translation gateway returned failure'),
        baseURL: gatewayBaseURL,
        traceID: envelope.trace_id
      })
    );
  }

  if (result.status === 'failed' || result.usage.success === false) {
    throw new Error(
      buildRemoteRuntimeVoiceUnavailableReason({
        request,
        code: result.errorCode || code || 'voice_translation_failed',
        message: asErrorMessage(result.errorMessage || message, 'voice translation completed with failure'),
        baseURL: gatewayBaseURL,
        traceID: envelope.trace_id
      })
    );
  }

  if (
    (result.status === 'completed' || result.status === 'succeeded') &&
    `${result.translatedText ?? ''}`.trim().length === 0
  ) {
    throw new Error(
      buildRemoteRuntimeVoiceUnavailableReason({
        request,
        code: 'invalid_gateway_response',
        message: 'voice translation response is missing translated text',
        baseURL: gatewayBaseURL,
        traceID: envelope.trace_id
      })
    );
  }

  return {
    ...result,
    requestId: result.requestId || request.requestId,
    targetLang: result.targetLang || request.targetLang
  };
}

export function createRemoteRuntimeVoiceTranslationClient(
  options: RemoteRuntimeTranslationProviderOptions = {}
): RemoteRuntimeVoiceTranslationClient {
  const fetchImpl = options.fetchImpl ?? (globalThis.fetch as RemoteRuntimeFetch | undefined);
  const timeoutMs = typeof options.timeoutMs === 'number' && Number.isFinite(options.timeoutMs)
    ? Math.max(5_000, Math.min(120_000, Math.floor(options.timeoutMs)))
    : 60_000;

  return {
    async translateVoice(request) {
      const gatewayURL = resolveVoiceGatewayURL(options.gatewayBaseUrl);
      if (!gatewayURL) {
        throw new Error(
          buildRemoteRuntimeVoiceUnavailableReason({
            request,
            code: 'missing_kt4_gateway_base_url',
            message: 'KT4 gateway base url is not configured',
            baseURL: `${options.gatewayBaseUrl ?? ''}`.trim()
          })
        );
      }

      if (!fetchImpl) {
        throw new Error(
          buildRemoteRuntimeVoiceUnavailableReason({
            request,
            code: 'missing_fetch_impl',
            message: 'fetch implementation is unavailable',
            baseURL: `${options.gatewayBaseUrl ?? ''}`.trim()
          })
        );
      }

      const traceID = buildVoiceTraceID(request);
      const correlationID = request.requestId;
      const gatewayRequestBody = stringifyVoiceGatewayRequest(request);
      const buildHeaders = (accessToken?: string) => {
        const headers: Record<string, string> = sanitizeHttpHeaders({
          'Content-Type': 'application/json',
          'X-Trace-ID': traceID,
          'X-Correlation-Id': correlationID,
          ...(options.clientVersion ? { 'X-KT4-Client-Version': options.clientVersion } : {})
        });
        if (accessToken?.trim()) {
          headers.Authorization = `Bearer ${accessToken.trim()}`;
        }
        return headers;
      };
      const dispatch = async (accessToken?: string) => {
        let response: RemoteRuntimeResponseLike;
        const controller = new AbortController();
        const timeout = setTimeout(() => {
          controller.abort();
        }, timeoutMs);
        try {
          response = await fetchImpl(gatewayURL, {
            method: 'POST',
            headers: buildHeaders(accessToken),
            body: gatewayRequestBody,
            signal: controller.signal
          });
        } catch (error) {
          const timeoutError =
            error instanceof Error &&
            (error.name === 'AbortError' || /abort|timeout/i.test(error.message));
          throw new Error(
            buildRemoteRuntimeVoiceUnavailableReason({
              request,
              code: timeoutError ? 'gateway_request_timeout' : 'gateway_request_failed',
              message: timeoutError
                ? `gateway request timed out after ${timeoutMs}ms`
                : asErrorMessage(error instanceof Error ? error.message : error, 'gateway request failed'),
              baseURL: `${options.gatewayBaseUrl ?? ''}`.trim(),
              traceID
            })
          );
        } finally {
          clearTimeout(timeout);
        }

        let envelope: RemoteRuntimeVoiceGatewayEnvelope;
        try {
          envelope = await response.json() as RemoteRuntimeVoiceGatewayEnvelope;
        } catch (error) {
          throw new Error(
            buildRemoteRuntimeVoiceUnavailableReason({
              request,
              code: 'invalid_gateway_response',
              message: asErrorMessage(error instanceof Error ? error.message : error, 'gateway response is not valid json'),
              baseURL: `${options.gatewayBaseUrl ?? ''}`.trim(),
              traceID
            })
          );
        }
        return { response, envelope };
      };

      const accessToken = options.getAccessToken?.();
      let dispatchResult = await dispatch(accessToken);
      const initialAuthFailure =
        !dispatchResult.response.ok &&
        isRetryableGatewayAuthFailure(dispatchResult.response.status, dispatchResult.envelope);
      if (
        initialAuthFailure &&
        options.refreshAccessToken
      ) {
        const refreshedAccessToken = `${await options.refreshAccessToken().catch(() => undefined) ?? ''}`.trim();
        if (refreshedAccessToken) {
          dispatchResult = await dispatch(refreshedAccessToken);
        }
      }
      const { response, envelope } = dispatchResult;

      if (
        initialAuthFailure &&
        !response.ok &&
        isRetryableGatewayAuthFailure(response.status, envelope)
      ) {
        const code = `${envelope.code ?? ''}`.trim();
        const message = asErrorMessage(envelope.message, `gateway returned http ${response.status}`);
        options.onAuthSessionExpired?.({
          reason: 'translation_gateway_auth_expired',
          source: 'remote-runtime:voice',
          message: code ? `${code}:${message}` : message
        });
        throw new Error('auth_session_expired');
      }

      if (!response.ok) {
        throw new Error(
          buildRemoteRuntimeVoiceUnavailableReason({
            request,
            code: `${envelope.code ?? ''}`.trim() || 'gateway_http_error',
            message: asErrorMessage(envelope.message, `gateway returned http ${response.status}`),
            baseURL: `${options.gatewayBaseUrl ?? ''}`.trim(),
            traceID: envelope.trace_id || traceID
          })
        );
      }

      return assertSuccessfulVoiceDispatch(request, `${options.gatewayBaseUrl ?? ''}`.trim(), envelope);
    }
  };
}

export function createRemoteRuntimeTranslationProvider(
  options: RemoteRuntimeTranslationProviderOptions = {}
): TranslationProvider {
  const fetchImpl = options.fetchImpl ?? (globalThis.fetch as RemoteRuntimeFetch | undefined);
  const providerHint = options.providerHint ?? 'remote-runtime';
  const modes = options.modes ?? ['translate'];
  const supportsContext = options.supportsContext ?? false;
  const supportsReplySuggestions = options.supportsReplySuggestions ?? false;
  const timeoutMs = typeof options.timeoutMs === 'number' && Number.isFinite(options.timeoutMs)
    ? Math.max(3_000, Math.min(60_000, Math.floor(options.timeoutMs)))
    : 30_000;

  return {
    id: providerHint,
    capabilities: {
      modes,
      supportsContext,
      supportsReplySuggestions
    },
    async translate(request) {
      const gatewayURL = resolveGatewayURL(options.gatewayBaseUrl);
      if (!gatewayURL) {
        throw new Error(
          buildRemoteRuntimeUnavailableReason({
            request,
            code: 'missing_kt4_gateway_base_url',
            message: 'KT4 gateway base url is not configured',
            baseURL: `${options.gatewayBaseUrl ?? ''}`.trim()
          })
        );
      }

      if (!fetchImpl) {
        throw new Error(
          buildRemoteRuntimeUnavailableReason({
            request,
            code: 'missing_fetch_impl',
            message: 'fetch implementation is unavailable',
            baseURL: `${options.gatewayBaseUrl ?? ''}`.trim()
          })
        );
      }

      const traceID = buildTraceID(request, providerHint);
      const correlationID = request.requestId;
      const gatewayRequestBody = JSON.stringify(buildGatewayRequest(request, providerHint));
      const buildHeaders = (accessToken?: string) => {
        const headers: Record<string, string> = sanitizeHttpHeaders({
          'Content-Type': 'application/json',
          'X-Trace-ID': traceID,
          'X-Correlation-Id': correlationID,
          ...(options.clientVersion ? { 'X-KT4-Client-Version': options.clientVersion } : {})
        });
        if (accessToken?.trim()) {
          headers.Authorization = `Bearer ${accessToken.trim()}`;
        }
        return headers;
      };
      const dispatch = async (accessToken?: string) => {
        let response: RemoteRuntimeResponseLike;
        const controller = new AbortController();
        const timeout = setTimeout(() => {
          controller.abort();
        }, timeoutMs);
        try {
          response = await fetchImpl(gatewayURL, {
            method: 'POST',
            headers: buildHeaders(accessToken),
            body: gatewayRequestBody,
            signal: controller.signal
          });
        } catch (error) {
          const timeoutError =
            error instanceof Error &&
            (error.name === 'AbortError' || /abort|timeout/i.test(error.message));
          throw new Error(
            buildRemoteRuntimeUnavailableReason({
              request,
              code: timeoutError ? 'gateway_request_timeout' : 'gateway_request_failed',
              message: timeoutError
                ? `gateway request timed out after ${timeoutMs}ms`
                : asErrorMessage(error instanceof Error ? error.message : error, 'gateway request failed'),
              baseURL: `${options.gatewayBaseUrl ?? ''}`.trim(),
              traceID
            })
          );
        } finally {
          clearTimeout(timeout);
        }

        let envelope: RemoteRuntimeGatewayEnvelope;
        try {
          envelope = await response.json() as RemoteRuntimeGatewayEnvelope;
        } catch (error) {
          throw new Error(
            buildRemoteRuntimeUnavailableReason({
              request,
              code: 'invalid_gateway_response',
              message: asErrorMessage(error instanceof Error ? error.message : error, 'gateway response is not valid json'),
              baseURL: `${options.gatewayBaseUrl ?? ''}`.trim(),
              traceID
            })
          );
        }
        return { response, envelope };
      };

      const accessToken = options.getAccessToken?.();
      let dispatchResult = await dispatch(accessToken);
      const initialAuthFailure =
        !dispatchResult.response.ok &&
        isRetryableGatewayAuthFailure(dispatchResult.response.status, dispatchResult.envelope);
      if (
        initialAuthFailure &&
        options.refreshAccessToken
      ) {
        const refreshedAccessToken = `${await options.refreshAccessToken().catch(() => undefined) ?? ''}`.trim();
        if (refreshedAccessToken) {
          dispatchResult = await dispatch(refreshedAccessToken);
        }
      }
      const { response, envelope } = dispatchResult;

      if (
        initialAuthFailure &&
        !response.ok &&
        isRetryableGatewayAuthFailure(response.status, envelope)
      ) {
        const code = `${envelope.code ?? ''}`.trim();
        const message = asErrorMessage(envelope.message, `gateway returned http ${response.status}`);
        options.onAuthSessionExpired?.({
          reason: 'translation_gateway_auth_expired',
          source: `remote-runtime:${providerHint}`,
          message: code ? `${code}:${message}` : message
        });
        throw new Error('auth_session_expired');
      }

      if (!response.ok) {
        throw new Error(
          buildRemoteRuntimeUnavailableReason({
            request,
            code: `${envelope.code ?? ''}`.trim() || 'gateway_http_error',
            message: asErrorMessage(envelope.message, `gateway returned http ${response.status}`),
            baseURL: `${options.gatewayBaseUrl ?? ''}`.trim(),
            traceID: envelope.trace_id || traceID
          })
        );
      }

      return assertSuccessfulDispatch(request, `${options.gatewayBaseUrl ?? ''}`.trim(), envelope, providerHint);
    }
  };
}
