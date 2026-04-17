export interface Kt3LoginRequestV1 {
  username: string;
  password: string;
  deviceId: string;
  clientMode: string;
  clientTag: string;
  clientBranch: string;
}

export interface Kt3SessionRecordV1 {
  sessionId: string;
  userId: string;
  username: string;
  clientMode: string;
  clientTag: string;
  clientBranch: string;
  deviceId: string;
  expiresAt: string;
  status: string;
}

export interface Kt4PrivateRuntimeSendGatePolicyV1 {
  mode: 'assist' | 'warn' | 'strict';
  requireTranslationBeforeSend: boolean;
  blockOnHighRisk: boolean;
  notifyOnRisk: boolean;
}

export interface Kt4PrivateRuntimePolicyV1 {
  sendGate?: Kt4PrivateRuntimeSendGatePolicyV1;
}

export interface Kt4PrivateRuntimeContextV1 {
  enabled: boolean;
  runtimeMode: 'official' | 'private' | string;
  memberId?: string;
  tenantId?: string;
  customerId?: string;
  customerName?: string;
  instanceId?: string;
  mirrorBaseUrl?: string;
  privacyApiPrefix?: string;
  eventMirrorPath?: string;
  riskEvaluatePath?: string;
  confirmationPathTemplate?: string;
  policy?: Kt4PrivateRuntimePolicyV1;
  source: string;
  expiresAt?: string;
}

export interface Kt3ExchangeResultV1 {
  accessToken: string;
  refreshToken: string;
  session: Kt3SessionRecordV1;
  privateRuntime?: Kt4PrivateRuntimeContextV1;
}

export type Kt3LoginResultV1 = Kt3ExchangeResultV1;

export interface Kt3IntrospectionResultV1 {
  sessionId: string;
  userId: string;
  username: string;
  status: string;
  tokenType?: string;
  expiresAt?: string;
}

export type DesktopAuthStatusV1 =
  | 'anonymous'
  | 'restoring'
  | 'authenticating'
  | 'authenticated'
  | 'refreshing'
  | 'failed';

export interface DesktopAuthSnapshotV1 {
  status: DesktopAuthStatusV1;
  deviceId: string;
  username?: string;
  userId?: string;
  authBaseUrl: string;
  hasAccessToken: boolean;
  hasRefreshToken: boolean;
  session?: Kt3SessionRecordV1;
  privateRuntime?: Kt4PrivateRuntimeContextV1;
  lastError?: string;
  lastLoginAt?: string;
  lastRefreshAt?: string;
}

export type DesktopLoginNetworkProbeStatusV1 = 'ok' | 'timeout' | 'failed';
export type DesktopLoginNetworkProbeIdV1 = 'network' | 'business' | 'kt3-auth';

export interface DesktopLoginNetworkProbeV1 {
  probeId: DesktopLoginNetworkProbeIdV1;
  label: string;
  latencyMs?: number;
  status: DesktopLoginNetworkProbeStatusV1;
  error?: string;
}

export interface DesktopLoginDiagnosticsV1 {
  appName: string;
  appVersion: string;
  probes: DesktopLoginNetworkProbeV1[];
  measuredAt: string;
}
