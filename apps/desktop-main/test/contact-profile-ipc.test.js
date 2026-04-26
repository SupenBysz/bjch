'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');

const { registerContactProfileIpcHandlers } = require('../dist/contact-profile-ipc.js');

function createRuntimeStub() {
  return {
    upsertAccountSnapshot: async (accountId, payload) => ({ kind: 'upsert', accountId, payload }),
    importContactSnapshot: async (accountId, payload) => ({ kind: 'import-snapshot', accountId, payload }),
    getAccount: async (accountId) => ({ kind: 'account', accountId }),
    listContacts: async (args) => ({ kind: 'list', args }),
    hydrateListItems: async (items, options) => ({ kind: 'hydrate', items, options }),
    getContactProfile: async (accountId, contactId) => ({ kind: 'detail', accountId, contactId }),
    findCachedMatch: async (args) => ({ kind: 'match', args }),
    resolveObservedConversation: async (args) => ({ kind: 'resolve-observed-conversation', args }),
    createContactProfile: async (accountId, payload) => ({ kind: 'create', accountId, payload }),
    patchContactProfile: async (accountId, contactId, payload) => ({
      kind: 'patch-profile',
      accountId,
      contactId,
      payload
    }),
    getEffectiveSchemas: async () => ({ kind: 'effective-schemas' }),
    getFieldSchemas: async (version) => ({ kind: 'schemas', version }),
    upsertFieldSchemas: async (payload) => ({ kind: 'upsert-field-schemas', payload }),
    getTagSchema: async (version) => ({ kind: 'tag-schema', version }),
    upsertTagSchema: async (payload) => ({ kind: 'upsert-tag-schema', payload }),
    getContactTags: async (accountId, contactId) => ({ kind: 'tags', accountId, contactId }),
    patchContactTags: async (accountId, contactId, payload) => ({
      kind: 'patch-tags',
      accountId,
      contactId,
      payload
    }),
    getSyncStatus: async (accountId) => ({ kind: 'sync', accountId })
  };
}

function createIpcMainStub() {
  const handlers = new Map();
  return {
    handlers,
    handle(channel, listener) {
      handlers.set(channel, listener);
    }
  };
}

test('registerContactProfileIpcHandlers wires new contact-profile channels only', () => {
  const ipcMain = createIpcMainStub();
  registerContactProfileIpcHandlers(ipcMain, createRuntimeStub());

  assert.deepEqual(
    [...ipcMain.handlers.keys()].sort(),
    [
      'kt4-desktop:contact-profile-create-contact',
      'kt4-desktop:contact-profile-find-cached-match',
      'kt4-desktop:contact-profile-get-account',
      'kt4-desktop:contact-profile-get-contact',
      'kt4-desktop:contact-profile-get-contact-tags',
      'kt4-desktop:contact-profile-get-effective-schemas',
      'kt4-desktop:contact-profile-get-field-schemas',
      'kt4-desktop:contact-profile-get-sync-status',
      'kt4-desktop:contact-profile-get-tag-schema',
      'kt4-desktop:contact-profile-hydrate-list-items',
      'kt4-desktop:contact-profile-import-snapshot',
      'kt4-desktop:contact-profile-list-contacts',
      'kt4-desktop:contact-profile-patch-contact-profile',
      'kt4-desktop:contact-profile-patch-contact-tags',
      'kt4-desktop:contact-profile-resolve-observed-conversation',
      'kt4-desktop:contact-profile-upsert-account',
      'kt4-desktop:contact-profile-upsert-field-schemas',
      'kt4-desktop:contact-profile-upsert-tag-schema'
    ]
  );
});

test('patch-contact-profile IPC handler delegates profileData payload', async () => {
  const ipcMain = createIpcMainStub();
  registerContactProfileIpcHandlers(ipcMain, createRuntimeStub());

  const handler = ipcMain.handlers.get('kt4-desktop:contact-profile-patch-contact-profile');
  assert.equal(typeof handler, 'function');

  const payload = { profileData: { language: 'en-us', name: 'Alice' } };
  const result = await handler({}, { accountId: 'telegram:account-1', contactId: 'ct-1', payload });

  assert.deepEqual(result, {
    kind: 'patch-profile',
    accountId: 'telegram:account-1',
    contactId: 'ct-1',
    payload
  });
});

test('patch-contact-tags IPC handler delegates changes payload', async () => {
  const ipcMain = createIpcMainStub();
  registerContactProfileIpcHandlers(ipcMain, createRuntimeStub());

  const handler = ipcMain.handlers.get('kt4-desktop:contact-profile-patch-contact-tags');
  assert.equal(typeof handler, 'function');

  const payload = { changes: [{ itemId: 'intent-note', value: '已询价' }] };
  const result = await handler({}, { accountId: 'telegram:account-1', contactId: 'ct-1', payload });

  assert.deepEqual(result, {
    kind: 'patch-tags',
    accountId: 'telegram:account-1',
    contactId: 'ct-1',
    payload
  });
});

test('effective-schemas and import-snapshot IPC handlers use new runtime methods', async () => {
  const ipcMain = createIpcMainStub();
  registerContactProfileIpcHandlers(ipcMain, createRuntimeStub());

  assert.deepEqual(
    await ipcMain.handlers.get('kt4-desktop:contact-profile-get-effective-schemas')({}),
    { kind: 'effective-schemas' }
  );
  assert.deepEqual(
    await ipcMain.handlers.get('kt4-desktop:contact-profile-import-snapshot')(
      {},
      { accountId: 'telegram:account-1', payload: { contacts: [] } }
    ),
    { kind: 'import-snapshot', accountId: 'telegram:account-1', payload: { contacts: [] } }
  );
});
