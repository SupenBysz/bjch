import type {
  DesktopDuplicateFanApplyDecisionRequestV1,
  DesktopDuplicateFanApplyDecisionResponseV1,
  DesktopDuplicateFanCheckRequestV1,
  DesktopDuplicateFanCheckResponseV1,
  DesktopDuplicateFanPlatformV1,
  DesktopDuplicateFanScopeTypeV1,
  DesktopDuplicateFanSourceModeV1,
  DesktopDuplicateFanTargetRefV1
} from '@kt4/contracts';
import type { DuplicateFanAuthContext, DuplicateFanClient } from '@kt4/communication';
import type { AuthRuntime } from './auth-runtime';

export interface DuplicateFanRuntime {
  check(input: DesktopDuplicateFanCheckRequestV1): Promise<DesktopDuplicateFanCheckResponseV1>;
  applyDecision(input: DesktopDuplicateFanApplyDecisionRequestV1): Promise<DesktopDuplicateFanApplyDecisionResponseV1>;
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

function normalizeSourceMode(value: unknown): DesktopDuplicateFanSourceModeV1 {
  return value === 'manual' ? 'manual' : 'current_conversation';
}

function normalizeScopeType(value: unknown): DesktopDuplicateFanScopeTypeV1 | undefined {
  if (value === 'team' || value === 'org' || value === 'platform') {
    return value;
  }
  return undefined;
}

function normalizeTargetRef(input: DesktopDuplicateFanTargetRefV1): DesktopDuplicateFanTargetRefV1 {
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
    scopeType:
      requestedScopeType && requestedScopeType !== 'platform'
        ? requestedScopeType
        : defaultScopeType,
    scopeRefId: trimString(input.scopeRefId) || undefined,
    sourceMode: normalizeSourceMode(input.sourceMode),
    validityWindowDays: Number.isFinite(input.validityWindowDays) ? Number(input.validityWindowDays) : undefined,
    currentAccountId: trimString(input.currentAccountId) || undefined,
    currentInstanceId: trimString(input.currentInstanceId) || undefined,
    currentConversationId: trimString(input.currentConversationId) || undefined,
    sourceIdentity
  };
}

function normalizeDecisionInput(input: DesktopDuplicateFanApplyDecisionRequestV1): DesktopDuplicateFanApplyDecisionRequestV1 {
  const action = trimString(input.action) as DesktopDuplicateFanApplyDecisionRequestV1['action'];
  if (action !== 'confirm_duplicate' && action !== 'ignore' && action !== 'add_note') {
    throw new Error('duplicate_fan_action_required');
  }
  const note = trimString(input.note) || undefined;
  if (action === 'add_note' && !note) {
    throw new Error('duplicate_fan_note_required');
  }
  return {
    sourceTarget: normalizeTargetRef(input.sourceTarget),
    candidateTarget: normalizeTargetRef(input.candidateTarget),
    action,
    note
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
    async applyDecision(input) {
      const auth = buildAuthContext(options);
      const normalized = normalizeDecisionInput(input);
      return options.client.applyDecision(
        normalized,
        auth,
        options.correlationIdFactory('duplicate-fan-decision')
      );
    }
  };
}
