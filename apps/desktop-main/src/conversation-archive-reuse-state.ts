import type { ConversationTranslationArchiveRecordV1 } from '@kt4/contracts';
import { buildConversationTranslationReuseKey } from './conversation-translation-archive';

export interface ArchiveReusableTranslationCacheKeyInput {
  platform: string;
  accountId: string;
  conversationId: string;
  messageId: string;
  sourceText: string;
  targetLang: string;
  mode: string;
  contextDigest?: string | null;
  translationPurpose?: ConversationTranslationArchiveRecordV1['translationPurpose'];
}

export interface ArchiveReusableTranslationMessageScope {
  platform: string;
  accountId: string;
  conversationId: string;
  messageId: string;
}

export interface ArchiveHydrationScope {
  platform: string;
  accountId: string;
  conversationId: string;
  targetLang: string;
  mode: string;
}

function buildArchiveReusableTranslationMessagePrefix(input: ArchiveReusableTranslationMessageScope) {
  return [input.platform, input.accountId, input.conversationId, input.messageId].join('::');
}

function buildConversationArchiveGapFillMessagePrefix(input: ArchiveReusableTranslationMessageScope) {
  return ['archive-gap-fill', input.platform, input.accountId, input.conversationId, input.messageId].join(':');
}

export function buildArchiveReusableTranslationCacheKey(input: ArchiveReusableTranslationCacheKeyInput) {
  const reuseKey = buildConversationTranslationReuseKey(input);
  const purposeKey = input.translationPurpose ?? 'non_display';
  const contextDigestKey = input.contextDigest?.trim() || 'no_context_digest';
  return [
    reuseKey.platform,
    reuseKey.accountId,
    reuseKey.conversationId,
    reuseKey.messageId,
    reuseKey.sourceTextHash,
    reuseKey.targetLang,
    reuseKey.mode,
    purposeKey,
    contextDigestKey
  ].join('::');
}

export function buildConversationArchiveHydrationStateKey(input: ArchiveHydrationScope) {
  return [input.platform, input.accountId, input.conversationId, input.targetLang, input.mode].join('|');
}

export function clearConversationArchiveReusableTranslationCacheForMessage(
  cache: Map<string, ConversationTranslationArchiveRecordV1>,
  input: ArchiveReusableTranslationMessageScope
) {
  const messagePrefix = `${buildArchiveReusableTranslationMessagePrefix(input)}::`;
  for (const cacheKey of cache.keys()) {
    if (!cacheKey.startsWith(messagePrefix)) {
      continue;
    }
    cache.delete(cacheKey);
  }
}

export function clearConversationArchiveGapFillInFlightForMessage(
  inFlight: Set<string>,
  input: ArchiveReusableTranslationMessageScope
) {
  const messagePrefix = `${buildConversationArchiveGapFillMessagePrefix(input)}:`;
  for (const requestId of inFlight) {
    if (!requestId.startsWith(messagePrefix)) {
      continue;
    }
    inFlight.delete(requestId);
  }
}

export function resetConversationArchiveTranslationReuseState(
  cache: Map<string, ConversationTranslationArchiveRecordV1>,
  inFlight: Set<string>
) {
  cache.clear();
  inFlight.clear();
}
