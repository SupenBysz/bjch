'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');

const { createTranslationOrchestratorSkeleton } = require('../dist/index.js');

function createProvider(id, translate, modes = ['translate']) {
  return {
    id,
    capabilities: {
      modes,
      supportsContext: false,
      supportsReplySuggestions: false
    },
    translate
  };
}

function buildSuccessResult(request, provider) {
  return {
    requestId: request.requestId,
    translatedText: `[${provider}] ${request.text}`,
    detectedSourceLang: request.sourceLang ?? 'auto',
    contextUsed: false,
    usage: {
      sourceCharCount: request.text.length,
      resultCharCount: request.text.length + provider.length + 3,
      billableCharCount: request.text.length,
      provider,
      mode: request.mode,
      latencyMs: 1,
      success: true
    }
  };
}

test('uses selected local provider before remote fallback', async () => {
  const calls = [];
  const orchestrator = createTranslationOrchestratorSkeleton({
    providers: {
      'google-local': createProvider('google-local', async (request) => {
        calls.push('google-local');
        return buildSuccessResult(request, 'google-local');
      }),
      'remote-runtime': createProvider('remote-runtime', async (request) => {
        calls.push('remote-runtime');
        return buildSuccessResult(request, 'remote-runtime');
      })
    },
    policy: {
      selectedPrimaryProvider: 'google-local',
      remoteFallbackProvider: 'remote-runtime',
      remoteFallbackEnabled: true,
      defaultProvider: 'google-local',
      fallbackChain: ['remote-runtime']
    }
  });

  const result = await orchestrator.translate({
    requestId: 'req-1',
    conversationId: 'conversation-1',
    mode: 'translate',
    targetLang: 'en-US',
    text: '你好'
  });

  assert.equal(result.usage.provider, 'google-local');
  assert.deepEqual(calls, ['google-local']);
  assert.equal(orchestrator.snapshot().selectedPrimaryProvider, 'google-local');
  assert.equal(orchestrator.snapshot().remoteFallbackProvider, 'remote-runtime');
  assert.deepEqual(orchestrator.snapshot().fallbackChain, ['remote-runtime']);
});

test('falls back only to remote runtime when selected local provider fails', async () => {
  const calls = [];
  const orchestrator = createTranslationOrchestratorSkeleton({
    providers: {
      'google-local': createProvider('google-local', async () => {
        calls.push('google-local');
        throw new Error('google_failed');
      }),
      'gogopad-local': createProvider('gogopad-local', async (request) => {
        calls.push('gogopad-local');
        return buildSuccessResult(request, 'gogopad-local');
      }),
      'remote-runtime': createProvider('remote-runtime', async (request) => {
        calls.push('remote-runtime');
        return buildSuccessResult(request, 'remote-runtime');
      })
    },
    policy: {
      selectedPrimaryProvider: 'google-local',
      remoteFallbackProvider: 'remote-runtime',
      remoteFallbackEnabled: true,
      defaultProvider: 'google-local',
      fallbackChain: ['remote-runtime']
    }
  });

  const result = await orchestrator.translate({
    requestId: 'req-2',
    conversationId: 'conversation-2',
    mode: 'translate',
    targetLang: 'en-US',
    text: '失败后走远端'
  });

  assert.equal(result.usage.provider, 'remote-runtime');
  assert.deepEqual(calls, ['google-local', 'remote-runtime']);
  assert.deepEqual(orchestrator.snapshot().lastAttemptFailures, [
    {
      provider: 'google-local',
      attempt: 1,
      reason: 'google_failed'
    }
  ]);
});

test('keeps mode-specific providers while preserving remote fallback contract', async () => {
  const calls = [];
  const orchestrator = createTranslationOrchestratorSkeleton({
    providers: {
      'google-local': createProvider('google-local', async (request) => {
        calls.push('google-local');
        return buildSuccessResult(request, 'google-local');
      }),
      'ai-context': createProvider(
        'ai-context',
        async (request) => {
          calls.push('ai-context');
          return buildSuccessResult(request, 'ai-context');
        },
        ['translate_with_context', 'reply_suggest']
      ),
      'remote-runtime': createProvider('remote-runtime', async (request) => {
        calls.push('remote-runtime');
        return buildSuccessResult(request, 'remote-runtime');
      })
    },
    policy: {
      selectedPrimaryProvider: 'google-local',
      remoteFallbackProvider: 'remote-runtime',
      remoteFallbackEnabled: true,
      defaultProvider: 'google-local',
      fallbackChain: ['remote-runtime'],
      modeProviders: {
        translate_with_context: 'ai-context',
        reply_suggest: 'ai-context'
      }
    }
  });

  const result = await orchestrator.translate({
    requestId: 'req-3',
    conversationId: 'conversation-3',
    mode: 'translate_with_context',
    targetLang: 'en-US',
    text: '上下文翻译',
    contextMessages: ['之前的对话']
  });

  assert.equal(result.usage.provider, 'ai-context');
  assert.deepEqual(calls, ['ai-context']);
});

test('surfaces a clear failure when both selected local and remote runtime fail', async () => {
  const orchestrator = createTranslationOrchestratorSkeleton({
    providers: {
      'google-local': createProvider('google-local', async () => {
        throw new Error('google_failed');
      }),
      'remote-runtime': createProvider('remote-runtime', async () => {
        throw new Error('remote_runtime_unavailable:missing_kt_native_gateway_route');
      })
    },
    policy: {
      selectedPrimaryProvider: 'google-local',
      remoteFallbackProvider: 'remote-runtime',
      remoteFallbackEnabled: true,
      defaultProvider: 'google-local',
      fallbackChain: ['remote-runtime']
    }
  });

  await assert.rejects(
    orchestrator.translate({
      requestId: 'req-4',
      conversationId: 'conversation-4',
      mode: 'translate',
      targetLang: 'en-US',
      text: '测试远端失败'
    }),
    (error) => {
      assert.match(error.message, /remote_runtime_unavailable:missing_kt_native_gateway_route/);
      assert.match(error.message, /attempts=google-local#1:google_failed/);
      assert.match(error.message, /remote-runtime#2:remote_runtime_unavailable/);
      return true;
    }
  );
  assert.equal(orchestrator.snapshot().lastFailureReason, 'remote_runtime_unavailable:missing_kt_native_gateway_route');
  assert.deepEqual(orchestrator.snapshot().lastAttemptFailures, [
    {
      provider: 'google-local',
      attempt: 1,
      reason: 'google_failed'
    },
    {
      provider: 'remote-runtime',
      attempt: 2,
      reason: 'remote_runtime_unavailable:missing_kt_native_gateway_route'
    }
  ]);
});
