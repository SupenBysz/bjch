import type { ConversationArchiveQueryConversationAttachmentItemV1 } from '@kt4/contracts';
import {
  advanceConversationAssetUploadState,
  createConversationAssetUploadState,
  isConversationAssetUploadRetryableFailure,
  isConversationAssetUploadTerminal,
  type ConversationAssetUploadState,
  type ConversationAssetUploadTransition
} from './conversation-asset-upload';

export interface ConversationAssetRuntimeSnapshot {
  status: 'idle' | 'ready' | 'failed';
  pendingCount: number;
  retryableFailureCount: number;
  permanentFailureCount: number;
  lastError?: string | null;
  records: ConversationAssetRecordView[];
}

export interface ConversationAssetRecord {
  assetLocalId: string;
  platform: string | null;
  instanceId: string | null;
  accountId: string | null;
  conversationId?: string | null;
  messageId?: string | null;
  kind: string | null;
  mimeType: string | null;
  fileName: string | null;
  sizeBytes: number | null;
  sha256: string | null;
  sourceUrl: string | null;
  uploadState: ConversationAssetUploadState;
}

export interface ConversationAssetRecordView extends ConversationAssetRecord {
  uploadState: ConversationAssetUploadState;
}

export interface ConversationAssetRuntime {
  snapshot(): ConversationAssetRuntimeSnapshot;
  hydrate(records: ConversationAssetRecord[]): Promise<void>;
  enqueue(record: ConversationAssetRecord): Promise<void>;
  transition(assetLocalId: string, transition: ConversationAssetUploadTransition): Promise<ConversationAssetRecord | null>;
  get(assetLocalId: string): ConversationAssetRecord | null;
  clear(): ConversationAssetRuntimeSnapshot;
}

interface ConversationAssetRuntimeOptions {
  initialRecords?: ConversationAssetRecord[];
}

type ConversationAssetUploadResumeStatus = ConversationAssetUploadState['status'];
type ConversationAssetUploadPreviousStatus = ConversationAssetUploadState['previousStatus'];

function cloneConversationAssetUploadState(state: ConversationAssetUploadState): ConversationAssetUploadState {
  return { ...state };
}

function cloneConversationAssetRecord(record: ConversationAssetRecord): ConversationAssetRecord {
  return {
    ...record,
    uploadState: cloneConversationAssetUploadState(record.uploadState)
  };
}

function buildInitialRecordView(record: ConversationAssetRecord): ConversationAssetRecordView {
  return cloneConversationAssetRecord(record);
}

function normalizeConversationAssetUploadResumeStatus(
  status: string | null | undefined
): ConversationAssetUploadResumeStatus | null {
  switch (`${status ?? ''}`.trim()) {
    case 'pending_capture':
    case 'staging_local':
    case 'pending_upload_authorization':
    case 'upload_authorized':
    case 'uploading_object_storage':
    case 'awaiting_asset_service_registration':
    case 'registering_asset_service':
    case 'uploaded':
    case 'retryable_failed':
    case 'permanent_failed':
      return `${status}`.trim() as ConversationAssetUploadResumeStatus;
    default:
      return null;
  }
}

function checkpointConversationAssetUploadResumeStatus(
  status: ConversationAssetUploadResumeStatus | null
): ConversationAssetUploadResumeStatus | null {
  switch (status) {
    case 'uploading_object_storage':
      return 'pending_upload_authorization';
    case 'registering_asset_service':
      return 'awaiting_asset_service_registration';
    default:
      return status;
  }
}

function checkpointConversationAssetUploadPreviousStatus(
  status: ConversationAssetUploadResumeStatus | null
): ConversationAssetUploadPreviousStatus {
  const checkpointed = checkpointConversationAssetUploadResumeStatus(status);
  if (
    checkpointed === 'retryable_failed' ||
    checkpointed === 'permanent_failed'
  ) {
    return null;
  }
  return checkpointed;
}

function buildConversationAssetArchiveFallbackPreviousStatus(
  localStagingPath: string | null,
  sourceUrl: string | null
): Exclude<ConversationAssetUploadState['status'], 'retryable_failed' | 'permanent_failed'> {
  return localStagingPath || sourceUrl
    ? 'pending_upload_authorization'
    : 'pending_capture';
}

export function createConversationAssetRecordFromArchiveItem(
  item: ConversationArchiveQueryConversationAttachmentItemV1
): ConversationAssetRecord {
  const createdAt = `${item.createdAt ?? ''}`.trim() || null;
  const uploadedAt = `${item.uploadedAt ?? ''}`.trim() || null;
  const localStagingPath = `${item.localStagingPath ?? ''}`.trim() || null;
  const sourceUrl = `${item.sourceUrl ?? ''}`.trim() || null;
  const fallbackPreviousStatus = buildConversationAssetArchiveFallbackPreviousStatus(localStagingPath, sourceUrl);
  const rawResumeStatus =
    normalizeConversationAssetUploadResumeStatus(item.resumeStatus) ??
    (item.uploadStatus === 'pending_upload'
      ? 'pending_upload_authorization'
      : item.uploadStatus === 'failed'
        ? 'retryable_failed'
        : item.uploadStatus);
  const rawPreviousStatus =
    normalizeConversationAssetUploadResumeStatus(item.previousStatus) ??
    (rawResumeStatus === 'retryable_failed' || rawResumeStatus === 'permanent_failed'
      ? fallbackPreviousStatus
      : null);
  const resumeStatus = checkpointConversationAssetUploadResumeStatus(rawResumeStatus) ?? fallbackPreviousStatus;
  const previousStatus =
    checkpointConversationAssetUploadPreviousStatus(rawPreviousStatus) ??
    (rawResumeStatus === 'retryable_failed' || rawResumeStatus === 'permanent_failed'
      ? fallbackPreviousStatus
      : null);
  const shouldResetUploadAuthorizationMaterial =
    rawResumeStatus === 'uploading_object_storage' ||
    ((rawResumeStatus === 'retryable_failed' || rawResumeStatus === 'permanent_failed') &&
      rawPreviousStatus === 'uploading_object_storage');
  const uploadSessionId = shouldResetUploadAuthorizationMaterial
    ? null
    : `${item.uploadSessionId ?? ''}`.trim() || null;
  const uploadAuthorizationId = shouldResetUploadAuthorizationMaterial
    ? null
    : `${item.uploadAuthorizationId ?? ''}`.trim() || null;
  const uploadAuthorizationExpiresAt = shouldResetUploadAuthorizationMaterial
    ? null
    : `${item.uploadAuthorizationExpiresAt ?? ''}`.trim() || null;
  const uploadAuthorizationConsumedAt = shouldResetUploadAuthorizationMaterial
    ? null
    : `${item.uploadAuthorizationConsumedAt ?? ''}`.trim() || null;
  const objectKey = shouldResetUploadAuthorizationMaterial
    ? null
    : item.objectKey ?? null;
  const shared = {
    assetLocalId: item.assetLocalId,
    platform: item.platform,
    instanceId: item.instanceId,
    accountId: item.accountId,
    conversationId: item.conversationId,
    messageId: item.messageId ?? null,
    kind: item.kind ?? null,
    mimeType: item.mimeType ?? null,
    fileName: item.fileName ?? null,
    sizeBytes: item.sizeBytes ?? null,
    sha256: item.sha256 ?? null,
    sourceUrl
  };

  switch (resumeStatus) {
    case 'staging_local':
      return {
        ...shared,
        uploadState: createConversationAssetUploadState(item.assetLocalId, {
          status: 'staging_local',
          localStagingPath,
          objectKey,
          uploadSessionId,
          uploadAuthorizationId,
          uploadAuthorizationExpiresAt,
          uploadAuthorizationConsumedAt,
          assetServiceAssetId: item.assetServiceAssetId ?? null,
          lastTransitionAt: uploadedAt ?? createdAt
        })
      };
    case 'pending_upload_authorization':
      return {
        ...shared,
        uploadState: createConversationAssetUploadState(item.assetLocalId, {
          status: 'pending_upload_authorization',
          localStagingPath,
          objectKey,
          uploadSessionId,
          uploadAuthorizationId,
          uploadAuthorizationExpiresAt,
          uploadAuthorizationConsumedAt,
          assetServiceAssetId: item.assetServiceAssetId ?? null,
          lastTransitionAt: uploadedAt ?? createdAt
        })
      };
    case 'upload_authorized':
      return {
        ...shared,
        uploadState: createConversationAssetUploadState(item.assetLocalId, {
          status: 'upload_authorized',
          localStagingPath,
          objectKey,
          uploadSessionId,
          uploadAuthorizationId,
          uploadAuthorizationExpiresAt,
          uploadAuthorizationConsumedAt,
          assetServiceAssetId: item.assetServiceAssetId ?? null,
          lastTransitionAt: uploadedAt ?? createdAt
        })
      };
    case 'awaiting_asset_service_registration':
      return {
        ...shared,
        uploadState: createConversationAssetUploadState(item.assetLocalId, {
          status: 'awaiting_asset_service_registration',
          localStagingPath,
          objectKey,
          uploadSessionId,
          uploadAuthorizationId,
          uploadAuthorizationExpiresAt,
          uploadAuthorizationConsumedAt,
          assetServiceAssetId: item.assetServiceAssetId ?? null,
          lastTransitionAt: uploadedAt ?? createdAt
        })
      };
    case 'uploaded':
      return {
        ...shared,
        uploadState: createConversationAssetUploadState(item.assetLocalId, {
          status: 'uploaded',
          localStagingPath,
          objectKey,
          uploadSessionId,
          uploadAuthorizationId,
          uploadAuthorizationExpiresAt,
          uploadAuthorizationConsumedAt,
          assetServiceAssetId: item.assetServiceAssetId ?? null,
          lastTransitionAt: uploadedAt ?? createdAt
        })
      };
    case 'retryable_failed':
    case 'permanent_failed':
      return {
        ...shared,
        uploadState: createConversationAssetUploadState(item.assetLocalId, {
          status: resumeStatus,
          localStagingPath,
          objectKey,
          uploadSessionId,
          uploadAuthorizationId,
          uploadAuthorizationExpiresAt,
          uploadAuthorizationConsumedAt,
          assetServiceAssetId: item.assetServiceAssetId ?? null,
          previousStatus,
          lastError: 'archive_marked_failed',
          lastTransitionAt: uploadedAt ?? createdAt
        })
      };
    case 'pending_capture':
    default:
      return {
        ...shared,
        uploadState: createConversationAssetUploadState(item.assetLocalId, {
          localStagingPath,
          objectKey,
          uploadSessionId,
          uploadAuthorizationId,
          uploadAuthorizationExpiresAt,
          uploadAuthorizationConsumedAt,
          assetServiceAssetId: item.assetServiceAssetId ?? null,
          lastTransitionAt: uploadedAt ?? createdAt
        })
      };
  }
}

function buildConversationAssetRuntimeSnapshot(records: ConversationAssetRecord[]): ConversationAssetRuntimeSnapshot {
  const recordViews = records.map(buildInitialRecordView);
  const pendingCount = recordViews.filter((record) => !isConversationAssetUploadTerminal(record.uploadState)).length;
  const retryableFailureCount = recordViews.filter((record) => isConversationAssetUploadRetryableFailure(record.uploadState)).length;
  const permanentFailureCount = recordViews.filter((record) => record.uploadState.status === 'permanent_failed').length;
  const lastError = [...recordViews]
    .reverse()
    .map((record) => record.uploadState.lastError)
    .find((value): value is string => Boolean(value));

  return {
    status: recordViews.length === 0 ? 'idle' : retryableFailureCount + permanentFailureCount > 0 ? 'failed' : 'ready',
    pendingCount,
    retryableFailureCount,
    permanentFailureCount,
    lastError: lastError ?? null,
    records: recordViews
  };
}

export function createConversationAssetRuntime(options: ConversationAssetRuntimeOptions = {}): ConversationAssetRuntime {
  const records = new Map<string, ConversationAssetRecord>();

  for (const record of options.initialRecords ?? []) {
    records.set(record.assetLocalId, cloneConversationAssetRecord(record));
  }

  return {
    snapshot() {
      return buildConversationAssetRuntimeSnapshot([...records.values()]);
    },
    async hydrate(nextRecords) {
      records.clear();
      for (const record of nextRecords) {
        records.set(record.assetLocalId, cloneConversationAssetRecord(record));
      }
    },
    async enqueue(record) {
      records.set(record.assetLocalId, cloneConversationAssetRecord(record));
    },
    async transition(assetLocalId, transition) {
      const current = records.get(assetLocalId);

      if (!current) {
        return null;
      }

      const result = advanceConversationAssetUploadState(current.uploadState, transition);

      if (!result.applied) {
        return null;
      }

      const nextRecord = {
        ...current,
        uploadState: result.state
      };

      records.set(assetLocalId, nextRecord);

      return cloneConversationAssetRecord(nextRecord);
    },
    get(assetLocalId) {
      const record = records.get(assetLocalId);

      return record ? cloneConversationAssetRecord(record) : null;
    },
    clear() {
      records.clear();
      return buildConversationAssetRuntimeSnapshot([]);
    }
  };
}
