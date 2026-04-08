export interface ConversationArchiveRecentMessageQuery {
  platform: string;
  accountId: string;
  conversationId: string;
  limit: number;
}

export interface ConversationArchiveRecentMessageRow {
  messageId: string;
  sourceText: string;
  translatedText?: string | null;
}

export function buildConversationArchiveRecentMessageQuery(_query: ConversationArchiveRecentMessageQuery) {
  return {
    rows: [] as ConversationArchiveRecentMessageRow[]
  };
}
