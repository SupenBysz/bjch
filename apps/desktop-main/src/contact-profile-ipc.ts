import type {
  CreateContactProfileRequestV1,
  ContactProfileAccountSnapshotV1,
  ContactProfileAccountV1,
  ContactProfileDetailV1,
  ContactProfileEffectiveSchemasV1,
  ContactProfileFieldSchemaSetV1,
  ContactProfileImportSnapshotRequestV1,
  ContactProfileImportSnapshotResponseV1,
  ContactProfileListItemV1,
  ContactProfileListRequestV1,
  ContactProfileListResponseV1,
  ContactProfileSyncStatusV1,
  ContactTagsResponseV1,
  ContactTagSchemaV1,
  PatchContactProfileRequestV1,
  PatchContactTagsRequestV1,
  UpdateContactProfileResponseV1
} from '@kt4/contracts';
import type {
  ContactProfileCachedMatchRequest,
  ContactProfileCachedMatchResponse
} from './contact-profile-cache-runtime';
import type {
  ContactProfileObservedConversationResolveRequest,
  ContactProfileObservedConversationResolveResponse,
  ContactProfileRuntime
} from './contact-profile-runtime';

export interface IpcMainHandleLike {
  handle(channel: string, listener: (...args: any[]) => unknown): void;
}

const LEGACY_DESKTOP_CHANNEL_PREFIX = 'kt4-desktop:';
const CANONICAL_DESKTOP_CHANNEL_PREFIX = 'kt4-desktop:';

function registerCompatHandle(
  ipcMain: IpcMainHandleLike,
  legacyChannel: string,
  listener: (...args: any[]) => unknown
) {
  ipcMain.handle(legacyChannel, listener);
  if (legacyChannel.startsWith(LEGACY_DESKTOP_CHANNEL_PREFIX)) {
    const canonicalChannel = `${CANONICAL_DESKTOP_CHANNEL_PREFIX}${legacyChannel.slice(LEGACY_DESKTOP_CHANNEL_PREFIX.length)}`;
    if (canonicalChannel !== legacyChannel) {
      ipcMain.handle(canonicalChannel, listener);
    }
  }
}

export function registerContactProfileIpcHandlers(
  ipcMain: IpcMainHandleLike,
  contactProfileRuntime: ContactProfileRuntime
) {
  registerCompatHandle(
    ipcMain,
    'kt4-desktop:contact-profile-upsert-account',
    async (_event, args: { accountId: string; payload: ContactProfileAccountSnapshotV1 }): Promise<ContactProfileAccountV1> => {
      return contactProfileRuntime.upsertAccountSnapshot(args.accountId, args.payload);
    }
  );

  registerCompatHandle(
    ipcMain,
    'kt4-desktop:contact-profile-get-account',
    async (_event, args: { accountId: string }): Promise<ContactProfileAccountV1> => {
      return contactProfileRuntime.getAccount(args.accountId);
    }
  );

  registerCompatHandle(
    ipcMain,
    'kt4-desktop:contact-profile-import-snapshot',
    async (
      _event,
      args: { accountId: string; payload: ContactProfileImportSnapshotRequestV1 }
    ): Promise<ContactProfileImportSnapshotResponseV1> => {
      return contactProfileRuntime.importContactSnapshot(args.accountId, args.payload);
    }
  );

  registerCompatHandle(
    ipcMain,
    'kt4-desktop:contact-profile-list-contacts',
    async (_event, args: ContactProfileListRequestV1): Promise<ContactProfileListResponseV1> => {
      return contactProfileRuntime.listContacts(args);
    }
  );

  registerCompatHandle(
    ipcMain,
    'kt4-desktop:contact-profile-hydrate-list-items',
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

  registerCompatHandle(
    ipcMain,
    'kt4-desktop:contact-profile-get-contact',
    async (_event, args: { accountId: string; contactId: string }): Promise<ContactProfileDetailV1> => {
      return contactProfileRuntime.getContactProfile(args.accountId, args.contactId);
    }
  );

  registerCompatHandle(
    ipcMain,
    'kt4-desktop:contact-profile-find-cached-match',
    async (_event, args: ContactProfileCachedMatchRequest): Promise<ContactProfileCachedMatchResponse> => {
      return contactProfileRuntime.findCachedMatch(args);
    }
  );

  registerCompatHandle(
    ipcMain,
    'kt4-desktop:contact-profile-resolve-observed-conversation',
    async (
      _event,
      args: ContactProfileObservedConversationResolveRequest
    ): Promise<ContactProfileObservedConversationResolveResponse> => {
      return contactProfileRuntime.resolveObservedConversation(args);
    }
  );

  registerCompatHandle(
    ipcMain,
    'kt4-desktop:contact-profile-create-contact',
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

  registerCompatHandle(
    ipcMain,
    'kt4-desktop:contact-profile-patch-contact-profile',
    async (
      _event,
      args: {
        accountId: string;
        contactId: string;
        payload: PatchContactProfileRequestV1;
      }
    ): Promise<UpdateContactProfileResponseV1> => {
      return contactProfileRuntime.patchContactProfile(args.accountId, args.contactId, args.payload);
    }
  );

  registerCompatHandle(
    ipcMain,
    'kt4-desktop:contact-profile-get-effective-schemas',
    async (): Promise<ContactProfileEffectiveSchemasV1> => {
      return contactProfileRuntime.getEffectiveSchemas();
    }
  );

  registerCompatHandle(
    ipcMain,
    'kt4-desktop:contact-profile-get-field-schemas',
    async (_event, args?: { version?: string | null }): Promise<ContactProfileFieldSchemaSetV1> => {
      return contactProfileRuntime.getFieldSchemas(args?.version);
    }
  );

  registerCompatHandle(
    ipcMain,
    'kt4-desktop:contact-profile-upsert-field-schemas',
    async (_event, args: { payload: ContactProfileFieldSchemaSetV1 }): Promise<ContactProfileFieldSchemaSetV1> => {
      return contactProfileRuntime.upsertFieldSchemas(args.payload);
    }
  );

  registerCompatHandle(
    ipcMain,
    'kt4-desktop:contact-profile-get-tag-schema',
    async (_event, args?: { version?: string | null }): Promise<ContactTagSchemaV1> => {
      return contactProfileRuntime.getTagSchema(args?.version);
    }
  );

  registerCompatHandle(
    ipcMain,
    'kt4-desktop:contact-profile-upsert-tag-schema',
    async (_event, args: { payload: ContactTagSchemaV1 }): Promise<ContactTagSchemaV1> => {
      return contactProfileRuntime.upsertTagSchema(args.payload);
    }
  );

  registerCompatHandle(
    ipcMain,
    'kt4-desktop:contact-profile-get-contact-tags',
    async (_event, args: { accountId: string; contactId: string }): Promise<ContactTagsResponseV1> => {
      return contactProfileRuntime.getContactTags(args.accountId, args.contactId);
    }
  );

  registerCompatHandle(
    ipcMain,
    'kt4-desktop:contact-profile-patch-contact-tags',
    async (
      _event,
      args: {
        accountId: string;
        contactId: string;
        payload: PatchContactTagsRequestV1;
      }
    ): Promise<ContactTagsResponseV1> => {
      return contactProfileRuntime.patchContactTags(args.accountId, args.contactId, args.payload);
    }
  );

  registerCompatHandle(
    ipcMain,
    'kt4-desktop:contact-profile-get-sync-status',
    async (_event, args: { accountId: string }): Promise<ContactProfileSyncStatusV1> => {
      return contactProfileRuntime.getSyncStatus(args.accountId);
    }
  );

}
