'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');

const {
  buildConversationTranslationPreviewProviderOptions,
  normalizePreviewLanguageCode,
  resolvePreviewLanguageLabel,
  resolveConversationTranslationPreviewContext,
  requestLocalTranslationPreview
} = require('../dist/conversation-translation-preview.js');

test('normalizePreviewLanguageCode normalizes regional variants', () => {
  assert.equal(normalizePreviewLanguageCode('EN_US'), 'en-us');
  assert.equal(normalizePreviewLanguageCode('zh-Hans'), 'zh-hans-cn');
  assert.equal(normalizePreviewLanguageCode(''), null);
});

test('resolvePreviewLanguageLabel prefers localized labels with regional fallback', () => {
  assert.equal(resolvePreviewLanguageLabel('en-US'), '英语（美国）');
  assert.equal(resolvePreviewLanguageLabel('en-CA'), '英语');
  assert.equal(resolvePreviewLanguageLabel('xx-YY'), 'xx-yy');
});

test('buildConversationTranslationPreviewProviderOptions preserves selected provider in available set', () => {
  const options = buildConversationTranslationPreviewProviderOptions({
    selectedProvider: 'gogopad-local',
    availableProviders: ['google-local']
  });

  assert.deepEqual(options, [
    { id: 'google-local', label: 'Google', enabled: true },
    { id: 'gogopad-local', label: 'GoGoPad', enabled: true }
  ]);
});

test('resolveConversationTranslationPreviewContext enables preview when customer language exists', async () => {
  const context = await resolveConversationTranslationPreviewContext({
    platform: 'telegram',
    accountId: 'telegram:account-1',
    request: {
      conversationId: 'conversation-1',
      peerId: 'peer-1',
      title: 'Alice'
    },
    contactProfileRuntime: {
      async resolveObservedConversation() {
        return {
          matched: { id: 'contact-1' },
          detail: {
            profileCore: {
              language: 'en_US'
            }
          }
        };
      }
    },
    selectedProvider: 'gogopad-local',
    availableProviders: ['google-local']
  });

  assert.equal(context.enabled, true);
  assert.equal(context.sourceLang, 'zh-Hans-CN');
  assert.equal(context.targetLang, 'en-us');
  assert.equal(context.targetLangLabel, '英语（美国）');
  assert.equal(context.matchedContactId, 'contact-1');
  assert.equal(context.selectedProvider, 'gogopad-local');
  assert.equal(context.selectedProviderLabel, 'GoGoPad');
  assert.deepEqual(context.availableLocalProviders, [
    { id: 'google-local', label: 'Google', enabled: true },
    { id: 'gogopad-local', label: 'GoGoPad', enabled: true }
  ]);
});

test('resolveConversationTranslationPreviewContext disables preview when customer language is missing', async () => {
  const context = await resolveConversationTranslationPreviewContext({
    platform: 'telegram',
    accountId: 'telegram:account-1',
    request: {
      conversationId: 'conversation-1',
      title: 'Alice'
    },
    contactProfileRuntime: {
      async resolveObservedConversation() {
        return {
          matched: null,
          detail: {
            profileCore: {}
          }
        };
      }
    },
    selectedProvider: 'google-local',
    availableProviders: ['google-local']
  });

  assert.equal(context.enabled, false);
  assert.equal(context.targetLang, null);
  assert.equal(context.disabledReason, 'missing_customer_language');
  assert.equal(context.selectedProvider, 'google-local');
  assert.equal(context.selectedProviderLabel, 'Google');
  assert.deepEqual(context.availableLocalProviders, [
    { id: 'google-local', label: 'Google', enabled: true }
  ]);
});

test('requestLocalTranslationPreview returns deterministic forward and backward mock results', async () => {
  const forward = await requestLocalTranslationPreview({
    platform: 'telegram',
    accountId: 'account-1',
    conversationId: 'conversation-1',
    sourceText: '测试下翻译效果',
    sourceLang: 'zh-Hans-CN',
    targetLang: 'en-US',
    mode: 'forward'
  });
  const backward = await requestLocalTranslationPreview({
    platform: 'telegram',
    accountId: 'account-1',
    conversationId: 'conversation-1',
    sourceText: forward.translatedText,
    sourceLang: 'zh-Hans-CN',
    targetLang: 'en-US',
    mode: 'backward'
  });

  assert.equal(forward.provider, 'mock-local-preview');
  assert.equal(forward.translatedText, '测试下翻译效果');
  assert.equal(backward.translatedText, '测试下翻译效果');
});

test('requestLocalTranslationPreview can route through the selected real provider and reverse the pair for backward mode', async () => {
  const calls = [];
  const forward = await requestLocalTranslationPreview(
    {
      platform: 'telegram',
      accountId: 'account-1',
      conversationId: 'conversation-1',
      sourceText: '你好',
      sourceLang: 'zh-Hans-CN',
      targetLang: 'en-US',
      mode: 'forward'
    },
    {
      selectedProvider: 'google-local',
      async executeTranslation(request) {
        calls.push(request);
        return {
          requestId: request.requestId,
          translatedText: 'Hello',
          detectedSourceLang: request.sourceLang,
          contextUsed: false,
          usage: {
            sourceCharCount: request.text.length,
            resultCharCount: 5,
            billableCharCount: 0,
            provider: 'google-local',
            mode: request.mode,
            latencyMs: 10,
            success: true
          }
        };
      }
    }
  );

  const backward = await requestLocalTranslationPreview(
    {
      platform: 'telegram',
      accountId: 'account-1',
      conversationId: 'conversation-1',
      sourceText: 'Hello',
      sourceLang: 'zh-Hans-CN',
      targetLang: 'en-US',
      mode: 'backward'
    },
    {
      selectedProvider: 'google-local',
      async executeTranslation(request) {
        calls.push(request);
        return {
          requestId: request.requestId,
          translatedText: '你好',
          detectedSourceLang: request.sourceLang,
          contextUsed: false,
          usage: {
            sourceCharCount: request.text.length,
            resultCharCount: 2,
            billableCharCount: 0,
            provider: 'google-local',
            mode: request.mode,
            latencyMs: 10,
            success: true
          }
        };
      }
    }
  );

  assert.equal(calls[0].provider, 'google-local');
  assert.equal(calls[0].sourceLang, 'zh-hans-cn');
  assert.equal(calls[0].targetLang, 'en-us');
  assert.equal(calls[1].sourceLang, 'en-us');
  assert.equal(calls[1].targetLang, 'zh-hans-cn');
  assert.equal(forward.provider, 'google-local');
  assert.equal(forward.translatedText, 'Hello');
  assert.equal(backward.provider, 'google-local');
  assert.equal(backward.translatedText, '你好');
});
