'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');

const {
  createConversationAssetRuntime,
  createConversationAssetRecordFromArchiveItem
} = require('../dist/conversation-asset-runtime.js');
const { createConversationAssetUploadState } = require('../dist/conversation-asset-upload.js');

function createRecord(assetLocalId, statusOverrides = {}) {
  return {
    assetLocalId,
    platform: 'telegram',
    instanceId: 'telegram:instance-1',
    accountId: 'telegram:account-1',
    conversationId: 'conversation-1',
    messageId: 'message-1',
    kind: 'file',
    mimeType: 'application/pdf',
    fileName: `${assetLocalId}.pdf`,
    sizeBytes: 1024,
    sha256: `sha256-${assetLocalId}`,
    sourceUrl: 'https://example.invalid/file.pdf',
    uploadState: createConversationAssetUploadState(assetLocalId, statusOverrides)
  };
}

test('conversation asset runtime snapshots record counts and last errors', async () => {
  const runtime = createConversationAssetRuntime();

  const empty = runtime.snapshot();
  assert.equal(empty.status, 'idle');
  assert.equal(empty.pendingCount, 0);
  assert.equal(empty.records.length, 0);

  await runtime.enqueue(createRecord('asset-1'));
  await runtime.enqueue(
    createRecord('asset-2', {
      status: 'uploaded',
      objectKey: 'assets/asset-2.pdf',
      assetServiceAssetId: 'asset-service-2'
    })
  );

  const ready = runtime.snapshot();
  assert.equal(ready.status, 'ready');
  assert.equal(ready.pendingCount, 1);
  assert.equal(ready.retryableFailureCount, 0);
  assert.equal(ready.permanentFailureCount, 0);
  assert.equal(ready.records.length, 2);

  const transitioned = await runtime.transition('asset-1', {
    type: 'start-local-staging',
    localStagingPath: '/tmp/staging/asset-1'
  });

  assert.equal(transitioned.uploadState.status, 'staging_local');
  assert.equal(runtime.snapshot().pendingCount, 1);
});

test('conversation asset runtime captures retryable and permanent failures', async () => {
  const runtime = createConversationAssetRuntime({
    initialRecords: [
      createRecord('asset-3'),
      createRecord('asset-4')
    ]
  });

  await runtime.transition('asset-3', {
    type: 'mark-retryable-failure',
    error: 'transient_network_error'
  });

  await runtime.transition('asset-4', {
    type: 'mark-permanent-failure',
    error: 'asset_service_rejected_file'
  });

  const snapshot = runtime.snapshot();

  assert.equal(snapshot.status, 'failed');
  assert.equal(snapshot.retryableFailureCount, 1);
  assert.equal(snapshot.permanentFailureCount, 1);
  assert.equal(snapshot.pendingCount, 1);
  assert.equal(snapshot.lastError, 'asset_service_rejected_file');
});

test('conversation asset runtime hydrates pending upload queue records from archive items', async () => {
  const runtime = createConversationAssetRuntime();

  await runtime.hydrate([
    createConversationAssetRecordFromArchiveItem({
      assetLocalId: 'asset-queue-1',
      platform: 'telegram',
      instanceId: 'telegram:instance-1',
      accountId: 'telegram:account-1',
      conversationId: 'conversation-1',
      messageId: 'message-1',
      kind: 'image',
      mimeType: 'image/png',
      fileName: 'image.png',
      sizeBytes: 2048,
      sha256: 'sha256-image',
      sourceUrl: 'https://example.invalid/image.png',
      localStagingPath: '/tmp/staging/image.png',
      assetServiceAssetId: null,
      objectKey: null,
      downloadUrlSnapshot: null,
      uploadStatus: 'pending_upload',
      createdAt: '2026-04-08T10:00:00.000Z',
      uploadedAt: null
    }),
    createConversationAssetRecordFromArchiveItem({
      assetLocalId: 'asset-queue-2',
      platform: 'telegram',
      instanceId: 'telegram:instance-1',
      accountId: 'telegram:account-1',
      conversationId: 'conversation-1',
      messageId: 'message-2',
      kind: 'audio',
      mimeType: 'audio/ogg',
      fileName: 'voice.ogg',
      sizeBytes: 4096,
      sha256: 'sha256-audio',
      sourceUrl: null,
      localStagingPath: null,
      assetServiceAssetId: null,
      objectKey: null,
      downloadUrlSnapshot: null,
      uploadStatus: 'failed',
      createdAt: '2026-04-08T10:05:00.000Z',
      uploadedAt: null
    })
  ]);

  const snapshot = runtime.snapshot();
  assert.equal(snapshot.status, 'failed');
  assert.equal(snapshot.pendingCount, 2);
  assert.equal(snapshot.retryableFailureCount, 1);
  assert.equal(snapshot.records[0].platform, 'telegram');
  assert.equal(snapshot.records[0].accountId, 'telegram:account-1');
  assert.equal(snapshot.records[0].uploadState.status, 'pending_upload_authorization');
  assert.equal(snapshot.records[1].uploadState.status, 'retryable_failed');
});
