'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');

const {
  buildConversationAssetRegistrationPreparationResult
} = require('../dist/conversation-asset-registration-preparation.js');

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
    processingStatus: 'awaiting_asset_service_registration',
    processingAction: 'register_asset_service',
    processingReason: 'awaiting_asset_service_registration',
    localStagingExists: true,
    captureSourceKind: 'file',
    captureCapable: true,
    createdAt: '2026-04-09T00:00:00.000Z',
    uploadedAt: null,
    ...overrides
  };
}

test('buildConversationAssetRegistrationPreparationResult includes only registration candidates and reports readiness', () => {
  const result = buildConversationAssetRegistrationPreparationResult(
    { limit: 10 },
    [
      createAttachmentItem('asset-ready', {
        objectKey: 'conversation-assets/asset-ready.png'
      }),
      createAttachmentItem('asset-missing-object', {
        objectKey: null
      }),
      createAttachmentItem('asset-uploading', {
        processingStatus: 'uploading_object_storage',
        processingAction: 'upload_object_storage'
      })
    ]
  );

  assert.deepEqual(result.summary, {
    itemCount: 2,
    readyCount: 1,
    missingObjectKeyCount: 1,
    missingIdentityCount: 0
  });
  assert.equal(result.items.length, 2);
  assert.equal(result.items[0].assetLocalId, 'asset-ready');
  assert.equal(result.items[0].registrationReady, true);
  assert.equal(result.items[0].registrationBlockingReason, null);
  assert.deepEqual(result.items[0].registrationMaterial, {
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
    objectKey: 'conversation-assets/asset-ready.png'
  });
  assert.equal(result.items[1].assetLocalId, 'asset-missing-object');
  assert.equal(result.items[1].registrationReady, false);
  assert.equal(result.items[1].registrationBlockingReason, 'missing_object_key');
  assert.equal(result.items[1].registrationMaterial, null);
});

test('buildConversationAssetRegistrationPreparationResult reports missing registration identity separately', () => {
  const result = buildConversationAssetRegistrationPreparationResult(
    { limit: 10 },
    [
      createAttachmentItem('asset-missing-identity', {
        platform: '',
        objectKey: 'conversation-assets/asset-missing-identity.png'
      })
    ]
  );

  assert.deepEqual(result.summary, {
    itemCount: 1,
    readyCount: 0,
    missingObjectKeyCount: 0,
    missingIdentityCount: 1
  });
  assert.equal(result.items[0].registrationReady, false);
  assert.equal(result.items[0].registrationBlockingReason, 'missing_registration_identity');
});
