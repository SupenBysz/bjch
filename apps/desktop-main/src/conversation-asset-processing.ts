import { existsSync } from 'node:fs';
import path from 'node:path';
import type { ConversationAssetRecord, ConversationAssetRuntimeSnapshot } from './conversation-asset-runtime';
import { buildConversationAssetStagingPlan } from './conversation-asset-staging';
import { resolveConversationAssetLocalCaptureSourceKind } from './conversation-asset-local-capture';

export type ConversationAssetProcessingAction =
  | 'capture_locally'
  | 'request_upload_authorization'
  | 'upload_object_storage'
  | 'register_asset_service'
  | 'retry'
  | 'none';

export interface ConversationAssetProcessingRecordView {
  assetLocalId: string;
  platform?: string | null;
  instanceId?: string | null;
  accountId?: string | null;
  conversationId?: string | null;
  messageId?: string | null;
  action: ConversationAssetProcessingAction;
  reason: string;
  retryCount: number;
  status: string;
  plannedLocalStagingPath?: string | null;
  plannedLocalStagingRelativePath?: string | null;
  localStagingPath?: string | null;
  localStagingExists?: boolean;
  captureSourceKind?: 'none' | 'file' | 'data_url' | null;
  captureCapable?: boolean;
}

export interface ConversationAssetProcessingSnapshot {
  status: 'idle' | 'ready' | 'blocked';
  actionableCounts: {
    captureLocallyCount: number;
    requestUploadAuthorizationCount: number;
    uploadObjectStorageCount: number;
    registerAssetServiceCount: number;
    retryCount: number;
  };
  nextItem: ConversationAssetProcessingRecordView | null;
  items: ConversationAssetProcessingRecordView[];
}

interface ConversationAssetProcessingSnapshotOptions {
  stagingRootPath?: string | null;
}

function buildConversationAssetProcessingRecordView(
  record: ConversationAssetRecord,
  options: ConversationAssetProcessingSnapshotOptions
): ConversationAssetProcessingRecordView {
  const stagingPlan =
    options.stagingRootPath && !record.uploadState.localStagingPath
      ? buildConversationAssetStagingPlan(options.stagingRootPath, record)
      : null;
  const captureSourceKind = resolveConversationAssetLocalCaptureSourceKind(record);

  const shared = {
    assetLocalId: record.assetLocalId,
    platform: record.platform ?? null,
    instanceId: record.instanceId ?? null,
    accountId: record.accountId ?? null,
    conversationId: record.conversationId ?? null,
    messageId: record.messageId ?? null,
    localStagingPath: record.uploadState.localStagingPath ?? null,
    localStagingExists:
      record.uploadState.localStagingPath
        ? existsSync(record.uploadState.localStagingPath)
        : false,
    captureSourceKind,
    captureCapable: captureSourceKind !== 'none',
    plannedLocalStagingPath: stagingPlan?.absoluteFilePath ?? null,
    plannedLocalStagingRelativePath: stagingPlan
      ? path.join(stagingPlan.relativeDirectoryPath, stagingPlan.fileName)
      : null
  };

  switch (record.uploadState.status) {
    case 'pending_capture':
      return {
        ...shared,
        action: 'capture_locally',
        reason: 'missing_local_staging_or_source_url',
        retryCount: record.uploadState.retryCount,
        status: record.uploadState.status
      };
    case 'staging_local':
      return {
        ...shared,
        action: shared.localStagingExists ? 'request_upload_authorization' : 'capture_locally',
        reason: shared.localStagingExists
          ? 'local_staging_ready_for_upload_authorization'
          : 'awaiting_local_capture_into_planned_path',
        retryCount: record.uploadState.retryCount,
        status: record.uploadState.status
      };
    case 'pending_upload_authorization':
      return {
        ...shared,
        action: 'request_upload_authorization',
        reason: 'awaiting_temporary_upload_authorization',
        retryCount: record.uploadState.retryCount,
        status: record.uploadState.status
      };
    case 'upload_authorized':
    case 'uploading_object_storage':
      return {
        ...shared,
        action: 'upload_object_storage',
        reason: 'awaiting_or_running_object_storage_upload',
        retryCount: record.uploadState.retryCount,
        status: record.uploadState.status
      };
    case 'awaiting_asset_service_registration':
    case 'registering_asset_service':
      return {
        ...shared,
        action: 'register_asset_service',
        reason: 'awaiting_asset_service_registration',
        retryCount: record.uploadState.retryCount,
        status: record.uploadState.status
      };
    case 'retryable_failed':
      return {
        ...shared,
        action: 'retry',
        reason: record.uploadState.lastError ?? 'retryable_failure',
        retryCount: record.uploadState.retryCount,
        status: record.uploadState.status
      };
    case 'uploaded':
    case 'permanent_failed':
    default:
      return {
        ...shared,
        action: 'none',
        reason:
          record.uploadState.status === 'uploaded'
            ? 'upload_completed'
            : record.uploadState.lastError ?? 'permanent_failure',
        retryCount: record.uploadState.retryCount,
        status: record.uploadState.status
      };
  }
}

function rankConversationAssetProcessingAction(action: ConversationAssetProcessingAction) {
  switch (action) {
    case 'retry':
      return 0;
    case 'register_asset_service':
      return 1;
    case 'upload_object_storage':
      return 2;
    case 'request_upload_authorization':
      return 3;
    case 'capture_locally':
      return 4;
    case 'none':
    default:
      return 99;
  }
}

export function buildConversationAssetProcessingSnapshot(
  runtimeSnapshot: ConversationAssetRuntimeSnapshot,
  options: ConversationAssetProcessingSnapshotOptions = {}
): ConversationAssetProcessingSnapshot {
  const items = runtimeSnapshot.records
    .map((record) => buildConversationAssetProcessingRecordView(record, options))
    .sort((left, right) => {
      const actionRankDiff = rankConversationAssetProcessingAction(left.action) - rankConversationAssetProcessingAction(right.action);
      if (actionRankDiff !== 0) {
        return actionRankDiff;
      }
      const retryDiff = left.retryCount - right.retryCount;
      if (retryDiff !== 0) {
        return retryDiff;
      }
      return left.assetLocalId.localeCompare(right.assetLocalId);
    });

  const actionableItems = items.filter((item) => item.action !== 'none');
  const actionableCounts = actionableItems.reduce(
    (acc, item) => {
      switch (item.action) {
        case 'capture_locally':
          acc.captureLocallyCount += 1;
          break;
        case 'request_upload_authorization':
          acc.requestUploadAuthorizationCount += 1;
          break;
        case 'upload_object_storage':
          acc.uploadObjectStorageCount += 1;
          break;
        case 'register_asset_service':
          acc.registerAssetServiceCount += 1;
          break;
        case 'retry':
          acc.retryCount += 1;
          break;
        default:
          break;
      }
      return acc;
    },
    {
      captureLocallyCount: 0,
      requestUploadAuthorizationCount: 0,
      uploadObjectStorageCount: 0,
      registerAssetServiceCount: 0,
      retryCount: 0
    }
  );

  return {
    status:
      actionableItems.length === 0
        ? 'idle'
        : runtimeSnapshot.status === 'failed'
          ? 'blocked'
          : 'ready',
    actionableCounts,
    nextItem: actionableItems[0] ?? null,
    items
  };
}
