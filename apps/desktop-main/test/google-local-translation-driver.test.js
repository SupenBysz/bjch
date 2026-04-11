'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');

const {
  buildGoogleLocalTranslationExecutorScript,
  createGoogleLocalTranslationDriver,
  resolveGoogleTranslateUiLanguageCode
} = require('../dist/google-local-translation-driver.js');

test('resolveGoogleTranslateUiLanguageCode collapses regional locales for the UI path', () => {
  assert.equal(resolveGoogleTranslateUiLanguageCode('zh-Hans-CN'), 'zh-CN');
  assert.equal(resolveGoogleTranslateUiLanguageCode('zh-TW'), 'zh-TW');
  assert.equal(resolveGoogleTranslateUiLanguageCode('en-US'), 'en');
  assert.equal(resolveGoogleTranslateUiLanguageCode('hi-IN'), 'hi');
  assert.equal(resolveGoogleTranslateUiLanguageCode('auto'), 'auto');
});

test('buildGoogleLocalTranslationExecutorScript embeds normalized payload', () => {
  const script = buildGoogleLocalTranslationExecutorScript({
    sourceLanguage: 'zh-Hans-CN',
    targetLanguage: 'en-US',
    text: '你好，世界'
  });

  assert.match(script, /"sourceLanguage":"zh-CN"/);
  assert.match(script, /"targetLanguage":"en"/);
  assert.match(script, /你好，世界/);
});

test('buildGoogleLocalTranslationExecutorScript reads translated textarea values even when the target field is hidden', () => {
  const script = buildGoogleLocalTranslationExecutorScript({
    sourceLanguage: 'zh-Hans-CN',
    targetLanguage: 'en-US',
    text: '我很想你'
  });

  assert.match(script, /textarea\[lang\]/);
  assert.match(script, /typeof element\.value === 'string' && element\.value\.trim\(\)/);
});

test('google local translation driver routes execution through the hidden surface manager', async () => {
  const calls = [];
  const driver = createGoogleLocalTranslationDriver({
    surfaceManager: {
      async ensureReady() {
        throw new Error('should_not_call_ensure_ready_directly');
      },
      async execute({ requestId, pair, executor }) {
        calls.push({ requestId, pair });
        return executor({
          url: 'https://translate.google.com/?sl=zh-CN&tl=en&op=translate',
          window: null,
          webContents: {
            async executeJavaScript(code) {
              calls.push({ code });
              return {
                translatedText: 'Hello World',
                detectedSourceLang: 'zh-CN',
                targetLanguage: 'en',
                pageUrl: 'https://translate.google.com/?sl=zh-CN&tl=en&text=%E4%BD%A0%E5%A5%BD&op=translate'
              };
            }
          }
        });
      }
    }
  });

  const result = await driver.translate({
    requestId: 'req-google-local',
    text: '你好，世界',
    sourceLanguage: 'zh-Hans-CN',
    targetLanguage: 'en-US'
  });

  assert.deepEqual(calls[0], {
    requestId: 'req-google-local',
    pair: {
      sourceLanguage: 'zh-Hans-CN',
      targetLanguage: 'en-US'
    }
  });
  assert.equal(result.translatedText, 'Hello World');
  assert.equal(result.detectedSourceLang, 'zh-CN');
  assert.equal(result.targetLanguage, 'en');
  assert.equal(result.source, 'browser-surface');
  assert.match(calls[1].code, /textarea\[aria-label="原文"\]/);
});

test('google local translation driver uses web api client before browser surface', async () => {
  const driver = createGoogleLocalTranslationDriver({
    webApiClient: {
      async translate(input) {
        return {
          requestId: input.requestId,
          translatedText: 'Hello from API',
          detectedSourceLang: 'zh-CN',
          targetLanguage: 'en',
          endpoint: 'https://translate.googleapis.com/translate_a/single?client=dict-chrome-ex',
          latencyMs: 8,
          responseKind: 'array'
        };
      }
    },
    surfaceManager: {
      async ensureReady() {
        throw new Error('should_not_call_surface');
      },
      async execute() {
        throw new Error('should_not_call_surface');
      }
    }
  });

  const result = await driver.translate({
    requestId: 'req-api-first',
    text: '你好',
    sourceLanguage: 'auto',
    targetLanguage: 'en'
  });

  assert.equal(result.translatedText, 'Hello from API');
  assert.equal(result.detectedSourceLang, 'zh-CN');
  assert.equal(result.targetLanguage, 'en');
  assert.equal(result.endpoint, 'https://translate.googleapis.com/translate_a/single?client=dict-chrome-ex');
  assert.equal(result.source, 'web-api');
});

test('google local translation driver keeps browser fallback disabled by default', async () => {
  const driver = createGoogleLocalTranslationDriver({
    webApiClient: {
      async translate() {
        throw new Error('google_local_web_api_timeout');
      }
    },
    surfaceManager: {
      async ensureReady() {
        throw new Error('should_not_call_surface');
      },
      async execute() {
        throw new Error('should_not_call_surface');
      }
    }
  });

  await assert.rejects(
    driver.translate({
      requestId: 'req-api-fails',
      text: '你好',
      sourceLanguage: 'auto',
      targetLanguage: 'en'
    }),
    /google_local_web_api_timeout/
  );
});

test('google local translation driver rejects empty translation results', async () => {
  const driver = createGoogleLocalTranslationDriver({
    surfaceManager: {
      async ensureReady() {
        throw new Error('should_not_call_ensure_ready_directly');
      },
      async execute({ executor }) {
        return executor({
          url: 'https://translate.google.com/',
          window: null,
          webContents: {
            async executeJavaScript() {
              return {
                translatedText: '   ',
                detectedSourceLang: 'zh-CN',
                targetLanguage: 'en',
                pageUrl: 'https://translate.google.com/'
              };
            }
          }
        });
      }
    }
  });

  await assert.rejects(
    driver.translate({
      requestId: 'req-empty',
      text: '你好',
      sourceLanguage: 'zh-Hans-CN',
      targetLanguage: 'en-US'
    }),
    /google_local_translation_empty_result/
  );
});
