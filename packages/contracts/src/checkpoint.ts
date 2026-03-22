import type { ConversationEventTypeV1 } from './conversation-event';

export interface ConversationPartitionKeyV1 {
  platform: string;
  accountId: string;
  conversationId: string;
}

export interface ConversationCheckpointSnapshotV1 extends ConversationPartitionKeyV1 {
  partitionKey: string;
  checkpointKey: string;
  dedupeKey: string;
  lastEventId: string;
  lastEventType: ConversationEventTypeV1;
  lastMessageId?: string;
  lastClientMessageId?: string;
  lastSeq: number;
  updatedAt: string;
}

export interface ConversationDedupeSnapshotV1 {
  rule: 'messageId_or_clientMessageId_or_eventId';
  keyCount: number;
  duplicateCount: number;
  lastAcceptedKey?: string;
  lastDuplicateKey?: string;
}
