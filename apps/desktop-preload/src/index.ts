import { contextBridge, ipcRenderer } from 'electron';
import { GENERATED_APP_VERSION } from './generated-app-version';
import type {
  ConversationArchiveQueryAssetUploadQueueInputV1,
  DesktopUiLocale,
  ConversationArchiveQueryAssetUploadQueueResultV1,
  ConversationArchiveQueryConversationContextInputV1,
  ConversationArchiveQueryConversationContextResultV1,
  ConversationArchiveOpenConversationQueryInputV1,
  ConversationArchiveOpenConversationResultV1,
  ConversationTranslationPreviewLanguageSelectionRequestV1,
  ConversationTranslationPreviewLanguageSelectionResultV1,
  ConversationTranslationPreviewContextRequestV1,
  ConversationTranslationPreviewContextV1,
  ConversationTranslationPreviewProviderSelectionRequestV1,
  ConversationTranslationPreviewProviderSelectionResultV1,
  ContactConversationListLookupV1,
  CreateContactProfileRequestV1,
  ContactProfileAccountV1,
  ContactProfileAccountSnapshotV1,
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
  AnnouncementLocaleV1,
  AnnouncementOpenSourceV1,
  ClientAnnouncementSnapshotV1,
  ClientAnnouncementV1,
  DefaultTranslationChannelV1,
  DesktopAppUpdatePackageV1,
  DesktopAppUpdateStateV1,
  DesktopSupportAddMessageRequestV1,
  DesktopDuplicateFanApplyDecisionRequestV1,
  DesktopDuplicateFanApplyDecisionResponseV1,
  DesktopDuplicateFanBatchCheckRequestV1,
  DesktopDuplicateFanBatchCheckResponseV1,
  DesktopDuplicateFanCheckRequestV1,
  DesktopDuplicateFanCheckResponseV1,
  DesktopDuplicateFanWorkbenchBatchDetailV1,
  DesktopDuplicateFanWorkbenchImportRequestV1,
  DesktopDuplicateFanWorkbenchRestoreBatchRequestV1,
  DesktopDuplicateFanWorkbenchRunRequestV1,
  DesktopDuplicateFanWorkbenchSnapshotV1,
  DesktopValidContactAccountBindingListResponseV1,
  DesktopValidContactAccountBindingV1,
  DesktopValidContactAddedContactListRequestV1,
  DesktopValidContactAddedContactListResponseV1,
  DesktopValidContactPlatformV1,
  DesktopValidContactBindableTicketListRequestV1,
  DesktopValidContactBindableTicketListResponseV1,
  DesktopValidContactTicketStatsTreeResponseV1,
  DesktopValidContactPlatformAccountCandidateListRequestV1,
  DesktopValidContactPlatformAccountCandidateListResponseV1,
  DesktopValidContactBindSelectedPlatformAccountRequestV1,
  DesktopValidContactDeleteAccountBindingRequestV1,
  DesktopValidContactDeleteAccountBindingResponseV1,
  DesktopValidContactPatchAccountBindingRequestV1,
  DesktopValidContactPatchAccountBindingSnapshotRequestV1,
  DesktopSupportAttachmentPreviewV1,
  Kt4InvitationAcceptRequestV1,
  Kt4InvitationAcceptResultV1,
  Kt4InvitationVerifyRequestV1,
  Kt4InvitationVerifyResultV1,
  DesktopSupportCreateFeedbackInputV1,
  DesktopSupportLocalAttachmentInputV1,
  DesktopSupportTicketDetailV1,
  DesktopSupportTicketListResultV1,
  DebugSessionV1,
  DesktopConsumptionModePolicyV1,
  DesktopTranslationDailyUsageRequestV1,
  DesktopTranslationDailyUsageResultV1,
  DesktopPlatformPortDialogPayloadV1,
  DesktopPlatformPortDialogResultV1,
  DesktopPlatformPortDialogSubmitArgsV1,
  Kt4ConsumptionModeCodeV1,
  NetworkLogEntryV1,
  NetworkLogSnapshotV1,
  PatchContactProfileRequestV1,
  PatchContactTagsRequestV1,
  PluginAuthStateV1,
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
  RegistryResolveRequestV1,
  RegistryResolveResponseV1,
  LocalTranslationPreviewRequestV1,
  LocalTranslationPreviewResultV1,
  UpdateQuickPhraseCategoryRequestV1,
  UpdateQuickPhraseRequestV1,
  UpdateContactProfileResponseV1
} from '@kt4/contracts';
import type {
  HostPluginObservedIdentitySnapshot,
  HostPluginObservedInputReadySnapshot,
  HostPluginObservedSignalSnapshot,
  HostPluginResolutionSnapshot,
  HostRuntimeSnapshot
} from '@kt4/host-core';
import type {
  DesktopAuthSnapshotV1,
  DesktopLoginPreferenceV1,
  DesktopRememberedLoginInfoV1,
  DesktopBusinessDnsModeV1,
  DesktopBusinessDnsProviderIdV1,
  DesktopLocalPersistenceSnapshotV1,
  DesktopLoginDiagnosticsV1,
  DesktopNetworkEgressProbeV1,
  DesktopQuickPhraseCustomerSendStateListRequestV1,
  DesktopQuickPhraseCustomerSendStateUpsertRequestV1,
  DesktopQuickPhraseCustomerSendStateV1,
  DesktopGpuAccelerationSnapshotV1,
  DesktopRuntimePerformanceSnapshotV1,
  DesktopWorkspaceStatusBarRuntimeSnapshotV1,
  DesktopPlatformInstanceStatusV1,
  DesktopSocialProxyProtocolV1,
  DesktopTeamCreateRequestV1,
  DesktopTeamDetailV1,
  DesktopTeamMemberAddRequestV1,
  DesktopTeamMemberV1,
  DesktopTeamOverviewV1,
  DesktopTeamRoleV1,
  DesktopTeamSummaryV1,
  RuntimeAIComposerAssistAvailabilityRequestV1,
  RuntimeAIComposerAssistAvailabilityResultV1,
  RuntimeAIComposerAssistRequestV1,
  RuntimeAIComposerAssistResultV1,
  RuntimeAIMessageDisplayRetranslateAvailabilityRequestV1,
  RuntimeAIMessageDisplayRetranslateAvailabilityResultV1,
  RuntimeAIMessageDisplayRetranslateRequestV1,
  RuntimeAIMessageDisplayRetranslateResultV1,
  RuntimeConversationListDecorationsResultV1,
  RuntimeContactProfilePanelLoadRequestV1,
  RuntimeContactProfilePanelLoadResultV1,
  RuntimeContactProfilePanelSaveRequestV1,
  RuntimeContactProfilePanelSaveResultV1,
  RuntimeBridgeLogSignalV1,
  RuntimeBridgeTargetMetaV1,
  RuntimeComposerTextInjectionResultV1,
  RuntimeCurrentConversationDecorationChangedPayloadV1,
  RuntimeExternalLinkOpenResultV1,
  RuntimeInjectionSignalTypeV1,
  RuntimePlatformVisualReadyPayloadV1,
  WhatsAppDuplicateFanDetailWindowPayloadV1,
  RuntimeMessageDisplayTranslationResolveRequestV1,
  RuntimeMessageDisplayTranslationResolveResultV1,
  RuntimeOutgoingPrepareRequestV1,
  RuntimeOutgoingPrepareResultV1,
  RuntimeSendGateResultV1
} from '@kt4/contracts';

type DesktopConsumptionModeSwitchResult = {
  status: 'ok' | 'policy-saved-entitlement-refresh-failed';
  policy: DesktopConsumptionModePolicyV1;
  entitlement: NonNullable<HostRuntimeSnapshot['entitlement']>;
  runtimeSummary: HostRuntimeSnapshot;
  error?: string;
};

type DesktopWindowTheme = 'light' | 'dark';
type DesktopProxySettingsWindowPanel = 'login-proxy' | 'proxy' | 'business-dns';
type DesktopLoginProxyConfig = {
  enabled: boolean;
  protocol: 'http' | 'https' | 'socks5';
  host: string;
  port: string;
  username: string;
  password: string;
};
type DesktopConfirmWindowKind = 'logout-and-quit' | 'quit-client' | 'delete-platform-instance';
type DesktopConfirmWindowTone = 'danger' | 'default';

export interface DesktopConfirmWindowPayload {
  kind: DesktopConfirmWindowKind;
  locale: DesktopUiLocale;
  theme?: DesktopWindowTheme;
  tone: DesktopConfirmWindowTone;
  nonce?: number;
}

export interface DesktopConfirmWindowResult {
  confirmed: boolean;
  action?: 'confirm' | 'cancel' | 'closed';
}

export type AccountMenuWindowAction = 'change-password' | 'logout';

export interface AccountMenuWindowPayload {
  locale: DesktopUiLocale;
  theme?: DesktopWindowTheme;
  labels: {
    changePassword: string;
    logout: string;
  };
  username?: string | null;
  nonce?: number;
}

export interface PrivacyGuardWindowPayload {
  locale: DesktopUiLocale;
  theme?: DesktopWindowTheme;
  username?: string | null;
  lockedAt?: string | null;
  reason?: 'manual' | 'startup_restore' | null;
  labels: {
    title: string;
    subtitle: string;
    password: string;
    unlock: string;
    unlocking: string;
    logout: string;
    minimize: string;
    passwordRequired: string;
    invalidPassword: string;
    unlockFailed: string;
  };
  nonce?: number;
}

export interface PrivacyGuardUnlockResult {
  ok: boolean;
  error?: string;
}

export interface QuickPhraseEditWindowPayload {
  mode?: 'create' | 'edit';
  phrase?: QuickPhraseV1 | null;
  locale: DesktopUiLocale;
  theme?: DesktopWindowTheme;
  platform?: string | null;
  defaultReplyType?: QuickPhraseReplyTypeV1;
  defaultCategoryId?: string;
  defaultTags?: string[];
  defaultPlatformScope?: string[];
  nonce?: number;
}

export interface PlatformAutoRestorePromptAccountPayload {
  platform: string;
  platformLabel: string;
  instanceId: string;
  title: string;
  subtitle?: string | null;
  avatarUrl?: string | null;
  avatarLetters?: string | null;
  avatarColor?: string | null;
}

export interface PlatformAutoRestorePromptWindowPayload {
  locale: DesktopUiLocale;
  theme?: DesktopWindowTheme;
  accounts: PlatformAutoRestorePromptAccountPayload[];
  keepAliveRecommendationCount?: number | null;
  performanceAssessmentAvailable?: boolean;
  nonce?: number;
}

export type PlatformAutoRestorePromptAction = 'restore' | 'later' | 'closed';

export interface PlatformAutoRestorePromptWindowResult {
  action: PlatformAutoRestorePromptAction;
  selectedInstanceIds?: string[];
  completedInPrompt?: boolean;
  successCount?: number;
  failedCount?: number;
  skippedCount?: number;
  unconfirmedCount?: number;
}

export type PlatformAutoRestoreTaskStatus =
  | 'waiting'
  | 'creating'
  | 'loading'
  | 'checking'
  | 'ready'
  | 'unconfirmed'
  | 'failed'
  | 'skipped';

export interface PlatformAutoRestoreTaskSnapshot extends PlatformAutoRestorePromptAccountPayload {
  status: PlatformAutoRestoreTaskStatus;
  progress: number;
  message?: string;
  startedAt?: string;
  completedAt?: string;
  updatedAt: string;
}

export interface PlatformAutoRestoreSnapshot {
  runId: number;
  running: boolean;
  accounts: PlatformAutoRestoreTaskSnapshot[];
  selectedInstanceIds: string[];
  totalCount: number;
  completedCount: number;
  successCount: number;
  failedCount: number;
  skippedCount: number;
  unconfirmedCount: number;
  progress: number;
  startedAt: string;
  completedAt?: string;
  updatedAt: string;
}

export type PlatformAutoRestoreReadinessStatus = PlatformAutoRestoreTaskStatus | 'pending';
export type PlatformAutoRestoreReadinessSource =
  | 'prompt'
  | 'auto_restore'
  | 'browser_view'
  | 'visual_ready'
  | 'runtime_summary';

export interface PlatformAutoRestoreReadinessAccountSnapshot {
  platform: string;
  instanceId: string;
  status: PlatformAutoRestoreReadinessStatus;
  progress: number;
  message?: string;
  source: PlatformAutoRestoreReadinessSource;
  updatedAt: string;
}

export interface PlatformAutoRestoreReadinessSnapshot {
  accounts: PlatformAutoRestoreReadinessAccountSnapshot[];
  updatedAt: string;
  clearAll?: boolean;
  clearedInstanceIds?: string[];
}

export interface PlatformAutoRestoreStartRequest {
  accounts?: PlatformAutoRestorePromptAccountPayload[] | null;
  selectedInstanceIds?: string[] | null;
}

export interface DesktopAuthSessionExpiredPayload {
  reason: string;
  source: string;
  occurredAt: string;
  userId?: string | null;
  message?: string;
}

export type DesktopStartupPhase =
  | 'starting'
  | 'security-checking'
  | 'restoring-auth'
  | 'loading-local-data'
  | 'opening-login'
  | 'opening-workspace'
  | 'failed';

export type DesktopStartupSecurityCheckStatus = 'pending' | 'running' | 'passed' | 'warning' | 'unknown' | 'failed';
export type DesktopStartupSecurityRiskLevel = 'none' | 'warning' | 'high' | 'blocking';

export interface DesktopStartupSecurityCheckSnapshot {
  id: string;
  label: string;
  status: DesktopStartupSecurityCheckStatus;
  riskLevel: DesktopStartupSecurityRiskLevel;
  message?: string | null;
  detail?: string | null;
  durationMs?: number;
}

export interface DesktopStartupStatusPayload {
  phase: DesktopStartupPhase;
  message?: string | null;
  target?: 'unknown' | 'login' | 'workspace' | 'failed';
  updatedAt: string;
  error?: string | null;
  securityChecks?: DesktopStartupSecurityCheckSnapshot[];
  securitySummary?: {
    status: 'running' | 'passed' | 'warning' | 'blocked';
    blockingCount: number;
    warningCount: number;
  } | null;
  securityConfirmationRequired?: boolean;
  securityAutoContinueAt?: string | null;
}

interface ContactProfileCachedMatchRequest {
  accountId: string;
  peerId?: string;
  conversationId?: string;
  title?: string;
}

interface ContactProfileCachedMatchResponse {
  matched: ContactProfileListItemV1 | null;
  detail: ContactProfileDetailV1 | null;
  cachedAt?: string;
}

export interface DesktopContactProfileObservedConversation {
  conversationId: string;
  peerId: string;
  title: string;
  kind: 'user' | 'group' | 'channel' | 'bot' | 'community' | 'broadcast';
  avatarUrl?: string;
  avatarInitials?: string;
  avatarColor?: string;
  unreadCount?: number;
  pinned?: boolean;
}

export interface DesktopContactProfileFocusRequest {
  platform: 'telegram' | 'whatsapp';
  instanceId: string;
  matchedContactId?: string | null;
  source: 'conversation-list-edit-button';
  conversation: DesktopContactProfileObservedConversation;
}

export interface DesktopCurrentConversationDecorationChangedPayload
  extends RuntimeCurrentConversationDecorationChangedPayloadV1 {
  platform: 'telegram' | 'whatsapp';
  instanceId: string;
  viewId?: string;
  occurredAt?: string;
}

export interface DesktopPlatformVisualReadyPayload extends RuntimePlatformVisualReadyPayloadV1 {
  platform: 'telegram' | 'whatsapp';
  instanceId: string;
  viewId?: string;
  occurredAt?: string;
}

export interface DesktopPlatformUnreadCountChangedPayload {
  platform: string;
  instanceId: string;
  unreadCount: number;
  previousUnreadCount?: number;
  occurredAt: string;
  source?: 'runtime-state';
}

export interface DesktopPlatformObservedStateChangedPayload {
  platform: string;
  instanceId: string;
  changedFields: string[];
  observed: {
    authState?: PluginAuthStateV1;
    isReady?: boolean;
    inputReady?: HostPluginObservedInputReadySnapshot;
    identity?: HostPluginObservedIdentitySnapshot;
    directChatReady?: boolean;
    authObservation?: HostPluginObservedSignalSnapshot;
    inputObservation?: HostPluginObservedSignalSnapshot;
    updatedAt?: string;
  };
  occurredAt: string;
  source?: 'runtime-state';
}

export interface DesktopContactProfileRefreshRequest {
  platform: 'telegram' | 'whatsapp';
  instanceId: string;
  contactId?: string | null;
  reason: 'translation-preview-language' | 'contact-profile-panel-save';
  conversation?: DesktopContactProfileObservedConversation | null;
}

export interface DesktopConversationArchiveSnapshot {
  status: 'idle' | 'ready' | 'failed';
  backend: 'sqlite';
  storageVersion: number;
  schemaVersion: number;
  userDataPath: string;
  storageRootPath: string;
  relativePath: string;
  databasePath: string | null;
  assetStagingPath: string | null;
  userId?: string | null;
  lastError?: string | null;
  counts: {
    threadCount: number;
    messageEventCount: number;
    currentMessageCount: number;
    translationCount: number;
    assetCount: number;
    messageAssetCount: number;
    analysisSnapshotCount: number;
  };
  assetUploadSummary: {
    pendingCaptureCount: number;
    pendingUploadCount: number;
    uploadedCount: number;
    failedCount: number;
  };
  lastAppend?: {
    platform: string;
    accountId: string;
    conversationId: string;
    eventType: string;
    messageId?: string | null;
    clientMessageId?: string | null;
    occurredAt: string;
    appendedAt: string;
  } | null;
  lastOpenConversation?: {
    platform: string;
    accountId: string;
    conversationId: string;
    targetLang: string;
    mode: string;
    recentMessageCount: number;
    historicalTranslationCount: number;
    reusableTranslationCount: number;
    gapFillRequestCount: number;
    openedAt: string;
  } | null;
  translationReuse: {
    reusableTranslationCacheSize: number;
    gapFillInFlightCount: number;
    lastHydration:
      | {
          platform: string;
          accountId: string;
          conversationId: string;
          targetLang: string;
          mode: string;
          recentMessageCount: number;
          itemCount: number;
          archivedTranslationCount: number;
          messageLatestTranslationCount: number;
          gapFillRequestCount: number;
          hydratedAt: string;
          lastError?: string | null;
        }
      | null;
  };
}

export interface DesktopConversationAssetRuntimeSnapshot {
  status: 'idle' | 'ready' | 'failed';
  pendingCount: number;
  retryableFailureCount: number;
  permanentFailureCount: number;
  lastError?: string | null;
  records: Array<{
    assetLocalId: string;
    conversationId?: string | null;
    messageId?: string | null;
    kind: string | null;
    mimeType: string | null;
    fileName: string | null;
    sizeBytes: number | null;
    sha256: string | null;
    sourceUrl: string | null;
    uploadState: {
      assetLocalId: string;
      status: string;
      retryCount: number;
      localStagingPath: string | null;
      uploadAuthorizationId: string | null;
      uploadAuthorizationExpiresAt: string | null;
      uploadAuthorizationConsumedAt: string | null;
      objectKey: string | null;
      assetServiceAssetId: string | null;
      previousStatus: string | null;
      lastTransitionAt: string | null;
      lastError: string | null;
    };
  }>;
}

export interface DesktopConversationAssetProcessingSnapshot {
  status: 'idle' | 'ready' | 'blocked';
  actionableCounts: {
    captureLocallyCount: number;
    requestUploadAuthorizationCount: number;
    uploadObjectStorageCount: number;
    registerAssetServiceCount: number;
    retryCount: number;
  };
  nextItem: {
    assetLocalId: string;
    platform?: string | null;
    instanceId?: string | null;
    accountId?: string | null;
    conversationId?: string | null;
    messageId?: string | null;
    action: 'capture_locally' | 'request_upload_authorization' | 'upload_object_storage' | 'register_asset_service' | 'retry' | 'none';
    reason: string;
    retryCount: number;
    status: string;
    plannedLocalStagingPath?: string | null;
    plannedLocalStagingRelativePath?: string | null;
    localStagingPath?: string | null;
    localStagingExists?: boolean;
    captureSourceKind?: 'none' | 'file' | 'data_url' | null;
    captureCapable?: boolean;
  } | null;
  items: Array<{
    assetLocalId: string;
    platform?: string | null;
    instanceId?: string | null;
    accountId?: string | null;
    conversationId?: string | null;
    messageId?: string | null;
    action: 'capture_locally' | 'request_upload_authorization' | 'upload_object_storage' | 'register_asset_service' | 'retry' | 'none';
    reason: string;
    retryCount: number;
    status: string;
    plannedLocalStagingPath?: string | null;
    plannedLocalStagingRelativePath?: string | null;
    localStagingPath?: string | null;
    localStagingExists?: boolean;
    captureSourceKind?: 'none' | 'file' | 'data_url' | null;
    captureCapable?: boolean;
  }>;
  uploadPreparation?: {
    input: {
      limit: number;
    };
    summary: {
      itemCount: number;
      readyCount: number;
      missingLocalFileCount: number;
      missingIdentityCount: number;
    };
    items: Array<{
      assetLocalId: string;
      platform: string;
      instanceId: string;
      accountId: string;
      conversationId: string;
      messageId?: string | null;
      kind: string;
      mimeType?: string | null;
      fileName?: string | null;
      sizeBytes?: number | null;
      sha256?: string | null;
      sourceUrl?: string | null;
      localStagingPath?: string | null;
      assetServiceAssetId?: string | null;
      objectKey?: string | null;
      downloadUrlSnapshot?: string | null;
      uploadStatus: 'pending_capture' | 'pending_upload' | 'uploaded' | 'failed';
      processingStatus?: string | null;
      processingAction?: 'capture_locally' | 'request_upload_authorization' | 'upload_object_storage' | 'register_asset_service' | 'retry' | 'none' | null;
      processingReason?: string | null;
      localStagingExists?: boolean;
      captureSourceKind?: 'none' | 'file' | 'data_url' | null;
      captureCapable?: boolean | null;
      localFileSizeBytes?: number | null;
      readyForAuthorization: boolean;
      authorizationBlockingReason?: string | null;
      authorizationMaterial: {
        assetLocalId: string;
        platform: string;
        instanceId: string;
        accountId: string;
        conversationId: string;
        messageId?: string | null;
        kind: string;
        mimeType?: string | null;
        fileName?: string | null;
        sizeBytes?: number | null;
        sha256?: string | null;
        localStagingPath: string;
        localFileSizeBytes: number;
      } | null;
      createdAt: string;
      uploadedAt?: string | null;
    }>;
  };
  objectUploadPreparation?: {
    input: {
      limit: number;
    };
    summary: {
      itemCount: number;
      readyCount: number;
      missingAuthorizationCount: number;
      missingLocalFileCount: number;
      inProgressCount: number;
    };
    items: Array<{
      assetLocalId: string;
      platform: string;
      instanceId: string;
      accountId: string;
      conversationId: string;
      messageId?: string | null;
      kind: string;
      mimeType?: string | null;
      fileName?: string | null;
      sizeBytes?: number | null;
      sha256?: string | null;
      sourceUrl?: string | null;
      localStagingPath?: string | null;
      assetServiceAssetId?: string | null;
      objectKey?: string | null;
      downloadUrlSnapshot?: string | null;
      uploadStatus: 'pending_capture' | 'pending_upload' | 'uploaded' | 'failed';
      processingStatus?: string | null;
      processingAction?: 'capture_locally' | 'request_upload_authorization' | 'upload_object_storage' | 'register_asset_service' | 'retry' | 'none' | null;
      processingReason?: string | null;
      localStagingExists?: boolean;
      captureSourceKind?: 'none' | 'file' | 'data_url' | null;
      captureCapable?: boolean | null;
      uploadAuthorizationId?: string | null;
      uploadAuthorizationExpiresAt?: string | null;
      uploadAuthorizationConsumedAt?: string | null;
      objectUploadReady: boolean;
      objectUploadBlockingReason?: string | null;
      objectUploadMaterial: {
        assetLocalId: string;
        platform: string;
        instanceId: string;
        accountId: string;
        conversationId: string;
        messageId?: string | null;
        kind: string;
        mimeType?: string | null;
        fileName?: string | null;
        sizeBytes?: number | null;
        sha256?: string | null;
        localStagingPath: string;
        uploadAuthorizationId: string;
        uploadAuthorizationExpiresAt?: string | null;
      } | null;
      createdAt: string;
      uploadedAt?: string | null;
    }>;
  };
  registrationPreparation?: {
    input: {
      limit: number;
    };
    summary: {
      itemCount: number;
      readyCount: number;
      missingObjectKeyCount: number;
      missingIdentityCount: number;
    };
    items: Array<{
      assetLocalId: string;
      platform: string;
      instanceId: string;
      accountId: string;
      conversationId: string;
      messageId?: string | null;
      kind: string;
      mimeType?: string | null;
      fileName?: string | null;
      sizeBytes?: number | null;
      sha256?: string | null;
      sourceUrl?: string | null;
      localStagingPath?: string | null;
      assetServiceAssetId?: string | null;
      objectKey?: string | null;
      downloadUrlSnapshot?: string | null;
      uploadStatus: 'pending_capture' | 'pending_upload' | 'uploaded' | 'failed';
      processingStatus?: string | null;
      processingAction?: 'capture_locally' | 'request_upload_authorization' | 'upload_object_storage' | 'register_asset_service' | 'retry' | 'none' | null;
      processingReason?: string | null;
      localStagingExists?: boolean;
      captureSourceKind?: 'none' | 'file' | 'data_url' | null;
      captureCapable?: boolean | null;
      registrationReady: boolean;
      registrationBlockingReason?: string | null;
      registrationMaterial: {
        assetLocalId: string;
        platform: string;
        instanceId: string;
        accountId: string;
        conversationId: string;
        messageId?: string | null;
        kind: string;
        mimeType?: string | null;
        fileName?: string | null;
        sizeBytes?: number | null;
        sha256?: string | null;
        localStagingPath?: string | null;
        objectKey: string;
      } | null;
      createdAt: string;
      uploadedAt?: string | null;
    }>;
  };
  executionPlan?: {
    status: 'idle' | 'ready' | 'blocked';
    totalActionableCount: number;
    nextAction: 'capture_locally' | 'request_upload_authorization' | 'upload_object_storage' | 'register_asset_service' | 'retry' | 'none';
    stages: Array<{
      action: 'capture_locally' | 'request_upload_authorization' | 'upload_object_storage' | 'register_asset_service' | 'retry' | 'none';
      pendingCount: number;
      readyCount: number;
      blockedCount: number;
    }>;
  };
  lastReconcile?: {
    at: string;
    invalidatedCount: number;
    invalidatedAssetLocalIds: string[];
    expiredCount: number;
    expiredAssetLocalIds: string[];
    retriedCount: number;
    retriedAssetLocalIds: string[];
    preparedCount: number;
    preparedAssetLocalIds: string[];
    capturedCount: number;
    capturedAssetLocalIds: string[];
    advancedCount: number;
    advancedAssetLocalIds: string[];
    authorizedCount: number;
    authorizedAssetLocalIds: string[];
    objectUploadedCount: number;
    objectUploadedAssetLocalIds: string[];
    registeredCount: number;
    registeredAssetLocalIds: string[];
  } | null;
}

export interface DesktopConversationAssetUploadTransition {
  type:
    | 'start-local-staging'
    | 'complete-local-staging'
    | 'issue-upload-authorization'
    | 'begin-object-storage-upload'
    | 'complete-object-storage-upload'
    | 'begin-asset-service-registration'
    | 'complete-asset-service-registration'
    | 'mark-retryable-failure'
    | 'mark-permanent-failure'
    | 'retry';
  at?: string;
  error?: string;
  localStagingPath?: string;
  uploadSessionId?: string;
  authorizationId?: string;
  authorizationExpiresAt?: string;
  objectKey?: string;
  assetServiceAssetId?: string;
}

export interface DesktopWorkspaceRuntimeProbeResult {
  status: 'ok' | 'missing-handle' | 'unavailable' | 'unsupported-platform' | 'failed';
  platform: string;
  instanceId: string;
  url?: string | null;
  runtime?: unknown;
  outgoingSend?: unknown;
  error?: string;
}

export interface DesktopWorkspaceRuntimeReinjectResult {
  status: 'ok' | 'missing-handle' | 'unavailable' | 'unsupported-platform' | 'failed';
  platform: string;
  instanceId: string;
  url?: string | null;
  error?: string;
}

export interface DesktopRiskMirrorBackfillRequest {
  userId?: string | null;
  startedAt?: string | null;
  endedAt?: string | null;
  includePrivate?: boolean | null;
  pageSize?: number | null;
  runId?: string | null;
  triggerSource?: string | null;
  flush?: boolean | null;
}

export interface DesktopRiskMirrorBackfillResult {
  run: unknown;
  pages: number;
  flushed: boolean;
}

export interface DesktopUiLanguageMessagesSnapshot {
  locale: DesktopUiLocale;
  version?: string;
  hash?: string;
  messageCount: number;
  publishedAt?: string;
  fallbackLocale?: string;
  messages: Record<string, string>;
  source: 'local' | 'cache' | 'remote';
}

export interface DesktopClipboardCopyTextRequest {
  text: string;
  source?: string;
  occurredAt?: string;
}

export interface DesktopClipboardCopyTextResult {
  ok: boolean;
  copiedCharCount: number;
  error?: string;
}

export interface DesktopBridgeApi {
  version: string;
  ping(): string;
  copyTextToClipboard(args: DesktopClipboardCopyTextRequest): Promise<DesktopClipboardCopyTextResult>;
  getStartupStatus(): Promise<DesktopStartupStatusPayload>;
  retryStartup(): Promise<void>;
  continueStartupSecurityWarning(): Promise<void>;
  pauseStartupSecurityAutoContinue(): Promise<void>;
  exitStartup(): Promise<void>;
  onStartupStatusChanged(listener: (status: DesktopStartupStatusPayload) => void): () => void;
  onAuthSessionExpired(listener: (payload: DesktopAuthSessionExpiredPayload) => void): () => void;
  getAuthSnapshot(): Promise<DesktopAuthSnapshotV1>;
  getLoginPreference(): Promise<DesktopLoginPreferenceV1>;
  setLoginPreference(args: { rememberLoginInfo?: boolean; autoLogin?: boolean }): Promise<DesktopLoginPreferenceV1>;
  getRememberedLoginInfo(): Promise<DesktopRememberedLoginInfoV1 | null>;
  clearRememberedLoginInfo(): Promise<DesktopLoginPreferenceV1>;
  setUiLocale(args: { locale: DesktopUiLocale }): Promise<{ locale: DesktopUiLocale; appTitle: string }>;
  getUiLanguageMessages(args: { locale: DesktopUiLocale }): Promise<DesktopUiLanguageMessagesSnapshot>;
  getLoginDiagnostics(): Promise<DesktopLoginDiagnosticsV1>;
  getRuntimePerformanceSnapshot(): Promise<DesktopRuntimePerformanceSnapshotV1>;
  getGpuAccelerationSnapshot(): Promise<DesktopGpuAccelerationSnapshotV1>;
  restartWithCdpDiagnostics(): Promise<void>;
  getWorkspaceStatusBarRuntimeSnapshot(): Promise<DesktopWorkspaceStatusBarRuntimeSnapshotV1>;
  getTranslationDailyUsage(args?: DesktopTranslationDailyUsageRequestV1): Promise<DesktopTranslationDailyUsageResultV1>;
  login(args: { username: string; password: string; rememberLoginInfo?: boolean }): Promise<DesktopAuthSnapshotV1>;
  switchActiveContext(args: { contextId: string }): Promise<DesktopAuthSnapshotV1>;
  verifyRegisterInvitation(args: Kt4InvitationVerifyRequestV1): Promise<Kt4InvitationVerifyResultV1>;
  registerAccount(args: Kt4InvitationAcceptRequestV1): Promise<Kt4InvitationAcceptResultV1>;
  changePassword(args: { currentPassword: string; newPassword: string; confirmPassword: string }): Promise<void>;
  logout(): Promise<DesktopAuthSnapshotV1>;
  requestLogoutAndQuit(args?: { locale?: DesktopUiLocale; theme?: DesktopWindowTheme }): Promise<void>;
  forceLogout(args?: { reason?: string }): Promise<DesktopAuthSnapshotV1>;
  getMyConsumptionModePolicy(): Promise<DesktopConsumptionModePolicyV1 | null>;
  applyAutoConsumptionMode(args: {
    selectedMode?: Kt4ConsumptionModeCodeV1 | null;
  }): Promise<DesktopConsumptionModePolicyV1 | null>;
  switchMyConsumptionMode(args: {
    selectedMode: Kt4ConsumptionModeCodeV1;
  }): Promise<DesktopConsumptionModeSwitchResult>;
  listMyTeams(): Promise<DesktopTeamSummaryV1[]>;
  getMyTeamOverview(): Promise<DesktopTeamOverviewV1>;
  getMyTeamMembershipOverview(): Promise<DesktopTeamOverviewV1>;
  createMyTeam(args: DesktopTeamCreateRequestV1): Promise<DesktopTeamDetailV1>;
  getMyTeamDetail(args: { teamId: string }): Promise<DesktopTeamDetailV1>;
  listMyTeamMembers(args: { teamId: string }): Promise<DesktopTeamMemberV1[]>;
  addMyTeamMember(args: DesktopTeamMemberAddRequestV1): Promise<DesktopTeamMemberV1>;
  setMyTeamMemberRole(args: { teamId: string; userId: string; role: DesktopTeamRoleV1 }): Promise<DesktopTeamMemberV1>;
  removeMyTeamMember(args: { teamId: string; userId: string }): Promise<DesktopTeamMemberV1>;
  getLocalPersistenceSnapshot(): Promise<DesktopLocalPersistenceSnapshotV1>;
  getLoginProxyConfig(): Promise<DesktopLoginProxyConfig>;
  setLoginProxyConfig(args: DesktopLoginProxyConfig): Promise<DesktopLoginProxyConfig>;
  setDefaultProxyAssignmentMode(mode: 'direct' | 'auto'): Promise<DesktopLocalPersistenceSnapshotV1>;
  setBusinessDnsMode(mode: DesktopBusinessDnsModeV1): Promise<DesktopLocalPersistenceSnapshotV1>;
  setBusinessDnsProvider(providerId: DesktopBusinessDnsProviderIdV1): Promise<DesktopLocalPersistenceSnapshotV1>;
  refreshBusinessDnsProbe(): Promise<DesktopLocalPersistenceSnapshotV1>;
  upsertSocialProxyConfig(args: {
    id?: string;
    name: string;
    protocol: DesktopSocialProxyProtocolV1;
    host: string;
    port: number;
    username?: string | null;
    password?: string | null;
    preservePassword?: boolean;
    enabled?: boolean;
    remark?: string | null;
  }): Promise<DesktopLocalPersistenceSnapshotV1>;
  deleteSocialProxyConfig(args: { id: string }): Promise<DesktopLocalPersistenceSnapshotV1>;
  setSocialProxyEnabled(args: { id: string; enabled: boolean }): Promise<DesktopLocalPersistenceSnapshotV1>;
  testSocialProxyConfig(args: { id: string }): Promise<DesktopLocalPersistenceSnapshotV1>;
  probeNetworkEgress(): Promise<DesktopNetworkEgressProbeV1>;
  getConversationArchiveSnapshot(): Promise<DesktopConversationArchiveSnapshot>;
  runConversationRiskMirrorBackfill(
    args: DesktopRiskMirrorBackfillRequest
  ): Promise<DesktopRiskMirrorBackfillResult>;
  getConversationRiskMirrorBackfillRun(args: { runId: string }): Promise<unknown | null>;
  getConversationAssetRuntimeSnapshot(): Promise<DesktopConversationAssetRuntimeSnapshot>;
  getConversationAssetProcessingSnapshot(): Promise<DesktopConversationAssetProcessingSnapshot>;
  runConversationAssetProcessingReconcile(): Promise<DesktopConversationAssetProcessingSnapshot>;
  transitionConversationAssetRuntime(
    args: {
      assetLocalId: string;
      transition: DesktopConversationAssetUploadTransition;
    }
  ): Promise<DesktopConversationAssetRuntimeSnapshot['records'][number] | null>;
  openConversationArchiveConversation(
    args: ConversationArchiveOpenConversationQueryInputV1
  ): Promise<ConversationArchiveOpenConversationResultV1>;
  queryConversationArchiveAssetUploadQueue(
    args: ConversationArchiveQueryAssetUploadQueueInputV1
  ): Promise<ConversationArchiveQueryAssetUploadQueueResultV1>;
  queryConversationArchiveContext(
    args: ConversationArchiveQueryConversationContextInputV1
  ): Promise<ConversationArchiveQueryConversationContextResultV1>;
  setSecondaryNavMode(mode: 'fixed' | 'floating'): Promise<DesktopLocalPersistenceSnapshotV1>;
  setSecondaryNavWidth(width: number): Promise<DesktopLocalPersistenceSnapshotV1>;
  setPlatformAsideWidth(width: number): Promise<DesktopLocalPersistenceSnapshotV1>;
  setWorkspaceZoomFactor(zoomFactor: number): Promise<DesktopLocalPersistenceSnapshotV1>;
  setDefaultCustomerLanguage(language: string | null): Promise<DesktopLocalPersistenceSnapshotV1>;
  setTranslationChannelPreference(args: {
    defaultTranslationChannel?: DefaultTranslationChannelV1 | null;
    forceDefaultTranslationChannel?: boolean | null;
  }): Promise<DesktopLocalPersistenceSnapshotV1>;
  setMessageDisplayTranslationAppearance(args: {
    backgroundColor?: string | null;
  }): Promise<DesktopLocalPersistenceSnapshotV1>;
  setContactProfileSummaryVisibilityOverrides(overrides: Record<string, boolean>): Promise<DesktopLocalPersistenceSnapshotV1>;
  onWorkspaceZoomFactorChanged(
    listener: (payload: {
      zoomFactor: number;
      localPersistence: DesktopLocalPersistenceSnapshotV1;
    }) => void
  ): () => void;
  setWorkspaceSection(section: 'home' | 'platform' | 'user' | 'settings' | 'teams'): Promise<DesktopLocalPersistenceSnapshotV1>;
  openLanguagePicker(args: {
    locale: DesktopUiLocale;
    field: 'account' | 'customer' | 'defaultCustomer' | 'ui';
    selectedValue?: string | null;
    theme?: DesktopWindowTheme;
  }): Promise<string | null>;
  openLoginProxySettingsWindow(args: {
    locale: DesktopUiLocale;
    theme?: DesktopWindowTheme;
    panel?: DesktopProxySettingsWindowPanel;
  }): Promise<void>;
  openRegisterAccountWindow(args: {
    locale: DesktopUiLocale;
    theme?: DesktopWindowTheme;
  }): Promise<void>;
  openChangePasswordWindow(args: {
    locale: DesktopUiLocale;
    theme?: DesktopWindowTheme;
  }): Promise<void>;
  openAccountMenuWindow(args: AccountMenuWindowPayload & {
    anchor: {
      x: number;
      y: number;
      width: number;
      height: number;
    };
  }): Promise<void>;
  openPrivacyGuardWindow(args: {
    locale: DesktopUiLocale;
    theme?: DesktopWindowTheme;
  }): Promise<void>;
  openAnnouncementsPanel(args: {
    locale: DesktopUiLocale;
    theme?: DesktopWindowTheme;
  }): Promise<void>;
  openAnnouncementsList(args: {
    locale: AnnouncementLocaleV1;
    theme?: DesktopWindowTheme;
  }): Promise<void>;
  openAnnouncementDetail(args: {
    announcementId: string;
    locale: AnnouncementLocaleV1;
    theme?: DesktopWindowTheme;
    source?: AnnouncementOpenSourceV1;
  }): Promise<void>;
  openAnnouncementFirstModal(args: {
    locale: AnnouncementLocaleV1;
    theme?: DesktopWindowTheme;
  }): Promise<boolean>;
  consumeFirstModalAnnouncement(args: {
    locale: AnnouncementLocaleV1;
  }): Promise<ClientAnnouncementV1 | null>;
  getAnnouncementsSnapshot(args: {
    locale: AnnouncementLocaleV1;
    forceRefresh?: boolean;
  }): Promise<ClientAnnouncementSnapshotV1>;
  refreshAnnouncements(args: { locale: AnnouncementLocaleV1 }): Promise<ClientAnnouncementSnapshotV1>;
  getAnnouncement(args: {
    announcementId: string;
    locale: AnnouncementLocaleV1;
  }): Promise<ClientAnnouncementV1 | null>;
  markAnnouncementRead(args: {
    announcementId: string;
    version: number;
    locale: AnnouncementLocaleV1;
    source: AnnouncementOpenSourceV1;
  }): Promise<ClientAnnouncementSnapshotV1>;
  dismissAnnouncement(args: {
    announcementId: string;
    version: number;
    locale: AnnouncementLocaleV1;
    source: AnnouncementOpenSourceV1;
  }): Promise<ClientAnnouncementSnapshotV1>;
  requestOpenWorkbenchTool(args: { tool: 'quick-phrase' }): Promise<void>;
  createSupportTicket(args: DesktopSupportCreateFeedbackInputV1): Promise<DesktopSupportTicketDetailV1>;
  selectSupportAttachments(): Promise<DesktopSupportLocalAttachmentInputV1[]>;
  listMySupportTickets(): Promise<DesktopSupportTicketListResultV1>;
  getMySupportTicket(args: { ticketId: string }): Promise<DesktopSupportTicketDetailV1>;
  addMySupportTicketMessage(args: {
    ticketId: string;
    message: DesktopSupportAddMessageRequestV1;
  }): Promise<DesktopSupportTicketDetailV1>;
  getSupportAttachmentPreview(args: {
    ticketId: string;
    attachmentId: string;
  }): Promise<DesktopSupportAttachmentPreviewV1>;
  checkDuplicateFan(args: DesktopDuplicateFanCheckRequestV1): Promise<DesktopDuplicateFanCheckResponseV1>;
  checkDuplicateFanBatch(args: DesktopDuplicateFanBatchCheckRequestV1): Promise<DesktopDuplicateFanBatchCheckResponseV1>;
  applyDuplicateFanDecision(
    args: DesktopDuplicateFanApplyDecisionRequestV1
  ): Promise<DesktopDuplicateFanApplyDecisionResponseV1>;
  listBindableValidContactTickets(
    args: DesktopValidContactBindableTicketListRequestV1
  ): Promise<DesktopValidContactBindableTicketListResponseV1>;
  syncValidContactRuntimeContacts(args?: {
    platform?: DesktopValidContactPlatformV1 | 'all';
    accountId?: string;
  }): Promise<{
    ok: boolean;
    status: string;
    contactCount: number;
    uploadedCount: number;
    accounts: Array<{
      platform: DesktopValidContactPlatformV1;
      accountId: string;
      currentAccountDisplayName?: string;
      currentAccountUid?: string;
      currentAccountPhone?: string;
      contactCount: number;
      uploadedCount: number;
    }>;
    errorCode?: string;
    message?: string;
  }>;
  listValidContactPlatformAccountCandidates(
    args: DesktopValidContactPlatformAccountCandidateListRequestV1
  ): Promise<DesktopValidContactPlatformAccountCandidateListResponseV1>;
  getValidContactTicketStatsTree(args: { ticketId: string }): Promise<DesktopValidContactTicketStatsTreeResponseV1>;
  listValidContactAddedContacts(
    args: DesktopValidContactAddedContactListRequestV1
  ): Promise<DesktopValidContactAddedContactListResponseV1>;
  bindSelectedValidContactPlatformAccountToTicket(
    args: DesktopValidContactBindSelectedPlatformAccountRequestV1
  ): Promise<DesktopValidContactAccountBindingListResponseV1>;
  patchValidContactTicketAccountBinding(
    args: DesktopValidContactPatchAccountBindingRequestV1
  ): Promise<DesktopValidContactAccountBindingV1>;
  patchValidContactTicketAccountBindingSnapshot(
    args: DesktopValidContactPatchAccountBindingSnapshotRequestV1
  ): Promise<DesktopValidContactAccountBindingV1>;
  deleteValidContactTicketAccountBinding(
    args: DesktopValidContactDeleteAccountBindingRequestV1
  ): Promise<DesktopValidContactDeleteAccountBindingResponseV1>;
  getDuplicateFanWorkbenchSnapshot(): Promise<DesktopDuplicateFanWorkbenchSnapshotV1>;
  importDuplicateFanCurrentItems(
    args: DesktopDuplicateFanWorkbenchImportRequestV1
  ): Promise<DesktopDuplicateFanWorkbenchSnapshotV1>;
  clearDuplicateFanCurrentItems(): Promise<DesktopDuplicateFanWorkbenchSnapshotV1>;
  deleteDuplicateFanCurrentItem(args: { id: string }): Promise<DesktopDuplicateFanWorkbenchSnapshotV1>;
  runDuplicateFanCurrentBatch(
    args?: DesktopDuplicateFanWorkbenchRunRequestV1
  ): Promise<DesktopDuplicateFanWorkbenchSnapshotV1>;
  getDuplicateFanBatchDetail(args: { batchId: string }): Promise<DesktopDuplicateFanWorkbenchBatchDetailV1 | null>;
  deleteDuplicateFanBatch(args: { batchId: string }): Promise<DesktopDuplicateFanWorkbenchSnapshotV1>;
  restoreDuplicateFanBatch(
    args: DesktopDuplicateFanWorkbenchRestoreBatchRequestV1
  ): Promise<DesktopDuplicateFanWorkbenchSnapshotV1>;
  resizeAnnouncementsPanel(args: {
    height: number;
  }): Promise<void>;
  resizeAnnouncementsList(args: {
    height: number;
  }): Promise<void>;
  resizeAnnouncementDetail(args: {
    height: number;
  }): Promise<void>;
  onAnnouncementSnapshotChanged(
    listener: (snapshot: ClientAnnouncementSnapshotV1) => void
  ): () => void;
  onOpenWorkbenchToolRequested(
    listener: (args: { tool: 'quick-phrase' }) => void
  ): () => void;
  openPlatformPortDialog(args: DesktopPlatformPortDialogPayloadV1 & { theme?: DesktopWindowTheme }): Promise<DesktopPlatformPortDialogResultV1 | null>;
  getPlatformPortDialogPayload(): Promise<DesktopPlatformPortDialogPayloadV1>;
  submitPlatformPortDialog(args: DesktopPlatformPortDialogSubmitArgsV1): Promise<void>;
  cancelPlatformPortDialog(): Promise<void>;
  submitLanguagePicker(args: { value: string }): Promise<void>;
  cancelLanguagePicker(): Promise<void>;
  cancelRegisterAccountWindow(): Promise<void>;
  createPlatformInstance(args: {
    platform: string;
    displayName?: string;
    navVisible?: boolean;
    remark?: string | null;
    remarkColor?: string | null;
    accountLanguage?: string | null;
    customerLanguage?: string | null;
    sourceUrl?: string | null;
    proxyMode?: string | null;
    userAgent?: string | null;
    timezone?: string | null;
    geoLocation?: string | null;
    status?: DesktopPlatformInstanceStatusV1;
  }): Promise<DesktopLocalPersistenceSnapshotV1>;
  updatePlatformInstance(args: {
    instanceId: string;
    displayName: string;
    cachedAvatarUrl?: string | null;
    cachedDisplayName?: string | null;
    cachedUid?: string | null;
    remark?: string | null;
    remarkColor?: string | null;
    accountLanguage?: string | null;
    customerLanguage?: string | null;
    sourceUrl?: string | null;
    proxyMode?: string | null;
    userAgent?: string | null;
    timezone?: string | null;
    geoLocation?: string | null;
  }): Promise<DesktopLocalPersistenceSnapshotV1>;
  setPlatformInstanceNavVisibility(args: { instanceId: string; navVisible: boolean }): Promise<DesktopLocalPersistenceSnapshotV1>;
  setPlatformInstanceNavOrder(args: {
    platform: string;
    orderedInstanceIds: string[];
  }): Promise<DesktopLocalPersistenceSnapshotV1>;
  releasePlatformInstance(args: { instanceId: string }): Promise<DesktopLocalPersistenceSnapshotV1>;
  archivePlatformInstance(args: { instanceId: string }): Promise<DesktopLocalPersistenceSnapshotV1>;
  deletePlatformInstance(args: { instanceId: string }): Promise<DesktopLocalPersistenceSnapshotV1>;
  activatePlatformInstance(args: { platform: string; instanceId?: string | null }): Promise<DesktopLocalPersistenceSnapshotV1>;
  refreshPlatformInstance(args: { platform: string; instanceId: string }): Promise<DesktopLocalPersistenceSnapshotV1>;
	  warmPlatformInstance(args: {
	    platform: string;
	    instanceId: string;
	  }): Promise<{
	    status: 'ready' | 'unconfirmed' | 'failed' | 'skipped';
	    platform: string;
	    instanceId: string;
    message?: string;
    url?: string | null;
    warmedAt?: string;
  }>;
  openWhatsAppDirectChatByPhone(args: { instanceId: string; phone: string }): Promise<{
    status: 'ok';
    phone?: string;
    chatId?: string;
    activeChatId?: string;
    resolvedChatId?: string;
    method?: string;
  }>;
  setWorkspaceBrowserState(args: {
    requestId: number;
    visible: boolean;
    platform?: string | null;
    instanceId?: string | null;
    bounds?: {
      x: number;
      y: number;
      width: number;
      height: number;
    } | null;
  }): Promise<void>;
  setWorkspaceRuntimeTheme(args: { theme: DesktopWindowTheme }): Promise<void>;
  resolvePluginRegistry(args?: {
    correlationId?: string;
    overrides?: Partial<RegistryResolveRequestV1>;
  }): Promise<RegistryResolveResponseV1>;
  applyPluginUpdates(args?: {
    correlationId?: string;
    overrides?: Partial<RegistryResolveRequestV1>;
    forceCleanupPendingTasks?: boolean;
  }): Promise<HostPluginResolutionSnapshot>;
  createAndAttachPluginDebugOverride(args: {
    pluginId: string;
    platform?: string;
    reason?: string;
    correlationId?: string;
    workspaceSessionId?: string;
  }): Promise<DebugSessionV1>;
  attachPluginDebugOverride(args: {
    sessionId: string;
    correlationId?: string;
  }): Promise<DebugSessionV1 | undefined>;
  clearPluginDebugOverride(): Promise<HostPluginResolutionSnapshot>;
  getPluginResolutionSnapshot(): Promise<HostPluginResolutionSnapshot>;
  getPluginDiagnosticsReport(): Promise<unknown>;
  upsertContactProfileAccount(args: {
    accountId: string;
    payload: ContactProfileAccountSnapshotV1;
  }): Promise<ContactProfileAccountV1>;
  getContactProfileAccount(args: { accountId: string }): Promise<ContactProfileAccountV1>;
  listContactProfiles(args: ContactProfileListRequestV1): Promise<ContactProfileListResponseV1>;
  importContactProfileSnapshot(args: {
    accountId: string;
    payload: ContactProfileImportSnapshotRequestV1;
  }): Promise<ContactProfileImportSnapshotResponseV1>;
  findCachedContactProfileMatch(args: ContactProfileCachedMatchRequest): Promise<ContactProfileCachedMatchResponse>;
  resolveObservedContactProfileConversation(
    args: {
      accountId: string;
      peerId?: string;
      conversationId?: string;
      title?: string;
    }
  ): Promise<{
    matched: ContactProfileListItemV1 | null;
    detail: ContactProfileDetailV1 | null;
    matchSource: 'none' | 'cache' | 'live';
  }>;
  hydrateContactProfileListItems(args: {
    items: ContactProfileListItemV1[];
    visibleStart?: number;
    visibleCount?: number;
  }): Promise<ContactProfileListItemV1[]>;
  getContactProfile(args: { accountId: string; contactId: string }): Promise<ContactProfileDetailV1>;
  createContactProfile(args: {
    accountId: string;
    payload: CreateContactProfileRequestV1;
  }): Promise<UpdateContactProfileResponseV1>;
  patchContactProfile(args: {
    accountId: string;
    contactId: string;
    payload: PatchContactProfileRequestV1;
  }): Promise<UpdateContactProfileResponseV1>;
  getContactProfileEffectiveSchemas(): Promise<ContactProfileEffectiveSchemasV1>;
  getContactProfileFieldSchemas(args?: { version?: string | null }): Promise<ContactProfileFieldSchemaSetV1>;
  upsertContactProfileFieldSchemas(args: { payload: ContactProfileFieldSchemaSetV1 }): Promise<ContactProfileFieldSchemaSetV1>;
  refreshContactProfileConversationDecorations(args?: {
    platform?: string | null;
    instanceId?: string | null;
  }): Promise<void>;
  requestConversationListDecorations(args: {
    platform: string;
    accountId: string;
    viewId?: string;
    rows: ContactConversationListLookupV1[];
    currentAccountDisplayName?: string;
    currentAccountUid?: string;
    currentAccountPhone?: string;
    force?: boolean;
    decorationMode?: 'all' | 'contact_only' | 'duplicate_only';
  }): Promise<RuntimeConversationListDecorationsResultV1>;
  getContactTagSchema(args?: { version?: string | null }): Promise<ContactTagSchemaV1>;
  upsertContactTagSchema(args: { payload: ContactTagSchemaV1 }): Promise<ContactTagSchemaV1>;
  getContactTags(args: { accountId: string; contactId: string }): Promise<ContactTagsResponseV1>;
  patchContactTags(args: {
    accountId: string;
    contactId: string;
    payload: PatchContactTagsRequestV1;
  }): Promise<ContactTagsResponseV1>;
  getContactProfileSyncStatus(args: { accountId: string }): Promise<ContactProfileSyncStatusV1>;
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
  listQuickPhraseCustomerSendStates(
    args: DesktopQuickPhraseCustomerSendStateListRequestV1
  ): Promise<DesktopQuickPhraseCustomerSendStateV1[]>;
  upsertQuickPhraseCustomerSendState(
    args: DesktopQuickPhraseCustomerSendStateUpsertRequestV1
  ): Promise<DesktopQuickPhraseCustomerSendStateV1>;
  injectWorkspaceComposerText(args: {
    platform: string;
    instanceId: string;
    text: string;
    replaceExisting?: boolean;
  }): Promise<RuntimeComposerTextInjectionResultV1>;
  sendWorkspaceQuickPhrase(args: {
    platform: string;
    instanceId: string;
  }): Promise<{
    ok: boolean;
    method: 'managed_enter' | 'managed_button' | 'native_button' | 'host_quick_phrase_send';
    error?: string;
  }>;
  sendWorkspaceQuickPhraseMedia(args: {
    platform: string;
    instanceId: string;
    conversationKey?: string;
    conversationTitle?: string;
    replyType: Extract<QuickPhraseReplyTypeV1, 'image' | 'voice' | 'video'>;
    assetId: string;
    fileName?: string;
    mimeType?: string;
  }): Promise<{
    ok: boolean;
    method:
      | 'host_media_file_input'
      | 'host_media_button'
      | 'host_quick_phrase_media_send'
      | 'whatsapp_internal_voice'
      | 'telegram_internal_voice';
    error?: string;
  }>;
  openWorkspaceCustomerPortraitPanel(args: {
    platform: string;
    instanceId: string;
  }): Promise<{
    ok: boolean;
    error?: string;
  }>;
  closeWorkspaceCustomerPortraitPanel(args: {
    platform: string;
    instanceId: string;
  }): Promise<{
    ok: boolean;
    error?: string;
  }>;
  closeWorkspaceContactProfilePanel(args: {
    platform: string;
    instanceId: string;
  }): Promise<{
    ok: boolean;
    error?: string;
  }>;
  previewQuickPhraseImport(args: QuickPhraseImportPreviewRequestV1): Promise<QuickPhraseImportPreviewV1>;
  previewQuickPhraseImportFile(args: QuickPhraseImportPreviewFileRequestV1): Promise<QuickPhraseImportPreviewV1>;
  commitQuickPhraseImport(args: { importId: string }): Promise<QuickPhraseImportPreviewV1>;
  generateQuickPhraseTitle(args: QuickPhraseTitleGenerateRequestV1): Promise<QuickPhraseTitleGenerateResultV1>;
  exportQuickPhrases(): Promise<QuickPhraseExportResultV1>;
  openQuickPhraseEditWindow(args: QuickPhraseEditWindowPayload): Promise<void>;
  getQuickPhraseEditWindowPayload(): Promise<QuickPhraseEditWindowPayload | null>;
  closeQuickPhraseEditWindow(): Promise<void>;
  notifyQuickPhraseEditWindowSaved(args: { phrase: QuickPhraseV1 }): Promise<void>;
  openPlatformAutoRestorePromptWindow(
    args: PlatformAutoRestorePromptWindowPayload
  ): Promise<PlatformAutoRestorePromptWindowResult>;
  getPlatformAutoRestorePromptWindowPayload(): Promise<PlatformAutoRestorePromptWindowPayload | null>;
  getPlatformAutoRestoreSnapshot(): Promise<PlatformAutoRestoreSnapshot | null>;
  getPlatformAutoRestoreReadiness(): Promise<PlatformAutoRestoreReadinessSnapshot>;
  startPlatformAutoRestore(args: PlatformAutoRestoreStartRequest): Promise<PlatformAutoRestoreSnapshot>;
  submitPlatformAutoRestorePromptWindow(args: PlatformAutoRestorePromptWindowResult): Promise<void>;
  closePlatformAutoRestorePromptWindow(): Promise<void>;
  getDesktopConfirmWindowPayload(): Promise<DesktopConfirmWindowPayload | null>;
  submitDesktopConfirmWindow(args: DesktopConfirmWindowResult): Promise<void>;
  closeDesktopConfirmWindow(): Promise<void>;
  getAccountMenuWindowPayload(): Promise<AccountMenuWindowPayload | null>;
  submitAccountMenuWindowAction(args: { action: AccountMenuWindowAction }): Promise<void>;
  closeAccountMenuWindow(): Promise<void>;
  getPrivacyGuardWindowPayload(): Promise<PrivacyGuardWindowPayload | null>;
  submitPrivacyGuardUnlock(args: { password: string }): Promise<PrivacyGuardUnlockResult>;
  requestPrivacyGuardMinimize(): Promise<void>;
  requestPrivacyGuardLogout(args?: { locale?: DesktopUiLocale; theme?: DesktopWindowTheme }): Promise<void>;
  closeChangePasswordWindow(): Promise<void>;
  onChangePasswordSucceeded(
    listener: (payload: { changed: boolean; occurredAt?: string }) => void
  ): () => void;
  onQuickPhraseCapabilityChanged(
    listener: (snapshot: QuickPhraseCapabilitySnapshotV1) => void
  ): () => void;
  onQuickPhraseSaved(
    listener: (payload: { phrase: QuickPhraseV1 }) => void
  ): () => void;
  onQuickPhraseEditWindowPayloadChanged(
    listener: (payload: QuickPhraseEditWindowPayload) => void
  ): () => void;
  onQuickPhraseEditWindowThemeChanged(
    listener: (payload: { theme: DesktopWindowTheme }) => void
  ): () => void;
  onPlatformAutoRestorePromptWindowThemeChanged(
    listener: (payload: { theme: DesktopWindowTheme }) => void
  ): () => void;
  onPlatformAutoRestoreSnapshotChanged(
    listener: (snapshot: PlatformAutoRestoreSnapshot) => void
  ): () => void;
  onPlatformAutoRestoreReadinessChanged(
    listener: (snapshot: PlatformAutoRestoreReadinessSnapshot) => void
  ): () => void;
  onDesktopConfirmWindowThemeChanged(
    listener: (payload: { theme: DesktopWindowTheme }) => void
  ): () => void;
  onAccountMenuWindowPayloadChanged(
    listener: (payload: AccountMenuWindowPayload) => void
  ): () => void;
  onAccountMenuWindowThemeChanged(
    listener: (payload: { theme: DesktopWindowTheme }) => void
  ): () => void;
  onPrivacyGuardWindowPayloadChanged(
    listener: (payload: PrivacyGuardWindowPayload) => void
  ): () => void;
  onPrivacyGuardWindowThemeChanged(
    listener: (payload: { theme: DesktopWindowTheme }) => void
  ): () => void;
  onChangePasswordWindowThemeChanged(
    listener: (payload: { theme: DesktopWindowTheme }) => void
  ): () => void;
  onSupportFeedbackThemeChanged(
    listener: (payload: { theme: DesktopWindowTheme }) => void
  ): () => void;
  onDuplicateFanDetectionThemeChanged(
    listener: (payload: { theme: DesktopWindowTheme }) => void
  ): () => void;
  confirmContactProfileContextSwitch(args: {
    locale: DesktopUiLocale;
    targetTitle: string;
  }): Promise<'cancel' | 'discard' | 'save'>;
  forceWorkspaceRuntimeProbe(args: {
    platform: string;
    instanceId: string;
  }): Promise<DesktopWorkspaceRuntimeProbeResult>;
  forceWorkspaceRuntimeReinject(args: {
    platform: string;
    instanceId: string;
  }): Promise<DesktopWorkspaceRuntimeReinjectResult>;
  openSupportFeedbackWindow(args: { locale: DesktopUiLocale; theme?: 'light' | 'dark' }): Promise<void>;
  openAppUpdateWindow(args: { locale: DesktopUiLocale; theme?: 'light' | 'dark' }): Promise<void>;
  openAppUpdateWindowAndCheck(args: { locale: DesktopUiLocale; theme?: 'light' | 'dark' }): Promise<DesktopAppUpdateStateV1>;
  openPluginDiagnosticsWindow(args: { locale: DesktopUiLocale; theme?: 'light' | 'dark' }): Promise<void>;
  getAppUpdateState(): Promise<DesktopAppUpdateStateV1>;
  checkForAppUpdate(args?: { manual?: boolean }): Promise<DesktopAppUpdateStateV1>;
  setBetaAppUpdateEnabled(args: { enabled: boolean }): Promise<DesktopAppUpdateStateV1>;
  loadMoreAppUpdateHistory(): Promise<DesktopAppUpdateStateV1>;
  downloadAppUpdate(): Promise<DesktopAppUpdateStateV1>;
  openAppUpdatePackageDownload(args: { package: DesktopAppUpdatePackageV1 }): Promise<void>;
  cancelAppUpdateDownload(): Promise<DesktopAppUpdateStateV1>;
  openDownloadedAppUpdate(): Promise<DesktopAppUpdateStateV1>;
  ignoreAppUpdateVersion(args?: { version?: string | null }): Promise<DesktopAppUpdateStateV1>;
  onAppUpdateStateChanged(listener: (state: DesktopAppUpdateStateV1) => void): () => void;
  onAppUpdateThemeChanged(listener: (payload: { theme: DesktopWindowTheme }) => void): () => void;
  openDuplicateFanDetectionWindow(args: {
    locale: DesktopUiLocale;
    theme?: 'light' | 'dark';
    contextPayload?: {
      platform?: 'whatsapp' | 'telegram' | null;
      instanceId?: string | null;
      accountDisplayName?: string | null;
      accountUid?: string | null;
      conversationId?: string | null;
      peerId?: string | null;
      conversationTitle?: string | null;
      username?: string | null;
      phone?: string | null;
      externalUid?: string | null;
    };
  }): Promise<void>;
  openWhatsAppDuplicateFanDetailWindow(args: WhatsAppDuplicateFanDetailWindowPayloadV1): Promise<void>;
  getWhatsAppDuplicateFanDetailWindowPayload(): Promise<WhatsAppDuplicateFanDetailWindowPayloadV1 | null>;
  onWhatsAppDuplicateFanDetailWindowPayloadChanged(
    listener: (payload: WhatsAppDuplicateFanDetailWindowPayloadV1) => void
  ): () => void;
  onWhatsAppDuplicateFanDetailThemeChanged(
    listener: (payload: { theme: DesktopWindowTheme }) => void
  ): () => void;
  onContactProfileFocusRequest(
    listener: (request: DesktopContactProfileFocusRequest) => void
  ): () => void;
  onCurrentConversationDecorationChanged(
    listener: (payload: DesktopCurrentConversationDecorationChangedPayload) => void
  ): () => void;
  onPlatformVisualReady(
    listener: (payload: DesktopPlatformVisualReadyPayload) => void
  ): () => void;
  onPlatformUnreadCountChanged(
    listener: (payload: DesktopPlatformUnreadCountChangedPayload) => void
  ): () => void;
  onPlatformObservedStateChanged(
    listener: (payload: DesktopPlatformObservedStateChangedPayload) => void
  ): () => void;
  onContactProfileRefreshRequest(
    listener: (request: DesktopContactProfileRefreshRequest) => void
  ): () => void;
  getNetworkLogSnapshot(): Promise<NetworkLogSnapshotV1>;
  clearNetworkLogs(): Promise<NetworkLogSnapshotV1>;
  setNetworkLogEnabled(args: { enabled: boolean }): Promise<NetworkLogSnapshotV1>;
  openNetworkLogWindow(args: { locale: DesktopUiLocale }): Promise<void>;
  onNetworkLogEntry(listener: (entry: NetworkLogEntryV1) => void): () => void;
  getRuntimeSummary(args?: { forceEntitlementRefresh?: boolean }): Promise<HostRuntimeSnapshot>;
  onEntitlementStatusBarChanged(listener: (payload: {
    reason: string;
    entitlement: NonNullable<HostRuntimeSnapshot['entitlement']>;
  }) => void): () => void;
  onConsumptionModePolicyChanged(listener: (payload: {
    reason: string;
    policy: DesktopConsumptionModePolicyV1 | null;
  }) => void): () => void;
}

export interface DesktopWindowState {
  platform: NodeJS.Platform;
  isMaximized: boolean;
  isMaximizable: boolean;
  isFullScreen: boolean;
  isFocused: boolean;
  isAlwaysOnTop: boolean;
}

export interface DesktopWindowApi {
  getState(): Promise<DesktopWindowState>;
  minimize(): Promise<void>;
  maximize(): Promise<void>;
  unmaximize(): Promise<void>;
  toggleMaximize(): Promise<DesktopWindowState>;
  toggleDevTools(): Promise<void>;
  setAlwaysOnTop(enabled: boolean): Promise<DesktopWindowState>;
  close(): Promise<void>;
  onStateChanged(listener: (state: DesktopWindowState) => void): () => void;
}

export interface RuntimeClipboardCopyTextRequest {
  text: string;
  source?: 'message_original' | 'message_translation' | string;
  messageId?: string;
  conversationId?: string;
  occurredAt?: string;
}

export interface RuntimeClipboardCopyTextResult {
  ok: boolean;
  copiedCharCount: number;
  error?: string;
}

export type RuntimeWorkspaceZoomAction = 'increase' | 'decrease' | 'reset';

export interface RuntimeWorkspaceZoomState {
  version: 1;
  zoomFactor: number;
  minZoomFactor: number;
  maxZoomFactor: number;
  defaultZoomFactor: number;
  disabled: boolean;
}

export interface RuntimeBridgeApi {
  target: RuntimeBridgeTargetMetaV1 | null;
  setTarget(target: RuntimeBridgeTargetMetaV1): RuntimeBridgeTargetMetaV1;
  copyText(args: RuntimeClipboardCopyTextRequest): Promise<RuntimeClipboardCopyTextResult>;
  getWorkspaceZoomState(): Promise<RuntimeWorkspaceZoomState>;
  requestWorkspaceZoom(args: { action: RuntimeWorkspaceZoomAction }): Promise<RuntimeWorkspaceZoomState>;
  emit(type: RuntimeInjectionSignalTypeV1, payload: Record<string, unknown>): Promise<void>;
  requestTranslationPreviewContext(
    args: ConversationTranslationPreviewContextRequestV1
  ): Promise<ConversationTranslationPreviewContextV1>;
  selectTranslationPreviewLanguage(
    args: ConversationTranslationPreviewLanguageSelectionRequestV1
  ): Promise<ConversationTranslationPreviewLanguageSelectionResultV1>;
  openLanguagePicker(args: {
    locale: DesktopUiLocale;
    field: 'account' | 'customer' | 'defaultCustomer' | 'ui';
    selectedValue?: string | null;
    theme?: DesktopWindowTheme;
  }): Promise<string | null>;
  selectTranslationPreviewProvider(
    args: ConversationTranslationPreviewProviderSelectionRequestV1
  ): Promise<ConversationTranslationPreviewProviderSelectionResultV1>;
  requestLocalTranslationPreview(
    args: Omit<LocalTranslationPreviewRequestV1, 'platform' | 'accountId'>
  ): Promise<LocalTranslationPreviewResultV1>;
  requestConversationListDecorations(args: {
    rows: ContactConversationListLookupV1[];
    currentAccountDisplayName?: string;
    currentAccountUid?: string;
    currentAccountPhone?: string;
    force?: boolean;
    decorationMode?: 'all' | 'contact_only' | 'duplicate_only';
  }): Promise<RuntimeConversationListDecorationsResultV1>;
  loadContactProfilePanel(
    args: Omit<RuntimeContactProfilePanelLoadRequestV1, 'platform' | 'viewId' | 'accountId' | 'occurredAt'> & {
      occurredAt?: string;
    }
  ): Promise<RuntimeContactProfilePanelLoadResultV1>;
  saveContactProfilePanel(
    args: Omit<RuntimeContactProfilePanelSaveRequestV1, 'platform' | 'viewId' | 'accountId' | 'occurredAt'> & {
      occurredAt?: string;
    }
  ): Promise<RuntimeContactProfilePanelSaveResultV1>;
  setContactProfileSummaryVisibilityOverrides(overrides: Record<string, boolean>): Promise<DesktopLocalPersistenceSnapshotV1>;
  requestSendGate(args: {
    conversationId: string;
    text: string;
    clientMessageId?: string;
    replyToMessageId?: string;
  }): Promise<RuntimeSendGateResultV1>;
  prepareOutgoing(
    args: Omit<
      RuntimeOutgoingPrepareRequestV1,
      'platform' | 'viewId' | 'accountId' | 'occurredAt'
    > & {
      occurredAt?: string;
    }
  ): Promise<RuntimeOutgoingPrepareResultV1>;
  injectComposerText(args: {
    text: string;
    replaceExisting?: boolean;
    occurredAt?: string;
  }): Promise<RuntimeComposerTextInjectionResultV1>;
  openExternalLinkPopup(args: {
    url: string;
    source?: 'message-link' | 'workspace-navigation' | string;
    occurredAt?: string;
  }): Promise<RuntimeExternalLinkOpenResultV1>;
  resolveMessageDisplayTranslations(
    args: Omit<
      RuntimeMessageDisplayTranslationResolveRequestV1,
      'platform' | 'viewId' | 'accountId' | 'occurredAt'
    > & {
      occurredAt?: string;
    }
  ): Promise<RuntimeMessageDisplayTranslationResolveResultV1>;
  requestAIMessageDisplayRetranslate(
    args: Omit<
      RuntimeAIMessageDisplayRetranslateRequestV1,
      'platform' | 'viewId' | 'accountId' | 'occurredAt'
    > & {
      occurredAt?: string;
    }
  ): Promise<RuntimeAIMessageDisplayRetranslateResultV1>;
  requestAIMessageDisplayRetranslateAvailability(
    args?: Omit<
      RuntimeAIMessageDisplayRetranslateAvailabilityRequestV1,
      'platform' | 'viewId' | 'accountId' | 'occurredAt'
    > & {
      occurredAt?: string;
    }
  ): Promise<RuntimeAIMessageDisplayRetranslateAvailabilityResultV1>;
  requestAIComposerAssist(
    args: Omit<
      RuntimeAIComposerAssistRequestV1,
      'platform' | 'viewId' | 'accountId' | 'occurredAt'
    > & {
      occurredAt?: string;
    }
  ): Promise<RuntimeAIComposerAssistResultV1>;
  requestAIComposerAssistAvailability(
    args?: Omit<
      RuntimeAIComposerAssistAvailabilityRequestV1,
      'platform' | 'viewId' | 'accountId' | 'occurredAt'
    > & {
      occurredAt?: string;
    }
  ): Promise<RuntimeAIComposerAssistAvailabilityResultV1>;
  getQuickPhraseCapability(args?: { forceRefresh?: boolean }): Promise<QuickPhraseCapabilitySnapshotV1>;
  listQuickPhraseCategories(): Promise<QuickPhraseCategoryListResponseV1>;
  listQuickPhrases(args?: QuickPhraseListRequestV1): Promise<QuickPhraseListResponseV1>;
  markQuickPhraseUsage(args: {
    phraseId: string;
    occurredAt?: string;
  }): Promise<QuickPhraseV1>;
  createSupportTicket(args: DesktopSupportCreateFeedbackInputV1): Promise<DesktopSupportTicketDetailV1>;
  selectSupportAttachments(): Promise<DesktopSupportLocalAttachmentInputV1[]>;
  listMySupportTickets(): Promise<DesktopSupportTicketListResultV1>;
  getMySupportTicket(args: { ticketId: string }): Promise<DesktopSupportTicketDetailV1>;
  addMySupportTicketMessage(args: {
    ticketId: string;
    message: DesktopSupportAddMessageRequestV1;
  }): Promise<DesktopSupportTicketDetailV1>;
  getSupportAttachmentPreview(args: {
    ticketId: string;
    attachmentId: string;
  }): Promise<DesktopSupportAttachmentPreviewV1>;
  generateCustomerPortrait(args: Record<string, unknown>): Promise<Record<string, unknown>>;
  listCustomerPortraits(args?: Record<string, unknown>): Promise<Record<string, unknown>>;
  refreshCustomerPortrait(args: { portraitId: string }): Promise<Record<string, unknown>>;
  updateCustomerPortrait(args: {
    portraitId: string;
    title?: string;
    isPrimary?: boolean;
  }): Promise<Record<string, unknown>>;
  deleteCustomerPortrait(args: { portraitId: string }): Promise<{ id: string }>;
  log(level: RuntimeBridgeLogSignalV1['level'], message: string, extra?: Record<string, unknown>): Promise<void>;
}

function resolveRuntimeTargetMeta(): RuntimeBridgeTargetMetaV1 | null {
  const argv = process.argv;
  const platformArg =
    argv.find((entry) => entry.startsWith('--kt4-runtime-platform=')) ??
    argv.find((entry) => entry.startsWith('--kt4-runtime-platform='));
  const viewArg =
    argv.find((entry) => entry.startsWith('--kt4-runtime-view=')) ??
    argv.find((entry) => entry.startsWith('--kt4-runtime-view='));
  const accountArg =
    argv.find((entry) => entry.startsWith('--kt4-runtime-account=')) ??
    argv.find((entry) => entry.startsWith('--kt4-runtime-account='));

  const platform = platformArg?.split('=')[1];
  const viewId = viewArg?.split('=')[1];
  const accountId = accountArg?.split('=')[1];

  if (!platform || !viewId || !accountId) {
    return null;
  }

  return {
    platform,
    viewId,
    accountId
  };
}

let runtimeTarget = resolveRuntimeTargetMeta();
const DESKTOP_CHANNEL_PREFIX = 'kt4-desktop';
const WINDOW_CHANNEL_PREFIX = 'kt4-window';

function desktopChannel(name: string) {
  return `${DESKTOP_CHANNEL_PREFIX}:${name}`;
}

function windowChannel(name: string) {
  return `${WINDOW_CHANNEL_PREFIX}:${name}`;
}

function invokeDesktopChannel<T>(name: string, args?: unknown) {
  return ipcRenderer.invoke(desktopChannel(name), args) as Promise<T>;
}

function invokeWindowChannel<T>(name: string, args?: unknown) {
  return ipcRenderer.invoke(windowChannel(name), args) as Promise<T>;
}

function onDesktopChannel(name: string, handler: (event: Electron.IpcRendererEvent, ...args: any[]) => void) {
  ipcRenderer.on(desktopChannel(name), handler);
  return () => {
    ipcRenderer.removeListener(desktopChannel(name), handler);
  };
}

function onWindowChannel(name: string, handler: (event: Electron.IpcRendererEvent, ...args: any[]) => void) {
  ipcRenderer.on(windowChannel(name), handler);
  return () => {
    ipcRenderer.removeListener(windowChannel(name), handler);
  };
}

const bridgeApi: DesktopBridgeApi = {
  version: GENERATED_APP_VERSION,
  ping() {
    return 'kt4-desktop-preload-ok';
  },
  async copyTextToClipboard(args) {
    return invokeDesktopChannel('desktop-copy-text', {
      text: String(args?.text ?? ''),
      source: args?.source,
      occurredAt: args?.occurredAt ?? new Date().toISOString()
    });
  },
  async getStartupStatus() {
    return invokeDesktopChannel('get-startup-status');
  },
  async retryStartup() {
    await invokeDesktopChannel('retry-startup');
  },
  async continueStartupSecurityWarning() {
    await invokeDesktopChannel('continue-startup-security-warning');
  },
  async pauseStartupSecurityAutoContinue() {
    await invokeDesktopChannel('pause-startup-security-auto-continue');
  },
  async exitStartup() {
    await invokeDesktopChannel('exit-startup');
  },
  onStartupStatusChanged(listener) {
    const handler = (_event: Electron.IpcRendererEvent, status: DesktopStartupStatusPayload) => {
      listener(status);
    };
    return onDesktopChannel('startup-status-changed', handler);
  },
  onAuthSessionExpired(listener) {
    const handler = (_event: Electron.IpcRendererEvent, payload: DesktopAuthSessionExpiredPayload) => {
      listener(payload);
    };
    return onDesktopChannel('auth-session-expired', handler);
  },
  async getAuthSnapshot() {
    return invokeDesktopChannel('get-auth-snapshot');
  },
  async getLoginPreference() {
    return invokeDesktopChannel('get-login-preference');
  },
  async setLoginPreference(args) {
    return invokeDesktopChannel('set-login-preference', args);
  },
  async getRememberedLoginInfo() {
    return invokeDesktopChannel('get-remembered-login-info');
  },
  async clearRememberedLoginInfo() {
    return invokeDesktopChannel('clear-remembered-login-info');
  },
  async setUiLocale(args) {
    return invokeDesktopChannel('set-ui-locale', args);
  },
  async getUiLanguageMessages(args) {
    return invokeDesktopChannel('get-ui-language-messages', args);
  },
  async getLoginDiagnostics() {
    return invokeDesktopChannel('get-login-diagnostics');
  },
  async getRuntimePerformanceSnapshot() {
    return invokeDesktopChannel('get-runtime-performance-snapshot');
  },
  async getGpuAccelerationSnapshot() {
    return invokeDesktopChannel('get-gpu-acceleration-snapshot');
  },
  async restartWithCdpDiagnostics() {
    await invokeDesktopChannel('restart-with-cdp-diagnostics');
  },
  async getWorkspaceStatusBarRuntimeSnapshot() {
    return invokeDesktopChannel('get-workspace-statusbar-runtime-snapshot');
  },
  async getTranslationDailyUsage(args) {
    return invokeDesktopChannel('get-translation-daily-usage', args);
  },
  async login(args) {
    return invokeDesktopChannel('auth-login', args);
  },
  async switchActiveContext(args) {
    return invokeDesktopChannel('switch-active-context', args);
  },
  async changePassword(args) {
    return invokeDesktopChannel('auth-change-password', args);
  },
  async logout() {
    return invokeDesktopChannel('auth-logout');
  },
  async requestLogoutAndQuit(args) {
    await invokeDesktopChannel('auth-request-logout-and-quit', args);
  },
  async forceLogout(args) {
    return invokeDesktopChannel('auth-force-logout', args);
  },
  async getMyConsumptionModePolicy() {
    return invokeDesktopChannel('get-my-consumption-mode-policy');
  },
  async applyAutoConsumptionMode(args) {
    return invokeDesktopChannel('apply-auto-consumption-mode', args);
  },
  async switchMyConsumptionMode(args) {
    return invokeDesktopChannel('switch-my-consumption-mode', args);
  },
  async listMyTeams() {
    return invokeDesktopChannel('list-my-teams');
  },
  async getMyTeamOverview() {
    return invokeDesktopChannel('get-my-team-overview');
  },
  async getMyTeamMembershipOverview() {
    return invokeDesktopChannel('get-my-team-membership-overview');
  },
  async createMyTeam(args) {
    return invokeDesktopChannel('create-my-team', args);
  },
  async getMyTeamDetail(args) {
    return invokeDesktopChannel('get-my-team-detail', args);
  },
  async listMyTeamMembers(args) {
    return invokeDesktopChannel('list-my-team-members', args);
  },
  async addMyTeamMember(args) {
    return invokeDesktopChannel('add-my-team-member', args);
  },
  async setMyTeamMemberRole(args) {
    return invokeDesktopChannel('set-my-team-member-role', args);
  },
  async removeMyTeamMember(args) {
    return invokeDesktopChannel('remove-my-team-member', args);
  },
  async getLocalPersistenceSnapshot() {
    return invokeDesktopChannel('get-local-persistence-snapshot');
  },
  async getLoginProxyConfig() {
    return invokeDesktopChannel('get-login-proxy-config');
  },
  async setLoginProxyConfig(args) {
    return invokeDesktopChannel('set-login-proxy-config', args);
  },
  async setDefaultProxyAssignmentMode(mode) {
    return invokeDesktopChannel('set-default-proxy-assignment-mode', mode);
  },
  async setBusinessDnsMode(mode) {
    return invokeDesktopChannel('set-business-dns-mode', mode);
  },
  async setBusinessDnsProvider(providerId) {
    return invokeDesktopChannel('set-business-dns-provider', providerId);
  },
  async refreshBusinessDnsProbe() {
    return invokeDesktopChannel('refresh-business-dns-probe');
  },
  async upsertSocialProxyConfig(args) {
    return invokeDesktopChannel('upsert-social-proxy-config', args);
  },
  async deleteSocialProxyConfig(args) {
    return invokeDesktopChannel('delete-social-proxy-config', args);
  },
  async setSocialProxyEnabled(args) {
    return invokeDesktopChannel('set-social-proxy-enabled', args);
  },
  async testSocialProxyConfig(args) {
    return invokeDesktopChannel('test-social-proxy-config', args);
  },
  async probeNetworkEgress() {
    return invokeDesktopChannel('probe-network-egress');
  },
  async getConversationArchiveSnapshot() {
    return invokeDesktopChannel('get-conversation-archive-snapshot');
  },
  async runConversationRiskMirrorBackfill(args) {
    return invokeDesktopChannel('conversation-risk-mirror-backfill', args);
  },
  async getConversationRiskMirrorBackfillRun(args) {
    return invokeDesktopChannel('get-conversation-risk-mirror-backfill-run', args);
  },
  async getConversationAssetRuntimeSnapshot() {
    return invokeDesktopChannel('get-conversation-asset-runtime-snapshot');
  },
  async getConversationAssetProcessingSnapshot() {
    return invokeDesktopChannel('get-conversation-asset-processing-snapshot');
  },
  async runConversationAssetProcessingReconcile() {
    return invokeDesktopChannel('run-conversation-asset-processing-reconcile');
  },
  async transitionConversationAssetRuntime(args) {
    return invokeDesktopChannel('conversation-asset-runtime-transition', args);
  },
  async openConversationArchiveConversation(args) {
    return invokeDesktopChannel('conversation-archive-open-conversation', args);
  },
  async queryConversationArchiveAssetUploadQueue(args) {
    return invokeDesktopChannel('conversation-archive-query-asset-upload-queue', args);
  },
  async queryConversationArchiveContext(args) {
    return invokeDesktopChannel('conversation-archive-query-context', args);
  },
  async setSecondaryNavMode(mode) {
    return invokeDesktopChannel('set-secondary-nav-mode', mode);
  },
  async setSecondaryNavWidth(width) {
    return invokeDesktopChannel('set-secondary-nav-width', width);
  },
  async setPlatformAsideWidth(width) {
    return invokeDesktopChannel('set-platform-aside-width', width);
  },
  async setWorkspaceZoomFactor(zoomFactor) {
    return invokeDesktopChannel('set-workspace-zoom-factor', zoomFactor);
  },
  async setDefaultCustomerLanguage(language) {
    return invokeDesktopChannel('set-default-customer-language', language);
  },
  async setTranslationChannelPreference(args) {
    return invokeDesktopChannel('set-translation-channel-preference', args);
  },
  async setMessageDisplayTranslationAppearance(args: { backgroundColor?: string | null }) {
    return invokeDesktopChannel('set-message-display-translation-appearance', args);
  },
  async setContactProfileSummaryVisibilityOverrides(overrides) {
    return invokeDesktopChannel('set-contact-profile-summary-visibility-overrides', overrides);
  },
  onWorkspaceZoomFactorChanged(listener) {
    const handler = (
      _event: Electron.IpcRendererEvent,
      payload: {
        zoomFactor: number;
        localPersistence: DesktopLocalPersistenceSnapshotV1;
      }
    ) => {
      listener(payload);
    };
    return onDesktopChannel('workspace-zoom-factor-changed', handler);
  },
  async setWorkspaceSection(section) {
    return invokeDesktopChannel('set-workspace-section', section);
  },
  async requestOpenWorkbenchTool(args) {
    await invokeDesktopChannel('request-open-workbench-tool', args);
  },
  async openLanguagePicker(args) {
    return invokeDesktopChannel('open-language-picker', args);
  },
  async openLoginProxySettingsWindow(args) {
    await invokeDesktopChannel('open-login-proxy-settings-window', args);
  },
  async openRegisterAccountWindow(args) {
    await invokeDesktopChannel('open-register-account-window', args);
  },
  async openChangePasswordWindow(args) {
    await invokeDesktopChannel('open-change-password-window', args);
  },
  async openAccountMenuWindow(args) {
    await invokeDesktopChannel('open-account-menu-window', args);
  },
  async openPrivacyGuardWindow(args) {
    await invokeDesktopChannel('open-privacy-guard-window', args);
  },
  async openAnnouncementsPanel(args) {
    await invokeDesktopChannel('open-announcements-panel', args);
  },
  async openAnnouncementsList(args) {
    await invokeDesktopChannel('open-announcements-list', args);
  },
  async openAnnouncementDetail(args) {
    await invokeDesktopChannel('open-announcement-detail', args);
  },
  async openAnnouncementFirstModal(args) {
    return invokeDesktopChannel('open-announcement-first-modal', args);
  },
  async consumeFirstModalAnnouncement(args) {
    return invokeDesktopChannel('announcement-consume-first-modal', args);
  },
  async getAnnouncementsSnapshot(args) {
    return invokeDesktopChannel('announcement-get-snapshot', args);
  },
  async refreshAnnouncements(args) {
    return invokeDesktopChannel('announcement-refresh', args);
  },
  async getAnnouncement(args) {
    return invokeDesktopChannel('announcement-get', args);
  },
  async markAnnouncementRead(args) {
    return invokeDesktopChannel('announcement-mark-read', args);
  },
  async dismissAnnouncement(args) {
    return invokeDesktopChannel('announcement-dismiss', args);
  },
  async createSupportTicket(args) {
    return invokeDesktopChannel('support-create-ticket', args);
  },
  async selectSupportAttachments() {
    return invokeDesktopChannel('support-select-attachments');
  },
  async listMySupportTickets() {
    return invokeDesktopChannel('support-list-my-tickets');
  },
  async getMySupportTicket(args) {
    return invokeDesktopChannel('support-get-my-ticket', args);
  },
  async addMySupportTicketMessage(args) {
    return invokeDesktopChannel('support-add-my-message', args);
  },
  async getSupportAttachmentPreview(args) {
    return invokeDesktopChannel('support-get-attachment-preview', args);
  },
  async checkDuplicateFan(args) {
    return invokeDesktopChannel('duplicate-fan-check', args);
  },
  async checkDuplicateFanBatch(args) {
    return invokeDesktopChannel('duplicate-fan-batch-check', args);
  },
  async applyDuplicateFanDecision(args) {
    return invokeDesktopChannel('duplicate-fan-apply-decision', args);
  },
  async listBindableValidContactTickets(args) {
    return invokeDesktopChannel('valid-contact-list-bindable-tickets', args);
  },
  async syncValidContactRuntimeContacts(args) {
    return invokeDesktopChannel('valid-contact-sync-runtime-contacts', args);
  },
  async listValidContactPlatformAccountCandidates(args) {
    return invokeDesktopChannel('valid-contact-list-platform-account-candidates', args);
  },
  async getValidContactTicketStatsTree(args) {
    return invokeDesktopChannel('valid-contact-get-ticket-stats-tree', args);
  },
  async listValidContactAddedContacts(args) {
    return invokeDesktopChannel('valid-contact-list-added-contacts', args);
  },
  async bindSelectedValidContactPlatformAccountToTicket(args) {
    return invokeDesktopChannel('valid-contact-bind-selected-platform-account-to-ticket', args);
  },
  async patchValidContactTicketAccountBinding(args) {
    return invokeDesktopChannel('valid-contact-patch-ticket-account-binding', args);
  },
  async patchValidContactTicketAccountBindingSnapshot(args) {
    return invokeDesktopChannel('valid-contact-patch-ticket-account-binding-snapshot', args);
  },
  async deleteValidContactTicketAccountBinding(args) {
    return invokeDesktopChannel('valid-contact-delete-ticket-account-binding', args);
  },
  async getDuplicateFanWorkbenchSnapshot() {
    return invokeDesktopChannel('duplicate-fan-workbench-snapshot');
  },
  async importDuplicateFanCurrentItems(args) {
    return invokeDesktopChannel('duplicate-fan-workbench-import-current', args);
  },
  async clearDuplicateFanCurrentItems() {
    return invokeDesktopChannel('duplicate-fan-workbench-clear-current');
  },
  async deleteDuplicateFanCurrentItem(args) {
    return invokeDesktopChannel('duplicate-fan-workbench-delete-current-item', args);
  },
  async runDuplicateFanCurrentBatch(args) {
    return invokeDesktopChannel('duplicate-fan-workbench-run-current', args);
  },
  async getDuplicateFanBatchDetail(args) {
    return invokeDesktopChannel('duplicate-fan-workbench-get-batch-detail', args);
  },
  async deleteDuplicateFanBatch(args) {
    return invokeDesktopChannel('duplicate-fan-workbench-delete-batch', args);
  },
  async restoreDuplicateFanBatch(args) {
    return invokeDesktopChannel('duplicate-fan-workbench-restore-batch', args);
  },
  async resizeAnnouncementsPanel(args) {
    await invokeDesktopChannel('resize-announcements-panel', args);
  },
  async resizeAnnouncementsList(args) {
    await invokeDesktopChannel('resize-announcements-list', args);
  },
  async resizeAnnouncementDetail(args) {
    await invokeDesktopChannel('resize-announcement-detail', args);
  },
  async openPlatformPortDialog(args) {
    return invokeDesktopChannel('open-platform-port-dialog', args);
  },
  async getPlatformPortDialogPayload() {
    return invokeDesktopChannel('get-platform-port-dialog-payload');
  },
  async submitPlatformPortDialog(args) {
    await invokeDesktopChannel('submit-platform-port-dialog', args);
  },
  async cancelPlatformPortDialog() {
    await invokeDesktopChannel('cancel-platform-port-dialog');
  },
  async submitLanguagePicker(args) {
    await invokeDesktopChannel('submit-language-picker', args);
  },
  async cancelLanguagePicker() {
    await invokeDesktopChannel('cancel-language-picker');
  },
  async cancelRegisterAccountWindow() {
    await invokeDesktopChannel('cancel-register-account-window');
  },
  async verifyRegisterInvitation(args) {
    return invokeDesktopChannel('verify-register-invitation', args);
  },
  async registerAccount(args) {
    return invokeDesktopChannel('register-account', args);
  },
  async createPlatformInstance(args) {
    return invokeDesktopChannel('create-platform-instance', args);
  },
  async updatePlatformInstance(args) {
    return invokeDesktopChannel('update-platform-instance', args);
  },
  async setPlatformInstanceNavVisibility(args) {
    return invokeDesktopChannel('set-platform-instance-nav-visibility', args);
  },
  async setPlatformInstanceNavOrder(args) {
    return invokeDesktopChannel('set-platform-instance-nav-order', args);
  },
  async releasePlatformInstance(args) {
    return invokeDesktopChannel('release-platform-instance', args);
  },
  async archivePlatformInstance(args) {
    return invokeDesktopChannel('archive-platform-instance', args);
  },
  async deletePlatformInstance(args) {
    return invokeDesktopChannel('delete-platform-instance', args);
  },
  async activatePlatformInstance(args) {
    return invokeDesktopChannel('activate-platform-instance', args);
  },
  async refreshPlatformInstance(args) {
    return invokeDesktopChannel('refresh-platform-instance', args);
  },
  async warmPlatformInstance(args) {
    return invokeDesktopChannel('warm-platform-instance', args);
  },
  async openWhatsAppDirectChatByPhone(args) {
    return invokeDesktopChannel('open-whatsapp-direct-chat-by-phone', args);
  },
  async setWorkspaceBrowserState(args) {
    await invokeDesktopChannel('set-workspace-browser-state', args);
  },
  async setWorkspaceRuntimeTheme(args) {
    await invokeDesktopChannel('set-workspace-runtime-theme', args);
  },
  async resolvePluginRegistry(args) {
    return invokeDesktopChannel('plugin-resolve-official', args);
  },
  async applyPluginUpdates(args) {
    return invokeDesktopChannel('plugin-apply-official-updates', args);
  },
  async createAndAttachPluginDebugOverride(args) {
    return invokeDesktopChannel('plugin-create-debug-session', args);
  },
  async attachPluginDebugOverride(args) {
    return invokeDesktopChannel('plugin-attach-debug-override', args);
  },
  async clearPluginDebugOverride() {
    return invokeDesktopChannel('plugin-clear-debug-override');
  },
  async getPluginResolutionSnapshot() {
    return invokeDesktopChannel('get-plugin-resolution-snapshot');
  },
  async getPluginDiagnosticsReport() {
    return invokeDesktopChannel('get-plugin-diagnostics-report');
  },
  async upsertContactProfileAccount(args) {
    return invokeDesktopChannel('contact-profile-upsert-account', args);
  },
  async getContactProfileAccount(args) {
    return invokeDesktopChannel('contact-profile-get-account', args);
  },
  async listContactProfiles(args) {
    return invokeDesktopChannel('contact-profile-list-contacts', args);
  },
  async importContactProfileSnapshot(args) {
    return invokeDesktopChannel('contact-profile-import-snapshot', args);
  },
  async findCachedContactProfileMatch(args) {
    return invokeDesktopChannel('contact-profile-find-cached-match', args);
  },
  async resolveObservedContactProfileConversation(args) {
    return invokeDesktopChannel('contact-profile-resolve-observed-conversation', args);
  },
  async hydrateContactProfileListItems(args) {
    return invokeDesktopChannel('contact-profile-hydrate-list-items', args);
  },
  async getContactProfile(args) {
    return invokeDesktopChannel('contact-profile-get-contact', args);
  },
  async createContactProfile(args) {
    return invokeDesktopChannel('contact-profile-create-contact', args);
  },
  async patchContactProfile(args) {
    return invokeDesktopChannel('contact-profile-patch-contact-profile', args);
  },
  async getContactProfileEffectiveSchemas() {
    return invokeDesktopChannel('contact-profile-get-effective-schemas');
  },
  async getContactProfileFieldSchemas(args) {
    return invokeDesktopChannel('contact-profile-get-field-schemas', args);
  },
  async upsertContactProfileFieldSchemas(args) {
    return invokeDesktopChannel('contact-profile-upsert-field-schemas', args);
  },
  async refreshContactProfileConversationDecorations(args) {
    await invokeDesktopChannel('contact-profile-refresh-conversation-decorations', args);
  },
  async requestConversationListDecorations(args) {
    const platform = typeof args?.platform === 'string' ? args.platform.trim() : '';
    const accountId = typeof args?.accountId === 'string' ? args.accountId.trim() : '';
    const viewId =
      typeof args?.viewId === 'string' && args.viewId.trim()
        ? args.viewId.trim()
        : platform && accountId
          ? `${platform}-workspace-${accountId}`
          : '';
    return invokeDesktopChannel('runtime-request-conversation-list-decorations', {
      platform,
      accountId,
      viewId,
      occurredAt: new Date().toISOString(),
      currentAccountDisplayName: typeof args?.currentAccountDisplayName === 'string' ? args.currentAccountDisplayName : undefined,
      currentAccountUid: typeof args?.currentAccountUid === 'string' ? args.currentAccountUid : undefined,
      currentAccountPhone: typeof args?.currentAccountPhone === 'string' ? args.currentAccountPhone : undefined,
      rows: Array.isArray(args?.rows) ? args.rows : [],
      force: args?.force === true,
      decorationMode:
        args?.decorationMode === 'contact_only' || args?.decorationMode === 'duplicate_only'
          ? args.decorationMode
          : 'all'
    });
  },
  async getContactTagSchema(args) {
    return invokeDesktopChannel('contact-profile-get-tag-schema', args);
  },
  async upsertContactTagSchema(args) {
    return invokeDesktopChannel('contact-profile-upsert-tag-schema', args);
  },
  async getContactTags(args) {
    return invokeDesktopChannel('contact-profile-get-contact-tags', args);
  },
  async patchContactTags(args) {
    return invokeDesktopChannel('contact-profile-patch-contact-tags', args);
  },
  async getContactProfileSyncStatus(args) {
    return invokeDesktopChannel('contact-profile-get-sync-status', args);
  },
  async getQuickPhraseCapability(args) {
    return invokeDesktopChannel('quick-phrase-get-capability', args);
  },
  async listQuickPhraseCategories() {
    return invokeDesktopChannel('quick-phrase-list-categories');
  },
  async createQuickPhraseCategory(args) {
    return invokeDesktopChannel('quick-phrase-create-category', args);
  },
  async updateQuickPhraseCategory(args) {
    return invokeDesktopChannel('quick-phrase-update-category', args);
  },
  async deleteQuickPhraseCategory(args) {
    return invokeDesktopChannel('quick-phrase-delete-category', args);
  },
  async listQuickPhrases(args) {
    return invokeDesktopChannel('quick-phrase-list', args);
  },
  async createQuickPhrase(args) {
    return invokeDesktopChannel('quick-phrase-create', args);
  },
  async updateQuickPhrase(args) {
    return invokeDesktopChannel('quick-phrase-update', args);
  },
  async deleteQuickPhrase(args) {
    return invokeDesktopChannel('quick-phrase-delete', args);
  },
  async previewQuickPhraseBatchDelete(args) {
    return invokeDesktopChannel('quick-phrase-batch-delete-preview', args);
  },
  async batchDeleteQuickPhrase(args) {
    return invokeDesktopChannel('quick-phrase-batch-delete', args);
  },
  async reorderQuickPhrases(args) {
    return invokeDesktopChannel('quick-phrase-reorder', args);
  },
  async moveQuickPhrase(args) {
    return invokeDesktopChannel('quick-phrase-move', args);
  },
  async setQuickPhrasePinned(args) {
    return invokeDesktopChannel('quick-phrase-set-pinned', args);
  },
  async markQuickPhraseUsage(args) {
    return invokeDesktopChannel('quick-phrase-mark-usage', args);
  },
  async selectQuickPhraseMedia(args) {
    return invokeDesktopChannel('quick-phrase-select-media', args);
  },
  async getQuickPhraseMediaPreview(args) {
    return invokeDesktopChannel('quick-phrase-media-preview', args);
  },
  async listQuickPhraseCustomerSendStates(args) {
    return invokeDesktopChannel('quick-phrase-customer-send-state-list', args);
  },
  async upsertQuickPhraseCustomerSendState(args) {
    return invokeDesktopChannel('quick-phrase-customer-send-state-upsert', args);
  },
  async injectWorkspaceComposerText(args) {
    const platform = String(args?.platform ?? '').trim();
    const instanceId = String(args?.instanceId ?? '').trim();
    return invokeDesktopChannel('runtime-inject-composer-text', {
      platform,
      accountId: instanceId,
      instanceId,
      viewId: `${platform}-workspace-${instanceId}`,
      text: String(args?.text ?? ''),
      replaceExisting: args?.replaceExisting !== false,
      occurredAt: new Date().toISOString()
    });
  },
  async sendWorkspaceQuickPhrase(args) {
    const platform = String(args?.platform ?? '').trim();
    const instanceId = String(args?.instanceId ?? '').trim();
    return invokeDesktopChannel('runtime-send-quick-phrase', {
      platform,
      accountId: instanceId,
      instanceId,
      viewId: `${platform}-workspace-${instanceId}`,
      text: '',
      replaceExisting: true,
      occurredAt: new Date().toISOString()
    });
  },
  async sendWorkspaceQuickPhraseMedia(args) {
    const platform = String(args?.platform ?? '').trim();
    const instanceId = String(args?.instanceId ?? '').trim();
    return invokeDesktopChannel('runtime-send-quick-phrase-media', {
      platform,
      accountId: instanceId,
      instanceId,
      viewId: `${platform}-workspace-${instanceId}`,
      conversationKey: String(args?.conversationKey ?? '').trim(),
      conversationTitle: String(args?.conversationTitle ?? '').trim(),
      replyType: args?.replyType === 'voice' ? 'voice' : args?.replyType === 'video' ? 'video' : 'image',
      assetId: String(args?.assetId ?? '').trim(),
      fileName: String(args?.fileName ?? '').trim(),
      mimeType: String(args?.mimeType ?? '').trim(),
      occurredAt: new Date().toISOString()
    });
  },
  async openWorkspaceCustomerPortraitPanel(args) {
    const platform = String(args?.platform ?? '').trim();
    const instanceId = String(args?.instanceId ?? '').trim();
    return invokeDesktopChannel('runtime-open-customer-portrait-panel', {
      platform,
      accountId: instanceId,
      instanceId,
      viewId: `${platform}-workspace-${instanceId}`,
      occurredAt: new Date().toISOString()
    });
  },
  async closeWorkspaceCustomerPortraitPanel(args) {
    const platform = String(args?.platform ?? '').trim();
    const instanceId = String(args?.instanceId ?? '').trim();
    return invokeDesktopChannel('runtime-close-customer-portrait-panel', {
      platform,
      accountId: instanceId,
      instanceId,
      viewId: `${platform}-workspace-${instanceId}`,
      occurredAt: new Date().toISOString()
    });
  },
  async closeWorkspaceContactProfilePanel(args) {
    const platform = String(args?.platform ?? '').trim();
    const instanceId = String(args?.instanceId ?? '').trim();
    return invokeDesktopChannel('runtime-close-contact-profile-panel', {
      platform,
      accountId: instanceId,
      instanceId,
      viewId: `${platform}-workspace-${instanceId}`,
      occurredAt: new Date().toISOString()
    });
  },
  async previewQuickPhraseImport(args) {
    return invokeDesktopChannel('quick-phrase-import-preview', args);
  },
  async previewQuickPhraseImportFile(args) {
    return invokeDesktopChannel('quick-phrase-import-preview-file', args);
  },
  async commitQuickPhraseImport(args) {
    return invokeDesktopChannel('quick-phrase-import-commit', args);
  },
  async generateQuickPhraseTitle(args) {
    return invokeDesktopChannel('quick-phrase-title-generate', args);
  },
  async exportQuickPhrases() {
    return invokeDesktopChannel('quick-phrase-export');
  },
  async openQuickPhraseEditWindow(args) {
    return invokeDesktopChannel('open-quick-phrase-edit-window', args);
  },
  async getQuickPhraseEditWindowPayload() {
    return invokeDesktopChannel('get-quick-phrase-edit-window-payload');
  },
  async closeQuickPhraseEditWindow() {
    return invokeDesktopChannel('close-quick-phrase-edit-window');
  },
  async notifyQuickPhraseEditWindowSaved(args) {
    return invokeDesktopChannel('notify-quick-phrase-edit-window-saved', args);
  },
  async openPlatformAutoRestorePromptWindow(args) {
    return invokeDesktopChannel('open-platform-auto-restore-prompt-window', args);
  },
  async getPlatformAutoRestorePromptWindowPayload() {
    return invokeDesktopChannel('get-platform-auto-restore-prompt-window-payload');
  },
  async getPlatformAutoRestoreSnapshot() {
    return invokeDesktopChannel('get-platform-auto-restore-snapshot');
  },
  async getPlatformAutoRestoreReadiness() {
    return invokeDesktopChannel('get-platform-auto-restore-readiness');
  },
  async startPlatformAutoRestore(args) {
    return invokeDesktopChannel('start-platform-auto-restore', args);
  },
  async submitPlatformAutoRestorePromptWindow(args) {
    await invokeDesktopChannel('submit-platform-auto-restore-prompt-window', args);
  },
  async closePlatformAutoRestorePromptWindow() {
    await invokeDesktopChannel('close-platform-auto-restore-prompt-window');
  },
  async getDesktopConfirmWindowPayload() {
    return invokeDesktopChannel('get-desktop-confirm-window-payload');
  },
  async submitDesktopConfirmWindow(args) {
    await invokeDesktopChannel('submit-desktop-confirm-window', args);
  },
  async closeDesktopConfirmWindow() {
    await invokeDesktopChannel('close-desktop-confirm-window');
  },
  async getAccountMenuWindowPayload() {
    return invokeDesktopChannel('get-account-menu-window-payload');
  },
  async submitAccountMenuWindowAction(args) {
    await invokeDesktopChannel('submit-account-menu-window-action', args);
  },
  async closeAccountMenuWindow() {
    await invokeDesktopChannel('close-account-menu-window');
  },
  async getPrivacyGuardWindowPayload() {
    return invokeDesktopChannel('get-privacy-guard-window-payload');
  },
  async submitPrivacyGuardUnlock(args) {
    return invokeDesktopChannel('submit-privacy-guard-unlock', args);
  },
  async requestPrivacyGuardMinimize() {
    await invokeDesktopChannel('request-privacy-guard-minimize');
  },
  async requestPrivacyGuardLogout(args) {
    await invokeDesktopChannel('request-privacy-guard-logout', args);
  },
  async closeChangePasswordWindow() {
    await invokeDesktopChannel('close-change-password-window');
  },
  onAnnouncementSnapshotChanged(listener) {
    const handler = (
      _event: Electron.IpcRendererEvent,
      snapshot: ClientAnnouncementSnapshotV1
    ) => {
      listener(snapshot);
    };
    return onDesktopChannel('announcement-snapshot-changed', handler);
  },
  onOpenWorkbenchToolRequested(listener) {
    const handler = (
      _event: Electron.IpcRendererEvent,
      args: { tool: 'quick-phrase' }
    ) => {
      listener(args);
    };
    return onDesktopChannel('open-workbench-tool-requested', handler);
  },
  onChangePasswordSucceeded(listener) {
    const handler = (
      _event: Electron.IpcRendererEvent,
      payload: { changed: boolean; occurredAt?: string }
    ) => {
      listener(payload);
    };
    return onDesktopChannel('change-password-succeeded', handler);
  },
  onQuickPhraseCapabilityChanged(listener) {
    const handler = (
      _event: Electron.IpcRendererEvent,
      snapshot: QuickPhraseCapabilitySnapshotV1
    ) => {
      listener(snapshot);
    };
    return onDesktopChannel('quick-phrase-capability-changed', handler);
  },
  onQuickPhraseSaved(listener) {
    const handler = (
      _event: Electron.IpcRendererEvent,
      payload: { phrase: QuickPhraseV1 }
    ) => {
      listener(payload);
    };
    return onDesktopChannel('quick-phrase-saved', handler);
  },
  onQuickPhraseEditWindowPayloadChanged(listener) {
    const handler = (
      _event: Electron.IpcRendererEvent,
      payload: QuickPhraseEditWindowPayload
    ) => {
      listener(payload);
    };
    return onDesktopChannel('quick-phrase-edit-window-payload-changed', handler);
  },
  onQuickPhraseEditWindowThemeChanged(listener) {
    const handler = (
      _event: Electron.IpcRendererEvent,
      payload: { theme: DesktopWindowTheme }
    ) => {
      listener(payload);
    };
    return onDesktopChannel('quick-phrase-edit-window-theme-changed', handler);
  },
  onPlatformAutoRestorePromptWindowThemeChanged(listener) {
    const handler = (
      _event: Electron.IpcRendererEvent,
      payload: { theme: DesktopWindowTheme }
    ) => {
      listener(payload);
    };
    return onDesktopChannel('platform-auto-restore-prompt-theme-changed', handler);
  },
  onPlatformAutoRestoreSnapshotChanged(listener) {
    const handler = (
      _event: Electron.IpcRendererEvent,
      snapshot: PlatformAutoRestoreSnapshot
    ) => {
      listener(snapshot);
    };
    return onDesktopChannel('platform-auto-restore-snapshot-changed', handler);
  },
  onPlatformAutoRestoreReadinessChanged(listener) {
    const handler = (
      _event: Electron.IpcRendererEvent,
      snapshot: PlatformAutoRestoreReadinessSnapshot
    ) => {
      listener(snapshot);
    };
    return onDesktopChannel('platform-auto-restore-readiness-changed', handler);
  },
  onDesktopConfirmWindowThemeChanged(listener) {
    const handler = (
      _event: Electron.IpcRendererEvent,
      payload: { theme: DesktopWindowTheme }
    ) => {
      listener(payload);
    };
    return onDesktopChannel('desktop-confirm-window-theme-changed', handler);
  },
  onAccountMenuWindowPayloadChanged(listener) {
    const handler = (
      _event: Electron.IpcRendererEvent,
      payload: AccountMenuWindowPayload
    ) => {
      listener(payload);
    };
    return onDesktopChannel('account-menu-window-payload-changed', handler);
  },
  onAccountMenuWindowThemeChanged(listener) {
    const handler = (
      _event: Electron.IpcRendererEvent,
      payload: { theme: DesktopWindowTheme }
    ) => {
      listener(payload);
    };
    return onDesktopChannel('account-menu-window-theme-changed', handler);
  },
  onPrivacyGuardWindowPayloadChanged(listener) {
    const handler = (
      _event: Electron.IpcRendererEvent,
      payload: PrivacyGuardWindowPayload
    ) => {
      listener(payload);
    };
    return onDesktopChannel('privacy-guard-window-payload-changed', handler);
  },
  onPrivacyGuardWindowThemeChanged(listener) {
    const handler = (
      _event: Electron.IpcRendererEvent,
      payload: { theme: DesktopWindowTheme }
    ) => {
      listener(payload);
    };
    return onDesktopChannel('privacy-guard-window-theme-changed', handler);
  },
  onChangePasswordWindowThemeChanged(listener) {
    const handler = (
      _event: Electron.IpcRendererEvent,
      payload: { theme: DesktopWindowTheme }
    ) => {
      listener(payload);
    };
    return onDesktopChannel('change-password-window-theme-changed', handler);
  },
  onSupportFeedbackThemeChanged(listener) {
    const handler = (
      _event: Electron.IpcRendererEvent,
      payload: { theme: DesktopWindowTheme }
    ) => {
      listener(payload);
    };
    return onDesktopChannel('support-feedback-theme-changed', handler);
  },
  onDuplicateFanDetectionThemeChanged(listener) {
    const handler = (
      _event: Electron.IpcRendererEvent,
      payload: { theme: DesktopWindowTheme }
    ) => {
      listener(payload);
    };
    return onDesktopChannel('duplicate-fan-detection-theme-changed', handler);
  },
  async confirmContactProfileContextSwitch(args) {
    return invokeDesktopChannel('contact-profile-confirm-context-switch', args);
  },
  async forceWorkspaceRuntimeProbe(args) {
    return invokeDesktopChannel('force-workspace-runtime-probe', args);
  },
  async forceWorkspaceRuntimeReinject(args) {
    return invokeDesktopChannel('force-workspace-runtime-reinject', args);
  },
  async openSupportFeedbackWindow(args) {
    return invokeDesktopChannel('open-support-feedback-window', args);
  },
  async openAppUpdateWindow(args) {
    return invokeDesktopChannel('open-app-update-window', args);
  },
  async openAppUpdateWindowAndCheck(args) {
    return invokeDesktopChannel('open-app-update-window-and-check', args);
  },
  async openPluginDiagnosticsWindow(args) {
    return invokeDesktopChannel('open-plugin-diagnostics-window', args);
  },
  async getAppUpdateState() {
    return invokeDesktopChannel('get-app-update-state');
  },
  async checkForAppUpdate(args) {
    return invokeDesktopChannel('check-for-app-update', args);
  },
  async setBetaAppUpdateEnabled(args) {
    return invokeDesktopChannel('set-beta-app-update-enabled', args);
  },
  async loadMoreAppUpdateHistory() {
    return invokeDesktopChannel('load-more-app-update-history');
  },
  async downloadAppUpdate() {
    return invokeDesktopChannel('download-app-update');
  },
  async openAppUpdatePackageDownload(args) {
    return invokeDesktopChannel('open-app-update-package-download', args);
  },
  async cancelAppUpdateDownload() {
    return invokeDesktopChannel('cancel-app-update-download');
  },
  async openDownloadedAppUpdate() {
    return invokeDesktopChannel('open-downloaded-app-update');
  },
  async ignoreAppUpdateVersion(args) {
    return invokeDesktopChannel('ignore-app-update-version', args);
  },
  onAppUpdateStateChanged(listener) {
    const handler = (
      _event: Electron.IpcRendererEvent,
      state: DesktopAppUpdateStateV1
    ) => {
      listener(state);
    };
    return onDesktopChannel('app-update-state-changed', handler);
  },
  onAppUpdateThemeChanged(listener) {
    const handler = (
      _event: Electron.IpcRendererEvent,
      payload: { theme: DesktopWindowTheme }
    ) => {
      listener(payload);
    };
    return onDesktopChannel('app-update-theme-changed', handler);
  },
  async openDuplicateFanDetectionWindow(args) {
    return invokeDesktopChannel('open-duplicate-fan-detection-window', args);
  },
  async openWhatsAppDuplicateFanDetailWindow(args) {
    return invokeDesktopChannel('open-whatsapp-duplicate-fan-detail-window', args);
  },
  async getWhatsAppDuplicateFanDetailWindowPayload() {
    return invokeDesktopChannel('get-whatsapp-duplicate-fan-detail-window-payload');
  },
  onWhatsAppDuplicateFanDetailWindowPayloadChanged(listener) {
    const handler = (
      _event: Electron.IpcRendererEvent,
      payload: WhatsAppDuplicateFanDetailWindowPayloadV1
    ) => {
      listener(payload);
    };
    return onDesktopChannel('whatsapp-duplicate-fan-detail-payload-changed', handler);
  },
  onWhatsAppDuplicateFanDetailThemeChanged(listener) {
    const handler = (
      _event: Electron.IpcRendererEvent,
      payload: { theme: DesktopWindowTheme }
    ) => {
      listener(payload);
    };
    return onDesktopChannel('whatsapp-duplicate-fan-detail-theme-changed', handler);
  },
  onContactProfileFocusRequest(listener) {
    const handler = (
      _event: Electron.IpcRendererEvent,
      request: DesktopContactProfileFocusRequest
    ) => {
      listener(request);
    };
    return onDesktopChannel('contact-profile-focus-requested', handler);
  },
  onCurrentConversationDecorationChanged(listener) {
    const handler = (
      _event: Electron.IpcRendererEvent,
      payload: DesktopCurrentConversationDecorationChangedPayload
    ) => {
      listener(payload);
    };
    return onDesktopChannel('current-conversation-decoration-changed', handler);
  },
  onPlatformVisualReady(listener) {
    const handler = (
      _event: Electron.IpcRendererEvent,
      payload: DesktopPlatformVisualReadyPayload
    ) => {
      listener(payload);
    };
    return onDesktopChannel('platform-visual-ready', handler);
  },
  onPlatformUnreadCountChanged(listener) {
    const handler = (
      _event: Electron.IpcRendererEvent,
      payload: DesktopPlatformUnreadCountChangedPayload
    ) => {
      listener(payload);
    };
    return onDesktopChannel('platform-unread-count-changed', handler);
  },
  onPlatformObservedStateChanged(listener) {
    const handler = (
      _event: Electron.IpcRendererEvent,
      payload: DesktopPlatformObservedStateChangedPayload
    ) => {
      listener(payload);
    };
    return onDesktopChannel('platform-observed-state-changed', handler);
  },
  onContactProfileRefreshRequest(listener) {
    const handler = (
      _event: Electron.IpcRendererEvent,
      request: DesktopContactProfileRefreshRequest
    ) => {
      listener(request);
    };
    return onDesktopChannel('contact-profile-refresh-requested', handler);
  },
  async getNetworkLogSnapshot() {
    return invokeDesktopChannel('network-log-list');
  },
  async clearNetworkLogs() {
    return invokeDesktopChannel('network-log-clear');
  },
  async setNetworkLogEnabled(args) {
    return invokeDesktopChannel('network-log-set-enabled', args);
  },
  async openNetworkLogWindow(args) {
    return invokeDesktopChannel('network-log-open-window', args);
  },
  onNetworkLogEntry(listener) {
    const handler = (_event: Electron.IpcRendererEvent, entry: NetworkLogEntryV1) => {
      listener(entry);
    };
    return onDesktopChannel('network-log-entry', handler);
  },
  async getRuntimeSummary(args) {
    return invokeDesktopChannel('get-runtime-summary', args);
  },
  onEntitlementStatusBarChanged(listener) {
    const handler = (
      _event: Electron.IpcRendererEvent,
      payload: {
        reason: string;
        entitlement: NonNullable<HostRuntimeSnapshot['entitlement']>;
      }
    ) => {
      listener(payload);
    };
    return onDesktopChannel('entitlement-statusbar-changed', handler);
  },
  onConsumptionModePolicyChanged(listener) {
    const handler = (
      _event: Electron.IpcRendererEvent,
      payload: {
        reason: string;
        policy: DesktopConsumptionModePolicyV1 | null;
      }
    ) => {
      listener(payload);
    };
    return onDesktopChannel('consumption-mode-policy-changed', handler);
  }
};

const runtimeBridgeApi: RuntimeBridgeApi = {
  get target() {
    return runtimeTarget;
  },
  setTarget(target) {
    runtimeTarget = {
      platform: target.platform,
      viewId: target.viewId,
      accountId: target.accountId
    };
    return runtimeTarget;
  },
  async copyText(args) {
    if (!runtimeTarget) {
      throw new Error('runtime bridge target unavailable');
    }

    return invokeDesktopChannel('runtime-copy-text', {
      ...runtimeTarget,
      text: String(args?.text ?? ''),
      source: args?.source,
      messageId: args?.messageId,
      conversationId: args?.conversationId,
      occurredAt: args?.occurredAt ?? new Date().toISOString()
    });
  },
  async getWorkspaceZoomState() {
    if (!runtimeTarget) {
      throw new Error('runtime bridge target unavailable');
    }

    return invokeDesktopChannel('runtime-get-workspace-zoom-state', {
      ...runtimeTarget,
      occurredAt: new Date().toISOString()
    });
  },
  async requestWorkspaceZoom(args) {
    if (!runtimeTarget) {
      throw new Error('runtime bridge target unavailable');
    }

    return invokeDesktopChannel('runtime-request-workspace-zoom', {
      ...runtimeTarget,
      action: args?.action,
      occurredAt: new Date().toISOString()
    });
  },
  async emit(type, payload) {
    if (!runtimeTarget) {
      throw new Error('runtime bridge target unavailable');
    }

    await invokeDesktopChannel('runtime-emit', {
      ...runtimeTarget,
      occurredAt: new Date().toISOString(),
      type,
      payload
    });
  },
  async requestTranslationPreviewContext(args) {
    if (!runtimeTarget) {
      throw new Error('runtime bridge target unavailable');
    }

    return invokeDesktopChannel('runtime-request-translation-preview-context', {
      ...runtimeTarget,
      ...args
    });
  },
  async selectTranslationPreviewLanguage(args) {
    if (!runtimeTarget) {
      throw new Error('runtime bridge target unavailable');
    }

    return invokeDesktopChannel('runtime-select-translation-preview-language', {
      ...runtimeTarget,
      ...args
    });
  },
  async selectTranslationPreviewProvider(args) {
    if (!runtimeTarget) {
      throw new Error('runtime bridge target unavailable');
    }

    return invokeDesktopChannel('runtime-select-translation-preview-provider', {
      ...runtimeTarget,
      ...args
    });
  },
  async openLanguagePicker(args) {
    return invokeDesktopChannel('open-language-picker', args);
  },
  async requestLocalTranslationPreview(args) {
    if (!runtimeTarget) {
      throw new Error('runtime bridge target unavailable');
    }

    return invokeDesktopChannel('runtime-request-translation-preview', {
      ...runtimeTarget,
      ...args
    });
  },
  async requestConversationListDecorations(args) {
    if (!runtimeTarget) {
      throw new Error('runtime bridge target unavailable');
    }

    return invokeDesktopChannel('runtime-request-conversation-list-decorations', {
      ...runtimeTarget,
      occurredAt: new Date().toISOString(),
      currentAccountDisplayName: typeof args?.currentAccountDisplayName === 'string' ? args.currentAccountDisplayName : undefined,
      currentAccountUid: typeof args?.currentAccountUid === 'string' ? args.currentAccountUid : undefined,
      currentAccountPhone: typeof args?.currentAccountPhone === 'string' ? args.currentAccountPhone : undefined,
      rows: Array.isArray(args?.rows) ? args.rows : [],
      force: args?.force === true,
      decorationMode:
        args?.decorationMode === 'contact_only' || args?.decorationMode === 'duplicate_only'
          ? args.decorationMode
          : 'all'
    });
  },
  async loadContactProfilePanel(args) {
    if (!runtimeTarget) {
      throw new Error('runtime bridge target unavailable');
    }

    return invokeDesktopChannel('runtime-contact-profile-panel-load', {
      ...runtimeTarget,
      ...args,
      occurredAt: args.occurredAt ?? new Date().toISOString()
    });
  },
  async saveContactProfilePanel(args) {
    if (!runtimeTarget) {
      throw new Error('runtime bridge target unavailable');
    }

    return invokeDesktopChannel('runtime-contact-profile-panel-save', {
      ...runtimeTarget,
      ...args,
      occurredAt: args.occurredAt ?? new Date().toISOString()
    });
  },
  async setContactProfileSummaryVisibilityOverrides(overrides) {
    return invokeDesktopChannel('set-contact-profile-summary-visibility-overrides', overrides);
  },
  async requestSendGate(args) {
    if (!runtimeTarget) {
      throw new Error('runtime bridge target unavailable');
    }

    return invokeDesktopChannel('runtime-request-send-gate', {
      ...runtimeTarget,
      occurredAt: new Date().toISOString(),
      ...args
    });
  },
  async prepareOutgoing(args) {
    if (!runtimeTarget) {
      throw new Error('runtime bridge target unavailable');
    }

    return invokeDesktopChannel('runtime-prepare-outgoing', {
      ...runtimeTarget,
      ...args,
      occurredAt: args.occurredAt ?? new Date().toISOString()
    });
  },
  async injectComposerText(args) {
    if (!runtimeTarget) {
      throw new Error('runtime bridge target unavailable');
    }

    return invokeDesktopChannel('runtime-inject-composer-text', {
      ...runtimeTarget,
      text: String(args?.text ?? ''),
      replaceExisting: args?.replaceExisting !== false,
      occurredAt: args?.occurredAt ?? new Date().toISOString()
    });
  },
  async openExternalLinkPopup(args) {
    if (!runtimeTarget) {
      throw new Error('runtime bridge target unavailable');
    }

    return invokeDesktopChannel('runtime-open-external-link-popup', {
      ...runtimeTarget,
      url: args.url,
      source: args.source ?? 'message-link',
      occurredAt: args.occurredAt ?? new Date().toISOString()
    });
  },
  async resolveMessageDisplayTranslations(args) {
    if (!runtimeTarget) {
      throw new Error('runtime bridge target unavailable');
    }

    return invokeDesktopChannel('runtime-resolve-message-display-translations', {
      ...runtimeTarget,
      ...args,
      occurredAt: args.occurredAt ?? new Date().toISOString()
    });
  },
  async requestAIMessageDisplayRetranslate(args) {
    if (!runtimeTarget) {
      throw new Error('runtime bridge target unavailable');
    }

    return invokeDesktopChannel('runtime-ai-message-display-retranslate', {
      ...runtimeTarget,
      ...args,
      occurredAt: args.occurredAt ?? new Date().toISOString()
    });
  },
  async requestAIMessageDisplayRetranslateAvailability(args) {
    if (!runtimeTarget) {
      throw new Error('runtime bridge target unavailable');
    }

    return invokeDesktopChannel('runtime-ai-message-display-retranslate-availability', {
      ...runtimeTarget,
      ...(args ?? {}),
      occurredAt: args?.occurredAt ?? new Date().toISOString()
    });
  },
  async requestAIComposerAssist(args) {
    if (!runtimeTarget) {
      throw new Error('runtime bridge target unavailable');
    }

    return invokeDesktopChannel('runtime-ai-composer-assist', {
      ...runtimeTarget,
      ...args,
      occurredAt: args.occurredAt ?? new Date().toISOString()
    });
  },
  async requestAIComposerAssistAvailability(args) {
    if (!runtimeTarget) {
      throw new Error('runtime bridge target unavailable');
    }

    return invokeDesktopChannel('runtime-ai-composer-assist-availability', {
      ...runtimeTarget,
      ...(args ?? {}),
      occurredAt: args?.occurredAt ?? new Date().toISOString()
    });
  },
  async getQuickPhraseCapability(args) {
    if (!runtimeTarget) {
      throw new Error('runtime bridge target unavailable');
    }

    return invokeDesktopChannel('runtime-quick-phrase-get-capability', {
      ...runtimeTarget,
      occurredAt: new Date().toISOString(),
      forceRefresh: args?.forceRefresh === true
    });
  },
  async listQuickPhraseCategories() {
    if (!runtimeTarget) {
      throw new Error('runtime bridge target unavailable');
    }

    return invokeDesktopChannel('runtime-quick-phrase-list-categories', {
      ...runtimeTarget,
      occurredAt: new Date().toISOString()
    });
  },
  async listQuickPhrases(args) {
    if (!runtimeTarget) {
      throw new Error('runtime bridge target unavailable');
    }

    return invokeDesktopChannel('runtime-quick-phrase-list', {
      ...runtimeTarget,
      occurredAt: new Date().toISOString(),
      q: args?.q,
      categoryId: args?.categoryId,
      status: args?.status,
      phrasePlatform: args?.platform,
      replyType: args?.replyType,
      tag: args?.tag,
      ownerQuery: args?.ownerQuery,
      sortBy: args?.sortBy,
      sortDirection: args?.sortDirection,
      pinnedFirst: args?.pinnedFirst,
      limit: args?.limit,
      offset: args?.offset
    });
  },
  async markQuickPhraseUsage(args) {
    if (!runtimeTarget) {
      throw new Error('runtime bridge target unavailable');
    }

    return invokeDesktopChannel('runtime-quick-phrase-mark-usage', {
      ...runtimeTarget,
      phraseId: String(args?.phraseId ?? ''),
      occurredAt: args?.occurredAt ?? new Date().toISOString()
    });
  },
  async createSupportTicket(args) {
    return invokeDesktopChannel('support-create-ticket', args);
  },
  async selectSupportAttachments() {
    return invokeDesktopChannel('support-select-attachments');
  },
  async listMySupportTickets() {
    return invokeDesktopChannel('support-list-my-tickets');
  },
  async getMySupportTicket(args) {
    return invokeDesktopChannel('support-get-my-ticket', args);
  },
  async addMySupportTicketMessage(args) {
    return invokeDesktopChannel('support-add-my-message', args);
  },
  async getSupportAttachmentPreview(args) {
    return invokeDesktopChannel('support-get-attachment-preview', args);
  },
  async generateCustomerPortrait(args) {
    if (!runtimeTarget) {
      throw new Error('runtime bridge target unavailable');
    }

    return invokeDesktopChannel('runtime-customer-portrait-generate', {
      ...runtimeTarget,
      ...(args ?? {}),
      occurredAt: new Date().toISOString()
    });
  },
  async listCustomerPortraits(args) {
    if (!runtimeTarget) {
      throw new Error('runtime bridge target unavailable');
    }

    return invokeDesktopChannel('runtime-customer-portrait-list', {
      ...runtimeTarget,
      ...(args ?? {}),
      occurredAt: new Date().toISOString()
    });
  },
  async refreshCustomerPortrait(args) {
    if (!runtimeTarget) {
      throw new Error('runtime bridge target unavailable');
    }

    return invokeDesktopChannel('runtime-customer-portrait-refresh', {
      ...runtimeTarget,
      portraitId: String(args?.portraitId ?? ''),
      occurredAt: new Date().toISOString()
    });
  },
  async updateCustomerPortrait(args) {
    if (!runtimeTarget) {
      throw new Error('runtime bridge target unavailable');
    }

    return invokeDesktopChannel('runtime-customer-portrait-patch', {
      ...runtimeTarget,
      portraitId: String(args?.portraitId ?? ''),
      title: args?.title,
      isPrimary: args?.isPrimary,
      occurredAt: new Date().toISOString()
    });
  },
  async deleteCustomerPortrait(args) {
    if (!runtimeTarget) {
      throw new Error('runtime bridge target unavailable');
    }

    return invokeDesktopChannel('runtime-customer-portrait-delete', {
      ...runtimeTarget,
      portraitId: String(args?.portraitId ?? ''),
      occurredAt: new Date().toISOString()
    });
  },
  async log(level, message, extra) {
    if (!runtimeTarget) {
      throw new Error('runtime bridge target unavailable');
    }

    await invokeDesktopChannel('runtime-log', {
      ...runtimeTarget,
      occurredAt: new Date().toISOString(),
      level,
      message,
      extra
    });
  }
};

const windowApi: DesktopWindowApi = {
  async getState() {
    return invokeWindowChannel('get-state');
  },
  async minimize() {
    await invokeWindowChannel('minimize');
  },
  async maximize() {
    await invokeWindowChannel('maximize');
  },
  async unmaximize() {
    await invokeWindowChannel('unmaximize');
  },
  async toggleMaximize() {
    return invokeWindowChannel('toggle-maximize');
  },
  async toggleDevTools() {
    await invokeWindowChannel('toggle-devtools');
  },
  async setAlwaysOnTop(enabled) {
    return invokeWindowChannel('set-always-on-top', enabled);
  },
  async close() {
    await invokeWindowChannel('close');
  },
  onStateChanged(listener) {
    const handler = (_event: Electron.IpcRendererEvent, state: DesktopWindowState) => {
      listener(state);
    };
    return onWindowChannel('state-changed', handler);
  }
};

contextBridge.exposeInMainWorld('kt4Desktop', bridgeApi);
contextBridge.exposeInMainWorld('kt4RuntimeBridge', runtimeBridgeApi);
contextBridge.exposeInMainWorld('kt4Window', windowApi);
