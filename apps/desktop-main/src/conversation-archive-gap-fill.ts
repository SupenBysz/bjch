import type {
  ConversationArchiveGapFillTranslationRequestV1,
  ConversationArchiveOpenConversationResultV1,
  TranslationModeV1,
  TranslationRequestV1
} from '@kt3/contracts';

export interface BuildConversationArchiveGapFillTranslationRequestsInput {
  result: ConversationArchiveOpenConversationResultV1;
  conversationTitle?: string | null;
  contextMessageLimit?: number;
}

export interface ConversationArchiveGapFillTranslationRequest extends TranslationRequestV1 {
  messageId: string;
}

function normalizeContextText(value: string | null | undefined) {
  return `${value ?? ''}`.trim();
}

function buildGapFillContextMessages(
  result: ConversationArchiveOpenConversationResultV1,
  request: ConversationArchiveGapFillTranslationRequestV1,
  conversationTitle?: string | null,
  contextMessageLimit = 5
) {
  const contextMessages: string[] = [];
  const normalizedTitle = normalizeContextText(conversationTitle);
  if (normalizedTitle) {
    contextMessages.push(`会话：${normalizedTitle}`);
  }

  const recentContext = result.recentMessages
    .filter((message) => message.messageId !== request.messageId)
    .slice(0, contextMessageLimit)
    .reverse()
    .map((message) => normalizeContextText(message.sourceText))
    .filter(Boolean);

  contextMessages.push(...recentContext);
  return contextMessages;
}

function buildConversationArchiveGapFillRequestId(request: ConversationArchiveGapFillTranslationRequestV1) {
  const reuseKey = request.reuseKey;
  return [
    'archive-gap-fill',
    reuseKey.platform,
    reuseKey.accountId,
    reuseKey.conversationId,
    reuseKey.messageId,
    reuseKey.sourceTextHash,
    reuseKey.targetLang,
    reuseKey.mode
  ].join(':');
}

export function buildConversationArchiveGapFillTranslationRequests(
  input: BuildConversationArchiveGapFillTranslationRequestsInput
): ConversationArchiveGapFillTranslationRequest[] {
  const contextMessageLimit = Math.max(0, Math.floor(input.contextMessageLimit ?? 5));

  return input.result.gapFillRequests.map((request) => ({
    requestId: buildConversationArchiveGapFillRequestId(request),
    conversationId: request.conversationId,
    messageId: request.messageId,
    mode: request.mode as TranslationModeV1,
    sourceLang: request.sourceLangDetected ?? undefined,
    targetLang: request.targetLang,
    text: request.sourceText,
    contextMessages: buildGapFillContextMessages(
      input.result,
      request,
      input.conversationTitle,
      contextMessageLimit
    )
  }));
}
