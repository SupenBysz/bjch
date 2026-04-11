import type { PluginSignalSubscriptionV1, PluginTransportTapConfigV1 } from './plugin-transport';

export type RuntimeModeV1 = 'official' | 'private';
export type ReleaseChannelV1 = 'stable' | 'beta' | 'alpha' | 'debug';
export type PluginKindV1 = 'platform-adapter' | 'common-runtime';
export type PluginPlatformV1 = 'common' | 'telegram' | 'whatsapp' | 'line' | string;
export type PluginInjectWhenV1 = 'dom-ready';
export type PluginActivationPolicyV1 = 'nextSession' | 'reloadRequired' | 'lazy';
export type PluginExecutionTargetV1 = 'host-runtime' | 'page-runtime';
export type HostOsV1 = 'macos' | 'windows' | 'linux';
export type ArtifactKindV1 = 'script' | 'style' | 'asset';

export type PluginCapabilityNameV1 =
  | 'session.getActive'
  | 'session.updateState'
  | 'identity.upsert'
  | 'conversation.emit'
  | 'outgoing.prepare'
  | 'sendGate.evaluate'
  | 'translation.request'
  | 'contacts.query'
  | 'storage.get'
  | 'storage.set'
  | 'storage.remove'
  | 'debug.log'
  | 'debug.state';

export type PluginPermissionDomAccessV1 = 'full';
export type PluginPermissionNetworkScopeV1 = 'platform-origin';
export type PluginPermissionStorageScopeV1 = 'plugin-cache';
export type PluginPermissionDebugScopeV1 = 'runtime-log' | 'runtime-state';

export interface ArtifactRefV1 {
  kind: ArtifactKindV1;
  url: string;
  checksum: string;
  signature?: string;
}

export interface PluginEntryPointV1 {
  runtime: string;
  styles?: string;
}

export interface PluginHostCompatibilityV1 {
  desktop: string;
  pluginApi: string;
  electron: string;
  os: HostOsV1[];
}

export interface PluginInjectMatchV1 {
  origins: string[];
  paths: string[];
}

export interface PluginInjectConfigV1 {
  when: PluginInjectWhenV1;
  match: PluginInjectMatchV1;
  dependsOn?: string[];
}

export interface PluginPermissionSetV1 {
  domAccess: PluginPermissionDomAccessV1;
  network: PluginPermissionNetworkScopeV1[];
  storage: PluginPermissionStorageScopeV1[];
  debug: PluginPermissionDebugScopeV1[];
  responsePatch: boolean;
}

export interface PluginChecksumsV1 {
  runtime: string;
  styles?: string;
  assets?: Record<string, string>;
}

export interface PluginManifestV1 {
  schemaVersion: '1.0';
  pluginId: string;
  displayName: string;
  kind: PluginKindV1;
  platform: PluginPlatformV1;
  version: string;
  releaseChannel: ReleaseChannelV1;
  runtimeModes: RuntimeModeV1[];
  executionTarget: PluginExecutionTargetV1;
  entry: PluginEntryPointV1;
  hostCompatibility: PluginHostCompatibilityV1;
  inject: PluginInjectConfigV1;
  capabilities: PluginCapabilityNameV1[];
  permissions: PluginPermissionSetV1;
  transportTap?: PluginTransportTapConfigV1;
  signalSubscriptions?: PluginSignalSubscriptionV1[];
  activationPolicy: PluginActivationPolicyV1;
  checksums: PluginChecksumsV1;
}
