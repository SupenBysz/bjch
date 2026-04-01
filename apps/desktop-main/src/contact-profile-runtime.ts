import type {
  ContactProfileAccountV1,
  ContactProfileAccountSnapshotV1,
  ContactProfileDetailV1,
  ContactProfileFieldSchemaSetV1,
  ContactProfileListRequestV1,
  ContactProfileListResponseV1,
  ContactProfileSyncStatusV1,
  UpdateContactProfileRequestV1,
  UpdateContactProfileResponseV1
} from '@kt3/contracts';
import type { ContactProfileAuthContext, ContactProfileClient } from '@kt3/communication';
import type { AuthRuntime } from './auth-runtime';

interface ContactProfileRuntimeOptions {
  client: ContactProfileClient;
  authRuntime: AuthRuntime;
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

  return {
    async upsertAccountSnapshot(accountId, payload) {
      const cacheKey = accountId.trim();
      const result = await options.client.upsertAccountSnapshot(
        cacheKey,
        payload,
        buildAuthContext(),
        buildCorrelationId('contact-profile-account-snapshot')
      );
      accountCache.set(cacheKey, result);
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
      accountCache.set(cacheKey, result);
      return result;
    },
    async listContacts(args) {
      const normalizedArgs: ContactProfileListRequestV1 = {
        accountId: args.accountId.trim(),
        keyword: args.keyword?.trim() || undefined,
        page: args.page ?? 1,
        pageSize: args.pageSize ?? 20
      };
      const cacheKey = buildListCacheKey(normalizedArgs);
      const cached = contactListCache.get(cacheKey);
      if (cached) {
        return cached;
      }

      const result = await options.client.listContacts(
        normalizedArgs,
        buildAuthContext(),
        buildCorrelationId('contact-profile-list')
      );
      contactListCache.set(cacheKey, result);
      accountCache.set(normalizedArgs.accountId, result.account);
      return result;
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
      contactDetailCache.set(cacheKey, result);
      return result;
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

      invalidateAccountScopedCache(normalizedAccountId);
      contactDetailCache.set(`${normalizedAccountId}|${normalizedContactId}`, result.profile);
      return result;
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
      const cached = syncStatusCache.get(normalizedAccountId);
      if (cached) {
        return cached;
      }

      const result = await options.client.getSyncStatus(
        normalizedAccountId,
        buildAuthContext(),
        buildCorrelationId('contact-profile-sync-status')
      );
      syncStatusCache.set(normalizedAccountId, result);
      return result;
    }
  };
}
