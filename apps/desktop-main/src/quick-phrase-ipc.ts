import type {
  CreateQuickPhraseCategoryRequestV1,
  CreateQuickPhraseRequestV1,
  DeleteQuickPhraseCategoryResponseV1,
  DeleteQuickPhraseResponseV1,
  QuickPhraseCapabilitySnapshotV1,
  QuickPhraseCategoryListResponseV1,
  QuickPhraseCategoryV1,
  QuickPhraseExportResultV1,
  QuickPhraseImportPreviewRequestV1,
  QuickPhraseImportPreviewV1,
  QuickPhraseListRequestV1,
  QuickPhraseListResponseV1,
  QuickPhraseV1,
  ReorderQuickPhrasesRequestV1,
  ReorderQuickPhrasesResponseV1,
  UpdateQuickPhraseCategoryRequestV1,
  UpdateQuickPhraseRequestV1
} from '@kt4/contracts';
import type { QuickPhraseRuntime } from './quick-phrase-runtime';

export interface IpcMainHandleLike {
  handle(channel: string, listener: (...args: any[]) => unknown): void;
}

const DESKTOP_CHANNEL_PREFIX = 'kt4-desktop:';

function registerCompatHandle(
  ipcMain: IpcMainHandleLike,
  channel: string,
  listener: (...args: any[]) => unknown
) {
  ipcMain.handle(channel, listener);
  if (channel.startsWith(DESKTOP_CHANNEL_PREFIX)) {
    const canonicalChannel = `${DESKTOP_CHANNEL_PREFIX}${channel.slice(DESKTOP_CHANNEL_PREFIX.length)}`;
    if (canonicalChannel !== channel) {
      ipcMain.handle(canonicalChannel, listener);
    }
  }
}

export function registerQuickPhraseIpcHandlers(
  ipcMain: IpcMainHandleLike,
  runtime: QuickPhraseRuntime
) {
  registerCompatHandle(
    ipcMain,
    'kt4-desktop:quick-phrase-get-capability',
    async (_event, args?: { forceRefresh?: boolean }): Promise<QuickPhraseCapabilitySnapshotV1> => {
      return runtime.getCapability(args);
    }
  );

  registerCompatHandle(
    ipcMain,
    'kt4-desktop:quick-phrase-list-categories',
    async (): Promise<QuickPhraseCategoryListResponseV1> => {
      return runtime.listCategories();
    }
  );

  registerCompatHandle(
    ipcMain,
    'kt4-desktop:quick-phrase-create-category',
    async (_event, args: { payload: CreateQuickPhraseCategoryRequestV1 }): Promise<QuickPhraseCategoryV1> => {
      return runtime.createCategory(args.payload);
    }
  );

  registerCompatHandle(
    ipcMain,
    'kt4-desktop:quick-phrase-update-category',
    async (
      _event,
      args: { categoryId: string; payload: UpdateQuickPhraseCategoryRequestV1 }
    ): Promise<QuickPhraseCategoryV1> => {
      return runtime.updateCategory(args.categoryId, args.payload);
    }
  );

  registerCompatHandle(
    ipcMain,
    'kt4-desktop:quick-phrase-delete-category',
    async (_event, args: { categoryId: string }): Promise<DeleteQuickPhraseCategoryResponseV1> => {
      return runtime.deleteCategory(args.categoryId);
    }
  );

  registerCompatHandle(
    ipcMain,
    'kt4-desktop:quick-phrase-list',
    async (_event, args: QuickPhraseListRequestV1): Promise<QuickPhraseListResponseV1> => {
      return runtime.listPhrases(args ?? {});
    }
  );

  registerCompatHandle(
    ipcMain,
    'kt4-desktop:quick-phrase-create',
    async (_event, args: { payload: CreateQuickPhraseRequestV1 }): Promise<QuickPhraseV1> => {
      return runtime.createPhrase(args.payload);
    }
  );

  registerCompatHandle(
    ipcMain,
    'kt4-desktop:quick-phrase-update',
    async (
      _event,
      args: { phraseId: string; payload: UpdateQuickPhraseRequestV1 }
    ): Promise<QuickPhraseV1> => {
      return runtime.updatePhrase(args.phraseId, args.payload);
    }
  );

  registerCompatHandle(
    ipcMain,
    'kt4-desktop:quick-phrase-delete',
    async (_event, args: { phraseId: string }): Promise<DeleteQuickPhraseResponseV1> => {
      return runtime.deletePhrase(args.phraseId);
    }
  );

  registerCompatHandle(
    ipcMain,
    'kt4-desktop:quick-phrase-reorder',
    async (_event, args: ReorderQuickPhrasesRequestV1): Promise<ReorderQuickPhrasesResponseV1> => {
      return runtime.reorderPhrases(args);
    }
  );

  registerCompatHandle(
    ipcMain,
    'kt4-desktop:quick-phrase-mark-usage',
    async (_event, args: { phraseId: string }): Promise<QuickPhraseV1> => {
      return runtime.markUsage(args.phraseId);
    }
  );

  registerCompatHandle(
    ipcMain,
    'kt4-desktop:quick-phrase-import-preview',
    async (_event, args: QuickPhraseImportPreviewRequestV1): Promise<QuickPhraseImportPreviewV1> => {
      return runtime.previewImport(args);
    }
  );

  registerCompatHandle(
    ipcMain,
    'kt4-desktop:quick-phrase-import-commit',
    async (_event, args: { importId: string }): Promise<QuickPhraseImportPreviewV1> => {
      return runtime.commitImport(args.importId);
    }
  );

  registerCompatHandle(
    ipcMain,
    'kt4-desktop:quick-phrase-export',
    async (): Promise<QuickPhraseExportResultV1> => {
      return runtime.exportPhrases();
    }
  );
}
