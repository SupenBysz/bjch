'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');

const {
  buildConversationTranslationPreviewCreateContactPayload,
  buildConversationTranslationPreviewProviderOptions,
  formatPreviewLanguageLabelForCompactDisplay,
  normalizeDefaultTranslationChannel,
  normalizePreviewLanguageCode,
  resolvePreviewLanguageCodeFlag,
  resolvePreviewLanguageRegionFlag,
  resolvePreviewLanguageLabel,
  resolveConversationTranslationPreviewContext,
  requestLocalTranslationPreview
} = require('../dist/conversation-translation-preview.js');

const {
  resolveEffectiveCustomerLanguage
} = require('../dist/effective-customer-language.js');

test('normalizePreviewLanguageCode normalizes regional variants', () => {
  assert.equal(normalizePreviewLanguageCode('EN_US'), 'en-us');
  assert.equal(normalizePreviewLanguageCode('zh-Hans'), 'zh-hans-cn');
  assert.equal(normalizePreviewLanguageCode(''), null);
});

test('resolvePreviewLanguageLabel prefers localized labels with regional fallback', () => {
  assert.equal(resolvePreviewLanguageLabel('auto'), '自动检测');
  assert.equal(resolvePreviewLanguageLabel('en-US'), '英语（美国）');
  assert.equal(resolvePreviewLanguageLabel('en'), '英语');
  assert.equal(resolvePreviewLanguageLabel('fil'), '菲律宾语');
  assert.equal(resolvePreviewLanguageLabel('tl'), '菲律宾语');
  assert.equal(resolvePreviewLanguageLabel('jw'), '爪哇语');
  assert.equal(resolvePreviewLanguageLabel('jv'), '爪哇语');
  assert.equal(resolvePreviewLanguageLabel('ms-Arab'), '马来语（阿拉伯文）');
  assert.equal(resolvePreviewLanguageLabel('en-CA'), '英语');
  assert.equal(resolvePreviewLanguageLabel('xx-YY'), 'xx-yy');
});

test('formatPreviewLanguageLabelForCompactDisplay prefixes compact labels with flags', () => {
  assert.equal(resolvePreviewLanguageRegionFlag('美国'), '🇺🇸');
  assert.equal(resolvePreviewLanguageRegionFlag('US'), '🇺🇸');
  assert.equal(resolvePreviewLanguageCodeFlag('fil'), '🇵🇭');
  assert.equal(formatPreviewLanguageLabelForCompactDisplay('英语（美国）'), '🇺🇸 英语');
  assert.equal(formatPreviewLanguageLabelForCompactDisplay('English (US)'), '🇺🇸 English');
  assert.equal(formatPreviewLanguageLabelForCompactDisplay('日语', 'ja'), '🇯🇵 日语');
  assert.equal(formatPreviewLanguageLabelForCompactDisplay('菲律宾语', 'fil'), '🇵🇭 菲律宾语');
  assert.equal(formatPreviewLanguageLabelForCompactDisplay('🇯🇵 日语', 'ja'), '🇯🇵 日语');
  assert.equal(formatPreviewLanguageLabelForCompactDisplay('西语（拉美）'), '西语（拉美）');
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

test('normalizeDefaultTranslationChannel keeps explicit defaults and falls back to auto', () => {
  assert.equal(normalizeDefaultTranslationChannel('google-local'), 'google-local');
  assert.equal(normalizeDefaultTranslationChannel('gogopad-local'), 'gogopad-local');
  assert.equal(normalizeDefaultTranslationChannel('gpt-input-refine-translate'), 'gpt-input-refine-translate');
  assert.equal(normalizeDefaultTranslationChannel('source-original'), 'source-original');
  assert.equal(normalizeDefaultTranslationChannel('local-provider'), 'auto');
  assert.equal(normalizeDefaultTranslationChannel(''), 'auto');
  assert.equal(normalizeDefaultTranslationChannel(null), 'auto');
});

test('buildConversationTranslationPreviewCreateContactPayload uses conversation identity as the draft contact', () => {
  const payload = buildConversationTranslationPreviewCreateContactPayload({
    request: {
      conversationId: 'wa:+852 1234 5678',
      peerId: '+852 1234 5678',
      title: 'Alice'
    },
    targetLang: 'en_US'
  });

  assert.deepEqual(payload, {
    targetUid: '+852 1234 5678',
    displayName: 'Alice',
    profileData: {
      name: 'Alice',
      peerId: '+852 1234 5678',
      conversationId: 'wa:+852 1234 5678',
      language: 'en-us'
    }
  });
});

test('buildConversationTranslationPreviewCreateContactPayload does not write language without explicit target', () => {
  const payload = buildConversationTranslationPreviewCreateContactPayload({
    request: {
      conversationId: 'wa:+852 1234 5678',
      peerId: '+852 1234 5678',
      title: 'Alice'
    }
  });

  assert.deepEqual(payload, {
    targetUid: '+852 1234 5678',
    displayName: 'Alice',
    profileData: {
      name: 'Alice',
      peerId: '+852 1234 5678',
      conversationId: 'wa:+852 1234 5678'
    }
  });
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
            profileData: {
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
  assert.equal(context.sourceLangLabel, '简体中文');
  assert.equal(context.targetLang, 'en-us');
  assert.equal(context.targetLangLabel, '英语（美国）');
  assert.equal(context.targetLangSource, 'profile');
  assert.equal(context.matchedContactId, 'contact-1');
  assert.equal(context.selectedProvider, 'gogopad-local');
  assert.equal(context.selectedProviderLabel, 'GoGoPad');
  assert.equal(context.translationPreferenceScope, 'workspace');
  assert.equal(context.translationPreferenceUpdatedAt, null);
  assert.deepEqual(context.availableLocalProviders, [
    { id: 'google-local', label: 'Google', enabled: true },
    { id: 'gogopad-local', label: 'GoGoPad', enabled: true }
  ]);
});

test('resolveConversationTranslationPreviewContext exposes conversation scoped provider preference', async () => {
  const context = await resolveConversationTranslationPreviewContext({
    platform: 'whatsapp',
    accountId: 'whatsapp:account-1',
    request: {
      conversationId: 'whatsapp:+85212345678',
      peerId: '+85212345678',
      title: 'Alice'
    },
    contactProfileRuntime: {
      async resolveObservedConversation() {
        return {
          matched: { id: 'contact-1' },
          detail: {
            profileData: {
              language: 'en_US'
            }
          }
        };
      }
    },
    selectedProvider: 'google-local',
    composerTranslationChannel: 'gpt-input-refine-translate',
    translationPreferenceScope: 'conversation',
    translationPreferenceUpdatedAt: '2026-06-09T12:00:00.000Z'
  });

  assert.equal(context.selectedProvider, 'google-local');
  assert.equal(context.composerTranslationChannel, 'gpt-input-refine-translate');
  assert.equal(context.translationPreferenceScope, 'conversation');
  assert.equal(context.translationPreferenceUpdatedAt, '2026-06-09T12:00:00.000Z');
});

test('resolveConversationTranslationPreviewContext exposes forced and temporary translation preference metadata', async () => {
  const forcedContext = await resolveConversationTranslationPreviewContext({
    platform: 'whatsapp',
    accountId: 'whatsapp:account-1',
    request: {
      conversationId: 'whatsapp:+85212345678',
      peerId: '+85212345678',
      title: 'Alice'
    },
    contactProfileRuntime: {
      async resolveObservedConversation() {
        return {
          matched: { id: 'contact-1' },
          detail: {
            profileData: {
              language: 'en_US'
            }
          }
        };
      }
    },
    selectedProvider: 'google-local',
    composerTranslationChannel: 'source-original',
    translationPreferenceScope: 'forced-workspace',
    defaultTranslationChannel: 'source-original',
    forceDefaultTranslationChannel: true,
    hasConversationPreference: true,
    conversationPreferenceSuppressed: true
  });

  assert.equal(forcedContext.translationPreferenceScope, 'forced-workspace');
  assert.equal(forcedContext.defaultTranslationChannel, 'source-original');
  assert.equal(forcedContext.forceDefaultTranslationChannel, true);
  assert.equal(forcedContext.hasConversationPreference, true);
  assert.equal(forcedContext.conversationPreferenceSuppressed, true);
  assert.equal(forcedContext.composerTranslationChannel, 'source-original');

  const temporaryContext = await resolveConversationTranslationPreviewContext({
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
            profileData: {
              language: 'ja_JP'
            }
          }
        };
      }
    },
    selectedProvider: 'gogopad-local',
    composerTranslationChannel: 'gpt-input-refine-translate',
    translationPreferenceScope: 'temporary',
    translationPreferenceUpdatedAt: '2026-06-16T08:00:00.000Z',
    defaultTranslationChannel: 'auto',
    forceDefaultTranslationChannel: true,
    hasConversationPreference: false,
    conversationPreferenceSuppressed: false
  });

  assert.equal(temporaryContext.translationPreferenceScope, 'temporary');
  assert.equal(temporaryContext.translationPreferenceUpdatedAt, '2026-06-16T08:00:00.000Z');
  assert.equal(temporaryContext.selectedProvider, 'gogopad-local');
  assert.equal(temporaryContext.composerTranslationChannel, 'gpt-input-refine-translate');
  assert.equal(temporaryContext.defaultTranslationChannel, 'auto');
  assert.equal(temporaryContext.forceDefaultTranslationChannel, true);
  assert.equal(temporaryContext.hasConversationPreference, false);
  assert.equal(temporaryContext.conversationPreferenceSuppressed, false);
});

test('resolveEffectiveCustomerLanguage follows manual, profile, user default, port fallback priority', () => {
  assert.deepEqual(resolveEffectiveCustomerLanguage({
    manualOverrideLanguage: 'ja-JP',
    profileLanguage: 'en-US',
    phoneCountryLanguage: 'my',
    portDefaultLanguage: 'fr-FR',
    userDefaultLanguage: 'de-DE'
  }), {
    targetLang: 'ja-jp',
    targetLangLabel: '日语',
    source: 'manual_override'
  });

  assert.deepEqual(resolveEffectiveCustomerLanguage({
    profileLanguage: 'en-US',
    phoneCountryLanguage: 'my',
    portDefaultLanguage: 'fr-FR',
    userDefaultLanguage: 'de-DE'
  }), {
    targetLang: 'en-us',
    targetLangLabel: '英语（美国）',
    source: 'profile'
  });

  assert.deepEqual(resolveEffectiveCustomerLanguage({
    phoneCountryLanguage: 'my',
    portDefaultLanguage: 'fr-FR',
    userDefaultLanguage: 'de-DE'
  }), {
    targetLang: 'my',
    targetLangLabel: '缅甸语',
    source: 'phone_country_auto'
  });

  assert.deepEqual(resolveEffectiveCustomerLanguage({
    portDefaultLanguage: 'fr-FR',
    userDefaultLanguage: 'de-DE'
  }), {
    targetLang: 'de-de',
    targetLangLabel: '德语',
    source: 'user_default'
  });

  assert.deepEqual(resolveEffectiveCustomerLanguage({
    portDefaultLanguage: 'fr-FR'
  }), {
    targetLang: 'fr-fr',
    targetLangLabel: '法语',
    source: 'port_default'
  });

  assert.deepEqual(resolveEffectiveCustomerLanguage({}), {
    targetLang: null,
    targetLangLabel: null,
    source: 'missing'
  });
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
            profileData: {}
          }
        };
      }
    },
    selectedProvider: 'google-local',
    availableProviders: ['google-local']
  });

  assert.equal(context.enabled, false);
  assert.equal(context.sourceLang, 'zh-Hans-CN');
  assert.equal(context.sourceLangLabel, '简体中文');
  assert.equal(context.targetLang, null);
  assert.equal(context.targetLangSource, 'missing');
  assert.equal(context.disabledReason, 'missing_customer_language');
  assert.equal(context.selectedProvider, 'google-local');
  assert.equal(context.selectedProviderLabel, 'Google');
  assert.deepEqual(context.availableLocalProviders, [
    { id: 'google-local', label: 'Google', enabled: true }
  ]);
});

test('resolveConversationTranslationPreviewContext auto selects target language from WhatsApp phone country', async () => {
  const context = await resolveConversationTranslationPreviewContext({
    platform: 'whatsapp',
    accountId: 'whatsapp:account-1',
    request: {
      conversationId: 'wa:959123456789',
      peerId: '959123456789',
      title: 'Myanmar Customer'
    },
    contactProfileRuntime: {
      async resolveObservedConversation() {
        return {
          matched: { id: 'contact-1' },
          detail: {
            profileData: {}
          }
        };
      }
    },
    selectedProvider: 'google-local',
    availableProviders: ['google-local']
  });

  assert.equal(context.enabled, true);
  assert.equal(context.targetLang, 'my');
  assert.equal(context.targetLangLabel, '缅甸语');
  assert.equal(context.targetLangSource, 'phone_country_auto');
  assert.equal(context.targetLangConfidence, 'high');
  assert.equal(context.phoneCountryCode, '+95');
  assert.equal(context.disabledReason, null);
});

test('resolveConversationTranslationPreviewContext reports contact_not_matched when conversation identity is missing', async () => {
  const context = await resolveConversationTranslationPreviewContext({
    platform: 'whatsapp',
    accountId: 'whatsapp:account-1',
    request: {},
    contactProfileRuntime: {
      async resolveObservedConversation() {
        return {
          matched: null,
          detail: {
            profileData: {}
          }
        };
      }
    },
    selectedProvider: 'google-local',
    availableProviders: ['google-local']
  });

  assert.equal(context.targetLang, null);
  assert.equal(context.enabled, false);
  assert.equal(context.disabledReason, 'contact_not_matched');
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

test('requestLocalTranslationPreview passes auto source language through the real provider path', async () => {
  const calls = [];
  const result = await requestLocalTranslationPreview(
    {
      platform: 'telegram',
      accountId: 'account-1',
      conversationId: 'conversation-1',
      sourceText: '这个原文让 Google 自动判断',
      sourceLang: 'auto',
      targetLang: 'en-US',
      mode: 'forward'
    },
    {
      selectedProvider: 'google-local',
      async executeTranslation(request) {
        calls.push(request);
        return {
          requestId: request.requestId,
          translatedText: 'Let Google detect this source text',
          detectedSourceLang: 'zh-CN',
          contextUsed: false,
          usage: {
            sourceCharCount: request.text.length,
            resultCharCount: 35,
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

  assert.equal(calls[0].sourceLang, 'auto');
  assert.equal(calls[0].targetLang, 'en-us');
  assert.equal(result.sourceLangDetected, 'zh-CN');
  assert.equal(result.translatedText, 'Let Google detect this source text');
});


test('requestLocalTranslationPreview preserves internal newlines through provider path', async () => {
  const calls = [];
  const result = await requestLocalTranslationPreview(
    {
      platform: 'telegram',
      accountId: 'account-1',
      conversationId: 'conversation-1',
      sourceText: '第一行\r\n第二行',
      sourceLang: 'auto',
      targetLang: 'en-US',
      mode: 'forward'
    },
    {
      selectedProvider: 'google-local',
      async executeTranslation(request) {
        calls.push(request);
        return {
          requestId: request.requestId,
          translatedText: 'First line\nSecond line',
          detectedSourceLang: 'zh-CN',
          contextUsed: false,
          usage: {
            sourceCharCount: request.text.length,
            resultCharCount: 22,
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

  assert.equal(calls[0].text, '第一行\n第二行');
  assert.equal(result.sourceText, '第一行\n第二行');
  assert.equal(result.translatedText, 'First line\nSecond line');
});

test('requestLocalTranslationPreview preserves surrounding newlines for non-empty text', async () => {
  const calls = [];
  const result = await requestLocalTranslationPreview(
    {
      platform: 'telegram',
      accountId: 'account-1',
      conversationId: 'conversation-1',
      sourceText: '\r\n第一行\r\n第二行\r\n',
      sourceLang: 'auto',
      targetLang: 'en-US',
      mode: 'forward'
    },
    {
      selectedProvider: 'google-local',
      async executeTranslation(request) {
        calls.push(request);
        return {
          requestId: request.requestId,
          translatedText: '\nFirst line\nSecond line\n',
          detectedSourceLang: 'zh-CN',
          contextUsed: false,
          usage: {
            sourceCharCount: request.text.length,
            resultCharCount: 24,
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

  assert.equal(calls[0].text, '\n第一行\n第二行\n');
  assert.equal(result.sourceText, '\n第一行\n第二行\n');
  assert.equal(result.translatedText, '\nFirst line\nSecond line\n');
});

test('requestLocalTranslationPreview bypasses translation for number and emoji only text', async () => {
  const calls = [];
  const result = await requestLocalTranslationPreview(
    {
      platform: 'telegram',
      accountId: 'account-1',
      conversationId: 'conversation-1',
      sourceText: '12345🎉',
      sourceLang: 'auto',
      targetLang: 'en-US',
      mode: 'forward',
      provider: 'ai-context'
    },
    {
      selectedProvider: 'google-local',
      async executeTranslation(request) {
        calls.push(request);
        throw new Error('translation should not run');
      }
    }
  );

  assert.equal(calls.length, 0);
  assert.equal(result.provider, 'ai-context');
  assert.equal(result.translatedText, '12345🎉');
  assert.equal(result.usage.billingStatus, 'not_required');
  assert.equal(result.usage.billableCharCount, 0);
});

test('requestLocalTranslationPreview bypasses translation for pure mention text', async () => {
  const calls = [];
  const result = await requestLocalTranslationPreview(
    {
      platform: 'telegram',
      accountId: 'account-1',
      conversationId: 'conversation-1',
      sourceText: '@john.doe',
      sourceLang: 'auto',
      targetLang: 'zh-CN',
      mode: 'forward',
      provider: 'google-local'
    },
    {
      selectedProvider: 'google-local',
      async executeTranslation(request) {
        calls.push(request);
        throw new Error('translation should not run');
      }
    }
  );

  assert.equal(calls.length, 0);
  assert.equal(result.translatedText, '@john.doe');
  assert.equal(result.usage.billingStatus, 'not_required');
});

test('requestLocalTranslationPreview bypasses translation for link and email only text', async () => {
  const calls = [];
  const sourceText = 'https://example.com/a?x=1 🎉 support@example.com www.example.org t.me/demo';
  const result = await requestLocalTranslationPreview(
    {
      platform: 'whatsapp',
      accountId: 'account-1',
      conversationId: 'conversation-1',
      sourceText,
      sourceLang: 'auto',
      targetLang: 'en-US',
      mode: 'forward',
      provider: 'google-local'
    },
    {
      selectedProvider: 'google-local',
      async executeTranslation(request) {
        calls.push(request);
        throw new Error('translation should not run');
      }
    }
  );

  assert.equal(calls.length, 0);
  assert.equal(result.provider, 'google-local');
  assert.equal(result.translatedText, sourceText);
  assert.equal(result.usage.billingStatus, 'not_required');
  assert.equal(result.usage.billableCharCount, 0);
});

test('requestLocalTranslationPreview sends mixed protected tokens as one intact source text', async () => {
  const calls = [];
  const sourceText = '1. 请看 https://example.com/a?x=1 😊\n2. @john please check';
  const result = await requestLocalTranslationPreview(
    {
      platform: 'whatsapp',
      accountId: 'account-1',
      conversationId: 'conversation-1',
      sourceText,
      sourceLang: 'auto',
      targetLang: 'en-US',
      mode: 'forward',
      provider: 'google-local'
    },
    {
      selectedProvider: 'google-local',
      async executeTranslation(request) {
        calls.push(request);
        return {
          requestId: request.requestId,
          translatedText: '1. Please see https://example.com/a?x=1 😊\n2. @john please check',
          detectedSourceLang: 'zh-CN',
          contextUsed: false,
          usage: {
            sourceCharCount: request.text.length,
            resultCharCount: 68,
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

  assert.equal(calls.length, 1);
  assert.equal(calls[0].text, sourceText);
  assert.equal(result.sourceText, sourceText);
  assert.equal(result.translatedText, '1. Please see https://example.com/a?x=1 😊\n2. @john please check');
});

test('requestLocalTranslationPreview can route input preview through AI context provider', async () => {
  const calls = [];
  const result = await requestLocalTranslationPreview(
    {
      platform: 'whatsapp',
      accountId: 'account-1',
      conversationId: 'conversation-1',
      sourceText: 'how many points',
      sourceLang: 'auto',
      targetLang: 'zh-CN',
      mode: 'forward',
      provider: 'ai-context',
      contextMessages: ['incoming: feature', 'outgoing: how many points']
    },
    {
      selectedProvider: 'google-local',
      async executeTranslation(request) {
        calls.push(request);
        return {
          requestId: request.requestId,
          translatedText: '多少积分',
          detectedSourceLang: 'en',
          contextUsed: true,
          usage: {
            sourceCharCount: request.text.length,
            resultCharCount: 4,
            billableCharCount: 0,
            provider: 'ai-context',
            mode: request.mode,
            latencyMs: 10,
            success: true
          }
        };
      }
    }
  );

  assert.equal(calls[0].provider, 'ai-context');
  assert.equal(calls[0].mode, 'translate_with_context');
  assert.deepEqual(calls[0].contextMessages, ['incoming: feature', 'outgoing: how many points']);
  assert.equal(result.provider, 'ai-context');
  assert.equal(result.translatedText, '多少积分');
});

test('requestLocalTranslationPreview routes GPT input preview as refine_translate without context', async () => {
  const calls = [];
  const result = await requestLocalTranslationPreview(
    {
      platform: 'telegram',
      accountId: 'account-1',
      conversationId: 'conversation-1',
      sourceText: '这个报价可以吗',
      sourceLang: 'zh-Hans-CN',
      targetLang: 'en-US',
      mode: 'forward',
      provider: 'ai-context',
      aiMode: 'input_refine_translate',
      contextMessages: ['incoming: previous message should not be sent']
    },
    {
      selectedProvider: 'google-local',
      async executeTranslation(request) {
        calls.push(request);
        return {
          requestId: request.requestId,
          translatedText: 'Would this quote work for you?',
          detectedSourceLang: 'zh-CN',
          contextUsed: false,
          usage: {
            sourceCharCount: request.text.length,
            resultCharCount: 31,
            billableCharCount: 0,
            provider: 'ai-context',
            mode: request.mode,
            latencyMs: 10,
            success: true
          }
        };
      }
    }
  );

  assert.equal(calls[0].provider, 'ai-context');
  assert.equal(calls[0].mode, 'refine_translate');
  assert.equal(calls[0].contextMessages, undefined);
  assert.equal(result.provider, 'ai-context');
  assert.equal(result.translatedText, 'Would this quote work for you?');
});

test('requestLocalTranslationPreview does not use auto as the backward target language', async () => {
  const calls = [];
  await requestLocalTranslationPreview(
    {
      platform: 'telegram',
      accountId: 'account-1',
      conversationId: 'conversation-1',
      sourceText: 'Let Google detect this source text',
      sourceLang: 'auto',
      targetLang: 'en-US',
      mode: 'backward'
    },
    {
      selectedProvider: 'google-local',
      async executeTranslation(request) {
        calls.push(request);
        return {
          requestId: request.requestId,
          translatedText: '这个原文让 Google 自动判断',
          detectedSourceLang: request.sourceLang,
          contextUsed: false,
          usage: {
            sourceCharCount: request.text.length,
            resultCharCount: 15,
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

  assert.equal(calls[0].sourceLang, 'en-us');
  assert.equal(calls[0].targetLang, 'zh-Hans-CN');
});

test('requestLocalTranslationPreview uses supplied source language as backward target language', async () => {
  const calls = [];
  await requestLocalTranslationPreview(
    {
      platform: 'whatsapp',
      accountId: 'account-1',
      conversationId: 'conversation-1',
      sourceText: 'Hola',
      sourceLang: 'en-US',
      targetLang: 'es-ES',
      mode: 'backward'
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

  assert.equal(calls[0].sourceLang, 'es-es');
  assert.equal(calls[0].targetLang, 'en-us');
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
