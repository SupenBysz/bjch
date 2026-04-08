export type ConversationArchiveStorageBackendV1 = 'sqlite';

export type ConversationAssetUploadStatusV1 =
  | 'pending_capture'
  | 'pending_upload'
  | 'uploaded'
  | 'failed';

export interface ConversationTranslationReuseKeyV1 {
  platform: string;
  accountId: string;
  conversationId: string;
  messageId: string;
  sourceTextHash: string;
  targetLang: string;
  mode: string;
}

export interface ConversationArchiveRuntimeSnapshotV1 {
  status: 'idle' | 'ready' | 'failed';
  backend: ConversationArchiveStorageBackendV1;
  storageVersion: number;
  relativePath: string;
  userId?: string | null;
  lastError?: string | null;
}
