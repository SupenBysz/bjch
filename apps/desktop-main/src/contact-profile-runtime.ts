import type {
  ContactProfileAccountV1,
  ContactProfileAccountSnapshotV1,
  ContactProfileDetailV1,
  ContactProfileFieldSchemaSetV1,
  ContactProfileListItemV1,
  ContactProfileListRequestV1,
  ContactProfileListResponseV1,
  ContactProfileSyncStatusV1,
  UpdateContactProfileRequestV1,
  UpdateContactProfileResponseV1
} from '@kt3/contracts';
import type { ContactProfileAuthContext, ContactProfileClient } from '@kt3/communication';
import type { AuthRuntime } from './auth-runtime';
import type { AvatarCacheRuntime } from './avatar-cache-runtime';

interface ContactProfileRuntimeOptions {
  client: ContactProfileClient;
  authRuntime: AuthRuntime;
  avatarCacheRuntime: AvatarCacheRuntime;
}

export interface ContactProfileRuntime {
  upsertAccountSnapshot(accountId: string, payload: ContactProfileAccountSnapshotV1): Promise<ContactProfileAccountV1>;
  getAccount(accountId: string): Promise<ContactProfileAccountV1>;
  listContacts(args: ContactProfileListRequestV1): Promise<ContactProfileListResponseV1>;
  getContactProfile(accountId: string, contactId: string): Promise<ContactProfileDetailV1>;
  updateContactProfile(
    accountId: string,
    contactId: string,
    payload: UpdateContactProfileRequestV1
  ): Promise<UpdateContactProfileResponseV1>;
  getFieldSchemas(version?: string | null): Promise<ContactProfileFieldSchemaSetV1>;
  getSyncStatus(accountId: string): Promise<ContactProfileSyncStatusV1>;
  triggerLegacyImport(accountId: string): Promise<ContactProfileSyncStatusV1>;
  hydrateListItems(
    items: ContactProfileListItemV1[],
    options?: { visibleStart?: number; visibleCount?: number }
  ): Promise<ContactProfileListItemV1[]>;
}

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

export function createContactProfileRuntime(options: ContactProfileRuntimeOptions): ContactProfileRuntime {
  const accountCache = new Map<string, ContactProfileAccountV1>();
  const contactListCache = new Map<string, ContactProfileListResponseV1>();
  const contactDetailCache = new Map<string, ContactProfileDetailV1>();
  const fieldSchemaCache = new Map<string, ContactProfileFieldSchemaSetV1>();
  const syncStatusCache = new Map<string, ContactProfileSyncStatusV1>();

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
  }

  async function hydrateContactListResponse(
    response: ContactProfileListResponseV1,
    prefetchAvatarCount: number
  ): Promise<ContactProfileListResponseV1> {
    if (prefetchAvatarCount <= 0 || response.items.length === 0) {
      return response;
    }

    const hydratedItems = await options.avatarCacheRuntime.resolveContactProfileListItems(response.items, {
      limit: prefetchAvatarCount
    });
    if (hydratedItems === response.items) {
      return response;
    }

    let changed = false;
    for (let index = 0; index < hydratedItems.length; index += 1) {
      if (hydratedItems[index] !== response.items[index]) {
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

  return {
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
      if (cached) {
        const hydratedCached = await hydrateContactListResponse(cached, prefetchAvatarCount);
        if (hydratedCached !== cached) {
          contactListCache.set(cacheKey, hydratedCached);
        }
        return hydratedCached;
      }

      const result = await options.client.listContacts(
        normalizedArgs,
        buildAuthContext(),
        buildCorrelationId('contact-profile-list')
      );
      const account = await options.avatarCacheRuntime.resolveContactProfileAccount(result.account);
      const initial: ContactProfileListResponseV1 = {
        ...result,
        account,
        items: result.items
      };
      const hydrated = await hydrateContactListResponse(initial, prefetchAvatarCount);
      contactListCache.set(cacheKey, hydrated);
      accountCache.set(normalizedArgs.accountId, account);
      return hydrated;
    },
    async getContactProfile(accountId, contactId) {
      const normalizedAccountId = accountId.trim();
      const normalizedContactId = contactId.trim();
      const cacheKey = `${normalizedAccountId}|${normalizedContactId}`;
      const cached = contactDetailCache.get(cacheKey);
      if (cached) {
        return cached;
      }

      const result = await options.client.getContactProfile(
        normalizedAccountId,
        normalizedContactId,
        buildAuthContext(),
        buildCorrelationId('contact-profile-detail')
      );
      const hydrated = await options.avatarCacheRuntime.resolveContactProfileDetail(result);
      contactDetailCache.set(cacheKey, hydrated);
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
    }
  };
}
