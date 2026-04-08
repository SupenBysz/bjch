'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');

const { createConversationAssetRuntime } = require('../dist/conversation-asset-runtime.js');
const { createConversationAssetUploadState } = require('../dist/conversation-asset-upload.js');

function createRecord(assetLocalId, statusOverrides = {}) {
  return {
    assetLocalId,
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
