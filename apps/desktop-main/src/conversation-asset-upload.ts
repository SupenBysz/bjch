export type ConversationAssetUploadStatus =
  | 'pending_capture'
  | 'pending_upload'
  | 'uploaded'
  | 'failed';

export interface ConversationAssetUploadState {
  status: ConversationAssetUploadStatus;
  assetLocalId: string;
}

export function nextConversationAssetUploadState(current: ConversationAssetUploadState): ConversationAssetUploadState {
  return current;
}
