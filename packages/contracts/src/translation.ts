export type TranslationLocalProviderIdV1 = 'google-local' | 'gogopad-local';

export type TranslationRemoteProviderIdV1 = 'remote-runtime';

export type LegacyTranslationProviderIdV1 = 'p2p-assist';

export type TranslationProviderIdV1 =
  | TranslationLocalProviderIdV1
  | TranslationRemoteProviderIdV1
  | LegacyTranslationProviderIdV1
  | 'ai-context';

export type TranslationModeV1 = 'translate' | 'translate_with_context' | 'refine_translate' | 'reply_suggest';

export interface TranslationExecutionPolicyV1 {
  selectedPrimaryProvider: TranslationLocalProviderIdV1;
  remoteFallbackProvider: TranslationRemoteProviderIdV1 | LegacyTranslationProviderIdV1;
  remoteFallbackEnabled: boolean;
  modeProviders?: Partial<Record<TranslationModeV1, TranslationProviderIdV1>>;
}

export type LocalTranslationPreviewModeV1 = 'forward' | 'backward';

export interface ConversationTranslationPreviewContextRequestV1 {
  conversationId?: string;
  peerId?: string;
  title?: string;
  kind?: string;
  avatarUrl?: string;
  avatarInitials?: string;
  avatarColor?: string;
  firstVisibleMessageDate?: string;
}

export type EffectiveCustomerLanguageSourceV1 =
  | 'profile'
  | 'port_default'
  | 'user_default'
  | 'manual_override'
  | 'missing';

export interface ConversationTranslationPreviewContextV1 {
  platform: string;
  accountId: string;
  conversationId?: string | null;
  peerId?: string | null;
  title?: string | null;
  matchedContactId?: string | null;
  sourceLang: string;
  sourceLangLabel?: string | null;
  targetLang?: string | null;
  targetLangLabel?: string | null;
  targetLangSource?: EffectiveCustomerLanguageSourceV1;
  selectedProvider: TranslationLocalProviderIdV1;
  selectedProviderLabel: string;
  availableLocalProviders: ConversationTranslationPreviewProviderOptionV1[];
  enabled: boolean;
  disabledReason?: string | null;
}

export interface ConversationTranslationPreviewProviderOptionV1 {
  id: TranslationLocalProviderIdV1;
  label: string;
  enabled: boolean;
}

export interface LocalTranslationPreviewRequestV1 {
  platform: string;
  accountId: string;
  conversationId?: string;
  sourceText: string;
  sourceLang: string;
  targetLang: string;
  mode: LocalTranslationPreviewModeV1;
  provider?: TranslationProviderIdV1;
  contextMessages?: string[];
}

export interface LocalTranslationPreviewResultV1 {
  sourceText: string;
  sourceLangDetected?: string;
  targetLang: string;
  translatedText: string;
  provider: TranslationProviderIdV1 | 'mock-local-preview';
  mode: LocalTranslationPreviewModeV1;
  elapsedMs: number;
  translationId?: string;
  usage?: TranslationUsageV1;
}

export interface ConversationTranslationPreviewLanguageSelectionRequestV1
  extends ConversationTranslationPreviewContextRequestV1 {
  locale?: 'zh-CN' | 'en-US';
}

export interface ConversationTranslationPreviewLanguageSelectionResultV1 {
  changed: boolean;
  context: ConversationTranslationPreviewContextV1;
}

export interface ConversationTranslationPreviewProviderSelectionRequestV1
  extends ConversationTranslationPreviewContextRequestV1 {
  provider: TranslationLocalProviderIdV1;
}

export interface ConversationTranslationPreviewProviderSelectionResultV1 {
  changed: boolean;
  context: ConversationTranslationPreviewContextV1;
}

export interface TranslationRequestV1 {
  requestId: string;
  conversationId: string;
  messageId?: string;
  clientMessageId?: string;
  provider?: TranslationProviderIdV1;
  mode: TranslationModeV1;
  sourceLang?: string;
  targetLang: string;
  text: string;
  contextMessages?: string[];
  expectedQuotaOwnershipVersion?: number;
}

export interface TranslationUsageV1 {
  sourceCharCount: number;
  contextCharCount?: number;
  resultCharCount: number;
  billableCharCount: number;
  chargedCharCount?: number;
  provider: TranslationProviderIdV1;
  mode: TranslationModeV1;
  latencyMs: number;
  success: boolean;
  billable?: boolean;
  billingReason?: string;
  billingStatus?:
    | 'not_required'
    | 'prechecked'
    | 'consume_pending'
    | 'consume_retrying'
    | 'charged'
    | 'consume_failed_final'
    | 'charge_failed'
    | 'non_billable'
    | 'test_non_billable'
    | 'expired'
    | 'cancelled';
  billingLedgerId?: string;
  reservationId?: string;
  usageVersion?: 'translation-usage-v1';
  executionSide?: 'client' | 'server' | 'cache';
  cachePolicy?: 'miss' | 'hit' | 'force_refresh' | 'bypass_ai_context';
  quotaSourceMode?: string;
  quotaSourceType?: string;
  quotaSourceId?: string;
  quotaOwnershipMode?: 'shared' | 'allocated';
  quotaOwnershipVersion?: number;
  displayScope?: string;
}

export interface TranslationResultV1 {
  requestId: string;
  translatedText?: string;
  replySuggestions?: string[];
  detectedSourceLang?: string;
  confidence?: number;
  contextUsed: boolean;
  usage: TranslationUsageV1;
}

export interface TranslationClientExecutionPrepareRequestV1 {
  requestId: string;
  conversationId: string;
  messageId?: string;
  clientMessageId?: string;
  institutionId?: string;
  institutionName?: string;
  teamId?: string;
  employeeId?: string;
  userId?: string;
  username?: string;
  deviceId?: string;
  platform?: string;
  platformAccountId?: string;
  mode: 'translate';
  sourceLang?: string;
  targetLang: string;
  text: string;
  quotaSourceMode?: 'inherited' | 'personal';
  expectedQuotaOwnershipVersion?: number;
  forceRefresh?: boolean;
}

export interface TranslationClientExecutionPrepareResultV1 {
  executionId: string;
  requestId: string;
  status: 'prepared';
  ticket: string;
  expiresAt: string;
  requestFingerprint: string;
  usagePreview: TranslationUsageV1;
}

export interface TranslationClientExecutionCompleteRequestV1 {
  ticket: string;
  requestFingerprint?: string;
  provider?: TranslationProviderIdV1;
  translatedText: string;
  detectedSourceLang?: string;
  latencyMs?: number;
}

export interface TranslationClientExecutionFailRequestV1 {
  ticket: string;
  provider?: TranslationProviderIdV1;
  errorCode?: string;
  errorMessage?: string;
  latencyMs?: number;
}

export interface TranslationClientExecutionCancelRequestV1 {
  ticket: string;
  reason?: string;
}

export interface TranslationClientExecutionResultV1 {
  executionId: string;
  status: string;
  allowFallback?: boolean;
  fallbackProvider?: TranslationProviderIdV1 | string;
  translationResult?: TranslationResultV1;
  errorCode?: string;
  errorMessage?: string;
  usage: TranslationUsageV1;
}
