import { BrowserWindow, dialog, type IpcMain } from 'electron';
import path from 'node:path';
import { stat } from 'node:fs/promises';
import type {
  DesktopSupportAddMessageRequestV1,
  DesktopSupportAttachmentPreviewV1,
  DesktopSupportCreateFeedbackInputV1,
  DesktopSupportLocalAttachmentInputV1,
  DesktopSupportTicketDetailV1,
  DesktopSupportTicketListResultV1
} from '@kt4/contracts';
import type { SupportRuntime } from './support-runtime';

const SUPPORT_ATTACHMENT_CONTENT_TYPES: Record<string, string> = {
  '.gif': 'image/gif',
  '.jpeg': 'image/jpeg',
  '.jpg': 'image/jpeg',
  '.log': 'text/plain',
  '.pdf': 'application/pdf',
  '.png': 'image/png',
  '.txt': 'text/plain',
  '.webp': 'image/webp',
  '.zip': 'application/zip'
};

function inferContentType(filePath: string) {
  return SUPPORT_ATTACHMENT_CONTENT_TYPES[path.extname(filePath).toLowerCase()] ?? 'application/octet-stream';
}

export function registerSupportIpcHandlers(ipcMain: IpcMain, runtime: SupportRuntime) {
  ipcMain.handle(
    'kt4-desktop:support-select-attachments',
    async (event): Promise<DesktopSupportLocalAttachmentInputV1[]> => {
      const ownerWindow = BrowserWindow.fromWebContents(event.sender);
      const dialogOptions = {
        properties: ['openFile', 'multiSelections'] as Array<'openFile' | 'multiSelections'>,
        filters: [
          {
            name: 'Support attachments',
            extensions: ['png', 'jpg', 'jpeg', 'webp', 'gif', 'pdf', 'txt', 'log', 'zip']
          }
        ]
      };
      const result = ownerWindow
        ? await dialog.showOpenDialog(ownerWindow, dialogOptions)
        : await dialog.showOpenDialog(dialogOptions);
      if (result.canceled) {
        return [];
      }
      const selected: DesktopSupportLocalAttachmentInputV1[] = [];
      for (const [index, filePath] of result.filePaths.slice(0, 10).entries()) {
        const fileStat = await stat(filePath).catch(() => null);
        if (!fileStat?.isFile()) {
          continue;
        }
        selected.push({
          id: `support-local-attachment-${Date.now()}-${index}`,
          filePath,
          fileName: path.basename(filePath),
          contentType: inferContentType(filePath),
          sizeBytes: fileStat.size
        });
      }
      return selected;
    }
  );

  ipcMain.handle(
    'kt4-desktop:support-create-ticket',
    async (_event, args: DesktopSupportCreateFeedbackInputV1): Promise<DesktopSupportTicketDetailV1> =>
      runtime.createTicket(args)
  );

  ipcMain.handle(
    'kt4-desktop:support-list-my-tickets',
    async (): Promise<DesktopSupportTicketListResultV1> => runtime.listMyTickets()
  );

  ipcMain.handle(
    'kt4-desktop:support-get-my-ticket',
    async (_event, args?: { ticketId?: string }): Promise<DesktopSupportTicketDetailV1> =>
      runtime.getMyTicket(args?.ticketId ?? '')
  );

  ipcMain.handle(
    'kt4-desktop:support-add-my-message',
    async (_event, args?: { ticketId?: string; message?: DesktopSupportAddMessageRequestV1 }): Promise<DesktopSupportTicketDetailV1> =>
      runtime.addMyMessage(args?.ticketId ?? '', args?.message ?? { content: '' })
  );

  ipcMain.handle(
    'kt4-desktop:support-get-attachment-preview',
    async (_event, args?: { ticketId?: string; attachmentId?: string }): Promise<DesktopSupportAttachmentPreviewV1> =>
      runtime.getAttachmentPreview(args?.ticketId ?? '', args?.attachmentId ?? '')
  );
}
