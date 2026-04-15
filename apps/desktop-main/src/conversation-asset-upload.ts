export type ConversationAssetUploadStatus =
  | 'pending_capture'
  | 'staging_local'
  | 'pending_upload_authorization'
  | 'upload_authorized'
  | 'uploading_object_storage'
  | 'awaiting_asset_service_registration'
  | 'registering_asset_service'
  | 'uploaded'
  | 'retryable_failed'
  | 'permanent_failed';

export type ConversationAssetUploadTransitionType =
  | 'start-local-staging'
  | 'complete-local-staging'
  | 'invalidate-local-staging'
  | 'issue-upload-authorization'
  | 'expire-upload-authorization'
  | 'begin-object-storage-upload'
  | 'complete-object-storage-upload'
  | 'begin-asset-service-registration'
  | 'complete-asset-service-registration'
  | 'mark-retryable-failure'
  | 'mark-permanent-failure'
  | 'retry';

export interface ConversationAssetUploadTransition {
  type: ConversationAssetUploadTransitionType;
  at?: string;
  error?: string;
  localStagingPath?: string;
  uploadSessionId?: string;
  authorizationId?: string;
  authorizationExpiresAt?: string;
  objectKey?: string;
  assetServiceAssetId?: string;
}

export interface ConversationAssetUploadState {
  assetLocalId: string;
  status: ConversationAssetUploadStatus;
  retryCount: number;
  localStagingPath: string | null;
  uploadSessionId: string | null;
  uploadAuthorizationId: string | null;
  uploadAuthorizationExpiresAt: string | null;
  uploadAuthorizationConsumedAt: string | null;
  objectKey: string | null;
  assetServiceAssetId: string | null;
  previousStatus: Exclude<ConversationAssetUploadStatus, 'retryable_failed' | 'permanent_failed'> | null;
  lastTransitionAt: string | null;
  lastError: string | null;
}

export interface ConversationAssetUploadTransitionResult {
  state: ConversationAssetUploadState;
  applied: boolean;
  reason?: string;
}

const ACTIVE_STATUSES: readonly Exclude<ConversationAssetUploadStatus, 'retryable_failed' | 'permanent_failed' | 'uploaded'>[] = [
  'pending_capture',
  'staging_local',
  'pending_upload_authorization',
  'upload_authorized',
  'uploading_object_storage',
  'awaiting_asset_service_registration',
  'registering_asset_service'
];

function cloneConversationAssetUploadState(state: ConversationAssetUploadState): ConversationAssetUploadState {
  return { ...state };
}

function buildInvalidTransitionResult(
  current: ConversationAssetUploadState,
  reason: string
): ConversationAssetUploadTransitionResult {
  return {
    state: cloneConversationAssetUploadState(current),
    applied: false,
    reason
  };
}

function isActiveConversationAssetUploadStatus(
  status: ConversationAssetUploadStatus
): status is Exclude<ConversationAssetUploadStatus, 'retryable_failed' | 'permanent_failed' | 'uploaded'> {
  return ACTIVE_STATUSES.includes(status as Exclude<ConversationAssetUploadStatus, 'retryable_failed' | 'permanent_failed' | 'uploaded'>);
}

function buildUpdatedState(
  current: ConversationAssetUploadState,
  patch: Partial<ConversationAssetUploadState>,
  at: string
): ConversationAssetUploadState {
  return {
    ...current,
    ...patch,
    lastTransitionAt: at
  };
}

export function createConversationAssetUploadState(
  assetLocalId: string,
  overrides: Partial<ConversationAssetUploadState> = {}
): ConversationAssetUploadState {
  return {
    assetLocalId,
    status: 'pending_capture',
    retryCount: 0,
    localStagingPath: null,
    uploadSessionId: null,
    uploadAuthorizationId: null,
    uploadAuthorizationExpiresAt: null,
    uploadAuthorizationConsumedAt: null,
    objectKey: null,
    assetServiceAssetId: null,
    previousStatus: null,
    lastTransitionAt: null,
    lastError: null,
    ...overrides
  };
}

export function isConversationAssetUploadTerminal(state: ConversationAssetUploadState): boolean {
  return state.status === 'uploaded' || state.status === 'permanent_failed';
}

export function isConversationAssetUploadRetryableFailure(state: ConversationAssetUploadState): boolean {
  return state.status === 'retryable_failed';
}

export function hasConversationAssetTemporaryUploadAuthorization(state: ConversationAssetUploadState): boolean {
  return state.status === 'upload_authorized' || state.status === 'uploading_object_storage';
}

export function advanceConversationAssetUploadState(
  current: ConversationAssetUploadState,
  transition: ConversationAssetUploadTransition
): ConversationAssetUploadTransitionResult {
  const at = transition.at ?? new Date().toISOString();

  switch (transition.type) {
    case 'start-local-staging':
      if (current.status !== 'pending_capture') {
        return buildInvalidTransitionResult(current, 'local_staging_can_only_start_from_pending_capture');
      }

      return {
        applied: true,
        state: buildUpdatedState(current, {
          status: 'staging_local',
          localStagingPath: transition.localStagingPath ?? current.localStagingPath,
          lastError: null,
          previousStatus: null
        }, at)
      };

    case 'complete-local-staging':
      if (current.status !== 'staging_local') {
        return buildInvalidTransitionResult(current, 'local_staging_can_only_complete_from_staging_local');
      }

      return {
        applied: true,
        state: buildUpdatedState(current, {
          status: 'pending_upload_authorization',
          localStagingPath: transition.localStagingPath,
          lastError: null,
          previousStatus: null
        }, at)
      };

    case 'invalidate-local-staging':
      if (current.status !== 'pending_upload_authorization' && current.status !== 'upload_authorized') {
        return buildInvalidTransitionResult(current, 'local_staging_invalidation_requires_pending_upload_authorization_or_upload_authorized');
      }

      return {
        applied: true,
        state: buildUpdatedState(current, {
          status: 'staging_local',
          uploadSessionId: null,
          uploadAuthorizationId: null,
          uploadAuthorizationExpiresAt: null,
          uploadAuthorizationConsumedAt: null,
          lastError: transition.error ?? 'local_staging_missing',
          previousStatus: null
        }, at)
      };

    case 'issue-upload-authorization':
      if (current.status !== 'pending_upload_authorization') {
        return buildInvalidTransitionResult(current, 'upload_authorization_requires_pending_upload_authorization');
      }

      return {
        applied: true,
        state: buildUpdatedState(current, {
          status: 'upload_authorized',
          uploadSessionId: transition.uploadSessionId ?? current.uploadSessionId,
          uploadAuthorizationId: transition.authorizationId ?? current.uploadAuthorizationId,
          uploadAuthorizationExpiresAt: transition.authorizationExpiresAt ?? current.uploadAuthorizationExpiresAt,
          objectKey: transition.objectKey ?? current.objectKey,
          uploadAuthorizationConsumedAt: null,
          lastError: null,
          previousStatus: null
        }, at)
      };

    case 'expire-upload-authorization':
      if (current.status !== 'upload_authorized') {
        return buildInvalidTransitionResult(current, 'upload_authorization_expiry_requires_upload_authorized');
      }

      return {
        applied: true,
        state: buildUpdatedState(current, {
          status: 'pending_upload_authorization',
          uploadSessionId: null,
          uploadAuthorizationId: null,
          uploadAuthorizationExpiresAt: null,
          uploadAuthorizationConsumedAt: null,
          lastError: null,
          previousStatus: null
        }, at)
      };

    case 'begin-object-storage-upload':
      if (current.status !== 'upload_authorized') {
        return buildInvalidTransitionResult(current, 'object_storage_upload_requires_upload_authorized');
      }

      return {
        applied: true,
        state: buildUpdatedState(current, {
          status: 'uploading_object_storage',
          uploadAuthorizationConsumedAt: at,
          lastError: null,
          previousStatus: null
        }, at)
      };

    case 'complete-object-storage-upload':
      if (current.status !== 'uploading_object_storage') {
        return buildInvalidTransitionResult(current, 'object_storage_upload_completion_requires_uploading_object_storage');
      }

      return {
        applied: true,
        state: buildUpdatedState(current, {
          status: 'awaiting_asset_service_registration',
          objectKey: transition.objectKey ?? current.objectKey,
          lastError: null,
          previousStatus: null
        }, at)
      };

    case 'begin-asset-service-registration':
      if (current.status !== 'awaiting_asset_service_registration') {
        return buildInvalidTransitionResult(current, 'asset_service_registration_requires_object_storage_completion');
      }

      return {
        applied: true,
        state: buildUpdatedState(current, {
          status: 'registering_asset_service',
          lastError: null,
          previousStatus: null
        }, at)
      };

    case 'complete-asset-service-registration':
      if (current.status !== 'registering_asset_service') {
        return buildInvalidTransitionResult(current, 'asset_service_registration_completion_requires_registering_asset_service');
      }

      return {
        applied: true,
        state: buildUpdatedState(current, {
          status: 'uploaded',
          assetServiceAssetId: transition.assetServiceAssetId ?? current.assetServiceAssetId,
          lastError: null,
          previousStatus: null
        }, at)
      };

    case 'mark-retryable-failure':
      if (!isActiveConversationAssetUploadStatus(current.status) && current.status !== 'retryable_failed') {
        return buildInvalidTransitionResult(current, 'retryable_failure_requires_an_active_or_retrying_upload');
      }

      return {
        applied: true,
        state: buildUpdatedState(current, {
          status: 'retryable_failed',
          previousStatus:
            current.status === 'retryable_failed'
              ? current.previousStatus
              : current.status,
          retryCount: current.retryCount + 1,
          lastError: transition.error ?? 'conversation_asset_upload_retryable_failure'
        }, at)
      };

    case 'mark-permanent-failure':
      if (current.status === 'uploaded' || current.status === 'permanent_failed') {
        return buildInvalidTransitionResult(current, 'permanent_failure_requires_an_unfinished_upload');
      }

      return {
        applied: true,
        state: buildUpdatedState(current, {
          status: 'permanent_failed',
          previousStatus:
            current.status === 'retryable_failed'
              ? current.previousStatus
              : current.status,
          lastError: transition.error ?? 'conversation_asset_upload_permanent_failure'
        }, at)
      };

    case 'retry':
      if (current.status !== 'retryable_failed' || !current.previousStatus) {
        return buildInvalidTransitionResult(current, 'retry_requires_retryable_failed_with_previous_status');
      }

      return {
        applied: true,
        state: buildUpdatedState(current, {
          status: current.previousStatus,
          previousStatus: null,
          lastError: null
        }, at)
      };

    default:
      return buildInvalidTransitionResult(current, 'unsupported_transition');
  }
}
