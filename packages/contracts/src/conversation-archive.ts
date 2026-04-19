export type ConversationArchiveStorageBackendV1 = 'sqlite';

export type ConversationAssetUploadStatusV1 =
  | 'pending_capture'
  | 'pending_upload'
  | 'uploaded'
  | 'failed';

export type ConversationAssetProcessingStatusV1 =
  | 'pending_capture'
  | 'staging_local'
  | 'pending_upload_authorization'
  | 'upload_authorized'
  | 'uploading_object_storage'
  | 'awaiting_asset_service_registration'
  | 'registering_asset_service'
  | 'uploaded'
  | 'retryable_failed'
  | 'permanent_failed';

export type ConversationAssetProcessingActionV1 =
  | 'capture_locally'
  | 'request_upload_authorization'
  | 'upload_object_storage'
  | 'register_asset_service'
  | 'retry'
  | 'none';

export interface ConversationTranslationReuseKeyV1 {
  platform: string;
  accountId: string;
  conversationId: string;
  messageId: string;
  sourceTextHash: string;
  targetLang: string;
  mode: string;
}

export type ConversationTranslationPurposeV1 = 'gap_fill' | 'outgoing_prepare' | 'message_display';

export interface ConversationArchiveTableCountsV1 {
  threadCount: number;
  messageEventCount: number;
  currentMessageCount: number;
  translationCount: number;
  assetCount: number;
  messageAssetCount: number;
  analysisSnapshotCount: number;
}

export interface ConversationArchiveAssetUploadSummaryV1 {
  pendingCaptureCount: number;
  pendingUploadCount: number;
  uploadedCount: number;
  failedCount: number;
}

export interface ConversationArchiveLastAppendV1 {
  platform: string;
  accountId: string;
  conversationId: string;
  eventType: string;
  messageId?: string | null;
  clientMessageId?: string | null;
  occurredAt: string;
  appendedAt: string;
}

export interface ConversationArchiveLastOpenConversationV1 {
  platform: string;
  accountId: string;
  conversationId: string;
  targetLang: string;
  mode: string;
  recentMessageCount: number;
  historicalTranslationCount: number;
  attachmentCount: number;
  reusableTranslationCount: number;
  gapFillRequestCount: number;
  openedAt: string;
}

export interface ConversationArchiveRuntimeSnapshotV1 {
  status: 'idle' | 'ready' | 'failed';
  backend: ConversationArchiveStorageBackendV1;
  storageVersion: number;
  relativePath: string;
  userId?: string | null;
  lastError?: string | null;
  counts: ConversationArchiveTableCountsV1;
  assetUploadSummary: ConversationArchiveAssetUploadSummaryV1;
  lastAppend?: ConversationArchiveLastAppendV1 | null;
  lastOpenConversation?: ConversationArchiveLastOpenConversationV1 | null;
}

export interface ConversationArchiveOpenConversationQueryInputV1 {
  platform: string;
  accountId: string;
  conversationId: string;
  recentMessageLimit: number;
  historicalTranslationLimit?: number;
  targetLang: string;
  mode: string;
}

export interface ConversationArchiveOpenConversationRecentMessageRowV1 {
  messageId: string;
  clientMessageId?: string | null;
  direction?: 'incoming' | 'outgoing' | null;
  senderRole?: 'self' | 'peer' | 'system' | 'unknown' | null;
  sourceText: string;
  sourceTextHash: string;
  translatedTextLatest?: string | null;
  translatedTargetLangLatest?: string | null;
  deliveredText?: string | null;
  deliveredLang?: string | null;
  translationStatusLatest?: string | null;
  deliveryStatusLatest?: string | null;
  sourceLangDetected?: string | null;
  messageState: string;
  attachmentCount: number;
  sentAt?: string | null;
  updatedAt?: string | null;
}

export interface ConversationArchiveThreadSummaryV1 {
  platform: string;
  instanceId: string;
  accountId: string;
  conversationId: string;
  peerId?: string | null;
  conversationTitle?: string | null;
  contactProfileContactId?: string | null;
  customerLanguageProfile?: string | null;
  firstObservedAt: string;
  lastObservedAt: string;
  lastMessageId?: string | null;
}

export interface ConversationArchiveOpenConversationSummaryV1 {
  recentMessageCount: number;
  incomingMessageCount: number;
  outgoingMessageCount: number;
  attachmentCount: number;
  attachmentProcessingSummary?: ConversationArchiveAttachmentProcessingSummaryV1;
  reusableTranslationCount: number;
  latestTranslationCount: number;
  missingTranslationCount: number;
  gapFillRequestCount: number;
}

export interface ConversationTranslationArchiveRecordV1 {
  translationId?: string | null;
  requestId?: string | null;
  translationPurpose?: ConversationTranslationPurposeV1;
  platform?: string;
  accountId?: string;
  conversationId?: string;
  messageId?: string;
  sourceText?: string;
  sourceLang?: string | null;
  targetLang?: string;
  translatedText: string;
  provider: string;
  mode?: string;
  contextDigest?: string | null;
  createdAt: string;
  reuseKey: ConversationTranslationReuseKeyV1;
}

export interface ConversationArchiveGapFillTranslationRequestV1 {
  platform: string;
  accountId: string;
  conversationId: string;
  messageId: string;
  sourceText: string;
  sourceTextHash: string;
  sourceLangDetected?: string | null;
  targetLang: string;
  mode: string;
  reuseKey: ConversationTranslationReuseKeyV1;
}

export interface ConversationArchiveOpenConversationItemV1 {
  message: ConversationArchiveOpenConversationRecentMessageRowV1;
  reuseKey: ConversationTranslationReuseKeyV1;
  reusableTranslation: ConversationTranslationArchiveRecordV1 | null;
  translationResolution: 'reused' | 'message_latest' | 'missing';
  resolvedTranslatedText?: string | null;
  needsGapFill: boolean;
}

export interface ConversationArchiveOpenConversationResultV1 {
  input: ConversationArchiveOpenConversationQueryInputV1;
  thread: ConversationArchiveThreadSummaryV1 | null;
  summary: ConversationArchiveOpenConversationSummaryV1;
  recentMessages: ConversationArchiveOpenConversationRecentMessageRowV1[];
  historicalTranslations: ConversationTranslationArchiveRecordV1[];
  items: ConversationArchiveOpenConversationItemV1[];
  gapFillRequests: ConversationArchiveGapFillTranslationRequestV1[];
  attachmentProcessingControl?: ConversationArchiveAttachmentProcessingControlV1;
}

export interface ConversationArchiveQueryConversationContextInputV1 {
  platform: string;
  accountId: string;
  conversationId: string;
  messageLimit: number;
  translatedMessageLimit?: number;
  attachmentLimit?: number;
  targetLang?: string;
  mode?: string;
}

export interface ConversationArchiveQueryConversationMessageRowV1 {
  messageId: string;
  clientMessageId?: string | null;
  direction?: 'incoming' | 'outgoing' | null;
  senderRole?: 'self' | 'peer' | 'system' | 'unknown' | null;
  sourceText?: string | null;
  translatedTextLatest?: string | null;
  translatedTargetLangLatest?: string | null;
  deliveredText?: string | null;
  deliveredLang?: string | null;
  translationStatusLatest?: string | null;
  deliveryStatusLatest?: string | null;
  sourceLangDetected?: string | null;
  messageState: string;
  sentAt?: string | null;
  updatedAt?: string | null;
  attachmentCount: number;
  translationResolution?: 'reused' | 'message_latest' | 'missing' | null;
  resolvedTranslatedText?: string | null;
}

export interface ConversationArchiveQueryConversationTextViewItemV1 {
  messageId: string;
  clientMessageId?: string | null;
  direction?: 'incoming' | 'outgoing' | null;
  senderRole?: 'self' | 'peer' | 'system' | 'unknown' | null;
  text: string;
  lang?: string | null;
  targetLang?: string | null;
  sentAt?: string | null;
  updatedAt?: string | null;
}

export interface ConversationArchiveQueryConversationAttachmentItemV1 {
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
  plannedLocalStagingPath?: string | null;
  plannedLocalStagingRelativePath?: string | null;
  assetServiceAssetId?: string | null;
  objectKey?: string | null;
  downloadUrlSnapshot?: string | null;
  uploadStatus: ConversationAssetUploadStatusV1;
  resumeStatus?: ConversationAssetProcessingStatusV1 | null;
  previousStatus?: ConversationAssetProcessingStatusV1 | null;
  uploadSessionId?: string | null;
  uploadAuthorizationId?: string | null;
  uploadAuthorizationExpiresAt?: string | null;
  uploadAuthorizationConsumedAt?: string | null;
  processingStatus?: ConversationAssetProcessingStatusV1 | null;
  processingAction?: ConversationAssetProcessingActionV1 | null;
  processingReason?: string | null;
  localStagingExists?: boolean;
  captureSourceKind?: 'none' | 'file' | 'data_url' | null;
  captureCapable?: boolean | null;
  createdAt: string;
  uploadedAt?: string | null;
}

export interface ConversationArchiveAttachmentProcessingSummaryV1 {
  totalCount: number;
  totalActionableCount: number;
  nextAction: ConversationAssetProcessingActionV1;
  pendingCaptureCount: number;
  stagingLocalCount: number;
  pendingUploadAuthorizationCount: number;
  uploadAuthorizedCount: number;
  uploadingObjectStorageCount: number;
  awaitingAssetServiceRegistrationCount: number;
  registeringAssetServiceCount: number;
  uploadedCount: number;
  retryableFailureCount: number;
  permanentFailureCount: number;
  captureLocallyCount: number;
  requestUploadAuthorizationCount: number;
  uploadObjectStorageCount: number;
  registerAssetServiceCount: number;
  retryCount: number;
}

export interface ConversationArchiveAttachmentExecutionPlanStageV1 {
  action: ConversationAssetProcessingActionV1;
  pendingCount: number;
  readyCount: number;
  blockedCount: number;
}

export interface ConversationArchiveAttachmentExecutionPlanV1 {
  status: 'idle' | 'ready' | 'blocked';
  totalActionableCount: number;
  nextAction: ConversationAssetProcessingActionV1;
  stages: ConversationArchiveAttachmentExecutionPlanStageV1[];
}

export interface ConversationArchiveAttachmentUploadPreparationMaterialV1 {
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
}

export interface ConversationArchiveAttachmentUploadPreparationItemV1
  extends ConversationArchiveQueryConversationAttachmentItemV1 {
  localFileSizeBytes?: number | null;
  readyForAuthorization: boolean;
  authorizationBlockingReason: string | null;
  authorizationMaterial: ConversationArchiveAttachmentUploadPreparationMaterialV1 | null;
}

export interface ConversationArchiveAttachmentUploadPreparationResultV1 {
  input: {
    limit: number;
  };
  summary: {
    itemCount: number;
    readyCount: number;
    missingLocalFileCount: number;
    missingIdentityCount: number;
  };
  items: ConversationArchiveAttachmentUploadPreparationItemV1[];
}

export interface ConversationArchiveAttachmentObjectUploadPreparationMaterialV1 {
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
}

export interface ConversationArchiveAttachmentObjectUploadPreparationItemV1
  extends ConversationArchiveQueryConversationAttachmentItemV1 {
  uploadAuthorizationId?: string | null;
  uploadAuthorizationExpiresAt?: string | null;
  uploadAuthorizationConsumedAt?: string | null;
  objectUploadReady: boolean;
  objectUploadBlockingReason: string | null;
  objectUploadMaterial: ConversationArchiveAttachmentObjectUploadPreparationMaterialV1 | null;
}

export interface ConversationArchiveAttachmentObjectUploadPreparationResultV1 {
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
  items: ConversationArchiveAttachmentObjectUploadPreparationItemV1[];
}

export interface ConversationArchiveAttachmentRegistrationPreparationMaterialV1 {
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
}

export interface ConversationArchiveAttachmentRegistrationPreparationItemV1
  extends ConversationArchiveQueryConversationAttachmentItemV1 {
  registrationReady: boolean;
  registrationBlockingReason: string | null;
  registrationMaterial: ConversationArchiveAttachmentRegistrationPreparationMaterialV1 | null;
}

export interface ConversationArchiveAttachmentRegistrationPreparationResultV1 {
  input: {
    limit: number;
  };
  summary: {
    itemCount: number;
    readyCount: number;
    missingObjectKeyCount: number;
    missingIdentityCount: number;
  };
  items: ConversationArchiveAttachmentRegistrationPreparationItemV1[];
}

export interface ConversationArchiveAttachmentProcessingControlV1 {
  executionPlan: ConversationArchiveAttachmentExecutionPlanV1;
  uploadPreparation: ConversationArchiveAttachmentUploadPreparationResultV1;
  objectUploadPreparation: ConversationArchiveAttachmentObjectUploadPreparationResultV1;
  registrationPreparation: ConversationArchiveAttachmentRegistrationPreparationResultV1;
}

export interface ConversationArchiveQueryConversationContextResultV1 {
  input: ConversationArchiveQueryConversationContextInputV1;
  thread: ConversationArchiveThreadSummaryV1 | null;
  summary: {
    messageCount: number;
    incomingMessageCount: number;
    outgoingMessageCount: number;
    translatedMessageCount: number;
    sourceViewCount: number;
    translatedViewCount: number;
    attachmentCount: number;
    attachmentProcessingSummary?: ConversationArchiveAttachmentProcessingSummaryV1;
    reusedTranslationCount?: number;
    latestTranslationCount?: number;
    missingTranslationCount?: number;
  };
  messages: ConversationArchiveQueryConversationMessageRowV1[];
  translatedMessages: ConversationArchiveQueryConversationMessageRowV1[];
  sourceView: ConversationArchiveQueryConversationTextViewItemV1[];
  translatedView: ConversationArchiveQueryConversationTextViewItemV1[];
  attachmentView: ConversationArchiveQueryConversationAttachmentItemV1[];
  attachmentProcessingControl?: ConversationArchiveAttachmentProcessingControlV1;
}

export interface ConversationArchiveQueryAssetUploadQueueInputV1 {
  limit: number;
  statuses?: ConversationAssetUploadStatusV1[];
}

export interface ConversationArchiveQueryAssetUploadQueueResultV1 {
  input: ConversationArchiveQueryAssetUploadQueueInputV1;
  items: ConversationArchiveQueryConversationAttachmentItemV1[];
}
