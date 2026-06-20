import type {
  DesktopTranslationDailyUsageRequestV1,
  DesktopTranslationDailyUsageV1
} from '@kt4/contracts';
import {
  createKt4ConfiguredGateway,
  type Kt4RequestEnvelope,
  type Kt4ResponseEnvelope
} from './kt4-client';
import type { ServiceClient, ServiceClientFactoryOptions } from './client';

export interface TranslationUsageAuthContext {
  accessToken?: string;
  deviceId?: string;
  userId?: string | null;
  username?: string | null;
}

export interface TranslationUsageClient extends ServiceClient {
  getDailyUsage(
    args: DesktopTranslationDailyUsageRequestV1,
    auth: TranslationUsageAuthContext,
    correlationId: string
  ): Promise<DesktopTranslationDailyUsageV1>;
}

export interface TranslationUsageClientOptions extends ServiceClientFactoryOptions {}

export class TranslationUsageClientError extends Error {
  readonly status?: number;
  readonly code?: string;

  constructor(message: string, options?: { status?: number; code?: string }) {
    super(message);
    this.name = 'TranslationUsageClientError';
    this.status = options?.status;
    this.code = options?.code;
  }
}

const TRANSLATION_USAGE_SERVICE_NAME = 'kt4-translation-usage-service';
const TRANSLATION_USAGE_DAILY_ENDPOINT = '/api/desktop/v1/usage/translation/daily';

function buildTranslationUsageAuthHeaders(auth: TranslationUsageAuthContext) {
  const headers: Record<string, string> = {};

  if (auth.accessToken) {
    headers.Authorization = `Bearer ${auth.accessToken}`;
  }
  if (auth.deviceId) {
    headers['X-KTC-Device-Id'] = auth.deviceId;
  }
  if (auth.userId) {
    headers['X-KT4-Actor-User-Id'] = auth.userId;
  }
  if (auth.username) {
    headers['X-KT4-Actor-Username'] = auth.username;
  }

  return headers;
}

function ensureTranslationUsageData<T>(
  response: Kt4ResponseEnvelope<T>,
  fallbackMessage: string
): T {
  const responseCode = `${response.code ?? ''}`.trim();
  const codeOk = !responseCode || responseCode === 'OK';
  if (!response.success || !codeOk || response.data === undefined || response.data === null) {
    throw new TranslationUsageClientError(response.error ?? response.code ?? fallbackMessage, {
      code: response.code,
      status: response.status
    });
  }
  return response.data;
}

function normalizeDays(days: unknown) {
  const numeric = typeof days === 'number' && Number.isFinite(days) ? Math.floor(days) : 7;
  return Math.max(1, Math.min(31, numeric));
}

function normalizeTimezone(timezone: unknown) {
  const candidate = `${timezone ?? ''}`.trim();
  return candidate || 'Asia/Shanghai';
}

export function createTranslationUsageClient(options: TranslationUsageClientOptions): TranslationUsageClient {
  const [info, gateway] = createKt4ConfiguredGateway(TRANSLATION_USAGE_SERVICE_NAME, {
    baseUrl: options.baseUrl,
    defaultHeaders: options.defaultHeaders
  });

  function send<TPayload, TResponse>(request: Omit<Kt4RequestEnvelope<TPayload>, 'headers'> & {
    auth: TranslationUsageAuthContext;
    headers?: Record<string, string>;
  }) {
    const { auth, headers, ...rest } = request;
    return gateway.send<TPayload, TResponse>({
      ...rest,
      headers: {
        ...buildTranslationUsageAuthHeaders(auth),
        ...(headers ?? {})
      }
    });
  }

  return {
    info() {
      return info;
    },
    async getDailyUsage(args, auth, correlationId) {
      const response = await send<never, DesktopTranslationDailyUsageV1>({
        method: 'GET',
        endpoint: TRANSLATION_USAGE_DAILY_ENDPOINT,
        query: {
          days: normalizeDays(args.days),
          timezone: normalizeTimezone(args.timezone)
        },
        auth,
        correlationId
      });

      return ensureTranslationUsageData<DesktopTranslationDailyUsageV1>(
        response,
        'translation_daily_usage_failed'
      );
    }
  };
}
