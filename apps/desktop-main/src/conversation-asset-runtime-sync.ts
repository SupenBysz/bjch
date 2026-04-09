import type { ConversationArchiveQueryConversationAttachmentItemV1 } from '@kt3/contracts';
import type { ConversationAssetRecord } from './conversation-asset-runtime';
import type { ConversationAssetUploadState } from './conversation-asset-upload';

export type ConversationArchiveAssetUploadStatus = ConversationArchiveQueryConversationAttachmentItemV1['uploadStatus'];

export interface ConversationArchiveAssetUploadRecordPatch {
  assetLocalId: string;
  uploadStatus: ConversationArchiveAssetUploadStatus;
  localStagingPath?: string | null;
  assetServiceAssetId?: string | null;
  objectKey?: string | null;
  uploadedAt?: string | null;
}

export function mapConversationAssetUploadStateToArchiveUploadStatus(
  state: ConversationAssetUploadState
): ConversationArchiveAssetUploadStatus {
  switch (state.status) {
    case 'pending_capture':
      return 'pending_capture';
    case 'uploaded':
      return 'uploaded';
    case 'retryable_failed':
    case 'permanent_failed':
      return 'failed';
    case 'staging_local':
    case 'pending_upload_authorization':
    case 'upload_authorized':
    case 'uploading_object_storage':
    case 'awaiting_asset_service_registration':
    case 'registering_asset_service':
    default:
      return 'pending_upload';
  }
}

export function buildConversationArchiveAssetUploadRecordPatch(
  record: ConversationAssetRecord
): ConversationArchiveAssetUploadRecordPatch {
  return {
    assetLocalId: record.assetLocalId,
    uploadStatus: mapConversationAssetUploadStateToArchiveUploadStatus(record.uploadState),
    localStagingPath: record.uploadState.localStagingPath ?? undefined,
    assetServiceAssetId: record.uploadState.assetServiceAssetId ?? undefined,
    objectKey: record.uploadState.objectKey ?? undefined,
    uploadedAt: record.uploadState.status === 'uploaded' ? record.uploadState.lastTransitionAt ?? undefined : undefined
  };
}
