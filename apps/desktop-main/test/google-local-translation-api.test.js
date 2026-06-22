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

test('parseGoogleLocalTranslationWebApiResponse preserves response whitespace for content text', () => {
  const parsed = parseGoogleLocalTranslationWebApiResponse(
    '[[["\\nHello","你好",null,null,3],[" world\\n","世界",null,null,3]],null,"zh-CN"]'
  );

  assert.deepEqual(parsed, {
    translatedText: '\nHello world\n',
    detectedSourceLang: 'zh-CN',
    responseKind: 'array'
  });
});

test('parseGoogleLocalTranslationWebApiResponse preserves old object payload whitespace', () => {
  const parsed = parseGoogleLocalTranslationWebApiResponse(
    '{"sentences":[{"trans":"\\nhello"},{"trans":" world\\n"}],"src":"zh-CN"}'
  );

  assert.deepEqual(parsed, {
    translatedText: '\nhello world\n',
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


test('google local web api client sends multiline content as one intact request', async () => {
  const calls = [];
  const client = createGoogleLocalTranslationWebApiClient({
    now: (() => {
      let value = 2000;
      return () => {
        value += 5;
        return value;
      };
    })(),
    fetchImpl: async (url, init) => {
      calls.push({ url: String(url), init });
      const text = new URL(String(url)).searchParams.get('q');
      return {
        ok: true,
        status: 200,
        async text() {
          if (text === '1. 你好\n\n2. 欢迎使用 😊') {
            return '[[["1. Hello\\n\\n2. Welcome 😊","1. 你好\\n\\n2. 欢迎使用 😊",null,null,3]],null,"zh-CN"]';
          }
          return '[[["Fallback","fallback",null,null,3]],null,"zh-CN"]';
        }
      };
    }
  });

  const result = await client.translate({
    requestId: 'req-multiline',
    text: '1. 你好\n\n2. 欢迎使用 😊',
    sourceLanguage: 'auto',
    targetLanguage: 'en-US'
  });

  assert.equal(result.translatedText, '1. Hello\n\n2. Welcome 😊');
  assert.equal(calls.length, 1);
  assert.equal(new URL(calls[0].url).searchParams.get('q'), '1. 你好\n\n2. 欢迎使用 😊');
});

test('google local web api client sends surrounding blank lines in the intact request', async () => {
  const calls = [];
  const client = createGoogleLocalTranslationWebApiClient({
    fetchImpl: async (url, init) => {
      calls.push({ url: String(url), init });
      return {
        ok: true,
        status: 200,
        async text() {
          return '[[["\\nHello\\n","\\n你好\\n",null,null,3]],null,"zh-CN"]';
        }
      };
    }
  });

  const result = await client.translate({
    requestId: 'req-surrounding-newlines',
    text: '\r\n你好\r\n',
    sourceLanguage: 'auto',
    targetLanguage: 'en-US'
  });

  assert.equal(result.translatedText, '\nHello\n');
  assert.equal(calls.length, 1);
  assert.equal(new URL(calls[0].url).searchParams.get('q'), '\n你好\n');
});

test('google local web api client rejects oversized GET URLs before dispatch', async () => {
  const calls = [];
  const client = createGoogleLocalTranslationWebApiClient({
    maxUrlLength: 160,
    fetchImpl: async (url, init) => {
      calls.push({ url: String(url), init });
      return {
        ok: true,
        status: 200,
        async text() {
          return '[[["unreachable","unreachable",null,null,3]],null,"zh-CN"]';
        }
      };
    }
  });

  await assert.rejects(
    client.translate({
      requestId: 'req-long-url',
      text: '长文'.repeat(120),
      sourceLanguage: 'auto',
      targetLanguage: 'en-US'
    }),
    /google_local_web_api_url_too_long/
  );
  assert.equal(calls.length, 0);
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
