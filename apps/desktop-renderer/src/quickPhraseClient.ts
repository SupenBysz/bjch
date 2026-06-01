import type {
  CreateQuickPhraseCategoryRequestV1,
  CreateQuickPhraseRequestV1,
  QuickPhraseCapabilitySnapshotV1,
  QuickPhraseCategoryListResponseV1,
  QuickPhraseCategoryV1,
  QuickPhraseExportResultV1,
  QuickPhraseImportPreviewFileRequestV1,
  QuickPhraseImportPreviewRequestV1,
  QuickPhraseImportPreviewV1,
  QuickPhraseListRequestV1,
  QuickPhraseListResponseV1,
  QuickPhraseMediaUploadResultV1,
  QuickPhraseReplyTypeV1,
  QuickPhraseTitleGenerateRequestV1,
  QuickPhraseTitleGenerateResultV1,
  QuickPhraseV1,
  ReorderQuickPhrasesRequestV1,
  ReorderQuickPhrasesResponseV1,
  UpdateQuickPhraseCategoryRequestV1,
  UpdateQuickPhraseRequestV1
} from '@kt4/contracts';

export interface QuickPhraseDesktopBridge {
  getQuickPhraseCapability(args?: { forceRefresh?: boolean }): Promise<QuickPhraseCapabilitySnapshotV1>;
  listQuickPhraseCategories(): Promise<QuickPhraseCategoryListResponseV1>;
  createQuickPhraseCategory(args: { payload: CreateQuickPhraseCategoryRequestV1 }): Promise<QuickPhraseCategoryV1>;
  updateQuickPhraseCategory(args: {
    categoryId: string;
    payload: UpdateQuickPhraseCategoryRequestV1;
  }): Promise<QuickPhraseCategoryV1>;
  deleteQuickPhraseCategory(args: { categoryId: string }): Promise<{ id: string }>;
  listQuickPhrases(args: QuickPhraseListRequestV1): Promise<QuickPhraseListResponseV1>;
  createQuickPhrase(args: { payload: CreateQuickPhraseRequestV1 }): Promise<QuickPhraseV1>;
  updateQuickPhrase(args: {
    phraseId: string;
    payload: UpdateQuickPhraseRequestV1;
  }): Promise<QuickPhraseV1>;
  deleteQuickPhrase(args: { phraseId: string }): Promise<{ id: string }>;
  reorderQuickPhrases(args: ReorderQuickPhrasesRequestV1): Promise<ReorderQuickPhrasesResponseV1>;
  markQuickPhraseUsage(args: { phraseId: string }): Promise<QuickPhraseV1>;
  selectQuickPhraseMedia(args: {
    replyType: Extract<QuickPhraseReplyTypeV1, 'image' | 'voice' | 'video'>;
  }): Promise<QuickPhraseMediaUploadResultV1 | null>;
  getQuickPhraseMediaPreview(args: { assetId: string; ttlSeconds?: number }): Promise<{ url: string; expiresAt: string }>;
  previewQuickPhraseImport(args: QuickPhraseImportPreviewRequestV1): Promise<QuickPhraseImportPreviewV1>;
  previewQuickPhraseImportFile(args: QuickPhraseImportPreviewFileRequestV1): Promise<QuickPhraseImportPreviewV1>;
  commitQuickPhraseImport(args: { importId: string }): Promise<QuickPhraseImportPreviewV1>;
  generateQuickPhraseTitle(args: QuickPhraseTitleGenerateRequestV1): Promise<QuickPhraseTitleGenerateResultV1>;
  exportQuickPhrases(): Promise<QuickPhraseExportResultV1>;
  onQuickPhraseCapabilityChanged(
    listener: (snapshot: QuickPhraseCapabilitySnapshotV1) => void
  ): () => void;
}

function getQuickPhraseBridge() {
  const bridge = (window as Window & { kt4Desktop?: Partial<QuickPhraseDesktopBridge> }).kt4Desktop;
  if (!bridge) {
    throw new Error('quick_phrase_bridge_unavailable');
  }
  return bridge as QuickPhraseDesktopBridge;
}

export function isQuickPhraseVisible(snapshot: QuickPhraseCapabilitySnapshotV1 | null | undefined) {
  return snapshot?.status !== 'uninstalled';
}

export function isQuickPhraseReadable(snapshot: QuickPhraseCapabilitySnapshotV1 | null | undefined) {
  return Boolean(snapshot?.enabled);
}

export function isQuickPhraseWritable(snapshot: QuickPhraseCapabilitySnapshotV1 | null | undefined) {
  return snapshot?.status === 'enabled' && !snapshot.readOnly;
}

export function shouldUseQuickPhraseCachedView(snapshot: QuickPhraseCapabilitySnapshotV1 | null | undefined) {
  return snapshot?.status === 'degraded';
}

export function normalizeQuickPhraseError(error: unknown) {
  const message = error instanceof Error ? error.message : String(error ?? '');
  const lower = message.toLowerCase();
  if (lower.includes('quick_phrase_conflict')) {
    return '当前分类下已存在相同标题和内容的话术';
  }
  if (lower.includes('quick_phrase_capability_read_only')) {
    return '快捷话术当前为只读状态，不能执行写操作';
  }
  if (lower.includes('quick_phrase_capability_disabled')) {
    return '快捷话术能力已停用';
  }
  if (lower.includes('quick_phrase_capability_uninstalled')) {
    return '快捷话术能力未安装';
  }
  if (lower.includes('quick_phrase_service_unavailable') || lower.includes('degraded')) {
    return '快捷话术服务暂不可用，已切换为缓存视图';
  }
  if (lower.includes('auth_required') || lower.includes('unauthorized')) {
    return '登录态异常，请重新登录后再试';
  }
  return message || '快捷话术请求失败';
}

export const quickPhraseClient = {
  getCapability(args?: { forceRefresh?: boolean }) {
    return getQuickPhraseBridge().getQuickPhraseCapability(args);
  },
  listCategories() {
    return getQuickPhraseBridge().listQuickPhraseCategories();
  },
  createCategory(payload: CreateQuickPhraseCategoryRequestV1) {
    return getQuickPhraseBridge().createQuickPhraseCategory({ payload });
  },
  updateCategory(categoryId: string, payload: UpdateQuickPhraseCategoryRequestV1) {
    return getQuickPhraseBridge().updateQuickPhraseCategory({ categoryId, payload });
  },
  deleteCategory(categoryId: string) {
    return getQuickPhraseBridge().deleteQuickPhraseCategory({ categoryId });
  },
  listPhrases(args: QuickPhraseListRequestV1) {
    return getQuickPhraseBridge().listQuickPhrases(args);
  },
  createPhrase(payload: CreateQuickPhraseRequestV1) {
    return getQuickPhraseBridge().createQuickPhrase({ payload });
  },
  updatePhrase(phraseId: string, payload: UpdateQuickPhraseRequestV1) {
    return getQuickPhraseBridge().updateQuickPhrase({ phraseId, payload });
  },
  deletePhrase(phraseId: string) {
    return getQuickPhraseBridge().deleteQuickPhrase({ phraseId });
  },
  reorderPhrases(payload: ReorderQuickPhrasesRequestV1) {
    return getQuickPhraseBridge().reorderQuickPhrases(payload);
  },
  selectMedia(replyType: Extract<QuickPhraseReplyTypeV1, 'image' | 'voice' | 'video'>) {
    return getQuickPhraseBridge().selectQuickPhraseMedia({ replyType });
  },
  getMediaPreview(assetId: string, ttlSeconds?: number) {
    return getQuickPhraseBridge().getQuickPhraseMediaPreview({ assetId, ttlSeconds });
  },
  previewImport(payload: QuickPhraseImportPreviewRequestV1) {
    return getQuickPhraseBridge().previewQuickPhraseImport(payload);
  },
  previewImportFile(payload: QuickPhraseImportPreviewFileRequestV1) {
    return getQuickPhraseBridge().previewQuickPhraseImportFile(payload);
  },
  commitImport(importId: string) {
    return getQuickPhraseBridge().commitQuickPhraseImport({ importId });
  },
  generateTitle(payload: QuickPhraseTitleGenerateRequestV1) {
    return getQuickPhraseBridge().generateQuickPhraseTitle(payload);
  },
  exportPhrases() {
    return getQuickPhraseBridge().exportQuickPhrases();
  },
  onCapabilityChanged(listener: (snapshot: QuickPhraseCapabilitySnapshotV1) => void) {
    return getQuickPhraseBridge().onQuickPhraseCapabilityChanged(listener);
  }
};
