import type {
  PluginHostApiV1,
  PluginManifestV1,
  ResolvedPluginV1,
  TelegramPluginContractV1
} from '@kt3/contracts';

const telegramPilotManifest: PluginManifestV1 = {
  schemaVersion: '1.0',
  pluginId: 'telegram',
  displayName: 'Telegram Adapter',
  kind: 'platform-adapter',
  platform: 'telegram',
  version: '0.1.0',
  releaseChannel: 'stable',
  runtimeModes: ['official', 'private'],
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
    async bootstrap(args: { hostApi: PluginHostApiV1 }) {
      await args.hostApi.log('info', 'telegram pilot bootstrap attached', {
        plugin: 'telegram',
        contract: telegramPilotContract
      });
    }
  };
}
