export type TranslationLocalProviderIdV1 = 'google-local' | 'gogopad-local';

export type TranslationRemoteProviderIdV1 = 'remote-runtime';

export type LegacyTranslationProviderIdV1 = 'p2p-assist';

export type TranslationProviderIdV1 =
  | TranslationLocalProviderIdV1
  | TranslationRemoteProviderIdV1
  | LegacyTranslationProviderIdV1
  | 'ai-context';

export type TranslationModeV1 = 'translate' | 'translate_with_context' | 'refine_translate' | 'reply_suggest';

export type ComposerTranslationChannelV1 = 'local-provider' | 'gpt-input-refine-translate' | 'source-original';

export type DefaultTranslationChannelV1 =
  | 'auto'
  | TranslationLocalProviderIdV1
  | 'gpt-input-refine-translate'
  | 'source-original';

export type TranslationObservedConsumptionModeV1 = 'character' | 'port' | 'day';

export type TranslationRequestPurposeV1 =
  | 'input_google'
  | 'input_gpt'
  | 'history_manual_ai'
  | 'message_auto_ai'
  | 'send_gate'
  | 'composer_ai_assist';

export type TranslationContextModeV1 = 'none' | 'short_context' | 'expanded_context';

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
  | 'phone_country_auto'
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
  targetLangConfidence?: 'high' | 'medium' | 'low' | null;
  phoneCountryCode?: string | null;
  selectedProvider: TranslationLocalProviderIdV1;
  selectedProviderLabel: string;
  availableLocalProviders: ConversationTranslationPreviewProviderOptionV1[];
  composerTranslationChannel: ComposerTranslationChannelV1;
  translationPreferenceScope?: 'conversation' | 'workspace' | 'forced-workspace' | 'temporary';
  translationPreferenceUpdatedAt?: string | null;
  defaultTranslationChannel?: DefaultTranslationChannelV1;
  forceDefaultTranslationChannel?: boolean;
  hasConversationPreference?: boolean;
  conversationPreferenceSuppressed?: boolean;
  availableTranslationChannels: ConversationTranslationPreviewChannelOptionV1[];
  enabled: boolean;
  disabledReason?: string | null;
}

export interface ConversationTranslationPreviewProviderOptionV1 {
  id: TranslationLocalProviderIdV1;
  label: string;
  enabled: boolean;
}

export interface ConversationTranslationPreviewChannelOptionV1 {
  id: ComposerTranslationChannelV1;
  label: string;
  description?: string | null;
  provider?: TranslationProviderIdV1;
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
  aiMode?: 'input_refine_translate' | 'translate_with_context';
  contextMessages?: string[];
  contextMode?: TranslationContextModeV1;
  contextDigest?: string;
  purpose?: TranslationRequestPurposeV1;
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
  composerTranslationChannel?: ComposerTranslationChannelV1;
  resetConversationPreference?: boolean;
  temporary?: boolean;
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
  purpose?: TranslationRequestPurposeV1;
  contextMode?: TranslationContextModeV1;
  contextDigest?: string;
  priority?: 'high' | 'low';
  expectedQuotaOwnershipVersion?: number;
  observedConsumptionMode?: TranslationObservedConsumptionModeV1;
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
  queueWaitMs?: number;
  providerLatencyMs?: number;
  billingMs?: number;
  totalMs?: number;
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
  observedConsumptionMode?: TranslationObservedConsumptionModeV1;
  effectiveConsumptionMode?: TranslationObservedConsumptionModeV1;
  billingResourceType?: 'character' | 'port' | 'day';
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

export type VoiceTranslationPlatformV1 = 'whatsapp' | 'telegram';

export type VoiceTranslationAudioFormatV1 = 'ogg' | 'mp3' | 'wav' | 'webm' | 'm4a' | string;

export interface VoiceTranslationAudioV1 {
  type?: 'audio';
  url?: string;
  dataURL?: string;
  base64?: string;
  format?: VoiceTranslationAudioFormatV1;
  mimeType?: string;
  sha256?: string;
  sizeBytes?: number;
  durationMs?: number;
}

export interface VoiceTranslationRequestV1 {
  requestId: string;
  conversationId: string;
  messageId?: string;
  clientMessageId?: string;
  platform?: VoiceTranslationPlatformV1;
  accountId?: string;
  sourceLang?: string;
  targetLang: string;
  audio: VoiceTranslationAudioV1;
  expectedQuotaOwnershipVersion?: number;
  observedConsumptionMode?: TranslationObservedConsumptionModeV1;
  purpose?: 'message_display' | 'manual_test' | string;
}

export interface VoiceTranslationUsageV1 extends Omit<TranslationUsageV1, 'mode'> {
  mode: TranslationModeV1 | 'speech_translate' | 'speech_recognition';
}

export interface VoiceTranslationAttemptV1 {
  stage?: 'speech_translation' | 'speech_recognition' | 'text_translation' | string;
  provider?: TranslationProviderIdV1 | string;
  modelProvider?: string;
  modelId?: string;
  status?: 'success' | 'failed' | 'skipped' | string;
  latencyMs?: number;
  errorCode?: string;
  errorMessage?: string;
}

export interface VoiceTranslationResultV1 {
  requestId: string;
  status: 'completed' | 'succeeded' | 'skipped' | 'failed';
  transcript?: string;
  translatedText?: string;
  detectedSourceLang?: string;
  targetLang: string;
  audio?: Pick<VoiceTranslationAudioV1, 'format' | 'mimeType' | 'sha256' | 'sizeBytes' | 'durationMs'>;
  usage: VoiceTranslationUsageV1;
  attempts?: VoiceTranslationAttemptV1[];
  taskId?: string;
  reasonCode?: string;
  errorCode?: string;
  errorMessage?: string;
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
  observedConsumptionMode?: TranslationObservedConsumptionModeV1;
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

export interface TranslationClientExecutionSettleRequestV1 {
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
  provider?: TranslationProviderIdV1;
  purpose?: TranslationRequestPurposeV1;
  contextMode?: TranslationContextModeV1;
  contextDigest?: string;
  mode: TranslationModeV1;
  sourceLang?: string;
  targetLang: string;
  text: string;
  contextMessages?: string[];
  translatedText: string;
  detectedSourceLang?: string;
  latencyMs?: number;
  requestFingerprint?: string;
  expectedQuotaOwnershipVersion?: number;
  observedConsumptionMode?: TranslationObservedConsumptionModeV1;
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
