'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');

const {
  buildConversationAssetUploadPreparationResult
} = require('../dist/conversation-asset-upload-preparation.js');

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
    localStagingPath: null,
    assetServiceAssetId: null,
    objectKey: null,
    downloadUrlSnapshot: null,
    uploadStatus: 'pending_upload',
    processingStatus: 'pending_upload_authorization',
    processingAction: 'request_upload_authorization',
    processingReason: 'awaiting_temporary_upload_authorization',
    localStagingExists: false,
    captureSourceKind: 'file',
    captureCapable: true,
    createdAt: '2026-04-09T00:00:00.000Z',
    uploadedAt: null,
    ...overrides
  };
}

test('buildConversationAssetUploadPreparationResult includes only authorization-ready candidates and reports local file readiness', async (t) => {
  const tempRoot = await fs.mkdtemp(path.join(os.tmpdir(), 'kt3-asset-upload-preparation-'));
  t.after(async () => {
    await fs.rm(tempRoot, { recursive: true, force: true });
  });

  const readyPath = path.join(tempRoot, 'ready.png');
  await fs.writeFile(readyPath, 'binary');

  const result = buildConversationAssetUploadPreparationResult(
    { limit: 10 },
    [
      createAttachmentItem('asset-ready', {
        localStagingPath: readyPath,
        localStagingExists: true
      }),
      createAttachmentItem('asset-missing', {
        localStagingPath: path.join(tempRoot, 'missing.png'),
        localStagingExists: false
      }),
      createAttachmentItem('asset-uploaded', {
        uploadStatus: 'uploaded',
        processingStatus: 'uploaded',
        processingAction: 'none'
      })
    ]
  );

  assert.deepEqual(result.summary, {
    itemCount: 2,
    readyCount: 1,
    missingLocalFileCount: 1
  });
  assert.equal(result.items.length, 2);
  assert.equal(result.items[0].assetLocalId, 'asset-ready');
  assert.equal(result.items[0].readyForAuthorization, true);
  assert.equal(result.items[0].localFileSizeBytes, 6);
  assert.equal(result.items[1].assetLocalId, 'asset-missing');
  assert.equal(result.items[1].readyForAuthorization, false);
  assert.equal(result.items[1].localFileSizeBytes, null);
});
