import type {
  ContactConversationListChipV1,
  ContactConversationListDecorationsResponseV1,
  ContactConversationListLookupV1,
  CreateContactProfileRequestV1,
  ContactProfileAccountV1,
  ContactProfileAccountSnapshotV1,
  ContactProfileDetailV1,
  ContactProfileFieldSchemaSetV1,
  ContactProfileListItemV1,
  ContactProfileListRequestV1,
  ContactProfileListResponseV1,
  ContactProfileSyncStatusV1,
  ContactTagSchemaV1,
  ContactTagValuesResponseV1,
  PatchContactTagValuesRequestV1,
  UpdateContactProfileRequestV1,
  UpdateContactProfileResponseV1
} from '@kt3/contracts';
import type { ContactProfileAuthContext, ContactProfileClient } from '@kt3/communication';
import type { AuthRuntime } from './auth-runtime';
import type { AvatarCacheRuntime } from './avatar-cache-runtime';
import type {
  ContactProfileCachedMatchRequest,
  ContactProfileCachedMatchResponse,
  ContactProfileCacheRuntime
} from './contact-profile-cache-runtime';

interface ContactProfileRuntimeOptions {
  client: ContactProfileClient;
  authRuntime: AuthRuntime;
  avatarCacheRuntime: AvatarCacheRuntime;
  cacheRuntime: ContactProfileCacheRuntime;
}

interface ConversationListDecorationResolveContext {
  listResponseCache: Map<string, Promise<ContactProfileListResponseV1 | null>>;
  tagValuesCache: Map<string, Promise<ContactTagValuesResponseV1>>;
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
  getAccount(accountId: string): Promise<ContactProfileAccountV1>;
  listContacts(args: ContactProfileListRequestV1): Promise<ContactProfileListResponseV1>;
  getContactProfile(accountId: string, contactId: string): Promise<ContactProfileDetailV1>;
  createContactProfile(
    accountId: string,
    payload: CreateContactProfileRequestV1
  ): Promise<UpdateContactProfileResponseV1>;
  updateContactProfile(
    accountId: string,
    contactId: string,
    payload: UpdateContactProfileRequestV1
  ): Promise<UpdateContactProfileResponseV1>;
  getFieldSchemas(version?: string | null): Promise<ContactProfileFieldSchemaSetV1>;
  getTagSchema(version?: string | null): Promise<ContactTagSchemaV1>;
  upsertTagSchema(payload: ContactTagSchemaV1): Promise<ContactTagSchemaV1>;
  getContactTagValues(accountId: string, contactId: string): Promise<ContactTagValuesResponseV1>;
  patchContactTagValues(
    accountId: string,
    contactId: string,
    payload: PatchContactTagValuesRequestV1
  ): Promise<ContactTagValuesResponseV1>;
  resolveConversationListDecorations(
    accountId: string,
    rows: ContactConversationListLookupV1[]
  ): Promise<ContactConversationListDecorationsResponseV1>;
  getSyncStatus(accountId: string): Promise<ContactProfileSyncStatusV1>;
  triggerLegacyImport(accountId: string): Promise<ContactProfileSyncStatusV1>;
  findCachedMatch(args: ContactProfileCachedMatchRequest): Promise<ContactProfileCachedMatchResponse>;
  hydrateListItems(
    items: ContactProfileListItemV1[],
    options?: { visibleStart?: number; visibleCount?: number }
  ): Promise<ContactProfileListItemV1[]>;
  getServiceCompatibilitySnapshot(options?: { forceRefresh?: boolean }): Promise<ContactProfileServiceCompatibilitySnapshot>;
}

const CONTACT_TAG_REQUIRED_CAPABILITIES = ['contact-tag-schema-v1', 'contact-tag-values-v1'];
const CONTACT_PROFILE_SERVICE_COMPATIBILITY_TTL_MS = 15_000;
const CONTACT_CONVERSATION_LIST_CACHE_TTL_MS = 15_000;
const CONTACT_CONVERSATION_LIST_CHIP_LIMIT = 4;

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

function normalizeConversationListIdentity(value: string | undefined) {
  return value?.trim().replace(/^#/, '') || '';
}

function buildConversationListTargetUidCandidates(row: ContactConversationListLookupV1) {
  const candidates = new Set<string>();
  for (const value of [row.peerId, row.conversationId]) {
    const normalized = normalizeConversationListIdentity(value);
    if (!normalized) {
      continue;
    }
    candidates.add(normalized);
    if (/^-100\d+$/.test(normalized)) {
      candidates.add(`-${normalized.slice(4)}`);
    }
  }
  return candidates;
}

function normalizeConversationListLabel(value: string | undefined) {
  return value?.trim().toLowerCase() || '';
}

function scoreConversationListItemMatch(
  item: ContactProfileListItemV1,
  row: ContactConversationListLookupV1,
  targetUidCandidates: Set<string>
) {
  const targetUid = normalizeConversationListIdentity(item.targetUid);
  const displayName = normalizeConversationListLabel(item.displayName);
  const remarkName = normalizeConversationListLabel(item.remarkName);
  const title = normalizeConversationListLabel(row.title);

  let score = 0;
  if (targetUid && targetUidCandidates.has(targetUid)) {
    score += 100;
  }
  if (title && displayName === title) {
    score += 60;
  }
  if (title && remarkName === title) {
    score += 55;
  }
  if (title && (displayName.includes(title) || remarkName.includes(title))) {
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
    .filter((item) => item.isEnabled !== false && item.itemType !== 'divider' && item.showInConversationList === true)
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
  const fieldSchemaCache = new Map<string, ContactProfileFieldSchemaSetV1>();
  const tagSchemaCache = new Map<string, ContactTagSchemaV1>();
  const contactTagValuesCache = new Map<string, ContactTagValuesResponseV1>();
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
      tenantId: authSnapshot.userId
    };
  }

  function invalidateAccountScopedCache(accountId: string) {
    accountCache.delete(accountId);
    syncStatusCache.delete(accountId);
    for (const key of contactDetailCache.keys()) {
      if (key.startsWith(`${accountId}|`)) {
        contactDetailCache.delete(key);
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

  function markContactTagServiceCapabilitiesReady(schema?: ContactTagSchemaV1) {
    serviceCompatibilitySnapshot = {
      serviceName: serviceInfo.serviceName,
      baseUrl: serviceInfo.baseUrl,
      status: 'ready',
      capabilities: [...CONTACT_TAG_REQUIRED_CAPABILITIES],
      requiredCapabilities: [...CONTACT_TAG_REQUIRED_CAPABILITIES],
      missingCapabilities: [],
      lastCheckedAt: new Date().toISOString()
    };
    if (schema) {
      tagSchemaCache.set('__default__', schema);
      if (schema.version?.trim()) {
        tagSchemaCache.set(schema.version.trim(), schema);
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
      const schema = await options.client.getTagSchema(
        undefined,
        authContext,
        buildCorrelationId('contact-tag-capability-probe')
      );
      markContactTagServiceCapabilitiesReady(schema);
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
    matchedContactId: string | undefined,
    displayItems: ContactTagSchemaV1['items'],
    values: ContactTagValuesResponseV1
  ): ContactConversationListDecorationsResponseV1['decorations'][number] {
    if (displayItems.length === 0) {
      return {
        conversationId,
        matchedContactId,
        chips: []
      };
    }

    const valuesByItemId = new Map(values.values.map((entry) => [entry.itemId.trim(), entry]));
    const chips: ContactConversationListChipV1[] = [];

    for (const item of displayItems) {
      const valueEntry = valuesByItemId.get(item.id.trim());
      if (!valueEntry) {
        continue;
      }

      if (item.itemType === 'multi_select') {
        const selectedValues = Array.isArray(valueEntry.values)
          ? valueEntry.values.map((entry) => entry.trim()).filter(Boolean)
          : [];
        if (selectedValues.length === 0) {
          continue;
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
            color: normalizeConversationListChipColor(option.color || item.color)
          });
          selectedSet.delete(normalizedOptionValue);
        }

        if (selectedSet.size > 0) {
          for (const selectedValue of selectedSet) {
            chips.push({
              text: selectedValue,
              color: normalizeConversationListChipColor(item.color)
            });
          }
        }
        continue;
      }

      const rawValue = valueEntry.value?.trim();
      if (!rawValue) {
        continue;
      }
      const option = item.itemType === 'single_select' ? resolveConversationListOption(item, rawValue) : undefined;
      const conversationListText =
        valueEntry.conversationListText?.trim() || option?.label?.trim() || rawValue;
      chips.push({
        text: conversationListText,
        color: normalizeConversationListChipColor(valueEntry.color || option?.color || item.color)
      });
    }

    return {
      conversationId,
      matchedContactId,
      chips: chips.slice(0, CONTACT_CONVERSATION_LIST_CHIP_LIMIT),
      overflowCount: chips.length > CONTACT_CONVERSATION_LIST_CHIP_LIMIT ? chips.length - CONTACT_CONVERSATION_LIST_CHIP_LIMIT : undefined
    };
  }

  async function resolveConversationListDecorationForRow(
    accountId: string,
    row: ContactConversationListLookupV1,
    displayItems: ContactTagSchemaV1['items'],
    context: ConversationListDecorationResolveContext
  ) {
    const cacheKey = buildConversationListDecorationKey(accountId, row);
    const cached = conversationListDecorationCache.get(cacheKey);
    if (cached && Date.now() - cached.cachedAt < CONTACT_CONVERSATION_LIST_CACHE_TTL_MS) {
      return cached.decoration;
    }

    const match = await runtime.findCachedMatch({
      accountId,
      peerId: row.peerId,
      conversationId: row.conversationId,
      title: row.title
    });
    let matchedContact = match.matched;

    if (!matchedContact) {
      const targetUidCandidates = buildConversationListTargetUidCandidates(row);
      const candidateItems = new Map<string, ContactProfileListItemV1>();
      const requestArgs: ContactProfileListRequestV1[] = [];
      const normalizedTitle = row.title?.trim();

      if (normalizedTitle) {
        requestArgs.push({
          accountId,
          keyword: normalizedTitle,
          page: 1,
          pageSize: 20,
          prefetchAvatarCount: 0
        });
      }
      requestArgs.push({
        accountId,
        page: 1,
        pageSize: 100,
        prefetchAvatarCount: 0
      });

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
          break;
        }
      }
    }

    if (!matchedContact) {
      const emptyDecoration = {
        conversationId: row.conversationId,
        chips: []
      };
      conversationListDecorationCache.set(cacheKey, {
        decoration: emptyDecoration,
        cachedAt: Date.now()
      });
      return emptyDecoration;
    }

    let pendingValues = context.tagValuesCache.get(matchedContact.id);
    if (!pendingValues) {
      pendingValues = runtime.getContactTagValues(accountId, matchedContact.id);
      context.tagValuesCache.set(matchedContact.id, pendingValues);
    }
    const values = await pendingValues;
    const decoration = buildConversationListDecoration(row.conversationId, matchedContact.id, displayItems, values);
    conversationListDecorationCache.set(cacheKey, {
      decoration,
      cachedAt: Date.now()
    });
    return decoration;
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
      contactDetailCache.set(`${normalizedAccountId}|${hydrated.profile.contact.id}`, hydrated.profile);
      void options.cacheRuntime.cacheDetail(normalizedAccountId, hydrated.profile).catch((error) => {
        console.warn('[contact-profile-cache] cache created detail failed', {
          accountId: normalizedAccountId,
          contactId: hydrated.profile.contact.id,
          error: error instanceof Error ? error.message : String(error)
        });
      });
      return hydrated;
    },
    async updateContactProfile(accountId, contactId, payload) {
      const normalizedAccountId = accountId.trim();
      const normalizedContactId = contactId.trim();
      const result = await options.client.updateContactProfile(
        normalizedAccountId,
        normalizedContactId,
        payload,
        buildAuthContext(),
        buildCorrelationId('contact-profile-update')
      );
      const hydrated: UpdateContactProfileResponseV1 = {
        ...result,
        profile: await options.avatarCacheRuntime.resolveContactProfileDetail(result.profile)
      };

      invalidateAccountScopedCache(normalizedAccountId);
      contactDetailCache.set(`${normalizedAccountId}|${normalizedContactId}`, hydrated.profile);
      void options.cacheRuntime.cacheDetail(normalizedAccountId, hydrated.profile).catch((error) => {
        console.warn('[contact-profile-cache] cache updated detail failed', {
          accountId: normalizedAccountId,
          contactId: normalizedContactId,
          error: error instanceof Error ? error.message : String(error)
        });
      });
      return hydrated;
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
      markContactTagServiceCapabilitiesReady(result);
      if (cacheKey !== '__default__') {
        tagSchemaCache.set(cacheKey, result);
      }
      return result;
    },
    async upsertTagSchema(payload) {
      const result = await options.client.upsertTagSchema(
        payload,
        buildAuthContext(),
        buildCorrelationId('contact-tag-schema-upsert')
      );
      tagSchemaCache.clear();
      contactTagValuesCache.clear();
      conversationListDecorationCache.clear();
      markContactTagServiceCapabilitiesReady(result);
      return result;
    },
    async getContactTagValues(accountId, contactId) {
      const normalizedAccountId = accountId.trim();
      const normalizedContactId = contactId.trim();
      const cacheKey = `${normalizedAccountId}|${normalizedContactId}`;
      const cached = contactTagValuesCache.get(cacheKey);
      if (cached) {
        return cached;
      }

      const result = await options.client.getContactTagValues(
        normalizedAccountId,
        normalizedContactId,
        buildAuthContext(),
        buildCorrelationId('contact-tag-values')
      ).catch((error) => {
        markContactTagServiceCapabilitiesFailure(error);
        throw error;
      });
      markContactTagServiceCapabilitiesReady();
      contactTagValuesCache.set(cacheKey, result);
      return result;
    },
    async patchContactTagValues(accountId, contactId, payload) {
      const normalizedAccountId = accountId.trim();
      const normalizedContactId = contactId.trim();
      const cacheKey = `${normalizedAccountId}|${normalizedContactId}`;
      const result = await options.client.patchContactTagValues(
        normalizedAccountId,
        normalizedContactId,
        payload,
        buildAuthContext(),
        buildCorrelationId('contact-tag-values-patch')
      ).catch((error) => {
        markContactTagServiceCapabilitiesFailure(error);
        throw error;
      });
      markContactTagServiceCapabilitiesReady();
      contactTagValuesCache.set(cacheKey, result);
      contactDetailCache.delete(cacheKey);
      for (const key of conversationListDecorationCache.keys()) {
        if (key.startsWith(`${normalizedAccountId}|`)) {
          conversationListDecorationCache.delete(key);
        }
      }
      try {
        await options.cacheRuntime.deleteContact(normalizedAccountId, normalizedContactId);
      } catch (error) {
        console.warn('[contact-profile-cache] delete stale detail after tag patch failed', {
          accountId: normalizedAccountId,
          contactId: normalizedContactId,
          error: error instanceof Error ? error.message : String(error)
        });
      }
      return result;
    },
    async resolveConversationListDecorations(accountId, rows) {
      const normalizedAccountId = accountId.trim();
      const normalizedRows = normalizeConversationListLookupRows(rows);
      if (!normalizedAccountId || normalizedRows.length === 0) {
        return { decorations: [] };
      }

      const schema = await runtime.getTagSchema();
      const displayItems = buildConversationListDisplayItems(schema);
      if (displayItems.length === 0) {
        return {
          decorations: normalizedRows.map((row) => ({
            conversationId: row.conversationId,
            chips: []
          }))
        };
      }

      const context: ConversationListDecorationResolveContext = {
        listResponseCache: new Map(),
        tagValuesCache: new Map()
      };
      const decorations = await Promise.all(
        normalizedRows.map((row) =>
          resolveConversationListDecorationForRow(normalizedAccountId, row, displayItems, context)
        )
      );
      return { decorations };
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
    async triggerLegacyImport(accountId) {
      const normalizedAccountId = accountId.trim();
      const result = await options.client.triggerLegacyImport(
        normalizedAccountId,
        buildAuthContext(),
        buildCorrelationId('contact-profile-trigger-legacy-import')
      );
      invalidateAccountScopedCache(normalizedAccountId);
      syncStatusCache.set(normalizedAccountId, result);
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
