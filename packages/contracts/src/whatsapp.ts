import type { ConversationMessageAssetMetadataV1 } from './asset';

export type WhatsAppAuthStateV1 = 'logged_out' | 'qr_required' | 'logged_in' | 'locked';

export interface WhatsAppAccountSnapshotV1 {
  accountId: string;
  phone?: string;
  displayName?: string;
  businessName?: string;
  avatarUrl?: string;
  avatarAssetId?: string;
  avatarSha256?: string;
  avatarUploadedAt?: string;
  avatarSource?: string;
  avatarTrusted?: boolean;
  avatarInitials?: string;
  avatarColor?: string;
  unreadCount?: number;
}

export interface WhatsAppConversationSnapshotV1 {
  conversationId: string;
  chatId: string;
  title: string;
  kind: 'user' | 'group' | 'community' | 'broadcast';
  firstVisibleMessageDate?: string;
  unreadCount?: number;
  muted?: boolean;
}

export interface WhatsAppMessageSnapshotV1 {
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

export interface WhatsAppOutgoingDraftV1 {
  conversationId: string;
  text: string;
  quotedMessageId?: string;
}

export interface WhatsAppPluginContractV1 {
  platform: 'whatsapp';
  authState: WhatsAppAuthStateV1;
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
