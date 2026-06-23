import type {
  ComposerTranslationChannelV1,
  DefaultTranslationChannelV1,
  TranslationLocalProviderIdV1
} from './translation';

export type DesktopPlatformInstanceStatusV1 =
  | 'placeholder'
  | 'initialized'
  | 'authenticated'
  | 'expired'
  | 'archived';

export type DesktopSocialProxyProtocolV1 = 'http' | 'https' | 'socks5';
export type DesktopSocialProxyCheckStatusV1 = 'unchecked' | 'checking' | 'ok' | 'failed' | 'unverified';
export type DesktopSocialProxyAssignmentModeV1 = 'direct' | 'auto' | 'manual';
export type DesktopBusinessDnsModeV1 = 'off' | 'auto' | 'enabled';
export type DesktopBusinessDnsProviderIdV1 = 'system' | 'cloudflare' | 'google' | 'ali' | 'tencent';
export type DesktopBusinessDnsProbeStatusV1 = 'ok' | 'recommended' | 'slow' | 'timeout' | 'unavailable';

export interface DesktopBusinessDnsProbeResultV1 {
  providerId: DesktopBusinessDnsProviderIdV1;
  providerName: string;
  latencyMs?: number | null;
  status: DesktopBusinessDnsProbeStatusV1;
  checkedAt: string;
  selected: boolean;
  selectable: boolean;
}

export interface DesktopBusinessDnsPreferenceV1 {
  mode: DesktopBusinessDnsModeV1;
  selectedProviderId?: DesktopBusinessDnsProviderIdV1 | null;
  recommendedProviderId?: DesktopBusinessDnsProviderIdV1 | null;
  lastCheckedAt?: string | null;
  lastError?: string | null;
  results: DesktopBusinessDnsProbeResultV1[];
}

export interface DesktopSocialProxyConfigV1 {
  id: string;
  name: string;
  protocol: DesktopSocialProxyProtocolV1;
  host: string;
  port: number;
  username?: string | null;
  hasPassword: boolean;
  enabled: boolean;
  remark?: string | null;
  lastCheckStatus: DesktopSocialProxyCheckStatusV1;
  lastEgressIp?: string | null;
  lastGeoText?: string | null;
  lastLatencyMs?: number | null;
  lastCheckedAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export type DesktopQuickPhraseCustomerSendStatusV1 = 'sending' | 'sent' | 'failed';

export interface DesktopQuickPhraseCustomerSendStateV1 {
  id: string;
  platform: string;
  instanceId: string;
  conversationKey: string;
  phraseId: string;
  phraseTitleSnapshot?: string | null;
  status: DesktopQuickPhraseCustomerSendStatusV1;
  sentAt?: string | null;
  failedAt?: string | null;
  lastError?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface DesktopQuickPhraseCustomerSendStateListRequestV1 {
  platform: string;
  instanceId: string;
  conversationKey: string;
  phraseIds?: string[];
}

export interface DesktopQuickPhraseCustomerSendStateUpsertRequestV1 {
  platform: string;
  instanceId: string;
  conversationKey: string;
  phraseId: string;
  phraseTitleSnapshot?: string | null;
  status: DesktopQuickPhraseCustomerSendStatusV1;
  error?: string | null;
  occurredAt?: string | null;
}

export interface DesktopConversationTranslationPreferenceV1 {
  id: string;
  platform: string;
  accountId: string;
  conversationKey: string;
  conversationId?: string | null;
  peerId?: string | null;
  title?: string | null;
  provider: TranslationLocalProviderIdV1;
  composerTranslationChannel: ComposerTranslationChannelV1;
  source: 'manual';
  createdAt: string;
  updatedAt: string;
}

export interface DesktopConversationTranslationPreferenceKeyV1 {
  platform: string;
  accountId: string;
  conversationId?: string | null;
  peerId?: string | null;
  title?: string | null;
}

export interface DesktopConversationTranslationPreferenceUpsertRequestV1
  extends DesktopConversationTranslationPreferenceKeyV1 {
  provider: TranslationLocalProviderIdV1;
  composerTranslationChannel: ComposerTranslationChannelV1;
}

export interface DesktopNetworkEgressProbeV1 {
  status: 'ok' | 'degraded' | 'failed';
  egressIp?: string | null;
  countryCode?: string | null;
  geoText?: string | null;
  latencyMs?: number | null;
  checkedAt: string;
  error?: string | null;
  businessStatus?: 'ok' | 'timeout' | 'failed';
  businessLatencyMs?: number | null;
  referenceStatus?: 'ok' | 'timeout' | 'failed';
  referenceLatencyMs?: number | null;
  referenceError?: string | null;
}

export interface DesktopPlatformInstanceV1 {
  instanceId: string;
  userId: string;
  platform: string;
  displayName: string;
  navVisible: boolean;
  remark?: string | null;
  remarkColor?: string | null;
  accountLanguage?: string | null;
  customerLanguage?: string | null;
  sourceUrl?: string | null;
  proxyMode?: string | null;
  proxyAssignmentMode?: DesktopSocialProxyAssignmentModeV1 | null;
  manualProxyId?: string | null;
  resolvedProxyId?: string | null;
  proxyBindingPending?: boolean;
  proxyLastAppliedAt?: string | null;
  proxyLastApplyError?: string | null;
  userAgent?: string | null;
  timezone?: string | null;
  geoLocation?: string | null;
  partitionKey: string;
  status: DesktopPlatformInstanceStatusV1;
  cachedAvatarUrl?: string | null;
  cachedDisplayName?: string | null;
  cachedUid?: string | null;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
  lastOpenedAt?: string;
  lastAuthAt?: string | null;
  lastOfflineAt?: string | null;
  archivedAt?: string | null;
}

export type DesktopPlatformInstanceNavOrderV1 = Record<string, string[]>;

export interface DesktopWorkspacePreferenceSnapshotV1 {
  secondaryNavMode: 'fixed' | 'floating';
  secondaryNavWidth: number;
  platformAsideWidth: number;
  zoomFactor: number;
  defaultCustomerLanguage?: string | null;
  contactProfileSummaryVisibilityOverrides?: Record<string, boolean>;
  defaultTranslationChannel?: DefaultTranslationChannelV1;
  forceDefaultTranslationChannel?: boolean;
  messageDisplayTranslationBackgroundColor?: string | null;
  composerTranslationChannel?: ComposerTranslationChannelV1 | null;
  mainWindowAlwaysOnTop?: boolean;
  defaultProxyAssignmentMode?: Exclude<DesktopSocialProxyAssignmentModeV1, 'manual'>;
  businessDns?: DesktopBusinessDnsPreferenceV1;
  platformInstanceNavOrder?: DesktopPlatformInstanceNavOrderV1;
  lastSection?: DesktopWorkspaceSectionV1 | null;
  lastPlatform?: string | null;
  lastInstanceId?: string | null;
}

export type DesktopWorkspaceSectionV1 = 'home' | 'platform' | 'user' | 'settings' | 'teams';

export interface DesktopLocalPersistenceSnapshotV1 {
  status: 'idle' | 'ready' | 'failed';
  registryBackend: 'sqlite';
  storageVersion: number;
  registryRelativePath: string;
  partitionPattern: string;
  restoreOrder: Array<'auth' | 'registry' | 'workspace-preference'>;
  currentUserId?: string;
  instanceCount: number;
  activeInstanceCount: number;
  workspacePreference?: DesktopWorkspacePreferenceSnapshotV1;
  instances: DesktopPlatformInstanceV1[];
  socialProxies?: DesktopSocialProxyConfigV1[];
  lastRestoreAt?: string;
  lastError?: string;
}
