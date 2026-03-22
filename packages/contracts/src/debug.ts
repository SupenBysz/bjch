export interface DebugSessionTargetV1 {
  deviceId: string;
  pluginId: string;
  sessionId?: string;
}

export interface DebugSessionCreateRequestV1 {
  target: DebugSessionTargetV1;
  operator: string;
  reason?: string;
}

export interface DebugSessionV1 {
  sessionId: string;
  target: DebugSessionTargetV1;
  status: 'pending' | 'active' | 'closed' | 'failed';
  operator: string;
  startedAt: string;
  endedAt?: string;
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
