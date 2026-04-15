'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');

const {
  advanceConversationAssetUploadState,
  createConversationAssetUploadState,
  hasConversationAssetTemporaryUploadAuthorization
} = require('../dist/conversation-asset-upload.js');

test('conversation asset upload state machine advances through local staging, direct upload, and registration', () => {
  const initial = createConversationAssetUploadState('asset-1');

  const localStaging = advanceConversationAssetUploadState(initial, {
    type: 'start-local-staging',
    at: '2026-04-08T10:00:00.000Z',
    localStagingPath: '/tmp/staging/asset-1'
  });

  assert.equal(localStaging.applied, true);
  assert.equal(localStaging.state.status, 'staging_local');
  assert.equal(localStaging.state.localStagingPath, '/tmp/staging/asset-1');

  const staged = advanceConversationAssetUploadState(localStaging.state, {
    type: 'complete-local-staging',
    at: '2026-04-08T10:01:00.000Z',
    localStagingPath: '/tmp/staging/asset-1.bin'
  });

  assert.equal(staged.applied, true);
  assert.equal(staged.state.status, 'pending_upload_authorization');
  assert.equal(staged.state.localStagingPath, '/tmp/staging/asset-1.bin');

  const authorized = advanceConversationAssetUploadState(staged.state, {
    type: 'issue-upload-authorization',
    at: '2026-04-08T10:02:00.000Z',
    uploadSessionId: 'session-1',
    authorizationId: 'auth-1',
    authorizationExpiresAt: '2026-04-08T10:12:00.000Z',
    objectKey: 'assets/asset-1.bin'
  });

  assert.equal(authorized.applied, true);
  assert.equal(authorized.state.status, 'upload_authorized');
  assert.equal(authorized.state.uploadSessionId, 'session-1');
  assert.equal(authorized.state.uploadAuthorizationId, 'auth-1');
  assert.equal(hasConversationAssetTemporaryUploadAuthorization(authorized.state), true);

  const uploading = advanceConversationAssetUploadState(authorized.state, {
    type: 'begin-object-storage-upload',
    at: '2026-04-08T10:03:00.000Z'
  });

  assert.equal(uploading.applied, true);
  assert.equal(uploading.state.status, 'uploading_object_storage');
  assert.equal(uploading.state.uploadAuthorizationConsumedAt, '2026-04-08T10:03:00.000Z');

  const uploadedToObjectStorage = advanceConversationAssetUploadState(uploading.state, {
    type: 'complete-object-storage-upload',
    at: '2026-04-08T10:04:00.000Z',
    objectKey: 'assets/asset-1.bin'
  });

  assert.equal(uploadedToObjectStorage.applied, true);
  assert.equal(uploadedToObjectStorage.state.status, 'awaiting_asset_service_registration');
  assert.equal(uploadedToObjectStorage.state.objectKey, 'assets/asset-1.bin');
  assert.equal(uploadedToObjectStorage.state.uploadSessionId, 'session-1');
  assert.equal(uploadedToObjectStorage.state.uploadAuthorizationId, 'auth-1');
  assert.equal(uploadedToObjectStorage.state.uploadAuthorizationExpiresAt, '2026-04-08T10:12:00.000Z');

  const registering = advanceConversationAssetUploadState(uploadedToObjectStorage.state, {
    type: 'begin-asset-service-registration',
    at: '2026-04-08T10:05:00.000Z'
  });

  assert.equal(registering.applied, true);
  assert.equal(registering.state.status, 'registering_asset_service');

  const completed = advanceConversationAssetUploadState(registering.state, {
    type: 'complete-asset-service-registration',
    at: '2026-04-08T10:06:00.000Z',
    assetServiceAssetId: 'asset-service-1'
  });

  assert.equal(completed.applied, true);
  assert.equal(completed.state.status, 'uploaded');
  assert.equal(completed.state.assetServiceAssetId, 'asset-service-1');
});

test('retryable failures preserve the prior stage and can be retried', () => {
  const staged = advanceConversationAssetUploadState(
    advanceConversationAssetUploadState(
      advanceConversationAssetUploadState(createConversationAssetUploadState('asset-2'), {
        type: 'start-local-staging'
      }).state,
      {
        type: 'complete-local-staging',
        localStagingPath: '/tmp/staging/asset-2.bin'
      }
    ).state,
    {
      type: 'issue-upload-authorization',
      uploadSessionId: 'session-2',
      authorizationId: 'auth-2',
      authorizationExpiresAt: '2026-04-08T10:12:00.000Z'
    }
  ).state;

  const failed = advanceConversationAssetUploadState(staged, {
    type: 'mark-retryable-failure',
    at: '2026-04-08T10:07:00.000Z',
    error: 'network_glitch'
  });

  assert.equal(failed.applied, true);
  assert.equal(failed.state.status, 'retryable_failed');
  assert.equal(failed.state.previousStatus, 'upload_authorized');
  assert.equal(failed.state.retryCount, 1);
  assert.equal(failed.state.lastError, 'network_glitch');

  const retried = advanceConversationAssetUploadState(failed.state, {
    type: 'retry',
    at: '2026-04-08T10:08:00.000Z'
  });

  assert.equal(retried.applied, true);
  assert.equal(retried.state.status, 'upload_authorized');
  assert.equal(retried.state.previousStatus, null);
  assert.equal(retried.state.lastError, null);
  assert.equal(retried.state.retryCount, 1);
});

test('expired upload authorization returns to pending upload authorization', () => {
  const authorized = advanceConversationAssetUploadState(
    advanceConversationAssetUploadState(
      advanceConversationAssetUploadState(createConversationAssetUploadState('asset-expire-auth'), {
        type: 'start-local-staging'
      }).state,
      {
        type: 'complete-local-staging',
        localStagingPath: '/tmp/staging/asset-expire-auth.bin'
      }
    ).state,
    {
      type: 'issue-upload-authorization',
      uploadSessionId: 'session-expire',
      authorizationId: 'auth-expire',
      authorizationExpiresAt: '2026-04-08T10:12:00.000Z'
    }
  ).state;

  const expired = advanceConversationAssetUploadState(authorized, {
    type: 'expire-upload-authorization',
    at: '2026-04-08T10:13:00.000Z'
  });

  assert.equal(expired.applied, true);
  assert.equal(expired.state.status, 'pending_upload_authorization');
  assert.equal(expired.state.uploadSessionId, null);
  assert.equal(expired.state.uploadAuthorizationId, null);
  assert.equal(expired.state.uploadAuthorizationExpiresAt, null);
  assert.equal(expired.state.uploadAuthorizationConsumedAt, null);
});

test('missing local staging invalidates upload authorization and returns to staging_local', () => {
  const authorized = advanceConversationAssetUploadState(
    advanceConversationAssetUploadState(
      advanceConversationAssetUploadState(createConversationAssetUploadState('asset-invalidate-local'), {
        type: 'start-local-staging',
        localStagingPath: '/tmp/staging/asset-invalidate-local.bin'
      }).state,
      {
        type: 'complete-local-staging',
        localStagingPath: '/tmp/staging/asset-invalidate-local.bin'
      }
    ).state,
    {
      type: 'issue-upload-authorization',
      uploadSessionId: 'session-local',
      authorizationId: 'auth-local',
      authorizationExpiresAt: '2026-04-08T10:12:00.000Z'
    }
  ).state;

  const invalidated = advanceConversationAssetUploadState(authorized, {
    type: 'invalidate-local-staging',
    at: '2026-04-08T10:11:00.000Z',
    error: 'local_staging_missing'
  });

  assert.equal(invalidated.applied, true);
  assert.equal(invalidated.state.status, 'staging_local');
  assert.equal(invalidated.state.uploadSessionId, null);
  assert.equal(invalidated.state.uploadAuthorizationId, null);
  assert.equal(invalidated.state.uploadAuthorizationExpiresAt, null);
  assert.equal(invalidated.state.uploadAuthorizationConsumedAt, null);
  assert.equal(invalidated.state.lastError, 'local_staging_missing');
});

test('permanent failures terminate unfinished uploads', () => {
  const uploading = advanceConversationAssetUploadState(
    advanceConversationAssetUploadState(
      advanceConversationAssetUploadState(
        advanceConversationAssetUploadState(createConversationAssetUploadState('asset-3'), {
          type: 'start-local-staging'
        }).state,
        {
          type: 'complete-local-staging',
          localStagingPath: '/tmp/staging/asset-3.bin'
        }
      ).state,
      {
        type: 'issue-upload-authorization',
        uploadSessionId: 'session-3',
        authorizationId: 'auth-3',
        authorizationExpiresAt: '2026-04-08T10:12:00.000Z'
      }
    ).state,
    {
      type: 'begin-object-storage-upload'
    }
  ).state;

  const failed = advanceConversationAssetUploadState(uploading, {
    type: 'mark-permanent-failure',
    at: '2026-04-08T10:09:00.000Z',
    error: 'asset_service_rejected_asset'
  });

  assert.equal(failed.applied, true);
  assert.equal(failed.state.status, 'permanent_failed');
  assert.equal(failed.state.previousStatus, 'uploading_object_storage');
  assert.equal(failed.state.lastError, 'asset_service_rejected_asset');
});
