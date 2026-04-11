import type {
  ConversationEventV1,
  PlatformRuntimeInjectionSnapshotV1,
  PluginHostApiV1,
  RuntimeBridgeLogSignalV1,
  RuntimeInjectionSignalV1,
  RuntimeInjectionStageIdV1,
  RuntimeOutgoingPrepareRequestV1,
  RuntimeOutgoingPrepareResultV1,
  RuntimeSendGateRequestV1,
  RuntimeSendGateResultV1,
  TranslationRequestV1,
  WhatsAppConversationSnapshotV1,
  WhatsAppMessageSnapshotV1
} from '@kt3/contracts';

interface WhatsAppRuntimeInjectionControllerOptions {
  accountId: string;
  viewId: string;
  hostApi: PluginHostApiV1;
}

interface WhatsAppObservedMessage extends WhatsAppMessageSnapshotV1 {
  conversationTitle?: string;
}

export interface WhatsAppRuntimeInjectionController {
  platform: 'whatsapp';
  additionalArguments: string[];
  fixtureHtml: string;
  buildInjectionScript(): string;
  handleSignal(signal: RuntimeInjectionSignalV1): Promise<void>;
  handleLog(signal: RuntimeBridgeLogSignalV1): Promise<void>;
  handleSendGateRequest(request: RuntimeSendGateRequestV1): Promise<RuntimeSendGateResultV1>;
  handleOutgoingPrepareRequest(request: RuntimeOutgoingPrepareRequestV1): Promise<RuntimeOutgoingPrepareResultV1>;
  snapshot(): PlatformRuntimeInjectionSnapshotV1;
}

function isWhatsAppSignal(
  signal: RuntimeInjectionSignalV1
): signal is Extract<RuntimeInjectionSignalV1, { platform: 'whatsapp' }> {
  return signal.platform === 'whatsapp';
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
    <title>KT3 WhatsApp Runtime Fixture</title>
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

export function createWhatsAppRuntimeInjectionController(
  options: WhatsAppRuntimeInjectionControllerOptions
): WhatsAppRuntimeInjectionController {
  const snapshot = createBaseSnapshot();
  let nextSeq = 200;
  let lastConversation: WhatsAppConversationSnapshotV1 = {
    conversationId: 'whatsapp-fixture-conversation',
    chatId: 'whatsapp-fixture-chat',
    title: 'WhatsApp Fixture Conversation',
    kind: 'user'
  };
  const seenMessages = new Set<string>();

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

  async function emitObservedMessage(message: WhatsAppObservedMessage) {
    const seenKey = `${message.conversationId}:${message.messageId}`;
    if (seenMessages.has(seenKey)) {
      return;
    }

    seenMessages.add(seenKey);
    markStage('message_observer');

    const event: ConversationEventV1 = {
      eventId: `whatsapp-runtime:${message.messageId}`,
      conversationId: message.conversationId,
      platform: 'whatsapp',
      accountId: options.accountId,
      eventType: message.direction === 'outgoing' ? 'message.outgoing.sent' : 'message.incoming',
      direction: message.direction,
      messageId: message.messageId,
      clientMessageId: message.clientMessageId,
      seq: nextSeq++,
      occurredAt: message.sentAt,
      payload: {
        text: message.text,
        html: message.html,
        attachments: message.attachments,
        senderId: message.senderId,
        sentAt: message.sentAt,
        conversationTitle: message.conversationTitle ?? lastConversation.title
      }
    };

    await options.hostApi.emitConversationEvent(event);

    if (message.direction === 'incoming' && message.text?.trim()) {
      const translationRequest = {
        requestId: `whatsapp-runtime:translation:${message.messageId}`,
        conversationId: message.conversationId,
        messageId: message.messageId,
        clientMessageId: message.clientMessageId,
        mode: 'translate_with_context',
        targetLang: 'zh-CN',
        text: message.text,
        contextMessages: [`会话：${message.conversationTitle ?? lastConversation.title}`, '渠道：WhatsApp']
      } satisfies TranslationRequestV1 & { messageId?: string; clientMessageId?: string };
      await options.hostApi.requestTranslation(translationRequest);
    }

    refreshOverallStatus();
  }

  return {
    platform: 'whatsapp',
    additionalArguments: [
      '--kt3-runtime-platform=whatsapp',
      `--kt3-runtime-view=${options.viewId}`,
      `--kt3-runtime-account=${options.accountId}`
    ],
    fixtureHtml: buildFixtureHtml(options.viewId, options.accountId),
    buildInjectionScript() {
      return `(() => {
  const bridge = window.kt3RuntimeBridge;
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
    const decision = await bridge.requestSendGate({
      conversationId: conversation.dataset.conversationId || 'whatsapp-fixture-conversation',
      text,
      clientMessageId
    });

    if (!decision.allowed) {
      status.textContent = 'Send blocked: ' + (decision.reasonCode || decision.message || 'blocked');
      await bridge.log('warn', 'whatsapp send gate blocked outgoing draft', {
        reasonCode: decision.reasonCode,
        message: decision.message
      });
      return;
    }

    appendOutgoingMessage(text, clientMessageId);
    composer.textContent = '';
    status.textContent = 'Last send gate mode: ' + decision.mode;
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
  });
})();`;
    },
    async handleSignal(signal) {
      if (!isWhatsAppSignal(signal) || signal.viewId !== options.viewId || signal.accountId !== options.accountId) {
        return;
      }

      switch (signal.type) {
        case 'auth_state':
          markStage('auth_detect');
          await options.hostApi.session.updateState({
            accountId: options.accountId,
            authState: signal.payload.authState === 'logged_in' ? 'logged_in' : 'unknown'
          });
          break;
        case 'session_snapshot':
          lastConversation = signal.payload;
          markStage('session_detect');
          await options.hostApi.session.updateState({
            accountId: options.accountId,
            conversationId: signal.payload.conversationId,
            activeConversationId: signal.payload.conversationId,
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
          break;
        case 'input_ready':
          markStage('input_runtime');
          await options.hostApi.session.updateState({
            accountId: options.accountId,
            isReady: true,
            extra: {
              inputSignalType: 'input_ready',
              selector: signal.payload.selector,
              inputKind: signal.payload.inputKind
            }
          });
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

      return options.hostApi.requestSendGate({
        eventId: `whatsapp-runtime:draft:${request.clientMessageId ?? Date.now()}`,
        conversationId: request.conversationId,
        platform: 'whatsapp',
        accountId: options.accountId,
        eventType: 'message.outgoing.draft',
        direction: 'outgoing',
        clientMessageId: request.clientMessageId,
        seq: nextSeq++,
        occurredAt: request.occurredAt,
        payload: {
          text: request.text,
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
