export type ConversationMessageAssetKindV1 =
  | 'image'
  | 'audio'
  | 'file'
  | 'video'
  | 'sticker'
  | 'unknown';

export interface ConversationMessageAssetMetadataV1 {
  assetLocalId?: string;
  kind: ConversationMessageAssetKindV1;
  mimeType?: string;
  fileName?: string;
  sizeBytes?: number;
  sha256?: string;
  sourceUrl?: string;
  localStagingPath?: string;
  sortOrder?: number;
}

export interface AssetDownloadURLRequestV1 {
  ttlSeconds?: number;
}

export interface AssetDownloadURLResponseV1 {
  url: string;
  expiresAt: string;
}
