'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');

const {
  enrichConversationArchiveAttachmentViewWithProcessing
} = require('../dist/conversation-asset-query-enrichment.js');
const { createConversationAssetRuntime } = require('../dist/conversation-asset-runtime.js');
const { createConversationAssetUploadState } = require('../dist/conversation-asset-upload.js');

function createRuntimeRecord(assetLocalId, status, overrides = {}) {
  return {
    assetLocalId,
    platform: 'telegram',
    instanceId: 'telegram:instance-1',
    accountId: 'telegram:account-1',
    conversationId: 'conversation-1',
    messageId: `message-${assetLocalId}`,
    kind: 'image',
    mimeType: 'image/png',
    fileName: `${assetLocalId}.png`,
    sizeBytes: 128,
    sha256: `sha256-${assetLocalId}`,
    sourceUrl: overrides.sourceUrl ?? null,
    uploadState: createConversationAssetUploadState(assetLocalId, {
      status,
      ...Object.fromEntries(Object.entries(overrides).filter(([key]) => key !== 'sourceUrl'))
    })
  };
}

function createAttachmentViewItem(assetLocalId, uploadStatus = 'pending_upload', overrides = {}) {
  return {
    assetLocalId,
    platform: 'telegram',
    instanceId: 'telegram:instance-1',
    accountId: 'telegram:account-1',
    conversationId: 'conversation-1',
    messageId: `message-${assetLocalId}`,
    kind: 'image',
    mimeType: 'image/png',
    fileName: `${assetLocalId}.png`,
    sizeBytes: 128,
    sha256: `sha256-${assetLocalId}`,
    sourceUrl: null,
    localStagingPath: null,
    assetServiceAssetId: null,
    objectKey: null,
    downloadUrlSnapshot: null,
    uploadStatus,
    createdAt: '2026-04-09T00:00:00.000Z',
    uploadedAt: null,
    ...overrides
  };
}

test('enrichConversationArchiveAttachmentViewWithProcessing merges runtime processing state onto attachment view items', async () => {
  const runtime = createConversationAssetRuntime();
  await runtime.hydrate([
    createRuntimeRecord('asset-local-data', 'staging_local', {
      sourceUrl: 'data:text/plain;base64,aGVsbG8=',
      localStagingPath: '/tmp/archive/asset-local-data.png'
    })
  ]);

  const [item] = enrichConversationArchiveAttachmentViewWithProcessing(
    [createAttachmentViewItem('asset-local-data', 'pending_upload')],
    {
      runtimeSnapshot: runtime.snapshot(),
      stagingRootPath: '/tmp/archive'
    }
  );

  assert.equal(item.processingStatus, 'staging_local');
  assert.equal(item.processingAction, 'capture_locally');
  assert.equal(item.captureSourceKind, 'data_url');
  assert.equal(item.captureCapable, true);
  assert.equal(item.localStagingExists, false);
});

test('enrichConversationArchiveAttachmentViewWithProcessing falls back to uploaded completion state without runtime record', async () => {
  const runtime = createConversationAssetRuntime();
  await runtime.hydrate([]);

  const [item] = enrichConversationArchiveAttachmentViewWithProcessing(
    [createAttachmentViewItem('asset-uploaded', 'uploaded', { uploadedAt: '2026-04-09T00:00:00.000Z' })],
    {
      runtimeSnapshot: runtime.snapshot(),
      stagingRootPath: '/tmp/archive'
    }
  );

  assert.equal(item.processingStatus, 'uploaded');
  assert.equal(item.processingAction, 'none');
  assert.equal(item.processingReason, 'upload_completed');
});
