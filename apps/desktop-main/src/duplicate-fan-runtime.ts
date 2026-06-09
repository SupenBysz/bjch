import type {
  DesktopDuplicateFanApplyDecisionRequestV1,
  DesktopDuplicateFanApplyDecisionResponseV1,
  DesktopDuplicateFanBatchCheckRequestV1,
  DesktopDuplicateFanBatchCheckResponseV1,
  DesktopDuplicateFanBatchInputItemV1,
  DesktopDuplicateFanCheckRequestV1,
  DesktopDuplicateFanCheckResponseV1,
  DesktopDuplicateFanDetectionModeV1,
  DesktopDuplicateFanInputKindV1,
  DesktopDuplicateFanPlatformV1,
  DesktopDuplicateFanScopeTypeV1,
  DesktopDuplicateFanSourceModeV1,
  DesktopDuplicateFanTargetRefV1,
  DesktopValidContactAccountBindingListResponseV1,
  DesktopValidContactAccountBindingV1,
  DesktopValidContactAddedContactListRequestV1,
  DesktopValidContactAddedContactListResponseV1,
  DesktopValidContactBindableTicketListRequestV1,
  DesktopValidContactBindableTicketListResponseV1,
  DesktopValidContactPlatformAccountCandidateListRequestV1,
  DesktopValidContactPlatformAccountCandidateListResponseV1,
  DesktopValidContactBindSelectedPlatformAccountRequestV1,
  DesktopValidContactDeleteAccountBindingRequestV1,
  DesktopValidContactDeleteAccountBindingResponseV1,
  DesktopValidContactPatchAccountBindingRequestV1,
  DesktopValidContactPatchAccountBindingSnapshotRequestV1,
  DesktopValidContactResolveCurrentPlatformAccountResponseV1,
  DesktopValidContactRuntimeContactEventTypeV1,
  DesktopValidContactRuntimeContactSyncEventsRequestV1,
  DesktopValidContactRuntimeContactSyncEventsResponseV1,
  DesktopValidContactRuntimePlatformAccountSnapshotRequestV1,
  DesktopValidContactTicketStatsTreeResponseV1
} from '@kt4/contracts';
import type { DuplicateFanAuthContext, DuplicateFanClient } from '@kt4/communication';
import type { AuthRuntime } from './auth-runtime';

export interface DuplicateFanRuntime {
  check(input: DesktopDuplicateFanCheckRequestV1): Promise<DesktopDuplicateFanCheckResponseV1>;
  checkBatch(input: DesktopDuplicateFanBatchCheckRequestV1): Promise<DesktopDuplicateFanBatchCheckResponseV1>;
  applyDecision(input: DesktopDuplicateFanApplyDecisionRequestV1): Promise<DesktopDuplicateFanApplyDecisionResponseV1>;
  listBindableValidContactTickets(input: DesktopValidContactBindableTicketListRequestV1): Promise<DesktopValidContactBindableTicketListResponseV1>;
  getValidContactTicketStatsTree(input: { ticketId: string }): Promise<DesktopValidContactTicketStatsTreeResponseV1>;
  listValidContactAddedContacts(input: DesktopValidContactAddedContactListRequestV1): Promise<DesktopValidContactAddedContactListResponseV1>;
  listValidContactPlatformAccountCandidates(input: DesktopValidContactPlatformAccountCandidateListRequestV1): Promise<DesktopValidContactPlatformAccountCandidateListResponseV1>;
  bindSelectedPlatformAccountToTicket(input: DesktopValidContactBindSelectedPlatformAccountRequestV1): Promise<DesktopValidContactAccountBindingListResponseV1>;
  patchTicketAccountBinding(input: DesktopValidContactPatchAccountBindingRequestV1): Promise<DesktopValidContactAccountBindingV1>;
  patchTicketAccountBindingSnapshot(input: DesktopValidContactPatchAccountBindingSnapshotRequestV1): Promise<DesktopValidContactAccountBindingV1>;
  deleteTicketAccountBinding(input: DesktopValidContactDeleteAccountBindingRequestV1): Promise<DesktopValidContactDeleteAccountBindingResponseV1>;
  upsertCurrentPlatformAccount(input: DesktopValidContactRuntimePlatformAccountSnapshotRequestV1): Promise<DesktopValidContactResolveCurrentPlatformAccountResponseV1>;
  syncValidContactRuntimeContactEvents(input: DesktopValidContactRuntimeContactSyncEventsRequestV1): Promise<DesktopValidContactRuntimeContactSyncEventsResponseV1>;
}

interface DuplicateFanRuntimeOptions {
  client: DuplicateFanClient;
  authRuntime: AuthRuntime;
  serviceConfigured: boolean;
  correlationIdFactory: (prefix: string) => string;
}

function trimString(value: unknown) {
  return typeof value === 'string' ? value.trim() : '';
}

function normalizePlatform(value: unknown): DesktopDuplicateFanPlatformV1 {
  return value === 'telegram' ? 'telegram' : 'whatsapp';
}

function normalizeValidContactRuntimePlatform(value: unknown): DesktopDuplicateFanPlatformV1 {
  return normalizeValidContactPlatform(value);
}

function normalizeValidContactPlatform(value: unknown): DesktopDuplicateFanPlatformV1 {
  if (value === 'telegram' || value === 'whatsapp') {
    return value;
  }
  throw new Error('valid_contact_platform_invalid');
}

function normalizeSourceMode(value: unknown): DesktopDuplicateFanSourceModeV1 {
  return value === 'manual' ? 'manual' : 'current_conversation';
}

function normalizeDetectionMode(value: unknown): DesktopDuplicateFanDetectionModeV1 {
  if (value === 'external_uid' || value === 'username') {
    return value;
  }
  return 'contact';
}

function normalizeInputKind(value: unknown): DesktopDuplicateFanInputKindV1 {
  if (value === 'email' || value === 'external_uid' || value === 'username') {
    return value;
  }
  return 'phone';
}

function normalizeScopeType(value: unknown): DesktopDuplicateFanScopeTypeV1 | undefined {
  if (value === 'team' || value === 'org' || value === 'platform') {
    return value;
  }
  return undefined;
}

function normalizeTargetRef(input: DesktopDuplicateFanTargetRefV1 | undefined): DesktopDuplicateFanTargetRefV1 | undefined {
  if (!input) {
    return undefined;
  }
  return {
    platform: normalizePlatform(input.platform),
    accountId: trimString(input.accountId) || undefined,
    instanceId: trimString(input.instanceId) || undefined,
    conversationId: trimString(input.conversationId) || undefined,
    contactId: trimString(input.contactId) || undefined,
    externalUid: trimString(input.externalUid) || undefined,
    username: trimString(input.username) || undefined,
    phone: trimString(input.phone) || undefined,
    email: trimString(input.email) || undefined,
    displayName: trimString(input.displayName) || undefined
  };
}

function resolveDefaultScopeType(options: DuplicateFanRuntimeOptions): DesktopDuplicateFanScopeTypeV1 {
  const runtime = options.authRuntime.snapshot().privateRuntime;
  if (trimString(runtime?.customerId)) {
    return 'team';
  }
  if (trimString(runtime?.tenantId)) {
    return 'org';
  }
  return 'platform';
}

function buildAuthContext(options: DuplicateFanRuntimeOptions): DuplicateFanAuthContext {
  if (!options.serviceConfigured) {
    throw new Error('duplicate_fan_service_unavailable');
  }
  const snapshot = options.authRuntime.snapshot();
  const accessToken = options.authRuntime.getAccessToken();
  if (!accessToken || !snapshot.userId) {
    throw new Error('duplicate_fan_auth_required');
  }
  return {
    accessToken,
    deviceId: snapshot.deviceId,
    userId: snapshot.userId,
    username: snapshot.username,
    institutionId: trimString(snapshot.privateRuntime?.tenantId) || undefined,
    teamId: trimString(snapshot.privateRuntime?.customerId) || undefined,
    scopeType: snapshot.privateRuntime?.enabled ? 'private_institution' : 'platform'
  };
}

function normalizeCheckInput(
  options: DuplicateFanRuntimeOptions,
  input: DesktopDuplicateFanCheckRequestV1
): DesktopDuplicateFanCheckRequestV1 {
  const defaultScopeType = resolveDefaultScopeType(options);
  const requestedScopeType = normalizeScopeType(input.scopeType);
  const sourceIdentity = {
    externalUid: trimString(input.sourceIdentity?.externalUid) || undefined,
    username: trimString(input.sourceIdentity?.username) || undefined,
    phone: trimString(input.sourceIdentity?.phone) || undefined,
    email: trimString(input.sourceIdentity?.email) || undefined,
    displayName: trimString(input.sourceIdentity?.displayName) || undefined,
    noteName: trimString(input.sourceIdentity?.noteName) || undefined,
    conversationTitle: trimString(input.sourceIdentity?.conversationTitle) || undefined,
    country: trimString(input.sourceIdentity?.country) || undefined,
    language: trimString(input.sourceIdentity?.language) || undefined
  };
  if (!sourceIdentity.externalUid && !sourceIdentity.username && !sourceIdentity.phone && !sourceIdentity.email) {
    throw new Error('duplicate_fan_check_input_required');
  }
  return {
    platform: normalizePlatform(input.platform),
    scopeType: requestedScopeType ?? defaultScopeType,
    scopeRefId: trimString(input.scopeRefId) || undefined,
    sourceMode: normalizeSourceMode(input.sourceMode),
    validityWindowDays: Number.isFinite(input.validityWindowDays) ? Number(input.validityWindowDays) : undefined,
    currentAccountId: trimString(input.currentAccountId) || undefined,
    currentInstanceId: trimString(input.currentInstanceId) || undefined,
    currentConversationId: trimString(input.currentConversationId) || undefined,
    sourceIdentity
  };
}

function normalizeBatchItem(input: DesktopDuplicateFanBatchInputItemV1): DesktopDuplicateFanBatchInputItemV1 {
  const sourceIndex = Number(input.sourceIndex);
  const rawInput = trimString(input.rawInput);
  const normalizedValue = trimString(input.normalizedValue);
  const inputKind = normalizeInputKind(input.inputKind);
  const platform = input.platform ? normalizePlatform(input.platform) : undefined;
  if (!input.inputItemId || !Number.isInteger(sourceIndex) || sourceIndex < 0 || !rawInput || !normalizedValue) {
    throw new Error('duplicate_fan_batch_item_invalid');
  }
  if ((inputKind === 'external_uid' || inputKind === 'username') && !platform) {
    throw new Error('duplicate_fan_batch_platform_required');
  }
  return {
    inputItemId: trimString(input.inputItemId),
    sourceIndex,
    rawInput,
    inputKind,
    platform,
    normalizedValue
  };
}

function normalizeBatchInput(
  options: DuplicateFanRuntimeOptions,
  input: DesktopDuplicateFanBatchCheckRequestV1
): DesktopDuplicateFanBatchCheckRequestV1 {
  const detectionMode = normalizeDetectionMode(input.detectionMode);
  const defaultScopeType = resolveDefaultScopeType(options);
  const requestedScopeType = normalizeScopeType(input.scopeType);
  const items = Array.isArray(input.items) ? input.items.map(normalizeBatchItem) : [];
  if (!items.length) {
    throw new Error('duplicate_fan_batch_items_required');
  }
  if (items.length > 100) {
    throw new Error('duplicate_fan_batch_items_limit_exceeded');
  }
  const platform = input.platform ? normalizePlatform(input.platform) : undefined;
  if ((detectionMode === 'external_uid' || detectionMode === 'username') && !platform) {
    throw new Error('duplicate_fan_batch_platform_required');
  }
  return {
    batchId: trimString(input.batchId) || `duplicate-fan-batch-${Date.now()}`,
    detectionMode,
    platform,
    scopeType: requestedScopeType ?? defaultScopeType,
    scopeRefId: trimString(input.scopeRefId) || undefined,
    sourceMode: normalizeSourceMode(input.sourceMode),
    currentAccountId: trimString(input.currentAccountId) || undefined,
    currentInstanceId: trimString(input.currentInstanceId) || undefined,
    currentConversationId: trimString(input.currentConversationId) || undefined,
    items
  };
}

function normalizeDecisionInput(input: DesktopDuplicateFanApplyDecisionRequestV1): DesktopDuplicateFanApplyDecisionRequestV1 {
  const action = trimString(input.action) as DesktopDuplicateFanApplyDecisionRequestV1['action'];
  if (action !== 'mark_processed' && action !== 'ignore' && action !== 'add_note' && action !== 'confirm_duplicate') {
    throw new Error('duplicate_fan_action_required');
  }
  const note = trimString(input.note) || undefined;
  if (action === 'add_note' && !note) {
    throw new Error('duplicate_fan_note_required');
  }
  const batchId = trimString(input.batchId) || undefined;
  const inputItemId = trimString(input.inputItemId) || undefined;
  const matchId = trimString(input.matchId) || undefined;
  const sourceIndex = Number(input.sourceIndex);
  const sourceTarget = normalizeTargetRef(input.sourceTarget);
  const candidateTarget = normalizeTargetRef(input.candidateTarget);
  if (batchId || inputItemId || matchId) {
    if (!batchId || !inputItemId || !matchId || !Number.isInteger(sourceIndex) || sourceIndex < 0) {
      throw new Error('duplicate_fan_batch_decision_target_required');
    }
    return {
      batchId,
      sourceIndex,
      inputItemId,
      matchId,
      sourceTarget,
      candidateTarget,
      action,
      note
    };
  }
  if (!sourceTarget || !candidateTarget) {
    throw new Error('duplicate_fan_decision_target_required');
  }
  return {
    sourceTarget,
    candidateTarget,
    action,
    note
  };
}


function normalizeBindableTicketListInput(
  input: DesktopValidContactBindableTicketListRequestV1
): DesktopValidContactBindableTicketListRequestV1 {
  const platform = normalizeValidContactPlatform(input.platform);
  return {
    platform,
    platformAccountId: trimString(input.platformAccountId) || undefined,
    lifecycle: input.lifecycle === 'history' ? 'history' : 'realtime',
    page: Number.isFinite(input.page) ? Number(input.page) : 1,
    pageSize: Number.isFinite(input.pageSize) ? Number(input.pageSize) : 20
  };
}

function normalizeTicketStatsTreeInput(input: { ticketId: string }): { ticketId: string } {
  const ticketId = trimString(input.ticketId);
  if (!ticketId) {
    throw new Error('valid_contact_ticket_required');
  }
  return { ticketId };
}

function normalizeAddedContactListInput(
  input: DesktopValidContactAddedContactListRequestV1
): DesktopValidContactAddedContactListRequestV1 {
  const ticketId = trimString(input.ticketId);
  if (!ticketId) {
    throw new Error('valid_contact_ticket_required');
  }
  return {
    ticketId,
    bindingId: trimString(input.bindingId) || undefined,
    platformAccountId: trimString(input.platformAccountId) || undefined,
    date: trimString(input.date) || undefined,
    page: Number.isFinite(input.page) ? Number(input.page) : 1,
    pageSize: Number.isFinite(input.pageSize) ? Number(input.pageSize) : 20
  };
}

function normalizePlatformAccountCandidateListInput(
  input: DesktopValidContactPlatformAccountCandidateListRequestV1
): DesktopValidContactPlatformAccountCandidateListRequestV1 {
  const platform = normalizeValidContactPlatform(input.platform);
  return {
    platform,
    ticketId: trimString(input.ticketId) || undefined,
    keyword: trimString(input.keyword) || undefined,
    onlineOnly: input.onlineOnly ?? true,
    addableOnly: input.addableOnly ?? false,
    currentUserOnly: input.currentUserOnly ?? false,
    page: Number.isFinite(input.page) ? Number(input.page) : 1,
    pageSize: Number.isFinite(input.pageSize) ? Number(input.pageSize) : 50
  };
}

function normalizeTicketBindingInput(
  input: DesktopValidContactBindSelectedPlatformAccountRequestV1
): DesktopValidContactBindSelectedPlatformAccountRequestV1 {
  const ticketId = trimString(input.ticketId);
  const platform = normalizeValidContactPlatform(input.platform);
  const platformAccountId = trimString(input.platformAccountId);
  if (!ticketId || !platformAccountId) {
    throw new Error('valid_contact_bind_target_required');
  }
  return {
    ticketId,
    platform,
    platformAccountId
  };
}

function normalizeTicketBindingPatchInput(
  input: DesktopValidContactPatchAccountBindingRequestV1
): DesktopValidContactPatchAccountBindingRequestV1 {
  const ticketId = trimString(input.ticketId);
  const bindingId = trimString(input.bindingId);
  const status = input.status === 'enabled' || input.status === 'disabled' ? input.status : '';
  const hasTargetCount = typeof input.targetCount === 'number' && Number.isFinite(input.targetCount);
  if (!ticketId || !bindingId || (!status && !hasTargetCount)) {
    throw new Error('valid_contact_binding_patch_required');
  }
  const targetCount = hasTargetCount
    ? Math.max(0, Math.min(1_000_000_000, Math.trunc(Number(input.targetCount))))
    : undefined;
  return {
    ticketId,
    bindingId,
    status: status || undefined,
    targetCount
  };
}

function normalizeTicketBindingSnapshotPatchInput(
  input: DesktopValidContactPatchAccountBindingSnapshotRequestV1
): DesktopValidContactPatchAccountBindingSnapshotRequestV1 {
  const ticketId = trimString(input.ticketId);
  const bindingId = trimString(input.bindingId);
  const status = input.status === 'ready' || input.status === 'failed' ? input.status : '';
  if (!ticketId || !bindingId || !status) {
    throw new Error('valid_contact_binding_snapshot_patch_required');
  }
  return {
    ticketId,
    bindingId,
    status,
    errorMessage: trimString(input.errorMessage) || undefined
  };
}

function normalizeTicketBindingDeleteInput(
  input: DesktopValidContactDeleteAccountBindingRequestV1
): DesktopValidContactDeleteAccountBindingRequestV1 {
  const ticketId = trimString(input.ticketId);
  const bindingId = trimString(input.bindingId);
  if (!ticketId || !bindingId) {
    throw new Error('valid_contact_binding_delete_required');
  }
  return {
    ticketId,
    bindingId
  };
}

function normalizeRuntimeContactEventType(value: unknown): DesktopValidContactRuntimeContactEventTypeV1 {
  return value === 'new_contact_observed' ? 'new_contact_observed' : 'snapshot_contact_seen';
}

function normalizePlatformAccountSnapshotInput(
  input: DesktopValidContactRuntimePlatformAccountSnapshotRequestV1
): DesktopValidContactRuntimePlatformAccountSnapshotRequestV1 {
  const platform = normalizeValidContactRuntimePlatform(input.platform);
  const accountUid = trimString(input.accountUid);
  const username = trimString(input.username);
  const phone = trimString(input.phone);
  if (!accountUid && !username && !phone) {
    throw new Error('valid_contact_runtime_account_identity_required');
  }
  return {
    eventId: trimString(input.eventId) || undefined,
    platform,
    instanceId: trimString(input.instanceId) || undefined,
    accountUid: accountUid || undefined,
    phone: phone || undefined,
    displayName: trimString(input.displayName) || undefined,
    username: username || undefined,
    avatarUrl: trimString(input.avatarUrl) || undefined,
    onlineStatus: input.onlineStatus === 'offline' || input.onlineStatus === 'unknown' ? input.onlineStatus : 'online',
    capturedAt: trimString(input.capturedAt) || new Date().toISOString()
  };
}

function normalizeRuntimeContactSyncEventsInput(
  input: DesktopValidContactRuntimeContactSyncEventsRequestV1
): DesktopValidContactRuntimeContactSyncEventsRequestV1 {
  const platform = normalizeValidContactRuntimePlatform(input.platform);
  const eventId = trimString(input.eventId);
  const platformAccountId = trimString(input.platformAccountId);
  const eventType = normalizeRuntimeContactEventType(input.eventType);
  if (!eventId || !platformAccountId) {
    throw new Error('valid_contact_runtime_contact_sync_target_required');
  }
  const contacts = (Array.isArray(input.contacts) ? input.contacts : [])
    .map((contact) => ({
      eventType: normalizeRuntimeContactEventType(contact.eventType ?? eventType),
      contactUid: trimString(contact.contactUid),
      contactId: trimString(contact.contactId) || undefined,
      phone: trimString(contact.phone) || undefined,
      displayName: trimString(contact.displayName) || undefined,
      remarkName: trimString(contact.remarkName) || undefined,
      avatarUrl: trimString(contact.avatarUrl) || undefined,
      isDeleted: contact.isDeleted === true,
      payloadHash: trimString(contact.payloadHash) || undefined,
      institutionId: trimString(contact.institutionId) || undefined,
      teamId: trimString(contact.teamId) || undefined,
      memberId: trimString(contact.memberId) || undefined,
      firstSeenAt: trimString(contact.firstSeenAt) || undefined,
      occurredAt: trimString(contact.occurredAt) || undefined,
      lastSeenAt: trimString(contact.lastSeenAt) || new Date().toISOString(),
      timeSource: (contact.timeSource === 'client_first_seen' || contact.timeSource === 'server_received_fallback'
        ? contact.timeSource
        : 'client_observed') as DesktopValidContactRuntimeContactSyncEventsRequestV1['contacts'][number]['timeSource']
    }))
    .filter((contact) => Boolean(contact.contactUid))
    .slice(0, 100);
  if (!contacts.length) {
    throw new Error('valid_contact_runtime_contact_sync_contacts_required');
  }
  return {
    eventId,
    eventType,
    platform,
    platformAccountId,
    contacts
  };
}

export function createDuplicateFanRuntime(options: DuplicateFanRuntimeOptions): DuplicateFanRuntime {
  return {
    async check(input) {
      const auth = buildAuthContext(options);
      const normalized = normalizeCheckInput(options, input);
      return options.client.check(
        normalized,
        auth,
        options.correlationIdFactory('duplicate-fan-check')
      );
    },
    async checkBatch(input) {
      const auth = buildAuthContext(options);
      const normalized = normalizeBatchInput(options, input);
      return options.client.checkBatch(
        normalized,
        auth,
        options.correlationIdFactory('duplicate-fan-batch-check')
      );
    },
    async applyDecision(input) {
      const auth = buildAuthContext(options);
      const normalized = normalizeDecisionInput(input);
      return options.client.applyDecision(
        normalized,
        auth,
        options.correlationIdFactory('duplicate-fan-decision')
      );
    },
    async listBindableValidContactTickets(input) {
      const auth = buildAuthContext(options);
      const normalized = normalizeBindableTicketListInput(input);
      return options.client.listBindableValidContactTickets(
        normalized,
        auth,
        options.correlationIdFactory('valid-contact-bindable-tickets')
      );
    },
    async getValidContactTicketStatsTree(input) {
      const auth = buildAuthContext(options);
      const normalized = normalizeTicketStatsTreeInput(input);
      return options.client.getValidContactTicketStatsTree(
        normalized.ticketId,
        auth,
        options.correlationIdFactory('valid-contact-ticket-stats-tree')
      );
    },
    async listValidContactAddedContacts(input) {
      const auth = buildAuthContext(options);
      const normalized = normalizeAddedContactListInput(input);
      return options.client.listValidContactAddedContacts(
        normalized,
        auth,
        options.correlationIdFactory('valid-contact-added-contacts')
      );
    },
    async listValidContactPlatformAccountCandidates(input) {
      const auth = buildAuthContext(options);
      const normalized = normalizePlatformAccountCandidateListInput(input);
      return options.client.listValidContactPlatformAccountCandidates(
        normalized,
        auth,
        options.correlationIdFactory('valid-contact-account-candidates')
      );
    },
    async bindSelectedPlatformAccountToTicket(input) {
      const auth = buildAuthContext(options);
      const normalized = normalizeTicketBindingInput(input);
      return options.client.bindSelectedPlatformAccountToTicket(
        normalized,
        auth,
        options.correlationIdFactory('valid-contact-bind-ticket-account')
      );
    },
    async patchTicketAccountBinding(input) {
      const auth = buildAuthContext(options);
      const normalized = normalizeTicketBindingPatchInput(input);
      return options.client.patchTicketAccountBinding(
        normalized,
        auth,
        options.correlationIdFactory('valid-contact-patch-ticket-account')
      );
    },
    async patchTicketAccountBindingSnapshot(input) {
      const auth = buildAuthContext(options);
      const normalized = normalizeTicketBindingSnapshotPatchInput(input);
      return options.client.patchTicketAccountBindingSnapshot(
        normalized,
        auth,
        options.correlationIdFactory('valid-contact-patch-ticket-account-snapshot')
      );
    },
    async deleteTicketAccountBinding(input) {
      const auth = buildAuthContext(options);
      const normalized = normalizeTicketBindingDeleteInput(input);
      return options.client.deleteTicketAccountBinding(
        normalized,
        auth,
        options.correlationIdFactory('valid-contact-delete-ticket-account')
      );
    },
    async upsertCurrentPlatformAccount(input) {
      const auth = buildAuthContext(options);
      const normalized = normalizePlatformAccountSnapshotInput(input);
      return options.client.upsertCurrentPlatformAccount(
        normalized,
        auth,
        options.correlationIdFactory('valid-contact-runtime-account-upsert')
      );
    },
    async syncValidContactRuntimeContactEvents(input) {
      const auth = buildAuthContext(options);
      const normalized = normalizeRuntimeContactSyncEventsInput(input);
      return options.client.syncValidContactRuntimeContactEvents(
        normalized,
        auth,
        options.correlationIdFactory('valid-contact-runtime-contact-sync')
      );
    }
  };
}
