import type {
  DesktopDuplicateFanApplyDecisionRequestV1,
  DesktopDuplicateFanApplyDecisionResponseV1,
  DesktopDuplicateFanBatchCheckRequestV1,
  DesktopDuplicateFanBatchCheckResponseV1,
  DesktopDuplicateFanBatchInputItemV1,
  DesktopDuplicateFanBatchMatchV1,
  DesktopDuplicateFanBatchResultItemV1,
  DesktopDuplicateFanBatchSummaryV1,
  DesktopDuplicateFanCandidateV1,
  DesktopDuplicateFanCheckRequestV1,
  DesktopDuplicateFanCheckResponseV1,
  DesktopDuplicateFanCheckSummaryV1,
  DesktopDuplicateFanConversationJumpTargetV1,
  DesktopDuplicateFanDetectionModeV1,
  DesktopDuplicateFanInputKindV1,
  DesktopDuplicateFanMatchedFieldV1,
  DesktopDuplicateFanPlatformV1,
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
  checkBatch(
    payload: DesktopDuplicateFanBatchCheckRequestV1,
    auth: DuplicateFanAuthContext,
    correlationId: string
  ): Promise<DesktopDuplicateFanBatchCheckResponseV1>;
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

function normalizePlatform(value: unknown): DesktopDuplicateFanPlatformV1 {
  return value === 'telegram' ? 'telegram' : 'whatsapp';
}

function normalizeInputKind(value: unknown): DesktopDuplicateFanInputKindV1 {
  if (value === 'email' || value === 'external_uid' || value === 'username') {
    return value;
  }
  return 'phone';
}

function normalizeDetectionMode(value: unknown): DesktopDuplicateFanDetectionModeV1 {
  if (value === 'external_uid' || value === 'username') {
    return value;
  }
  return 'contact';
}

function normalizeVisibility(value: unknown) {
  if (value === 'masked' || value === 'hidden') {
    return value;
  }
  return 'plain';
}

function normalizeTarget(value: unknown): DesktopDuplicateFanTargetRefV1 {
  const record = value && typeof value === 'object' ? (value as Record<string, unknown>) : {};
  return {
    platform: normalizePlatform(record.platform),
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
  const matchedFieldsValue = record.matchedFields ?? record.matched_fields;
  return {
    id: normalizeString(record.id),
    candidateTarget: normalizeTarget(record.candidateTarget ?? record.candidate_target),
    customerName: normalizeString(record.customerName ?? record.customer_name),
    platform: normalizePlatform(record.platform),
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
    visibility: normalizeVisibility(record.visibility),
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

function normalizeBatchInputItem(value: unknown): DesktopDuplicateFanBatchInputItemV1 {
  const record = value && typeof value === 'object' ? (value as Record<string, unknown>) : {};
  return {
    inputItemId: normalizeString(record.inputItemId ?? record.input_item_id),
    sourceIndex: Number(record.sourceIndex ?? record.source_index ?? 0),
    rawInput: normalizeString(record.rawInput ?? record.raw_input),
    inputKind: normalizeInputKind(record.inputKind ?? record.input_kind),
    platform: record.platform ? normalizePlatform(record.platform) : undefined,
    normalizedValue: normalizeString(record.normalizedValue ?? record.normalized_value)
  };
}

function normalizeBatchMatch(value: unknown): DesktopDuplicateFanBatchMatchV1 {
  const record = value && typeof value === 'object' ? (value as Record<string, unknown>) : {};
  const candidateTarget = normalizeTarget(record.candidateTarget ?? record.candidate_target);
  const platform = record.platform ? normalizePlatform(record.platform) : candidateTarget.platform;
  return {
    matchId: normalizeString(record.matchId ?? record.match_id ?? record.id),
    candidateTarget,
    customerName: normalizeOptionalString(record.customerName ?? record.customer_name),
    socialAccountName: normalizeOptionalString(record.socialAccountName ?? record.social_account_name),
    platform,
    matchedField: normalizeInputKind(record.matchedField ?? record.matched_field),
    matchedValue: normalizeOptionalString(record.matchedValue ?? record.matched_value),
    normalizedValue: normalizeString(record.normalizedValue ?? record.normalized_value),
    businessAccountId: normalizeOptionalString(record.businessAccountId ?? record.business_account_id),
    businessAccountDisplayName: normalizeOptionalString(
      record.businessAccountDisplayName ?? record.business_account_display_name
    ),
    ownerUserId: normalizeOptionalString(record.ownerUserId ?? record.owner_user_id),
    ownerDisplayName: normalizeOptionalString(record.ownerDisplayName ?? record.owner_display_name),
    institutionId: normalizeOptionalString(record.institutionId ?? record.institution_id),
    institutionName: normalizeOptionalString(record.institutionName ?? record.institution_name),
    teamId: normalizeOptionalString(record.teamId ?? record.team_id),
    teamName: normalizeOptionalString(record.teamName ?? record.team_name),
    lastContactedAt: normalizeOptionalString(record.lastContactedAt ?? record.last_contacted_at),
    profileStatus: normalizeOptionalString(record.profileStatus ?? record.profile_status) as DesktopDuplicateFanBatchMatchV1['profileStatus'],
    decisionStatus: normalizeString(record.decisionStatus ?? record.decision_status ?? 'unprocessed') as DesktopDuplicateFanBatchMatchV1['decisionStatus'],
    decisionScope: normalizeString(record.decisionScope ?? record.decision_scope ?? 'batch_input_match') as DesktopDuplicateFanBatchMatchV1['decisionScope'],
    accessMode: normalizeString(record.accessMode ?? record.access_mode ?? 'summary') as DesktopDuplicateFanBatchMatchV1['accessMode'],
    visibility: normalizeVisibility(record.visibility),
    summaryText: normalizeOptionalString(record.summaryText ?? record.summary_text),
    note: normalizeOptionalString(record.note),
    conversationJumpTarget: normalizeConversationJumpTarget(
      record.conversationJumpTarget ?? record.conversation_jump_target
    ),
    profileJumpTarget: normalizeProfileJumpTarget(record.profileJumpTarget ?? record.profile_jump_target)
  };
}

function normalizeBatchResultItem(value: unknown): DesktopDuplicateFanBatchResultItemV1 {
  const record = value && typeof value === 'object' ? (value as Record<string, unknown>) : {};
  const matchesValue = record.matches ?? record.candidates;
  return {
    inputItemId: normalizeString(record.inputItemId ?? record.input_item_id),
    sourceIndex: Number(record.sourceIndex ?? record.source_index ?? 0),
    rawInput: normalizeString(record.rawInput ?? record.raw_input),
    inputKind: normalizeInputKind(record.inputKind ?? record.input_kind),
    platform: record.platform ? normalizePlatform(record.platform) : undefined,
    normalizedValue: normalizeString(record.normalizedValue ?? record.normalized_value),
    status: normalizeString(record.status) === 'invalid'
      ? 'invalid'
      : Array.isArray(matchesValue) && matchesValue.length > 0
        ? 'hit'
        : normalizeString(record.status) === 'hit'
          ? 'hit'
          : 'not_hit',
    invalidReason: normalizeOptionalString(record.invalidReason ?? record.invalid_reason),
    matches: Array.isArray(matchesValue) ? matchesValue.map(normalizeBatchMatch) : []
  };
}

function normalizeBatchSummary(value: unknown, results: DesktopDuplicateFanBatchResultItemV1[]): DesktopDuplicateFanBatchSummaryV1 {
  const record = value && typeof value === 'object' ? (value as Record<string, unknown>) : {};
  const hit = results.filter((item) => item.status === 'hit').length;
  const invalid = results.filter((item) => item.status === 'invalid').length;
  return {
    total: Number(record.total ?? results.length),
    valid: Number(record.valid ?? record.valid_count ?? Math.max(results.length - invalid, 0)),
    submitted: Number(record.submitted ?? record.submitted_count ?? Math.max(results.length - invalid, 0)),
    duplicate: Number(record.duplicate ?? record.duplicate_count ?? 0),
    invalid: Number(record.invalid ?? record.invalid_count ?? invalid),
    hit: Number(record.hit ?? record.hit_count ?? hit),
    notHit: Number(record.notHit ?? record.not_hit ?? record.not_hit_count ?? Math.max(results.length - invalid - hit, 0)),
    processed: Number(record.processed ?? record.processed_count ?? 0),
    ignored: Number(record.ignored ?? record.ignored_count ?? 0)
  };
}

function normalizeBatchCheckResponse(value: unknown): DesktopDuplicateFanBatchCheckResponseV1 {
  const record = value && typeof value === 'object' ? (value as Record<string, unknown>) : {};
  const resultsValue = record.results ?? record.items;
  const results = Array.isArray(resultsValue) ? resultsValue.map(normalizeBatchResultItem) : [];
  return {
    batchId: normalizeString(record.batchId ?? record.batch_id),
    results,
    summary: normalizeBatchSummary(record.summary, results),
    generatedAt: normalizeString(record.generatedAt ?? record.generated_at)
  };
}

function normalizeAction(value: unknown): DesktopDuplicateFanApplyDecisionResponseV1 {
  const record = value && typeof value === 'object' ? (value as Record<string, unknown>) : {};
  const sourceTargetValue = record.sourceTarget ?? record.source_target;
  const candidateTargetValue = record.candidateTarget ?? record.candidate_target;
  return {
    sourceTarget: sourceTargetValue ? normalizeTarget(sourceTargetValue) : undefined,
    candidateTarget: candidateTargetValue ? normalizeTarget(candidateTargetValue) : undefined,
    batchId: normalizeOptionalString(record.batchId ?? record.batch_id),
    sourceIndex: record.sourceIndex !== undefined || record.source_index !== undefined
      ? Number(record.sourceIndex ?? record.source_index)
      : undefined,
    inputItemId: normalizeOptionalString(record.inputItemId ?? record.input_item_id),
    matchId: normalizeOptionalString(record.matchId ?? record.match_id),
    decisionStatus: normalizeString(record.decisionStatus ?? record.decision_status) as DesktopDuplicateFanApplyDecisionResponseV1['decisionStatus'],
    decisionScope: normalizeString(record.decisionScope ?? record.decision_scope ?? 'batch_input_match') as DesktopDuplicateFanApplyDecisionResponseV1['decisionScope'],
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
    async checkBatch(payload, auth, correlationId) {
      const response = await send<DesktopDuplicateFanBatchCheckRequestV1, DesktopDuplicateFanBatchCheckResponseV1>({
        method: 'POST',
        endpoint: `${DUPLICATE_FAN_API_PREFIX}/batch-check`,
        payload: {
          ...payload,
          detectionMode: normalizeDetectionMode(payload.detectionMode),
          items: payload.items.map(normalizeBatchInputItem)
        },
        auth,
        correlationId,
        timeoutMs: 20_000
      });
      return ensureData(response, 'duplicate_fan_batch_check_failed', normalizeBatchCheckResponse);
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
