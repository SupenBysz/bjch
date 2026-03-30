export type RuntimeInjectionStageIdV1 =
  | 'transport_tap'
  | 'auth_detect'
  | 'session_detect'
  | 'input_runtime'
  | 'send_gate'
  | 'message_observer'
  | 'checkpoint';

export type RuntimeInjectionStageStatusV1 = 'planned' | 'wired' | 'validated';

export interface RuntimeInjectionStageSnapshotV1 {
  stageId: RuntimeInjectionStageIdV1;
  status: RuntimeInjectionStageStatusV1;
  selectorHints?: string[];
  hostSeams?: string[];
  legacyAnchors?: string[];
  notes?: string[];
}

export interface PlatformRuntimeInjectionSnapshotV1 {
  platform: string;
  status: 'planned' | 'wired' | 'validated';
  source: 'legacy-extraction' | 'native-design';
  stages: RuntimeInjectionStageSnapshotV1[];
}
