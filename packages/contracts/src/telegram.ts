import type { ConversationMessageAssetMetadataV1 } from './asset';

export type TelegramAuthStateV1 = 'logged_out' | 'qr_required' | 'logged_in' | 'locked';

export interface TelegramAccountSnapshotV1 {
  accountId: string;
  username?: string;
  displayName?: string;
  phone?: string;
  avatarUrl?: string;
  avatarSource?: string;
  avatarTrusted?: boolean;
  avatarInitials?: string;
  avatarColor?: string;
}

export interface TelegramConversationSnapshotV1 {
  conversationId: string;
  peerId: string;
  title: string;
  username?: string;
  phone?: string;
  titlePhone?: string;
  kind: 'user' | 'group' | 'channel' | 'bot';
  avatarUrl?: string;
  avatarInitials?: string;
  avatarColor?: string;
  firstVisibleMessageDate?: string;
  unreadCount?: number;
  pinned?: boolean;
}

export interface TelegramMessageSnapshotV1 {
  conversationId: string;
  messageId: string;
  clientMessageId?: string;
  senderId?: string;
  direction: 'incoming' | 'outgoing';
  text?: string;
  html?: string;
  attachments?: ConversationMessageAssetMetadataV1[];
  sentAt: string;
  editedAt?: string;
  deleted?: boolean;
  deletedAt?: string;
}

export interface TelegramOutgoingDraftV1 {
  conversationId: string;
  text: string;
  replyToMessageId?: string;
}

export interface TelegramPluginContractV1 {
  platform: 'telegram';
  authState: TelegramAuthStateV1;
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
