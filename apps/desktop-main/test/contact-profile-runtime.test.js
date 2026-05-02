'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');

const { createContactProfileRuntime } = require('../dist/contact-profile-runtime.js');

const ACCOUNT = {
  id: 'telegram:account-1',
  platform: 'telegram',
  instanceId: 'account-1',
  externalAccountUid: '6338038143',
  displayName: 'By Count',
  authState: 'authenticated'
};

const CONTACT = {
  id: 'ct-1',
  targetUid: 'peer-1',
  displayName: 'Alice',
  syncStatus: 'synced'
};

const FIELD_SCHEMA = {
  version: 'profile-schema-v1',
  fields: [
    {
      fieldKey: 'language',
      label: '语种',
      type: 'text',
      position: 'core',
      sortOrder: 10,
      color: '#2563eb',
      isEnabled: true
    },
    {
      fieldKey: 'beginTime',
      label: '开始时间',
      type: 'date',
      position: 'core',
      sortOrder: 20,
      color: '#7c3aed',
      isEnabled: true
    }
  ]
};

const TAG_SCHEMA = {
  version: 'tag-schema-v1',
  groups: [{ id: 'qualification', key: 'qualification', label: '资格判断', sortOrder: 10, isEnabled: true }],
  items: [
    {
      id: 'intent-note',
      key: 'intentNote',
      groupId: 'qualification',
      label: '意向判断',
      itemType: 'text',
      color: '#8b5cf6',
      sortOrder: 10,
      showInConversationList: true,
      conversationListOrder: 10,
      isEnabled: true
    }
  ]
};

function createDetail(overrides = {}) {
  return {
    contact: { ...CONTACT, ...(overrides.contact ?? {}) },
    profileData: {
      name: CONTACT.displayName,
      language: 'en-us',
      beginTime: localDateOnlyDaysAgo(1),
      ...(overrides.profileData ?? {})
    },
    schemaVersion: FIELD_SCHEMA.version,
    tagSchemaVersion: TAG_SCHEMA.version,
    tagValues: overrides.tagValues ?? []
  };
}

function localDateOnlyDaysAgo(days) {
  const value = new Date();
  value.setDate(value.getDate() - days);
  return [
    String(value.getFullYear()).padStart(4, '0'),
    String(value.getMonth() + 1).padStart(2, '0'),
    String(value.getDate()).padStart(2, '0')
  ].join('-');
}

function unexpectedMethod(name) {
  return async () => {
    throw new Error(`unexpected_${name}`);
  };
}

function createRuntimeHarness(overrides = {}) {
  const client = {
    info() {
      return {
        serviceName: 'kt4-contact-profile-service',
        baseUrl: 'http://127.0.0.1:18092'
      };
    },
    getEffectiveSchemas: async () => ({
      fieldSchema: FIELD_SCHEMA,
      tagSchema: TAG_SCHEMA,
      capabilities: ['schema-driven-rendering', 'contact-tags-v1']
    }),
    upsertAccountSnapshot: unexpectedMethod('upsertAccountSnapshot'),
    importContactSnapshot: unexpectedMethod('importContactSnapshot'),
    getAccount: unexpectedMethod('getAccount'),
    listContacts: unexpectedMethod('listContacts'),
    getContactProfile: unexpectedMethod('getContactProfile'),
    createContactProfile: unexpectedMethod('createContactProfile'),
    patchContactProfile: unexpectedMethod('patchContactProfile'),
    getFieldSchemas: async () => FIELD_SCHEMA,
    upsertFieldSchemas: unexpectedMethod('upsertFieldSchemas'),
    getTagSchema: async () => TAG_SCHEMA,
    upsertTagSchema: unexpectedMethod('upsertTagSchema'),
    getContactTags: unexpectedMethod('getContactTags'),
    patchContactTags: unexpectedMethod('patchContactTags'),
    getSyncStatus: unexpectedMethod('getSyncStatus'),
    ...overrides.client
  };

  const cacheRuntime = {
    cacheListItems: async () => {},
    cacheDetail: async () => {},
    deleteContact: async () => {},
    findCachedMatch: async () => ({ matched: null, detail: null }),
    ...overrides.cacheRuntime
  };

  const runtime = createContactProfileRuntime({
    client,
    cacheRuntime,
    authRuntime: {
      snapshot() {
        return {
          status: 'authenticated',
          userId: 'user-1',
          deviceId: 'desktop-test-device',
          username: 'tester'
        };
      },
      getAccessToken() {
        return 'test-access-token';
      }
    },
    avatarCacheRuntime: {
      async resolveContactProfileAccount(account) {
        return account;
      },
      async resolveContactProfileListItems(items) {
        return items;
      },
      async resolveContactProfileDetail(detail) {
        return detail;
      }
    }
  });

  return { runtime, client, cacheRuntime };
}

test('getServiceCompatibilitySnapshot probes /schemas/effective and seeds schema caches', async () => {
  let probeCount = 0;
  const { runtime } = createRuntimeHarness({
    client: {
      async getEffectiveSchemas() {
        probeCount += 1;
        return {
          fieldSchema: FIELD_SCHEMA,
          tagSchema: TAG_SCHEMA,
          capabilities: ['schema-driven-rendering', 'contact-tags-v1']
        };
      }
    }
  });

  const snapshot = await runtime.getServiceCompatibilitySnapshot({ forceRefresh: true });
  assert.equal(probeCount, 1);
  assert.equal(snapshot.status, 'ready');
  assert.deepEqual(snapshot.missingCapabilities, []);
  assert.deepEqual(await runtime.getTagSchema(), TAG_SCHEMA);
  assert.deepEqual(await runtime.getFieldSchemas(), FIELD_SCHEMA);
});

test('patchContactProfile sends only profileData and refreshes detail cache', async () => {
  const detail = createDetail({ profileData: { name: 'Alice', language: 'fr' } });
  let receivedPayload;
  let cachedDetail;
  const { runtime } = createRuntimeHarness({
    client: {
      async patchContactProfile(accountId, contactId, payload) {
        receivedPayload = { accountId, contactId, payload };
        return {
          profile: detail,
          compatibility: { syncStatus: 'synced' }
        };
      }
    },
    cacheRuntime: {
      async cacheDetail(_accountId, nextDetail) {
        cachedDetail = nextDetail;
      }
    }
  });

  const result = await runtime.patchContactProfile(ACCOUNT.id, CONTACT.id, {
    profileData: { language: 'fr' }
  });

  assert.deepEqual(receivedPayload, {
    accountId: ACCOUNT.id,
    contactId: CONTACT.id,
    payload: { profileData: { language: 'fr' } }
  });
  assert.deepEqual(result.profile.profileData, detail.profileData);
  assert.deepEqual(cachedDetail.profileData, detail.profileData);
});

test('createContactProfile falls back to snapshot import when create endpoint is unavailable', async () => {
  const createdContact = {
    ...CONTACT,
    id: 'ct-created',
    targetUid: 'runtime-abc',
    displayName: '林菲菲（徒弟）'
  };
  const detail = createDetail({
    contact: createdContact,
    profileData: { name: createdContact.displayName, language: 'en-US' }
  });
  let createCalls = 0;
  let accountSnapshotRequest;
  let importRequest;
  const listRequests = [];
  let detailRequest;
  let cachedDetail;
  const { runtime } = createRuntimeHarness({
    client: {
      async createContactProfile() {
        createCalls += 1;
        throw new Error('404 contact_profile_not_found not found local-error');
      },
      async upsertAccountSnapshot(accountId, payload) {
        accountSnapshotRequest = { accountId, payload };
        return ACCOUNT;
      },
      async importContactSnapshot(accountId, payload) {
        importRequest = { accountId, payload };
        return { accountId, imported: 1, updated: 0, skipped: 0 };
      },
      async listContacts(args) {
        listRequests.push(args);
        return {
          account: ACCOUNT,
          items: [createdContact],
          page: args.page ?? 1,
          pageSize: args.pageSize ?? 20,
          total: 1
        };
      },
      async getContactProfile(accountId, contactId) {
        detailRequest = { accountId, contactId };
        return detail;
      }
    },
    cacheRuntime: {
      async cacheDetail(accountId, nextDetail) {
        cachedDetail = { accountId, detail: nextDetail };
      }
    }
  });

  const result = await runtime.createContactProfile(ACCOUNT.id, {
    targetUid: createdContact.targetUid,
    displayName: createdContact.displayName,
    avatarUrl: 'https://example.test/avatar.png',
    profileData: {
      name: createdContact.displayName,
      language: 'en-US'
    }
  });

  assert.equal(createCalls, 1);
  assert.deepEqual(accountSnapshotRequest, {
    accountId: ACCOUNT.id,
    payload: {
      platform: 'telegram',
      instanceId: 'account-1',
      displayName: ACCOUNT.id,
      authState: 'logged_in',
      capturedAt: importRequest.payload.capturedAt,
      contacts: undefined
    }
  });
  assert.equal(importRequest.accountId, ACCOUNT.id);
  assert.equal(importRequest.payload.platform, 'telegram');
  assert.equal(importRequest.payload.instanceId, 'account-1');
  assert.equal(importRequest.payload.authState, 'logged_in');
  assert.deepEqual(importRequest.payload.contacts, [
    {
      id: createdContact.targetUid,
      contactId: createdContact.targetUid,
      targetUid: createdContact.targetUid,
      displayName: createdContact.displayName,
      avatarUrl: 'https://example.test/avatar.png',
      profileData: {
        name: createdContact.displayName,
        language: 'en-US'
      }
    }
  ]);
  assert.equal(listRequests[0].keyword, createdContact.targetUid);
  assert.deepEqual(detailRequest, { accountId: ACCOUNT.id, contactId: createdContact.id });
  assert.deepEqual(result.profile, detail);
  assert.deepEqual(cachedDetail, { accountId: ACCOUNT.id, detail });
});

test('patchContactTags calls /tags payload shape and evicts stale cached detail', async () => {
  let receivedPayload;
  let deletedContact;
  const { runtime } = createRuntimeHarness({
    client: {
      async patchContactTags(accountId, contactId, payload) {
        receivedPayload = { accountId, contactId, payload };
        return {
          version: TAG_SCHEMA.version,
          values: [{ itemId: 'intent-note', value: '已询价' }]
        };
      }
    },
    cacheRuntime: {
      async deleteContact(accountId, contactId) {
        deletedContact = { accountId, contactId };
      }
    }
  });

  const result = await runtime.patchContactTags(ACCOUNT.id, CONTACT.id, {
    changes: [{ itemId: 'intent-note', value: '已询价' }]
  });

  assert.deepEqual(receivedPayload, {
    accountId: ACCOUNT.id,
    contactId: CONTACT.id,
    payload: { changes: [{ itemId: 'intent-note', value: '已询价' }] }
  });
  assert.deepEqual(result.values, [{ itemId: 'intent-note', value: '已询价' }]);
  assert.deepEqual(deletedContact, { accountId: ACCOUNT.id, contactId: CONTACT.id });
});

test('resolveConversationListDecorations combines profileData and /tags values', async () => {
  const { runtime } = createRuntimeHarness({
    cacheRuntime: {
      async findCachedMatch() {
        return {
          matched: CONTACT,
          detail: createDetail()
        };
      }
    },
    client: {
      async getContactProfile() {
        return createDetail();
      },
      async getContactTags() {
        return {
          version: TAG_SCHEMA.version,
          values: [{ itemId: 'intent-note', value: '已询价', conversationListText: '已询价' }]
        };
      }
    }
  });

  const result = await runtime.resolveConversationListDecorations(ACCOUNT.id, [
    { conversationId: 'peer-1', peerId: 'peer-1', title: 'Alice' }
  ]);

  assert.equal(result.decorations[0].matchedContactId, CONTACT.id);
  assert.deepEqual(
    result.decorations[0].chips.map((chip) => ({ text: chip.text, label: chip.label })),
    [
      { text: '英语（美国）', label: '语种' },
      { text: '第2天', label: '对接天数' },
      { text: '已询价', label: '意向判断' }
    ]
  );
});

test('resolveObservedConversation uses live list matching without old remark fields', async () => {
  const detail = createDetail();
  const { runtime } = createRuntimeHarness({
    cacheRuntime: {
      async findCachedMatch() {
        return { matched: null, detail: null };
      }
    },
    client: {
      async listContacts() {
        return {
          account: ACCOUNT,
          items: [CONTACT],
          page: 1,
          pageSize: 20,
          total: 1
        };
      },
      async getContactProfile() {
        return detail;
      }
    }
  });

  const result = await runtime.resolveObservedConversation({
    accountId: ACCOUNT.id,
    peerId: 'peer-1',
    conversationId: 'peer-1',
    title: 'Alice'
  });

  assert.equal(result.matchSource, 'live');
  assert.deepEqual(result.matched, CONTACT);
  assert.deepEqual(result.detail.profileData, detail.profileData);
});
