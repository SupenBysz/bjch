'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');

const { createContactProfileRuntime } = require('../dist/contact-profile-runtime.js');

const ACCOUNT = {
  id: 'telegram:5864ab82-7b2d-473c-8d01-717bb6409546',
  platform: 'telegram',
  instanceId: '5864ab82-7b2d-473c-8d01-717bb6409546',
  sessionId: '5864ab82-7b2d-473c-8d01-717bb6409546',
  externalAccountUid: '6338038143',
  displayName: 'By Count',
  authState: 'authenticated'
};

const CONTACT = {
  id: 'ct_e512af4e2ac82651608688a8bb5b404c3b1021a0',
  targetUid: '技术小组协同',
  displayName: '技术小组协同',
  remarkName: '技术小组协同',
  tags: ['cache-match-dev-refresh-20260402'],
  syncStatus: 'synced'
};

function createDetail(overrides = {}) {
  const {
    contact: contactOverrides = {},
    profileCore: profileCoreOverrides = {},
    profileExtensions: profileExtensionsOverrides = {},
    ...restOverrides
  } = overrides;
  return {
    contact: {
      ...CONTACT,
      ...contactOverrides
    },
    profileCore: {
      displayName: CONTACT.displayName,
      remarkName: CONTACT.remarkName,
      conversationId: CONTACT.displayName,
      kind: 'user',
      otherRemark: '',
      peerId: '',
      ...profileCoreOverrides
    },
    profileExtensions: {
      ...profileExtensionsOverrides
    },
    fieldSchemaId: 'default-v1',
    ...restOverrides
  };
}

function createListResponse() {
  return {
    account: { ...ACCOUNT },
    items: [{ ...CONTACT }],
    page: 1,
    pageSize: 20,
    total: 1
  };
}

function createDeferred() {
  let resolve;
  let reject;
  const promise = new Promise((nextResolve, nextReject) => {
    resolve = nextResolve;
    reject = nextReject;
  });
  return { promise, resolve, reject };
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
        serviceName: 'kt3-contact-profile-service',
        baseUrl: 'http://127.0.0.1:8096'
      };
    },
    upsertAccountSnapshot: unexpectedMethod('upsertAccountSnapshot'),
    getAccount: unexpectedMethod('getAccount'),
    listContacts: unexpectedMethod('listContacts'),
    getContactProfile: unexpectedMethod('getContactProfile'),
    createContactProfile: unexpectedMethod('createContactProfile'),
    updateContactProfile: unexpectedMethod('updateContactProfile'),
    getFieldSchemas: unexpectedMethod('getFieldSchemas'),
    getTagSchema: unexpectedMethod('getTagSchema'),
    upsertTagSchema: unexpectedMethod('upsertTagSchema'),
    getContactTagValues: unexpectedMethod('getContactTagValues'),
    patchContactTagValues: unexpectedMethod('patchContactTagValues'),
    getSyncStatus: unexpectedMethod('getSyncStatus'),
    triggerLegacyImport: unexpectedMethod('triggerLegacyImport'),
    ...overrides.client
  };

  const cacheRuntime = {
    cacheListItems: async () => {},
    cacheDetail: async () => {},
    deleteContact: async () => {},
    findCachedMatch: async () => ({
      matched: null,
      detail: null
    }),
    ...overrides.cacheRuntime
  };

  const runtime = createContactProfileRuntime({
    client,
    cacheRuntime,
    authRuntime: {
      snapshot() {
        return {
          status: 'authenticated',
          userId: '2033502878064312321',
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

  return {
    runtime,
    client,
    cacheRuntime
  };
}

function flushAsyncWork() {
  return new Promise((resolve) => {
    setImmediate(resolve);
  });
}

test('findCachedMatch waits for stale cached match deletion before returning null', async () => {
  const deletion = createDeferred();
  const deleteCalls = [];
  let listCallCount = 0;

  const { runtime } = createRuntimeHarness({
    client: {
      async listContacts() {
        listCallCount += 1;
        if (listCallCount === 1) {
          return createListResponse();
        }
        throw new Error('network_down');
      },
      async getContactProfile() {
        throw new Error('{"code":"not_found","message":"not found"}');
      }
    },
    cacheRuntime: {
      async findCachedMatch() {
        return {
          matched: { ...CONTACT },
          detail: createDetail(),
          cachedAt: '2026-04-02T06:09:29.791Z'
        };
      },
      async deleteContact(accountId, contactId) {
        deleteCalls.push({ accountId, contactId });
        await deletion.promise;
      }
    }
  });

  await runtime.listContacts({
    accountId: ACCOUNT.id,
    page: 1,
    pageSize: 20
  });

  const pending = runtime.findCachedMatch({
    accountId: ACCOUNT.id,
    conversationId: CONTACT.displayName,
    title: CONTACT.displayName
  });

  let settled = false;
  void pending.finally(() => {
    settled = true;
  });

  await flushAsyncWork();

  assert.deepEqual(deleteCalls, [
    {
      accountId: ACCOUNT.id,
      contactId: CONTACT.id
    }
  ]);
  assert.equal(settled, false);

  deletion.resolve();
  const result = await pending;

  assert.deepEqual(result, {
    matched: null,
    detail: null
  });

  const fallback = await runtime.listContacts({
    accountId: ACCOUNT.id,
    page: 1,
    pageSize: 20
  });

  assert.deepEqual(fallback.items, []);
  assert.equal(fallback.total, 0);
});

test('getContactProfile awaits stale detail deletion and evicts in-memory cache', async () => {
  const deletion = createDeferred();
  const deleteCalls = [];
  let detailCallCount = 0;

  const { runtime } = createRuntimeHarness({
    client: {
      async getContactProfile() {
        detailCallCount += 1;
        if (detailCallCount === 1) {
          return createDetail();
        }
        if (detailCallCount === 2) {
          throw new Error('{"code":"not_found","message":"not found"}');
        }
        throw new Error('network_down');
      }
    },
    cacheRuntime: {
      async deleteContact(accountId, contactId) {
        deleteCalls.push({ accountId, contactId });
        await deletion.promise;
      }
    }
  });

  const initial = await runtime.getContactProfile(ACCOUNT.id, CONTACT.id);
  assert.equal(initial.contact.id, CONTACT.id);

  const pending = runtime.getContactProfile(ACCOUNT.id, CONTACT.id);
  let settled = false;
  void pending.catch(() => {}).finally(() => {
    settled = true;
  });

  await flushAsyncWork();

  assert.deepEqual(deleteCalls, [
    {
      accountId: ACCOUNT.id,
      contactId: CONTACT.id
    }
  ]);
  assert.equal(settled, false);

  deletion.resolve();

  await assert.rejects(pending, /not[_ ]found/i);
  await assert.rejects(
    runtime.getContactProfile(ACCOUNT.id, CONTACT.id),
    /network_down/i
  );
});

test('patchContactTagValues waits for stale cached detail deletion before resolving', async () => {
  const deletion = createDeferred();
  const deleteCalls = [];

  const { runtime } = createRuntimeHarness({
    client: {
      async patchContactTagValues() {
        return {
          version: 'kt3-tag-v1',
          values: [{ itemId: 'intent-note', value: '已询价' }]
        };
      }
    },
    cacheRuntime: {
      async deleteContact(accountId, contactId) {
        deleteCalls.push({ accountId, contactId });
        await deletion.promise;
      }
    }
  });

  const pending = runtime.patchContactTagValues(ACCOUNT.id, CONTACT.id, {
    changes: [{ itemId: 'intent-note', value: '已询价' }]
  });
  let settled = false;
  void pending.finally(() => {
    settled = true;
  });

  await flushAsyncWork();

  assert.deepEqual(deleteCalls, [
    {
      accountId: ACCOUNT.id,
      contactId: CONTACT.id
    }
  ]);
  assert.equal(settled, false);

  deletion.resolve();
  const result = await pending;

  assert.deepEqual(result, {
    version: 'kt3-tag-v1',
    values: [{ itemId: 'intent-note', value: '已询价' }]
  });
});

test('getServiceCompatibilitySnapshot marks old contact-profile service as incompatible and caches the probe', async () => {
  let getTagSchemaCalls = 0;
  const { runtime } = createRuntimeHarness({
    client: {
      async getTagSchema() {
        getTagSchemaCalls += 1;
        throw new Error('404 page not found');
      }
    }
  });

  const first = await runtime.getServiceCompatibilitySnapshot();
  const second = await runtime.getServiceCompatibilitySnapshot();

  assert.equal(getTagSchemaCalls, 1);
  assert.equal(first.status, 'incompatible');
  assert.deepEqual(first.capabilities, []);
  assert.deepEqual(first.requiredCapabilities, ['contact-tag-schema-v1', 'contact-tag-values-v1']);
  assert.deepEqual(first.missingCapabilities, ['contact-tag-schema-v1', 'contact-tag-values-v1']);
  assert.match(first.lastError, /404 page not found/i);
  assert.equal(second.status, 'incompatible');
});

test('getServiceCompatibilitySnapshot marks tag capabilities ready and seeds the tag schema cache', async () => {
  let getTagSchemaCalls = 0;
  const schema = {
    version: 'kt3-tag-v1',
    groups: [],
    items: []
  };
  const { runtime } = createRuntimeHarness({
    client: {
      async getTagSchema() {
        getTagSchemaCalls += 1;
        return schema;
      }
    }
  });

  const snapshot = await runtime.getServiceCompatibilitySnapshot();
  const cachedSchema = await runtime.getTagSchema();

  assert.equal(snapshot.status, 'ready');
  assert.deepEqual(snapshot.capabilities, ['contact-tag-schema-v1', 'contact-tag-values-v1']);
  assert.deepEqual(snapshot.missingCapabilities, []);
  assert.equal(getTagSchemaCalls, 1);
  assert.deepEqual(cachedSchema, schema);
});

test('resolveConversationListDecorations flattens enabled KT3 tag values even when list toggles are off', async () => {
  const schema = {
    version: 'kt3-tag-v1',
    groups: [],
    items: [
      {
        id: 'lead-stage',
        key: 'leadStage',
        label: 'Lead Stage',
        itemType: 'single_select',
        color: '#7c3aed',
        sortOrder: 20,
        showInConversationList: false,
        conversationListOrder: 10,
        placeholderText: '请选择阶段',
        options: [
          { id: 'stage-new', value: 'new', label: 'New', color: '#94a3b8', sortOrder: 10, isEnabled: true },
          { id: 'stage-qualified', value: 'qualified', label: 'Qualified', color: '#16a34a', sortOrder: 20, isEnabled: true }
        ],
        isEnabled: true,
        isLegacyCompatible: true,
        legacyBindingKey: 'remarkIntention'
      },
      {
        id: 'intent-note',
        key: 'intentNote',
        label: 'Intent Note',
        itemType: 'text',
        color: '#0f766e',
        sortOrder: 10,
        showInConversationList: false,
        conversationListOrder: 20,
        placeholderText: '请输入意向',
        isEnabled: true,
        isLegacyCompatible: true,
        legacyBindingKey: 'remarkIntention'
      },
      {
        id: 'interest-topics',
        key: 'interestTopics',
        label: 'Interest Topics',
        itemType: 'multi_select',
        color: '#1d4ed8',
        sortOrder: 30,
        showInConversationList: false,
        conversationListOrder: 30,
        options: [
          { id: 'topic-agent', value: 'agent', label: 'Agent', color: '#2563eb', sortOrder: 10, isEnabled: true },
          { id: 'topic-saas', value: 'saas', label: 'SaaS', color: '#9333ea', sortOrder: 20, isEnabled: true }
        ],
        isEnabled: true,
        isLegacyCompatible: false
      },
      {
        id: 'next-step',
        key: 'nextStep',
        label: 'Next Step',
        itemType: 'text',
        color: '#db2777',
        sortOrder: 40,
        showInConversationList: false,
        conversationListOrder: 40,
        placeholderText: '请输入下一步动作',
        isEnabled: true,
        isLegacyCompatible: false
      },
      {
        id: 'divider-hidden',
        key: 'dividerHidden',
        label: 'Divider',
        itemType: 'divider',
        color: '#94a3b8',
        sortOrder: 40,
        showInConversationList: false,
        conversationListOrder: 40,
        isEnabled: true,
        isLegacyCompatible: false
      }
    ]
  };

  const { runtime } = createRuntimeHarness({
    client: {
      async getTagSchema() {
        return schema;
      },
      async getContactProfile() {
        return createDetail();
      },
      async getContactTagValues() {
        return {
          version: 'kt3-tag-v1',
          values: [
            { itemId: 'lead-stage', value: 'qualified' },
            { itemId: 'intent-note', value: '已询价', color: '#dc2626' },
            { itemId: 'interest-topics', values: ['saas', 'agent'] },
            { itemId: 'next-step', value: '明早回访', color: '#db2777' }
          ]
        };
      }
    },
    cacheRuntime: {
      async findCachedMatch() {
        return {
          matched: { ...CONTACT },
          detail: createDetail(),
          cachedAt: '2026-04-03T03:00:00.000Z'
        };
      }
    }
  });

  const result = await runtime.resolveConversationListDecorations(ACCOUNT.id, [
    {
      conversationId: 'peer:6338038143',
      peerId: 'peer:6338038143',
      title: CONTACT.displayName
    }
  ]);

  assert.deepEqual(result, {
    decorations: [
      {
        conversationId: 'peer:6338038143',
        matchedContactId: CONTACT.id,
        chips: [
          { text: '已询价', color: '#dc2626', label: 'Intent Note' },
          { text: 'Qualified', color: '#16a34a', label: 'Lead Stage' },
          { text: 'Agent', color: '#2563eb', label: 'Interest Topics' },
          { text: 'SaaS', color: '#9333ea', label: 'Interest Topics' },
          { text: '明早回访', color: '#db2777', label: 'Next Step' }
        ]
      }
    ]
  });
});

test('resolveConversationListDecorations prefers service-provided conversationListText', async () => {
  const schema = {
    version: 'kt3-tag-v1',
    groups: [],
    items: [
      {
        id: 'begin-time',
        key: 'beginTime',
        label: 'Begin Time',
        itemType: 'date',
        color: '#2563eb',
        sortOrder: 10,
        showInConversationList: true,
        conversationListOrder: 10,
        placeholderText: '请选择开始时间',
        isEnabled: true,
        isLegacyCompatible: true,
        legacyBindingKey: 'beginTime'
      }
    ]
  };

  const { runtime } = createRuntimeHarness({
    client: {
      async getTagSchema() {
        return schema;
      },
      async getContactTagValues() {
        return {
          version: 'kt3-tag-v1',
          values: [
            {
              itemId: 'begin-time',
              value: '2025-11-27 16:00:00',
              conversationListText: '第127天',
              color: '#2563eb'
            }
          ]
        };
      }
    },
    cacheRuntime: {
      async findCachedMatch() {
        return {
          matched: { ...CONTACT },
          detail: createDetail(),
          cachedAt: '2026-04-03T03:00:00.000Z'
        };
      }
    }
  });

  const result = await runtime.resolveConversationListDecorations(ACCOUNT.id, [
    {
      conversationId: 'peer:6338038143',
      peerId: 'peer:6338038143',
      title: CONTACT.displayName
    }
  ]);

  assert.deepEqual(result, {
    decorations: [
      {
        conversationId: 'peer:6338038143',
        matchedContactId: CONTACT.id,
        chips: [{ text: '第127天', color: '#2563eb', label: 'Begin Time' }]
      }
    ]
  });
});

test('resolveConversationListDecorations includes language and days from profileCore during normal tag resolution', async () => {
  const originalDateNow = Date.now;
  Date.now = () => Date.parse('2026-04-06T12:00:00.000Z');

  try {
    const { runtime } = createRuntimeHarness({
      client: {
        async getTagSchema() {
          return {
            version: 'kt3-tag-v1',
            groups: [],
            items: [
              {
                id: 'budget-range',
                key: 'budgetRange',
                label: 'Budget Range',
                itemType: 'text',
                color: '#f97316',
                sortOrder: 10,
                showInConversationList: true,
                conversationListOrder: 10,
                isEnabled: true,
                isLegacyCompatible: true,
                legacyBindingKey: 'remarkRechargeAmount'
              }
            ]
          };
        },
        async getContactTagValues() {
          return {
            version: 'kt3-tag-v1',
            values: [{ itemId: 'budget-range', value: '22222', color: '#f97316' }]
          };
        }
      },
      cacheRuntime: {
        async findCachedMatch() {
          return {
            matched: { ...CONTACT },
            detail: createDetail({
              profileCore: {
                language: 'en',
                beginTime: '2026-04-05T00:00:00.000Z'
              }
            }),
            cachedAt: '2026-04-06T03:00:00.000Z'
          };
        }
      }
    });

    const result = await runtime.resolveConversationListDecorations(ACCOUNT.id, [
      {
        conversationId: 'peer:6338038143',
        peerId: 'peer:6338038143',
        title: CONTACT.displayName
      }
    ]);

    assert.deepEqual(result, {
      decorations: [
        {
          conversationId: 'peer:6338038143',
          matchedContactId: CONTACT.id,
          chips: [
            { text: '英语', color: '#2563eb', label: '语种' },
            { text: '第2天', color: '#7c3aed', label: '开始时间' },
            { text: '22222', color: '#f97316', label: 'Budget Range' }
          ]
        }
      ]
    });
  } finally {
    Date.now = originalDateNow;
  }
});

test('resolveConversationListDecorations normalizes regional language codes to labels', async () => {
  const originalDateNow = Date.now;
  Date.now = () => Date.parse('2026-04-06T12:00:00.000Z');

  try {
    const { runtime } = createRuntimeHarness({
      client: {
        async getTagSchema() {
          return {
            version: 'kt3-tag-v1',
            groups: [],
            items: []
          };
        },
        async getContactTagValues() {
          return {
            version: 'kt3-tag-v1',
            values: []
          };
        }
      },
      cacheRuntime: {
        async findCachedMatch() {
          return {
            matched: { ...CONTACT },
            detail: createDetail({
              profileCore: {
                language: 'EN-US',
                beginTime: '2026-04-05T00:00:00.000Z'
              }
            }),
            cachedAt: '2026-04-03T03:00:00.000Z'
          };
        }
      }
    });

    const result = await runtime.resolveConversationListDecorations(ACCOUNT.id, [
      {
        conversationId: 'peer:6338038143',
        peerId: 'peer:6338038143',
        title: CONTACT.displayName
      }
    ]);

    assert.deepEqual(result, {
      decorations: [
        {
          conversationId: 'peer:6338038143',
          matchedContactId: CONTACT.id,
          chips: [
            { text: '英语（美国）', color: '#2563eb', label: '语种' },
            { text: '第2天', color: '#7c3aed', label: '开始时间' }
          ]
        }
      ]
    });
  } finally {
    Date.now = originalDateNow;
  }
});

test('resolveConversationListDecorations uses persisted field schema colors for projected profile chips', async () => {
  const originalDateNow = Date.now;
  Date.now = () => Date.parse('2026-04-06T12:00:00.000Z');

  try {
    const { runtime } = createRuntimeHarness({
      client: {
        async getFieldSchemas() {
          return {
            version: 'default-v1',
            fields: [
              {
                fieldKey: 'language',
                label: '语种',
                type: 'string',
                position: 'left',
                sortOrder: 10,
                color: '#123456',
                isLegacyCompatible: true,
                isEnabled: true
              },
              {
                fieldKey: 'beginTime',
                label: '开始时间',
                type: 'date',
                position: 'left',
                sortOrder: 20,
                color: '#654321',
                isLegacyCompatible: true,
                isEnabled: true
              },
              {
                fieldKey: 'remarkRechargeAmount',
                label: '购买金额',
                type: 'string',
                position: 'left',
                sortOrder: 30,
                color: '#abcdef',
                isLegacyCompatible: true,
                isEnabled: true
              }
            ]
          };
        },
        async getTagSchema() {
          return {
            version: 'kt3-tag-v1',
            groups: [],
            items: [
              {
                id: 'budget-range',
                key: 'budgetRange',
                label: 'Budget Range',
                itemType: 'text',
                color: '#f97316',
                sortOrder: 10,
                showInConversationList: true,
                conversationListOrder: 10,
                isEnabled: true,
                isLegacyCompatible: true,
                legacyBindingKey: 'remarkRechargeAmount'
              }
            ]
          };
        },
        async getContactTagValues() {
          return {
            version: 'kt3-tag-v1',
            values: []
          };
        }
      },
      cacheRuntime: {
        async findCachedMatch() {
          return {
            matched: { ...CONTACT },
            detail: createDetail({
              profileCore: {
                language: 'en',
                beginTime: '2026-04-05T00:00:00.000Z',
                remarkRechargeAmount: '22222'
              }
            }),
            cachedAt: '2026-04-06T03:00:00.000Z'
          };
        }
      }
    });

    const result = await runtime.resolveConversationListDecorations(ACCOUNT.id, [
      {
        conversationId: 'peer:6338038143',
        peerId: 'peer:6338038143',
        title: CONTACT.displayName
      }
    ]);

    assert.deepEqual(result, {
      decorations: [
        {
          conversationId: 'peer:6338038143',
          matchedContactId: CONTACT.id,
          chips: [
            { text: '英语', color: '#123456', label: '语种' },
            { text: '第2天', color: '#654321', label: '开始时间' },
            { text: '22222', color: '#abcdef', label: '预算区间' }
          ]
        }
      ]
    });
  } finally {
    Date.now = originalDateNow;
  }
});

test('resolveConversationListDecorations keeps language and days when schema items are empty', async () => {
  const originalDateNow = Date.now;
  Date.now = () => Date.parse('2026-04-06T12:00:00.000Z');

  try {
    const { runtime } = createRuntimeHarness({
      client: {
        async getTagSchema() {
          return {
            version: 'kt3-tag-v1',
            groups: [],
            items: []
          };
        }
      },
      cacheRuntime: {
        async findCachedMatch() {
          return {
            matched: { ...CONTACT },
            detail: createDetail({
              profileCore: {
                language: 'en',
                beginTime: '2026-04-05T00:00:00.000Z'
              }
            }),
            cachedAt: '2026-04-06T03:00:00.000Z'
          };
        }
      }
    });

    const result = await runtime.resolveConversationListDecorations(ACCOUNT.id, [
      {
        conversationId: 'peer:6338038143',
        peerId: 'peer:6338038143',
        title: CONTACT.displayName
      }
    ]);

    assert.deepEqual(result, {
      decorations: [
        {
          conversationId: 'peer:6338038143',
          matchedContactId: CONTACT.id,
          chips: [
            { text: '英语', color: '#2563eb', label: '语种' },
            { text: '第2天', color: '#7c3aed', label: '开始时间' }
          ]
        }
      ]
    });
  } finally {
    Date.now = originalDateNow;
  }
});

test('resolveConversationListDecorations projects mapped KT3 profile fields in legacy-compatible order', async () => {
  const originalDateNow = Date.now;
  Date.now = () => Date.parse('2026-04-07T12:00:00.000Z');

  try {
    const { runtime } = createRuntimeHarness({
      client: {
        async getTagSchema() {
          return {
            version: 'kt3-tag-v1',
            groups: [],
            items: [
              {
                id: 'source-channel',
                key: 'sourceChannel',
                label: 'Source Channel',
                itemType: 'text',
                color: '#0ea5e9',
                sortOrder: 10,
                showInConversationList: true,
                conversationListOrder: 10,
                isEnabled: true,
                isLegacyCompatible: true,
                legacyBindingKey: 'remarkLocation'
              },
              {
                id: 'intent-note',
                key: 'intentNote',
                label: 'Intent Note',
                itemType: 'text',
                color: '#8b5cf6',
                sortOrder: 20,
                showInConversationList: true,
                conversationListOrder: 20,
                isEnabled: true,
                isLegacyCompatible: true,
                legacyBindingKey: 'remarkIntention'
              },
              {
                id: 'budget-range',
                key: 'budgetRange',
                label: 'Budget Range',
                itemType: 'text',
                color: '#f97316',
                sortOrder: 30,
                showInConversationList: true,
                conversationListOrder: 30,
                isEnabled: true,
                isLegacyCompatible: true,
                legacyBindingKey: 'remarkRechargeAmount'
              },
              {
                id: 'next-step',
                key: 'nextStep',
                label: 'Next Step',
                itemType: 'text',
                color: '#db2777',
                sortOrder: 40,
                showInConversationList: true,
                conversationListOrder: 40,
                isEnabled: true,
                isLegacyCompatible: false
              }
            ]
          };
        },
        async getContactTagValues() {
          return {
            version: 'kt3-tag-v1',
            values: [
              { itemId: 'source-channel', value: '66', color: '#0ea5e9' },
              { itemId: 'intent-note', value: '1', color: '#8b5cf6' },
              { itemId: 'budget-range', value: '22222', color: '#f97316' },
              { itemId: 'next-step', value: '明早回访', color: '#db2777' }
            ]
          };
        }
      },
      cacheRuntime: {
        async findCachedMatch() {
          return {
            matched: { ...CONTACT },
            detail: createDetail({
              profileCore: {
                language: 'en',
                remarkName: '111',
                remarkAge: '22',
                remarkIncome: '33',
                remarkProfession: '44',
                remarkLike: '55',
                remarkLocation: '66',
                remarkNationality: '77',
                beginTime: '2026-01-19T00:00:00.000Z',
                remarkMaritalStatus: '1',
                remarkCutCount: '2',
                remarkIntention: '1',
                remarkTransactionAccount: '122',
                remarkVirtualPlatform: '2131',
                remarkRechargeAmount: '22222',
                otherRemark: '6666'
              }
            }),
            cachedAt: '2026-04-07T03:00:00.000Z'
          };
        }
      }
    });

    const result = await runtime.resolveConversationListDecorations(ACCOUNT.id, [
      {
        conversationId: 'peer:6338038143',
        peerId: 'peer:6338038143',
        title: CONTACT.displayName
      }
    ]);

    assert.deepEqual(result, {
      decorations: [
        {
          conversationId: 'peer:6338038143',
          matchedContactId: CONTACT.id,
          chips: [
            { text: '英语', color: '#2563eb', label: '语种' },
            { text: '111', color: '#22c55e', label: '姓名' },
            { text: '22', color: '#84cc16', label: '年龄' },
            { text: '33', color: '#f97316', label: '收入' },
            { text: '44', color: '#64748b', label: '职业' },
            { text: '55', color: '#334155', label: '爱好' },
            { text: '66', color: '#0ea5e9', label: 'Source Channel' },
            { text: '77', color: '#1d4ed8', label: '国籍' },
            { text: '第79天', color: '#7c3aed', label: '开始时间' },
            { text: '已婚', color: '#ec4899', label: '婚姻状态' },
            { text: '已买:2', color: '#d97706', label: '购买状态' },
            { text: '1', color: '#8b5cf6', label: 'Intent Note' },
            { text: '122', color: '#475569', label: '交易账号' },
            { text: '2131', color: '#0f172a', label: '虚拟平台' },
            { text: '22222', color: '#f97316', label: 'Budget Range' },
            { text: '6666', color: '#64748b', label: '其他备注' },
            { text: '明早回访', color: '#db2777', label: 'Next Step' }
          ]
        }
      ]
    });
  } finally {
    Date.now = originalDateNow;
  }
});

test('patchContactTagValues invalidates cached conversation list decorations', async () => {
  let tagValuesCalls = 0;
  const { runtime } = createRuntimeHarness({
    client: {
      async getTagSchema() {
        return {
          version: 'kt3-tag-v1',
          groups: [],
          items: [
            {
              id: 'intent-note',
              key: 'intentNote',
              label: 'Intent Note',
              itemType: 'text',
              color: '#7c3aed',
              sortOrder: 10,
              showInConversationList: true,
              conversationListOrder: 10,
              placeholderText: '请输入意向',
              isEnabled: true,
              isLegacyCompatible: true,
              legacyBindingKey: 'remarkIntention'
            }
          ]
        };
      },
      async getContactProfile() {
        return createDetail();
      },
      async getContactTagValues() {
        tagValuesCalls += 1;
        return {
          version: 'kt3-tag-v1',
          values: [
            {
              itemId: 'intent-note',
              value: tagValuesCalls === 1 ? '已询价' : '已加客服',
              color: '#7c3aed'
            }
          ]
        };
      },
      async patchContactTagValues() {
        return {
          version: 'kt3-tag-v1',
          values: [{ itemId: 'intent-note', value: '已加客服', color: '#7c3aed' }]
        };
      }
    },
    cacheRuntime: {
      async findCachedMatch() {
        return {
          matched: { ...CONTACT },
          detail: createDetail(),
          cachedAt: '2026-04-03T03:00:00.000Z'
        };
      }
    }
  });

  const first = await runtime.resolveConversationListDecorations(ACCOUNT.id, [
    { conversationId: 'peer:6338038143', peerId: 'peer:6338038143', title: CONTACT.displayName }
  ]);
  await runtime.patchContactTagValues(ACCOUNT.id, CONTACT.id, {
    changes: [{ itemId: 'intent-note', value: '已加客服', color: '#7c3aed' }]
  });
  const second = await runtime.resolveConversationListDecorations(ACCOUNT.id, [
    { conversationId: 'peer:6338038143', peerId: 'peer:6338038143', title: CONTACT.displayName }
  ]);

  assert.equal(tagValuesCalls, 1);
  assert.equal(first.decorations[0].chips[0].text, '已询价');
  assert.equal(second.decorations[0].chips[0].text, '已加客服');
});

test('resolveConversationListDecorations falls back to remote list matching when cache has no match', async () => {
  const listCalls = [];
  const schema = {
    version: 'kt3-tag-v1',
    groups: [],
    items: [
      {
        id: 'begin-time',
        key: 'beginTime',
        label: 'Begin Time',
        itemType: 'text',
        color: '#2563eb',
        sortOrder: 10,
        showInConversationList: true,
        conversationListOrder: 10,
        placeholderText: '请输入开始时间',
        isEnabled: true,
        isLegacyCompatible: true,
        legacyBindingKey: 'beginTime'
      }
    ]
  };

  const { runtime } = createRuntimeHarness({
    client: {
      async getTagSchema() {
        return schema;
      },
      async listContacts(args) {
        listCalls.push({
          keyword: args.keyword ?? null,
          pageSize: args.pageSize
        });
        if (args.keyword) {
          return {
            account: { ...ACCOUNT },
            items: [],
            page: 1,
            pageSize: args.pageSize ?? 20,
            total: 0
          };
        }
        return {
          account: { ...ACCOUNT },
          items: [
            {
              id: 'ct_remote_match',
              targetUid: '-3490819984',
              displayName: '-3490819984',
              remarkName: null,
              tags: [],
              syncStatus: 'synced'
            }
          ],
          page: 1,
          pageSize: args.pageSize ?? 100,
          total: 1
        };
      },
      async getContactTagValues(accountId, contactId) {
        assert.equal(accountId, ACCOUNT.id);
        assert.equal(contactId, 'ct_remote_match');
        return {
          version: 'kt3-tag-v1',
          values: [{ itemId: 'begin-time', value: '第127天', color: '#dc2626' }]
        };
      }
    },
    cacheRuntime: {
      async findCachedMatch() {
        return {
          matched: null,
          detail: null
        };
      }
    }
  });

  const result = await runtime.resolveConversationListDecorations(ACCOUNT.id, [
    {
      conversationId: '-1003490819984',
      peerId: '-1003490819984',
      title: '牛马AI引擎'
    }
  ]);

  assert.deepEqual(listCalls, [
    { keyword: '牛马AI引擎', pageSize: 20 },
    { keyword: null, pageSize: 100 }
  ]);
  assert.deepEqual(result, {
    decorations: [
      {
        conversationId: '-1003490819984',
        matchedContactId: 'ct_remote_match',
        chips: [{ text: '第127天', color: '#dc2626', label: 'Begin Time' }]
      }
    ]
  });
});

test('resolveConversationListDecorations normalizes Telegram user route ids before cache matching', async () => {
  const cacheArgs = [];
  const { runtime } = createRuntimeHarness({
    client: {
      async getTagSchema() {
        return {
          version: 'kt3-tag-v1',
          groups: [],
          items: [
            {
              id: 'intent-note',
              key: 'intentNote',
              label: 'Intent Note',
              itemType: 'text',
              color: '#7c3aed',
              sortOrder: 10,
              showInConversationList: true,
              conversationListOrder: 10,
              placeholderText: '请输入意向',
              isEnabled: true,
              isLegacyCompatible: true,
              legacyBindingKey: 'remarkIntention'
            }
          ]
        };
      },
      async getContactProfile() {
        return {
          contact: {
            id: 'ct_user_route',
            targetUid: '6338038143',
            displayName: 'By Count',
            remarkName: 'By Count',
            tags: [],
            syncStatus: 'synced'
          },
          profileCore: {
            displayName: 'By Count',
            remarkName: 'By Count',
            conversationId: '6338038143',
            kind: 'user',
            peerId: '6338038143'
          },
          profileExtensions: {},
          fieldSchemaId: 'default-v1'
        };
      },
      async getContactTagValues(accountId, contactId) {
        assert.equal(accountId, ACCOUNT.id);
        assert.equal(contactId, 'ct_user_route');
        return {
          version: 'kt3-tag-v1',
          values: [{ itemId: 'intent-note', value: '已加客服', color: '#7c3aed' }]
        };
      }
    },
    cacheRuntime: {
      async findCachedMatch(args) {
        cacheArgs.push({ ...args });
        return {
          matched: {
            id: 'ct_user_route',
            targetUid: '6338038143',
            displayName: 'By Count',
            remarkName: 'By Count',
            tags: [],
            syncStatus: 'synced'
          },
          detail: null,
          cachedAt: '2026-04-06T09:00:00.000Z'
        };
      }
    }
  });

  const result = await runtime.resolveConversationListDecorations(ACCOUNT.id, [
    {
      conversationId: '#/im?p=u6338038143',
      peerId: '#/im?p=u6338038143',
      title: 'By Count'
    }
  ]);

  assert.deepEqual(cacheArgs, [
    {
      accountId: ACCOUNT.id,
      peerId: '6338038143',
      conversationId: '6338038143',
      title: 'By Count'
    }
  ]);
  assert.deepEqual(result, {
    decorations: [
      {
        conversationId: '#/im?p=u6338038143',
        matchedContactId: 'ct_user_route',
        chips: [{ text: '已加客服', color: '#7c3aed', label: 'Intent Note' }]
      }
    ]
  });
});

test('resolveConversationListDecorations matches Telegram channel routes through normalized target uid candidates', async () => {
  const listCalls = [];
  const { runtime } = createRuntimeHarness({
    client: {
      async getTagSchema() {
        return {
          version: 'kt3-tag-v1',
          groups: [],
          items: [
            {
              id: 'begin-time',
              key: 'beginTime',
              label: 'Begin Time',
              itemType: 'text',
              color: '#2563eb',
              sortOrder: 10,
              showInConversationList: true,
              conversationListOrder: 10,
              placeholderText: '请输入开始时间',
              isEnabled: true,
              isLegacyCompatible: true,
              legacyBindingKey: 'beginTime'
            }
          ]
        };
      },
      async listContacts(args) {
        listCalls.push({
          keyword: args.keyword ?? null,
          pageSize: args.pageSize
        });
        if (args.keyword) {
          return {
            account: { ...ACCOUNT },
            items: [],
            page: 1,
            pageSize: args.pageSize ?? 20,
            total: 0
          };
        }
        return {
          account: { ...ACCOUNT },
          items: [
            {
              id: 'ct_channel_route',
              targetUid: '-3490819984',
              displayName: '牛马AI引擎',
              remarkName: null,
              tags: [],
              syncStatus: 'synced'
            }
          ],
          page: 1,
          pageSize: args.pageSize ?? 100,
          total: 1
        };
      },
      async getContactTagValues(accountId, contactId) {
        assert.equal(accountId, ACCOUNT.id);
        assert.equal(contactId, 'ct_channel_route');
        return {
          version: 'kt3-tag-v1',
          values: [{ itemId: 'begin-time', value: '第127天', color: '#dc2626' }]
        };
      }
    },
    cacheRuntime: {
      async findCachedMatch() {
        return {
          matched: null,
          detail: null
        };
      }
    }
  });

  const result = await runtime.resolveConversationListDecorations(ACCOUNT.id, [
    {
      conversationId: '#/im?p=c3490819984_778899',
      peerId: '#/im?p=c3490819984_778899',
      title: '牛马AI引擎'
    }
  ]);

  assert.deepEqual(listCalls, [
    { keyword: '牛马AI引擎', pageSize: 20 },
    { keyword: null, pageSize: 100 }
  ]);
  assert.deepEqual(result, {
    decorations: [
      {
        conversationId: '#/im?p=c3490819984_778899',
        matchedContactId: 'ct_channel_route',
        chips: [{ text: '第127天', color: '#dc2626', label: 'Begin Time' }]
      }
    ]
  });
});

test('resolveConversationListDecorations falls back to cached legacy profile chips when tag service is unavailable', async () => {
  const originalNow = Date.now;
  Date.now = () => new Date('2026-04-06T00:00:00.000Z').getTime();

  try {
    const { runtime } = createRuntimeHarness({
      client: {
        async getTagSchema() {
          throw new Error('fetch failed');
        },
        async getContactProfile() {
          throw new Error('network_down');
        }
      },
      cacheRuntime: {
        async findCachedMatch(args) {
          assert.equal(args.peerId, '6338038143');
          return {
            matched: {
              id: 'ct_cached_legacy',
              targetUid: '6338038143',
              displayName: 'By Count',
              remarkName: 'By Count',
              tags: ['重点客户'],
              syncStatus: 'legacy-imported'
            },
            detail: {
              contact: {
                id: 'ct_cached_legacy',
                targetUid: '6338038143',
                displayName: 'By Count',
                remarkName: 'By Count',
                tags: ['重点客户'],
                syncStatus: 'legacy-imported'
              },
              profileCore: {
                language: 'en',
                beginTime: '2025-11-27 16:00:00',
                remarkIsCertified: '1'
              },
              profileExtensions: {},
              fieldSchemaId: 'default-v1'
            },
            cachedAt: '2026-04-06T09:00:00.000Z'
          };
        }
      }
    });

    const result = await runtime.resolveConversationListDecorations(ACCOUNT.id, [
      {
        conversationId: '#/im?p=u6338038143',
        peerId: '#/im?p=u6338038143',
        title: 'By Count'
      }
    ]);

    assert.equal(result.decorations[0].conversationId, '#/im?p=u6338038143');
    assert.equal(result.decorations[0].matchedContactId, 'ct_cached_legacy');
    const chipTexts = result.decorations[0].chips.map((chip) => chip.text);
    assert.equal(chipTexts[0], '英语');
    assert.match(chipTexts[1], /^第\d+天$/);
    assert.equal(chipTexts[2], '已认证');
    assert.equal(chipTexts[3], '重点客户');
  } finally {
    Date.now = originalNow;
  }
});

test('resolveObservedConversation falls back to cached legacy match when service is unavailable', async () => {
  const { runtime } = createRuntimeHarness({
    client: {
      async getContactProfile() {
        throw new Error('network_down');
      }
    },
    cacheRuntime: {
      async findCachedMatch(args) {
        assert.equal(args.peerId, '6338038143');
        return {
          matched: {
            id: 'ct_cached_legacy',
            targetUid: '6338038143',
            displayName: 'By Count',
            remarkName: 'By Count',
            tags: ['重点客户'],
            syncStatus: 'legacy-imported'
          },
          detail: {
            contact: {
              id: 'ct_cached_legacy',
              targetUid: '6338038143',
              displayName: 'By Count',
              remarkName: 'By Count',
              tags: ['重点客户'],
              syncStatus: 'legacy-imported'
            },
            profileCore: {
              language: 'en',
              beginTime: '2025-11-27 16:00:00'
            },
            profileExtensions: {},
            fieldSchemaId: 'default-v1'
          },
          cachedAt: '2026-04-06T09:00:00.000Z'
        };
      }
    }
  });

  const result = await runtime.resolveObservedConversation({
    accountId: ACCOUNT.id,
    peerId: '#/im?p=u6338038143',
    conversationId: '#/im?p=u6338038143',
    title: 'By Count'
  });

  assert.equal(result.matchSource, 'cache');
  assert.equal(result.matched?.id, 'ct_cached_legacy');
  assert.equal(result.detail?.contact.id, 'ct_cached_legacy');
});

test('resolveObservedConversation uses the same live list matching path as conversation decorations', async () => {
  const detail = createDetail({
    contact: {
      id: 'ct_live_match',
      targetUid: 'live-target-uid',
      displayName: 'EA-AI记忆中枢',
      remarkName: 'EA-AI记忆中枢',
      tags: [],
      syncStatus: 'synced'
    },
    profileCore: {
      displayName: 'EA-AI记忆中枢',
      remarkName: 'EA-AI记忆中枢'
    }
  });

  const { runtime } = createRuntimeHarness({
    client: {
      async listContacts() {
        return {
          account: { ...ACCOUNT },
          items: [detail.contact],
          page: 1,
          pageSize: 20,
          total: 1
        };
      },
      async getContactProfile(accountId, contactId) {
        assert.equal(accountId, ACCOUNT.id);
        assert.equal(contactId, 'ct_live_match');
        return detail;
      }
    }
  });

  const result = await runtime.resolveObservedConversation({
    accountId: ACCOUNT.id,
    peerId: '#/im?p=u100',
    conversationId: '#/im?p=u100',
    title: 'EA-AI记忆中枢'
  });

  assert.equal(result.matchSource, 'live');
  assert.equal(result.matched?.id, 'ct_live_match');
  assert.equal(result.detail?.contact.id, 'ct_live_match');
});

test('resolveConversationListDecorations shares in-flight list and tag-value lookups across visible rows', async () => {
  const listLookup = createDeferred();
  const tagValuesLookup = createDeferred();
  let listCallCount = 0;
  let tagValuesCallCount = 0;

  const { runtime } = createRuntimeHarness({
    client: {
      async getTagSchema() {
        return {
          version: 'kt3-tag-v1',
          groups: [],
          items: [
            {
              id: 'intent-note',
              key: 'intentNote',
              label: 'Intent Note',
              itemType: 'text',
              color: '#7c3aed',
              sortOrder: 10,
              showInConversationList: true,
              conversationListOrder: 10,
              placeholderText: '请输入意向',
              isEnabled: true,
              isLegacyCompatible: true,
              legacyBindingKey: 'remarkIntention'
            }
          ]
        };
      },
      async listContacts(args) {
        listCallCount += 1;
        assert.equal(args.keyword, CONTACT.displayName);
        await listLookup.promise;
        return createListResponse();
      },
      async getContactTagValues(accountId, contactId) {
        tagValuesCallCount += 1;
        assert.equal(accountId, ACCOUNT.id);
        assert.equal(contactId, CONTACT.id);
        await tagValuesLookup.promise;
        return {
          version: 'kt3-tag-v1',
          values: [{ itemId: 'intent-note', value: '已询价', color: '#7c3aed' }]
        };
      }
    },
    cacheRuntime: {
      async findCachedMatch() {
        return {
          matched: null,
          detail: null
        };
      }
    }
  });

  const pending = runtime.resolveConversationListDecorations(ACCOUNT.id, [
    {
      conversationId: 'peer:row-1',
      title: CONTACT.displayName
    },
    {
      conversationId: 'peer:row-2',
      title: CONTACT.displayName
    }
  ]);

  await flushAsyncWork();
  assert.equal(listCallCount, 1);

  listLookup.resolve();
  await flushAsyncWork();
  assert.equal(tagValuesCallCount, 1);

  tagValuesLookup.resolve();
  const result = await pending;

  assert.deepEqual(result, {
    decorations: [
      {
        conversationId: 'peer:row-1',
        matchedContactId: CONTACT.id,
        chips: [{ text: '已询价', color: '#7c3aed', label: 'Intent Note' }]
      },
      {
        conversationId: 'peer:row-2',
        matchedContactId: CONTACT.id,
        chips: [{ text: '已询价', color: '#7c3aed', label: 'Intent Note' }]
      }
    ]
  });
});
