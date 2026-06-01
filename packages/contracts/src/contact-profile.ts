import type { DesktopDuplicateFanBatchMatchV1 } from './duplicate-fan';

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
  capturedAt?: string;
  contacts?: ContactProfileSnapshotContactV1[];
  fieldSchemas?: ContactProfileFieldSchemaSetV1;
  tagSchema?: ContactTagSchemaV1;
  tagValues?: Record<string, ContactTagValueV1[]>;
  syncStatus?: ContactProfileSyncStatusV1;
}

export interface ContactProfileSnapshotContactV1 {
  id?: string;
  contactId?: string;
  targetUid: string;
  displayName: string;
  avatarUrl?: string;
  avatarAssetId?: string;
  profileData?: Record<string, unknown>;
  tagValues?: ContactTagValueV1[];
}

export type ContactProfileImportSnapshotRequestV1 = ContactProfileAccountSnapshotV1;

export interface ContactProfileListItemV1 {
  id: string;
  targetUid: string;
  displayName: string;
  avatarUrl?: string;
  avatarAssetId?: string;
  profileSummary?: Record<string, unknown>;
  tagSummary?: ContactTagValueV1[];
  syncStatus: string;
}

export interface ContactProfileResolvedFieldV1 {
  fieldKey: string;
  label: string;
  type: string;
  position: string;
  required?: boolean;
  searchable?: boolean;
  filterable?: boolean;
  sortable?: boolean;
  hasValue: boolean;
  source?: string;
  value?: unknown;
  defaultUsed?: boolean;
}

export interface ContactProfileDetailV1 {
  contact: ContactProfileListItemV1;
  profileData: Record<string, unknown>;
  schemaVersion?: string;
  resolvedFields?: ContactProfileResolvedFieldV1[];
  tagSchemaVersion?: string;
  tagValues?: ContactTagValueV1[];
}

export interface ContactProfileCompatibilitySummaryV1 {
  syncStatus: string;
  lastSyncedAt?: string;
}

export interface PatchContactProfileRequestV1 {
  profileData: Record<string, unknown>;
}

export interface CreateContactProfileRequestV1 extends PatchContactProfileRequestV1 {
  targetUid: string;
  displayName: string;
  avatarUrl?: string;
  avatarAssetId?: string;
  tagValues?: ContactTagValueV1[];
  updatedBy?: string;
}

export interface UpdateContactProfileResponseV1 {
  profile: ContactProfileDetailV1;
  compatibility: ContactProfileCompatibilitySummaryV1;
}

export interface ContactProfileImportSnapshotResponseV1 {
  accountId: string;
  imported: number;
  updated: number;
  skipped: number;
}

export interface ContactProfileFieldSchemaV1 {
  fieldKey: string;
  label: string;
  type: string;
  position: string;
  sortOrder: number;
  color?: string;
  isEnabled: boolean;
  listVisible?: boolean;
  listOrder?: number;
  showInConversationList?: boolean;
  conversationListOrder?: number;
  required?: boolean;
  searchable?: boolean;
  filterable?: boolean;
  sortable?: boolean;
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

export interface ContactTagsResponseV1 {
  version?: string;
  values: ContactTagValueV1[];
}

export interface PatchContactTagChangeV1 {
  itemId: string;
  value?: string;
  values?: string[];
  color?: string;
}

export interface PatchContactTagsRequestV1 {
  changes: PatchContactTagChangeV1[];
}

export interface ContactProfileEffectiveSchemasV1 {
  fieldSchema: ContactProfileFieldSchemaSetV1;
  tagSchema: ContactTagSchemaV1;
  capabilities: string[];
}

export interface ContactConversationListLookupV1 {
  conversationId: string;
  peerId?: string;
  username?: string;
  title?: string;
  phone?: string;
  titlePhone?: string;
  kind?: string;
  active?: boolean;
  avatarUrl?: string;
  avatarInitials?: string;
  avatarColor?: string;
  firstVisibleMessageDate?: string;
}

export interface ContactConversationListChipV1 {
  text: string;
  color?: string;
  label?: string;
}

export interface ContactConversationListDuplicateFanV1 {
  duplicated: boolean;
  matchedBy: "whatsapp_id" | "telegram_id" | "username" | "phone";
  matchCount?: number;
  normalizedValue?: string;
  label?: string;
  tooltip?: string;
  matches?: DesktopDuplicateFanBatchMatchV1[];
}

export interface ContactConversationListDecorationV1 {
  conversationId: string;
  matchedContactId?: string;
  chips: ContactConversationListChipV1[];
  overflowCount?: number;
  duplicateFan?: ContactConversationListDuplicateFanV1;
}

export interface ContactConversationListFeedbackV1 {
  tone: 'success' | 'error' | 'info';
  message: string;
  conversationId?: string;
  contactId?: string;
  code?: string;
}

export interface ContactConversationListDecorationsResponseV1 {
  decorations: ContactConversationListDecorationV1[];
  feedback?: ContactConversationListFeedbackV1[];
  stale?: boolean;
}

export interface ContactProfileListResponseV1 {
  account: ContactProfileAccountV1;
  items: ContactProfileListItemV1[];
  page: number;
  pageSize: number;
  total: number;
  appliedFieldFilters?: Record<string, string>;
}

export interface ContactProfileSyncStatusV1 {
  accountId: string;
  lastImportAt?: string;
  lastWritebackAt?: string;
  pendingTasks: number;
  failedTasks: number;
  lastError?: string;
}

export interface ContactProfileSummaryVisibilityPreferenceV1 {
  userId: string;
  institutionId?: string;
  summaryVisibilityOverrides: Record<string, boolean>;
  source: string;
  updatedAt?: string;
}

export interface PatchContactProfileSummaryVisibilityPreferenceRequestV1 {
  summaryVisibilityOverrides: Record<string, boolean>;
}

export interface ContactProfileListRequestV1 {
  accountId: string;
  keyword?: string;
  page?: number;
  pageSize?: number;
  prefetchAvatarCount?: number;
  fieldFilters?: Record<string, string | number | boolean | null | undefined>;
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
