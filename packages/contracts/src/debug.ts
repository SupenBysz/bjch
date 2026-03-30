import type { PlatformRuntimeInjectionSnapshotV1, RuntimeInjectionStageIdV1 } from './runtime-injection';
import type { ArtifactRefV1, PluginActivationPolicyV1, PluginManifestV1 } from './plugin-manifest';
import type { PluginTransportTapOverrideV1 } from './plugin-transport';
import type { PluginResponsePatchV1 } from './registry-resolve';

export type DebugOverrideScopeV1 = 'device' | 'platform' | 'workspace' | 'session';

export interface DebugSessionTargetV1 {
  deviceId: string;
  pluginId: string;
  platform?: string;
  sessionId?: string;
  workspaceSessionId?: string;
}

export interface DebugSessionCreateRequestV1 {
  target: DebugSessionTargetV1;
  operator: string;
  reason?: string;
}

export interface DebugPluginOverrideV1 {
  scope: DebugOverrideScopeV1;
  priority: number;
  expiresAt: string;
  manifest: PluginManifestV1;
  artifacts: ArtifactRefV1[];
  activationPolicy: PluginActivationPolicyV1;
  responsePatch?: PluginResponsePatchV1;
  transportTapOverride?: PluginTransportTapOverrideV1;
  reason?: string;
}

export interface DebugSessionV1 {
  sessionId: string;
  target: DebugSessionTargetV1;
  status: 'pending' | 'active' | 'closed' | 'failed';
  operator: string;
  startedAt: string;
  endedAt?: string;
  override?: DebugPluginOverrideV1;
}

export interface DebugCommandV1 {
  command: 'reload-plugin' | 'reinject-plugin' | 'toggle-overlay' | 'export-diagnostics';
  target: DebugSessionTargetV1;
  payload?: Record<string, unknown>;
}

export interface DebugCommandResultV1 {
  accepted: boolean;
  sessionId?: string;
  message?: string;
}

export interface DebugRuntimeInjectionPlatformDiagnosticV1 {
  platform: string;
  expected: boolean;
  available: boolean;
  coverage: 'missing' | 'partial' | 'full';
  injectionStatus: PlatformRuntimeInjectionSnapshotV1['status'] | 'missing';
  source?: PlatformRuntimeInjectionSnapshotV1['source'];
  stageCount: number;
  wiredStageCount: number;
  validatedStageCount: number;
  missingStages: RuntimeInjectionStageIdV1[];
}

export interface DebugRuntimeInjectionDiagnosticsV1 {
  expectedPlatforms: string[];
  coveredPlatforms: string[];
  missingPlatforms: string[];
  platformDiagnostics: DebugRuntimeInjectionPlatformDiagnosticV1[];
}
