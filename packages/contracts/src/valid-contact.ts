export type DesktopValidContactPlatformV1 = 'whatsapp' | 'telegram';

export type DesktopValidContactTicketStatusV1 =
  | 'draft'
  | 'receiving'
  | 'paused'
  | 'stopped'
  | 'closed'
  | 'cancelled';

export type DesktopValidContactScopeTypeV1 = 'team' | 'org' | 'platform';

export type DesktopValidContactBindingStatusV1 = 'unbound' | 'bound' | 'disabled';

export type DesktopValidContactBindingSnapshotStatusV1 = 'pending' | 'building' | 'ready' | 'failed';

export interface DesktopValidContactEffectiveScopeV1 {
  selectedScopeType: DesktopValidContactScopeTypeV1;
  selectedScopeRefId?: string;
  effectiveScopeType: DesktopValidContactScopeTypeV1;
  effectiveScopeRefId: string;
  effectiveTeamIds?: string[];
}

export interface DesktopValidContactTicketSummaryV1 {
  total: number;
  valid: number;
  invalid: number;
  duplicateInTicket: number;
  duplicateExistingContact: number;
  previouslyCountedValid: number;
  error: number;
}

export interface DesktopValidContactAccountStatsV1 {
  visitCount: number;
  clickCount: number;
  addSuccessCount: number;
  validCount: number;
  invalidCount: number;
}

export interface DesktopValidContactTicketStatsTreeDailyItemV1 {
  date: string;
  stats: DesktopValidContactAccountStatsV1;
}

export interface DesktopValidContactTicketStatsTreeAccountV1 {
  bindingId?: string;
  platform: DesktopValidContactPlatformV1;
  platformAccountId?: string;
  displayName?: string;
  username?: string;
  publicHandle?: string;
  publicHandleType?: 'phone' | 'username' | 'deeplink' | 'unknown';
  employeeId?: string;
  employeeName?: string;
  teamId?: string;
  teamName?: string;
  status?: 'enabled' | 'disabled';
  onlineStatus?: 'online' | 'offline' | 'unknown';
  lastOnlineAt?: string;
  targetCount?: number;
  targetProgress?: number;
  targetReached?: boolean;
  targetReachedAt?: string;
  snapshotStatus?: DesktopValidContactBindingSnapshotStatusV1;
  snapshotStartedAt?: string;
  snapshotReadyAt?: string;
  snapshotFailedAt?: string;
  snapshotError?: string;
  countingEnabledAt?: string;
  canUnbind?: boolean;
  unbindReason?: string;
  stats: DesktopValidContactAccountStatsV1;
  dailyStats: DesktopValidContactTicketStatsTreeDailyItemV1[];
}

export interface DesktopValidContactTicketStatsTreeResponseV1 {
  ticket: {
    id: string;
    ticketNo: string;
    name: string;
    platform: DesktopValidContactPlatformV1;
    status: DesktopValidContactTicketStatusV1;
    stats: DesktopValidContactAccountStatsV1;
    accounts: DesktopValidContactTicketStatsTreeAccountV1[];
    updatedAt?: string;
  };
  fromDate?: string;
  toDate?: string;
  timeZone: string;
}

export interface DesktopValidContactAddedContactListRequestV1 {
  ticketId: string;
  bindingId?: string;
  platformAccountId?: string;
  date?: string;
  page?: number;
  pageSize?: number;
}

export interface DesktopValidContactAddedContactV1 {
  id: string;
  ticketId: string;
  bindingId?: string;
  platform: DesktopValidContactPlatformV1;
  platformAccountId?: string;
  platformAccountDisplayName?: string;
  platformAccountUsername?: string;
  publicHandle?: string;
  publicHandleType?: 'phone' | 'username' | 'deeplink' | 'unknown';
  employeeId?: string;
  employeeName?: string;
  teamId?: string;
  teamName?: string;
  contactId?: string;
  contactUid: string;
  contactAccount?: string;
  contactUsername?: string;
  phoneE164?: string;
  displayName?: string;
  avatarUrl?: string;
  status: 'valid' | 'invalid';
  valid?: boolean;
  invalidReason?: string;
  timeSource?: string;
  firstSeenAt?: string;
  occurredAt?: string;
  validCountedUntil?: string;
  checkedAt?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface DesktopValidContactAddedContactListResponseV1 {
  items: DesktopValidContactAddedContactV1[];
  page: number;
  pageSize: number;
  total: number;
  date?: string;
  timeZone: string;
}

export interface DesktopValidContactResolveCurrentPlatformAccountRequestV1 {
  platform: DesktopValidContactPlatformV1;
  instanceId?: string;
  accountUid?: string;
  phone?: string;
  displayName?: string;
}

export interface DesktopValidContactResolveCurrentPlatformAccountResponseV1 {
  platformAccountId: string;
  platform: DesktopValidContactPlatformV1;
  platformAccountUid?: string;
  displayName: string;
  phoneE164?: string;
  onlineStatus: 'online' | 'offline' | 'unknown';
  lastOnlineAt?: string;
  lastSyncedAt?: string;
}

export interface DesktopValidContactRuntimePlatformAccountSnapshotRequestV1 {
  eventId?: string;
  platform: DesktopValidContactPlatformV1;
  instanceId?: string;
  accountUid?: string;
  phone?: string;
  displayName?: string;
  username?: string;
  avatarUrl?: string;
  onlineStatus?: 'online' | 'offline' | 'unknown';
  capturedAt?: string;
}

export type DesktopValidContactRuntimeContactEventTypeV1 =
  | 'snapshot_contact_seen'
  | 'new_contact_observed';

export interface DesktopValidContactRuntimeContactSyncRecordV1 {
  eventType?: DesktopValidContactRuntimeContactEventTypeV1;
  contactUid: string;
  contactId?: string;
  username?: string;
  kind?: string;
  phone?: string;
  displayName?: string;
  remarkName?: string;
  avatarUrl?: string;
  isDeleted?: boolean;
  payloadHash?: string;
  institutionId?: string;
  teamId?: string;
  memberId?: string;
  firstSeenAt?: string;
  occurredAt?: string;
  lastSeenAt: string;
  timeSource?: 'client_first_seen' | 'client_observed' | 'server_received_fallback';
}

export interface DesktopValidContactRuntimeContactSyncEventsRequestV1 {
  eventId: string;
  eventType?: DesktopValidContactRuntimeContactEventTypeV1;
  platform: DesktopValidContactPlatformV1;
  platformAccountId: string;
  contacts: DesktopValidContactRuntimeContactSyncRecordV1[];
}

export interface DesktopValidContactRuntimeContactSyncEventsResponseV1 {
  processed: boolean;
  eventType?: DesktopValidContactRuntimeContactEventTypeV1;
}

export interface DesktopValidContactBindableTicketV1 {
  id: string;
  ticketNo: string;
  name: string;
  remark?: string;
  platform: DesktopValidContactPlatformV1;
  status: DesktopValidContactTicketStatusV1;
  ownerTeamId?: string;
  ownerTeamName?: string;
  includeChildTeams?: boolean;
  teamScopeSource?: string;
  effectiveScope: DesktopValidContactEffectiveScopeV1;
  validityWindowDays: number;
  expiresAt?: string;
  summary: DesktopValidContactTicketSummaryV1;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  bindingStatus: DesktopValidContactBindingStatusV1;
  currentAccountBindingId?: string;
  bindingCount?: number;
  bindingStats?: DesktopValidContactAccountStatsV1;
  canBind: boolean;
  disabledReason?: string;
}

export interface DesktopValidContactBindableTicketListRequestV1 {
  platform: DesktopValidContactPlatformV1;
  platformAccountId?: string;
  lifecycle?: 'realtime' | 'history';
  page?: number;
  pageSize?: number;
}

export interface DesktopValidContactBindableTicketListResponseV1 {
  items: DesktopValidContactBindableTicketV1[];
  page: number;
  pageSize: number;
  total: number;
}

export interface DesktopValidContactPlatformAccountCandidateV1 {
  platformAccountId: string;
  platform: DesktopValidContactPlatformV1;
  platformAccountUid?: string;
  displayName: string;
  avatarUrl?: string;
  publicHandle?: string;
  publicHandleType?: 'phone' | 'username' | 'deeplink' | 'unknown';
  addUrl?: string;
  addable: boolean;
  bindable: boolean;
  unavailableReason?: string;
  existingBindingId?: string;
  conflictTicketId?: string;
  conflictTicketNo?: string;
  conflictTicketName?: string;
  conflictEmployeeId?: string;
  conflictEmployeeName?: string;
  onlineStatus: 'online' | 'offline' | 'unknown';
  lastOnlineAt?: string;
  teamId?: string;
  teamName?: string;
  employeeId?: string;
  employeeName?: string;
}

export interface DesktopValidContactPlatformAccountCandidateListRequestV1 {
  platform: DesktopValidContactPlatformV1;
  ticketId?: string;
  keyword?: string;
  onlineOnly?: boolean;
  addableOnly?: boolean;
  currentUserOnly?: boolean;
  page?: number;
  pageSize?: number;
}

export interface DesktopValidContactPlatformAccountCandidateListResponseV1 {
  items: DesktopValidContactPlatformAccountCandidateV1[];
  page: number;
  pageSize: number;
  total: number;
}

export interface DesktopValidContactBindSelectedPlatformAccountRequestV1 {
  ticketId: string;
  platform: DesktopValidContactPlatformV1;
  platformAccountId: string;
}

export type DesktopValidContactBindCurrentPlatformAccountRequestV1 = DesktopValidContactBindSelectedPlatformAccountRequestV1;

export interface DesktopValidContactPatchAccountBindingRequestV1 {
  ticketId: string;
  bindingId: string;
  status?: 'enabled' | 'disabled';
  targetCount?: number;
}

export interface DesktopValidContactPatchAccountBindingSnapshotRequestV1 {
  ticketId: string;
  bindingId: string;
  status: DesktopValidContactBindingSnapshotStatusV1;
  errorMessage?: string;
}

export interface DesktopValidContactDeleteAccountBindingRequestV1 {
  ticketId: string;
  bindingId: string;
}

export interface DesktopValidContactDeleteAccountBindingResponseV1 {
  deleted: boolean;
}

export interface DesktopValidContactAccountBindingV1 {
  id?: string;
  platform: DesktopValidContactPlatformV1;
  platformAccountId: string;
  displayName?: string;
  username?: string;
  publicHandle?: string;
  publicHandleType?: 'phone' | 'username' | 'deeplink' | 'unknown';
  employeeId?: string;
  employeeName?: string;
  teamId?: string;
  teamName?: string;
  status?: 'enabled' | 'disabled';
  onlineStatus?: 'online' | 'offline' | 'unknown';
  lastOnlineAt?: string;
  targetCount?: number;
  targetProgress?: number;
  targetReached?: boolean;
  targetReachedAt?: string;
  snapshotStatus?: DesktopValidContactBindingSnapshotStatusV1;
  snapshotStartedAt?: string;
  snapshotReadyAt?: string;
  snapshotFailedAt?: string;
  snapshotError?: string;
  countingEnabledAt?: string;
  canUnbind?: boolean;
  unbindReason?: string;
  stats?: DesktopValidContactAccountStatsV1;
}

export interface DesktopValidContactAccountBindingListResponseV1 {
  items: DesktopValidContactAccountBindingV1[];
}
