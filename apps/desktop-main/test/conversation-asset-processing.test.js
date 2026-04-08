'use strict';

const assert = require('node:assert/strict');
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
    stagingRootPath: '/tmp/kt3-archive-staging'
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
    '/tmp/kt3-archive-staging/telegram/telegram_instance-1/telegram_account-1/conversation-1/asset-capture.pdf'
  );
});
