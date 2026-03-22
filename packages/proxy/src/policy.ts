export type ProxyAssignmentMode =
  | 'shared'
  | 'platform_sticky'
  | 'session_sticky'
  | 'random'
  | 'manual';

export interface ProxyNode {
  id: string;
  endpoint: string;
  protocol: 'http' | 'https' | 'socks5';
  healthy: boolean;
}

export interface ProxySelectionContext {
  platform: string;
  sessionId?: string;
  manualNodeId?: string;
}

export interface ProxyAssignmentPolicy {
  mode: ProxyAssignmentMode;
  nodes: ProxyNode[];
}
