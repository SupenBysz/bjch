'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');

const {
  buildConversationArchiveAssetUploadRecordPatch,
  mapConversationAssetUploadStateToArchiveUploadStatus
} = require('../dist/conversation-asset-runtime-sync.js');
const { createConversationAssetUploadState } = require('../dist/conversation-asset-upload.js');

test('maps upload runtime statuses into coarse archive statuses', () => {
  assert.equal(
    mapConversationAssetUploadStateToArchiveUploadStatus(
      createConversationAssetUploadState('asset-1', { status: 'pending_capture' })
    ),
    'pending_capture'
  );
  assert.equal(
    mapConversationAssetUploadStateToArchiveUploadStatus(
      createConversationAssetUploadState('asset-2', { status: 'staging_local' })
    ),
    'pending_upload'
  );
  assert.equal(
    mapConversationAssetUploadStateToArchiveUploadStatus(
      createConversationAssetUploadState('asset-3', { status: 'uploaded' })
    ),
    'uploaded'
  );
  assert.equal(
    mapConversationAssetUploadStateToArchiveUploadStatus(
      createConversationAssetUploadState('asset-4', { status: 'retryable_failed', previousStatus: 'uploading_object_storage' })
    ),
    'failed'
  );
});

test('builds archive patch from a runtime record', () => {
  const uploadedAt = '2026-04-09T10:00:00.000Z';
  const patch = buildConversationArchiveAssetUploadRecordPatch({
    assetLocalId: 'asset-5',
    platform: 'telegram',
    instanceId: 'telegram:instance-1',
    accountId: 'telegram:account-1',
    conversationId: 'conversation-1',
    messageId: 'message-1',
    kind: 'image',
    mimeType: 'image/png',
    fileName: 'image.png',
    sizeBytes: 1024,
    sha256: 'sha256-image',
    sourceUrl: 'https://example.invalid/image.png',
    uploadState: createConversationAssetUploadState('asset-5', {
      status: 'awaiting_asset_service_registration',
      localStagingPath: '/tmp/image.png',
      uploadSessionId: 'upload-session-5',
      uploadAuthorizationId: 'upload-auth-5',
      uploadAuthorizationExpiresAt: '2026-04-09T10:12:00.000Z',
      uploadAuthorizationConsumedAt: '2026-04-09T10:01:00.000Z',
      objectKey: 'assets/image.png',
      assetServiceAssetId: 'asset-service-5',
      lastTransitionAt: uploadedAt
    })
  });

  assert.deepEqual(patch, {
    assetLocalId: 'asset-5',
    uploadStatus: 'pending_upload',
    resumeStatus: 'awaiting_asset_service_registration',
    previousStatus: null,
    localStagingPath: '/tmp/image.png',
    uploadSessionId: 'upload-session-5',
    uploadAuthorizationId: 'upload-auth-5',
    uploadAuthorizationExpiresAt: '2026-04-09T10:12:00.000Z',
    uploadAuthorizationConsumedAt: '2026-04-09T10:01:00.000Z',
    assetServiceAssetId: 'asset-service-5',
    objectKey: 'assets/image.png',
    uploadedAt: undefined
  });
});
