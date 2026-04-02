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
    createContactProfile: async (accountId, payload) => ({ kind: 'create', accountId, payload }),
    updateContactProfile: async (accountId, contactId, payload) => ({
      kind: 'update',
      accountId,
      contactId,
      payload
    }),
    getFieldSchemas: async (version) => ({ kind: 'schemas', version }),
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
      'kt3-desktop:contact-profile-get-field-schemas',
      'kt3-desktop:contact-profile-get-sync-status',
      'kt3-desktop:contact-profile-hydrate-list-items',
      'kt3-desktop:contact-profile-list-contacts',
      'kt3-desktop:contact-profile-trigger-legacy-import',
      'kt3-desktop:contact-profile-update-contact',
      'kt3-desktop:contact-profile-upsert-account'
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
