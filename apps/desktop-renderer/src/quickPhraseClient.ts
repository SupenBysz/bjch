import type {
  CreateQuickPhraseCategoryRequestV1,
  CreateQuickPhraseRequestV1,
  QuickPhraseBatchDeleteRequestV1,
  QuickPhraseBatchDeleteResultV1,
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
  MoveQuickPhraseRequestV1,
  MoveQuickPhraseResponseV1,
  QuickPhraseReplyTypeV1,
  SetQuickPhrasePinnedRequestV1,
  SetQuickPhrasePinnedResponseV1,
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
  previewQuickPhraseBatchDelete(args: QuickPhraseBatchDeleteRequestV1): Promise<QuickPhraseBatchDeleteResultV1>;
  batchDeleteQuickPhrase(args: QuickPhraseBatchDeleteRequestV1): Promise<QuickPhraseBatchDeleteResultV1>;
  reorderQuickPhrases(args: ReorderQuickPhrasesRequestV1): Promise<ReorderQuickPhrasesResponseV1>;
  moveQuickPhrase(args: { phraseId: string; payload: MoveQuickPhraseRequestV1 }): Promise<MoveQuickPhraseResponseV1>;
  setQuickPhrasePinned(args: {
    phraseId: string;
    payload: SetQuickPhrasePinnedRequestV1;
  }): Promise<SetQuickPhrasePinnedResponseV1>;
  markQuickPhraseUsage(args: { phraseId: string }): Promise<QuickPhraseV1>;
  selectQuickPhraseMedia(args?: {
    replyType?: Extract<QuickPhraseReplyTypeV1, 'image' | 'voice' | 'video'>;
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
  return Boolean(snapshot && snapshot.status !== 'uninstalled');
}

export function isQuickPhraseReadable(snapshot: QuickPhraseCapabilitySnapshotV1 | null | undefined) {
  return Boolean(snapshot?.enabled);
}

export function isQuickPhraseWritable(snapshot: QuickPhraseCapabilitySnapshotV1 | null | undefined) {
  return snapshot?.status === 'enabled' && !snapshot.readOnly;
}

export function supportsQuickPhraseReorder(snapshot: QuickPhraseCapabilitySnapshotV1 | null | undefined) {
  return snapshot?.supportsReorder !== false;
}

export function supportsQuickPhrasePinned(snapshot: QuickPhraseCapabilitySnapshotV1 | null | undefined) {
  return snapshot?.supportsPinned !== false;
}

export function supportsQuickPhraseAnchorMove(snapshot: QuickPhraseCapabilitySnapshotV1 | null | undefined) {
  return snapshot?.supportsAnchorMove === true;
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
  if (lower.includes('quick_phrase_media_type_invalid')) {
    return '暂不支持该文件格式，请选择图片、音频或视频文件';
  }
  if (lower.includes('quick_phrase_voice_type_invalid')) {
    return '暂不支持该音频格式，请选择 OGG、OPUS、MP3、M4A、AAC、WAV 或 AMR 文件';
  }
  if (lower.includes('quick_phrase_voice_signature_invalid')) {
    return '音频文件无法识别，请重新选择';
  }
  if (lower.includes('quick_phrase_voice_file_size_invalid')) {
    return '音频文件过大，请重新选择';
  }
  if (lower.includes('quick_phrase_video_type_invalid') || lower.includes('quick_phrase_video_mp4_required')) {
    return '暂不支持该视频格式，请选择 MP4、3GP、MOV 或 M4V 文件';
  }
  if (lower.includes('quick_phrase_video_signature_invalid') || lower.includes('quick_phrase_video_mp4_signature_invalid')) {
    return '视频文件无法识别，请重新选择';
  }
  if (lower.includes('quick_phrase_video_file_size_invalid')) {
    return '视频文件过大，请重新选择';
  }
  if (lower.includes('batch_delete_requires_filter') || lower.includes('batch delete filter is required')) {
    return '请先设置筛选条件后再批量删除';
  }
  if (lower.includes('batch_delete_requires_ids') || lower.includes('phrase ids are required')) {
    return '请先选择要删除的话术';
  }
  if (lower.includes('batch_delete_preview_mismatch') || lower.includes('preview token mismatch')) {
    return '删除预览已失效，请重新预览后再提交';
  }
  if (lower.includes('batch_delete_preview_required')) {
    return '请先预览删除范围后再提交';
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
  previewBatchDelete(payload: QuickPhraseBatchDeleteRequestV1) {
    return getQuickPhraseBridge().previewQuickPhraseBatchDelete(payload);
  },
  batchDelete(payload: QuickPhraseBatchDeleteRequestV1) {
    return getQuickPhraseBridge().batchDeleteQuickPhrase(payload);
  },
  reorderPhrases(payload: ReorderQuickPhrasesRequestV1) {
    return getQuickPhraseBridge().reorderQuickPhrases(payload);
  },
  movePhrase(phraseId: string, payload: MoveQuickPhraseRequestV1) {
    return getQuickPhraseBridge().moveQuickPhrase({ phraseId, payload });
  },
  setPinned(phraseId: string, payload: SetQuickPhrasePinnedRequestV1) {
    return getQuickPhraseBridge().setQuickPhrasePinned({ phraseId, payload });
  },
  selectMedia(replyType?: Extract<QuickPhraseReplyTypeV1, 'image' | 'voice' | 'video'>) {
    return getQuickPhraseBridge().selectQuickPhraseMedia(replyType ? { replyType } : undefined);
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
