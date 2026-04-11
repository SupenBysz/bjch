import type {
  ConversationEventV1,
  LinePluginContractV1,
  PluginExecutionContextV1,
  PluginHostApiV1,
  PluginManifestV1,
  ResolvedPluginV1,
  TranslationRequestV1
} from '@kt3/contracts';

const linePilotManifest: PluginManifestV1 = {
  schemaVersion: '1.0',
  pluginId: 'line-adapter',
  displayName: 'LINE Adapter',
  kind: 'platform-adapter',
  platform: 'line',
  version: '0.1.0',
  releaseChannel: 'stable',
  runtimeModes: ['official', 'private'],
  executionTarget: 'host-runtime',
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
      origins: ['https://line.me', 'https://access.line.me'],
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
  activationPolicy: 'nextSession',
  checksums: {
    runtime: '<sha256-runtime>',
    styles: '<sha256-styles>'
  }
};

export const linePilotContract: LinePluginContractV1 = {
  platform: 'line',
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

export function createLinePilotResolvedPlugin(): ResolvedPluginV1 {
  return {
    pluginId: linePilotManifest.pluginId,
    platform: 'line',
    version: linePilotManifest.version,
    manifest: linePilotManifest,
    artifacts: [
      {
        kind: 'script',
        url: 'local://plugins/line-adapter/runtime.js',
        checksum: '<sha256>'
      },
      {
        kind: 'style',
        url: 'local://plugins/line-adapter/styles.css',
        checksum: '<sha256>'
      }
    ],
    integrity: {
      runtime: '<sha256-runtime>',
      styles: '<sha256-styles>'
    },
    activationPolicy: linePilotManifest.activationPolicy,
    priority: 100,
    responsePatch: {
      enabled: false,
      rules: []
    },
    updateAction: 'install'
  };
}

export function createLinePilotAdapter() {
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
      await args.hostApi.log('info', 'line pilot bootstrap attached', {
        plugin: args.plugin.pluginId,
        version: args.plugin.version,
        source: args.source,
        runtimeMode: args.context.runtimeMode,
        artifactPreparedAt: args.preparedArtifacts?.preparedAt,
        artifactRuntimeBytes: args.preparedArtifacts?.runtimeBytes,
        artifactStylesBytes: args.preparedArtifacts?.stylesBytes,
        contract: linePilotContract
      });

      const activeSession = await args.hostApi.session.getActive();
      await args.hostApi.debug.state({
        pluginId: args.plugin.pluginId,
        platform: 'line',
        version: args.plugin.version,
        viewId: activeSession.viewId,
        sessionId: activeSession.sessionId,
        authState: activeSession.authState,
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

      await args.hostApi.emitConversationEvent(createPilotIncomingEvent());
      await args.hostApi.requestTranslation(createPilotTranslationRequest());
    }
  };
}

function createPilotTranslationRequest(): TranslationRequestV1 & { messageId?: string } {
  return {
    requestId: 'line-pilot-bootstrap-translation',
    conversationId: 'line-pilot-conversation',
    messageId: 'line-pilot-message-1',
    mode: 'translate',
    targetLang: 'zh-CN',
    text: 'LINE pilot bootstrap handshake',
    contextMessages: ['对方：今天下午方便确认活动细节吗？', '我方：可以，我先整理需求。']
  };
}

function createPilotIncomingEvent(): ConversationEventV1 {
  return {
    eventId: 'line-pilot-message-incoming',
    conversationId: 'line-pilot-conversation',
    platform: 'line',
    accountId: 'line-pilot-account',
    eventType: 'message.incoming',
    direction: 'incoming',
    messageId: 'line-pilot-message-1',
    seq: 1,
    occurredAt: new Date().toISOString(),
    payload: {
      text: 'LINE pilot bootstrap handshake',
      senderId: 'line-pilot-user',
      conversationTitle: 'LINE Pilot'
    }
  };
}
