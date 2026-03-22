import type { ModuleDescriptor, ModuleHost, ModuleRuntimeHandle } from '@kt3/module-host';
import { createModuleHostSkeleton } from '@kt3/module-host';
import type { PluginHost, PluginLoadPlan, PluginRuntimeHandle } from '@kt3/plugin-host';
import { createPluginHostSkeleton } from '@kt3/plugin-host';
import type { DebugAgent, RuntimeSnapshot } from '@kt3/debug-agent';
import { createDebugAgentSkeleton } from '@kt3/debug-agent';
import type { ConversationPipeline } from '@kt3/conversation-pipeline';
import { createConversationPipelineSkeleton } from '@kt3/conversation-pipeline';
import type { ProxyAssignmentMode } from '@kt3/proxy';
import type { TranslationProviderId } from '@kt3/translation';

export interface HostIdentity {
  appName: string;
  appVersion: string;
  deviceId: string;
}

export interface HostBootstrapOptions {
  mode: 'development' | 'production' | 'test';
  runtimeMode: 'official' | 'private';
}

export interface HostRuntimeContext {
  identity: HostIdentity;
  options: HostBootstrapOptions;
}

export interface HostServiceEndpoint {
  serviceName: string;
  baseUrl: string;
}

export interface HostTranslationSnapshot {
  primaryProvider: TranslationProviderId;
  fallbackProvider?: TranslationProviderId;
}

export interface HostProxySnapshot {
  mode: ProxyAssignmentMode;
  selectedNodeId?: string | null;
  candidateNodeIds: string[];
}

export interface HostConversationPipelineSnapshot {
  attached: boolean;
  sendGateDefaultMode: 'assist' | 'warn' | 'strict';
}

export interface HostRuntimeBootstrap {
  modules?: ModuleDescriptor[];
  plugins?: PluginLoadPlan[];
  translation?: HostTranslationSnapshot;
  proxy?: HostProxySnapshot;
  services?: HostServiceEndpoint[];
}

export interface HostRuntimeSnapshot {
  identity: HostIdentity;
  options: HostBootstrapOptions;
  services: HostServiceEndpoint[];
  modules: ModuleRuntimeHandle[];
  plugins: PluginRuntimeHandle[];
  debug: RuntimeSnapshot;
  translation?: HostTranslationSnapshot;
  proxy?: HostProxySnapshot;
  conversationPipeline: HostConversationPipelineSnapshot;
}

export interface HostRuntime {
  context: HostRuntimeContext;
  start(): Promise<void>;
  stop(): Promise<void>;
  snapshot(): Promise<HostRuntimeSnapshot>;
}

export interface HostRuntimeDependencies {
  moduleHost?: ModuleHost;
  pluginHost?: PluginHost;
  debugAgent?: DebugAgent;
  conversationPipeline?: ConversationPipeline;
}

export function createHostRuntimeSkeleton(
  context: HostRuntimeContext,
  bootstrap: HostRuntimeBootstrap = {},
  dependencies: HostRuntimeDependencies = {}
): HostRuntime {
  const moduleHost = dependencies.moduleHost ?? createModuleHostSkeleton();
  const pluginHost = dependencies.pluginHost ?? createPluginHostSkeleton();
  const debugAgent = dependencies.debugAgent ?? createDebugAgentSkeleton();
  const conversationPipeline = dependencies.conversationPipeline ?? createConversationPipelineSkeleton();

  let started = false;
  let moduleHandles: ModuleRuntimeHandle[] = [];
  let pluginHandles: PluginRuntimeHandle[] = [];

  return {
    context,
    async start() {
      if (started) {
        return;
      }

      moduleHandles = [];
      for (const descriptor of bootstrap.modules ?? []) {
        moduleHandles.push(await moduleHost.register(descriptor));
      }

      pluginHandles = [];
      for (const plan of bootstrap.plugins ?? []) {
        pluginHandles.push(await pluginHost.load(plan));
      }

      started = true;
      return;
    },
    async stop() {
      if (!started) {
        return;
      }

      for (const handle of [...pluginHandles].reverse()) {
        await pluginHost.unload(handle);
      }
      pluginHandles = [];

      for (const handle of [...moduleHandles].reverse()) {
        await moduleHost.unload(handle.moduleId);
      }
      moduleHandles = [];

      started = false;
      return;
    },
    async snapshot() {
      const debug = await debugAgent.snapshot();

      return {
        identity: context.identity,
        options: context.options,
        services: bootstrap.services ?? [],
        modules: moduleHandles,
        plugins: pluginHandles,
        debug,
        translation: bootstrap.translation,
        proxy: bootstrap.proxy,
        conversationPipeline: {
          attached: Boolean(conversationPipeline),
          sendGateDefaultMode: 'assist'
        }
      };
    }
  };
}
