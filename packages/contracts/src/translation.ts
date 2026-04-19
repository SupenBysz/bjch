export type TranslationLocalProviderIdV1 = 'google-local' | 'gogopad-local';

export type TranslationRemoteProviderIdV1 = 'remote-runtime';

export type LegacyTranslationProviderIdV1 = 'p2p-assist';

export type TranslationProviderIdV1 =
  | TranslationLocalProviderIdV1
  | TranslationRemoteProviderIdV1
  | LegacyTranslationProviderIdV1
  | 'ai-context';

export type TranslationModeV1 = 'translate' | 'translate_with_context' | 'reply_suggest';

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
}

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
}

export interface TranslationUsageV1 {
  sourceCharCount: number;
  resultCharCount: number;
  billableCharCount: number;
  provider: TranslationProviderIdV1;
  mode: TranslationModeV1;
  latencyMs: number;
  success: boolean;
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
