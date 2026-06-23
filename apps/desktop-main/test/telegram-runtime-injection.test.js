'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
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
  assert.equal(recorder.translationRequests[0].mode, 'translate_with_context');
  assert.deepEqual(recorder.translationRequests[0].contextMessages, ['会话：Conversation One', '渠道：Telegram']);

  const messageObservationStates = recorder.debugStates
    .map((state) => state.extra?.messageObservation)
    .filter(Boolean);
  assert.ok(messageObservationStates.length >= 2);
  assert.deepEqual(messageObservationStates.at(-1), {
    total: 1,
    incomingCount: 1,
    outgoingCount: 0,
    deletedCount: 0,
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

test('telegram runtime injection hashes unsafe fallback message ids before external request identifiers', async () => {
  const recorder = createHostApiRecorder();
  const controller = createTelegramRuntimeInjectionController({
    accountId: 'telegram-account-1',
    viewId: 'view-1',
    hostApi: recorder.hostApi
  });
  const unsafeMessageId = 'telegram:107306117251088@lid|incoming|[11:55, 5/17/2026] 林菲菲（徒弟）:|Are you okay?';

  await controller.handleSignal(createMessageObservedSignal({
    messageId: unsafeMessageId,
    text: 'Are you okay?',
    conversationTitle: '林菲菲（徒弟）'
  }));

  assert.equal(recorder.conversationEvents.length, 1);
  assert.equal(recorder.translationRequests.length, 1);
  assert.equal(recorder.conversationEvents[0].messageId, unsafeMessageId);
  assert.match(recorder.conversationEvents[0].eventId, /^telegram-runtime:h[a-f0-9]{24}$/);
  assert.match(recorder.translationRequests[0].requestId, /^telegram-runtime:translation:h[a-f0-9]{24}$/);
  assert.ok(!recorder.conversationEvents[0].eventId.includes('林菲菲'));
  assert.ok(!recorder.conversationEvents[0].eventId.includes('Are you okay'));
  assert.ok(!recorder.translationRequests[0].requestId.includes('林菲菲'));
  assert.ok(!recorder.translationRequests[0].requestId.includes('Are you okay'));
});

test('telegram runtime injection allows one attachment enrichment event for an observed message', async () => {
  const recorder = createHostApiRecorder();
  const controller = createTelegramRuntimeInjectionController({
    accountId: 'telegram-account-1',
    viewId: 'view-1',
    hostApi: recorder.hostApi
  });

  await controller.handleSignal(createMessageObservedSignal({
    text: 'voice message',
    sourceSignals: ['dom:message-candidate', 'media:telegram-voice']
  }));
  await controller.handleSignal(createMessageObservedSignal({
    text: 'voice message',
    attachments: [
      {
        assetLocalId: 'telegram-voice:telegram-account-1:message-1:abc',
        kind: 'audio',
        mimeType: 'audio/ogg',
        fileName: 'message-1.ogg',
        sourceUrl: 'data:audio/ogg;base64,T2dnUw==',
        sizeBytes: 1024,
        sortOrder: 0
      }
    ],
    sourceSignals: ['dom:message-candidate', 'media:telegram-voice', 'media:attachment-enriched']
  }));
  await controller.handleSignal(createMessageObservedSignal({
    text: 'voice message',
    attachments: [
      {
        assetLocalId: 'telegram-voice:telegram-account-1:message-1:abc',
        kind: 'audio',
        mimeType: 'audio/ogg',
        fileName: 'message-1.ogg',
        sourceUrl: 'data:audio/ogg;base64,T2dnUw==',
        sizeBytes: 1024,
        sortOrder: 0
      }
    ],
    sourceSignals: ['dom:message-candidate', 'media:telegram-voice', 'media:attachment-enriched']
  }));

  assert.equal(recorder.conversationEvents.length, 2);
  assert.equal(recorder.conversationEvents[0].eventId, 'telegram-runtime:message-1');
  assert.equal(recorder.conversationEvents[1].eventId, 'telegram-runtime:attachments:message-1');
  assert.equal(recorder.conversationEvents[1].payload.attachments.length, 1);
  assert.equal(recorder.translationRequests.length, 1);
});

test('telegram runtime injection keeps message observation when incoming translation fails', async () => {
  const recorder = createHostApiRecorder();
  recorder.hostApi.requestTranslation = async (input) => {
    recorder.translationRequests.push(input);
    throw new Error('translation_ai_context_placeholder_response');
  };
  const controller = createTelegramRuntimeInjectionController({
    accountId: 'telegram-account-1',
    viewId: 'view-1',
    hostApi: recorder.hostApi
  });

  await controller.handleSignal(createMessageObservedSignal());

  assert.equal(recorder.conversationEvents.length, 1);
  assert.equal(recorder.translationRequests.length, 1);
  assert.equal(recorder.translationRequests[0].mode, 'translate_with_context');
  assert.equal(recorder.logs.length, 1);
  assert.equal(recorder.logs[0].level, 'warn');
  assert.match(recorder.logs[0].message, /incoming translation request failed/);
  assert.match(recorder.logs[0].extra.error, /translation_ai_context_placeholder_response/);
});

test('telegram runtime injection publishes runtime signal diagnostics for auth session and input', async () => {
  const recorder = createHostApiRecorder();
  const controller = createTelegramRuntimeInjectionController({
    accountId: 'telegram-account-1',
    viewId: 'view-1',
    hostApi: recorder.hostApi
  });

  await controller.handleSignal({
    platform: 'telegram',
    viewId: 'view-1',
    accountId: 'telegram-account-1',
    occurredAt: '2026-04-11T09:00:00.000Z',
    type: 'auth_state',
    payload: {
      authState: 'logged_in'
    }
  });
  await controller.handleSignal({
    platform: 'telegram',
    viewId: 'view-1',
    accountId: 'telegram-account-1',
    occurredAt: '2026-04-11T09:01:00.000Z',
    type: 'session_snapshot',
    payload: {
      conversationId: 'telegram:peer-1',
      peerId: 'peer-1',
      title: 'Peer One',
      kind: 'user',
      unreadCount: 2
    }
  });
  await controller.handleSignal({
    platform: 'telegram',
    viewId: 'view-1',
    accountId: 'telegram-account-1',
    occurredAt: '2026-04-11T09:02:00.000Z',
    type: 'input_ready',
    payload: {
      selector: '.message-input-wrapper #editable-message-text',
      inputKind: 'contenteditable'
    }
  });

  const runtimeSignalStates = recorder.debugStates
    .map((state) => state.extra?.runtimeSignals)
    .filter(Boolean);
  assert.equal(runtimeSignalStates.length, 3);
  assert.deepEqual(runtimeSignalStates.at(-1), {
    authState: 'logged_in',
    conversationId: 'telegram:peer-1',
    chatId: 'peer-1',
    conversationTitle: 'Peer One',
    inputSelector: '.message-input-wrapper #editable-message-text',
    inputKind: 'contenteditable',
    lastSignalType: 'input_ready',
    lastOccurredAt: '2026-04-11T09:02:00.000Z',
    pageRuntimeArtifact: false
  });
});

test('telegram runtime injection applies account unread count to session state', async () => {
  const recorder = createHostApiRecorder();
  const controller = createTelegramRuntimeInjectionController({
    accountId: 'telegram-account-1',
    viewId: 'view-1',
    hostApi: recorder.hostApi
  });

  await controller.handleSignal({
    platform: 'telegram',
    viewId: 'view-1',
    accountId: 'telegram-account-1',
    occurredAt: '2026-04-11T09:02:30.000Z',
    type: 'account_unread',
    payload: {
      unreadCount: 7,
      source: 'all_folder_tab',
      confidence: 0.88,
      sourceSignals: ['dom:chat-folders', 'tab:first-visible']
    }
  });

  assert.equal(recorder.sessionUpdates.length, 1);
  assert.deepEqual(recorder.sessionUpdates[0], {
    accountId: 'telegram-account-1',
    unreadCount: 7,
    extra: {
      accountSignalType: 'account_unread',
      source: 'all_folder_tab',
      confidence: 0.88,
      sourceSignals: ['dom:chat-folders', 'tab:first-visible']
    }
  });

  const runtimeSignalStates = recorder.debugStates
    .map((state) => state.extra?.runtimeSignals)
    .filter(Boolean);
  assert.equal(runtimeSignalStates.length, 1);
  assert.equal(runtimeSignalStates[0].lastSignalType, 'account_unread');
  assert.equal(runtimeSignalStates[0].lastOccurredAt, '2026-04-11T09:02:30.000Z');
  assert.equal(runtimeSignalStates[0].accountUnreadCount, 7);
});

test('telegram runtime injection publishes outgoing send diagnostics summary', async () => {
  const recorder = createHostApiRecorder();
  const controller = createTelegramRuntimeInjectionController({
    accountId: 'telegram-account-1',
    viewId: 'view-1',
    hostApi: recorder.hostApi
  });

  await controller.handleSignal({
    platform: 'telegram',
    viewId: 'view-1',
    accountId: 'telegram-account-1',
    occurredAt: '2026-04-11T09:03:00.000Z',
    type: 'outgoing_send_state',
    payload: {
      status: 'native_replayed',
      bindCount: 2,
      prepareCount: 1,
      blockedCount: 0,
      failedCount: 0,
      replayCount: 1,
      echoMatchedCount: 1,
      pendingEchoCount: 0,
      preparing: false,
      replayInProgress: false,
      input: {
        selector: '.message-input-wrapper #editable-message-text',
        textLength: 12
      },
      sendButton: {
        selector: '.btn-send',
        textLength: 0
      },
      lastUpdatedAt: '2026-04-11T09:03:00.000Z',
      lastReason: 'native_replayed',
      lastPrepareAllowed: true,
      lastPrepareMode: 'strict',
      lastTrigger: 'click',
      lastTranslationId: 'telegram-translation-1',
      lastNativeReplaySuccess: true,
      lastEchoMatchedAt: '2026-04-11T09:03:01.000Z',
      lastEchoMessageId: 'telegram-message-out-1'
    }
  });

  const outgoingSendStates = recorder.debugStates
    .map((state) => state.extra?.outgoingSend)
    .filter(Boolean);
  assert.equal(outgoingSendStates.length, 1);
  assert.deepEqual(outgoingSendStates[0], {
    status: 'native_replayed',
    bindCount: 2,
    prepareCount: 1,
    blockedCount: 0,
    failedCount: 0,
    replayCount: 1,
    echoMatchedCount: 1,
    pendingEchoCount: 0,
    preparing: false,
    replayInProgress: false,
    input: {
      selector: '.message-input-wrapper #editable-message-text',
      textLength: 12
    },
    sendButton: {
      selector: '.btn-send',
      textLength: 0
    },
    lastUpdatedAt: '2026-04-11T09:03:00.000Z',
    lastReason: 'native_replayed',
    lastPrepareAllowed: true,
    lastPrepareMode: 'strict',
    lastTrigger: 'click',
    lastTranslationId: 'telegram-translation-1',
    lastNativeReplaySuccess: true,
    lastEchoMatchedAt: '2026-04-11T09:03:01.000Z',
    lastEchoMessageId: 'telegram-message-out-1'
  });
});

test('telegram runtime injection emits deleted message events after observed message', async () => {
  const recorder = createHostApiRecorder();
  const controller = createTelegramRuntimeInjectionController({
    accountId: 'telegram-account-1',
    viewId: 'view-1',
    hostApi: recorder.hostApi
  });

  await controller.handleSignal(createMessageObservedSignal());
  await controller.handleSignal(
    createMessageObservedSignal({
      text: 'This message was deleted',
      deleted: true,
      deletedAt: '2026-04-11T08:01:00.000Z',
      sourceSignals: ['dom:message-candidate', 'message-state:deleted-placeholder']
    })
  );
  await controller.handleSignal(
    createMessageObservedSignal({
      text: 'This message was deleted',
      deleted: true,
      deletedAt: '2026-04-11T08:01:00.000Z',
      sourceSignals: ['dom:message-candidate', 'message-state:deleted-placeholder']
    })
  );

  assert.equal(recorder.conversationEvents.length, 2);
  assert.equal(recorder.translationRequests.length, 1);
  assert.equal(recorder.conversationEvents[1].eventType, 'message.deleted');
  assert.equal(recorder.conversationEvents[1].eventId, 'telegram-runtime:deleted:message-1');
  assert.equal(recorder.conversationEvents[1].occurredAt, '2026-04-11T08:01:00.000Z');
  assert.equal(recorder.conversationEvents[1].payload.deleted, true);
  assert.equal(recorder.conversationEvents[1].payload.isDeleted, true);

  const messageObservation = recorder.debugStates.at(-1).extra.messageObservation;
  assert.equal(messageObservation.total, 2);
  assert.equal(messageObservation.deletedCount, 1);
  assert.equal(messageObservation.duplicateCount, 1);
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

test('telegram runtime injection preserves outgoing translated delivery metadata for archive', async () => {
  const recorder = createHostApiRecorder();
  const controller = createTelegramRuntimeInjectionController({
    accountId: 'telegram-account-1',
    viewId: 'view-1',
    hostApi: recorder.hostApi
  });

  await controller.handleSignal(
    createMessageObservedSignal({
      messageId: 'message-out-translated-1',
      clientMessageId: 'client-translated-1',
      direction: 'outgoing',
      text: 'Hola',
      sourceText: '你好',
      translatedText: 'Hola',
      deliveredText: 'Hola',
      targetLang: 'es',
      deliveredLang: 'es',
      translationId: 'translation-1',
      translationStatus: 'completed',
      deliveryStatus: 'sent',
      senderId: 'telegram-account-1'
    })
  );

  assert.equal(recorder.conversationEvents.length, 1);
  assert.equal(recorder.translationRequests.length, 0);
  assert.equal(recorder.conversationEvents[0].eventType, 'message.outgoing.sent');
  assert.deepEqual(recorder.conversationEvents[0].payload, {
    accountIdentity: {
      id: 'telegram-account-1',
      username: '',
      displayName: '',
      label: '',
      platform: 'telegram',
      idKind: 'unknown',
      source: 'current_capture',
      confidence: 'low',
      observedAt: '2026-04-11T08:00:01.000Z'
    },
    customerIdentity: {
      id: 'telegram-fixture-peer',
      username: '',
      displayName: 'Conversation One',
      label: 'Conversation One',
      platform: 'telegram',
      idKind: 'platform_global_user_id',
      source: 'current_capture',
      confidence: 'high',
      observedAt: '2026-04-11T08:00:01.000Z'
    },
    conversationLabel: 'Conversation One',
    text: 'Hola',
    html: '<p>hello from telegram</p>',
    attachments: undefined,
    senderId: 'telegram-account-1',
    sentAt: '2026-04-11T08:00:00.000Z',
    conversationTitle: 'Conversation One',
    sourceText: '你好',
    translatedText: 'Hola',
    deliveredText: 'Hola',
    sourceLangDetected: undefined,
    detectedSourceLang: undefined,
    targetLang: 'es',
    translatedTargetLang: 'es',
    deliveredLang: 'es',
    translationId: 'translation-1',
    translationStatus: 'completed',
    deliveryStatus: 'sent',
    deleted: false,
    isDeleted: false,
    deletedAt: undefined,
    eventType: undefined
  });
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

test('telegram fallback fixture send path prepares outgoing translation before appending sent echo', () => {
  const recorder = createHostApiRecorder();
  const controller = createTelegramRuntimeInjectionController({
    accountId: 'telegram-account-1',
    viewId: 'view-1',
    hostApi: recorder.hostApi
  });

  const script = controller.buildInjectionScript();

  assert.match(script, /bridge\.prepareOutgoing\(\{/);
  assert.match(script, /sourceText: text/);
  assert.match(script, /sourceMode: 'auto'/);
  assert.match(script, /appendOutgoingMessage\(sendText, clientMessageId/);
  assert.doesNotMatch(script, /const decision = await bridge\.requestSendGate/);
  assert.doesNotMatch(script, /appendOutgoingMessage\(text, clientMessageId\)/);
});

test('local telegram artifact fixture send path uses host outgoing preparation', () => {
  const source = fs.readFileSync(path.join(__dirname, '../src/local-plugin-artifacts.ts'), 'utf8');
  const fixtureStart = source.indexOf("async function trySendDraft() {");
  assert.notEqual(fixtureStart, -1);
  const fixtureSnippet = source.slice(fixtureStart, fixtureStart + 5000);

  assert.match(fixtureSnippet, /bridge\.prepareOutgoing\(\{/);
  assert.match(fixtureSnippet, /sourceText: text/);
  assert.match(fixtureSnippet, /sourceMode,/);
  assert.match(fixtureSnippet, /appendOutgoingMessage\(sendText, clientMessageId/);
  assert.doesNotMatch(fixtureSnippet, /const decision = await bridge\.requestSendGate/);
  assert.doesNotMatch(fixtureSnippet, /appendOutgoingMessage\(text, clientMessageId\)/);
});

test('local telegram runtime reserves footer notch space for preview toolbar', () => {
  const source = fs.readFileSync(path.join(__dirname, '../src/local-plugin-artifacts.ts'), 'utf8');

  assert.match(source, /\.middle-column-footer \{/);
  assert.match(source, /margin-top: 28px !important;/);
  assert.match(source, /padding-right: 0 !important;/);
  assert.match(source, /#MiddleColumn \.middle-column-footer::before \{/);
  assert.match(source, /top: -2\.25rem !important;/);
  assert.match(source, /#MiddleColumn \.middle-column-footer::before \{\n\s*top: -2\.25rem !important;\n\s*pointer-events: none !important;\n\s*\}/);
  assert.match(source, /#MiddleColumn \.messages-container \{/);
  assert.match(source, /max-width: none !important;/);
  assert.doesNotMatch(source, /\.middle-column-footer\.with-notch \{/);
  assert.doesNotMatch(source, /padding-top: 28px !important;/);
});

test('local telegram runtime syncs All folder unread count to account badge state', () => {
  const source = fs.readFileSync(path.join(__dirname, '../src/local-plugin-artifacts.ts'), 'utf8');
  const runtimeStart = source.indexOf('const telegramAdapterRuntime = String.raw`');
  const runtimeEnd = source.indexOf('const whatsappAdapterRuntime = String.raw`');
  assert.notEqual(runtimeStart, -1);
  assert.notEqual(runtimeEnd, -1);
  const runtimeSnippet = source.slice(runtimeStart, runtimeEnd);

  assert.match(runtimeSnippet, /function readTelegramAccountUnreadCountFromAllFolder\(\)/);
  assert.match(runtimeSnippet, /collectTelegramVisibleAllFolderTabs\(\)/);
  assert.match(runtimeSnippet, /function isTelegramAllFolderTabLabel\(value\)/);
  assert.match(runtimeSnippet, /function isTelegramLikelyFolderTabCandidate\(candidate, tabList\)/);
  assert.match(runtimeSnippet, /compactText\.match\(\/\^\(\?:all\|全部\|所有\|全部聊天\|所有聊天\)\(\\d\{1,5\}\)\(\?:\\\+\)\?\$\/i\)/);
  assert.match(runtimeSnippet, /if \(!isTelegramLikelyFolderTabCandidate\(candidate, tabList\)\) \{/);
  assert.match(runtimeSnippet, /return null;/);
  assert.match(runtimeSnippet, /typeof unreadCount !== 'number' \|\| !Number\.isFinite\(unreadCount\)/);
  assert.match(runtimeSnippet, /emitRuntimeSignal\('account_unread'/);
  assert.match(runtimeSnippet, /source: 'all_folder_tab'/);
  assert.match(runtimeSnippet, /scheduleTelegramAccountUnreadCountProbe\('account_unread_bootstrap'\)/);
  assert.match(runtimeSnippet, /const TELEGRAM_ACCOUNT_UNREAD_FALLBACK_INTERVAL_MS = 30000/);
  assert.match(runtimeSnippet, /scheduleTelegramAccountUnreadCountProbe\('account_unread_fallback'\)/);
  assert.match(runtimeSnippet, /if \(document\.hidden\) \{/);
  assert.doesNotMatch(runtimeSnippet, /scheduleTelegramAccountUnreadCountProbe\('account_unread_interval'\)/);
  assert.match(runtimeSnippet, /function isTelegramAccountUnreadMutationRecord\(record\)/);
  assert.match(runtimeSnippet, /window\.__kt4ForceTelegramAccountUnreadProbe = \(\) => \{/);
});

test('local telegram runtime does not actively open account profile for identity capture', () => {
  const source = fs.readFileSync(path.join(__dirname, '../src/local-plugin-artifacts.ts'), 'utf8');
  const runtimeStart = source.indexOf('const telegramAdapterRuntime = String.raw`');
  const runtimeEnd = source.indexOf('const whatsappAdapterRuntime = String.raw`');
  assert.notEqual(runtimeStart, -1);
  assert.notEqual(runtimeEnd, -1);
  const runtimeSnippet = source.slice(runtimeStart, runtimeEnd);

  assert.doesNotMatch(runtimeSnippet, /scheduleTelegramAccountProfileProbe/);
  assert.doesNotMatch(runtimeSnippet, /findTelegramAccountProfileTrigger/);
  assert.doesNotMatch(runtimeSnippet, /telegramAccountProfileProbe/);
});

test('local telegram shared contact profile panel uses complex field layout and dynamic toolbar offset', () => {
  const source = fs.readFileSync(path.join(__dirname, '../src/local-plugin-artifacts.ts'), 'utf8');

  assert.match(source, /--kt4-contact-profile-panel-toolbar-offset:0px/);
  assert.match(source, /function getContactProfilePanelToolbarOffset/);
  assert.match(source, /applyContactProfilePanelToolbarOffset\(root\)/);
  assert.match(source, /data-field-layout="complex"/);
  assert.match(source, /data-field-kind="textarea"/);
  assert.match(source, /data-field-kind="multi-select"/);
  assert.match(source, /kt4-contact-profile-panel__field-heading/);
  assert.match(source, /kt4-contact-profile-panel__field-content/);
  assert.match(source, /savingHint: '正在保存并更新显示'/);
  assert.match(source, /kt4-contact-profile-panel__saving/);
  assert.match(source, /data-saving="true"/);
  assert.match(source, /function isContentDirty/);
  assert.match(source, /function isSummaryVisibilityDirty/);
  assert.match(source, /function updatePanelSummaryVisibilityDraft/);
  assert.match(source, /function setPanelSummaryVisibilitySaving/);
  assert.match(source, /function requestConversationDecorationRefresh/);
  assert.match(source, /function capturePanelFocusSnapshot/);
  assert.match(source, /function restorePanelFocusSnapshot/);
  assert.match(source, /function isPanelFocusInside/);
  assert.match(source, /restorePanelFocusSnapshot\(root, focusSnapshot\)/);
  assert.match(source, /if \(isPanelFocusInside\(root\)\) \{\s*return false;\s*\}/);
  assert.match(source, /isDirty\(\) \|\| isPanelFocusInside\(root\)/);
  assert.match(source, /kt4-contact-profile-panel__input:focus/);
  assert.match(source, /kt4-contact-profile-panel__select:focus/);
  assert.match(source, /kt4-contact-profile-panel__textarea:focus/);
  assert.match(source, /data-summary-visibility-checked/);
  assert.match(source, /const summaryDirty = isSummaryVisibilityDirty\(\);/);
  assert.match(
    source,
    /await callPanelBridgeMethod\('setContactProfileSummaryVisibilityOverrides', nextSummaryVisibilityOverrides\)/
  );
  assert.match(source, /requestConversationDecorationRefresh\(\);/);
  assert.match(source, /commitPanelSummaryVisibilityInputs\(root\)/);
  assert.match(source, /updatePanelSummaryVisibilityDraft\(nextOverrides, root\)/);
  assert.match(source, /summaryVisibilityOverrides: current\.initialSummaryVisibilityOverrides \|\| \{\}/);
  const tagFieldStart = source.indexOf("root.querySelectorAll('[data-tag-field]').forEach((input) => {");
  const tagFieldEnd = source.indexOf("root.querySelectorAll('[data-tag-color-field]')", tagFieldStart);
  assert.notEqual(tagFieldStart, -1);
  assert.notEqual(tagFieldEnd, -1);
  const tagFieldSnippet = source.slice(tagFieldStart, tagFieldEnd);
  assert.doesNotMatch(source, /void persistPanelSummaryVisibilityOverrides\(nextOverrides, root\)/);
  assert.doesNotMatch(source, /state\.summaryVisibilitySaving = true;\s*renderPanel\(\);/);
  assert.doesNotMatch(source, /state\.summaryVisibilitySaving = false;\s*renderPanel\(\);\s*showPanelMessage\('success', labels\.summarySaved\)/);
  assert.doesNotMatch(tagFieldSnippet, /renderPanel\(\)/);
  assert.doesNotMatch(source, /data-multiline="true"/);
});

test('local telegram runtime forces conversation tags refresh immediately after cache reset', () => {
  const source = fs.readFileSync(path.join(__dirname, '../src/local-plugin-artifacts.ts'), 'utf8');
  const injectionSource = fs.readFileSync(path.join(__dirname, '../src/telegram-runtime-injection.ts'), 'utf8');
  const runtimeStart = source.indexOf('const telegramAdapterRuntime = String.raw`');
  const runtimeEnd = source.indexOf('const whatsappAdapterRuntime = String.raw`');
  assert.notEqual(runtimeStart, -1);
  assert.notEqual(runtimeEnd, -1);
  const runtimeSnippet = source.slice(runtimeStart, runtimeEnd);

  assert.match(runtimeSnippet, /window\.__kt4ForceConversationListDecorationRefresh = \(\) => \{/);
  assert.match(runtimeSnippet, /conversationListDecorationForceRefresh = true;\s*conversationListDecorationScheduled = false;\s*void Promise\.resolve\(\)\.then\(refreshConversationListDecorations\)/);
  assert.match(source, /function refreshCurrentConversationDecorationNow\(\)/);
  assert.match(source, /function buildImmediateConversationDecorationFromPanelState\(\)/);
  assert.match(source, /function applyImmediateConversationDecorationFromPanelState\(\)/);
  assert.match(source, /const optimisticDecoration = buildImmediateConversationDecorationFromPanelState\(\)/);
  assert.match(source, /immediateApplied = applyCurrentConversationDecorationPatch\(optimisticDecoration\)/);
  assert.match(source, /const optimisticApplied = applyCurrentConversationDecorationPatch\(optimisticDecoration\)/);
  assert.match(source, /bridge\.requestConversationListDecorations\(\{\s*rows: \[row\],\s*force: true\s*\}\)/);
  assert.match(runtimeSnippet, /window\.__kt4ApplyContactProfileConversationListDecoration = \(payload\) => \{/);
  assert.match(runtimeSnippet, /window\.__kt4TelegramArtifactRuntimeBootstrapKey === bootstrapKey/);
  assert.match(injectionSource, /const artifactContentHash = \$\{artifactContentHashJson\};/);
  assert.match(injectionSource, /artifactContentHash,/);
  assert.match(runtimeSnippet, /args\.artifactContentHash/);
  assert.doesNotMatch(runtimeSnippet, /preparedAt,\s*\n\s*args\.preparedArtifacts && args\.preparedArtifacts\.runtimeBytes/);
  assert.match(runtimeSnippet, /CONVERSATION_LIST_DECORATION_RENDER_CACHE_MAX_ENTRIES = 800/);
  assert.match(runtimeSnippet, /CONVERSATION_LIST_DECORATION_PATCH_CACHE_MAX_ENTRIES = 400/);
  assert.match(runtimeSnippet, /function pruneConversationDecorationCaches\(\) \{/);
  assert.match(runtimeSnippet, /function setConversationDecorationRenderCache\(cacheKey, decoration\) \{/);
  assert.match(runtimeSnippet, /function setConversationDecorationLocalPatchCache\(cacheKey, expiresAt\) \{/);
  assert.match(runtimeSnippet, /collectVisibleConversationRows\(\)\.forEach\(\(row\) => \{/);
  assert.match(runtimeSnippet, /rowKeys\.forEach\(addCacheKeys\)/);
  assert.match(runtimeSnippet, /setConversationDecorationLocalPatchCache\(cacheKey, expiresAt\)/);
  assert.match(runtimeSnippet, /window\.__kt4ResetConversationListDecorationCache = \(\) => \{/);
  assert.match(runtimeSnippet, /conversationListDecorationRenderCache\.clear\(\);/);
});

test('local telegram conversation tags preserve rendered chips during scroll cache misses', () => {
  const source = fs.readFileSync(path.join(__dirname, '../src/local-plugin-artifacts.ts'), 'utf8');
  const runtimeStart = source.indexOf('const telegramAdapterRuntime = String.raw`');
  const runtimeEnd = source.indexOf('const whatsappAdapterRuntime = String.raw`');
  assert.notEqual(runtimeStart, -1);
  assert.notEqual(runtimeEnd, -1);
  const runtimeSnippet = source.slice(runtimeStart, runtimeEnd);
  const applyCacheStart = runtimeSnippet.indexOf('function applyConversationDecorationsFromCache(rows, activeConversation) {');
  const refreshStart = runtimeSnippet.indexOf('async function refreshConversationListDecorations() {');
  assert.notEqual(applyCacheStart, -1);
  assert.notEqual(refreshStart, -1);
  const applyCacheSnippet = runtimeSnippet.slice(applyCacheStart, applyCacheStart + 1600);
  const refreshSnippet = runtimeSnippet.slice(refreshStart, refreshStart + 8200);

  assert.match(runtimeSnippet, /function preserveOrClearMissingConversationDecoration\(row\) \{/);
  assert.match(runtimeSnippet, /function doesRenderedConversationDecorationBelongToRow\(row, decoration\) \{/);
  assert.match(runtimeSnippet, /row\.node\.dataset\.kt4ConversationDecorationState = 'unknown'/);
  assert.match(runtimeSnippet, /row\.node\.dataset\.kt4ConversationDecorationState = 'identity_changed'/);
  assert.match(runtimeSnippet, /function scheduleRenderVisibleConversationDecorationsFromCache\(\) \{/);
  assert.match(runtimeSnippet, /window\.addEventListener\('scroll', scheduleRenderVisibleConversationDecorationsFromCache, true\)/);
  assert.match(applyCacheSnippet, /hasConversationDecorationRenderCacheEntry\(row\)[\s\S]*clearConversationTagStrip\(row\.node\)/);
  assert.match(applyCacheSnippet, /preserveOrClearMissingConversationDecoration\(row\)/);
  assert.match(refreshSnippet, /const decorationRecord = resolveConversationDecorationRecord\(decorationMap, rows, row\)/);
  assert.match(refreshSnippet, /if \(decorationRecord && Array\.isArray\(decorationRecord\.chips\)\) \{[\s\S]*clearConversationTagStrip\(row\.node\)/);
  assert.match(refreshSnippet, /preserveOrClearMissingConversationDecoration\(row\)/);
});

test('local telegram runtime translates visible conversation list last-message summaries on UI locale changes', () => {
  const source = fs.readFileSync(path.join(__dirname, '../src/local-plugin-artifacts.ts'), 'utf8');
  const runtimeStart = source.indexOf('const telegramAdapterRuntime = String.raw`');
  const runtimeEnd = source.indexOf('const whatsappAdapterRuntime = String.raw`');
  assert.notEqual(runtimeStart, -1);
  assert.notEqual(runtimeEnd, -1);
  const runtimeSnippet = source.slice(runtimeStart, runtimeEnd);

  assert.match(runtimeSnippet, /const TELEGRAM_CONVERSATION_PREVIEW_PENDING_TEXT = '翻译中…'/);
  assert.match(runtimeSnippet, /window\.__kt4TelegramConversationPreviewTranslationCache = telegramConversationPreviewTranslationCache/);
  assert.match(runtimeSnippet, /telegramConversationPreviewTranslationState\.scheduled = false/);
  assert.match(runtimeSnippet, /telegramConversationPreviewTranslationState\.scheduledAt = undefined/);
  assert.match(runtimeSnippet, /function findTelegramConversationPreviewSummaryNode\(rowHost\) \{/);
  assert.match(runtimeSnippet, /function resolveTelegramConversationPreviewConversationId\(rowHost\) \{/);
  assert.match(runtimeSnippet, /function clearTelegramConversationPreviewState\(rowHost\) \{/);
  assert.match(runtimeSnippet, /function collectTelegramConversationPreviewRowsFromSummaryNodes\(\) \{/);
  assert.match(runtimeSnippet, /\.ListItem-button\[href\] \.subtitle \.last-message \.last-message-summary/);
  assert.match(runtimeSnippet, /const rowNode = normalizeConversationRowNode\(summaryNode\)/);
  assert.match(runtimeSnippet, /storedConversationId && rowConversationId && storedConversationId !== rowConversationId/);
  assert.match(runtimeSnippet, /delete summaryNode\.dataset\.kt4PreviewSourceText/);
  assert.match(runtimeSnippet, /summaryNode\.dataset\.kt4PreviewConversationId = conversationId \|\| normalizeText\(row && row\.conversationId\)/);
  assert.match(runtimeSnippet, /rowConversationId && recordConversationId && rowConversationId !== recordConversationId/);
  assert.match(runtimeSnippet, /currentText === TELEGRAM_CONVERSATION_PREVIEW_PENDING_TEXT/);
  assert.match(runtimeSnippet, /function restoreStaleTelegramConversationPreviewPendingNodes\(maxAgeMs\) \{/);
  assert.match(runtimeSnippet, /summaryNode\.getAttribute\('aria-busy'\) === 'true'/);
  assert.match(runtimeSnippet, /nodeTargetLangKey && nodeTargetLangKey !== targetLangKey/);
  assert.match(runtimeSnippet, /telegramConversationPreviewTranslationState\.restoredStaleCount/);
  assert.match(runtimeSnippet, /function shouldSkipTelegramConversationPreviewTranslationForText\(sourceText, targetLang\) \{/);
  assert.match(runtimeSnippet, /function isLikelyMediaAttachmentFileNameText\(text\) \{/);
  assert.match(runtimeSnippet, /media_file_name/);
  assert.match(runtimeSnippet, /\(\?:tg_\)\?\(\?:image\|photo\|video\|audio\|voice\|sticker\|gif\|file\|document/);
  assert.match(runtimeSnippet, /\^@\[\\w\.\]\{2,\}\$/);
  assert.match(runtimeSnippet, /\[A-Za-z0-9\._%\+-\]\+@\[A-Za-z0-9\._%\+-\]\*/);
  assert.doesNotMatch(runtimeSnippet, /setElementTextContent\(summaryNode, TELEGRAM_CONVERSATION_PREVIEW_PENDING_TEXT\)/);
  assert.match(runtimeSnippet, /function resolveTelegramConversationPreviewSidecarMount\(summaryNode\) \{/);
  assert.match(runtimeSnippet, /function renderTelegramConversationPreviewSidecar\(summaryNode, state, displayText, metadata\)/);
  assert.match(runtimeSnippet, /kt4-telegram-conversation-preview-sidecar/);
  assert.match(runtimeSnippet, /host\.setAttribute\('data-kt4-conversation-preview-sidecar-host', 'true'\)/);
  assert.match(runtimeSnippet, /host\.insertBefore\(sidecar, anchor\.nextSibling\)/);
  assert.doesNotMatch(runtimeSnippet, /host\.insertBefore\(sidecar, summaryNode\.nextSibling\)/);
  assert.match(source, /\.ListItem\.Chat \.subtitle\[data-kt4-conversation-preview-sidecar-host="true"\] \{[\s\S]*flex-wrap: wrap !important;/);
  assert.match(source, /\.ListItem\.Chat \.subtitle\[data-kt4-conversation-preview-sidecar-host="true"\] > \.kt4-telegram-conversation-preview-sidecar/);
  assert.match(runtimeSnippet, /renderTelegramConversationPreviewSidecar\(summaryNode, 'ready', nextText/);
  assert.match(runtimeSnippet, /renderTelegramConversationPreviewSidecar\(summaryNode, 'pending', ''/);
  assert.doesNotMatch(runtimeSnippet, /setElementTextContent\(summaryNode, nextText\)/);
  assert.match(runtimeSnippet, /summaryNode\.dataset\.kt4PreviewReady = 'true'/);
  assert.match(runtimeSnippet, /applyTelegramConversationPreviewTranslationsFromCache\(rows\)/);
  assert.match(runtimeSnippet, /restoreStaleTelegramConversationPreviewPendingNodes\(8000\)/);
  assert.match(runtimeSnippet, /restoreStaleTelegramConversationPreviewPendingNodes\(0\)/);
  assert.match(runtimeSnippet, /cached && cached\.status === 'skipped'/);
  assert.match(runtimeSnippet, /const fallbackRows = collectTelegramConversationPreviewRowsFromSummaryNodes\(\)/);
  assert.match(runtimeSnippet, /telegramConversationPreviewTranslationState\.lastFallbackRowCount = fallbackRows\.length/);
  assert.match(runtimeSnippet, /conversation preview translation skipped: conversation id unavailable/);
  assert.match(runtimeSnippet, /const hasFreshPendingPreview =/);
  assert.match(runtimeSnippet, /if \(!hasFreshPendingPreview\) \{[\s\S]*renderTelegramConversationPreviewTranslation\(row, 'pending'/);
  assert.doesNotMatch(runtimeSnippet, /dataset\.kt4PreviewState === 'pending' && nowMs - requestedAt < 1200\) \{\s*continue;/);
  assert.match(runtimeSnippet, /const resolvedRecords = new Set\(\)/);
  assert.match(runtimeSnippet, /reasonCode: 'missing_result'/);
  assert.match(runtimeSnippet, /scheduleTelegramConversationPreviewTranslationUpdate\('conversation_rows_rendered', 220\)/);
  assert.match(runtimeSnippet, /Date\.now\(\) - scheduledAt < 5000/);
  assert.match(runtimeSnippet, /telegramConversationPreviewTranslationState\.scheduledAt = Date\.now\(\)/);
  assert.match(runtimeSnippet, /renderVisibleConversationDecorationsFromCache\(\);[\s\S]*scheduleTelegramConversationPreviewTranslationUpdate\('ui_locale_changed', 0\)/);
  assert.match(runtimeSnippet, /bridge\.resolveMessageDisplayTranslations\(\{[\s\S]*conversationId,[\s\S]*targetLang,[\s\S]*mode: 'translate'/);
  assert.match(runtimeSnippet, /function findConversationRowByRouteIdentity\(routeIdentity\) \{/);
  assert.match(runtimeSnippet, /function collectSelectedConversationRowNodes\(\) \{/);
  assert.match(runtimeSnippet, /function normalizeTelegramSelectedConversationRows\(routeIdentity, selectedRows\) \{/);
  assert.match(runtimeSnippet, /telegram_multiple_selected_rows_detected/);
  const activeRowStart = runtimeSnippet.indexOf('function findActiveConversationRowNode() {');
  const routeIdentityStart = runtimeSnippet.indexOf('const routeIdentity = extractConversationRouteIdentity();', activeRowStart);
  const selectedRowsStart = runtimeSnippet.indexOf('const selectedRows = collectSelectedConversationRowNodes();', activeRowStart);
  const routeMatchedStart = runtimeSnippet.indexOf('findConversationRowByRouteIdentity(routeIdentity)', activeRowStart);
  const selectedFallbackStart = runtimeSnippet.indexOf('for (const row of selectedRows)', activeRowStart);
  assert.ok(activeRowStart > 0);
  assert.ok(routeIdentityStart > activeRowStart);
  assert.ok(selectedRowsStart > routeIdentityStart);
  assert.ok(routeMatchedStart > selectedRowsStart);
  assert.ok(selectedFallbackStart > routeMatchedStart);
});

test('local telegram runtime keeps translation preview language pill selectable through KT4 state', () => {
  const source = fs.readFileSync(path.join(__dirname, '../src/local-plugin-artifacts.ts'), 'utf8');
  const runtimeStart = source.indexOf('const telegramAdapterRuntime = String.raw`');
  assert.notEqual(runtimeStart, -1);

  assert.match(source, /shell\.dataset\.kt4Owned = 'true'/);
  assert.match(source, /shell\.dataset\.kt4Owned = 'true'/);
  assert.match(source, /\(tab\.dataset\.kt4PreviewMode \|\| tab\.dataset\.kt4PreviewMode\)/);
  assert.match(source, /\(option\.dataset\.kt4PreviewSourceMode \|\| option\.dataset\.kt4PreviewSourceMode\)/);
  assert.match(source, /shell\.dataset\.kt4State = options && options\.state \? options\.state : 'idle'/);
  assert.match(source, /const currentContext = translationPreviewContext \|\| await resolveTranslationPreviewContext\(shell\)/);
  assert.match(source, /pill\.textContent = '选择客户语言'/);
  assert.match(source, /function resolveTranslationPreviewTargetLanguageSourceLabel\(context\)/);
  assert.match(source, /source === 'port_default'/);
  assert.match(source, /source === 'user_default'/);
  assert.match(source, /source === 'phone_country_auto'/);
  assert.match(source, /手机号 ' \+ callingCode \+ ' 自动识别/);
  assert.doesNotMatch(source, /label \+ ' · ' \+ sourceLabel/);
  assert.match(source, /function formatTranslationPreviewLanguageDisplay\(label, languageCode\)/);
  assert.match(source, /function setTranslationPreviewLanguagePillContent\(pill, prefix, displayText, countryCode\)/);
  assert.match(source, /kt4-telegram-translation-preview-language-flag/);
  assert.match(source, /resolveTranslationPreviewLanguageCountryCode/);
  assert.match(source, /formatTranslationPreviewLanguageDisplay\(\n\s*resolveTranslationPreviewTargetLanguageLabel\(context\),\n\s*context && context\.targetLang\n\s*\)/);
  assert.match(source, /来源：/);
  assert.doesNotMatch(source, /当前会话未匹配到客户，暂时无法修改/);
  assert.match(source, /\.kt4-telegram-translation-preview-pill\[data-kt4-preview-role="language"\]\.is-disabled \{/);
  assert.match(source, /--kt4-tg-preview-control-text/);
  assert.match(source, /--kt4-tg-preview-pill-text/);
  assert.match(source, /--kt4-tg-preview-active-text/);
  assert.match(source, /data-kt4-desktop-theme="light"\] \.kt4-telegram-translation-preview-source-option/);
  assert.match(source, /data-kt4-desktop-theme="dark"\] \.kt4-telegram-translation-preview-source-option/);
  assert.match(source, /data-kt4-desktop-theme="light"\] \.kt4-telegram-translation-preview-panel-ai/);
  assert.match(source, /data-kt4-desktop-theme="dark"\] \.kt4-telegram-translation-preview-panel-ai/);
  assert.match(source, /\.kt4-telegram-translation-preview-panel-ai\.is-active/);
  assert.match(source, /\.kt4-telegram-translation-preview-tab\.is-active/);
  assert.match(source, /tab\.setAttribute\('aria-pressed', isActive \? 'true' : 'false'\)/);
  assert.match(source, /box-shadow: 0 0 0 2px var\(--kt4-tg-accent-soft\)/);
  assert.match(source, /\.kt4-telegram-translation-preview-pill\.is-disabled/);
  assert.match(source, /setTranslationPreviewMessage\(shell, '未识别当前会话，无法选择客户语言'/);
  assert.match(
    source,
    /translationPreviewLanguageSelectionPending = true;\n      translationPreviewActiveProvider = resolveTranslationPreviewEffectiveProvider\(translationPreviewContext\);/
  );
  assert.match(source, /\.kt4-telegram-translation-preview-shell \{[\s\S]*pointer-events: none !important;/);
  assert.match(source, /\.middle-column-footer \{[\s\S]*max-width: min\(100%, var\(--kt4-telegram-composer-max-width, 1120px\)\) !important;/);
  assert.match(source, /#MiddleColumn \.middle-column-footer \.Composer \{[\s\S]*width: 100% !important;[\s\S]*max-width: none !important;/);
  assert.match(source, /#MiddleColumn \.middle-column-footer \.composer-wrapper \{[\s\S]*min-width: min\(var\(--kt4-telegram-composer-min-width, 688px\), calc\(100% - 56px\)\) !important;[\s\S]*max-width: calc\(100% - 56px\) !important;/);
  assert.match(source, /#MiddleColumn \.middle-column-footer \.composer-wrapper \.message-input-wrapper \{[\s\S]*width: 100% !important;[\s\S]*max-width: 100% !important;/);
  assert.match(source, /function sanitizeTranslationPreviewShellInlineStyle\(shell\) \{/);
  assert.match(source, /'width',\n\s*'min-width',\n\s*'max-width',\n\s*'flex',\n\s*'flex-basis'/);
  assert.match(source, /shell\.style\.removeProperty\(propertyName\)/);
  assert.match(source, /sanitizeTranslationPreviewShellInlineStyle\(shell\)/);
  assert.match(source, /\.kt4-telegram-translation-preview-shell \{[\s\S]*min-width: min\(var\(--kt4-telegram-composer-min-width, 688px\), 100%\) !important;[\s\S]*max-width: 100% !important;/);
  assert.match(source, /\.kt4-telegram-translation-preview-panel \{[\s\S]*width: 100% !important;[\s\S]*min-width: 0;[\s\S]*max-width: 100%;/);
  assert.match(source, /\.kt4-telegram-translation-preview-toolbar \{[\s\S]*z-index: 2147483600;[\s\S]*pointer-events: none;/);
  assert.match(source, /\.kt4-telegram-translation-preview-tab,\n\.kt4-telegram-translation-preview-pill \{[\s\S]*pointer-events: auto;/);
  assert.match(source, /\.composer-wrapper:has\(\.ComposerEmbeddedMessage\.open\.shown\) \.kt4-telegram-translation-preview-toolbar \{[\s\S]*top: -82px;/);
  assert.match(source, /body:has\(\.AttachMenu \.bubble\.menu-container\.open\) \.kt4-telegram-translation-preview-toolbar \{[\s\S]*visibility: hidden !important;/);
  assert.match(source, /firstVisibleMessageDate: snapshot\.firstVisibleMessageDate \|\| undefined/);
});

test('local telegram translation preview specified source follows desktop UI locale', () => {
  const source = fs.readFileSync(path.join(__dirname, '../src/local-plugin-artifacts.ts'), 'utf8');
  const runtimeStart = source.indexOf('const telegramAdapterRuntime = String.raw`');
  const runtimeEnd = source.indexOf('const whatsappAdapterRuntime = String.raw`');
  assert.notEqual(runtimeStart, -1);
  assert.notEqual(runtimeEnd, -1);
  const runtimeSnippet = source.slice(runtimeStart, runtimeEnd);

  assert.match(runtimeSnippet, /TRANSLATION_PREVIEW_UI_SOURCE_LANGUAGES/);
  assert.match(runtimeSnippet, /'ko-KR': \{ lang: 'ko-KR', label: '한국어' \}/);
  assert.match(runtimeSnippet, /my: \{ lang: 'my', label: 'မြန်မာ' \}/);
  assert.match(runtimeSnippet, /window\.__kt4DesktopUiLocale \|\|/);
  assert.match(runtimeSnippet, /function resolveTranslationPreviewSpecifiedSourceLang\(context\)/);
  assert.match(runtimeSnippet, /return resolveTranslationPreviewSpecifiedSourceLang\(context\)/);
  assert.match(runtimeSnippet, /function resolveTranslationPreviewBackwardTargetUiLanguage\(\)/);
  assert.match(runtimeSnippet, /function resolveTranslationPreviewBackwardTargetUiLabel\(\)/);
  assert.match(runtimeSnippet, /backwardTargetLang: translationPreviewMode === 'backward' \? resolveTranslationPreviewBackwardTargetUiLanguage\(\) : ''/);
  assert.match(runtimeSnippet, /const backwardTargetLang = resolveTranslationPreviewBackwardTargetUiLanguage\(\);/);
  assert.match(runtimeSnippet, /areTranslationPreviewLanguagesEquivalent\(context\.targetLang, backwardTargetLang\)/);
  assert.match(runtimeSnippet, /sourceLang: backwardTargetLang,/);
  assert.match(runtimeSnippet, /回译到界面语言：/);
  assert.doesNotMatch(runtimeSnippet, /function resolveTranslationPreviewBackwardTargetSourceLang/);
  assert.doesNotMatch(runtimeSnippet, /回译到检测源语言/);
  assert.match(runtimeSnippet, /__kt4TranslationPreviewSourceLocaleListenerInstalled/);
  assert.doesNotMatch(runtimeSnippet, /data-kt4-preview-source-mode="specified">简体中文<\/button>/);
});

test('main process opens customer language picker before deciding contact persistence', () => {
  const source = fs.readFileSync(path.join(__dirname, '../src/index.ts'), 'utf8');
  const selectStart = source.indexOf('async function selectConversationTranslationPreviewLanguage');
  assert.notEqual(selectStart, -1);
  const selectSnippet = source.slice(selectStart, selectStart + 1800);
  const pickerIndex = selectSnippet.indexOf('const selectedValue = await openLanguagePickerWindow');
  assert.notEqual(pickerIndex, -1);
  const earlyReturnIndex = selectSnippet.indexOf('!buildConversationTranslationPreviewCreateContactPayload');
  assert.equal(earlyReturnIndex, -1);
});

test('translation preview language selection persists customer profile and first contact metadata', () => {
  const source = fs.readFileSync(path.join(__dirname, '../src/index.ts'), 'utf8');
  const updateStart = source.indexOf('async function updateConversationTranslationPreviewContactLanguage');
  assert.notEqual(updateStart, -1);
  const updateSnippet = source.slice(updateStart, updateStart + 12000);

  assert.match(updateSnippet, /const fieldSchemas = \(await contactProfileRuntime\.getEffectiveSchemas/);
  assert.match(updateSnippet, /buildTranslationPreviewRuntimeContactProfileConversation\(input\.request, input\.currentContext\)/);
  assert.match(updateSnippet, /resolveRuntimeContactProfilePanelFirstConversationDate\(/);
  assert.match(updateSnippet, /buildRuntimeContactProfilePanelCreatePayload\(/);
  assert.match(updateSnippet, /createRuntimeContactProfileWithValidationFallback\(/);
  assert.match(updateSnippet, /applyRuntimeContactProfilePanelFirstContactDate\(nextProfileData, fieldSchemas, firstContactDate\)/);
  assert.match(updateSnippet, /patchRuntimeConversationLanguageDecoration\(input\.request\.platform/);
});

test('local telegram runtime exposes provider and AI actions in the translation preview panel', () => {
  const source = fs.readFileSync(path.join(__dirname, '../src/local-plugin-artifacts.ts'), 'utf8');
  const shellStart = source.indexOf('function ensureTranslationPreviewShell(mount) {');
  const panelSyncStart = source.indexOf('function syncTranslationPreviewPanelActions(shell, context, sourceText) {');
  const aiActionStart = source.indexOf('async function handleTranslationPreviewAIAction(shell) {');
  assert.notEqual(shellStart, -1);
  assert.notEqual(panelSyncStart, -1);
  assert.notEqual(aiActionStart, -1);
  const shellSnippet = source.slice(shellStart, shellStart + 5200);
  const panelSyncSnippet = source.slice(panelSyncStart, panelSyncStart + 4600);
  const aiActionSnippet = source.slice(aiActionStart, aiActionStart + 8200);

  assert.match(shellSnippet, /kt4-telegram-translation-preview-panel-provider/);
  assert.match(shellSnippet, /data-kt4-preview-role="panel-provider"/);
  assert.match(shellSnippet, /data-kt4-preview-role="forward-provider"/);
  assert.doesNotMatch(shellSnippet, /data-kt4-preview-role="provider" tabindex="-1">Google/);
  assert.match(shellSnippet, /kt4-telegram-translation-preview-panel-ai/);
  assert.match(shellSnippet, /data-kt4-preview-role="panel-ai"/);
  assert.match(panelSyncSnippet, /buildTelegramMessageDisplayProviderBadgeMarkup\(descriptor\)/);
  assert.match(panelSyncSnippet, /forwardTab\.replaceChildren\(providerIcon, labelNode\)/);
  assert.match(panelSyncSnippet, /kt4ProviderKind/);
  assert.match(panelSyncSnippet, /translationPreviewActiveProvider === 'ai-context'/);
  assert.match(panelSyncSnippet, /typeof bridge\.requestAIComposerAssist === 'function'/);
  assert.doesNotMatch(panelSyncSnippet, /getTelegramAIComposerAssistAvailability\(\)/);
  assert.match(panelSyncSnippet, /resolveTelegramPreviewAIActionState\(shell, context, sourceText\)/);
  assert.match(panelSyncSnippet, /const actionMarkup = resolveTelegramTranslationPreviewAIButtonMarkup\(sendReady\)/);
  assert.match(panelSyncSnippet, /aiAction\.innerHTML = actionMarkup/);
  assert.match(source, /function buildTranslationPreviewProviderMenuOptions\(context\)/);
  assert.match(source, /channel: 'gpt-input-refine-translate'/);
  assert.match(source, /description: 'AI 润色翻译，不读取上下文'/);
  assert.match(source, /id: 'conversation-default'/);
  assert.match(source, /translationPreferenceScope === 'temporary'/);
  assert.match(source, /resetConversationPreference: true/);
  assert.match(source, /仅当前对话生效/);
  assert.match(source, /function resolveTranslationPreviewSourceOriginalCopy\(key\)/);
  assert.match(source, /label: resolveTranslationPreviewSourceOriginalCopy\('label'\)/);
  assert.match(source, /title: resolveTranslationPreviewSourceOriginalCopy\('label'\)/);
  assert.match(source, /composerTranslationChannel/);
  assert.match(source, /function resolveTelegramManagedComposerSendVisualState\(\)/);
  assert.match(source, /composerChannel === 'gpt-input-refine-translate'/);
  assert.match(source, /kind: 'gpt-channel'/);
  assert.match(source, /title: 'AI 翻译发送'/);
  assert.match(source, /kind: 'ai-context-draft'/);
  assert.match(source, /title: '发送 AI 生成内容'/);
  assert.match(source, /telegramManagedComposerShell\.dataset\.kt4ComposerTranslationChannel = shell\.dataset\.kt4ComposerTranslationChannel/);
  assert.match(source, /syncTelegramManagedComposerSendButtonVisual\(sendButton, visualState\)/);
  assert.match(source, /sendButton\.classList\.toggle\('is-ai-send', stateKind !== 'normal'\)/);
  assert.match(source, /sendButton\.classList\.toggle\('is-gpt-send', stateKind === 'gpt-channel'\)/);
  assert.match(source, /kt4-telegram-managed-composer-send-icon-ai/);
  assert.match(source, /kt4-managed-send-ai-corner-badge/);
  assert.match(source, /aiMode: activePreviewProvider === 'ai-context' \? 'input_refine_translate' : undefined/);
  assert.match(panelSyncSnippet, /is-send-ready/);
  assert.match(source, /function buildTelegramTranslationPreviewAISendIconMarkup\(\)/);
  assert.match(source, /kt4-telegram-translation-preview-panel-ai-send-icon/);
  assert.doesNotMatch(panelSyncSnippet, /aiAction\.textContent = sendReady \? '发' : 'AI'/);
  assert.match(aiActionSnippet, /bridge\.requestAIComposerAssist\(\{/);
  assert.doesNotMatch(aiActionSnippet, /resolveTelegramAIComposerAssistAvailabilityForAction\(\)/);
  assert.doesNotMatch(aiActionSnippet, /resolveTelegramAIComposerAssistAvailabilityTitle\(availability\)/);
  assert.match(source, /function getTelegramAIComposerAssistAvailability\(force\)/);
  assert.match(source, /bridge\.requestAIComposerAssistAvailability\(\{/);
  assert.match(source, /function resolveTelegramAIComposerAssistErrorText\(error\)/);
  assert.match(source, /AI 响应超时，请重试/);
  assert.match(aiActionSnippet, /const mode = hasContentText\(sourceText\) \? 'refine_translate' : 'reply_suggest'/);
  assert.match(aiActionSnippet, /sourceText: mode === 'refine_translate' \? sourceText : undefined/);
  assert.match(aiActionSnippet, /setTranslationPreviewMessage\(shell, mode === 'refine_translate' \? 'AI 润色翻译中…' : 'AI 生成回复中…'/);
  assert.ok(
    aiActionSnippet.indexOf('shell.dataset.kt4AIPending = fingerprint') <
      aiActionSnippet.indexOf('bridge.requestAIComposerAssist({')
  );
  assert.match(aiActionSnippet, /await insertTelegramAIReplyDraft\(inputNode, draftText\)/);
  assert.match(source, /async function insertTelegramAIReplyDraft\(inputNode, draftText\)/);
  assert.match(source, /await setTelegramComposerInputTextForNativeReplay\(nativeInput, draftText\)/);
  assert.match(source, /source: 'ai_composer_reply_suggest'/);
  assert.match(source, /function handleTranslationPreviewPanelAIButtonClick\(shell\)/);
  assert.match(source, /trigger: 'preview_ai_send'/);
  assert.match(source, /aiSourceKind: 'refine_translate_result'/);
  assert.match(source, /'reply_suggest_translated_draft'/);
  assert.match(source, /function setTelegramComposerInputText\(inputNode, text, options\)/);
  assert.match(source, /const preserveFocus = !!\(options && options\.preserveFocus\)/);
  assert.match(source, /function syncTelegramNativeComposerMirror\(input\)/);
  const nativeMirrorStart = source.indexOf('function syncTelegramNativeComposerMirror(input)');
  const nativeMirrorEnd = source.indexOf('function resolveTelegramPreviewAIActionState', nativeMirrorStart);
  assert.notEqual(nativeMirrorStart, -1);
  assert.notEqual(nativeMirrorEnd, -1);
  const nativeMirrorSnippet = source.slice(nativeMirrorStart, nativeMirrorEnd);
  assert.match(nativeMirrorSnippet, /native_mirror_deferred/);
  assert.doesNotMatch(nativeMirrorSnippet, /setTelegramComposerInputText\(nativeInput, expectedText/);
  assert.match(source, /async function triggerTelegramInternalOutgoingSend\(input, prepareRequest, prepareResult\)/);
  assert.match(source, /actions\.sendMessage\(\{/);
  assert.match(source, /messageList,/);
  assert.match(source, /text: sendText,/);
  assert.match(source, /tabId/);
  assert.match(source, /async function setTelegramComposerInputTextViaHost\(inputNode, text, options\)/);
  assert.match(source, /source: 'telegram_native_transport'/);
  const telegramSourceEnd = source.indexOf('const WHATSAPP_SIDE_PANEL_WIDTH_STORAGE_KEY');
  assert.notEqual(telegramSourceEnd, -1);
  const telegramSource = source.slice(0, telegramSourceEnd);
  assert.match(telegramSource, /function normalizeTelegramSentSourceClearText\(value\)/);
  assert.match(telegramSource, /function clearTelegramNativeComposerIfMatchesSentSource\(inputNode, sourceText, reason\)/);
  assert.match(telegramSource, /function clearTelegramInternalDraftIfMatchesSentSource\(input, sourceText, reason\)/);
  assert.match(telegramSource, /function hasTelegramInternalDraftReplyState\(draft, depth\)/);
  assert.match(telegramSource, /function clearTelegramInternalReplyDraftAfterSend\(input, sourceText, sendText, reason\)/);
  assert.match(telegramSource, /function findTelegramComposerReplyPreviewNode\(inputNode\)/);
  assert.match(telegramSource, /\.ComposerEmbeddedMessage\.open\.shown/);
  assert.match(telegramSource, /function dispatchTelegramComposerReplyCancelActivation\(cancelButton\)/);
  assert.match(telegramSource, /function scheduleTelegramPostSendReplyCleanup\(input, sourceText, sendText, reason\)/);
  assert.match(telegramSource, /post_send_reply_draft_cleared/);
  assert.match(telegramSource, /composer_changed_after_send/);
  assert.match(telegramSource, /queued_send_native_source_cleared/);
  assert.match(telegramSource, /queued_send_internal_draft_cleared/);
  assert.match(telegramSource, /post_send_native_residue_cleanup/);
  assert.match(telegramSource, /post_send_internal_draft_cleanup/);
  assert.doesNotMatch(telegramSource, /queued_send_native_source_preserved/);
  assert.match(telegramSource, /native_composer_changed_after_send/);
  assert.match(telegramSource, /nativeCleanupSkipped: true/);
  assert.doesNotMatch(telegramSource, /source: 'native_composer_cleanup'/);
  assert.doesNotMatch(telegramSource, /source: 'managed_to_native_cleanup'/);
  assert.match(telegramSource, /lastProtectiveBlockReason: 'managed_to_native_cleanup'/);
  assert.match(source, /--kt4-telegram-managed-send-top/);
  assert.match(source, /\.kt4-telegram-translation-preview-panel \{/);
  assert.match(source, /grid-template-columns: 30px minmax\(0, 1fr\) 34px/);
  assert.match(source, /\.kt4-telegram-translation-preview-panel \{[\s\S]*pointer-events: none;/);
  assert.match(source, /\.kt4-telegram-translation-preview-panel-ai \{\n  grid-column: 3;\n  justify-self: end;/);
  assert.match(source, /\.kt4-telegram-translation-preview-content \{\n  grid-column: 2;/);
  assert.match(source, /\.kt4-telegram-translation-preview-panel-provider,/);
  assert.match(source, /\.kt4-telegram-translation-preview-panel-ai/);
  assert.match(source, /aiAction\.classList\.toggle\('is-pending', pending\)/);
  assert.match(source, /function syncTranslationPreviewComposerHeight\(shell, inputNode, options\)/);
  assert.match(source, /normalizeText\(shell\.dataset\.kt4ComposerTranslationChannel \|\| ''\) === 'source-original'/);
  assert.match(source, /const compactPreviewHeight = 48;/);
  assert.match(source, /compactPreview \? compactPreviewHeight : Math\.max\(48, Math\.min\(nativeHeight, previewBudget\)\)/);
  assert.match(source, /const totalBudget = Math\.max\(96, Math\.min\(320, Math\.floor\(viewportHeight \* 0\.44\), viewportHeight - minMessageHeight\)\)/);
  assert.match(source, /inputNode\.style\.setProperty\('max-height', inputBudget \+ 'px', 'important'\)/);
  assert.match(source, /--kt4-preview-composer-height/);
  assert.match(source, /--kt4-preview-content-height/);
  assert.match(source, /--kt4-preview-input-budget-height/);
  assert.match(source, /--kt4-preview-total-budget-height/);
  assert.match(source, /\.kt4-telegram-translation-preview-panel \{[\s\S]*height: var\(--kt4-preview-composer-height, auto\);/);
  assert.match(source, /\.kt4-telegram-translation-preview-content \.custom-scroll\.input-scroller \{[\s\S]*max-height: var\(--kt4-preview-content-height, 120px\);/);
  assert.match(source, /\.kt4-telegram-translation-preview-content \.custom-scroll\.input-scroller \{[\s\S]*overflow-y: auto !important;/);
  assert.match(source, /\.kt4-telegram-translation-preview-content \.custom-scroll\.input-scroller \{[\s\S]*pointer-events: auto;/);
  assert.match(source, /\.kt4-telegram-translation-preview-content \.custom-scroll\.input-scroller \{[\s\S]*user-select: text !important;/);
  assert.match(source, /applyTranslationPreviewLineLayout\(shell, sourceText, inputNode, \{ compactPreview: true \}\)/);
  assert.match(source, /\.kt4-telegram-translation-preview-text \{[\s\S]*user-select: text !important;/);
  assert.match(source, /kt4-telegram-translation-preview-copy/);
  assert.match(source, /function syncTelegramTranslationPreviewCopyAction\(shell\)/);
  assert.match(source, /void handleTelegramTranslationPreviewCopyButtonClick\(button\)/);
  assert.match(source, /source: 'translation_preview'/);
  assert.match(source, /textNode\.closest\('\.custom-scroll\.input-scroller'\)/);
  assert.match(source, /syncTelegramTranslationPreviewCopyAction\(shell\)/);
  assert.match(source, /aiAction\.classList\.toggle\('is-send-ready', sendReady\)/);
  assert.match(source, /\.kt4-telegram-translation-preview-panel-ai\.is-pending/);
  assert.match(source, /\.kt4-telegram-translation-preview-panel-ai\.is-send-ready/);
  assert.match(source, /kt4-telegram-ai-composer-panel-sweep/);
  assert.match(source, /kt4-telegram-ai-composer-spin/);
  assert.match(source, /kt4-telegram-ai-retranslate-pulse/);
});

test('local telegram translation preview preserves multiline content text in panel and prepared send cache', () => {
  const source = fs.readFileSync(path.join(__dirname, '../src/local-plugin-artifacts.ts'), 'utf8');
  const messageStart = source.indexOf('function setTranslationPreviewMessage(shell, text, options) {');
  const messageEnd = source.indexOf('function syncTranslationPreviewComposerHeight', messageStart);
  const messageSnippet = source.slice(messageStart, messageEnd);
  const rememberStart = source.indexOf('function rememberTelegramPreparedOutgoingTranslation(input) {');
  const rememberEnd = source.indexOf('function resolveTelegramAIReplyDraftMatch', rememberStart);
  const rememberSnippet = source.slice(rememberStart, rememberEnd);

  assert.ok(messageStart >= 0 && messageEnd > messageStart);
  assert.match(messageSnippet, /textNode\.textContent = typeof text === 'string' \? text : '';/);
  assert.doesNotMatch(messageSnippet, /normalizeText\(text\)|normalizeWhitespace\(text\)|text\.trim\(\)/);
  assert.match(source, /\.kt4-telegram-translation-preview-text \{[\s\S]*white-space: pre-wrap;/);
  assert.ok(rememberStart >= 0 && rememberEnd > rememberStart);
  assert.match(rememberSnippet, /const translatedText = normalizeContentText\(input && input\.translatedText\)/);
  assert.match(rememberSnippet, /const sourceText = normalizeContentText\(input && input\.sourceText\)/);
  assert.doesNotMatch(rememberSnippet, /normalizeText\(input && input\.translatedText\)|normalizeText\(input && input\.sourceText\)/);
});

test('telegram artifact wrapper exposes message display translation resolver to page runtime', () => {
  const recorder = createHostApiRecorder();
  const controller = createTelegramRuntimeInjectionController({
    accountId: 'telegram-account-1',
    viewId: 'view-1',
    hostApi: recorder.hostApi,
    pageRuntimeSelection: {
      plugin: {
        pluginId: 'telegram-adapter',
        version: '0.1.0',
        platform: 'telegram',
        kind: 'platform-adapter',
        manifest: {
          pluginId: 'telegram-adapter',
          version: '0.1.0',
          kind: 'platform-adapter',
          platform: 'telegram',
          apiVersion: '1.0',
          displayName: 'Telegram',
          executionTarget: 'page-runtime',
          runtime: {
            main: 'runtime.js'
          },
          capabilities: [],
          permissions: []
        },
        activationPolicy: {
          autoStart: true
        }
      },
      source: 'local-fallback',
      context: {
        pluginId: 'telegram-adapter',
        platform: 'telegram',
        runtimeMode: 'official',
        deviceId: 'device-1',
        viewId: 'view-1'
      },
      preparedArtifacts: {
        preparedAt: '2026-04-12T00:00:00.000Z',
        runtime: 'KT4Runtime.define({ bootstrap() {} });',
        runtimeBytes: 35
      }
    }
  });

  const script = controller.buildInjectionScript();

  assert.match(script, /resolveMessageDisplayTranslations: \(args\) => bridge\.resolveMessageDisplayTranslations\(args\)/);
  assert.match(script, /loadContactProfilePanel: \(args\) => bridge\.loadContactProfilePanel\(args\)/);
  assert.match(script, /saveContactProfilePanel: \(args\) => bridge\.saveContactProfilePanel\(args\)/);
  assert.match(script, /setContactProfileSummaryVisibilityOverrides: \(args\) =>\s*bridge\.setContactProfileSummaryVisibilityOverrides\(args\)/);
  assert.match(script, /openLanguagePicker: \(args\) => bridge\.openLanguagePicker\(args\)/);
  assert.match(script, /copyText: \(args\) => bridge\.copyText\(args\)/);
  assert.match(script, /requestAIMessageDisplayRetranslate: \(args\) => bridge\.requestAIMessageDisplayRetranslate\(args\)/);
  assert.match(
    script,
    /requestAIMessageDisplayRetranslateAvailability:\s*\(args\)\s*=>\s*bridge\.requestAIMessageDisplayRetranslateAvailability\(args\)/
  );
  assert.match(script, /requestAIComposerAssist: \(args\) => bridge\.requestAIComposerAssist\(args\)/);
  assert.match(
    script,
    /requestAIComposerAssistAvailability:\s*\(args\)\s*=>\s*bridge\.requestAIComposerAssistAvailability\(args\)/
  );
});

test('desktop main resolves message display translations without blocking on full archive hydration', () => {
  const source = fs.readFileSync(path.join(__dirname, '../src/index.ts'), 'utf8');
  const handlerStart = source.indexOf("'kt4-desktop:runtime-resolve-message-display-translations'");
  assert.notEqual(handlerStart, -1);

  const handlerSnippet = source.slice(handlerStart, handlerStart + 2600);
  assert.doesNotMatch(handlerSnippet, /buildConversationArchiveHydrationStateKey\(\{/);
  assert.doesNotMatch(handlerSnippet, /conversationArchiveHydrationInFlight\.get\(hydrationKey\)/);
  assert.doesNotMatch(handlerSnippet, /await hydrationInFlight\.catch\(\(\) => undefined\)/);
  assert.match(handlerSnippet, /messageDisplayTranslationResolver\.resolve\(\{/);
  assert.match(handlerSnippet, /\}, \{ awaitQueued: false \}\)/);
  assert.match(source, /function resolveMessageDisplayTranslationMaxConcurrency\(\)/);
  assert.match(source, /return Math\.max\(2, physicalCoreCount \* 2\)/);
  assert.doesNotMatch(source, /execFileSync/);
});

test('desktop main exposes KT4-native AI message display retranslate handlers through gateway dispatch seam', () => {
  const source = fs.readFileSync(path.join(__dirname, '../src/index.ts'), 'utf8');
  assert.match(source, /async function probeAIMessageDisplayRetranslateAvailability\(/);
  assert.match(source, /REMOTE_RUNTIME_GATEWAY_PATH/);
  assert.match(source, /'kt4-desktop:runtime-ai-message-display-retranslate-availability'/);
  assert.match(source, /'kt4-desktop:runtime-ai-message-display-retranslate'/);
  assert.match(source, /setTimeout\(\(\) => controller\.abort\('timeout'\), 12_000\)/);
  assert.match(source, /sendProbe\(normalizeRuntimeText\(authRuntime\.getAccessToken\(\)\)\)/);
  assert.match(source, /isRetryableRuntimeGatewayAuthFailure\(probeResult\.statusCode, probeResult\.envelope\)/);
  assert.match(source, /refreshRuntimeGatewayAccessToken\('ai_message_display_availability'\)/);
  assert.match(source, /headers\.Authorization = `Bearer \$\{accessToken\}`/);
  assert.match(source, /provider:\s*'ai-context'/);
  assert.match(source, /mode,\s*\n\s*sourceLang:/);
  assert.match(source, /translationPurpose:\s*'message_display'/);
  assert.match(source, /requestTranslationWithPipeline\(/);
});

test('desktop main forces AI message display retranslate through the service instead of stale archive reuse', () => {
  const source = fs.readFileSync(path.join(__dirname, '../src/index.ts'), 'utf8');
  const pipelineStart = source.indexOf('async function requestTranslationWithPipeline(');
  assert.notEqual(pipelineStart, -1);
  const pipelineSnippet = source.slice(pipelineStart, pipelineStart + 7000);

  assert.match(source, /function shouldBypassConversationArchiveReusableTranslation\(request: TranslationArchiveAwareRequest\)/);
  assert.match(source, /return request\.provider === 'ai-context'/);
  assert.match(source, /function isReusableAIContextPlaceholderTranslation\(/);
  assert.match(pipelineSnippet, /!shouldBypassConversationArchiveReusableTranslation\(request\) && request\.messageId && sourceText/);
  assert.match(pipelineSnippet, /isReusableAIContextPlaceholderTranslation\(sourceText, reusableTranslation\)/);
  assert.match(pipelineSnippet, /conversationArchiveReusableTranslationCache\.delete\(reusableTranslationCacheKey\)/);
  assert.match(
    pipelineSnippet,
    /!shouldBypassConversationArchiveReusableTranslation\(request\)[\s\S]*result\.translatedText\?\.trim\(\)/
  );
});

test('local telegram runtime wires AI message-display retranslate actions onto the KT4 bridge', () => {
  const source = fs.readFileSync(path.join(__dirname, '../src/local-plugin-artifacts.ts'), 'utf8');
  const runtimeStart = source.indexOf('const telegramAdapterRuntime = String.raw`');
  assert.notEqual(runtimeStart, -1);
  const runtimeSnippet = source.slice(runtimeStart);

  assert.match(runtimeSnippet, /function getTelegramAIMessageDisplayRetranslateAvailability/);
  assert.match(runtimeSnippet, /function resolveTelegramAIAvailabilityForAction/);
  assert.match(runtimeSnippet, /function requestTelegramMessageDisplayRetranslate/);
  assert.match(runtimeSnippet, /bridge\.requestAIMessageDisplayRetranslateAvailability\(\{/);
  assert.match(runtimeSnippet, /bridge\.requestAIMessageDisplayRetranslate\(\{/);
  assert.match(runtimeSnippet, /function showTelegramMessageDisplayActionNotice/);
  assert.match(runtimeSnippet, /AI 正在重新翻译…/);
  assert.match(runtimeSnippet, /AI 正在结合更多上下文重翻…/);
  assert.match(source, /showTelegramMessageDisplayActionNotice\(slot, 'AI 重翻完成'\)/);
  assert.match(runtimeSnippet, /mode:\s*'translate_with_context'/);
  assert.match(runtimeSnippet, /contextMode:\s*normalizedContextMode/);
  assert.match(runtimeSnippet, /contextMessageLimit:\s*normalizedContextMode === 'expanded_context' \? 8 : 3/);
  assert.match(source, /ensureMessageDisplayAiButton\(slot, true\)/);
  const requestStart = runtimeSnippet.indexOf('async function requestTelegramMessageDisplayRetranslate(slot, contextMode)');
  assert.notEqual(requestStart, -1);
  const requestSnippet = runtimeSnippet.slice(requestStart, requestStart + 6500);
  assert.match(requestSnippet, /setTelegramMessageDisplayRetranslatePending\(slot, true\)/);
  assert.doesNotMatch(requestSnippet, /const availability = await resolveTelegramAIAvailabilityForAction\(\)/);
  assert.doesNotMatch(requestSnippet, /showTelegramMessageDisplayActionNotice\(slot, resolveTelegramAIAvailabilityTitle\(availability\)\)/);
  assert.ok(
    requestSnippet.indexOf('setTelegramMessageDisplayRetranslatePending(slot, true)') <
      requestSnippet.indexOf('bridge.requestAIMessageDisplayRetranslate({')
  );
  assert.match(source, /setTelegramMessageDisplayRetranslatePending\(slot, false\)/);
});

test('local telegram live runtime captures internal send intents and resumes original send with translated text', () => {
  const source = fs.readFileSync(path.join(__dirname, '../src/local-plugin-artifacts.ts'), 'utf8');
  const liveStart = source.indexOf('async function prepareAndReplayOutgoingSend(input) {');
  const fingerprintStart = source.indexOf('function buildTelegramInternalSendIntentFingerprint(argsLike, sourceText, target) {');
  assert.notEqual(liveStart, -1);
  assert.notEqual(fingerprintStart, -1);
  const liveSnippet = source.slice(liveStart, liveStart + 18000);
  const fingerprintSnippet = source.slice(fingerprintStart, source.indexOf('function isDuplicateTelegramInternalSendIntent', fingerprintStart));

  assert.match(liveSnippet, /const prepareRequest = buildOutgoingPrepareRequest/);
  assert.match(source, /function rememberTelegramPreparedOutgoingTranslation\(input\)/);
  assert.match(source, /function resolveTelegramPreparedOutgoingTranslation\(input\)/);
  assert.match(source, /preparedTranslation/);
  assert.match(source, /rememberTelegramPreparedOutgoingTranslation\(\{/);
  assert.match(liveSnippet, /!preparedTranslation \|\| !hasContentText\(preparedTranslation\.translatedText\)/);
  assert.match(source, /const outgoingSendQueue = Array\.isArray\(window\.__kt4TelegramOutgoingSendQueue\)/);
  assert.match(source, /async function processTelegramOutgoingSendQueue\(\)/);
  assert.match(source, /function enqueueTelegramOutgoingSend\(input\)/);
  assert.match(source, /function requestTelegramOutgoingTranslationForQueuedSend\(prepareRequest, context\)/);
  assert.match(source, /已加入发送队列，将按顺序发送/);
  assert.match(liveSnippet, /setOutgoingSendStatus\(input\.inputNode, '正在翻译，完成后自动发送', 'loading', \{ queueStatus: true \}\)/);
  assert.match(liveSnippet, /preparedTranslation = await requestTelegramOutgoingTranslationForQueuedSend\(prepareRequest, context\)/);
  assert.match(liveSnippet, /let preparedTranslation = input\.preparedTranslation \|\| prepareRequest\.preparedTranslation/);
  assert.doesNotMatch(liveSnippet, /译文还未准备好，请稍后重试/);
  assert.match(liveSnippet, /mode: 'send_first_async_report'/);
  assert.doesNotMatch(liveSnippet, /bridge\.prepareOutgoing\(prepareRequest\)/);
  assert.match(source, /function getTelegramInternalRuntimeAccessors\(\)/);
  assert.match(source, /function installTelegramInternalSendInterceptor\(bridge\)/);
  assert.match(source, /function captureTelegramInternalSendIntent\(invocation\)/);
  assert.match(source, /function buildTelegramInternalSendReplayArgs\(argsLike, sendText\)/);
  assert.match(source, /function isTelegramInternalSendInvocationWithAttachments\(argsLike\)/);
  assert.match(source, /function readTelegramInternalDraftSnapshot\(bridge, target\)/);
  assert.match(source, /function buildTelegramInternalReplayDraftGuard\(bridge, actions, target, input, sourceText, sendText\)/);
  assert.match(source, /async function restoreTelegramInternalReplayDraftGuard\(guard, reason\)/);
  assert.match(source, /function isDuplicateTelegramInternalSendIntent\(fingerprint\)/);
  assert.match(fingerprintSnippet, /textHash: hashString\(normalizeContentText\(sourceText\)\)/);
  assert.doesNotMatch(fingerprintSnippet, /textHash: hashString\(normalizeText\(sourceText\)\)/);
  assert.match(source, /function resolveTelegramInternalCurrentSendTarget\(bridgeOverride\)/);
  assert.match(source, /function cloneTelegramInternalMessageList\(messageList\)/);
  assert.match(source, /function areTelegramInternalMessageListsEqual\(left, right\)/);
  assert.match(source, /async function triggerTelegramInternalOutgoingSend\(input, prepareRequest, prepareResult\)/);
  assert.match(source, /function shouldBypassTelegramOutgoingSendInterception\(sourceText\)/);
  assert.match(source, /resolveTranslationPreviewComposerChannel\(translationPreviewContext\) === 'source-original'/);
  assert.match(source, /telegram_internal_send_source_original_passthrough/);
  assert.match(source, /telegram_internal_send_replay_passthrough/);
  assert.match(source, /async function triggerTelegramNativeTranslatedSendFallback\(input, sendText, reason\)/);
  assert.match(source, /setTelegramComposerInputTextForNativeReplay\(nativeInput, expectedText\)/);
  assert.match(source, /triggerNativeOutgoingSend\(\s*\n\s*nativeInput,/);
  assert.match(source, /actions\.sendMessage = wrappedSendMessage/);
  assert.match(source, /telegramOriginalSendInvocation/);
  assert.match(source, /telegramOriginalDraftSnapshot/);
  assert.match(source, /writeTelegramInternalDraftSnapshot\(bridge, target, capturedDraft\)/);
  assert.match(source, /actions\.saveDraft\(\{/);
  assert.match(source, /telegramInternalSendBypassDepth \+= 1/);
  assert.match(source, /const draftGuard = buildTelegramInternalReplayDraftGuard/);
  assert.match(source, /originalInvocation\.originalSendMessage\.apply/);
  assert.match(source, /await restoreTelegramInternalReplayDraftGuard\(draftGuard, 'telegram_internal_replay_draft_guard_restored'\)/);
  assert.match(source, /telegram_internal_original_send_invoked/);
  assert.match(source, /telegram_internal_send_intent_captured/);
  assert.match(source, /telegram_internal_media_caption/);
  assert.match(source, /telegram_internal_send_duplicate_suppressed/);
  assert.match(source, /actions\.sendMessage\(\{/);
  assert.match(source, /messageList,/);
  assert.match(source, /text: sendText,/);
  assert.match(source, /attachmentCount/);
  assert.match(source, /telegram_internal_send_conversation_changed/);
  assert.match(liveSnippet, /triggerTelegramInternalOutgoingSend\(input, prepareRequest, prepareResult\)/);
  assert.doesNotMatch(liveSnippet, /await setTelegramComposerInputTextForNativeReplay\(input\.inputNode, sendText\)/);
  assert.doesNotMatch(liveSnippet, /write_verify_failed/);
  assert.match(liveSnippet, /rememberPendingOutgoingSentEcho\(\{/);
  assert.match(source, /function resolveTelegramOutgoingReplayStatusMessage\(prepareRequest, prepareResult\)/);
  assert.match(source, /function clearOutgoingSendStatus\(inputNode, reason, options\)/);
  assert.match(liveSnippet, /setOutgoingSendStatus\(input\.inputNode, resolveTelegramOutgoingReplayStatusMessage\(prepareRequest, prepareResult\), 'ready', \{ queueStatus: true \}\)/);
  assert.match(liveSnippet, /telegram_internal_send_requested/);
  assert.match(liveSnippet, /telegram_internal_send_unavailable/);
  assert.doesNotMatch(liveSnippet, /native_replay_unavailable_cleanup/);
  assert.doesNotMatch(liveSnippet, /refocusTelegramManagedComposerAfterNativeReplay\('native_replay_unavailable_refocus_managed'\)/);
  assert.doesNotMatch(liveSnippet, /refocusTelegramManagedComposerAfterNativeReplay\('native_replay_success_refocus_managed'\)/);
  assert.doesNotMatch(liveSnippet, /dispatchTelegramNativeEnterActivation\(inputNode\)/);
  assert.match(liveSnippet, /clearTelegramManagedComposerDraft\(prepareRequest\.conversationId\)/);
  assert.match(liveSnippet, /clearTelegramComposerAfterQueuedSend\(input\.inputNode, sourceText, input\)/);
  assert.match(liveSnippet, /scheduleTelegramNativeComposerCleanup\(input\.inputNode, sourceText, input\)/);
  assert.match(liveSnippet, /scheduleTelegramPostSendReplyCleanup\(input, sourceText, sendText, 'telegram_internal_sent_reply_cleanup'\)/);
  assert.match(source, /managed_composer_source_original_reply_cleanup/);
  assert.match(liveSnippet, /clearOutgoingSendStatus\(input\.inputNode, 'telegram_internal_send_success', \{ queueStatus: true \}\)/);
  assert.match(source, /scheduleTelegramNativeComposerCleanup\(input && input\.inputNode, queuedInput\.sourceText, queuedInput\)/);
  assert.match(liveSnippet, /stopNativeOutgoingSendEvent\(event\)/);
  assert.match(source, /isTelegramInternalSendInterceptorReady\(\)/);
  assert.match(source, /telegram_dom_send_passthrough_internal_interceptor_ready/);
  assert.match(source, /event\.__kt4OutgoingSendIntercepted/);
  assert.match(source, /inputNode\.addEventListener\('keydown', outgoingSendBoundInputKeydownHandler, true\)/);
  assert.match(source, /window\.addEventListener\('click', handleOutgoingSendWindowClick, true\)/);
  assert.match(source, /window\.addEventListener\('keydown', outgoingSendGlobalKeydownHandler, true\)/);
  assert.match(source, /window\.addEventListener\('beforeinput', outgoingSendGlobalBeforeInputHandler, true\)/);
  assert.doesNotMatch(liveSnippet, /发送前翻译中/);
  assert.doesNotMatch(liveSnippet, /requestSendGate/);
});

test('local telegram native composer mode disables proxy input by default', () => {
  const source = fs.readFileSync(path.join(__dirname, '../src/local-plugin-artifacts.ts'), 'utf8');
  const mainSource = fs.readFileSync(path.join(__dirname, '../src/index.ts'), 'utf8');
  const runtimeStart = source.indexOf('const telegramAdapterRuntime = String.raw`');
  assert.notEqual(runtimeStart, -1);
  const proxyStart = source.indexOf('function ensureTelegramManagedComposer(inputNode) {', runtimeStart);
  const measureStart = source.indexOf('function measureManagedComposerTextareaHeight(inputNode, minHeightFallback, maxVisibleLines) {', runtimeStart);
  const sendStart = source.indexOf('function handleTelegramManagedComposerSend(event, inputNode, trigger) {', runtimeStart);
  const interceptStart = source.indexOf('function interceptNativeOutgoingSendEvent(event, inputNode, sendButton, trigger) {', runtimeStart);
  const prepareStart = source.indexOf('async function prepareAndReplayOutgoingSend(input) {', runtimeStart);
  const diagnosticsStart = source.indexOf('function snapshotTelegramManagedComposerDiagnostics() {', runtimeStart);
  const outgoingDiagnosticsStart = source.indexOf('function snapshotOutgoingSendDiagnostics() {', runtimeStart);
  assert.notEqual(proxyStart, -1);
  assert.notEqual(measureStart, -1);
  assert.notEqual(sendStart, -1);
  assert.notEqual(interceptStart, -1);
  assert.notEqual(prepareStart, -1);
  assert.notEqual(diagnosticsStart, -1);
  assert.notEqual(outgoingDiagnosticsStart, -1);

  const proxySnippet = source.slice(proxyStart, proxyStart + 9000);
  const measureSnippet = source.slice(measureStart, measureStart + 2600);
  const sendSnippet = source.slice(sendStart, sendStart + 2200);
  const interceptSnippet = source.slice(interceptStart, interceptStart + 2400);
  const prepareSnippet = source.slice(prepareStart, prepareStart + 3200);
  const diagnosticsSnippet = source.slice(diagnosticsStart, diagnosticsStart + 2600);
  const outgoingDiagnosticsSnippet = source.slice(outgoingDiagnosticsStart, outgoingDiagnosticsStart + 2200);

  assert.match(source, /const telegramManagedComposerInputEnabled = false;/);
  assert.match(source, /const telegramNativeComposerModeReason = 'telegram_native_composer_mode'/);
  assert.match(source, /cleanupTelegramManagedComposer\(nativeCandidate\.node, telegramNativeComposerModeReason\)/);
  assert.match(source, /'kt4-managed-composer:false'/);
  assert.match(source, /'native-input:true'/);
  assert.match(source, /function cleanupTelegramManagedComposer\(nativeInput, reason\) \{/);
  assert.match(source, /const telegramManagedComposerDrafts = window\.__kt4TelegramManagedComposerDrafts instanceof Map/);
  assert.match(source, /window\.__kt4TelegramManagedComposerDiagnostics = telegramManagedComposerDiagnostics/);
  assert.match(proxySnippet, /markTelegramNativeComposerProxied\(inputNode\)/);
  assert.match(proxySnippet, /class="kt4-telegram-managed-composer-input"/);
  assert.match(proxySnippet, /class="kt4-telegram-managed-composer-send"/);
  assert.match(proxySnippet, /textarea\.addEventListener\('keydown'/);
  assert.match(proxySnippet, /handleTelegramManagedComposerSend\(event, inputNode, 'proxy_enter'\)/);
  assert.match(proxySnippet, /handleTelegramManagedComposerSend\(event, inputNode, 'proxy_button'\)/);
  assert.match(source, /function buildTelegramManagedComposerInjectedText\(currentText, insertedText, replaceExisting\) \{/);
  assert.match(source, /function getTelegramManagedComposerInputNode\(\) \{/);
  assert.match(source, /function applyTelegramManagedComposerText\(args\) \{/);
  assert.match(source, /function measureManagedComposerTextareaHeight\(inputNode, minHeightFallback, maxVisibleLines\) \{/);
  assert.match(source, /let telegramManagedComposerMeasureNode = null;/);
  assert.match(measureSnippet, /measureNode\.rows = 1;/);
  assert.match(measureSnippet, /measureNode\.className = 'kt4-telegram-managed-composer-measure'/);
  assert.doesNotMatch(measureSnippet, /inputNode\.style\.height = 'auto'/);
  assert.match(source, /function resizeTelegramManagedComposerInput\(inputNode, reason\) \{/);
  assert.match(source, /const measured = measureManagedComposerTextareaHeight\(inputNode, 42, 5\)/);
  assert.match(source, /resizeTelegramManagedComposerInput\(textarea, 'managed_composer_ready_auto_height'\)/);
  assert.match(source, /resizeTelegramManagedComposerInput\(telegramManagedComposerInput, 'managed_composer_input_auto_height'\)/);
  assert.match(source, /managedHeight: Math\.round\(managedHeight\)/);
  assert.match(source, /const managedComposerAutoGrow = managedHeight > 48/);
  assert.match(source, /const nativeComposerIsProxied =/);
  assert.match(source, /height = nativeComposerIsProxied\s*\?\s*Math\.max\(42, managedHeight\)/);
  assert.match(source, /const availableWidth = Math\.max\(120, maxWidth\)/);
  assert.match(source, /const nativeBaselineWidth = Math\.max\(120, Math\.min\(width, availableWidth\)\)/);
  assert.match(source, /width = availableWidth > nativeBaselineWidth \? availableWidth : nativeBaselineWidth/);
  assert.match(source, /shell\.style\.setProperty\('min-width', 'min\(var\(--kt4-telegram-composer-min-width, 688px\), 100%\)', 'important'\)/);
  assert.match(source, /shell\.style\.setProperty\('max-width', 'calc\(100% - 54px\)', 'important'\)/);
  assert.match(source, /host\.style\.setProperty\('min-height', hostMinHeight\.toFixed\(1\) \+ 'px', 'important'\)/);
  assert.match(source, /top = 0;/);
  assert.match(source, /managedComposerAutoGrow\s*\?\s*Math\.max\(21, height - 22\)/);
  assert.match(source, /\.kt4-telegram-managed-composer-input \{[\s\S]*min-height: 42px;[\s\S]*max-height: 122px;/);
  assert.match(source, /window\.__kt4ApplyTelegramManagedComposerText = applyTelegramManagedComposerText;/);
  assert.match(source, /function readTelegramManagedComposerText\(\) \{/);
  assert.match(source, /function getTelegramManagedComposerNativeInput\(preferredNode\) \{/);
  assert.match(source, /function findTelegramNativeSendButtonForManagedComposer\(inputNode\) \{/);
  assert.match(source, /function syncTelegramNativeSendButtonProxy\(inputNode, shouldHide, reason\) \{/);
  assert.match(source, /const previousButton = telegramManagedComposerNativeSendButton instanceof HTMLElement/);
  assert.match(source, /shouldHide && previousButton instanceof HTMLElement/);
  assert.match(source, /lastNativeSendButtonWaitResult: proxiedCandidate instanceof HTMLElement \? 'ready-proxied' : 'ready'/);
  assert.match(source, /\.kt4-telegram-native-send-proxied \{[\s\S]*visibility: hidden !important;[\s\S]*transition: none !important;[\s\S]*animation: none !important;/);
  assert.match(source, /function syncTelegramManagedComposerLayout\(inputNode, reason\) \{/);
  assert.match(source, /function updateTelegramManagedComposerSendButton\(inputNode, reason\) \{/);
  assert.match(source, /function ensureTelegramManagedComposerLayoutObservers\(host, inputNode\) \{/);
  assert.match(sendSnippet, /inputNode: nativeInput/);
  assert.match(sendSnippet, /sendButton:\s*null/);
  assert.match(sendSnippet, /sourceText/);
  assert.match(interceptSnippet, /isTelegramInternalSendInterceptorReady\(\)/);
  assert.match(interceptSnippet, /return false;/);
  assert.match(interceptSnippet, /const nativeText = normalizeContentText\(getTelegramNativeComposerText\(inputNode\)\)/);
  assert.match(interceptSnippet, /const managedSourceText = normalizeContentText\(readTelegramManagedComposerText\(\)\)/);
  assert.match(interceptSnippet, /const sourceText = hasContentText\(managedSourceText\) \? managedSourceText : nativeText/);
  assert.match(interceptSnippet, /if \(!hasContentText\(sourceText\)\)/);
  assert.doesNotMatch(interceptSnippet, /clearTelegramNativeComposerIfUnauthorized\(inputNode, 'native_send_intercept_before_prepare'\)/);
  assert.match(prepareSnippet, /normalizeContentText\(input && input\.sourceText\)/);
  assert.match(prepareSnippet, /if \(!hasContentText\(sourceText\)\)/);
  assert.match(diagnosticsSnippet, /sourceTextOrigin: managedInput \? 'managed-composer' : 'native-fallback'/);
  assert.match(diagnosticsSnippet, /composerTargetKind:/);
  assert.match(diagnosticsSnippet, /lastInjectedSource:/);
  assert.match(diagnosticsSnippet, /lastInjectedReplaceExisting:/);
  assert.match(diagnosticsSnippet, /nativeSendButtonProxied:/);
  assert.match(diagnosticsSnippet, /const managedInput = getTelegramManagedComposerInputNode\(\)/);
  assert.match(outgoingDiagnosticsSnippet, /const managedInput = getTelegramManagedComposerInputNode\(\);/);
  assert.match(outgoingDiagnosticsSnippet, /managedInput instanceof HTMLElement/);
  assert.doesNotMatch(outgoingDiagnosticsSnippet, /(^|[^A-Za-z])telegramManagedComposerInput instanceof HTMLElement/);
  assert.doesNotMatch(outgoingDiagnosticsSnippet, /(^|[^A-Za-z])managedComposerInput instanceof HTMLElement/);
  assert.match(source, /const inputNode = getTelegramManagedComposerInputNode\(\);/);
  assert.match(source, /window\.__kt4TelegramManagedComposerDebug = snapshot/);
  assert.match(source, /kt4-telegram-native-composer-proxied/);
  assert.match(source, /\.kt4-telegram-native-composer-proxied \{[\s\S]*height: 20px !important;[\s\S]*white-space: nowrap !important;[\s\S]*-webkit-text-fill-color: transparent !important;/);
  assert.match(source, /\.kt4-telegram-native-composer-proxied \* \{[\s\S]*-webkit-text-fill-color: transparent !important;/);
  assert.match(source, /\.kt4-telegram-managed-composer-host \.Button\.ai-composer-button \{[\s\S]*visibility: hidden !important;[\s\S]*pointer-events: none !important;/);
  assert.match(source, /kt4-telegram-native-send-proxied/);
  assert.match(source, /native_mirror_deferred/);
  assert.doesNotMatch(source, /scheduleTelegramManagedComposerLayoutSync\(nativeInput, 'native_mirror_layout_sync'\)/);
  assert.match(source, /className !== 'kt4-telegram-managed-composer-host'/);
  assert.match(source, /function isVisibleTelegramNativeSendIcon\(node\) \{/);
  assert.match(source, /opacity > 0\.5/);
  assert.match(source, /function isDisallowedTelegramNativeActionButtonSource\(source\) \{/);
  assert.match(source, /voice\|record\|microphone\|mic\|audio\|camera/);
  assert.match(source, /if \(isDisallowedTelegramNativeActionButtonSource\(source\)\) \{[\s\S]*return false;/);
  assert.match(source, /function hasExplicitTelegramNativeSendButtonSource\(source\) \{/);
  assert.match(source, /hasExplicitTelegramNativeSendButtonSource\(source\)/);
  assert.match(source, /const isActionElement =[\s\S]*node instanceof HTMLButtonElement[\s\S]*node\.getAttribute\('role'\) === 'button'[\s\S]*\/\\bButton\\b\/\.test\(className\)/);
  assert.doesNotMatch(source, /isDisallowedTelegramNativeActionButtonSource\(source\) && !hasVisibleSendIcon/);
  assert.doesNotMatch(source, /node instanceof HTMLButtonElement && node\.type === 'submit'/);
  assert.match(source, /'button\[class\*="send" i\]'/);
  assert.doesNotMatch(source, /paper-\?plane\|submit/);
  assert.match(source, /isLikelyTelegramSendButton\(telegramManagedComposerNativeSendButton, inputNode\)/);
  assert.match(source, /isLikelyTelegramSendButton\(sendButton, nativeInput\)/);
  assert.doesNotMatch(source, /const isNativeMainActionButton = \/\\bmain-button\\b\/\.test\(source\);/);
  assert.match(source, /syncTelegramNativeSendButtonProxy\(inputNode, hasText, reason \|\| 'managed_composer_button_state'\)/);
  assert.match(source, /syncTelegramNativeSendButtonProxy\(nativeInput \|\| inputNode, hasText, reason \|\| 'managed_composer_layout_sync'\)/);
  assert.match(mainSource, /const resolveManagedComposerApply = \(\) => \{/);
  assert.match(mainSource, /typeof window\.__kt4ApplyTelegramManagedComposerText === 'function'/);
  assert.match(mainSource, /requestedTargetKind !== 'native'/);
  assert.match(mainSource, /#editable-message-text\[contenteditable="true"\]\[role="textbox"\]/);
  assert.match(mainSource, /#message-input-text \[contenteditable="true"\]\[role="textbox"\]/);
  assert.match(mainSource, /\.Composer \[contenteditable="true"\]\[role="textbox"\]/);
  assert.match(mainSource, /updateComposerInjectionDebug\('native', requestedSource\)/);
  assert.match(mainSource, /typeof window\.__kt4ForceTranslationPreviewProbe === 'function'/);
  assert.match(mainSource, /typeof window\.__kt4ForceOutgoingSendProbe === 'function'/);
  assert.match(mainSource, /const isSafeNativeSendButton = \(button\) => \{/);
  assert.match(mainSource, /isDisallowedNativeButtonSource\(source\)/);
  assert.match(mainSource, /const waitForSafeNativeSendButton = \(\) =>/);
  assert.doesNotMatch(mainSource, /button\.click\(\);\n\s*return await waitForNativeComposerCleared\(\);\n\s*}\n\s*if \(\n\s*button instanceof HTMLElement/);
});

test('local telegram live composer extraction ignores placeholder and clone nodes', () => {
  const source = fs.readFileSync(path.join(__dirname, '../src/local-plugin-artifacts.ts'), 'utf8');
  const helperStart = source.indexOf('function findTelegramEditableComposerNode(node) {');
  const textStart = source.indexOf('function getTranslationPreviewInputText(node) {');
  const containerTextStart = source.indexOf('function readTelegramComposerContainerText(node) {');
  const writableStart = source.indexOf('function findOutgoingWritableInputNode(node) {');
  const previewInputStart = source.indexOf('function findTranslationPreviewInputNode(mount) {');
  assert.notEqual(helperStart, -1);
  assert.notEqual(textStart, -1);
  assert.notEqual(containerTextStart, -1);
  assert.notEqual(writableStart, -1);
  assert.notEqual(previewInputStart, -1);

  const helperSnippet = source.slice(helperStart, helperStart + 2300);
  const textSnippet = source.slice(textStart, textStart + 900);
  const containerTextSnippet = source.slice(containerTextStart, containerTextStart + 700);
  const writableSnippet = source.slice(writableStart, writableStart + 900);
  const previewInputSnippet = source.slice(previewInputStart, previewInputStart + 1500);

  assert.match(helperSnippet, /#editable-message-text/);
  assert.match(helperSnippet, /isTelegramComposerCloneNode\(candidate\)/);
  assert.match(helperSnippet, /isTelegramComposerPlaceholderNode\(candidate\)/);
  assert.match(source, /\.message-input-wrapper #editable-message-text/);
  assert.match(containerTextSnippet, /clone\.querySelectorAll\('\.placeholder-text, \.clone, \.input-scroller\.clone'\)/);
  assert.match(textSnippet, /const writable = findTelegramEditableComposerNode\(node\)/);
  assert.match(textSnippet, /return readTelegramComposerNodeText\(writable\)/);
  assert.match(textSnippet, /return readTelegramComposerContainerText\(node\)/);
  assert.match(writableSnippet, /const writable = findTelegramEditableComposerNode\(node\)/);
  assert.match(writableSnippet, /!isTelegramComposerCloneNode\(candidate\)/);
  assert.match(previewInputSnippet, /const writable = findTelegramEditableComposerNode\(mount\)/);
  assert.doesNotMatch(writableSnippet, /\.input-scroller-content > div/);
});

test('local telegram runtime overlays message display translations without re-observing injected nodes', () => {
  const source = fs.readFileSync(path.join(__dirname, '../src/local-plugin-artifacts.ts'), 'utf8');
  const collectStart = source.indexOf('function collectMessageDisplayTranslationCandidates(sessionSnapshot) {');
  const bubbleContentStart = source.indexOf('function findTelegramBubbleContentForMessage(node) {');
  const messageContentWrapperStart = source.indexOf('function findTelegramMessageContentWrapperForMessage(node, bubbleContent) {');
  const nativeMessageStart = source.indexOf('function findTelegramNativeMessageNode(node, bubbleContent) {');
  const bubbleTailStart = source.indexOf('function findTelegramBubbleTailForMessage(node, bubbleContent) {');
  const hideTailStart = source.indexOf('function hideTelegramOriginalBubbleTail(tail) {');
  const restoreTailStart = source.indexOf('function restoreTelegramOriginalBubbleTail(tail) {');
  const ensureTailStart = source.indexOf('function ensureTelegramMessageDisplayTail(slot, originalTail, active, bubbleContent) {');
  const bubbleActiveStart = source.indexOf('function setMessageDisplayBubbleActive(slot, active) {');
  const providerBadgeStart = source.indexOf('function ensureTelegramMessageDisplayProviderBadge(slot, provider) {');
  const providerRetranslateStart = source.indexOf('async function requestTelegramMessageDisplayProviderRetranslate(slot) {');
  const aiButtonStart = source.indexOf('function ensureMessageDisplayAiButton(slot, visible) {');
  const ensureStart = source.indexOf('function ensureMessageDisplayTranslationSlot(node) {');
  const renderStart = source.indexOf('function renderMessageDisplayTranslationSlot(slot, state, text, metadata) {');
  const syncWidthStart = source.indexOf('function syncMessageDisplaySlotWidth(slot, nativeMessage, bubbleContent) {');
  const syncCurrentWidthStart = source.indexOf('function syncMessageDisplaySlotWidthFromCurrentBubble(slot) {');
  const sameLanguageStart = source.indexOf('function shouldSkipMessageDisplayTranslationForText(text, targetLang, sourceLang) {');
  const openReuseStart = source.indexOf('function markMessageDisplayConversationOpenReuse(sessionSnapshot, options) {');
  const applyStart = source.indexOf('function applyMessageDisplayTranslationResults(records, result) {');
  const refreshStart = source.indexOf('async function refreshMessageDisplayTranslationOverlay() {');
  const scheduleStart = source.indexOf('function scheduleMessageDisplayTranslationOverlay(delayMs, triggerReason) {');
  const warmupStart = source.indexOf('function scheduleMessageDisplayTranslationOverlayWarmup(triggerReason) {');
  const viewportSettleStart = source.indexOf('function scheduleMessageDisplayTranslationViewportSettle(triggerReason) {');
  const probeStart = source.indexOf('function runLiveDomProbe() {');
  const shouldRequestStart = source.indexOf('function shouldRequestMessageDisplayTranslation(slot, fingerprint, nowMs) {');
  const removeIgnoredStart = source.indexOf('function removeLiveMessageIgnoredNodes(root) {');
  const readTextStart = source.indexOf('function readLiveMessageText(node) {');
  const readHtmlStart = source.indexOf('function readLiveMessageHtml(node) {');
  const collectTextContentStart = source.indexOf('function collectLiveMessageTextContentNodes(node) {');
  const payloadStart = source.indexOf('function buildLiveMessagePayload(node, sessionSnapshot');
  const emitPayloadStart = source.indexOf('function emitLiveMessageObservationPayload(payload, options) {');
  const pendingEchoStart = source.indexOf('function resolvePendingOutgoingSentEcho(payload, options) {');
  const afterObservationStart = source.indexOf('function scheduleMessageDisplayTranslationAfterObservation(payload) {');
  const fixtureObserveStart = source.indexOf('async function observeMessageNode(node) {');
  const mutationStart = source.indexOf('const liveObserver = new MutationObserver((records) => {');
  assert.notEqual(collectStart, -1);
  assert.notEqual(bubbleContentStart, -1);
  assert.notEqual(messageContentWrapperStart, -1);
  assert.notEqual(nativeMessageStart, -1);
  assert.notEqual(bubbleTailStart, -1);
  assert.notEqual(hideTailStart, -1);
  assert.notEqual(restoreTailStart, -1);
  assert.notEqual(ensureTailStart, -1);
  assert.notEqual(bubbleActiveStart, -1);
  assert.notEqual(providerBadgeStart, -1);
  assert.notEqual(providerRetranslateStart, -1);
  assert.notEqual(aiButtonStart, -1);
  assert.notEqual(ensureStart, -1);
  assert.notEqual(renderStart, -1);
  assert.notEqual(syncWidthStart, -1);
  assert.notEqual(syncCurrentWidthStart, -1);
  assert.notEqual(sameLanguageStart, -1);
  assert.notEqual(openReuseStart, -1);
  assert.notEqual(applyStart, -1);
  assert.notEqual(refreshStart, -1);
  assert.notEqual(scheduleStart, -1);
  assert.notEqual(warmupStart, -1);
  assert.notEqual(viewportSettleStart, -1);
  assert.notEqual(probeStart, -1);
  assert.notEqual(shouldRequestStart, -1);
  assert.notEqual(removeIgnoredStart, -1);
  assert.notEqual(readTextStart, -1);
  assert.notEqual(readHtmlStart, -1);
  assert.notEqual(collectTextContentStart, -1);
  assert.notEqual(payloadStart, -1);
  assert.notEqual(emitPayloadStart, -1);
  assert.notEqual(pendingEchoStart, -1);
  assert.notEqual(afterObservationStart, -1);
  assert.notEqual(fixtureObserveStart, -1);
  assert.notEqual(mutationStart, -1);

  const collectSnippet = source.slice(collectStart, collectStart + 13200);
  const bubbleContentSnippet = source.slice(bubbleContentStart, bubbleContentStart + 1400);
  const messageContentWrapperSnippet = source.slice(messageContentWrapperStart, messageContentWrapperStart + 1200);
  const nativeMessageSnippet = source.slice(nativeMessageStart, nativeMessageStart + 1500);
  const bubbleTailSnippet = source.slice(bubbleTailStart, bubbleTailStart + 700);
  const hideTailSnippet = source.slice(hideTailStart, hideTailStart + 700);
  const restoreTailSnippet = source.slice(restoreTailStart, restoreTailStart + 900);
  const ensureTailSnippet = source.slice(ensureTailStart, ensureTailStart + 2600);
  const bubbleActiveSnippet = source.slice(bubbleActiveStart, bubbleActiveStart + 1200);
  const providerBadgeSnippet = source.slice(providerBadgeStart, providerBadgeStart + 2200);
  const providerRetranslateSnippet = source.slice(providerRetranslateStart, providerRetranslateStart + 3200);
  const aiButtonSnippet = source.slice(aiButtonStart, aiButtonStart + 900);
  const ensureSnippet = source.slice(ensureStart, ensureStart + 4200);
  const renderSnippet = source.slice(renderStart, renderStart + 7000);
  const syncWidthSnippet = source.slice(syncWidthStart, syncWidthStart + 1200);
  const syncCurrentWidthSnippet = source.slice(syncCurrentWidthStart, syncCurrentWidthStart + 700);
  const sameLanguageSnippet = source.slice(sameLanguageStart, sameLanguageStart + 700);
  const openReuseSnippet = source.slice(openReuseStart, openReuseStart + 1100);
  const applySnippet = source.slice(applyStart, applyStart + 7800);
  const refreshSnippet = source.slice(refreshStart, refreshStart + 2600);
  const scheduleSnippet = source.slice(scheduleStart, scheduleStart + 900);
  const warmupSnippet = source.slice(warmupStart, warmupStart + 1200);
  const viewportSettleSnippet = source.slice(viewportSettleStart, viewportSettleStart + 1200);
  const probeSnippet = source.slice(probeStart, probeStart + 1700);
  const shouldRequestSnippet = source.slice(shouldRequestStart, shouldRequestStart + 1100);
  const removeIgnoredSnippet = source.slice(removeIgnoredStart, removeIgnoredStart + 1200);
  const readTextSnippet = source.slice(readTextStart, readTextStart + 1900);
  const readHtmlSnippet = source.slice(readHtmlStart, readHtmlStart + 700);
  const collectTextContentSnippet = source.slice(collectTextContentStart, collectTextContentStart + 1200);
  const payloadSnippet = source.slice(payloadStart, payloadStart + 6200);
  const emitPayloadSnippet = source.slice(emitPayloadStart, emitPayloadStart + 1300);
  const pendingEchoSnippet = source.slice(pendingEchoStart, pendingEchoStart + 2400);
  const afterObservationSnippet = source.slice(afterObservationStart, afterObservationStart + 1100);
  const fixtureObserveSnippet = source.slice(fixtureObserveStart, fixtureObserveStart + 1900);
  const mutationSnippet = source.slice(mutationStart, mutationStart + 3200);

  assert.match(source, /bridge\.resolveMessageDisplayTranslations\(\{/);
  assert.match(source, /window\.__kt4ForceMessageDisplayTranslationProbe/);
  assert.match(collectSnippet, /collectLiveMessageCandidateNodes\(\)/);
  assert.match(collectSnippet, /isMessageNodeNearDisplayRestoreViewport\(node\)/);
  assert.match(collectSnippet, /peekPendingEchoResolution: true/);
  assert.match(collectSnippet, /allowUnconfirmedPendingEchoDirection: true/);
  assert.match(
    collectSnippet,
    /payload\.direction === 'outgoing' &&\s*!payload\.quotedVoiceMessageId &&\s*outgoingRuntimeSourceText/
  );
  assert.match(collectSnippet, /quotedVoiceMessageId: payload\.quotedVoiceMessageId/);
  assert.match(source, /function applyTelegramQuotedMessageHints\(payload, sessionSnapshot\) \{/);
  assert.match(source, /function renderTelegramMessageDisplayParts\(textNode, parts\) \{/);
  assert.match(source, /kt4-telegram-message-display-part-divider/);
  assert.match(collectSnippet, /renderMessageDisplayTranslationSlot\(readySlot, 'ready', outgoingRuntimeSourceText/);
  assert.match(collectSnippet, /ensureMessageDisplayTranslationSlot\(node\)/);
  assert.match(source, /MESSAGE_DISPLAY_PENDING_RENDER_DELAY_MS = 260/);
  assert.match(source, /function isTelegramVisualRuntimeActive\(\)/);
  assert.match(source, /function shouldDeferTelegramVisualWork\(reason\)/);
  assert.match(source, /function deferTelegramVisualWork\(reason\)/);
  assert.match(source, /backgroundVisualWorkDeferredCount/);
  assert.match(source, /function scheduleMessageDisplayTranslationPendingRender\(record\) \{/);
  assert.match(source, /function cancelMessageDisplayTranslationPendingRender\(record\) \{/);
  assert.match(collectSnippet, /const record = \{/);
  assert.match(source, /scheduleMessageDisplayTranslationPendingRender\(record\)/);
  assert.match(source, /reasonCode: .*'translation_pending'/s);
  assert.match(collectSnippet, /slot: existingSlot instanceof HTMLElement \? existingSlot : null/);
  assert.match(applySnippet, /cancelMessageDisplayTranslationPendingRender\(record\)/);
  assert.match(source, /cancelMessageDisplayTranslationPendingRender\(record\)/);
  assert.match(source, /function resolveMessageDisplayTranslationRecordSlot\(record\) \{/);
  assert.match(source, /ensureMessageDisplayTranslationSlot\(record\.node\)/);
  assert.match(source, /function normalizeMessageDisplayText\(value\) \{/);
  assert.match(source, /function hasEffectiveMessageDisplayText\(value\) \{/);
  assert.match(source, /function rememberMessageDisplayTranslationSuppressed\(fingerprint, reasonCode, nowMs\) \{/);
  assert.match(source, /function isMessageDisplayTranslationSuppressed\(fingerprint, nowMs\) \{/);
  assert.match(source, /function removeMessageDisplayTranslationSlot\(slot, reasonCode\) \{/);
  assert.match(source, /function updateMessageDisplayTranslationDiagnostics\(\) \{/);
  assert.match(source, /blankVisibleCount/);
  assert.match(source, /skippedRemovedCount/);
  assert.match(collectSnippet, /direction: payload\.direction/);
  assert.match(collectSnippet, /isMessageDisplayTranslationSuppressed\(fingerprint, nowMs\)/);
  assert.match(collectSnippet, /const skipSourceLang = outgoingRuntimeSourceDiffers/);
  assert.match(
    collectSnippet,
    /!payload\.quotedVoiceMessageId &&\s*!isTelegramVoiceMessage &&\s*shouldSkipMessageDisplayTranslationForText\(text, targetLang, skipSourceLang\)/
  );
  assert.match(collectSnippet, /const existingSlot = findMessageDisplayTranslationSlot\(node\)/);
  assert.match(collectSnippet, /shouldRequestMessageDisplayTranslation\(existingSlot, fingerprint, nowMs\)/);
  assert.match(collectSnippet, /renderMessageDisplayTranslationSlot\(existingSlot, 'skipped', ''/);
  assert.match(collectSnippet, /!shouldRequestMessageDisplayTranslation\(existingSlot, fingerprint, nowMs\)/);
  assert.match(collectSnippet, /same_language_or_same_text/);
  assert.match(sameLanguageSnippet, /normalizeMessageDisplayLanguageFamily\(targetLang\)/);
  assert.match(sameLanguageSnippet, /normalizeMessageDisplayLanguageFamily\(sourceLang\)/);
  assert.match(source, /Script=Hiragana/);
  assert.match(sameLanguageSnippet, /targetFamily === 'zh'/);
  assert.match(sameLanguageSnippet, /isLikelyChineseMessageDisplayText\(text\)/);
  assert.match(bubbleContentSnippet, /node\.closest\('\.bubble-content'\)/);
  assert.match(bubbleContentSnippet, /node\.closest\('\.message-content-wrapper'\)/);
  assert.match(bubbleContentSnippet, /node\.querySelector\(':scope \.bubble-content'\)/);
  assert.match(bubbleContentSnippet, /node\.querySelector\(':scope \.message-content-wrapper'\)/);
  assert.match(bubbleContentSnippet, /wrapper\.querySelector\(':scope > \.bubble-content'\)/);
  assert.doesNotMatch(bubbleContentSnippet, /document\.querySelector\('\.bubble-content'\)/);
  assert.match(messageContentWrapperSnippet, /bubbleContent\.classList\.contains\('message-content-wrapper'\)/);
  assert.match(messageContentWrapperSnippet, /node\.closest\('\.message-content-wrapper'\)/);
  assert.match(messageContentWrapperSnippet, /bubbleContent\.closest\('\.message-content-wrapper'\)/);
  assert.match(nativeMessageSnippet, /node\.closest\('\.bubble-content'\) === scope/);
  assert.match(nativeMessageSnippet, /node\.closest\('\.message-content-wrapper'\) === scope/);
  assert.match(nativeMessageSnippet, /child\.classList\.contains\('message-content'\)/);
  assert.match(nativeMessageSnippet, /!isKt4MessageDisplaySlot\(child\)/);
  assert.match(bubbleTailSnippet, /candidate instanceof SVGElement/);
  assert.match(bubbleTailSnippet, /candidate\.classList\.contains\('svg-appendix'\)/);
  assert.match(bubbleTailSnippet, /candidate\.classList\.contains\('bubble-tail'\)/);
  assert.doesNotMatch(bubbleTailSnippet, /document\.querySelector\('\.bubble-tail'\)/);
  assert.match(hideTailSnippet, /kt4MessageDisplayOriginalTailHidden/);
  assert.match(hideTailSnippet, /tail\.style\.display = 'none'/);
  assert.match(restoreTailSnippet, /tail\.style\.removeProperty\('display'\)/);
  assert.match(ensureTailSnippet, /hideTelegramOriginalBubbleTail\(originalTail\)/);
  assert.match(ensureTailSnippet, /createFallbackTelegramMessageDisplayTail\(direction\)/);
  assert.match(ensureTailSnippet, /findTelegramMessageContentWrapperForMessage\(slot, bubbleContent\)/);
  assert.match(ensureTailSnippet, /container\.appendChild\(injectedTail\)/);
  assert.match(ensureTailSnippet, /delete injectedTail\.dataset\.kt4MessageDisplayOriginalTailHidden/);
  assert.match(ensureTailSnippet, /data-kt4-message-display-tail/);
  assert.match(ensureTailSnippet, /paintTelegramMessageDisplayTail\(injectedTail\)/);
  assert.match(bubbleActiveSnippet, /setElementDatasetValue\(bubbleContent, 'kt4MessageDisplayActive', 'true'\)/);
  assert.match(bubbleActiveSnippet, /setElementDatasetValue\(bubbleContent, 'kt4MessageDisplayDirection', slot\.dataset\.kt4Direction\)/);
  assert.match(bubbleActiveSnippet, /ensureTelegramMessageDisplayTail\(slot, tail, true, bubbleContent\)/);
  assert.match(bubbleActiveSnippet, /ensureTelegramMessageDisplayTail\(slot, tail, false, bubbleContent\)/);
  assert.match(providerBadgeSnippet, /resolveTelegramMessageDisplayProviderDescriptor\(provider\)/);
  assert.match(providerBadgeSnippet, /data-kt4-message-display-provider/);
  assert.match(providerBadgeSnippet, /requestTelegramMessageDisplayProviderRetranslate\(slot\)/);
  assert.match(providerRetranslateSnippet, /bridge\.resolveMessageDisplayTranslations\(\{/);
  assert.match(providerRetranslateSnippet, /forceRefresh: true/);
  assert.match(aiButtonSnippet, /kt4MessageDisplayAiAction/);
  assert.match(aiButtonSnippet, /setAttribute\('role', 'button'\)/);
  assert.match(ensureSnippet, /setElementDatasetValue\(slot, 'kt4Owned', 'true'\)/);
  assert.match(ensureSnippet, /setElementDatasetValue\(slot, 'kt4MessageDisplayTranslation', 'true'\)/);
  assert.match(ensureSnippet, /findTelegramBubbleContentForMessage\(node\)/);
  assert.match(ensureSnippet, /findTelegramNativeMessageNode\(node, bubbleContent\)/);
  assert.match(ensureSnippet, /findTelegramBubbleTailForMessage\(node, bubbleContent\)/);
  assert.match(ensureSnippet, /setElementDatasetValue\(bubbleContent, 'kt4MessageDisplayBubble', 'true'\)/);
  assert.match(ensureSnippet, /setElementDatasetValue\(nativeMessage, 'kt4MessageDisplayNative', 'true'\)/);
  assert.match(ensureSnippet, /bubbleContent\.insertBefore\(slot, tail\)/);
  assert.match(ensureSnippet, /bubbleContent\.insertBefore\(slot, nativeMessage\.nextSibling\)/);
  assert.match(ensureSnippet, /node\.closest\('\.Message\.message-list-item'\)/);
  assert.match(ensureSnippet, /candidate\.remove\(\)/);
  assert.doesNotMatch(ensureSnippet, /createElementNS/);
  assert.doesNotMatch(ensureSnippet, /createElement\('svg'\)/);
  assert.match(renderSnippet, /ensureMessageDisplayTextNode\(slot\)/);
  assert.match(renderSnippet, /renderMessageDisplayTranslationSlot\(slot, 'pending', '翻译中…', metadata\)/);
  assert.match(renderSnippet, /setElementDatasetValue\(slot, 'kt4Direction', metadata\.direction\)/);
  assert.match(renderSnippet, /setElementTextContent\(textNode, displayText\)/);
  assert.match(renderSnippet, /removeMessageDisplayTranslationSlot\(slot, 'empty_ready'\)/);
  assert.match(renderSnippet, /removeMessageDisplayTranslationSlot\(slot, 'skipped'\)/);
  assert.match(renderSnippet, /setMessageDisplayBubbleActive\(slot, true\)/);
  assert.match(renderSnippet, /ensureTelegramMessageDisplayProviderBadge\(slot, providerValue\)/);
  assert.match(renderSnippet, /ensureMessageDisplayAiButton\(slot, true\)/);
  assert.doesNotMatch(renderSnippet, /slot\.textContent =/);
  assert.match(syncWidthSnippet, /bubbleContent\.getBoundingClientRect\(\)/);
  assert.match(syncWidthSnippet, /nativeMessage\.getBoundingClientRect\(\)/);
  assert.match(syncWidthSnippet, /Math\.max\(\.\.\.widthCandidates/);
  assert.match(syncWidthSnippet, /removeProperty\('--kt4-message-display-width'\)/);
  assert.match(syncWidthSnippet, /--kt4-message-display-min-width/);
  assert.doesNotMatch(syncWidthSnippet, /setProperty\('--kt4-message-display-width'/);
  assert.match(source, /--kt4-message-display-tail-width/);
  assert.match(source, /--kt4-message-display-tail-offset/);
  assert.match(syncCurrentWidthSnippet, /findTelegramBubbleContentForMessage\(slot\)/);
  assert.match(syncCurrentWidthSnippet, /findTelegramNativeMessageNode\(slot, bubbleContent\)/);
  assert.match(renderSnippet, /syncMessageDisplaySlotWidthFromCurrentBubble\(slot\)/);
  assert.match(renderSnippet, /requestAnimationFrame\(\(\) => syncMessageDisplaySlotWidthFromCurrentBubble\(slot\)\)/);
  assert.match(ensureSnippet, /syncMessageDisplaySlotWidth\(slot, nativeMessage, bubbleContent\)/);
  assert.match(ensureSnippet, /requestAnimationFrame\(\(\) => syncMessageDisplaySlotWidth\(slot, nativeMessage, bubbleContent\)\)/);
  assert.match(openReuseSnippet, /conversationOpenReuseTriggerCount/);
  assert.match(openReuseSnippet, /lastConversationOpenReuseKey = conversationKey/);
  assert.match(openReuseSnippet, /scheduleTelegramPostSendScrollToBottom\('conversation_open_reuse'\)/);
  assert.match(openReuseSnippet, /scheduleMessageDisplayTranslationOverlayWarmup\('conversation_open_reuse'\)/);
  assert.match(refreshSnippet, /markMessageDisplayConversationOpenReuse\(sessionSnapshot, \{ skipSchedule: true \}\)/);
  assert.match(refreshSnippet, /collectMessageDisplayTranslationCandidates\(sessionSnapshot\)/);
  assert.match(refreshSnippet, /lastConversationOpenReuseCandidateCount = records\.length/);
  assert.match(refreshSnippet, /messageDisplayTranslationState\.cachedCount = result && result\.summary/);
  assert.match(refreshSnippet, /messageDisplayTranslationState\.queuedCount = result && result\.summary/);
  assert.match(scheduleSnippet, /rememberMessageDisplayTranslationTrigger\(triggerReason\)/);
  assert.match(scheduleSnippet, /shouldDeferTelegramVisualWork\(triggerReason \|\| 'message-display'\)/);
  assert.match(scheduleSnippet, /deferTelegramVisualWork\(triggerReason \|\| 'message-display'\)/);
  assert.match(scheduleSnippet, /messageDisplayTranslationState\.scheduled/);
  assert.match(source, /window\.__kt4TelegramMessageDisplayTranslationConversationSnapshotCache/);
  assert.match(source, /MESSAGE_DISPLAY_CONVERSATION_CACHE_MAX_CONVERSATIONS = 20/);
  assert.match(source, /function rememberMessageDisplayTranslationConversationSnapshot\(input\)/);
  assert.match(source, /function findMessageDisplayTranslationConversationSnapshot\(input\)/);
  assert.match(source, /cacheSource: 'conversation_snapshot'/);
  assert.match(source, /conversationSnapshotHitCount/);
  assert.match(source, /rememberMessageDisplayTranslationConversationSnapshot\(\{\n        \.\.\.input/);
  assert.match(source, /messageDisplayTranslationState\.restoreViewportSkippedCount = restoreViewportSkippedCount/);
  assert.match(source, /function isMessageNodeNearDisplayRestoreViewport\(node\)/);
  assert.match(source, /isMessageNodeNearDisplayRestoreViewport\(node\)/);
  assert.match(source, /message-display\|conversation_open\|history\|viewport\|visible_reuse/);
  assert.match(warmupSnippet, /warmupTriggerCount/);
  assert.match(warmupSnippet, /shouldDeferTelegramVisualWork\(reason\)/);
  assert.match(warmupSnippet, /lastWarmupTriggerReason/);
  assert.match(warmupSnippet, /\[0, 180, 520, 1200, 2200\]/);
  assert.match(warmupSnippet, /scheduleMessageDisplayTranslationOverlay\(0, index === 0 \? reason : reason \+ '_retry_' \+ index\)/);
  assert.match(viewportSettleSnippet, /viewportSettleTriggerCount/);
  assert.match(viewportSettleSnippet, /shouldDeferTelegramVisualWork\(triggerReason \|\| 'viewport'\)/);
  assert.match(viewportSettleSnippet, /scheduleMessageDisplayTranslationOverlayWarmup\('viewport_settled'\)/);
  assert.match(probeSnippet, /markMessageDisplayConversationOpenReuse\(sessionSnapshot\)/);
  assert.match(probeSnippet, /if \(shouldDeferTelegramVisualWork\('probe'\)\) \{/);
  assert.match(probeSnippet, /deferTelegramVisualWork\('probe'\)/);
  assert.match(probeSnippet, /scheduleMessageDisplayTranslationOverlay\(220, 'probe'\)/);
  assert.match(probeSnippet, /scheduleMessageDisplayTranslationOverlayWarmup\('probe_visible_reuse'\)/);
  assert.match(applySnippet, /item\.status === 'ready'/);
  assert.match(applySnippet, /item\.status === 'failed'/);
  assert.match(applySnippet, /const slot = resolveMessageDisplayTranslationRecordSlot\(record\)/);
  assert.match(source, /function normalizeMessageDisplayTranslationTargetLangForCompare\(value\) \{/);
  assert.match(source, /const currentTargetLangKey = normalizeMessageDisplayTranslationTargetLangForCompare\(currentTargetLang\)/);
  assert.match(source, /const requestedTargetLangKey = normalizeMessageDisplayTranslationTargetLangForCompare\(itemTargetLang \|\| record\.targetLang \|\| ''\)/);
  assert.doesNotMatch(source, /requestedTargetLang && requestedTargetLang !== currentTargetLang/);
  assert.match(applySnippet, /renderMessageDisplayTranslationSlot\(slot, 'skipped', ''/);
  assert.match(applySnippet, /scheduleMessageDisplayTranslationOverlay\(1400, 'pending_retry'\)/);
  assert.match(shouldRequestSnippet, /currentState === 'ready'/);
  assert.match(shouldRequestSnippet, /currentState === 'skipped'/);
  assert.match(shouldRequestSnippet, /isMessageDisplayTranslationSuppressed\(fingerprint, nowMs\)/);
  assert.match(removeIgnoredSnippet, /\[data-kt4-message-display-translation\]/);
  assert.match(removeIgnoredSnippet, /\.kt4-telegram-message-display-translation/);
  assert.match(collectTextContentSnippet, /\.content-inner \.text-content/);
  assert.match(collectTextContentSnippet, /candidate\.closest\('\.content-inner'\)/);
  assert.match(readTextSnippet, /collectLiveMessageTextContentNodes\(node\)/);
  assert.match(readTextSnippet, /readLiveMessageTextContentValue\(textContentNode\)/);
  assert.match(readTextSnippet, /removeLiveMessageIgnoredNodes\(clone\)/);
  assert.match(readHtmlSnippet, /collectLiveMessageTextContentNodes\(node\)/);
  assert.match(readHtmlSnippet, /removeLiveMessageIgnoredNodes\(clone\)/);
  assert.match(readHtmlSnippet, /return clone\.innerHTML \|\| ''/);
  assert.match(source, /function isDeletedMessagePlaceholderText\(value\)/);
  assert.match(source, /message-state:deleted-placeholder/);
  assert.match(source, /function scheduleLiveMessageDeletedObservation\(payload\)/);
  assert.match(source, /message-state:deleted-dom-removal/);
  assert.match(payloadSnippet, /html: readLiveMessageHtml\(node\)/);
  assert.match(payloadSnippet, /deletedAt: deleted \? new Date\(\)\.toISOString\(\) : undefined/);
  assert.match(payloadSnippet, /consume: !\(options && options\.peekPendingEchoResolution\)/);
  assert.match(emitPayloadSnippet, /emitRuntimeSignal\('message_observed', payload\)\.then/);
  assert.match(emitPayloadSnippet, /payload\.deleted !== true/);
  assert.match(emitPayloadSnippet, /scheduleMessageDisplayTranslationAfterObservation\(payload\)/);
  assert.match(pendingEchoSnippet, /consume === false/);
  assert.match(pendingEchoSnippet, /if \(consume\) \{/);
  assert.match(afterObservationSnippet, /realtimeTriggerCount/);
  assert.match(afterObservationSnippet, /isPendingOutgoingEchoPayload\(payload\) \? 0 : 80/);
  assert.match(fixtureObserveSnippet, /html: typeof readLiveMessageHtml === 'function'/);
  assert.match(fixtureObserveSnippet, /readLiveMessageHtml\(node\)/);
  assert.match(fixtureObserveSnippet, /scheduleMessageDisplayTranslationAfterObservation\(payload\)/);
  assert.match(mutationSnippet, /isKt4InjectedNode\(record\.target\)/);
  assert.match(mutationSnippet, /scheduleMessageDisplayTranslationOverlay\(180, 'mutation'\)/);
  assert.match(source, /\.kt4-telegram-message-display-translation/);
  assert.match(source, /\.kt4-telegram-message-display-translation\[hidden\]/);
  assert.match(source, /\.kt4-telegram-message-display-translation\[data-kt4-state="skipped"\]/);
  assert.match(source, /data-kt4-message-display-translation/);
  assert.match(source, /data-kt4-message-display-active/);
  assert.match(source, /flex-direction: column !important;/);
  assert.match(source, /\.message-content-wrapper\[data-kt4-message-display-active="true"\]/);
  assert.match(source, /data-kt4-message-display-direction="outgoing"/);
  assert.match(source, /\[data-kt4-message-display-provider="true"\]/);
  assert.match(source, /\.kt4-telegram-message-display-translation\.kt4-message-display \{[^}]*pointer-events: auto !important;/);
  assert.match(source, /\.kt4-telegram-message-display-translation\.kt4-message-display \{[^}]*user-select: text !important;/);
  assert.match(source, /\.kt4-telegram-message-display-translation\.kt4-message-display \{[^}]*-webkit-user-select: text !important;/);
  assert.match(source, /\.kt4-telegram-message-display-translation \[data-kt4-message-display-text="true"\] \{[^}]*user-select: text !important;/);
  assert.match(source, /\.kt4-telegram-message-display-translation \[data-kt4-message-display-text="true"\] \{[^}]*max-height: none !important;[\s\S]*overflow: visible !important;[\s\S]*text-overflow: clip !important;[\s\S]*-webkit-line-clamp: unset !important;/);
  assert.match(source, /\.kt4-telegram-message-display-translation \[data-kt4-message-display-text="true"\] \* \{[^}]*max-height: none !important;[\s\S]*overflow: visible !important;[\s\S]*-webkit-line-clamp: unset !important;/);
  assert.match(source, /\.kt4-telegram-message-display-translation \.kt4-telegram-message-display-part \{[^}]*max-height: none !important;[\s\S]*overflow: visible !important;[\s\S]*text-overflow: clip !important;[\s\S]*-webkit-line-clamp: unset !important;/);
  assert.match(source, /function ensureTelegramMessageDisplayCopyButton\(host, source, readText\)/);
  assert.match(source, /readTelegramMessageDisplayNativeCopyText\(nativeMessage\)/);
  assert.match(source, /bridge\.copyText\(\{/);
  assert.match(source, /data-kt4-message-display-copy-button="true"/);
  assert.match(source, /data-kt4-telegram-message-display-native-copy-host="true"/);
  assert.match(source, /padding: 8px 62px 8px 12px !important;/);
  assert.match(source, /data-kt4-message-display-copy-source="translation"\] \{[\s\S]*right: 34px !important;[\s\S]*bottom: 6px !important;/);
  assert.match(source, /left: -28px !important;/);
  assert.match(source, /right: -28px !important;/);
  assert.match(source, /\[data-kt4-message-display-ai-action="true"\]/);
  assert.match(source, /\[data-kt4-message-display-provider="true"\] \{[\s\S]*pointer-events: auto !important;/);
  assert.match(source, /\[data-kt4-message-display-ai-action="true"\] \{[\s\S]*pointer-events: auto !important;/);
  assert.match(source, /\.bubble-content\[data-kt4-message-display-active="true"\],[\s\S]*\.message-content-wrapper\[data-kt4-message-display-active="true"\] \{[\s\S]*width: auto !important;[\s\S]*min-width: var\(--kt4-message-display-min-width, 200px\) !important;[\s\S]*max-width: calc\(100% - 56px\) !important;/);
  assert.match(source, /\.kt4-telegram-message-display-translation\.kt4-message-display \{[^}]*width: auto !important;[\s\S]*max-width: 100% !important;[\s\S]*min-width: var\(--kt4-message-display-min-width, 200px\) !important;/);
  assert.doesNotMatch(source, /width: var\(--kt4-message-display-width, auto\) !important;/);
  assert.match(source, /z-index: 1 !important;/);
  assert.match(source, /--kt4-message-display-translation-bg/);
  assert.match(source, /--kt4-message-display-translation-fg/);
  assert.match(source, /background: var\(--kt4-message-display-translation-bg, rgb\(0, 204, 94\)\) !important;/);
  assert.match(source, /fill: var\(--kt4-message-display-translation-bg, rgb\(0, 204, 94\)\) !important;/);
  assert.match(source, /\[data-kt4-direction="incoming"\]/);
  assert.match(source, /margin-right: auto !important;/);
  assert.match(source, /\[data-kt4-direction="outgoing"\]/);
  assert.match(source, /margin-left: auto !important;/);
  assert.match(source, /\[data-kt4-message-display-original-tail-hidden="true"\]/);
  assert.match(source, /\.message-content\[data-kt4-message-display-native="true"\] \.svg-appendix:not\(\[data-kt4-message-display-tail="true"\]\)/);
  assert.match(source, /\.message-content-wrapper\[data-kt4-message-display-active="true"\] > \[data-kt4-message-display-tail="true"\]/);
  assert.match(source, /\.message-content-wrapper\[data-kt4-message-display-direction="incoming"\] > \[data-kt4-message-display-tail="true"\]/);
  assert.match(source, /rgb\(0, 204, 94\)/);
  assert.match(source, /word-break: break-word/);
});

test('local telegram runtime captures voice attachments for message display translation', () => {
  const source = fs.readFileSync(path.join(__dirname, '../src/local-plugin-artifacts.ts'), 'utf8');
  const mediaBridgeStart = source.indexOf('function getTelegramMediaDownloadRuntimeAccessors() {');
  const attachmentStart = source.indexOf('async function buildTelegramVoiceMessageAttachments(node, sessionSnapshot, payload) {');
  const payloadStart = source.indexOf('function buildLiveMessagePayload(node, sessionSnapshot');
  const collectStart = source.indexOf('function collectMessageDisplayTranslationCandidates(sessionSnapshot) {');
  assert.notEqual(mediaBridgeStart, -1);
  assert.notEqual(attachmentStart, -1);
  assert.notEqual(payloadStart, -1);
  assert.notEqual(collectStart, -1);

  const mediaBridgeSnippet = source.slice(mediaBridgeStart, mediaBridgeStart + 3600);
  const attachmentSnippet = source.slice(attachmentStart, attachmentStart + 5200);
  const payloadSnippet = source.slice(payloadStart, payloadStart + 2600);
  const collectSnippet = source.slice(collectStart, collectStart + 13200);
  const liveNodeStart = source.indexOf('function isLikelyLiveMessageNode(node) {');
  assert.notEqual(liveNodeStart, -1);
  const liveNodeSnippet = source.slice(liveNodeStart, liveNodeStart + 2600);

  assert.match(source, /window\.__kt4TelegramVoiceAttachmentCache = telegramVoiceAttachmentCache/);
  assert.match(source, /window\.__kt4TelegramVoiceAttachmentDiagnostics = telegramVoiceAttachmentDiagnostics/);
  const voiceNodeStart = source.indexOf('function isLikelyTelegramVoiceMessageNode(node) {');
  assert.notEqual(voiceNodeStart, -1);
  const voiceNodeSnippet = source.slice(voiceNodeStart, voiceNodeStart + 1800);
  assert.doesNotMatch(voiceNodeSnippet, /textContent/);
  assert.match(mediaBridgeSnippet, /mediaUrlBuilder/);
  assert.match(mediaBridgeSnippet, /mediaLoader/);
  assert.match(source, /typeof candidate\.VO === 'function'/);
  assert.match(source, /function isTelegramMediaLoaderCandidate\(candidate\)/);
  assert.match(source, /typeof candidate\.hd !== 'function'/);
  assert.match(source, /BlobUrl\|DownloadUrl\|Progressive/);
  assert.match(attachmentSnippet, /mediaBridge\.mediaUrlBuilder\.VO/);
  assert.match(attachmentSnippet, /mediaBridge\.mediaLoader\.hd\(mediaUrl, 0, canUseHtmlAudio\)/);
  assert.match(attachmentSnippet, /sourceUrl: dataUrl/);
  assert.match(attachmentSnippet, /kind: 'audio'/);
  assert.match(payloadSnippet, /const isVoiceMessageNode = isLikelyTelegramVoiceMessageNode\(node\)/);
  assert.match(payloadSnippet, /!isVoiceMessageNode && looksLikeMessageControlText\(text\)/);
  assert.match(payloadSnippet, /applyTelegramVoiceAttachmentHints\(payload, node, sessionSnapshot\)/);
  assert.match(payloadSnippet, /applyTelegramQuotedMessageHints\(payload, sessionSnapshot\)/);
  assert.match(source, /replyInfo\.replyToMsgId/);
  assert.match(source, /payload\.quotedVoiceMessageId = quotedInfo\.messageId/);
  assert.match(source, /function renderTelegramMessageDisplayParts\(textNode, parts\) \{/);
  assert.match(source, /displayParts: cached\.displayParts/);
  assert.match(liveNodeSnippet, /!isLikelyTelegramVoiceMessageNode\(node\) && looksLikeMessageControlText\(text\)/);
  assert.match(collectSnippet, /isLikelyTelegramPureMediaMessage\(node, text\) && !isTelegramVoiceMessage/);
  assert.match(collectSnippet, /isTelegramVoiceMessage && !hasTelegramVoiceDisplayAttachment\(payload\)/);
  assert.match(collectSnippet, /telegram_voice_attachment_pending/);
  assert.match(
    collectSnippet,
    /!payload\.quotedVoiceMessageId &&\s*!isTelegramVoiceMessage &&\s*shouldSkipMessageDisplayTranslationForText\(text, targetLang, skipSourceLang\)/
  );
});

test('local telegram live observer links sent echo to outgoing preparation metadata', () => {
  const source = fs.readFileSync(path.join(__dirname, '../src/local-plugin-artifacts.ts'), 'utf8');
  const pendingStart = source.indexOf('function rememberPendingOutgoingSentEcho(input) {');
  const payloadStart = source.indexOf('function buildLiveMessagePayload(node, sessionSnapshot');
  const applyPendingStart = source.indexOf('function applyPendingOutgoingSentEchoToPayload(payload, pendingEcho, observedText) {');
  const cacheStart = source.indexOf('function rememberOutgoingSentEchoCache(entry) {');
  const pendingScanStart = source.indexOf('function runPendingOutgoingSentEchoScan() {');
  assert.notEqual(pendingStart, -1);
  assert.notEqual(payloadStart, -1);
  assert.notEqual(applyPendingStart, -1);
  assert.notEqual(cacheStart, -1);
  assert.notEqual(pendingScanStart, -1);
  const pendingSnippet = source.slice(pendingStart, pendingStart + 5200);
  const payloadSnippet = source.slice(payloadStart, payloadStart + 3600);
  const applyPendingSnippet = source.slice(applyPendingStart, applyPendingStart + 2200);
  const cacheSnippet = source.slice(cacheStart, cacheStart + 2600);
  const pendingScanSnippet = source.slice(pendingScanStart, pendingScanStart + 2600);

  assert.match(pendingSnippet, /clientMessageId: prepareRequest\.clientMessageId/);
  assert.match(pendingSnippet, /deliveredText,/);
  assert.match(pendingSnippet, /const translationStatus = prepareResult\.translationStatus \|\| 'completed'/);
  assert.match(pendingSnippet, /deliveryStatus: 'sent'/);
  assert.match(pendingSnippet, /expiresAt: nowMs \+ 45000/);
  assert.match(pendingSnippet, /matchTextVariants: buildOutgoingEchoMatchTextVariants\(deliveredText\)/);
  assert.match(pendingSnippet, /rememberOutgoingSentEchoCache\(pendingEcho\)/);
  assert.match(pendingSnippet, /schedulePendingOutgoingSentEchoScan\(800\)/);
  assert.match(pendingSnippet, /schedulePendingOutgoingSentEchoScan\(20000\)/);
  assert.match(source, /function outgoingEchoTextsMatch\(pending, observedText\) \{/);
  assert.match(source, /asciiLetterSInsensitive = base\.replace\(/);
  assert.match(source, /window\.__kt4TelegramOutgoingSentEchoCache = outgoingSentEchoCache/);
  assert.match(cacheSnippet, /outgoingSentEchoCache\.set\(key/);
  assert.match(cacheSnippet, /resolveCachedOutgoingSentEcho\(payload\)/);
  assert.match(cacheSnippet, /client:' \+ payload\.conversationId \+ ':' \+ clientMessageId/);
  assert.match(cacheSnippet, /outgoingEchoTextsMatch\(cached, messageText\)/);
  assert.match(source, /rememberOutgoingSentEchoCache\(pending\)/);
  assert.match(payloadSnippet, /skipPendingEchoResolution/);
  assert.match(payloadSnippet, /applyPersistedOutgoingSentEchoDatasetToPayload\(payload, node\)/);
  assert.match(payloadSnippet, /const cachedEcho = canResolveOutgoingEcho && !pendingEcho && payload\.direction === 'outgoing'/);
  assert.match(payloadSnippet, /resolveCachedOutgoingSentEcho\(payload\)/);
  assert.match(payloadSnippet, /const resolvedEcho = pendingEcho \|\| cachedEcho/);
  assert.match(payloadSnippet, /applyPendingOutgoingSentEchoToPayload\(payload, resolvedEcho, text\)/);
  assert.match(payloadSnippet, /writePendingOutgoingSentEchoDataset\(node, resolvedEcho, text\)/);
  assert.match(applyPendingSnippet, /payload\.direction = 'outgoing'/);
  assert.match(applyPendingSnippet, /payload\.clientMessageId = pendingEcho\.clientMessageId/);
  assert.match(applyPendingSnippet, /payload\.sourceText = pendingEcho\.sourceText/);
  assert.match(applyPendingSnippet, /payload\.translatedText = pendingEcho\.translatedText/);
  assert.match(applyPendingSnippet, /payload\.deliveredText = pendingEcho\.deliveredText \|\| observedText \|\| payload\.text/);
  assert.match(applyPendingSnippet, /outgoing-prepare:pending-echo-match/);
  assert.match(source, /function writePendingOutgoingSentEchoDataset\(node, pendingEcho, observedText\) \{/);
  assert.match(source, /function applyPersistedOutgoingSentEchoDatasetToPayload\(payload, node\) \{/);
  assert.match(source, /node\.dataset\.kt4SourceText/);
  assert.match(source, /sourceText: payload\.sourceText/);
  assert.match(source, /shouldSeedBaseline && !isPendingOutgoingEcho/);
  assert.match(source, /function buildLiveMessageFingerprint\(payload\) \{/);
  assert.match(source, /function isLikelyTemporaryTelegramMessageId\(value\) \{/);
  assert.match(source, /function shouldDeferTemporaryOutgoingMessagePayload\(payload\) \{/);
  assert.match(source, /function emitLiveMessageObservationPayload\(payload, options\) \{/);
  assert.match(source, /function schedulePendingOutgoingSentEchoScan\(delayMs\) \{/);
  assert.match(source, /function collectPendingOutgoingEchoCandidateNodes\(\) \{/);
  assert.match(pendingScanSnippet, /skipPendingEchoResolution: true/);
  assert.match(pendingScanSnippet, /shouldDeferTemporaryOutgoingMessagePayload\(payload\)/);
  assert.match(pendingScanSnippet, /collectPendingOutgoingEchoCandidateNodes\(\)/);
  assert.match(pendingScanSnippet, /allowUnconfirmedDirection: true/);
  assert.match(pendingScanSnippet, /applyPendingOutgoingSentEchoToPayload\(payload, pendingEcho, payload\.text\)/);
  assert.match(pendingScanSnippet, /writePendingOutgoingSentEchoDataset\(node, pendingEcho, payload\.text\)/);
  assert.match(pendingScanSnippet, /scheduleMessageDisplayTranslationOverlay\(0, 'pending_echo_scan_matched'\)/);
  assert.match(pendingScanSnippet, /emitLiveMessageObservationPayload\(payload, \{ allowExistingFingerprint: true \}\)/);
  assert.match(pendingScanSnippet, /pending_echo_scan_matched/);
});

test('local telegram live observer recognizes current Telegram Web message bubbles', () => {
  const source = fs.readFileSync(path.join(__dirname, '../src/local-plugin-artifacts.ts'), 'utf8');
  const nativeIdStart = source.indexOf('function readNativeMessageId(node) {');
  const textStart = source.indexOf('function readLiveMessageText(node) {');
  const collectTextContentStart = source.indexOf('function collectLiveMessageTextContentNodes(node) {');
  const candidateStart = source.indexOf('function collectLiveMessageCandidateNodes() {');
  const mutationStart = source.indexOf('const liveObserver = new MutationObserver((records) => {');
  assert.notEqual(nativeIdStart, -1);
  assert.notEqual(textStart, -1);
  assert.notEqual(collectTextContentStart, -1);
  assert.notEqual(candidateStart, -1);
  assert.notEqual(mutationStart, -1);

  const nativeIdSnippet = source.slice(nativeIdStart, nativeIdStart + 1200);
  const textSnippet = source.slice(textStart, textStart + 1600);
  const collectTextContentSnippet = source.slice(collectTextContentStart, collectTextContentStart + 1200);
  const candidateSnippet = source.slice(candidateStart, candidateStart + 1200);
  const mutationSnippet = source.slice(mutationStart, mutationStart + 2600);
  const likelySnippet = source.slice(source.indexOf('function isLikelyLiveMessageNode(node) {'), source.indexOf('function isLiveMessageMutationTarget(targetNode) {'));

  assert.match(source, /function stripTrailingTelegramMessageMetaText\(value\) \{/);
  assert.match(source, /function stripTrailingTelegramMessageMetaContentText\(value\) \{/);
  assert.match(nativeIdSnippet, /\^message-group\[-_:\]/);
  assert.match(nativeIdSnippet, /\^\(\?:message\|msg\|mid\)\[-_:\]\?/);
  assert.match(nativeIdSnippet, /message\|bubble\|msg\/i\.test\(classSource\)/);
  assert.ok(nativeIdSnippet.includes('^\\d+(?:\\.\\d+)*$'));
  assert.match(collectTextContentSnippet, /\.content-inner \.text-content/);
  assert.match(collectTextContentSnippet, /candidate\.closest\('\.content-inner'\)/);
  assert.match(textSnippet, /collectLiveMessageTextContentNodes\(node\)/);
  assert.match(textSnippet, /readLiveMessageTextContentValue\(textContentNode\)/);
  assert.match(source, /stripTrailingTelegramMessageMetaContentText\(clone\.innerText \|\| clone\.textContent \|\| ''\)/);
  assert.match(textSnippet, /normalizeContentText\(/);
  assert.doesNotMatch(textSnippet, /\[class\*="meta" i\]/);
  assert.match(likelySnippet, /closestMessageItem/);
  assert.match(likelySnippet, /nestedMessageItem/);
  assert.match(candidateSnippet, /\.Message\.message-list-item/);
  assert.match(candidateSnippet, /\[id\]\[class\*="Message"\]/);
  assert.match(source, /function isLiveMessageMutationTarget\(targetNode\) \{/);
  assert.match(mutationSnippet, /record\.type === 'attributes'/);
  assert.match(mutationSnippet, /attributeFilter:/);
  assert.match(mutationSnippet, /'data-message-id'/);
  assert.match(mutationSnippet, /characterData: false/);
  assert.doesNotMatch(mutationSnippet, /record\.type === 'characterData'/);
});

test('local telegram live outgoing send diagnostics expose prepare and echo state', () => {
  const source = fs.readFileSync(path.join(__dirname, '../src/local-plugin-artifacts.ts'), 'utf8');
  const diagnosticsStart = source.indexOf('function snapshotOutgoingSendDiagnostics() {');
  const prepareStart = source.indexOf('async function prepareAndReplayOutgoingSend(input) {');
  const pendingStart = source.indexOf('function rememberPendingOutgoingSentEcho(input) {');
  assert.notEqual(diagnosticsStart, -1);
  assert.notEqual(prepareStart, -1);
  assert.notEqual(pendingStart, -1);

  const diagnosticsSnippet = source.slice(diagnosticsStart, diagnosticsStart + 5200);
  const prepareSnippet = source.slice(prepareStart, prepareStart + 11200);
  const pendingSnippet = source.slice(pendingStart, pendingStart + 5200);

  assert.match(source, /window\.__kt4ForceOutgoingSendProbe = \(\) =>/);
  assert.match(source, /window\.__kt4TelegramOutgoingSendDebug/);
  assert.match(source, /emit\('outgoing_send_state', payload\)/);
  assert.match(source, /telegram outgoing send diagnostics emit failed/);
  assert.match(diagnosticsSnippet, /pendingEchoCount/);
  assert.match(diagnosticsSnippet, /pendingEchoScanCount/);
  assert.match(diagnosticsSnippet, /lastPendingEchoScanSamples/);
  assert.match(diagnosticsSnippet, /lastNativeReplaySuccess/);
  assert.match(diagnosticsSnippet, /lastInternalSendSuccess/);
  assert.match(diagnosticsSnippet, /lastInternalSendBridgeModuleId/);
  assert.match(diagnosticsSnippet, /liveMessageObservation/);
  assert.match(prepareSnippet, /updateOutgoingSendDiagnostics\('preparing'/);
  assert.match(prepareSnippet, /updateOutgoingSendDiagnostics\('queued_translation_waiting'/);
  assert.match(prepareSnippet, /updateOutgoingSendDiagnostics\('queued_translation_failed'/);
  assert.doesNotMatch(prepareSnippet, /updateOutgoingSendDiagnostics\('write_failed'/);
  assert.match(source, /updateOutgoingSendDiagnostics\('telegram_internal_send_invoked'/);
  assert.match(prepareSnippet, /updateOutgoingSendDiagnostics\(sent \? 'telegram_internal_sent' : 'telegram_internal_send_unavailable'/);
  assert.match(source, /function getTelegramInternalRuntimeAccessors\(\)/);
  assert.match(source, /function triggerTelegramInternalOutgoingSend\(input, prepareRequest, prepareResult\) \{/);
  assert.match(source, /function setOutgoingReplayGuard\(inputNode, allowedTextOverride\) \{/);
  assert.match(source, /async function waitForTelegramNativeSendButton\(inputNode, expectedText\) \{/);
  assert.match(source, /while \(attempts < 40\)/);
  assert.match(source, /function refocusTelegramManagedComposerAfterNativeReplay\(reason\) \{/);
  assert.match(source, /function dispatchTelegramNativeSendButtonActivation\(sendButton\) \{/);
  assert.match(source, /new PointerEvent\('pointerdown'/);
  assert.match(source, /new MouseEvent\('mousedown'/);
  assert.match(source, /async function waitForTelegramNativeReplayAccepted\(inputNode, expectedText, phase\) \{/);
  assert.match(source, /updateOutgoingSendDiagnostics\('native_replay_accepted'/);
  assert.match(source, /updateOutgoingSendDiagnostics\('native_replay_unconfirmed'/);
  assert.match(source, /function isAllowedNativeOutgoingReplayText\(sourceText\) \{/);
  assert.match(source, /window\.__kt4TelegramOutgoingSendReplayGuard = outgoingSendReplayGuard/);
  assert.match(source, /outgoingSendReplayGuard\.allowedUntil = Date\.now\(\) \+ 5000/);
  assert.match(source, /outgoingSendReplayGuard\.allowedText/);
  assert.match(pendingSnippet, /updateOutgoingSendDiagnostics\('pending_echo_wait'/);
  assert.match(pendingSnippet, /updateOutgoingSendDiagnostics\('echo_matched'/);
});

test('local telegram outgoing send queue exposes visible pill and compact popover', () => {
  const source = fs.readFileSync(path.join(__dirname, '../src/local-plugin-artifacts.ts'), 'utf8');

  assert.match(source, /data-kt4-preview-role="send-queue" hidden>待发 0<\/button>/);
  assert.match(source, /function updateTelegramOutgoingSendQueueControls\(reason\) \{/);
  assert.match(source, /pill\.textContent = resolveTelegramOutgoingSendQueueText\('queue_pill'\) \+ count/);
  assert.match(source, /function renderTelegramOutgoingSendQueuePopover\(anchor\) \{/);
  assert.match(source, /popover\.className = 'kt4-telegram-outgoing-send-queue-popover'/);
  assert.match(source, /function resolveTelegramOutgoingSendQueuePopoverWidth\(anchor\) \{/);
  assert.match(source, /addRoot\(document\.querySelector\('#MiddleColumn \.middle-column-footer \.composer-wrapper'\)\)/);
  assert.match(source, /popover\.style\.setProperty\('--kt4-telegram-composer-panel-width', width \+ 'px'\)/);
  assert.match(source, /function cleanupTelegramPluginUpdatePendingTasks\(options\) \{/);
  assert.match(source, /window\.__kt4CleanupTelegramPendingTasksForPluginUpdate = cleanupTelegramPluginUpdatePendingTasks/);
  assert.match(source, /cancelled_by_user_force_cleanup/);
  assert.match(source, /cancelled_by_plugin_update/);
  assert.match(source, /\.kt4-telegram-outgoing-send-queue-item \{[\s\S]*border-bottom: 1px solid var\(--kt4-tg-preview-border/);
  assert.match(source, /\.kt4-telegram-outgoing-send-queue-item \{[\s\S]*background: transparent;/);
  assert.match(source, /\.kt4-telegram-outgoing-send-queue-popover \{[\s\S]*user-select: text;/);
  assert.match(source, /\.kt4-telegram-outgoing-send-queue-popover \{[\s\S]*width: min\(var\(--kt4-telegram-composer-panel-width, 348px\), calc\(100vw - 16px\)\);/);
  assert.match(source, /\.kt4-telegram-outgoing-send-queue-item-text \{[\s\S]*cursor: text;[\s\S]*user-select: text;/);
  assert.match(source, /\.kt4-telegram-outgoing-send-queue-item-error \{[\s\S]*cursor: text;[\s\S]*user-select: text;/);
  assert.match(source, /\.kt4-telegram-outgoing-send-queue-actions button \{[\s\S]*user-select: none;/);
  assert.match(source, /:root\[data-kt4-desktop-theme="light"\] \.kt4-telegram-outgoing-send-queue-popover/);
  assert.match(source, /body\[data-kt4-desktop-theme="dark"\] \.kt4-telegram-outgoing-send-queue-popover/);
});

test('local telegram queued send suspends translated tasks until original conversation is active', () => {
  const source = fs.readFileSync(path.join(__dirname, '../src/local-plugin-artifacts.ts'), 'utf8');
  const processStart = source.indexOf('async function processTelegramOutgoingSendQueue()');
  const prepareStart = source.indexOf('async function prepareAndReplayOutgoingSend(input) {');
  assert.notEqual(processStart, -1);
  assert.notEqual(prepareStart, -1);

  const processSnippet = source.slice(processStart, processStart + 3400);
  const prepareSnippet = source.slice(prepareStart, prepareStart + 19000);

  assert.match(source, /function refreshTelegramOutgoingSendQueueConversationState\(reason\)/);
  assert.match(source, /function scheduleTelegramOutgoingSuspendedQueueResume\(reason, delayMs\)/);
  assert.match(source, /function scheduleTelegramOutgoingSendQueueRetry\(reason, delayMs\)/);
  assert.match(source, /function queueTelegramOutgoingSendChannelRetry\(input, reason\)/);
  assert.match(source, /function isTelegramOutgoingSendTaskDeferredForConversation\(item\)/);
  assert.match(source, /scheduleTelegramOutgoingSuspendedQueueResume\('managed_composer_conversation_changed', 160\)/);
  assert.match(source, /refreshTelegramOutgoingSendQueueConversationState\('translation_preview_context'\)/);
  assert.match(processSnippet, /isTelegramOutgoingSendTaskDeferredForConversation\(queuedInput\)/);
  assert.match(processSnippet, /queued_send_deferred_for_conversation/);
  assert.match(processSnippet, /queuedInput\.status === 'send_channel_pending'/);
  assert.match(processSnippet, /scheduleTelegramOutgoingSendQueueRetry\('send_channel_pending_wait', nextRetryAt - nowMs\)/);
  assert.doesNotMatch(processSnippet, /processed === false[\s\S]*break/);
  assert.match(prepareSnippet, /input\.preparedTranslation \|\| prepareRequest\.preparedTranslation/);
  assert.match(prepareSnippet, /input\.status = 'translated_suspended'/);
  assert.match(prepareSnippet, /outgoingSendQueue\.push\(input\)/);
  assert.match(prepareSnippet, /queued_translated_suspended/);
  assert.match(prepareSnippet, /input\.sendAttemptId = 'telegram-send-attempt-/);
  assert.match(prepareSnippet, /queueTelegramOutgoingSendChannelRetry\(input, internalFailureReason\)/);
  assert.match(prepareSnippet, /return 'pending'/);
  assert.match(source, /internalSendChannelRetryStartedAt/);
  assert.match(source, /item\.internalSendChannelRetryCount = 0/);
  assert.match(prepareSnippet, /const pendingEcho = rememberPendingOutgoingSentEcho\(\{/);
  assert.match(source, /retryTelegramOutgoingSendQueueItem\(item\.queueId, ''\)/);
});

test('local telegram queued send waits for real echo before removing task', () => {
  const source = fs.readFileSync(path.join(__dirname, '../src/local-plugin-artifacts.ts'), 'utf8');
  const prepareStart = source.indexOf('async function prepareAndReplayOutgoingSend(input) {');
  const waitStart = source.indexOf('async function waitForTelegramOutgoingEchoConfirmed(pendingEcho, reason) {');
  const refreshStart = source.indexOf('function scheduleTelegramPostSendObservationRefresh(reason) {');
  assert.notEqual(prepareStart, -1);
  assert.notEqual(waitStart, -1);
  assert.notEqual(refreshStart, -1);

  const prepareSnippet = source.slice(prepareStart, prepareStart + 18000);
  const waitSnippet = source.slice(waitStart, waitStart + 1500);
  const refreshSnippet = source.slice(refreshStart, refreshStart + 900);

  assert.match(prepareSnippet, /input\.status = 'waiting_echo'/);
  assert.match(prepareSnippet, /const echoConfirmed = await waitForTelegramOutgoingEchoConfirmed\(pendingEcho, 'telegram_internal_sent_wait_echo'\)/);
  assert.match(source, /input\.status = 'echo_timeout'/);
  assert.match(source, /rememberTelegramOutgoingQueueFailure\(input, prepareRequest, 'echo_timeout'/);
  assert.match(source, /input\.status = 'echo_confirmed'/);
  assert.match(waitSnippet, /runPendingOutgoingSentEchoScan\(\)/);
  assert.match(waitSnippet, /scheduleMessageDisplayTranslationOverlay\(0, reason \|\| 'post_send_wait_echo'\)/);
  assert.match(refreshSnippet, /scheduleLiveDomProbe\(\)/);
  assert.match(refreshSnippet, /scheduleLiveMessageObservation\(\)/);
  assert.match(refreshSnippet, /schedulePendingOutgoingSentEchoScan\(0\)/);
});

test('local telegram queued ai translation waits for long text before google fallback', () => {
  const source = fs.readFileSync(path.join(__dirname, '../src/local-plugin-artifacts.ts'), 'utf8');
  const telegramStart = source.indexOf('async function requestTelegramOutgoingTranslationForQueuedSend(prepareRequest, context) {');
  const whatsappStart = source.indexOf('async function requestWhatsAppOutgoingTranslationForQueuedSend(prepareRequest, context) {');
  assert.notEqual(telegramStart, -1);
  assert.notEqual(whatsappStart, -1);

  const telegramSnippet = source.slice(telegramStart, telegramStart + 3200);
  const telegramPreviewStart = source.indexOf('async function requestTelegramOutgoingTranslationPreviewForQueuedSend(prepareRequest, context, options) {');
  const telegramPreviewSnippet = source.slice(telegramPreviewStart, telegramStart);
  assert.notEqual(telegramPreviewStart, -1);
  assert.match(telegramSnippet, /const aiPromise = requestTelegramOutgoingTranslationPreviewForQueuedSend/);
  assert.match(telegramSnippet, /const googlePromise = requestTelegramOutgoingTranslationPreviewForQueuedSend/);
  assert.match(telegramSnippet, /const shouldWaitForLongTextAI = normalizeContentText\(prepareRequest && prepareRequest\.sourceText \|\| ''\)\.length > 1800/);
  assert.match(telegramSnippet, /shouldWaitForLongTextAI\s*\?\s*await aiPromise/);
  assert.match(telegramSnippet, /new Promise\(\(resolve\) => window\.setTimeout\(\(\) => resolve\(null\), 5000\)\)/);
  assert.match(telegramSnippet, /fallbackReason: 'ai_timeout_google_fallback'/);
  assert.match(telegramSnippet, /lastProvider: 'google-local'/);
  assert.match(telegramPreviewSnippet, /const actualProvider = normalizeText\(forward && forward\.usage && forward\.usage\.provider\)/);
  assert.match(telegramPreviewSnippet, /provider: effectiveProvider/);
  assert.doesNotMatch(telegramPreviewSnippet, /provider: requestOptions\.visibleProvider/);
  assert.match(source, /async function requestWhatsAppOutgoingTranslationForQueuedSend\(prepareRequest, context\) \{/);
});

test('local telegram queued translations do not write current preview cache or preview status', () => {
  const source = fs.readFileSync(path.join(__dirname, '../src/local-plugin-artifacts.ts'), 'utf8');
  const queuedPreviewStart = source.indexOf('async function requestTelegramOutgoingTranslationPreviewForQueuedSend(prepareRequest, context, options) {');
  const enqueueStart = source.indexOf('function enqueueTelegramOutgoingSend(input) {');
  const prepareStart = source.indexOf('async function prepareAndReplayOutgoingSend(input) {');
  assert.notEqual(queuedPreviewStart, -1);
  assert.notEqual(enqueueStart, -1);
  assert.notEqual(prepareStart, -1);

  const queuedPreviewSnippet = source.slice(queuedPreviewStart, source.indexOf('async function requestTelegramOutgoingTranslationForQueuedSend', queuedPreviewStart));
  const enqueueSnippet = source.slice(enqueueStart, source.indexOf('async function processTelegramOutgoingSendQueue', enqueueStart));
  const prepareSnippet = source.slice(prepareStart, source.indexOf('function stopNativeOutgoingSendEvent', prepareStart));

  assert.doesNotMatch(queuedPreviewSnippet, /rememberTelegramPreparedOutgoingTranslation\(/);
  assert.match(enqueueSnippet, /queueStatus:\s*true/);
  assert.match(prepareSnippet, /queueStatus:\s*true/);
  assert.match(source, /function setOutgoingSendStatus\(inputNode, message, state, options\) \{/);
  assert.match(source, /options && options\.queueStatus === true/);
});

test('telegram list edit button and tag strips keep KT4 canonical markers with KT4 aliases', () => {
  const source = fs.readFileSync(path.join(__dirname, '../src/local-plugin-artifacts.ts'), 'utf8');

  assert.match(
    source,
    /\.kt4-telegram-conversation-edit-button\[data-kt4-owned="true"\], '\s*\+\s*'\.kt4-telegram-conversation-edit-button\[data-kt4-owned="true"\]/
  );
  assert.match(source, /setElementDatasetValue\(button, 'kt4Owned', 'true'\)/);
  assert.match(source, /setElementDatasetValue\(root, 'kt4Owned', 'true'\)/);
  assert.match(source, /root\.dataset\.kt4OverlayCurrent = 'true'/);
  assert.match(source, /button\.dataset\.kt4ConversationId = row\.conversationId/);
  assert.match(source, /setElementDatasetValue\(button, 'kt4RowId', rowId\)/);
  assert.match(source, /function rowHasConversationTagDecoration\(rowHost\)/);
  assert.match(source, /\.ListItem-button\[href\] \.info-row \.LastMessageMeta span/);
  assert.match(source, /mountInfo\.anchor\.insertAdjacentElement\('afterend', button\)/);
  assert.match(source, /rowHasConversationTagDecoration\(row \&\& row\.node\) \? 'tagged' : 'plain'/);
  assert.match(source, /if \(!row \|\| rowHasConversationTagDecoration\(row\.node\)\) \{/);

  assert.match(
    source,
    /\.kt4-telegram-conversation-tags\[data-kt4-owned="true"\], \.kt4-telegram-conversation-tags\[data-kt4-owned="true"\]/
  );
  assert.match(
    source,
    /\.kt4-telegram-header-tags\[data-kt4-owned="true"\], \.kt4-telegram-header-tags\[data-kt4-owned="true"\]/
  );
  const renderTagStart = source.indexOf('function renderOwnedTagStrip(host, stripClassName, decoration) {');
  const renderTagEnd = source.indexOf('function safeDecodeConversationIdentityValue(value) {');
  assert.notEqual(renderTagStart, -1);
  assert.notEqual(renderTagEnd, -1);
  const renderTagSnippet = source.slice(renderTagStart, renderTagEnd);
  assert.match(renderTagSnippet, /inlineMode:\s*'floating-list'/);
  assert.match(renderTagSnippet, /ensureTelegramConversationDecorationPart\(conversationRow, null, 'tags'\)/);
  assert.match(renderTagSnippet, /scope\.classList\.add\('kt4-telegram-conversation-tag-layer'\)/);
  assert.match(renderTagSnippet, /conversationRow instanceof HTMLElement \? conversationRow : scope/);
  assert.match(renderTagSnippet, /scope\.style\.setProperty\('--kt4-contact-list-tags-left', safeLeft \+ 'px'\)/);
  assert.match(renderTagSnippet, /hideConversationTitleForTagRow\(conversationRow\)/);
  assert.match(renderTagSnippet, /hideConversationLastMessagePrefixForTagRow\(conversationRow\)/);
  assert.match(renderTagSnippet, /restoreConversationLastMessagePrefixForTagRow\(conversationRow\)/);
  assert.doesNotMatch(renderTagSnippet, /setProperty\('--kt4-contact-list-row-height'/);
  assert.match(renderTagSnippet, /const conversationScroller = null;/);
  assert.match(source, /function resolveConversationTagSafeLeft\(row, host\)/);
  assert.match(source, /function resolveVisibleElementRightOffset\(row, selectors\)/);
  assert.match(source, /const fallbackLeft = 68;/);
  assert.match(source, /const minLeft = 68;/);
  assert.match(source, /Math\.max\(avatarRight \+ 2, minLeft\)/);
  const safeLeftStart = source.indexOf('function resolveConversationTagSafeLeft(row, host)');
  const safeLeftEnd = source.indexOf('function resolveConversationTagSafeTop(row)', safeLeftStart);
  assert.notEqual(safeLeftStart, -1);
  assert.notEqual(safeLeftEnd, -1);
  const safeLeftSnippet = source.slice(safeLeftStart, safeLeftEnd);
  assert.doesNotMatch(safeLeftSnippet, /findConversationTitleNode\(row\)/);
  assert.match(source, /function resolveConversationTagSafeTop\(row\) \{\s*return 4;/);
  assert.match(source, /function hideConversationTitleForTagRow\(row\)/);
  assert.match(source, /function hideConversationLastMessagePrefixForTagRow\(row\)/);
  assert.match(source, /function restoreConversationLastMessagePrefixForTagRow\(row\)/);
  assert.match(source, /\.ListItem-button\[href\] \.last-message \.sender-name/);
  assert.match(source, /\.ListItem-button\[href\] \.last-message \.colon/);
  assert.match(source, /kt4LastMessagePrefixHiddenForTags = 'true'/);
  assert.match(source, /kt4TitleRole = 'customer-name'/);
  assert.match(source, /data-kt4-title-role="customer-name"/);
  assert.match(source, /kt4HiddenConversationTitle/);
  assert.doesNotMatch(source, /resolveVisibleElementRightOffset\(row, \[\s*'img',\s*'canvas'/);
  const tagStyleStart = source.indexOf('.kt4-telegram-conversation-tags {');
  const tagStyleEnd = source.indexOf('.kt4-telegram-native-chat-tag-row > .kt4-telegram-conversation-tags,');
  assert.notEqual(tagStyleStart, -1);
  assert.notEqual(tagStyleEnd, -1);
  const tagStyle = source.slice(tagStyleStart, tagStyleEnd);
  assert.match(tagStyle, /position:\s*absolute !important;/);
  assert.match(tagStyle, /left:\s*var\(--kt4-contact-list-tags-left, 68px\);/);
  assert.match(tagStyle, /flex-wrap:\s*wrap;/);
  assert.match(tagStyle, /pointer-events:\s*none;/);
  assert.doesNotMatch(source, /\.kt4-telegram-conversation-decoration-row \{\s*position:/);
  assert.match(source, /\.kt4-telegram-conversation-decoration-layer \{[\s\S]*inset:\s*0 !important;/);
  assert.match(source, /\.kt4-telegram-conversation-tag-layer \{[\s\S]*right:\s*var\(--kt4-contact-list-tags-right, 54px\) !important;/);
  assert.match(source, /\.kt4-telegram-native-chat-tag \{[\s\S]*height:\s*18px !important;/);
  assert.match(source, /\.kt4-telegram-native-chat-tag \{[\s\S]*font-size:\s*12px !important;/);
  assert.match(source, /\.kt4-telegram-conversation-tag-chip \{[\s\S]*border-radius:\s*4px;/);
  const nativeChatTagStyleStart = source.indexOf('.kt4-telegram-native-chat-tag {');
  const nativeChatTagStyleEnd = source.indexOf('.kt4-telegram-conversation-tags-scroll {', nativeChatTagStyleStart);
  assert.notEqual(nativeChatTagStyleStart, -1);
  assert.notEqual(nativeChatTagStyleEnd, -1);
  const nativeChatTagStyle = source.slice(nativeChatTagStyleStart, nativeChatTagStyleEnd);
  assert.match(nativeChatTagStyle, /max-width:\s*none;/);
  assert.match(nativeChatTagStyle, /overflow:\s*visible;/);
  assert.doesNotMatch(nativeChatTagStyle, /max-width:\s*84px/);
  assert.doesNotMatch(nativeChatTagStyle, /text-overflow:\s*ellipsis/);
  const conversationChipStyleStart = source.indexOf('.kt4-telegram-conversation-tag-chip {');
  const conversationChipStyleEnd = source.indexOf('.kt4-telegram-conversation-tag-chip--overflow {', conversationChipStyleStart);
  assert.notEqual(conversationChipStyleStart, -1);
  assert.notEqual(conversationChipStyleEnd, -1);
  const conversationChipStyle = source.slice(conversationChipStyleStart, conversationChipStyleEnd);
  assert.match(conversationChipStyle, /max-width:\s*none;/);
  assert.match(conversationChipStyle, /overflow:\s*visible;/);
  assert.doesNotMatch(conversationChipStyle, /max-width:\s*84px/);
  assert.doesNotMatch(conversationChipStyle, /text-overflow:\s*ellipsis/);
  const headerChipStyleStart = source.indexOf('.kt4-telegram-header-tags .kt4-telegram-conversation-tag-chip {');
  const headerChipStyleEnd = source.indexOf('.kt4-telegram-header-tags .kt4-telegram-conversation-tag-chip:hover', headerChipStyleStart);
  assert.notEqual(headerChipStyleStart, -1);
  assert.notEqual(headerChipStyleEnd, -1);
  const headerChipStyle = source.slice(headerChipStyleStart, headerChipStyleEnd);
  assert.match(headerChipStyle, /max-width:\s*none;/);
  assert.doesNotMatch(headerChipStyle, /max-width:\s*168px/);
  assert.doesNotMatch(source, /\.ListItem\.Chat\.kt4-telegram-conversation-tag-row\s*\{\s*position:\s*relative !important;/);
  assert.doesNotMatch(source, /\.ListItem\.Chat \.kt4-telegram-tag-host[\s\S]*display:\s*flex !important;/);
  assert.match(source, /\.kt4-telegram-conversation-tag-layer \{[\s\S]*left:\s*var\(--kt4-contact-list-tags-left, 68px\) !important;/);
  assert.doesNotMatch(source, /\.kt4-telegram-tag-host > \.subtitle[\s\S]*display:\s*block !important;/);
  assert.match(source, /\.kt4-telegram-header-host\.kt4-telegram-tag-host[\s\S]*display:\s*flex !important;/);
  assert.match(source, /\.kt4-telegram-header-host > \.subtitle[\s\S]*display:\s*block !important;/);
  assert.match(source, /setElementDatasetValue\(strip, 'kt4Owned', 'true'\)/);
  assert.match(source, /setElementDatasetValue\(strip, 'kt4Owned', 'true'\)/);
  assert.match(source, /setElementDatasetValue\(tooltip, 'kt4Owned', 'true'\)/);
  assert.match(source, /setElementDatasetValue\(tooltip, 'kt4Owned', 'true'\)/);
});

test('telegram contact profile decoration patches avoid protective high frequency repaint loops', () => {
  const source = fs.readFileSync(path.join(__dirname, '../src/local-plugin-artifacts.ts'), 'utf8');
  const rootStart = source.indexOf('function resolveTelegramConversationListObserverRoot(hintNodes)');
  const observerStart = source.indexOf('function observeTelegramConversationListChildListForPatch(hintNodes, renderPatch)');
  const cacheStart = source.indexOf('function cacheConversationDecorations(decorations)');
  const patchStart = source.indexOf('function applyContactProfileConversationListDecorationPatch(payload)');
  const feedbackStart = source.indexOf('let conversationDecorationFeedbackMessageTimer = 0');
  const fallbackStart = source.indexOf('function applyContactProfileConversationListDecorationDomFallback(payload)');
  const applyExportStart = source.indexOf('window.__kt4ApplyContactProfileConversationListDecoration = (payload) => {');
  assert.notEqual(rootStart, -1);
  assert.notEqual(observerStart, -1);
  assert.notEqual(cacheStart, -1);
  assert.notEqual(patchStart, -1);
  assert.notEqual(feedbackStart, -1);
  assert.notEqual(fallbackStart, -1);
  assert.notEqual(applyExportStart, -1);

  const rootSnippet = source.slice(rootStart, observerStart);
  const observerSnippet = source.slice(observerStart, cacheStart);
  const patchSnippet = source.slice(patchStart, feedbackStart);
  const fallbackSnippet = source.slice(fallbackStart, applyExportStart);

  assert.match(rootSnippet, /'#LeftColumn-main \.chat-list'/);
  assert.match(rootSnippet, /candidate === document\.body/);
  assert.match(observerSnippet, /observer\.observe\(root, \{\s*childList: true,\s*subtree: true\s*\}\)/);
  assert.match(observerSnippet, /window\.setTimeout\(\(\) => observer\.disconnect\(\), 1200\)/);
  assert.doesNotMatch(observerSnippet, /observer\.observe\(document\.body/);
  assert.doesNotMatch(observerSnippet, /characterData/);

  assert.match(patchSnippet, /\[120, 600\]\.forEach\(\(delayMs\) => \{/);
  assert.match(patchSnippet, /observeTelegramConversationListChildListForPatch\(\s*collectTitleMatchedVisibleRows\(\),\s*renderProtectedDecorationPatch\s*\)/);
  assert.doesNotMatch(patchSnippet, /setInterval/);
  assert.doesNotMatch(patchSnippet, /observer\.observe\(document\.body/);
  assert.doesNotMatch(patchSnippet, /characterData/);

  assert.match(fallbackSnippet, /\[120, 600\]\.forEach\(\(delayMs\) => \{/);
  assert.match(fallbackSnippet, /observeTelegramConversationListChildListForPatch\(rows, applyDeferredPatch\)/);
  assert.doesNotMatch(fallbackSnippet, /setInterval/);
  assert.doesNotMatch(fallbackSnippet, /requestAnimationFrame\(rerenderFrame\)/);
  assert.doesNotMatch(fallbackSnippet, /observer\.observe\(document\.body/);
  assert.doesNotMatch(fallbackSnippet, /characterData/);
});

test('telegram list edit button hover visibility keeps layout geometry stable', () => {
  const source = fs.readFileSync(path.join(__dirname, '../src/local-plugin-artifacts.ts'), 'utf8');
  const inlineStyleStart = source.indexOf('.ListItem.Chat .kt4-telegram-conversation-edit-button {');
  const inlineRevealStyleStart = source.indexOf(
    '.ListItem.Chat.kt4-telegram-conversation-edit-row:hover .kt4-telegram-conversation-edit-button'
  );
  const inlineHoverStyleStart = source.indexOf(
    '.ListItem.Chat.kt4-telegram-conversation-edit-row .kt4-telegram-conversation-edit-button:hover'
  );
  const overlayStyleStart = source.indexOf('.kt4-telegram-conversation-edit-overlay-root {');
  const revealStyleStart = source.indexOf(
    '.kt4-telegram-conversation-edit-overlay-root.is-visible'
  );
  const buttonStyleStart = source.indexOf('.kt4-telegram-conversation-edit-overlay-root .kt4-telegram-conversation-edit-button {');
  const buttonHoverStart = source.indexOf('.kt4-telegram-conversation-edit-overlay-root .kt4-telegram-conversation-edit-button:hover {');
  const buttonFocusStart = source.indexOf('.kt4-telegram-conversation-edit-overlay-root .kt4-telegram-conversation-edit-button:focus-visible {');

  assert.notEqual(inlineStyleStart, -1);
  assert.notEqual(inlineRevealStyleStart, -1);
  assert.notEqual(inlineHoverStyleStart, -1);
  assert.notEqual(overlayStyleStart, -1);
  assert.notEqual(revealStyleStart, -1);
  assert.notEqual(buttonStyleStart, -1);
  assert.notEqual(buttonHoverStart, -1);
  assert.notEqual(buttonFocusStart, -1);

  const inlineStyle = source.slice(inlineStyleStart, inlineRevealStyleStart);
  const inlineRevealStyle = source.slice(inlineRevealStyleStart, inlineHoverStyleStart);
  const overlayStyle = source.slice(overlayStyleStart, revealStyleStart);
  const revealStyle = source.slice(revealStyleStart, buttonStyleStart);
  const buttonStyle = source.slice(buttonStyleStart, buttonHoverStart);
  const buttonHoverStyle = source.slice(buttonHoverStart, buttonFocusStart);

  assert.match(source, /function ensureConversationEditButtonOverlay\(\) \{/);
  assert.match(source, /document\.body\.appendChild\(root\)/);
  assert.match(source, /document\.addEventListener\('pointermove'/);
  assert.match(source, /let conversationEditButtonHoveredRow = null;/);
  assert.match(source, /function clearConversationEditButtonHoveredRow\(\)/);
  assert.match(source, /function setConversationEditButtonHoveredRow\(rowHost\)/);
  assert.match(source, /function resolveInlineConversationEditButtonHoverRow\(node\)/);
  assert.match(source, /document\.elementFromPoint\(event\.clientX, event\.clientY\)/);
  assert.match(source, /setConversationEditButtonHoveredRow\(inlineHoverRow\)/);
  assert.match(source, /clearConversationEditButtonHoveredRow\(\)/);
  assert.match(source, /document\.addEventListener\('pointerleave'/);
  assert.match(source, /document\.documentElement\.contains\(event\.relatedTarget\)/);
  assert.match(source, /removeConversationEditButton\(rowHost\)/);
  assert.doesNotMatch(source, /rowHost\.appendChild\(mount\)/);
  assert.match(overlayStyle, /position:\s*fixed !important;/);
  assert.match(overlayStyle, /width:\s*44px;/);
  assert.match(overlayStyle, /pointer-events:\s*none;/);
  assert.match(buttonStyle, /position:\s*relative;/);
  assert.match(buttonStyle, /width:\s*44px;/);
  assert.match(buttonStyle, /flex:\s*0 0 44px;/);
  assert.match(buttonStyle, /visibility:\s*inherit;/);
  assert.match(buttonStyle, /pointer-events:\s*inherit;/);
  assert.match(buttonStyle, /border:\s*1px solid #F5C77E/);
  assert.match(buttonStyle, /background:\s*rgba\(245, 199, 126, 0\.34\)/);
  assert.match(buttonStyle, /color:\s*#6B4200/);
  assert.match(buttonStyle, /font-weight:\s*600;/);
  assert.match(inlineStyle, /width:\s*0;/);
  assert.match(inlineStyle, /visibility:\s*hidden;/);
  assert.match(inlineStyle, /pointer-events:\s*none;/);
  assert.match(inlineStyle, /flex:\s*0 0 0;/);
  assert.match(inlineRevealStyle, /width:\s*38px;/);
  assert.match(inlineRevealStyle, /margin-left:\s*6px;/);
  assert.match(inlineRevealStyle, /border-color:\s*#F5C77E;/);
  assert.match(inlineRevealStyle, /background:\s*rgba\(245, 199, 126, 0\.34\);/);
  assert.match(inlineRevealStyle, /color:\s*#6B4200;/);
  assert.match(inlineRevealStyle, /pointer-events:\s*auto;/);
  assert.match(inlineRevealStyle, /flex-basis:\s*38px;/);
  assert.match(revealStyle, /opacity:\s*1;/);
  assert.match(revealStyle, /visibility:\s*visible;/);
  assert.doesNotMatch(
    revealStyle,
    /\b(?:width|min-width|max-width|height|margin|margin-left|padding|flex|right|top|transform):/
  );
  assert.match(source, /\.ListItem\.Chat\.kt4-telegram-conversation-edit-row:hover \.kt4-telegram-conversation-edit-button/);
  assert.match(source, /\.ListItem\.Chat\.kt4-telegram-conversation-edit-row-hover \.kt4-telegram-conversation-edit-button/);
  assert.doesNotMatch(source, /\.ListItem\.Chat\.kt4-telegram-conversation-edit-row\.selected \.kt4-telegram-conversation-edit-button/);
  assert.doesNotMatch(source, /\.ListItem\.Chat\.kt4-telegram-conversation-edit-row\.selected-forum \.kt4-telegram-conversation-edit-button/);
  assert.doesNotMatch(source, /\.ListItem\.Chat\.kt4-telegram-conversation-edit-row\[aria-selected="true"\] \.kt4-telegram-conversation-edit-button/);
  assert.match(source, /\.ListItem\.Chat\.kt4-telegram-conversation-edit-row \.kt4-telegram-conversation-edit-button:hover/);
  assert.match(buttonHoverStyle, /background:\s*#F5C77E/);
  assert.match(buttonHoverStyle, /color:\s*#201403/);
});

test('local whatsapp runtime avoids quoted composer preview overlap and aligns width', () => {
  const source = fs.readFileSync(path.join(__dirname, '../src/local-plugin-artifacts.ts'), 'utf8');
  const finderStart = source.indexOf('function findWhatsAppComposerQuotedMessage(footer) {');
  const anchorStart = source.indexOf('function findWhatsAppComposerQuoteLayoutAnchor(quote, footer) {');
  const inputAnchorStart = source.indexOf('function findWhatsAppComposerInputLayoutAnchor(footer) {');
  const quotePanelAlignStart = source.indexOf('function clearWhatsAppComposerQuotePanelAlignment(scope) {');
  const messageListAvoidanceStart = source.indexOf('function clearWhatsAppComposerOverlayMessageListAvoidance(scope) {');
  const resolverStart = source.indexOf('function resolveWhatsAppComposerOverlayAvoidanceState(shell, footer) {');
  const syncStart = source.indexOf('function syncWhatsAppComposerOverlayAvoidance(shell, footer, reason) {');
  const overflowStart = source.indexOf('function syncWhatsAppTranslationPreviewToolbarOverflow(shell) {');
  const ensureStart = source.indexOf('function ensureWhatsAppTranslationPreviewShell(footer, options) {');
  const augmentationStart = source.indexOf('function ensureWhatsAppComposerAugmentation(reason) {');
  const messageStart = source.indexOf('function setWhatsAppTranslationPreviewMessage(shell, text, options) {');
  assert.notEqual(finderStart, -1);
  assert.notEqual(anchorStart, -1);
  assert.notEqual(inputAnchorStart, -1);
  assert.notEqual(quotePanelAlignStart, -1);
  assert.notEqual(messageListAvoidanceStart, -1);
  assert.notEqual(resolverStart, -1);
  assert.notEqual(syncStart, -1);
  assert.notEqual(overflowStart, -1);
  assert.notEqual(ensureStart, -1);
  assert.notEqual(augmentationStart, -1);
  assert.notEqual(messageStart, -1);

  const finderSnippet = source.slice(finderStart, finderStart + 2400);
  const anchorSnippet = source.slice(anchorStart, anchorStart + 3200);
  const inputAnchorSnippet = source.slice(inputAnchorStart, inputAnchorStart + 4200);
  const quotePanelAlignSnippet = source.slice(quotePanelAlignStart, quotePanelAlignStart + 7600);
  const messageListAvoidanceSnippet = source.slice(messageListAvoidanceStart, messageListAvoidanceStart + 9800);
  const resolverSnippet = source.slice(resolverStart, resolverStart + 9000);
  const syncSnippet = source.slice(syncStart, overflowStart);
  const overflowSnippet = source.slice(overflowStart, overflowStart + 7200);
  const ensureSnippet = source.slice(ensureStart, ensureStart + 16000);
  const augmentationSnippet = source.slice(augmentationStart, augmentationStart + 3600);
  const messageSnippet = source.slice(messageStart, messageStart + 3600);

  assert.match(finderSnippet, /\[data-testid\*="quoted" i\]/);
  assert.match(finderSnippet, /\[aria-label="引用的消息"\]/);
  assert.match(finderSnippet, /node\.closest\('\.kt4-whatsapp-translation-preview-shell, \.kt4-whatsapp-managed-composer-shell'\)/);
  assert.match(finderSnippet, /candidates\.sort\(\(left, right\) => right\.area - left\.area\)/);
  assert.match(anchorSnippet, /quote\.closest\('\[data-testid="popup_panel"\], \[data-testid\*="popup" i\]'\)/);
  assert.match(anchorSnippet, /const popupPanelLayoutShell = popupPanel\.parentElement\?\.parentElement\?\.parentElement/);
  assert.match(anchorSnippet, /isUsableAnchor\(popupPanelLayoutShell, \{ coverQuote: false \}\)/);
  assert.match(anchorSnippet, /isUsableAnchor\(popupPanel, \{ coverQuote: false \}\)/);
  assert.match(anchorSnippet, /style\.backgroundColor !== 'rgba\(0, 0, 0, 0\)'/);
  assert.match(anchorSnippet, /style\.borderRadius !== '0px'/);
  assert.match(inputAnchorSnippet, /const nativeInput = footer\.querySelector/);
  assert.match(inputAnchorSnippet, /\[data-testid="conversation-compose-box-input"\]/);
  assert.match(inputAnchorSnippet, /\[role="textbox"\]\[contenteditable="true"\]/);
  assert.match(inputAnchorSnippet, /function findWhatsAppComposerInputLayoutAnchor/);
  assert.match(inputAnchorSnippet, /isComposerVisualSurface/);
  assert.match(inputAnchorSnippet, /\[data-testid="compose-box"\]/);
  assert.match(inputAnchorSnippet, /visualSurfaceCandidates\.sort/);
  assert.match(inputAnchorSnippet, /nativeInputRect\.width \+ 48/);
  assert.match(inputAnchorSnippet, /\.kt4-whatsapp-managed-composer-shell/);
  assert.match(quotePanelAlignSnippet, /function readWhatsAppComposerQuotePanelAlignment/);
  assert.match(quotePanelAlignSnippet, /function setWhatsAppComposerQuotePanelStyle/);
  assert.match(quotePanelAlignSnippet, /data-kt4-whatsapp-native-quote-align/);
  assert.match(quotePanelAlignSnippet, /--kt4-whatsapp-quote-align-offset-left/);
  assert.match(quotePanelAlignSnippet, /--kt4-whatsapp-quote-align-width/);
  assert.match(quotePanelAlignSnippet, /--kt4-whatsapp-quote-close-reserve/);
  assert.match(quotePanelAlignSnippet, /findWhatsAppComposerQuoteLayoutAnchor\(quote, footer\) \|\| quote/);
  assert.match(quotePanelAlignSnippet, /const auxPanelAnchor = findWhatsAppComposerAuxiliaryPanelAnchor\(footer, inputNode, quote\)/);
  assert.match(quotePanelAlignSnippet, /const alignAnchor = resolveWhatsAppComposerQuoteAlignmentAnchor\(quoteAnchor, auxPanelAnchor\)/);
  assert.match(source, /function findWhatsAppComposerLinkPreviewLayoutAnchor\(footer\)/);
  assert.match(source, /function findWhatsAppComposerCommonAuxiliaryStackAnchor\(footer, firstNode, secondNode, inputNode\)/);
  assert.match(source, /const stackAnchor = findWhatsAppComposerCommonAuxiliaryStackAnchor\(footer, quoteAnchor, linkPreviewAnchor, inputNode\)/);
  assert.match(source, /function resolveWhatsAppComposerQuoteAlignmentAnchor\(quoteAnchor, auxPanelAnchor\)/);
  assert.match(source, /auxPanelAnchor instanceof HTMLElement && auxPanelAnchor\.contains\(quoteAnchor\)/);
  assert.match(source, /function resolveWhatsAppComposerQuoteAlignmentBaseRect\(alignAnchor, footer, fallbackRect\)/);
  assert.match(source, /const offsetParent = alignAnchor\.offsetParent/);
  assert.match(source, /const parent = alignAnchor\.parentElement/);
  assert.match(source, /function resolveWhatsAppComposerPreviewMinimumTop\(\)/);
  assert.match(source, /const WHATSAPP_COMPOSER_PREVIEW_AUX_STACK_GAP_PX = 0/);
  assert.match(source, /data-kt4-whatsapp-native-quote-align-stack/);
  assert.match(source, /stack: quoteAnchor instanceof HTMLElement && alignAnchor !== quoteAnchor && alignAnchor\.contains\(quoteAnchor\)/);
  assert.match(source, /const maxVisualHeight = Math\.max\(88, Math\.min\(260, inputRect\.height \+ 56\)\)/);
  assert.match(source, /rect\.height <= maxVisualHeight/);
  assert.match(messageListAvoidanceSnippet, /function findWhatsAppComposerOverlayMessageScroller\(\)/);
  assert.match(messageListAvoidanceSnippet, /function resolveWhatsAppComposerOverlayVisibleMessageBounds\(scroller\)/);
  assert.match(messageListAvoidanceSnippet, /\[data-testid="conversation-panel-messages"\]/);
  assert.match(messageListAvoidanceSnippet, /\[data-testid="msg-container"\]/);
  assert.match(messageListAvoidanceSnippet, /\[data-testid\^="conv-msg-"\]/);
  assert.match(messageListAvoidanceSnippet, /data-kt4-whatsapp-composer-overlay-avoidance/);
  assert.match(messageListAvoidanceSnippet, /scroll-padding-bottom/);
  assert.match(messageListAvoidanceSnippet, /--kt4-whatsapp-message-list-overlay-reserve/);
  assert.match(messageListAvoidanceSnippet, /keepPinnedToBottom/);
  assert.match(messageListAvoidanceSnippet, /const visibleMessageBounds = resolveWhatsAppComposerOverlayVisibleMessageBounds\(scroller\)/);
  assert.match(messageListAvoidanceSnippet, /const effectiveMessageBottom = Math\.max/);
  assert.match(messageListAvoidanceSnippet, /overlayTop < effectiveMessageBottom/);
  assert.match(messageListAvoidanceSnippet, /Math\.ceil\(effectiveMessageBottom - overlayTop \+ 12\)/);
  assert.match(source, /scroller\.scrollTop = scroller\.scrollHeight/);
  assert.match(source, /function measureWhatsAppComposerQuoteCloseReserve\(footer, quote\) \{/);
  assert.match(source, /findWhatsAppComposerQuoteCancelButton\(footer, quote\)/);
  assert.match(resolverSnippet, /const quote = findWhatsAppComposerQuotedMessage\(footer\)/);
  assert.doesNotMatch(resolverSnippet, /clearWhatsAppComposerQuotePanelAlignment\(footer\)/);
  assert.match(resolverSnippet, /const alignAnchor = resolveWhatsAppComposerQuoteAlignmentAnchor\(quoteAnchor, auxPanelAnchor\)/);
  assert.match(resolverSnippet, /const appliedQuotePanelAlignment = alignAnchor instanceof HTMLElement \? readWhatsAppComposerQuotePanelAlignment\(alignAnchor\) : \{ offsetLeft: 0, width: 0, closeReserve: 0 \}/);
  assert.match(resolverSnippet, /const quoteAnchor = quote instanceof HTMLElement \? \(findWhatsAppComposerQuoteLayoutAnchor\(quote, footer\) \|\| quote\) : null/);
  assert.match(resolverSnippet, /const inputNode = findWhatsAppTranslationPreviewInputNode\(footer\)/);
  assert.match(source, /function resolveWhatsAppComposerAuxiliaryPanelLayoutAnchor\(node, footer\) \{/);
  assert.match(source, /node\.closest\('\[data-testid="compose-box-link-preview"\]'\)/);
  assert.match(source, /resolveWhatsAppComposerAuxiliaryPanelLayoutAnchor\(candidates\[0\]\.node, footer\)/);
  assert.match(resolverSnippet, /const visualAnchor = resolveWhatsAppComposerInputVisualAnchor\(inputNode, footer\)/);
  assert.match(resolverSnippet, /const fallbackInputAnchor = visualAnchor\.node instanceof HTMLElement \? null : findWhatsAppComposerInputLayoutAnchor\(footer\)/);
  assert.match(resolverSnippet, /const inputAnchorKind = visualAnchor\.node instanceof HTMLElement \? visualAnchor\.kind : \(fallbackInputAnchor instanceof HTMLElement \? 'fallback' : 'missing'\)/);
  assert.match(resolverSnippet, /const auxPanelAnchor = findWhatsAppComposerAuxiliaryPanelAnchor\(footer, inputNode, quote\)/);
  assert.match(resolverSnippet, /const auxPanelKind = inferWhatsAppComposerAuxiliaryPanelKind\(auxPanelAnchor, quote\)/);
  assert.match(resolverSnippet, /const laneRect = chooseWhatsAppComposerLaneRect\(inputAnchorRect, auxPanelRect, footerRect\)/);
  assert.match(resolverSnippet, /const panelOffsetTop = getWhatsAppComposerLayoutPanelOffset\(shell, panel\)/);
  assert.match(resolverSnippet, /const desiredPreviewHeight = Number\.parseFloat\(shell\.dataset\.kt4PreviewComposerHeight \|\| ''\)/);
  assert.match(resolverSnippet, /Number\.isFinite\(desiredPreviewHeight\) && desiredPreviewHeight > 0 \? desiredPreviewHeight : 0/);
  assert.match(resolverSnippet, /state: 'input-active'/);
  assert.match(resolverSnippet, /const safeTop = layoutTop - shellHeight - panelOffsetTop/);
  assert.match(resolverSnippet, /const layoutRect = laneRect \|\| inputAnchorRect \|\| auxPanelRect \|\| anchorRect/);
  assert.match(resolverSnippet, /const layoutLeft = Math\.round\(layoutRect\.left - footerRect\.left\)/);
  assert.match(resolverSnippet, /const alignmentBaseRect = alignAnchor instanceof HTMLElement/);
  assert.match(resolverSnippet, /resolveWhatsAppComposerQuoteAlignmentBaseRect\(alignAnchor, footer, anchorRect\)/);
  assert.match(resolverSnippet, /const alignmentBaseLeft = alignmentBaseRect/);
  assert.match(resolverSnippet, /const auxTopSource = auxPanelRect \|\| anchorRect \|\| layoutRect/);
  assert.match(resolverSnippet, /const safeWidth = Math\.max\(180, Math\.min\(layoutWidth/);
  assert.match(resolverSnippet, /const quoteAlignLeft = Math\.max\(0, Math\.min\(layoutLeft/);
  assert.match(resolverSnippet, /const quoteAlignWidth = Math\.max\(180, Math\.min\(layoutWidth/);
  assert.match(resolverSnippet, /const quotePanelOffsetLeft = Math\.max\(/);
  assert.doesNotMatch(resolverSnippet, /const quotePanelOffsetLeft = quoteAlignLeft - anchorLeft/);
  assert.match(resolverSnippet, /const availablePreviewHeight = Math\.floor\(auxTopAbsolute - WHATSAPP_COMPOSER_PREVIEW_AUX_STACK_GAP_PX - previewMinimumTop\)/);
  assert.match(resolverSnippet, /const resolvedShellHeight = Math\.max\(48, Math\.min\(shellHeight, availablePreviewHeight\)\)/);
  assert.match(resolverSnippet, /const safeTop = auxTop - WHATSAPP_COMPOSER_PREVIEW_AUX_STACK_GAP_PX - resolvedShellHeight - panelOffsetTop/);
  assert.doesNotMatch(resolverSnippet, /auxTopAbsolute - 10 - previewMinimumTop/);
  assert.doesNotMatch(resolverSnippet, /auxTop - 10 - resolvedShellHeight - panelOffsetTop/);
  assert.doesNotMatch(resolverSnippet, /safeTop < -260/);
  assert.match(resolverSnippet, /quotePanelAlign: alignAnchor instanceof HTMLElement \? \{/);
  assert.match(resolverSnippet, /offsetLeft: quotePanelOffsetLeft/);
  assert.match(resolverSnippet, /width: quoteAlignWidth/);
  assert.match(resolverSnippet, /closeReserve: quoteCloseReserve/);
  assert.match(resolverSnippet, /baseLeft: alignmentBaseLeft/);
  assert.match(resolverSnippet, /anchorRect: anchorSnapshot/);
  assert.match(resolverSnippet, /alignmentBaseRect: alignmentBaseSnapshot/);
  assert.match(resolverSnippet, /appliedQuotePanelAlignment/);
  assert.match(resolverSnippet, /quoteCloseReserve/);
  assert.match(resolverSnippet, /inputAnchorRect: inputAnchorSnapshot/);
  assert.match(resolverSnippet, /auxPanelRect: auxPanelSnapshot/);
  assert.match(resolverSnippet, /composeLaneRect: composeLaneSnapshot/);
  assert.match(resolverSnippet, /previewInset: 0/);
  assert.doesNotMatch(resolverSnippet, /WHATSAPP_TRANSLATION_PREVIEW_INLINE_INSET/);
  assert.doesNotMatch(resolverSnippet, /panelInset/);
  assert.doesNotMatch(resolverSnippet, /panelLayoutLeft/);
  assert.doesNotMatch(resolverSnippet, /panelLayoutWidth/);
  assert.match(resolverSnippet, /state: 'quote-active-compact'/);
  assert.match(syncSnippet, /data-kt4-whatsapp-composer-avoidance/);
  assert.match(syncSnippet, /--kt4-whatsapp-composer-avoidance-left/);
  assert.match(syncSnippet, /--kt4-whatsapp-composer-avoidance-top/);
  assert.match(syncSnippet, /--kt4-whatsapp-composer-avoidance-width/);
  assert.match(syncSnippet, /--kt4-whatsapp-translation-preview-left/);
  assert.match(syncSnippet, /--kt4-whatsapp-translation-preview-top/);
  assert.match(syncSnippet, /--kt4-whatsapp-translation-preview-width/);
  assert.match(syncSnippet, /--kt4-whatsapp-translation-preview-height/);
  assert.match(syncSnippet, /portalHeight/);
  assert.match(syncSnippet, /const connectedComposerSurface = nativeFloatingPanelAvoidance && nativeFloatingPanelAvoidance\.active/);
  assert.match(syncSnippet, /clearWhatsAppComposerConnectedInputSurface\(document\)/);
  assert.match(syncSnippet, /: syncWhatsAppComposerConnectedInputSurface\(shell, footer, mode\)/);
  assert.match(syncSnippet, /const messageListAvoidance = nativeFloatingPanelAvoidance && nativeFloatingPanelAvoidance\.active/);
  assert.match(syncSnippet, /clearWhatsAppComposerOverlayMessageListAvoidance\(document\)/);
  assert.match(syncSnippet, /: syncWhatsAppComposerOverlayMessageListAvoidance\(shell, state, mode\)/);
  assert.match(syncSnippet, /let diagnosticState = state/);
  assert.match(syncSnippet, /const alignedNode = footer\.querySelector\('\[data-kt4-whatsapp-native-quote-align="true"\]'\)/);
  assert.match(syncSnippet, /appliedQuotePanelAlignment: readWhatsAppComposerQuotePanelAlignment\(alignedNode\)/);
  assert.match(syncSnippet, /appliedQuotePanelRect: snapshotWhatsAppLayoutRect\(alignedNode\.getBoundingClientRect\(\)\)/);
  assert.match(syncSnippet, /\.\.\.diagnosticState/);
  assert.match(syncSnippet, /messageListAvoidance/);
  assert.doesNotMatch(syncSnippet, /WHATSAPP_TRANSLATION_PREVIEW_INLINE_INSET/);
  assert.doesNotMatch(syncSnippet, /inputRect\.top/);
  assert.match(syncSnippet, /portalLeft = Math\.round\(footerRect\.left \+ \(Number\(state\.left\) \|\| 0\)\)/);
  assert.match(syncSnippet, /portalTop = Math\.round\(footerRect\.top \+ \(Number\(state\.top\) \|\| 0\)\)/);
  assert.match(syncSnippet, /portalWidth = Math\.max\(180, Math\.round\(Number\(state\.width\) \|\| portalWidth\)\)/);
  assert.match(source, /function resolveWhatsAppComposerInputVisualAnchor\(inputNode, footer\)/);
  assert.match(source, /function findWhatsAppComposerInputVisualPanel\(inputNode, footer\)/);
  assert.match(source, /function findWhatsAppComposerAuxiliaryPanelAnchor\(footer, inputNode, quote\)/);
  assert.match(source, /function chooseWhatsAppComposerLaneRect\(inputAnchorRect, auxPanelRect, footerRect\)/);
  assert.match(syncSnippet, /mode === 'quote-active' \|\| mode === 'input-active'/);
  assert.match(syncSnippet, /syncWhatsAppComposerQuotePanelAlignment\(footer, state, mode\)/);
  assert.match(syncSnippet, /clearWhatsAppComposerQuotePanelAlignment\(footer\)/);
  assert.match(syncSnippet, /document\.body\.dataset\.kt4WhatsappComposerAvoidance = mode/);
  assert.match(syncSnippet, /delete document\.body\.dataset\.kt4WhatsappComposerAvoidance/);
  assert.match(syncSnippet, /window\.__kt4WhatsAppComposerOverlayAvoidance/);
  assert.match(overflowSnippet, /data-kt4-whatsapp-quote-preview-avoidance/);
  assert.match(overflowSnippet, /control\.hidden = false/);
  assert.match(overflowSnippet, /trigger\.hidden = true/);
  assert.match(overflowSnippet, /menu\.hidden = true/);
  assert.match(overflowSnippet, /shell\.dataset\.kt4OverflowOpen = 'false'/);
  assert.match(overflowSnippet, /const primaryControls = \[/);
  assert.match(overflowSnippet, /const collapsePriority = \[/);
  assert.match(overflowSnippet, /const toolbarRightOffset = 8;/);
  assert.match(overflowSnippet, /const availableWidth = Math\.max\(0, shellWidth - toolbarRightOffset\)/);
  assert.match(overflowSnippet, /const measureWidth = \(node\) =>/);
  assert.match(overflowSnippet, /widthFor\(primaryControls, false\) > availableWidth/);
  assert.match(overflowSnippet, /widthFor\(primaryControls, true\) <= availableWidth/);
  assert.doesNotMatch(overflowSnippet, /const toolbarWidth/);
  assert.doesNotMatch(overflowSnippet, /Math\.min\(\s*shellWidth/);
  assert.doesNotMatch(overflowSnippet, /toolbar\.scrollWidth/);
  assert.doesNotMatch(overflowSnippet, /shell\.dataset\.kt4OverflowOpen ===/);
  assert.match(source, /\.kt4-whatsapp-translation-preview-toolbar \{[\s\S]*width: calc\(100% - 8px\);[\s\S]*justify-content: flex-end;[\s\S]*max-width: none;/);
  assert.match(source, /function findWhatsAppNativeComposerFloatingPanelAvoidance\(shell, footer\)/);
  assert.match(source, /\[data-testid="expressions-panel"\]/);
  assert.match(source, /doWhatsAppLayoutRectsOverlap\(rect, candidateRect, 4\)/);
  assert.match(source, /data-kt4-whatsapp-native-floating-panel-avoidance/);
  assert.match(source, /nativeFloatingPanelAvoidance/);
  assert.match(source, /native_floating_panel_avoidance/);
  assert.match(source, /composer_overlay_native_floating_panel_interaction/);
  assert.match(source, /\.kt4-actions\.kt4-whatsapp-translation-preview-shell\[data-kt4-whatsapp-native-floating-panel-avoidance="true"\] \{[\s\S]*visibility: hidden !important;[\s\S]*pointer-events: none !important;/);
  assert.match(source, /function buildWhatsAppComposerQuoteFingerprint\(context\)/);
  assert.match(source, /function isWhatsAppComposerSafeForPostSendQuoteCleanup\(inputNode, expectedContext\)/);
  assert.match(source, /function clearWhatsAppActiveComposeQuotedMessageState\(inputNode, expectedContext\)/);
  assert.match(source, /function dispatchWhatsAppNativeQuoteCancelActivation\(cancelButton\)/);
  assert.match(source, /clearWhatsAppComposerQuotePreview\(input\.inputNode, 'whatsapp_internal_sent', cleanupContext\)/);
  assert.match(source, /function markWhatsAppQuotedMessageAccentNode\(quote\)/);
  assert.match(source, /function scheduleWhatsAppComposerOverlayAvoidanceSync\(shell, footer, reason\)/);
  assert.match(source, /function ensureWhatsAppComposerOverlayAvoidanceObserver\(shell, footer\)/);
  assert.match(source, /new MutationObserver\(\(\) => \{/);
  assert.match(source, /new ResizeObserver\(\(\) => \{/);
  assert.match(source, /composer_overlay_resize/);
  assert.match(source, /composer_overlay_window_resize/);
  assert.match(source, /attributeFilter: \['class', 'data-testid', 'aria-label'\]/);
  assert.match(ensureSnippet, /ensureWhatsAppComposerOverlayAvoidanceObserver\(shell, footer\)/);
  assert.match(ensureSnippet, /syncWhatsAppComposerOverlayAvoidance\(shell, footer, 'ensure_preview_shell'\)/);
  assert.match(ensureSnippet, /ensure_preview_shell_layout/);
  assert.match(ensureSnippet, /requestAnimationFrame\(\(\) => resyncComposerOverlayAvoidance\(\)\)/);
  assert.match(ensureSnippet, /setTimeout\(resyncComposerOverlayAvoidance, 120\)/);
  assert.match(ensureSnippet, /const hydrateContext = !\(options && options\.hydrateContext === false\)/);
  assert.match(ensureSnippet, /if \(hydrateContext && \(!translationPreviewContext \|\| !translationPreviewContext\.targetLang\)\)/);
  assert.match(augmentationSnippet, /ensureWhatsAppTranslationPreviewShell\(footer, \{\s*hydrateContext: false\s*\}\)/);
  assert.match(augmentationSnippet, /bindWhatsAppTranslationPreviewInput\(previewInputNode\)/);
  assert.match(augmentationSnippet, /translationPreviewShellMountedAt/);
  assert.match(source, /function getWhatsAppComposerNodeFingerprint\(composer\)/);
  assert.match(source, /composer\.dataset\.kt4ComposerNodeId/);
  assert.match(source, /footer\.dataset\.kt4ComposerFooterId/);
  assert.match(source, /function markWhatsAppTranslationPreviewComposerWaiting\(reason\)/);
  assert.match(source, /ensureWhatsAppTranslationPreviewFooterLifecycle\('refresh_preview_shell'\)/);
  assert.match(source, /markWhatsAppTranslationPreviewComposerWaiting\(reason \|\| 'input_ready_retry'\)/);
  assert.match(source, /markWhatsAppTranslationPreviewComposerWaiting\('probe_composer_unavailable'\)/);
  assert.match(source, /scheduleWhatsAppTranslationPreviewComposerRetry\(reason \|\| 'composer_waiting'\)/);
  assert.match(source, /function ensureWhatsAppTranslationPreviewFooterLifecycle\(reason\)/);
  assert.match(source, /function armWhatsAppFooterOneShotObserver\(reason\)/);
  assert.match(source, /function disconnectWhatsAppFooterOneShotObserver\(reason\)/);
  assert.match(source, /function scheduleWhatsAppTranslationPreviewPostInjectCheck\(reason\)/);
  assert.match(source, /function scheduleWhatsAppTranslationPreviewWarmup\(reason\)/);
  assert.match(source, /function runWhatsAppTranslationPreviewWarmup\(reason\)/);
  assert.match(source, /function handleWhatsAppConversationSelectionIntent\(event\)/);
  assert.match(source, /window\.__kt4WhatsAppConversationRowClickHandlersInstalled/);
  assert.match(source, /window\.addEventListener\('mousedown', handleWhatsAppConversationSelectionIntent, true\)/);
  assert.doesNotMatch(source, /scheduleWhatsAppTranslationPreviewWarmup\('conversation_row_click'\)/);
  assert.match(source, /whatsAppFooterOneShotObserver\.observe\(main, \{\s*childList: true,\s*subtree: false\s*\}\)/);
  assert.match(source, /let whatsAppTranslationPreviewPostInjectCheckFingerprint = ''/);
  assert.match(source, /function getWhatsAppTranslationPreviewComposerReadyFingerprint\(\)/);
  assert.match(source, /whatsAppTranslationPreviewPostInjectCheckFingerprint === fingerprint/);
  assert.match(source, /if \(\(reason \|\| ''\) !== 'refresh_preview_shell'\) \{\s*scheduleWhatsAppTranslationPreviewRender\(0\);/);
  assert.match(source, /translationPreviewFooterObserverHitCount: Number\(whatsAppReceiveRuntimeDiagnostics\.translationPreviewFooterObserverHitCount \|\| 0\) \+ 1/);
  assert.match(source, /function shouldSkipWhatsAppTranslationPreviewWarmup\(reason\)/);
  assert.match(source, /function isWhatsAppTranslationPreviewHotPathReason\(reason\)/);
  assert.match(source, /function hasWhatsAppTranslationPreviewInputNode\(\)/);
  assert.match(source, /translationPreviewWarmupSkippedCount/);
  assert.doesNotMatch(source, /scheduleWhatsAppTranslationPreviewWarmup\('conversation_selection_mutation'\)/);
  assert.match(source, /scheduleWhatsAppTranslationPreviewWarmup\('session_snapshot'\)/);
  assert.match(source, /scheduleWhatsAppTranslationPreviewWarmup\('input_ready'\)/);
  assert.doesNotMatch(source, /ensureWhatsAppTranslationPreviewFooterLifecycle\('conversation_switch_settled'\)/);
  assert.doesNotMatch(source, /ensureWhatsAppTranslationPreviewFooterLifecycle\('session_snapshot'\)/);
  assert.match(source, /ensureWhatsAppTranslationPreviewFooterLifecycle\('input_ready'\)/);
  assert.match(source, /translationPreviewFooterObserverActive: true/);
  assert.match(source, /translationPreviewFooterObserverActive: false/);
  assert.match(source, /translationPreviewPostInjectCheckResult: ready \? 'ready' : 'repair'/);
  assert.match(source, /ensureWhatsAppTranslationPreviewFooterLifecycle\('post_inject_check_repair'\)/);
  assert.doesNotMatch(source, /ensureWhatsAppTranslationPreviewFooterLifecycle\(reason \|\| 'mutation_roots'\)/);
  assert.doesNotMatch(source, /function installWhatsAppComposerPreviewReactHook\(reason\)/);
  assert.doesNotMatch(source, /react_composer_hook/);
  assert.doesNotMatch(source, /dom_composer_hook/);
  assert.doesNotMatch(source, /function refreshWhatsAppComposerScopedObserver\(reason\)/);
  assert.match(source, /function isWhatsAppTranslationPreviewComposerShellReady\(\)/);
  assert.match(source, /translationPreviewBoundInput === inputNode/);
  assert.match(source, /function ensureWhatsAppComposerBootstrapObserver\(reason\)/);
  assert.match(source, /function handleWhatsAppComposerBootstrapMutation\(reason\)/);
  assert.match(source, /ensureWhatsAppComposerBootstrapObserver\('bootstrap'\)/);
  assert.match(source, /composerBootstrapObserverReady/);
  assert.doesNotMatch(source, /Node\.prototype\.appendChild/);
  assert.doesNotMatch(source, /Element\.prototype\.insertBefore/);
  assert.doesNotMatch(source, /else \{\s*unbindOutgoingSendInterception\(\);\s*clearWhatsAppTranslationPreviewShell\(\);\s*\}/);
  assert.doesNotMatch(source, /ensureWhatsAppTranslationPreviewFooterLifecycle\('session_snapshot'\)/);
  assert.match(source, /ensureWhatsAppTranslationPreviewFooterLifecycle\('input_ready'\)/);
  assert.doesNotMatch(source, /ensureWhatsAppTranslationPreviewFooterLifecycle\(reason \|\| 'mutation_roots'\)/);
  assert.match(messageSnippet, /syncWhatsAppComposerOverlayAvoidance\(shell, footer, 'preview_message'\)/);
  assert.match(source, /\.kt4-whatsapp-translation-preview-portal \{/);
  assert.match(source, /\.kt4-actions\.kt4-whatsapp-translation-preview-shell \{\n  position: fixed;/);
  assert.match(source, /\.kt4-actions\.kt4-whatsapp-translation-preview-shell\[data-kt4-whatsapp-composer-avoidance="quote-active"\]/);
  assert.match(source, /\.kt4-actions\.kt4-whatsapp-translation-preview-shell\[data-kt4-whatsapp-composer-avoidance="input-active"\]/);
  assert.match(source, /left: var\(--kt4-whatsapp-translation-preview-left/);
  assert.match(source, /top: var\(--kt4-whatsapp-translation-preview-top/);
  assert.match(source, /width: var\(--kt4-whatsapp-translation-preview-width/);
  assert.match(source, /height: var\(--kt4-whatsapp-translation-preview-height/);
  assert.match(source, /\.kt4-whatsapp-translation-preview-toolbar \{\n  position: absolute;\n  top: -42px;/);
  assert.match(source, /\.kt4-whatsapp-translation-preview-panel \{[\s\S]*top: -15px;/);
  assert.match(source, /\.kt4-whatsapp-translation-preview-text \{[\s\S]*display: flex;[\s\S]*align-items: center;/);
  assert.match(source, /\.kt4-whatsapp-translation-preview-text\[data-kt4-preview-overflow="true"\] \{/);
  assert.match(source, /border-radius: 14px 14px 0 0 !important;/);
  assert.match(source, /\[data-kt4-whatsapp-native-quote-align="true"\]/);
  assert.match(source, /\[data-kt4-whatsapp-native-quote-align-stack="true"\] \{\n  display: block !important;/);
  assert.match(source, /width: var\(--kt4-whatsapp-quote-align-width, 100%\) !important;/);
  assert.match(source, /max-width: var\(--kt4-whatsapp-quote-align-width, 100%\) !important;/);
  assert.match(source, /margin-left: var\(--kt4-whatsapp-quote-align-offset-left/);
  assert.match(source, /margin-right: 0 !important;/);
  assert.match(source, /\[data-kt4-whatsapp-native-quote-align="true"\],[\s\S]*border-top-left-radius: 0 !important;[\s\S]*border-top-right-radius: 0 !important;/);
  assert.match(source, /\[data-kt4-whatsapp-quote-accent="true"\] \{[\s\S]*background: var\(--kt4-wa-theme-accent/);
  assert.match(source, /--kt4-wa-theme-accent:/);
  assert.match(source, /--kt4-wa-theme-accent-soft:/);
  assert.match(source, /--kt4-wa-theme-accent-strong:/);
  assert.match(source, /--kt4-wa-theme-accent-fg:/);
  assert.match(source, /--kt4-wa-preview-accent-fg: var\(--kt4-wa-theme-accent-fg/);
  assert.match(source, /max-width: calc\(100% - var\(--kt4-whatsapp-quote-close-reserve, 64px\)\) !important;/);
  assert.doesNotMatch(source, /width: calc\(var\(--kt4-whatsapp-quote-align-width, 100%\) - 52px\)/);
  assert.doesNotMatch(source, /margin-right: 52px !important;/);
  assert.match(source, /\[data-kt4-whatsapp-native-quote-align="true"\] \[data-testid="quoted-message"\]/);
  assert.match(source, /\[data-kt4-whatsapp-native-quote-align="true"\] \[data-testid="compose-box-link-preview"\]/);
  assert.match(source, /\[data-kt4-whatsapp-native-quote-align="true"\] \[data-testid="link-preview-container"\]/);
  assert.match(source, /\.kt4-whatsapp-translation-preview-tab\.is-active \{/);
  assert.match(source, /kt4-whatsapp-translation-preview-source-option\.is-active[\s\S]*color: var\(--kt4-wa-theme-accent-fg/);
  assert.match(source, /kt4-whatsapp-translation-preview-tab\.is-active[\s\S]*color: var\(--kt4-wa-theme-accent-fg/);
  assert.match(source, /data-kt4-desktop-theme="dark"\] \.kt4-whatsapp-translation-preview-panel-ai\.is-active[\s\S]*color: var\(--kt4-wa-theme-accent-fg/);
  assert.match(source, /kt4-whatsapp-translation-preview-tab\.is-active[\s\S]*box-shadow: 0 0 0 2px var\(--kt4-wa-theme-accent-soft/);
  assert.match(source, /data-kt4-desktop-theme="light"\] \.kt4-whatsapp-translation-preview-tab\.is-active/);
  assert.match(source, /data-kt4-desktop-theme="dark"\] \.kt4-whatsapp-translation-preview-tab\.is-active/);
  assert.match(source, /body\[data-kt4-whatsapp-composer-avoidance="quote-active"\] \.kt4-social-quick-toolbar-root/);
  assert.match(source, /body\[data-kt4-whatsapp-composer-avoidance="quote-active-compact"\] \.kt4-social-quick-toolbar-root/);
  assert.match(source, /transform: translateX\(48px\) !important;/);
  assert.match(source, /justify-content: flex-end !important;/);
  assert.match(source, /\[data-kt4-whatsapp-composer-avoidance="quote-active-compact"\] \.kt4-whatsapp-translation-preview-toolbar/);
});

test('local telegram runtime keeps message display translations warm in a front cache', () => {
  const source = fs.readFileSync(path.join(__dirname, '../src/local-plugin-artifacts.ts'), 'utf8');
  const collectStart = source.indexOf('function collectMessageDisplayTranslationCandidates');
  const renderStart = source.indexOf('function renderMessageDisplayTranslationSlot');
  const applyStart = source.indexOf('function applyMessageDisplayTranslationResults');
  assert.notEqual(collectStart, -1);
  assert.notEqual(renderStart, -1);
  assert.notEqual(applyStart, -1);

  const collectSnippet = source.slice(collectStart, collectStart + 5200);
  const renderSnippet = source.slice(renderStart, renderStart + 4200);
  const applySnippet = source.slice(applyStart, applyStart + 6200);
  const cacheCallIndex = collectSnippet.indexOf('renderMessageDisplayTranslationReadyCacheIfAvailable');
  const runtimeSourceIndex = collectSnippet.indexOf('const outgoingRuntimeSourceText');

  assert.match(source, /window\.__kt4TelegramMessageDisplayTranslationReadyCache/);
  assert.match(source, /MESSAGE_DISPLAY_TRANSLATION_READY_CACHE_TTL_MS = 10 \* 60 \* 1000/);
  assert.notEqual(cacheCallIndex, -1);
  assert.notEqual(runtimeSourceIndex, -1);
  assert.ok(cacheCallIndex < runtimeSourceIndex);
  assert.match(renderSnippet, /slot\.dataset\.kt4State === 'ready'/);
  assert.match(renderSnippet, /kt4PendingDisplayFingerprint/);
  assert.match(applySnippet, /rememberMessageDisplayTranslationReadyCache\(\{\n            payload: record\.payload/);
  assert.match(applySnippet, /status: 'ready'/);
  assert.match(applySnippet, /status: 'skipped'/);
});

test('local telegram runtime auto-scrolls after safe outgoing sends and opens message links in a detached popup', () => {
  const source = fs.readFileSync(path.join(__dirname, '../src/local-plugin-artifacts.ts'), 'utf8');
  const mainSource = fs.readFileSync(path.join(__dirname, '../src/index.ts'), 'utf8');
  const preloadSource = fs.readFileSync(path.join(__dirname, '../../desktop-preload/src/index.ts'), 'utf8');
  const contractSource = fs.readFileSync(path.join(__dirname, '../../../packages/contracts/src/runtime-bridge.ts'), 'utf8');

  const processStart = source.indexOf('async function processTelegramOutgoingSendQueue()');
  const successStart = source.indexOf("scheduleTelegramPostSendObservationRefresh('telegram_internal_sent')");
  const linkHandlerStart = source.indexOf('function installTelegramExternalMessageLinkHandler()');
  assert.notEqual(processStart, -1);
  assert.notEqual(successStart, -1);
  assert.notEqual(linkHandlerStart, -1);

  const processSnippet = source.slice(processStart, processStart + 3600);
  const successSnippet = source.slice(successStart - 260, successStart + 420);
  const linkSnippet = source.slice(linkHandlerStart, linkHandlerStart + 1800);
  const telegramRuntimeStart = source.indexOf('const telegramAdapterRuntime = String.raw`');
  const telegramRuntimeEnd = source.indexOf('const whatsappAdapterRuntime = String.raw`');
  assert.notEqual(telegramRuntimeStart, -1);
  assert.notEqual(telegramRuntimeEnd, -1);
  const telegramRuntimeSnippet = source.slice(telegramRuntimeStart, telegramRuntimeEnd);

  assert.match(telegramRuntimeSnippet, /let telegramPostSendScrollSession = null/);
  assert.match(telegramRuntimeSnippet, /let telegramPostSendUserScrollAbortUntil = 0/);
  assert.match(telegramRuntimeSnippet, /let telegramRecentOutgoingSendIntentUntil = 0/);
  assert.doesNotMatch(telegramRuntimeSnippet, /let whatsAppPostSendScrollSession = null/);
  assert.doesNotMatch(telegramRuntimeSnippet, /let whatsAppPostSendUserScrollAbortUntil = 0/);
  assert.match(source, /function scheduleTelegramPostSendScrollToBottom\(reason\)/);
  assert.match(source, /function scrollTelegramConversationToBottom\(reason\)/);
  assert.match(source, /function installTelegramPostSendAutoScrollGuards\(\)/);
  assert.match(source, /function rememberTelegramOutgoingSendIntent\(reason\)/);
  assert.match(source, /function shouldTelegramAutoScrollForOutgoingObservation\(payload\)/);
  assert.match(source, /rememberTelegramOutgoingSendIntent\(trigger \+ '_native_passthrough'\)/);
  assert.match(source, /shouldTelegramAutoScrollForOutgoingObservation\(payload\)[\s\S]*scheduleTelegramPostSendScrollToBottom\('outgoing_observation_echo'\)/);
  assert.match(processSnippet, /let sentInDrain = false/);
  assert.match(processSnippet, /scheduleTelegramPostSendScrollToBottom\('queued_send_drain_finished'\)/);
  assert.match(successSnippet, /scheduleTelegramPostSendScrollToBottom\('telegram_internal_sent'\)/);
  assert.match(successSnippet, /scheduleTelegramPostSendObservationRefresh\('telegram_internal_sent'\)/);
  assert.match(source, /scheduleTelegramPostSendScrollToBottom\('telegram_internal_echo_confirmed'\)/);
  assert.match(linkSnippet, /bridge\.openExternalLinkPopup/);
  assert.match(linkSnippet, /source: 'message-link'/);
  assert.match(linkSnippet, /event\.stopImmediatePropagation/);
  assert.match(source, /function findTelegramExternalMessageLinkAnchor\(targetNode\)/);
  assert.match(source, /anchor\.closest\('#MiddleColumn'\)/);
  assert.match(source, /anchor\.closest\('\.middle-column-footer, \.MiddleHeader/);
  assert.match(contractSource, /interface RuntimeExternalLinkOpenRequestV1/);
  assert.match(preloadSource, /runtime-open-external-link-popup/);
  assert.match(mainSource, /runtime-open-external-link-popup/);
  assert.match(mainSource, /detached: true/);
});


test('local telegram conversation decorations pass stable identity fields for duplicate fan detection', () => {
  const source = fs.readFileSync(path.join(__dirname, '../src/local-plugin-artifacts.ts'), 'utf8');
  const listStart = source.indexOf('async function refreshConversationListDecorations()');
  const detailStart = source.indexOf('function buildTelegramDuplicateFanDetailLookupRow(decoration, rowNode)');
  const snapshotStart = source.indexOf('function buildRuntimeSessionSnapshot()');
  assert.notEqual(listStart, -1);
  assert.notEqual(detailStart, -1);
  assert.notEqual(snapshotStart, -1);

  const listSnippet = source.slice(listStart, listStart + 5200);
  const detailSnippet = source.slice(detailStart, detailStart + 1200);
  const snapshotSnippet = source.slice(snapshotStart, snapshotStart + 3000);

  assert.ok(source.includes('function normalizeTelegramDuplicateFanUsername(value)'));
  assert.ok(source.includes('function extractTelegramConversationUsername(node, title, peerId, conversationId)'));
  assert.ok(source.includes('function normalizeTelegramConversationTitlePhone(value)'));
  assert.ok(source.includes('function extractTelegramConversationPhone(node, title)'));
  assert.ok(listSnippet.includes('username: isActiveRow ? activeConversation.username : row.username'));
  assert.ok(listSnippet.includes('phone: isActiveRow ? activeConversation.phone : row.phone'));
  assert.ok(listSnippet.includes('titlePhone: isActiveRow ? activeConversation.titlePhone : row.titlePhone'));
  assert.ok(detailSnippet.includes('username: extractTelegramConversationUsername(rowNode, title, peerId, conversationId)'));
  assert.ok(detailSnippet.includes('phone: extractTelegramConversationPhone(rowNode, title)'));
  assert.ok(snapshotSnippet.includes('const username = pickTelegramUsername(user) || pickTelegramUsername(chat)'));
  assert.ok(snapshotSnippet.includes('titlePhone: normalizeTelegramConversationTitlePhone(title)'));
});

test('local telegram duplicate fan uses independent warning badge instead of tag chip', () => {
  const source = fs.readFileSync(path.join(__dirname, '../src/local-plugin-artifacts.ts'), 'utf8');
  const renderStart = source.indexOf('function renderTelegramConversationDuplicateFanBadge(node, decoration)');
  const tagStart = source.indexOf('function renderOwnedTagStrip(host, stripClassName, decoration)');
  const headerStart = source.indexOf('function renderConversationHeaderTagStrip(decoration)');
  assert.notEqual(renderStart, -1);
  assert.notEqual(tagStart, -1);
  assert.notEqual(headerStart, -1);

  const renderSnippet = source.slice(renderStart, renderStart + 5200);
  const tagSnippet = source.slice(tagStart, tagStart + 5200);
  const headerSnippet = source.slice(headerStart, headerStart + 2600);

  assert.ok(source.includes('function getOwnedTelegramConversationDuplicateFanBadges(scope, rowId)'));
  assert.ok(source.includes('function clearTelegramConversationDuplicateFanBadge(node)'));
  assert.ok(renderSnippet.includes("ensureTelegramConversationDecorationPart(rowHost, null, 'duplicate')"));
  assert.ok(renderSnippet.includes("badge.className = 'kt4-telegram-duplicate-fan-badge'"));
  assert.ok(renderSnippet.includes('requestTelegramDuplicateFanDetailWindow(decoration, rowHost)'));
  assert.ok(source.includes('.kt4-telegram-conversation-decoration-layer[data-kt4-has-duplicate-fan="true"] .kt4-telegram-conversation-tag-layer'));
  assert.ok(source.includes('.kt4-telegram-duplicate-fan-badge'));
  assert.doesNotMatch(tagSnippet, /appendTelegramDuplicateFanChip|kt4-telegram-duplicate-fan-chip/);
  assert.doesNotMatch(headerSnippet, /appendTelegramDuplicateFanChip|kt4-telegram-duplicate-fan-chip/);
});

test('local telegram conversation list sync carries current account identity', () => {
  const source = fs.readFileSync(path.join(__dirname, '../src/local-plugin-artifacts.ts'), 'utf8');
  const requestStart = source.indexOf('async function refreshConversationListDecorations()');
  const identityStart = source.indexOf('function readTelegramCurrentAccountIdentitySnapshot()');
  assert.notEqual(requestStart, -1);
  assert.notEqual(identityStart, -1);

  const requestSnippet = source.slice(requestStart, requestStart + 8200);
  const identitySnippet = source.slice(identityStart, identityStart + 1400);

  assert.ok(source.includes('window.__kt4TelegramCurrentAccountIdentitySnapshot = telegramCurrentAccountIdentitySnapshot'));
  assert.ok(identitySnippet.includes("const uid = readNonEmptyString(String(snapshot.uid || ''))"));
  assert.ok(identitySnippet.includes("const username = readNonEmptyString(String(snapshot.username || ''))"));
  const detailRefreshStart = source.indexOf('async function resolveLatestTelegramDuplicateFanDetailDecoration(decoration, rowNode)');
  assert.notEqual(detailRefreshStart, -1);
  const detailRefreshSnippet = source.slice(detailRefreshStart, detailRefreshStart + 1800);

  assert.ok(requestSnippet.includes('const currentAccountIdentity = readTelegramCurrentAccountIdentitySnapshot()'));
  assert.ok(requestSnippet.includes('currentAccountDisplayName: currentAccountIdentity && currentAccountIdentity.displayName || undefined'));
  assert.ok(requestSnippet.includes('currentAccountUid: currentAccountIdentity && currentAccountIdentity.uid || undefined'));
  assert.ok(requestSnippet.includes('currentAccountUsername: currentAccountIdentity && currentAccountIdentity.username || undefined'));
  assert.ok(requestSnippet.includes('currentAccountPhone: currentAccountIdentity && currentAccountIdentity.phone || undefined'));
  assert.ok(detailRefreshSnippet.includes('const currentAccountIdentity = readTelegramCurrentAccountIdentitySnapshot()'));
  assert.ok(detailRefreshSnippet.includes('currentAccountDisplayName: currentAccountIdentity && currentAccountIdentity.displayName || undefined'));
  assert.ok(detailRefreshSnippet.includes('currentAccountUid: currentAccountIdentity && currentAccountIdentity.uid || undefined'));
  assert.ok(detailRefreshSnippet.includes('currentAccountUsername: currentAccountIdentity && currentAccountIdentity.username || undefined'));
  assert.ok(detailRefreshSnippet.includes('currentAccountPhone: currentAccountIdentity && currentAccountIdentity.phone || undefined'));
});

test('renderer shows telegram duplicate fan entry in the current conversation status bar from runtime events', () => {
  const localPluginArtifactsSource = fs.readFileSync(path.join(__dirname, '../src/local-plugin-artifacts.ts'), 'utf8');
  const rendererSource = fs.readFileSync(path.join(__dirname, '../../desktop-renderer/src/App.tsx'), 'utf8');
  const preloadSource = fs.readFileSync(path.join(__dirname, '../../desktop-preload/src/index.ts'), 'utf8');
  const lookupStart = rendererSource.indexOf('const telegramCurrentConversationDuplicateFanLookup = useMemo');
  const statusBarStart = rendererSource.indexOf('const statusBarCurrentConversationDuplicateFan =');
  const desktopBridgeStart = preloadSource.indexOf('const bridgeApi: DesktopBridgeApi =');
  const runtimeBridgeStart = preloadSource.indexOf('const runtimeBridgeApi: RuntimeBridgeApi =');
  const selectionEmitStart = localPluginArtifactsSource.indexOf('function scheduleTelegramCurrentConversationSelectionDuplicateFanEmit(activeConversation)');
  const selectionEmitEnd = localPluginArtifactsSource.indexOf('function buildTelegramDuplicateFanDetailWindowRecords', selectionEmitStart);
  assert.notEqual(lookupStart, -1);
  assert.notEqual(statusBarStart, -1);
  assert.notEqual(desktopBridgeStart, -1);
  assert.notEqual(runtimeBridgeStart, -1);
  assert.notEqual(selectionEmitStart, -1);
  assert.notEqual(selectionEmitEnd, -1);

  const lookupSnippet = rendererSource.slice(lookupStart, lookupStart + 6200);
  const statusBarSnippet = rendererSource.slice(statusBarStart, statusBarStart + 1200);
  const desktopBridgeSnippet = preloadSource.slice(desktopBridgeStart, runtimeBridgeStart);
  const selectionEmitSnippet = localPluginArtifactsSource.slice(selectionEmitStart, selectionEmitEnd);

  assert.ok(rendererSource.includes('requestConversationListDecorations?(args'));
  assert.ok(preloadSource.includes('requestConversationListDecorations(args: {'));
  assert.ok(desktopBridgeSnippet.includes('async requestConversationListDecorations(args)'));
  assert.ok(desktopBridgeSnippet.includes("invokeDesktopChannel('runtime-request-conversation-list-decorations'"));
  assert.ok(lookupSnippet.includes("selectedPlatform !== 'telegram'"));
  assert.ok(lookupSnippet.includes("kind !== 'user'"));
  assert.ok(lookupSnippet.includes('selectedObservedPlatformState?.activeConversationId'));
  assert.ok(lookupSnippet.includes('runtimeSignals?.chatId'));
  assert.ok(lookupSnippet.includes('runtimeExtra?.lastConversation'));
  assert.ok(lookupSnippet.includes('firstNormalizedTelegramId(peerId, conversationId)'));
  assert.ok(lookupSnippet.includes('observedConversation?.username'));
  assert.ok(!rendererSource.includes('const checkTelegramDuplicateFanBadge = useCallback'));
  assert.ok(!rendererSource.includes('checkTelegramDuplicateFanBadge(telegramCurrentConversationDuplicateFanLookup)'));
  assert.ok(!rendererSource.includes('telegramDuplicateFanLookupCacheRef'));
  assert.ok(!rendererSource.includes('setTelegramCurrentConversationDuplicateFan'));
  assert.ok(rendererSource.includes("selectedPlatform === 'telegram' ? NO_DUPLICATE_FAN_SELF_CONTEXT : whatsappDuplicateFanSelfContext"));
  assert.ok(rendererSource.includes('activeCurrentConversationDecorationDuplicateFan'));
  assert.ok(!rendererSource.includes('listSyncedStatusBarCurrentConversationDuplicateFan'));
  assert.ok(rendererSource.includes('onCurrentConversationDecorationChanged'));
  assert.ok(rendererSource.includes("payload.status === 'checking'"));
  assert.ok(rendererSource.includes('function buildCurrentConversationDecorationInstanceKey'));
  assert.ok(rendererSource.includes('setCurrentConversationDecorationDuplicateFans'));
  assert.ok(rendererSource.includes('const currentForInstance = current[stateKey]'));
  assert.ok(rendererSource.includes('pruneCurrentConversationDecorationStates'));
  assert.ok(rendererSource.includes('selectedCurrentConversationDecorationDuplicateFan'));
  assert.ok(!rendererSource.includes('shouldSuppressCurrentConversationDuplicateFanFallback'));
  assert.ok(rendererSource.includes('current.generation > nextState.generation'));
  assert.ok(rendererSource.includes("current.badge.status !== 'checking'"));
  assert.ok(rendererSource.includes('function doCurrentConversationDecorationStatesShareLease'));
  assert.ok(rendererSource.includes('function isCurrentConversationDecorationSelectionLease'));
  assert.ok(rendererSource.includes('function mergeCurrentConversationDecorationLeaseState'));
  assert.ok(rendererSource.includes("nextState.source === 'conversation-list-decoration'"));
  assert.ok(rendererSource.includes('mergeCurrentConversationDecorationLeaseState(currentForInstance, nextState)'));
  assert.ok(!rendererSource.includes('telegramCurrentConversationDuplicateFanLookupSeqRef'));
  assert.ok(rendererSource.includes('const isAuthoritativeCurrentConversationEvent ='));
  assert.ok(rendererSource.includes("eventState.source === 'conversation-selection'"));
  assert.ok(rendererSource.includes('isCurrentConversationDecorationSelectionLease(eventState)'));
  assert.ok(preloadSource.includes('current-conversation-decoration-changed'));
  assert.ok(localPluginArtifactsSource.includes('scheduleTelegramCurrentConversationDuplicateFanDecorationEmit'));
  assert.ok(localPluginArtifactsSource.includes('scheduleTelegramCurrentConversationSelectionDuplicateFanEmit'));
  assert.ok(!localPluginArtifactsSource.includes('TELEGRAM_CURRENT_CONVERSATION_DUPLICATE_FAN_REFRESH_COOLDOWN_MS'));
  assert.ok(localPluginArtifactsSource.includes("emitRuntimeSignal('current_conversation_decoration_changed'"));
  assert.ok(selectionEmitSnippet.includes('const cachedDecoration = getCachedConversationDecoration(activeConversation)'));
  assert.ok(selectionEmitSnippet.includes("hasConversationDuplicateFanDecoration(cachedDecoration)"));
  assert.ok(selectionEmitSnippet.includes("isRenderableConversationDecoration(cachedDecoration)"));
  assert.ok(selectionEmitSnippet.includes('selectionKey: identitySignature'));
  assert.ok(selectionEmitSnippet.includes('pendingSelection: true'));
  assert.ok(!selectionEmitSnippet.includes('scheduleTelegramCurrentConversationDuplicateFanActiveRefresh'));
  assert.ok(!localPluginArtifactsSource.includes('scheduleTelegramCurrentConversationDuplicateFanActiveRefresh'));
  assert.ok(!localPluginArtifactsSource.includes('refreshTelegramCurrentConversationDuplicateFanDecoration'));
  assert.ok(statusBarSnippet.includes('activeCurrentConversationDecorationDuplicateFan?.platform === selectedPlatform'));
  assert.ok(statusBarSnippet.includes('EMPTY_WHATSAPP_DUPLICATE_FAN_BADGE'));
  assert.ok(rendererSource.includes('statusBarCurrentConversationDuplicateFanVisibleCount > 0'));
  assert.ok(rendererSource.includes('statusBarCurrentConversationDuplicateFanSelfContext'));
});

test('workspace browser recovers telegram webview when renderer becomes unresponsive', () => {
  const mainSource = fs.readFileSync(path.join(__dirname, '../src/index.ts'), 'utf8');
  const localPluginArtifactsSource = fs.readFileSync(path.join(__dirname, '../src/local-plugin-artifacts.ts'), 'utf8');
  assert.ok(mainSource.includes("view.webContents.on('unresponsive'"));
  assert.ok(mainSource.includes("'webcontents_unresponsive'"));
  assert.ok(mainSource.includes("reason === 'webcontents_unresponsive'"));
  assert.ok(localPluginArtifactsSource.includes('telegramLiveDomMutationScheduled'));
  assert.ok(localPluginArtifactsSource.includes('telegramAccountUnreadMutationScheduled'));
  assert.ok(localPluginArtifactsSource.includes("scheduleTelegramAccountUnreadCountProbe('account_unread_fallback');"));
  assert.ok(localPluginArtifactsSource.includes('TELEGRAM_ACCOUNT_UNREAD_FALLBACK_INTERVAL_MS = 30000'));
  assert.ok(!localPluginArtifactsSource.includes("payload.authState + '::' + sourceRuleIds.join(',')"));
});

test('desktop valid contact runtime sync preserves telegram platform', () => {
  const runtimeSource = fs.readFileSync(path.join(__dirname, '../src/duplicate-fan-runtime.ts'), 'utf8');
  const indexSource = fs.readFileSync(path.join(__dirname, '../src/index.ts'), 'utf8');
  const outboxSource = fs.readFileSync(path.join(__dirname, '../src/valid-contact-runtime-sync-outbox.ts'), 'utf8');

  const accountNormalizeStart = runtimeSource.indexOf('function normalizePlatformAccountSnapshotInput');
  const syncNormalizeStart = runtimeSource.indexOf('function normalizeRuntimeContactSyncEventsInput');
  const bindableTicketNormalizeStart = runtimeSource.indexOf('function normalizeBindableTicketListInput');
  const accountCandidateNormalizeStart = runtimeSource.indexOf('function normalizePlatformAccountCandidateListInput');
  const ticketBindingNormalizeStart = runtimeSource.indexOf('function normalizeTicketBindingInput');
  const ticketBindingPatchNormalizeStart = runtimeSource.indexOf('function normalizeTicketBindingPatchInput');
  const telegramSnapshotStart = indexSource.indexOf('function buildRuntimeTelegramContactFactAccountSnapshot');
  assert.notEqual(accountNormalizeStart, -1);
  assert.notEqual(syncNormalizeStart, -1);
  assert.notEqual(bindableTicketNormalizeStart, -1);
  assert.notEqual(accountCandidateNormalizeStart, -1);
  assert.notEqual(ticketBindingNormalizeStart, -1);
  assert.notEqual(ticketBindingPatchNormalizeStart, -1);
  assert.notEqual(telegramSnapshotStart, -1);

  const accountNormalizeSnippet = runtimeSource.slice(accountNormalizeStart, accountNormalizeStart + 1400);
  const syncNormalizeSnippet = runtimeSource.slice(syncNormalizeStart, syncNormalizeStart + 2400);
  const bindableTicketNormalizeSnippet = runtimeSource.slice(bindableTicketNormalizeStart, bindableTicketNormalizeStart + 700);
  const accountCandidateNormalizeSnippet = runtimeSource.slice(accountCandidateNormalizeStart, accountCandidateNormalizeStart + 800);
  const ticketBindingNormalizeSnippet = runtimeSource.slice(ticketBindingNormalizeStart, ticketBindingNormalizeStart + 800);
  const ticketBindingPatchNormalizeSnippet = runtimeSource.slice(ticketBindingPatchNormalizeStart, ticketBindingPatchNormalizeStart + 1000);
  const telegramSnapshotSnippet = indexSource.slice(telegramSnapshotStart, telegramSnapshotStart + 2200);

  assert.ok(runtimeSource.includes('function normalizeValidContactPlatform(value: unknown)'));
  assert.ok(runtimeSource.includes('function normalizeValidContactRuntimePlatform(value: unknown)'));
  assert.ok(accountNormalizeSnippet.includes('const platform = normalizeValidContactRuntimePlatform(input.platform)'));
  assert.ok(accountNormalizeSnippet.includes('const username = trimString(input.username)'));
  assert.ok(accountNormalizeSnippet.includes('platform,'));
  assert.doesNotMatch(accountNormalizeSnippet, /platform:\s*'whatsapp'/);
  assert.ok(syncNormalizeSnippet.includes('const platform = normalizeValidContactRuntimePlatform(input.platform)'));
  assert.ok(syncNormalizeSnippet.includes('platform,'));
  assert.doesNotMatch(syncNormalizeSnippet, /platform:\s*'whatsapp'/);
  assert.ok(bindableTicketNormalizeSnippet.includes('const platform = normalizeValidContactPlatform(input.platform)'));
  assert.ok(bindableTicketNormalizeSnippet.includes('platform,'));
  assert.doesNotMatch(bindableTicketNormalizeSnippet, /platform:\s*'whatsapp'/);
  assert.ok(accountCandidateNormalizeSnippet.includes('const platform = normalizeValidContactPlatform(input.platform)'));
  assert.ok(accountCandidateNormalizeSnippet.includes('platform,'));
  assert.ok(accountCandidateNormalizeSnippet.includes('currentUserOnly: input.currentUserOnly ?? false'));
  assert.doesNotMatch(accountCandidateNormalizeSnippet, /platform:\s*'whatsapp'/);
  assert.ok(ticketBindingNormalizeSnippet.includes('const platform = normalizeValidContactPlatform(input.platform)'));
  assert.ok(ticketBindingNormalizeSnippet.includes('platform,'));
  assert.doesNotMatch(ticketBindingNormalizeSnippet, /platform:\s*'whatsapp'/);
  assert.ok(ticketBindingPatchNormalizeSnippet.includes('const hasTargetCount = typeof input.targetCount'));
  assert.ok(ticketBindingPatchNormalizeSnippet.includes('(!status && !hasTargetCount)'));
  assert.ok(ticketBindingPatchNormalizeSnippet.includes('targetCount'));

  assert.ok(indexSource.includes('function resolveRuntimeContactFactObservedIdentity(request: RuntimeConversationListDecorationsRequestV1)'));
  assert.ok(telegramSnapshotSnippet.includes('const observedIdentity = resolveRuntimeContactFactObservedIdentity(request)'));
  assert.ok(telegramSnapshotSnippet.includes('const observedUsername = normalizeRuntimeTelegramUsername(observedIdentity?.username)'));
  assert.ok(telegramSnapshotSnippet.includes('observedDisplayName'));
  assert.ok(outboxSource.includes("CASE status WHEN 'pending' THEN 0 ELSE 1 END ASC"));
  assert.ok(outboxSource.includes('platform ASC'));
  assert.ok(outboxSource.includes('let flushAgain = false'));
  assert.ok(outboxSource.includes('drainedFullBatch = rows.length >= MAX_DRAIN_BATCH_SIZE'));
  assert.ok(outboxSource.includes('if (flushAgain || drainedFullBatch)'));
});

test('desktop main checks telegram duplicate fans by telegram id, username, and phone', () => {
  const mainSource = fs.readFileSync(path.join(__dirname, '../src/index.ts'), 'utf8');
  const enrichStart = mainSource.indexOf('async function enrichRuntimeWhatsAppDuplicateFanDecorations');
  assert.notEqual(enrichStart, -1);
  const enrichSnippet = mainSource.slice(enrichStart, enrichStart + 5600);

  assert.ok(enrichSnippet.includes("request.platform !== 'whatsapp' && request.platform !== 'telegram'"));
  assert.ok(enrichSnippet.includes("const platform = request.platform === 'telegram' ? 'telegram' : 'whatsapp'"));
  const platformBranchIndex = enrichSnippet.indexOf("platform === 'telegram'");
  const externalUidIndex = enrichSnippet.indexOf('normalizeRuntimeTelegramDuplicateFanExternalUid(row)');
  assert.ok(platformBranchIndex >= 0 && externalUidIndex > platformBranchIndex);
  assert.ok(enrichSnippet.includes('const username = normalizeRuntimeTelegramDuplicateFanUsername(row)'));
  assert.ok(enrichSnippet.includes("platform === 'telegram' ? 'telegram_id' : 'whatsapp_id'"));
  assert.ok(enrichSnippet.includes(`'username',
      'username',
      'username'`));
  assert.ok(enrichSnippet.includes(`'contact',
      'phone',
      'phone'`));
  assert.ok(enrichSnippet.includes('const duplicateFanConversationIds = new Set([...phoneHits.keys(), ...externalUidHits.keys(), ...usernameHits.keys()])'));
});
