import type { PluginPreparedArtifacts } from '@kt4/plugin-host';
import { getLocalPilotPluginDefinitions } from './local-plugin-registry';

export interface LocalPilotArtifactMetadata {
  pluginId: string;
  kind: string;
  platform: string;
  hasPreparedArtifacts: boolean;
  runtimeBytes: number;
  stylesBytes: number;
  totalBytes: number;
}

function emptyMetadata(pluginId: string, kind: string, platform: string): LocalPilotArtifactMetadata {
  return {
    pluginId,
    kind,
    platform,
    hasPreparedArtifacts: false,
    runtimeBytes: 0,
    stylesBytes: 0,
    totalBytes: 0
  };
}

export function buildLocalPilotArtifactMetadataFromPreparedArtifacts(
  pluginId: string,
  kind: string,
  platform: string,
  preparedArtifacts?: PluginPreparedArtifacts | null
): LocalPilotArtifactMetadata {
  if (!preparedArtifacts) {
    return emptyMetadata(pluginId, kind, platform);
  }
  const runtimeBytes = preparedArtifacts.runtimeBytes ?? Buffer.byteLength(preparedArtifacts.runtime ?? '', 'utf8');
  const stylesBytes = preparedArtifacts.stylesBytes ?? Buffer.byteLength(preparedArtifacts.styles ?? '', 'utf8');
  return {
    pluginId,
    kind,
    platform,
    hasPreparedArtifacts: true,
    runtimeBytes,
    stylesBytes,
    totalBytes: runtimeBytes + stylesBytes
  };
}

export function collectLocalPilotArtifactMetadata(): LocalPilotArtifactMetadata[] {
  return getLocalPilotPluginDefinitions().map((definition) =>
    buildLocalPilotArtifactMetadataFromPreparedArtifacts(
      definition.pluginId,
      definition.kind,
      definition.pluginPlatform,
      definition.createPreparedArtifacts?.()
    )
  );
}
