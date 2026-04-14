import { contextBridge, ipcRenderer } from 'electron';
import type {
  ConversationArchiveQueryAssetUploadQueueInputV1,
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
  ContactProfileFieldSchemaSetV1,
  ContactProfileListItemV1,
  ContactProfileListRequestV1,
  ContactProfileListResponseV1,
  ContactProfileSyncStatusV1,
  ContactTagSchemaV1,
  ContactTagValuesResponseV1,
  DebugSessionV1,
  DesktopPlatformPortDialogPayloadV1,
  DesktopPlatformPortDialogResultV1,
  DesktopPlatformPortDialogSubmitArgsV1,
  PatchContactTagValuesRequestV1,
  RegistryResolveRequestV1,
  RegistryResolveResponseV1,
  LocalTranslationPreviewRequestV1,
  LocalTranslationPreviewResultV1,
  UpdateContactProfileRequestV1,
  UpdateContactProfileResponseV1
} from '@kt3/contracts';
import type { HostPluginResolutionSnapshot, HostRuntimeSnapshot } from '@kt3/host-core';
import type {
  DesktopAuthSnapshotV1,
  DesktopLocalPersistenceSnapshotV1,
  DesktopLoginDiagnosticsV1,
  DesktopPlatformInstanceStatusV1,
  RuntimeConversationListDecorationsResultV1,
  RuntimeBridgeLogSignalV1,
  RuntimeBridgeTargetMetaV1,
  RuntimeComposerTextInjectionResultV1,
  RuntimeInjectionSignalTypeV1,
  RuntimeMessageDisplayTranslationResolveRequestV1,
  RuntimeMessageDisplayTranslationResolveResultV1,
  RuntimeOutgoingPrepareRequestV1,
  RuntimeOutgoingPrepareResultV1,
  RuntimeSendGateResultV1
} from '@kt3/contracts';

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

export interface DesktopBridgeApi {
  version: string;
  ping(): string;
  getAuthSnapshot(): Promise<DesktopAuthSnapshotV1>;
  getLoginDiagnostics(): Promise<DesktopLoginDiagnosticsV1>;
  login(args: { username: string; password: string }): Promise<DesktopAuthSnapshotV1>;
  logout(): Promise<DesktopAuthSnapshotV1>;
  getLocalPersistenceSnapshot(): Promise<DesktopLocalPersistenceSnapshotV1>;
  getConversationArchiveSnapshot(): Promise<DesktopConversationArchiveSnapshot>;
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
  setWorkspaceSection(section: 'home' | 'platform' | 'user' | 'settings' | 'teams'): Promise<DesktopLocalPersistenceSnapshotV1>;
  openLanguagePicker(args: {
    locale: 'zh-CN' | 'en-US';
    field: 'account' | 'customer' | 'ui';
    selectedValue?: string | null;
  }): Promise<string | null>;
  openAnnouncementsPanel(args: {
    locale: 'zh-CN' | 'en-US';
  }): Promise<void>;
  resizeAnnouncementsPanel(args: {
    height: number;
  }): Promise<void>;
  openPlatformPortDialog(args: DesktopPlatformPortDialogPayloadV1): Promise<DesktopPlatformPortDialogResultV1 | null>;
  getPlatformPortDialogPayload(): Promise<DesktopPlatformPortDialogPayloadV1>;
  submitPlatformPortDialog(args: DesktopPlatformPortDialogSubmitArgsV1): Promise<void>;
  cancelPlatformPortDialog(): Promise<void>;
  submitLanguagePicker(args: { value: string }): Promise<void>;
  cancelLanguagePicker(): Promise<void>;
  createPlatformInstance(args: {
    platform: string;
    displayName?: string;
    navVisible?: boolean;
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
  releasePlatformInstance(args: { instanceId: string }): Promise<DesktopLocalPersistenceSnapshotV1>;
  archivePlatformInstance(args: { instanceId: string }): Promise<DesktopLocalPersistenceSnapshotV1>;
  activatePlatformInstance(args: { platform: string; instanceId?: string | null }): Promise<DesktopLocalPersistenceSnapshotV1>;
  refreshPlatformInstance(args: { platform: string; instanceId: string }): Promise<DesktopLocalPersistenceSnapshotV1>;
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
  resolvePluginRegistry(args?: {
    correlationId?: string;
    overrides?: Partial<RegistryResolveRequestV1>;
  }): Promise<RegistryResolveResponseV1>;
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
  upsertContactProfileAccount(args: {
    accountId: string;
    payload: ContactProfileAccountSnapshotV1;
  }): Promise<ContactProfileAccountV1>;
  getContactProfileAccount(args: { accountId: string }): Promise<ContactProfileAccountV1>;
  listContactProfiles(args: ContactProfileListRequestV1): Promise<ContactProfileListResponseV1>;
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
  updateContactProfile(args: {
    accountId: string;
    contactId: string;
    payload: UpdateContactProfileRequestV1;
  }): Promise<UpdateContactProfileResponseV1>;
  getContactProfileFieldSchemas(args?: { version?: string | null }): Promise<ContactProfileFieldSchemaSetV1>;
  upsertContactProfileFieldSchemas(args: { payload: ContactProfileFieldSchemaSetV1 }): Promise<ContactProfileFieldSchemaSetV1>;
  refreshContactProfileConversationDecorations(args?: {
    platform?: string | null;
    instanceId?: string | null;
  }): Promise<void>;
  getContactTagSchema(args?: { version?: string | null }): Promise<ContactTagSchemaV1>;
  upsertContactTagSchema(args: { payload: ContactTagSchemaV1 }): Promise<ContactTagSchemaV1>;
  getContactTagValues(args: { accountId: string; contactId: string }): Promise<ContactTagValuesResponseV1>;
  patchContactTagValues(args: {
    accountId: string;
    contactId: string;
    payload: PatchContactTagValuesRequestV1;
  }): Promise<ContactTagValuesResponseV1>;
  getContactProfileSyncStatus(args: { accountId: string }): Promise<ContactProfileSyncStatusV1>;
  triggerContactProfileLegacyImport(args: { accountId: string }): Promise<ContactProfileSyncStatusV1>;
  confirmContactProfileContextSwitch(args: {
    locale: 'zh-CN' | 'en-US';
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
  onContactProfileFocusRequest(
    listener: (request: DesktopContactProfileFocusRequest) => void
  ): () => void;
  getRuntimeSummary(): Promise<HostRuntimeSnapshot>;
}

export interface DesktopWindowState {
  platform: NodeJS.Platform;
  isMaximized: boolean;
  isFullScreen: boolean;
  isFocused: boolean;
}

export interface DesktopWindowApi {
  getState(): Promise<DesktopWindowState>;
  minimize(): Promise<void>;
  maximize(): Promise<void>;
  unmaximize(): Promise<void>;
  toggleMaximize(): Promise<DesktopWindowState>;
  toggleDevTools(): Promise<void>;
  close(): Promise<void>;
  onStateChanged(listener: (state: DesktopWindowState) => void): () => void;
}

export interface RuntimeBridgeApi {
  target: RuntimeBridgeTargetMetaV1 | null;
  setTarget(target: RuntimeBridgeTargetMetaV1): RuntimeBridgeTargetMetaV1;
  emit(type: RuntimeInjectionSignalTypeV1, payload: Record<string, unknown>): Promise<void>;
  requestTranslationPreviewContext(
    args: ConversationTranslationPreviewContextRequestV1
  ): Promise<ConversationTranslationPreviewContextV1>;
  selectTranslationPreviewLanguage(
    args: ConversationTranslationPreviewLanguageSelectionRequestV1
  ): Promise<ConversationTranslationPreviewLanguageSelectionResultV1>;
  selectTranslationPreviewProvider(
    args: ConversationTranslationPreviewProviderSelectionRequestV1
  ): Promise<ConversationTranslationPreviewProviderSelectionResultV1>;
  requestLocalTranslationPreview(
    args: Omit<LocalTranslationPreviewRequestV1, 'platform' | 'accountId'>
  ): Promise<LocalTranslationPreviewResultV1>;
  requestConversationListDecorations(args: {
    rows: ContactConversationListLookupV1[];
  }): Promise<RuntimeConversationListDecorationsResultV1>;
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
  resolveMessageDisplayTranslations(
    args: Omit<
      RuntimeMessageDisplayTranslationResolveRequestV1,
      'platform' | 'viewId' | 'accountId' | 'occurredAt'
    > & {
      occurredAt?: string;
    }
  ): Promise<RuntimeMessageDisplayTranslationResolveResultV1>;
  log(level: RuntimeBridgeLogSignalV1['level'], message: string, extra?: Record<string, unknown>): Promise<void>;
}

function resolveRuntimeTargetMeta(): RuntimeBridgeTargetMetaV1 | null {
  const argv = process.argv;
  const platformArg = argv.find((entry) => entry.startsWith('--kt3-runtime-platform='));
  const viewArg = argv.find((entry) => entry.startsWith('--kt3-runtime-view='));
  const accountArg = argv.find((entry) => entry.startsWith('--kt3-runtime-account='));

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

const bridgeApi: DesktopBridgeApi = {
  version: '3.6.0',
  ping() {
    return 'kt3-desktop-preload-ok';
  },
  async getAuthSnapshot() {
    return ipcRenderer.invoke('kt3-desktop:get-auth-snapshot');
  },
  async getLoginDiagnostics() {
    return ipcRenderer.invoke('kt3-desktop:get-login-diagnostics');
  },
  async login(args) {
    return ipcRenderer.invoke('kt3-desktop:auth-login', args);
  },
  async logout() {
    return ipcRenderer.invoke('kt3-desktop:auth-logout');
  },
  async getLocalPersistenceSnapshot() {
    return ipcRenderer.invoke('kt3-desktop:get-local-persistence-snapshot');
  },
  async getConversationArchiveSnapshot() {
    return ipcRenderer.invoke('kt3-desktop:get-conversation-archive-snapshot');
  },
  async getConversationAssetRuntimeSnapshot() {
    return ipcRenderer.invoke('kt3-desktop:get-conversation-asset-runtime-snapshot');
  },
  async getConversationAssetProcessingSnapshot() {
    return ipcRenderer.invoke('kt3-desktop:get-conversation-asset-processing-snapshot');
  },
  async runConversationAssetProcessingReconcile() {
    return ipcRenderer.invoke('kt3-desktop:run-conversation-asset-processing-reconcile');
  },
  async transitionConversationAssetRuntime(args) {
    return ipcRenderer.invoke('kt3-desktop:conversation-asset-runtime-transition', args);
  },
  async openConversationArchiveConversation(args) {
    return ipcRenderer.invoke('kt3-desktop:conversation-archive-open-conversation', args);
  },
  async queryConversationArchiveAssetUploadQueue(args) {
    return ipcRenderer.invoke('kt3-desktop:conversation-archive-query-asset-upload-queue', args);
  },
  async queryConversationArchiveContext(args) {
    return ipcRenderer.invoke('kt3-desktop:conversation-archive-query-context', args);
  },
  async setSecondaryNavMode(mode) {
    return ipcRenderer.invoke('kt3-desktop:set-secondary-nav-mode', mode);
  },
  async setSecondaryNavWidth(width) {
    return ipcRenderer.invoke('kt3-desktop:set-secondary-nav-width', width);
  },
  async setPlatformAsideWidth(width) {
    return ipcRenderer.invoke('kt3-desktop:set-platform-aside-width', width);
  },
  async setWorkspaceZoomFactor(zoomFactor) {
    return ipcRenderer.invoke('kt3-desktop:set-workspace-zoom-factor', zoomFactor);
  },
  async setWorkspaceSection(section) {
    return ipcRenderer.invoke('kt3-desktop:set-workspace-section', section);
  },
  async openLanguagePicker(args) {
    return ipcRenderer.invoke('kt3-desktop:open-language-picker', args);
  },
  async openAnnouncementsPanel(args) {
    await ipcRenderer.invoke('kt3-desktop:open-announcements-panel', args);
  },
  async resizeAnnouncementsPanel(args) {
    await ipcRenderer.invoke('kt3-desktop:resize-announcements-panel', args);
  },
  async openPlatformPortDialog(args) {
    return ipcRenderer.invoke('kt3-desktop:open-platform-port-dialog', args);
  },
  async getPlatformPortDialogPayload() {
    return ipcRenderer.invoke('kt3-desktop:get-platform-port-dialog-payload');
  },
  async submitPlatformPortDialog(args) {
    await ipcRenderer.invoke('kt3-desktop:submit-platform-port-dialog', args);
  },
  async cancelPlatformPortDialog() {
    await ipcRenderer.invoke('kt3-desktop:cancel-platform-port-dialog');
  },
  async submitLanguagePicker(args) {
    await ipcRenderer.invoke('kt3-desktop:submit-language-picker', args);
  },
  async cancelLanguagePicker() {
    await ipcRenderer.invoke('kt3-desktop:cancel-language-picker');
  },
  async createPlatformInstance(args) {
    return ipcRenderer.invoke('kt3-desktop:create-platform-instance', args);
  },
  async updatePlatformInstance(args) {
    return ipcRenderer.invoke('kt3-desktop:update-platform-instance', args);
  },
  async setPlatformInstanceNavVisibility(args) {
    return ipcRenderer.invoke('kt3-desktop:set-platform-instance-nav-visibility', args);
  },
  async releasePlatformInstance(args) {
    return ipcRenderer.invoke('kt3-desktop:release-platform-instance', args);
  },
  async archivePlatformInstance(args) {
    return ipcRenderer.invoke('kt3-desktop:archive-platform-instance', args);
  },
  async activatePlatformInstance(args) {
    return ipcRenderer.invoke('kt3-desktop:activate-platform-instance', args);
  },
  async refreshPlatformInstance(args) {
    return ipcRenderer.invoke('kt3-desktop:refresh-platform-instance', args);
  },
  async setWorkspaceBrowserState(args) {
    await ipcRenderer.invoke('kt3-desktop:set-workspace-browser-state', args);
  },
  async resolvePluginRegistry(args) {
    return ipcRenderer.invoke('kt3-desktop:plugin-resolve-official', args);
  },
  async createAndAttachPluginDebugOverride(args) {
    return ipcRenderer.invoke('kt3-desktop:plugin-create-debug-session', args);
  },
  async attachPluginDebugOverride(args) {
    return ipcRenderer.invoke('kt3-desktop:plugin-attach-debug-override', args);
  },
  async clearPluginDebugOverride() {
    return ipcRenderer.invoke('kt3-desktop:plugin-clear-debug-override');
  },
  async getPluginResolutionSnapshot() {
    return ipcRenderer.invoke('kt3-desktop:get-plugin-resolution-snapshot');
  },
  async upsertContactProfileAccount(args) {
    return ipcRenderer.invoke('kt3-desktop:contact-profile-upsert-account', args);
  },
  async getContactProfileAccount(args) {
    return ipcRenderer.invoke('kt3-desktop:contact-profile-get-account', args);
  },
  async listContactProfiles(args) {
    return ipcRenderer.invoke('kt3-desktop:contact-profile-list-contacts', args);
  },
  async findCachedContactProfileMatch(args) {
    return ipcRenderer.invoke('kt3-desktop:contact-profile-find-cached-match', args);
  },
  async resolveObservedContactProfileConversation(args) {
    return ipcRenderer.invoke('kt3-desktop:contact-profile-resolve-observed-conversation', args);
  },
  async hydrateContactProfileListItems(args) {
    return ipcRenderer.invoke('kt3-desktop:contact-profile-hydrate-list-items', args);
  },
  async getContactProfile(args) {
    return ipcRenderer.invoke('kt3-desktop:contact-profile-get-contact', args);
  },
  async createContactProfile(args) {
    return ipcRenderer.invoke('kt3-desktop:contact-profile-create-contact', args);
  },
  async updateContactProfile(args) {
    return ipcRenderer.invoke('kt3-desktop:contact-profile-update-contact', args);
  },
  async getContactProfileFieldSchemas(args) {
    return ipcRenderer.invoke('kt3-desktop:contact-profile-get-field-schemas', args);
  },
  async upsertContactProfileFieldSchemas(args) {
    return ipcRenderer.invoke('kt3-desktop:contact-profile-upsert-field-schemas', args);
  },
  async refreshContactProfileConversationDecorations(args) {
    await ipcRenderer.invoke('kt3-desktop:contact-profile-refresh-conversation-decorations', args);
  },
  async getContactTagSchema(args) {
    return ipcRenderer.invoke('kt3-desktop:contact-profile-get-tag-schema', args);
  },
  async upsertContactTagSchema(args) {
    return ipcRenderer.invoke('kt3-desktop:contact-profile-upsert-tag-schema', args);
  },
  async getContactTagValues(args) {
    return ipcRenderer.invoke('kt3-desktop:contact-profile-get-contact-tag-values', args);
  },
  async patchContactTagValues(args) {
    return ipcRenderer.invoke('kt3-desktop:contact-profile-patch-contact-tag-values', args);
  },
  async getContactProfileSyncStatus(args) {
    return ipcRenderer.invoke('kt3-desktop:contact-profile-get-sync-status', args);
  },
  async triggerContactProfileLegacyImport(args) {
    return ipcRenderer.invoke('kt3-desktop:contact-profile-trigger-legacy-import', args);
  },
  async confirmContactProfileContextSwitch(args) {
    return ipcRenderer.invoke('kt3-desktop:contact-profile-confirm-context-switch', args);
  },
  async forceWorkspaceRuntimeProbe(args) {
    return ipcRenderer.invoke('kt3-desktop:force-workspace-runtime-probe', args);
  },
  async forceWorkspaceRuntimeReinject(args) {
    return ipcRenderer.invoke('kt3-desktop:force-workspace-runtime-reinject', args);
  },
  onContactProfileFocusRequest(listener) {
    const handler = (
      _event: Electron.IpcRendererEvent,
      request: DesktopContactProfileFocusRequest
    ) => {
      listener(request);
    };
    ipcRenderer.on('kt3-desktop:contact-profile-focus-requested', handler);
    return () => {
      ipcRenderer.removeListener('kt3-desktop:contact-profile-focus-requested', handler);
    };
  },
  async getRuntimeSummary() {
    return ipcRenderer.invoke('kt3-desktop:get-runtime-summary');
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
  async emit(type, payload) {
    if (!runtimeTarget) {
      throw new Error('runtime bridge target unavailable');
    }

    await ipcRenderer.invoke('kt3-desktop:runtime-emit', {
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

    return ipcRenderer.invoke('kt3-desktop:runtime-request-translation-preview-context', {
      ...runtimeTarget,
      ...args
    });
  },
  async selectTranslationPreviewLanguage(args) {
    if (!runtimeTarget) {
      throw new Error('runtime bridge target unavailable');
    }

    return ipcRenderer.invoke('kt3-desktop:runtime-select-translation-preview-language', {
      ...runtimeTarget,
      ...args
    });
  },
  async selectTranslationPreviewProvider(args) {
    if (!runtimeTarget) {
      throw new Error('runtime bridge target unavailable');
    }

    return ipcRenderer.invoke('kt3-desktop:runtime-select-translation-preview-provider', {
      ...runtimeTarget,
      ...args
    });
  },
  async requestLocalTranslationPreview(args) {
    if (!runtimeTarget) {
      throw new Error('runtime bridge target unavailable');
    }

    return ipcRenderer.invoke('kt3-desktop:runtime-request-translation-preview', {
      ...runtimeTarget,
      ...args
    });
  },
  async requestConversationListDecorations(args) {
    if (!runtimeTarget) {
      throw new Error('runtime bridge target unavailable');
    }

    return ipcRenderer.invoke('kt3-desktop:runtime-request-conversation-list-decorations', {
      ...runtimeTarget,
      occurredAt: new Date().toISOString(),
      rows: Array.isArray(args?.rows) ? args.rows : []
    });
  },
  async requestSendGate(args) {
    if (!runtimeTarget) {
      throw new Error('runtime bridge target unavailable');
    }

    return ipcRenderer.invoke('kt3-desktop:runtime-request-send-gate', {
      ...runtimeTarget,
      occurredAt: new Date().toISOString(),
      ...args
    });
  },
  async prepareOutgoing(args) {
    if (!runtimeTarget) {
      throw new Error('runtime bridge target unavailable');
    }

    return ipcRenderer.invoke('kt3-desktop:runtime-prepare-outgoing', {
      ...runtimeTarget,
      ...args,
      occurredAt: args.occurredAt ?? new Date().toISOString()
    });
  },
  async injectComposerText(args) {
    if (!runtimeTarget) {
      throw new Error('runtime bridge target unavailable');
    }

    return ipcRenderer.invoke('kt3-desktop:runtime-inject-composer-text', {
      ...runtimeTarget,
      text: String(args?.text ?? ''),
      replaceExisting: args?.replaceExisting !== false,
      occurredAt: args?.occurredAt ?? new Date().toISOString()
    });
  },
  async resolveMessageDisplayTranslations(args) {
    if (!runtimeTarget) {
      throw new Error('runtime bridge target unavailable');
    }

    return ipcRenderer.invoke('kt3-desktop:runtime-resolve-message-display-translations', {
      ...runtimeTarget,
      ...args,
      occurredAt: args.occurredAt ?? new Date().toISOString()
    });
  },
  async log(level, message, extra) {
    if (!runtimeTarget) {
      throw new Error('runtime bridge target unavailable');
    }

    await ipcRenderer.invoke('kt3-desktop:runtime-log', {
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
    return ipcRenderer.invoke('kt3-window:get-state');
  },
  async minimize() {
    await ipcRenderer.invoke('kt3-window:minimize');
  },
  async maximize() {
    await ipcRenderer.invoke('kt3-window:maximize');
  },
  async unmaximize() {
    await ipcRenderer.invoke('kt3-window:unmaximize');
  },
  async toggleMaximize() {
    return ipcRenderer.invoke('kt3-window:toggle-maximize');
  },
  async toggleDevTools() {
    await ipcRenderer.invoke('kt3-window:toggle-devtools');
  },
  async close() {
    await ipcRenderer.invoke('kt3-window:close');
  },
  onStateChanged(listener) {
    const handler = (_event: Electron.IpcRendererEvent, state: DesktopWindowState) => {
      listener(state);
    };

    ipcRenderer.on('kt3-window:state-changed', handler);

    return () => {
      ipcRenderer.removeListener('kt3-window:state-changed', handler);
    };
  }
};

contextBridge.exposeInMainWorld('kt3Desktop', bridgeApi);
contextBridge.exposeInMainWorld('kt3RuntimeBridge', runtimeBridgeApi);
contextBridge.exposeInMainWorld('kt3Window', windowApi);
