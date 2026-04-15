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
} from '@kt4/contracts';
import {
  createConfiguredGateway,
  createServiceClientInfo,
  createGetRequest,
  createRequestContext,
  type ServiceClient,
  type ServiceClientFactoryOptions
} from './client';
import {
  createKt4ConfiguredGateway,
  type Kt4ContractMode,
  type Kt4Gateway,
  type Kt4RequestEnvelope
} from './kt4-client';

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

export interface ContactProfileClientOptions extends ServiceClientFactoryOptions {
  contractMode?: Kt4ContractMode;
}

function buildLegacyAuthHeaders(auth: ContactProfileAuthContext) {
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

function buildKt4AuthHeaders(auth: ContactProfileAuthContext) {
  const headers: Record<string, string> = {};

  if (auth.accessToken) {
    headers.Authorization = `Bearer ${auth.accessToken}`;
  }
  if (auth.deviceId) {
    headers['X-KTC-Device-Id'] = auth.deviceId;
  }
  if (auth.userId) {
    headers['X-Debug-User-Id'] = auth.userId;
  }
  if (auth.tenantId) {
    headers['X-Debug-Tenant-Id'] = auth.tenantId;
  }

  return headers;
}

export function createContactProfileClient(options: ContactProfileClientOptions): ContactProfileClient {
  const [info, gateway] = createConfiguredGateway('kt3-contact-profile-service', options);
  const contractMode = options.contractMode ?? 'kt3';
  const [kt4Info, kt4Gateway] = createKt4ConfiguredGateway('kt4-contact-profile-service', {
    baseUrl: options.baseUrl,
    defaultHeaders: options.defaultHeaders
  });
  const LEGACY_IMPORT_REQUEST_TIMEOUT_MS = 60_000;

  function sendKt4Request<TPayload, TResponse>(request: Kt4RequestEnvelope<TPayload>) {
    return kt4Gateway.send<TPayload, TResponse>(request);
  }

  return {
    info() {
      if (contractMode !== 'kt4') {
        return info;
      }
      return createServiceClientInfo('kt4-contact-profile-service', kt4Info.baseUrl);
    },
    async upsertAccountSnapshot(accountId, payload, auth, correlationId) {
      const response =
        contractMode === 'kt4'
          ? await sendKt4Request<ContactProfileAccountSnapshotV1, ContactProfileAccountV1>({
              method: 'PUT',
              endpoint: `/api/v1/contact-profile/accounts/${encodeURIComponent(accountId)}/snapshot`,
              payload,
              headers: buildKt4AuthHeaders(auth),
              correlationId
            })
          : await gateway.send<ContactProfileAccountSnapshotV1, ContactProfileAccountV1>({
              method: 'PUT',
              endpoint: `/api/contact-profile/v1/accounts/${encodeURIComponent(accountId)}/snapshot`,
              payload,
              headers: buildLegacyAuthHeaders(auth),
              context: createRequestContext(correlationId)
            });
      if (!response.success || !response.data) {
        throw new Error(response.error ?? 'contact_profile_upsert_account_snapshot_failed');
      }
      return response.data;
    },
    async getAccount(accountId, auth, correlationId) {
      const response =
        contractMode === 'kt4'
          ? await sendKt4Request<never, ContactProfileAccountV1>({
              method: 'GET',
              endpoint: `/api/v1/contact-profile/accounts/${encodeURIComponent(accountId)}`,
              headers: buildKt4AuthHeaders(auth),
              correlationId
            })
          : await gateway.send<never, ContactProfileAccountV1>({
              ...createGetRequest(`/api/contact-profile/v1/accounts/${encodeURIComponent(accountId)}`, correlationId),
              headers: buildLegacyAuthHeaders(auth)
            });
      if (!response.success || !response.data) {
        throw new Error(response.error ?? 'contact_profile_get_account_failed');
      }
      return response.data;
    },
    async listContacts(args, auth, correlationId) {
      const response =
        contractMode === 'kt4'
          ? await sendKt4Request<never, ContactProfileListResponseV1>({
              method: 'GET',
              endpoint: `/api/v1/contact-profile/accounts/${encodeURIComponent(args.accountId)}/contacts`,
              headers: buildKt4AuthHeaders(auth),
              correlationId,
              query: {
                keyword: args.keyword,
                page: args.page,
                pageSize: args.pageSize
              }
            })
          : await gateway.send<never, ContactProfileListResponseV1>({
              ...createGetRequest(
                `/api/contact-profile/v1/accounts/${encodeURIComponent(args.accountId)}/contacts`,
                correlationId,
                {
                  keyword: args.keyword,
                  page: args.page,
                  pageSize: args.pageSize
                }
              ),
              headers: buildLegacyAuthHeaders(auth)
            });
      if (!response.success || !response.data) {
        throw new Error(response.error ?? 'contact_profile_list_contacts_failed');
      }
      return response.data;
    },
    async getContactProfile(accountId, contactId, auth, correlationId) {
      const response =
        contractMode === 'kt4'
          ? await sendKt4Request<never, ContactProfileDetailV1>({
              method: 'GET',
              endpoint: `/api/v1/contact-profile/accounts/${encodeURIComponent(accountId)}/contacts/${encodeURIComponent(contactId)}`,
              headers: buildKt4AuthHeaders(auth),
              correlationId
            })
          : await gateway.send<never, ContactProfileDetailV1>({
              ...createGetRequest(
                `/api/contact-profile/v1/accounts/${encodeURIComponent(accountId)}/contacts/${encodeURIComponent(contactId)}`,
                correlationId
              ),
              headers: buildLegacyAuthHeaders(auth)
            });
      if (!response.success || !response.data) {
        throw new Error(response.error ?? 'contact_profile_get_contact_failed');
      }
      return response.data;
    },
    async createContactProfile(accountId, payload, auth, correlationId) {
      const response =
        contractMode === 'kt4'
          ? await sendKt4Request<CreateContactProfileRequestV1, UpdateContactProfileResponseV1>({
              method: 'POST',
              endpoint: `/api/v1/contact-profile/accounts/${encodeURIComponent(accountId)}/contacts`,
              payload,
              headers: buildKt4AuthHeaders(auth),
              correlationId
            })
          : await gateway.send<CreateContactProfileRequestV1, UpdateContactProfileResponseV1>({
              method: 'POST',
              endpoint: `/api/contact-profile/v1/accounts/${encodeURIComponent(accountId)}/contacts`,
              payload,
              headers: buildLegacyAuthHeaders(auth),
              context: createRequestContext(correlationId)
            });
      if (!response.success || !response.data) {
        throw new Error(response.error ?? 'contact_profile_create_contact_failed');
      }
      return response.data;
    },
    async updateContactProfile(accountId, contactId, payload, auth, correlationId) {
      const response =
        contractMode === 'kt4'
          ? await sendKt4Request<UpdateContactProfileRequestV1, UpdateContactProfileResponseV1>({
              method: 'PUT',
              endpoint: `/api/v1/contact-profile/accounts/${encodeURIComponent(accountId)}/contacts/${encodeURIComponent(contactId)}`,
              payload,
              headers: buildKt4AuthHeaders(auth),
              correlationId
            })
          : await gateway.send<UpdateContactProfileRequestV1, UpdateContactProfileResponseV1>({
              method: 'PUT',
              endpoint: `/api/contact-profile/v1/accounts/${encodeURIComponent(accountId)}/contacts/${encodeURIComponent(contactId)}`,
              payload,
              headers: buildLegacyAuthHeaders(auth),
              context: createRequestContext(correlationId)
            });
      if (!response.success || !response.data) {
        throw new Error(response.error ?? 'contact_profile_update_contact_failed');
      }
      return response.data;
    },
    async getFieldSchemas(version, auth, correlationId) {
      const response =
        contractMode === 'kt4'
          ? await sendKt4Request<never, ContactProfileFieldSchemaSetV1>({
              method: 'GET',
              endpoint: '/api/v1/contact-profile/field-schemas',
              headers: buildKt4AuthHeaders(auth),
              correlationId,
              query: {
                version: version ?? undefined
              }
            })
          : await gateway.send<never, ContactProfileFieldSchemaSetV1>({
              ...createGetRequest('/api/contact-profile/v1/field-schemas', correlationId, {
                version: version ?? undefined
              }),
              headers: buildLegacyAuthHeaders(auth)
            });
      if (!response.success || !response.data) {
        throw new Error(response.error ?? 'contact_profile_get_field_schemas_failed');
      }
      return response.data;
    },
    async upsertFieldSchemas(payload, auth, correlationId) {
      const response =
        contractMode === 'kt4'
          ? await sendKt4Request<ContactProfileFieldSchemaSetV1, ContactProfileFieldSchemaSetV1>({
              method: 'PUT',
              endpoint: '/api/v1/contact-profile/field-schemas',
              payload,
              headers: buildKt4AuthHeaders(auth),
              correlationId
            })
          : await gateway.send<ContactProfileFieldSchemaSetV1, ContactProfileFieldSchemaSetV1>({
              method: 'PUT',
              endpoint: '/api/contact-profile/v1/field-schemas',
              payload,
              headers: buildLegacyAuthHeaders(auth),
              context: createRequestContext(correlationId)
            });
      if (!response.success || !response.data) {
        throw new Error(response.error ?? 'contact_profile_upsert_field_schemas_failed');
      }
      return response.data;
    },
    async getTagSchema(version, auth, correlationId) {
      const response =
        contractMode === 'kt4'
          ? await sendKt4Request<never, ContactTagSchemaV1>({
              method: 'GET',
              endpoint: '/api/v1/contact-profile/tag-schema',
              headers: buildKt4AuthHeaders(auth),
              correlationId,
              query: {
                version: version ?? undefined
              }
            })
          : await gateway.send<never, ContactTagSchemaV1>({
              ...createGetRequest('/api/contact-profile/v1/tag-schema', correlationId, {
                version: version ?? undefined
              }),
              headers: buildLegacyAuthHeaders(auth)
            });
      if (!response.success || !response.data) {
        throw new Error(response.error ?? 'contact_profile_get_tag_schema_failed');
      }
      return response.data;
    },
    async upsertTagSchema(payload, auth, correlationId) {
      const response =
        contractMode === 'kt4'
          ? await sendKt4Request<ContactTagSchemaV1, ContactTagSchemaV1>({
              method: 'PUT',
              endpoint: '/api/v1/contact-profile/tag-schema',
              payload,
              headers: buildKt4AuthHeaders(auth),
              correlationId
            })
          : await gateway.send<ContactTagSchemaV1, ContactTagSchemaV1>({
              method: 'PUT',
              endpoint: '/api/contact-profile/v1/tag-schema',
              payload,
              headers: buildLegacyAuthHeaders(auth),
              context: createRequestContext(correlationId)
            });
      if (!response.success || !response.data) {
        throw new Error(response.error ?? 'contact_profile_upsert_tag_schema_failed');
      }
      return response.data;
    },
    async getContactTagValues(accountId, contactId, auth, correlationId) {
      const response =
        contractMode === 'kt4'
          ? await sendKt4Request<never, ContactTagValuesResponseV1>({
              method: 'GET',
              endpoint: `/api/v1/contact-profile/accounts/${encodeURIComponent(accountId)}/contacts/${encodeURIComponent(contactId)}/tag-values`,
              headers: buildKt4AuthHeaders(auth),
              correlationId
            })
          : await gateway.send<never, ContactTagValuesResponseV1>({
              ...createGetRequest(
                `/api/contact-profile/v1/accounts/${encodeURIComponent(accountId)}/contacts/${encodeURIComponent(contactId)}/tag-values`,
                correlationId
              ),
              headers: buildLegacyAuthHeaders(auth)
            });
      if (!response.success || !response.data) {
        throw new Error(response.error ?? 'contact_profile_get_contact_tag_values_failed');
      }
      return response.data;
    },
    async patchContactTagValues(accountId, contactId, payload, auth, correlationId) {
      const response =
        contractMode === 'kt4'
          ? await sendKt4Request<PatchContactTagValuesRequestV1, ContactTagValuesResponseV1>({
              method: 'PATCH',
              endpoint: `/api/v1/contact-profile/accounts/${encodeURIComponent(accountId)}/contacts/${encodeURIComponent(contactId)}/tag-values`,
              payload,
              headers: buildKt4AuthHeaders(auth),
              correlationId
            })
          : await gateway.send<PatchContactTagValuesRequestV1, ContactTagValuesResponseV1>({
              method: 'PATCH',
              endpoint: `/api/contact-profile/v1/accounts/${encodeURIComponent(accountId)}/contacts/${encodeURIComponent(contactId)}/tag-values`,
              payload,
              headers: buildLegacyAuthHeaders(auth),
              context: createRequestContext(correlationId)
            });
      if (!response.success || !response.data) {
        throw new Error(response.error ?? 'contact_profile_patch_contact_tag_values_failed');
      }
      return response.data;
    },
    async getSyncStatus(accountId, auth, correlationId) {
      const response =
        contractMode === 'kt4'
          ? await sendKt4Request<never, ContactProfileSyncStatusV1>({
              method: 'GET',
              endpoint: `/api/v1/contact-profile/accounts/${encodeURIComponent(accountId)}/sync/status`,
              headers: buildKt4AuthHeaders(auth),
              correlationId
            })
          : await gateway.send<never, ContactProfileSyncStatusV1>({
              ...createGetRequest(
                `/api/contact-profile/v1/accounts/${encodeURIComponent(accountId)}/sync/status`,
                correlationId
              ),
              headers: buildLegacyAuthHeaders(auth)
            });
      if (!response.success || !response.data) {
        throw new Error(response.error ?? 'contact_profile_get_sync_status_failed');
      }
      return response.data;
    },
    async triggerLegacyImport(accountId, auth, correlationId) {
      const response =
        contractMode === 'kt4'
          ? await sendKt4Request<never, ContactProfileSyncStatusV1>({
              method: 'POST',
              endpoint: `/api/v1/contact-profile/accounts/${encodeURIComponent(accountId)}/sync/import-legacy`,
              headers: buildKt4AuthHeaders(auth),
              correlationId,
              timeoutMs: LEGACY_IMPORT_REQUEST_TIMEOUT_MS
            })
          : await gateway.send<never, ContactProfileSyncStatusV1>({
              method: 'POST',
              endpoint: `/api/contact-profile/v1/accounts/${encodeURIComponent(accountId)}/sync/import-legacy`,
              headers: buildLegacyAuthHeaders(auth),
              context: createRequestContext(correlationId, LEGACY_IMPORT_REQUEST_TIMEOUT_MS)
            });
      if (!response.success || !response.data) {
        throw new Error(response.error ?? 'contact_profile_trigger_legacy_import_failed');
      }
      return response.data;
    }
  };
}
