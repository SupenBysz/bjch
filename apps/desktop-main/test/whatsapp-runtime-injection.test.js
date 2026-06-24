'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const {
  createWhatsAppRuntimeInjectionController
} = require('../dist/whatsapp-runtime-injection.js');
const {
  createWhatsAppPilotResolvedPlugin
} = require('../dist/whatsapp-pilot.js');

function createHostApiRecorder() {
  const conversationEvents = [];
  const translationRequests = [];
  const debugStates = [];
  const sessionUpdates = [];
  const identityUpdates = [];
  const logs = [];
  const preparedOutgoingRequests = [];

  return {
    conversationEvents,
    translationRequests,
    debugStates,
    sessionUpdates,
    identityUpdates,
    logs,
    preparedOutgoingRequests,
    hostApi: {
      session: {
        async getActive() {
          return {
            platform: 'whatsapp',
            accountId: 'whatsapp-account-1',
            viewId: 'wa-view-1',
            sessionId: 'whatsapp-account-1',
            workspaceSessionId: 'workspace-1'
          };
        },
        async updateState(input) {
          sessionUpdates.push(input);
        }
      },
      identity: {
        async upsert(input) {
          identityUpdates.push(input);
        }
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
            contextUsed: true,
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
          contextUsed: true,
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
    platform: 'whatsapp',
    viewId: 'wa-view-1',
    accountId: 'whatsapp-account-1',
    occurredAt: '2026-04-14T09:00:00.000Z',
    type: 'message_observed',
    payload: {
      conversationId: 'whatsapp:chat-1',
      messageId: 'wa-message-1',
      direction: 'incoming',
      text: 'hello from whatsapp',
      html: '<span>hello from whatsapp</span>',
      sentAt: '2026-04-14T09:00:00.000Z',
      senderId: 'peer-1',
      conversationTitle: 'WhatsApp Chat One',
      ...overrides
    }
  };
}

test('whatsapp runtime injection uses page artifact script when prepared runtime is present', async () => {
  const recorder = createHostApiRecorder();
  const controller = createWhatsAppRuntimeInjectionController({
    accountId: 'whatsapp-account-1',
    viewId: 'wa-view-1',
    hostApi: recorder.hostApi,
    pageRuntimeSelection: {
      plugin: createWhatsAppPilotResolvedPlugin(),
      source: 'local-fallback',
      context: {
        runtimeMode: 'official'
      },
      preparedArtifacts: {
        preparedAt: '2026-04-14T09:00:00.000Z',
        runtime: `
KT4Runtime.define({
  async bootstrap(args) {
    args.window.__kt4WhatsAppArtifactRuntimeInstalled = true;
  }
});
        `,
        runtimeBytes: 128,
        styles: '.kt4-whatsapp-page-runtime{display:contents;}',
        stylesBytes: 45
      }
    }
  });

  const script = controller.buildInjectionScript();
  assert.match(script, /__kt4WhatsAppArtifactWrapperInstalled/);
  assert.match(script, /whatsapp artifact runtime bootstrap failed/);
  assert.match(script, /__kt4WhatsAppArtifactRuntimeInstalled/);
  assert.ok(script.includes('requestTranslationPreviewContext: (args) => bridge.requestTranslationPreviewContext(args)'));
  assert.ok(script.includes('selectTranslationPreviewLanguage: (args) => bridge.selectTranslationPreviewLanguage(args)'));
  assert.ok(script.includes('selectTranslationPreviewProvider: (args) => bridge.selectTranslationPreviewProvider(args)'));
  assert.ok(script.includes('openLanguagePicker: (args) => bridge.openLanguagePicker(args)'));
  assert.ok(script.includes('copyText: (args) => bridge.copyText(args)'));
  assert.ok(script.includes('requestLocalTranslationPreview: (args) => bridge.requestLocalTranslationPreview(args)'));
  assert.match(script, /requestConversationListDecorations: \(args\) => bridge\.requestConversationListDecorations\(args\)/);
  assert.match(script, /loadContactProfilePanel: \(args\) => bridge\.loadContactProfilePanel\(args\)/);
  assert.match(script, /saveContactProfilePanel: \(args\) => bridge\.saveContactProfilePanel\(args\)/);
  assert.match(script, /setContactProfileSummaryVisibilityOverrides: \(args\) =>\s*bridge\.setContactProfileSummaryVisibilityOverrides\(args\)/);
  assert.match(script, /resolveMessageDisplayTranslations: \(args\) => bridge\.resolveMessageDisplayTranslations\(args\)/);
  assert.match(script, /prepareOutgoing: \(args\) => bridge\.prepareOutgoing\(args\)/);
  assert.match(script, /injectComposerText: \(args\) => bridge\.injectComposerText\(args\)/);
  assert.match(script, /requestAIComposerAssist: \(args\) => bridge\.requestAIComposerAssist\(args\)/);
  assert.match(script, /__kt4WhatsAppQuotePanelAlignmentInstalled/);
  assert.match(script, /data-kt4-whatsapp-quote-wrapper-align/);
  assert.match(script, /\[data-testid="popup_panel"\]/);
  assert.match(script, /popupPanel\.parentElement\?\.parentElement\?\.parentElement/);
  assert.match(script, /measureQuoteCloseReserve/);
  assert.match(script, /--kt4-whatsapp-quote-close-reserve/);
  assert.match(script, /max-width: calc\(100% - var\(--kt4-whatsapp-quote-close-reserve, 64px\)\) !important;/);
  assert.doesNotMatch(script, /margin-right', '52px', 'important'/);
  assert.match(script, /data-kt4-whatsapp-quote-preview-avoidance/);
  assert.match(script, /--kt4-whatsapp-quote-preview-top/);
  assert.match(script, /--kt4-whatsapp-quote-preview-reserved/);
  assert.match(script, /syncQuotePreviewAvoidance/);
  assert.match(script, /quoteRect\.height \+ shellHeight \+ toolbarHeight/);
  assert.match(script, /const gap = 0/);
  assert.match(script, /expandQuotePreviewToolbar/);
  assert.match(script, /control\.hidden = false/);
  assert.match(script, /trigger\.hidden = true/);
  assert.match(script, /scopedObserver\.observe\(footer, \{/);
  assert.match(script, /attributeFilter: \['class', 'data-testid', 'aria-label', 'hidden'\]/);
  assert.doesNotMatch(script, /observe\(document\.documentElement/);
  assert.doesNotMatch(script, /attributeFilter: \['class', 'data-testid', 'aria-label', 'hidden', 'style'\]/);
  assert.match(
    script,
    /requestAIComposerAssistAvailability:\s*\(args\)\s*=>\s*bridge\.requestAIComposerAssistAvailability\(args\)/
  );
});

test('whatsapp fallback fixture send path prepares outgoing translation before appending sent echo', () => {
  const recorder = createHostApiRecorder();
  const controller = createWhatsAppRuntimeInjectionController({
    accountId: 'whatsapp-account-1',
    viewId: 'wa-view-1',
    hostApi: recorder.hostApi
  });

  const script = controller.buildInjectionScript();

  assert.match(script, /bridge\.prepareOutgoing\(\{/);
  assert.match(script, /sourceText: text/);
  assert.match(script, /sourceMode: 'auto'/);
  assert.match(script, /appendOutgoingMessage\(sendText, clientMessageId\)/);
  assert.doesNotMatch(script, /const decision = await bridge\.requestSendGate/);
  assert.doesNotMatch(script, /appendOutgoingMessage\(text,\s*clientMessageId\);/);
});

test('local whatsapp live runtime gates native sends and uses safe queued delivery', () => {
  const source = fs.readFileSync(path.join(__dirname, '../src/local-plugin-artifacts.ts'), 'utf8');
  const runtimeStart = source.indexOf('const whatsappAdapterRuntime = String.raw`');
  assert.notEqual(runtimeStart, -1);
  const liveStart = source.indexOf('async function prepareAndReplayOutgoingSend(input) {', runtimeStart);
  assert.notEqual(liveStart, -1);
  const liveSnippet = source.slice(liveStart, liveStart + 42000);

  assert.match(liveSnippet, /const prepareRequest = buildOutgoingPrepareRequest/);
  assert.match(source, /preparedTranslation: resolveWhatsAppPreparedOutgoingTranslation\(/);
  assert.match(liveSnippet, /const context = input\.context \|\|/);
  assert.match(liveSnippet, /let preparedTranslation = input\.preparedTranslation \|\| prepareRequest\.preparedTranslation/);
  assert.match(liveSnippet, /translation_preview_not_ready_queued/);
  assert.match(liveSnippet, /preparedTranslation = await requestWhatsAppOutgoingTranslationForQueuedSend\(prepareRequest, context\)/);
  assert.match(liveSnippet, /queued_translation_failed/);
  assert.doesNotMatch(liveSnippet, /translation_preview_not_ready_send_source_first/);
  assert.match(source, /function shouldSuppressDuplicateWhatsAppOutgoingSend\(input, sourceText\)/);
  assert.match(source, /queued_send_duplicate_suppressed/);
  assert.match(source, /const outgoingSendActiveDedupeLocks = window\.__kt4WhatsAppOutgoingSendActiveDedupeLocks instanceof Map/);
  assert.match(source, /function releaseWhatsAppOutgoingSendDedupeLock\(input, reason\)/);
  assert.match(source, /lastDuplicateSuppressedReason: 'active_queue_lock'/);
  assert.match(source, /function scheduleWhatsAppPostSendObservationRefresh\(reason\)/);
  assert.match(source, /function requestWhatsAppOutgoingTranslationPreviewForQueuedSend\(prepareRequest, context, options\)/);
  assert.match(source, /function resolveWhatsAppOutgoingTranslationBypass\(sourceText\)/);
  assert.match(source, /function buildWhatsAppOutgoingSourceOriginalTranslation\(prepareRequest, reasonCode\)/);
  assert.match(source, /function isWhatsAppPureUrlText\(value\)/);
  assert.match(source, /function isWhatsAppPureEmailText\(value\)/);
  assert.match(source, /function isWhatsAppAIInternalMarkerText\(value\)/);
  assert.match(source, /sanitizeWhatsAppOutgoingTranslatedText\(forward && forward\.translatedText \|\| ''\)/);
  assert.match(source, /bypass\.action === 'source_original'/);
  assert.match(source, /reasonCode: 'non_linguistic_content'/);
  assert.match(source, /reasonCode: 'wallet_address'/);
  assert.match(source, /reasonCode: 'url_text'/);
  assert.match(source, /reasonCode: 'email_text'/);
  assert.match(source, /lastPrepareReasonCode: isWhatsAppAIInternalMarkerText\(forward && forward\.translatedText \|\| ''\)/);
  assert.match(source, /lastPrepareReasonCode: 'ai_internal_marker_filtered'/);
  assert.match(source, /fallbackReason: 'ai_timeout_google_fallback'/);
  assert.match(source, /const shouldWaitForLongTextAI = normalizeContentText\(prepareRequest && prepareRequest\.sourceText \|\| ''\)\.length > 1800/);
  assert.match(source, /new Promise\(\(resolve\) => window\.setTimeout\(\(\) => resolve\(null\), 5000\)\)/);
  assert.match(source, /const actualProvider = normalizeText\(forward && forward\.usage && forward\.usage\.provider\)/);
  assert.match(source, /provider: effectiveProvider/);
  assert.match(source, /lastProvider: 'google-local'/);
  assert.doesNotMatch(source, /provider: requestOptions\.visibleProvider/);
  assert.match(source, /kt4-whatsapp-translation-preview-queue-pill/);
  assert.match(source, /function renderWhatsAppOutgoingSendQueuePopover\(anchor\)/);
  assert.match(source, /rerenderWhatsAppOutgoingSendQueuePopoverIfOpen\(\)/);
  assert.match(source, /resolveWhatsAppOutgoingSendQueueTranslatedText\(item\)/);
  assert.match(liveSnippet, /mode: 'send_first_async_report'/);
  assert.doesNotMatch(liveSnippet, /bridge\.prepareOutgoing\(prepareRequest\)/);
  assert.match(source, /function setWhatsAppOutgoingSendStatus\(inputNode, message, state, details\)/);
  assert.match(source, /function resolveWhatsAppOutgoingSendStatusMessage\(reasonCode, fallbackMessage\)/);
  assert.match(liveSnippet, /lastSourceMode: prepareRequest\.sourceMode/);
  assert.match(liveSnippet, /lastRequestedSourceLang: prepareRequest\.requestedSourceLang/);
  assert.match(source, /const requestedSourceLang = context/);
  assert.doesNotMatch(liveSnippet, /sourceMode: 'auto'/);
  assert.match(source, /function prepareWhatsAppComposerTextSelection\(inputNode, replaceExisting, options\)/);
  assert.match(source, /function setWhatsAppComposerInputTextImmediately\(inputNode, text, options\)/);
  assert.match(source, /async function setWhatsAppComposerInputText\(inputNode, text, options\)/);
  assert.match(source, /async function setWhatsAppComposerInputTextViaHost\(inputNode, text, options\)/);
  assert.match(source, /const forceHost = !!\(options && options\.forceHost\)/);
  assert.match(source, /preserveFocus && !forceHost/);
  assert.match(source, /const preserveFocus = !!\(options && options\.preserveFocus\)/);
  assert.match(source, /function rememberWhatsAppPreparedOutgoingTranslation\(input\)/);
  assert.match(source, /function resolveWhatsAppPreparedOutgoingTranslation\(input\)/);
  assert.match(source, /function isWhatsAppDeletedMessagePlaceholderText\(value\)/);
  assert.match(source, /deletedMessageKeys\[seenKey\]/);
  assert.match(source, /deletedAt: deleted \? occurredAt : undefined/);
  assert.match(source, /prepareWhatsAppComposerTextSelection\(inputNode, true\)/);
  assert.match(source, /if \(preserveFocus\) \{\n\s*return false;\n\s*\}/);
  assert.match(source, /bridge\.injectComposerText\(\{/);
  assert.match(source, /waitForWhatsAppComposerWriteFrame/);
  assert.match(source, /whatsappComposerTextsEqual\(readWhatsAppComposerText\(inputNode\), normalizedText\)/);
  assert.match(source, /function setOutgoingReplayGuard\(inputNode, allowedTextOverride\)/);
  assert.match(source, /function waitForWhatsAppNativeSendButton\(inputNode, expectedText\)/);
  assert.match(source, /function canReplayWhatsAppNativeText\(inputNode, expectedText\)/);
  assert.match(source, /setWhatsAppComposerInputText\(inputNode, '', \{\n\s*preserveFocus: true,\n\s*source: 'native_composer_cleanup'\n\s*\}\)/);
  assert.match(source, /setWhatsAppComposerInputTextImmediately\(inputNode, '', \{\n\s*preserveFocus: true,\n\s*source: 'queued_send_clear_native_source_immediate'\n\s*\}\)/);
  assert.match(source, /source: 'queued_send_clear_native_source_host'/);
  assert.match(source, /forceHost: true/);
  assert.match(source, /queued_send_clear_verified/);
  assert.match(source, /scheduleResidualClear\(inputNode, 'queued_send_clear_native_source_residual'\)/);
  assert.match(source, /setWhatsAppComposerInputText\(inputNode, '', \{\n\s*preserveFocus: true,\n\s*source: 'post_send_native_residue_cleanup'\n\s*\}\)/);
  assert.match(source, /function scheduleWhatsAppNativeComposerIdleCleanup\(inputNode, reason, delayMs\)/);
  assert.match(source, /function readWhatsAppNativeOutgoingSourceText\(inputNode\)/);
  assert.match(source, /function installWhatsAppInternalMediaSendInterceptor\(reason\)/);
  assert.match(source, /function installWhatsAppInternalMediaPayloadSendInterceptor\(reason\)/);
  assert.match(source, /function captureWhatsAppInternalMediaCaptionIntent\(invocation\)/);
  assert.match(source, /function captureWhatsAppInternalMediaPayloadCaptionIntent\(invocation\)/);
  assert.match(source, /function buildWhatsAppInternalMediaSendReplayArgs\(argsLike, sendText\)/);
  assert.match(source, /function buildWhatsAppInternalMediaPayloadReplayArgs\(argsLike, sendText\)/);
  assert.match(source, /whatsapp_internal_media_caption_intent_captured/);
  assert.match(source, /whatsapp_internal_media_caption_send_invoked/);
  assert.match(source, /whatsapp_internal_media_payload_caption_intent_captured/);
  assert.match(source, /whatsapp_internal_media_payload_caption_send_invoked/);
  assert.match(source, /whatsappOriginalMediaSendInvocation/);
  assert.match(source, /whatsappOriginalMediaPayloadSendInvocation/);
  assert.match(source, /whatsAppInternalMediaSendBypassDepth \+= 1/);
  assert.match(source, /whatsAppInternalMediaPayloadSendBypassDepth \+= 1/);
  assert.match(source, /function interceptWhatsAppMediaCaptionDomSendEvent\(event, targetNode, trigger\)/);
  assert.match(source, /function prepareAndReplayWhatsAppMediaCaptionDomSend\(input\)/);
  assert.match(source, /function resolveWhatsAppMediaCaptionTargetSendButton\(root, targetNode\)/);
  assert.match(source, /const directSendButton = resolveWhatsAppMediaCaptionTargetSendButton\(root, targetNode\)/);
  assert.match(source, /trigger === 'media_caption_keyboard'/);
  assert.match(source, /source: 'whatsapp_media_caption_dom_write'/);
  assert.match(source, /forceHost: true/);
  assert.match(source, /inputNode\.textContent = '';\n\s*dispatchComposerInputEvents\(inputNode\);\n\s*await waitForWhatsAppComposerWriteFrame\(\)/);
  assert.match(source, /whatsapp_media_caption_dom_intercepted/);
  assert.match(source, /whatsapp_media_caption_dom_replay_click/);
  assert.match(source, /media_caption_click/);
  assert.match(source, /media_caption_keyboard/);
  assert.match(source, /skipComposerClearOnEnqueue: true/);
  assert.match(source, /const sessionSnapshot = input && input\.sessionSnapshot \? input\.sessionSnapshot : readConversationSnapshot\(\)/);
  assert.match(source, /conversationId: normalizeText\(sessionSnapshot && sessionSnapshot\.conversationId\)/);
  assert.match(source, /native_composer_cleanup_deferred/);
  assert.match(source, /scheduleWhatsAppNativeComposerIdleCleanup\(nativeInput, 'managed_composer_input_idle_cleanup', 900\)/);
  assert.match(source, /scheduleWhatsAppNativeComposerIdleCleanup\(inputNode, 'managed_composer_ensure_idle_cleanup', 1100\)/);
  assert.doesNotMatch(source, /setWhatsAppManagedComposerState\('translating', 'managed_composer_preview_loading'/);
  assert.match(source, /updateOutgoingSendDiagnostics\('managed_composer_preview_loading'/);
  assert.match(source, /function isWhatsAppTranslationPreviewRequestCurrent\(inputNode, requestToken, requestFingerprint, sourceText, context, activeProvider, composerTranslationChannel, phase\)/);
  assert.match(source, /const currentSourceText = normalizeContentText\(readWhatsAppOutgoingSourceText\(inputNode\)\)/);
  assert.match(source, /focusWhatsAppManagedComposerCaretAtEnd\(managedInput\)/);
  assert.match(source, /lastNativeSendButtonWaitAttempts/);
  assert.match(source, /lastNativeSendButtonWaitResult/);
  assert.match(source, /function ensureWhatsAppManagedComposer\(inputNode\)/);
  assert.match(source, /function readWhatsAppOutgoingSourceText\(inputNode\)/);
  assert.match(source, /function handleWhatsAppManagedComposerSend\(event, inputNode, trigger\)/);
  assert.match(source, /const managedComposerDrafts = window\.__kt4WhatsAppManagedComposerDrafts instanceof Map/);
  assert.match(source, /class="kt4-whatsapp-managed-composer-input"/);
  assert.match(source, /class="kt4-whatsapp-managed-composer-send"/);
  assert.match(source, /function syncWhatsAppManagedComposerLayout\(inputNode, reason\)/);
  assert.match(source, /function findWhatsAppManagedComposerInputFrame\(inputNode, rightActionRect\)/);
  assert.match(source, /findWhatsAppManagedComposerInputFrame\(nativeInput, rightActionRect\)/);
  assert.match(source, /const plausibleHeight = rect\.height >= 36 && rect\.height <= 72/);
  assert.match(source, /Math\.max\(0, 120 - actionCenterDelta \* 8\)/);
  assert.match(source, /function measureWhatsAppManagedComposerTextareaHeight\(inputNode, minHeightFallback, maxVisibleLines\) \{/);
  assert.match(source, /function resizeWhatsAppManagedComposerInput\(inputNode, reason\) \{/);
  assert.match(source, /const measured = measureWhatsAppManagedComposerTextareaHeight\(inputNode, 44, 5\)/);
  assert.match(source, /resizeWhatsAppManagedComposerInput\(textarea, 'managed_composer_ready_auto_height'\)/);
  assert.match(source, /resizeWhatsAppManagedComposerInput\(managedComposerInput, 'managed_composer_input_auto_height'\)/);
  assert.match(source, /resizeWhatsAppManagedComposerInput\(input, 'managed_composer_restore_auto_height'\)/);
  assert.match(source, /resizeWhatsAppManagedComposerInput\(input, 'managed_composer_clear_auto_height'\)/);
  assert.match(source, /managedHeight: Math\.round\(managedHeight\)/);
  assert.match(source, /const managedComposerAutoGrow = managedHeight > 50/);
  assert.match(source, /footer\.style\.setProperty\('min-height', footerMinHeight\.toFixed\(1\) \+ 'px', 'important'\)/);
  assert.match(source, /shell\.style\.setProperty\('--kt4-managed-send-top'/);
  assert.match(source, /top: var\(--kt4-managed-send-top, 2px\) !important;/);
  assert.match(source, /\.kt4-whatsapp-managed-composer-input \{[\s\S]*max-height: 124px !important;/);
  assert.match(source, /function updateWhatsAppManagedComposerSendButton\(inputNode, reason\)/);
  assert.match(source, /function ensureWhatsAppManagedComposerLayoutObservers\(footer, inputNode\)/);
  assert.match(source, /new MutationObserver/);
  assert.match(source, /window\.addEventListener\('resize', managedComposerResizeHandler, true\)/);
  assert.match(source, /if \(isKt4OwnedNode\(candidate\)\)/);
  assert.match(source, /isEventInsideWhatsAppComposer\(candidate, inputNode\) && !explicitSend/);
  assert.doesNotMatch(source, /\.kt4-whatsapp-managed-composer-shell\s*\{[^}]*left:\s*64px/s);
  assert.doesNotMatch(source, /\.kt4-whatsapp-managed-composer-shell\s*\{[^}]*right:\s*64px/s);
  assert.match(source, /kt4-whatsapp-native-composer-proxied/);
  assert.match(source, /let managedComposerNativeSendButton = null/);
  assert.match(source, /function markWhatsAppNativeSendButtonProxied\(sendButton\)/);
  assert.match(source, /kt4-whatsapp-native-send-proxied/);
  assert.match(source, /markWhatsAppNativeSendButtonProxied\(rightAction\)/);
  assert.match(source, /rightActionRect\.top - footerRect\.top - top/);
  assert.match(source, /height = Math\.max\(managedHeight, Math\.max\(44, Math\.min\(124, nativeRect\.height\)\)\)/);
  assert.match(source, /top = nativeRect\.top - footerRect\.top \+ nativeRect\.height - height/);
  assert.match(source, /rightActionRect\.top - footerRect\.top \+ rightActionRect\.height \/ 2 - height \/ 2/);
  assert.match(source, /layoutMode = 'native-action-row'/);
  assert.doesNotMatch(source, /nativeRect\.height \+ 18/);
  assert.match(liveSnippet, /let preparedTranslation = input\.preparedTranslation \|\| prepareRequest\.preparedTranslation/);
  assert.match(source, /provider: activePreviewProvider === 'ai-context' \? 'ai-context' : context\.selectedProvider/);
  assert.match(source, /const outgoingSendQueue = Array\.isArray\(window\.__kt4WhatsAppOutgoingSendQueue\)/);
  assert.match(source, /async function processWhatsAppOutgoingSendQueue\(\)/);
  assert.match(source, /let outgoingSendRetryTimer = 0/);
  assert.match(source, /function queueWhatsAppOutgoingSendChannelRetry\(input, reason\) \{/);
  assert.match(source, /input\.status = 'send_channel_pending'/);
  assert.match(source, /function upsertWhatsAppOutgoingSendQueueItem\(input, position\)/);
  assert.match(source, /input\.nextSendChannelRetryAt = input\.lastSendChannelRetryAt \+ retryDelayMs/);
  assert.match(source, /if \(queuedInput\.status === 'send_channel_pending'\) \{/);
  assert.match(source, /scheduleWhatsAppOutgoingSendQueueRetry\('send_channel_pending_wait', nextRetryAt - nowMs\)/);
  assert.match(source, /if \(queuedInput\.status === 'send_channel_pending'\) \{\n\s*break;\n\s*\}/);
  assert.match(source, /function enqueueWhatsAppOutgoingSend\(input\)/);
  assert.match(source, /const nativeSourceText = input && input\.inputNode instanceof HTMLElement/);
  assert.match(source, /clearWhatsAppComposerAfterQueuedSend\(input && input\.inputNode, queuedInput\.sourceText, nativeSourceText\)/);
  assert.match(source, /function requestWhatsAppOutgoingTranslationForQueuedSend\(prepareRequest, context\)/);
  assert.match(liveSnippet, /setWhatsAppOutgoingSendStatus\(input\.inputNode, '正在翻译，完成后自动发送', 'loading'/);
  assert.match(liveSnippet, /preparedTranslation = await requestWhatsAppOutgoingTranslationForQueuedSend\(prepareRequest, context\)/);
  assert.match(source, /function shouldSuppressDuplicateWhatsAppOutgoingSend\(input, sourceText\)/);
  assert.match(source, /input\.translatedText = sendText/);
  assert.match(source, /releaseWhatsAppOutgoingSendDedupeLock\(input, 'whatsapp_internal_sent'\)/);
  assert.match(source, /function scheduleWhatsAppPostSendObservationRefresh\(reason\)/);
  assert.doesNotMatch(liveSnippet, /译文还未准备好，请稍后重试/);
  assert.match(liveSnippet, /mode: 'send_first_async_report'/);
  assert.doesNotMatch(liveSnippet, /bridge\.prepareOutgoing\(prepareRequest\)/);
  assert.match(source, /currentInputText === normalizeContentText\(outgoingStatus\.sendText \|\| ''\)/);
  assert.match(source, /sendText:\s*details && typeof details\.sendText === 'string'\s*\?\s*normalizeContentText\(details\.sendText\)/);
  assert.match(source, /setWhatsAppOutgoingSendStatus\(input\.inputNode, quoteBlocked \? failureReason : '发送未完成，请重试', 'error'/);
  assert.match(source, /installWhatsAppInternalTextSendInterceptor\('queued_send_before_internal_send'\)/);
  assert.match(source, /installWhatsAppInternalMediaSendInterceptor\('queued_send_before_internal_send'\)/);
  assert.match(source, /if \(!quoteBlocked && queueWhatsAppOutgoingSendChannelRetry\(input, outgoingSendDiagnostics\.lastInternalSendFailureReason \|\| 'native_send_invocation_unavailable'\)\)/);
  assert.match(source, /function invokeWhatsAppOriginalTextSendInvocation\(textInvocation, sendText, quoteContext, input, conversationId, chatId, phase\)/);
  assert.match(source, /const shouldDeferOriginalTextInvocation = normalizeText\(input && input\.trigger\) === 'whatsapp_internal_text'/);
  assert.match(source, /typeof textInvocation\.originalTextSendMethod === 'function' && !shouldDeferOriginalTextInvocation/);
  assert.match(source, /typeof textInvocation\.originalTextSendMethod === 'function' && shouldDeferOriginalTextInvocation/);
  assert.match(source, /'after_generic'/);
  assert.match(source, /function resolveWhatsAppOutgoingReplayStatusMessage\(prepareRequest, prepareResult\)/);
  assert.match(source, /sourceRoot && targetRoot && sourceRoot === targetRoot/);
  assert.match(liveSnippet, /setWhatsAppOutgoingSendStatus\(input\.inputNode, resolveWhatsAppOutgoingReplayStatusMessage\(prepareRequest, prepareResult\), 'ready'/);
  assert.match(liveSnippet, /clearWhatsAppManagedComposerDraft\(prepareRequest\.conversationId\)/);
  assert.match(source, /setWhatsAppOutgoingSendStatus\(input\.inputNode, '发送校验失败，已阻止发送', 'error', \{ queueStatus: true \}\)/);
  assert.doesNotMatch(liveSnippet, /发送前翻译中/);
  assert.match(source, /async function triggerWhatsAppInternalOutgoingSend\(input, prepareRequest, prepareResult\)/);
  assert.match(liveSnippet, /const sent = await triggerWhatsAppInternalOutgoingSend\(input, prepareRequest, prepareResult\)/);
  assert.match(liveSnippet, /clearWhatsAppManagedComposerDraft\(prepareRequest\.conversationId\)/);
  assert.match(liveSnippet, /scheduleWhatsAppPostSendObservationRefresh\('whatsapp_internal_sent'\)/);
  assert.match(liveSnippet, /rememberPendingOutgoingSentEcho\(\{/);
  assert.match(liveSnippet, /removePendingOutgoingSentEcho\(pendingEcho, 'internal_send_failed'\)/);
  assert.ok(
    liveSnippet.indexOf('const pendingEcho = rememberPendingOutgoingSentEcho({') <
      liveSnippet.indexOf('const sent = await triggerWhatsAppInternalOutgoingSend(input, prepareRequest, prepareResult)')
  );
  assert.doesNotMatch(liveSnippet, /setWhatsAppComposerInputText\(replayInputNode, sendText/);
  assert.doesNotMatch(liveSnippet, /queued_send_replay_write/);
  assert.doesNotMatch(liveSnippet, /triggerNativeOutgoingSend\(replayInputNode/);
  assert.match(source, /stopNativeOutgoingSendEvent\(event\)/);
  assert.match(source, /event\.__kt4OutgoingSendIntercepted/);
  assert.match(source, /const existingFailureIndex = outgoingSendQueueFailures\.findIndex/);
  assert.match(source, /outgoingSendQueueFailures\.splice\(existingFailureIndex, 1\)/);
  assert.match(source, /shouldPreserveSpecificReason/);
  assert.match(source, /inputNode\.addEventListener\('keydown', outgoingSendBoundInputKeydownHandler, true\)/);
  assert.match(source, /window\.addEventListener\('click', handleOutgoingSendWindowClick, true\)/);
  assert.match(source, /window\.addEventListener\('keydown', outgoingSendGlobalKeydownHandler, true\)/);
  assert.match(source, /window\.addEventListener\('beforeinput', outgoingSendGlobalBeforeInputHandler, true\)/);
  assert.match(source, /emit\('outgoing_send_state', payload\)/);
  assert.doesNotMatch(liveSnippet, /requestSendGate/);
});

test('local whatsapp queued send keeps translated text out of native composer replay', () => {
  const source = fs.readFileSync(path.join(__dirname, '../src/local-plugin-artifacts.ts'), 'utf8');
  const queuedPreviewStart = source.indexOf('async function requestWhatsAppOutgoingTranslationPreviewForQueuedSend(prepareRequest, context, options) {');
  const prepareStart = source.indexOf('async function prepareAndReplayOutgoingSend(input) {', source.indexOf('const whatsappAdapterRuntime = String.raw`'));
  const renderStart = source.indexOf('async function renderWhatsAppTranslationPreview(shell, inputNode) {');
  assert.notEqual(queuedPreviewStart, -1);
  assert.notEqual(prepareStart, -1);
  assert.notEqual(renderStart, -1);

  const queuedPreviewSnippet = source.slice(queuedPreviewStart, source.indexOf('async function requestWhatsAppOutgoingTranslationForQueuedSend', queuedPreviewStart));
  const prepareSnippet = source.slice(prepareStart, prepareStart + 22000);
  const renderSnippet = source.slice(renderStart, renderStart + 1200);

  assert.doesNotMatch(queuedPreviewSnippet, /rememberWhatsAppPreparedOutgoingTranslation\(/);
  assert.match(source, /const outgoingSendReplayPreviewGuard =/);
  assert.match(renderSnippet, /isWhatsAppQueuedReplayPreviewMuted\(inputNode\)/);
  assert.match(prepareSnippet, /triggerWhatsAppInternalOutgoingSend\(input, prepareRequest, prepareResult\)/);
  assert.match(prepareSnippet, /queueStatus:\s*true/);
  assert.doesNotMatch(prepareSnippet, /beginWhatsAppQueuedReplayPreviewGuard\(replayInputNode, sourceText, sendText\)/);
  assert.doesNotMatch(prepareSnippet, /scheduleWhatsAppQueuedReplayDraftRestore\(replayInputNode/);
  assert.doesNotMatch(prepareSnippet, /setWhatsAppComposerInputText\(replayInputNode, sendText/);
  assert.doesNotMatch(prepareSnippet, /queued_send_replay_write/);
});

test('local whatsapp internal send preserves multiline text while fingerprinting outgoing intents', () => {
  const source = fs.readFileSync(path.join(__dirname, '../src/local-plugin-artifacts.ts'), 'utf8');
  const runtimeStart = source.indexOf('const whatsappAdapterRuntime = String.raw`');
  assert.notEqual(runtimeStart, -1);
  const mediaCaptionStart = source.indexOf('function resolveWhatsAppInternalMediaCaptionFromArgs(argsLike) {', runtimeStart);
  const mediaFingerprintStart = source.indexOf('function buildWhatsAppInternalMediaSendIntentFingerprint(argsLike, sourceText, sessionSnapshot) {', runtimeStart);
  const mediaPayloadCaptionStart = source.indexOf('function resolveWhatsAppInternalMediaPayloadCaptionFromArgs(argsLike) {', runtimeStart);
  const mediaPayloadFingerprintStart = source.indexOf('function buildWhatsAppInternalMediaPayloadIntentFingerprint(argsLike, sourceText, sessionSnapshot) {', runtimeStart);
  const textStart = source.indexOf('function resolveWhatsAppInternalTextSendTextFromArgs(argsLike) {', runtimeStart);
  const textFingerprintStart = source.indexOf('function buildWhatsAppInternalTextSendIntentFingerprint(argsLike, sourceText, sessionSnapshot) {', runtimeStart);
  assert.notEqual(mediaCaptionStart, -1);
  assert.notEqual(mediaFingerprintStart, -1);
  assert.notEqual(mediaPayloadCaptionStart, -1);
  assert.notEqual(mediaPayloadFingerprintStart, -1);
  assert.notEqual(textStart, -1);
  assert.notEqual(textFingerprintStart, -1);

  const mediaCaptionSnippet = source.slice(mediaCaptionStart, source.indexOf('function patchWhatsAppInternalMediaCaptionObject', mediaCaptionStart));
  const mediaFingerprintSnippet = source.slice(mediaFingerprintStart, source.indexOf('function resolveWhatsAppInternalGenericSendAction', mediaFingerprintStart));
  const mediaPayloadCaptionSnippet = source.slice(mediaPayloadCaptionStart, source.indexOf('function patchWhatsAppInternalMediaPayloadMessage', mediaPayloadCaptionStart));
  const mediaPayloadFingerprintSnippet = source.slice(mediaPayloadFingerprintStart, source.indexOf('function resolveWhatsAppInternalTextSendTextFromArgs', mediaPayloadFingerprintStart));
  const textSnippet = source.slice(textStart, source.indexOf('function patchWhatsAppInternalTextSendArgValue', textStart));
  const textFingerprintSnippet = source.slice(textFingerprintStart, source.indexOf('function isDuplicateWhatsAppInternalTextSendIntent', textFingerprintStart));

  assert.match(mediaCaptionSnippet, /const caption = normalizeContentText\(/);
  assert.doesNotMatch(mediaCaptionSnippet, /const caption = normalizeText\(/);
  assert.match(mediaFingerprintSnippet, /textHash: hashString\(normalizeContentText\(sourceText\)\)/);
  assert.doesNotMatch(mediaFingerprintSnippet, /textHash: hashString\(normalizeText\(sourceText\)\)/);
  assert.match(mediaPayloadCaptionSnippet, /return normalizeContentText\(/);
  assert.doesNotMatch(mediaPayloadCaptionSnippet, /return normalizeText\(/);
  assert.match(mediaPayloadFingerprintSnippet, /textHash: hashString\(normalizeContentText\(sourceText\)\)/);
  assert.doesNotMatch(mediaPayloadFingerprintSnippet, /textHash: hashString\(normalizeText\(sourceText\)\)/);
  assert.match(textSnippet, /return normalizeContentText\(args\[index\]\)/);
  assert.match(textSnippet, /const body = normalizeContentText\(/);
  assert.match(textSnippet, /const nestedBody = normalizeContentText\(/);
  assert.doesNotMatch(textSnippet, /return normalizeText\(args\[index\]\)/);
  assert.doesNotMatch(textSnippet, /const body = normalizeText\(/);
  assert.doesNotMatch(textSnippet, /const nestedBody = normalizeText\(/);
  assert.match(textFingerprintSnippet, /textHash: hashString\(normalizeContentText\(sourceText\)\)/);
  assert.doesNotMatch(textFingerprintSnippet, /textHash: hashString\(normalizeText\(sourceText\)\)/);
});

test('local whatsapp queued send suspends translated tasks until original conversation is active', () => {
  const source = fs.readFileSync(path.join(__dirname, '../src/local-plugin-artifacts.ts'), 'utf8');
  const runtimeStart = source.indexOf('const whatsappAdapterRuntime = String.raw`');
  const processStart = source.indexOf('async function processWhatsAppOutgoingSendQueue()', runtimeStart);
  const prepareStart = source.indexOf('async function prepareAndReplayOutgoingSend(input) {', runtimeStart);
  assert.notEqual(runtimeStart, -1);
  assert.notEqual(processStart, -1);
  assert.notEqual(prepareStart, -1);

  const processSnippet = source.slice(processStart, processStart + 3600);
  const prepareSnippet = source.slice(prepareStart, prepareStart + 23000);

  assert.match(source, /function refreshWhatsAppOutgoingSendQueueConversationState\(reason\)/);
  assert.match(source, /function scheduleWhatsAppOutgoingSuspendedQueueResume\(reason, delayMs\)/);
  assert.match(source, /function isWhatsAppOutgoingSendTaskDeferredForConversation\(item\)/);
  assert.match(source, /scheduleWhatsAppOutgoingSuspendedQueueResume\('managed_composer_conversation_changed', 160\)/);
  assert.match(source, /refreshWhatsAppOutgoingSendQueueConversationState\('translation_preview_context'\)/);
  assert.match(source, /conversationId: normalizeText\(sessionSnapshot && sessionSnapshot\.conversationId\)/);
  assert.match(processSnippet, /isWhatsAppOutgoingSendTaskDeferredForConversation\(queuedInput\)/);
  assert.match(processSnippet, /queued_send_deferred_for_conversation/);
  assert.match(prepareSnippet, /input\.preparedTranslation \|\| prepareRequest\.preparedTranslation/);
  assert.match(prepareSnippet, /input\.status = 'translated_suspended'/);
  assert.match(prepareSnippet, /outgoingSendQueue\.push\(input\)/);
  assert.match(prepareSnippet, /queued_translated_suspended/);
  assert.match(prepareSnippet, /input\.sendAttemptId = 'whatsapp-send-attempt-/);
  assert.match(source, /retryWhatsAppOutgoingSendQueueItem\(item\.queueId, ''\)/);
  assert.match(source, /item\.__kt4ManualRetry = true/);
  assert.match(source, /!\(input && input\.__kt4ManualRetry\)/);
  assert.doesNotMatch(prepareSnippet, /setWhatsAppComposerInputText\(replayInputNode, sendText/);
  assert.doesNotMatch(prepareSnippet, /queued_send_replay_write/);
});

test('local whatsapp queued send forbids host injection composer replay', () => {
  const source = fs.readFileSync(path.join(__dirname, '../src/local-plugin-artifacts.ts'), 'utf8');
  const runtimeStart = source.indexOf('const whatsappAdapterRuntime = String.raw`');
  const prepareStart = source.indexOf('async function prepareAndReplayOutgoingSend(input) {', runtimeStart);
  assert.notEqual(runtimeStart, -1);
  assert.notEqual(prepareStart, -1);
  const prepareSnippet = source.slice(prepareStart, prepareStart + 24000);

  assert.match(source, /window\.__kt4ForceWhatsAppMessageDisplayTranslationProbe = \(\) => \{/);
  assert.match(source, /async function triggerWhatsAppInternalOutgoingSend\(input, prepareRequest, prepareResult\)/);
  assert.match(source, /requireWhatsAppRuntimeModule\('WAWebSendTextMsgChatAction'\)/);
  assert.match(source, /requireWhatsAppRuntimeModule\('WAWebChatCollection'\)/);
  assert.match(source, /!hasWhatsAppInternalSendMethod\(store\.SendMessage\)/);
  assert.match(source, /store\.SendMessageSource = 'WAWebSendTextMsgChatAction'/);
  assert.match(source, /const actionMethods = \['sendTextMsgToChat', 'addAndSendTextMsg'/);
  assert.match(source, /function isBlockedWhatsAppQueuedComposerWrite\(text, options\)/);
  assert.match(source, /queued_composer_write_blocked/);
  assert.match(prepareSnippet, /const sent = await triggerWhatsAppInternalOutgoingSend\(input, prepareRequest, prepareResult\)/);
  assert.match(prepareSnippet, /native_send_invocation_unavailable/);
  assert.doesNotMatch(prepareSnippet, /const replayInputNode = getWhatsAppManagedComposerNativeInput\(input\.inputNode\)/);
  assert.doesNotMatch(prepareSnippet, /input\.inputNode = replayInputNode/);
  assert.doesNotMatch(prepareSnippet, /await setWhatsAppComposerInputText\(replayInputNode, sendText/);
  assert.doesNotMatch(prepareSnippet, /queued_send_replay_write/);
  assert.doesNotMatch(prepareSnippet, /triggerNativeOutgoingSend\(replayInputNode/);
  assert.doesNotMatch(prepareSnippet, /shouldRestoreNativeDraftAfterReplay/);
  assert.doesNotMatch(prepareSnippet, /nativeDraftBeforeReplay/);
});

test('local whatsapp translation preview specified source follows desktop UI locale', () => {
  const source = fs.readFileSync(path.join(__dirname, '../src/local-plugin-artifacts.ts'), 'utf8');
  const runtimeStart = source.indexOf('const whatsappAdapterRuntime = String.raw`');
  assert.notEqual(runtimeStart, -1);
  const runtimeSnippet = source.slice(runtimeStart);

  assert.match(runtimeSnippet, /WHATSAPP_TRANSLATION_PREVIEW_UI_SOURCE_LANGUAGES/);
  assert.match(runtimeSnippet, /'ja-JP': \{ lang: 'ja-JP', label: '日本語' \}/);
  assert.match(runtimeSnippet, /my: \{ lang: 'my', label: 'မြန်မာ' \}/);
  assert.match(runtimeSnippet, /window\.__kt4DesktopUiLocale \|\|/);
  assert.match(runtimeSnippet, /function resolveWhatsAppTranslationPreviewSpecifiedSourceLang\(context\)/);
  assert.match(runtimeSnippet, /return resolveWhatsAppTranslationPreviewSpecifiedSourceLang\(context\)/);
  assert.match(runtimeSnippet, /function resolveWhatsAppTranslationPreviewBackwardTargetUiLanguage\(\)/);
  assert.match(runtimeSnippet, /function resolveWhatsAppTranslationPreviewBackwardTargetUiLabel\(\)/);
  assert.match(runtimeSnippet, /backwardTargetLang: translationPreviewMode === 'backward' \? resolveWhatsAppTranslationPreviewBackwardTargetUiLanguage\(\) : ''/);
  assert.match(runtimeSnippet, /const backwardTargetLang = resolveWhatsAppTranslationPreviewBackwardTargetUiLanguage\(\);/);
  assert.match(runtimeSnippet, /areWhatsAppTranslationPreviewLanguagesEquivalent\(context\.targetLang, backwardTargetLang\)/);
  assert.match(runtimeSnippet, /sourceLang: backwardTargetLang,/);
  assert.match(runtimeSnippet, /回译到界面语言：/);
  assert.doesNotMatch(runtimeSnippet, /function resolveWhatsAppTranslationPreviewBackwardTargetSourceLang/);
  assert.doesNotMatch(runtimeSnippet, /回译到检测源语言/);
  assert.match(runtimeSnippet, /__kt4WhatsAppTranslationPreviewSourceLocaleListenerInstalled/);
  assert.doesNotMatch(runtimeSnippet, /data-kt4-preview-source-mode="specified">简体中文<\/button>/);
});

test('local whatsapp live observer keeps outgoing source metadata across preview and archive paths', () => {
  const source = fs.readFileSync(path.join(__dirname, '../src/local-plugin-artifacts.ts'), 'utf8');
  const runtimeStart = source.indexOf('const whatsappAdapterRuntime = String.raw`');
  assert.notEqual(runtimeStart, -1);
  const pendingStart = source.indexOf('function rememberPendingOutgoingSentEcho(input) {', runtimeStart);
  const resolveStart = source.indexOf('function resolvePendingOutgoingSentEcho(payload, options) {', runtimeStart);
  const cacheStart = source.indexOf('function rememberOutgoingSentEchoCache(entry) {', runtimeStart);
  const displayPayloadStart = source.indexOf('function buildWhatsAppMessageDisplayPayload(root, sessionSnapshot) {', runtimeStart);
  const candidateStart = source.indexOf('function collectWhatsAppMessageDisplayTranslationCandidates(sessionSnapshot) {', runtimeStart);
  const warmupStart = source.indexOf('function scheduleWhatsAppMessageDisplayTranslationWarmup(reason) {', runtimeStart);
  const observeStart = source.indexOf('async function observeMessages(snapshot, candidateRoots) {', runtimeStart);
  const mutationStart = source.indexOf('function isWhatsAppMessageAreaMutationRecord(record) {', runtimeStart);
  assert.notEqual(pendingStart, -1);
  assert.notEqual(resolveStart, -1);
  assert.notEqual(cacheStart, -1);
  assert.notEqual(displayPayloadStart, -1);
  assert.notEqual(candidateStart, -1);
  assert.notEqual(warmupStart, -1);
  assert.notEqual(observeStart, -1);
  assert.notEqual(mutationStart, -1);
  const pendingSnippet = source.slice(pendingStart, pendingStart + 2200);
  const resolveSnippet = source.slice(resolveStart, resolveStart + 1800);
  const cacheSnippet = source.slice(cacheStart, cacheStart + 2400);
  const displayPayloadSnippet = source.slice(displayPayloadStart, displayPayloadStart + 2600);
  const candidateSnippet = source.slice(candidateStart, candidateStart + 18000);
  const warmupSnippet = source.slice(warmupStart, warmupStart + 4800);
  const observeSnippet = source.slice(observeStart, observeStart + 2600);
  const mutationSnippet = source.slice(mutationStart, mutationStart + 1600);

  assert.match(source, /window\.__kt4WhatsAppOutgoingSentEchoCache = outgoingSentEchoCache/);
  assert.match(cacheSnippet, /outgoingSentEchoCache\.set\(key/);
  assert.match(cacheSnippet, /resolveCachedOutgoingSentEcho\(payload\)/);
  assert.match(cacheSnippet, /client:' \+ payload\.conversationId \+ ':' \+ clientMessageId/);
  assert.match(cacheSnippet, /outgoingEchoTextsMatch\(cached, messageText\)/);
  assert.match(pendingSnippet, /const pendingEcho = \{/);
  assert.match(pendingSnippet, /rememberOutgoingSentEchoCache\(pendingEcho\)/);
  assert.match(resolveSnippet, /const consume = !\(options && options\.consume === false\)/);
  assert.match(resolveSnippet, /if \(consume\) \{/);
  assert.match(resolveSnippet, /rememberOutgoingSentEchoCache\(pending\)/);
  assert.match(source, /function writePendingOutgoingSentEchoDataset\(node, pendingEcho, observedText\) \{/);
  assert.match(source, /function applyPersistedOutgoingSentEchoDatasetToPayload\(payload, node\) \{/);
  assert.match(source, /\['kt4Provider', pendingEcho\.provider\]/);
  assert.match(source, /payload\.provider = normalizeText\(node\.dataset\.kt4Provider \|\| ''\) \|\| payload\.provider/);
  assert.match(displayPayloadSnippet, /applyPersistedOutgoingSentEchoDatasetToPayload\(payload, root\)/);
  assert.match(displayPayloadSnippet, /consume: false/);
  assert.match(displayPayloadSnippet, /resolveCachedOutgoingSentEcho\(payload\)/);
  assert.match(displayPayloadSnippet, /writePendingOutgoingSentEchoDataset\(root, resolvedEcho, text\)/);
  assert.match(candidateSnippet, /applyPersistedOutgoingSentEchoDatasetToPayload\(payload, root\)/);
  assert.match(candidateSnippet, /consume: false/);
  assert.match(candidateSnippet, /resolveCachedOutgoingSentEcho\(payload\)/);
  assert.match(candidateSnippet, /renderWhatsAppOutgoingSourceMessageDisplayIfAvailable\(root, payload, targetLang, nowMs\)/);
  assert.match(candidateSnippet, /sourceText: payload\.sourceText/);
  assert.match(candidateSnippet, /resolveWhatsAppMessageDisplayNonLinguisticSkipReason\(text\)/);
  assert.match(source, /function renderWhatsAppOutgoingSourceMessageDisplayIfAvailable\(root, payload, targetLang, nowMs\)/);
  assert.match(source, /function resolveWhatsAppMessageDisplayNonLinguisticSkipReason\(text\)/);
  assert.match(source, /function shouldBypassWhatsAppSkippedMessageDisplayCache\(cached, payload, targetLang\)/);
  assert.match(source, /shouldBypassWhatsAppSkippedMessageDisplayCache\(cached, payload, targetLang\)/);
  assert.match(source, /reasonCode !== 'outgoing_source_same_as_visible'/);
  assert.match(source, /reasonCode: 'runtime_outgoing_source'/);
  assert.match(source, /provider: 'archive-source'/);
  assert.match(source, /let messageDisplayTranslationWarmupLastScheduledAt = 0/);
  assert.match(source, /function resolveWhatsAppMessageDisplayTranslationWarmupDelays\(baseReason\)/);
  assert.match(source, /return \[0, 180, 520\]/);
  assert.match(source, /return \[0, 720\]/);
  assert.match(source, /return \[0, 360, 1200\]/);
  assert.match(warmupSnippet, /const delays = resolveWhatsAppMessageDisplayTranslationWarmupDelays\(baseReason\)/);
  assert.match(warmupSnippet, /messageDisplayTranslationWarmupListInteractionDeferredSince/);
  assert.match(warmupSnippet, /listInteractionDeferredWarmupCount/);
  assert.match(warmupSnippet, /baseReason === 'message_area_mutation'/);
  assert.match(warmupSnippet, /baseReason === 'outgoing_realtime_observation'/);
  assert.match(warmupSnippet, /scheduleWhatsAppMessageDisplayTranslationOverlay\(delay === 0 \? 0 : 20, baseReason\)/);
  assert.match(observeSnippet, /applyPersistedOutgoingSentEchoDatasetToPayload\(payload, root\)/);
  assert.match(observeSnippet, /const pendingEcho = resolvePendingOutgoingSentEcho\(payload\)/);
  assert.match(observeSnippet, /resolveCachedOutgoingSentEcho\(payload\)/);
  assert.match(observeSnippet, /writePendingOutgoingSentEchoDataset\(root, resolvedEcho, text\)/);
  assert.match(source, /const WHATSAPP_CONVERSATION_SWITCH_SETTLE_MS = 620/);
  assert.match(source, /const WHATSAPP_CONVERSATION_SWITCH_QUIET_MS = 280/);
  assert.match(source, /const WHATSAPP_CONVERSATION_SWITCH_BACKGROUND_MAX_WAIT_MS = 2200/);
  assert.match(source, /function resolveWhatsAppConversationSwitchBackgroundWaitMs\(reason\)/);
  assert.match(source, /conversationSwitchQuietDeferredCount/);
  assert.match(source, /function markWhatsAppConversationSwitchSettling\(reason\)/);
  assert.match(source, /function isWhatsAppConversationSwitchSettleActive\(reason\)/);
  assert.match(source, /function scheduleWhatsAppConversationSwitchSettledWork\(reason\)/);
  assert.doesNotMatch(source, /realtime\|message_area_mutation\|outgoing\|post_send/);
  assert.match(source, /conversationSwitchDeferredOverlayScheduleCount/);
  assert.match(source, /markWhatsAppConversationSwitchSettling\('session_snapshot'\)/);
  assert.doesNotMatch(source, /scheduleWhatsAppMessageDisplayTranslationWarmup\('session_snapshot'\)/);
  assert.match(source, /scheduleWhatsAppMessageDisplayTranslationWarmup\('outgoing_realtime_observation'\)/);
  assert.match(mutationSnippet, /node\.querySelector\?\.\('\[data-id\]/);
  assert.match(source, /records\.some\(isWhatsAppMessageAreaMutationRecord\)/);
  assert.match(source, /scheduleWhatsAppReceiveObservation\('message_area_mutation'\)/);
  assert.match(source, /dirtyRootCount > 0 \? 80 : 420/);
  assert.match(source, /dirtyRootCount > 0 \? 'message_area_dirty_mutation' : 'message_area_mutation'/);
  assert.doesNotMatch(source, /scheduleWhatsAppMessageDisplayTranslationWarmup\('message_area_mutation'\)/);
  assert.doesNotMatch(source, /#main span, #main div\[role="button"\], #main div\[role="row"\]/);
  assert.doesNotMatch(source, /activeRow instanceof HTMLElement \? normalizeText\(activeRow\.getAttribute\('data-id'\) \|\| activeRow\.textContent/);
});

test('local whatsapp native composer mode disables proxy input by default', () => {
  const source = fs.readFileSync(path.join(__dirname, '../src/local-plugin-artifacts.ts'), 'utf8');
  const mainSource = fs.readFileSync(path.join(__dirname, '../src/index.ts'), 'utf8');
  const runtimeStart = source.indexOf('const whatsappAdapterRuntime = String.raw`');
  assert.notEqual(runtimeStart, -1);
  const proxyStart = source.indexOf('function ensureWhatsAppManagedComposer(inputNode) {', runtimeStart);
  const cleanupStart = source.indexOf('function cleanupWhatsAppManagedComposer(nativeInput, reason) {', runtimeStart);
  const refreshStart = source.indexOf('function refreshWhatsAppTranslationPreviewShell() {', runtimeStart);
  const footerLifecycleStart = source.indexOf('function ensureWhatsAppTranslationPreviewFooterLifecycle(reason) {', runtimeStart);
  const interceptStart = source.indexOf('function interceptNativeOutgoingSendEvent(event, inputNode, sendButton, trigger) {', runtimeStart);
  const prepareStart = source.indexOf('async function prepareAndReplayOutgoingSend(input) {', runtimeStart);
  const readSourceStart = source.indexOf('function readWhatsAppOutgoingSourceText(inputNode) {', runtimeStart);
  const applyStart = source.indexOf('function applyWhatsAppManagedComposerText(args) {', runtimeStart);
  assert.notEqual(proxyStart, -1);
  assert.notEqual(cleanupStart, -1);
  assert.notEqual(refreshStart, -1);
  assert.notEqual(footerLifecycleStart, -1);
  assert.notEqual(interceptStart, -1);
  assert.notEqual(prepareStart, -1);
  assert.notEqual(readSourceStart, -1);
  assert.notEqual(applyStart, -1);
  const proxySnippet = source.slice(proxyStart, proxyStart + 1600);
  const cleanupSnippet = source.slice(cleanupStart, cleanupStart + 3600);
  const refreshSnippet = source.slice(refreshStart, refreshStart + 1100);
  const footerLifecycleSnippet = source.slice(footerLifecycleStart, footerLifecycleStart + 2600);
  const interceptSnippet = source.slice(interceptStart, interceptStart + 2600);
  const prepareSnippet = source.slice(prepareStart, prepareStart + 3600);
  const readSourceSnippet = source.slice(readSourceStart, readSourceStart + 520);
  const applySnippet = source.slice(applyStart, applyStart + 2600);

  assert.match(source, /const whatsAppManagedComposerInputEnabled = false/);
  assert.match(source, /const whatsAppNativeComposerModeReason = 'whatsapp_native_composer_mode'/);
  assert.match(proxySnippet, /if \(!whatsAppManagedComposerInputEnabled\)/);
  assert.match(proxySnippet, /cleanupWhatsAppManagedComposer\(inputNode, whatsAppNativeComposerModeReason\)/);
  assert.match(proxySnippet, /return inputNode instanceof HTMLElement \? inputNode : null/);
  assert.match(cleanupSnippet, /managedComposerShell\.remove\(\)/);
  assert.match(cleanupSnippet, /classList\.remove\('kt4-whatsapp-native-composer-proxied'\)/);
  assert.match(cleanupSnippet, /clearWhatsAppNativeSendButtonProxy\(managedComposerNativeSendButton\)/);
  assert.match(cleanupSnippet, /inputMode: 'native'/);
  assert.match(footerLifecycleSnippet, /const previewInputNode = whatsAppManagedComposerInputEnabled/);
  assert.match(footerLifecycleSnippet, /bindWhatsAppTranslationPreviewInput\(previewInputNode\)/);
  assert.match(refreshSnippet, /cleanupWhatsAppManagedComposer\(inputNode, whatsAppNativeComposerModeReason\)/);
  assert.match(readSourceSnippet, /const managedText = readWhatsAppManagedComposerText\(\)/);
  assert.match(readSourceSnippet, /const nativeText = readWhatsAppNativeOutgoingSourceText\(inputNode\)/);
  assert.match(readSourceSnippet, /return hasContentText\(nativeText\) \? nativeText : managedText/);
  assert.match(applySnippet, /const nativeInput = getWhatsAppManagedComposerNativeInput\(null\)/);
  assert.match(applySnippet, /readWhatsAppComposerText\(nativeInput\)/);
  assert.match(applySnippet, /targetKind: 'native'/);
  assert.match(interceptSnippet, /const nativeText = normalizeContentText\(readWhatsAppComposerText\(inputNode\)\)/);
  assert.match(interceptSnippet, /const sourceText = hasContentText\(nativeText\) \? nativeText : readWhatsAppOutgoingSourceText\(inputNode\)/);
  assert.match(interceptSnippet, /hasContentText\(nativeText\) && whatsAppManagedComposerInputEnabled/);
  assert.match(interceptSnippet, /sendButton,\s*trigger,\s*sourceText/);
  assert.match(prepareSnippet, /const sourceEnvelope = resolveWhatsAppOutgoingSourceEnvelope\(/);
  assert.match(prepareSnippet, /normalizeContentText\(sourceEnvelope && sourceEnvelope\.sourceText\)[\s\S]*normalizeContentText\(input && input\.sourceText\)[\s\S]*readWhatsAppOutgoingSourceText\(input\.inputNode\)/);
  assert.match(prepareSnippet, /if \(!hasContentText\(sourceText\)\)/);
  assert.match(source, /function buildWhatsAppManagedComposerInjectedText\(currentText, insertedText, replaceExisting\) \{/);
  assert.match(source, /window\.__kt4ApplyWhatsAppManagedComposerText = applyWhatsAppManagedComposerText;/);
  assert.match(source, /function getWhatsAppManagedComposerNativeInput\(preferredNode\)/);
  assert.match(source, /inputType !== 'insertParagraph' && inputType !== 'insertLineBreak'/);
  assert.match(source, /isWhatsAppManagedComposerEventTarget\(event && event\.target\)/);
  assert.match(source, /lastProtectiveBlockReason/);
  assert.match(source, /composerTargetKind/);
  assert.match(source, /lastInjectedSource/);
  assert.match(source, /lastInjectedReplaceExisting/);
  assert.match(mainSource, /const readComposerInjectionIntent = \(\) => \{/);
  assert.match(mainSource, /const resolveManagedComposerApply = \(\) => \{/);
  assert.match(mainSource, /typeof window\.__kt4ApplyWhatsAppManagedComposerText === 'function'/);
  assert.match(mainSource, /requestedTargetKind !== 'native'/);
  assert.match(mainSource, /updateComposerInjectionDebug\('native', requestedSource\)/);
});

test('local whatsapp conversation switch follow-up work is cancellable and staggered', () => {
  const source = fs.readFileSync(path.join(__dirname, '../src/local-plugin-artifacts.ts'), 'utf8');
  const start = source.indexOf('function scheduleWhatsAppConversationSwitchSettledWork(reason)');
  const end = source.indexOf('function markWhatsAppConversationSwitchSettling(reason)', start);
  assert.notEqual(start, -1);
  assert.notEqual(end, -1);
  const snippet = source.slice(start, end);

  assert.match(source, /let whatsAppConversationSwitchSettleSeq = 0/);
  assert.match(source, /let whatsAppConversationSwitchFollowupTimers = \[\]/);
  assert.match(snippet, /while \(whatsAppConversationSwitchFollowupTimers\.length\)/);
  assert.match(snippet, /const settleSeq = \+\+whatsAppConversationSwitchSettleSeq/);
  assert.match(snippet, /const scheduleFollowup = \(delayMs, label, run\) =>/);
  assert.match(snippet, /settleSeq !== whatsAppConversationSwitchSettleSeq/);
  assert.match(snippet, /resolveWhatsAppConversationSwitchBackgroundWaitMs\(reason \|\| 'conversation_switch'\)/);
  assert.match(snippet, /conversationSwitchQuietDeferredCount/);
  assert.match(snippet, /scheduleFollowup\(0, 'receive_observation'/);
  assert.match(snippet, /scheduleFollowup\(220, 'translation_preview_warmup'/);
  assert.match(snippet, /scheduleFollowup\(420, 'message_display_overlay'/);
  assert.match(snippet, /scheduleWhatsAppMessageDisplayTranslationOverlay\(120, 'conversation_switch_settled'\)/);
  assert.match(snippet, /scheduleFollowup\(700, 'conversation_decoration'/);
  assert.match(snippet, /scheduleFollowup\(980, 'probe'/);
  assert.match(snippet, /scheduleFollowup\(1180, 'post_send_scroll'/);
  assert.doesNotMatch(snippet, /scheduleWhatsAppMessageDisplayTranslationOverlay\(0, 'conversation_switch_settled'\)/);

  const decorationStart = source.indexOf('function scheduleWhatsAppConversationDecorationUpdate(force)');
  const decorationEnd = source.indexOf('function scheduleWhatsAppConversationThemeChangeRefresh(reason)', decorationStart);
  assert.notEqual(decorationStart, -1);
  assert.notEqual(decorationEnd, -1);
  const decorationSnippet = source.slice(decorationStart, decorationEnd);
  assert.match(decorationSnippet, /if \(force\) \{\s*scheduleWhatsAppConversationDecorationImmediateRender\('conversation_switch_cached_render_force'\);/);
  assert.doesNotMatch(decorationSnippet, /scheduleWhatsAppConversationDecorationImmediateRender\('conversation_switch_cached_render'\);/);
});

test('local whatsapp runtime ignores composer clicks before resolving native send buttons', () => {
  const source = fs.readFileSync(path.join(__dirname, '../src/local-plugin-artifacts.ts'), 'utf8');
  const runtimeStart = source.indexOf('const whatsappAdapterRuntime = String.raw`');
  assert.notEqual(runtimeStart, -1);
  const likelyStart = source.indexOf('function isLikelyWhatsAppSendButton(node, inputNode) {', runtimeStart);
  const finderStart = source.indexOf('function findOutgoingSendButton(inputNode) {', likelyStart);
  const handlerStart = source.indexOf('function handleOutgoingSendWindowClick(event) {', runtimeStart);
  assert.notEqual(likelyStart, -1);
  assert.notEqual(finderStart, -1);
  assert.notEqual(handlerStart, -1);
  const likelySnippet = source.slice(likelyStart, likelyStart + 2600);
  const finderSnippet = source.slice(finderStart, finderStart + 1600);
  const handlerSnippet = source.slice(handlerStart, handlerStart + 1800);

  assert.match(source, /function resolveEventTargetElement\(target\)/);
  assert.match(source, /function isEventInsideWhatsAppComposer\(target, inputNode\)/);
  assert.match(likelySnippet, /if \(isKt4OwnedNode\(candidate\)\)/);
  assert.match(likelySnippet, /isWhatsAppComposerEditableCandidate\(node, inputNode\)/);
  assert.match(likelySnippet, /const explicitSend =/);
  assert.match(likelySnippet, /isWhatsAppExplicitSendLabel\(candidateAriaLabel\)/);
  assert.match(likelySnippet, /isEventInsideWhatsAppComposer\(candidate, inputNode\) && !explicitSend/);
  assert.doesNotMatch(likelySnippet, /typeof candidate\.className/);
  assert.match(handlerSnippet, /isWhatsAppComposerEditableCandidate\(targetNode, inputNode\) \|\| isEventInsideWhatsAppComposer\(event && event\.target, inputNode\)/);
  assert.match(handlerSnippet, /sendButton instanceof HTMLElement && isLikelyWhatsAppSendButton\(candidate, inputNode\)/);
  assert.ok(
    handlerSnippet.indexOf('resolveEventTargetElement(event && event.target)') <
      handlerSnippet.indexOf('isEventInsideWhatsAppComposer(event && event.target, inputNode)')
  );
  assert.doesNotMatch(handlerSnippet, /\[aria-label\*=发送\]/);
  assert.doesNotMatch(finderSnippet, /\[class\*="send" i\]/);
  assert.doesNotMatch(handlerSnippet, /\[class\*="send" i\]/);
});

test('local whatsapp runtime extracts account identity from Store and localStorage fallbacks', () => {
  const source = fs.readFileSync(path.join(__dirname, '../src/local-plugin-artifacts.ts'), 'utf8');
  const runtimeStart = source.indexOf('const whatsappAdapterRuntime = String.raw`');
  assert.notEqual(runtimeStart, -1);
  const runtimeSnippet = source.slice(runtimeStart);
  assert.match(runtimeSnippet, /function readWhatsAppAccountSnapshot/);
  assert.match(runtimeSnippet, /function ensureWhatsAppStoreIdentityAccess/);
  assert.match(runtimeSnippet, /function readWhatsAppProfilePanelIdentityCandidate/);
  assert.match(runtimeSnippet, /function findWhatsAppAccountProfileTrigger/);
  assert.match(runtimeSnippet, /function findWhatsAppPersonalProfileHomeTrigger/);
  assert.match(runtimeSnippet, /function findWhatsAppPrimaryChatsButton/);
  assert.match(runtimeSnippet, /function returnWhatsAppAccountProfileProbeToConversationList/);
  assert.match(runtimeSnippet, /function isWhatsAppAccountProfileReadyForListRestore/);
  assert.match(runtimeSnippet, /function readWhatsAppProfileLabeledDisplayName/);
  assert.match(runtimeSnippet, /function createWhatsAppAccountProfileProbeRestoreContext/);
  assert.match(runtimeSnippet, /function restoreWhatsAppAccountProfileProbePanel/);
  assert.match(runtimeSnippet, /function readWhatsAppLocalStorageDisplayNameCandidate/);
  assert.match(runtimeSnippet, /function isWhatsAppJsonObjectStorageText/);
  assert.match(runtimeSnippet, /function collectWhatsAppStoredDisplayNameValues/);
  assert.match(runtimeSnippet, /function readWhatsAppPrimaryUnreadCount/);
  assert.match(runtimeSnippet, /function readCachedWhatsAppUnreadCount/);
  assert.match(runtimeSnippet, /function readWhatsAppUnreadCountFromElement/);
  assert.match(runtimeSnippet, /function readWhatsAppDocumentTitleUnreadCount/);
  assert.match(runtimeSnippet, /function readWhatsAppUnreadCountNearPrimaryButton/);
  assert.match(runtimeSnippet, /function isWhatsAppUnreadBadgeInsideConversationList/);
  assert.match(runtimeSnippet, /readWhatsAppUnreadCountNearPrimaryButton\(clickable\)/);
  assert.match(runtimeSnippet, /readWhatsAppDocumentTitleUnreadCount\(\)/);
  assert.match(runtimeSnippet, /\[data-testid="chat-list"\]/);
  assert.match(runtimeSnippet, /function emitWhatsAppUnreadCountState/);
  assert.match(runtimeSnippet, /function scheduleWhatsAppUnreadCountProbe/);
  assert.match(runtimeSnippet, /function runWhatsAppReceiveObservation\(reason\)/);
  assert.match(runtimeSnippet, /function scheduleWhatsAppReceiveObservation\(reason\)/);
  assert.match(runtimeSnippet, /const WHATSAPP_RECEIVE_OBSERVATION_MIN_INTERVAL_MS = 180/);
  assert.match(runtimeSnippet, /const WHATSAPP_RECEIVE_OBSERVATION_INTERVAL_MS = 30000/);
  assert.match(runtimeSnippet, /const WHATSAPP_FALLBACK_PROBE_INTERVAL_MS = 60000/);
  assert.match(runtimeSnippet, /const WHATSAPP_FALLBACK_PROBE_ACTIVITY_WINDOW_MS = 12000/);
  assert.match(runtimeSnippet, /const WHATSAPP_FALLBACK_PROBE_VISUAL_MIN_INTERVAL_MS = 30000/);
  assert.match(runtimeSnippet, /const WHATSAPP_FALLBACK_PROBE_OBSERVE_MIN_INTERVAL_MS = 30000/);
  assert.match(runtimeSnippet, /receiveObservationThrottledCount/);
  assert.match(runtimeSnippet, /scheduleWhatsAppReceiveObservation\('message_area_mutation'\)/);
  assert.match(runtimeSnippet, /scheduleWhatsAppReceiveObservation\('receive_interval'\)/);
  assert.match(runtimeSnippet, /scheduleProbe\('fallback_interval'\)/);
  assert.match(runtimeSnippet, /}, WHATSAPP_RECEIVE_OBSERVATION_INTERVAL_MS\);/);
  assert.match(runtimeSnippet, /}, WHATSAPP_FALLBACK_PROBE_INTERVAL_MS\);/);
  assert.doesNotMatch(runtimeSnippet, /scheduleProbe\('interval'\)/);
  assert.match(runtimeSnippet, /whatsAppDownloadPromoMutationObserver\.observe\(side, \{/);
  assert.match(runtimeSnippet, /characterData: false/);
  assert.match(runtimeSnippet, /unread_interval/);
  assert.match(runtimeSnippet, /const WHATSAPP_UNREAD_COUNT_INTERVAL_MS = 30000/);
  assert.match(runtimeSnippet, /const WHATSAPP_OBSERVED_MESSAGE_KEY_MAX_ENTRIES = 1800/);
  assert.match(runtimeSnippet, /const WHATSAPP_DELETED_MESSAGE_KEY_MAX_ENTRIES = 600/);
  assert.match(runtimeSnippet, /function pruneWhatsAppArtifactMessageDedupeStores\(reason\)/);
  assert.match(runtimeSnippet, /function readWhatsAppAvatarCandidateFromElement/);
  assert.match(runtimeSnippet, /\[data-testid="navbar-item-me-tab-photo"\]/);
  assert.match(runtimeSnippet, /\[data-testid="navbar-item-profile-photo"\]/);
  assert.match(runtimeSnippet, /account-navbar-photo/);
  assert.match(runtimeSnippet, /function scheduleWhatsAppAvatarBlobResolution/);
  assert.match(runtimeSnippet, /WHATSAPP_ACCOUNT_PROFILE_REFRESH_INTERVAL_MS/);
  assert.match(runtimeSnippet, /WHATSAPP_ACCOUNT_PROFILE_PROBE_MANUAL_ONLY = true/);
  assert.match(runtimeSnippet, /WHATSAPP_ACCOUNT_PROFILE_MANUAL_CAPTURE_TTL_MS/);
  assert.match(runtimeSnippet, /isWhatsAppPlausibleStoredDisplayName/);
  assert.match(runtimeSnippet, /scheduleWhatsAppAccountProfileProbe\(account\)/);
  assert.match(runtimeSnippet, /if \(WHATSAPP_ACCOUNT_PROFILE_PROBE_MANUAL_ONLY\) \{\s*return;\s*\}/);
  assert.match(runtimeSnippet, /function markWhatsAppAccountProfileManualCapture/);
  assert.match(runtimeSnippet, /function isWhatsAppAccountProfileManualCaptureActive/);
  assert.match(runtimeSnippet, /function maybeMarkWhatsAppAccountProfileManualCapture/);
  assert.match(runtimeSnippet, /window\.__kt4WhatsAppAccountProfileManualCaptureHandlersInstalled/);
  assert.match(runtimeSnippet, /if \(maybeMarkWhatsAppAccountProfileManualCapture\(event, 'manual_profile_click'\)\) \{\s*scheduleProbe\('manual_profile_click'\);/);
  assert.match(runtimeSnippet, /manualProfileIdentity = isWhatsAppAccountProfileManualCaptureActive\(\) \? profileIdentity : null/);
  assert.match(runtimeSnippet, /function isWhatsAppAccountProfileProbeUnsafeNow/);
  assert.match(runtimeSnippet, /if \(isWhatsAppAccountProfileProbeUnsafeNow\(\)\) \{\s*return;\s*\}/);
  assert.match(runtimeSnippet, /account_profile_probe_opened/);
  assert.match(runtimeSnippet, /account_profile_home_opened/);
  assert.match(runtimeSnippet, /account_profile_probe_late_content/);
  assert.match(runtimeSnippet, /account_profile_probe_chats_restored/);
  assert.match(runtimeSnippet, /account_profile_probe_profile_identity_restored/);
  assert.match(runtimeSnippet, /span\[dir="auto"\]/);
  assert.match(runtimeSnippet, /window\.Store/);
  assert.match(runtimeSnippet, /Conn/);
  assert.match(runtimeSnippet, /pushname/);
  assert.match(runtimeSnippet, /typeof value === 'string' \? normalizeText\(value\) : ''/);
  assert.doesNotMatch(runtimeSnippet, /return \/push\|name\|profile\|me\|own\|user\|account\|identity\//);
  assert.match(runtimeSnippet, /isWhatsAppJsonObjectStorageText\(text\)/);
  assert.match(runtimeSnippet, /collectWhatsAppStoredDisplayNameValues\(parsed, values, 0\)/);
  assert.match(runtimeSnippet, /getMaybeMeUser/);
  assert.match(runtimeSnippet, /getMaybeMePnUser/);
  assert.match(runtimeSnippet, /last-wid-md/);
  assert.match(runtimeSnippet, /webpackChunkwhatsapp_web_client/);
  assert.match(source, /account && account\.phone \? account\.phone : ''/);
});

test('local whatsapp runtime keeps selection snapshots off unread full scans', () => {
  const source = fs.readFileSync(path.join(__dirname, '../src/local-plugin-artifacts.ts'), 'utf8');
  const runtimeStart = source.indexOf('const whatsappAdapterRuntime = String.raw`');
  assert.notEqual(runtimeStart, -1);
  const runtimeSnippet = source.slice(runtimeStart);
  const accountSnapshotStart = runtimeSnippet.indexOf('function readWhatsAppAccountSnapshot(forceRefresh)');
  const unreadScanStart = runtimeSnippet.indexOf('function readWhatsAppPrimaryUnreadCount(options)');
  const conversationSnapshotStart = runtimeSnippet.indexOf('function readConversationSnapshot()');
  const accountSnapshotEnd = runtimeSnippet.indexOf('function findConversationTitleElement()', accountSnapshotStart);
  assert.notEqual(accountSnapshotStart, -1);
  assert.notEqual(unreadScanStart, -1);
  assert.notEqual(conversationSnapshotStart, -1);
  assert.notEqual(accountSnapshotEnd, -1);

  const accountSnapshotSnippet = runtimeSnippet.slice(accountSnapshotStart, accountSnapshotEnd);
  const conversationSnapshotSnippet = runtimeSnippet.slice(
    conversationSnapshotStart,
    runtimeSnippet.indexOf('function unbindWhatsAppTranslationPreviewInput()', conversationSnapshotStart)
  );
  const unreadScanSnippet = runtimeSnippet.slice(
    unreadScanStart,
    runtimeSnippet.indexOf('function findWhatsAppPrimaryChatsButton()', unreadScanStart)
  );

  assert.doesNotMatch(accountSnapshotSnippet, /readWhatsAppPrimaryUnreadCount/);
  assert.doesNotMatch(accountSnapshotSnippet, /readCachedWhatsAppUnreadCount/);
  assert.doesNotMatch(accountSnapshotSnippet, /account\.unreadCount/);
  assert.match(conversationSnapshotSnippet, /unreadCount: readCachedWhatsAppUnreadCount\(\)/);
  assert.doesNotMatch(conversationSnapshotSnippet, /readWhatsAppPrimaryUnreadCount/);
  assert.match(unreadScanSnippet, /elapsedSinceFullScanMs < WHATSAPP_UNREAD_COUNT_FULL_SCAN_MIN_INTERVAL_MS/);
  assert.match(unreadScanSnippet, /cachedButton \? readWhatsAppUnreadCountFromElement\(cachedButton\) : null/);
  assert.match(unreadScanSnippet, /readCachedWhatsAppUnreadCount\(\)/);
});

test('whatsapp runtime injection caps message dedupe memory', () => {
  const source = fs.readFileSync(path.join(__dirname, '../src/whatsapp-runtime-injection.ts'), 'utf8');
  assert.match(source, /const WHATSAPP_RUNTIME_OBSERVED_MESSAGE_DEDUPE_MAX_ENTRIES = 1800/);
  assert.match(source, /const WHATSAPP_RUNTIME_DELETED_MESSAGE_DEDUPE_MAX_ENTRIES = 600/);
  assert.match(source, /function pruneMessageDedupeSet\(set: Set<string>, maxEntries: number\)/);
  assert.match(source, /pruneMessageDedupeSet\(seenMessages, WHATSAPP_RUNTIME_OBSERVED_MESSAGE_DEDUPE_MAX_ENTRIES\)/);
  assert.match(source, /pruneMessageDedupeSet\(deletedMessages, WHATSAPP_RUNTIME_DELETED_MESSAGE_DEDUPE_MAX_ENTRIES\)/);
  assert.match(source, /seenDedupeSize/);
  assert.match(source, /deletedDedupeSize/);
  assert.match(source, /dedupePrunedCount/);
});

test('whatsapp runtime injection persists account identity from auth state', async () => {
  const recorder = createHostApiRecorder();
  const controller = createWhatsAppRuntimeInjectionController({
    accountId: 'whatsapp-account-1',
    viewId: 'wa-view-1',
    hostApi: recorder.hostApi
  });

  await controller.handleSignal({
    platform: 'whatsapp',
    viewId: 'wa-view-1',
    accountId: 'whatsapp-account-1',
    occurredAt: '2026-04-14T09:00:00.000Z',
    type: 'auth_state',
    payload: {
      authState: 'logged_in',
      account: {
        accountId: 'whatsapp-account-1',
        displayName: '客户运营号',
        phone: '85253455977',
        avatarUrl: 'https://example.test/avatar.png',
        unreadCount: 7
      }
    }
  });

  assert.equal(recorder.identityUpdates.length, 1);
  assert.deepEqual(recorder.identityUpdates[0], {
    platform: 'whatsapp',
    accountId: 'whatsapp-account-1',
    uid: '85253455977',
    displayName: '客户运营号',
    avatarUrl: 'https://example.test/avatar.png',
    fetchedAt: recorder.identityUpdates[0].fetchedAt,
    raw: {
      source: 'whatsapp-auth-state',
      phone: '85253455977',
      businessName: undefined,
      avatarUrl: 'https://example.test/avatar.png',
      accountId: 'whatsapp-account-1'
    }
  });
  assert.equal(recorder.sessionUpdates.at(-1).unreadCount, 7);
});

test('local whatsapp runtime syncs a singleton selected-row contact edit button for supported list rows', () => {
  const source = fs.readFileSync(path.join(__dirname, '../src/local-plugin-artifacts.ts'), 'utf8');
  const runtimeStart = source.indexOf('const whatsappAdapterRuntime = String.raw`');
  assert.notEqual(runtimeStart, -1);
  const runtimeSnippet = source.slice(runtimeStart);

  assert.match(runtimeSnippet, /function collectVisibleWhatsAppConversationRows/);
  assert.match(runtimeSnippet, /function renderWhatsAppConversationEditButton/);
  assert.match(runtimeSnippet, /function resolveWhatsAppConversationEditButtonMountHost\(rowHost\)/);
  assert.match(runtimeSnippet, /normalizedRow\.querySelector\('\[data-testid="cell-frame-primary-detail"\]'\)/);
  assert.match(runtimeSnippet, /function clearStaleWhatsAppConversationEditButtons/);
  assert.match(runtimeSnippet, /function cleanupWhatsAppConversationRowOwnedButtons/);
  assert.match(runtimeSnippet, /function resolveWhatsAppConversationEditButtonAnchor/);
  assert.match(source, /createKt4ContactProfileInjectedPanel/);
  assert.match(runtimeSnippet, /function openWhatsAppConversationContactProfile\(row, source\)/);
  assert.match(runtimeSnippet, /function ensureWhatsAppSelectedRowEditButtonLayer\(\)/);
  assert.match(runtimeSnippet, /function scheduleWhatsAppSelectedRowEditButtonSync\(reason, targetRow\)/);
  assert.match(runtimeSnippet, /function syncWhatsAppSelectedRowEditButtonNow\(reason, targetRow\)/);
  assert.match(runtimeSnippet, /function hasWhatsAppSelectedRowDuplicateFanBadge\(rowNode\)/);
  assert.match(runtimeSnippet, /anchor\.dataset\.kt4HasDuplicateFan === 'true'/);
  assert.match(runtimeSnippet, /const hasDuplicateFanBadge = hasWhatsAppSelectedRowDuplicateFanBadge\(row\.node\)/);
  assert.match(runtimeSnippet, /const editButtonRightOffset = hasDuplicateFanBadge \? 41 : 52/);
  assert.match(runtimeSnippet, /const editButtonVerticalOffset = hasDuplicateFanBadge/);
  assert.match(runtimeSnippet, /rootRect\.right - editButtonRightOffset/);
  assert.match(runtimeSnippet, /rowRect\.right - editButtonRightOffset/);
  assert.match(runtimeSnippet, /function buildWhatsAppConversationEditRowSnapshot\(rowHost\)/);
  assert.match(runtimeSnippet, /function hideWhatsAppSelectedRowEditButton\(reason\)/);
  assert.match(runtimeSnippet, /emit\('contact_profile_focus'/);
  assert.match(source, /saveContactProfilePanel/);
  assert.match(source, /kt4-contact-profile-panel__rail/);
  assert.match(source, /kt4-contact-profile-panel-message/);
  assert.match(source, /showPanelMessage/);
  assert.match(source, /panelLanguageOptions/);
  assert.match(source, /openPanelLanguagePicker/);
  assert.match(source, /data-profile-language-field/);
  assert.match(source, /fieldKey === 'language'/);
  assert.match(source, /normalizePanelFieldType/);
  assert.match(source, /normalizePanelFieldOptions/);
  assert.match(source, /field.selectOptions/);
  assert.match(source, /rule && rule.choices/);
  assert.match(source, /function isPanelGenderFieldKey/);
  assert.match(source, /labels.noOptions/);
  assert.match(source, /type === 'single_select'/);
  assert.match(source, /type === 'multi_select'/);
  assert.match(source, /type === 'boolean'/);
  assert.match(source, /data-profile-multi-field/);
  assert.match(source, /meta.type === 'number'/);
  assert.match(source, /data-profile-color-field/);
  assert.match(source, /data-tag-color-field/);
  assert.match(source, /data-summary-visibility-field/);
  assert.match(source, /setContactProfileSummaryVisibilityOverrides/);
  assert.match(source, /function isContentDirty/);
  assert.match(source, /function isSummaryVisibilityDirty/);
  assert.match(source, /function updatePanelSummaryVisibilityDraft/);
  assert.match(source, /function setPanelSummaryVisibilitySaving/);
  assert.match(source, /function requestConversationDecorationRefresh/);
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
  assert.doesNotMatch(source, /void persistPanelSummaryVisibilityOverrides\(nextOverrides, root\)/);
  assert.doesNotMatch(source, /state\.summaryVisibilitySaving = true;\s*renderPanel\(\);/);
  assert.doesNotMatch(source, /state\.summaryVisibilitySaving = false;\s*renderPanel\(\);\s*showPanelMessage\('success', labels\.summarySaved\)/);
  assert.match(source, /kt4-contact-profile-panel__field-visibility/);
  assert.match(source, /kt4-contact-profile-panel__field-columns/);
  assert.match(source, /kt4-contact-profile-panel-root\{position:fixed;inset:0;z-index:2147483644;/);
  assert.match(source, /--kt4-contact-profile-panel-toolbar-offset:0px/);
  assert.match(
    source,
    /right:var\(--kt4-contact-profile-panel-toolbar-offset,0px\);bottom:0;width:var\(--kt4-contact-profile-panel-width,min\(342px,calc\(100vw - var\(--kt4-contact-profile-panel-toolbar-offset,0px\) - 58px\)\)\);/
  );
  assert.match(source, /function getContactProfilePanelToolbarOffset/);
  assert.match(source, /applyContactProfilePanelToolbarOffset\(root\)/);
  assert.match(source, /data-field-layout="complex"/);
  assert.match(source, /data-field-kind="multi-select"/);
  assert.match(source, /kt4-contact-profile-panel__field-heading/);
  assert.match(source, /kt4-contact-profile-panel__field-content/);
  assert.match(source, /function renderPanelFieldRow/);
  assert.match(source, /fieldColorChanges: buildFieldColorChanges()/);
  assert.match(source, /chatId,/);
  assert.match(source, /source: 'conversation-list-edit-button'/);
  assert.match(source, /source: source \|\| 'conversation-list-edit-button'/);
  assert.match(source, /conversation-list-singleton-edit-button/);
  assert.match(runtimeSnippet, /button\.addEventListener\('pointerdown', stopEventPropagation, true\)/);
  assert.match(runtimeSnippet, /function setWhatsAppDatasetValue\(element, key, value\)/);
  assert.match(runtimeSnippet, /setWhatsAppDatasetValue\(element, 'kt4Owned', 'true'\)/);
  assert.match(runtimeSnippet, /setWhatsAppDatasetValue\(element, 'kt4Owned', 'true'\)/);
  assert.doesNotMatch(runtimeSnippet, /setElementDatasetValue\(element, 'kt4Owned', 'true'\)/);
  assert.doesNotMatch(runtimeSnippet, /ensureWhatsAppConversationDecorationPart\(rowHost, row, 'edit'\)/);
  assert.match(runtimeSnippet, /const editMountHost = resolveWhatsAppConversationEditButtonMountHost\(rowHost\)/);
  assert.match(runtimeSnippet, /cleanupWhatsAppConversationRowOwnedButtons\(rowHost, button, editMountHost\)/);
  assert.match(runtimeSnippet, /button\.dataset\.kt4SingletonEditButton = 'true'/);
  assert.match(runtimeSnippet, /button\.dataset\.kt4SingletonEditButton !== 'true'/);
  assert.match(runtimeSnippet, /clearAllWhatsAppConversationEditButtons\(\);/);
  assert.match(runtimeSnippet, /function scheduleWhatsAppConversationEditEmptyClear\(\)/);
  assert.match(runtimeSnippet, /function cancelWhatsAppConversationEditEmptyClear\(\)/);
  assert.match(runtimeSnippet, /scheduleWhatsAppConversationEditEmptyClear\(\)/);
  assert.match(runtimeSnippet, /cancelWhatsAppConversationEditEmptyClear\(\)/);
  assert.match(runtimeSnippet, /editMountHost\.appendChild\(button\)/);
  assert.match(runtimeSnippet, /function isWhatsAppConversationRowSelectedForEdit\(rowHost, row, activeConversation\)/);
  assert.match(runtimeSnippet, /function syncWhatsAppConversationEditButtonSelectionState\(rowHost, row, activeConversation\)/);
  assert.match(runtimeSnippet, /kt4-whatsapp-conversation-edit-row--selected/);
  assert.match(runtimeSnippet, /const rowTitle = normalizeText\(row\.title\)/);
  assert.match(runtimeSnippet, /const activeTitle = normalizeText\(activeConversation\.title\)/);
  assert.match(runtimeSnippet, /buildWhatsAppConversationEditButtonFingerprint\(rows, activeConversation\)/);
  assert.match(runtimeSnippet, /syncWhatsAppConversationEditButtonSelectionState\(row\.node, row, activeConversation\)/);
  assert.match(runtimeSnippet, /scheduleWhatsAppSelectedRowEditButtonSync\('edit-buttons-reconcile'\)/);
  assert.match(source, /renderWhatsAppConversationEditButtons\(\);/);
  const editRenderStart = runtimeSnippet.indexOf('function renderWhatsAppConversationEditButtons()');
  const editRenderEnd = runtimeSnippet.indexOf('function readWhatsAppComposerText', editRenderStart);
  assert.notEqual(editRenderStart, -1);
  assert.notEqual(editRenderEnd, -1);
  const editRenderSnippet = runtimeSnippet.slice(editRenderStart, editRenderEnd);
  assert.doesNotMatch(editRenderSnippet, /lastConversationEditFingerprint = fingerprint;\s*clearAllWhatsAppConversationEditButtons\(\);/);
  assert.match(editRenderSnippet, /const selectedForEdit = syncWhatsAppConversationEditButtonSelectionState\(row\.node, row, activeConversation\)/);
  assert.doesNotMatch(editRenderSnippet, /if \(selectedForEdit\) \{\s*renderWhatsAppConversationEditButton\(row\.node, row\);/);
  assert.match(editRenderSnippet, /if \(selectedForEdit\) \{\s*scheduleWhatsAppSelectedRowEditButtonSync\('edit-buttons-selected-row', rowHost\);/);
  assert.match(editRenderSnippet, /cleanupWhatsAppConversationRowOwnedButtons\(rowHost, null, null\);/);
  assert.match(source, /\.kt4-whatsapp-conversation-edit-button-host/);
  assert.match(source, /\.kt4-whatsapp-conversation-edit-button \{/);
  const editButtonStyleStart = source.indexOf('.kt4-whatsapp-conversation-edit-button {');
  const editButtonSelectedStyleStart = source.indexOf('#pane-side .kt4-whatsapp-conversation-edit-row--selected .kt4-whatsapp-conversation-edit-button,', editButtonStyleStart);
  const editButtonSelectedStyleEnd = source.indexOf('.kt4-whatsapp-conversation-edit-button:hover {', editButtonSelectedStyleStart);
  const editButtonFocusStyleStart = source.indexOf('.kt4-whatsapp-conversation-edit-button:focus-visible {', editButtonSelectedStyleEnd);
  const editButtonFocusStyleEnd = source.indexOf('.kt4-conversation-row-decoration-edit .kt4-whatsapp-conversation-edit-button {', editButtonFocusStyleStart);
  const editButtonOverlaySelectedStyleStart = source.indexOf('#pane-side .kt4-whatsapp-conversation-edit-row--selected .kt4-conversation-row-decoration-edit .kt4-whatsapp-conversation-edit-button,', editButtonFocusStyleEnd);
  const editButtonOverlaySelectedStyleEnd = source.indexOf('.kt4-whatsapp-selected-row-edit-layer {', editButtonOverlaySelectedStyleStart);
  assert.notEqual(editButtonSelectedStyleStart, -1);
  assert.notEqual(editButtonSelectedStyleEnd, -1);
  assert.notEqual(editButtonFocusStyleStart, -1);
  assert.notEqual(editButtonFocusStyleEnd, -1);
  assert.notEqual(editButtonOverlaySelectedStyleStart, -1);
  assert.notEqual(editButtonOverlaySelectedStyleEnd, -1);
  const editButtonBaseStyle = source.slice(editButtonStyleStart, editButtonSelectedStyleStart);
  const editButtonSelectedStyle = source.slice(editButtonSelectedStyleStart, editButtonSelectedStyleEnd);
  const editButtonFocusStyle = source.slice(editButtonFocusStyleStart, editButtonFocusStyleEnd);
  const editButtonOverlaySelectedStyle = source.slice(editButtonOverlaySelectedStyleStart, editButtonOverlaySelectedStyleEnd);
  assert.match(editButtonBaseStyle, /width: 38px;/);
  assert.match(editButtonBaseStyle, /flex: 0 0 38px;/);
  assert.match(editButtonBaseStyle, /border: 1px solid transparent;/);
  assert.match(editButtonBaseStyle, /position: absolute;/);
  assert.match(editButtonBaseStyle, /inset-inline-end: 0;/);
  assert.match(editButtonBaseStyle, /transform: translateY\(-50%\);/);
  assert.doesNotMatch(editButtonBaseStyle, /transition:[^;]*(width|margin-left|flex|padding|border-width)/);
  assert.doesNotMatch(editButtonSelectedStyle, /(width|min-width|max-width|margin-left|padding|border-width|flex):/);
  assert.doesNotMatch(editButtonFocusStyle, /(width|min-width|max-width|margin-left|padding|border-width|flex):/);
  assert.doesNotMatch(editButtonOverlaySelectedStyle, /(width|min-width|max-width|padding|border-width|flex):/);
  assert.match(source, /border-color: #F5C77E/);
  assert.match(source, /background: rgba\(245, 199, 126, 0\.34\)/);
  assert.match(source, /color: #F5C77E/);
  assert.match(source, /font-weight: 600;/);
  assert.match(source, /background: #F5C77E/);
  assert.match(source, /color: #201403/);
  const selectedRowEditLayerStyleStart = source.indexOf('.kt4-whatsapp-selected-row-edit-layer {');
  const selectedRowEditLayerStyleEnd = source.indexOf('.kt4-whatsapp-selected-row-edit-button {', selectedRowEditLayerStyleStart);
  assert.notEqual(selectedRowEditLayerStyleStart, -1);
  assert.notEqual(selectedRowEditLayerStyleEnd, -1);
  const selectedRowEditLayerStyle = source.slice(selectedRowEditLayerStyleStart, selectedRowEditLayerStyleEnd);
  assert.match(selectedRowEditLayerStyle, /inset: 0 !important;/);
  assert.match(selectedRowEditLayerStyle, /overflow: visible !important;/);
  assert.match(selectedRowEditLayerStyle, /contain: style;/);
  assert.doesNotMatch(selectedRowEditLayerStyle, /width: 0 !important;/);
  assert.doesNotMatch(selectedRowEditLayerStyle, /height: 0 !important;/);
  assert.doesNotMatch(selectedRowEditLayerStyle, /contain: layout paint style;/);
  assert.match(source, /\.kt4-whatsapp-selected-row-edit-button \{/);
  assert.match(source, /position: fixed !important;/);
  assert.match(source, /left: var\(--kt4-selected-row-edit-left, -9999px\) !important;/);
  assert.match(source, /top: var\(--kt4-selected-row-edit-top, -9999px\) !important;/);
  assert.match(source, /const hasDuplicateFanBadge = hasWhatsAppSelectedRowDuplicateFanBadge\(row\.node\);/);
  assert.match(source, /const editButtonRightOffset = hasDuplicateFanBadge \? 41 : 52;/);
  assert.match(source, /const editButtonVerticalOffset = hasDuplicateFanBadge/);
  assert.match(source, /rowRect\.top \+ \(rowRect\.height \/ 2\) \+ editButtonVerticalOffset/);
  assert.match(source, /button\.style\.setProperty\('--kt4-selected-row-edit-left', left \+ 'px'\)/);
  assert.match(source, /button\.style\.setProperty\('--kt4-selected-row-edit-top', top \+ 'px'\)/);
  assert.match(source, /z-index: 2147483644 !important;/);
  assert.match(source, /\.kt4-conversation-row-decoration-layer\[data-kt4-has-duplicate-fan="true"\] \.kt4-conversation-row-decoration-edit \.kt4-whatsapp-conversation-edit-button/);
  assert.match(source, /top: calc\(50% \+ 18px\);/);
  assert.match(source, /right: 3px;/);
  assert.match(source, /\.kt4-whatsapp-conversation-edit-row--selected \.kt4-whatsapp-duplicate-fan-badge/);
  assert.match(source, /top: calc\(50% - 9px\);/);
  assert.doesNotMatch(source, /\.kt4-whatsapp-selected-row-edit-button \{[\s\S]*inset-block-start: auto !important;/);
  assert.doesNotMatch(source, /#pane-side[^{}]*:hover[^{}]*\.kt4-whatsapp-conversation-edit-button/);
  assert.doesNotMatch(source, /\[data-testid="archived-chatlist"\][^{}]*:hover[^{}]*\.kt4-whatsapp-conversation-edit-button/);
  assert.doesNotMatch(source, /#pane-side[^{}]*:focus-within[^{}]*\.kt4-whatsapp-conversation-edit-button/);
  assert.doesNotMatch(source, /\[data-testid="archived-chatlist"\][^{}]*:focus-within[^{}]*\.kt4-whatsapp-conversation-edit-button/);
  assert.match(source, /\[data-testid="archived-chatlist"\] \.kt4-whatsapp-conversation-edit-row--selected \.kt4-whatsapp-conversation-edit-button/);
  assert.match(source, /\[data-testid="archived-chatlist"\] \.kt4-whatsapp-conversation-edit-row--selected \.kt4-conversation-row-decoration-edit \.kt4-whatsapp-conversation-edit-button/);
});

test('local whatsapp runtime requests conversation decorations and paints all chips into a floating list layer', () => {
  const source = fs.readFileSync(path.join(__dirname, '../src/local-plugin-artifacts.ts'), 'utf8');
  const runtimeStart = source.indexOf('const whatsappAdapterRuntime = String.raw`');
  assert.notEqual(runtimeStart, -1);
  const runtimeSnippet = source.slice(runtimeStart);

  assert.match(runtimeSnippet, /function refreshWhatsAppConversationDecorations/);
  assert.match(runtimeSnippet, /bridge\.requestConversationListDecorations\(\{/);
  assert.match(runtimeSnippet, /peerId: row\.chatId/);
  assert.match(runtimeSnippet, /function renderWhatsAppConversationTagDecoration/);
  assert.match(runtimeSnippet, /function patchWhatsAppConversationDecorationLanguage\(payload\)/);
  assert.match(runtimeSnippet, /window\.__kt4PatchConversationDecorationLanguage = \(payload\) =>/);
  assert.match(runtimeSnippet, /function cleanupWhatsAppConversationRowTagSlots/);
  assert.match(runtimeSnippet, /cleanupWhatsAppConversationRowTagSlots\(rowHost, slot\)/);
  assert.match(runtimeSnippet, /function resolveWhatsAppConversationTagSafeLeft\(rowHost, contentHost\)/);
  assert.match(runtimeSnippet, /function isWhatsAppConversationPreviewMediaNode\(node, rowHost\)/);
  assert.match(runtimeSnippet, /node\.classList\.contains\('emoji'\) \|\| node\.classList\.contains\('wa'\)/);
  assert.match(runtimeSnippet, /node\.closest\('\[data-testid="cell-frame-secondary"\]'\)/);
  assert.match(runtimeSnippet, /node\.closest\('\[data-testid="last-msg-status"\]'\)/);
  assert.match(runtimeSnippet, /node\.closest\('\[data-testid="chat-msg-symbol"\]'\)/);
  assert.match(runtimeSnippet, /function isWhatsAppConversationAvatarCandidate\(node, rowHost\)/);
  assert.match(runtimeSnippet, /function resolveWhatsAppConversationContentColumnHost\(rowHost, preferredContentHost\)/);
  assert.match(runtimeSnippet, /function resolveWhatsAppConversationContentColumnLeft\(rowHost, preferredContentHost\)/);
  assert.match(runtimeSnippet, /const contentLeft = resolveWhatsAppConversationContentColumnLeft\(rowHost, contentHost\);[\s\S]*if \(contentLeft > 0\) \{[\s\S]*return contentLeft;[\s\S]*\}[\s\S]*const avatarRight/);
  assert.match(runtimeSnippet, /!isWhatsAppConversationAvatarCandidate\(candidate, rowHost\)/);
  assert.match(runtimeSnippet, /Math\.ceil\(rect\.right - rowRect\.left\) > maxAvatarRightOffset/);
  assert.match(runtimeSnippet, /function resolveWhatsAppConversationTagSafeTop\(rowHost\) \{\s*return 4;/);
  assert.match(runtimeSnippet, /function hideWhatsAppConversationTitleForTagRow\(rowHost\)/);
  assert.match(runtimeSnippet, /data-testid="cell-frame-title"\] \[data-kt4-title-hidden-for-tags="true"\]\[data-kt4-title-role="customer-name"\]/);
  assert.match(runtimeSnippet, /titleNode\.dataset\.kt4TitleRole = 'customer-name'/);
  assert.doesNotMatch(runtimeSnippet, /const selectors = \[\s*'\[data-testid="cell-frame-title"\] span\[title\]'[\s\S]*'span\[title\]'[\s\S]*'span\[dir="auto"\]'\s*\];/);
  assert.match(runtimeSnippet, /function resolveWhatsAppVisibleElementRightOffset\(rowHost, selectors\)/);
  assert.match(runtimeSnippet, /ensureWhatsAppConversationDecorationPart\(rowHost, row, 'tags'\)/);
  assert.match(runtimeSnippet, /tagHost\.style\.setProperty\('--kt4-contact-list-tags-left', safeLeft \+ 'px'\)/);
  assert.doesNotMatch(runtimeSnippet, /setProperty\('--kt4-contact-list-row-height'/);
  assert.match(runtimeSnippet, /setWhatsAppDatasetValue\(element, 'kt4RowId', rowId\)/);
  assert.match(runtimeSnippet, /setWhatsAppDatasetValue\(element, 'kt4RowId', rowId\)/);
  assert.match(runtimeSnippet, /kt4-whatsapp-conversation-tag-strip/);
  const listTagStart = runtimeSnippet.indexOf('function renderWhatsAppConversationTagDecoration');
  const listTagEnd = runtimeSnippet.indexOf('function findWhatsAppConversationHeaderTagStripHost');
  assert.notEqual(listTagStart, -1);
  assert.notEqual(listTagEnd, -1);
  const listTagSnippet = runtimeSnippet.slice(listTagStart, listTagEnd);
  assert.match(runtimeSnippet, /function installWhatsAppConversationRowAnchorPatch\(reason\)/);
  assert.match(runtimeSnippet, /requireWhatsAppRuntimeModule\('WAWebListItem\.react'\)/);
  assert.match(runtimeSnippet, /function buildWhatsAppConversationRowFromListItemData\(data\)/);
  assert.match(runtimeSnippet, /function buildWhatsAppConversationReactTagSlot\(React, row, decoration\)/);
  assert.match(runtimeSnippet, /const conversationListDecorationLastRenderedCache = new Map\(\)/);
  assert.match(runtimeSnippet, /const conversationListDecorationSnapshotRecords = new Map\(\)/);
  assert.match(runtimeSnippet, /const conversationListDecorationTitleOwners = new Map\(\)/);
  assert.match(runtimeSnippet, /WHATSAPP_CONVERSATION_DECORATION_SNAPSHOT_VERSION = 1/);
  assert.match(runtimeSnippet, /WHATSAPP_CONVERSATION_DECORATION_CACHE_MAX_ENTRIES = 1200/);
  assert.match(runtimeSnippet, /WHATSAPP_CONVERSATION_DECORATION_LAST_RENDERED_MAX_ENTRIES = 600/);
  assert.match(runtimeSnippet, /WHATSAPP_CONVERSATION_DECORATION_TITLE_OWNER_MAX_ENTRIES = 400/);
  assert.match(runtimeSnippet, /const whatsAppConversationRowDecorationElementCache = new Map\(\)/);
  assert.match(runtimeSnippet, /const whatsAppConversationDecorationSignatureCache = new WeakMap\(\)/);
  assert.match(runtimeSnippet, /WHATSAPP_CONVERSATION_ROW_DECORATION_ELEMENT_CACHE_MAX_ENTRIES = 220/);
  assert.match(runtimeSnippet, /function updateWhatsAppConversationDecorationCacheSizeStats\(\)/);
  assert.match(runtimeSnippet, /function pruneWhatsAppConversationDecorationCache\(reason, force\)/);
  assert.match(runtimeSnippet, /pruneWhatsAppConversationDecorationCache\('snapshot-load', true\)/);
  assert.match(runtimeSnippet, /pruneWhatsAppConversationDecorationCache\('cache-write', false\)/);
  assert.match(runtimeSnippet, /cachePruned: 0/);
  assert.match(runtimeSnippet, /cacheExpired: 0/);
  assert.match(runtimeSnippet, /renderCacheEntries: 0/);
  assert.match(runtimeSnippet, /lastRenderedEntries: 0/);
  assert.match(runtimeSnippet, /snapshotEntries: 0/);
  assert.match(runtimeSnippet, /titleOwnerEntries: 0/);
  assert.match(runtimeSnippet, /domRenderRows: 0/);
  assert.match(runtimeSnippet, /domRenderSkippedRows: 0/);
  assert.match(runtimeSnippet, /domRenderPatchedRows: 0/);
  assert.match(runtimeSnippet, /function ensureWhatsAppConversationDecorationSnapshotLoaded\(\)/);
  assert.match(runtimeSnippet, /function persistWhatsAppConversationDecorationSnapshot\(\)/);
  assert.match(runtimeSnippet, /function cacheWhatsAppConversationDecorationRecord\(decoration, row, options\)/);
  assert.match(runtimeSnippet, /function indexWhatsAppConversationDecorationTitleAlias\(title, strongKey, decoration\)/);
  assert.match(runtimeSnippet, /WHATSAPP_CONVERSATION_DECORATION_TITLE_COLLISION/);
  assert.match(runtimeSnippet, /window\.__kt4InspectConversationListDecorationSnapshot = \(\) =>/);
  assert.match(runtimeSnippet, /cacheSizes: \{/);
  assert.match(runtimeSnippet, /render: conversationListDecorationRenderCache\.size/);
  assert.match(runtimeSnippet, /lastRendered: conversationListDecorationLastRenderedCache\.size/);
  assert.match(runtimeSnippet, /snapshot: conversationListDecorationSnapshotRecords\.size/);
  assert.match(runtimeSnippet, /titleOwners: conversationListDecorationTitleOwners\.size/);
  assert.match(runtimeSnippet, /function rememberWhatsAppConversationDecorationRender\(row, decoration\)/);
  assert.match(runtimeSnippet, /function getLastRenderedWhatsAppConversationDecoration\(row\)/);
  assert.match(runtimeSnippet, /function forgetWhatsAppConversationDecorationRender\(row\)/);
  assert.match(runtimeSnippet, /function hasWhatsAppConversationDecorationChips\(decoration\)/);
  assert.match(runtimeSnippet, /function hasRenderableWhatsAppConversationDecoration\(decoration\)/);
  assert.match(runtimeSnippet, /hasRenderableWhatsAppConversationDecoration\(entry\.decoration\)/);
  assert.match(runtimeSnippet, /!decoration \|\| !hasRenderableWhatsAppConversationDecoration\(decoration\)/);
  assert.match(runtimeSnippet, /const effectiveDecoration = decoration && Array\.isArray\(decoration\.chips\)/);
  assert.match(runtimeSnippet, /getLastRenderedWhatsAppConversationDecoration\(row\)/);
  assert.match(runtimeSnippet, /if \(chipsToRender\.length === 0\) \{\s*return null;\s*\}/);
  assert.match(runtimeSnippet, /rememberWhatsAppConversationDecorationRender\(row, renderDecoration\)/);
  assert.match(runtimeSnippet, /function buildWhatsAppConversationReactDuplicateFanBadge\(React, row, decoration\)/);
  assert.match(runtimeSnippet, /const whatsAppDuplicateFanDetailRecordsCache = new Map\(\)/);
  assert.match(runtimeSnippet, /WHATSAPP_DUPLICATE_FAN_DETAIL_RECORDS_CACHE_MAX_ENTRIES = 240/);
  assert.match(runtimeSnippet, /function buildWhatsAppDuplicateFanDetailRecordsCacheKey\(matches\)/);
  assert.match(runtimeSnippet, /function rememberWhatsAppDuplicateFanDetailRecords\(cacheKey, records\)/);
  assert.match(runtimeSnippet, /whatsAppDuplicateFanDetailRecordsCache\.has\(cacheKey\)/);
  assert.match(runtimeSnippet, /function buildWhatsAppConversationReactEditButton\(React, row\)/);
  assert.match(runtimeSnippet, /whatsAppConversationDecorationSignatureCache\.get\(decoration\)/);
  assert.match(runtimeSnippet, /whatsAppConversationDecorationSignatureCache\.set\(decoration, signature\)/);
  assert.match(runtimeSnippet, /function notifyWhatsAppConversationDecorationReactSubscribers\(reason\)/);
  assert.match(runtimeSnippet, /function buildWhatsAppConversationRowDecorationElementCacheKey\(row\)/);
  assert.match(runtimeSnippet, /function rememberWhatsAppConversationRowDecorationElement\(cacheKey, element\)/);
  assert.match(runtimeSnippet, /function clearWhatsAppConversationRowDecorationElementCache\(\)/);
  assert.match(runtimeSnippet, /clearWhatsAppConversationRowDecorationElementCache\(\);\s*Array\.from\(whatsAppConversationDecorationReactSubscribers\)/);
  assert.match(runtimeSnippet, /function scheduleWhatsAppConversationDecorationImmediateRender\(reason\)/);
  assert.match(runtimeSnippet, /function getWhatsAppConversationRowDecorationComponent\(React\)/);
  assert.match(runtimeSnippet, /whatsAppConversationDecorationReactSubscribers\.add\(this\.handleDecorationChange\)/);
  assert.match(runtimeSnippet, /shouldComponentUpdate\(nextProps, nextState\)/);
  assert.match(runtimeSnippet, /currentSignature !== nextSignature \|\| currentVersion !== nextVersion/);
  assert.match(runtimeSnippet, /React\.createElement\(RowDecoration,\s*\{/);
  assert.match(runtimeSnippet, /const fallbackDecoration = RowDecoration\s*\?\s*null\s*:\s*getCachedWhatsAppConversationDecoration\(row\)/);
  assert.match(runtimeSnippet, /const cachedElement = cacheKey \? whatsAppConversationRowDecorationElementCache\.get\(cacheKey\) : null/);
  assert.match(runtimeSnippet, /return rememberWhatsAppConversationRowDecorationElement\(cacheKey, React\.createElement\(/);
  assert.match(runtimeSnippet, /buildWhatsAppConversationReactTagSlot\(React, row, fallbackDecoration\)/);
  assert.match(runtimeSnippet, /buildWhatsAppConversationReactDuplicateFanBadge\(React, row, fallbackDecoration\)/);
  assert.match(runtimeSnippet, /notifyWhatsAppConversationDecorationReactSubscribers\('cache'\)/);
  assert.match(runtimeSnippet, /notifyWhatsAppConversationDecorationReactSubscribers\('contact-profile-patch'\)/);
  assert.match(runtimeSnippet, /__kt4WhatsAppConversationDecorationViewportHandlersInstalled/);
  assert.match(runtimeSnippet, /scheduleWhatsAppConversationDecorationImmediateRender\('scroll'\)/);
  assert.match(runtimeSnippet, /const decoration = getCachedWhatsAppConversationDecoration\(row\)/);
  assert.match(runtimeSnippet, /function preserveOrClearMissingWhatsAppConversationDecoration\(row\)/);
  assert.match(runtimeSnippet, /function hasWhatsAppConversationDecorationRenderCacheEntry\(row\)/);
  assert.match(runtimeSnippet, /function rememberWhatsAppConversationRowStableIdentity\(row\)/);
  assert.match(runtimeSnippet, /function hasMissingWhatsAppConversationDecorationMount\(rows\)/);
  assert.match(runtimeSnippet, /function resolveWhatsAppConversationListViewportMetrics\(\)/);
  assert.match(runtimeSnippet, /function resolveWhatsAppConversationListViewportHeight\(\)/);
  assert.match(runtimeSnippet, /function isWhatsAppConversationRowWithinViewport\(rowHost, overscan, viewportMetrics\)/);
  assert.match(runtimeSnippet, /const viewportMetrics = resolveWhatsAppConversationListViewportMetrics\(\)/);
  assert.match(runtimeSnippet, /function getWhatsAppConversationListRoot\(node\)/);
  assert.match(runtimeSnippet, /function getVisibleWhatsAppArchivedChatListRoot\(\)/);
  assert.match(runtimeSnippet, /#pane-side \[data-testid="chat-list"\], #pane-side div\[role="grid"\], #pane-side \[role="grid"\]/);
  assert.match(runtimeSnippet, /\[data-testid="archived-chatlist"\]/);
  assert.match(runtimeSnippet, /\[data-testid="archived-chatlist"\] \[role="listitem"\]/);
  assert.match(runtimeSnippet, /const archivedChatList = getVisibleWhatsAppArchivedChatListRoot\(\)/);
  assert.match(runtimeSnippet, /!isWhatsAppConversationRowWithinViewport\(rowHost, 0, viewportMetrics\)/);
  assert.match(runtimeSnippet, /WHATSAPP_CONVERSATION_THEME_PROBE_CACHE_MS = 1500/);
  assert.match(runtimeSnippet, /function shouldReuseWhatsAppConversationThemeProbe\(reason\)/);
  assert.match(runtimeSnippet, /if \(shouldReuseWhatsAppConversationThemeProbe\(reason\)\) \{\s*return Boolean\(whatsAppConversationThemeState\.ready\);/);
  assert.match(runtimeSnippet, /const rowIndex = reactData && Number\.isFinite\(Number\(reactData\.index\)\)/);
  assert.doesNotMatch(runtimeSnippet, /Number\.isFinite\(Number\(reactData && reactData\.index\)\)/);
  const collectRowsStart = runtimeSnippet.indexOf('function collectVisibleWhatsAppConversationRows(maxRows)');
  const collectRowsEnd = runtimeSnippet.indexOf('function getOwnedWhatsAppConversationEditButtons', collectRowsStart);
  const editButtonStart = runtimeSnippet.indexOf('function renderWhatsAppConversationEditButton(node, row)');
  const editButtonEnd = runtimeSnippet.indexOf('function renderWhatsAppConversationTagDecoration', editButtonStart);
  assert.notEqual(collectRowsStart, -1);
  assert.notEqual(collectRowsEnd, -1);
  assert.notEqual(editButtonStart, -1);
  assert.notEqual(editButtonEnd, -1);
  const collectRowsSnippet = runtimeSnippet.slice(collectRowsStart, collectRowsEnd);
  const editButtonSnippet = runtimeSnippet.slice(editButtonStart, editButtonEnd);
  assert.doesNotMatch(collectRowsSnippet, /rect\.bottom < 0 \|\| rect\.top > window\.innerHeight \|\| rect\.height < 16 \|\| rect\.width < 120/);
  assert.doesNotMatch(editButtonSnippet, /rowRect\.bottom < 0 \|\| rowRect\.top > window\.innerHeight/);
  assert.match(runtimeSnippet, /const missingDecorationMount = hasMissingWhatsAppConversationDecorationMount\(rows\)/);
  assert.match(runtimeSnippet, /fingerprint === lastConversationEditFingerprint && !missingDecorationMount/);
  assert.match(runtimeSnippet, /row\.node\.dataset\.kt4ConversationDecorationState = 'unknown'/);
  assert.match(runtimeSnippet, /row\.node\.dataset\.kt4ConversationDecorationState = 'identity_changed'/);
  assert.match(runtimeSnippet, /function hasProtectedLocalWhatsAppConversationDecorationPatch\(row\)/);
  assert.match(runtimeSnippet, /hasWhatsAppConversationDecorationRenderCacheEntry\(row\)/);
  assert.match(runtimeSnippet, /preserveOrClearMissingWhatsAppConversationDecoration\(row\)/);
  assert.match(runtimeSnippet, /!hasLocalPatch && preserveOrClearMissingWhatsAppConversationDecoration\(row\)/);
  assert.match(runtimeSnippet, /hasWhatsAppDuplicateFanDecoration\(decoration\)/);
  assert.match(runtimeSnippet, /if \(Number\(decoration\.duplicateFan\.matchCount \|\| 0\) > 0\) \{\s*return true;\s*\}/);
  assert.match(runtimeSnippet, /function buildWhatsAppConversationRowDecorationRenderKey\(row, decorationSignature\)/);
  assert.match(runtimeSnippet, /rowHost\.dataset\.kt4DecorationRenderKey === rowRenderKey/);
  assert.match(runtimeSnippet, /delete rowHost\.dataset\.kt4DecorationRenderKey/);
  assert.match(runtimeSnippet, /if \(hasLocalPatch && hasWhatsAppConversationDecorationRenderCacheEntry\(row\)\)/);
  assert.match(runtimeSnippet, /forgetWhatsAppConversationDecorationRender\(row\)/);
  assert.match(runtimeSnippet, /conversationListDecorationLastRenderedCache\.clear\(\)/);
  assert.match(runtimeSnippet, /conversationListDecorationSnapshotRecords\.clear\(\)/);
  assert.match(runtimeSnippet, /conversationListDecorationTitleOwners\.clear\(\)/);
  assert.doesNotMatch(runtimeSnippet, /renderWhatsAppConversationTagDecoration\(row && row\.node, row, getCachedWhatsAppConversationDecoration\(row\)\)/);
  assert.match(runtimeSnippet, /const hasDuplicateFanField = Object\.prototype\.hasOwnProperty\.call\(nextDecoration, 'duplicateFan'\)/);
  assert.doesNotMatch(runtimeSnippet, /const hasExplicitMatchedContactId = Object\.prototype\.hasOwnProperty\.call\(nextDecoration, 'matchedContactId'\)/);
  assert.match(runtimeSnippet, /!hasWhatsAppConversationDecorationChips\(nextDecoration\) &&\s*hasWhatsAppConversationDecorationChips\(previousDecoration\)/);
  assert.match(runtimeSnippet, /const allowEmptyWrite = options && options\.allowEmpty === true/);
  assert.match(runtimeSnippet, /if \(!normalizedHasRenderableContent && !allowEmptyWrite\) \{\s*return false;\s*\}/);
  assert.match(runtimeSnippet, /conversationListDecorationSnapshotRecords\.delete\(primaryKey\)/);
  assert.match(runtimeSnippet, /function ensureWhatsAppConversationDecorationAnchor\(rowHost, row\)/);
  assert.match(runtimeSnippet, /readWhatsAppConversationRowReactListItemData\(node\)/);
  assert.match(runtimeSnippet, /'data-kt4-wa-row-anchor': 'true'/);
  assert.match(runtimeSnippet, /'data-kt4-decoration-signature': signature \|\| undefined/);
  assert.doesNotMatch(runtimeSnippet, /rowHost\.classList\.add\('kt4-whatsapp-conversation-tag-row'\)/);
  assert.doesNotMatch(runtimeSnippet, /rowHost\.classList\.add\('kt4-whatsapp-conversation-edit-row'\)/);
  assert.doesNotMatch(runtimeSnippet, /rowHost\.classList\.add\('kt4-whatsapp-conversation-duplicate-fan-row'\)/);
  assert.doesNotMatch(listTagSnippet, /\.slice\(0,\s*4\)/);
  assert.doesNotMatch(listTagSnippet, /overflowEl\.textContent = '\+'/);
  assert.match(source, /window\.__kt4ForceConversationListDecorationRefresh = \(\) => \{/);
  assert.match(source, /conversationListDecorationForceRefresh = true;\s*conversationListDecorationScheduled = false;\s*void Promise\.resolve\(\)\.then\(refreshWhatsAppConversationDecorations\)/);
  assert.match(runtimeSnippet, /const rows = collectVisibleWhatsAppConversationRows\(80\);\s*const activeConversation = readConversationSnapshot\(\);\s*const listDomPaused = isWhatsAppConversationListDomMutationPaused\('refresh-decorations'\)/);
  assert.match(runtimeSnippet, /if \(listDomPaused\) \{\s*deferWhatsAppConversationListDomMutation\('refresh-decorations', \{\s*force: conversationListDecorationForceRefresh,\s*preview: true\s*\}\);\s*\}/);
  assert.match(runtimeSnippet, /if \(rows\.length > 0 && !listDomPaused\) \{\s*renderWhatsAppConversationEditButtons\(\);\s*\}/);
  assert.match(runtimeSnippet, /function emitWhatsAppConversationListVisualReady\(reason, rows, fingerprint, renderStats\)/);
  assert.match(runtimeSnippet, /void emitRuntimeSignal\('platform_visual_ready', \{\s*readyKind: 'conversation_list_decoration_ready'/);
  assert.match(runtimeSnippet, /visibleRowCount: visibleRows\.length/);
  assert.match(runtimeSnippet, /decoratedRowCount: decoratedRowCount \|\| Math\.max\(0, Number\(renderStats && renderStats\.patchedRows\) \|\| 0\)/);
  assert.match(runtimeSnippet, /return \{\s*renderedRows,\s*skippedRows,\s*patchedRows\s*\};/);
  assert.match(runtimeSnippet, /const initialRenderStats = !listDomPaused\s*\?\s*applyWhatsAppConversationDecorationsFromCache\(rows, activeConversation\)\s*:\s*null/);
  assert.match(runtimeSnippet, /emitWhatsAppConversationListVisualReady\('conversation-list-decoration-cache-hit', rows, requestFingerprint, initialRenderStats\)/);
  assert.match(runtimeSnippet, /emitWhatsAppConversationListVisualReady\('conversation-list-decoration-cache-ready', rows, requestFingerprint, initialRenderStats\)/);
  assert.match(runtimeSnippet, /const responseDomPaused = isWhatsAppConversationListDomMutationPaused\('refresh-decorations-response'\)/);
  assert.match(runtimeSnippet, /responseRenderStats = applyWhatsAppConversationDecorationsFromCache\(rows, activeConversation\)/);
  assert.match(runtimeSnippet, /if \(!responseStale && !responseDomPaused\) \{\s*emitWhatsAppConversationListVisualReady\('conversation-list-decoration-refreshed', rows, requestFingerprint, responseRenderStats\);\s*\}/);
  assert.match(source, /function refreshCurrentConversationDecorationNow\(\)/);
  assert.match(source, /function buildImmediateConversationDecorationFromPanelState\(\)/);
  assert.match(source, /function applyImmediateConversationDecorationFromPanelState\(\)/);
  assert.match(source, /const optimisticDecoration = buildImmediateConversationDecorationFromPanelState\(\)/);
  assert.match(source, /immediateApplied = applyCurrentConversationDecorationPatch\(optimisticDecoration\)/);
  assert.match(source, /const optimisticApplied = applyCurrentConversationDecorationPatch\(optimisticDecoration\)/);
  assert.match(source, /bridge\.requestConversationListDecorations\(\{\s*rows: \[row\],\s*force: true\s*\}\)/);
  assert.match(source, /window\.__kt4ApplyContactProfileConversationListDecoration = \(payload\) => \{/);
  assert.match(source, /hideWhatsAppConversationTitleForTagRow\(rowHost\)/);
  assert.match(source, /restoreWhatsAppConversationTitleForTagRow\(rowHost\)/);
  assert.match(source, /collectVisibleWhatsAppConversationRows\(80\)\.forEach\(\(row\) => \{/);
  assert.match(source, /conversationListDecorationLocallyPatchedKeys\.set\(key, expiresAt\)/);
  assert.match(source, /cacheWhatsAppConversationDecorations\(response && response\.decorations, requestRows\)/);
  assert.match(source, /cacheWhatsAppConversationDecorations\(response && response\.decorations, forceRefresh \? requestRows : rowsNeedingPrefetch\)/);
  assert.match(runtimeSnippet, /const conversationChipFallbackPalette = \[/);
  assert.match(runtimeSnippet, /function isConversationChipUnsafeColor\(parsed\)/);
  assert.match(runtimeSnippet, /function resolveConversationChipRgb\(color, seed\)/);
  assert.match(runtimeSnippet, /buildConversationChipBackgroundColor\(chip\.color, undefined, chipSeed\)/);
  assert.match(runtimeSnippet, /buildConversationChipTextColor\(chip\.color, chipSeed\)/);
  assert.match(source, /function hasRenderedWhatsAppConversationTagSlotElement\(slot\)/);
  assert.match(source, /function isWhatsAppConversationDecorationRenderComplete\(rowHost, row, chipsToRender, hasDuplicateFan\)/);
  assert.match(source, /rowHost\.dataset\.kt4DecorationRenderKey === rowRenderKey &&[\s\S]*isWhatsAppConversationDecorationRenderComplete\(rowHost, row, chipsToRender, hasDuplicateFan\)/);
  assert.match(source, /slot\.dataset\.kt4DecorationSignature === signature &&[\s\S]*hasRenderedWhatsAppConversationTagSlotElement\(slot\)/);
  assert.match(source, /strip\.dataset\.kt4DecorationSignature === signature &&[\s\S]*hasRenderedWhatsAppHeaderTagStrip\(strip\)/);
  assert.doesNotMatch(source, /style\.backgroundColor = chip\.color\.trim\(\)/);
  assert.doesNotMatch(source, /style\.color = chip\.color\.trim\(\)/);
  assert.doesNotMatch(source, /style\.backgroundColor = chip\.color\.trim\(\)[\s\S]{0,120}style\.color = '#ffffff'/);
  assert.match(source, /\.kt4-conversation-row-decoration-layer \{/);
  assert.match(source, /\.kt4-conversation-row-decoration-anchor \{/);
  assert.match(source, /\.kt4-conversation-row-decoration-tags \{/);
  assert.match(source, /contain: layout paint style;/);
  assert.match(source, /contain: style;/);
  assert.doesNotMatch(source, /\.kt4-whatsapp-conversation-decoration-row\s*\{[^}]*position:\s*relative/i);
  assert.match(source, /\.kt4-whatsapp-conversation-tag-slot \{/);
  assert.match(source, /left:\s*var\(--kt4-contact-list-tags-left, 76px\);/);
  assert.doesNotMatch(source, /\.kt4-whatsapp-conversation-tag-row\s*\{\s*position:\s*relative !important;/);
  assert.match(source, /\.kt4-whatsapp-conversation-tag-chip \{/);
  const conversationChipStyleStart = source.indexOf('.kt4-whatsapp-conversation-tag-chip {');
  const conversationChipStyleEnd = source.indexOf('.kt4-whatsapp-conversation-tag-chip--overflow {', conversationChipStyleStart);
  assert.notEqual(conversationChipStyleStart, -1);
  assert.notEqual(conversationChipStyleEnd, -1);
  const conversationChipStyle = source.slice(conversationChipStyleStart, conversationChipStyleEnd);
  assert.match(conversationChipStyle, /max-width:\s*none;/);
  assert.match(conversationChipStyle, /overflow:\s*visible;/);
  assert.doesNotMatch(conversationChipStyle, /max-width:\s*84px/);
  assert.doesNotMatch(conversationChipStyle, /text-overflow:\s*ellipsis/);
});

test('local whatsapp runtime renders active conversation header tags as an absolute hanging strip', () => {
  const source = fs.readFileSync(path.join(__dirname, '../src/local-plugin-artifacts.ts'), 'utf8');
  const runtimeStart = source.indexOf('const whatsappAdapterRuntime = String.raw`');
  assert.notEqual(runtimeStart, -1);
  const runtimeSnippet = source.slice(runtimeStart);

  assert.match(runtimeSnippet, /function findWhatsAppConversationHeaderTagStripHost/);
  assert.match(runtimeSnippet, /function renderWhatsAppConversationHeaderTagStrip/);
  assert.match(runtimeSnippet, /strip\.style\.left = '0px';/);
  assert.match(runtimeSnippet, /strip\.style\.right = '0px';/);
  assert.match(runtimeSnippet, /resolveWhatsAppConversationHeaderDecoration\(activeConversation, rows\)/);
  assert.match(source, /\.kt4-whatsapp-header-tags \{/);
  assert.match(source, /left: 0;/);
  assert.match(source, /right: 0;/);
  assert.match(source, /bottom: -32px;/);
  const headerSnippet = runtimeSnippet.slice(
    runtimeSnippet.indexOf('function renderWhatsAppConversationHeaderTagStrip(decoration)'),
    runtimeSnippet.indexOf('function normalizeWhatsAppConversationPreviewText(value)')
  );
  assert.doesNotMatch(headerSnippet, /\.slice\(0,\s*4\)/);
  assert.doesNotMatch(headerSnippet, /overflowEl\.textContent = '\+'/);
  const headerChipStyleStart = source.indexOf('.kt4-whatsapp-header-tag-chip {');
  const headerChipStyleEnd = source.indexOf('.kt4-whatsapp-translation-preview-footer {', headerChipStyleStart);
  assert.notEqual(headerChipStyleStart, -1);
  assert.notEqual(headerChipStyleEnd, -1);
  const headerChipStyle = source.slice(headerChipStyleStart, headerChipStyleEnd);
  assert.match(headerChipStyle, /max-width:\s*none;/);
  assert.doesNotMatch(headerChipStyle, /max-width:\s*168px/);
});

test('local whatsapp runtime reuses message_display bridge and mounts sibling translation slots inside message text rows', () => {
  const source = fs.readFileSync(path.join(__dirname, '../src/local-plugin-artifacts.ts'), 'utf8');
  const runtimeStart = source.indexOf('const whatsappAdapterRuntime = String.raw`');
  assert.notEqual(runtimeStart, -1);
  const runtimeSnippet = source.slice(runtimeStart);
  assert.match(source, /const messageDisplayTranslationState =/);
  assert.match(source, /let messageDisplayTranslationOverlayTimer = 0/);
  assert.match(source, /let whatsAppConversationGeneration = Math\.max/);
  assert.match(source, /function bumpWhatsAppConversationGeneration\(reason, conversationKey\)/);
  assert.match(source, /function isWhatsAppMessageDisplayConversationGenerationCurrent\(generation, reason\)/);
  assert.match(source, /function resolveWhatsAppMessageDisplayTranslationSchedulePriority\(triggerReason\)/);
  assert.match(source, /priority > messageDisplayTranslationOverlayPriority/);
  assert.match(source, /dueAt \+ 8 < messageDisplayTranslationOverlayDueAt/);
  assert.match(source, /window\.clearTimeout\(messageDisplayTranslationOverlayTimer\)/);
  assert.match(source, /function ensureWhatsAppMessageDisplayTranslationSlot/);
  assert.match(source, /slot = hasNativeTextBlock \? nativeBlock\.cloneNode\(false\) : document\.createElement\('div'\)/);
  assert.match(source, /nativeBlock\.insertAdjacentElement\('afterend', slot\)/);
  assert.match(source, /bridge\.resolveMessageDisplayTranslations\(\{/);
  assert.match(source, /scheduleWhatsAppMessageDisplayTranslationAfterObservation\(payload\)/);
  assert.match(source, /const stableIdentity =\s*normalizeText\(payload && payload\.clientMessageId\) \|\|/);
  assert.match(source, /writeWhatsAppCompatDatasetValue\(slot, 'kt4ClientMessageId', 'kt4ClientMessageId', metadata\.clientMessageId\)/);
  assert.match(source, /readWhatsAppCompatDatasetValue\(\s*existingSlot,\s*'kt4ClientMessageId',\s*'kt4ClientMessageId'\s*\)/);
  assert.match(source, /function readMessageHtml\(root\)/);
  assert.match(source, /cloneSanitizedWhatsAppMessageRoot\(root\)/);
  assert.match(source, /function isKt4OwnedNode\(node\)/);
  assert.match(source, /function isKt4MutationRecord\(record\)/);
  assert.match(source, /current === document\.body \|\| current === document\.documentElement/);
  assert.doesNotMatch(source, /String\(attr\.name \|\| ''\)\.includes\('kt4'\) \|\| String\(attr\.value \|\| ''\)\.includes\('kt4-'\)/);
  assert.match(source, /current\.dataset\.kt4Owned === 'true'/);
  assert.match(source, /current\.dataset\.kt4MessageDisplayTranslation === 'true'/);
  assert.match(source, /current\.dataset\.kt4MessageDisplayHost === 'true'/);
  assert.match(source, /setWhatsAppDatasetValue\(host, 'kt4Owned', 'true'\)/);
  assert.match(source, /setWhatsAppDatasetValue\(host, 'kt4Owned', 'true'\)/);
  assert.match(source, /setWhatsAppDatasetValue\(slot, 'kt4MessageDisplayTranslation', 'true'\)/);
  assert.match(source, /setWhatsAppDatasetValue\(slot, 'kt4MessageDisplayTranslation', 'true'\)/);
  assert.match(source, /function normalizeWhatsAppMessageDisplayText\(value\) \{/);
  assert.match(source, /function isLikelyChineseWhatsAppMessageDisplayText\(text\) \{/);
  assert.match(source, /function isLikelyWhatsAppMediaAttachmentFileNameText\(text\) \{/);
  assert.match(source, /media_file_name/);
  assert.match(source, /\(\?:img\|vid\|aud\|ptt\|stk\|doc/);
  assert.match(source, /Script=Hiragana/);
  assert.match(source, /targetFamily === 'zh'/);
  assert.match(source, /function shouldSkipWhatsAppMessageDisplayTranslationForText\(text, targetLang, sourceLang\) \{[\s\S]*resolveWhatsAppMessageDisplayNonLinguisticSkipReason\(text\)/);
  assert.match(runtimeSnippet, /function normalizeWhatsAppMessageDisplayTranslationTargetLangForCompare\(value\) \{/);
  assert.match(runtimeSnippet, /const currentTargetLangKey = normalizeWhatsAppMessageDisplayTranslationTargetLangForCompare\(currentTargetLang\)/);
  assert.match(runtimeSnippet, /const requestedTargetLangKey = normalizeWhatsAppMessageDisplayTranslationTargetLangForCompare\(itemTargetLang \|\| record\.targetLang \|\| ''\)/);
  assert.doesNotMatch(runtimeSnippet, /requestedTargetLang && requestedTargetLang !== currentTargetLang/);
  assert.match(source, /function hasEffectiveWhatsAppMessageDisplayText\(value\) \{/);
  assert.match(source, /function rememberWhatsAppMessageDisplayTranslationSuppressed\(fingerprint, reasonCode, nowMs\) \{/);
  assert.match(source, /function isWhatsAppMessageDisplayTranslationSuppressed\(fingerprint, nowMs\) \{/);
  assert.match(source, /function updateWhatsAppMessageDisplayTranslationDiagnostics\(\) \{/);
  assert.match(source, /removeWhatsAppMessageDisplayTranslationSlot\(root, 'skipped'\)/);
  assert.match(source, /removeWhatsAppMessageDisplayTranslationSlot\(root, 'empty_ready'\)/);
  assert.match(source, /isWhatsAppMessageDisplayTranslationSuppressed\(fingerprint, nowMs\)/);
  assert.match(source, /blankVisibleCount/);
  assert.match(source, /skippedRemovedCount/);
  assert.match(source, /if \(nextState === 'pending'\) \{/);
  assert.match(source, /writeWhatsAppCompatDatasetValue\(slot, 'kt4State', 'kt4State', 'pending'\)/);
  assert.match(source, /renderWhatsAppMessageDisplayTranslationSlot\(root, 'pending', '翻译中…'/);
  assert.match(source, /textNode\.textContent = '翻译中…'/);
  assert.match(source, /slot\.hidden = false;/);
  assert.match(source, /slot\.style\.removeProperty\('display'\)/);
  assert.match(source, /\.kt4-whatsapp-message-display-translation \{/);
  assert.match(source, /\.kt4-whatsapp-message-display-translation \{[^}]*pointer-events: auto !important;/);
  assert.match(source, /\.kt4-whatsapp-message-display-translation \{[^}]*user-select: text !important;/);
  assert.match(source, /\.kt4-whatsapp-message-display-translation \{[^}]*-webkit-user-select: text !important;/);
  assert.match(source, /\.kt4-whatsapp-message-display-translation \[data-kt4-message-display-text="true"\] \{[^}]*user-select: text !important;/);
  assert.match(source, /\.kt4-whatsapp-message-display-translation \[data-kt4-message-display-text="true"\] \{[^}]*max-height: none !important;[\s\S]*overflow: visible !important;[\s\S]*text-overflow: clip !important;[\s\S]*-webkit-line-clamp: unset !important;/);
  assert.match(source, /\.kt4-whatsapp-message-display-translation \[data-kt4-message-display-text="true"\] \* \{[^}]*max-height: none !important;[\s\S]*overflow: visible !important;[\s\S]*-webkit-line-clamp: unset !important;/);
  assert.match(source, /\.kt4-whatsapp-message-display-translation \.kt4-whatsapp-message-display-part \{[^}]*max-height: none !important;[\s\S]*overflow: visible !important;[\s\S]*text-overflow: clip !important;[\s\S]*-webkit-line-clamp: unset !important;/);
  assert.match(source, /function ensureWhatsAppMessageDisplayCopyButton\(host, source, readText\)/);
  assert.match(source, /readWhatsAppMessageDisplayNativeCopyText\(nativeBlock\)/);
  assert.match(source, /bridge\.copyText\(\{/);
  assert.match(source, /data-kt4-message-display-copy-button="true"/);
  assert.match(source, /data-kt4-whatsapp-message-display-native-copy-host="true"/);
  assert.match(source, /\.kt4-whatsapp-message-display-translation\[hidden\]/);
  assert.match(source, /\.kt4-whatsapp-message-display-translation\[data-kt4-state="skipped"\]/);
  assert.match(source, /min-width: 200px !important;/);
  assert.match(source, /--kt4-message-display-translation-bg/);
  assert.match(source, /--kt4-message-display-translation-fg/);
  assert.match(source, /background: var\(--kt4-message-display-translation-bg, rgb\(0, 204, 94\)\) !important;/);
  assert.match(source, /color: var\(--kt4-message-display-translation-fg, rgba\(255, 255, 255, 0\.98\)\) !important;/);
  assert.match(runtimeSnippet, /function findWhatsAppConversationRowPreviewStatusNode\(rowHost\)/);
  assert.match(runtimeSnippet, /\[data-testid="cell-frame-secondary"\] \[data-testid="last-msg-status"\]/);
  assert.match(runtimeSnippet, /function resolveWhatsAppConversationPreviewConversationId\(rowHost\)/);
  assert.match(runtimeSnippet, /function clearWhatsAppConversationPreviewState\(rowHost\)/);
  assert.match(runtimeSnippet, /storedConversationId && rowConversationId && storedConversationId !== rowConversationId/);
  assert.match(runtimeSnippet, /delete statusNode\.dataset\.kt4PreviewSourceText/);
  assert.match(runtimeSnippet, /statusNode\.dataset\.kt4PreviewConversationId = renderMetadata\.conversationId/);
  assert.match(runtimeSnippet, /rowConversationId && recordConversationId && rowConversationId !== recordConversationId/);
  assert.match(runtimeSnippet, /const WHATSAPP_CONVERSATION_PREVIEW_PENDING_TEXT = '翻译中…'/);
  assert.match(runtimeSnippet, /const WHATSAPP_CONVERSATION_PREVIEW_RENDER_RETRY_DELAYS_MS = \[120, 600\]/);
  assert.match(runtimeSnippet, /const WHATSAPP_CONVERSATION_PREVIEW_RENDER_MISS_SAMPLE_LIMIT = 10/);
  assert.match(runtimeSnippet, /currentText === WHATSAPP_CONVERSATION_PREVIEW_PENDING_TEXT/);
  assert.match(runtimeSnippet, /function renderWhatsAppConversationPreviewSidecar\(statusNode, state, displayText, metadata\)/);
  assert.match(runtimeSnippet, /kt4-whatsapp-conversation-preview-sidecar/);
  assert.match(runtimeSnippet, /querySelectorAll\(':scope > \.kt4-whatsapp-conversation-preview-sidecar\[data-kt4-owned="true"\]'\)/);
  assert.match(runtimeSnippet, /renderedSidecar instanceof HTMLElement/);
  const previewRenderSnippet = runtimeSnippet.slice(
    runtimeSnippet.indexOf('function renderWhatsAppConversationPreviewTranslation(row, state, displayText, metadata)'),
    runtimeSnippet.indexOf('function applyWhatsAppConversationPreviewTranslationsFromCache(rows)')
  );
  assert.doesNotMatch(previewRenderSnippet, /findWhatsAppConversationRowPreviewTextNode\(row\.node\)/);
  assert.doesNotMatch(previewRenderSnippet, /text_missing/);
  assert.match(runtimeSnippet, /renderWhatsAppConversationPreviewSidecar\(statusNode, 'ready', nextText/);
  assert.match(runtimeSnippet, /renderWhatsAppConversationPreviewSidecar\(statusNode, 'pending', ''/);
  assert.doesNotMatch(runtimeSnippet, /textNode\.nodeValue = WHATSAPP_CONVERSATION_PREVIEW_PENDING_TEXT/);
  assert.doesNotMatch(runtimeSnippet, /textNode\.nodeValue = nextText/);
  assert.match(runtimeSnippet, /statusNode\.setAttribute\('aria-busy', 'true'\)/);
  assert.match(runtimeSnippet, /statusNode\.removeAttribute\('aria-busy'\)/);
  assert.match(runtimeSnippet, /const WHATSAPP_CONVERSATION_PREVIEW_MAX_ROWS = 24/);
  assert.match(runtimeSnippet, /const WHATSAPP_CONVERSATION_PREVIEW_RENDER_DELAY_MS = 620/);
  assert.match(runtimeSnippet, /function restoreStaleWhatsAppConversationPreviewPendingNodes\(maxAgeMs, rows\)/);
  assert.match(runtimeSnippet, /restoreStaleWhatsAppConversationPreviewPendingNodes\(8000, rows\)/);
  assert.match(runtimeSnippet, /function isSupportedWhatsAppConversationPreviewRow\(kind, chatId\)/);
  assert.match(runtimeSnippet, /return kind === 'user' \|\| kind === 'group'/);
  assert.match(runtimeSnippet, /function collectVisibleWhatsAppConversationPreviewRows\(maxRows\)/);
  assert.match(runtimeSnippet, /collectVisibleWhatsAppConversationRowsWithFilter\(limit/);
  assert.match(runtimeSnippet, /function collectVisibleWhatsAppConversationPreviewRowsFallback\(maxRows\)/);
  assert.match(runtimeSnippet, /#pane-side div\[role="grid"\] div\[role="row"\]/);
  assert.match(runtimeSnippet, /lastPreviewFallbackReason = 'cached_zero_rows'/);
  assert.match(runtimeSnippet, /lastPreviewFallbackReason = fallbackReason/);
  assert.match(runtimeSnippet, /conversationPreviewRowsFallbackCount/);
  assert.match(runtimeSnippet, /whatsAppConversationPreviewRowsCache/);
  assert.match(runtimeSnippet, /function resolveWhatsAppConversationPreviewTranslationSource\(row, sourceText\)/);
  assert.match(runtimeSnippet, /row\.kind !== 'group'/);
  assert.match(runtimeSnippet, /requestText: body/);
  assert.match(runtimeSnippet, /displayPrefix: sender \+ delimiter \+ ' '/);
  assert.match(runtimeSnippet, /function buildWhatsAppConversationPreviewDisplayText\(record, displayText\)/);
  assert.match(runtimeSnippet, /prefix \+ ' ' \+ text/);
  assert.match(runtimeSnippet, /function applyWhatsAppConversationPreviewTranslationsFromCache\(rows\)/);
  assert.match(runtimeSnippet, /needsRenderRetry: true/);
  assert.match(runtimeSnippet, /lastPreviewCacheHitRenderMissCount/);
  assert.match(runtimeSnippet, /handleWhatsAppConversationPreviewReadyRenderResult\(renderResult, row, metadata\)/);
  assert.match(runtimeSnippet, /typeof window\.__kt4WhatsAppConversationPreviewTranslationState === 'object'/);
  assert.match(runtimeSnippet, /function collectWhatsAppConversationPreviewTranslationCandidates\(rows\)/);
  assert.match(runtimeSnippet, /return \{[\s\S]*records: records\.slice\(0, WHATSAPP_CONVERSATION_PREVIEW_MAX_RECORDS\),[\s\S]*needsRenderRetry[\s\S]*\}/);
  assert.match(runtimeSnippet, /const hasFreshPendingPreview =/);
  assert.match(runtimeSnippet, /cached && cached.status === 'skipped'/);
  assert.match(runtimeSnippet, /const resolvedRecords = new Set\(\)/);
  assert.match(runtimeSnippet, /handleWhatsAppConversationPreviewReadyRenderResult\(renderResult, record\.row, metadata\)/);
  assert.match(runtimeSnippet, /reasonCode: 'missing_result'/);
  assert.match(runtimeSnippet, /conversation preview translation skipped: conversation id unavailable/);
  assert.match(runtimeSnippet, /buildWhatsAppConversationPreviewMessageId\(row, sourceText\)/);
  assert.match(runtimeSnippet, /const requestText = translationSource\.requestText/);
  assert.match(runtimeSnippet, /displayPrefix: translationSource\.displayPrefix/);
  assert.match(runtimeSnippet, /direction: 'incoming',[\s\S]*observedText: requestText/);
  assert.match(runtimeSnippet, /bridge\.resolveMessageDisplayTranslations\(\{[\s\S]*conversationId,[\s\S]*targetLang,[\s\S]*mode: 'translate'/);
  assert.match(runtimeSnippet, /const rows = collectVisibleWhatsAppConversationPreviewRows\(WHATSAPP_CONVERSATION_PREVIEW_MAX_ROWS\)/);
  assert.match(runtimeSnippet, /applyWhatsAppConversationPreviewTranslationsFromCache\(previewRows\)/);
  assert.match(runtimeSnippet, /previewCacheResult && previewCacheResult\.needsRequest/);
  assert.match(runtimeSnippet, /const candidateResult = collectWhatsAppConversationPreviewTranslationCandidates\(rows\)/);
  assert.match(runtimeSnippet, /const records = candidateResult && Array\.isArray\(candidateResult\.records\) \? candidateResult\.records : \[\]/);
  assert.match(runtimeSnippet, /function getWhatsAppConversationPreviewStatusNodeObserverId\(statusNode\)/);
  assert.match(runtimeSnippet, /whatsAppConversationPreviewStatusNodeIdentityMap\.set\(statusNode, observerId\)/);
  assert.match(runtimeSnippet, /function refreshWhatsAppConversationPreviewTextObserver\(reason\)/);
  assert.match(runtimeSnippet, /findWhatsAppConversationRowPreviewStatusNode\(row\.node\)/);
  assert.match(runtimeSnippet, /characterData: true/);
  assert.match(runtimeSnippet, /let whatsAppConversationPreviewTranslationTimer = 0/);
  assert.match(runtimeSnippet, /let whatsAppConversationPreviewTranslationTimerDueAt = 0/);
  assert.match(runtimeSnippet, /function resolveWhatsAppConversationPreviewTextMutationStatusNode\(record\)/);
  assert.match(runtimeSnippet, /function buildWhatsAppConversationPreviewTextMutationFingerprint\(statusNodes\)/);
  assert.match(runtimeSnippet, /duplicateTextMutationIgnoredCount/);
  assert.match(runtimeSnippet, /whatsAppConversationPreviewTranslationState\.scheduledDueAt = dueAt/);
  assert.match(runtimeSnippet, /scheduleCoalescedCount/);
  assert.match(runtimeSnippet, /scheduleWhatsAppConversationPreviewTextObserverRefresh\('conversation_rows_rendered'\)/);
  assert.match(runtimeSnippet, /localeRefreshCount/);
  assert.match(runtimeSnippet, /renderVisibleWhatsAppConversationDecorationsFromCache\(\);[\s\S]*scheduleWhatsAppConversationPreviewTranslationUpdate\('ui_locale_changed', 0\)/);
  assert.match(runtimeSnippet, /scheduleWhatsAppConversationPreviewTranslationUpdate\([\s\S]*'conversation_rows_rendered',[\s\S]*WHATSAPP_CONVERSATION_PREVIEW_RENDER_DELAY_MS/);
});

test('local whatsapp outgoing send queue popover follows desktop theme and uses compact divider list', () => {
  const source = fs.readFileSync(path.join(__dirname, '../src/local-plugin-artifacts.ts'), 'utf8');

  assert.match(source, /function renderWhatsAppOutgoingSendQueuePopover\(anchor\)/);
  assert.match(source, /popover\.className = 'kt4-whatsapp-outgoing-send-queue-popover'/);
  assert.match(source, /function cleanupWhatsAppPluginUpdatePendingTasks\(options\) \{/);
  assert.match(source, /window\.__kt4CleanupWhatsAppPendingTasksForPluginUpdate = cleanupWhatsAppPluginUpdatePendingTasks/);
  assert.match(source, /cancelled_by_user_force_cleanup/);
  assert.match(source, /cancelled_by_plugin_update/);
  assert.match(source, /\.kt4-whatsapp-outgoing-send-queue-popover \{[\s\S]*background: var\(--kt4-wa-preview-menu-bg/);
  assert.match(source, /\.kt4-whatsapp-outgoing-send-queue-popover \{[\s\S]*color: var\(--kt4-wa-preview-panel-fg/);
  assert.match(source, /\.kt4-whatsapp-outgoing-send-queue-popover \{[\s\S]*user-select: text;/);
  assert.match(source, /:root\[data-kt4-desktop-theme="light"\] \.kt4-whatsapp-outgoing-send-queue-popover/);
  assert.match(source, /body\[data-kt4-desktop-theme="dark"\] \.kt4-whatsapp-outgoing-send-queue-popover/);
  assert.match(source, /\.kt4-whatsapp-outgoing-send-queue-item \{[\s\S]*border-bottom: 1px solid var\(--kt4-wa-preview-control-border/);
  assert.match(source, /\.kt4-whatsapp-outgoing-send-queue-item \{[\s\S]*background: transparent;/);
  assert.match(source, /\.kt4-whatsapp-outgoing-send-queue-item-text \{[\s\S]*cursor: text;[\s\S]*user-select: text;/);
  assert.match(source, /\.kt4-whatsapp-outgoing-send-queue-item-error \{[\s\S]*cursor: text;[\s\S]*user-select: text;/);
  assert.match(source, /\.kt4-whatsapp-outgoing-send-queue-actions button \{[\s\S]*user-select: none;/);
  assert.match(source, /\.kt4-whatsapp-outgoing-send-queue-item:last-child \{[\s\S]*border-bottom: 0;/);
  assert.doesNotMatch(source, /\.kt4-whatsapp-outgoing-send-queue-item \{[\s\S]*border-radius: 8px;[\s\S]*background: rgba\(255, 255, 255, 0\.06\)/);
});

test('local whatsapp runtime skips quoted media nodes when resolving WhatsApp message display text', () => {
  const source = fs.readFileSync(path.join(__dirname, '../src/local-plugin-artifacts.ts'), 'utf8');
  const runtimeStart = source.indexOf('const whatsappAdapterRuntime = String.raw`');
  assert.notEqual(runtimeStart, -1);
  const runtimeSnippet = source.slice(runtimeStart);

  assert.match(runtimeSnippet, /function isWhatsAppMessageDisplayQuotedNode/);
  assert.match(runtimeSnippet, /\[data-testid\*="quoted"\]/);
  assert.match(runtimeSnippet, /\[data-testid\*="quote"\]/);
  assert.match(runtimeSnippet, /function collectWhatsAppMessageDisplayReadableTextNodes/);
  assert.match(runtimeSnippet, /isWhatsAppMessageDisplayQuotedNode\(node, root\)/);
  assert.match(runtimeSnippet, /function resolveWhatsAppMessageDisplayTextBlockFromNode/);
  assert.match(runtimeSnippet, /isWhatsAppMessageDisplayQuotedNode\(candidate, root\)/);

  const readStart = runtimeSnippet.indexOf('function readMessageText(root)');
  assert.notEqual(readStart, -1);
  const readSnippet = runtimeSnippet.slice(readStart, readStart + 2600);
  assert.match(readSnippet, /collectWhatsAppMessageDisplayReadableTextNodes\(sanitizedRoot\)/);
  assert.match(readSnippet, /return '';\n    }/);
  assert.doesNotMatch(readSnippet, /return normalizeText\(sanitizedRoot\.textContent \|\| ''\)/);

  const nativeBlockStart = runtimeSnippet.indexOf('function findWhatsAppNativeMessageTextBlock(root)');
  assert.notEqual(nativeBlockStart, -1);
  const nativeBlockSnippet = runtimeSnippet.slice(nativeBlockStart, nativeBlockStart + 2600);
  assert.match(nativeBlockSnippet, /collectWhatsAppMessageDisplayReadableTextNodes\(root\)/);
  assert.match(nativeBlockSnippet, /isWhatsAppMessageDisplayQuotedNode\(node, root\)/);
});

test('local whatsapp runtime wires AI message-display retranslate actions onto the KT4 bridge', () => {
  const source = fs.readFileSync(path.join(__dirname, '../src/local-plugin-artifacts.ts'), 'utf8');
  const runtimeStart = source.indexOf('const whatsappAdapterRuntime = String.raw`');
  assert.notEqual(runtimeStart, -1);
  const runtimeSnippet = source.slice(runtimeStart);

  assert.match(runtimeSnippet, /function getWhatsAppAIMessageDisplayRetranslateAvailability/);
  assert.match(runtimeSnippet, /function resolveWhatsAppAIAvailabilityForAction/);
  assert.match(runtimeSnippet, /function showWhatsAppMessageDisplayActionNotice/);
  assert.match(runtimeSnippet, /function requestWhatsAppMessageDisplayRetranslate/);
  assert.match(runtimeSnippet, /function ensureWhatsAppMessageDisplayAIBadge/);
  assert.match(runtimeSnippet, /fill="transparent"/);
  assert.match(runtimeSnippet, /fill="currentColor"/);
  assert.match(runtimeSnippet, /badge\.style\.background = 'rgba\(255, 255, 255, 0\.18\)'/);
  assert.match(runtimeSnippet, /badge\.style\.color = 'rgba\(255, 255, 255, 0\.96\)'/);
  assert.match(runtimeSnippet, /badge\.setAttribute\('role', 'button'\)/);
  assert.match(runtimeSnippet, /badge\.addEventListener\('click'/);
  assert.match(runtimeSnippet, /void requestWhatsAppMessageDisplayRetranslate\(slot, event\.shiftKey \? 'expanded_context' : 'short_context'\)/);
  assert.doesNotMatch(runtimeSnippet, /showWhatsAppMessageDisplayActionNotice\(slot, resolveWhatsAppAIAvailabilityTitle\(availability\)\)/);
  assert.match(runtimeSnippet, /AI 正在重新翻译…/);
  assert.match(runtimeSnippet, /AI 正在结合更多上下文重翻…/);
  assert.match(runtimeSnippet, /showWhatsAppMessageDisplayActionNotice\(slot, 'AI 重翻完成'\)/);
  assert.match(runtimeSnippet, /contextMode:\s*normalizedContextMode/);
  assert.match(runtimeSnippet, /contextMessageLimit:\s*normalizedContextMode === 'expanded_context' \? 8 : 3/);
  assert.match(runtimeSnippet, /provider: 'ai-context'/);
  assert.match(runtimeSnippet, /normalized === 'ai-context'/);
  const requestStart = runtimeSnippet.indexOf('async function requestWhatsAppMessageDisplayRetranslate(slot, contextMode)');
  assert.notEqual(requestStart, -1);
  const requestSnippet = runtimeSnippet.slice(requestStart, requestStart + 5200);
  assert.match(requestSnippet, /setWhatsAppMessageDisplayRetranslatePending\(slot, true\)/);
  assert.match(requestSnippet, /AI 正在重新翻译…/);
  assert.doesNotMatch(requestSnippet, /const availability = await resolveWhatsAppAIAvailabilityForAction\(\)/);
  assert.ok(
    requestSnippet.indexOf('setWhatsAppMessageDisplayRetranslatePending(slot, true)') <
      requestSnippet.indexOf('bridge.requestAIMessageDisplayRetranslate({')
  );
  assert.match(source, /setWhatsAppMessageDisplayRetranslatePending\(slot, false\)/);
  assert.match(runtimeSnippet, /badge\.tabIndex = 0;/);
  assert.doesNotMatch(runtimeSnippet, /badge\.setAttribute\('aria-hidden', 'true'\)/);
  assert.doesNotMatch(runtimeSnippet, /badge\.style\.pointerEvents = 'none'/);
  assert.match(runtimeSnippet, /ensureWhatsAppMessageDisplayAIBadge\(slot, true\)/);
  assert.match(runtimeSnippet, /function ensureWhatsAppMessageDisplayProviderBadge/);
  assert.match(runtimeSnippet, /ensureWhatsAppMessageDisplayProviderBadge\(slot, providerForBadge\)/);
});

test('local whatsapp runtime places clickable AI badge at the translated message right edge', () => {
  const source = fs.readFileSync(path.join(__dirname, '../src/local-plugin-artifacts.ts'), 'utf8');
  const stylesStart = source.indexOf('const whatsappAdapterStyles = String.raw`');
  assert.notEqual(stylesStart, -1);
  const nextStylesStart = source.indexOf('const telegramAdapterStyles = String.raw`', stylesStart + 1);
  const stylesSnippet = source.slice(stylesStart, nextStylesStart === -1 ? stylesStart + 22000 : nextStylesStart);

  assert.doesNotMatch(source, /#(?:side|pane-side)\s+\[role="button"\]\s*\{\s*display:\s*none\s*!important;?\s*\}/);
  assert.doesNotMatch(source, /(?:see-archived|all-chats-archived|chatlist-panel-archived-button)[\s\S]{0,160}display:\s*none/i);
  assert.match(stylesSnippet, /position: relative !important;/);
  assert.match(stylesSnippet, /overflow: visible !important;/);
  assert.match(stylesSnippet, /padding: 6px 64px 6px 10px !important;/);
  assert.match(stylesSnippet, /data-kt4-message-display-copy-source="translation"\] \{[\s\S]*right: 34px !important;[\s\S]*bottom: 6px !important;/);
  assert.match(stylesSnippet, /\[data-kt4-message-display-ai-action="true"\] \{/);
  assert.match(stylesSnippet, /right: 8px !important;/);
  assert.match(stylesSnippet, /bottom: 6px !important;/);
  assert.match(stylesSnippet, /cursor: pointer !important;/);
  assert.match(stylesSnippet, /pointer-events: auto !important;/);
  assert.match(stylesSnippet, /\[data-kt4-message-display-ai-action="true"\]\[data-kt4-disabled="true"\]/);
  assert.match(stylesSnippet, /\[data-kt4-message-display-notice="true"\]/);
  assert.match(stylesSnippet, /\[data-kt4-message-display-provider="true"\] \{/);
  assert.match(stylesSnippet, /left: -28px !important;/);
  assert.match(stylesSnippet, /right: -28px !important;/);
  assert.match(stylesSnippet, /kt4-whatsapp-ai-spin/);
  assert.match(stylesSnippet, /kt4-whatsapp-ai-retranslate-pulse/);
});

test('local whatsapp runtime supports persisted side panel resizing', () => {
  const source = fs.readFileSync(path.join(__dirname, '../src/local-plugin-artifacts.ts'), 'utf8');
  const runtimeStart = source.indexOf('const whatsappAdapterRuntime = String.raw`');
  const stylesStart = source.indexOf('const whatsappAdapterStyles = String.raw`');
  assert.notEqual(runtimeStart, -1);
  assert.notEqual(stylesStart, -1);
  const runtimeSnippet = source.slice(runtimeStart);
  const stylesSnippet = source.slice(stylesStart, stylesStart + 7000);

  assert.match(runtimeSnippet, /WHATSAPP_SIDE_PANEL_WIDTH_STORAGE_KEY = 'kt4_whatsapp_side_panel_width_px'/);
  assert.match(runtimeSnippet, /function getWhatsAppArchivedPanelElement\(\)/);
  assert.match(runtimeSnippet, /\[data-testid="archived-chatlist"\]/);
  assert.match(runtimeSnippet, /\[data-testid="see-archived"\]/);
  assert.match(runtimeSnippet, /\[data-testid="all-chats-archived"\]/);
  assert.match(runtimeSnippet, /chatlist-panel-archived-button/);
  assert.match(runtimeSnippet, /function resolveWhatsAppSidePanelShellFromElement\(element\)/);
  assert.doesNotMatch(runtimeSnippet, /function isPlausibleWhatsAppSidePanelShell\(node\) \{\s*if \(!\(node instanceof HTMLElement\) \|\| !isElementVisible\(node\)\)/);
  assert.match(runtimeSnippet, /const style = window\.getComputedStyle\(node\);\s*if \(style\.display === 'none' \|\| style\.visibility === 'hidden'\) \{/);
  assert.match(runtimeSnippet, /rect\.left <= Math\.max\(96, viewportWidth \* 0\.08\)/);
  assert.match(runtimeSnippet, /const drawerLeft = element\.closest\('\[data-testid="drawer-left"\]'\)/);
  assert.match(runtimeSnippet, /if \(drawerLeft instanceof HTMLElement && isPlausibleWhatsAppSidePanelShell\(drawerLeft\)\) \{\s*return drawerLeft;\s*\}/);
  assert.doesNotMatch(runtimeSnippet, /const directCandidates = \[\s*element\.closest\('\[data-testid="drawer-left"\]'\)/);
  assert.match(runtimeSnippet, /function cleanupWhatsAppSidePanelResizeArtifacts\(activeShell\)/);
  assert.match(runtimeSnippet, /handle\.parentElement !== activeShell/);
  assert.match(runtimeSnippet, /node\.classList\.remove\('kt4-whatsapp-side-panel-resizable'\)/);
  assert.match(runtimeSnippet, /function resolveWhatsAppActiveSidePanelShell\(side, fallbackShell\)/);
  assert.match(runtimeSnippet, /side\.matches\('\[data-testid="archived-chatlist"\]'\)/);
  assert.match(runtimeSnippet, /side\.closest\('\[data-testid="drawer-left"\]'\)/);
  assert.match(runtimeSnippet, /function shouldApplyWhatsAppSidePanelInnerWidth\(element, shell\)/);
  assert.match(runtimeSnippet, /function applyWhatsAppSidePanelWidthStyles\(element, nextWidth\)/);
  assert.match(runtimeSnippet, /function syncWhatsAppNormalSidePanelWidthBehindArchivedDrawer\(activeShell, nextWidth\)/);
  assert.match(runtimeSnippet, /function syncWhatsAppArchivedDrawerActiveClass\(\)/);
  assert.match(runtimeSnippet, /function markWhatsAppArchivedDrawerTransitionIntent\(intent, durationMs\)/);
  assert.match(runtimeSnippet, /function scheduleWhatsAppArchivedDrawerChromeSync\(reason\)/);
  assert.match(runtimeSnippet, /function syncWhatsAppArchivedDrawerChrome\(reason\)/);
  assert.match(runtimeSnippet, /function handleWhatsAppArchivedDrawerIntentEvent\(event\)/);
  assert.match(runtimeSnippet, /isWhatsAppArchivedEntryTrigger\(target\)/);
  assert.match(runtimeSnippet, /isWhatsAppArchivedBackTrigger\(target\)/);
  assert.match(runtimeSnippet, /kt4-whatsapp-archived-drawer-opening/);
  assert.match(runtimeSnippet, /kt4-whatsapp-archived-drawer-closing/);
  assert.match(runtimeSnippet, /--kt4-whatsapp-side-panel-width/);
  assert.match(runtimeSnippet, /function getWhatsAppNormalSidePanelShell\(\)/);
  assert.match(runtimeSnippet, /function getWhatsAppSidePanelShell\(\)/);
  assert.match(runtimeSnippet, /function syncWhatsAppPassiveEmptyDrawerBoundary\(\)/);
  assert.match(runtimeSnippet, /isWhatsAppPassiveEmptyDrawer\(leftDrawer\)/);
  assert.match(runtimeSnippet, /document\.documentElement\.classList\.toggle\('kt4-whatsapp-empty-passive-drawer-boundary'/);
  assert.match(runtimeSnippet, /function clampWhatsAppSidePanelWidth\(width\)/);
  assert.match(runtimeSnippet, /window\.localStorage\.setItem\(WHATSAPP_SIDE_PANEL_WIDTH_STORAGE_KEY/);
  assert.match(runtimeSnippet, /element\.style\.setProperty\('flex', '0 0 ' \+ nextWidth \+ 'px', 'important'\)/);
  assert.match(runtimeSnippet, /cleanupWhatsAppSidePanelResizeArtifacts\(shell\);\s*shell\.classList\.add\('kt4-whatsapp-side-panel-resizable'\)/);
  assert.match(runtimeSnippet, /applyWhatsAppSidePanelWidthStyles\(shell, nextWidth\)/);
  assert.match(runtimeSnippet, /shouldApplyWhatsAppSidePanelInnerWidth\(side, shell\)/);
  assert.match(runtimeSnippet, /syncWhatsAppNormalSidePanelWidthBehindArchivedDrawer\(shell, nextWidth\)/);
  assert.match(runtimeSnippet, /document\.documentElement\.style\.setProperty\('--kt4-whatsapp-side-panel-width', nextWidth \+ 'px'\)/);
  assert.match(runtimeSnippet, /syncWhatsAppNormalSidePanelWidthBehindArchivedDrawer\(archivedDrawer, width\)/);
  assert.match(runtimeSnippet, /window\.addEventListener\('pointerdown', handleWhatsAppArchivedDrawerIntentEvent, true\)/);
  assert.match(runtimeSnippet, /window\.addEventListener\('click', handleWhatsAppArchivedDrawerIntentEvent, true\)/);
  assert.match(runtimeSnippet, /scheduleWhatsAppArchivedDrawerChromeSync\('list_mutation'\)/);
  assert.match(runtimeSnippet, /syncWhatsAppArchivedDrawerChrome\(reason \|\| 'probe'\);\s*ensureWhatsAppSidePanelResizer\(\);\s*scheduleWhatsAppArchivedDrawerChromeSync\(reason \|\| 'probe'\)/);
  assert.match(runtimeSnippet, /shellTarget: shell\.id \|\| shell\.getAttribute\('data-testid'\)/);
  assert.match(runtimeSnippet, /shellWidth: Math\.round\(shell\.getBoundingClientRect\(\)\.width \|\| 0\)/);
  assert.match(runtimeSnippet, /handle\.setAttribute\('role', 'separator'\)/);
  assert.match(runtimeSnippet, /handle\.addEventListener\('pointerdown'/);
  assert.match(runtimeSnippet, /window\.addEventListener\('pointermove', handleWhatsAppSidePanelPointerMove, true\)/);
  assert.match(runtimeSnippet, /window\.addEventListener\('pointerup', finishWhatsAppSidePanelResize, true\)/);
  assert.match(runtimeSnippet, /syncWhatsAppArchivedDrawerChrome\(reason \|\| 'probe'\);\s*ensureWhatsAppSidePanelResizer\(\)/);
  assert.match(runtimeSnippet, /ensureWhatsAppSidePanelResizer\(\);\s*scheduleWhatsAppArchivedDrawerChromeSync\(reason \|\| 'probe'\);\s*renderWhatsAppConversationEditButtons\(\)/);
  assert.match(stylesSnippet, /\.kt4-whatsapp-side-panel-resizer \{/);
  assert.match(stylesSnippet, /cursor: col-resize !important;/);
  assert.match(stylesSnippet, /background: #F5C77E !important;/);
  assert.match(stylesSnippet, /\.kt4-whatsapp-empty-passive-drawer-boundary \[data-testid="drawer-middle"\]/);
  assert.match(stylesSnippet, /border-left-color: transparent !important;/);
  assert.match(stylesSnippet, /html\.kt4-whatsapp-archived-drawer-opening \[data-testid="drawer-left"\]/);
  assert.match(stylesSnippet, /html\.kt4-whatsapp-archived-drawer-active \[data-testid="drawer-left"\]/);
  assert.match(stylesSnippet, /var\(--kt4-whatsapp-side-panel-width\) !important/);
  assert.match(stylesSnippet, /html\.kt4-whatsapp-archived-drawer-closing \[data-testid="drawer-left"\]:empty/);
  assert.match(stylesSnippet, /html\.kt4-whatsapp-archived-drawer-active\[data-kt4-desktop-theme="dark"\] \[data-testid="drawer-left"\]/);
});

test('local whatsapp runtime mounts translation preview overlay as portal kt4-actions host', () => {
  const source = fs.readFileSync(path.join(__dirname, '../src/local-plugin-artifacts.ts'), 'utf8');
  const runtimeStart = source.indexOf('const whatsappAdapterRuntime = String.raw`');
  assert.notEqual(runtimeStart, -1);
  const runtimeSnippet = source.slice(runtimeStart);

  assert.match(runtimeSnippet, /function findWhatsAppTranslationPreviewFooterHost\(/);
  assert.match(runtimeSnippet, /function ensureWhatsAppTranslationPreviewShell\(footer, options\)/);
  assert.match(runtimeSnippet, /function ensureWhatsAppComposerAugmentation\(reason\)/);
  assert.match(runtimeSnippet, /function isKt4ComposerAnchorCandidateNode\(node\)/);
  assert.match(runtimeSnippet, /function resolveWhatsAppComposerInputVisualAnchor\(inputNode, footer\)/);
  assert.match(runtimeSnippet, /function findWhatsAppComposerInputVisualPanel\(inputNode, footer\)/);
  assert.match(runtimeSnippet, /const WHATSAPP_PREVIEW_CONNECTED_COMPOSER_ATTR = 'data-kt4-whatsapp-preview-connected-composer'/);
  assert.match(runtimeSnippet, /const WHATSAPP_PREVIEW_CONNECTED_COMPOSER_KIND_ATTR = 'data-kt4-whatsapp-preview-connected-composer-kind'/);
  assert.match(runtimeSnippet, /function clearWhatsAppComposerConnectedInputSurface\(scope, exceptNode\)/);
  assert.match(runtimeSnippet, /function rectsShareComposerLane\(upperRect, lowerRect, tolerancePx\)/);
  assert.match(runtimeSnippet, /function syncWhatsAppComposerConnectedInputSurface\(shell, footer, mode\)/);
  assert.match(runtimeSnippet, /function isKt4ComposerAnchorCandidateNode\(node\) \{[\s\S]*isConnectedComposerAttribute\(name\)[\s\S]*return false;[\s\S]*name\.includes\('kt4'\)/);
  assert.match(runtimeSnippet, /function getWhatsAppComposerLayoutPanelOffset\(shell, panel\)/);
  assert.match(runtimeSnippet, /function inferWhatsAppComposerAuxiliaryPanelKind\(node, quote\)/);
  assert.match(runtimeSnippet, /function resolveWhatsAppComposerAuxiliaryPanelLayoutAnchor\(node, footer\)/);
  assert.match(runtimeSnippet, /function findWhatsAppComposerLinkPreviewLayoutAnchor\(footer\)/);
  assert.match(runtimeSnippet, /function findWhatsAppComposerCommonAuxiliaryStackAnchor\(footer, firstNode, secondNode, inputNode\)/);
  assert.match(runtimeSnippet, /function resolveWhatsAppComposerQuoteAlignmentAnchor\(quoteAnchor, auxPanelAnchor\)/);
  assert.match(runtimeSnippet, /function resolveWhatsAppComposerQuoteAlignmentBaseRect\(alignAnchor, footer, fallbackRect\)/);
  assert.match(runtimeSnippet, /const offsetParent = alignAnchor\.offsetParent/);
  assert.match(runtimeSnippet, /const parent = alignAnchor\.parentElement/);
  assert.match(runtimeSnippet, /function resolveWhatsAppComposerPreviewMinimumTop\(\)/);
  assert.match(runtimeSnippet, /node\.closest\('\[data-testid="compose-box-link-preview"\]'\)/);
  assert.match(runtimeSnippet, /const stackAnchor = findWhatsAppComposerCommonAuxiliaryStackAnchor\(footer, quoteAnchor, linkPreviewAnchor, inputNode\)/);
  assert.match(runtimeSnippet, /data-kt4-whatsapp-native-quote-align-stack/);
  assert.match(runtimeSnippet, /stack: quoteAnchor instanceof HTMLElement && alignAnchor !== quoteAnchor && alignAnchor\.contains\(quoteAnchor\)/);
  assert.match(runtimeSnippet, /resolveWhatsAppComposerAuxiliaryPanelLayoutAnchor\(candidates\[0\]\.node, footer\)/);
  assert.match(runtimeSnippet, /function findWhatsAppComposerAuxiliaryPanelAnchor\(footer, inputNode, quote\)/);
  assert.match(runtimeSnippet, /function chooseWhatsAppComposerLaneRect\(inputAnchorRect, auxPanelRect, footerRect\)/);
  assert.match(runtimeSnippet, /inputAnchorKind = visualAnchor\.node instanceof HTMLElement \? visualAnchor\.kind : \(fallbackInputAnchor instanceof HTMLElement \? 'fallback' : 'missing'\)/);
  assert.match(runtimeSnippet, /const isVisibleForLayout =/);
  assert.doesNotMatch(runtimeSnippet, /node instanceof HTMLElement && !isKt4OwnedNode\(node\) && isElementVisible\(node\)/);
  assert.match(runtimeSnippet, /node instanceof HTMLElement && !isKt4ComposerAnchorCandidateNode\(node\)/);
  assert.match(runtimeSnippet, /rect\.width >= Math\.max\(220, inputRect\.width \+ 80\)/);
  assert.match(runtimeSnippet, /rect\.height >= Math\.max\(40, inputRect\.height\)/);
  assert.match(runtimeSnippet, /const maxVisualHeight = Math\.max\(88, Math\.min\(260, inputRect\.height \+ 56\)\)/);
  assert.match(runtimeSnippet, /rect\.height <= maxVisualHeight/);
  assert.match(runtimeSnippet, /centerDistance <= Math\.max\(30, rect\.height\)/);
  assert.match(runtimeSnippet, /kind: 'visual-panel'/);
  assert.match(runtimeSnippet, /const WHATSAPP_COMPOSER_PREVIEW_AUX_STACK_GAP_PX = 0/);
  assert.doesNotMatch(runtimeSnippet, /WHATSAPP_TRANSLATION_PREVIEW_INLINE_INSET/);
  assert.doesNotMatch(runtimeSnippet, /inputWidth >= WHATSAPP_TRANSLATION_PREVIEW_INLINE_INSET \* 2 \+ 180/);
  assert.doesNotMatch(runtimeSnippet, /portalLeft = Math\.round\(\(Number\(inputRect\.left\) \|\| 0\) \+ inlineInset\)/);
  assert.doesNotMatch(runtimeSnippet, /portalWidth = Math\.max\(180, Math\.round\(inputWidth - inlineInset \* 2\)\)/);
  assert.match(runtimeSnippet, /const laneRect = chooseWhatsAppComposerLaneRect\(inputAnchorRect, auxPanelRect, footerRect\)/);
  assert.match(runtimeSnippet, /const desiredPreviewHeight = Number\.parseFloat\(shell\.dataset\.kt4PreviewComposerHeight \|\| ''\)/);
  assert.match(runtimeSnippet, /Number\.isFinite\(desiredPreviewHeight\) && desiredPreviewHeight > 0 \? desiredPreviewHeight : 0/);
  assert.match(runtimeSnippet, /const alignAnchor = resolveWhatsAppComposerQuoteAlignmentAnchor\(quoteAnchor, auxPanelAnchor\)/);
  assert.match(runtimeSnippet, /const alignmentBaseRect = alignAnchor instanceof HTMLElement/);
  assert.match(runtimeSnippet, /resolveWhatsAppComposerQuoteAlignmentBaseRect\(alignAnchor, footer, anchorRect\)/);
  assert.match(runtimeSnippet, /const alignmentBaseLeft = alignmentBaseRect/);
  assert.match(runtimeSnippet, /quotePanelAlign: alignAnchor instanceof HTMLElement \? \{/);
  assert.match(runtimeSnippet, /baseLeft: alignmentBaseLeft/);
  assert.match(runtimeSnippet, /alignmentBaseRect: alignmentBaseSnapshot/);
  assert.match(runtimeSnippet, /const quotePanelOffsetLeft = Math\.max\(/);
  assert.doesNotMatch(runtimeSnippet, /const quotePanelOffsetLeft = quoteAlignLeft - anchorLeft/);
  assert.match(runtimeSnippet, /const availablePreviewHeight = Math\.floor\(auxTopAbsolute - WHATSAPP_COMPOSER_PREVIEW_AUX_STACK_GAP_PX - previewMinimumTop\)/);
  assert.match(runtimeSnippet, /const resolvedShellHeight = Math\.max\(48, Math\.min\(shellHeight, availablePreviewHeight\)\)/);
  assert.match(runtimeSnippet, /const safeTop = auxTop - WHATSAPP_COMPOSER_PREVIEW_AUX_STACK_GAP_PX - resolvedShellHeight - panelOffsetTop/);
  assert.doesNotMatch(runtimeSnippet, /auxTopAbsolute - 10 - previewMinimumTop/);
  assert.doesNotMatch(runtimeSnippet, /auxTop - 10 - resolvedShellHeight - panelOffsetTop/);
  assert.doesNotMatch(runtimeSnippet, /safeTop < -260/);
  assert.match(runtimeSnippet, /portalLeft = Math\.round\(footerRect\.left \+ \(Number\(state\.left\) \|\| 0\)\)/);
  assert.match(runtimeSnippet, /portalTop = Math\.round\(footerRect\.top \+ \(Number\(state\.top\) \|\| 0\)\)/);
  assert.match(runtimeSnippet, /portalWidth = Math\.max\(180, Math\.round\(Number\(state\.width\) \|\| portalWidth\)\)/);
  assert.match(runtimeSnippet, /portalHeight = Math\.max\(48, Math\.round\(Number\(state\.height\) \|\| portalHeight\)\)/);
  assert.match(runtimeSnippet, /nativeInputRect: nativeInputSnapshot/);
  assert.match(runtimeSnippet, /auxPanelRect: auxPanelSnapshot/);
  assert.match(runtimeSnippet, /composeLaneRect: composeLaneSnapshot/);
  assert.match(runtimeSnippet, /previewInset: 0/);
  assert.match(runtimeSnippet, /function clearWhatsAppComposerOverlayMessageListAvoidance\(scope\)/);
  assert.match(runtimeSnippet, /function findWhatsAppComposerOverlayMessageScroller\(\)/);
  assert.match(runtimeSnippet, /function resolveWhatsAppComposerOverlayVisibleMessageBounds\(scroller\)/);
  assert.match(runtimeSnippet, /\[data-testid="conversation-panel-messages"\]/);
  assert.match(runtimeSnippet, /\[data-testid="msg-container"\]/);
  assert.match(runtimeSnippet, /\[data-testid\^="conv-msg-"\]/);
  assert.match(runtimeSnippet, /data-kt4-whatsapp-composer-overlay-avoidance/);
  assert.match(runtimeSnippet, /scroll-padding-bottom/);
  assert.match(runtimeSnippet, /const visibleMessageBounds = resolveWhatsAppComposerOverlayVisibleMessageBounds\(scroller\)/);
  assert.match(runtimeSnippet, /const effectiveMessageBottom = Math\.max/);
  assert.match(runtimeSnippet, /overlayTop < effectiveMessageBottom/);
  assert.match(runtimeSnippet, /Math\.ceil\(effectiveMessageBottom - overlayTop \+ 12\)/);
  assert.match(runtimeSnippet, /const connectedComposerSurface = nativeFloatingPanelAvoidance && nativeFloatingPanelAvoidance\.active/);
  assert.match(runtimeSnippet, /clearWhatsAppComposerConnectedInputSurface\(document\)/);
  assert.match(runtimeSnippet, /: syncWhatsAppComposerConnectedInputSurface\(shell, footer, mode\)/);
  assert.match(runtimeSnippet, /const messageListAvoidance = nativeFloatingPanelAvoidance && nativeFloatingPanelAvoidance\.active/);
  assert.match(runtimeSnippet, /clearWhatsAppComposerOverlayMessageListAvoidance\(document\)/);
  assert.match(runtimeSnippet, /: syncWhatsAppComposerOverlayMessageListAvoidance\(shell, state, mode\)/);
  assert.match(runtimeSnippet, /let diagnosticState = state/);
  assert.match(runtimeSnippet, /const alignedNode = footer\.querySelector\('\[data-kt4-whatsapp-native-quote-align="true"\]'\)/);
  assert.match(runtimeSnippet, /appliedQuotePanelAlignment: readWhatsAppComposerQuotePanelAlignment\(alignedNode\)/);
  assert.match(runtimeSnippet, /appliedQuotePanelRect: snapshotWhatsAppLayoutRect\(alignedNode\.getBoundingClientRect\(\)\)/);
  assert.match(runtimeSnippet, /\.\.\.diagnosticState/);
  assert.match(runtimeSnippet, /connectedComposerSurface/);
  assert.match(runtimeSnippet, /messageListAvoidance/);
  assert.match(runtimeSnippet, /inputSurface\.getAttribute\(WHATSAPP_PREVIEW_CONNECTED_COMPOSER_KIND_ATTR\) !== nextKind/);
  assert.match(runtimeSnippet, /function findWhatsAppComposerInputLayoutAnchor\(footer\)/);
  const composerInputAnchorSnippet = runtimeSnippet.slice(
    runtimeSnippet.indexOf('function findWhatsAppComposerInputLayoutAnchor'),
    runtimeSnippet.indexOf('function syncWhatsAppComposerOverlayAvoidance')
  );
  assert.match(composerInputAnchorSnippet, /isKt4OwnedNode\(node\)/);
  assert.doesNotMatch(composerInputAnchorSnippet, /isKt4InjectedNode/);
  assert.match(runtimeSnippet, /function ensureWhatsAppTranslationPreviewPortalRoot\(\)/);
  assert.match(runtimeSnippet, /function getWhatsAppTranslationPreviewPortalShell\(\)/);
  assert.match(runtimeSnippet, /root\.className = 'kt4-whatsapp-translation-preview-portal'/);
  assert.match(runtimeSnippet, /document\.body\.appendChild\(root\)/);
  assert.match(runtimeSnippet, /root\.appendChild\(shell\)/);
  assert.match(runtimeSnippet, /footer\.classList\.add\('kt4-whatsapp-translation-preview-footer'\)/);
  assert.match(runtimeSnippet, /shell\.className = 'kt4-actions kt4-whatsapp-translation-preview-shell'/);
  assert.match(runtimeSnippet, /shell\.dataset\.kt4Owned = 'true'/);
  assert.match(runtimeSnippet, /shell\.dataset\.kt4Owned = 'true'/);
  assert.doesNotMatch(runtimeSnippet, /footer\.insertBefore\(shell, footer\.firstChild\)/);
  assert.match(runtimeSnippet, /const hydrateContext = !\(options && options\.hydrateContext === false\)/);
  assert.match(runtimeSnippet, /ensureWhatsAppTranslationPreviewShell\(footer, \{\s*hydrateContext: false\s*\}\)/);
  assert.match(runtimeSnippet, /ensureWhatsAppTranslationPreviewFooterLifecycle\('input_ready'\)/);
  assert.match(runtimeSnippet, /function ensureWhatsAppTranslationPreviewFooterLifecycle\(reason\)/);
  assert.match(runtimeSnippet, /function armWhatsAppFooterOneShotObserver\(reason\)/);
  assert.match(runtimeSnippet, /function disconnectWhatsAppFooterOneShotObserver\(reason\)/);
  assert.match(runtimeSnippet, /function scheduleWhatsAppTranslationPreviewPostInjectCheck\(reason\)/);
  assert.match(runtimeSnippet, /function scheduleWhatsAppTranslationPreviewWarmup\(reason\)/);
  assert.match(runtimeSnippet, /function runWhatsAppTranslationPreviewWarmup\(reason\)/);
  assert.match(runtimeSnippet, /function resolveWhatsAppConversationSelectionIntentTarget\(target\)/);
  assert.match(runtimeSnippet, /function resolveWhatsAppConversationSelectionIntentQuickRow\(target\)/);
  assert.match(runtimeSnippet, /function getWhatsAppConversationSelectionIntentFingerprint\(target\)/);
  assert.match(runtimeSnippet, /function shouldSuppressWhatsAppConversationSelectionIntent\(eventType, fingerprint, nowMs\)/);
  assert.match(runtimeSnippet, /function isWhatsAppConversationSelectionTargetAlreadyActive\(target, fingerprint\)/);
  assert.match(runtimeSnippet, /function isWhatsAppPrimaryPointerActivationEvent\(event\)/);
  assert.match(runtimeSnippet, /eventType === 'contextmenu'/);
  assert.match(runtimeSnippet, /button !== 0/);
  assert.match(runtimeSnippet, /function markWhatsAppConversationListContextMenuActivity\(event, reason\)/);
  assert.match(runtimeSnippet, /function handleWhatsAppConversationListContextMenu\(event\)/);
  assert.match(runtimeSnippet, /function isWhatsAppConversationListDomMutationPaused\(reason\)/);
  assert.match(runtimeSnippet, /function resolveWhatsAppConversationListContextMenuLayer\(\)/);
  assert.match(runtimeSnippet, /function resolveWhatsAppConversationListContextMenuRoot\(\)/);
  assert.match(runtimeSnippet, /function observeWhatsAppConversationListContextMenuLayer\(reason\)/);
  assert.match(runtimeSnippet, /function releaseWhatsAppConversationListContextMenuLease\(reason\)/);
  assert.match(runtimeSnippet, /function syncWhatsAppConversationListContextMenuLeaseFromLayer\(reason\)/);
  assert.match(runtimeSnippet, /function deferWhatsAppConversationListDomMutation\(reason, options\)/);
  assert.match(runtimeSnippet, /function deferWhatsAppMessageDisplayTranslationDomMutation\(reason\)/);
  assert.match(runtimeSnippet, /function flushWhatsAppConversationListContextMenuDeferredDomMutation\(\)/);
  assert.match(runtimeSnippet, /function handleWhatsAppConversationSelectionIntent\(event\)/);
  assert.match(runtimeSnippet, /const WHATSAPP_CONVERSATION_SELECTION_INTENT_DEDUPE_MS = 450/);
  assert.match(runtimeSnippet, /const WHATSAPP_CONVERSATION_LIST_CONTEXT_MENU_GUARD_MS = 2500/);
  assert.match(runtimeSnippet, /const WHATSAPP_CONVERSATION_LIST_CONTEXT_MENU_FLUSH_DELAY_MS = 80/);
  assert.match(runtimeSnippet, /const WHATSAPP_CONVERSATION_LIST_CONTEXT_MENU_LAYER_PROBE_DELAYS_MS = \[0, 40, 160, 360\]/);
  assert.match(runtimeSnippet, /const WHATSAPP_CONVERSATION_LIST_CONTEXT_MENU_VISIBLE_EXTENSION_MS = 520/);
  assert.match(runtimeSnippet, /const WHATSAPP_CONVERSATION_LIST_CONTEXT_MENU_HEARTBEAT_MS = 180/);
  assert.match(runtimeSnippet, /conversationSelectionIntentSuppressedCount/);
  assert.match(runtimeSnippet, /conversationSelectionIntentAlreadyActiveCount/);
  assert.match(runtimeSnippet, /conversationSelectionIntentNonPrimaryIgnoredCount/);
  assert.match(runtimeSnippet, /conversationListContextMenuDomMutationDeferredCount/);
  assert.match(runtimeSnippet, /conversationListContextMenuDeferredFlushCount/);
  assert.match(runtimeSnippet, /conversationListContextMenuLayerObserveCount/);
  assert.match(runtimeSnippet, /conversationListContextMenuNativeMenuVisible/);
  assert.match(runtimeSnippet, /conversationListContextMenuLeaseActive/);
  assert.match(runtimeSnippet, /if \(isWhatsAppConversationSelectionTargetAlreadyActive\(target, fingerprint\)\) \{/);
  assert.match(runtimeSnippet, /window\.__kt4WhatsAppConversationRowClickHandlersInstalled/);
  assert.match(runtimeSnippet, /window\.addEventListener\('pointerdown', handleWhatsAppConversationSelectionIntent, true\)/);
  assert.match(runtimeSnippet, /window\.addEventListener\('mousedown', handleWhatsAppConversationSelectionIntent, true\)/);
  assert.match(runtimeSnippet, /window\.addEventListener\('click', handleWhatsAppConversationSelectionIntent, true\)/);
  assert.match(runtimeSnippet, /window\.addEventListener\('contextmenu', handleWhatsAppConversationListContextMenu, true\)/);
  assert.match(runtimeSnippet, /selectedRowEditButtonContextMenuSkippedCount/);
  assert.match(runtimeSnippet, /listContextMenuMutationSkippedCount/);
  assert.match(runtimeSnippet, /badge\.oncontextmenu = \(event\) => \{/);
  assert.match(runtimeSnippet, /markWhatsAppConversationListContextMenuActivity\(event, 'duplicate_fan_badge_contextmenu'\)/);
  assert.match(runtimeSnippet, /isWhatsAppConversationListDomMutationPaused\('apply-cache'\)/);
  assert.match(runtimeSnippet, /isWhatsAppConversationListDomMutationPaused\('render-visible'\)/);
  assert.match(runtimeSnippet, /isWhatsAppConversationListDomMutationPaused\('preview-render'\)/);
  assert.match(runtimeSnippet, /isWhatsAppConversationListDomMutationPaused\('edit-buttons'\)/);
  assert.match(runtimeSnippet, /deferWhatsAppConversationListDomMutation\('refresh-decorations-response'/);
  assert.match(runtimeSnippet, /deferWhatsAppMessageDisplayTranslationDomMutation\('message-display-render'\)/);
  assert.match(runtimeSnippet, /deferWhatsAppMessageDisplayTranslationDomMutation\('message-display-results'\)/);
  assert.match(runtimeSnippet, /deferWhatsAppMessageDisplayTranslationDomMutation\('message-display-overlay:' \+ triggerReason\)/);
  assert.match(runtimeSnippet, /isWhatsAppConversationListDomMutationPaused\('visual-work:' \+ normalizeText\(reason \|\| 'background'\)\)/);
  assert.doesNotMatch(runtimeSnippet, /data-kt4-wa-context-menu-layer-protected/);
  assert.doesNotMatch(runtimeSnippet, /layer\.style\.zIndex = '2147483647'/);
  assert.match(runtimeSnippet, /scheduleWhatsAppConversationDecorationImmediateRender\('contextmenu_deferred_flush:' \+ reason\)/);
  assert.doesNotMatch(runtimeSnippet, /handleWhatsAppConversationListContextMenu\(event\) \{[\s\S]{0,220}event\.preventDefault\(/);
  assert.doesNotMatch(runtimeSnippet, /scheduleWhatsAppTranslationPreviewWarmup\('conversation_row_click'\)/);
  assert.match(runtimeSnippet, /whatsAppFooterOneShotObserver\.observe\(main, \{\s*childList: true,\s*subtree: false\s*\}\)/);
  assert.match(runtimeSnippet, /let whatsAppTranslationPreviewPostInjectCheckFingerprint = ''/);
  assert.match(runtimeSnippet, /function getWhatsAppTranslationPreviewComposerReadyFingerprint\(\)/);
  assert.match(runtimeSnippet, /whatsAppTranslationPreviewPostInjectCheckFingerprint === fingerprint/);
  assert.match(runtimeSnippet, /if \(\(reason \|\| ''\) !== 'refresh_preview_shell'\) \{\s*scheduleWhatsAppTranslationPreviewRender\(0\);/);
  assert.match(runtimeSnippet, /translationPreviewFooterObserverHitCount: Number\(whatsAppReceiveRuntimeDiagnostics\.translationPreviewFooterObserverHitCount \|\| 0\) \+ 1/);
  assert.match(runtimeSnippet, /function shouldSkipWhatsAppTranslationPreviewWarmup\(reason\)/);
  assert.match(runtimeSnippet, /function isWhatsAppTranslationPreviewHotPathReason\(reason\)/);
  assert.match(runtimeSnippet, /function hasWhatsAppTranslationPreviewInputNode\(\)/);
  assert.match(runtimeSnippet, /translationPreviewWarmupSkippedCount/);
  assert.doesNotMatch(runtimeSnippet, /scheduleWhatsAppTranslationPreviewWarmup\('conversation_selection_mutation'\)/);
  assert.match(runtimeSnippet, /scheduleWhatsAppTranslationPreviewWarmup\('session_snapshot'\)/);
  assert.match(runtimeSnippet, /scheduleWhatsAppTranslationPreviewWarmup\('input_ready'\)/);
  assert.doesNotMatch(runtimeSnippet, /ensureWhatsAppTranslationPreviewFooterLifecycle\('conversation_switch_settled'\)/);
  assert.doesNotMatch(runtimeSnippet, /ensureWhatsAppTranslationPreviewFooterLifecycle\('session_snapshot'\)/);
  assert.match(runtimeSnippet, /ensureWhatsAppTranslationPreviewFooterLifecycle\('input_ready'\)/);
  assert.match(runtimeSnippet, /translationPreviewFooterObserverActive: true/);
  assert.match(runtimeSnippet, /translationPreviewFooterObserverActive: false/);
  assert.match(runtimeSnippet, /translationPreviewPostInjectCheckResult: ready \? 'ready' : 'repair'/);
  assert.match(runtimeSnippet, /ensureWhatsAppTranslationPreviewFooterLifecycle\('post_inject_check_repair'\)/);
  assert.doesNotMatch(runtimeSnippet, /ensureWhatsAppTranslationPreviewFooterLifecycle\(reason \|\| 'mutation_roots'\)/);
  assert.doesNotMatch(runtimeSnippet, /function installWhatsAppComposerPreviewReactHook\(reason\)/);
  assert.doesNotMatch(runtimeSnippet, /react_composer_hook/);
  assert.doesNotMatch(runtimeSnippet, /dom_composer_hook/);
  assert.doesNotMatch(runtimeSnippet, /function refreshWhatsAppComposerScopedObserver\(reason\)/);
  assert.match(runtimeSnippet, /function isWhatsAppTranslationPreviewComposerShellReady\(\)/);
  assert.match(runtimeSnippet, /translationPreviewBoundInput === inputNode/);
  assert.match(runtimeSnippet, /function getWhatsAppComposerNodeFingerprint\(composer\)/);
  assert.match(runtimeSnippet, /composer\.dataset\.kt4ComposerNodeId/);
  assert.match(runtimeSnippet, /footer\.dataset\.kt4ComposerFooterId/);
  assert.match(runtimeSnippet, /function markWhatsAppTranslationPreviewComposerWaiting\(reason\)/);
  assert.match(runtimeSnippet, /scheduleWhatsAppTranslationPreviewComposerRetry\(reason \|\| 'composer_waiting'\)/);
  assert.match(runtimeSnippet, /markWhatsAppTranslationPreviewComposerWaiting\('probe_composer_unavailable'\)/);
  assert.match(runtimeSnippet, /function ensureWhatsAppComposerBootstrapObserver\(reason\)/);
  assert.match(runtimeSnippet, /function handleWhatsAppComposerBootstrapMutation\(reason\)/);
  assert.match(runtimeSnippet, /ensureWhatsAppComposerBootstrapObserver\('bootstrap'\)/);
  assert.match(runtimeSnippet, /node\.matches\?\.\('#main'\)/);
  assert.match(runtimeSnippet, /node\.querySelector\?\.\('#main'\)/);
  assert.doesNotMatch(runtimeSnippet, /Node\.prototype\.appendChild/);
  assert.doesNotMatch(runtimeSnippet, /Element\.prototype\.insertBefore/);
  assert.doesNotMatch(runtimeSnippet, /else \{\s*unbindOutgoingSendInterception\(\);\s*clearWhatsAppTranslationPreviewShell\(\);\s*\}/);
  assert.match(runtimeSnippet, /bridge\.requestTranslationPreviewContext\(request\)/);
  assert.match(runtimeSnippet, /let translationPreviewContextHydrationInFlight = false/);
  assert.match(runtimeSnippet, /function hydrateWhatsAppTranslationPreviewContext\(shell, reason\)/);
  assert.match(runtimeSnippet, /hydrateWhatsAppTranslationPreviewContext\(shell, 'ensure_preview_shell'\)/);
  assert.match(runtimeSnippet, /hydrateWhatsAppTranslationPreviewContext\(shell, 'language_pill_missing'\)/);
  assert.match(runtimeSnippet, /bridge\.requestLocalTranslationPreview\(\{/);
  assert.match(runtimeSnippet, /\(tab\.dataset\.kt4PreviewMode \|\| tab\.dataset\.kt4PreviewMode\)/);
  assert.match(runtimeSnippet, /\(option\.dataset\.kt4PreviewSourceMode \|\| option\.dataset\.kt4PreviewSourceMode\)/);
  assert.match(runtimeSnippet, /const nextState = options && options\.state \? options\.state : 'idle'/);
  assert.match(runtimeSnippet, /shell\.dataset\.kt4State = nextState/);
  assert.match(runtimeSnippet, /const currentContext = translationPreviewContext \|\| await resolveWhatsAppTranslationPreviewContext\(shell\)/);
  assert.match(runtimeSnippet, /firstVisibleMessageDate: snapshot\.firstVisibleMessageDate \|\| undefined/);
  assert.match(runtimeSnippet, /\.\.\.request,\n\s*locale: resolveWhatsAppTranslationPreviewLocale\(\)/);
  assert.match(runtimeSnippet, /pill\.textContent !== '选择客户语言'/);
  assert.match(runtimeSnippet, /function resolveWhatsAppTranslationPreviewTargetLanguageSourceLabel\(context\)/);
  assert.match(runtimeSnippet, /source === 'port_default'/);
  assert.match(runtimeSnippet, /source === 'user_default'/);
  assert.match(runtimeSnippet, /source === 'phone_country_auto'/);
  assert.match(runtimeSnippet, /手机号 ' \+ callingCode \+ ' 自动识别/);
  assert.doesNotMatch(runtimeSnippet, /label \+ ' · ' \+ sourceLabel/);
  assert.match(runtimeSnippet, /function formatWhatsAppTranslationPreviewLanguageDisplay\(label, languageCode\)/);
  assert.match(runtimeSnippet, /function setWhatsAppTranslationPreviewLanguagePillContent\(pill, prefix, displayText, countryCode\)/);
  assert.match(runtimeSnippet, /kt4-whatsapp-translation-preview-language-flag/);
  assert.match(runtimeSnippet, /resolveWhatsAppTranslationPreviewLanguageCountryCode/);
  assert.match(runtimeSnippet, /formatWhatsAppTranslationPreviewLanguageDisplay\(\n\s*resolveWhatsAppTranslationPreviewTargetLanguageLabel\(context\),\n\s*context && context\.targetLang\n\s*\)/);
  assert.match(runtimeSnippet, /来源：/);
  assert.doesNotMatch(runtimeSnippet, /当前会话未匹配到客户，暂时无法修改/);
  assert.match(runtimeSnippet, /kt4-whatsapp-translation-preview-panel-provider/);
  assert.match(runtimeSnippet, /data-kt4-preview-role="panel-provider"/);
  assert.match(runtimeSnippet, /data-kt4-preview-role="forward-provider"/);
  assert.doesNotMatch(runtimeSnippet, /data-kt4-preview-role="provider" tabindex="-1">Google/);
  assert.match(runtimeSnippet, /buildWhatsAppMessageDisplayProviderBadgeMarkup\(descriptor\)/);
  assert.match(runtimeSnippet, /forwardTab\.replaceChildren\(providerIcon, labelNode\)/);
  assert.match(runtimeSnippet, /data-kt4-provider-kind="google"/);
  assert.match(runtimeSnippet, /kt4-whatsapp-translation-preview-panel-ai/);
  assert.match(runtimeSnippet, /data-kt4-preview-role="panel-ai"/);
  assert.match(runtimeSnippet, /function handleWhatsAppTranslationPreviewAIAction\(shell\)/);
  assert.match(runtimeSnippet, /bridge\.requestAIComposerAssist\(\{/);
  assert.match(runtimeSnippet, /const mode = hasContentText\(sourceText\) \? 'refine_translate' : 'reply_suggest'/);
  assert.match(runtimeSnippet, /sourceText: mode === 'refine_translate' \? sourceText : undefined/);
  assert.match(runtimeSnippet, /function handleWhatsAppTranslationPreviewPanelAIButtonClick\(shell\)/);
  assert.match(runtimeSnippet, /resolveWhatsAppPreviewAIActionState\(shell, context\)/);
  assert.match(runtimeSnippet, /const actionMarkup = resolveWhatsAppTranslationPreviewAIButtonMarkup\(sendReady\)/);
  assert.match(runtimeSnippet, /aiAction\.innerHTML = actionMarkup/);
  assert.match(runtimeSnippet, /function buildWhatsAppTranslationPreviewProviderMenuOptions\(context\)/);
  assert.match(runtimeSnippet, /channel: 'gpt-input-refine-translate'/);
  assert.match(runtimeSnippet, /description: 'AI 润色翻译，不读取上下文'/);
  assert.match(runtimeSnippet, /id: 'conversation-default'/);
  assert.match(runtimeSnippet, /translationPreferenceScope === 'temporary'/);
  assert.match(runtimeSnippet, /resetConversationPreference: true/);
  assert.match(runtimeSnippet, /仅当前对话生效/);
  assert.match(source, /function resolveWhatsAppTranslationPreviewSourceOriginalCopy\(key\)/);
  assert.match(source, /label: resolveWhatsAppTranslationPreviewSourceOriginalCopy\('label'\)/);
  assert.match(source, /descriptor\.kind === 'source-original'/);
  assert.match(source, /normalized === 'source-original'/);
  assert.match(runtimeSnippet, /composerTranslationChannel/);
  assert.match(runtimeSnippet, /const useGptInputChannel = composerTranslationChannel === 'gpt-input-refine-translate'/);
  assert.match(runtimeSnippet, /if \(useGptInputChannel && translationPreviewMode !== 'forward'\)/);
  assert.match(runtimeSnippet, /translationPreviewMode = 'forward'/);
  assert.match(source, /function isSameAsSourceForDifferentTranslationLanguage\(input\)/);
  assert.match(source, /function resolveInvalidTranslationPreviewMessage\(\)/);
  assert.match(runtimeSnippet, /function isWhatsAppSameAsSourceForDifferentTranslationLanguage\(input\)/);
  assert.match(runtimeSnippet, /function resolveWhatsAppInvalidTranslationPreviewMessage\(\)/);
  assert.match(runtimeSnippet, /managed_composer_preview_invalid_same_as_source/);
  assert.match(runtimeSnippet, /resolveWhatsAppInvalidTranslationPreviewMessage\(\)/);
  assert.match(runtimeSnippet, /function resolveWhatsAppManagedComposerSendVisualState\(\)/);
  assert.match(runtimeSnippet, /composerChannel === 'gpt-input-refine-translate'/);
  assert.match(runtimeSnippet, /kind: 'gpt-channel'/);
  assert.match(runtimeSnippet, /title: 'AI 翻译发送'/);
  assert.match(runtimeSnippet, /kind: 'ai-context-draft'/);
  assert.match(runtimeSnippet, /title: '发送 AI 生成内容'/);
  assert.match(runtimeSnippet, /managedComposerShell\.dataset\.kt4ComposerTranslationChannel = shell\.dataset\.kt4ComposerTranslationChannel/);
  assert.match(runtimeSnippet, /syncWhatsAppManagedComposerSendButtonVisual\(sendButton, visualState\)/);
  assert.match(runtimeSnippet, /sendButton\.classList\.toggle\('is-ai-send', stateKind !== 'normal'\)/);
  assert.match(runtimeSnippet, /sendButton\.classList\.toggle\('is-gpt-send', stateKind === 'gpt-channel'\)/);
  assert.match(source, /kt4-whatsapp-managed-composer-send-icon-ai/);
  assert.match(source, /kt4-managed-send-ai-corner-badge/);
  assert.match(runtimeSnippet, /aiMode: gptInputPreview \? 'input_refine_translate' : undefined/);
  assert.match(runtimeSnippet, /GPT 润色翻译，译成：/);
  assert.match(source, /function buildWhatsAppTranslationPreviewAISendIconMarkup\(\)/);
  assert.match(source, /kt4-whatsapp-translation-preview-panel-ai-send-icon/);
  assert.doesNotMatch(runtimeSnippet, /aiAction\.textContent = sendReady \? '发' : 'AI'/);
  assert.match(runtimeSnippet, /trigger: 'preview_ai_send'/);
  assert.match(runtimeSnippet, /function syncWhatsAppNativeComposerMirror\(input\)/);
  assert.match(runtimeSnippet, /function safelySyncWhatsAppNativeComposerMirror\(input, reason\)/);
  assert.match(runtimeSnippet, /function safelySyncWhatsAppTranslationPreviewPanelActions\(shell, context, reason\)/);
  assert.match(runtimeSnippet, /function safelyUpdateWhatsAppManagedComposerSendButton\(inputNode, reason\)/);
  const nativeMirrorStart = runtimeSnippet.indexOf('async function syncWhatsAppNativeComposerMirror(input)');
  const nativeMirrorEnd = runtimeSnippet.indexOf('function resolveWhatsAppPreviewAIActionState', nativeMirrorStart);
  assert.notEqual(nativeMirrorStart, -1);
  assert.notEqual(nativeMirrorEnd, -1);
  const nativeMirrorSnippet = runtimeSnippet.slice(nativeMirrorStart, nativeMirrorEnd);
  assert.match(nativeMirrorSnippet, /native_mirror_deferred/);
  assert.match(nativeMirrorSnippet, /native_mirror_sync_failed/);
  assert.match(nativeMirrorSnippet, /translation_preview_panel_sync_failed/);
  assert.match(nativeMirrorSnippet, /managed_composer_send_button_sync_failed/);
  assert.doesNotMatch(nativeMirrorSnippet, /setWhatsAppComposerInputText\(nativeInput, expectedText/);
  assert.match(runtimeSnippet, /triggerWhatsAppInternalOutgoingSend\(input, prepareRequest, prepareResult\)/);
  assert.doesNotMatch(runtimeSnippet, /await setWhatsAppComposerInputText\(replayInputNode, sendText/);
  assert.doesNotMatch(runtimeSnippet, /source: 'queued_send_replay_write'/);
  assert.doesNotMatch(runtimeSnippet, /source: 'queued_send_replay_write_focus_fallback'/);
  assert.match(runtimeSnippet, /await insertWhatsAppAIReplyDraft\(inputNode, draftText\)/);
  assert.match(runtimeSnippet, /async function insertWhatsAppAIReplyDraft\(inputNode, draftText\)/);
  assert.match(runtimeSnippet, /await setWhatsAppComposerInputText\(nativeInput, insertedText/);
  assert.match(runtimeSnippet, /source: 'ai_composer_reply_suggest'/);
  assert.match(runtimeSnippet, /rememberWhatsAppPreparedOutgoingTranslation\(\{/);
  assert.match(runtimeSnippet, /aiSourceKind: 'refine_translate_result'/);
  assert.match(runtimeSnippet, /'reply_suggest_translated_draft'/);
  assert.match(runtimeSnippet, /void safelySyncWhatsAppNativeComposerMirror\(\{/);
  assert.match(runtimeSnippet, /managed_composer_preview_empty_result/);
  assert.doesNotMatch(runtimeSnippet, /const availability = await resolveWhatsAppAIAvailabilityForAction\(\)/);
  assert.ok(
    runtimeSnippet.indexOf('shell.dataset.kt4AIPending = fingerprint') <
      runtimeSnippet.indexOf('bridge.requestAIComposerAssist({')
  );
  assert.match(runtimeSnippet, /provider: activePreviewProvider === 'ai-context' \? 'ai-context' : context\.selectedProvider/);
  assert.match(runtimeSnippet, /setWhatsAppTranslationPreviewActiveProvider\(shell, 'ai-context'\)/);
  assert.match(runtimeSnippet, /kt4-whatsapp-translation-preview-overflow-trigger/);
  assert.match(runtimeSnippet, /kt4-whatsapp-translation-preview-overflow-menu/);
  assert.match(runtimeSnippet, /function syncWhatsAppTranslationPreviewToolbarOverflow\(shell\)/);
  assert.match(runtimeSnippet, /closeAllWhatsAppTranslationPreviewOverflowMenus\(\)/);
  const overflowStart = runtimeSnippet.indexOf('function syncWhatsAppTranslationPreviewToolbarOverflow(shell) {');
  assert.notEqual(overflowStart, -1);
  const overflowSnippet = runtimeSnippet.slice(overflowStart, overflowStart + 7200);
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
  assert.match(runtimeSnippet, /function findWhatsAppNativeComposerFloatingPanelAvoidance\(shell, footer\)/);
  assert.match(runtimeSnippet, /function collectWhatsAppComposerNativeOverlayAvoidanceRects\(footer\)/);
  assert.match(runtimeSnippet, /\[data-testid="expressions-panel"\]/);
  assert.match(runtimeSnippet, /\[role="dialog"\]/);
  assert.match(runtimeSnippet, /\[aria-modal="true"\]/);
  assert.match(runtimeSnippet, /\[data-animate-modal-popup="true"\]/);
  assert.match(runtimeSnippet, /\[data-testid="confirm-popup"\]/);
  assert.match(runtimeSnippet, /doWhatsAppLayoutRectsOverlap\(rect, candidateRect, 4\)/);
  assert.match(runtimeSnippet, /doWhatsAppLayoutRectsOverlap\(entry\.rect, candidateRect, 4\)/);
  assert.match(runtimeSnippet, /native_composer_overlay_blocks_input/);
  assert.match(runtimeSnippet, /data-kt4-whatsapp-native-floating-panel-avoidance/);
  assert.match(runtimeSnippet, /nativeFloatingPanelAvoidance/);
  assert.match(runtimeSnippet, /native_floating_panel_avoidance/);
  assert.match(runtimeSnippet, /composer_overlay_native_floating_panel_interaction/);
  assert.match(runtimeSnippet, /event\.type === 'click'/);
  assert.match(runtimeSnippet, /target\.closest\('\[role="dialog"\]'\)/);
  assert.match(source, /\.kt4-actions\.kt4-whatsapp-translation-preview-shell\[data-kt4-whatsapp-native-floating-panel-avoidance="true"\] \{[\s\S]*visibility: hidden !important;[\s\S]*pointer-events: none !important;/);
  assert.match(runtimeSnippet, /function buildWhatsAppComposerQuoteFingerprint\(context\)/);
  assert.match(runtimeSnippet, /function isWhatsAppComposerSafeForPostSendQuoteCleanup\(inputNode, expectedContext\)/);
  assert.match(runtimeSnippet, /hasContentText\(currentText\)/);
  assert.match(runtimeSnippet, /function clearWhatsAppActiveComposeQuotedMessageState\(inputNode, expectedContext\)/);
  assert.match(runtimeSnippet, /activeChat\.set\(field, null\)/);
  assert.match(runtimeSnippet, /activeChat\.unset\(field\)/);
  assert.match(runtimeSnippet, /function dispatchWhatsAppNativeQuoteCancelActivation\(cancelButton\)/);
  assert.match(runtimeSnippet, /new PointerEvent\('pointerdown'/);
  assert.match(runtimeSnippet, /new MouseEvent\('mousedown'/);
  assert.match(runtimeSnippet, /new MouseEvent\('click'/);
  assert.match(runtimeSnippet, /clearWhatsAppComposerQuotePreview\(input\.inputNode, 'whatsapp_internal_sent', cleanupContext\)/);
  assert.match(runtimeSnippet, /function markWhatsAppQuotedMessageAccentNode\(quote\)/);
  assert.match(runtimeSnippet, /data-kt4-whatsapp-quote-accent/);
  assert.match(source, /\.kt4-whatsapp-translation-preview-footer \{/);
  assert.match(source, /margin-top: 80px !important;/);
  assert.match(source, /\.kt4-whatsapp-translation-preview-portal \{/);
  assert.match(source, /\.kt4-whatsapp-translation-preview-portal \{[\s\S]*z-index: var\(--kt4-whatsapp-translation-preview-z-index, 150\);/);
  assert.match(source, /pointer-events: none !important;/);
  assert.match(source, /\.kt4-actions\.kt4-whatsapp-translation-preview-shell \{/);
  assert.match(source, /position: fixed;/);
  assert.match(source, /left: var\(--kt4-whatsapp-translation-preview-left/);
  assert.match(source, /top: var\(--kt4-whatsapp-translation-preview-top/);
  assert.match(source, /width: var\(--kt4-whatsapp-translation-preview-width/);
  assert.match(source, /height: var\(--kt4-whatsapp-translation-preview-height/);
  assert.match(source, /const WHATSAPP_PREVIEW_GEOMETRY_STATE_ATTR = 'data-kt4-whatsapp-preview-geometry-state';/);
  assert.match(source, /function markWhatsAppTranslationPreviewGeometryPending\(shell, reason\)/);
  assert.match(source, /shell\.setAttribute\(WHATSAPP_PREVIEW_GEOMETRY_STATE_ATTR, 'pending'\);/);
  assert.match(source, /function markWhatsAppTranslationPreviewGeometryReady\(shell, reason\)/);
  assert.match(source, /markWhatsAppTranslationPreviewGeometryReady\(shell, reason \|\| 'composer_overlay_sync'\);/);
  assert.match(source, /\.kt4-actions\.kt4-whatsapp-translation-preview-shell:not\(\[data-kt4-whatsapp-preview-geometry-state="ready"\]\) \{[\s\S]*visibility: hidden !important;[\s\S]*opacity: 0 !important;[\s\S]*pointer-events: none !important;/);
  assert.match(source, /\.kt4-actions\.kt4-whatsapp-translation-preview-shell \{[\s\S]*z-index: var\(--kt4-whatsapp-translation-preview-z-index, 150\);/);
  assert.match(source, /box-sizing: border-box;/);
  assert.match(source, /\.kt4-whatsapp-translation-preview-toolbar \{\n  position: absolute;\n  top: -42px;/);
  assert.match(source, /\.kt4-whatsapp-translation-preview-toolbar \{[\s\S]*z-index: var\(--kt4-whatsapp-translation-preview-toolbar-z-index, 3\);/);
  assert.match(source, /\.kt4-whatsapp-translation-preview-toolbar \{[\s\S]*width: calc\(100% - 8px\);[\s\S]*justify-content: flex-end;[\s\S]*max-width: none;/);
  assert.match(source, /\.kt4-whatsapp-translation-preview-panel \{[\s\S]*top: -15px;/);
  assert.match(source, /border-radius: 14px 14px 0 0 !important;/);
  assert.match(source, /#main footer\.kt4-whatsapp-translation-preview-footer \[data-kt4-whatsapp-preview-connected-composer="true"\] \{[\s\S]*border-top-left-radius: 0 !important;[\s\S]*border-top-right-radius: 0 !important;/);
  assert.match(source, /\[data-kt4-whatsapp-native-quote-align="true"\],[\s\S]*border-top-left-radius: 0 !important;[\s\S]*border-top-right-radius: 0 !important;/);
  assert.match(source, /\[data-kt4-whatsapp-native-quote-align="true"\] \[data-testid="popup_panel"\]/);
  assert.match(source, /\[data-kt4-whatsapp-native-quote-align="true"\] \[data-testid="compose-box-link-preview"\]/);
  assert.match(source, /\[data-kt4-whatsapp-quote-accent="true"\] \{[\s\S]*background: var\(--kt4-wa-theme-accent/);
  const whatsAppThemeStart = source.indexOf('--kt4-wa-theme-accent:');
  assert.notEqual(whatsAppThemeStart, -1);
  const whatsAppThemeSnippet = source.slice(whatsAppThemeStart, whatsAppThemeStart + 5200);
  assert.match(whatsAppThemeSnippet, /--kt4-wa-theme-accent:/);
  assert.match(whatsAppThemeSnippet, /--kt4-wa-theme-accent-soft:/);
  assert.match(whatsAppThemeSnippet, /--kt4-wa-theme-accent-strong:/);
  assert.match(source, /--kt4-wa-theme-accent-fg:/);
  assert.match(source, /--kt4-wa-preview-accent-fg: var\(--kt4-wa-theme-accent-fg/);
  assert.match(whatsAppThemeSnippet, /kt4-whatsapp-translation-preview-overflow-option\.is-active[\s\S]*var\(--kt4-wa-theme-accent-strong/);
  assert.match(whatsAppThemeSnippet, /kt4-whatsapp-translation-preview-overflow-option\.is-active[\s\S]*var\(--kt4-wa-theme-accent-soft/);
  assert.match(source, /kt4-whatsapp-translation-preview-source-option\.is-active[\s\S]*color: var\(--kt4-wa-theme-accent-fg/);
  assert.match(source, /kt4-whatsapp-translation-preview-tab\.is-active[\s\S]*color: var\(--kt4-wa-theme-accent-fg/);
  assert.match(source, /data-kt4-desktop-theme="dark"\] \.kt4-whatsapp-translation-preview-panel-ai\.is-active[\s\S]*color: var\(--kt4-wa-theme-accent-fg/);
  assert.doesNotMatch(whatsAppThemeSnippet, /kt4-whatsapp-translation-preview-overflow-option\.is-active[\s\S]*rgba\(122, 92, 255/);
  assert.match(source, /\.kt4-whatsapp-translation-preview-text \{[\s\S]*display: flex;[\s\S]*align-items: center;/);
  assert.match(source, /\.kt4-whatsapp-translation-preview-text\[data-kt4-preview-overflow="true"\] \{/);
  assert.match(runtimeSnippet, /textNode\.dataset\.kt4PreviewOverflow = hasOverflow \? 'true' : 'false'/);
  assert.match(source, /\.kt4-whatsapp-translation-preview-toolbar \[hidden\] \{/);
  assert.match(source, /\.kt4-whatsapp-translation-preview-overflow-menu \{/);
  assert.match(source, /\.kt4-whatsapp-translation-preview-panel-provider,/);
  assert.match(source, /\.kt4-whatsapp-translation-preview-panel-ai\.is-send-ready/);
  assert.match(source, /aiAction\.classList\.toggle\('is-send-ready', sendReady\)/);
  assert.match(source, /\.kt4-whatsapp-translation-preview-panel-provider\[data-kt4-provider-kind="google"\] \{/);
  assert.match(source, /\.kt4-whatsapp-translation-preview-panel-provider svg,/);
  assert.match(source, /\.kt4-whatsapp-translation-preview-panel-ai \{/);
  assert.match(source, /aiAction\.classList\.toggle\('is-pending', pending\)/);
  assert.match(source, /\.kt4-whatsapp-translation-preview-panel-ai\.is-pending/);
  assert.match(source, /function syncWhatsAppTranslationPreviewComposerHeight\(shell, inputNode, options\)/);
  assert.match(source, /normalizeText\(shell\.dataset\.kt4ComposerTranslationChannel \|\| ''\) === 'source-original'/);
  assert.match(source, /const compactPreviewHeight = 48;/);
  assert.match(source, /compactPreview \? compactPreviewHeight : Math\.max\(48, Math\.min\(nativeHeight, previewBudget\)\)/);
  assert.match(source, /const totalBudget = Math\.max\(96, Math\.min\(320, Math\.floor\(viewportHeight \* 0\.44\), viewportHeight - minMessageHeight\)\)/);
  assert.match(source, /inputNode\.style\.setProperty\('max-height', inputBudget \+ 'px', 'important'\)/);
  assert.match(source, /syncWhatsAppTranslationPreviewComposerHeight\(shell, inputNode, \{\n        compactPreview: composerTranslationChannel === 'source-original'\n      \}\);/);
  assert.match(source, /--kt4-preview-composer-height/);
  assert.match(source, /--kt4-preview-content-height/);
  assert.match(source, /--kt4-preview-input-budget-height/);
  assert.match(source, /--kt4-preview-total-budget-height/);
  assert.match(source, /\.kt4-whatsapp-translation-preview-panel \{[\s\S]*height: var\(--kt4-preview-composer-height, auto\);/);
  assert.match(source, /\.kt4-whatsapp-translation-preview-text \{[\s\S]*max-height: var\(--kt4-preview-content-height, 120px\);/);
  assert.match(source, /\.kt4-whatsapp-translation-preview-text \{[\s\S]*overflow-y: auto;/);
  assert.match(source, /\.kt4-whatsapp-translation-preview-text \{[\s\S]*user-select: text !important;/);
  assert.match(source, /\.kt4-whatsapp-translation-preview-text \{[\s\S]*pointer-events: auto;/);
  assert.match(source, /kt4-whatsapp-translation-preview-copy/);
  assert.match(source, /function syncWhatsAppTranslationPreviewCopyAction\(shell\)/);
  assert.match(source, /void handleWhatsAppTranslationPreviewCopyButtonClick\(button\)/);
  assert.match(source, /source: 'translation_preview'/);
  assert.match(source, /textNode\.scrollTop = 0;/);
  assert.match(source, /syncWhatsAppTranslationPreviewCopyAction\(shell\)/);
  assert.match(source, /kt4-whatsapp-ai-composer-panel-sweep/);
  assert.match(source, /kt4-whatsapp-ai-composer-spin/);
  assert.match(source, /\.kt4-whatsapp-translation-preview-overflow-trigger \{/);
  assert.match(source, /\.kt4-whatsapp-translation-preview-pill\[data-kt4-preview-role="language"\]\.is-disabled \{/);
});

test('local whatsapp translation preview preserves multiline content text in panel and prepared send cache', () => {
  const source = fs.readFileSync(path.join(__dirname, '../src/local-plugin-artifacts.ts'), 'utf8');
  const messageStart = source.indexOf('function setWhatsAppTranslationPreviewMessage(shell, text, options) {');
  const messageEnd = source.indexOf('function syncWhatsAppTranslationPreviewComposerHeight', messageStart);
  const messageSnippet = source.slice(messageStart, messageEnd);
  const rememberStart = source.indexOf('function rememberWhatsAppPreparedOutgoingTranslation(input) {');
  const rememberEnd = source.indexOf('function resolveWhatsAppAIReplyDraftMatch', rememberStart);
  const rememberSnippet = source.slice(rememberStart, rememberEnd);
  const prePlainStart = source.indexOf('function readWhatsAppPrePlainTextListPrefix(node) {');
  const prePlainEnd = source.indexOf('function readWhatsAppComposerInlineDomText(node) {', prePlainStart);
  const prePlainSnippet = source.slice(prePlainStart, prePlainEnd);
  const composerInlineStart = source.indexOf('function readWhatsAppComposerInlineDomText(node) {');
  const composerInlineEnd = source.indexOf('function readWhatsAppComposerLineBlockDomText(node) {', composerInlineStart);
  const composerInlineSnippet = source.slice(composerInlineStart, composerInlineEnd);
  const composerReadStart = source.indexOf('function readWhatsAppComposerText(node) {');
  const composerReadEnd = source.indexOf('function dispatchComposerInputEvents(node) {', composerReadStart);
  const composerReadSnippet = source.slice(composerReadStart, composerReadEnd);
  const previewRenderStart = source.indexOf('async function renderWhatsAppTranslationPreview(shell, inputNode) {');
  const previewRenderEnd = source.indexOf('function bindWhatsAppTranslationPreviewInput(inputNode) {', previewRenderStart);
  const previewRenderSnippet = source.slice(previewRenderStart, previewRenderEnd);

  assert.ok(messageStart >= 0 && messageEnd > messageStart);
  assert.match(messageSnippet, /const nextText = typeof text === 'string' \? text : '';/);
  assert.match(messageSnippet, /textNode\.textContent = nextText;/);
  assert.match(messageSnippet, /shell\.dataset\.kt4PreviewMessageRendered === 'true'/);
  assert.doesNotMatch(messageSnippet, /normalizeText\(text\)|normalizeWhitespace\(text\)|text\.trim\(\)/);
  assert.match(source, /\.kt4-whatsapp-translation-preview-text \{[\s\S]*white-space: pre-wrap;/);
  assert.ok(rememberStart >= 0 && rememberEnd > rememberStart);
  assert.match(rememberSnippet, /const translatedText = sanitizeWhatsAppOutgoingTranslatedText\(input && input\.translatedText\)/);
  assert.match(rememberSnippet, /const sourceText = normalizeContentText\(input && input\.sourceText\)/);
  assert.doesNotMatch(rememberSnippet, /normalizeText\(input && input\.translatedText\)|normalizeText\(input && input\.sourceText\)/);
  assert.ok(prePlainStart >= 0 && prePlainEnd > prePlainStart);
  assert.match(prePlainSnippet, /data-pre-plain-text/);
  assert.match(prePlainSnippet, /\\d\{1,4\}/);
  assert.match(prePlainSnippet, /\[一二三四五六七八九十百千\]/);
  assert.ok(composerInlineStart >= 0 && composerInlineEnd > composerInlineStart);
  assert.match(composerInlineSnippet, /const prefix = readWhatsAppPrePlainTextListPrefix\(node\)/);
  assert.match(composerInlineSnippet, /prefix \+ text/);
  assert.ok(composerReadStart >= 0 && composerReadEnd > composerReadStart);
  assert.match(source, /function readWhatsAppComposerStructuredDomText\(node\) \{/);
  assert.match(source, /function readWhatsAppComposerLineBlockDomText\(node\) \{/);
  assert.match(source, /node\.nodeName === 'P' \|\| node\.nodeName === 'DIV' \|\| node\.nodeName === 'LI'/);
  assert.match(composerReadSnippet, /return readWhatsAppComposerStructuredDomText\(clone\);/);
  assert.doesNotMatch(composerReadSnippet, /return normalizeContentText\(clone\.innerText \|\| clone\.textContent \|\| ''\);/);
  assert.ok(previewRenderStart >= 0 && previewRenderEnd > previewRenderStart);
  assert.match(previewRenderSnippet, /isWhatsAppTranslationPreviewRequestCurrent\(/);
  assert.match(source, /const currentSourceText = normalizeContentText\(readWhatsAppOutgoingSourceText\(inputNode\)\)/);
  assert.doesNotMatch(previewRenderSnippet, /normalizeText\(readWhatsAppOutgoingSourceText\(inputNode\)\) !== normalizeText\(currentInputText\)/);
});

test('local whatsapp translation preview invalidates stale prepared results on source edits', () => {
  const source = fs.readFileSync(path.join(__dirname, '../src/local-plugin-artifacts.ts'), 'utf8');
  const invalidationStart = source.indexOf('function invalidateWhatsAppTranslationPreviewForInputChange(inputNode, reason, inputType) {');
  const invalidationEnd = source.indexOf('function handleWhatsAppTranslationPreviewInputChanged', invalidationStart);
  const invalidationSnippet = source.slice(invalidationStart, invalidationEnd);
  const requestCurrentStart = source.indexOf('function isWhatsAppTranslationPreviewRequestCurrent');
  const requestCurrentEnd = source.indexOf('function setWhatsAppTranslationPreviewMessage', requestCurrentStart);
  const requestCurrentSnippet = source.slice(requestCurrentStart, requestCurrentEnd);
  const bindStart = source.indexOf('function bindWhatsAppTranslationPreviewInput(inputNode) {');
  const bindEnd = source.indexOf('function refreshWhatsAppTranslationPreviewShell', bindStart);
  const bindSnippet = source.slice(bindStart, bindEnd);
  const unbindStart = source.indexOf('function unbindWhatsAppTranslationPreviewInput() {');
  const unbindEnd = source.indexOf('function clearWhatsAppTranslationPreviewDebounce', unbindStart);
  const unbindSnippet = source.slice(unbindStart, unbindEnd);
  const renderStart = source.indexOf('async function renderWhatsAppTranslationPreview(shell, inputNode) {');
  const renderEnd = source.indexOf('function bindWhatsAppTranslationPreviewInput(inputNode) {', renderStart);
  const renderSnippet = source.slice(renderStart, renderEnd);
  const prepareRequestStart = source.indexOf('function buildOutgoingPrepareRequest(input) {', renderEnd);
  const prepareRequestEnd = source.indexOf('async function resolveWhatsAppOutgoingPrepareContext', prepareRequestStart);
  const prepareRequestSnippet = source.slice(prepareRequestStart, prepareRequestEnd);
  const contextStart = source.indexOf('async function resolveWhatsAppTranslationPreviewContext(shell) {');
  const contextEnd = source.indexOf('async function hydrateWhatsAppTranslationPreviewContext', contextStart);
  const contextSnippet = source.slice(contextStart, contextEnd);

  assert.ok(invalidationStart >= 0 && invalidationEnd > invalidationStart);
  assert.ok(requestCurrentStart >= 0 && requestCurrentEnd > requestCurrentStart);
  assert.ok(bindStart >= 0 && bindEnd > bindStart);
  assert.ok(unbindStart >= 0 && unbindEnd > unbindStart);
  assert.ok(renderStart >= 0 && renderEnd > renderStart);
  assert.ok(prepareRequestStart >= 0 && prepareRequestEnd > prepareRequestStart);
  assert.ok(contextStart >= 0 && contextEnd > contextStart);
  assert.match(source, /let translationPreviewBoundBeforeInputHandler = null/);
  assert.match(source, /let translationPreviewBoundKeydownHandler = null/);
  assert.match(source, /let translationPreviewBoundCutHandler = null/);
  assert.match(source, /let translationPreviewBoundPasteHandler = null/);
  assert.match(source, /let whatsAppTranslationPreviewAIOverride = null/);
  assert.match(source, /let translationPreviewLatestInputFingerprint = ''/);
  assert.match(source, /let translationPreviewActiveRequestFingerprint = ''/);
  assert.match(source, /const WHATSAPP_TRANSLATION_PREVIEW_DELETE_DEBOUNCE_MS = 70/);
  assert.match(source, /const WHATSAPP_TRANSLATION_PREVIEW_PASTE_DEBOUNCE_MS = 100/);
  assert.match(source, /const WHATSAPP_TRANSLATION_PREVIEW_COMPOSITION_DEBOUNCE_MS = 80/);
  assert.match(source, /function buildWhatsAppTranslationPreviewInputFingerprint\(input\) \{/);
  assert.match(source, /function resolveWhatsAppTranslationPreviewUpdatingText\(activeProvider\) \{/);
  assert.match(source, /function rememberWhatsAppTranslationPreviewAIOverride\(input\) \{/);
  assert.match(source, /function resolveWhatsAppTranslationPreviewAIOverrideMatch\(input\) \{/);
  assert.match(source, /function clearWhatsAppTranslationPreviewAIOverrideUnlessMatches\(input, reason\) \{/);
  assert.match(invalidationSnippet, /translationPreviewInFlightToken \+= 1/);
  assert.match(invalidationSnippet, /translationPreviewLatestInputFingerprint = inputFingerprint/);
  assert.match(invalidationSnippet, /translationPreviewActiveRequestFingerprint = ''/);
  assert.match(invalidationSnippet, /clearWhatsAppTranslationPreviewAIOverrideUnlessMatches\(\{/);
  assert.match(invalidationSnippet, /clearWhatsAppPreparedOutgoingTranslation\(\)/);
  assert.match(invalidationSnippet, /kind: 'preview-input-updating'/);
  assert.match(invalidationSnippet, /resolveWhatsAppTranslationPreviewUpdatingText\(activeProvider\)/);
  assert.match(invalidationSnippet, /kind: 'preview-input-cleared'/);
  assert.match(invalidationSnippet, /return 0;/);
  assert.match(requestCurrentSnippet, /context: translationPreviewContext/);
  assert.doesNotMatch(requestCurrentSnippet, /translationPreviewContext \|\| context/);
  assert.match(requestCurrentSnippet, /requestToken !== translationPreviewInFlightToken/);
  assert.match(requestCurrentSnippet, /currentSourceText !== expectedSourceText/);
  assert.match(requestCurrentSnippet, /requestFingerprint !== translationPreviewLatestInputFingerprint/);
  assert.match(requestCurrentSnippet, /requestFingerprint !== translationPreviewActiveRequestFingerprint/);
  assert.match(requestCurrentSnippet, /requestFingerprint !== currentFingerprint/);
  assert.match(bindSnippet, /addEventListener\('beforeinput', translationPreviewBoundBeforeInputHandler, true\)/);
  assert.match(bindSnippet, /addEventListener\('keydown', translationPreviewBoundKeydownHandler, true\)/);
  assert.match(bindSnippet, /addEventListener\('cut', translationPreviewBoundCutHandler, true\)/);
  assert.match(bindSnippet, /addEventListener\('paste', translationPreviewBoundPasteHandler, true\)/);
  assert.match(unbindSnippet, /removeEventListener\('beforeinput', translationPreviewBoundBeforeInputHandler, true\)/);
  assert.match(unbindSnippet, /removeEventListener\('keydown', translationPreviewBoundKeydownHandler, true\)/);
  assert.match(unbindSnippet, /removeEventListener\('cut', translationPreviewBoundCutHandler, true\)/);
  assert.match(unbindSnippet, /removeEventListener\('paste', translationPreviewBoundPasteHandler, true\)/);
  assert.match(unbindSnippet, /translationPreviewBoundBeforeInputHandler = null/);
  assert.match(unbindSnippet, /translationPreviewBoundKeydownHandler = null/);
  assert.match(unbindSnippet, /translationPreviewBoundCutHandler = null/);
  assert.match(unbindSnippet, /translationPreviewBoundPasteHandler = null/);
  assert.match(bindSnippet, /window\.setTimeout\(\(\) => \{\s*handleWhatsAppTranslationPreviewInputChanged\(inputNode, reason, inputType\);/);
  assert.match(bindSnippet, /isWhatsAppTranslationPreviewDeleteInputType\(inputType\)/);
  assert.match(bindSnippet, /isWhatsAppTranslationPreviewPasteInputType\(inputType\)/);
  assert.match(bindSnippet, /event\.key !== 'Backspace' && event\.key !== 'Delete'/);
  assert.match(renderSnippet, /const aiOverride = resolveWhatsAppTranslationPreviewAIOverrideMatch\(\{/);
  assert.match(renderSnippet, /const activePreviewProvider = aiOverride\s*\?\s*'ai-context'\s*:\s*resolveWhatsAppTranslationPreviewEffectiveProvider\(context\)/);
  assert.doesNotMatch(renderSnippet, /translationPreviewActiveProvider === 'ai-context' \|\| composerTranslationChannel === 'gpt-input-refine-translate'/);
  assert.match(renderSnippet, /sanitizeWhatsAppOutgoingTranslatedText\(forward && forward\.translatedText \|\| ''\)/);
  assert.match(renderSnippet, /sanitizeWhatsAppOutgoingTranslatedText\(backward && backward\.translatedText \|\| ''\)/);
  assert.match(renderSnippet, /rememberWhatsAppPreparedOutgoingTranslation\(\{[\s\S]*provider: 'ai-context'[\s\S]*aiSourceKind: 'refine_translate_result'/);
  assert.match(renderSnippet, /const requestFingerprint = previewFingerprint/);
  assert.match(renderSnippet, /translationPreviewActiveRequestFingerprint = requestFingerprint/);
  assert.match(renderSnippet, /isWhatsAppTranslationPreviewRequestCurrent\([\s\S]*'forward'/);
  assert.match(renderSnippet, /isWhatsAppTranslationPreviewRequestCurrent\([\s\S]*'backward'/);
  assert.match(renderSnippet, /isWhatsAppTranslationPreviewRequestCurrent\([\s\S]*'error'/);
  assert.match(prepareRequestSnippet, /const aiOverride = resolveWhatsAppTranslationPreviewAIOverrideMatch\(\{/);
  assert.match(prepareRequestSnippet, /const provider = composerTranslationChannel === 'gpt-input-refine-translate' \|\| aiOverride/);
  assert.doesNotMatch(prepareRequestSnippet, /translationPreviewActiveProvider === 'ai-context'/);
  assert.match(contextSnippet, /const previousFingerprint = translationPreviewContextFingerprint/);
  assert.match(contextSnippet, /if \(fingerprint !== previousFingerprint\) \{/);
  assert.match(contextSnippet, /clearWhatsAppTranslationPreviewAIOverride\('context_request_changed'\)/);
  assert.match(contextSnippet, /previousFingerprint === fingerprint/);
  assert.match(contextSnippet, /translationPreviewContext = null;\s*return null;/);
});

test('local whatsapp outgoing send preserves source envelope before native fallback', () => {
  const source = fs.readFileSync(path.join(__dirname, '../src/local-plugin-artifacts.ts'), 'utf8');
  const envelopeStart = source.indexOf('function buildWhatsAppOutgoingSourceEnvelope(sourceText, input) {');
  const envelopeEnd = source.indexOf('const WHATSAPP_AI_NO_MEANINGFUL_CONTENT_MARKER', envelopeStart);
  const envelopeSnippet = source.slice(envelopeStart, envelopeEnd);
  const queueStart = source.indexOf('function buildWhatsAppQueuedOutgoingSend(input, sourceText) {');
  const queueEnd = source.indexOf('function clearWhatsAppComposerAfterQueuedSend', queueStart);
  const queueSnippet = source.slice(queueStart, queueEnd);
  const enqueueStart = source.indexOf('function enqueueWhatsAppOutgoingSend(input) {');
  const enqueueEnd = source.indexOf('async function processWhatsAppOutgoingSendQueue()', enqueueStart);
  const enqueueSnippet = source.slice(enqueueStart, enqueueEnd);
  const prepareStart = source.indexOf('async function prepareAndReplayOutgoingSend(input) {');
  const prepareEnd = source.indexOf('function findWhatsAppMediaCaptionInput', prepareStart);
  const prepareSnippet = source.slice(prepareStart, prepareEnd);

  assert.ok(envelopeStart >= 0 && envelopeEnd > envelopeStart);
  assert.match(envelopeSnippet, /sourceTextHash: hashString\(text\)/);
  assert.match(envelopeSnippet, /lineCount: text\.split\('\\n'\)\.length/);
  assert.match(envelopeSnippet, /buildWhatsAppOutgoingSourceDiagnostics/);
  assert.ok(queueStart >= 0 && queueEnd > queueStart);
  assert.match(queueSnippet, /const sourceEnvelope = resolveWhatsAppOutgoingSourceEnvelope\(input, sourceText \|\| nativeSourceText\)/);
  assert.match(queueSnippet, /normalizeContentText\(sourceEnvelope && sourceEnvelope\.sourceText\)[\s\S]*normalizeContentText\(sourceText\)[\s\S]*normalizeContentText\(input && input\.sourceText\)[\s\S]*nativeSourceText/);
  assert.match(queueSnippet, /sourceEnvelope: resolvedSourceEnvelope/);
  assert.ok(enqueueStart >= 0 && enqueueEnd > enqueueStart);
  assert.match(enqueueSnippet, /const sourceEnvelope = resolveWhatsAppOutgoingSourceEnvelope\(input, nativeSourceText\)/);
  assert.match(enqueueSnippet, /normalizeContentText\(sourceEnvelope && sourceEnvelope\.sourceText\)[\s\S]*normalizeContentText\(input && input\.sourceText\)[\s\S]*nativeSourceText/);
  assert.match(enqueueSnippet, /buildWhatsAppOutgoingSourceDiagnostics\(queuedInput\.sourceEnvelope, 'lastQueued'\)/);
  assert.ok(prepareStart >= 0 && prepareEnd > prepareStart);
  assert.match(prepareSnippet, /const sourceEnvelope = resolveWhatsAppOutgoingSourceEnvelope\(/);
  assert.match(prepareSnippet, /buildWhatsAppOutgoingSourceDiagnostics\(sourceEnvelope, 'lastPrepared'\)/);
});

test('local whatsapp message display source extraction removes kt4 nodes and nested duplicate text', () => {
  const source = fs.readFileSync(path.join(__dirname, '../src/local-plugin-artifacts.ts'), 'utf8');
  const sanitizeStart = source.indexOf('function cloneSanitizedWhatsAppMessageRoot(root) {');
  const sanitizeEnd = source.indexOf('function buildWhatsAppMessageDisplayResultKey', sanitizeStart);
  const sanitizeSnippet = source.slice(sanitizeStart, sanitizeEnd);
  const collectStart = source.indexOf('function collectWhatsAppMessageDisplayReadableTextNodes(root) {');
  const collectEnd = source.indexOf('function resolveWhatsAppMessageDisplayTextBlockFromNode', collectStart);
  const collectSnippet = source.slice(collectStart, collectEnd);
  const elementStart = source.indexOf('function readWhatsAppMessageDisplayElementText(node) {');
  const elementEnd = source.indexOf('function collectWhatsAppMessageDisplayReadableTextNodes', elementStart);
  const elementSnippet = source.slice(elementStart, elementEnd);
  const prefixedElementStart = source.indexOf('function readWhatsAppMessageDisplayElementTextWithListPrefixes(node) {');
  const prefixedElementEnd = source.indexOf('function collectWhatsAppMessageDisplayReadableTextNodes', prefixedElementStart);
  const prefixedElementSnippet = source.slice(prefixedElementStart, prefixedElementEnd);

  assert.ok(sanitizeStart >= 0 && sanitizeEnd > sanitizeStart);
  assert.match(sanitizeSnippet, /\[class\*="kt4-"\]/);
  assert.match(sanitizeSnippet, /\[data-kt4-message-display-text="true"\]/);
  assert.ok(elementStart >= 0 && elementEnd > elementStart);
  assert.match(elementSnippet, /\[class\*="kt4-"\]/);
  assert.match(elementSnippet, /const prefixedText = readWhatsAppMessageDisplayElementTextWithListPrefixes\(clone\)/);
  assert.ok(prefixedElementStart >= 0 && prefixedElementEnd > prefixedElementStart);
  assert.match(prefixedElementSnippet, /const prefix = readWhatsAppPrePlainTextListPrefix\(node\)/);
  assert.match(prefixedElementSnippet, /prefix \+ text/);
  assert.ok(collectStart >= 0 && collectEnd > collectStart);
  assert.match(collectSnippet, /const candidates = Array\.from/);
  assert.match(collectSnippet, /node\.contains\(other\)/);
});

test('social quick toolbar anchors to webview viewport right edge', () => {
  const source = fs.readFileSync(path.join(__dirname, '../src/social-quick-toolbar-injection.ts'), 'utf8');

  assert.match(
    source,
    /kt4-social-quick-toolbar-root\{position:fixed;top:0;right:0;bottom:0;width:48px;height:100vh;/
  );
  assert.match(source, /const toolbarWidth = 48;/);
  assert.match(source, /kt4-social-quick-toolbar__rail\{[^}]*width:48px;[^}]*padding:6px 2px 2px;[^}]*background:#111;[^}]*border-left:1px solid rgba\(255,212,125,\.16\);[^}]*pointer-events:auto;/);
  assert.match(source, /kt4-social-quick-toolbar__button\{[^}]*width:42px;[^}]*height:42px;[^}]*box-sizing:border-box;[^}]*padding:0;/);
  assert.match(source, /kt4-social-quick-toolbar__button\{[^}]*border-radius:4px;/);
  assert.match(source, /kt4-social-quick-toolbar__button svg\{width:24px;height:24px;display:block;fill:currentColor;stroke:none;/);
  assert.match(source, /<svg viewBox=\"0 0 1128 1024\" aria-hidden=\"true\"><path d=\"M1076\.570636 879\.73348/);
  assert.match(source, /function createPortraitIconMarkup\(\)/);
  assert.match(source, /portraitButton\.title = '客户画像'/);
  assert.match(source, /portraitIntent\.placeholder = '例如：判断成交可能性、价格敏感、下一步跟进策略'/);
  assert.match(source, /kt4-social-quick-toolbar__panel--portrait\{width:var\(--kt4-social-portrait-panel-width,min\(420px,calc\(100vw - 48px\)\)\);/);
  assert.match(source, /chartType: chartType,/);
  assert.match(source, /mode: 'data_collection'/);
  assert.match(source, /status: 'pinned'/);
  assert.match(source, /bridge\.generateCustomerPortrait/);
  assert.match(source, /replaceExisting: state\.clearComposerBeforeInsert/);
  assert.match(
    source,
    /kt4-social-quick-toolbar-root\[data-kt4-theme="light"\] \.kt4-social-quick-toolbar__rail\{[^}]*border-left-color:rgba\(221,182,113,\.24\);/
  );
  assert.match(source, /function resolveToolbarHost\(\) \{\n      return document\.body;\n    \}/);
  assert.doesNotMatch(source, /return findVisibleElement\(selectors\) \|\| document\.body;/);
  assert.match(source, /let hostPollAttempts = 0;/);
  assert.match(source, /if \(hostPollAttempts >= 8\) \{/);
  assert.doesNotMatch(source, /hostPollAttempts >= 8 && root\.parentElement/);
});

test('whatsapp runtime injection records incoming messages once and requests translation once', async () => {
  const recorder = createHostApiRecorder();
  const controller = createWhatsAppRuntimeInjectionController({
    accountId: 'whatsapp-account-1',
    viewId: 'wa-view-1',
    hostApi: recorder.hostApi
  });

  await controller.handleSignal(createMessageObservedSignal());
  await controller.handleSignal(createMessageObservedSignal());

  assert.equal(recorder.conversationEvents.length, 1);
  assert.equal(recorder.translationRequests.length, 1);
  assert.equal(recorder.conversationEvents[0].eventType, 'message.incoming');
  assert.equal(recorder.conversationEvents[0].messageId, 'wa-message-1');
  assert.equal(recorder.translationRequests[0].mode, 'translate_with_context');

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
    lastConversationId: 'whatsapp:chat-1',
    lastMessageId: 'wa-message-1',
    lastDirection: 'incoming',
    lastTextCharCount: 'hello from whatsapp'.length,
    lastObservedAt: messageObservationStates.at(-1).lastObservedAt,
    seenDedupeSize: 1,
    deletedDedupeSize: 0,
    dedupePrunedCount: 0
  });
});

test('whatsapp runtime injection hashes unsafe fallback message ids before external request identifiers', async () => {
  const recorder = createHostApiRecorder();
  const controller = createWhatsAppRuntimeInjectionController({
    accountId: 'whatsapp-account-1',
    viewId: 'wa-view-1',
    hostApi: recorder.hostApi
  });
  const unsafeMessageId = 'whatsapp:107306117251088@lid|incoming|[11:55, 5/17/2026] 林菲菲（徒弟）:|Are you okay?';

  await controller.handleSignal(createMessageObservedSignal({
    messageId: unsafeMessageId,
    text: 'Are you okay?',
    conversationTitle: '林菲菲（徒弟）'
  }));

  assert.equal(recorder.conversationEvents.length, 1);
  assert.equal(recorder.translationRequests.length, 1);
  assert.equal(recorder.conversationEvents[0].messageId, unsafeMessageId);
  assert.match(recorder.conversationEvents[0].eventId, /^whatsapp-runtime:h[a-f0-9]{24}$/);
  assert.match(recorder.translationRequests[0].requestId, /^whatsapp-runtime:translation:h[a-f0-9]{24}$/);
  assert.ok(!recorder.conversationEvents[0].eventId.includes('林菲菲'));
  assert.ok(!recorder.conversationEvents[0].eventId.includes('Are you okay'));
  assert.ok(!recorder.translationRequests[0].requestId.includes('林菲菲'));
  assert.ok(!recorder.translationRequests[0].requestId.includes('Are you okay'));
});

test('whatsapp runtime injection emits deleted message events after observed message', async () => {
  const recorder = createHostApiRecorder();
  const controller = createWhatsAppRuntimeInjectionController({
    accountId: 'whatsapp-account-1',
    viewId: 'wa-view-1',
    hostApi: recorder.hostApi
  });

  await controller.handleSignal(createMessageObservedSignal());
  await controller.handleSignal(
    createMessageObservedSignal({
      text: 'You deleted this message',
      deleted: true,
      deletedAt: '2026-04-14T09:01:00.000Z'
    })
  );
  await controller.handleSignal(
    createMessageObservedSignal({
      text: 'You deleted this message',
      deleted: true,
      deletedAt: '2026-04-14T09:01:00.000Z'
    })
  );

  assert.equal(recorder.conversationEvents.length, 2);
  assert.equal(recorder.translationRequests.length, 1);
  assert.equal(recorder.conversationEvents[1].eventType, 'message.deleted');
  assert.equal(recorder.conversationEvents[1].eventId, 'whatsapp-runtime:deleted:wa-message-1');
  assert.equal(recorder.conversationEvents[1].occurredAt, '2026-04-14T09:01:00.000Z');
  assert.equal(recorder.conversationEvents[1].payload.deleted, true);
  assert.equal(recorder.conversationEvents[1].payload.isDeleted, true);

  const messageObservation = recorder.debugStates.at(-1).extra.messageObservation;
  assert.equal(messageObservation.total, 2);
  assert.equal(messageObservation.deletedCount, 1);
  assert.equal(messageObservation.duplicateCount, 1);
});

test('whatsapp runtime injection keeps message observation when incoming translation fails', async () => {
  const recorder = createHostApiRecorder();
  recorder.hostApi.requestTranslation = async (input) => {
    recorder.translationRequests.push(input);
    throw new Error('translation_ai_context_placeholder_response');
  };
  const controller = createWhatsAppRuntimeInjectionController({
    accountId: 'whatsapp-account-1',
    viewId: 'wa-view-1',
    hostApi: recorder.hostApi
  });

  await controller.handleSignal(createMessageObservedSignal());

  assert.equal(recorder.conversationEvents.length, 1);
  assert.equal(recorder.translationRequests.length, 1);
  assert.equal(recorder.logs.length, 1);
  assert.equal(recorder.logs[0].level, 'warn');
  assert.match(recorder.logs[0].message, /incoming translation request failed/);
  assert.match(recorder.logs[0].extra.error, /translation_ai_context_placeholder_response/);
});

test('whatsapp runtime injection publishes runtime signal diagnostics for auth session and input', async () => {
  const recorder = createHostApiRecorder();
  const controller = createWhatsAppRuntimeInjectionController({
    accountId: 'whatsapp-account-1',
    viewId: 'wa-view-1',
    hostApi: recorder.hostApi,
    pageRuntimeSelection: {
      plugin: createWhatsAppPilotResolvedPlugin(),
      source: 'local-fallback',
      context: {
        runtimeMode: 'official'
      },
      preparedArtifacts: {
        preparedAt: '2026-04-14T09:00:00.000Z',
        runtime: 'KT4Runtime.define({ bootstrap() {} });',
        runtimeBytes: 35
      }
    }
  });

  await controller.handleSignal({
    platform: 'whatsapp',
    viewId: 'wa-view-1',
    accountId: 'whatsapp-account-1',
    occurredAt: '2026-04-14T09:00:00.000Z',
    type: 'auth_state',
    payload: {
      authState: 'logged_in'
    }
  });
  await controller.handleSignal({
    platform: 'whatsapp',
    viewId: 'wa-view-1',
    accountId: 'whatsapp-account-1',
    occurredAt: '2026-04-14T09:01:00.000Z',
    type: 'session_snapshot',
    payload: {
      conversationId: 'whatsapp:chat-1',
      chatId: 'chat-1',
      title: 'Chat One',
      kind: 'user',
      unreadCount: 3
    }
  });
  await controller.handleSignal({
    platform: 'whatsapp',
    viewId: 'wa-view-1',
    accountId: 'whatsapp-account-1',
    occurredAt: '2026-04-14T09:02:00.000Z',
    type: 'input_ready',
    payload: {
      selector: '#main footer [contenteditable="true"]',
      inputKind: 'contenteditable'
    }
  });

  const runtimeSignalStates = recorder.debugStates
    .map((state) => state.extra?.runtimeSignals)
    .filter(Boolean);
  assert.equal(runtimeSignalStates.length, 3);
  assert.deepEqual(runtimeSignalStates.at(-1), {
    authState: 'logged_in',
    conversationId: 'whatsapp:chat-1',
    chatId: 'chat-1',
    conversationTitle: 'Chat One',
    inputSelector: '#main footer [contenteditable="true"]',
    inputKind: 'contenteditable',
    lastSignalType: 'input_ready',
    lastOccurredAt: '2026-04-14T09:02:00.000Z',
    pageRuntimeArtifact: true
  });
  const sessionUpdate = recorder.sessionUpdates.find((update) => update.conversationId === 'whatsapp:chat-1');
  assert.equal(sessionUpdate?.activeConversationId, 'whatsapp:chat-1');
  assert.equal(sessionUpdate?.extra?.peerId, 'chat-1');
  assert.equal(sessionUpdate?.unreadCount, undefined);
});

test('whatsapp runtime injection publishes outgoing send diagnostics summary', async () => {
  const recorder = createHostApiRecorder();
  const controller = createWhatsAppRuntimeInjectionController({
    accountId: 'whatsapp-account-1',
    viewId: 'wa-view-1',
    hostApi: recorder.hostApi
  });

  await controller.handleSignal({
    platform: 'whatsapp',
    viewId: 'wa-view-1',
    accountId: 'whatsapp-account-1',
    occurredAt: '2026-04-14T09:03:00.000Z',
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
        selector: '[contenteditable="true"]',
        textLength: 12
      },
      sendButton: {
        selector: 'button[aria-label="Send"]',
        textLength: 0
      },
      lastUpdatedAt: '2026-04-14T09:03:00.000Z',
      lastReason: 'native_replayed',
      lastPrepareAllowed: true,
      lastPrepareMode: 'strict',
      lastTrigger: 'click',
      lastTranslationId: 'wa-translation-1',
      lastNativeReplaySuccess: true,
      lastEchoMatchedAt: '2026-04-14T09:03:01.000Z',
      lastEchoMessageId: 'wa-message-out-1'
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
      selector: '[contenteditable="true"]',
      textLength: 12
    },
    sendButton: {
      selector: 'button[aria-label="Send"]',
      textLength: 0
    },
    lastUpdatedAt: '2026-04-14T09:03:00.000Z',
    lastReason: 'native_replayed',
    lastPrepareAllowed: true,
    lastPrepareMode: 'strict',
    lastTrigger: 'click',
    lastTranslationId: 'wa-translation-1',
    lastNativeReplaySuccess: true,
    lastEchoMatchedAt: '2026-04-14T09:03:01.000Z',
    lastEchoMessageId: 'wa-message-out-1'
  });
});

test('whatsapp runtime injection preserves outgoing translated delivery metadata for archive', async () => {
  const recorder = createHostApiRecorder();
  const controller = createWhatsAppRuntimeInjectionController({
    accountId: 'whatsapp-account-1',
    viewId: 'wa-view-1',
    hostApi: recorder.hostApi
  });

  await controller.handleSignal(
    createMessageObservedSignal({
      messageId: 'wa-message-out-1',
      clientMessageId: 'wa-client-1',
      direction: 'outgoing',
      text: 'hello second line',
      sourceText: '你好\n第二行',
      translatedText: 'hello\nsecond line',
      deliveredText: 'hello\nsecond line',
      targetLang: 'en',
      deliveredLang: 'en',
      translationId: 'wa-translation-1',
      translationStatus: 'completed',
      deliveryStatus: 'sent',
      senderId: 'whatsapp-account-1'
    })
  );

  assert.equal(recorder.translationRequests.length, 0);
  assert.equal(recorder.conversationEvents.length, 1);
  assert.equal(recorder.conversationEvents[0].eventType, 'message.outgoing.sent');
  assert.equal(recorder.conversationEvents[0].payload.sourceText, '你好\n第二行');
  assert.equal(recorder.conversationEvents[0].payload.translatedText, 'hello\nsecond line');
  assert.equal(recorder.conversationEvents[0].payload.deliveredText, 'hello\nsecond line');
  assert.equal(recorder.conversationEvents[0].payload.translationId, 'wa-translation-1');
  assert.equal(recorder.conversationEvents[0].payload.translationStatus, 'completed');
  assert.equal(recorder.conversationEvents[0].payload.deliveryStatus, 'sent');
});

test('whatsapp runtime injection maps qr_required to logged_out session state', async () => {
  const recorder = createHostApiRecorder();
  const controller = createWhatsAppRuntimeInjectionController({
    accountId: 'whatsapp-account-1',
    viewId: 'wa-view-1',
    hostApi: recorder.hostApi
  });

  await controller.handleSignal({
    platform: 'whatsapp',
    viewId: 'wa-view-1',
    accountId: 'whatsapp-account-1',
    occurredAt: '2026-04-14T09:00:00.000Z',
    type: 'auth_state',
    payload: {
      authState: 'qr_required'
    }
  });

  assert.deepEqual(recorder.sessionUpdates.at(-1), {
    accountId: 'whatsapp-account-1',
    authState: 'logged_out'
  });
});

test('local whatsapp runtime preserves ready message display while resolver is pending', () => {
  const source = fs.readFileSync(path.join(__dirname, '../src/local-plugin-artifacts.ts'), 'utf8');
  const renderStart = source.indexOf('function renderWhatsAppMessageDisplayTranslationSlot');
  const collectStart = source.indexOf('function collectWhatsAppMessageDisplayTranslationCandidates');
  const applyStart = source.indexOf('function applyWhatsAppMessageDisplayTranslationResults');
  const runtimeStart = source.indexOf('const whatsappAdapterRuntime = String.raw`');
  const refreshStart = source.indexOf('async function refreshWhatsAppMessageDisplayTranslationOverlay()');
  assert.notEqual(renderStart, -1);
  assert.notEqual(collectStart, -1);
  assert.notEqual(applyStart, -1);
  assert.notEqual(runtimeStart, -1);
  assert.notEqual(refreshStart, -1);

  const renderSnippet = source.slice(renderStart, renderStart + 5200);
  const collectSnippet = source.slice(collectStart, collectStart + 10000);
  const applySnippet = source.slice(applyStart, applyStart + 6200);
  const runtimeSnippet = source.slice(runtimeStart);
  const refreshSnippet = source.slice(refreshStart, refreshStart + 3600);

  assert.match(source, /window\.__kt4WhatsAppMessageDisplayTranslationReadyCache/);
  assert.match(source, /window\.__kt4WhatsAppMessageDisplayConversationSnapshotCache/);
  assert.match(source, /WHATSAPP_MESSAGE_DISPLAY_TRANSLATION_READY_CACHE_TTL_MS = 10 \* 60 \* 1000/);
  assert.match(source, /WHATSAPP_MESSAGE_DISPLAY_READY_CACHE_MAX_ENTRIES = 3000/);
  assert.match(source, /WHATSAPP_MESSAGE_DISPLAY_CONVERSATION_CACHE_MAX_CONVERSATIONS = 20/);
  assert.match(source, /WHATSAPP_MESSAGE_DISPLAY_CONVERSATION_CACHE_MAX_MESSAGES = 200/);
  assert.match(source, /WHATSAPP_MESSAGE_DISPLAY_CONVERSATION_CACHE_MAX_MESSAGE_KEYS/);
  assert.match(runtimeSnippet, /function hashString\(value\) \{/);
  assert.match(runtimeSnippet, /hash = \(hash \* 31 \+ text\.charCodeAt\(index\)\) >>> 0/);
  assert.match(renderSnippet, /readWhatsAppCompatDatasetValue\(existingSlot, 'kt4State', 'kt4State'\) === 'ready'/);
  assert.match(renderSnippet, /kt4PendingDisplayFingerprint/);
  assert.match(collectSnippet, /renderWhatsAppMessageDisplayTranslationReadyCacheIfAvailable/);
  assert.match(source, /cacheHitRenderFailedCount/);
  assert.match(source, /lastRenderSlotMissReason/);
  assert.match(source, /renderSlotMissCount/);
  assert.match(source, /const rendered = renderWhatsAppMessageDisplayTranslationSlot\(root, 'ready', cached\.displayText/);
  assert.match(source, /if \(!rendered\) \{[\s\S]*return false;/);
  assert.match(source, /function scheduleWhatsAppMessageDisplayTranslationContextMenuDeferredFlush\(reason\)/);
  assert.match(source, /function deferWhatsAppMessageDisplayTranslationDomMutation\(reason\)/);
  assert.match(source, /contextMenuDeferredDomMutationCount/);
  assert.match(source, /deferWhatsAppMessageDisplayTranslationDomMutation\('message-display-pending-render'\)/);
  assert.match(renderSnippet, /deferWhatsAppMessageDisplayTranslationDomMutation\('message-display-render'\)/);
  assert.match(applySnippet, /deferWhatsAppMessageDisplayTranslationDomMutation\('message-display-results'\)/);
  assert.match(refreshSnippet, /!sessionSnapshot \|\| !normalizeText\(sessionSnapshot\.conversationId\)/);
  assert.match(refreshSnippet, /deferWhatsAppMessageDisplayTranslationDomMutation\('message-display-overlay:' \+ triggerReason\)/);
  assert.match(refreshSnippet, /conversation snapshot unavailable/);
  assert.match(refreshSnippet, /missing_conversation_snapshot_retry_force/);
  assert.match(refreshSnippet, /try \{\n\s*records = collectWhatsAppMessageDisplayTranslationCandidates\(sessionSnapshot\)/);
  assert.match(refreshSnippet, /messageDisplayTranslationState\.lastErrorAt = new Date\(\)\.toISOString\(\)/);
  assert.match(applySnippet, /rememberWhatsAppMessageDisplayTranslationReadyCache\(\{\n            payload: record\.payload/);
  assert.match(applySnippet, /status: 'ready'/);
  assert.match(applySnippet, /status: 'skipped'/);
  assert.match(source, /function rememberWhatsAppMessageDisplayConversationSnapshot\(input\)/);
  assert.match(source, /function findWhatsAppMessageDisplayConversationSnapshot\(input\)/);
  assert.match(source, /cacheSource: 'conversation_snapshot'/);
  assert.match(source, /conversationSnapshotHitCount/);
  assert.match(source, /conversationSnapshotCacheSize/);
  assert.match(source, /function isMessageRootNearDisplayRestoreViewport\(root\)/);
  assert.match(collectSnippet, /isMessageRootNearDisplayRestoreViewport\(root\)/);
  assert.match(source, /messageDisplayTranslationState\.restoreViewportSkippedCount = restoreViewportSkippedCount/);
  assert.match(source, /function buildWhatsAppMessageDisplayVisibleBatchKey\(sessionSnapshot\)/);
  assert.match(source, /function resolveWhatsAppMessageDisplayVisibleBatchLimit\(options\)/);
  assert.match(source, /messageDisplayTranslationState\.visibleBatchProcessedCount = processedVisibleRootCount/);
  assert.match(source, /scheduleWhatsAppMessageDisplayVisibleBatchContinuation\('visible_batch_continue'\)/);
  assert.match(source, /const scheduledGeneration = readWhatsAppConversationGeneration\(\)/);
  assert.match(source, /conversationGeneration,/);
  assert.match(source, /isWhatsAppMessageDisplayConversationGenerationCurrent\(record\.conversationGeneration, 'message_display_record'\)/);
  assert.match(source, /isWhatsAppMessageDisplayConversationGenerationCurrent\(requestConversationGeneration, 'message_display_request_resolved'\)/);
  assert.match(source, /staleConversationGenerationIgnoredCount/);
  assert.match(source, /messageDisplayTranslationState\.staleConversationIgnoredCount/);
  assert.match(source, /message-display\|conversation_open\|history\|viewport\|visible_reuse/);
});

test('local whatsapp message display cache and slots are isolated by message direction', () => {
  const source = fs.readFileSync(path.join(__dirname, '../src/local-plugin-artifacts.ts'), 'utf8');
  const cacheStart = source.indexOf('function buildWhatsAppMessageDisplayTranslationReadyCacheKeys(input)');
  const findStart = source.indexOf('function findWhatsAppMessageDisplayTranslationReadyCache(input)');
  const staleStart = source.indexOf('function clearStaleWhatsAppMessageDisplaySlots()');
  const requestStart = source.indexOf('function shouldRequestWhatsAppMessageDisplayTranslation(root, fingerprint, nowMs)');
  assert.notEqual(cacheStart, -1);
  assert.notEqual(findStart, -1);
  assert.notEqual(staleStart, -1);
  assert.notEqual(requestStart, -1);

  const cacheSnippet = source.slice(cacheStart, cacheStart + 1800);
  const findSnippet = source.slice(findStart, findStart + 800);
  const staleSnippet = source.slice(staleStart, staleStart + 1700);
  const requestSnippet = source.slice(requestStart, requestStart + 900);

  assert.match(cacheSnippet, /const directionKey = direction === 'incoming' \|\| direction === 'outgoing' \? direction : ''/);
  assert.match(cacheSnippet, /'message:' \+ conversationId \+ ':' \+ directionKey \+ ':' \+ messageId \+ ':' \+ targetLang/);
  assert.match(cacheSnippet, /'client:' \+ conversationId \+ ':' \+ directionKey \+ ':' \+ clientMessageId \+ ':' \+ targetLang/);
  assert.doesNotMatch(cacheSnippet, /'message:' \+ conversationId \+ ':' \+ messageId \+ ':' \+ targetLang/);
  assert.doesNotMatch(cacheSnippet, /'client:' \+ conversationId \+ ':' \+ clientMessageId \+ ':' \+ targetLang/);
  assert.match(source, /function isWhatsAppMessageDisplayReadyCacheDirectionCompatible\(cached, input\)/);
  assert.match(findSnippet, /isWhatsAppMessageDisplayReadyCacheDirectionCompatible\(cached, input\)/);
  assert.match(findSnippet, /whatsAppMessageDisplayTranslationReadyCache\.delete\(key\)/);
  assert.match(source, /function isWhatsAppMessageDisplaySlotDirectionStale\(root, slot\)/);
  assert.match(staleSnippet, /isWhatsAppMessageDisplaySlotDirectionStale\(root, node\)/);
  assert.match(staleSnippet, /node\.remove\(\);[\s\S]*const refreshPending/);
  assert.match(staleSnippet, /nodeGeneration === currentGeneration/);
  assert.match(staleSnippet, /node\.remove\(\);[\s\S]*\}\);/);
  assert.match(requestSnippet, /isWhatsAppMessageDisplaySlotDirectionStale\(root, slot\)/);
  assert.match(requestSnippet, /slot\.remove\(\);[\s\S]*return true;/);
});

test('local whatsapp runtime resolves message direction from the real bubble when data-id wraps it', () => {
  const source = fs.readFileSync(path.join(__dirname, '../src/local-plugin-artifacts.ts'), 'utf8');
  const collectStart = source.indexOf('function collectMessageRoots()');
  const rootStart = source.indexOf('function resolveWhatsAppMessageRoot(node)');
  const identityStart = source.indexOf('function resolveWhatsAppMessageIdentityElement(root)');
  const rawIdStart = source.indexOf('function readWhatsAppMessageRawId(root)');
  const directionStart = source.indexOf('function readMessageDirection(root)');
  const displayStart = source.indexOf('function collectWhatsAppMessageDisplayTranslationCandidates(sessionSnapshot)');
  const observeStart = source.indexOf('async function observeMessages(snapshot, candidateRoots)');
  assert.notEqual(collectStart, -1);
  assert.notEqual(rootStart, -1);
  assert.notEqual(identityStart, -1);
  assert.notEqual(rawIdStart, -1);
  assert.notEqual(directionStart, -1);
  assert.notEqual(displayStart, -1);
  assert.notEqual(observeStart, -1);

  const collectSnippet = source.slice(collectStart, collectStart + 900);
  const rootSnippet = source.slice(rootStart, rootStart + 1600);
  const identitySnippet = source.slice(identityStart, identityStart + 600);
  const rawIdSnippet = source.slice(rawIdStart, rawIdStart + 1100);
  const directionSnippet = source.slice(directionStart, directionStart + 1100);
  const displaySnippet = source.slice(displayStart, displayStart + 9000);
  const observeSnippet = source.slice(observeStart, observeStart + 2600);

  assert.match(collectSnippet, /const root = resolveWhatsAppMessageRoot\(node\)/);
  assert.doesNotMatch(collectSnippet, /node\.closest\('\[data-id\]'\)/);
  assert.match(rootSnippet, /node\.closest\(\s*'\.message-in, \.message-out, \[data-testid="msg-in"\], \[data-testid="msg-out"\]'/);
  assert.match(rootSnippet, /identityRoot\.querySelector\(\s*'\.message-in, \.message-out, \[data-testid="msg-in"\], \[data-testid="msg-out"\]'/);
  assert.match(directionSnippet, /root\.querySelector\('\[data-testid="msg-out"\], \.message-out'\)/);
  assert.match(directionSnippet, /\[aria-label\*="已送达"\]/);
  assert.match(directionSnippet, /wds-ic-\(read\|check\)\|msg-\(dblcheck\|check\)/);
  assert.match(identitySnippet, /root\.closest\('\[data-id\]'\)/);
  assert.match(rawIdSnippet, /return dataTestId\.replace/);
  assert.match(source, /function readWhatsAppMessagePrePlainText\(root\)/);
  assert.match(displaySnippet, /const rawMessageId = readWhatsAppMessageRawId\(root\)/);
  assert.match(displaySnippet, /readWhatsAppMessagePrePlainText\(root\)/);
  assert.match(observeSnippet, /const direction = readMessageDirection\(root\)/);
  assert.match(observeSnippet, /senderId: direction === 'outgoing' \? target\.accountId : undefined/);
  assert.match(observeSnippet, /const rawMessageId = readWhatsAppMessageRawId\(root\)/);
  assert.match(observeSnippet, /readWhatsAppMessagePrePlainText\(root\)/);
});

test('local whatsapp runtime drives history display translation from dirty message roots', () => {
  const source = fs.readFileSync(path.join(__dirname, '../src/local-plugin-artifacts.ts'), 'utf8');
  const dirtyStart = source.indexOf('function markWhatsAppDirtyMessageRootsFromMutationRecords(records, reason)');
  const candidateStart = source.indexOf('function collectWhatsAppDirtyMessageCandidateNodes(node)');
  const collectDisplayStart = source.indexOf('function collectWhatsAppMessageDisplayTranslationCandidates(sessionSnapshot)');
  const observeStart = source.indexOf('async function observeMessages(snapshot, candidateRoots)');
  const receiveStart = source.indexOf('async function runWhatsAppReceiveObservation(reason)');
  const mutationStart = source.indexOf('function handleWhatsAppMessageMutationRecords(records)');
  assert.notEqual(dirtyStart, -1);
  assert.notEqual(candidateStart, -1);
  assert.notEqual(collectDisplayStart, -1);
  assert.notEqual(observeStart, -1);
  assert.notEqual(receiveStart, -1);
  assert.notEqual(mutationStart, -1);

  const dirtySnippet = source.slice(dirtyStart, dirtyStart + 2200);
  const candidateSnippet = source.slice(candidateStart, candidateStart + 1200);
  const collectDisplaySnippet = source.slice(collectDisplayStart, collectDisplayStart + 9000);
  const observeSnippet = source.slice(observeStart, observeStart + 900);
  const receiveSnippet = source.slice(receiveStart, receiveStart + 1300);
  const mutationSnippet = source.slice(mutationStart, mutationStart + 1100);

  assert.match(source, /const WHATSAPP_MESSAGE_DISPLAY_INITIAL_BATCH_MAX = 10/);
  assert.match(source, /const WHATSAPP_MESSAGE_DIRTY_ROOT_MAX = 96/);
  assert.match(source, /const whatsAppMessageDisplayRootFingerprints = new WeakMap\(\)/);
  assert.match(candidateSnippet, /\.copyable-area div\[tabindex="0"\]/);
  assert.match(dirtySnippet, /const root = resolveWhatsAppDirtyMessageRoot\(node\)/);
  assert.match(source, /function resolveWhatsAppDirtyMessageRoot\(node\)[\s\S]*resolveWhatsAppMessageRoot\(node\)/);
  assert.match(collectDisplaySnippet, /collectValidWhatsAppDirtyRoots\(whatsAppMessageDisplayDirtyRoots/);
  assert.match(collectDisplaySnippet, /initialBatch: !usedDirtyRoots && batchStartIndex === 0/);
  assert.match(collectDisplaySnippet, /whatsAppMessageDisplayDirtyRoots\.delete\(root\)/);
  assert.match(collectDisplaySnippet, /whatsAppMessageDisplayRootFingerprints\.get\(root\) === fingerprint/);
  assert.match(observeSnippet, /Array\.isArray\(candidateRoots\) && candidateRoots\.length/);
  assert.match(receiveSnippet, /collectValidWhatsAppDirtyRoots\(whatsAppReceiveObservationDirtyRoots/);
  assert.match(mutationSnippet, /markWhatsAppDirtyMessageRootsFromMutationRecords\(records, 'message_area_mutation'\)/);
  assert.match(mutationSnippet, /message_area_dirty_mutation/);
});

test('local whatsapp runtime keeps receive observation ahead of heavy whatsapp page work', () => {
  const source = fs.readFileSync(path.join(__dirname, '../src/local-plugin-artifacts.ts'), 'utf8');
  const observeStart = source.indexOf('async function observeMessages(snapshot, candidateRoots) {');
  const runProbeStart = source.indexOf('async function runProbe(reason) {');
  const messageObserverStart = source.indexOf('function collectWhatsAppMessageMutationObservationRoots()');
  const listObserverStart = source.indexOf('function collectWhatsAppListMutationObservationRoots()');
  const messageRefreshStart = source.indexOf('function refreshWhatsAppMessageMutationObserverRoots(reason)');
  const listRefreshStart = source.indexOf('function refreshWhatsAppListMutationObserverRoots(reason)');
  const primaryUnreadRefreshStart = source.indexOf('function refreshWhatsAppPrimaryUnreadMutationObserverRoots(reason)');
  const mutationRefreshStart = source.indexOf('function refreshWhatsAppMutationObserverRoots(reason)');
  assert.notEqual(observeStart, -1);
  assert.notEqual(runProbeStart, -1);
  assert.notEqual(messageObserverStart, -1);
  assert.notEqual(listObserverStart, -1);
  assert.notEqual(messageRefreshStart, -1);
  assert.notEqual(listRefreshStart, -1);
  assert.notEqual(primaryUnreadRefreshStart, -1);
  assert.notEqual(mutationRefreshStart, -1);

  const observeSnippet = source.slice(observeStart, observeStart + 3600);
  const runProbeSnippet = source.slice(runProbeStart, runProbeStart + 4200);
  const messageObserverSnippet = source.slice(messageObserverStart, listObserverStart);
  const listObserverSnippet = source.slice(listObserverStart, messageRefreshStart);
  const messageRefreshSnippet = source.slice(messageRefreshStart, listRefreshStart);
  const listRefreshSnippet = source.slice(listRefreshStart, primaryUnreadRefreshStart);
  const primaryUnreadRefreshSnippet = source.slice(primaryUnreadRefreshStart, mutationRefreshStart);
  const listObserveOptionsStart = listRefreshSnippet.indexOf('whatsAppListMutationObserver.observe(root, {');
  const listObserveOptionsEnd = listRefreshSnippet.indexOf('});', listObserveOptionsStart);
  assert.notEqual(listObserveOptionsStart, -1);
  assert.notEqual(listObserveOptionsEnd, -1);
  const listObserveOptionsSnippet = listRefreshSnippet.slice(listObserveOptionsStart, listObserveOptionsEnd);
  const primaryUnreadObserveOptionsStart = primaryUnreadRefreshSnippet.indexOf('whatsAppPrimaryUnreadMutationObserver.observe(root, {');
  const primaryUnreadObserveOptionsEnd = primaryUnreadRefreshSnippet.indexOf('});', primaryUnreadObserveOptionsStart);
  assert.notEqual(primaryUnreadObserveOptionsStart, -1);
  assert.notEqual(primaryUnreadObserveOptionsEnd, -1);
  const primaryUnreadObserveOptionsSnippet = primaryUnreadRefreshSnippet.slice(
    primaryUnreadObserveOptionsStart,
    primaryUnreadObserveOptionsEnd
  );

  assert.match(source, /window\.__kt4WhatsAppReceiveRuntimeDiagnostics = whatsAppReceiveRuntimeDiagnostics/);
  assert.match(source, /let probeInFlight = false/);
  assert.match(source, /let probeRerunRequested = false/);
  assert.match(source, /probeRerunRequested = true/);
  assert.match(source, /function isWhatsAppVisualRuntimeActive\(\)/);
  assert.match(source, /function shouldDeferWhatsAppVisualWork\(reason\)/);
  assert.match(source, /function deferWhatsAppVisualWork\(reason\)/);
  assert.match(source, /function markWhatsAppRuntimeVisualActivity\(reason\)/);
  assert.match(source, /function markWhatsAppMessageAreaRuntimeMutation\(reason\)/);
  assert.match(source, /function markWhatsAppBusinessListRuntimeMutation\(reason\)/);
  assert.match(source, /function shouldSkipWhatsAppFallbackMessageObservation\(reason\)/);
  assert.match(source, /function shouldSkipWhatsAppFallbackVisualWork\(reason\)/);
  assert.match(runProbeSnippet, /const deferConversationSwitchVisualWork = isWhatsAppConversationSwitchSettleActive\(probeReason\)/);
  assert.match(runProbeSnippet, /const skipFallbackMessageObservation = shouldSkipWhatsAppFallbackMessageObservation\(probeReason\)/);
  assert.match(runProbeSnippet, /const skipFallbackVisualWork = shouldSkipWhatsAppFallbackVisualWork\(probeReason\)/);
  assert.match(runProbeSnippet, /refreshWhatsAppMutationObserverRoots\(reason \|\| 'probe'\);/);
  assert.match(runProbeSnippet, /if \(isWhatsAppConversationSwitchSettleActive\(probeReason\)\) \{/);
  assert.match(runProbeSnippet, /probeObserveMessagesDeferredCount/);
  assert.match(runProbeSnippet, /scheduleWhatsAppConversationSwitchSettledWork\(probeReason\);/);
  assert.match(runProbeSnippet, /if \(skipFallbackMessageObservation\) \{/);
  assert.match(runProbeSnippet, /fallbackProbeObserveMessagesSkippedCount/);
  assert.match(runProbeSnippet, /else \{\s*await observeMessages\(snapshot\);\s*\}/);
  assert.match(runProbeSnippet, /const deferVisualProbeWork = lowPriorityProbe && shouldDeferWhatsAppVisualWork\(probeReason\)/);
  assert.match(runProbeSnippet, /if \(deferVisualProbeWork\) \{\s*deferWhatsAppVisualWork\(probeReason\);/);
  assert.match(runProbeSnippet, /else if \(deferConversationSwitchVisualWork\) \{/);
  assert.match(runProbeSnippet, /conversationSwitchDeferredProbeVisualCount/);
  assert.match(runProbeSnippet, /fallbackProbeVisualSkippedCount/);
  assert.match(runProbeSnippet, /!skipFallbackVisualWork/);
  assert.match(observeSnippet, /scheduleWhatsAppVoiceMessageObservation\(root, snapshot, messageId, payload\)/);
  assert.doesNotMatch(observeSnippet, /await buildWhatsAppVoiceMessageAttachments/);
  assert.match(messageObserverSnippet, /'#main'/);
  assert.doesNotMatch(messageObserverSnippet, /'#pane-side'/);
  assert.match(messageRefreshSnippet, /new MutationObserver\(handleWhatsAppMessageMutationRecords\)/);
  assert.match(messageRefreshSnippet, /childList: true/);
  assert.doesNotMatch(messageRefreshSnippet, /attributes: true/);
  assert.match(listObserverSnippet, /'#pane-side'/);
  assert.doesNotMatch(listObserverSnippet, /'#main'/);
  assert.match(listRefreshSnippet, /new MutationObserver\(handleWhatsAppListMutationRecords\)/);
  assert.match(listObserveOptionsSnippet, /childList: true/);
  assert.match(listObserveOptionsSnippet, /attributes: true/);
  assert.match(listObserveOptionsSnippet, /attributeFilter: \['aria-selected', 'data-id', 'data-count'\]/);
  assert.doesNotMatch(listObserveOptionsSnippet, /characterData/);
  assert.doesNotMatch(listObserveOptionsSnippet, /'class'/);
  assert.doesNotMatch(listObserveOptionsSnippet, /'data-testid'/);
  assert.doesNotMatch(listObserveOptionsSnippet, /'title'/);
  assert.doesNotMatch(listObserveOptionsSnippet, /'data-icon'/);
  assert.doesNotMatch(listObserveOptionsSnippet, /'aria-label'/);
  assert.match(source, /function resolveWhatsAppPrimaryUnreadNavigationRoot\(\)/);
  assert.match(source, /function handleWhatsAppPrimaryUnreadMutationRecords\(records\)/);
  assert.match(source, /scheduleWhatsAppUnreadCountProbe\('primary_nav_unread_mutation', \{\s*forcePrimaryScan: true\s*\}\)/);
  assert.match(primaryUnreadRefreshSnippet, /new MutationObserver\(handleWhatsAppPrimaryUnreadMutationRecords\)/);
  assert.match(primaryUnreadObserveOptionsSnippet, /childList: true/);
  assert.match(primaryUnreadObserveOptionsSnippet, /attributes: true/);
  assert.match(primaryUnreadObserveOptionsSnippet, /attributeFilter: \['aria-label', 'title', 'data-count', 'data-testid'\]/);
  assert.doesNotMatch(primaryUnreadRefreshSnippet, /document\.body/);
  assert.doesNotMatch(primaryUnreadObserveOptionsSnippet, /characterData/);
  assert.match(source, /function normalizeWhatsAppUnreadProbeOptions\(options\)/);
  assert.match(source, /unreadCountProbePendingForcePrimaryScan =\s*unreadCountProbePendingForcePrimaryScan \|\| probeOptions\.forcePrimaryScan/);
  assert.match(source, /unreadCountProbeRerunRequested = true/);
  assert.match(source, /scheduleWhatsAppUnreadCountProbe\(rerunReason, \{\s*forcePrimaryScan: rerunForcePrimaryScan\s*\}\)/);
  assert.match(source, /function isWhatsAppListVisualOnlyMutationRecord\(record\)/);
  assert.match(source, /function isWhatsAppBusinessListMutationRecord\(record, listPointerActive\)/);
  assert.match(source, /isWhatsAppListStructuralChildListMutationRecord\(record\)/);
  assert.match(source, /normalizeText\(record\.attributeName \|\| ''\) === 'aria-selected'/);
  assert.match(source, /normalizeText\(record\.attributeName \|\| ''\) === 'data-count'/);
  assert.match(source, /scheduleWhatsAppUnreadCountProbe\('list_unread_count_mutation'\)/);
  assert.match(source, /const hasPrimaryUnreadMutation = records\.some\(isWhatsAppPrimaryUnreadMutationRecord\)/);
  assert.match(source, /hasPrimaryUnreadMutation && !listPointerActive/);
  assert.match(source, /scheduleWhatsAppUnreadCountProbe\('unread_mutation'\)/);
  assert.match(source, /scheduleWhatsAppUnreadCountProbeAfterListInteraction\('unread_mutation'\)/);
  assert.match(source, /scheduleWhatsAppUnreadCountProbe\(deferredReason \+ '_list_interaction_due'\)/);
  assert.match(source, /unreadMutationListInteractionSkippedCount/);
  assert.doesNotMatch(source, /lastUnreadCountFingerprint = String\(account\.unreadCount\)/);
  assert.match(source, /const whatsAppKt4OwnedElementCache = new WeakSet\(\)/);
  assert.match(source, /const whatsAppKt4NonOwnedElementCache = new WeakSet\(\)/);
  assert.match(source, /whatsAppKt4OwnedElementCache\.add\(element\)/);
  assert.match(source, /markWhatsAppMessageAreaRuntimeMutation\('message_area_mutation'\)/);
  assert.match(source, /markWhatsAppBusinessListRuntimeMutation\('list_mutation'\)/);
  assert.match(source, /markWhatsAppRuntimeVisualActivity\('scroll'\)/);
  assert.match(source, /markWhatsAppRuntimeVisualActivity\('resize'\)/);
  assert.match(source, /listVisualOnlyMutationIgnoredCount/);
  assert.match(source, /WHATSAPP_UNREAD_COUNT_INTERVAL_MS/);
  assert.doesNotMatch(source, /return document\.documentElement \? \[document\.documentElement\] : \[\]/);
  assert.match(source, /activateWhatsAppRuntimePerformanceProtection\('probe_slow'/);
  assert.match(source, /lowPriorityProbeSkippedDecorationCount/);
});

test('local whatsapp runtime defers right-pane background work while the conversation list is pointer-active', () => {
  const source = fs.readFileSync(path.join(__dirname, '../src/local-plugin-artifacts.ts'), 'utf8');
  const runtimeStart = source.indexOf('const whatsappAdapterRuntime = String.raw`');
  assert.notEqual(runtimeStart, -1);
  const runtimeSnippet = source.slice(runtimeStart);
  const overlayStart = source.indexOf('function scheduleWhatsAppMessageDisplayTranslationOverlay(delayMs, triggerReason)', runtimeStart);
  const receiveStart = source.indexOf('function scheduleWhatsAppReceiveObservation(reason)', runtimeStart);
  const probeStart = source.indexOf('function scheduleProbe(reason)', runtimeStart);
  assert.notEqual(overlayStart, -1);
  assert.notEqual(receiveStart, -1);
  assert.notEqual(probeStart, -1);
  const overlaySnippet = source.slice(overlayStart, overlayStart + 5200);
  const receiveSnippet = source.slice(receiveStart, receiveStart + 2600);
  const probeSnippet = source.slice(probeStart, probeStart + 2400);

  assert.match(runtimeSnippet, /const WHATSAPP_CONVERSATION_LIST_INTERACTION_IDLE_MS = 420/);
  assert.match(runtimeSnippet, /const WHATSAPP_CONVERSATION_LIST_BACKGROUND_DEFER_MAX_MS = 1200/);
  assert.match(runtimeSnippet, /function markWhatsAppConversationListPointerActivity\(reason\)/);
  assert.match(runtimeSnippet, /function shouldDeferWhatsAppBackgroundWorkForConversationListInteraction\(reason, deferredSince\)/);
  assert.match(runtimeSnippet, /function isWhatsAppForegroundCriticalRuntimeReason\(reason\)/);
  assert.match(runtimeSnippet, /function isWhatsAppMessageDisplayForegroundTriggerReason\(triggerReason\)/);
  assert.match(runtimeSnippet, /session_snapshot\|conversation_switch\|conversation_open_reuse\|message_area_mutation\|receive_interval\|fallback_interval\|probe\|mutation/);
  assert.match(runtimeSnippet, /window\.addEventListener\('pointermove', handleWhatsAppConversationListPointerMove, true\)/);
  assert.match(runtimeSnippet, /whatsAppConversationListPointerLastEventAt/);
  assert.match(runtimeSnippet, /nowMs - whatsAppConversationListPointerLastEventAt < 96/);
  assert.doesNotMatch(runtimeSnippet, /window\.addEventListener\('pointerover', handleWhatsAppConversationListPointerMove, true\)/);
  assert.match(runtimeSnippet, /markWhatsAppConversationListPointerActivity\('conversation_row_click'\)/);
  assert.match(overlaySnippet, /shouldDeferWhatsAppBackgroundWorkForConversationListInteraction/);
  assert.match(overlaySnippet, /!isWhatsAppMessageDisplayForegroundTriggerReason\(overlayReason\)\s*&&\s*shouldDeferWhatsAppBackgroundWorkForConversationListInteraction/);
  assert.match(overlaySnippet, /listInteractionDeferredOverlayCount/);
  assert.match(overlaySnippet, /_list_interaction_due/);
  assert.match(overlaySnippet, /overlayPreemptCount/);
  assert.match(receiveSnippet, /shouldDeferWhatsAppBackgroundWorkForConversationListInteraction/);
  assert.match(receiveSnippet, /listInteractionDeferredReceiveObservationCount/);
  assert.match(probeSnippet, /shouldDeferWhatsAppBackgroundWorkForConversationListInteraction/);
  assert.match(probeSnippet, /listInteractionDeferredProbeCount/);
});

test('local whatsapp runtime hides native whatsapp windows download promo safely', () => {
  const source = fs.readFileSync(path.join(__dirname, '../src/local-plugin-artifacts.ts'), 'utf8');
  const textStart = source.indexOf('function isWhatsAppDownloadPromoText(text)');
  const containerStart = source.indexOf('function resolveWhatsAppDownloadPromoContainer(node, side, paneSide)');
  const hideStart = source.indexOf('function hideWhatsAppDownloadPromoPanel(reason)');
  const observerStart = source.indexOf('function refreshWhatsAppDownloadPromoMutationObserver(reason)');
  assert.notEqual(textStart, -1);
  assert.notEqual(containerStart, -1);
  assert.notEqual(hideStart, -1);
  assert.notEqual(observerStart, -1);

  const textSnippet = source.slice(textStart, containerStart);
  const containerSnippet = source.slice(containerStart, hideStart);
  const hideSnippet = source.slice(hideStart, observerStart);
  const observerSnippet = source.slice(observerStart, source.indexOf('function handleWhatsAppListMutationRecords(records)'));

  assert.match(source, /window\.__kt4WhatsAppDownloadPromoDiagnostics = whatsAppDownloadPromoDiagnostics/);
  assert.match(textSnippet, /获取 windows 版 whatsapp/);
  assert.match(textSnippet, /get whatsapp for windows/);
  assert.match(textSnippet, /download whatsapp for windows/);
  assert.match(textSnippet, /whatsapp desktop/);
  assert.match(containerSnippet, /!\(paneSide instanceof HTMLElement && paneSide\.contains\(current\)\)/);
  assert.match(containerSnippet, /rect\.top >= sideRect\.top \+ Math\.min\(180, Math\.max\(72, sideRect\.height \* 0\.18\)\)/);
  assert.match(hideSnippet, /const side = document\.querySelector\('#side'\)/);
  assert.match(hideSnippet, /const paneSide = document\.querySelector\('#pane-side'\)/);
  assert.match(hideSnippet, /paneSide instanceof HTMLElement && paneSide\.contains\(candidate\)/);
  assert.match(hideSnippet, /container\.dataset\.kt4WhatsappDownloadPromoHidden = 'true'/);
  assert.match(hideSnippet, /container\.style\.setProperty\('display', 'none', 'important'\)/);
  assert.match(observerSnippet, /new MutationObserver/);
  assert.match(observerSnippet, /function ensureWhatsAppDownloadPromoBootstrapObserver\(reason\)/);
  assert.match(observerSnippet, /document\.querySelector\('#side'\) instanceof HTMLElement/);
  assert.match(observerSnippet, /whatsAppDownloadPromoBootstrapObserver\.observe\(document\.body/);
  assert.match(observerSnippet, /scheduleWhatsAppDownloadPromoCleanup\('download_promo_side_ready', 0\)/);
  assert.match(observerSnippet, /isKt4MutationRecord\(record\)/);
  assert.match(observerSnippet, /whatsAppDownloadPromoRelevantMutationCount \+= 1/);
  assert.match(observerSnippet, /whatsAppDownloadPromoStableMissCount >= 3 \? 720 : 180/);
  assert.match(observerSnippet, /scheduleWhatsAppDownloadPromoCleanup\('download_promo_mutation', delay\)/);
  assert.match(source, /scheduleWhatsAppDownloadPromoCleanup\(reason \|\| 'probe', 80\)/);
  assert.match(source, /scheduleWhatsAppDownloadPromoCleanup\('list_mutation', 80\)/);
  assert.match(source, /scheduleWhatsAppDownloadPromoCleanup\('bootstrap', 60\)/);
  assert.match(source, /scheduleWhatsAppDownloadPromoCleanup\('bootstrap_retry_1', 0\)/);
  assert.match(source, /scheduleWhatsAppDownloadPromoCleanup\('bootstrap_retry_2', 0\)/);
  assert.match(source, /scheduleWhatsAppDownloadPromoCleanup\('bootstrap_retry_3', 0\)/);
});

test('whatsapp duplicate fan lookup keeps lid separate from phone and preserves cached records', () => {
  const mainSource = fs.readFileSync(path.join(__dirname, '../src/index.ts'), 'utf8');
  const artifactSource = fs.readFileSync(path.join(__dirname, '../src/local-plugin-artifacts.ts'), 'utf8');
  const rendererSource = fs.readFileSync(path.join(__dirname, '../../desktop-renderer/src/App.tsx'), 'utf8');
  const contractSource = fs.readFileSync(path.join(__dirname, '../../../packages/contracts/src/contact-profile.ts'), 'utf8');

  assert.match(contractSource, /titlePhone\?: string/);
  assert.match(mainSource, /@lid\\b/);
  assert.match(mainSource, /function normalizeRuntimeWhatsAppDuplicateFanTitlePhone/);
  assert.match(mainSource, /normalizeRuntimeWhatsAppDuplicateFanPhone\(row\.peerId \|\| row\.conversationId\)/);
  assert.match(mainSource, /normalizeRuntimeWhatsAppDuplicateFanTitlePhone\(row\.title\)/);
  assert.match(artifactSource, /function normalizeWhatsAppConversationTitlePhone/);
  assert.match(artifactSource, /titlePhone: normalizeWhatsAppConversationTitlePhone\(title\)/);
  assert.match(artifactSource, /records = Array\.isArray\(parsed\.duplicateFan\.records\)/);
  assert.match(artifactSource, /matches: records/);
  assert.match(rendererSource, /function normalizeWhatsAppDuplicateFanTitlePhoneLookup/);
  assert.match(rendererSource, /const titlePhone = normalizeWhatsAppDuplicateFanTitlePhoneLookup\(rawTitle\)/);
  assert.match(rendererSource, /const phone = normalizeWhatsAppDuplicateFanPhoneLookup\(rawPeer \|\| conversationId\) \|\| titlePhone/);
});

test('message display translation skips pure media placeholder messages', () => {
  const source = fs.readFileSync(path.join(__dirname, '../src/local-plugin-artifacts.ts'), 'utf8');

  assert.match(source, /function isLikelyPureMediaMessageText/);
  assert.match(source, /function isLikelyMediaAttachmentFileNameText/);
  assert.match(source, /function isLikelyTelegramPureMediaMessage/);
  assert.match(source, /removeMessageDisplayTranslationSlot\(existingSlot, 'pure_media_message'\)/);
  assert.match(source, /function isLikelyWhatsAppPureMediaMessageText/);
  assert.match(source, /function isLikelyWhatsAppMediaAttachmentFileNameText/);
  assert.match(source, /function isLikelyWhatsAppPureMediaMessage/);
  assert.match(source, /if \(isLikelyWhatsAppPureMediaMessage\(root, text\) && !isVoiceMessageRoot\) \{\n\s*removeWhatsAppMessageDisplayTranslationSlot\(root\);\n\s*continue;/);
});

test('whatsapp voice display translation bypasses generic non-linguistic suppression', () => {
  const source = fs.readFileSync(path.join(__dirname, '../src/local-plugin-artifacts.ts'), 'utf8');

  assert.match(source, /function forgetWhatsAppMessageDisplayTranslationSuppressed\(fingerprint\)/);
  assert.match(
    source,
    /const isVoiceMessageRoot = isLikelyWhatsAppVoiceMessageRoot\(root\);\n\s*const text = isVoiceMessageRoot\n\s*\? \(readWhatsAppMediaMessageFallbackText\(root\) \|\| readMessageText\(root\)\)\n\s*: \(readMessageText\(root\) \|\| readWhatsAppMediaMessageFallbackText\(root\)\);/
  );
  assert.match(source, /if \(isVoiceMessageRoot\) \{\n\s*payload\.mediaKind = 'audio';\n\s*\}/);
  assert.match(source, /if \(isVoiceMessageRoot\) \{\n\s*forgetWhatsAppMessageDisplayTranslationSuppressed\(fingerprint\);\n\s*\}/);
  assert.match(source, /mediaKind === 'audio' &&\n\s*\(\n\s*reasonCode === 'same_language_or_same_text' \|\|\n\s*reasonCode === 'pure_media_message' \|\|\n\s*reasonCode === 'non_linguistic_content'\n\s*\)/);
  assert.match(source, /if \(!hasQuotedVoiceMessage && !isVoiceMessageRoot && shouldSkipWhatsAppMessageDisplayTranslationForText\(text, targetLang, payload\.detectedSourceLang \|\| payload\.sourceLang\)\)/);
});

test('message display translation delays pending UI so cache hits render without flicker', () => {
  const source = fs.readFileSync(path.join(__dirname, '../src/local-plugin-artifacts.ts'), 'utf8');

  assert.match(source, /MESSAGE_DISPLAY_PENDING_RENDER_DELAY_MS = 260/);
  assert.match(source, /WHATSAPP_MESSAGE_DISPLAY_PENDING_RENDER_DELAY_MS = 120/);
  assert.match(source, /WHATSAPP_MESSAGE_DISPLAY_VISIBLE_BATCH_MIN = 10/);
  assert.match(source, /WHATSAPP_MESSAGE_DISPLAY_VISIBLE_BATCH_MAX = 50/);
  assert.match(source, /WHATSAPP_MESSAGE_DISPLAY_VISIBLE_BATCH_FRAME_BUDGET_MS = 8/);
  assert.match(source, /Math\.max\(WHATSAPP_MESSAGE_DISPLAY_VISIBLE_BATCH_MIN, logicalCoreCount\)/);
  assert.match(source, /isWhatsAppConversationListPointerActive\(\) \|\|\n\s*isWhatsAppConversationListContextMenuActive\(\) \|\|/);
  assert.match(source, /return cpuBoundBatchLimit/);
  assert.match(source, /function scheduleMessageDisplayTranslationPendingRender\(record\)/);
  assert.match(source, /function scheduleWhatsAppMessageDisplayTranslationPendingRender\(record\)/);
  assert.match(source, /scheduleMessageDisplayTranslationPendingRender\(record\);\n\s*records\.push\(record\);/);
  assert.match(source, /scheduleWhatsAppMessageDisplayTranslationPendingRender\(record\);\n\s*records\.push\(record\);/);
  assert.match(source, /cancelMessageDisplayTranslationPendingRender\(record\);\n\s*if \(!isMessageDisplayTranslationRecordCurrent/);
  assert.match(source, /const itemStatus = normalizeText\(item\.status \|\| ''\)\.toLowerCase\(\)/);
  assert.match(source, /itemStatus !== 'ready' && itemStatus !== 'failed' && itemStatus !== 'skipped'/);
  assert.match(source, /scheduleWhatsAppMessageDisplayTranslationPendingRender\(record\);\n\s*pendingCount \+= 1;\n\s*continue;/);
  assert.match(source, /cancelWhatsAppMessageDisplayTranslationPendingRender\(record\);\n\s*if \(itemStatus === 'ready'\)/);
});

test('whatsapp duplicate fan uses merged phone and whatsapp id results for list and details', () => {
  const mainSource = fs.readFileSync(path.join(__dirname, '../src/index.ts'), 'utf8');
  const artifactSource = fs.readFileSync(path.join(__dirname, '../src/local-plugin-artifacts.ts'), 'utf8');
  const rendererSource = fs.readFileSync(path.join(__dirname, '../../desktop-renderer/src/App.tsx'), 'utf8');

  assert.match(mainSource, /function mergeRuntimeWhatsAppDuplicateFanDecorations/);
  assert.match(mainSource, /const \[externalUidHits, usernameHits, phoneHits\] = await Promise\.all/);
  assert.doesNotMatch(mainSource, /phoneCandidates\.filter\(\(candidate\) => !externalUidHits\.has\(candidate\.conversationId\)\)/);
  assert.match(mainSource, /const duplicateFanConversationIds = new Set\(\[\.\.\.phoneHits\.keys\(\), \.\.\.externalUidHits\.keys\(\), \.\.\.usernameHits\.keys\(\)\]\)/);
  assert.match(mainSource, /const conversationPhoneKey = conversationId \+ '\|' \+ phone/);

  assert.match(artifactSource, /function resolveLatestWhatsAppDuplicateFanDetailDecoration/);
  assert.match(artifactSource, /decorationMode: 'duplicate_only'/);
  assert.match(artifactSource, /Number\(decoration\.duplicateFan\.matchCount \|\| 0\) > 0/);
  assert.match(artifactSource, /rawDedupeKey/);

  assert.match(rendererSource, /const phone = normalizeWhatsAppDuplicateFanPhoneLookup\(lookup\.phone \|\| ''\)/);
  assert.match(rendererSource, /const externalUid = normalizeWhatsAppDuplicateFanExternalUidLookup\(lookup\.externalUid \|\| ''\)/);
  assert.match(rendererSource, /const responses = await Promise\.all\(inputs\.map/);
  assert.match(rendererSource, /key: \['whatsapp:conversation', conversationId, externalUid, phone\]/);
});

test('whatsapp current conversation duplicate fan status bar sync is event driven from the active row', () => {
  const contractSource = fs.readFileSync(path.join(__dirname, '../../../packages/contracts/src/runtime-bridge.ts'), 'utf8');
  const mainSource = fs.readFileSync(path.join(__dirname, '../src/index.ts'), 'utf8');
  const artifactSource = fs.readFileSync(path.join(__dirname, '../src/local-plugin-artifacts.ts'), 'utf8');
  const preloadSource = fs.readFileSync(path.join(__dirname, '../../desktop-preload/src/index.ts'), 'utf8');
  const rendererSource = fs.readFileSync(path.join(__dirname, '../../desktop-renderer/src/App.tsx'), 'utf8');

  const applyStart = artifactSource.indexOf('function applyWhatsAppConversationDecorationsFromCache(rows, activeConversation)');
  const statusBarStart = rendererSource.indexOf('const statusBarCurrentConversationDuplicateFan =');
  assert.notEqual(applyStart, -1);
  assert.notEqual(statusBarStart, -1);

  const applySnippet = artifactSource.slice(applyStart, applyStart + 3200);
  const statusBarSnippet = rendererSource.slice(statusBarStart, statusBarStart + 1200);
  const selectionIntentStart = artifactSource.indexOf('function handleWhatsAppConversationSelectionIntent(event)');
  const mutationStart = artifactSource.indexOf('if (hasConversationSelectionMutation) {');
  assert.notEqual(selectionIntentStart, -1);
  assert.notEqual(mutationStart, -1);
  const selectionIntentSnippet = artifactSource.slice(selectionIntentStart, selectionIntentStart + 4600);
  const mutationSnippet = artifactSource.slice(mutationStart, mutationStart + 1800);
  const tryBindStart = artifactSource.indexOf('function tryBindWhatsAppCurrentConversationPendingSelection(activeConversation, reason)');
  assert.notEqual(tryBindStart, -1);
  const tryBindSnippet = artifactSource.slice(tryBindStart, tryBindStart + 1500);

  assert.match(contractSource, /interface RuntimeCurrentConversationDecorationChangedPayloadV1/);
  assert.match(contractSource, /conversationId\?: string/);
  assert.match(contractSource, /selectionKey\?: string/);
  assert.match(contractSource, /pendingSelection\?: boolean/);
  assert.match(contractSource, /status\?: 'checking' \| 'hit' \| 'not_hit' \| 'error'/);
  assert.match(contractSource, /'conversation-selection'/);
  assert.match(contractSource, /'top-search-direct-chat'/);
  assert.match(contractSource, /'active-refresh'/);
  assert.match(contractSource, /generation\?: number/);
  assert.match(contractSource, /type: 'current_conversation_decoration_changed'/);
  assert.match(mainSource, /normalizeRuntimeCurrentConversationDecorationPayload/);
  assert.match(mainSource, /const selectionKey = normalizeRuntimeCurrentConversationDecorationString\(signal\.payload\.selectionKey\)/);
  assert.match(mainSource, /!\(conversationId \|\| selectionKey\) \|\| !accountId/);
  assert.match(mainSource, /pendingSelection: signal\.payload\.pendingSelection === true/);
  assert.match(mainSource, /signal\.payload\.status === 'checking'/);
  assert.match(mainSource, /signal\.payload\.source === 'top-search-direct-chat'/);
  assert.match(mainSource, /signal\.payload\.source === 'active-refresh'/);
  assert.match(mainSource, /directChat\?: WorkspaceWhatsAppDirectChatOpenResult/);
  assert.match(mainSource, /resolvedChatId: result\.directChat\?\.resolvedChatId/);
  assert.match(mainSource, /current-conversation-decoration-changed/);
  assert.match(preloadSource, /onCurrentConversationDecorationChanged/);
  assert.match(preloadSource, /current-conversation-decoration-changed/);
  assert.match(artifactSource, /WHATSAPP_CURRENT_CONVERSATION_SELECTION_BIND_DELAYS_MS = \[0, 80, 240, 600\]/);
  assert.match(artifactSource, /function emitWhatsAppCurrentConversationPendingSelection/);
  assert.match(artifactSource, /selectionKey,\n\s*pendingSelection: true/);
  assert.match(artifactSource, /function resolveWhatsAppCurrentConversationSelectionDecoration/);
  assert.match(artifactSource, /getCachedWhatsAppConversationDecoration\(row\)/);
  assert.match(artifactSource, /extractRenderedWhatsAppConversationDecoration\(row\.node\)/);
  assert.match(artifactSource, /function buildWhatsAppCurrentConversationSelectionDecorationPayload/);
  assert.match(artifactSource, /selectionDecorationPayload \|\| \{/);
  assert.match(artifactSource, /function tryBindWhatsAppCurrentConversationPendingSelection/);
  assert.match(artifactSource, /let boundSelection = null/);
  assert.match(artifactSource, /selectionKey: boundSelection\.selectionKey/);
  assert.match(artifactSource, /generation: boundSelection\.generation/);
  assert.match(artifactSource, /return pendingSelection;/);
  assert.doesNotMatch(tryBindSnippet, /scheduleWhatsAppCurrentConversationDuplicateFanActiveRefresh/);
  assert.doesNotMatch(artifactSource, /scheduleWhatsAppCurrentConversationDuplicateFanActiveRefresh/);
  assert.doesNotMatch(artifactSource, /refreshWhatsAppCurrentConversationDuplicateFanDecoration/);
  assert.match(artifactSource, /function enqueueWhatsAppCurrentConversationDuplicateFanDecorationPayload/);
  assert.match(artifactSource, /function scheduleWhatsAppCurrentConversationDuplicateFanDecorationEmit/);
  assert.doesNotMatch(artifactSource, /WHATSAPP_CURRENT_CONVERSATION_DUPLICATE_FAN_REFRESH_COOLDOWN_MS/);
  assert.match(artifactSource, /requestAnimationFrame\.bind\(window\)/);
  assert.match(artifactSource, /emit\('current_conversation_decoration_changed', pendingPayload\)/);
  assert.match(selectionIntentSnippet, /isWhatsAppConversationSelectionTargetAlreadyActive\(target, fingerprint\)[\s\S]*return;[\s\S]*emitWhatsAppCurrentConversationPendingSelection\(target, fingerprint, 'conversation_row_click'\);[\s\S]*markWhatsAppConversationSwitchSettling\('conversation_row_click'\)/);
  assert.ok(
    selectionIntentSnippet.indexOf("emitWhatsAppCurrentConversationPendingSelection(target, fingerprint, 'conversation_row_click')") <
      selectionIntentSnippet.indexOf("markWhatsAppConversationSwitchSettling('conversation_row_click')")
  );
  assert.match(mutationSnippet, /emitWhatsAppCurrentConversationPendingSelection\([\s\S]*'conversation_selection_mutation'/);
  assert.match(applySnippet, /hasRenderableWhatsAppConversationDecoration\(decoration\)[\s\S]*scheduleWhatsAppCurrentConversationDuplicateFanDecorationEmit/);
  assert.doesNotMatch(applySnippet, /scheduleWhatsAppCurrentConversationSelectionDuplicateFanEmit\(activeConversation\)/);
  assert.doesNotMatch(rendererSource, /checkWhatsAppDuplicateFanBadge\(whatsappCurrentConversationDuplicateFanLookup\)/);
  assert.match(rendererSource, /function buildWhatsAppDirectChatCurrentConversationDecorationPayload/);
  assert.match(rendererSource, /source: 'top-search-direct-chat'/);
  assert.match(rendererSource, /const submittedPhone = normalized\.phone/);
  assert.match(rendererSource, /const submittedPhoneKey = 'whatsapp:phone:' \+ submittedPhone/);
  assert.match(rendererSource, /checkWhatsAppDuplicateFanBadge\(\{\s*key: submittedPhoneKey/);
  assert.match(rendererSource, /payload\.status === 'checking'/);
  assert.match(rendererSource, /const selectionKey = normalizeCurrentConversationDecorationText\(payload\?\.selectionKey\)/);
  assert.match(rendererSource, /!\(conversationId \|\| selectionKey\)/);
  assert.match(rendererSource, /pendingSelection: payload\.pendingSelection === true/);
  assert.match(rendererSource, /CURRENT_CONVERSATION_DECORATION_STATE_MAX_ENTRIES = 32/);
  assert.match(rendererSource, /function buildCurrentConversationDecorationInstanceKey/);
  assert.match(rendererSource, /useState<Record<string, CurrentConversationDuplicateFanDecorationState>>\(\{\}\)/);
  assert.match(rendererSource, /const stateKey = buildCurrentConversationDecorationInstanceKey\(nextState\.platform, nextState\.instanceId\)/);
  assert.match(rendererSource, /setCurrentConversationDecorationDuplicateFans/);
  assert.match(rendererSource, /const currentForInstance = current\[stateKey\]/);
  assert.match(rendererSource, /current\.generation > nextState\.generation/);
  assert.match(rendererSource, /current\.badge\.status !== 'checking'[\s\S]*nextState\.badge\.status === 'checking'/);
  assert.match(rendererSource, /function doCurrentConversationDecorationStatesShareLease/);
  assert.match(rendererSource, /function isCurrentConversationDecorationSelectionLease/);
  assert.match(rendererSource, /function mergeCurrentConversationDecorationLeaseState/);
  assert.match(rendererSource, /nextState\.source === 'conversation-list-decoration'[\s\S]*!doCurrentConversationDecorationStatesShareLease\(current, nextState\)/);
  assert.match(rendererSource, /mergeCurrentConversationDecorationLeaseState\(currentForInstance, nextState\)/);
  assert.match(rendererSource, /pruneCurrentConversationDecorationStates/);
  assert.match(rendererSource, /const selectedCurrentConversationDecorationDuplicateFan = useMemo/);
  assert.match(rendererSource, /currentConversationDecorationDuplicateFans\[[\s\S]*buildCurrentConversationDecorationInstanceKey\(selectedPlatform, selectedInstance\.instanceId\)/);
  assert.doesNotMatch(rendererSource, /shouldSuppressCurrentConversationDuplicateFanFallback/);
  assert.doesNotMatch(rendererSource, /whatsappCurrentConversationDuplicateFanLookupSeqRef/);
  assert.doesNotMatch(rendererSource, /setWhatsappCurrentConversationDuplicateFan/);
  assert.match(rendererSource, /const activeCurrentConversationDecorationDuplicateFan = useMemo/);
  assert.match(rendererSource, /const isAuthoritativeCurrentConversationEvent =/);
  assert.match(rendererSource, /eventState\.source === 'conversation-selection'/);
  assert.match(rendererSource, /eventState\.source === 'top-search-direct-chat'/);
  assert.match(rendererSource, /isCurrentConversationDecorationSelectionLease\(eventState\)/);
  assert.match(rendererSource, /doesCurrentConversationDecorationMatchIdentityCandidates/);
  assert.match(statusBarSnippet, /activeCurrentConversationDecorationDuplicateFan\?\.platform === selectedPlatform/);
  assert.match(statusBarSnippet, /: EMPTY_WHATSAPP_DUPLICATE_FAN_BADGE/);
  assert.doesNotMatch(statusBarSnippet, /baseStatusBarCurrentConversationDuplicateFan/);
  assert.doesNotMatch(statusBarSnippet, /listSyncedStatusBarCurrentConversationDuplicateFan/);
});

test('whatsapp platform visual ready clears restore progress through host event bridge', () => {
  const contractSource = fs.readFileSync(path.join(__dirname, '../../../packages/contracts/src/runtime-bridge.ts'), 'utf8');
  const mainSource = fs.readFileSync(path.join(__dirname, '../src/index.ts'), 'utf8');
  const artifactSource = fs.readFileSync(path.join(__dirname, '../src/local-plugin-artifacts.ts'), 'utf8');
  const preloadSource = fs.readFileSync(path.join(__dirname, '../../desktop-preload/src/index.ts'), 'utf8');
  const rendererSource = fs.readFileSync(path.join(__dirname, '../../desktop-renderer/src/App.tsx'), 'utf8');
  const applyVisualReadyStart = rendererSource.indexOf('const applyPlatformVisualReady = (payload: DesktopPlatformVisualReadyPayload | null | undefined) => {');
  const applyVisualReadyEnd = rendererSource.indexOf('useEffect(() => {\n    autoRestoreProgressByInstanceIdRef.current = autoRestoreProgressByInstanceId;', applyVisualReadyStart);
  const applyVisualReadySnippet = rendererSource.slice(applyVisualReadyStart, applyVisualReadyEnd);

  assert.match(contractSource, /interface RuntimePlatformVisualReadyPayloadV1/);
  assert.match(contractSource, /readyKind: 'conversation_list_decoration_ready'/);
  assert.match(contractSource, /type: 'platform_visual_ready'/);
  assert.match(artifactSource, /function emitWhatsAppConversationListVisualReady\(reason, rows, fingerprint, renderStats\)/);
  assert.match(artifactSource, /void emitRuntimeSignal\('platform_visual_ready'/);
  assert.match(artifactSource, /whatsAppConversationListVisualReadyLastEmitAt < 1000/);
  assert.match(mainSource, /function normalizeRuntimePlatformVisualReadyPayload\(signal: RuntimeInjectionSignalV1\)/);
  assert.match(mainSource, /signal\.payload\?\.readyKind === 'conversation_list_decoration_ready'/);
  assert.match(mainSource, /sendDesktopChannel\(primaryWindow\.webContents, 'kt4-desktop:platform-visual-ready', payload\)/);
  assert.match(preloadSource, /interface DesktopPlatformVisualReadyPayload extends RuntimePlatformVisualReadyPayloadV1/);
  assert.match(preloadSource, /onPlatformVisualReady\(listener\)/);
  assert.match(preloadSource, /onDesktopChannel\('platform-visual-ready', handler\)/);
  assert.match(rendererSource, /const autoRestoreProgressByInstanceIdRef = useRef/);
  assert.match(rendererSource, /const autoRestoreVisualReadyByInstanceIdRef = useRef/);
  assert.match(rendererSource, /function isPlatformAutoRestoreActiveProgressStatus/);
  assert.match(rendererSource, /function isPlatformAutoRestoreVisibleProgressStatus/);
  assert.match(rendererSource, /PLATFORM_AUTO_RESTORE_COMPLETED_SNAPSHOT_PROGRESS_TTL_MS/);
  assert.match(rendererSource, /const applyPlatformVisualReady = \(payload: DesktopPlatformVisualReadyPayload \| null \| undefined\) =>/);
  assert.match(rendererSource, /payload\?\.readyKind !== 'conversation_list_decoration_ready'/);
  assert.match(rendererSource, /const visualReadyActive = Boolean\(visualReady && visualReady\.expiresAt > Date\.now\(\)\)/);
  assert.match(applyVisualReadySnippet, /clearPlatformAutoRestoreProgress\(instanceId\)/);
  assert.doesNotMatch(applyVisualReadySnippet, /setPlatformAutoRestoreProgress\(instanceId/);
  assert.match(rendererSource, /setPlatformAutoRestoreVisualReady\(instanceId, autoRestoreRunIdRef\.current, readyAt\)/);
  assert.match(rendererSource, /shouldShowAutoRestoreProgress[\s\S]*!autoRestoreVisualReady[\s\S]*isPlatformAutoRestoreVisibleProgressStatus/);
  assert.match(rendererSource, /shouldShowAutoRestoreProgress \? ' workspace-platform-auto-restore-avatar' : ''/);
  assert.doesNotMatch(applyVisualReadySnippet, /setWorkspaceBrowserStateRefreshNonce/);
  assert.match(rendererSource, /bridge\.onPlatformVisualReady\(\(payload\) => \{\s*applyPlatformVisualReady\(payload\);/);
});

test('local whatsapp current conversation snapshot prefers selected stable chat id over title fallback', () => {
  const artifactSource = fs.readFileSync(path.join(__dirname, '../src/local-plugin-artifacts.ts'), 'utf8');
  assert.match(artifactSource, /function resolveCurrentWhatsAppStableChatId\(selectedConversation, title\)/);
  assert.match(artifactSource, /collectVisibleWhatsAppConversationRows\(40\)/);
  assert.match(artifactSource, /matchingRows\.length === 1 \? matchingRows\[0\]\.chatId : ''/);
  assert.match(artifactSource, /stableChatId \|\|\n\s*\(selectedConversation instanceof HTMLElement/);
});

test('local whatsapp runtime auto-scrolls after safe outgoing sends and opens message links in a detached popup', () => {
  const source = fs.readFileSync(path.join(__dirname, '../src/local-plugin-artifacts.ts'), 'utf8');
  const mainSource = fs.readFileSync(path.join(__dirname, '../src/index.ts'), 'utf8');
  const preloadSource = fs.readFileSync(path.join(__dirname, '../../desktop-preload/src/index.ts'), 'utf8');
  const contractSource = fs.readFileSync(path.join(__dirname, '../../../packages/contracts/src/runtime-bridge.ts'), 'utf8');

  const processStart = source.indexOf('async function processWhatsAppOutgoingSendQueue()');
  const successStart = source.indexOf("scheduleWhatsAppPostSendObservationRefresh('whatsapp_internal_sent')");
  const linkHandlerStart = source.indexOf('function installWhatsAppExternalMessageLinkHandler()');
  assert.notEqual(processStart, -1);
  assert.notEqual(successStart, -1);
  assert.notEqual(linkHandlerStart, -1);

  const processSnippet = source.slice(processStart, processStart + 3600);
  const successSnippet = source.slice(successStart - 260, successStart + 420);
  const linkSnippet = source.slice(linkHandlerStart, linkHandlerStart + 1800);

  assert.match(source, /function scheduleWhatsAppPostSendScrollToBottom\(reason\)/);
  assert.match(source, /function scrollWhatsAppConversationToBottom\(reason\)/);
  assert.match(source, /function installWhatsAppPostSendAutoScrollGuards\(\)/);
  assert.match(source, /let whatsAppPostSendScrollSession = null/);
  assert.match(source, /let whatsAppPostSendUserScrollAbortUntil = 0/);
  assert.match(source, /let whatsAppRecentOutgoingSendIntentUntil = 0/);
  assert.match(source, /function scheduleWhatsAppPostSendScrollAfterMessageDisplayRender\(metadata\)/);
  assert.match(source, /function rememberWhatsAppOutgoingSendIntent\(reason\)/);
  assert.match(source, /function shouldWhatsAppAutoScrollForOutgoingObservation\(payload\)/);
  assert.match(source, /scheduleWhatsAppPostSendScrollToBottom\('conversation_open_reuse'\)/);
  assert.match(source, /rememberWhatsAppOutgoingSendIntent\(\(trigger \|\| 'unknown'\) \+ '_native_passthrough'\)/);
  assert.match(source, /shouldWhatsAppAutoScrollForOutgoingObservation\(payload\)[\s\S]*scheduleWhatsAppPostSendScrollToBottom\('outgoing_observation_echo'\)/);
  assert.match(source, /nextState === 'ready'[\s\S]*scheduleWhatsAppPostSendScrollAfterMessageDisplayRender\(metadata\)/);
  assert.match(processSnippet, /let sentInDrain = false/);
  assert.match(processSnippet, /queuedInput\.status === 'sent'/);
  assert.match(source, /scheduleWhatsAppPostSendScrollToBottom\('queued_send_drain_finished'\)/);
  assert.match(successSnippet, /scheduleWhatsAppPostSendScrollToBottom\('whatsapp_internal_sent'\)/);
  assert.match(successSnippet, /scheduleWhatsAppPostSendObservationRefresh\('whatsapp_internal_sent'\)/);
  assert.match(linkSnippet, /bridge\.openExternalLinkPopup/);
  assert.match(linkSnippet, /source: 'message-link'/);
  assert.match(linkSnippet, /event\.stopImmediatePropagation/);
  assert.match(source, /function findWhatsAppExternalMessageLinkAnchor\(targetNode\)/);
  assert.match(source, /anchor\.closest\('#main'\)/);
  assert.match(source, /anchor\.closest\('header, footer/);
  assert.match(contractSource, /interface RuntimeExternalLinkOpenRequestV1/);
  assert.match(preloadSource, /runtime-open-external-link-popup/);
  assert.match(mainSource, /runtime-open-external-link-popup/);
  assert.match(mainSource, /detached: true/);
});


test('local whatsapp theme probe ignores hoverable conversation rows to avoid dark mode flicker', () => {
  const source = fs.readFileSync(path.join(__dirname, '../src/local-plugin-artifacts.ts'), 'utf8');
  const collectStart = source.indexOf('function collectWhatsAppConversationThemeProbe()');
  const analyzeStart = source.indexOf('function analyzeWhatsAppConversationThemeProbe(probe)');
  const applyStart = source.indexOf('function applyWhatsAppConversationThemeStateClass()');
  assert.notEqual(collectStart, -1);
  assert.notEqual(analyzeStart, -1);
  assert.notEqual(applyStart, -1);

  const collectSnippet = source.slice(collectStart, collectStart + 900);
  const analyzeSnippet = source.slice(analyzeStart, analyzeStart + 1800);
  const applySnippet = source.slice(applyStart, applyStart + 1800);
  const diagnosticsStart = source.indexOf('function snapshotWhatsAppConversationThemeDiagnostics()');
  const darkParentCssStart = source.indexOf('html.kt4-whatsapp-conversation-theme-mixed--dark-parent #side');
  const lightParentCssStart = source.indexOf('html.kt4-whatsapp-conversation-theme-mixed--light-parent #side');
  assert.notEqual(diagnosticsStart, -1);
  assert.notEqual(darkParentCssStart, -1);
  assert.notEqual(lightParentCssStart, -1);
  const diagnosticsSnippet = source.slice(diagnosticsStart, diagnosticsStart + 1800);
  const darkParentCssSnippet = source.slice(darkParentCssStart, lightParentCssStart);
  const lightParentCssSnippet = source.slice(lightParentCssStart, lightParentCssStart + 1200);

  assert.doesNotMatch(collectSnippet, /cell-frame-container/);
  assert.doesNotMatch(analyzeSnippet, /probe\.cells/);
  assert.doesNotMatch(source, /conversation-theme-mixed--dark-parent #pane-side \[data-testid="cell-frame-container"\]/);
  assert.doesNotMatch(source, /conversation-theme-mixed--light-parent #pane-side \[data-testid="cell-frame-container"\]/);
  assert.match(source, /whatsAppConversationThemeState\.fallbackActive = true/);
  assert.match(applySnippet, /const shouldApplyMixed = isMixed && Boolean\(whatsAppConversationThemeState\.fallbackActive\)/);
  assert.match(source, /function applyWhatsAppConversationThemeElementFallback\(theme\)/);
  assert.match(source, /function clearWhatsAppConversationThemeElementFallback\(\)/);
  assert.match(source, /element\.style\.setProperty\('transition', values\.transition, 'important'\)/);
  assert.match(source, /element\.style\.setProperty\('transition-property', values\.transitionProperty, 'important'\)/);
  assert.match(source, /element\.style\.setProperty\('animation', values\.animation, 'important'\)/);
  assert.match(source, /element\.style\.setProperty\('background-color', values\.background, 'important'\)/);
  assert.match(source, /element\.style\.setProperty\('--WDS-surface-default', values\.wdsSurfaceDefault, 'important'\)/);
  assert.match(source, /element\.style\.removeProperty\(prop\)/);
  assert.match(applySnippet, /applyWhatsAppConversationThemeElementFallback\(fallbackTheme\)/);
  assert.match(applySnippet, /clearWhatsAppConversationThemeElementFallback\(\)/);
  assert.match(applySnippet, /root\.classList\.toggle\('kt4-whatsapp-conversation-theme-mixed', shouldApplyMixed\)/);
  assert.match(applySnippet, /delete root\.dataset\.kt4WhatsappConversationTheme/);
  assert.match(source, /function installWhatsAppConversationThemeChangeRefreshListener\(\)/);
  assert.match(source, /window\.addEventListener\('kt4-desktop-theme-change', handleThemeChange\)/);
  assert.match(source, /document\.addEventListener\('kt4-desktop-theme-change', handleThemeChange\)/);
  assert.match(source, /scheduleWhatsAppConversationDecorationUpdate\(true\)/);
  assert.match(diagnosticsSnippet, /searchBg/);
  assert.match(diagnosticsSnippet, /tablistBg/);
  assert.match(diagnosticsSnippet, /searchWdsSurfaceDefault/);
  assert.match(diagnosticsSnippet, /tablistWdsSurfaceDefault/);
  assert.match(darkParentCssSnippet, /--WDS-surface-default: #161717 !important/);
  assert.match(darkParentCssSnippet, /--search-input-background: #242626 !important/);
  assert.match(darkParentCssSnippet, /background: #161717 !important/);
  assert.match(darkParentCssSnippet, /color-scheme: dark !important/);
  assert.match(darkParentCssSnippet, /transition: none !important/);
  assert.match(darkParentCssSnippet, /animation: none !important/);
  assert.doesNotMatch(darkParentCssSnippet, /background: #ffffff !important/);
  assert.match(lightParentCssSnippet, /--WDS-surface-default: #ffffff !important/);
  assert.match(lightParentCssSnippet, /--search-input-background: #f0f2f5 !important/);
  assert.match(lightParentCssSnippet, /background: #ffffff !important/);
  assert.match(lightParentCssSnippet, /color-scheme: light !important/);
  assert.match(lightParentCssSnippet, /transition: none !important/);
  assert.match(lightParentCssSnippet, /animation: none !important/);
  assert.doesNotMatch(lightParentCssSnippet, /background: #161717 !important/);
});
