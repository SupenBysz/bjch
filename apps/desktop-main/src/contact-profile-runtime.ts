import type {
  ContactConversationListChipV1,
  ContactConversationListDecorationsResponseV1,
  ContactConversationListLookupV1,
  CreateContactProfileRequestV1,
  ContactProfileAccountV1,
  ContactProfileAccountSnapshotV1,
  ContactProfileDetailV1,
  ContactProfileEffectiveSchemasV1,
  ContactProfileFieldSchemaSetV1,
  ContactProfileImportSnapshotRequestV1,
  ContactProfileImportSnapshotResponseV1,
  ContactProfileListItemV1,
  ContactProfileListRequestV1,
  ContactProfileListResponseV1,
  ContactProfileSummaryVisibilityPreferenceV1,
  ContactProfileSyncStatusV1,
  ContactTagOptionV1,
  ContactTagSchemaV1,
  ContactTagsResponseV1,
  PatchContactProfileRequestV1,
  PatchContactProfileSummaryVisibilityPreferenceRequestV1,
  PatchContactTagsRequestV1,
  UpdateContactProfileResponseV1
} from '@kt4/contracts';
import { createHash } from 'node:crypto';
import type { ContactProfileAuthContext, ContactProfileClient } from '@kt4/communication';
import type { AuthRuntime } from './auth-runtime';
import type { AvatarCacheRuntime } from './avatar-cache-runtime';
import type {
  ContactProfileCachedMatchRequest,
  ContactProfileCachedMatchResponse,
  ContactProfileCacheRuntime
} from './contact-profile-cache-runtime';
import { formatPreviewLanguageLabelForCompactDisplay } from './conversation-translation-preview';

interface ContactProfileRuntimeOptions {
  client: ContactProfileClient;
  authRuntime: AuthRuntime;
  avatarCacheRuntime: AvatarCacheRuntime;
  cacheRuntime: ContactProfileCacheRuntime;
  tagColorSnapshotStore?: {
    read(userId: string): ContactProfileTagColorSnapshotV1 | null;
    write(userId: string, snapshot: ContactProfileTagColorSnapshotV1): void | Promise<void>;
  };
}

interface ContactProfileTagColorSnapshotV1 {
  schemaVersion?: string | null;
  colorSignature: string;
  itemColors: Record<string, string>;
  optionColors: Record<string, Record<string, string>>;
  savedAt: string;
}

interface ConversationListDecorationResolveContext {
  listResponseCache: Map<string, Promise<ContactProfileListResponseV1 | null>>;
  tagValuesCache: Map<string, Promise<ContactTagsResponseV1>>;
  detailCache: Map<string, Promise<ContactProfileDetailV1 | null>>;
  keywordLookupBudgetRemaining?: number;
}

interface ConversationListMatchedContactContext {
  matched: ContactProfileListItemV1 | null;
  detail: ContactProfileDetailV1 | null;
  matchSource?: 'none' | 'cache' | 'live' | 'recent';
}

interface ConversationListDecorationResolveResult {
  decoration: ContactConversationListDecorationsResponseV1['decorations'][number];
  stale?: boolean;
}

export type ContactProfileSummaryVisibilityOverrides = Record<string, boolean>;

const CONTACT_PROFILE_SUMMARY_PROFILE_PREFIX = 'profile:';
const CONTACT_PROFILE_SUMMARY_TAG_PREFIX = 'tag:';

function buildContactProfileSummaryProfileKey(fieldKey: string) {
  const normalizedFieldKey = fieldKey.trim();
  return normalizedFieldKey ? `${CONTACT_PROFILE_SUMMARY_PROFILE_PREFIX}${normalizedFieldKey}` : '';
}

function buildContactProfileSummaryTagKey(itemId: string) {
  const normalizedItemId = itemId.trim();
  return normalizedItemId ? `${CONTACT_PROFILE_SUMMARY_TAG_PREFIX}${normalizedItemId}` : '';
}

function normalizeContactProfileSummaryVisibilityKey(rawKey: string) {
  const normalizedKey = rawKey.trim();
  if (!normalizedKey) {
    return '';
  }
  if (
    normalizedKey.startsWith(CONTACT_PROFILE_SUMMARY_PROFILE_PREFIX) ||
    normalizedKey.startsWith(CONTACT_PROFILE_SUMMARY_TAG_PREFIX)
  ) {
    return normalizedKey;
  }
  return buildContactProfileSummaryProfileKey(normalizedKey);
}

interface ConversationListDecorationPreferences {
  summaryVisibilityOverrides?: ContactProfileSummaryVisibilityOverrides | null;
}

interface ConversationListDecorationResolveOptions {
  bypassCache?: boolean;
}

export interface ContactProfileObservedConversationResolveRequest {
  accountId: string;
  peerId?: string;
  conversationId?: string;
  title?: string;
}

export interface ContactProfileObservedConversationResolveResponse {
  matched: ContactProfileListItemV1 | null;
  detail: ContactProfileDetailV1 | null;
  matchSource: 'none' | 'cache' | 'live';
}

export interface ContactProfileServiceCompatibilitySnapshot {
  serviceName: string;
  baseUrl: string;
  status: 'unknown' | 'ready' | 'unavailable' | 'incompatible';
  capabilities: string[];
  requiredCapabilities: string[];
  missingCapabilities: string[];
  lastCheckedAt?: string;
  lastError?: string;
}

export interface ContactProfileRuntime {
  upsertAccountSnapshot(accountId: string, payload: ContactProfileAccountSnapshotV1): Promise<ContactProfileAccountV1>;
  importContactSnapshot(
    accountId: string,
    payload: ContactProfileImportSnapshotRequestV1
  ): Promise<ContactProfileImportSnapshotResponseV1>;
  getAccount(accountId: string): Promise<ContactProfileAccountV1>;
  listContacts(args: ContactProfileListRequestV1): Promise<ContactProfileListResponseV1>;
  getContactProfile(accountId: string, contactId: string): Promise<ContactProfileDetailV1>;
  createContactProfile(
    accountId: string,
    payload: CreateContactProfileRequestV1
  ): Promise<UpdateContactProfileResponseV1>;
  patchContactProfile(
    accountId: string,
    contactId: string,
    payload: PatchContactProfileRequestV1
  ): Promise<UpdateContactProfileResponseV1>;
  getEffectiveSchemas(): Promise<ContactProfileEffectiveSchemasV1>;
  getFieldSchemas(version?: string | null): Promise<ContactProfileFieldSchemaSetV1>;
  upsertFieldSchemas(payload: ContactProfileFieldSchemaSetV1): Promise<ContactProfileFieldSchemaSetV1>;
  getTagSchema(version?: string | null): Promise<ContactTagSchemaV1>;
  upsertTagSchema(payload: ContactTagSchemaV1): Promise<ContactTagSchemaV1>;
  getContactTags(accountId: string, contactId: string): Promise<ContactTagsResponseV1>;
  readCachedContactTags(accountId: string, contactId: string): ContactTagsResponseV1 | null;
  patchContactTags(
    accountId: string,
    contactId: string,
    payload: PatchContactTagsRequestV1
  ): Promise<ContactTagsResponseV1>;
  resolveConversationListDecorations(
    accountId: string,
    rows: ContactConversationListLookupV1[],
    preferences?: ConversationListDecorationPreferences,
    options?: ConversationListDecorationResolveOptions
  ): Promise<ContactConversationListDecorationsResponseV1>;
  rememberConversationListMatch(
    accountId: string,
    row: ContactConversationListLookupV1,
    contactId: string,
    detail: ContactProfileDetailV1
  ): void;
  readRecentConversationListMatch(
    accountId: string,
    row: ContactConversationListLookupV1
  ): ConversationListMatchedContactContext | null;
  getSyncStatus(accountId: string): Promise<ContactProfileSyncStatusV1>;
  getSummaryVisibilityPreference(): Promise<ContactProfileSummaryVisibilityPreferenceV1>;
  upsertSummaryVisibilityPreference(
    payload: PatchContactProfileSummaryVisibilityPreferenceRequestV1
  ): Promise<ContactProfileSummaryVisibilityPreferenceV1>;
  findCachedMatch(args: ContactProfileCachedMatchRequest): Promise<ContactProfileCachedMatchResponse>;
  resolveObservedConversation(
    args: ContactProfileObservedConversationResolveRequest
  ): Promise<ContactProfileObservedConversationResolveResponse>;
  hydrateListItems(
    items: ContactProfileListItemV1[],
    options?: { visibleStart?: number; visibleCount?: number }
  ): Promise<ContactProfileListItemV1[]>;
  getServiceCompatibilitySnapshot(options?: { forceRefresh?: boolean }): Promise<ContactProfileServiceCompatibilitySnapshot>;
}

const CONTACT_TAG_REQUIRED_CAPABILITIES = ['schema-driven-rendering', 'contact-tags-v1'];
const CONTACT_PROFILE_SERVICE_COMPATIBILITY_TTL_MS = 15_000;
const CONTACT_CONVERSATION_LIST_CACHE_TTL_MS = 120_000;
const CONTACT_PROFILE_RECENT_LOCAL_DETAIL_TTL_MS = 15_000;
const CONTACT_TAG_FALLBACK_CHIP_COLORS = [
  '#2563eb',
  '#0f766e',
  '#7c3aed',
  '#d97706',
  '#0891b2',
  '#dc2626',
  '#64748b',
  '#8b5cf6'
];
const LEGACY_CONVERSATION_LANGUAGE_LABELS: Record<string, string> = {
  zh: '中文',
  'zh-cn': '简中',
  'zh-tw': '繁中',
  en: '英语',
  'en-us': '英语（美国）',
  'en-gb': '英语（英国）',
  'en-au': '英语（澳大利亚）',
  'en-nz': '英语（新西兰）',
  fr: '法语',
  'fr-fr': '法语',
  'fr-ca': '法语（加拿大）',
  de: '德语',
  'de-de': '德语',
  es: '西语',
  'es-es': '西语',
  'es-mx': '西语（拉美）',
  it: '意语',
  'it-it': '意语',
  pt: '葡语',
  'pt-pt': '葡语（欧洲）',
  'pt-br': '葡语（巴西）',
  ru: '俄语',
  'ru-ru': '俄语',
  ja: '日语',
  'ja-jp': '日语',
  ko: '韩语',
  'ko-kr': '韩语',
  vi: '越语',
  'vi-vn': '越南语',
  th: '泰语',
  'th-th': '泰语',
  id: '印尼语',
  'id-id': '印尼语',
  ms: '马来语',
  'ms-my': '马来语',
  hi: '印地语',
  'hi-in': '印地语',
  ar: '阿语',
  'ar-sa': '阿拉伯语',
  tr: '土耳其语',
  'tr-tr': '土耳其语',
  fa: '波斯语',
  'fa-ir': '波斯语'
};
const LEGACY_CONVERSATION_MARITAL_STATUS_LABELS: Record<string, string> = {
  '0': '未婚',
  '1': '已婚',
  '2': '离异'
};
const LEGACY_CONVERSATION_POSITIVE_FLAGS = new Set(['1', 'true', 'yes', 'y', 'on']);
const CONTACT_PROFILE_SUMMARY_PROTECTED_FIELD_KEYS = new Set([
  'avatarUrl',
  'avatarAssetId',
  'targetUid',
  'peerId',
  'conversationId',
  'kind'
]);
function buildCorrelationId(prefix: string) {
  return `${prefix}-${Date.now()}`;
}

function buildListCacheKey(args: ContactProfileListRequestV1) {
  return [
    args.accountId,
    args.keyword?.trim() ?? '',
    String(args.page ?? 1),
    String(args.pageSize ?? 20)
  ].join('|');
}

function normalizeAvatarPrefetchCount(args: ContactProfileListRequestV1) {
  const requested = Math.floor(args.prefetchAvatarCount ?? 0);
  const pageSize = args.pageSize ?? 20;
  if (!Number.isFinite(requested) || requested <= 0) {
    return 0;
  }
  return Math.max(0, Math.min(requested, pageSize));
}

function normalizeContactListItems(items: ContactProfileListResponseV1['items'] | null | undefined) {
  return Array.isArray(items) ? items : [];
}

function shouldUseContactProfileCacheFallback(error: unknown) {
  const message = (error instanceof Error ? error.message : String(error)).trim().toLowerCase();
  if (!message) {
    return false;
  }

  if (
    message.includes('not_found') ||
    message.includes('not found') ||
    message.includes('"code":"not_found"') ||
    message.includes('"message":"not found"') ||
    message.includes('404')
  ) {
    return false;
  }

  return true;
}

function isContactProfileNotFoundError(error: unknown) {
  const message = (error instanceof Error ? error.message : String(error)).trim().toLowerCase();
  if (!message) {
    return false;
  }
  return (
    message.includes('not_found') ||
    message.includes('not found') ||
    message.includes('"code":"not_found"') ||
    message.includes('"message":"not found"') ||
    message.includes('404')
  );
}

function didSyncStatusChange(left: ContactProfileSyncStatusV1 | undefined, right: ContactProfileSyncStatusV1) {
  if (!left) {
    return false;
  }

  return (
    left.lastImportAt !== right.lastImportAt ||
    left.lastWritebackAt !== right.lastWritebackAt ||
    left.pendingTasks !== right.pendingTasks ||
    left.failedTasks !== right.failedTasks ||
    left.lastError !== right.lastError
  );
}

function normalizeCompatibilityErrorMessage(error: unknown) {
  return (error instanceof Error ? error.message : String(error)).trim();
}

function buildConversationListDecorationKey(accountId: string, row: ContactConversationListLookupV1) {
  return [
    accountId.trim(),
    row.conversationId.trim(),
    row.peerId?.trim() ?? '',
    row.title?.trim() ?? ''
  ].join('|');
}

function buildRecentConversationListMatchKeys(accountId: string, row: ContactConversationListLookupV1) {
  const normalizedAccountId = accountId.trim();
  const keys = new Set<string>();
  const addKey = (scope: string, value?: string) => {
    const normalized = value?.trim();
    if (normalized) {
      keys.add(`${normalizedAccountId}|${scope}:${normalized}`);
    }
  };

  if (!normalizedAccountId) {
    return [];
  }

  keys.add(`${normalizedAccountId}|full:${buildConversationListDecorationKey(normalizedAccountId, row)}`);
  addKey('conversation', row.conversationId);
  addKey('conversation', normalizeConversationListIdentity(row.conversationId));
  addKey('peer', row.peerId);
  addKey('peer', normalizeConversationListIdentity(row.peerId));
  addKey('title', row.title);
  return [...keys];
}

function normalizeConversationListLookupRows(rows: ContactConversationListLookupV1[]) {
  const deduped = new Map<string, ContactConversationListLookupV1>();
  for (const row of rows) {
    const conversationId = row.conversationId?.trim();
    if (!conversationId) {
      continue;
    }
    const normalized: ContactConversationListLookupV1 = {
      conversationId,
      peerId: row.peerId?.trim() || undefined,
      title: row.title?.trim() || undefined
    };
    const dedupeKey = [normalized.conversationId, normalized.peerId ?? '', normalized.title ?? ''].join('|');
    if (!deduped.has(dedupeKey)) {
      deduped.set(dedupeKey, normalized);
    }
  }
  return [...deduped.values()];
}

function normalizeConversationListOrder(sortOrder: number | undefined, fallback: number) {
  if (typeof sortOrder === 'number' && Number.isFinite(sortOrder) && sortOrder >= 0) {
    return sortOrder;
  }
  return fallback;
}

function normalizeConversationListChipColor(color: string | undefined) {
  return color?.trim() || undefined;
}

function normalizeContactTagColor(color: unknown) {
  const normalized = typeof color === 'string' ? color.trim() : '';
  if (/^#[0-9a-f]{6}$/i.test(normalized)) {
    return normalized.toLowerCase();
  }
  if (/^#[0-9a-f]{3}$/i.test(normalized)) {
    const [, r, g, b] = normalized;
    return `#${r}${r}${g}${g}${b}${b}`.toLowerCase();
  }
  return '';
}

function stableSerializeContactTagColorValue(value: unknown): string {
  if (value === null || typeof value !== 'object') {
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return `[${value.map((entry) => stableSerializeContactTagColorValue(entry)).join(',')}]`;
  }
  const entries = Object.entries(value as Record<string, unknown>).sort(([left], [right]) => left.localeCompare(right));
  return `{${entries.map(([key, entryValue]) => `${JSON.stringify(key)}:${stableSerializeContactTagColorValue(entryValue)}`).join(',')}}`;
}

function hashContactTagColorValue(value: unknown) {
  return createHash('sha256').update(stableSerializeContactTagColorValue(value)).digest('hex').slice(0, 24);
}

function buildStableContactTagFallbackColor(seed: string) {
  const hash = createHash('sha256').update(seed || 'contact-tag').digest();
  return CONTACT_TAG_FALLBACK_CHIP_COLORS[hash[0] % CONTACT_TAG_FALLBACK_CHIP_COLORS.length];
}

function buildContactTagColorSnapshot(schema: ContactTagSchemaV1): ContactProfileTagColorSnapshotV1 | null {
  const itemColors: Record<string, string> = {};
  const optionColors: Record<string, Record<string, string>> = {};
  for (const item of schema.items ?? []) {
    const itemId = item.id?.trim();
    if (!itemId) {
      continue;
    }
    const itemColor = normalizeContactTagColor(item.color);
    if (itemColor) {
      itemColors[itemId] = itemColor;
    }
    for (const option of item.options ?? []) {
      const optionValue = option.value?.trim() || option.id?.trim();
      const optionColor = normalizeContactTagColor(option.color);
      if (!optionValue || !optionColor) {
        continue;
      }
      optionColors[itemId] = optionColors[itemId] ?? {};
      optionColors[itemId][optionValue] = optionColor;
    }
  }
  if (Object.keys(itemColors).length === 0 && Object.keys(optionColors).length === 0) {
    return null;
  }
  const colorSignature = hashContactTagColorValue({
    version: schema.version?.trim() || '',
    itemColors,
    optionColors
  });
  return {
    schemaVersion: schema.version?.trim() || null,
    colorSignature,
    itemColors,
    optionColors,
    savedAt: new Date().toISOString()
  };
}

function applyContactTagColorSnapshot(
  schema: ContactTagSchemaV1,
  snapshot: ContactProfileTagColorSnapshotV1 | null | undefined
): ContactTagSchemaV1 {
  if (!snapshot) {
    return schema;
  }
  let changed = false;
  const items = (schema.items ?? []).map((item) => {
    const itemId = item.id?.trim();
    if (!itemId) {
      return item;
    }
    const snapshotItemColor = normalizeContactTagColor(snapshot.itemColors[itemId]);
    const nextItem = { ...item };
    if (!normalizeContactTagColor(nextItem.color) && snapshotItemColor) {
      nextItem.color = snapshotItemColor;
      changed = true;
    }
    if (Array.isArray(nextItem.options) && nextItem.options.length > 0) {
      const optionColorMap = snapshot.optionColors[itemId] ?? {};
      nextItem.options = nextItem.options.map((option) => {
        const optionValue = option.value?.trim() || option.id?.trim();
        const snapshotOptionColor = optionValue ? normalizeContactTagColor(optionColorMap[optionValue]) : '';
        if (normalizeContactTagColor(option.color) || !snapshotOptionColor) {
          return option;
        }
        changed = true;
        return {
          ...option,
          color: snapshotOptionColor
        };
      });
    }
    return nextItem;
  });
  return changed ? { ...schema, items } : schema;
}

function buildContactTagSchemaColorSignature(schema: ContactTagSchemaV1) {
  return buildContactTagColorSnapshot(schema)?.colorSignature ?? 'no-colors';
}

function resolveContactTagChipColor(
  item: ContactTagSchemaV1['items'][number],
  valueEntry: ContactTagsResponseV1['values'][number] | undefined,
  option: ContactTagOptionV1 | undefined,
  options?: { allowValueColor?: boolean; fallbackSeed?: string }
) {
  const valueColor = options?.allowValueColor === false ? '' : normalizeConversationListChipColor(valueEntry?.color);
  const optionColor = normalizeConversationListChipColor(option?.color);
  const itemColor = normalizeConversationListChipColor(item.color);
  return (
    valueColor ||
    optionColor ||
    itemColor ||
    buildStableContactTagFallbackColor(options?.fallbackSeed || [item.id, valueEntry?.value, valueEntry?.values?.join('|')].filter(Boolean).join('|'))
  );
}

function assertTagSchemaColorsPersisted(payload: ContactTagSchemaV1, result: ContactTagSchemaV1) {
  const resultItemMap = new Map((result.items ?? []).map((item) => [item.id.trim(), item]));
  for (const item of payload.items ?? []) {
    const itemId = item.id?.trim();
    if (!itemId) {
      continue;
    }
    const payloadItemColor = normalizeContactTagColor(item.color);
    const resultItem = resultItemMap.get(itemId);
    if (payloadItemColor && normalizeContactTagColor(resultItem?.color) !== payloadItemColor) {
      throw new Error(`contact_tag_schema_color_not_persisted:${itemId}`);
    }
    const resultOptionMap = new Map((resultItem?.options ?? []).map((option) => [(option.value?.trim() || option.id?.trim()), option]));
    for (const option of item.options ?? []) {
      const optionKey = option.value?.trim() || option.id?.trim();
      const payloadOptionColor = normalizeContactTagColor(option.color);
      if (!optionKey || !payloadOptionColor) {
        continue;
      }
      const resultOption = resultOptionMap.get(optionKey);
      if (normalizeContactTagColor(resultOption?.color) !== payloadOptionColor) {
        throw new Error(`contact_tag_schema_option_color_not_persisted:${itemId}:${optionKey}`);
      }
    }
  }
}

function assertContactTagValueColorsPersisted(payload: PatchContactTagsRequestV1, result: ContactTagsResponseV1) {
  const resultValueMap = new Map((result.values ?? []).map((entry) => [entry.itemId.trim(), entry]));
  for (const change of payload.changes ?? []) {
    const itemId = change.itemId?.trim();
    if (!itemId || !Object.prototype.hasOwnProperty.call(change, 'color')) {
      continue;
    }
    const requestedColor = normalizeContactTagColor(change.color);
    if (!requestedColor) {
      continue;
    }
    const resultEntry = resultValueMap.get(itemId);
    if (normalizeContactTagColor(resultEntry?.color) !== requestedColor) {
      throw new Error(`contact_tag_value_color_not_persisted:${itemId}`);
    }
  }
}

function safeDecodeConversationListValue(value: string) {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

function appendConversationListIdentityCandidate(
  target: Set<string>,
  value: string | undefined,
  visited = new Set<string>()
) {
  const normalized = value?.trim().replace(/^#/, '') || '';
  if (!normalized || visited.has(normalized)) {
    return;
  }
  visited.add(normalized);

  const decoded = safeDecodeConversationListValue(normalized).trim().replace(/^#/, '');
  const variants = decoded && decoded !== normalized ? [decoded, normalized] : [normalized];
  for (const variant of variants) {
    const routeToken = variant.match(/(?:^|[?&#])p=([^&#]+)/i)?.[1];
    if (routeToken) {
      appendConversationListIdentityCandidate(target, routeToken, visited);
    }

    const scopedToken = variant.match(/^(?:peer|dialog|conversation|chat):(.+)$/i)?.[1];
    if (scopedToken) {
      appendConversationListIdentityCandidate(target, scopedToken, visited);
    }

    const userRouteToken = variant.match(/^u(-?\d{5,})$/i)?.[1];
    if (userRouteToken) {
      appendConversationListIdentityCandidate(target, userRouteToken, visited);
    }

    const channelRouteToken = variant.match(/^c(\d{5,})(?:_\d+)?$/i)?.[1];
    if (channelRouteToken) {
      appendConversationListIdentityCandidate(target, `-100${channelRouteToken}`, visited);
      appendConversationListIdentityCandidate(target, `-${channelRouteToken}`, visited);
      appendConversationListIdentityCandidate(target, channelRouteToken, visited);
    }

    const usernameToken = variant.match(/^@?([A-Za-z0-9_]{3,})$/)?.[1];
    if (usernameToken) {
      target.add(usernameToken);
      target.add(`@${usernameToken}`);
    }

    const numericMatches = variant.match(/-100\d{5,}|-\d{5,}|\d{5,}/g) ?? [];
    for (const match of numericMatches) {
      target.add(match);
    }
  }

  target.add(normalized);
  if (decoded) {
    target.add(decoded);
  }
}

function collectConversationListIdentityCandidates(value: string | undefined) {
  const candidates = new Set<string>();
  appendConversationListIdentityCandidate(candidates, value);
  return [...candidates];
}

function normalizeConversationListIdentity(value: string | undefined) {
  return collectConversationListIdentityCandidates(value)[0] ?? '';
}

function buildConversationListTargetUidCandidates(row: ContactConversationListLookupV1) {
  const candidates = new Set<string>();
  for (const value of [row.peerId, row.conversationId]) {
    for (const normalized of collectConversationListIdentityCandidates(value)) {
      if (!normalized) {
        continue;
      }
      candidates.add(normalized);
      if (/^-100\d+$/.test(normalized)) {
        candidates.add(`-${normalized.slice(4)}`);
      }
    }
  }
  return candidates;
}

function normalizeConversationListLabel(value: string | undefined) {
  return value?.trim().toLowerCase() || '';
}

function formatConversationProfileValue(value: unknown): string {
  if (typeof value === 'string') {
    return value.trim();
  }
  if (typeof value === 'number' || typeof value === 'boolean') {
    return String(value);
  }
  if (Array.isArray(value)) {
    return value
      .map((entry) => formatConversationProfileValue(entry))
      .filter(Boolean)
      .join(' / ');
  }
  return '';
}

function normalizeConversationLanguageCode(value: string) {
  const normalized = value.trim().replace(/_/g, '-').toLowerCase();
  if (!normalized) {
    return '';
  }

  const directMap: Record<string, string> = {
    zh: 'zh-cn',
    'zh-cn': 'zh-cn',
    'zh-tw': 'zh-tw',
    en: 'en',
    'en-us': 'en-us',
    'en-gb': 'en-gb',
    'en-au': 'en-au',
    'en-nz': 'en-nz',
    fr: 'fr',
    'fr-fr': 'fr-fr',
    'fr-ca': 'fr-ca',
    de: 'de',
    'de-de': 'de-de',
    es: 'es',
    'es-es': 'es-es',
    'es-mx': 'es-mx',
    it: 'it',
    'it-it': 'it-it',
    pt: 'pt',
    'pt-pt': 'pt-pt',
    'pt-br': 'pt-br',
    ru: 'ru',
    'ru-ru': 'ru-ru',
    ja: 'ja',
    'ja-jp': 'ja-jp',
    ko: 'ko',
    'ko-kr': 'ko-kr',
    vi: 'vi',
    'vi-vn': 'vi-vn',
    th: 'th',
    'th-th': 'th-th',
    id: 'id',
    'id-id': 'id-id',
    ms: 'ms',
    'ms-my': 'ms-my',
    hi: 'hi',
    'hi-in': 'hi-in',
    ar: 'ar',
    'ar-sa': 'ar-sa',
    tr: 'tr',
    'tr-tr': 'tr-tr',
    fa: 'fa',
    'fa-ir': 'fa-ir'
  };
  if (directMap[normalized]) {
    return directMap[normalized];
  }
  const baseLanguage = normalized.split('-')[0];
  return directMap[baseLanguage] ?? normalized;
}

function resolveConversationLanguageLabel(value: unknown): string {
  const normalized = normalizeConversationLanguageCode(formatConversationProfileValue(value));
  if (!normalized) {
    return '';
  }
  const label = LEGACY_CONVERSATION_LANGUAGE_LABELS[normalized] ?? normalized;
  return formatPreviewLanguageLabelForCompactDisplay(label, normalized);
}

const CONVERSATION_FIRST_CONTACT_FIELD_KEYS = [
  'beginTime',
  'firstContactDate',
  'firstContactAt',
  'firstContactTime',
  'firstContactedAt',
  'firstObservedAt'
];

function normalizeConversationDateOnly(value: unknown): string {
  const normalized = formatConversationProfileValue(value);
  if (!normalized) {
    return '';
  }

  const dateOnlyMatch = normalized.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
  if (dateOnlyMatch) {
    const year = Number.parseInt(dateOnlyMatch[1], 10);
    const month = Number.parseInt(dateOnlyMatch[2], 10);
    const day = Number.parseInt(dateOnlyMatch[3], 10);
    if (
      Number.isFinite(year) &&
      Number.isFinite(month) &&
      Number.isFinite(day) &&
      month >= 1 &&
      month <= 12 &&
      day >= 1 &&
      day <= 31
    ) {
      return [
        String(year).padStart(4, '0'),
        String(month).padStart(2, '0'),
        String(day).padStart(2, '0')
      ].join('-');
    }
  }

  const parsed = new Date(normalized);
  if (Number.isNaN(parsed.getTime())) {
    return '';
  }

  return [
    String(parsed.getFullYear()).padStart(4, '0'),
    String(parsed.getMonth() + 1).padStart(2, '0'),
    String(parsed.getDate()).padStart(2, '0')
  ].join('-');
}

function buildConversationDaysLabel(value: unknown): string {
  const normalized = formatConversationProfileValue(value);
  if (!normalized) {
    return '';
  }

  const dateOnly = normalizeConversationDateOnly(normalized);
  if (!dateOnly) {
    return normalized;
  }

  const [year, month, day] = dateOnly.split('-').map((part) => Number.parseInt(part, 10));
  const now = new Date();
  const dayMs = 24 * 60 * 60 * 1000;
  const contactDayUtc = Date.UTC(year, month - 1, day);
  const todayUtc = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const diffDays = Math.max(1, Math.floor((todayUtc - contactDayUtc) / dayMs) + 1);
  return `第${diffDays}天`;
}

function readConversationProfileDataValue(profileData: Record<string, unknown>, keys: string[]) {
  for (const key of keys) {
    const value = formatConversationProfileValue(profileData[key]);
    if (value !== '') {
      return value;
    }
  }
  return '';
}

function readConversationFirstContactDateValue(profileData: Record<string, unknown>) {
  const dateValues = CONVERSATION_FIRST_CONTACT_FIELD_KEYS
    .map((key) => normalizeConversationDateOnly(profileData[key]))
    .filter(Boolean);
  if (dateValues.length > 0) {
    return dateValues.reduce<string>((earliest, current) => (!earliest || current < earliest ? current : earliest), '');
  }
  return readConversationProfileDataValue(profileData, CONVERSATION_FIRST_CONTACT_FIELD_KEYS);
}

function buildConversationMappedLabel(
  value: unknown,
  labels: Record<string, string>,
  options?: { positiveOnly?: boolean }
) {
  const normalized = formatConversationProfileValue(value);
  if (!normalized) {
    return '';
  }
  if (options?.positiveOnly && !LEGACY_CONVERSATION_POSITIVE_FLAGS.has(normalized.toLowerCase())) {
    return '';
  }
  return labels[normalized] ?? normalized;
}

function buildConversationPurchaseLabel(profileData: Record<string, unknown>) {
  const purchaseCount = formatConversationProfileValue(profileData.purchaseCount);
  const purchaseStatus = formatConversationProfileValue(profileData.purchaseStatus).toLowerCase();

  const normalizedCount = Number.parseInt(purchaseCount, 10);
  if (Number.isFinite(normalizedCount) && normalizedCount > 0) {
    return `已买:${normalizedCount}`;
  }
  if (LEGACY_CONVERSATION_POSITIVE_FLAGS.has(purchaseStatus)) {
    return '已买';
  }
  return '';
}

function appendConversationListChip(
  chips: ContactConversationListChipV1[],
  text: string,
  color?: string,
  label?: string
) {
  const normalizedText = text.trim();
  if (!normalizedText) {
    return;
  }
  if (chips.some((chip) => chip.text === normalizedText)) {
    return;
  }
  chips.push({
    text: normalizedText,
    color,
    label: typeof label === 'string' && label.trim() ? label.trim() : undefined
  });
}

function buildConversationFieldSchemaColorMap(fieldSchemas: ContactProfileFieldSchemaSetV1 | null | undefined) {
  const colorMap = new Map<string, string>();
  for (const field of fieldSchemas?.fields ?? []) {
    const fieldKey = field.fieldKey?.trim();
    const color = normalizeConversationListChipColor(field.color);
    if (!fieldKey || !color) {
      continue;
    }
    colorMap.set(fieldKey, color);
  }
  return colorMap;
}

function normalizeContactProfileSummaryVisibilityOverrides(
  value?: ContactProfileSummaryVisibilityOverrides | null
) {
  const normalized: ContactProfileSummaryVisibilityOverrides = {};
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return normalized;
  }
  for (const [key, visible] of Object.entries(value)) {
    const summaryKey = normalizeContactProfileSummaryVisibilityKey(key);
    if (summaryKey) {
      normalized[summaryKey] = visible !== false;
    }
  }
  return normalized;
}

function buildConversationFieldSchemaMap(fieldSchemas: ContactProfileFieldSchemaSetV1 | null | undefined) {
  const fieldMap = new Map<string, ContactProfileFieldSchemaSetV1['fields'][number]>();
  for (const field of fieldSchemas?.fields ?? []) {
    const fieldKey = field.fieldKey?.trim();
    if (fieldKey) {
      fieldMap.set(fieldKey, field);
    }
  }
  return fieldMap;
}

function serializeConversationListDecorationPreferences(preferences?: ConversationListDecorationPreferences) {
  const overrides = normalizeContactProfileSummaryVisibilityOverrides(preferences?.summaryVisibilityOverrides);
  return JSON.stringify(
    Object.keys(overrides)
      .sort()
      .reduce<Record<string, boolean>>((memo, key) => {
        memo[key] = overrides[key] !== false;
        return memo;
      }, {})
  );
}

function resolveContactProfileSummaryFieldVisibility(
  fieldSchemaMap: Map<string, ContactProfileFieldSchemaSetV1['fields'][number]>,
  preferences: ConversationListDecorationPreferences | undefined,
  fieldKeys: string[],
  defaultVisible: boolean
) {
  const normalizedFieldKeys = fieldKeys.map((key) => key.trim()).filter(Boolean);
  if (normalizedFieldKeys.length === 0) {
    return false;
  }

  const overrides = normalizeContactProfileSummaryVisibilityOverrides(preferences?.summaryVisibilityOverrides);
  if (normalizedFieldKeys.some((fieldKey) => CONTACT_PROFILE_SUMMARY_PROTECTED_FIELD_KEYS.has(fieldKey))) {
    return defaultVisible;
  }

  for (const fieldKey of normalizedFieldKeys) {
    const summaryKey = buildContactProfileSummaryProfileKey(fieldKey);
    if (summaryKey && Object.prototype.hasOwnProperty.call(overrides, summaryKey)) {
      return overrides[summaryKey] !== false;
    }
  }

  let configuredVisible: boolean | null = null;
  for (const fieldKey of normalizedFieldKeys) {
    const field = fieldSchemaMap.get(fieldKey);
    if (!field) {
      continue;
    }
    if (field.isEnabled === false) {
      configuredVisible = configuredVisible ?? false;
      continue;
    }
    configuredVisible = true;
  }

  return configuredVisible ?? defaultVisible;
}

function resolveConversationFieldSchemaColor(
  colorMap: Map<string, string>,
  keys: string[],
  fallback?: string
) {
  for (const key of keys) {
    const color = colorMap.get(key);
    if (color) {
      return color;
    }
  }
  return normalizeConversationListChipColor(fallback);
}

function buildConversationListItemValueChips(
  item: ContactTagSchemaV1['items'][number],
  valueEntry: ContactTagsResponseV1['values'][number]
) {
  const chips: ContactConversationListChipV1[] = [];
  if (item.itemType === 'multi_select') {
    const selectedValues = Array.isArray(valueEntry.values)
      ? valueEntry.values.map((entry) => entry.trim()).filter(Boolean)
      : [];
    if (selectedValues.length === 0) {
      return chips;
    }

    const selectedSet = new Set(selectedValues);
    const enabledOptions = [...(item.options ?? [])]
      .filter((option) => option.isEnabled !== false)
      .sort((left, right) => {
        if (left.sortOrder === right.sortOrder) {
          return left.id.localeCompare(right.id);
        }
        return left.sortOrder - right.sortOrder;
      });

    for (const option of enabledOptions) {
      const normalizedOptionValue = option.value.trim();
      if (!normalizedOptionValue || !selectedSet.has(normalizedOptionValue)) {
        continue;
      }
      chips.push({
        text: option.label?.trim() || normalizedOptionValue,
        color: resolveContactTagChipColor(item, valueEntry, option, {
          allowValueColor: false,
          fallbackSeed: `${item.id}:${normalizedOptionValue}`
        }),
        label: item.label?.trim() || undefined
      });
      selectedSet.delete(normalizedOptionValue);
    }

    if (selectedSet.size > 0) {
      for (const selectedValue of selectedSet) {
        chips.push({
          text: selectedValue,
          color: resolveContactTagChipColor(item, valueEntry, undefined, {
            allowValueColor: false,
            fallbackSeed: `${item.id}:${selectedValue}`
          }),
          label: item.label?.trim() || undefined
        });
      }
    }
    return chips;
  }

  const rawValue = valueEntry.value?.trim();
  if (!rawValue) {
    return chips;
  }

  const option = item.itemType === 'single_select' ? resolveConversationListOption(item, rawValue) : undefined;
  const conversationListText = valueEntry.conversationListText?.trim() || option?.label?.trim() || rawValue;
  chips.push({
    text: conversationListText,
    color: resolveContactTagChipColor(item, valueEntry, option, {
      allowValueColor: true,
      fallbackSeed: `${item.id}:${rawValue}`
    }),
    label: item.label?.trim() || undefined
  });
  return chips;
}

function appendRenderedConversationListChips(
  chips: ContactConversationListChipV1[],
  renderedChips: ContactConversationListChipV1[]
) {
  for (const chip of renderedChips) {
    appendConversationListChip(chips, chip.text, chip.color, chip.label);
  }
}

function resolveContactProfileSummaryTagVisibility(
  preferences: ConversationListDecorationPreferences | undefined,
  item: ContactTagSchemaV1['items'][number],
  defaultVisible = true
) {
  const itemId = item.id.trim();
  if (!itemId || item.isEnabled === false || item.itemType === 'divider') {
    return false;
  }
  const overrides = normalizeContactProfileSummaryVisibilityOverrides(preferences?.summaryVisibilityOverrides);
  const summaryKey = buildContactProfileSummaryTagKey(itemId);
  if (summaryKey && Object.prototype.hasOwnProperty.call(overrides, summaryKey)) {
    return overrides[summaryKey] !== false;
  }
  return defaultVisible;
}

function resolveConversationProfileData(
  detail: ContactProfileDetailV1 | null | undefined,
  fallback?: Record<string, unknown> | null
) {
  return detail?.profileData ?? fallback ?? {};
}

function resolveConversationProjectedName(
  detail: ContactProfileDetailV1 | null | undefined,
  profileDataFallback?: Record<string, unknown> | null
) {
  const profileData = resolveConversationProfileData(detail, profileDataFallback);
  return readConversationProfileDataValue(profileData, ['name']);
}


function appendAdditionalConversationProfileDataChips(
  chips: ContactConversationListChipV1[],
  profileData: Record<string, unknown>,
  fieldSchemas: ContactProfileFieldSchemaSetV1 | null | undefined,
  fieldSchemaColorMap: Map<string, string>,
  fieldSchemaMap: Map<string, ContactProfileFieldSchemaSetV1['fields'][number]>,
  handledProfileFieldKeys: Set<string>,
  preferences?: ConversationListDecorationPreferences
) {
  const fields = [...(fieldSchemas?.fields ?? [])]
    .filter((field) => field && field.isEnabled !== false && field.fieldKey?.trim())
    .sort((left, right) => {
      const leftOrder = normalizeConversationListOrder(
        left.listOrder ?? left.conversationListOrder,
        left.sortOrder
      );
      const rightOrder = normalizeConversationListOrder(
        right.listOrder ?? right.conversationListOrder,
        right.sortOrder
      );
      if (leftOrder === rightOrder) {
        return left.fieldKey.localeCompare(right.fieldKey);
      }
      return leftOrder - rightOrder;
    });

  for (const field of fields) {
    const fieldKey = field.fieldKey.trim();
    if (
      handledProfileFieldKeys.has(fieldKey) ||
      CONTACT_PROFILE_SUMMARY_PROTECTED_FIELD_KEYS.has(fieldKey)
    ) {
      continue;
    }
    if (!resolveContactProfileSummaryFieldVisibility(fieldSchemaMap, preferences, [fieldKey], true)) {
      continue;
    }
    appendConversationListChip(
      chips,
      readConversationProfileDataValue(profileData, [fieldKey]),
      resolveConversationFieldSchemaColor(fieldSchemaColorMap, [fieldKey], field.color),
      field.label?.trim() || fieldKey
    );
  }
}

function appendConversationProfileDataChips(
  chips: ContactConversationListChipV1[],
  detail: ContactProfileDetailV1 | null | undefined,
  conversationTitle: string | undefined,
  fieldSchemas: ContactProfileFieldSchemaSetV1 | null | undefined,
  fieldSchemaColorMap: Map<string, string>,
  preferences?: ConversationListDecorationPreferences,
  profileDataFallback?: Record<string, unknown> | null
) {
  const profileData = resolveConversationProfileData(detail, profileDataFallback);
  const fieldSchemaMap = buildConversationFieldSchemaMap(fieldSchemas);
  const handledProfileFieldKeys = new Set<string>();
  const appendProfileChip = (
    fieldKeys: string[],
    text: string,
    fallbackColor: string,
    label: string,
    defaultVisible = true
  ) => {
    fieldKeys.forEach((fieldKey) => handledProfileFieldKeys.add(fieldKey.trim()));
    if (!resolveContactProfileSummaryFieldVisibility(fieldSchemaMap, preferences, fieldKeys, defaultVisible)) {
      return;
    }
    appendConversationListChip(
      chips,
      text,
      resolveConversationFieldSchemaColor(fieldSchemaColorMap, fieldKeys, fallbackColor),
      label
    );
  };

  appendProfileChip(['language'], resolveConversationLanguageLabel(profileData.language), '#2563eb', '语种');
  appendProfileChip(['name'], resolveConversationProjectedName(detail, profileDataFallback), '#22c55e', '姓名');
  appendProfileChip(['age'], readConversationProfileDataValue(profileData, ['age']), '#84cc16', '年龄');
  appendProfileChip(['income'], readConversationProfileDataValue(profileData, ['income']), '#f97316', '收入');
  appendProfileChip(['profession'], readConversationProfileDataValue(profileData, ['profession']), '#64748b', '职业');
  appendProfileChip(['interests'], readConversationProfileDataValue(profileData, ['interests']), '#334155', '爱好');
  appendProfileChip(['sourceChannel'], readConversationProfileDataValue(profileData, ['sourceChannel']), '#0ea5e9', '来源渠道');
  appendProfileChip(['location'], readConversationProfileDataValue(profileData, ['location']), '#0284c7', '所在地');
  appendProfileChip(['nationality'], readConversationProfileDataValue(profileData, ['nationality']), '#1d4ed8', '国籍');
  appendProfileChip(
    CONVERSATION_FIRST_CONTACT_FIELD_KEYS,
    buildConversationDaysLabel(readConversationFirstContactDateValue(profileData)),
    '#7c3aed',
    '对接天数'
  );
  appendProfileChip(
    ['maritalStatus'],
    buildConversationMappedLabel(profileData.maritalStatus, LEGACY_CONVERSATION_MARITAL_STATUS_LABELS),
    '#ec4899',
    '婚姻状态'
  );
  appendProfileChip(
    ['purchaseStatus', 'purchaseCount'],
    buildConversationPurchaseLabel(profileData),
    '#d97706',
    '购买状态'
  );
  appendProfileChip(
    ['certificationStatus'],
    buildConversationMappedLabel(profileData.certificationStatus, { '1': '已认证', true: '已认证' }, { positiveOnly: true }),
    '#0891b2',
    '是否认证'
  );
  appendProfileChip(['intentNote'], readConversationProfileDataValue(profileData, ['intentNote']), '#8b5cf6', '意向判断');
  appendProfileChip(
    ['transactionAccount'],
    readConversationProfileDataValue(profileData, ['transactionAccount']),
    '#475569',
    '交易账号'
  );
  appendProfileChip(
    ['virtualPlatform'],
    readConversationProfileDataValue(profileData, ['virtualPlatform']),
    '#0f172a',
    '虚拟平台'
  );
  appendProfileChip(['budgetRange'], readConversationProfileDataValue(profileData, ['budgetRange']), '#f97316', '预算区间');
  appendProfileChip(['purchaseAmount'], readConversationProfileDataValue(profileData, ['purchaseAmount']), '#ea580c', '购买金额');
  appendProfileChip(['notes'], readConversationProfileDataValue(profileData, ['notes']), '#64748b', '其他备注');
  appendAdditionalConversationProfileDataChips(
    chips,
    profileData,
    fieldSchemas,
    fieldSchemaColorMap,
    fieldSchemaMap,
    handledProfileFieldKeys,
    preferences
  );
}

function scoreConversationListItemMatch(
  item: ContactProfileListItemV1,
  row: ContactConversationListLookupV1,
  targetUidCandidates: Set<string>
) {
  const targetUid = normalizeConversationListIdentity(item.targetUid);
  const displayName = normalizeConversationListLabel(item.displayName);
  const title = normalizeConversationListLabel(row.title);

  let score = 0;
  if (targetUid && targetUidCandidates.has(targetUid)) {
    score += 100;
  }
  if (title && displayName === title) {
    score += 60;
  }
  if (title && displayName.includes(title)) {
    score += 30;
  }
  return score;
}

function resolveConversationListOption(item: ContactTagSchemaV1['items'][number], value: string) {
  const normalizedValue = value.trim();
  if (!normalizedValue) {
    return undefined;
  }
  return [...(item.options ?? [])]
    .filter((option) => option.isEnabled !== false)
    .sort((left, right) => {
      if (left.sortOrder === right.sortOrder) {
        return left.id.localeCompare(right.id);
      }
      return left.sortOrder - right.sortOrder;
    })
    .find((option) => option.value.trim() === normalizedValue);
}

function buildConversationListDisplayItems(schema: ContactTagSchemaV1) {
  return [...schema.items]
    .filter((item) => item.isEnabled !== false && item.itemType !== 'divider')
    .sort((left, right) => {
      const leftOrder = normalizeConversationListOrder(left.conversationListOrder, left.sortOrder);
      const rightOrder = normalizeConversationListOrder(right.conversationListOrder, right.sortOrder);
      if (leftOrder === rightOrder) {
        if (left.sortOrder === right.sortOrder) {
          return left.id.localeCompare(right.id);
        }
        return left.sortOrder - right.sortOrder;
      }
      return leftOrder - rightOrder;
    });
}

function classifyContactTagServiceError(error: unknown): ContactProfileServiceCompatibilitySnapshot['status'] {
  const message = normalizeCompatibilityErrorMessage(error).toLowerCase();
  if (!message || message.includes('auth_required')) {
    return 'unknown';
  }

  if (
    message.includes('404') ||
    message.includes('not found') ||
    message.includes('not_found') ||
    message.includes('page not found')
  ) {
    return 'incompatible';
  }

  return 'unavailable';
}

export function createContactProfileRuntime(options: ContactProfileRuntimeOptions): ContactProfileRuntime {
  const accountCache = new Map<string, ContactProfileAccountV1>();
  const contactListCache = new Map<string, ContactProfileListResponseV1>();
  const contactDetailCache = new Map<string, ContactProfileDetailV1>();
  const recentlyUpdatedContactDetailCache = new Map<string, number>();
  const recentConversationListMatchCache = new Map<
    string,
    {
      contactId: string;
      detail: ContactProfileDetailV1;
      cachedAt: number;
    }
  >();
  const fieldSchemaCache = new Map<string, ContactProfileFieldSchemaSetV1>();
  const tagSchemaCache = new Map<string, ContactTagSchemaV1>();
  const contactTagValuesCache = new Map<string, ContactTagsResponseV1>();
  const conversationListDecorationCache = new Map<
    string,
    {
      decoration: ContactConversationListDecorationsResponseV1['decorations'][number];
      cachedAt: number;
    }
  >();
  const syncStatusCache = new Map<string, ContactProfileSyncStatusV1>();
  const serviceInfo = options.client.info();
  let serviceCompatibilitySnapshot: ContactProfileServiceCompatibilitySnapshot = {
    serviceName: serviceInfo.serviceName,
    baseUrl: serviceInfo.baseUrl,
    status: 'unknown',
    capabilities: [],
    requiredCapabilities: [...CONTACT_TAG_REQUIRED_CAPABILITIES],
    missingCapabilities: [...CONTACT_TAG_REQUIRED_CAPABILITIES]
  };

  function buildAuthContext(): ContactProfileAuthContext {
    const authSnapshot = options.authRuntime.snapshot();
    const accessToken = options.authRuntime.getAccessToken();

    if (authSnapshot.status !== 'authenticated' || !authSnapshot.userId) {
      throw new Error('auth_required');
    }

    return {
      accessToken,
      deviceId: authSnapshot.deviceId,
      userId: authSnapshot.userId,
      username: authSnapshot.username,
      tenantId: authSnapshot.privateRuntime?.tenantId || authSnapshot.privateRuntime?.customerId
    };
  }

  function resolveTagColorSnapshotUserId() {
    return options.authRuntime.snapshot().userId?.trim() || '';
  }

  function readStoredTagColorSnapshot() {
    const userId = resolveTagColorSnapshotUserId();
    if (!userId || !options.tagColorSnapshotStore) {
      return null;
    }
    try {
      return options.tagColorSnapshotStore.read(userId);
    } catch (error) {
      console.warn('[contact-profile-runtime] read tag color snapshot failed', {
        userId,
        error: error instanceof Error ? error.message : String(error)
      });
      return null;
    }
  }

  function rememberTagColorSnapshot(schema: ContactTagSchemaV1, source: string) {
    const userId = resolveTagColorSnapshotUserId();
    const snapshot = buildContactTagColorSnapshot(schema);
    if (!userId || !snapshot || !options.tagColorSnapshotStore) {
      return;
    }
    void Promise.resolve(options.tagColorSnapshotStore.write(userId, snapshot)).catch((error) => {
      console.warn('[contact-profile-runtime] write tag color snapshot failed', {
        userId,
        source,
        error: error instanceof Error ? error.message : String(error)
      });
    });
  }

  function hydrateTagSchemaColors(schema: ContactTagSchemaV1) {
    return applyContactTagColorSnapshot(schema, readStoredTagColorSnapshot());
  }

  function acceptTagSchema(schema: ContactTagSchemaV1, source: string) {
    const hydrated = hydrateTagSchemaColors(schema);
    rememberTagColorSnapshot(hydrated, source);
    return hydrated;
  }

  function acceptEffectiveSchemas(
    schemas: ContactProfileEffectiveSchemasV1,
    source: string
  ): ContactProfileEffectiveSchemasV1 {
    return {
      ...schemas,
      tagSchema: acceptTagSchema(schemas.tagSchema, source)
    };
  }

  function enqueueCachedDetailBackfill(accountId: string, detail: ContactProfileDetailV1, source: string) {
    const normalizedAccountId = accountId.trim();
    const targetUid = detail.contact.targetUid?.trim();
    if (!normalizedAccountId || !targetUid) {
      return;
    }
    void options.client.createContactProfile(
      normalizedAccountId,
      {
        targetUid,
        displayName: detail.contact.displayName?.trim() || targetUid,
        avatarUrl: detail.contact.avatarUrl,
        avatarAssetId: detail.contact.avatarAssetId,
        profileData: detail.profileData ?? {},
        tagValues: detail.tagValues ?? []
      },
      buildAuthContext(),
      buildCorrelationId('contact-profile-cache-backfill')
    ).then(async (result) => {
      const hydrated: UpdateContactProfileResponseV1 = {
        ...result,
        profile: await options.avatarCacheRuntime.resolveContactProfileDetail(result.profile)
      };
      contactDetailCache.set(`${normalizedAccountId}|${hydrated.profile.contact.id}`, hydrated.profile);
      await options.cacheRuntime.cacheDetail(normalizedAccountId, hydrated.profile);
    }).catch((error) => {
      console.warn('[contact-profile-cache] cached detail backfill failed', {
        source,
        accountId: normalizedAccountId,
        contactId: detail.contact.id,
        error: error instanceof Error ? error.message : String(error)
      });
    });
  }

  function invalidateAccountScopedCache(accountId: string) {
    accountCache.delete(accountId);
    syncStatusCache.delete(accountId);
    for (const key of contactDetailCache.keys()) {
      if (key.startsWith(`${accountId}|`)) {
        contactDetailCache.delete(key);
      }
    }
    for (const key of recentlyUpdatedContactDetailCache.keys()) {
      if (key.startsWith(`${accountId}|`)) {
        recentlyUpdatedContactDetailCache.delete(key);
      }
    }
    for (const key of recentConversationListMatchCache.keys()) {
      if (key.startsWith(`${accountId}|`)) {
        recentConversationListMatchCache.delete(key);
      }
    }
    for (const key of contactListCache.keys()) {
      if (key.startsWith(`${accountId}|`)) {
        contactListCache.delete(key);
      }
    }
    for (const key of contactTagValuesCache.keys()) {
      if (key.startsWith(`${accountId}|`)) {
        contactTagValuesCache.delete(key);
      }
    }
    for (const key of conversationListDecorationCache.keys()) {
      if (key.startsWith(`${accountId}|`)) {
        conversationListDecorationCache.delete(key);
      }
    }
  }

  function evictContactFromAccountScopedCache(accountId: string, contactId: string) {
    contactDetailCache.delete(`${accountId}|${contactId}`);
    recentlyUpdatedContactDetailCache.delete(`${accountId}|${contactId}`);
    for (const [key, value] of recentConversationListMatchCache.entries()) {
      if (key.startsWith(`${accountId}|`) && value.contactId === contactId) {
        recentConversationListMatchCache.delete(key);
      }
    }
    contactTagValuesCache.delete(`${accountId}|${contactId}`);
    for (const key of conversationListDecorationCache.keys()) {
      if (key.startsWith(`${accountId}|`)) {
        conversationListDecorationCache.delete(key);
      }
    }
    for (const [key, value] of contactListCache.entries()) {
      if (!key.startsWith(`${accountId}|`)) {
        continue;
      }

      const items = normalizeContactListItems(value.items);
      const nextItems = items.filter((item) => item.id !== contactId);
      if (nextItems.length === items.length) {
        continue;
      }

      const removedCount = items.length - nextItems.length;
      contactListCache.set(key, {
        ...value,
        items: nextItems,
        total:
          typeof value.total === 'number'
            ? Math.max(nextItems.length, value.total - removedCount)
            : value.total
      });
    }
  }

  function cacheRecentlyUpdatedContactDetail(accountId: string, detail: ContactProfileDetailV1) {
    const contactId = detail.contact.id.trim();
    if (!accountId.trim() || !contactId) {
      return;
    }
    const cacheKey = `${accountId.trim()}|${contactId}`;
    contactDetailCache.set(cacheKey, detail);
    if (Array.isArray(detail.tagValues)) {
      contactTagValuesCache.set(cacheKey, {
        version: detail.tagSchemaVersion,
        values: detail.tagValues
      });
    }
    recentlyUpdatedContactDetailCache.set(cacheKey, Date.now());
  }

  function readRecentlyUpdatedContactDetail(accountId: string, contactId: string) {
    const cacheKey = `${accountId.trim()}|${contactId.trim()}`;
    const updatedAt = recentlyUpdatedContactDetailCache.get(cacheKey);
    if (!updatedAt || Date.now() - updatedAt > CONTACT_PROFILE_RECENT_LOCAL_DETAIL_TTL_MS) {
      recentlyUpdatedContactDetailCache.delete(cacheKey);
      return null;
    }
    return contactDetailCache.get(cacheKey) ?? null;
  }

  function cacheRecentConversationListMatch(
    accountId: string,
    row: ContactConversationListLookupV1,
    contactId: string,
    detail: ContactProfileDetailV1
  ) {
    const normalizedAccountId = accountId.trim();
    const normalizedContactId = contactId.trim();
    if (!normalizedAccountId || !normalizedContactId) {
      return;
    }
    cacheRecentlyUpdatedContactDetail(normalizedAccountId, detail);
    const cachedAt = Date.now();
    for (const key of buildRecentConversationListMatchKeys(normalizedAccountId, row)) {
      recentConversationListMatchCache.set(key, {
        contactId: normalizedContactId,
        detail,
        cachedAt
      });
    }
  }

  function readRecentConversationListMatch(accountId: string, row: ContactConversationListLookupV1) {
    const now = Date.now();
    for (const [key, value] of recentConversationListMatchCache.entries()) {
      if (now - value.cachedAt > CONTACT_PROFILE_RECENT_LOCAL_DETAIL_TTL_MS) {
        recentConversationListMatchCache.delete(key);
      }
    }

    for (const key of buildRecentConversationListMatchKeys(accountId, row)) {
      const cached = recentConversationListMatchCache.get(key);
      if (!cached || now - cached.cachedAt > CONTACT_PROFILE_RECENT_LOCAL_DETAIL_TTL_MS) {
        continue;
      }
      const detail = readRecentlyUpdatedContactDetail(accountId, cached.contactId) ?? cached.detail;
      return {
        matched: detail.contact,
        detail,
        matchSource: 'recent' as const
      };
    }

    return null;
  }

  function markContactTagServiceCapabilitiesReady(snapshot?: ContactTagSchemaV1 | ContactProfileEffectiveSchemasV1) {
    const capabilities = 'capabilities' in (snapshot ?? {})
      ? (snapshot as ContactProfileEffectiveSchemasV1).capabilities
      : CONTACT_TAG_REQUIRED_CAPABILITIES;
    const missingCapabilities = CONTACT_TAG_REQUIRED_CAPABILITIES.filter(
      (capability) => !capabilities.includes(capability)
    );
    serviceCompatibilitySnapshot = {
      serviceName: serviceInfo.serviceName,
      baseUrl: serviceInfo.baseUrl,
      status: missingCapabilities.length ? 'incompatible' : 'ready',
      capabilities: [...capabilities],
      requiredCapabilities: [...CONTACT_TAG_REQUIRED_CAPABILITIES],
      missingCapabilities,
      lastCheckedAt: new Date().toISOString()
    };
    const schema =
      snapshot && 'tagSchema' in snapshot
        ? snapshot.tagSchema
        : snapshot && 'items' in snapshot
          ? snapshot
          : undefined;
    if (schema) {
      const acceptedSchema = acceptTagSchema(schema, 'service-capabilities');
      tagSchemaCache.set('__default__', acceptedSchema);
      if (acceptedSchema.version?.trim()) {
        tagSchemaCache.set(acceptedSchema.version.trim(), acceptedSchema);
      }
      conversationListDecorationCache.clear();
    }
  }

  function markContactTagServiceCapabilitiesFailure(error: unknown) {
    const status = classifyContactTagServiceError(error);
    serviceCompatibilitySnapshot = {
      serviceName: serviceInfo.serviceName,
      baseUrl: serviceInfo.baseUrl,
      status,
      capabilities: [],
      requiredCapabilities: [...CONTACT_TAG_REQUIRED_CAPABILITIES],
      missingCapabilities: [...CONTACT_TAG_REQUIRED_CAPABILITIES],
      lastCheckedAt: new Date().toISOString(),
      lastError: normalizeCompatibilityErrorMessage(error) || undefined
    };
  }

  async function probeContactTagServiceCompatibility(forceRefresh = false) {
    const lastCheckedAt = serviceCompatibilitySnapshot.lastCheckedAt
      ? Date.parse(serviceCompatibilitySnapshot.lastCheckedAt)
      : Number.NaN;
    if (
      !forceRefresh &&
      Number.isFinite(lastCheckedAt) &&
      Date.now() - lastCheckedAt < CONTACT_PROFILE_SERVICE_COMPATIBILITY_TTL_MS
    ) {
      return serviceCompatibilitySnapshot;
    }

    let authContext: ContactProfileAuthContext;
    try {
      authContext = buildAuthContext();
    } catch (error) {
      if (classifyContactTagServiceError(error) === 'unknown') {
        return serviceCompatibilitySnapshot;
      }
      throw error;
    }

    try {
      const schemas = await options.client.getEffectiveSchemas(
        authContext,
        buildCorrelationId('contact-profile-capability-probe')
      );
      markContactTagServiceCapabilitiesReady(acceptEffectiveSchemas(schemas, 'capability-probe'));
      return serviceCompatibilitySnapshot;
    } catch (error) {
      markContactTagServiceCapabilitiesFailure(error);
      return serviceCompatibilitySnapshot;
    }
  }

  async function hydrateContactListResponse(
    response: ContactProfileListResponseV1,
    prefetchAvatarCount: number
  ): Promise<ContactProfileListResponseV1> {
    const items = normalizeContactListItems((response as ContactProfileListResponseV1 & { items?: ContactProfileListItemV1[] | null }).items);
    if (prefetchAvatarCount <= 0 || items.length === 0) {
      return items === response.items
        ? response
        : {
            ...response,
            items
          };
    }

    const hydratedItems = await options.avatarCacheRuntime.resolveContactProfileListItems(items, {
      limit: prefetchAvatarCount
    });
    if (hydratedItems === items && items === response.items) {
      return response;
    }

    let changed = false;
    for (let index = 0; index < hydratedItems.length; index += 1) {
      if (hydratedItems[index] !== items[index]) {
        changed = true;
        break;
      }
    }
    if (!changed) {
      return response;
    }

    return {
      ...response,
      items: hydratedItems
    };
  }

function buildConversationListDecoration(
  conversationId: string,
  rowTitle: string | undefined,
  matchedContactId: string | undefined,
  detail: ContactProfileDetailV1 | null,
  displayItems: ContactTagSchemaV1['items'],
  values: ContactTagsResponseV1 | null | undefined,
  fieldSchemas: ContactProfileFieldSchemaSetV1 | null | undefined,
  fieldSchemaColorMap: Map<string, string>,
  preferences?: ConversationListDecorationPreferences,
  profileDataFallback?: Record<string, unknown> | null
): ContactConversationListDecorationsResponseV1['decorations'][number] {
  const tagValueEntries = Array.isArray(values?.values)
    ? values.values.filter((entry) => entry && typeof entry.itemId === 'string' && entry.itemId.trim())
    : [];
  const valuesByItemId = new Map(tagValueEntries.map((entry) => [entry.itemId.trim(), entry]));
  const chips: ContactConversationListChipV1[] = [];
  const consumedItemIds = new Set<string>();
  const handledProfileFieldKeys = new Set<string>();
  const fieldSchemaMap = buildConversationFieldSchemaMap(fieldSchemas);
  const profileData = resolveConversationProfileData(detail, profileDataFallback);

  const appendProfileChip = (
    profileKeys: string[],
    text: string,
    color?: string,
    label?: string,
    defaultVisible = true
  ) => {
    profileKeys.forEach((fieldKey) => handledProfileFieldKeys.add(fieldKey.trim()));
    if (!resolveContactProfileSummaryFieldVisibility(fieldSchemaMap, preferences, profileKeys, defaultVisible)) {
      return;
    }
    appendConversationListChip(
      chips,
      text,
      resolveConversationFieldSchemaColor(fieldSchemaColorMap, profileKeys, color),
      label
    );
  };

  const appendMappedTagOrProfileChips = (
    tagKey: string,
    profileKeys: string[],
    color?: string,
    label?: string
  ) => {
    profileKeys.forEach((fieldKey) => handledProfileFieldKeys.add(fieldKey.trim()));
    const matchedItem = displayItems.find((item) => item.key.trim() === tagKey);
    const valueEntry = matchedItem ? valuesByItemId.get(matchedItem.id.trim()) : undefined;
    if (matchedItem) {
      if (!resolveContactProfileSummaryTagVisibility(preferences, matchedItem, true)) {
        consumedItemIds.add(matchedItem.id.trim());
        return;
      }
      if (valueEntry) {
        const renderedChips = buildConversationListItemValueChips(matchedItem, valueEntry);
        if (renderedChips.length > 0) {
          appendRenderedConversationListChips(chips, renderedChips);
          consumedItemIds.add(matchedItem.id.trim());
          return;
        }
      }
      return;
    }
    appendProfileChip(profileKeys, readConversationProfileDataValue(profileData, profileKeys), color, label);
  };

  appendProfileChip(['language'], resolveConversationLanguageLabel(profileData.language), '#2563eb', '语种');
  appendProfileChip(['name'], resolveConversationProjectedName(detail, profileDataFallback), '#22c55e', '姓名');
  appendProfileChip(['age'], readConversationProfileDataValue(profileData, ['age']), '#84cc16', '年龄');
  appendProfileChip(['income'], readConversationProfileDataValue(profileData, ['income']), '#f97316', '收入');
  appendProfileChip(['profession'], readConversationProfileDataValue(profileData, ['profession']), '#64748b', '职业');
  appendProfileChip(['interests'], readConversationProfileDataValue(profileData, ['interests']), '#334155', '爱好');
  appendMappedTagOrProfileChips('sourceChannel', ['sourceChannel'], '#0ea5e9', '来源渠道');
  appendMappedTagOrProfileChips('location', ['location'], '#0284c7', '所在地');
  appendProfileChip(['nationality'], readConversationProfileDataValue(profileData, ['nationality']), '#1d4ed8', '国籍');
  appendProfileChip(
    CONVERSATION_FIRST_CONTACT_FIELD_KEYS,
    buildConversationDaysLabel(readConversationFirstContactDateValue(profileData)),
    '#7c3aed',
    '对接天数'
  );
  appendProfileChip(
    ['maritalStatus'],
    buildConversationMappedLabel(
      profileData.maritalStatus,
      LEGACY_CONVERSATION_MARITAL_STATUS_LABELS
    ),
    '#ec4899',
    '婚姻状态'
  );
  appendProfileChip(
    ['purchaseStatus', 'purchaseCount'],
    buildConversationPurchaseLabel(profileData),
    '#d97706',
    '购买状态'
  );
  appendProfileChip(
    ['certificationStatus'],
    buildConversationMappedLabel(
      profileData.certificationStatus,
      {
        '1': '已认证',
        true: '已认证'
      },
      { positiveOnly: true }
    ),
    '#0891b2',
    '是否认证'
  );
  appendMappedTagOrProfileChips('intentNote', ['intentNote'], '#8b5cf6', '意向判断');
  appendProfileChip(['transactionAccount'], readConversationProfileDataValue(profileData, ['transactionAccount']), '#475569', '交易账号');
  appendProfileChip(['virtualPlatform'], readConversationProfileDataValue(profileData, ['virtualPlatform']), '#0f172a', '虚拟平台');
  appendMappedTagOrProfileChips('budgetRange', ['budgetRange'], '#f97316', '预算区间');
  appendMappedTagOrProfileChips('purchaseAmount', ['purchaseAmount'], '#ea580c', '购买金额');
  appendProfileChip(
    ['notes'],
    readConversationProfileDataValue(profileData, ['notes']),
    '#64748b',
    '其他备注'
  );
  appendAdditionalConversationProfileDataChips(
    chips,
    profileData,
    fieldSchemas,
    fieldSchemaColorMap,
    fieldSchemaMap,
    handledProfileFieldKeys,
    preferences
  );

  for (const item of displayItems) {
    if (consumedItemIds.has(item.id.trim())) {
      continue;
    }
    if (!resolveContactProfileSummaryTagVisibility(preferences, item, true)) {
      continue;
    }
    const valueEntry = valuesByItemId.get(item.id.trim());
    if (!valueEntry) {
      continue;
    }
    appendRenderedConversationListChips(chips, buildConversationListItemValueChips(item, valueEntry));
  }

  return {
    conversationId,
    matchedContactId,
    chips
  };
}

function buildCachedConversationContactTags(
  detail: ContactProfileDetailV1 | null,
  matchedContact: ContactProfileListItemV1 | null
): ContactTagsResponseV1 | null {
  if (!detail && !matchedContact) {
    return null;
  }

  const values =
    Array.isArray(detail?.tagValues)
      ? detail.tagValues
      : Array.isArray(matchedContact?.tagSummary)
        ? matchedContact.tagSummary
        : [];

  return {
    version: detail?.tagSchemaVersion,
    values
  };
}

function buildCachedConversationListDecoration(
  conversationId: string,
  rowTitle: string | undefined,
  match: ConversationListMatchedContactContext,
  fieldSchemas: ContactProfileFieldSchemaSetV1 | null | undefined,
  fieldSchemaColorMap: Map<string, string>,
  preferences?: ConversationListDecorationPreferences
): ContactConversationListDecorationsResponseV1['decorations'][number] {
  const chips: ContactConversationListChipV1[] = [];
  appendConversationProfileDataChips(
    chips,
    match.detail,
    rowTitle,
    fieldSchemas,
    fieldSchemaColorMap,
    preferences,
    match.matched?.profileSummary
  );

  return {
    conversationId,
    matchedContactId: match.matched?.id,
    chips
  };
}

async function resolveConversationListMatchedContactContext(
  runtime: ContactProfileRuntime,
  accountId: string,
  row: ContactConversationListLookupV1,
  context: ConversationListDecorationResolveContext,
  preferCachedDetail = true
): Promise<ConversationListMatchedContactContext> {
  const recentMatch = runtime.readRecentConversationListMatch?.(accountId, row);
  if (recentMatch) {
    return recentMatch;
  }

  const match = await runtime.findCachedMatch({
    accountId,
    peerId: normalizeConversationListIdentity(row.peerId) || row.peerId,
    conversationId: normalizeConversationListIdentity(row.conversationId) || row.conversationId,
    title: row.title,
    preferCachedDetail
  });
  let matchedContact = match.matched;
  let matchedDetail = match.detail;
  let matchSource: ConversationListMatchedContactContext['matchSource'] = matchedContact ? 'cache' : 'none';

  if (!matchedContact) {
    const targetUidCandidates = buildConversationListTargetUidCandidates(row);
    const candidateItems = new Map<string, ContactProfileListItemV1>();
    const requestArgs: ContactProfileListRequestV1[] = [];
    const normalizedTitle = row.title?.trim();

    requestArgs.push({
      accountId,
      page: 1,
      pageSize: 100,
      prefetchAvatarCount: 0
    });
    if (normalizedTitle && (context.keywordLookupBudgetRemaining ?? 1) > 0) {
      if (typeof context.keywordLookupBudgetRemaining === 'number') {
        context.keywordLookupBudgetRemaining -= 1;
      }
      requestArgs.push({
        accountId,
        keyword: normalizedTitle,
        page: 1,
        pageSize: 20,
        prefetchAvatarCount: 0
      });
    }

    for (const request of requestArgs) {
      const requestKey = buildListCacheKey(request);
      let pendingResponse = context.listResponseCache.get(requestKey);
      if (!pendingResponse) {
        pendingResponse = runtime.listContacts(request).catch(() => null);
        context.listResponseCache.set(requestKey, pendingResponse);
      }
      const response = await pendingResponse;
      if (!response) {
        continue;
      }
      for (const item of normalizeContactListItems(response.items)) {
        if (!candidateItems.has(item.id)) {
          candidateItems.set(item.id, item);
        }
      }

      let bestItem: ContactProfileListItemV1 | null = null;
      let bestScore = 0;
      for (const item of candidateItems.values()) {
        const score = scoreConversationListItemMatch(item, row, targetUidCandidates);
        if (score > bestScore) {
          bestScore = score;
          bestItem = item;
        }
      }
      if (bestItem && bestScore > 0) {
        matchedContact = bestItem;
        matchSource = 'live';
        break;
      }
    }
  }

  if (!matchedContact) {
    return {
      matched: null,
      detail: null,
      matchSource: 'none'
    };
  }

  if (!matchedDetail || matchedDetail.contact?.id !== matchedContact.id) {
    let pendingDetail = context.detailCache.get(matchedContact.id);
    if (!pendingDetail) {
      pendingDetail = runtime.getContactProfile(accountId, matchedContact.id).catch(() => null);
      context.detailCache.set(matchedContact.id, pendingDetail);
    }
    const hasSummaryFallback = Boolean(
      matchedContact.profileSummary && Object.keys(matchedContact.profileSummary).length > 0
    ) || (Array.isArray(matchedContact.tagSummary) && matchedContact.tagSummary.length > 0);
    if (preferCachedDetail && hasSummaryFallback) {
      void pendingDetail.catch((error) => {
        console.warn('[contact-profile-runtime] conversation detail background refresh failed', {
          accountId,
          contactId: matchedContact.id,
          conversationId: row.conversationId,
          error: error instanceof Error ? error.message : String(error)
        });
      });
    } else {
      matchedDetail = await pendingDetail;
    }
  }

  return {
    matched: matchedContact,
    detail: matchedDetail,
    matchSource
  };
}

  async function resolveConversationListDecorationForRow(
    accountId: string,
    row: ContactConversationListLookupV1,
    displayItems: ContactTagSchemaV1['items'],
    context: ConversationListDecorationResolveContext,
    fieldSchemas: ContactProfileFieldSchemaSetV1 | null | undefined,
    fieldSchemaColorMap: Map<string, string>,
    schemaColorSignature: string,
    preferences?: ConversationListDecorationPreferences,
    options?: ConversationListDecorationResolveOptions
  ): Promise<ConversationListDecorationResolveResult> {
    const cacheKey = [
      buildConversationListDecorationKey(accountId, row),
      schemaColorSignature,
      serializeConversationListDecorationPreferences(preferences)
    ].join('|summary:');
    if (!options?.bypassCache) {
      const cached = conversationListDecorationCache.get(cacheKey);
      if (cached && Date.now() - cached.cachedAt < CONTACT_CONVERSATION_LIST_CACHE_TTL_MS) {
        return { decoration: cached.decoration };
      }
    }

    const { matched: matchedContact, detail: matchedDetail } = await resolveConversationListMatchedContactContext(
      runtime,
      accountId,
      row,
      context,
      options?.bypassCache !== true
    );

    if (!matchedContact) {
      const emptyDecoration = {
        conversationId: row.conversationId,
        chips: []
      };
      conversationListDecorationCache.set(cacheKey, {
        decoration: emptyDecoration,
        cachedAt: Date.now()
      });
      return { decoration: emptyDecoration };
    }

    if (displayItems.length === 0) {
      const decoration = buildConversationListDecoration(
        row.conversationId,
        row.title,
        matchedContact.id,
        matchedDetail,
        displayItems,
        { values: [] },
        fieldSchemas,
        fieldSchemaColorMap,
        preferences,
        matchedContact.profileSummary
      );
      conversationListDecorationCache.set(cacheKey, {
        decoration,
        cachedAt: Date.now()
      });
      return { decoration };
    }

    let pendingValues = context.tagValuesCache.get(matchedContact.id);
    const cachedMemoryValues = runtime.readCachedContactTags(accountId, matchedContact.id);
    const cachedValues = cachedMemoryValues
      ?? (!options?.bypassCache ? buildCachedConversationContactTags(matchedDetail, matchedContact) : null);
    if (cachedValues) {
      if (!pendingValues) {
        pendingValues = runtime.getContactTags(accountId, matchedContact.id);
        context.tagValuesCache.set(matchedContact.id, pendingValues);
      }
      void pendingValues.catch((error) => {
        console.warn('[contact-profile-runtime] conversation decoration tag values background refresh failed', {
          accountId,
          contactId: matchedContact.id,
          conversationId: row.conversationId,
          error: error instanceof Error ? error.message : String(error)
        });
      });
      const decoration = buildConversationListDecoration(
        row.conversationId,
        row.title,
        matchedContact.id,
        matchedDetail,
        displayItems,
        cachedValues,
        fieldSchemas,
        fieldSchemaColorMap,
        preferences,
        matchedContact.profileSummary
      );
      if (cachedMemoryValues) {
        conversationListDecorationCache.set(cacheKey, {
          decoration,
          cachedAt: Date.now()
        });
        return { decoration };
      }
      return {
        decoration,
        stale: true
      };
    }

    if (!pendingValues) {
      pendingValues = runtime.getContactTags(accountId, matchedContact.id);
      context.tagValuesCache.set(matchedContact.id, pendingValues);
    }
    const values = await pendingValues.catch((error) => {
      console.warn('[contact-profile-runtime] conversation decoration tag values fallback', {
        accountId,
        contactId: matchedContact.id,
        conversationId: row.conversationId,
        error: error instanceof Error ? error.message : String(error)
      });
      return {
        version: '',
        values: []
      };
    });
    const decoration = buildConversationListDecoration(
      row.conversationId,
      row.title,
      matchedContact.id,
      matchedDetail,
      displayItems,
      values,
      fieldSchemas,
      fieldSchemaColorMap,
      preferences,
      matchedContact.profileSummary
    );
    conversationListDecorationCache.set(cacheKey, {
      decoration,
      cachedAt: Date.now()
    });
    return { decoration };
  }

  async function resolveConversationListLegacyFallbackDecorations(
    accountId: string,
    rows: ContactConversationListLookupV1[],
    fieldSchemas: ContactProfileFieldSchemaSetV1 | null | undefined,
    fieldSchemaColorMap: Map<string, string>,
    preferences?: ConversationListDecorationPreferences
  ) {
    const decorations: ContactConversationListDecorationsResponseV1['decorations'] = [];
    for (const row of rows) {
      const match = await runtime.findCachedMatch({
        accountId,
        peerId: normalizeConversationListIdentity(row.peerId) || row.peerId,
        conversationId: normalizeConversationListIdentity(row.conversationId) || row.conversationId,
        title: row.title
      });
      decorations.push(buildCachedConversationListDecoration(
        row.conversationId,
        row.title,
        match,
        fieldSchemas,
        fieldSchemaColorMap,
        preferences
      ));
    }
    return { decorations };
  }

  const runtime: ContactProfileRuntime = {
    async upsertAccountSnapshot(accountId, payload) {
      const cacheKey = accountId.trim();
      const result = await options.client.upsertAccountSnapshot(
        cacheKey,
        payload,
        buildAuthContext(),
        buildCorrelationId('contact-profile-account-snapshot')
      );
      const hydrated = await options.avatarCacheRuntime.resolveContactProfileAccount(result);
      accountCache.set(cacheKey, hydrated);
      return hydrated;
    },
    async importContactSnapshot(accountId, payload) {
      const normalizedAccountId = accountId.trim();
      const result = await options.client.importContactSnapshot(
        normalizedAccountId,
        payload,
        buildAuthContext(),
        buildCorrelationId('contact-profile-import-snapshot')
      );
      invalidateAccountScopedCache(normalizedAccountId);
      return result;
    },
    async getAccount(accountId) {
      const cacheKey = accountId.trim();
      const cached = accountCache.get(cacheKey);
      if (cached) {
        return cached;
      }

      const result = await options.client.getAccount(
        cacheKey,
        buildAuthContext(),
        buildCorrelationId('contact-profile-account')
      );
      const hydrated = await options.avatarCacheRuntime.resolveContactProfileAccount(result);
      accountCache.set(cacheKey, hydrated);
      return hydrated;
    },
    async listContacts(args) {
      const normalizedArgs: ContactProfileListRequestV1 = {
        accountId: args.accountId.trim(),
        keyword: args.keyword?.trim() || undefined,
        page: args.page ?? 1,
        pageSize: args.pageSize ?? 20
      };
      const cacheKey = buildListCacheKey(normalizedArgs);
      const prefetchAvatarCount = normalizeAvatarPrefetchCount(normalizedArgs);
      const cached = contactListCache.get(cacheKey);
      try {
        const result = await options.client.listContacts(
          normalizedArgs,
          buildAuthContext(),
          buildCorrelationId('contact-profile-list')
        );
        const account = await options.avatarCacheRuntime.resolveContactProfileAccount(result.account);
        const items = normalizeContactListItems((result as ContactProfileListResponseV1 & { items?: ContactProfileListItemV1[] | null }).items);
        const initial: ContactProfileListResponseV1 = {
          ...result,
          account,
          items
        };
        const hydrated = await hydrateContactListResponse(initial, prefetchAvatarCount);
        contactListCache.set(cacheKey, hydrated);
        accountCache.set(normalizedArgs.accountId, account);
        void options.cacheRuntime.cacheListItems(normalizedArgs.accountId, hydrated.items).catch((error) => {
          console.warn('[contact-profile-cache] cache list items failed', {
            accountId: normalizedArgs.accountId,
            error: error instanceof Error ? error.message : String(error)
          });
        });
        return hydrated;
      } catch (error) {
        if (!cached || !shouldUseContactProfileCacheFallback(error)) {
          throw error;
        }

        const hydratedCached = await hydrateContactListResponse(cached, prefetchAvatarCount);
        if (hydratedCached !== cached) {
          contactListCache.set(cacheKey, hydratedCached);
        }
        console.warn('[contact-profile-runtime] list contacts fallback to cache', {
          accountId: normalizedArgs.accountId,
          keyword: normalizedArgs.keyword,
          error: error instanceof Error ? error.message : String(error)
        });
        return hydratedCached;
      }
    },
    async getContactProfile(accountId, contactId) {
      const normalizedAccountId = accountId.trim();
      const normalizedContactId = contactId.trim();
      const cacheKey = `${normalizedAccountId}|${normalizedContactId}`;
      const cached = contactDetailCache.get(cacheKey);
      try {
        const result = await options.client.getContactProfile(
          normalizedAccountId,
          normalizedContactId,
          buildAuthContext(),
          buildCorrelationId('contact-profile-detail')
        );
        const hydrated = await options.avatarCacheRuntime.resolveContactProfileDetail(result);
        contactDetailCache.set(cacheKey, hydrated);
        void options.cacheRuntime.cacheDetail(normalizedAccountId, hydrated).catch((error) => {
          console.warn('[contact-profile-cache] cache detail failed', {
            accountId: normalizedAccountId,
            contactId: normalizedContactId,
            error: error instanceof Error ? error.message : String(error)
          });
        });
        return hydrated;
      } catch (error) {
        if (cached && isContactProfileNotFoundError(error)) {
          enqueueCachedDetailBackfill(normalizedAccountId, cached, 'get-contact-profile');
          console.warn('[contact-profile-runtime] detail restored from local cache and queued for backfill', {
            accountId: normalizedAccountId,
            contactId: normalizedContactId
          });
          return cached;
        }
        if (!cached || !shouldUseContactProfileCacheFallback(error)) {
          evictContactFromAccountScopedCache(normalizedAccountId, normalizedContactId);
          try {
            await options.cacheRuntime.deleteContact(normalizedAccountId, normalizedContactId);
          } catch (cacheError) {
            console.warn('[contact-profile-cache] delete stale detail failed', {
              accountId: normalizedAccountId,
              contactId: normalizedContactId,
              error: cacheError instanceof Error ? cacheError.message : String(cacheError)
            });
          }
          throw error;
        }

        console.warn('[contact-profile-runtime] detail fallback to cache', {
          accountId: normalizedAccountId,
          contactId: normalizedContactId,
          error: error instanceof Error ? error.message : String(error)
        });
        return cached;
      }
    },
    async createContactProfile(accountId, payload) {
      const normalizedAccountId = accountId.trim();
      const result = await options.client.createContactProfile(
        normalizedAccountId,
        payload,
        buildAuthContext(),
        buildCorrelationId('contact-profile-create')
      );

      const hydrated: UpdateContactProfileResponseV1 = {
        ...result,
        profile: await options.avatarCacheRuntime.resolveContactProfileDetail(result.profile)
      };

      invalidateAccountScopedCache(normalizedAccountId);
      cacheRecentlyUpdatedContactDetail(normalizedAccountId, hydrated.profile);
      void options.cacheRuntime.cacheDetail(normalizedAccountId, hydrated.profile).catch((error) => {
        console.warn('[contact-profile-cache] cache created detail failed', {
          accountId: normalizedAccountId,
          contactId: hydrated.profile.contact.id,
          error: error instanceof Error ? error.message : String(error)
        });
      });
      return hydrated;
    },
    async patchContactProfile(accountId, contactId, payload) {
      const normalizedAccountId = accountId.trim();
      const normalizedContactId = contactId.trim();
      const result = await options.client.patchContactProfile(
        normalizedAccountId,
        normalizedContactId,
        payload,
        buildAuthContext(),
        buildCorrelationId('contact-profile-patch-profile')
      );
      const hydrated: UpdateContactProfileResponseV1 = {
        ...result,
        profile: await options.avatarCacheRuntime.resolveContactProfileDetail(result.profile)
      };

      invalidateAccountScopedCache(normalizedAccountId);
      cacheRecentlyUpdatedContactDetail(normalizedAccountId, hydrated.profile);
      void options.cacheRuntime.cacheDetail(normalizedAccountId, hydrated.profile).catch((error) => {
        console.warn('[contact-profile-cache] cache updated detail failed', {
          accountId: normalizedAccountId,
          contactId: normalizedContactId,
          error: error instanceof Error ? error.message : String(error)
        });
      });
      return hydrated;
    },
    async getEffectiveSchemas() {
      const result = await options.client.getEffectiveSchemas(
        buildAuthContext(),
        buildCorrelationId('contact-profile-effective-schemas')
      ).catch((error) => {
        markContactTagServiceCapabilitiesFailure(error);
        throw error;
      });
      const accepted = acceptEffectiveSchemas(result, 'effective-schemas');
      fieldSchemaCache.set('__default__', accepted.fieldSchema);
      tagSchemaCache.set('__default__', accepted.tagSchema);
      markContactTagServiceCapabilitiesReady(accepted);
      return accepted;
    },
    async getFieldSchemas(version) {
      const cacheKey = version?.trim() || '__default__';
      const cached = fieldSchemaCache.get(cacheKey);
      if (cached) {
        return cached;
      }

      const result = await options.client.getFieldSchemas(
        version,
        buildAuthContext(),
        buildCorrelationId('contact-profile-field-schema')
      );
      fieldSchemaCache.set(cacheKey, result);
      return result;
    },
    async upsertFieldSchemas(payload) {
      const result = await options.client.upsertFieldSchemas(
        payload,
        buildAuthContext(),
        buildCorrelationId('contact-profile-field-schema-upsert')
      );
      fieldSchemaCache.clear();
      conversationListDecorationCache.clear();
      const resultCacheKey = result.version?.trim() || '__default__';
      fieldSchemaCache.set(resultCacheKey, result);
      return result;
    },
    async getTagSchema(version) {
      const cacheKey = version?.trim() || '__default__';
      const cached = tagSchemaCache.get(cacheKey);
      if (cached) {
        return cached;
      }

      const result = await options.client.getTagSchema(
        version,
        buildAuthContext(),
        buildCorrelationId('contact-tag-schema')
      ).catch((error) => {
        markContactTagServiceCapabilitiesFailure(error);
        throw error;
      });
      const accepted = acceptTagSchema(result, 'tag-schema-get');
      markContactTagServiceCapabilitiesReady(accepted);
      tagSchemaCache.set(cacheKey, accepted);
      return accepted;
    },
    async upsertTagSchema(payload) {
      const result = await options.client.upsertTagSchema(
        payload,
        buildAuthContext(),
        buildCorrelationId('contact-tag-schema-upsert')
      );
      assertTagSchemaColorsPersisted(payload, result);
      const accepted = acceptTagSchema(result, 'tag-schema-upsert');
      tagSchemaCache.clear();
      contactTagValuesCache.clear();
      conversationListDecorationCache.clear();
      markContactTagServiceCapabilitiesReady(accepted);
      return accepted;
    },
    async getContactTags(accountId, contactId) {
      const normalizedAccountId = accountId.trim();
      const normalizedContactId = contactId.trim();
      const cacheKey = `${normalizedAccountId}|${normalizedContactId}`;
      const cached = contactTagValuesCache.get(cacheKey);
      if (cached) {
        return cached;
      }

      const result = await options.client.getContactTags(
        normalizedAccountId,
        normalizedContactId,
        buildAuthContext(),
        buildCorrelationId('contact-tags')
      ).catch((error) => {
        markContactTagServiceCapabilitiesFailure(error);
        throw error;
      });
      markContactTagServiceCapabilitiesReady();
      contactTagValuesCache.set(cacheKey, result);
      return result;
    },
    readCachedContactTags(accountId, contactId) {
      return contactTagValuesCache.get(`${accountId.trim()}|${contactId.trim()}`) ?? null;
    },
    async patchContactTags(accountId, contactId, payload) {
      const normalizedAccountId = accountId.trim();
      const normalizedContactId = contactId.trim();
      const cacheKey = `${normalizedAccountId}|${normalizedContactId}`;
      const result = await options.client.patchContactTags(
        normalizedAccountId,
        normalizedContactId,
        payload,
        buildAuthContext(),
        buildCorrelationId('contact-tags-patch')
      ).catch((error) => {
        markContactTagServiceCapabilitiesFailure(error);
        throw error;
      });
      markContactTagServiceCapabilitiesReady();
      assertContactTagValueColorsPersisted(payload, result);
      contactTagValuesCache.set(cacheKey, result);
      const cachedDetail = contactDetailCache.get(cacheKey);
      if (cachedDetail) {
        const nextValues = Array.isArray(result.values) ? result.values : [];
        const nextDetail: ContactProfileDetailV1 = {
          ...cachedDetail,
          contact: {
            ...cachedDetail.contact,
            tagSummary: nextValues
          },
          tagSchemaVersion: result.version ?? cachedDetail.tagSchemaVersion,
          tagValues: nextValues
        };
        contactDetailCache.set(cacheKey, nextDetail);
        void options.cacheRuntime.cacheDetail(normalizedAccountId, nextDetail).catch((error) => {
          console.warn('[contact-profile-cache] cache updated tags detail failed', {
            accountId: normalizedAccountId,
            contactId: normalizedContactId,
            error: error instanceof Error ? error.message : String(error)
          });
        });
      } else {
        try {
          await options.cacheRuntime.deleteContact(normalizedAccountId, normalizedContactId);
        } catch (error) {
          console.warn('[contact-profile-cache] delete stale detail after tag patch failed', {
            accountId: normalizedAccountId,
            contactId: normalizedContactId,
            error: error instanceof Error ? error.message : String(error)
          });
        }
      }
      for (const key of conversationListDecorationCache.keys()) {
        if (key.startsWith(`${normalizedAccountId}|`)) {
          conversationListDecorationCache.delete(key);
        }
      }
      return result;
    },
    async resolveConversationListDecorations(accountId, rows, preferences, options) {
      const normalizedAccountId = accountId.trim();
      const normalizedRows = normalizeConversationListLookupRows(rows);
      if (!normalizedAccountId || normalizedRows.length === 0) {
        return { decorations: [] };
      }

      const fieldSchemas = await runtime.getFieldSchemas().catch(() => null);
      const fieldSchemaColorMap = buildConversationFieldSchemaColorMap(fieldSchemas);

      let schema: ContactTagSchemaV1;
      try {
        schema = await runtime.getTagSchema();
      } catch {
        return resolveConversationListLegacyFallbackDecorations(
          normalizedAccountId,
          normalizedRows,
          fieldSchemas,
          fieldSchemaColorMap,
          preferences
        );
      }
      const displayItems = buildConversationListDisplayItems(schema);
      const schemaColorSignature = buildContactTagSchemaColorSignature(schema);

      const context: ConversationListDecorationResolveContext = {
        listResponseCache: new Map(),
        tagValuesCache: new Map(),
        detailCache: new Map(),
        keywordLookupBudgetRemaining: options?.bypassCache ? 24 : 12
      };
      const results = await Promise.all(
        normalizedRows.map(async (row) => {
          try {
            return await resolveConversationListDecorationForRow(
              normalizedAccountId,
              row,
              displayItems,
              context,
              fieldSchemas,
              fieldSchemaColorMap,
              schemaColorSignature,
              preferences,
              options
            );
          } catch (error) {
            console.warn('[contact-profile-runtime] conversation decoration row skipped', {
              accountId: normalizedAccountId,
              conversationId: row.conversationId,
              peerId: row.peerId,
              error: error instanceof Error ? error.message : String(error)
            });
            return {
              decoration: {
                conversationId: row.conversationId,
                chips: []
              }
            };
          }
        })
      );
      const decorations = results.map((result) => result.decoration);
      return {
        decorations,
        stale: results.some((result) => result.stale)
      };
    },
    rememberConversationListMatch(accountId, row, contactId, detail) {
      const normalizedRows = normalizeConversationListLookupRows([row]);
      const normalizedRow = normalizedRows[0] ?? {
        conversationId: row.conversationId?.trim() || contactId,
        peerId: row.peerId?.trim() || undefined,
        title: row.title?.trim() || undefined
      };
      cacheRecentConversationListMatch(accountId, normalizedRow, contactId, detail);
    },
    readRecentConversationListMatch(accountId, row) {
      return readRecentConversationListMatch(accountId, row);
    },
    async getSyncStatus(accountId) {
      const normalizedAccountId = accountId.trim();
      const result = await options.client.getSyncStatus(
        normalizedAccountId,
        buildAuthContext(),
        buildCorrelationId('contact-profile-sync-status')
      );
      if (didSyncStatusChange(syncStatusCache.get(normalizedAccountId), result)) {
        invalidateAccountScopedCache(normalizedAccountId);
      }
      syncStatusCache.set(normalizedAccountId, result);
      return result;
    },
    async getSummaryVisibilityPreference() {
      return options.client.getSummaryVisibilityPreference(
        buildAuthContext(),
        buildCorrelationId('contact-profile-summary-visibility')
      );
    },
    async upsertSummaryVisibilityPreference(payload) {
      const result = await options.client.upsertSummaryVisibilityPreference(
        {
          summaryVisibilityOverrides: normalizeContactProfileSummaryVisibilityOverrides(payload.summaryVisibilityOverrides)
        },
        buildAuthContext(),
        buildCorrelationId('contact-profile-summary-visibility-upsert')
      );
      conversationListDecorationCache.clear();
      return result;
    },
    async findCachedMatch(args) {
      const normalizedAccountId = args.accountId.trim();
      const cached = await options.cacheRuntime.findCachedMatch(args);
      if (!cached.matched) {
        return {
          ...cached,
          matched: null,
          detail: null
        };
      }

      const cachedContactId = cached.detail?.contact.id ?? cached.matched.id;
      const recentLocalDetail = readRecentlyUpdatedContactDetail(normalizedAccountId, cachedContactId);
      if (recentLocalDetail || args.preferCachedDetail) {
        const memoryDetail = contactDetailCache.get(`${normalizedAccountId}|${cachedContactId}`);
        const detail = recentLocalDetail ?? memoryDetail ?? cached.detail;
        const matched =
          (
            await options.avatarCacheRuntime.resolveContactProfileListItems([detail?.contact ?? cached.matched], {
              start: 0,
              limit: 1
            })
          )[0] ?? detail?.contact ?? cached.matched;

        if (detail) {
          contactDetailCache.set(`${normalizedAccountId}|${detail.contact.id}`, detail);
        }

        return {
          ...cached,
          matched,
          detail
        };
      }
      try {
        const result = await options.client.getContactProfile(
          normalizedAccountId,
          cachedContactId,
          buildAuthContext(),
          buildCorrelationId('contact-profile-validate-cached-match')
        );
        const detail = await options.avatarCacheRuntime.resolveContactProfileDetail(result);
        const matched =
          (
            await options.avatarCacheRuntime.resolveContactProfileListItems([detail.contact], {
              start: 0,
              limit: 1
            })
          )[0] ?? detail.contact;

        contactDetailCache.set(`${normalizedAccountId}|${detail.contact.id}`, detail);
        void options.cacheRuntime.cacheDetail(normalizedAccountId, detail).catch((error) => {
          console.warn('[contact-profile-cache] refresh cached match detail failed', {
            accountId: normalizedAccountId,
            contactId: detail.contact.id,
            error: error instanceof Error ? error.message : String(error)
          });
        });

        return {
          ...cached,
          matched,
          detail
        };
      } catch (error) {
        if (isContactProfileNotFoundError(error) && cached.detail) {
          const detail = await options.avatarCacheRuntime.resolveContactProfileDetail(cached.detail);
          const matched =
            (
              await options.avatarCacheRuntime.resolveContactProfileListItems([detail.contact], {
                start: 0,
                limit: 1
              })
            )[0] ?? detail.contact;
          contactDetailCache.set(`${normalizedAccountId}|${detail.contact.id}`, detail);
          enqueueCachedDetailBackfill(normalizedAccountId, detail, 'cached-match');
          console.warn('[contact-profile-runtime] cached match queued for server backfill', {
            accountId: normalizedAccountId,
            contactId: detail.contact.id
          });
          return {
            ...cached,
            matched,
            detail
          };
        }
        if (!shouldUseContactProfileCacheFallback(error)) {
          evictContactFromAccountScopedCache(normalizedAccountId, cachedContactId);
          try {
            await options.cacheRuntime.deleteContact(normalizedAccountId, cachedContactId);
          } catch (cacheError) {
            console.warn('[contact-profile-cache] delete stale cached match failed', {
              accountId: normalizedAccountId,
              contactId: cachedContactId,
              error: cacheError instanceof Error ? cacheError.message : String(cacheError)
            });
          }
          return {
            matched: null,
            detail: null
          };
        }

        const matched =
          (
            await options.avatarCacheRuntime.resolveContactProfileListItems([cached.matched], {
              start: 0,
              limit: 1
            })
          )[0] ?? cached.matched;
        const detail = cached.detail
          ? await options.avatarCacheRuntime.resolveContactProfileDetail(cached.detail)
          : null;

        if (detail) {
          contactDetailCache.set(`${normalizedAccountId}|${detail.contact.id}`, detail);
        }

        console.warn('[contact-profile-runtime] cached match fallback to cache', {
          accountId: normalizedAccountId,
          contactId: cachedContactId,
          error: error instanceof Error ? error.message : String(error)
        });

        return {
          ...cached,
          matched,
          detail
        };
      }
    },
    async resolveObservedConversation(args) {
      const normalizedAccountId = args.accountId.trim();
      if (!normalizedAccountId) {
        return {
          matched: null,
          detail: null,
          matchSource: 'none'
        };
      }

      const normalizedRows = normalizeConversationListLookupRows([
        {
          conversationId: args.conversationId ?? args.peerId ?? args.title ?? '',
          peerId: args.peerId,
          title: args.title
        }
      ]);
      const row = normalizedRows[0];
      if (!row) {
        return {
          matched: null,
          detail: null,
          matchSource: 'none'
        };
      }

      const context: ConversationListDecorationResolveContext = {
        listResponseCache: new Map(),
        tagValuesCache: new Map(),
        detailCache: new Map()
      };
      const resolved = await resolveConversationListMatchedContactContext(runtime, normalizedAccountId, row, context);
      return {
        matched: resolved.matched,
        detail: resolved.detail,
        matchSource:
          resolved.matchSource === 'recent'
            ? 'cache'
            : resolved.matchSource ?? (resolved.matched ? 'cache' : 'none')
      };
    },
    async hydrateListItems(items, request) {
      const visibleStart = Math.max(0, Math.floor(request?.visibleStart ?? 0));
      const visibleCount = Math.max(0, Math.floor(request?.visibleCount ?? items.length));
      if (items.length === 0 || visibleCount === 0) {
        return items;
      }

      return options.avatarCacheRuntime.resolveContactProfileListItems(items, {
        start: visibleStart,
        limit: visibleCount
      });
    },
    async getServiceCompatibilitySnapshot(request) {
      return probeContactTagServiceCompatibility(Boolean(request?.forceRefresh));
    }
  };

  return runtime;
}
