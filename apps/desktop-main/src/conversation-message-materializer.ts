import type { ConversationEventTypeV1, ConversationEventV1 } from '@kt4/contracts';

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
  deliveredText?: string;
  deliveredLang?: string;
  translationStatusLatest?: string;
  deliveryStatusLatest?: string;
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

function normalizeEventTimestamp(value: string | undefined): string | undefined {
  if (!value) {
    return undefined;
  }

  const trimmed = value.trim();
  if (!trimmed || /^[a-z][a-z0-9+.-]*:\/\//i.test(trimmed)) {
    return undefined;
  }

  if (/^\d{10}$/.test(trimmed)) {
    const parsedSeconds = Number(trimmed);
    if (Number.isFinite(parsedSeconds)) {
      return new Date(parsedSeconds * 1000).toISOString();
    }
  }

  if (/^\d{13}$/.test(trimmed)) {
    const parsedMillis = Number(trimmed);
    if (Number.isFinite(parsedMillis)) {
      return new Date(parsedMillis).toISOString();
    }
  }

  const hasDateSignal =
    /\d{4}[-/]\d{1,2}[-/]\d{1,2}/.test(trimmed) ||
    /\b(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)\b/i.test(trimmed) ||
    /\b(?:gmt|utc)\b/i.test(trimmed);
  if (!hasDateSignal) {
    return undefined;
  }

  const parsed = Date.parse(trimmed);
  if (!Number.isNaN(parsed)) {
    return new Date(parsed).toISOString();
  }

  return undefined;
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
  event: ConversationEventV1,
  payload: Record<string, unknown>,
  previousMessage?: ConversationMaterializedMessageV1 | null
): string | undefined {
  if (event.eventType === 'message.outgoing.sent' && previousMessage?.direction === 'outgoing') {
    return readString(payload, ['sourceText', 'originalText']) ?? previousMessage.sourceText;
  }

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

function resolveDeliveredText(
  event: ConversationEventV1,
  payload: Record<string, unknown>,
  previousMessage?: ConversationMaterializedMessageV1 | null
): string | undefined {
  const explicitDeliveredText = readString(payload, [
    'deliveredText',
    'delivered_text',
    'sendText',
    'platformSendText'
  ]);
  if (explicitDeliveredText) {
    return explicitDeliveredText;
  }

  if (event.eventType === 'message.outgoing.sent') {
    return readString(payload, ['text', 'body', 'content', 'messageText']) ?? previousMessage?.deliveredText;
  }

  return previousMessage?.deliveredText;
}

function resolveDeliveredLang(
  payload: Record<string, unknown>,
  deliveredText?: string,
  previousMessage?: ConversationMaterializedMessageV1 | null
): string | undefined {
  return (
    readString(payload, ['deliveredLang', 'delivered_lang']) ??
    (deliveredText
      ? readString(payload, ['targetLang', 'translatedTargetLang', 'translatedTargetLangLatest']) ??
        previousMessage?.deliveredLang
      : previousMessage?.deliveredLang)
  );
}

function resolveTranslationStatusLatest(
  payload: Record<string, unknown>,
  previousMessage?: ConversationMaterializedMessageV1 | null
): string | undefined {
  return readString(payload, ['translationStatus', 'translation_status_latest']) ?? previousMessage?.translationStatusLatest;
}

function resolveDeliveryStatusLatest(
  event: ConversationEventV1,
  payload: Record<string, unknown>,
  previousMessage?: ConversationMaterializedMessageV1 | null
): string | undefined {
  const explicitStatus = readString(payload, ['deliveryStatus', 'delivery_status_latest']);
  if (explicitStatus) {
    return explicitStatus;
  }

  switch (event.eventType) {
    case 'message.outgoing.draft':
      return 'draft';
    case 'message.outgoing.preflight':
      return 'preflight';
    case 'message.outgoing.sent':
      return 'sent';
    case 'message.outgoing.failed':
      return 'failed';
    default:
      return previousMessage?.deliveryStatusLatest;
  }
}

function resolveSentAt(
  event: ConversationEventV1,
  payload: Record<string, unknown>,
  previousMessage?: ConversationMaterializedMessageV1 | null
): string | undefined {
  const explicitSentAt = normalizeEventTimestamp(readString(payload, ['sentAt']));
  if (explicitSentAt) {
    return explicitSentAt;
  }

  if (event.eventType === 'message.edited' || event.eventType === 'message.deleted') {
    return previousMessage?.sentAt ?? event.occurredAt;
  }

  return event.occurredAt;
}

function resolveUpdatedAt(event: ConversationEventV1, payload: Record<string, unknown>): string {
  return normalizeEventTimestamp(readString(payload, ['updatedAt', 'editedAt', 'deletedAt', 'sentAt'])) ?? event.occurredAt;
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
  const sourceText = resolveSourceText(event, payload, previousMessage);
  const sourceHtml = resolveSourceHtml(payload, previousMessage);
  const sourceLangDetected = resolveSourceLangDetected(payload, previousMessage);
  const translatedTextLatest = resolveTranslatedTextLatest(payload, previousMessage);
  const translatedTargetLangLatest = resolveTranslatedTargetLangLatest(payload, previousMessage);
  const deliveredText = resolveDeliveredText(event, payload, previousMessage);
  const deliveredLang = resolveDeliveredLang(payload, deliveredText, previousMessage);
  const translationStatusLatest = resolveTranslationStatusLatest(payload, previousMessage);
  const deliveryStatusLatest = resolveDeliveryStatusLatest(event, payload, previousMessage);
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
    deliveredText: sourceChanged ? resolveDeliveredText(event, payload, null) : deliveredText,
    deliveredLang: sourceChanged ? resolveDeliveredLang(payload, deliveredText, null) : deliveredLang,
    translationStatusLatest: sourceChanged ? resolveTranslationStatusLatest(payload, null) : translationStatusLatest,
    deliveryStatusLatest: sourceChanged ? resolveDeliveryStatusLatest(event, payload, null) : deliveryStatusLatest,
    isEdited,
    isDeleted
  };
}
