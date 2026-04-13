import type { PluginKindV1, PluginPlatformV1, ResolvedPluginV1 } from '@kt3/contracts';
import type { PluginPreparedArtifacts, PluginRuntimeAdapter } from '@kt3/plugin-host';
import { createCommonRuntimePilotAdapter, createCommonRuntimePilotResolvedPlugin } from './common-runtime-pilot';
import {
  createCommonRuntimeCorePilotPreparedArtifacts,
  createTelegramPilotPreparedArtifacts,
  createWhatsAppPilotPreparedArtifacts
} from './local-plugin-artifacts';
import { createLinePilotAdapter, createLinePilotResolvedPlugin } from './line-pilot';
import { createTelegramPilotAdapter, createTelegramPilotResolvedPlugin } from './telegram-pilot';
import { createWhatsAppPilotAdapter, createWhatsAppPilotResolvedPlugin } from './whatsapp-pilot';

export type LocalPilotPlatform = 'telegram' | 'whatsapp' | 'line';

interface LocalPilotPluginDefinitionBase {
  pluginId: string;
  kind: PluginKindV1;
  pluginPlatform: PluginPlatformV1;
  createResolvedPlugin: () => ResolvedPluginV1;
  createAdapter: () => PluginRuntimeAdapter;
  createPreparedArtifacts?: () => PluginPreparedArtifacts;
}

export interface LocalPilotPlatformAdapterDefinition extends LocalPilotPluginDefinitionBase {
  kind: 'platform-adapter';
  pluginPlatform: LocalPilotPlatform;
}

export interface LocalPilotCommonRuntimeDefinition extends LocalPilotPluginDefinitionBase {
  kind: 'common-runtime';
  pluginPlatform: 'common';
}

export type LocalPilotPluginDefinition = LocalPilotPlatformAdapterDefinition | LocalPilotCommonRuntimeDefinition;

const localPilotPluginDefinitions: LocalPilotPluginDefinition[] = [
  {
    pluginId: 'common-runtime-core',
    kind: 'common-runtime',
    pluginPlatform: 'common',
    createResolvedPlugin: createCommonRuntimePilotResolvedPlugin,
    createAdapter: createCommonRuntimePilotAdapter,
    createPreparedArtifacts: createCommonRuntimeCorePilotPreparedArtifacts
  },
  {
    pluginId: 'telegram-adapter',
    kind: 'platform-adapter',
    pluginPlatform: 'telegram',
    createResolvedPlugin: createTelegramPilotResolvedPlugin,
    createAdapter: createTelegramPilotAdapter,
    createPreparedArtifacts: createTelegramPilotPreparedArtifacts
  },
  {
    pluginId: 'whatsapp-adapter',
    kind: 'platform-adapter',
    pluginPlatform: 'whatsapp',
    createResolvedPlugin: createWhatsAppPilotResolvedPlugin,
    createAdapter: createWhatsAppPilotAdapter,
    createPreparedArtifacts: createWhatsAppPilotPreparedArtifacts
  },
  {
    pluginId: 'line-adapter',
    kind: 'platform-adapter',
    pluginPlatform: 'line',
    createResolvedPlugin: createLinePilotResolvedPlugin,
    createAdapter: createLinePilotAdapter
  }
];

export function getLocalPilotPluginDefinitions() {
  return [...localPilotPluginDefinitions];
}

export function getLocalPilotPlatformAdapterDefinitions() {
  return localPilotPluginDefinitions.filter(
    (definition): definition is LocalPilotPlatformAdapterDefinition => definition.kind === 'platform-adapter'
  );
}

export function getLocalPilotPluginById(pluginId: string) {
  return localPilotPluginDefinitions.find((definition) => definition.pluginId === pluginId);
}

export function getLocalPilotPluginByPlatform(platform: string) {
  return getLocalPilotPlatformAdapterDefinitions().find((definition) => definition.pluginPlatform === platform);
}

export function getLocalPilotPreparedArtifacts(pluginId: string) {
  return getLocalPilotPluginById(pluginId)?.createPreparedArtifacts?.();
}
