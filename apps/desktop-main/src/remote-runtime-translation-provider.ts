import type { TranslationRequestV1 } from '@kt3/contracts';
import type { TranslationProvider } from '@kt3/translation';

export const REMOTE_RUNTIME_GATEWAY_BASE_URL = 'https://bus3.ktapi.org';
export const REMOTE_RUNTIME_GATEWAY_PATH = '/v1/translations';

function buildRemoteRuntimeUnavailableReason(request: TranslationRequestV1) {
  return [
    'remote_runtime_unavailable',
    'missing_kt_native_gateway_route',
    `base=${REMOTE_RUNTIME_GATEWAY_BASE_URL}`,
    `path=${REMOTE_RUNTIME_GATEWAY_PATH}`,
    `conversationId=${request.conversationId}`,
    `requestId=${request.requestId}`,
  ].join(':');
}

export function createRemoteRuntimeTranslationProvider(): TranslationProvider {
  return {
    id: 'remote-runtime',
    capabilities: {
      modes: ['translate'],
      supportsContext: false,
      supportsReplySuggestions: false,
    },
    async translate(request) {
      throw new Error(buildRemoteRuntimeUnavailableReason(request));
    },
  };
}
