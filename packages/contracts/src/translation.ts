export type TranslationProviderIdV1 = 'google-local' | 'p2p-assist' | 'ai-context';

export type TranslationModeV1 = 'translate' | 'translate_with_context' | 'reply_suggest';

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
