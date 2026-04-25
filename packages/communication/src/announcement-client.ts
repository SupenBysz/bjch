import type {
  AnnouncementLocaleV1,
  AnnouncementPlacementV1,
  ClientAnnouncementDismissRequestV1,
  ClientAnnouncementListRequestV1,
  ClientAnnouncementListResponseV1,
  ClientAnnouncementReadRequestV1,
  ClientAnnouncementUnreadCountResponseV1
} from '@kt4/contracts';
import {
  createKt4ConfiguredGateway,
  type Kt4RequestEnvelope,
  type Kt4ResponseEnvelope
} from './kt4-client';
import {
  createServiceClientInfo,
  type ServiceClient,
  type ServiceClientFactoryOptions
} from './client';

export interface AnnouncementAuthContext {
  accessToken?: string;
  deviceId?: string;
  clientVersion?: string;
  locale?: AnnouncementLocaleV1;
}

export class AnnouncementClientError extends Error {
  readonly code?: string;
  readonly status?: number;

  constructor(message: string, options?: { code?: string; status?: number }) {
    super(message);
    this.name = 'AnnouncementClientError';
    this.code = options?.code;
    this.status = options?.status;
  }
}

export interface AnnouncementClient extends ServiceClient {
  listAnnouncements(
    args: ClientAnnouncementListRequestV1,
    auth: AnnouncementAuthContext,
    correlationId: string
  ): Promise<ClientAnnouncementListResponseV1>;
  markRead(
    announcementId: string,
    payload: ClientAnnouncementReadRequestV1,
    auth: AnnouncementAuthContext,
    correlationId: string
  ): Promise<void>;
  dismiss(
    announcementId: string,
    payload: ClientAnnouncementDismissRequestV1,
    auth: AnnouncementAuthContext,
    correlationId: string
  ): Promise<void>;
  getUnreadCount(
    args: { locale?: AnnouncementLocaleV1 },
    auth: AnnouncementAuthContext,
    correlationId: string
  ): Promise<ClientAnnouncementUnreadCountResponseV1>;
}

export interface AnnouncementClientOptions extends ServiceClientFactoryOptions {}

const ANNOUNCEMENT_SERVICE_NAME = 'kt4-announcement-service';
const ANNOUNCEMENT_API_PREFIX = '/api/v1/client/announcements';

function buildAnnouncementAuthHeaders(auth: AnnouncementAuthContext) {
  const headers: Record<string, string> = {
    Accept: 'application/json',
    'X-KT4-Client-Type': 'desktop'
  };

  if (auth.accessToken) {
    headers.Authorization = `Bearer ${auth.accessToken}`;
  }
  if (auth.deviceId) {
    headers['X-KTC-Device-Id'] = auth.deviceId;
  }
  if (auth.clientVersion) {
    headers['X-KT4-Client-Version'] = auth.clientVersion;
  }
  if (auth.locale) {
    headers['X-KT4-Locale'] = auth.locale;
  }

  return headers;
}

function normalizePlacementQuery(placement?: AnnouncementPlacementV1[]) {
  const values = (placement ?? [])
    .filter((value): value is AnnouncementPlacementV1 =>
      value === 'home_card' || value === 'panel' || value === 'modal'
    );
  return values.length > 0 ? values.join(',') : undefined;
}

function ensureAnnouncementData<T>(
  response: Kt4ResponseEnvelope<unknown>,
  fallbackMessage: string
): T {
  if (!response.success || response.data === undefined || response.data === null) {
    throw new AnnouncementClientError(response.error ?? response.code ?? fallbackMessage, {
      code: response.code,
      status: response.status
    });
  }
  return response.data as T;
}

function ensureAnnouncementOk(response: Kt4ResponseEnvelope<unknown>, fallbackMessage: string) {
  if (!response.success) {
    throw new AnnouncementClientError(response.error ?? response.code ?? fallbackMessage, {
      code: response.code,
      status: response.status
    });
  }
}

function normalizeAnnouncementListResponse(response: ClientAnnouncementListResponseV1): ClientAnnouncementListResponseV1 {
  return {
    ...response,
    items: Array.isArray(response.items) ? response.items : [],
    unreadCount: typeof response.unreadCount === 'number' && Number.isFinite(response.unreadCount) ? response.unreadCount : 0,
    nextPollAfterSec: response.nextPollAfterSec ?? response.nextPollAfterSeconds
  };
}

export function createAnnouncementClient(options: AnnouncementClientOptions): AnnouncementClient {
  const [info, gateway] = createKt4ConfiguredGateway(ANNOUNCEMENT_SERVICE_NAME, {
    baseUrl: options.baseUrl,
    defaultHeaders: options.defaultHeaders
  });

  function send<TPayload, TResponse>(request: Omit<Kt4RequestEnvelope<TPayload>, 'headers'> & {
    auth: AnnouncementAuthContext;
    headers?: Record<string, string>;
  }) {
    const { auth, headers, ...rest } = request;
    return gateway.send<TPayload, TResponse>({
      ...rest,
      headers: {
        ...buildAnnouncementAuthHeaders(auth),
        ...(headers ?? {})
      }
    });
  }

  return {
    info() {
      return createServiceClientInfo(ANNOUNCEMENT_SERVICE_NAME, info.baseUrl);
    },
    async listAnnouncements(args, auth, correlationId) {
      const response = await send<never, ClientAnnouncementListResponseV1>({
        method: 'GET',
        endpoint: ANNOUNCEMENT_API_PREFIX,
        query: {
          locale: args.locale,
          placement: normalizePlacementQuery(args.placement),
          limit: args.limit,
          offset: args.offset
        },
        auth: {
          ...auth,
          locale: args.locale
        },
        correlationId
      });
      return normalizeAnnouncementListResponse(
        ensureAnnouncementData<ClientAnnouncementListResponseV1>(response, 'announcement_list_failed')
      );
    },
    async markRead(announcementId, _payload, auth, correlationId) {
      const response = await send<never, unknown>({
        method: 'POST',
        endpoint: `${ANNOUNCEMENT_API_PREFIX}/${encodeURIComponent(announcementId)}/read`,
        auth,
        correlationId
      });
      ensureAnnouncementOk(response, 'announcement_mark_read_failed');
    },
    async dismiss(announcementId, _payload, auth, correlationId) {
      const response = await send<never, unknown>({
        method: 'POST',
        endpoint: `${ANNOUNCEMENT_API_PREFIX}/${encodeURIComponent(announcementId)}/dismiss`,
        auth,
        correlationId
      });
      ensureAnnouncementOk(response, 'announcement_dismiss_failed');
    },
    async getUnreadCount(args, auth, correlationId) {
      const response = await send<never, ClientAnnouncementUnreadCountResponseV1>({
        method: 'GET',
        endpoint: `${ANNOUNCEMENT_API_PREFIX}/unread-count`,
        query: {
          locale: args.locale
        },
        auth: {
          ...auth,
          locale: args.locale ?? auth.locale
        },
        correlationId
      });
      return ensureAnnouncementData<ClientAnnouncementUnreadCountResponseV1>(
        response,
        'announcement_unread_count_failed'
      );
    }
  };
}
