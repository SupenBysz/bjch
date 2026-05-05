import type { RiskParticipantIdentityV1 } from '@kt4/contracts';

export interface RiskParticipantSnapshotInput {
  platform: string;
  accountId: string;
  accountUid?: string;
  accountUsername?: string;
  accountDisplayName?: string;
  accountLabel?: string;
  conversationId: string;
  conversationPeerId?: string;
  conversationKind?: string;
  conversationTitle?: string;
  customerId?: string;
  customerUsername?: string;
  customerDisplayName?: string;
  customerLabel?: string;
  observedAt?: string;
}

export interface RiskParticipantSnapshot {
  accountIdentity?: RiskParticipantIdentityV1;
  customerIdentity?: RiskParticipantIdentityV1;
  conversationLabel?: string;
}

const scopedIdentityHistory = new Map<string, RiskParticipantIdentityV1>();
const platformGlobalIdentityHistory = new Map<string, RiskParticipantIdentityV1>();

const TECHNICAL_PREFIXES = [
  'usr_',
  'user_',
  'member_',
  'tenant_',
  'tenant-',
  'contact_',
  'conversation_',
  'conversation-',
  'thread_',
  'thread-',
  'chat_',
  'chat-',
  'msg_',
  'msg-',
  'evt_',
  'evt-',
  'risk_',
  'risk-'
];

export function isRiskTechnicalIdentifier(value?: string) {
  const trimmed = value?.trim();
  if (!trimmed) {
    return false;
  }
  const lower = trimmed.toLowerCase();
  if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(trimmed)) {
    return true;
  }
  if (/^[0-9a-f]{16,}$/i.test(trimmed)) {
    return true;
  }
  if (lower.includes('_uuid') || lower.includes('-uuid')) {
    return true;
  }
  return TECHNICAL_PREFIXES.some((prefix) => lower.startsWith(prefix));
}

function firstText(...values: Array<unknown>) {
  for (const value of values) {
    if (typeof value === 'string' && value.trim()) {
      return value.trim();
    }
    if (typeof value === 'number' && Number.isFinite(value)) {
      return String(value);
    }
  }
  return '';
}

function firstReadableText(...values: Array<unknown>) {
  for (const value of values) {
    const text = firstText(value);
    if (text && !isRiskTechnicalIdentifier(text)) {
      return text;
    }
  }
  return '';
}

function compactIdentity(identity: RiskParticipantIdentityV1): RiskParticipantIdentityV1 | undefined {
  const compacted: RiskParticipantIdentityV1 = {
    id: firstText(identity.id),
    username: firstReadableText(identity.username),
    displayName: firstReadableText(identity.displayName),
    label: firstReadableText(identity.label, identity.displayName, identity.username),
    platform: firstText(identity.platform),
    idKind: firstText(identity.idKind),
    source: firstText(identity.source),
    confidence: firstText(identity.confidence),
    observedAt: firstText(identity.observedAt)
  };
  if (
    !compacted.id &&
    !compacted.username &&
    !compacted.displayName &&
    !compacted.label &&
    !compacted.platform &&
    !compacted.idKind
  ) {
    return undefined;
  }
  return compacted;
}

function mergeIdentity(primary?: RiskParticipantIdentityV1, fallback?: RiskParticipantIdentityV1): RiskParticipantIdentityV1 | undefined {
  if (!primary && !fallback) {
    return undefined;
  }
  return compactIdentity({
    id: firstText(primary?.id, fallback?.id),
    username: firstReadableText(primary?.username, fallback?.username),
    displayName: firstReadableText(primary?.displayName, fallback?.displayName),
    label: firstReadableText(primary?.label, primary?.displayName, primary?.username, fallback?.label, fallback?.displayName, fallback?.username),
    platform: firstText(primary?.platform, fallback?.platform),
    idKind: firstText(primary?.idKind, fallback?.idKind),
    source: firstText(primary?.source, fallback?.source),
    confidence: firstText(primary?.confidence, fallback?.confidence),
    observedAt: firstText(primary?.observedAt, fallback?.observedAt)
  });
}

function scopedHistoryKey(role: 'account' | 'customer', identity: RiskParticipantIdentityV1, accountId: string) {
  const platform = firstText(identity.platform);
  const id = firstText(identity.id);
  if (!platform || !id) {
    return '';
  }
  return [platform, accountId, role, firstText(identity.idKind, 'unknown'), id].join('::');
}

function globalHistoryKey(identity: RiskParticipantIdentityV1) {
  const platform = firstText(identity.platform);
  const id = firstText(identity.id);
  if (!platform || !id || identity.idKind !== 'platform_global_user_id') {
    return '';
  }
  return [platform, identity.idKind, id].join('::');
}

function readHistory(role: 'account' | 'customer', identity: RiskParticipantIdentityV1, accountId: string) {
  const scopedKey = scopedHistoryKey(role, identity, accountId);
  const globalKey = globalHistoryKey(identity);
  return mergeIdentity(
    scopedKey ? scopedIdentityHistory.get(scopedKey) : undefined,
    globalKey ? platformGlobalIdentityHistory.get(globalKey) : undefined
  );
}

function writeHistory(role: 'account' | 'customer', identity: RiskParticipantIdentityV1, accountId: string) {
  const current = compactIdentity(identity);
  if (!current || (!current.label && !current.displayName && !current.username)) {
    return;
  }
  const scopedKey = scopedHistoryKey(role, current, accountId);
  if (scopedKey) {
    scopedIdentityHistory.set(scopedKey, mergeIdentity(current, scopedIdentityHistory.get(scopedKey)) ?? current);
  }
  const globalKey = globalHistoryKey(current);
  if (globalKey) {
    platformGlobalIdentityHistory.set(globalKey, mergeIdentity(current, platformGlobalIdentityHistory.get(globalKey)) ?? current);
  }
}

function idKindForAccount(input: RiskParticipantSnapshotInput) {
  if (input.accountUid && input.accountUid !== input.accountId && !isRiskTechnicalIdentifier(input.accountUid)) {
    return 'platform_global_user_id';
  }
  return isRiskTechnicalIdentifier(input.accountId) ? 'internal_id' : 'unknown';
}

function idKindForCustomer(input: RiskParticipantSnapshotInput, customerId: string) {
  const platform = input.platform.toLowerCase();
  const kind = input.conversationKind?.toLowerCase();
  if (platform === 'telegram' && (kind === 'user' || kind === 'bot') && customerId && customerId === input.conversationPeerId) {
    return 'platform_global_user_id';
  }
  if (platform === 'whatsapp' && kind === 'user' && customerId && customerId !== input.conversationId) {
    return 'platform_global_user_id';
  }
  if (customerId && (customerId === input.conversationId || customerId === input.conversationPeerId)) {
    return 'platform_local_conversation_id';
  }
  return isRiskTechnicalIdentifier(customerId) ? 'internal_id' : 'unknown';
}

export function buildRiskParticipantSnapshot(input: RiskParticipantSnapshotInput): RiskParticipantSnapshot {
  const observedAt = firstText(input.observedAt) || new Date().toISOString();
  const accountUid = firstText(input.accountUid);
  const accountIdentity = mergeIdentity(
    {
      id: firstText(accountUid, input.accountId),
      username: firstReadableText(input.accountUsername),
      displayName: firstReadableText(input.accountDisplayName),
      label: firstReadableText(input.accountLabel, input.accountDisplayName, input.accountUsername),
      platform: input.platform,
      idKind: idKindForAccount(input),
      source: 'current_capture',
      confidence: firstReadableText(input.accountLabel, input.accountDisplayName, input.accountUsername) ? 'high' : 'low',
      observedAt
    },
    readHistory('account', { id: firstText(accountUid, input.accountId), platform: input.platform, idKind: idKindForAccount(input) }, input.accountId)
  );

  const customerId = firstText(input.customerId, input.conversationPeerId, input.conversationId);
  const customerIdentity = mergeIdentity(
    {
      id: customerId,
      username: firstReadableText(input.customerUsername),
      displayName: firstReadableText(input.customerDisplayName, input.conversationTitle),
      label: firstReadableText(input.customerLabel, input.customerDisplayName, input.conversationTitle),
      platform: input.platform,
      idKind: idKindForCustomer(input, customerId),
      source: 'current_capture',
      confidence: firstReadableText(input.customerLabel, input.customerDisplayName, input.conversationTitle) ? 'high' : 'low',
      observedAt
    },
    readHistory('customer', { id: customerId, platform: input.platform, idKind: idKindForCustomer(input, customerId) }, input.accountId)
  );
  const conversationLabel = firstReadableText(input.customerLabel, customerIdentity?.label, customerIdentity?.displayName, input.conversationTitle);

  if (accountIdentity) {
    writeHistory('account', accountIdentity, input.accountId);
  }
  if (customerIdentity) {
    writeHistory('customer', customerIdentity, input.accountId);
  }

  return {
    accountIdentity,
    customerIdentity,
    conversationLabel: conversationLabel || undefined
  };
}
