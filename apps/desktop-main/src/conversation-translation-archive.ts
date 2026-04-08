import { createHash } from 'node:crypto';
import type { ConversationTranslationReuseKeyV1 } from '@kt3/contracts';

export interface ConversationTranslationReuseKey extends ConversationTranslationReuseKeyV1 {}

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
  reuseKey: ConversationTranslationReuseKey;
  translatedText: string;
  provider: string;
  createdAt: string;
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
