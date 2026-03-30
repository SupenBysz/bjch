import type {
  PluginExecutionContextV1,
  PluginHostApiV1,
  PluginManifestV1,
  ResolvedPluginV1
} from '@kt3/contracts';

const commonRuntimePilotManifest: PluginManifestV1 = {
  schemaVersion: '1.0',
  pluginId: 'common-runtime-core',
  displayName: 'Common Runtime Core',
  kind: 'common-runtime',
  platform: 'common',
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
      origins: ['https://web.telegram.org', 'https://web.whatsapp.com', 'https://line.me', 'https://access.line.me'],
      paths: ['/*']
    }
  },
  capabilities: ['session.getActive', 'storage.get', 'storage.set', 'debug.log', 'debug.state'],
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

export function createCommonRuntimePilotResolvedPlugin(): ResolvedPluginV1 {
  return {
    pluginId: commonRuntimePilotManifest.pluginId,
    platform: commonRuntimePilotManifest.platform,
    version: commonRuntimePilotManifest.version,
    manifest: commonRuntimePilotManifest,
    artifacts: [
      {
        kind: 'script',
        url: 'local://plugins/common-runtime-core/runtime.js',
        checksum: '<sha256>'
      },
      {
        kind: 'style',
        url: 'local://plugins/common-runtime-core/styles.css',
        checksum: '<sha256>'
      }
    ],
    integrity: {
      runtime: '<sha256-runtime>',
      styles: '<sha256-styles>'
    },
    activationPolicy: commonRuntimePilotManifest.activationPolicy,
    priority: 10,
    responsePatch: {
      enabled: false,
      rules: []
    },
    updateAction: 'install'
  };
}

export function createCommonRuntimePilotAdapter() {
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
      const storageKey = `pilot:common-runtime:${activeSession.platform}:${activeSession.viewId}`;
      const now = new Date().toISOString();

      await args.hostApi.storage.set(storageKey, {
        bootstrappedAt: now,
        platform: activeSession.platform,
        viewId: activeSession.viewId,
        sessionId: activeSession.sessionId,
        workspaceSessionId: activeSession.workspaceSessionId
      });

      await args.hostApi.debug.log('info', 'common runtime pilot bootstrap attached', {
        plugin: args.plugin.pluginId,
        version: args.plugin.version,
        source: args.source,
        artifactPreparedAt: args.preparedArtifacts?.preparedAt,
        artifactRuntimeBytes: args.preparedArtifacts?.runtimeBytes,
        artifactStylesBytes: args.preparedArtifacts?.stylesBytes,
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
          source: args.source,
          runtimeMode: args.context.runtimeMode,
          artifactPreparedAt: args.preparedArtifacts?.preparedAt,
          artifactRuntimeBytes: args.preparedArtifacts?.runtimeBytes,
          artifactStylesBytes: args.preparedArtifacts?.stylesBytes,
          storageKey,
          bootstrappedAt: now
        }
      });
    }
  };
}
