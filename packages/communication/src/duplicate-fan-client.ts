import type {
  DesktopDuplicateFanApplyDecisionRequestV1,
  DesktopDuplicateFanApplyDecisionResponseV1,
  DesktopDuplicateFanCandidateV1,
  DesktopDuplicateFanCheckRequestV1,
  DesktopDuplicateFanCheckResponseV1,
  DesktopDuplicateFanCheckSummaryV1,
  DesktopDuplicateFanConversationJumpTargetV1,
  DesktopDuplicateFanMatchedFieldV1,
  DesktopDuplicateFanProfileJumpTargetV1,
  DesktopDuplicateFanTargetRefV1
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

export interface DuplicateFanAuthContext {
  accessToken?: string;
  deviceId?: string;
  userId?: string;
  username?: string;
  institutionId?: string;
  teamId?: string;
  scopeType?: string;
  roleKey?: string;
}

export class DuplicateFanClientError extends Error {
  readonly code?: string;
  readonly status?: number;

  constructor(message: string, options?: { code?: string; status?: number }) {
    super(message);
    this.name = 'DuplicateFanClientError';
    this.code = options?.code;
    this.status = options?.status;
  }
}

export interface DuplicateFanClient extends ServiceClient {
  check(
    payload: DesktopDuplicateFanCheckRequestV1,
    auth: DuplicateFanAuthContext,
    correlationId: string
  ): Promise<DesktopDuplicateFanCheckResponseV1>;
  applyDecision(
    payload: DesktopDuplicateFanApplyDecisionRequestV1,
    auth: DuplicateFanAuthContext,
    correlationId: string
  ): Promise<DesktopDuplicateFanApplyDecisionResponseV1>;
}

export interface DuplicateFanClientOptions extends ServiceClientFactoryOptions {}

const CONTACT_PROFILE_SERVICE_NAME = 'kt4-contact-profile-service';
const DUPLICATE_FAN_API_PREFIX = '/api/v1/duplicate-fan';

function normalizeTenantScopeType(auth: DuplicateFanAuthContext) {
  if (auth.teamId) {
    return 'team';
  }
  if (auth.institutionId) {
    return 'institution';
  }
  if (auth.scopeType === 'platform') {
    return 'platform';
  }
  return undefined;
}

function buildAuthHeaders(auth: DuplicateFanAuthContext) {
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
    headers['X-Institution-Id'] = auth.institutionId;
    headers['X-KT4-Institution-Id'] = auth.institutionId;
    headers['X-KT4-Actor-Org-Id'] = auth.institutionId;
    headers['X-KT4-Tenant-Id'] = auth.institutionId;
  }
  if (auth.teamId) {
    headers['X-Team-Id'] = auth.teamId;
    headers['X-KT4-Team-Id'] = auth.teamId;
    headers['X-KT4-Actor-Team-Id'] = auth.teamId;
    headers['X-KT4-Tenant-Id'] = auth.teamId;
  }
  const tenantScopeType = normalizeTenantScopeType(auth);
  if (tenantScopeType) {
    headers['X-KT4-Tenant-Scope-Type'] = tenantScopeType;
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

function normalizeTarget(value: unknown): DesktopDuplicateFanTargetRefV1 {
  const record = value && typeof value === 'object' ? (value as Record<string, unknown>) : {};
  const platform = normalizeString(record.platform);
  return {
    platform: platform === 'telegram' ? 'telegram' : 'whatsapp',
    accountId: normalizeOptionalString(record.accountId ?? record.account_id),
    instanceId: normalizeOptionalString(record.instanceId ?? record.instance_id),
    conversationId: normalizeOptionalString(record.conversationId ?? record.conversation_id),
    contactId: normalizeOptionalString(record.contactId ?? record.contact_id),
    externalUid: normalizeOptionalString(record.externalUid ?? record.external_uid),
    username: normalizeOptionalString(record.username),
    phone: normalizeOptionalString(record.phone),
    email: normalizeOptionalString(record.email),
    displayName: normalizeOptionalString(record.displayName ?? record.display_name)
  };
}

function normalizeMatchedField(value: unknown): DesktopDuplicateFanMatchedFieldV1 {
  const record = value && typeof value === 'object' ? (value as Record<string, unknown>) : {};
  return {
    kind: normalizeString(record.kind) as DesktopDuplicateFanMatchedFieldV1['kind'],
    label: normalizeString(record.label),
    sourceValue: normalizeOptionalString(record.sourceValue ?? record.source_value),
    candidateValue: normalizeOptionalString(record.candidateValue ?? record.candidate_value),
    normalizedValue: normalizeOptionalString(record.normalizedValue ?? record.normalized_value)
  };
}

function normalizeConversationJumpTarget(value: unknown): DesktopDuplicateFanConversationJumpTargetV1 | undefined {
  if (!value || typeof value !== 'object') {
    return undefined;
  }
  const record = value as Record<string, unknown>;
  return {
    instanceId: normalizeOptionalString(record.instanceId ?? record.instance_id),
    conversationId: normalizeOptionalString(record.conversationId ?? record.conversation_id)
  };
}

function normalizeProfileJumpTarget(value: unknown): DesktopDuplicateFanProfileJumpTargetV1 | undefined {
  if (!value || typeof value !== 'object') {
    return undefined;
  }
  const record = value as Record<string, unknown>;
  return {
    accountId: normalizeOptionalString(record.accountId ?? record.account_id),
    contactId: normalizeOptionalString(record.contactId ?? record.contact_id)
  };
}

function normalizeCandidate(value: unknown): DesktopDuplicateFanCandidateV1 {
  const record = value && typeof value === 'object' ? (value as Record<string, unknown>) : {};
  const platform = normalizeString(record.platform);
  const matchedFieldsValue = record.matchedFields ?? record.matched_fields;
  return {
    id: normalizeString(record.id),
    candidateTarget: normalizeTarget(record.candidateTarget ?? record.candidate_target),
    customerName: normalizeString(record.customerName ?? record.customer_name),
    platform: platform === 'telegram' ? 'telegram' : 'whatsapp',
    businessAccountId: normalizeOptionalString(record.businessAccountId ?? record.business_account_id),
    businessAccountDisplayName: normalizeOptionalString(
      record.businessAccountDisplayName ?? record.business_account_display_name
    ),
    ownerUserId: normalizeOptionalString(record.ownerUserId ?? record.owner_user_id),
    ownerDisplayName: normalizeOptionalString(record.ownerDisplayName ?? record.owner_display_name),
    lastContactedAt: normalizeOptionalString(record.lastContactedAt ?? record.last_contacted_at),
    profileStatus: normalizeString(record.profileStatus ?? record.profile_status) as DesktopDuplicateFanCandidateV1['profileStatus'],
    decisionStatus: normalizeString(record.decisionStatus ?? record.decision_status) as DesktopDuplicateFanCandidateV1['decisionStatus'],
    decisionScope: normalizeString(record.decisionScope ?? record.decision_scope) as DesktopDuplicateFanCandidateV1['decisionScope'],
    accessMode: normalizeString(record.accessMode ?? record.access_mode) as DesktopDuplicateFanCandidateV1['accessMode'],
    confidence: normalizeString(record.confidence) as DesktopDuplicateFanCandidateV1['confidence'],
    matchedFields: Array.isArray(matchedFieldsValue)
      ? matchedFieldsValue.map(normalizeMatchedField)
      : [],
    summaryText: normalizeOptionalString(record.summaryText ?? record.summary_text),
    conversationJumpTarget: normalizeConversationJumpTarget(
      record.conversationJumpTarget ?? record.conversation_jump_target
    ),
    profileJumpTarget: normalizeProfileJumpTarget(record.profileJumpTarget ?? record.profile_jump_target)
  };
}

function normalizeSummary(value: unknown): DesktopDuplicateFanCheckSummaryV1 {
  const record = value && typeof value === 'object' ? (value as Record<string, unknown>) : {};
  return {
    total: Number(record.total ?? 0),
    highConfidence: Number(record.highConfidence ?? record.high_confidence ?? 0),
    mediumConfidence: Number(record.mediumConfidence ?? record.medium_confidence ?? 0),
    lowConfidence: Number(record.lowConfidence ?? record.low_confidence ?? 0),
    unprocessed: Number(record.unprocessed ?? 0),
    confirmedDuplicate: Number(record.confirmedDuplicate ?? record.confirmed_duplicate ?? 0),
    ignored: Number(record.ignored ?? 0)
  };
}

function normalizeCheckResponse(value: unknown): DesktopDuplicateFanCheckResponseV1 {
  const record = value && typeof value === 'object' ? (value as Record<string, unknown>) : {};
  return {
    requestId: normalizeString(record.requestId ?? record.request_id),
    sourceTarget: normalizeTarget(record.sourceTarget ?? record.source_target),
    candidates: Array.isArray(record.candidates) ? record.candidates.map(normalizeCandidate) : [],
    summary: normalizeSummary(record.summary),
    generatedAt: normalizeString(record.generatedAt ?? record.generated_at)
  };
}

function normalizeAction(value: unknown): DesktopDuplicateFanApplyDecisionResponseV1 {
  const record = value && typeof value === 'object' ? (value as Record<string, unknown>) : {};
  return {
    sourceTarget: normalizeTarget(record.sourceTarget ?? record.source_target),
    candidateTarget: normalizeTarget(record.candidateTarget ?? record.candidate_target),
    decisionStatus: normalizeString(record.decisionStatus ?? record.decision_status) as DesktopDuplicateFanApplyDecisionResponseV1['decisionStatus'],
    decisionScope: normalizeString(record.decisionScope ?? record.decision_scope) as DesktopDuplicateFanApplyDecisionResponseV1['decisionScope'],
    note: normalizeOptionalString(record.note),
    updatedAt: normalizeString(record.updatedAt ?? record.updated_at),
    updatedBy: normalizeOptionalString(record.updatedBy ?? record.updated_by)
  };
}

function ensureData<T>(
  response: Kt4ResponseEnvelope<unknown>,
  fallbackMessage: string,
  normalize: (value: unknown) => T
): T {
  if (!response.success || response.data === undefined || response.data === null) {
    throw new DuplicateFanClientError(response.error ?? response.code ?? fallbackMessage, {
      code: response.code,
      status: response.status
    });
  }
  return normalize(response.data);
}

export function createDuplicateFanClient(options: DuplicateFanClientOptions): DuplicateFanClient {
  const [info, gateway] = createKt4ConfiguredGateway(CONTACT_PROFILE_SERVICE_NAME, {
    baseUrl: options.baseUrl,
    defaultHeaders: options.defaultHeaders
  });

  function send<TPayload, TResponse>(
    request: Omit<Kt4RequestEnvelope<TPayload>, 'headers'> & {
      auth: DuplicateFanAuthContext;
      headers?: Record<string, string>;
    }
  ) {
    const { auth, headers, ...rest } = request;
    return gateway.send<TPayload, TResponse>({
      ...rest,
      headers: {
        ...buildAuthHeaders(auth),
        ...(headers ?? {})
      }
    });
  }

  return {
    info() {
      return createServiceClientInfo(CONTACT_PROFILE_SERVICE_NAME, info.baseUrl);
    },
    async check(payload, auth, correlationId) {
      const response = await send<DesktopDuplicateFanCheckRequestV1, DesktopDuplicateFanCheckResponseV1>({
        method: 'POST',
        endpoint: `${DUPLICATE_FAN_API_PREFIX}/check`,
        payload,
        auth,
        correlationId,
        timeoutMs: 15_000
      });
      return ensureData(response, 'duplicate_fan_check_failed', normalizeCheckResponse);
    },
    async applyDecision(payload, auth, correlationId) {
      const response = await send<
        DesktopDuplicateFanApplyDecisionRequestV1,
        DesktopDuplicateFanApplyDecisionResponseV1
      >({
        method: 'POST',
        endpoint: `${DUPLICATE_FAN_API_PREFIX}/decisions`,
        payload,
        auth,
        correlationId,
        timeoutMs: 15_000
      });
      return ensureData(response, 'duplicate_fan_apply_decision_failed', normalizeAction);
    }
  };
}
