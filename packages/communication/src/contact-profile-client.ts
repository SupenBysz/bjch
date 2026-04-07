import type {
  CreateContactProfileRequestV1,
  ContactProfileAccountV1,
  ContactProfileAccountSnapshotV1,
  ContactProfileDetailV1,
  ContactProfileFieldSchemaSetV1,
  ContactTagSchemaV1,
  ContactTagValuesResponseV1,
  ContactProfileListRequestV1,
  ContactProfileListResponseV1,
  ContactProfileSyncStatusV1,
  PatchContactTagValuesRequestV1,
  UpdateContactProfileRequestV1,
  UpdateContactProfileResponseV1
} from '@kt3/contracts';
import {
  createConfiguredGateway,
  createGetRequest,
  createRequestContext,
  type ServiceClient,
  type ServiceClientFactoryOptions
} from './client';

export interface ContactProfileAuthContext {
  accessToken?: string;
  deviceId?: string;
  userId?: string;
  username?: string;
  tenantId?: string;
}

export interface ContactProfileClient extends ServiceClient {
  upsertAccountSnapshot(
    accountId: string,
    payload: ContactProfileAccountSnapshotV1,
    auth: ContactProfileAuthContext,
    correlationId: string
  ): Promise<ContactProfileAccountV1>;
  getAccount(accountId: string, auth: ContactProfileAuthContext, correlationId: string): Promise<ContactProfileAccountV1>;
  listContacts(
    args: ContactProfileListRequestV1,
    auth: ContactProfileAuthContext,
    correlationId: string
  ): Promise<ContactProfileListResponseV1>;
  getContactProfile(
    accountId: string,
    contactId: string,
    auth: ContactProfileAuthContext,
    correlationId: string
  ): Promise<ContactProfileDetailV1>;
  createContactProfile(
    accountId: string,
    payload: CreateContactProfileRequestV1,
    auth: ContactProfileAuthContext,
    correlationId: string
  ): Promise<UpdateContactProfileResponseV1>;
  updateContactProfile(
    accountId: string,
    contactId: string,
    payload: UpdateContactProfileRequestV1,
    auth: ContactProfileAuthContext,
    correlationId: string
  ): Promise<UpdateContactProfileResponseV1>;
  getFieldSchemas(
    version: string | null | undefined,
    auth: ContactProfileAuthContext,
    correlationId: string
  ): Promise<ContactProfileFieldSchemaSetV1>;
  upsertFieldSchemas(
    payload: ContactProfileFieldSchemaSetV1,
    auth: ContactProfileAuthContext,
    correlationId: string
  ): Promise<ContactProfileFieldSchemaSetV1>;
  getTagSchema(
    version: string | null | undefined,
    auth: ContactProfileAuthContext,
    correlationId: string
  ): Promise<ContactTagSchemaV1>;
  upsertTagSchema(
    payload: ContactTagSchemaV1,
    auth: ContactProfileAuthContext,
    correlationId: string
  ): Promise<ContactTagSchemaV1>;
  getContactTagValues(
    accountId: string,
    contactId: string,
    auth: ContactProfileAuthContext,
    correlationId: string
  ): Promise<ContactTagValuesResponseV1>;
  patchContactTagValues(
    accountId: string,
    contactId: string,
    payload: PatchContactTagValuesRequestV1,
    auth: ContactProfileAuthContext,
    correlationId: string
  ): Promise<ContactTagValuesResponseV1>;
  getSyncStatus(
    accountId: string,
    auth: ContactProfileAuthContext,
    correlationId: string
  ): Promise<ContactProfileSyncStatusV1>;
  triggerLegacyImport(
    accountId: string,
    auth: ContactProfileAuthContext,
    correlationId: string
  ): Promise<ContactProfileSyncStatusV1>;
}

function buildAuthHeaders(auth: ContactProfileAuthContext) {
  const headers: Record<string, string> = {};

  if (auth.accessToken) {
    headers['X-KT3-Token'] = auth.accessToken;
  }
  if (auth.deviceId) {
    headers['X-KTC-Device-Id'] = auth.deviceId;
  }
  if (auth.userId) {
    headers['X-Debug-User-Id'] = auth.userId;
  }
  if (auth.tenantId) {
    headers['X-Debug-Tenant-Id'] = auth.tenantId;
    headers['X-KT3-Tenant-Id'] = auth.tenantId;
  }

  return headers;
}

export function createContactProfileClient(options: ServiceClientFactoryOptions): ContactProfileClient {
  const [info, gateway] = createConfiguredGateway('kt3-contact-profile-service', options);
  const LEGACY_IMPORT_REQUEST_TIMEOUT_MS = 60_000;

  return {
    info() {
      return info;
    },
    async upsertAccountSnapshot(accountId, payload, auth, correlationId) {
      const response = await gateway.send<ContactProfileAccountSnapshotV1, ContactProfileAccountV1>({
        method: 'PUT',
        endpoint: `/api/contact-profile/v1/accounts/${encodeURIComponent(accountId)}/snapshot`,
        payload,
        headers: buildAuthHeaders(auth),
        context: createRequestContext(correlationId)
      });
      if (!response.success || !response.data) {
        throw new Error(response.error ?? 'contact_profile_upsert_account_snapshot_failed');
      }
      return response.data;
    },
    async getAccount(accountId, auth, correlationId) {
      const response = await gateway.send<never, ContactProfileAccountV1>({
        ...createGetRequest(`/api/contact-profile/v1/accounts/${encodeURIComponent(accountId)}`, correlationId),
        headers: buildAuthHeaders(auth)
      });
      if (!response.success || !response.data) {
        throw new Error(response.error ?? 'contact_profile_get_account_failed');
      }
      return response.data;
    },
    async listContacts(args, auth, correlationId) {
      const response = await gateway.send<never, ContactProfileListResponseV1>({
        ...createGetRequest(
          `/api/contact-profile/v1/accounts/${encodeURIComponent(args.accountId)}/contacts`,
          correlationId,
          {
            keyword: args.keyword,
            page: args.page,
            pageSize: args.pageSize
          }
        ),
        headers: buildAuthHeaders(auth)
      });
      if (!response.success || !response.data) {
        throw new Error(response.error ?? 'contact_profile_list_contacts_failed');
      }
      return response.data;
    },
    async getContactProfile(accountId, contactId, auth, correlationId) {
      const response = await gateway.send<never, ContactProfileDetailV1>({
        ...createGetRequest(
          `/api/contact-profile/v1/accounts/${encodeURIComponent(accountId)}/contacts/${encodeURIComponent(contactId)}`,
          correlationId
        ),
        headers: buildAuthHeaders(auth)
      });
      if (!response.success || !response.data) {
        throw new Error(response.error ?? 'contact_profile_get_contact_failed');
      }
      return response.data;
    },
    async createContactProfile(accountId, payload, auth, correlationId) {
      const response = await gateway.send<CreateContactProfileRequestV1, UpdateContactProfileResponseV1>({
        method: 'POST',
        endpoint: `/api/contact-profile/v1/accounts/${encodeURIComponent(accountId)}/contacts`,
        payload,
        headers: buildAuthHeaders(auth),
        context: createRequestContext(correlationId)
      });
      if (!response.success || !response.data) {
        throw new Error(response.error ?? 'contact_profile_create_contact_failed');
      }
      return response.data;
    },
    async updateContactProfile(accountId, contactId, payload, auth, correlationId) {
      const response = await gateway.send<UpdateContactProfileRequestV1, UpdateContactProfileResponseV1>({
        method: 'PUT',
        endpoint: `/api/contact-profile/v1/accounts/${encodeURIComponent(accountId)}/contacts/${encodeURIComponent(contactId)}`,
        payload,
        headers: buildAuthHeaders(auth),
        context: createRequestContext(correlationId)
      });
      if (!response.success || !response.data) {
        throw new Error(response.error ?? 'contact_profile_update_contact_failed');
      }
      return response.data;
    },
    async getFieldSchemas(version, auth, correlationId) {
      const response = await gateway.send<never, ContactProfileFieldSchemaSetV1>({
        ...createGetRequest('/api/contact-profile/v1/field-schemas', correlationId, {
          version: version ?? undefined
        }),
        headers: buildAuthHeaders(auth)
      });
      if (!response.success || !response.data) {
        throw new Error(response.error ?? 'contact_profile_get_field_schemas_failed');
      }
      return response.data;
    },
    async upsertFieldSchemas(payload, auth, correlationId) {
      const response = await gateway.send<ContactProfileFieldSchemaSetV1, ContactProfileFieldSchemaSetV1>({
        method: 'PUT',
        endpoint: '/api/contact-profile/v1/field-schemas',
        payload,
        headers: buildAuthHeaders(auth),
        context: createRequestContext(correlationId)
      });
      if (!response.success || !response.data) {
        throw new Error(response.error ?? 'contact_profile_upsert_field_schemas_failed');
      }
      return response.data;
    },
    async getTagSchema(version, auth, correlationId) {
      const response = await gateway.send<never, ContactTagSchemaV1>({
        ...createGetRequest('/api/contact-profile/v1/tag-schema', correlationId, {
          version: version ?? undefined
        }),
        headers: buildAuthHeaders(auth)
      });
      if (!response.success || !response.data) {
        throw new Error(response.error ?? 'contact_profile_get_tag_schema_failed');
      }
      return response.data;
    },
    async upsertTagSchema(payload, auth, correlationId) {
      const response = await gateway.send<ContactTagSchemaV1, ContactTagSchemaV1>({
        method: 'PUT',
        endpoint: '/api/contact-profile/v1/tag-schema',
        payload,
        headers: buildAuthHeaders(auth),
        context: createRequestContext(correlationId)
      });
      if (!response.success || !response.data) {
        throw new Error(response.error ?? 'contact_profile_upsert_tag_schema_failed');
      }
      return response.data;
    },
    async getContactTagValues(accountId, contactId, auth, correlationId) {
      const response = await gateway.send<never, ContactTagValuesResponseV1>({
        ...createGetRequest(
          `/api/contact-profile/v1/accounts/${encodeURIComponent(accountId)}/contacts/${encodeURIComponent(contactId)}/tag-values`,
          correlationId
        ),
        headers: buildAuthHeaders(auth)
      });
      if (!response.success || !response.data) {
        throw new Error(response.error ?? 'contact_profile_get_contact_tag_values_failed');
      }
      return response.data;
    },
    async patchContactTagValues(accountId, contactId, payload, auth, correlationId) {
      const response = await gateway.send<PatchContactTagValuesRequestV1, ContactTagValuesResponseV1>({
        method: 'PATCH',
        endpoint: `/api/contact-profile/v1/accounts/${encodeURIComponent(accountId)}/contacts/${encodeURIComponent(contactId)}/tag-values`,
        payload,
        headers: buildAuthHeaders(auth),
        context: createRequestContext(correlationId)
      });
      if (!response.success || !response.data) {
        throw new Error(response.error ?? 'contact_profile_patch_contact_tag_values_failed');
      }
      return response.data;
    },
    async getSyncStatus(accountId, auth, correlationId) {
      const response = await gateway.send<never, ContactProfileSyncStatusV1>({
        ...createGetRequest(
          `/api/contact-profile/v1/accounts/${encodeURIComponent(accountId)}/sync/status`,
          correlationId
        ),
        headers: buildAuthHeaders(auth)
      });
      if (!response.success || !response.data) {
        throw new Error(response.error ?? 'contact_profile_get_sync_status_failed');
      }
      return response.data;
    },
    async triggerLegacyImport(accountId, auth, correlationId) {
      const response = await gateway.send<never, ContactProfileSyncStatusV1>({
        method: 'POST',
        endpoint: `/api/contact-profile/v1/accounts/${encodeURIComponent(accountId)}/sync/import-legacy`,
        headers: buildAuthHeaders(auth),
        context: createRequestContext(correlationId, LEGACY_IMPORT_REQUEST_TIMEOUT_MS)
      });
      if (!response.success || !response.data) {
        throw new Error(response.error ?? 'contact_profile_trigger_legacy_import_failed');
      }
      return response.data;
    }
  };
}
