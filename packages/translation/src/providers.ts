import type { TranslationRequestV1, TranslationResultV1 } from '@kt3/contracts';

export type TranslationProviderId = 'google-local' | 'p2p-assist' | 'ai-context';

export interface TranslationProvider {
  id: TranslationProviderId;
  translate(request: TranslationRequestV1): Promise<TranslationResultV1>;
}

export interface TranslationMeteringRecord {
  requestId: string;
  provider: TranslationProviderId;
  sourceCharCount: number;
  resultCharCount: number;
  billableCharCount: number;
  success: boolean;
  latencyMs: number;
}
