import type {
  CreateQuickPhraseCategoryRequestV1,
  CreateQuickPhraseRequestV1,
  DeleteQuickPhraseCategoryResponseV1,
  DeleteQuickPhraseResponseV1,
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
  MoveQuickPhraseRequestV1,
  MoveQuickPhraseResponseV1,
  QuickPhraseMediaUploadResultV1,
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
import { BrowserWindow, dialog } from 'electron';
import type { QuickPhraseRuntime } from './quick-phrase-runtime';

export interface IpcMainHandleLike {
  handle(channel: string, listener: (...args: any[]) => unknown): void;
}

function registerQuickPhraseHandle(
  ipcMain: IpcMainHandleLike,
  channel: string,
  listener: (...args: any[]) => unknown
) {
  ipcMain.handle(channel, listener);
}

export function registerQuickPhraseIpcHandlers(
  ipcMain: IpcMainHandleLike,
  runtime: QuickPhraseRuntime
) {
  registerQuickPhraseHandle(
    ipcMain,
    'kt4-desktop:quick-phrase-get-capability',
    async (_event, args?: { forceRefresh?: boolean }): Promise<QuickPhraseCapabilitySnapshotV1> => {
      return runtime.getCapability(args);
    }
  );

  registerQuickPhraseHandle(
    ipcMain,
    'kt4-desktop:quick-phrase-list-categories',
    async (): Promise<QuickPhraseCategoryListResponseV1> => {
      return runtime.listCategories();
    }
  );

  registerQuickPhraseHandle(
    ipcMain,
    'kt4-desktop:quick-phrase-create-category',
    async (_event, args: { payload: CreateQuickPhraseCategoryRequestV1 }): Promise<QuickPhraseCategoryV1> => {
      return runtime.createCategory(args.payload);
    }
  );

  registerQuickPhraseHandle(
    ipcMain,
    'kt4-desktop:quick-phrase-update-category',
    async (
      _event,
      args: { categoryId: string; payload: UpdateQuickPhraseCategoryRequestV1 }
    ): Promise<QuickPhraseCategoryV1> => {
      return runtime.updateCategory(args.categoryId, args.payload);
    }
  );

  registerQuickPhraseHandle(
    ipcMain,
    'kt4-desktop:quick-phrase-delete-category',
    async (_event, args: { categoryId: string }): Promise<DeleteQuickPhraseCategoryResponseV1> => {
      return runtime.deleteCategory(args.categoryId);
    }
  );

  registerQuickPhraseHandle(
    ipcMain,
    'kt4-desktop:quick-phrase-list',
    async (_event, args: QuickPhraseListRequestV1): Promise<QuickPhraseListResponseV1> => {
      return runtime.listPhrases(args ?? {});
    }
  );

  registerQuickPhraseHandle(
    ipcMain,
    'kt4-desktop:quick-phrase-create',
    async (_event, args: { payload: CreateQuickPhraseRequestV1 }): Promise<QuickPhraseV1> => {
      return runtime.createPhrase(args.payload);
    }
  );

  registerQuickPhraseHandle(
    ipcMain,
    'kt4-desktop:quick-phrase-update',
    async (
      _event,
      args: { phraseId: string; payload: UpdateQuickPhraseRequestV1 }
    ): Promise<QuickPhraseV1> => {
      return runtime.updatePhrase(args.phraseId, args.payload);
    }
  );

  registerQuickPhraseHandle(
    ipcMain,
    'kt4-desktop:quick-phrase-delete',
    async (_event, args: { phraseId: string }): Promise<DeleteQuickPhraseResponseV1> => {
      return runtime.deletePhrase(args.phraseId);
    }
  );

  registerQuickPhraseHandle(
    ipcMain,
    'kt4-desktop:quick-phrase-batch-delete-preview',
    async (_event, args: QuickPhraseBatchDeleteRequestV1): Promise<QuickPhraseBatchDeleteResultV1> => {
      return runtime.previewBatchDelete(args);
    }
  );

  registerQuickPhraseHandle(
    ipcMain,
    'kt4-desktop:quick-phrase-batch-delete',
    async (_event, args: QuickPhraseBatchDeleteRequestV1): Promise<QuickPhraseBatchDeleteResultV1> => {
      return runtime.batchDelete(args);
    }
  );

  registerQuickPhraseHandle(
    ipcMain,
    'kt4-desktop:quick-phrase-reorder',
    async (_event, args: ReorderQuickPhrasesRequestV1): Promise<ReorderQuickPhrasesResponseV1> => {
      return runtime.reorderPhrases(args);
    }
  );

  registerQuickPhraseHandle(
    ipcMain,
    'kt4-desktop:quick-phrase-move',
    async (
      _event,
      args: { phraseId: string; payload: MoveQuickPhraseRequestV1 }
    ): Promise<MoveQuickPhraseResponseV1> => {
      return runtime.movePhrase(args.phraseId, args.payload);
    }
  );

  registerQuickPhraseHandle(
    ipcMain,
    'kt4-desktop:quick-phrase-set-pinned',
    async (
      _event,
      args: { phraseId: string; payload: SetQuickPhrasePinnedRequestV1 }
    ): Promise<SetQuickPhrasePinnedResponseV1> => {
      return runtime.setPinned(args.phraseId, args.payload);
    }
  );

  registerQuickPhraseHandle(
    ipcMain,
    'kt4-desktop:quick-phrase-mark-usage',
    async (_event, args: { phraseId: string }): Promise<QuickPhraseV1> => {
      return runtime.markUsage(args.phraseId);
    }
  );

  registerQuickPhraseHandle(
    ipcMain,
    'kt4-desktop:quick-phrase-select-media',
    async (
      event,
      args?: { replyType?: Extract<QuickPhraseReplyTypeV1, 'image' | 'voice' | 'video'> }
    ): Promise<QuickPhraseMediaUploadResultV1 | null> => {
      const replyType = args?.replyType === 'image' || args?.replyType === 'voice' || args?.replyType === 'video'
        ? args.replyType
        : undefined;
      const unifiedFilters = [
        { name: 'Media files', extensions: ['jpg', 'jpeg', 'png', 'webp', 'ogg', 'opus', 'mp3', 'm4a', 'aac', 'wav', 'amr', 'mp4', '3gp', 'mov', 'm4v'] },
        { name: 'Images', extensions: ['jpg', 'jpeg', 'png', 'webp'] },
        { name: 'Audio voice', extensions: ['ogg', 'opus', 'mp3', 'm4a', 'aac', 'wav', 'amr'] },
        { name: 'Video', extensions: ['mp4', '3gp', 'mov', 'm4v'] }
      ];
      const dialogOptions = {
        properties: ['openFile'] as Array<'openFile'>,
        filters: replyType
          ? [
            replyType === 'voice'
              ? { name: 'Audio voice', extensions: ['ogg', 'opus', 'mp3', 'm4a', 'aac', 'wav', 'amr'] }
              : replyType === 'video'
                ? { name: 'Video', extensions: ['mp4', '3gp', 'mov', 'm4v'] }
                : { name: 'Images', extensions: ['jpg', 'jpeg', 'png', 'webp'] }
          ]
          : unifiedFilters
      };
      const ownerWindow = BrowserWindow.fromWebContents(event.sender);
      const result = ownerWindow
        ? await dialog.showOpenDialog(ownerWindow, dialogOptions)
        : await dialog.showOpenDialog(dialogOptions);
      if (result.canceled || !result.filePaths[0]) {
        return null;
      }
      return runtime.uploadMedia({ replyType, filePath: result.filePaths[0] });
    }
  );

  registerQuickPhraseHandle(
    ipcMain,
    'kt4-desktop:quick-phrase-media-preview',
    async (_event, args?: { assetId?: string; ttlSeconds?: number }): Promise<{ url: string; expiresAt: string }> => {
      return runtime.getMediaPreview({
        assetId: args?.assetId ?? '',
        ttlSeconds: args?.ttlSeconds
      });
    }
  );

  registerQuickPhraseHandle(
    ipcMain,
    'kt4-desktop:quick-phrase-import-preview',
    async (_event, args: QuickPhraseImportPreviewRequestV1): Promise<QuickPhraseImportPreviewV1> => {
      return runtime.previewImport(args);
    }
  );

  registerQuickPhraseHandle(
    ipcMain,
    'kt4-desktop:quick-phrase-import-preview-file',
    async (_event, args: QuickPhraseImportPreviewFileRequestV1): Promise<QuickPhraseImportPreviewV1> => {
      return runtime.previewImportFile(args);
    }
  );

  registerQuickPhraseHandle(
    ipcMain,
    'kt4-desktop:quick-phrase-import-commit',
    async (_event, args: { importId: string }): Promise<QuickPhraseImportPreviewV1> => {
      return runtime.commitImport(args.importId);
    }
  );

  registerQuickPhraseHandle(
    ipcMain,
    'kt4-desktop:quick-phrase-title-generate',
    async (_event, args: QuickPhraseTitleGenerateRequestV1): Promise<QuickPhraseTitleGenerateResultV1> => {
      return runtime.generateTitle(args);
    }
  );

  registerQuickPhraseHandle(
    ipcMain,
    'kt4-desktop:quick-phrase-export',
    async (): Promise<QuickPhraseExportResultV1> => {
      return runtime.exportPhrases();
    }
  );
}
