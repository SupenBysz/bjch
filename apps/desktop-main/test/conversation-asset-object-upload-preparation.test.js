'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');

const {
  buildConversationAssetObjectUploadPreparationResult
} = require('../dist/conversation-asset-object-upload-preparation.js');

function createAttachmentItem(assetLocalId, overrides = {}) {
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
    localStagingPath: `/tmp/${assetLocalId}.png`,
    assetServiceAssetId: null,
    objectKey: null,
    downloadUrlSnapshot: null,
    uploadStatus: 'pending_upload',
    processingStatus: 'upload_authorized',
    processingAction: 'upload_object_storage',
    processingReason: 'awaiting_or_running_object_storage_upload',
    localStagingExists: true,
    captureSourceKind: 'file',
    captureCapable: true,
    createdAt: '2026-04-09T00:00:00.000Z',
    uploadedAt: null,
    ...overrides
  };
}

function createRuntimeSnapshot(records) {
  return {
    status: 'ready',
    pendingCount: records.length,
    retryableFailureCount: 0,
    permanentFailureCount: 0,
    lastError: null,
    records
  };
}

function createRuntimeRecord(assetLocalId, overrides = {}) {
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
    uploadState: {
      assetLocalId,
      status: 'upload_authorized',
      retryCount: 0,
      localStagingPath: `/tmp/${assetLocalId}.png`,
      uploadAuthorizationId: `auth-${assetLocalId}`,
      uploadAuthorizationExpiresAt: '2099-04-09T00:00:00.000Z',
      uploadAuthorizationConsumedAt: null,
      objectKey: null,
      assetServiceAssetId: null,
      previousStatus: null,
      lastTransitionAt: '2026-04-09T00:00:00.000Z',
      lastError: null
    },
    ...overrides
  };
}

test('buildConversationAssetObjectUploadPreparationResult includes only object-upload candidates and reports readiness', () => {
  const result = buildConversationAssetObjectUploadPreparationResult(
    { limit: 10 },
    [
      createAttachmentItem('asset-ready'),
      createAttachmentItem('asset-in-progress'),
      createAttachmentItem('asset-registering', {
        processingStatus: 'awaiting_asset_service_registration',
        processingAction: 'register_asset_service'
      })
    ],
    createRuntimeSnapshot([
      createRuntimeRecord('asset-ready'),
      createRuntimeRecord('asset-in-progress', {
        uploadState: {
          assetLocalId: 'asset-in-progress',
          status: 'uploading_object_storage',
          retryCount: 0,
          localStagingPath: '/tmp/asset-in-progress.png',
          uploadAuthorizationId: 'auth-asset-in-progress',
          uploadAuthorizationExpiresAt: '2099-04-09T00:00:00.000Z',
          uploadAuthorizationConsumedAt: '2026-04-09T00:01:00.000Z',
          objectKey: null,
          assetServiceAssetId: null,
          previousStatus: null,
          lastTransitionAt: '2026-04-09T00:01:00.000Z',
          lastError: null
        }
      })
    ])
  );

  assert.deepEqual(result.summary, {
    itemCount: 2,
    readyCount: 1,
    missingAuthorizationCount: 0,
    missingLocalFileCount: 0,
    inProgressCount: 1
  });
  assert.equal(result.items[0].assetLocalId, 'asset-ready');
  assert.equal(result.items[0].objectUploadReady, true);
  assert.equal(result.items[0].objectUploadBlockingReason, null);
  assert.deepEqual(result.items[0].objectUploadMaterial, {
    assetLocalId: 'asset-ready',
    platform: 'telegram',
    instanceId: 'telegram:instance-1',
    accountId: 'telegram:account-1',
    conversationId: 'conversation-1',
    messageId: 'message-asset-ready',
    kind: 'image',
    mimeType: 'image/png',
    fileName: 'asset-ready.png',
    sizeBytes: 128,
    sha256: 'sha256-asset-ready',
    localStagingPath: '/tmp/asset-ready.png',
    uploadAuthorizationId: 'auth-asset-ready',
    uploadAuthorizationExpiresAt: '2099-04-09T00:00:00.000Z'
  });
  assert.equal(result.items[1].assetLocalId, 'asset-in-progress');
  assert.equal(result.items[1].objectUploadReady, false);
  assert.equal(result.items[1].objectUploadBlockingReason, 'upload_in_progress');
});

test('buildConversationAssetObjectUploadPreparationResult reports missing upload authorization separately', () => {
  const result = buildConversationAssetObjectUploadPreparationResult(
    { limit: 10 },
    [
      createAttachmentItem('asset-missing-auth')
    ],
    createRuntimeSnapshot([
      createRuntimeRecord('asset-missing-auth', {
        uploadState: {
          assetLocalId: 'asset-missing-auth',
          status: 'upload_authorized',
          retryCount: 0,
          localStagingPath: '/tmp/asset-missing-auth.png',
          uploadAuthorizationId: null,
          uploadAuthorizationExpiresAt: null,
          uploadAuthorizationConsumedAt: null,
          objectKey: null,
          assetServiceAssetId: null,
          previousStatus: null,
          lastTransitionAt: '2026-04-09T00:00:00.000Z',
          lastError: null
        }
      })
    ])
  );

  assert.deepEqual(result.summary, {
    itemCount: 1,
    readyCount: 0,
    missingAuthorizationCount: 1,
    missingLocalFileCount: 0,
    inProgressCount: 0
  });
  assert.equal(result.items[0].objectUploadReady, false);
  assert.equal(result.items[0].objectUploadBlockingReason, 'missing_upload_authorization');
  assert.equal(result.items[0].objectUploadMaterial, null);
});
