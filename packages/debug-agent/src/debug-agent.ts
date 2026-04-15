import type {
  DebugCommandV1,
  DebugRuntimeInjectionDiagnosticsV1,
  PlatformRuntimeInjectionSnapshotV1,
  RuntimeInjectionStageIdV1
} from '@kt4/contracts';

export interface RuntimeSnapshot {
  state: 'idle' | 'attached';
  pluginId?: string;
  sessionId?: string;
  runtimeInjectionDiagnostics?: DebugRuntimeInjectionDiagnosticsV1;
}

export interface DebugAgent {
  execute(command: DebugCommandV1): Promise<void>;
  snapshot(): Promise<RuntimeSnapshot>;
}

export interface DebugAgentOptions {
  getRuntimeInjections?: () => PlatformRuntimeInjectionSnapshotV1[];
  getExpectedPlatforms?: () => string[];
}

const MINIMAL_RUNTIME_STAGES: RuntimeInjectionStageIdV1[] = [
  'auth_detect',
  'session_detect',
  'input_runtime',
  'send_gate',
  'message_observer',
  'checkpoint'
];

function buildRuntimeInjectionDiagnostics(options: DebugAgentOptions): DebugRuntimeInjectionDiagnosticsV1 | undefined {
  const injections = options.getRuntimeInjections?.() ?? [];
  const expectedPlatforms = Array.from(
    new Set([...(options.getExpectedPlatforms?.() ?? []), ...injections.map((item) => item.platform)])
  );

  if (expectedPlatforms.length === 0 && injections.length === 0) {
    return undefined;
  }

  const injectionMap = new Map(injections.map((item) => [item.platform, item] as const));
  const coveredPlatforms = Array.from(injectionMap.keys());
  const missingPlatforms = expectedPlatforms.filter((platform) => !injectionMap.has(platform));

  return {
    expectedPlatforms,
    coveredPlatforms,
    missingPlatforms,
    platformDiagnostics: expectedPlatforms.map((platform) => {
      const injection = injectionMap.get(platform);
      if (!injection) {
        return {
          platform,
          expected: true,
          available: false,
          coverage: 'missing',
          injectionStatus: 'missing',
          stageCount: 0,
          wiredStageCount: 0,
          validatedStageCount: 0,
          missingStages: [...MINIMAL_RUNTIME_STAGES]
        };
      }

      const stageIds = new Set(injection.stages.map((stage) => stage.stageId));
      const wiredStageCount = injection.stages.filter((stage) => stage.status === 'wired').length;
      const validatedStageCount = injection.stages.filter((stage) => stage.status === 'validated').length;
      const missingStages = MINIMAL_RUNTIME_STAGES.filter((stageId) => !stageIds.has(stageId));
      const fullyCovered = missingStages.length === 0 && injection.stages.every((stage) => stage.status !== 'planned');

      return {
        platform,
        expected: true,
        available: true,
        coverage: fullyCovered ? 'full' : 'partial',
        injectionStatus: injection.status,
        source: injection.source,
        stageCount: injection.stages.length,
        wiredStageCount,
        validatedStageCount,
        missingStages
      };
    })
  };
}

export function createDebugAgentSkeleton(options: DebugAgentOptions = {}): DebugAgent {
  return {
    async execute() {
      return;
    },
    async snapshot() {
      return {
        state: 'idle',
        runtimeInjectionDiagnostics: buildRuntimeInjectionDiagnostics(options)
      };
    }
  };
}
