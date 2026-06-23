'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const Module = require('node:module');

async function removeTempDirWithRetry(tempDir) {
  const retryableCodes = new Set(['EBUSY', 'ENOTEMPTY', 'EPERM']);
  for (let attempt = 0; attempt < 5; attempt += 1) {
    try {
      await fs.rm(tempDir, { recursive: true, force: true });
      return;
    } catch (error) {
      if (!retryableCodes.has(error?.code) || attempt === 4) {
        throw error;
      }
      await new Promise((resolve) => setTimeout(resolve, 50 * (attempt + 1)));
    }
  }
}

async function withRuntime(fn) {
  const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'kt4-nav-order-'));
  const originalLoad = Module._load;
  let runtime = null;
  Module._load = function load(request, parent, isMain) {
    if (request === 'electron') {
      return {
        app: {
          getPath(name) {
            assert.equal(name, 'userData');
            return tempDir;
          }
        }
      };
    }
    return originalLoad.call(this, request, parent, isMain);
  };

  try {
    delete require.cache[require.resolve('../dist/local-persistence-runtime.js')];
    const { createLocalPersistenceRuntime } = require('../dist/local-persistence-runtime.js');
    runtime = createLocalPersistenceRuntime();
    await runtime.restore({ userId: 'user-1' });
    await fn(runtime);
  } finally {
    runtime?.close?.();
    Module._load = originalLoad;
    await removeTempDirWithRetry(tempDir);
  }
}

test('platform instance nav order is stored separately from business sort order', async () => {
  await withRuntime(async (runtime) => {
    const first = await runtime.createPlatformInstance({
      userId: 'user-1',
      platform: 'whatsapp',
      displayName: 'WhatsApp A',
      navVisible: true
    });
    const second = await runtime.createPlatformInstance({
      userId: 'user-1',
      platform: 'whatsapp',
      displayName: 'WhatsApp B',
      navVisible: true
    });
    const telegram = await runtime.createPlatformInstance({
      userId: 'user-1',
      platform: 'telegram',
      displayName: 'Telegram',
      navVisible: true
    });

    const originalSortOrders = new Map(
      runtime.snapshot().instances.map((instance) => [instance.instanceId, instance.sortOrder])
    );

    const snapshot = await runtime.setPlatformInstanceNavOrder({
      userId: 'user-1',
      platform: 'whatsapp',
      orderedInstanceIds: [second.instanceId, first.instanceId]
    });

    assert.deepEqual(snapshot.workspacePreference.platformInstanceNavOrder, {
      whatsapp: [second.instanceId, first.instanceId]
    });
    assert.deepEqual(
      new Map(snapshot.instances.map((instance) => [instance.instanceId, instance.sortOrder])),
      originalSortOrders
    );
    assert.equal(telegram.sortOrder, originalSortOrders.get(telegram.instanceId));
  });
});

test('message display translation background color is normalized in workspace preference', async () => {
  await withRuntime(async (runtime) => {
    const saved = await runtime.setWorkspacePreference({
      userId: 'user-1',
      messageDisplayTranslationBackgroundColor: '#0EA5E9'
    });
    assert.equal(saved.workspacePreference.messageDisplayTranslationBackgroundColor, '#0ea5e9');

    const restored = await runtime.restore({ userId: 'user-1' });
    assert.equal(restored.workspacePreference.messageDisplayTranslationBackgroundColor, '#0ea5e9');

    const reset = await runtime.setWorkspacePreference({
      userId: 'user-1',
      messageDisplayTranslationBackgroundColor: 'not-a-color'
    });
    assert.equal(reset.workspacePreference.messageDisplayTranslationBackgroundColor, null);
  });
});

test('platform instance nav order rejects invalid visible-instance lists', async () => {
  await withRuntime(async (runtime) => {
    const first = await runtime.createPlatformInstance({
      userId: 'user-1',
      platform: 'whatsapp',
      displayName: 'WhatsApp A',
      navVisible: true
    });
    const second = await runtime.createPlatformInstance({
      userId: 'user-1',
      platform: 'whatsapp',
      displayName: 'WhatsApp B',
      navVisible: true
    });
    const hidden = await runtime.createPlatformInstance({
      userId: 'user-1',
      platform: 'whatsapp',
      displayName: 'WhatsApp Hidden',
      navVisible: false
    });
    const telegram = await runtime.createPlatformInstance({
      userId: 'user-1',
      platform: 'telegram',
      displayName: 'Telegram',
      navVisible: true
    });

    await assert.rejects(
      () =>
        runtime.setPlatformInstanceNavOrder({
          userId: 'user-1',
          platform: 'whatsapp',
          orderedInstanceIds: [first.instanceId, first.instanceId]
        }),
      /platform_instance_nav_order_duplicate/
    );
    await assert.rejects(
      () =>
        runtime.setPlatformInstanceNavOrder({
          userId: 'user-1',
          platform: 'whatsapp',
          orderedInstanceIds: [first.instanceId, telegram.instanceId]
        }),
      /platform_instance_nav_order_invalid_instance/
    );
    await assert.rejects(
      () =>
        runtime.setPlatformInstanceNavOrder({
          userId: 'user-1',
          platform: 'whatsapp',
          orderedInstanceIds: [first.instanceId, hidden.instanceId]
        }),
      /platform_instance_nav_order_invalid_instance/
    );
    await assert.rejects(
      () =>
        runtime.setPlatformInstanceNavOrder({
          userId: 'user-1',
          platform: 'whatsapp',
          orderedInstanceIds: [second.instanceId]
        }),
      /platform_instance_nav_order_mismatch/
    );
  });
});

test('release removes nav order entry and re-promote appends it to the end', async () => {
  await withRuntime(async (runtime) => {
    const first = await runtime.createPlatformInstance({
      userId: 'user-1',
      platform: 'whatsapp',
      displayName: 'WhatsApp A',
      navVisible: true
    });
    const second = await runtime.createPlatformInstance({
      userId: 'user-1',
      platform: 'whatsapp',
      displayName: 'WhatsApp B',
      navVisible: true
    });

    await runtime.setPlatformInstanceNavOrder({
      userId: 'user-1',
      platform: 'whatsapp',
      orderedInstanceIds: [second.instanceId, first.instanceId]
    });
    const released = await runtime.releasePlatformInstance({
      userId: 'user-1',
      instanceId: first.instanceId
    });
    assert.deepEqual(released.workspacePreference.platformInstanceNavOrder, {
      whatsapp: [second.instanceId]
    });

    const restored = await runtime.setPlatformInstanceNavVisibility({
      userId: 'user-1',
      instanceId: first.instanceId,
      navVisible: true
    });
    assert.deepEqual(restored.workspacePreference.platformInstanceNavOrder, {
      whatsapp: [second.instanceId, first.instanceId]
    });
  });
});

test('delete platform instance removes only the selected port local data', async () => {
  await withRuntime(async (runtime) => {
    const first = await runtime.createPlatformInstance({
      userId: 'user-1',
      platform: 'whatsapp',
      displayName: 'WhatsApp A',
      navVisible: true
    });
    const second = await runtime.createPlatformInstance({
      userId: 'user-1',
      platform: 'whatsapp',
      displayName: 'WhatsApp B',
      navVisible: true
    });

    await runtime.setPlatformInstanceNavOrder({
      userId: 'user-1',
      platform: 'whatsapp',
      orderedInstanceIds: [first.instanceId, second.instanceId]
    });
    await runtime.activatePlatformInstance({
      userId: 'user-1',
      platform: 'whatsapp',
      instanceId: first.instanceId
    });
    runtime.upsertQuickPhraseCustomerSendState({
      userId: 'user-1',
      platform: 'whatsapp',
      instanceId: first.instanceId,
      conversationKey: 'chat-a',
      phraseId: 'phrase-a',
      status: 'sent'
    });
    runtime.upsertQuickPhraseCustomerSendState({
      userId: 'user-1',
      platform: 'whatsapp',
      instanceId: second.instanceId,
      conversationKey: 'chat-b',
      phraseId: 'phrase-b',
      status: 'sent'
    });
    runtime.setConversationTranslationPreference({
      userId: 'user-1',
      platform: 'whatsapp',
      accountId: first.instanceId,
      conversationId: 'chat-a',
      provider: 'google-local',
      composerTranslationChannel: 'local-provider'
    });
    runtime.setConversationTranslationPreference({
      userId: 'user-1',
      platform: 'whatsapp',
      accountId: second.instanceId,
      conversationId: 'chat-b',
      provider: 'google-local',
      composerTranslationChannel: 'local-provider'
    });

    const deleted = await runtime.deletePlatformInstance({
      userId: 'user-1',
      instanceId: first.instanceId
    });

    assert.equal(deleted.instances.some((instance) => instance.instanceId === first.instanceId), false);
    assert.equal(deleted.instances.some((instance) => instance.instanceId === second.instanceId), true);
    assert.deepEqual(deleted.workspacePreference.platformInstanceNavOrder, {
      whatsapp: [second.instanceId]
    });
    assert.equal(deleted.workspacePreference.lastInstanceId, null);
    assert.deepEqual(
      runtime.listQuickPhraseCustomerSendStates({
        userId: 'user-1',
        platform: 'whatsapp',
        instanceId: first.instanceId,
        conversationKey: 'chat-a'
      }),
      []
    );
    assert.equal(
      runtime.listQuickPhraseCustomerSendStates({
        userId: 'user-1',
        platform: 'whatsapp',
        instanceId: second.instanceId,
        conversationKey: 'chat-b'
      }).length,
      1
    );
    assert.equal(
      runtime.getConversationTranslationPreference({
        userId: 'user-1',
        platform: 'whatsapp',
        accountId: first.instanceId,
        conversationId: 'chat-a'
      }),
      null
    );
    assert.ok(
      runtime.getConversationTranslationPreference({
        userId: 'user-1',
        platform: 'whatsapp',
        accountId: second.instanceId,
        conversationId: 'chat-b'
      })
    );
  });
});
