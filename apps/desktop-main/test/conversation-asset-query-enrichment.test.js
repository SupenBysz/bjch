'use strict';

const assert = require('node:assert/strict');
const path = require('node:path');
const test = require('node:test');

const {
  buildConversationArchiveAttachmentProcessingSummary,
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

test('enrichConversationArchiveAttachmentViewWithProcessing exposes planned local staging paths', async () => {
  const runtime = createConversationAssetRuntime();
  await runtime.hydrate([
    createRuntimeRecord('asset-planned', 'pending_capture', {
      sourceUrl: 'file:///tmp/source/asset-planned.png'
    })
  ]);

  const [item] = enrichConversationArchiveAttachmentViewWithProcessing(
    [createAttachmentViewItem('asset-planned', 'pending_capture')],
    {
      runtimeSnapshot: runtime.snapshot(),
      stagingRootPath: '/tmp/archive'
    }
  );

  assert.equal(item.processingStatus, 'pending_capture');
  assert.equal(item.processingAction, 'capture_locally');
  assert.equal(
    item.plannedLocalStagingPath,
    path.join(
      '/tmp/archive',
      'telegram',
      'telegram_instance-1',
      'telegram_account-1',
      'conversation-1',
      'asset-planned.png'
    )
  );
  assert.equal(
    item.plannedLocalStagingRelativePath,
    path.join('telegram', 'telegram_instance-1', 'telegram_account-1', 'conversation-1', 'asset-planned.png')
  );
});

test('buildConversationArchiveAttachmentProcessingSummary summarizes enriched attachment processing coverage', () => {
  const summary = buildConversationArchiveAttachmentProcessingSummary([
    createAttachmentViewItem('asset-capture', 'pending_capture', {
      processingStatus: 'pending_capture',
      processingAction: 'capture_locally'
    }),
    createAttachmentViewItem('asset-auth', 'pending_upload', {
      processingStatus: 'pending_upload_authorization',
      processingAction: 'request_upload_authorization'
    }),
    createAttachmentViewItem('asset-upload', 'pending_upload', {
      processingStatus: 'uploading_object_storage',
      processingAction: 'upload_object_storage'
    }),
    createAttachmentViewItem('asset-register', 'pending_upload', {
      processingStatus: 'awaiting_asset_service_registration',
      processingAction: 'register_asset_service'
    }),
    createAttachmentViewItem('asset-retry', 'failed', {
      processingStatus: 'retryable_failed',
      processingAction: 'retry'
    }),
    createAttachmentViewItem('asset-done', 'uploaded', {
      processingStatus: 'uploaded',
      processingAction: 'none'
    })
  ]);

  assert.equal(summary.totalCount, 6);
  assert.equal(summary.totalActionableCount, 5);
  assert.equal(summary.nextAction, 'retry');
  assert.equal(summary.pendingCaptureCount, 1);
  assert.equal(summary.pendingUploadAuthorizationCount, 1);
  assert.equal(summary.uploadingObjectStorageCount, 1);
  assert.equal(summary.awaitingAssetServiceRegistrationCount, 1);
  assert.equal(summary.retryableFailureCount, 1);
  assert.equal(summary.uploadedCount, 1);
  assert.equal(summary.captureLocallyCount, 1);
  assert.equal(summary.requestUploadAuthorizationCount, 1);
  assert.equal(summary.uploadObjectStorageCount, 1);
  assert.equal(summary.registerAssetServiceCount, 1);
  assert.equal(summary.retryCount, 1);
});
