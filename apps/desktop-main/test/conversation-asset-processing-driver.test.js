'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');

const {
  advanceConversationAssetReadyForUploadAuthorization,
  prepareConversationAssetLocalStaging
} = require('../dist/conversation-asset-processing-driver.js');
const { createConversationAssetRuntime } = require('../dist/conversation-asset-runtime.js');
const { createConversationAssetUploadState } = require('../dist/conversation-asset-upload.js');

function createRecord(assetLocalId, status = 'pending_capture') {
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
    sizeBytes: 2048,
    sha256: `sha256-${assetLocalId}`,
    sourceUrl: null,
    uploadState: createConversationAssetUploadState(assetLocalId, {
      status
    })
  };
}

test('prepareConversationAssetLocalStaging assigns deterministic local staging path and persists transition', async (t) => {
  const tempRoot = await fs.mkdtemp(path.join(os.tmpdir(), 'kt3-asset-driver-'));
  t.after(async () => {
    await fs.rm(tempRoot, { recursive: true, force: true });
  });

  const runtime = createConversationAssetRuntime();
  await runtime.hydrate([
    createRecord('asset-local-1'),
    createRecord('asset-upload-ignored', 'pending_upload_authorization')
  ]);

  const persisted = [];
  const result = await prepareConversationAssetLocalStaging({
    runtime,
    stagingRootPath: tempRoot,
    persistRecord: async (record) => {
      persisted.push(record);
      return record;
    }
  });

  assert.equal(result.preparedCount, 1);
  assert.deepEqual(result.preparedAssetLocalIds, ['asset-local-1']);
  assert.equal(persisted.length, 1);

  const transitioned = runtime.get('asset-local-1');
  assert.equal(transitioned?.uploadState.status, 'staging_local');
  assert.equal(
    transitioned?.uploadState.localStagingPath,
    path.join(
      tempRoot,
      'telegram',
      'telegram_instance-1',
      'telegram_account-1',
      'conversation-1',
      'asset-local-1.png'
    )
  );

  const ignored = runtime.get('asset-upload-ignored');
  assert.equal(ignored?.uploadState.status, 'pending_upload_authorization');
});

test('advanceConversationAssetReadyForUploadAuthorization promotes staging_local after planned file exists', async (t) => {
  const tempRoot = await fs.mkdtemp(path.join(os.tmpdir(), 'kt3-asset-driver-ready-'));
  t.after(async () => {
    await fs.rm(tempRoot, { recursive: true, force: true });
  });

  const localStagingPath = path.join(
    tempRoot,
    'telegram',
    'telegram_instance-1',
    'telegram_account-1',
    'conversation-1',
    'asset-local-ready.png'
  );

  await fs.mkdir(path.dirname(localStagingPath), { recursive: true });
  await fs.writeFile(localStagingPath, 'binary');

  const runtime = createConversationAssetRuntime();
  await runtime.hydrate([
    {
      ...createRecord('asset-local-ready', 'staging_local'),
      uploadState: createConversationAssetUploadState('asset-local-ready', {
        status: 'staging_local',
        localStagingPath
      })
    }
  ]);

  const persisted = [];
  const result = await advanceConversationAssetReadyForUploadAuthorization({
    runtime,
    stagingRootPath: tempRoot,
    persistRecord: async (record) => {
      persisted.push(record);
      return record;
    }
  });

  assert.equal(result.advancedCount, 1);
  assert.deepEqual(result.advancedAssetLocalIds, ['asset-local-ready']);
  assert.equal(persisted.length, 1);
  assert.equal(runtime.get('asset-local-ready')?.uploadState.status, 'pending_upload_authorization');
});
