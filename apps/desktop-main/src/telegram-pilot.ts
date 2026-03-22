import type {
  ConversationEventV1,
  PluginHostApiV1,
  PluginManifestV1,
  ResolvedPluginV1,
  TelegramPluginContractV1,
  TranslationRequestV1
} from '@kt3/contracts';

const telegramPilotManifest: PluginManifestV1 = {
  pluginId: 'telegram',
  platform: 'telegram',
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
    pluginId: 'telegram',
    platform: 'telegram',
    version: telegramPilotManifest.version,
    manifest: telegramPilotManifest,
    artifacts: [
      {
        kind: 'script',
        url: 'local://plugins/telegram/runtime.js',
        checksum: '<sha256>'
      },
      {
        kind: 'style',
        url: 'local://plugins/telegram/styles.css',
        checksum: '<sha256>'
      }
    ],
    updateAction: 'install'
  };
}

function createPilotTranslationRequest(): TranslationRequestV1 {
  return {
    requestId: 'telegram-pilot-bootstrap-translation',
    conversationId: 'telegram-pilot-conversation',
    mode: 'reply_suggest',
    targetLang: 'zh-CN',
    text: 'Telegram pilot bootstrap handshake',
    contextMessages: ['对方：你好，我们想确认下明天的安排。', '我方：可以，先把具体需求发我。']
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
      senderId: 'telegram-pilot-user',
      conversationTitle: 'Telegram Pilot'
    }
  };
}

export function createTelegramPilotAdapter() {
  return {
    async bootstrap(args: { hostApi: PluginHostApiV1 }) {
      await args.hostApi.log('info', 'telegram pilot bootstrap attached', {
        plugin: 'telegram',
        contract: telegramPilotContract
      });

      await args.hostApi.emitConversationEvent(createPilotIncomingEvent());
      await args.hostApi.requestTranslation(createPilotTranslationRequest());
    }
  };
}
