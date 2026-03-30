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
    const activeSession = await args.hostApi.session.getActive();

    await args.hostApi.log('info', 'telegram artifact runtime bootstrap attached', {
      plugin: args.plugin.pluginId,
      version: args.plugin.version,
      source: args.source,
      runtimeMode: args.context.runtimeMode,
      artifactPreparedAt: args.preparedArtifacts && args.preparedArtifacts.preparedAt,
      artifactRuntimeBytes: args.preparedArtifacts && args.preparedArtifacts.runtimeBytes,
      artifactStylesBytes: args.preparedArtifacts && args.preparedArtifacts.stylesBytes
    });

    await args.hostApi.session.updateState({
      authState: 'logged_in',
      accountId: activeSession.accountId || 'telegram-pilot-account',
      conversationId: 'telegram-pilot-conversation',
      activeConversationId: 'telegram-pilot-conversation',
      unreadCount: 1,
      isReady: true,
      checkpointKey: 'telegram-pilot-artifact-bootstrap'
    });

    await args.hostApi.identity.upsert({
      platform: 'telegram',
      accountId: activeSession.accountId || 'telegram-pilot-account',
      uid: 'telegram-fixture',
      displayName: 'Telegram Artifact Fixture',
      avatarUrl: 'https://kt3.local/pilot/telegram-fixture.png',
      fetchedAt: new Date().toISOString(),
      raw: {
        pilot: true,
        artifactRuntime: true
      }
    });

    await args.hostApi.debug.state({
      pluginId: args.plugin.pluginId,
      platform: 'telegram',
      version: args.plugin.version,
      viewId: activeSession.viewId,
      sessionId: activeSession.sessionId,
      authState: 'logged_in',
      currentUrl: activeSession.sourceUrl,
      extra: {
        pilot: true,
        artifactRuntime: true,
        source: args.source,
        runtimeMode: args.context.runtimeMode,
        workspaceSessionId: activeSession.workspaceSessionId,
        artifactPreparedAt: args.preparedArtifacts && args.preparedArtifacts.preparedAt,
        artifactRuntimeBytes: args.preparedArtifacts && args.preparedArtifacts.runtimeBytes,
        artifactStylesBytes: args.preparedArtifacts && args.preparedArtifacts.stylesBytes
      }
    });

    await args.hostApi.conversation.emit({
      eventId: 'telegram-pilot-artifact-message-incoming',
      conversationId: 'telegram-pilot-conversation',
      platform: 'telegram',
      accountId: 'telegram-pilot-account',
      eventType: 'message.incoming',
      direction: 'incoming',
      messageId: 'telegram-pilot-artifact-message-1',
      seq: 1,
      occurredAt: new Date().toISOString(),
      payload: {
        text: 'Telegram artifact runtime bootstrap handshake',
        senderId: 'telegram-pilot-peer',
        conversationTitle: 'Telegram Pilot'
      }
    });

    const sendGate = await args.hostApi.requestSendGate({
      eventId: 'telegram-pilot-artifact-draft',
      conversationId: 'telegram-pilot-conversation',
      platform: 'telegram',
      accountId: 'telegram-pilot-account',
      eventType: 'message.outgoing.draft',
      direction: 'outgoing',
      messageId: 'telegram-pilot-artifact-draft-1',
      clientMessageId: 'telegram-pilot-artifact-client-1',
      seq: 2,
      occurredAt: new Date().toISOString(),
      payload: {
        text: 'Telegram artifact runtime draft from adapter',
        conversationTitle: 'Telegram Pilot'
      }
    });

    await args.hostApi.log('info', 'telegram artifact runtime send gate evaluated', {
      plugin: args.plugin.pluginId,
      source: args.source,
      mode: sendGate.mode,
      allowed: sendGate.allowed,
      reasonCode: sendGate.reasonCode,
      message: sendGate.message
    });

    await args.hostApi.requestTranslation({
      requestId: 'telegram-pilot-artifact-bootstrap-translation',
      conversationId: 'telegram-pilot-conversation',
      mode: 'translate',
      targetLang: 'zh-CN',
      text: 'Telegram artifact runtime bootstrap translation',
      contextMessages: ['对方：今天可以确认新的调试方案吗？', '我方：可以，我先整理执行链。']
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
