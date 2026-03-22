import type { ResolvedPluginV1 } from '@kt3/contracts';

export interface PluginLoadPlan {
  plugin: ResolvedPluginV1;
  targetViewId: string;
}

export interface PluginRuntimeHandle {
  pluginId: string;
  version: string;
  targetViewId: string;
}

export interface PluginHost {
  load(plan: PluginLoadPlan): Promise<PluginRuntimeHandle>;
  unload(handle: PluginRuntimeHandle): Promise<void>;
}

export function createPluginHostSkeleton(): PluginHost {
  return {
    async load(plan) {
      return {
        pluginId: plan.plugin.pluginId,
        version: plan.plugin.version,
        targetViewId: plan.targetViewId
      };
    },
    async unload() {
      return;
    }
  };
}
