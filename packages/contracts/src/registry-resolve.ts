import type {
  ArtifactRefV1,
  HostOsV1,
  PluginActivationPolicyV1,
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

export interface RegistryResolveResponseV1 {
  schemaVersion: '1.0';
  resolvedAt: string;
  expiresAt?: string;
  plugins: ResolvedPluginV1[];
  revokedPlugins?: string[];
}
