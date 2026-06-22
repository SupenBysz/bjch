export interface Kt4LoginRequestV1 {
  username: string;
  password: string;
  deviceId: string;
  clientMode: string;
  clientTag: string;
  clientBranch: string;
}

export interface Kt4ChangePasswordRequestV1 {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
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

export interface DesktopLoginContextTenantV1 {
  id: string;
  name?: string;
  scopeType?: string;
  code?: string;
  roleKeys?: string[];
}

export interface DesktopLoginContextSummaryV1 {
  id: string;
  clientType: 'desktop-client' | 'admin-web' | string;
  scopeType: string;
  scopeId: string;
  institutionId?: string;
  teamId?: string;
  roleKey?: string;
  name: string;
  description?: string;
  sortOrder?: number;
  isDefault?: boolean;
  tenant?: DesktopLoginContextTenantV1;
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

export interface Kt4ClientRuntimePolicyV1 {
  mode?: string;
  [key: string]: unknown;
}

export interface Kt4ClientEffectiveConfigV1 {
  scopeType?: string;
  institutionId?: string;
  institutionName?: string;
  tenant?: {
    id?: string;
    name?: string;
    scopeType?: string;
    code?: string;
    roleKeys?: string[];
  };
  brand?: Kt4BrandProfileV1;
  configVersion?: string;
  runtimePolicy?: Kt4ClientRuntimePolicyV1;
  updatedAt?: string;
}

export interface Kt4ClientLanguageV1 {
  code: string;
  nameZh?: string;
  nameEn?: string;
  nativeName?: string;
  flag?: string;
  group?: 'asia' | 'west' | string;
  enabled?: boolean;
  isDefault?: boolean;
  sortOrder?: number;
  resourceStatus?: 'ready' | 'partial' | 'missing' | string;
  minClientVersion?: string;
  remark?: string;
  updatedAt?: string;
}

export interface Kt4ClientLanguageConfigV1 {
  languages: Kt4ClientLanguageV1[];
  defaultLocale?: string;
  configVersion?: string;
  updatedAt?: string;
  source?: string;
}

export interface Kt4ClientLanguageMessagesManifestV1 {
  locale: string;
  version?: string;
  hash?: string;
  messageCount?: number;
  publishedAt?: string;
}

export interface Kt4ClientLanguageMessagesBundleV1 extends Kt4ClientLanguageMessagesManifestV1 {
  fallbackLocale?: string;
  messages: Record<string, string>;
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

export interface Kt4InvitationVerifyRequestV1 {
  inviteCode: string;
}

export interface Kt4InvitationVerifyResultV1 {
  targetType?: 'institution' | 'team' | string;
  institutionName?: string;
  teamName?: string;
  expiresAt?: string;
  available: boolean;
  unavailableReason?: string;
}

export interface Kt4InvitationAcceptRequestV1 {
  inviteCode: string;
  username: string;
  displayName?: string;
  password: string;
}

export interface Kt4InvitationAcceptResultV1 {
  attemptId: string;
  status: string;
  user: {
    userId: string;
    username: string;
    displayName: string;
    status: string;
    accountType: string;
    allowedClientTypes: string[];
  };
  activeTenant: {
    id: string;
    name: string;
    scopeType: string;
    code: string;
    roleKeys: string[];
  };
  invitation: {
    inviteId: string;
    targetType: 'institution' | 'team' | string;
    institutionId: string;
    institutionName?: string;
    teamId?: string;
    teamName?: string;
    accountType: string;
    allowedClientTypes: string[];
    maxUses: number;
    usedCount: number;
    expiresAt?: string;
    status: string;
  };
}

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
  clientConfig?: Kt4ClientEffectiveConfigV1;
  activeContext?: DesktopLoginContextSummaryV1;
  availableContexts?: DesktopLoginContextSummaryV1[];
  lastError?: string;
  lastLoginAt?: string;
  lastRefreshAt?: string;
}

export interface DesktopLoginPreferenceV1 {
  rememberLoginInfo: boolean;
  autoLogin: boolean;
  lastUsername?: string;
  credentialAvailable: boolean;
  secureStorageAvailable: boolean;
  migratedFromLegacyAutoLogin?: boolean;
  updatedAt?: string;
  lastError?: string;
}

export interface DesktopRememberedLoginInfoV1 {
  username: string;
  password?: string;
  credentialAvailable: boolean;
  secureStorageAvailable: boolean;
  lastError?: string;
}

export type DesktopLoginNetworkProbeStatusV1 = 'ok' | 'timeout' | 'failed';
export type DesktopLoginNetworkProbeIdV1 = 'network' | 'business' | 'kt4-auth';
export type DesktopLoginNetworkProbeTargetKindV1 = 'business-http' | 'external-http' | 'system-dns' | 'dns';
export type DesktopLoginNetworkAddressFamilyV1 = 'system' | 'ipv4' | 'ipv6';
export type DesktopLoginNetworkProbeErrorKindV1 =
  | 'dns_timeout'
  | 'dns_failed'
  | 'ipv4_timeout'
  | 'ipv4_failed'
  | 'ipv6_timeout'
  | 'ipv6_failed'
  | 'tls_failed'
  | 'request_timeout'
  | 'http_error'
  | 'proxy_or_system_network'
  | 'unknown';

export interface DesktopLoginNetworkProbeTargetV1 {
  kind: DesktopLoginNetworkProbeTargetKindV1;
  target: string;
  label?: string;
  latencyMs: number;
  status: DesktopLoginNetworkProbeStatusV1;
  error?: string;
  errorKind?: DesktopLoginNetworkProbeErrorKindV1;
  addressFamily?: DesktopLoginNetworkAddressFamilyV1;
  dnsProviderId?: string;
  dnsProviderName?: string;
  proxyDetected?: boolean;
  vpnDetected?: boolean;
  referenceOnly?: boolean;
}

export interface DesktopLoginNetworkProbeV1 {
  probeId: DesktopLoginNetworkProbeIdV1;
  label: string;
  latencyMs?: number;
  status: DesktopLoginNetworkProbeStatusV1;
  error?: string;
  details?: DesktopLoginNetworkProbeTargetV1[];
  addressFamily?: DesktopLoginNetworkAddressFamilyV1;
  dnsProviderId?: string;
  dnsProviderName?: string;
  errorKind?: DesktopLoginNetworkProbeErrorKindV1;
  proxyDetected?: boolean;
  vpnDetected?: boolean;
  stale?: boolean;
  degraded?: boolean;
  failureCount?: number;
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

export interface DesktopRuntimeProcessMetricV1 {
  pid: number;
  type?: string;
  name?: string;
  serviceName?: string;
  cpuPercent?: number;
  workingSetBytes?: number;
  peakWorkingSetBytes?: number;
  privateBytes?: number;
  sharedBytes?: number;
}

export interface DesktopRuntimeWebContentsMetricV1 {
  id: number;
  type?: string;
  osProcessId?: number;
  urlOrigin?: string;
  isDestroyed?: boolean;
  isLoading?: boolean;
  isCrashed?: boolean;
}

export interface DesktopRuntimeEventLoopMetricsV1 {
  meanDelayMs?: number;
  maxDelayMs?: number;
  p50DelayMs?: number;
  p95DelayMs?: number;
  p99DelayMs?: number;
}

export interface DesktopRuntimeDiagnosticEventV1 {
  type: string;
  details?: Record<string, unknown>;
}

export interface DesktopRuntimeWorkspaceBrowserMetricsV1 {
  activeCount: number;
  allCount: number;
  attachedCount: number;
  ensureInFlightCount: number;
  recoveryStateCount: number;
  navigationInFlightCount: number;
  runtimeControllerCount: number;
  activeInstancePresent: boolean;
  keepaliveLimit?: number;
  availableMemoryMb?: number;
}

export interface DesktopWorkspaceStatusBarRuntimeSnapshotV1 {
  version: 1;
  sampledAt: string;
  workspaceBrowser: {
    activeCount: number;
    keepaliveLimit: number;
    attachedCount: number;
    navigationInFlightCount: number;
  };
  memory: {
    totalBytes: number;
    freeBytes: number;
    availableBytes?: number;
    usedBytes: number;
    usedPercent: number;
    source?: 'node-os' | 'darwin-memory-pressure';
  };
}

export interface DesktopGpuAccelerationSnapshotV1 {
  version: 1;
  sampledAt: string;
  policy: 'enabled' | 'disabled';
  policySource: string;
  accelerated: boolean;
  gpuCompositing: string;
  gpuRasterization: string;
  webgl: string;
  canvas: string;
  featureStatus: Record<string, string>;
  error?: string;
}

export interface DesktopRuntimePerformanceDeltaV1 {
  mainRssFromFirstBytes?: number;
  appWorkingSetFromFirstBytes?: number;
  webContentsCountFromFirst?: number;
  processCountFromFirst?: number;
}

export interface DesktopRuntimePerformanceSnapshotV1 {
  version: 1;
  sampledAt: string;
  reason: string;
  sampleIndex: number;
  uptimeMs: number;
  platform: string;
  arch: string;
  pid: number;
  processMemory: DesktopSystemProcessMemoryV1;
  appWorkingSetBytes?: number;
  processCount: number;
  rendererProcessCount: number;
  windowCount: number;
  visibleWindowCount: number;
  webContentsCount: number;
  activeHandleCount?: number;
  activeRequestCount?: number;
  eventLoop?: DesktopRuntimeEventLoopMetricsV1;
  event?: DesktopRuntimeDiagnosticEventV1;
  workspaceBrowser?: DesktopRuntimeWorkspaceBrowserMetricsV1;
  delta?: DesktopRuntimePerformanceDeltaV1;
  processes: DesktopRuntimeProcessMetricV1[];
  webContents: DesktopRuntimeWebContentsMetricV1[];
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
