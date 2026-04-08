export interface ConversationTranslationReuseKey {
  platform: string;
  accountId: string;
  conversationId: string;
  messageId: string;
  sourceTextHash: string;
  targetLang: string;
  mode: string;
}

export interface ConversationTranslationArchiveRecord {
  reuseKey: ConversationTranslationReuseKey;
  translatedText: string;
  provider: string;
  createdAt: string;
}

export function canReuseConversationTranslation(_record: ConversationTranslationArchiveRecord | null): boolean {
  return Boolean(_record);
}
