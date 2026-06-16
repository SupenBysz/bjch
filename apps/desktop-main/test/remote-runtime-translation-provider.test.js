'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');

const {
  createRemoteRuntimeTranslationProvider,
  REMOTE_RUNTIME_GATEWAY_PATH,
} = require('../dist/remote-runtime-translation-provider.js');

function createRequest(overrides = {}) {
  return {
    requestId: 'req-remote-1',
    conversationId: 'conversation-1',
    mode: 'translate',
    targetLang: 'en-US',
    text: '你好',
    ...overrides,
  };
}

test('remote-runtime provider calls KT4 gateway canonical route and returns bounded TranslationResultV1', async () => {
  let receivedUrl = '';
  let receivedInit = null;

  const provider = createRemoteRuntimeTranslationProvider({
    gatewayBaseUrl: 'http://127.0.0.1:18080',
    getAccessToken: () => 'desktop-access-token',
    fetchImpl: async (url, init) => {
      receivedUrl = url;
      receivedInit = init;
      return {
        ok: true,
        status: 200,
        async json() {
          return {
            code: 'OK',
            message: 'success',
            data: {
              requestId: 'req-remote-1',
              translatedText: '[kt4-remote-runtime:en-US] 你好',
              detectedSourceLang: 'zh',
              contextUsed: false,
              usage: {
                sourceCharCount: 2,
                resultCharCount: 30,
                billableCharCount: 2,
                provider: 'remote-runtime',
                mode: 'translate',
                latencyMs: 12,
                success: true
              }
            },
            trace_id: 'trace-remote-1'
          };
        }
      };
    }
  });

  const result = await provider.translate(createRequest());

  assert.equal(receivedUrl, `http://127.0.0.1:18080${REMOTE_RUNTIME_GATEWAY_PATH}`);
  assert.equal(receivedInit.method, 'POST');
  assert.equal(receivedInit.headers.Authorization, 'Bearer desktop-access-token');
  assert.equal(receivedInit.headers['X-Correlation-Id'], 'req-remote-1');

  const body = JSON.parse(receivedInit.body);
  assert.equal(body.providerHint, 'remote-runtime');
  assert.equal(body.mode, 'translate');
  assert.equal(result.requestId, 'req-remote-1');
  assert.equal(result.usage.provider, 'remote-runtime');
  assert.equal(result.usage.success, true);
});

test('remote-runtime provider refreshes access token once on gateway auth failure', async () => {
  const receivedAuthorizations = [];
  let token = 'expired-access-token';
  let refreshCount = 0;

  const provider = createRemoteRuntimeTranslationProvider({
    gatewayBaseUrl: 'http://127.0.0.1:18080',
    getAccessToken: () => token,
    refreshAccessToken: async () => {
      refreshCount += 1;
      token = 'fresh-access-token';
      return token;
    },
    fetchImpl: async (_url, init) => {
      receivedAuthorizations.push(init.headers.Authorization);
      if (receivedAuthorizations.length === 1) {
        return {
          ok: false,
          status: 401,
          async json() {
            return {
              code: 'gateway_auth_invalid',
              message: 'authorization token is invalid',
              data: null,
              trace_id: 'trace-auth-expired'
            };
          }
        };
      }
      return {
        ok: true,
        status: 200,
        async json() {
          return {
            code: 'OK',
            message: 'success',
            data: {
              requestId: 'req-remote-refresh',
              translatedText: 'hello',
              detectedSourceLang: 'zh',
              contextUsed: false,
              usage: {
                sourceCharCount: 2,
                resultCharCount: 5,
                billableCharCount: 2,
                provider: 'remote-runtime',
                mode: 'translate',
                latencyMs: 18,
                success: true
              }
            },
            trace_id: 'trace-auth-refreshed'
          };
        }
      };
    }
  });

  const result = await provider.translate(createRequest({ requestId: 'req-remote-refresh' }));

  assert.equal(refreshCount, 1);
  assert.deepEqual(receivedAuthorizations, ['Bearer expired-access-token', 'Bearer fresh-access-token']);
  assert.equal(result.translatedText, 'hello');
});

test('remote-runtime provider notifies auth session expiry when gateway auth refresh cannot recover', async () => {
  let refreshCount = 0;
  let authExpiredEvent = null;

  const provider = createRemoteRuntimeTranslationProvider({
    gatewayBaseUrl: 'http://127.0.0.1:18080',
    providerHint: 'ai-context',
    getAccessToken: () => 'expired-access-token',
    refreshAccessToken: async () => {
      refreshCount += 1;
      return undefined;
    },
    onAuthSessionExpired: (event) => {
      authExpiredEvent = event;
    },
    fetchImpl: async () => ({
      ok: false,
      status: 401,
      async json() {
        return {
          code: 'gateway_auth_invalid',
          message: 'authorization token is invalid',
          data: null,
          trace_id: 'trace-ai-auth-expired'
        };
      }
    })
  });

  await assert.rejects(
    provider.translate(createRequest({
      requestId: 'req-ai-auth-expired',
      mode: 'translate_with_context'
    })),
    (error) => {
      assert.equal(error.message, 'auth_session_expired');
      return true;
    }
  );

  assert.equal(refreshCount, 1);
  assert.deepEqual(authExpiredEvent, {
    reason: 'translation_gateway_auth_expired',
    source: 'remote-runtime:ai-context',
    message: 'gateway_auth_invalid:authorization token is invalid'
  });
});

test('remote-runtime provider fails explicitly when KT4 gateway base url is missing', async () => {
  const provider = createRemoteRuntimeTranslationProvider();

  await assert.rejects(
    provider.translate(createRequest()),
    (error) => {
      assert.match(error.message, /remote_runtime_unavailable/);
      assert.match(error.message, /missing_kt4_gateway_base_url/);
      assert.match(error.message, new RegExp(REMOTE_RUNTIME_GATEWAY_PATH.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
      return true;
    }
  );
});

test('remote-runtime provider surfaces gateway or dispatch failure explicitly', async () => {
  const provider = createRemoteRuntimeTranslationProvider({
    gatewayBaseUrl: 'http://127.0.0.1:18080',
    fetchImpl: async () => ({
      ok: false,
      status: 503,
      async json() {
        return {
          code: 'translation_gateway_upstream_unavailable',
          message: 'translation dispatch upstream unavailable',
          data: null,
          trace_id: 'trace-remote-2'
        };
      }
    })
  });

  await assert.rejects(
    provider.translate(createRequest({ requestId: 'req-remote-2' })),
    (error) => {
      assert.match(error.message, /remote_runtime_unavailable/);
      assert.match(error.message, /translation_gateway_upstream_unavailable/);
      assert.match(error.message, /traceId=trace-remote-2/);
      return true;
    }
  );
});

test('ai-context provider dispatches translate_with_context through the same canonical gateway seam', async () => {
  let receivedUrl = '';
  let receivedInit = null;

  const provider = createRemoteRuntimeTranslationProvider({
    gatewayBaseUrl: 'http://127.0.0.1:18080',
    providerHint: 'ai-context',
    modes: ['translate_with_context', 'reply_suggest'],
    supportsContext: true,
    supportsReplySuggestions: true,
    fetchImpl: async (url, init) => {
      receivedUrl = url;
      receivedInit = init;
      return {
        ok: true,
        status: 200,
        async json() {
          return {
            code: 'OK',
            message: 'success',
            data: {
              requestId: 'req-ai-context-1',
              translatedText: '[kt4-ai-context] 上下文翻译',
              detectedSourceLang: 'zh',
              contextUsed: true,
              usage: {
                sourceCharCount: 4,
                resultCharCount: 20,
                billableCharCount: 4,
                provider: 'ai-context',
                mode: 'translate_with_context',
                latencyMs: 15,
                success: true
              }
            },
            trace_id: 'trace-ai-context-1'
          };
        }
      };
    }
  });

  const result = await provider.translate(
    createRequest({
      requestId: 'req-ai-context-1',
      mode: 'translate_with_context',
      contextMessages: ['之前的对话']
    })
  );

  assert.equal(receivedUrl, `http://127.0.0.1:18080${REMOTE_RUNTIME_GATEWAY_PATH}`);
  assert.equal(receivedInit.headers['X-Correlation-Id'], 'req-ai-context-1');
  assert.equal(receivedInit.headers['X-Trace-ID'], 'desktop-ai-context-req-ai-context-1');

  const body = JSON.parse(receivedInit.body);
  assert.equal(body.providerHint, 'ai-context');
  assert.equal(body.mode, 'translate_with_context');
  assert.deepEqual(body.contextMessages, ['之前的对话']);
  assert.equal(result.usage.provider, 'ai-context');
  assert.equal(result.contextUsed, true);
});

test('ai-context provider returns reply suggestions from the canonical dispatch response', async () => {
  const provider = createRemoteRuntimeTranslationProvider({
    gatewayBaseUrl: 'http://127.0.0.1:18080',
    providerHint: 'ai-context',
    modes: ['translate_with_context', 'reply_suggest'],
    supportsContext: true,
    supportsReplySuggestions: true,
    fetchImpl: async () => ({
      ok: true,
      status: 200,
      async json() {
        return {
          code: 'OK',
          message: 'success',
          data: {
            requestId: 'req-ai-context-2',
            translatedText: '',
            replySuggestions: ['收到，我先确认下细节。', '可以，我稍后给你回复。'],
            detectedSourceLang: 'zh',
            contextUsed: true,
            usage: {
              sourceCharCount: 4,
              resultCharCount: 0,
              billableCharCount: 4,
              provider: 'ai-context',
              mode: 'reply_suggest',
              latencyMs: 16,
              success: true
            }
          },
          trace_id: 'trace-ai-context-2'
        };
      }
    })
  });

  const result = await provider.translate(
    createRequest({
      requestId: 'req-ai-context-2',
      mode: 'reply_suggest'
    })
  );

  assert.deepEqual(result.replySuggestions, ['收到，我先确认下细节。', '可以，我稍后给你回复。']);
  assert.equal(result.usage.provider, 'ai-context');
  assert.equal(result.usage.mode, 'reply_suggest');
});

test('ai-context provider rejects placeholder echo translations from the dispatch service', async () => {
  const provider = createRemoteRuntimeTranslationProvider({
    gatewayBaseUrl: 'http://127.0.0.1:18080',
    providerHint: 'ai-context',
    modes: ['translate_with_context', 'reply_suggest'],
    supportsContext: true,
    supportsReplySuggestions: true,
    fetchImpl: async () => ({
      ok: true,
      status: 200,
      async json() {
        return {
          code: 'OK',
          message: 'success',
          data: {
            requestId: 'req-ai-context-placeholder',
            translatedText: '[ai-context] additional',
            detectedSourceLang: 'en',
            contextUsed: true,
            usage: {
              sourceCharCount: 10,
              resultCharCount: 22,
              billableCharCount: 10,
              provider: 'ai-context',
              mode: 'translate_with_context',
              latencyMs: 5,
              success: true
            }
          },
          trace_id: 'trace-ai-context-placeholder'
        };
      }
    })
  });

  await assert.rejects(
    provider.translate(
      createRequest({
        requestId: 'req-ai-context-placeholder',
        mode: 'translate_with_context',
        text: 'additional'
      })
    ),
    (error) => {
      assert.match(error.message, /translation_ai_context_placeholder_response/);
      assert.match(error.message, /traceId=trace-ai-context-placeholder/);
      return true;
    }
  );
});

test('ai-context provider preserves source text when model returns a clarification response', async () => {
  const provider = createRemoteRuntimeTranslationProvider({
    gatewayBaseUrl: 'http://127.0.0.1:18080',
    providerHint: 'ai-context',
    modes: ['refine_translate'],
    supportsContext: true,
    fetchImpl: async () => ({
      ok: true,
      status: 200,
      async json() {
        return {
          code: 'OK',
          message: 'success',
          data: {
            requestId: 'req-ai-context-clarification',
            translatedText: 'It seems that the text you provided does not contain meaningful content. Could you please provide a different message or clarify what you would like to convey?',
            detectedSourceLang: 'zh',
            contextUsed: false,
            usage: {
              sourceCharCount: 1,
              resultCharCount: 149,
              billableCharCount: 1,
              provider: 'ai-context',
              mode: 'refine_translate',
              latencyMs: 5,
              success: true
            }
          },
          trace_id: 'trace-ai-context-clarification'
        };
      }
    })
  });

  const result = await provider.translate(
    createRequest({
      requestId: 'req-ai-context-clarification',
      mode: 'refine_translate',
      text: '\n了\n'
    })
  );

  assert.equal(result.translatedText, '\n了\n');
  assert.equal(result.usage.provider, 'ai-context');
  assert.equal(result.usage.mode, 'refine_translate');
});

test('ai-context provider preserves source text when dispatch returns the no-meaningful-content marker', async () => {
  const provider = createRemoteRuntimeTranslationProvider({
    gatewayBaseUrl: 'http://127.0.0.1:18080',
    providerHint: 'ai-context',
    modes: ['refine_translate'],
    supportsContext: true,
    fetchImpl: async () => ({
      ok: true,
      status: 200,
      async json() {
        return {
          code: 'OK',
          message: 'success',
          data: {
            requestId: 'req-ai-context-marker',
            translatedText: '__KT4_AI_NO_MEANINGFUL_CONTENT__',
            detectedSourceLang: 'zh',
            contextUsed: false,
            usage: {
              sourceCharCount: 1,
              resultCharCount: 34,
              billableCharCount: 1,
              provider: 'ai-context',
              mode: 'refine_translate',
              latencyMs: 5,
              success: true
            }
          },
          trace_id: 'trace-ai-context-marker'
        };
      }
    })
  });

  const result = await provider.translate(
    createRequest({
      requestId: 'req-ai-context-marker',
      mode: 'refine_translate',
      text: '\n了\n'
    })
  );

  assert.equal(result.translatedText, '\n了\n');
  assert.equal(result.usage.provider, 'ai-context');
  assert.equal(result.usage.mode, 'refine_translate');
});

test('ai-context provider surfaces canonical dispatch failure codes explicitly', async () => {
  const provider = createRemoteRuntimeTranslationProvider({
    gatewayBaseUrl: 'http://127.0.0.1:18080',
    providerHint: 'ai-context',
    modes: ['translate_with_context', 'reply_suggest'],
    supportsContext: true,
    supportsReplySuggestions: true,
    fetchImpl: async () => ({
      ok: true,
      status: 200,
      async json() {
        return {
          code: 'translation_ai_context_unavailable',
          message: 'ai-context dispatch unavailable',
          data: {
            requestId: 'req-ai-context-3',
            translatedText: '',
            contextUsed: false,
            errorCode: 'translation_ai_context_unavailable',
            errorMessage: 'ai-context dispatch unavailable',
            status: 'failed',
            usage: {
              sourceCharCount: 4,
              resultCharCount: 0,
              billableCharCount: 0,
              provider: 'ai-context',
              mode: 'translate_with_context',
              latencyMs: 8,
              success: false
            }
          },
          trace_id: 'trace-ai-context-3'
        };
      }
    })
  });

  await assert.rejects(
    provider.translate(
      createRequest({
        requestId: 'req-ai-context-3',
        mode: 'translate_with_context'
      })
    ),
    (error) => {
      assert.match(error.message, /remote_runtime_unavailable/);
      assert.match(error.message, /translation_ai_context_unavailable/);
      assert.match(error.message, /traceId=trace-ai-context-3/);
      return true;
    }
  );
});
