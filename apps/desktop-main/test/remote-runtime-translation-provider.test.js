'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');

const {
  createRemoteRuntimeTranslationProvider,
  REMOTE_RUNTIME_GATEWAY_BASE_URL,
  REMOTE_RUNTIME_GATEWAY_PATH,
} = require('../dist/remote-runtime-translation-provider.js');

test('remote-runtime provider surfaces explicit gateway-unavailable error instead of fake success', async () => {
  const provider = createRemoteRuntimeTranslationProvider();

  await assert.rejects(
    provider.translate({
      requestId: 'req-remote-1',
      conversationId: 'conversation-1',
      mode: 'translate',
      targetLang: 'en-US',
      text: '你好',
    }),
    (error) => {
      assert.match(error.message, /remote_runtime_unavailable/);
      assert.match(error.message, new RegExp(REMOTE_RUNTIME_GATEWAY_BASE_URL.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
      assert.match(error.message, new RegExp(REMOTE_RUNTIME_GATEWAY_PATH.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
      return true;
    }
  );
});
