import type { ConversationAssetUploadStatus } from './conversation-asset-upload';

export interface ConversationAssetRuntimeSnapshot {
  status: 'idle' | 'ready' | 'failed';
  pendingCount: number;
  lastError?: string | null;
}

export interface ConversationAssetRecord {
  assetLocalId: string;
  uploadStatus: ConversationAssetUploadStatus;
}

export interface ConversationAssetRuntime {
  snapshot(): ConversationAssetRuntimeSnapshot;
  enqueue(record: ConversationAssetRecord): Promise<void>;
}

export function createConversationAssetRuntime(): ConversationAssetRuntime {
  return {
    snapshot() {
      return {
        status: 'idle',
        pendingCount: 0,
        lastError: null
      };
    },
    async enqueue(_record) {
      return;
    }
  };
}
