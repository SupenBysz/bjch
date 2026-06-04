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
  DesktopDuplicateFanTargetRefV1,
  DesktopValidContactAccountBindingV1,
  DesktopValidContactAccountBindingListResponseV1,
  DesktopValidContactAddedContactListRequestV1,
  DesktopValidContactAddedContactListResponseV1,
  DesktopValidContactAddedContactV1,
  DesktopValidContactBindableTicketListRequestV1,
  DesktopValidContactBindableTicketListResponseV1,
  DesktopValidContactBindableTicketV1,
  DesktopValidContactTicketStatsTreeResponseV1,
  DesktopValidContactPlatformAccountCandidateListRequestV1,
  DesktopValidContactPlatformAccountCandidateListResponseV1,
  DesktopValidContactPlatformAccountCandidateV1,
  DesktopValidContactBindSelectedPlatformAccountRequestV1,
  DesktopValidContactDeleteAccountBindingRequestV1,
  DesktopValidContactDeleteAccountBindingResponseV1,
  DesktopValidContactPatchAccountBindingRequestV1,
  DesktopValidContactPatchAccountBindingSnapshotRequestV1,
  DesktopValidContactPlatformV1,
  DesktopValidContactRuntimeContactSyncEventsRequestV1,
  DesktopValidContactRuntimeContactSyncEventsResponseV1,
  DesktopValidContactRuntimePlatformAccountSnapshotRequestV1,
  DesktopValidContactResolveCurrentPlatformAccountRequestV1,
  DesktopValidContactResolveCurrentPlatformAccountResponseV1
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
  resolveCurrentPlatformAccount(
    payload: DesktopValidContactResolveCurrentPlatformAccountRequestV1,
    auth: DuplicateFanAuthContext,
    correlationId: string
  ): Promise<DesktopValidContactResolveCurrentPlatformAccountResponseV1>;
  upsertCurrentPlatformAccount(
    payload: DesktopValidContactRuntimePlatformAccountSnapshotRequestV1,
    auth: DuplicateFanAuthContext,
    correlationId: string
  ): Promise<DesktopValidContactResolveCurrentPlatformAccountResponseV1>;
  syncValidContactRuntimeContactEvents(
    payload: DesktopValidContactRuntimeContactSyncEventsRequestV1,
    auth: DuplicateFanAuthContext,
    correlationId: string
  ): Promise<DesktopValidContactRuntimeContactSyncEventsResponseV1>;
  listBindableValidContactTickets(
    payload: DesktopValidContactBindableTicketListRequestV1,
    auth: DuplicateFanAuthContext,
    correlationId: string
  ): Promise<DesktopValidContactBindableTicketListResponseV1>;
  listValidContactPlatformAccountCandidates(
    payload: DesktopValidContactPlatformAccountCandidateListRequestV1,
    auth: DuplicateFanAuthContext,
    correlationId: string
  ): Promise<DesktopValidContactPlatformAccountCandidateListResponseV1>;
  bindSelectedPlatformAccountToTicket(
    payload: DesktopValidContactBindSelectedPlatformAccountRequestV1,
    auth: DuplicateFanAuthContext,
    correlationId: string
  ): Promise<DesktopValidContactAccountBindingListResponseV1>;
  patchTicketAccountBinding(
    payload: DesktopValidContactPatchAccountBindingRequestV1,
    auth: DuplicateFanAuthContext,
    correlationId: string
  ): Promise<DesktopValidContactAccountBindingV1>;
  patchTicketAccountBindingSnapshot(
    payload: DesktopValidContactPatchAccountBindingSnapshotRequestV1,
    auth: DuplicateFanAuthContext,
    correlationId: string
  ): Promise<DesktopValidContactAccountBindingV1>;
  deleteTicketAccountBinding(
    payload: DesktopValidContactDeleteAccountBindingRequestV1,
    auth: DuplicateFanAuthContext,
    correlationId: string
  ): Promise<DesktopValidContactDeleteAccountBindingResponseV1>;
  getValidContactTicketStatsTree(
    ticketId: string,
    auth: DuplicateFanAuthContext,
    correlationId: string
  ): Promise<DesktopValidContactTicketStatsTreeResponseV1>;
  listValidContactAddedContacts(
    payload: DesktopValidContactAddedContactListRequestV1,
    auth: DuplicateFanAuthContext,
    correlationId: string
  ): Promise<DesktopValidContactAddedContactListResponseV1>;
}

export interface DuplicateFanClientOptions extends ServiceClientFactoryOptions {}

const CONTACT_PROFILE_SERVICE_NAME = 'kt4-contact-profile-service';
const DUPLICATE_FAN_API_PREFIX = '/api/v1/duplicate-fan';
const VALID_CONTACT_API_PREFIX = '/api/v1/valid-contact';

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

function normalizeOptionalBoolean(value: unknown, fallback = false) {
  return typeof value === 'boolean' ? value : fallback;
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


function normalizeValidContactPlatform(value: unknown): DesktopValidContactPlatformV1 {
  return value === 'telegram' ? 'telegram' : 'whatsapp';
}

function normalizeValidContactSummary(value: unknown) {
  const record = value && typeof value === 'object' ? (value as Record<string, unknown>) : {};
  return {
    total: Number(record.total ?? 0),
    valid: Number(record.valid ?? 0),
    invalid: Number(record.invalid ?? 0),
    duplicateInTicket: Number(record.duplicateInTicket ?? record.duplicate_in_ticket ?? 0),
    duplicateExistingContact: Number(record.duplicateExistingContact ?? record.duplicate_existing_contact ?? 0),
    previouslyCountedValid: Number(record.previouslyCountedValid ?? record.previously_counted_valid ?? 0),
    error: Number(record.error ?? 0)
  };
}

function normalizeValidContactAccountStats(value: unknown) {
  const record = value && typeof value === 'object' ? (value as Record<string, unknown>) : {};
  return {
    visitCount: Number(record.visitCount ?? record.visit_count ?? 0),
    clickCount: Number(record.clickCount ?? record.click_count ?? 0),
    addSuccessCount: Number(record.addSuccessCount ?? record.add_success_count ?? 0),
    validCount: Number(record.validCount ?? record.valid_count ?? 0),
    invalidCount: Number(record.invalidCount ?? record.invalid_count ?? 0)
  };
}

function normalizeValidContactEffectiveScope(value: unknown) {
  const record = value && typeof value === 'object' ? (value as Record<string, unknown>) : {};
  const effectiveTeamIdsValue = record.effectiveTeamIds ?? record.effective_team_ids;
  return {
    selectedScopeType: normalizeString(record.selectedScopeType ?? record.selected_scope_type) as 'team' | 'org' | 'platform',
    selectedScopeRefId: normalizeOptionalString(record.selectedScopeRefId ?? record.selected_scope_ref_id),
    effectiveScopeType: normalizeString(record.effectiveScopeType ?? record.effective_scope_type) as 'team' | 'org' | 'platform',
    effectiveScopeRefId: normalizeString(record.effectiveScopeRefId ?? record.effective_scope_ref_id),
    effectiveTeamIds: Array.isArray(effectiveTeamIdsValue)
      ? effectiveTeamIdsValue.map(normalizeString).filter(Boolean)
      : undefined
  };
}

function normalizeValidContactResolvedAccount(value: unknown): DesktopValidContactResolveCurrentPlatformAccountResponseV1 {
  const record = value && typeof value === 'object' ? (value as Record<string, unknown>) : {};
  return {
    platformAccountId: normalizeString(record.platformAccountId ?? record.platform_account_id),
    platform: normalizeValidContactPlatform(record.platform),
    platformAccountUid: normalizeOptionalString(record.platformAccountUid ?? record.platform_account_uid),
    displayName: normalizeString(record.displayName ?? record.display_name),
    phoneE164: normalizeOptionalString(record.phoneE164 ?? record.phone_e164),
    onlineStatus: normalizeString(record.onlineStatus ?? record.online_status ?? 'unknown') as DesktopValidContactResolveCurrentPlatformAccountResponseV1['onlineStatus'],
    lastOnlineAt: normalizeOptionalString(record.lastOnlineAt ?? record.last_online_at),
    lastSyncedAt: normalizeOptionalString(record.lastSyncedAt ?? record.last_synced_at)
  };
}

function normalizeValidContactBindableTicket(value: unknown): DesktopValidContactBindableTicketV1 {
  const record = value && typeof value === 'object' ? (value as Record<string, unknown>) : {};
  return {
    id: normalizeString(record.id),
    ticketNo: normalizeString(record.ticketNo ?? record.ticket_no),
    name: normalizeString(record.name),
    remark: normalizeOptionalString(record.remark),
    platform: normalizeValidContactPlatform(record.platform),
    status: normalizeString(record.status) as DesktopValidContactBindableTicketV1['status'],
    ownerTeamId: normalizeOptionalString(record.ownerTeamId ?? record.owner_team_id),
    ownerTeamName: normalizeOptionalString(record.ownerTeamName ?? record.owner_team_name),
    includeChildTeams: Boolean(record.includeChildTeams ?? record.include_child_teams),
    teamScopeSource: normalizeOptionalString(record.teamScopeSource ?? record.team_scope_source),
    effectiveScope: normalizeValidContactEffectiveScope(record.effectiveScope ?? record.effective_scope),
    validityWindowDays: Number(record.validityWindowDays ?? record.validity_window_days ?? 0),
    expiresAt: normalizeOptionalString(record.expiresAt ?? record.expires_at),
    summary: normalizeValidContactSummary(record.summary),
    createdBy: normalizeString(record.createdBy ?? record.created_by),
    createdAt: normalizeString(record.createdAt ?? record.created_at),
    updatedAt: normalizeString(record.updatedAt ?? record.updated_at),
    bindingStatus: normalizeString(record.bindingStatus ?? record.binding_status ?? 'unbound') as DesktopValidContactBindableTicketV1['bindingStatus'],
    currentAccountBindingId: normalizeOptionalString(record.currentAccountBindingId ?? record.current_account_binding_id),
    bindingCount: Number(record.bindingCount ?? record.binding_count ?? 0),
    bindingStats: normalizeValidContactAccountStats(record.bindingStats ?? record.binding_stats),
    canBind: Boolean(record.canBind ?? record.can_bind),
    disabledReason: normalizeOptionalString(record.disabledReason ?? record.disabled_reason)
  };
}

function normalizeValidContactBindableTicketList(value: unknown): DesktopValidContactBindableTicketListResponseV1 {
  const record = value && typeof value === 'object' ? (value as Record<string, unknown>) : {};
  const itemsValue = record.items;
  return {
    items: Array.isArray(itemsValue) ? itemsValue.map(normalizeValidContactBindableTicket) : [],
    page: Number(record.page ?? 1),
    pageSize: Number(record.pageSize ?? record.page_size ?? 20),
    total: Number(record.total ?? 0)
  };
}


function normalizeValidContactTicketStatsTree(value: unknown): DesktopValidContactTicketStatsTreeResponseV1 {
  const record = value && typeof value === 'object' ? (value as Record<string, unknown>) : {};
  const ticketRecord = record.ticket && typeof record.ticket === 'object' ? (record.ticket as Record<string, unknown>) : {};
  const accountsValue = ticketRecord.accounts;
  return {
    ticket: {
      id: normalizeString(ticketRecord.id),
      ticketNo: normalizeString(ticketRecord.ticketNo ?? ticketRecord.ticket_no),
      name: normalizeString(ticketRecord.name),
      platform: normalizeValidContactPlatform(ticketRecord.platform),
      status: normalizeString(ticketRecord.status) as DesktopValidContactTicketStatsTreeResponseV1['ticket']['status'],
      stats: normalizeValidContactAccountStats(ticketRecord.stats),
      accounts: Array.isArray(accountsValue)
        ? accountsValue.map((accountValue) => {
            const accountRecord = accountValue && typeof accountValue === 'object' ? (accountValue as Record<string, unknown>) : {};
            const dailyValue = accountRecord.dailyStats ?? accountRecord.daily_stats;
            return {
              bindingId: normalizeOptionalString(accountRecord.bindingId ?? accountRecord.binding_id),
              platform: normalizeValidContactPlatform(accountRecord.platform),
              platformAccountId: normalizeOptionalString(accountRecord.platformAccountId ?? accountRecord.platform_account_id),
              displayName: normalizeOptionalString(accountRecord.displayName ?? accountRecord.display_name),
              username: normalizeOptionalString(accountRecord.username),
              publicHandle: normalizeOptionalString(accountRecord.publicHandle ?? accountRecord.public_handle),
              publicHandleType: normalizeOptionalString(accountRecord.publicHandleType ?? accountRecord.public_handle_type) as DesktopValidContactTicketStatsTreeResponseV1['ticket']['accounts'][number]['publicHandleType'],
              employeeId: normalizeOptionalString(accountRecord.employeeId ?? accountRecord.employee_id),
              employeeName: normalizeOptionalString(accountRecord.employeeName ?? accountRecord.employee_name),
              teamId: normalizeOptionalString(accountRecord.teamId ?? accountRecord.team_id),
              teamName: normalizeOptionalString(accountRecord.teamName ?? accountRecord.team_name),
              status: normalizeOptionalString(accountRecord.status) as 'enabled' | 'disabled' | undefined,
              onlineStatus: normalizeOptionalString(accountRecord.onlineStatus ?? accountRecord.online_status) as 'online' | 'offline' | 'unknown' | undefined,
              lastOnlineAt: normalizeOptionalString(accountRecord.lastOnlineAt ?? accountRecord.last_online_at),
              targetCount: Number(accountRecord.targetCount ?? accountRecord.target_count ?? 0),
              targetProgress: Number(accountRecord.targetProgress ?? accountRecord.target_progress ?? 0),
              targetReached: Boolean(accountRecord.targetReached ?? accountRecord.target_reached),
              targetReachedAt: normalizeOptionalString(accountRecord.targetReachedAt ?? accountRecord.target_reached_at),
              snapshotStatus: normalizeOptionalString(accountRecord.snapshotStatus ?? accountRecord.snapshot_status) as DesktopValidContactTicketStatsTreeResponseV1['ticket']['accounts'][number]['snapshotStatus'],
              snapshotStartedAt: normalizeOptionalString(accountRecord.snapshotStartedAt ?? accountRecord.snapshot_started_at),
              snapshotReadyAt: normalizeOptionalString(accountRecord.snapshotReadyAt ?? accountRecord.snapshot_ready_at),
              snapshotFailedAt: normalizeOptionalString(accountRecord.snapshotFailedAt ?? accountRecord.snapshot_failed_at),
              snapshotError: normalizeOptionalString(accountRecord.snapshotError ?? accountRecord.snapshot_error),
              countingEnabledAt: normalizeOptionalString(accountRecord.countingEnabledAt ?? accountRecord.counting_enabled_at),
              canUnbind: normalizeOptionalBoolean(accountRecord.canUnbind ?? accountRecord.can_unbind, true),
              unbindReason: normalizeOptionalString(accountRecord.unbindReason ?? accountRecord.unbind_reason),
              stats: normalizeValidContactAccountStats(accountRecord.stats),
              dailyStats: Array.isArray(dailyValue)
                ? dailyValue.map((dailyItem) => {
                    const dailyRecord = dailyItem && typeof dailyItem === 'object' ? (dailyItem as Record<string, unknown>) : {};
                    return {
                      date: normalizeString(dailyRecord.date),
                      stats: normalizeValidContactAccountStats(dailyRecord.stats)
                    };
                  })
                : []
            };
          })
        : [],
      updatedAt: normalizeOptionalString(ticketRecord.updatedAt ?? ticketRecord.updated_at)
    },
    fromDate: normalizeOptionalString(record.fromDate ?? record.from_date),
    toDate: normalizeOptionalString(record.toDate ?? record.to_date),
    timeZone: normalizeString(record.timeZone ?? record.time_zone ?? 'Asia/Shanghai')
  };
}

function normalizeValidContactAddedContact(value: unknown): DesktopValidContactAddedContactV1 {
  const record = value && typeof value === 'object' ? (value as Record<string, unknown>) : {};
  return {
    id: normalizeString(record.id),
    ticketId: normalizeString(record.ticketId ?? record.ticket_id),
    bindingId: normalizeOptionalString(record.bindingId ?? record.binding_id),
    platform: normalizeValidContactPlatform(record.platform),
    platformAccountId: normalizeOptionalString(record.platformAccountId ?? record.platform_account_id),
    platformAccountDisplayName: normalizeOptionalString(record.platformAccountDisplayName ?? record.platform_account_display_name),
    platformAccountUsername: normalizeOptionalString(record.platformAccountUsername ?? record.platform_account_username),
    publicHandle: normalizeOptionalString(record.publicHandle ?? record.public_handle),
    publicHandleType: normalizeOptionalString(record.publicHandleType ?? record.public_handle_type) as DesktopValidContactAddedContactV1['publicHandleType'],
    employeeId: normalizeOptionalString(record.employeeId ?? record.employee_id),
    employeeName: normalizeOptionalString(record.employeeName ?? record.employee_name),
    teamId: normalizeOptionalString(record.teamId ?? record.team_id),
    teamName: normalizeOptionalString(record.teamName ?? record.team_name),
    contactId: normalizeOptionalString(record.contactId ?? record.contact_id),
    contactUid: normalizeString(record.contactUid ?? record.contact_uid),
    contactAccount: normalizeOptionalString(record.contactAccount ?? record.contact_account),
    contactUsername: normalizeOptionalString(record.contactUsername ?? record.contact_username),
    phoneE164: normalizeOptionalString(record.phoneE164 ?? record.phone_e164),
    displayName: normalizeOptionalString(record.displayName ?? record.display_name),
    avatarUrl: normalizeOptionalString(record.avatarUrl ?? record.avatar_url),
    status: normalizeString(record.status) as DesktopValidContactAddedContactV1['status'],
    valid: normalizeOptionalBoolean(record.valid, false),
    invalidReason: normalizeOptionalString(record.invalidReason ?? record.invalid_reason),
    timeSource: normalizeOptionalString(record.timeSource ?? record.time_source),
    firstSeenAt: normalizeOptionalString(record.firstSeenAt ?? record.first_seen_at),
    occurredAt: normalizeOptionalString(record.occurredAt ?? record.occurred_at),
    validCountedUntil: normalizeOptionalString(record.validCountedUntil ?? record.valid_counted_until),
    checkedAt: normalizeOptionalString(record.checkedAt ?? record.checked_at),
    createdAt: normalizeOptionalString(record.createdAt ?? record.created_at),
    updatedAt: normalizeOptionalString(record.updatedAt ?? record.updated_at)
  };
}

function normalizeValidContactAddedContactList(value: unknown): DesktopValidContactAddedContactListResponseV1 {
  const record = value && typeof value === 'object' ? (value as Record<string, unknown>) : {};
  const itemsValue = record.items;
  return {
    items: Array.isArray(itemsValue) ? itemsValue.map(normalizeValidContactAddedContact) : [],
    page: Number(record.page ?? 1),
    pageSize: Number(record.pageSize ?? record.page_size ?? 20),
    total: Number(record.total ?? 0),
    date: normalizeOptionalString(record.date),
    timeZone: normalizeString(record.timeZone ?? record.time_zone ?? 'Asia/Shanghai')
  };
}

function normalizeValidContactPlatformAccountCandidate(value: unknown): DesktopValidContactPlatformAccountCandidateV1 {
  const record = value && typeof value === 'object' ? (value as Record<string, unknown>) : {};
  return {
    platformAccountId: normalizeString(record.platformAccountId ?? record.platform_account_id),
    platform: normalizeValidContactPlatform(record.platform),
    platformAccountUid: normalizeOptionalString(record.platformAccountUid ?? record.platform_account_uid),
    displayName: normalizeString(record.displayName ?? record.display_name),
    avatarUrl: normalizeOptionalString(record.avatarUrl ?? record.avatar_url ?? record.avatarUrlSnapshot ?? record.avatar_url_snapshot),
    publicHandle: normalizeOptionalString(record.publicHandle ?? record.public_handle),
    publicHandleType: normalizeOptionalString(record.publicHandleType ?? record.public_handle_type) as DesktopValidContactPlatformAccountCandidateV1['publicHandleType'],
    addUrl: normalizeOptionalString(record.addUrl ?? record.add_url),
    addable: Boolean(record.addable),
    bindable: record.bindable === undefined ? Boolean(record.addable) : Boolean(record.bindable),
    unavailableReason: normalizeOptionalString(record.unavailableReason ?? record.unavailable_reason),
    existingBindingId: normalizeOptionalString(record.existingBindingId ?? record.existing_binding_id),
    conflictTicketId: normalizeOptionalString(record.conflictTicketId ?? record.conflict_ticket_id),
    conflictTicketNo: normalizeOptionalString(record.conflictTicketNo ?? record.conflict_ticket_no),
    conflictTicketName: normalizeOptionalString(record.conflictTicketName ?? record.conflict_ticket_name),
    conflictEmployeeId: normalizeOptionalString(record.conflictEmployeeId ?? record.conflict_employee_id),
    conflictEmployeeName: normalizeOptionalString(record.conflictEmployeeName ?? record.conflict_employee_name),
    onlineStatus: normalizeString(record.onlineStatus ?? record.online_status ?? 'unknown') as DesktopValidContactPlatformAccountCandidateV1['onlineStatus'],
    lastOnlineAt: normalizeOptionalString(record.lastOnlineAt ?? record.last_online_at),
    teamId: normalizeOptionalString(record.teamId ?? record.team_id),
    teamName: normalizeOptionalString(record.teamName ?? record.team_name),
    employeeId: normalizeOptionalString(record.employeeId ?? record.employee_id),
    employeeName: normalizeOptionalString(record.employeeName ?? record.employee_name)
  };
}

function normalizeValidContactPlatformAccountCandidateList(value: unknown): DesktopValidContactPlatformAccountCandidateListResponseV1 {
  const record = value && typeof value === 'object' ? (value as Record<string, unknown>) : {};
  const itemsValue = record.items;
  return {
    items: Array.isArray(itemsValue) ? itemsValue.map(normalizeValidContactPlatformAccountCandidate) : [],
    page: Number(record.page ?? 1),
    pageSize: Number(record.pageSize ?? record.page_size ?? 50),
    total: Number(record.total ?? 0)
  };
}

function normalizeValidContactRuntimeContactSyncEventsResponse(
  value: unknown
): DesktopValidContactRuntimeContactSyncEventsResponseV1 {
  const record = value && typeof value === 'object' ? (value as Record<string, unknown>) : {};
  return {
    processed: record.processed === undefined ? true : Boolean(record.processed),
    eventType: normalizeOptionalString(record.eventType ?? record.event_type) as
      | DesktopValidContactRuntimeContactSyncEventsResponseV1['eventType']
      | undefined
  };
}

function normalizeValidContactAccountBinding(value: unknown): DesktopValidContactAccountBindingV1 {
  const record = value && typeof value === 'object' ? (value as Record<string, unknown>) : {};
  return {
    id: normalizeOptionalString(record.id),
    platform: normalizeValidContactPlatform(record.platform),
    platformAccountId: normalizeString(record.platformAccountId ?? record.platform_account_id),
    displayName: normalizeOptionalString(record.displayName ?? record.display_name),
    username: normalizeOptionalString(record.username),
    publicHandle: normalizeOptionalString(record.publicHandle ?? record.public_handle),
    publicHandleType: normalizeOptionalString(record.publicHandleType ?? record.public_handle_type) as DesktopValidContactAccountBindingV1['publicHandleType'],
    employeeId: normalizeOptionalString(record.employeeId ?? record.employee_id),
    employeeName: normalizeOptionalString(record.employeeName ?? record.employee_name),
    teamId: normalizeOptionalString(record.teamId ?? record.team_id),
    teamName: normalizeOptionalString(record.teamName ?? record.team_name),
    status: normalizeOptionalString(record.status) as 'enabled' | 'disabled' | undefined,
    onlineStatus: normalizeOptionalString(record.onlineStatus ?? record.online_status) as 'online' | 'offline' | 'unknown' | undefined,
    lastOnlineAt: normalizeOptionalString(record.lastOnlineAt ?? record.last_online_at),
    targetCount: Number(record.targetCount ?? record.target_count ?? 0),
    targetProgress: Number(record.targetProgress ?? record.target_progress ?? 0),
    targetReached: Boolean(record.targetReached ?? record.target_reached),
    targetReachedAt: normalizeOptionalString(record.targetReachedAt ?? record.target_reached_at),
    snapshotStatus: normalizeOptionalString(record.snapshotStatus ?? record.snapshot_status) as DesktopValidContactAccountBindingV1['snapshotStatus'],
    snapshotStartedAt: normalizeOptionalString(record.snapshotStartedAt ?? record.snapshot_started_at),
    snapshotReadyAt: normalizeOptionalString(record.snapshotReadyAt ?? record.snapshot_ready_at),
    snapshotFailedAt: normalizeOptionalString(record.snapshotFailedAt ?? record.snapshot_failed_at),
    snapshotError: normalizeOptionalString(record.snapshotError ?? record.snapshot_error),
    countingEnabledAt: normalizeOptionalString(record.countingEnabledAt ?? record.counting_enabled_at),
    canUnbind: normalizeOptionalBoolean(record.canUnbind ?? record.can_unbind, true),
    unbindReason: normalizeOptionalString(record.unbindReason ?? record.unbind_reason),
    stats: normalizeValidContactAccountStats(record.stats)
  };
}

function normalizeValidContactAccountBindingList(value: unknown): DesktopValidContactAccountBindingListResponseV1 {
  const record = value && typeof value === 'object' ? (value as Record<string, unknown>) : {};
  const itemsValue = record.items;
  return {
    items: Array.isArray(itemsValue)
      ? itemsValue.map(normalizeValidContactAccountBinding)
      : []
  };
}

function ensureData<T>(
  response: Kt4ResponseEnvelope<unknown>,
  fallbackMessage: string,
  normalize: (value: unknown) => T
): T {
  if (!response.success || response.data === undefined || response.data === null) {
    const code = response.code ?? fallbackMessage;
    const message = response.error ?? fallbackMessage;
    throw new DuplicateFanClientError(`${code}: ${message}`, {
      code,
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
    },
    async resolveCurrentPlatformAccount(payload, auth, correlationId) {
      const response = await send<
        DesktopValidContactResolveCurrentPlatformAccountRequestV1,
        DesktopValidContactResolveCurrentPlatformAccountResponseV1
      >({
        method: 'POST',
        endpoint: `${VALID_CONTACT_API_PREFIX}/platform-accounts/resolve-current`,
        payload,
        auth,
        correlationId,
        timeoutMs: 10_000
      });
      return ensureData(response, 'valid_contact_resolve_current_account_failed', normalizeValidContactResolvedAccount);
    },
    async upsertCurrentPlatformAccount(payload, auth, correlationId) {
      const response = await send<
        DesktopValidContactRuntimePlatformAccountSnapshotRequestV1,
        DesktopValidContactResolveCurrentPlatformAccountResponseV1
      >({
        method: 'POST',
        endpoint: `${VALID_CONTACT_API_PREFIX}/runtime/platform-accounts/upsert`,
        payload,
        auth,
        correlationId,
        timeoutMs: 10_000
      });
      return ensureData(response, 'valid_contact_runtime_account_upsert_failed', normalizeValidContactResolvedAccount);
    },
    async syncValidContactRuntimeContactEvents(payload, auth, correlationId) {
      const response = await send<
        DesktopValidContactRuntimeContactSyncEventsRequestV1,
        DesktopValidContactRuntimeContactSyncEventsResponseV1
      >({
        method: 'POST',
        endpoint: VALID_CONTACT_API_PREFIX + '/runtime/contact-sync-events',
        payload,
        auth,
        correlationId,
        timeoutMs: 15_000
      });
      return ensureData(
        response,
        'valid_contact_runtime_contact_sync_failed',
        normalizeValidContactRuntimeContactSyncEventsResponse
      );
    },
    async listBindableValidContactTickets(payload, auth, correlationId) {
      const platformAccountId = normalizeOptionalString(payload.platformAccountId);
      const response = await send<undefined, DesktopValidContactBindableTicketListResponseV1>({
        method: 'GET',
        endpoint: `${VALID_CONTACT_API_PREFIX}/tickets`,
        query: {
          scope: platformAccountId ? 'bindable-by-current-team' : 'bindable-by-current-user',
          platform: payload.platform,
          platformAccountId,
          lifecycle: payload.lifecycle ?? 'realtime',
          page: payload.page ?? 1,
          pageSize: payload.pageSize ?? 20
        },
        auth,
        correlationId,
        timeoutMs: 12_000
      });
      return ensureData(response, 'valid_contact_bindable_tickets_failed', normalizeValidContactBindableTicketList);
    },
    async getValidContactTicketStatsTree(ticketId, auth, correlationId) {
      const response = await send<undefined, DesktopValidContactTicketStatsTreeResponseV1>({
        method: 'GET',
        endpoint: `${VALID_CONTACT_API_PREFIX}/tickets/${encodeURIComponent(ticketId)}/stats-tree`,
        query: { scope: 'current-user' },
        auth,
        correlationId,
        timeoutMs: 12_000
      });
      return ensureData(response, 'valid_contact_ticket_stats_tree_failed', normalizeValidContactTicketStatsTree);
    },
    async listValidContactAddedContacts(payload, auth, correlationId) {
      const response = await send<undefined, DesktopValidContactAddedContactListResponseV1>({
        method: 'GET',
        endpoint: `${VALID_CONTACT_API_PREFIX}/tickets/${encodeURIComponent(payload.ticketId)}/added-contacts`,
        query: {
          scope: 'current-user',
          bindingId: payload.bindingId,
          platformAccountId: payload.platformAccountId,
          date: payload.date,
          page: payload.page ?? 1,
          pageSize: payload.pageSize ?? 20
        },
        auth,
        correlationId,
        timeoutMs: 12_000
      });
      return ensureData(response, 'valid_contact_added_contacts_failed', normalizeValidContactAddedContactList);
    },
    async listValidContactPlatformAccountCandidates(payload, auth, correlationId) {
      const candidateEndpoint = payload.ticketId
        ? `${VALID_CONTACT_API_PREFIX}/tickets/${encodeURIComponent(payload.ticketId)}/platform-account-candidates`
        : `${VALID_CONTACT_API_PREFIX}/platform-accounts/candidates`;
      const response = await send<undefined, DesktopValidContactPlatformAccountCandidateListResponseV1>({
        method: 'GET',
        endpoint: candidateEndpoint,
        query: {
          platform: payload.platform,
          keyword: payload.keyword,
          onlineOnly: payload.onlineOnly ?? true,
          addableOnly: payload.addableOnly ?? false,
          currentUserOnly: payload.currentUserOnly ?? false,
          page: payload.page ?? 1,
          pageSize: payload.pageSize ?? 50
        },
        auth,
        correlationId,
        timeoutMs: 12_000
      });
      return ensureData(response, 'valid_contact_account_candidates_failed', normalizeValidContactPlatformAccountCandidateList);
    },
    async bindSelectedPlatformAccountToTicket(payload, auth, correlationId) {
      const response = await send<
        { items: Array<{ platform: DesktopValidContactPlatformV1; platformAccountId: string }> },
        DesktopValidContactAccountBindingListResponseV1
      >({
        method: 'POST',
        endpoint: `${VALID_CONTACT_API_PREFIX}/tickets/${encodeURIComponent(payload.ticketId)}/accounts`,
        payload: {
          items: [
            {
              platform: payload.platform,
              platformAccountId: payload.platformAccountId
            }
          ]
        },
        auth,
        correlationId,
        timeoutMs: 12_000
      });
      return ensureData(response, 'valid_contact_bind_ticket_account_failed', normalizeValidContactAccountBindingList);
    },
    async patchTicketAccountBinding(payload, auth, correlationId) {
      const response = await send<
        { status?: DesktopValidContactPatchAccountBindingRequestV1['status']; targetCount?: number },
        DesktopValidContactAccountBindingV1
      >({
        method: 'PATCH',
        endpoint: `${VALID_CONTACT_API_PREFIX}/tickets/${encodeURIComponent(payload.ticketId)}/accounts/${encodeURIComponent(payload.bindingId)}`,
        payload: {
          status: payload.status,
          targetCount: payload.targetCount
        },
        auth,
        correlationId,
        timeoutMs: 12_000
      });
      return ensureData(response, 'valid_contact_patch_ticket_account_failed', normalizeValidContactAccountBinding);
    },
    async patchTicketAccountBindingSnapshot(payload, auth, correlationId) {
      const response = await send<
        { status: DesktopValidContactPatchAccountBindingSnapshotRequestV1['status']; errorMessage?: string },
        DesktopValidContactAccountBindingV1
      >({
        method: 'POST',
        endpoint: `${VALID_CONTACT_API_PREFIX}/tickets/${encodeURIComponent(payload.ticketId)}/accounts/${encodeURIComponent(payload.bindingId)}/snapshot`,
        payload: {
          status: payload.status,
          errorMessage: payload.errorMessage
        },
        auth,
        correlationId,
        timeoutMs: 20_000
      });
      return ensureData(response, 'valid_contact_patch_ticket_account_snapshot_failed', normalizeValidContactAccountBinding);
    },
    async deleteTicketAccountBinding(payload, auth, correlationId) {
      const response = await send<undefined, DesktopValidContactDeleteAccountBindingResponseV1>({
        method: 'DELETE',
        endpoint: `${VALID_CONTACT_API_PREFIX}/tickets/${encodeURIComponent(payload.ticketId)}/accounts/${encodeURIComponent(payload.bindingId)}`,
        auth,
        correlationId,
        timeoutMs: 12_000
      });
      return ensureData(response, 'valid_contact_delete_ticket_account_failed', (value) => {
        const record = value && typeof value === 'object' ? (value as Record<string, unknown>) : {};
        return { deleted: normalizeOptionalBoolean(record.deleted, true) };
      });
    }
  };
}
