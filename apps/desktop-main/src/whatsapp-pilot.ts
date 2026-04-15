import type {
  PluginExecutionContextV1,
  PluginHostApiV1,
  PluginManifestV1,
  ResolvedPluginV1,
  WhatsAppPluginContractV1
} from '@kt4/contracts';

const whatsappPilotManifest: PluginManifestV1 = {
  schemaVersion: '1.0',
  pluginId: 'whatsapp-adapter',
  displayName: 'WhatsApp Adapter',
  kind: 'platform-adapter',
  platform: 'whatsapp',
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
      origins: ['https://web.whatsapp.com'],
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
    pluginId: whatsappPilotManifest.pluginId,
    platform: 'whatsapp',
    version: whatsappPilotManifest.version,
    manifest: whatsappPilotManifest,
    artifacts: [
      {
        kind: 'script',
        url: 'local://plugins/whatsapp-adapter/runtime.js',
        checksum: '<sha256>'
      },
      {
        kind: 'style',
        url: 'local://plugins/whatsapp-adapter/styles.css',
        checksum: '<sha256>'
      }
    ],
    integrity: {
      runtime: '<sha256-runtime>',
      styles: '<sha256-styles>'
    },
    activationPolicy: whatsappPilotManifest.activationPolicy,
    priority: 100,
    responsePatch: {
      enabled: false,
      rules: []
    },
    updateAction: 'install'
  };
}

export function createWhatsAppPilotAdapter() {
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
      await args.hostApi.log('info', 'whatsapp pilot bootstrap attached', {
        plugin: args.plugin.pluginId,
        version: args.plugin.version,
        source: args.source,
        runtimeMode: args.context.runtimeMode,
        artifactPreparedAt: args.preparedArtifacts?.preparedAt,
        artifactRuntimeBytes: args.preparedArtifacts?.runtimeBytes,
        artifactStylesBytes: args.preparedArtifacts?.stylesBytes,
        contract: whatsappPilotContract
      });

      const activeSession = await args.hostApi.session.getActive();
      await args.hostApi.debug.state({
        pluginId: args.plugin.pluginId,
        platform: 'whatsapp',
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
    }
  };
}
