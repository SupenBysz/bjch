import {
  buildConversationTranslationReuseKey,
  selectReusableConversationTranslation,
  type ConversationTranslationArchiveRecord,
  type ConversationTranslationReuseKey
} from './conversation-translation-archive';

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
}

export interface ConversationArchiveQueryConversationMessageRow {
  messageId: string;
  clientMessageId?: string | null;
  direction?: 'incoming' | 'outgoing' | null;
  senderRole?: 'self' | 'peer' | 'system' | 'unknown' | null;
  sourceText?: string | null;
  translatedTextLatest?: string | null;
  translatedTargetLangLatest?: string | null;
  sourceLangDetected?: string | null;
  messageState: string;
  sentAt?: string | null;
  updatedAt?: string | null;
  attachmentCount: number;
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
  assetServiceAssetId?: string | null;
  objectKey?: string | null;
  downloadUrlSnapshot?: string | null;
  uploadStatus: 'pending_capture' | 'pending_upload' | 'uploaded' | 'failed';
  createdAt: string;
  uploadedAt?: string | null;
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
  };
  messages: ConversationArchiveQueryConversationMessageRow[];
  translatedMessages: ConversationArchiveQueryConversationMessageRow[];
  sourceView: ConversationArchiveQueryConversationTextViewItem[];
  translatedView: ConversationArchiveQueryConversationTextViewItem[];
  attachmentView: ConversationArchiveQueryConversationAttachmentItem[];
}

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
  historicalTranslations: ConversationArchiveOpenConversationHistoricalTranslationRow[]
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
    const latestTranslationUsable =
      `${message.translatedTextLatest ?? ''}`.trim() &&
      `${message.translatedTargetLangLatest ?? ''}`.trim() === input.targetLang;
    const translationResolution: ConversationArchiveOpenConversationItem['translationResolution'] =
      reusableTranslation !== null
        ? 'reused'
        : latestTranslationUsable
          ? 'message_latest'
          : 'missing';
    const resolvedTranslatedText =
      reusableTranslation?.translatedText ??
      (latestTranslationUsable ? `${message.translatedTextLatest ?? ''}`.trim() : null);

    return {
      message,
      reuseKey,
      reusableTranslation,
      translationResolution,
      resolvedTranslatedText,
      needsGapFill:
        message.direction === 'incoming' &&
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
  attachmentView: ConversationArchiveQueryConversationAttachmentItem[]
): ConversationArchiveQueryConversationContextResult {
  const translatedMessages = messages
    .filter((item) => `${item.translatedTextLatest ?? ''}`.trim())
    .slice(0, input.translatedMessageLimit ?? input.messageLimit);

  return {
    input,
    thread,
    summary: {
      messageCount: messages.length,
      incomingMessageCount: messages.filter((item) => item.direction === 'incoming').length,
      outgoingMessageCount: messages.filter((item) => item.direction === 'outgoing').length,
      translatedMessageCount: translatedMessages.length,
      sourceViewCount: messages.filter((item) => `${item.sourceText ?? ''}`.trim()).length,
      translatedViewCount: translatedMessages.length,
      attachmentCount: attachmentView.length
    },
    messages,
    translatedMessages,
    sourceView: messages
      .filter((item) => `${item.sourceText ?? ''}`.trim())
      .map((item) => ({
        messageId: item.messageId,
        clientMessageId: item.clientMessageId ?? null,
        direction: item.direction ?? null,
        senderRole: item.senderRole ?? null,
        text: `${item.sourceText ?? ''}`.trim(),
        lang: item.sourceLangDetected ?? null,
        targetLang: null,
        sentAt: item.sentAt ?? null,
        updatedAt: item.updatedAt ?? null
      })),
    translatedView: translatedMessages.map((item) => ({
      messageId: item.messageId,
      clientMessageId: item.clientMessageId ?? null,
      direction: item.direction ?? null,
      senderRole: item.senderRole ?? null,
      text: `${item.translatedTextLatest ?? ''}`.trim(),
      lang: item.sourceLangDetected ?? null,
      targetLang: item.translatedTargetLangLatest ?? null,
      sentAt: item.sentAt ?? null,
      updatedAt: item.updatedAt ?? null
    })),
    attachmentView
  };
}
