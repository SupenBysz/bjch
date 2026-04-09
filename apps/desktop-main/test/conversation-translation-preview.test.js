'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');

const {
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
    }
  });

  assert.equal(context.enabled, true);
  assert.equal(context.sourceLang, 'zh-Hans-CN');
  assert.equal(context.targetLang, 'en-us');
  assert.equal(context.targetLangLabel, '英语（美国）');
  assert.equal(context.matchedContactId, 'contact-1');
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
    }
  });

  assert.equal(context.enabled, false);
  assert.equal(context.targetLang, null);
  assert.equal(context.disabledReason, 'missing_customer_language');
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
  assert.equal(forward.translatedText, '[英语（美国）] 测试下翻译效果');
  assert.equal(backward.translatedText, '[回译:简体中文] [英语（美国）] 测试下翻译效果');
});
