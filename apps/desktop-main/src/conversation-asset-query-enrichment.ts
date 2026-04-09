import type { ConversationArchiveQueryConversationAttachmentItemV1 } from '@kt3/contracts';
import type { ConversationAssetRuntimeSnapshot } from './conversation-asset-runtime';
import { buildConversationAssetProcessingSnapshot } from './conversation-asset-processing';

export interface EnrichConversationArchiveAttachmentViewOptions {
  runtimeSnapshot: ConversationAssetRuntimeSnapshot;
  stagingRootPath?: string | null;
}

function buildFallbackAttachmentProcessing(
  item: ConversationArchiveQueryConversationAttachmentItemV1
): {
  processingStatus:
    | 'pending_capture'
    | 'uploaded'
    | null;
  processingAction:
    | 'none'
    | null;
  processingReason: string | null;
} {
  switch (item.uploadStatus) {
    case 'uploaded':
      return {
        processingStatus: 'uploaded',
        processingAction: 'none',
        processingReason: 'upload_completed'
      };
    case 'pending_capture':
      return {
        processingStatus: 'pending_capture',
        processingAction: null,
        processingReason: null
      };
    case 'pending_upload':
      return {
        processingStatus: null,
        processingAction: null,
        processingReason: null
      };
    case 'failed':
    default:
      return {
        processingStatus: null,
        processingAction: null,
        processingReason: null
      };
  }
}

export function enrichConversationArchiveAttachmentViewWithProcessing(
  attachmentView: ConversationArchiveQueryConversationAttachmentItemV1[],
  options: EnrichConversationArchiveAttachmentViewOptions
): ConversationArchiveQueryConversationAttachmentItemV1[] {
  if (attachmentView.length === 0) {
    return attachmentView;
  }

  const processingSnapshot = buildConversationAssetProcessingSnapshot(options.runtimeSnapshot, {
    stagingRootPath: options.stagingRootPath ?? null
  });
  const processingItemByAssetLocalId = new Map(
    processingSnapshot.items.map((item) => [item.assetLocalId, item] as const)
  );

  return attachmentView.map((item) => {
    const processing = processingItemByAssetLocalId.get(item.assetLocalId);
    if (!processing) {
      return {
        ...item,
        ...buildFallbackAttachmentProcessing(item)
      };
    }

    return {
      ...item,
      processingStatus:
        processing.status as ConversationArchiveQueryConversationAttachmentItemV1['processingStatus'],
      processingAction:
        processing.action as ConversationArchiveQueryConversationAttachmentItemV1['processingAction'],
      processingReason: processing.reason,
      plannedLocalStagingPath: processing.plannedLocalStagingPath ?? null,
      plannedLocalStagingRelativePath: processing.plannedLocalStagingRelativePath ?? null,
      localStagingExists: processing.localStagingExists ?? false,
      captureSourceKind: processing.captureSourceKind ?? null,
      captureCapable: processing.captureCapable ?? null
    };
  });
}

export function buildConversationArchiveAttachmentProcessingSummary(
  attachmentView: ConversationArchiveQueryConversationAttachmentItemV1[]
) {
  const summary = attachmentView.reduce<{
    totalCount: number;
    totalActionableCount: number;
    nextAction: 'capture_locally' | 'request_upload_authorization' | 'upload_object_storage' | 'register_asset_service' | 'retry' | 'none';
    pendingCaptureCount: number;
    stagingLocalCount: number;
    pendingUploadAuthorizationCount: number;
    uploadAuthorizedCount: number;
    uploadingObjectStorageCount: number;
    awaitingAssetServiceRegistrationCount: number;
    registeringAssetServiceCount: number;
    uploadedCount: number;
    retryableFailureCount: number;
    permanentFailureCount: number;
    captureLocallyCount: number;
    requestUploadAuthorizationCount: number;
    uploadObjectStorageCount: number;
    registerAssetServiceCount: number;
    retryCount: number;
  }>(
    (summary, item) => {
      summary.totalCount += 1;

      switch (item.processingStatus) {
        case 'pending_capture':
          summary.pendingCaptureCount += 1;
          break;
        case 'staging_local':
          summary.stagingLocalCount += 1;
          break;
        case 'pending_upload_authorization':
          summary.pendingUploadAuthorizationCount += 1;
          break;
        case 'upload_authorized':
          summary.uploadAuthorizedCount += 1;
          break;
        case 'uploading_object_storage':
          summary.uploadingObjectStorageCount += 1;
          break;
        case 'awaiting_asset_service_registration':
          summary.awaitingAssetServiceRegistrationCount += 1;
          break;
        case 'registering_asset_service':
          summary.registeringAssetServiceCount += 1;
          break;
        case 'uploaded':
          summary.uploadedCount += 1;
          break;
        case 'retryable_failed':
          summary.retryableFailureCount += 1;
          break;
        case 'permanent_failed':
          summary.permanentFailureCount += 1;
          break;
        default:
          break;
      }

      switch (item.processingAction) {
        case 'capture_locally':
          summary.captureLocallyCount += 1;
          break;
        case 'request_upload_authorization':
          summary.requestUploadAuthorizationCount += 1;
          break;
        case 'upload_object_storage':
          summary.uploadObjectStorageCount += 1;
          break;
        case 'register_asset_service':
          summary.registerAssetServiceCount += 1;
          break;
        case 'retry':
          summary.retryCount += 1;
          break;
        default:
          break;
      }

      return summary;
    },
    {
      totalCount: 0,
      totalActionableCount: 0,
      nextAction: 'none' as const,
      pendingCaptureCount: 0,
      stagingLocalCount: 0,
      pendingUploadAuthorizationCount: 0,
      uploadAuthorizedCount: 0,
      uploadingObjectStorageCount: 0,
      awaitingAssetServiceRegistrationCount: 0,
      registeringAssetServiceCount: 0,
      uploadedCount: 0,
      retryableFailureCount: 0,
      permanentFailureCount: 0,
      captureLocallyCount: 0,
      requestUploadAuthorizationCount: 0,
      uploadObjectStorageCount: 0,
      registerAssetServiceCount: 0,
      retryCount: 0
    }
  );

  summary.totalActionableCount =
    summary.captureLocallyCount +
    summary.requestUploadAuthorizationCount +
    summary.uploadObjectStorageCount +
    summary.registerAssetServiceCount +
    summary.retryCount;

  summary.nextAction =
    summary.retryCount > 0
      ? 'retry'
      : summary.captureLocallyCount > 0
        ? 'capture_locally'
        : summary.requestUploadAuthorizationCount > 0
          ? 'request_upload_authorization'
          : summary.uploadObjectStorageCount > 0
            ? 'upload_object_storage'
            : summary.registerAssetServiceCount > 0
              ? 'register_asset_service'
              : 'none';

  return summary;
}
