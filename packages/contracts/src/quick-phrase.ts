export type QuickPhraseCapabilityStatusV1 =
  | 'enabled'
  | 'disabled'
  | 'read_only'
  | 'degraded'
  | 'uninstalled';

export interface QuickPhraseCapabilitySnapshotV1 {
  module: 'quick-phrase';
  status: QuickPhraseCapabilityStatusV1;
  enabled: boolean;
  readOnly: boolean;
  supportsSortOrder?: boolean;
  supportsReorder?: boolean;
  supportsPinned?: boolean;
  supportsAnchorMove?: boolean;
  apiBase?: string;
  version?: string;
  reason?: string;
  retryable: boolean;
  updatedAt: string;
}

export interface QuickPhraseOwnerV1 {
  userId: string;
  orgId: string;
  teamId: string;
  employeeId: string;
}

export interface QuickPhraseCategoryV1 {
  id: string;
  owner: QuickPhraseOwnerV1;
  name: string;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export type QuickPhraseStatusV1 = 'enabled' | 'disabled';
export type QuickPhraseReplyTypeV1 = 'text' | 'image' | 'voice' | 'video';
export type QuickPhrasePinScopeV1 = 'global' | 'category';
export type QuickPhraseReorderScopeV1 =
  | 'pinned_global'
  | 'pinned_category'
  | 'category'
  | 'global'
  | 'unpinned';

export interface QuickPhraseMediaV1 {
  assetId?: string;
  objectKey?: string;
  mimeType?: string;
  fileName?: string;
  fileSize?: number;
  durationSeconds?: number;
  previewUrl?: string;
}

export interface QuickPhraseMediaUploadResultV1 {
  replyType: Extract<QuickPhraseReplyTypeV1, 'image' | 'voice' | 'video'>;
  mediaAssetId: string;
  mediaObjectKey: string;
  mediaMimeType: string;
  mediaFileName: string;
  mediaFileSize: number;
  durationSeconds?: number;
  previewUrl?: string;
}

export interface QuickPhraseV1 {
  id: string;
  owner: QuickPhraseOwnerV1;
  categoryId?: string;
  categoryName?: string;
  replyType: QuickPhraseReplyTypeV1;
  title: string;
  content: string;
  remark?: string;
  mediaAssetId?: string;
  mediaObjectKey?: string;
  mediaMimeType?: string;
  mediaFileName?: string;
  mediaFileSize?: number;
  durationSeconds?: number;
  media?: QuickPhraseMediaV1;
  tags: string[];
  platformScope: string[];
  variables: string[];
  status: QuickPhraseStatusV1;
  pinned?: boolean;
  pinScope?: QuickPhrasePinScopeV1;
  pinnedAt?: string;
  pinnedSortOrder?: number;
  sortOrder: number;
  usedCount: number;
  lastUsedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface QuickPhraseListRequestV1 {
  q?: string;
  categoryId?: string;
  status?: QuickPhraseStatusV1;
  platform?: string;
  replyType?: QuickPhraseReplyTypeV1;
  tag?: string;
  ownerQuery?: string;
  sortBy?: 'createdAt' | 'sortOrder' | 'pinnedSortOrder';
  sortDirection?: 'asc' | 'desc';
  pinnedFirst?: boolean;
  limit?: number;
  offset?: number;
}

export interface QuickPhraseListResponseV1 {
  items: QuickPhraseV1[];
  total: number;
  limit: number;
  offset: number;
}

export interface QuickPhraseCategoryListResponseV1 {
  items: QuickPhraseCategoryV1[];
}

export interface CreateQuickPhraseCategoryRequestV1 {
  name: string;
  sortOrder?: number;
}

export interface UpdateQuickPhraseCategoryRequestV1 {
  name?: string;
  sortOrder?: number;
}

export interface DeleteQuickPhraseCategoryResponseV1 {
  id: string;
}

export interface CreateQuickPhraseRequestV1 {
  categoryId?: string;
  replyType?: QuickPhraseReplyTypeV1;
  title: string;
  content: string;
  remark?: string;
  mediaAssetId?: string;
  mediaObjectKey?: string;
  mediaMimeType?: string;
  mediaFileName?: string;
  mediaFileSize?: number;
  durationSeconds?: number;
  tags?: string[];
  platformScope?: string[];
  variables?: string[];
  status?: QuickPhraseStatusV1;
  pinned?: boolean;
  pinScope?: QuickPhrasePinScopeV1;
  pinnedSortOrder?: number;
  sortOrder?: number;
}

export interface UpdateQuickPhraseRequestV1 {
  categoryId?: string;
  replyType?: QuickPhraseReplyTypeV1;
  title?: string;
  content?: string;
  remark?: string;
  mediaAssetId?: string;
  mediaObjectKey?: string;
  mediaMimeType?: string;
  mediaFileName?: string;
  mediaFileSize?: number;
  durationSeconds?: number;
  tags?: string[];
  platformScope?: string[];
  variables?: string[];
  status?: QuickPhraseStatusV1;
  pinned?: boolean;
  pinScope?: QuickPhrasePinScopeV1;
  pinnedSortOrder?: number;
  sortOrder?: number;
}

export interface QuickPhraseTitleGenerateRequestV1 {
  content: string;
  remark?: string;
}

export interface QuickPhraseTitleGenerateResultV1 {
  title: string;
  source: QuickPhraseImportTitleSourceV1 | string;
}

export interface DeleteQuickPhraseResponseV1 {
  id: string;
}

export type QuickPhraseBatchDeleteModeV1 = 'selected' | 'filter';

export interface QuickPhraseBatchDeleteFilterV1 {
  q?: string;
  categoryId?: string;
  status?: QuickPhraseStatusV1;
  platform?: string;
  replyType?: QuickPhraseReplyTypeV1;
  tag?: string;
  ownerQuery?: string;
}

export interface QuickPhraseBatchDeleteRequestV1 {
  mode: QuickPhraseBatchDeleteModeV1;
  ids?: string[];
  filter?: QuickPhraseBatchDeleteFilterV1;
  previewToken?: string;
  requestId?: string;
  confirmText?: string;
}

export interface QuickPhraseBatchDeleteReasonV1 {
  code: string;
  count: number;
  message: string;
}

export interface QuickPhraseBatchDeleteResultV1 {
  mode: QuickPhraseBatchDeleteModeV1;
  matched: number;
  deleted: number;
  skipped: number;
  failed: number;
  previewToken?: string;
  requestId?: string;
  deleteBatchId?: string;
  phraseIds?: string[];
  reasons?: QuickPhraseBatchDeleteReasonV1[];
  createdAt: string;
}

export interface ReorderQuickPhrasesRequestV1 {
  phraseIds: string[];
  scope?: QuickPhraseReorderScopeV1;
  categoryId?: string;
}

export interface ReorderQuickPhrasesResponseV1 {
  items: QuickPhraseV1[];
}

export interface MoveQuickPhraseRequestV1 {
  beforeId?: string;
  afterId?: string;
  scope?: QuickPhraseReorderScopeV1;
  categoryId?: string;
}

export interface MoveQuickPhraseResponseV1 {
  items: QuickPhraseV1[];
}

export interface SetQuickPhrasePinnedRequestV1 {
  pinned: boolean;
  pinScope?: QuickPhrasePinScopeV1;
  pinnedSortOrder?: number;
}

export interface SetQuickPhrasePinnedResponseV1 {
  item: QuickPhraseV1;
}

export type QuickPhraseImportRowStatusV1 = 'valid' | 'duplicate' | 'error' | 'ignored' | 'committed';
export type QuickPhraseImportTitleSourceV1 = 'remark' | 'ai' | 'fallback';

export interface QuickPhraseImportRowInputV1 {
  categoryId?: string;
  categoryName?: string;
  categorySortOrder?: number;
  title: string;
  content: string;
  remark?: string;
  titleSource?: QuickPhraseImportTitleSourceV1;
  legacyGroupId?: string;
  legacyReplyId?: string;
  tags?: string[];
  platformScope?: string[];
  variables?: string[];
  status?: QuickPhraseStatusV1;
  sortOrder?: number;
}

export interface QuickPhraseImportPreviewRequestV1 {
  rows: QuickPhraseImportRowInputV1[];
}

export interface QuickPhraseImportPreviewFileRequestV1 {
  fileName?: string;
  contentType?: string;
  content: string;
}

export interface QuickPhraseImportSummaryV1 {
  totalRows: number;
  validRows: number;
  duplicateRows: number;
  fileDuplicateRows?: number;
  existingDuplicateRows?: number;
  errorRows: number;
  committedRows?: number;
  skippedRows?: number;
  createdPhrases?: number;
  createdCategories?: number;
  textRows?: number;
  imageRows?: number;
  videoRows?: number;
  ignoredRows?: number;
  remarkTitleRows?: number;
  fallbackTitleRows?: number;
  aiTitleRows?: number;
}

export interface QuickPhraseImportPreviewRowV1 {
  line: number;
  status: QuickPhraseImportRowStatusV1;
  reason?: string;
  phrase?: Partial<QuickPhraseV1> | QuickPhraseImportRowInputV1;
  owner?: Partial<QuickPhraseOwnerV1>;
}

export interface QuickPhraseImportPreviewV1 {
  id: string;
  status: 'previewed' | 'committed';
  detectedFormat?: string;
  summary: QuickPhraseImportSummaryV1;
  rows: QuickPhraseImportPreviewRowV1[];
  createdAt: string;
  committedAt?: string;
}

export interface QuickPhraseExportResultV1 {
  generatedAt: string;
  items: QuickPhraseV1[];
  total: number;
}

export interface QuickPhraseCapabilityChangedEventV1 {
  snapshot: QuickPhraseCapabilitySnapshotV1;
}
