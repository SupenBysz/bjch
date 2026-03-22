import type { PluginManifestV1, ReleaseChannelV1, RuntimeModeV1, ArtifactRefV1 } from './plugin-manifest';

export interface RegistryResolveRequestV1 {
  desktopVersion: string;
  pluginApiVersion: string;
  releaseChannel: ReleaseChannelV1;
  runtimeMode: RuntimeModeV1;
  teamId?: string;
  tenantId?: string;
  platforms: string[];
}

export interface ResolvedPluginV1 {
  pluginId: string;
  platform: string;
  version: string;
  manifest: PluginManifestV1;
  artifacts: ArtifactRefV1[];
  updateAction: 'none' | 'install' | 'upgrade' | 'rollback';
}

export interface RegistryResolveResponseV1 {
  resolvedAt: string;
  plugins: ResolvedPluginV1[];
}
