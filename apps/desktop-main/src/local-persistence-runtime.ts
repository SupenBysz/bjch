import { app } from 'electron';
import { randomUUID } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import path from 'node:path';
import { mkdir } from 'node:fs/promises';
import type {
  DesktopLocalPersistenceSnapshotV1,
  DesktopWorkspaceSectionV1,
  DesktopPlatformInstanceStatusV1,
  DesktopPlatformInstanceV1,
  DesktopWorkspacePreferenceSnapshotV1,
  DesktopSocialProxyAssignmentModeV1,
  DesktopBusinessDnsModeV1,
  DesktopBusinessDnsPreferenceV1,
  DesktopBusinessDnsProbeResultV1,
  DesktopBusinessDnsProbeStatusV1,
  DesktopBusinessDnsProviderIdV1,
  DesktopSocialProxyCheckStatusV1,
  DesktopSocialProxyConfigV1,
  DesktopSocialProxyProtocolV1,
  DesktopQuickPhraseCustomerSendStateListRequestV1,
  DesktopQuickPhraseCustomerSendStateUpsertRequestV1,
  DesktopQuickPhraseCustomerSendStateV1,
  DesktopQuickPhraseCustomerSendStatusV1,
  ComposerTranslationChannelV1,
  DefaultTranslationChannelV1,
  DesktopConversationTranslationPreferenceKeyV1,
  DesktopConversationTranslationPreferenceUpsertRequestV1,
  DesktopConversationTranslationPreferenceV1,
  DesktopPlatformInstanceNavOrderV1,
  TranslationLocalProviderIdV1
} from '@kt4/contracts';

const STORAGE_VERSION = 11;
const REGISTRY_RELATIVE_PATH = path.join('state', 'desktop-registry.sqlite');
const PARTITION_PATTERN = 'persist:kt4.<userId>.<platform>.<instanceId>';
const DEFAULT_SECONDARY_NAV_WIDTH = 150;
const MIN_SECONDARY_NAV_WIDTH = 150;
const MAX_SECONDARY_NAV_WIDTH = 320;
const DEFAULT_PLATFORM_ASIDE_WIDTH = 356;
const MIN_PLATFORM_ASIDE_WIDTH = 280;
const MAX_PLATFORM_ASIDE_WIDTH = 520;
const DEFAULT_WORKSPACE_ZOOM_FACTOR = 1;
const MIN_WORKSPACE_ZOOM_FACTOR = 0.6;
const MAX_WORKSPACE_ZOOM_FACTOR = 2;
const DEFAULT_RESTORE_ORDER: DesktopLocalPersistenceSnapshotV1['restoreOrder'] = [
  'auth',
  'registry',
  'workspace-preference'
];

interface LocalPersistenceRuntimeOptions {
  defaultSecondaryNavMode?: 'fixed' | 'floating';
  defaultSecondaryNavWidth?: number;
  defaultWorkspaceZoomFactor?: number;
}

interface RestoreArgs {
  userId?: string;
}

interface SetWorkspacePreferenceArgs {
  userId?: string;
  secondaryNavMode?: DesktopWorkspacePreferenceSnapshotV1['secondaryNavMode'];
  secondaryNavWidth?: number;
  platformAsideWidth?: number;
  zoomFactor?: number;
  defaultCustomerLanguage?: string | null;
  contactProfileSummaryVisibilityOverrides?: Record<string, boolean> | null;
  defaultTranslationChannel?: DefaultTranslationChannelV1 | null;
  forceDefaultTranslationChannel?: boolean | null;
  messageDisplayTranslationBackgroundColor?: string | null;
  composerTranslationChannel?: ComposerTranslationChannelV1 | null;
  mainWindowAlwaysOnTop?: boolean;
  defaultProxyAssignmentMode?: Exclude<DesktopSocialProxyAssignmentModeV1, 'manual'> | null;
  businessDns?: DesktopBusinessDnsPreferenceV1 | null;
  platformInstanceNavOrder?: DesktopPlatformInstanceNavOrderV1 | null;
  lastSection?: DesktopWorkspaceSectionV1 | null;
  lastPlatform?: string | null;
  lastInstanceId?: string | null;
}

export interface ContactProfileTagColorSnapshotV1 {
  schemaVersion?: string | null;
  colorSignature: string;
  itemColors: Record<string, string>;
  optionColors: Record<string, Record<string, string>>;
  savedAt: string;
}

interface ResolvePlatformInstanceArgs {
  userId: string;
  instanceId: string;
}

interface ActivatePlatformInstanceArgs {
  userId: string;
  platform: string;
  instanceId?: string | null;
}

interface CreatePlatformInstanceArgs {
  userId: string;
  platform: string;
  displayName?: string;
  navVisible?: boolean;
  remark?: string | null;
  remarkColor?: string | null;
  accountLanguage?: string | null;
  customerLanguage?: string | null;
  sourceUrl?: string | null;
  proxyMode?: string | null;
  proxyAssignmentMode?: DesktopSocialProxyAssignmentModeV1 | null;
  manualProxyId?: string | null;
  resolvedProxyId?: string | null;
  proxyBindingPending?: boolean | null;
  proxyLastAppliedAt?: string | null;
  proxyLastApplyError?: string | null;
  userAgent?: string | null;
  timezone?: string | null;
  geoLocation?: string | null;
  status?: DesktopPlatformInstanceStatusV1;
}

interface UpdatePlatformInstanceArgs {
  userId: string;
  instanceId: string;
  displayName: string;
  status?: DesktopPlatformInstanceStatusV1;
  cachedAvatarUrl?: string | null;
  cachedDisplayName?: string | null;
  cachedUid?: string | null;
  remark?: string | null;
  remarkColor?: string | null;
  accountLanguage?: string | null;
  customerLanguage?: string | null;
  sourceUrl?: string | null;
  proxyMode?: string | null;
  proxyAssignmentMode?: DesktopSocialProxyAssignmentModeV1 | null;
  manualProxyId?: string | null;
  resolvedProxyId?: string | null;
  proxyBindingPending?: boolean | null;
  proxyLastAppliedAt?: string | null;
  proxyLastApplyError?: string | null;
  userAgent?: string | null;
  timezone?: string | null;
  geoLocation?: string | null;
}

interface SocialProxyConfigWriteArgs {
  userId: string;
  id?: string;
  name: string;
  protocol: DesktopSocialProxyProtocolV1;
  host: string;
  port: number;
  username?: string | null;
  password?: string | null;
  preservePassword?: boolean;
  enabled?: boolean;
  remark?: string | null;
}

interface DeleteSocialProxyConfigArgs {
  userId: string;
  id: string;
}

interface SetSocialProxyEnabledArgs {
  userId: string;
  id: string;
  enabled: boolean;
}

interface UpdateSocialProxyCheckResultArgs {
  userId: string;
  id: string;
  status: DesktopSocialProxyCheckStatusV1;
  egressIp?: string | null;
  geoText?: string | null;
  latencyMs?: number | null;
  checkedAt?: string | null;
}

type QuickPhraseCustomerSendStateListArgs = DesktopQuickPhraseCustomerSendStateListRequestV1 & {
  userId: string;
};

type QuickPhraseCustomerSendStateUpsertArgs = DesktopQuickPhraseCustomerSendStateUpsertRequestV1 & {
  userId: string;
};

type ConversationTranslationPreferenceKeyArgs = DesktopConversationTranslationPreferenceKeyV1 & {
  userId: string;
};

type ConversationTranslationPreferenceUpsertArgs = DesktopConversationTranslationPreferenceUpsertRequestV1 & {
  userId: string;
};

interface ArchivePlatformInstanceArgs {
  userId: string;
  instanceId: string;
}

interface DeletePlatformInstanceArgs {
  userId: string;
  instanceId: string;
}

interface SetPlatformInstanceNavVisibilityArgs {
  userId: string;
  instanceId: string;
  navVisible: boolean;
}

interface SetPlatformInstanceNavOrderArgs {
  userId: string;
  platform: string;
  orderedInstanceIds: string[];
}

interface ReleasePlatformInstanceArgs {
  userId: string;
  instanceId: string;
}

interface PlatformInstanceRow {
  instance_id: string;
  user_id: string;
  platform: string;
  display_name: string;
  nav_visible?: number | null;
  remark?: string | null;
  remark_color?: string | null;
  account_language?: string | null;
  customer_language?: string | null;
  source_url?: string | null;
  proxy_mode?: string | null;
  proxy_assignment_mode?: string | null;
  manual_proxy_id?: string | null;
  resolved_proxy_id?: string | null;
  proxy_binding_pending?: number | null;
  proxy_last_applied_at?: string | null;
  proxy_last_apply_error?: string | null;
  user_agent?: string | null;
  timezone?: string | null;
  geo_location?: string | null;
  partition_key: string;
  status: DesktopPlatformInstanceStatusV1;
  cached_avatar_url?: string | null;
  cached_display_name?: string | null;
  cached_uid?: string | null;
  sort_order: number;
  created_at: string;
  updated_at: string;
  last_opened_at?: string | null;
  last_auth_at?: string | null;
  last_offline_at?: string | null;
  archived_at?: string | null;
}

interface SocialProxyConfigRow {
  id: string;
  user_id: string;
  name: string;
  protocol: string;
  host: string;
  port: number;
  username?: string | null;
  password?: string | null;
  enabled: number;
  remark?: string | null;
  last_check_status?: string | null;
  last_egress_ip?: string | null;
  last_geo_text?: string | null;
  last_latency_ms?: number | null;
  last_checked_at?: string | null;
  created_at: string;
  updated_at: string;
}

interface QuickPhraseCustomerSendStateRow {
  id: string;
  user_id: string;
  platform: string;
  instance_id: string;
  conversation_key: string;
  phrase_id: string;
  phrase_title_snapshot?: string | null;
  status: string;
  sent_at?: string | null;
  failed_at?: string | null;
  last_error?: string | null;
  created_at: string;
  updated_at: string;
}

interface ConversationTranslationPreferenceRow {
  id: string;
  user_id: string;
  platform: string;
  account_id: string;
  conversation_key: string;
  conversation_id?: string | null;
  peer_id?: string | null;
  title?: string | null;
  provider?: string | null;
  composer_translation_channel?: string | null;
  source?: string | null;
  created_at: string;
  updated_at: string;
}

export interface LocalPersistenceRuntime {
  snapshot(): DesktopLocalPersistenceSnapshotV1;
  restore(args?: RestoreArgs): Promise<DesktopLocalPersistenceSnapshotV1>;
  clear(): Promise<DesktopLocalPersistenceSnapshotV1>;
  close(): void;
  resolvePartitionKey(userId: string, platform: string, instanceId: string): string;
  setWorkspacePreference(args: SetWorkspacePreferenceArgs): Promise<DesktopLocalPersistenceSnapshotV1>;
  readContactProfileTagColorSnapshot(userId: string): ContactProfileTagColorSnapshotV1 | null;
  writeContactProfileTagColorSnapshot(args: { userId: string; snapshot: ContactProfileTagColorSnapshotV1 }): void;
  resolvePlatformInstance(args: ResolvePlatformInstanceArgs): DesktopPlatformInstanceV1 | null;
  getSocialProxySecret(args: { userId: string; id: string }): { password: string | null } | null;
  upsertSocialProxyConfig(args: SocialProxyConfigWriteArgs): Promise<DesktopLocalPersistenceSnapshotV1>;
  deleteSocialProxyConfig(args: DeleteSocialProxyConfigArgs): Promise<DesktopLocalPersistenceSnapshotV1>;
  setSocialProxyEnabled(args: SetSocialProxyEnabledArgs): Promise<DesktopLocalPersistenceSnapshotV1>;
  updateSocialProxyCheckResult(args: UpdateSocialProxyCheckResultArgs): Promise<DesktopLocalPersistenceSnapshotV1>;
  listQuickPhraseCustomerSendStates(args: QuickPhraseCustomerSendStateListArgs): DesktopQuickPhraseCustomerSendStateV1[];
  upsertQuickPhraseCustomerSendState(args: QuickPhraseCustomerSendStateUpsertArgs): DesktopQuickPhraseCustomerSendStateV1;
  getConversationTranslationPreference(
    args: ConversationTranslationPreferenceKeyArgs
  ): DesktopConversationTranslationPreferenceV1 | null;
  setConversationTranslationPreference(
    args: ConversationTranslationPreferenceUpsertArgs
  ): DesktopConversationTranslationPreferenceV1;
  deleteConversationTranslationPreference(args: ConversationTranslationPreferenceKeyArgs): boolean;
  activatePlatformInstance(args: ActivatePlatformInstanceArgs): Promise<DesktopLocalPersistenceSnapshotV1>;
  createPlatformInstance(args: CreatePlatformInstanceArgs): Promise<DesktopPlatformInstanceV1>;
  updatePlatformInstance(args: UpdatePlatformInstanceArgs): Promise<DesktopLocalPersistenceSnapshotV1>;
  setPlatformInstanceNavVisibility(args: SetPlatformInstanceNavVisibilityArgs): Promise<DesktopLocalPersistenceSnapshotV1>;
  setPlatformInstanceNavOrder(args: SetPlatformInstanceNavOrderArgs): Promise<DesktopLocalPersistenceSnapshotV1>;
  releasePlatformInstance(args: ReleasePlatformInstanceArgs): Promise<DesktopLocalPersistenceSnapshotV1>;
  archivePlatformInstance(args: ArchivePlatformInstanceArgs): Promise<DesktopLocalPersistenceSnapshotV1>;
  deletePlatformInstance(args: DeletePlatformInstanceArgs): Promise<DesktopLocalPersistenceSnapshotV1>;
}

function normalizeSegment(value: string): string {
  return `${value}`.trim().toLowerCase().replace(/[^a-z0-9._-]+/g, '-').replace(/^-+|-+$/g, '') || 'unknown';
}

export function buildPlatformPartitionKey(userId: string, platform: string, instanceId: string): string {
  return `persist:kt4.${normalizeSegment(userId)}.${normalizeSegment(platform)}.${normalizeSegment(instanceId)}`;
}

function normalizeProxyProtocol(value: unknown): DesktopSocialProxyProtocolV1 {
  return value === 'https' || value === 'socks5' ? value : 'http';
}

function normalizeProxyCheckStatus(value: unknown): DesktopSocialProxyCheckStatusV1 {
  return value === 'checking' || value === 'ok' || value === 'failed' || value === 'unverified'
    ? value
    : 'unchecked';
}

function normalizeProxyAssignmentMode(value: unknown): DesktopSocialProxyAssignmentModeV1 {
  return value === 'auto' || value === 'manual' ? value : 'direct';
}

function normalizeDefaultProxyAssignmentMode(value: unknown): Exclude<DesktopSocialProxyAssignmentModeV1, 'manual'> {
  return value === 'auto' ? 'auto' : 'direct';
}

function normalizeBusinessDnsMode(value: unknown): DesktopBusinessDnsModeV1 {
  return value === 'off' || value === 'enabled' || value === 'auto' ? value : 'auto';
}

function normalizeBusinessDnsProviderId(value: unknown): DesktopBusinessDnsProviderIdV1 | null {
  return value === 'system' || value === 'cloudflare' || value === 'google' || value === 'ali' || value === 'tencent'
    ? value
    : null;
}

function normalizeBusinessDnsProbeStatus(value: unknown): DesktopBusinessDnsProbeStatusV1 {
  return value === 'recommended' || value === 'slow' || value === 'timeout' || value === 'unavailable' || value === 'ok'
    ? value
    : 'unavailable';
}

function normalizeBusinessDnsResults(value: unknown): DesktopBusinessDnsProbeResultV1[] {
  const parsed = typeof value === 'string' && value.trim()
    ? (() => {
        try {
          return JSON.parse(value) as unknown;
        } catch {
          return [];
        }
      })()
    : value;
  if (!Array.isArray(parsed)) {
    return [];
  }
  return parsed
    .map((item): DesktopBusinessDnsProbeResultV1 | null => {
      if (!item || typeof item !== 'object') {
        return null;
      }
      const record = item as Partial<DesktopBusinessDnsProbeResultV1>;
      const providerId = normalizeBusinessDnsProviderId(record.providerId);
      if (!providerId) {
        return null;
      }
      return {
        providerId,
        providerName: `${record.providerName ?? ''}`.trim() || providerId,
        latencyMs: typeof record.latencyMs === 'number' && Number.isFinite(record.latencyMs) ? Math.max(0, Math.round(record.latencyMs)) : null,
        status: normalizeBusinessDnsProbeStatus(record.status),
        checkedAt: `${record.checkedAt ?? ''}`.trim() || new Date().toISOString(),
        selected: record.selected === true,
        selectable: record.selectable !== false
      } satisfies DesktopBusinessDnsProbeResultV1;
    })
    .filter((item): item is DesktopBusinessDnsProbeResultV1 => Boolean(item));
}

function normalizeBusinessDnsPreference(value?: DesktopBusinessDnsPreferenceV1 | null): DesktopBusinessDnsPreferenceV1 {
  return {
    mode: normalizeBusinessDnsMode(value?.mode),
    selectedProviderId: normalizeBusinessDnsProviderId(value?.selectedProviderId),
    recommendedProviderId: normalizeBusinessDnsProviderId(value?.recommendedProviderId),
    lastCheckedAt: value?.lastCheckedAt ?? null,
    lastError: value?.lastError ?? null,
    results: normalizeBusinessDnsResults(value?.results)
  };
}

function normalizeProxyPort(value: unknown): number {
  const parsed = typeof value === 'number' ? value : Number.parseInt(String(value ?? ''), 10);
  return Number.isInteger(parsed) && parsed > 0 && parsed <= 65535 ? parsed : 0;
}

function normalizeQuickPhraseCustomerSendKey(value: unknown): string {
  return `${value ?? ''}`.trim();
}

function normalizeQuickPhraseCustomerSendStatus(value: unknown): DesktopQuickPhraseCustomerSendStatusV1 {
  return value === 'sent' || value === 'failed' ? value : 'sending';
}

function mapQuickPhraseCustomerSendState(row: QuickPhraseCustomerSendStateRow): DesktopQuickPhraseCustomerSendStateV1 {
  return {
    id: row.id,
    platform: row.platform,
    instanceId: row.instance_id,
    conversationKey: row.conversation_key,
    phraseId: row.phrase_id,
    phraseTitleSnapshot: row.phrase_title_snapshot ?? null,
    status: normalizeQuickPhraseCustomerSendStatus(row.status),
    sentAt: row.sent_at ?? null,
    failedAt: row.failed_at ?? null,
    lastError: row.last_error ?? null,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

function mapSocialProxyConfig(row: SocialProxyConfigRow): DesktopSocialProxyConfigV1 {
  return {
    id: row.id,
    name: row.name,
    protocol: normalizeProxyProtocol(row.protocol),
    host: row.host,
    port: normalizeProxyPort(row.port),
    username: row.username ?? null,
    hasPassword: Boolean(row.password),
    enabled: row.enabled === 1,
    remark: row.remark ?? null,
    lastCheckStatus: normalizeProxyCheckStatus(row.last_check_status),
    lastEgressIp: row.last_egress_ip ?? null,
    lastGeoText: row.last_geo_text ?? null,
    lastLatencyMs: typeof row.last_latency_ms === 'number' ? row.last_latency_ms : null,
    lastCheckedAt: row.last_checked_at ?? null,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

function createInitialSnapshot(options: LocalPersistenceRuntimeOptions): DesktopLocalPersistenceSnapshotV1 {
  return {
    status: 'idle',
    registryBackend: 'sqlite',
    storageVersion: STORAGE_VERSION,
    registryRelativePath: REGISTRY_RELATIVE_PATH,
    partitionPattern: PARTITION_PATTERN,
    restoreOrder: [...DEFAULT_RESTORE_ORDER],
    instanceCount: 0,
    activeInstanceCount: 0,
    socialProxies: [],
    workspacePreference: {
      secondaryNavMode: options.defaultSecondaryNavMode ?? 'fixed',
      secondaryNavWidth: clampSecondaryNavWidth(options.defaultSecondaryNavWidth ?? DEFAULT_SECONDARY_NAV_WIDTH),
      platformAsideWidth: DEFAULT_PLATFORM_ASIDE_WIDTH,
      zoomFactor: clampWorkspaceZoomFactor(options.defaultWorkspaceZoomFactor ?? DEFAULT_WORKSPACE_ZOOM_FACTOR),
        defaultCustomerLanguage: null,
        contactProfileSummaryVisibilityOverrides: {},
        defaultTranslationChannel: 'auto',
        forceDefaultTranslationChannel: false,
        messageDisplayTranslationBackgroundColor: null,
        composerTranslationChannel: 'local-provider',
        mainWindowAlwaysOnTop: false,
      defaultProxyAssignmentMode: 'direct',
      businessDns: normalizeBusinessDnsPreference(),
      platformInstanceNavOrder: {},
      lastSection: 'home'
    },
    instances: []
  };
}

function clampSecondaryNavWidth(value?: number | null) {
  if (typeof value !== 'number' || Number.isNaN(value)) {
    return DEFAULT_SECONDARY_NAV_WIDTH;
  }

  return Math.max(MIN_SECONDARY_NAV_WIDTH, Math.min(MAX_SECONDARY_NAV_WIDTH, Math.round(value)));
}

function clampPlatformAsideWidth(value?: number | null) {
  if (typeof value !== 'number' || Number.isNaN(value)) {
    return DEFAULT_PLATFORM_ASIDE_WIDTH;
  }

  return Math.max(MIN_PLATFORM_ASIDE_WIDTH, Math.min(MAX_PLATFORM_ASIDE_WIDTH, Math.round(value)));
}

function clampWorkspaceZoomFactor(value?: number | null) {
  if (typeof value !== 'number' || Number.isNaN(value)) {
    return DEFAULT_WORKSPACE_ZOOM_FACTOR;
  }

  return Math.max(
    MIN_WORKSPACE_ZOOM_FACTOR,
    Math.min(MAX_WORKSPACE_ZOOM_FACTOR, Math.round(value * 100) / 100)
  );
}

function normalizeWorkspacePreferenceLanguage(value?: string | null) {
  const normalized = `${value ?? ''}`.trim();
  return normalized || null;
}

function normalizeMessageDisplayTranslationBackgroundColor(value?: string | null) {
  const normalized = `${value ?? ''}`.trim();
  return /^#[0-9a-f]{6}$/i.test(normalized) ? normalized.toLowerCase() : null;
}

function normalizeComposerTranslationChannel(value?: string | null): ComposerTranslationChannelV1 {
  if (value === 'gpt-input-refine-translate') {
    return 'gpt-input-refine-translate';
  }
  if (value === 'source-original') {
    return 'source-original';
  }
  return 'local-provider';
}

function normalizeDefaultTranslationChannel(value?: string | null): DefaultTranslationChannelV1 {
  if (value === 'google-local' || value === 'gogopad-local') {
    return value;
  }
  if (value === 'gpt-input-refine-translate' || value === 'source-original') {
    return value;
  }
  return 'auto';
}

function defaultTranslationChannelFromLegacyComposer(value?: string | null): DefaultTranslationChannelV1 {
  if (value === 'gpt-input-refine-translate' || value === 'source-original') {
    return value;
  }
  return 'auto';
}

function normalizeTranslationLocalProvider(value?: string | null): TranslationLocalProviderIdV1 {
  return value === 'gogopad-local' ? 'gogopad-local' : 'google-local';
}

function normalizeConversationTranslationPreferenceText(value?: string | null) {
  return `${value ?? ''}`.trim();
}

function buildConversationTranslationPreferenceKey(args: DesktopConversationTranslationPreferenceKeyV1): string {
  return (
    normalizeConversationTranslationPreferenceText(args.conversationId) ||
    normalizeConversationTranslationPreferenceText(args.peerId) ||
    normalizeConversationTranslationPreferenceText(args.title)
  );
}

function mapConversationTranslationPreference(
  row: ConversationTranslationPreferenceRow
): DesktopConversationTranslationPreferenceV1 {
  return {
    id: row.id,
    platform: row.platform,
    accountId: row.account_id,
    conversationKey: row.conversation_key,
    conversationId: row.conversation_id ?? null,
    peerId: row.peer_id ?? null,
    title: row.title ?? null,
    provider: normalizeTranslationLocalProvider(row.provider),
    composerTranslationChannel: normalizeComposerTranslationChannel(row.composer_translation_channel),
    source: 'manual',
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}


function normalizeContactProfileSummaryVisibilityKey(rawKey: string) {
  const normalizedKey = rawKey.trim();
  if (!normalizedKey) {
    return '';
  }
  if (normalizedKey.startsWith('profile:') || normalizedKey.startsWith('tag:')) {
    return normalizedKey;
  }
  return `profile:${normalizedKey}`;
}

function normalizeContactProfileSummaryVisibilityOverrides(value?: unknown) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return {};
  }
  const normalized: Record<string, boolean> = {};
  for (const [key, visible] of Object.entries(value as Record<string, unknown>)) {
    const summaryKey = normalizeContactProfileSummaryVisibilityKey(`${key}`);
    if (!summaryKey) {
      continue;
    }
    normalized[summaryKey] = visible !== false;
  }
  return normalized;
}

function parseContactProfileSummaryVisibilityOverrides(value?: string | null) {
  if (!value) {
    return {};
  }
  try {
    return normalizeContactProfileSummaryVisibilityOverrides(JSON.parse(value));
  } catch {
    return {};
  }
}

function parseJsonObject(value?: string | null): unknown {
  if (!value || !value.trim()) {
    return {};
  }
  try {
    return JSON.parse(value) as unknown;
  } catch {
    return {};
  }
}

function normalizeContactProfileTagColor(value: unknown) {
  const normalized = typeof value === 'string' ? value.trim() : '';
  if (/^#[0-9a-f]{6}$/i.test(normalized)) {
    return normalized.toLowerCase();
  }
  if (/^#[0-9a-f]{3}$/i.test(normalized)) {
    const [, r, g, b] = normalized;
    return `#${r}${r}${g}${g}${b}${b}`.toLowerCase();
  }
  return '';
}

function normalizeContactProfileTagColorMap(value: unknown): Record<string, string> {
  const parsed = typeof value === 'string' ? parseJsonObject(value) : value;
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return {};
  }
  const normalized: Record<string, string> = {};
  for (const [key, color] of Object.entries(parsed as Record<string, unknown>)) {
    const normalizedKey = `${key ?? ''}`.trim();
    const normalizedColor = normalizeContactProfileTagColor(color);
    if (normalizedKey && normalizedColor) {
      normalized[normalizedKey] = normalizedColor;
    }
  }
  return normalized;
}

function normalizeContactProfileTagOptionColorMap(value: unknown): Record<string, Record<string, string>> {
  const parsed = typeof value === 'string' ? parseJsonObject(value) : value;
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return {};
  }
  const normalized: Record<string, Record<string, string>> = {};
  for (const [itemId, optionColors] of Object.entries(parsed as Record<string, unknown>)) {
    const normalizedItemId = `${itemId ?? ''}`.trim();
    const normalizedOptions = normalizeContactProfileTagColorMap(optionColors);
    if (normalizedItemId && Object.keys(normalizedOptions).length > 0) {
      normalized[normalizedItemId] = normalizedOptions;
    }
  }
  return normalized;
}

function normalizeContactProfileTagColorSnapshot(value: unknown): ContactProfileTagColorSnapshotV1 | null {
  const parsed = typeof value === 'string' ? parseJsonObject(value) : value;
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return null;
  }
  const record = parsed as Record<string, unknown>;
  const itemColors = normalizeContactProfileTagColorMap(record.itemColors);
  const optionColors = normalizeContactProfileTagOptionColorMap(record.optionColors);
  const colorSignature = typeof record.colorSignature === 'string' ? record.colorSignature.trim() : '';
  if (!colorSignature || (Object.keys(itemColors).length === 0 && Object.keys(optionColors).length === 0)) {
    return null;
  }
  return {
    schemaVersion: typeof record.schemaVersion === 'string' ? record.schemaVersion.trim() || null : null,
    colorSignature,
    itemColors,
    optionColors,
    savedAt: typeof record.savedAt === 'string' && record.savedAt.trim() ? record.savedAt.trim() : new Date().toISOString()
  };
}

function normalizePlatformInstanceNavOrder(value?: unknown): DesktopPlatformInstanceNavOrderV1 {
  const parsed =
    typeof value === 'string' && value.trim()
      ? (() => {
          try {
            return JSON.parse(value) as unknown;
          } catch {
            return {};
          }
        })()
      : value;
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return {};
  }

  const normalized: DesktopPlatformInstanceNavOrderV1 = {};
  for (const [rawPlatform, rawInstanceIds] of Object.entries(parsed as Record<string, unknown>)) {
    const platform = normalizeSegment(rawPlatform);
    if (!platform || !Array.isArray(rawInstanceIds)) {
      continue;
    }
    const seen = new Set<string>();
    const instanceIds: string[] = [];
    for (const rawInstanceId of rawInstanceIds) {
      const instanceId = `${rawInstanceId ?? ''}`.trim();
      if (!instanceId || seen.has(instanceId)) {
        continue;
      }
      seen.add(instanceId);
      instanceIds.push(instanceId);
    }
    if (instanceIds.length > 0) {
      normalized[platform] = instanceIds;
    }
  }
  return normalized;
}

function omitPlatformInstanceFromNavOrder(
  current: DesktopPlatformInstanceNavOrderV1 | undefined,
  platform: string,
  instanceId: string
): DesktopPlatformInstanceNavOrderV1 {
  const normalized = normalizePlatformInstanceNavOrder(current);
  const normalizedPlatform = normalizeSegment(platform);
  const nextList = (normalized[normalizedPlatform] ?? []).filter((item) => item !== instanceId);
  if (nextList.length > 0) {
    normalized[normalizedPlatform] = nextList;
  } else {
    delete normalized[normalizedPlatform];
  }
  return normalized;
}

function appendPlatformInstanceToNavOrder(
  current: DesktopPlatformInstanceNavOrderV1 | undefined,
  platform: string,
  instanceId: string
): DesktopPlatformInstanceNavOrderV1 {
  const normalized = omitPlatformInstanceFromNavOrder(current, platform, instanceId);
  const normalizedPlatform = normalizeSegment(platform);
  normalized[normalizedPlatform] = [...(normalized[normalizedPlatform] ?? []), instanceId];
  return normalized;
}

function mapPlatformInstance(row: PlatformInstanceRow): DesktopPlatformInstanceV1 {
  return {
    instanceId: row.instance_id,
    userId: row.user_id,
    platform: row.platform,
    displayName: row.display_name,
    navVisible: Boolean(row.nav_visible),
    remark: row.remark ?? null,
    remarkColor: row.remark_color ?? null,
    accountLanguage: row.account_language ?? null,
    customerLanguage: row.customer_language ?? null,
    sourceUrl: row.source_url ?? null,
    proxyMode: row.proxy_mode ?? null,
    proxyAssignmentMode: normalizeProxyAssignmentMode(row.proxy_assignment_mode ?? row.proxy_mode),
    manualProxyId: row.manual_proxy_id ?? null,
    resolvedProxyId: row.resolved_proxy_id ?? null,
    proxyBindingPending: row.proxy_binding_pending === 1,
    proxyLastAppliedAt: row.proxy_last_applied_at ?? null,
    proxyLastApplyError: row.proxy_last_apply_error ?? null,
    userAgent: row.user_agent ?? null,
    timezone: row.timezone ?? null,
    geoLocation: row.geo_location ?? null,
    partitionKey: row.partition_key,
    status: row.status,
    cachedAvatarUrl: row.cached_avatar_url ?? null,
    cachedDisplayName: row.cached_display_name ?? null,
    cachedUid: row.cached_uid ?? null,
    sortOrder: row.sort_order,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    lastOpenedAt: row.last_opened_at ?? undefined,
    lastAuthAt: row.last_auth_at ?? null,
    lastOfflineAt: row.last_offline_at ?? null,
    archivedAt: row.archived_at ?? null
  };
}

function isActiveInstance(status: DesktopPlatformInstanceStatusV1) {
  return status !== 'archived';
}

export function createLocalPersistenceRuntime(options: LocalPersistenceRuntimeOptions = {}): LocalPersistenceRuntime {
  const registryPath = path.join(app.getPath('userData'), REGISTRY_RELATIVE_PATH);
  const defaultSecondaryNavMode = options.defaultSecondaryNavMode ?? 'fixed';
  const defaultSecondaryNavWidth = clampSecondaryNavWidth(options.defaultSecondaryNavWidth ?? DEFAULT_SECONDARY_NAV_WIDTH);
  const defaultWorkspaceZoomFactor = clampWorkspaceZoomFactor(options.defaultWorkspaceZoomFactor ?? DEFAULT_WORKSPACE_ZOOM_FACTOR);
  let snapshot = createInitialSnapshot(options);
  let database: DatabaseSync | null = null;

  async function ensureStorageRoot() {
    await mkdir(path.dirname(registryPath), { recursive: true });
  }

  function getDatabase() {
    if (database) {
      return database;
    }

    database = new DatabaseSync(registryPath);
    database.exec('PRAGMA journal_mode = WAL;');
    database.exec('PRAGMA foreign_keys = ON;');
    return database;
  }

  function closeDatabase() {
    if (!database) {
      return;
    }
    database.close();
    database = null;
  }

  function ensureSchema(db: DatabaseSync) {
    db.exec(`
      CREATE TABLE IF NOT EXISTS storage_meta (
        id INTEGER PRIMARY KEY CHECK (id = 1),
        schema_version INTEGER NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS workspace_preference (
        user_id TEXT PRIMARY KEY,
        secondary_nav_mode TEXT NOT NULL,
        secondary_nav_width INTEGER NOT NULL DEFAULT 150,
        platform_aside_width INTEGER NOT NULL DEFAULT 356,
        zoom_factor REAL NOT NULL DEFAULT 1,
        default_customer_language TEXT,
        contact_profile_summary_visibility_overrides TEXT,
        default_translation_channel TEXT NOT NULL DEFAULT 'auto',
        force_default_translation_channel INTEGER NOT NULL DEFAULT 0,
        message_display_translation_background_color TEXT,
        composer_translation_channel TEXT,
        main_window_always_on_top INTEGER NOT NULL DEFAULT 0,
        default_proxy_assignment_mode TEXT NOT NULL DEFAULT 'direct',
        business_dns_mode TEXT NOT NULL DEFAULT 'auto',
        business_dns_selected_provider TEXT,
        business_dns_recommended_provider TEXT,
        business_dns_last_checked_at TEXT,
        business_dns_last_error TEXT,
        business_dns_results TEXT,
        platform_instance_nav_order TEXT,
        last_section TEXT,
        last_platform TEXT,
        last_instance_id TEXT,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS platform_instance (
        instance_id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        platform TEXT NOT NULL,
        display_name TEXT NOT NULL,
        nav_visible INTEGER NOT NULL DEFAULT 0,
        remark TEXT,
        remark_color TEXT,
        account_language TEXT,
        customer_language TEXT,
        source_url TEXT,
        proxy_mode TEXT,
        proxy_assignment_mode TEXT NOT NULL DEFAULT 'direct',
        manual_proxy_id TEXT,
        resolved_proxy_id TEXT,
        proxy_binding_pending INTEGER NOT NULL DEFAULT 0,
        proxy_last_applied_at TEXT,
        proxy_last_apply_error TEXT,
        user_agent TEXT,
        timezone TEXT,
        geo_location TEXT,
        partition_key TEXT NOT NULL UNIQUE,
        status TEXT NOT NULL,
        cached_avatar_url TEXT,
        cached_display_name TEXT,
        cached_uid TEXT,
        sort_order INTEGER NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        last_opened_at TEXT,
        last_auth_at TEXT,
        last_offline_at TEXT,
        archived_at TEXT
      );

      CREATE INDEX IF NOT EXISTS idx_platform_instance_user_sort
      ON platform_instance (user_id, sort_order, created_at);

      CREATE INDEX IF NOT EXISTS idx_platform_instance_user_platform
      ON platform_instance (user_id, platform);

      CREATE TABLE IF NOT EXISTS social_proxy_config (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        name TEXT NOT NULL,
        protocol TEXT NOT NULL,
        host TEXT NOT NULL,
        port INTEGER NOT NULL,
        username TEXT,
        password TEXT,
        enabled INTEGER NOT NULL DEFAULT 1,
        remark TEXT,
        last_check_status TEXT NOT NULL DEFAULT 'unchecked',
        last_egress_ip TEXT,
        last_geo_text TEXT,
        last_latency_ms INTEGER,
        last_checked_at TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_social_proxy_config_user_sort
      ON social_proxy_config (user_id, created_at);

      CREATE TABLE IF NOT EXISTS quick_phrase_customer_send_state (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        platform TEXT NOT NULL,
        instance_id TEXT NOT NULL,
        conversation_key TEXT NOT NULL,
        phrase_id TEXT NOT NULL,
        phrase_title_snapshot TEXT,
        status TEXT NOT NULL,
        sent_at TEXT,
        failed_at TEXT,
        last_error TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        UNIQUE(user_id, platform, instance_id, conversation_key, phrase_id)
      );

      CREATE INDEX IF NOT EXISTS idx_quick_phrase_customer_send_state_lookup
      ON quick_phrase_customer_send_state (user_id, platform, instance_id, conversation_key, phrase_id);

      CREATE TABLE IF NOT EXISTS conversation_translation_preference (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        platform TEXT NOT NULL,
        account_id TEXT NOT NULL,
        conversation_key TEXT NOT NULL,
        conversation_id TEXT,
        peer_id TEXT,
        title TEXT,
        provider TEXT NOT NULL,
        composer_translation_channel TEXT NOT NULL,
        source TEXT NOT NULL DEFAULT 'manual',
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        UNIQUE(user_id, platform, account_id, conversation_key)
      );

      CREATE INDEX IF NOT EXISTS idx_conversation_translation_preference_lookup
      ON conversation_translation_preference (user_id, platform, account_id, conversation_key);

      CREATE TABLE IF NOT EXISTS contact_profile_tag_color_snapshot (
        user_id TEXT PRIMARY KEY,
        schema_version TEXT,
        color_signature TEXT NOT NULL,
        item_colors TEXT NOT NULL,
        option_colors TEXT NOT NULL,
        saved_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
    `);

    const workspacePreferenceColumns = new Set(
      (
        db.prepare(`
          SELECT name
          FROM pragma_table_info('workspace_preference')
        `).all() as Array<{ name: string }>
      ).map((column) => column.name)
    );
    if (!workspacePreferenceColumns.has('secondary_nav_width')) {
      db.exec(`ALTER TABLE workspace_preference ADD COLUMN secondary_nav_width INTEGER NOT NULL DEFAULT ${DEFAULT_SECONDARY_NAV_WIDTH}`);
    }
    if (!workspacePreferenceColumns.has('platform_aside_width')) {
      db.exec(
        `ALTER TABLE workspace_preference ADD COLUMN platform_aside_width INTEGER NOT NULL DEFAULT ${DEFAULT_PLATFORM_ASIDE_WIDTH}`
      );
    }
    if (!workspacePreferenceColumns.has('zoom_factor')) {
      db.exec(`ALTER TABLE workspace_preference ADD COLUMN zoom_factor REAL NOT NULL DEFAULT ${DEFAULT_WORKSPACE_ZOOM_FACTOR}`);
    }
    if (!workspacePreferenceColumns.has('default_customer_language')) {
      db.exec(`ALTER TABLE workspace_preference ADD COLUMN default_customer_language TEXT`);
    }
    if (!workspacePreferenceColumns.has('contact_profile_summary_visibility_overrides')) {
      db.exec(`ALTER TABLE workspace_preference ADD COLUMN contact_profile_summary_visibility_overrides TEXT`);
    }
    const addedDefaultTranslationChannelColumn = !workspacePreferenceColumns.has('default_translation_channel');
    if (addedDefaultTranslationChannelColumn) {
      db.exec(`ALTER TABLE workspace_preference ADD COLUMN default_translation_channel TEXT NOT NULL DEFAULT 'auto'`);
    }
    if (!workspacePreferenceColumns.has('force_default_translation_channel')) {
      db.exec(`ALTER TABLE workspace_preference ADD COLUMN force_default_translation_channel INTEGER NOT NULL DEFAULT 0`);
    }
    if (!workspacePreferenceColumns.has('message_display_translation_background_color')) {
      db.exec(`ALTER TABLE workspace_preference ADD COLUMN message_display_translation_background_color TEXT`);
    }
    if (!workspacePreferenceColumns.has('composer_translation_channel')) {
      db.exec(`ALTER TABLE workspace_preference ADD COLUMN composer_translation_channel TEXT`);
    }
    if (addedDefaultTranslationChannelColumn) {
      db.exec(`
        UPDATE workspace_preference
        SET default_translation_channel = CASE
          WHEN composer_translation_channel = 'gpt-input-refine-translate' THEN 'gpt-input-refine-translate'
          WHEN composer_translation_channel = 'source-original' THEN 'source-original'
          ELSE 'auto'
        END
      `);
    }
    if (!workspacePreferenceColumns.has('main_window_always_on_top')) {
      db.exec(`ALTER TABLE workspace_preference ADD COLUMN main_window_always_on_top INTEGER NOT NULL DEFAULT 0`);
    }
    if (!workspacePreferenceColumns.has('default_proxy_assignment_mode')) {
      db.exec(`ALTER TABLE workspace_preference ADD COLUMN default_proxy_assignment_mode TEXT NOT NULL DEFAULT 'direct'`);
    }
    if (!workspacePreferenceColumns.has('business_dns_mode')) {
      db.exec(`ALTER TABLE workspace_preference ADD COLUMN business_dns_mode TEXT NOT NULL DEFAULT 'auto'`);
    }
    if (!workspacePreferenceColumns.has('business_dns_selected_provider')) {
      db.exec(`ALTER TABLE workspace_preference ADD COLUMN business_dns_selected_provider TEXT`);
    }
    if (!workspacePreferenceColumns.has('business_dns_recommended_provider')) {
      db.exec(`ALTER TABLE workspace_preference ADD COLUMN business_dns_recommended_provider TEXT`);
    }
    if (!workspacePreferenceColumns.has('business_dns_last_checked_at')) {
      db.exec(`ALTER TABLE workspace_preference ADD COLUMN business_dns_last_checked_at TEXT`);
    }
    if (!workspacePreferenceColumns.has('business_dns_last_error')) {
      db.exec(`ALTER TABLE workspace_preference ADD COLUMN business_dns_last_error TEXT`);
    }
    if (!workspacePreferenceColumns.has('business_dns_results')) {
      db.exec(`ALTER TABLE workspace_preference ADD COLUMN business_dns_results TEXT`);
    }
    if (!workspacePreferenceColumns.has('platform_instance_nav_order')) {
      db.exec(`ALTER TABLE workspace_preference ADD COLUMN platform_instance_nav_order TEXT`);
    }
    if (!workspacePreferenceColumns.has('last_section')) {
      db.exec(`ALTER TABLE workspace_preference ADD COLUMN last_section TEXT`);
    }

    const platformInstanceColumns = new Set(
      (
        db.prepare(`
          SELECT name
          FROM pragma_table_info('platform_instance')
        `).all() as Array<{ name: string }>
      ).map((column) => column.name)
    );
    const requiredColumns: Array<[string, string]> = [
      ['nav_visible', 'INTEGER NOT NULL DEFAULT 0'],
      ['remark', 'TEXT'],
      ['remark_color', 'TEXT'],
      ['account_language', 'TEXT'],
      ['customer_language', 'TEXT'],
      ['source_url', 'TEXT'],
      ['proxy_mode', 'TEXT'],
      ['proxy_assignment_mode', "TEXT NOT NULL DEFAULT 'direct'"],
      ['manual_proxy_id', 'TEXT'],
      ['resolved_proxy_id', 'TEXT'],
      ['proxy_binding_pending', 'INTEGER NOT NULL DEFAULT 0'],
      ['proxy_last_applied_at', 'TEXT'],
      ['proxy_last_apply_error', 'TEXT'],
      ['user_agent', 'TEXT'],
      ['timezone', 'TEXT'],
      ['geo_location', 'TEXT'],
      ['cached_avatar_url', 'TEXT'],
      ['cached_display_name', 'TEXT'],
      ['cached_uid', 'TEXT'],
      ['last_auth_at', 'TEXT'],
      ['last_offline_at', 'TEXT']
    ];
    for (const [columnName, columnType] of requiredColumns) {
      if (!platformInstanceColumns.has(columnName)) {
        db.exec(`ALTER TABLE platform_instance ADD COLUMN ${columnName} ${columnType}`);
      }
    }

    const now = new Date().toISOString();
    db.prepare(`
      INSERT INTO storage_meta (id, schema_version, created_at, updated_at)
      VALUES (1, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        schema_version = excluded.schema_version,
        updated_at = excluded.updated_at
    `).run(STORAGE_VERSION, now, now);
  }

  function loadWorkspacePreference(
    db: DatabaseSync,
    userId?: string
  ): DesktopWorkspacePreferenceSnapshotV1 {
    if (!userId) {
      return {
        secondaryNavMode: defaultSecondaryNavMode,
        secondaryNavWidth: defaultSecondaryNavWidth,
        platformAsideWidth: DEFAULT_PLATFORM_ASIDE_WIDTH,
        zoomFactor: defaultWorkspaceZoomFactor,
        defaultCustomerLanguage: null,
        contactProfileSummaryVisibilityOverrides: {},
        defaultTranslationChannel: 'auto',
        forceDefaultTranslationChannel: false,
        composerTranslationChannel: 'local-provider',
        mainWindowAlwaysOnTop: false,
        defaultProxyAssignmentMode: 'direct',
        businessDns: normalizeBusinessDnsPreference(),
        platformInstanceNavOrder: {},
        lastSection: 'home',
        lastPlatform: null,
        lastInstanceId: null
      };
    }

    const row = db
      .prepare(`
        SELECT
          secondary_nav_mode,
          secondary_nav_width,
          platform_aside_width,
          zoom_factor,
          default_customer_language,
          contact_profile_summary_visibility_overrides,
          default_translation_channel,
          force_default_translation_channel,
          message_display_translation_background_color,
          composer_translation_channel,
          main_window_always_on_top,
          default_proxy_assignment_mode,
          business_dns_mode,
          business_dns_selected_provider,
          business_dns_recommended_provider,
          business_dns_last_checked_at,
          business_dns_last_error,
          business_dns_results,
          platform_instance_nav_order,
          last_section,
          last_platform,
          last_instance_id
        FROM workspace_preference
        WHERE user_id = ?
      `)
      .get(userId) as
      | {
          secondary_nav_mode?: string;
          secondary_nav_width?: number | null;
          platform_aside_width?: number | null;
          zoom_factor?: number | null;
          default_customer_language?: string | null;
          contact_profile_summary_visibility_overrides?: string | null;
          default_translation_channel?: string | null;
          force_default_translation_channel?: number | null;
          message_display_translation_background_color?: string | null;
          composer_translation_channel?: string | null;
          main_window_always_on_top?: number | null;
          default_proxy_assignment_mode?: string | null;
          business_dns_mode?: string | null;
          business_dns_selected_provider?: string | null;
          business_dns_recommended_provider?: string | null;
          business_dns_last_checked_at?: string | null;
          business_dns_last_error?: string | null;
          business_dns_results?: string | null;
          platform_instance_nav_order?: string | null;
          last_section?: string | null;
          last_platform?: string | null;
          last_instance_id?: string | null;
        }
      | undefined;

    return {
      secondaryNavMode: row?.secondary_nav_mode === 'floating' ? 'floating' : defaultSecondaryNavMode,
      secondaryNavWidth: clampSecondaryNavWidth(row?.secondary_nav_width ?? defaultSecondaryNavWidth),
      platformAsideWidth: clampPlatformAsideWidth(row?.platform_aside_width ?? DEFAULT_PLATFORM_ASIDE_WIDTH),
      zoomFactor: clampWorkspaceZoomFactor(row?.zoom_factor ?? defaultWorkspaceZoomFactor),
      defaultCustomerLanguage: normalizeWorkspacePreferenceLanguage(row?.default_customer_language),
      contactProfileSummaryVisibilityOverrides: parseContactProfileSummaryVisibilityOverrides(
        row?.contact_profile_summary_visibility_overrides
      ),
      defaultTranslationChannel: normalizeDefaultTranslationChannel(
        row?.default_translation_channel ?? defaultTranslationChannelFromLegacyComposer(row?.composer_translation_channel)
      ),
      forceDefaultTranslationChannel: Boolean(row?.force_default_translation_channel),
      messageDisplayTranslationBackgroundColor: normalizeMessageDisplayTranslationBackgroundColor(
        row?.message_display_translation_background_color
      ),
      composerTranslationChannel: normalizeComposerTranslationChannel(row?.composer_translation_channel),
      mainWindowAlwaysOnTop: Boolean(row?.main_window_always_on_top),
      defaultProxyAssignmentMode: normalizeDefaultProxyAssignmentMode(row?.default_proxy_assignment_mode),
      businessDns: normalizeBusinessDnsPreference({
        mode: normalizeBusinessDnsMode(row?.business_dns_mode),
        selectedProviderId: normalizeBusinessDnsProviderId(row?.business_dns_selected_provider),
        recommendedProviderId: normalizeBusinessDnsProviderId(row?.business_dns_recommended_provider),
        lastCheckedAt: row?.business_dns_last_checked_at ?? null,
        lastError: row?.business_dns_last_error ?? null,
        results: normalizeBusinessDnsResults(row?.business_dns_results)
      }),
      platformInstanceNavOrder: normalizePlatformInstanceNavOrder(row?.platform_instance_nav_order),
      lastSection:
        row?.last_section === 'platform' ||
        row?.last_section === 'user' ||
        row?.last_section === 'settings' ||
        row?.last_section === 'teams' ||
        row?.last_section === 'home'
          ? row.last_section
          : 'home',
      lastPlatform: row?.last_platform ?? null,
      lastInstanceId: row?.last_instance_id ?? null
    };
  }

  function loadPlatformInstances(db: DatabaseSync, userId?: string): DesktopPlatformInstanceV1[] {
    if (!userId) {
      return [];
    }

    const rows = db
      .prepare(`
        SELECT
          instance_id,
          user_id,
          platform,
          display_name,
          nav_visible,
          remark,
          remark_color,
          account_language,
          customer_language,
          source_url,
          proxy_mode,
          proxy_assignment_mode,
          manual_proxy_id,
          resolved_proxy_id,
          proxy_binding_pending,
          proxy_last_applied_at,
          proxy_last_apply_error,
          user_agent,
          timezone,
          geo_location,
          partition_key,
          status,
          cached_avatar_url,
          cached_display_name,
          cached_uid,
          sort_order,
          created_at,
          updated_at,
          last_opened_at,
          last_auth_at,
          last_offline_at,
          archived_at
        FROM platform_instance
        WHERE user_id = ?
        ORDER BY sort_order ASC, created_at ASC
      `)
      .all(userId) as unknown as PlatformInstanceRow[];

    return rows.map(mapPlatformInstance);
  }

  function writeWorkspacePreferenceSnapshot(
    db: DatabaseSync,
    userId: string,
    preference: DesktopWorkspacePreferenceSnapshotV1,
    now: string
  ) {
    const businessDns = normalizeBusinessDnsPreference(preference.businessDns);
    db.prepare(`
      INSERT INTO workspace_preference (
        user_id,
        secondary_nav_mode,
        secondary_nav_width,
        platform_aside_width,
        zoom_factor,
        default_customer_language,
        contact_profile_summary_visibility_overrides,
        default_translation_channel,
        force_default_translation_channel,
        message_display_translation_background_color,
        composer_translation_channel,
        main_window_always_on_top,
        default_proxy_assignment_mode,
        business_dns_mode,
        business_dns_selected_provider,
        business_dns_recommended_provider,
        business_dns_last_checked_at,
        business_dns_last_error,
        business_dns_results,
        platform_instance_nav_order,
        last_section,
        last_platform,
        last_instance_id,
        updated_at
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(user_id) DO UPDATE SET
        secondary_nav_mode = excluded.secondary_nav_mode,
        secondary_nav_width = excluded.secondary_nav_width,
        platform_aside_width = excluded.platform_aside_width,
        zoom_factor = excluded.zoom_factor,
        default_customer_language = excluded.default_customer_language,
        contact_profile_summary_visibility_overrides = excluded.contact_profile_summary_visibility_overrides,
        default_translation_channel = excluded.default_translation_channel,
        force_default_translation_channel = excluded.force_default_translation_channel,
        message_display_translation_background_color = excluded.message_display_translation_background_color,
        composer_translation_channel = excluded.composer_translation_channel,
        main_window_always_on_top = excluded.main_window_always_on_top,
        default_proxy_assignment_mode = excluded.default_proxy_assignment_mode,
        business_dns_mode = excluded.business_dns_mode,
        business_dns_selected_provider = excluded.business_dns_selected_provider,
        business_dns_recommended_provider = excluded.business_dns_recommended_provider,
        business_dns_last_checked_at = excluded.business_dns_last_checked_at,
        business_dns_last_error = excluded.business_dns_last_error,
        business_dns_results = excluded.business_dns_results,
        platform_instance_nav_order = excluded.platform_instance_nav_order,
        last_section = excluded.last_section,
        last_platform = excluded.last_platform,
        last_instance_id = excluded.last_instance_id,
        updated_at = excluded.updated_at
    `).run(
      userId,
      preference.secondaryNavMode ?? defaultSecondaryNavMode,
      clampSecondaryNavWidth(preference.secondaryNavWidth ?? defaultSecondaryNavWidth),
      clampPlatformAsideWidth(preference.platformAsideWidth ?? DEFAULT_PLATFORM_ASIDE_WIDTH),
      clampWorkspaceZoomFactor(preference.zoomFactor ?? defaultWorkspaceZoomFactor),
      normalizeWorkspacePreferenceLanguage(preference.defaultCustomerLanguage),
      JSON.stringify(normalizeContactProfileSummaryVisibilityOverrides(preference.contactProfileSummaryVisibilityOverrides)),
      normalizeDefaultTranslationChannel(preference.defaultTranslationChannel),
      preference.forceDefaultTranslationChannel === true ? 1 : 0,
      normalizeMessageDisplayTranslationBackgroundColor(preference.messageDisplayTranslationBackgroundColor),
      normalizeComposerTranslationChannel(preference.composerTranslationChannel),
      preference.mainWindowAlwaysOnTop === true ? 1 : 0,
      normalizeDefaultProxyAssignmentMode(preference.defaultProxyAssignmentMode),
      businessDns.mode,
      businessDns.selectedProviderId ?? null,
      businessDns.recommendedProviderId ?? null,
      businessDns.lastCheckedAt ?? null,
      businessDns.lastError ?? null,
      JSON.stringify(businessDns.results),
      JSON.stringify(normalizePlatformInstanceNavOrder(preference.platformInstanceNavOrder)),
      preference.lastSection ?? 'home',
      preference.lastPlatform ?? null,
      preference.lastInstanceId ?? null,
      now
    );
  }

  function writePlatformInstanceNavOrder(
    db: DatabaseSync,
    userId: string,
    nextOrder: DesktopPlatformInstanceNavOrderV1,
    now: string
  ) {
    writeWorkspacePreferenceSnapshot(
      db,
      userId,
      {
        ...loadWorkspacePreference(db, userId),
        platformInstanceNavOrder: normalizePlatformInstanceNavOrder(nextOrder)
      },
      now
    );
  }

  function loadSocialProxyConfigs(db: DatabaseSync, userId?: string): DesktopSocialProxyConfigV1[] {
    if (!userId) {
      return [];
    }

    const rows = db
      .prepare(`
        SELECT
          id,
          user_id,
          name,
          protocol,
          host,
          port,
          username,
          password,
          enabled,
          remark,
          last_check_status,
          last_egress_ip,
          last_geo_text,
          last_latency_ms,
          last_checked_at,
          created_at,
          updated_at
        FROM social_proxy_config
        WHERE user_id = ?
        ORDER BY created_at ASC
      `)
      .all(userId) as unknown as SocialProxyConfigRow[];

    return rows.map(mapSocialProxyConfig);
  }

  function refreshSnapshot(userId?: string) {
    const db = getDatabase();
    ensureSchema(db);
    const workspacePreference = loadWorkspacePreference(db, userId);
    const instances = loadPlatformInstances(db, userId);
    const socialProxies = loadSocialProxyConfigs(db, userId);

    snapshot = {
      ...snapshot,
      status: 'ready',
      currentUserId: userId,
      storageVersion: STORAGE_VERSION,
      registryRelativePath: REGISTRY_RELATIVE_PATH,
      partitionPattern: PARTITION_PATTERN,
      restoreOrder: [...DEFAULT_RESTORE_ORDER],
      workspacePreference,
      instances,
      socialProxies,
      instanceCount: instances.length,
      activeInstanceCount: instances.filter((instance) => isActiveInstance(instance.status)).length,
      lastRestoreAt: new Date().toISOString(),
      lastError: undefined
    };

    return snapshot;
  }

  return {
    snapshot() {
      return snapshot;
    },
    async restore(args = {}) {
      try {
        await ensureStorageRoot();
        return refreshSnapshot(args.userId);
      } catch (error) {
        snapshot = {
          ...snapshot,
          status: 'failed',
          currentUserId: args.userId,
          lastRestoreAt: new Date().toISOString(),
          lastError: error instanceof Error ? error.message : 'local_persistence_restore_failed'
        };
        return snapshot;
      }
    },
    async clear() {
      snapshot = {
        ...createInitialSnapshot(options),
        status: 'ready',
        lastRestoreAt: new Date().toISOString()
      };
      return snapshot;
    },
    close() {
      closeDatabase();
    },
    resolvePartitionKey(userId, platform, instanceId) {
      return buildPlatformPartitionKey(userId, platform, instanceId);
    },
    async setWorkspacePreference(args) {
      try {
        await ensureStorageRoot();
        const db = getDatabase();
        ensureSchema(db);

        if (args.userId) {
          const now = new Date().toISOString();
          const nextSecondaryNavMode = args.secondaryNavMode ?? snapshot.workspacePreference?.secondaryNavMode ?? defaultSecondaryNavMode;
          const nextSecondaryNavWidth = clampSecondaryNavWidth(args.secondaryNavWidth ?? snapshot.workspacePreference?.secondaryNavWidth ?? defaultSecondaryNavWidth);
          const nextPlatformAsideWidth = clampPlatformAsideWidth(
            args.platformAsideWidth ?? snapshot.workspacePreference?.platformAsideWidth ?? DEFAULT_PLATFORM_ASIDE_WIDTH
          );
          const nextZoomFactor = clampWorkspaceZoomFactor(
            args.zoomFactor ?? snapshot.workspacePreference?.zoomFactor ?? defaultWorkspaceZoomFactor
          );
          const nextDefaultCustomerLanguage = Object.prototype.hasOwnProperty.call(args, 'defaultCustomerLanguage')
            ? normalizeWorkspacePreferenceLanguage(args.defaultCustomerLanguage)
            : snapshot.workspacePreference?.defaultCustomerLanguage ?? null;
          const nextContactProfileSummaryVisibilityOverrides = Object.prototype.hasOwnProperty.call(
            args,
            'contactProfileSummaryVisibilityOverrides'
          )
            ? normalizeContactProfileSummaryVisibilityOverrides(args.contactProfileSummaryVisibilityOverrides)
            : snapshot.workspacePreference?.contactProfileSummaryVisibilityOverrides ?? {};
          const nextDefaultTranslationChannel = Object.prototype.hasOwnProperty.call(args, 'defaultTranslationChannel')
            ? normalizeDefaultTranslationChannel(args.defaultTranslationChannel)
            : snapshot.workspacePreference?.defaultTranslationChannel ?? 'auto';
          const nextForceDefaultTranslationChannel = Object.prototype.hasOwnProperty.call(args, 'forceDefaultTranslationChannel')
            ? args.forceDefaultTranslationChannel === true
            : snapshot.workspacePreference?.forceDefaultTranslationChannel === true;
          const nextMessageDisplayTranslationBackgroundColor = Object.prototype.hasOwnProperty.call(
            args,
            'messageDisplayTranslationBackgroundColor'
          )
            ? normalizeMessageDisplayTranslationBackgroundColor(args.messageDisplayTranslationBackgroundColor)
            : snapshot.workspacePreference?.messageDisplayTranslationBackgroundColor ?? null;
          const nextComposerTranslationChannel = Object.prototype.hasOwnProperty.call(args, 'composerTranslationChannel')
            ? normalizeComposerTranslationChannel(args.composerTranslationChannel)
            : snapshot.workspacePreference?.composerTranslationChannel ?? 'local-provider';
          const nextMainWindowAlwaysOnTop = Object.prototype.hasOwnProperty.call(args, 'mainWindowAlwaysOnTop')
            ? args.mainWindowAlwaysOnTop === true
            : snapshot.workspacePreference?.mainWindowAlwaysOnTop === true;
          const nextDefaultProxyAssignmentMode = Object.prototype.hasOwnProperty.call(args, 'defaultProxyAssignmentMode')
            ? normalizeDefaultProxyAssignmentMode(args.defaultProxyAssignmentMode)
            : snapshot.workspacePreference?.defaultProxyAssignmentMode ?? 'direct';
          const nextBusinessDns = Object.prototype.hasOwnProperty.call(args, 'businessDns')
            ? normalizeBusinessDnsPreference(args.businessDns)
            : normalizeBusinessDnsPreference(snapshot.workspacePreference?.businessDns);
          const nextPlatformInstanceNavOrder = Object.prototype.hasOwnProperty.call(args, 'platformInstanceNavOrder')
            ? normalizePlatformInstanceNavOrder(args.platformInstanceNavOrder)
            : normalizePlatformInstanceNavOrder(snapshot.workspacePreference?.platformInstanceNavOrder);
          db.prepare(`
            INSERT INTO workspace_preference (
              user_id,
              secondary_nav_mode,
              secondary_nav_width,
              platform_aside_width,
              zoom_factor,
              default_customer_language,
              contact_profile_summary_visibility_overrides,
              default_translation_channel,
              force_default_translation_channel,
              message_display_translation_background_color,
              composer_translation_channel,
              main_window_always_on_top,
              default_proxy_assignment_mode,
              business_dns_mode,
              business_dns_selected_provider,
              business_dns_recommended_provider,
              business_dns_last_checked_at,
              business_dns_last_error,
              business_dns_results,
              platform_instance_nav_order,
              last_section,
              last_platform,
              last_instance_id,
              updated_at
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(user_id) DO UPDATE SET
              secondary_nav_mode = excluded.secondary_nav_mode,
              secondary_nav_width = excluded.secondary_nav_width,
              platform_aside_width = excluded.platform_aside_width,
              zoom_factor = excluded.zoom_factor,
              default_customer_language = excluded.default_customer_language,
              contact_profile_summary_visibility_overrides = excluded.contact_profile_summary_visibility_overrides,
              default_translation_channel = excluded.default_translation_channel,
              force_default_translation_channel = excluded.force_default_translation_channel,
              message_display_translation_background_color = excluded.message_display_translation_background_color,
              composer_translation_channel = excluded.composer_translation_channel,
              main_window_always_on_top = excluded.main_window_always_on_top,
              default_proxy_assignment_mode = excluded.default_proxy_assignment_mode,
              business_dns_mode = excluded.business_dns_mode,
              business_dns_selected_provider = excluded.business_dns_selected_provider,
              business_dns_recommended_provider = excluded.business_dns_recommended_provider,
              business_dns_last_checked_at = excluded.business_dns_last_checked_at,
              business_dns_last_error = excluded.business_dns_last_error,
              business_dns_results = excluded.business_dns_results,
              platform_instance_nav_order = excluded.platform_instance_nav_order,
              last_section = excluded.last_section,
              last_platform = excluded.last_platform,
              last_instance_id = excluded.last_instance_id,
              updated_at = excluded.updated_at
          `).run(
            args.userId,
            nextSecondaryNavMode,
            nextSecondaryNavWidth,
            nextPlatformAsideWidth,
            nextZoomFactor,
            nextDefaultCustomerLanguage,
            JSON.stringify(nextContactProfileSummaryVisibilityOverrides),
            nextDefaultTranslationChannel,
            nextForceDefaultTranslationChannel ? 1 : 0,
            nextMessageDisplayTranslationBackgroundColor,
            nextComposerTranslationChannel,
            nextMainWindowAlwaysOnTop ? 1 : 0,
            nextDefaultProxyAssignmentMode,
            nextBusinessDns.mode,
            nextBusinessDns.selectedProviderId ?? null,
            nextBusinessDns.recommendedProviderId ?? null,
            nextBusinessDns.lastCheckedAt ?? null,
            nextBusinessDns.lastError ?? null,
            JSON.stringify(nextBusinessDns.results),
            JSON.stringify(nextPlatformInstanceNavOrder),
            args.lastSection ?? snapshot.workspacePreference?.lastSection ?? 'home',
            args.lastPlatform ?? snapshot.workspacePreference?.lastPlatform ?? null,
            args.lastInstanceId ?? snapshot.workspacePreference?.lastInstanceId ?? null,
            now
          );
        }

        return refreshSnapshot(args.userId ?? snapshot.currentUserId);
      } catch (error) {
        snapshot = {
          ...snapshot,
          status: 'failed',
          lastRestoreAt: new Date().toISOString(),
          lastError: error instanceof Error ? error.message : 'local_persistence_workspace_preference_failed'
        };
        return snapshot;
      }
    },
    readContactProfileTagColorSnapshot(userId) {
      const normalizedUserId = `${userId ?? ''}`.trim();
      if (!normalizedUserId) {
        return null;
      }
      const db = getDatabase();
      ensureSchema(db);
      const row = db
        .prepare(`
          SELECT
            schema_version,
            color_signature,
            item_colors,
            option_colors,
            saved_at
          FROM contact_profile_tag_color_snapshot
          WHERE user_id = ?
        `)
        .get(normalizedUserId) as
        | {
            schema_version?: string | null;
            color_signature?: string | null;
            item_colors?: string | null;
            option_colors?: string | null;
            saved_at?: string | null;
          }
        | undefined;
      if (!row) {
        return null;
      }
      return normalizeContactProfileTagColorSnapshot({
        schemaVersion: row.schema_version ?? null,
        colorSignature: row.color_signature ?? '',
        itemColors: row.item_colors ?? '{}',
        optionColors: row.option_colors ?? '{}',
        savedAt: row.saved_at ?? ''
      });
    },
    writeContactProfileTagColorSnapshot(args) {
      const normalizedUserId = `${args.userId ?? ''}`.trim();
      const normalizedSnapshot = normalizeContactProfileTagColorSnapshot(args.snapshot);
      if (!normalizedUserId || !normalizedSnapshot) {
        return;
      }
      const db = getDatabase();
      ensureSchema(db);
      const now = new Date().toISOString();
      db.prepare(`
        INSERT INTO contact_profile_tag_color_snapshot (
          user_id,
          schema_version,
          color_signature,
          item_colors,
          option_colors,
          saved_at,
          updated_at
        )
        VALUES (?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(user_id) DO UPDATE SET
          schema_version = excluded.schema_version,
          color_signature = excluded.color_signature,
          item_colors = excluded.item_colors,
          option_colors = excluded.option_colors,
          saved_at = excluded.saved_at,
          updated_at = excluded.updated_at
      `).run(
        normalizedUserId,
        normalizedSnapshot.schemaVersion ?? null,
        normalizedSnapshot.colorSignature,
        JSON.stringify(normalizedSnapshot.itemColors),
        JSON.stringify(normalizedSnapshot.optionColors),
        normalizedSnapshot.savedAt || now,
        now
      );
    },
    resolvePlatformInstance(args) {
      const instances =
        snapshot.currentUserId === args.userId ? snapshot.instances : loadPlatformInstances(getDatabase(), args.userId);
      return instances.find((instance) => instance.instanceId === args.instanceId && !instance.archivedAt) ?? null;
    },
    getSocialProxySecret(args) {
      const db = getDatabase();
      ensureSchema(db);
      const row = db
        .prepare(`
          SELECT password
          FROM social_proxy_config
          WHERE user_id = ? AND id = ?
        `)
        .get(args.userId, args.id) as { password?: string | null } | undefined;
      return row ? { password: row.password ?? null } : null;
    },
    async upsertSocialProxyConfig(args) {
      await ensureStorageRoot();
      const db = getDatabase();
      ensureSchema(db);

      if (!args.userId) {
        return refreshSnapshot(args.userId);
      }
      const now = new Date().toISOString();
      const proxyId = args.id?.trim() || randomUUID();
      const protocol = normalizeProxyProtocol(args.protocol);
      const host = args.host.trim();
      const port = normalizeProxyPort(args.port);
      const name = args.name.trim() || `${protocol.toUpperCase()} ${host}:${port || ''}`.trim();
      if (!host || port <= 0) {
        throw new Error('social_proxy_endpoint_invalid');
      }
      const existingRow = db
        .prepare(`
          SELECT password, created_at
          FROM social_proxy_config
          WHERE user_id = ? AND id = ?
        `)
        .get(args.userId, proxyId) as { password?: string | null; created_at?: string | null } | undefined;
      const nextPassword = args.preservePassword ? existingRow?.password ?? null : args.password?.trim() || null;
      db.prepare(`
        INSERT INTO social_proxy_config (
          id,
          user_id,
          name,
          protocol,
          host,
          port,
          username,
          password,
          enabled,
          remark,
          last_check_status,
          created_at,
          updated_at
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(id) DO UPDATE SET
          name = excluded.name,
          protocol = excluded.protocol,
          host = excluded.host,
          port = excluded.port,
          username = excluded.username,
          password = excluded.password,
          enabled = excluded.enabled,
          remark = excluded.remark,
          last_check_status = CASE
            WHEN social_proxy_config.host != excluded.host
              OR social_proxy_config.port != excluded.port
              OR social_proxy_config.protocol != excluded.protocol
              OR COALESCE(social_proxy_config.username, '') != COALESCE(excluded.username, '')
              OR COALESCE(social_proxy_config.password, '') != COALESCE(excluded.password, '')
            THEN 'unchecked'
            ELSE social_proxy_config.last_check_status
          END,
          last_egress_ip = CASE
            WHEN social_proxy_config.host != excluded.host
              OR social_proxy_config.port != excluded.port
              OR social_proxy_config.protocol != excluded.protocol
              OR COALESCE(social_proxy_config.username, '') != COALESCE(excluded.username, '')
              OR COALESCE(social_proxy_config.password, '') != COALESCE(excluded.password, '')
            THEN NULL
            ELSE social_proxy_config.last_egress_ip
          END,
          last_geo_text = CASE
            WHEN social_proxy_config.host != excluded.host
              OR social_proxy_config.port != excluded.port
              OR social_proxy_config.protocol != excluded.protocol
              OR COALESCE(social_proxy_config.username, '') != COALESCE(excluded.username, '')
              OR COALESCE(social_proxy_config.password, '') != COALESCE(excluded.password, '')
            THEN NULL
            ELSE social_proxy_config.last_geo_text
          END,
          last_latency_ms = CASE
            WHEN social_proxy_config.host != excluded.host
              OR social_proxy_config.port != excluded.port
              OR social_proxy_config.protocol != excluded.protocol
              OR COALESCE(social_proxy_config.username, '') != COALESCE(excluded.username, '')
              OR COALESCE(social_proxy_config.password, '') != COALESCE(excluded.password, '')
            THEN NULL
            ELSE social_proxy_config.last_latency_ms
          END,
          last_checked_at = CASE
            WHEN social_proxy_config.host != excluded.host
              OR social_proxy_config.port != excluded.port
              OR social_proxy_config.protocol != excluded.protocol
              OR COALESCE(social_proxy_config.username, '') != COALESCE(excluded.username, '')
              OR COALESCE(social_proxy_config.password, '') != COALESCE(excluded.password, '')
            THEN NULL
            ELSE social_proxy_config.last_checked_at
          END,
          updated_at = excluded.updated_at
      `).run(
        proxyId,
        args.userId,
        name,
        protocol,
        host,
        port,
        args.username?.trim() || null,
        nextPassword,
        args.enabled === false ? 0 : 1,
        args.remark?.trim() || null,
        'unchecked',
        existingRow?.created_at ?? now,
        now
      );

      return refreshSnapshot(args.userId);
    },
    async deleteSocialProxyConfig(args) {
      await ensureStorageRoot();
      const db = getDatabase();
      ensureSchema(db);
      const usedRow = db
        .prepare(`
          SELECT instance_id
          FROM platform_instance
          WHERE user_id = ?
            AND archived_at IS NULL
            AND (
              manual_proxy_id = ?
              OR resolved_proxy_id = ?
            )
          LIMIT 1
        `)
        .get(args.userId, args.id, args.id) as { instance_id?: string } | undefined;
      if (usedRow?.instance_id) {
        throw new Error('social_proxy_config_in_use');
      }
      db.prepare(`
        DELETE FROM social_proxy_config
        WHERE user_id = ? AND id = ?
      `).run(args.userId, args.id);
      return refreshSnapshot(args.userId);
    },
    async setSocialProxyEnabled(args) {
      await ensureStorageRoot();
      const db = getDatabase();
      ensureSchema(db);
      const now = new Date().toISOString();
      db.prepare(`
        UPDATE social_proxy_config
        SET enabled = ?, updated_at = ?
        WHERE user_id = ? AND id = ?
      `).run(args.enabled ? 1 : 0, now, args.userId, args.id);
      return refreshSnapshot(args.userId);
    },
    async updateSocialProxyCheckResult(args) {
      await ensureStorageRoot();
      const db = getDatabase();
      ensureSchema(db);
      const now = new Date().toISOString();
      db.prepare(`
        UPDATE social_proxy_config
        SET
          last_check_status = ?,
          last_egress_ip = ?,
          last_geo_text = ?,
          last_latency_ms = ?,
          last_checked_at = ?,
          updated_at = ?
        WHERE user_id = ? AND id = ?
      `).run(
        normalizeProxyCheckStatus(args.status),
        args.egressIp ?? null,
        args.geoText ?? null,
        args.latencyMs ?? null,
        args.checkedAt ?? now,
        now,
        args.userId,
        args.id
      );
      return refreshSnapshot(args.userId);
    },
    listQuickPhraseCustomerSendStates(args) {
      const userId = normalizeQuickPhraseCustomerSendKey(args.userId);
      const platform = normalizeQuickPhraseCustomerSendKey(args.platform);
      const instanceId = normalizeQuickPhraseCustomerSendKey(args.instanceId);
      const conversationKey = normalizeQuickPhraseCustomerSendKey(args.conversationKey);
      if (!userId || !platform || !instanceId || !conversationKey) {
        return [];
      }
      const db = getDatabase();
      ensureSchema(db);
      const phraseIds: string[] = Array.from(
        new Set((Array.isArray(args.phraseIds) ? args.phraseIds : []).map(normalizeQuickPhraseCustomerSendKey).filter(Boolean))
      );
      const phraseFilter = phraseIds.length
        ? `AND phrase_id IN (${phraseIds.map(() => '?').join(', ')})`
        : '';
      const queryArgs = [userId, platform, instanceId, conversationKey, ...phraseIds];
      const rows = db
        .prepare(`
          SELECT
            id,
            user_id,
            platform,
            instance_id,
            conversation_key,
            phrase_id,
            phrase_title_snapshot,
            status,
            sent_at,
            failed_at,
            last_error,
            created_at,
            updated_at
          FROM quick_phrase_customer_send_state
          WHERE user_id = ?
            AND platform = ?
            AND instance_id = ?
            AND conversation_key = ?
            ${phraseFilter}
          ORDER BY updated_at DESC
        `)
        .all(...queryArgs) as unknown as QuickPhraseCustomerSendStateRow[];
      return rows.map(mapQuickPhraseCustomerSendState);
    },
    upsertQuickPhraseCustomerSendState(args) {
      const userId = normalizeQuickPhraseCustomerSendKey(args.userId);
      const platform = normalizeQuickPhraseCustomerSendKey(args.platform);
      const instanceId = normalizeQuickPhraseCustomerSendKey(args.instanceId);
      const conversationKey = normalizeQuickPhraseCustomerSendKey(args.conversationKey);
      const phraseId = normalizeQuickPhraseCustomerSendKey(args.phraseId);
      if (!userId || !platform || !instanceId || !conversationKey || !phraseId) {
        throw new Error('quick_phrase_customer_send_state_key_required');
      }
      const db = getDatabase();
      ensureSchema(db);
      const now = new Date().toISOString();
      const occurredAt = normalizeQuickPhraseCustomerSendKey(args.occurredAt) || now;
      const status = normalizeQuickPhraseCustomerSendStatus(args.status);
      const existing = db
        .prepare(`
          SELECT id, created_at
          FROM quick_phrase_customer_send_state
          WHERE user_id = ?
            AND platform = ?
            AND instance_id = ?
            AND conversation_key = ?
            AND phrase_id = ?
        `)
        .get(userId, platform, instanceId, conversationKey, phraseId) as { id?: string; created_at?: string } | undefined;
      const id = existing?.id ?? randomUUID();
      const createdAt = existing?.created_at ?? now;
      db.prepare(`
        INSERT INTO quick_phrase_customer_send_state (
          id,
          user_id,
          platform,
          instance_id,
          conversation_key,
          phrase_id,
          phrase_title_snapshot,
          status,
          sent_at,
          failed_at,
          last_error,
          created_at,
          updated_at
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(user_id, platform, instance_id, conversation_key, phrase_id) DO UPDATE SET
          phrase_title_snapshot = COALESCE(excluded.phrase_title_snapshot, quick_phrase_customer_send_state.phrase_title_snapshot),
          status = excluded.status,
          sent_at = CASE
            WHEN excluded.status = 'sent' THEN excluded.sent_at
            ELSE quick_phrase_customer_send_state.sent_at
          END,
          failed_at = CASE
            WHEN excluded.status = 'failed' THEN excluded.failed_at
            WHEN excluded.status = 'sent' THEN NULL
            ELSE quick_phrase_customer_send_state.failed_at
          END,
          last_error = CASE
            WHEN excluded.status = 'failed' THEN excluded.last_error
            WHEN excluded.status = 'sent' THEN NULL
            ELSE quick_phrase_customer_send_state.last_error
          END,
          updated_at = excluded.updated_at
      `).run(
        id,
        userId,
        platform,
        instanceId,
        conversationKey,
        phraseId,
        normalizeQuickPhraseCustomerSendKey(args.phraseTitleSnapshot) || null,
        status,
        status === 'sent' ? occurredAt : null,
        status === 'failed' ? occurredAt : null,
        status === 'failed' ? normalizeQuickPhraseCustomerSendKey(args.error) || 'send_failed' : null,
        createdAt,
        now
      );
      const row = db
        .prepare(`
          SELECT
            id,
            user_id,
            platform,
            instance_id,
            conversation_key,
            phrase_id,
            phrase_title_snapshot,
            status,
            sent_at,
            failed_at,
            last_error,
            created_at,
            updated_at
          FROM quick_phrase_customer_send_state
          WHERE user_id = ?
            AND platform = ?
            AND instance_id = ?
            AND conversation_key = ?
            AND phrase_id = ?
        `)
        .get(userId, platform, instanceId, conversationKey, phraseId) as QuickPhraseCustomerSendStateRow | undefined;
      if (!row) {
        throw new Error('quick_phrase_customer_send_state_upsert_failed');
      }
      return mapQuickPhraseCustomerSendState(row);
    },
    getConversationTranslationPreference(args) {
      const userId = normalizeConversationTranslationPreferenceText(args.userId);
      const platform = normalizeConversationTranslationPreferenceText(args.platform).toLowerCase();
      const accountId = normalizeConversationTranslationPreferenceText(args.accountId);
      const conversationKey = buildConversationTranslationPreferenceKey(args);
      if (!userId || !platform || !accountId || !conversationKey) {
        return null;
      }
      const db = getDatabase();
      ensureSchema(db);
      const row = db
        .prepare(`
          SELECT
            id,
            user_id,
            platform,
            account_id,
            conversation_key,
            conversation_id,
            peer_id,
            title,
            provider,
            composer_translation_channel,
            source,
            created_at,
            updated_at
          FROM conversation_translation_preference
          WHERE user_id = ?
            AND platform = ?
            AND account_id = ?
            AND conversation_key = ?
        `)
        .get(userId, platform, accountId, conversationKey) as ConversationTranslationPreferenceRow | undefined;
      return row ? mapConversationTranslationPreference(row) : null;
    },
    setConversationTranslationPreference(args) {
      const userId = normalizeConversationTranslationPreferenceText(args.userId);
      const platform = normalizeConversationTranslationPreferenceText(args.platform).toLowerCase();
      const accountId = normalizeConversationTranslationPreferenceText(args.accountId);
      const conversationKey = buildConversationTranslationPreferenceKey(args);
      if (!userId || !platform || !accountId || !conversationKey) {
        throw new Error('conversation_translation_preference_key_required');
      }
      const db = getDatabase();
      ensureSchema(db);
      const now = new Date().toISOString();
      const existing = db
        .prepare(`
          SELECT id, created_at
          FROM conversation_translation_preference
          WHERE user_id = ?
            AND platform = ?
            AND account_id = ?
            AND conversation_key = ?
        `)
        .get(userId, platform, accountId, conversationKey) as { id?: string; created_at?: string } | undefined;
      const id = existing?.id ?? randomUUID();
      const createdAt = existing?.created_at ?? now;
      db.prepare(`
        INSERT INTO conversation_translation_preference (
          id,
          user_id,
          platform,
          account_id,
          conversation_key,
          conversation_id,
          peer_id,
          title,
          provider,
          composer_translation_channel,
          source,
          created_at,
          updated_at
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'manual', ?, ?)
        ON CONFLICT(user_id, platform, account_id, conversation_key) DO UPDATE SET
          conversation_id = excluded.conversation_id,
          peer_id = excluded.peer_id,
          title = excluded.title,
          provider = excluded.provider,
          composer_translation_channel = excluded.composer_translation_channel,
          source = 'manual',
          updated_at = excluded.updated_at
      `).run(
        id,
        userId,
        platform,
        accountId,
        conversationKey,
        normalizeConversationTranslationPreferenceText(args.conversationId) || null,
        normalizeConversationTranslationPreferenceText(args.peerId) || null,
        normalizeConversationTranslationPreferenceText(args.title) || null,
        normalizeTranslationLocalProvider(args.provider),
        normalizeComposerTranslationChannel(args.composerTranslationChannel),
        createdAt,
        now
      );
      const row = db
        .prepare(`
          SELECT
            id,
            user_id,
            platform,
            account_id,
            conversation_key,
            conversation_id,
            peer_id,
            title,
            provider,
            composer_translation_channel,
            source,
            created_at,
            updated_at
          FROM conversation_translation_preference
          WHERE user_id = ?
            AND platform = ?
            AND account_id = ?
            AND conversation_key = ?
        `)
        .get(userId, platform, accountId, conversationKey) as ConversationTranslationPreferenceRow | undefined;
      if (!row) {
        throw new Error('conversation_translation_preference_upsert_failed');
      }
      return mapConversationTranslationPreference(row);
    },
    deleteConversationTranslationPreference(args) {
      const userId = normalizeConversationTranslationPreferenceText(args.userId);
      const platform = normalizeConversationTranslationPreferenceText(args.platform).toLowerCase();
      const accountId = normalizeConversationTranslationPreferenceText(args.accountId);
      const conversationKey = buildConversationTranslationPreferenceKey(args);
      if (!userId || !platform || !accountId || !conversationKey) {
        return false;
      }
      const db = getDatabase();
      ensureSchema(db);
      const result = db
        .prepare(`
          DELETE FROM conversation_translation_preference
          WHERE user_id = ?
            AND platform = ?
            AND account_id = ?
            AND conversation_key = ?
        `)
        .run(userId, platform, accountId, conversationKey);
      return result.changes > 0;
    },
    async activatePlatformInstance(args) {
      await ensureStorageRoot();
      const db = getDatabase();
      ensureSchema(db);

      const now = new Date().toISOString();
      const currentBusinessDns = normalizeBusinessDnsPreference(snapshot.workspacePreference?.businessDns);
      if (args.instanceId) {
        db.prepare(`
          UPDATE platform_instance
          SET last_opened_at = ?, updated_at = ?
          WHERE instance_id = ? AND user_id = ? AND archived_at IS NULL
        `).run(now, now, args.instanceId, args.userId);
      }

      db.prepare(`
        INSERT INTO workspace_preference (
          user_id,
          secondary_nav_mode,
          secondary_nav_width,
          platform_aside_width,
          zoom_factor,
          default_customer_language,
          contact_profile_summary_visibility_overrides,
          default_translation_channel,
          force_default_translation_channel,
          message_display_translation_background_color,
          composer_translation_channel,
          main_window_always_on_top,
          default_proxy_assignment_mode,
          business_dns_mode,
          business_dns_selected_provider,
          business_dns_recommended_provider,
          business_dns_last_checked_at,
          business_dns_last_error,
          business_dns_results,
          last_section,
          last_platform,
          last_instance_id,
          updated_at
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(user_id) DO UPDATE SET
          secondary_nav_mode = excluded.secondary_nav_mode,
          secondary_nav_width = excluded.secondary_nav_width,
          platform_aside_width = excluded.platform_aside_width,
          zoom_factor = excluded.zoom_factor,
          default_customer_language = excluded.default_customer_language,
          contact_profile_summary_visibility_overrides = excluded.contact_profile_summary_visibility_overrides,
          default_translation_channel = excluded.default_translation_channel,
          force_default_translation_channel = excluded.force_default_translation_channel,
          message_display_translation_background_color = excluded.message_display_translation_background_color,
          composer_translation_channel = excluded.composer_translation_channel,
          main_window_always_on_top = excluded.main_window_always_on_top,
          default_proxy_assignment_mode = excluded.default_proxy_assignment_mode,
          business_dns_mode = excluded.business_dns_mode,
          business_dns_selected_provider = excluded.business_dns_selected_provider,
          business_dns_recommended_provider = excluded.business_dns_recommended_provider,
          business_dns_last_checked_at = excluded.business_dns_last_checked_at,
          business_dns_last_error = excluded.business_dns_last_error,
          business_dns_results = excluded.business_dns_results,
          last_section = excluded.last_section,
          last_platform = excluded.last_platform,
          last_instance_id = excluded.last_instance_id,
          updated_at = excluded.updated_at
      `).run(
        args.userId,
        snapshot.workspacePreference?.secondaryNavMode ?? defaultSecondaryNavMode,
        snapshot.workspacePreference?.secondaryNavWidth ?? defaultSecondaryNavWidth,
        snapshot.workspacePreference?.platformAsideWidth ?? DEFAULT_PLATFORM_ASIDE_WIDTH,
        snapshot.workspacePreference?.zoomFactor ?? defaultWorkspaceZoomFactor,
        snapshot.workspacePreference?.defaultCustomerLanguage ?? null,
        JSON.stringify(snapshot.workspacePreference?.contactProfileSummaryVisibilityOverrides ?? {}),
        snapshot.workspacePreference?.defaultTranslationChannel ?? 'auto',
        snapshot.workspacePreference?.forceDefaultTranslationChannel === true ? 1 : 0,
        normalizeMessageDisplayTranslationBackgroundColor(
          snapshot.workspacePreference?.messageDisplayTranslationBackgroundColor
        ),
        snapshot.workspacePreference?.composerTranslationChannel ?? 'local-provider',
        snapshot.workspacePreference?.mainWindowAlwaysOnTop === true ? 1 : 0,
        snapshot.workspacePreference?.defaultProxyAssignmentMode ?? 'direct',
        currentBusinessDns.mode,
        currentBusinessDns.selectedProviderId ?? null,
        currentBusinessDns.recommendedProviderId ?? null,
        currentBusinessDns.lastCheckedAt ?? null,
        currentBusinessDns.lastError ?? null,
        JSON.stringify(currentBusinessDns.results),
        'platform',
        args.platform,
        args.instanceId ?? null,
        now
      );

      return refreshSnapshot(args.userId);
    },
    async createPlatformInstance(args) {
      await ensureStorageRoot();
      const db = getDatabase();
      ensureSchema(db);

      const instanceId = randomUUID();
      const now = new Date().toISOString();
      const nextSortOrderRow = db
        .prepare(`
          SELECT COALESCE(MAX(sort_order), 0) + 1 AS next_sort_order
          FROM platform_instance
          WHERE user_id = ?
        `)
        .get(args.userId) as { next_sort_order: number };
      const sortOrder = nextSortOrderRow?.next_sort_order ?? 1;
      const platform = normalizeSegment(args.platform);
      const displayName = args.displayName?.trim() || `${args.platform} ${sortOrder}`;
      const status = args.status ?? 'initialized';
      const navVisible = args.navVisible ?? true;
      const partitionKey = buildPlatformPartitionKey(args.userId, platform, instanceId);

      db.prepare(`
        INSERT INTO platform_instance (
          instance_id,
          user_id,
          platform,
          display_name,
          nav_visible,
          remark,
          remark_color,
          account_language,
          customer_language,
          source_url,
          proxy_mode,
          proxy_assignment_mode,
          manual_proxy_id,
          resolved_proxy_id,
          proxy_binding_pending,
          proxy_last_applied_at,
          proxy_last_apply_error,
          user_agent,
          timezone,
          geo_location,
          partition_key,
          status,
          sort_order,
          created_at,
          updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        instanceId,
        args.userId,
        platform,
        displayName,
        navVisible ? 1 : 0,
        args.remark?.trim() || null,
        args.remarkColor ?? null,
        args.accountLanguage ?? null,
        args.customerLanguage ?? null,
        args.sourceUrl ?? null,
        args.proxyMode ?? null,
        normalizeProxyAssignmentMode(args.proxyAssignmentMode ?? args.proxyMode),
        args.manualProxyId?.trim() || null,
        args.resolvedProxyId?.trim() || null,
        args.proxyBindingPending === true ? 1 : 0,
        args.proxyLastAppliedAt ?? null,
        args.proxyLastApplyError ?? null,
        args.userAgent ?? null,
        args.timezone ?? null,
        args.geoLocation ?? null,
        partitionKey,
        status,
        sortOrder,
        now,
        now
      );

      refreshSnapshot(args.userId);

      return {
        instanceId,
        userId: args.userId,
        platform,
        displayName,
        navVisible,
        remark: args.remark?.trim() || null,
        remarkColor: args.remarkColor ?? null,
        accountLanguage: args.accountLanguage ?? null,
        customerLanguage: args.customerLanguage ?? null,
        sourceUrl: args.sourceUrl ?? null,
        proxyMode: args.proxyMode ?? null,
        proxyAssignmentMode: normalizeProxyAssignmentMode(args.proxyAssignmentMode ?? args.proxyMode),
        manualProxyId: args.manualProxyId?.trim() || null,
        resolvedProxyId: args.resolvedProxyId?.trim() || null,
        proxyBindingPending: args.proxyBindingPending === true,
        proxyLastAppliedAt: args.proxyLastAppliedAt ?? null,
        proxyLastApplyError: args.proxyLastApplyError ?? null,
        userAgent: args.userAgent ?? null,
        timezone: args.timezone ?? null,
        geoLocation: args.geoLocation ?? null,
        partitionKey,
        status,
        cachedAvatarUrl: null,
        cachedDisplayName: null,
        cachedUid: null,
        sortOrder,
        createdAt: now,
        updatedAt: now,
        lastAuthAt: null,
        lastOfflineAt: null,
        archivedAt: null
      };
    },
    async updatePlatformInstance(args) {
      await ensureStorageRoot();
      const db = getDatabase();
      ensureSchema(db);

      const currentRow = db
        .prepare(`
          SELECT
            cached_avatar_url,
            cached_display_name,
            cached_uid,
            remark,
            remark_color,
            account_language,
            customer_language,
            source_url,
            proxy_mode,
            status,
            proxy_assignment_mode,
            manual_proxy_id,
            resolved_proxy_id,
            proxy_binding_pending,
            proxy_last_applied_at,
            proxy_last_apply_error,
            user_agent,
            timezone,
            geo_location,
            last_auth_at,
            last_offline_at
          FROM platform_instance
          WHERE instance_id = ? AND user_id = ?
        `)
        .get(args.instanceId, args.userId) as
        | {
            cached_avatar_url?: string | null;
            cached_display_name?: string | null;
            cached_uid?: string | null;
            remark?: string | null;
            remark_color?: string | null;
            account_language?: string | null;
            customer_language?: string | null;
            source_url?: string | null;
            proxy_mode?: string | null;
            status?: DesktopPlatformInstanceStatusV1;
            proxy_assignment_mode?: string | null;
            manual_proxy_id?: string | null;
            resolved_proxy_id?: string | null;
            proxy_binding_pending?: number | null;
            proxy_last_applied_at?: string | null;
            proxy_last_apply_error?: string | null;
            user_agent?: string | null;
            timezone?: string | null;
            geo_location?: string | null;
            last_auth_at?: string | null;
            last_offline_at?: string | null;
          }
        | undefined;
      const now = new Date().toISOString();
      const nextStatus = args.status ?? currentRow?.status ?? 'initialized';
      const nextLastAuthAt =
        nextStatus === 'authenticated'
          ? now
          : currentRow?.last_auth_at ?? null;
      const nextLastOfflineAt =
        nextStatus === 'initialized' || nextStatus === 'expired'
          ? now
          : currentRow?.last_offline_at ?? null;
      db.prepare(`
        UPDATE platform_instance
        SET
          display_name = ?,
          status = ?,
          cached_avatar_url = ?,
          cached_display_name = ?,
          cached_uid = ?,
          remark = ?,
          remark_color = ?,
          account_language = ?,
          customer_language = ?,
          source_url = ?,
          proxy_mode = ?,
          proxy_assignment_mode = ?,
          manual_proxy_id = ?,
          resolved_proxy_id = ?,
          proxy_binding_pending = ?,
          proxy_last_applied_at = ?,
          proxy_last_apply_error = ?,
          user_agent = ?,
          timezone = ?,
          geo_location = ?,
          last_auth_at = ?,
          last_offline_at = ?,
          updated_at = ?
        WHERE instance_id = ? AND user_id = ?
      `).run(
        args.displayName.trim(),
        nextStatus,
        args.cachedAvatarUrl === undefined ? currentRow?.cached_avatar_url ?? null : args.cachedAvatarUrl,
        args.cachedDisplayName === undefined ? currentRow?.cached_display_name ?? null : args.cachedDisplayName,
        args.cachedUid === undefined ? currentRow?.cached_uid ?? null : args.cachedUid,
        args.remark === undefined ? currentRow?.remark ?? null : args.remark?.trim() || null,
        args.remarkColor === undefined ? currentRow?.remark_color ?? null : args.remarkColor,
        args.accountLanguage === undefined ? currentRow?.account_language ?? null : args.accountLanguage,
        args.customerLanguage === undefined ? currentRow?.customer_language ?? null : args.customerLanguage,
        args.sourceUrl === undefined ? currentRow?.source_url ?? null : args.sourceUrl,
        args.proxyMode === undefined ? currentRow?.proxy_mode ?? null : args.proxyMode,
        normalizeProxyAssignmentMode(args.proxyAssignmentMode ?? currentRow?.proxy_assignment_mode ?? args.proxyMode ?? currentRow?.proxy_mode),
        args.manualProxyId === undefined ? currentRow?.manual_proxy_id ?? null : args.manualProxyId?.trim() || null,
        args.resolvedProxyId === undefined ? currentRow?.resolved_proxy_id ?? null : args.resolvedProxyId?.trim() || null,
        args.proxyBindingPending === undefined
          ? currentRow?.proxy_binding_pending === 1
            ? 1
            : 0
          : args.proxyBindingPending
            ? 1
            : 0,
        args.proxyLastAppliedAt === undefined ? currentRow?.proxy_last_applied_at ?? null : args.proxyLastAppliedAt,
        args.proxyLastApplyError === undefined ? currentRow?.proxy_last_apply_error ?? null : args.proxyLastApplyError,
        args.userAgent === undefined ? currentRow?.user_agent ?? null : args.userAgent,
        args.timezone === undefined ? currentRow?.timezone ?? null : args.timezone,
        args.geoLocation === undefined ? currentRow?.geo_location ?? null : args.geoLocation,
        nextLastAuthAt,
        nextLastOfflineAt,
        now,
        args.instanceId,
        args.userId
      );

      return refreshSnapshot(args.userId);
    },
    async setPlatformInstanceNavOrder(args) {
      await ensureStorageRoot();
      const db = getDatabase();
      ensureSchema(db);

      const platform = normalizeSegment(args.platform);
      const orderedInstanceIds = Array.isArray(args.orderedInstanceIds)
        ? args.orderedInstanceIds.map((item) => `${item ?? ''}`.trim()).filter(Boolean)
        : [];
      if (!platform) {
        throw new Error('platform_required');
      }
      if (orderedInstanceIds.length !== new Set(orderedInstanceIds).size) {
        throw new Error('platform_instance_nav_order_duplicate');
      }

      const visibleInstances = loadPlatformInstances(db, args.userId).filter(
        (instance) =>
          instance.platform === platform &&
          instance.navVisible &&
          !instance.archivedAt &&
          isActiveInstance(instance.status)
      );
      const visibleInstanceIdSet = new Set(visibleInstances.map((instance) => instance.instanceId));
      if (orderedInstanceIds.length !== visibleInstances.length) {
        throw new Error('platform_instance_nav_order_mismatch');
      }
      for (const instanceId of orderedInstanceIds) {
        if (!visibleInstanceIdSet.has(instanceId)) {
          throw new Error('platform_instance_nav_order_invalid_instance');
        }
      }

      const now = new Date().toISOString();
      const nextOrder = normalizePlatformInstanceNavOrder(loadWorkspacePreference(db, args.userId).platformInstanceNavOrder);
      if (orderedInstanceIds.length > 0) {
        nextOrder[platform] = orderedInstanceIds;
      } else {
        delete nextOrder[platform];
      }
      writePlatformInstanceNavOrder(db, args.userId, nextOrder, now);

      return refreshSnapshot(args.userId);
    },
    async setPlatformInstanceNavVisibility(args) {
      await ensureStorageRoot();
      const db = getDatabase();
      ensureSchema(db);

      const now = new Date().toISOString();
      const currentRow = db
        .prepare(`
          SELECT platform, nav_visible, status, archived_at
          FROM platform_instance
          WHERE instance_id = ? AND user_id = ?
        `)
        .get(args.instanceId, args.userId) as
        | { platform?: string | null; nav_visible?: number | null; status?: DesktopPlatformInstanceStatusV1 | null; archived_at?: string | null }
        | undefined;

      db.exec('BEGIN IMMEDIATE');
      try {
        db.prepare(`
          UPDATE platform_instance
          SET nav_visible = ?, updated_at = ?
          WHERE instance_id = ? AND user_id = ? AND archived_at IS NULL
        `).run(args.navVisible ? 1 : 0, now, args.instanceId, args.userId);

        if (currentRow?.platform && !currentRow.archived_at && isActiveInstance(currentRow.status ?? 'initialized')) {
          const currentOrder = loadWorkspacePreference(db, args.userId).platformInstanceNavOrder;
          const nextOrder = args.navVisible
            ? currentRow.nav_visible === 1
              ? normalizePlatformInstanceNavOrder(currentOrder)
              : appendPlatformInstanceToNavOrder(currentOrder, currentRow.platform, args.instanceId)
            : omitPlatformInstanceFromNavOrder(currentOrder, currentRow.platform, args.instanceId);
          writePlatformInstanceNavOrder(db, args.userId, nextOrder, now);
        }

        db.exec('COMMIT');
      } catch (error) {
        db.exec('ROLLBACK');
        throw error;
      }

      return refreshSnapshot(args.userId);
    },
    async releasePlatformInstance(args) {
      await ensureStorageRoot();
      const db = getDatabase();
      ensureSchema(db);

      const now = new Date().toISOString();
      const currentRow = db
        .prepare(`
          SELECT platform
          FROM platform_instance
          WHERE instance_id = ? AND user_id = ?
        `)
        .get(args.instanceId, args.userId) as { platform?: string | null } | undefined;

      db.exec('BEGIN IMMEDIATE');
      try {
        db.prepare(`
          UPDATE platform_instance
          SET nav_visible = 0,
              updated_at = ?
          WHERE instance_id = ? AND user_id = ? AND archived_at IS NULL
        `).run(now, args.instanceId, args.userId);

        db.prepare(`
          UPDATE workspace_preference
          SET last_instance_id = NULL,
              updated_at = ?
          WHERE user_id = ? AND last_instance_id = ?
        `).run(now, args.userId, args.instanceId);

        if (currentRow?.platform) {
          writePlatformInstanceNavOrder(
            db,
            args.userId,
            omitPlatformInstanceFromNavOrder(
              loadWorkspacePreference(db, args.userId).platformInstanceNavOrder,
              currentRow.platform,
              args.instanceId
            ),
            now
          );
        }

        db.exec('COMMIT');
      } catch (error) {
        db.exec('ROLLBACK');
        throw error;
      }

      return refreshSnapshot(args.userId);
    },
    async archivePlatformInstance(args) {
      await ensureStorageRoot();
      const db = getDatabase();
      ensureSchema(db);

      const now = new Date().toISOString();
      const currentRow = db
        .prepare(`
          SELECT platform
          FROM platform_instance
          WHERE instance_id = ? AND user_id = ?
        `)
        .get(args.instanceId, args.userId) as { platform?: string | null } | undefined;

      db.exec('BEGIN IMMEDIATE');
      try {
        db.prepare(`
          UPDATE platform_instance
          SET status = 'archived', archived_at = ?, updated_at = ?
          WHERE instance_id = ? AND user_id = ?
        `).run(now, now, args.instanceId, args.userId);

        if (currentRow?.platform) {
          writePlatformInstanceNavOrder(
            db,
            args.userId,
            omitPlatformInstanceFromNavOrder(
              loadWorkspacePreference(db, args.userId).platformInstanceNavOrder,
              currentRow.platform,
              args.instanceId
            ),
            now
          );
        }

        db.exec('COMMIT');
      } catch (error) {
        db.exec('ROLLBACK');
        throw error;
      }

      return refreshSnapshot(args.userId);
    },
    async deletePlatformInstance(args) {
      await ensureStorageRoot();
      const db = getDatabase();
      ensureSchema(db);

      const now = new Date().toISOString();
      const currentRow = db
        .prepare(`
          SELECT platform
          FROM platform_instance
          WHERE instance_id = ? AND user_id = ?
        `)
        .get(args.instanceId, args.userId) as { platform?: string | null } | undefined;
      const platform = currentRow?.platform ? normalizeSegment(currentRow.platform) : '';

      db.exec('BEGIN IMMEDIATE');
      try {
        db.prepare(`
          DELETE FROM quick_phrase_customer_send_state
          WHERE user_id = ?
            AND instance_id = ?
        `).run(args.userId, args.instanceId);

        if (platform) {
          db.prepare(`
            DELETE FROM conversation_translation_preference
            WHERE user_id = ?
              AND platform = ?
              AND account_id = ?
          `).run(args.userId, platform, args.instanceId);
        }

        db.prepare(`
          DELETE FROM platform_instance
          WHERE instance_id = ? AND user_id = ?
        `).run(args.instanceId, args.userId);

        db.prepare(`
          UPDATE workspace_preference
          SET last_instance_id = NULL,
              updated_at = ?
          WHERE user_id = ? AND last_instance_id = ?
        `).run(now, args.userId, args.instanceId);

        if (platform) {
          writePlatformInstanceNavOrder(
            db,
            args.userId,
            omitPlatformInstanceFromNavOrder(
              loadWorkspacePreference(db, args.userId).platformInstanceNavOrder,
              platform,
              args.instanceId
            ),
            now
          );
        }

        db.exec('COMMIT');
      } catch (error) {
        db.exec('ROLLBACK');
        throw error;
      }

      return refreshSnapshot(args.userId);
    }
  };
}
