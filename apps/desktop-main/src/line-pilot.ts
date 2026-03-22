import type {
  ConversationEventV1,
  LinePluginContractV1,
  PluginHostApiV1,
  PluginManifestV1,
  ResolvedPluginV1,
  TranslationRequestV1
} from '@kt3/contracts';

const linePilotManifest: PluginManifestV1 = {
  pluginId: 'line',
  platform: 'line',
  version: '0.1.0',
  entry: 'runtime.js',
  style: 'styles.css',
  hostVersionRange: '>=0.1.0 <1.0.0',
  pluginApiVersion: '1.x',
  capabilities: [
    'session.identify',
    'session.list',
    'message.read',
    'message.send',
    'message.delete',
    'auth.state',
    'private.sync'
  ],
  permissions: [
    'dom.full',
    'network.platform-origin',
    'storage.plugin-cache',
    'debug.plugin-log',
    'debug.runtime-state'
  ],
  checksum: '<sha256>',
  releaseChannel: 'stable',
  runtimeModes: ['official', 'private']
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
    pluginId: 'line',
    platform: 'line',
    version: linePilotManifest.version,
    manifest: linePilotManifest,
    artifacts: [
      {
        kind: 'script',
        url: 'local://plugins/line/runtime.js',
        checksum: '<sha256>'
      },
      {
        kind: 'style',
        url: 'local://plugins/line/styles.css',
        checksum: '<sha256>'
      }
    ],
    updateAction: 'install'
  };
}

export function createLinePilotAdapter() {
  return {
    async bootstrap(args: { hostApi: PluginHostApiV1 }) {
      await args.hostApi.log('info', 'line pilot bootstrap attached', {
        plugin: 'line',
        contract: linePilotContract
      });

      await args.hostApi.emitConversationEvent(createPilotIncomingEvent());
      await args.hostApi.requestTranslation(createPilotTranslationRequest());
    }
  };
}

function createPilotTranslationRequest(): TranslationRequestV1 {
  return {
    requestId: 'line-pilot-bootstrap-translation',
    conversationId: 'line-pilot-conversation',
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
