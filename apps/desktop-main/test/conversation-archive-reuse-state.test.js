'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');

const {
  buildArchiveReusableTranslationCacheKey,
  buildConversationArchiveHydrationStateKey,
  clearConversationArchiveReusableTranslationCacheForMessage,
  clearConversationArchiveGapFillInFlightForMessage,
  resetConversationArchiveTranslationReuseState
} = require('../dist/conversation-archive-reuse-state.js');

test('buildConversationArchiveHydrationStateKey is deterministic for the same conversation scope', () => {
  const first = buildConversationArchiveHydrationStateKey({
    platform: 'telegram',
    accountId: 'account-1',
    conversationId: 'conversation-1',
    targetLang: 'zh-CN',
    mode: 'translate'
  });
  const second = buildConversationArchiveHydrationStateKey({
    platform: 'telegram',
    accountId: 'account-1',
    conversationId: 'conversation-1',
    targetLang: 'zh-CN',
    mode: 'translate'
  });
  const different = buildConversationArchiveHydrationStateKey({
    platform: 'telegram',
    accountId: 'account-1',
    conversationId: 'conversation-2',
    targetLang: 'zh-CN',
    mode: 'translate'
  });

  assert.equal(first, second);
  assert.notEqual(first, different);
});

test('clearConversationArchiveReusableTranslationCacheForMessage removes only matching message entries', () => {
  const cache = new Map();
  const matchingKey = buildArchiveReusableTranslationCacheKey({
    platform: 'telegram',
    accountId: 'account-1',
    conversationId: 'conversation-1',
    messageId: 'message-1',
    sourceText: 'hello',
    targetLang: 'zh-CN',
    mode: 'translate'
  });
  const otherMessageKey = buildArchiveReusableTranslationCacheKey({
    platform: 'telegram',
    accountId: 'account-1',
    conversationId: 'conversation-1',
    messageId: 'message-2',
    sourceText: 'hello',
    targetLang: 'zh-CN',
    mode: 'translate'
  });
  const otherConversationKey = buildArchiveReusableTranslationCacheKey({
    platform: 'telegram',
    accountId: 'account-1',
    conversationId: 'conversation-2',
    messageId: 'message-1',
    sourceText: 'hello',
    targetLang: 'zh-CN',
    mode: 'translate'
  });

  cache.set(matchingKey, { translatedText: '你好' });
  cache.set(otherMessageKey, { translatedText: '你好2' });
  cache.set(otherConversationKey, { translatedText: '你好3' });

  clearConversationArchiveReusableTranslationCacheForMessage(cache, {
    platform: 'telegram',
    accountId: 'account-1',
    conversationId: 'conversation-1',
    messageId: 'message-1'
  });

  assert.equal(cache.has(matchingKey), false);
  assert.equal(cache.has(otherMessageKey), true);
  assert.equal(cache.has(otherConversationKey), true);
});

test('clearConversationArchiveGapFillInFlightForMessage removes only matching request ids', () => {
  const inFlight = new Set([
    'archive-gap-fill:telegram:account-1:conversation-1:message-1:hash-a:zh-CN:translate',
    'archive-gap-fill:telegram:account-1:conversation-1:message-2:hash-a:zh-CN:translate',
    'archive-gap-fill:telegram:account-1:conversation-2:message-1:hash-a:zh-CN:translate'
  ]);

  clearConversationArchiveGapFillInFlightForMessage(inFlight, {
    platform: 'telegram',
    accountId: 'account-1',
    conversationId: 'conversation-1',
    messageId: 'message-1'
  });

  assert.deepEqual([...inFlight], [
    'archive-gap-fill:telegram:account-1:conversation-1:message-2:hash-a:zh-CN:translate',
    'archive-gap-fill:telegram:account-1:conversation-2:message-1:hash-a:zh-CN:translate'
  ]);
});

test('resetConversationArchiveTranslationReuseState clears cache and in-flight state', () => {
  const cache = new Map([['key-1', { translatedText: '你好' }]]);
  const inFlight = new Set(['archive-gap-fill:telegram:account-1:conversation-1:message-1:hash:zh-CN:translate']);

  resetConversationArchiveTranslationReuseState(cache, inFlight);

  assert.equal(cache.size, 0);
  assert.equal(inFlight.size, 0);
});
