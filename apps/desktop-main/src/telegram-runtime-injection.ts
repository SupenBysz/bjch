import { createHash } from 'node:crypto';
import type {
  ConversationEventV1,
  PlatformRuntimeInjectionSnapshotV1,
  PluginAuthStateV1,
  PluginExecutionContextV1,
  PluginHostApiV1,
  ResolvedPluginV1,
  RuntimeBridgeLogSignalV1,
  RuntimeInjectionSignalV1,
  RuntimeInjectionStageIdV1,
  RuntimeOutgoingPrepareRequestV1,
  RuntimeOutgoingPrepareResultV1,
  RuntimeSendGateRequestV1,
  RuntimeSendGateResultV1,
  TelegramAccountSnapshotV1,
  TelegramConversationSnapshotV1,
  TelegramMessageSnapshotV1,
  TranslationRequestV1
} from '@kt4/contracts';
import type { PluginLoadSource, PluginPreparedArtifacts } from '@kt4/plugin-host';
import { buildRiskParticipantSnapshot } from './risk-participant-identity';
import { buildSocialQuickToolbarInjectionScript } from './social-quick-toolbar-injection';

interface TelegramRuntimeInjectionControllerOptions {
  accountId: string;
  viewId: string;
  hostApi: PluginHostApiV1;
  pageRuntimeSelection?: TelegramPageRuntimeSelection;
}

export interface TelegramPageRuntimeSelection {
  plugin: ResolvedPluginV1;
  source: PluginLoadSource;
  preparedArtifacts?: PluginPreparedArtifacts;
  context: PluginExecutionContextV1;
}

interface TelegramObservedMessage extends TelegramMessageSnapshotV1 {
  conversationTitle?: string;
  confidence?: number;
  sourceSignals?: string[];
  observedAt?: string;
  sourceText?: string;
  translatedText?: string;
  deliveredText?: string;
  sourceLangDetected?: string;
  detectedSourceLang?: string;
  targetLang?: string;
  deliveredLang?: string;
  translationId?: string;
  translationStatus?: string;
  deliveryStatus?: string;
}

interface TelegramOutgoingSendStateSummary {
  status: string;
  bindCount: number;
  prepareCount: number;
  blockedCount: number;
  failedCount: number;
  replayCount: number;
  echoMatchedCount: number;
  pendingEchoCount: number;
  preparing?: boolean;
  replayInProgress?: boolean;
  inputMode?: string;
  managedComposer?: unknown;
  input?: {
    selector?: string | null;
    textLength?: number | null;
  } | null;
  sendButton?: {
    selector?: string | null;
    textLength?: number | null;
  } | null;
  lastUpdatedAt?: string;
  lastReason?: string;
  lastPrepareAt?: string;
  lastPrepareAllowed?: boolean;
  lastPrepareMode?: string;
  lastPrepareReasonCode?: string;
  lastPrepareMessage?: string;
  lastClientMessageId?: string;
  lastConversationId?: string;
  lastSourceMode?: string;
  lastRequestedSourceLang?: string;
  lastTargetLang?: string;
  lastProvider?: string;
  lastTranslationId?: string;
  lastTrigger?: string;
  lastSourceTextCharCount?: number;
  lastSendTextCharCount?: number;
  lastNativeReplayAt?: string;
  lastNativeReplaySuccess?: boolean;
  lastNativeSendButtonWaitAttempts?: number;
  lastNativeSendButtonWaitResult?: string;
  lastPendingEchoAt?: string;
  lastPendingEchoClientMessageId?: string;
  lastEchoMatchedAt?: string;
  lastEchoClientMessageId?: string;
  lastEchoMessageId?: string;
  lastEchoConversationId?: string;
  lastEchoTextCharCount?: number;
  lastErrorMessage?: string;
  liveMessageObservation?: unknown;
}

interface TelegramOutgoingSendStateSignal {
  platform: 'telegram';
  viewId: string;
  accountId: string;
  occurredAt: string;
  type: 'outgoing_send_state';
  payload: TelegramOutgoingSendStateSummary;
}

export interface TelegramRuntimeInjectionController {
  platform: 'telegram';
  additionalArguments: string[];
  fixtureHtml: string;
  buildInjectionScript(): string;
  handleSignal(signal: RuntimeInjectionSignalV1 | TelegramOutgoingSendStateSignal): Promise<void>;
  handleLog(signal: RuntimeBridgeLogSignalV1): Promise<void>;
  handleSendGateRequest(request: RuntimeSendGateRequestV1): Promise<RuntimeSendGateResultV1>;
  handleOutgoingPrepareRequest(request: RuntimeOutgoingPrepareRequestV1): Promise<RuntimeOutgoingPrepareResultV1>;
  snapshot(): PlatformRuntimeInjectionSnapshotV1;
}

function isTelegramOutgoingSendStateSignal(signal: unknown): signal is TelegramOutgoingSendStateSignal {
  if (!signal || typeof signal !== 'object') {
    return false;
  }
  const candidate = signal as Record<string, unknown>;
  return (
    candidate.platform === 'telegram' &&
    candidate.type === 'outgoing_send_state' &&
    typeof candidate.viewId === 'string' &&
    typeof candidate.accountId === 'string' &&
    typeof candidate.occurredAt === 'string' &&
    candidate.payload !== null &&
    typeof candidate.payload === 'object'
  );
}

const TELEGRAM_RUNTIME_SAFE_ID_HASH_LENGTH = 24;
const TELEGRAM_RUNTIME_SAFE_ID_PATTERN = /^[A-Za-z0-9._:@-]{1,120}$/;

function isSafeTelegramRuntimeIdSegment(value: string) {
  return TELEGRAM_RUNTIME_SAFE_ID_PATTERN.test(value);
}

function hashTelegramRuntimeId(parts: unknown[]) {
  return createHash('sha256')
    .update(JSON.stringify(parts), 'utf8')
    .digest('hex')
    .slice(0, TELEGRAM_RUNTIME_SAFE_ID_HASH_LENGTH);
}

function buildTelegramRuntimeSafeId(prefix: string, unsafeId: string, parts: unknown[]) {
  const normalizedId = unsafeId.trim();
  if (normalizedId && isSafeTelegramRuntimeIdSegment(normalizedId)) {
    return `${prefix}:${normalizedId}`;
  }
  return `${prefix}:h${hashTelegramRuntimeId(parts)}`;
}

function buildTelegramMessageEventId(
  kind: 'message' | 'attachments' | 'deleted',
  message: TelegramMessageSnapshotV1,
  accountId: string
) {
  const prefix =
    kind === 'deleted'
      ? 'telegram-runtime:deleted'
      : kind === 'attachments'
        ? 'telegram-runtime:attachments'
        : 'telegram-runtime';
  return buildTelegramRuntimeSafeId(prefix, message.messageId, [
    'telegram-message-event',
    kind,
    accountId,
    message.conversationId,
    message.messageId,
    message.direction,
    message.sentAt,
    message.deletedAt,
    message.text
  ]);
}

function buildTelegramTranslationRequestId(message: TelegramMessageSnapshotV1, accountId: string) {
  return buildTelegramRuntimeSafeId('telegram-runtime:translation', message.messageId, [
    'telegram-translation-request',
    accountId,
    message.conversationId,
    message.messageId,
    message.direction,
    message.sentAt,
    message.text
  ]);
}

function createBaseSnapshot(): PlatformRuntimeInjectionSnapshotV1 {
  return {
    platform: 'telegram',
    status: 'wired',
    source: 'native-design',
    stages: [
      {
        stageId: 'transport_tap',
        status: 'wired',
        hostSeams: ['runtime bridge signal: transport_signal'],
        legacyAnchors: ['none'],
        notes: ['传输探针优先覆盖 fetch/xhr/ws，后续账号态和身份识别优先从底层信号归并。']
      },
      {
        stageId: 'auth_detect',
        status: 'wired',
        selectorHints: ['[data-role="auth-state"]'],
        hostSeams: ['runtime bridge signal: auth_state'],
        legacyAnchors: ['TelegramKT-Alpha/script.js:initLoginQrSync', 'TelegramKT-Alpha/script.js:logined'],
        notes: ['不迁移旧脚本，只参考旧行为锚点；当前由新 runtime bridge 直接上报登录态。']
      },
      {
        stageId: 'session_detect',
        status: 'wired',
        selectorHints: ['[data-role="conversation"]'],
        hostSeams: ['runtime bridge signal: session_snapshot'],
        legacyAnchors: ['TelegramKT-Alpha/script.js:getCurrAccount', 'TelegramKT-Alpha/script.js:watchChatList'],
        notes: ['当前只要求最小会话快照，不接联系人树和复杂会话列表。']
      },
      {
        stageId: 'input_runtime',
        status: 'wired',
        selectorHints: ['[data-role="composer"]'],
        hostSeams: ['runtime bridge signal: input_ready'],
        legacyAnchors: ['TelegramKT-Alpha/script.js:onInputDomChange'],
        notes: ['先打通输入区与宿主 send gate/translation seam，不搬旧 UI 增强。']
      },
      {
        stageId: 'send_gate',
        status: 'wired',
        selectorHints: ['[data-role="send"]'],
        hostSeams: ['runtime bridge request: send gate'],
        legacyAnchors: ['TelegramKT-Alpha/script.js:sendMessage hook'],
        notes: ['发送前请求宿主 send gate，由宿主统一决定放行或阻断。']
      },
      {
        stageId: 'message_observer',
        status: 'wired',
        selectorHints: ['[data-role="messages"] [data-message-id]'],
        hostSeams: ['runtime bridge signal: message_observed'],
        legacyAnchors: ['TelegramKT-Alpha/script.js:getMsgs', 'TelegramKT-Alpha/script.js:watchChat'],
        notes: ['第一阶段只观察基础文本消息。']
      },
      {
        stageId: 'checkpoint',
        status: 'wired',
        hostSeams: ['runtime bridge signal: checkpoint'],
        legacyAnchors: ['TelegramKT-Alpha/script.js:getMsgs lastId'],
        notes: ['checkpoint/dedupe 统一交给 conversation pipeline，不在页面脚本里持久化游标。']
      }
    ]
  };
}

function cloneSnapshot(source: PlatformRuntimeInjectionSnapshotV1): PlatformRuntimeInjectionSnapshotV1 {
  return {
    ...source,
    stages: source.stages.map((stage) => ({
      ...stage,
      selectorHints: stage.selectorHints ? [...stage.selectorHints] : undefined,
      hostSeams: stage.hostSeams ? [...stage.hostSeams] : undefined,
      legacyAnchors: stage.legacyAnchors ? [...stage.legacyAnchors] : undefined,
      notes: stage.notes ? [...stage.notes] : undefined
    }))
  };
}

function buildFixtureHtml(viewId: string, accountId: string): string {
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <title>KT4 Telegram Runtime Fixture</title>
    <style>
      body { font-family: sans-serif; margin: 0; padding: 16px; background: #111827; color: #e5e7eb; }
      #telegram-runtime { display: grid; gap: 12px; }
      [data-role="conversation"] { font-weight: 700; }
      [data-role="messages"] { min-height: 120px; padding: 12px; background: rgba(255,255,255,0.05); border-radius: 8px; display: grid; gap: 8px; }
      [data-message-id] { padding: 8px 10px; border-radius: 6px; background: rgba(59,130,246,0.18); }
      [data-message-id][data-direction="outgoing"] { background: rgba(16,185,129,0.18); justify-self: end; }
      [data-role="composer-row"] { display: grid; grid-template-columns: 1fr auto; gap: 8px; }
      [data-role="composer"] { min-height: 72px; resize: vertical; }
      [data-role="send"] { padding: 8px 16px; }
      [data-role="status"] { font-size: 12px; color: #9ca3af; }
    </style>
  </head>
  <body data-auth-state="logged_in">
    <main id="telegram-runtime">
      <div data-role="auth-state" data-state="logged_in" data-account-id="${accountId}" data-username="telegram_fixture" data-display-name="Telegram Fixture"></div>
      <section
        data-role="conversation"
        data-conversation-id="telegram-fixture-conversation"
        data-peer-id="telegram-fixture-peer"
        data-title="Telegram Fixture Conversation"
        data-kind="user"
      >
        Telegram Fixture Conversation
      </section>
      <section data-role="messages">
        <div
          data-message-id="telegram-fixture-seed-1"
          data-direction="incoming"
          data-sender-id="telegram-fixture-peer"
          data-sent-at="2026-03-23T00:00:00.000Z"
        >
          Telegram runtime injection bootstrapped.
        </div>
      </section>
      <div data-role="composer-row">
        <textarea data-role="composer" placeholder="Type message..."></textarea>
        <button data-role="send" type="button">Send</button>
      </div>
      <div data-role="status">Runtime fixture for ${viewId}</div>
    </main>
  </body>
</html>`;
}

function buildTelegramFixtureBootstrapBody(embeddedTargetJson = 'null') {
  return String.raw`
  const bridge = window.kt4RuntimeBridge;
  const embeddedTarget = ${embeddedTargetJson};
  if (bridge && !bridge.target && typeof bridge.setTarget === 'function' && embeddedTarget) {
    bridge.setTarget(embeddedTarget);
  }
  if (!bridge || !bridge.target) {
    return;
  }

  const conversation = document.querySelector('[data-role="conversation"]');
  const messages = document.querySelector('[data-role="messages"]');
  const composer = document.querySelector('[data-role="composer"]');
  const sendButton = document.querySelector('[data-role="send"]');
  const status = document.querySelector('[data-role="status"]');
  if (!conversation || !messages || !composer || !sendButton) {
    void bridge.log('error', 'telegram runtime injection fixture missing required nodes');
    return;
  }

  const observed = new Set();
  let checkpointSeq = 1;

  const now = () => new Date().toISOString();

  async function emit(type, payload) {
    await bridge.emit(type, payload);
  }

  function writeDatasetString(node, key, value) {
    const text = typeof value === 'string' ? value.trim() : '';
    if (text) {
      node.dataset[key] = text;
    }
  }

  async function observeMessageNode(node) {
    const messageId = node.dataset.messageId;
    if (!messageId || observed.has(messageId)) {
      return;
    }

    observed.add(messageId);
    const payload = {
      conversationId: conversation.dataset.conversationId || 'telegram-fixture-conversation',
      messageId,
      clientMessageId: node.dataset.clientMessageId || undefined,
      senderId: node.dataset.senderId || undefined,
      direction: node.dataset.direction || 'incoming',
      text: (node.textContent || '').trim(),
      html: node.innerHTML,
      sentAt: node.dataset.sentAt || now(),
      conversationTitle: conversation.dataset.title || 'Telegram Fixture Conversation',
      sourceText: node.dataset.kt4SourceText || undefined,
      translatedText: node.dataset.kt4TranslatedText || undefined,
      deliveredText: node.dataset.kt4DeliveredText || undefined,
      detectedSourceLang: node.dataset.kt4DetectedSourceLang || undefined,
      targetLang: node.dataset.kt4TargetLang || undefined,
      deliveredLang: node.dataset.kt4DeliveredLang || undefined,
      translationId: node.dataset.kt4TranslationId || undefined,
      translationStatus: node.dataset.kt4TranslationStatus || undefined,
      deliveryStatus: node.dataset.kt4DeliveryStatus || undefined
    };

    await emit('message_observed', payload);
    await emit('checkpoint', {
      conversationId: payload.conversationId,
      messageId: payload.messageId,
      clientMessageId: payload.clientMessageId,
      seq: checkpointSeq++
    });
  }

  function appendOutgoingMessage(text, clientMessageId, metadata) {
    const node = document.createElement('div');
    node.dataset.messageId = 'telegram-runtime-outgoing-' + Date.now();
    node.dataset.clientMessageId = clientMessageId;
    node.dataset.direction = 'outgoing';
    node.dataset.senderId = bridge.target.accountId;
    node.dataset.sentAt = now();
    writeDatasetString(node, 'kt4SourceText', metadata && metadata.sourceText);
    writeDatasetString(node, 'kt4TranslatedText', metadata && metadata.translatedText);
    writeDatasetString(node, 'kt4DeliveredText', metadata && metadata.deliveredText);
    writeDatasetString(node, 'kt4DetectedSourceLang', metadata && metadata.detectedSourceLang);
    writeDatasetString(node, 'kt4TargetLang', metadata && metadata.targetLang);
    writeDatasetString(node, 'kt4DeliveredLang', metadata && metadata.deliveredLang);
    writeDatasetString(node, 'kt4TranslationId', metadata && metadata.translationId);
    writeDatasetString(node, 'kt4TranslationStatus', metadata && metadata.translationStatus);
    writeDatasetString(node, 'kt4DeliveryStatus', metadata && metadata.deliveryStatus);
    node.textContent = text;
    messages.appendChild(node);
  }

  async function trySendDraft() {
    const text = composer.value.trim();
    if (!text) {
      return;
    }

    const clientMessageId = 'telegram-runtime-client-' + Date.now();
    if (typeof bridge.prepareOutgoing !== 'function') {
      status.textContent = 'Send blocked: outgoing prepare unavailable';
      await bridge.log('warn', 'telegram outgoing prepare unavailable for outgoing draft');
      return;
    }

    let prepareResult;
    try {
      prepareResult = await bridge.prepareOutgoing({
        conversationId: conversation.dataset.conversationId || 'telegram-fixture-conversation',
        sourceText: text,
        sourceMode: 'auto',
        clientMessageId
      });
    } catch (error) {
      status.textContent = 'Send blocked: outgoing prepare failed';
      await bridge.log('error', 'telegram outgoing prepare failed; draft blocked', {
        error: error instanceof Error ? error.message : String(error)
      });
      return;
    }
    const sendText = String(prepareResult && prepareResult.sendText ? prepareResult.sendText : '').trim();

    if (!prepareResult || !prepareResult.allowed || !sendText) {
      status.textContent = 'Send blocked: ' + (
        (prepareResult && (prepareResult.reasonCode || prepareResult.message)) || 'blocked'
      );
      await bridge.log('warn', 'telegram outgoing prepare blocked outgoing draft', {
        reasonCode: prepareResult && prepareResult.reasonCode,
        message: prepareResult && prepareResult.message,
        translationId: prepareResult && prepareResult.translationId
      });
      return;
    }

    appendOutgoingMessage(sendText, clientMessageId, {
      sourceText: prepareResult.sourceText || text,
      translatedText: prepareResult.translatedText || sendText,
      deliveredText: sendText,
      detectedSourceLang: prepareResult.detectedSourceLang,
      targetLang: prepareResult.targetLang,
      deliveredLang: prepareResult.targetLang,
      translationId: prepareResult.translationId,
      translationStatus: 'completed',
      deliveryStatus: 'sent'
    });
    composer.value = '';
    status.textContent = 'Last outgoing prepare mode: ' + prepareResult.mode;
  }

  const observer = new MutationObserver((records) => {
    for (const record of records) {
      for (const node of record.addedNodes) {
        if (!(node instanceof HTMLElement) || !node.dataset.messageId) {
          continue;
        }
        void observeMessageNode(node);
      }
    }
  });

  observer.observe(messages, {
    childList: true
  });

  void emit('auth_state', {
    authState: 'logged_in',
    account: {
      accountId: bridge.target.accountId,
      username: 'telegram_fixture',
      displayName: 'Telegram Fixture'
    }
  });

  void emit('session_snapshot', {
    conversationId: conversation.dataset.conversationId || 'telegram-fixture-conversation',
    peerId: conversation.dataset.peerId || 'telegram-fixture-peer',
    title: conversation.dataset.title || 'Telegram Fixture Conversation',
    kind: conversation.dataset.kind || 'user'
  });

  void emit('input_ready', {
    selector: '[data-role="composer"]',
    inputKind: 'textarea'
  });

  Array.from(messages.querySelectorAll('[data-message-id]')).forEach((node) => {
    if (node instanceof HTMLElement) {
      void observeMessageNode(node);
    }
  });

  sendButton.addEventListener('click', () => {
    void trySendDraft();
  });

  composer.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      void trySendDraft();
    }
  });

  setTimeout(() => {
    if (!composer.value) {
      composer.value = 'telegram runtime send gate probe';
      void trySendDraft();
    }
  }, 120);

  void bridge.log('info', 'telegram runtime injection bootstrapped', {
    viewId: bridge.target.viewId,
    accountId: bridge.target.accountId
  });`;
}

function buildTelegramFallbackInjectionScript(target: {
  platform: 'telegram';
  viewId: string;
  accountId: string;
}) {
  return appendCustomerPortraitToolbarInjectionScript(`(() => {${buildTelegramFixtureBootstrapBody(
    JSON.stringify(target)
  )}\n})();`);
}

function appendCustomerPortraitToolbarInjectionScript(script: string) {
  return `${script}
(() => {
  const bridge = window.kt4RuntimeBridge;
  window.__kt4SocialQuickToolbarFeatures = { quickPhrase: false, portrait: true, rail: false, workspaceZoom: false, zoom: false };
  ${buildSocialQuickToolbarInjectionScript()}
})();
`;
}

function buildTelegramArtifactInjectionScript(
  selection: TelegramPageRuntimeSelection,
  target: {
    platform: 'telegram';
    viewId: string;
    accountId: string;
  }
) {
  const fallbackBody = buildTelegramFixtureBootstrapBody();
  const pluginJson = JSON.stringify(selection.plugin);
  const sourceJson = JSON.stringify(selection.source);
  const contextJson = JSON.stringify(selection.context);
  const preparedArtifactsJson = JSON.stringify(selection.preparedArtifacts ?? null);
  const runtimeSourceJson = JSON.stringify(selection.preparedArtifacts?.runtime ?? '');
  const stylesSourceJson = JSON.stringify(selection.preparedArtifacts?.styles ?? '');
  const artifactContentHashJson = JSON.stringify(
    createHash('sha256')
      .update(selection.preparedArtifacts?.runtime ?? '', 'utf8')
      .update('\n/* kt4-runtime-styles */\n', 'utf8')
      .update(selection.preparedArtifacts?.styles ?? '', 'utf8')
      .digest('hex')
      .slice(0, 16)
  );
  const targetJson = JSON.stringify(target);

  return appendCustomerPortraitToolbarInjectionScript(`(() => {
  const fallback = () => {${fallbackBody}
  };
  const bridge = window.kt4RuntimeBridge;
  const embeddedTarget = ${targetJson};
  if (bridge && !bridge.target && typeof bridge.setTarget === 'function' && embeddedTarget) {
    bridge.setTarget(embeddedTarget);
  }
  if (!bridge || !bridge.target) {
    return;
  }

  const plugin = ${pluginJson};
  const source = ${sourceJson};
  const context = ${contextJson};
  const preparedArtifacts = ${preparedArtifactsJson};
  const runtimeSource = ${runtimeSourceJson};
  const stylesSource = ${stylesSourceJson};
  const artifactContentHash = ${artifactContentHashJson};
  window.__kt4TelegramArtifactWrapperInstalled = true;
  window.__kt4TelegramArtifactPreparedAt = preparedArtifacts && preparedArtifacts.preparedAt ? preparedArtifacts.preparedAt : null;
  if (typeof window.__kt4ForceTranslationPreviewProbe !== 'function') {
    window.__kt4ForceTranslationPreviewProbe = () => ({
      wrapperInstalled: !!window.__kt4TelegramArtifactWrapperInstalled,
      artifactInstalled: !!window.__kt4TelegramArtifactRuntimeInstalled,
      preparedAt: window.__kt4TelegramArtifactPreparedAt || null,
      status: 'wrapper_only'
    });
  }

  if (!runtimeSource) {
    fallback();
    return;
  }

  if (stylesSource) {
    const styleId = 'kt4-telegram-page-runtime-style';
    if (!document.getElementById(styleId)) {
      const styleEl = document.createElement('style');
      styleEl.id = styleId;
      styleEl.textContent = stylesSource;
      document.head.appendChild(styleEl);
    }
  }

  let definedRuntime;
  const module = { exports: {} };
  const exports = module.exports;
  const KT4Runtime = {
    define(runtime) {
      definedRuntime = runtime;
    }
  };

  try {
${selection.preparedArtifacts?.runtime ?? ''}
  } catch (error) {
    void bridge.log('error', 'telegram artifact runtime evaluation failed', {
      pluginId: plugin.pluginId,
      source,
      error: error instanceof Error ? error.message : String(error)
    });
    fallback();
    return;
  }

  const candidate = module.exports?.bootstrap
    ? module.exports
    : module.exports?.default?.bootstrap
      ? module.exports.default
      : definedRuntime;

  if (!candidate || typeof candidate.bootstrap !== 'function') {
    void bridge.log('warn', 'telegram artifact runtime invalid entry; fallback to fixture bootstrap', {
      pluginId: plugin.pluginId,
      source
    });
    fallback();
    return;
  }

  Promise.resolve(candidate.bootstrap({
    plugin,
    source,
    preparedArtifacts,
    artifactContentHash,
    context,
    bridgeApi: {
      copyText: (args) => bridge.copyText(args),
      emit: (type, payload) => bridge.emit(type, payload),
      requestTranslationPreviewContext: (args) => bridge.requestTranslationPreviewContext(args),
      selectTranslationPreviewLanguage: (args) => bridge.selectTranslationPreviewLanguage(args),
      selectTranslationPreviewProvider: (args) => bridge.selectTranslationPreviewProvider(args),
      openLanguagePicker: (args) => bridge.openLanguagePicker(args),
      requestLocalTranslationPreview: (args) => bridge.requestLocalTranslationPreview(args),
      requestConversationListDecorations: (args) => bridge.requestConversationListDecorations(args),
      loadContactProfilePanel: (args) => bridge.loadContactProfilePanel(args),
      saveContactProfilePanel: (args) => bridge.saveContactProfilePanel(args),
      setContactProfileSummaryVisibilityOverrides: (args) =>
        bridge.setContactProfileSummaryVisibilityOverrides(args),
      requestSendGate: (args) => bridge.requestSendGate(args),
      injectComposerText: (args) => bridge.injectComposerText(args),
      prepareOutgoing: (args) => bridge.prepareOutgoing(args),
      resolveMessageDisplayTranslations: (args) => bridge.resolveMessageDisplayTranslations(args),
      requestAIMessageDisplayRetranslate: (args) => bridge.requestAIMessageDisplayRetranslate(args),
      requestAIComposerAssist: (args) => bridge.requestAIComposerAssist(args),
      requestAIComposerAssistAvailability: (args) => bridge.requestAIComposerAssistAvailability(args),
      generateCustomerPortrait: (args) => bridge.generateCustomerPortrait(args),
      listCustomerPortraits: (args) => bridge.listCustomerPortraits(args),
      refreshCustomerPortrait: (args) => bridge.refreshCustomerPortrait(args),
      updateCustomerPortrait: (args) => bridge.updateCustomerPortrait(args),
      deleteCustomerPortrait: (args) => bridge.deleteCustomerPortrait(args),
      getQuickPhraseCapability: (args) => bridge.getQuickPhraseCapability(args),
      listQuickPhraseCategories: () => bridge.listQuickPhraseCategories(),
      listQuickPhrases: (args) => bridge.listQuickPhrases(args),
      markQuickPhraseUsage: (args) => bridge.markQuickPhraseUsage(args),
      getWorkspaceZoomState: () => bridge.getWorkspaceZoomState(),
      requestWorkspaceZoom: (args) => bridge.requestWorkspaceZoom(args),
      requestAIMessageDisplayRetranslateAvailability: (args) =>
        bridge.requestAIMessageDisplayRetranslateAvailability(args),
      log: (level, message, extra) => bridge.log(level, message, extra)
    },
    target: bridge.target,
    document,
    window
  })).catch((error) => {
    void bridge.log('error', 'telegram artifact runtime bootstrap failed; fallback to fixture bootstrap', {
      pluginId: plugin.pluginId,
      source,
      error: error instanceof Error ? error.message : String(error)
    });
    fallback();
  });
})();`);
}

export function createTelegramRuntimeInjectionController(
  options: TelegramRuntimeInjectionControllerOptions
): TelegramRuntimeInjectionController {
  const snapshot = createBaseSnapshot();
  let nextSeq = 100;
  let lastAccountIdentityHints: {
    accountUid?: string;
    accountUsername?: string;
    accountDisplayName?: string;
    accountLabel?: string;
  } = {};
  let lastConversation: TelegramConversationSnapshotV1 = {
    conversationId: 'telegram-fixture-conversation',
    peerId: 'telegram-fixture-peer',
    title: 'Telegram Fixture Conversation',
    kind: 'user'
  };
  const seenMessages = new Set<string>();
  const transportSummary = {
    total: 0,
    byType: {} as Record<string, number>,
    lastType: undefined as string | undefined,
    lastUrl: undefined as string | undefined,
    lastOccurredAt: undefined as string | undefined
  };
  const messageObservationSummary = {
    total: 0,
    incomingCount: 0,
    outgoingCount: 0,
    deletedCount: 0,
    duplicateCount: 0,
    lastConversationId: undefined as string | undefined,
    lastMessageId: undefined as string | undefined,
    lastDirection: undefined as 'incoming' | 'outgoing' | undefined,
    lastTextCharCount: undefined as number | undefined,
    lastObservedAt: undefined as string | undefined,
    lastSourceSignals: undefined as string[] | undefined,
    lastConfidence: undefined as number | undefined
  };
  const runtimeSignalSummary = {
    authState: undefined as string | undefined,
    conversationId: undefined as string | undefined,
    chatId: undefined as string | undefined,
    conversationTitle: undefined as string | undefined,
    inputSelector: undefined as string | undefined,
    inputKind: undefined as string | undefined,
    lastSignalType: undefined as string | undefined,
    lastOccurredAt: undefined as string | undefined,
    pageRuntimeArtifact: !!options.pageRuntimeSelection?.preparedArtifacts?.runtime
  };
  const outgoingSendSummary: TelegramOutgoingSendStateSummary = {
    status: 'unknown',
    bindCount: 0,
    prepareCount: 0,
    blockedCount: 0,
    failedCount: 0,
    replayCount: 0,
    echoMatchedCount: 0,
    pendingEchoCount: 0
  };
  const deletedMessages = new Set<string>();
  const seenMessagesWithAttachments = new Set<string>();

  function getDebugIdentity() {
    return {
      pluginId: options.pageRuntimeSelection?.plugin.pluginId ?? 'telegram-adapter',
      version: options.pageRuntimeSelection?.plugin.version,
      platform: 'telegram' as const,
      viewId: options.viewId,
      sessionId: options.accountId
    };
  }

  function markStage(stageId: RuntimeInjectionStageIdV1) {
    const stage = snapshot.stages.find((item) => item.stageId === stageId);
    if (!stage || stage.status === 'validated') {
      return;
    }
    stage.status = 'validated';
  }

  function refreshOverallStatus() {
    if (snapshot.stages.every((stage) => stage.status === 'validated')) {
      snapshot.status = 'validated';
      return;
    }

    if (snapshot.stages.some((stage) => stage.status === 'validated')) {
      snapshot.status = 'wired';
      return;
    }

    snapshot.status = 'planned';
  }

  function readMessageSourceSignals(message: TelegramObservedMessage) {
    return Array.isArray(message.sourceSignals)
      ? message.sourceSignals.filter((value): value is string => typeof value === 'string' && value.trim().length > 0)
      : undefined;
  }

  function hasObservedMessageAttachments(message: TelegramObservedMessage) {
    return Array.isArray(message.attachments) && message.attachments.length > 0;
  }

  async function publishMessageObservationSummary(force = false) {
    if (!force && messageObservationSummary.total > 0 && messageObservationSummary.total % 10 !== 0) {
      return;
    }

    await options.hostApi.debug.state({
      ...getDebugIdentity(),
      extra: {
        messageObservation: {
          ...messageObservationSummary
        }
      }
    });
  }

  async function publishRuntimeSignalSummary() {
    await options.hostApi.debug.state({
      ...getDebugIdentity(),
      extra: {
        runtimeSignals: {
          ...runtimeSignalSummary
        }
      }
    });
  }

  async function publishOutgoingSendSummary() {
    await options.hostApi.debug.state({
      ...getDebugIdentity(),
      extra: {
        outgoingSend: {
          ...outgoingSendSummary
        }
      }
    });
  }

  async function emitObservedMessage(message: TelegramObservedMessage) {
    const seenKey = `${message.conversationId}:${message.messageId}`;
    const isDeleted = message.deleted === true;
    const hasAttachments = hasObservedMessageAttachments(message);
    const isAttachmentEnrichment = !isDeleted && hasAttachments && seenMessages.has(seenKey) && !seenMessagesWithAttachments.has(seenKey);
    if (isDeleted && deletedMessages.has(seenKey)) {
      messageObservationSummary.duplicateCount += 1;
      await publishMessageObservationSummary(true);
      return;
    }
    if (!isDeleted && seenMessages.has(seenKey) && !isAttachmentEnrichment) {
      messageObservationSummary.duplicateCount += 1;
      await publishMessageObservationSummary(true);
      return;
    }

    if (isDeleted) {
      deletedMessages.add(seenKey);
    } else {
      seenMessages.add(seenKey);
      if (hasAttachments) {
        seenMessagesWithAttachments.add(seenKey);
      }
    }
    markStage('message_observer');
    messageObservationSummary.total += 1;
    if (isDeleted) {
      messageObservationSummary.deletedCount += 1;
    } else if (message.direction === 'outgoing') {
      messageObservationSummary.outgoingCount += 1;
    } else {
      messageObservationSummary.incomingCount += 1;
    }
    messageObservationSummary.lastConversationId = message.conversationId;
    messageObservationSummary.lastMessageId = message.messageId;
    messageObservationSummary.lastDirection = message.direction;
    messageObservationSummary.lastTextCharCount = message.text?.length ?? 0;
    messageObservationSummary.lastObservedAt = message.observedAt ?? new Date().toISOString();
    messageObservationSummary.lastSourceSignals = readMessageSourceSignals(message);
    messageObservationSummary.lastConfidence =
      typeof message.confidence === 'number' && Number.isFinite(message.confidence) ? message.confidence : undefined;
    const participantSnapshot = buildRiskParticipantSnapshot({
      platform: 'telegram',
      accountId: options.accountId,
      accountUid: lastAccountIdentityHints.accountUid,
      accountUsername: lastAccountIdentityHints.accountUsername,
      accountDisplayName: lastAccountIdentityHints.accountDisplayName,
      accountLabel: lastAccountIdentityHints.accountLabel,
      conversationId: message.conversationId,
      conversationPeerId: lastConversation.peerId,
      conversationKind: lastConversation.kind,
      conversationTitle: message.conversationTitle ?? lastConversation.title,
      customerId:
        lastConversation.kind === 'user' || lastConversation.kind === 'bot'
          ? lastConversation.peerId
          : message.conversationId,
      observedAt: message.observedAt ?? message.deletedAt ?? message.sentAt
    });

    const event: ConversationEventV1 = {
      eventId: buildTelegramMessageEventId(
        isDeleted ? 'deleted' : isAttachmentEnrichment ? 'attachments' : 'message',
        message,
        options.accountId
      ),
      conversationId: message.conversationId,
      platform: 'telegram',
      accountId: options.accountId,
      eventType: isDeleted ? 'message.deleted' : message.direction === 'outgoing' ? 'message.outgoing.sent' : 'message.incoming',
      direction: message.direction,
      messageId: message.messageId,
      clientMessageId: message.clientMessageId,
      accountIdentity: participantSnapshot.accountIdentity,
      customerIdentity: participantSnapshot.customerIdentity,
      conversationLabel: participantSnapshot.conversationLabel,
      seq: nextSeq++,
      occurredAt: message.deletedAt ?? message.sentAt,
      payload: {
        accountIdentity: participantSnapshot.accountIdentity,
        customerIdentity: participantSnapshot.customerIdentity,
        conversationLabel: participantSnapshot.conversationLabel,
        text: message.text,
        html: message.html,
        attachments: message.attachments,
        senderId: message.senderId,
        sentAt: message.sentAt,
        conversationTitle: message.conversationTitle ?? lastConversation.title,
        sourceText: message.sourceText,
        translatedText: message.translatedText,
        deliveredText: message.deliveredText,
        sourceLangDetected: message.sourceLangDetected ?? message.detectedSourceLang,
        detectedSourceLang: message.detectedSourceLang ?? message.sourceLangDetected,
        targetLang: message.targetLang,
        translatedTargetLang: message.targetLang,
        deliveredLang: message.deliveredLang ?? message.targetLang,
        translationId: message.translationId,
        translationStatus: message.translationStatus,
        deliveryStatus: message.deliveryStatus,
        deleted: isDeleted,
        isDeleted: isDeleted,
        deletedAt: message.deletedAt,
        eventType: isDeleted ? 'message.deleted' : undefined
      }
    };

    await options.hostApi.emitConversationEvent(event);
    void publishMessageObservationSummary(true).catch((error) => {
      void options.hostApi.log('warn', 'telegram message observation summary publish failed', {
        conversationId: message.conversationId,
        messageId: message.messageId,
        error: error instanceof Error ? error.message : String(error)
      });
    });

    if (!isDeleted && !isAttachmentEnrichment && message.direction === 'incoming' && message.text?.trim()) {
      const translationRequest = {
        requestId: buildTelegramTranslationRequestId(message, options.accountId),
        conversationId: message.conversationId,
        messageId: message.messageId,
        clientMessageId: message.clientMessageId,
        mode: 'translate_with_context',
        targetLang: 'zh-CN',
        text: message.text,
        contextMessages: [`会话：${message.conversationTitle ?? lastConversation.title}`, '渠道：Telegram']
      } satisfies TranslationRequestV1 & { messageId?: string; clientMessageId?: string };
      void options.hostApi.requestTranslation(translationRequest).catch((error) => {
        void options.hostApi.log('warn', 'telegram incoming translation request failed', {
          conversationId: message.conversationId,
          messageId: message.messageId,
          error: error instanceof Error ? error.message : String(error)
        });
      });
    }

    refreshOverallStatus();
  }

  async function publishTransportSummary(force = false) {
    if (!force && transportSummary.total > 0 && transportSummary.total % 10 !== 0) {
      return;
    }

    await options.hostApi.debug.state({
      ...getDebugIdentity(),
      extra: {
        transportTap: {
          ...transportSummary
        }
      }
    });
  }

  function mapDerivedAuthState(input: unknown): PluginAuthStateV1 | undefined {
    if (input === 'logged_in') {
      return 'logged_in';
    }
    if (input === 'logged_out' || input === 'qr_required') {
      return 'logged_out';
    }
    if (input === 'locked') {
      return 'expired';
    }
    return undefined;
  }

  function readStringRecordField(record: Record<string, unknown> | undefined, key: string) {
    const value = record?.[key];
    return typeof value === 'string' && value.trim() ? value.trim() : undefined;
  }

  function readTelegramAccountIdentityHints(fallbackAccountId: string, account?: TelegramAccountSnapshotV1) {
    const record = account && typeof account === 'object' ? (account as unknown as Record<string, unknown>) : undefined;
    return {
      accountId: readStringRecordField(record, 'accountId') ?? fallbackAccountId,
      accountUid: readStringRecordField(record, 'phone') ?? readStringRecordField(record, 'uid'),
      accountUsername: readStringRecordField(record, 'username'),
      accountDisplayName: readStringRecordField(record, 'displayName') ?? readStringRecordField(record, 'username'),
      accountLabel: readStringRecordField(record, 'displayName') ?? readStringRecordField(record, 'username'),
      avatarUrl: readStringRecordField(record, 'avatarUrl'),
      avatarSource: readStringRecordField(record, 'avatarSource'),
      avatarTrusted: record?.avatarTrusted === true
    };
  }

  async function upsertTelegramAccountIdentity(
    hostApi: PluginHostApiV1,
    fallbackAccountId: string,
    account?: TelegramAccountSnapshotV1
  ) {
    if (!account || typeof account !== 'object') {
      return;
    }
    const { accountId, accountUid, accountUsername, accountDisplayName, avatarUrl, avatarSource, avatarTrusted } =
      readTelegramAccountIdentityHints(fallbackAccountId, account);
    if (!accountUid && !accountUsername && !accountDisplayName && !avatarUrl) {
      return;
    }

    const raw: Record<string, unknown> = {
      source: 'telegram-auth-state',
      username: accountUsername,
      phone: accountUid,
      avatarSource,
      avatarTrusted,
      accountId
    };

    await hostApi.identity.upsert({
      platform: 'telegram',
      accountId,
      uid: accountUid,
      displayName: accountDisplayName,
      avatarUrl,
      fetchedAt: new Date().toISOString(),
      raw
    });
  }

  return {
    platform: 'telegram',
    additionalArguments: [
      '--kt4-runtime-platform=telegram',
      `--kt4-runtime-view=${options.viewId}`,
      `--kt4-runtime-account=${options.accountId}`
    ],
    fixtureHtml: buildFixtureHtml(options.viewId, options.accountId),
    buildInjectionScript() {
      const bridgeTarget = {
        platform: 'telegram' as const,
        viewId: options.viewId,
        accountId: options.accountId
      };
      if (options.pageRuntimeSelection?.preparedArtifacts?.runtime) {
        return buildTelegramArtifactInjectionScript(options.pageRuntimeSelection, bridgeTarget);
      }
      return buildTelegramFallbackInjectionScript(bridgeTarget);
    },
    async handleSignal(signal) {
      if (isTelegramOutgoingSendStateSignal(signal)) {
        if (signal.viewId !== options.viewId || signal.accountId !== options.accountId) {
          return;
        }
        Object.assign(outgoingSendSummary, signal.payload);
        await publishOutgoingSendSummary();
        refreshOverallStatus();
        return;
      }
      if (signal.platform !== 'telegram' || signal.viewId !== options.viewId || signal.accountId !== options.accountId) {
        return;
      }

      switch (signal.type) {
        case 'transport_signal':
          transportSummary.total += 1;
          transportSummary.byType[signal.payload.type] =
            (transportSummary.byType[signal.payload.type] ?? 0) + 1;
          transportSummary.lastType = signal.payload.type;
          transportSummary.lastOccurredAt = signal.payload.occurredAt;
          transportSummary.lastUrl =
            signal.payload.channel === 'transport' ? signal.payload.payload.url : undefined;
          markStage('transport_tap');
          if (signal.payload.channel === 'signal') {
            if (signal.payload.type === 'auth.signal') {
              const payload = signal.payload.payload.payload;
              const rawAuthState =
                payload && typeof payload === 'object'
                  ? readStringRecordField(payload as Record<string, unknown>, 'authState')
                  : undefined;
              const mappedAuthState = mapDerivedAuthState(
                rawAuthState
              );
              runtimeSignalSummary.authState = rawAuthState;
              runtimeSignalSummary.lastSignalType = signal.payload.type;
              runtimeSignalSummary.lastOccurredAt = signal.payload.occurredAt;
              if (mappedAuthState) {
                markStage('auth_detect');
                await options.hostApi.session.updateState({
                  authState: mappedAuthState,
                  accountId: options.accountId,
                  extra: {
                    transportSignalType: signal.payload.type,
                    confidence: signal.payload.payload.confidence,
                    sourceRuleIds: signal.payload.payload.sourceRuleIds,
                    sample:
                      payload && typeof payload === 'object'
                        ? (payload as Record<string, unknown>).sample
                        : undefined
                  }
                });
              }
              await publishRuntimeSignalSummary();
            }
            if (signal.payload.type === 'identity.signal') {
              const payload =
                signal.payload.payload.payload && typeof signal.payload.payload.payload === 'object'
                  ? (signal.payload.payload.payload as Record<string, unknown>)
                  : undefined;
              if (payload) {
                lastAccountIdentityHints = {
                  accountUid: readStringRecordField(payload, 'uid'),
                  accountUsername: readStringRecordField(payload, 'username'),
                  accountDisplayName: readStringRecordField(payload, 'displayName'),
                  accountLabel: readStringRecordField(payload, 'displayName') ?? readStringRecordField(payload, 'username')
                };
                await options.hostApi.identity.upsert({
                  platform: 'telegram',
                  accountId: readStringRecordField(payload, 'accountId') ?? options.accountId,
                  uid: readStringRecordField(payload, 'uid'),
                  displayName: readStringRecordField(payload, 'displayName'),
                  avatarUrl: readStringRecordField(payload, 'avatarUrl'),
                  fetchedAt: new Date().toISOString(),
                  raw: {
                    source: 'transport-signal',
                    confidence: signal.payload.payload.confidence,
                    sourceRuleIds: signal.payload.payload.sourceRuleIds,
                    username: readStringRecordField(payload, 'username'),
                    phone: readStringRecordField(payload, 'phone')
                  }
                });
              }
            }
          }
          if (signal.payload.type === 'transport.error') {
            await options.hostApi.log('warn', '[telegram-runtime] transport tap error observed', {
              payload: signal.payload
            });
            await publishTransportSummary(true);
          } else {
            await publishTransportSummary(false);
          }
          break;
        case 'auth_state':
          markStage('auth_detect');
          runtimeSignalSummary.authState = readStringRecordField(signal.payload as Record<string, unknown>, 'authState');
          runtimeSignalSummary.lastSignalType = signal.type;
          runtimeSignalSummary.lastOccurredAt = signal.occurredAt;
          lastAccountIdentityHints = readTelegramAccountIdentityHints(options.accountId, signal.payload.account);
          if (signal.payload.authState === 'logged_in') {
            await upsertTelegramAccountIdentity(options.hostApi, options.accountId, signal.payload.account);
          }
          await publishRuntimeSignalSummary();
          break;
        case 'session_snapshot':
          lastConversation = signal.payload;
          markStage('session_detect');
          runtimeSignalSummary.conversationId = signal.payload.conversationId;
          runtimeSignalSummary.chatId = signal.payload.peerId;
          runtimeSignalSummary.conversationTitle = signal.payload.title;
          runtimeSignalSummary.lastSignalType = signal.type;
          runtimeSignalSummary.lastOccurredAt = signal.occurredAt;
          await options.hostApi.session.updateState({
            accountId: options.accountId,
            conversationId: signal.payload.conversationId,
            activeConversationId: signal.payload.conversationId,
            extra: {
              sessionSignalType: 'session_snapshot',
              peerId: signal.payload.peerId,
              title: signal.payload.title,
              avatarUrl: typeof signal.payload.avatarUrl === 'string' ? signal.payload.avatarUrl : undefined,
              avatarInitials:
                typeof signal.payload.avatarInitials === 'string' ? signal.payload.avatarInitials : undefined,
              avatarColor: typeof signal.payload.avatarColor === 'string' ? signal.payload.avatarColor : undefined,
              firstVisibleMessageDate:
                typeof signal.payload.firstVisibleMessageDate === 'string'
                  ? signal.payload.firstVisibleMessageDate
                  : undefined,
              kind: signal.payload.kind,
              unreadCount: signal.payload.unreadCount,
              pinned: signal.payload.pinned,
              confidence: signal.payload.confidence,
              sourceSignals: Array.isArray(signal.payload.sourceSignals)
                ? signal.payload.sourceSignals.filter(
                    (value): value is string => typeof value === 'string'
                  )
                : undefined
            }
          });
          await options.hostApi.debug.state({
            pluginId: options.pageRuntimeSelection?.plugin.pluginId ?? 'telegram-adapter',
            platform: 'telegram',
            version: options.pageRuntimeSelection?.plugin.version,
            viewId: options.viewId,
            sessionId: options.accountId,
            extra: {
              lastConversation: signal.payload
            }
          });
          await publishRuntimeSignalSummary();
          break;
        case 'account_unread': {
          runtimeSignalSummary.lastSignalType = signal.type;
          runtimeSignalSummary.lastOccurredAt = signal.occurredAt;
          Object.assign(runtimeSignalSummary, {
            accountUnreadCount: signal.payload.unreadCount
          });
          await options.hostApi.session.updateState({
            accountId: options.accountId,
            unreadCount: signal.payload.unreadCount,
            extra: {
              accountSignalType: 'account_unread',
              source: signal.payload.source,
              confidence: signal.payload.confidence,
              sourceSignals: Array.isArray(signal.payload.sourceSignals)
                ? signal.payload.sourceSignals.filter(
                    (value): value is string => typeof value === 'string'
                  )
                : undefined
            }
          });
          await publishRuntimeSignalSummary();
          break;
        }
        case 'input_ready':
          markStage('input_runtime');
          runtimeSignalSummary.inputSelector = signal.payload.selector;
          runtimeSignalSummary.inputKind = signal.payload.inputKind;
          runtimeSignalSummary.lastSignalType = signal.type;
          runtimeSignalSummary.lastOccurredAt = signal.occurredAt;
          await options.hostApi.session.updateState({
            accountId: options.accountId,
            isReady: true,
            extra: {
              inputSignalType: 'input_ready',
              selector: signal.payload.selector,
              inputKind: signal.payload.inputKind,
              confidence: signal.payload.confidence,
              sourceSignals: Array.isArray(signal.payload.sourceSignals)
                ? signal.payload.sourceSignals.filter(
                    (value): value is string => typeof value === 'string'
                  )
                : undefined
            }
          });
          await options.hostApi.debug.state({
            pluginId: options.pageRuntimeSelection?.plugin.pluginId ?? 'telegram-adapter',
            platform: 'telegram',
            version: options.pageRuntimeSelection?.plugin.version,
            viewId: options.viewId,
            sessionId: options.accountId,
            extra: {
              inputReady: signal.payload
            }
          });
          await publishRuntimeSignalSummary();
          break;
        case 'message_observed':
          await emitObservedMessage(signal.payload);
          break;
        case 'checkpoint':
          markStage('checkpoint');
          break;
        default:
          break;
      }

      refreshOverallStatus();
    },
    async handleLog(signal) {
      if (signal.platform !== 'telegram' || signal.viewId !== options.viewId || signal.accountId !== options.accountId) {
        return;
      }

      await options.hostApi.log(signal.level, `[telegram-runtime] ${signal.message}`, signal.extra);
    },
    async handleSendGateRequest(request) {
      if (request.platform !== 'telegram' || request.viewId !== options.viewId || request.accountId !== options.accountId) {
        return {
          allowed: false,
          mode: 'strict',
          reasonCode: 'runtime_target_mismatch',
          message: 'runtime target mismatch'
        };
      }

      markStage('send_gate');
      refreshOverallStatus();
      const participantSnapshot = buildRiskParticipantSnapshot({
        platform: 'telegram',
        accountId: options.accountId,
        accountUid: lastAccountIdentityHints.accountUid,
        accountUsername: lastAccountIdentityHints.accountUsername,
        accountDisplayName: lastAccountIdentityHints.accountDisplayName,
        accountLabel: lastAccountIdentityHints.accountLabel,
        conversationId: request.conversationId,
        conversationPeerId: lastConversation.peerId,
        conversationKind: lastConversation.kind,
        conversationTitle: lastConversation.title,
        customerId:
          lastConversation.kind === 'user' || lastConversation.kind === 'bot'
            ? lastConversation.peerId
            : request.conversationId,
        observedAt: request.occurredAt
      });

      return options.hostApi.requestSendGate({
        eventId: `telegram-runtime:draft:${request.clientMessageId ?? Date.now()}`,
        conversationId: request.conversationId,
        platform: 'telegram',
        accountId: options.accountId,
        eventType: 'message.outgoing.draft',
        direction: 'outgoing',
        clientMessageId: request.clientMessageId,
        accountIdentity: participantSnapshot.accountIdentity,
        customerIdentity: participantSnapshot.customerIdentity,
        conversationLabel: participantSnapshot.conversationLabel,
        seq: nextSeq++,
        occurredAt: request.occurredAt,
        payload: {
          accountIdentity: participantSnapshot.accountIdentity,
          customerIdentity: participantSnapshot.customerIdentity,
          conversationLabel: participantSnapshot.conversationLabel,
          text: request.text,
          conversationTitle: lastConversation.title,
          replyToMessageId: request.replyToMessageId,
          translationStatus: 'pending'
        }
      });
    },
    async handleOutgoingPrepareRequest(request) {
      if (request.platform !== 'telegram' || request.viewId !== options.viewId || request.accountId !== options.accountId) {
        return {
          allowed: false,
          mode: 'strict',
          clientMessageId: request.clientMessageId,
          sourceText: request.sourceText,
          requestedSourceLang: request.requestedSourceLang,
          targetLang: request.targetLang,
          provider: request.provider,
          reasonCode: 'runtime_target_mismatch',
          message: 'runtime target mismatch'
        };
      }

      markStage('send_gate');
      refreshOverallStatus();

      return options.hostApi.prepareOutgoing(request);
    },
    snapshot() {
      return cloneSnapshot(snapshot);
    }
  };
}
