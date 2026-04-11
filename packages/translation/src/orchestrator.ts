import type { TranslationModeV1, TranslationRequestV1, TranslationResultV1 } from '@kt3/contracts';
import type {
  TranslationMeteringRecord,
  TranslationProvider,
  TranslationProviderId,
  TranslationRuntimeSnapshot
} from './providers';

export interface TranslationPolicy {
  selectedPrimaryProvider?: TranslationProviderId;
  remoteFallbackProvider?: TranslationProviderId;
  remoteFallbackEnabled?: boolean;
  defaultProvider?: TranslationProviderId;
  fallbackChain?: TranslationProviderId[];
  modeProviders?: Partial<Record<TranslationModeV1, TranslationProviderId>>;
}

export interface TranslationOrchestrator {
  translate(request: TranslationRequestV1): Promise<TranslationResultV1>;
  snapshot(): TranslationRuntimeSnapshot;
}

export interface TranslationOrchestratorOptions {
  providers: Partial<Record<TranslationProviderId, TranslationProvider>>;
  policy: TranslationPolicy;
  onMetering?: (record: TranslationMeteringRecord) => Promise<void> | void;
}

export function createTranslationOrchestratorSkeleton(options: TranslationOrchestratorOptions): TranslationOrchestrator {
  function resolveSelectedPrimaryProvider() {
    return options.policy.selectedPrimaryProvider ?? options.policy.defaultProvider ?? 'google-local';
  }

  function resolveRemoteFallbackChain() {
    if (options.policy.remoteFallbackEnabled === false) {
      return [];
    }

    if (options.policy.remoteFallbackProvider) {
      return [options.policy.remoteFallbackProvider];
    }

    return options.policy.fallbackChain ?? [];
  }

  let snapshot: TranslationRuntimeSnapshot = {
    selectedPrimaryProvider: resolveSelectedPrimaryProvider(),
    remoteFallbackProvider: resolveRemoteFallbackChain()[0],
    remoteFallbackEnabled: options.policy.remoteFallbackEnabled !== false,
    defaultProvider: resolveSelectedPrimaryProvider(),
    fallbackChain: resolveRemoteFallbackChain(),
    modeProviders: options.policy.modeProviders ?? {},
    availableProviders: Object.keys(options.providers) as TranslationProviderId[],
    meteringTotals: {
      requestCount: 0,
      successCount: 0,
      failureCount: 0,
      billableCharCount: 0
    }
  };

  function buildProviderChain(request: TranslationRequestV1): TranslationProviderId[] {
    const ordered: TranslationProviderId[] = [];

    const add = (providerId?: TranslationProviderId) => {
      if (!providerId || ordered.includes(providerId)) {
        return;
      }
      ordered.push(providerId);
    };

    add(request.provider);
    add(options.policy.modeProviders?.[request.mode]);
    add(resolveSelectedPrimaryProvider());
    for (const providerId of resolveRemoteFallbackChain()) {
      add(providerId);
    }

    return ordered;
  }

  function providerSupportsMode(provider: TranslationProvider, mode: TranslationModeV1) {
    return provider.capabilities.modes.includes(mode);
  }

  function updateSnapshotFromResult(
    request: TranslationRequestV1,
    result: TranslationResultV1,
    providerId: TranslationProviderId,
    success: boolean
  ) {
    snapshot = {
      ...snapshot,
      selectedPrimaryProvider: resolveSelectedPrimaryProvider(),
      remoteFallbackProvider: resolveRemoteFallbackChain()[0],
      remoteFallbackEnabled: options.policy.remoteFallbackEnabled !== false,
      defaultProvider: resolveSelectedPrimaryProvider(),
      fallbackChain: resolveRemoteFallbackChain(),
      lastRequestId: request.requestId,
      lastResolvedProvider: providerId,
      lastTranslatedText: result.translatedText,
      lastReplySuggestionCount: result.replySuggestions?.length ?? 0,
      lastMode: request.mode,
      lastContextUsed: result.contextUsed,
      meteringTotals: {
        requestCount: snapshot.meteringTotals.requestCount + 1,
        successCount: snapshot.meteringTotals.successCount + (success ? 1 : 0),
        failureCount: snapshot.meteringTotals.failureCount + (success ? 0 : 1),
        billableCharCount: snapshot.meteringTotals.billableCharCount + result.usage.billableCharCount
      }
    };
  }

  return {
    async translate(request) {
      const providerChain = buildProviderChain(request);
      let lastError: string | undefined;

      for (const [index, providerId] of providerChain.entries()) {
        const provider = options.providers[providerId];
        if (!provider) {
          lastError = `translation provider not configured: ${providerId}`;
          continue;
        }

        if (!providerSupportsMode(provider, request.mode)) {
          lastError = `translation provider does not support mode: ${providerId}:${request.mode}`;
          await options.onMetering?.({
            requestId: request.requestId,
            provider: providerId,
            mode: request.mode,
            attempt: index + 1,
            sourceCharCount: request.text.length,
            resultCharCount: 0,
            billableCharCount: 0,
            success: false,
            latencyMs: 0,
            contextUsed: false,
            failureReason: lastError
          });
          continue;
        }

        const startedAt = Date.now();
        try {
          const result = await provider.translate(request);
          const success = result.usage.success;

          await options.onMetering?.({
            requestId: request.requestId,
            provider: providerId,
            mode: request.mode,
            attempt: index + 1,
            sourceCharCount: result.usage.sourceCharCount,
            resultCharCount: result.usage.resultCharCount,
            billableCharCount: result.usage.billableCharCount,
            success,
            latencyMs: Date.now() - startedAt,
            contextUsed: result.contextUsed
          });

          if (success) {
            updateSnapshotFromResult(request, result, providerId, true);
            return result;
          }

          lastError = `translation provider returned unsuccessful result: ${providerId}`;
        } catch (error) {
          lastError = error instanceof Error ? error.message : `${providerId} translate failed`;
          await options.onMetering?.({
            requestId: request.requestId,
            provider: providerId,
            mode: request.mode,
            attempt: index + 1,
            sourceCharCount: request.text.length,
            resultCharCount: 0,
            billableCharCount: 0,
            success: false,
            latencyMs: Date.now() - startedAt,
            contextUsed: false,
            failureReason: lastError
          });
        }
      }

      snapshot = {
        ...snapshot,
        selectedPrimaryProvider: resolveSelectedPrimaryProvider(),
        remoteFallbackProvider: resolveRemoteFallbackChain()[0],
        remoteFallbackEnabled: options.policy.remoteFallbackEnabled !== false,
        defaultProvider: resolveSelectedPrimaryProvider(),
        fallbackChain: resolveRemoteFallbackChain(),
        lastRequestId: request.requestId,
        lastMode: request.mode,
        meteringTotals: {
          requestCount: snapshot.meteringTotals.requestCount + 1,
          successCount: snapshot.meteringTotals.successCount,
          failureCount: snapshot.meteringTotals.failureCount + 1,
          billableCharCount: snapshot.meteringTotals.billableCharCount
        }
      };

      throw new Error(lastError ?? 'no translation providers available');
    },
    snapshot() {
      return snapshot;
    }
  };
}
