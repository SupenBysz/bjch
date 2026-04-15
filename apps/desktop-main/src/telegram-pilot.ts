import type {
  ConversationEventV1,
  PluginExecutionContextV1,
  PluginHostApiV1,
  PluginManifestV1,
  ResolvedPluginV1,
  TelegramPluginContractV1,
  TranslationRequestV1
} from '@kt4/contracts';

const telegramPilotManifest: PluginManifestV1 = {
  schemaVersion: '1.0',
  pluginId: 'telegram-adapter',
  displayName: 'Telegram Adapter',
  kind: 'platform-adapter',
  platform: 'telegram',
  version: '0.1.0',
  releaseChannel: 'stable',
  runtimeModes: ['official', 'private'],
  executionTarget: 'page-runtime',
  entry: {
    runtime: 'runtime.js',
    styles: 'styles.css'
  },
  hostCompatibility: {
    desktop: '>=0.1.0 <1.0.0',
    pluginApi: '1.x',
    electron: '>=38 <39',
    os: ['macos', 'windows']
  },
  inject: {
    when: 'dom-ready',
    match: {
      origins: ['https://web.telegram.org'],
      paths: ['/*']
    },
    dependsOn: ['common-runtime-core']
  },
  capabilities: [
    'session.getActive',
    'session.updateState',
    'identity.upsert',
    'conversation.emit',
    'outgoing.prepare',
    'sendGate.evaluate',
    'translation.request',
    'debug.log',
    'debug.state'
  ],
  permissions: {
    domAccess: 'full',
    network: ['platform-origin'],
    storage: ['plugin-cache'],
    debug: ['runtime-log', 'runtime-state'],
    responsePatch: false
  },
  transportTap: {
    enabled: true,
    whitelist: [
      {
        ruleId: 'telegram-fetch-summary',
        channel: 'fetch',
        direction: ['request', 'response', 'error'],
        match: {
          urlPattern: 'telegram'
        },
        capture: {
          headers: false,
          bodyMode: 'summary',
          maxBytes: 512
        }
      },
      {
        ruleId: 'telegram-xhr-summary',
        channel: 'xhr',
        direction: ['request', 'response', 'error'],
        match: {
          urlPattern: 'telegram'
        },
        capture: {
          headers: false,
          bodyMode: 'summary',
          maxBytes: 512
        }
      },
      {
        ruleId: 'telegram-ws-summary',
        channel: 'ws',
        direction: ['open', 'frame-in', 'frame-out', 'close', 'error'],
        match: {
          urlPattern: 'telegram'
        },
        capture: {
          headers: false,
          bodyMode: 'summary',
          maxBytes: 512
        }
      }
    ]
  },
  signalSubscriptions: [
    { signal: 'transport.request', enabled: true },
    { signal: 'transport.response', enabled: true },
    { signal: 'transport.ws.open', enabled: true },
    { signal: 'transport.ws.frame.in', enabled: true },
    { signal: 'transport.ws.frame.out', enabled: true },
    { signal: 'transport.error', enabled: true },
    { signal: 'auth.signal', enabled: true },
    { signal: 'identity.signal', enabled: true }
  ],
  activationPolicy: 'nextSession',
  checksums: {
    runtime: '<sha256-runtime>',
    styles: '<sha256-styles>'
  }
};

export const telegramPilotContract: TelegramPluginContractV1 = {
  platform: 'telegram',
  authState: 'logged_in',
  capabilities: {
    sessionIdentify: true,
    sessionList: true,
    messageRead: true,
    messageSend: true,
    messageDelete: true,
    authState: true,
    privateSync: true
  }
};

export function createTelegramPilotResolvedPlugin(): ResolvedPluginV1 {
  return {
    pluginId: telegramPilotManifest.pluginId,
    platform: 'telegram',
    version: telegramPilotManifest.version,
    manifest: telegramPilotManifest,
    artifacts: [
      {
        kind: 'script',
        url: 'local://plugins/telegram-adapter/runtime.js',
        checksum: '<sha256>'
      },
      {
        kind: 'style',
        url: 'local://plugins/telegram-adapter/styles.css',
        checksum: '<sha256>'
      }
    ],
    integrity: {
      runtime: '<sha256-runtime>',
      styles: '<sha256-styles>'
    },
    activationPolicy: telegramPilotManifest.activationPolicy,
    priority: 100,
    responsePatch: {
      enabled: false,
      rules: []
    },
    updateAction: 'install'
  };
}

export function createTelegramPilotAdapter() {
  return {
    async bootstrap(args: {
      plugin: ResolvedPluginV1;
      source: 'registry' | 'debug-override' | 'local-fallback';
      preparedArtifacts?: {
        preparedAt: string;
        runtime: string;
        runtimeBytes: number;
        styles?: string;
        stylesBytes?: number;
      };
      context: PluginExecutionContextV1;
      hostApi: PluginHostApiV1;
    }) {
      const activeSession = await args.hostApi.session.getActive();

      await args.hostApi.log('info', 'telegram pilot bootstrap attached', {
        plugin: args.plugin.pluginId,
        version: args.plugin.version,
        source: args.source,
        runtimeMode: args.context.runtimeMode,
        artifactPreparedAt: args.preparedArtifacts?.preparedAt,
        artifactRuntimeBytes: args.preparedArtifacts?.runtimeBytes,
        artifactStylesBytes: args.preparedArtifacts?.stylesBytes,
        contract: telegramPilotContract
      });

      await args.hostApi.session.updateState({
        authState: 'logged_in',
        accountId: activeSession.accountId ?? 'telegram-pilot-account',
        conversationId: 'telegram-pilot-conversation',
        activeConversationId: 'telegram-pilot-conversation',
        unreadCount: 1,
        isReady: true,
        checkpointKey: 'telegram-pilot-bootstrap'
      });

      await args.hostApi.identity.upsert({
        platform: 'telegram',
        accountId: activeSession.accountId ?? 'telegram-pilot-account',
        uid: 'telegram-fixture',
        displayName: 'Telegram Fixture',
        avatarUrl: 'https://kt3.local/pilot/telegram-fixture.png',
        fetchedAt: new Date().toISOString(),
        raw: {
          pilot: true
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
          source: args.source,
          runtimeMode: args.context.runtimeMode,
          workspaceSessionId: activeSession.workspaceSessionId,
          artifactPreparedAt: args.preparedArtifacts?.preparedAt,
          artifactRuntimeBytes: args.preparedArtifacts?.runtimeBytes,
          artifactStylesBytes: args.preparedArtifacts?.stylesBytes
        }
      });

      await args.hostApi.conversation.emit(createPilotIncomingEvent());

      const draftEvent = createPilotDraftEvent();
      const sendGate = await args.hostApi.requestSendGate(draftEvent);
      await args.hostApi.log('info', 'telegram pilot send gate evaluated', {
        plugin: args.plugin.pluginId,
        source: args.source,
        artifactRuntimeBytes: args.preparedArtifacts?.runtimeBytes,
        mode: sendGate.mode,
        allowed: sendGate.allowed,
        reasonCode: sendGate.reasonCode,
        message: sendGate.message
      });

      await args.hostApi.requestTranslation(createPilotTranslationRequest());
    }
  };
}

function createPilotIncomingEvent(): ConversationEventV1 {
  return {
    eventId: 'telegram-pilot-message-incoming',
    conversationId: 'telegram-pilot-conversation',
    platform: 'telegram',
    accountId: 'telegram-pilot-account',
    eventType: 'message.incoming',
    direction: 'incoming',
    messageId: 'telegram-pilot-message-1',
    seq: 1,
    occurredAt: new Date().toISOString(),
    payload: {
      text: 'Telegram pilot bootstrap handshake',
      senderId: 'telegram-pilot-peer',
      conversationTitle: 'Telegram Pilot'
    }
  };
}

function createPilotDraftEvent(): ConversationEventV1 {
  return {
    eventId: 'telegram-pilot-message-draft',
    conversationId: 'telegram-pilot-conversation',
    platform: 'telegram',
    accountId: 'telegram-pilot-account',
    eventType: 'message.outgoing.draft',
    direction: 'outgoing',
    messageId: 'telegram-pilot-draft-1',
    clientMessageId: 'telegram-pilot-client-1',
    seq: 2,
    occurredAt: new Date().toISOString(),
    payload: {
      text: 'Telegram pilot draft from adapter',
      conversationTitle: 'Telegram Pilot'
    }
  };
}

function createPilotTranslationRequest(): TranslationRequestV1 & { messageId?: string } {
  return {
    requestId: 'telegram-pilot-bootstrap-translation',
    conversationId: 'telegram-pilot-conversation',
    messageId: 'telegram-pilot-message-1',
    mode: 'translate',
    targetLang: 'zh-CN',
    text: 'Telegram pilot bootstrap translation',
    contextMessages: ['Incoming: Telegram pilot bootstrap handshake']
  };
}
