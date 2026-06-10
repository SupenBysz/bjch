import { normalizeGoogleTranslateLanguageCode } from './google-local-translation-surface';

export interface GoogleLocalTranslationWebApiInput {
  requestId: string;
  text: string;
  sourceLanguage?: string | null;
  targetLanguage: string;
}

export interface GoogleLocalTranslationWebApiResult {
  requestId: string;
  translatedText: string;
  detectedSourceLang?: string | null;
  targetLanguage: string;
  endpoint: string;
  latencyMs: number;
  responseKind: 'array' | 'object';
}

export interface GoogleLocalTranslationWebApiClient {
  translate(input: GoogleLocalTranslationWebApiInput): Promise<GoogleLocalTranslationWebApiResult>;
}

export interface GoogleLocalTranslationWebApiClientOptions {
  baseUrl?: string;
  fetchImpl?: typeof fetch;
  now?: () => number;
  timeoutMs?: number;
  userAgent?: string;
}

const DEFAULT_BASE_URL = 'https://translate.googleapis.com/translate_a/single';
const DEFAULT_TIMEOUT_MS = 5_000;
const DEFAULT_USER_AGENT = 'Mozilla/5.0 (compatible; kt4-desktop/1.0)';

function normalizeApiLanguageCode(input?: string | null) {
  return normalizeGoogleTranslateLanguageCode(input) ?? null;
}

function normalizeApiText(input: unknown) {
  return `${input ?? ''}`
    .replace(/^\uFEFF/, '')
    .replace(/\r\n?/g, '\n')
    .trim();
}

function createAbortError(code: string) {
  const error = new Error(code);
  error.name = 'AbortError';
  return error;
}

function buildGoogleLocalTranslationWebApiUrl(input: {
  baseUrl: string;
  text: string;
  sourceLanguage: string;
  targetLanguage: string;
}) {
  const url = new URL(input.baseUrl);
  url.searchParams.set('client', 'dict-chrome-ex');
  url.searchParams.set('sl', input.sourceLanguage);
  url.searchParams.set('tl', input.targetLanguage);
  url.searchParams.append('dt', 't');
  url.searchParams.set('q', input.text);
  return url.toString();
}

function parseGoogleWebApiObjectResponse(payload: unknown) {
  if (!payload || typeof payload !== 'object' || !('sentences' in payload)) {
    return null;
  }

  const sentences = (payload as { sentences?: Array<{ trans?: unknown }> }).sentences;
  if (!Array.isArray(sentences)) {
    return null;
  }

  const translatedText = sentences
    .map((sentence) => (typeof sentence?.trans === 'string' ? sentence.trans : ''))
    .join('')
    .trim();
  if (!translatedText) {
    return null;
  }

  const detectedSourceLang = typeof (payload as { src?: unknown }).src === 'string'
    ? ((payload as { src?: string }).src ?? '').trim()
    : '';

  return {
    translatedText,
    detectedSourceLang,
    responseKind: 'object' as const
  };
}

function parseGoogleWebApiArrayResponse(payload: unknown) {
  if (!Array.isArray(payload) || !Array.isArray(payload[0])) {
    return null;
  }

  const translatedText = payload[0]
    .map((segment) => {
      if (!Array.isArray(segment)) {
        return '';
      }
      return typeof segment[0] === 'string' ? segment[0] : '';
    })
    .join('')
    .trim();
  if (!translatedText) {
    return null;
  }

  const detectedSourceLang = typeof payload[2] === 'string' ? payload[2].trim() : '';

  return {
    translatedText,
    detectedSourceLang,
    responseKind: 'array' as const
  };
}

export function parseGoogleLocalTranslationWebApiResponse(raw: string) {
  let payload: unknown;
  try {
    payload = JSON.parse(raw);
  } catch (error) {
    throw new Error(`google_local_web_api_invalid_json:${error instanceof Error ? error.message : String(error)}`);
  }

  const objectResult = parseGoogleWebApiObjectResponse(payload);
  if (objectResult) {
    return objectResult;
  }

  const arrayResult = parseGoogleWebApiArrayResponse(payload);
  if (arrayResult) {
    return arrayResult;
  }

  throw new Error('google_local_web_api_unexpected_response');
}

export function createGoogleLocalTranslationWebApiClient(
  options: GoogleLocalTranslationWebApiClientOptions = {}
): GoogleLocalTranslationWebApiClient {
  const baseUrl = options.baseUrl?.trim() || DEFAULT_BASE_URL;
  const fetchImpl = options.fetchImpl ?? fetch;
  const now = options.now ?? (() => Date.now());
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const userAgent = options.userAgent?.trim() || DEFAULT_USER_AGENT;

  async function translateSingleText(input: {
    requestId: string;
    text: string;
    sourceLanguage: string;
    targetLanguage: string;
    startedAt?: number;
  }) {
    const endpoint = buildGoogleLocalTranslationWebApiUrl({
      baseUrl,
      text: input.text,
      sourceLanguage: input.sourceLanguage,
      targetLanguage: input.targetLanguage
    });
    const startedAt = input.startedAt ?? now();
    const controller = new AbortController();
    const timer = timeoutMs > 0
      ? setTimeout(() => controller.abort(createAbortError('google_local_web_api_timeout')), timeoutMs)
      : null;

    try {
      const response = await fetchImpl(endpoint, {
        method: 'GET',
        headers: {
          Accept: 'application/json, text/plain, */*',
          'User-Agent': userAgent
        },
        signal: controller.signal
      });
      const body = await response.text();
      if (!response.ok) {
        const snippet = body.trim().slice(0, 200);
        throw new Error(`google_local_web_api_http_${response.status}:${snippet}`);
      }

      const parsed = parseGoogleLocalTranslationWebApiResponse(body);
      return {
        requestId: input.requestId,
        translatedText: parsed.translatedText,
        detectedSourceLang: parsed.detectedSourceLang || input.sourceLanguage,
        targetLanguage: input.targetLanguage,
        endpoint,
        latencyMs: Math.max(0, now() - startedAt),
        responseKind: parsed.responseKind
      };
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') {
        throw new Error(error.message || 'google_local_web_api_timeout');
      }
      throw error;
    } finally {
      if (timer) {
        clearTimeout(timer);
      }
    }
  }

  return {
    async translate(input) {
      const text = normalizeApiText(input.text);
      if (!text) {
        throw new Error('google_local_web_api_empty_text');
      }

      const sourceLanguage = normalizeApiLanguageCode(input.sourceLanguage) ?? 'auto';
      const targetLanguage = normalizeApiLanguageCode(input.targetLanguage);
      if (!targetLanguage || targetLanguage === 'auto') {
        throw new Error('google_local_web_api_target_language_required');
      }

      const lines = text.split('\n');
      const nonEmptyLines = lines
        .map((line, index) => ({ index, text: line }))
        .filter((line) => line.text.trim().length > 0);

      if (lines.length > 1 && nonEmptyLines.length > 1) {
        const startedAt = now();
        try {
          const translatedLines = [...lines];
          const lineResults: GoogleLocalTranslationWebApiResult[] = [];
          for (const line of nonEmptyLines) {
            const result = await translateSingleText({
              requestId: `${input.requestId}:line:${line.index}`,
              text: line.text,
              sourceLanguage,
              targetLanguage,
              startedAt
            });
            lineResults.push(result);
            translatedLines[line.index] = result.translatedText;
          }
          const translatedText = translatedLines.join('\n').trim();
          const firstResult = lineResults[0];
          if (translatedText && firstResult) {
            return {
              ...firstResult,
              requestId: input.requestId,
              translatedText,
              latencyMs: Math.max(0, now() - startedAt)
            };
          }
        } catch (_error) {
          // Fall back to a whole-text request if line-preserving translation fails.
        }
      }

      return translateSingleText({
        requestId: input.requestId,
        text,
        sourceLanguage,
        targetLanguage
      });
    }
  };
}
