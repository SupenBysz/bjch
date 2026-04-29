import type {
  TranslationModeV1,
  TranslationProviderIdV1,
  TranslationRequestV1,
  TranslationResultV1
} from '@kt4/contracts';

export type TranslationProviderId = TranslationProviderIdV1;

export interface TranslationProviderCapabilities {
  modes: TranslationModeV1[];
  supportsContext: boolean;
  supportsReplySuggestions: boolean;
}

export interface TranslationProvider {
  id: TranslationProviderId;
  capabilities: TranslationProviderCapabilities;
  translate(request: TranslationRequestV1): Promise<TranslationResultV1>;
}

export interface TranslationMeteringRecord {
  requestId: string;
  provider: TranslationProviderId;
  mode: TranslationModeV1;
  attempt: number;
  sourceCharCount: number;
  contextCharCount?: number;
  resultCharCount: number;
  billableCharCount: number;
  chargedCharCount?: number;
  success: boolean;
  latencyMs: number;
  contextUsed: boolean;
  billingStatus?: string;
  failureReason?: string;
}

export interface TranslationMeteringTotals {
  requestCount: number;
  successCount: number;
  failureCount: number;
  billableCharCount: number;
  chargedCharCount?: number;
}

export interface TranslationProviderAttemptFailure {
  provider: TranslationProviderId;
  attempt: number;
  reason: string;
}

export interface TranslationRuntimeSnapshot {
  selectedPrimaryProvider: TranslationProviderId;
  remoteFallbackProvider?: TranslationProviderId;
  remoteFallbackEnabled: boolean;
  defaultProvider: TranslationProviderId;
  fallbackChain: TranslationProviderId[];
  modeProviders: Partial<Record<TranslationModeV1, TranslationProviderId>>;
  availableProviders: TranslationProviderId[];
  lastRequestId?: string;
  lastResolvedProvider?: TranslationProviderId;
  lastTranslatedText?: string;
  lastReplySuggestionCount?: number;
  lastMode?: TranslationModeV1;
  lastContextUsed?: boolean;
  lastFailureReason?: string;
  lastAttemptFailures?: TranslationProviderAttemptFailure[];
  meteringTotals: TranslationMeteringTotals;
}
