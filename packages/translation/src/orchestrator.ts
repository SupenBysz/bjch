import type { TranslationRequestV1, TranslationResultV1 } from '@kt3/contracts';
import type { TranslationMeteringRecord, TranslationProvider, TranslationProviderId } from './providers';

export interface TranslationPolicy {
  primary: TranslationProviderId;
  fallback?: TranslationProviderId;
}

export interface TranslationOrchestrator {
  translate(request: TranslationRequestV1): Promise<TranslationResultV1>;
}

export interface TranslationOrchestratorOptions {
  providers: Partial<Record<TranslationProviderId, TranslationProvider>>;
  policy: TranslationPolicy;
  onMetering?: (record: TranslationMeteringRecord) => Promise<void> | void;
}

export function createTranslationOrchestratorSkeleton(options: TranslationOrchestratorOptions): TranslationOrchestrator {
  return {
    async translate(request) {
      const primary = options.providers[options.policy.primary];
      if (!primary) {
        throw new Error(`translation provider not configured: ${options.policy.primary}`);
      }
      const startedAt = Date.now();
      const result = await primary.translate(request);
      await options.onMetering?.({
        requestId: request.requestId,
        provider: options.policy.primary,
        sourceCharCount: result.usage.sourceCharCount,
        resultCharCount: result.usage.resultCharCount,
        billableCharCount: result.usage.billableCharCount,
        success: result.usage.success,
        latencyMs: Date.now() - startedAt
      });
      return result;
    }
  };
}
