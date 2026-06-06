import type {
  ArtifactRefV1,
  HostOsV1,
  PluginActivationPolicyV1,
  PluginChecksumsV1,
  PluginHostCompatibilityV1,
  PluginManifestV1,
  ReleaseChannelV1,
  RuntimeModeV1
} from './plugin-manifest';

export type PluginUpdateActionV1 = 'none' | 'install' | 'upgrade' | 'rollback';
export type ResponsePatchResourceTypeV1 = 'document' | 'script' | 'xhr' | 'fetch' | 'style';

export interface PluginResponsePatchRuleV1 {
  ruleId: string;
  resourceType: ResponsePatchResourceTypeV1;
  matchPattern: string;
  artifact?: ArtifactRefV1;
}

export interface PluginResponsePatchV1 {
  enabled: boolean;
  rules: PluginResponsePatchRuleV1[];
}

export interface PluginIntegrityV1 {
  runtime?: string;
  styles?: string;
  assets?: Record<string, string>;
  signature?: string;
}

export interface InstalledPluginStateV1 {
  pluginId: string;
  platform?: string;
  version: string;
  checksum?: string;
  status?: string;
  source?: string;
  runtimeMode?: RuntimeModeV1 | string;
  lastActivatedAt?: string;
}

export interface RegistryResolveRequestV1 {
  desktopVersion: string;
  pluginApiVersion: string;
  releaseChannel: ReleaseChannelV1;
  runtimeMode: RuntimeModeV1;
  platforms: string[];
  electronVersion?: string;
  os?: HostOsV1;
  arch?: string;
  deviceId?: string;
  userId?: string;
  teamId?: string;
  tenantId?: string;
  workspaceSessionId?: string;
  capabilities?: string[];
  installedPlugins?: InstalledPluginStateV1[];
}

export interface ResolvedPluginV1 {
  pluginId: string;
  platform: string;
  version: string;
  manifest: PluginManifestV1;
  artifacts: ArtifactRefV1[];
  integrity?: PluginIntegrityV1;
  activationPolicy: PluginActivationPolicyV1;
  priority?: number;
  responsePatch?: PluginResponsePatchV1;
  updateAction: PluginUpdateActionV1;
}

export interface PluginTemplateVersionV1 {
  templateId: string;
  pluginId: string;
  platform: string;
  version: string;
  releaseChannel: ReleaseChannelV1 | string;
  runtimeMode: RuntimeModeV1 | string;
  status: 'active' | 'disabled' | string;
  isDefault: boolean;
  activationPolicy?: PluginActivationPolicyV1 | string;
  hostCompatibility: PluginHostCompatibilityV1;
  artifacts?: ArtifactRefV1[];
  checksums: PluginChecksumsV1;
  operator?: string;
  note?: string;
  updatedAt: string;
}

export interface PluginTemplateVersionFilterV1 {
  pluginId?: string;
  platform?: string;
  releaseChannel?: ReleaseChannelV1 | string;
  runtimeMode?: RuntimeModeV1 | string;
  status?: string;
}

export interface RegistryResolveResponseV1 {
  schemaVersion: '1.0';
  resolvedAt: string;
  expiresAt?: string;
  plugins: ResolvedPluginV1[];
  revokedPlugins?: string[];
  templateVersions?: PluginTemplateVersionV1[];
}

export interface RegistryRuntimePluginStateV1 {
  pluginId: string;
  platform?: string;
  installedVersion?: string;
  effectiveVersion?: string;
  templateVersion?: string;
  status: string;
  source?: string;
  reason?: string;
  lastError?: string;
  cacheVersion?: string;
  sessionPreserved?: boolean;
  updatedAt?: string;
}

export interface RegistryRuntimeStateReportRequestV1 {
  deviceId: string;
  userId?: string;
  username?: string;
  tenantId?: string;
  teamId?: string;
  workspaceSessionId?: string;
  desktopVersion: string;
  pluginApiVersion: string;
  os?: HostOsV1 | string;
  arch?: string;
  plugins: RegistryRuntimePluginStateV1[];
  reportedAt?: string;
}

export interface RegistryRuntimeStateSnapshotV1 {
  reportId: string;
  deviceId: string;
  userId?: string;
  username?: string;
  tenantId?: string;
  teamId?: string;
  workspaceSessionId?: string;
  desktopVersion: string;
  pluginApiVersion: string;
  os?: HostOsV1 | string;
  arch?: string;
  plugins: RegistryRuntimePluginStateV1[];
  reportedAt: string;
}

export interface RegistryRuntimeStateFilterV1 {
  deviceId?: string;
  userId?: string;
  pluginId?: string;
  platform?: string;
}

export interface RegistryRuntimeStateListResponseV1 {
  items: RegistryRuntimeStateSnapshotV1[];
}
