'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');

const {
  buildConversationAssetExecutionPlan
} = require('../dist/conversation-asset-execution-plan.js');

test('buildConversationAssetExecutionPlan summarizes stage readiness and next action', () => {
  const plan = buildConversationAssetExecutionPlan({
    processingSnapshot: {
      status: 'ready',
      actionableCounts: {
        captureLocallyCount: 1,
        requestUploadAuthorizationCount: 2,
        uploadObjectStorageCount: 1,
        registerAssetServiceCount: 1,
        retryCount: 1
      },
      nextItem: {
        assetLocalId: 'asset-retry',
        action: 'retry',
        reason: 'retryable_failure',
        retryCount: 2,
        status: 'retryable_failed'
      },
      items: [
        { assetLocalId: 'asset-capture', action: 'capture_locally', reason: 'missing_local_staging_or_source_url', retryCount: 0, status: 'pending_capture' },
        { assetLocalId: 'asset-auth-ready', action: 'request_upload_authorization', reason: 'awaiting_temporary_upload_authorization', retryCount: 0, status: 'pending_upload_authorization' },
        { assetLocalId: 'asset-auth-blocked', action: 'request_upload_authorization', reason: 'awaiting_temporary_upload_authorization', retryCount: 0, status: 'pending_upload_authorization' },
        { assetLocalId: 'asset-upload', action: 'upload_object_storage', reason: 'awaiting_or_running_object_storage_upload', retryCount: 0, status: 'upload_authorized' },
        { assetLocalId: 'asset-register', action: 'register_asset_service', reason: 'awaiting_asset_service_registration', retryCount: 0, status: 'awaiting_asset_service_registration' },
        { assetLocalId: 'asset-retry', action: 'retry', reason: 'retryable_failure', retryCount: 2, status: 'retryable_failed' }
      ]
    },
    uploadPreparation: {
      input: { limit: 50 },
      summary: {
        itemCount: 2,
        readyCount: 1,
        missingLocalFileCount: 0,
        missingIdentityCount: 1
      },
      items: []
    },
    objectUploadPreparation: {
      input: { limit: 50 },
      summary: {
        itemCount: 1,
        readyCount: 1,
        missingAuthorizationCount: 0,
        missingLocalFileCount: 0,
        inProgressCount: 0
      },
      items: []
    },
    registrationPreparation: {
      input: { limit: 50 },
      summary: {
        itemCount: 1,
        readyCount: 1,
        missingObjectKeyCount: 0,
        missingIdentityCount: 0
      },
      items: []
    }
  });

  assert.equal(plan.status, 'ready');
  assert.equal(plan.totalActionableCount, 6);
  assert.equal(plan.nextAction, 'retry');
  assert.deepEqual(plan.stages, [
    {
      action: 'capture_locally',
      pendingCount: 1,
      readyCount: 1,
      blockedCount: 0
    },
    {
      action: 'request_upload_authorization',
      pendingCount: 2,
      readyCount: 1,
      blockedCount: 1
    },
    {
      action: 'upload_object_storage',
      pendingCount: 1,
      readyCount: 1,
      blockedCount: 0
    },
    {
      action: 'register_asset_service',
      pendingCount: 1,
      readyCount: 1,
      blockedCount: 0
    },
    {
      action: 'retry',
      pendingCount: 1,
      readyCount: 1,
      blockedCount: 0
    }
  ]);
});
