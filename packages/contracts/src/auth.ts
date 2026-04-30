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

export type Kt4BrandScopeTypeV1 = 'platform' | 'private_institution' | string;

export interface Kt4LocalizedTextV1 {
  'zh-CN'?: string;
  'en-US'?: string;
  [locale: string]: string | undefined;
}

export interface Kt4ClientThemeTokensV1 {
  navShellBg: string;
  rightShellBg: string;
  surface: string;
  surfaceSoft: string;
  surfaceStrong: string;
  heroSurface: string;
  asideSurface: string;
  border: string;
  divider: string;
  accent: string;
  accentStrong: string;
  text: string;
  textMuted: string;
  textSubtle: string;
  navActiveFg: string;
  badgeFg: string;
  statusBg: string;
}

export interface Kt4ClientThemeV1 {
  light?: Partial<Kt4ClientThemeTokensV1>;
  dark?: Partial<Kt4ClientThemeTokensV1>;
}

export interface Kt4BrandProfileV1 {
  scopeType?: Kt4BrandScopeTypeV1;
  adminTitle?: Kt4LocalizedTextV1;
  adminSubtitle?: Kt4LocalizedTextV1;
  clientTitle?: Kt4LocalizedTextV1;
  clientSubtitle?: Kt4LocalizedTextV1;
  loginDescription?: Kt4LocalizedTextV1;
  applicationTitle?: Kt4LocalizedTextV1;
  textLogo?: Kt4LocalizedTextV1;
  horizontalLogoAssetId?: string;
  horizontalLogoUrl?: string;
  squareLogoAssetId?: string;
  squareLogoUrl?: string;
  clientTheme?: Kt4ClientThemeV1;
  enabled?: boolean;
  source?: string;
  updatedAt?: string;
  version?: string;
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

export type DesktopSystemNetworkTypeV1 =
  | 'wifi'
  | 'ethernet'
  | 'cellular'
  | 'vpn'
  | 'loopback'
  | 'offline'
  | 'unknown';

export interface DesktopSystemProcessMemoryV1 {
  rssBytes?: number;
  heapTotalBytes?: number;
  heapUsedBytes?: number;
  externalBytes?: number;
  arrayBuffersBytes?: number;
  appWorkingSetBytes?: number;
}

export interface DesktopSystemDiskInfoV1 {
  path: string;
  freeBytes?: number;
  totalBytes?: number;
  error?: string;
}

export interface DesktopSystemInfoV1 {
  platform: string;
  osType: string;
  osRelease: string;
  arch: string;
  hostname?: string;
  cpuModel?: string;
  cpuLogicalCores: number;
  totalMemoryBytes: number;
  freeMemoryBytes: number;
  networkType: DesktopSystemNetworkTypeV1;
  networkInterfaceNames: string[];
  disk: DesktopSystemDiskInfoV1;
  processMemory: DesktopSystemProcessMemoryV1;
}

export interface DesktopLoginDiagnosticsV1 {
  appName: string;
  appVersion: string;
  probes: DesktopLoginNetworkProbeV1[];
  system?: DesktopSystemInfoV1;
  measuredAt: string;
}
