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
    deliveryStatus: 'sent'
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
  assert.match(source, /\.middle-column-footer\.with-notch \{/);
  assert.match(source, /padding-top: 28px !important;/);
});

test('local telegram live runtime gates native sends and replays translated text', () => {
  const source = fs.readFileSync(path.join(__dirname, '../src/local-plugin-artifacts.ts'), 'utf8');
  const liveStart = source.indexOf('async function prepareAndReplayOutgoingSend(input) {');
  assert.notEqual(liveStart, -1);
  const liveSnippet = source.slice(liveStart, liveStart + 9000);

  assert.match(liveSnippet, /const prepareRequest = buildOutgoingPrepareRequest/);
  assert.match(liveSnippet, /bridge\.prepareOutgoing\(prepareRequest\)/);
  assert.match(liveSnippet, /setTelegramComposerInputText\(input\.inputNode, sendText\)/);
  assert.match(liveSnippet, /rememberPendingOutgoingSentEcho\(\{/);
  assert.match(liveSnippet, /triggerNativeOutgoingSend\(input\.inputNode, input\.sendButton, input\.trigger\)/);
  assert.match(liveSnippet, /stopNativeOutgoingSendEvent\(event\)/);
  assert.match(source, /event\.__kt3OutgoingSendIntercepted/);
  assert.match(source, /inputNode\.addEventListener\('keydown', outgoingSendBoundInputKeydownHandler, true\)/);
  assert.match(source, /window\.addEventListener\('click', handleOutgoingSendWindowClick, true\)/);
  assert.doesNotMatch(liveSnippet, /requestSendGate/);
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

test('local telegram live observer links sent echo to outgoing preparation metadata', () => {
  const source = fs.readFileSync(path.join(__dirname, '../src/local-plugin-artifacts.ts'), 'utf8');
  const pendingStart = source.indexOf('function rememberPendingOutgoingSentEcho(input) {');
  const payloadStart = source.indexOf('function buildLiveMessagePayload(node, sessionSnapshot');
  const applyPendingStart = source.indexOf('function applyPendingOutgoingSentEchoToPayload(payload, pendingEcho, observedText) {');
  const pendingScanStart = source.indexOf('function runPendingOutgoingSentEchoScan() {');
  assert.notEqual(pendingStart, -1);
  assert.notEqual(payloadStart, -1);
  assert.notEqual(applyPendingStart, -1);
  assert.notEqual(pendingScanStart, -1);
  const pendingSnippet = source.slice(pendingStart, pendingStart + 2500);
  const payloadSnippet = source.slice(payloadStart, payloadStart + 3200);
  const applyPendingSnippet = source.slice(applyPendingStart, applyPendingStart + 2200);
  const pendingScanSnippet = source.slice(pendingScanStart, pendingScanStart + 2600);

  assert.match(pendingSnippet, /clientMessageId: prepareRequest\.clientMessageId/);
  assert.match(pendingSnippet, /deliveredText,/);
  assert.match(pendingSnippet, /translationStatus: 'completed'/);
  assert.match(pendingSnippet, /deliveryStatus: 'sent'/);
  assert.match(pendingSnippet, /expiresAt: nowMs \+ 45000/);
  assert.match(pendingSnippet, /matchTextVariants: buildOutgoingEchoMatchTextVariants\(deliveredText\)/);
  assert.match(pendingSnippet, /schedulePendingOutgoingSentEchoScan\(800\)/);
  assert.match(pendingSnippet, /schedulePendingOutgoingSentEchoScan\(20000\)/);
  assert.match(source, /function outgoingEchoTextsMatch\(pending, observedText\) \{/);
  assert.match(source, /asciiLetterSInsensitive = base\.replace\(/);
  assert.match(payloadSnippet, /skipPendingEchoResolution/);
  assert.match(payloadSnippet, /applyPendingOutgoingSentEchoToPayload\(payload, pendingEcho, text\)/);
  assert.match(applyPendingSnippet, /payload\.direction = 'outgoing'/);
  assert.match(applyPendingSnippet, /payload\.clientMessageId = pendingEcho\.clientMessageId/);
  assert.match(applyPendingSnippet, /payload\.sourceText = pendingEcho\.sourceText/);
  assert.match(applyPendingSnippet, /payload\.translatedText = pendingEcho\.translatedText/);
  assert.match(applyPendingSnippet, /payload\.deliveredText = pendingEcho\.deliveredText \|\| observedText \|\| payload\.text/);
  assert.match(applyPendingSnippet, /outgoing-prepare:pending-echo-match/);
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
  assert.match(pendingScanSnippet, /emitLiveMessageObservationPayload\(payload, \{ allowExistingFingerprint: true \}\)/);
  assert.match(pendingScanSnippet, /pending_echo_scan_matched/);
});

test('local telegram live observer recognizes current Telegram Web message bubbles', () => {
  const source = fs.readFileSync(path.join(__dirname, '../src/local-plugin-artifacts.ts'), 'utf8');
  const nativeIdStart = source.indexOf('function readNativeMessageId(node) {');
  const textStart = source.indexOf('function readLiveMessageText(node) {');
  const candidateStart = source.indexOf('function collectLiveMessageCandidateNodes() {');
  const mutationStart = source.indexOf('const liveObserver = new MutationObserver((records) => {');
  assert.notEqual(nativeIdStart, -1);
  assert.notEqual(textStart, -1);
  assert.notEqual(candidateStart, -1);
  assert.notEqual(mutationStart, -1);

  const nativeIdSnippet = source.slice(nativeIdStart, nativeIdStart + 1200);
  const textSnippet = source.slice(textStart, textStart + 1600);
  const candidateSnippet = source.slice(candidateStart, candidateStart + 1200);
  const mutationSnippet = source.slice(mutationStart, mutationStart + 2600);
  const likelySnippet = source.slice(source.indexOf('function isLikelyLiveMessageNode(node) {'), source.indexOf('function isLiveMessageMutationTarget(targetNode) {'));

  assert.match(source, /function stripTrailingTelegramMessageMetaText\(value\) \{/);
  assert.match(nativeIdSnippet, /\^message-group\[-_:\]/);
  assert.match(nativeIdSnippet, /\^\(\?:message\|msg\|mid\)\[-_:\]\?/);
  assert.match(nativeIdSnippet, /message\|bubble\|msg\/i\.test\(classSource\)/);
  assert.ok(nativeIdSnippet.includes('^\\d+(?:\\.\\d+)*$'));
  assert.match(textSnippet, /stripTrailingTelegramMessageMetaText\(clone\.textContent \|\| ''\)/);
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

  const diagnosticsSnippet = source.slice(diagnosticsStart, diagnosticsStart + 3800);
  const prepareSnippet = source.slice(prepareStart, prepareStart + 6200);
  const pendingSnippet = source.slice(pendingStart, pendingStart + 3600);

  assert.match(source, /window\.__kt3ForceOutgoingSendProbe = \(\) =>/);
  assert.match(source, /window\.__kt3TelegramOutgoingSendDebug/);
  assert.match(diagnosticsSnippet, /pendingEchoCount/);
  assert.match(diagnosticsSnippet, /pendingEchoScanCount/);
  assert.match(diagnosticsSnippet, /lastPendingEchoScanSamples/);
  assert.match(diagnosticsSnippet, /lastNativeReplaySuccess/);
  assert.match(diagnosticsSnippet, /liveMessageObservation/);
  assert.match(prepareSnippet, /updateOutgoingSendDiagnostics\('preparing'/);
  assert.match(prepareSnippet, /updateOutgoingSendDiagnostics\('blocked'/);
  assert.match(prepareSnippet, /updateOutgoingSendDiagnostics\(sent \? 'native_replayed' : 'native_replay_unavailable'/);
  assert.match(source, /function setOutgoingReplayGuard\(inputNode\) \{/);
  assert.match(source, /function isAllowedNativeOutgoingReplayText\(sourceText\) \{/);
  assert.match(source, /window\.__kt3TelegramOutgoingSendReplayGuard = outgoingSendReplayGuard/);
  assert.match(source, /outgoingSendReplayGuard\.allowedUntil = Date\.now\(\) \+ 5000/);
  assert.match(source, /outgoingSendReplayGuard\.allowedText/);
  assert.match(pendingSnippet, /updateOutgoingSendDiagnostics\('pending_echo_wait'/);
  assert.match(pendingSnippet, /updateOutgoingSendDiagnostics\('echo_matched'/);
});
