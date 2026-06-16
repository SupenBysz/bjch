'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');

const {
  applyConversationArchiveWriteModel,
  createConversationArchiveAppendOnlyEventRecord
} = require('../dist/conversation-archive-write-model.js');
const { materializeConversationMessage } = require('../dist/conversation-message-materializer.js');

function createIncomingEvent(overrides = {}) {
  return {
    eventId: 'event-incoming-1',
    conversationId: 'conversation-1',
    platform: 'telegram',
    accountId: 'account-1',
    eventType: 'message.incoming',
    direction: 'incoming',
    messageId: 'message-1',
    seq: 10,
    occurredAt: '2026-04-08T08:00:00.000Z',
    payload: {
      text: '你好',
      html: '<p>你好</p>',
      senderId: 'peer-1',
      sourceLangDetected: 'zh-CN'
    },
    ...overrides
  };
}

function createOutgoingDraftEvent(overrides = {}) {
  return {
    eventId: 'event-draft-1',
    conversationId: 'conversation-1',
    platform: 'telegram',
    accountId: 'account-1',
    eventType: 'message.outgoing.draft',
    direction: 'outgoing',
    clientMessageId: 'client-1',
    seq: 11,
    occurredAt: '2026-04-08T08:01:00.000Z',
    payload: {
      text: 'hello from desktop',
      translationStatus: 'pending'
    },
    ...overrides
  };
}

function createOutgoingSentEvent(overrides = {}) {
  return {
    eventId: 'event-sent-1',
    conversationId: 'conversation-1',
    platform: 'telegram',
    accountId: 'account-1',
    eventType: 'message.outgoing.sent',
    direction: 'outgoing',
    messageId: 'message-2',
    clientMessageId: 'client-1',
    seq: 12,
    occurredAt: '2026-04-08T08:01:05.000Z',
    payload: {
      text: 'hello from desktop',
      senderId: 'account-1'
    },
    ...overrides
  };
}

test('createConversationArchiveAppendOnlyEventRecord normalizes message ids and payload json', () => {
  const event = createIncomingEvent();
  const record = createConversationArchiveAppendOnlyEventRecord(event);

  assert.deepEqual(record, {
    eventId: 'event-incoming-1',
    conversationId: 'conversation-1',
    platform: 'telegram',
    accountId: 'account-1',
    messageId: 'message-1',
    clientMessageId: undefined,
    eventType: 'message.incoming',
    direction: 'incoming',
    seq: 10,
    occurredAt: '2026-04-08T08:00:00.000Z',
    observedAt: '2026-04-08T08:00:00.000Z',
    payloadJson: '{"text":"你好","html":"<p>你好</p>","senderId":"peer-1","sourceLangDetected":"zh-CN"}'
  });
});

test('materializeConversationMessage maps incoming events to received current state', () => {
  const message = materializeConversationMessage(createIncomingEvent());

  assert.deepEqual(message, {
    conversationId: 'conversation-1',
    platform: 'telegram',
    accountId: 'account-1',
    messageId: 'message-1',
    clientMessageId: undefined,
    direction: 'incoming',
    senderId: 'peer-1',
    senderRole: 'peer',
    sourceText: '你好',
    sourceHtml: '<p>你好</p>',
    sourceLangDetected: 'zh-CN',
    messageState: 'received',
    sentAt: '2026-04-08T08:00:00.000Z',
    updatedAt: '2026-04-08T08:00:00.000Z',
    translatedTextLatest: undefined,
    translatedTargetLangLatest: undefined,
    deliveredText: undefined,
    deliveredLang: undefined,
    translationStatusLatest: undefined,
    deliveryStatusLatest: undefined,
    isEdited: false,
    isDeleted: false
  });
});

test('materializeConversationMessage promotes outgoing draft to sent while preserving client message identity', () => {
  const draft = materializeConversationMessage(createOutgoingDraftEvent());
  assert.ok(draft);
  assert.equal(draft.messageState, 'draft');
  assert.equal(draft.messageId, 'client-1');
  assert.equal(draft.clientMessageId, 'client-1');
  assert.equal(draft.translationStatusLatest, 'pending');
  assert.equal(draft.deliveryStatusLatest, 'draft');

  const sent = materializeConversationMessage(createOutgoingSentEvent(), draft);
  assert.deepEqual(sent, {
    conversationId: 'conversation-1',
    platform: 'telegram',
    accountId: 'account-1',
    messageId: 'message-2',
    clientMessageId: 'client-1',
    direction: 'outgoing',
    senderId: 'account-1',
    senderRole: 'self',
    sourceText: 'hello from desktop',
    sourceHtml: undefined,
    sourceLangDetected: undefined,
    messageState: 'sent',
    sentAt: '2026-04-08T08:01:05.000Z',
    updatedAt: '2026-04-08T08:01:05.000Z',
    translatedTextLatest: undefined,
    translatedTargetLangLatest: undefined,
    deliveredText: 'hello from desktop',
    deliveredLang: undefined,
    translationStatusLatest: 'pending',
    deliveryStatusLatest: 'sent',
    isEdited: false,
    isDeleted: false
  });
});

test('materializeConversationMessage keeps original source and tracks delivered translated text', () => {
  const draft = materializeConversationMessage(createOutgoingDraftEvent());
  const preflight = materializeConversationMessage(
    createOutgoingDraftEvent({
      eventId: 'event-preflight-1',
      eventType: 'message.outgoing.preflight',
      seq: 12,
      occurredAt: '2026-04-08T08:01:03.000Z',
      payload: {
        text: 'hello from desktop',
        translatedText: '来自桌面的问候',
        deliveredText: '来自桌面的问候',
        targetLang: 'zh-CN',
        translationStatus: 'completed',
        deliveryStatus: 'preflight'
      }
    }),
    draft
  );
  const sent = materializeConversationMessage(
    createOutgoingSentEvent({
      payload: {
        text: '来自桌面的问候',
        senderId: 'account-1',
        sentAt: '2026-04-08T08:01:05.000Z'
      }
    }),
    preflight
  );

  assert.equal(sent?.sourceText, 'hello from desktop');
  assert.equal(sent?.translatedTextLatest, '来自桌面的问候');
  assert.equal(sent?.translatedTargetLangLatest, 'zh-CN');
  assert.equal(sent?.deliveredText, '来自桌面的问候');
  assert.equal(sent?.deliveredLang, 'zh-CN');
  assert.equal(sent?.translationStatusLatest, 'completed');
  assert.equal(sent?.deliveryStatusLatest, 'sent');
});

test('materializeConversationMessage treats outgoing sourceText as original when sent event has no previous draft', () => {
  const sent = materializeConversationMessage(createOutgoingSentEvent({
    clientMessageId: undefined,
    payload: {
      text: 'Good coffee machine',
      sourceText: '善良的咖啡机',
      deliveredText: 'Good coffee machine',
      deliveredLang: 'en',
      senderId: 'account-1',
      sentAt: '2026-04-08T08:01:05.000Z',
      translationStatus: 'completed',
      deliveryStatus: 'sent'
    }
  }));

  assert.equal(sent?.sourceText, '善良的咖啡机');
  assert.equal(sent?.deliveredText, 'Good coffee machine');
  assert.equal(sent?.deliveredLang, 'en');
  assert.equal(sent?.translationStatusLatest, 'completed');
  assert.equal(sent?.deliveryStatusLatest, 'sent');
});

test('materializeConversationMessage preserves multiline outgoing sent metadata', () => {
  const sent = materializeConversationMessage(createOutgoingSentEvent({
    clientMessageId: undefined,
    payload: {
      text: 'Hello Second line',
      sourceText: '你好\n第二行',
      translatedText: 'Hello\nSecond line',
      deliveredText: 'Hello\nSecond line',
      deliveredLang: 'en',
      senderId: 'account-1',
      sentAt: '2026-04-08T08:01:05.000Z',
      translationStatus: 'completed',
      deliveryStatus: 'sent'
    }
  }));

  assert.equal(sent?.sourceText, '你好\n第二行');
  assert.equal(sent?.translatedTextLatest, 'Hello\nSecond line');
  assert.equal(sent?.deliveredText, 'Hello\nSecond line');
  assert.equal(sent?.deliveredLang, 'en');
  assert.equal(sent?.translationStatusLatest, 'completed');
  assert.equal(sent?.deliveryStatusLatest, 'sent');
});

test('materializeConversationMessage rejects invalid observed message timestamps', () => {
  const message = materializeConversationMessage(
    createIncomingEvent({
      occurredAt: '2026-04-08T08:09:00.000Z',
      payload: {
        text: 'message with bad timestamp',
        sentAt: 'https://127.0.0.53:53/',
        updatedAt: '123'
      }
    })
  );

  assert.equal(message?.sentAt, '2026-04-08T08:09:00.000Z');
  assert.equal(message?.updatedAt, '2026-04-08T08:09:00.000Z');
});

test('materializeConversationMessage normalizes unix timestamp payloads', () => {
  const message = materializeConversationMessage(
    createIncomingEvent({
      payload: {
        text: 'message with unix timestamp',
        sentAt: '1775635200',
        updatedAt: '1775635200000'
      }
    })
  );

  assert.equal(message?.sentAt, '2026-04-08T08:00:00.000Z');
  assert.equal(message?.updatedAt, '2026-04-08T08:00:00.000Z');
});

test('materializeConversationMessage clears stale translation on edit and marks deleted messages', () => {
  const translatedSent = {
    ...materializeConversationMessage(createOutgoingSentEvent()),
    translatedTextLatest: '你好，来自桌面',
    translatedTargetLangLatest: 'zh-CN'
  };

  const editedEvent = createOutgoingSentEvent({
    eventId: 'event-edited-1',
    eventType: 'message.edited',
    seq: 13,
    occurredAt: '2026-04-08T08:02:00.000Z',
    payload: {
      text: 'hello from desktop, updated',
      editedAt: '2026-04-08T08:02:00.000Z'
    }
  });

  const edited = materializeConversationMessage(editedEvent, translatedSent);
  assert.deepEqual(edited, {
    conversationId: 'conversation-1',
    platform: 'telegram',
    accountId: 'account-1',
    messageId: 'message-2',
    clientMessageId: 'client-1',
    direction: 'outgoing',
    senderId: 'account-1',
    senderRole: 'self',
    sourceText: 'hello from desktop, updated',
    sourceHtml: undefined,
    sourceLangDetected: undefined,
    messageState: 'edited',
    sentAt: '2026-04-08T08:01:05.000Z',
    updatedAt: '2026-04-08T08:02:00.000Z',
    translatedTextLatest: undefined,
    translatedTargetLangLatest: undefined,
    deliveredText: undefined,
    deliveredLang: undefined,
    translationStatusLatest: undefined,
    deliveryStatusLatest: undefined,
    isEdited: true,
    isDeleted: false
  });

  const deleted = materializeConversationMessage(
    {
      ...editedEvent,
      eventId: 'event-deleted-1',
      eventType: 'message.deleted',
      seq: 14,
      occurredAt: '2026-04-08T08:03:00.000Z',
      payload: {
        deletedAt: '2026-04-08T08:03:00.000Z'
      }
    },
    edited
  );

  assert.deepEqual(deleted, {
    conversationId: 'conversation-1',
    platform: 'telegram',
    accountId: 'account-1',
    messageId: 'message-2',
    clientMessageId: 'client-1',
    direction: 'outgoing',
    senderId: 'account-1',
    senderRole: 'self',
    sourceText: 'hello from desktop, updated',
    sourceHtml: undefined,
    sourceLangDetected: undefined,
    messageState: 'deleted',
    sentAt: '2026-04-08T08:01:05.000Z',
    updatedAt: '2026-04-08T08:03:00.000Z',
    translatedTextLatest: undefined,
    translatedTargetLangLatest: undefined,
    deliveredText: undefined,
    deliveredLang: undefined,
    translationStatusLatest: undefined,
    deliveryStatusLatest: undefined,
    isEdited: false,
    isDeleted: true
  });
});

test('applyConversationArchiveWriteModel keeps translation and risk events append-only without message materialization', () => {
  const result = applyConversationArchiveWriteModel({
    eventId: 'translation-request-1',
    conversationId: 'conversation-1',
    platform: 'telegram',
    accountId: 'account-1',
    eventType: 'translation.requested',
    seq: 20,
    occurredAt: '2026-04-08T08:05:00.000Z',
    payload: {
      requestId: 'translation-request-1',
      targetLang: 'zh-CN',
      text: 'hello'
    }
  });

  assert.equal(result.eventAccepted, true);
  assert.equal(result.materializedMessageUpdated, false);
  assert.equal(result.materializedMessage, null);
  assert.deepEqual(result.appendOnlyEventRecord, {
    eventId: 'translation-request-1',
    conversationId: 'conversation-1',
    platform: 'telegram',
    accountId: 'account-1',
    messageId: undefined,
    clientMessageId: undefined,
    eventType: 'translation.requested',
    direction: undefined,
    seq: 20,
    occurredAt: '2026-04-08T08:05:00.000Z',
    observedAt: '2026-04-08T08:05:00.000Z',
    payloadJson: '{"requestId":"translation-request-1","targetLang":"zh-CN","text":"hello"}'
  });
});
