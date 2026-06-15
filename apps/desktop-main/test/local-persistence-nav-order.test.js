'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const Module = require('node:module');

async function withRuntime(fn) {
  const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'kt4-nav-order-'));
  const originalLoad = Module._load;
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
    const runtime = createLocalPersistenceRuntime();
    await runtime.restore({ userId: 'user-1' });
    await fn(runtime);
  } finally {
    Module._load = originalLoad;
    await fs.rm(tempDir, { recursive: true, force: true });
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
