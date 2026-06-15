import {
  buildConversationTranslationReuseKey,
  selectReusableConversationTranslation,
  type ConversationTranslationArchiveRecord,
  type ConversationTranslationReuseKey
} from './conversation-translation-archive';

function hasContentText(input: unknown) {
  return `${input ?? ''}`.trim().length > 0;
}

export interface ConversationArchiveOpenConversationQueryInput {
  platform: string;
  accountId: string;
  conversationId: string;
  recentMessageLimit: number;
  historicalTranslationLimit?: number;
  targetLang: string;
  mode: string;
}

export interface ConversationArchiveRecentMessageQuery {
  platform: string;
  accountId: string;
  conversationId: string;
  limit: number;
}

export interface ConversationArchiveHistoricalTranslationQuery {
  platform: string;
  accountId: string;
  conversationId: string;
  targetLang: string;
  mode: string;
  limit: number;
}

export interface ConversationArchiveOpenConversationQueries {
  recentMessages: ConversationArchiveRecentMessageQuery;
  historicalTranslations: ConversationArchiveHistoricalTranslationQuery;
}

export interface ConversationArchiveOpenConversationRecentMessageRow {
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

export interface ConversationArchiveThreadSummary {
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

export interface ConversationArchiveOpenConversationHistoricalTranslationRow extends ConversationTranslationArchiveRecord {
  reuseKey: ConversationTranslationReuseKey;
}

export interface ConversationArchiveGapFillTranslationRequest {
  platform: string;
  accountId: string;
  conversationId: string;
  messageId: string;
  sourceText: string;
  sourceTextHash: string;
  sourceLangDetected?: string | null;
  targetLang: string;
  mode: string;
  reuseKey: ConversationTranslationReuseKey;
}

export interface ConversationArchiveOpenConversationItem {
  message: ConversationArchiveOpenConversationRecentMessageRow;
  reuseKey: ConversationTranslationReuseKey;
  reusableTranslation: ConversationArchiveOpenConversationHistoricalTranslationRow | null;
  translationResolution: 'reused' | 'message_latest' | 'missing';
  resolvedTranslatedText?: string | null;
  needsGapFill: boolean;
}

export interface ConversationArchiveOpenConversationResult {
  input: ConversationArchiveOpenConversationQueryInput;
  thread: ConversationArchiveThreadSummary | null;
  summary: {
    recentMessageCount: number;
    incomingMessageCount: number;
    outgoingMessageCount: number;
    attachmentCount: number;
    attachmentProcessingSummary?: {
      totalCount: number;
      totalActionableCount: number;
      nextAction: 'capture_locally' | 'request_upload_authorization' | 'upload_object_storage' | 'register_asset_service' | 'retry' | 'none';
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
    };
    reusableTranslationCount: number;
    latestTranslationCount: number;
    missingTranslationCount: number;
    gapFillRequestCount: number;
  };
  queries: ConversationArchiveOpenConversationQueries;
  recentMessages: ConversationArchiveOpenConversationRecentMessageRow[];
  historicalTranslations: ConversationArchiveOpenConversationHistoricalTranslationRow[];
  items: ConversationArchiveOpenConversationItem[];
  gapFillRequests: ConversationArchiveGapFillTranslationRequest[];
}

export interface ConversationArchiveQueryConversationContextInput {
  platform: string;
  accountId: string;
  conversationId: string;
  messageLimit: number;
  translatedMessageLimit?: number;
  attachmentLimit?: number;
  targetLang?: string;
  mode?: string;
}

export interface ConversationArchiveQueryConversationMessageRow {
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

export interface ConversationArchiveQueryConversationTextViewItem {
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

export interface ConversationArchiveQueryConversationAttachmentItem {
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
  uploadStatus: 'pending_capture' | 'pending_upload' | 'uploaded' | 'failed';
  resumeStatus?:
    | 'pending_capture'
    | 'staging_local'
    | 'pending_upload_authorization'
    | 'upload_authorized'
    | 'uploading_object_storage'
    | 'awaiting_asset_service_registration'
    | 'registering_asset_service'
    | 'uploaded'
    | 'retryable_failed'
    | 'permanent_failed'
    | null;
  previousStatus?:
    | 'pending_capture'
    | 'staging_local'
    | 'pending_upload_authorization'
    | 'upload_authorized'
    | 'uploading_object_storage'
    | 'awaiting_asset_service_registration'
    | 'registering_asset_service'
    | 'uploaded'
    | 'retryable_failed'
    | 'permanent_failed'
    | null;
  uploadSessionId?: string | null;
  uploadAuthorizationId?: string | null;
  uploadAuthorizationExpiresAt?: string | null;
  uploadAuthorizationConsumedAt?: string | null;
  createdAt: string;
  uploadedAt?: string | null;
}

export interface ConversationArchiveQueryConversationAttachmentInput {
  platform: string;
  accountId: string;
  conversationId: string;
  attachmentLimit?: number;
}

export interface ConversationArchiveQueryConversationContextResult {
  input: ConversationArchiveQueryConversationContextInput;
  thread: ConversationArchiveThreadSummary | null;
  summary: {
    messageCount: number;
    incomingMessageCount: number;
    outgoingMessageCount: number;
    translatedMessageCount: number;
    sourceViewCount: number;
    translatedViewCount: number;
    attachmentCount: number;
    attachmentProcessingSummary?: {
      totalCount: number;
      totalActionableCount: number;
      nextAction: 'capture_locally' | 'request_upload_authorization' | 'upload_object_storage' | 'register_asset_service' | 'retry' | 'none';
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
    };
    reusedTranslationCount?: number;
    latestTranslationCount?: number;
    missingTranslationCount?: number;
  };
  messages: ConversationArchiveQueryConversationMessageRow[];
  translatedMessages: ConversationArchiveQueryConversationMessageRow[];
  sourceView: ConversationArchiveQueryConversationTextViewItem[];
  translatedView: ConversationArchiveQueryConversationTextViewItem[];
  attachmentView: ConversationArchiveQueryConversationAttachmentItem[];
}

type ConversationQueryTranslationResolution = 'reused' | 'message_latest' | 'missing' | null;

export function buildConversationArchiveOpenConversationQueries(
  input: ConversationArchiveOpenConversationQueryInput
): ConversationArchiveOpenConversationQueries {
  const historicalTranslationLimit = input.historicalTranslationLimit ?? input.recentMessageLimit;

  return {
    recentMessages: {
      platform: input.platform,
      accountId: input.accountId,
      conversationId: input.conversationId,
      limit: input.recentMessageLimit
    },
    historicalTranslations: {
      platform: input.platform,
      accountId: input.accountId,
      conversationId: input.conversationId,
      targetLang: input.targetLang,
      mode: input.mode,
      limit: historicalTranslationLimit
    }
  };
}

export function buildConversationArchiveOpenConversationResult(
  input: ConversationArchiveOpenConversationQueryInput,
  thread: ConversationArchiveThreadSummary | null,
  recentMessages: ConversationArchiveOpenConversationRecentMessageRow[],
  historicalTranslations: ConversationArchiveOpenConversationHistoricalTranslationRow[],
  attachmentCount = 0
): ConversationArchiveOpenConversationResult {
  const queries = buildConversationArchiveOpenConversationQueries(input);
  const items = recentMessages.map((message) => {
    const reuseKey = buildConversationTranslationReuseKey({
      platform: input.platform,
      accountId: input.accountId,
      conversationId: input.conversationId,
      messageId: message.messageId,
      sourceText: message.sourceText,
      targetLang: input.targetLang,
      mode: input.mode
    });
    const reusableTranslation = selectReusableConversationTranslation(historicalTranslations, reuseKey);
    const latestTranslatedText = `${message.translatedTextLatest ?? ''}`;
    const latestTranslationUsable =
      hasContentText(latestTranslatedText) &&
      `${message.translatedTargetLangLatest ?? ''}`.trim() === input.targetLang;
    const translationResolution: ConversationArchiveOpenConversationItem['translationResolution'] =
      reusableTranslation !== null
        ? 'reused'
        : latestTranslationUsable
          ? 'message_latest'
          : 'missing';
    const resolvedTranslatedText =
      reusableTranslation?.translatedText ??
      (latestTranslationUsable ? latestTranslatedText : null);

    return {
      message,
      reuseKey,
      reusableTranslation,
      translationResolution,
      resolvedTranslatedText,
      needsGapFill:
        message.direction === 'incoming' &&
        message.messageState !== 'deleted' &&
        reusableTranslation === null &&
        !latestTranslationUsable
    };
  });

  return {
    input,
    thread,
    summary: {
      recentMessageCount: recentMessages.length,
      incomingMessageCount: items.filter((item) => item.message.direction === 'incoming').length,
      outgoingMessageCount: items.filter((item) => item.message.direction === 'outgoing').length,
      attachmentCount,
      reusableTranslationCount: items.filter((item) => item.translationResolution === 'reused').length,
      latestTranslationCount: items.filter((item) => item.translationResolution === 'message_latest').length,
      missingTranslationCount: items.filter((item) => item.translationResolution === 'missing').length,
      gapFillRequestCount: items.filter((item) => item.needsGapFill).length
    },
    queries,
    recentMessages,
    historicalTranslations,
    items,
    gapFillRequests: items
      .filter((item) => item.needsGapFill)
      .map((item) => ({
        platform: input.platform,
        accountId: input.accountId,
        conversationId: input.conversationId,
        messageId: item.message.messageId,
        sourceText: item.message.sourceText,
        sourceTextHash: item.message.sourceTextHash,
        sourceLangDetected: item.message.sourceLangDetected ?? null,
        targetLang: input.targetLang,
        mode: input.mode,
        reuseKey: item.reuseKey
      }))
  };
}

export function buildConversationArchiveQueryConversationContextResult(
  input: ConversationArchiveQueryConversationContextInput,
  thread: ConversationArchiveThreadSummary | null,
  messages: ConversationArchiveQueryConversationMessageRow[],
  attachmentView: ConversationArchiveQueryConversationAttachmentItem[],
  historicalTranslations: ConversationArchiveOpenConversationHistoricalTranslationRow[] = []
): ConversationArchiveQueryConversationContextResult {
  const translationAware = `${input.targetLang ?? ''}`.trim() && `${input.mode ?? ''}`.trim();
  const resolvedMessages = translationAware
    ? messages.map((message) => {
        const sourceText = `${message.sourceText ?? ''}`;
        if (!hasContentText(sourceText)) {
          return {
            ...message,
            translationResolution: null,
            resolvedTranslatedText: null
          };
        }
        const reuseKey = buildConversationTranslationReuseKey({
          platform: input.platform,
          accountId: input.accountId,
          conversationId: input.conversationId,
          messageId: message.messageId,
          sourceText,
          targetLang: `${input.targetLang}`,
          mode: `${input.mode}`
        });
        const reusableTranslation = selectReusableConversationTranslation(historicalTranslations, reuseKey);
        const latestTranslationUsable =
          hasContentText(message.translatedTextLatest) &&
          `${message.translatedTargetLangLatest ?? ''}`.trim() === `${input.targetLang}`;
        const translationResolution: ConversationQueryTranslationResolution =
          reusableTranslation !== null
            ? 'reused'
            : latestTranslationUsable
              ? 'message_latest'
              : 'missing';
        return {
          ...message,
          translationResolution,
          resolvedTranslatedText:
            reusableTranslation?.translatedText ??
            (latestTranslationUsable ? `${message.translatedTextLatest ?? ''}` : null)
        } satisfies ConversationArchiveQueryConversationMessageRow;
      })
    : messages.map((message) => ({
        ...message,
        translationResolution: (hasContentText(message.translatedTextLatest)
          ? 'message_latest'
          : null) as ConversationQueryTranslationResolution,
        resolvedTranslatedText: hasContentText(message.translatedTextLatest)
          ? `${message.translatedTextLatest ?? ''}`
          : null
      }));

  const translatedMessages = resolvedMessages
    .filter((item) => hasContentText(item.resolvedTranslatedText))
    .slice(0, input.translatedMessageLimit ?? input.messageLimit);

  const sourceView = resolvedMessages
    .filter((item) => hasContentText(item.sourceText))
    .map((item) => ({
      messageId: item.messageId,
      clientMessageId: item.clientMessageId ?? null,
      direction: item.direction ?? null,
      senderRole: item.senderRole ?? null,
      text: `${item.sourceText ?? ''}`,
      lang: item.sourceLangDetected ?? null,
      targetLang: null,
      sentAt: item.sentAt ?? null,
      updatedAt: item.updatedAt ?? null
    }));

  const translatedView = translatedMessages.map((item) => ({
    messageId: item.messageId,
    clientMessageId: item.clientMessageId ?? null,
    direction: item.direction ?? null,
    senderRole: item.senderRole ?? null,
    text: `${item.resolvedTranslatedText ?? ''}`,
    lang: item.deliveredLang ?? item.translatedTargetLangLatest ?? input.targetLang ?? null,
    targetLang: input.targetLang ?? item.translatedTargetLangLatest ?? null,
    sentAt: item.sentAt ?? null,
    updatedAt: item.updatedAt ?? null
  }));

  return {
    input,
    thread,
    summary: {
      messageCount: resolvedMessages.length,
      incomingMessageCount: resolvedMessages.filter((item) => item.direction === 'incoming').length,
      outgoingMessageCount: resolvedMessages.filter((item) => item.direction === 'outgoing').length,
      translatedMessageCount: translatedMessages.length,
      sourceViewCount: sourceView.length,
      translatedViewCount: translatedMessages.length,
      attachmentCount: attachmentView.length,
      ...(translationAware
        ? {
            reusedTranslationCount: resolvedMessages.filter((item) => item.translationResolution === 'reused').length,
            latestTranslationCount: resolvedMessages.filter((item) => item.translationResolution === 'message_latest').length,
            missingTranslationCount: resolvedMessages.filter((item) => item.translationResolution === 'missing').length
          }
        : {})
    },
    messages: resolvedMessages,
    translatedMessages,
    sourceView,
    translatedView,
    attachmentView
  };
}
