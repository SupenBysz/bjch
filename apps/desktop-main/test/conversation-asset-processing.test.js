'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');

const { buildConversationAssetProcessingSnapshot } = require('../dist/conversation-asset-processing.js');
const { createConversationAssetRuntime } = require('../dist/conversation-asset-runtime.js');
const { createConversationAssetUploadState } = require('../dist/conversation-asset-upload.js');

function createRecord(assetLocalId, status, overrides = {}) {
  return {
    assetLocalId,
    platform: 'telegram',
    instanceId: 'telegram:instance-1',
    accountId: 'telegram:account-1',
    conversationId: 'conversation-1',
    messageId: `message-${assetLocalId}`,
    kind: 'file',
    mimeType: 'application/pdf',
    fileName: `${assetLocalId}.pdf`,
    sizeBytes: 1024,
    sha256: `sha256-${assetLocalId}`,
    sourceUrl: 'https://example.invalid/file.pdf',
    uploadState: createConversationAssetUploadState(assetLocalId, {
      status,
      ...overrides
    })
  };
}

test('conversation asset processing snapshot ranks actionable items and counts actions', async () => {
  const runtime = createConversationAssetRuntime();

  await runtime.hydrate([
    createRecord('asset-retry', 'retryable_failed', {
      previousStatus: 'uploading_object_storage',
      lastError: 'temporary_upload_error',
      retryCount: 2
    }),
    createRecord('asset-register', 'awaiting_asset_service_registration'),
    createRecord('asset-upload', 'upload_authorized'),
    createRecord('asset-auth', 'pending_upload_authorization'),
    createRecord('asset-capture', 'pending_capture', {
      localStagingPath: null
    }),
    createRecord('asset-done', 'uploaded')
  ]);

  const snapshot = buildConversationAssetProcessingSnapshot(runtime.snapshot(), {
    stagingRootPath: '/tmp/kt4-archive-staging'
  });

  assert.equal(snapshot.status, 'blocked');
  assert.deepEqual(snapshot.actionableCounts, {
    captureLocallyCount: 1,
    requestUploadAuthorizationCount: 1,
    uploadObjectStorageCount: 1,
    registerAssetServiceCount: 1,
    retryCount: 1
  });
  assert.equal(snapshot.nextItem?.assetLocalId, 'asset-retry');
  assert.equal(snapshot.nextItem?.action, 'retry');
  assert.equal(snapshot.items.find((item) => item.assetLocalId === 'asset-done')?.action, 'none');
  assert.equal(
    snapshot.items.find((item) => item.assetLocalId === 'asset-capture')?.plannedLocalStagingPath,
    path.join(
      '/tmp/kt4-archive-staging',
      'telegram',
      'telegram_instance-1',
      'telegram_account-1',
      'conversation-1',
      'asset-capture.pdf'
    )
  );
  assert.equal(
    snapshot.items.find((item) => item.assetLocalId === 'asset-capture')?.captureSourceKind,
    'none'
  );
  assert.equal(
    snapshot.items.find((item) => item.assetLocalId === 'asset-capture')?.captureCapable,
    false
  );
});

test('conversation asset processing snapshot keeps staging_local in capture_locally until local file exists', async () => {
  const runtime = createConversationAssetRuntime();

  await runtime.hydrate([
    createRecord('asset-staging-pending', 'staging_local', {
      localStagingPath: '/tmp/kt4-archive-staging/telegram/telegram_instance-1/telegram_account-1/conversation-1/asset-staging-pending.pdf'
    })
  ]);

  const snapshot = buildConversationAssetProcessingSnapshot(runtime.snapshot(), {
    stagingRootPath: '/tmp/kt4-archive-staging'
  });

  assert.equal(snapshot.status, 'ready');
  assert.equal(snapshot.nextItem?.assetLocalId, 'asset-staging-pending');
  assert.equal(snapshot.nextItem?.action, 'capture_locally');
  assert.equal(snapshot.nextItem?.localStagingExists, false);
});

test('conversation asset processing snapshot advances staging_local to request_upload_authorization after local file exists', async (t) => {
  const tempRoot = await fs.mkdtemp(path.join(os.tmpdir(), 'kt4-asset-processing-'));
  t.after(async () => {
    await fs.rm(tempRoot, { recursive: true, force: true });
  });

  const localStagingPath = path.join(
    tempRoot,
    'telegram',
    'telegram_instance-1',
    'telegram_account-1',
    'conversation-1',
    'asset-staging-ready.pdf'
  );

  await fs.mkdir(path.dirname(localStagingPath), { recursive: true });
  await fs.writeFile(localStagingPath, 'ready');

  const runtime = createConversationAssetRuntime();

  await runtime.hydrate([
    createRecord('asset-staging-ready', 'staging_local', {
      localStagingPath
    })
  ]);

  const snapshot = buildConversationAssetProcessingSnapshot(runtime.snapshot(), {
    stagingRootPath: tempRoot
  });

  assert.equal(snapshot.status, 'ready');
  assert.equal(snapshot.nextItem?.assetLocalId, 'asset-staging-ready');
  assert.equal(snapshot.nextItem?.action, 'request_upload_authorization');
  assert.equal(snapshot.nextItem?.localStagingExists, true);
});

test('conversation asset processing snapshot reports unsupported local capture sources explicitly', async () => {
  const runtime = createConversationAssetRuntime();

  await runtime.hydrate([
    {
      ...createRecord('asset-remote-only', 'pending_capture'),
      sourceUrl: 'https://example.invalid/file.pdf'
    }
  ]);

  const snapshot = buildConversationAssetProcessingSnapshot(runtime.snapshot(), {
    stagingRootPath: '/tmp/kt4-archive-staging'
  });

  assert.equal(snapshot.nextItem?.assetLocalId, 'asset-remote-only');
  assert.equal(snapshot.nextItem?.captureSourceKind, 'none');
  assert.equal(snapshot.nextItem?.captureCapable, false);
});
