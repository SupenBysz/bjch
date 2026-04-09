'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');

const {
  buildConversationArchiveAttachmentControlSurface
} = require('../dist/conversation-asset-query-control.js');
const {
  enrichConversationArchiveAttachmentViewWithProcessing
} = require('../dist/conversation-asset-query-enrichment.js');
const { createConversationAssetRuntime } = require('../dist/conversation-asset-runtime.js');
const { createConversationAssetUploadState } = require('../dist/conversation-asset-upload.js');

function writeTempFile(dir, name, content = 'asset') {
  const filePath = path.join(dir, name);
  fs.writeFileSync(filePath, content);
  return filePath;
}

function createRuntimeRecord(assetLocalId, status, overrides = {}) {
  return {
    assetLocalId,
    platform: 'telegram',
    instanceId: 'telegram:instance-1',
    accountId: 'telegram:account-1',
    conversationId: overrides.conversationId ?? 'conversation-1',
    messageId: overrides.messageId ?? `message-${assetLocalId}`,
    kind: 'image',
    mimeType: 'image/png',
    fileName: `${assetLocalId}.png`,
    sizeBytes: 128,
    sha256: `sha256-${assetLocalId}`,
    sourceUrl: overrides.sourceUrl ?? null,
    uploadState: createConversationAssetUploadState(assetLocalId, {
      status,
      ...Object.fromEntries(Object.entries(overrides).filter(([key]) => !['conversationId', 'messageId', 'sourceUrl'].includes(key)))
    })
  };
}

function createAttachmentViewItem(assetLocalId, overrides = {}) {
  return {
    assetLocalId,
    platform: 'telegram',
    instanceId: 'telegram:instance-1',
    accountId: 'telegram:account-1',
    conversationId: overrides.conversationId ?? 'conversation-1',
    messageId: overrides.messageId ?? `message-${assetLocalId}`,
    kind: 'image',
    mimeType: 'image/png',
    fileName: `${assetLocalId}.png`,
    sizeBytes: 128,
    sha256: `sha256-${assetLocalId}`,
    sourceUrl: overrides.sourceUrl ?? null,
    localStagingPath: overrides.localStagingPath ?? null,
    assetServiceAssetId: overrides.assetServiceAssetId ?? null,
    objectKey: overrides.objectKey ?? null,
    downloadUrlSnapshot: null,
    uploadStatus: overrides.uploadStatus ?? 'pending_upload',
    createdAt: '2026-04-09T00:00:00.000Z',
    uploadedAt: overrides.uploadedAt ?? null
  };
}

test('buildConversationArchiveAttachmentControlSurface returns current-conversation preparation slices only', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'archive-control-'));
  const stagingReadyPath = writeTempFile(tmpDir, 'ready.png');
  const uploadReadyPath = writeTempFile(tmpDir, 'upload.png');

  const runtime = createConversationAssetRuntime();
  await runtime.hydrate([
    createRuntimeRecord('asset-auth', 'staging_local', {
      localStagingPath: stagingReadyPath
    }),
    createRuntimeRecord('asset-upload', 'upload_authorized', {
      localStagingPath: uploadReadyPath,
      uploadAuthorizationId: 'auth-1',
      uploadAuthorizationExpiresAt: '2026-04-10T00:00:00.000Z'
    }),
    createRuntimeRecord('asset-register', 'awaiting_asset_service_registration', {
      localStagingPath: uploadReadyPath,
      objectKey: 'oss/object-key'
    }),
    createRuntimeRecord('asset-other-conversation', 'staging_local', {
      conversationId: 'conversation-2',
      localStagingPath: writeTempFile(tmpDir, 'other.png')
    })
  ]);

  const enrichedAttachmentView = enrichConversationArchiveAttachmentViewWithProcessing(
    [
      createAttachmentViewItem('asset-auth', { localStagingPath: stagingReadyPath }),
      createAttachmentViewItem('asset-upload', { localStagingPath: uploadReadyPath }),
      createAttachmentViewItem('asset-register', {
        localStagingPath: uploadReadyPath,
        objectKey: 'oss/object-key'
      })
    ],
    {
      runtimeSnapshot: runtime.snapshot(),
      stagingRootPath: tmpDir
    }
  );

  const controlSurface = buildConversationArchiveAttachmentControlSurface({
    attachmentView: enrichedAttachmentView,
    runtimeSnapshot: runtime.snapshot(),
    stagingRootPath: tmpDir
  });

  assert.equal(controlSurface.summary.totalCount, 3);
  assert.equal(controlSurface.summary.totalActionableCount, 3);
  assert.equal(controlSurface.summary.nextAction, 'request_upload_authorization');

  assert.equal(controlSurface.control.uploadPreparation.summary.itemCount, 1);
  assert.equal(controlSurface.control.uploadPreparation.summary.readyCount, 1);
  assert.equal(controlSurface.control.uploadPreparation.items[0].assetLocalId, 'asset-auth');
  assert.equal(
    controlSurface.control.uploadPreparation.items[0].authorizationMaterial?.localStagingPath,
    stagingReadyPath
  );

  assert.equal(controlSurface.control.objectUploadPreparation.summary.itemCount, 1);
  assert.equal(controlSurface.control.objectUploadPreparation.summary.readyCount, 1);
  assert.equal(controlSurface.control.objectUploadPreparation.items[0].assetLocalId, 'asset-upload');
  assert.equal(
    controlSurface.control.objectUploadPreparation.items[0].objectUploadMaterial?.uploadAuthorizationId,
    'auth-1'
  );

  assert.equal(controlSurface.control.registrationPreparation.summary.itemCount, 1);
  assert.equal(controlSurface.control.registrationPreparation.summary.readyCount, 1);
  assert.equal(controlSurface.control.registrationPreparation.items[0].assetLocalId, 'asset-register');
  assert.equal(
    controlSurface.control.registrationPreparation.items[0].registrationMaterial?.objectKey,
    'oss/object-key'
  );

  const stageByAction = new Map(
    controlSurface.control.executionPlan.stages.map((stage) => [stage.action, stage])
  );
  assert.equal(controlSurface.control.executionPlan.totalActionableCount, 3);
  assert.equal(controlSurface.control.executionPlan.nextAction, 'register_asset_service');
  assert.equal(stageByAction.get('request_upload_authorization')?.pendingCount, 1);
  assert.equal(stageByAction.get('upload_object_storage')?.pendingCount, 1);
  assert.equal(stageByAction.get('register_asset_service')?.pendingCount, 1);
  assert.equal(stageByAction.get('capture_locally')?.pendingCount, 0);
  assert.equal(stageByAction.get('retry')?.pendingCount, 0);
});
