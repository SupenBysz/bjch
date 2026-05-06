import type {
  DesktopSupportAddMessageRequestV1,
  DesktopSupportAttachmentV1,
  DesktopSupportCreateTicketRequestV1,
  DesktopSupportTicketDetailV1,
  DesktopSupportTicketListResultV1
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

export interface SupportAuthContext {
  accessToken?: string;
  deviceId?: string;
  userId?: string;
  username?: string;
  institutionId?: string;
  teamId?: string;
  scopeType?: string;
  roleKey?: string;
}

export class SupportClientError extends Error {
  readonly code?: string;
  readonly status?: number;

  constructor(message: string, options?: { code?: string; status?: number }) {
    super(message);
    this.name = 'SupportClientError';
    this.code = options?.code;
    this.status = options?.status;
  }
}

export interface SupportClient extends ServiceClient {
  createTicket(
    payload: DesktopSupportCreateTicketRequestV1,
    auth: SupportAuthContext,
    correlationId: string
  ): Promise<DesktopSupportTicketDetailV1>;
  listMyTickets(auth: SupportAuthContext, correlationId: string): Promise<DesktopSupportTicketListResultV1>;
  getMyTicket(ticketId: string, auth: SupportAuthContext, correlationId: string): Promise<DesktopSupportTicketDetailV1>;
  addMyMessage(
    ticketId: string,
    payload: DesktopSupportAddMessageRequestV1,
    auth: SupportAuthContext,
    correlationId: string
  ): Promise<DesktopSupportTicketDetailV1>;
}

export interface SupportClientOptions extends ServiceClientFactoryOptions {}

const SUPPORT_SERVICE_NAME = 'kt4-support-service';
const SUPPORT_API_PREFIX = '/api/v1/support';

function buildSupportAuthHeaders(auth: SupportAuthContext) {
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
  if (auth.userId) {
    headers['X-KT4-Actor-Id'] = auth.userId;
  }
  if (auth.username) {
    headers['X-KT4-Actor-Username'] = auth.username;
  }
  if (auth.institutionId) {
    headers['X-KT4-Institution-Id'] = auth.institutionId;
  }
  if (auth.teamId) {
    headers['X-KT4-Team-Id'] = auth.teamId;
  }
  if (auth.scopeType) {
    headers['X-KT4-Scope-Type'] = auth.scopeType;
  }
  if (auth.roleKey) {
    headers['X-KT4-Role-Key'] = auth.roleKey;
  }

  return headers;
}

function normalizeString(value: unknown) {
  return typeof value === 'string' ? value : '';
}

function normalizeOptionalString(value: unknown) {
  const normalized = normalizeString(value).trim();
  return normalized || undefined;
}

function normalizeTicket(value: unknown): DesktopSupportTicketDetailV1['ticket'] {
  const record = value && typeof value === 'object' ? value as Record<string, unknown> : {};
  return {
    id: normalizeString(record.id),
    ticketNo: normalizeString(record.ticketNo ?? record.ticket_no),
    type: normalizeString(record.type) as DesktopSupportTicketDetailV1['ticket']['type'],
    title: normalizeString(record.title),
    description: normalizeString(record.description),
    status: normalizeString(record.status) as DesktopSupportTicketDetailV1['ticket']['status'],
    priority: normalizeOptionalString(record.priority),
    userId: normalizeString(record.userId ?? record.user_id),
    institutionId: normalizeOptionalString(record.institutionId ?? record.institution_id),
    teamId: normalizeOptionalString(record.teamId ?? record.team_id),
    assigneeId: normalizeOptionalString(record.assigneeId ?? record.assignee_id),
    createdAt: normalizeString(record.createdAt ?? record.created_at),
    updatedAt: normalizeString(record.updatedAt ?? record.updated_at)
  };
}

function normalizeMessage(value: unknown): DesktopSupportTicketDetailV1['messages'][number] {
  const record = value && typeof value === 'object' ? value as Record<string, unknown> : {};
  return {
    id: normalizeString(record.id),
    ticketId: normalizeString(record.ticketId ?? record.ticket_id),
    senderType: normalizeString(record.senderType ?? record.sender_type) as DesktopSupportTicketDetailV1['messages'][number]['senderType'],
    senderId: normalizeOptionalString(record.senderId ?? record.sender_id),
    visibility: normalizeString(record.visibility) as DesktopSupportTicketDetailV1['messages'][number]['visibility'],
    content: normalizeString(record.content),
    attachments: Array.isArray(record.attachments) ? record.attachments.map(normalizeAttachment) : [],
    createdAt: normalizeString(record.createdAt ?? record.created_at)
  };
}

function normalizeAttachment(value: unknown): DesktopSupportAttachmentV1 {
  const record = value && typeof value === 'object' ? value as Record<string, unknown> : {};
  return {
    id: normalizeString(record.id),
    ticketId: normalizeString(record.ticketId ?? record.ticket_id),
    messageId: normalizeOptionalString(record.messageId ?? record.message_id),
    assetId: normalizeString(record.assetId ?? record.asset_id),
    fileName: normalizeString(record.fileName ?? record.file_name),
    contentType: normalizeString(record.contentType ?? record.content_type),
    sizeBytes: Number(record.sizeBytes ?? record.size_bytes ?? 0),
    attachmentRole: normalizeOptionalString(record.attachmentRole ?? record.attachment_role) as DesktopSupportAttachmentV1['attachmentRole'],
    createdAt: normalizeString(record.createdAt ?? record.created_at)
  };
}

function normalizeDiagnostic(value: unknown): DesktopSupportTicketDetailV1['diagnostic'] {
  if (!value || typeof value !== 'object') {
    return undefined;
  }
  const record = value as Record<string, unknown>;
  return {
    id: normalizeString(record.id),
    ticketId: normalizeString(record.ticketId ?? record.ticket_id),
    snapshot: record.snapshot && typeof record.snapshot === 'object'
      ? record.snapshot as Record<string, unknown>
      : {},
    createdAt: normalizeString(record.createdAt ?? record.created_at)
  };
}

function normalizeDetail(value: unknown): DesktopSupportTicketDetailV1 {
  const record = value && typeof value === 'object' ? value as Record<string, unknown> : {};
  return {
    ticket: normalizeTicket(record.ticket),
    messages: Array.isArray(record.messages) ? record.messages.map(normalizeMessage) : [],
    attachments: Array.isArray(record.attachments) ? record.attachments.map(normalizeAttachment) : [],
    diagnostic: normalizeDiagnostic(record.diagnostic)
  };
}

function normalizeList(value: unknown): DesktopSupportTicketListResultV1 {
  const record = value && typeof value === 'object' ? value as Record<string, unknown> : {};
  const items = Array.isArray(record.items) ? record.items.map(normalizeTicket) : [];
  return {
    items,
    total: typeof record.total === 'number' && Number.isFinite(record.total) ? record.total : items.length
  };
}

function ensureSupportData<T>(
  response: Kt4ResponseEnvelope<unknown>,
  fallbackMessage: string,
  normalize: (value: unknown) => T
): T {
  if (!response.success || response.data === undefined || response.data === null) {
    throw new SupportClientError(response.error ?? response.code ?? fallbackMessage, {
      code: response.code,
      status: response.status
    });
  }
  return normalize(response.data);
}

export function createSupportClient(options: SupportClientOptions): SupportClient {
  const [info, gateway] = createKt4ConfiguredGateway(SUPPORT_SERVICE_NAME, {
    baseUrl: options.baseUrl,
    defaultHeaders: options.defaultHeaders
  });

  function send<TPayload, TResponse>(request: Omit<Kt4RequestEnvelope<TPayload>, 'headers'> & {
    auth: SupportAuthContext;
    headers?: Record<string, string>;
  }) {
    const { auth, headers, ...rest } = request;
    return gateway.send<TPayload, TResponse>({
      ...rest,
      headers: {
        ...buildSupportAuthHeaders(auth),
        ...(headers ?? {})
      }
    });
  }

  return {
    info() {
      return createServiceClientInfo(SUPPORT_SERVICE_NAME, info.baseUrl);
    },
    async createTicket(payload, auth, correlationId) {
      const response = await send<DesktopSupportCreateTicketRequestV1, DesktopSupportTicketDetailV1>({
        method: 'POST',
        endpoint: `${SUPPORT_API_PREFIX}/tickets`,
        payload,
        auth,
        correlationId,
        timeoutMs: 15_000
      });
      return ensureSupportData(response, 'support_ticket_create_failed', normalizeDetail);
    },
    async listMyTickets(auth, correlationId) {
      const response = await send<never, DesktopSupportTicketListResultV1>({
        method: 'GET',
        endpoint: `${SUPPORT_API_PREFIX}/my/tickets`,
        auth,
        correlationId
      });
      return ensureSupportData(response, 'support_ticket_list_failed', normalizeList);
    },
    async getMyTicket(ticketId, auth, correlationId) {
      const response = await send<never, DesktopSupportTicketDetailV1>({
        method: 'GET',
        endpoint: `${SUPPORT_API_PREFIX}/my/tickets/${encodeURIComponent(ticketId)}`,
        auth,
        correlationId
      });
      return ensureSupportData(response, 'support_ticket_detail_failed', normalizeDetail);
    },
    async addMyMessage(ticketId, payload, auth, correlationId) {
      const response = await send<DesktopSupportAddMessageRequestV1, DesktopSupportTicketDetailV1>({
        method: 'POST',
        endpoint: `${SUPPORT_API_PREFIX}/my/tickets/${encodeURIComponent(ticketId)}/messages`,
        payload,
        auth,
        correlationId
      });
      return ensureSupportData(response, 'support_ticket_message_failed', normalizeDetail);
    }
  };
}
