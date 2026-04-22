export interface Kt4LoginRequestV1 {
  username: string;
  password: string;
  deviceId: string;
  clientMode: string;
  clientTag: string;
  clientBranch: string;
}

export interface Kt4SessionRecordV1 {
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

export interface Kt4BrandProfileV1 {
  scopeType?: string;
  institutionId?: string;
  institutionName?: string;
  adminTitle: string;
  adminSubtitle?: string;
  clientTitle: string;
  clientSubtitle?: string;
  logoAssetId?: string;
  logoUrl?: string;
  status?: string;
  remark?: string;
  createdBy?: string;
  updatedBy?: string;
  source?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface Kt4ExchangeResultV1 {
  accessToken: string;
  refreshToken: string;
  session: Kt4SessionRecordV1;
  privateRuntime?: Kt4PrivateRuntimeContextV1;
  brand?: Kt4BrandProfileV1;
}

export interface Kt4DeviceTokenExchangeResultV1 {
  tokenType: string;
  deviceToken: string;
  audience: string;
  scope: string[];
  deviceId: string;
  expiresAt: string;
  expiresIn: number;
}

export type Kt4LoginResultV1 = Kt4ExchangeResultV1;

export interface Kt4IntrospectionResultV1 {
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
  hasDeviceToken: boolean;
  hasRefreshToken: boolean;
  session?: Kt4SessionRecordV1;
  privateRuntime?: Kt4PrivateRuntimeContextV1;
  brand?: Kt4BrandProfileV1;
  lastError?: string;
  lastLoginAt?: string;
  lastRefreshAt?: string;
}

export type DesktopLoginNetworkProbeStatusV1 = 'ok' | 'timeout' | 'failed';
export type DesktopLoginNetworkProbeIdV1 = 'network' | 'business' | 'kt4-auth';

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
