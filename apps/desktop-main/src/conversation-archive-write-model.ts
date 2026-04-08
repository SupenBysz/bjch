import type { ConversationEventV1 } from '@kt3/contracts';
import {
  materializeConversationMessage,
  type ConversationMaterializedMessageV1
} from './conversation-message-materializer';

export interface ConversationArchiveAppendOnlyEventRecordV1 {
  eventId: string;
  conversationId: string;
  platform: string;
  accountId: string;
  messageId?: string;
  clientMessageId?: string;
  eventType: ConversationEventV1['eventType'];
  direction?: ConversationEventV1['direction'];
  seq: number;
  occurredAt: string;
  observedAt: string;
  payloadJson: string;
}

export interface ConversationArchiveWriteModelResult {
  eventAccepted: boolean;
  materializedMessageUpdated: boolean;
  appendOnlyEventRecord: ConversationArchiveAppendOnlyEventRecordV1;
  materializedMessage: ConversationMaterializedMessageV1 | null;
}

function readString(source: Record<string, unknown>, keys: readonly string[]): string | undefined {
  for (const key of keys) {
    const value = source[key];
    if (typeof value === 'string' && value.trim()) {
      return value;
    }
  }

  return undefined;
}

function resolveDirection(event: ConversationEventV1): ConversationEventV1['direction'] {
  if (event.direction === 'incoming' || event.direction === 'outgoing') {
    return event.direction;
  }

  if (event.payload.direction === 'incoming' || event.payload.direction === 'outgoing') {
    return event.payload.direction;
  }

  if (event.eventType.startsWith('message.outgoing.')) {
    return 'outgoing';
  }

  if (event.eventType === 'message.incoming') {
    return 'incoming';
  }

  return undefined;
}

function serializePayload(payload: Record<string, unknown>): string {
  try {
    return JSON.stringify(payload);
  } catch {
    return '{"_serializationError":"unserializable_payload"}';
  }
}

function resolveMessageId(event: ConversationEventV1): string | undefined {
  return (
    readString(event.payload, ['messageId', 'message_id']) ??
    event.messageId ??
    readString(event.payload, ['clientMessageId', 'client_message_id']) ??
    event.clientMessageId
  );
}

function resolveClientMessageId(event: ConversationEventV1): string | undefined {
  return readString(event.payload, ['clientMessageId', 'client_message_id']) ?? event.clientMessageId;
}

export function createConversationArchiveAppendOnlyEventRecord(
  event: ConversationEventV1
): ConversationArchiveAppendOnlyEventRecordV1 {
  return {
    eventId: event.eventId,
    conversationId: event.conversationId,
    platform: event.platform,
    accountId: event.accountId,
    messageId: resolveMessageId(event),
    clientMessageId: resolveClientMessageId(event),
    eventType: event.eventType,
    direction: resolveDirection(event),
    seq: event.seq,
    occurredAt: event.occurredAt,
    observedAt: event.occurredAt,
    payloadJson: serializePayload(event.payload)
  };
}

export function applyConversationArchiveWriteModel(
  event: ConversationEventV1,
  previousMessage?: ConversationMaterializedMessageV1 | null
): ConversationArchiveWriteModelResult {
  const appendOnlyEventRecord = createConversationArchiveAppendOnlyEventRecord(event);
  const materializedMessage = materializeConversationMessage(event, previousMessage);

  return {
    eventAccepted: true,
    materializedMessageUpdated: materializedMessage !== null,
    appendOnlyEventRecord,
    materializedMessage
  };
}
