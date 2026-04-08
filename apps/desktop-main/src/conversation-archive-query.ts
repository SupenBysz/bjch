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
  sourceText: string;
  sourceTextHash: string;
  sourceLangDetected?: string | null;
  sentAt?: string | null;
  updatedAt?: string | null;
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
  needsGapFill: boolean;
}

export interface ConversationArchiveOpenConversationResult {
  input: ConversationArchiveOpenConversationQueryInput;
  queries: ConversationArchiveOpenConversationQueries;
  recentMessages: ConversationArchiveOpenConversationRecentMessageRow[];
  historicalTranslations: ConversationArchiveOpenConversationHistoricalTranslationRow[];
  items: ConversationArchiveOpenConversationItem[];
  gapFillRequests: ConversationArchiveGapFillTranslationRequest[];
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

    return {
      message,
      reuseKey,
      reusableTranslation,
      needsGapFill: message.direction === 'incoming' && reusableTranslation === null
    };
  });

  return {
    input,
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
