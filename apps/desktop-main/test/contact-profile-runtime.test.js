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
    },
    tagColorSnapshotStore: overrides.tagColorSnapshotStore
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

test('createContactProfile surfaces create endpoint errors without snapshot fallback', async () => {
  let createCalls = 0;
  let fallbackCalls = 0;
  const { runtime } = createRuntimeHarness({
    client: {
      async createContactProfile() {
        createCalls += 1;
        throw new Error('404 contact_profile_not_found not found local-error');
      },
      async upsertAccountSnapshot() {
        fallbackCalls += 1;
        throw new Error('unexpected_upsertAccountSnapshot');
      },
      async importContactSnapshot() {
        fallbackCalls += 1;
        throw new Error('unexpected_importContactSnapshot');
      },
      async listContacts() {
        fallbackCalls += 1;
        throw new Error('unexpected_listContacts');
      },
      async getContactProfile() {
        fallbackCalls += 1;
        throw new Error('unexpected_getContactProfile');
      }
    }
  });

  await assert.rejects(
    runtime.createContactProfile(ACCOUNT.id, {
      targetUid: 'runtime-abc',
      displayName: '林菲菲（徒弟）',
      avatarUrl: 'https://example.test/avatar.png',
      profileData: {
        name: '林菲菲（徒弟）',
        language: 'en-US'
      }
    }),
    /404 contact_profile_not_found/
  );

  assert.equal(createCalls, 1);
  assert.equal(fallbackCalls, 0);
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

test('resolveConversationListDecorations uses stable tag color precedence', async () => {
  const colorSchema = {
    version: 'tag-schema-colors-v1',
    groups: [{ id: 'qualification', key: 'qualification', label: '资格判断', sortOrder: 10, isEnabled: true }],
    items: [
      {
        id: 'stage',
        key: 'stage',
        groupId: 'qualification',
        label: '阶段',
        itemType: 'single_select',
        color: '#111111',
        sortOrder: 10,
        showInConversationList: true,
        conversationListOrder: 10,
        isEnabled: true,
        options: [{ id: 'stage-hot', value: 'hot', label: '高意向', color: '#222222', sortOrder: 10, isEnabled: true }]
      },
      {
        id: 'custom',
        key: 'custom',
        groupId: 'qualification',
        label: '自定义',
        itemType: 'multi_select',
        color: '#333333',
        sortOrder: 20,
        showInConversationList: true,
        conversationListOrder: 20,
        isEnabled: true,
        options: [{ id: 'custom-red', value: 'red', label: '红标', color: '#ff0000', sortOrder: 10, isEnabled: true }]
      }
    ]
  };
  const { runtime } = createRuntimeHarness({
    client: {
      async getTagSchema() {
        return colorSchema;
      },
      async getContactProfile() {
        return createDetail();
      },
      async getContactTags() {
        return {
          version: colorSchema.version,
          values: [
            { itemId: 'stage', value: 'hot', color: '#abcdef' },
            { itemId: 'custom', values: ['red'], color: '#123456' }
          ]
        };
      }
    },
    cacheRuntime: {
      async findCachedMatch() {
        return {
          matched: CONTACT,
          detail: createDetail()
        };
      }
    }
  });

  const result = await runtime.resolveConversationListDecorations(
    ACCOUNT.id,
    [{ conversationId: 'peer-1', peerId: 'peer-1', title: 'Alice' }],
    {
      summaryVisibilityOverrides: {
        language: false,
        name: false,
        beginTime: false
      }
    },
    { bypassCache: true }
  );

  assert.deepEqual(
    result.decorations[0].chips.map((chip) => ({ text: chip.text, label: chip.label, color: chip.color })),
    [
      { text: '高意向', label: '阶段', color: '#abcdef' },
      { text: '红标', label: '自定义', color: '#ff0000' }
    ]
  );
});

test('getTagSchema hydrates missing colors from the last known good color snapshot', async () => {
  let writtenSnapshot = null;
  const { runtime } = createRuntimeHarness({
    client: {
      async getTagSchema() {
        return {
          ...TAG_SCHEMA,
          items: [
            {
              ...TAG_SCHEMA.items[0],
              color: '',
              options: [{ id: 'intent-note-hot', value: 'hot', label: '高意向', sortOrder: 10, isEnabled: true }]
            }
          ]
        };
      }
    },
    tagColorSnapshotStore: {
      read() {
        return {
          schemaVersion: TAG_SCHEMA.version,
          colorSignature: 'snapshot-colors',
          itemColors: { 'intent-note': '#8b5cf6' },
          optionColors: { 'intent-note': { hot: '#f97316' } },
          savedAt: '2026-06-22T00:00:00.000Z'
        };
      },
      write(_userId, snapshot) {
        writtenSnapshot = snapshot;
      }
    }
  });

  const schema = await runtime.getTagSchema();
  assert.equal(schema.items[0].color, '#8b5cf6');
  assert.equal(schema.items[0].options[0].color, '#f97316');
  assert.equal(writtenSnapshot.itemColors['intent-note'], '#8b5cf6');
  assert.equal(writtenSnapshot.optionColors['intent-note'].hot, '#f97316');
});

test('upsertTagSchema fails when service drops color fields from the saved schema', async () => {
  const { runtime } = createRuntimeHarness({
    client: {
      async upsertTagSchema(payload) {
        return {
          ...payload,
          items: payload.items.map((item) => ({
            ...item,
            color: undefined,
            options: (item.options ?? []).map((option) => ({ ...option, color: undefined }))
          }))
        };
      }
    }
  });

  await assert.rejects(
    runtime.upsertTagSchema(TAG_SCHEMA),
    /contact_tag_schema_color_not_persisted|contact_tag_schema_option_color_not_persisted/
  );
});

test('patchContactTags fails when service drops requested value color', async () => {
  const { runtime } = createRuntimeHarness({
    client: {
      async patchContactTags() {
        return {
          version: TAG_SCHEMA.version,
          values: [{ itemId: 'intent-note', value: '已询价' }]
        };
      }
    }
  });

  await assert.rejects(
    runtime.patchContactTags(ACCOUNT.id, CONTACT.id, {
      changes: [{ itemId: 'intent-note', value: '已询价', color: '#8b5cf6' }]
    }),
    /contact_tag_value_color_not_persisted:intent-note/
  );
});

test('resolveConversationListDecorations renders cached profileData first and refreshes /tags values', async () => {
  let tagRequestCount = 0;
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
        tagRequestCount += 1;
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
  assert.equal(result.stale, true);
  assert.deepEqual(
    result.decorations[0].chips.map((chip) => ({ text: chip.text, label: chip.label })),
    [
      { text: '🇺🇸 英语', label: '语种' },
      { text: 'Alice', label: '姓名' },
      { text: '第2天', label: '对接天数' }
    ]
  );
  assert.equal(tagRequestCount, 1);

  await new Promise((resolve) => setImmediate(resolve));
  const refreshedResult = await runtime.resolveConversationListDecorations(ACCOUNT.id, [
    { conversationId: 'peer-1', peerId: 'peer-1', title: 'Alice' }
  ], undefined, { bypassCache: true });

  assert.equal(refreshedResult.stale, false);
  assert.deepEqual(
    refreshedResult.decorations[0].chips.map((chip) => ({ text: chip.text, label: chip.label })),
    [
      { text: '🇺🇸 英语', label: '语种' },
      { text: 'Alice', label: '姓名' },
      { text: '第2天', label: '对接天数' },
      { text: '已询价', label: '意向判断' }
    ]
  );
});

test('resolveConversationListDecorations can bypass cached chips during forced refresh', async () => {
  let ageText = '30';
  let findCachedMatchCount = 0;
  const { runtime } = createRuntimeHarness({
    cacheRuntime: {
      async findCachedMatch() {
        findCachedMatchCount += 1;
        return {
          matched: CONTACT,
          detail: createDetail({ profileData: { age: ageText } })
        };
      }
    },
    client: {
      async getContactProfile() {
        return createDetail({ profileData: { age: ageText } });
      },
      async getContactTags() {
        return {
          version: TAG_SCHEMA.version,
          values: []
        };
      }
    }
  });
  const rows = [{ conversationId: 'peer-1', peerId: 'peer-1', title: 'Alice' }];

  const firstResult = await runtime.resolveConversationListDecorations(ACCOUNT.id, rows);
  ageText = '31';
  const cachedResult = await runtime.resolveConversationListDecorations(ACCOUNT.id, rows);
  const forcedResult = await runtime.resolveConversationListDecorations(ACCOUNT.id, rows, undefined, {
    bypassCache: true
  });

  assert.equal(findCachedMatchCount, 3);
  assert.equal(firstResult.stale, true);
  assert.ok(firstResult.decorations[0].chips.some((chip) => chip.label === '年龄' && chip.text === '30'));
  assert.ok(cachedResult.decorations[0].chips.some((chip) => chip.label === '年龄' && chip.text === '30'));
  assert.ok(forcedResult.decorations[0].chips.some((chip) => chip.label === '年龄' && chip.text === '31'));
});

test('resolveConversationListDecorations tolerates null tag values from the service', async () => {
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
          values: null
        };
      }
    }
  });

  const result = await runtime.resolveConversationListDecorations(ACCOUNT.id, [
    { conversationId: 'peer-1', peerId: 'peer-1', title: 'Alice' }
  ], undefined, { bypassCache: true });

  assert.equal(result.decorations[0].matchedContactId, CONTACT.id);
  assert.ok(result.decorations[0].chips.some((chip) => chip.label === '姓名' && chip.text === 'Alice'));
});

test('resolveConversationListDecorations shares first-page lookup and caps title lookup fan-out', async () => {
  const listRequests = [];
  const { runtime } = createRuntimeHarness({
    client: {
      async listContacts(request) {
        listRequests.push(request);
        return {
          account: ACCOUNT,
          items: [],
          page: request.page ?? 1,
          pageSize: request.pageSize ?? 100,
          total: 0
        };
      }
    }
  });
  const rows = Array.from({ length: 20 }, (_value, index) => ({
    conversationId: `peer-miss-${index}`,
    peerId: `peer-miss-${index}`,
    title: `Missing ${index}`
  }));

  const result = await runtime.resolveConversationListDecorations(ACCOUNT.id, rows);
  const firstPageRequests = listRequests.filter((request) => !request.keyword);
  const titleRequests = listRequests.filter((request) => request.keyword);

  assert.equal(result.decorations.length, 20);
  assert.equal(firstPageRequests.length, 1);
  assert.equal(titleRequests.length, 12);
  assert.equal(listRequests[0].keyword, undefined);
});

test('resolveConversationListDecorations shows profile fields by default and allows operator override hiding', async () => {
  const detail = createDetail({
    profileData: {
      name: 'Alice Zhang'
    }
  });
  const { runtime } = createRuntimeHarness({
    cacheRuntime: {
      async findCachedMatch() {
        return {
          matched: CONTACT,
          detail
        };
      }
    },
    client: {
      async getContactProfile() {
        return detail;
      },
      async getContactTags() {
        return {
          version: TAG_SCHEMA.version,
          values: []
        };
      }
    }
  });

  const defaultResult = await runtime.resolveConversationListDecorations(ACCOUNT.id, [
    { conversationId: 'peer-1', peerId: 'peer-1', title: 'Alice' }
  ]);
  assert.ok(
    defaultResult.decorations[0].chips.some((chip) => chip.label === '姓名' && chip.text === 'Alice Zhang')
  );

  const hiddenResult = await runtime.resolveConversationListDecorations(
    ACCOUNT.id,
    [{ conversationId: 'peer-1', peerId: 'peer-1', title: 'Alice' }],
    { summaryVisibilityOverrides: { name: false } }
  );
  assert.equal(
    hiddenResult.decorations[0].chips.some((chip) => chip.label === '姓名'),
    false
  );
});

test('resolveConversationListDecorations applies operator summary visibility overrides', async () => {
  const extendedFieldSchema = {
    ...FIELD_SCHEMA,
    fields: [
      ...FIELD_SCHEMA.fields,
      {
        fieldKey: 'customScore',
        label: '评分',
        type: 'text',
        position: 'extension',
        sortOrder: 30,
        color: '#f59e0b',
        isEnabled: true,
        listVisible: false
      }
    ]
  };
  const detail = createDetail({
    profileData: {
      customScore: 'A级'
    }
  });
  const { runtime } = createRuntimeHarness({
    cacheRuntime: {
      async findCachedMatch() {
        return {
          matched: CONTACT,
          detail
        };
      }
    },
    client: {
      async getFieldSchemas() {
        return extendedFieldSchema;
      },
      async getContactProfile() {
        return detail;
      },
      async getContactTags() {
        return {
          version: TAG_SCHEMA.version,
          values: []
        };
      }
    }
  });

  const result = await runtime.resolveConversationListDecorations(
    ACCOUNT.id,
    [{ conversationId: 'peer-1', peerId: 'peer-1', title: 'Alice' }],
    {
      summaryVisibilityOverrides: {
        language: false,
        name: false,
        beginTime: false,
        customScore: true
      }
    }
  );

  assert.deepEqual(
    result.decorations[0].chips.map((chip) => ({ text: chip.text, label: chip.label })),
    [{ text: 'A级', label: '评分' }]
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
