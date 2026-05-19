import type {
  CreateContactProfileRequestV1,
  ContactProfileAccountV1,
  ContactProfileAccountSnapshotV1,
  ContactProfileDetailV1,
  ContactProfileEffectiveSchemasV1,
  ContactProfileFieldSchemaSetV1,
  ContactProfileImportSnapshotRequestV1,
  ContactProfileImportSnapshotResponseV1,
  ContactProfileListRequestV1,
  ContactProfileListResponseV1,
  ContactProfileSummaryVisibilityPreferenceV1,
  ContactProfileSyncStatusV1,
  ContactTagsResponseV1,
  ContactTagSchemaV1,
  PatchContactProfileRequestV1,
  PatchContactProfileSummaryVisibilityPreferenceRequestV1,
  PatchContactTagsRequestV1,
  UpdateContactProfileResponseV1
} from '@kt4/contracts';
import {
  createServiceClientInfo,
  type ServiceClient,
  type ServiceClientFactoryOptions
} from './client';
import {
  createKt4ConfiguredGateway,
  type Kt4ContractMode,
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
  getEffectiveSchemas(
    auth: ContactProfileAuthContext,
    correlationId: string
  ): Promise<ContactProfileEffectiveSchemasV1>;
  upsertAccountSnapshot(
    accountId: string,
    payload: ContactProfileAccountSnapshotV1,
    auth: ContactProfileAuthContext,
    correlationId: string
  ): Promise<ContactProfileAccountV1>;
  importContactSnapshot(
    accountId: string,
    payload: ContactProfileImportSnapshotRequestV1,
    auth: ContactProfileAuthContext,
    correlationId: string
  ): Promise<ContactProfileImportSnapshotResponseV1>;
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
  patchContactProfile(
    accountId: string,
    contactId: string,
    payload: PatchContactProfileRequestV1,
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
  getContactTags(
    accountId: string,
    contactId: string,
    auth: ContactProfileAuthContext,
    correlationId: string
  ): Promise<ContactTagsResponseV1>;
  patchContactTags(
    accountId: string,
    contactId: string,
    payload: PatchContactTagsRequestV1,
    auth: ContactProfileAuthContext,
    correlationId: string
  ): Promise<ContactTagsResponseV1>;
  getSyncStatus(
    accountId: string,
    auth: ContactProfileAuthContext,
    correlationId: string
  ): Promise<ContactProfileSyncStatusV1>;
  getSummaryVisibilityPreference(
    auth: ContactProfileAuthContext,
    correlationId: string
  ): Promise<ContactProfileSummaryVisibilityPreferenceV1>;
  upsertSummaryVisibilityPreference(
    payload: PatchContactProfileSummaryVisibilityPreferenceRequestV1,
    auth: ContactProfileAuthContext,
    correlationId: string
  ): Promise<ContactProfileSummaryVisibilityPreferenceV1>;
}

export interface ContactProfileClientOptions extends ServiceClientFactoryOptions {
  contractMode?: Kt4ContractMode;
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
    headers['X-KT4-Actor-Id'] = auth.userId;
    headers['X-KT4-Actor-User-Id'] = auth.userId;
    headers['X-KT4-User-Id'] = auth.userId;
  }
  if (auth.username) {
    headers['X-KT4-Actor-Username'] = auth.username;
  }
  if (auth.tenantId) {
    headers['X-Debug-Tenant-Id'] = auth.tenantId;
    headers['X-KT4-Tenant-Id'] = auth.tenantId;
    headers['X-KT4-Actor-Org-Id'] = auth.tenantId;
    headers['X-KT4-Institution-Id'] = auth.tenantId;
  }

  return headers;
}

function buildContactListQuery(args: ContactProfileListRequestV1) {
  const query: Record<string, string | number | boolean | undefined> = {
    keyword: args.keyword,
    page: args.page,
    pageSize: args.pageSize
  };

  for (const [fieldKey, value] of Object.entries(args.fieldFilters ?? {})) {
    const normalizedKey = fieldKey.trim();
    if (!normalizedKey || value === null || value === undefined) {
      continue;
    }
    query[`field.${normalizedKey}`] = value;
  }

  return query;
}

function normalizeMutationResponse(
  data: UpdateContactProfileResponseV1 | ContactProfileDetailV1
): UpdateContactProfileResponseV1 {
  if ('profile' in data && data.profile) {
    return data;
  }
  const profile = data as ContactProfileDetailV1;
  return {
    profile,
    compatibility: {
      syncStatus: profile.contact.syncStatus
    }
  };
}

export function createContactProfileClient(options: ContactProfileClientOptions): ContactProfileClient {
  const contractMode = options.contractMode ?? 'kt4';
  if (contractMode !== 'kt4') {
    throw new Error('contact_profile_kt4_contract_required');
  }

  const [kt4Info, kt4Gateway] = createKt4ConfiguredGateway('kt4-contact-profile-service', {
    baseUrl: options.baseUrl,
    defaultHeaders: options.defaultHeaders
  });

  async function sendKt4Request<TPayload, TResponse>(request: Kt4RequestEnvelope<TPayload>, errorCode: string) {
    const response = await kt4Gateway.send<TPayload, TResponse>(request);
    if (!response.success || !response.data) {
      const detail = [response.status, response.code, response.error, response.correlationId]
        .filter((entry) => entry !== undefined && entry !== '')
        .join(' ');
      throw new Error(detail || errorCode);
    }
    return response.data;
  }

  return {
    info() {
      return createServiceClientInfo('kt4-contact-profile-service', kt4Info.baseUrl);
    },
    async getEffectiveSchemas(auth, correlationId) {
      return sendKt4Request<never, ContactProfileEffectiveSchemasV1>(
        {
          method: 'GET',
          endpoint: '/api/v1/contact-profile/schemas/effective',
          headers: buildKt4AuthHeaders(auth),
          correlationId
        },
        'contact_profile_get_effective_schemas_failed'
      );
    },
    async upsertAccountSnapshot(accountId, payload, auth, correlationId) {
      return sendKt4Request<ContactProfileAccountSnapshotV1, ContactProfileAccountV1>(
        {
          method: 'PUT',
          endpoint: `/api/v1/contact-profile/accounts/${encodeURIComponent(accountId)}/snapshot`,
          payload,
          headers: buildKt4AuthHeaders(auth),
          correlationId
        },
        'contact_profile_upsert_account_snapshot_failed'
      );
    },
    async importContactSnapshot(accountId, payload, auth, correlationId) {
      return sendKt4Request<ContactProfileImportSnapshotRequestV1, ContactProfileImportSnapshotResponseV1>(
        {
          method: 'PUT',
          endpoint: `/api/v1/contact-profile/accounts/${encodeURIComponent(accountId)}/contacts/import-snapshot`,
          payload,
          headers: buildKt4AuthHeaders(auth),
          correlationId,
          timeoutMs: 60_000
        },
        'contact_profile_import_snapshot_failed'
      );
    },
    async getAccount(accountId, auth, correlationId) {
      return sendKt4Request<never, ContactProfileAccountV1>(
        {
          method: 'GET',
          endpoint: `/api/v1/contact-profile/accounts/${encodeURIComponent(accountId)}`,
          headers: buildKt4AuthHeaders(auth),
          correlationId
        },
        'contact_profile_get_account_failed'
      );
    },
    async listContacts(args, auth, correlationId) {
      return sendKt4Request<never, ContactProfileListResponseV1>(
        {
          method: 'GET',
          endpoint: `/api/v1/contact-profile/accounts/${encodeURIComponent(args.accountId)}/contacts`,
          headers: buildKt4AuthHeaders(auth),
          correlationId,
          query: buildContactListQuery(args)
        },
        'contact_profile_list_contacts_failed'
      );
    },
    async getContactProfile(accountId, contactId, auth, correlationId) {
      return sendKt4Request<never, ContactProfileDetailV1>(
        {
          method: 'GET',
          endpoint: `/api/v1/contact-profile/accounts/${encodeURIComponent(accountId)}/contacts/${encodeURIComponent(contactId)}`,
          headers: buildKt4AuthHeaders(auth),
          correlationId
        },
        'contact_profile_get_contact_failed'
      );
    },
    async createContactProfile(accountId, payload, auth, correlationId) {
      const result = await sendKt4Request<CreateContactProfileRequestV1, UpdateContactProfileResponseV1 | ContactProfileDetailV1>(
        {
          method: 'POST',
          endpoint: `/api/v1/contact-profile/accounts/${encodeURIComponent(accountId)}/contacts`,
          payload,
          headers: buildKt4AuthHeaders(auth),
          correlationId
        },
        'contact_profile_create_contact_failed'
      );
      return normalizeMutationResponse(result);
    },
    async patchContactProfile(accountId, contactId, payload, auth, correlationId) {
      const result = await sendKt4Request<PatchContactProfileRequestV1, UpdateContactProfileResponseV1 | ContactProfileDetailV1>(
        {
          method: 'PATCH',
          endpoint: `/api/v1/contact-profile/accounts/${encodeURIComponent(accountId)}/contacts/${encodeURIComponent(contactId)}/profile`,
          payload,
          headers: buildKt4AuthHeaders(auth),
          correlationId
        },
        'contact_profile_patch_profile_failed'
      );
      return normalizeMutationResponse(result);
    },
    async getFieldSchemas(version, auth, correlationId) {
      return sendKt4Request<never, ContactProfileFieldSchemaSetV1>(
        {
          method: 'GET',
          endpoint: '/api/v1/contact-profile/field-schemas',
          headers: buildKt4AuthHeaders(auth),
          correlationId,
          query: {
            version: version ?? undefined
          }
        },
        'contact_profile_get_field_schemas_failed'
      );
    },
    async upsertFieldSchemas(payload, auth, correlationId) {
      return sendKt4Request<ContactProfileFieldSchemaSetV1, ContactProfileFieldSchemaSetV1>(
        {
          method: 'PUT',
          endpoint: '/api/v1/contact-profile/field-schemas',
          payload,
          headers: buildKt4AuthHeaders(auth),
          correlationId
        },
        'contact_profile_upsert_field_schemas_failed'
      );
    },
    async getTagSchema(version, auth, correlationId) {
      return sendKt4Request<never, ContactTagSchemaV1>(
        {
          method: 'GET',
          endpoint: '/api/v1/contact-profile/tag-schema',
          headers: buildKt4AuthHeaders(auth),
          correlationId,
          query: {
            version: version ?? undefined
          }
        },
        'contact_profile_get_tag_schema_failed'
      );
    },
    async upsertTagSchema(payload, auth, correlationId) {
      return sendKt4Request<ContactTagSchemaV1, ContactTagSchemaV1>(
        {
          method: 'PUT',
          endpoint: '/api/v1/contact-profile/tag-schema',
          payload,
          headers: buildKt4AuthHeaders(auth),
          correlationId
        },
        'contact_profile_upsert_tag_schema_failed'
      );
    },
    async getContactTags(accountId, contactId, auth, correlationId) {
      return sendKt4Request<never, ContactTagsResponseV1>(
        {
          method: 'GET',
          endpoint: `/api/v1/contact-profile/accounts/${encodeURIComponent(accountId)}/contacts/${encodeURIComponent(contactId)}/tags`,
          headers: buildKt4AuthHeaders(auth),
          correlationId
        },
        'contact_profile_get_contact_tags_failed'
      );
    },
    async patchContactTags(accountId, contactId, payload, auth, correlationId) {
      return sendKt4Request<PatchContactTagsRequestV1, ContactTagsResponseV1>(
        {
          method: 'PATCH',
          endpoint: `/api/v1/contact-profile/accounts/${encodeURIComponent(accountId)}/contacts/${encodeURIComponent(contactId)}/tags`,
          payload,
          headers: buildKt4AuthHeaders(auth),
          correlationId
        },
        'contact_profile_patch_contact_tags_failed'
      );
    },
    async getSyncStatus(accountId, auth, correlationId) {
      return sendKt4Request<never, ContactProfileSyncStatusV1>(
        {
          method: 'GET',
          endpoint: `/api/v1/contact-profile/accounts/${encodeURIComponent(accountId)}/sync/status`,
          headers: buildKt4AuthHeaders(auth),
          correlationId
        },
        'contact_profile_get_sync_status_failed'
      );
    },
    async getSummaryVisibilityPreference(auth, correlationId) {
      return sendKt4Request<never, ContactProfileSummaryVisibilityPreferenceV1>(
        {
          method: 'GET',
          endpoint: '/api/v1/contact-profile/preferences/summary-visibility',
          headers: buildKt4AuthHeaders(auth),
          correlationId
        },
        'contact_profile_get_summary_visibility_preference_failed'
      );
    },
    async upsertSummaryVisibilityPreference(payload, auth, correlationId) {
      return sendKt4Request<
        PatchContactProfileSummaryVisibilityPreferenceRequestV1,
        ContactProfileSummaryVisibilityPreferenceV1
      >(
        {
          method: 'PUT',
          endpoint: '/api/v1/contact-profile/preferences/summary-visibility',
          payload,
          headers: buildKt4AuthHeaders(auth),
          correlationId
        },
        'contact_profile_upsert_summary_visibility_preference_failed'
      );
    }
  };
}
