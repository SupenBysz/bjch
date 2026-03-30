import type { PluginPreparedArtifacts } from '@kt3/plugin-host';

function createPreparedArtifacts(runtime: string, styles?: string): PluginPreparedArtifacts {
  return {
    preparedAt: new Date().toISOString(),
    runtime,
    runtimeBytes: Buffer.byteLength(runtime, 'utf8'),
    styles,
    stylesBytes: styles ? Buffer.byteLength(styles, 'utf8') : undefined
  };
}

const commonRuntimeCoreRuntime = String.raw`
KT3Runtime.define({
  async bootstrap(args) {
    const activeSession = await args.hostApi.session.getActive();
    const storageKey = 'pilot:common-runtime-artifact:' + activeSession.platform + ':' + activeSession.viewId;
    const now = new Date().toISOString();

    await args.hostApi.storage.set(storageKey, {
      bootstrappedAt: now,
      platform: activeSession.platform,
      viewId: activeSession.viewId,
      sessionId: activeSession.sessionId,
      workspaceSessionId: activeSession.workspaceSessionId,
      executionPath: 'artifact-runtime'
    });

    await args.hostApi.debug.log('info', 'common runtime artifact bootstrap attached', {
      plugin: args.plugin.pluginId,
      version: args.plugin.version,
      source: args.source,
      runtimeMode: args.context.runtimeMode,
      artifactPreparedAt: args.preparedArtifacts && args.preparedArtifacts.preparedAt,
      artifactRuntimeBytes: args.preparedArtifacts && args.preparedArtifacts.runtimeBytes,
      artifactStylesBytes: args.preparedArtifacts && args.preparedArtifacts.stylesBytes,
      platform: activeSession.platform,
      viewId: activeSession.viewId
    });

    await args.hostApi.debug.state({
      pluginId: args.plugin.pluginId,
      platform: activeSession.platform,
      version: args.plugin.version,
      viewId: activeSession.viewId,
      sessionId: activeSession.sessionId,
      authState: activeSession.authState,
      currentUrl: activeSession.sourceUrl,
      extra: {
        pilot: true,
        artifactRuntime: true,
        source: args.source,
        runtimeMode: args.context.runtimeMode,
        artifactPreparedAt: args.preparedArtifacts && args.preparedArtifacts.preparedAt,
        artifactRuntimeBytes: args.preparedArtifacts && args.preparedArtifacts.runtimeBytes,
        artifactStylesBytes: args.preparedArtifacts && args.preparedArtifacts.stylesBytes,
        storageKey: storageKey,
        bootstrappedAt: now
      }
    });
  }
});
`;

const telegramAdapterRuntime = String.raw`
KT3Runtime.define({
  async bootstrap(args) {
    const bridge = args.bridgeApi;
    const target = args.target;
    if (!bridge || !target || !args.document || !args.window) {
      return;
    }

    const document = args.document;
    const conversation = document.querySelector('[data-role="conversation"]');
    const messages = document.querySelector('[data-role="messages"]');
    const composer = document.querySelector('[data-role="composer"]');
    const sendButton = document.querySelector('[data-role="send"]');
    const status = document.querySelector('[data-role="status"]');
    if (!conversation || !messages || !composer || !sendButton) {
      await bridge.log('error', 'telegram artifact runtime fixture missing required nodes', {
        plugin: args.plugin.pluginId,
        source: args.source
      });
      return;
    }

    if (args.preparedArtifacts && args.preparedArtifacts.styles) {
      const styleId = 'kt3-telegram-artifact-style';
      if (!document.getElementById(styleId)) {
        const style = document.createElement('style');
        style.id = styleId;
        style.textContent = args.preparedArtifacts.styles;
        document.head.appendChild(style);
      }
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
        conversationId: conversation.dataset.conversationId || 'telegram-fixture-conversation',
        messageId,
        clientMessageId: node.dataset.clientMessageId || undefined,
        senderId: node.dataset.senderId || undefined,
        direction: node.dataset.direction || 'incoming',
        text: (node.textContent || '').trim(),
        html: node.innerHTML,
        sentAt: node.dataset.sentAt || now(),
        conversationTitle: conversation.dataset.title || 'Telegram Fixture Conversation'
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
      node.dataset.messageId = 'telegram-runtime-outgoing-' + Date.now();
      node.dataset.clientMessageId = clientMessageId;
      node.dataset.direction = 'outgoing';
      node.dataset.senderId = target.accountId;
      node.dataset.sentAt = now();
      node.textContent = text;
      messages.appendChild(node);
    }

    async function trySendDraft() {
      const text = composer.value.trim();
      if (!text) {
        return;
      }

      const clientMessageId = 'telegram-runtime-client-' + Date.now();
      const decision = await bridge.requestSendGate({
        conversationId: conversation.dataset.conversationId || 'telegram-fixture-conversation',
        text,
        clientMessageId
      });

      if (!decision.allowed) {
        if (status) {
          status.textContent = 'Send blocked: ' + (decision.reasonCode || decision.message || 'blocked');
        }
        await bridge.log('warn', 'telegram artifact runtime send gate blocked outgoing draft', {
          reasonCode: decision.reasonCode,
          message: decision.message,
          plugin: args.plugin.pluginId,
          source: args.source
        });
        return;
      }

      appendOutgoingMessage(text, clientMessageId);
      composer.value = '';
      if (status) {
        status.textContent = 'Last send gate mode: ' + decision.mode;
      }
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

    observer.observe(messages, { childList: true });

    await emit('auth_state', {
      authState: 'logged_in',
      account: {
        accountId: target.accountId,
        username: 'telegram_fixture',
        displayName: 'Telegram Artifact Fixture'
      }
    });

    await emit('session_snapshot', {
      conversationId: conversation.dataset.conversationId || 'telegram-fixture-conversation',
      peerId: conversation.dataset.peerId || 'telegram-fixture-peer',
      title: conversation.dataset.title || 'Telegram Fixture Conversation',
      kind: conversation.dataset.kind || 'user'
    });

    await emit('input_ready', {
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

    await bridge.log('info', 'telegram artifact runtime bootstrapped', {
      plugin: args.plugin.pluginId,
      version: args.plugin.version,
      source: args.source,
      runtimeMode: args.context.runtimeMode,
      artifactPreparedAt: args.preparedArtifacts && args.preparedArtifacts.preparedAt,
      artifactRuntimeBytes: args.preparedArtifacts && args.preparedArtifacts.runtimeBytes,
      artifactStylesBytes: args.preparedArtifacts && args.preparedArtifacts.stylesBytes,
      viewId: target.viewId,
      accountId: target.accountId
    });
  }
});
`;

export function createCommonRuntimeCorePilotPreparedArtifacts() {
  return createPreparedArtifacts(commonRuntimeCoreRuntime, '.kt3-common-runtime-core{}');
}

export function createTelegramPilotPreparedArtifacts() {
  return createPreparedArtifacts(telegramAdapterRuntime, '.kt3-telegram-adapter{}');
}
