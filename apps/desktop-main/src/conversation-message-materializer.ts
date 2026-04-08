import type { ConversationEventTypeV1, ConversationEventV1 } from '@kt3/contracts';

export type ConversationMessageDirectionV1 = 'incoming' | 'outgoing';

export type ConversationMessageSenderRoleV1 = 'self' | 'peer' | 'system' | 'unknown';

export type ConversationMessageStateV1 = 'draft' | 'preflight' | 'sent' | 'received' | 'edited' | 'deleted' | 'failed';

export interface ConversationMaterializedMessageV1 {
  conversationId: string;
  platform: string;
  accountId: string;
  messageId: string;
  clientMessageId?: string;
  direction: ConversationMessageDirectionV1;
  senderId?: string;
  senderRole: ConversationMessageSenderRoleV1;
  sourceText?: string;
  sourceHtml?: string;
  sourceLangDetected?: string;
  messageState: ConversationMessageStateV1;
  sentAt?: string;
  updatedAt: string;
  translatedTextLatest?: string;
  translatedTargetLangLatest?: string;
  isEdited: boolean;
  isDeleted: boolean;
}

function isMessageEventType(eventType: ConversationEventTypeV1): boolean {
  return eventType.startsWith('message.');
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

function readBoolean(source: Record<string, unknown>, key: string): boolean {
  return source[key] === true;
}

function resolveDirection(
  event: ConversationEventV1,
  payload: Record<string, unknown>,
  previousMessage?: ConversationMaterializedMessageV1 | null
): ConversationMessageDirectionV1 {
  if (event.direction === 'incoming' || event.direction === 'outgoing') {
    return event.direction;
  }

  if (typeof payload.direction === 'string' && (payload.direction === 'incoming' || payload.direction === 'outgoing')) {
    return payload.direction;
  }

  if (previousMessage?.direction === 'incoming' || previousMessage?.direction === 'outgoing') {
    return previousMessage.direction;
  }

  return event.eventType.startsWith('message.outgoing.') ? 'outgoing' : 'incoming';
}

function resolveSenderRole(
  direction: ConversationMessageDirectionV1,
  payload: Record<string, unknown>,
  previousMessage?: ConversationMaterializedMessageV1 | null
): ConversationMessageSenderRoleV1 {
  const explicitRole = readString(payload, ['senderRole', 'sender_role', 'messageRole']);
  if (explicitRole === 'self' || explicitRole === 'peer' || explicitRole === 'system' || explicitRole === 'unknown') {
    return explicitRole;
  }

  if (direction === 'outgoing') {
    return previousMessage?.senderRole ?? 'self';
  }

  return previousMessage?.senderRole ?? 'peer';
}

function resolveMessageState(
  eventType: ConversationEventV1['eventType']
): ConversationMessageStateV1 | null {
  switch (eventType) {
    case 'message.incoming':
      return 'received';
    case 'message.outgoing.draft':
      return 'draft';
    case 'message.outgoing.preflight':
      return 'preflight';
    case 'message.outgoing.sent':
      return 'sent';
    case 'message.outgoing.failed':
      return 'failed';
    case 'message.edited':
      return 'edited';
    case 'message.deleted':
      return 'deleted';
    default:
      return null;
  }
}

function resolveMessageId(
  event: ConversationEventV1,
  payload: Record<string, unknown>,
  previousMessage?: ConversationMaterializedMessageV1 | null
): string {
  return (
    readString(payload, ['messageId', 'message_id']) ??
    event.messageId ??
    previousMessage?.messageId ??
    readString(payload, ['clientMessageId', 'client_message_id']) ??
    event.clientMessageId ??
    previousMessage?.clientMessageId ??
    event.eventId
  );
}

function resolveClientMessageId(
  event: ConversationEventV1,
  payload: Record<string, unknown>,
  previousMessage?: ConversationMaterializedMessageV1 | null
): string | undefined {
  return (
    readString(payload, ['clientMessageId', 'client_message_id']) ??
    event.clientMessageId ??
    previousMessage?.clientMessageId
  );
}

function resolveSourceText(
  payload: Record<string, unknown>,
  previousMessage?: ConversationMaterializedMessageV1 | null
): string | undefined {
  return readString(payload, ['text', 'sourceText', 'body', 'content', 'messageText']) ?? previousMessage?.sourceText;
}

function resolveSourceHtml(
  payload: Record<string, unknown>,
  previousMessage?: ConversationMaterializedMessageV1 | null
): string | undefined {
  return readString(payload, ['html', 'sourceHtml', 'messageHtml']) ?? previousMessage?.sourceHtml;
}

function resolveSourceLangDetected(
  payload: Record<string, unknown>,
  previousMessage?: ConversationMaterializedMessageV1 | null
): string | undefined {
  return (
    readString(payload, ['sourceLangDetected', 'detectedSourceLang', 'sourceLang', 'languageDetected']) ??
    previousMessage?.sourceLangDetected
  );
}

function resolveTranslatedTextLatest(
  payload: Record<string, unknown>,
  previousMessage?: ConversationMaterializedMessageV1 | null
): string | undefined {
  return readString(payload, ['translatedText', 'translatedTextLatest']) ?? previousMessage?.translatedTextLatest;
}

function resolveTranslatedTargetLangLatest(
  payload: Record<string, unknown>,
  previousMessage?: ConversationMaterializedMessageV1 | null
): string | undefined {
  return (
    readString(payload, ['translatedTargetLang', 'translatedTargetLangLatest', 'targetLang']) ??
    previousMessage?.translatedTargetLangLatest
  );
}

function resolveSentAt(
  event: ConversationEventV1,
  payload: Record<string, unknown>,
  previousMessage?: ConversationMaterializedMessageV1 | null
): string | undefined {
  const explicitSentAt = readString(payload, ['sentAt']);
  if (explicitSentAt) {
    return explicitSentAt;
  }

  if (event.eventType === 'message.edited' || event.eventType === 'message.deleted') {
    return previousMessage?.sentAt ?? event.occurredAt;
  }

  return event.occurredAt;
}

function resolveUpdatedAt(event: ConversationEventV1, payload: Record<string, unknown>): string {
  return readString(payload, ['updatedAt', 'editedAt', 'deletedAt', 'sentAt']) ?? event.occurredAt;
}

export function materializeConversationMessage(
  event: ConversationEventV1,
  previousMessage?: ConversationMaterializedMessageV1 | null
): ConversationMaterializedMessageV1 | null {
  if (!isMessageEventType(event.eventType)) {
    return null;
  }

  const payload = event.payload;
  const direction = resolveDirection(event, payload, previousMessage);
  const messageState = resolveMessageState(event.eventType);
  if (!messageState) {
    return null;
  }

  const messageId = resolveMessageId(event, payload, previousMessage);
  const clientMessageId = resolveClientMessageId(event, payload, previousMessage);
  const sourceText = resolveSourceText(payload, previousMessage);
  const sourceHtml = resolveSourceHtml(payload, previousMessage);
  const sourceLangDetected = resolveSourceLangDetected(payload, previousMessage);
  const translatedTextLatest = resolveTranslatedTextLatest(payload, previousMessage);
  const translatedTargetLangLatest = resolveTranslatedTargetLangLatest(payload, previousMessage);
  const updatedAt = resolveUpdatedAt(event, payload);
  const sentAt = resolveSentAt(event, payload, previousMessage);
  const senderId = readString(payload, ['senderId', 'fromId', 'peerId']) ?? previousMessage?.senderId;
  const senderRole = resolveSenderRole(direction, payload, previousMessage);
  const isEdited = event.eventType === 'message.edited' || readBoolean(payload, 'edited');
  const isDeleted = event.eventType === 'message.deleted' || readBoolean(payload, 'deleted');

  const sourceChanged =
    event.eventType === 'message.edited' &&
    ((sourceText ?? null) !== (previousMessage?.sourceText ?? null) ||
      (sourceHtml ?? null) !== (previousMessage?.sourceHtml ?? null) ||
      (sourceLangDetected ?? null) !== (previousMessage?.sourceLangDetected ?? null));

  return {
    conversationId: event.conversationId,
    platform: event.platform,
    accountId: event.accountId,
    messageId,
    clientMessageId,
    direction,
    senderId,
    senderRole,
    sourceText,
    sourceHtml,
    sourceLangDetected,
    messageState,
    sentAt,
    updatedAt,
    translatedTextLatest: sourceChanged ? resolveTranslatedTextLatest(payload, null) : translatedTextLatest,
    translatedTargetLangLatest: sourceChanged ? resolveTranslatedTargetLangLatest(payload, null) : translatedTargetLangLatest,
    isEdited,
    isDeleted
  };
}
