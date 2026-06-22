import { createHash } from 'node:crypto';
import type {
  ConversationEventV1,
  PlatformRuntimeInjectionSnapshotV1,
  PluginExecutionContextV1,
  PluginAuthStateV1,
  PluginHostApiV1,
  ResolvedPluginV1,
  RuntimeBridgeLogSignalV1,
  RuntimeInjectionSignalV1,
  RuntimeInjectionStageIdV1,
  RuntimeOutgoingPrepareRequestV1,
  RuntimeOutgoingPrepareResultV1,
  RuntimeSendGateRequestV1,
  RuntimeSendGateResultV1,
  TranslationRequestV1,
  WhatsAppAccountSnapshotV1,
  WhatsAppConversationSnapshotV1,
  WhatsAppMessageSnapshotV1
} from '@kt4/contracts';
import type { PluginLoadSource, PluginPreparedArtifacts } from '@kt4/plugin-host';
import { buildRiskParticipantSnapshot } from './risk-participant-identity';
import { buildSocialQuickToolbarInjectionScript } from './social-quick-toolbar-injection';

const WHATSAPP_RUNTIME_OBSERVED_MESSAGE_DEDUPE_MAX_ENTRIES = 1800;
const WHATSAPP_RUNTIME_DELETED_MESSAGE_DEDUPE_MAX_ENTRIES = 600;
const WHATSAPP_RUNTIME_SAFE_ID_HASH_LENGTH = 24;
const WHATSAPP_RUNTIME_SAFE_ID_PATTERN = /^[A-Za-z0-9._:@-]{1,120}$/;

function isSafeWhatsAppRuntimeIdSegment(value: string) {
  return WHATSAPP_RUNTIME_SAFE_ID_PATTERN.test(value);
}

function hashWhatsAppRuntimeId(parts: unknown[]) {
  return createHash('sha256')
    .update(JSON.stringify(parts), 'utf8')
    .digest('hex')
    .slice(0, WHATSAPP_RUNTIME_SAFE_ID_HASH_LENGTH);
}

function buildWhatsAppRuntimeSafeId(prefix: string, unsafeId: string, parts: unknown[]) {
  const normalizedId = unsafeId.trim();
  if (normalizedId && isSafeWhatsAppRuntimeIdSegment(normalizedId)) {
    return `${prefix}:${normalizedId}`;
  }
  return `${prefix}:h${hashWhatsAppRuntimeId(parts)}`;
}

function buildWhatsAppMessageEventId(kind: 'message' | 'deleted', message: WhatsAppMessageSnapshotV1, accountId: string) {
  const prefix = kind === 'deleted' ? 'whatsapp-runtime:deleted' : 'whatsapp-runtime';
  return buildWhatsAppRuntimeSafeId(prefix, message.messageId, [
    'whatsapp-message-event',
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

function buildWhatsAppTranslationRequestId(message: WhatsAppMessageSnapshotV1, accountId: string) {
  return buildWhatsAppRuntimeSafeId('whatsapp-runtime:translation', message.messageId, [
    'whatsapp-translation-request',
    accountId,
    message.conversationId,
    message.messageId,
    message.direction,
    message.sentAt,
    message.text
  ]);
}

interface WhatsAppRuntimeInjectionControllerOptions {
  accountId: string;
  viewId: string;
  hostApi: PluginHostApiV1;
  pageRuntimeSelection?: WhatsAppPageRuntimeSelection;
}

export interface WhatsAppPageRuntimeSelection {
  plugin: ResolvedPluginV1;
  source: PluginLoadSource;
  preparedArtifacts?: PluginPreparedArtifacts;
  context: PluginExecutionContextV1;
}

interface WhatsAppObservedMessage extends WhatsAppMessageSnapshotV1 {
  conversationTitle?: string;
  sourceText?: string;
  translatedText?: string;
  deliveredText?: string;
  detectedSourceLang?: string;
  targetLang?: string;
  deliveredLang?: string;
  translationId?: string;
  translationStatus?: string;
  deliveryStatus?: string;
}

interface WhatsAppOutgoingSendStateSummary {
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
  lastPendingEchoAt?: string;
  lastPendingEchoClientMessageId?: string;
  lastEchoMatchedAt?: string;
  lastEchoClientMessageId?: string;
  lastEchoMessageId?: string;
  lastEchoConversationId?: string;
  lastEchoTextCharCount?: number;
  lastErrorMessage?: string;
}

interface WhatsAppOutgoingSendStateSignal {
  platform: 'whatsapp';
  viewId: string;
  accountId: string;
  occurredAt: string;
  type: 'outgoing_send_state';
  payload: WhatsAppOutgoingSendStateSummary;
}

export interface WhatsAppRuntimeInjectionController {
  platform: 'whatsapp';
  additionalArguments: string[];
  fixtureHtml: string;
  buildInjectionScript(): string;
  handleSignal(signal: RuntimeInjectionSignalV1 | WhatsAppOutgoingSendStateSignal): Promise<void>;
  handleLog(signal: RuntimeBridgeLogSignalV1): Promise<void>;
  handleSendGateRequest(request: RuntimeSendGateRequestV1): Promise<RuntimeSendGateResultV1>;
  handleOutgoingPrepareRequest(request: RuntimeOutgoingPrepareRequestV1): Promise<RuntimeOutgoingPrepareResultV1>;
  snapshot(): PlatformRuntimeInjectionSnapshotV1;
}

function isWhatsAppSignal(
  signal: RuntimeInjectionSignalV1 | WhatsAppOutgoingSendStateSignal
): signal is Extract<RuntimeInjectionSignalV1, { platform: 'whatsapp' }> {
  return signal.platform === 'whatsapp';
}

function isWhatsAppOutgoingSendStateSignal(signal: unknown): signal is WhatsAppOutgoingSendStateSignal {
  if (!signal || typeof signal !== 'object') {
    return false;
  }
  const candidate = signal as Record<string, unknown>;
  return (
    candidate.platform === 'whatsapp' &&
    candidate.type === 'outgoing_send_state' &&
    typeof candidate.viewId === 'string' &&
    typeof candidate.accountId === 'string' &&
    typeof candidate.occurredAt === 'string' &&
    candidate.payload !== null &&
    typeof candidate.payload === 'object'
  );
}

function mapWhatsAppAuthState(input: unknown): PluginAuthStateV1 | undefined {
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
  if (typeof value !== 'string' || !value.trim()) {
    return undefined;
  }
  const text = value.trim();
  if (isJsonObjectLikeWhatsAppIdentityText(text)) {
    return undefined;
  }
  return text;
}

function isJsonObjectLikeWhatsAppIdentityText(value: string) {
  const text = value.trim();
  if (!/^[{\[]/.test(text)) {
    return false;
  }
  try {
    const parsed = JSON.parse(text);
    return !!parsed && typeof parsed === 'object';
  } catch {
    return false;
  }
}

function readNumberRecordField(record: Record<string, unknown> | undefined, key: string) {
  const value = record?.[key];
  return typeof value === 'number' && Number.isFinite(value) ? Math.max(0, Math.floor(value)) : undefined;
}

function readWhatsAppAccountIdentityHints(fallbackAccountId: string, account?: WhatsAppAccountSnapshotV1) {
  const record = account && typeof account === 'object' ? (account as unknown as Record<string, unknown>) : undefined;
  return {
    accountId: readStringRecordField(record, 'accountId') ?? fallbackAccountId,
    accountUid: readStringRecordField(record, 'phone') ?? readStringRecordField(record, 'uid'),
    accountDisplayName: readStringRecordField(record, 'displayName') ?? readStringRecordField(record, 'businessName'),
    accountLabel: readStringRecordField(record, 'displayName') ?? readStringRecordField(record, 'businessName'),
    businessName: readStringRecordField(record, 'businessName'),
    avatarUrl: readStringRecordField(record, 'avatarUrl'),
    avatarAssetId: readStringRecordField(record, 'avatarAssetId'),
    avatarSha256: readStringRecordField(record, 'avatarSha256'),
    avatarUploadedAt: readStringRecordField(record, 'avatarUploadedAt'),
    avatarSource: readStringRecordField(record, 'avatarSource'),
    avatarTrusted: record?.avatarTrusted === true
  };
}

async function upsertWhatsAppAccountIdentity(
  hostApi: PluginHostApiV1,
  fallbackAccountId: string,
  account?: WhatsAppAccountSnapshotV1
) {
  if (!account || typeof account !== 'object') {
    return;
  }
  const { accountId, accountUid: phone, accountDisplayName: displayName, businessName, avatarUrl, avatarAssetId, avatarSha256, avatarUploadedAt, avatarSource, avatarTrusted } =
    readWhatsAppAccountIdentityHints(fallbackAccountId, account);
  if (!phone && !displayName && !businessName && !avatarUrl && !avatarAssetId) {
    return;
  }

  const raw: Record<string, unknown> = {
    source: 'whatsapp-auth-state',
    phone,
    businessName,
    avatarUrl,
    accountId
  };
  if (avatarAssetId) {
    raw.avatarAssetId = avatarAssetId;
  }
  if (avatarSha256) {
    raw.avatarSha256 = avatarSha256;
  }
  if (avatarUploadedAt) {
    raw.avatarUploadedAt = avatarUploadedAt;
  }
  if (avatarSource) {
    raw.avatarSource = avatarSource;
  }
  if (avatarTrusted) {
    raw.avatarTrusted = true;
  }

  const identitySnapshot = {
    platform: 'whatsapp',
    accountId,
    uid: phone,
    displayName,
    avatarUrl,
    fetchedAt: new Date().toISOString(),
    raw
  } as Parameters<PluginHostApiV1['identity']['upsert']>[0] & {
    avatarAssetId?: string;
    avatarSha256?: string;
    avatarUploadedAt?: string;
  };
  if (avatarAssetId) {
    identitySnapshot.avatarAssetId = avatarAssetId;
  }
  if (avatarSha256) {
    identitySnapshot.avatarSha256 = avatarSha256;
  }
  if (avatarUploadedAt) {
    identitySnapshot.avatarUploadedAt = avatarUploadedAt;
  }
  await hostApi.identity.upsert(identitySnapshot);
}

function createBaseSnapshot(): PlatformRuntimeInjectionSnapshotV1 {
  return {
    platform: 'whatsapp',
    status: 'wired',
    source: 'native-design',
    stages: [
      {
        stageId: 'auth_detect',
        status: 'wired',
        selectorHints: ['[data-role="auth-state"]'],
        hostSeams: ['runtime bridge signal: auth_state'],
        legacyAnchors: ['WhatsAppKT-Alpha/script.js:initLoginQrSync', 'WhatsAppKT-Alpha/script.js:logined'],
        notes: ['不迁移旧 WhatsApp 脚本，只保留行为锚点；当前由新 bridge 上报码态/登录态。']
      },
      {
        stageId: 'session_detect',
        status: 'wired',
        selectorHints: ['[data-role="conversation"]'],
        hostSeams: ['runtime bridge signal: session_snapshot'],
        legacyAnchors: ['WhatsAppKT-Alpha/script.js:getCurrSession', 'WhatsAppKT-Alpha/script.js:watchCurrSession'],
        notes: ['当前只要求最小会话快照，不接 moduleRaid/WWebJS 高级对象。']
      },
      {
        stageId: 'input_runtime',
        status: 'wired',
        selectorHints: ['[data-role="composer"]'],
        hostSeams: ['runtime bridge signal: input_ready'],
        legacyAnchors: ['WhatsAppKT-Alpha/script.js:onOpenRight', 'WhatsAppKT-Alpha/script.js:listenInputEvents'],
        notes: ['使用 contenteditable fixture 验证输入 seam，不搬旧 UI 工具条。']
      },
      {
        stageId: 'send_gate',
        status: 'wired',
        selectorHints: ['[data-role="send"]'],
        hostSeams: ['runtime bridge request: send gate'],
        legacyAnchors: ['WhatsAppKT-Alpha/script.js:isSendButton', 'WhatsAppKT-Alpha/script.js:onOpenRight send intercept'],
        notes: ['发送前统一转成 outgoing draft，经宿主 send gate 决定放行或阻断。']
      },
      {
        stageId: 'message_observer',
        status: 'wired',
        selectorHints: ['[data-role="messages"] [data-message-id]'],
        hostSeams: ['runtime bridge signal: message_observed'],
        legacyAnchors: ['WhatsAppKT-Alpha/script.js:watchMsg.observe', 'WhatsAppKT-Alpha/script.js:getMsgs'],
        notes: ['第一阶段只观察基础文本消息。']
      },
      {
        stageId: 'checkpoint',
        status: 'wired',
        hostSeams: ['runtime bridge signal: checkpoint'],
        legacyAnchors: ['WhatsAppKT-Alpha/script.js:getMsgs lastMsgId'],
        notes: ['checkpoint/dedupe 统一交给 conversation pipeline。']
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
    <title>KT4 WhatsApp Runtime Fixture</title>
    <style>
      body { font-family: sans-serif; margin: 0; padding: 16px; background: #0f172a; color: #e2e8f0; }
      #whatsapp-runtime { display: grid; gap: 12px; }
      [data-role="conversation"] { font-weight: 700; }
      [data-role="messages"] { min-height: 120px; padding: 12px; background: rgba(255,255,255,0.06); border-radius: 10px; display: grid; gap: 8px; }
      [data-message-id] { padding: 8px 10px; border-radius: 8px; background: rgba(34,197,94,0.18); max-width: 80%; }
      [data-message-id][data-direction="outgoing"] { justify-self: end; background: rgba(14,165,233,0.18); }
      [data-role="composer-shell"] { display: grid; grid-template-columns: 1fr auto; gap: 8px; align-items: end; }
      [data-role="composer"] { min-height: 72px; padding: 10px; background: rgba(255,255,255,0.08); border-radius: 10px; outline: none; white-space: pre-wrap; }
      [data-role="send"] { padding: 8px 16px; }
      [data-role="status"] { font-size: 12px; color: #94a3b8; }
    </style>
  </head>
  <body>
    <main id="whatsapp-runtime">
      <div data-role="auth-state" data-state="logged_in" data-account-id="${accountId}" data-display-name="WhatsApp Fixture" data-phone="+8613800138000"></div>
      <section
        data-role="conversation"
        data-conversation-id="whatsapp-fixture-conversation"
        data-chat-id="whatsapp-fixture-chat"
        data-title="WhatsApp Fixture Conversation"
        data-kind="user"
      >
        WhatsApp Fixture Conversation
      </section>
      <section data-role="messages">
        <div
          data-message-id="whatsapp-fixture-seed-1"
          data-direction="incoming"
          data-sender-id="whatsapp-fixture-peer"
          data-sent-at="2026-03-23T00:10:00.000Z"
        >
          WhatsApp runtime injection bootstrapped.
        </div>
      </section>
      <div data-role="composer-shell">
        <div data-role="composer" contenteditable="true" spellcheck="false"></div>
        <button data-role="send" type="button">Send</button>
      </div>
      <div data-role="status">Runtime fixture for ${viewId}</div>
    </main>
  </body>
</html>`;
}

function buildWhatsAppFixtureBootstrapBody(embeddedTargetJson = 'null') {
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
    void bridge.log('error', 'whatsapp runtime injection fixture missing required nodes');
    return;
  }

  const observed = new Set();
  let checkpointSeq = 1;

  const now = () => new Date().toISOString();

  async function emit(type, payload) {
    await bridge.emit(type, payload);
  }

  async function observeMessageNode(node) {
    const messageId = node.dataset.messageId;
    if (!messageId || observed.has(messageId)) {
      return;
    }

    observed.add(messageId);
    const payload = {
      conversationId: conversation.dataset.conversationId || 'whatsapp-fixture-conversation',
      messageId,
      clientMessageId: node.dataset.clientMessageId || undefined,
      senderId: node.dataset.senderId || undefined,
      direction: node.dataset.direction || 'incoming',
      text: (node.textContent || '').trim(),
      html: node.innerHTML,
      sentAt: node.dataset.sentAt || now(),
      conversationTitle: conversation.dataset.title || 'WhatsApp Fixture Conversation'
    };

    await emit('message_observed', payload);
    await emit('checkpoint', {
      conversationId: payload.conversationId,
      messageId: payload.messageId,
      clientMessageId: payload.clientMessageId,
      seq: checkpointSeq++
    });
  }

  function appendOutgoingMessage(text, clientMessageId) {
    const node = document.createElement('div');
    node.dataset.messageId = 'whatsapp-runtime-outgoing-' + Date.now();
    node.dataset.clientMessageId = clientMessageId;
    node.dataset.direction = 'outgoing';
    node.dataset.senderId = bridge.target.accountId;
    node.dataset.sentAt = now();
    node.textContent = text;
    messages.appendChild(node);
  }

  async function trySendDraft() {
    const text = (composer.textContent || '').trim();
    if (!text) {
      return;
    }

    const clientMessageId = 'whatsapp-runtime-client-' + Date.now();
    if (typeof bridge.prepareOutgoing !== 'function') {
      status.textContent = 'Send blocked: outgoing prepare unavailable';
      await bridge.log('warn', 'whatsapp outgoing prepare unavailable for outgoing draft');
      return;
    }

    let prepareResult;
    try {
      prepareResult = await bridge.prepareOutgoing({
        conversationId: conversation.dataset.conversationId || 'whatsapp-fixture-conversation',
        sourceText: text,
        sourceMode: 'auto',
        clientMessageId
      });
    } catch (error) {
      status.textContent = 'Send blocked: outgoing prepare failed';
      await bridge.log('error', 'whatsapp outgoing prepare failed; draft blocked', {
        error: error instanceof Error ? error.message : String(error)
      });
      return;
    }

    const sendText = String(prepareResult && prepareResult.sendText ? prepareResult.sendText : '').trim();
    if (!prepareResult || !prepareResult.allowed || !sendText) {
      status.textContent = 'Send blocked: ' + (
        (prepareResult && (prepareResult.reasonCode || prepareResult.message)) || 'blocked'
      );
      await bridge.log('warn', 'whatsapp outgoing prepare blocked outgoing draft', {
        reasonCode: prepareResult && prepareResult.reasonCode,
        message: prepareResult && prepareResult.message,
        translationId: prepareResult && prepareResult.translationId
      });
      return;
    }

    appendOutgoingMessage(sendText, clientMessageId);
    composer.textContent = '';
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
      displayName: 'WhatsApp Fixture',
      phone: '+8613800138000'
    }
  });

  void emit('session_snapshot', {
    conversationId: conversation.dataset.conversationId || 'whatsapp-fixture-conversation',
    chatId: conversation.dataset.chatId || 'whatsapp-fixture-chat',
    title: conversation.dataset.title || 'WhatsApp Fixture Conversation',
    kind: conversation.dataset.kind || 'user'
  });

  void emit('input_ready', {
    selector: '[data-role="composer"]',
    inputKind: 'contenteditable'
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
    if (!(composer.textContent || '').trim()) {
      composer.textContent = 'whatsapp runtime send gate probe';
      void trySendDraft();
    }
  }, 120);

  void bridge.log('info', 'whatsapp runtime injection bootstrapped', {
    viewId: bridge.target.viewId,
    accountId: bridge.target.accountId
  });`;
}

function buildWhatsAppFallbackInjectionScript(target: {
  platform: 'whatsapp';
  viewId: string;
  accountId: string;
}) {
  return appendCustomerPortraitToolbarInjectionScript(`(() => {${buildWhatsAppFixtureBootstrapBody(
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

function buildWhatsAppQuotePanelAlignmentInjectionScript() {
  return `(() => {
  if (window.__kt4WhatsAppQuotePanelAlignmentInstalled) {
    return;
  }
  window.__kt4WhatsAppQuotePanelAlignmentInstalled = true;
  const styleId = 'kt4-whatsapp-quote-panel-alignment-style';
  const markerAttribute = 'data-kt4-whatsapp-quote-wrapper-align';
  const previewAvoidanceAttribute = 'data-kt4-whatsapp-quote-preview-avoidance';
  let alignRaf = 0;
  let scopedObserver = null;
  let scopedObserverRoot = null;
  let bootstrapObserver = null;
  let bootstrapObserverTimer = 0;

  const ensureStyle = () => {
    if (document.getElementById(styleId)) {
      return;
    }
    const style = document.createElement('style');
    style.id = styleId;
    style.textContent = [
      '[data-kt4-whatsapp-quote-wrapper-align="true"] {',
      '  margin-right: 0 !important;',
      '  box-sizing: border-box !important;',
      '  overflow: hidden !important;',
      '}',
      '[data-kt4-whatsapp-quote-wrapper-align="true"] > *,',
      '[data-kt4-whatsapp-quote-wrapper-align="true"] [aria-label="引用的消息"],',
      '[data-kt4-whatsapp-quote-wrapper-align="true"] [aria-label*="quoted" i] {',
      '  max-width: 100% !important;',
      '  min-width: 0 !important;',
      '  box-sizing: border-box !important;',
      '}',
      '[data-kt4-whatsapp-quote-wrapper-align="true"] [data-testid="quoted-message"] {',
      '  flex: 1 1 auto !important;',
      '  width: auto !important;',
      '  max-width: calc(100% - var(--kt4-whatsapp-quote-close-reserve, 64px)) !important;',
      '  min-width: 0 !important;',
      '  box-sizing: border-box !important;',
      '}',
      '#main footer[data-kt4-whatsapp-quote-preview-avoidance="active"],',
      'footer[data-kt4-whatsapp-quote-preview-avoidance="active"] {',
      '  margin-top: var(--kt4-whatsapp-quote-preview-reserved, 156px) !important;',
      '  overflow: visible !important;',
      '}',
      '.kt4-actions.kt4-whatsapp-translation-preview-shell[data-kt4-whatsapp-quote-preview-avoidance="active"] {',
      '  position: absolute !important;',
      '  left: var(--kt4-whatsapp-quote-preview-left, 44px) !important;',
      '  right: auto !important;',
      '  top: var(--kt4-whatsapp-quote-preview-top, -120px) !important;',
      '  width: var(--kt4-whatsapp-quote-preview-width, calc(100% - 88px)) !important;',
      '  z-index: 4 !important;',
      '  pointer-events: auto !important;',
      '}',
      '.kt4-actions.kt4-whatsapp-translation-preview-shell[data-kt4-whatsapp-quote-preview-avoidance="active"] .kt4-whatsapp-translation-preview-toolbar {',
      '  left: 0 !important;',
      '  right: 0 !important;',
      '  top: -30px !important;',
      '  max-width: 100% !important;',
      '  justify-content: flex-end !important;',
      '}',
      '.kt4-actions.kt4-whatsapp-translation-preview-shell[data-kt4-whatsapp-quote-preview-avoidance="active"] .kt4-whatsapp-translation-preview-panel {',
      '  border-radius: 14px 14px 0 0 !important;',
      '}',
      'body[data-kt4-whatsapp-quote-preview-avoidance="active"] .kt4-social-quick-toolbar-root {',
      '  transform: translateX(48px) !important;',
      '  opacity: 0 !important;',
      '  pointer-events: none !important;',
      '}'
    ].join('\\n');
    (document.head || document.documentElement).appendChild(style);
  };

  const getRectSnapshot = (node) => {
    if (!(node instanceof HTMLElement)) {
      return null;
    }
    const rect = node.getBoundingClientRect();
    return {
      left: Math.round(rect.left),
      top: Math.round(rect.top),
      right: Math.round(rect.right),
      bottom: Math.round(rect.bottom),
      width: Math.round(rect.width),
      height: Math.round(rect.height)
    };
  };

  const findFooter = () => {
    const footer = document.querySelector('#main footer') || document.querySelector('footer');
    return footer instanceof HTMLElement ? footer : null;
  };

  const findPopupPanel = (footer) => {
    if (!(footer instanceof HTMLElement)) {
      return null;
    }
    const popupPanel = footer.querySelector('[data-testid="popup_panel"]');
    return popupPanel instanceof HTMLElement ? popupPanel : null;
  };

  const clearAlignedNodes = (activeNode, scope) => {
    const root = scope && typeof scope.querySelectorAll === 'function' ? scope : document;
    root.querySelectorAll('[' + markerAttribute + '="true"]').forEach((node) => {
      if (!(node instanceof HTMLElement) || node === activeNode) {
        return;
      }
      node.removeAttribute(markerAttribute);
      node.style.removeProperty('margin-right');
      node.style.removeProperty('--kt4-whatsapp-quote-close-reserve');
    });
  };

  const disconnectBootstrapObserver = () => {
    if (bootstrapObserver) {
      bootstrapObserver.disconnect();
      bootstrapObserver = null;
    }
    if (bootstrapObserverTimer) {
      window.clearTimeout(bootstrapObserverTimer);
      bootstrapObserverTimer = 0;
    }
  };

  const ensureScopedObserver = (footer) => {
    if (!(footer instanceof HTMLElement)) {
      return false;
    }
    if (scopedObserver && scopedObserverRoot === footer && document.contains(footer)) {
      return true;
    }
    if (scopedObserver) {
      scopedObserver.disconnect();
    }
    scopedObserverRoot = footer;
    scopedObserver = new MutationObserver((records) => {
      const relevant = records.some((record) => {
        if (record.type === 'attributes') {
          const target = record.target;
          return target instanceof HTMLElement &&
            footer.contains(target) &&
            !!target.closest('footer, [data-testid="popup_panel"], .kt4-whatsapp-translation-preview-shell');
        }
        return true;
      });
      if (relevant) {
        scheduleQuotePanelAlignment();
      }
    });
    scopedObserver.observe(footer, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['class', 'data-testid', 'aria-label', 'hidden']
    });
    return true;
  };

  const ensureBootstrapObserver = () => {
    const footer = findFooter();
    if (ensureScopedObserver(footer)) {
      disconnectBootstrapObserver();
      return true;
    }
    if (bootstrapObserver || !(document.body instanceof HTMLElement)) {
      return false;
    }
    bootstrapObserver = new MutationObserver(() => {
      const nextFooter = findFooter();
      if (ensureScopedObserver(nextFooter)) {
        disconnectBootstrapObserver();
        scheduleQuotePanelAlignment();
      }
    });
    bootstrapObserver.observe(document.body, {
      childList: true,
      subtree: true
    });
    bootstrapObserverTimer = window.setTimeout(disconnectBootstrapObserver, 30000);
    return false;
  };

  const clearPreviewAvoidance = (footer, shell) => {
    if (footer instanceof HTMLElement) {
      footer.removeAttribute(previewAvoidanceAttribute);
      footer.style.removeProperty('--kt4-whatsapp-quote-preview-reserved');
    }
    if (shell instanceof HTMLElement) {
      shell.removeAttribute(previewAvoidanceAttribute);
      shell.style.removeProperty('--kt4-whatsapp-quote-preview-left');
      shell.style.removeProperty('--kt4-whatsapp-quote-preview-top');
      shell.style.removeProperty('--kt4-whatsapp-quote-preview-width');
    }
    if (document.body) {
      delete document.body.dataset.kt4WhatsappQuotePreviewAvoidance;
    }
  };

  const findQuoteAlignmentAnchor = (footer) => {
    const popupPanel = findPopupPanel(footer);
    if (!(popupPanel instanceof HTMLElement)) {
      return null;
    }
    const layoutShell = popupPanel.parentElement?.parentElement?.parentElement;
    return layoutShell instanceof HTMLElement && footer.contains(layoutShell) ? layoutShell : null;
  };

  const measureQuoteCloseReserve = (footer, anchor) => {
    if (!(footer instanceof HTMLElement) || !(anchor instanceof HTMLElement)) {
      return 64;
    }
    const quoteRect = anchor.getBoundingClientRect();
    const buttons = Array.from(footer.querySelectorAll('button[aria-label="取消"], [role="button"][aria-label="取消"], button[aria-label*="Cancel" i], [role="button"][aria-label*="Cancel" i]'));
    const button = buttons.find((candidate) => {
      if (!(candidate instanceof HTMLElement)) {
        return false;
      }
      const rect = candidate.getBoundingClientRect();
      return rect.bottom >= quoteRect.top - 4 &&
        rect.top <= quoteRect.bottom + 4 &&
        rect.left >= quoteRect.left &&
        rect.right <= quoteRect.right + 128;
    });
    if (!(button instanceof HTMLElement)) {
      return 64;
    }
    const candidates = [];
    let node = button;
    while (node instanceof HTMLElement && node !== footer) {
      const rect = node.getBoundingClientRect();
      if (
        rect.bottom >= quoteRect.top - 4 &&
        rect.top <= quoteRect.bottom + 4 &&
        rect.width >= 24 &&
        rect.width <= 128 &&
        rect.height >= 20 &&
        (rect.left >= quoteRect.right - 16 || rect.right >= quoteRect.right - 4)
      ) {
        candidates.push({ width: rect.width, area: rect.width * rect.height });
      }
      node = node.parentElement;
    }
    candidates.sort((left, right) => {
      if (right.width !== left.width) {
        return right.width - left.width;
      }
      return right.area - left.area;
    });
    const measured = candidates.length
      ? candidates[0].width
      : button.getBoundingClientRect().width + 24;
    return Math.max(48, Math.min(128, Math.ceil(measured)));
  };

  const expandQuotePreviewToolbar = (shell) => {
    if (!(shell instanceof HTMLElement)) {
      return;
    }
    const controls = shell.querySelectorAll(
      '.kt4-whatsapp-translation-preview-tab, .kt4-whatsapp-translation-preview-source-toggle, .kt4-whatsapp-translation-preview-pill[data-kt4-preview-role="language"]'
    );
    controls.forEach((control) => {
      if (control instanceof HTMLElement) {
        control.hidden = false;
      }
    });
    const trigger = shell.querySelector('.kt4-whatsapp-translation-preview-overflow-trigger[data-kt4-preview-role="overflow-trigger"]');
    if (trigger instanceof HTMLElement) {
      trigger.hidden = true;
      trigger.setAttribute('aria-expanded', 'false');
    }
    const menu = shell.querySelector('.kt4-whatsapp-translation-preview-overflow-menu[data-kt4-preview-role="overflow-menu"]');
    if (menu instanceof HTMLElement) {
      menu.hidden = true;
    }
    shell.dataset.kt4OverflowOpen = 'false';
  };

  const syncQuotePreviewAvoidance = (footer, anchor) => {
    const shell = footer instanceof HTMLElement
      ? footer.querySelector('.kt4-whatsapp-translation-preview-shell')
      : null;
    if (!(footer instanceof HTMLElement) || !(anchor instanceof HTMLElement) || !(shell instanceof HTMLElement)) {
      clearPreviewAvoidance(footer, shell);
      return;
    }
    const footerRect = footer.getBoundingClientRect();
    const quoteRect = anchor.getBoundingClientRect();
    const panel = shell.querySelector('.kt4-whatsapp-translation-preview-panel');
    const toolbar = shell.querySelector('.kt4-whatsapp-translation-preview-toolbar');
    const shellRect = shell.getBoundingClientRect();
    const panelRect = panel instanceof HTMLElement ? panel.getBoundingClientRect() : null;
    const toolbarRect = toolbar instanceof HTMLElement ? toolbar.getBoundingClientRect() : null;
    const shellHeight = Math.max(48, Math.round((panelRect && panelRect.height) || shellRect.height || 48));
    const toolbarHeight = Math.max(26, Math.round((toolbarRect && toolbarRect.height) || 26));
    const gap = 0;
    const inlineInset = quoteRect.width >= 244 ? 32 : 0;
    const left = Math.max(0, Math.round(quoteRect.left - footerRect.left + inlineInset));
    const maxWidth = Math.max(180, Math.round(footerRect.width - left));
    const width = Math.max(180, Math.min(Math.round(quoteRect.width - inlineInset * 2), maxWidth));
    const quoteTop = Math.round(quoteRect.top - footerRect.top);
    const top = Math.round(quoteTop - shellHeight - gap);
    const reserved = Math.max(80, Math.round(quoteRect.height + shellHeight + toolbarHeight + gap + 16));
    if (top < -320 || width < 180) {
      clearPreviewAvoidance(footer, shell);
      return;
    }
    footer.setAttribute(previewAvoidanceAttribute, 'active');
    footer.style.setProperty('--kt4-whatsapp-quote-preview-reserved', reserved + 'px');
    shell.setAttribute(previewAvoidanceAttribute, 'active');
    shell.style.setProperty('--kt4-whatsapp-quote-preview-left', left + 'px');
    shell.style.setProperty('--kt4-whatsapp-quote-preview-top', top + 'px');
    shell.style.setProperty('--kt4-whatsapp-quote-preview-width', width + 'px');
    if (document.body) {
      document.body.dataset.kt4WhatsappQuotePreviewAvoidance = 'active';
    }
    expandQuotePreviewToolbar(shell);
    try {
      window.__kt4WhatsAppQuotePreviewAvoidance = {
        state: 'active',
        quoteRect: getRectSnapshot(anchor),
        footerRect: getRectSnapshot(footer),
        shellRect: getRectSnapshot(shell),
        left,
        top,
        width,
        reserved,
        updatedAt: new Date().toISOString()
      };
    } catch (_error) {
      // Runtime diagnostics are best-effort.
    }
  };

  const syncQuotePanelAlignment = () => {
    ensureStyle();
    const footer = findFooter();
    if (footer instanceof HTMLElement) {
      ensureScopedObserver(footer);
    } else {
      ensureBootstrapObserver();
    }
    if (scopedObserverRoot instanceof HTMLElement && !document.contains(scopedObserverRoot)) {
      scopedObserver.disconnect();
      scopedObserver = null;
      scopedObserverRoot = null;
      ensureBootstrapObserver();
    }
    const anchor = findQuoteAlignmentAnchor(footer);
    clearAlignedNodes(anchor, footer instanceof HTMLElement ? footer : document);
    if (!(anchor instanceof HTMLElement)) {
      clearPreviewAvoidance(footer, footer instanceof HTMLElement ? footer.querySelector('.kt4-whatsapp-translation-preview-shell') : null);
      return;
    }
    anchor.setAttribute(markerAttribute, 'true');
    anchor.style.setProperty('margin-right', '0', 'important');
    anchor.style.setProperty('--kt4-whatsapp-quote-close-reserve', measureQuoteCloseReserve(footer, anchor) + 'px');
    syncQuotePreviewAvoidance(footer, anchor);
  };

  const scheduleQuotePanelAlignment = () => {
    if (alignRaf) {
      window.cancelAnimationFrame(alignRaf);
    }
    alignRaf = window.requestAnimationFrame(() => {
      alignRaf = 0;
      syncQuotePanelAlignment();
    });
  };

  window.addEventListener('resize', scheduleQuotePanelAlignment, true);
  window.addEventListener('focus', () => {
    ensureBootstrapObserver();
    scheduleQuotePanelAlignment();
  }, true);
  window.addEventListener('click', () => {
    window.setTimeout(() => {
      ensureBootstrapObserver();
      scheduleQuotePanelAlignment();
    }, 120);
  }, true);
  ensureBootstrapObserver();
  scheduleQuotePanelAlignment();
})();`;
}

function buildWhatsAppArtifactInjectionScript(
  selection: WhatsAppPageRuntimeSelection,
  target: {
    platform: 'whatsapp';
    viewId: string;
    accountId: string;
  }
) {
  const fallbackBody = buildWhatsAppFixtureBootstrapBody();
  const pluginJson = JSON.stringify(selection.plugin);
  const sourceJson = JSON.stringify(selection.source);
  const contextJson = JSON.stringify(selection.context);
  const preparedArtifactsJson = JSON.stringify(selection.preparedArtifacts ?? null);
  const runtimeSourceJson = JSON.stringify(selection.preparedArtifacts?.runtime ?? '');
  const stylesSourceJson = JSON.stringify(selection.preparedArtifacts?.styles ?? '');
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

${buildWhatsAppQuotePanelAlignmentInjectionScript()}

  const plugin = ${pluginJson};
  const source = ${sourceJson};
  const context = ${contextJson};
  const preparedArtifacts = ${preparedArtifactsJson};
  const runtimeSource = ${runtimeSourceJson};
  const stylesSource = ${stylesSourceJson};
  window.__kt4WhatsAppArtifactWrapperInstalled = true;
  window.__kt4WhatsAppArtifactPreparedAt = preparedArtifacts && preparedArtifacts.preparedAt ? preparedArtifacts.preparedAt : null;

  if (!runtimeSource) {
    fallback();
    return;
  }

  if (stylesSource) {
    const styleId = 'kt4-whatsapp-page-runtime-style';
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
    void bridge.log('error', 'whatsapp artifact runtime evaluation failed', {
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
    void bridge.log('warn', 'whatsapp artifact runtime invalid entry; fallback to fixture bootstrap', {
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
    context,
    bridgeApi: {
      copyText: (args) => bridge.copyText(args),
      emit: (type, payload) => bridge.emit(type, payload),
      requestTranslationPreviewContext: (args) => bridge.requestTranslationPreviewContext(args),
      selectTranslationPreviewLanguage: (args) => bridge.selectTranslationPreviewLanguage(args),
      selectTranslationPreviewProvider: (args) => bridge.selectTranslationPreviewProvider(args),
      openLanguagePicker: (args) => bridge.openLanguagePicker(args),
      requestLocalTranslationPreview: (args) => bridge.requestLocalTranslationPreview(args),
      requestSendGate: (args) => bridge.requestSendGate(args),
      requestConversationListDecorations: (args) => bridge.requestConversationListDecorations(args),
      loadContactProfilePanel: (args) => bridge.loadContactProfilePanel(args),
      saveContactProfilePanel: (args) => bridge.saveContactProfilePanel(args),
      setContactProfileSummaryVisibilityOverrides: (args) =>
        bridge.setContactProfileSummaryVisibilityOverrides(args),
      resolveMessageDisplayTranslations: (args) => bridge.resolveMessageDisplayTranslations(args),
      requestAIMessageDisplayRetranslate: (args) => bridge.requestAIMessageDisplayRetranslate(args),
      requestAIComposerAssist: (args) => bridge.requestAIComposerAssist(args),
      requestAIComposerAssistAvailability: (args) => bridge.requestAIComposerAssistAvailability(args),
      generateCustomerPortrait: (args) => bridge.generateCustomerPortrait(args),
      listCustomerPortraits: (args) => bridge.listCustomerPortraits(args),
      refreshCustomerPortrait: (args) => bridge.refreshCustomerPortrait(args),
      updateCustomerPortrait: (args) => bridge.updateCustomerPortrait(args),
      deleteCustomerPortrait: (args) => bridge.deleteCustomerPortrait(args),
      requestAIMessageDisplayRetranslateAvailability: (args) =>
        bridge.requestAIMessageDisplayRetranslateAvailability(args),
      prepareOutgoing: (args) => bridge.prepareOutgoing(args),
      getQuickPhraseCapability: (args) => bridge.getQuickPhraseCapability(args),
      listQuickPhraseCategories: () => bridge.listQuickPhraseCategories(),
      listQuickPhrases: (args) => bridge.listQuickPhrases(args),
      markQuickPhraseUsage: (args) => bridge.markQuickPhraseUsage(args),
      injectComposerText: (args) => bridge.injectComposerText(args),
      getWorkspaceZoomState: () => bridge.getWorkspaceZoomState(),
      requestWorkspaceZoom: (args) => bridge.requestWorkspaceZoom(args),
      log: (level, message, extra) => bridge.log(level, message, extra)
    },
    target: bridge.target,
    document,
    window
  })).catch((error) => {
    void bridge.log('error', 'whatsapp artifact runtime bootstrap failed; fallback to fixture bootstrap', {
      pluginId: plugin.pluginId,
      source,
      error: error instanceof Error ? error.message : String(error)
    });
    fallback();
  });
})();`);
}

export function createWhatsAppRuntimeInjectionController(
  options: WhatsAppRuntimeInjectionControllerOptions
): WhatsAppRuntimeInjectionController {
  const snapshot = createBaseSnapshot();
  let nextSeq = 200;
  let lastAccountIdentityHints = readWhatsAppAccountIdentityHints(options.accountId);
  let lastConversation: WhatsAppConversationSnapshotV1 = {
    conversationId: 'whatsapp-fixture-conversation',
    chatId: 'whatsapp-fixture-chat',
    title: 'WhatsApp Fixture Conversation',
    kind: 'user'
  };
  const seenMessages = new Set<string>();
  const deletedMessages = new Set<string>();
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
    seenDedupeSize: 0,
    deletedDedupeSize: 0,
    dedupePrunedCount: 0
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
  const outgoingSendSummary: WhatsAppOutgoingSendStateSummary = {
    status: 'unknown',
    bindCount: 0,
    prepareCount: 0,
    blockedCount: 0,
    failedCount: 0,
    replayCount: 0,
    echoMatchedCount: 0,
    pendingEchoCount: 0
  };

  function getDebugIdentity() {
    return {
      pluginId: options.pageRuntimeSelection?.plugin.pluginId ?? 'whatsapp-adapter',
      version: options.pageRuntimeSelection?.plugin.version,
      platform: 'whatsapp' as const,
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

  function pruneMessageDedupeSet(set: Set<string>, maxEntries: number) {
    let pruned = 0;
    while (set.size > maxEntries) {
      const oldestKey = set.values().next().value;
      if (!oldestKey) {
        break;
      }
      set.delete(oldestKey);
      pruned += 1;
    }
    return pruned;
  }

  function refreshMessageDedupeSummarySizes() {
    messageObservationSummary.seenDedupeSize = seenMessages.size;
    messageObservationSummary.deletedDedupeSize = deletedMessages.size;
  }

  async function emitObservedMessage(message: WhatsAppObservedMessage) {
    const seenKey = `${message.conversationId}:${message.messageId}`;
    const isDeleted = message.deleted === true;
    if (isDeleted && deletedMessages.has(seenKey)) {
      messageObservationSummary.duplicateCount += 1;
      await publishMessageObservationSummary(true);
      return;
    }
    if (!isDeleted && seenMessages.has(seenKey)) {
      messageObservationSummary.duplicateCount += 1;
      await publishMessageObservationSummary(true);
      return;
    }

    if (isDeleted) {
      deletedMessages.add(seenKey);
    } else {
      seenMessages.add(seenKey);
    }
    messageObservationSummary.dedupePrunedCount +=
      pruneMessageDedupeSet(seenMessages, WHATSAPP_RUNTIME_OBSERVED_MESSAGE_DEDUPE_MAX_ENTRIES) +
      pruneMessageDedupeSet(deletedMessages, WHATSAPP_RUNTIME_DELETED_MESSAGE_DEDUPE_MAX_ENTRIES);
    refreshMessageDedupeSummarySizes();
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
    messageObservationSummary.lastObservedAt = new Date().toISOString();
    const participantSnapshot = buildRiskParticipantSnapshot({
      platform: 'whatsapp',
      accountId: options.accountId,
      accountUid: lastAccountIdentityHints.accountUid,
      accountDisplayName: lastAccountIdentityHints.accountDisplayName,
      accountLabel: lastAccountIdentityHints.accountLabel,
      conversationId: message.conversationId,
      conversationPeerId: lastConversation.chatId,
      conversationKind: lastConversation.kind,
      conversationTitle: message.conversationTitle ?? lastConversation.title,
      customerId: message.direction === 'incoming' ? message.senderId : undefined,
      observedAt: message.deletedAt ?? message.sentAt
    });

    const event: ConversationEventV1 = {
      eventId: buildWhatsAppMessageEventId(isDeleted ? 'deleted' : 'message', message, options.accountId),
      conversationId: message.conversationId,
      platform: 'whatsapp',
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
        sourceLangDetected: message.detectedSourceLang,
        detectedSourceLang: message.detectedSourceLang,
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
      void options.hostApi.log('warn', 'whatsapp message observation summary publish failed', {
        conversationId: message.conversationId,
        messageId: message.messageId,
        error: error instanceof Error ? error.message : String(error)
      });
    });

    if (!isDeleted && message.direction === 'incoming' && message.text?.trim()) {
      const translationRequest = {
        requestId: buildWhatsAppTranslationRequestId(message, options.accountId),
        conversationId: message.conversationId,
        messageId: message.messageId,
        clientMessageId: message.clientMessageId,
        mode: 'translate_with_context',
        targetLang: 'zh-CN',
        text: message.text,
        contextMessages: [`会话：${message.conversationTitle ?? lastConversation.title}`, '渠道：WhatsApp']
      } satisfies TranslationRequestV1 & { messageId?: string; clientMessageId?: string };
      void options.hostApi.requestTranslation(translationRequest).catch((error) => {
        void options.hostApi.log('warn', 'whatsapp incoming translation request failed', {
          conversationId: message.conversationId,
          messageId: message.messageId,
          error: error instanceof Error ? error.message : String(error)
        });
      });
    }

    refreshOverallStatus();
  }

  return {
    platform: 'whatsapp',
    additionalArguments: [
      '--kt4-runtime-platform=whatsapp',
      `--kt4-runtime-view=${options.viewId}`,
      `--kt4-runtime-account=${options.accountId}`
    ],
    fixtureHtml: buildFixtureHtml(options.viewId, options.accountId),
    buildInjectionScript() {
      const bridgeTarget = {
        platform: 'whatsapp' as const,
        viewId: options.viewId,
        accountId: options.accountId
      };
      if (options.pageRuntimeSelection?.preparedArtifacts?.runtime) {
        return buildWhatsAppArtifactInjectionScript(options.pageRuntimeSelection, bridgeTarget);
      }
      return buildWhatsAppFallbackInjectionScript(bridgeTarget);
    },
    async handleSignal(signal) {
      if (
        isWhatsAppOutgoingSendStateSignal(signal) &&
        signal.viewId === options.viewId &&
        signal.accountId === options.accountId
      ) {
        Object.assign(outgoingSendSummary, signal.payload);
        await publishOutgoingSendSummary();
        refreshOverallStatus();
        return;
      }

      if (!isWhatsAppSignal(signal) || signal.viewId !== options.viewId || signal.accountId !== options.accountId) {
        return;
      }

      switch (signal.type) {
        case 'auth_state': {
          markStage('auth_detect');
          const mappedAuthState = mapWhatsAppAuthState(signal.payload.authState);
          const accountRecord =
            signal.payload.account && typeof signal.payload.account === 'object'
              ? (signal.payload.account as unknown as Record<string, unknown>)
              : undefined;
          runtimeSignalSummary.authState = signal.payload.authState;
          runtimeSignalSummary.lastSignalType = signal.type;
          runtimeSignalSummary.lastOccurredAt = signal.occurredAt;
          const unreadCount = readNumberRecordField(accountRecord, 'unreadCount');
          lastAccountIdentityHints = readWhatsAppAccountIdentityHints(options.accountId, signal.payload.account);
          await options.hostApi.session.updateState({
            accountId: options.accountId,
            authState: mappedAuthState ?? 'unknown',
            ...(typeof unreadCount === 'number' ? { unreadCount } : {})
          });
          if (mappedAuthState === 'logged_in') {
            await upsertWhatsAppAccountIdentity(options.hostApi, options.accountId, signal.payload.account);
          }
          await publishRuntimeSignalSummary();
          break;
        }
        case 'session_snapshot':
          lastConversation = signal.payload;
          markStage('session_detect');
          runtimeSignalSummary.conversationId = signal.payload.conversationId;
          runtimeSignalSummary.chatId = signal.payload.chatId;
          runtimeSignalSummary.conversationTitle = signal.payload.title;
          runtimeSignalSummary.lastSignalType = signal.type;
          runtimeSignalSummary.lastOccurredAt = signal.occurredAt;
          await options.hostApi.session.updateState({
            accountId: options.accountId,
            conversationId: signal.payload.conversationId,
            activeConversationId: signal.payload.conversationId,
            unreadCount: signal.payload.unreadCount,
            extra: {
              sessionSignalType: 'session_snapshot',
              peerId: typeof signal.payload.chatId === 'string' ? signal.payload.chatId : '',
              title: signal.payload.title,
              kind:
                signal.payload.kind === 'user'
                  ? 'user'
                  : signal.payload.kind === 'group' || signal.payload.kind === 'community'
                    ? 'group'
                    : signal.payload.kind === 'broadcast'
                      ? 'channel'
                      : 'user'
            }
          });
          await publishRuntimeSignalSummary();
          break;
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
              inputKind: signal.payload.inputKind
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
      if (signal.platform !== 'whatsapp' || signal.viewId !== options.viewId || signal.accountId !== options.accountId) {
        return;
      }

      await options.hostApi.log(signal.level, `[whatsapp-runtime] ${signal.message}`, signal.extra);
    },
    async handleSendGateRequest(request) {
      if (request.platform !== 'whatsapp' || request.viewId !== options.viewId || request.accountId !== options.accountId) {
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
        platform: 'whatsapp',
        accountId: options.accountId,
        accountUid: lastAccountIdentityHints.accountUid,
        accountDisplayName: lastAccountIdentityHints.accountDisplayName,
        accountLabel: lastAccountIdentityHints.accountLabel,
        conversationId: request.conversationId,
        conversationPeerId: lastConversation.chatId,
        conversationKind: lastConversation.kind,
        conversationTitle: lastConversation.title,
        observedAt: request.occurredAt
      });

      return options.hostApi.requestSendGate({
        eventId: `whatsapp-runtime:draft:${request.clientMessageId ?? Date.now()}`,
        conversationId: request.conversationId,
        platform: 'whatsapp',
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
      if (request.platform !== 'whatsapp' || request.viewId !== options.viewId || request.accountId !== options.accountId) {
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
