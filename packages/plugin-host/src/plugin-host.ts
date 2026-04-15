import { Script, createContext } from 'node:vm';
import type {
  PluginActivationPolicyV1,
  PluginExecutionContextV1,
  PluginHostApiV1,
  PluginLifecycleEventV1,
  PluginLifecycleStageV1,
  ResolvedPluginV1
} from '@kt4/contracts';

export type PluginLoadSource = 'registry' | 'debug-override' | 'local-fallback';
export type PluginExecutionPath =
  | 'artifact-runtime'
  | 'local-adapter'
  | 'artifact-runtime-fallback'
  | 'page-runtime';
export type PluginArtifactExecutionFailureReason =
  | 'artifact-missing-runtime'
  | 'artifact-invalid-entry'
  | 'artifact-evaluation-failed'
  | 'artifact-bootstrap-failed';

export interface PluginPreparedArtifacts {
  preparedAt: string;
  runtime: string;
  runtimeBytes: number;
  styles?: string;
  stylesBytes?: number;
}

export interface PluginLoadPlan {
  plugin: ResolvedPluginV1;
  targetViewId: string;
  targetPlatform: string;
  executionContext: PluginExecutionContextV1;
  hostApi: PluginHostApiV1;
  source: PluginLoadSource;
  preparedArtifacts?: PluginPreparedArtifacts;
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
  executionPath: PluginExecutionPath;
  artifactExecutionError?: string;
  artifactExecutionFailureReason?: PluginArtifactExecutionFailureReason;
  activationPolicy: PluginActivationPolicyV1;
  runtimeMode: PluginExecutionContextV1['runtimeMode'];
  lifecycleStages: PluginLifecycleStageV1[];
}

export interface PluginRuntimeAdapter {
  bootstrap(args: {
    plugin: ResolvedPluginV1;
    source: PluginLoadSource;
    preparedArtifacts?: PluginPreparedArtifacts;
    context: PluginExecutionContextV1;
    hostApi: PluginHostApiV1;
  }): Promise<void>;
  dispose?(args: {
    plugin: ResolvedPluginV1;
    source: PluginLoadSource;
    preparedArtifacts?: PluginPreparedArtifacts;
    context: PluginExecutionContextV1;
    hostApi: PluginHostApiV1;
  }): Promise<void>;
}

export interface PluginHost {
  load(plan: PluginLoadPlan): Promise<PluginRuntimeHandle>;
  unload(handle: PluginRuntimeHandle): Promise<void>;
}

interface ArtifactRuntimeModule {
  bootstrap?: (args: {
    plugin: ResolvedPluginV1;
    source: PluginLoadSource;
    preparedArtifacts?: PluginPreparedArtifacts;
    context: PluginExecutionContextV1;
    hostApi: PluginHostApiV1;
  }) => Promise<void> | void;
  dispose?: (args: {
    plugin: ResolvedPluginV1;
    source: PluginLoadSource;
    preparedArtifacts?: PluginPreparedArtifacts;
    context: PluginExecutionContextV1;
    hostApi: PluginHostApiV1;
  }) => Promise<void> | void;
}

class PluginArtifactExecutionError extends Error {
  readonly reason: PluginArtifactExecutionFailureReason;

  constructor(reason: PluginArtifactExecutionFailureReason, message: string) {
    super(message);
    this.name = 'PluginArtifactExecutionError';
    this.reason = reason;
  }
}

function resolveArtifactRuntimeModule(candidate: unknown): ArtifactRuntimeModule | undefined {
  if (!candidate || typeof candidate !== 'object') {
    return undefined;
  }

  const runtime = candidate as Record<string, unknown>;
  const bootstrap = runtime.bootstrap;
  const dispose = runtime.dispose;

  if (typeof bootstrap !== 'function') {
    return undefined;
  }

  return {
    bootstrap: bootstrap as ArtifactRuntimeModule['bootstrap'],
    dispose: typeof dispose === 'function' ? (dispose as ArtifactRuntimeModule['dispose']) : undefined
  };
}

function evaluateArtifactRuntimeModule(plan: PluginLoadPlan): ArtifactRuntimeModule {
  if (!plan.preparedArtifacts?.runtime) {
    throw new PluginArtifactExecutionError(
      'artifact-missing-runtime',
      'plugin_runtime_artifact_missing'
    );
  }

  const moduleRecord: { exports: Record<string, unknown> } = { exports: {} };
  let definedRuntime: unknown;

  const runtimeRegistry = {
    define(runtime: unknown) {
      definedRuntime = runtime;
    }
  };

  const sandbox = {
    module: moduleRecord,
    exports: moduleRecord.exports,
    console,
    KT4Runtime: runtimeRegistry,
    KT3Runtime: runtimeRegistry
  } as Record<string, unknown>;
  sandbox.globalThis = sandbox;

  const context = createContext(sandbox, {
    name: `kt3-plugin:${plan.plugin.pluginId}`,
    codeGeneration: {
      strings: false,
      wasm: false
    },
    microtaskMode: 'afterEvaluate'
  });

  const script = new Script(plan.preparedArtifacts.runtime, {
    filename: `${plan.plugin.pluginId}:${plan.source}:runtime.js`
  });

  try {
    script.runInContext(context, {
      timeout: 250,
      displayErrors: true,
      breakOnSigint: false
    });
  } catch (error) {
    throw new PluginArtifactExecutionError(
      'artifact-evaluation-failed',
      error instanceof Error ? error.message : 'plugin_runtime_artifact_evaluation_failed'
    );
  }

  const moduleExport =
    resolveArtifactRuntimeModule(moduleRecord.exports) ??
    resolveArtifactRuntimeModule((moduleRecord.exports as Record<string, unknown>).default) ??
    resolveArtifactRuntimeModule(definedRuntime);

  if (!moduleExport) {
    throw new PluginArtifactExecutionError(
      'artifact-invalid-entry',
      'plugin_runtime_artifact_invalid_entry'
    );
  }

  return moduleExport;
}

export function createPluginHostSkeleton(): PluginHost {
  const handles = new Map<
    string,
    {
      handle: PluginRuntimeHandle;
      plugin: ResolvedPluginV1;
      preparedArtifacts?: PluginPreparedArtifacts;
      hostApi: PluginHostApiV1;
      adapter?: PluginRuntimeAdapter;
      artifactRuntime?: ArtifactRuntimeModule;
      context: PluginExecutionContextV1;
    }
  >();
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
      console.info('[plugin-host] load:start', {
        pluginId: plan.plugin.pluginId,
        targetPlatform: plan.targetPlatform,
        source: plan.source,
        executionTarget: plan.plugin.manifest.executionTarget
      });
      const handle: PluginRuntimeHandle = {
        handleId: `${plan.plugin.pluginId}:${plan.targetViewId}:${++handleSequence}`,
        pluginId: plan.plugin.pluginId,
        version: plan.plugin.version,
        platform: plan.plugin.platform,
        targetViewId: plan.targetViewId,
        targetPlatform: plan.targetPlatform,
        source: plan.source,
        executionPath: 'local-adapter',
        activationPolicy: plan.plugin.activationPolicy,
        runtimeMode: plan.executionContext.runtimeMode,
        lifecycleStages: []
      };

      await emitLifecycle(plan, handle, 'bootstrap');

      let executionPath: PluginExecutionPath = 'local-adapter';
      let artifactExecutionError: string | undefined;
      let artifactExecutionFailureReason: PluginArtifactExecutionFailureReason | undefined;
      let artifactRuntime: ArtifactRuntimeModule | undefined;
      const shouldPreferArtifactRuntime =
        plan.plugin.manifest.executionTarget !== 'page-runtime' &&
        !!plan.preparedArtifacts?.runtime &&
        !(plan.plugin.manifest.executionTarget === 'host-runtime' && plan.source === 'local-fallback');

      if (plan.plugin.manifest.executionTarget === 'page-runtime') {
        executionPath = 'page-runtime';
      } else if (shouldPreferArtifactRuntime) {
        try {
          console.info('[plugin-host] artifact:evaluate:start', {
            pluginId: plan.plugin.pluginId,
            source: plan.source
          });
          artifactRuntime = evaluateArtifactRuntimeModule(plan);
          console.info('[plugin-host] artifact:evaluate:ok', {
            pluginId: plan.plugin.pluginId,
            source: plan.source
          });
        } catch (error) {
          artifactExecutionFailureReason =
            error instanceof PluginArtifactExecutionError
              ? error.reason
              : 'artifact-evaluation-failed';
          artifactExecutionError =
            error instanceof Error ? error.message : 'plugin_runtime_artifact_execution_failed';
        }

        if (artifactRuntime) {
          try {
            console.info('[plugin-host] artifact:bootstrap:start', {
              pluginId: plan.plugin.pluginId,
              source: plan.source
            });
            await artifactRuntime.bootstrap?.({
              plugin: plan.plugin,
              source: plan.source,
              preparedArtifacts: plan.preparedArtifacts,
              context: plan.executionContext,
              hostApi: plan.hostApi
            });
            executionPath = 'artifact-runtime';
            console.info('[plugin-host] artifact:bootstrap:ok', {
              pluginId: plan.plugin.pluginId,
              source: plan.source
            });
          } catch (error) {
            artifactExecutionFailureReason = 'artifact-bootstrap-failed';
            artifactExecutionError =
              error instanceof Error ? error.message : 'plugin_runtime_artifact_bootstrap_failed';
          }
        }

        if (artifactExecutionError) {
          await plan.hostApi.log('warn', 'plugin runtime artifact execution failed', {
            pluginId: plan.plugin.pluginId,
            source: plan.source,
            reason: artifactExecutionFailureReason,
            error: artifactExecutionError
          });

          if (plan.adapter) {
            await plan.adapter.bootstrap({
              plugin: plan.plugin,
              source: plan.source,
              preparedArtifacts: plan.preparedArtifacts,
              context: plan.executionContext,
              hostApi: plan.hostApi
            });
            executionPath = 'artifact-runtime-fallback';
          } else {
            throw new PluginArtifactExecutionError(
              artifactExecutionFailureReason ?? 'artifact-evaluation-failed',
              artifactExecutionError
            );
          }
        }
      } else {
        await plan.adapter?.bootstrap({
          plugin: plan.plugin,
          source: plan.source,
          preparedArtifacts: plan.preparedArtifacts,
          context: plan.executionContext,
          hostApi: plan.hostApi
        });
      }

      handle.executionPath = executionPath;
      handle.artifactExecutionError = artifactExecutionError;
      handle.artifactExecutionFailureReason = artifactExecutionFailureReason;
      await emitLifecycle(plan, handle, 'attach');
      await emitLifecycle(plan, handle, 'ready');

      handles.set(handle.handleId, {
        handle,
        plugin: plan.plugin,
        preparedArtifacts: plan.preparedArtifacts,
        hostApi: plan.hostApi,
        adapter: plan.adapter,
        artifactRuntime,
        context: plan.executionContext
      });

      console.info('[plugin-host] load:ready', {
        pluginId: handle.pluginId,
        targetPlatform: handle.targetPlatform,
        executionPath: handle.executionPath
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

      if (loaded.handle.executionPath === 'page-runtime') {
        // page-runtime execution is owned by the platform runtime window/controller
      } else if (loaded.handle.executionPath === 'artifact-runtime') {
        await loaded.artifactRuntime?.dispose?.({
          plugin: loaded.plugin,
          source: loaded.handle.source,
          preparedArtifacts: loaded.preparedArtifacts,
          context: loaded.context,
          hostApi: loaded.hostApi
        });
      } else {
        await loaded.adapter?.dispose?.({
          plugin: loaded.plugin,
          source: loaded.handle.source,
          preparedArtifacts: loaded.preparedArtifacts,
          context: loaded.context,
          hostApi: loaded.hostApi
        });
      }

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
