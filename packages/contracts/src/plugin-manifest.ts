export type RuntimeModeV1 = 'official' | 'private';
export type ReleaseChannelV1 = 'stable' | 'beta' | 'alpha' | 'debug';

export interface ArtifactRefV1 {
  kind: 'script' | 'style' | 'asset';
  url: string;
  checksum: string;
}

export interface PluginManifestV1 {
  pluginId: string;
  platform: string;
  version: string;
  entry: string;
  style?: string;
  hostVersionRange: string;
  pluginApiVersion: string;
  capabilities: string[];
  permissions: string[];
  checksum: string;
  signature?: string;
  releaseChannel: ReleaseChannelV1;
  runtimeModes: RuntimeModeV1[];
}
