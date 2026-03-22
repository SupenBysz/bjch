export interface DebugSessionTargetV1 {
  deviceId: string;
  pluginId: string;
  sessionId?: string;
}

export interface DebugCommandV1 {
  command: 'reload-plugin' | 'reinject-plugin' | 'toggle-overlay' | 'export-diagnostics';
  target: DebugSessionTargetV1;
  payload?: Record<string, unknown>;
}
