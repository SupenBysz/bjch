'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');

const {
  buildGoogleTranslateRuntimeUrl,
  createGoogleLocalTranslationSurfaceManager,
  normalizeGoogleTranslateLanguageCode
} = require('../dist/google-local-translation-surface.js');

function createFakeWindow(options = {}) {
  let destroyed = false;
  let currentUrl = '';
  let closedListener = null;
  const loadDelayMs = options.loadDelayMs ?? 0;

  return {
    async loadURL(url) {
      await new Promise((resolve) => setTimeout(resolve, loadDelayMs));
      currentUrl = url;
    },
    destroy() {
      destroyed = true;
      if (closedListener) {
        closedListener();
      }
    },
    isDestroyed() {
      return destroyed;
    },
    once(event, listener) {
      if (event === 'closed') {
        closedListener = listener;
      }
      return this;
    },
    webContents: {
      getURL() {
        return currentUrl;
      },
      isDestroyed() {
        return destroyed;
      },
      async executeJavaScript() {
        return null;
      }
    }
  };
}

test('normalizeGoogleTranslateLanguageCode keeps Google-compatible language codes', () => {
  assert.equal(normalizeGoogleTranslateLanguageCode('zh-Hans-CN'), 'zh-CN');
  assert.equal(normalizeGoogleTranslateLanguageCode('en-US'), 'en');
  assert.equal(normalizeGoogleTranslateLanguageCode('hi-IN'), 'hi');
  assert.equal(normalizeGoogleTranslateLanguageCode('ja-JP'), 'ja');
  assert.equal(normalizeGoogleTranslateLanguageCode('es-MX'), 'es');
  assert.equal(normalizeGoogleTranslateLanguageCode('pt-BR'), 'pt-BR');
  assert.equal(normalizeGoogleTranslateLanguageCode('ms-Arab'), 'ms-Arab');
  assert.equal(normalizeGoogleTranslateLanguageCode('mni-Mtei'), 'mni-Mtei');
  assert.equal(normalizeGoogleTranslateLanguageCode('tl'), 'fil');
  assert.equal(normalizeGoogleTranslateLanguageCode('jv'), 'jw');
  assert.equal(normalizeGoogleTranslateLanguageCode('auto'), 'auto');
  assert.equal(normalizeGoogleTranslateLanguageCode(''), null);
});

test('buildGoogleTranslateRuntimeUrl only encodes language pair and translate op', () => {
  const url = new URL(
    buildGoogleTranslateRuntimeUrl({
      sourceLanguage: 'zh-Hans-CN',
      targetLanguage: 'en-US'
    })
  );

  assert.equal(url.origin, 'https://translate.google.com');
  assert.equal(url.searchParams.get('op'), 'translate');
  assert.equal(url.searchParams.get('sl'), 'zh-CN');
  assert.equal(url.searchParams.get('tl'), 'en');
});

test('surface manager reuses ready hidden surface for the same language pair', async () => {
  let createdWindowCount = 0;
  const manager = createGoogleLocalTranslationSurfaceManager({
    createWindow: () => {
      createdWindowCount += 1;
      return createFakeWindow();
    }
  });

  const pair = {
    sourceLanguage: 'zh-Hans-CN',
    targetLanguage: 'en-US'
  };

  const first = await manager.ensureReady(pair);
  const second = await manager.ensureReady(pair);

  assert.equal(createdWindowCount, 1);
  assert.equal(first.window, second.window);
  assert.equal(manager.snapshot().state, 'ready');
  assert.equal(manager.snapshot().loadCount, 1);
});

test('surface manager serializes concurrent executions on the shared hidden window', async () => {
  let activeExecutions = 0;
  let maxActiveExecutions = 0;
  const events = [];
  const manager = createGoogleLocalTranslationSurfaceManager({
    createWindow: () => createFakeWindow({ loadDelayMs: 1 })
  });

  const buildExecution = (requestId, targetLanguage) =>
    manager.execute({
      requestId,
      pair: {
        sourceLanguage: 'auto',
        targetLanguage
      },
      executor: async () => {
        activeExecutions += 1;
        maxActiveExecutions = Math.max(maxActiveExecutions, activeExecutions);
        events.push(`start:${requestId}`);
        await new Promise((resolve) => setTimeout(resolve, 20));
        events.push(`end:${requestId}`);
        activeExecutions -= 1;
        return requestId;
      }
    });

  const results = await Promise.all([
    buildExecution('req-one', 'en-US'),
    buildExecution('req-two', 'zh-Hans-CN')
  ]);

  assert.deepEqual(results, ['req-one', 'req-two']);
  assert.equal(maxActiveExecutions, 1);
  assert.deepEqual(events, ['start:req-one', 'end:req-one', 'start:req-two', 'end:req-two']);
  assert.equal(manager.snapshot().state, 'ready');
});

test('surface manager marks execution timeout as failed', async () => {
  const manager = createGoogleLocalTranslationSurfaceManager({
    createWindow: () => createFakeWindow(),
    executionTimeoutMs: 5
  });

  await assert.rejects(
    manager.execute({
      requestId: 'req-timeout',
      pair: {
        sourceLanguage: 'zh-Hans-CN',
        targetLanguage: 'en-US'
      },
      executor: async () => {
        await new Promise((resolve) => setTimeout(resolve, 20));
        return 'never';
      }
    }),
    /google_local_surface_execution_timeout/
  );

  assert.equal(manager.snapshot().state, 'failed');
  assert.equal(manager.snapshot().activeRequestId, undefined);
});
