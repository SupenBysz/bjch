import { createHash } from 'node:crypto';
import type {
  ConversationEventV1,
  ConversationTranslationPurposeV1,
  ConversationTranslationReuseKeyV1
} from '@kt4/contracts';

export interface ConversationTranslationReuseKey extends ConversationTranslationReuseKeyV1 {}
export type ConversationTranslationPurpose = ConversationTranslationPurposeV1;

export const DEFAULT_CONVERSATION_TRANSLATION_PURPOSE: ConversationTranslationPurpose = 'gap_fill';

export interface ConversationTranslationReuseKeyInput {
  platform: string;
  accountId: string;
  conversationId: string;
  messageId: string;
  sourceText: string;
  targetLang: string;
  mode: string;
}

export interface ConversationTranslationArchiveRecord {
  translationId?: string | null;
  requestId?: string | null;
  translationPurpose?: ConversationTranslationPurpose;
  platform?: string;
  accountId?: string;
  conversationId?: string;
  messageId?: string;
  sourceText?: string;
  sourceLang?: string | null;
  targetLang?: string;
  mode?: string;
  contextDigest?: string | null;
  reuseKey: ConversationTranslationReuseKey;
  translatedText: string;
  provider: string;
  createdAt: string;
}

export function normalizeConversationTranslationPurpose(input?: unknown): ConversationTranslationPurpose {
  const normalized = `${input ?? ''}`.trim();
  if (normalized === 'outgoing_prepare' || normalized === 'message_display' || normalized === 'gap_fill') {
    return normalized;
  }
  return DEFAULT_CONVERSATION_TRANSLATION_PURPOSE;
}

export function createConversationTranslationArchiveRecordFromCompletedEvent(
  event: ConversationEventV1
): ConversationTranslationArchiveRecord | null {
  if (event.eventType !== 'translation.completed') {
    return null;
  }

  const sourceText = normalizeConversationTranslationSourceText(
    `${event.payload.text ?? event.payload.sourceText ?? ''}`
  );
  const targetLang = `${event.payload.targetLang ?? ''}`.trim();
  const translatedText = normalizeConversationTranslationSourceText(`${event.payload.translatedText ?? ''}`);
  const mode = `${event.payload.mode ?? 'translate'}`.trim() || 'translate';
  const provider = `${event.payload.provider ?? 'unknown'}`.trim() || 'unknown';
  const messageId =
    `${event.messageId ?? event.payload.messageId ?? event.clientMessageId ?? event.payload.clientMessageId ?? event.payload.requestId ?? ''}`.trim();

  if (!sourceText.trim() || !targetLang || !translatedText.trim() || !messageId) {
    return null;
  }

  return {
    translationId: event.eventId,
    requestId: `${event.payload.requestId ?? ''}`.trim() || null,
    translationPurpose: normalizeConversationTranslationPurpose(
      event.payload.translationPurpose ?? event.payload.purpose ?? event.payload.translation_purpose
    ),
    platform: event.platform,
    accountId: event.accountId,
    conversationId: event.conversationId,
    messageId,
    sourceText,
    sourceLang: `${event.payload.sourceLang ?? event.payload.detectedSourceLang ?? ''}`.trim() || null,
    targetLang,
    translatedText,
    provider,
    mode,
    contextDigest: `${event.payload.contextDigest ?? ''}`.trim() || null,
    reuseKey: buildConversationTranslationReuseKey({
      platform: event.platform,
      accountId: event.accountId,
      conversationId: event.conversationId,
      messageId,
      sourceText,
      targetLang,
      mode
    }),
    createdAt: event.occurredAt
  };
}

export function normalizeConversationTranslationSourceText(sourceText: string | null | undefined): string {
  return `${sourceText ?? ''}`.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
}

export function buildConversationTranslationSourceTextHash(sourceText: string | null | undefined): string {
  return createHash('sha256')
    .update(normalizeConversationTranslationSourceText(sourceText), 'utf8')
    .digest('hex');
}

export function buildConversationTranslationReuseKey(
  input: ConversationTranslationReuseKeyInput
): ConversationTranslationReuseKey {
  return {
    platform: input.platform,
    accountId: input.accountId,
    conversationId: input.conversationId,
    messageId: input.messageId,
    sourceTextHash: buildConversationTranslationSourceTextHash(input.sourceText),
    targetLang: input.targetLang,
    mode: input.mode
  };
}

export function areConversationTranslationReuseKeysEqual(
  left: ConversationTranslationReuseKey | null | undefined,
  right: ConversationTranslationReuseKey | null | undefined
): boolean {
  if (!left || !right) {
    return false;
  }

  return (
    left.platform === right.platform &&
    left.accountId === right.accountId &&
    left.conversationId === right.conversationId &&
    left.messageId === right.messageId &&
    left.sourceTextHash === right.sourceTextHash &&
    left.targetLang === right.targetLang &&
    left.mode === right.mode
  );
}

export function canReuseConversationTranslation(
  record: ConversationTranslationArchiveRecord | null | undefined,
  reuseKey: ConversationTranslationReuseKey
): boolean {
  return areConversationTranslationReuseKeysEqual(record?.reuseKey, reuseKey);
}

export function selectReusableConversationTranslation(
  records: readonly ConversationTranslationArchiveRecord[] | null | undefined,
  reuseKey: ConversationTranslationReuseKey
): ConversationTranslationArchiveRecord | null {
  let selectedRecord: ConversationTranslationArchiveRecord | null = null;

  for (const record of records ?? []) {
    if (!canReuseConversationTranslation(record, reuseKey)) {
      continue;
    }

    if (!selectedRecord) {
      selectedRecord = record;
      continue;
    }

    const selectedAt = Date.parse(selectedRecord.createdAt);
    const nextAt = Date.parse(record.createdAt);
    if (!Number.isNaN(nextAt) && (Number.isNaN(selectedAt) || nextAt >= selectedAt)) {
      selectedRecord = record;
    }
  }

  return selectedRecord;
}
