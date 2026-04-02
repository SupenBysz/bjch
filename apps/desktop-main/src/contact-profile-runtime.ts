import type {
  CreateContactProfileRequestV1,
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
  getSyncStatus(accountId: string): Promise<ContactProfileSyncStatusV1>;
  triggerLegacyImport(accountId: string): Promise<ContactProfileSyncStatusV1>;
  findCachedMatch(args: ContactProfileCachedMatchRequest): Promise<ContactProfileCachedMatchResponse>;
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

  function evictContactFromAccountScopedCache(accountId: string, contactId: string) {
    contactDetailCache.delete(`${accountId}|${contactId}`);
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
    }
  };
}
