import type {
  PluginActivationPolicyV1,
  PluginExecutionContextV1,
  PluginHostApiV1,
  PluginLifecycleEventV1,
  PluginLifecycleStageV1,
  ResolvedPluginV1
} from '@kt3/contracts';

export type PluginLoadSource = 'registry' | 'debug-override' | 'local-fallback';

export interface PluginLoadPlan {
  plugin: ResolvedPluginV1;
  targetViewId: string;
  targetPlatform: string;
  executionContext: PluginExecutionContextV1;
  hostApi: PluginHostApiV1;
  source: PluginLoadSource;
  adapter?: PluginRuntimeAdapter;
}

export interface PluginRuntimeHandle {
  handleId: string;
  pluginId: string;
  version: string;
  platform: string;
  targetViewId: string;
  targetPlatform: string;
  source: PluginLoadSource;
  activationPolicy: PluginActivationPolicyV1;
  runtimeMode: PluginExecutionContextV1['runtimeMode'];
  lifecycleStages: PluginLifecycleStageV1[];
}

export interface PluginRuntimeAdapter {
  bootstrap(args: { context: PluginExecutionContextV1; hostApi: PluginHostApiV1 }): Promise<void>;
  dispose?(args: { context: PluginExecutionContextV1; hostApi: PluginHostApiV1 }): Promise<void>;
}

export interface PluginHost {
  load(plan: PluginLoadPlan): Promise<PluginRuntimeHandle>;
  unload(handle: PluginRuntimeHandle): Promise<void>;
}

export function createPluginHostSkeleton(): PluginHost {
  const handles = new Map<string, { handle: PluginRuntimeHandle; hostApi: PluginHostApiV1; adapter?: PluginRuntimeAdapter; context: PluginExecutionContextV1 }>();
  let handleSequence = 0;

  async function emitLifecycle(
    plan: Pick<PluginLoadPlan, 'hostApi' | 'executionContext'>,
    handle: PluginRuntimeHandle,
    stage: PluginLifecycleStageV1
  ) {
    handle.lifecycleStages.push(stage);

    const event: PluginLifecycleEventV1 = {
      stage,
      context: plan.executionContext,
      occurredAt: new Date().toISOString()
    };

    await plan.hostApi.emitLifecycle(event);
  }

  return {
    async load(plan) {
      const handle: PluginRuntimeHandle = {
        handleId: `${plan.plugin.pluginId}:${plan.targetViewId}:${++handleSequence}`,
        pluginId: plan.plugin.pluginId,
        version: plan.plugin.version,
        platform: plan.plugin.platform,
        targetViewId: plan.targetViewId,
        targetPlatform: plan.targetPlatform,
        source: plan.source,
        activationPolicy: plan.plugin.activationPolicy,
        runtimeMode: plan.executionContext.runtimeMode,
        lifecycleStages: []
      };

      await emitLifecycle(plan, handle, 'bootstrap');
      await plan.adapter?.bootstrap({
        context: plan.executionContext,
        hostApi: plan.hostApi
      });
      await emitLifecycle(plan, handle, 'attach');
      await emitLifecycle(plan, handle, 'ready');

      handles.set(handle.handleId, {
        handle,
        hostApi: plan.hostApi,
        adapter: plan.adapter,
        context: plan.executionContext
      });

      return handle;
    },
    async unload(handle) {
      const loaded = handles.get(handle.handleId);
      if (!loaded) {
        return;
      }

      await loaded.hostApi.emitLifecycle({
        stage: 'suspend',
        context: loaded.context,
        occurredAt: new Date().toISOString()
      });
      loaded.handle.lifecycleStages.push('suspend');

      await loaded.adapter?.dispose?.({
        context: loaded.context,
        hostApi: loaded.hostApi
      });

      await loaded.hostApi.emitLifecycle({
        stage: 'dispose',
        context: loaded.context,
        occurredAt: new Date().toISOString()
      });
      loaded.handle.lifecycleStages.push('dispose');

      handles.delete(handle.handleId);
    }
  };
}
