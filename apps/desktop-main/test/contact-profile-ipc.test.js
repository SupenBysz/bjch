'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');

const { registerContactProfileIpcHandlers } = require('../dist/contact-profile-ipc.js');

function createRuntimeStub() {
  return {
    upsertAccountSnapshot: async (accountId, payload) => ({ kind: 'upsert', accountId, payload }),
    getAccount: async (accountId) => ({ kind: 'account', accountId }),
    listContacts: async (args) => ({ kind: 'list', args }),
    hydrateListItems: async (items, options) => ({ kind: 'hydrate', items, options }),
    getContactProfile: async (accountId, contactId) => ({ kind: 'detail', accountId, contactId }),
    findCachedMatch: async (args) => ({ kind: 'match', args }),
    resolveObservedConversation: async (args) => ({ kind: 'resolve-observed-conversation', args }),
    createContactProfile: async (accountId, payload) => ({ kind: 'create', accountId, payload }),
    updateContactProfile: async (accountId, contactId, payload) => ({
      kind: 'update',
      accountId,
      contactId,
      payload
    }),
    getFieldSchemas: async (version) => ({ kind: 'schemas', version }),
    upsertFieldSchemas: async (payload) => ({ kind: 'upsert-field-schemas', payload }),
    getTagSchema: async (version) => ({ kind: 'tag-schema', version }),
    upsertTagSchema: async (payload) => ({ kind: 'upsert-tag-schema', payload }),
    getContactTagValues: async (accountId, contactId) => ({ kind: 'tag-values', accountId, contactId }),
    patchContactTagValues: async (accountId, contactId, payload) => ({
      kind: 'patch-tag-values',
      accountId,
      contactId,
      payload
    }),
    getSyncStatus: async (accountId) => ({ kind: 'sync', accountId }),
    triggerLegacyImport: async (accountId) => ({ kind: 'import', accountId })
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

test('registerContactProfileIpcHandlers wires all contact-profile channels', () => {
  const ipcMain = createIpcMainStub();
  registerContactProfileIpcHandlers(ipcMain, createRuntimeStub());

  assert.deepEqual(
    [...ipcMain.handlers.keys()].sort(),
    [
      'kt3-desktop:contact-profile-create-contact',
      'kt3-desktop:contact-profile-find-cached-match',
      'kt3-desktop:contact-profile-get-account',
      'kt3-desktop:contact-profile-get-contact',
      'kt3-desktop:contact-profile-get-contact-tag-values',
      'kt3-desktop:contact-profile-get-field-schemas',
      'kt3-desktop:contact-profile-get-sync-status',
      'kt3-desktop:contact-profile-get-tag-schema',
      'kt3-desktop:contact-profile-hydrate-list-items',
      'kt3-desktop:contact-profile-list-contacts',
      'kt3-desktop:contact-profile-patch-contact-tag-values',
      'kt3-desktop:contact-profile-resolve-observed-conversation',
      'kt3-desktop:contact-profile-trigger-legacy-import',
      'kt3-desktop:contact-profile-update-contact',
      'kt3-desktop:contact-profile-upsert-account',
      'kt3-desktop:contact-profile-upsert-field-schemas',
      'kt3-desktop:contact-profile-upsert-tag-schema',
      'kt4-desktop:contact-profile-create-contact',
      'kt4-desktop:contact-profile-find-cached-match',
      'kt4-desktop:contact-profile-get-account',
      'kt4-desktop:contact-profile-get-contact',
      'kt4-desktop:contact-profile-get-contact-tag-values',
      'kt4-desktop:contact-profile-get-field-schemas',
      'kt4-desktop:contact-profile-get-sync-status',
      'kt4-desktop:contact-profile-get-tag-schema',
      'kt4-desktop:contact-profile-hydrate-list-items',
      'kt4-desktop:contact-profile-list-contacts',
      'kt4-desktop:contact-profile-patch-contact-tag-values',
      'kt4-desktop:contact-profile-resolve-observed-conversation',
      'kt4-desktop:contact-profile-trigger-legacy-import',
      'kt4-desktop:contact-profile-update-contact',
      'kt4-desktop:contact-profile-upsert-account',
      'kt4-desktop:contact-profile-upsert-field-schemas',
      'kt4-desktop:contact-profile-upsert-tag-schema'
    ]
  );
});

test('create-contact IPC handler delegates payload to contactProfileRuntime', async () => {
  const ipcMain = createIpcMainStub();
  const runtime = createRuntimeStub();
  registerContactProfileIpcHandlers(ipcMain, runtime);

  const handler = ipcMain.handlers.get('kt3-desktop:contact-profile-create-contact');
  assert.equal(typeof handler, 'function');

  const payload = {
    targetUid: '技术小组协同',
    displayName: '技术小组协同'
  };
  const result = await handler({}, { accountId: 'telegram:account-1', payload });

  assert.deepEqual(result, {
    kind: 'create',
    accountId: 'telegram:account-1',
    payload
  });
});

test('find-cached-match IPC handler delegates lookup request to contactProfileRuntime', async () => {
  const ipcMain = createIpcMainStub();
  const runtime = createRuntimeStub();
  registerContactProfileIpcHandlers(ipcMain, runtime);

  const handler = ipcMain.handlers.get('kt3-desktop:contact-profile-find-cached-match');
  assert.equal(typeof handler, 'function');

  const args = {
    accountId: 'telegram:account-1',
    conversationId: '技术小组协同',
    title: '技术小组协同'
  };
  const result = await handler({}, args);

  assert.deepEqual(result, {
    kind: 'match',
    args
  });
});

test('resolve-observed-conversation IPC handler delegates lookup request to contactProfileRuntime', async () => {
  const ipcMain = createIpcMainStub();
  const runtime = createRuntimeStub();
  registerContactProfileIpcHandlers(ipcMain, runtime);

  const handler = ipcMain.handlers.get('kt3-desktop:contact-profile-resolve-observed-conversation');
  assert.equal(typeof handler, 'function');

  const args = {
    accountId: 'telegram:account-1',
    peerId: '#/im?p=u100',
    conversationId: '#/im?p=u100',
    title: '技术小组协同'
  };
  const result = await handler({}, args);

  assert.deepEqual(result, {
    kind: 'resolve-observed-conversation',
    args
  });
});

test('get-tag-schema IPC handler delegates schema lookup to contactProfileRuntime', async () => {
  const ipcMain = createIpcMainStub();
  const runtime = createRuntimeStub();
  registerContactProfileIpcHandlers(ipcMain, runtime);

  const handler = ipcMain.handlers.get('kt3-desktop:contact-profile-get-tag-schema');
  assert.equal(typeof handler, 'function');

  const result = await handler({}, { version: 'kt3-tag-v1' });

  assert.deepEqual(result, {
    kind: 'tag-schema',
    version: 'kt3-tag-v1'
  });
});

test('upsert-field-schemas IPC handler delegates payload to contactProfileRuntime', async () => {
  const ipcMain = createIpcMainStub();
  const runtime = createRuntimeStub();
  registerContactProfileIpcHandlers(ipcMain, runtime);

  const handler = ipcMain.handlers.get('kt3-desktop:contact-profile-upsert-field-schemas');
  assert.equal(typeof handler, 'function');

  const payload = {
    version: 'default-v1',
    fields: [{ fieldKey: 'language', label: '语种', type: 'text', position: 'left', sortOrder: 10, color: '#2563eb', isLegacyCompatible: true, isEnabled: true }]
  };
  const result = await handler({}, { payload });

  assert.deepEqual(result, {
    kind: 'upsert-field-schemas',
    payload
  });
});

test('patch-contact-tag-values IPC handler delegates payload to contactProfileRuntime', async () => {
  const ipcMain = createIpcMainStub();
  const runtime = createRuntimeStub();
  registerContactProfileIpcHandlers(ipcMain, runtime);

  const handler = ipcMain.handlers.get('kt3-desktop:contact-profile-patch-contact-tag-values');
  assert.equal(typeof handler, 'function');

  const payload = {
    changes: [{ itemId: 'intent-note', value: '已询价' }]
  };
  const result = await handler({}, { accountId: 'telegram:account-1', contactId: 'ct-1', payload });

  assert.deepEqual(result, {
    kind: 'patch-tag-values',
    accountId: 'telegram:account-1',
    contactId: 'ct-1',
    payload
  });
});
