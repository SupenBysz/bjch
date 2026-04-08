import type { ConversationArchiveQueryConversationAttachmentItemV1 } from '@kt3/contracts';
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

export function createConversationAssetRecordFromArchiveItem(
  item: ConversationArchiveQueryConversationAttachmentItemV1
): ConversationAssetRecord {
  const createdAt = `${item.createdAt ?? ''}`.trim() || null;
  const uploadedAt = `${item.uploadedAt ?? ''}`.trim() || null;
  const localStagingPath = `${item.localStagingPath ?? ''}`.trim() || null;
  const sourceUrl = `${item.sourceUrl ?? ''}`.trim() || null;
  const previousStatus =
    localStagingPath || sourceUrl
      ? 'pending_upload_authorization'
      : 'pending_capture';

  switch (item.uploadStatus) {
    case 'pending_upload':
      return {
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
        sourceUrl,
        uploadState: createConversationAssetUploadState(item.assetLocalId, {
          status: 'pending_upload_authorization',
          localStagingPath,
          objectKey: item.objectKey ?? null,
          assetServiceAssetId: item.assetServiceAssetId ?? null,
          lastTransitionAt: uploadedAt ?? createdAt
        })
      };
    case 'uploaded':
      return {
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
        sourceUrl,
        uploadState: createConversationAssetUploadState(item.assetLocalId, {
          status: 'uploaded',
          localStagingPath,
          objectKey: item.objectKey ?? null,
          assetServiceAssetId: item.assetServiceAssetId ?? null,
          lastTransitionAt: uploadedAt ?? createdAt
        })
      };
    case 'failed':
      return {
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
        sourceUrl,
        uploadState: createConversationAssetUploadState(item.assetLocalId, {
          status: 'retryable_failed',
          localStagingPath,
          objectKey: item.objectKey ?? null,
          assetServiceAssetId: item.assetServiceAssetId ?? null,
          previousStatus,
          lastError: 'archive_marked_failed',
          lastTransitionAt: uploadedAt ?? createdAt
        })
      };
    case 'pending_capture':
    default:
      return {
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
        sourceUrl,
        uploadState: createConversationAssetUploadState(item.assetLocalId, {
          localStagingPath,
          objectKey: item.objectKey ?? null,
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
