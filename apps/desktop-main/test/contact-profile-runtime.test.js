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

function createDetail() {
  return {
    contact: { ...CONTACT },
    profileCore: {
      displayName: CONTACT.displayName,
      remarkName: CONTACT.remarkName,
      conversationId: CONTACT.displayName,
      kind: 'user',
      otherRemark: 'dev cache invalidation bridge smoke',
      peerId: ''
    },
    profileExtensions: {},
    fieldSchemaId: 'default-v1'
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
