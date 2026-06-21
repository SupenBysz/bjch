import type {
  ArtifactRefV1,
  PluginActivationPolicyV1,
  PluginCapabilityNameV1,
  PluginChecksumsV1,
  PluginExecutionTargetV1,
  PluginManifestV1,
  PluginTemplateVersionFilterV1,
  PluginTemplateVersionV1,
  RegistryResolveRequestV1,
  RegistryResolveResponseV1,
  RegistryRuntimeStateFilterV1,
  RegistryRuntimeStateListResponseV1,
  RegistryRuntimeStateReportRequestV1,
  RegistryRuntimeStateSnapshotV1,
  ResolvedPluginV1
} from '@kt4/contracts';
import {
  createConfiguredGateway,
  createGetRequest,
  createPostRequest,
  sanitizeHttpHeaders,
  type ServiceClient,
  type ServiceClientFactoryOptions
} from './client';
import {
  createKt4ConfiguredGateway,
  type Kt4ContractMode
} from './kt4-client';
import { businessDnsFetch } from './business-dns';

export interface RegistryClient extends ServiceClient {
  resolve(request: RegistryResolveRequestV1, correlationId: string): Promise<RegistryResolveResponseV1>;
  listTemplateVersions(filter: PluginTemplateVersionFilterV1, correlationId: string): Promise<PluginTemplateVersionV1[]>;
  reportRuntimeState(request: RegistryRuntimeStateReportRequestV1, correlationId: string): Promise<RegistryRuntimeStateSnapshotV1>;
  listRuntimeStates(filter: RegistryRuntimeStateFilterV1, correlationId: string): Promise<RegistryRuntimeStateSnapshotV1[]>;
  getPlugin(pluginId: string, correlationId: string): Promise<ResolvedPluginV1 | undefined>;
  getVersion(pluginId: string, version: string, correlationId: string): Promise<ResolvedPluginV1 | undefined>;
  getArtifact(url: string, correlationId: string): Promise<string>;
}

export interface RegistryClientOptions extends ServiceClientFactoryOptions {
  contractMode?: Kt4ContractMode;
}

interface LegacyRegistryResolveRequest {
  desktop: {
    version: string;
    pluginApiVersion: string;
    releaseChannel: string;
    mode: string;
  };
  device: {
    deviceId?: string;
    os?: string;
    arch?: string;
  };
  actor: {
    userId?: string;
    teamId?: string;
    tenantId?: string;
  };
  workspace: {
    platforms: string[];
  };
  installed: Array<{
    pluginId: string;
    version: string;
  }>;
}

interface LegacyRegistryResolveResponse {
  schemaVersion: string;
  resolvedAt: string;
  expiresAt?: string;
  plugins: LegacyResolvedPlugin[];
  revokedPlugins?: Array<{ pluginId: string; reason?: string }>;
}

interface LegacyResolvedPlugin {
  pluginId: string;
  platform: string;
  version: string;
  channel?: string;
  manifest: LegacyPluginManifest;
  artifacts: LegacyArtifactDescriptor[];
  integrity?: LegacyIntegrityMetadata;
  updateAction?: string;
}

interface LegacyPluginSummary {
  pluginId: string;
  displayName: string;
  platform: string;
  latestPublishedVersion: string;
}

interface LegacyPluginVersionDetails {
  pluginId: string;
  version: string;
  manifest: LegacyPluginManifest;
  artifacts: LegacyArtifactDescriptor[];
  integrity?: LegacyIntegrityMetadata;
}

interface LegacyPluginManifest {
  schemaVersion: string;
  pluginId: string;
  kind?: string;
  platform: string;
  version: string;
  displayName?: string;
  description?: string;
  entry: {
    runtime: string;
    styles?: string;
  };
  hostCompatibility?: {
    desktop?: string;
    pluginApi?: string;
  };
  capabilities?: string[];
  permissions?: {
    domAccess?: string;
    network?: string[];
    storage?: string[];
    debug?: string[];
  };
  targetModes?: string[];
  release?: {
    channel?: string;
  };
}

interface LegacyArtifactDescriptor {
  type: string;
  url: string;
  sha256: string;
}

interface LegacyIntegrityMetadata {
  packageSha256?: string;
  signature?: string;
}

interface Kt4ArtifactDescriptor {
  kind: ArtifactRefV1['kind'] | string;
  url: string;
  checksum: string;
  signature?: string;
}

interface Kt4PluginTransportTapRule {
  ruleId: string;
  direction: string[];
  match?: {
    urlPattern?: string;
  };
  capture: {
    bodyMode: string;
  };
}

interface Kt4PluginManifest {
  schemaVersion: string;
  pluginId: string;
  displayName?: string;
  kind?: string;
  platform: string;
  version: string;
  releaseChannel?: string;
  runtimeModes?: string[];
  executionTarget?: string;
  entry: {
    runtime: string;
    styles?: string;
  };
  hostCompatibility?: {
    desktop?: string;
    pluginApi?: string;
    electron?: string;
    os?: string[];
  };
  inject?: {
    when?: string;
    match?: {
      origins?: string[];
      paths?: string[];
    };
  };
  capabilities?: string[];
  permissions?: {
    domAccess?: string;
    network?: string[];
    storage?: string[];
    debug?: string[];
    responsePatch?: boolean;
  };
  transportTap?: {
    enabled: boolean;
    whitelist: Kt4PluginTransportTapRule[];
  };
  activationPolicy?: string;
  checksums: {
    runtime: string;
    styles?: string;
    assets?: Record<string, string>;
  };
}

interface Kt4ResolvedPlugin {
  pluginId: string;
  platform: string;
  version: string;
  manifest: Kt4PluginManifest;
  artifacts: Kt4ArtifactDescriptor[];
  integrity?: {
    runtime?: string;
    styles?: string;
    assets?: Record<string, string>;
    signature?: string;
  };
  activationPolicy?: string;
  priority?: number;
  responsePatch?: ResolvedPluginV1['responsePatch'];
  updateAction?: ResolvedPluginV1['updateAction'] | string;
}

interface Kt4PluginTemplateVersion {
  templateId: string;
  pluginId: string;
  platform: string;
  version: string;
  releaseChannel: string;
  runtimeMode: string;
  status: string;
  isDefault: boolean;
  activationPolicy?: string;
  hostCompatibility?: Kt4PluginManifest['hostCompatibility'];
  artifacts?: Kt4ArtifactDescriptor[];
  checksums: Kt4PluginManifest['checksums'];
  operator?: string;
  note?: string;
  updatedAt: string;
}

interface Kt4ResolveResponse {
  schemaVersion: string;
  resolvedAt: string;
  expiresAt?: string;
  plugins: Kt4ResolvedPlugin[];
  revokedPlugins?: string[];
  templateVersions?: Kt4PluginTemplateVersion[];
}

interface Kt4TemplateVersionListResponse {
  items: Kt4PluginTemplateVersion[];
}

const KNOWN_CAPABILITIES = new Set<PluginCapabilityNameV1>([
  'session.getActive',
  'session.updateState',
  'identity.upsert',
  'conversation.emit',
  'outgoing.prepare',
  'sendGate.evaluate',
  'translation.request',
  'contacts.query',
  'storage.get',
  'storage.set',
  'storage.remove',
  'debug.log',
  'debug.state'
]);

const PLATFORM_ORIGINS: Record<string, string[]> = {
  telegram: ['https://web.telegram.org'],
  whatsapp: ['https://web.whatsapp.com'],
  line: ['https://line.me']
};

function normalizePluginId(pluginId: string, platform: string, kind?: string) {
  if (pluginId.endsWith('-adapter') || pluginId.endsWith('-runtime')) {
    return pluginId;
  }
  if (kind === 'platform-plugin' || kind === 'platform-adapter' || platform === 'telegram' || platform === 'whatsapp' || platform === 'line') {
    return `${platform}-adapter`;
  }
  return pluginId;
}

function inferExecutionTarget(
  pluginId: string,
  platform: string,
  kind?: string
): PluginExecutionTargetV1 {
  const normalizedPluginId = normalizePluginId(pluginId, platform, kind);
  if (normalizedPluginId === 'telegram-adapter') {
    return 'page-runtime';
  }
  return 'host-runtime';
}

function mapArtifactKind(type: string): ArtifactRefV1['kind'] {
  if (type.includes('style')) {
    return 'style';
  }
  if (type.includes('runtime') || type.includes('script')) {
    return 'script';
  }
  return 'asset';
}

function mapActivationPolicy(_plugin: LegacyResolvedPlugin | LegacyPluginVersionDetails): PluginActivationPolicyV1 {
  return 'nextSession';
}

function mapChecksums(artifacts: LegacyArtifactDescriptor[], integrity?: LegacyIntegrityMetadata): PluginChecksumsV1 {
  const runtimeArtifact = artifacts.find((item) => mapArtifactKind(item.type) === 'script');
  const stylesArtifact = artifacts.find((item) => mapArtifactKind(item.type) === 'style');
  const assetChecksums = artifacts.reduce<Record<string, string>>((result, item) => {
    if (mapArtifactKind(item.type) === 'asset') {
      result[item.url] = item.sha256;
    }
    return result;
  }, {});

  return {
    runtime: runtimeArtifact?.sha256 ?? integrity?.packageSha256 ?? 'legacy-runtime-checksum-missing',
    styles: stylesArtifact?.sha256,
    assets: Object.keys(assetChecksums).length > 0 ? assetChecksums : undefined
  };
}

function mapManifest(manifest: LegacyPluginManifest, platform: string): PluginManifestV1 {
  const normalizedPlatform = platform || manifest.platform || 'common';
  const normalizedPluginId = normalizePluginId(manifest.pluginId, normalizedPlatform, manifest.kind);
  const runtimeModes = manifest.targetModes?.filter((item): item is 'official' | 'private' => item === 'official' || item === 'private') ?? [];
  const capabilities = (manifest.capabilities ?? []).filter(
    (item): item is PluginCapabilityNameV1 => KNOWN_CAPABILITIES.has(item as PluginCapabilityNameV1)
  );
  const debugPermissions = (manifest.permissions?.debug ?? []).flatMap((item) => {
    if (item === 'plugin-log') {
      return ['runtime-log'] as const;
    }
    if (item === 'runtime-state') {
      return ['runtime-state'] as const;
    }
    return [];
  });

  return {
    schemaVersion: '1.0',
    pluginId: normalizedPluginId,
    displayName: manifest.displayName ?? normalizedPluginId,
    kind: manifest.kind === 'common-runtime' ? 'common-runtime' : 'platform-adapter',
    platform: normalizedPlatform,
    version: manifest.version,
    releaseChannel:
      manifest.release?.channel === 'alpha' || manifest.release?.channel === 'beta' || manifest.release?.channel === 'debug'
        ? manifest.release.channel
        : 'stable',
    runtimeModes: runtimeModes.length > 0 ? runtimeModes : ['official'],
    executionTarget: inferExecutionTarget(manifest.pluginId, normalizedPlatform, manifest.kind),
    entry: {
      runtime: manifest.entry.runtime,
      styles: manifest.entry.styles
    },
    hostCompatibility: {
      desktop: manifest.hostCompatibility?.desktop ?? '*',
      pluginApi: manifest.hostCompatibility?.pluginApi ?? '*',
      electron: '*',
      os: ['macos', 'windows', 'linux']
    },
    inject: {
      when: 'dom-ready',
      match: {
        origins: PLATFORM_ORIGINS[normalizedPlatform] ?? ['*'],
        paths: ['*']
      }
    },
    capabilities,
    permissions: {
      domAccess: 'full',
      network: ['platform-origin'],
      storage: ['plugin-cache'],
      debug: debugPermissions,
      responsePatch: false
    },
    activationPolicy: 'nextSession',
    checksums: {
      runtime: 'legacy-runtime-checksum-missing'
    }
  };
}

function mapArtifacts(artifacts: LegacyArtifactDescriptor[]): ArtifactRefV1[] {
  return artifacts.map((artifact) => ({
    kind: mapArtifactKind(artifact.type),
    url: artifact.url,
    checksum: artifact.sha256
  }));
}

function mapUpdateAction(action?: string): ResolvedPluginV1['updateAction'] {
  switch (action) {
    case 'install':
      return 'install';
    case 'upgrade':
      return 'upgrade';
    case 'remove':
      return 'rollback';
    default:
      return 'none';
  }
}

function mapResolvedPlugin(plugin: LegacyResolvedPlugin | LegacyPluginVersionDetails): ResolvedPluginV1 {
  const platform = plugin.manifest.platform || ('platform' in plugin ? plugin.platform : 'common');
  const manifest = mapManifest(plugin.manifest, platform);
  const artifacts = mapArtifacts(plugin.artifacts);

  return {
    pluginId: manifest.pluginId,
    platform,
    version: plugin.version,
    manifest: {
      ...manifest,
      checksums: mapChecksums(plugin.artifacts, plugin.integrity)
    },
    artifacts,
    integrity: {
      runtime: artifacts.find((item) => item.kind === 'script')?.checksum,
      styles: artifacts.find((item) => item.kind === 'style')?.checksum,
      assets: artifacts
        .filter((item) => item.kind === 'asset')
        .reduce<Record<string, string>>((result, item) => {
          result[item.url] = item.checksum;
          return result;
        }, {}),
      signature: plugin.integrity?.signature
    },
    activationPolicy: mapActivationPolicy(plugin),
    priority: 0,
    responsePatch: undefined,
    updateAction: 'updateAction' in plugin ? mapUpdateAction(plugin.updateAction) : 'none'
  };
}

function mapKt4ReleaseChannel(channel?: string): PluginManifestV1['releaseChannel'] {
  if (channel === 'beta' || channel === 'alpha' || channel === 'debug') {
    return channel;
  }
  return 'stable';
}

function mapKt4ExecutionTarget(target?: string): PluginExecutionTargetV1 {
  if (target === 'page-runtime') {
    return 'page-runtime';
  }
  return 'host-runtime';
}

function mapKt4ActivationPolicy(policy?: string): PluginActivationPolicyV1 {
  if (policy === 'reloadRequired' || policy === 'lazy') {
    return policy;
  }
  return 'nextSession';
}

function mapKt4TransportTap(manifest: Kt4PluginManifest): PluginManifestV1['transportTap'] | undefined {
  if (!manifest.transportTap?.enabled || !manifest.transportTap.whitelist?.length) {
    return undefined;
  }

  return {
    enabled: manifest.transportTap.enabled,
    whitelist: manifest.transportTap.whitelist.map((rule) => ({
      ruleId: rule.ruleId,
      channel: 'fetch',
      direction: rule.direction.filter(
        (item): item is 'request' | 'response' | 'open' | 'frame-in' | 'frame-out' | 'close' | 'error' =>
          item === 'request' ||
          item === 'response' ||
          item === 'open' ||
          item === 'frame-in' ||
          item === 'frame-out' ||
          item === 'close' ||
          item === 'error'
      ),
      match: {
        urlPattern: rule.match?.urlPattern
      },
      capture: {
        bodyMode: rule.capture.bodyMode === 'raw' ? 'raw' : rule.capture.bodyMode === 'none' ? 'none' : 'summary'
      }
    }))
  };
}

function mapKt4Artifacts(artifacts: Kt4ArtifactDescriptor[]): ArtifactRefV1[] {
  return artifacts.map((artifact) => ({
    kind: artifact.kind === 'style' || artifact.kind === 'asset' ? artifact.kind : 'script',
    url: artifact.url,
    checksum: artifact.checksum,
    signature: artifact.signature
  }));
}

function mapKt4ResolvedPlugin(plugin: Kt4ResolvedPlugin): ResolvedPluginV1 {
  const artifacts = mapKt4Artifacts(plugin.artifacts ?? []);
  const runtimeModes = (plugin.manifest.runtimeModes ?? []).filter(
    (item): item is 'official' | 'private' => item === 'official' || item === 'private'
  );
  const capabilities = (plugin.manifest.capabilities ?? []).filter(
    (item): item is PluginCapabilityNameV1 => KNOWN_CAPABILITIES.has(item as PluginCapabilityNameV1)
  );
  const debugPermissions = (plugin.manifest.permissions?.debug ?? []).filter(
    (item): item is 'runtime-log' | 'runtime-state' => item === 'runtime-log' || item === 'runtime-state'
  );

  return {
    pluginId: plugin.pluginId,
    platform: plugin.platform,
    version: plugin.version,
    manifest: {
      schemaVersion: '1.0',
      pluginId: plugin.manifest.pluginId,
      displayName: plugin.manifest.displayName ?? plugin.pluginId,
      kind: plugin.manifest.kind === 'common-runtime' ? 'common-runtime' : 'platform-adapter',
      platform: plugin.manifest.platform,
      version: plugin.manifest.version,
      releaseChannel: mapKt4ReleaseChannel(plugin.manifest.releaseChannel),
      runtimeModes: runtimeModes.length > 0 ? runtimeModes : ['official'],
      executionTarget: mapKt4ExecutionTarget(plugin.manifest.executionTarget),
      entry: {
        runtime: plugin.manifest.entry.runtime,
        styles: plugin.manifest.entry.styles
      },
      hostCompatibility: {
        desktop: plugin.manifest.hostCompatibility?.desktop ?? '*',
        pluginApi: plugin.manifest.hostCompatibility?.pluginApi ?? '*',
        electron: plugin.manifest.hostCompatibility?.electron ?? '*',
        os: (plugin.manifest.hostCompatibility?.os ?? []).filter(
          (item): item is 'macos' | 'windows' | 'linux' => item === 'macos' || item === 'windows' || item === 'linux'
        )
      },
      inject: {
        when: 'dom-ready',
        match: {
          origins: plugin.manifest.inject?.match?.origins ?? ['*'],
          paths: plugin.manifest.inject?.match?.paths ?? ['*']
        }
      },
      capabilities,
      permissions: {
        domAccess: 'full',
        network: ['platform-origin'],
        storage: ['plugin-cache'],
        debug: debugPermissions,
        responsePatch: Boolean(plugin.manifest.permissions?.responsePatch)
      },
      transportTap: mapKt4TransportTap(plugin.manifest),
      activationPolicy: mapKt4ActivationPolicy(plugin.activationPolicy ?? plugin.manifest.activationPolicy),
      checksums: {
        runtime: plugin.manifest.checksums.runtime,
        styles: plugin.manifest.checksums.styles,
        assets: plugin.manifest.checksums.assets
      }
    },
    artifacts,
    integrity: plugin.integrity,
    activationPolicy: mapKt4ActivationPolicy(plugin.activationPolicy ?? plugin.manifest.activationPolicy),
    priority: plugin.priority,
    responsePatch: plugin.responsePatch,
    updateAction:
      plugin.updateAction === 'install' || plugin.updateAction === 'upgrade' || plugin.updateAction === 'rollback'
        ? plugin.updateAction
        : 'none'
  };
}

function mapKt4TemplateVersion(template: Kt4PluginTemplateVersion): PluginTemplateVersionV1 {
  return {
    templateId: template.templateId,
    pluginId: template.pluginId,
    platform: template.platform,
    version: template.version,
    releaseChannel: mapKt4ReleaseChannel(template.releaseChannel),
    runtimeMode: template.runtimeMode === 'private' ? 'private' : 'official',
    status: template.status,
    isDefault: Boolean(template.isDefault),
    activationPolicy: mapKt4ActivationPolicy(template.activationPolicy),
    hostCompatibility: {
      desktop: template.hostCompatibility?.desktop ?? '*',
      pluginApi: template.hostCompatibility?.pluginApi ?? '*',
      electron: template.hostCompatibility?.electron ?? '*',
      os: (template.hostCompatibility?.os ?? []).filter(
        (item): item is 'macos' | 'windows' | 'linux' => item === 'macos' || item === 'windows' || item === 'linux'
      )
    },
    artifacts: template.artifacts ? mapKt4Artifacts(template.artifacts) : undefined,
    checksums: {
      runtime: template.checksums.runtime,
      styles: template.checksums.styles,
      assets: template.checksums.assets
    },
    operator: template.operator,
    note: template.note,
    updatedAt: template.updatedAt
  };
}

function normalizeRegistryQuery(
  input: Record<string, string | number | boolean | undefined>
): Record<string, string | number | boolean | undefined> {
  return Object.fromEntries(Object.entries(input).filter(([, value]) => value !== undefined && `${value}`.trim() !== ''));
}

export function createRegistryClient(options: RegistryClientOptions): RegistryClient {
  const [info, gateway] = createConfiguredGateway('kt4-plugin-registry', options);
  const [kt4Info, kt4Gateway] = createKt4ConfiguredGateway('kt4-plugin-service', options);
  const contractMode = options.contractMode ?? 'kt4';

  async function fetchArtifact(url: string, correlationId: string) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10_000);

    try {
      const baseUrl = contractMode === 'kt4' ? kt4Info.baseUrl : info.baseUrl;
      const response = await businessDnsFetch(
        new URL(url, baseUrl),
        {
          method: 'GET',
          headers: sanitizeHttpHeaders({
            'X-Correlation-Id': correlationId,
            ...(contractMode === 'kt4'
              ? {
                  'X-Trace-ID': correlationId
                }
              : {})
          }),
          signal: controller.signal
        },
        { baseFetch: options.fetchImpl }
      );

      if (!response.ok) {
        throw new Error(`registry_artifact_fetch_failed:${response.status}`);
      }

      return await response.text();
    } finally {
      clearTimeout(timeout);
    }
  }

  async function fetchResolvedVersion(pluginId: string, version: string, correlationId: string) {
    if (contractMode === 'kt4') {
      return undefined;
    }
    const response = await gateway.send<never, LegacyPluginVersionDetails>(
      createGetRequest(`/api/plugin-registry/v1/plugins/${pluginId}/versions/${version}`, correlationId)
    );
    if (!response.success) {
      throw new Error(response.error ?? 'registry_version_fetch_failed');
    }
    return response.data ? mapResolvedPlugin(response.data) : undefined;
  }

  return {
    info() {
      return contractMode === 'kt4' ? kt4Info : info;
    },
    async resolve(request, correlationId) {
      if (contractMode === 'kt4') {
        const response = await kt4Gateway.send<RegistryResolveRequestV1, Kt4ResolveResponse>({
          method: 'POST',
          endpoint: '/api/v1/plugins/resolve',
          correlationId,
          payload: request
        });
        if (!response.success || !response.data) {
          throw new Error(response.error ?? response.code ?? 'kt4_plugin_resolve_failed');
        }
        return {
          schemaVersion: '1.0',
          resolvedAt: response.data.resolvedAt,
          expiresAt: response.data.expiresAt,
          plugins: (response.data.plugins ?? []).map(mapKt4ResolvedPlugin),
          revokedPlugins: response.data.revokedPlugins ?? [],
          templateVersions: (response.data.templateVersions ?? []).map(mapKt4TemplateVersion)
        };
      }

      const legacyRequest: LegacyRegistryResolveRequest = {
        desktop: {
          version: request.desktopVersion,
          pluginApiVersion: request.pluginApiVersion,
          releaseChannel: request.releaseChannel,
          mode: request.runtimeMode
        },
        device: {
          deviceId: request.deviceId,
          os: request.os,
          arch: request.arch
        },
        actor: {
          userId: request.userId,
          teamId: request.teamId,
          tenantId: request.tenantId
        },
        workspace: {
          platforms: request.platforms
        },
        installed: []
      };

      const response = await gateway.send<LegacyRegistryResolveRequest, LegacyRegistryResolveResponse>(
        createPostRequest('/api/plugin-registry/v1/resolve', correlationId, legacyRequest)
      );
      if (!response.success || !response.data) {
        throw new Error(response.error ?? 'registry_resolve_failed');
      }
      return {
        schemaVersion: '1.0',
        resolvedAt: response.data.resolvedAt,
        expiresAt: response.data.expiresAt,
        plugins: (response.data.plugins ?? []).map(mapResolvedPlugin),
        revokedPlugins: (response.data.revokedPlugins ?? []).map((item) => item.pluginId)
      };
    },
    async listTemplateVersions(filter, correlationId) {
      if (contractMode !== 'kt4') {
        return [];
      }
      const response = await kt4Gateway.send<never, Kt4TemplateVersionListResponse>({
        method: 'GET',
        endpoint: '/api/v1/plugins/template-versions',
        correlationId,
        query: normalizeRegistryQuery({
          pluginId: filter.pluginId,
          platform: filter.platform,
          releaseChannel: filter.releaseChannel,
          runtimeMode: filter.runtimeMode,
          status: filter.status
        })
      });
      if (!response.success || !response.data) {
        throw new Error(response.error ?? response.code ?? 'kt4_plugin_template_versions_fetch_failed');
      }
      return (response.data.items ?? []).map(mapKt4TemplateVersion);
    },
    async reportRuntimeState(request, correlationId) {
      if (contractMode !== 'kt4') {
        throw new Error('registry_runtime_state_report_unavailable');
      }
      const response = await kt4Gateway.send<RegistryRuntimeStateReportRequestV1, RegistryRuntimeStateSnapshotV1>({
        method: 'POST',
        endpoint: '/api/v1/plugins/runtime-states',
        correlationId,
        payload: request
      });
      if (!response.success || !response.data) {
        throw new Error(response.error ?? response.code ?? 'kt4_plugin_runtime_state_report_failed');
      }
      return response.data;
    },
    async listRuntimeStates(filter, correlationId) {
      if (contractMode !== 'kt4') {
        return [];
      }
      const response = await kt4Gateway.send<never, RegistryRuntimeStateListResponseV1>({
        method: 'GET',
        endpoint: '/api/v1/plugins/runtime-states',
        correlationId,
        query: normalizeRegistryQuery({
          deviceId: filter.deviceId,
          userId: filter.userId,
          pluginId: filter.pluginId,
          platform: filter.platform
        })
      });
      if (!response.success || !response.data) {
        throw new Error(response.error ?? response.code ?? 'kt4_plugin_runtime_states_fetch_failed');
      }
      return response.data.items ?? [];
    },
    async getPlugin(pluginId, correlationId) {
      if (contractMode === 'kt4') {
        void pluginId;
        void correlationId;
        return undefined;
      }
      const response = await gateway.send<never, LegacyPluginSummary>(createGetRequest(`/api/plugin-registry/v1/plugins/${pluginId}`, correlationId));
      if (!response.success) {
        throw new Error(response.error ?? 'registry_plugin_fetch_failed');
      }
      if (!response.data?.latestPublishedVersion) {
        return undefined;
      }
      return fetchResolvedVersion(pluginId, response.data.latestPublishedVersion, correlationId);
    },
    async getVersion(pluginId, version, correlationId) {
      return fetchResolvedVersion(pluginId, version, correlationId);
    },
    async getArtifact(url, correlationId) {
      return fetchArtifact(url, correlationId);
    }
  };
}
