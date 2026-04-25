import type {
  AnnouncementLocaleV1,
  AnnouncementOpenSourceV1,
  ClientAnnouncementSnapshotV1,
  ClientAnnouncementV1
} from '@kt4/contracts';
import type { AnnouncementRuntime } from './announcement-runtime';

export interface IpcMainHandleLike {
  handle(channel: string, listener: (...args: any[]) => unknown): void;
}

function normalizeLocale(value: unknown): AnnouncementLocaleV1 {
  return value === 'en-US' ? 'en-US' : 'zh-CN';
}

function normalizeSource(value: unknown): AnnouncementOpenSourceV1 {
  return value === 'home_card' || value === 'panel' || value === 'modal' || value === 'list' || value === 'detail'
    ? value
    : 'detail';
}

function normalizeId(value: unknown) {
  return typeof value === 'string' ? value.trim() : '';
}

function normalizeVersion(value: unknown) {
  return typeof value === 'number' && Number.isFinite(value) ? Math.max(1, Math.round(value)) : 1;
}

export function registerAnnouncementIpcHandlers(
  ipcMain: IpcMainHandleLike,
  runtime: AnnouncementRuntime
) {
  ipcMain.handle(
    'kt4-desktop:announcement-get-snapshot',
    async (_event, args?: { locale?: AnnouncementLocaleV1; forceRefresh?: boolean }): Promise<ClientAnnouncementSnapshotV1> => {
      return runtime.getSnapshot({
        locale: normalizeLocale(args?.locale),
        forceRefresh: Boolean(args?.forceRefresh)
      });
    }
  );

  ipcMain.handle(
    'kt4-desktop:announcement-refresh',
    async (_event, args?: { locale?: AnnouncementLocaleV1 }): Promise<ClientAnnouncementSnapshotV1> => {
      return runtime.refreshSnapshot({ locale: normalizeLocale(args?.locale) });
    }
  );

  ipcMain.handle(
    'kt4-desktop:announcement-get',
    async (_event, args?: { announcementId?: string; locale?: AnnouncementLocaleV1 }): Promise<ClientAnnouncementV1 | null> => {
      const announcementId = normalizeId(args?.announcementId);
      if (!announcementId) {
        return null;
      }
      return runtime.getAnnouncement({
        announcementId,
        locale: normalizeLocale(args?.locale)
      });
    }
  );

  ipcMain.handle(
    'kt4-desktop:announcement-mark-read',
    async (
      _event,
      args?: {
        announcementId?: string;
        version?: number;
        locale?: AnnouncementLocaleV1;
        source?: AnnouncementOpenSourceV1;
      }
    ): Promise<ClientAnnouncementSnapshotV1> => {
      const announcementId = normalizeId(args?.announcementId);
      if (!announcementId) {
        return runtime.getSnapshot({ locale: normalizeLocale(args?.locale) });
      }
      return runtime.markRead({
        announcementId,
        version: normalizeVersion(args?.version),
        locale: normalizeLocale(args?.locale),
        source: normalizeSource(args?.source)
      });
    }
  );

  ipcMain.handle(
    'kt4-desktop:announcement-dismiss',
    async (
      _event,
      args?: {
        announcementId?: string;
        version?: number;
        locale?: AnnouncementLocaleV1;
        source?: AnnouncementOpenSourceV1;
      }
    ): Promise<ClientAnnouncementSnapshotV1> => {
      const announcementId = normalizeId(args?.announcementId);
      if (!announcementId) {
        return runtime.getSnapshot({ locale: normalizeLocale(args?.locale) });
      }
      return runtime.dismiss({
        announcementId,
        version: normalizeVersion(args?.version),
        locale: normalizeLocale(args?.locale),
        source: normalizeSource(args?.source)
      });
    }
  );

  ipcMain.handle(
    'kt4-desktop:announcement-consume-first-modal',
    async (_event, args?: { locale?: AnnouncementLocaleV1 }): Promise<ClientAnnouncementV1 | null> => {
      return runtime.consumeFirstModal({ locale: normalizeLocale(args?.locale) });
    }
  );
}
