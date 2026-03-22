import type {
  PluginHostApiV1,
  PluginManifestV1,
  ResolvedPluginV1,
  WhatsAppPluginContractV1
} from '@kt3/contracts';

const whatsappPilotManifest: PluginManifestV1 = {
  pluginId: 'whatsapp',
  platform: 'whatsapp',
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

export const whatsappPilotContract: WhatsAppPluginContractV1 = {
  platform: 'whatsapp',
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

export function createWhatsAppPilotResolvedPlugin(): ResolvedPluginV1 {
  return {
    pluginId: 'whatsapp',
    platform: 'whatsapp',
    version: whatsappPilotManifest.version,
    manifest: whatsappPilotManifest,
    artifacts: [
      {
        kind: 'script',
        url: 'local://plugins/whatsapp/runtime.js',
        checksum: '<sha256>'
      },
      {
        kind: 'style',
        url: 'local://plugins/whatsapp/styles.css',
        checksum: '<sha256>'
      }
    ],
    updateAction: 'install'
  };
}

export function createWhatsAppPilotAdapter() {
  return {
    async bootstrap(args: { hostApi: PluginHostApiV1 }) {
      await args.hostApi.log('info', 'whatsapp pilot bootstrap attached', {
        plugin: 'whatsapp',
        contract: whatsappPilotContract
      });
    }
  };
}
