import {
  advanceConversationAssetUploadState,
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
