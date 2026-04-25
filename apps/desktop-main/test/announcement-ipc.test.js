'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');

const { registerAnnouncementIpcHandlers } = require('../dist/announcement-ipc.js');

function createIpcMainStub() {
  const handlers = new Map();
  return {
    handlers,
    handle(channel, listener) {
      handlers.set(channel, listener);
    }
  };
}

function createRuntimeStub() {
  return {
    getSnapshot: async (args) => ({ kind: 'snapshot', args }),
    refreshSnapshot: async (args) => ({ kind: 'refresh', args }),
    getAnnouncement: async (args) => ({ kind: 'announcement', args }),
    markRead: async (args) => ({ kind: 'read', args }),
    dismiss: async (args) => ({ kind: 'dismiss', args }),
    consumeFirstModal: async (args) => ({ kind: 'modal', args })
  };
}

test('registerAnnouncementIpcHandlers wires announcement channels', () => {
  const ipcMain = createIpcMainStub();
  registerAnnouncementIpcHandlers(ipcMain, createRuntimeStub());

  assert.deepEqual(
    [...ipcMain.handlers.keys()].sort(),
    [
      'kt4-desktop:announcement-consume-first-modal',
      'kt4-desktop:announcement-dismiss',
      'kt4-desktop:announcement-get',
      'kt4-desktop:announcement-get-snapshot',
      'kt4-desktop:announcement-mark-read',
      'kt4-desktop:announcement-refresh'
    ]
  );
});

test('announcement IPC normalizes locale, version, and source', async () => {
  const ipcMain = createIpcMainStub();
  registerAnnouncementIpcHandlers(ipcMain, createRuntimeStub());

  const handler = ipcMain.handlers.get('kt4-desktop:announcement-mark-read');
  assert.equal(typeof handler, 'function');

  const result = await handler({}, {
    announcementId: 'ann-1',
    locale: 'invalid',
    version: -10,
    source: 'unknown'
  });

  assert.deepEqual(result, {
    kind: 'read',
    args: {
      announcementId: 'ann-1',
      locale: 'zh-CN',
      version: 1,
      source: 'detail'
    }
  });
});

test('announcement-get returns null when id is missing', async () => {
  const ipcMain = createIpcMainStub();
  registerAnnouncementIpcHandlers(ipcMain, createRuntimeStub());

  const handler = ipcMain.handlers.get('kt4-desktop:announcement-get');
  assert.equal(typeof handler, 'function');

  assert.equal(await handler({}, { locale: 'en-US' }), null);
});
