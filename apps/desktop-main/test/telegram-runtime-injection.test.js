'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');

const {
  createTelegramRuntimeInjectionController
} = require('../dist/telegram-runtime-injection.js');

function createHostApiRecorder() {
  const conversationEvents = [];
  const translationRequests = [];
  const debugStates = [];
  const sessionUpdates = [];
  const logs = [];
  const preparedOutgoingRequests = [];

  return {
    conversationEvents,
    translationRequests,
    debugStates,
    sessionUpdates,
    logs,
    preparedOutgoingRequests,
    hostApi: {
      session: {
        async getActive() {
          return {
            platform: 'telegram',
            accountId: 'telegram-account-1',
            viewId: 'view-1',
            sessionId: 'telegram-account-1',
            workspaceSessionId: 'workspace-1'
          };
        },
        async updateState(input) {
          sessionUpdates.push(input);
        }
      },
      identity: {
        async upsert() {}
      },
      conversation: {
        async emit(event) {
          conversationEvents.push(event);
        }
      },
      outgoing: {
        async prepare(input) {
          preparedOutgoingRequests.push(input);
          return {
            allowed: false,
            mode: 'strict',
            clientMessageId: input.clientMessageId,
            sourceText: input.sourceText,
            targetLang: input.targetLang,
            reasonCode: 'outgoing_prepare_not_implemented'
          };
        }
      },
      sendGate: {
        async evaluate() {
          return { allowed: true, mode: 'assist' };
        }
      },
      translation: {
        async request(input) {
          translationRequests.push(input);
          return {
            requestId: input.requestId,
            translatedText: '你好',
            confidence: 1,
            contextUsed: false,
            usage: {
              sourceCharCount: input.text.length,
              resultCharCount: 2,
              billableCharCount: 0,
              provider: 'mock',
              mode: input.mode,
              latencyMs: 0,
              success: true
            }
          };
        }
      },
      contacts: {
        async query() {
          return { items: [] };
        }
      },
      storage: {
        async get() {
          return null;
        },
        async set() {},
        async remove() {}
      },
      debug: {
        async log(level, message, extra) {
          logs.push({ level, message, extra });
        },
        async state(input) {
          debugStates.push(input);
        }
      },
      async emitLifecycle() {},
      async emitConversationEvent(event) {
        conversationEvents.push(event);
      },
      async prepareOutgoing(input) {
        preparedOutgoingRequests.push(input);
        return {
          allowed: false,
          mode: 'strict',
          clientMessageId: input.clientMessageId,
          sourceText: input.sourceText,
          targetLang: input.targetLang,
          reasonCode: 'outgoing_prepare_not_implemented'
        };
      },
      async requestTranslation(input) {
        translationRequests.push(input);
        return {
          requestId: input.requestId,
          translatedText: '你好',
          confidence: 1,
          contextUsed: false,
          usage: {
            sourceCharCount: input.text.length,
            resultCharCount: 2,
            billableCharCount: 0,
            provider: 'mock',
            mode: input.mode,
            latencyMs: 0,
            success: true
          }
        };
      },
      async requestSendGate() {
        return { allowed: true, mode: 'assist' };
      },
      async log(level, message, extra) {
        logs.push({ level, message, extra });
      }
    }
  };
}

function createMessageObservedSignal(overrides = {}) {
  return {
    platform: 'telegram',
    viewId: 'view-1',
    accountId: 'telegram-account-1',
    occurredAt: '2026-04-11T08:00:00.000Z',
    type: 'message_observed',
    payload: {
      conversationId: 'conversation-1',
      messageId: 'message-1',
      direction: 'incoming',
      text: 'hello from telegram',
      html: '<p>hello from telegram</p>',
      sentAt: '2026-04-11T08:00:00.000Z',
      senderId: 'peer-1',
      conversationTitle: 'Conversation One',
      confidence: 0.72,
      sourceSignals: ['dom:message-candidate', 'message-id:native'],
      observedAt: '2026-04-11T08:00:01.000Z',
      ...overrides
    }
  };
}

test('telegram runtime injection publishes message observation diagnostics and ignores duplicates', async () => {
  const recorder = createHostApiRecorder();
  const controller = createTelegramRuntimeInjectionController({
    accountId: 'telegram-account-1',
    viewId: 'view-1',
    hostApi: recorder.hostApi
  });

  await controller.handleSignal(createMessageObservedSignal());
  await controller.handleSignal(createMessageObservedSignal());

  assert.equal(recorder.conversationEvents.length, 1);
  assert.equal(recorder.translationRequests.length, 1);
  assert.equal(recorder.conversationEvents[0].eventType, 'message.incoming');
  assert.equal(recorder.conversationEvents[0].messageId, 'message-1');

  const messageObservationStates = recorder.debugStates
    .map((state) => state.extra?.messageObservation)
    .filter(Boolean);
  assert.ok(messageObservationStates.length >= 2);
  assert.deepEqual(messageObservationStates.at(-1), {
    total: 1,
    incomingCount: 1,
    outgoingCount: 0,
    duplicateCount: 1,
    lastConversationId: 'conversation-1',
    lastMessageId: 'message-1',
    lastDirection: 'incoming',
    lastTextCharCount: 'hello from telegram'.length,
    lastObservedAt: '2026-04-11T08:00:01.000Z',
    lastSourceSignals: ['dom:message-candidate', 'message-id:native'],
    lastConfidence: 0.72
  });

  const snapshot = controller.snapshot();
  assert.equal(snapshot.stages.find((stage) => stage.stageId === 'message_observer')?.status, 'validated');
});

test('telegram runtime injection records outgoing observed messages without requesting translation', async () => {
  const recorder = createHostApiRecorder();
  const controller = createTelegramRuntimeInjectionController({
    accountId: 'telegram-account-1',
    viewId: 'view-1',
    hostApi: recorder.hostApi
  });

  await controller.handleSignal(
    createMessageObservedSignal({
      messageId: 'message-out-1',
      direction: 'outgoing',
      text: 'sent from desktop',
      senderId: 'telegram-account-1'
    })
  );

  assert.equal(recorder.conversationEvents.length, 1);
  assert.equal(recorder.translationRequests.length, 0);
  assert.equal(recorder.conversationEvents[0].eventType, 'message.outgoing.sent');

  const messageObservation = recorder.debugStates.at(-1).extra.messageObservation;
  assert.equal(messageObservation.total, 1);
  assert.equal(messageObservation.outgoingCount, 1);
  assert.equal(messageObservation.lastDirection, 'outgoing');
});

test('telegram runtime injection forwards outgoing preparation to host and preserves strict block', async () => {
  const recorder = createHostApiRecorder();
  const controller = createTelegramRuntimeInjectionController({
    accountId: 'telegram-account-1',
    viewId: 'view-1',
    hostApi: recorder.hostApi
  });

  const result = await controller.handleOutgoingPrepareRequest({
    platform: 'telegram',
    viewId: 'view-1',
    accountId: 'telegram-account-1',
    occurredAt: '2026-04-11T08:05:00.000Z',
    conversationId: 'conversation-1',
    clientMessageId: 'client-1',
    sourceText: 'hello',
    sourceMode: 'auto',
    targetLang: 'en'
  });

  assert.equal(recorder.preparedOutgoingRequests.length, 1);
  assert.equal(recorder.preparedOutgoingRequests[0].sourceText, 'hello');
  assert.deepEqual(result, {
    allowed: false,
    mode: 'strict',
    clientMessageId: 'client-1',
    sourceText: 'hello',
    targetLang: 'en',
    reasonCode: 'outgoing_prepare_not_implemented'
  });

  const snapshot = controller.snapshot();
  assert.equal(snapshot.stages.find((stage) => stage.stageId === 'send_gate')?.status, 'validated');
});
