import type {
  CreateContactProfileRequestV1,
  ContactProfileAccountSnapshotV1,
  ContactProfileAccountV1,
  ContactProfileDetailV1,
  ContactProfileFieldSchemaSetV1,
  ContactProfileListItemV1,
  ContactProfileListRequestV1,
  ContactProfileListResponseV1,
  ContactProfileSyncStatusV1,
  UpdateContactProfileRequestV1,
  UpdateContactProfileResponseV1
} from '@kt3/contracts';
import type {
  ContactProfileCachedMatchRequest,
  ContactProfileCachedMatchResponse
} from './contact-profile-cache-runtime';
import type { ContactProfileRuntime } from './contact-profile-runtime';

export interface IpcMainHandleLike {
  handle(channel: string, listener: (...args: any[]) => unknown): void;
}

export function registerContactProfileIpcHandlers(
  ipcMain: IpcMainHandleLike,
  contactProfileRuntime: ContactProfileRuntime
) {
  ipcMain.handle(
    'kt3-desktop:contact-profile-upsert-account',
    async (_event, args: { accountId: string; payload: ContactProfileAccountSnapshotV1 }): Promise<ContactProfileAccountV1> => {
      return contactProfileRuntime.upsertAccountSnapshot(args.accountId, args.payload);
    }
  );

  ipcMain.handle(
    'kt3-desktop:contact-profile-get-account',
    async (_event, args: { accountId: string }): Promise<ContactProfileAccountV1> => {
      return contactProfileRuntime.getAccount(args.accountId);
    }
  );

  ipcMain.handle(
    'kt3-desktop:contact-profile-list-contacts',
    async (_event, args: ContactProfileListRequestV1): Promise<ContactProfileListResponseV1> => {
      return contactProfileRuntime.listContacts(args);
    }
  );

  ipcMain.handle(
    'kt3-desktop:contact-profile-hydrate-list-items',
    async (
      _event,
      args: {
        items: ContactProfileListItemV1[];
        visibleStart?: number;
        visibleCount?: number;
      }
    ): Promise<ContactProfileListItemV1[]> => {
      return contactProfileRuntime.hydrateListItems(args.items, {
        visibleStart: args.visibleStart,
        visibleCount: args.visibleCount
      });
    }
  );

  ipcMain.handle(
    'kt3-desktop:contact-profile-get-contact',
    async (_event, args: { accountId: string; contactId: string }): Promise<ContactProfileDetailV1> => {
      return contactProfileRuntime.getContactProfile(args.accountId, args.contactId);
    }
  );

  ipcMain.handle(
    'kt3-desktop:contact-profile-find-cached-match',
    async (_event, args: ContactProfileCachedMatchRequest): Promise<ContactProfileCachedMatchResponse> => {
      return contactProfileRuntime.findCachedMatch(args);
    }
  );

  ipcMain.handle(
    'kt3-desktop:contact-profile-create-contact',
    async (
      _event,
      args: {
        accountId: string;
        payload: CreateContactProfileRequestV1;
      }
    ): Promise<UpdateContactProfileResponseV1> => {
      return contactProfileRuntime.createContactProfile(args.accountId, args.payload);
    }
  );

  ipcMain.handle(
    'kt3-desktop:contact-profile-update-contact',
    async (
      _event,
      args: {
        accountId: string;
        contactId: string;
        payload: UpdateContactProfileRequestV1;
      }
    ): Promise<UpdateContactProfileResponseV1> => {
      return contactProfileRuntime.updateContactProfile(args.accountId, args.contactId, args.payload);
    }
  );

  ipcMain.handle(
    'kt3-desktop:contact-profile-get-field-schemas',
    async (_event, args?: { version?: string | null }): Promise<ContactProfileFieldSchemaSetV1> => {
      return contactProfileRuntime.getFieldSchemas(args?.version);
    }
  );

  ipcMain.handle(
    'kt3-desktop:contact-profile-get-sync-status',
    async (_event, args: { accountId: string }): Promise<ContactProfileSyncStatusV1> => {
      return contactProfileRuntime.getSyncStatus(args.accountId);
    }
  );

  ipcMain.handle(
    'kt3-desktop:contact-profile-trigger-legacy-import',
    async (_event, args: { accountId: string }): Promise<ContactProfileSyncStatusV1> => {
      return contactProfileRuntime.triggerLegacyImport(args.accountId);
    }
  );
}
