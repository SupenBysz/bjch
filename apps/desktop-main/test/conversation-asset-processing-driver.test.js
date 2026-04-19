'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');

const {
  advanceConversationAssetReadyForUploadAuthorization,
  expireConversationAssetUploadAuthorizations,
  invalidateConversationAssetMissingLocalStaging,
  prepareConversationAssetLocalStaging,
  retryConversationAssetLocalProcessingFailures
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
  const tempRoot = await fs.mkdtemp(path.join(os.tmpdir(), 'kt4-asset-driver-'));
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
  assert.equal(result.capturedCount, 0);
  assert.deepEqual(result.capturedAssetLocalIds, []);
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
  const tempRoot = await fs.mkdtemp(path.join(os.tmpdir(), 'kt4-asset-driver-ready-'));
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

test('prepareConversationAssetLocalStaging materializes local file sources into planned staging path', async (t) => {
  const tempRoot = await fs.mkdtemp(path.join(os.tmpdir(), 'kt4-asset-driver-capture-file-'));
  t.after(async () => {
    await fs.rm(tempRoot, { recursive: true, force: true });
  });

  const sourcePath = path.join(tempRoot, 'source-image.png');
  await fs.writeFile(sourcePath, 'png-binary');

  const runtime = createConversationAssetRuntime();
  await runtime.hydrate([
    {
      ...createRecord('asset-local-file'),
      sourceUrl: `file://${sourcePath}`
    }
  ]);

  const result = await prepareConversationAssetLocalStaging({
    runtime,
    stagingRootPath: tempRoot,
    persistRecord: async (record) => record
  });

  const transitioned = runtime.get('asset-local-file');
  const stagedPath = transitioned?.uploadState.localStagingPath;

  assert.equal(result.preparedCount, 1);
  assert.equal(result.capturedCount, 1);
  assert.ok(stagedPath);
  assert.equal(await fs.readFile(stagedPath, 'utf8'), 'png-binary');
});

test('prepareConversationAssetLocalStaging materializes data url sources into planned staging path', async (t) => {
  const tempRoot = await fs.mkdtemp(path.join(os.tmpdir(), 'kt4-asset-driver-capture-data-'));
  t.after(async () => {
    await fs.rm(tempRoot, { recursive: true, force: true });
  });

  const runtime = createConversationAssetRuntime();
  await runtime.hydrate([
    {
      ...createRecord('asset-local-data'),
      sourceUrl: 'data:text/plain;base64,aGVsbG8td29ybGQ='
    }
  ]);

  const result = await prepareConversationAssetLocalStaging({
    runtime,
    stagingRootPath: tempRoot,
    persistRecord: async (record) => record
  });

  const transitioned = runtime.get('asset-local-data');
  const stagedPath = transitioned?.uploadState.localStagingPath;

  assert.equal(result.preparedCount, 1);
  assert.equal(result.capturedCount, 1);
  assert.ok(stagedPath);
  assert.equal(await fs.readFile(stagedPath, 'utf8'), 'hello-world');
});

test('retryConversationAssetLocalProcessingFailures restores retryable local capture work to previous active status', async () => {
  const runtime = createConversationAssetRuntime();
  await runtime.hydrate([
    {
      ...createRecord('asset-retry-local'),
      sourceUrl: 'data:text/plain;base64,aGVsbG8=',
      uploadState: createConversationAssetUploadState('asset-retry-local', {
        status: 'retryable_failed',
        previousStatus: 'pending_capture',
        lastError: 'capture_failed_once'
      })
    },
    {
      ...createRecord('asset-retry-remote'),
      sourceUrl: 'https://example.invalid/file.pdf',
      uploadState: createConversationAssetUploadState('asset-retry-remote', {
        status: 'retryable_failed',
        previousStatus: 'pending_capture',
        lastError: 'remote_capture_not_supported'
      })
    }
  ]);

  const persisted = [];
  const result = await retryConversationAssetLocalProcessingFailures({
    runtime,
    stagingRootPath: '/tmp/kt4-asset-driver-retry',
    persistRecord: async (record) => {
      persisted.push(record);
      return record;
    }
  });

  assert.equal(result.retriedCount, 1);
  assert.deepEqual(result.retriedAssetLocalIds, ['asset-retry-local']);
  assert.equal(runtime.get('asset-retry-local')?.uploadState.status, 'pending_capture');
  assert.equal(runtime.get('asset-retry-remote')?.uploadState.status, 'retryable_failed');
  assert.equal(persisted.length, 1);
});

test('retryConversationAssetLocalProcessingFailures also restores retryable upload authorization work', async () => {
  const runtime = createConversationAssetRuntime();
  await runtime.hydrate([
    {
      ...createRecord('asset-retry-auth'),
      uploadState: createConversationAssetUploadState('asset-retry-auth', {
        status: 'retryable_failed',
        previousStatus: 'pending_upload_authorization',
        localStagingPath: '/tmp/kt4-asset-auth.png',
        lastError: 'authorization_request_failed'
      })
    }
  ]);

  const persisted = [];
  const result = await retryConversationAssetLocalProcessingFailures({
    runtime,
    stagingRootPath: '/tmp/kt4-asset-driver-retry-auth',
    persistRecord: async (record) => {
      persisted.push(record);
      return record;
    }
  });

  assert.equal(result.retriedCount, 1);
  assert.deepEqual(result.retriedAssetLocalIds, ['asset-retry-auth']);
  assert.equal(runtime.get('asset-retry-auth')?.uploadState.status, 'pending_upload_authorization');
  assert.equal(persisted.length, 1);
});

test('retryConversationAssetLocalProcessingFailures restores retryable asset registration work', async () => {
  const runtime = createConversationAssetRuntime();
  await runtime.hydrate([
    {
      ...createRecord('asset-retry-register'),
      uploadState: createConversationAssetUploadState('asset-retry-register', {
        status: 'retryable_failed',
        previousStatus: 'awaiting_asset_service_registration',
        localStagingPath: '/tmp/kt4-asset-register.png',
        objectKey: 'conversation-assets/telegram/x.png',
        lastError: 'asset_service_registration_failed'
      })
    }
  ]);

  const persisted = [];
  const result = await retryConversationAssetLocalProcessingFailures({
    runtime,
    stagingRootPath: '/tmp/kt4-asset-driver-retry-register',
    persistRecord: async (record) => {
      persisted.push(record);
      return record;
    }
  });

  assert.equal(result.retriedCount, 1);
  assert.deepEqual(result.retriedAssetLocalIds, ['asset-retry-register']);
  assert.equal(runtime.get('asset-retry-register')?.uploadState.status, 'awaiting_asset_service_registration');
  assert.equal(persisted.length, 1);
});

test('expireConversationAssetUploadAuthorizations returns expired authorizations to pending upload authorization', async () => {
  const runtime = createConversationAssetRuntime();
  await runtime.hydrate([
    {
      ...createRecord('asset-expired-auth'),
      uploadState: createConversationAssetUploadState('asset-expired-auth', {
        status: 'upload_authorized',
        localStagingPath: '/tmp/kt4-asset-expired.png',
        uploadAuthorizationId: 'auth-expired',
        uploadAuthorizationExpiresAt: '2026-04-01T00:00:00.000Z'
      })
    },
    {
      ...createRecord('asset-valid-auth'),
      uploadState: createConversationAssetUploadState('asset-valid-auth', {
        status: 'upload_authorized',
        localStagingPath: '/tmp/kt4-asset-valid.png',
        uploadAuthorizationId: 'auth-valid',
        uploadAuthorizationExpiresAt: '2099-04-01T00:00:00.000Z'
      })
    }
  ]);

  const persisted = [];
  const result = await expireConversationAssetUploadAuthorizations({
    runtime,
    stagingRootPath: '/tmp/kt4-asset-driver-expire',
    persistRecord: async (record) => {
      persisted.push(record);
      return record;
    }
  });

  assert.equal(result.expiredCount, 1);
  assert.deepEqual(result.expiredAssetLocalIds, ['asset-expired-auth']);
  assert.equal(runtime.get('asset-expired-auth')?.uploadState.status, 'pending_upload_authorization');
  assert.equal(runtime.get('asset-expired-auth')?.uploadState.uploadAuthorizationId, null);
  assert.equal(runtime.get('asset-valid-auth')?.uploadState.status, 'upload_authorized');
  assert.equal(persisted.length, 1);
});

test('invalidateConversationAssetMissingLocalStaging returns missing staged files to staging_local', async () => {
  const runtime = createConversationAssetRuntime();
  await runtime.hydrate([
    {
      ...createRecord('asset-missing-staging'),
      uploadState: createConversationAssetUploadState('asset-missing-staging', {
        status: 'pending_upload_authorization',
        localStagingPath: '/tmp/kt4-asset-missing.png',
        lastError: null
      })
    }
  ]);

  const persisted = [];
  const result = await invalidateConversationAssetMissingLocalStaging({
    runtime,
    stagingRootPath: '/tmp/kt4-asset-driver-missing-staging',
    persistRecord: async (record) => {
      persisted.push(record);
      return record;
    }
  });

  assert.equal(result.invalidatedCount, 1);
  assert.deepEqual(result.invalidatedAssetLocalIds, ['asset-missing-staging']);
  assert.equal(runtime.get('asset-missing-staging')?.uploadState.status, 'staging_local');
  assert.equal(runtime.get('asset-missing-staging')?.uploadState.lastError, 'local_staging_missing');
  assert.equal(persisted.length, 1);
});
