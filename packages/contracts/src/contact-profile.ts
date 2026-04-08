export interface ContactProfileAccountV1 {
  id: string;
  platform: string;
  instanceId: string;
  externalAccountUid?: string;
  displayName: string;
  avatarUrl?: string;
  avatarAssetId?: string;
  authState: string;
}

export interface ContactProfileAccountSnapshotV1 {
  platform: string;
  instanceId: string;
  sessionId?: string;
  externalAccountUid?: string;
  displayName: string;
  avatarUrl?: string;
  avatarAssetId?: string;
  authState: string;
  legacyAccountRaw?: string;
}

export interface ContactProfileListItemV1 {
  id: string;
  targetUid: string;
  displayName: string;
  avatarUrl?: string;
  avatarAssetId?: string;
  remarkName?: string;
  tags: string[];
  syncStatus: string;
}

export interface ContactProfileDetailV1 {
  contact: ContactProfileListItemV1;
  profileCore: Record<string, unknown>;
  profileExtensions: Record<string, unknown>;
  fieldSchemaId?: string;
  lastLegacySyncAt?: string;
}

export interface ContactProfileCompatibilitySummaryV1 {
  syncStatus: string;
  legacyWritebackState: string;
  lastLegacySyncAt?: string;
}

export interface UpdateContactProfileRequestV1 {
  avatarUrl?: string;
  avatarAssetId?: string;
  remarkName: string;
  tags: string[];
  profileCore: Record<string, unknown>;
  profileExtensions: Record<string, unknown>;
}

export interface CreateContactProfileRequestV1 extends UpdateContactProfileRequestV1 {
  targetUid: string;
  displayName: string;
}

export interface UpdateContactProfileResponseV1 {
  profile: ContactProfileDetailV1;
  compatibility: ContactProfileCompatibilitySummaryV1;
}

export interface ContactProfileFieldSchemaV1 {
  fieldKey: string;
  label: string;
  type: string;
  position: string;
  sortOrder: number;
  color?: string;
  isLegacyCompatible: boolean;
  isEnabled: boolean;
  defaultValue?: unknown;
  validationRule?: unknown;
}

export interface ContactProfileFieldSchemaSetV1 {
  version: string;
  fields: ContactProfileFieldSchemaV1[];
}

export type ContactTagItemTypeV1 = 'text' | 'divider' | 'date' | 'single_select' | 'multi_select';

export interface ContactTagOptionV1 {
  id: string;
  value: string;
  label: string;
  color?: string;
  sortOrder: number;
  isEnabled: boolean;
}

export interface ContactTagGroupV1 {
  id: string;
  key: string;
  label: string;
  sortOrder: number;
  isEnabled: boolean;
}

export interface ContactTagItemV1 {
  id: string;
  key: string;
  groupId?: string;
  label: string;
  itemType: ContactTagItemTypeV1;
  color?: string;
  sortOrder: number;
  showInConversationList?: boolean;
  conversationListOrder?: number;
  placeholderText?: string;
  options?: ContactTagOptionV1[];
  isEnabled: boolean;
  isLegacyCompatible: boolean;
  legacyBindingKey?: string;
}

export interface ContactTagSchemaV1 {
  version: string;
  groups: ContactTagGroupV1[];
  items: ContactTagItemV1[];
}

export interface ContactTagValueV1 {
  itemId: string;
  value?: string;
  values?: string[];
  color?: string;
  conversationListText?: string;
}

export interface ContactTagValuesResponseV1 {
  version?: string;
  values: ContactTagValueV1[];
}

export interface PatchContactTagValueChangeV1 {
  itemId: string;
  value?: string;
  values?: string[];
  color?: string;
}

export interface PatchContactTagValuesRequestV1 {
  changes: PatchContactTagValueChangeV1[];
}

export interface ContactConversationListLookupV1 {
  conversationId: string;
  peerId?: string;
  title?: string;
}

export interface ContactConversationListChipV1 {
  text: string;
  color?: string;
  label?: string;
}

export interface ContactConversationListDecorationV1 {
  conversationId: string;
  matchedContactId?: string;
  chips: ContactConversationListChipV1[];
  overflowCount?: number;
}

export interface ContactConversationListDecorationsResponseV1 {
  decorations: ContactConversationListDecorationV1[];
}

export interface ContactProfileListResponseV1 {
  account: ContactProfileAccountV1;
  items: ContactProfileListItemV1[];
  page: number;
  pageSize: number;
  total: number;
}

export interface ContactProfileSyncStatusV1 {
  accountId: string;
  lastImportAt?: string;
  lastWritebackAt?: string;
  pendingTasks: number;
  failedTasks: number;
  lastError?: string;
}

export interface ContactProfileListRequestV1 {
  accountId: string;
  keyword?: string;
  page?: number;
  pageSize?: number;
  prefetchAvatarCount?: number;
}

export interface ContactProfileDetailRequestV1 {
  accountId: string;
  contactId: string;
}

export interface ContactProfileFieldSchemaRequestV1 {
  version?: string | null;
}

export interface ContactProfileCachedMatchRequestV1 {
  accountId: string;
  peerId?: string;
  conversationId?: string;
  title?: string;
}

export interface ContactProfileCachedMatchResponseV1 {
  matched: ContactProfileListItemV1 | null;
  detail: ContactProfileDetailV1 | null;
  cachedAt?: string;
}

export interface ContactProfileObservedConversationResolveRequestV1 {
  accountId: string;
  peerId?: string;
  conversationId?: string;
  title?: string;
}

export interface ContactProfileObservedConversationResolveResponseV1 {
  matched: ContactProfileListItemV1 | null;
  detail: ContactProfileDetailV1 | null;
  matchSource: 'none' | 'cache' | 'live';
}
