'use strict';

const assert = require('node:assert/strict');
const path = require('node:path');
const test = require('node:test');

const {
  buildConversationAssetStagingPlan,
  resolveConversationAssetStagingExtension
} = require('../dist/conversation-asset-staging.js');

function createRecord(overrides = {}) {
  return {
    assetLocalId: 'asset-local-1',
    platform: 'telegram',
    instanceId: 'telegram:instance-1',
    accountId: 'telegram:account-1',
    conversationId: '-1003477102385',
    messageId: 'message-1',
    kind: 'image',
    mimeType: 'image/png',
    fileName: '客户截图.png',
    sizeBytes: 2048,
    sha256: 'sha256-1',
    sourceUrl: 'https://example.invalid/media/customer-image.png',
    uploadState: {
      status: 'pending_capture',
      retryCount: 0,
      localStagingPath: null,
      uploadAuthorizationId: null,
      uploadAuthorizationExpiresAt: null,
      uploadAuthorizationConsumedAt: null,
      objectKey: null,
      assetServiceAssetId: null,
      previousStatus: null,
      lastTransitionAt: null,
      lastError: null
    },
    ...overrides
  };
}

test('conversation asset staging plan partitions by platform instance account and conversation', () => {
  const plan = buildConversationAssetStagingPlan('/tmp/kt3-staging', createRecord());

  assert.equal(plan.relativeDirectoryPath, path.join('telegram', 'telegram_instance-1', 'telegram_account-1', '1003477102385'));
  assert.equal(plan.fileName, 'asset-local-1-asset.png');
  assert.equal(
    plan.absoluteFilePath,
    path.join('/tmp/kt3-staging', 'telegram', 'telegram_instance-1', 'telegram_account-1', '1003477102385', 'asset-local-1-asset.png')
  );
});

test('conversation asset staging extension falls back from fileName to sourceUrl to mime type', () => {
  assert.equal(resolveConversationAssetStagingExtension(createRecord()), 'png');
  assert.equal(
    resolveConversationAssetStagingExtension(
      createRecord({
        fileName: null,
        sourceUrl: 'https://example.invalid/voice-note.ogg',
        mimeType: 'audio/ogg'
      })
    ),
    'ogg'
  );
  assert.equal(
    resolveConversationAssetStagingExtension(
      createRecord({
        fileName: null,
        sourceUrl: null,
        mimeType: 'application/pdf'
      })
    ),
    'pdf'
  );
  assert.equal(
    resolveConversationAssetStagingExtension(
      createRecord({
        fileName: null,
        sourceUrl: null,
        mimeType: null
      })
    ),
    'bin'
  );
});

test('conversation asset staging file name does not duplicate the asset id stem', () => {
  const plan = buildConversationAssetStagingPlan(
    '/tmp/kt3-staging',
    createRecord({
      fileName: 'asset-local-1.pdf',
      mimeType: 'application/pdf',
      kind: 'file'
    })
  );

  assert.equal(plan.fileName, 'asset-local-1.pdf');
});
