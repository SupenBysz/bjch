export type LineAuthStateV1 = 'logged_out' | 'qr_required' | 'logged_in' | 'locked';

export interface LineAccountSnapshotV1 {
  accountId: string;
  mid?: string;
  displayName?: string;
  statusMessage?: string;
}

export interface LineConversationSnapshotV1 {
  conversationId: string;
  chatId: string;
  title: string;
  kind: 'user' | 'group' | 'room' | 'official';
  unreadCount?: number;
  muted?: boolean;
}

export interface LineMessageSnapshotV1 {
  conversationId: string;
  messageId: string;
  clientMessageId?: string;
  senderId?: string;
  direction: 'incoming' | 'outgoing';
  text?: string;
  html?: string;
  sentAt: string;
  editedAt?: string;
  deleted?: boolean;
}

export interface LineOutgoingDraftV1 {
  conversationId: string;
  text: string;
  quoteMessageId?: string;
}

export interface LinePluginContractV1 {
  platform: 'line';
  authState: LineAuthStateV1;
  capabilities: {
    sessionIdentify: true;
    sessionList: true;
    messageRead: true;
    messageSend: true;
    messageDelete: true;
    authState: true;
    privateSync: true;
  };
}
