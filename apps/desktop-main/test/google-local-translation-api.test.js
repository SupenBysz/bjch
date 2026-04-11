'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');

const {
  createGoogleLocalTranslationWebApiClient,
  parseGoogleLocalTranslationWebApiResponse
} = require('../dist/google-local-translation-api.js');

test('parseGoogleLocalTranslationWebApiResponse reads googleapis array payload', () => {
  const parsed = parseGoogleLocalTranslationWebApiResponse(
    '[[["Hello, ","你好，",null,null,3],["welcome.","欢迎。",null,null,3]],null,"zh-CN"]'
  );

  assert.deepEqual(parsed, {
    translatedText: 'Hello, welcome.',
    detectedSourceLang: 'zh-CN',
    responseKind: 'array'
  });
});

test('parseGoogleLocalTranslationWebApiResponse keeps old gtx object payload compatibility', () => {
  const parsed = parseGoogleLocalTranslationWebApiResponse(
    '{"sentences":[{"trans":"hello"},{"trans":" world"}],"src":"zh-CN"}'
  );

  assert.deepEqual(parsed, {
    translatedText: 'hello world',
    detectedSourceLang: 'zh-CN',
    responseKind: 'object'
  });
});

test('google local web api client calls translate.googleapis.com dict-chrome-ex endpoint', async () => {
  const calls = [];
  const client = createGoogleLocalTranslationWebApiClient({
    now: (() => {
      let value = 1000;
      return () => {
        value += 12;
        return value;
      };
    })(),
    fetchImpl: async (url, init) => {
      calls.push({ url: String(url), init });
      return {
        ok: true,
        status: 200,
        async text() {
          return '[[["Hello","你好",null,null,3]],null,"zh-CN"]';
        }
      };
    }
  });

  const result = await client.translate({
    requestId: 'req-api',
    text: '你好',
    sourceLanguage: 'auto',
    targetLanguage: 'en-US'
  });

  assert.equal(result.translatedText, 'Hello');
  assert.equal(result.detectedSourceLang, 'zh-CN');
  assert.equal(result.targetLanguage, 'en');
  assert.equal(result.responseKind, 'array');
  assert.equal(result.latencyMs, 12);

  const url = new URL(calls[0].url);
  assert.equal(url.origin + url.pathname, 'https://translate.googleapis.com/translate_a/single');
  assert.equal(url.searchParams.get('client'), 'dict-chrome-ex');
  assert.equal(url.searchParams.get('sl'), 'auto');
  assert.equal(url.searchParams.get('tl'), 'en');
  assert.equal(url.searchParams.get('dt'), 't');
  assert.equal(url.searchParams.get('q'), '你好');
  assert.equal(calls[0].init.method, 'GET');
});

test('google local web api client rejects non-json responses', async () => {
  const client = createGoogleLocalTranslationWebApiClient({
    fetchImpl: async () => ({
      ok: true,
      status: 200,
      async text() {
        return '<html>blocked</html>';
      }
    })
  });

  await assert.rejects(
    client.translate({
      requestId: 'req-blocked',
      text: '你好',
      sourceLanguage: 'auto',
      targetLanguage: 'en'
    }),
    /google_local_web_api_invalid_json/
  );
});
