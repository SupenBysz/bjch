export interface AssetDownloadURLRequestV1 {
  ttlSeconds?: number;
}

export interface AssetDownloadURLResponseV1 {
  url: string;
  expiresAt: string;
}
